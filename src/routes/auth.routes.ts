import { Router } from 'express';
import * as AuthController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// Public
router.post('/register', AuthController.register);       // Trainer self-register
router.post('/login',    AuthController.loginHandler);   // Trainer + client login

// Protected
router.get ('/me',            authenticate, AuthController.getMe);
router.patch('/fcm-token',    authenticate, AuthController.updateFcmToken);

export default router;
