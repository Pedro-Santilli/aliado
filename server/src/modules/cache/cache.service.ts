/**
 * Redis-based caching service for frequently accessed data
 * Supports multiple caching strategies and TTL configurations
 */

import Redis from 'ioredis';
import { log } from '../../utils/logger';

export interface CacheConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  keyPrefix?: string;
  defaultTTL?: number;
}

export interface CacheOptions {
  ttl?: number;
  strategy?: 'user-specific' | 'global' | 'session';
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
}

/**
 * Default TTL values for different cache types (in seconds)
 */
export const CACHE_TTL = {
  USERS: 300,           // 5 minutes
  CATEGORIES: 600,      // 10 minutes
  TRANSACTIONS: 300,    // 5 minutes
  REPORTS: 600,         // 10 minutes
  SESSIONS: 900,        // 15 minutes
  MESSAGES: 60,         // 1 minute
  WHITELIST: 3600,      // 1 hour
  RATE_LIMIT: 300,      // 5 minutes
  DEFAULT: 300,         // 5 minutes
};

/**
 * Redis Cache Service
 * Provides caching functionality with configurable TTL and strategies
 */
export class CacheService {
  private redis: Redis;
  private stats: Map<string, number> = new Map();
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  constructor(config?: Partial<CacheConfig>) {
    const cacheConfig: CacheConfig = {
      host: config?.host || process.env.REDIS_HOST || 'localhost',
      port: config?.port || parseInt(process.env.REDIS_PORT || '6379'),
      password: config?.password || process.env.REDIS_PASSWORD || undefined,
      db: config?.db || 0,
      keyPrefix: config?.keyPrefix || 'aliado:',
      defaultTTL: config?.defaultTTL || CACHE_TTL.DEFAULT,
    };

    this.redis = new Redis({
      host: cacheConfig.host,
      port: cacheConfig.port,
      password: cacheConfig.password,
      db: cacheConfig.db,
      keyPrefix: cacheConfig.keyPrefix,
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 100, 3000);
        this.reconnectAttempts++;

        if (this.reconnectAttempts > this.maxReconnectAttempts) {
          log.error('Max Redis reconnection attempts reached', undefined, {
            endpoint: 'redis',
            method: 'connection',
          });
          return null;
        }

        log.warn(`Redis reconnection attempt ${this.reconnectAttempts} in ${delay}ms`, {
          endpoint: 'redis',
          method: 'connection',
        });
        return delay;
      },
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.redis.on('connect', () => {
      this.isConnected = true;
      this.reconnectAttempts = 0;
      log.info('Redis connected successfully', {
        endpoint: 'redis',
        method: 'connection',
      });
    });

    this.redis.on('ready', () => {
      this.isConnected = true;
      log.info('Redis ready for operations', {
        endpoint: 'redis',
        method: 'connection',
      });
    });

    this.redis.on('error', (error) => {
      this.isConnected = false;
      log.error('Redis connection error', error, {
        endpoint: 'redis',
        method: 'connection',
      });
    });

    this.redis.on('close', () => {
      this.isConnected = false;
      log.warn('Redis connection closed', {
        endpoint: 'redis',
        method: 'connection',
      });
    });

    this.redis.on('reconnecting', () => {
      log.info('Redis reconnecting...', {
        endpoint: 'redis',
        method: 'connection',
      });
    });
  }

  /**
   * Generate cache key based on strategy and context
   */
  generateKey(key: string, userId?: string, strategy?: string): string {
    if (userId && strategy === 'user-specific') {
      return `user:${userId}:${key}`;
    }
    return key;
  }

  /**
   * Get cached value
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.isConnected) {
      return null;
    }

    try {
      const value = await this.redis.get(key);
      if (value) {
        this.incrementStat('hits');
        log.debug(`Cache hit for key: ${key}`, {
          endpoint: 'cache',
          method: 'get',
        });
        return JSON.parse(value) as T;
      }

      this.incrementStat('misses');
      return null;
    } catch (error) {
      log.error('Cache get error', error as Error, {
        endpoint: 'cache',
        method: 'get',
      });
      return null;
    }
  }

  /**
   * Atomically consume and delete a cached value.
   * Uses Redis GETDEL when available.
   */
  async take<T>(key: string): Promise<T | null> {
    if (!this.isConnected) {
      return null;
    }

    try {
      const value = await this.redis.call('GETDEL', key);
      if (!value || typeof value !== 'string') {
        this.incrementStat('misses');
        return null;
      }

      this.incrementStat('hits');
      return JSON.parse(value) as T;
    } catch (error) {
      log.error('Cache take error', error as Error, {
        endpoint: 'cache',
        method: 'take',
      });
      return null;
    }
  }

