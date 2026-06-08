import { prisma } from '../config/prisma';

// ─────────────────────────────────────────────────────────────────────────────
// WORKOUT TEMPLATES  (Trainer side)
// ─────────────────────────────────────────────────────────────────────────────

// ─── Create template ──────────────────────────────────────────────────────────

interface CreateTemplateInput {
  trainerId:   string;
  name:        string;
  description?: string;
}

export const createTemplate = async (input: CreateTemplateInput) => {
  return prisma.workoutTemplate.create({
    data: {
      trainerId:   input.trainerId,
      name:        input.name,
      description: input.description,
    },
    include: { days: { include: { exercises: { include: { exercise: true } } } } },
  });
};

// ─── List trainer's templates ─────────────────────────────────────────────────

export const listTemplates = async (trainerId: string) => {
  return prisma.workoutTemplate.findMany({
    where:   { trainerId, isArchived: false },
    select: {
      id: true, name: true, description: true, createdAt: true,
      _count: { select: { days: true, assignments: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// ─── Get single template (full detail) ───────────────────────────────────────

export const getTemplate = async (templateId: string, trainerId: string) => {
  const template = await prisma.workoutTemplate.findFirst({
    where: { id: templateId, trainerId, isArchived: false },
    include: {
      days: {
        orderBy:  { sortOrder: 'asc' },
        include: {
          exercises: {
            orderBy: { sortOrder: 'asc' },
            include: { exercise: { select: { id: true, name: true, category: true, videoUrl: true } } },
          },
        },
      },
    },
  });
  if (!template) throw new Error('Template not found');
  return template;
};

// ─── Update template name/description ────────────────────────────────────────

export const updateTemplate = async (
  templateId: string,
  trainerId:  string,
  data: { name?: string; description?: string }
) => {
  const existing = await prisma.workoutTemplate.findFirst({ where: { id: templateId, trainerId } });
  if (!existing) throw new Error('Template not found');

  return prisma.workoutTemplate.update({
    where: { id: templateId },
    data,
  });
};

// ─── Archive template (soft delete) ──────────────────────────────────────────

export const archiveTemplate = async (templateId: string, trainerId: string) => {
  const existing = await prisma.workoutTemplate.findFirst({ where: { id: templateId, trainerId } });
  if (!existing) throw new Error('Template not found');

  await prisma.workoutTemplate.update({
    where: { id: templateId },
    data:  { isArchived: true },
  });
};

// ─── Duplicate template ───────────────────────────────────────────────────────
// Trainer taps "duplicate" → full deep copy with all days + exercises

export const duplicateTemplate = async (templateId: string, trainerId: string) => {
  const source = await prisma.workoutTemplate.findFirst({
    where:   { id: templateId, trainerId },
    include: {
      days: {
        include: { exercises: true },
      },
    },
  });
  if (!source) throw new Error('Template not found');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return prisma.$transaction(async (tx: any) => {
    const newTemplate = await tx.workoutTemplate.create({
      data: {
        trainerId:   trainerId,
        name:        `${source.name} (Copy)`,
        description: source.description,
      },
    });

    for (const day of (source as any).days) {
      const newDay = await tx.workoutTemplateDay.create({
        data: {
          templateId: newTemplate.id,
          weekDay:    day.weekDay,
          label:      day.label,
          sortOrder:  day.sortOrder,
        },
      });

      for (const ex of day.exercises) {
        await tx.templateExercise.create({
          data: {
            dayId:       newDay.id,
            exerciseId:  ex.exerciseId,
            sets:        ex.sets,
            reps:        ex.reps,
            weightKg:    ex.weightKg,
            restSeconds: ex.restSeconds,
            notes:       ex.notes,
            sortOrder:   ex.sortOrder,
          },
        });
      }
    }

    return tx.workoutTemplate.findUnique({
      where:   { id: newTemplate.id },
      include: { days: { include: { exercises: { include: { exercise: true } } } } },
    });
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// TEMPLATE DAYS
// ─────────────────────────────────────────────────────────────────────────────

interface AddDayInput {
  templateId: string;
  trainerId:  string;
  weekDay:    string;
  label?:     string;
  sortOrder?: number;
}

export const addDay = async (input: AddDayInput) => {
  // Verify ownership
  const template = await prisma.workoutTemplate.findFirst({
    where: { id: input.templateId, trainerId: input.trainerId },
  });
  if (!template) throw new Error('Template not found');

  return prisma.workoutTemplateDay.create({
    data: {
      templateId: input.templateId,
      weekDay:    input.weekDay as never,
      label:      input.label,
      sortOrder:  input.sortOrder ?? 0,
    },
    include: { exercises: { include: { exercise: true } } },
  });
};

export const updateDay = async (
  dayId:     string,
  trainerId: string,
  data: { label?: string; weekDay?: string; sortOrder?: number }
) => {
  const day = await prisma.workoutTemplateDay.findFirst({
    where:   { id: dayId },
    include: { template: true },
  });
  if (!day || day.template.trainerId !== trainerId) throw new Error('Day not found');

  return prisma.workoutTemplateDay.update({
    where: { id: dayId },
    data:  { label: data.label, weekDay: data.weekDay as never, sortOrder: data.sortOrder },
  });
};

export const deleteDay = async (dayId: string, trainerId: string) => {
  const day = await prisma.workoutTemplateDay.findFirst({
    where:   { id: dayId },
    include: { template: true },
  });
  if (!day || day.template.trainerId !== trainerId) throw new Error('Day not found');

  await prisma.workoutTemplateDay.delete({ where: { id: dayId } });
};

// ─────────────────────────────────────────────────────────────────────────────
// TEMPLATE EXERCISES
// ─────────────────────────────────────────────────────────────────────────────

interface AddExerciseInput {
  dayId:       string;
  trainerId:   string;
  exerciseId:  string;
  sets:        number;
  reps:        number;
  weightKg?:   number;
  restSeconds?: number;
  notes?:      string;
  sortOrder?:  number;
}

export const addExerciseToDay = async (input: AddExerciseInput) => {
  // Verify ownership via chain: exercise → day → template → trainer
  const day = await prisma.workoutTemplateDay.findFirst({
    where:   { id: input.dayId },
    include: { template: true },
  });
  if (!day || day.template.trainerId !== input.trainerId) throw new Error('Day not found');

  // Verify exercise exists and is accessible to this trainer
  const exercise = await prisma.exercise.findFirst({
    where: {
      id: input.exerciseId,
      OR: [{ isGlobal: true }, { trainerId: input.trainerId }],
    },
  });
  if (!exercise) throw new Error('Exercise not found');

  return prisma.templateExercise.create({
    data: {
      dayId:       input.dayId,
      exerciseId:  input.exerciseId,
      sets:        input.sets,
      reps:        input.reps,
      weightKg:    input.weightKg,
      restSeconds: input.restSeconds,
      notes:       input.notes,
      sortOrder:   input.sortOrder ?? 0,
    },
    include: { exercise: { select: { id: true, name: true, category: true, videoUrl: true } } },
  });
};

interface UpdateExerciseInput {
  sets?:       number;
  reps?:       number;
  weightKg?:   number;
  restSeconds?: number;
  notes?:      string;
  sortOrder?:  number;
}

export const updateExerciseInDay = async (
  templateExerciseId: string,
  trainerId:          string,
  data:               UpdateExerciseInput
) => {
  const te = await prisma.templateExercise.findFirst({
    where:   { id: templateExerciseId },
    include: { day: { include: { template: true } } },
  });
  if (!te || te.day.template.trainerId !== trainerId) throw new Error('Exercise not found');

  return prisma.templateExercise.update({
    where: { id: templateExerciseId },
    data,
    include: { exercise: { select: { id: true, name: true, category: true } } },
  });
};

export const removeExerciseFromDay = async (templateExerciseId: string, trainerId: string) => {
  const te = await prisma.templateExercise.findFirst({
    where:   { id: templateExerciseId },
    include: { day: { include: { template: true } } },
  });
  if (!te || te.day.template.trainerId !== trainerId) throw new Error('Exercise not found');

  await prisma.templateExercise.delete({ where: { id: templateExerciseId } });
};

// ─────────────────────────────────────────────────────────────────────────────
// WORKOUT ASSIGNMENTS
// ─────────────────────────────────────────────────────────────────────────────

interface AssignWorkoutInput {
  clientId:   string;
  templateId: string;
  trainerId:  string;
  startDate?: string;
  endDate?:   string;
}

export const assignWorkout = async (input: AssignWorkoutInput) => {
  // Verify client belongs to this trainer
  const client = await prisma.client.findFirst({
    where: { id: input.clientId, trainerId: input.trainerId },
  });
  if (!client) throw new Error('Client not found');

  // Verify template belongs to this trainer
  const template = await prisma.workoutTemplate.findFirst({
    where: { id: input.templateId, trainerId: input.trainerId },
  });
  if (!template) throw new Error('Template not found');

  // Improvement 2: deactivate any existing active assignment before creating new one
  await prisma.workoutAssignment.updateMany({
    where: { clientId: input.clientId, isActive: true },
    data:  { isActive: false },
  });

  return prisma.workoutAssignment.create({
    data: {
      clientId:   input.clientId,
      templateId: input.templateId,
      startDate:  input.startDate ? new Date(input.startDate) : new Date(),
      endDate:    input.endDate   ? new Date(input.endDate)   : undefined,
      isActive:   true,
    },
    include: {
      template: { select: { id: true, name: true, description: true } },
    },
  });
};

export const listAssignments = async (clientId: string, trainerId: string) => {
  // Verify ownership
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');

  return prisma.workoutAssignment.findMany({
    where:   { clientId },
    include: { template: { select: { id: true, name: true } } },
    orderBy: { startDate: 'desc' },
  });
};

export const deactivateAssignment = async (assignmentId: string, trainerId: string) => {
  const assignment = await prisma.workoutAssignment.findFirst({
    where:   { id: assignmentId },
    include: { client: true },
  });
  if (!assignment || assignment.client.trainerId !== trainerId) {
    throw new Error('Assignment not found');
  }
  await prisma.workoutAssignment.update({
    where: { id: assignmentId },
    data:  { isActive: false },
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// CLIENT SIDE — View today's workout
// ─────────────────────────────────────────────────────────────────────────────

export const getTodaysWorkout = async (clientId: string) => {
  // Find active assignment
  const assignment = await prisma.workoutAssignment.findFirst({
    where:   { clientId, isActive: true },
    include: {
      template: {
        include: {
          days: {
            orderBy: { sortOrder: 'asc' },
            include: {
              exercises: {
                orderBy: { sortOrder: 'asc' },
                include: { exercise: { select: { id: true, name: true, category: true, videoUrl: true } } },
              },
            },
          },
        },
      },
    },
  });

  if (!assignment) return null;

  // Determine today's day of week
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const todayName = days[new Date().getDay()];

  const todayDay = assignment.template.days.find((d: any) => d.weekDay === todayName);

  // Check if today's workout is already logged
  let isLogged = false;
  if (todayDay) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const existingLog = await prisma.workoutLog.findFirst({
      where: {
        clientId,
        templateDayId: todayDay.id,
        date: { gte: todayStart },
      },
    });
    isLogged = !!existingLog;
  }

  return {
    assignment: {
      id:        assignment.id,
      startDate: assignment.startDate,
      endDate:   assignment.endDate,
    },
    plan: {
      id:          assignment.template.id,
      name:        assignment.template.name,
      description: assignment.template.description,
      allDays:     assignment.template.days,
    },
    today: {
      weekDay:  todayName,
      day:      todayDay ?? null,   // null = rest day
      isLogged,
    },
  };
};

// ─── Get full workout plan (client views all days) ────────────────────────────

export const getMyWorkoutPlan = async (clientId: string) => {
  const assignment = await prisma.workoutAssignment.findFirst({
    where:   { clientId, isActive: true },
    include: {
      template: {
        include: {
          days: {
            orderBy: { sortOrder: 'asc' },
            include: {
              exercises: {
                orderBy: { sortOrder: 'asc' },
                include: { exercise: true },
              },
            },
          },
        },
      },
    },
  });

  if (!assignment) throw new Error('No active workout plan assigned');
  return assignment;
};
