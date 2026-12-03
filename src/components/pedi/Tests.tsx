// Tests cliniques (UEM 1-3) : liste par région, fiche de chaque test, et interrogation orale
// (« Explique le test X » / « Quel test pour… ? ») avec auto-évaluation.
import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, Check, ChevronDown, Dices, Eye, Ruler, Stethoscope, X, ZoomIn } from 'lucide-react';
import { ANGLES, ClinTest, REGIONS, Region, TESTS, testImg } from '../../data/pedi/tests';
import { confetti, sfx } from '../../utils/fx';
import { GoalRing, Zoom } from './ui';

/* ------------------------------------------------------------------ progression (localStorage) */
type TP = { ok: number; ko: number; known: boolean; last?: string };
type TState = { t: Record<string, TP>; log: Record<string, number> };
const KEY = 'pp-tests-v1';
export const TESTS_DAILY = 8;
const today = () => new Date().toISOString().slice(0, 10);
const load = (): TState => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { t: s.t ?? {}, log: s.log ?? {} };
  } catch {
    return { t: {}, log: {} };
  }
};
let state = load();
const subs = new Set<() => void>();
const emit = () => {
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
};
export const testsStore = {
  get: () => state,
  subscribe: (f: () => void) => (subs.add(f), () => subs.delete(f)),
  record(id: string, ok: boolean) {
    const p = state.t[id] ?? { ok: 0, ko: 0, known: false };
    const np: TP = { ok: p.ok + (ok ? 1 : 0), ko: p.ko + (ok ? 0 : 1), known: ok ? p.ok + 1 >= 2 || p.known : false, last: today() };
    state = { t: { ...state.t, [id]: np }, log: { ...state.log, [today()]: (state.log[today()] ?? 0) + 1 } };
    emit();
  },
  todayCount: () => state.log[today()] ?? 0,
  known: () => TESTS.filter((t) => state.t[t.id]?.known).length,
  /** Les tests pas encore acquis d'abord (les plus ratés en tête), puis le reste au hasard. */
  next(pool: ClinTest[], k: number) {
    const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const unknown = shuffle(pool.filter((t) => !state.t[t.id]?.known)).sort((a, b) => (state.t[b.id]?.ko ?? 0) - (state.t[a.id]?.ko ?? 0));
    const known = shuffle(pool.filter((t) => state.t[t.id]?.known));
    return [...unknown, ...known].slice(0, k);
  },
};
export const useTests = () => useSyncExternalStore(testsStore.subscribe, testsStore.get);

const REG_COLOR: Record<Region, string> = { hanche: 'var(--p1)', genou: 'var(--p5)', pied: 'var(--p4)', rachis: 'var(--p3)' };
const REG_ORDER = Object.keys(REGIONS) as Region[];
const top = () => window.scrollTo({ top: 0 });

