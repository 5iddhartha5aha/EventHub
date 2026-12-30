import { Booking, BOOKING_STATUS } from '../models/Booking.js';
import { Event } from '../models/Event.js';

const CONFIRMED = { $match: { status: BOOKING_STATUS.CONFIRMED } };
const totals = { revenue: { $sum: '$totalPrice' }, tickets: { $sum: '$tickets' } };

export const analyticsRepository = {
  /**
   * Summarises bookings made between two calendar days ("YYYY-MM-DD") in a time zone.
   * `since` is a looser bound that lets MongoDB skip old documents early.
   */
  async bookingStats({ since, firstDay, lastDay, timezone }) {
    const [result] = await Booking.aggregate([
      { $match: { bookedAt: { $gte: since } } },
      { $addFields: { day: { $dateToString: { format: '%Y-%m-%d', date: '$bookedAt', timezone } } } },
      { $match: { day: { $gte: firstDay, $lte: lastDay } } },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 }, ...totals } }],
          byDay: [CONFIRMED, { $group: { _id: '$day', ...totals } }],
          byCategory: [
            CONFIRMED,
            { $lookup: { from: Event.collection.name, localField: 'event', foreignField: '_id', as: 'event' } },
            { $group: { _id: { $ifNull: [{ $first: '$event.category' }, 'deleted'] }, ...totals } },
            { $sort: { revenue: -1, _id: 1 } },
          ],
          byEvent: [
            CONFIRMED,
            { $group: { _id: '$event', ...totals } },
            { $lookup: { from: Event.collection.name, localField: '_id', foreignField: '_id', as: 'event' } },
            { $unwind: '$event' }, // drops deleted events
            { $sort: { tickets: -1, revenue: -1, _id: 1 } },
            { $limit: 5 },
          ],
        },
      },
    ]);
    return result;
  },

  /** All-time confirmed tickets for the given events. */
  ticketsSold: (eventIds) =>
    Booking.aggregate([
      { $match: { event: { $in: eventIds }, status: BOOKING_STATUS.CONFIRMED } },
      { $group: { _id: '$event', tickets: { $sum: '$tickets' } } },
    ]),

  countUpcoming: (now) => Event.countDocuments({ dateTime: { $gt: now } }),

  findRunningLow: (now, maxSeats, limit) =>
    Event.find({ dateTime: { $gt: now }, seatsAvailable: { $lte: maxSeats } })
      .sort({ seatsAvailable: 1, dateTime: 1 })
      .limit(limit),
};
