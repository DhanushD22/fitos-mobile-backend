import { Router } from 'express';
import * as WorkoutLogController from '../controllers/workoutLog.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// ─── Client side — logging during a session ───────────────────────────────────
router.post  ('/start',                         requireRole('CLIENT'),  WorkoutLogController.startWorkout);
router.post  ('/:workoutLogId/sets',            requireRole('CLIENT'),  WorkoutLogController.logSet);
router.patch ('/sets/:setId',                   requireRole('CLIENT'),  WorkoutLogController.updateSet);
router.patch ('/:workoutLogId/complete',        requireRole('CLIENT'),  WorkoutLogController.completeWorkout);

// ─── Client side — history ────────────────────────────────────────────────────
router.get   ('/my/history',                    requireRole('CLIENT'),  WorkoutLogController.getWorkoutHistory);

// ─── Trainer side — view a client's history + analytics ──────────────────────
router.get   ('/clients/:clientId/history',     requireRole('TRAINER'), WorkoutLogController.getClientWorkoutHistory);
router.get   ('/clients/:clientId/progression', requireRole('TRAINER'), WorkoutLogController.getStrengthProgression);

export default router;