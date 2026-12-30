import { reservationRepository } from '../repositories/reservationRepository.js';
import { eventRepository } from '../repositories/eventRepository.js';
import { bookingRepository } from '../repositories/bookingRepository.js';
import { HOLD_STATUS } from '../models/Reservation.js';
import { closeHold, releaseExpired } from './holds.js';
import { explainSeatFailure } from './explainSeatFailure.js';
import { AppError } from '../utils/AppError.js';
import { assertObjectId } from '../utils/objectId.js';
import { isInteger } from '../utils/validators.js';
import { money } from '../utils/money.js';

export const HOLD_MS = 5 * 60 * 1000;
export const MAX_HOLD_TICKETS = 10;

const alreadyHeld = () => new AppError('You already have seats held for this event', 409);

const toView = (hold) => ({
  id: hold.id,
  eventId: hold.event.toString(),
  tickets: hold.tickets,
  totalPrice: money(hold.unitPrice * hold.tickets),
  // Seconds rather than a timestamp, so a wrong device clock cannot break the countdown.
  secondsLeft: Math.max(0, Math.round((hold.expiresAt - Date.now()) / 1000)),
});

/** The user's own reservation, or 404 so others cannot tell it exists. */
async function requireOwn(userId, id) {
  assertObjectId(id, 'reservation id');
  const hold = await reservationRepository.findById(id);
  if (!hold || hold.user.toString() !== userId) throw new AppError('Reservation not found', 404);
  return hold;
}

function whyNotHeld(hold) {
  if (hold.status === HOLD_STATUS.REVOKED) return hold.message;
  if (hold.status === HOLD_STATUS.CONFIRMED) return 'This reservation is already confirmed';
  if (hold.status === HOLD_STATUS.RELEASED) return 'This reservation was released';
  return 'Your reservation expired. Please reserve again';
}

export const reservationService = {
  async reserve(userId, eventId, tickets) {
    assertObjectId(eventId, 'event id');
    if (!isInteger(tickets) || tickets < 1 || tickets > MAX_HOLD_TICKETS) {
      const message = `Tickets must be a whole number from 1 to ${MAX_HOLD_TICKETS}`;
      throw new AppError('Validation failed', 400, { tickets: message });
    }
    await releaseExpired(eventId);
    if ((await reservationRepository.findHeld({ user: userId, event: eventId })).length) throw alreadyHeld();

    const event = await eventRepository.holdSeats(eventId, tickets);
    if (!event) throw await explainSeatFailure(eventId, tickets);

    try {
      const hold = await reservationRepository.create({
        user: userId,
        event: event.id,
        eventName: event.name,
        tickets,
        unitPrice: event.ticketPrice,
        expiresAt: new Date(Date.now() + HOLD_MS),
      });
      return toView(hold);
    } catch (err) {
      await eventRepository.releaseSeats(event.id, tickets);
      if (err.code === 11000) throw alreadyHeld(); // lost a race with the same user
      throw err;
    }
  },

  /** Active holds, plus cancellations the user has not been told about yet. */
  async mine(userId) {
    await releaseExpired();
    const [held, revoked] = await Promise.all([
      reservationRepository.findHeld({ user: userId }),
      reservationRepository.findUnseenNotices(userId),
    ]);
    if (revoked.length) await reservationRepository.markSeen(revoked.map((r) => r._id));
    return {
      reservations: held.map(toView),
      notices: revoked.map((r) => ({ eventId: r.event.toString(), eventName: r.eventName, message: r.message })),
    };
  },

  async confirm(userId, id) {
    await requireOwn(userId, id);
    const hold = await reservationRepository.close({ _id: id, expiresAt: { $gt: new Date() } }, HOLD_STATUS.CONFIRMED);
    if (!hold) {
      await releaseExpired();
      throw new AppError(whyNotHeld(await reservationRepository.findById(id)), 409);
    }

    const event = await eventRepository.findById(hold.event);
    if (!event || event.dateTime <= new Date()) {
      await eventRepository.releaseSeats(hold.event, hold.tickets);
      throw new AppError(event ? 'This event has already started' : 'This event no longer exists', 400);
    }
    try {
      const booking = await bookingRepository.create({
        user: userId,
        event: hold.event,
        tickets: hold.tickets,
        totalPrice: money(hold.unitPrice * hold.tickets),
      });
      await eventRepository.consumeHeld(hold.event, hold.tickets);
      return booking.toJSON();
    } catch (err) {
      await reservationRepository.reopen(hold._id); // nothing was booked, so keep the hold
      throw err;
    }
  },

  async release(userId, id) {
    await requireOwn(userId, id);
    await closeHold({ _id: id }, HOLD_STATUS.RELEASED);
  },
};
