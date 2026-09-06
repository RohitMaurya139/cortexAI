import test, { before, after, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { startFakeRedis } from "../../../test-helpers/fakeRedis.js"
import { startStub } from "../../../test-helpers/stubHttp.js"

let fake, stub, redis, getMemory, addMessage
let history = []
let mode = "ok"
const KEY = "messages-c1"

const doc = (role, content, i) => ({
    _id: `65f00000000000000000${String(i).padStart(4, "0")}`,
    conversationId: "c1", role, content,
    images: [], artifacts: [],
    createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", __v: 0
})

before(async () => {
    fake = await startFakeRedis()
    stub = await startStub(() => (mode === "fail" ? { status: 500, body: {} } : history))
    process.env.REDIS_URL = fake.url
    process.env.CHAT_SERVICE = stub.url
    redis = (await import("../../../shared/redis/redis.js")).default
    ;({ getMemory, addMessage } = await import("../config/memory.js"))
})
after(async () => { redis.disconnect(); await fake.close(); await stub.close() })
beforeEach(async () => { await redis.del(KEY); mode = "ok"; history = [doc("user", "hi", 1), doc("assistant", "hello", 2)] })

test("loads history and caches it with a TTL", async () => {
    const m = await getMemory("c1", "u1")
    assert.deepEqual(m, [{ role: "user", content: "hi" }, { role: "assistant", content: "hello" }])
    assert.ok((await redis.ttl(KEY)) > 0, "cache entry must expire")
})

test("stores only role and content, not whole mongo documents", async () => {
    await getMemory("c1", "u1")
    const cached = JSON.parse(await redis.get(KEY))
    assert.deepEqual(Object.keys(cached[0]).sort(), ["content", "role"])
})

// Caching a failed fetch made an empty history the "truth" for 24 hours.
test("does not cache anything when the chat service fails", async () => {
    mode = "fail"
    assert.deepEqual(await getMemory("c1", "u1"), [])
    assert.equal(await redis.get(KEY), null, "a failed fetch must not populate the cache")
})

test("recovers from a corrupt cache entry instead of throwing", async () => {
    await redis.set(KEY, "{not json")
    assert.equal((await getMemory("c1", "u1")).length, 2)
})

// The bug: addMessage re-SET the key with no EX, so it never expired again.
test("addMessage preserves the expiry", async () => {
    await getMemory("c1", "u1")
    assert.ok((await redis.ttl(KEY)) > 0)
    await addMessage("c1", "user", "next question")
    const ttl = await redis.ttl(KEY)
    assert.ok(ttl > 0, `expiry was dropped (ttl=${ttl}); the key would live forever`)
})

test("addMessage appends in order", async () => {
    await getMemory("c1", "u1")
    await addMessage("c1", "user", "q")
    await addMessage("c1", "assistant", "a")
    const cached = JSON.parse(await redis.get(KEY))
    assert.deepEqual(cached.slice(-2), [{ role: "user", content: "q" }, { role: "assistant", content: "a" }])
})

// getMemory had no cap at all, so a long conversation replayed in full.
test("caps the history loaded from the database", async () => {
    history = Array.from({ length: 60 }, (_, i) => doc(i % 2 ? "assistant" : "user", `msg${i}`, i))
    const m = await getMemory("c1", "u1")
    assert.equal(m.length, 20)
    assert.equal(m.at(-1).content, "msg59", "must keep the most recent, not the oldest")
})

test("keeps the cap when appending", async () => {
    history = Array.from({ length: 60 }, (_, i) => doc("user", `msg${i}`, i))
    await getMemory("c1", "u1")
    for (let i = 0; i < 5; i++) await addMessage("c1", "user", `extra${i}`)
    const cached = JSON.parse(await redis.get(KEY))
    assert.equal(cached.length, 20)
    assert.equal(cached.at(-1).content, "extra4")
})

test("ignores empty content", async () => {
    await getMemory("c1", "u1")
    const before = JSON.parse(await redis.get(KEY)).length
    await addMessage("c1", "assistant", "")
    await addMessage("c1", "assistant", undefined)
    assert.equal(JSON.parse(await redis.get(KEY)).length, before)
})

test("forwards the owner so the chat service can authorise the read", async () => {
    await getMemory("c1", "u1")
    assert.equal(stub.received.at(-1).headers["x-user-id"], "u1")
})
