import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  __applytrackPrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.__applytrackPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__applytrackPrisma = prisma;
}
