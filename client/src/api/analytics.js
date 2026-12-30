import { request } from './client.js';

export const analyticsApi = {
  // Days are grouped in the admin's own time zone.
  get: (days) => request(`/admin/analytics?${new URLSearchParams({ days, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })}`),
};
