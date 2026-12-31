// Os et tendons à palper, « le doigt dessus ». Position, vérification et insertions viennent d'anat.json :
// ici, uniquement les coordonnées, le trajet du doigt et les versions courtes pour le jeu.
import anatData from './anat.json';
import { Box, LmId, Pt, ViewId, lm, shuffle } from './muscles';

export type ZoneId = 'bassin' | 'genou' | 'cheville' | 'pied';
export const ZONES: { id: ZoneId; n: string; c: string; v: CadreId }[] = [
  { id: 'bassin', n: 'Bassin et hanche', c: 'var(--p4)', v: 'hf' },
  { id: 'genou', n: 'Genou', c: 'var(--p6)', v: 'gf' },
  { id: 'cheville', n: 'Cheville et talon', c: 'var(--p1)', v: 'cp' },
  { id: 'pied', n: 'Pied', c: 'var(--p3)', v: 'd' },
];
/** Cadrages serrés sur la zone à palper. */
export const CADRES = {
  hf: { v: 'face', box: [40, -10, 300, 340] },
  hd: { v: 'dos', box: [675, -10, 300, 340] },
  hp: { v: 'profil', box: [320, -40, 240, 370] },
  gf: { v: 'face', box: [70, 715, 220, 215] },
  gp: { v: 'profil', box: [395, 715, 140, 200] },
  cf: { v: 'face', box: [40, 1190, 215, 200] },
  cd: { v: 'dos', box: [765, 1180, 205, 205] },
  cp: { v: 'profil', box: [370, 1190, 300, 190] },
  d: { v: 'dessus', box: [10, 10, 480, 1280] },
  p: { v: 'plante', box: [530, 10, 480, 1280] },
} satisfies Record<string, { v: ViewId; box: Box }>;
export type CadreId = keyof typeof CADRES;

interface Def {
  q: number;
  z: ZoneId;
  c: CadreId;
  at: Partial<Record<ViewId, Pt[]>>;
  /** trajet du doigt, dans la vue du cadre */
  doigt: Pt[];
  /** le geste, sans dire le nom de l'os */
  geste: string;
  /** ce qui s'y accroche, en court */
  att: string;
  /** muscles à dessiner (numéros d'anat.json) */
  ms: number[];
  /** repères dont la réponse serait en partie vraie : jamais proposés comme leurres */
  no?: number[];
  tip: string;
}
export interface Os extends Def {
  name: string;
  pos: string;
  chk: string;
  ins: string;
}

