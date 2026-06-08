import { Router } from 'express';
import * as ExerciseController from '../controllers/exercise.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/categories', ExerciseController.listCategories);
router.get('/',           ExerciseController.searchExercises);
router.post('/',          requireRole('TRAINER'), ExerciseController.createExercise);

export default router;
