import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  Footprints,
  Hand,
  Layers,
  Stethoscope,
  Mic,
  Play,
  Target,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { UEData, UserProgress } from '../types/revision';
import { STATUS_LABELS, UE_HEX } from '../utils/colors';
import { daysUntil, REVISION_PLAN } from '../utils/planner';
import { sfx } from '../utils/fx';
import { getTodayStr } from '../utils/storage';
import pediIndex from '../data/pedi/index.json';
import { ANAT_DAILY, DAILY_RECITES, EXP_DAILY, MUS_DAILY, OS_DAILY, isWeekend, pediStore, usePedi } from '../utils/pediStore';
import { MUSCLES } from '../data/pedi/muscles';
import { OS } from '../data/pedi/os';
import type { PediEntry } from './PediView';
import { heure, prochainJour } from '../data/examens';
import { EXPRESS } from '../data/express';
import { expKnown } from './Express';
import { oralReady } from './pedi/Oral';
import { SUJETS } from '../data/pedi/oral';
import { GoalRing } from './pedi/ui';
import { TESTS_DAILY, testsStore, useTests } from './pedi/Tests';

interface DashboardProps {
  ues: UEData[];
  progress: UserProgress;
  onSelectUE: (ueId: string, tab?: 'sheets' | 'quiz' | 'flashcards') => void;
  onStartQuickAction: (action: 'next-sheet' | 'due-flashcards' | 'mistakes-quiz' | 'oral') => void;
  onOpenSheet: (ueId: string, sheetId: string) => void;
  onOpenAnnales: (ueId: string) => void;
  onOpenPedi: (entry: PediEntry) => void;
  onOpenUEM13: () => void;
  onOpenPlanning: () => void;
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

function greeting(): [string, string] {
  const h = new Date().getHours();
  if (h < 6) return ['Encore debout ?', 'Une série et au lit'];
  if (h < 12) return ['Bonjour !', 'On attaque en douceur'];
  if (h < 18) return ['Salut !', 'Une session et ça avance'];
  return ['Bonsoir !', 'Quelques QCM avant de souffler'];
}


export const Dashboard: React.FC<DashboardProps> = ({
  ues,
  progress,
  onSelectUE,
  onStartQuickAction,
  onOpenSheet,
  onOpenAnnales,
  onOpenPedi,
  onOpenUEM13,
  onOpenPlanning,
}) => {
  const pedi = usePedi();
  const tst = useTests();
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
    const steps: { label: string; detail: string; done: boolean; action: () => void; icon: 'sheet' | 'annale' | 'cards' | 'pedi' | 'anat' | 'tests' | 'mus' }[] = [];
    // Express : la matière du prochain examen dont l'essentiel n'est pas encore su
    const exp = pediStore.todayLog().exp ?? 0;
    const expUE = [...ues]
      .sort((x, y) => x.examDate.localeCompare(y.examDate))
      .find((u) => u.examDate >= getTodayStr() && (u.id === 'uem-2-3' ? oralReady() < SUJETS.length : expKnown(u) < EXPRESS[u.id].length));
    const oral = expUE?.id === 'uem-2-3';
    if (oral)
      steps.push({
        label: `Oral de pédi : ${oralReady()}/${SUJETS.length} sujets racontés`,
        detail: 'Les 25 sujets en 8 familles • 5 mots par sujet',
        done: false,
        action: () => onOpenPedi({ mode: 'oral' }),
        icon: 'pedi',
      });
    else if (expUE)
      steps.push({
        label: `Express ${expUE.code} : ${Math.min(exp, EXP_DAILY)}/${EXP_DAILY} réponses`,
        detail: `L’essentiel en images • ${expKnown(expUE)}/${EXPRESS[expUE.id].length} idées sues • 3 min la partie`,
        done: exp >= EXP_DAILY,
        action: () => onSelectUE(expUE.id, 'sheets'),
        icon: 'mus',
      });
    const mus = pediStore.musToday(MUSCLES);
    steps.push({
      label: `Muscles : ${Math.min(mus, MUS_DAILY)}/${MUS_DAILY} élastiques posés`,
      detail: 'Origine, terminaison, action, nerf • 3 min la partie',
      done: mus >= MUS_DAILY,
      action: () => onOpenPedi({ mode: 'muscles', start: 'muscles-play' }),
      icon: 'mus',
    });
    const os = pediStore.musToday(OS);
    steps.push({
      label: `Os : ${Math.min(os, OS_DAILY)}/${OS_DAILY} repères palpés`,
      detail: 'Où il est, le geste, ce qui s’y accroche • 3 min la partie',
      done: os >= OS_DAILY,
      action: () => onOpenPedi({ mode: 'os', start: 'os-play' }),
      icon: 'anat',
    });
    // Rituel fixe : pédi tous les jours de la semaine, Agathe + Zabra + anat palpa le week-end
    const plog = pediStore.todayLog();
    if (oral) {
      // jusqu'à l'oral, la méthode courte remplace le par cœur
    } else if (!isWeekend()) {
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
      const tdone = testsStore.todayCount();
      steps.push({
        label: `Tests cliniques : ${TESTS_DAILY} tests (${Math.min(tdone, TESTS_DAILY)}/${TESTS_DAILY})`,
        detail: 'Explique le test : position, manœuvre, angle, positif si…',
        done: tdone >= TESTS_DAILY,
        action: () => onOpenPedi({ mode: 'tests', start: 'tests-quiz' }),
        icon: 'tests',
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
  }, [week, ues, progress, pedi, tst, onOpenSheet, onOpenAnnales, onStartQuickAction, onOpenPedi, onOpenUEM13]);

  const goalPct =
    (Math.min(1, stats.today.questions / DAILY_GOAL.questions) +
      Math.min(1, stats.today.flashcards / DAILY_GOAL.flashcards) +
      Math.min(1, stats.today.sheets / DAILY_GOAL.sheets)) /
    3;

  const dPrefms1 = daysUntil('2027-01-04');
  const dPrefms2 = daysUntil('2027-01-05');
  const dRangueil = daysUntil('2027-01-07');
  const annalesTotal = ues.reduce((a, u) => a + u.questions.filter((q) => q.isAnnale).length, 0);

  const missionLeft = mission.filter((m) => !m.done);
  const missionIcon = (m: (typeof mission)[number]) =>
    m.done ? <Check size={22} strokeWidth={3} /> : m.icon === 'mus' ? <Zap size={22} /> : m.icon === 'pedi' ? <Footprints size={22} /> : m.icon === 'anat' ? <Hand size={22} /> : m.icon === 'tests' ? <Stethoscope size={22} /> : m.icon === 'sheet' ? <BookOpen size={22} /> : m.icon === 'annale' ? <Target size={22} /> : <Layers size={22} />;
  const missionBg = (m: (typeof mission)[number]) =>
    m.done ? 'var(--good)' : m.icon === 'mus' ? 'var(--p8)' : m.icon === 'pedi' ? 'var(--primary)' : m.icon === 'anat' ? 'var(--p5)' : m.icon === 'tests' ? 'var(--p2)' : m.icon === 'sheet' ? 'var(--p1)' : m.icon === 'annale' ? 'var(--p4)' : 'var(--p3)';
  const [hi, sub] = greeting();
  const next = prochainJour();

  return (
    <div className="home max-w-2xl mx-auto pb-8 stagger">
      <div className="hello">
        <p className="kicker">LSS 2A S3 · IFPP Toulouse</p>
        <h1>
          {hi} <span>{sub}</span>
        </h1>
      </div>

      {/* Carte du jour */}
      <div className="today-card">
        <div className="today-top">
          <GoalRing value={Math.round(goalPct * 100)} max={100} label={<>{Math.round(goalPct * 100)}<small>%</small></>} />
          <div className="today-txt">
            <span className="today-k">Objectif du jour</span>
            <strong>{missionLeft.length ? `${mission.length - missionLeft.length}/${mission.length} missions faites` : 'Mission accomplie !'}</strong>
            <span>
              {stats.today.questions}/{DAILY_GOAL.questions} QCM · {stats.today.flashcards}/{DAILY_GOAL.flashcards} cartes
            </span>
          </div>
        </div>
        <button
          type="button"
          className="cbtn white"
          onClick={() => {
            sfx.select();
            (missionLeft[0] ?? mission[0]).action();
          }}
        >
          <Play size={18} fill="currentColor" /> {missionLeft.length ? 'Continuer ma mission' : 'Encore un peu ?'}
        </button>
      </div>

      {/* Comptes à rebours */}
      <div className="stat-row">
        {(
          [
            [dPrefms1, '3 oraux', '4 jan.', 'var(--primary)'],
            [dPrefms2, 'OP + écrit 1-3', '5 jan.', 'var(--p1)'],
            [dRangueil, '9 UE Rangueil', '7 jan.', 'var(--p3)'],
          ] as const
        ).map(([d, label, date, color]) => (
          <div key={date} className="stat-tile">
            <span style={{ color, fontSize: 11.5, letterSpacing: '.05em', textTransform: 'uppercase' }}>{date}</span>
            <b>J-{d}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* Prochain jour d'examen */}
      {next && (
        <div className="more">
          <button type="button" className="more-row" onClick={onOpenPlanning}>
            <span className="more-ic" style={{ background: 'var(--primary)' }}>
              <CalendarClock size={22} />
            </span>
            <span>
              <strong>
                {next.jour.label} · {heure(next.restantes[0].start)}
              </strong>
              <small>
                {next.restantes[0].title} · {next.restantes[0].place ?? next.jour.place} ({next.jour.site})
              </small>
            </span>
            <ChevronRight size={20} className="ic" />
          </button>
        </div>
      )}

      {/* Mission du jour */}
      <div className="more">
        <div className="sec-head" style={{ margin: '6px 2px 2px' }}>
          <h2>Ta mission du jour</h2>
          <span className="sec-legend">
            <Flame size={14} color="#F2662B" /> {progress.streakDays} j
          </span>
        </div>
        <p className="memo-line" style={{ margin: '0 2px 4px' }}>
          {week.weekLabel} · {week.dates}
        </p>
        {mission.map((m, i) => (
          <button
            key={i}
            type="button"
            className="more-row"
            style={m.done ? { opacity: 0.65 } : undefined}
            onClick={() => {
              sfx.select();
              m.action();
            }}
          >
            <span className="more-ic" style={{ background: missionBg(m) }}>
              {missionIcon(m)}
            </span>
            <span>
              <strong style={m.done ? { textDecoration: 'line-through' } : undefined}>{m.label}</strong>
              <small className="truncate">{m.detail}</small>
            </span>
            <ChevronRight size={20} className="ic" />
          </button>
        ))}
      </div>

      {/* Démarrer */}
      <div className="more">
        <h2>Démarrer une session</h2>
        <button type="button" className="more-row" onClick={() => onStartQuickAction('next-sheet')}>
          <span className="more-ic c1">
            <BookOpen size={22} />
          </span>
          <span>
            <strong>Apprendre une fiche</strong>
            <small>
              {stats.doneSheets}/{stats.totalSheets} fiches validées
            </small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
        <button type="button" className="more-row" onClick={() => onStartQuickAction('due-flashcards')}>
          <span className="more-ic c3">
            <Layers size={22} />
          </span>
          <span>
            <strong>Flashcards</strong>
            <small>Répétition espacée</small>
          </span>
          {stats.dueCards > 0 ? <span className="badge-n">{stats.dueCards}</span> : <ChevronRight size={20} className="ic" />}
        </button>
        <button type="button" className="more-row" onClick={() => onStartQuickAction('mistakes-quiz')}>
          <span className="more-ic c2">
            <CheckCircle2 size={22} />
          </span>
          <span>
            <strong>{stats.mistakeQuestions > 0 ? 'Corriger mes erreurs' : 'Lancer des QCM'}</strong>
            <small>
              {stats.masteredQuestions}/{stats.totalQuestions} QCM réussis · {annalesTotal} d'annales
            </small>
          </span>
          {stats.mistakeQuestions > 0 ? <span className="badge-n">{stats.mistakeQuestions}</span> : <ChevronRight size={20} className="ic" />}
        </button>
        <button type="button" className="more-row" onClick={() => onStartQuickAction('oral')}>
          <span className="more-ic c6">
            <Mic size={22} />
          </span>
          <span>
            <strong>Oral blanc pédi</strong>
            <small>Sujet tiré au sort, plan, chrono</small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
      </div>

      {/* Matières */}
      <div>
        <div className="sec-head">
          <h2>Tes 11 matières</h2>
          <span className="sec-legend">{stats.globalPct} % maîtrisé</span>
        </div>
        <div className="chip-tabs">
          {(
            [
              ['all', 'Toutes'],
              ['PREFMS', 'PREFMS'],
              ['Rangueil', 'Rangueil'],
              ['termine', 'Cours tous donnés'],
            ] as const
          ).map(([key, label]) => (
            <button key={key} type="button" className={`chip-tab ${filter === key ? 'on' : ''}`} onClick={() => (sfx.tap(), setFilter(key))}>
              {label}
            </button>
          ))}
        </div>

        <div className="fiche-list">
          {filteredUEs.map((ue) => {
            const color = UE_HEX[ue.color] ?? 'var(--p5)';
            const st = STATUS_LABELS[ue.status];
            const doneSheets = ue.sheets.filter((s) => progress.completedSheets[`${ue.id}:${s.id}`]).length;
            const doneQ = ue.questions.filter((q) => progress.questions[`${ue.id}:${q.id}`]?.lastCorrect).length;
            const pct =
              ue.sheets.length + ue.questions.length === 0 ? 0 : Math.round(((doneSheets + doneQ) / (ue.sheets.length + ue.questions.length)) * 100);
            const annalesCount = ue.questions.filter((q) => q.isAnnale).length;
            return (
              <div key={ue.id} className="ue-card" style={{ ['--pc' as string]: color }}>
                <button type="button" className="ue-head" onClick={() => (sfx.select(), onSelectUE(ue.id, 'sheets'))}>
                  <span className="ue-code">{ue.code.replace(/^UE[CMP]*\s*/i, '') || ue.code}</span>
                  <span className="ue-main">
                    <small>
                      {ue.code} · {ue.examDate.slice(8, 10)} jan. · {ue.examLocation}
                    </small>
                    <strong>{ue.title}</strong>
                  </span>
                  <span className="ue-pct">{pct}%</span>
                </button>
                <div className="ue-bar">
                  <span style={{ width: `${pct}%` }} />
                </div>
                <div className="ue-meta">
                  <span className="pill">{st.label}</span>
                  {annalesCount > 0 && <span className="pill">{annalesCount} annales</span>}
                  {ue.id === 'uecp-27' && (
                    <span className="pill" style={{ background: 'var(--warn-soft)', color: 'var(--warn-dark)' }}>
                      <AlertTriangle size={12} /> Cours partiels
                    </span>
                  )}
                  <span className="memo-line">{ue.examFormat}</span>
                </div>
                <div className="ue-actions">
                  <button type="button" className="cbtn light" onClick={() => onSelectUE(ue.id, 'sheets')}>
                    <BookOpen size={15} /> {doneSheets}/{ue.sheets.length}
                  </button>
                  <button type="button" className="cbtn light" onClick={() => onSelectUE(ue.id, 'quiz')}>
                    <CheckCircle2 size={15} /> {doneQ}/{ue.questions.length}
                  </button>
                  <button type="button" className="cbtn light" onClick={() => onSelectUE(ue.id, 'flashcards')}>
                    <Layers size={15} /> {ue.flashcards.length}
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
