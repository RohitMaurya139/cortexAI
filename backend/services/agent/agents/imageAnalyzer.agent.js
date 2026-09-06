
import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { getModel } from "../config/llmModels.js"
import fs from "fs/promises"
import { chargeCredits, refundCredits } from "../utils/credits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { STREAM_TO_USER } from "../config/streaming.js"

export const imageAnalyzer =async (state) => {
    let charged = false

    try {
        // Both guards live inside the try so a rate-limit rejection still runs
        // the finally block below and cleans up the uploaded temp file.
        await checkAgentLimit(state.userId, "image")
        await chargeCredits(state.userId, "vision")
        charged = true

        const llm = await getModel("imageAnalyzer")

        const imageBuffer = await fs.readFile(state.file.path)
        const base64Image = imageBuffer.toString("base64")

        const messages = [
            new SystemMessage(
                `You are CortexAI image analyzer Agent.

Rules:

- Analyze only the uploaded image.
- Answer the user's question accurately.
- If text exists in the image, extract it.
- If charts or tables exist, explain them.
- If something is unclear, say so.
- Use Markdown when helpful.
- Do not hallucinate.
`
            ),
            new HumanMessage(
                {
                    content: [
                        {
                            type: "text",
                            text: state.prompt || "analyze the image"
                        },
                        {
                            type:"image_url",
                            "image_url":{
                                url:`data:${state.file.mimetype};base64,${base64Image}`
                            }
                        }
                    ]
                }

            )
        ]

const response=await llm.invoke(messages, STREAM_TO_USER)
return {
    ...state,
    aiResponse:response.content
}

    } catch (error) {
       console.log(error)
       if (charged) {
           await refundCredits(state.userId, "vision")
       }
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to analyze image"
        
}
    }
    finally{
      if (state.file?.path) {
        await fs.unlink(state.file.path).catch(() => {})
      }
    }
}