const DEFS: Def[] = [
  // Bassin et hanche
  { q: 3, z: 'bassin', c: 'hf', at: { face: [[106, 118]], profil: [[526, 118]] }, doigt: [[140, 42], [96, 62], [92, 88], [106, 118]], geste: 'Suivre le haut du bassin vers l’avant, jusqu’à la pointe la plus en avant.', att: 'Sartorius et TFL', ms: [11, 15], no: [2], tip: '**A** comme **A**vant. Bassin en antéversion : elle **descend**. En rétroversion : elle **monte**.' },
  { q: 1, z: 'bassin', c: 'hd', at: { dos: [[785, 114]], profil: [[360, 106]] }, doigt: [[868, 42], [818, 58], [795, 86], [785, 114]], geste: 'Sous la fossette du bas du dos, tout au bout arrière du haut du bassin.', att: 'Grand fessier', ms: [6], tip: '**P** comme **P**ostérieure : ce sont les 2 **fossettes** du bas du dos (S2). Elle fait l’**inverse** de l’EIAS : en antéversion, elle **monte**.' },
  { q: 2, z: 'bassin', c: 'hp', at: { profil: [[437, 50]], dos: [[868, 42]], face: [[140, 42]] }, doigt: [[437, -25], [437, 50]], geste: 'Mains à plat sur les flancs, descendre jusqu’au bord de l’os.', att: 'Obliques, transverse, grand dorsal, carré des lombes', ms: [], no: [3], tip: 'Mains sur les hanches : tu es dessus. Son sommet est à hauteur de **L4-L5**. Avec les deux mains, tu vois si le bassin est **horizontal**.' },
  { q: 4, z: 'bassin', c: 'hf', at: { face: [[94, 250]], dos: [[914, 250]], profil: [[446, 252]] }, doigt: [[90, 85], [62, 170], [94, 250]], geste: 'Paume à plat sur le côté de la cuisse, une main sous le haut du bassin.', att: 'Moyen fessier, petit fessier, piriforme', ms: [5, 9], tip: 'Tourne la hanche dedans, dehors : il **roule sous ta main**. C’est le point des **fessiers**.' },
  // Genou
  { q: 16, z: 'genou', c: 'gf', at: { face: [[172, 778]], profil: [[503, 775]] }, doigt: [[235, 745], [172, 778]], geste: 'Genou tendu et relâché : la pincer entre pouce et index, et la faire bouger de côté.', att: 'Quadriceps en haut, ligament patellaire en bas', ms: [12, 25, 26], no: [17, 24], tip: 'Relâché, elle **bouge**. Quadriceps contracté, elle se **bloque**.' },
  { q: 24, z: 'genou', c: 'gf', at: { face: [[170, 826]], profil: [[498, 824]] }, doigt: [[170, 806], [170, 850], [170, 826]], geste: 'Pincer la corde tendue juste sous la rotule.', att: 'Il relie la patella au tibia', ms: [], no: [16, 17], tip: 'Une corde entre la **pointe de la patella** et la **tubérosité tibiale**. Le patient tend le genou : elle **durcit**.' },
  { q: 17, z: 'genou', c: 'gf', at: { face: [[170, 856]], profil: [[497, 845]] }, doigt: [[170, 806], [170, 856]], geste: 'Partir de la pointe de la rotule et descendre tout droit, jusqu’à la bosse.', att: 'Le ligament patellaire', ms: [12], no: [16, 24], tip: 'C’est la **bosse sous le genou**, là où tu t’appuies à genoux. Fin de l’appareil du **quadriceps**.' },
  { q: 19, z: 'genou', c: 'gf', at: { face: [[148, 822]], profil: [[478, 822]] }, doigt: [[170, 856], [148, 822]], geste: 'Partir de la bosse sous le genou et aller vers le dehors, devant le tibia.', att: 'Le tractus ilio-tibial', ms: [15], tip: '**Gerdy = TFL.** Jambe tendue en rotation interne, tu sens la bande se tendre.' },
  { q: 18, z: 'genou', c: 'gp', at: { profil: [[434, 832]], face: [[130, 834]] }, doigt: [[497, 845], [465, 842], [434, 832]], geste: 'Côté externe du genou, vers l’arrière, en suivant le tendon du biceps.', att: 'Biceps fémoral et long fibulaire', ms: [20, 50, 48], tip: 'Elle est à la même hauteur que la tubérosité tibiale. **N’appuie pas** sur le col, juste dessous : c’est le **nerf fibulaire commun**.' },
  { q: 27, z: 'genou', c: 'gf', at: { face: [[202, 866]] }, doigt: [[222, 800], [214, 835], [202, 866]], geste: 'Face interne du tibia, 3 doigts sous l’interligne du genou.', att: 'Sartorius, gracile, semi-tendineux', ms: [11, 14, 21], tip: '**SGS** : Sartorius, Gracile, Semi-tendineux. Ils ressortent quand le genou plie contre ta main.' },
  // Cheville et talon
  { q: 35, z: 'cheville', c: 'cf', at: { face: [[209, 1274]], dos: [[801, 1270]] }, doigt: [[192, 1205], [203, 1245], [209, 1274]], geste: 'Descendre le long du tibia, côté interne, jusqu’au bout.', att: 'Le ligament deltoïdien', ms: [], tip: 'Plus **haute** et plus **en avant** que l’autre. Derrière elle passent le **tibial postérieur** et le **long fléchisseur des orteils**.' },
  { q: 39, z: 'cheville', c: 'cp', at: { profil: [[425, 1296]], dos: [[862, 1298]], face: [[146, 1290]] }, doigt: [[427, 1200], [425, 1296]], geste: 'Descendre le long de la fibula, jusqu’au bout.', att: 'Le ligament collatéral latéral', ms: [], tip: 'Plus **basse** (1 cm) et plus **en arrière** que l’autre. Derrière elle passent les **2 fibulaires**.' },
  { q: 38, z: 'cheville', c: 'cp', at: { profil: [[434, 1329]], dessus: [[104, 318]] }, doigt: [[426, 1300], [434, 1329]], geste: 'Sous la malléole externe, sur le côté du calcanéus, entre 2 tendons.', att: 'Elle sépare les 2 tendons fibulaires', ms: [50, 51], no: [60, 37], tip: 'Le **court** passe **au-dessus**, le **long** passe **en dessous**. Pousse en éversion contre ta main : tu sens les 2.' },
  { q: 28, z: 'cheville', c: 'cp', at: { profil: [[460, 1298]], dessus: [[142, 370]] }, doigt: [[427, 1290], [460, 1298]], geste: 'Le creux juste devant la malléole externe.', att: 'Le court extenseur des orteils', ms: [45, 46], tip: 'Relève les orteils : une **petite boule** molle durcit sous ton doigt. C’est le **pédieux**.' },
  { q: 36, z: 'cheville', c: 'cd', at: { dos: [[812, 1312]], face: [[207, 1311]], plante: [[690, 290]] }, doigt: [[799, 1268], [812, 1312]], geste: 'Un travers de doigt sous la malléole interne.', att: 'Le long fléchisseur de l’hallux glisse dessous', ms: [53], tip: 'Une **petite étagère** du calcanéus qui porte le talus. Dessous glisse le tendon du **gros orteil**.' },
  { q: 49, z: 'cheville', c: 'cd', at: { dos: [[826, 1300]] }, doigt: [[832, 1190], [826, 1300]], geste: 'Pincer la corde entre pouce et index, du mollet au talon.', att: 'Gastrocnémien et soléaire', ms: [23, 48], tip: 'Le tendon d’**Achille**. Il se tend quand le pied pointe vers le bas. Son réflexe, c’est **S1**.' },
  { q: 40, z: 'cheville', c: 'p', at: { plante: [[752, 170]] }, doigt: [[800, 60], [752, 170]], geste: 'Sous le talon, côté interne : appuyer fort avec le pouce.', att: 'Abducteur de l’hallux, court fléchisseur des orteils, aponévrose plantaire', ms: [58, 54], no: [31, 41], tip: 'Le point qui fait mal dans la **talalgie**. **3** choses en partent : 2 muscles et l’**aponévrose plantaire**.' },
  // Pied
  { q: 29, z: 'pied', c: 'cf', at: { face: [[180, 1284]], dessus: [[275, 270]] }, doigt: [[180, 1215], [180, 1284]], geste: 'Entre les deux malléoles, devant : pointer le pied vers le bas, elle apparaît.', att: 'Aucun muscle', ms: [], tip: 'Pied pointé : elle **sort**. Pied relevé : elle se **cache** sous le tibia. Et sur le talus, **aucun muscle** ne s’accroche.' },
  { q: 30, z: 'pied', c: 'd', at: { dessus: [[295, 425]] }, doigt: [[275, 270], [295, 425]], geste: 'Un petit creux devant la poulie de la cheville, juste avant une tête ronde.', att: 'Aucun muscle', ms: [], tip: 'Dans l’ordre, d’arrière en avant : **trochlée, col, tête**. En dehors du col, il y a le **sinus du tarse**.' },
  { q: 34, z: 'pied', c: 'd', at: { dessus: [[405, 468]], plante: [[605, 440]] }, doigt: [[350, 320], [405, 468]], geste: 'La bosse qui dépasse le plus sur le bord interne, 2 à 3 cm devant la malléole.', att: 'Tibial postérieur', ms: [47], no: [33, 37, 59], tip: '**Naviculaire = tibial postérieur.** Pousse en inversion contre ta main : le tendon ressort.' },
  { q: 33, z: 'pied', c: 'd', at: { dessus: [[370, 600]], plante: [[660, 565]] }, doigt: [[405, 468], [370, 600]], geste: 'Bord interne : suivre le tendon du tibial antérieur jusqu’à son arrivée.', att: 'Tibial antérieur et long fibulaire', ms: [42, 50], no: [34, 37], tip: 'Il est **entre** le naviculaire et le 1er métatarsien. Les 2 muscles font un **étrier** sous le pied.' },
  { q: 32, z: 'pied', c: 'd', at: { dessus: [[395, 800]], plante: [[640, 790]] }, doigt: [[380, 700], [430, 900], [395, 800]], geste: 'Bord interne : longer cet os de la base à la tête, dessus et en dedans.', att: 'Tibial antérieur et long fibulaire', ms: [42, 50], no: [59, 37], tip: 'Même réponse que le cunéiforme médial : **tibial antérieur + long fibulaire**. Ils finissent à cheval sur les 2 os.' },
  { q: 31, z: 'pied', c: 'd', at: { dessus: [[415, 965]] }, doigt: [[395, 780], [415, 965]], geste: 'Longer le bord interne jusqu’au gros orteil et le bouger : l’interligne s’ouvre.', att: 'Abducteur, adducteur et court extenseur de l’hallux', ms: [45], no: [40, 41, 59], tip: 'C’est l’articulation de l’**hallux valgus**. Elle bouge quand tu plies et tends le gros orteil.' },
  { q: 41, z: 'pied', c: 'p', at: { plante: [[592, 920], [664, 920]] }, doigt: [[628, 800], [628, 920]], geste: 'Sous l’avant-pied, derrière le gros orteil : ça roule sous le pouce quand il bouge.', att: 'Court fléchisseur de l’hallux', ms: [55], no: [31, 40], tip: '**2 petits os**, pour les **2 chefs** du court fléchisseur. Le **long** fléchisseur passe **entre** les deux.' },
  { q: 59, z: 'pied', c: 'd', at: { dessus: [[265, 800]], plante: [[725, 780]] }, doigt: [[268, 690], [285, 930], [265, 800]], geste: 'Dos du pied : le plus long, sa base ne bouge presque pas.', att: '1er et 2e interosseux dorsaux', ms: [], no: [31, 32, 34], tip: 'Sa base est **coincée** entre les cunéiformes : c’est la **clé de voûte** de Lisfranc.' },
  { q: 60, z: 'pied', c: 'd', at: { dessus: [[62, 520]], plante: [[960, 530]], profil: [[478, 1345]] }, doigt: [[95, 800], [80, 660], [62, 520]], geste: 'La bosse au milieu du bord externe du pied.', att: 'Court fibulaire et 3e fibulaire', ms: [51], no: [38], tip: 'Sa bosse, c’est la **styloïde**. Le **court** fibulaire s’arrête là.' },
  { q: 37, z: 'pied', c: 'd', at: { dessus: [[160, 490]], plante: [[875, 480]], profil: [[482, 1322]] }, doigt: [[62, 520], [160, 490]], geste: 'Bord externe : juste en arrière de la bosse du milieu.', att: 'Le long fibulaire passe dessous, dans sa gouttière', ms: [50], no: [32, 33, 34, 38], tip: 'Le **long** fibulaire tourne ici, dans une **gouttière**, puis traverse sous le pied.' },
];

