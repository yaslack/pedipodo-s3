import { useSyncExternalStore } from 'react';

// Progression des 25 fiches de pédicurie (modèle RemPodo : chaque partie monte 4 marches —
// Découvre, Complète, Initiales, Récite — puis revient en révision espacée) et des 59 repères d'anat.

const KEY = 'pedipodo_pedi_v2';
const DAY = 86_400_000;
export const KNOWN = 4;
export const PASS = 0.8;
export const NEW_PER_SESSION = 4;
export const DAILY_RECITES = 12;
export const ANAT_DAILY = 10;

export interface PartLearn {
  step: number; // 0..4 (4 = sue)
  best: number; // meilleur % récité
  t: number; // dernière fois
  due: number; // prochaine révision (parties sues)
  ivl: number; // intervalle en jours
}
export interface AnatProgress {
  ok: number;
  ko: number;
  last: number;
  known: boolean;
}
export interface DayLog {
  recites: number;
  anat: number;
  xp: number;
  exp?: number; // réponses Express
}
export interface PediState {
  learn: Record<string, PartLearn>;
  jury: Record<string, { best: number; last: number }>;
  anat: Record<string, AnatProgress>;
  log: Record<string, DayLog>;
  xp: number;
  current?: string;
  mus?: Record<string, MusProgress>;
  /** Express : bonnes réponses d'avance par idée (« ue/clé »), sue à EXP_KNOWN. */
  exp?: Record<string, number>;
}
/** Muscles « élastiques » (1 où, 2 action, 4 nom, 8 nerf) et os (1 où, 2 geste, 4 nom, 8 insertions) : 4 étoiles gagnées ou perdues à chaque réponse. */
export interface MusProgress {
  s: number;
  ko: number;
  last: number;
}
export const MUS_DAILY = 6;
export const OS_DAILY = 8;
export const EXP_KNOWN = 3;
export const EXP_DAILY = 36; // réponses par jour, soit 3 parties de 4 idées

export const lkey = (fid: string, i: number) => `${fid}_${i}`;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const empty = (): PediState => ({ learn: {}, jury: {}, anat: {}, log: {}, xp: 0 });

function normalize(s: Partial<PediState> | null | undefined): PediState {
  const e = empty();
  if (!s || typeof s !== 'object') return e;
  return {
    learn: s.learn ?? {},
    jury: s.jury ?? {},
    anat: s.anat ?? {},
    log: s.log ?? {},
    xp: s.xp ?? 0,
    current: s.current,
    mus: s.mus ?? {},
    exp: s.exp ?? {},
  };
}

function load(): PediState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
    // ancienne version (v1) : on garde l'anat et les notes d'oral blanc
    const old = localStorage.getItem('pedipodo_pedi_v1');
    if (old) {
      const o = JSON.parse(old);
      const jury: PediState['jury'] = {};
      for (const [id, f] of Object.entries<{ best?: number; last?: number }>(o.fiches ?? {})) {
        if (f.best) jury[id] = { best: f.best, last: f.last ?? 0 };
      }
      return { ...empty(), anat: o.anat ?? {}, jury };
    }
  } catch {
    /* ignore */
  }
  return empty();
}

let state: PediState = load();
const listeners = new Set<() => void>();

