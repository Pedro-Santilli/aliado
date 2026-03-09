import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import passport from './config/passport';
import { errorHandler } from './middleware/errorHandler';
import { globalLimiter } from './middleware/rateLimit';
import cookieParser from 'cookie-parser';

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
import { successResponse } from './utils/response';

const app = express();

// Trust first proxy (Nginx in Docker)
app.set('trust proxy', 1);

// Middleware
app.use(globalLimiter);
app.use(cookieParser());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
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

// Error handler
app.use(errorHandler);

// Start server
app.listen(parseInt(env.PORT), () => {
  console.log(`
  🚀 Aliado Server running on port ${env.PORT}
  📊 Environment: ${env.NODE_ENV}
  🔗 API: http://localhost:${env.PORT}/api
  💚 Health: http://localhost:${env.PORT}/api/health
  `);
});

export default app;
