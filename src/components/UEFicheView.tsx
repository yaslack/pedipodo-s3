// Fiche « une par matière » : sommaire + tous les cours résumés à la suite, en lecture continue.
import React, { useEffect, useState } from 'react';
import { ArrowUp, BookOpen, Check, ChevronRight, ClipboardCheck, Clock, Info, Layers, ListOrdered, Zap } from 'lucide-react';
import { UEData, UserProgress } from '../types/revision';
import { ueHex, ueShortCode } from '../utils/colors';
import { pc } from '../utils/pediText';
import { ExpressPage, ExpressPlay } from './Express';
import { FicheMd } from './FicheMd';

interface Props {
  ues: UEData[];
  ue: UEData;
  onChangeUE: (ueId: string) => void;
  progress: UserProgress;
  onToggleSheetDone: (ueId: string, sheetId: string) => void;
  onGoToQuiz: (ueId: string) => void;
  onGoToFlashcards: (ueId: string) => void;
  initialSheetId?: string | null;
}

const jump = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 70;
  window.scrollTo({ top: y, behavior: 'smooth' });
};

export const UEFicheView: React.FC<Props> = ({ ues, ue, onChangeUE, progress, onToggleSheetDone, onGoToQuiz, onGoToFlashcards, initialSheetId }) => {
  const hex = ueHex(ue.color);
  const isDone = (id: string) => !!progress.completedSheets[`${ue.id}:${id}`];
  const done = ue.sheets.filter((s) => isDone(s.id)).length;
  const pct = ue.sheets.length ? Math.round((done / ue.sheets.length) * 100) : 0;
  const total = ue.sheets.reduce((n, s) => n + s.durationMin, 0);
  const [showTop, setShowTop] = useState(false);
  const [full, setFull] = useState(!!initialSheetId);
  const [play, setPlay] = useState(0); // 0 = page, sinon numéro de la partie

  useEffect(() => {
    if (initialSheetId && ue.sheets.some((s) => s.id === initialSheetId)) {
      const t = setTimeout(() => jump(`ch-${initialSheetId}`), 250);
      return () => clearTimeout(t);
    }
  }, [initialSheetId, ue.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const on = () => setShowTop(window.scrollY > 900);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  if (play) return <ExpressPlay key={play} ue={ue} onExit={() => setPlay(0)} onMore={() => setPlay(play + 1)} />;

  return (
    <div className="rp-page">
      <h1 className="page-title">Fiches</h1>
      <p className="rp-sub">{full ? 'Chaque cours résumé pour comprendre, avec ce que le prof demande.' : 'Le plus important de la matière, en images et en mots simples.'}</p>

      <div className="chip-tabs">
        {ues.map((u) => (
          <button key={u.id} className={`chip-tab ${u.id === ue.id ? 'on' : ''}`} onClick={() => onChangeUE(u.id)}>
            {u.code}
          </button>
        ))}
      </div>

      <div className="seg x-seg">
        <button type="button" className={full ? '' : 'on'} aria-pressed={!full} onClick={() => setFull(false)}>
          <Zap size={20} /> Express
        </button>
        <button type="button" className={full ? 'on' : ''} aria-pressed={full} onClick={() => setFull(true)}>
          <BookOpen size={20} /> Cours complet
        </button>
      </div>

      {!full && <ExpressPage ue={ue} onPlay={() => setPlay(1)} onQuiz={() => onGoToQuiz(ue.id)} />}
      {full && (
        <>
          <div className="ue-hero" style={{ ['--pc' as string]: hex }}>
            <div className="ue-hero-top">
              <span className="ue-code">{ueShortCode(ue.code)}</span>
              <span className="ue-main">
                <small>
                  Examen le {ue.examDate.slice(8, 10)}/{ue.examDate.slice(5, 7)} · {ue.examLocation}
                </small>
                <h2>{ue.title}</h2>
              </span>
              <span className="ue-pct">{pct}%</span>
            </div>
            <div className="ue-bar">
              <span style={{ width: `${pct}%` }} />
            </div>
            <div className="ue-meta">
              <span className="memo-line">
                {done}/{ue.sheets.length} cours compris · ~{total} min de lecture
              </span>
            </div>
            <div className="ue-hero-actions">
              <button className="cbtn light" onClick={() => onGoToQuiz(ue.id)}>
                <ClipboardCheck size={18} /> QCM
              </button>
              <button className="cbtn light" onClick={() => onGoToFlashcards(ue.id)}>
                <Layers size={18} /> Cartes
              </button>
            </div>
          </div>

        {ue.ficheIntro && (
          <div className="fm-intro">
            <FicheMd src={ue.ficheIntro} />
          </div>
        )}

        <div className="fiche-list" id="fm-sommaire" style={{ ['--pc' as string]: hex }}>
          <div className="grp-head">
            <ListOrdered size={15} /> Sommaire
            <span>
              {done}/{ue.sheets.length}
            </span>
          </div>
          {ue.sheets.map((s, i) => (
            <button key={s.id} className={`fiche-row ${isDone(s.id) ? 'done' : ''}`} onClick={() => jump(`ch-${s.id}`)}>
              <span className="fr-num">{isDone(s.id) ? <Check size={24} strokeWidth={3} /> : i + 1}</span>
              <span className="fr-main">
                <strong>{s.title}</strong>
                <span className="fr-tags">
                  {s.priority === 'high' && <span className="pill hot">Tombe souvent</span>}
                  <small>
                    {s.teacher ? `${s.teacher} · ` : ''}~{s.durationMin} min
                  </small>
                </span>
              </span>
              <ChevronRight size={20} className="ic" />
            </button>
          ))}
        </div>

        {ue.sheets.map((s, i) => {
          const d = isDone(s.id);
          return (
            <article key={s.id} id={`ch-${s.id}`} className="fm-chapter" style={{ ['--pc' as string]: pc(i) }}>
              <header className="fm-head">
                <span className="fm-num">{i + 1}</span>
                <div>
                  <h2>{s.title}</h2>
                  <p>
                    <Clock size={13} /> ~{s.durationMin} min{s.teacher ? ` · ${s.teacher}` : ''}
                  </p>
                </div>
              </header>
              <FicheMd src={s.md ?? ''} />
              <div className="fm-foot">
                <button className={`cbtn ${d ? 'light' : 'good'}`} onClick={() => onToggleSheetDone(ue.id, s.id)}>
                  <Check size={18} strokeWidth={3} /> {d ? 'Compris (annuler)' : "J'ai compris ce cours"}
                </button>
                <button className="cbtn light" onClick={() => jump('fm-sommaire')}>
                  <ListOrdered size={17} /> Sommaire
                </button>
              </div>
            </article>
          );
        })}

        <div className="rp-note" style={{ marginTop: 6 }}>
          <Info size={16} />
          <span>Fiche rédigée à partir des cours {ue.code} et des annales. En cas de doute, le cours du prof fait foi.</span>
        </div>
        </>
      )}

      {showTop && (
        <button className="fm-top" aria-label="Revenir en haut" onClick={() => (full ? jump('fm-sommaire') : window.scrollTo({ top: 0, behavior: 'smooth' }))}>
          <ArrowUp size={20} />
        </button>
      )}
    </div>
  );
};
