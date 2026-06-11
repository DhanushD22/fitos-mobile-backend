import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';

// ─── Add Client ───────────────────────────────────────────────────────────────

interface AddClientInput {
  trainerId: string; name: string; email: string; password: string;
  phone?: string; gender?: string; dateOfBirth?: string;
  height?: number; fitnessGoal?: string; notes?: string;
}

export const addClient = async (input: AddClientInput) => {
  const email = input.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error('Email already registered');
  const passwordHash = await bcrypt.hash(input.password, 12);
  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.create({ data: { email, passwordHash, role: 'CLIENT' } });
    const client = await tx.client.create({
      data: {
        userId: user.id, trainerId: input.trainerId, name: input.name,
        phone: input.phone, gender: input.gender,
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined,
        height: input.height, fitnessGoal: input.fitnessGoal, notes: input.notes,
      },
    });
    return { user, client };
  });
  return {
    id: result.client.id, name: result.client.name, email: result.user.email,
    phone: result.client.phone, gender: result.client.gender,
    height: result.client.height, fitnessGoal: result.client.fitnessGoal,
    joiningDate: result.client.joiningDate, isActive: result.client.isActive,
  };
};

// ─── List Clients ─────────────────────────────────────────────────────────────
// status: 'active' (default) | 'archived' | 'all'

export const listClients = async (trainerId: string, status: string = 'active') => {
  const where =
    status === 'archived' ? { trainerId, isActive: false }
  : status === 'all'      ? { trainerId }
  :                         { trainerId, isActive: true };

  const clients = await prisma.client.findMany({
    where,
    select: {
      id: true, name: true, phone: true, avatarUrl: true,
      gender: true, height: true, fitnessGoal: true,
      joiningDate: true, isActive: true,
      user: { select: { email: true } },
      progressLogs: { orderBy: { loggedAt: 'desc' }, take: 1, select: { weightKg: true, loggedAt: true } },
      workoutAssignments: { where: { isActive: true }, take: 1, select: { template: { select: { id: true, name: true } } } },
      dietAssignments:    { where: { isActive: true }, take: 1, select: { dietPlan:  { select: { id: true, name: true } } } },
    },
    orderBy: { joiningDate: 'desc' },
  });
  return (clients as any[]).map((c) => ({
    id: c.id, name: c.name, email: c.user.email, phone: c.phone,
    avatarUrl: c.avatarUrl, gender: c.gender, height: c.height,
    fitnessGoal: c.fitnessGoal, joiningDate: c.joiningDate,
    isActive: c.isActive,
    currentWeight: c.progressLogs[0]?.weightKg ?? null,
    activeWorkoutPlan: c.workoutAssignments[0]?.template ?? null,
    activeDietPlan:    c.dietAssignments[0]?.dietPlan ?? null,
  }));
};

// ─── Get Single Client ────────────────────────────────────────────────────────

export const getClient = async (clientId: string, trainerId: string) => {
  const client = await prisma.client.findFirst({
    where: { id: clientId, trainerId },
    include: {
      user: { select: { email: true } },
      progressLogs: {
        orderBy: { loggedAt: 'desc' }, take: 20,
        select: {
          id: true, loggedAt: true, weightKg: true, bodyFatPercent: true,
          waistCm: true, chestCm: true, hipsCm: true, armCm: true,
          thighCm: true, notes: true,
        },
      },
      workoutAssignments: {
        where: { isActive: true },
        include: { template: { select: { id: true, name: true } } },
      },
      dietAssignments: {
        where: { isActive: true },
        include: { dietPlan: { select: { id: true, name: true } } },
      },
      _count: { select: { workoutLogs: true, mealSubmissions: true, progressPhotos: true } },
    },
  });
  if (!client) throw new Error('Client not found');
  return client;
};

// ─── Update Client ────────────────────────────────────────────────────────────

interface UpdateClientInput {
  name?: string; phone?: string; gender?: string; dateOfBirth?: string;
  height?: number; fitnessGoal?: string; notes?: string; isActive?: boolean;
}

export const updateClient = async (clientId: string, trainerId: string, input: UpdateClientInput) => {
  const existing = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!existing) throw new Error('Client not found');
  return prisma.client.update({
    where: { id: clientId },
    data: {
      name: input.name, phone: input.phone,
      gender: input.gender as never,
      dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined,
      height: input.height, fitnessGoal: input.fitnessGoal as never,
      notes: input.notes, isActive: input.isActive,
    },
  });
};

// ─── Archive Client (soft delete) ────────────────────────────────────────────

export const removeClient = async (clientId: string, trainerId: string) => {
  const existing = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!existing) throw new Error('Client not found');
  await prisma.client.update({ where: { id: clientId }, data: { isActive: false } });
};

// ─── Progress Logs ────────────────────────────────────────────────────────────

interface ProgressLogInput {
  weightKg?: number; bodyFatPercent?: number; waistCm?: number;
  chestCm?: number; hipsCm?: number; armCm?: number;
  thighCm?: number; notes?: string; loggedAt?: string;
}

export const addProgressLog = async (clientId: string, trainerId: string, data: ProgressLogInput) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');
  return prisma.progressLog.create({
    data: {
      clientId,
      weightKg: data.weightKg, bodyFatPercent: data.bodyFatPercent,
      waistCm: data.waistCm, chestCm: data.chestCm, hipsCm: data.hipsCm,
      armCm: data.armCm, thighCm: data.thighCm, notes: data.notes,
      loggedAt: data.loggedAt ? new Date(data.loggedAt) : new Date(),
    },
  });
};

export const updateProgressLog = async (logId: string, trainerId: string, data: ProgressLogInput) => {
  const log = await prisma.progressLog.findFirst({
    where: { id: logId },
    include: { client: true },
  });
  if (!log || log.client.trainerId !== trainerId) throw new Error('Progress log not found');
  return prisma.progressLog.update({
    where: { id: logId },
    data: {
      weightKg: data.weightKg, bodyFatPercent: data.bodyFatPercent,
      waistCm: data.waistCm, chestCm: data.chestCm, hipsCm: data.hipsCm,
      armCm: data.armCm, thighCm: data.thighCm, notes: data.notes,
      loggedAt: data.loggedAt ? new Date(data.loggedAt) : undefined,
    },
  });
};

export const deleteProgressLog = async (logId: string, trainerId: string) => {
  const log = await prisma.progressLog.findFirst({
    where: { id: logId }, include: { client: true },
  });
  if (!log || log.client.trainerId !== trainerId) throw new Error('Progress log not found');
  await prisma.progressLog.delete({ where: { id: logId } });
};

export const getProgressLogs = async (clientId: string, trainerId: string, limit = 52) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');
  return prisma.progressLog.findMany({
    where: { clientId },
    orderBy: { loggedAt: 'desc' },
    take: limit,
  });
};

// ─── Client: add their own progress log ──────────────────────────────────────

export const addMyProgressLog = async (clientId: string, data: ProgressLogInput) => {
  return prisma.progressLog.create({
    data: {
      clientId,
      weightKg: data.weightKg, bodyFatPercent: data.bodyFatPercent,
      waistCm: data.waistCm, chestCm: data.chestCm, hipsCm: data.hipsCm,
      armCm: data.armCm, thighCm: data.thighCm, notes: data.notes,
      loggedAt: data.loggedAt ? new Date(data.loggedAt) : new Date(),
    },
  });
};

export const getMyProgressLogs = async (clientId: string, limit = 52) => {
  return prisma.progressLog.findMany({
    where: { clientId },
    orderBy: { loggedAt: 'desc' },
    take: limit,
  });
};
