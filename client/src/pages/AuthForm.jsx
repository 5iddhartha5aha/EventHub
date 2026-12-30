import { Ticket } from 'lucide-react';

/** Shared centered card layout for the login and register pages. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-4.5rem)] max-w-md place-items-center px-4 py-10">
      <div className="w-full">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-orange-500 text-white shadow-xl shadow-violet-600/30">
            <Ticket className="size-7" />
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        <div className="card p-6 shadow-xl shadow-slate-900/5">{children}</div>
        <p className="mt-5 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </main>
  );
}
