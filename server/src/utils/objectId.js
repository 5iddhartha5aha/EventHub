import mongoose from 'mongoose';
import { AppError } from './AppError.js';

/** Throws a 400 when the value is not a valid MongoDB ObjectId. */
export function assertObjectId(id, label = 'id') {
  if (!mongoose.isValidObjectId(id) || String(id).length !== 24) {
    throw new AppError(`Invalid ${label}`, 400);
  }
}
