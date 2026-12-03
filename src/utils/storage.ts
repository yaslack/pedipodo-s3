import { pediStore } from './pediStore';
import { FlashcardProgress, UserProgress } from '../types/revision';

const STORAGE_KEY = 'pedipodo_s3_progress_v1';

export function getTodayStr(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getInitialProgress(): UserProgress {
  return {
    completedSheets: {},
    flashcards: {},
    questions: {},
    completedOrals: {},
    dailyLog: {},
    streakDays: 0,
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialProgress();
    const parsed = JSON.parse(raw);
    return {
      ...getInitialProgress(),
      ...parsed,
    };
  } catch {
    return getInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    console.error('Failed to save progress:', e);
  }
}

export function updateActivity(
  prev: UserProgress,
  type: 'sheets' | 'questions' | 'flashcards',
  delta = 1
): UserProgress {
  const today = getTodayStr();
  const currentDay = prev.dailyLog[today] ?? { sheets: 0, questions: 0, flashcards: 0 };

  let streakDays = prev.streakDays;
  if (prev.lastActiveDate !== today) {
    if (prev.lastActiveDate) {
      const last = new Date(prev.lastActiveDate + 'T00:00:00');
      const now = new Date(today + 'T00:00:00');
      const diffDays = Math.round((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
      streakDays = diffDays === 1 ? streakDays + 1 : 1;
    } else {
      streakDays = 1;
    }
  }

  return {
    ...prev,
    streakDays,
    lastActiveDate: today,
    dailyLog: {
      ...prev.dailyLog,
      [today]: {
        ...currentDay,
        [type]: Math.max(0, currentDay[type] + delta),
      },
    },
  };
}

/**
 * SM-2 Spaced Repetition Algorithm
 * rating: 0 = À revoir, 1 = Difficile, 2 = Bien, 3 = Facile
 */
export function computeNextFlashcard(
  prev: FlashcardProgress | undefined,
  rating: 0 | 1 | 2 | 3
): FlashcardProgress {
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  let easeFactor = prev?.easeFactor ?? 2.5;
  let interval = prev?.interval ?? 0;
  let repetitions = prev?.repetitions ?? 0;

  if (rating === 0) {
    repetitions = 0;
    interval = 0; // review again in 10 minutes
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    return {
      easeFactor,
      interval,
      repetitions,
      nextReview: now + 10 * 60 * 1000,
      lastRating: rating,
    };
  }

  const quality = rating === 1 ? 3 : rating === 2 ? 4 : 5;
  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  if (repetitions === 0) {
    interval = rating === 1 ? 1 : rating === 2 ? 1 : 3;
  } else if (repetitions === 1) {
    interval = rating === 1 ? 2 : rating === 2 ? 4 : 6;
  } else {
    const mult = rating === 1 ? 1.2 : rating === 2 ? easeFactor : easeFactor * 1.3;
    interval = Math.max(1, Math.round(interval * mult));
  }

  repetitions += 1;

  return {
    easeFactor,
    interval,
    repetitions,
    nextReview: now + interval * DAY_MS,
    lastRating: rating,
  };
}

export function previewIntervalLabel(
  prev: FlashcardProgress | undefined,
  rating: 0 | 1 | 2 | 3
): string {
  const next = computeNextFlashcard(prev, rating);
  if (next.interval === 0) return '10 min';
  if (next.interval === 1) return '1 jour';
  return `${next.interval} jours`;
}

export function exportProgressJSON(progress: UserProgress): void {
  // + la progression des 25 fiches de pédi et de l'anat palpatoire (stockée à part)
  const data = { ...progress, pedi: pediStore.get() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pedipodo-s3-sauvegarde-${getTodayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
