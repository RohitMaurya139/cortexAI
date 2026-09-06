import test, { before, after } from "node:test"
import assert from "node:assert/strict"
import http from "node:http"
import { spawn } from "node:child_process"
import { startFakeRedis } from "../../test-helpers/fakeRedis.js"

let redisFake, agentStub, gateway, base, redis
const PORT = 9242
const SESSION = "session-under-test"

before(async () => {
    redisFake = await startFakeRedis()

    // A stand-in agent service that emits SSE frames with a gap between them.
    agentStub = http.createServer(async (req, res) => {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" })
        for (const word of ["Hello", " there", " friend"]) {
            res.write(`data: ${JSON.stringify({ type: "token", value: word })}\n\n`)
            await new Promise((r) => setTimeout(r, 120))
        }
        res.write(`data: ${JSON.stringify({ type: "done", answer: "Hello there friend" })}\n\n`)
        res.end()
    })
    await new Promise((r) => agentStub.listen(9243, r))

    const { default: Redis } = await import("ioredis")
    redis = new Redis(redisFake.url)
    await redis.set(`session-${SESSION}`, JSON.stringify({ userId: "u1", name: "Test" }))

    gateway = spawn(process.execPath, ["index.js"], {
        cwd: import.meta.dirname + "/..",
        env: { ...process.env, PORT: String(PORT), REDIS_URL: redisFake.url,
               AGENT_SERVICE: "http://127.0.0.1:9243", FRONTEND_URL: "http://localhost:5173" },
        stdio: ["ignore", "pipe", "ignore"]
    })
    base = `http://127.0.0.1:${PORT}`
    for (let i = 0; i < 80; i++) {
        try { await fetch(base + "/"); break } catch { await new Promise((r) => setTimeout(r, 250)) }
    }
})
after(async () => {
    gateway.kill(); redis.disconnect()
    await new Promise((r) => agentStub.close(r)); await redisFake.close()
})

const readStream = async () => {
    const res = await fetch(`${base}/api/agent/chat`, {
        method: "POST", headers: { cookie: `session=${SESSION}` }, body: "{}"
    })
    const started = Date.now()
    const arrivals = []
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let i
        while ((i = buffer.indexOf("\n\n")) !== -1) {
            const line = buffer.slice(0, i); buffer = buffer.slice(i + 2)
            const data = line.split("\n").find((l) => l.startsWith("data: "))
            if (data) arrivals.push({ at: Date.now() - started, event: JSON.parse(data.slice(6)) })
        }
    }
    return { status: res.status, headers: res.headers, arrivals }
}

test("the event stream reaches the client as events, not one buffered blob", async () => {
    const { arrivals } = await readStream()
    assert.equal(arrivals.length, 4, "expected three tokens and a done frame")

    // Without `stream: true` express-http-proxy collects the whole upstream
    // response first, so every frame would land at the same moment.
    const spread = arrivals.at(-1).at - arrivals[0].at
    assert.ok(spread > 200, `frames arrived together after ${spread}ms - the proxy buffered them`)
})

test("tokens arrive in order and reassemble into the answer", async () => {
    const { arrivals } = await readStream()
    const tokens = arrivals.filter((a) => a.event.type === "token").map((a) => a.event.value)
    assert.equal(tokens.join(""), "Hello there friend")
    assert.equal(arrivals.at(-1).event.type, "done")
})

test("the event-stream content type survives the proxy", async () => {
    const { status, headers } = await readStream()
    assert.equal(status, 200)
    assert.match(headers.get("content-type"), /text\/event-stream/)
})

test("streaming does not bypass authentication", async () => {
    const res = await fetch(`${base}/api/agent/chat`, { method: "POST", body: "{}" })
    assert.equal(res.status, 401)
})
