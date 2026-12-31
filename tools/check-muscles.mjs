// Vérifie les données des muscles « élastiques ». Usage : node tools/check-muscles.mjs
import assert from 'node:assert/strict';
import { build } from 'esbuild';
const out = await build({ entryPoints: ['src/data/pedi/muscles.ts'], bundle: true, format: 'esm', write: false });
const M = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const { MUSCLES, LM, dotsFor, actionOptions, nameOptions, nerfOptions, movesTxt, nerfShort } = M;
for (const m of MUSCLES) {
  const vt = m.vt ?? m.v;
  assert(m.oTxt && m.tTxt && m.nerf && m.act, `${m.name} : texte manquant`);
  for (const id of m.o) assert(LM[id].at[m.v], `${m.name} : origine ${id} absente de la vue ${m.v}`);
  for (const id of m.t) assert(LM[id].at[vt], `${m.name} : terminaison ${id} absente de la vue ${vt}`);
  for (let i = 0; i < 40; i++) {
    const a = dotsFor(m, m.v);
    const b = dotsFor(m, vt);
    assert(m.o.every((x) => a.includes(x)), `${m.name} : origine hors cadre`);
    assert(m.t.every((x) => b.includes(x)), `${m.name} : terminaison hors cadre`);
    assert(a.filter((x) => !m.o.includes(x)).length >= 3 && b.filter((x) => !m.t.includes(x)).length >= 3, `${m.name} : pas assez de leurres (${a} / ${b})`);
    for (const [opts, right] of [[actionOptions(m), movesTxt(m)], [nameOptions(m), m.name], [nerfOptions(m), nerfShort(m)]]) {
      assert(opts.includes(right) && opts.length === 4 && new Set(opts).size === 4, `${m.name} : choix ${opts}`);
    }
  }
}
console.log(`OK : ${MUSCLES.length} muscles`);
