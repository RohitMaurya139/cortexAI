import axios from "axios"

// Returns null when the fetch itself failed, [] when the conversation is empty.
// The caller relies on that distinction so a transient failure is not cached
// as "this conversation has no history".
export const getMessages = async (conversationId, userId) => {
    try {
        const { data } = await axios.get(
            `${process.env.CHAT_SERVICE}/get-messages/${conversationId}`,
            { headers: { "x-user-id": userId } }
        )
        return Array.isArray(data) ? data : []
    } catch (error) {
        console.error("get messages error", error?.response?.data || error.message)
        return null
    }
}
