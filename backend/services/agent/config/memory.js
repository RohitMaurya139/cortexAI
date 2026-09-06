import redis from "../../../shared/redis/redis.js"
import { getMessages } from "../utils/getMessages.js"

const TTL = 24 * 60 * 60
const MAX_MESSAGES = 20

const cacheKey = (conversationId) => `messages-${conversationId}`

// The chat service returns whole Mongo documents (_id, conversationId,
// artifacts, timestamps). The prompt builder only reads role and content, so
// caching the rest just bloats Redis. Capping here matters too: without it a
// long conversation replayed its entire history into every prompt, because the
// 20 message cap only ever applied to messages appended after a cache miss.
const normalise = (messages) => messages
    .filter((m) => m
        && (m.role === "user" || m.role === "assistant")
        && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content }))
    .slice(-MAX_MESSAGES)

export const getMemory = async (conversationId, userId) => {
    try {
        const cached = await redis.get(cacheKey(conversationId))
        if (cached) {
            const parsed = JSON.parse(cached)
            if (Array.isArray(parsed)) {
                return parsed
            }
        }
    } catch (error) {
        // A corrupt or unreachable cache must not break the conversation -
        // fall through and read the source of truth instead.
        console.error("memory cache read failed:", error.message)
    }

    const messages = await getMessages(conversationId, userId)

    if (messages === null) {
        // The fetch itself failed. Answer without history rather than caching
        // an empty array that would then stand in as the real history for 24h.
        return []
    }

    const history = normalise(messages)

    try {
        await redis.set(cacheKey(conversationId), JSON.stringify(history), "EX", TTL)
    } catch (error) {
        console.error("memory cache write failed:", error.message)
    }

    return history
}

export const addMessage = async (conversationId, role, content) => {
    if (typeof content !== "string" || content.length === 0) {
        return
    }

    try {
        const raw = await redis.get(cacheKey(conversationId))
        const parsed = raw ? JSON.parse(raw) : []
        const messages = Array.isArray(parsed) ? parsed : []

        // slice keeps the cap correct even if the list is already oversized;
        // the old single shift() only ever dropped one entry.
        const next = messages.concat({ role, content }).slice(-MAX_MESSAGES)

        // The TTL has to be re-asserted on every write. A bare SET clears it,
        // which left these keys in Redis permanently.
        await redis.set(cacheKey(conversationId), JSON.stringify(next), "EX", TTL)
    } catch (error) {
        console.error("memory cache write failed:", error.message)
    }
}
