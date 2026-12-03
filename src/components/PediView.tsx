import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Dices,
  Eye,
  ExternalLink,
  Footprints,
  GraduationCap,
  Hand,
  Heart,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import fichesData from '../data/pedi/fiches.json';
import anatData from '../data/pedi/anat.json';
import { PEDI_LINKS } from '../data/pedi/links';
import { ANAT_DAILY, FICHE_LEVELS, PEDI_DAILY, isWeekend, pediStore, usePedi } from '../utils/pediStore';
import { confetti, sfx } from '../utils/fx';

/* ------------------------------------------------------------------ types */
interface Block {
  t: 'txt' | 'li' | 'chips' | 'h' | 'card' | 'badge';
  text?: string;
  term?: string;
  d?: string;
  items?: string[];
  title?: string;
}
interface Check {
  q: string;
  a: string[];
  wrong: string[];
}
interface Part {
  title: string;
  q: string;
  say: string;
  blocks: Block[];
  keys: string[];
  checks: Check[];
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
interface AnatItem {
  q: number;
  name: string;
  reg: string;
  kind: string;
  pos: string;
  how: string;
  chk: string;
  ins: string;
  o: string;
  t: string;
  nerf: string;
  act: string;
  plates: { pl: string; num: number }[];
}
interface Plate {
  src: string;
  w: number;
  h: number;
  num: [number, number, number, string][];
  leg: [string, string, string][];
  notes: string[];
}

const FICHES = fichesData as Fiche[];
const ANAT = anatData as unknown as { regions: Record<string, string>; items: AnatItem[]; plates: Record<string, Plate> };
const BASE = import.meta.env.BASE_URL;
const PC = (i: number) => `var(--p${(i % 8) + 1})`;
const CAT_STYLE: Record<string, string> = {
  peau: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  ongle: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  med: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  vasc: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export type PediEntry = { mode: 'home' | 'fiches' | 'anat' | 'jury'; ficheId?: string; start?: 'recite' | 'anat-quiz' };

/* ------------------------------------------------------------------ petits composants */
const Md: React.FC<{ text: string; className?: string }> = ({ text, className }) => (
  <div className={className}>
    {text.split(/\n{2,}/).map((para, i) => (
      <p key={i} className={i ? 'mt-2' : ''}>
        {para.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
          seg.startsWith('**') ? (
            <strong key={j} className="font-extrabold text-ink">
              {seg.slice(2, -2)}
            </strong>
          ) : (
            <React.Fragment key={j}>{seg}</React.Fragment>
          )
        )}
      </p>
    ))}
  </div>
);

const Zoom: React.FC<{ src: string | null; onClose: () => void }> = ({ src, onClose }) =>
  src ? (
    <div className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-3" onClick={onClose}>
      <img src={src} alt="" className="max-w-full max-h-full rounded-2xl bg-white" />
      <button className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white" aria-label="Fermer">
        <X className="w-6 h-6" />
      </button>
    </div>
  ) : null;

const Btn3D: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'soft' | 'good' | 'warn' | 'bad' }
> = ({ tone = 'primary', className = '', children, ...rest }) => {
  const tones: Record<string, string> = {
    primary: 'bg-teal-500 text-white [--btn-shadow:#C2364A]',
    soft: 'bg-slate-900 text-ink border-2 border-slate-800 btn-soft',
    good: 'bg-emerald-500 text-white [--btn-shadow:#17834D]',
    warn: 'bg-amber-500 text-white [--btn-shadow:#C27A12]',
    bad: 'bg-rose-500 text-white [--btn-shadow:#B8343A]',
  };
  return (
    <button {...rest} className={`btn-3d cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-3 ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
};

const LevelBar: React.FC<{ level: number }> = ({ level }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((i) => (
      <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= level ? (level >= 5 ? 'bg-emerald-500' : 'bg-teal-500') : 'bg-slate-800'}`} />
    ))}
  </div>
);

function partIllus(f: Fiche, i: number): string[] {
  // 17 dessins = couverture + 2 par partie (p1a, p1b…) ; sinon on ne sait pas les rattacher
  if (f.illus.length !== 17) return [];
  return f.illus.filter((s) => new RegExp(`/p${i + 1}[ab]\\.webp$`).test(s));
}
const cover = (f: Fiche) => f.illus.find((s) => s.endsWith('cover.webp'));

/* ------------------------------------------------------------------ liens avec la fac */
type OpenSheet = (ueId: string, sheetId: string) => void;

