// Muscles « élastiques » : chaque muscle est une corde tendue d'un point rouge (origine) à un point
// bleu (terminaison) sur le squelette. Les textes (origine, terminaison, nerf, action) viennent
// d'anat.json : ici, uniquement les coordonnées, les mouvements et un truc pour s'en souvenir.
import anatData from './anat.json';

/** Vues : 3 dans os-jambe.webp (1012 × 1408), 2 dans os-pied.webp (1012 × 1296). Membre droit. */
export type ViewId = 'face' | 'dos' | 'profil' | 'dessus' | 'plante';
export type Pt = [number, number];
/** Segment qui porte le point : 0 bassin, 1 cuisse, 2 jambe, 3 pied, 4 orteils. */
export type Seg = 0 | 1 | 2 | 3 | 4;
export interface Landmark {
  n: string;
  s: Seg;
  at: Partial<Record<ViewId, Pt[]>>;
}

export const LM = {
  // bassin
  lombaires: { n: 'Vertèbres lombaires', s: 0, at: { face: [[286, 0]], profil: [[395, 0]] } },
  fosse: { n: 'Fosse iliaque', s: 0, at: { face: [[165, 90]], profil: [[455, 95]] } },
  aile: { n: 'Aile iliaque (face latérale)', s: 0, at: { dos: [[868, 85]], face: [[104, 72]], profil: [[440, 90]] } },
  eias: { n: 'EIAS', s: 0, at: { face: [[106, 118]], profil: [[526, 118]] } },
  eiai: { n: 'EIAI', s: 0, at: { face: [[141, 188]], profil: [[492, 188]] } },
  sacrum: { n: 'Sacrum (face avant)', s: 0, at: { dos: [[748, 130]], face: [[264, 130]], profil: [[352, 130]] } },
  iliumPost: { n: 'Arrière de l’ilium + sacrum', s: 0, at: { dos: [[793, 100]], profil: [[372, 105]] } },
  pubis: { n: 'Pubis', s: 0, at: { face: [[258, 258]], profil: [[518, 245]] } },
  ischion: { n: 'Tubérosité ischiatique', s: 0, at: { dos: [[798, 294]], face: [[214, 294]], profil: [[402, 285]] } },
  // cuisse
  gt: { n: 'Grand trochanter', s: 1, at: { face: [[97, 250]], dos: [[914, 250]], profil: [[446, 252]] } },
  pt: { n: 'Petit trochanter', s: 1, at: { face: [[155, 314]], dos: [[860, 314]], profil: [[434, 318]] } },
  tubGlut: { n: 'Tubérosité glutéale (fémur)', s: 1, at: { dos: [[888, 375]], profil: [[445, 375]] } },
  apre: { n: 'Ligne âpre (arrière du fémur)', s: 1, at: { face: [[145, 505]], dos: [[866, 505]], profil: [[460, 505]] } },
  condM: { n: 'Au-dessus du condyle médial (fémur)', s: 1, at: { dos: [[793, 745]], profil: [[430, 748]] } },
  condL: { n: 'Au-dessus du condyle latéral (fémur)', s: 1, at: { dos: [[869, 745]], profil: [[430, 748]] } },
  patella: { n: 'Patella', s: 1, at: { face: [[172, 778]], profil: [[503, 775]] } },
  // jambe
  gerdy: { n: 'Tubercule de Gerdy', s: 2, at: { face: [[148, 822]], profil: [[478, 822]] } },
  tubTib: { n: 'Tubérosité tibiale', s: 2, at: { face: [[170, 856]], profil: [[497, 845]] } },
  oie: { n: 'Patte d’oie', s: 2, at: { face: [[202, 866]], dos: [[812, 880]], profil: [[485, 878]] } },
  condMedTib: { n: 'Condyle médial du tibia (derrière)', s: 2, at: { dos: [[795, 818]], profil: [[440, 818]] } },
  fibTete: { n: 'Tête de la fibula', s: 2, at: { face: [[130, 834]], dos: [[881, 834]], profil: [[434, 832]] } },
  condLat: { n: 'Condyle latéral du tibia', s: 2, at: { face: [[152, 824]], profil: [[470, 822]] } },
  tibLat: { n: 'Face latérale du tibia', s: 2, at: { face: [[166, 930]], profil: [[468, 930]] } },
  fibMed: { n: 'Face médiale de la fibula', s: 2, at: { face: [[145, 1040]], profil: [[434, 1040]] } },
  fibLatHaut: { n: 'Fibula, face latérale : haut', s: 2, at: { profil: [[431, 925]], dos: [[874, 925]] } },
  fibLatBas: { n: 'Fibula, face latérale : bas', s: 2, at: { profil: [[430, 1100]], dos: [[869, 1100]] } },
  ligneSol: { n: 'Ligne du soléaire (tibia)', s: 2, at: { dos: [[836, 880]], profil: [[455, 880]] } },
  tibPost: { n: 'Face postérieure du tibia', s: 2, at: { dos: [[834, 985]], profil: [[452, 985]] } },
  membrane: { n: 'Membrane interosseuse', s: 2, at: { dos: [[856, 935]], profil: [[445, 935]] } },
  fibPost: { n: 'Face postérieure de la fibula', s: 2, at: { dos: [[868, 1090]], profil: [[428, 1090]] } },
  // pied
  calc: { n: 'Tubérosité du calcanéus (tendon d’Achille)', s: 3, at: { dos: [[818, 1338]], profil: [[393, 1330]] } },
  sinus: { n: 'Dos du calcanéus (sinus du tarse)', s: 3, at: { dessus: [[142, 370]], profil: [[455, 1318]] } },
  cun1: { n: 'Cunéiforme médial + base du M1', s: 3, at: { dessus: [[382, 650]], face: [[196, 1312]], profil: [[512, 1318]] } },
  m1plante: { n: 'M1 + cunéiforme médial (sous le pied)', s: 3, at: { plante: [[672, 655]], profil: [[520, 1345]], dos: [[850, 1348]] } },
  nav: { n: 'Tubérosité du naviculaire', s: 3, at: { plante: [[612, 445]], dos: [[806, 1318]], profil: [[485, 1322]] } },
  cuboide: { n: 'Cuboïde + cunéiforme latéral', s: 3, at: { plante: [[835, 515]], dessus: [[150, 505]], profil: [[488, 1338]] } },
  m5: { n: 'Base du 5e métatarsien', s: 3, at: { dessus: [[60, 520]], plante: [[960, 530]], profil: [[478, 1342]], dos: [[888, 1328]] } },
  calcM: { n: 'Calcanéus, processus médial', s: 3, at: { plante: [[752, 170]], profil: [[420, 1355]] } },
  calcL: { n: 'Calcanéus, processus latéral', s: 3, at: { plante: [[868, 170]], profil: [[425, 1355]] } },
  // orteils
  p1h: { n: 'Phalange proximale de l’hallux', s: 4, at: { dessus: [[415, 1005]], plante: [[612, 1010]], profil: [[606, 1352]] } },
  p3h: { n: 'Phalange distale de l’hallux', s: 4, at: { dessus: [[415, 1195]], plante: [[612, 1195]], profil: [[648, 1358]] } },
  p2o: { n: 'Phalanges moyennes (orteils 2 à 5)', s: 4, at: { plante: [[730, 1150], [818, 1105], [886, 1050], [950, 985]], profil: [[620, 1356]] } },
  p3o: {
    n: 'Phalanges distales (orteils 2 à 5)',
    s: 4,
    at: { dessus: [[293, 1230], [200, 1195], [120, 1130], [55, 1070]], plante: [[727, 1235], [821, 1200], [887, 1130], [952, 1065]], profil: [[640, 1360]], face: [[80, 1358]] },
  },
  extO: { n: 'Tendons extenseurs des orteils 2 à 4', s: 4, at: { dessus: [[290, 1050], [208, 1025], [138, 985]], profil: [[612, 1345]] } },
  p1v: { n: 'Phalange proximale du 5e orteil', s: 4, at: { plante: [[942, 905]], dessus: [[72, 905]], profil: [[600, 1356]] } },
} satisfies Record<string, Landmark>;
export type LmId = keyof typeof LM;
export const lm = (id: LmId): Landmark => LM[id];

