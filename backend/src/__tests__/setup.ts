import { jest } from '@jest/globals';

// Mock Redis client
const mockRedis = {
  multi: jest.fn(() => mockRedis),
  incr: jest.fn(),
  ttl: jest.fn(),
  get: jest.fn(),
  expire: jest.fn(),
  exec: jest.fn(),
};

// Mock ioredis
jest.mock('ioredis', () => {
  return jest.fn(() => mockRedis);
});

// Make mockRedis available globally for tests
(global as any).mockRedis = mockRedis;

// Reset all mocks before each test
beforeEach(() => {
  jest.clearAllMocks();
});

// Add a dummy test to satisfy Jest requirement
describe('Test Setup', () => {
  it('should be properly configured', () => {
    expect(true).toBe(true);
  });
});
