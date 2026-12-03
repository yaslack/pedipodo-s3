import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Footprints,
  GraduationCap,
  Hand,
  Layers,
  Mic,
  Play,
  Sparkles,
  Target,
  AlertTriangle,
} from 'lucide-react';
import { UEData, UserProgress } from '../types/revision';
import { STATUS_LABELS, UE_COLORS } from '../utils/colors';
import { daysUntil, REVISION_PLAN } from '../utils/planner';
import { sfx } from '../utils/fx';
import { getTodayStr } from '../utils/storage';
import pediIndex from '../data/pedi/index.json';
import { ANAT_DAILY, DAILY_RECITES, isWeekend, pediStore, usePedi } from '../utils/pediStore';
import type { PediEntry } from './PediView';

interface DashboardProps {
  ues: UEData[];
  progress: UserProgress;
  onSelectUE: (ueId: string, tab?: 'sheets' | 'quiz' | 'flashcards') => void;
  onStartQuickAction: (action: 'next-sheet' | 'due-flashcards' | 'mistakes-quiz' | 'oral') => void;
  onOpenSheet: (ueId: string, sheetId: string) => void;
  onOpenAnnales: (ueId: string) => void;
  onOpenPedi: (entry: PediEntry) => void;
  onOpenUEM13: () => void;
}

const DAILY_GOAL = { questions: 30, flashcards: 20, sheets: 2 };

function currentWeek() {
  const today = new Date();
  const months: Record<string, number> = { 'déc.': 11, 'jan.': 0 };
  for (const w of REVISION_PLAN) {
    const m = w.dates.match(/(\d+)\s*(?:([a-zéû.]+)\s*(\d{4})?)?\s*[–-]\s*(\d+)\s*([a-zéû.]+)\s*(\d{4})/i);
    if (!m) continue;
    const endMonth = months[m[5]] ?? 11;
    const endYear = +m[6];
    const startMonth = m[2] ? months[m[2]] ?? endMonth : endMonth;
    const startYear = m[3] ? +m[3] : startMonth > endMonth ? endYear - 1 : endYear;
    const startD = new Date(startYear, startMonth, +m[1]);
    const endD = new Date(endYear, endMonth, +m[4], 23, 59);
    if (today >= startD && today <= endD) return w;
  }
  return today < new Date(2026, 11, 3) ? REVISION_PLAN[0] : REVISION_PLAN[REVISION_PLAN.length - 1];
}

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return 'Encore debout ? Une petite série et au lit 🌙';
  if (h < 12) return 'Bonjour ! On attaque en douceur ☀️';
  if (h < 18) return 'Bon après-midi ! Une session et ça avance 💪';
  return 'Bonsoir ! Quelques QCM avant de souffler ✨';
}

const Ring: React.FC<{ pct: number; size?: number; stroke?: number; className?: string; children?: React.ReactNode }> = ({
  pct,
  size = 76,
  stroke = 8,
  className = 'text-teal-400',
  children,
}) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="stroke-slate-800 fill-none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          className={`fill-none stroke-current transition-[stroke-dashoffset] duration-700 ${className}`}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, pct))}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
};

