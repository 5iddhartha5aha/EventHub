import { Router } from 'express';
import { eventController as c } from '../controllers/eventController.js';
import { reservationController } from '../controllers/reservationController.js';
import { bookingController } from '../controllers/bookingController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { limit } from '../middleware/rateLimiters.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', h(c.list));
router.get('/search', limit('search'), h(c.search)); // must stay above '/:id' routes
router.post('/', authorize('admin'), h(c.create));
router.put('/:id', authorize('admin'), h(c.update));
router.delete('/:id', authorize('admin'), h(c.remove));
router.post('/:id/book', limit('booking'), h(bookingController.book));
router.post('/:id/add-seats', authorize('admin'), h(c.addSeats));
router.post('/:id/reserve', limit('booking'), h(reservationController.reserve));

export default router;
