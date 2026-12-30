import mongoose from 'mongoose';

export const BOOKING_STATUS = Object.freeze({ CONFIRMED: 'confirmed', CANCELLED: 'cancelled' });

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: { type: Number, required: true, min: 1, validate: Number.isInteger },
    // Price per ticket at the time of booking multiplied by the number of tickets.
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: Object.values(BOOKING_STATUS), default: BOOKING_STATUS.CONFIRMED },
    cancelledAt: { type: Date },
  },
  {
    toJSON: {
      versionKey: false,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

export const Booking = mongoose.model('Booking', bookingSchema);
