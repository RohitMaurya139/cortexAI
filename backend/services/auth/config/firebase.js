import "dotenv/config"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { cert, getApps, initializeApp } from "firebase-admin/app"

const here = path.dirname(fileURLToPath(import.meta.url))

// The service account is a secret, so it is not committed and must not be
// baked into the image. In deployed environments it arrives through the
// environment; the on-disk file is a local development convenience only.

const fromBase64 = () => {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
    if (!raw) {
        return null
    }
    try {
        return JSON.parse(Buffer.from(raw, "base64").toString("utf8"))
    } catch {
        throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 is set but is not valid base64-encoded JSON")
    }
}

const fromFields = () => {
    const projectId = process.env.FIREBASE_PROJECT_ID
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    const privateKey = process.env.FIREBASE_PRIVATE_KEY

    if (!projectId || !clientEmail || !privateKey) {
        return null
    }

    return {
        projectId,
        clientEmail,
        // Env vars carry the PEM on one line with literal \n escapes.
        privateKey: privateKey.replace(/\n/g, "\n")
    }
}

const fromFile = () => {
    const file = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
        || path.join(here, "..", "serviceAccountKey.json")

    if (!fs.existsSync(file)) {
        return null
    }

    try {
        return JSON.parse(fs.readFileSync(file, "utf8"))
    } catch {
        throw new Error(`${file} exists but is not valid JSON`)
    }
}

const loadCredentials = () => {
    const sources = [
        ["FIREBASE_SERVICE_ACCOUNT_BASE64", fromBase64],
        ["FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY", fromFields],
        ["serviceAccountKey.json on disk", fromFile]
    ]

    for (const [label, load] of sources) {
        const credentials = load()
        if (credentials) {
            console.log(`firebase credentials loaded from: ${label}`)
            return credentials
        }
    }

    throw new Error(
        "No Firebase credentials found. Set FIREBASE_SERVICE_ACCOUNT_BASE64, "
        + "or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY, "
        + "or place serviceAccountKey.json next to the auth service for local development."
    )
}

export const app = getApps().length
    ? getApps()[0]
    : initializeApp({ credential: cert(loadCredentials()) })
