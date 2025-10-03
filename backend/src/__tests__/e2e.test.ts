import request from 'supertest';
import express from 'express';
import cors from 'cors';
import { buyCorn, getCorn } from '../lib/rateLimiter';
import { getRedisClient } from '../lib/redis';

// Mock the rate limiter and Redis for end-to-end scenarios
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

// Create test app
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

describe('End-to-End Scenarios', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Complete Corn Purchase Flow', () => {
    it('should handle successful corn purchase flow', async () => {
      // Mock successful rate limiter response
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValue('1');

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'happy-customer' })
        .expect(200);

      expect(response.body).toEqual({
        message: 'total corn',
        total: 1,
      });

      // Verify all components were called correctly
      expect(mockBuyCorn).toHaveBeenCalledWith('happy-customer');
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:happy-customer');
    });

    it('should handle rate limiting scenario', async () => {
      // First request succeeds
      mockBuyCorn.mockResolvedValueOnce({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValueOnce('1');

      const firstResponse = await request(app)
        .post('/api/buy')
        .send({ clientId: 'eager-customer' })
        .expect(200);

      expect(firstResponse.body.total).toBe(1);

      // Second request is rate limited
      mockBuyCorn.mockResolvedValueOnce({ allowed: false, remaining: 0 });

      const secondResponse = await request(app)
        .post('/api/buy')
        .send({ clientId: 'eager-customer' })
        .expect(429);

      expect(secondResponse.body).toEqual({
        error: 'Too Many Requests',
      });
    });

    it('should handle multiple different clients', async () => {
      // Client 1 purchases successfully
      mockBuyCorn.mockResolvedValueOnce({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValueOnce('1');

      const client1Response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'client-1' })
        .expect(200);

      expect(client1Response.body.total).toBe(1);

      // Client 2 purchases successfully (different client, no rate limit)
      mockBuyCorn.mockResolvedValueOnce({ allowed: true, remaining: 0 });
      mockRedis.get.mockResolvedValueOnce('1');

      const client2Response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'client-2' })
        .expect(200);

      expect(client2Response.body.total).toBe(1);

      // Verify different Redis keys were used
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:client-1');
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:client-2');
    });
  });

  describe('Error Handling Scenarios', () => {
    it('should handle Redis connection failure during purchase', async () => {
      mockBuyCorn.mockResolvedValue({ allowed: true, remaining: 0 });
      mockRedis.get.mockRejectedValue(new Error('Redis connection lost'));

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'unlucky-customer' })
        .expect(500);

      expect(response.body).toEqual({
        error: 'internal error',
      });
    });

    it('should handle rate limiter failure', async () => {
      mockBuyCorn.mockRejectedValue(new Error('Rate limiter service down'));

      const response = await request(app)
        .post('/api/buy')
        .send({ clientId: 'customer' })
        .expect(500);

      expect(response.body).toEqual({
        error: 'internal error',
      });
    });

    it('should handle malformed requests gracefully', async () => {
      // Test missing clientId
      const missingIdResponse = await request(app)
        .post('/api/buy')
        .send({})
        .expect(400);

      expect(missingIdResponse.body).toEqual({
        error: 'clientId required',
      });

      // Test empty clientId
      const emptyIdResponse = await request(app)
        .post('/api/buy')
        .send({ clientId: '' })
        .expect(400);

      expect(emptyIdResponse.body).toEqual({
        error: 'clientId required',
      });
    });
  });

  describe('Corn Count Retrieval Flow', () => {
    it('should retrieve total corn count successfully', async () => {
      mockGetCorn.mockResolvedValue({ 
        currentValue: 0, 
        ttl: 60, 
        allowed: true, 
        remaining: 1 
      });
      mockRedis.get.mockResolvedValue('42');

      const response = await request(app)
        .get('/api/corn')
        .expect(200);

      expect(response.body).toEqual({
        message: 'total corn',
        total: 42,
      });

      expect(mockGetCorn).toHaveBeenCalled();
      expect(mockRedis.get).toHaveBeenCalledWith('corn:count:demo-client');
    });

    it('should handle rate limiting on corn count retrieval', async () => {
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
    });

    it('should handle Redis failure during corn count retrieval', async () => {
      mockGetCorn.mockResolvedValue({ 
        currentValue: 0, 
        ttl: 60, 
        allowed: true, 
        remaining: 1 
      });
      mockRedis.get.mockRejectedValue(new Error('Redis read error'));

      const response = await request(app)
        .get('/api/corn')
        .expect(500);

      expect(response.body).toEqual({
        error: 'internal error',
      });
    });
  });
});
