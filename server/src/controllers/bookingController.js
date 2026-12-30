import { bookingService } from '../services/bookingService.js';

export const bookingController = {
  book: async (req, res) =>
    res.status(201).json({ booking: await bookingService.book(req.user.id, req.params.id, req.body?.tickets) }),
  mine: async (req, res) => res.json({ bookings: await bookingService.listForUser(req.user.id) }),
  cancel: async (req, res) => res.json({ booking: await bookingService.cancel(req.user.id, req.params.id) }),
};
