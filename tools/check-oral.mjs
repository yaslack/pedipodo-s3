// Vérifie src/data/pedi/oral.ts : les 25 sujets du livret, 8 points chacun, mots sans ambiguïté.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const out = await build({ entryPoints: ['src/data/pedi/oral.ts'], bundle: true, write: false, format: 'esm' });
const { FAMILLES, PLAN, SUJETS, phrases } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const fiches = JSON.parse(readFileSync('src/data/pedi/index.json')).fiches.map((f) => f.id);
const scenes = readFileSync('src/components/ExpressVis.tsx', 'utf8');

assert.equal(PLAN.length, 8);
assert.deepEqual(SUJETS.map((s) => s.id).sort(), [...fiches].sort(), 'les 25 sujets, une fois chacun');
let own = 0;
for (const s of SUJETS) {
  assert.equal(new Set(s.mots).size, 5, `${s.id} : 5 mots`);
  for (let n = 1; n <= 8; n++) {
    const p = phrases(s, n);
    assert(p.own || p.base, `${s.id} : point ${n} vide`);
    if (p.own) own++;
  }
  for (const n of s.seul ?? []) assert(s.dit[n], `${s.id} : point ${n} seul mais vide`);
  if (s.v[0] === 'x') assert(new RegExp(`^  ${s.v[1]}:`, 'm').test(scenes), `scène ${s.v[1]} absente`);
}
for (const f of FAMILLES) {
  const mots = f.sujets.flatMap((s) => s.mots);
  assert.equal(new Set(mots).size, mots.length, `${f.id} : mot en double`);
  // un mot ne doit pas être mis en avant par un autre sujet de la même famille
  for (const s of f.sujets)
    for (const o of f.sujets)
      if (s !== o) for (const m of s.mots) assert(!Object.values(o.dit).some((t) => t.toLowerCase().includes(m.toLowerCase())), `${f.id} : « ${m} » (${s.id}) est aussi dans ${o.id}`);
}
const txt = JSON.stringify([PLAN, FAMILLES]);
for (const t of txt.match(/"[^"]*"/g)) assert.equal(t.split('**').length % 2, 1, `gras mal fermé : ${t}`);
console.log(`OK : ${SUJETS.length} sujets, ${FAMILLES.length} familles, ${own} phrases propres`);
