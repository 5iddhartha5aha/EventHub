import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarX2, Sparkles } from 'lucide-react';
import { eventsApi } from '../api/index.js';
import { reservationsApi } from '../api/reservations.js';
import { useToast } from '../context/ToastContext.jsx';
import EventCard from '../components/EventCard.jsx';
import BookingModal from '../components/BookingModal.jsx';
import FilterPanel, { EMPTY_FILTERS, hasActiveFilters } from '../components/FilterPanel.jsx';
import { EmptyState, ErrorBanner, EventCardSkeleton, Pagination } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const PAGE_SIZE = 9;

/** Turns the UI filters into API query params (dates become full-day ISO ranges). */
export function toSearchParams(filters, page) {
  const params = { page, limit: PAGE_SIZE, q: filters.q.trim(), venue: filters.venue.trim(), category: filters.category, minPrice: filters.minPrice, maxPrice: filters.maxPrice };
  if (filters.from) params.from = new Date(`${filters.from}T00:00:00`).toISOString();
  if (filters.to) params.to = new Date(`${filters.to}T23:59:59.999`).toISOString();
  return params;
}

export default function HomePage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const linkedName = searchParams.get('q') || '';
  const [filters, setFilters] = useState(() => ({ ...EMPTY_FILTERS, q: linkedName }));
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ events: [], total: 0, totalPages: 1, loading: true, error: '' });
  const [selected, setSelected] = useState(null);
  const [holds, setHolds] = useState({});
  const toast = useToast();
  const requestId = useRef(0);

  /** The user's held seats by event, and any cancellations they haven't heard about. */
  const loadHolds = useCallback(async () => {
    try {
      const { reservations, notices } = await reservationsApi.mine();
      setHolds(Object.fromEntries(reservations.map((r) => [r.eventId, r])));
      notices.forEach((n) => toast.error(`${n.eventName}: ${n.message}`));
    } catch {
      // Browsing still works without this.
    }
  }, [toast]);

  useEffect(() => { loadHolds(); }, [loadHolds]);

  const load = useCallback(async () => {
    const id = ++requestId.current; // ignore out-of-order responses while typing
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const params = toSearchParams(filters, page);
      const data = await (hasActiveFilters(filters) ? eventsApi.search(params) : eventsApi.list(params));
      if (id === requestId.current) setState({ events: data.events, total: data.total, totalPages: data.totalPages, loading: false, error: '' });
      return data.events;
    } catch (err) {
      if (id === requestId.current) setState((s) => ({ ...s, loading: false, error: err.message }));
      return [];
    }
  }, [filters, page]);

  // A notification link can arrive while this page is already open.
  useEffect(() => {
    if (!linkedName) return;
    setFilters({ ...EMPTY_FILTERS, q: linkedName });
    setPage(1);
  }, [linkedName]);

  // Debounce so we don't query on every keystroke.
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const changeFilters = (next) => {
    setFilters(next);
    setPage(1);
  };

  const refreshSelected = async () => {
    const events = await load();
    setSelected((cur) => (cur ? events.find((e) => e.id === cur.id) || null : null));
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-orange-500 p-8 text-white shadow-2xl shadow-violet-600/20 sm:p-12">
        <div className="absolute -right-10 -top-16 size-64 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur"><Sparkles className="size-4" />Live events, one click away</p>
        <h1 className="max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Find your next unforgettable experience</h1>
        <p className="mt-3 max-w-xl text-white/85">Hi {user?.name?.split(' ')[0]}, browse concerts, conferences, sports and theatre. Pick your seats and you're in.</p>
      </section>

      <FilterPanel filters={filters} onChange={changeFilters} />

      <div className="mb-4 mt-8 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">{hasActiveFilters(filters) ? 'Search results' : 'Upcoming events'}</h2>
        {!state.loading && <p className="text-sm text-slate-500">{state.total} event{state.total === 1 ? '' : 's'}</p>}
      </div>

      {state.error && <ErrorBanner message={state.error} onRetry={load} />}

      {state.loading && state.events.length === 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <EventCardSkeleton key={i} />)}</div>
      ) : state.events.length === 0 && !state.error ? (
        <EmptyState icon={CalendarX2} title="No events found">
          {hasActiveFilters(filters) ? 'Try adjusting or clearing your filters.' : 'There are no upcoming events right now. Check back soon!'}
        </EmptyState>
      ) : (
        <div className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${state.loading ? 'opacity-60' : ''}`}>
          {state.events.map((e) => <EventCard key={e.id} event={e} held={Boolean(holds[e.id])} onBook={setSelected} />)}
        </div>
      )}

      <Pagination page={page} totalPages={state.totalPages} onChange={setPage} />

      {selected && (
        <BookingModal
          event={selected}
          hold={holds[selected.id]}
          onHoldChange={loadHolds}
          onClose={() => setSelected(null)}
          onBooked={() => { setSelected(null); load(); loadHolds(); }}
          onStale={refreshSelected}
        />
      )}
    </main>
  );
}
