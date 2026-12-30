import { request } from './client.js';

export const authApi = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  google: (body) => request('/auth/google', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
};

export const eventsApi = {
  list: (params) => request('/events', { params }),
  search: (params) => request('/events/search', { params }),
  create: (body) => request('/events', { method: 'POST', body }),
  update: (id, body) => request(`/events/${id}`, { method: 'PUT', body }),
  remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) => request(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id, tickets) => request(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
};

export const bookingsApi = {
  mine: () => request('/bookings/me'),
  cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'POST' }),
};
