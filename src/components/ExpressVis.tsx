// Dessins animés de l'Express. Tout est en CSS (classes a-*, rempodo.css) : l'état de base est
// l'état final, donc sans animation (prefers-reduced-motion) le dessin reste lisible.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Check, X } from 'lucide-react';
import type { SceneId, Vis } from '../data/express';

/** **gras** et *italique* dans une ligne. */
export const B: React.FC<{ t: string }> = ({ t }) => (
  <>
    {t.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((s, i) =>
      s.startsWith('**') ? <strong key={i}>{s.slice(2, -2)}</strong> : s.startsWith('*') ? <em key={i}>{s.slice(1, -1)}</em> : <React.Fragment key={i}>{s}</React.Fragment>
    )}
  </>
);

const w = (s: number): React.CSSProperties => ({ ['--w' as string]: `${s}s` });
/** Variables d'animation : décalage (x, y), rotation, échelle, durée, attente, pivot. */
const a = (v: { x?: number; y?: number; r?: number; s?: number; d?: number; w?: number; at?: [number, number] }): React.CSSProperties =>
  ({
    '--x': `${v.x ?? 0}px`,
    '--y': `${v.y ?? 0}px`,
    '--r': `${v.r ?? 0}deg`,
    '--s': v.s ?? 1,
    ...(v.d && { '--d': `${v.d}s` }),
    ...(v.w && { '--w': `${v.w}s` }),
    ...(v.at && { transformOrigin: `${v.at[0]}px ${v.at[1]}px` }),
  }) as React.CSSProperties;

const SKIN = '#F2BC98';
const SKIN2 = '#DE9A72';
const RED = '#E5484D';
const BLUE = '#3B82F6';
const GREEN = '#2FA36B';
const AMBER = '#F0A02B';
const PURPLE = '#8A55C9';
const BONE = '#EFE3C8';
const BONE2 = '#BFAE88';

const T: React.FC<{ x: number; y: number; s?: number; c?: string; l?: boolean; children: React.ReactNode }> = ({ x, y, s = 12.5, c = 'var(--ink)', l, children }) => (
  <text x={x} y={y} fontSize={s} fill={c} textAnchor={l ? 'start' : 'middle'}>
    {children}
  </text>
);
/** Fond d'une moitié de dessin, avec son titre en bas. */
const Half: React.FC<{ i: 0 | 1; t: string; sub?: string; c?: string }> = ({ i, t, sub, c = 'var(--ink)' }) => (
  <>
    <rect x={i * 162 + 1} y={1} width={156} height={168} rx={14} fill="var(--surface)" />
    <T x={i * 162 + 79} y={sub ? 146 : 156} s={14} c={c}>
      {t}
    </T>
    {sub && (
      <T x={i * 162 + 79} y={161} s={11} c="var(--muted)">
        {sub}
      </T>
    )}
  </>
);
const Man: React.FC<{ x: number; y: number; h: number; c?: string }> = ({ x, y, h, c = 'var(--p1)' }) => (
  <g fill={c}>
    <circle cx={x} cy={y - h * 0.86} r={h * 0.14} />
    <rect x={x - h * 0.16} y={y - h * 0.69} width={h * 0.32} height={h * 0.42} rx={h * 0.1} />
    <rect x={x - h * 0.14} y={y - h * 0.4} width={h * 0.11} height={h * 0.4} rx={h * 0.05} />
    <rect x={x + h * 0.03} y={y - h * 0.4} width={h * 0.11} height={h * 0.4} rx={h * 0.05} />
  </g>
);
const Sun: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <circle cx={x} cy={y} r={9} fill={AMBER} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
      <line key={r} x1={x + 12} y1={y} x2={x + 16} y2={y} stroke={AMBER} strokeWidth={3} strokeLinecap="round" transform={`rotate(${r} ${x} ${y})`} />
    ))}
  </g>
);
const Moon: React.FC<{ x: number; y: number }> = ({ x, y }) => <path d={`M${x + 4} ${y - 11}a11 11 0 1 0 8 16a9 9 0 0 1 -8 -16z`} fill={PURPLE} />;
const Toe: React.FC<{ x: number; y: number; c?: string; nail?: string }> = ({ x, y, c = SKIN, nail = '#FBE6DA' }) => (
  <g>
    <path d={`M${x - 30} ${y + 74}V${y + 24}a30 30 0 0 1 60 0V${y + 74}z`} fill={c} />
    <path d={`M${x - 18} ${y + 38}V${y + 20}a18 16 0 0 1 36 0V${y + 38}a18 9 0 0 1 -36 0z`} fill={nail} stroke={SKIN2} strokeWidth={1.5} />
  </g>
);

