import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { seedDatabase } from './services/seed.service.js';

async function bootstrap(): Promise<void> {
  await prisma.$connect();
  await seedDatabase(prisma);

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`OfferTrust API server listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch(async (err: unknown) => {
  console.error('Failed to start OfferTrust server:', err);
  await prisma.$disconnect();
  process.exit(1);
});
