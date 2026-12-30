import { request } from './client.js';

export const notificationsApi = {
  list: () => request('/notifications'),
  markRead: () => request('/notifications/read', { method: 'POST' }),
};
