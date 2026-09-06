// Must be the first import: ESM evaluates imported module bodies before
// any statement in this file, so a dotenv.config() call further down runs
// too late for modules that read process.env at module scope.
import "dotenv/config"
import express from "express"
import connectDb from "./config/db.js"
import router from "./routes/billing.route.js"


const port =process.env.PORT

const app=express()
app.use(express.json())
app.use("/",router)
app.get("/",(req,res)=>{
    res.json({message:"hello from billing"})
})

app.listen(port,()=>{
    console.log(`billing started at ${port}`)
    connectDb()
})
