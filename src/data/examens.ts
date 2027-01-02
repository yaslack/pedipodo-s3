/**
 * Semaine d'examens S3, session 1.
 * Sources : calendrier officiel PEDI PODO (Moodle LSS, 24/11/2026) pour l'oral UEM 2-3,
 * l'écrit UEM 1-3 et le 7 janvier ; planning IFPP du 13/10/2026 pour le reste.
 */
export interface Epreuve {
  /** Début et fin au format HH:MM. */
  start: string;
  end: string;
  code: string;
  title: string;
  /** Durée de passage quand l'horaire est un créneau collectif. */
  passage?: string;
  place?: string;
  note?: string;
}

export interface JourExamen {
  date: string; // YYYY-MM-DD
  label: string;
  site: string;
  place?: string;
  arrive?: string;
  epreuves: Epreuve[];
}

export const SEMAINE_EXAMENS: JourExamen[] = [
  {
    date: '2027-01-04',
    label: 'Lundi 4 janvier',
    site: 'PREFMS',
    epreuves: [
      { start: '08:30', end: '12:00', code: 'UEM 1-3', title: 'Anatomie palpatoire', passage: '6 min', place: 'Salle A 319' },
      { start: '08:30', end: '12:00', code: 'UEM 2-3', title: 'Oral de pédicurie', passage: '6 min', place: 'Salle A 304', note: 'Même créneau que l’anat palpa : passage par ordre alphabétique.' },
      { start: '13:30', end: '16:30', code: 'UEM 4-3', title: 'Oral intégration des savoirs', passage: '20 min par groupe', place: 'Salle A 304', note: 'Ordre des groupes : voir l’affichage.' },
    ],
  },
  {
    date: '2027-01-05',
    label: 'Mardi 5 janvier',
    site: 'PREFMS',
    epreuves: [
      { start: '08:00', end: '12:00', code: 'UEM 3-3', title: 'Pratique OP', passage: '90 min', place: 'Salles A 313 et A 315', note: 'Deux créneaux : 8h-10h ou 10h-12h. À confirmer ; sinon, viens pour 8h.' },
      { start: '13:30', end: '14:30', code: 'UEM 1-3', title: 'Écrit d’examen clinique', place: 'Salle A 212' },
    ],
  },
  {
    date: '2027-01-07',
    label: 'Jeudi 7 janvier',
    site: 'Rangueil',
    place: 'Bâtiment A6, amphi 3 (entrée par l’avant) • place 810',
    arrive: '08:00',
    epreuves: [
      { start: '09:00', end: '09:15', code: 'UEC 4', title: 'Pharmacologie générale' },
      { start: '09:17', end: '09:32', code: 'UEC 9', title: 'Pédiatrie' },
      { start: '09:34', end: '10:04', code: 'UEC 10', title: 'Gérontologie' },
      { start: '10:15', end: '10:30', code: 'UEC 24', title: 'Santé mentale et addictologie' },
      { start: '10:32', end: '10:47', code: 'UEC 13', title: 'Sociologie et anthropologie' },
      { start: '13:50', end: '14:20', code: 'UECP 15', title: 'Neurologie' },
      { start: '14:25', end: '14:40', code: 'UECP 31', title: 'Pathologies ostéo-articulaires' },
      { start: '14:50', end: '15:05', code: 'UECP 27', title: 'Pathologies dermatologiques' },
      { start: '15:10', end: '15:25', code: 'UECP 10', title: 'Physiologie musculaire' },
    ],
  },
];

export const NUM_ETUDIANT = '22513726';

export const A_APPORTER = [
  'Carte étudiant + pièce d’identité',
  'Identifiant et mot de passe Moodle (à connaître)',
  'Stylo noir ou bleu, pas de trousse sur la table',
  'Montre classique, pas de montre connectée',
  'Bouteille d’eau sans étiquette, calculatrice interdite',
];

/** « 08:30 » → « 8h30 », « 09:00 » → « 9h » */
export const heure = (t: string) => {
  const [h, m] = t.split(':');
  return `${+h}h${m === '00' ? '' : m}`;
};

export const estPasse = (date: string, end: string, now = Date.now()) =>
  new Date(`${date}T${end}:00`).getTime() < now;

/** Premier jour d'examen qui n'est pas fini, avec ses épreuves restantes. */
export function prochainJour(now = Date.now()): { jour: JourExamen; restantes: Epreuve[] } | null {
  for (const jour of SEMAINE_EXAMENS) {
    const restantes = jour.epreuves.filter((e) => !estPasse(jour.date, e.end, now));
    if (restantes.length) return { jour, restantes };
  }
  return null;
}
