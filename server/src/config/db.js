import mongoose from 'mongoose';

/** Connects to MongoDB (Atlas in production). Fails fast if the URI is missing. */
export async function connectDb(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  await mongoose.connect(uri);
  return mongoose.connection;
}
