import { analyticsRepository } from '../repositories/analyticsRepository.js';
import { BOOKING_STATUS } from '../models/Booking.js';
import { AppError } from '../utils/AppError.js';
import { money } from '../utils/money.js';

const RANGES = [7, 30, 90];
const LOW_SEATS = 20;
const DAY = 24 * 60 * 60 * 1000;

function parseRange(value = '30') {
  const days = Number(value);
  if (!RANGES.includes(days)) throw new AppError(`days must be one of ${RANGES.join(', ')}`, 400);
  return days;
}

/** "YYYY-MM-DD" for a date as seen in the time zone; rejects unknown zones. */
function dayFormatter(timezone) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone });
  } catch {
    throw new AppError('Unknown time zone', 400);
  }
}

/** The last `count` calendar days, oldest first. */
function calendarDays(today, count) {
  const end = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => new Date(end - (count - 1 - i) * DAY).toISOString().slice(0, 10));
}

const figures = (row) => ({ revenue: money(row?.revenue || 0), tickets: row?.tickets || 0 });

export const analyticsService = {
  async overview({ days: range, tz = 'UTC' } = {}) {
    const days = parseRange(range);
    const formatter = dayFormatter(tz);
    const now = new Date();
    const dates = calendarDays(formatter.format(now), days);

    const [stats, upcomingEvents, low] = await Promise.all([
      analyticsRepository.bookingStats({
        since: new Date(now.getTime() - (days + 2) * DAY),
        firstDay: dates[0],
        lastDay: dates[dates.length - 1],
        timezone: tz,
      }),
      analyticsRepository.countUpcoming(now),
      analyticsRepository.findRunningLow(now, LOW_SEATS, 5),
    ]);

    const status = Object.fromEntries(stats.byStatus.map((row) => [row._id, row]));
    const confirmed = status[BOOKING_STATUS.CONFIRMED];
    const cancelled = status[BOOKING_STATUS.CANCELLED]?.count || 0;
    const bookings = confirmed?.count || 0;
    const byDate = new Map(stats.byDay.map((row) => [row._id, row]));

    const sold = await analyticsRepository.ticketsSold(stats.byEvent.map((row) => row._id));
    const soldById = new Map(sold.map((row) => [String(row._id), row.tickets]));

    return {
      days,
      summary: {
        ...figures(confirmed),
        bookings,
        cancellationRate: cancelled ? cancelled / (bookings + cancelled) : 0,
        upcomingEvents,
      },
      byDay: dates.map((date) => ({ date, ...figures(byDate.get(date)) })),
      byCategory: stats.byCategory.map((row) => ({ category: row._id, ...figures(row) })),
      topEvents: stats.byEvent.map((row) => {
        const total = soldById.get(String(row._id));
        return {
          id: String(row._id),
          name: row.event.name,
          ...figures(row),
          fillRate: total / (total + row.event.seatsAvailable + (row.event.seatsHeld || 0)),
        };
      }),
      runningLow: low.map((e) => ({ id: e.id, name: e.name, dateTime: e.dateTime, seatsAvailable: e.seatsAvailable })),
    };
  },
};
