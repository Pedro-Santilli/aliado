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
    private reconnectTimer: NodeJS.Timeout | null = null;
    private maxReconnectAttempts = 5;
    private reconnectAttempts = 0;
    private connectionTimeout = 30000; // 30 seconds timeout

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
            authStrategy: new LocalAuth({
                dataPath: './whatsapp-sessions',
                clientId: 'aliado-whatsapp-client-1' // Unique client ID for session management
            }),
            puppeteer: {
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox'],
                // Connection timeout and retry settings
                defaultViewport: null,
            },
            // Connection pooling and timeout settings
            authTimeoutMs: this.connectionTimeout,
            qrMaxRetries: 3,
            takeoverTimeoutMs: 60000, // 60 seconds takeover timeout
            takeoverOnConflict: true, // Enable takeover on conflict
        });

        this.client.on('qr', async (qr) => {
            this.qrCode = await QRCode.toDataURL(qr);
            this.status = 'qr_ready';
            console.log('WhatsApp QR Code gerado');
        });

        this.client.on('ready', () => {
            this.status = 'connected';
            this.qrCode = null;
            const info = this.client?.info;
            this.connectedPhone = info?.wid?.user || null;
            this.reconnectAttempts = 0; // Reset reconnect attempts on successful connection
            console.log(`WhatsApp conectado: ${this.connectedPhone}`);
        });

        this.client.on('message', async (msg) => {
            await this.handleMessage(msg);
        });

        this.client.on('disconnected', (reason) => {
            this.status = 'disconnected';
            this.connectedPhone = null;
            this.qrCode = null;
            console.log(`WhatsApp desconectado: ${reason || 'Unknown reason'}`);

            // Auto-reconnect logic with exponential backoff
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
                const backoffDelay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
                console.log(`Tentando reconectar em ${backoffDelay}ms... (tentativa ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts})`);
                this.reconnectTimer = setTimeout(() => {
                    this.reconnectAttempts++;
                    this.connect();
                }, backoffDelay);
            } else {
                console.error('Máximo de tentativas de reconexão atingido');
            }
        });

        this.client.on('auth_failure', () => {
            this.status = 'disconnected';
            console.error('WhatsApp auth failed');
            this.reconnectAttempts++;
        });

        // Add error handling
        this.client.on('error', (error) => {
            console.error('WhatsApp client error:', error);
            if (error.message?.includes('QR') || error.message?.includes('session')) {
                // Force reconnection on session errors
                this.status = 'disconnected';
            }
        });

        const initializePromise = this.client
            .initialize()
            .catch((error) => {
                this.status = 'disconnected';
                this.client = null;
                console.error('WhatsApp initialization error:', error);
                throw error;
            })
            .finally(() => {
                this.connectPromise = null;
            });

        this.connectPromise = initializePromise;
        await initializePromise;
    }

    async disconnect() {
        // Clear reconnect timer
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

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
                    `Olá! Seu número ainda não está vinculado a uma conta Aliado.\n\n` +
                    `Acesse ${clientUrl}/register, crie sua conta e vincule seu WhatsApp ` +
                    `na página de Perfil para começar a usar o assistente financeiro!`
                );
                return;
            }

            // Check SaaS quota before AI processing
            const quotaResult = await checkAndIncrementQuota(userId, 'whatsapp');
            if (!quotaResult.allowed) {
                await msg.reply(quotaResult.message || 'Limite de uso atingido.');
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
                            await msg.reply(`${aiResponse.message}\n\nNão encontrei a categoria "${aiResponse.data.categoryName}". Verifique suas categorias no painel.`);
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
            console.error('Error handling WhatsApp message:', error.message);
            await msg.reply('Desculpe, tive um problema ao processar sua mensagem. Tente novamente.');
        }
    }

    private async generateReportText(userId: string, type: string): Promise<string> {
        const now = new Date();

        switch (type) {
            case 'weekly': {
                const report = await reportService.getWeeklyReport(userId);
                let text = `*Relatório Semanal*\n\n`;
                text += `Receitas: R$ ${report.totalIncome.toFixed(2)}\n`;
                text += `Gastos: R$ ${report.totalExpense.toFixed(2)}\n`;
                text += `Saldo: R$ ${report.balance.toFixed(2)}\n\n`;

                if (report.transactions.length > 0) {
                    text += `*Últimas transações:*\n`;
                    report.transactions.slice(0, 10).forEach((t) => {
                        const prefix = t.type === 'EXPENSE' ? '-' : '+';
                        text += `${prefix} R$ ${t.amount.toFixed(2)} - ${t.description} (${t.category.name})\n`;
                    });
                }
                return text;
            }

            case 'category': {
                const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
                const endDate = now.toISOString();
                const report = await reportService.getCategoryReport(userId, startDate, endDate);

                let text = `*Relatório por Categoria (${now.toLocaleDateString('pt-BR', { month: 'long' })})*\n\n`;

                const expenses = report.filter((r) => r.type === 'EXPENSE');
                const incomes = report.filter((r) => r.type === 'INCOME');

                if (expenses.length > 0) {
                    text += `*Gastos:*\n`;
                    expenses.forEach((r) => {
                        text += `${r.category?.icon || 'GEN'} ${r.category?.name}: R$ ${r.total.toFixed(2)} (${r.count}x)\n`;
                    });
                }

                if (incomes.length > 0) {
                    text += `\n*Receitas:*\n`;
                    incomes.forEach((r) => {
                        text += `${r.category?.icon || 'GEN'} ${r.category?.name}: R$ ${r.total.toFixed(2)} (${r.count}x)\n`;
                    });
                }
                return text;
            }

            case 'monthly':
            default: {
                const report = await reportService.getMonthlyReport(userId, now.getMonth() + 1, now.getFullYear());
                let text = `*Relatório Mensal - ${now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}*\n\n`;

                const income = report.categoryBreakdown
                    .filter((r) => r.type === 'INCOME')
                    .reduce((sum, r) => sum + r.total, 0);
                const expense = report.categoryBreakdown
                    .filter((r) => r.type === 'EXPENSE')
                    .reduce((sum, r) => sum + r.total, 0);

                text += `Receitas: R$ ${income.toFixed(2)}\n`;
                text += `Gastos: R$ ${expense.toFixed(2)}\n`;
                text += `Saldo: R$ ${(income - expense).toFixed(2)}\n`;
                text += `Total de transações: ${report.transactions.length}\n`;
                return text;
            }
        }
    }
}

export const whatsappService = new WhatsAppService();
