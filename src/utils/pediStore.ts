import { useSyncExternalStore } from 'react';

// Progression des 25 fiches de pédicurie et des 59 repères d'anatomie palpatoire.
// Stockée à part (localStorage) pour ne pas toucher au format de sauvegarde existant.

const KEY = 'pedipodo_pedi_v1';
const DAY = 86_400_000;
/** Intervalles de révision (jours) par niveau : 0 = nouvelle. */
const INTERVALS = [0, 1, 2, 4, 7, 12];

export interface FicheProgress {
  level: number; // 0..5
  due: number; // timestamp
  parts: number[]; // dernière note par partie (0 raté, 1 moitié, 2 su)
  reviews: number;
  best: number; // meilleure note /20 en oral blanc
  last: number;
}
export interface AnatProgress {
  ok: number;
  ko: number;
  last: number;
  known: boolean;
}
export interface PediState {
  fiches: Record<string, FicheProgress>;
  anat: Record<string, AnatProgress>;
  log: Record<string, { fiches: number; anat: number }>;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

let state: PediState = load();
const listeners = new Set<() => void>();

function load(): PediState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return { fiches: s.fiches ?? {}, anat: s.anat ?? {}, log: s.log ?? {} };
    }
  } catch {
    /* ignore */
  }
  return { fiches: {}, anat: {}, log: {} };
}

function commit(next: PediState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export const pediStore = {
  get: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  todayLog: () => state.log[today()] ?? { fiches: 0, anat: 0 },

  /** Enregistre une récitation complète d'une fiche. scores : 0/1/2 par partie. */
  recordRecitation(id: string, scores: number[], juryNote?: number) {
    const prev = state.fiches[id];
    const pct = scores.reduce((a, b) => a + b, 0) / (scores.length * 2);
    let level = prev?.level ?? 0;
    if (pct >= 0.8) level = Math.min(INTERVALS.length - 1, level + 1);
    else if (pct < 0.5) level = Math.max(1, level - 1);
    else level = Math.max(1, level);
    const now = Date.now();
    const t = today();
    const lg = state.log[t] ?? { fiches: 0, anat: 0 };
    commit({
      ...state,
      fiches: {
        ...state.fiches,
        [id]: {
          level,
          due: now + INTERVALS[level] * DAY - 3 * 3600_000,
          parts: scores,
          reviews: (prev?.reviews ?? 0) + 1,
          best: Math.max(prev?.best ?? 0, juryNote ?? 0),
          last: now,
        },
      },
      log: { ...state.log, [t]: { ...lg, fiches: lg.fiches + 1 } },
    });
    return { pct, level };
  },

  recordAnat(q: number, ok: boolean) {
    const k = String(q);
    const prev = state.anat[k];
    const t = today();
    const lg = state.log[t] ?? { fiches: 0, anat: 0 };
    const okN = (prev?.ok ?? 0) + (ok ? 1 : 0);
    commit({
      ...state,
      anat: {
        ...state.anat,
        [k]: { ok: okN, ko: (prev?.ko ?? 0) + (ok ? 0 : 1), last: Date.now(), known: ok && (prev?.known || okN >= 2) },
      },
      log: { ...state.log, [t]: { ...lg, anat: lg.anat + 1 } },
    });
  },

  /** Fiches à faire maintenant : d'abord celles dues (les plus en retard), puis les nouvelles dans l'ordre. */
  nextFiches<T extends { id: string; n: number }>(all: T[], k: number): T[] {
    const now = Date.now();
    const due = all
      .filter((f) => state.fiches[f.id] && state.fiches[f.id].due <= now)
      .sort((a, b) => state.fiches[a.id].due - state.fiches[b.id].due);
    const fresh = all.filter((f) => !state.fiches[f.id]).sort((a, b) => a.n - b.n);
    return [...due, ...fresh].slice(0, k);
  },

  /** Repères pas encore sus, les plus ratés d'abord. */
  nextAnat<T extends { q: number }>(all: T[], k: number): T[] {
    const unknown = all.filter((a) => !state.anat[String(a.q)]?.known);
    unknown.sort((a, b) => (state.anat[String(b.q)]?.ko ?? 0) - (state.anat[String(a.q)]?.ko ?? 0) || Math.random() - 0.5);
    return unknown.slice(0, k);
  },

  /** Restaure une sauvegarde (champ « pedi » du fichier JSON). */
  replace(data: Partial<PediState> | null | undefined) {
    if (!data || typeof data !== 'object') return false;
    commit({ fiches: data.fiches ?? {}, anat: data.anat ?? {}, log: data.log ?? {} });
    return true;
  },

  reset() {
    commit({ fiches: {}, anat: {}, log: {} });
  },
};

export function usePedi(): PediState {
  return useSyncExternalStore(pediStore.subscribe, pediStore.get, pediStore.get);
}

export const FICHE_LEVELS = ['Nouvelle', 'Vue', 'En cours', 'En cours', 'Presque sue', 'Sue'];
export const isWeekend = (d = new Date()) => d.getDay() === 0 || d.getDay() === 6;
export const PEDI_DAILY = 3;
export const ANAT_DAILY = 10;
