import { Router } from 'express';
import * as WorkoutController    from '../controllers/workout.controller';
import * as WorkoutLogController from '../controllers/workoutLog.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// ─── Trainer: Templates ───────────────────────────────────────────────────────
router.post  ('/templates',                        requireRole('TRAINER'), WorkoutController.createTemplate);
router.get   ('/templates',                        requireRole('TRAINER'), WorkoutController.listTemplates);
router.get   ('/templates/:templateId',            requireRole('TRAINER'), WorkoutController.getTemplate);
router.patch ('/templates/:templateId',            requireRole('TRAINER'), WorkoutController.updateTemplate);
router.delete('/templates/:templateId',            requireRole('TRAINER'), WorkoutController.archiveTemplate);
router.post  ('/templates/:templateId/duplicate',  requireRole('TRAINER'), WorkoutController.duplicateTemplate);

// ─── Trainer: Days ────────────────────────────────────────────────────────────
router.post  ('/templates/:templateId/days',       requireRole('TRAINER'), WorkoutController.addDay);
router.patch ('/days/:dayId',                      requireRole('TRAINER'), WorkoutController.updateDay);
router.delete('/days/:dayId',                      requireRole('TRAINER'), WorkoutController.deleteDay);

// ─── Trainer: Exercises within a day ─────────────────────────────────────────
router.post  ('/days/:dayId/exercises',            requireRole('TRAINER'), WorkoutController.addExercise);
router.patch ('/exercises/:exerciseId',            requireRole('TRAINER'), WorkoutController.updateExercise);
router.delete('/exercises/:exerciseId',            requireRole('TRAINER'), WorkoutController.removeExercise);

// ─── Trainer: Assignments ─────────────────────────────────────────────────────
router.post  ('/assign',                           requireRole('TRAINER'), WorkoutController.assignWorkout);
router.get   ('/assignments/client/:clientId',     requireRole('TRAINER'), WorkoutController.listAssignments);
router.patch ('/assignments/:assignmentId/deactivate', requireRole('TRAINER'), WorkoutController.deactivateAssignment);

// ─── Trainer: Live session logging on behalf of client ───────────────────────
router.post  ('/trainer/logs/start',               requireRole('TRAINER'), WorkoutLogController.trainerStartWorkout);
router.post  ('/trainer/logs/sets',                requireRole('TRAINER'), WorkoutLogController.trainerLogSet);
router.patch ('/trainer/logs/sets/:setId',         requireRole('TRAINER'), WorkoutLogController.trainerUpdateSet);
router.patch ('/trainer/logs/:logId/complete',     requireRole('TRAINER'), WorkoutLogController.trainerCompleteWorkout);
router.get   ('/trainer/logs/:logId',              requireRole('TRAINER'), WorkoutLogController.getWorkoutLog);

// ─── Trainer: View client logs ────────────────────────────────────────────────
router.get('/logs/client/:clientId',               requireRole('TRAINER'), WorkoutLogController.getClientHistory);
router.get('/logs/client/:clientId/progression',   requireRole('TRAINER'), WorkoutLogController.getStrengthProgression);

// ─── Client: View plan & today ────────────────────────────────────────────────
router.get('/my/today',    requireRole('CLIENT'), WorkoutController.getTodaysWorkout);
router.get('/my/plan',     requireRole('CLIENT'), WorkoutController.getMyWorkoutPlan);

// ─── Client: Logging ──────────────────────────────────────────────────────────
router.post ('/logs/start',           requireRole('CLIENT'), WorkoutLogController.startWorkout);
router.get  ('/logs/today',           requireRole('CLIENT'), WorkoutLogController.getTodayLog);
router.post ('/logs/sets',            requireRole('CLIENT'), WorkoutLogController.logSet);
router.patch('/logs/sets/:setId',     requireRole('CLIENT'), WorkoutLogController.updateSet);
router.patch('/logs/:logId/complete', requireRole('CLIENT'), WorkoutLogController.completeWorkout);
router.get  ('/logs/my/history',      requireRole('CLIENT'), WorkoutLogController.getMyHistory);

export default router;
