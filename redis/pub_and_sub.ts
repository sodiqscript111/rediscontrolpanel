import { Redis } from "ioredis";

interface PubSubChannelInfo {
  name: string;
  subscribers: number;
}

interface PubSubMessage {
  channel: string;
  payload: string;
  timestamp: number;
}

export async function get_pubsub_channels(redis: Redis, pattern: string = "*"): Promise<PubSubChannelInfo[]> {
  const activeNames = (await redis.pubsub("CHANNELS", pattern)) as string[];
  if (activeNames.length === 0) return [];

  const rawStats = (await redis.pubsub(
    "NUMSUB",
    ...activeNames
  )) as (string | number)[];

  const channels: PubSubChannelInfo[] = [];
  for (let i = 0; i < rawStats.length; i += 2) {
    channels.push({
      name: rawStats[i] as string,
      subscribers: rawStats[i + 1] as number,
    });
  }
  return channels;
}

export async function capture_live_messages(
  redis: Redis,
  channel: string,
  timeoutMs: number = 2000
): Promise<PubSubMessage[]> {
  const messages: PubSubMessage[] = [];

  const subscriber = redis.duplicate();

  return new Promise((resolve) => {
    subscriber.subscribe(channel);

    subscriber.on("message", (chan, message) => {
      messages.push({
        channel: chan,
        payload: message,
        timestamp: Date.now(),
      });
    });

    setTimeout(async () => {
      await subscriber.quit();
      resolve(messages);
    }, timeoutMs);
  });
}