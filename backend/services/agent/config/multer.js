import fs from "fs"
import path from "path"
import crypto from "crypto"
import { fileURLToPath } from "url"
import multer from "multer"

const here = path.dirname(fileURLToPath(import.meta.url))

// Resolved against this module rather than process.cwd(). The previous
// path.resolve("./temp") created a stray temp directory whenever the service
// was started from anywhere other than the service root.
const uploadDir = path.join(here, "..", "temp")

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true })
}

const ALLOWED_EXTENSIONS = new Set([
    ".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".heic", ".heif"
])

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, uploadDir)
    },

    filename(req, file, cb) {
        // file.originalname is attacker controlled and nothing downstream reads
        // it - the agents only use file.path and file.mimetype - so it is
        // dropped rather than sanitised. That removes path traversal
        // ("../../x.png"), awkward characters, and same-name overwrites at once.
        // Date.now() alone also collided for uploads within the same
        // millisecond, so the random id carries the uniqueness.
        const ext = path.extname(file.originalname || "").toLowerCase()
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ""
        cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`)
    }
})

const fileFilter = (req, file, cb) => {
    if (file.mimetype === "application/pdf" || file.mimetype.startsWith("image/")) {
        return cb(null, true)
    }

    const error = new Error("Only PDF and image uploads are allowed.")
    error.status = 400
    cb(error)
}

export default multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 20 * 1024 * 1024
    }
})
