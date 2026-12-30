import { Router } from 'express';
import { bookingController as c } from '../controllers/bookingController.js';
import { authenticate } from '../middleware/auth.js';
import { limit } from '../middleware/rateLimiters.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

router.get('/me', h(c.mine));
router.post('/:id/cancel', limit('booking'), h(c.cancel));

export default router;
