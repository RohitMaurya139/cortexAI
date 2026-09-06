import test from "node:test"
import assert from "node:assert/strict"

let n = 0
const load = async (env) => {
    for (const k of ["NODE_ENV", "COOKIE_SAMESITE", "COOKIE_SECURE", "COOKIE_DOMAIN"]) delete process.env[k]
    Object.assign(process.env, env)
    return import(`../config/cookie.js?case=${++n}`)
}

test("local development stays usable over plain http", async () => {
    const { sessionCookieOptions: o } = await load({})
    assert.equal(o.sameSite, "lax")
    assert.equal(o.secure, false)
    assert.equal(o.httpOnly, true)
})

// The SPA is on CloudFront and the API on ECS - different registrable domains,
// so every API call is cross-site and Strict/Lax drop the cookie entirely.
test("production defaults to the only combination that survives cross-site", async () => {
    const { sessionCookieOptions: o } = await load({ NODE_ENV: "production" })
    assert.equal(o.sameSite, "none")
    assert.equal(o.secure, true, "SameSite=None is ignored without Secure")
})

test("can be tightened when the SPA and API share a domain", async () => {
    const { sessionCookieOptions: o } = await load({ NODE_ENV: "production", COOKIE_SAMESITE: "lax" })
    assert.equal(o.sameSite, "lax")
    assert.equal(o.secure, true)
})

test("an explicit domain is passed through", async () => {
    const { sessionCookieOptions: o } = await load({ NODE_ENV: "production", COOKIE_DOMAIN: ".example.com" })
    assert.equal(o.domain, ".example.com")
})

// Browsers discard SameSite=None without Secure silently - nobody could log in
// and nothing would appear in any log.
test("refuses to start on the combination browsers silently reject", async () => {
    await assert.rejects(() => load({ COOKIE_SAMESITE: "none", COOKIE_SECURE: "false" }),
        /requires COOKIE_SECURE=true/)
})

test("refuses an invalid sameSite value", async () => {
    await assert.rejects(() => load({ COOKIE_SAMESITE: "bogus" }), /must be one of none\|lax\|strict/)
})

// clearCookie only matches when the attributes line up with how it was set.
test("the clear options mirror the set options", async () => {
    const m = await load({ NODE_ENV: "production", COOKIE_DOMAIN: ".example.com" })
    assert.deepEqual(m.clearSessionCookieOptions, m.sessionCookieOptions)
})