/* ------------------------------------------------------------------ mouvements */
export type MoveId =
  | 'hf' | 'he' | 'abd' | 'add' | 'ri' | 're' | 'kf' | 'ke' | 'kri' | 'kre'
  | 'df' | 'pf' | 'inv' | 'ev' | 'eh' | 'eo' | 'fh' | 'fo' | 'f5' | 'ah' | 'a5';
export const MOVES: Record<MoveId, string> = {
  hf: 'Flexion de hanche',
  he: 'Extension de hanche',
  abd: 'Abduction de hanche',
  add: 'Adduction de hanche',
  ri: 'Rotation interne de hanche',
  re: 'Rotation externe de hanche',
  kf: 'Flexion du genou',
  ke: 'Extension du genou',
  kri: 'Rotation interne du genou fléchi',
  kre: 'Rotation externe du genou fléchi',
  df: 'Flexion dorsale',
  pf: 'Flexion plantaire',
  inv: 'Inversion',
  ev: 'Éversion',
  eh: 'Extension de l’hallux',
  eo: 'Extension des orteils',
  fh: 'Flexion de l’hallux',
  fo: 'Flexion des orteils 2 à 5',
  f5: 'Flexion du 5e orteil',
  ah: 'Abduction de l’hallux',
  a5: 'Abduction du 5e orteil',
};

