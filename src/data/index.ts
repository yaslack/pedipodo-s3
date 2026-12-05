import { UEData } from '../types/revision';
import { parseFiche } from './fiches';

const ORDER = [
  'uem-2-3',
  'uem-1-3',
  'uec-4',
  'uecp-10',
  'uec-24',
  'uec-9',
  'uec-10',
  'uec-13',
  'uecp-15',
  'uecp-31',
  'uecp-27',
];

const modules = import.meta.glob<{ default: UEData }>('./ue/*.json', { eager: true });

// Fiches « une par matière » (Markdown) : elles remplacent les anciennes fiches de l'UE.
const ficheFiles = import.meta.glob<string>('./fiches/*.md', { query: '?raw', import: 'default', eager: true });
const FICHES_MD: Record<string, string> = Object.fromEntries(
  Object.entries(ficheFiles).map(([p, src]) => [p.replace(/^.*\/|\.md$/g, ''), src])
);

const withFiche = (ue: UEData): UEData => {
  const src = FICHES_MD[ue.id];
  if (!src) return ue;
  const f = parseFiche(src);
  return {
    ...ue,
    ficheIntro: f.intro,
    sheets: f.chapters.map((c) => ({
      id: c.id,
      title: c.title,
      teacher: c.teacher,
      durationMin: c.minutes,
      priority: c.priority,
      summary: c.brief,
      sections: [],
      keyTakeaways: [],
      md: c.md,
    })),
  };
};

export const ALL_UES: UEData[] = Object.values(modules)
  .map((m) => withFiche(m.default))
  .sort((a, b) => {
    const ia = ORDER.indexOf(a.id);
    const ib = ORDER.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
