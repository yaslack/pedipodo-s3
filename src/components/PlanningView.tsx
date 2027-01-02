import React from 'react';
import { AlertTriangle, Calendar, CheckCircle2, ExternalLink } from 'lucide-react';
import { ExamWeek } from './ExamWeek';
import { MOODLE_QUIZ_REMINDERS, REVISION_PLAN } from '../utils/planner';

export const PlanningView: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-semibold mb-2">
          <Calendar className="w-3.5 h-3.5" />
          Plan « Je pars de zéro » • 3 déc. 2026 → 7 jan. 2027
        </div>
        <h1 className="text-2xl font-bold text-ink">Feuille de route des révisions</h1>
        <p className="text-sm text-slate-400 mt-1">
          Calibrée sur l'avancement réel de tes cours (Sem. 50) et tes 3 dates d'examens (4, 5 et 7
          janvier 2027).
        </p>
      </div>

      <ExamWeek />

      {/* Rythme fixe */}
      <div className="rounded-3xl hero-grad text-white p-5 space-y-3">
        <div className="text-xs font-black tracking-widest opacity-90">TON RYTHME FIXE</div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/15 p-3.5">
            <div className="font-black">Lundi → vendredi (jours de fac)</div>
            <div className="text-sm opacity-95 mt-1">Pédi par cœur (onglet Pédi) : les parties à réviser d'abord, puis 4 nouvelles parties (Découvre → Complète → Initiales → Récite). + le programme de la semaine ci-dessous.</div>
          </div>
          <div className="rounded-2xl bg-white/15 p-3.5">
            <div className="font-black">Samedi & dimanche</div>
            <div className="text-sm opacity-95 mt-1">Agathe (Dr Glintzbeck) & Zabra (Dr Zabraniecki) pour l'écrit UEM 1-3 du 5 jan. + 10 repères d'anatomie palpatoire.</div>
          </div>
        </div>
      </div>

      {/* Weekly Roadmap */}
      <div className="space-y-4">
        {REVISION_PLAN.map((week, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                  {week.weekLabel} • {week.dates}
                </span>
                <h2 className="text-lg font-bold text-ink mt-0.5">{week.phase}</h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {week.priorityUEs.map((ue) => (
                  <span
                    key={ue}
                    className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700"
                  >
                    {ue}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300">{week.goal}</p>

            <ul className="space-y-2 pt-1">
              {week.actions.map((act, aIdx) => (
                <li
                  key={aIdx}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Reminders: Moodle Interactive Quizzes + UECP 27 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-indigo-950/30 border border-indigo-500/30 p-5 space-y-3">
          <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-2">
            <ExternalLink className="w-4 h-4" />
            4 Annales 2025-2026 en Quiz Moodle
          </h3>
          <p className="text-xs text-slate-300">
            Ces 4 annales ne sont pas en PDF sur Moodle : pense à les faire directement en ligne
            (tentatives illimitées) dans <em>Annales 2025-2026</em>.
          </p>
          <ul className="space-y-1.5 text-xs text-slate-200">
            {MOODLE_QUIZ_REMINDERS.map((q) => (
              <li key={q.code} className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">
                  {q.code}
                </span>
                <span>{q.title}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-amber-950/30 border border-amber-500/30 p-5 space-y-3">
          <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Point de vigilance : UECP 27 (Dermato)
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Seul le cours du Dr Delpuech est actuellement en ligne (section ARCHIVES masquée). Surveille
            Moodle après le 9 déc. pour les cours du Pr Mazereeuw (ongles, syndrome main-pied /
            toxicités anticancéreuses, érysipèle, eczéma de contact, gale). Les annales 2024-2025 &
            2025-2026 sont déjà dans l'app !
          </p>
        </div>
      </div>
    </div>
  );
};
