import express from "express"
import { deductCredits, login, logOut, refundCredits, updateUserPayment } from "../controllers/auth.controller.js"
import internalOnly from "../middleware/internal.middleware.js"

const router = express.Router()

// public / session routes (reachable through the gateway allowlist)
router.post("/login", login)
router.get("/logout", logOut)

// internal service-to-service routes (never proxied by the gateway)
router.post("/update-plan", internalOnly, updateUserPayment)
router.post("/deduct-credits", internalOnly, deductCredits)
router.post("/refund-credits", internalOnly, refundCredits)

export default router
