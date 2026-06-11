import { prisma } from '../config/prisma';

export const getTrainerDashboard = async (trainerId: string) => {
  const now        = new Date();
  const weekAgo    = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

  const [
    totalClients, activeClients,
    recentWorkoutLogs, totalWorkoutLogs,
    pendingMeals, recentMeals,
    recentProgress, recentClients,
    recentMealFeed, recentWorkoutFeed,
  ] = await Promise.all([
    prisma.client.count({ where: { trainerId } }),
    prisma.client.count({ where: { trainerId, isActive: true } }),
    prisma.workoutLog.count({
      where: { client: { trainerId }, date: { gte: weekAgo }, isCompleted: true },
    }),
    prisma.workoutLog.count({
      where: { client: { trainerId }, date: { gte: weekAgo } },
    }),
    prisma.mealSubmission.count({
      where: { client: { trainerId }, status: 'PENDING' },
    }),
    prisma.mealSubmission.count({
      where: { client: { trainerId }, submittedAt: { gte: weekAgo } },
    }),
    prisma.progressLog.findMany({
      where: { client: { trainerId } },
      orderBy: { loggedAt: 'desc' },
      take: 10,
      select: {
        loggedAt: true,
        weightKg: true,
        client: { select: { id: true, name: true } },
      },
    }),
    prisma.client.findMany({
      where: { trainerId, isActive: true },
      orderBy: { joiningDate: 'desc' },
      take: 5,
      select: {
        id: true, name: true, avatarUrl: true,
        joiningDate: true, fitnessGoal: true,
        workoutAssignments: {
          where: { isActive: true }, take: 1,
          select: { template: { select: { name: true } } },
        },
        dietAssignments: {
          where: { isActive: true }, take: 1,
          select: { dietPlan: { select: { name: true } } },
        },
      },
    }),
    // All meal submissions this week — including PENDING ones first
    prisma.mealSubmission.findMany({
      where: { client: { trainerId }, submittedAt: { gte: weekAgo } },
      orderBy: { submittedAt: 'desc' },
      take: 20,
      select: {
        id: true,
        submittedAt: true,
        mealType: true,
        status: true,
        client: { select: { id: true, name: true } },
      },
    }),
    // Completed workout logs this week
    prisma.workoutLog.findMany({
      where: {
        client: { trainerId },
        isCompleted: true,
        date: { gte: weekAgo },
      },
      orderBy: { date: 'desc' },
      take: 10,
      select: {
        id: true,
        date: true,
        client: { select: { id: true, name: true } },
        templateDay: { select: { label: true, weekDay: true } },
      },
    }),
  ]);

  const workoutCompletionPct =
    totalWorkoutLogs > 0
      ? Math.round((recentWorkoutLogs / totalWorkoutLogs) * 100)
      : 0;

  // Build activity feed with consistent type names that Flutter can use
  const activityFeed = [
    ...(recentMealFeed as any[]).map((m) => ({
      type: 'MEAL_SUBMITTED',
      clientId: m.client.id,
      clientName: m.client.name,
      submissionId: m.id,
      status: m.status,
      message: `${m.client.name} uploaded ${_formatMealType(m.mealType)} photo${m.status === 'PENDING' ? ' — pending review' : ''}`,
      time: m.submittedAt,
    })),
    ...(recentProgress as any[]).map((p) => ({
      type: 'PROGRESS_LOGGED',
      clientId: p.client.id,
      clientName: p.client.name,
      message: `${p.client.name} logged progress${p.weightKg ? ` — ${p.weightKg}kg` : ''}`,
      time: p.loggedAt,
    })),
    ...(recentWorkoutFeed as any[]).map((w) => ({
      type: 'WORKOUT_COMPLETED',
      clientId: w.client.id,
      clientName: w.client.name,
      message: `${w.client.name} completed ${w.templateDay?.label ?? w.templateDay?.weekDay ?? 'workout'}`,
      time: w.date,
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 20);

  return {
    stats: {
      totalClients,
      activeClients,
      inactiveClients: totalClients - activeClients,
      workoutCompletionPct,
      pendingMealReviews: pendingMeals,
      mealSubmissionsWeek: recentMeals,
    },
    recentClients: (recentClients as any[]).map((c) => ({
      id: c.id,
      name: c.name,
      avatarUrl: c.avatarUrl,
      joiningDate: c.joiningDate,
      fitnessGoal: c.fitnessGoal,
      activePlan:
        c.workoutAssignments[0]?.template?.name ??
        c.dietAssignments[0]?.dietPlan?.name ??
        null,
    })),
    activityFeed,
  };
};

function _formatMealType(type: string): string {
  const map: Record<string, string> = {
    BREAKFAST:    'breakfast',
    LUNCH:        'lunch',
    DINNER:       'dinner',
    SNACK:        'snack',
    PRE_WORKOUT:  'pre-workout',
    POST_WORKOUT: 'post-workout',
  };
  return map[type] ?? type.toLowerCase();
}
