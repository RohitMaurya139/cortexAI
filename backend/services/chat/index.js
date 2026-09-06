// Must be the first import: ESM evaluates imported module bodies before
// any statement in this file, so a dotenv.config() call further down runs
// too late for modules that read process.env at module scope.
import "dotenv/config"
import express from "express"
import connectDb from "./config/db.js"
import router from "./routes/chat.routes.js"


const port =process.env.PORT

const app=express()
app.use(express.json())
// The health route has to be registered BEFORE the router. chat.routes.js
// applies requireUser to the whole router, so a router mounted at "/" answers
// GET / with 401 and this handler is never reached - which left the container
// permanently unhealthy even though the service was fine. agent/index.js
// already orders it this way; auth and billing survive the reverse order only
// because their routers carry no blanket middleware.
app.get("/",(req,res)=>{
    res.json({message:"hello from chat"})
})
app.use("/",router)

app.listen(port,()=>{
    console.log(`chat started at ${port}`)
    connectDb()
})