  /**
   * Set cached value with optional TTL
   */
  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      const serialized = JSON.stringify(value);
      const expiry = ttl || CACHE_TTL.DEFAULT;

      if (expiry > 0) {
        await this.redis.setex(key, expiry, serialized);
      } else {
        await this.redis.set(key, serialized);
      }

      log.debug(`Cache set for key: ${key} (TTL: ${expiry}s)`, {
        endpoint: 'cache',
        method: 'set',
      });
      return true;
    } catch (error) {
      log.error('Cache set error', error as Error, {
        endpoint: 'cache',
        method: 'set',
      });
      return false;
    }
  }

  /**
   * Delete cached value
   */
  async delete(key: string): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      await this.redis.del(key);
      log.debug(`Cache deleted for key: ${key}`, {
        endpoint: 'cache',
        method: 'delete',
      });
      return true;
    } catch (error) {
      log.error('Cache delete error', error as Error, {
        endpoint: 'cache',
        method: 'delete',
      });
      return false;
    }
  }

  /**
   * Delete multiple keys by pattern
   */
  async deletePattern(pattern: string): Promise<number> {
    if (!this.isConnected) {
      return 0;
    }

    try {
      const keyPrefix = this.getKeyPrefix();
      const scanPattern = keyPrefix && !pattern.startsWith(keyPrefix)
        ? `${keyPrefix}${pattern}`
        : pattern;

      let cursor = '0';
      let deletedCount = 0;

      do {
        const [nextCursor, keys] = await this.redis.scan(cursor, 'MATCH', scanPattern, 'COUNT', 100);
        cursor = nextCursor;

        if (keys.length === 0) continue;

        const normalizedKeys = keyPrefix
          ? keys.map((key) => key.startsWith(keyPrefix) ? key.slice(keyPrefix.length) : key)
          : keys;

        const deleted = await this.redis.del(...normalizedKeys);
        deletedCount += deleted;
      } while (cursor !== '0');

      log.debug(`Cache deleted ${deletedCount} keys matching pattern: ${pattern}`, {
        endpoint: 'cache',
        method: 'deletePattern',
      });
      return deletedCount;
    } catch (error) {
      log.error('Cache delete pattern error', error as Error, {
        endpoint: 'cache',
        method: 'deletePattern',
      });
      return 0;
    }
  }

  /**
   * Get or set value using stale-while-revalidate pattern
   */
  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await fetcher();
    await this.set(key, value, ttl);
    return value;
  }

  /**
   * Invalidate user-specific cache
   */
  async invalidateUserCache(userId: string): Promise<void> {
    const legacyUserKey = `user:${userId}`;
    const scopedPattern = this.generateKey('*', userId, 'user-specific');
    await this.delete(legacyUserKey);
    await this.deletePattern(scopedPattern);
    log.info(`Invalidated cache for user: ${userId}`, {
      endpoint: 'cache',
      method: 'invalidateUserCache',
    });
  }

  private getKeyPrefix(): string {
    return (this.redis.options.keyPrefix as string) || '';
  }

  /**
   * Check if cache is connected
   */
  isReady(): boolean {
    return this.isConnected;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const hits = this.stats.get('hits') || 0;
    const misses = this.stats.get('misses') || 0;
    const total = hits + misses;

    return {
      hits,
      misses,
      hitRate: total > 0 ? (hits / total) * 100 : 0,
    };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats.clear();
  }

  /**
   * Increment stat counter
   */
  private incrementStat(stat: string): void {
    const current = this.stats.get(stat) || 0;
    this.stats.set(stat, current + 1);
  }

  /**
   * Close Redis connection
   */
  async disconnect(): Promise<void> {
    await this.redis.quit();
    this.isConnected = false;
    log.info('Redis connection closed', {
      endpoint: 'cache',
      method: 'disconnect',
    });
  }

  /**
   * Flush all cached data (use with caution)
   */
  async flushAll(): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      await this.redis.flushdb();
      log.warn('Cache flushed completely', {
        endpoint: 'cache',
        method: 'flushAll',
      });
      return true;
    } catch (error) {
      log.error('Cache flush error', error as Error, {
        endpoint: 'cache',
        method: 'flushAll',
      });
      return false;
    }
  }
}

// Default cache service instance
export const cacheService = new CacheService();
