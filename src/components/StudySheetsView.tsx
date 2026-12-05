import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Footprints,
  Info,
  Layers,
  Lightbulb,
  Search,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { pediFichesForSheet } from '../data/pedi/links';
import pediIndex from '../data/pedi/index.json';
import { StudySheet, UEData, UserProgress } from '../types/revision';
import { ueHex, ueShortCode } from '../utils/colors';
import { pc } from '../utils/pediText';
import { UEFicheView } from './UEFicheView';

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

const CALLOUTS = {
  key: { icon: Sparkles, label: 'À retenir absolument' },
  trap: { icon: AlertCircle, label: "Piège d'annale / QCM" },
  mnemonic: { icon: Lightbulb, label: 'Moyen mnémotechnique' },
  clinical: { icon: Stethoscope, label: 'Réflexe clinique' },
} as const;

const top = () => window.scrollTo({ top: 0, behavior: 'smooth' });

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
        s.sections.some((sec) => sec.heading.toLowerCase().includes(q) || sec.bullets.some((b) => b.toLowerCase().includes(q)))
    );
  }, [currentUE, search]);

  /** Regroupe par enseignant (ordre d'apparition) quand la matière en a plusieurs. */
  const groups = useMemo(() => {
    const m = new Map<string, StudySheet[]>();
    for (const s of filteredSheets) {
      const k = s.teacher || '';
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return [...m.entries()];
  }, [filteredSheets]);

  if (!currentUE) return null;
  if (currentUE.sheets.some((s) => s.md))
    return (
      <UEFicheView
        ues={ues}
        ue={currentUE}
        onChangeUE={(id) => {
          onChangeUE(id);
          setActiveSheetId(null);
          top();
        }}
        progress={progress}
        onToggleSheetDone={onToggleSheetDone}
        onGoToQuiz={onGoToQuiz}
        onGoToFlashcards={onGoToFlashcards}
        initialSheetId={initialSheetId}
      />
    );
  const hex = ueHex(currentUE.color);
  const isDoneId = (id: string) => !!progress.completedSheets[`${currentUE.id}:${id}`];
  const activeSheet = currentUE.sheets.find((s) => s.id === activeSheetId);

  // ------------------------------------------------------------ page d'une fiche
  if (activeSheet) {
    const isDone = isDoneId(activeSheet.id);
    const idx = currentUE.sheets.findIndex((s) => s.id === activeSheet.id);
    const prev = currentUE.sheets[idx - 1];
    const next = currentUE.sheets[idx + 1];
    const go = (s?: StudySheet) => {
      if (!s) return;
      setActiveSheetId(s.id);
      top();
    };
    const pediLinks = onOpenPediFiche ? pediFichesForSheet(currentUE.id, activeSheet.id) : [];

    return (
      <div className="rp-page" style={{ ['--pc' as string]: hex }}>
        <div className="fp-nav">
          <button className="back-link" onClick={() => setActiveSheetId(null)}>
            <ArrowLeft size={18} /> {currentUE.code}
          </button>
          <div className="fp-nav-arrows">
            <button className="icon-btn" disabled={!prev} onClick={() => go(prev)} aria-label="Fiche précédente">
              <ChevronLeft size={20} />
            </button>
            <button className="icon-btn" disabled={!next} onClick={() => go(next)} aria-label="Fiche suivante">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        <div className="fp-hero">
          <div className="fp-head">
            <div className="fp-pills">
              <span className="pill ue">{currentUE.code}</span>
              <span className="pill">
                Fiche {idx + 1}/{currentUE.sheets.length}
              </span>
              {activeSheet.priority === 'high' && <span className="pill hot">Prioritaire examen</span>}
              {isDone && (
                <span className="pill good">
                  <Check size={12} strokeWidth={3} /> Apprise
                </span>
              )}
            </div>
            <h1>{activeSheet.title}</h1>
            <p className="fp-sub">
              <Clock size={15} /> ~{activeSheet.durationMin} min
              {activeSheet.teacher && <> · {activeSheet.teacher}</>}
            </p>
            <p className="sh-summary">{activeSheet.summary}</p>
            {pediLinks.length > 0 && (
              <div className="pedi-link">
                <b>
                  <Footprints size={16} /> Aussi à l'oral de pédi (4 jan.)
                </b>
                <div>
                  {pediLinks.map((id) => {
                    const f = pediIndex.fiches.find((x) => x.id === id);
                    return f ? (
                      <button key={id} onClick={() => onOpenPediFiche?.(id)}>
                        Fiche {f.n} · {f.title} →
                      </button>
                    ) : null;
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {activeSheet.sections.map((section, i) => {
          const co = section.callout ? CALLOUTS[section.callout.type] : null;
          const Ic = co?.icon;
          return (
            <section key={i} className="sh-sec" style={{ ['--pc' as string]: pc(i) }}>
              <h2>
                <i>{i + 1}</i>
                <span>{section.heading}</span>
              </h2>
              {section.bullets.length > 0 && (
                <ul className="sh-bullets">
                  {section.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              )}
              {section.table && (
                <div className="sh-table">
                  <table>
                    <thead>
                      <tr>
                        {section.table.headers.map((h, j) => (
                          <th key={j}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row, r) => (
                        <tr key={r}>
                          {row.map((cell, c) => (
                            <td key={c}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {section.callout && co && Ic && (
                <div className={`callout ${section.callout.type}`}>
                  <b>
                    <Ic size={16} /> {section.callout.title || co.label}
                  </b>
                  <p>{section.callout.text}</p>
                </div>
              )}
            </section>
          );
        })}

        {activeSheet.keyTakeaways.length > 0 && (
          <div className="takeaways">
            <h3>
              <Sparkles size={16} /> L'essentiel pour le partiel
            </h3>
            <ul>
              {activeSheet.keyTakeaways.map((t, i) => (
                <li key={i}>
                  <CircleCheck size={18} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="sh-bottom">
          <button
            className={`cbtn full ${isDone ? 'light' : 'good'}`}
            onClick={() => {
              onToggleSheetDone(currentUE.id, activeSheet.id);
              if (!isDone && next) go(next);
            }}
          >
            {isDone ? (
              <>
                <Check size={20} strokeWidth={3} /> Fiche apprise <small>(annuler)</small>
              </>
            ) : (
              <>
                <Check size={20} strokeWidth={3} /> Je la connais{next ? ' · suivante' : ''}
              </>
            )}
          </button>
          <button className="cbtn light" onClick={() => onGoToQuiz(currentUE.id)}>
            <ClipboardCheck size={18} /> QCM
          </button>
          <button className="cbtn light" onClick={() => onGoToFlashcards(currentUE.id)}>
            <Layers size={18} /> Cartes
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------ liste
  const doneCount = currentUE.sheets.filter((s) => isDoneId(s.id)).length;
  const pct = currentUE.sheets.length ? Math.round((doneCount / currentUE.sheets.length) * 100) : 0;
  const grouped = !search.trim() && groups.length > 1;

  return (
    <div className="rp-page">
      <h1 className="page-title">Fiches</h1>
      <p className="rp-sub">
        <b>{ues.reduce((n, u) => n + u.sheets.length, 0)}</b> fiches de cours, rangées par matière.
      </p>

      <div className="chip-tabs">
        {ues.map((ue) => (
          <button
            key={ue.id}
            className={`chip-tab ${ue.id === currentUE.id ? 'on' : ''}`}
            onClick={() => {
              onChangeUE(ue.id);
              setActiveSheetId(null);
            }}
          >
            {ue.code}
          </button>
        ))}
      </div>

      <div className="ue-hero" style={{ ['--pc' as string]: hex }}>
        <div className="ue-hero-top">
          <span className="ue-code">{ueShortCode(currentUE.code)}</span>
          <span className="ue-main">
            <small>
              Examen le {currentUE.examDate.slice(8, 10)}/{currentUE.examDate.slice(5, 7)} · {currentUE.examLocation}
            </small>
            <h2>{currentUE.title}</h2>
          </span>
          <span className="ue-pct">{pct}%</span>
        </div>
        <div className="ue-bar">
          <span style={{ width: `${pct}%` }} />
        </div>
        <div className="ue-meta">
          <span className="memo-line">
            {doneCount}/{currentUE.sheets.length} apprises · {currentUE.questions.length} QCM · {currentUE.flashcards.length} cartes
          </span>
        </div>
        {currentUE.coverageNote && (
          <div className="rp-note">
            <Info size={16} />
            <span>{currentUE.coverageNote}</span>
          </div>
        )}
        <div className="ue-hero-actions">
          <button className="cbtn light" onClick={() => onGoToQuiz(currentUE.id)}>
            <ClipboardCheck size={18} /> QCM
          </button>
          <button className="cbtn light" onClick={() => onGoToFlashcards(currentUE.id)}>
            <Layers size={18} /> Cartes
          </button>
        </div>
      </div>

      <div className="rp-search">
        <Search size={18} />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Chercher une notion dans ${currentUE.code}…`}
        />
      </div>

      {filteredSheets.length === 0 && <p className="rp-sub">Rien trouvé pour « {search} ».</p>}

      {groups.map(([teacher, sheets]) => (
        <div key={teacher} className="fiche-list" style={{ ['--pc' as string]: hex }}>
          {grouped && (
            <div className="grp-head">
              {teacher || 'Autres'}
              <span>
                {sheets.filter((s) => isDoneId(s.id)).length}/{sheets.length}
              </span>
            </div>
          )}
          {sheets.map((sheet) => {
            const done = isDoneId(sheet.id);
            const n = currentUE.sheets.indexOf(sheet) + 1;
            return (
              <button
                key={sheet.id}
                className={`fiche-row ${done ? 'done' : ''}`}
                onClick={() => {
                  setActiveSheetId(sheet.id);
                  top();
                }}
              >
                <span className="fr-num">{done ? <Check size={24} strokeWidth={3} /> : n}</span>
                <span className="fr-main">
                  <strong>{sheet.title}</strong>
                  <span className="fr-tags">
                    {sheet.priority === 'high' && <span className="pill hot">Prioritaire</span>}
                    <small>
                      {!grouped && sheet.teacher ? `${sheet.teacher} · ` : ''}
                      {sheet.sections.length} parties · ~{sheet.durationMin} min
                    </small>
                  </span>
                </span>
                <ChevronRight size={20} className="ic" />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
};
