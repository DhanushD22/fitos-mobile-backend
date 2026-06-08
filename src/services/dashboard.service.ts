import { prisma } from '../config/prisma';

export const getTrainerDashboard = async (trainerId: string) => {
  const now        = new Date();
  const weekAgo    = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);

  const [
    totalClients, activeClients,
    recentWorkoutLogs, totalWorkoutLogs,
    pendingMeals, recentMeals,
    recentProgress, recentClients, recentMealFeed,
  ] = await Promise.all([
    prisma.client.count({ where: { trainerId } }),
    prisma.client.count({ where: { trainerId, isActive: true } }),
    prisma.workoutLog.count({ where: { client: { trainerId }, date: { gte: weekAgo }, isCompleted: true } }),
    prisma.workoutLog.count({ where: { client: { trainerId }, date: { gte: weekAgo } } }),
    prisma.mealSubmission.count({ where: { client: { trainerId }, status: 'PENDING' } }),
    prisma.mealSubmission.count({ where: { client: { trainerId }, submittedAt: { gte: weekAgo } } }),
    prisma.progressLog.findMany({
      where: { client: { trainerId } }, orderBy: { loggedAt: 'desc' }, take: 5,
      select: { loggedAt: true, weightKg: true, client: { select: { id: true, name: true } } },
    }),
    prisma.client.findMany({
      where: { trainerId, isActive: true }, orderBy: { joiningDate: 'desc' }, take: 5,
      select: {
        id: true, name: true, avatarUrl: true, joiningDate: true, fitnessGoal: true,
        workoutAssignments: { where: { isActive: true }, take: 1, select: { template: { select: { name: true } } } },
        dietAssignments:    { where: { isActive: true }, take: 1, select: { dietPlan:  { select: { name: true } } } },
      },
    }),
    prisma.mealSubmission.findMany({
      where: { client: { trainerId }, submittedAt: { gte: weekAgo } },
      orderBy: { submittedAt: 'desc' }, take: 15,
      select: {
        submittedAt: true, mealType: true, status: true,
        client: { select: { id: true, name: true } },
      },
    }),
  ]);

  const workoutCompletionPct = totalWorkoutLogs > 0
    ? Math.round((recentWorkoutLogs / totalWorkoutLogs) * 100) : 0;

  const activityFeed = [
    ...(recentProgress as any[]).map((p) => ({
      type: 'weight_updated' as const,
      clientId: p.client.id, clientName: p.client.name,
      message: `${p.client.name} updated weight${p.weightKg ? ` → ${p.weightKg}kg` : ''}`,
      time: p.loggedAt,
    })),
    ...(recentMealFeed as any[]).map((m) => ({
      type: 'meal_uploaded' as const,
      clientId: m.client.id, clientName: m.client.name,
      message: `${m.client.name} uploaded ${m.mealType.toLowerCase().replace('_', ' ')} photo`,
      time: m.submittedAt,
    })),
  ].sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, 15);

  return {
    stats: {
      totalClients, activeClients,
      inactiveClients: totalClients - activeClients,
      workoutCompletionPct,
      pendingMealReviews: pendingMeals,
      mealSubmissionsWeek: recentMeals,
    },
    recentClients: (recentClients as any[]).map((c) => ({
      id: c.id, name: c.name, avatarUrl: c.avatarUrl,
      joiningDate: c.joiningDate, fitnessGoal: c.fitnessGoal,
      activePlan: c.workoutAssignments[0]?.template?.name
        ?? c.dietAssignments[0]?.dietPlan?.name ?? null,
    })),
    activityFeed,
  };
};
