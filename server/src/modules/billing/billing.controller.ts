import { Response } from 'express';
import { stripe } from '../../config/stripe.config';
import { env } from '../../config/env';
import prisma from '../../config/database';
import { AuthRequest } from '../../middleware/auth';
import { errorResponse, successResponse } from '../../utils/response';
import Stripe from 'stripe';
import crypto from 'crypto';
import { log } from '../../utils/logger';

const ALLOWED_SUBSCRIPTION_STATUS = new Set([
    'ACTIVE',
    'TRIALING',
    'PAST_DUE',
    'CANCELED',
    'UNPAID',
    'INCOMPLETE',
    'INCOMPLETE_EXPIRED',
]);

function getAllowedPriceIds() {
    return env.STRIPE_ALLOWED_PRICE_IDS
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
}

function getBillingConfig() {
    const allowedPriceIds = getAllowedPriceIds();
    const defaultPriceId = allowedPriceIds[0] || null;

    const rawAmount = Number(env.STRIPE_PLAN_AMOUNT_CENTS);
    const amountInCents = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 2900;

    return {
        defaultPriceId,
        amountInCents,
        currency: (env.STRIPE_PLAN_CURRENCY || 'BRL').toUpperCase(),
        interval: env.STRIPE_PLAN_INTERVAL || 'month',
    };
}

function buildCheckoutIdempotencyKey(userId: string, priceId: string) {
    const hourBucket = new Date().toISOString().slice(0, 13);
    const payload = `${userId}:${priceId}:${hourBucket}`;
    return `checkout_${crypto.createHash('sha256').update(payload).digest('hex').slice(0, 40)}`;
}

function toSubscriptionStatus(status: string): 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'CANCELED' | 'UNPAID' | 'INCOMPLETE' | 'INCOMPLETE_EXPIRED' {
    const normalized = status.toUpperCase();
    if (!ALLOWED_SUBSCRIPTION_STATUS.has(normalized)) {
        return 'INCOMPLETE';
    }
    return normalized as 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'CANCELED' | 'UNPAID' | 'INCOMPLETE' | 'INCOMPLETE_EXPIRED';
}

export const getPublicBillingConfig = async (_req: AuthRequest, res: Response) => {
    const config = getBillingConfig();

    if (!config.defaultPriceId) {
        return res.status(503).json(errorResponse('Configuração de cobrança indisponível no momento.'));
    }

    return res.json(successResponse({
        priceId: config.defaultPriceId,
        currency: config.currency,
        interval: config.interval,
        amountInCents: config.amountInCents,
        displayAmount: (config.amountInCents / 100).toFixed(2),
    }));
};

export const createCheckoutSession = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json(errorResponse('Não autenticado'));
        }

        const { priceId } = req.body as { priceId?: string };
        if (!priceId) {
            return res.status(400).json(errorResponse('priceId é obrigatório'));
        }

        const allowedPriceIds = getAllowedPriceIds();
        if (allowedPriceIds.length === 0) {
            return res.status(503).json(errorResponse('Configuração de preços indisponível.'));
        }

        if (!allowedPriceIds.includes(priceId)) {
            return res.status(400).json(errorResponse('priceId inválido para este ambiente'));
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { subscription: true },
        });

        if (!user) {
            return res.status(404).json(errorResponse('Usuário não encontrado'));
        }

        let customerId = user.subscription?.stripeCustomerId;

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email,
                name: user.name,
                metadata: { userId: user.id },
            });
            customerId = customer.id;
        }

        await prisma.subscription.upsert({
            where: { userId: user.id },
            update: {
                stripeCustomerId: customerId,
                stripePriceId: priceId,
            },
            create: {
                userId: user.id,
                stripeCustomerId: customerId,
                stripePriceId: priceId,
                status: 'INCOMPLETE',
            },
        });

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',
            customer: customerId,
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${env.CLIENT_URL}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${env.CLIENT_URL}/pricing`,
            metadata: { userId: user.id },
            client_reference_id: user.id,
        }, {
            idempotencyKey: buildCheckoutIdempotencyKey(user.id, priceId),
        });

        return res.json(successResponse({ url: session.url }));
    } catch (error: unknown) {
        log.error('Error creating checkout session', error as Error, {
            endpoint: '/api/billing/checkout',
            method: 'POST',
            userId: req.user?.id,
        });
        return res.status(500).json(errorResponse('Erro interno do servidor'));
    }
};

export const createPortalSession = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json(errorResponse('Não autenticado'));
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { subscription: true },
        });

        const customerId = user?.subscription?.stripeCustomerId;
        if (!customerId) {
            return res.status(400).json(errorResponse('Nenhum cliente Stripe encontrado para este usuário.'));
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${env.CLIENT_URL}/dashboard`,
        });

        return res.json(successResponse({ url: session.url }));
    } catch (error: unknown) {
        log.error('Error creating portal session', error as Error, {
            endpoint: '/api/billing/portal',
            method: 'POST',
            userId: req.user?.id,
        });
        return res.status(500).json(errorResponse('Erro interno do servidor'));
    }
};

export const handleWebhook = async (req: AuthRequest, res: Response) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !endpointSecret) {
        return res.status(400).json(errorResponse(
            'Webhook secret or signature missing. Em dev, use: stripe listen --forward-to localhost:3001/api/billing/webhook',
        ));
    }

    let event: Stripe.Event;
    try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        log.error(`Webhook signature verification failed: ${message}`, err as Error, {
            endpoint: '/api/billing/webhook',
            method: 'POST',
        });
        return res.status(400).json(errorResponse(`Webhook Error: ${message}`));
    }

    return await handleStripeEvent(event, res);
};

async function handleStripeEvent(event: Stripe.Event, res: Response) {
    try {
        switch (event.type) {
            case 'customer.subscription.created':
            case 'customer.subscription.updated':
            case 'customer.subscription.deleted': {
                const subscription = event.data.object as Stripe.Subscription;
                await updateSubscriptionData(subscription);
                break;
            }
            default:
                log.info(`Unhandled event type ${event.type}`, {
                    endpoint: '/api/billing/webhook',
                    method: 'POST',
                });
        }
    } catch (error) {
        log.error('Error processing webhook event', error as Error, {
            endpoint: '/api/billing/webhook',
            method: 'POST',
        });
        return res.status(500).json(errorResponse('Erro interno ao processar webhook'));
    }

    res.json(successResponse({ received: true }));
}

async function updateSubscriptionData(stripeSubscription: Stripe.Subscription) {
    const customerId = stripeSubscription.customer as string;
    const priceId = stripeSubscription.items.data[0]?.price.id;

    const subscription = await prisma.subscription.findUnique({
        where: { stripeCustomerId: customerId },
    });

    if (!subscription) {
        log.warn(`No DB subscription found for customer ${customerId}`, {
            endpoint: '/api/billing/webhook',
            method: 'POST',
        });
        return;
    }

    await prisma.subscription.update({
        where: { stripeCustomerId: customerId },
        data: {
            stripeSubscriptionId: stripeSubscription.id,
            status: toSubscriptionStatus(stripeSubscription.status),
            stripePriceId: priceId,
            currentPeriodEnd: new Date((stripeSubscription as unknown as { current_period_end: number }).current_period_end * 1000),
            cancelAtPeriodEnd: (stripeSubscription as unknown as { cancel_at_period_end: boolean }).cancel_at_period_end,
        },
    });
}
