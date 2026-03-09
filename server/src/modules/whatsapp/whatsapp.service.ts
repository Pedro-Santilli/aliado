import { Client, LocalAuth, Message } from 'whatsapp-web.js';
import QRCode from 'qrcode';
import prisma from '../../config/database';
import { aiService } from '../ai/ai.service';
import { reportService } from '../report/report.service';
import { checkAndIncrementQuota } from '../../middleware/quota';

class WhatsAppService {
    private client: Client | null = null;
    private qrCode: string | null = null;
    private status: 'disconnected' | 'qr_ready' | 'connecting' | 'connected' = 'disconnected';
    private connectedPhone: string | null = null;
    private connectPromise: Promise<void> | null = null;

    getStatus() {
        return {
            status: this.status,
            phone: this.connectedPhone,
            qrCode: this.qrCode,
        };
    }

    async connect() {
        if (this.status === 'connecting' && this.connectPromise) {
            await this.connectPromise;
            return;
        }

        if (this.status === 'connected') {
            return;
        }

        if (this.client) {
            await this.disconnect();
        }

        this.status = 'connecting';
        this.client = new Client({
            authStrategy: new LocalAuth({ dataPath: './whatsapp-sessions' }),
            puppeteer: {
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox'],
            },
        });

        this.client.on('qr', async (qr) => {
            this.qrCode = await QRCode.toDataURL(qr);
            this.status = 'qr_ready';
            console.log('📱 WhatsApp QR Code gerado');
        });

        this.client.on('ready', () => {
            this.status = 'connected';
            this.qrCode = null;
            const info = this.client?.info;
            this.connectedPhone = info?.wid?.user || null;
            console.log(`✅ WhatsApp conectado: ${this.connectedPhone}`);
        });

        this.client.on('message', async (msg) => {
            await this.handleMessage(msg);
        });

        this.client.on('disconnected', () => {
            this.status = 'disconnected';
            this.connectedPhone = null;
            this.qrCode = null;
            console.log('📴 WhatsApp desconectado');
        });

        this.client.on('auth_failure', () => {
            this.status = 'disconnected';
            console.error('❌ WhatsApp auth failed');
        });

        const initializePromise = this.client
            .initialize()
            .catch((error) => {
                this.status = 'disconnected';
                this.client = null;
                throw error;
            })
            .finally(() => {
                this.connectPromise = null;
            });

        this.connectPromise = initializePromise;
        await initializePromise;
    }

    async disconnect() {
        this.connectPromise = null;
        if (this.client) {
            await this.client.destroy();
            this.client = null;
        }
        this.status = 'disconnected';
        this.connectedPhone = null;
        this.qrCode = null;
    }

    private async handleMessage(msg: Message) {
        if (msg.fromMe) return;
        if (msg.from.endsWith('@g.us')) return;          // Ignorar grupos
        if (msg.from === 'status@broadcast') return;     // Ignorar stories/status

        const phone = msg.from.replace('@c.us', '');
        const body = msg.body?.trim();

        if (!body) return;

        try {
            // Find user by phone in their WhatsApp session
            const session = await prisma.whatsAppSession.findFirst({
                where: { phone },
                include: { user: true },
            });

            let userId: string | null = session?.userId || null;

            if (!userId) {
                const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
                await msg.reply(
                    `Olá! 👋 Seu número ainda não está vinculado a uma conta Aliado.\n\n` +
                    `Acesse ${clientUrl}/register, crie sua conta e vincule seu WhatsApp ` +
                    `na página de Perfil para começar a usar o assistente financeiro! 🚀`
                );
                return;
            }

            // Check SaaS quota before AI processing
            const quotaResult = await checkAndIncrementQuota(userId, 'whatsapp');
            if (!quotaResult.allowed) {
                await msg.reply(`⚠️ ${quotaResult.message}`);
                return;
            }

            // Get admin settings for API key
            const settings = await prisma.settings.findFirst({
                where: { user: { role: 'ADMIN' } },
            });

            // Process with AI
            const aiResponse = await aiService.processMessage(userId, body, settings?.geminiApiKey || undefined);

            switch (aiResponse.action) {
                case 'create_transaction': {
                    if (aiResponse.data) {
                        const transaction = await aiService.handleTransactionFromAI(userId, aiResponse.data);
                        if (transaction) {
                            await msg.reply(aiResponse.message);
                        } else {
                            await msg.reply(`${aiResponse.message}\n\n⚠️ Não encontrei a categoria "${aiResponse.data.categoryName}". Verifique suas categorias no painel.`);
                        }
                    }
                    break;
                }

                case 'get_report': {
                    const report = await this.generateReportText(userId, aiResponse.reportType || 'monthly');
                    await msg.reply(report);
                    break;
                }

                case 'chat':
                default:
                    await msg.reply(aiResponse.message);
                    break;
            }
        } catch (error: any) {
            console.error('❌ Error handling WhatsApp message:', error.message);
            await msg.reply('😕 Desculpe, tive um problema ao processar sua mensagem. Tente novamente.');
        }
    }

