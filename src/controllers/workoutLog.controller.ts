import { Response, NextFunction } from 'express';
import * as WorkoutLogService from '../services/workoutLog.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

// ─── Client: start workout ────────────────────────────────────────────────────

export const startWorkout = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { assignmentId, templateDayId } = req.body;
    const log = await WorkoutLogService.startWorkout({
      clientId: req.user!.profileId, assignmentId, templateDayId,
    });
    sendSuccess(res, 'Workout started', log, 201);
  } catch (err) { next(err); }
};

export const logSet = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { workoutLogId, templateExerciseId, exerciseName,
            setNumber, actualReps, actualWeightKg, targetReps, targetWeightKg } = req.body;
    if (!workoutLogId || !exerciseName || !setNumber || actualReps === undefined) {
      sendError(res, 'workoutLogId, exerciseName, setNumber and actualReps are required'); return;
    }
    const set = await WorkoutLogService.logSet({
      clientId: req.user!.profileId,
      workoutLogId, templateExerciseId, exerciseName,
      setNumber, actualReps, actualWeightKg, targetReps, targetWeightKg,
    });
    sendSuccess(res, 'Set logged', set, 201);
  } catch (err) { next(err); }
};

export const updateSet = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updated = await WorkoutLogService.updateSet(req.params.setId, req.user!.profileId, req.body);
    sendSuccess(res, 'Set updated', updated);
  } catch (err) { next(err); }
};

export const completeWorkout = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { durationMinutes, notes } = req.body;
    const log = await WorkoutLogService.completeWorkout(
      req.params.logId, req.user!.profileId, durationMinutes, notes
    );
    sendSuccess(res, 'Workout completed', log);
  } catch (err) { next(err); }
};

export const getMyHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit  = Number(req.query.limit)  || 20;
    const offset = Number(req.query.offset) || 0;
    const data = await WorkoutLogService.getWorkoutHistory(req.user!.profileId, limit, offset);
    sendSuccess(res, 'Workout history fetched', data);
  } catch (err) { next(err); }
};

export const getTodayLog = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { templateDayId } = req.query as Record<string, string>;
    const log = await WorkoutLogService.getTodayLog(req.user!.profileId, templateDayId);
    sendSuccess(res, 'Today log fetched', log);
  } catch (err) { next(err); }
};

// ─── Trainer: client workout logging ─────────────────────────────────────────

export const trainerStartWorkout = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { clientId, templateDayId, assignmentId } = req.body;
    if (!clientId) { sendError(res, 'clientId required'); return; }
    const log = await WorkoutLogService.trainerStartWorkout(
      clientId, req.user!.profileId, templateDayId, assignmentId
    );
    sendSuccess(res, 'Workout log started', log, 201);
  } catch (err) { next(err); }
};

export const trainerLogSet = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { workoutLogId, clientId, templateExerciseId, exerciseName,
            setNumber, actualReps, actualWeightKg, targetReps, targetWeightKg } = req.body;
    if (!workoutLogId || !exerciseName || !setNumber || actualReps === undefined || !clientId) {
      sendError(res, 'workoutLogId, clientId, exerciseName, setNumber and actualReps are required'); return;
    }
    const set = await WorkoutLogService.trainerLogSet(req.user!.profileId, {
      clientId, workoutLogId, templateExerciseId, exerciseName,
      setNumber, actualReps, actualWeightKg, targetReps, targetWeightKg,
    });
    sendSuccess(res, 'Set logged', set, 201);
  } catch (err) { next(err); }
};

export const trainerUpdateSet = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updated = await WorkoutLogService.trainerUpdateSet(req.params.setId, req.user!.profileId, req.body);
    sendSuccess(res, 'Set updated', updated);
  } catch (err) { next(err); }
};

export const trainerCompleteWorkout = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { durationMinutes, notes } = req.body;
    const log = await WorkoutLogService.trainerCompleteWorkout(
      req.params.logId, req.user!.profileId, durationMinutes, notes
    );
    sendSuccess(res, 'Workout completed', log);
  } catch (err) { next(err); }
};

export const getClientHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = Number(req.query.limit) || 20;
    const data = await WorkoutLogService.getClientWorkoutHistory(
      req.params.clientId, req.user!.profileId, limit
    );
    sendSuccess(res, 'Client workout history fetched', data);
  } catch (err) { next(err); }
};

export const getStrengthProgression = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { exercise } = req.query as Record<string, string>;
    if (!exercise) { sendError(res, 'exercise query param is required'); return; }
    const data = await WorkoutLogService.getStrengthProgression(
      req.params.clientId, req.user!.profileId, exercise
    );
    sendSuccess(res, 'Progression fetched', data);
  } catch (err) { next(err); }
};

export const getWorkoutLog = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const log = await WorkoutLogService.getWorkoutLog(req.params.logId, req.user!.profileId);
    sendSuccess(res, 'Workout log fetched', log);
  } catch (err) { next(err); }
};