/* ------------------------------------------------------------------ loges */
export type LogeId = 'fesse' | 'avant' | 'dedans' | 'arriere' | 'jav' | 'jlat' | 'jar' | 'dos' | 'plante';
export const LOGES: { id: LogeId; n: string; nerf: string; c: string }[] = [
  { id: 'fesse', n: 'Fesse', nerf: 'Nerfs glutéaux', c: 'var(--p4)' },
  { id: 'avant', n: 'Cuisse, devant', nerf: 'Nerf fémoral', c: 'var(--p6)' },
  { id: 'dedans', n: 'Cuisse, dedans', nerf: 'Nerf obturateur', c: 'var(--p1)' },
  { id: 'arriere', n: 'Cuisse, derrière', nerf: 'Nerf sciatique', c: 'var(--p2)' },
  { id: 'jav', n: 'Jambe, devant', nerf: 'Nerf fibulaire profond', c: 'var(--p5)' },
  { id: 'jlat', n: 'Jambe, dehors', nerf: 'Nerf fibulaire superficiel', c: 'var(--p7)' },
  { id: 'jar', n: 'Jambe, derrière', nerf: 'Nerf tibial', c: 'var(--p3)' },
  { id: 'dos', n: 'Dos du pied', nerf: 'Nerf fibulaire profond', c: 'var(--p8)' },
  { id: 'plante', n: 'Plante du pied', nerf: 'Nerfs plantaires', c: 'var(--p4)' },
];

/* ------------------------------------------------------------------ muscles */
type Via = [number, number, Seg];
interface Def {
  q: number;
  loge: LogeId;
  /** vue de l'origine / vue de la terminaison (différentes quand le tendon finit sous ou sur le pied) */
  v: ViewId;
  vt?: ViewId;
  o: LmId[];
  t: LmId[];
  via?: Partial<Record<ViewId, Via[]>>;
  /** repères à ne pas proposer comme leurres (en partie vrais) */
  no?: LmId[];
  mv: MoveId[];
  /** actions secondaires du cours : jamais proposées comme fausses */
  also?: MoveId[];
  tip: string;
}
export interface Muscle extends Def {
  name: string;
  oTxt: string;
  tTxt: string;
  nerf: string;
  act: string;
}

