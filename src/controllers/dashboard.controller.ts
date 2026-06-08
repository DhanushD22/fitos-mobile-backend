import { Response, NextFunction } from 'express';
import { getTrainerDashboard } from '../services/dashboard.service';
import { sendSuccess } from '../utils/response';
import { AuthRequest } from '../types';

export const dashboard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = await getTrainerDashboard(req.user!.profileId);
    sendSuccess(res, 'Dashboard fetched', data);
  } catch (err) { next(err); }
};
