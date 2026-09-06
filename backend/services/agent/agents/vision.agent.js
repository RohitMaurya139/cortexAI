import { getModel } from "../config/llmModels.js"
import axios from "axios"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { DOWNLOAD_TTL_LABEL, getFromS3 } from "../utils/getFromS3.js"
import { chargeCredits, refundCredits } from "../utils/credits.js"
import { checkAgentLimit } from "../config/agentLimit.js"

export const visionAgent=async (state) => {

    let charged = false

    try {
        await checkAgentLimit(state.userId, "image")
        await chargeCredits(state.userId, "vision")
        charged = true

        const llm=await getModel("image")
    const res=await llm.invoke(`
        You are an elite AI image prompt engineer.

Convert the user request into a highly detailed image generation prompt.

Requirements:

- Cinematic lighting
- Professional composition
- Ultra realistic
- High detail
- Beautiful color palette
- Sharp focus
- 8K quality
- Photorealistic
- Depth of field
- Professional photography
- Stunning visuals

Return only the image prompt.

User Request:
${state.prompt}

        `)

const prompt=res.content.trim()

const imageUrl=`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`

const imageRes=await axios.get(imageUrl,{responseType:"arraybuffer"})
const buffer=Buffer.from(imageRes.data)
const filename=`image-${Date.now()}.png`

await uploadToS3(filename,buffer,"image/png")
const downloadUrl=await getFromS3(filename)

return {
    ...state,
    aiResponse:`
![Generated Image](${downloadUrl})

📥 [Download Image](${downloadUrl})

⏳ Link expires in ${DOWNLOAD_TTL_LABEL}.`
}
    } catch (error) {
       console.log(error)
       if (charged) {
           await refundCredits(state.userId, "vision")
       }
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to generate image"
        }
    }
   


}
