import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Footprints,
  Info,
  Layers,
  Lightbulb,
  Search,
  Sparkles,
  Stethoscope,
  ClipboardCheck,
} from 'lucide-react';
import { pediFichesForSheet } from '../data/pedi/links';
import pediIndex from '../data/pedi/index.json';
import { StudySheet, UEData, UserProgress } from '../types/revision';
import { UE_COLORS } from '../utils/colors';

interface StudySheetsViewProps {
  ues: UEData[];
  selectedUEId: string;
  onChangeUE: (ueId: string) => void;
  progress: UserProgress;
  onToggleSheetDone: (ueId: string, sheetId: string) => void;
  onGoToQuiz: (ueId: string) => void;
  onGoToFlashcards: (ueId: string) => void;
  initialSheetId?: string | null;
  onOpenPediFiche?: (ficheId: string) => void;
}

const CALLOUT_STYLES = {
  key: {
    wrap: 'bg-teal-500/10 border-teal-500/30 text-teal-100',
    icon: Sparkles,
    iconColor: 'text-teal-400',
    label: 'À retenir absolument',
  },
  trap: {
    wrap: 'bg-rose-500/10 border-rose-500/30 text-rose-100',
    icon: AlertCircle,
    iconColor: 'text-rose-400',
    label: "Piège d'annale / QCM",
  },
  mnemonic: {
    wrap: 'bg-amber-500/10 border-amber-500/30 text-amber-100',
    icon: Lightbulb,
    iconColor: 'text-amber-400',
    label: 'Moyen mnémotechnique',
  },
  clinical: {
    wrap: 'bg-sky-500/10 border-sky-500/30 text-sky-100',
    icon: Stethoscope,
    iconColor: 'text-sky-400',
    label: 'Réflexe clinique',
  },
} as const;

