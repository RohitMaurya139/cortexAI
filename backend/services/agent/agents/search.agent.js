import { checkAgentLimit } from "../config/agentLimit.js"
import { searchTool } from "../config/tavily.js"
import { chargeCredits, refundCredits } from "../utils/credits.js"

export const searchAgent = async (state) => {
    let charged = false

    try {
        await checkAgentLimit(state.userId, "search")
        await chargeCredits(state.userId, "search")
        charged = true

        const results = await searchTool.invoke({
            query: state.prompt
        })

        const hits = Array.isArray(results?.results) ? results.results : []

        return {
            ...state,
            searchResults: hits.length ? results : null,
            searchStatus: hits.length ? "ok" : "empty",
            images: results?.images ?? []
        }
    } catch (error) {
        console.log(error)
        if (charged) {
            await refundCredits(state.userId, "search")
        }
        // This node always flows on to the chat agent, so setting aiResponse
        // here was pointless - chat overwrote it. Signal the failure instead
        // and let chat answer from its own knowledge, saying so. Returning []
        // was actively harmful: an empty array is truthy, so chat told the
        // model to "answer using only the above search results" with nothing
        // above it.
        return {
            ...state,
            searchResults: null,
            searchStatus: "failed",
            images: []
        }
    }
}
