import test from "node:test"
import assert from "node:assert/strict"
import { errorHandler, notFoundHandler } from "../middleware/errorHandler.js"

const capture = (err) => {
    const res = { code: null, body: null,
        status(c) { this.code = c; return this },
        json(b) { this.body = b; return this } }
    errorHandler(err, {}, res, () => {})
    return res
}

const axiosError = (status, data) => {
    const e = new Error(`Request failed with status code ${status}`)
    e.name = "AxiosError"; e.status = status; e.response = { status, data }
    return e
}

// Errors from calls to other services carry the payload on err.response.data;
// err.data is undefined, so forwarding it produced a status with an empty body.
test("forwards an upstream service failure with its real body", () => {
    const res = capture(axiosError(404, { message: "conversation not found" }))
    assert.equal(res.code, 404)
    assert.deepEqual(res.body, { message: "conversation not found" })
})

test("still answers when the upstream body is empty", () => {
    const res = capture(axiosError(503, undefined))
    assert.equal(res.code, 503)
    assert.equal(res.body.message, "upstream service error")
})

test("turns an oversized upload into a 400 the user can act on", () => {
    const e = new Error("File too large"); e.name = "MulterError"; e.code = "LIMIT_FILE_SIZE"
    const res = capture(e)
    assert.equal(res.code, 400)
    assert.match(res.body.message, /maximum upload size is 20MB/)
})

test("reports other multer rejections as 400", () => {
    const e = new Error("nope"); e.name = "MulterError"; e.code = "LIMIT_UNEXPECTED_FILE"
    const res = capture(e)
    assert.equal(res.code, 400)
    assert.match(res.body.message, /LIMIT_UNEXPECTED_FILE/)
})

test("passes through a rate limit with its structured payload", () => {
    const e = new Error("rate limited"); e.status = 429
    e.data = { success: false, agent: "chat", retryAfter: "42s" }
    const res = capture(e)
    assert.equal(res.code, 429)
    assert.deepEqual(res.body, e.data)
})

test("passes through an insufficient-credits refusal", () => {
    const e = new Error("no credits"); e.status = 402
    e.data = { success: false, message: "Not enough credits." }
    const res = capture(e)
    assert.equal(res.code, 402)
    assert.equal(res.body.message, "Not enough credits.")
})

test("uses the message when a deliberate error carries no payload", () => {
    const e = new Error("Only PDF and image uploads are allowed."); e.status = 400
    const res = capture(e)
    assert.equal(res.code, 400)
    assert.equal(res.body.message, "Only PDF and image uploads are allowed.")
})

// The original handler referenced an undefined `error` here, which threw and
// handed the request to express's default handler - an HTML page that leaks a
// stack trace outside production.
test("returns generic JSON for an unexpected crash, leaking nothing", () => {
    const res = capture(new TypeError("Cannot read properties of undefined (reading 'content')"))
    assert.equal(res.code, 500)
    assert.deepEqual(res.body, { message: "agent request failed" })
    assert.equal(JSON.stringify(res.body).includes("Cannot read"), false, "internals must not reach the client")
})

test("unmatched routes get JSON, not html", () => {
    const res = { code: null, body: null, status(c) { this.code = c; return this }, json(b) { this.body = b; return this } }
    notFoundHandler({}, res)
    assert.equal(res.code, 404)
    assert.deepEqual(res.body, { message: "not found" })
})
