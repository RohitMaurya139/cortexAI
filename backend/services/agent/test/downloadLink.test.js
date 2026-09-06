import test, { before } from "node:test"
import assert from "node:assert/strict"

let getFromS3, DOWNLOAD_TTL_SECONDS, DOWNLOAD_TTL_LABEL

before(async () => {
    // getSignedUrl signs locally; no AWS call is made.
    process.env.AWS_REGION = "ap-south-1"
    process.env.AWS_ACCESS_KEY_ID = "AKIAIOSFODNN7EXAMPLE"
    process.env.AWS_SECRET_KEY = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
    process.env.AWS_BUCKET_NAME = "cortexai-test"
    ;({ getFromS3, DOWNLOAD_TTL_SECONDS, DOWNLOAD_TTL_LABEL } = await import("../utils/getFromS3.js"))
})

// The replies used to hard-code "10 minutes" - the function's old default -
// while passing 24*60 (24 minutes) or 24*60*60 (24 hours).
test("the signed link lives exactly as long as the label claims", async () => {
    const url = await getFromS3("pdf-123.pdf")
    const expires = Number(new URL(url).searchParams.get("X-Amz-Expires"))
    assert.equal(expires, DOWNLOAD_TTL_SECONDS,
        "the URL AWS signs must match the constant the label is derived from")
})

test("the label is derived from the constant, not written by hand", () => {
    const hours = DOWNLOAD_TTL_SECONDS / 3600
    assert.equal(DOWNLOAD_TTL_LABEL, `${hours} hour${hours === 1 ? "" : "s"}`)
})

test("an explicit expiry is still honoured", async () => {
    const url = await getFromS3("pdf-123.pdf", 600)
    assert.equal(Number(new URL(url).searchParams.get("X-Amz-Expires")), 600)
})

test("signs against the configured bucket and key", async () => {
    const url = new URL(await getFromS3("ppt-9.pptx"))
    assert.match(url.pathname, /ppt-9\.pptx$/)
    assert.match(url.host + url.pathname, /cortexai-test/)
})
