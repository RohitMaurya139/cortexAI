import Redis from "ioredis"

// REDIS_URL is read at module load, so the environment must already be
// populated when this is imported. That is the entrypoint's job: every service
// index.js has `import "dotenv/config"` as its first import.
//
// This module deliberately does NOT load dotenv itself. shared/ resolves its
// dependencies from backend/node_modules, which only carries ioredis - adding
// a dotenv import here resolves in local development but fails at startup in
// the built image, where only the root package.json is installed.

const redis=new Redis(process.env.REDIS_URL)

redis.on("connect",()=>{
    console.log("redis connected")
})

export default redis