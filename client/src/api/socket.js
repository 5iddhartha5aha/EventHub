import { io } from 'socket.io-client';
import { TOKEN_KEY } from './client.js';

/** An authenticated socket to the API's origin (same origin in dev, via the Vite proxy). */
export function connectSocket() {
  const origin = new URL(import.meta.env.VITE_API_URL || '/api', window.location.origin).origin;
  return io(origin, { auth: { token: localStorage.getItem(TOKEN_KEY) } });
}
