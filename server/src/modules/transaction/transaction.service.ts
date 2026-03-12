import prisma from '../../config/database';
import { HttpError } from '../../utils/httpError';
import { toMoneyNumber } from '../../utils/money';
import { CreateTransactionInput } from './transaction.schema';

export class TransactionService {
    async findAll(userId: string, filters?: { type?: string; categoryId?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) {
        const where: any = { userId };

        if (filters?.type) where.type = filters.type;
        if (filters?.categoryId) where.categoryId = filters.categoryId;
        if (filters?.startDate || filters?.endDate) {
            where.date = {};
            if (filters.startDate) where.date.gte = new Date(filters.startDate);
            if (filters.endDate) where.date.lte = new Date(filters.endDate);
        }

        const page = filters?.page || 1;
        const limit = filters?.limit || 50;

        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where,
                include: { category: true },
                orderBy: { date: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.transaction.count({ where }),
        ]);

        return { transactions: transactions.map((transaction) => this.serializeTransaction(transaction)), total, page, totalPages: Math.ceil(total / limit) };
    }

    async findById(id: string, userId: string) {
        const transaction = await prisma.transaction.findFirst({
            where: { id, userId },
            include: { category: true },
        });
        return transaction ? this.serializeTransaction(transaction) : null;
    }

    async create(data: CreateTransactionInput, userId: string) {
        await this.assertCategoryOwnership(data.categoryId, userId, data.type);

        const transaction = await prisma.transaction.create({
            data: {
                amount: data.amount,
                description: data.description,
                type: data.type,
                source: data.source || 'MANUAL',
                date: data.date ? new Date(data.date) : new Date(),
                categoryId: data.categoryId,
                userId,
            },
            include: { category: true },
        });

        return this.serializeTransaction(transaction);
    }

    async update(id: string, data: Partial<CreateTransactionInput>, userId: string) {
        const transaction = await this.findById(id, userId);
        if (!transaction) throw new HttpError(404, 'Transação não encontrada');

        const nextType = data.type || transaction.type;
        const nextCategoryId = data.categoryId || transaction.categoryId;
        await this.assertCategoryOwnership(nextCategoryId, userId, nextType);

        const updated = await prisma.transaction.update({
            where: { id },
            data: {
                ...data,
                date: data.date ? new Date(data.date) : undefined,
            },
            include: { category: true },
        });

        return this.serializeTransaction(updated);
    }

    async delete(id: string, userId: string) {
        const transaction = await this.findById(id, userId);
        if (!transaction) throw new HttpError(404, 'Transação não encontrada');

        return prisma.transaction.delete({ where: { id } });
    }

    private async assertCategoryOwnership(
        categoryId: string,
        userId: string,
        expectedType?: 'INCOME' | 'EXPENSE'
    ) {
        const category = await prisma.category.findFirst({
            where: { id: categoryId, userId },
            select: { id: true, type: true },
        });

        if (!category) {
            throw new HttpError(400, 'Categoria inválida');
        }

        if (expectedType && category.type !== expectedType) {
            throw new HttpError(400, 'Tipo da transação não corresponde ao tipo da categoria');
        }
    }

    private serializeTransaction<T extends { amount: any }>(transaction: T): T & { amount: number } {
        return {
            ...transaction,
            amount: toMoneyNumber(transaction.amount),
        };
    }
}

export const transactionService = new TransactionService();
