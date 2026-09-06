// Must be the first import: ESM evaluates imported module bodies before
// any statement in this file, so a dotenv.config() call further down runs
// too late for modules that read process.env at module scope.
import "dotenv/config"
import express from "express"
import connectDb from "./config/db.js"
import router from "./routes/agent.route.js"
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js"

const port = process.env.PORT

const app = express()

app.use(express.json())

app.get("/", (req, res) => {
    res.json({ message: "hello from agent" })
})

app.use("/", router)

app.use(notFoundHandler)
app.use(errorHandler)

app.listen(port, () => {
    console.log(`agent started at ${port}`)
    connectDb()
})
