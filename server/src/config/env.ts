import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_CLIENT_URL = 'http://localhost:5173';
const DEFAULT_JWT_SECRET = 'offertrust-dev-secret-change-in-production-32chars';

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 4000),
  CLIENT_URL: process.env.CLIENT_URL ?? DEFAULT_CLIENT_URL,
  DATABASE_URL: process.env.DATABASE_URL ?? 'file:./dev.db',
  JWT_SECRET: process.env.JWT_SECRET ?? DEFAULT_JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '7d',
  isProduction: process.env.NODE_ENV === 'production',
} as const;
