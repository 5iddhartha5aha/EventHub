import { CalendarDays, Clock, MapPin, Users } from 'lucide-react';
import { categoryMeta } from '../utils/categories.js';
import { formatDate, formatPrice, formatTime } from '../utils/format.js';
import { getBookingState, isAlmostFull } from '../utils/eventStatus.js';

/** One event in the grid. The Book button is disabled when sold out or already started. */
export default function EventCard({ event, onBook, held = false }) {
  const meta = categoryMeta(event.category);
  const Icon = meta.icon;
  const state = getBookingState(event);
  // Someone holding seats can finish, even if none are left for others.
  const canBook = state.canBook || (held && new Date(event.dateTime) > new Date());
  const label = held && canBook ? 'Resume booking' : canBook ? 'Book' : state.reason;

  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-500/10">
      <div className={`relative flex h-28 items-end bg-gradient-to-br ${meta.gradient} p-4`}>
        <Icon className="absolute right-4 top-4 size-14 text-white/25 transition group-hover:scale-110" aria-hidden="true" />
        <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-800">{meta.label}</span>
        <span className="absolute left-4 top-4 rounded-md bg-black/25 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-white backdrop-blur">{event.eventCode}</span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-bold leading-snug">{event.name}</h3>

        <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <li className="flex items-center gap-2"><CalendarDays className="size-4 shrink-0 text-violet-500" />{formatDate(event.dateTime)}</li>
          <li className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-violet-500" />{formatTime(event.dateTime)}</li>
          <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0 text-violet-500" /><span className="truncate">{event.venue}</span></li>
          <li className="flex items-center gap-2">
            <Users className="size-4 shrink-0 text-violet-500" />
            {event.seatsAvailable > 0 ? (
              <span className={isAlmostFull(event) ? 'font-semibold text-orange-600 dark:text-orange-400' : ''}>
                {event.seatsAvailable} seats left{isAlmostFull(event) ? ' · almost full' : ''}
              </span>
            ) : (
              <span className="font-semibold text-rose-600 dark:text-rose-400">No seats left</span>
            )}
          </li>
        </ul>

        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <div>
            <p className="text-xs text-slate-500">per ticket</p>
            <p className="text-xl font-extrabold">{formatPrice(event.ticketPrice)}</p>
          </div>
          <button className="btn-primary" disabled={!canBook} onClick={() => onBook(event)} aria-label={held && canBook ? `Resume booking ${event.name}` : `Book ${event.name}`}>
            {label}
          </button>
        </div>
      </div>
    </article>
  );
}
