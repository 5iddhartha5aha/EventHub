import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Timer } from 'lucide-react';
import Modal from './Modal.jsx';
import { reservationsApi } from '../api/reservations.js';
import { connectSocket } from '../api/socket.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatPrice, formatTime } from '../utils/format.js';

const MAX_TICKETS = 10;
const EXPIRED = 'Your reservation expired. Please reserve again.';
const ticketCount = (n) => `${n} ticket${n === 1 ? '' : 's'}`;
const secondsUntil = (deadline) => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * Two steps: choose a number of tickets and reserve them, then confirm before
 * the hold runs out. Closing the window keeps the hold.
 */
export default function BookingModal({ event, hold: existing, onClose, onBooked, onStale, onHoldChange }) {
  const toast = useToast();
  const [hold, setHold] = useState(existing || null);
  const [tickets, setTickets] = useState(1);
  const [left, setLeft] = useState(() => (existing ? secondsUntil(existing.deadline) : 0));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const max = Math.min(event.seatsAvailable, MAX_TICKETS);
  const count = Math.max(1, Math.min(tickets, max));
  const total = hold ? hold.totalPrice : event.ticketPrice * count;

  // Kept in a ref so the timer and socket effects don't restart on every render.
  const lost = useRef();
  lost.current = (message) => {
    setHold(null);
    setError(message);
    onHoldChange?.();
    onStale?.();
  };

  useEffect(() => {
    if (!hold) return undefined;
    const tick = () => {
      const seconds = secondsUntil(hold.deadline);
      setLeft(seconds);
      if (seconds === 0) lost.current(EXPIRED);
    };
    tick();
    const timer = setInterval(tick, 500);
    const socket = connectSocket();
    socket.on('reservation-cancelled', (c) => c.reservationId === hold.id && lost.current(c.message));
    return () => {
      clearInterval(timer);
      socket.close();
    };
  }, [hold]);

  const run = async (action, onError) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  const reserve = () =>
    run(
      async () => {
        const reservation = await reservationsApi.reserve(event.id, count);
        setLeft(secondsUntil(reservation.deadline));
        setHold(reservation);
        onHoldChange?.();
        onStale?.();
      },
      (err) => {
        setError(err.details?.tickets || err.message);
        if ([400, 404, 409].includes(err.status)) {
          onHoldChange?.();
          onStale?.(); // seat count changed: refresh the list
        }
      },
    );

  const confirm = () =>
    run(
      async () => {
        await reservationsApi.confirm(hold.id);
        toast.success(`Booked ${ticketCount(hold.tickets)} for ${event.name}`);
        onBooked();
      },
      (err) => ([400, 404, 409].includes(err.status) ? lost.current(err.message) : setError(err.message)),
    );

  const release = () =>
    run(
      async () => {
        await reservationsApi.release(hold.id);
        setHold(null);
        onHoldChange?.();
        onStale?.();
      },
      (err) => setError(err.message),
    );

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <p className="font-semibold">{event.name}</p>
      <p className="text-sm text-slate-500">{formatDate(event.dateTime)} · {formatTime(event.dateTime)} · {event.venue}</p>

      {hold ? (
        <div className="mt-6 flex items-center gap-3 rounded-xl bg-violet-50 p-4 dark:bg-violet-500/10">
          <Timer className="size-6 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium">{ticketCount(hold.tickets)} held for you</p>
            <p role="timer" className="text-2xl font-extrabold tabular-nums">{clock(left)}</p>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
          <div>
            <p id="tickets-label" className="text-sm font-medium">Number of tickets</p>
            <p className="text-xs text-slate-500">{event.seatsAvailable} seat{event.seatsAvailable === 1 ? '' : 's'} available · up to {MAX_TICKETS} each</p>
          </div>
          <div className="flex items-center gap-3" role="group" aria-labelledby="tickets-label">
            <button className="btn-secondary !p-2" onClick={() => setTickets(count - 1)} disabled={count <= 1} aria-label="Decrease tickets"><Minus className="size-4" /></button>
            <output className="w-8 text-center text-lg font-bold" aria-live="polite" data-testid="ticket-count">{count}</output>
            <button className="btn-secondary !p-2" onClick={() => setTickets(count + 1)} disabled={count >= max} aria-label="Increase tickets"><Plus className="size-4" /></button>
          </div>
        </div>
      )}

      <dl className="mt-5 text-sm">
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold dark:border-slate-700"><dt>Total</dt><dd data-testid="total">{formatPrice(total)}</dd></div>
      </dl>

      {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}

      <div className="mt-6 flex justify-end gap-3">
        {hold ? (
          <>
            <button className="btn-secondary" onClick={release} disabled={busy}>Release seats</button>
            <button className="btn-primary" onClick={confirm} disabled={busy}>{busy ? 'Please wait…' : 'Confirm booking'}</button>
          </>
        ) : (
          <>
            <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
            <button className="btn-primary" onClick={reserve} disabled={busy || max < 1}>{busy ? 'Please wait…' : `Reserve · ${formatPrice(total)}`}</button>
          </>
        )}
      </div>
    </Modal>
  );
}
