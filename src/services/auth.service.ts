import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { signToken } from '../utils/jwt';

// ─── Trainer Registration ────────────────────────────────────────────────────

interface RegisterTrainerInput {
  name:     string;
  email:    string;
  password: string;
  phone?:   string;
}

export const registerTrainer = async (input: RegisterTrainerInput) => {
  // Improvement 6: always lowercase email before touching the DB
  const email = input.email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error('Email already registered');

  const passwordHash = await bcrypt.hash(input.password, 12);

  // Create User + Trainer in a single transaction
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.create({
      data: { email, passwordHash, role: 'TRAINER' },
    });
    const trainer = await tx.trainer.create({
      data: { userId: user.id, name: input.name, phone: input.phone },
    });
    return { user, trainer };
  });

  const token = signToken({
    userId:    result.user.id,
    role:      'TRAINER',
    profileId: result.trainer.id,
  });

  return {
    token,
    trainer: {
      id:    result.trainer.id,
      name:  result.trainer.name,
      email: result.user.email,
      phone: result.trainer.phone,
    },
  };
};

// ─── Login (Trainer + Client share this) ────────────────────────────────────

interface LoginInput {
  email:    string;
  password: string;
}

export const login = async (input: LoginInput) => {
  const email = input.email.toLowerCase().trim();

  const user = await prisma.user.findUnique({
    where:   { email },
    include: { trainer: true, client: true },
  });

  if (!user) throw new Error('Invalid email or password');

  const passwordMatch = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatch) throw new Error('Invalid email or password');

  let profileId: string;
  let profileData: Record<string, unknown>;

  if (user.role === 'TRAINER') {
    if (!user.trainer) throw new Error('Trainer profile not found');
    if (user.trainer.isArchived) throw new Error('Account is deactivated');

    profileId   = user.trainer.id;
    profileData = {
      id:                 user.trainer.id,
      name:               user.trainer.name,
      email:              user.email,
      phone:              user.trainer.phone,
      avatarUrl:          user.trainer.avatarUrl,
      subscriptionStatus: user.trainer.subscriptionStatus,
      trialEndsAt:        user.trainer.trialEndsAt,
    };
  } else {
    if (!user.client) throw new Error('Client profile not found');
    if (!user.client.isActive) throw new Error('Your account has been deactivated by your trainer');

    profileId   = user.client.id;
    profileData = {
      id:          user.client.id,
      name:        user.client.name,
      email:       user.email,
      phone:       user.client.phone,
      avatarUrl:   user.client.avatarUrl,
      trainerId:   user.client.trainerId,
      fitnessGoal: user.client.fitnessGoal,
      height:      user.client.height,
    };
  }

  const token = signToken({ userId: user.id, role: user.role, profileId });
  return { token, role: user.role, profile: profileData };
};

// ─── Get current user profile ────────────────────────────────────────────────

export const getMe = async (userId: string, role: 'TRAINER' | 'CLIENT') => {
  if (role === 'TRAINER') {
    const trainer = await prisma.trainer.findFirst({
      where:  { userId },
      select: {
        id: true, name: true, phone: true, bio: true,
        avatarUrl: true, subscriptionStatus: true, trialEndsAt: true, createdAt: true,
        user:   { select: { email: true } },
        _count: { select: { clients: true } },
      },
    });
    if (!trainer) throw new Error('Trainer not found');
    return trainer;
  } else {
    const client = await prisma.client.findFirst({
      where:  { userId },
      select: {
        id: true, name: true, phone: true, avatarUrl: true,
        gender: true, dateOfBirth: true, height: true,
        fitnessGoal: true, joiningDate: true,
        user:    { select: { email: true } },
        trainer: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
    if (!client) throw new Error('Client not found');
    return client;
  }
};

// ─── Update FCM token ────────────────────────────────────────────────────────

export const updateFcmToken = async (userId: string, fcmToken: string) => {
  await prisma.user.update({ where: { id: userId }, data: { fcmToken } });
};
