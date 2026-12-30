import mongoose from 'mongoose';

export const HOLD_STATUS = Object.freeze({
  HELD: 'held',
  CONFIRMED: 'confirmed',
  RELEASED: 'released',
  EXPIRED: 'expired',
  REVOKED: 'revoked', // cancelled by an admin's change
});

const reservationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    eventName: { type: String, required: true }, // kept for notices after an event is deleted
    tickets: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    expiresAt: { type: Date, required: true },
    status: { type: String, enum: Object.values(HOLD_STATUS), default: HOLD_STATUS.HELD },
    message: { type: String }, // why it was revoked
    noticeSeen: { type: Boolean, default: false },
    // Set when no longer held; only closed documents are ever cleaned up.
    closedAt: { type: Date, expires: 24 * 60 * 60 },
  },
  { timestamps: true },
);

// At most one active hold per user per event.
reservationSchema.index({ user: 1, event: 1 }, { unique: true, partialFilterExpression: { status: HOLD_STATUS.HELD } });

export const Reservation = mongoose.model('Reservation', reservationSchema);
