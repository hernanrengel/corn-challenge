"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buyCorn = buyCorn;
exports.getCorn = getCorn;
const redis_1 = require("./redis");
const WINDOW_SECONDS = 5;
const MAX_PER_WINDOW = 1;
async function buyCorn(clientId) {
    if (!clientId)
        throw new Error('missing clientId');
    const redis = (0, redis_1.getRedisClient)();
    const key = `rate:corn:${clientId}`;
    const tx = redis.multi();
    tx.incr(key);
    tx.ttl(key);
    const [newCount, ttl] = await tx
        .exec()
        .then((res) => [res?.[0][1], res?.[1][1]]);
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
async function getCorn(clientId) {
    if (!clientId)
        throw new Error('missing clientId');
    const redis = (0, redis_1.getRedisClient)();
    const key = `rate:corn:${clientId}`;
    const tx = redis.multi();
    tx.incr(key);
    tx.ttl(key);
    const [newCount, ttl] = await tx
        .exec()
        .then((res) => [res?.[0][1], res?.[1][1]]);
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
