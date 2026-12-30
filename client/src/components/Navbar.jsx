import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Ticket, Sun, Moon, LogOut, ShieldCheck, ChartColumn } from 'lucide-react';
import NotificationBell from './NotificationBell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const link = ({ isActive }) =>
  `whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium transition sm:px-3 ${
    isActive ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-orange-500 text-white shadow-lg shadow-violet-600/30">
            <Ticket className="size-5" />
          </span>
          <span>Event<span className="text-violet-600 dark:text-violet-400">Hub</span></span>
        </Link>

        <nav className="order-last flex w-full items-center justify-center gap-1 sm:order-none sm:w-auto" aria-label="Main">
          {user && (
            <>
              <NavLink to="/" end className={link}>Events</NavLink>
              <NavLink to="/my-bookings" className={link}>My Bookings</NavLink>
              {isAdmin && (
                <>
                  <NavLink to="/admin" end className={link}>
                    <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4" />Admin</span>
                  </NavLink>
                  <NavLink to="/admin/analytics" className={link}>
                    <span className="inline-flex items-center gap-1.5"><ChartColumn className="size-4" />Analytics</span>
                  </NavLink>
                </>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user && !isAdmin && <NotificationBell key={user.id} />}
          <button onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
            {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          {user ? (
            <>
              <span className="hidden max-w-32 truncate text-sm font-medium text-slate-600 md:block dark:text-slate-300">{user.name}</span>
              <button onClick={handleLogout} className="btn-secondary !px-3 !py-2" aria-label="Log out">
                <LogOut className="size-4" /><span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary !px-3.5 !py-2">Log in</Link>
              <Link to="/register" className="btn-primary !px-3.5 !py-2">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
