// Fiches « une par matière » : un fichier Markdown par UE (src/data/fiches/<ueId>.md),
// découpé en chapitres (un par cours). Format :
//
//   # Titre de la fiche
//   Intro (comment se passe l'examen, ce qui tombe le plus…)
//
//   ## Titre du cours {#id-du-chapitre}
//   @ Pr Untel · 12 min · prioritaire
//   > **En bref** Trois lignes pour comprendre le cours.
//   Texte explicatif, ### sous-titres, listes, tableaux, > **Piège** …
//
// Le loader (data/index.ts) remplace ue.sheets par ces chapitres : l'accueil, la recherche
// et les missions continuent de fonctionner sans changement.

export interface FicheChapter {
  id: string;
  title: string;
  teacher?: string;
  minutes: number;
  priority: 'high' | 'medium';
  brief: string;
  md: string;
}

export interface UEFiche {
  title: string;
  intro: string;
  chapters: FicheChapter[];
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

/** Texte brut (pour la recherche et le résumé). */
export const plain = (md: string) =>
  md
    .replace(/^#+\s*/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\*\*|__|\*|`|==/g, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function parseFiche(src: string): UEFiche {
  const lines = src.replace(/\r/g, '').split('\n');
  let title = '';
  const intro: string[] = [];
  const chapters: FicheChapter[] = [];
  let cur: { head: string; meta: string; body: string[] } | null = null;

  const flush = () => {
    if (!cur) return;
    const m = cur.head.match(/^(.*?)\s*\{#([\w-]+)\}\s*$/);
    const t = (m ? m[1] : cur.head).trim();
    const id = m ? m[2] : slug(t);
    const meta = cur.meta.split('·').map((x) => x.trim());
    const minMeta = meta.find((x) => /^\d+\s*min$/.test(x));
    const teacher = meta.find((x) => x && x !== minMeta && x !== 'prioritaire');
    const md = cur.body.join('\n').trim();
    const briefM = md.match(/^>\s*\*\*En bref\*\*\s*:?\s*([\s\S]*?)(?:\n(?!>)|$)/m);
    const brief = briefM ? plain(briefM[1]) : plain(md).slice(0, 180);
    const words = plain(md).split(' ').length;
    chapters.push({
      id,
      title: t,
      teacher,
      minutes: minMeta ? parseInt(minMeta, 10) : Math.max(3, Math.round(words / 180)),
      priority: meta.includes('prioritaire') ? 'high' : 'medium',
      brief,
      md,
    });
    cur = null;
  };

  for (const line of lines) {
    if (/^#\s/.test(line) && !title && !cur) {
      title = line.replace(/^#\s+/, '').trim();
    } else if (/^##\s/.test(line)) {
      flush();
      cur = { head: line.replace(/^##\s+/, ''), meta: '', body: [] };
    } else if (cur && !cur.meta && !cur.body.some((l) => l.trim()) && /^@\s/.test(line)) {
      cur.meta = line.replace(/^@\s+/, '');
    } else if (cur) {
      cur.body.push(line);
    } else {
      intro.push(line);
    }
  }
  flush();
  return { title, intro: intro.join('\n').trim(), chapters };
}
