import { buyCorn, getCorn } from '../lib/rateLimiter';

// Mock Redis client
const mockRedis = (global as any).mockRedis;

describe('Rate Limiter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('buyCorn', () => {
    it('should allow first corn purchase', async () => {
      // Mock successful first purchase
      mockRedis.exec.mockResolvedValue([[null, 1], [null, -1]]); // newCount: 1, ttl: -1 (no TTL set)
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.expire.mockResolvedValue(1);
      mockRedis.ttl.mockResolvedValue(-1);

      const result = await buyCorn('client1');

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(0);
      expect(mockRedis.incr).toHaveBeenCalledWith('rate:corn:client1');
      expect(mockRedis.expire).toHaveBeenCalledWith('rate:corn:client1', 60);
    });

    it('should block second corn purchase within window', async () => {
      // Mock rate limit exceeded
      mockRedis.exec.mockResolvedValue([[null, 2], [null, 45]]); // newCount: 2, ttl: 45 seconds
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.ttl.mockResolvedValue(45);

      const result = await buyCorn('client1');

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(mockRedis.incr).toHaveBeenCalledWith('rate:corn:client1');
      expect(mockRedis.expire).not.toHaveBeenCalled(); // Should not set new TTL
    });

    it('should handle TTL already set correctly', async () => {
      // Mock TTL already set (not -1 or -2)
      mockRedis.exec.mockResolvedValue([[null, 1], [null, 30]]); // newCount: 1, ttl: 30 seconds
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.ttl.mockResolvedValue(30);

      const result = await buyCorn('client1');

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(0);
      expect(mockRedis.expire).not.toHaveBeenCalled(); // Should not set new TTL
    });

    it('should handle TTL of -2 (key doesn\'t exist)', async () => {
      // Mock key doesn't exist
      mockRedis.exec.mockResolvedValue([[null, 1], [null, -2]]); // newCount: 1, ttl: -2
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.expire.mockResolvedValue(1);

      const result = await buyCorn('client1');

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(0);
      expect(mockRedis.expire).toHaveBeenCalledWith('rate:corn:client1', 60);
    });

    it('should increment corn count when allowed', async () => {
      mockRedis.exec.mockResolvedValue([[null, 1], [null, -1]]);
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.expire.mockResolvedValue(1);
      mockRedis.ttl.mockResolvedValue(-1);

      await buyCorn('client1');

      expect(mockRedis.incr).toHaveBeenCalledWith('corn:count:client1');
    });

    it('should not increment corn count when rate limited', async () => {
      mockRedis.exec.mockResolvedValue([[null, 2], [null, 45]]);
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.ttl.mockResolvedValue(45);

      await buyCorn('client1');

      expect(mockRedis.incr).not.toHaveBeenCalledWith('corn:count:client1');
    });

    it('should throw error for missing clientId', async () => {
      await expect(buyCorn('')).rejects.toThrow('missing clientId');
      await expect(buyCorn(null as any)).rejects.toThrow('missing clientId');
      await expect(buyCorn(undefined as any)).rejects.toThrow('missing clientId');
    });

    it('should handle Redis errors gracefully', async () => {
      mockRedis.exec.mockRejectedValue(new Error('Redis connection failed'));

      await expect(buyCorn('client1')).rejects.toThrow('Redis connection failed');
    });

    it('should use correct Redis key format', async () => {
      mockRedis.exec.mockResolvedValue([[null, 1], [null, -1]]);
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.expire.mockResolvedValue(1);
      mockRedis.ttl.mockResolvedValue(-1);

      await buyCorn('test-client-123');

      expect(mockRedis.incr).toHaveBeenCalledWith('rate:corn:test-client-123');
    });
  });

  describe('getCorn', () => {
    it('should return current corn count and TTL', async () => {
      mockRedis.get.mockResolvedValue('5');
      mockRedis.ttl.mockResolvedValue(30);

      const result = await getCorn();

      expect(result).toEqual({
        currentValue: 5,
        ttl: 30,
        allowed: true,
        remaining: 0, // MAX_PER_WINDOW (1) - currentValue (5) = 0
      });
      expect(mockRedis.get).toHaveBeenCalledWith('rate:corn:demo-client');
      expect(mockRedis.ttl).toHaveBeenCalledWith('rate:corn:demo-client');
    });

    it('should handle zero count', async () => {
      mockRedis.get.mockResolvedValue('0');
      mockRedis.ttl.mockResolvedValue(60);

      const result = await getCorn();

      expect(result).toEqual({
        currentValue: 0,
        ttl: 60,
        allowed: true,
        remaining: 1, // MAX_PER_WINDOW (1) - currentValue (0) = 1
      });
    });

    it('should handle null/undefined count', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockRedis.ttl.mockResolvedValue(-2);

      const result = await getCorn();

      expect(result).toEqual({
        currentValue: 0,
        ttl: -2,
        allowed: true,
        remaining: 1,
      });
    });

    it('should handle Redis errors', async () => {
      mockRedis.get.mockRejectedValue(new Error('Redis error'));

      await expect(getCorn()).rejects.toThrow('Redis error');
    });

    it('should use demo-client for getCorn', async () => {
      mockRedis.get.mockResolvedValue('0');
      mockRedis.ttl.mockResolvedValue(-2);

      await getCorn();

      expect(mockRedis.get).toHaveBeenCalledWith('rate:corn:demo-client');
      expect(mockRedis.ttl).toHaveBeenCalledWith('rate:corn:demo-client');
    });
  });

  describe('Rate Limiting Constants', () => {
    it('should enforce 1 corn per minute limit', async () => {
      // First purchase should be allowed
      mockRedis.exec.mockResolvedValue([[null, 1], [null, -1]]);
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.expire.mockResolvedValue(1);
      mockRedis.ttl.mockResolvedValue(-1);

      const firstResult = await buyCorn('client1');
      expect(firstResult.allowed).toBe(true);

      // Second purchase should be blocked
      mockRedis.exec.mockResolvedValue([[null, 2], [null, 45]]);
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.ttl.mockResolvedValue(45);

      const secondResult = await buyCorn('client1');
      expect(secondResult.allowed).toBe(false);
    });

    it('should use 60 second window', async () => {
      mockRedis.exec.mockResolvedValue([[null, 1], [null, -1]]);
      mockRedis.incr.mockResolvedValue(undefined);
      mockRedis.expire.mockResolvedValue(1);
      mockRedis.ttl.mockResolvedValue(-1);

      await buyCorn('client1');

      expect(mockRedis.expire).toHaveBeenCalledWith('rate:corn:client1', 60);
    });
  });
});
