import { eventRepository } from '../repositories/eventRepository.js';
import { bookingRepository } from '../repositories/bookingRepository.js';
import { BOOKING_STATUS } from '../models/Booking.js';
import { AppError } from '../utils/AppError.js';
import { assertObjectId } from '../utils/objectId.js';
import { isInteger } from '../utils/validators.js';
import { releaseExpired } from './holds.js';
import { explainSeatFailure } from './explainSeatFailure.js';
import { money } from '../utils/money.js';

/** Adds the computed "cancellable" flag the UI uses to show the Cancel button. */
function toView(booking) {
  const json = booking.toJSON();
  const event = booking.event && booking.event.toJSON ? booking.event.toJSON() : null;
  json.event = event;
  json.cancellable =
    booking.status === BOOKING_STATUS.CONFIRMED && Boolean(event) && new Date(event.dateTime) > new Date();
  return json;
}

export const bookingService = {
  /** Books `tickets` seats on an event for a user. */
  async book(userId, eventId, tickets) {
    assertObjectId(eventId, 'event id');
    if (!isInteger(tickets) || tickets < 1) {
      throw new AppError('Validation failed', 400, { tickets: 'Tickets must be a whole number of at least 1' });
    }

    await releaseExpired(eventId);
    const event = await eventRepository.reserveSeats(eventId, tickets);
    if (!event) throw await explainSeatFailure(eventId, tickets);

    try {
      const booking = await bookingRepository.create({
        user: userId,
        event: event.id,
        tickets,
        totalPrice: money(event.ticketPrice * tickets),
      });
      return booking.toJSON();
    } catch (err) {
      await eventRepository.addSeats(event.id, tickets); // give the seats back; nothing was booked
      throw err;
    }
  },

  async listForUser(userId) {
    const bookings = await bookingRepository.findByUser(userId);
    return bookings.map(toView);
  },

  /** Cancels a booking for its owner, before the event starts, and frees the seats. */
  async cancel(userId, bookingId) {
    assertObjectId(bookingId, 'booking id');
    const booking = await bookingRepository.findById(bookingId);
    if (!booking) throw new AppError('Booking not found', 404);
    if (booking.user.toString() !== userId) throw new AppError('You can only cancel your own bookings', 403);
    if (booking.status === BOOKING_STATUS.CANCELLED) throw new AppError('Booking is already cancelled', 400);
    if (!booking.event) throw new AppError('This event no longer exists', 400);
    if (booking.event.dateTime <= new Date()) {
      throw new AppError('This event has already started, so the booking can no longer be cancelled', 400);
    }

    // Flip the status first: only one concurrent request can win this.
    const cancelled = await bookingRepository.markCancelled(bookingId, new Date());
    if (!cancelled) throw new AppError('Booking is already cancelled', 400);

    await eventRepository.addSeats(booking.event.id, booking.tickets);
    return cancelled.toJSON();
  },
};
