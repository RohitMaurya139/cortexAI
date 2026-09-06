import net from "node:net"

// A minimal RESP2 server covering the commands this codebase uses, with real
// Redis semantics where they matter:
//   - SET without EX clears any existing TTL
//   - EXPIRE ... NX only applies when the key has no TTL
// Those two are the behaviours the rate limiter and the memory cache depend on.
// Uses only node builtins so it can be imported from any service's tests.
export const startFakeRedis = () => new Promise((resolve) => {
    const kv = new Map()      // key -> string value
    const zs = new Map()      // key -> Map(member -> score)
    const exp = new Map()     // key -> expiry epoch ms

    const alive = (k) => {
        const e = exp.get(k)
        if (e !== undefined && Date.now() > e) { kv.delete(k); zs.delete(k); exp.delete(k); return false }
        return kv.has(k) || zs.has(k)
    }

    const bulk = (s) => (s === null ? "$-1\r\n" : `$${Buffer.byteLength(s)}\r\n${s}\r\n`)
    const arr = (items) => `*${items.length}\r\n` + items.map(bulk).join("")
    const sorted = (k) => [...(zs.get(k) ?? new Map())].sort((a, b) => a[1] - b[1])

    const run = (a) => {
        const c = a[0].toLowerCase()

        if (c === "info") return bulk("# Server\r\nredis_version:7.2.0\r\n")
        if (c === "ping") return "+PONG\r\n"

        if (c === "get") return bulk(alive(a[1]) ? kv.get(a[1]) : null)
        if (c === "set") { kv.set(a[1], a[2]); exp.delete(a[1])
            const i = a.findIndex((x) => String(x).toLowerCase() === "ex")
            if (i > 0) exp.set(a[1], Date.now() + Number(a[i + 1]) * 1000)
            return "+OK\r\n" }
        if (c === "del") { const n = alive(a[1]) ? 1 : 0; kv.delete(a[1]); zs.delete(a[1]); exp.delete(a[1]); return `:${n}\r\n` }
        if (c === "incr") { const v = (alive(a[1]) ? Number(kv.get(a[1])) : 0) + 1; kv.set(a[1], String(v)); return `:${v}\r\n` }

        if (c === "expire") {
            if (!alive(a[1])) return ":0\r\n"
            if (a[3] && String(a[3]).toUpperCase() === "NX" && exp.has(a[1])) return ":0\r\n"
            exp.set(a[1], Date.now() + Number(a[2]) * 1000)
            return ":1\r\n"
        }
        if (c === "ttl") {
            if (!alive(a[1])) return ":-2\r\n"
            const e = exp.get(a[1])
            return e === undefined ? ":-1\r\n" : `:${Math.ceil((e - Date.now()) / 1000)}\r\n`
        }

        if (c === "zadd") { const m = zs.get(a[1]) ?? new Map(); const isNew = !m.has(a[3])
            m.set(a[3], Number(a[2])); zs.set(a[1], m); return `:${isNew ? 1 : 0}\r\n` }
        if (c === "zrem") { const m = zs.get(a[1]); return `:${m && m.delete(a[2]) ? 1 : 0}\r\n` }
        if (c === "zcard") return `:${(zs.get(a[1]) ?? new Map()).size}\r\n`
        if (c === "zrangebyscore") {
            const min = a[2] === "-inf" ? -Infinity : Number(a[2])
            const max = a[3] === "+inf" ? Infinity : Number(a[3])
            return arr(sorted(a[1]).filter(([, s]) => s >= min && s <= max).map(([m]) => m))
        }
        if (c === "zrange") {
            const all = sorted(a[1]).map(([m]) => m); const n = all.length
            let s = Number(a[2]); let e = Number(a[3])
            if (s < 0) s = Math.max(0, n + s)
            if (e < 0) e = n + e
            return arr(e < s || n === 0 ? [] : all.slice(s, e + 1))
        }

        return "+OK\r\n"
    }

    const server = net.createServer((sock) => {
        let buf = ""
        let queued = null
        sock.on("data", (d) => {
            buf += d.toString()
            for (;;) {
                if (!buf.startsWith("*")) break
                const lines = buf.split("\r\n")
                const n = parseInt(lines[0].slice(1), 10)
                if (lines.length < 1 + n * 2) break
                const args = []
                for (let i = 0; i < n; i++) args.push(lines[2 + i * 2])
                buf = lines.slice(1 + n * 2).join("\r\n")

                const c = args[0].toLowerCase()
                if (c === "multi") { queued = []; sock.write("+OK\r\n"); continue }
                if (c === "exec") {
                    const out = (queued ?? []).map(run); queued = null
                    sock.write(`*${out.length}\r\n` + out.join("")); continue
                }
                if (queued) { queued.push(args); sock.write("+QUEUED\r\n"); continue }
                sock.write(run(args))
            }
        })
        sock.on("error", () => {})
    })

    server.listen(0, () => resolve({
        url: `redis://127.0.0.1:${server.address().port}`,
        port: server.address().port,
        close: () => new Promise((r) => server.close(r))
    }))
})
