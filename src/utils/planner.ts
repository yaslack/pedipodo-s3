export interface WeeklyPlan {
  weekLabel: string;
  dates: string;
  phase: string;
  goal: string;
  priorityUEs: string[];
  actions: string[];
}

export const REVISION_PLAN: WeeklyPlan[] = [
  {
    weekLabel: 'Semaine 1 (Démarrage)',
    dates: '3 – 9 déc. 2026',
    phase: 'Socle : les UE dont tous les cours ont été donnés',
    goal: 'Lancer la machine sans stress avec les 3 matières dont les cours sont finis + commencer UEM 2-3',
    priorityUEs: ['UEC 4', 'UECP 10', 'UEC 24', 'UEM 2-3'],
    actions: [
      'Apprendre les fiches UEC 4 (Pharmaco) + faire toutes les annales 2024-2026 intégrées',
      'Apprendre les fiches UECP 10 (Physio musculaire) + QCM V2 & annales',
      'Lire 2 fiches/jour d’UEC 24 (Santé mentale) + 15 flashcards SM-2/jour',
      'Pédi : une séance par cœur chaque jour de semaine (onglet Pédi) — révisions + 4 nouvelles parties',
    ],
  },
  {
    weekLabel: 'Semaine 2 (Montée en puissance)',
    dates: '10 – 16 déc. 2026',
    phase: 'Pédiatrie, Géronto & Socio',
    goal: 'Boucler UEC 9 (finie le 9 déc.) et avancer sur les grosses UE de Rangueil',
    priorityUEs: ['UEC 9', 'UEC 10', 'UEC 13', 'UEM 1-3'],
    actions: [
      'Boucler toutes les fiches UEC 9 (Pédiatrie) + 5 QCM Moodle + quiz annale 2025-2026 sur Moodle',
      'Attaquer UEC 10 (Gérontologie) + cours Mommeja (marche & équilibre) + QCM Dr Angioni',
      'Mémoriser la Grille des concepts UEC 13 (Socio/Anthropo) en flashcards + QCM',
      'Commencer les fiches prioritaires UEM 1-3 (Dr Glintzbeck : 3 cours)',
    ],
  },
  {
    weekLabel: 'Semaine 3 (Grosses pathologies)',
    dates: '17 – 23 déc. 2026',
    phase: 'Neurologie, Ostéo-articulaire & Examen clinique',
    goal: 'Sécuriser les 2 grosses UE médicales (UECP 15 & UECP 31) et l’éval école UEM 1-3',
    priorityUEs: ['UECP 15', 'UECP 31', 'UEM 1-3', 'UECP 27'],
    actions: [
      'Boucler UECP 15 (Neurologie : Parkinson, AVC, Neuropathies, Épilepsie, SEP) + annales 2024-2026',
      'Boucler UECP 31 (Ostéo-articulaire : Viala, Granjou, rhumato/traumato) + annales 2024-2026',
      'Finir UEM 1-3 (Dr Zabraniecki : 4 cours) + s’entraîner sur les QCM cliniques',
      'Faire le point sur UECP 27 (Dermato) : cours Dr Delpuech + vérifier si les cours Pr Mazereeuw sont déposés sur Moodle',
    ],
  },
  {
    weekLabel: 'Semaine 4 (Vacances — Consolidation)',
    dates: '24 – 30 déc. 2026',
    phase: 'Annales complètes & Oral intensif',
    goal: 'Passer en mode 70% entraînement (QCM/Annales/Oral) + 30% révision des erreurs',
    priorityUEs: ['UEM 2-3', 'UEM 1-3', 'Toutes UE Rangueil'],
    actions: [
      'Tirer 2 sujets d’oral UEM 2-3 par jour en conditions chronométrées',
      'Faire un examen blanc chronométré par matière de Rangueil dans l’app',
      'Compléter les 4 quiz annales 2025-2026 en ligne sur Moodle (UEC 9, 10, 13, 24)',
      'Refaire exclusivement le mode « Mes erreurs » sur chaque UE',
    ],
  },
  {
    weekLabel: 'Dernière ligne droite',
    dates: '31 déc. 2026 – 7 jan. 2027',
    phase: 'Examens (4, 5 & 7 janvier 2027)',
    goal: 'Cibler les épreuves dans l’ordre chronologique exact',
    priorityUEs: ['4 jan: UEM 2-3', '5 jan: UEM 1-3', '7 jan: 9 UE Rangueil'],
    actions: [
      '31 déc – 3 jan : Révision finale de lundi (anat palpa, oral UEM 2-3, oral UEM 4-3) + UEM 1-3 (Écrit 1h PREFMS le 5 jan)',
      '4 jan (soir) : Pratique OP du mardi matin + dernière relecture Glintzbeck & Zabraniecki pour UEM 1-3 le 5 jan',
      '5 jan (soir) – 6 jan : Sprint flashcards & erreurs QCM sur les 9 UE de Rangueil (7 jan)',
    ],
  },
];

export const MOODLE_QUIZ_REMINDERS = [
  { code: 'UEC 9', title: 'Pédiatrie', note: 'Annale Session 1 2025-2026 (Quiz Moodle interactif)' },
  { code: 'UEC 10', title: 'Gérontologie', note: 'Annale Session 1 2025-2026 (Quiz Moodle interactif)' },
  { code: 'UEC 13', title: 'Sociologie & anthropologie', note: 'Annale Session 1 2025-2026 (Quiz Moodle interactif)' },
  { code: 'UEC 24', title: 'Santé mentale & addictologie', note: 'Annale Session 1 2025-2026 (Quiz Moodle interactif)' },
];

export function daysUntil(isoDate: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(isoDate + 'T00:00:00');
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}
