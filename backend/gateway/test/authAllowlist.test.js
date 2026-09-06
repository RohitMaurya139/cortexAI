import test, { before, after } from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { startStub } from "../../test-helpers/stubHttp.js"

let stub, gateway, base

before(async () => {
    stub = await startStub(() => ({ reached: true }))
    // A fixed port: index.js logs process.env.PORT rather than the bound port,
    // so PORT=0 gives no way to discover what it actually listened on.
    const port = 9241
    gateway = spawn(process.execPath, ["index.js"], {
        cwd: import.meta.dirname + "/..",
        env: { ...process.env, PORT: String(port), AUTH_SERVICE: stub.url,
               FRONTEND_URL: "https://d123.cloudfront.net", REDIS_URL: "redis://127.0.0.1:6399" },
        stdio: ["ignore", "pipe", "ignore"]
    })
    base = `http://127.0.0.1:${port}`

    // wait for it to accept connections
    for (let i = 0; i < 80; i++) {
        try { await fetch(base + "/"); break }
        catch { await new Promise((r) => setTimeout(r, 250)) }
    }
})
after(async () => { gateway.kill(); await stub.close() })

const call = (method, path, headers = {}) =>
    fetch(base + path, { method, headers: { "content-type": "application/json", ...headers },
        body: method === "POST" ? JSON.stringify({ userId: "victim", plan: "pro", credits: 999999 }) : undefined })

// These mutate plans and credit balances and are only ever called
// service-to-service. Proxying /api/auth wholesale exposed them to the internet.
for (const path of ["/api/auth/update-plan", "/api/auth/deduct-credits", "/api/auth/refund-credits"]) {
    test(`POST ${path} is not reachable through the gateway`, async () => {
        const res = await call("POST", path)
        assert.equal(res.status, 404)
        assert.equal(stub.received.some((r) => r.url.includes(path.split("/").pop())), false,
            "the request must not reach the auth service at all")
    })
}

test("a wrong method on an allowlisted path is rejected", async () => {
    assert.equal((await call("GET", "/api/auth/login")).status, 404)
})

test("login is public and does reach the auth service", async () => {
    assert.equal((await call("POST", "/api/auth/login")).status, 200)
    assert.equal(stub.received.at(-1).url, "/login")
})

test("logout requires a session", async () => {
    assert.equal((await call("GET", "/api/auth/logout")).status, 401)
})

// A client can send any header it likes; downstream services trust these as
// identity, so the gateway must overwrite or drop them.
test("client-supplied identity headers are stripped before proxying", async () => {
    await call("POST", "/api/auth/login", {
        "x-user-id": "victim-id", "x-session-id": "forged", "x-internal-key": "guessed"
    })
    const forwarded = stub.received.at(-1).headers
    assert.equal(forwarded["x-user-id"], undefined)
    assert.equal(forwarded["x-session-id"], undefined)
    assert.equal(forwarded["x-internal-key"], undefined)
})

test("cross-origin credentials are allowed for the configured frontend only", async () => {
    const res = await call("POST", "/api/auth/login", { origin: "https://d123.cloudfront.net" })
    assert.equal(res.headers.get("access-control-allow-origin"), "https://d123.cloudfront.net")
    assert.equal(res.headers.get("access-control-allow-credentials"), "true")
})
