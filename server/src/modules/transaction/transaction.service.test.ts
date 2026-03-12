import { beforeEach, describe, expect, it, vi } from 'vitest';
import prisma from '../../config/database';
import { transactionService } from './transaction.service';

vi.mock('../../config/database', () => ({
    default: {
        category: {
            findFirst: vi.fn(),
        },
        transaction: {
            findMany: vi.fn(),
            count: vi.fn(),
            findFirst: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        },
    },
}));

const prismaMock = prisma as unknown as {
    category: { findFirst: ReturnType<typeof vi.fn> };
    transaction: {
        findMany: ReturnType<typeof vi.fn>;
        count: ReturnType<typeof vi.fn>;
        findFirst: ReturnType<typeof vi.fn>;
        create: ReturnType<typeof vi.fn>;
        update: ReturnType<typeof vi.fn>;
        delete: ReturnType<typeof vi.fn>;
    };
};

describe('TransactionService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('creates transaction when category belongs to user and matches type', async () => {
        prismaMock.category.findFirst.mockResolvedValue({ id: 'cat-1', type: 'EXPENSE' });
        prismaMock.transaction.create.mockResolvedValue({
            id: 'tx-1',
            amount: 125.5,
            description: 'Mercado',
            type: 'EXPENSE',
            category: { id: 'cat-1', name: 'Alimentação' },
        });

        const created = await transactionService.create({
            amount: 125.5,
            description: 'Mercado',
            type: 'EXPENSE',
            categoryId: 'cat-1',
            source: 'MANUAL',
        }, 'user-1');

        expect(created.amount).toBe(125.5);
        expect(prismaMock.transaction.create).toHaveBeenCalled();
    });

    it('rejects create when category is invalid', async () => {
        prismaMock.category.findFirst.mockResolvedValue(null);

        await expect(
            transactionService.create({
                amount: 50,
                description: 'Teste',
                type: 'EXPENSE',
                categoryId: 'cat-x',
                source: 'MANUAL',
            }, 'user-1')
        ).rejects.toThrow('Categoria inválida');
    });

    it('returns paginated list with totalPages = 0 when no transactions', async () => {
        prismaMock.transaction.findMany.mockResolvedValue([]);
        prismaMock.transaction.count.mockResolvedValue(0);

        const result = await transactionService.findAll('user-1', { page: 1, limit: 10 });

        expect(result.transactions).toEqual([]);
        expect(result.total).toBe(0);
        expect(result.totalPages).toBe(0);
    });

    it('rejects delete when transaction does not belong to user', async () => {
        prismaMock.transaction.findFirst.mockResolvedValue(null);

        await expect(transactionService.delete('tx-missing', 'user-1')).rejects.toThrow('Transação não encontrada');
    });
});
