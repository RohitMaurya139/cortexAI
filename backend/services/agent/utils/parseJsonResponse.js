// Models are told to return bare JSON and routinely do not - they wrap it in a
// markdown fence, add a sentence before it, or both. A bare JSON.parse on the
// raw content threw, which the agents caught and reported as a flat
// "failed to generate ...", losing a response that was usually recoverable.

const toText = (raw) => {
    if (typeof raw === "string") return raw
    // Multimodal models return content as an array of parts.
    if (Array.isArray(raw)) {
        return raw.map((p) => (typeof p === "string" ? p : p?.text ?? "")).join("")
    }
    return String(raw ?? "")
}

const stripFence = (text) => {
    const fenced = text.match(/```(?:json)?\s*\n?([\s\S]*?)```/i)
    return fenced ? fenced[1] : text
}

// Walks the string tracking string literals and escapes, so a brace inside a
// JSON string value cannot end the match early.
const extractBalanced = (text) => {
    const start = text.search(/[{[]/)
    if (start === -1) return null

    const open = text[start]
    const close = open === "{" ? "}" : "]"
    let depth = 0
    let inString = false
    let escaped = false

    for (let i = start; i < text.length; i++) {
        const ch = text[i]

        if (escaped) { escaped = false; continue }
        if (ch === "\\") { escaped = true; continue }
        if (ch === '"') { inString = !inString; continue }
        if (inString) continue

        if (ch === open) depth++
        else if (ch === close && --depth === 0) return text.slice(start, i + 1)
    }

    return null
}

export const parseJsonResponse = (raw, label = "response", isValid) => {
    const text = toText(raw)
    const unfenced = stripFence(text)

    const candidates = [text.trim(), unfenced.trim(), extractBalanced(unfenced)]

    for (const candidate of candidates) {
        if (!candidate) continue
        try {
            const parsed = JSON.parse(candidate)
            if (!isValid || isValid(parsed)) {
                return parsed
            }
        } catch {
            // try the next candidate
        }
    }

    console.error(`could not parse ${label} as JSON. Raw model output:`, text.slice(0, 500))

    const error = new Error(`model did not return usable JSON for the ${label}`)
    error.status = 502
    error.data = {
        message: `I couldn't build the ${label} - the model returned something unexpected. Please try again.`
    }
    throw error
}
