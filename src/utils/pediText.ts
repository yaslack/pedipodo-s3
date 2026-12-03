// Découpe du texte « Ce que je dis à l'oral » (porté de RemPodo, js/learn.js) :
// mots-clés, trous du texte à compléter, initiales et idées à cocher.
import fichesData from '../data/pedi/fiches.json';

export interface Block {
  t: 'txt' | 'li' | 'chips' | 'h' | 'card' | 'badge';
  text?: string;
  term?: string;
  d?: string;
  items?: string[];
  title?: string;
}
export interface Part {
  title: string;
  q: string;
  say: string;
  blocks: Block[];
  keys: string[];
  checks: { q: string; a: string[]; wrong: string[] }[];
}
export interface Fiche {
  n: number;
  id: string;
  title: string;
  cat: string;
  catName: string;
  intro: string;
  sourceNote?: string;
  parts: Part[];
  memo: { q: string; k: string }[];
  quiz: { q: string; a: string }[];
  photos: { src: string; cap: string; cr?: string }[];
  livret: string;
  illus: string[];
}

export const FICHES = fichesData as Fiche[];
export const getFiche = (id: string) => FICHES.find((f) => f.id === id);
export const BASE = import.meta.env.BASE_URL;
export const PART_COLORS = ['#3B78D0', '#D6453D', '#8A55C9', '#E0922A', '#23998A', '#3F9E5C', '#D9628F', '#1F6B87'];
export const SHORT = ['Intro', 'Étiologie', 'Physiopatho', 'Clinique', 'Diagnostic', 'Traitement', 'Pronostic', 'Prévention'];
export const pc = (i: number) => PART_COLORS[i % 8];

const STOP = new Set(
  'les des une pour dans avec sur par est sont peut peuvent plus très mais comme aussi cette cet ces qui que dont elle elles ils nous vous leur leurs tout tous toute toutes être avoir fait faire sans sous entre chez quand alors donc ainsi car puis parfois souvent surtout notamment exemple cela ceci même bien peu trop après avant pendant selon vers contre autre autres chaque quel quelle quels quelles notre votre ont été elle aux the du de la le un et ou en il on se ne pas à au si sa son ses'.split(
    ' '
  )
);

