// src/routes/reminder.routes.ts
import { Router } from 'express';
import * as ReminderController from '../controllers/reminder.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// POST /api/v1/reminders/meals  — called by cron job (no auth needed from cron)
// For security in prod, add a secret header check
router.post('/meals', ReminderController.triggerMealReminders);

// Trainer sends a custom WhatsApp message to a specific client
router.post('/clients/:clientId', authenticate, requireRole('TRAINER'), ReminderController.sendCustomReminder);

export default router;