const DEFS: Def[] = [
  // Fesse
  { q: 5, loge: 'fesse', v: 'dos', o: ['aile'], t: ['gt'], no: ['iliumPost'], mv: ['abd'], also: ['ri', 're'], tip: 'Il tient ton bassin quand tu es sur **un seul pied**. S’il lâche, le bassin tombe : c’est le signe de Trendelenburg.' },
  { q: 6, loge: 'fesse', v: 'dos', o: ['iliumPost'], t: ['tubGlut'], no: ['sacrum', 'aile'], mv: ['he', 're'], tip: 'Le muscle de l’**escalier** : il est derrière, donc il tire la cuisse en arrière.' },
  { q: 15, loge: 'fesse', v: 'face', o: ['eias'], t: ['gerdy'], via: { face: [[84, 260, 1], [108, 600, 1]], profil: [[470, 300, 1], [470, 700, 1]] }, no: ['condLat'], mv: ['hf', 'abd', 'ri'], tip: 'Même départ que le sartorius (**EIAS**), mais lui file **dehors**, jusqu’à **Gerdy**.' },
  { q: 9, loge: 'fesse', v: 'dos', o: ['sacrum'], t: ['gt'], no: ['iliumPost'], mv: ['re'], also: ['abd'], tip: 'Un pont **sacrum → grand trochanter**. Le nerf sciatique sort juste dessous.' },
  // Cuisse, devant
  { q: 10, loge: 'avant', v: 'face', o: ['lombaires', 'fosse'], t: ['pt'], via: { face: [[190, 215, 0]], profil: [[492, 225, 0]] }, mv: ['hf'], also: ['re'], tip: '**Petit trochanter = psoas.** C’est le seul de la liste qui finit là.' },
  { q: 11, loge: 'avant', v: 'face', o: ['eias'], t: ['oie'], via: { face: [[150, 330, 1], [215, 620, 1], [242, 775, 1]], profil: [[500, 340, 1], [470, 640, 1], [448, 780, 1]] }, mv: ['hf', 'abd', 're', 'kf'], tip: 'Le **tailleur** : assis en tailleur, tu fais ses 4 actions d’un coup (hanche pliée, écartée, tournée dehors, genou plié).' },
  { q: 12, loge: 'avant', v: 'face', o: ['eiai'], t: ['tubTib', 'patella'], no: ['eias'], via: { profil: [[515, 480, 1]] }, mv: ['ke', 'hf'], tip: 'Le seul du quadriceps qui **passe la hanche**. Donc il fait 2 choses : c’est le geste du **shoot**.' },
  { q: 25, loge: 'avant', v: 'face', o: ['apre'], t: ['patella'], via: { face: [[200, 660, 1]] }, no: ['tubTib'], mv: ['ke'], tip: 'La **goutte d’eau** en dedans, au-dessus du genou. Comme les autres vastes, il part de la ligne âpre.' },
  { q: 26, loge: 'avant', v: 'face', o: ['gt', 'apre'], t: ['patella'], via: { face: [[118, 610, 1]] }, no: ['tubTib'], mv: ['ke'], tip: 'Latéral = **dehors** : il part du grand trochanter, le repère du dehors.' },
  // Cuisse, dedans
  { q: 13, loge: 'dedans', v: 'face', o: ['pubis'], t: ['apre'], mv: ['add'], also: ['hf'], tip: 'La **corde de l’aine**. Il part du pubis et tire le fémur vers le milieu.' },
  { q: 14, loge: 'dedans', v: 'face', o: ['pubis'], t: ['oie'], via: { face: [[256, 560, 1], [240, 780, 1]], profil: [[470, 560, 1], [447, 790, 1]] }, mv: ['add', 'kf', 'kri'], tip: 'Même départ que le long adducteur, mais lui **passe le genou** jusqu’à la **patte d’oie**. Donc il plie aussi le genou.' },
  // Cuisse, derrière
  { q: 20, loge: 'arriere', v: 'dos', o: ['ischion', 'apre'], t: ['fibTete'], via: { dos: [[886, 700, 1]], face: [[126, 700, 1]], profil: [[415, 740, 1]] }, mv: ['he', 'kf', 'kre'], tip: 'Le seul ischio-jambier **dehors** : il finit sur la **fibula** et tourne le genou vers l’**extérieur**.' },
  { q: 21, loge: 'arriere', v: 'dos', o: ['ischion'], t: ['oie'], via: { dos: [[785, 600, 1], [776, 790, 1]], face: [[232, 600, 1], [240, 780, 1]], profil: [[412, 740, 1]] }, no: ['condMedTib'], mv: ['he', 'kf', 'kri'], tip: '**T**endineux → pa**TT**e d’oie. Patte d’oie = **SGS** : Sartorius, Gracile, Semi-tendineux.' },
  { q: 22, loge: 'arriere', v: 'dos', o: ['ischion'], t: ['condMedTib'], via: { dos: [[800, 620, 1]], profil: [[412, 740, 1]] }, mv: ['he', 'kf', 'kri'], tip: 'Il s’arrête **plus haut** que le semi-tendineux : derrière le plateau tibial, **pas** à la patte d’oie.' },
  // Jambe, devant
  { q: 42, loge: 'jav', v: 'face', vt: 'dessus', o: ['tibLat', 'condLat'], t: ['cun1'], via: { face: [[182, 1240, 2]], profil: [[480, 1262, 2]], dessus: [[325, 290, 3]] }, no: ['gerdy', 'tubTib', 'fibTete'], mv: ['df', 'inv'], tip: 'Il passe devant et **en dedans**. Avec le long fibulaire, il finit sur le **M1** : à deux ils font un étrier.' },
  { q: 43, loge: 'jav', v: 'face', vt: 'dessus', o: ['fibMed'], t: ['p3h'], via: { face: [[172, 1240, 2]], profil: [[478, 1265, 2], [560, 1318, 3]], dessus: [[275, 290, 3], [345, 640, 3], [405, 930, 3]] }, mv: ['eh', 'df'], tip: '**Long = va jusqu’au bout** : phalange distale. Il part de la fibula, au milieu.' },
  { q: 44, loge: 'jav', v: 'face', vt: 'dessus', o: ['condLat', 'fibMed'], t: ['p3o'], via: { face: [[160, 1245, 2]], profil: [[474, 1268, 2], [550, 1322, 3]], dessus: [[205, 300, 3], [205, 620, 3]] }, no: ['gerdy', 'fibTete', 'tubTib', 'tibLat', 'extO'], mv: ['eo', 'df', 'ev'], tip: '4 tendons en éventail. Il passe **dehors**, donc il fait l’**éversion** (le tibial antérieur, dedans, fait l’inversion).' },
  // Jambe, dehors
  { q: 50, loge: 'jlat', v: 'profil', vt: 'plante', o: ['fibLatHaut', 'fibTete'], t: ['m1plante'], via: { profil: [[414, 1285, 2], [450, 1345, 3]], dos: [[874, 1290, 2]], plante: [[918, 330, 3], [905, 470, 3]] }, mv: ['ev', 'pf'], tip: 'Le **Long** fait le **long** voyage : il traverse **sous le pied**, de dehors à dedans, jusqu’au M1.' },
  { q: 51, loge: 'jlat', v: 'profil', vt: 'plante', o: ['fibLatBas'], t: ['m5'], via: { profil: [[416, 1285, 2]], dos: [[874, 1290, 2]], plante: [[918, 330, 3]] }, mv: ['ev', 'pf'], tip: 'Le **Court** s’arrête au plus court : **base du M5**. Il part plus bas que le long.' },
  // Jambe, derrière
  { q: 23, loge: 'jar', v: 'dos', o: ['condM', 'condL'], t: ['calc'], via: { dos: [[830, 1080, 2], [826, 1260, 2]], profil: [[412, 1000, 2], [402, 1260, 2]] }, mv: ['pf', 'kf'], tip: 'Il part **au-dessus** du genou : il croise 2 articulations, donc il plie aussi le genou.' },
  { q: 48, loge: 'jar', v: 'dos', o: ['fibTete', 'ligneSol'], t: ['calc'], via: { dos: [[836, 1100, 2], [826, 1260, 2]], profil: [[415, 1050, 2], [402, 1260, 2]] }, no: ['tibPost', 'fibPost', 'fibLatHaut'], mv: ['pf'], tip: 'Il part **sous** le genou : il ne le plie pas. C’est pour ça qu’on le teste **genou fléchi**.' },
  { q: 47, loge: 'jar', v: 'dos', vt: 'plante', o: ['membrane', 'tibPost', 'fibPost'], t: ['nav'], via: { dos: [[806, 1262, 2]], profil: [[440, 1290, 2]], plante: [[655, 190, 3]] }, no: ['ligneSol'], mv: ['inv', 'pf'], tip: 'Le **hamac** de l’arche : derrière la malléole médiale, puis il s’accroche au **naviculaire**.' },
  { q: 52, loge: 'jar', v: 'dos', vt: 'plante', o: ['tibPost'], t: ['p3o'], via: { dos: [[804, 1262, 2]], profil: [[438, 1290, 2], [540, 1350, 3]], plante: [[668, 190, 3], [715, 430, 3], [800, 700, 3]] }, no: ['ligneSol'], mv: ['fo', 'pf', 'inv'], also: ['f5'], tip: 'Ça se **croise** : le **tibia** (dedans) donne les **petits orteils**, la fibula (dehors) donne le gros.' },
  { q: 53, loge: 'jar', v: 'dos', vt: 'plante', o: ['fibPost'], t: ['p3h'], via: { dos: [[818, 1262, 2]], profil: [[432, 1290, 2], [540, 1350, 3]], plante: [[700, 190, 3], [690, 420, 3], [655, 900, 3]] }, mv: ['fh'], also: ['pf', 'inv'], tip: 'Ça se **croise** : il part de la **fibula** (dehors) et finit sur le **gros orteil** (dedans). C’est lui qui te propulse.' },
  // Dos du pied
  { q: 45, loge: 'dos', v: 'dessus', o: ['sinus'], t: ['p1h'], via: { dessus: [[300, 700, 3]], profil: [[540, 1325, 3]] }, no: ['cuboide'], mv: ['eh'], tip: '**Court = s’arrête avant** : phalange **proximale**. Le long, lui, va jusqu’à la distale.' },
  { q: 46, loge: 'dos', v: 'dessus', o: ['sinus'], t: ['extO'], via: { dessus: [[190, 640, 3]], profil: [[540, 1325, 3]] }, no: ['cuboide', 'p3o'], mv: ['eo'], tip: 'La petite boule molle devant la malléole latérale. Même départ que celui de l’hallux : le **sinus du tarse**.' },
  // Plante
  { q: 54, loge: 'plante', v: 'plante', o: ['calcM'], t: ['p2o'], via: { plante: [[785, 640, 3]], profil: [[540, 1350, 3]] }, mv: ['fo'], also: ['f5'], tip: '**Court = s’arrête avant** : phalange **moyenne**. Le long fléchisseur continue jusqu’à la distale.' },
  { q: 55, loge: 'plante', v: 'plante', o: ['cuboide'], t: ['p1h'], via: { plante: [[655, 900, 3]], profil: [[550, 1350, 3]] }, mv: ['fh'], tip: 'C’est lui qui contient les **2 sésamoïdes** sous la tête du M1.' },
  { q: 58, loge: 'plante', v: 'plante', o: ['calcM'], t: ['p1h'], via: { plante: [[628, 440, 3], [585, 880, 3]] }, mv: ['ah'], also: ['fh'], tip: 'Tout le **bord du dedans**, du talon au gros orteil. Il l’écarte et tient l’arche.' },
  { q: 56, loge: 'plante', v: 'plante', o: ['calcL'], t: ['p1v'], via: { plante: [[955, 480, 3], [972, 820, 3]] }, mv: ['a5', 'f5'], also: ['fo'], tip: 'Le jumeau, côté **dehors** : du talon au petit orteil.' },
  { q: 57, loge: 'plante', v: 'plante', o: ['m5'], t: ['p1v'], mv: ['f5'], also: ['fo'], tip: 'Il ne quitte pas le 5e rayon : il part du **M5**, il finit sur le **5e orteil**.' },
];

