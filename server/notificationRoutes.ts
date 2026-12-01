import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth.js';

export function createNotificationRouter(prisma: PrismaClient): Router {
  const router = Router();

  // All notification routes require auth
  router.use(authMiddleware);

  // GET /api/notifications
  router.get('/', async (req: Request, res: Response) => {
    try {
      const notifications = await prisma.notification.findMany({
        where: { userId: req.user!.userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      const unreadCount = await prisma.notification.count({
        where: { userId: req.user!.userId, read: false },
      });
      res.json({ notifications, unreadCount });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // PATCH /api/notifications/:id/read
  router.patch('/:id/read', async (req: Request, res: Response) => {
    try {
      await prisma.notification.updateMany({
        where: { id: String(req.params.id), userId: req.user!.userId },
        data: { read: true },
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // POST /api/notifications/read-all
  router.post('/read-all', async (req: Request, res: Response) => {
    try {
      await prisma.notification.updateMany({
        where: { userId: req.user!.userId, read: false },
        data: { read: true },
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // DELETE /api/notifications/:id
  router.delete('/:id', async (req: Request, res: Response) => {
    try {
      await prisma.notification.deleteMany({
        where: { id: String(req.params.id), userId: req.user!.userId },
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  return router;
}

// Helper: create a notification for a user (called from other routes)
export async function pushNotification(
  prisma: PrismaClient,
  userId: string,
  opts: { title: string; body: string; type?: string; appId?: string }
): Promise<void> {
  await prisma.notification.create({
    data: {
      userId,
      title: opts.title,
      body: opts.body,
      type: opts.type || 'info',
      appId: opts.appId || null,
    },
  });
}
