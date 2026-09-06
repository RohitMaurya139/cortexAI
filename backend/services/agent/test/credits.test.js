import test, { before, after } from "node:test"
import assert from "node:assert/strict"
import { startStub } from "../../../test-helpers/stubHttp.js"

let stub, chargeCredits, refundCredits
let mode = "ok"

before(async () => {
    stub = await startStub((req) => {
        if (req.url === "/refund-credits") return { success: true, credits: 13 }
        if (mode === "poor") return { status: 402, body: { success: false, agent: "coding",
            message: "Not enough credits. coding costs 10, you have 3." } }
        if (mode === "down") return { destroy: true }
        return { success: true, credits: 90, charged: 10 }
    })
    process.env.AUTH_SERVICE = stub.url
    process.env.INTERNAL_API_KEY = "test-key"
    ;({ chargeCredits, refundCredits } = await import("../utils/credits.js"))
})
after(async () => { await stub.close() })

test("charges before the work and returns the new balance", async () => {
    mode = "ok"
    const data = await chargeCredits("u1", "coding")
    assert.equal(data.credits, 90)
})

test("sends the internal key so the auth service will accept the call", async () => {
    mode = "ok"
    await chargeCredits("u1", "coding")
    const last = stub.received.at(-1)
    assert.equal(last.headers["x-internal-key"], "test-key")
    assert.deepEqual(last.body, { userId: "u1", agent: "coding" })
})

// The original helper swallowed this and returned null, so the agent carried on
// and delivered the answer for free.
test("throws on refusal instead of letting the request through", async () => {
    mode = "poor"
    await assert.rejects(() => chargeCredits("u1", "coding"), (err) => {
        assert.equal(err.status, 402)
        assert.match(err.data.message, /Not enough credits/)
        return true
    })
})

test("fails closed when the auth service is unreachable", async () => {
    mode = "down"
    await assert.rejects(() => chargeCredits("u1", "coding"), (err) => {
        assert.equal(err.status, 502)
        assert.match(err.data.message, /Billing is temporarily unavailable/)
        return true
    })
})

test("fails closed when the internal key is not configured", async () => {
    mode = "ok"
    const saved = process.env.INTERNAL_API_KEY
    delete process.env.INTERNAL_API_KEY
    await assert.rejects(() => chargeCredits("u1", "coding"), (err) => {
        assert.equal(err.status, 502)
        return true
    })
    process.env.INTERNAL_API_KEY = saved
})

test("refund reports success", async () => {
    assert.equal(await refundCredits("u1", "coding"), true)
})

test("a failed refund is swallowed so it cannot mask the original error", async () => {
    const saved = process.env.AUTH_SERVICE
    process.env.AUTH_SERVICE = "http://127.0.0.1:1"
    assert.equal(await refundCredits("u1", "coding"), false)
    process.env.AUTH_SERVICE = saved
})
