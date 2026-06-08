import { Request, Response, NextFunction } from 'express';
import * as AuthService from '../services/auth.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      sendError(res, 'Name, email and password are required');
      return;
    }

    if (password.length < 8) {
      sendError(res, 'Password must be at least 8 characters');
      return;
    }

    const result = await AuthService.registerTrainer({ name, email, password, phone });
    sendSuccess(res, 'Trainer registered successfully', result, 201);
  } catch (err) {
    next(err);
  }
};

export const loginHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      sendError(res, 'Email and password are required');
      return;
    }

    const result = await AuthService.login({ email, password });
    sendSuccess(res, 'Login successful', result);
  } catch (err) {
    next(err);
  }
};

export const getMe = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const profile = await AuthService.getMe(req.user!.userId, req.user!.role);
    sendSuccess(res, 'Profile fetched', profile);
  } catch (err) {
    next(err);
  }
};

export const updateFcmToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { fcmToken } = req.body;
    if (!fcmToken) { sendError(res, 'fcmToken is required'); return; }

    await AuthService.updateFcmToken(req.user!.userId, fcmToken);
    sendSuccess(res, 'FCM token updated');
  } catch (err) {
    next(err);
  }
};
