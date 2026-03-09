import prisma from '../../config/database';
import { HttpError } from '../../utils/httpError';
import { CreateCategoryInput, UpdateCategoryInput } from './category.schema';

export class CategoryService {
    async findAll(userId: string) {
        return prisma.category.findMany({
            where: { userId },
            orderBy: [{ type: 'asc' }, { name: 'asc' }],
        });
    }

    async findById(id: string, userId: string) {
        return prisma.category.findFirst({
            where: { id, userId },
        });
    }

    async create(data: CreateCategoryInput, userId: string) {
        return prisma.category.create({
            data: { ...data, userId },
        });
    }

    async update(id: string, data: UpdateCategoryInput, userId: string) {
        const category = await this.findById(id, userId);
        if (!category) throw new HttpError(404, 'Categoria não encontrada');

        return prisma.category.update({
            where: { id },
            data,
        });
    }

    async delete(id: string, userId: string) {
        const category = await this.findById(id, userId);
        if (!category) throw new HttpError(404, 'Categoria não encontrada');

        const transactionCount = await prisma.transaction.count({
            where: { categoryId: id, userId },
        });

        if (transactionCount > 0) {
            throw new HttpError(409, 'Não é possível deletar categoria com transações vinculadas');
        }

        return prisma.category.delete({ where: { id } });
    }
}

export const categoryService = new CategoryService();
