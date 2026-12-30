import { Router } from 'express';
import { notificationController as c } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

router.get('/', h(c.list));
router.post('/read', h(c.markRead));

export default router;
