/**
 * Decides whether an event can be booked right now.
 * Used to enable/disable the Book button and label why it is disabled.
 */
export function getBookingState(event, now = Date.now()) {
  if (new Date(event.dateTime).getTime() <= now) return { canBook: false, reason: 'Event started' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'Sold out' };
  return { canBook: true, reason: null };
}

/** Whether few seats remain (drives the "Almost full" hint). */
export const isAlmostFull = (event) => event.seatsAvailable > 0 && event.seatsAvailable <= 10;
