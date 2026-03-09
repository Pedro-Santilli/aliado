import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

import prisma from '../config/database';

async function seed() {
    console.log('🌱 Seeding database...');

    // Create admin user if none exists
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });

    if (adminCount === 0) {
        const seedEmail = process.env.SEED_ADMIN_EMAIL;
        const seedPassword = process.env.SEED_ADMIN_PASSWORD;

        if (!seedEmail || !seedPassword) {
            console.log(
                '⚠️ Admin não criado: defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD para criar o primeiro admin.'
            );
            console.log('✅ Seed complete');
            return;
        }

        const bcrypt = await import('bcryptjs');
        const passwordHash = await bcrypt.hash(seedPassword, 12);

        await prisma.user.create({
            data: {
                email: seedEmail,
                name: 'Administrador',
                password: passwordHash,
                role: 'ADMIN',
            },
        });
        console.log(`✅ Admin user created: ${seedEmail}`);
    }

    console.log('✅ Seed complete');
}

seed()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
