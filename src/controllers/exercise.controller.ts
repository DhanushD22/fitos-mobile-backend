import { Response, NextFunction } from 'express';
import * as ExerciseService from '../services/exercise.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

export const searchExercises = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { q, category } = req.query as Record<string, string>;
    const exercises = await ExerciseService.searchExercises(req.user!.profileId, q, category);
    sendSuccess(res, 'Exercises fetched', exercises);
  } catch (err) { next(err); }
};

export const listCategories = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const categories = await ExerciseService.listCategories();
    sendSuccess(res, 'Categories fetched', categories);
  } catch (err) { next(err); }
};

export const createExercise = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, category, description, videoUrl } = req.body;
    if (!name) { sendError(res, 'Exercise name is required'); return; }

    const exercise = await ExerciseService.createExercise({
      trainerId: req.user!.profileId,
      name, category, description, videoUrl,
    });
    sendSuccess(res, 'Exercise created', exercise, 201);
  } catch (err) { next(err); }
};