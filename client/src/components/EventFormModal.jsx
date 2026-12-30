import { useState } from 'react';
import Modal from './Modal.jsx';
import { Field } from './ui.jsx';
import { eventsApi } from '../api/index.js';
import { CATEGORIES, categoryMeta } from '../utils/categories.js';
import { toLocalInputValue } from '../utils/format.js';

const blank = { eventCode: '', name: '', venue: '', category: 'concert', dateTime: '', ticketPrice: '', seatsAvailable: '' };

/** Admin form to create or edit an event. Server field errors (e.g. duplicate code) are shown inline. */
export default function EventFormModal({ event, onClose, onSaved }) {
  const editing = Boolean(event);
  const [form, setForm] = useState(
    editing
      ? { ...event, dateTime: toLocalInputValue(event.dateTime), ticketPrice: String(event.ticketPrice), // The admin edits every unsold seat, held ones included.
          seatsAvailable: String(event.seatsAvailable + (event.seatsHeld || 0)) }
      : blank,
  );
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [heldWarning, setHeldWarning] = useState(null); // { heldSeats, holders }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (cancelHolds) => {
    const payload = {
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : '',
      ticketPrice: form.ticketPrice === '' ? undefined : Number(form.ticketPrice),
      seatsAvailable: form.seatsAvailable === '' ? undefined : Number(form.seatsAvailable),
    };
    if (cancelHolds) payload.cancelHolds = true;
    setBusy(true);
    setErrors({});
    setHeldWarning(null);
    try {
      const { event: saved } = editing ? await eventsApi.update(event.id, payload) : await eventsApi.create(payload);
      onSaved(saved, editing);
    } catch (err) {
      if (err.details.heldSeats) {
        setHeldWarning(err.details);
        return;
      }
      // 409 duplicate code has no field details, so attach it to the code field.
      setErrors(err.status === 409 ? { eventCode: err.message } : { ...err.details, form: Object.keys(err.details).length ? '' : err.message });
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    save(false);
  };

  return (
    <Modal title={editing ? 'Edit event' : 'Add event'} onClose={onClose} size="lg">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Event code" htmlFor="eventCode" error={errors.eventCode}>
          <input id="eventCode" className="input uppercase" aria-invalid={Boolean(errors.eventCode)} value={form.eventCode} onChange={set('eventCode')} placeholder="CON-001" />
        </Field>
        <Field label="Category" htmlFor="category" error={errors.category}>
          <select id="category" className="input" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{categoryMeta(c).label}</option>)}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Name" htmlFor="name" error={errors.name}>
            <input id="name" className="input" aria-invalid={Boolean(errors.name)} value={form.name} onChange={set('name')} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Venue" htmlFor="venue" error={errors.venue}>
            <input id="venue" className="input" aria-invalid={Boolean(errors.venue)} value={form.venue} onChange={set('venue')} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Date and time" htmlFor="dateTime" error={errors.dateTime}>
            <input id="dateTime" type="datetime-local" className="input" aria-invalid={Boolean(errors.dateTime)} value={form.dateTime} onChange={set('dateTime')} />
          </Field>
        </div>
        <Field label="Ticket price (₹)" htmlFor="ticketPrice" error={errors.ticketPrice}>
          <input id="ticketPrice" type="number" min="0" step="0.01" className="input" aria-invalid={Boolean(errors.ticketPrice)} value={form.ticketPrice} onChange={set('ticketPrice')} />
        </Field>
        <Field label="Seats available" htmlFor="seatsAvailable" error={errors.seatsAvailable}>
          <input id="seatsAvailable" type="number" min="0" step="1" className="input" aria-invalid={Boolean(errors.seatsAvailable)} value={form.seatsAvailable} onChange={set('seatsAvailable')} />
          {event?.seatsHeld > 0 && <p className="mt-1 text-xs text-slate-500">Includes {event.seatsHeld} currently held.</p>}
        </Field>

        {heldWarning && (
          <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm sm:col-span-2 dark:bg-amber-500/10">
            <p className="font-medium">
              {heldWarning.heldSeats} seat{heldWarning.heldSeats === 1 ? ' is' : 's are'} held by {heldWarning.holders} user{heldWarning.holders === 1 ? '' : 's'}. Cancel holds to set the number to {form.seatsAvailable}?
            </p>
            <p className="mt-1 text-slate-500">Only as many as needed are cancelled, newest first.</p>
            <div className="mt-3 flex gap-3">
              <button type="button" className="btn-secondary !text-rose-600" onClick={() => save(true)} disabled={busy}>Cancel holds</button>
              <button type="button" className="btn-secondary" onClick={() => setHeldWarning(null)}>Keep holds</button>
            </div>
          </div>
        )}
        {errors.form && <p role="alert" className="text-sm font-medium text-rose-600 sm:col-span-2">{errors.form}</p>}

        <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create event'}</button>
        </div>
      </form>
    </Modal>
  );
}
