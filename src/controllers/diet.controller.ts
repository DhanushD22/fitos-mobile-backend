import { Response, NextFunction } from 'express';
import * as DietService from '../services/diet.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

export const createDietPlan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, description, totalCalories, meals } = req.body;
    if (!name) { sendError(res, 'Plan name is required'); return; }
    const plan = await DietService.createDietPlan({
      trainerId: req.user!.profileId, name, description, totalCalories, meals,
    });
    sendSuccess(res, 'Diet plan created', plan, 201);
  } catch (err) { next(err); }
};

export const listDietPlans = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const plans = await DietService.listDietPlans(req.user!.profileId);
    sendSuccess(res, 'Diet plans fetched', plans);
  } catch (err) { next(err); }
};

export const getDietPlan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const plan = await DietService.getDietPlan(req.params.planId, req.user!.profileId);
    sendSuccess(res, 'Diet plan fetched', plan);
  } catch (err) { next(err); }
};

export const addMeal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { mealType, label, time, calories, items } = req.body;
    if (!mealType) { sendError(res, 'mealType is required'); return; }
    const meal = await DietService.addMeal(
      req.params.planId, req.user!.profileId,
      { mealType, label, time, calories, items }
    );
    sendSuccess(res, 'Meal added', meal, 201);
  } catch (err) { next(err); }
};

export const addMealItem = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, quantity, calories, protein, carbs, fat } = req.body;
    if (!name) { sendError(res, 'Item name is required'); return; }
    const item = await DietService.addMealItem(
      req.params.mealId, req.user!.profileId,
      { name, quantity, calories, protein, carbs, fat }
    );
    sendSuccess(res, 'Item added', item, 201);
  } catch (err) { next(err); }
};

export const assignDietPlan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { clientId, dietPlanId } = req.body;
    if (!clientId || !dietPlanId) { sendError(res, 'clientId and dietPlanId required'); return; }
    const assignment = await DietService.assignDietPlan(clientId, dietPlanId, req.user!.profileId);
    sendSuccess(res, 'Diet plan assigned', assignment, 201);
  } catch (err) { next(err); }
};

export const getClientDietAssignments = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const assignments = await DietService.getClientDietAssignments(
      req.params.clientId, req.user!.profileId
    );
    sendSuccess(res, 'Assignments fetched', assignments);
  } catch (err) { next(err); }
};

export const archiveDietPlan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await DietService.archiveDietPlan(req.params.planId, req.user!.profileId);
    sendSuccess(res, 'Diet plan archived');
  } catch (err) { next(err); }
};

// CLIENT
export const getMyDietPlan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const plan = await DietService.getMyDietPlan(req.user!.profileId);
    sendSuccess(res, plan ? 'Diet plan fetched' : 'No active diet plan', plan);
  } catch (err) { next(err); }
};
