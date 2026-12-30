import 'dotenv/config';
import { createServer } from 'node:http';
import { releaseExpired } from './services/holds.js';
import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { createRedis, whenReady } from './config/redis.js';
import { attachRealtime } from './realtime/socket.js';

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

await connectDb();
console.log('Connected to MongoDB');
const redis = createRedis();
if (redis && !(await whenReady(redis))) console.warn('Redis is not ready yet; starting anyway');
const app = createApp({ redis });
// Azure and similar hosts sit behind a proxy; trust it so rate limiting sees real client IPs.
app.set('trust proxy', 1);
const server = createServer(app);
attachRealtime(server);
server.listen(PORT, () => console.log(`API listening on port ${PORT}`));

// Seats from abandoned reservations go back on sale.
setInterval(() => releaseExpired().catch((err) => console.error('Could not release expired holds', err)), 30 * 1000).unref();
