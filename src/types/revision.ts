export interface SheetTable {
  headers: string[];
  rows: string[][];
}

export interface SheetCallout {
  type: 'key' | 'trap' | 'mnemonic' | 'clinical';
  title: string;
  text: string;
}

export interface SheetSection {
  heading: string;
  bullets: string[];
  table?: SheetTable;
  callout?: SheetCallout;
}

export interface StudySheet {
  id: string;
  title: string;
  teacher?: string;
  durationMin: number;
  priority: 'high' | 'medium' | 'low';
  summary: string;
  sections: SheetSection[];
  keyTakeaways: string[];
  /** Nouvelles fiches « une par matière » : le chapitre est écrit en Markdown. */
  md?: string;
}

export interface MCQQuestion {
  id: string;
  sheetId?: string;
  source: string;
  isAnnale: boolean;
  question: string;
  options: string[];
  correctIndices: number[];
  explanation: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  image?: string;
  annaleYear?: string;
  annaleNum?: number;
}

export interface Flashcard {
  id: string;
  sheetId?: string;
  front: string;
  back: string;
  tag: string;
}

export interface OralTopic {
  id: string;
  title: string;
  category: string;
  prompt: string;
  prepTimeMin: number;
  checklist: string[];
  modelAnswer: string[];
  traps: string[];
}

export type UEColor =
  | 'teal'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'cyan'
  | 'orange'
  | 'pink'
  | 'sky';

export interface UEData {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  examDate: string;
  examLocation: 'PREFMS' | 'Rangueil';
  examFormat: string;
  status: 'termine' | 'finit-sem-50' | 'reste-2h';
  color: UEColor;
  coverageNote?: string;
  /** Intro de la fiche matière (nouveau format). */
  ficheIntro?: string;
  sheets: StudySheet[];
  questions: MCQQuestion[];
  flashcards: Flashcard[];
  oralTopics?: OralTopic[];
}

export interface FlashcardProgress {
  easeFactor: number;
  interval: number; // in days
  repetitions: number;
  nextReview: number; // timestamp ms
  lastRating?: 0 | 1 | 2 | 3; // 0=À revoir, 1=Difficile, 2=Bien, 3=Facile
}

export interface QuestionProgress {
  attempts: number;
  correctCount: number;
  lastCorrect: boolean;
  lastAttemptAt: number;
}

export interface UserProgress {
  completedSheets: Record<string, boolean>; // key: `${ueId}:${sheetId}`
  flashcards: Record<string, FlashcardProgress>; // key: `${ueId}:${cardId}`
  questions: Record<string, QuestionProgress>; // key: `${ueId}:${questionId}`
  completedOrals: Record<string, boolean>; // key: topicId
  dailyLog: Record<string, { sheets: number; questions: number; flashcards: number }>; // YYYY-MM-DD
  streakDays: number;
  lastActiveDate?: string;
}
