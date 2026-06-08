import { prisma } from '../config/prisma';

// ─── Search exercises ─────────────────────────────────────────────────────────
// Returns global exercises + trainer's custom exercises
// Flutter uses this for the "pick an exercise" dropdown when building a plan

export const searchExercises = async (trainerId: string, query?: string, category?: string) => {
  return prisma.exercise.findMany({
    where: {
      isArchived: false,
      // Global exercises OR this trainer's custom exercises
      OR: [{ isGlobal: true }, { trainerId }],
      // Optional filters
      ...(query    && { name:     { contains: query,    mode: 'insensitive' } }),
      ...(category && { category: { contains: category, mode: 'insensitive' } }),
    },
    select: { id: true, name: true, category: true, description: true, videoUrl: true, isGlobal: true },
    orderBy: [{ isGlobal: 'desc' }, { name: 'asc' }], // global first, then custom
  });
};

// ─── Create custom exercise ───────────────────────────────────────────────────

interface CreateExerciseInput {
  trainerId:    string;
  name:         string;
  category?:    string;
  description?: string;
  videoUrl?:    string;
}

export const createExercise = async (input: CreateExerciseInput) => {
  return prisma.exercise.create({
    data: {
      trainerId:   input.trainerId,
      name:        input.name,
      category:    input.category,
      description: input.description,
      videoUrl:    input.videoUrl,
      isGlobal:    false,
    },
  });
};

// ─── List categories ──────────────────────────────────────────────────────────

export const listCategories = async () => {
  const results = await prisma.exercise.findMany({
    where:    { isArchived: false, isGlobal: true, category: { not: null } },
    select:   { category: true },
    distinct: ['category'],
    orderBy:  { category: 'asc' },
  });
  return results.map((r: any) => r.category).filter(Boolean);
};
