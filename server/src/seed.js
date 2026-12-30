import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDb } from './config/db.js';
import { User } from './models/User.js';
import { Event } from './models/Event.js';
import { Booking } from './models/Booking.js';

const DAY = 24 * 60 * 60 * 1000;
const inDays = (d, hour = 19) => {
  const date = new Date(Date.now() + d * DAY);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const ADMIN = {
  name: 'Admin',
  email: process.env.SEED_ADMIN_EMAIL || 'admin@eventhub.test',
  password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
};
const DEMO_USER = { name: 'Demo User', email: 'user@eventhub.test', password: 'User@12345' };

const EVENTS = [
  { eventCode: 'CON-001', name: 'Neon Nights Live', venue: 'Skyline Arena, Mumbai', category: 'concert', dateTime: inDays(6), ticketPrice: 1499, seatsAvailable: 240 },
  { eventCode: 'CON-002', name: 'Acoustic Evenings', venue: 'The Blue Room, Pune', category: 'concert', dateTime: inDays(12, 20), ticketPrice: 799, seatsAvailable: 80 },
  { eventCode: 'CNF-001', name: 'DevSummit 2027', venue: 'Convention Centre, Bengaluru', category: 'conference', dateTime: inDays(21, 9), ticketPrice: 4999, seatsAvailable: 500 },
  { eventCode: 'CNF-002', name: 'Product Leaders Meetup', venue: 'WeWork Galaxy, Hyderabad', category: 'conference', dateTime: inDays(9, 10), ticketPrice: 1999, seatsAvailable: 120 },
  { eventCode: 'SPT-001', name: 'City Derby: Final', venue: 'Eastside Stadium, Kolkata', category: 'sports', dateTime: inDays(14, 17), ticketPrice: 899, seatsAvailable: 1000 },
  { eventCode: 'SPT-002', name: 'Marathon Expo Day', venue: 'Marine Drive, Mumbai', category: 'sports', dateTime: inDays(30, 6), ticketPrice: 299, seatsAvailable: 300 },
  { eventCode: 'THR-001', name: 'The Last Monsoon (Play)', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', dateTime: inDays(4, 20), ticketPrice: 599, seatsAvailable: 60 },
  { eventCode: 'THR-002', name: 'Stand-up Saturdays', venue: 'Laugh Factory, Delhi', category: 'theatre', dateTime: inDays(8, 21), ticketPrice: 699, seatsAvailable: 5 },
  { eventCode: 'OTH-001', name: 'Street Food Festival', venue: 'Central Park, Chennai', category: 'other', dateTime: inDays(18, 12), ticketPrice: 199, seatsAvailable: 800 },
  { eventCode: 'THR-003', name: 'Sold Out Showcase', venue: 'Opera House, Mumbai', category: 'theatre', dateTime: inDays(10, 19), ticketPrice: 1299, seatsAvailable: 0 },
];

async function upsertUser({ name, email, password }, role) {
  const passwordHash = await bcrypt.hash(password, 10);
  await User.findOneAndUpdate({ email }, { name, email, passwordHash, role }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
}

async function seed() {
  await connectDb();
  await upsertUser(ADMIN, 'admin');
  await upsertUser(DEMO_USER, 'user');

  // Idempotent: re-running refreshes dates/prices without creating duplicates.
  for (const event of EVENTS) {
    await Event.findOneAndUpdate({ eventCode: event.eventCode }, event, { upsert: true, setDefaultsOnInsert: true });
  }
  await Booking.syncIndexes();

  console.log(`Seeded ${EVENTS.length} events.`);
  console.log(`Admin:  ${ADMIN.email} / ${ADMIN.password}`);
  console.log(`User:   ${DEMO_USER.email} / ${DEMO_USER.password}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
