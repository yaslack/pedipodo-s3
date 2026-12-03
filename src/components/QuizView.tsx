import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Flame,
  Info,
  Maximize2,
  Play,
  RotateCcw,
  Shuffle,
  Target,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import { MCQQuestion, UEData, UserProgress } from '../types/revision';
import { UE_COLORS } from '../utils/colors';
import { confetti, sfx } from '../utils/fx';

export type QuizMode = 'all' | 'annales' | 'mistakes' | 'exam';

interface QuizViewProps {
  ues: UEData[];
  selectedUEId: string;
  onChangeUE: (ueId: string) => void;
  progress: UserProgress;
  onRecordAnswer: (ueId: string, questionId: string, isCorrect: boolean) => void;
  initialMode?: QuizMode;
}

interface SessionItem {
  ueId: string;
  ueCode: string;
  question: MCQQuestion;
}

type Kind = 'train' | 'paper' | 'exam';
type Filter = 'all' | 'annales' | 'profs' | 'mistakes' | 'new';

interface Session {
  kind: Kind;
  title: string;
  items: SessionItem[];
  deferred: boolean; // correction à la fin (conditions d'examen)
  seconds: number | null;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Nombre d'items (A-E) où la réponse cochée diffère du corrigé. */
function discordances(q: MCQQuestion, picked: number[]): number {
  let n = 0;
  q.options.forEach((_, i) => {
    if (picked.includes(i) !== q.correctIndices.includes(i)) n++;
  });
  return n;
}

/** Barème par discordances (type faculté) : 0 → 1 pt, 1 → 0,5, 2 → 0,2, 3+ → 0. */
function points(d: number): number {
  return d === 0 ? 1 : d === 1 ? 0.5 : d === 2 ? 0.2 : 0;
}

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const isUnofficial = (q: MCQQuestion) => /non officiel/i.test(q.source);

export const QuizView: React.FC<QuizViewProps> = ({
  ues,
  selectedUEId,
  onChangeUE,
  progress,
  onRecordAnswer,
  initialMode = 'all',
}) => {
  const [scope, setScope] = useState<string>(selectedUEId || 'ALL');
  const [kind, setKind] = useState<Kind>(initialMode === 'exam' ? 'exam' : initialMode === 'annales' ? 'paper' : 'train');
  const [filter, setFilter] = useState<Filter>(initialMode === 'mistakes' ? 'mistakes' : 'all');
  const [paperDeferred, setPaperDeferred] = useState(true);
  const [paperTimed, setPaperTimed] = useState(true);

  const [session, setSession] = useState<Session | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [comboFlash, setComboFlash] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [openReview, setOpenReview] = useState<number | null>(null);

  useEffect(() => {
    if (selectedUEId && !session) setScope(selectedUEId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUEId]);

  // Chrono
  useEffect(() => {
    if (secondsLeft === null || finished || !session) return;
    if (secondsLeft <= 0) {
      finishSession();
      return;
    }
    const t = setTimeout(() => {
      setSecondsLeft((s) => (s !== null ? s - 1 : null));
      if (secondsLeft <= 11) sfx.tick();
    }, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, finished, session]);

  const scopeUEs = useMemo(() => (scope === 'ALL' ? ues : ues.filter((u) => u.id === scope)), [ues, scope]);

  const trainPool = useMemo<SessionItem[]>(() => {
    const items: SessionItem[] = [];
    for (const ue of scopeUEs) {
      for (const q of ue.questions) {
        const qp = progress.questions[`${ue.id}:${q.id}`];
        if (filter === 'annales' && !q.isAnnale) continue;
        if (filter === 'profs' && (q.isAnnale || !/QCM|QSM|Moodle|entraînement/i.test(q.source))) continue;
        if (filter === 'mistakes' && (!qp || qp.lastCorrect)) continue;
        if (filter === 'new' && qp) continue;
        items.push({ ueId: ue.id, ueCode: ue.code, question: q });
      }
    }
    return items;
  }, [scopeUEs, filter, progress.questions]);

  const papers = useMemo(() => {
    const list: { ue: UEData; year: string; items: SessionItem[]; best?: number }[] = [];
    for (const ue of scopeUEs) {
      const byYear: Record<string, MCQQuestion[]> = {};
      for (const q of ue.questions) {
        if (q.isAnnale && q.annaleYear) (byYear[q.annaleYear] ||= []).push(q);
      }
      for (const year of Object.keys(byYear).sort().reverse()) {
        const qs = byYear[year].sort((a, b) => (a.annaleNum ?? 0) - (b.annaleNum ?? 0));
        const done = qs.filter((q) => progress.questions[`${ue.id}:${q.id}`]);
        const ok = qs.filter((q) => progress.questions[`${ue.id}:${q.id}`]?.lastCorrect).length;
        list.push({
          ue,
          year,
          items: qs.map((q) => ({ ueId: ue.id, ueCode: ue.code, question: q })),
          best: done.length === qs.length ? Math.round((ok / qs.length) * 100) : undefined,
        });
      }
    }
    return list;
  }, [scopeUEs, progress.questions]);

  const examPool = useMemo<SessionItem[]>(
    () => scopeUEs.flatMap((ue) => ue.questions.map((q) => ({ ueId: ue.id, ueCode: ue.code, question: q }))),
    [scopeUEs]
  );

  const start = (s: Session) => {
    sfx.select();
    setSession(s);
    setIdx(0);
    setAnswers({});
    setChecked({});
    setFinished(false);
    setCombo(0);
    setOpenReview(null);
    setSecondsLeft(s.seconds);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const finishSession = useCallback(() => {
    if (!session) return;
    // En mode différé, on enregistre toutes les réponses à la fin.
    if (session.deferred) {
      session.items.forEach((it, i) => {
        const picked = answers[i];
        if (picked && picked.length) onRecordAnswer(it.ueId, it.question.id, discordances(it.question, picked) === 0);
      });
    }
    setFinished(true);
    setSecondsLeft(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [session, answers, onRecordAnswer]);

  // ---------- Résultats ----------
  const results = useMemo(() => {
    if (!session) return null;
    let pts = 0;
    let perfect = 0;
    let answered = 0;
    const per = session.items.map((it, i) => {
      const picked = answers[i] ?? [];
      const d = discordances(it.question, picked);
      const p = picked.length ? points(d) : 0;
      if (picked.length) answered++;
      pts += p;
      if (picked.length && d === 0) perfect++;
      return { d, p, picked };
    });
    const note20 = session.items.length ? (pts / session.items.length) * 20 : 0;
    return { pts, perfect, answered, per, note20 };
  }, [session, answers]);

  useEffect(() => {
    if (finished && results && session) {
      const pct = results.note20 / 20;
      if (pct >= 0.7) {
        sfx.complete();
        confetti({ count: pct >= 0.9 ? 220 : 140 });
      } else sfx.partial();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  // ---------- Écran de configuration ----------
  if (!session) {
    const mistakesInScope = scopeUEs.reduce(
      (acc, u) => acc + u.questions.filter((q) => progress.questions[`${u.id}:${q.id}`]?.lastCorrect === false).length,
      0
    );
    const newInScope = scopeUEs.reduce(
      (acc, u) => acc + u.questions.filter((q) => !progress.questions[`${u.id}:${q.id}`]).length,
      0
    );

    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-8 anim-fade-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            QCM <span className="text-shimmer">& Annales</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Les vrais sujets de la fac, vérifiés contre les corrigés officiels. Entraîne-toi comme le jour J.
          </p>
        </div>

        {/* Choix de la matière */}
        <div className="rounded-2xl glass border border-slate-800 p-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Matière</div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                sfx.tap();
                setScope('ALL');
              }}
              className={`press px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                scope === 'ALL'
                  ? 'bg-teal-400 text-slate-950 border-teal-300'
                  : 'bg-slate-950/60 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              Toutes les UE
            </button>
            {ues.map((ue) => {
              const c = UE_COLORS[ue.color] ?? UE_COLORS.teal;
              const active = scope === ue.id;
              return (
                <button
                  key={ue.id}
                  onClick={() => {
                    sfx.tap();
                    setScope(ue.id);
                    onChangeUE(ue.id);
                  }}
                  className={`press px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    active ? `${c.badge} ring-2 ${c.ring}` : 'bg-slate-950/60 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {ue.code}
                  <span className="opacity-60 ml-1">{ue.questions.length}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Choix du mode */}
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-900/80 border border-slate-800">
          {(
            [
              ['train', 'Entraînement', Target],
              ['paper', "Sujets d'annales", FileText],
              ['exam', 'Examen blanc', Timer],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              onClick={() => {
                sfx.tap();
                setKind(k);
              }}
              className={`press flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                kind === k ? 'bg-teal-400 text-slate-950 shadow-lg shadow-teal-500/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {kind === 'train' && (
          <div className="space-y-4 anim-fade-up" key="train">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  ['all', 'Tout', null],
                  ['new', 'Jamais faites', newInScope],
                  ['annales', 'Annales', null],
                  ['profs', 'QCM des profs', null],
                  ['mistakes', 'Mes erreurs', mistakesInScope],
                ] as const
              ).map(([f, label, count]) => (
                <button
                  key={f}
                  onClick={() => {
                    sfx.tap();
                    setFilter(f);
                  }}
                  className={`press rounded-xl px-3 py-2.5 text-xs font-semibold border cursor-pointer text-left ${
                    filter === f
                      ? 'bg-teal-500/15 border-teal-400 text-teal-200'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {label}
                  {count !== null && (
                    <span className={`ml-1.5 ${f === 'mistakes' && count > 0 ? 'text-rose-300' : 'opacity-60'}`}>{count}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="rounded-2xl glass border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-lg font-bold text-white">{trainPool.length} question(s)</div>
                <div className="text-xs text-slate-400">Correction détaillée après chaque question • ordre aléatoire</div>
              </div>
              <div className="flex gap-2">
                {[10, 20].map((n) => (
                  <button
                    key={n}
                    disabled={trainPool.length === 0}
                    onClick={() =>
                      start({ kind: 'train', title: `Série de ${Math.min(n, trainPool.length)}`, items: shuffle(trainPool).slice(0, n), deferred: false, seconds: null })
                    }
                    className="press flex-1 sm:flex-none px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-semibold text-sm cursor-pointer"
                  >
                    {n} Q
                  </button>
                ))}
                <button
                  disabled={trainPool.length === 0}
                  onClick={() => start({ kind: 'train', title: 'Toutes les questions', items: shuffle(trainPool), deferred: false, seconds: null })}
                  className="press flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 disabled:opacity-40 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Tout
                </button>
              </div>
            </div>
          </div>
        )}

        {kind === 'paper' && (
          <div className="space-y-4 anim-fade-up" key="paper">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setPaperDeferred((v) => !v)}
                className={`press px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  paperDeferred ? 'bg-indigo-500/15 border-indigo-400/60 text-indigo-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {paperDeferred ? '✓ Correction à la fin (conditions réelles)' : 'Correction après chaque question'}
              </button>
              <button
                onClick={() => setPaperTimed((v) => !v)}
                className={`press px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  paperTimed ? 'bg-amber-500/15 border-amber-400/60 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {paperTimed ? '✓ Chrono 1 min 30 / question' : 'Sans chrono'}
              </button>
            </div>

            {papers.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 text-center text-sm text-slate-400">
                Pas d'annale disponible pour cette matière (UEM 1-3 et UEM 2-3 sont des épreuves de l'IFPP : entraîne-toi
                avec les QCM de cours et le simulateur d'oral).
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger">
                {papers.map((p) => {
                  const c = UE_COLORS[p.ue.color] ?? UE_COLORS.teal;
                  return (
                    <button
                      key={`${p.ue.id}-${p.year}`}
                      onClick={() =>
                        start({
                          kind: 'paper',
                          title: `${p.ue.code} — Annale ${p.year}`,
                          items: p.items,
                          deferred: paperDeferred,
                          seconds: paperTimed ? Math.round(p.items.length * 90) : null,
                        })
                      }
                      className={`press group text-left rounded-2xl bg-slate-900/80 border ${c.border} p-4 cursor-pointer`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${c.badge}`}>{p.ue.code}</span>
                        {p.best !== undefined ? (
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                              p.best >= 70 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {p.best}% parfaites
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">pas encore fait</span>
                        )}
                      </div>
                      <div className="mt-2 font-bold text-white">Session 1 — {p.year}</div>
                      <div className="text-xs text-slate-400 mt-0.5 truncate">{p.ue.shortTitle}</div>
                      <div className="flex items-center justify-between mt-3 text-xs text-slate-400">
                        <span>{p.items.length} questions</span>
                        <span className="inline-flex items-center gap-1 text-teal-300 opacity-0 group-hover:opacity-100 transition-opacity">
                          Commencer <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {kind === 'exam' && (
          <div className="rounded-2xl glass border border-slate-800 p-5 space-y-4 anim-fade-up" key="exam">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-300">
                <Timer className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-white">Examen blanc</div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Questions tirées au hasard ({scope === 'ALL' ? 'toutes UE' : scopeUEs[0]?.code}), chronométrées, sans correction
                  avant la fin. Note estimée sur 20 avec le barème par discordances.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                [10, 15],
                [20, 30],
                [40, 60],
              ].map(([n, min]) => (
                <button
                  key={n}
                  disabled={examPool.length === 0}
                  onClick={() =>
                    start({
                      kind: 'exam',
                      title: `Examen blanc ${scope === 'ALL' ? 'toutes UE' : scopeUEs[0]?.code}`,
                      items: shuffle(examPool).slice(0, n),
                      deferred: true,
                      seconds: min * 60,
                    })
                  }
                  className="press rounded-xl py-3 bg-slate-800 hover:bg-slate-700 text-white cursor-pointer disabled:opacity-40"
                >
                  <div className="font-bold">{Math.min(n, examPool.length)} Q</div>
                  <div className="text-[11px] text-slate-400">{min} min</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-start gap-2 text-[11px] text-slate-500">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Comme le jour J, l'app n'indique pas combien de propositions sont justes. Barème estimé : 0 discordance = 1 pt,
            1 = 0,5 pt, 2 = 0,2 pt, 3 ou plus = 0.
          </span>
        </div>
      </div>
    );
  }

  // ---------- Bilan ----------
  if (finished && results) {
    const pct = results.note20 / 20;
    const mistakes = session.items
      .map((it, i) => ({ it, i }))
      .filter(({ i }) => results.per[i].d !== 0 || !results.per[i].picked.length);
    return (
      <div className="max-w-3xl mx-auto py-4 space-y-6 pb-10">
        <div className="text-center space-y-3 anim-pop">
          <div
            className={`w-24 h-24 rounded-[2rem] mx-auto flex items-center justify-center border ${
              pct >= 0.7 ? 'bg-emerald-500/15 border-emerald-400/40' : pct >= 0.5 ? 'bg-amber-500/15 border-amber-400/40' : 'bg-rose-500/15 border-rose-400/40'
            }`}
          >
            <Award className={`w-12 h-12 ${pct >= 0.7 ? 'text-emerald-300' : pct >= 0.5 ? 'text-amber-300' : 'text-rose-300'}`} />
          </div>
          <div className="text-xs uppercase tracking-widest text-slate-400">{session.title}</div>
          <div className="text-5xl font-black text-white tabular-nums">
            {results.note20.toFixed(1).replace('.', ',')}
            <span className="text-2xl text-slate-500"> / 20</span>
          </div>
          <p className="text-sm text-slate-300">
            {results.perfect} question(s) parfaite(s) sur {session.items.length}
            {results.answered < session.items.length && ` • ${session.items.length - results.answered} sans réponse`}
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {pct >= 0.85
              ? 'Énorme ! Tu es prêt·e pour ce sujet. 🎉'
              : pct >= 0.7
              ? 'Très bien ! Encore un petit effort sur les erreurs ci-dessous.'
              : pct >= 0.5
              ? "C'est en bonne voie. Relis les corrections, puis refais tes erreurs."
              : "Normal au début ! Chaque erreur corrigée aujourd'hui, c'est un point de gagné le jour J. 💪"}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <button
            onClick={() => {
              sfx.tap();
              setSession(null);
            }}
            className="press px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm cursor-pointer"
          >
            Retour aux modes
          </button>
          {mistakes.length > 0 && (
            <button
              onClick={() =>
                start({ kind: 'train', title: 'Refaire mes erreurs', items: shuffle(mistakes.map((m) => m.it)), deferred: false, seconds: null })
              }
              className="press inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-500/90 hover:bg-rose-400 text-white font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Refaire mes {mistakes.length} erreur(s)
            </button>
          )}
          <button
            onClick={() => start({ ...session, items: session.kind === 'paper' ? session.items : shuffle(session.items) })}
            className="press inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            Recommencer
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Correction question par question</h3>
          {session.items.map((it, i) => {
            const r = results.per[i];
            const open = openReview === i;
            const color = !r.picked.length ? 'slate' : r.d === 0 ? 'emerald' : r.d === 1 ? 'amber' : 'rose';
            return (
              <div key={i} className="rounded-xl bg-slate-900/80 border border-slate-800 overflow-hidden">
                <button
                  onClick={() => setOpenReview(open ? null : i)}
                  className="w-full flex items-center gap-3 p-3 text-left cursor-pointer hover:bg-slate-800/40"
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      color === 'emerald'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : color === 'amber'
                        ? 'bg-amber-500/20 text-amber-300'
                        : color === 'rose'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {it.question.annaleNum ?? i + 1}
                  </span>
                  <span className="flex-1 text-sm text-slate-200 line-clamp-1">{it.question.question}</span>
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">
                    {r.picked.length ? `${r.p.toString().replace('.', ',')} pt` : '—'}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <div className="px-3 pb-4 anim-fade-up">
                    <QuestionBody
                      item={it}
                      picked={r.picked}
                      revealed
                      onToggle={() => {}}
                      onZoom={setZoomImg}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {zoomImg && <ZoomModal src={zoomImg} onClose={() => setZoomImg(null)} />}
      </div>
    );
  }

  // ---------- Question en cours ----------
  const current = session.items[idx];
  const picked = answers[idx] ?? [];
  const isChecked = !!checked[idx];
  const total = session.items.length;
  const answeredCount = Object.values(answers).filter((a) => a.length).length;
  const d = discordances(current.question, picked);

  const toggle = (o: number) => {
    if (isChecked) return;
    sfx.tap();
    setAnswers((prev) => {
      const cur = prev[idx] ?? [];
      return { ...prev, [idx]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o].sort() };
    });
  };

  const check = () => {
    if (!picked.length || isChecked) return;
    setChecked((c) => ({ ...c, [idx]: true }));
    onRecordAnswer(current.ueId, current.question.id, d === 0);
    if (d === 0) {
      const n = combo + 1;
      setCombo(n);
      if (n >= 3) {
        sfx.combo(n);
        setComboFlash((k) => k + 1);
      } else sfx.correct();
    } else {
      setCombo(0);
      if (d === 1) sfx.partial();
      else {
        sfx.wrong();
        setShakeKey((k) => k + 1);
      }
    }
  };

  const next = () => {
    if (idx + 1 >= total) {
      if (session.deferred && answeredCount < total && !confirm(`${total - answeredCount} question(s) sans réponse. Terminer quand même ?`)) return;
      finishSession();
      return;
    }
    sfx.flip();
    setIdx((i) => i + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const prev = () => {
    if (idx === 0) return;
    sfx.flip();
    setIdx((i) => i - 1);
  };

  return (
    <QuizKeyboard
      onKey={(k) => {
        const n = 'abcde'.indexOf(k.toLowerCase());
        const m = '12345'.indexOf(k);
        if (n >= 0 && n < current.question.options.length) toggle(n);
        else if (m >= 0 && m < current.question.options.length) toggle(m);
        else if (k === 'Enter') {
          if (!session.deferred && !isChecked) check();
          else next();
        } else if (k === 'ArrowRight' && (session.deferred || isChecked)) next();
        else if (k === 'ArrowLeft' && session.deferred) prev();
      }}
    >
      <div className="max-w-3xl mx-auto space-y-4 pb-24 lg:pb-10">
        {/* Barre du haut */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              if (Object.keys(answers).length === 0 || confirm('Quitter cette session ? Ta progression sur les questions déjà validées est gardée.')) {
                sfx.tap();
                setSession(null);
              }
            }}
            className="press inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" /> Quitter
          </button>
          <div className="flex items-center gap-2 text-xs font-semibold">
            {combo >= 2 && !session.deferred && (
              <span key={comboFlash} className="relative px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-300 border border-orange-500/30 inline-flex items-center gap-1 anim-pop">
                <Flame className="w-3.5 h-3.5" /> x{combo}
              </span>
            )}
            {secondsLeft !== null && (
              <span
                className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 tabular-nums ${
                  secondsLeft <= 60 ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 anim-glow' : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {fmtTime(secondsLeft)}
              </span>
            )}
            <span className="text-slate-300 tabular-nums">
              {idx + 1}/{total}
            </span>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-400 to-sky-400 transition-all duration-500 ease-out"
            style={{ width: `${((idx + (isChecked || session.deferred ? 1 : 0)) / total) * 100}%` }}
          />
        </div>

        {/* Grille de navigation (mode examen) */}
        {session.deferred && (
          <div className="flex flex-wrap gap-1.5">
            {session.items.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                className={`press w-8 h-8 rounded-lg text-[11px] font-bold cursor-pointer border ${
                  i === idx
                    ? 'bg-teal-400 text-slate-950 border-teal-300'
                    : answers[i]?.length
                    ? 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
              >
                {session.items[i].question.annaleNum ?? i + 1}
              </button>
            ))}
          </div>
        )}

        <div key={`${idx}-${shakeKey}`} className={`rounded-3xl glass border border-slate-800 p-5 sm:p-6 space-y-5 ${shakeKey && isChecked && d >= 2 ? 'anim-shake' : 'anim-fade-up'}`}>
          <QuestionBody
            item={current}
            picked={picked}
            revealed={isChecked}
            onToggle={toggle}
            onZoom={setZoomImg}
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            {session.deferred ? (
              <>
                <button
                  disabled={idx === 0}
                  onClick={prev}
                  className="press inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white font-semibold text-sm cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="text-[11px] text-slate-500 hidden sm:block">Touches A-E pour cocher • Entrée pour continuer</div>
                <button
                  onClick={next}
                  className="press inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  {idx + 1 >= total ? 'Terminer et voir ma note' : 'Suivante'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : !isChecked ? (
              <>
                <div className="text-[11px] text-slate-500 hidden sm:block">Touches A-E pour cocher • Entrée pour valider</div>
                <button
                  disabled={!picked.length}
                  onClick={check}
                  className="press w-full sm:w-auto px-7 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 disabled:opacity-30 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Valider
                </button>
              </>
            ) : (
              <>
                <div
                  className={`text-sm font-bold inline-flex items-center gap-1.5 ${
                    d === 0 ? 'text-emerald-300' : d === 1 ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {d === 0 ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                  {d === 0 ? 'Parfait ! +1 pt' : d === 1 ? '1 discordance : +0,5 pt' : d === 2 ? '2 discordances : +0,2 pt' : `${d} discordances : 0 pt`}
                </div>
                <button
                  onClick={next}
                  className="press px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm cursor-pointer inline-flex items-center gap-2"
                >
                  {idx + 1 >= total ? 'Voir le bilan' : 'Suivante'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      {zoomImg && <ZoomModal src={zoomImg} onClose={() => setZoomImg(null)} />}
    </QuizKeyboard>
  );
};

// ---------- Sous-composants ----------

const QuestionBody: React.FC<{
  item: SessionItem;
  picked: number[];
  revealed: boolean;
  onToggle: (i: number) => void;
  onZoom: (src: string) => void;
}> = ({ item, picked, revealed, onToggle, onZoom }) => {
  const q = item.question;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30">{item.ueCode}</span>
        <span
          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
            q.isAnnale ? 'bg-amber-500/15 text-amber-200 border-amber-500/30' : 'bg-slate-800 text-slate-300 border-slate-700'
          }`}
        >
          {q.isAnnale && q.annaleYear ? `Annale ${q.annaleYear} • Q${q.annaleNum}` : q.source}
        </span>
        {isUnofficial(q) && (
          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">corrigé non officiel</span>
        )}
      </div>

      <h2 className="text-base sm:text-lg font-bold text-white leading-relaxed">{q.question}</h2>

      {q.image && (
        <button
          onClick={() => onZoom(q.image!)}
          className="group relative block w-full rounded-2xl overflow-hidden border border-slate-700 bg-white cursor-zoom-in"
        >
          <img src={`${import.meta.env.BASE_URL}${q.image}`} alt="Illustration de la question" className="w-full max-h-80 object-contain" loading="lazy" />
          <span className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-black/60 text-white opacity-70 group-hover:opacity-100">
            <Maximize2 className="w-4 h-4" />
          </span>
        </button>
      )}

      <div className="space-y-2">
        {q.options.map((opt, o) => {
          const isPicked = picked.includes(o);
          const isRight = q.correctIndices.includes(o);
          let style = 'bg-slate-950/50 border-slate-800 hover:border-slate-600 hover:bg-slate-900/80 text-slate-200';
          if (!revealed && isPicked) style = 'bg-teal-500/15 border-teal-400 text-white shadow-[0_0_0_1px_rgba(45,212,191,0.35)]';
          if (revealed) {
            if (isRight && isPicked) style = 'bg-emerald-500/15 border-emerald-400 text-emerald-50';
            else if (isRight && !isPicked) style = 'bg-emerald-500/5 border-emerald-500/60 border-dashed text-emerald-100';
            else if (!isRight && isPicked) style = 'bg-rose-500/15 border-rose-400 text-rose-50';
            else style = 'bg-slate-950/30 border-slate-800/60 text-slate-500';
          }
          return (
            <button
              key={o}
              disabled={revealed}
              onClick={() => onToggle(o)}
              className={`press w-full text-left p-3.5 rounded-2xl border flex items-start gap-3 cursor-pointer disabled:cursor-default ${style}`}
            >
              <span
                className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                  revealed && isRight
                    ? 'bg-emerald-400 text-slate-950'
                    : revealed && isPicked
                    ? 'bg-rose-400 text-white'
                    : isPicked
                    ? 'bg-teal-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {LETTERS[o]}
              </span>
              <span className="text-sm leading-relaxed flex-1 pt-0.5">{opt}</span>
              {revealed && isRight && !isPicked && <span className="text-[10px] font-bold text-emerald-300 shrink-0 pt-1">OUBLIÉE</span>}
              {revealed && !isRight && isPicked && <span className="text-[10px] font-bold text-rose-300 shrink-0 pt-1">FAUSSE</span>}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 space-y-1.5 anim-fade-up">
          <div className="font-bold text-sm text-indigo-100 flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-indigo-300" />
            Réponse : {q.correctIndices.map((i) => LETTERS[i]).join(', ')}
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{q.explanation}</p>
        </div>
      )}
    </div>
  );
};

const ZoomModal: React.FC<{ src: string; onClose: () => void }> = ({ src, onClose }) => (
  <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-3 anim-fade-up" onClick={onClose}>
    <img src={`${import.meta.env.BASE_URL}${src}`} alt="Illustration agrandie" className="max-w-full max-h-full rounded-xl bg-white" />
    <button className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white" aria-label="Fermer">
      <X className="w-6 h-6" />
    </button>
  </div>
);

const QuizKeyboard: React.FC<{ onKey: (k: string) => void; children: React.ReactNode }> = ({ onKey, children }) => {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') e.preventDefault();
      onKey(e.key);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onKey]);
  return <>{children}</>;
};
