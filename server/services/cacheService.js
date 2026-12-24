import { createClient } from 'redis';

const DEFAULT_TTL = Number(process.env.CACHE_TTL_SECONDS) || 420; // 7 minutes

let client = null;
let isReady = false;
let connectAttempted = false;
let lastErrorLogTime = 0;

async function ensureClient() {
  if (client && isReady) return client;
  if (connectAttempted && !client) return null;

  const url = process.env.REDIS_URL?.trim();
  if (!url) return null;

  if (!client) {
    connectAttempted = true;
    client = createClient({
      url,
      socket: {
        connectTimeout: 1500,
        reconnectStrategy: (retries) => {
          // Stop retrying aggressively so app stays fast when Redis is absent
          if (retries > 2) return false;
          return 1000;
        },
      },
    });

    client.on('ready', () => {
      isReady = true;
      console.log('[Redis] Connected and ready for caching.');
    });

    client.on('end', () => {
      isReady = false;
    });

    client.on('error', (err) => {
      isReady = false;
      const now = Date.now();
      if (now - lastErrorLogTime > 30000) {
        lastErrorLogTime = now;
        console.warn(`[Redis] Unavailable (${err.message}). Continuing without cache.`);
      }
    });

    try {
      await client.connect();
    } catch {
      isReady = false;
      return null;
    }
  }

  return isReady ? client : null;
}

export async function getCache(key) {
  try {
    const redis = await ensureClient();
    if (!redis) return null;
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function setCache(key, value, ttlSeconds = DEFAULT_TTL) {
  try {
    const redis = await ensureClient();
    if (!redis) return false;
    await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
    return true;
  } catch {
    return false;
  }
}

export async function invalidateCache(prefix = 'cloudcost:') {
  try {
    const redis = await ensureClient();
    if (!redis) return 0;
    const keys = await redis.keys(`${prefix}*`);
    if (keys.length === 0) return 0;
    await redis.del(keys);
    return keys.length;
  } catch {
    return 0;
  }
}

export function getCacheStatus() {
  return {
    available: isReady,
    ttlSeconds: DEFAULT_TTL,
  };
}

export async function closeCache() {
  if (client) {
    try {
      await client.quit();
    } catch {
      // ignore
    }
    client = null;
    isReady = false;
    connectAttempted = false;
  }
}
