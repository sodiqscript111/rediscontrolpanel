import { Redis } from "ioredis";

interface StreamInfo {
  length: number;
  radix_tree_keys: number;
  radix_tree_nodes: number;
  groups: number;
  last_generated_id: string;
  first_entry: [string, string[]] | null;
  last_entry: [string, string[]] | null;
}

function parseRedisResponse(reply: any[]): Record<string, any> {
  const obj: Record<string, any> = {};
  for (let i = 0; i < reply.length; i += 2) {
    obj[reply[i]] = reply[i + 1];
  }
  return obj;
}

export async function get_stream_info(redis: Redis, streamKey: string): Promise<StreamInfo> {
  const rawInfo = (await redis.xinfo("STREAM", streamKey)) as any[];
  const parsed = parseRedisResponse(rawInfo);

  return {
    length: parsed.length,
    radix_tree_keys: parsed["radix-tree-keys"],
    radix_tree_nodes: parsed["radix-tree-nodes"],
    groups: parsed.groups,
    last_generated_id: parsed["last-generated-id"],
    first_entry: parsed["first-entry"],
    last_entry: parsed["last-entry"],
  };
}

export async function get_stream_entries(redis: Redis, streamKey: string, id: string = "-", count: number = 10): Promise<[string, string[]][]> {
  const entries = await redis.xrange(streamKey, id, "+", "COUNT", count);
  return entries.map(entry => [entry[0], entry[1]]);
}

export async function delete_stream(redis: Redis, streamKey: string): Promise<void> {
  await redis.del(streamKey);
}

export async function delete_stream_entry(redis: Redis, streamKey: string, id: string): Promise<number> {
  const deleted = await redis.xdel(streamKey, id);
  return deleted;
}

export async function retry_stream_entry(redis: Redis, streamKey: string, group: string, id: string): Promise<void> {
  const original = await redis.xrange(streamKey, id, id);
  if (original.length === 0) return;

  const data = original[0][1];

  await redis.xack(streamKey, group, id);
  await redis.xadd(streamKey, "*", ...data, "retry_count", "1");
}

