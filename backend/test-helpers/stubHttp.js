import http from "node:http"

// Records every request it receives and replies with whatever the handler
// returns: { status, body } or a plain object (implies 200 JSON).
export const startStub = (handler) => new Promise((resolve) => {
    const received = []

    const server = http.createServer((req, res) => {
        let body = ""
        req.on("data", (c) => { body += c })
        req.on("end", () => {
            const entry = { method: req.method, url: req.url, headers: req.headers,
                            body: body ? safeJson(body) : undefined }
            received.push(entry)

            const reply = typeof handler === "function" ? handler(entry) : handler
            if (reply === undefined) { res.writeHead(200, JSON_H); return res.end("{}") }
            if (reply.destroy) { return req.socket.destroy() }

            const status = reply.status ?? 200
            const payload = reply.body ?? reply
            res.writeHead(status, JSON_H)
            res.end(typeof payload === "string" ? payload : JSON.stringify(payload))
        })
    })

    server.listen(0, () => resolve({
        url: `http://127.0.0.1:${server.address().port}`,
        received,
        close: () => new Promise((r) => server.close(r))
    }))
})

const JSON_H = { "content-type": "application/json" }
const safeJson = (s) => { try { return JSON.parse(s) } catch { return s } }
