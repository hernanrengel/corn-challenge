import express from 'express';
import cors from 'cors';
import { buyCorn, getCorn } from './lib/rateLimiter';
import { getRedisClient } from './lib/redis';

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/buy', async (req, res) => {
  const clientId = req.body.clientId || req.headers['x-client-id'];
  if (!clientId) return res.status(400).json({ error: 'clientId required' });

  try {
    const result = await buyCorn(clientId.toString());
    if (!result.allowed) return res.status(429).json({ error: 'Too Many Requests' });

    const redis = getRedisClient();
    const total = (await redis.get(`corn:count:${clientId}`)) || '0';
    res.json({ message: 'total corn', total: Number(total) });
  } catch (err) {
    res.status(500).json({ error: 'internal error' });
  }
});

app.get('/api/corn', async (req, res) => {
  const clientId = 'demo-client';
  try {
    const result = await getCorn();
    if (!result.allowed) return res.status(429).json({ error: 'Too Many Requests' });

    const redis = getRedisClient();
    const total = (await redis.get(`corn:count:${clientId}`)) || '0';
    res.json({ message: 'total corn', total: Number(total) });
  } catch (err) {
    res.status(500).json({ error: 'internal error' });
  }
});

app.listen(5000, () => console.log('Backend running on http://localhost:5000'));
