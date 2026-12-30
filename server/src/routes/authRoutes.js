import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { limit } from '../middleware/rateLimiters.js';

const router = Router();
router.post('/register', limit('register'), asyncHandler(authController.register));
router.post('/login', limit('login'), asyncHandler(authController.login));
router.post('/google', limit('google'), asyncHandler(authController.google));

export default router;