const strip = (s: string) => s.replace(/\*\*/g, '');
const ANAT = new Map((anatData.items as { q: number; name: string; o: string; t: string; nerf: string; act: string }[]).map((x) => [x.q, x]));
export const MUSCLES: Muscle[] = DEFS.map((d) => {
  const a = ANAT.get(d.q)!;
  return { ...d, name: a.name.replace(/ \(TFL\)$/, ''), oTxt: a.o, tTxt: a.t, nerf: a.nerf, act: a.act };
});
export const nerfShort = (m: Muscle) => strip(m.nerf).split(' (')[0].replace(/^N\. /, 'Nerf ');
export const movesTxt = (m: Muscle) => m.mv.map((x, i) => (i ? MOVES[x][0].toLowerCase() + MOVES[x].slice(1) : MOVES[x])).join(' + ');

/* ------------------------------------------------------------------ cadrages et leurres */
export type Box = [number, number, number, number];
export const boxFor = (v: ViewId, m?: Muscle): Box => {
  if (v === 'dessus') return [10, 10, 480, 1280];
  if (v === 'plante') return [530, 10, 480, 1280];
  const low = m ? m.loge.startsWith('j') : false;
  if (low) return v === 'face' ? [30, 715, 220, 670] : v === 'dos' ? [760, 715, 220, 670] : [370, 715, 300, 670];
  const y = m?.o.some((id) => id === 'lombaires') ? -85 : 20;
  // muscles qui restent autour de la hanche : on zoome
  if (m && [...m.o, ...m.t].every((id) => (lm(id).at[v]?.[0][1] ?? 999) < 400)) return v === 'face' ? [40, y, 290, 560 - y] : [680, y, 280, 540];
  return v === 'face' ? [40, y, 290, 920 - y] : v === 'dos' ? [680, y, 280, 920 - y] : [330, y, 230, 920 - y];
};
const inBox = ([x, y]: Pt, b: Box) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
export const shuffle = <T,>(a: T[]): T[] => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

