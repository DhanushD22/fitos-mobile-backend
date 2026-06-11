import { prisma } from '../config/prisma';

// ─── CLIENT: Submit meal ──────────────────────────────────────────────────────

interface SubmitMealInput {
  clientId:    string;
  mealType:    string;
  photoUrl:    string;
  dietMealId?: string;
  clientNote?: string;
  mealTime?:   string;
}

export const submitMeal = async (input: SubmitMealInput) => {
  // Block duplicate meal type for today (except SNACK — multiple snacks allowed)
  if (input.mealType !== 'SNACK') {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const existing = await prisma.mealSubmission.findFirst({
      where: {
        clientId:    input.clientId,
        mealType:    input.mealType as never,
        submittedAt: { gte: todayStart },
      },
    });

    if (existing) {
      throw new Error(
        `You already submitted ${_formatMealType(input.mealType)} today. Each meal can only be uploaded once per day.`
      );
    }
  }

  return prisma.mealSubmission.create({
    data: {
      clientId:   input.clientId,
      mealType:   input.mealType as never,
      photoUrl:   input.photoUrl,
      dietMealId: input.dietMealId,
      clientNote: input.clientNote,
      mealTime:   input.mealTime ? new Date(input.mealTime) : new Date(),
      status:     'PENDING',
    },
  });
};

// ─── CLIENT: Get today's submissions ─────────────────────────────────────────

export const getTodaySubmissions = async (clientId: string) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  return prisma.mealSubmission.findMany({
    where: {
      clientId,
      submittedAt: { gte: todayStart },
    },
    orderBy: { submittedAt: 'asc' },
  });
};

// ─── CLIENT: Get submission history ──────────────────────────────────────────

export const getMySubmissions = async (clientId: string, limit = 30) => {
  return prisma.mealSubmission.findMany({
    where:   { clientId },
    orderBy: { submittedAt: 'desc' },
    take:    limit,
  });
};

// ─── TRAINER: Get all pending reviews ────────────────────────────────────────

export const getPendingReviews = async (trainerId: string) => {
  return prisma.mealSubmission.findMany({
    where: {
      status: 'PENDING',
      client: { trainerId },
    },
    include: {
      client: { select: { id: true, name: true } },
    },
    orderBy: { submittedAt: 'desc' },
  });
};

// ─── TRAINER: Get client's submission history ─────────────────────────────────

export const getClientSubmissions = async (
  clientId: string,
  trainerId: string,
  limit = 50
) => {
  // Verify client belongs to trainer
  const client = await prisma.client.findFirst({
    where: { id: clientId, trainerId },
  });
  if (!client) throw new Error('Client not found');

  return prisma.mealSubmission.findMany({
    where:   { clientId },
    orderBy: { submittedAt: 'desc' },
    take:    limit,
    include: {
      dietMeal: { select: { mealType: true, label: true } },
    },
  });
};

// ─── TRAINER: Review submission ───────────────────────────────────────────────

export const reviewSubmission = async (
  submissionId: string,
  trainerId:    string,
  status:       string,
  trainerNote?: string
) => {
  // Verify the submission belongs to this trainer's client
  const sub = await prisma.mealSubmission.findFirst({
    where: {
      id:     submissionId,
      client: { trainerId },
    },
  });
  if (!sub) throw new Error('Submission not found');

  return prisma.mealSubmission.update({
    where: { id: submissionId },
    data: {
      status:      status as never,
      trainerNote: trainerNote,
      reviewedAt:  new Date(),
    },
  });
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function _formatMealType(type: string): string {
  const map: Record<string, string> = {
    BREAKFAST:    'Breakfast',
    LUNCH:        'Lunch',
    DINNER:       'Dinner',
    SNACK:        'Snack',
    PRE_WORKOUT:  'Pre-Workout',
    POST_WORKOUT: 'Post-Workout',
  };
  return map[type] ?? type;
}
