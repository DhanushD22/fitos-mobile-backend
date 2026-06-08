import { prisma } from '../config/prisma';

// ─── Create diet plan ─────────────────────────────────────────────────────────

interface CreateDietPlanInput {
  trainerId:     string;
  name:          string;
  description?:  string;
  totalCalories?: number;
  meals?:        CreateMealInput[];
}

interface CreateMealInput {
  mealType:  string;
  label?:    string;
  time?:     string;
  calories?: number;
  sortOrder?: number;
  items?:    CreateMealItemInput[];
}

interface CreateMealItemInput {
  name:      string;
  quantity?: string;
  calories?: number;
  protein?:  number;
  carbs?:    number;
  fat?:      number;
  sortOrder?: number;
}

export const createDietPlan = async (input: CreateDietPlanInput) => {
  return prisma.dietPlan.create({
    data: {
      trainerId:     input.trainerId,
      name:          input.name,
      description:   input.description,
      totalCalories: input.totalCalories,
      meals: input.meals ? {
        create: input.meals.map((m, mi) => ({
          mealType:  m.mealType as never,
          label:     m.label,
          time:      m.time,
          calories:  m.calories,
          sortOrder: m.sortOrder ?? mi,
          items: m.items ? {
            create: m.items.map((item, ii) => ({
              name:      item.name,
              quantity:  item.quantity,
              calories:  item.calories,
              protein:   item.protein,
              carbs:     item.carbs,
              fat:       item.fat,
              sortOrder: item.sortOrder ?? ii,
            })),
          } : undefined,
        })),
      } : undefined,
    },
    include: {
      meals: {
        orderBy: { sortOrder: 'asc' },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      },
    },
  });
};

// ─── List trainer's diet plans ────────────────────────────────────────────────

export const listDietPlans = async (trainerId: string) => {
  return prisma.dietPlan.findMany({
    where:   { trainerId, isArchived: false },
    select: {
      id: true, name: true, description: true,
      totalCalories: true, createdAt: true,
      _count: { select: { meals: true, assignments: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// ─── Get single diet plan (full detail) ──────────────────────────────────────

export const getDietPlan = async (dietPlanId: string, trainerId: string) => {
  const plan = await prisma.dietPlan.findFirst({
    where: { id: dietPlanId, trainerId, isArchived: false },
    include: {
      meals: {
        orderBy: { sortOrder: 'asc' },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      },
    },
  });
  if (!plan) throw new Error('Diet plan not found');
  return plan;
};

// ─── Add meal to plan ─────────────────────────────────────────────────────────

export const addMeal = async (
  dietPlanId: string,
  trainerId:  string,
  data: CreateMealInput
) => {
  const plan = await prisma.dietPlan.findFirst({ where: { id: dietPlanId, trainerId } });
  if (!plan) throw new Error('Diet plan not found');

  return prisma.dietMeal.create({
    data: {
      dietPlanId,
      mealType:  data.mealType as never,
      label:     data.label,
      time:      data.time,
      calories:  data.calories,
      sortOrder: data.sortOrder ?? 0,
      items: data.items ? {
        create: data.items.map((item, i) => ({
          name:      item.name,
          quantity:  item.quantity,
          calories:  item.calories,
          protein:   item.protein,
          carbs:     item.carbs,
          fat:       item.fat,
          sortOrder: i,
        })),
      } : undefined,
    },
    include: { items: { orderBy: { sortOrder: 'asc' } } },
  });
};

// ─── Add item to meal ─────────────────────────────────────────────────────────

export const addMealItem = async (
  mealId:    string,
  trainerId: string,
  data:      CreateMealItemInput
) => {
  const meal = await prisma.dietMeal.findFirst({
    where:   { id: mealId },
    include: { dietPlan: true },
  });
  if (!meal || meal.dietPlan.trainerId !== trainerId) throw new Error('Meal not found');

  return prisma.dietMealItem.create({
    data: {
      mealId,
      name:      data.name,
      quantity:  data.quantity,
      calories:  data.calories,
      protein:   data.protein,
      carbs:     data.carbs,
      fat:       data.fat,
      sortOrder: data.sortOrder ?? 0,
    },
  });
};

// ─── Assign diet plan ─────────────────────────────────────────────────────────

export const assignDietPlan = async (
  clientId:   string,
  dietPlanId: string,
  trainerId:  string
) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');

  const plan = await prisma.dietPlan.findFirst({ where: { id: dietPlanId, trainerId } });
  if (!plan) throw new Error('Diet plan not found');

  // Improvement 2: deactivate existing before assigning new
  await prisma.dietAssignment.updateMany({
    where: { clientId, isActive: true },
    data:  { isActive: false },
  });

  return prisma.dietAssignment.create({
    data: { clientId, dietPlanId, isActive: true },
    include: { dietPlan: { select: { id: true, name: true } } },
  });
};

// ─── Get client assignments ───────────────────────────────────────────────────

export const getClientDietAssignments = async (clientId: string, trainerId: string) => {
  const client = await prisma.client.findFirst({ where: { id: clientId, trainerId } });
  if (!client) throw new Error('Client not found');

  return prisma.dietAssignment.findMany({
    where:   { clientId },
    include: {
      dietPlan: {
        include: {
          meals: {
            orderBy: { sortOrder: 'asc' },
            include: { items: { orderBy: { sortOrder: 'asc' } } },
          },
        },
      },
    },
    orderBy: { startDate: 'desc' },
  });
};

// ─── CLIENT: Get my active diet plan ─────────────────────────────────────────

export const getMyDietPlan = async (clientId: string) => {
  const assignment = await prisma.dietAssignment.findFirst({
    where:   { clientId, isActive: true },
    include: {
      dietPlan: {
        include: {
          meals: {
            orderBy: { sortOrder: 'asc' },
            include: { items: { orderBy: { sortOrder: 'asc' } } },
          },
        },
      },
    },
  });
  return assignment ?? null;
};

// ─── Archive diet plan ────────────────────────────────────────────────────────

export const archiveDietPlan = async (dietPlanId: string, trainerId: string) => {
  const plan = await prisma.dietPlan.findFirst({ where: { id: dietPlanId, trainerId } });
  if (!plan) throw new Error('Diet plan not found');
  await prisma.dietPlan.update({ where: { id: dietPlanId }, data: { isArchived: true } });
};
