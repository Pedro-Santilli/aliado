import prisma from '../../config/database';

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
                income: totalIncome._sum.amount || 0,
                expense: totalExpense._sum.amount || 0,
                balance: (totalIncome._sum.amount || 0) - (totalExpense._sum.amount || 0),
                transactionCount,
            },
            recentTransactions,
        };
    }

    async getMonthlyReport(userId: string, month: number, year: number) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        const [transactions, byCategory, totals] = await Promise.all([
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
            prisma.transaction.aggregate({
                where: { userId, date: { gte: startDate, lte: endDate } },
                _sum: { amount: true },
            }),
        ]);

        const categories = await prisma.category.findMany({ where: { userId } });
        const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]));

        const categoryBreakdown = byCategory.map((group) => ({
            category: categoryMap[group.categoryId],
            type: group.type,
            total: group._sum.amount || 0,
            count: group._count,
        }));

        return { transactions, categoryBreakdown, month, year };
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

        const totalExpense = transactions
            .filter((t) => t.type === 'EXPENSE')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalIncome = transactions
            .filter((t) => t.type === 'INCOME')
            .reduce((sum, t) => sum + t.amount, 0);

        // Group by day
        const byDay: Record<string, { income: number; expense: number }> = {};
        transactions.forEach((t) => {
            const day = t.date.toISOString().split('T')[0];
            if (!byDay[day]) byDay[day] = { income: 0, expense: 0 };
            if (t.type === 'INCOME') byDay[day].income += t.amount;
            else byDay[day].expense += t.amount;
        });

        return { transactions, totalExpense, totalIncome, balance: totalIncome - totalExpense, byDay };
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
            total: group._sum.amount || 0,
            count: group._count,
        }));
    }

    async getComparisonReport(userId: string, months: number = 6) {
        const now = new Date();
        const result = [];

        for (let i = 0; i < months; i++) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
            const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);

            const [income, expense] = await Promise.all([
                prisma.transaction.aggregate({
                    where: { userId, type: 'INCOME', date: { gte: startDate, lte: endDate } },
                    _sum: { amount: true },
                }),
                prisma.transaction.aggregate({
                    where: { userId, type: 'EXPENSE', date: { gte: startDate, lte: endDate } },
                    _sum: { amount: true },
                }),
            ]);

            result.push({
                month: startDate.getMonth() + 1,
                year: startDate.getFullYear(),
                label: startDate.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
                income: income._sum.amount || 0,
                expense: expense._sum.amount || 0,
                balance: (income._sum.amount || 0) - (expense._sum.amount || 0),
            });
        }

        return result.reverse();
    }
}

export const reportService = new ReportService();
