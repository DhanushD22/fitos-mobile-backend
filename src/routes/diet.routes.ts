import { Router } from 'express';
import * as DietController from '../controllers/diet.controller';
import * as MealController from '../controllers/mealSubmission.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// ── Trainer: Diet plans ───────────────────────────────────────────────────────
router.post  ('/',                    requireRole('TRAINER'), DietController.createDietPlan);
router.get   ('/',                    requireRole('TRAINER'), DietController.listDietPlans);
router.get   ('/:planId',             requireRole('TRAINER'), DietController.getDietPlan);
router.delete('/:planId',             requireRole('TRAINER'), DietController.archiveDietPlan);

// ── Trainer: Meals within a plan ──────────────────────────────────────────────
router.post('/:planId/meals',         requireRole('TRAINER'), DietController.addMeal);
router.post('/meals/:mealId/items',   requireRole('TRAINER'), DietController.addMealItem);

// ── Trainer: Assign ───────────────────────────────────────────────────────────
router.post('/assign',                requireRole('TRAINER'), DietController.assignDietPlan);
router.get ('/assignments/client/:clientId', requireRole('TRAINER'), DietController.getClientDietAssignments);

// ── Trainer: Meal review ──────────────────────────────────────────────────────
router.get   ('/submissions/pending',           requireRole('TRAINER'), MealController.getPendingReviews);
router.get   ('/submissions/client/:clientId',  requireRole('TRAINER'), MealController.getClientSubmissions);
router.patch ('/submissions/:submissionId/review', requireRole('TRAINER'), MealController.reviewSubmission);

// ── Client: View plan ─────────────────────────────────────────────────────────
router.get('/my/plan',                requireRole('CLIENT'), DietController.getMyDietPlan);

// ── Client: Meal submissions ──────────────────────────────────────────────────
router.post('/my/submissions',        requireRole('CLIENT'), MealController.submitMeal);
router.get ('/my/submissions/today',  requireRole('CLIENT'), MealController.getTodaySubmissions);
router.get ('/my/submissions',        requireRole('CLIENT'), MealController.getMySubmissions);

export default router;
