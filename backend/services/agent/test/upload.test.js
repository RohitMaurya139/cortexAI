import test, { before, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import express from "express"
import upload from "../config/multer.js"
import { errorHandler } from "../middleware/errorHandler.js"

let server, url
const TEMP = path.join(import.meta.dirname, "..", "temp")
const written = []

before(async () => {
    const app = express()
    app.post("/chat", upload.single("file"), (req, res) => {
        written.push(req.file.path)
        res.json({ stored: path.basename(req.file.path), dir: path.dirname(req.file.path) })
    })
    app.use(errorHandler)
    server = app.listen(0)
    await new Promise((r) => server.once("listening", r))
    url = `http://127.0.0.1:${server.address().port}/chat`
})
after(() => {
    for (const f of written) { try { fs.unlinkSync(f) } catch { /* already gone */ } }
    server.close()
})

const send = async (name, type, bytes = 64) => {
    const fd = new FormData()
    fd.append("file", new File([new Uint8Array(bytes)], name, { type }), name)
    const res = await fetch(url, { method: "POST", body: fd })
    return { status: res.status, body: await res.json() }
}

const NAME = /^\d{13}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\.[a-z0-9]+)?$/

// `${Date.now}` (no call) produced "function now() { [native code] }-<name>"
test("generates a timestamped uuid filename", async () => {
    const r = await send("photo.png", "image/png")
    assert.equal(r.status, 200)
    assert.match(r.body.stored, NAME)
    assert.equal(r.body.stored.includes("native code"), false)
})

test("keeps a recognised extension", async () => {
    assert.match((await send("report.pdf", "application/pdf")).body.stored, /\.pdf$/)
})

test("drops an extension it does not recognise", async () => {
    const r = await send("weird.exe", "image/png")
    assert.equal(r.body.stored.endsWith(".exe"), false)
})

// originalname is attacker controlled and multer does not sanitise it
test("a traversing filename cannot escape the upload directory", async () => {
    const r = await send("../../../../pwned.png", "image/png")
    assert.equal(r.status, 200)
    assert.match(r.body.stored, NAME)
    assert.equal(path.resolve(r.body.dir), path.resolve(TEMP), "file must land inside temp/")
    assert.equal(fs.existsSync(path.join(TEMP, "..", "..", "..", "..", "pwned.png")), false)
})

test("survives spaces, unicode and punctuation", async () => {
    const r = await send("my résumé (final) v2.pdf", "application/pdf")
    assert.match(r.body.stored, NAME)
})

// Date.now() alone collides within the same millisecond
test("two uploads of the same name never collide", async () => {
    const [a, b] = await Promise.all([send("same.png", "image/png"), send("same.png", "image/png")])
    assert.notEqual(a.body.stored, b.body.stored)
})

test("rejects a disallowed type with a clear 400", async () => {
    const r = await send("notes.txt", "text/plain")
    assert.equal(r.status, 400)
    assert.match(r.body.message, /Only PDF and image uploads are allowed/)
})

test("rejects a file over the size limit with a clear 400", async () => {
    const r = await send("huge.png", "image/png", 21 * 1024 * 1024)
    assert.equal(r.status, 400)
    assert.match(r.body.message, /too large/)
})
