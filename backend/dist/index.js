"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const rateLimiter_1 = require("./lib/rateLimiter");
const redis_1 = require("./lib/redis");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.post('/api/buy', async (req, res) => {
    const clientId = req.body.clientId || req.headers['x-client-id'];
    if (!clientId)
        return res.status(400).json({ error: 'clientId required' });
    try {
        const result = await (0, rateLimiter_1.buyCorn)(clientId.toString());
        if (!result.allowed)
            return res.status(429).json({ error: 'Too Many Requests' });
        const redis = (0, redis_1.getRedisClient)();
        const total = (await redis.get(`corn:count:${clientId}`)) || '0';
        res.json({ message: 'total corn', total: Number(total) });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'internal error' });
    }
});
app.get('api/corn', async (req, res) => {
    const clientId = req.body.clientId || req.headers['x-client-id'];
    if (!clientId)
        return res.status(400).json({ error: 'clientId required' });
    try {
        const result = await (0, rateLimiter_1.getCorn)(clientId.toString());
        if (!result.allowed)
            return res.status(429).json({ error: 'Too Many Requests' });
        const redis = (0, redis_1.getRedisClient)();
        const total = (await redis.get(`corn:count:${clientId}`)) || '0';
        res.json({ message: 'total corn', total: Number(total) });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'internal error' });
    }
});
app.listen(5000, () => console.log('Backend running on http://localhost:5000'));
