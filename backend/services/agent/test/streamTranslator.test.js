import test from "node:test"
import assert from "node:assert/strict"
import { FakeStreamingChatModel } from "@langchain/core/utils/testing"
import { StateGraph, Annotation } from "@langchain/langgraph"
import { AIMessage } from "@langchain/core/messages"
import { createStreamTranslator, formatSse } from "../utils/streamTranslator.js"
import { STREAM_TO_USER } from "../config/streaming.js"

// Mirrors the real graph's shape: an internal classifier, then a node whose
// output is the answer the user reads.
const buildGraph = ({ answer, artifacts = [], images = [] }) => {
    const S = Annotation.Root({
        prompt: Annotation(), aiResponse: Annotation(),
        agent: Annotation(), artifacts: Annotation(), images: Annotation()
    })
    const classifier = new FakeStreamingChatModel({ responses: [new AIMessage("chat")] })
    const answerer = new FakeStreamingChatModel({ responses: [new AIMessage(answer)] })

    const wf = new StateGraph(S)
    wf.addNode("router", async (s) => ({ ...s, agent: (await classifier.invoke(s.prompt)).content }))
    wf.addNode("chat", async (s) => ({
        ...s,
        aiResponse: (await answerer.invoke(s.prompt, STREAM_TO_USER)).content,
        artifacts, images
    }))
    wf.addEdge("__start__", "router"); wf.addEdge("router", "chat"); wf.addEdge("chat", "__end__")
    return wf.compile()
}

const run = async (graph) => {
    const t = createStreamTranslator()
    const emitted = []
    for await (const ev of graph.streamEvents({ prompt: "hi" }, { version: "v2" })) {
        emitted.push(...t.handle(ev))
    }
    return { emitted, result: t.result() }
}

test("streams the answer token by token", async () => {
    const { emitted } = await run(buildGraph({ answer: "Hello there" }))
    const tokens = emitted.filter((e) => e.type === "token")
    assert.ok(tokens.length > 1, `expected several tokens, got ${tokens.length}`)
    assert.equal(tokens.map((t) => t.value).join(""), "Hello there")
})

// The router's classification is an LLM call too. Streaming every model call
// would show the user the word "chat" before their answer.
test("never leaks tokens from untagged internal calls", async () => {
    const { emitted } = await run(buildGraph({ answer: "Hello there" }))
    const streamed = emitted.filter((e) => e.type === "token").map((t) => t.value).join("")
    assert.equal(streamed.includes("chat"), false, `internal output leaked: ${streamed}`)
    assert.equal(streamed, "Hello there")
})

test("announces the routed agent so the client can show what is happening", async () => {
    const { emitted } = await run(buildGraph({ answer: "hi" }))
    const status = emitted.filter((e) => e.type === "status")
    assert.equal(status.length, 1)
    assert.equal(status[0].agent, "chat")
})

test("captures the final state from the root run", async () => {
    const artifacts = [{ id: 1, type: "Project", files: [{ name: "index.html", content: "<p>hi</p>" }] }]
    const { result } = await run(buildGraph({ answer: "Done", artifacts, images: ["https://img"] }))
    assert.equal(result.answer, "Done")
    assert.deepEqual(result.artifacts, artifacts)
    assert.deepEqual(result.images, ["https://img"])
})

test("result is safe when the graph produced nothing", () => {
    assert.deepEqual(createStreamTranslator().result(),
        { answer: "", images: [], artifacts: [], agent: null })
})

test("formats events as server-sent-event frames", () => {
    assert.equal(formatSse({ type: "token", value: "hi" }), 'data: {"type":"token","value":"hi"}\n\n')
})

test("a frame carrying newlines stays a single event", () => {
    const frame = formatSse({ type: "token", value: "line1\nline2" })
    assert.equal(frame.split("\n\n").length, 2, "JSON encoding must escape the newline")
    assert.equal(JSON.parse(frame.replace(/^data: /, "").trim()).value, "line1\nline2")
})
