import "dotenv/config"

export const SESSION_TTL = 7 * 24 * 60 * 60

const asBool = (value, fallback) => {
    if (value === undefined || value === "") {
        return fallback
    }
    return value === "true" || value === "1"
}

const isProd = process.env.NODE_ENV === "production"

// In production the SPA is served from CloudFront and the API from ECS, which
// are different registrable domains - so every API call is a cross-site
// request. SameSite=Strict (and Lax) drop the cookie on those, which is why the
// session never survives deployment. SameSite=None is the only value browsers
// send cross-site, and they only honour it when Secure is also set.
//
// Both are overridable: if the SPA and API end up on one registrable domain
// (app.example.com + api.example.com), set COOKIE_SAMESITE=lax instead.
const sameSite = (process.env.COOKIE_SAMESITE || (isProd ? "none" : "lax")).toLowerCase()
const secure = asBool(process.env.COOKIE_SECURE, isProd || sameSite === "none")

if (!["none", "lax", "strict"].includes(sameSite)) {
    throw new Error(`COOKIE_SAMESITE must be one of none|lax|strict, got "${sameSite}"`)
}

if (sameSite === "none" && !secure) {
    throw new Error(
        "COOKIE_SAMESITE=none requires COOKIE_SECURE=true - browsers silently reject "
        + "SameSite=None cookies sent without the Secure attribute, so nobody could log in."
    )
}

export const sessionCookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {})
}

// clearCookie only matches a cookie when path, domain, sameSite and secure line
// up with how it was set - clearing with no options silently leaves it in place.
export const clearSessionCookieOptions = { ...sessionCookieOptions }

console.log(
    `session cookie: sameSite=${sameSite} secure=${secure}`
    + `${process.env.COOKIE_DOMAIN ? ` domain=${process.env.COOKIE_DOMAIN}` : ""}`
)
