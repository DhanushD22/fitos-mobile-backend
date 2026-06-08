import { prisma } from '../config/prisma';

// ─── Start / create a workout log ────────────────────────────────────────────

interface StartWorkoutInput {
  clientId: string; assignmentId?: string; templateDayId?: string;
}

export const startWorkout = async (input: StartWorkoutInput) => {
  if (input.templateDayId) {
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const existing = await prisma.workoutLog.findFirst({
      where: { clientId: input.clientId, templateDayId: input.templateDayId, date: { gte: todayStart } },
      include: { sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] } },
    });
    if (existing) return existing;
  }
  return prisma.workoutLog.create({
    data: { clientId: input.clientId, assignmentId: input.assignmentId, templateDayId: input.templateDayId },
    include: { sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] } },
  });
};

// ─── Trainer starts a workout log on behalf of a client ──────────────────────

export const trainerStartWorkout = async (
  clientId: string, trainerId: string,
  templateDayId?: string, assignmentId?: string
) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');
  return startWorkout({ clientId, templateDayId, assignmentId });
};

// ─── Log a set ────────────────────────────────────────────────────────────────

interface LogSetInput {
  workoutLogId: string; clientId: string;
  templateExerciseId?: string; exerciseName: string;
  setNumber: number; actualReps: number;
  actualWeightKg?: number; targetReps?: number; targetWeightKg?: number;
}

export const logSet = async (input: LogSetInput) => {
  const log = await prisma.workoutLog.findFirst({ where: { id: input.workoutLogId, clientId: input.clientId } });
  if (!log) throw new Error('Workout log not found');
  return prisma.workoutLogSet.create({
    data: {
      workoutLogId: input.workoutLogId,
      templateExerciseId: input.templateExerciseId,
      exerciseName: input.exerciseName,
      setNumber: input.setNumber,
      actualReps: input.actualReps,
      actualWeightKg: input.actualWeightKg,
      targetReps: input.targetReps,
      targetWeightKg: input.targetWeightKg,
    },
  });
};

// ─── Trainer logs a set on behalf of client ───────────────────────────────────

export const trainerLogSet = async (
  trainerId: string,
  input: Omit<LogSetInput, 'clientId'> & { clientId: string }
) => {
  const log = await prisma.workoutLog.findFirst({
    where: { id: input.workoutLogId },
    include: { client: true },
  });
  if (!log || log.client.trainerId !== trainerId) throw new Error('Workout log not found');
  return prisma.workoutLogSet.create({
    data: {
      workoutLogId: input.workoutLogId,
      templateExerciseId: input.templateExerciseId,
      exerciseName: input.exerciseName,
      setNumber: input.setNumber,
      actualReps: input.actualReps,
      actualWeightKg: input.actualWeightKg,
      targetReps: input.targetReps,
      targetWeightKg: input.targetWeightKg,
    },
  });
};

// ─── Update a set ─────────────────────────────────────────────────────────────

export const updateSet = async (
  setId: string, clientId: string,
  data: { actualReps?: number; actualWeightKg?: number; isCompleted?: boolean }
) => {
  const set = await prisma.workoutLogSet.findFirst({ where: { id: setId }, include: { workoutLog: true } });
  if (!set || set.workoutLog.clientId !== clientId) throw new Error('Set not found');
  return prisma.workoutLogSet.update({ where: { id: setId }, data });
};

// ─── Trainer update a set ─────────────────────────────────────────────────────

export const trainerUpdateSet = async (
  setId: string, trainerId: string,
  data: { actualReps?: number; actualWeightKg?: number; isCompleted?: boolean }
) => {
  const set = await prisma.workoutLogSet.findFirst({
    where: { id: setId },
    include: { workoutLog: { include: { client: true } } },
  });
  if (!set || set.workoutLog.client.trainerId !== trainerId) throw new Error('Set not found');
  return prisma.workoutLogSet.update({ where: { id: setId }, data });
};

