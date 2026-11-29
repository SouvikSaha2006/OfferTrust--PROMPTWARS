import { prisma } from '../config/prisma.js';

export interface HealthStatus {
  status: 'ok' | 'degraded';
  timestamp: string;
  database: 'connected' | 'disconnected';
  counts?: {
    users: number;
    offers: number;
  };
}

export async function getHealthStatus(): Promise<HealthStatus> {
  try {
    const [users, offers] = await Promise.all([
      prisma.user.count(),
      prisma.offer.count(),
    ]);
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: 'connected',
      counts: { users, offers },
    };
  } catch {
    return {
      status: 'degraded',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
    };
  }
}
