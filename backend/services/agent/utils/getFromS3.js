import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3 } from "../config/s3.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";

// How long a generated download link stays valid, in SECONDS.
//
// This is the single source of truth. Callers used to pass their own value and
// then hand-write the expiry into the reply, so the two drifted: pdf and vision
// passed 24*60 - 24 hours written in minutes against a seconds parameter, so
// 24 minutes - while every reply claimed 10 minutes, which was just this
// function's old default. Change it here and the wording follows.
export const DOWNLOAD_TTL_SECONDS = 24 * 60 * 60

const formatDuration = (seconds) => {
  const unit = (n, name) => `${n} ${name}${n === 1 ? "" : "s"}`
  if (seconds % 3600 === 0) return unit(seconds / 3600, "hour")
  if (seconds % 60 === 0) return unit(seconds / 60, "minute")
  return unit(seconds, "second")
}

export const DOWNLOAD_TTL_LABEL = formatDuration(DOWNLOAD_TTL_SECONDS)

export const getFromS3 = async (filename, expiresIn = DOWNLOAD_TTL_SECONDS) => {
  return await getSignedUrl(
    s3,
    new GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: filename
    }
    ),
    { expiresIn }
  )
}
