import { prisma } from '../config/prisma';

// ─── CLIENT: Submit meal ──────────────────────────────────────────────────────

interface SubmitMealInput {
  clientId:   string;
  mealType:   string;
  photoUrl:   string;   // Cloudinary URL — upload handled before calling this
  dietMealId?: string;
  clientNote?: string;
  mealTime?:  string;   // ISO string
}

export const submitMeal = async (input: SubmitMealInput) => {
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
      client: { select: { id: true, name: true, avatarUrl: true } },
    },
    orderBy: { submittedAt: 'asc' },
    take:    50,
  });
};

// ─── TRAINER: Get client submissions ─────────────────────────────────────────

export const getClientSubmissions = async (
  clientId:  string,
  trainerId: string,
  limit = 30
) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');

  return prisma.mealSubmission.findMany({
    where:   { clientId },
    orderBy: { submittedAt: 'desc' },
    take:    limit,
  });
};

// ─── TRAINER: Review a submission ────────────────────────────────────────────

export const reviewSubmission = async (
  submissionId: string,
  trainerId:    string,
  status:       'APPROVED' | 'REJECTED',
  trainerNote?: string
) => {
  // Verify this submission belongs to one of this trainer's clients
  const submission = await prisma.mealSubmission.findFirst({
    where:   { id: submissionId },
    include: { client: true },
  });
  if (!submission || submission.client.trainerId !== trainerId) {
    throw new Error('Submission not found');
  }

  return prisma.mealSubmission.update({
    where: { id: submissionId },
    data: {
      status:      status,
      trainerNote: trainerNote,
      reviewedAt:  new Date(),
    },
  });
};
