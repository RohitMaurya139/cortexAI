import test from "node:test"
import assert from "node:assert/strict"
import requireUser from "../middleware/requireUser.js"

const run = (headers) => {
    const req = { headers }
    let out = { passed: false }
    const res = { status(c) { this.code = c; return this },
                  json(b) { out = { passed: false, code: this.code, body: b }; return this } }
    requireUser(req, res, () => { out = { passed: true, userId: req.userId } })
    return out
}

// The gateway resolves the session and forwards the owner as x-user-id, after
// stripping any value the client supplied. Without it there is nothing to
// authorise against, so the request must not proceed.
test("passes the owner through when the gateway supplied one", () => {
    const r = run({ "x-user-id": "abc123" })
    assert.equal(r.passed, true)
    assert.equal(r.userId, "abc123")
})

test("rejects a request with no owner header", () => {
    const r = run({})
    assert.equal(r.passed, false)
    assert.equal(r.code, 401)
})

test("rejects an empty owner header", () => {
    assert.equal(run({ "x-user-id": "" }).code, 401)
})

test("says nothing beyond unauthorized", () => {
    assert.deepEqual(run({}).body, { message: "unauthorized" })
})
