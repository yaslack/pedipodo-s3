// Vérifie les os à palper : liste complète, points dans le cadre, 4 réponses distinctes. node tools/check-os.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
const out = await build({ entryPoints: ['src/data/pedi/os.ts'], bundle: true, format: 'esm', write: false });
const { OS, CADRES, dotsForOs, optionsOs } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const items = JSON.parse(readFileSync('src/data/pedi/anat.json', 'utf8')).items;
assert.deepEqual(OS.map((o) => o.q).sort((a, b) => a - b), items.filter((i) => i.kind !== 'muscle').map((i) => i.q).sort((a, b) => a - b), 'os manquant ou en trop');
for (const o of OS) {
  const { v, box: b } = CADRES[o.c];
  const inBox = ([x, y]) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
  assert(o.at[v]?.length, `${o.name} : pas de point dans la vue ${v}`);
  assert([...o.at[v], ...o.doigt].every(inBox), `${o.name} : hors cadre`);
  assert(o.ms.every((q) => items.find((i) => i.q === q)?.kind === 'muscle'), `${o.name} : muscle inconnu`);
  for (let i = 0; i < 40; i++) {
    const d = dotsForOs(o);
    assert(d.length >= 4 && d.some((x) => x.id === `os${o.q}`), `${o.name} : ${d.length} points`);
    for (const k of ['name', 'geste', 'att']) {
      const x = optionsOs(o, k);
      assert(x.length === 4 && new Set(x).size === 4 && x.includes(o[k]), `${o.name} : choix ${x}`);
    }
  }
}
console.log(`OK : ${OS.length} os et tendons`);
