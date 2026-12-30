import { Search, RotateCcw } from 'lucide-react';
import { CATEGORIES, categoryMeta } from '../utils/categories.js';

export const EMPTY_FILTERS = { q: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export const hasActiveFilters = (f) => Object.values(f).some(Boolean);

/** Search box plus filters (category, venue, date range, price range). Fully controlled. */
export default function FilterPanel({ filters, onChange }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });

  return (
    <section aria-label="Search and filters" className="card p-4 sm:p-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
        <input type="search" className="input !py-3 pl-11" placeholder="Search events by name…" aria-label="Search events by name" value={filters.q} onChange={set('q')} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category">
        <button type="button" onClick={() => onChange({ ...filters, category: '' })} aria-pressed={!filters.category}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${!filters.category ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}>
          All
        </button>
        {CATEGORIES.map((c) => {
          const meta = categoryMeta(c);
          const active = filters.category === c;
          return (
            <button key={c} type="button" onClick={() => onChange({ ...filters, category: active ? '' : c })} aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${active ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'}`}>
              <meta.icon className="size-4" />{meta.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-medium text-slate-500">Venue
          <input className="input mt-1" placeholder="Any venue" value={filters.venue} onChange={set('venue')} />
        </label>
        <label className="text-xs font-medium text-slate-500">From date
          <input type="date" className="input mt-1" value={filters.from} onChange={set('from')} />
        </label>
        <label className="text-xs font-medium text-slate-500">To date
          <input type="date" className="input mt-1" value={filters.to} onChange={set('to')} />
        </label>
        <label className="text-xs font-medium text-slate-500">Min price (₹)
          <input type="number" min="0" className="input mt-1" placeholder="0" value={filters.minPrice} onChange={set('minPrice')} />
        </label>
        <label className="text-xs font-medium text-slate-500">Max price (₹)
          <input type="number" min="0" className="input mt-1" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} />
        </label>
      </div>

      {hasActiveFilters(filters) && (
        <button type="button" onClick={() => onChange(EMPTY_FILTERS)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 hover:underline dark:text-violet-400">
          <RotateCcw className="size-4" />Clear all filters
        </button>
      )}
    </section>
  );
}
