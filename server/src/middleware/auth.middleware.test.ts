import { beforeEach, describe, expect, it, vi } from 'vitest';
import prisma from '../config/database';
import { subscriptionMiddleware } from './auth';

vi.mock('../config/database', () => ({
    default: {
        subscription: {
            findUnique: vi.fn(),
            update: vi.fn(),
        },
    },
}));

const prismaMock = prisma as unknown as {
    subscription: {
        findUnique: ReturnType<typeof vi.fn>;
        update: ReturnType<typeof vi.fn>;
    };
};

function createResponseMock() {
    const res: any = {};
    res.status = vi.fn().mockReturnValue(res);
    res.json = vi.fn().mockReturnValue(res);
    return res;
}

describe('subscriptionMiddleware', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('allows users with TRIALING subscription', async () => {
        prismaMock.subscription.findUnique.mockResolvedValue({
            id: 'sub-1',
            userId: 'user-1',
            status: 'TRIALING',
            currentPeriodEnd: new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        const req: any = { user: { id: 'user-1', role: 'USER' } };
        const res = createResponseMock();
        const next = vi.fn();

        await subscriptionMiddleware(req, res, next);

        expect(next).toHaveBeenCalledOnce();
        expect(res.status).not.toHaveBeenCalled();
    });

    it('allows users with ACTIVE subscription', async () => {
        prismaMock.subscription.findUnique.mockResolvedValue({
            id: 'sub-2',
            userId: 'user-1',
            status: 'ACTIVE',
            currentPeriodEnd: new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        const req: any = { user: { id: 'user-1', role: 'USER' } };
        const res = createResponseMock();
        const next = vi.fn();

        await subscriptionMiddleware(req, res, next);

        expect(next).toHaveBeenCalledOnce();
        expect(res.status).not.toHaveBeenCalled();
    });

    it('blocks users with inactive subscription status', async () => {
        prismaMock.subscription.findUnique.mockResolvedValue({
            id: 'sub-3',
            userId: 'user-1',
            status: 'CANCELED',
            currentPeriodEnd: new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        const req: any = { user: { id: 'user-1', role: 'USER' } };
        const res = createResponseMock();
        const next = vi.fn();

        await subscriptionMiddleware(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(402);
    });

    it('expires trial and blocks access when currentPeriodEnd is past', async () => {
        prismaMock.subscription.findUnique.mockResolvedValue({
            id: 'sub-4',
            userId: 'user-1',
            status: 'TRIALING',
            currentPeriodEnd: new Date(Date.now() - 60 * 1000),
        });
        prismaMock.subscription.update.mockResolvedValue({
            id: 'sub-4',
            userId: 'user-1',
            status: 'INCOMPLETE',
            currentPeriodEnd: new Date(),
        });

        const req: any = { user: { id: 'user-1', role: 'USER' } };
        const res = createResponseMock();
        const next = vi.fn();

        await subscriptionMiddleware(req, res, next);

        expect(prismaMock.subscription.update).toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(402);
    });
});
