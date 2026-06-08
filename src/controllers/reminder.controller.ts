// src/controllers/reminder.controller.ts
import { Response, NextFunction } from 'express';
import * as ReminderService from '../services/reminder.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

export const triggerMealReminders = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await ReminderService.sendMealReminders();
    sendSuccess(res, 'Meal reminders processed', result);
  } catch (err) { next(err); }
};

export const sendCustomReminder = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { message } = req.body;
    if (!message) { sendError(res, 'message is required'); return; }
    const result = await ReminderService.sendCustomReminder(
      req.params.clientId, req.user!.profileId, message
    );
    sendSuccess(res, 'Reminder sent', result);
  } catch (err) { next(err); }
};