function commit(next: PediState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

function bumpLog(patch: Partial<DayLog>): PediState['log'] {
  const t = today();
  const lg = state.log[t] ?? { recites: 0, anat: 0, xp: 0 };
  return {
    ...state.log,
    [t]: {
      recites: lg.recites + (patch.recites ?? 0),
      anat: lg.anat + (patch.anat ?? 0),
      xp: lg.xp + (patch.xp ?? 0),
      exp: (lg.exp ?? 0) + (patch.exp ?? 0),
    },
  };
}

export interface FicheLite {
  id: string;
  n: number;
  parts: unknown[] | number;
}
const nParts = (f: FicheLite) => (typeof f.parts === 'number' ? f.parts : f.parts.length);

export const pediStore = {
  get: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  todayLog: (): DayLog => state.log[today()] ?? { recites: 0, anat: 0, xp: 0 },

  level: (fid: string, i: number) => state.learn[lkey(fid, i)]?.step ?? 0,
  isKnown: (fid: string, i: number) => (state.learn[lkey(fid, i)]?.step ?? 0) >= KNOWN,

  ficheProgress(f: FicheLite) {
    const n = nParts(f);
    const levels = Array.from({ length: n }, (_, i) => pediStore.level(f.id, i));
    return { known: levels.filter((l) => l >= KNOWN).length, total: n, levels, started: levels.some((l) => l > 0) };
  },
  ficheKnown(f: FicheLite) {
    const p = pediStore.ficheProgress(f);
    return p.total > 0 && p.known === p.total;
  },
  global(all: FicheLite[]) {
    let parts = 0;
    let known = 0;
    let fichesKnown = 0;
    for (const f of all) {
      const p = pediStore.ficheProgress(f);
      parts += p.total;
      known += p.known;
      if (p.known === p.total) fichesKnown++;
    }
    return { parts, known, fichesKnown, fiches: all.length };
  },

  currentFiche<T extends FicheLite>(all: T[]): T | undefined {
    const c = all.find((f) => f.id === state.current);
    if (c && !pediStore.ficheKnown(c)) return c;
    return [...all].sort((a, b) => a.n - b.n).find((f) => !pediStore.ficheKnown(f));
  },
  setCurrent(fid: string) {
    if (state.current !== fid) commit({ ...state, current: fid });
  },

  dueParts(all: FicheLite[], fid?: string) {
    const now = Date.now();
    const out: { fid: string; i: number; due: number }[] = [];
    for (const f of all) {
      if (fid && f.id !== fid) continue;
      for (let i = 0; i < nParts(f); i++) {
        const L = state.learn[lkey(f.id, i)];
        if (L && L.step >= KNOWN && L.due <= now) out.push({ fid: f.id, i, due: L.due });
      }
    }
    return out.sort((a, b) => a.due - b.due);
  },
  nextNewParts(f: FicheLite, n: number) {
    return Array.from({ length: nParts(f) }, (_, i) => i)
      .filter((i) => !pediStore.isKnown(f.id, i))
      .slice(0, n);
  },
  lastSeen(f: FicheLite) {
    return Math.max(0, ...Array.from({ length: nParts(f) }, (_, i) => state.learn[lkey(f.id, i)]?.t ?? 0));
  },

  /** Marche Découvre / Complète / Initiales franchie. */
  bump(fid: string, i: number, step: number, xp = 5) {
    const k = lkey(fid, i);
    const L = state.learn[k] ?? { step: 0, best: 0, t: 0, due: 0, ivl: 0 };
    commit({
      ...state,
      xp: state.xp + xp,
      learn: { ...state.learn, [k]: { ...L, step: Math.max(L.step, step), t: Date.now() } },
      log: bumpLog({ xp }),
    });
  },

  /** Récitation d'une partie : pct = idées dites / total. */
  recite(fid: string, i: number, pct: number, hint: boolean) {
    const k = lkey(fid, i);
    const L = state.learn[k] ?? { step: 0, best: 0, t: 0, due: 0, ivl: 0 };
    const wasKnown = L.step >= KNOWN;
    const passed = pct >= PASS;
    const xp = Math.max(2, Math.round(20 * pct) + (pct === 1 ? 10 : 0) - (hint ? 5 : 0));
    const now = Date.now();
    let next: PartLearn;
    if (passed) {
      const ivl = wasKnown ? Math.max(1, Math.round((L.ivl || 1) * (pct === 1 && !hint ? 2.5 : 1.8))) : 1;
      next = { step: KNOWN, best: Math.max(L.best, Math.round(pct * 100)), t: now, ivl, due: now + ivl * DAY - 3 * 3600_000 };
    } else {
      const back = wasKnown ? (pct < 0.5 ? 2 : KNOWN) : 3;
      next = { ...L, step: back, t: now, ivl: 1, due: now + DAY - 3 * 3600_000 };
    }
    commit({
      ...state,
      xp: state.xp + xp,
      learn: { ...state.learn, [k]: next },
      log: bumpLog({ recites: 1, xp }),
    });
    return { passed, xp, wasKnown };
  },

  recordJury(fid: string, note: number) {
    const prev = state.jury[fid];
    commit({ ...state, jury: { ...state.jury, [fid]: { best: Math.max(prev?.best ?? 0, note), last: Date.now() } } });
  },

  recordAnat(q: number, ok: boolean) {
    const k = String(q);
    const prev = state.anat[k];
    const okN = (prev?.ok ?? 0) + (ok ? 1 : 0);
    commit({
      ...state,
      anat: {
        ...state.anat,
        [k]: { ok: okN, ko: (prev?.ko ?? 0) + (ok ? 0 : 1), last: Date.now(), known: ok && (!!prev?.known || okN >= 2) },
      },
      log: bumpLog({ anat: 1, xp: ok ? 3 : 1 }),
      xp: state.xp + (ok ? 3 : 1),
    });
  },

  recordMus(q: number, star: number, ok: boolean) {
    const p = state.mus?.[q] ?? { s: 0, ko: 0, last: 0 };
    const xp = ok ? 3 : 1;
    commit({
      ...state,
      xp: state.xp + xp,
      mus: { ...state.mus, [q]: { s: ok ? p.s | star : p.s & ~star, ko: p.ko + (ok ? 0 : 1), last: Date.now() } },
      log: bumpLog({ xp }),
    });
  },
  /** Muscles ou os sus (4 étoiles) dans la liste. */
  musKnown: (l: { q: number }[]) => l.filter((x) => state.mus?.[x.q]?.s === 15).length,
  recordExp(k: string, ok: boolean) {
    const n = Math.max(0, (state.exp?.[k] ?? 0) + (ok ? 1 : -1));
    const xp = ok ? 3 : 1;
    commit({ ...state, xp: state.xp + xp, exp: { ...state.exp, [k]: Math.min(n, EXP_KNOWN) }, log: bumpLog({ xp, exp: 1 }) });
  },
  /** Muscles ou os travaillés aujourd'hui. */
  musToday: (l: { q: number }[]) => l.filter((x) => new Date(state.mus?.[x.q]?.last ?? 0).toDateString() === new Date().toDateString()).length,

  nextAnat<T extends { q: number }>(all: T[], k: number): T[] {
    const unknown = all.filter((a) => !state.anat[String(a.q)]?.known);
    unknown.sort((a, b) => (state.anat[String(b.q)]?.ko ?? 0) - (state.anat[String(a.q)]?.ko ?? 0) || Math.random() - 0.5);
    return unknown.slice(0, k);
  },

  /** Restaure une sauvegarde (champ « pedi » du fichier JSON). */
  replace(data: unknown) {
    if (!data || typeof data !== 'object') return false;
    const d = data as Partial<PediState>;
    if (!('learn' in d) && !('anat' in d)) return false;
    commit(normalize(d));
    return true;
  },

  reset() {
    commit(empty());
  },
};

export function usePedi(): PediState {
  return useSyncExternalStore(pediStore.subscribe, pediStore.get, pediStore.get);
}

export const isWeekend = (d = new Date()) => d.getDay() === 0 || d.getDay() === 6;