const FacLinks: React.FC<{ ficheId: string; onOpenSheet: OpenSheet; compact?: boolean }> = ({ ficheId, onOpenSheet, compact }) => {
  const links = PEDI_LINKS[ficheId];
  if (!links?.length) return null;
  const codes = [...new Set(links.map((l) => l.ueCode))].join(' + ');
  return (
    <div className="rounded-3xl border-2 border-dashed border-sky-500/40 bg-sky-500/[0.06] p-4 space-y-2.5">
      <div className="flex items-center gap-2">
        <GraduationCap className="w-5 h-5 text-sky-400" />
        <div className="font-black text-ink">Deux examens d'un coup</div>
        <span className="ml-auto px-2 py-0.5 rounded-md text-[11px] font-black bg-sky-500/15 text-sky-300">{codes} · 7 jan.</span>
      </div>
      {!compact && <p className="text-xs text-slate-400">Ce que tu récites ici sert aussi à Rangueil. Un tour sur le cours de la fac et c'est fait :</p>}
      <div className="space-y-1.5">
        {links.map((l) => (
          <button
            key={l.sheetId}
            onClick={() => {
              sfx.select();
              onOpenSheet(l.ueId, l.sheetId);
            }}
            className="press w-full flex items-center gap-2.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-sky-500/50 p-2.5 text-left cursor-pointer"
          >
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-sky-500/15 text-sky-300 shrink-0">{l.ueCode}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-bold text-ink">{l.label}</span>
              <span className="block text-xs text-slate-400">{l.why}</span>
            </span>
            <ExternalLink className="w-4 h-4 text-slate-500 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ rendu des blocs */
const Blocks: React.FC<{ blocks: Block[]; color: string }> = ({ blocks, color }) => (
  <div className="space-y-1.5 text-sm text-slate-300">
    {blocks.map((b, i) => {
      if (b.t === 'h')
        return (
          <div key={i} className="pt-2 text-[11px] font-black tracking-wider" style={{ color }}>
            {b.text}
          </div>
        );
      if (b.t === 'li')
        return (
          <div key={i} className="flex gap-2">
            <span className="mt-2 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} />
            <span>
              <b className="text-ink">{b.term}</b>
              {b.d ? <span className="text-slate-400"> — {b.d}</span> : null}
            </span>
          </div>
        );
      if (b.t === 'chips')
        return (
          <div key={i} className="flex flex-wrap gap-1.5">
            {b.items?.map((c) => (
              <span key={c} className="px-2.5 py-1 rounded-full text-xs font-bold border" style={{ borderColor: color, color }}>
                {c}
              </span>
            ))}
          </div>
        );
      if (b.t === 'badge')
        return (
          <div key={i} className="inline-block px-3 py-1 rounded-lg text-xs font-black text-white" style={{ background: color }}>
            {b.text}
          </div>
        );
      if (b.t === 'card')
        return (
          <div key={i} className="rounded-xl border border-slate-800 bg-slate-950/50 p-2.5">
            <div className="font-bold text-ink">{b.title}</div>
            {b.items && b.items.length > 0 && <div className="text-xs text-slate-400 mt-0.5">{b.items.join(' · ')}</div>}
          </div>
        );
      return (
        <div key={i} className="flex gap-2">
          <span className="mt-2 w-1 h-1 rounded-full bg-slate-500 shrink-0" />
          <span>{b.text}</span>
        </div>
      );
    })}
  </div>
);

/* ------------------------------------------------------------------ lecture d'une fiche */
const FicheReader: React.FC<{
  fiche: Fiche;
  onBack: () => void;
  onRecite: (jury: boolean) => void;
  onOpenSheet: OpenSheet;
}> = ({ fiche, onBack, onRecite, onOpenSheet }) => {
  const st = usePedi();
  const fp = st.fiches[fiche.id];
  const [zoom, setZoom] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [showLivret, setShowLivret] = useState(false);
  const [quizShown, setQuizShown] = useState<Record<number, boolean>>({});
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const cv = cover(fiche);

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-10">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-400 hover:text-ink cursor-pointer">
        <ArrowLeft className="w-4 h-4" /> Les 25 fiches
      </button>

      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4">
        {cv && (
          <button onClick={() => setZoom(BASE + cv)} className="block w-full rounded-2xl overflow-hidden bg-white cursor-zoom-in">
            <img src={BASE + cv} alt="" className="w-full max-h-56 object-contain" loading="lazy" />
          </button>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${CAT_STYLE[fiche.cat] ?? ''}`}>{fiche.catName}</span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-slate-800 text-slate-300">Fiche #{String(fiche.n).padStart(2, '0')} / 25</span>
          {fp && <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-teal-500/15 text-teal-300">{FICHE_LEVELS[fp.level]}</span>}
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">{fiche.title}</h1>
        <LevelBar level={fp?.level ?? 0} />
        {fiche.sourceNote && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200">⚠️ {fiche.sourceNote}</div>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <Btn3D onClick={() => onRecite(false)}>
            <Heart className="w-4 h-4" /> Apprendre par cœur
          </Btn3D>
          <Btn3D tone="soft" onClick={() => onRecite(true)}>
            <Mic className="w-4 h-4" /> Oral blanc
          </Btn3D>
        </div>
      </div>

      <FacLinks ficheId={fiche.id} onOpenSheet={onOpenSheet} />

      {/* Barre du plan */}
      <div className="sticky top-14 lg:top-2 z-20 -mx-1 px-1 py-1.5 glass rounded-2xl">
        <div className="flex gap-1.5 overflow-x-auto">
          {fiche.parts.map((p, i) => (
            <button
              key={i}
              onClick={() => {
                sfx.tap();
                setOpen((o) => ({ ...o, [i]: true }));
                refs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold bg-slate-900 border-2 cursor-pointer text-ink"
              style={{ borderColor: PC(i) }}
            >
              {i + 1}. {p.title.split(/[ /&]/)[0]}
            </button>
          ))}
        </div>
      </div>

      {fiche.parts.map((p, i) => {
        const isOpen = open[i] ?? i === 0;
        const ill = partIllus(fiche, i);
        const c = PC(i);
        return (
          <div
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="scroll-mt-32 rounded-3xl border border-slate-800 bg-slate-900 overflow-hidden"
            style={{ borderLeft: `6px solid ${c}` }}
          >
            <button onClick={() => setOpen((o) => ({ ...o, [i]: !isOpen }))} className="w-full flex items-center gap-3 p-4 text-left cursor-pointer">
              <span className="w-8 h-8 rounded-xl text-white font-black flex items-center justify-center shrink-0" style={{ background: c }}>
                {i + 1}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-extrabold text-ink">{p.title}</span>
                <span className="block text-xs text-slate-400 italic">{p.q}</span>
              </span>
              <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
              <div className="px-4 pb-4 space-y-3 anim-fade-up">
                <div className="rounded-2xl p-3.5 border" style={{ borderColor: `color-mix(in srgb, ${c} 35%, transparent)`, background: `color-mix(in srgb, ${c} 7%, transparent)` }}>
                  <div className="text-[11px] font-black tracking-wider mb-1.5" style={{ color: c }}>
                    CE QUE JE DIS À L'ORAL
                  </div>
                  <Md text={p.say} className="text-[15px] leading-relaxed text-slate-200" />
                  {fiche.memo[i] && (
                    <div className="mt-2.5 inline-block rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs text-slate-400">
                      Mémo : {fiche.memo[i].k}
                    </div>
                  )}
                </div>
                {ill.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {ill.map((s) => (
                      <button key={s} onClick={() => setZoom(BASE + s)} className="rounded-xl overflow-hidden bg-white border border-slate-800 cursor-zoom-in">
                        <img src={BASE + s} alt="" loading="lazy" className="w-full aspect-video object-cover" />
                      </button>
                    ))}
                  </div>
                )}
                {p.keys.length > 0 ? (
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {p.keys.map((k) => (
                      <li key={k} className="flex gap-2">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: c }} />
                        {k}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Blocks blocks={p.blocks} color={c} />
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Fiche en mots-clés */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 space-y-2">
        <h2 className="font-black text-ink flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-teal-400" /> La fiche en mots-clés
        </h2>
        {fiche.memo.map((m, i) => (
          <div key={i} className="flex gap-2.5 text-sm">
            <span className="w-6 h-6 rounded-lg text-white text-xs font-black flex items-center justify-center shrink-0" style={{ background: PC(i) }}>
              {i + 1}
            </span>
            <span>
              <b className="text-ink">{m.q}</b> <span className="text-slate-400">{m.k}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Quiz */}
      {fiche.quiz.length > 0 && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 space-y-2">
          <h2 className="font-black text-ink">Les questions du jury</h2>
          {fiche.quiz.map((q, i) => (
            <button
              key={i}
              onClick={() => {
                sfx.flip();
                setQuizShown((s) => ({ ...s, [i]: !s[i] }));
              }}
              className="w-full text-left rounded-2xl border border-slate-800 bg-slate-950/40 p-3 cursor-pointer"
            >
              <div className="font-bold text-sm text-ink">{q.q}</div>
              {quizShown[i] ? (
                <div className="text-sm text-emerald-300 mt-1 anim-fade-up">{q.a}</div>
              ) : (
                <div className="text-xs text-slate-500 mt-1">Réponds à voix haute, puis touche pour voir</div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Photos */}
      {fiche.photos.length > 0 && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 space-y-2">
          <h2 className="font-black text-ink">Photos</h2>
          <div className="grid grid-cols-2 gap-2">
            {fiche.photos.map((ph) => (
              <button key={ph.src} onClick={() => setZoom(BASE + ph.src)} className="text-left cursor-zoom-in">
                <img src={BASE + ph.src} alt={ph.cap} loading="lazy" className="w-full aspect-square object-cover rounded-xl bg-white" />
                <div className="text-[11px] text-slate-400 mt-1 leading-tight">{ph.cap}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Livret */}
      {fiche.livret && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
          <button onClick={() => setShowLivret((v) => !v)} className="w-full flex items-center justify-between cursor-pointer">
            <span className="font-black text-ink flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-400" /> Le texte du livret
            </span>
            <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${showLivret ? 'rotate-180' : ''}`} />
          </button>
          {showLivret && (
            <div
              className="livret mt-3 text-sm text-slate-300 leading-relaxed space-y-2 [&_h4]:font-black [&_h4]:text-ink [&_h4]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:text-ink"
              dangerouslySetInnerHTML={{ __html: fiche.livret }}
            />
          )}
        </div>
      )}
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

/* ------------------------------------------------------------------ récitation / oral blanc */
const Recite: React.FC<{ fiche: Fiche; jury: boolean; onExit: () => void; onNext?: () => void; onOpenSheet: OpenSheet }> = ({
  fiche,
  jury,
  onExit,
  onNext,
  onOpenSheet,
}) => {
  const [step, setStep] = useState(jury ? -1 : 0); // -1 = annoncer le plan
  const [revealed, setRevealed] = useState(false);
  const [planShown, setPlanShown] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const [result, setResult] = useState<{ pct: number; level: number } | null>(null);
  const [sec, setSec] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);

  useEffect(() => {
    if (!jury || result) return;
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [jury, result]);

  const n = fiche.parts.length;
  const p = step >= 0 ? fiche.parts[step] : null;
  const c = PC(Math.max(0, step));

  const rate = (v: number) => {
    if (v === 2) sfx.correct();
    else if (v === 1) sfx.partial();
    else sfx.wrong();
    const next = [...scores, v];
    setScores(next);
    setRevealed(false);
    if (next.length === n) {
      const note = Math.round((next.reduce((a, b) => a + b, 0) / (n * 2)) * 20);
      const r = pediStore.recordRecitation(fiche.id, next, jury ? note : undefined);
      setResult(r);
      setTimeout(() => {
        sfx.complete();
        if (r.pct >= 0.8) confetti();
      }, 200);
    } else setStep(step + 1);
  };

  const mmss = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if (result) {
    const note = Math.round(result.pct * 20);
    return (
      <div className="max-w-xl mx-auto space-y-4 pb-10 anim-pop">
        <div className="rounded-3xl hero-grad text-white p-6 text-center space-y-2 shadow-xl">
          <div className="text-xs font-black tracking-widest opacity-90">{jury ? 'ORAL BLANC' : 'PAR CŒUR'} · FICHE {fiche.n}</div>
          <div className="text-5xl font-black">
            {note}
            <span className="text-2xl opacity-80">/20</span>
          </div>
          <div className="font-bold">{result.pct >= 0.8 ? 'Excellent, elle rentre ! 🎉' : result.pct >= 0.5 ? 'Pas mal, encore un passage 💪' : 'On la revoit demain, tranquille 🌱'}</div>
          {jury && <div className="text-sm opacity-90">Temps : {mmss} {sec > 900 ? '(au-delà de 15 min)' : ''}</div>}
        </div>
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 space-y-2">
          {fiche.parts.map((pt, i) => (
            <div key={i} className="flex items-center gap-2.5 text-sm">
              <span className="w-6 h-6 rounded-lg text-white text-xs font-black flex items-center justify-center" style={{ background: PC(i) }}>
                {i + 1}
              </span>
              <span className="flex-1 text-ink font-semibold">{pt.title}</span>
              <span className={scores[i] === 2 ? 'text-emerald-400' : scores[i] === 1 ? 'text-amber-400' : 'text-rose-400'}>
                {scores[i] === 2 ? 'Su' : scores[i] === 1 ? 'À moitié' : 'Raté'}
              </span>
            </div>
          ))}
          <div className="text-xs text-slate-400 pt-1">Niveau : {FICHE_LEVELS[result.level]} — elle reviendra au bon moment.</div>
        </div>
        <FacLinks ficheId={fiche.id} onOpenSheet={onOpenSheet} compact />
        <div className="grid grid-cols-2 gap-2.5">
          <Btn3D tone="soft" onClick={onExit}>
            Revenir
          </Btn3D>
          {onNext ? (
            <Btn3D onClick={onNext}>
              Fiche suivante <Play className="w-4 h-4" />
            </Btn3D>
          ) : (
            <Btn3D
              onClick={() => {
                setScores([]);
                setResult(null);
                setStep(jury ? -1 : 0);
                setSec(0);
                setPlanShown(false);
              }}
            >
              <RotateCcw className="w-4 h-4" /> Recommencer
            </Btn3D>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-10">
      <div className="flex items-center gap-3">
        <button onClick={onExit} className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 cursor-pointer" aria-label="Quitter">
          <X className="w-5 h-5" />
        </button>
        <div className="flex-1 flex gap-1">
          {fiche.parts.map((_, i) => (
            <span key={i} className="h-2.5 flex-1 rounded-full transition-colors" style={{ background: i < scores.length ? PC(i) : 'var(--color-slate-800)' }} />
          ))}
        </div>
        {jury && (
          <span className={`inline-flex items-center gap-1 text-sm font-black tabular-nums ${sec > 900 ? 'text-rose-400' : 'text-slate-300'}`}>
            <Timer className="w-4 h-4" /> {mmss}
          </span>
        )}
      </div>

      <div className="text-center">
        <div className="text-xs font-black tracking-widest text-slate-400">FICHE {fiche.n}</div>
        <div className="text-xl font-black text-ink">{fiche.title}</div>
      </div>

      {step === -1 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 space-y-4 anim-fade-up">
          <div className="text-lg font-black text-ink">1. Annonce ton plan</div>
          <p className="text-sm text-slate-400">Le jury attend les 8 parties dans l'ordre. Dis-les à voix haute, puis vérifie.</p>
          {planShown ? (
            <div className="space-y-1.5 anim-fade-up">
              {fiche.parts.map((pt, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-6 h-6 rounded-lg text-white text-xs font-black flex items-center justify-center" style={{ background: PC(i) }}>
                    {i + 1}
                  </span>
                  <span className="text-ink font-semibold">{pt.title}</span>
                  <span className="text-slate-500 italic text-xs">{pt.q}</span>
                </div>
              ))}
            </div>
          ) : null}
          <Btn3D
            className="w-full"
            tone={planShown ? 'primary' : 'soft'}
            onClick={() => {
              sfx.flip();
              if (planShown) setStep(0);
              else setPlanShown(true);
            }}
          >
            {planShown ? 'Commencer l’exposé' : 'Voir le plan'}
          </Btn3D>
        </div>
      ) : p ? (
        <div key={step} className="rounded-3xl border-2 bg-slate-900 p-5 space-y-4 anim-fade-up" style={{ borderColor: c }}>
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl text-white text-lg font-black flex items-center justify-center" style={{ background: c }}>
              {step + 1}
            </span>
            <div>
              <div className="font-black text-ink text-lg leading-tight">{p.title}</div>
              <div className="text-sm text-slate-400 italic">{p.q}</div>
            </div>
          </div>
          {!revealed ? (
            <>
              <div className="rounded-2xl border-2 border-dashed border-slate-700 p-5 text-center text-slate-400">
                <Mic className="w-7 h-7 mx-auto mb-2" style={{ color: c }} />
                Récite cette partie <b className="text-ink">à voix haute</b>, sans regarder.
              </div>
              <Btn3D
                className="w-full"
                onClick={() => {
                  sfx.flip();
                  setRevealed(true);
                }}
              >
                <Eye className="w-4 h-4" /> Vérifier
              </Btn3D>
            </>
          ) : (
            <div className="space-y-4 anim-fade-up">
              <div className="rounded-2xl p-3.5" style={{ background: `color-mix(in srgb, ${c} 8%, transparent)` }}>
                <div className="text-[11px] font-black tracking-wider mb-1.5" style={{ color: c }}>
                  CE QUE JE DIS À L'ORAL
                </div>
                <Md text={p.say} className="text-[15px] leading-relaxed text-slate-200" />
              </div>
              {partIllus(fiche, step).length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {partIllus(fiche, step).map((s) => (
                    <button key={s} onClick={() => setZoom(BASE + s)} className="rounded-xl overflow-hidden bg-white cursor-zoom-in">
                      <img src={BASE + s} alt="" loading="lazy" className="w-full aspect-video object-cover" />
                    </button>
                  ))}
                </div>
              )}
              {p.keys.length > 0 && (
                <ul className="text-sm text-slate-300 space-y-1">
                  {p.keys.map((k) => (
                    <li key={k} className="flex gap-2">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: c }} />
                      {k}
                    </li>
                  ))}
                </ul>
              )}
              <div className="text-center text-xs font-bold text-slate-400">Tu l'avais ?</div>
              <div className="grid grid-cols-3 gap-2">
                <Btn3D tone="bad" onClick={() => rate(0)} className="px-2">
                  Raté
                </Btn3D>
                <Btn3D tone="warn" onClick={() => rate(1)} className="px-2">
                  À moitié
                </Btn3D>
                <Btn3D tone="good" onClick={() => rate(2)} className="px-2">
                  Su !
                </Btn3D>
              </div>
            </div>
          )}
        </div>
      ) : null}
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

/* ------------------------------------------------------------------ anatomie palpatoire */
const PlateView: React.FC<{ plateId: string; num: number; onZoom: (s: string) => void }> = ({ plateId, num, onZoom }) => {
  const pl = ANAT.plates[plateId];
  if (!pl) return null;
  const mark = pl.num.find((m) => m[0] === num);
  const leg = pl.leg[num - 1];
  return (
    <div className="space-y-1">
      <div className="relative rounded-xl overflow-hidden bg-[#fdf8ef] border border-slate-800">
        <button onClick={() => onZoom(BASE + pl.src)} className="block w-full cursor-zoom-in">
          <img src={BASE + pl.src} alt="" loading="lazy" className="w-full" />
        </button>
        {mark && (
          <span
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-[3px] border-teal-500 bg-teal-500/25 flex items-center justify-center text-[11px] font-black text-white anim-glow"
            style={{ left: `${(mark[1] / pl.w) * 100}%`, top: `${(mark[2] / pl.h) * 100}%`, textShadow: '0 0 3px #000' }}
          >
            {num}
          </span>
        )}
      </div>
      {leg && (
        <div className="text-xs text-slate-400">
          n° {num} : <b className="text-ink">{leg[0]}</b>
          {leg[1] ? ` — ${leg[1]}` : ''}
        </div>
      )}
    </div>
  );
};

const AnatDetail: React.FC<{ it: AnatItem; onZoom: (s: string) => void }> = ({ it, onZoom }) => (
  <div className="space-y-3 text-sm text-slate-300">
    {it.pos && (
      <div>
        <span className="text-[11px] font-black tracking-wider text-sky-400">POSITION </span>
        {it.pos}
      </div>
    )}
    {it.how && (
      <div>
        <div className="text-[11px] font-black tracking-wider text-teal-400">COMMENT LE TROUVER</div>
        <Md text={it.how} />
      </div>
    )}
    {it.chk && (
      <div>
        <div className="text-[11px] font-black tracking-wider text-violet-400">VÉRIFIER / INTERPRÉTER</div>
        <Md text={it.chk} />
      </div>
    )}
    {it.o && (
      <div className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 rounded-2xl border border-slate-800 bg-slate-950/40 p-3">
        <b className="text-ink">Origine</b>
        <Md text={it.o} />
        <b className="text-ink">Terminaison</b>
        <Md text={it.t} />
        <b className="text-ink">Innervation</b>
        <Md text={it.nerf} />
        <b className="text-ink">Action</b>
        <Md text={it.act} />
      </div>
    )}
    {it.ins && (
      <div>
        <div className="text-[11px] font-black tracking-wider text-amber-400">CE QUI S'Y INSÈRE</div>
        <Md text={it.ins} />
      </div>
    )}
    {it.plates.length > 0 && (
      <div className="grid sm:grid-cols-2 gap-3">
        {it.plates.slice(0, 2).map((p) => (
          <PlateView key={p.pl + p.num} plateId={p.pl} num={p.num} onZoom={onZoom} />
        ))}
      </div>
    )}
  </div>
);

const KIND_LABEL: Record<string, string> = { os: 'Os / repère', muscle: 'Muscle', tendon: 'Tendon' };

const AnatQuiz: React.FC<{ items: AnatItem[]; onExit: () => void }> = ({ items, onExit }) => {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [ok, setOk] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const done = i >= items.length;
  const it = items[i];

  useEffect(() => {
    if (done) {
      sfx.complete();
      if (ok >= items.length * 0.8) confetti();
    }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  if (done)
    return (
      <div className="max-w-xl mx-auto space-y-4 anim-pop">
        <div className="rounded-3xl hero-grad text-white p-6 text-center">
          <div className="text-xs font-black tracking-widest opacity-90">ANAT PALPATOIRE</div>
          <div className="text-5xl font-black mt-1">
            {ok}
            <span className="text-2xl opacity-80">/{items.length}</span>
          </div>
          <div className="font-bold mt-1">repères sus</div>
        </div>
        <Btn3D className="w-full" onClick={onExit}>
          Terminer
        </Btn3D>
      </div>
    );

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-10">
      <div className="flex items-center gap-3">
        <button onClick={onExit} className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 cursor-pointer" aria-label="Quitter">
          <X className="w-5 h-5" />
        </button>
        <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-teal-500 transition-all" style={{ width: `${(i / items.length) * 100}%` }} />
        </div>
        <span className="text-sm font-black text-slate-400">
          {i + 1}/{items.length}
        </span>
      </div>
      <div key={it.q} className="rounded-3xl border border-slate-800 bg-slate-900 p-5 space-y-4 anim-fade-up">
        <div className="text-xs font-black tracking-widest text-slate-400">
          QUESTION {it.q} · {KIND_LABEL[it.kind] ?? it.kind} · {ANAT.regions[it.reg]}
        </div>
        <div className="text-2xl font-black text-ink">{it.name}</div>
        {!shown ? (
          <>
            <div className="rounded-2xl border-2 border-dashed border-slate-700 p-4 text-sm text-slate-400">
              {it.o
                ? 'Dis son origine, sa terminaison, son innervation et son action, puis comment tu le palpes.'
                : 'Dis la position du sujet, comment tu le trouves et comment tu vérifies.'}
            </div>
            <Btn3D
              className="w-full"
              onClick={() => {
                sfx.flip();
                setShown(true);
              }}
            >
              <Eye className="w-4 h-4" /> Vérifier
            </Btn3D>
          </>
        ) : (
          <div className="space-y-4 anim-fade-up">
            <AnatDetail it={it} onZoom={setZoom} />
            <div className="grid grid-cols-2 gap-2">
              <Btn3D
                tone="bad"
                onClick={() => {
                  sfx.wrong();
                  pediStore.recordAnat(it.q, false);
                  setShown(false);
                  setI(i + 1);
                }}
              >
                Pas su
              </Btn3D>
              <Btn3D
                tone="good"
                onClick={() => {
                  sfx.correct();
                  pediStore.recordAnat(it.q, true);
                  setOk(ok + 1);
                  setShown(false);
                  setI(i + 1);
                }}
              >
                Su !
              </Btn3D>
            </div>
          </div>
        )}
      </div>
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

const AnatList: React.FC<{ onQuiz: (items: AnatItem[]) => void }> = ({ onQuiz }) => {
  const st = usePedi();
  const [reg, setReg] = useState<string>('all');
  const [kind, setKind] = useState<string>('all');
  const [openQ, setOpenQ] = useState<number | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const items = ANAT.items.filter((a) => (reg === 'all' || a.reg === reg) && (kind === 'all' || a.kind === kind));
  const known = ANAT.items.filter((a) => st.anat[String(a.q)]?.known).length;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 flex items-center gap-4">
        <div className="flex-1">
          <div className="text-xs font-black tracking-widest text-slate-400">ANATOMIE PALPATOIRE · UEM 1-3</div>
          <div className="text-lg font-black text-ink">
            {known}/{ANAT.items.length} repères sus
          </div>
          <div className="h-2 rounded-full bg-slate-800 mt-2 overflow-hidden">
            <div className="h-full bg-emerald-500" style={{ width: `${(known / ANAT.items.length) * 100}%` }} />
          </div>
        </div>
        <Btn3D onClick={() => onQuiz(pediStore.nextAnat(items, ANAT_DAILY))}>
          <Hand className="w-4 h-4" /> Je m'interroge
        </Btn3D>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[['all', 'Tout'], ...Object.entries(ANAT.regions)].map(([k, v]) => (
          <button
            key={k}
            onClick={() => setReg(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer ${reg === k ? 'bg-teal-500 text-white border-teal-500' : 'bg-slate-900 text-slate-400 border-slate-800'}`}
          >
            {v}
          </button>
        ))}
        <span className="w-px bg-slate-800 mx-1" />
        {[['all', 'Tous'], ['os', 'Os'], ['muscle', 'Muscles'], ['tendon', 'Tendons']].map(([k, v]) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer ${kind === k ? 'bg-slate-700 text-ink border-slate-600' : 'bg-slate-900 text-slate-400 border-slate-800'}`}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {items.map((it) => {
          const ap = st.anat[String(it.q)];
          const isOpen = openQ === it.q;
          return (
            <div key={it.q} className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
              <button onClick={() => setOpenQ(isOpen ? null : it.q)} className="w-full flex items-center gap-3 p-3 text-left cursor-pointer">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                    ap?.known ? 'bg-emerald-500 text-white' : ap ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {it.q}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-ink text-sm">{it.name}</span>
                  <span className="block text-[11px] text-slate-400">
                    {KIND_LABEL[it.kind] ?? it.kind} · {ANAT.regions[it.reg]}
                  </span>
                </span>
                <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-3 pb-3 anim-fade-up">
                  <AnatDetail it={it} onZoom={setZoom} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

/* ------------------------------------------------------------------ vue principale */
export const PediView: React.FC<{ entry?: PediEntry; onOpenUEM13: () => void; onOpenSheet: OpenSheet }> = ({
  entry,
  onOpenUEM13,
  onOpenSheet,
}) => {
  const st = usePedi();
  const [mode, setMode] = useState<PediEntry['mode']>(entry?.mode ?? 'home');
  const [fiche, setFiche] = useState<Fiche | null>(() => FICHES.find((f) => f.id === entry?.ficheId) ?? null);
  const [recite, setRecite] = useState<{ fiche: Fiche; jury: boolean; chain: boolean } | null>(null);
  const [anatQuiz, setAnatQuiz] = useState<AnatItem[] | null>(null);
  const [drawn, setDrawn] = useState<Fiche | null>(null);

  useEffect(() => {
    if (entry?.start === 'recite') {
      const next = pediStore.nextFiches(FICHES, 1)[0];
      if (next) setRecite({ fiche: next, jury: false, chain: true });
    } else if (entry?.start === 'anat-quiz') {
      setAnatQuiz(pediStore.nextAnat(ANAT.items, ANAT_DAILY));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const todayLog = pediStore.todayLog();
  const weekend = isWeekend();
  const sues = FICHES.filter((f) => (st.fiches[f.id]?.level ?? 0) >= 5).length;
  const enCours = FICHES.filter((f) => st.fiches[f.id] && st.fiches[f.id].level < 5).length;
  const partsSues = FICHES.reduce((a, f) => a + (st.fiches[f.id]?.parts.filter((x) => x === 2).length ?? 0), 0);
  const next = useMemo(() => pediStore.nextFiches(FICHES, 1)[0], [st]);
  const anatKnown = ANAT.items.filter((a) => st.anat[String(a.q)]?.known).length;

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  if (recite)
    return (
      <Recite
        key={recite.fiche.id + recite.jury}
        fiche={recite.fiche}
        jury={recite.jury}
        onOpenSheet={onOpenSheet}
        onExit={() => {
          setRecite(null);
          scrollTop();
        }}
        onNext={
          recite.chain
            ? () => {
                const n = pediStore.nextFiches(FICHES, 1)[0];
                setRecite(n ? { fiche: n, jury: false, chain: true } : null);
                scrollTop();
              }
            : undefined
        }
      />
    );
  if (anatQuiz)
    return (
      <AnatQuiz
        items={anatQuiz}
        onExit={() => {
          setAnatQuiz(null);
          scrollTop();
        }}
      />
    );
  if (fiche)
    return (
      <FicheReader
        fiche={fiche}
        onOpenSheet={onOpenSheet}
        onBack={() => {
          setFiche(null);
          setMode('fiches');
          scrollTop();
        }}
        onRecite={(jury) => {
          setRecite({ fiche, jury, chain: false });
          scrollTop();
        }}
      />
    );

  const tabs: [PediEntry['mode'], string][] = [
    ['home', "Aujourd'hui"],
    ['fiches', '25 fiches'],
    ['anat', 'Anat palpa'],
    ['jury', 'Oral blanc'],
  ];

  const openFiche = (f: Fiche) => {
    sfx.select();
    setFiche(f);
    scrollTop();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      <div>
        <div className="text-sm font-bold text-slate-400 flex items-center gap-1.5">
          <Footprints className="w-4 h-4" /> UEM 2-3 · oral du lundi 4 janvier
        </div>
        <h1 className="text-3xl font-black tracking-tight text-ink">
          Tes 25 fiches <span className="text-teal-500">par cœur</span>
        </h1>
      </div>

      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-900 border border-slate-800">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            onClick={() => {
              sfx.tap();
              setMode(k);
            }}
            className={`py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${mode === k ? 'bg-teal-500 text-white' : 'text-slate-400 hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'home' && (
        <div className="space-y-4 stagger">
          <div className="relative overflow-hidden rounded-3xl hero-grad text-white p-5 shadow-xl">
            <div className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute right-10 -bottom-16 w-36 h-36 rounded-full bg-white/10" />
            {!weekend ? (
              <div className="relative space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full border-[5px] border-white/40 flex items-center justify-center font-black text-xl">
                    {Math.min(todayLog.fiches, PEDI_DAILY)}
                    <span className="text-xs opacity-80">/{PEDI_DAILY}</span>
                  </div>
                  <div>
                    <div className="text-xs font-black tracking-widest opacity-90">SÉANCE DU JOUR · SEMAINE</div>
                    <div className="text-xl font-black leading-tight">{PEDI_DAILY} fiches de pédi à réciter</div>
                    <div className="text-sm opacity-90">D'abord celles à revoir, puis les nouvelles</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    sfx.select();
                    if (next) setRecite({ fiche: next, jury: false, chain: true });
                  }}
                  className="btn-3d w-full py-3.5 bg-white text-teal-600 [--btn-shadow:rgba(0,0,0,0.18)] cursor-pointer flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" /> C'est parti
                </button>
              </div>
            ) : (
              <div className="relative space-y-3">
                <div className="text-xs font-black tracking-widest opacity-90">SÉANCE DU JOUR · WEEK-END</div>
                <div className="text-xl font-black leading-tight">Agathe, Zabra & anat palpa</div>
                <div className="text-sm opacity-90">UEM 1-3 (écrit du 5 jan.) : les cours de Dr Glintzbeck et Dr Zabraniecki + {ANAT_DAILY} repères.</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      sfx.select();
                      onOpenUEM13();
                    }}
                    className="btn-3d py-3 bg-white text-teal-600 [--btn-shadow:rgba(0,0,0,0.18)] cursor-pointer"
                  >
                    Cours UEM 1-3
                  </button>
                  <button
                    onClick={() => {
                      sfx.select();
                      setAnatQuiz(pediStore.nextAnat(ANAT.items, ANAT_DAILY));
                    }}
                    className="btn-3d py-3 bg-white/20 text-white border-2 border-white/60 [--btn-shadow:rgba(0,0,0,0.18)] cursor-pointer"
                  >
                    {ANAT_DAILY} repères ({Math.min(todayLog.anat, ANAT_DAILY)}/{ANAT_DAILY})
                  </button>
                </div>
              </div>
            )}
          </div>

          {next && (
            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 space-y-3">
              <div className="flex gap-3">
                {cover(next) ? (
                  <img src={BASE + cover(next)} alt="" className="w-24 h-20 rounded-2xl object-cover bg-white shrink-0" />
                ) : (
                  <div className="w-24 h-20 rounded-2xl bg-teal-500/15 flex items-center justify-center text-3xl font-black text-teal-400 shrink-0">{next.n}</div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-black tracking-widest text-slate-400">
                    {st.fiches[next.id] ? 'À REVOIR' : 'PROCHAINE FICHE'} · {next.n}/25
                  </div>
                  <div className="font-black text-ink text-lg leading-tight">{next.title}</div>
                  <div className="mt-2">
                    <LevelBar level={st.fiches[next.id]?.level ?? 0} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-[1.4fr,1fr] gap-2.5">
                <Btn3D onClick={() => setRecite({ fiche: next, jury: false, chain: true })}>Commencer</Btn3D>
                <Btn3D tone="soft" onClick={() => openFiche(next)}>
                  <BookOpen className="w-4 h-4" /> Lire
                </Btn3D>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                [sues, '/25', 'fiches sues'],
                [partsSues, `/${FICHES.length * 8}`, 'parties sues'],
                [anatKnown, '/59', 'repères anat'],
              ] as const
            ).map(([v, of, l]) => (
              <div key={l} className="rounded-2xl border border-slate-800 bg-slate-900 p-3 text-center">
                <div className="text-2xl font-black text-ink">
                  {v}
                  <span className="text-sm text-slate-500">{of}</span>
                </div>
                <div className="text-[11px] font-bold text-slate-400">{l}</div>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-black text-ink text-lg">Mes 25 fiches</h2>
              <div className="flex items-center gap-3 text-[11px] font-bold text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> sue
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> en cours ({enCours})
                </span>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-2.5">
              {FICHES.map((f) => {
                const lv = st.fiches[f.id]?.level ?? 0;
                return (
                  <button
                    key={f.id}
                    onClick={() => openFiche(f)}
                    title={f.title}
                    className={`press aspect-square rounded-full border-[3px] font-black text-sm flex items-center justify-center cursor-pointer ${
                      lv >= 5 ? 'bg-emerald-500 border-emerald-500 text-white' : lv > 0 ? 'border-teal-500 text-teal-400 bg-teal-500/10' : 'border-slate-800 text-slate-400 bg-slate-950/40'
                    }`}
                  >
                    {f.n}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {mode === 'fiches' && (
        <div className="space-y-2 stagger">
          {FICHES.map((f) => {
            const fp = st.fiches[f.id];
            const cv = cover(f);
            return (
              <button key={f.id} onClick={() => openFiche(f)} className="press w-full flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-2.5 text-left cursor-pointer hover:border-teal-500/40">
                {cv ? (
                  <img src={BASE + cv} alt="" loading="lazy" className="w-16 h-12 rounded-xl object-cover bg-white shrink-0" />
                ) : (
                  <div className="w-16 h-12 rounded-xl bg-teal-500/15 flex items-center justify-center font-black text-teal-400 shrink-0">{f.n}</div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-500">#{String(f.n).padStart(2, '0')}</span>
                    <span className="font-extrabold text-ink truncate">{f.title}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${CAT_STYLE[f.cat] ?? ''}`}>{f.catName}</span>
                    {PEDI_LINKS[f.id] && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-sky-500/15 text-sky-300 whitespace-nowrap">
                        + {[...new Set(PEDI_LINKS[f.id].map((l) => l.ueCode))].join(' + ')}
                      </span>
                    )}
                    <div className="flex-1">
                      <LevelBar level={fp?.level ?? 0} />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {mode === 'anat' && <AnatList onQuiz={(items) => setAnatQuiz(items)} />}

      {mode === 'jury' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 text-center space-y-4">
            <Dices className="w-10 h-10 mx-auto text-teal-400" />
            <div>
              <div className="text-xl font-black text-ink">Tirage au sort du jury</div>
              <p className="text-sm text-slate-400 mt-1">
                Comme le jour J : un sujet parmi les 25, tu annonces le plan puis tu récites. 15 minutes au total.
              </p>
            </div>
            {drawn && (
              <div key={drawn.id} className="anim-pop rounded-2xl hero-grad text-white p-4">
                <div className="text-xs font-black tracking-widest opacity-90">SUJET N° {drawn.n}</div>
                <div className="text-2xl font-black">{drawn.title}</div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <Btn3D
                tone="soft"
                onClick={() => {
                  sfx.tick();
                  // on favorise les fiches les moins sues
                  const pool = FICHES.flatMap((f) => Array(6 - Math.min(5, st.fiches[f.id]?.level ?? 0)).fill(f));
                  setDrawn(pool[Math.floor(Math.random() * pool.length)]);
                }}
              >
                <Dices className="w-4 h-4" /> {drawn ? 'Retirer' : 'Tirer'}
              </Btn3D>
              <Btn3D
                disabled={!drawn}
                className={!drawn ? 'opacity-50' : ''}
                onClick={() => drawn && setRecite({ fiche: drawn, jury: true, chain: false })}
              >
                <Mic className="w-4 h-4" /> Passer l'oral
              </Btn3D>
            </div>
          </div>
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 space-y-3">
            <div className="font-black text-ink">Anat palpatoire : 5 repères à palper</div>
            <p className="text-sm text-slate-400">Tirage de 5 repères au hasard parmi les 59, comme à l'épreuve.</p>
            <Btn3D
              className="w-full"
              onClick={() => {
                const shuffled = [...ANAT.items].sort(() => Math.random() - 0.5);
                setAnatQuiz(shuffled.slice(0, 5));
              }}
            >
              <Hand className="w-4 h-4" /> Tirer 5 repères
            </Btn3D>
          </div>
        </div>
      )}
    </div>
  );
};

export default PediView;
