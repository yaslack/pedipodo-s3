// Squelette animé + élastiques. Les os viennent des planches détourées ; chaque segment est la même
// image découpée par un clipPath, puis tournée autour de son articulation.
import React, { useEffect, useId, useRef, useState } from 'react';
import { Box, LmId, MoveId, Muscle, Pt, Seg, ViewId, lm } from '../../data/pedi/muscles';
import { BASE } from '../../utils/pediText';

const IMG = {
  leg: { src: `${BASE}pedi/anat/os-jambe.webp`, w: 1012, h: 1408 },
  foot: { src: `${BASE}pedi/anat/os-pied.webp`, w: 1012, h: 1296 },
};
type Rig = { j: [Pt, Pt, Pt, Pt]; clip: [string, string, string, string, string] };
// Contours de découpe : bassin, cuisse, jambe, pied, orteils
const RIG: Record<'face' | 'dos' | 'profil', Rig> = {
  face: {
    j: [[160, 228], [182, 797], [185, 1280], [110, 1350]],
    clip: [
      '40,20 340,20 340,320 176,320 172,256 160,206 132,204 40,204',
      '60,232 118,234 136,206 160,202 182,222 188,244 172,258 170,330 215,640 245,740 245,802 196,800 172,812 150,800 120,796 60,640',
      '110,796 245,796 245,900 225,1284 196,1284 160,1276 150,1312 132,1312 110,900',
      '30,1268 240,1268 240,1390 30,1390',
      '',
    ],
  },
  dos: {
    j: [[852, 228], [828, 797], [828, 1280], [905, 1350]],
    clip: [
      '680,20 980,20 980,204 880,204 852,206 838,256 836,320 680,320',
      '960,232 900,234 878,206 856,202 836,232 840,258 846,330 800,640 768,740 768,802 890,798 900,740 960,400',
      '770,798 900,798 895,1240 871,1296 866,1311 856,1311 848,1276 806,1288 790,1284 780,900',
      '780,1264 980,1264 980,1390 780,1390',
      '',
    ],
  },
  profil: {
    j: [[455, 220], [455, 790], [450, 1285], [597, 1352]],
    clip: [
      '330,40 550,40 550,320 330,320',
      '424,232 424,212 440,198 466,196 484,210 486,232 472,254 474,330 500,420 502,740 515,755 515,820 492,812 480,797 410,797 410,700 440,600 446,440 420,320 418,262',
      '410,796 505,796 505,900 485,1240 475,1268 466,1275 447,1271 440,1310 424,1310 414,1290 412,900',
      '375,1262 602,1262 602,1375 375,1375',
      '589,1262 670,1262 670,1375 589,1375',
    ],
  },
};

