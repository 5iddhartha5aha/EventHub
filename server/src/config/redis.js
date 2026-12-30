import Redis from 'ioredis';

/** Redis client for rate limit counts, or undefined when REDIS_URL is not set. */
export function createRedis(url = process.env.REDIS_URL) {
  if (!url) return undefined;
  // Fail fast: a request should not hang while Redis is unreachable.
  const redis = new Redis(url, { maxRetriesPerRequest: 1, commandTimeout: 1000 });
  redis.on('ready', () => console.log('Connected to Redis'));
  redis.on('error', (err) => console.error('Redis error:', err.message));
  return redis;
}

/**
 * Resolves true once connected, or false after `timeoutMs`. The limiters send
 * commands as soon as they are built, so build them after this.
 */
export function whenReady(redis, timeoutMs = 5000) {
  if (!redis) return Promise.resolve(false);
  return new Promise((resolve) => {
    const done = (ready) => {
      clearTimeout(timer);
      redis.off('ready', onReady);
      resolve(ready);
    };
    const onReady = () => done(true);
    const timer = setTimeout(done, timeoutMs, false);
    redis.once('ready', onReady);
  });
}
