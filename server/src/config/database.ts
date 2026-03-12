import { PrismaClient } from '@prisma/client';

// Configure connection pooling via DATABASE_URL
// Prisma uses PostgreSQL connection pool settings from the connection string
const prisma = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

// Handle graceful shutdown
process.on('beforeExit', async () => {
    await prisma.$disconnect();
});

export default prisma;
