import { Event } from '../models/Event.js';

/** Data-access for events. Contains no business rules. */
export const eventRepository = {
  create: (data) => Event.create(data),
  findById: (id) => Event.findById(id),
  findByCode: (eventCode) => Event.findOne({ eventCode }),
  updateById: (id, data, filter = {}) =>
    Event.findOneAndUpdate({ ...filter, _id: id }, data, { returnDocument: 'after', runValidators: true }),
  deleteById: (id) => Event.findByIdAndDelete(id),

  /** Atomically adds seats; returns the updated event or null. */
  addSeats: (id, seats) => Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, { returnDocument: 'after' }),

  /** Paginated query, soonest first. */
  async find(filter, { page, limit }) {
    const [events, total] = await Promise.all([
      Event.find(filter).sort({ dateTime: 1, _id: 1 }).skip((page - 1) * limit).limit(limit),
      Event.countDocuments(filter),
    ]);
    return { events, total };
  },
};

/**
 * Atomically takes seats for a booking. The filter makes the check and the
 * decrement a single operation, so two requests can never take the same seat.
 * Returns the updated event, or null when the event is missing, has started
 * or does not have enough seats.
 */
eventRepository.reserveSeats = (id, count, now = new Date()) =>
  Event.findOneAndUpdate(
    { _id: id, dateTime: { $gt: now }, seatsAvailable: { $gte: count } },
    { $inc: { seatsAvailable: -count } },
    { returnDocument: 'after' },
  );

/** Atomically moves seats from available to held; null if that is not possible. */
eventRepository.holdSeats = (id, count, now = new Date()) =>
  Event.findOneAndUpdate(
    { _id: id, dateTime: { $gt: now }, seatsAvailable: { $gte: count } },
    { $inc: { seatsAvailable: -count, seatsHeld: count } },
    { returnDocument: 'after' },
  );

eventRepository.releaseSeats = (id, count) =>
  Event.updateOne({ _id: id }, { $inc: { seatsAvailable: count, seatsHeld: -count } });

/** Held seats became a booking. */
eventRepository.consumeHeld = (id, count) => Event.updateOne({ _id: id }, { $inc: { seatsHeld: -count } });
