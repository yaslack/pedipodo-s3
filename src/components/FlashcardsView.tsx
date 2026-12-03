import React, { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { Flashcard, UEData, UserProgress } from '../types/revision';
import { previewIntervalLabel } from '../utils/storage';
import { confetti, sfx } from '../utils/fx';
import { ueHex } from '../utils/colors';

interface FlashcardsViewProps {
  ues: UEData[];
  selectedUEId: string;
  onChangeUE: (ueId: string) => void;
  progress: UserProgress;
  onRateCard: (ueId: string, cardId: string, rating: 0 | 1 | 2 | 3) => void;
}

interface CardItem {
  ueId: string;
  ueCode: string;
  color: string;
  card: Flashcard;
}

const RATES = [
  { rating: 0 as const, label: 'À revoir', cls: 'bad' },
  { rating: 1 as const, label: 'Difficile', cls: 'warn' },
  { rating: 2 as const, label: 'Bien', cls: 'blue' },
  { rating: 3 as const, label: 'Facile', cls: 'good' },
];

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({ ues, selectedUEId, onChangeUE, progress, onRateCard }) => {
  const [scope, setScope] = useState<string>(selectedUEId || 'ALL');
  const [onlyDue, setOnlyDue] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [queue, setQueue] = useState<CardItem[]>([]);
  const [reviewedCount, setReviewedCount] = useState(0);

  const dueCount = (ue: UEData) => {
    const now = Date.now();
    return ue.flashcards.filter((c) => {
      const cp = progress.flashcards[`${ue.id}:${c.id}`];
      return !cp || cp.nextReview <= now;
    }).length;
  };

  const matchingCards = useMemo<CardItem[]>(() => {
    const now = Date.now();
    const targetUEs = scope === 'ALL' ? ues : ues.filter((u) => u.id === scope);
    const items: CardItem[] = [];
    for (const ue of targetUEs) {
      for (const card of ue.flashcards) {
        const cp = progress.flashcards[`${ue.id}:${card.id}`];
        const isDue = !cp || cp.nextReview <= now;
        if (!onlyDue || isDue) items.push({ ueId: ue.id, ueCode: ue.code, color: ueHex(ue.color), card });
      }
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ues, scope, onlyDue]);

  useEffect(() => {
    setQueue([...matchingCards].sort(() => Math.random() - 0.5));
    setFlipped(false);
    setReviewedCount(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, onlyDue, ues.length]);

  const current = queue[0];

  const handleRate = (rating: 0 | 1 | 2 | 3) => {
    if (!current) return;
    onRateCard(current.ueId, current.card.id, rating);
    setFlipped(false);
    setReviewedCount((c) => c + 1);
    if (rating === 0) sfx.wrong();
    else if (rating === 1) sfx.partial();
    else sfx.correct();
    if (rating !== 0 && queue.length === 1) {
      setTimeout(() => {
        sfx.complete();
        confetti();
      }, 250);
    }
    setQueue((prev) => {
      const [first, ...rest] = prev;
      if (rating === 0) {
        // revient quelques cartes plus loin dans la même séance
        const insertAt = Math.min(3, rest.length);
        return [...rest.slice(0, insertAt), first, ...rest.slice(insertAt)];
      }
      return rest;
    });
  };

  // Clavier (PC) : Espace pour retourner, 1-4 pour noter
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!current) return;
      if (e.code === 'Space') {
        e.preventDefault();
        sfx.flip();
        setFlipped((f) => !f);
      } else if (flipped && '1234'.includes(e.key)) handleRate(Number(e.key) - 1 as 0 | 1 | 2 | 3);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, flipped]);

  const currentProg = current ? progress.flashcards[`${current.ueId}:${current.card.id}`] : undefined;
  const done = reviewedCount;
  const pct = done + queue.length ? (done / (done + queue.length)) * 100 : 0;
  const totalDue = ues.reduce((n, u) => n + dueCount(u), 0);

  return (
    <div className="rp-page">
      <h1 className="page-title">Cartes</h1>
      <p className="rp-sub">
        <b>{totalDue}</b> carte{totalDue > 1 ? 's' : ''} à revoir aujourd'hui. Elles reviennent juste avant que tu les oublies.
      </p>

      <div className="chip-tabs">
        <button className={`chip-tab ${scope === 'ALL' ? 'on' : ''}`} onClick={() => setScope('ALL')}>
          Toutes
        </button>
        {ues
          .filter((ue) => ue.flashcards.length)
          .map((ue) => (
            <button
              key={ue.id}
              className={`chip-tab ${scope === ue.id ? 'on' : ''}`}
              onClick={() => {
                setScope(ue.id);
                onChangeUE(ue.id);
              }}
            >
              {ue.code}
              <small>{onlyDue ? dueCount(ue) : ue.flashcards.length}</small>
            </button>
          ))}
      </div>

      <div className="chip-wrap">
        <button className={`chip-tab ${onlyDue ? 'on' : ''}`} onClick={() => setOnlyDue((v) => !v)}>
          {onlyDue ? '✓ Seulement les dues' : 'Toutes les cartes'}
        </button>
        <button
          className="chip-tab"
          onClick={() => {
            setQueue((q) => [...q].sort(() => Math.random() - 0.5));
            setFlipped(false);
          }}
        >
          <Shuffle size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
          Mélanger
        </button>
      </div>

      {!current ? (
        <div className="end-hero" style={{ paddingTop: 24 }}>
          <div className="end-medal good">
            <Check size={52} strokeWidth={3} />
          </div>
          <h1>{reviewedCount > 0 ? 'Pile terminée !' : 'Rien à revoir ici'}</h1>
          <p>
            {reviewedCount > 0
              ? `${reviewedCount} carte${reviewedCount > 1 ? 's' : ''} révisée${reviewedCount > 1 ? 's' : ''}. Elles reviendront au bon moment.`
              : 'Toutes les cartes de cette sélection sont prévues pour plus tard.'}
          </p>
          <div className="end-btns" style={{ width: '100%', marginTop: 14 }}>
            <button className="cbtn" onClick={() => setOnlyDue(false)}>
              <RotateCcw size={18} /> Revoir toutes les cartes
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="fc-bar">
            <div className="ls-progress">
              <span style={{ width: `${pct}%` }} />
            </div>
            <span>{queue.length} restantes</span>
          </div>

          <div
            className="fc-stage"
            style={{ ['--pc' as string]: current.color }}
            onClick={() => {
              sfx.flip();
              setFlipped((f) => !f);
            }}
          >
            <div className={`fc-inner ${flipped ? 'flip' : ''}`}>
              <div className="fc-face">
                <div className="fc-top">
                  <span className="pill ue">{current.ueCode}</span>
                  <span className="pill">{current.card.tag}</span>
                </div>
                <div className="fc-mid">
                  <span className="kicker-sm">Question</span>
                  <p>{current.card.front}</p>
                </div>
                <div className="fc-hint">Tape la carte pour voir la réponse</div>
              </div>
              <div className="fc-face back">
                <div className="fc-top">
                  <span className="pill good">
                    <Sparkles size={12} /> Réponse
                  </span>
                  <span className="pill">{current.card.tag}</span>
                </div>
                <div className="fc-mid">
                  <p>{current.card.back}</p>
                </div>
                <div className="fc-hint">Tu la savais comment ?</div>
              </div>
            </div>
          </div>

          {flipped ? (
            <div className="fc-rate">
              {RATES.map((r) => (
                <button key={r.rating} className={`cbtn ${r.cls}`} onClick={() => handleRate(r.rating)}>
                  {r.label}
                  <small>{previewIntervalLabel(currentProg, r.rating)}</small>
                </button>
              ))}
            </div>
          ) : (
            <button
              className="cbtn"
              onClick={() => {
                sfx.flip();
                setFlipped(true);
              }}
            >
              Voir la réponse
            </button>
          )}
        </>
      )}
    </div>
  );
};