/* ------------------------------------------------------------------ fiche d'un test */
export const TestDetail: React.FC<{ t: ClinTest; onZoom: (s: string) => void; hideGoal?: boolean }> = ({ t, onZoom, hideGoal }) => {
  const img = testImg(t);
  const sec = (k: string, color: string, body: React.ReactNode) => (
    <div className="oral-say" style={{ ['--pc' as string]: color, fontSize: 15 }}>
      <div className="oral-k">{k}</div>
      {body}
    </div>
  );
  const list = (a: string[]) =>
    a.length === 1 ? (
      a[0]
    ) : (
      <ul className="test-ul">
        {a.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    );
  return (
    <div className="flex flex-col gap-2.5">
      {!hideGoal && sec('Ce que ça recherche', 'var(--p1)', t.goal)}
      {sec('Position du patient', 'var(--p4)', t.patient)}
      {sec('Manœuvre', 'var(--p5)', list(t.how))}
      {t.angle && (
        <div className="test-angle">
          <Ruler size={16} /> {t.angle}
        </div>
      )}
      {sec('Positif si', 'var(--good)', t.positive)}
      {t.interp?.length ? sec('Interprétation', 'var(--p3)', list(t.interp)) : null}
      {t.pitfalls?.length ? sec('À dire / piège', 'var(--bad)', list(t.pitfalls)) : null}
      {img && (
        <button type="button" className="test-photo" onClick={() => onZoom(img)}>
          <img src={img} alt={t.name} loading="lazy" />
          <span>
            <ZoomIn size={14} /> {t.src}
          </span>
        </button>
      )}
      {!img && <p className="test-src">Source : {t.src}</p>}
    </div>
  );
};

/* ------------------------------------------------------------------ interrogation */
type Card = { t: ClinTest; ask: 'explain' | 'which' };

export const TestsQuiz: React.FC<{ items: ClinTest[]; title: string; onExit: () => void }> = ({ items, title, onExit }) => {
  // Un tiers des cartes à l'envers : on donne le but, il faut trouver le test.
  const cards = useMemo<Card[]>(() => items.map((t, i) => ({ t, ask: i % 3 === 2 ? 'which' : 'explain' })), [items]);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [ok, setOk] = useState(0);
  const [sheet, setSheet] = useState<boolean | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const done = i >= cards.length;
  const c = cards[i];

  useEffect(() => {
    document.body.classList.add('immersive');
    top();
    return () => document.body.classList.remove('immersive');
  }, []);
  useEffect(() => {
    if (done) {
      sfx.complete();
      if (ok >= cards.length * 0.8) confetti();
    }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (good: boolean) => {
    testsStore.record(c.t.id, good);
    if (good) {
      sfx.correct();
      setOk(ok + 1);
    } else sfx.wrong();
    setSheet(good);
  };
  const next = () => {
    sfx.select();
    setSheet(null);
    setShown(false);
    setI(i + 1);
    top();
  };

  if (done)
    return (
      <div className="ls ls-end">
        <div className="end-hero">
          <div className="end-medal">
            <Stethoscope size={40} />
          </div>
          <h1>
            {ok}/{cards.length} tests
          </h1>
          <p>{title}</p>
        </div>
        <div className="end-tiles">
          <div className="end-tile xp">
            <b>{ok}</b>
            <span>sus</span>
          </div>
          <div className="end-tile">
            <b>{cards.length - ok}</b>
            <span>à revoir</span>
          </div>
          <div className="end-tile">
            <b>
              {testsStore.known()}/{TESTS.length}
            </b>
            <span>au total</span>
          </div>
        </div>
        <div className="ls-actions end-actions">
          <button type="button" className="cbtn" data-primary onClick={onExit}>
            Terminer
          </button>
        </div>
      </div>
    );

  const color = REG_COLOR[c.t.region];
  return (
    <div className="ls" style={{ ['--pc' as string]: color }}>
      <header className="ls-top">
        <button type="button" className="ls-x" aria-label="Quitter" onClick={onExit}>
          <X size={20} />
        </button>
        <div className="ls-progress">
          <span style={{ width: `${(i / cards.length) * 100}%` }} />
        </div>
        <span className="ls-timer">
          {i + 1}/{cards.length}
        </span>
      </header>
      <section key={i} className="ls-card anim-fade-up">
        <div className="ls-band">
          <span className="ls-num">{c.ask === 'which' ? '?' : <Stethoscope size={22} />}</span>
          <div className="ls-band-txt">
            <small>
              {REGIONS[c.t.region]} · {c.t.group}
            </small>
            {c.ask === 'explain' || shown ? (
              <strong>
                {c.t.name}
                {c.t.alias && <em> · {c.t.alias}</em>}
              </strong>
            ) : (
              <strong>Quel test ?</strong>
            )}
          </div>
        </div>
        {!shown ? (
          <div className="ls-body">
            <div className="ls-recite">
              <div className="ls-mic">{c.ask === 'which' ? <Dices size={34} /> : <Stethoscope size={34} />}</div>
              {c.ask === 'explain' ? (
                <>
                  <p className="ls-big">Explique et montre le test</p>
                  <p className="ls-muted">Ce qu'il recherche, position du patient, manœuvre, angle, quand il est positif, interprétation.</p>
                </>
              ) : (
                <>
                  <p className="ls-big">{c.t.goal}</p>
                  <p className="ls-muted">Quel test fais-tu ? (parfois plusieurs conviennent) Puis explique-le comme à l'oral.</p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="ls-body">
            <TestDetail t={c.t} onZoom={setZoom} />
          </div>
        )}
      </section>
      {sheet === null && (
        <div className="ls-actions">
          {!shown ? (
            <button type="button" className="cbtn" data-primary onClick={() => (sfx.flip(), setShown(true))}>
              <Eye size={17} /> Vérifier
            </button>
          ) : (
            <>
              <button type="button" className="cbtn bad" onClick={() => answer(false)}>
                Pas su
              </button>
              <button type="button" className="cbtn good" data-primary onClick={() => answer(true)}>
                Su !
              </button>
            </>
          )}
        </div>
      )}
      {sheet !== null && (
        <div className={`ls-sheet ${sheet ? 'good' : 'bad'} in`}>
          <div className="ls-sheet-head">
            <span className="ls-sheet-ic">{sheet ? <Check size={22} color="#fff" strokeWidth={3} /> : <X size={22} color="#fff" />}</span>
            <div>
              <strong>{sheet ? 'Test su !' : 'On le revoit'}</strong>
              <span>{sheet ? 'Deux fois su et il est acquis.' : 'Il reviendra en premier la prochaine fois.'}</span>
            </div>
          </div>
          <button type="button" className={`cbtn ${sheet ? 'good' : 'bad'}`} onClick={next}>
            Continuer
          </button>
        </div>
      )}
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

/* ------------------------------------------------------------------ liste */
export const TestsList: React.FC<{ onQuiz: (items: ClinTest[], title: string) => void; onBack: () => void }> = ({ onQuiz, onBack }) => {
  const st = useTests();
  const [reg, setReg] = useState<'all' | Region>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [memo, setMemo] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const items = TESTS.filter((t) => reg === 'all' || t.region === reg).sort((a, b) => REG_ORDER.indexOf(a.region) - REG_ORDER.indexOf(b.region));
  const known = TESTS.filter((t) => st.t[t.id]?.known).length;
  const done = Math.min(testsStore.todayCount(), TESTS_DAILY);
  const groups = useMemo(() => {
    const m = new Map<string, ClinTest[]>();
    for (const t of items) {
      const k = reg === 'all' ? `${REGIONS[t.region]} · ${t.group}` : t.group;
      m.set(k, [...(m.get(k) ?? []), t]);
    }
    return [...m.entries()];
  }, [items, reg]);

  return (
    <div className="home anim-fade-up">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={18} /> Pédi
      </button>
      <div className="hello">
        <p className="kicker">UEM 1-3 · examen clinique · oral</p>
        <h1>
          Tests <span>cliniques</span>
        </h1>
      </div>
      <div className="today-card">
        <div className="today-top">
          <GoalRing value={done} max={TESTS_DAILY} />
          <div className="today-txt">
            <span className="today-k">Aujourd'hui</span>
            <strong>{TESTS_DAILY} tests à expliquer</strong>
            <span>
              {known}/{TESTS.length} tests sus
            </span>
          </div>
        </div>
        <button
          type="button"
          className="cbtn white"
          onClick={() => onQuiz(testsStore.next(items, TESTS_DAILY), reg === 'all' ? `${TESTS_DAILY} tests du jour` : `Tests · ${REGIONS[reg]}`)}
        >
          <Stethoscope size={18} /> Je m'interroge
        </button>
      </div>
      <div className="more" style={{ marginTop: 0 }}>
        <button
          type="button"
          className="more-row"
          onClick={() => onQuiz([...TESTS].sort(() => Math.random() - 0.5).slice(0, 3), "3 tests tirés au sort, comme à l'oral")}
        >
          <span className="more-ic c3">
            <Dices size={22} />
          </span>
          <span>
            <strong>Tirer 3 tests</strong>
            <small>Au hasard parmi les {TESTS.length}, comme à l'oral</small>
          </span>
        </button>
        <button type="button" className="more-row" onClick={() => (sfx.tap(), setMemo(!memo))}>
          <span className="more-ic c4">
            <Ruler size={22} />
          </span>
          <span>
            <strong>Mémo des angles</strong>
            <small>À quel angle se fait chaque test</small>
          </span>
          <ChevronDown size={20} className="ic" style={{ transform: memo ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
        </button>
        {memo && (
          <div className="sh-table anim-fade-up">
            <table>
              <thead>
                <tr>
                  <th>Angle</th>
                  <th>Tests</th>
                </tr>
              </thead>
              <tbody>
                {ANGLES.map(([a, b]) => (
                  <tr key={a}>
                    <td>
                      <b>{a}</b>
                    </td>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="test-src">Règle d'or : toujours comparer au côté sain, et interpréter les tests en faisceau.</p>
          </div>
        )}
      </div>
      <div className="chip-tabs">
        {([['all', 'Tout'], ...Object.entries(REGIONS)] as [string, string][]).map(([k, v]) => (
          <button key={k} type="button" className={`chip-tab ${reg === k ? 'on' : ''}`} onClick={() => setReg(k as 'all' | Region)}>
            {v}
          </button>
        ))}
      </div>
      {groups.map(([g, list]) => (
        <div key={g} className="fiche-list">
          <div className="grp-head">
            {g}
            <span>
              {list.filter((t) => st.t[t.id]?.known).length}/{list.length}
            </span>
          </div>
          {list.map((t) => {
            const p = st.t[t.id];
            const isOpen = open === t.id;
            const img = testImg(t);
            return (
              <div key={t.id}>
                <button type="button" className="fiche-row" onClick={() => (sfx.tap(), setOpen(isOpen ? null : t.id))}>
                  <span className="fr-thumb test-thumb" style={{ ['--pc' as string]: REG_COLOR[t.region] }}>
                    {p?.known ? <Check size={24} strokeWidth={3} /> : img ? <img src={img} alt="" loading="lazy" /> : <Stethoscope size={22} />}
                  </span>
                  <span className="fr-main">
                    <strong>
                      {t.name}
                      {t.alias && <small className="test-alias">{t.alias}</small>}
                    </strong>
                    <small>
                      {t.goal}
                      {p && !p.known ? ` · ${p.ok} su / ${p.ko} raté` : ''}
                    </small>
                  </span>
                  <ChevronDown size={20} className="ic" style={{ transform: isOpen ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
                </button>
                {isOpen && (
                  <div className="anim-fade-up" style={{ padding: '10px 2px 6px' }}>
                    <TestDetail t={t} onZoom={setZoom} hideGoal />
                    <button type="button" className="cbtn light full" style={{ marginTop: 10 }} onClick={() => onQuiz([t], t.name)}>
                      <Stethoscope size={17} /> M'interroger sur ce test
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};
