import { Notification } from '../models/Notification.js';

export const notificationRepository = {
  create: (data) => Notification.create(data),
  findSince: (since, limit) =>
    Notification.find({ createdAt: { $gte: since } }).sort({ createdAt: -1, _id: -1 }).limit(limit).populate('event'),
};
