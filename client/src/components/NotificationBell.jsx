import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationsApi } from '../api/notifications.js';
import { connectSocket } from '../api/socket.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatTime } from '../utils/format.js';

/** Bell with unread count; loads recent notifications and receives new ones live. */
export default function NotificationBell() {
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const root = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await notificationsApi.list();
      setItems(data.notifications);
      setUnread(data.unread);
    } catch {
      // Notifications are a nice-to-have; keep the page usable.
    }
  }, []);

  useEffect(() => {
    load();
    const socket = connectSocket();
    // Reload on every (re)connect so nothing sent while offline is missed.
    socket.on('connect', load);
    socket.on('notification', (n) => {
      setItems((current) => [n, ...current.filter((x) => x.id !== n.id)].slice(0, 20));
      setUnread((count) => count + 1);
      toast.success(n.message);
    });
    return () => socket.close();
  }, [load, toast]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !root.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('mousedown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('mousedown', close);
    };
  }, [open]);

  const toggle = () => {
    setOpen(!open);
    if (!open && unread > 0) {
      setUnread(0); // items keep their highlight until the next load
      notificationsApi.markRead().catch(load);
    }
  };

  const view = (n) => {
    setOpen(false);
    navigate(`/?q=${encodeURIComponent(n.eventName)}`);
  };

  return (
    <div ref={root} className="relative">
      <button
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span aria-hidden="true" className="absolute right-0.5 top-0.5 grid min-w-4.5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold leading-4.5 text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        // Pinned to the screen edges on phones, anchored under the bell on wider screens.
        <div className="card animate-pop-in fixed inset-x-3 top-16 z-50 overflow-hidden shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
          <p className="border-b border-slate-200 px-4 py-3 text-sm font-bold dark:border-slate-800">Notifications</p>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">No notifications yet</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <button onClick={() => view(n)} className={`block w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 ${n.read ? '' : 'bg-violet-50 dark:bg-violet-500/10'}`}>
                    <span className="block text-sm font-medium">{n.message}</span>
                    <span className="block text-xs text-slate-500">{formatDate(n.createdAt)}, {formatTime(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
