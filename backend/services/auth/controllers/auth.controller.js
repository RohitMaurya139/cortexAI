import { getAuth } from "firebase-admin/auth"
import crypto from "crypto"
import mongoose from "mongoose"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import redis from "../../../shared/redis/redis.js"
import { SESSION_TTL, clearSessionCookieOptions, sessionCookieOptions } from "../config/cookie.js"

// Credit cost per agent. This is the single source of truth - the agent
// service names an agent, it never sends an amount.
const COST = {
    chat: 1,
    search: 5,
    coding: 10,
    pdf: 10,
    ppt: 10,
    vision: 10
}

const DEFAULT_COST = 1

const costFor = (agent) => COST[agent] ?? DEFAULT_COST

const sessionPayload = (user) => ({
    userId: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    plan: user.plan,
    credits: user.credits,
    totalCredits: user.totalCredits,
    planExpiresAt: user.planExpiresAt
})

// Rewrites the cached session after a plan/credit change without extending its
// lifetime - a credit deduction must not silently renew a 7 day session.
const refreshSession = async (user) => {
    const sessionId = await redis.get(`user-session-${user._id}`)
    if (!sessionId) {
        return
    }
    const ttl = await redis.ttl(`session-${sessionId}`)
    await redis.set(
        `session-${sessionId}`,
        JSON.stringify(sessionPayload(user)),
        "EX",
        ttl > 0 ? ttl : SESSION_TTL
    )
}

export const login = async (req, res) => {
    try {
        const { token } = req.body
        const decoded = await getAuth(app).verifyIdToken(token)
        let user = await User.findOne({
            firebaseUid: decoded.uid
        })

        if (!user) {
            user = await User.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture
            })
        }

        // Retire any session this user still has open, so a fresh login
        // invalidates the previous cookie instead of leaving it valid for 7 days.
        const previousSessionId = await redis.get(`user-session-${user._id}`)
        if (previousSessionId) {
            await redis.del(`session-${previousSessionId}`)
        }

        const sessionId = crypto.randomUUID()
        await redis.set(`user-session-${user._id}`, sessionId, "EX", SESSION_TTL)
        await redis.set(
            `session-${sessionId}`,
            JSON.stringify(sessionPayload(user)),
            "EX",
            SESSION_TTL
        )

        res.cookie("session", sessionId, {
            ...sessionCookieOptions,
            maxAge: SESSION_TTL * 1000
        })

        return res.status(200).json(user)

    } catch (error) {
        console.error("login error", error)
        return res.status(500).json({ message: "login failed" })
    }
}

export const logOut = async (req, res) => {
    try {
        // This service has no cookie parser; the gateway resolves the session
        // cookie and forwards the id as x-session-id.
        const sessionId = req.headers["x-session-id"]

        if (sessionId) {
            const raw = await redis.get(`session-${sessionId}`)
            await redis.del(`session-${sessionId}`)

            if (raw) {
                const { userId } = JSON.parse(raw)
                const current = await redis.get(`user-session-${userId}`)
                if (current === sessionId) {
                    await redis.del(`user-session-${userId}`)
                }
            }
        }

        res.clearCookie("session", clearSessionCookieOptions)
        return res.status(200).json({ message: "logout successfully" })
    } catch (error) {
        console.error("logout error", error)
        return res.status(500).json({ message: "logout failed" })
    }
}

export const updateUserPayment = async (req, res) => {
    try {
        const { plan, credits, userId } = req.body

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({ message: "invalid userId" })
        }

        const user = await User.findByIdAndUpdate(
            userId,
            {
                $set: {
                    plan,
                    planExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                },
                $inc: { credits, totalCredits: credits }
            },
            { new: true }
        )

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        await refreshSession(user)

        return res.status(200).json({ success: true })

    } catch (error) {
        console.error("update user payment error", error)
        return res.status(500).json({ message: "update user payment failed" })
    }
}

export const deductCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({ message: "invalid userId" })
        }

        const requiredCredits = costFor(agent)

        // Conditional update: the balance check and the decrement are one
        // atomic operation, so concurrent requests cannot both pass the check.
        const user = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: requiredCredits } },
            { $inc: { credits: -requiredCredits } },
            { new: true }
        )

        if (!user) {
            const existing = await User.findById(userId).select("credits")
            if (!existing) {
                return res.status(404).json({ message: "user not found" })
            }
            return res.status(402).json({
                success: false,
                agent,
                required: requiredCredits,
                credits: existing.credits,
                message: `Not enough credits. ${agent} costs ${requiredCredits}, you have ${existing.credits}.`
            })
        }

        await refreshSession(user)

        return res.status(200).json({
            success: true,
            credits: user.credits,
            charged: requiredCredits
        })
    } catch (error) {
        console.error("deduct credits error", error)
        return res.status(500).json({ message: "deduct credits failed" })
    }
}

export const refundCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({ message: "invalid userId" })
        }

        const amount = costFor(agent)

        const user = await User.findByIdAndUpdate(
            userId,
            { $inc: { credits: amount } },
            { new: true }
        )

        if (!user) {
            return res.status(404).json({ message: "user not found" })
        }

        await refreshSession(user)

        return res.status(200).json({
            success: true,
            credits: user.credits,
            refunded: amount
        })
    } catch (error) {
        console.error("refund credits error", error)
        return res.status(500).json({ message: "refund credits failed" })
    }
}
