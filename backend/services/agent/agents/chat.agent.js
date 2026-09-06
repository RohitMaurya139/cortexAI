import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages"
import { getModel } from "../config/llmModels.js"
import { getMemory } from "../config/memory.js"
import { chargeCredits, refundCredits } from "../utils/credits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { STREAM_TO_USER } from "../config/streaming.js"

export const chatAgent = async (state) => {

    let charged = false

    // Whether this turn was already paid for at the search node. "ok" and
    // "empty" both came out of the search agent's success path, so the charge
    // stands; "failed" means the search agent already refunded itself, and the
    // user should just pay the ordinary chat price for the answer they get.
    const searchPaid = state.searchStatus === "ok" || state.searchStatus === "empty"

    try {

        // Charging here as well billed 6 credits for a single search request
        // (5 + 1) and consumed a slot in the chat bucket on top of the search
        // one, so heavy search use quietly ate the chat allowance. The search
        // price is set to cover the synthesis that follows it.
        if (!searchPaid) {
            await checkAgentLimit(state.userId, "chat")
            await chargeCredits(state.userId, "chat")
            charged = true
        }

        const llm = await getModel("chat")

    const history = await getMemory(state.conversationId, state.userId)

   const searchFailed = state.searchStatus === "failed" || state.searchStatus === "empty"

   const searchContext = state.searchResults ? `
   Web Search Results:

${JSON.stringify(state.searchResults)}

Answer the user using only the above search results.
` : searchFailed ? `
   A web search was attempted for this question but returned nothing usable.

Answer from your own knowledge, and tell the user plainly that you could not
check live sources, so anything recent may be missing or out of date.
` : ""


    const systemPrompt = `
    You are CortexAI, an intelligent AI assistant.

 
    ${searchContext}

    If searchContext exists:

- Use search results to answer.
- Do not mention internal tools.


    Rules:

- For simple questions, greetings, and short queries, respond naturally in plain text.
- For technical, educational, coding, or detailed topics, use clean Markdown.


 Formatting:

- Use # for titles and ## for sections.
- Leave a blank line after headings.
- Use bullet points for lists.
- Use numbered lists for steps.
- Use fenced code blocks with language tags for code.
- Keep paragraphs short and readable.
- Never write headings and content on the same line.
- Never generate large walls of text.
`
    const messages = [
        new SystemMessage(systemPrompt)
    ]

    history.forEach(msg => {
        if (msg.role == "user") {
            messages.push(new HumanMessage(msg.content))
        }
        if (msg.role == "assistant") {
            messages.push(new AIMessage(msg.content))
        }
    });

    messages.push(new HumanMessage(state.prompt))





    const response = await llm.invoke(messages, STREAM_TO_USER)

    return {
        ...state,
        aiResponse: response.content,
        
    }
    } catch (error) {
        console.log(error)
        if (charged) {
            await refundCredits(state.userId, "chat")
        } else if (searchPaid) {
            // The turn was billed at the search node and the answer never
            // arrived, so that is the charge to give back. These two branches
            // are mutually exclusive, so a turn can never be refunded twice.
            await refundCredits(state.userId, "search")
        }
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to generate chat"
        }
        
    
    }
   
}
