import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  Mic,
  Play,
  Sparkles,
  Target,
  AlertTriangle,
} from 'lucide-react';
import { UEData, UserProgress } from '../types/revision';
import { STATUS_LABELS, UE_COLORS } from '../utils/colors';
import { daysUntil } from '../utils/planner';
import { getTodayStr } from '../utils/storage';

interface DashboardProps {
  ues: UEData[];
  progress: UserProgress;
  onSelectUE: (ueId: string, tab?: 'sheets' | 'quiz' | 'flashcards') => void;
  onStartQuickAction: (action: 'next-sheet' | 'due-flashcards' | 'mistakes-quiz' | 'oral') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  ues,
  progress,
  onSelectUE,
  onStartQuickAction,
}) => {
  const [filter, setFilter] = useState<'all' | 'PREFMS' | 'Rangueil' | 'termine'>('all');

  const stats = useMemo(() => {
    const now = Date.now();
    let totalSheets = 0;
    let doneSheets = 0;
    let totalQuestions = 0;
    let masteredQuestions = 0;
    let mistakeQuestions = 0;
    let totalCards = 0;
    let dueCards = 0;

    for (const ue of ues) {
      totalSheets += ue.sheets.length;
      for (const s of ue.sheets) {
        if (progress.completedSheets[`${ue.id}:${s.id}`]) doneSheets++;
      }
      totalQuestions += ue.questions.length;
      for (const q of ue.questions) {
        const qp = progress.questions[`${ue.id}:${q.id}`];
        if (qp) {
          if (qp.lastCorrect) masteredQuestions++;
          else mistakeQuestions++;
        }
      }
      totalCards += ue.flashcards.length;
      for (const c of ue.flashcards) {
        const cp = progress.flashcards[`${ue.id}:${c.id}`];
        if (!cp || cp.nextReview <= now) dueCards++;
      }
    }

    const today = progress.dailyLog[getTodayStr()] ?? { sheets: 0, questions: 0, flashcards: 0 };
    const globalPct =
      totalSheets + totalQuestions === 0
        ? 0
        : Math.round(((doneSheets + masteredQuestions) / (totalSheets + totalQuestions)) * 100);

    return {
      totalSheets,
      doneSheets,
      totalQuestions,
      masteredQuestions,
      mistakeQuestions,
      totalCards,
      dueCards,
      today,
      globalPct,
    };
  }, [ues, progress]);

  const filteredUEs = useMemo(() => {
    return ues.filter((ue) => {
      if (filter === 'all') return true;
      if (filter === 'termine') return ue.status === 'termine';
      return ue.examLocation === filter;
    });
  }, [ues, filter]);

  const dPrefms1 = daysUntil('2027-01-04');
  const dPrefms2 = daysUntil('2027-01-05');
  const dRangueil = daysUntil('2027-01-07');

  return (
    <div className="space-y-6 pb-8">
      {/* Hero & Countdowns */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/50 border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-medium mb-2">
              <GraduationCap className="w-3.5 h-3.5" />
              LSS 2A S3 • IFPP Toulouse
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Tableau de bord S3
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              11 matières, {stats.totalSheets} fiches, {stats.totalQuestions} QCM & annales,{' '}
              {stats.totalCards} flashcards
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
              <Flame className="w-5 h-5 text-amber-400" />
              <div>
                <div className="text-lg font-bold text-amber-300 leading-none">
                  {progress.streakDays}j
                </div>
                <div className="text-[11px] text-amber-200/70">Série</div>
              </div>
            </div>
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-500/10 border border-teal-500/25">
              <Target className="w-5 h-5 text-teal-400" />
              <div>
                <div className="text-lg font-bold text-teal-300 leading-none">
                  {stats.globalPct}%
                </div>
                <div className="text-[11px] text-teal-200/70">Maîtrise</div>
              </div>
            </div>
          </div>
        </div>

        {/* Exam Countdown Cards */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mt-5">
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-3">
            <div className="text-[11px] uppercase tracking-wider text-teal-400 font-semibold">
              Lun. 4 jan.
            </div>
            <div className="text-xl sm:text-2xl font-bold text-white mt-0.5">J-{dPrefms1}</div>
            <div className="text-xs text-slate-400 truncate">UEM 2-3 Oral (PREFMS)</div>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-3">
            <div className="text-[11px] uppercase tracking-wider text-blue-400 font-semibold">
              Mar. 5 jan.
            </div>
            <div className="text-xl sm:text-2xl font-bold text-white mt-0.5">J-{dPrefms2}</div>
            <div className="text-xs text-slate-400 truncate">UEM 1-3 Écrit (PREFMS)</div>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-3">
            <div className="text-[11px] uppercase tracking-wider text-indigo-400 font-semibold">
              Jeu. 7 jan.
            </div>
            <div className="text-xl sm:text-2xl font-bold text-white mt-0.5">J-{dRangueil}</div>
            <div className="text-xs text-slate-400 truncate">9 UE Fac (Rangueil)</div>
          </div>
        </div>
      </div>

      {/* Quick Actions — "Par où commencer ?" */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-teal-400" />
            Démarrer une session maintenant
          </h2>
          <span className="text-xs text-slate-500">
            Aujourd'hui : {stats.today.sheets} fiche(s) • {stats.today.questions} QCM •{' '}
            {stats.today.flashcards} cartes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => onStartQuickAction('next-sheet')}
            className="text-left group rounded-xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-teal-500/50 p-4 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-teal-500/15 text-teal-400">
                <BookOpen className="w-5 h-5" />
              </div>
              <Play className="w-4 h-4 text-slate-500 group-hover:text-teal-400 transition-colors" />
            </div>
            <div className="font-semibold text-white mt-3">Apprendre une fiche</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {stats.doneSheets}/{stats.totalSheets} fiches validées
            </div>
          </button>

          <button
            onClick={() => onStartQuickAction('due-flashcards')}
            className="text-left group rounded-xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-violet-500/50 p-4 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-violet-500/15 text-violet-400">
                <Layers className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300">
                {stats.dueCards} dues
              </span>
            </div>
            <div className="font-semibold text-white mt-3">Flashcards SM-2</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Répétition espacée active
            </div>
          </button>

          <button
            onClick={() => onStartQuickAction('mistakes-quiz')}
            className="text-left group rounded-xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500/50 p-4 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              {stats.mistakeQuestions > 0 ? (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                  {stats.mistakeQuestions} à revoir
                </span>
              ) : (
                <Play className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
              )}
            </div>
            <div className="font-semibold text-white mt-3">
              {stats.mistakeQuestions > 0 ? 'Corriger mes erreurs' : 'Lancer des QCM'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {stats.masteredQuestions}/{stats.totalQuestions} QCM réussis
            </div>
          </button>

          <button
            onClick={() => onStartQuickAction('oral')}
            className="text-left group rounded-xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/50 p-4 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                <Mic className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                4 jan.
              </span>
            </div>
            <div className="font-semibold text-white mt-3">Simulateur Oral UEM 2-3</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Tirage au sort + chrono + grille
            </div>
          </button>
        </div>
      </div>

      {/* 11 UE Cards */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-white">Tes 11 matières d'examen</h2>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['all', 'Toutes (11)'],
                ['PREFMS', 'PREFMS (2)'],
                ['Rangueil', 'Rangueil (9)'],
                ['termine', 'Cours finis'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-teal-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredUEs.map((ue) => {
            const c = UE_COLORS[ue.color] ?? UE_COLORS.teal;
            const st = STATUS_LABELS[ue.status];
            const doneSheets = ue.sheets.filter(
              (s) => progress.completedSheets[`${ue.id}:${s.id}`]
            ).length;
            const doneQ = ue.questions.filter(
              (q) => progress.questions[`${ue.id}:${q.id}`]?.lastCorrect
            ).length;
            const pct =
              ue.sheets.length + ue.questions.length === 0
                ? 0
                : Math.round(
                    ((doneSheets + doneQ) / (ue.sheets.length + ue.questions.length)) * 100
                  );
            const annalesCount = ue.questions.filter((q) => q.isAnnale).length;

            return (
              <div
                key={ue.id}
                className={`rounded-2xl bg-slate-900/90 border ${c.border} p-4 flex flex-col justify-between transition-all`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${c.badge}`}
                      >
                        {ue.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] border ${st.className}`}>
                        {st.label}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {ue.examDate.slice(8, 10)} jan.
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white mt-2.5 leading-snug">
                    {ue.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {ue.examLocation} • {ue.examFormat}
                  </p>

                  {ue.id === 'uecp-27' && (
                    <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>Cours partiels sur Moodle (Dr Delpuech + Annales 2024-2026)</span>
                    </div>
                  )}

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Progression</span>
                      <span className="font-semibold text-slate-200">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${c.bar} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                    <div className="rounded-lg bg-slate-950/60 py-1.5 px-1">
                      <div className="text-xs font-bold text-white">
                        {doneSheets}/{ue.sheets.length}
                      </div>
                      <div className="text-[10px] text-slate-400">Fiches</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 py-1.5 px-1">
                      <div className="text-xs font-bold text-white">
                        {doneQ}/{ue.questions.length}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        QCM {annalesCount > 0 ? `(${annalesCount} ann.)` : ''}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 py-1.5 px-1">
                      <div className="text-xs font-bold text-white">{ue.flashcards.length}</div>
                      <div className="text-[10px] text-slate-400">Cartes</div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-800/80">
                  <button
                    onClick={() => onSelectUE(ue.id, 'sheets')}
                    className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Fiches
                  </button>
                  <button
                    onClick={() => onSelectUE(ue.id, 'quiz')}
                    className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    QCM
                  </button>
                  <button
                    onClick={() => onSelectUE(ue.id, 'flashcards')}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                    title="Flashcards"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
