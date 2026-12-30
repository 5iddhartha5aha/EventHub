import { eventRepository } from '../repositories/eventRepository.js';
import { CATEGORIES } from '../models/Event.js';
import { bookingRepository } from '../repositories/bookingRepository.js';
import { reservationRepository } from '../repositories/reservationRepository.js';
import { releaseExpired, revokeHold, REVOKE_REASONS } from './holds.js';
import { notificationService } from './notificationService.js';
import { AppError } from '../utils/AppError.js';
import { assertObjectId } from '../utils/objectId.js';
import { isNonEmptyString, isInteger, isFiniteNumber, parseDate } from '../utils/validators.js';

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;

/** Field rules. Each returns an error message or null, and a normaliser for the clean value. */
const FIELD_RULES = {
  eventCode: {
    check: (v) => (isNonEmptyString(v) ? null : 'Event code is required'),
    clean: (v) => v.trim().toUpperCase(),
  },
  name: { check: (v) => (isNonEmptyString(v) ? null : 'Name is required'), clean: (v) => v.trim() },
  venue: { check: (v) => (isNonEmptyString(v) ? null : 'Venue is required'), clean: (v) => v.trim() },
  category: {
    check: (v) => (CATEGORIES.includes(v) ? null : `Category must be one of: ${CATEGORIES.join(', ')}`),
    clean: (v) => v,
  },
  dateTime: { check: (v) => (parseDate(v) ? null : 'A valid date and time is required'), clean: (v) => parseDate(v) },
  ticketPrice: {
    check: (v) => (isFiniteNumber(v) && v >= 0 ? null : 'Ticket price must be a number of 0 or more'),
    clean: (v) => v,
  },
  seatsAvailable: {
    check: (v) => (isInteger(v) && v >= 0 ? null : 'Seats available must be a whole number of 0 or more'),
    clean: (v) => v,
  },
};

/**
 * Validates event input. With partial=true only supplied fields are checked
 * (used by update); otherwise every field is required (used by create).
 */
function validateEvent(input = {}, { partial = false } = {}) {
  const errors = {};
  const clean = {};
  for (const [field, rule] of Object.entries(FIELD_RULES)) {
    const value = input[field];
    if (partial && value === undefined) continue;
    const message = rule.check(value);
    if (message) errors[field] = message;
    else clean[field] = rule.clean(value);
  }
  if (Object.keys(errors).length) throw new AppError('Validation failed', 400, errors);
  return clean;
}

const duplicateCode = () => new AppError('An event with this event code already exists', 409);

/** Escapes user text so it is matched literally inside a RegExp. */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function parsePagination({ page, limit } = {}) {
  const p = page === undefined ? 1 : Number(page);
  const l = limit === undefined ? DEFAULT_LIMIT : Number(limit);
  if (!Number.isInteger(p) || p < 1) throw new AppError('page must be a positive integer', 400);
  if (!Number.isInteger(l) || l < 1) throw new AppError('limit must be a positive integer', 400);
  return { page: p, limit: Math.min(l, MAX_LIMIT) };
}

const MAX_ATTEMPTS = 5;
const unsold = (event) => event.seatsAvailable + (event.seatsHeld || 0);

/** Cancels the newest holds, whole, until no more than `allowed` seats are held. */
async function revokeNewest(eventId, allowed) {
  const holds = await reservationRepository.findHeld({ event: eventId });
  let held = holds.reduce((sum, h) => sum + h.tickets, 0);
  for (const hold of holds) {
    if (held <= allowed) break;
    if (await revokeHold(hold._id, REVOKE_REASONS.reduced)) held -= hold.tickets;
  }
}

/**
 * Saves an edit that changes the seat count. The admin's number covers every
 * unsold seat, held ones included, so the check and the write must agree on how
 * many are held: if that changes in between, try again.
 */
async function updateSeats(id, data, cancelHolds) {
  const total = data.seatsAvailable;
  await releaseExpired(id);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const before = await eventRepository.findById(id);
    if (!before) return {};
    const held = before.seatsHeld || 0;
    if (total < held) {
      if (cancelHolds !== true) {
        const holders = (await reservationRepository.findHeld({ event: id })).length;
        throw new AppError(`${held} seat${held === 1 ? ' is' : 's are'} currently held`, 409, { heldSeats: held, holders });
      }
      await revokeNewest(id, total);
      continue;
    }
    const event = await eventRepository.updateById(
      id,
      { ...data, seatsAvailable: total - held },
      { seatsHeld: held === 0 ? { $in: [0, null] } : held },
    );
    if (event) return { before, event };
  }
  throw new AppError('Seats are changing quickly. Please try again', 409);
}

