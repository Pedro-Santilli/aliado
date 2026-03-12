import { beforeEach, describe, expect, it, vi } from 'vitest';

const { envMock, prismaMock, stripeMock } = vi.hoisted(() => {
  const env = {
    CLIENT_URL: 'http://localhost:5173',
    STRIPE_ALLOWED_PRICE_IDS: 'price_pro,price_enterprise',
    STRIPE_PLAN_CURRENCY: 'BRL',
    STRIPE_PLAN_INTERVAL: 'month',
    STRIPE_PLAN_AMOUNT_CENTS: '2900',
    STRIPE_WEBHOOK_SECRET: 'whsec_test',
  };

  const prisma = {
    user: {
      findUnique: vi.fn(),
    },
    subscription: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };

  const stripe = {
    customers: {
      create: vi.fn(),
    },
    checkout: {
      sessions: {
        create: vi.fn(),
      },
    },
    billingPortal: {
      sessions: {
        create: vi.fn(),
      },
    },
    webhooks: {
      constructEvent: vi.fn(),
    },
  };

  return { envMock: env, prismaMock: prisma, stripeMock: stripe };
});

vi.mock('../../config/env', () => ({ env: envMock }));
vi.mock('../../config/database', () => ({ default: prismaMock }));
vi.mock('../../config/stripe.config', () => ({ stripe: stripeMock }));
vi.mock('../../utils/logger', () => ({
  log: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

import { createCheckoutSession, getPublicBillingConfig, handleWebhook } from './billing.controller';

function createResponseMock() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('billing.controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    envMock.STRIPE_ALLOWED_PRICE_IDS = 'price_pro,price_enterprise';
  });

  it('returns public billing config', async () => {
    const req: any = {};
    const res = createResponseMock();

    await getPublicBillingConfig(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          priceId: 'price_pro',
          amountInCents: 2900,
          currency: 'BRL',
          interval: 'month',
        }),
      })
    );
  });

  it('rejects checkout when priceId is not allowed', async () => {
    const req: any = {
      user: { id: 'user-1' },
      body: { priceId: 'price_invalid' },
    };
    const res = createResponseMock();

    await createCheckoutSession(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.stringContaining('priceId inválido'),
      })
    );
  });

  it('creates checkout for existing trial subscription without duplicate subscription insert', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      name: 'User Test',
      subscription: {
        id: 'sub-1',
        userId: 'user-1',
        stripeCustomerId: null,
      },
    });

    stripeMock.customers.create.mockResolvedValue({ id: 'cus_123' });
    prismaMock.subscription.upsert.mockResolvedValue({ id: 'sub-1' });
    stripeMock.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.stripe.com/test' });

    const req: any = {
      user: { id: 'user-1' },
      body: { priceId: 'price_pro' },
    };
    const res = createResponseMock();

    await createCheckoutSession(req, res);

    expect(prismaMock.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1' },
      })
    );

    expect(stripeMock.checkout.sessions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_pro', quantity: 1 }],
      }),
      expect.objectContaining({
        idempotencyKey: expect.stringMatching(/^checkout_/),
      })
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: { url: 'https://checkout.stripe.com/test' },
      })
    );
  });

  it('updates subscription status from webhook event', async () => {
    prismaMock.subscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      stripeCustomerId: 'cus_123',
    });
    prismaMock.subscription.update.mockResolvedValue({ id: 'sub-1' });

    stripeMock.webhooks.constructEvent.mockReturnValue({
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_stripe_1',
          customer: 'cus_123',
          status: 'past_due',
          items: { data: [{ price: { id: 'price_pro' } }] },
          current_period_end: 1_900_000_000,
          cancel_at_period_end: false,
        },
      },
    });

    const req: any = {
      headers: { 'stripe-signature': 'sig_test' },
      body: '{}',
    };
    const res = createResponseMock();

    await handleWebhook(req, res);

    expect(prismaMock.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'PAST_DUE',
        }),
      })
    );
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
      })
    );
  });
});
