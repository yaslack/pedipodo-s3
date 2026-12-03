// Petits effets « feel good » : sons synthétisés (aucun fichier audio), vibrations et confettis.

const PREFS_KEY = 'pedipodo_fx_prefs_v1';

export interface FxPrefs {
  sound: boolean;
  haptics: boolean;
  volume: number; // 0..1
}

const DEFAULT_PREFS: FxPrefs = { sound: true, haptics: true, volume: 0.5 };

export function loadFxPrefs(): FxPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

let prefs: FxPrefs = typeof window !== 'undefined' ? loadFxPrefs() : DEFAULT_PREFS;

export function getFxPrefs(): FxPrefs {
  return prefs;
}

export function setFxPrefs(next: Partial<FxPrefs>): FxPrefs {
  prefs = { ...prefs, ...next };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
  return prefs;
}

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (!prefs.sound || typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface ToneOpts {
  freq: number;
  start?: number; // s
  dur?: number; // s
  type?: OscillatorType;
  gain?: number;
  slideTo?: number;
}

function tone({ freq, start = 0, dur = 0.15, type = 'sine', gain = 0.25, slideTo }: ToneOpts) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const peak = gain * prefs.volume;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function vibrate(pattern: number | number[]) {
  if (!prefs.haptics) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* ignore */
  }
}

export const sfx = {
  tap() {
    tone({ freq: 880, dur: 0.05, type: 'triangle', gain: 0.08 });
    vibrate(5);
  },
  select() {
    tone({ freq: 660, dur: 0.07, type: 'triangle', gain: 0.12, slideTo: 990 });
    vibrate(8);
  },
  correct() {
    tone({ freq: 659.25, dur: 0.12, type: 'sine', gain: 0.22 });
    tone({ freq: 987.77, start: 0.09, dur: 0.22, type: 'sine', gain: 0.22 });
    vibrate(15);
  },
  partial() {
    tone({ freq: 523.25, dur: 0.12, type: 'sine', gain: 0.18 });
    tone({ freq: 587.33, start: 0.1, dur: 0.18, type: 'sine', gain: 0.16 });
    vibrate(12);
  },
  wrong() {
    tone({ freq: 220, dur: 0.18, type: 'triangle', gain: 0.2, slideTo: 160 });
    vibrate([30, 40, 30]);
  },
  flip() {
    tone({ freq: 420, dur: 0.09, type: 'triangle', gain: 0.1, slideTo: 620 });
    vibrate(6);
  },
  combo(n: number) {
    const base = 523.25 * Math.pow(2, Math.min(n, 8) / 12);
    tone({ freq: base, dur: 0.08, type: 'square', gain: 0.07 });
    tone({ freq: base * 1.5, start: 0.06, dur: 0.12, type: 'square', gain: 0.07 });
  },
  complete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, start: i * 0.1, dur: 0.28, type: 'sine', gain: 0.2 })
    );
    vibrate([20, 50, 20, 50, 40]);
  },
  tick() {
    tone({ freq: 1200, dur: 0.03, type: 'square', gain: 0.04 });
  },
};

// ---------- Confettis (canvas, sans dépendance) ----------
const COLORS = ['#2dd4bf', '#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#34d399'];

export function confetti(opts: { count?: number; originY?: number } = {}) {
  if (typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const count = opts.count ?? 140;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999';
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);
  const c = canvas.getContext('2d');
  if (!c) return;
  c.scale(dpr, dpr);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const oy = (opts.originY ?? 0.35) * H;
  const parts = Array.from({ length: count }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: oy,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 13 - 4,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 8,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));
  const start = performance.now();
  const frame = (now: number) => {
    const t = now - start;
    c.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      c.save();
      c.globalAlpha = Math.max(0, 1 - t / 2600);
      c.translate(p.x, p.y);
      c.rotate(p.r);
      c.fillStyle = p.color;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
      c.restore();
    }
    if (t < 2600) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
