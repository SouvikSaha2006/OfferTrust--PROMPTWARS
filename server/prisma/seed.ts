import { pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../src/services/seed.service.js';

export { seedDatabase };

const isDirectExecution =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  const prisma = new PrismaClient();
  seedDatabase(prisma)
    .then(() => {
      console.log('OfferTrust database seeded successfully.');
    })
    .catch((err: unknown) => {
      console.error('Failed to seed OfferTrust database:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