const ANAT = new Map((anatData.items as { q: number; name: string; pos: string; chk: string; ins: string }[]).map((x) => [x.q, x]));
export const OS: Os[] = DEFS.map((d) => {
  const a = ANAT.get(d.q)!;
  return { ...d, name: a.name.replace(' du tibia (tubercule de Gerdy)', ' (Gerdy)').replace(' (tubercule des fibulaires)', ''), pos: a.pos, chk: a.chk.split('\n\n')[0], ins: a.ins };
});
export const osByQ = (q: number) => OS.find((o) => o.q === q);

/** Point à toucher : un os de la liste (avec ses points) ou un repère des muscles. */
export interface Dot {
  id: string;
  p: Pt[];
  n: string;
}
export const dotOf = (o: Os, v: ViewId): Dot => ({ id: `os${o.q}`, p: o.at[v] ?? [], n: o.name });
const EXTRA: LmId[] = ['ischion', 'pubis', 'sacrum', 'eiai', 'pt', 'condM', 'condL', 'p1h', 'p1v'];
/** Le bon point + des leurres assez éloignés pour le doigt ; d'abord d'autres os à palper. */
export function dotsForOs(o: Os, n = 7): Dot[] {
  const { v, box: b } = CADRES[o.c];
  const gap = Math.max(b[2], b[3]) / 18;
  const out = [dotOf(o, v)];
  const extra = EXTRA.map((id) => ({ id, p: (lm(id).at[v] ?? []) as Pt[], n: lm(id).n }));
  for (const d of [...shuffle(OS).map((x) => dotOf(x, v)), ...shuffle(extra)]) {
    if (out.length >= n) break;
    if (!d.p.length || out.some((x) => x.id === d.id)) continue;
    if (!d.p.every(([x, y]) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3])) continue;
    if (out.some((x) => x.p.some((p) => d.p.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < gap)))) continue;
    out.push(d);
  }
  return shuffle(out);
}

/** 4 réponses, d'abord prises dans la même zone. */
export function optionsOs(o: Os, k: 'name' | 'geste' | 'att'): string[] {
  const pool = OS.filter((x) => x[k] !== o[k] && (k !== 'att' || !o.no?.includes(x.q)));
  const near = shuffle(pool.filter((x) => x.z === o.z));
  const far = shuffle(pool.filter((x) => x.z !== o.z));
  return shuffle([o[k], ...[...new Set([...near, ...far].map((x) => x[k]))].slice(0, 3)]);
}
