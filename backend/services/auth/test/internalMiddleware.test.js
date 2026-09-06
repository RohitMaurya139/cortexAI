import test from "node:test"
import assert from "node:assert/strict"
import internalOnly from "../middleware/internal.middleware.js"

const run = (serverKey, header) => {
    if (serverKey === null) delete process.env.INTERNAL_API_KEY
    else process.env.INTERNAL_API_KEY = serverKey

    let outcome = { allowed: true }
    const res = { status(c) { this.code = c; return this },
                  json(b) { outcome = { allowed: false, code: this.code, body: b }; return this } }
    internalOnly({ headers: header === null ? {} : { "x-internal-key": header } }, res, () => {})
    return outcome
}

test("allows a request carrying the right key", () => {
    assert.equal(run("s3cret", "s3cret").allowed, true)
})

test("rejects a wrong key of the same length", () => {
    const r = run("s3cret", "wrong!")
    assert.equal(r.allowed, false)
    assert.equal(r.code, 403)
})

test("rejects a wrong key of a different length", () => {
    assert.equal(run("s3cret", "wrong").code, 403)
})

test("rejects a request with no key", () => {
    assert.equal(run("s3cret", null).code, 403)
})

// These endpoints mutate plans and credit balances, so an unset key must not
// mean "let everyone through".
test("fails closed when the server key is not configured", () => {
    const r = run(null, "anything")
    assert.equal(r.allowed, false)
    assert.equal(r.code, 500)
})

test("reveals nothing about the expected key", () => {
    assert.deepEqual(run("s3cret", "nope").body, { message: "forbidden" })
})
