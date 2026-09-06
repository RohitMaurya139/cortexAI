import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
import { createStreamTranslator, formatSse } from "../utils/streamTranslator.js"

const SSE_HEADERS = {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    // Tells nginx-style proxies and load balancers not to sit on the response.
    // The gateway forwards chunks as they arrive as long as no response
    // modifier is configured on its proxy - see gateway/utils/proxyWithHeader.js.
    "X-Accel-Buffering": "no"
}

export const agent = async (req, res, next) => {
    const { prompt, conversationId, agent } = req.body
    const file = req.file
    const userId = req.headers["x-user-id"]

    // Anything checkable before the response starts is still a normal JSON
    // error - once the event stream opens, the status code is fixed at 200.
    if (!userId) {
        return res.status(401).json({ message: "unauthorized" })
    }

    res.writeHead(200, SSE_HEADERS)
    res.flushHeaders?.()

    let clientGone = false
    req.on("close", () => { clientGone = true })

    const send = (event) => {
        if (clientGone || res.writableEnded) return
        res.write(formatSse(event))
    }

    const translator = createStreamTranslator()

    try {
        const events = graph.streamEvents(
            { prompt, conversationId, agent, userId, file },
            { version: "v2" }
        )

        for await (const event of events) {
            for (const clientEvent of translator.handle(event)) send(clientEvent)
        }

        const { answer, images, artifacts, agent: routed } = translator.result()

        await persistTurn({ conversationId, userId, prompt, answer, images, artifacts })

        // Always carries the whole answer: agents that produce a file stream no
        // tokens at all, and it lets the client reconcile what it accumulated.
        send({ type: "done", answer, images, artifacts, agent: routed })

    } catch (error) {
        console.error("agent stream failed:", error)
        send({
            type: "error",
            message: error?.data?.message || "The assistant failed to respond. Please try again."
        })
    } finally {
        if (!res.writableEnded) res.end()
    }
}

// The turn is persisted even if the client disconnected mid-stream: the work is
// done and already paid for, so it should still be there on reload.
const persistTurn = async ({ conversationId, userId, prompt, answer, images, artifacts }) => {
    const headers = { headers: { "x-user-id": userId } }

    try {
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId, role: "user", content: prompt
        }, headers)

        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId, role: "assistant", content: answer, images, artifacts
        }, headers)

        await addMessage(conversationId, "user", prompt)
        await addMessage(conversationId, "assistant", answer)
    } catch (error) {
        console.error("failed to persist conversation turn:",
            error?.response?.data || error.message)
    }
}
