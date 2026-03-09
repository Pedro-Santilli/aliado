import { Router } from 'express';
import express from 'express';
import { createCheckoutSession, createPortalSession, handleWebhook } from './billing.controller';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

// Standard JSON routes
router.post('/checkout', authMiddleware, createCheckoutSession);
router.post('/portal', authMiddleware, createPortalSession);

// Webhook route needs raw body for signature verification
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

export default router;
