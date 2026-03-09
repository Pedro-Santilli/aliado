import { Response } from 'express';
import { stripe } from '../../config/stripe.config';
import { env } from '../../config/env';
import prisma from '../../config/database';
import { AuthRequest } from '../../middleware/auth';
import { errorResponse } from '../../utils/response';
import Stripe from 'stripe';

export const createCheckoutSession = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json(errorResponse('Não autenticado'));
        }

        const { priceId } = req.body;
        if (!priceId) {
            return res.status(400).json(errorResponse('priceId é obrigatório'));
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

            await prisma.subscription.create({
                data: {
                    userId: user.id,
                    stripeCustomerId: customerId,
                },
            });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',
            customer: customerId,
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${env.CLIENT_URL}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${env.CLIENT_URL}/pricing`,
            metadata: { userId: user.id },
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json(errorResponse('Erro interno do servidor'));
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

        res.json({ url: session.url });
    } catch (error) {
        console.error('Error creating portal session:', error);
        res.status(500).json(errorResponse('Erro interno do servidor'));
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
        console.error(`Webhook signature verification failed: ${message}`);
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
                console.log(`Unhandled event type ${event.type}`);
        }
    } catch (error) {
        console.error('Error processing webhook event:', error);
        return res.status(500).json(errorResponse('Erro interno ao processar webhook'));
    }

    res.json({ received: true });
}

async function updateSubscriptionData(stripeSubscription: Stripe.Subscription) {
    const customerId = stripeSubscription.customer as string;
    const priceId = stripeSubscription.items.data[0]?.price.id;

    const subscription = await prisma.subscription.findUnique({
        where: { stripeCustomerId: customerId },
    });

    if (!subscription) {
        console.warn(`No DB subscription found for customer ${customerId}`);
        return;
    }

    await prisma.subscription.update({
        where: { stripeCustomerId: customerId },
        data: {
            stripeSubscriptionId: stripeSubscription.id,
            status: stripeSubscription.status.toUpperCase() as 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'CANCELED' | 'UNPAID' | 'INCOMPLETE' | 'INCOMPLETE_EXPIRED',
            stripePriceId: priceId,
            currentPeriodEnd: new Date((stripeSubscription as unknown as { current_period_end: number }).current_period_end * 1000),
            cancelAtPeriodEnd: (stripeSubscription as unknown as { cancel_at_period_end: boolean }).cancel_at_period_end,
        },
    });
}

