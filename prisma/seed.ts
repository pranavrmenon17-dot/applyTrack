import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { SEED_STATE } from '../src/data/seedData.js';

export async function seedDatabase(prisma: PrismaClient, forceReset = false): Promise<void> {
  let skipApps = false;
  if (forceReset) {
    await prisma.activityEvent.deleteMany();
    await prisma.interviewRound.deleteMany();
    await prisma.checklistItem.deleteMany();
    await prisma.contactPerson.deleteMany();
    await prisma.internshipApplication.deleteMany();
    await prisma.outreachTemplate.deleteMany();
    await prisma.resumeVersion.deleteMany();
  } else {
    const existingCount = await prisma.internshipApplication.count();
    if (existingCount > 0) {
      skipApps = true;
    }
  }

  if (!skipApps) {

  for (const res of SEED_STATE.resumes) {
    await prisma.resumeVersion.upsert({
      where: { id: res.id },
      update: res,
      create: res,
    });
  }

  for (const tpl of SEED_STATE.templates) {
    await prisma.outreachTemplate.upsert({
      where: { id: tpl.id },
      update: tpl,
      create: tpl,
    });
  }

  for (const app of SEED_STATE.applications) {
    await prisma.internshipApplication.create({
      data: {
        id: app.id,
        company: app.company,
        companyColor: app.companyColor,
        role: app.role,
        stage: app.stage,
        season: app.season,
        location: app.location,
        workMode: app.workMode,
        compensation: app.compensation,
        priority: app.priority,
        jobUrl: app.jobUrl ?? null,
        source: app.source,
        resumeVersionId: app.resumeVersionId ?? null,
        appliedDate: app.appliedDate ?? null,
        deadline: app.deadline ?? null,
        nextAction: app.nextAction ?? null,
        nextActionDate: app.nextActionDate ?? null,
        tags: app.tags,
        notes: app.notes,
        createdAt: new Date(app.createdAt),
        updatedAt: new Date(app.updatedAt),
        rounds: {
          create: app.rounds.map((r) => ({
            title: r.title,
            date: r.date,
            status: r.status,
            interviewer: r.interviewer ?? null,
            notes: r.notes ?? null,
          })),
        },
        checklist: {
          create: app.checklist.map((c) => ({
            label: c.label,
            done: c.done,
          })),
        },
        contacts: {
          create: app.contacts.map((ct) => ({
            name: ct.name,
            role: ct.role,
            email: ct.email ?? null,
            linkedin: ct.linkedin ?? null,
            lastContacted: ct.lastContacted ?? null,
          })),
        },
      },
    });
  }

  for (const act of SEED_STATE.activities) {
      await prisma.activityEvent.create({
        data: {
          id: act.id,
          applicationId: act.applicationId,
          company: act.company,
          message: act.message,
          timestamp: new Date(act.timestamp),
        },
      });
    }
  }

  // Ensure default demo user & starter notifications exist
  const demoEmail = 'pranav@applytrack.dev';
  let demoUser = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash('demo1234', 10);
    demoUser = await prisma.user.create({
      data: {
        email: demoEmail,
        name: 'Pranav',
        passwordHash,
      },
    });
  }

  const notifCount = await prisma.notification.count({
    where: { userId: demoUser.id },
  });
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: demoUser.id,
          title: 'Stripe Technical Phone Screen',
          body: 'Scheduled for Dec 3 at 2:00 PM with Maya Lin.',
          type: 'interview',
          appId: 'app-stripe',
        },
        {
          userId: demoUser.id,
          title: 'Figma CodeSignal OA Due Soon',
          body: 'Submit your General Coding Assessment before Dec 5.',
          type: 'deadline',
          appId: 'app-figma',
        },
        {
          userId: demoUser.id,
          title: 'Vercel Offer Decision Deadline',
          body: 'Review offer details and respond before Dec 18.',
          type: 'stage',
          appId: 'app-vercel',
        },
      ],
    });
  }
}

// Allow running directly via `npx tsx prisma/seed.ts`
const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('seed.ts');

if (isDirectRun) {
  const prisma = new PrismaClient();
  const forceReset = process.argv.includes('--reset');
  seedDatabase(prisma, forceReset)
    .then(() => {
      console.log('ApplyTrack PostgreSQL database seeded.');
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
