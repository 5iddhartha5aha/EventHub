import { useCallback, useEffect, useState } from 'react';
import { analyticsApi } from '../api/analytics.js';
import { CategoryChart, RevenueChart } from '../components/AnalyticsCharts.jsx';
import { formatDate, formatPrice } from '../utils/format.js';

const RANGES = [7, 30, 90];
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const percent = (n) => `${Math.round(n * 100)}%`;

function Panel({ heading, className = '', children }) {
  return (
    <section className={`card min-w-0 p-5 ${className}`}>
      <h2 className="mb-4 font-bold">{heading}</h2>
      {children}
    </section>
  );
}

const Empty = ({ children }) => <p className="py-10 text-center text-sm text-slate-500">{children}</p>;

/** The chart's numbers as a table, for screen readers and anyone who wants exact values. */
function DataTable({ caption, first, rows }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-slate-500">View as table</summary>
      <div className="mt-2 max-h-56 overflow-auto">
        <table className="w-full text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-slate-500"><th>{first}</th><th className="text-right">Tickets</th><th className="text-right">Revenue</th></tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((r) => (
              <tr key={r.label}><td>{r.label}</td><td className="text-right">{r.tickets}</td><td className="text-right">{formatPrice(r.revenue)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Dashboard({ data }) {
  const { summary, byDay, topEvents, runningLow } = data;
  const categories = data.byCategory.map((c) => ({ ...c, label: title(c.category) }));
  const cards = [
    ['Revenue', formatPrice(summary.revenue)],
    ['Tickets sold', summary.tickets],
    ['Confirmed bookings', summary.bookings],
    ['Cancellation rate', percent(summary.cancellationRate)],
    ['Upcoming events', summary.upcomingEvents],
  ];
  const noSales = <Empty>No sales in this period.</Empty>;

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map(([label, value]) => (
          <div key={label} className="card p-4 last:col-span-2 lg:last:col-span-1">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="mt-1 text-2xl font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel heading="Revenue over time" className="lg:col-span-2">
          {summary.bookings === 0 ? noSales : (
            <>
              <RevenueChart data={byDay} />
              <DataTable caption="Revenue by day" first="Date" rows={byDay.map((d) => ({ ...d, label: d.date }))} />
            </>
          )}
        </Panel>

        <Panel heading="Revenue by category">
          {categories.length === 0 ? noSales : (
            <>
              <CategoryChart data={categories} />
              <DataTable caption="Revenue by category" first="Category" rows={categories} />
            </>
          )}
        </Panel>

        <Panel heading="Top events">
          {topEvents.length === 0 ? noSales : (
            <ol className="space-y-3">
              {topEvents.map((e) => (
                <li key={e.id}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{e.name}</span>
                    <span className="shrink-0 tabular-nums text-slate-500">{e.tickets} sold · {formatPrice(e.revenue)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <span className="block h-full rounded-full bg-violet-600 dark:bg-violet-500" style={{ width: percent(e.fillRate) }} />
                    </span>
                    <span className="w-16 text-right text-xs tabular-nums text-slate-500">{percent(e.fillRate)} full</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel heading="Running low" className="lg:col-span-2">
          {runningLow.length === 0 ? <Empty>No events are running low on seats.</Empty> : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {runningLow.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{e.name}</span>
                    <span className="text-xs text-slate-500">{formatDate(e.dateTime)}</span>
                  </span>
                  <span className="shrink-0 font-semibold">
                    {e.seatsAvailable === 0 ? 'Sold out' : `${e.seatsAvailable} seat${e.seatsAvailable === 1 ? '' : 's'} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [state, setState] = useState({ data: null, error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true; // ignore a slow response for a range no longer selected
    analyticsApi.get(days).then(
      (data) => current && setState({ data, error: '' }),
      (err) => current && setState({ data: null, error: err.message }),
    );
    return () => { current = false; };
  }, [days, attempt]);

  const retry = useCallback(() => {
    setState({ data: null, error: '' });
    setAttempt((n) => n + 1);
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Analytics</h1>
          <p className="text-sm text-slate-500">Bookings made in the selected period.</p>
        </div>
        <div className="flex gap-1" role="group" aria-label="Date range">
          {RANGES.map((n) => (
            <button key={n} onClick={() => setDays(n)} aria-pressed={days === n} className={`${days === n ? 'btn-primary' : 'btn-secondary'} !px-3.5 !py-2`}>
              {n} days
            </button>
          ))}
        </div>
      </div>

      {state.error ? (
        <div role="alert" className="card p-8 text-center">
          <p className="mb-3">{state.error}</p>
          <button onClick={retry} className="btn-primary">Retry</button>
        </div>
      ) : state.data ? <Dashboard data={state.data} /> : (
        <p role="status" className="py-16 text-center text-slate-500">Loading analytics…</p>
      )}
    </main>
  );
}
