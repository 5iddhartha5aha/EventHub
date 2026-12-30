import { notificationService } from '../services/notificationService.js';

export const notificationController = {
  list: async (req, res) => res.json(await notificationService.list(req.user.id)),
  markRead: async (req, res) => {
    await notificationService.markRead(req.user.id);
    res.json({ unread: 0 });
  },
};
