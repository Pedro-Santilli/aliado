import { GoogleGenerativeAI } from '@google/generative-ai';
import prisma from '../../config/database';
import { env } from '../../config/env';
import { FINANCIAL_SYSTEM_PROMPT, buildContextPrompt } from './ai.prompts';
import { toMoneyNumber } from '../../utils/money';

interface AIResponse {
    action: 'create_transaction' | 'get_report' | 'chat';
    data?: {
        amount: number;
        description: string;
        type: 'INCOME' | 'EXPENSE';
        categoryName: string;
    };
    reportType?: 'monthly' | 'weekly' | 'category';
    message: string;
}

export class AIService {
    private getClient(apiKey?: string) {
        const key = apiKey || env.GEMINI_API_KEY;
        if (!key) throw new Error('Gemini API Key não configurada');
        return new GoogleGenerativeAI(key);
    }

    async processMessage(userId: string, message: string, apiKey?: string): Promise<AIResponse> {
        const genAI = this.getClient(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

        // Build context
        const user = await prisma.user.findUnique({ where: { id: userId } });
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const [incomeAgg, expenseAgg, recent] = await Promise.all([
            prisma.transaction.aggregate({
                where: { userId, type: 'INCOME', date: { gte: startOfMonth } },
                _sum: { amount: true },
            }),
            prisma.transaction.aggregate({
                where: { userId, type: 'EXPENSE', date: { gte: startOfMonth } },
                _sum: { amount: true },
            }),
            prisma.transaction.findMany({
                where: { userId },
                include: { category: true },
                orderBy: { date: 'desc' },
                take: 5,
            }),
        ]);

        const recentStr = recent
            .map((t) => `${t.type === 'EXPENSE' ? '-' : '+'} R$${toMoneyNumber(t.amount)} - ${t.description} (${t.category.name})`)
            .join('; ');

        const contextPrompt = buildContextPrompt({
            userName: user?.name || 'Usuário',
            monthlyIncome: toMoneyNumber(incomeAgg._sum.amount),
            monthlyExpense: toMoneyNumber(expenseAgg._sum.amount),
            recentTransactions: recentStr,
        });

        // Get chat history
        const history = await prisma.chatHistory.findMany({
            where: { userId },
            orderBy: { timestamp: 'desc' },
            take: 10,
        });

        const chatHistory = history.reverse().map((h) => ({
            role: h.role as 'user' | 'model',
            parts: [{ text: h.message }],
        }));

        const chat = model.startChat({
            history: [
                { role: 'user', parts: [{ text: FINANCIAL_SYSTEM_PROMPT + contextPrompt }] },
                { role: 'model', parts: [{ text: 'Entendido! Sou o Aliado, seu assistente financeiro. Como posso ajudar?' }] },
                ...chatHistory,
            ],
        });

        const result = await chat.sendMessage(message);
        const responseText = result.response.text();

        // Save chat history
        await prisma.chatHistory.createMany({
            data: [
                { userId, message, role: 'user' },
                { userId, message: responseText, role: 'model' },
            ],
        });

        // Try to parse JSON from response
        return this.parseAIResponse(responseText);
    }

    private parseAIResponse(text: string): AIResponse {
        try {
            const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[1]);
            }

            // Try direct JSON parse
            const directMatch = text.match(/\{[\s\S]*\}/);
            if (directMatch) {
                return JSON.parse(directMatch[0]);
            }
        } catch {
            // Not JSON, treat as chat
        }

        return { action: 'chat', message: text };
    }

    async handleTransactionFromAI(userId: string, data: AIResponse['data']) {
        if (!data) return null;

        // Find category by name
        const category = await prisma.category.findFirst({
            where: {
                userId,
                name: { contains: data.categoryName, mode: 'insensitive' },
            },
        });

        if (!category) return null;

        const transaction = await prisma.transaction.create({
            data: {
                amount: data.amount,
                description: data.description,
                type: data.type,
                source: 'AI',
                categoryId: category.id,
                userId,
            },
            include: { category: true },
        });

        return {
            ...transaction,
            amount: toMoneyNumber(transaction.amount),
        };
    }
}

export const aiService = new AIService();
