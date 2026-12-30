import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { notificationBus } from './notificationBus.js';
import { ROLES } from '../models/User.js';

const AUDIENCE = 'users';

/** Adds Socket.IO to the HTTP server and pushes notifications to signed-in users. */
export function attachRealtime(httpServer) {
  const io = new Server(httpServer, { cors: { origin: process.env.CLIENT_ORIGIN || true } });

  // Same JWT as the REST API, sent in the handshake.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.data.user = jwt.verify(token, process.env.JWT_SECRET);
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { role, exp } = socket.data.user;
    if (role === ROLES.USER) socket.join(AUDIENCE);
    socket.join(`user:${socket.data.user.sub}`); // for messages meant for one person
    if (exp) {
      // A connection must not outlive the token that opened it.
      const timer = setTimeout(() => socket.disconnect(true), Math.min(exp * 1000 - Date.now(), 2 ** 31 - 1));
      socket.on('disconnect', () => clearTimeout(timer));
    }
  });

  const push = (notification) => io.to(AUDIENCE).emit('notification', notification);
  const tellUser = ({ userId, ...cancellation }) => io.to(`user:${userId}`).emit('reservation-cancelled', cancellation);
  notificationBus.on('notification', push);
  notificationBus.on('reservation-cancelled', tellUser);
  httpServer.on('close', () => {
    notificationBus.off('notification', push);
    notificationBus.off('reservation-cancelled', tellUser);
  });

  return io;
}
