import { Router, Request, Response } from 'express';
import { getDatabaseHealth } from '../config/db';
import { env } from '../config/env';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const dbHealth = getDatabaseHealth();
  const isHealthy = dbHealth.status === 'up';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    service: 'local-connect-api',
    status: isHealthy ? 'healthy' : 'degraded',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: dbHealth,
  });
});

export default router;
