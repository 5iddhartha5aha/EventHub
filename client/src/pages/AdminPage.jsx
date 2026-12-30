import { useCallback, useEffect, useState } from 'react';
import { Armchair, Pencil, Plus, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/index.js';
import AddSeatsModal from '../components/AddSeatsModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EventFormModal from '../components/EventFormModal.jsx';
import { EmptyState, ErrorBanner, Pagination, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { categoryMeta } from '../utils/categories.js';
import { formatDate, formatPrice, formatTime } from '../utils/format.js';

/** Admin console: add, edit, delete events and add seats. */
export default function AdminPage() {
  const toast = useToast();
  const [data, setData] = useState({ events: [], total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // { type: 'form'|'seats'|'delete', event? }

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await eventsApi.list({ page, limit: 10 }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const close = () => setDialog(null);

  const remove = async () => {
    try {
      await eventsApi.remove(dialog.event.id);
      toast.success(`Deleted ${dialog.event.name}`);
    } catch (err) {
      toast.error(err.message);
    }
    close();
    load();
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Manage events</h1>
          <p className="mt-1 text-slate-500">Create events, adjust details and add seats. Showing upcoming events.</p>
        </div>
        <button className="btn-primary" onClick={() => setDialog({ type: 'form' })}><Plus className="size-4" />Add event</button>
      </div>

      <div className="mt-6">
        {error && <ErrorBanner message={error} onRetry={load} />}
        {loading && <div className="grid place-items-center py-16 text-violet-600"><Spinner className="size-8" /></div>}
        {!loading && !error && data.events.length === 0 && <EmptyState title="No upcoming events">Use "Add event" to create the first one.</EmptyState>}

        {!loading && data.events.length > 0 && (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800">
                <tr>{['Code', 'Event', 'Date', 'Price', 'Seats', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.events.map((e) => {
                  const meta = categoryMeta(e.category);
                  return (
                    <tr key={e.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{e.eventCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{e.name}</p>
                        <p className="flex items-center gap-2 text-xs text-slate-500"><span className={`rounded-full px-2 py-0.5 font-semibold ${meta.chip}`}>{meta.label}</span>{e.venue}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDate(e.dateTime)}<br /><span className="text-xs text-slate-500">{formatTime(e.dateTime)}</span></td>
                      <td className="px-4 py-3 font-semibold">{formatPrice(e.ticketPrice)}</td>
                      <td className="px-4 py-3">{e.seatsAvailable === 0 ? <span className="font-semibold text-rose-600">Sold out</span> : e.seatsAvailable}{e.seatsHeld > 0 && <span className="block text-xs text-slate-500">{e.seatsHeld} held</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button className="btn-secondary !p-2" aria-label={`Add seats to ${e.name}`} title="Add seats" onClick={() => setDialog({ type: 'seats', event: e })}><Armchair className="size-4" /></button>
                          <button className="btn-secondary !p-2" aria-label={`Edit ${e.name}`} title="Edit" onClick={() => setDialog({ type: 'form', event: e })}><Pencil className="size-4" /></button>
                          <button className="btn-secondary !p-2 !text-rose-600" aria-label={`Delete ${e.name}`} title="Delete" onClick={() => setDialog({ type: 'delete', event: e })}><Trash2 className="size-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
      </div>

      {dialog?.type === 'form' && (
        <EventFormModal event={dialog.event} onClose={close} onSaved={(saved, editing) => { toast.success(editing ? 'Event updated' : 'Event created'); close(); load(); }} />
      )}
      {dialog?.type === 'seats' && (
        <AddSeatsModal event={dialog.event} onClose={close} onSaved={(_, n) => { toast.success(`Added ${n} seats`); close(); load(); }} />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDialog title="Delete event?" message={`"${dialog.event.name}" will be permanently removed.`} confirmLabel="Delete event" onConfirm={remove} onClose={close} />
      )}
    </main>
  );
}
