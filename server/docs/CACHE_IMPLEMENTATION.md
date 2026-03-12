# Redis Cache Implementation

## Overview

This document describes the Redis caching implementation for the Aliado application. The cache layer improves performance by storing frequently accessed data in memory, reducing database load and improving response times.

## Architecture

### Components

1. **Cache Service** (`server/src/modules/cache/cache.service.ts`)
   - Manages Redis connection and operations
   - Provides get/set/delete operations
   - Implements cache strategies and TTL management
   - Handles connection errors and reconnection logic

2. **Cache Configuration** (`server/src/config/cache.ts`)
   - Defines cache key generators
   - Configures TTL values per data type
   - Provides utility functions for common cache operations

3. **Cache Middleware** (`server/src/middleware/cache.middleware.ts`)
   - Express middleware for automatic request/response caching
   - Supports multiple caching strategies (user-specific, global, session)
   - Handles cache invalidation on write operations
   - Provides cache statistics endpoint

## Configuration

### Environment Variables

```bash
# Redis Connection
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_CACHE_ENABLED=true

# Cache TTL Settings (in seconds)
REDIS_USERS_TTL=300        # 5 minutes
REDIS_CATEGORIES_TTL=600   # 10 minutes
REDIS_TRANSACTIONS_TTL=300 # 5 minutes
REDIS_REPORTS_TTL=600     # 10 minutes
REDIS_SESSIONS_TTL=900    # 15 minutes
REDIS_MESSAGES_TTL=60     # 1 minute
```

### Docker Setup

Redis is included in the Docker Compose configuration:

```yaml
redis:
  image: redis:7-alpine
  container_name: aliado-redis
  restart: unless-stopped
  ports:
    - "6379:6379"
  environment:
    - REDIS_HOST: ${REDIS_HOST:-localhost}
    - REDIS_PORT: ${REDIS_PORT:-6379}
  volumes:
    - redis_data:/data
  healthcheck:
    test: [ "CMD-SHELL", "redis-cli ping | grep PONG" ]
    interval: 5s
    timeout: 3s
    retries: 5
```

## Usage

### Basic Cache Operations

```typescript
import { cacheService } from '../modules/cache/cache.service';

// Set a value with TTL
await cacheService.set('user:123', userData, 300);

// Get a value
const userData = await cacheService.get<User>('user:123');

// Delete a value
await cacheService.delete('user:123');

// Get or set with fallback (stale-while-revalidate)
const data = await cacheService.getOrSet('key', fetchFunction, ttl);
```

### Cache Key Generation

```typescript
import { cacheKeys } from '../config/cache';

// User-specific keys
const userKey = cacheKeys.user('123');
const userProfileKey = cacheKeys.userProfile('123');

// Transaction keys
const transactionsKey = cacheKeys.transactions('123');
const monthlyKey = cacheKeys.transactionsByMonth('123', 2024, 1);

// Report keys
const reportKey = cacheKeys.monthlyReport('123', 2024, 1);
```

### Cache Utilities

```typescript
import { cacheUtils } from '../config/cache';

// Cache user data
await cacheUtils.cacheUser('123', userData);

// Cache categories
await cacheUtils.cacheCategories('123', categories);

// Invalidate user cache
await cacheUtils.invalidateUserCache('123');

// Get cached data
const data = await cacheUtils.get<User>('user:123');

// Get or set with fallback
const data = await cacheUtils.getOrSet('key', fetcher, ttl);
```

### Middleware Integration

The cache middleware is automatically applied to specific routes in `server/src/index.ts`:

```typescript
// Pre-configured middleware presets
app.use(cacheMiddlewarePresets.publicData);
app.use(cacheMiddlewarePresets.userProfile);
app.use(cacheMiddlewarePresets.userTransactions);
app.use(cacheMiddlewarePresets.userCategories);
app.use(cacheMiddlewarePresets.userReports);
```

### Custom Cache Middleware