export const StudySheetsView: React.FC<StudySheetsViewProps> = ({
  ues,
  selectedUEId,
  onChangeUE,
  progress,
  onToggleSheetDone,
  onGoToQuiz,
  onGoToFlashcards,
  initialSheetId,
  onOpenPediFiche,
}) => {
  const currentUE = ues.find((u) => u.id === selectedUEId) ?? ues[0];
  const [activeSheetId, setActiveSheetId] = useState<string | null>(initialSheetId ?? null);
  const [search, setSearch] = useState('');

  const filteredSheets = useMemo(() => {
    if (!currentUE) return [];
    const q = search.trim().toLowerCase();
    if (!q) return currentUE.sheets;
    return currentUE.sheets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        (s.teacher?.toLowerCase().includes(q) ?? false) ||
        s.sections.some(
          (sec) =>
            sec.heading.toLowerCase().includes(q) ||
            sec.bullets.some((b) => b.toLowerCase().includes(q))
        )
    );
  }, [currentUE, search]);

  const activeSheet: StudySheet | undefined = currentUE?.sheets.find(
    (s) => s.id === activeSheetId
  );

  if (!currentUE) return null;
  const color = UE_COLORS[currentUE.color] ?? UE_COLORS.teal;

  // Reading a specific sheet
  if (activeSheet) {
    const isDone = !!progress.completedSheets[`${currentUE.id}:${activeSheet.id}`];
    const currentIdx = currentUE.sheets.findIndex((s) => s.id === activeSheet.id);
    const nextSheet = currentUE.sheets[currentIdx + 1];

    return (
      <div className="max-w-4xl mx-auto pb-10 space-y-6">
        {/* Sticky top bar */}
        <div className="sticky top-0 z-20 -mx-4 px-4 py-3 bg-slate-950/90 backdrop-blur border-b border-slate-800/80 flex items-center justify-between gap-3">
          <button
            onClick={() => setActiveSheetId(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{currentUE.code}</span>
          </button>

          <button
            onClick={() => onToggleSheetDone(currentUE.id, activeSheet.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              isDone
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
            {isDone ? 'Fiche apprise' : 'Marquer comme apprise'}
          </button>
        </div>

        {/* Sheet Header */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${color.badge}`}>
              {currentUE.code}
            </span>
            {activeSheet.priority === 'high' && (
              <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                Prioritaire examen
              </span>
            )}
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />~{activeSheet.durationMin} min
            </span>
            {activeSheet.teacher && (
              <span className="text-xs text-slate-400">• {activeSheet.teacher}</span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-ink leading-snug">
            {activeSheet.title}
          </h1>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">{activeSheet.summary}</p>
          {onOpenPediFiche && pediFichesForSheet(currentUE.id, activeSheet.id).length > 0 && (
            <div className="mt-4 rounded-2xl border-2 border-dashed border-teal-500/40 bg-teal-500/[0.06] p-3 space-y-2">
              <div className="text-xs font-black text-teal-400 flex items-center gap-1.5">
                <Footprints className="w-4 h-4" /> Aussi à l'oral de pédi (4 jan.) : deux examens d'un coup
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pediFichesForSheet(currentUE.id, activeSheet.id).map((id) => {
                  const f = pediIndex.fiches.find((x) => x.id === id);
                  return f ? (
                    <button
                      key={id}
                      onClick={() => onOpenPediFiche(id)}
                      className="press px-3 py-1.5 rounded-full text-xs font-extrabold bg-slate-900 border-2 border-teal-500/40 text-ink hover:border-teal-500 cursor-pointer"
                    >
                      Fiche {f.n} · {f.title} →
                    </button>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sections */}
        <div className="space-y-5">
          {activeSheet.sections.map((section, idx) => {
            const calloutStyle = section.callout ? CALLOUT_STYLES[section.callout.type] : null;
            const CalloutIcon = calloutStyle?.icon;

            return (
              <section
                key={idx}
                className="rounded-2xl bg-slate-900/80 border border-slate-800/90 p-5 space-y-4"
              >
                <h2 className="text-base sm:text-lg font-bold text-ink flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-lg ${color.bgSoft} ${color.text} text-xs font-bold flex items-center justify-center shrink-0`}
                  >
                    {idx + 1}
                  </span>
                  <span>{section.heading}</span>
                </h2>

                {section.bullets.length > 0 && (
                  <ul className="space-y-2.5">
                    {section.bullets.map((bullet, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2.5 text-sm sm:text-[15px] text-slate-200 leading-relaxed"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${color.bar} mt-2 shrink-0`} />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {section.table && (
                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-950/80 text-slate-300 border-b border-slate-800">
                        <tr>
                          {section.table.headers.map((h, hIdx) => (
                            <th key={hIdx} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-800/30">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3.5 py-2.5 text-slate-200 align-top">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {section.callout && calloutStyle && CalloutIcon && (
                  <div className={`rounded-xl border p-4 ${calloutStyle.wrap}`}>
                    <div className="flex items-center gap-2 font-semibold text-sm mb-1">
                      <CalloutIcon className={`w-4 h-4 ${calloutStyle.iconColor}`} />
                      <span>{section.callout.title || calloutStyle.label}</span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed opacity-90">
                      {section.callout.text}
                    </p>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Key Takeaways */}
        {activeSheet.keyTakeaways.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-br from-teal-950/50 to-slate-900 border border-teal-500/30 p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-teal-300 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              L'essentiel à retenir pour le partiel
            </h3>
            <ul className="space-y-2">
              {activeSheet.keyTakeaways.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-teal-50">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onGoToQuiz(currentUE.id)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-ink cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4 text-teal-400" />
              QCM {currentUE.code}
            </button>
            <button
              onClick={() => onGoToFlashcards(currentUE.id)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-ink cursor-pointer"
            >
              <Layers className="w-4 h-4 text-violet-400" />
              Flashcards
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!isDone && (
              <button
                onClick={() => onToggleSheetDone(currentUE.id, activeSheet.id)}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold cursor-pointer"
              >
                Valider cette fiche
              </button>
            )}
            {nextSheet && (
              <button
                onClick={() => {
                  setActiveSheetId(nextSheet.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold cursor-pointer"
              >
                Fiche suivante →
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // UE selector + Sheets list
  const doneCount = currentUE.sheets.filter(
    (s) => progress.completedSheets[`${currentUE.id}:${s.id}`]
  ).length;

  return (
    <div className="space-y-5 pb-8">
      {/* Horizontal UE pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {ues.map((ue) => {
          const active = ue.id === currentUE.id;
          return (
            <button
              key={ue.id}
              onClick={() => {
                onChangeUE(ue.id);
                setActiveSheetId(null);
              }}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                active
                  ? 'bg-teal-500 text-slate-950 border-teal-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              {ue.code} • {ue.shortTitle}
            </button>
          );
        })}
      </div>

      {/* UE Header */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${color.badge}`}>
                {currentUE.code}
              </span>
              <span className="text-xs text-slate-400">
                Examen : {currentUE.examDate.slice(8, 10)} jan. 2027 ({currentUE.examLocation})
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink mt-2">{currentUE.title}</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {doneCount}/{currentUE.sheets.length} fiches apprises • {currentUE.questions.length}{' '}
              QCM • {currentUE.flashcards.length} flashcards
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onGoToQuiz(currentUE.id)}
              className="px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-300 text-xs font-semibold cursor-pointer"
            >
              Faire les QCM
            </button>
            <button
              onClick={() => onGoToFlashcards(currentUE.id)}
              className="px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-xs font-semibold cursor-pointer"
            >
              Flashcards
            </button>
          </div>
        </div>

        {currentUE.coverageNote && (
          <div className="mt-4 flex items-start gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{currentUE.coverageNote}</span>
          </div>
        )}
      </div>

      {/* Search within UE */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Rechercher une notion dans ${currentUE.code}...`}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-ink placeholder-slate-500 focus:outline-none focus:border-teal-500"
        />
      </div>

      {/* Sheet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredSheets.map((sheet, index) => {
          const isDone = !!progress.completedSheets[`${currentUE.id}:${sheet.id}`];
          return (
            <button
              key={sheet.id}
              onClick={() => {
                setActiveSheetId(sheet.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between ${
                isDone
                  ? 'bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-400/60'
                  : 'bg-slate-900/90 border-slate-800 hover:border-teal-500/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">
                      #{String(index + 1).padStart(2, '0')}
                    </span>
                    {sheet.priority === 'high' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-500/15 text-rose-300 border border-rose-500/25">
                        Prioritaire
                      </span>
                    )}
                  </div>
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </div>

                <h3 className="text-base font-bold text-ink mt-2 leading-snug">{sheet.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">{sheet.summary}</p>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-3 pt-2.5 border-t border-slate-800/70">
                <span>{sheet.teacher || currentUE.shortTitle}</span>
                <span>
                  {sheet.sections.length} parties • ~{sheet.durationMin} min
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
