import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/index.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { EmptyState, ErrorBanner, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { categoryMeta } from '../utils/categories.js';
import { formatDate, formatPrice, formatTime } from '../utils/format.js';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'cancelled', label: 'Cancelled' },
];

function StatusBadge({ status }) {
  const styles = status === 'confirmed'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${styles}`}>{status}</span>;
}

export default function MyBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [toCancel, setToCancel] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setBookings((await bookingsApi.mine()).bookings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const confirmCancel = async () => {
    try {
      await bookingsApi.cancel(toCancel.id);
      toast.success('Booking cancelled. Your seats were released.');
    } catch (err) {
      toast.error(err.message);
    }
    setToCancel(null);
    load();
  };

  const visible = bookings.filter((b) => filter === 'all' || b.status === filter);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">My Bookings</h1>
      <p className="mt-1 text-slate-500">Your tickets and booking history.</p>

      <div className="mt-6 flex gap-2" role="group" aria-label="Filter bookings">
        {FILTERS.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${filter === f.id ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'}`}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {error && <ErrorBanner message={error} onRetry={load} />}
        {loading && <div className="grid place-items-center py-16 text-violet-600"><Spinner className="size-8" /></div>}

        {!loading && !error && visible.length === 0 && (
          <EmptyState icon={Ticket} title={bookings.length ? 'Nothing here' : 'No bookings yet'}>
            {bookings.length ? 'No bookings match this filter.' : <>Find an event you love on the <Link to="/" className="font-semibold text-violet-600 underline">events page</Link>.</>}
          </EmptyState>
        )}

        {!loading && visible.map((b) => {
          const ev = b.event;
          const meta = categoryMeta(ev?.category);
          return (
            <article key={b.id} className={`card flex flex-col overflow-hidden sm:flex-row ${b.status === 'cancelled' ? 'opacity-75' : ''}`}>
              <div className={`flex items-center justify-center bg-gradient-to-br ${meta.gradient} p-5 sm:w-32`}><meta.icon className="size-10 text-white/90" aria-hidden="true" /></div>
              <div className="flex flex-1 flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{ev?.name || 'Event no longer available'}</h2>
                    <StatusBadge status={b.status} />
                  </div>
                  {ev && (
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" />{formatDate(ev.dateTime)}, {formatTime(ev.dateTime)}</span>
                      <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" />{ev.venue}</span>
                    </p>
                  )}
                  <p className="text-sm">
                    <strong>{b.tickets}</strong> ticket{b.tickets > 1 ? 's' : ''} · <strong>{formatPrice(b.totalPrice)}</strong>
                    <span className="text-slate-400"> · booked {formatDate(b.bookedAt)}</span>
                  </p>
                </div>
                {b.cancellable && <button className="btn-secondary !text-rose-600 hover:!bg-rose-50 dark:hover:!bg-rose-500/10" onClick={() => setToCancel(b)}>Cancel</button>}
              </div>
            </article>
          );
        })}
      </div>

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`${toCancel.tickets} ticket${toCancel.tickets > 1 ? 's' : ''} for ${toCancel.event?.name} will be cancelled and the seats released. This can't be undone.`}
          confirmLabel="Yes, cancel booking"
          onConfirm={confirmCancel}
          onClose={() => setToCancel(null)}
        />
      )}
    </main>
  );
}
