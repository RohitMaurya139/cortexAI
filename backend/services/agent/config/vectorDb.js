import { QdrantVectorStore } from "@langchain/qdrant";
import axios from "axios"
import { embeddings } from "./embeddings.js";
import redis from "../../../shared/redis/redis.js"
import dotenv from "dotenv"
dotenv.config()

// Bump when the embedding model or chunking changes, so stale vectors written
// by an older configuration are never queried alongside new ones.
export const INDEX_VERSION = "v1"

const REGISTRY_KEY = "pdfrag:collections"
const MAX_COLLECTIONS = 50
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

const baseUrl = () => (process.env.QDRANT_URL || "").replace(/\/+$/, "")

const apiHeaders = () => process.env.QDRANT_API_KEY
    ? { "api-key": process.env.QDRANT_API_KEY }
    : {}

const storeConfig = (collectionName) => ({
    url: baseUrl(),
    collectionName,
    ...(process.env.QDRANT_API_KEY ? { apiKey: process.env.QDRANT_API_KEY } : {})
})

export const collectionExists = async (collectionName) => {
    try {
        await axios.get(`${baseUrl()}/collections/${collectionName}`, { headers: apiHeaders() })
        return true
    } catch (error) {
        if (error?.response?.status === 404) {
            return false
        }
        throw error
    }
}

export const deleteCollection = async (collectionName) => {
    try {
        await axios.delete(`${baseUrl()}/collections/${collectionName}`, { headers: apiHeaders() })
        return true
    } catch (error) {
        if (error?.response?.status === 404) {
            return true
        }
        console.error(`failed to delete qdrant collection ${collectionName}:`,
            error?.response?.data || error.message)
        return false
    }
}

// Embeds and writes a brand new collection.
export const ingestDocuments = async (docs, collectionName) =>
    QdrantVectorStore.fromDocuments(docs, embeddings, storeConfig(collectionName))

// Attaches to a collection that already holds the vectors - no embedding cost.
export const openCollection = async (collectionName) =>
    QdrantVectorStore.fromExistingCollection(embeddings, storeConfig(collectionName))

export const touchCollection = async (collectionName) => {
    try {
        await redis.zadd(REGISTRY_KEY, Date.now(), collectionName)
    } catch (error) {
        console.error("could not record collection use:", error.message)
    }
}

// Qdrant has no collection level TTL, so retention is tracked here: a sorted
// set scored by last use. Without this every upload left a collection behind
// forever.
export const evictStaleCollections = async () => {
    const evicted = []
    try {
        const expired = await redis.zrangebyscore(REGISTRY_KEY, "-inf", Date.now() - MAX_AGE_MS)
        const overflow = await redis.zrange(REGISTRY_KEY, 0, -(MAX_COLLECTIONS + 1))

        for (const name of new Set([...expired, ...overflow])) {
            if (await deleteCollection(name)) {
                await redis.zrem(REGISTRY_KEY, name)
                evicted.push(name)
            }
        }

        if (evicted.length) {
            console.log(`evicted ${evicted.length} stale pdf collection(s): ${evicted.join(", ")}`)
        }
    } catch (error) {
        console.error("collection eviction failed:", error.message)
    }
    return evicted
}
