import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = Object.freeze({ EVENT_ADDED: 'event_added', SEATS_ADDED: 'seats_added' });
const KEEP_SECONDS = 30 * 24 * 60 * 60;

// One document per change (not per user); "unread" is derived from User.notificationsReadAt.
const notificationSchema = new mongoose.Schema({
  type: { type: String, required: true, enum: Object.values(NOTIFICATION_TYPES) },
  message: { type: String, required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  createdAt: { type: Date, default: Date.now, expires: KEEP_SECONDS },
});

export const Notification = mongoose.model('Notification', notificationSchema);