const SCENES: Record<SceneId, () => React.ReactNode> = {
  demivie: () => (
    <>
      {[100, 50, 25, 12, 6].map((v, i) => (
        <g key={v} className="a-in" style={w(i * 0.5)}>
          <rect x={14 + i * 52} y={132 - v} width={38} height={v} rx={7} fill="var(--p1)" opacity={1 - i * 0.13} />
          <T x={33 + i * 52} y={124 - v}>
            {v} %
          </T>
          <T x={33 + i * 52} y={148} s={11} c="var(--muted)">
            {i}
          </T>
          {i > 0 && (
            <T x={7 + i * 52} y={86 - v / 3} s={12} c="var(--p2)">
              ÷2
            </T>
          )}
        </g>
      ))}
      <g className="a-in" style={w(2.8)}>
        <T x={292} y={124}>1 %</T>
        <rect x={276} y={130} width={32} height={2} fill="var(--p1)" />
        <T x={292} y={148} s={11} c="var(--muted)">7</T>
      </g>
      <T x={160} y={165} s={11} c="var(--muted)">nombre de demi-vies passées</T>
    </>
  ),
  vd: () => (
    <>
      <Half i={0} t="Petit Vd" sub="il reste dans le sang" />
      <Half i={1} t="Grand Vd" sub="il file dans les tissus" />
      {[0, 162].map((o) => (
        <g key={o}>
          <rect x={o + 14} y={62} width={130} height={62} rx={10} fill={AMBER} opacity={0.22} />
          <rect x={o + 14} y={20} width={130} height={34} rx={17} fill={RED} opacity={0.25} />
          <T x={o + 79} y={16} s={10} c="var(--muted)">sang</T>
          <T x={o + 79} y={75} s={10} c="var(--muted)">tissus, graisse</T>
        </g>
      ))}
      {[30, 52, 74, 96, 118].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={37} r={6} fill="var(--p1)" className="a-move" style={a({ x: 12, d: 1.4 + i * 0.1 })} />
          <circle cx={x + 166} cy={i === 2 ? 37 : 100 + (i % 2) * 8} r={6} fill="var(--p1)" className={i === 2 ? undefined : 'a-from'} style={a({ y: -64, d: 3, w: i * 0.25 })} />
        </g>
      ))}
    </>
  ),
  phases: () => (
    <>
      {(
        [
          ['I', 3, 'en bonne', 'santé'],
          ['II', 6, 'malades :', 'la dose'],
          ['III', 16, 'bénéfice /', 'risque'],
          ['IV', 30, 'après la', 'vente'],
        ] as const
      ).map(([n, c, t, u], i) => (
        <g key={n} className="a-in" style={w(i * 0.7)}>
          <rect x={2 + i * 80} y={2} width={76} height={166} rx={12} fill="var(--surface)" />
          <T x={40 + i * 80} y={26} s={19} c={['var(--p6)', 'var(--p1)', 'var(--p3)', 'var(--p2)'][i]}>
            {n}
          </T>
          {Array.from({ length: c }, (_, j) => (
            <Man key={j} x={12 + i * 80 + (j % 5) * 14} y={52 + Math.floor(j / 5) * 15} h={14} c={['var(--p6)', 'var(--p1)', 'var(--p3)', 'var(--p2)'][i]} />
          ))}
          <T x={40 + i * 80} y={146} s={11}>{t}</T>
          <T x={40 + i * 80} y={160} s={11}>{u}</T>
        </g>
      ))}
    </>
  ),
  bebe: () => (
    <>
      <g strokeLinecap="round" strokeLinejoin="round" fill="none" stroke={SKIN} strokeWidth={15}>
        <path d="M140 84L112 78L116 52" className="a-move" style={a({ r: 7, at: [140, 84], d: 1.6 })} />
        <path d="M180 84L208 78L204 52" className="a-move" style={a({ r: -7, at: [180, 84], d: 1.8 })} />
        <path d="M148 122L118 128L136 150" className="a-move" style={a({ r: 6, at: [148, 122], d: 1.3 })} />
        <path d="M172 122L202 128L184 150" className="a-move" style={a({ r: -6, at: [172, 122], d: 1.5 })} />
      </g>
      <rect x={134} y={68} width={52} height={66} rx={24} fill="#fff" stroke={SKIN2} strokeWidth={1.5} />
      <g className="a-move" style={a({ r: 34, at: [160, 70], d: 1.9 })}>
        <circle cx={160} cy={42} r={28} fill={SKIN} />
        <path d="M150 42q3 4 6 0M164 42q3 4 6 0" stroke="#5b3a29" strokeWidth={2} fill="none" />
        <circle cx={160} cy={53} r={3} fill="#C45B4A" />
      </g>
      <T x={48} y={40} c="var(--p2)">Tête et dos</T>
      <T x={48} y={56} c="var(--p2)">MOUS</T>
      <T x={270} y={118} c="var(--p1)">Bras, jambes</T>
      <T x={270} y={134} c="var(--p1)">REPLIÉS</T>
    </>
  ),
  taille: () => (
    <>
      <line x1={6} y1={140} x2={314} y2={140} stroke="var(--border-strong)" strokeWidth={2} />
      {(
        [
          [50, 'naissance'],
          [75, '1 an'],
          [100, '4 ans'],
          [130, '10 ans'],
          [170, 'adulte'],
        ] as const
      ).map(([cm, t], i) => (
        <g key={cm} className="a-in" style={w(i * 0.5)}>
          <Man x={34 + i * 63} y={140} h={cm * 0.66} c={['var(--p7)', 'var(--p4)', 'var(--p2)', 'var(--p1)', 'var(--p3)'][i]} />
          <T x={34 + i * 63} y={132 - cm * 0.66} s={13}>
            {i === 4 ? 'parents' : `${cm} cm`}
          </T>
          <T x={34 + i * 63} y={156} s={11} c="var(--muted)">{t}</T>
        </g>
      ))}
      <T x={66} y={74} s={11} c="var(--p6)">+25</T>
      <T x={192} y={32} s={11} c="var(--p6)">+5 cm par an</T>
    </>
  ),
  dodo: () => (
    <>
      <rect x={60} y={56} width={170} height={84} rx={14} fill="var(--surface)" stroke={BONE2} strokeWidth={5} />
      <circle cx={104} cy={98} r={21} fill={SKIN} />
      <path d="M95 96q4 4 8 0M106 96q4 4 8 0" stroke="#5b3a29" strokeWidth={2} fill="none" />
      <circle cx={104} cy={107} r={4} fill="var(--p1)" />
      <path d="M124 78h52a26 20 0 0 1 0 40h-52q-6 -20 0 -40z" fill="var(--p5)" className="a-move" style={a({ s: 1.04, at: [150, 98], d: 1.6 })} />
      <T x={158} y={102} s={11} c="#fff">turbulette</T>
      {[0, 1, 2].map((i) => (
        <text key={i} x={118 + i * 10} y={48 - i * 13} fontSize={13 + i * 4} fill="var(--p3)" className="a-blink" style={a({ w: i * 0.5 })}>
          z
        </text>
      ))}
      <T x={28} y={70} s={15} c="var(--p2)">18-20</T>
      <T x={28} y={85} s={12} c="var(--p2)">°C</T>
      {['oreiller', 'couette', 'peluche'].map((t, i) => (
        <g key={t} className="a-in" style={w(0.6 + i * 0.5)}>
          <T x={276} y={70 + i * 26} s={13} c="var(--muted)">{t}</T>
          <line x1={246} y1={66 + i * 26} x2={306} y2={66 + i * 26} stroke={RED} strokeWidth={3} strokeLinecap="round" />
        </g>
      ))}
      <T x={146} y={160}>Sur le DOS, lit vide</T>
    </>
  ),
  fragile: () => (
    <>
      <path d="M10 60H100Q150 60 180 92H240V146H310" fill="none" stroke="var(--border-strong)" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={50} cy={43} r={14} fill="var(--p6)" className="a-move" style={a({ x: 156, y: 32, d: 2.6 })} />
      <T x={52} y={82} c="var(--p6)">Robuste</T>
      <T x={204} y={116} c="var(--p4)">Fragile</T>
      <T x={277} y={134} c="var(--p2)">Dépendant</T>
      <T x={142} y={28} s={13} c="var(--p6)">on peut revenir</T>
      <path d="M176 40H100l9 -6M100 40l9 6" stroke="var(--p6)" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M262 84v28l-6 -8M262 112l6 -8" stroke="var(--p2)" strokeWidth={3} fill="none" strokeLinecap="round" className="a-blink" />
      <T x={278} y={62} s={11} c="var(--p2)">presque</T>
      <T x={278} y={76} s={11} c="var(--p2)">sans retour</T>
    </>
  ),
  gradient: () => (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} className="a-in" style={w(i * 0.4)}>
          <rect x={8 + i * 61} y={132 - i * 18} width={58} height={16 + i * 18} rx={5} fill="var(--p1)" opacity={0.35 + i * 0.15} />
          <Man x={37 + i * 61} y={131 - i * 18} h={38} c={['var(--p2)', 'var(--p4)', 'var(--p5)', 'var(--p6)', 'var(--p3)'][i]} />
        </g>
      ))}
      <T x={40} y={164} s={12}>Ouvrier</T>
      <T x={280} y={164} s={12}>Cadre</T>
      <path d="M40 74L196 18" stroke="var(--p6)" strokeWidth={3} strokeDasharray="6 6" />
      <T x={86} y={34} s={16} c="var(--p6)">+ 6 ans de vie</T>
    </>
  ),
  verres: () => (
    <>
      {(
        [
          ['M26 34h52l-5 78h-42z', 34, 78, AMBER, 'Bière', '25 cL', 52],
          ['M132 34h56q0 40 -28 42q-28 -2 -28 -42z', 34, 42, '#A8324A', 'Vin', '10 cL', 160],
          ['M250 74h36l-4 38h-28z', 74, 38, '#D9A441', 'Fort', '3 cL', 268],
        ] as const
      ).map(([d, y, h, c, t, v, x], i) => (
        <g key={t}>
          <path d={d} fill={c} className="a-fill" style={a({ at: [x, y + h], w: i * 0.5 })} />
          <path d={d} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinejoin="round" />
          {i === 1 && <path d="M160 76v34M144 112h32" stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />}
          <T x={x} y={22} s={13}>{t} · {v}</T>
          <g className="a-in" style={w(1.6 + i * 0.3)}>
            <rect x={x - 27} y={122} width={54} height={26} rx={13} fill="var(--p2)" />
            <T x={x} y={140} s={15} c="#fff">10 g</T>
          </g>
        </g>
      ))}
      <T x={106} y={140} s={18}>=</T>
      <T x={214} y={140} s={18}>=</T>
      <T x={160} y={165} s={11} c="var(--muted)">des grammes, pas des centilitres</T>
    </>
  ),
  sarcomere: () => (
    <>
      {[44, 76, 108].map((y) => (
        <g key={y}>
          <rect x={92} y={y - 5} width={136} height={10} rx={5} fill={RED} />
          {[100, 116, 132, 184, 200, 216].map((x) => (
            <g key={x} stroke={RED} strokeWidth={3} strokeLinecap="round">
              <line x1={x} y1={y - 5} x2={x + (x < 160 ? -4 : 4)} y2={y - 11} />
              <line x1={x} y1={y + 5} x2={x + (x < 160 ? -4 : 4)} y2={y + 11} />
            </g>
          ))}
        </g>
      ))}
      {[0, 1].map((s) => (
        <g key={s} className="a-move" style={a({ x: s ? -26 : 26, d: 1.8 })} fill={BLUE}>
          <path d={s ? 'M296 26l6 9l-6 9l6 9l-6 9l6 9l-6 9l6 9l-6 9l6 9l-6 9l6 9' : 'M24 26l-6 9l6 9l-6 9l6 9l-6 9l6 9l-6 9l6 9l-6 9l6 9l-6 9'} fill="none" stroke="var(--ink)" strokeWidth={4} />
          {[28, 60, 92, 124].map((y) => (
            <rect key={y} x={s ? 194 : 22} y={y - 2} width={104} height={5} rx={2.5} />
          ))}
        </g>
      ))}
      <T x={94} y={154} c={BLUE}>Actine : elle glisse</T>
      <T x={240} y={154} c={RED}>Myosine : elle tire</T>
    </>
  ),
  jnm: () => (
    <>
      <path d="M130 0v22q-46 6 -46 34q0 12 14 12h124q14 0 14 -12q0 -28 -46 -34v-22z" fill="var(--p4)" opacity={0.85} />
      <T x={160} y={42} s={13} c="#fff">Nerf</T>
      <rect x={20} y={112} width={280} height={56} rx={12} fill={RED} opacity={0.8} className="a-flash" />
      <T x={160} y={152} s={14} c="#fff">Muscle : il s’allume !</T>
      {[110, 135, 160, 185, 210].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 8} 106v12M${x + 8} 106v12`} stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />
          <circle cx={x} cy={64} r={5} fill="var(--p6)" className="a-go" style={a({ y: 38, d: 2.4, w: i * 0.12 })} />
          <circle cx={x} cy={92} r={3.5} fill={BLUE} className="a-go" style={a({ y: 38, d: 2.4, w: 1.1 + i * 0.1 })} />
        </g>
      ))}
      <T x={40} y={90} s={12} c="var(--p6)">acétylcholine</T>
      <T x={272} y={90} s={12} c={BLUE}>Na⁺ entre</T>
    </>
  ),
  force: () => (
    <>
      <path d="M20 112Q70 108 100 62Q160 -22 220 62Q250 108 300 112" fill="none" stroke="var(--p1)" strokeWidth={5} pathLength={1} className="a-draw" />
      {(
        [
          [58, 100, 'Trop court', 'ça se chevauche', RED],
          [160, 20, 'Idéal', 'force maximale', GREEN],
          [262, 100, 'Trop étiré', 'ça s’écarte', RED],
        ] as const
      ).map(([x, y, t, u, c], i) => (
        <g key={t} className="a-in" style={w(0.8 + i * 0.5)}>
          <circle cx={x} cy={y} r={9} fill={c} stroke="#fff" strokeWidth={3} />
          <T x={x} y={150} c={c}>{t}</T>
          <T x={x} y={164} s={10.5} c="var(--muted)">{u}</T>
          <g transform={`translate(${x} 130)`}>
            <rect x={-18} y={-3} width={36} height={6} rx={3} fill={RED} />
            <rect x={[-26, -38, -50][i]} y={-8} width={30} height={3} fill={BLUE} />
            <rect x={[-4, 8, 20][i]} y={-8} width={30} height={3} fill={BLUE} />
          </g>
        </g>
      ))}
    </>
  ),
  contraction: () => (
    <>
      {(
        [
          ['Concentrique', 'il raccourcit', -70, 0],
          ['Excentrique', 'il freine en s’allongeant', 0, -70],
          ['Isométrique', 'il ne bouge pas', -45, -45],
        ] as const
      ).map(([t, u, from, to], i) => (
        <g key={t} transform={`translate(${i * 107} 0)`}>
          <rect x={1} y={1} width={103} height={168} rx={12} fill="var(--surface)" />
          <g stroke={SKIN} strokeWidth={15} strokeLinecap="round">
            <line x1={36} y1={30} x2={36} y2={92} />
            <g transform={`rotate(${i === 2 ? -45 : 0} 36 92)`}>
              <g className={i === 2 ? 'a-move' : i === 0 ? 'a-way' : 'a-from'} style={a(i === 2 ? { r: 2, at: [36, 92], d: 0.12 } : { r: from || to, at: [36, 92], d: 2.6 })}>
                <line x1={36} y1={92} x2={80} y2={92} />
                <path d="M80 80v24" stroke="var(--ink)" strokeWidth={5} />
                <path d="M74 78h12M74 106h12" stroke="var(--ink)" strokeWidth={8} />
              </g>
            </g>
          </g>
          <ellipse cx={42} cy={60} rx={9} ry={20} fill={RED} className={i === 2 ? undefined : i === 0 ? 'a-way' : 'a-from'} style={a({ s: 0.72, at: [42, 50], d: 2.6 })} />
          <T x={52} y={138} s={13}>{t}</T>
          <T x={52} y={154} s={i === 1 ? 8.6 : 10.5} c="var(--muted)">{u}</T>
        </g>
      ))}
    </>
  ),
  course: () => (
    <>
      {[
        ['II', 'rapide, puis épuisée', 46, 'var(--p2)'],
        ['I', 'lente, mais elle arrive', 116, 'var(--p6)'],
      ].map(([n, t, y, c], i) => (
        <g key={n as string}>
          <rect x={6} y={(y as number) - 8} width={308} height={32} rx={16} fill="var(--surface)" />
          <line x1={24} y1={(y as number) + 8} x2={290} y2={(y as number) + 8} stroke="var(--border-strong)" strokeWidth={2} strokeDasharray="7 7" />
          <g className={i ? 'a-slow' : 'a-sprint'}>
            <circle cx={i ? 288 : 176} cy={(y as number) + 8} r={14} fill={c as string} />
            <T x={i ? 288 : 176} y={(y as number) + 13} s={14} c="#fff">
              {n}
            </T>
          </g>
          <T x={14} y={(y as number) - 16} l c={c as string}>
            Type {n} : {t}
          </T>
        </g>
      ))}
      <path d="M306 34v44M306 104v44" stroke="var(--ink)" strokeWidth={3} strokeDasharray="5 5" />
      <T x={160} y={166} s={11} c="var(--muted)">sprint contre marathon</T>
    </>
  ),
  coeur: () => (
    <>
      <g className="a-beat" style={a({ at: [120, 90] })}>
        <path d="M120 156C60 116 40 86 48 54C54 26 98 20 120 50C142 20 186 26 192 54C200 86 180 116 120 156z" fill={RED} opacity={0.88} />
        <path d="M50 76H190M120 50V150" stroke="#fff" strokeWidth={3} opacity={0.6} />
        <path d="M74 48Q100 66 120 76V108M120 108Q100 124 88 106M120 108Q140 124 152 106" stroke={AMBER} strokeWidth={5} fill="none" strokeLinecap="round" pathLength={1} className="a-signal" />
        <circle cx={74} cy={48} r={8} fill={AMBER} stroke="#fff" strokeWidth={2.5} />
      </g>
      <T x={200} y={36} l c="var(--p4)">Nœud sinusal</T>
      <T x={200} y={51} l s={11} c="var(--muted)">dans l’oreillette</T>
      <path d="M196 34Q130 12 82 40" stroke="var(--p4)" strokeWidth={2} fill="none" strokeDasharray="4 4" />
      <T x={204} y={108} l c="var(--p4)">Faisceau de His</T>
      <T x={204} y={123} l s={11} c="var(--muted)">vers les ventricules</T>
      <path d="M200 104L126 98" stroke="var(--p4)" strokeWidth={2} fill="none" strokeDasharray="4 4" />
    </>
  ),
  croise: () => (
    <>
      <path d="M156 12C120 4 108 40 128 54Q140 62 156 56z" fill={RED} className="a-blink" />
      <path d="M164 12C200 4 212 40 192 54Q180 62 164 56z" fill="var(--p7)" opacity={0.55} />
      <g strokeLinecap="round" strokeWidth={13}>
        <path d="M160 72V118" stroke={SKIN} strokeWidth={34} />
        <path d="M144 78L108 108M150 124L142 158" stroke={SKIN} />
        <path d="M176 78L212 108M170 124L178 158" stroke="#A9A3AE" />
      </g>
      <path d="M140 36Q150 62 160 68Q176 76 206 102" stroke="var(--ink)" strokeWidth={2.5} strokeDasharray="5 5" fill="none" />
      <path d="M180 36Q170 62 160 68Q144 76 114 102" stroke="var(--border-strong)" strokeWidth={2.5} strokeDasharray="5 5" fill="none" />
      <T x={58} y={30} c={RED}>Lésion à</T>
      <T x={58} y={46} s={15} c={RED}>GAUCHE</T>
      <T x={266} y={112}>Paralysie à</T>
      <T x={266} y={128} s={15}>DROITE</T>
      <T x={52} y={160} s={11} c="var(--muted)">vu de dos</T>
    </>
  ),
  reflexe: () => (
    <>
      <Half i={0} t="Central" sub="vif, raide, Babinski" c="var(--p2)" />
      <Half i={1} t="Périphérique" sub="rien, muscle mou qui fond" c="var(--p1)" />
      {[0, 162].map((o) => (
        <g key={o} strokeLinecap="round">
          <line x1={o + 22} y1={52} x2={o + 82} y2={52} stroke={SKIN} strokeWidth={o ? 15 : 21} />
          <g className={o ? undefined : 'a-kick'} style={a({ r: -48, at: [82, 52], d: 1.6 })}>
            <path d={`M${o + 82} 52v52h15`} stroke={SKIN} strokeWidth={o ? 13 : 18} fill="none" strokeLinejoin="round" />
          </g>
          <g className="a-hit" style={a({ r: 42, at: [o + 136, 22], d: 1.6 })}>
            <line x1={o + 136} y1={22} x2={o + 106} y2={62} stroke="var(--ink)" strokeWidth={4} />
            <path d={`M${o + 98} 56l14 11`} stroke={RED} strokeWidth={10} />
          </g>
        </g>
      ))}
    </>
  ),
  yeux: () => (
    <>
      {(
        [
          ['III', 'Oculomoteur', 'presque tout, et la paupière', -11, -9],
          ['IV', 'Pathétique', 'vers le bas (escaliers)', -9, 9],
          ['VI', 'Abducens', 'vers l’extérieur', 16, 0],
        ] as const
      ).map(([n, t, u, x, y], i) => (
        <g key={n} transform={`translate(${i * 107} 0)`}>
          <rect x={1} y={1} width={103} height={168} rx={12} fill="var(--surface)" />
          <T x={52} y={26} s={19} c={['var(--p1)', 'var(--p4)', 'var(--p2)'][i]}>{n}</T>
          <path d="M16 68Q52 34 88 68Q52 102 16 68z" fill="#fff" stroke="var(--ink)" strokeWidth={3} />
          <g className="a-move" style={a({ x, y, d: 1.3 })}>
            <circle cx={52} cy={68} r={13} fill="var(--p5)" />
            <circle cx={52} cy={68} r={6} fill="#1d1d28" />
          </g>
          <path d="M10 56q-7 24 0 34" stroke={SKIN2} strokeWidth={3} fill="none" strokeLinecap="round" />
          <T x={52} y={122} s={13}>{t}</T>
          {u.length > 20 ? (
            <>
              <T x={52} y={139} s={10.5} c="var(--muted)">{u.slice(0, u.indexOf(',') + 1 || u.indexOf(' ('))}</T>
              <T x={52} y={153} s={10.5} c="var(--muted)">{u.slice(u.indexOf(',') + 1 || u.indexOf(' ('))}</T>
            </>
          ) : (
            <T x={52} y={139} s={10.5} c="var(--muted)">{u}</T>
          )}
        </g>
      ))}
    </>
  ),
  parkinson: () => (
    <>
      <g strokeLinecap="round" fill="none" stroke="var(--p1)" strokeWidth={14}>
        <circle cx={84} cy={34} r={9} fill={SKIN} stroke={SKIN} />
        <path d="M76 56Q58 76 62 104" strokeWidth={24} />
        <g className="a-move" style={a({ x: 5, d: 1.8 })}>
          <path d="M60 108L54 150h9" />
        </g>
        <path d="M66 108L74 150h9" />
        <path d="M72 64L78 92L98 90" stroke={SKIN} strokeWidth={9} />
        <g className="a-move" style={a({ r: 24, at: [98, 90], d: 0.14 })}>
          <path d="M98 90l10 4" stroke={SKIN} strokeWidth={10} />
        </g>
      </g>
      {(
        [
          ['R', 'Raideur'],
          ['A', 'Akinésie : tout est lent'],
          ['T', 'Tremble au REPOS'],
        ] as const
      ).map(([l, t], i) => (
        <g key={l} className="a-in" style={w(0.4 + i * 0.6)}>
          <rect x={134} y={14 + i * 50} width={36} height={36} rx={11} fill={['var(--p1)', 'var(--p4)', 'var(--p2)'][i]} />
          <T x={152} y={39 + i * 50} s={20} c="#fff">{l}</T>
          <T x={178} y={37 + i * 50} s={12} l>{t}</T>
        </g>
      ))}
    </>
  ),
  ptosis: () => (
    <>
      <path d="M40 40Q160 -14 280 40" stroke="var(--border-strong)" strokeWidth={3} strokeDasharray="5 7" fill="none" />
      <Sun x={40} y={40} />
      <Moon x={280} y={40} />
      <T x={40} y={74}>Matin</T>
      <T x={280} y={74}>Soir</T>
      <clipPath id="xeye">
        <path d="M84 104Q160 44 236 104Q160 158 84 104z" />
      </clipPath>
      <g clipPath="url(#xeye)">
        <rect x={80} y={50} width={160} height={110} fill="#fff" />
        <circle cx={160} cy={102} r={25} fill="var(--p5)" />
        <circle cx={160} cy={102} r={11} fill="#1d1d28" />
        <rect x={80} y={8} width={160} height={92} fill={SKIN} className="a-from" style={a({ y: -26, d: 3.4 })} />
      </g>
      <path d="M84 104Q160 44 236 104Q160 158 84 104z" fill="none" stroke="var(--ink)" strokeWidth={4} />
      <T x={160} y={162}>Plus on force, plus ça lâche</T>
    </>
  ),
  avc: () => (
    <>
      <Half i={0} t="Bouché : 80 %" sub="on dissout ou on aspire" c="var(--p1)" />
      <Half i={1} t="Ça saigne : 20 %" sub="surtout pas dissoudre" c="var(--p2)" />
      {[0, 162].map((o) => (
        <rect key={o} x={o + 8} y={44} width={142} height={34} rx={6} fill={RED} opacity={0.22} />
      ))}
      <path d="M92 44q16 16 0 34h24q-14 -18 0 -34z" fill="#5E2B3A" />
      <T x={104} y={100} s={11}>caillot</T>
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={20} cy={54 + (i % 2) * 14} r={6} fill={RED} className="a-go" style={a({ x: 60, d: 2, w: i * 0.5 })} />
      ))}
      <path d="M226 78l6 -7l6 7" fill="var(--surface)" stroke="var(--surface)" strokeWidth={5} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <circle cx={182} cy={54 + (i % 2) * 14} r={6} fill={RED} className="a-go" style={a({ x: 48, d: 2, w: i * 0.4 })} />
          <circle cx={232} cy={76} r={6} fill={RED} className="a-go" style={a({ x: (i - 2) * 16, y: 36, d: 2, w: 0.3 + i * 0.4 })} />
        </g>
      ))}
      <rect x={50} y={8} width={220} height={24} rx={12} fill="var(--ink)" />
      <T x={160} y={25} s={13} c="var(--bg)">D’abord une image du cerveau</T>
    </>
  ),
  myeline: () => (
    <>
      {[46, 118].map((y, r) => (
        <g key={y}>
          <line x1={14} y1={y} x2={306} y2={y} stroke="var(--p4)" strokeWidth={6} strokeLinecap="round" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={24 + i * 56} y={y - 13} width={46} height={26} rx={12} fill={BLUE} opacity={r && [1, 2, 3].includes(i) ? 0.16 : 0.62} strokeDasharray={r ? '4 4' : undefined} stroke={r && [1, 2, 3].includes(i) ? RED : 'none'} strokeWidth={2} />
          ))}
          <circle cx={r ? 14 : 300} cy={y} r={9} fill={AMBER} stroke="#fff" strokeWidth={2.5} className="a-go" style={a(r ? { x: 150, d: 3.4 } : { x: -286, d: 1.1 })} />
        </g>
      ))}
      <T x={14} y={20} l c={BLUE}>Gaine intacte : ça file</T>
      <T x={14} y={92} l c={RED}>SEP : gaine abîmée, le message se perd</T>
      <T x={160} y={160} s={11} c="var(--muted)">le système immunitaire attaque la myéline</T>
    </>
  ),
  lesions: () => (
    <>
      <path d="M0 78H320V126H0z" fill={SKIN} />
      <path d="M0 126H320V138H0z" fill={SKIN2} opacity={0.6} />
      {(
        [
          ['Macule', 'plate', 'M12 78h40v5h-40z', RED],
          ['Papule', 'bosse', 'M76 78q20 -28 40 0z', '#D9604F'],
          ['Vésicule', 'eau, petite', 'M146 78a14 14 0 0 1 28 0z', '#BFE1FF'],
          ['Bulle', 'eau, grosse', 'M198 78a26 30 0 0 1 52 0z', '#BFE1FF'],
          ['Pustule', 'du pus', 'M270 78a18 19 0 0 1 36 0z', '#F4E27A'],
        ] as const
      ).map(([t, u, d, c], i) => (
        <g key={t} className="a-in" style={w(i * 0.5)}>
          <path d={d} fill={c} stroke={i > 1 ? SKIN2 : 'none'} strokeWidth={2.5} />
          <T x={[32, 96, 160, 224, 288][i]} y={i % 2 ? 24 : 40}>{t}</T>
          <T x={[32, 96, 160, 224, 288][i]} y={156} s={11}>{u}</T>
        </g>
      ))}
    </>
  ),
  ongle: () => (
    <>
      <Half i={0} t="Dermatophyte" sub="par le bout (Distal)" c="var(--p4)" />
      <Half i={1} t="Candida" sub="par la Cuticule" c="var(--p2)" />
      {[79, 241].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 42} 128V52a42 44 0 0 1 84 0V128z`} fill={SKIN} />
          <clipPath id={`xn${i}`}>
            <path d={`M${x - 28} 92V42a28 24 0 0 1 56 0V92a28 13 0 0 1 -56 0z`} />
          </clipPath>
          <g clipPath={`url(#xn${i})`}>
            <rect x={x - 30} y={10} width={60} height={100} fill="#FBE6DA" />
            {i === 0 && <path d={`M${x - 30} 10h60v46q-10 12 -18 2q-10 14 -20 4q-12 10 -22 -4z`} fill="#D9B24A" className="a-from" style={a({ y: -46, d: 3 })} />}
          </g>
          <path d={`M${x - 28} 92V42a28 24 0 0 1 56 0V92a28 13 0 0 1 -56 0z`} fill="none" stroke={SKIN2} strokeWidth={2} />
          {i === 1 && <path d={`M${x - 32} 88q32 34 64 0v14q-32 28 -64 0z`} fill={RED} className="a-move" style={a({ s: 1.1, at: [x, 102], d: 0.9 })} />}
        </g>
      ))}
    </>
  ),
  horloge: () => (
    <>
      <Half i={0} t="Mécanique" sub="mal en bougeant, le jour" c="var(--p4)" />
      <Half i={1} t="Inflammatoire" sub="la nuit, raide > 30 min" c="var(--p3)" />
      <Sun x={32} y={30} />
      <Moon x={296} y={30} />
      <g strokeLinecap="round" strokeWidth={9} fill="none" stroke="var(--p1)">
        <circle cx={82} cy={36} r={6} fill="var(--p1)" />
        <path d="M82 54V80" strokeWidth={15} />
        <g className="a-move" style={a({ r: -44, at: [82, 82], d: 0.7 })}>
          <path d="M82 82L96 102L94 122" />
        </g>
        <g className="a-move" style={a({ r: 44, at: [82, 82], d: 0.7 })}>
          <path d="M82 82L70 102L60 120" />
        </g>
      </g>
      <circle cx={96} cy={102} r={9} fill={RED} className="a-blink" />
      <path d="M176 66V124M176 112H306V124" stroke={BONE2} strokeWidth={6} strokeLinecap="round" fill="none" />
      <circle cx={194} cy={92} r={10} fill={SKIN} />
      <path d="M206 106V92q0 -8 10 -8h70q12 0 12 12v10z" fill="var(--p5)" />
      <circle cx={262} cy={86} r={10} fill={RED} className="a-blink" />
      <T x={228} y={66} s={16} c="var(--p3)">3 h 00 !</T>
    </>
  ),
  pogo: () => (
    <>
      <g className="a-from" style={a({ y: -13, d: 2.6 })}>
        <path d="M58 6H122V48Q122 72 90 72Q58 72 58 48z" fill={BONE} stroke={BONE2} strokeWidth={3} />
        <path d="M60 52Q64 71 90 71Q116 71 120 52" stroke="#8C7A55" strokeWidth={8} fill="none" />
      </g>
      <path d="M52 100Q90 78 128 100V164H52z" fill={BONE} stroke={BONE2} strokeWidth={3} />
      <path d="M56 101Q90 82 124 101" stroke="#8C7A55" strokeWidth={8} fill="none" />
      <path d="M52 98l-15 -9l13 20zM128 98l15 -9l-13 20z" fill={RED} className="a-in" style={w(1)} />
      <g fill="#fff" stroke={BLUE} strokeWidth={3} className="a-in" style={w(1.6)}>
        <circle cx={76} cy={124} r={8} />
        <circle cx={102} cy={132} r={6} />
      </g>
      {(
        [
          ['P', 'incement de l’interligne', 'var(--p1)'],
          ['O', 'stéophytes : les becs', RED],
          ['G', 'éodes : les trous', BLUE],
          ['O', 's plus dense au bord', '#8C7A55'],
        ] as const
      ).map(([l, t, c], i) => (
        <g key={i} className="a-in" style={w(0.4 + i * 0.6)}>
          <T x={176} y={34 + i * 37} s={23} c={c}>{l}</T>
          <T x={188} y={32 + i * 37} s={11.5} l>{t}</T>
        </g>
      ))}
    </>
  ),
  deformations: () => (
    <>
      {(
        [
          ['Valgus', 'pieds dehors', 'X'],
          ['Varus', 'pieds dedans', 'O'],
          ['Flessum', 'reste plié', ''],
          ['Recurvatum', 'trop tendu', ''],
        ] as const
      ).map(([t, u, l], i) => (
        <g key={t} transform={`translate(${i * 80} 0)`} stroke={BONE2} strokeWidth={10} strokeLinecap="round" fill="none">
          <rect x={2} y={1} width={76} height={168} rx={12} fill="var(--surface)" stroke="none" />
          {i < 2 ? (
            <>
              <path d={i ? 'M30 20L20 66' : 'M22 20L34 66'} />
              <path d={i ? 'M50 20L60 66' : 'M58 20L46 66'} />
              <path d={i ? 'M20 70L34 114' : 'M34 70L16 114'} className="a-from" style={a({ r: i ? 18 : -22, at: i ? [20, 68] : [34, 68], d: 2 })} stroke={['var(--p2)', 'var(--p1)'][i]} />
              <path d={i ? 'M60 70L46 114' : 'M46 70L64 114'} className="a-from" style={a({ r: i ? -18 : 22, at: i ? [60, 68] : [46, 68], d: 2 })} stroke={['var(--p2)', 'var(--p1)'][i]} />
            </>
          ) : (
            <>
              <path d={i === 2 ? 'M30 20L46 66' : 'M44 20L36 66'} />
              <path d={i === 2 ? 'M46 70L30 112h14' : 'M36 70L48 112h14'} strokeLinejoin="round" className="a-from" style={a({ r: i === 2 ? -20 : 16, at: i === 2 ? [46, 68] : [36, 68], d: 2 })} stroke={i === 2 ? 'var(--p4)' : 'var(--p3)'} />
            </>
          )}
          <g stroke="none">
            <T x={40} y={138} s={i === 3 ? 11.5 : 13}>{t}</T>
            <T x={40} y={153} s={10} c="var(--muted)">{u}</T>
            {l && <T x={40} y={i ? 72 : 108} s={16} c="var(--muted)">{l}</T>}
          </g>
        </g>
      ))}
    </>
  ),
  tiroir: () => (
    <>
      <path d="M118 4H158V62Q176 78 160 92Q138 102 116 92Q102 78 118 62z" fill={BONE} stroke={BONE2} strokeWidth={3} />
      <g className="a-from" style={a({ x: -26, d: 1.5 })}>
        <path d="M134 104H190Q194 118 180 124V168H144V124Q130 118 134 104z" fill={BONE} stroke={BONE2} strokeWidth={3} />
      </g>
      <circle cx={176} cy={78} r={12} fill={BONE} stroke={BONE2} strokeWidth={3} />
      <path d="M128 90L140 98M156 96L172 108" stroke={RED} strokeWidth={6} strokeLinecap="round" />
      <path d="M204 126H244l-11 -8M244 126l-11 8" stroke={RED} strokeWidth={5} fill="none" strokeLinecap="round" className="a-move" style={a({ x: 12, d: 0.75 })} />
      <T x={58} y={58}>Fémur : fixe</T>
      <T x={54} y={138} c={RED}>LCA rompu</T>
      <T x={262} y={90} s={13} c={RED}>Le tibia glisse</T>
      <T x={262} y={106} s={13} c={RED}>vers l’AVANT</T>
      <T x={262} y={160} s={11} c="var(--muted)">Lachman : arrêt mou</T>
    </>
  ),
  thompson: () => (
    <>
      <Half i={0} t="Normal" sub="le pied bouge" c="var(--p6)" />
      <Half i={1} t="Achille rompu" sub="le pied ne bouge pas" c="var(--p2)" />
      {[0, 162].map((o) => (
        <g key={o}>
          <path d={`M${o + 8} 56Q${o + 40} 44 ${o + 72} 54L${o + 112} 62V78L${o + 72} 90Q${o + 40} 96 ${o + 8} 88z`} fill={SKIN} />
          {o > 0 && <path d={`M${o + 88} 54l7 12l-9 8l8 12`} stroke={RED} strokeWidth={4} fill="none" strokeLinecap="round" />}
          <g className={o ? undefined : 'a-move'} style={a({ r: -38, at: [112, 70], d: 0.9 })}>
            <path d={`M${o + 104} 60q18 -2 22 10v44q0 8 -8 8q-7 0 -7 -8V80z`} fill={SKIN2} />
          </g>
          <g stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" fill="none">
            <path d={`M${o + 44} 18v20l-7 -8M${o + 44} 38l7 -8`} className="a-move" style={a({ y: 9, d: 0.9 })} />
            <path d={`M${o + 44} 124v-20l-7 8M${o + 44} 104l7 8`} className="a-move" style={a({ y: -9, d: 0.9 })} />
          </g>
        </g>
      ))}
    </>
  ),
  raynaud: () => (
    <>
      {(
        [
          ['1. Blanc', 'artères fermées', '#F6F1EE', 54],
          ['2. Bleu', 'manque d’oxygène', '#8FA6DC', 160],
          ['3. Rouge', 'le sang revient', '#E8786B', 266],
        ] as const
      ).map(([t, u, c, x], i) => (
        <g key={t} className="a-in" style={w(0.2 + i * 0.9)}>
          <Toe x={x} y={24} c={c} nail={c} />
          <path d={`M${x - 30} 98V48a30 30 0 0 1 60 0V98`} fill="none" stroke="var(--border-strong)" strokeWidth={2} />
          <T x={x} y={124} s={15}>{t}</T>
          <T x={x} y={140} s={11} c="var(--muted)">{u}</T>
        </g>
      ))}
      <path d="M96 60h22l-7 -6M118 60l-7 6M202 60h22l-7 -6M224 60l-7 6" stroke="var(--muted)" strokeWidth={3} fill="none" strokeLinecap="round" />
      <T x={160} y={163} s={11} c="var(--muted)">le bleu manque parfois</T>
    </>
  ),
  hematome: () => (
    <>
      <g transform="translate(-50 0)">
      <path d="M62 170V66a58 56 0 0 1 116 0V170z" fill={SKIN} />
      <clipPath id="xhe">
        <path d="M84 116V60a36 32 0 0 1 72 0V116a36 16 0 0 1 -72 0z" />
      </clipPath>
      <g clipPath="url(#xhe)">
        <rect x={80} y={20} width={80} height={120} fill="#FBE6DA" />
        <ellipse cx={120} cy={92} rx={32} ry={34} fill="#6E2440" className="a-way" style={a({ s: 0.35, at: [120, 92], d: 4.5 })} />
      </g>
      <path d="M84 116V60a36 32 0 0 1 72 0V116a36 16 0 0 1 -72 0z" fill="none" stroke={SKIN2} strokeWidth={3} />
      {[108, 132].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={84} r={5} fill="var(--ink)" stroke="#fff" strokeWidth={2} />
          <circle cx={x} cy={84} r={5} fill={RED} className="a-go" style={a({ x: i ? 34 : -34, y: -44, d: 1.5, w: i * 0.4 })} />
        </g>
      ))}
      </g>
      <T x={148} y={42} l s={14}>Moins de 48 h</T>
      <T x={148} y={60} l s={14}>Plus de 20 % de l’ongle</T>
      <T x={148} y={92} l c="var(--p2)" s={17}>2 petits trous</T>
      <T x={148} y={110} l c="var(--p6)">soulagé tout de suite</T>
    </>
  ),
  verrue: () => (
    <>
      <Half i={0} t="Verrue" sub="mal quand on PINCE" c="var(--p3)" />
      <Half i={1} t="Cor" sub="mal quand on APPUIE" c="var(--p4)" />
      {[0, 162].map((o) => (
        <path key={o} d={`M${o + 10} 72H${o + 148}V122H${o + 10}z`} fill={SKIN} />
      ))}
      <path d="M46 72Q79 46 112 72Q108 108 79 108Q50 108 46 72z" fill="#E3A57F" stroke={SKIN2} strokeWidth={2} />
      {[
        [66, 76],
        [80, 66],
        [92, 78],
        [76, 88],
        [88, 92],
        [66, 90],
      ].map(([x, y]) => (
        <circle key={x + y} cx={x} cy={y} r={3} fill="#1d1d28" />
      ))}
      <g stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" fill="none">
        <path d="M12 40L36 58l-12 0M36 58l-3 -11" className="a-move" style={a({ x: 8, y: 6, d: 0.7 })} />
        <path d="M146 40L122 58l12 0M122 58l3 -11" className="a-move" style={a({ x: -8, y: 6, d: 0.7 })} />
        <path d="M241 14V46l-8 -9M241 46l8 -9" className="a-move" style={a({ y: 12, d: 0.7 })} />
      </g>
      <path d="M213 72Q241 58 269 72z" fill="#EED9A0" stroke={SKIN2} strokeWidth={2} />
      <path d="M230 70h22L241 108z" fill="#EED9A0" stroke={BONE2} strokeWidth={2} />
      <T x={79} y={24} s={11} c="var(--muted)">points noirs</T>
      <T x={284} y={104} s={11}>noyau</T>
    </>
  ),
  phlebite: () => (
    <>
      <path d="M70 8Q56 52 74 98V150H98V98Q112 52 104 8z" fill={SKIN} />
      <path d="M66 150H104V160H66zM144 150H190V160H144z" fill={SKIN2} />
      <path d="M142 8Q112 54 146 104V150H180V104Q212 54 186 8z" fill="#E77F70" className="a-move" style={a({ s: 1.05, at: [164, 60], d: 1 })} />
      <path d="M164 12Q158 60 164 146" stroke="#3E5BB8" strokeWidth={6} fill="none" />
      <circle cx={161} cy={62} r={9} fill="#5E2B3A" />
      <circle cx={161} cy={56} r={5} fill="#5E2B3A" className="a-go" style={a({ y: -52, d: 2.6 })} />
      <T x={218} y={34} l c="var(--p2)">Un SEUL côté</T>
      <T x={218} y={54} l>gonflé, chaud</T>
      <T x={218} y={72} l>douloureux</T>
      <T x={218} y={104} l s={11} c="var(--muted)">un caillot peut</T>
      <T x={218} y={118} l s={11} c="var(--muted)">monter au poumon</T>
      <T x={34} y={86} s={11} c="var(--muted)">normal</T>
    </>
  ),
  /* ---- oral de pédicurie : un dessin par sujet */
  sueur: () => (
    <>
      <path d="M22 112V74q0 -30 40 -30h26V14h46V82q0 30 -30 30z" fill={SKIN} />
      {[36, 60, 84, 108].map((x, i) => (
        <path key={x} d={`M${x} 104q-6 9 0 13q6 -4 0 -13z`} fill={BLUE} className="a-go" style={a({ y: 34, d: 1.7, w: i * 0.4 })} />
      ))}
      <path d="M14 156H140" stroke="var(--border-strong)" strokeWidth={4} strokeLinecap="round" />
      <T x={160} y={28} l s={15} c="var(--p1)">Hyperhidrose</T>
      <T x={160} y={45} l s={12}>trop de sueur</T>
      <T x={160} y={74} l s={15} c="var(--p6)">Bromhidrose</T>
      <T x={160} y={91} l s={12}>les bactéries font l’odeur</T>
      {[178, 206, 234].map((x, i) => (
        <g key={x}>
          <rect x={x - 9} y={142} width={18} height={10} rx={5} fill={GREEN} className="a-move" style={a({ r: 30, at: [x, 147], d: 0.7 })} />
          <path d={`M${x} 136q-6 -7 0 -13q6 -6 0 -11`} stroke={GREEN} strokeWidth={3} fill="none" strokeLinecap="round" className="a-go" style={a({ y: -10, d: 1.8, w: i * 0.4 })} />
        </g>
      ))}
    </>
  ),
  intertrigo: () => (
    <>
      <path d="M14 170V120q0 -24 24 -24h122q22 0 22 24v50z" fill={SKIN} />
      {[34, 72, 108, 141, 169].map((x, i) => (
        <rect key={x} x={x - [21, 16, 15, 14, 12][i]} y={[34, 44, 50, 58, 68][i]} width={[42, 32, 30, 28, 24][i]} height={82} rx={[21, 16, 15, 14, 12][i]} fill={SKIN} />
      ))}
      <ellipse cx={155} cy={108} rx={13} ry={24} fill={RED} opacity={0.35} className="a-pulse" style={a({ at: [155, 108] })} />
      <path d="M155 82q-7 24 0 46q7 -22 0 -46z" fill={RED} stroke="#fff" strokeWidth={2.5} />
      {[
        [150, 60],
        [162, 50],
        [154, 38],
      ].map(([x, y], i) => (
        <g key={y} className="a-go" style={a({ y: 34, d: 2.4, w: i * 0.7 })}>
          <path d={`M${x - 7} ${y}a7 7 0 0 1 14 0z`} fill={PURPLE} />
          <rect x={x - 2} y={y} width={4} height={7} rx={2} fill={PURPLE} />
        </g>
      ))}
      <T x={196} y={44} l s={16} c="var(--p2)">Intertrigo</T>
      <T x={196} y={62} l s={12}>entre les orteils</T>
      <T x={196} y={92} l s={12}>humide, ça gratte</T>
      <T x={196} y={122} l c="var(--p6)">crème ou poudre</T>
      <T x={196} y={140} l s={11} c="var(--muted)">et on sèche bien</T>
    </>
  ),
  onycho: () => (
    <>
      <g transform="translate(-162 6) scale(1.12 1.12)">
        <path d="M199 150V52a42 44 0 0 1 84 0V150z" fill={SKIN} />
        <clipPath id="xoy">
          <path d="M213 92V42a28 24 0 0 1 56 0V92a28 13 0 0 1 -56 0z" />
        </clipPath>
        <g clipPath="url(#xoy)">
          <rect x={211} y={10} width={60} height={100} fill="#FBE6DA" />
          <path d="M211 10h60v62q-10 12 -18 2q-10 14 -20 4q-12 10 -22 -4z" fill="#D9B24A" className="a-from" style={a({ y: -62, d: 4 })} />
        </g>
        <path d="M213 92V42a28 24 0 0 1 56 0V92a28 13 0 0 1 -56 0z" fill="none" stroke={SKIN2} strokeWidth={2} />
        <path d="M226 116h30q-15 9 -30 0z" fill={SKIN2} />
      </g>
      <T x={172} y={34} l s={12}>Du bout vers la base</T>
      <T x={172} y={62} l s={16} c="var(--p4)">1. Prélèvement</T>
      <T x={172} y={94} l s={13}>1 ongle : vernis</T>
      <T x={172} y={114} l s={13}>plusieurs : comprimés</T>
      <T x={172} y={144} l s={15} c="var(--p2)">9 à 12 mois</T>
    </>
  ),
  ampoule: () => (
    <>
      <path d="M10 96H200V140H10z" fill={SKIN2} />
      <path d="M10 82H200V98H10z" fill={SKIN} />
      <g className="a-way" style={a({ s: 1, d: 3 })}>
        <path d="M54 84Q105 22 156 84z" fill="#BFE3FF" stroke={SKIN2} strokeWidth={3} className="a-from" style={a({ s: 0.15, at: [105, 84], d: 3.6 })} />
      </g>
      <g className="a-move" style={a({ x: 34, d: 0.5 })}>
        <path d="M56 12h64q16 0 16 14H56z" fill="var(--ink)" />
        <path d="M66 34h48M60 38l6 -4l-6 -4M120 38l-6 -4l6 -4" stroke="var(--ink)" strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>
      <T x={105} y={72} s={11} c="#22577F">liquide clair</T>
      <T x={105} y={158} s={11} c="var(--muted)">la peau du dessus protège</T>
      <T x={214} y={42} l s={16} c="var(--p1)">Ça frotte</T>
      <T x={214} y={62} l s={12}>ça se décolle</T>
      <T x={214} y={96} l c="var(--p2)">Diabétique :</T>
      <T x={214} y={113} l c="var(--p2)">jamais percer</T>
    </>
  ),
  mpp: () => (
    <>
      <g className="a-move" style={a({ y: 9, d: 0.9 })}>
        <path d="M22 84V46q0 -20 20 -20h130q22 0 22 20v38z" fill={SKIN} />
        <path d="M128 26V58h-22V26z" fill={BONE} stroke={BONE2} strokeWidth={2} />
        <path d="M78 84Q117 62 156 84z" fill="#EED9A0" stroke={BONE2} strokeWidth={2} />
        <path d="M104 84Q106 60 117 58Q128 60 130 84z" fill="#8E1F2E" />
      </g>
      <path d="M12 104H204" stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />
      <T x={108} y={128} s={12}>la corne, et la plaie dessous</T>
      <T x={108} y={146} s={11} c="var(--muted)">elle peut aller jusqu’à l’os</T>
      <T x={214} y={40} l s={15} c="var(--p2)">Il ne sent rien</T>
      <T x={214} y={58} l s={12}>donc il continue</T>
      <T x={214} y={73} l s={12}>de marcher</T>
      <T x={214} y={106} l s={15} c="var(--p6)">Décharge !</T>
    </>
  ),
  smp: () => (
    <>
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${i ? 96 : 6} 0)`}>
          <path d="M20 84V56q0 -14 12 -14h34q12 0 12 14V84q0 14 -14 14H36q-16 0 -16 -14z" fill={SKIN} />
          {[27, 41, 55, 69].map((x, k) => (
            <rect key={x} x={x - 6} y={[22, 14, 12, 18][k]} width={12} height={40} rx={6} fill={SKIN} />
          ))}
          <rect x={i ? 10 : 74} y={48} width={14} height={34} rx={7} fill={SKIN} transform={`rotate(${i ? -28 : 28} ${i ? 17 : 81} 74)`} />
          <ellipse cx={49} cy={72} rx={22} ry={17} fill={RED} className="a-blink" style={w(i * 0.3)} />
        </g>
      ))}
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${i ? 104 : 20} 108)`}>
          <rect x={4} y={4} width={66} height={32} rx={16} fill={SKIN} />
          <ellipse cx={18} cy={20} rx={9} ry={10} fill={RED} className="a-blink" style={w(0.5)} />
          <ellipse cx={54} cy={20} rx={11} ry={11} fill={RED} className="a-blink" style={w(0.7)} />
        </g>
      ))}
      <T x={98} y={162} s={12}>paumes et plantes, des 2 côtés</T>
      <T x={204} y={36} l s={15} c="var(--p2)">Ça brûle</T>
      <T x={204} y={54} l s={12}>sous traitement</T>
      <T x={204} y={69} l s={12}>du cancer</T>
      <T x={204} y={100} l c="var(--p6)">Soin très doux</T>
      <T x={204} y={117} l s={11} c="var(--p6)">+ équipe d’oncologie</T>
    </>
  ),
  formes: () => (
    <>
      {(['Bombé', 'Cuillère', 'Tuile', 'Sillon de Beau'] as const).map((t, i) => (
        <g key={t} className="a-in" style={w(i * 0.45)} transform={`translate(${i * 80} 0)`}>
          <rect x={3} y={6} width={74} height={158} rx={13} fill="var(--surface)" />
          {i < 3 ? (
            <>
              <path d="M12 92q28 -10 56 0v18q-28 12 -56 0z" fill={SKIN} />
              <path
                d={['M16 88Q40 22 64 88', 'M14 62Q40 104 66 62', 'M22 92V64Q22 50 40 50Q58 50 58 64V92'][i]}
                fill="none"
                stroke={['var(--p1)', 'var(--p4)', 'var(--p3)'][i]}
                strokeWidth={8}
                strokeLinecap="round"
                className="a-way"
                style={a({ s: 1.08, at: [40, 80], d: 1.8 })}
              />
            </>
          ) : (
            <>
              <path d="M18 108V56a22 22 0 0 1 44 0V108z" fill={SKIN} />
              <path d="M25 84V54a15 14 0 0 1 30 0V84a15 8 0 0 1 -30 0z" fill="#FBE6DA" stroke={SKIN2} strokeWidth={2} />
              <path d="M26 78q14 7 28 0" stroke={RED} strokeWidth={4} fill="none" strokeLinecap="round" className="a-way" style={a({ y: -28, d: 4 })} />
            </>
          )}
          <T x={40} y={132} s={i === 3 ? 10.5 : 13}>{t}</T>
          <T x={40} y={149} s={9} c="var(--muted)">{['maladie ?', 'creux', 'trop courbé', 'pousse ralentie'][i]}</T>
        </g>
      ))}
    </>
  ),
  belier: () => (
    <>
      <path d="M16 134V96q0 -26 28 -26h70q30 0 30 32q0 32 -30 32z" fill={SKIN} />
      <path d="M92 74Q104 22 158 30Q206 40 190 92Q184 112 168 106Q176 66 148 62Q124 60 122 84z" fill="#C79A45" stroke="#8E6A24" strokeWidth={3} strokeLinejoin="round" className="a-from" style={a({ s: 0.25, r: -30, at: [108, 78], d: 4 })} />
      <path d="M118 48q8 6 8 14M140 38q4 10 2 20M164 42q-2 10 -8 16M180 62q-8 4 -12 10" stroke="#8E6A24" strokeWidth={2.5} fill="none" opacity={0.55} />
      <T x={78} y={156} s={12}>corne de bélier</T>
      <T x={214} y={40} l s={14} c="var(--p4)">Épais</T>
      <T x={214} y={56} l s={11} c="var(--muted)">= onychosis</T>
      <T x={214} y={86} l s={14} c="var(--p2)">+ recourbé</T>
      <T x={214} y={102} l s={11} c="var(--muted)">= gryphose</T>
      <T x={204} y={136} l s={11}>soin / 4 à 8 semaines</T>
    </>
  ),
  couleurs: () => (
    <>
      {(
        [
          ['Brun', 'sang, mélanome', '#5B2B22'],
          ['Blanc', 'petits chocs', '#FFFFFF'],
          ['Jaune', 'mycose, tabac', '#E3B93C'],
          ['Vert', 'Pseudomonas', '#4E9A57'],
        ] as const
      ).map(([t, u, c], i) => (
        <g key={t} className="a-in" style={w(i * 0.45)}>
          <Toe x={41 + i * 79} y={6} />
          {i === 0 ? (
            <path d="M36 14V56l10 0V12z" fill={c} className="a-way" style={a({ s: 1.35, at: [41, 34], d: 2.4 })} />
          ) : (
            <path d={`M${24 + i * 79} 43V27a17 15 0 0 1 34 0V43a17 8 0 0 1 -34 0z`} fill={c} stroke={SKIN2} />
          )}
          <T x={41 + i * 79} y={98} s={14}>{t}</T>
          <T x={41 + i * 79} y={113} s={9.5} c="var(--muted)">{u}</T>
        </g>
      ))}
      <rect x={14} y={126} width={292} height={36} rx={12} fill={RED} className="a-flash" />
      <T x={160} y={149} s={12.5} c="#fff">Bande brune qui s’élargit : dermatologue</T>
    </>
  ),
  eczema: () => (
    <>
      <path d="M10 26H196V138H10z" fill={SKIN} />
      <g opacity={0.8}>
        <ellipse cx={100} cy={86} rx={70} ry={44} fill={RED} opacity={0.18} />
        <ellipse cx={102} cy={84} rx={52} ry={32} fill={RED} opacity={0.28} />
        <ellipse cx={98} cy={86} rx={32} ry={19} fill={RED} opacity={0.4} />
      </g>
      {[
        [82, 78],
        [98, 88],
        [112, 76],
        [92, 98],
        [124, 92],
      ].map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r={4.5} fill="#BFE3FF" stroke="#fff" strokeWidth={1.5} className="a-in" style={w(0.4 + i * 0.25)} />
      ))}
      <g className="a-move" style={a({ x: 26, y: 12, d: 0.28 })}>
        {[0, 13, 26].map((o) => (
          <rect key={o} x={66 + o} y={10 + o / 6} width={11} height={54} rx={5.5} fill={SKIN2} transform="rotate(18 80 40)" />
        ))}
      </g>
      <T x={102} y={157} s={12}>bords flous</T>
      <T x={208} y={46} l s={16} c="var(--p2)">Ça gratte !</T>
      <T x={208} y={76} l s={12}>1. rouge</T>
      <T x={208} y={94} l s={12}>2. vésicules</T>
      <T x={208} y={112} l s={12}>3. ça suinte</T>
      <T x={208} y={130} l s={12}>4. croûtes</T>
    </>
  ),
  tapioca: () => (
    <>
      <path d="M40 152V96q0 -14 14 -18V34a11 11 0 0 1 22 0V72h4V20a11 11 0 0 1 22 0V72h4V26a11 11 0 0 1 22 0V76h4V42a10 10 0 0 1 20 0V120q0 32 -34 32z" fill={SKIN} />
      {[
        [58, 58], [72, 46], [84, 40], [98, 54], [110, 44], [124, 60], [136, 62], [70, 98], [84, 110], [98, 96], [112, 112], [126, 98], [90, 128], [74, 118], [118, 130],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4.6} fill="#fff" stroke="#9CC7E8" strokeWidth={2} className="a-in" style={w(0.3 + i * 0.13)} />
      ))}
      <T x={178} y={46} l s={16} c="var(--p5)">Grains de tapioca</T>
      <T x={178} y={66} l s={12}>doigts, paumes, plantes</T>
      <T x={178} y={98} l c="var(--p2)">Ça démange fort</T>
      <T x={178} y={128} l s={12}>puis ça pèle</T>
      <T x={178} y={143} l s={11} c="var(--muted)">2 à 3 semaines</T>
    </>
  ),
  psoriasis: () => (
    <>
      <Half i={0} t="Peau normale" sub="neuve en 21 jours" c="var(--p6)" />
      <Half i={1} t="Psoriasis" sub="neuve en 3 jours" c="var(--p2)" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((k) => <rect key={`${r}${k}`} x={19 + k * 31} y={104 - r * 13} width={28} height={10} rx={5} fill={SKIN} stroke={SKIN2} strokeWidth={1.5} />)
      )}
      <rect x={65} y={64} width={28} height={10} rx={5} fill={SKIN} stroke={SKIN2} className="a-go" style={a({ y: -26, d: 4 })} />
      {[0, 1, 2, 3, 4, 5, 6].map((r) =>
        [0, 1, 2, 3].map((k) => (
          <rect key={`${r}${k}`} x={181 + k * 31} y={104 - r * 13} width={28} height={10} rx={5} fill={r > 4 ? '#F4EFEA' : '#E8786B'} stroke={r > 4 ? BONE2 : '#B8433C'} strokeWidth={1.5} className="a-in" style={w(r * 0.22 + k * 0.05)} />
        ))
      )}
      <T x={241} y={18} s={11} c="var(--muted)">ça s’empile : squames</T>
    </>
  ),
  erysipele: () => (
    <>
      <path d="M52 8Q38 56 58 102V124H128q20 0 20 16v10H52z" fill={SKIN} transform="translate(0 6)" />
      <path d="M46 14Q38 62 58 108V130H98V106Q112 56 104 14z" fill={RED} className="a-blink" />
      <path d="M46 14Q38 62 58 108V130H98V106Q112 56 104 14z" fill="none" stroke="var(--ink)" strokeWidth={3} strokeDasharray="6 5" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={156} cy={146} r={5} fill={PURPLE} className="a-go" style={a({ x: -72, y: -34, d: 2.2, w: i * 0.6 })} />
      ))}
      <T x={156} y={132} s={10.5} c="var(--p3)">entrée</T>
      <rect x={190} y={16} width={16} height={92} rx={8} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={2} />
      <rect x={194} y={30} width={8} height={80} rx={4} fill={RED} className="a-fill" style={{ ...w(0.4), transformBox: 'fill-box', transformOrigin: 'bottom' }} />
      <circle cx={198} cy={114} r={13} fill={RED} />
      <T x={220} y={38} l s={17} c="var(--p2)">39-40 °C</T>
      <T x={220} y={56} l s={12}>d’un coup</T>
      <T x={220} y={88} l s={12}>jambe rouge,</T>
      <T x={220} y={103} l s={12}>chaude</T>
      <T x={220} y={146} l s={12} c="var(--p6)">antibiotique</T>
    </>
  ),
  valvule: () => (
    <>
      <Half i={0} t="Valvules normales" sub="le sang monte" c="var(--p6)" />
      <Half i={1} t="Varice" sub="le sang redescend" c="var(--p2)" />
      <path d="M58 8H100V130H58z" fill="#C9D6F5" />
      <path d="M58 8V130M100 8V130" stroke="#3E5BB8" strokeWidth={4} />
      <path d="M58 84L76 62M100 84L82 62" stroke="#3E5BB8" strokeWidth={5} strokeLinecap="round" className="a-move" style={a({ y: 2, d: 0.8 })} />
      <path d="M220 8Q188 42 214 70Q190 104 222 130H262Q294 100 268 70Q292 40 262 8z" fill="#C9D6F5" stroke="#3E5BB8" strokeWidth={4} />
      <path d="M210 66L224 50M272 66L258 50" stroke="#3E5BB8" strokeWidth={5} strokeLinecap="round" />
      {[0, 1, 2].map((i) => (
        <React.Fragment key={i}>
          <circle cx={79} cy={118} r={6} fill="#3E5BB8" className="a-go" style={a({ y: -98, d: 2.1, w: i * 0.7 })} />
          <circle cx={231 + i * 10} cy={24} r={6} fill="#3E5BB8" className="a-go" style={a({ y: 92, d: 1.8, w: i * 0.6 })} />
        </React.Fragment>
      ))}
    </>
  ),
  artere: () => (
    <>
      <rect x={10} y={14} width={300} height={54} rx={27} fill="#F6C9C4" />
      <path d="M120 14Q160 54 206 14z" fill="#E7C55A" className="a-from" style={a({ s: 0.3, at: [163, 14], d: 5 })} />
      <path d="M116 68Q160 40 210 68z" fill="#E7C55A" className="a-from" style={a({ s: 0.3, at: [163, 68], d: 5 })} />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={24} cy={i % 2 ? 34 : 50} r={6.5} fill={RED} className="a-go" style={a({ x: 100, d: 1.5, w: i * 0.38 })} />
      ))}
      <circle cx={204} cy={47} r={6.5} fill={RED} className="a-go" style={a({ x: 92, d: 2.6 })} />
      <T x={163} y={84} s={11} c="var(--p4)">plaque de graisse</T>
      {(
        [
          ['1', 'rien', 'var(--p6)'],
          ['2', 'en marchant', 'var(--p4)'],
          ['3', 'au repos', 'var(--p7, #D9622B)'],
          ['4', 'plaie', 'var(--p2)'],
        ] as const
      ).map(([n, t, c], i) => (
        <g key={n} className="a-in" style={w(0.4 + i * 0.5)}>
          <rect x={8 + i * 77} y={96} width={73} height={64} rx={12} fill="var(--surface)" />
          <T x={44.5 + i * 77} y={127} s={24} c={c}>{n}</T>
          <T x={44.5 + i * 77} y={148} s={11}>{t}</T>
        </g>
      ))}
    </>
  ),
  gel: () => (
    <>
      <Half i={0} t="Engelure" sub="0 à 10 °C, humide" c="var(--p3)" />
      <Half i={1} t="Gelure" sub="sous 0 °C : ça gèle" c="var(--p1)" />
      <g transform="translate(79 0)">
        <Toe x={0} y={36} c="#B98AC9" nail="#E9D5EE" />
        <path d="M-46 62q6 -8 0 -16M46 62q-6 -8 0 -16M-54 82q6 -8 0 -16M54 82q-6 -8 0 -16" stroke="var(--p2)" strokeWidth={3} fill="none" strokeLinecap="round" className="a-flash" />
        <T x={0} y={24} s={12}>violet, ça gratte</T>
      </g>
      <g transform="translate(241 0)">
        <Toe x={0} y={36} c="#DDE8F2" nail="#F4FAFF" />
        <path d="M-30 74V60a30 30 0 0 1 60 0V74z" fill="#2B2735" className="a-blink" />
        {[
          [-50, 50],
          [50, 60],
          [-46, 96],
        ].map(([x, y], i) => (
          <g key={i} stroke={BLUE} strokeWidth={3} strokeLinecap="round" className="a-spin" style={a({ at: [x, y] })}>
            <path d={`M${x - 10} ${y}h20M${x - 5} ${y - 9}l10 18M${x + 5} ${y - 9}l-10 18`} />
          </g>
        ))}
        <T x={0} y={24} s={12}>pâle, insensible</T>
      </g>
    </>
  ),
  abcde: () => (
    <>
      {(
        [
          ['A', 'symétrie', 'M14 44Q18 22 36 26Q58 30 48 48Q50 66 30 62Q22 58 14 44z'],
          ['B', 'ords', 'M12 42l8 -10l4 5l8 -13l6 11l12 -4l-2 14l8 9l-12 4l-4 10l-10 -7l-10 6l1 -13z'],
          ['C', 'ouleur', ''],
          ['D', 'iamètre', ''],
          ['E', 'volution', ''],
        ] as const
      ).map(([l, t, d], i) => (
        <g key={l} transform={`translate(${i * 63 + 1} 0)`}>
          <g className="a-in" style={w(i * 0.45)}>
            <rect x={2} y={6} width={59} height={122} rx={12} fill="var(--surface)" />
            {d && <path d={d} fill="#5B2B22" />}
            {i === 2 && (
              <>
                <circle cx={31} cy={44} r={18} fill="#5B2B22" />
                <path d="M31 26a18 18 0 0 1 18 18H31z" fill="#C46A4A" />
                <path d="M31 62a18 18 0 0 1 -18 -18H31z" fill="#1d1d28" />
              </>
            )}
            {i === 3 && (
              <>
                <circle cx={31} cy={38} r={16} fill="#5B2B22" />
                <path d="M15 62H47M15 58v8M47 58v8" stroke="var(--ink)" strokeWidth={2.5} />
              </>
            )}
            {i === 4 && <circle cx={31} cy={44} r={18} fill="#5B2B22" className="a-from" style={a({ s: 0.3, at: [31, 44], d: 3 })} />}
            <T x={31} y={98} s={24} c="var(--p2)">{l}</T>
            <T x={31} y={116} s={11}>{i === 3 ? '6 mm' : t}</T>
          </g>
        </g>
      ))}
      <T x={160} y={154} s={13}>Épaisseur = Breslow. Doute = dermatologue</T>
    </>
  ),
  champi: () => (
    <>
      <Half i={0} t="Fongistatique" sub="il le bloque" c="var(--p4)" />
      <Half i={1} t="Fongicide" sub="il le tue" c="var(--p2)" />
      {[79, 241].map((x, i) => (
        <g key={x} className={i ? 'a-way' : 'a-move'} style={i ? a({ y: 14, r: 88, s: 0.75, at: [x, 92], d: 3 }) : a({ x: 5, d: 0.35 })}>
          <path d={`M${x - 32} 70a32 30 0 0 1 64 0z`} fill={PURPLE} />
          <rect x={x - 11} y={68} width={22} height={40} rx={10} fill={BONE} />
          <circle cx={x - 13} cy={56} r={5} fill="#fff" opacity={0.7} />
          <circle cx={x + 10} cy={52} r={6} fill="#fff" opacity={0.7} />
        </g>
      ))}
      <path d="M32 24H126V116H32zM51 24V116M70 24V116M88 24V116M107 24V116" stroke="var(--p4)" strokeWidth={4} fill="none" strokeLinejoin="round" />
      <path d="M212 28l58 74M270 28l-58 74" stroke={RED} strokeWidth={7} strokeLinecap="round" className="a-flash" />
    </>
  ),
  antisep: () => (
    <>
      {['Nettoyer', 'Rincer', 'Sécher', 'Appliquer', 'Laisser sécher'].map((t, i) => (
        <g key={t} className="a-in" style={w(i * 0.55)}>
          <rect x={10} y={5 + i * 32.5} width={168} height={29} rx={10} fill="var(--surface)" />
          <circle cx={28} cy={19.5 + i * 32.5} r={10} fill={`var(--p${i + 1})`} />
          <T x={28} y={24 + i * 32.5} s={13} c="#fff">{i + 1}</T>
          <T x={48} y={24 + i * 32.5} l s={14}>{t}</T>
        </g>
      ))}
      <rect x={226} y={34} width={46} height={62} rx={9} fill="#9C5A2A" />
      <rect x={236} y={18} width={26} height={18} rx={4} fill="var(--ink)" />
      <rect x={231} y={52} width={36} height={26} rx={4} fill="#fff" />
      <T x={249} y={63} s={8.5} c="#1d1d28">ouvert le</T>
      <T x={249} y={74} s={9.5} c={RED}>4 / 01</T>
      <T x={249} y={122} s={13} c="var(--p2)">1 seul produit</T>
      <T x={249} y={138} s={11} c="var(--muted)">jamais deux mélangés</T>
    </>
  ),
  ains: () => (
    <>
      <Half i={0} t="Comprimé" sub="partout : le médecin" c="var(--p2)" />
      <Half i={1} t="Gel" sub="sur place, peau intacte" c="var(--p6)" />
      <Man x={79} y={130} h={104} c="var(--border-strong)" />
      <rect x={67} y={8} width={24} height={11} rx={5.5} fill={BLUE} className="a-go" style={a({ y: 48, d: 2.4 })} />
      <circle cx={79} cy={70} r={8} fill={RED} className="a-blink" />
      <T x={100} y={62} l s={11} c="var(--p2)">estomac</T>
      <path d="M184 116V84q0 -20 30 -20h22V20h42V92q0 24 -24 24z" fill={SKIN} />
      <circle cx={254} cy={78} r={15} fill={RED} className="a-way" style={a({ s: 0.35, at: [254, 78], d: 3 })} />
      <path d="M232 66q22 -12 44 0" stroke="#8FD3F0" strokeWidth={9} fill="none" strokeLinecap="round" className="a-move" style={a({ y: 18, d: 0.8 })} />
      <Sun x={192} y={28} />
      <path d="M176 44L208 12" stroke={RED} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
};

