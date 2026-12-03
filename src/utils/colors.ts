import { UEColor } from '../types/revision';

export const UE_COLORS: Record<
  UEColor,
  {
    badge: string;
    border: string;
    bgSoft: string;
    text: string;
    bar: string;
    ring: string;
  }
> = {
  teal: {
    badge: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    border: 'border-teal-500/30 hover:border-teal-400/60',
    bgSoft: 'bg-teal-500/10',
    text: 'text-teal-400',
    bar: 'bg-teal-400',
    ring: 'ring-teal-500/40',
  },
  blue: {
    badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    border: 'border-blue-500/30 hover:border-blue-400/60',
    bgSoft: 'bg-blue-500/10',
    text: 'text-blue-400',
    bar: 'bg-blue-400',
    ring: 'ring-blue-500/40',
  },
  indigo: {
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    border: 'border-indigo-500/30 hover:border-indigo-400/60',
    bgSoft: 'bg-indigo-500/10',
    text: 'text-indigo-400',
    bar: 'bg-indigo-400',
    ring: 'ring-indigo-500/40',
  },
  violet: {
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    border: 'border-violet-500/30 hover:border-violet-400/60',
    bgSoft: 'bg-violet-500/10',
    text: 'text-violet-400',
    bar: 'bg-violet-400',
    ring: 'ring-violet-500/40',
  },
  rose: {
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    border: 'border-rose-500/30 hover:border-rose-400/60',
    bgSoft: 'bg-rose-500/10',
    text: 'text-rose-400',
    bar: 'bg-rose-400',
    ring: 'ring-rose-500/40',
  },
  amber: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    border: 'border-amber-500/30 hover:border-amber-400/60',
    bgSoft: 'bg-amber-500/10',
    text: 'text-amber-400',
    bar: 'bg-amber-400',
    ring: 'ring-amber-500/40',
  },
  emerald: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    border: 'border-emerald-500/30 hover:border-emerald-400/60',
    bgSoft: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    bar: 'bg-emerald-400',
    ring: 'ring-emerald-500/40',
  },
  cyan: {
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    border: 'border-cyan-500/30 hover:border-cyan-400/60',
    bgSoft: 'bg-cyan-500/10',
    text: 'text-cyan-400',
    bar: 'bg-cyan-400',
    ring: 'ring-cyan-500/40',
  },
  orange: {
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    border: 'border-orange-500/30 hover:border-orange-400/60',
    bgSoft: 'bg-orange-500/10',
    text: 'text-orange-400',
    bar: 'bg-orange-400',
    ring: 'ring-orange-500/40',
  },
  pink: {
    badge: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
    border: 'border-pink-500/30 hover:border-pink-400/60',
    bgSoft: 'bg-pink-500/10',
    text: 'text-pink-400',
    bar: 'bg-pink-400',
    ring: 'ring-pink-500/40',
  },
  sky: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    border: 'border-sky-500/30 hover:border-sky-400/60',
    bgSoft: 'bg-sky-500/10',
    text: 'text-sky-400',
    bar: 'bg-sky-400',
    ring: 'ring-sky-500/40',
  },
};

export const STATUS_LABELS = {
  termine: { label: 'Tous les cours donnés', className: 'bg-sky-500/10 text-sky-300 border-sky-500/25' },
  'finit-sem-50': { label: 'Derniers cours sem. 50', className: 'bg-amber-500/10 text-amber-300 border-amber-500/25' },
  'reste-2h': { label: '2 h de cours à venir', className: 'bg-slate-700/50 text-slate-300 border-slate-600' },
} as const;

/** Couleur RemPodo (variable CSS) d'une matière. */
export const UE_HEX: Record<string, string> = {
  teal: 'var(--p5)', blue: 'var(--p1)', indigo: '#5B5BD6', violet: 'var(--p3)', rose: 'var(--p7)',
  amber: 'var(--p4)', emerald: 'var(--p6)', cyan: 'var(--p8)', orange: '#E8743B', red: 'var(--p2)', sky: '#2F8FD8', pink: 'var(--p7)', lime: '#6E9F2A',
};
export const ueHex = (c: string) => UE_HEX[c] ?? 'var(--p5)';
/** Code court (« 1-3 » pour « UEM 1-3 »). */
export const ueShortCode = (code: string) => code.replace(/^UE[CMP]*\s*/i, '') || code;
