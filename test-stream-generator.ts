import Redis from "ioredis";
import { config } from "./config/load";

const redis = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
    db: config.redis.db,
});

const STREAM_KEY = "test-stream";
const INTERVAL_MS = 10000;
const ITEMS_PER_BATCH = 10;

async function addTestItems() {
    console.log(`Adding ${ITEMS_PER_BATCH} items to stream "${STREAM_KEY}"...`);

    for (let i = 0; i < ITEMS_PER_BATCH; i++) {
        const timestamp = Date.now();
        await redis.xadd(
            STREAM_KEY,
            "*",
            "index", String(i),
            "timestamp", String(timestamp),
            "message", `Test message ${i} at ${new Date(timestamp).toISOString()}`,
            "random", String(Math.random().toFixed(4))
        );
    }

    const length = await redis.xlen(STREAM_KEY);
    console.log(`Done! Stream length: ${length}`);
}

console.log(`Starting test data generator...`);
console.log(`Adding ${ITEMS_PER_BATCH} items every ${INTERVAL_MS / 1000}s to "${STREAM_KEY}"`);
console.log(`Press Ctrl+C to stop\n`);

addTestItems();
setInterval(addTestItems, INTERVAL_MS);
