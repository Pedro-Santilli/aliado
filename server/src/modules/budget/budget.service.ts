import prisma from '../../config/database';
import { HttpError } from '../../utils/httpError';

export class BudgetService {
    async findAll(userId: string, month?: number, year?: number) {
        const where: any = { userId };
        if (month) where.month = month;
        if (year) where.year = year;

        const budgets = await prisma.budget.findMany({
            where,
            include: { category: true },
            orderBy: { category: { name: 'asc' } },
        });

        const budgetsWithSpent = await Promise.all(
            budgets.map(async (budget) => {
                const startDate = new Date(budget.year, budget.month - 1, 1);
                const endDate = new Date(budget.year, budget.month, 0, 23, 59, 59);

                const spentAgg = await prisma.transaction.aggregate({
                    where: {
                        userId,
                        categoryId: budget.categoryId,
                        type: 'EXPENSE',
                        date: {
                            gte: startDate,
                            lte: endDate,
                        },
                    },
                    _sum: { amount: true },
                });

                return {
                    ...budget,
                    spent: spentAgg._sum.amount || 0,
                };
            })
        );

        return budgetsWithSpent;
    }

    async create(data: { amount: number; month: number; year: number; categoryId: string }, userId: string) {
        await this.assertExpenseCategoryOwnership(data.categoryId, userId);

        return prisma.budget.upsert({
            where: {
                userId_categoryId_month_year: {
                    userId,
                    categoryId: data.categoryId,
                    month: data.month,
                    year: data.year,
                },
            },
            update: { amount: data.amount },
            create: { ...data, userId },
            include: { category: true },
        });
    }

    async delete(id: string, userId: string) {
        const budget = await prisma.budget.findFirst({ where: { id, userId } });
        if (!budget) throw new HttpError(404, 'Orçamento não encontrado');
        return prisma.budget.delete({ where: { id } });
    }

    private async assertExpenseCategoryOwnership(categoryId: string, userId: string) {
        const category = await prisma.category.findFirst({
            where: { id: categoryId, userId },
            select: { id: true, type: true },
        });

        if (!category) {
            throw new HttpError(400, 'Categoria inválida');
        }

        if (category.type !== 'EXPENSE') {
            throw new HttpError(400, 'Orçamento só pode ser criado para categorias de despesa');
        }
    }
}

export const budgetService = new BudgetService();
