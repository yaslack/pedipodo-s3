// Importe les 24 fiches de pédicurie (app rempodo), la fiche 25 (onychogryphose),
// les points clés par partie (app revisions-podo) et l'anatomie palpatoire (revisions-podo).
// Usage : node tools/build-pedi.mjs <dossier rempodo> <dossier revisions-podo>
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const [remDir, rpDir] = process.argv.slice(2);
if (!remDir || !rpDir) {
  console.error('Usage: node tools/build-pedi.mjs <rempodo> <revisions-podo>');
  process.exit(1);
}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function loadWindow(...files) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
  return ctx.window;
}

const remFiles = ['data/pedi.js', 'data/pedi-25.js', 'data/illus-manifest.js']
  .map((f) => path.join(remDir, f))
  .filter((f) => fs.existsSync(f));
const rem = loadWindow(...remFiles);
const rp = loadWindow(path.join(rpDir, 'data/quiz.js'), path.join(rpDir, 'data/anat.js'));

// "question | réponse || leurre ; leurre"  ou  "question | a ; b ; c"
function parseQ(s) {
  const [q, rest = ''] = s.split(' | ');
  const [ans, wrong] = rest.split(' || ');
  return {
    q: q.trim(),
    a: ans.split(' ; ').map((x) => x.trim()).filter(Boolean),
    wrong: wrong ? wrong.split(' ; ').map((x) => x.trim()).filter(Boolean) : [],
  };
}

const fiches = rem.PEDI.map((f) => {
  const qz = rp.QUIZ[f.id];
  const sameParts = Array.isArray(qz) && qz.length === f.parts.length;
  return {
    n: f.n,
    id: f.id,
    title: f.title,
    cat: f.cat,
    catName: f.catName,
    intro: f.intro || '',
    parts: f.parts.map((p, i) => ({
      title: p.title,
      q: p.q,
      say: p.say,
      blocks: p.blocks,
      keys: sameParts ? qz[i].k || [] : [],
      checks: sameParts ? (qz[i].q || []).map(parseQ) : [],
    })),
    memo: f.memo || [],
    quiz: f.quiz || [],
    photos: (f.photos || []).map((ph) => ({ ...ph, src: 'pedi/' + ph.src })),
    livret: f.livret || '',
    illus: (rem.ILLUS_MANIFEST[f.id] || []).map((x) => `pedi/illus/${f.id}/${x}`),
  };
});

const SOURCE_NOTE = { onychogryphose: "Sujet officiel du livret 2025 sans chapitre dédié : fiche rédigée à partir du livret + notions générales. À relire avec tes cours." };
for (const f of fiches) if (SOURCE_NOTE[f.id]) f.sourceNote = SOURCE_NOTE[f.id];

// Anatomie palpatoire
const plates = {};
for (const [k, v] of Object.entries(rp.ANAT_PL)) {
  plates[k] = { src: 'pedi/' + v.src, w: v.w, h: v.h, num: v.num, leg: v.leg, notes: v.notes };
}
const anat = {
  regions: rp.ANAT_REG,
  items: rp.ANAT_Q.map((q) => ({
    q: q.q,
    name: q.name,
    reg: q.reg,
    kind: q.kind,
    pos: q.pos || '',
    how: q.how || '',
    chk: q.chk || '',
    ins: q.ins || '',
    o: q.o || '',
    t: q.t || '',
    nerf: q.nerf || '',
    act: q.act || '',
    plates: q.plates || [],
  })),
  plates,
};

const outDir = path.join(root, 'src/data/pedi');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'fiches.json'), JSON.stringify(fiches));
fs.writeFileSync(path.join(outDir, 'anat.json'), JSON.stringify(anat));

// Images
const pub = path.join(root, 'public/pedi');
fs.rmSync(pub, { recursive: true, force: true });
fs.cpSync(path.join(remDir, 'illus'), path.join(pub, 'illus'), { recursive: true });
fs.cpSync(path.join(remDir, 'photos'), path.join(pub, 'photos'), { recursive: true });
fs.mkdirSync(path.join(pub, 'anat'), { recursive: true });
for (const f of fs.readdirSync(path.join(rpDir, 'anat'))) {
  if (f.endsWith('.webp')) fs.copyFileSync(path.join(rpDir, 'anat', f), path.join(pub, 'anat', f));
}

// Flashcards : quiz des fiches (UEM 2-3) et repères d'anatomie (UEM 1-3)
const strip = (s) => s.replace(/\*\*/g, '');
function setCards(file, prefix, cards) {
  const p = path.join(root, 'src/data/ue', file);
  const ue = JSON.parse(fs.readFileSync(p, 'utf8'));
  ue.flashcards = ue.flashcards.filter((c) => !c.id.startsWith(prefix)).concat(cards);
  fs.writeFileSync(p, JSON.stringify(ue, null, 2) + '\n');
}
setCards(
  'uem-2-3.json',
  'pedi-',
  fiches.flatMap((f) =>
    f.quiz.map((q, i) => ({ id: `pedi-${f.id}-${i + 1}`, front: `${f.title} — ${q.q}`, back: q.a, tag: `Fiche ${f.n}` }))
  )
);
setCards(
  'uem-1-3.json',
  'anat-',
  anat.items.map((it) => {
    const lines = [];
    if (it.pos) lines.push(`Position : ${it.pos}`);
    if (it.how) lines.push(`Trouver : ${it.how}`);
    if (it.o) lines.push(`Origine : ${it.o}`, `Terminaison : ${it.t}`, `Nerf : ${it.nerf}`, `Action : ${it.act}`);
    return {
      id: `anat-${it.q}`,
      front: `Anat palpatoire Q${it.q} : ${it.name}${it.kind === 'muscle' ? ' (origine, terminaison, innervation, action ?)' : ' — comment le palper ?'}`,
      back: strip(lines.join('\n')),
      tag: 'Anat palpa',
    };
  })
);

console.log(`fiches: ${fiches.length}, anat: ${anat.items.length}, plates: ${Object.keys(plates).length}`);

// Index léger (pour l'accueil, sans charger tout le contenu)
fs.writeFileSync(
  path.join(outDir, 'index.json'),
  JSON.stringify({
    fiches: fiches.map((f) => ({ n: f.n, id: f.id, title: f.title, cat: f.cat, parts: f.parts.length })),
    anat: anat.items.map((a) => ({ q: a.q, name: a.name, reg: a.reg, kind: a.kind })),
  })
);
