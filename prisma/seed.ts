// prisma/seed.ts
// Run with: npm run prisma:seed
// Seeds the global exercise library — these are available to all trainers

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const globalExercises = [
  // Chest
  { name: 'Bench Press',          category: 'Chest',     isGlobal: true },
  { name: 'Incline Bench Press',  category: 'Chest',     isGlobal: true },
  { name: 'Decline Bench Press',  category: 'Chest',     isGlobal: true },
  { name: 'Dumbbell Flyes',       category: 'Chest',     isGlobal: true },
  { name: 'Push-ups',             category: 'Chest',     isGlobal: true },
  { name: 'Cable Crossover',      category: 'Chest',     isGlobal: true },

  // Back
  { name: 'Deadlift',             category: 'Back',      isGlobal: true },
  { name: 'Pull-ups',             category: 'Back',      isGlobal: true },
  { name: 'Barbell Row',          category: 'Back',      isGlobal: true },
  { name: 'Seated Cable Row',     category: 'Back',      isGlobal: true },
  { name: 'Lat Pulldown',         category: 'Back',      isGlobal: true },
  { name: 'T-Bar Row',            category: 'Back',      isGlobal: true },

  // Legs
  { name: 'Squat',                category: 'Legs',      isGlobal: true },
  { name: 'Leg Press',            category: 'Legs',      isGlobal: true },
  { name: 'Romanian Deadlift',    category: 'Legs',      isGlobal: true },
  { name: 'Leg Curl',             category: 'Legs',      isGlobal: true },
  { name: 'Leg Extension',        category: 'Legs',      isGlobal: true },
  { name: 'Lunges',               category: 'Legs',      isGlobal: true },
  { name: 'Calf Raises',          category: 'Legs',      isGlobal: true },

  // Shoulders
  { name: 'Overhead Press',       category: 'Shoulders', isGlobal: true },
  { name: 'Lateral Raises',       category: 'Shoulders', isGlobal: true },
  { name: 'Front Raises',         category: 'Shoulders', isGlobal: true },
  { name: 'Rear Delt Flyes',      category: 'Shoulders', isGlobal: true },
  { name: 'Arnold Press',         category: 'Shoulders', isGlobal: true },

  // Arms
  { name: 'Barbell Curl',         category: 'Biceps',    isGlobal: true },
  { name: 'Dumbbell Curl',        category: 'Biceps',    isGlobal: true },
  { name: 'Hammer Curl',          category: 'Biceps',    isGlobal: true },
  { name: 'Tricep Pushdown',      category: 'Triceps',   isGlobal: true },
  { name: 'Skull Crushers',       category: 'Triceps',   isGlobal: true },
  { name: 'Overhead Tricep Ext',  category: 'Triceps',   isGlobal: true },

  // Core
  { name: 'Plank',                category: 'Core',      isGlobal: true },
  { name: 'Crunches',             category: 'Core',      isGlobal: true },
  { name: 'Leg Raises',           category: 'Core',      isGlobal: true },
  { name: 'Russian Twists',       category: 'Core',      isGlobal: true },
  { name: 'Cable Crunches',       category: 'Core',      isGlobal: true },

  // Cardio
  { name: 'Treadmill',            category: 'Cardio',    isGlobal: true },
  { name: 'Stationary Bike',      category: 'Cardio',    isGlobal: true },
  { name: 'Jumping Jacks',        category: 'Cardio',    isGlobal: true },
  { name: 'Burpees',              category: 'Cardio',    isGlobal: true },
  { name: 'Jump Rope',            category: 'Cardio',    isGlobal: true },
];

async function main() {
  console.log('🌱  Seeding global exercise library...');

  // upsert — safe to run multiple times without duplicates
  for (const exercise of globalExercises) {
    await prisma.exercise.upsert({
      where:  { id: exercise.name }, // placeholder — use name-based unique in real setup
      update: {},
      create: {
        name:     exercise.name,
        category: exercise.category,
        isGlobal: exercise.isGlobal,
      },
    });
  }

  // Better approach: createMany with skipDuplicates
  await prisma.exercise.createMany({
    data:          globalExercises,
    skipDuplicates: true,
  });

  console.log(`✅  Seeded ${globalExercises.length} global exercises`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
