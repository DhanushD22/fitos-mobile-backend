import { Router } from 'express';
import { dashboard } from '../controllers/dashboard.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, requireRole('TRAINER'), dashboard);

export default router;
