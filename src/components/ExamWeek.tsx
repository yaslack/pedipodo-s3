import React from 'react';
import { Backpack, IdCard, MapPin } from 'lucide-react';
import { A_APPORTER, NUM_ETUDIANT, SEMAINE_EXAMENS, estPasse, heure } from '../data/examens';
import { daysUntil } from '../utils/planner';

export const ExamWeek: React.FC = () => {
  return (
    <section className="space-y-4" aria-label="Semaine d’examens">
      <h2 className="text-lg font-bold text-ink">Ta semaine d’examens</h2>

      <div className="flex items-center gap-3 rounded-2xl bg-slate-900 border border-slate-800 p-4">
        <IdCard className="w-5 h-5 text-teal-400 shrink-0" />
        <span className="text-sm font-bold text-ink">N° étudiant</span>
        <strong className="ml-auto text-lg text-ink tabular-nums select-all">{NUM_ETUDIANT}</strong>
      </div>

      {SEMAINE_EXAMENS.map((j) => {
        const fini = j.epreuves.every((e) => estPasse(j.date, e.end));
        const d = daysUntil(j.date);
        return (
          <div key={j.date} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">{j.label}</h3>
                <p className="text-sm text-slate-300 flex items-start gap-1.5 mt-0.5">
                  <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <span>
                    {j.site}
                    {j.place && ` • ${j.place}`}
                  </span>
                </p>
                {j.arrive && <p className="text-sm font-bold text-teal-400 mt-1">Sois là à {heure(j.arrive)}</p>}
              </div>
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-slate-800 text-slate-200 border border-slate-700 whitespace-nowrap">
                {fini ? 'Terminé' : d === 0 ? 'Aujourd’hui' : d === 1 ? 'Demain' : `J-${d}`}
              </span>
            </div>
            <ul className="divide-y divide-slate-800">
              {j.epreuves.map((e) => (
                <li
                  key={e.code + e.title}
                  className="flex gap-3 py-2.5"
                  style={estPasse(j.date, e.end) ? { opacity: 0.5 } : undefined}
                >
                  <span className="w-24 shrink-0 text-sm font-bold text-teal-400 tabular-nums">
                    {heure(e.start)}–{heure(e.end)}
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-sm text-ink">
                      {e.code} · {e.title}
                    </strong>
                    {(e.place || e.passage) && (
                      <span className="block text-xs text-slate-300">
                        {[e.place, e.passage && `passage : ${e.passage}`].filter(Boolean).join(' • ')}
                      </span>
                    )}
                    {e.note && <span className="block text-xs text-amber-300 mt-0.5">{e.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
        <h3 className="text-sm font-bold text-ink flex items-center gap-2">
          <Backpack className="w-4 h-4 text-teal-400" /> À apporter le 7 janvier
        </h3>
        <ul className="list-disc pl-5 mt-2 space-y-1 text-sm text-slate-300">
          {A_APPORTER.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
    </section>
  );
};
