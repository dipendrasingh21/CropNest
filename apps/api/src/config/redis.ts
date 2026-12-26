import Redis from "ioredis";

let redisClient: Redis | null = null;
let configured: boolean | null = null;

function isConfiguredFlag(): boolean {
  if (configured === null) {
    configured = Boolean(process.env.REDIS_URL);
  }
  return configured;
}

function getClient(): Redis | null {
  if (!isConfiguredFlag()) {
    return null;
  }
  if (!redisClient) {
    try {
      redisClient = new Redis(process.env.REDIS_URL as string, {
        maxRetriesPerRequest: 1,
        lazyConnect: true,
        enableOfflineQueue: false,
      });
    } catch {
      redisClient = null;
    }
  }
  return redisClient;
}

export const redisConfig = {
  get isConfigured(): boolean {
    return isConfiguredFlag();
  },
  get client(): Redis | null {
    return getClient();
  },
};

export async function pingRedis(): Promise<{ ok: boolean; latencyMs?: number }> {
  const client = getClient();
  if (!client) {
    return { ok: false };
  }
  const start = Date.now();
  try {
    const pong = await client.ping();
    return { ok: pong === "PONG", latencyMs: Date.now() - start };
  } catch {
    return { ok: false };
  }
}

export async function clearAppCache(): Promise<{
  performed: boolean;
  reason?: string;
  keysCleared?: number;
}> {
  const client = getClient();
  if (!client) {
    return { performed: false, reason: "NOT_CONFIGURED" };
  }
  try {
    const keys = await client.keys("scs:*");
    if (keys.length > 0) {
      await client.del(...keys);
    }
    return { performed: true, keysCleared: keys.length };
  } catch (err) {
    const message = err instanceof Error ? err.message : "redis_error";
    return { performed: false, reason: message };
  }
}
