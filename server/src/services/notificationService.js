import { notificationRepository } from '../repositories/notificationRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { NOTIFICATION_TYPES } from '../models/Notification.js';
import { notificationBus } from '../realtime/notificationBus.js';
import { AppError } from '../utils/AppError.js';

const PAGE_SIZE = 20;

const toView = (n, event, readAt) => ({
  id: n.id,
  type: n.type,
  message: n.message,
  eventName: event.name,
  createdAt: n.createdAt,
  read: n.createdAt <= readAt,
});

/**
 * Stores and broadcasts a notification. Never throws: a notification problem
 * must not make the admin's (already successful) change look like a failure.
 */
async function publish(type, event, message) {
  if (event.dateTime <= new Date()) return;
  try {
    const n = await notificationRepository.create({ type, message, event: event.id });
    notificationBus.emit('notification', toView(n, event, new Date(0)));
  } catch (err) {
    console.error('Could not publish notification', err);
  }
}

async function requireUser(userId) {
  const user = await userRepository.findById(userId);
  if (!user) throw new AppError('User not found', 401);
  return user;
}

export const notificationService = {
  eventAdded: (event) => publish(NOTIFICATION_TYPES.EVENT_ADDED, event, `New event: ${event.name}`),

  seatsAdded: (event, seats) =>
    publish(NOTIFICATION_TYPES.SEATS_ADDED, event, `${seats} seat${seats === 1 ? '' : 's'} added to ${event.name}`),

  /** Latest notifications since the user joined, for events that can still be booked. */
  async list(userId) {
    const user = await requireUser(userId);
    const readAt = user.notificationsReadAt || new Date(0);
    const found = await notificationRepository.findSince(user.createdAt, PAGE_SIZE);
    const now = new Date();
    const notifications = found
      .filter((n) => n.event && n.event.dateTime > now)
      .map((n) => toView(n, n.event, readAt));
    return { notifications, unread: notifications.filter((n) => !n.read).length };
  },

  async markRead(userId) {
    const user = await requireUser(userId);
    await userRepository.setNotificationsReadAt(user.id, new Date());
  },
};
