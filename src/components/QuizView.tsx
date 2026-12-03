import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Filter,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { MCQQuestion, UEData, UserProgress } from '../types/revision';

interface QuizViewProps {
  ues: UEData[];
  selectedUEId: string;
  onChangeUE: (ueId: string) => void;
  progress: UserProgress;
  onRecordAnswer: (ueId: string, questionId: string, isCorrect: boolean) => void;
  initialMode?: 'all' | 'annales' | 'mistakes' | 'exam';
}

interface SessionItem {
  ueId: string;
  ueCode: string;
  question: MCQQuestion;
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

export const QuizView: React.FC<QuizViewProps> = ({
  ues,
  selectedUEId,
  onChangeUE,
  progress,
  onRecordAnswer,
  initialMode = 'all',
}) => {
  const [scope, setScope] = useState<string>(selectedUEId || 'ALL');
  const [mode, setMode] = useState<'all' | 'annales' | 'mistakes' | 'exam'>(initialMode);
  const [session, setSession] = useState<SessionItem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (selectedUEId && selectedUEId !== scope && !session) {
      setScope(selectedUEId);
    }
  }, [selectedUEId]);

  useEffect(() => {
    if (secondsLeft === null || finished || !session) return;
    if (secondsLeft <= 0) {
      setFinished(true);
      return;
    }
    const timer = setInterval(() => setSecondsLeft((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, finished, session]);

  const pool = useMemo<SessionItem[]>(() => {
    const targetUEs = scope === 'ALL' ? ues : ues.filter((u) => u.id === scope);
    const items: SessionItem[] = [];
    for (const ue of targetUEs) {
      for (const q of ue.questions) {
        if (mode === 'annales' && !q.isAnnale) continue;
        if (mode === 'mistakes') {
          const qp = progress.questions[`${ue.id}:${q.id}`];
          if (!qp || qp.lastCorrect) continue;
        }
        items.push({ ueId: ue.id, ueCode: ue.code, question: q });
      }
    }
    return items;
  }, [ues, scope, mode, progress.questions]);

  const startSession = (limit?: number, timedMinutes?: number) => {
    if (pool.length === 0) return;
    const picked = shuffle(pool).slice(0, limit ?? pool.length);
    setSession(picked);
    setIdx(0);
    setSelected([]);
    setSubmitted(false);
    setScore(0);
    setFinished(false);
    setSecondsLeft(timedMinutes ? timedMinutes * 60 : null);
  };

  // Setup screen
  if (!session) {
    const annalesInScope = (scope === 'ALL' ? ues : ues.filter((u) => u.id === scope)).reduce(
      (acc, u) => acc + u.questions.filter((q) => q.isAnnale).length,
      0
    );
    const mistakesInScope = (scope === 'ALL' ? ues : ues.filter((u) => u.id === scope)).reduce(
      (acc, u) =>
        acc +
        u.questions.filter((q) => {
          const qp = progress.questions[`${u.id}:${q.id}`];
          return qp && !qp.lastCorrect;
        }).length,
      0
    );

    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Entraînement QCM & Annales</h1>
          <p className="text-sm text-slate-400 mt-1">
            QCU & QCM à choix multiples (format Faculté de Santé Toulouse) avec corrections détaillées.
          </p>
        </div>

        {/* UE Selector */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Choisir la matière
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setScope('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                scope === 'ALL'
                  ? 'bg-teal-500 text-slate-950 border-teal-400'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              Toutes les UE
            </button>
            {ues.map((ue) => (
              <button
                key={ue.id}
                onClick={() => {
                  setScope(ue.id);
                  onChangeUE(ue.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  scope === ue.id
                    ? 'bg-teal-500 text-slate-950 border-teal-400'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {ue.code} ({ue.questions.length})
              </button>
            ))}
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(
            [
              {
                id: 'all',
                title: 'Tous les QCM',
                desc: 'Annales + QCM Moodle + questions de cours',
                badge: null,
              },
              {
                id: 'annales',
                title: 'Annales officielles uniquement',
                desc: 'Vrais sujets 2024-2025 & 2025-2026',
                badge: `${annalesInScope} dispo`,
              },
              {
                id: 'mistakes',
                title: 'Mes erreurs à retravailler',
                desc: 'Uniquement les questions ratées',
                badge: `${mistakesInScope} erreur(s)`,
              },
              {
                id: 'exam',
                title: 'Mode Examen chronométré',
                desc: 'Série de 15 questions en 15 min',
                badge: '15 min',
              },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                mode === m.id
                  ? 'bg-teal-500/10 border-teal-400 ring-1 ring-teal-500/30'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white text-sm">{m.title}</span>
                {m.badge && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {m.badge}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">{m.desc}</p>
            </button>
          ))}
        </div>

        {/* Launch Buttons */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-lg font-bold text-white">{pool.length} question(s) disponible(s)</div>
            <div className="text-xs text-slate-400">
              {pool.length === 0
                ? 'Aucune question dans ce filtre (essaie "Tous les QCM").'
                : 'Questions mélangées automatiquement à chaque session.'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {mode === 'exam' ? (
              <button
                disabled={pool.length === 0}
                onClick={() => startSession(15, 15)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold text-sm cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                Lancer l'examen (15 Q / 15 min)
              </button>
            ) : (
              <>
                <button
                  disabled={pool.length === 0}
                  onClick={() => startSession(10)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-semibold text-sm cursor-pointer"
                >
                  Série de 10
                </button>
                <button
                  disabled={pool.length === 0}
                  onClick={() => startSession()}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Tout lancer ({pool.length})
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Finished screen
  if (finished) {
    const pct = Math.round((score / session.length) * 100);
    return (
      <div className="max-w-xl mx-auto py-8 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center mx-auto">
          <Award className="w-10 h-10 text-teal-400" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Session terminée !</h2>
          <p className="text-slate-400 text-sm mt-1">
            Score obtenu :{' '}
            <span className="text-white font-bold">
              {score} / {session.length} ({pct}%)
            </span>
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                pct >= 75 ? 'bg-emerald-400' : pct >= 50 ? 'bg-amber-400' : 'bg-rose-400'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs text-slate-300 mt-3">
            {pct >= 80
              ? 'Excellent niveau ! Tu maîtrises bien cette série.'
              : pct >= 50
              ? 'Bon début ! Utilise le mode "Mes erreurs" pour verrouiller les points ratés.'
              : 'Continue : relis les fiches associées puis refais tes erreurs !'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => setSession(null)}
            className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm cursor-pointer"
          >
            Changer de mode / UE
          </button>
          <button
            onClick={() => startSession(session.length, mode === 'exam' ? 15 : undefined)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Nouvelle série
          </button>
        </div>
      </div>
    );
  }

  // Active question screen
  const current = session[idx];
  const q = current.question;
  const isMultiple = q.correctIndices.length > 1;

  const toggleOption = (optIdx: number) => {
    if (submitted) return;
    if (isMultiple) {
      setSelected((prev) =>
        prev.includes(optIdx) ? prev.filter((i) => i !== optIdx) : [...prev, optIdx]
      );
    } else {
      setSelected([optIdx]);
    }
  };

  const handleSubmit = () => {
    if (selected.length === 0 || submitted) return;
    const sortedSel = [...selected].sort((a, b) => a - b);
    const sortedCor = [...q.correctIndices].sort((a, b) => a - b);
    const isCorrect =
      sortedSel.length === sortedCor.length &&
      sortedSel.every((val, i) => val === sortedCor[i]);

    setSubmitted(true);
    if (isCorrect) setScore((s) => s + 1);
    onRecordAnswer(current.ueId, q.id, isCorrect);
  };

  const handleNext = () => {
    if (idx + 1 >= session.length) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
      setSelected([]);
      setSubmitted(false);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const isExactCorrect =
    submitted &&
    selected.length === q.correctIndices.length &&
    [...selected].sort().every((v, i) => v === [...q.correctIndices].sort()[i]);

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      {/* Top progress */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => setSession(null)}
          className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
        >
          ← Quitter
        </button>
        <div className="flex items-center gap-3 text-xs font-semibold">
          {secondsLeft !== null && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatTime(secondsLeft)}
            </span>
          )}
          <span className="text-slate-300">
            Question {idx + 1} / {session.length}
          </span>
          <span className="text-teal-400">Score : {score}</span>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-teal-400 transition-all duration-300"
          style={{ width: `${((idx + 1) / session.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30">
            {current.ueCode}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
              q.isAnnale
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {q.source}
          </span>
          <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
            {isMultiple ? `Choix multiple (${q.correctIndices.length} réponses)` : 'Choix unique (QCU)'}
          </span>
        </div>

        <h2 className="text-base sm:text-lg font-bold text-white leading-relaxed">{q.question}</h2>

        {/* Options */}
        <div className="space-y-2.5">
          {q.options.map((opt, oIdx) => {
            const isPicked = selected.includes(oIdx);
            const isCorrectOpt = q.correctIndices.includes(oIdx);

            let cardStyle =
              'bg-slate-950/70 border-slate-800 hover:border-slate-600 text-slate-200';
            if (!submitted && isPicked) {
              cardStyle = 'bg-teal-500/15 border-teal-400 text-white ring-1 ring-teal-500/30';
            } else if (submitted) {
              if (isCorrectOpt) {
                cardStyle = 'bg-emerald-500/15 border-emerald-500 text-emerald-100';
              } else if (isPicked && !isCorrectOpt) {
                cardStyle = 'bg-rose-500/15 border-rose-500 text-rose-100';
              } else {
                cardStyle = 'bg-slate-950/40 border-slate-800/60 text-slate-500';
              }
            }

            return (
              <button
                key={oIdx}
                disabled={submitted}
                onClick={() => toggleOption(oIdx)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default ${cardStyle}`}
              >
                <span
                  className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                    submitted && isCorrectOpt
                      ? 'bg-emerald-500 text-slate-950'
                      : submitted && isPicked && !isCorrectOpt
                      ? 'bg-rose-500 text-white'
                      : isPicked
                      ? 'bg-teal-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {LETTERS[oIdx] ?? oIdx + 1}
                </span>
                <span className="text-sm leading-relaxed flex-1">{opt}</span>
                {submitted && isCorrectOpt && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                )}
                {submitted && isPicked && !isCorrectOpt && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation after submit */}
        {submitted && (
          <div
            className={`rounded-xl border p-4 space-y-1.5 ${
              isExactCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-rose-500/10 border-rose-500/30'
            }`}
          >
            <div className="font-bold text-sm flex items-center gap-2 text-white">
              <Sparkles
                className={`w-4 h-4 ${isExactCorrect ? 'text-emerald-400' : 'text-rose-400'}`}
              />
              {isExactCorrect
                ? 'Bonne réponse !'
                : `Réponse(s) attendue(s) : ${q.correctIndices.map((i) => LETTERS[i]).join(', ')}`}
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{q.explanation}</p>
          </div>
        )}

        {/* Footer buttons */}
        <div className="flex justify-end pt-2">
          {!submitted ? (
            <button
              disabled={selected.length === 0}
              onClick={handleSubmit}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Valider ma réponse
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              {idx + 1 >= session.length ? 'Voir le bilan →' : 'Question suivante →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
