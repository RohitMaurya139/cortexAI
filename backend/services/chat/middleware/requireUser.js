// Every chat route is scoped to a single user. The gateway resolves the session
// and forwards the owner as x-user-id (stripping any client-supplied value), so
// a request without it is not a request we can safely authorise.
const requireUser = (req, res, next) => {
    const userId = req.headers["x-user-id"]

    if (!userId) {
        return res.status(401).json({ message: "unauthorized" })
    }

    req.userId = userId
    return next()
}

export default requireUser
