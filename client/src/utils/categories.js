import { Music, Briefcase, Trophy, Drama, Sparkles } from 'lucide-react';

/** Visual identity per event category. */
export const CATEGORY_META = {
  concert: { label: 'Concert', icon: Music, gradient: 'from-fuchsia-500 via-violet-500 to-indigo-500', chip: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300' },
  conference: { label: 'Conference', icon: Briefcase, gradient: 'from-sky-500 via-cyan-500 to-teal-500', chip: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  sports: { label: 'Sports', icon: Trophy, gradient: 'from-emerald-500 via-green-500 to-lime-500', chip: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  theatre: { label: 'Theatre', icon: Drama, gradient: 'from-rose-500 via-orange-500 to-amber-500', chip: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  other: { label: 'Other', icon: Sparkles, gradient: 'from-slate-500 via-slate-600 to-slate-700', chip: 'bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300' },
};

export const CATEGORIES = Object.keys(CATEGORY_META);
export const categoryMeta = (c) => CATEGORY_META[c] || CATEGORY_META.other;