/* ---------- mouvements : vue, cadrage, angles [hanche, genou, cheville, orteils] au repos → au bout */
type A4 = [number, number, number, number];
type Anim = { v: ViewId; box: Box; from: A4; to: A4; toe?: 'h' | 'v'; cap: string };
const FOOT: Box = [370, 1150, 300, 260];
const foreleg: Box = [360, 1010, 320, 400];
const dosFoot: Box = [730, 1130, 270, 280];
const Z: A4 = [0, 0, 0, 0];
const ANIM: Record<MoveId, Anim> = {
  hf: { v: 'profil', box: [310, -80, 720, 1480], from: Z, to: [-70, 72, 0, 0], cap: 'La cuisse monte devant' },
  he: { v: 'profil', box: [30, 20, 660, 1380], from: Z, to: [18, 0, 0, 0], cap: 'La cuisse part en arrière' },
  abd: { v: 'face', box: [-330, 20, 680, 1380], from: Z, to: [20, 0, 0, 0], cap: 'La jambe s’écarte' },
  add: { v: 'face', box: [-170, 20, 660, 1380], from: [12, 0, 0, 0], to: [-9, 0, 0, 0], cap: 'La jambe revient au milieu' },
  ri: { v: 'dessus', box: [-660, -720, 1320, 1440], from: Z, to: [-28, 0, 0, 0], cap: 'La pointe tourne en dedans' },
  re: { v: 'dessus', box: [-660, -720, 1320, 1440], from: Z, to: [32, 0, 0, 0], cap: 'La pointe tourne en dehors' },
  kri: { v: 'dessus', box: [-660, -720, 1320, 1440], from: Z, to: [-24, 0, 0, 0], cap: 'La pointe tourne en dedans' },
  kre: { v: 'dessus', box: [-660, -720, 1320, 1440], from: Z, to: [30, 0, 0, 0], cap: 'La pointe tourne en dehors' },
  kf: { v: 'profil', box: [-60, 20, 720, 1380], from: Z, to: [0, 80, 0, 0], cap: 'Le talon va vers la fesse' },
  ke: { v: 'profil', box: [310, -90, 1180, 900], from: [-75, 78, 0, 0], to: [-75, 6, 0, 0], cap: 'La jambe se tend' },
  df: { v: 'profil', box: foreleg, from: [0, 0, 14, 0], to: [0, 0, -20, 0], cap: 'Le pied se relève' },
  pf: { v: 'profil', box: foreleg, from: Z, to: [0, 0, 34, 0], cap: 'Le pied pointe vers le bas' },
  inv: { v: 'dos', box: dosFoot, from: Z, to: [0, 0, 24, 0], cap: 'La plante regarde en dedans' },
  ev: { v: 'dos', box: dosFoot, from: Z, to: [0, 0, -20, 0], cap: 'La plante regarde en dehors' },
  eh: { v: 'profil', box: FOOT, from: Z, to: [0, 0, 0, -42], cap: 'Le gros orteil se relève' },
  eo: { v: 'profil', box: FOOT, from: Z, to: [0, 0, 0, -42], cap: 'Les orteils se relèvent' },
  fh: { v: 'profil', box: FOOT, from: Z, to: [0, 0, 0, 38], cap: 'Le gros orteil appuie' },
  fo: { v: 'profil', box: FOOT, from: Z, to: [0, 0, 0, 38], cap: 'Les orteils se plient' },
  f5: { v: 'profil', box: FOOT, from: Z, to: [0, 0, 0, 38], cap: 'Le petit orteil se plie' },
  ah: { v: 'plante', box: [500, 560, 520, 720], from: Z, to: [15, 0, 0, 0], toe: 'h', cap: 'Il s’écarte du 2e orteil' },
  a5: { v: 'plante', box: [530, 560, 520, 720], from: Z, to: [-20, 0, 0, 0], toe: 'v', cap: 'Il s’écarte du 4e orteil' },
};
const TOE = {
  h: { j: [625, 955] as Pt, clip: '540,958 690,958 690,1250 540,1250' },
  v: { j: [932, 868] as Pt, clip: '910,872 1000,872 1000,1090 925,1090 918,960' },
};

