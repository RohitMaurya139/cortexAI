import axios from "axios"

const internalHeaders = () => {
    const key = process.env.INTERNAL_API_KEY
    if (!key) {
        throw new Error("INTERNAL_API_KEY is not set")
    }
    return { "x-internal-key": key }
}

// Charged BEFORE the agent does any work. Throws on refusal so an agent never
// spends an LLM call on a user who cannot pay for it - the old helper swallowed
// the auth service's rejection and let the request through for free.
export const chargeCredits = async (userId, agent) => {
    try {
        const { data } = await axios.post(
            `${process.env.AUTH_SERVICE}/deduct-credits`,
            { userId, agent },
            { headers: internalHeaders() }
        )
        return data
    } catch (err) {
        const response = err?.response
        console.error(`charge credits failed for ${agent}`, response?.data || err.message)

        const error = new Error(response?.data?.message || `could not charge credits for ${agent}`)
        error.status = response?.status || 502
        error.data = response?.data || {
            success: false,
            agent,
            message: "Billing is temporarily unavailable. Please try again."
        }
        throw error
    }
}

// Best effort - a failed refund is logged but must not mask the original error.
export const refundCredits = async (userId, agent) => {
    try {
        await axios.post(
            `${process.env.AUTH_SERVICE}/refund-credits`,
            { userId, agent },
            { headers: internalHeaders() }
        )
        return true
    } catch (err) {
        console.error(
            `refund credits failed for ${userId}/${agent}`,
            err?.response?.data || err.message
        )
        return false
    }
}
