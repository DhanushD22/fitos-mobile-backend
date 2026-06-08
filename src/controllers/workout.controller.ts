import { Response, NextFunction } from 'express';
import * as WorkoutService from '../services/workout.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

// ─── Templates ────────────────────────────────────────────────────────────────

export const createTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, description } = req.body;
    if (!name) { sendError(res, 'Template name is required'); return; }

    const template = await WorkoutService.createTemplate({
      trainerId: req.user!.profileId, name, description,
    });
    sendSuccess(res, 'Template created', template, 201);
  } catch (err) { next(err); }
};

export const listTemplates = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const templates = await WorkoutService.listTemplates(req.user!.profileId);
    sendSuccess(res, 'Templates fetched', templates);
  } catch (err) { next(err); }
};

export const getTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const template = await WorkoutService.getTemplate(req.params.templateId, req.user!.profileId);
    sendSuccess(res, 'Template fetched', template);
  } catch (err) { next(err); }
};

export const updateTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updated = await WorkoutService.updateTemplate(
      req.params.templateId, req.user!.profileId, req.body
    );
    sendSuccess(res, 'Template updated', updated);
  } catch (err) { next(err); }
};

export const archiveTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await WorkoutService.archiveTemplate(req.params.templateId, req.user!.profileId);
    sendSuccess(res, 'Template archived');
  } catch (err) { next(err); }
};

export const duplicateTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const copy = await WorkoutService.duplicateTemplate(req.params.templateId, req.user!.profileId);
    sendSuccess(res, 'Template duplicated', copy, 201);
  } catch (err) { next(err); }
};

// ─── Days ─────────────────────────────────────────────────────────────────────

export const addDay = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { weekDay, label, sortOrder } = req.body;
    if (!weekDay) { sendError(res, 'weekDay is required'); return; }

    const day = await WorkoutService.addDay({
      templateId: req.params.templateId,
      trainerId:  req.user!.profileId,
      weekDay, label, sortOrder,
    });
    sendSuccess(res, 'Day added', day, 201);
  } catch (err) { next(err); }
};

export const updateDay = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updated = await WorkoutService.updateDay(
      req.params.dayId, req.user!.profileId, req.body
    );
    sendSuccess(res, 'Day updated', updated);
  } catch (err) { next(err); }
};

export const deleteDay = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await WorkoutService.deleteDay(req.params.dayId, req.user!.profileId);
    sendSuccess(res, 'Day deleted');
  } catch (err) { next(err); }
};

// ─── Exercises within a day ───────────────────────────────────────────────────

export const addExercise = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { exerciseId, sets, reps, weightKg, restSeconds, notes, sortOrder } = req.body;
    if (!exerciseId || !sets || !reps) {
      sendError(res, 'exerciseId, sets and reps are required'); return;
    }

    const exercise = await WorkoutService.addExerciseToDay({
      dayId:      req.params.dayId,
      trainerId:  req.user!.profileId,
      exerciseId, sets, reps, weightKg, restSeconds, notes, sortOrder,
    });
    sendSuccess(res, 'Exercise added', exercise, 201);
  } catch (err) { next(err); }
};

export const updateExercise = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updated = await WorkoutService.updateExerciseInDay(
      req.params.exerciseId, req.user!.profileId, req.body
    );
    sendSuccess(res, 'Exercise updated', updated);
  } catch (err) { next(err); }
};

export const removeExercise = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await WorkoutService.removeExerciseFromDay(req.params.exerciseId, req.user!.profileId);
    sendSuccess(res, 'Exercise removed');
  } catch (err) { next(err); }
};

// ─── Assignments ──────────────────────────────────────────────────────────────

export const assignWorkout = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { clientId, templateId, startDate, endDate } = req.body;
    if (!clientId || !templateId) {
      sendError(res, 'clientId and templateId are required'); return;
    }

    const assignment = await WorkoutService.assignWorkout({
      trainerId: req.user!.profileId,
      clientId, templateId, startDate, endDate,
    });
    sendSuccess(res, 'Workout assigned', assignment, 201);
  } catch (err) { next(err); }
};

export const listAssignments = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const assignments = await WorkoutService.listAssignments(
      req.params.clientId, req.user!.profileId
    );
    sendSuccess(res, 'Assignments fetched', assignments);
  } catch (err) { next(err); }
};

export const deactivateAssignment = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await WorkoutService.deactivateAssignment(req.params.assignmentId, req.user!.profileId);
    sendSuccess(res, 'Assignment deactivated');
  } catch (err) { next(err); }
};

// ─── Client side ─────────────────────────────────────────────────────────────

export const getTodaysWorkout = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const workout = await WorkoutService.getTodaysWorkout(req.user!.profileId);
    sendSuccess(res, workout ? 'Today\'s workout fetched' : 'Rest day today', workout);
  } catch (err) { next(err); }
};

export const getMyWorkoutPlan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const plan = await WorkoutService.getMyWorkoutPlan(req.user!.profileId);
    sendSuccess(res, 'Workout plan fetched', plan);
  } catch (err) { next(err); }
};