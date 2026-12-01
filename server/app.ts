import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { prisma } from './prisma.js';
import { seedDatabase } from '../prisma/seed.js';
import { authMiddleware, optionalAuth } from './auth.js';
import { createAuthRouter } from './authRoutes.js';
import { createNotificationRouter, pushNotification } from './notificationRoutes.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const applicationInclude = {
  rounds: true,
  checklist: true,
  contacts: true,
} as const;

let seedPromise: Promise<void> | null = null;
async function ensureSeededIfEmpty() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [appCount, userCount] = await Promise.all([
        prisma.internshipApplication.count(),
        prisma.user.count(),
      ]);
      if (appCount === 0 && userCount === 0) {
        await seedDatabase(prisma, false);
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function fetchFullState() {
  await ensureSeededIfEmpty();
  const [applications, resumes, templates, activities] = await Promise.all([
    prisma.internshipApplication.findMany({
      include: applicationInclude,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.resumeVersion.findMany({
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.outreachTemplate.findMany(),
    prisma.activityEvent.findMany({
      orderBy: { timestamp: 'desc' },
      take: 30,
    }),
  ]);

  return { applications, resumes, templates, activities };
}

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, database: 'postgresql' });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});

app.use('/api/auth', createAuthRouter(prisma));
app.use('/api/notifications', createNotificationRouter(prisma));

app.post('/api/notifications/sync-deadlines', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const apps = await prisma.internshipApplication.findMany({
      where: { stage: { not: 'rejected' } },
      include: { rounds: true },
    });

    const existing = await prisma.notification.findMany({
      where: { userId },
      select: { title: true, appId: true },
    });
    const existingKeys = new Set(existing.map((n) => `${n.appId ?? ''}:${n.title}`));

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let createdCount = 0;

    for (const appItem of apps) {
      if (appItem.deadline) {
        const clean = appItem.deadline.split('T')[0];
        const [y, m, d] = clean.split('-').map(Number);
        if (y && m && d) {
          const target = new Date(y, m - 1, d);
          const diff = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (diff >= 0 && diff <= 5) {
            const title = `${appItem.company} deadline ${diff === 0 ? 'today' : `in ${diff}d`}`;
            if (!existingKeys.has(`${appItem.id}:${title}`)) {
              await pushNotification(prisma, userId, {
                title,
                body: `${appItem.role} deadline is ${clean}.`,
                type: 'deadline',
                appId: appItem.id,
              });
              existingKeys.add(`${appItem.id}:${title}`);
              createdCount += 1;
            }
          }
        }
      }

      for (const r of appItem.rounds) {
        if (r.status === 'scheduled') {
          const clean = r.date.split('T')[0];
          const [y, m, d] = clean.split('-').map(Number);
          if (y && m && d) {
            const target = new Date(y, m - 1, d);
            const diff = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            if (diff >= 0 && diff <= 5) {
              const title = `${appItem.company}: ${r.title}`;
              if (!existingKeys.has(`${appItem.id}:${title}`)) {
                await pushNotification(prisma, userId, {
                  title,
                  body: `Scheduled for ${r.date.replace('T', ' ')}.`,
                  type: 'interview',
                  appId: appItem.id,
                });
                existingKeys.add(`${appItem.id}:${title}`);
                createdCount += 1;
              }
            }
          }
        }
      }
    }

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ createdCount, notifications, unreadCount });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get('/api/state', async (_req: Request, res: Response) => {
  try {
    const state = await fetchFullState();
    res.json(state);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/applications', optionalAuth, async (req: Request, res: Response) => {
  try {
    const body = req.body;
    const created = await prisma.internshipApplication.create({
      data: {
        id: body.id || undefined,
        company: body.company,
        companyColor: body.companyColor || '#2563eb',
        role: body.role,
        stage: body.stage || 'saved',
        season: body.season || 'Summer 2027',
        location: body.location || 'Remote',
        workMode: body.workMode || 'Hybrid',
        compensation: body.compensation || '',
        priority: body.priority || 'Medium',
        jobUrl: body.jobUrl || null,
        source: body.source || 'Company Site',
        resumeVersionId: body.resumeVersionId || null,
        appliedDate: body.appliedDate || null,
        deadline: body.deadline || null,
        nextAction: body.nextAction || null,
        nextActionDate: body.nextActionDate || null,
        tags: Array.isArray(body.tags) ? body.tags : [],
        notes: body.notes || '',
        rounds: {
          create: Array.isArray(body.rounds)
            ? body.rounds.map((r: any) => ({
                title: r.title,
                date: r.date,
                status: r.status || 'scheduled',
                interviewer: r.interviewer || null,
                notes: r.notes || null,
              }))
            : [],
        },
        checklist: {
          create: Array.isArray(body.checklist)
            ? body.checklist.map((c: any) => ({
                label: c.label,
                done: Boolean(c.done),
              }))
            : [],
        },
        contacts: {
          create: Array.isArray(body.contacts)
            ? body.contacts.map((ct: any) => ({
                name: ct.name,
                role: ct.role || 'Recruiter',
                email: ct.email || null,
                linkedin: ct.linkedin || null,
                lastContacted: ct.lastContacted || null,
              }))
            : [],
        },
      },
      include: applicationInclude,
    });

    const activity = await prisma.activityEvent.create({
      data: {
        applicationId: created.id,
        company: created.company,
        message: `Added ${created.role} (${created.stage})`,
      },
    });

    if (req.user?.userId) {
      await pushNotification(prisma, req.user.userId, {
        title: `Added ${created.company}`,
        body: `${created.role} added to ${created.stage}.`,
        type: 'info',
        appId: created.id,
      });
    }

    res.status(201).json({ application: created, activity });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.put('/api/applications/:id', optionalAuth, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { activityNote, ...body } = req.body;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.interviewRound.deleteMany({ where: { applicationId: id } });
      await tx.checklistItem.deleteMany({ where: { applicationId: id } });
      await tx.contactPerson.deleteMany({ where: { applicationId: id } });

      return tx.internshipApplication.update({
        where: { id },
        data: {
          company: body.company,
          companyColor: body.companyColor,
          role: body.role,
          stage: body.stage,
          season: body.season,
          location: body.location,
          workMode: body.workMode,
          compensation: body.compensation || '',
          priority: body.priority,
          jobUrl: body.jobUrl || null,
          source: body.source,
          resumeVersionId: body.resumeVersionId || null,
          appliedDate: body.appliedDate || null,
          deadline: body.deadline || null,
          nextAction: body.nextAction || null,
          nextActionDate: body.nextActionDate || null,
          tags: Array.isArray(body.tags) ? body.tags : [],
          notes: body.notes || '',
          rounds: {
            create: Array.isArray(body.rounds)
              ? body.rounds.map((r: any) => ({
                  title: r.title,
                  date: r.date,
                  status: r.status || 'scheduled',
                  interviewer: r.interviewer || null,
                  notes: r.notes || null,
                }))
              : [],
          },
          checklist: {
            create: Array.isArray(body.checklist)
              ? body.checklist.map((c: any) => ({
                  label: c.label,
                  done: Boolean(c.done),
                }))
              : [],
          },
          contacts: {
            create: Array.isArray(body.contacts)
              ? body.contacts.map((ct: any) => ({
                  name: ct.name,
                  role: ct.role || 'Recruiter',
                  email: ct.email || null,
                  linkedin: ct.linkedin || null,
                  lastContacted: ct.lastContacted || null,
                }))
              : [],
          },
        },
        include: applicationInclude,
      });
    });

    let activity = null;
    if (activityNote) {
      activity = await prisma.activityEvent.create({
        data: {
          applicationId: updated.id,
          company: updated.company,
          message: activityNote,
        },
      });
      if (req.user?.userId) {
        await pushNotification(prisma, req.user.userId, {
          title: `${updated.company} updated`,
          body: activityNote,
          type: activityNote.toLowerCase().includes('scheduled') ? 'interview' : 'stage',
          appId: updated.id,
        });
      }
    }

    res.json({ application: updated, activity });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.patch('/api/applications/:id/stage', optionalAuth, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { stage } = req.body as { stage: string };
    const existing = await prisma.internshipApplication.findUnique({
      where: { id },
    });
    if (!existing) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const updated = await prisma.internshipApplication.update({
      where: { id },
      data: {
        stage,
        appliedDate:
          stage !== 'saved' && !existing.appliedDate ? today : existing.appliedDate,
      },
      include: applicationInclude,
    });

    const activity = await prisma.activityEvent.create({
      data: {
        applicationId: updated.id,
        company: updated.company,
        message: `Moved ${updated.role} to ${stage}`,
      },
    });

    if (req.user?.userId && ['assessment', 'interview', 'offer'].includes(stage)) {
      await pushNotification(prisma, req.user.userId, {
        title: `${updated.company} → ${stage}`,
        body: `${updated.role} moved to ${stage}.`,
        type: 'stage',
        appId: updated.id,
      });
    }

    res.json({ application: updated, activity });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.delete('/api/applications/:id', async (req: Request, res: Response) => {
  try {
    await prisma.internshipApplication.delete({
      where: { id: String(req.params.id) },
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post('/api/applications/bulk-delete', async (req: Request, res: Response) => {
  try {
    const { ids } = req.body as { ids: string[] };
    await prisma.internshipApplication.deleteMany({
      where: { id: { in: ids || [] } },
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post('/api/resumes', async (req: Request, res: Response) => {
  try {
    const r = req.body;
    const created = await prisma.resumeVersion.create({
      data: {
        name: r.name,
        targetFocus: r.targetFocus || 'General SWE',
        updatedAt: r.updatedAt || new Date().toISOString().split('T')[0],
        highlights: r.highlights || '',
        fileName: r.fileName || 'Resume.pdf',
      },
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.delete('/api/resumes/:id', async (req: Request, res: Response) => {
  try {
    await prisma.resumeVersion.delete({ where: { id: String(req.params.id) } });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post('/api/templates', async (req: Request, res: Response) => {
  try {
    const t = req.body;
    const created = await prisma.outreachTemplate.create({
      data: {
        title: t.title,
        category: t.category || 'Cold Outreach',
        subject: t.subject || '',
        body: t.body || '',
      },
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post('/api/workspace/reset-demo', async (_req: Request, res: Response) => {
  try {
    await seedDatabase(prisma, true);
    const state = await fetchFullState();
    res.json(state);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/workspace/clear', async (_req: Request, res: Response) => {
  try {
    await prisma.$transaction([
      prisma.activityEvent.deleteMany(),
      prisma.internshipApplication.deleteMany(),
    ]);
    const state = await fetchFullState();
    res.json(state);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/workspace/import', async (req: Request, res: Response) => {
  try {
    const payload = req.body;
    await prisma.$transaction(async (tx) => {
      await tx.activityEvent.deleteMany();
      await tx.internshipApplication.deleteMany();
      await tx.outreachTemplate.deleteMany();
      await tx.resumeVersion.deleteMany();

      if (Array.isArray(payload.resumes)) {
        for (const r of payload.resumes) {
          await tx.resumeVersion.create({
            data: {
              id: r.id,
              name: r.name,
              targetFocus: r.targetFocus || 'General SWE',
              updatedAt: r.updatedAt || new Date().toISOString().split('T')[0],
              highlights: r.highlights || '',
              fileName: r.fileName || 'Resume.pdf',
            },
          });
        }
      }

      if (Array.isArray(payload.templates)) {
        for (const t of payload.templates) {
          await tx.outreachTemplate.create({
            data: {
              id: t.id,
              title: t.title,
              category: t.category || 'Cold Outreach',
              subject: t.subject || '',
              body: t.body || '',
            },
          });
        }
      }

      if (Array.isArray(payload.applications)) {
        for (const a of payload.applications) {
          await tx.internshipApplication.create({
            data: {
              id: a.id,
              company: a.company,
              companyColor: a.companyColor || '#2563eb',
              role: a.role,
              stage: a.stage || 'saved',
              season: a.season || 'Summer 2027',
              location: a.location || 'Remote',
              workMode: a.workMode || 'Hybrid',
              compensation: a.compensation || '',
              priority: a.priority || 'Medium',
              jobUrl: a.jobUrl || null,
              source: a.source || 'Company Site',
              resumeVersionId: a.resumeVersionId || null,
              appliedDate: a.appliedDate || null,
              deadline: a.deadline || null,
              nextAction: a.nextAction || null,
              nextActionDate: a.nextActionDate || null,
              tags: Array.isArray(a.tags) ? a.tags : [],
              notes: a.notes || '',
              rounds: {
                create: Array.isArray(a.rounds)
                  ? a.rounds.map((r: any) => ({
                      title: r.title,
                      date: r.date,
                      status: r.status || 'scheduled',
                      interviewer: r.interviewer || null,
                      notes: r.notes || null,
                    }))
                  : [],
              },
              checklist: {
                create: Array.isArray(a.checklist)
                  ? a.checklist.map((c: any) => ({
                      label: c.label,
                      done: Boolean(c.done),
                    }))
                  : [],
              },
              contacts: {
                create: Array.isArray(a.contacts)
                  ? a.contacts.map((ct: any) => ({
                      name: ct.name,
                      role: ct.role || 'Recruiter',
                      email: ct.email || null,
                      linkedin: ct.linkedin || null,
                      lastContacted: ct.lastContacted || null,
                    }))
                  : [],
              },
            },
          });
        }
      }
    });

    const state = await fetchFullState();
    res.json(state);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default app;
