import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Dices,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { OralTopic, UEData, UserProgress } from '../types/revision';

interface OralViewProps {
  uem23?: UEData;
  progress: UserProgress;
  onToggleOralDone: (topicId: string) => void;
}

export const OralView: React.FC<OralViewProps> = ({ uem23, progress, onToggleOralDone }) => {
  const topics: OralTopic[] = uem23?.oralTopics ?? [];
  const [activeTopic, setActiveTopic] = useState<OralTopic | null>(topics[0] ?? null);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [showModel, setShowModel] = useState(false);
  const [timerSec, setTimerSec] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const selectTopic = (topic: OralTopic) => {
    setActiveTopic(topic);
    setCheckedItems({});
    setShowModel(false);
    setTimerSec(0);
    setRunning(false);
  };

  const drawRandom = () => {
    if (topics.length === 0) return;
    const others = topics.filter((t) => t.id !== activeTopic?.id);
    const pool = others.length > 0 ? others : topics;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    selectTopic(picked);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const doneCount = topics.filter((t) => progress.completedOrals[t.id]).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-emerald-950/40 border border-emerald-500/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold mb-2">
            <Mic className="w-3.5 h-3.5" />
            Lundi 4 janvier 2027 • PREFMS
          </div>
          <h1 className="text-2xl font-bold text-white">Simulateur Oral UEM 2-3 (Pédicurie)</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {doneCount}/{topics.length} sujets maîtrisés • Tire un sujet au sort, chronomètre ton
            exposé puis coche les critères du jury.
          </p>
        </div>

        <button
          onClick={drawRandom}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shrink-0 cursor-pointer transition-colors"
        >
          <Dices className="w-4 h-4" />
          Tirer un sujet au sort
        </button>
      </div>

      {/* Topic Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {topics.map((t) => {
          const isSelected = activeTopic?.id === t.id;
          const isDone = !!progress.completedOrals[t.id];
          return (
            <button
              key={t.id}
              onClick={() => selectTopic(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border flex items-center gap-1.5 cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : isDone
                  ? 'bg-emerald-950/30 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
              {t.title}
            </button>
          );
        })}
      </div>

      {activeTopic && (
        <div className="space-y-5">
          {/* Prompt + Timer */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  {activeTopic.category}
                </span>
                <h2 className="text-xl font-bold text-white mt-0.5">{activeTopic.title}</h2>
              </div>

              {/* Stopwatch */}
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <span className="font-mono text-lg font-bold text-white min-w-[56px]">
                  {formatTimer(timerSec)}
                </span>
                <button
                  onClick={() => setRunning((r) => !r)}
                  className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                  title={running ? 'Pause' : 'Démarrer le chrono'}
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => {
                    setRunning(false);
                    setTimerSec(0);
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  title="Réinitialiser"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-1.5">
                Consigne / Sujet tiré
              </div>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium">
                {activeTopic.prompt}
              </p>
            </div>
          </div>

          {/* Interactive Checklist */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                Grille d'auto-évaluation (points attendus à l'oral)
              </h3>
              <span className="text-xs font-semibold text-emerald-400">
                {Object.values(checkedItems).filter(Boolean).length}/{activeTopic.checklist.length}
              </span>
            </div>
            <div className="space-y-2">
              {activeTopic.checklist.map((item, idx) => {
                const checked = !!checkedItems[idx];
                return (
                  <button
                    key={idx}
                    onClick={() =>
                      setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className={`w-full text-left p-3 rounded-xl border flex items-start gap-3 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-100'
                        : 'bg-slate-950/60 border-slate-800 text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <span className="text-sm leading-relaxed">{item}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model Answer Accordion */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <button
              onClick={() => setShowModel((v) => !v)}
              className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-800/40 cursor-pointer"
            >
              <div>
                <div className="font-bold text-white text-sm sm:text-base">
                  Plan structuré & Correction modèle
                </div>
                <div className="text-xs text-slate-400">
                  Clique pour révéler la trame complète et les pièges à éviter
                </div>
              </div>
              {showModel ? (
                <ChevronUp className="w-5 h-5 text-slate-400" />
              ) : (
                <ChevronDown className="w-5 h-5 text-slate-400" />
              )}
            </button>

            {showModel && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-800 space-y-4">
                <ol className="space-y-2.5 list-decimal list-inside text-sm text-slate-200">
                  {activeTopic.modelAnswer.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>

                {activeTopic.traps.length > 0 && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 space-y-1.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      Pièges à éviter devant le jury
                    </div>
                    <ul className="space-y-1 text-xs sm:text-sm text-rose-100 list-disc list-inside">
                      {activeTopic.traps.map((trap, i) => (
                        <li key={i}>{trap}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mark Topic Mastered */}
          <div className="flex justify-end">
            <button
              onClick={() => onToggleOralDone(activeTopic.id)}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm cursor-pointer transition-colors ${
                progress.completedOrals[activeTopic.id]
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {progress.completedOrals[activeTopic.id]
                ? 'Sujet maîtrisé ✓'
                : 'Marquer ce sujet comme maîtrisé'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
