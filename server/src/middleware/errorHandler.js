import { AppError } from '../utils/AppError.js';

/** Builds the standard error body: { error: { message, details? } }. */
const body = (message, details) => ({ error: details ? { message, details } : { message } });

/** Not-found handler for unmatched routes. */
export function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Central error handler. Known errors keep their message; anything unexpected
 * is logged and replaced with a generic 500 so internals never leak.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(body(err.message, err.details));
  }

  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.fromEntries(
      Object.entries(err.errors).map(([field, e]) => [field, e.message]),
    );
    return res.status(400).json(body('Validation failed', details));
  }

  if (err.name === 'CastError') {
    return res.status(400).json(body(`Invalid value for ${err.path}`));
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json(body(`A record with this ${field} already exists`));
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json(body('Malformed JSON body'));
  }

  if (process.env.NODE_ENV !== 'test') console.error(err);
  return res.status(500).json(body('Internal server error'));
}