    private async generateReportText(userId: string, type: string): Promise<string> {
        const now = new Date();

        switch (type) {
            case 'weekly': {
                const report = await reportService.getWeeklyReport(userId);
                let text = `📊 *Relatório Semanal*\n\n`;
                text += `💰 Receitas: R$ ${report.totalIncome.toFixed(2)}\n`;
                text += `💸 Gastos: R$ ${report.totalExpense.toFixed(2)}\n`;
                text += `📈 Saldo: R$ ${report.balance.toFixed(2)}\n\n`;

                if (report.transactions.length > 0) {
                    text += `📋 *Últimas transações:*\n`;
                    report.transactions.slice(0, 10).forEach((t) => {
                        const icon = t.type === 'EXPENSE' ? '📤' : '📥';
                        text += `${icon} R$ ${t.amount.toFixed(2)} - ${t.description} (${t.category.name})\n`;
                    });
                }
                return text;
            }

            case 'category': {
                const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
                const endDate = now.toISOString();
                const report = await reportService.getCategoryReport(userId, startDate, endDate);

                let text = `📊 *Relatório por Categoria (${now.toLocaleDateString('pt-BR', { month: 'long' })})*\n\n`;

                const expenses = report.filter((r) => r.type === 'EXPENSE');
                const incomes = report.filter((r) => r.type === 'INCOME');

                if (expenses.length > 0) {
                    text += `💸 *Gastos:*\n`;
                    expenses.forEach((r) => {
                        text += `  ${r.category?.icon || '📦'} ${r.category?.name}: R$ ${r.total.toFixed(2)} (${r.count}x)\n`;
                    });
                }

                if (incomes.length > 0) {
                    text += `\n💰 *Receitas:*\n`;
                    incomes.forEach((r) => {
                        text += `  ${r.category?.icon || '📦'} ${r.category?.name}: R$ ${r.total.toFixed(2)} (${r.count}x)\n`;
                    });
                }
                return text;
            }

            case 'monthly':
            default: {
                const report = await reportService.getMonthlyReport(userId, now.getMonth() + 1, now.getFullYear());
                let text = `📊 *Relatório Mensal - ${now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}*\n\n`;

                const income = report.categoryBreakdown
                    .filter((r) => r.type === 'INCOME')
                    .reduce((sum, r) => sum + r.total, 0);
                const expense = report.categoryBreakdown
                    .filter((r) => r.type === 'EXPENSE')
                    .reduce((sum, r) => sum + r.total, 0);

                text += `💰 Receitas: R$ ${income.toFixed(2)}\n`;
                text += `💸 Gastos: R$ ${expense.toFixed(2)}\n`;
                text += `📈 Saldo: R$ ${(income - expense).toFixed(2)}\n`;
                text += `📝 Total de transações: ${report.transactions.length}\n`;
                return text;
            }
        }
    }
}

export const whatsappService = new WhatsAppService();
