const { Queue } = require("bullmq")
const IORedis = require("ioredis")

const connection = new IORedis({
    host: "localhost",
    port: 6379,
    maxRetriesPerRequest: null,
})

export const screeningQueue = new Queue("screening-processing", {
    connection
})

