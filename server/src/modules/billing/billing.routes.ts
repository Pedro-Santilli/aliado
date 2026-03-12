import { Router } from 'express';
import { createCheckoutSession, createPortalSession, getPublicBillingConfig } from './billing.controller';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

// Public config for pricing page
router.get('/config', getPublicBillingConfig);

// Authenticated billing routes
router.post('/checkout', authMiddleware, createCheckoutSession);
router.post('/portal', authMiddleware, createPortalSession);

export default router;
