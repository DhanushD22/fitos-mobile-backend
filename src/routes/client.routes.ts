import { Router } from 'express';
import * as ClientController from '../controllers/client.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// ─── Client: own progress ─────────────────────────────────────────────────────
// IMPORTANT: these MUST be declared BEFORE '/:clientId/progress', otherwise
// Express matches '/my/progress' to ':clientId' (clientId="my") and applies the
// TRAINER guard, giving CLIENTs a 403. (This was the bug.)
router.get ('/my/progress',  requireRole('CLIENT'), ClientController.getMyProgressLogs);
router.post('/my/progress',  requireRole('CLIENT'), ClientController.addMyProgressLog);

// ─── Trainer: Client management ───────────────────────────────────────────────
router.post  ('/',                requireRole('TRAINER'), ClientController.addClient);
router.get   ('/',                requireRole('TRAINER'), ClientController.listClients);
router.get   ('/:clientId',       requireRole('TRAINER'), ClientController.getClient);
router.patch ('/:clientId',       requireRole('TRAINER'), ClientController.updateClient);
router.delete('/:clientId',       requireRole('TRAINER'), ClientController.removeClient);

// ─── Trainer: Progress logs ───────────────────────────────────────────────────
router.get   ('/:clientId/progress',     requireRole('TRAINER'), ClientController.getProgressLogs);
router.post  ('/:clientId/progress',     requireRole('TRAINER'), ClientController.addProgressLog);
router.patch ('/progress/:logId',        requireRole('TRAINER'), ClientController.updateProgressLog);
router.delete('/progress/:logId',        requireRole('TRAINER'), ClientController.deleteProgressLog);

export default router;
