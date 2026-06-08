import { PrismaClient } from '@prisma/client';

// Single shared Prisma instance.
// In development, ts-node-dev restarts the process on file changes
// which would create multiple connections. The global trick prevents that.
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