export const Dashboard: React.FC<DashboardProps> = ({
  ues,
  progress,
  onSelectUE,
  onStartQuickAction,
  onOpenSheet,
  onOpenAnnales,
  onOpenPedi,
  onOpenUEM13,
}) => {
  const pedi = usePedi();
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

  const week = useMemo(() => currentWeek(), []);
  const mission = useMemo(() => {
    const steps: { label: string; detail: string; done: boolean; action: () => void; icon: 'sheet' | 'annale' | 'cards' | 'pedi' | 'anat' }[] = [];
    // Rituel fixe : pédi tous les jours de la semaine, Agathe + Zabra + anat palpa le week-end
    const plog = pediStore.todayLog();
    if (!isWeekend()) {
      const cur = pediStore.currentFiche(pediIndex.fiches);
      const due = pediStore.dueParts(pediIndex.fiches).length;
      steps.push({
        label: `Pédi par cœur : ${Math.min(plog.recites, DAILY_RECITES)}/${DAILY_RECITES} récitations`,
        detail: [due ? `${due} partie${due > 1 ? 's' : ''} à réviser` : '', cur ? `Fiche ${cur.n} · ${cur.title}` : 'Les 25 fiches sont sues'].filter(Boolean).join(' • '),
        done: plog.recites >= DAILY_RECITES,
        action: () => onOpenPedi({ mode: 'home', start: 'recite' }),
        icon: 'pedi',
      });
    } else {
      const uem13 = ues.find((u) => u.id === 'uem-1-3');
      const nextAZ = uem13?.sheets.find(
        (s) => /Glintzbeck|Zabraniecki/.test(s.teacher ?? '') && !progress.completedSheets[`uem-1-3:${s.id}`]
      );
      steps.push({
        label: 'Week-end : Agathe & Zabra (UEM 1-3)',
        detail: nextAZ ? `${nextAZ.title} • ${nextAZ.teacher}` : 'Toutes les fiches lues : refais les QCM UEM 1-3',
        done: !nextAZ,
        action: () => (nextAZ ? onOpenSheet('uem-1-3', nextAZ.id) : onOpenUEM13()),
        icon: 'sheet',
      });
      steps.push({
        label: `Anat palpa : ${ANAT_DAILY} repères (${Math.min(plog.anat, ANAT_DAILY)}/${ANAT_DAILY})`,
        detail: 'Position, comment le trouver, origine / terminaison / nerf / action',
        done: plog.anat >= ANAT_DAILY,
        action: () => onOpenPedi({ mode: 'anat', start: 'anat-quiz' }),
        icon: 'anat',
      });
    }
    const codes = week.priorityUEs.map((c) => c.replace(/^\d+ jan: /, ''));
    const weekUEs = codes.map((code) => ues.find((u) => u.code === code)).filter(Boolean) as UEData[];
    for (const ue of weekUEs) {
      const next = ue.sheets.find((s) => !progress.completedSheets[`${ue.id}:${s.id}`]);
      if (next) {
        steps.push({
          label: `Lire la fiche ${ue.code}`,
          detail: `${next.title} • ~${next.durationMin} min`,
          done: false,
          action: () => onOpenSheet(ue.id, next.id),
          icon: 'sheet',
        });
        break;
      }
    }
    const annaleUE = weekUEs.find((ue) =>
      ue.questions.some((q) => q.isAnnale && !progress.questions[`${ue.id}:${q.id}`])
    );
    if (annaleUE) {
      steps.push({
        label: `Faire une annale ${annaleUE.code}`,
        detail: 'Sujet officiel en conditions réelles, puis lis les corrections',
        done: false,
        action: () => onOpenAnnales(annaleUE.id),
        icon: 'annale',
      });
    }
    steps.push({
      label: `${DAILY_GOAL.flashcards} flashcards`,
      detail: 'La répétition espacée fixe ce que tu as lu',
      done: (progress.dailyLog[getTodayStr()]?.flashcards ?? 0) >= DAILY_GOAL.flashcards,
      action: () => onStartQuickAction('due-flashcards'),
      icon: 'cards',
    });
    return steps;
  }, [week, ues, progress, pedi, onOpenSheet, onOpenAnnales, onStartQuickAction, onOpenPedi, onOpenUEM13]);

  const goalPct =
    (Math.min(1, stats.today.questions / DAILY_GOAL.questions) +
      Math.min(1, stats.today.flashcards / DAILY_GOAL.flashcards) +
      Math.min(1, stats.today.sheets / DAILY_GOAL.sheets)) /
    3;

  const dPrefms1 = daysUntil('2027-01-04');
  const dPrefms2 = daysUntil('2027-01-05');
  const dRangueil = daysUntil('2027-01-07');

  return (
    <div className="space-y-6 pb-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-teal-950/60 p-5 sm:p-6 anim-fade-up">
        <div className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 w-72 h-72 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-medium mb-2">
              <GraduationCap className="w-3.5 h-3.5" />
              LSS 2A S3 • IFPP Toulouse
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">{greeting()}</h1>
            <p className="text-sm text-slate-400 mt-1">
              {stats.totalSheets} fiches • {stats.totalQuestions} QCM dont {ues.reduce((a, u) => a + u.questions.filter((q) => q.isAnnale).length, 0)} d'annales vérifiées • {stats.totalCards} cartes
            </p>
          </div>

          <div className="flex items-center gap-4 self-start sm:self-center">
            <Ring pct={goalPct} className={goalPct >= 1 ? 'text-emerald-400' : 'text-teal-400'}>
              <div className="text-center leading-none">
                <div className="text-lg font-black text-ink">{Math.round(goalPct * 100)}%</div>
                <div className="text-[9px] text-slate-400 mt-0.5">objectif</div>
              </div>
            </Ring>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 text-amber-300">
                <Flame className="w-4 h-4" />
                <b>{progress.streakDays}</b> jour{progress.streakDays > 1 ? 's' : ''} de suite
              </div>
              <div className="flex items-center gap-1.5 text-teal-300">
                <Target className="w-4 h-4" />
                <b>{stats.globalPct}%</b> maîtrisé
              </div>
              <div className="text-slate-400">
                Aujourd'hui : {stats.today.questions}/{DAILY_GOAL.questions} QCM • {stats.today.flashcards}/{DAILY_GOAL.flashcards} cartes
              </div>
            </div>
          </div>
        </div>

        {/* Comptes à rebours */}
        <div className="relative grid grid-cols-3 gap-2.5 sm:gap-3 mt-5">
          {(
            [
              ['Lun. 4 jan.', dPrefms1, 'UEM 2-3 Oral', 'text-teal-400'],
              ['Mar. 5 jan.', dPrefms2, 'UEM 1-3 Écrit', 'text-sky-400'],
              ['Jeu. 7 jan.', dRangueil, '9 UE à Rangueil', 'text-violet-400'],
            ] as const
          ).map(([date, d, label, color]) => (
            <div key={date} className="rounded-2xl bg-slate-950/60 border border-slate-800/90 p-3">
              <div className={`text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold whitespace-nowrap ${color}`}>{date}</div>
              <div className="text-2xl sm:text-3xl font-black text-ink mt-0.5 tabular-nums">J-{d}</div>
              <div className="text-[11px] sm:text-xs text-slate-400 leading-tight">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Mission du jour */}
      <div className="rounded-3xl border border-teal-500/25 bg-teal-500/[0.04] p-5 anim-fade-up">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-300" />
              Ta mission du jour
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {week.weekLabel} ({week.dates}) — {week.phase}
            </p>
          </div>
        </div>
        <div className="space-y-2 stagger">
          {mission.map((m, i) => (
            <button
              key={i}
              onClick={() => {
                sfx.select();
                m.action();
              }}
              className="press group w-full flex items-center gap-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 hover:border-teal-500/40 p-3.5 text-left cursor-pointer"
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  m.done
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : m.icon === 'sheet'
                    ? 'bg-sky-500/15 text-sky-300'
                    : m.icon === 'annale'
                    ? 'bg-amber-500/15 text-amber-300'
                    : m.icon === 'pedi' || m.icon === 'anat'
                    ? 'bg-teal-500/15 text-teal-400'
                    : 'bg-violet-500/15 text-violet-300'
                }`}
              >
                {m.done ? <CheckCircle2 className="w-5 h-5" /> : m.icon === 'pedi' ? <Footprints className="w-5 h-5" /> : m.icon === 'anat' ? <Hand className="w-5 h-5" /> : m.icon === 'sheet' ? <BookOpen className="w-5 h-5" /> : m.icon === 'annale' ? <Target className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
              </span>
              <span className="flex-1 min-w-0">
                <span className={`block text-sm font-semibold ${m.done ? 'text-slate-400 line-through' : 'text-ink'}`}>
                  {i + 1}. {m.label}
                </span>
                <span className="block text-xs text-slate-400 truncate">{m.detail}</span>
              </span>
              <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-teal-300 group-hover:translate-x-0.5 transition-all" />
            </button>
          ))}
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
            <div className="font-semibold text-ink mt-3">Apprendre une fiche</div>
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
            <div className="font-semibold text-ink mt-3">Flashcards SM-2</div>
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
            <div className="font-semibold text-ink mt-3">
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
            <div className="font-semibold text-ink mt-3">Oral blanc pédi (25 fiches)</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Tirage au sort, plan, récitation chronométrée
            </div>
          </button>
        </div>
      </div>

      {/* 11 UE Cards */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-ink">Tes 11 matières d'examen</h2>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['all', 'Toutes (11)'],
                ['PREFMS', 'PREFMS (2)'],
                ['Rangueil', 'Rangueil (9)'],
                ['termine', 'Cours tous donnés'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-teal-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-400 hover:text-ink border border-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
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
                className={`rounded-3xl bg-slate-900/80 border ${c.border} p-4 flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30`}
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

                  <h3 className="text-base font-bold text-ink mt-2.5 leading-snug">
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
                      <div className="text-xs font-bold text-ink">
                        {doneSheets}/{ue.sheets.length}
                      </div>
                      <div className="text-[10px] text-slate-400">Fiches</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 py-1.5 px-1">
                      <div className="text-xs font-bold text-ink">
                        {doneQ}/{ue.questions.length}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        QCM {annalesCount > 0 ? `(${annalesCount} ann.)` : ''}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 py-1.5 px-1">
                      <div className="text-xs font-bold text-ink">{ue.flashcards.length}</div>
                      <div className="text-[10px] text-slate-400">Cartes</div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-800/80">
                  <button
                    onClick={() => onSelectUE(ue.id, 'sheets')}
                    className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-ink transition-colors cursor-pointer"
                  >
                    Fiches
                  </button>
                  <button
                    onClick={() => onSelectUE(ue.id, 'quiz')}
                    className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-ink transition-colors cursor-pointer"
                  >
                    QCM
                  </button>
                  <button
                    onClick={() => onSelectUE(ue.id, 'flashcards')}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-ink transition-colors cursor-pointer"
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
