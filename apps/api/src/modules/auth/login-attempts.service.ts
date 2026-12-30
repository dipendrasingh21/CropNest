import { AppError } from "../../common/errors/app-error";
import { redisConfig } from "../../config/redis";

const LOGIN_ATTEMPT_TTL_SECONDS = 15 * 60;

type MemoryCounter = {
  count: number;
  expiresAt: number;
};

const memoryCounters = new Map<string, MemoryCounter>();

function activeMemoryCounter(key: string): MemoryCounter | undefined {
  const counter = memoryCounters.get(key);
  if (counter && counter.expiresAt <= Date.now()) {
    memoryCounters.delete(key);
    return undefined;
  }
  return counter;
}

function unavailableError(): AppError {
  return new AppError("Login protection is temporarily unavailable", {
    code: "LOGIN_ATTEMPT_STORE_UNAVAILABLE",
    statusCode: 503,
  });
}

function redisClient() {
  if (!redisConfig.isConfigured) return null;
  const client = redisConfig.client;
  if (!client) throw unavailableError();
  return client;
}

export const loginAttemptTracker = {
  async failedCount(key: string): Promise<number> {
    const client = redisClient();
    if (!client) return activeMemoryCounter(key)?.count ?? 0;

    try {
      const value = await client.get(key);
      if (value === null) return 0;
      const count = Number(value);
      if (!Number.isSafeInteger(count) || count < 0) throw unavailableError();
      return count;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw unavailableError();
    }
  },

  async recordFailure(key: string): Promise<number> {
    const client = redisClient();
    if (!client) {
      const current = activeMemoryCounter(key);
      const count = (current?.count ?? 0) + 1;
      memoryCounters.set(key, {
        count,
        expiresAt: current?.expiresAt ?? Date.now() + LOGIN_ATTEMPT_TTL_SECONDS * 1000,
      });
      return count;
    }

    try {
      const results = await client.multi().incr(key).expire(key, LOGIN_ATTEMPT_TTL_SECONDS).exec();
      const count = results?.[0]?.[1];
      if (!results || results.some(([error]) => error) || typeof count !== "number") {
        throw unavailableError();
      }
      return count;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw unavailableError();
    }
  },

  async clear(key: string): Promise<void> {
    const client = redisClient();
    if (!client) {
      memoryCounters.delete(key);
      return;
    }

    try {
      await client.del(key);
    } catch {
      throw unavailableError();
    }
  },
};
