// Génère src/theme.css : remappe les palettes Tailwind pour obtenir le style RemPodo
// (crème chaud en clair, prune sombre en sombre, couleur principale corail à la place du teal).
// Usage : node tools/gen-theme.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const css = fs.readFileSync(path.join(root, 'node_modules/tailwindcss/theme.css'), 'utf8');
const pal = {};
for (const m of css.matchAll(/--color-([a-z]+)-(\d+):\s*([^;]+);/g)) {
  (pal[m[1]] ||= {})[m[2]] = m[3].trim();
}
const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

// Corail RemPodo (#EF4F63) : on reprend la palette rose en tirant la teinte vers l'orange.
const coral = Object.fromEntries(
  STEPS.map((s) => [s, pal.rose[s].replace(/oklch\(([^ ]+) ([^ ]+) ([^ )]+)\)/, (_, l, c) => `oklch(${l} ${c} 14)`)])
);

const SLATE_DARK = {
  50: '#F5F0FA', 100: '#ECE6F3', 200: '#DDD5E8', 300: '#C9BFD6', 400: '#A99EB8', 500: '#80769A',
  600: '#5C5373', 700: '#433B55', 800: '#332D42', 900: '#211D2B', 950: '#16131D',
};
const SLATE_LIGHT = {
  50: '#1D1724', 100: '#2A2233', 200: '#3D3446', 300: '#574C5F', 400: '#84768A', 500: '#A3949F',
  600: '#C9B8AA', 700: '#E5D0BC', 800: '#F0E2D4', 900: '#FFFFFF', 950: '#FFF6EE',
};
// En clair, les teintes pâles (texte sur fond sombre) deviennent foncées et inversement.
const LIGHT_SWAP = {
  50: '900', 100: '800', 200: '800', 300: '700', 400: '600', 500: '500',
  600: '600', 700: '700', 800: '200', 900: '100', 950: '50',
};
const HUES = Object.keys(pal).filter((h) => !['slate', 'gray', 'zinc', 'neutral', 'stone', 'teal'].includes(h));

const vars = (scale, name) => STEPS.map((s) => `  --color-${name}-${s}: ${scale[s]};`).join('\n');

let out = `/* Généré par tools/gen-theme.mjs — ne pas éditer à la main. */\n\n`;
out += `:root, [data-theme="dark"] {\n  --ink: #F5F0FA;\n  --app-bg: #16131D;\n${vars(SLATE_DARK, 'slate')}\n${vars(coral, 'teal')}\n}\n\n`;
out += `[data-theme="light"] {\n  --ink: #2A2233;\n  --app-bg: #FFF6EE;\n${vars(SLATE_LIGHT, 'slate')}\n`;
out += vars(Object.fromEntries(STEPS.map((s) => [s, coral[LIGHT_SWAP[s]]])), 'teal') + '\n';
for (const h of HUES) {
  out += vars(Object.fromEntries(STEPS.map((s) => [s, pal[h][LIGHT_SWAP[s]]])), h) + '\n';
}
out += `}\n`;
fs.writeFileSync(path.join(root, 'src/theme.css'), out);
console.log('src/theme.css écrit');
