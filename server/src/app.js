import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import { createRateLimiters, limit } from './middleware/rateLimiters.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { clientSecurityHeaders, serveClient } from './middleware/serveClient.js';

/**
 * Builds the Express app (separate from server start-up so tests can import it).
 * @param {{limits?: object, redis?: {call: Function}, clientDist?: string}} [options]
 *   rate limit overrides and store, and the built web app to serve (unset: API only)
 */
export function createApp({ limits, redis, clientDist = process.env.CLIENT_DIST } = {}) {
  const app = express();
  app.locals.limiters = createRateLimiters({ limits, redis });

  app.use(clientDist ? clientSecurityHeaders(clientDist) : helmet());
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
  app.use(express.json({ limit: '100kb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api', limit('general')); // the health check above is exempt
  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/admin', adminRoutes);

  if (clientDist) app.use(serveClient(clientDist));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
