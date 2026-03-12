import prisma from '../../config/database';
import { HttpError } from '../../utils/httpError';
import { toMoneyNumber } from '../../utils/money';
import { Prisma } from '@prisma/client';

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

        if (budgets.length === 0) {
            return [];
        }

        const minYear = Math.min(...budgets.map((budget) => budget.year));
        const minMonth = Math.min(...budgets.filter((budget) => budget.year === minYear).map((budget) => budget.month));
        const maxYear = Math.max(...budgets.map((budget) => budget.year));
        const maxMonth = Math.max(...budgets.filter((budget) => budget.year === maxYear).map((budget) => budget.month));
        const categoryIds = [...new Set(budgets.map((budget) => budget.categoryId))];

        const startDate = new Date(minYear, minMonth - 1, 1);
        const endDate = new Date(maxYear, maxMonth, 0, 23, 59, 59, 999);

        const spentByPeriod = await prisma.$queryRaw<Array<{
            categoryId: string;
            month: number;
            year: number;
            spent: number;
        }>>`
            SELECT
                "categoryId",
                EXTRACT(MONTH FROM date)::INT AS month,
                EXTRACT(YEAR FROM date)::INT AS year,
                COALESCE(SUM(amount), 0)::DOUBLE PRECISION AS spent
            FROM transactions
            WHERE "userId" = ${userId}
              AND type = 'EXPENSE'
              AND date >= ${startDate}
              AND date <= ${endDate}
              AND "categoryId" IN (${Prisma.join(categoryIds)})
            GROUP BY "categoryId", EXTRACT(MONTH FROM date), EXTRACT(YEAR FROM date)
        `;

        const spentMap = new Map(
            spentByPeriod.map((row) => [`${row.year}-${row.month}-${row.categoryId}`, toMoneyNumber(row.spent)])
        );

        const budgetsWithSpent = budgets.map((budget) => ({
            ...budget,
            amount: toMoneyNumber(budget.amount),
            spent: spentMap.get(`${budget.year}-${budget.month}-${budget.categoryId}`) || 0,
        }));

        return budgetsWithSpent;
    }

    async create(data: { amount: number; month: number; year: number; categoryId: string }, userId: string) {
        await this.assertExpenseCategoryOwnership(data.categoryId, userId);

        const budget = await prisma.budget.upsert({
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

        return {
            ...budget,
            amount: toMoneyNumber(budget.amount),
        };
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