const MAP = { dessus: 'translate(-8 0)', plante: 'translate(-535 0)' } as const;

/** Met les animations en route quand le dessin arrive à l'écran, en pause sinon. */
export const Visual: React.FC<{ v: Vis }> = ({ v }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '-8% 0px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`xv xv-${v[0]} ${on ? 'on' : ''}`}>
      {draw(v)}
    </div>
  );
};

function draw(v: Vis): React.ReactNode {
  switch (v[0]) {
    case 'x':
      return (
        <svg viewBox="0 0 320 170" className="xs" aria-hidden="true">
          {SCENES[v[1]]()}
        </svg>
      );
    case 'n':
      return v.slice(1).map((it, i) => (
        <div key={i} className="a-in" style={w(i * 0.35)}>
          <b>{it[0]}</b>
          <span>
            <B t={it[1]} />
          </span>
        </div>
      ));
    case 'p':
      return v.slice(1).map((it, i) => (
        <div key={i} className="a-in" style={w(i * 0.4)}>
          <b>
            <B t={it[0]} />
          </b>
          <ArrowRight size={16} strokeWidth={3} className="a-nudge" />
          <span>
            <B t={it[1]} />
          </span>
        </div>
      ));
    case 'l':
      return v.slice(1).map((it, i) => (
        <div key={i} className="a-in" style={w(i * 0.4)}>
          <b>{it[0]}</b>
          <i />
          <span>
            <B t={it[1]} />
          </span>
        </div>
      ));
    case 's':
      return (v.slice(1) as string[]).map((t, i, all) => (
        <React.Fragment key={i}>
          <div className="a-in" style={w(i * 0.5)}>
            <i>{i + 1}</i>
            <span>
              <B t={t} />
            </span>
          </div>
          {i < all.length - 1 && <ArrowDown size={18} strokeWidth={3} className="a-in" style={w(i * 0.5 + 0.3)} />}
        </React.Fragment>
      ));
    case 'r': {
      const items = v.slice(1) as string[];
      return (
        <>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx={100} cy={100} r={62} fill="none" stroke="var(--border-strong)" strokeWidth={5} strokeDasharray="8 8" />
            <circle cx={100} cy={38} r={9} fill="var(--p2)" className="a-spin" style={a({ at: [100, 100] })} />
          </svg>
          {items.map((t, i) => {
            const t2 = (i / items.length) * 2 * Math.PI;
            return (
              <span key={t} style={{ left: `${50 + 32 * Math.sin(t2)}%`, top: `${50 - 40 * Math.cos(t2)}%` }}>
                <B t={t} />
              </span>
            );
          })}
        </>
      );
    }
    case 'vs':
      return ([v[1], v[2]] as string[][]).map((col, c) => (
        <div key={c}>
          <b>
            <B t={col[0]} />
          </b>
          {col.slice(1).map((t, i) => (
            <span key={i} className="a-in" style={w(0.2 + (i * 2 + c) * 0.25)}>
              <B t={t} />
            </span>
          ))}
        </div>
      ));
    case 'ok':
      return ([v[1], v[2]] as string[][]).map((col, c) => (
        <div key={c} className={c ? 'no' : 'yes'}>
          <b>{c ? 'NON' : 'OUI'}</b>
          {col.map((t, i) => (
            <span key={i} className="a-in" style={w(0.2 + (i + c * v[1].length) * 0.3)}>
              {c ? <X size={16} strokeWidth={4} /> : <Check size={16} strokeWidth={4} />}
              <em>
                <B t={t} />
              </em>
            </span>
          ))}
        </div>
      ));
    case 'c': {
      const groups = v.slice(1) as [number, string][];
      let n = 0;
      return (
        <>
          <svg viewBox={`0 0 ${groups.reduce((s, g) => s + g[0], 0) * 31} 62`} aria-hidden="true">
            {groups.flatMap(([k], g) =>
              Array.from({ length: k }, () => {
                const i = n++;
                return (
                  <g key={i} className="a-in" style={w(i * 0.12)}>
                    <Man x={15.5 + i * 31} y={60} h={56} c={['var(--p6)', 'var(--p4)', 'var(--p2)'][g]} />
                  </g>
                );
              })
            )}
          </svg>
          <p>
            {groups.map(([k, t], g) => (
              <span key={t} style={{ color: ['var(--p6)', 'var(--p4)', 'var(--p2)'][g] }}>
                {k} {t}
              </span>
            ))}
          </p>
        </>
      );
    }
    case 'b':
      return (v.slice(1) as [string, number, string][]).map(([t, pct, u], i) => (
        <div key={t}>
          <b>{t}</b>
          <i>
            <s className="a-grow" style={{ width: `${pct}%`, ...w(i * 0.35), background: `var(--p${(i % 6) + 1})` }} />
          </i>
          <span>
            <B t={u} />
          </span>
        </div>
      ));
    case 'f': {
      const pts = v.slice(2) as [number, number, string][];
      return (
        <>
          <svg viewBox="0 0 490 1296" aria-hidden="true">
            <g transform={MAP[v[1]]}>
              <image href={`${import.meta.env.BASE_URL}pedi/anat/os-pied.webp`} width={1012} height={1296} />
              {pts.map(([x, y], i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r={54} fill={`var(--p${i + 1})`} opacity={0.3} className="a-pulse" style={a({ at: [x, y], w: i * 0.3 })} />
                  <circle cx={x} cy={y} r={42} fill={`var(--p${i + 1})`} stroke="#fff" strokeWidth={6} />
                  <text x={x} y={y + 18} fontSize={52} fill="#fff" textAnchor="middle">
                    {i + 1}
                  </text>
                </g>
              ))}
            </g>
          </svg>
          <div>
            {pts.map(([, , t], i) => (
              <span key={i} className="a-in" style={w(0.3 + i * 0.5)}>
                <i style={{ background: `var(--p${i + 1})` }}>{i + 1}</i>
                <em>
                  <B t={t} />
                </em>
              </span>
            ))}
          </div>
        </>
      );
    }
  }
}