// ─── Complete workout ─────────────────────────────────────────────────────────

export const completeWorkout = async (
  workoutLogId: string, clientId: string,
  durationMinutes?: number, notes?: string
) => {
  const log = await prisma.workoutLog.findFirst({ where: { id: workoutLogId, clientId } });
  if (!log) throw new Error('Workout log not found');
  return prisma.workoutLog.update({
    where: { id: workoutLogId },
    data: { isCompleted: true, durationMinutes, notes },
    include: { sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] } },
  });
};

export const trainerCompleteWorkout = async (
  workoutLogId: string, trainerId: string,
  durationMinutes?: number, notes?: string
) => {
  const log = await prisma.workoutLog.findFirst({
    where: { id: workoutLogId },
    include: { client: true },
  });
  if (!log || log.client.trainerId !== trainerId) throw new Error('Workout log not found');
  return prisma.workoutLog.update({
    where: { id: workoutLogId },
    data: { isCompleted: true, durationMinutes, notes },
    include: { sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] } },
  });
};

// ─── Get active log for a client today ───────────────────────────────────────

export const getTodayLog = async (clientId: string, templateDayId?: string) => {
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  return prisma.workoutLog.findFirst({
    where: {
      clientId,
      date: { gte: todayStart },
      ...(templateDayId ? { templateDayId } : {}),
    },
    include: { sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] } },
    orderBy: { date: 'desc' },
  });
};

// ─── Get workout history ──────────────────────────────────────────────────────

export const getWorkoutHistory = async (clientId: string, limit = 20, offset = 0) => {
  const [logs, total] = await Promise.all([
    prisma.workoutLog.findMany({
      where: { clientId },
      include: {
        sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] },
        templateDay: { select: { weekDay: true, label: true } },
      },
      orderBy: { date: 'desc' }, take: limit, skip: offset,
    }),
    prisma.workoutLog.count({ where: { clientId } }),
  ]);
  return { logs, total, limit, offset };
};

export const getClientWorkoutHistory = async (clientId: string, trainerId: string, limit = 20) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');
  return prisma.workoutLog.findMany({
    where: { clientId },
    include: {
      sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] },
      templateDay: { select: { weekDay: true, label: true } },
    },
    orderBy: { date: 'desc' }, take: limit,
  });
};

// ─── Strength progression ─────────────────────────────────────────────────────

export const getStrengthProgression = async (clientId: string, trainerId: string, exerciseName: string) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');
  const sets = await prisma.workoutLogSet.findMany({
    where: {
      exerciseName: { contains: exerciseName, mode: 'insensitive' },
      workoutLog: { clientId },
      actualWeightKg: { not: null },
    },
    select: { actualWeightKg: true, actualReps: true, workoutLog: { select: { date: true } } },
    orderBy: { workoutLog: { date: 'asc' } },
  });
  const byDate: Record<string, { date: string; maxWeight: number; reps: number }> = {};
  for (const set of sets) {
    const dateKey = (set as any).workoutLog.date.toISOString().split('T')[0];
    const weight  = (set as any).actualWeightKg ?? 0;
    if (!byDate[dateKey] || weight > byDate[dateKey].maxWeight) {
      byDate[dateKey] = { date: dateKey, maxWeight: weight, reps: (set as any).actualReps };
    }
  }
  return Object.values(byDate);
};

// ─── Get single workout log (for trainer live session view) ───────────────────

export const getWorkoutLog = async (logId: string, trainerId: string) => {
  const log = await prisma.workoutLog.findFirst({
    where: { id: logId },
    include: {
      client: true,
      sets: { orderBy: [{ exerciseName: 'asc' }, { setNumber: 'asc' }] },
      templateDay: { select: { weekDay: true, label: true } },
    },
  });
  if (!log || log.client.trainerId !== trainerId) throw new Error('Log not found');
  return log;
};
