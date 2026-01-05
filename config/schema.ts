import { z } from "zod";

export const RedisConfigSchema = z.object({
  host: z.string().default("127.0.0.1"),
  port: z.number().int().min(1).max(65535).default(6379),
  password: z.string().optional(),
  db: z.number().int().min(0).max(15).default(0),
});

export const ServerConfigSchema = z.object({
  port: z.number().int().min(1).max(65535).default(4000),
});

export const ConfigSchema = z.object({
  redis: RedisConfigSchema,
  server: ServerConfigSchema,
});

export type RedisConfig = z.infer<typeof RedisConfigSchema>;
export type ServerConfig = z.infer<typeof ServerConfigSchema>;
export type Config = z.infer<typeof ConfigSchema>;
