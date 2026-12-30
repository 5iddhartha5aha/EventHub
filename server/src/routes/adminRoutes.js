import { Router } from 'express';
import { analyticsController } from '../controllers/analyticsController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate, authorize('admin'));

router.get('/analytics', h(analyticsController.overview));

export default router;
