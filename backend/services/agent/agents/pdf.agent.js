import { getModel } from "../config/llmModels.js"
import { generatePdf } from "../utils/generatePdf.js"
import { DOWNLOAD_TTL_LABEL, getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { chargeCredits, refundCredits } from "../utils/credits.js"
import { parseJsonResponse } from "../utils/parseJsonResponse.js"
import { checkAgentLimit } from "../config/agentLimit.js"

export const pdfAgent=async (state) => {
    let charged = false

    try {
        await checkAgentLimit(state.userId, "pdf")
        await chargeCredits(state.userId, "pdf")
        charged = true

        const llm=await getModel("pdf")
        const prompt=`
        You are an expert document writer.

Return ONLY valid JSON.

Do NOT return markdown.

Do NOT return explanations.

Structure:

{
"title":"",
"subtitle":"",
"sections":[
{
"heading":"",
"points":[]
}
]
}

Generate 4-8 sections.

Each section should have 3-6 concise bullet points.

Topic:

${state.prompt}
        `

        const res=await llm.invoke(prompt)
        const data = parseJsonResponse(
            res.content,
            "PDF",
            (d) => Array.isArray(d?.sections) && d.sections.length > 0
        )

        const pdfBuffer=await generatePdf(data)

        const filename=`pdf-${Date.now()}.pdf`
        await uploadToS3(filename,pdfBuffer,"application/pdf")

        const downloadUrl=await getFromS3(filename)

        return {
          ...state,
          aiResponse:`# PDF Generated

**${data.title}**

📥 [Download PDF](${downloadUrl})

_Link expires in ${DOWNLOAD_TTL_LABEL}._`
        }

    } catch (error) {
       console.log(error)
       if (charged) {
           await refundCredits(state.userId, "pdf")
       }
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to generate pdf"
        }
    }
}
