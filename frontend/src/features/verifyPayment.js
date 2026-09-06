import api from "../../utils/axios"

export const verifyPayment = async (payload) => {
    try {
        const { data } = await api.post("/api/billing/verify", payload)
        return { ok: true, data }
    } catch (error) {
        const message = error?.response?.data?.message
            || "We couldn't confirm your payment. If you were charged, it will be credited shortly."
        console.error("verify payment failed", error?.response?.data || error.message)
        return { ok: false, message }
    }
}
