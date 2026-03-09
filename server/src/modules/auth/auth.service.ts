import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/database';
import { env } from '../../config/env';
import { HttpError } from '../../utils/httpError';
import { RegisterInput } from './auth.schema';
import { consumeOAuthCode } from './oauth-code.store';

interface AuthUser {
    id: string;
    email: string;
    name: string;
    role: 'ADMIN' | 'USER';
    avatar: string | null;
}

export class AuthService {
    async register(data: RegisterInput) {
        const existing = await prisma.user.findUnique({ where: { email: data.email } });
        if (existing) {
            throw new HttpError(409, 'Email já cadastrado');
        }

        const hashedPassword = await bcrypt.hash(data.password, 12);

        const isFirstUser = (await prisma.user.count()) === 0;

        const user = await prisma.user.create({
            data: {
                email: data.email,
                name: data.name,
                password: hashedPassword,
                role: isFirstUser ? 'ADMIN' : 'USER',
            },
            select: { id: true, email: true, name: true, role: true, avatar: true },
        });

        // Seed default categories for new user
        await this.seedDefaultCategories(user.id);

        return {
            user,
            token: this.generateToken(user.id),
        };
    }

    async login(email: string, password: string) {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.password) {
            throw new HttpError(401, 'Email ou senha inválidos');
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            throw new HttpError(401, 'Email ou senha inválidos');
        }

        return {
            user: this.toAuthUser(user),
            token: this.generateToken(user.id),
        };
    }

    async googleLogin(user: AuthUser) {
        if (!user?.id) {
            throw new HttpError(401, 'Usuário do Google inválido');
        }

        await this.seedDefaultCategories(user.id);
        return {
            user: this.toAuthUser(user),
            token: this.generateToken(user.id),
        };
    }

    async exchangeOAuthCode(code: string) {
        const payload = consumeOAuthCode(code);
        if (!payload) {
            throw new HttpError(401, 'Código de autenticação inválido ou expirado');
        }

        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
            select: { id: true, email: true, name: true, role: true, avatar: true },
        });

        if (!user) {
            throw new HttpError(401, 'Usuário não encontrado');
        }

        return {
            user: this.toAuthUser(user),
            token: this.generateToken(user.id),
        };
    }

    generateToken(userId: string): string {
        return jwt.sign({ userId }, env.JWT_SECRET, {
            expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
        });
    }

    private toAuthUser(user: {
        id: string;
        email: string;
        name: string;
        role: 'ADMIN' | 'USER';
        avatar: string | null;
    }): AuthUser {
        return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar,
        };
    }

    private async seedDefaultCategories(userId: string) {
        const existingCategories = await prisma.category.count({
            where: { userId },
        });

        if (existingCategories > 0) return;

        const defaultCategories = [
            { name: 'Alimentação', icon: '🍔', color: '#EF4444', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Transporte', icon: '🚗', color: '#F59E0B', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Moradia', icon: '🏠', color: '#3B82F6', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Saúde', icon: '💊', color: '#10B981', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Educação', icon: '📚', color: '#6366F1', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Lazer', icon: '🎮', color: '#EC4899', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Vestuário', icon: '👕', color: '#8B5CF6', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Assinaturas', icon: '📱', color: '#14B8A6', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Outros', icon: '📦', color: '#6B7280', type: 'EXPENSE' as const, isDefault: true },
            { name: 'Salário', icon: '💰', color: '#22C55E', type: 'INCOME' as const, isDefault: true },
            { name: 'Freelance', icon: '💻', color: '#06B6D4', type: 'INCOME' as const, isDefault: true },
            { name: 'Investimentos', icon: '📈', color: '#F97316', type: 'INCOME' as const, isDefault: true },
            { name: 'Outros Rendimentos', icon: '🏦', color: '#84CC16', type: 'INCOME' as const, isDefault: true },
        ];

        await prisma.category.createMany({
            data: defaultCategories.map((cat) => ({ ...cat, userId })),
        });
    }
}

export const authService = new AuthService();
