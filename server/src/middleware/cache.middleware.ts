/**
 * Cache middleware for Express routes
 * Implements caching strategies for API responses
 */

import { Request, Response, NextFunction } from 'express';
import { cacheService, CacheOptions } from '../modules/cache/cache.service';
import { cacheKeys, cacheTTL } from '../config/cache';
import { log } from '../utils/logger';

export interface CacheMiddlewareConfig {
  paths: string[];
  strategy?: 'user-specific' | 'global' | 'session';
  ttl?: number;
  excludeMethods?: string[];
  invalidateOnWrite?: boolean;
}

/**
 * Cache middleware configuration registry
 */
const cacheConfigs: Map<string, CacheMiddlewareConfig> = new Map();

/**
 * Register cache configuration for specific paths
 */
export function registerCacheConfig(config: CacheMiddlewareConfig): void {
  config.paths.forEach(path => {
    cacheConfigs.set(path, config);
    log.debug(`Registered cache config for path: ${path}`, {
      endpoint: path,
      method: 'cache-config',
    });
  });
}

/**
 * Determine cache configuration for current request
 */
function getCacheConfig(path: string): CacheMiddlewareConfig | undefined {
  // Check exact match
  if (cacheConfigs.has(path)) {
    return cacheConfigs.get(path);
  }

  // Check pattern match
  for (const [configPath, config] of cacheConfigs.entries()) {
    if (path.startsWith(configPath.replace('*', ''))) {
      return config;
    }
  }

  return undefined;
}

/**
 * Generate cache key for request
 */
function generateCacheKey(req: Request, config: CacheMiddlewareConfig): string {
  const userId = (req as any).user?.id;
  const strategy = config.strategy || 'user-specific';
  const urlPath = req.path;
  const queryString = req.url.split('?')[1] || '';
  const keySuffix = queryString ? `${urlPath}:${queryString}` : urlPath;

  switch (strategy) {
    case 'user-specific':
      if (userId) {
        return cacheService.generateKey(keySuffix, userId, 'user-specific');
      }
      return `global:${keySuffix}`;

    case 'global':
      return `global:${keySuffix}`;

    case 'session':
      const sessionId = (req as any).sessionId || 'default';
      return cacheKeys.session(sessionId);

    default:
      return `cache:${keySuffix}`;
  }
}

/**
 * Check if request should be cached
 */
function shouldCacheRequest(req: Request, config: CacheMiddlewareConfig): boolean {
  // Skip if cache service is not ready
  if (!cacheService.isReady()) {
    return false;
  }

  // Skip if method is excluded
  if (config.excludeMethods && config.excludeMethods.includes(req.method)) {
    return false;
  }

  // Skip write operations (POST, PUT, PATCH, DELETE)
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return false;
  }

  // Skip if cache is disabled in environment
  if (process.env.REDIS_CACHE_ENABLED === 'false') {
    return false;
  }

  return true;
}

/**
 * Cache response data
 */
function cacheResponse(key: string, data: any, ttl?: number): void {
  cacheService.set(key, data, ttl || cacheTTL.default);
  log.debug(`Cached response for key: ${key}`, {
    endpoint: 'cache',
    method: 'middleware',
  });
}

/**
 * Invalidate cache for relevant entries
 */
async function invalidateCache(req: Request, config: CacheMiddlewareConfig): Promise<void> {
  if (!config.invalidateOnWrite) {
    return;
  }

  const userId = (req as any).user?.id;
  if (userId) {
    await cacheService.invalidateUserCache(userId);
    log.debug(`Invalidated cache for user: ${userId}`, {
      endpoint: 'cache',
      method: 'invalidate',
    });
  }
}

/**
 * Main cache middleware function
 */
export async function cacheMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const config = getCacheConfig(req.path);

  if (!config || !shouldCacheRequest(req, config)) {
    return next();
  }

  const cacheKey = generateCacheKey(req, config);

  // Try to get cached response
  const cached = await cacheService.get(cacheKey);

  if (cached !== null) {
    log.info(`Cache hit for ${req.method} ${req.path}`, {
      endpoint: req.path,
      method: req.method,
    });

    // Add cache headers
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('X-Cache-Key', cacheKey);

    res.json(cached);
    return;
  }

  // No cache hit, proceed to next middleware
  log.debug(`Cache miss for ${req.method} ${req.path}`, {
    endpoint: req.path,
    method: req.method,
  });

  // Store original json method to intercept response
  const originalJson = res.json.bind(res);

  res.json = function(data: any) {
    // Cache the response
    cacheResponse(cacheKey, data, config.ttl);

    // Add cache headers
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('X-Cache-Key', cacheKey);

    // Call original json method
    return originalJson(data);
  };

  next();
}

