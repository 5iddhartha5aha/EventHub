import { Router } from 'express';
import { reservationController as c } from '../controllers/reservationController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

router.get('/me', h(c.mine));
router.post('/:id/confirm', h(c.confirm));
router.delete('/:id', h(c.release));

export default router;