```typescript
import { createCacheMiddleware } from '../middleware/cache.middleware';

app.use('/api/custom', createCacheMiddleware({
  paths: ['/api/custom/data'],
  strategy: 'user-specific',
  ttl: 600,
  excludeMethods: ['POST', 'PUT', 'DELETE'],
  invalidateOnWrite: true,
}));
```

## Caching Strategies

### User-Specific Cache
- Data is cached per user
- Keys include user ID
- TTL: 5-10 minutes
- Example: User profile, categories, transactions

### Global Cache
- Shared across all users
- No user ID in keys
- TTL: 10 minutes or longer
- Example: Public categories, system status

### Session Cache
- Cached per session
- Uses session ID
- TTL: 15 minutes
- Example: Temporary data, session state

## Cache Invalidation

### Automatic Invalidation
- User-specific cache is invalidated on write operations
- Configured via `invalidateOnWrite` option

### Manual Invalidation
```typescript
// Invalidate specific key
await cacheService.delete('user:123');

// Invalidate by pattern
await cacheService.deletePattern('user:123:*');

// Invalidate all user cache
await cacheService.invalidateUserCache('123');
```

## Monitoring

### Cache Statistics

Access cache statistics via the admin endpoint:

```bash
GET /api/admin/cache/stats
```

Response:
```json
{
  "hits": 1234,
  "misses": 567,
  "hitRate": 68.5
}
```

### Cache Management

Flush all cache data (admin only):

```bash
DELETE /api/admin/cache/flush
```

### Cache Headers

All cached responses include cache headers:

- `X-Cache`: HIT or MISS
- `X-Cache-Key`: The cache key used

## Performance Considerations

### TTL Selection

- **Short TTL (60-300s)**: Frequently changing data (transactions, messages)
- **Medium TTL (300-600s)**: Moderately changing data (categories, reports)
- **Long TTL (600-3600s)**: Rarely changing data (system status, feature flags)

### Cache Keys

- Keep keys descriptive and hierarchical
- Use consistent patterns (e.g., `user:123:transactions`)
- Avoid overly long keys
- Use prefixes to organize cache namespaces

### Memory Usage

- Monitor Redis memory usage
- Set appropriate TTL to prevent memory bloat
- Use cache invalidation for write-heavy operations
- Consider data size before caching

## Testing

Run the cache service tests:

```bash
npm test -- cache.test.ts
```

## Troubleshooting

### Connection Issues

```typescript
// Check if Redis is ready
if (!cacheService.isReady()) {
  console.error('Redis not connected');
}
```

### Cache Misses

- Verify cache key generation
- Check TTL settings
- Ensure cache is enabled in environment variables
- Review cache middleware configuration

### High Memory Usage

- Reduce TTL values
- Implement cache invalidation
- Monitor cache hit rate
- Consider cache warming strategies

## Best Practices

1. **Always Use TTL**: Never cache data without expiration
2. **Invalidate on Write**: Clear cache when data changes
3. **Monitor Performance**: Track cache hit rate and adjust accordingly
4. **Use Appropriate TTL**: Balance freshness with performance
5. **Graceful Degradation**: Handle cache failures without breaking the app
6. **Security**: Never cache sensitive data like passwords or tokens
7. **Testing**: Test cache behavior in development before production

## Integration with Existing Features

### Authentication
- User profile is cached after login
- Cache is invalidated on profile updates

### Transactions
- Transaction lists are cached
- Cache is invalidated on create/update/delete operations

### Categories
- Categories are cached per user
- Cache is invalidated on category changes

### Reports
- Report results are cached with longer TTL
- Cache is invalidated on data changes

## Future Enhancements

- [ ] Implement cache warming for common queries
- [ ] Add cache compression for large payloads
- [ ] Implement distributed caching with Redis Cluster
- [ ] Add cache analytics and monitoring dashboard
- [ ] Implement cache preloading strategies
- [ ] Add support for Redis Streams for real-time updates
