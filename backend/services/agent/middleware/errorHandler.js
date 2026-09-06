// Express only treats a four-argument function as an error handler, and it must
// be registered after every route.
export const errorHandler = (err, req, res, next) => {
    console.error("agent error:", err)

    // Failures bubbling up from calls to other services. Axios puts the real
    // status and body on err.response; err.data is undefined here, which is why
    // forwarding it produced an empty body.
    if (err.response) {
        return res.status(err.response.status).json(
            err.response.data ?? { message: "upstream service error" }
        )
    }

    // Upload rejections raised by multer itself.
    if (err.name === "MulterError") {
        const message = err.code === "LIMIT_FILE_SIZE"
            ? "File is too large. The maximum upload size is 20MB."
            : `Upload rejected (${err.code}).`
        return res.status(400).json({ message })
    }

    // Errors we raise deliberately: rate limit (429), insufficient credits
    // (402), rejected upload type (400). These carry a status, and usually a
    // structured payload.
    if (err.status) {
        return res.status(err.status).json(
            err.data ?? { message: err.message || "request failed" }
        )
    }

    // Anything unexpected: log the detail above, return nothing internal.
    return res.status(500).json({ message: "agent request failed" })
}

export const notFoundHandler = (req, res) => {
    return res.status(404).json({ message: "not found" })
}
