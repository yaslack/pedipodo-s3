// Vérifie src/data/express.ts : liens vers les QCM, annales toutes couvertes, dessins existants.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

const load = async (entry) => {
  const out = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm' });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
};
const { EXPRESS, ideaVFs } = await load('src/data/express.ts');
const ues = readdirSync('src/data/ue').map((f) => JSON.parse(readFileSync(`src/data/ue/${f}`)));
const scenes = readFileSync('src/components/ExpressVis.tsx', 'utf8');

let ideas = 0;
let vfs = 0;
for (const ue of ues) {
  const list = EXPRESS[ue.id];
  assert(list, `${ue.id} : pas d'express`);
  assert.equal(new Set(list.map((i) => i.k)).size, list.length, `${ue.id} : clés en double`);
  const linked = new Set(list.flatMap((i) => i.q ?? []));
  for (const id of linked) assert(ue.questions.some((q) => q.id === id), `${ue.id} : ${id} n'existe pas`);
  for (const q of ue.questions) if (q.isAnnale) assert(linked.has(q.id), `${ue.id} : annale ${q.id} sans idée (${q.question.slice(0, 60)})`);
  for (const i of list) {
    const pool = ideaVFs(ue, i);
    assert(pool.length >= 2, `${ue.id}/${i.k} : ${pool.length} vrai/faux`);
    assert(pool.every((v) => v.txt && v.why), `${ue.id}/${i.k} : vrai/faux incomplet`);
    assert.equal(new Set(pool.map((v) => v.id)).size, pool.length, `${ue.id}/${i.k} : ids en double`);
    if (i.v[0] === 'x') assert(new RegExp(`^  ${i.v[1]}:`, 'm').test(scenes), `scène ${i.v[1]} absente`);
    for (const s of [i.t, i.p, i.tip ?? '', JSON.stringify(i.v)]) assert.equal(s.split('**').length % 2, 1, `${ue.id}/${i.k} : gras mal fermé : ${s}`);
    ideas++;
    vfs += pool.length;
  }
}
console.log(`OK : ${ideas} idées, ${vfs} vrai/faux, toutes les annales reliées`);
