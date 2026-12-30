// Returning held seats. Kept apart so booking, reservation and event services can all use it.
import { reservationRepository } from '../repositories/reservationRepository.js';
import { eventRepository } from '../repositories/eventRepository.js';
import { HOLD_STATUS } from '../models/Reservation.js';
import { notificationBus } from '../realtime/notificationBus.js';

export const REVOKE_REASONS = Object.freeze({
  reduced: 'The organiser reduced the seats, so your reservation was cancelled.',
  deleted: 'This event no longer exists, so your reservation was cancelled.',
});

/** Closes one hold and puts its seats back. Returns the hold, or null if already closed. */
export async function closeHold(filter, status, extra) {
  const hold = await reservationRepository.close(filter, status, extra);
  if (hold) await eventRepository.releaseSeats(hold.event, hold.tickets);
  return hold;
}

/** Returns the seats of every expired hold (optionally for one event). */
export async function releaseExpired(eventId) {
  const now = new Date();
  const expired = await reservationRepository.findHeld({ ...(eventId && { event: eventId }), expiresAt: { $lte: now } });
  for (const hold of expired) {
    await closeHold({ _id: hold._id, expiresAt: { $lte: now } }, HOLD_STATUS.EXPIRED);
  }
}

/** Cancels a hold because of an admin change, and tells its owner. */
export async function revokeHold(id, message) {
  const hold = await closeHold({ _id: id }, HOLD_STATUS.REVOKED, { message });
  if (hold) {
    notificationBus.emit('reservation-cancelled', {
      userId: hold.user.toString(),
      eventId: hold.event.toString(),
      reservationId: hold.id,
      message,
    });
  }
  return hold;
}
