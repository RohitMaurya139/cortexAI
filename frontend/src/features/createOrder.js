import api from "../../utils/axios"

export const createOrder = async (plan) => {
    try {
        const { data } = await api.post("/api/billing/create", { plan })
        return data
    } catch (error) {
        console.error("create order failed", error?.response?.data || error.message)
        return null
    }
}
