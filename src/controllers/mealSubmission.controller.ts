import { Response, NextFunction } from 'express';
import * as MealService from '../services/mealSubmission.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

// CLIENT
export const submitMeal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { mealType, photoUrl, dietMealId, clientNote, mealTime } = req.body;
    if (!mealType || !photoUrl) { sendError(res, 'mealType and photoUrl are required'); return; }
    const sub = await MealService.submitMeal({
      clientId: req.user!.profileId,
      mealType, photoUrl, dietMealId, clientNote, mealTime,
    });
    sendSuccess(res, 'Meal submitted', sub, 201);
  } catch (err) { next(err); }
};

export const getTodaySubmissions = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const subs = await MealService.getTodaySubmissions(req.user!.profileId);
    sendSuccess(res, 'Today submissions fetched', subs);
  } catch (err) { next(err); }
};

export const getMySubmissions = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = Number(req.query.limit) || 30;
    const subs  = await MealService.getMySubmissions(req.user!.profileId, limit);
    sendSuccess(res, 'Submissions fetched', subs);
  } catch (err) { next(err); }
};

// TRAINER
export const getPendingReviews = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const reviews = await MealService.getPendingReviews(req.user!.profileId);
    sendSuccess(res, 'Pending reviews fetched', reviews);
  } catch (err) { next(err); }
};

export const getClientSubmissions = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = Number(req.query.limit) || 30;
    const subs  = await MealService.getClientSubmissions(
      req.params.clientId, req.user!.profileId, limit
    );
    sendSuccess(res, 'Client submissions fetched', subs);
  } catch (err) { next(err); }
};

export const reviewSubmission = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, trainerNote } = req.body;
    if (!status || !['APPROVED','REJECTED'].includes(status)) {
      sendError(res, 'status must be APPROVED or REJECTED'); return;
    }
    const updated = await MealService.reviewSubmission(
      req.params.submissionId, req.user!.profileId,
      status as 'APPROVED' | 'REJECTED', trainerNote
    );
    sendSuccess(res, 'Submission reviewed', updated);
  } catch (err) { next(err); }
};
