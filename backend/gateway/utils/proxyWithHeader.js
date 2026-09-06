import proxy from "express-http-proxy"

// Headers the gateway owns. A client must never be able to supply these:
// downstream services trust them as identity, so they are stripped from the
// incoming request before the gateway sets its own values.
const RESERVED_HEADERS = ["x-user-id", "x-session-id", "x-internal-key"]

// STREAMING: the agent service replies with server-sent events, and this proxy
// forwards them as they arrive rather than buffering the whole body.
//
// That is not something we switch on - express-http-proxy decides it for us:
//
//   resolved.stream = !skipToNextHandlerFilter && !userResDecorator
//                     && !userResHeaderDecorator          (lib/resolveOptions.js)
//
// Passing `stream: true` has no effect; it is overwritten. Adding any one of
// those three response modifiers silently turns streaming off, and the symptom
// is subtle - replies still arrive, just all at once at the end. Do not add one
// here. gateway/test/streaming.test.js fails if anyone does.
export const proxyWithHeader = (serviceUrl) => {
    return proxy(serviceUrl, {
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            RESERVED_HEADERS.forEach((h) => {
                delete proxyReqOpts.headers[h]
            })

            if (srcReq.user) {
                proxyReqOpts.headers["x-user-id"] = srcReq.user.userId
            }

            if (srcReq.sessionId) {
                proxyReqOpts.headers["x-session-id"] = srcReq.sessionId
            }

            return proxyReqOpts
        }
    })
}
