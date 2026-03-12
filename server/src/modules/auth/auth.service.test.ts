import { beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/database';
import { authService } from './auth.service';

vi.mock('../../config/database', () => ({
    default: {
        user: {
            findUnique: vi.fn(),
            count: vi.fn(),
            create: vi.fn(),
        },
        category: {
            count: vi.fn(),
            createMany: vi.fn(),
        },
        subscription: {
            findUnique: vi.fn(),
            create: vi.fn(),
        },
    },
}));

vi.mock('bcryptjs', () => ({
    default: {
        hash: vi.fn(),
        compare: vi.fn(),
    },
}));

vi.mock('jsonwebtoken', () => ({
    default: {
        sign: vi.fn(),
    },
}));

const prismaMock = prisma as unknown as {
    user: { findUnique: ReturnType<typeof vi.fn>; count: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
    category: { count: ReturnType<typeof vi.fn>; createMany: ReturnType<typeof vi.fn> };
    subscription: { findUnique: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
};

describe('AuthService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (jwt.sign as unknown as ReturnType<typeof vi.fn>).mockReturnValue('fake-jwt-token');
        (bcrypt.hash as unknown as ReturnType<typeof vi.fn>).mockResolvedValue('hashed-password');
        (bcrypt.compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    });

    it('creates user and provisions trial subscription on register', async () => {
        prismaMock.user.findUnique.mockResolvedValue(null);
        prismaMock.user.create.mockResolvedValue({
            id: 'user-1',
            email: 'test@example.com',
            name: 'Test User',
            role: 'USER',
            avatar: null,
        });
        prismaMock.subscription.findUnique.mockResolvedValue(null);
        prismaMock.subscription.create.mockResolvedValue({ id: 'sub-1' });
        prismaMock.category.count.mockResolvedValue(0);
        prismaMock.category.createMany.mockResolvedValue({ count: 13 });

        const result = await authService.register({
            name: 'Test User',
            email: 'test@example.com',
            password: 'StrongPass123#',
        });

        expect(result.user.email).toBe('test@example.com');
        expect(result.token).toBe('fake-jwt-token');
        expect(prismaMock.subscription.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    userId: 'user-1',
                    status: 'TRIALING',
                    currentPeriodEnd: expect.any(Date),
                }),
            })
        );
    });

    it('throws for invalid credentials on login', async () => {
        prismaMock.user.findUnique.mockResolvedValue(null);

        await expect(authService.login('missing@example.com', 'anything')).rejects.toThrow('Email ou senha inválidos');
    });

    it('returns token and auth user for valid credentials', async () => {
        prismaMock.user.findUnique.mockResolvedValue({
            id: 'user-1',
            email: 'test@example.com',
            name: 'Test User',
            role: 'USER',
            avatar: null,
            password: 'hashed-password',
        });
        (bcrypt.compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(true);

        const result = await authService.login('test@example.com', 'StrongPass123#');

        expect(result.user).toEqual({
            id: 'user-1',
            email: 'test@example.com',
            name: 'Test User',
            role: 'USER',
            avatar: null,
        });
        expect(result.token).toBe('fake-jwt-token');
    });
});
