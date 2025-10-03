import request from 'supertest';
import express from 'express';
import cors from 'cors';
import { buyCorn, getCorn } from '../lib/rateLimiter';
import { getRedisClient } from '../lib/redis';

// Mock the rate limiter and Redis
jest.mock('../lib/rateLimiter');
jest.mock('../lib/redis');

const mockBuyCorn = buyCorn as jest.MockedFunction<typeof buyCorn>;
const mockGetCorn = getCorn as jest.MockedFunction<typeof getCorn>;
const mockRedis = {
  get: jest.fn(),
  incr: jest.fn(),
};

const mockGetRedisClient = getRedisClient as jest.MockedFunction<typeof getRedisClient>;
mockGetRedisClient.mockReturnValue(mockRedis as any);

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

describe('API Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/buy', () => {
    it('should successfully buy corn when rate limit allows', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValue('5');

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'test-client' })
        .expect(200);

      expect(response.body).toEqual({
        message: 'total corn',
        total: 5,
      });
      expect(mockBuyCorn).toHaveBeenCalledWith('test-client');
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:test-client');
    });

    it('should return 429 when rate limited', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: false, remaining: 0 });

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'test-client' })
        .expect(429);

      expect(response.body).toEqual({
        error: 'Too Many Requests',
      });
      expect(mockBuyCorn).toHaveBeenCalledWith('test-client');
      expect(mockRedis.get).not.toHaveBeenCalled();
    });

    it('should accept clientId from headers', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValue('3');

      const response = await request(app)
        .post('/api/buy')
        .set('x-client-id', 'header-client')
        .send({})
        .expect(200);

      expect(response.body).toEqual({
        message: 'total corn',
        total: 3,
      });
      expect(mockBuyCorn).toHaveBeenCalledWith('header-client');
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:header-client');
    });

    it('should prioritize body clientId over header', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValue('7');

      const response = await request(app)
        .post('/api/buy')
        .set('x-client-id', 'header-client')
        .send({ clientId: 'body-client' })
        .expect(200);

      expect(mockBuyCorn).toHaveBeenCalledWith('body-client');
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:body-client');
    });

    it('should return 400 when no clientId provided', async () => {
      const response = await request(app)
        .post('/api/buy')
        .send({})
        .expect(400);

      expect(response.body).toEqual({
        error: 'clientId required',
      });
      expect(mockBuyCorn).not.toHaveBeenCalled();
    });

    it('should handle empty string clientId', async () => {
      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: '' })
        .expect(400);

      expect(response.body).toEqual({
        error: 'clientId required',
      });
    });

    it('should handle rate limiter errors', async () => {
      mockBuyCorn.mockRejectedValue(new Error('Rate limiter error'));

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'test-client' })
        .expect(500);

      expect(response.body).toEqual({
        error: 'internal error',
      });
    });

    it('should handle Redis errors', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockRejectedValue(new Error('Redis error'));

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'test-client' })
        .expect(500);

      expect(response.body).toEqual({
        error: 'internal error',
      });
    });

    it('should handle null corn count from Redis', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'test-client' })
        .expect(200);

      expect(response.body).toEqual({
        message: 'total corn',
        total: 0,
      });
    });

    it('should convert string clientId to string', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValue('2');

      await request(app)
        .post('/api/buy')
        .send({ clientId: 12345 })
        .expect(200);

      expect(mockBuyCorn).toHaveBeenCalledWith('12345');
    });
  });

  describe('GET /api/corn', () => {
    it('should return total corn count', async () => {
      mockGetCorn.mockResolvedValue({ 
        currentValue: 0, 
        ttl: 60, 
        allowed: true, 
        remaining: 1 
      });
      mockRedis.get.mockResolvedValue('10');

      const response = await request(app)
        .get('/api/corn')
        .expect(200);

      expect(response.body).toEqual({
        message: 'total corn',
        total: 10,
      });
      expect(mockGetCorn).toHaveBeenCalled();
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:demo-client');
    });

    it('should return 429 when rate limited', async () => {
      mockGetCorn.mockResolvedValue({ 
        currentValue: 1, 
        ttl: 30, 
        allowed: false, 
        remaining: 0 
      });

      const response = await request(app)
        .get('/api/corn')
        .expect(429);

      expect(response.body).toEqual({
        error: 'Too Many Requests',
      });
      expect(mockGetCorn).toHaveBeenCalled();
      expect(mockRedis.get).not.toHaveBeenCalled();
    });

    it('should handle null corn count from Redis', async () => {
      mockGetCorn.mockResolvedValue({ 
        currentValue: 0, 
        ttl: -2, 
        allowed: true, 
        remaining: 1 
      });
      mockRedis.get.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/corn')
        .expect(200);

      expect(response.body).toEqual({
        message: 'total corn',
        total: 0,
      });
    });

    it('should handle getCorn errors', async () => {
      mockGetCorn.mockRejectedValue(new Error('Get corn error'));

      const response = await request(app)
        .get('/api/corn')
        .expect(500);

      expect(response.body).toEqual({
        error: 'internal error',
      });
    });

    it('should handle Redis errors', async () => {
      mockGetCorn.mockResolvedValue({ 
        currentValue: 0, 
        ttl: 60, 
        allowed: true, 
        remaining: 1 
      });
      mockRedis.get.mockRejectedValue(new Error('Redis error'));

      const response = await request(app)
        .get('/api/corn')
        .expect(500);

      expect(response.body).toEqual({
        error: 'internal error',
      });
    });

    it('should use demo-client for corn count', async () => {
      mockGetCorn.mockResolvedValue({ 
        currentValue: 0, 
        ttl: 60, 
        allowed: true, 
        remaining: 1 
      });
      mockRedis.get.mockResolvedValue('15');

      await request(app)
        .get('/api/corn')
        .expect(200);

      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:demo-client');
    });
  });

  describe('CORS and Middleware', () => {
    it('should handle CORS preflight requests', async () => {
      await request(app)
        .options('/api/buy')
        .expect(204);
    });

    it('should accept JSON content type', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValue('1');

      await request(app)
        .post('/api/buy')
        .set('Content-Type', 'application/json')
        .send({ clientId: 'test-client' })
        .expect(200);
    });

    it('should handle malformed JSON', async () => {
      await request(app)
        .post('/api/buy')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);
    });
  });
});
