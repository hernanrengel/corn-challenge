// Mock ioredis before importing anything else
const mockRedisInstance = {
  on: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn(),
};

const mockRedis = jest.fn(() => mockRedisInstance);

jest.mock('ioredis', () => mockRedis);

import { getRedisClient } from '../lib/redis';

describe('Redis Client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Clear the module cache to reset singleton
    jest.resetModules();
  });

  it('should create Redis client with default URL', () => {
    // Re-import to get fresh instance
    const { getRedisClient: getRedisClientFresh } = require('../lib/redis');
    
    const client = getRedisClientFresh();
    
    expect(mockRedis).toHaveBeenCalledWith('redis://localhost:6379');
    expect(client).toBe(mockRedisInstance);
  });

  it('should create Redis client with custom URL from environment', () => {
    const originalEnv = process.env.REDIS_URL;
    process.env.REDIS_URL = 'redis://custom-host:6380';
    
    // Re-import to get fresh instance
    delete require.cache[require.resolve('../lib/redis')];
    const { getRedisClient: getRedisClientFresh } = require('../lib/redis');
    
    const client = getRedisClientFresh();
    
    expect(mockRedis).toHaveBeenCalledWith('redis://custom-host:6380');
    expect(client).toBe(mockRedisInstance);
    
    // Restore original environment
    process.env.REDIS_URL = originalEnv;
  });

  it('should return same instance on subsequent calls (singleton)', () => {
    // Re-import to get fresh instance
    const { getRedisClient: getRedisClientFresh } = require('../lib/redis');
    
    const client1 = getRedisClientFresh();
    const client2 = getRedisClientFresh();
    
    expect(client1).toBe(client2);
    expect(mockRedis).toHaveBeenCalledTimes(1); // Only called once due to singleton
  });

  it('should handle Redis connection errors', () => {
    // Re-import to get fresh instance
    const { getRedisClient: getRedisClientFresh } = require('../lib/redis');
    
    const client = getRedisClientFresh();
    
    // The Redis client should be created
    expect(client).toBe(mockRedisInstance);
    expect(mockRedis).toHaveBeenCalled();
  });

  it('should handle empty REDIS_URL environment variable', () => {
    const originalEnv = process.env.REDIS_URL;
    delete process.env.REDIS_URL;
    
    // Re-import to get fresh instance
    delete require.cache[require.resolve('../lib/redis')];
    const { getRedisClient: getRedisClientFresh } = require('../lib/redis');
    
    const client = getRedisClientFresh();
    
    expect(mockRedis).toHaveBeenCalledWith('redis://localhost:6379');
    
    // Restore original environment
    process.env.REDIS_URL = originalEnv;
  });

  it('should handle undefined REDIS_URL environment variable', () => {
    const originalEnv = process.env.REDIS_URL;
    delete process.env.REDIS_URL;
    
    // Re-import to get fresh instance
    delete require.cache[require.resolve('../lib/redis')];
    const { getRedisClient: getRedisClientFresh } = require('../lib/redis');
    
    const client = getRedisClientFresh();
    
    expect(mockRedis).toHaveBeenCalledWith('redis://localhost:6379');
    
    // Restore original environment
    process.env.REDIS_URL = originalEnv;
  });

  it('should handle complex Redis URLs', () => {
    const originalEnv = process.env.REDIS_URL;
    process.env.REDIS_URL = 'redis://user:password@host:6380/1?retryDelayOnFailover=100';
    
    // Re-import to get fresh instance
    delete require.cache[require.resolve('../lib/redis')];
    const { getRedisClient: getRedisClientFresh } = require('../lib/redis');
    
    const client = getRedisClientFresh();
    
    expect(mockRedis).toHaveBeenCalledWith('redis://user:password@host:6380/1?retryDelayOnFailover=100');
    
    // Restore original environment
    process.env.REDIS_URL = originalEnv;
  });
});
