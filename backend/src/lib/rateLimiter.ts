import { getRedisClient } from './redis';

const WINDOW_SECONDS = 60;
const MAX_PER_WINDOW = 1;

export async function buyCorn(clientId: string) {
  if (!clientId) throw new Error('missing clientId');
  const redis = getRedisClient();

  const key = `rate:corn:${clientId}`;
  const tx = redis.multi();
  tx.incr(key);
  tx.ttl(key);

  const [newCount, ttl] = await tx
    .exec()
    .then((res) => [res?.[0][1] as number, res?.[1][1] as number]);

  if (ttl === -1 || ttl === -2) {
    await redis.expire(key, WINDOW_SECONDS);
  }

  const allowed = newCount <= MAX_PER_WINDOW;
  if (!allowed) {
    return { allowed: false, remaining: 0 };
  }

  await redis.incr(`corn:count:${clientId}`);

  return { allowed: true, remaining: Math.max(0, MAX_PER_WINDOW - newCount) };
}

export async function getCorn() {
  const redis = getRedisClient();
  const clientId = 'demo-client';
  const key = `rate:corn:${clientId}`;

  const currentValue = Number(await redis.get(key)) || 0;
  const ttl = await redis.ttl(key);

  return {
    currentValue,
    ttl,
    allowed: true,
    remaining: Math.max(0, MAX_PER_WINDOW - currentValue),
  };
}
