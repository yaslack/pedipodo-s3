// Mini-rendu Markdown pour les fiches matière : paragraphes, ### sous-titres, listes (2 niveaux),
// listes numérotées, tableaux, encadrés (> **En bref** / **Piège** / **Le prof demande** / **Astuce** / **Exemple**),
// **gras**, *italique*.
import React from 'react';
import { AlertCircle, GraduationCap, Info, Lightbulb, Sparkles, Stethoscope } from 'lucide-react';

const inline = (text: string, key = 0): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    out.push(t.startsWith('**') ? <strong key={`${key}-${i++}`}>{t.slice(2, -2)}</strong> : <em key={`${key}-${i++}`}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

const CALLOUT: { re: RegExp; cls: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { re: /^en bref/i, cls: 'key', icon: Sparkles },
  { re: /^(piège|attention|ne pas confondre)/i, cls: 'trap', icon: AlertCircle },
  { re: /^(le prof demande|annales?|à l'examen|tombe|le jury|à l'oral|pour l'oral)/i, cls: 'exam', icon: GraduationCap },
  { re: /^(astuce|mnémo|moyen mnémo|pour retenir|retiens)/i, cls: 'mnemonic', icon: Lightbulb },
  { re: /^(exemple|concrètement|en pratique|au cabinet|cas)/i, cls: 'clinical', icon: Stethoscope },
];

const Callout: React.FC<{ lines: string[] }> = ({ lines }) => {
  const first = lines[0] ?? '';
  const m = first.match(/^\*\*([^*]+)\*\*\s*:?\s*(.*)$/);
  const label = m ? m[1].trim() : '';
  const kind = CALLOUT.find((c) => c.re.test(label));
  const Ic = kind?.icon ?? Info;
  const body = m ? [m[2], ...lines.slice(1)] : lines;
  return (
    <div className={`callout ${kind?.cls ?? 'note'}`}>
      {label && (
        <b>
          <Ic size={16} /> {label}
        </b>
      )}
      <Blocks src={body.join('\n')} compact />
    </div>
  );
};

type ListItem = { text: string; sub: string[] };

const Blocks: React.FC<{ src: string; compact?: boolean }> = ({ src, compact }) => {
  const lines = src.split('\n');
  const out: React.ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    // sous-titre
    const h = line.match(/^(#{3,4})\s+(.*)$/);
    if (h) {
      out.push(h[1].length === 3 ? <h3 key={k++}>{inline(h[2])}</h3> : <h4 key={k++}>{inline(h[2])}</h4>);
      i++;
      continue;
    }
    // encadré
    if (/^>/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(<Callout key={k++} lines={buf} />);
      continue;
    }
    // tableau
    if (/^\|/.test(line)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\|/.test(lines[i])) {
        const cells = lines[i]
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      out.push(
        <div key={k++} className="sh-table fm-table">
          <table>
            <thead>
              <tr>
                {head.map((c, j) => (
                  <th key={j}>{inline(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, j) => (
                    <td key={j}>{inline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }
    // listes
    const isUl = /^[-*]\s+/.test(line);
    const isOl = /^\d+[.)]\s+/.test(line);
    if (isUl || isOl) {
      const items: ListItem[] = [];
      while (i < lines.length) {
        const l = lines[i];
        if ((isUl && /^[-*]\s+/.test(l)) || (isOl && /^\d+[.)]\s+/.test(l))) {
          items.push({ text: l.replace(/^([-*]|\d+[.)])\s+/, ''), sub: [] });
          i++;
        } else if (/^\s{2,}[-*]\s+/.test(l) && items.length) {
          items[items.length - 1].sub.push(l.replace(/^\s+[-*]\s+/, ''));
          i++;
        } else if (/^\s{2,}\S/.test(l) && items.length) {
          const it = items[items.length - 1];
          it.text += ' ' + l.trim();
          i++;
        } else break;
      }
      const Tag = isOl ? 'ol' : 'ul';
      out.push(
        <Tag key={k++}>
          {items.map((it, j) => (
            <li key={j}>
              {inline(it.text, j)}
              {it.sub.length > 0 && (
                <ul>
                  {it.sub.map((s, si) => (
                    <li key={si}>{inline(s, si)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </Tag>
      );
      continue;
    }
    // paragraphe (dans un encadré : une ligne = un paragraphe, plus aéré)
    if (compact) {
      out.push(<p key={k++}>{inline(line.trim())}</p>);
      i++;
      continue;
    }
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{3,4}\s|>|\||[-*]\s|\d+[.)]\s)/.test(lines[i])) buf.push(lines[i++].trim());
    out.push(<p key={k++}>{inline(buf.join(' '))}</p>);
  }
  return compact ? <>{out}</> : <div className="fiche-md">{out}</div>;
};

export const FicheMd: React.FC<{ src: string }> = ({ src }) => <Blocks src={src} />;
