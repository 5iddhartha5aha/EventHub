import { useState } from 'react';
import Modal from './Modal.jsx';
import { Field } from './ui.jsx';
import { eventsApi } from '../api/index.js';

/** Admin dialog to add extra seats to an event. */
export default function AddSeatsModal({ event, onClose, onSaved }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const n = Number(seats);
    if (!Number.isInteger(n) || n < 1) return setError('Enter a whole number of at least 1');
    setBusy(true);
    setError('');
    try {
      const { event: updated } = await eventsApi.addSeats(event.id, n);
      onSaved(updated, n);
    } catch (err) {
      setError(err.details?.seats || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-500">{event.name} currently has <strong>{event.seatsAvailable}</strong> seats available.</p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Seats to add" htmlFor="seats" error={error}>
          <input id="seats" type="number" min="1" step="1" className="input" aria-invalid={Boolean(error)} value={seats} onChange={(e) => setSeats(e.target.value)} placeholder="50" />
        </Field>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Adding…' : 'Add seats'}</button>
        </div>
      </form>
    </Modal>
  );
}
