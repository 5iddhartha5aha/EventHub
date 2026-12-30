import mongoose from 'mongoose';

export const CATEGORIES = Object.freeze(['concert', 'conference', 'sports', 'theatre', 'other']);

const eventSchema = new mongoose.Schema(
  {
    // Stored upper-case so "rock-01" and "ROCK-01" are the same code.
    eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    dateTime: { type: Date, required: true, index: true },
    ticketPrice: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0, validate: Number.isInteger },
    // Seats in active reservations. Unsold seats = seatsAvailable + seatsHeld.
    seatsHeld: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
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

export const Event = mongoose.model('Event', eventSchema);