const withPaging = ({ events, total }, { page, limit }) => ({
  events,
  total,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

export const eventService = {
  async create(input) {
    const data = validateEvent(input);
    if (await eventRepository.findByCode(data.eventCode)) throw duplicateCode();
    try {
      const event = await eventRepository.create(data);
      await notificationService.eventAdded(event);
      return event;
    } catch (err) {
      if (err.code === 11000) throw duplicateCode(); // lost a race with another request
      throw err;
    }
  },

  async list(query) {
    const paging = parsePagination(query);
    const result = await eventRepository.find({ dateTime: { $gte: new Date() } }, paging);
    return withPaging(result, paging);
  },

  /** Upcoming events filtered by name, venue, category, date range and price range. */
  async search(query = {}) {
    const paging = parsePagination(query);
    const filter = { dateTime: { $gte: new Date() } };

    if (query.q) filter.name = new RegExp(escapeRegex(String(query.q)), 'i');
    if (query.venue) filter.venue = new RegExp(escapeRegex(String(query.venue)), 'i');
    if (query.category) {
      if (!CATEGORIES.includes(query.category)) throw new AppError('Unknown category', 400);
      filter.category = query.category;
    }

    for (const [key, op] of [['from', '$gte'], ['to', '$lte']]) {
      if (query[key] === undefined) continue;
      const date = parseDate(query[key]);
      if (!date) throw new AppError(`${key} must be a valid date`, 400);
      filter.dateTime = { ...filter.dateTime, [op]: date };
    }

    for (const [key, op] of [['minPrice', '$gte'], ['maxPrice', '$lte']]) {
      if (query[key] === undefined || query[key] === '') continue;
      const n = Number(query[key]);
      if (!Number.isFinite(n) || n < 0) throw new AppError(`${key} must be a non-negative number`, 400);
      filter.ticketPrice = { ...filter.ticketPrice, [op]: n };
    }

    return withPaging(await eventRepository.find(filter, paging), paging);
  },

  async update(id, input) {
    assertObjectId(id, 'event id');
    const data = validateEvent(input, { partial: true });
    if (data.eventCode) {
      const existing = await eventRepository.findByCode(data.eventCode);
      if (existing && existing.id !== id) throw duplicateCode();
    }
    try {
      const { before, event } =
        data.seatsAvailable === undefined
          ? { event: await eventRepository.updateById(id, data) }
          : await updateSeats(id, data, input.cancelHolds);
      if (!event) throw new AppError('Event not found', 404);
      const added = before ? unsold(event) - unsold(before) : 0;
      if (added > 0) await notificationService.seatsAdded(event, added);
      return event;
    } catch (err) {
      if (err.code === 11000) throw duplicateCode();
      throw err;
    }
  },

  async remove(id) {
    assertObjectId(id, 'event id');
    const existing = await eventRepository.findById(id);
    if (!existing) throw new AppError('Event not found', 404);
    const upcoming = existing.dateTime > new Date();
    if (upcoming && (await bookingRepository.hasConfirmedForEvent(id))) {
      throw new AppError('This event has confirmed bookings. Cancel them before deleting the event', 409);
    }
    for (const hold of await reservationRepository.findHeld({ event: id })) {
      await revokeHold(hold._id, REVOKE_REASONS.deleted);
    }
    const event = await eventRepository.deleteById(id);
    if (!event) throw new AppError('Event not found', 404);
  },

  /** Admin: increases seats by a positive whole number. */
  async addSeats(id, seats) {
    assertObjectId(id, 'event id');
    if (!isInteger(seats) || seats < 1) {
      throw new AppError('Validation failed', 400, { seats: 'Seats must be a whole number of at least 1' });
    }
    const event = await eventRepository.addSeats(id, seats);
    if (!event) throw new AppError('Event not found', 404);
    await notificationService.seatsAdded(event, seats);
    return event;
  },
};
