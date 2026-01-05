import express from "express";
import cors from "cors";
import Redis from "ioredis";
import { config } from "./config/load";
import {
  get_stream_info,
  get_stream_entries,
  delete_stream,
  delete_stream_entry,
  retry_stream_entry,
} from "./redis/stream";
import {
  get_pubsub_channels,
  capture_live_messages,
} from "./redis/pub_and_sub";

const app = express();
app.use(cors());
app.use(express.json());

const redis = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  db: config.redis.db,
  lazyConnect: true,
  maxRetriesPerRequest: 2,
});

app.get("/health", async (_, res) => {
  res.json({ status: "ok" });
});

app.get("/redis/health", async (_, res) => {
  try {
    await redis.connect();

    const info = await redis.info();
    const dbSize = await redis.dbsize();

    res.json({
      connected: true,
      keys: dbSize,
      info: info.split("\n").slice(0, 10),
    });
  } catch (err) {
    res.status(503).json({
      connected: false,
      error: "Redis unavailable",
    });
  }
});

app.get("/redis/stats", async (_, res) => {
  try {
    const info = await redis.info();
    const dbSize = await redis.dbsize();

    const parseInfo = (section: string, key: string): string => {
      const regex = new RegExp(`${key}:(.+)`);
      const match = info.match(regex);
      return match ? match[1].trim() : "0";
    };

    const usedMemory = parseInfo("Memory", "used_memory_human");
    const uptimeSeconds = parseInt(parseInfo("Server", "uptime_in_seconds")) || 0;
    const cpuSys = parseFloat(parseInfo("CPU", "used_cpu_sys")) || 0;
    const connectedClients = parseInt(parseInfo("Clients", "connected_clients")) || 0;

    const formatUptime = (seconds: number): string => {
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const mins = Math.floor((seconds % 3600) / 60);
      if (days > 0) return `${days}d ${hours}h`;
      if (hours > 0) return `${hours}h ${mins}m`;
      return `${mins}m`;
    };

    res.json({
      connected: true,
      keys: dbSize,
      memory: usedMemory || "0B",
      uptime: formatUptime(uptimeSeconds),
      cpu: Math.round(cpuSys * 100) / 100,
      clients: connectedClients,
    });
  } catch (err) {
    res.json({
      connected: false,
      keys: 0,
      memory: "-",
      uptime: "-",
      cpu: 0,
      clients: 0,
    });
  }
});

app.get("/redis/streams", async (_, res) => {
  try {
    const streams: string[] = [];
    let cursor = "0";

    do {
      const [nextCursor, keys] = await redis.scan(cursor, "COUNT", 100);
      cursor = nextCursor;

      for (const key of keys) {
        const type = await redis.type(key);
        if (type === "stream") {
          streams.push(key);
        }
      }
    } while (cursor !== "0");

    res.json({ streams });
  } catch (err) {
    res.status(500).json({ error: "Failed to scan streams" });
  }
});

app.get("/redis/streams/:key", async (req, res) => {
  try {
    const streamInfo = await get_stream_info(redis, req.params.key);
    res.json(streamInfo);
  } catch (err: any) {
    if (err.message?.includes("no such key")) {
      res.status(404).json({ error: "Stream not found" });
    } else {
      res.status(500).json({ error: "Failed to get stream info" });
    }
  }
});

app.get("/redis/streams/:key/entries", async (req, res) => {
  try {
    const startId = (req.query.start as string) || "-";
    const count = parseInt(req.query.count as string) || 10;
    const entries = await get_stream_entries(redis, req.params.key, startId, count);
    res.json({ entries });
  } catch (err) {
    res.status(500).json({ error: "Failed to get stream entries" });
  }
});

app.delete("/redis/streams/:key", async (req, res) => {
  try {
    await delete_stream(redis, req.params.key);
    res.json({ success: true, message: `Stream ${req.params.key} deleted` });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete stream" });
  }
});

app.delete("/redis/streams/:key/entries/:id", async (req, res) => {
  try {
    const deleted = await delete_stream_entry(redis, req.params.key, req.params.id);
    res.json({ success: true, deleted });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete stream entry" });
  }
});

app.post("/redis/streams/:key/retry", async (req, res) => {
  try {
    const { group, id } = req.body;
    if (!group || !id) {
      res.status(400).json({ error: "Missing required fields: group, id" });
      return;
    }
    await retry_stream_entry(redis, req.params.key, group, id);
    res.json({ success: true, message: "Entry re-queued" });
  } catch (err) {
    res.status(500).json({ error: "Failed to retry stream entry" });
  }
});

app.get("/redis/pubsub/channels", async (req, res) => {
  try {
    const pattern = (req.query.pattern as string) || "*";
    const channels = await get_pubsub_channels(redis, pattern);
    res.json({ channels });
  } catch (err) {
    res.status(500).json({ error: "Failed to get pubsub channels" });
  }
});

app.get("/redis/pubsub/channels/:channel/listen", async (req, res) => {
  try {
    const timeout = parseInt(req.query.timeout as string) || 2000;
    const messages = await capture_live_messages(redis, req.params.channel, timeout);
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: "Failed to capture messages" });
  }
});

app.post("/redis/pubsub/publish", async (req, res) => {
  try {
    const { channel, message } = req.body;
    if (!channel || !message) {
      res.status(400).json({ error: "Missing required fields: channel, message" });
      return;
    }
    const subscribers = await redis.publish(channel, message);
    res.json({ success: true, subscribers });
  } catch (err) {
    res.status(500).json({ error: "Failed to publish message" });
  }
});

let runtimeConfig = {
  redis: {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || "",
    db: config.redis.db,
  },
  server: {
    port: config.server.port,
  },
};

app.get("/config", (_, res) => {
  res.json({
    redis: {
      ...runtimeConfig.redis,
      password: runtimeConfig.redis.password ? "****" : "",
    },
    server: runtimeConfig.server,
  });
});

app.post("/config", async (req, res) => {
  try {
    const { redis: newRedisConfig, server: newServerConfig } = req.body;

    if (newRedisConfig) {
      const testRedis = new Redis({
        host: newRedisConfig.host || runtimeConfig.redis.host,
        port: newRedisConfig.port || runtimeConfig.redis.port,
        password: newRedisConfig.password || runtimeConfig.redis.password,
        db: newRedisConfig.db ?? runtimeConfig.redis.db,
        lazyConnect: true,
        connectTimeout: 5000,
      });

      try {
        await testRedis.connect();
        await testRedis.ping();
        await testRedis.disconnect();
      } catch (err) {
        return res.status(400).json({
          success: false,
          error: "Failed to connect with new configuration"
        });
      }

      runtimeConfig.redis = {
        host: newRedisConfig.host || runtimeConfig.redis.host,
        port: newRedisConfig.port || runtimeConfig.redis.port,
        password: newRedisConfig.password !== undefined ? newRedisConfig.password : runtimeConfig.redis.password,
        db: newRedisConfig.db ?? runtimeConfig.redis.db,
      };
    }

    if (newServerConfig) {
      runtimeConfig.server = {
        port: newServerConfig.port || runtimeConfig.server.port,
      };
    }

    res.json({ success: true, message: "Configuration updated" });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to update configuration" });
  }
});

const PORT = config.server.port;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
