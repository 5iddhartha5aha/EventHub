import { Reservation, HOLD_STATUS } from '../models/Reservation.js';

export const reservationRepository = {
  create: (data) => Reservation.create(data),
  findById: (id) => Reservation.findById(id),
  findHeld: (filter) => Reservation.find({ ...filter, status: HOLD_STATUS.HELD }).sort({ createdAt: -1, _id: -1 }),
  findUnseenNotices: (user) => Reservation.find({ user, status: HOLD_STATUS.REVOKED, noticeSeen: false }),
  markSeen: (ids) => Reservation.updateMany({ _id: { $in: ids } }, { noticeSeen: true }),

  /**
   * Atomically moves a reservation out of "held". Only one caller can win, so
   * its seats can never be returned or booked twice. Returns null to losers.
   */
  close: (filter, status, extra = {}) =>
    Reservation.findOneAndUpdate(
      { ...filter, status: HOLD_STATUS.HELD },
      { status, closedAt: new Date(), ...extra },
      { returnDocument: 'after' },
    ),

  reopen: (id) => Reservation.updateOne({ _id: id }, { status: HOLD_STATUS.HELD, $unset: { closedAt: 1 } }),
};
