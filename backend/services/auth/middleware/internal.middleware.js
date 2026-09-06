import crypto from "crypto"

const safeEqual = (a, b) => {
    const left = Buffer.from(String(a))
    const right = Buffer.from(String(b))
    if (left.length !== right.length) {
        return false
    }
    return crypto.timingSafeEqual(left, right)
}

// Guards endpoints that mutate plans and credit balances. These are only ever
// called service-to-service (billing -> auth, agent -> auth) and are not
// exposed through the gateway. Fails closed when INTERNAL_API_KEY is unset.
const internalOnly = (req, res, next) => {
    const expected = process.env.INTERNAL_API_KEY

    if (!expected) {
        console.error("INTERNAL_API_KEY is not set - refusing internal request")
        return res.status(500).json({ message: "server misconfigured" })
    }

    const provided = req.headers["x-internal-key"]

    if (!provided || !safeEqual(provided, expected)) {
        return res.status(403).json({ message: "forbidden" })
    }

    return next()
}

export default internalOnly