export const plain = (say: string) => (say || '').replace(/\*\*([^*]+)\*\*/g, '$1');
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function termRe(term: string) {
  const body = escRe(term.trim()).replace(/['’]/g, "['’]").replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'giu');
}

/** Plages [début, fin[ des mots-clés (les plus longs d'abord, sans chevauchement). */
export function findRanges(str: string, terms: string[]): [number, number][] {
  const taken = new Uint8Array(str.length);
  const ranges: [number, number][] = [];
  for (const t of terms) {
    for (const m of str.matchAll(termRe(t))) {
      const s = m.index ?? 0;
      const e = s + m[0].length;
      let free = true;
      for (let k = s; k < e; k++)
        if (taken[k]) {
          free = false;
          break;
        }
      if (!free) continue;
      taken.fill(1, s, e);
      ranges.push([s, e]);
    }
  }
  return ranges.sort((a, b) => a[0] - b[0]);
}

/** Segments à afficher : texte normal / mot-clé surligné. */
export function markSegments(str: string, terms: string[]): { t: string; kw: boolean }[] {
  const out: { t: string; kw: boolean }[] = [];
  let pos = 0;
  for (const [s, e] of findRanges(str, terms)) {
    if (s > pos) out.push({ t: str.slice(pos, s), kw: false });
    out.push({ t: str.slice(s, e), kw: true });
    pos = e;
  }
  if (pos < str.length) out.push({ t: str.slice(pos), kw: false });
  return out;
}

function splitSentences(text: string) {
  const raw = text.match(/[^.!?…]+(?:[.!?…]+["»)]?|$)/g) || [text];
  const out: string[] = [];
  for (let s of raw) {
    s = s.trim();
    if (!s) continue;
    if (out.length && (s.length < 26 || /^[a-zà-ÿ]/.test(s))) out[out.length - 1] += ' ' + s;
    else out.push(s);
  }
  return out.flatMap((s) => {
    if (s.length < 190) return [s];
    const cut = s.search(/[;:] /);
    return cut > 50 && cut < s.length - 40 ? [s.slice(0, cut + 1), s.slice(cut + 2)] : [s];
  });
}

export interface Unit {
  k: 'w' | 's' | 'key';
  text: string;
}
export interface PartInfo {
  f: Fiche;
  p: Part;
  i: number;
  text: string;
  memoChips: string[];
  terms: string[];
  units: Unit[];
  blankOrder: number[];
  sentences: string[];
  illus: string[];
}

const cache = new Map<string, PartInfo>();

export function partIllus(f: Fiche, i: number): string[] {
  if (f.illus.length !== 17) return [];
  return f.illus.filter((s) => new RegExp(`/p${i + 1}[ab]\\.webp$`).test(s)).map((s) => BASE + s);
}
export const coverOf = (f: Fiche) => {
  const c = f.illus.find((s) => s.endsWith('cover.webp'));
  return c ? BASE + c : undefined;
};

export function partInfo(f: Fiche, i: number): PartInfo {
  const key = `${f.id}_${i}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = f.parts[i];
  const text = plain(p.say);
  const memo = f.memo?.[i]?.k ?? '';
  const cand: string[] = [];
  for (const m of (p.say || '').matchAll(/\*\*([^*]+)\*\*/g)) cand.push(m[1].trim());
  memo.split(/\s*[·;,+/]\s*/).forEach((c) => {
    c = c.replace(/[()«»"]/g, ' ').replace(/\s+/g, ' ').trim();
    if (c.length >= 3) cand.push(c);
  });
  const terms: string[] = [];
  for (const t of [...new Set(cand)]) {
    if (termRe(t).test(text)) {
      terms.push(t);
      continue;
    }
    for (const w of t.split(/[\s'’-]+/)) {
      const strong = w.length >= 5 && !STOP.has(w.toLowerCase());
      const acro = w.length >= 2 && w === w.toUpperCase() && /\p{L}/u.test(w);
      if ((strong || acro) && termRe(w).test(text)) terms.push(w);
    }
  }
  const uniq = [...new Set(terms)].sort((a, b) => b.length - a.length);

  const units: Unit[] = [];
  const pushPlain = (str: string) => {
    for (const m of str.matchAll(/([\p{L}\p{N}]+)|([^\p{L}\p{N}]+)/gu)) {
      units.push(m[1] ? { k: 'w', text: m[1] } : { k: 's', text: m[2] });
    }
  };
  let pos = 0;
  for (const [s, e] of findRanges(text, uniq)) {
    if (s > pos) pushPlain(text.slice(pos, s));
    units.push({ k: 'key', text: text.slice(s, e) });
    pos = e;
  }
  if (pos < text.length) pushPlain(text.slice(pos));

  const words = units.filter((u) => u.k !== 's').length;
  const target = Math.max(3, Math.min(9, Math.round(words / 8)));
  let keys = units.map((u, idx) => (u.k === 'key' ? idx : -1)).filter((x) => x >= 0);
  if (keys.length > 12) keys = keys.filter((_, n) => n % Math.ceil(keys.length / 12) === 0);
  const blanks = new Set(keys);
  if (blanks.size < target) {
    let toggle = false;
    units.forEach((u, idx) => {
      if (blanks.size >= target || u.k !== 'w') return;
      if (u.text.length < 7 || STOP.has(u.text.toLowerCase())) return;
      toggle = !toggle;
      if (toggle) blanks.add(idx);
    });
  }

  const info: PartInfo = {
    f,
    p,
    i,
    text,
    memoChips: memo
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean),
    terms: uniq,
    units,
    blankOrder: [...blanks].sort((a, b) => a - b),
    sentences: splitSentences(text),
    illus: partIllus(f, i),
  };
  cache.set(key, info);
  return info;
}

/** Lecture à voix haute (synthèse vocale du téléphone). */
export const TTS = {
  supported: () => typeof window !== 'undefined' && 'speechSynthesis' in window,
  speak(text: string, onEnd?: () => void) {
    if (!TTS.supported()) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    const vs = speechSynthesis.getVoices();
    const v =
      vs.find((x) => /^fr[-_]FR/i.test(x.lang) && /Audrey|Amélie|Amelie|Thomas|Marie|Google/i.test(x.name)) ||
      vs.find((x) => /^fr/i.test(x.lang));
    if (v) u.voice = v;
    u.onend = u.onerror = () => onEnd?.();
    speechSynthesis.speak(u);
  },
  stop() {
    if (TTS.supported()) speechSynthesis.cancel();
  },
};
