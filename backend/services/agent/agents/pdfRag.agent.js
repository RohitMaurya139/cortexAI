import fs from "fs"
import crypto from "crypto"
import { PDFParse } from "pdf-parse"
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"
import {
    INDEX_VERSION,
    collectionExists,
    evictStaleCollections,
    ingestDocuments,
    openCollection,
    touchCollection
} from "../config/vectorDb.js"
import { getModel } from "../config/llmModels.js"
import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { chargeCredits, refundCredits } from "../utils/credits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { STREAM_TO_USER } from "../config/streaming.js"

export const pdfRag = async (state) => {
   let charged = false

   try {
    await checkAgentLimit(state.userId, "pdf")
    await chargeCredits(state.userId, "pdf")
    charged = true

      const buffer = fs.readFileSync(state.file.path)

      // Content addressed: the collection name is derived from the bytes of the
      // PDF, so re-uploading the same document reuses the vectors that are
      // already there instead of parsing, chunking and re-embedding it. The
      // previous `pdf-${Date.now()}` name guaranteed a fresh collection - and a
      // fresh embedding bill - on every single message.
      //
      // Two users uploading byte-identical files share a collection. That
      // discloses nothing: computing the name requires already holding the file.
      const fingerprint = crypto.createHash("sha256").update(buffer).digest("hex").slice(0, 32)
      const collectionName = `pdf-${INDEX_VERSION}-${fingerprint}`

      let store

      if (await collectionExists(collectionName)) {
        store = await openCollection(collectionName)
      } else {
        const pdf = new PDFParse({ data: buffer })
        const result = await pdf.getText()
        const text = (result.text || "").trim()

        if (!text) {
            return {
                ...state,
                aiResponse: "I couldn't read any text from that PDF. If it is a scan or an image-only document, it needs OCR before I can answer questions about it."
            }
        }

        const splitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 200
        })

        const docs = await splitter.createDocuments([text])
        store = await ingestDocuments(docs, collectionName)

        // Only prune when something new was actually added.
        await evictStaleCollections()
      }

      await touchCollection(collectionName)

      const relevantDocs = await store.similaritySearch(state.prompt, 5)

      const context = relevantDocs.map(d => d.pageContent).join("\n\n")

      const llm = await getModel("pdf-rag")

       const messages=[
        new SystemMessage(`You are CortexAI PDF Assistant.

Rules:

- Answer ONLY from the uploaded PDF.

- Never make up information.

- If the answer is not present in the PDF, reply:

"I couldn't find this information in the uploaded PDF."

- Use Markdown formatting.
`),

new HumanMessage(`
    Context:${context}
     Question:${state.prompt}
    `)
       ]


      const response = await llm.invoke(messages, STREAM_TO_USER)
      return {
        ...state,
        aiResponse: response.content
      }



   } catch (error) {
    console.log(error)
    if (charged) {
        await refundCredits(state.userId, "pdf")
    }
         return {
            ...state,
            aiResponse:error?.data?.message || "failed to analyze pdf"
        }
   }finally{
         if (state.file?.path && fs.existsSync(state.file.path)) {
            fs.unlinkSync(state.file.path)
         }
   }


}
