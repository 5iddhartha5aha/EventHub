import { eventRepository } from '../repositories/eventRepository.js';
import { AppError } from '../utils/AppError.js';

/** Explains why taking seats failed, using a fresh read of the event. */
export async function explainSeatFailure(eventId, tickets) {
  const event = await eventRepository.findById(eventId);
  if (!event) return new AppError('Event not found', 404);
  if (event.dateTime <= new Date()) return new AppError('This event has already started', 400);
  if (event.seatsAvailable === 0) return new AppError('This event is sold out', 400);
  return new AppError(
    `Only ${event.seatsAvailable} seat${event.seatsAvailable === 1 ? '' : 's'} available, you requested ${tickets}`,
    400,
  );
}
