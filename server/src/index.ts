import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import passport from './config/passport';
import { errorHandler } from './middleware/errorHandler';
import { globalLimiter } from './middleware/rateLimit';
import cookieParser from 'cookie-parser';
import { cacheService } from './modules/cache/cache.service';
import { cacheMiddlewarePresets, flushCacheHandler, getCacheStatsHandler } from './middleware/cache.middleware';
import { adminMiddleware, authMiddleware } from './middleware/auth';
import { log } from './utils/logger';

// Controllers
import authController from './modules/auth/auth.controller';
import categoryController from './modules/category/category.controller';
import transactionController from './modules/transaction/transaction.controller';
import budgetController from './modules/budget/budget.controller';
import reportController from './modules/report/report.controller';
import whatsappController from './modules/whatsapp/whatsapp.controller';
import adminController from './modules/admin/admin.controller';
import profileController from './modules/profile/profile.controller';
import billingController from './modules/billing/billing.routes';
import { handleWebhook } from './modules/billing/billing.controller';
import { successResponse } from './utils/response';

const app = express();

// Trust first proxy (Nginx in Docker)
app.set('trust proxy', 1);

// Initialize cache service
if (env.REDIS_CACHE_ENABLED === 'true') {
  log.info('Redis caching enabled', {
    endpoint: 'cache',
    method: 'initialization',
  });
} else {
  log.warn('Redis caching disabled', {
    endpoint: 'cache',
    method: 'initialization',
  });
}

// Middleware
app.use(globalLimiter);
app.use(cookieParser());

// Cache middleware (applied before routes for optimal performance)
app.use(cacheMiddlewarePresets.publicData);

// Dynamic CORS configuration
const corsOptions = {
  origin: env.NODE_ENV === 'production'
    ? env.CLIENT_URL // Strict origin in production
    : [
        env.CLIENT_URL,
        'http://localhost:5173', // Vite dev server
        'http://localhost:5174', // Alternative port
        'http://127.0.0.1:5173', // localhost alternative
        'http://127.0.0.1:5174'
      ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// Webhook route must receive raw body for Stripe signature verification.
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), handleWebhook);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Health check
app.get('/api/health', (_req, res) => {
  res.json(successResponse({ status: 'ok', timestamp: new Date().toISOString() }));
});

// Routes
app.use('/api/billing', billingController);

app.use('/api/auth', authController);
app.use('/api/categories', categoryController);
app.use('/api/transactions', transactionController);
app.use('/api/budgets', budgetController);
app.use('/api/reports', reportController);
app.use('/api/whatsapp', whatsappController);
app.use('/api/admin', adminController);
app.use('/api/profile', profileController);

// Cache management routes (admin only)
app.get('/api/admin/cache/stats', authMiddleware, adminMiddleware, getCacheStatsHandler);
app.delete('/api/admin/cache/flush', authMiddleware, adminMiddleware, flushCacheHandler);

// Error handler
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  log.info('SIGTERM received, shutting down gracefully', {
    endpoint: 'system',
    method: 'shutdown',
  });

  if (cacheService.isReady()) {
    await cacheService.disconnect();
  }

  process.exit(0);
});

process.on('SIGINT', async () => {
  log.info('SIGINT received, shutting down gracefully', {
    endpoint: 'system',
    method: 'shutdown',
  });

  if (cacheService.isReady()) {
    await cacheService.disconnect();
  }

  process.exit(0);
});

// Start server
app.listen(parseInt(env.PORT), () => {
  console.log(`
Aliado Server running on port ${env.PORT}
Environment: ${env.NODE_ENV}
API: http://localhost:${env.PORT}/api
Health: http://localhost:${env.PORT}/api/health
Cache: ${env.REDIS_CACHE_ENABLED === 'true' ? 'Enabled' : 'Disabled'}
  `);
});

export default app;
