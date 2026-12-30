import { isIP } from 'node:net';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';

const MINUTE = 60 * 1000;

export const DEFAULT_LIMITS = Object.freeze({
  general: { windowMs: 15 * MINUTE, max: 300 },
  login: { windowMs: 15 * MINUTE, max: 10 },
  register: { windowMs: 60 * MINUTE, max: 5 },
  google: { windowMs: 15 * MINUTE, max: 20 },
  booking: { windowMs: 10 * MINUTE, max: 20 },
  search: { windowMs: MINUTE, max: 60 },
});

/** The client's address without the port some proxies (Azure App Service) append. */
function clientIp(req) {
  const address = req.ip || '';
  if (isIP(address)) return ipKeyGenerator(address);
  const withoutPort = address.replace(/^\[(.*)\](:\d+)?$/, '$1').replace(/^([\d.]+):\d+$/, '$1');
  return isIP(withoutPort) ? ipKeyGenerator(withoutPort) : address;
}

// How each limiter tells callers apart. The "user" ones must run after authenticate.
const byUser = (req) => req.user.id;
const OPTIONS = {
  general: { keyGenerator: clientIp },
  login: {
    keyGenerator: (req) => `${clientIp(req)}:${String(req.body?.email ?? '').trim().toLowerCase()}`,
    skipSuccessfulRequests: true,
  },
  register: { keyGenerator: clientIp },
  google: { keyGenerator: clientIp },
  booking: { keyGenerator: byUser },
  search: { keyGenerator: byUser },
};

function tooMany(req, res) {
  const minutes = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / MINUTE));
  res.status(429).json({ error: { message: `Too many requests. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}` } });
}

/** Reports a Redis failure, then re-throws so the limiter can let the request through. */
const sendTo = (redis) => async (command, ...args) => {
  try {
    return await redis.call(command, ...args);
  } catch (err) {
    console.error('Rate limit store unavailable:', err.message);
    throw err;
  }
};

function redisStore(redis, name) {
  const store = new RedisStore({ sendCommand: sendTo(redis), prefix: `rl:${name}:` });
  // The store loads its scripts immediately and retries later if that fails,
  // so a Redis outage at start-up must not count as an unhandled rejection.
  store.incrementScriptSha?.catch(() => {});
  store.getScriptSha?.catch(() => {});
  return store;
}

/**
 * One set of limiters per app. Counts live in Redis when a client is given,
 * otherwise in memory.
 */
export function createRateLimiters({ limits = {}, redis } = {}) {
  return Object.fromEntries(
    Object.entries(DEFAULT_LIMITS).map(([name, defaults]) => [
      name,
      rateLimit({
        ...defaults,
        ...limits[name],
        ...OPTIONS[name],
        standardHeaders: true,
        legacyHeaders: false,
        handler: tooMany,
        passOnStoreError: true,
        ...(redis && { store: redisStore(redis, name) }),
      }),
    ]),
  );
}

/** Route middleware that applies one of the app's limiters. */
export const limit = (name) => (req, res, next) => req.app.locals.limiters[name](req, res, next);
