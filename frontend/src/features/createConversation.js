import api from "../../utils/axios"

// null on failure. Returning [] handed the caller an array it then treated as a
// conversation object, so conversation._id was undefined and the request went
// out with no conversation at all.
export const createConversation = async () => {
    try {
        const { data } = await api.get("/api/chat/create-conversation")
        return data
    } catch (error) {
        console.error("create conversation failed", error?.response?.data || error.message)
        return null
    }
}
