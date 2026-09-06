import redis from "../../../shared/redis/redis.js"

const WINDOW_SECONDS = 60

const Limits = {
    chat: 20,
    coding: 5,
    pdf: 5,
    ppt: 5,
    image: 5,
    search: 5
}

const formatRetry = (ttl) => {
    const minutes = Math.floor(ttl / 60)
    const seconds = ttl % 60
    return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
}

export const checkAgentLimit = async (userId, agent) => {
    const max = Limits[agent] ?? Limits.chat
    const key = `rate:${userId}:${agent}`

    // One atomic round trip instead of INCR, then EXPIRE, then TTL. Separately
    // issued, a crash or dropped connection between the INCR and the EXPIRE
    // left the counter with no expiry at all - a permanent lockout for that
    // user and agent, since the count could then only ever go up.
    //
    // EXPIRE ... NX applies the window only when the key has no TTL, so it
    // covers the first request of a window and also repairs any key already
    // stranded without one.
    const replies = await redis.multi()
        .incr(key)
        .expire(key, WINDOW_SECONDS, "NX")
        .ttl(key)
        .exec()

    if (!replies) {
        throw new Error("rate limit check failed: transaction aborted")
    }

    const [[incrError, count], , [ttlError, rawTtl]] = replies

    if (incrError) {
        throw incrError
    }

    // A -1 (no expiry) or -2 (key gone) should never surface now, but treat
    // either as a full window rather than reporting a negative retry time.
    const ttl = ttlError || !(rawTtl > 0) ? WINDOW_SECONDS : rawTtl

    if (count > max) {
        const retryAfter = formatRetry(ttl)

        const error = new Error(`Rate limit exceeded for ${agent}.`)
        error.status = 429
        error.data = {
            success: false,
            agent,
            limit: max,
            remainingTime: ttl,
            retryAfter,
            message: `You have reached the ${agent} limit (${max} requests/minute). Try again in ${retryAfter}.`
        }

        throw error
    }

    return {
        remaining: max - count,
        limit: max
    }
}
