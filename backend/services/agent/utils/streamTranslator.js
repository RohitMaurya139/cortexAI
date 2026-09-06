import { FINAL_ANSWER_TAG } from "../config/streaming.js"

// Turns the LangGraph event stream into the small set of events the client
// understands. Kept separate from the controller so it can be tested against a
// stub graph without opening sockets or calling a model.
export const createStreamTranslator = () => {
    let rootRunId = null
    let finalState = null
    let routedAgent = null

    return {
        // Returns the client events this graph event produces (usually none).
        handle(event) {
            const out = []

            // The root chain starts before anything nested, so the first
            // on_chain_start identifies the graph run. Matching on run id
            // rather than name avoids depending on LangGraph's internals.
            if (rootRunId === null && event.event === "on_chain_start") {
                rootRunId = event.run_id
            }

            if (event.event === "on_chain_end" && event.metadata?.langgraph_node === "router") {
                const agent = event.data?.output?.agent
                if (agent && agent !== routedAgent) {
                    routedAgent = agent
                    out.push({ type: "status", agent })
                }
            }

            // Only calls tagged as the final answer are shown. Untagged calls -
            // the router's classification, the intent check, the pdf/ppt JSON,
            // the vision prompt rewrite - stay internal.
            if (event.event === "on_chat_model_stream" && event.tags?.includes(FINAL_ANSWER_TAG)) {
                const chunk = event.data?.chunk?.content
                if (typeof chunk === "string" && chunk.length > 0) {
                    out.push({ type: "token", value: chunk })
                }
            }

            if (event.event === "on_chain_end" && event.run_id === rootRunId) {
                finalState = event.data?.output
            }

            return out
        },

        result() {
            return {
                answer: finalState?.aiResponse ?? "",
                images: finalState?.images ?? [],
                artifacts: finalState?.artifacts ?? [],
                agent: finalState?.agent ?? routedAgent
            }
        }
    }
}

export const formatSse = (event) => `data: ${JSON.stringify(event)}\n\n`
