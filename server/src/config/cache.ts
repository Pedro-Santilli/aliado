/**
 * Cache configuration and utility functions
 * Provides cache key generation and TTL management
 */

import { cacheService, CACHE_TTL } from '../modules/cache/cache.service';

/**
 * Cache key generators for different data types
 */
export const cacheKeys = {
  // User-related keys
  user: (userId: string) => `user:${userId}`,
  userProfile: (userId: string) => `user:${userId}:profile`,
  userSettings: (userId: string) => `user:${userId}:settings`,

  // Transaction-related keys
  transactions: (userId: string) => `user:${userId}:transactions`,
  transaction: (userId: string, transactionId: string) => `user:${userId}:transaction:${transactionId}`,
  transactionsByMonth: (userId: string, year: number, month: number) =>
    `user:${userId}:transactions:${year}:${month}`,

  // Category-related keys
  categories: (userId: string) => `user:${userId}:categories`,
  category: (userId: string, categoryId: string) => `user:${userId}:category:${categoryId}`,

  // Session-related keys
  session: (sessionId: string) => `session:${sessionId}`,
  userSessions: (userId: string) => `user:${userId}:sessions`,

  // Report-related keys
  report: (userId: string, reportType: string, params: string) =>
    `user:${userId}:report:${reportType}:${params}`,
  monthlyReport: (userId: string, year: number, month: number) =>
    `user:${userId}:report:monthly:${year}:${month}`,

  // AI-related keys
  aiContext: (userId: string) => `user:${userId}:ai:context`,
  aiResponse: (userId: string, messageHash: string) => `user:${userId}:ai:response:${messageHash}`,

  // WhatsApp-related keys
  whatsappSession: (userId: string) => `user:${userId}:whatsapp:session`,
  whatsappQR: (userId: string) => `user:${userId}:whatsapp:qr`,

  // Rate limiting keys
  rateLimit: (identifier: string, window: string) => `ratelimit:${identifier}:${window}`,

  // Global keys
  systemStatus: () => 'system:status',
  featureFlags: () => 'system:feature-flags',
  publicCategories: () => 'public:categories',
};

/**
 * Cache TTL configurations
 */
export const cacheTTL = {
  users: CACHE_TTL.USERS,
  categories: CACHE_TTL.CATEGORIES,
  transactions: CACHE_TTL.TRANSACTIONS,
  reports: CACHE_TTL.REPORTS,
  sessions: CACHE_TTL.SESSIONS,
  messages: CACHE_TTL.MESSAGES,
  default: CACHE_TTL.DEFAULT,
};

/**
 * Cache utility functions
 */
export const cacheUtils = {
  /**
   * Cache user data with appropriate TTL
   */
  cacheUser: async (userId: string, data: any): Promise<void> => {
    await cacheService.set(cacheKeys.user(userId), data, cacheTTL.users);
  },

  /**
   * Cache user profile with appropriate TTL
   */
  cacheUserProfile: async (userId: string, profile: any): Promise<void> => {
    await cacheService.set(cacheKeys.userProfile(userId), profile, cacheTTL.users);
  },

  /**
   * Cache categories with appropriate TTL
   */
  cacheCategories: async (userId: string, categories: any[]): Promise<void> => {
    await cacheService.set(cacheKeys.categories(userId), categories, cacheTTL.categories);
  },

  /**
   * Cache transactions with appropriate TTL
   */
  cacheTransactions: async (userId: string, transactions: any[]): Promise<void> => {
    await cacheService.set(cacheKeys.transactions(userId), transactions, cacheTTL.transactions);
  },

  /**
   * Cache monthly report with appropriate TTL
   */
  cacheMonthlyReport: async (
    userId: string,
    year: number,
    month: number,
    report: any
  ): Promise<void> => {
    await cacheService.set(
      cacheKeys.monthlyReport(userId, year, month),
      report,
      cacheTTL.reports
    );
  },

  /**
   * Invalidate all cache entries for a user
   */
  invalidateUserCache: async (userId: string): Promise<void> => {
    await cacheService.invalidateUserCache(userId);
  },

  /**
   * Invalidate specific cache entry
   */
  invalidateKey: async (key: string): Promise<void> => {
    await cacheService.delete(key);
  },

  /**
   * Get cached data with typed return
   */
  get: async <T>(key: string): Promise<T | null> => {
    return cacheService.get<T>(key);
  },

  /**
   * Set cached data with typed input
   */
  set: async <T>(key: string, value: T, ttl?: number): Promise<void> => {
    await cacheService.set(key, value, ttl);
  },

  /**
   * Get or set with fallback
   */
  getOrSet: async <T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl?: number
  ): Promise<T> => {
    return cacheService.getOrSet(key, fetcher, ttl);
  },

  /**
   * Check if cache service is ready
   */
  isReady: (): boolean => {
    return cacheService.isReady();
  },

  /**
   * Get cache statistics
   */
  getStats: () => {
    return cacheService.getStats();
  },
};

// Export cache service and utilities
export { cacheService, CACHE_TTL };
export type { CacheService, CacheConfig, CacheOptions, CacheStats } from '../modules/cache/cache.service';
