// Must be the first import: ESM evaluates imported module bodies before
// any statement in this file, so a dotenv.config() call further down runs
// too late for modules that read process.env at module scope.
import "dotenv/config"
import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import { getCurrentUser } from "./controllers/user.controller.js"
import protect from "./middleware/auth.middleware.js"
import { proxyWithHeader } from "./utils/proxyWithHeader.js"
import morgan from "morgan"
const port = process.env.PORT

const app = express()
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}))
app.use(morgan("dev"))
app.use(cookieParser())

// The auth service also hosts internal-only endpoints (update-plan,
// deduct-credits, refund-credits) that mutate plans and credit balances.
// Those are called service-to-service and must never be reachable from the
// internet, so /api/auth is an explicit allowlist rather than a blanket proxy.
const AUTH_ROUTES = {
    "/login": { method: "POST", protected: false },
    "/logout": { method: "GET", protected: true }
}

const authGate = (req, res, next) => {
    const route = AUTH_ROUTES[req.path]
    if (!route || route.method !== req.method) {
        return res.status(404).json({ message: "not found" })
    }
    if (route.protected) {
        return protect(req, res, next)
    }
    return next()
}

app.use("/api/auth", authGate, proxyWithHeader(process.env.AUTH_SERVICE))
app.use("/api/chat", protect, proxyWithHeader(process.env.CHAT_SERVICE))
app.use("/api/agent", protect, proxyWithHeader(process.env.AGENT_SERVICE))
app.use("/api/billing", protect, proxyWithHeader(process.env.BILLING_SERVICE))
app.get("/api/me", protect, getCurrentUser)
app.get("/", (req, res) => {
    res.json({ message: "hello from gateway v5" })
})

app.listen(port, () => {
    console.log(`gateway started at ${port}`)
})