/** Repères à proposer dans la vue v : les vrais + des leurres assez éloignés pour être touchés au doigt. */
export function dotsFor(m: Muscle, v: ViewId, n = 7): LmId[] {
  const b = boxFor(v, m);
  const gap = b[3] / 17;
  const pts = (id: LmId) => lm(id).at[v] ?? [];
  const truth = [...m.o, ...m.t].filter((id) => pts(id).some((p) => inBox(p, b)));
  const out = [...truth];
  for (const id of shuffle(Object.keys(LM) as LmId[])) {
    if (out.length >= n) break;
    if (out.includes(id) || m.no?.includes(id) || !pts(id).length || !pts(id).every((p) => inBox(p, b))) continue;
    if (out.some((o) => pts(o).some((p) => pts(id).some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < gap)))) continue;
    out.push(id);
  }
  return out;
}

/** Muscle de jambe ou de pied (sinon hanche / cuisse) : les leurres viennent du même étage. */
const isLow = (m: Muscle) => !['fesse', 'avant', 'dedans', 'arriere'].includes(m.loge);
const isFoot = (m: Muscle) => m.loge === 'dos' || m.loge === 'plante';
const pick = (right: string, pool: string[], n = 3) => shuffle([right, ...shuffle([...new Set(pool)].filter((x) => x !== right)).slice(0, n)]);
/** 4 actions : chaque leurre contient au moins un mouvement que le muscle ne fait pas. */
export function actionOptions(m: Muscle): string[] {
  const ok = new Set([...m.mv, ...(m.also ?? [])]);
  const pool = MUSCLES.filter((x) => isLow(x) === isLow(m) && isFoot(x) === isFoot(m) && x.mv.some((k) => !ok.has(k)));
  return pick(movesTxt(m), pool.map(movesTxt));
}
export const nameOptions = (m: Muscle) => {
  const near = shuffle(MUSCLES.filter((x) => x !== m && x.loge === m.loge)).slice(0, 2);
  const far = shuffle(MUSCLES.filter((x) => isLow(x) === isLow(m) && x.loge !== m.loge));
  return shuffle([m, ...[...near, ...far].slice(0, 3)]).map((x) => x.name);
};
export const nerfOptions = (m: Muscle) => {
  const right = nerfShort(m);
  return pick(right, MUSCLES.filter((x) => isLow(x) === isLow(m)).map(nerfShort).filter((x) => !(right === 'Nerf sciatique' && x === 'Nerf tibial')));
};

/** Carrefours : les points où plusieurs muscles se retrouvent (à apprendre en premier). */
export const HUBS = (Object.keys(LM) as LmId[])
  .map((id) => ({ id, ms: MUSCLES.filter((m) => m.o.includes(id) || m.t.includes(id)) }))
  .filter((h) => h.ms.length > 1 && !['fibMed', 'condLat', 'tibPost', 'fibPost'].includes(h.id))
  .sort((a, b) => b.ms.length - a.ms.length);
