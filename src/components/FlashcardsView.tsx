import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Layers, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { Flashcard, UEData, UserProgress } from '../types/revision';
import { previewIntervalLabel } from '../utils/storage';
import { confetti, sfx } from '../utils/fx';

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
  card: Flashcard;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  ues,
  selectedUEId,
  onChangeUE,
  progress,
  onRateCard,
}) => {
  const [scope, setScope] = useState<string>(selectedUEId || 'ALL');
  const [onlyDue, setOnlyDue] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [queue, setQueue] = useState<CardItem[]>([]);
  const [reviewedCount, setReviewedCount] = useState(0);

  const matchingCards = useMemo<CardItem[]>(() => {
    const now = Date.now();
    const targetUEs = scope === 'ALL' ? ues : ues.filter((u) => u.id === scope);
    const items: CardItem[] = [];
    for (const ue of targetUEs) {
      for (const card of ue.flashcards) {
        const cp = progress.flashcards[`${ue.id}:${card.id}`];
        const isDue = !cp || cp.nextReview <= now;
        if (!onlyDue || isDue) {
          items.push({ ueId: ue.id, ueCode: ue.code, card });
        }
      }
    }
    return items;
  }, [ues, scope, onlyDue]);

  useEffect(() => {
    const shuffled = [...matchingCards].sort(() => Math.random() - 0.5);
    setQueue(shuffled);
    setFlipped(false);
    setReviewedCount(0);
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
        // Put back in queue a few cards later so user sees it again in this session
        const insertAt = Math.min(3, rest.length);
        return [...rest.slice(0, insertAt), first, ...rest.slice(insertAt)];
      }
      return rest;
    });
  };

  // Keyboard shortcuts on desktop: Space to flip, 1-4 to rate
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!current) return;
      if (e.code === 'Space') {
        e.preventDefault();
        sfx.flip();
        setFlipped((f) => !f);
      } else if (flipped) {
        if (e.key === '1') handleRate(0);
        if (e.key === '2') handleRate(1);
        if (e.key === '3') handleRate(2);
        if (e.key === '4') handleRate(3);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, flipped]);

  const currentProg = current
    ? progress.flashcards[`${current.ueId}:${current.card.id}`]
    : undefined;

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-violet-400" />
            Flashcards SM-2
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Mémorisation active espacée • Espace pour retourner, 1–4 pour noter (sur PC)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setOnlyDue((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
              onlyDue
                ? 'bg-violet-500/20 text-violet-200 border-violet-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            {onlyDue ? 'Cartes dues uniquement' : 'Toutes les cartes'}
          </button>
          <button
            onClick={() => {
              setQueue((q) => [...q].sort(() => Math.random() - 0.5));
              setFlipped(false);
            }}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            title="Mélanger"
          >
            <Shuffle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* UE Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setScope('ALL')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border cursor-pointer ${
            scope === 'ALL'
              ? 'bg-violet-500 text-white border-violet-400'
              : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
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
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border cursor-pointer ${
              scope === ue.id
                ? 'bg-violet-500 text-white border-violet-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
          >
            {ue.code} ({ue.flashcards.length})
          </button>
        ))}
      </div>

      {/* Active Card or Empty State */}
      {!current ? (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold text-white">
            {reviewedCount > 0 ? 'Pile terminée pour cette session !' : 'Aucune carte due ici'}
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {reviewedCount > 0
              ? `Bravo, tu as révisé ${reviewedCount} carte(s). Elles reviendront automatiquement au bon moment.`
              : 'Toutes les cartes de cette sélection sont déjà planifiées pour plus tard.'}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setOnlyDue(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-semibold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Revoir toutes les cartes
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Restantes dans la pile : {queue.length}</span>
            <span>Révisées cette session : {reviewedCount}</span>
          </div>

          {/* 3D Flip Card */}
          <div
            onClick={() => {
              sfx.flip();
              setFlipped((f) => !f);
            }}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={`relative min-h-[290px] sm:min-h-[330px] w-full transition-transform duration-500 transform-style-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-700/80 p-6 sm:p-8 flex flex-col justify-between shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-violet-500/15 text-violet-300 border border-violet-500/30">
                    {current.ueCode}
                  </span>
                  <span className="text-xs text-slate-400">{current.card.tag}</span>
                </div>

                <div className="my-auto py-6 text-center">
                  <div className="text-[11px] uppercase tracking-widest text-slate-500 mb-3">
                    Question
                  </div>
                  <p className="text-lg sm:text-xl font-bold text-white leading-relaxed">
                    {current.card.front}
                  </p>
                </div>

                <div className="text-center text-xs text-slate-400">
                  Tape sur la carte pour voir la réponse
                </div>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-violet-950/60 via-slate-900 to-slate-900 border border-violet-500/40 p-6 sm:p-8 flex flex-col justify-between shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Réponse
                  </span>
                  <span className="text-xs text-slate-400">{current.card.tag}</span>
                </div>

                <div className="my-auto py-4 text-center overflow-y-auto">
                  <p className="text-base sm:text-lg font-medium text-slate-100 leading-relaxed whitespace-pre-line">
                    {current.card.back}
                  </p>
                </div>

                <div className="text-center text-xs text-violet-300/80">
                  Évalue ta mémorisation ci-dessous
                </div>
              </div>
            </div>
          </div>

          {/* SM-2 Rating Buttons */}
          {flipped ? (
            <div className="grid grid-cols-4 gap-2 sm:gap-3 pt-1">
              {(
                [
                  {
                    rating: 0 as const,
                    label: 'À revoir',
                    cls: 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-200',
                  },
                  {
                    rating: 1 as const,
                    label: 'Difficile',
                    cls: 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-200',
                  },
                  {
                    rating: 2 as const,
                    label: 'Bien',
                    cls: 'bg-teal-500/15 hover:bg-teal-500/25 border-teal-500/40 text-teal-200',
                  },
                  {
                    rating: 3 as const,
                    label: 'Facile',
                    cls: 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-200',
                  },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.rating}
                  onClick={() => handleRate(btn.rating)}
                  className={`rounded-2xl border py-3 px-2 text-center transition-all cursor-pointer ${btn.cls}`}
                >
                  <div className="text-xs sm:text-sm font-bold">{btn.label}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    {previewIntervalLabel(currentProg, btn.rating)}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <button
              onClick={() => {
                sfx.flip();
                setFlipped(true);
              }}
              className="w-full py-3.5 rounded-2xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-sm cursor-pointer transition-colors"
            >
              Afficher la réponse
            </button>
          )}
        </div>
      )}
    </div>
  );
};
