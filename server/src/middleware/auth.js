import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';

/** Requires a valid "Authorization: Bearer <jwt>" header and sets req.user = { id, role }. */
export function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication required', 401));
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    return next(new AppError(message, 401));
  }
}

/** Restricts a route to the given roles. Must run after authenticate. */
export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new AppError('You do not have permission to do this', 403));
