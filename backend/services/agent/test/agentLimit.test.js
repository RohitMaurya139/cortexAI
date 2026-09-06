import test, { before, after, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { startFakeRedis } from "../../../test-helpers/fakeRedis.js"

let fake, redis, checkAgentLimit
const KEY = "rate:u1:search"   // search limit is 5/min

before(async () => {
    fake = await startFakeRedis()
    process.env.REDIS_URL = fake.url
    redis = (await import("../../../shared/redis/redis.js")).default
    ;({ checkAgentLimit } = await import("../config/agentLimit.js"))
})
after(async () => { redis.disconnect(); await fake.close() })
beforeEach(async () => { await redis.del(KEY) })

test("allows requests up to the limit and reports what is left", async () => {
    for (let i = 1; i <= 5; i++) {
        const r = await checkAgentLimit("u1", "search")
        assert.equal(r.remaining, 5 - i)
        assert.equal(r.limit, 5)
    }
})

test("rejects past the limit with a 429 carrying a retry hint", async () => {
    for (let i = 0; i < 5; i++) await checkAgentLimit("u1", "search")
    await assert.rejects(() => checkAgentLimit("u1", "search"), (err) => {
        assert.equal(err.status, 429)
        assert.equal(err.data.limit, 5)
        assert.match(err.data.retryAfter, /^\d+m \d+s$|^\d+s$/)
        assert.match(err.data.message, /reached the search limit/)
        return true
    })
})

test("sets an expiry on the first request of a window", async () => {
    await checkAgentLimit("u1", "search")
    const ttl = await redis.ttl(KEY)
    assert.ok(ttl > 0 && ttl <= 60, `expected a live ttl, got ${ttl}`)
})

// The bug: INCR and EXPIRE were separate calls, so a crash between them left a
// counter that could only ever go up. Simulated by incrementing without expiry.
test("repairs a counter that was left with no expiry", async () => {
    await redis.incr(KEY)
    assert.equal(await redis.ttl(KEY), -1, "precondition: key has no expiry")

    await checkAgentLimit("u1", "search")

    const ttl = await redis.ttl(KEY)
    assert.ok(ttl > 0, `expected the window to be repaired, ttl was ${ttl}`)
})

test("does not extend a window that is already running", async () => {
    await checkAgentLimit("u1", "search")
    const first = await redis.ttl(KEY)
    await new Promise((r) => setTimeout(r, 1100))
    await checkAgentLimit("u1", "search")
    const second = await redis.ttl(KEY)
    assert.ok(second < first, `window was reset: ${first} -> ${second}`)
})

test("counts each agent separately", async () => {
    await redis.del("rate:u1:coding")
    await checkAgentLimit("u1", "search")
    const coding = await checkAgentLimit("u1", "coding")
    assert.equal(coding.remaining, 4, "coding bucket should be untouched by search")
})

test("falls back to the chat limit for an unknown agent", async () => {
    await redis.del("rate:u1:mystery")
    const r = await checkAgentLimit("u1", "mystery")
    assert.equal(r.limit, 20)
})
