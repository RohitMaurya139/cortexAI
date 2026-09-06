const BASE_URL = import.meta.env.VITE_SERVER_URL ?? ""

const NETWORK_ERROR = "Can't reach the server. Check your connection and try again."
const FALLBACK = "Something went wrong. Please try again."

// The agent replies with server-sent events rather than one JSON body, so this
// uses fetch directly: axios buffers the whole response before resolving.
async function streamMessage(payload, { onStatus, onToken, onDone, onError }) {
    let response

    try {
        response = await fetch(`${BASE_URL}/api/agent/chat`, {
            method: "POST",
            body: payload,
            credentials: "include"
        })
    } catch {
        return onError(NETWORK_ERROR)
    }

    // Failures detected before the stream opens still arrive as normal JSON
    // (401 unauthorized, and anything the gateway rejects).
    if (!response.ok) {
        let message = FALLBACK
        try { message = (await response.json())?.message ?? FALLBACK } catch { /* not json */ }
        return onError(message)
    }

    if (!response.body) return onError(FALLBACK)

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    let finished = false

    try {
        for (;;) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })

            // Frames are separated by a blank line. A partial frame stays in
            // the buffer until the rest of it arrives.
            let split
            while ((split = buffer.indexOf("\n\n")) !== -1) {
                const frame = buffer.slice(0, split)
                buffer = buffer.slice(split + 2)

                const line = frame.split("\n").find((l) => l.startsWith("data: "))
                if (!line) continue

                let event
                try { event = JSON.parse(line.slice(6)) } catch { continue }

                if (event.type === "token") onToken(event.value)
                else if (event.type === "status") onStatus?.(event.agent)
                else if (event.type === "done") { finished = true; onDone(event) }
                else if (event.type === "error") { finished = true; onError(event.message || FALLBACK) }
            }
        }
    } catch {
        return onError(NETWORK_ERROR)
    }

    // The connection closed without a done or error frame - the request died
    // somewhere in the middle.
    if (!finished) onError(FALLBACK)
}

export default streamMessage
