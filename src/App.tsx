import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ClipboardCheck,
  Download,
  GraduationCap,
  Home,
  Layers,
  Mic,
  Search,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getFxPrefs, setFxPrefs, sfx } from './utils/fx';
import { ALL_UES } from './data';
import { Dashboard } from './components/Dashboard';
import { StudySheetsView } from './components/StudySheetsView';
import { QuizView } from './components/QuizView';
import { FlashcardsView } from './components/FlashcardsView';
import { OralView } from './components/OralView';
import { PlanningView } from './components/PlanningView';
import { SettingsModal } from './components/SettingsModal';
import { UserProgress } from './types/revision';
import {
  computeNextFlashcard,
  getInitialProgress,
  loadProgress,
  saveProgress,
  updateActivity,
} from './utils/storage';

type Tab = 'dashboard' | 'sheets' | 'quiz' | 'flashcards' | 'oral' | 'planning';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [selectedUEId, setSelectedUEId] = useState<string>(ALL_UES[0]?.id ?? 'uem-2-3');
  const [initialSheetId, setInitialSheetId] = useState<string | null>(null);
  const [quizInitialMode, setQuizInitialMode] = useState<'all' | 'annales' | 'mistakes' | 'exam'>(
    'all'
  );
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [soundOn, setSoundOn] = useState(() => getFxPrefs().sound);
  const [quizNonce, setQuizNonce] = useState(0);

  const toggleSound = () => {
    const next = !soundOn;
    setFxPrefs({ sound: next });
    setSoundOn(next);
    if (next) sfx.select();
  };

  const goTab = (t: Tab) => {
    sfx.tap();
    setInitialSheetId(null);
    if (t === 'quiz') setQuizNonce((n) => n + 1);
    setTab(t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSheet = (ueId: string, sheetId: string) => {
    setSelectedUEId(ueId);
    setInitialSheetId(sheetId);
    setTab('sheets');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAnnales = (ueId: string) => {
    setSelectedUEId(ueId);
    setQuizInitialMode('annales');
    setQuizNonce((n) => n + 1);
    setTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPWA = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const handleToggleSheetDone = (ueId: string, sheetId: string) => {
    const key = `${ueId}:${sheetId}`;
    setProgress((prev) => {
      const wasDone = !!prev.completedSheets[key];
      const nextCompleted = { ...prev.completedSheets, [key]: !wasDone };
      const updated = { ...prev, completedSheets: nextCompleted };
      return !wasDone ? updateActivity(updated, 'sheets', 1) : updated;
    });
  };

  const handleRecordAnswer = (ueId: string, questionId: string, isCorrect: boolean) => {
    const key = `${ueId}:${questionId}`;
    setProgress((prev) => {
      const existing = prev.questions[key];
      const nextQ = {
        attempts: (existing?.attempts ?? 0) + 1,
        correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
        lastCorrect: isCorrect,
        lastAttemptAt: Date.now(),
      };
      return updateActivity(
        { ...prev, questions: { ...prev.questions, [key]: nextQ } },
        'questions',
        1
      );
    });
  };

  const handleRateCard = (ueId: string, cardId: string, rating: 0 | 1 | 2 | 3) => {
    const key = `${ueId}:${cardId}`;
    setProgress((prev) => {
      const nextCard = computeNextFlashcard(prev.flashcards[key], rating);
      return updateActivity(
        { ...prev, flashcards: { ...prev.flashcards, [key]: nextCard } },
        'flashcards',
        1
      );
    });
  };

  const handleToggleOralDone = (topicId: string) => {
    setProgress((prev) => ({
      ...prev,
      completedOrals: {
        ...prev.completedOrals,
        [topicId]: !prev.completedOrals[topicId],
      },
    }));
  };

  const handleSelectUE = (ueId: string, targetTab: 'sheets' | 'quiz' | 'flashcards' = 'sheets') => {
    setSelectedUEId(ueId);
    setInitialSheetId(null);
    setQuizInitialMode('all');
    setQuizNonce((n) => n + 1);
    setTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAction = (action: 'next-sheet' | 'due-flashcards' | 'mistakes-quiz' | 'oral') => {
    if (action === 'oral') {
      setTab('oral');
      return;
    }
    if (action === 'due-flashcards') {
      setTab('flashcards');
      return;
    }
    if (action === 'mistakes-quiz') {
      const hasMistakes = Object.values(progress.questions).some((q) => !q.lastCorrect);
      setQuizInitialMode(hasMistakes ? 'mistakes' : 'all');
      setQuizNonce((n) => n + 1);
      setTab('quiz');
      return;
    }
    // Find first incomplete sheet, prioritizing completed-course UEs
    for (const ue of ALL_UES) {
      for (const s of ue.sheets) {
        if (!progress.completedSheets[`${ue.id}:${s.id}`]) {
          setSelectedUEId(ue.id);
          setInitialSheetId(s.id);
          setTab('sheets');
          return;
        }
      }
    }
    setTab('sheets');
  };

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: { ueId: string; ueCode: string; sheetId: string; title: string; snippet: string }[] =
      [];
    for (const ue of ALL_UES) {
      for (const s of ue.sheets) {
        const matchTitle = s.title.toLowerCase().includes(q);
        const matchSummary = s.summary.toLowerCase().includes(q);
        const matchSection = s.sections.find(
          (sec) =>
            sec.heading.toLowerCase().includes(q) ||
            sec.bullets.some((b) => b.toLowerCase().includes(q))
        );
        if (matchTitle || matchSummary || matchSection) {
          hits.push({
            ueId: ue.id,
            ueCode: ue.code,
            sheetId: s.id,
            title: s.title,
            snippet: matchSection ? matchSection.heading : s.summary,
          });
        }
      }
    }
    return hits.slice(0, 15);
  }, [globalQuery]);

  const navItems: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'dashboard', label: 'Accueil', icon: Home },
      { id: 'sheets', label: 'Fiches', icon: BookOpen },
      { id: 'quiz', label: 'QCM', icon: ClipboardCheck },
      { id: 'flashcards', label: 'Cartes', icon: Layers },
      { id: 'oral', label: 'Oral', icon: Mic },
      { id: 'planning', label: 'Plan', icon: Calendar },
    ];

  const uem23 = ALL_UES.find((u) => u.id === 'uem-2-3');

  return (
    <div className="min-h-screen app-bg text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 glass border-r border-slate-800/90 p-4 justify-between z-30">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-sky-500 flex items-center justify-center text-slate-950 shadow-lg shadow-teal-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-white leading-tight">PédiPodo S3</div>
              <div className="text-[11px] text-slate-400">LSS 2A • IFPP Toulouse</div>
            </div>
          </div>

          <button
            onClick={() => setGlobalSearchOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs text-slate-400 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Rechercher un cours...</span>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => goTab(item.id)}
                  className={`press w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                    active
                      ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-slate-800">
          {installPrompt && (
            <button
              onClick={handleInstallPWA}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Installer l'app (PWA)
            </button>
          )}
          <button
            onClick={toggleSound}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 text-xs font-semibold cursor-pointer"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundOn ? 'Sons activés' : 'Sons coupés'}</span>
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 text-xs font-semibold cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>Sauvegarde & PWA</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 glass border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-sky-500 flex items-center justify-center text-slate-950">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm text-white leading-tight">PédiPodo S3</div>
            <div className="text-[10px] text-slate-400">LSS 2A • IFPP Toulouse</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {installPrompt && (
            <button
              onClick={handleInstallPWA}
              className="px-2.5 py-1.5 rounded-lg bg-teal-500 text-slate-950 text-xs font-bold flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              PWA
            </button>
          )}
          <button
            onClick={toggleSound}
            className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label={soundOn ? 'Couper le son' : 'Activer le son'}
          >
            {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setGlobalSearchOpen(true)}
            className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label="Rechercher"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label="Paramètres"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-6">
        <div key={tab} className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 anim-fade-up">
          {tab === 'dashboard' && (
            <Dashboard
              ues={ALL_UES}
              progress={progress}
              onSelectUE={handleSelectUE}
              onStartQuickAction={handleQuickAction}
              onOpenSheet={openSheet}
              onOpenAnnales={openAnnales}
            />
          )}
          {tab === 'sheets' && (
            <StudySheetsView
              key={`${selectedUEId}-${initialSheetId ?? 'list'}`}
              ues={ALL_UES}
              selectedUEId={selectedUEId}
              onChangeUE={(id) => {
                setSelectedUEId(id);
                setInitialSheetId(null);
              }}
              progress={progress}
              onToggleSheetDone={handleToggleSheetDone}
              onGoToQuiz={(id) => handleSelectUE(id, 'quiz')}
              onGoToFlashcards={(id) => handleSelectUE(id, 'flashcards')}
              initialSheetId={initialSheetId}
            />
          )}
          {tab === 'quiz' && (
            <QuizView
              key={quizNonce}
              ues={ALL_UES}
              selectedUEId={selectedUEId}
              onChangeUE={setSelectedUEId}
              progress={progress}
              onRecordAnswer={handleRecordAnswer}
              initialMode={quizInitialMode}
            />
          )}
          {tab === 'flashcards' && (
            <FlashcardsView
              ues={ALL_UES}
              selectedUEId={selectedUEId}
              onChangeUE={setSelectedUEId}
              progress={progress}
              onRateCard={handleRateCard}
            />
          )}
          {tab === 'oral' && (
            <OralView
              uem23={uem23}
              progress={progress}
              onToggleOralDone={handleToggleOralDone}
            />
          )}
          {tab === 'planning' && <PlanningView />}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass border-t border-slate-800 px-1 pt-1.5 pb-safe">
        <div className="grid grid-cols-6 gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => goTab(item.id)}
                className={`press flex flex-col items-center justify-center py-1.5 rounded-xl ${
                  active ? 'text-teal-300 bg-teal-500/10' : 'text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Search Modal */}
      {globalSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 pt-16"
          onClick={() => setGlobalSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800">
              <Search className="w-5 h-5 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Rechercher dans toutes les 11 UE (ex: Parkinson, Raynaud, AINS...)"
                className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
              <button
                onClick={() => setGlobalSearchOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70">
              {globalQuery.trim().length < 2 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Tape au moins 2 lettres pour chercher dans toutes les fiches de cours.
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Aucun résultat pour « {globalQuery} ».
                </div>
              ) : (
                searchResults.map((hit) => (
                  <button
                    key={`${hit.ueId}-${hit.sheetId}`}
                    onClick={() => {
                      setSelectedUEId(hit.ueId);
                      setInitialSheetId(hit.sheetId);
                      setTab('sheets');
                      setGlobalSearchOpen(false);
                      setGlobalQuery('');
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/15 text-teal-300">
                        {hit.ueCode}
                      </span>
                      <span className="text-sm font-semibold text-white">{hit.title}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{hit.snippet}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        progress={progress}
        onImportProgress={(data) => setProgress(data)}
        onResetProgress={() => setProgress(getInitialProgress())}
      />
    </div>
  );
}