const rot = ([x, y]: Pt, [cx, cy]: Pt, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [x - cx, y - cy];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};
const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Courbe lisse passant par tous les points. */
const curve = (p: Pt[]) => {
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)},${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)},${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`;
  }
  return d;
};
const len = (p: Pt[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

type SP = [number, number, Seg];
/** Tracés d'un muscle dans une vue : chaque origine rejoint un point commun, puis chaque terminaison. */
export function cords(m: Muscle, v: ViewId): { pts: SP[]; o: boolean; t: boolean }[] {
  const at = (ids: LmId[]) => ids.flatMap((id) => (lm(id).at[v] ?? []).map(([x, y]) => [x, y, lm(id).s] as SP));
  const via = m.via?.[v] ?? [];
  const O = at(m.o);
  // droit fémoral : la patella est une étape, pas une 2e fin
  const T = at(m.q === 12 ? ['tubTib'] : m.t);
  const mid = m.q === 12 ? [...via, ...at(['patella'])] : via;
  const heads = O.length ? O.map((o) => [o]) : [[]];
  const tails = T.length ? T.map((t) => [t]) : [[]];
  const out: { pts: SP[]; o: boolean; t: boolean }[] = [];
  heads.forEach((h) => tails.forEach((t) => out.push({ pts: [...h, ...mid, ...t], o: !!h.length, t: !!t.length })));
  return out.filter((c) => c.pts.length > 1);
}

/** Bassin fantôme : sacrum et vertèbres lombaires, absents du modèle osseux. */
const Ghost: React.FC<{ v: ViewId }> = ({ v }) => {
  const mir = (x: number) => (v === 'dos' ? 1012 - x : x);
  const box = (x: number, y: number, w: number, h: number) => <rect key={y} x={v === 'dos' ? mir(x + w) : x} y={y} width={w} height={h} rx={8} />;
  if (v === 'profil')
    return (
      <g className="mf-ghost">
        <path d="M388,62 L352,75 L338,130 L352,190 L372,160 L362,120 Z" />
        {[-70, -28, 14].map((y) => box(368, y, 48, 34))}
        <text x={352} y={222}>sacrum</text>
      </g>
    );
  return (
    <g className="mf-ghost">
      <path d={`M${mir(238)},66 L${mir(318)},56 L${mir(318)},196 L${mir(290)},206 L${mir(238)},150 Z`} />
      {[-70, -28, 14].map((y) => box(262, y, 56, 34))}
      <text x={mir(284)} y={224}>sacrum</text>
    </g>
  );
};

export interface FigProps {
  v: ViewId;
  box: Box;
  m?: Muscle | Muscle[];
  /** couleurs par muscle (plusieurs muscles à la fois) */
  colors?: string[];
  /** animation d'un mouvement (remplace la vue et le cadrage) */
  move?: MoveId;
  /** `p` : points donnés directement (os à palper), sinon ceux du repère */
  dots?: { id: string; k?: 'o' | 't' | 'bad'; p?: Pt[] }[];
  onTap?(id: string): void;
  /** le doigt suit ce trajet, puis appuie */
  finger?: Pt[];
  ends?: boolean;
  draw?: boolean;
  label: string;
}

export const MuscleFig: React.FC<FigProps> = ({ v: v0, box: box0, m, colors, move, dots, onTap, finger, ends = true, draw, label }) => {
  const uid = useId().replace(/[^a-z0-9]/gi, '');
  const svg = useRef<SVGSVGElement>(null);
  const an = move ? ANIM[move] : null;
  const v = an?.v ?? v0;
  const box = an?.box ?? box0;
  const [k, setK] = useState(0);
  const dotPts = (d: { id: string; p?: Pt[] }): Pt[] => d.p ?? lm(d.id as LmId).at[v] ?? [];

  useEffect(() => {
    if (!move) return setK(0);
    if (still()) return setK(1);
    let id = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const s = ((now - t0) / 2200) % 1; // aller, pause, retour, pause
      const e = s < 0.4 ? s / 0.4 : s < 0.55 ? 1 : s < 0.9 ? 1 - (s - 0.55) / 0.35 : 0;
      setK(e * e * (3 - 2 * e));
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [move]);

  const ang = (an ? an.from.map((a, i) => a + (an.to[i] - a) * k) : [0, 0, 0, 0]) as A4;
  const unit = Math.max(box[2], box[3]) / 100; // 1 % du cadre : traits et points gardent la même taille
  const list = m ? (Array.isArray(m) ? m : [m]) : [];
  const foot = v === 'dessus' || v === 'plante';
  const spin = v === 'dessus' && !!an; // rotation : pied vu de dessus, orteils en haut
  const rig = foot ? null : RIG[v as 'face'];

  /** suit l'os qui porte le point */
  const T = ([x, y, s]: SP): Pt => {
    let p: Pt = [x, y];
    if (rig) for (let i = s - 1; i >= 0; i--) if (ang[i]) p = rot(p, rig.j[i], ang[i]);
    if (an?.toe && s === 4) p = rot(p, TOE[an.toe].j, ang[0]);
    return p;
  };
  const tr = (s: number) => {
    if (!rig) return undefined;
    let t = '';
    for (let i = 0; i < s; i++) if (ang[i]) t += `rotate(${ang[i]} ${rig.j[i]}) `;
    return t || undefined;
  };

  const tap = (e: React.PointerEvent) => {
    if (!onTap || !dots || !svg.current) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM()!.inverse());
    let best: string | null = null;
    let bd = unit * 9; // il suffit de viser à côté
    for (const d of dots)
      for (const p of dotPts(d)) {
        const dd = Math.hypot(p[0] - q.x, p[1] - q.y);
        if (dd < bd) [bd, best] = [dd, d.id];
      }
    if (best) onTap(best);
  };

  const image = (cls?: string) => {
    const im = foot ? IMG.foot : IMG.leg;
    return <image href={im.src} width={im.w} height={im.h} className={cls} />;
  };
  const all = spin ? [] : list.flatMap((mm, i) => cords(mm, v).map((c) => ({ ...c, i, q: mm.q })));
  const cx = v === 'dessus' ? 255 : 0;

  return (
    <svg ref={svg} className={`mf ${onTap ? 'tap' : ''}`} viewBox={box.join(' ')} role="img" aria-label={label} onPointerDown={tap}>
      <defs>
        {rig?.clip.map((c, i) => c && (
          <clipPath key={i} id={`${uid}s${i}`}>
            <polygon points={c} />
          </clipPath>
        ))}
        {foot && (
          <clipPath id={`${uid}f`}>
            <rect x={v === 'dessus' ? 0 : 512} y="0" width={v === 'dessus' ? 495 : 500} height="1296" />
          </clipPath>
        )}
        {an?.toe && (
          <>
            <clipPath id={`${uid}t`}>
              <polygon points={TOE[an.toe].clip} />
            </clipPath>
            <mask id={`${uid}m`}>
              <rect x="512" y="0" width="500" height="1296" fill="#fff" />
              <polygon points={TOE[an.toe].clip} fill="#000" />
            </mask>
          </>
        )}
      </defs>

      {spin ? (
        <>
          <path className="mf-axis" d="M0,660 V-690" />
          <g transform={`rotate(${ang[0]} 0 360) rotate(180) translate(${-cx} -640)`}>
            <g clipPath={`url(#${uid}f)`}>{image()}</g>
          </g>
        </>
      ) : an?.toe ? (
        <>
          <g mask={`url(#${uid}m)`}>{image()}</g>
          <g transform={`rotate(${ang[0]} ${TOE[an.toe].j})`}>
            <g clipPath={`url(#${uid}t)`}>{image()}</g>
          </g>
        </>
      ) : foot ? (
        <g clipPath={`url(#${uid}f)`}>{image()}</g>
      ) : (
        <>
          <Ghost v={v} />
          {[0, 4, 3, 1, 2].map((s) => rig!.clip[s] && (
            <g key={s} transform={tr(s)}>
              <g clipPath={`url(#${uid}s${s})`}>{image()}</g>
            </g>
          ))}
        </>
      )}

      {all.map((c, n) => {
        const p = c.pts.map(T);
        const rest = len(c.pts.map(([x, y]) => [x, y] as Pt));
        const fat = Math.min(1.7, Math.max(0.85, 1 + (1 - len(p) / rest) * 3)); // il gonfle quand il raccourcit
        const [a, b] = [p[0], p[p.length - 1]];
        const col = colors?.[c.i];
        const d = curve(p);
        return (
          <g key={`${c.q}-${n}`} className={draw ? 'mf-draw' : undefined}>
            {!col && (
              <linearGradient id={`${uid}g${n}`} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0] + 0.01} y2={b[1] + 0.01}>
                <stop offset="0" stopColor={c.o ? '#F0384A' : '#8A5BD6'} />
                <stop offset="1" stopColor={c.t ? '#2F7DF6' : '#8A5BD6'} />
              </linearGradient>
            )}
            <path d={d} pathLength={1} fill="none" strokeLinecap="round" stroke="rgba(30,15,45,.28)" strokeWidth={unit * 2.5 * fat} />
            <path d={d} pathLength={1} fill="none" strokeLinecap="round" stroke={col ?? `url(#${uid}g${n})`} strokeWidth={unit * 1.8 * fat} />
          </g>
        );
      })}
      {ends &&
        !colors &&
        all.map((c, n) => (
          <g key={`e${n}`}>
            {c.o && <circle className="mf-end o" cx={T(c.pts[0])[0]} cy={T(c.pts[0])[1]} r={unit * 1.9} strokeWidth={unit * 0.55} />}
            {c.t && <circle className="mf-end t" cx={T(c.pts[c.pts.length - 1])[0]} cy={T(c.pts[c.pts.length - 1])[1]} r={unit * 1.9} strokeWidth={unit * 0.55} />}
          </g>
        ))}
      {dots?.map((d) =>
        dotPts(d).map((p, n) => (
          <g key={d.id + n} className={`mf-dot ${d.k ?? ''}`}>
            {!d.k && <circle className="halo" cx={p[0]} cy={p[1]} r={unit * 3} />}
            <circle className="core" cx={p[0]} cy={p[1]} r={unit * (d.k ? 2.2 : 1.7)} strokeWidth={unit * 0.6} />
          </g>
        ))
      )}
      {finger && (
        <g className="mf-finger">
          <path d={curve(finger)} fill="none" strokeWidth={unit * 0.9} strokeDasharray={`${unit * 1.6} ${unit * 1.4}`} />
          <g transform={still() ? `translate(${finger[finger.length - 1]})` : undefined}>
            {!still() && <animateMotion path={curve(finger)} dur="3.2s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;.08;.55;1" />}
            {/* pulpe du doigt posée sur le point */}
            <g transform={`rotate(-38) scale(${unit * 0.72})`}>
              <path d="M-4.2,1.6 a4.2,4.6 0 0 1 8.4,0 V26 H-4.2 Z" strokeWidth=".7" />
              <path className="nail" d="M-2.4,2.2 a2.4,2.8 0 0 1 4.8,0 v1.8 a2.4,1.8 0 0 1 -4.8,0 Z" />
            </g>
          </g>
        </g>
      )}
    </svg>
  );
};

export const animCap = (mv: MoveId) => ANIM[mv].cap;

/** Cadre serré autour des tracés de plusieurs muscles. */
export const boundsOf = (ms: Muscle[], v: ViewId): Box => {
  const p = ms.flatMap((m) => cords(m, v).flatMap((c) => c.pts));
  const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
  const pad = 70;
  const [x, y] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y];
};
