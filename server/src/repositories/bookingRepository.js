import { Booking, BOOKING_STATUS } from '../models/Booking.js';

/** Data-access for bookings. */
export const bookingRepository = {
  create: (data) => Booking.create(data),
  deleteById: (id) => Booking.findByIdAndDelete(id),
  findById: (id) => Booking.findById(id).populate('event'),

  findByUser: (userId) => Booking.find({ user: userId }).sort({ bookedAt: -1, _id: -1 }).populate('event'),

  hasConfirmedForEvent: async (eventId) =>
    Boolean(await Booking.exists({ event: eventId, status: BOOKING_STATUS.CONFIRMED })),

  /**
   * Atomically moves a booking from confirmed to cancelled.
   * Returns null if it was not confirmed, so concurrent cancels cannot both succeed.
   */
  markCancelled: (id, cancelledAt) =>
    Booking.findOneAndUpdate(
      { _id: id, status: BOOKING_STATUS.CONFIRMED },
      { status: BOOKING_STATUS.CANCELLED, cancelledAt },
      { returnDocument: 'after' },
    ),
};
