import React from 'react';
import { pediStore, usePedi } from '../../utils/pediStore';
import { Fiche, pc } from '../../utils/pediText';

/** Barre des 8 parties (couleurs du plan), comme RemPodo. */
export const PBar: React.FC<{ fiche: Fiche; big?: boolean }> = ({ fiche, big }) => {
  usePedi();
  const { levels } = pediStore.ficheProgress(fiche);
  return (
    <div className={`pbar ${big ? 'big' : ''}`}>
      {levels.map((lv, i) => (
        <span key={i} className={`pseg lv${Math.min(4, lv)}`} style={{ ['--pc' as string]: pc(i) }} />
      ))}
    </div>
  );
};

/** Anneau des 8 parties (collection). */
export const Ring8: React.FC<{ fiche: Fiche; size?: number }> = ({ fiche, size = 54 }) => {
  usePedi();
  const { levels } = pediStore.ficheProgress(fiche);
  const n = levels.length || 8;
  const r = 22;
  const c = 2 * Math.PI * r;
  const gap = 4;
  const seg = c / n - gap;
  return (
    <svg className="ring8" width={size} height={size} viewBox="0 0 54 54">
      <g transform="rotate(-90 27 27)">
        {levels.map((lv, i) => (
          <circle
            key={i}
            cx="27"
            cy="27"
            r={r}
            className={`arc ${lv >= 4 ? 'full' : lv > 0 ? 'half' : 'none'}`}
            style={{ ['--pc' as string]: pc(i) }}
            strokeDasharray={`${seg} ${c - seg}`}
            strokeDashoffset={-(i * (c / n)) - gap / 2}
          />
        ))}
      </g>
    </svg>
  );
};

/** Texte avec mots-clés surlignés. */
export const Marked: React.FC<{ segs: { t: string; kw: boolean }[] }> = ({ segs }) => (
  <>
    {segs.map((s, i) =>
      s.kw ? (
        <mark key={i} className="kw">
          {s.t}
        </mark>
      ) : (
        <React.Fragment key={i}>{s.t}</React.Fragment>
      )
    )}
  </>
);

/** **gras** → <strong>. */
export const Md: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/\n{2,}/).map((para, i) => (
      <p key={i} style={{ margin: i ? '8px 0 0' : 0 }}>
        {para.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
          seg.startsWith('**') ? <strong key={j}>{seg.slice(2, -2)}</strong> : <React.Fragment key={j}>{seg}</React.Fragment>
        )}
      </p>
    ))}
  </>
);

export const Zoom: React.FC<{ src: string | null; onClose: () => void }> = ({ src, onClose }) =>
  src ? (
    <div className="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-3" onClick={onClose}>
      <img src={src} alt="" className="max-w-full max-h-full rounded-2xl bg-white" />
    </div>
  ) : null;

/** Anneau blanc de la carte du jour (sur le dégradé). */
export const GoalRing: React.FC<{ value: number; max: number; label?: React.ReactNode }> = ({ value, max, label }) => {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="today-ring">
      <svg className="goal-ring" viewBox="0 0 72 72">
        <circle className="gr-bg" cx="36" cy="36" r={r} />
        <circle className="gr-fg" cx="36" cy="36" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value / max))} />
      </svg>
      <b>
        {label ?? (
          <>
            {value}
            <small>/{max}</small>
          </>
        )}
      </b>
    </div>
  );
};
