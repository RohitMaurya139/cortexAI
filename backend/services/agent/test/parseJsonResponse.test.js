import test from "node:test"
import assert from "node:assert/strict"
import { parseJsonResponse } from "../utils/parseJsonResponse.js"

const slides = (d) => Array.isArray(d?.slides) && d.slides.length > 0
const files = (d) => Array.isArray(d?.files) && d.files.length > 0

test("accepts the bare JSON the prompt asks for", () => {
    assert.deepEqual(parseJsonResponse('{"slides":[{"title":"A"}]}', "ppt", slides),
        { slides: [{ title: "A" }] })
})

test("recovers JSON wrapped in a ```json fence", () => {
    const raw = '```json\n{"slides":[{"title":"A"}]}\n```'
    assert.equal(parseJsonResponse(raw, "ppt", slides).slides.length, 1)
})

test("recovers JSON wrapped in a bare fence", () => {
    assert.equal(parseJsonResponse('```\n{"slides":[{"title":"A"}]}\n```', "ppt", slides).slides.length, 1)
})

test("recovers JSON surrounded by prose", () => {
    const raw = 'Sure!\n{"slides":[{"title":"A"}]}\nLet me know if you want changes.'
    assert.equal(parseJsonResponse(raw, "ppt", slides).slides.length, 1)
})

test("does not stop at a brace inside a string value", () => {
    const raw = '{"files":[{"name":"s.css","content":"body{margin:0}"}]}'
    assert.equal(parseJsonResponse(raw, "project", files).files[0].content, "body{margin:0}")
})

test("handles fence + prose + nested braces together", () => {
    const raw = 'Done:\n```json\n{"files":[{"name":"a.js","content":"function f(){return {x:1}}"}]}\n```\nEnjoy!'
    assert.equal(parseJsonResponse(raw, "project", files).files.length, 1)
})

test("joins multimodal content arrays before parsing", () => {
    const raw = [{ type: "text", text: '{"slides":' }, { type: "text", text: '[{"title":"A"}]}' }]
    assert.equal(parseJsonResponse(raw, "ppt", slides).slides.length, 1)
})

test("throws a 502 with a user-facing message when the JSON is truncated", () => {
    assert.throws(() => parseJsonResponse('{"slides":[{"title":', "presentation", slides), (err) => {
        assert.equal(err.status, 502)
        assert.match(err.data.message, /couldn't build the presentation/)
        return true
    })
})

// These two parsed cleanly before the fix and produced a silently empty
// document downstream, because generatePpt does data?.slides?.forEach(...)
test("rejects valid JSON of the wrong shape rather than emitting an empty deck", () => {
    assert.throws(() => parseJsonResponse('{"title":"A Report"}', "presentation", slides))
})

test("rejects an empty slides array", () => {
    assert.throws(() => parseJsonResponse('{"slides":[]}', "presentation", slides))
})

test("without a validator, any valid JSON is accepted", () => {
    assert.deepEqual(parseJsonResponse('{"anything":1}', "thing"), { anything: 1 })
})
