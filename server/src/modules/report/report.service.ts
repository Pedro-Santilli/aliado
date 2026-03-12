import prisma from '../../config/database';
import { toMoneyNumber } from '../../utils/money';

export class ReportService {
    async getSummary(userId: string) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

        const [totalIncome, totalExpense, transactionCount, recentTransactions] = await Promise.all([
            prisma.transaction.aggregate({
                where: { userId, type: 'INCOME', date: { gte: startOfMonth, lte: endOfMonth } },
                _sum: { amount: true },
            }),
            prisma.transaction.aggregate({
                where: { userId, type: 'EXPENSE', date: { gte: startOfMonth, lte: endOfMonth } },
                _sum: { amount: true },
            }),
            prisma.transaction.count({
                where: { userId, date: { gte: startOfMonth, lte: endOfMonth } },
            }),
            prisma.transaction.findMany({
                where: { userId },
                include: { category: true },
                orderBy: { date: 'desc' },
                take: 5,
            }),
        ]);

        return {
            currentMonth: {
                income: toMoneyNumber(totalIncome._sum.amount),
                expense: toMoneyNumber(totalExpense._sum.amount),
                balance: toMoneyNumber(totalIncome._sum.amount) - toMoneyNumber(totalExpense._sum.amount),
                transactionCount,
            },
            recentTransactions: recentTransactions.map((transaction) => this.serializeTransaction(transaction)),
        };
    }

    async getMonthlyReport(userId: string, month: number, year: number) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        const [transactions, byCategory] = await Promise.all([
            prisma.transaction.findMany({
                where: { userId, date: { gte: startDate, lte: endDate } },
                include: { category: true },
                orderBy: { date: 'desc' },
            }),
            prisma.transaction.groupBy({
                by: ['categoryId', 'type'],
                where: { userId, date: { gte: startDate, lte: endDate } },
                _sum: { amount: true },
                _count: true,
            }),
        ]);

        const categories = await prisma.category.findMany({ where: { userId } });
        const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]));

        const categoryBreakdown = byCategory.map((group) => ({
            category: categoryMap[group.categoryId],
            type: group.type,
            total: toMoneyNumber(group._sum.amount),
            count: group._count,
        }));

        return { transactions: transactions.map((transaction) => this.serializeTransaction(transaction)), categoryBreakdown, month, year };
    }

    async getWeeklyReport(userId: string) {
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);

        const transactions = await prisma.transaction.findMany({
            where: { userId, date: { gte: startOfWeek } },
            include: { category: true },
            orderBy: { date: 'desc' },
        });

        const normalizedTransactions = transactions.map((transaction) => this.serializeTransaction(transaction));

        const totalExpense = normalizedTransactions
            .filter((t) => t.type === 'EXPENSE')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalIncome = normalizedTransactions
            .filter((t) => t.type === 'INCOME')
            .reduce((sum, t) => sum + t.amount, 0);

        // Group by day
        const byDay: Record<string, { income: number; expense: number }> = {};
        normalizedTransactions.forEach((t) => {
            const day = t.date.toISOString().split('T')[0];
            if (!byDay[day]) byDay[day] = { income: 0, expense: 0 };
            if (t.type === 'INCOME') byDay[day].income += t.amount;
            else byDay[day].expense += t.amount;
        });

        return { transactions: normalizedTransactions, totalExpense, totalIncome, balance: totalIncome - totalExpense, byDay };
    }

    async getCategoryReport(userId: string, startDate: string, endDate: string) {
        const start = new Date(startDate);
        const end = new Date(endDate);

        const grouped = await prisma.transaction.groupBy({
            by: ['categoryId', 'type'],
            where: { userId, date: { gte: start, lte: end } },
            _sum: { amount: true },
            _count: true,
        });

        const categories = await prisma.category.findMany({ where: { userId } });
        const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]));

        return grouped.map((group) => ({
            category: categoryMap[group.categoryId],
            type: group.type,
            total: toMoneyNumber(group._sum.amount),
            count: group._count,
        }));
    }

    async getComparisonReport(userId: string, months: number = 6) {
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

        // Single query with GROUP BY instead of loop
        const monthlyData = await prisma.$queryRaw<Array<{
            month: number;
            year: number;
            income: number;
            expense: number;
        }>>`
            SELECT
                EXTRACT(MONTH FROM date)::INT as month,
                EXTRACT(YEAR FROM date)::INT as year,
                COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0)::DOUBLE PRECISION as income,
                COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0)::DOUBLE PRECISION as expense
            FROM transactions
            WHERE "userId" = ${userId}
                AND date >= ${startDate}
                AND date <= ${endDate}
            GROUP BY EXTRACT(MONTH FROM date), EXTRACT(YEAR FROM date)
            ORDER BY year DESC, month DESC
        `;

        return monthlyData.map((row) => ({
            month: row.month,
            year: row.year,
            label: new Date(row.year, row.month - 1).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
            income: toMoneyNumber(row.income),
            expense: toMoneyNumber(row.expense),
            balance: toMoneyNumber(row.income) - toMoneyNumber(row.expense),
        }));
    }

    private serializeTransaction<T extends { amount: any }>(transaction: T): T & { amount: number } {
        return {
            ...transaction,
            amount: toMoneyNumber(transaction.amount),
        };
    }
}

export const reportService = new ReportService();