/**
 * Cache invalidation middleware for write operations
 */
export async function cacheInvalidationMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const config = getCacheConfig(req.path);

  if (config && config.invalidateOnWrite) {
    await invalidateCache(req, config);
  }

  next();
}

/**
 * Create cache middleware with custom configuration
 */
export function createCacheMiddleware(config: CacheMiddlewareConfig) {
  registerCacheConfig(config);
  return cacheMiddleware;
}

/**
 * Pre-configured cache middleware for common use cases
 */
export const cacheMiddlewarePresets = {
  /**
   * Cache for user profile data
   */
  userProfile: createCacheMiddleware({
    paths: ['/api/auth/me', '/api/users/:id/profile'],
    strategy: 'user-specific',
    ttl: cacheTTL.users,
    excludeMethods: ['POST', 'PUT', 'PATCH', 'DELETE'],
    invalidateOnWrite: true,
  }),

  /**
   * Cache for user transactions
   */
  userTransactions: createCacheMiddleware({
    paths: ['/api/transactions', '/api/transactions/*'],
    strategy: 'user-specific',
    ttl: cacheTTL.transactions,
    excludeMethods: ['POST', 'PUT', 'PATCH', 'DELETE'],
    invalidateOnWrite: true,
  }),

  /**
   * Cache for user categories
   */
  userCategories: createCacheMiddleware({
    paths: ['/api/categories', '/api/categories/*'],
    strategy: 'user-specific',
    ttl: cacheTTL.categories,
    excludeMethods: ['POST', 'PUT', 'PATCH', 'DELETE'],
    invalidateOnWrite: true,
  }),

  /**
   * Cache for reports
   */
  userReports: createCacheMiddleware({
    paths: ['/api/reports/*', '/api/analytics/*'],
    strategy: 'user-specific',
    ttl: cacheTTL.reports,
    excludeMethods: ['POST', 'PUT', 'PATCH', 'DELETE'],
    invalidateOnWrite: true,
  }),

  /**
   * Cache for public data
   */
  publicData: createCacheMiddleware({
    paths: ['/api/public/*', '/api/health'],
    strategy: 'global',
    ttl: cacheTTL.reports,
    excludeMethods: ['POST', 'PUT', 'PATCH', 'DELETE'],
    invalidateOnWrite: false,
  }),
};

/**
 * Decorator for caching controller methods
 */
export function Cache(config: CacheMiddlewareConfig) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const [req, res, next] = args;

      if (req && res && next) {
        const cacheKey = generateCacheKey(req, config);
        const cached = await cacheService.get(cacheKey);

        if (cached !== null) {
          res.setHeader('X-Cache', 'HIT');
          return res.json(cached);
        }

        const originalJson = res.json.bind(res);

        res.json = function(data: any) {
          cacheResponse(cacheKey, data, config.ttl);
          res.setHeader('X-Cache', 'MISS');
          return originalJson(data);
        };
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}

/**
 * Flush cache endpoint handler (admin only)
 */
export async function flushCacheHandler(_req: Request, res: Response): Promise<void> {
  try {
    const success = await cacheService.flushAll();

    if (success) {
      log.info('Cache flushed by admin', {
        endpoint: 'cache',
        method: 'flush',
      });
      res.json({ success: true, message: 'Cache flushed successfully' });
    } else {
      res.status(500).json({ success: false, message: 'Failed to flush cache' });
    }
  } catch (error) {
    log.error('Error flushing cache', error as Error);
    res.status(500).json({ success: false, message: 'Error flushing cache' });
  }
}

/**
 * Get cache statistics endpoint handler
 */
export async function getCacheStatsHandler(_req: Request, res: Response): Promise<void> {
  const stats = cacheService.getStats();
  res.json(stats);
}
