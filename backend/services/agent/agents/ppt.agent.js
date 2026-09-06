import { getModel } from "../config/llmModels.js"
import { generatePpt } from "../utils/generatePpt.js"
import { DOWNLOAD_TTL_LABEL, getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { chargeCredits, refundCredits } from "../utils/credits.js"
import { parseJsonResponse } from "../utils/parseJsonResponse.js"
import { checkAgentLimit } from "../config/agentLimit.js"

export const pptAgent=async (state) => {
    let charged = false

    try {
        await checkAgentLimit(state.userId, "ppt")
        await chargeCredits(state.userId, "ppt")
        charged = true

        const llm=await getModel("ppt")
        const prompt=`You are a professional presentation designer.

Return ONLY valid JSON.

Format:

{
"title":"",
"subtitle":"",
"slides":[
{
"title":"",
"points":[
"",
"",
"",
""
]
}
]
}

Rules:

- Generate exactly 6 content slides.
- Each slide should have 4-6 concise bullet points.
- No markdown.
- No explanation.
- No code block.
- Return ONLY JSON.

Topic:

${state.prompt}`

const res=await llm.invoke(prompt)
const data = parseJsonResponse(
    res.content,
    "presentation",
    (d) => Array.isArray(d?.slides) && d.slides.length > 0
)
const ppt=await generatePpt(data)
const buffer=await ppt.write({
    outputType:"nodebuffer"
})

const filename=`ppt-${Date.now()}.pptx`

await uploadToS3(filename,buffer,"application/vnd.openxmlformats-officedocument.presentationml.presentation")
const downloadUrl=await getFromS3(filename)

return {
    ...state,
    aiResponse:`# ✅ Presentation Generated

**${data.title}**

📥 [Download PPT](${downloadUrl})

_Link expires in ${DOWNLOAD_TTL_LABEL}._`
}

    } catch (error) {
        console.log(error)
        if (charged) {
            await refundCredits(state.userId, "ppt")
        }
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to generate ppt"
        }
       

       
    }
}
