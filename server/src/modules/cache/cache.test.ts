/**
 * Unit tests for CacheService
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CacheService, CACHE_TTL } from './cache.service';

describe('CacheService', () => {
  let cacheService: CacheService;

  beforeEach(() => {
    // Create new cache service instance for each test
    cacheService = new CacheService({
      host: 'localhost',
      port: 6379,
      keyPrefix: 'test:',
      defaultTTL: 300,
    });
  });

  afterEach(() => {
    // Cleanup after each test
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create cache service with default configuration', () => {
      const service = new CacheService();
      expect(service).toBeInstanceOf(CacheService);
    });

    it('should create cache service with custom configuration', () => {
      const service = new CacheService({
        host: 'custom-host',
        port: 6380,
        password: 'secret',
      });
      expect(service).toBeInstanceOf(CacheService);
    });
  });

  describe('generateKey', () => {
    it('should generate user-specific key when userId and strategy provided', () => {
      const key = cacheService.generateKey('profile', 'user123', 'user-specific');
      expect(key).toBe('user:user123:profile');
    });

    it('should generate global key when no userId provided', () => {
      const key = cacheService.generateKey('settings');
      expect(key).toBe('settings');
    });

    it('should generate key with default strategy when strategy not provided', () => {
      const key = cacheService.generateKey('data', 'user456');
      expect(key).toBe('data');
    });
  });

  describe('getStats', () => {
    it('should return cache statistics', () => {
      // Simulate cache hits and misses
      cacheService['incrementStat']('hits');
      cacheService['incrementStat']('hits');
      cacheService['incrementStat']('misses');

      const stats = cacheService.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBeCloseTo(66.67, 2);
    });

    it('should return zero stats when no operations', () => {
      const stats = cacheService.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
      expect(stats.hitRate).toBe(0);
    });
  });

  describe('resetStats', () => {
    it('should reset statistics', () => {
      cacheService['incrementStat']('hits');
      cacheService['incrementStat']('misses');

      cacheService.resetStats();

      const stats = cacheService.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
    });
  });

  describe('CACHE_TTL constants', () => {
    it('should have defined TTL values', () => {
      expect(CACHE_TTL.USERS).toBe(300);
      expect(CACHE_TTL.CATEGORIES).toBe(600);
      expect(CACHE_TTL.TRANSACTIONS).toBe(300);
      expect(CACHE_TTL.REPORTS).toBe(600);
      expect(CACHE_TTL.SESSIONS).toBe(900);
      expect(CACHE_TTL.MESSAGES).toBe(60);
      expect(CACHE_TTL.DEFAULT).toBe(300);
    });
  });

  describe('Integration tests (require Redis running)', () => {
    it('should return null when Redis is not connected', async () => {
      const service = new CacheService();
      const result = await service.get('test-key');
      expect(result).toBeNull();
    });

    it('should return false when trying to set with disconnected Redis', async () => {
      const service = new CacheService();
      const result = await service.set('test-key', { data: 'test' });
      expect(result).toBe(false);
    });

    it('should return false when trying to delete with disconnected Redis', async () => {
      const service = new CacheService();
      const result = await service.delete('test-key');
      expect(result).toBe(false);
    });

    it('should return 0 when trying to delete pattern with disconnected Redis', async () => {
      const service = new CacheService();
      const result = await service.deletePattern('test:*');
      expect(result).toBe(0);
    });

    it('should return false when trying to flush with disconnected Redis', async () => {
      const service = new CacheService();
      const result = await service.flushAll();
      expect(result).toBe(false);
    });

    it('should handle getOrSet with disconnected Redis', async () => {
      const service = new CacheService();
      const freshData = { id: 2, name: 'Fresh' };
      const fetcher = vi.fn().mockResolvedValueOnce(freshData);

      const result = await service.getOrSet('test-key', fetcher, 300);
      expect(result).toEqual(freshData);
      expect(fetcher).toHaveBeenCalled();
    });

    it('should handle invalidateUserCache with disconnected Redis', async () => {
      const service = new CacheService();
      // Should not throw error even with disconnected Redis
      await expect(service.invalidateUserCache('123')).resolves.not.toThrow();
    });
  });
});
