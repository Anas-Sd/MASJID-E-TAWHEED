import { Redis } from "@upstash/redis";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  DEFAULT_TIMINGS,
  PRAYER_KEYS,
  type StoredPushSubscription,
  type TimingsData,
  normalize12hTime,
} from "./types";

const TIMINGS_KEY = "masjid:timings:v1";
const SUBS_KEY = "masjid:push_subs:v1";
const RATE_PREFIX = "masjid:head_rl:";

interface LocalStoreShape {
  timings: TimingsData;
  subscriptions: Record<string, StoredPushSubscription>;
  rateLimits: Record<string, { count: number; resetAt: number }>;
}

const LOCAL_STORE_PATH = path.join(process.cwd(), ".data", "store.json");

let memoryFallback: LocalStoreShape = {
  timings: structuredClone(DEFAULT_TIMINGS),
  subscriptions: {},
  rateLimits: {},
};

function getRedisClient(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export function isPersistentStoreConfigured(): boolean {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN) ||
      (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) ||
      !process.env.VERCEL
  );
}

async function readLocalStore(): Promise<LocalStoreShape> {
  if (process.env.VERCEL) {
    return memoryFallback;
  }
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreShape>;
    return {
      timings: parsed.timings ?? structuredClone(DEFAULT_TIMINGS),
      subscriptions: parsed.subscriptions ?? {},
      rateLimits: parsed.rateLimits ?? {},
    };
  } catch {
    return {
      timings: structuredClone(DEFAULT_TIMINGS),
      subscriptions: {},
      rateLimits: {},
    };
  }
}

async function writeLocalStore(data: LocalStoreShape): Promise<void> {
  if (process.env.VERCEL) {
    memoryFallback = data;
    return;
  }
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

function sanitizeTimings(input: Partial<TimingsData> | null | undefined): TimingsData {
  if (!input) return structuredClone(DEFAULT_TIMINGS);
  const prayers = { ...structuredClone(DEFAULT_TIMINGS.prayers) };
  for (const key of PRAYER_KEYS) {
    const row = input.prayers?.[key];
    if (row) {
      const azaan = normalize12hTime(row.azaan ?? "");
      const ekhamat = normalize12hTime(row.ekhamat ?? "");
      prayers[key] = {
        azaan: azaan ?? prayers[key].azaan,
        ekhamat: ekhamat ?? prayers[key].ekhamat,
      };
    }
  }
  return {
    hijriMonthArabic:
      input.hijriMonthArabic?.trim() || DEFAULT_TIMINGS.hijriMonthArabic,
    hijriYear: input.hijriYear?.trim() || DEFAULT_TIMINGS.hijriYear,
    prayers,
    updatedAt: input.updatedAt || DEFAULT_TIMINGS.updatedAt,
  };
}

export async function getTimings(): Promise<TimingsData> {
  const redis = getRedisClient();
  if (redis) {
    const stored = await redis.get<TimingsData>(TIMINGS_KEY);
    return sanitizeTimings(stored);
  }
  const local = await readLocalStore();
  return sanitizeTimings(local.timings);
}

export async function saveTimings(next: TimingsData): Promise<TimingsData> {
  const sanitized = sanitizeTimings({
    ...next,
    updatedAt: new Date().toISOString(),
  });
  const redis = getRedisClient();
  if (redis) {
    await redis.set(TIMINGS_KEY, sanitized);
    return sanitized;
  }
  const local = await readLocalStore();
  local.timings = sanitized;
  await writeLocalStore(local);
  return sanitized;
}

export async function getSubscriptions(): Promise<StoredPushSubscription[]> {
  const redis = getRedisClient();
  if (redis) {
    const all = await redis.hgetall<Record<string, StoredPushSubscription | string>>(
      SUBS_KEY
    );
    if (!all) return [];
    return Object.values(all)
      .map((item) => {
        if (typeof item === "string") {
          try {
            return JSON.parse(item) as StoredPushSubscription;
          } catch {
            return null;
          }
        }
        return item;
      })
      .filter((item): item is StoredPushSubscription => Boolean(item?.endpoint));
  }
  const local = await readLocalStore();
  return Object.values(local.subscriptions);
}

export async function getSubscriptionCount(): Promise<number> {
  const redis = getRedisClient();
  if (redis) {
    return (await redis.hlen(SUBS_KEY)) ?? 0;
  }
  const local = await readLocalStore();
  return Object.keys(local.subscriptions).length;
}

export async function upsertSubscription(
  sub: Omit<StoredPushSubscription, "createdAt">
): Promise<void> {
  const record: StoredPushSubscription = {
    ...sub,
    createdAt: new Date().toISOString(),
  };
  const redis = getRedisClient();
  if (redis) {
    await redis.hset(SUBS_KEY, { [sub.endpoint]: record });
    return;
  }
  const local = await readLocalStore();
  local.subscriptions[sub.endpoint] = record;
  await writeLocalStore(local);
}

export async function removeSubscriptions(endpoints: string[]): Promise<void> {
  if (endpoints.length === 0) return;
  const redis = getRedisClient();
  if (redis) {
    await redis.hdel(SUBS_KEY, ...endpoints);
    return;
  }
  const local = await readLocalStore();
  for (const ep of endpoints) {
    delete local.subscriptions[ep];
  }
  await writeLocalStore(local);
}

const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 15 * 60;

export async function checkRateLimit(
  ip: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const redis = getRedisClient();
  const key = `${RATE_PREFIX}${ip}`;
  if (redis) {
    const count = (await redis.get<number>(key)) ?? 0;
    if (count >= MAX_ATTEMPTS) {
      const ttl = await redis.ttl(key);
      return {
        allowed: false,
        retryAfterSeconds: ttl > 0 ? ttl : WINDOW_SECONDS,
      };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const local = await readLocalStore();
  const entry = local.rateLimits[ip];
  const now = Date.now();
  if (entry && entry.resetAt > now && entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordFailedAttempt(ip: string): Promise<void> {
  const redis = getRedisClient();
  const key = `${RATE_PREFIX}${ip}`;
  if (redis) {
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, WINDOW_SECONDS);
    }
    return;
  }
  const local = await readLocalStore();
  const now = Date.now();
  const entry = local.rateLimits[ip];
  if (!entry || entry.resetAt <= now) {
    local.rateLimits[ip] = { count: 1, resetAt: now + WINDOW_SECONDS * 1000 };
  } else {
    entry.count += 1;
  }
  await writeLocalStore(local);
}

export async function clearFailedAttempts(ip: string): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    await redis.del(`${RATE_PREFIX}${ip}`);
    return;
  }
  const local = await readLocalStore();
  delete local.rateLimits[ip];
  await writeLocalStore(local);
}
