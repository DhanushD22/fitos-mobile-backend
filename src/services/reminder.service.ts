import { prisma } from '../config/prisma';

// Uses Twilio WhatsApp sandbox. Set in .env:
//   TWILIO_ACCOUNT_SID=ACxxx
//   TWILIO_AUTH_TOKEN=xxx
//   TWILIO_WHATSAPP_FROM=whatsapp:+14155238886   (Twilio sandbox number)
//
// For production, register a WhatsApp Business number.
// For now numbers may be fake — the service gracefully logs instead of crashing.

const getTwilioClient = () => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken  = process.env.TWILIO_AUTH_TOKEN;
  if (!accountSid || !authToken ||
      accountSid === 'ACxxx' || authToken === 'xxx') {
    return null; // Twilio not configured — skip silently
  }
  // Dynamic require avoids hard dependency if Twilio not installed yet
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const twilio = require('twilio');
    return twilio(accountSid, authToken);
  } catch {
    return null;
  }
};

const sendWhatsApp = async (to: string, body: string) => {
  const client = getTwilioClient();
  if (!client) {
    console.log(`[WhatsApp MOCK] → ${to}: ${body}`);
    return;
  }
  const from = process.env.TWILIO_WHATSAPP_FROM ?? 'whatsapp:+14155238886';
  try {
    await client.messages.create({ from, to: `whatsapp:${to}`, body });
    console.log(`[WhatsApp] Sent to ${to}`);
  } catch (err: any) {
    // Don't crash the app if Twilio fails
    console.error(`[WhatsApp] Failed to send to ${to}:`, err.message);
  }
};

// ─── MEAL REMINDER RULES ──────────────────────────────────────────────────────
// Call this from a cron job. For now you can hit POST /api/v1/reminders/meals
// from a server-side cron (e.g. node-cron, Render cron jobs, etc.)

interface MealReminder {
  mealType: string;
  deadlineHour: number;   // 24h format — send reminder if meal not uploaded by this hour
  message: (name: string, mealType: string) => string;
}

const MEAL_REMINDERS: MealReminder[] = [
  {
    mealType: 'BREAKFAST',
    deadlineHour: 9, // 9:30 AM — checked at 9:30
    message: (name, _) =>
      `Hi ${name}! 🌅 It's past 9:30 AM and your breakfast photo hasn't been uploaded yet. Your trainer is waiting to review it. Please upload it now in the FITOS app!`,
  },
  {
    mealType: 'LUNCH',
    deadlineHour: 14, // 2:00 PM
    message: (name, _) =>
      `Hi ${name}! 🥗 It's past 2:00 PM and your lunch photo hasn't been uploaded. Don't forget to log your meals — your trainer is tracking your nutrition!`,
  },
  {
    mealType: 'DINNER',
    deadlineHour: 21, // 9:00 PM
    message: (name, _) =>
      `Hi ${name}! 🌙 It's past 9:00 PM and your dinner photo is missing. Please upload it now so your trainer can review your day's nutrition!`,
  },
];

export const sendMealReminders = async () => {
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const currentHour = new Date().getHours();

  // Find reminders that should fire this hour
  const dueReminders = MEAL_REMINDERS.filter(r => r.deadlineHour === currentHour);
  if (dueReminders.length === 0) return { sent: 0, skipped: 0 };

  let sent = 0; let skipped = 0;

  for (const reminder of dueReminders) {
    // Find all active clients who have a diet plan with this meal type
    // but have NOT submitted it today
    const clients = await prisma.client.findMany({
      where: {
        isActive: true,
        phone: { not: null },
        dietAssignments: {
          some: {
            isActive: true,
            dietPlan: { meals: { some: { mealType: reminder.mealType as never } } },
          },
        },
        // NOT already submitted today
        mealSubmissions: {
          none: {
            mealType: reminder.mealType as never,
            submittedAt: { gte: todayStart },
          },
        },
      },
      select: { id: true, name: true, phone: true },
    });

    for (const client of clients) {
      if (!client.phone) { skipped++; continue; }
      await sendWhatsApp(
        client.phone,
        reminder.message(client.name, reminder.mealType)
      );
      sent++;
    }
  }

  return { sent, skipped };
};

// ─── One-off custom reminder ──────────────────────────────────────────────────

export const sendCustomReminder = async (
  clientId: string, trainerId: string, message: string
) => {
  const client = await prisma.client.findFirst({
    where: { id: clientId, trainerId },
    select: { name: true, phone: true },
  });
  if (!client) throw new Error('Client not found');
  if (!client.phone) throw new Error('Client has no phone number on file');

  await sendWhatsApp(client.phone, message);
  return { sent: true, to: client.phone };
};
