import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  $transaction: vi.fn(),
}));

vi.mock('../config/database', () => ({
  default: prismaMock,
}));

import { checkAndIncrementQuota } from './quota';

type MockState = {
  role: 'ADMIN' | 'USER';
  subscriptionStatus: string | null;
  aiMessageCount: number;
  whatsappMessageCount: number;
  quotaResetDate: Date;
};

function createTransactionMock(state: MockState) {
  return {
    user: {
      findUnique: vi.fn().mockImplementation(async () => ({
        id: 'user-1',
        role: state.role,
        subscription: state.subscriptionStatus ? { status: state.subscriptionStatus } : null,
        quotaResetDate: state.quotaResetDate,
      })),
      updateMany: vi.fn().mockImplementation(async (args: any) => {
        const where = args.where || {};
        const data = args.data || {};

        if (where.quotaResetDate) {
          const sameSnapshot = new Date(where.quotaResetDate).getTime() === state.quotaResetDate.getTime();
          if (!sameSnapshot) return { count: 0 };
          state.aiMessageCount = 0;
          state.whatsappMessageCount = 0;
          state.quotaResetDate = data.quotaResetDate;
          return { count: 1 };
        }

        if (where.aiMessageCount?.lt !== undefined) {
          if (state.aiMessageCount < where.aiMessageCount.lt) {
            state.aiMessageCount += 1;
            return { count: 1 };
          }
          return { count: 0 };
        }

        if (where.whatsappMessageCount?.lt !== undefined) {
          if (state.whatsappMessageCount < where.whatsappMessageCount.lt) {
            state.whatsappMessageCount += 1;
            return { count: 1 };
          }
          return { count: 0 };
        }

        return { count: 0 };
      }),
    },
  };
}

describe('checkAndIncrementQuota', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows and increments quota when under limit', async () => {
    const state: MockState = {
      role: 'USER',
      subscriptionStatus: 'TRIALING',
      aiMessageCount: 10,
      whatsappMessageCount: 0,
      quotaResetDate: new Date(),
    };

    prismaMock.$transaction.mockImplementation(async (callback: any) => callback(createTransactionMock(state)));

    const result = await checkAndIncrementQuota('user-1', 'ai');

    expect(result.allowed).toBe(true);
    expect(state.aiMessageCount).toBe(11);
  });

  it('blocks when subscription is inactive', async () => {
    const state: MockState = {
      role: 'USER',
      subscriptionStatus: null,
      aiMessageCount: 0,
      whatsappMessageCount: 0,
      quotaResetDate: new Date(),
    };

    prismaMock.$transaction.mockImplementation(async (callback: any) => callback(createTransactionMock(state)));

    const result = await checkAndIncrementQuota('user-1', 'ai');

    expect(result.allowed).toBe(false);
    expect(result.message).toContain('Assinatura inativa');
  });

  it('handles parallel requests without exceeding the limit', async () => {
    const state: MockState = {
      role: 'USER',
      subscriptionStatus: 'TRIALING',
      aiMessageCount: 49,
      whatsappMessageCount: 0,
      quotaResetDate: new Date(),
    };

    prismaMock.$transaction.mockImplementation(async (callback: any) => callback(createTransactionMock(state)));

    const results = await Promise.all(
      Array.from({ length: 5 }, () => checkAndIncrementQuota('user-1', 'ai'))
    );

    const allowedCount = results.filter((item) => item.allowed).length;
    const blockedCount = results.filter((item) => !item.allowed).length;

    expect(allowedCount).toBe(1);
    expect(blockedCount).toBe(4);
    expect(state.aiMessageCount).toBe(50);
  });

  it('resets monthly counters before incrementing', async () => {
    const previousMonth = new Date();
    previousMonth.setMonth(previousMonth.getMonth() - 1);

    const state: MockState = {
      role: 'USER',
      subscriptionStatus: 'TRIALING',
      aiMessageCount: 50,
      whatsappMessageCount: 50,
      quotaResetDate: previousMonth,
    };

    prismaMock.$transaction.mockImplementation(async (callback: any) => callback(createTransactionMock(state)));

    const result = await checkAndIncrementQuota('user-1', 'whatsapp');

    expect(result.allowed).toBe(true);
    expect(state.aiMessageCount).toBe(0);
    expect(state.whatsappMessageCount).toBe(1);
  });
});
