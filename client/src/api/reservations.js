import { request } from './client.js';

/** Turns the server's "seconds left" into a moment on this device's clock. */
const withDeadline = ({ secondsLeft, ...reservation }) => ({ ...reservation, deadline: Date.now() + secondsLeft * 1000 });

export const reservationsApi = {
  async mine() {
    const { reservations, notices } = await request('/reservations/me');
    return { reservations: reservations.map(withDeadline), notices };
  },
  async reserve(eventId, tickets) {
    const { reservation } = await request(`/events/${eventId}/reserve`, { method: 'POST', body: { tickets } });
    return withDeadline(reservation);
  },
  confirm: (id) => request(`/reservations/${id}/confirm`, { method: 'POST' }),
  release: (id) => request(`/reservations/${id}`, { method: 'DELETE' }),
};
