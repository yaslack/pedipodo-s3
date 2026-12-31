// Muscles « élastiques » : regarder la corde, la poser au doigt (rouge → bleu), deviner l'action
// (le squelette bouge), retrouver le nom et le nerf. Sessions de 3 muscles, ~3 minutes.
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Lightbulb, Play, Star, X, Zap } from 'lucide-react';
import {
  HUBS,
  LOGES,
  LmId,
  MOVES,
  MUSCLES,
  Muscle,
  ViewId,
  actionOptions,
  boxFor,
  dotsFor,
  lm,
  movesTxt,
  nameOptions,
  nerfOptions,
  nerfShort,
  shuffle,
} from '../../data/pedi/muscles';
import { MUS_DAILY, pediStore, usePedi } from '../../utils/pediStore';
import { confetti, sfx } from '../../utils/fx';
import { MuscleFig, animCap, boundsOf } from './MuscleFig';
import { GoalRing, Md } from './ui';

const top = () => window.scrollTo({ top: 0 });
const PER_SESSION = 3;
export const COLORS = ['#E5484D', '#2F7DF6', '#1FA971', '#F0A02B', '#9B5DE5', '#E05297'];
export const stars = (q: number) => pediStore.get().mus?.[q]?.s ?? 0;
export const nStars = (q: number) => [1, 2, 4, 8].filter((b) => stars(q) & b).length;
const logeOf = (m: Muscle) => LOGES.find((l) => l.id === m.loge)!;
const VIEW_NAME: Record<ViewId, string> = { face: 'De face', dos: 'De dos', profil: 'De profil', dessus: 'Pied vu de dessus', plante: 'Sous le pied' };

/** Les moins sus d'abord, puis les plus anciens. L'ordre du cours départage. */
export const nextMuscles = <T extends { q: number }>(pool: T[], n = PER_SESSION) => {
  const st = pediStore.get().mus ?? {};
  const started = (m: T) => (st[m.q] && st[m.q].s !== 15 ? 0 : st[m.q] ? 2 : 1);
  return [...pool].sort((a, b) => started(a) - started(b) || (st[a.q]?.last ?? 0) - (st[b.q]?.last ?? 0)).slice(0, n);
};

export const Stars: React.FC<{ q: number }> = ({ q }) => (
  <span className="mu-stars" aria-label={`${nStars(q)} étoiles sur 4`}>
    {[1, 2, 4, 8].map((b) => (
      <Star key={b} size={14} className={stars(q) & b ? 'on' : ''} fill="currentColor" />
    ))}
  </span>
);

/* ------------------------------------------------------------------ figures */
export const Pane: React.FC<{ cap: React.ReactNode; children: React.ReactNode }> = ({ cap, children }) => (
  <figure className="mu-pane">
    {children}
    <figcaption>{cap}</figcaption>
  </figure>
);

const MovePane: React.FC<{ m: Muscle }> = ({ m }) => {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (m.mv.length < 2) return;
    const t = setTimeout(() => setI((i + 1) % m.mv.length), 4400);
    return () => clearTimeout(t);
  }, [i, m]);
  const mv = m.mv[i] ?? m.mv[0];
  return (
    <div className="mu-move">
      <MuscleFig key={mv} v={m.v} box={boxFor(m.v, m)} m={m} move={mv} label={`${MOVES[mv]} : ${animCap(mv)}`} />
      <p>{animCap(mv)}</p>
      <div className="mu-chips">
        {m.mv.map((x, n) => (
          <button key={x} type="button" className={n === i ? 'on' : ''} onClick={() => (sfx.tap(), setI(n))}>
            {MOVES[x]}
          </button>
        ))}
      </div>
    </div>
  );
};

const Cord: React.FC<{ m: Muscle; draw?: boolean; cap?: boolean }> = ({ m, draw, cap = true }) => (
  <>
    <Pane cap={cap && VIEW_NAME[m.v]}>
      <MuscleFig v={m.v} box={boxFor(m.v, m)} m={m} draw={draw} label={`${m.name}, ${VIEW_NAME[m.v]}`} />
    </Pane>
    {m.vt && (
      <Pane cap={cap && VIEW_NAME[m.vt]}>
        <MuscleFig v={m.vt} box={boxFor(m.vt, m)} m={m} draw={draw} label={`${m.name}, ${VIEW_NAME[m.vt]}`} />
      </Pane>
    )}
  </>
);

/** Fiche visuelle d'un muscle (utilisée aussi dans l'anat palpatoire). */
export const MuscleLook: React.FC<{ m: Muscle; texts?: boolean }> = ({ m, texts = true }) => (
  <div className="mu-look">
    <div className="mu-figs">
      <Cord m={m} draw />
      <MovePane m={m} />
    </div>
    {texts && (
      <div className="mu-facts">
        <div className="o">
          <b>Part de</b>
          <Md text={m.oTxt} />
        </div>
        <div className="t">
          <b>Arrive sur</b>
          <Md text={m.tTxt} />
        </div>
        <div className="a">
          <b>Action</b>
          <Md text={m.act} />
        </div>
        <div className="n">
          <b>Nerf</b>
          <Md text={m.nerf} />
        </div>
      </div>
    )}
    <div className="mu-tip">
      <Lightbulb size={18} />
      <Md text={m.tip} />
    </div>
  </div>
);
export const muscleByQ = (q: number) => MUSCLES.find((m) => m.q === q);

/* ------------------------------------------------------------------ jeu : poser l'élastique */
const Place: React.FC<{ m: Muscle; onDone: (ok: boolean) => void }> = ({ m, onDone }) => {
  const vt = m.vt ?? m.v;
  const dots = useMemo(() => ({ o: dotsFor(m, m.v), t: m.vt ? dotsFor(m, m.vt) : null }), [m]);
  const [phase, setPhase] = useState<'o' | 't' | 'end'>('o');
  const [bad, setBad] = useState<LmId | null>(null);
  const [err, setErr] = useState(false);
  const v = phase === 'o' ? m.v : vt;
  const ids = (phase === 'o' ? dots.o : dots.t ?? dots.o)!;
  const want = phase === 'o' ? m.o : m.t;
  const names = (a: LmId[]) => a.map((x) => lm(x).n).join(' ou ');

  const tap = (x: string) => {
    const id = x as LmId;
    if (phase === 'end') return;
    if (phase === 't' && !m.vt && m.o.includes(id) && !m.t.includes(id)) return; // déjà posé
    const ok = want.includes(id);
    if (ok) sfx.correct();
    else sfx.wrong();
    setBad(ok ? null : id);
    const e = err || !ok;
    setErr(e);
    if (phase === 'o') setPhase('t');
    else {
      setPhase('end');
      onDone(!e);
    }
  };

  return (
    <>
      <div className={`mu-ask ${phase}`} aria-live="polite">
        <i />
        <strong>{phase === 'o' ? 'D’où part-il ?' : phase === 't' ? 'Où arrive-t-il ?' : err ? 'La bonne corde' : 'Corde posée'}</strong>
        {bad && phase !== 'end' ? (
          <span className="no">
            Tu as touché : {lm(bad).n}. Il part de : {names(m.o)}.
          </span>
        ) : bad ? (
          <span className="no">Tu as touché : {lm(bad).n}.</span>
        ) : phase === 't' ? (
          <span>Oui, il part de : {names(m.o)}.</span>
        ) : (
          phase === 'o' && <span>Touche l’os. Même à côté, ça marche.</span>
        )}
      </div>
      <div className={`mu-figs ${phase === 'end' ? 'mid' : 'big'}`}>
        {phase === 'end' ? (
          <Cord m={m} draw />
        ) : (
          <Pane key={v} cap={VIEW_NAME[v]}>
            <MuscleFig
              v={v}
              box={boxFor(v, m)}
              dots={ids.map((id) => ({ id, k: phase === 't' && !m.vt && m.o.includes(id) ? ('o' as const) : id === bad ? ('bad' as const) : undefined }))}
              onTap={tap}
              label="Touche le bon repère"
            />
          </Pane>
        )}
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ session */
type Kind = 'look' | 'place' | 'act' | 'who' | 'nerf';
interface Step {
  m: Muscle;
  k: Kind;
  again?: boolean;
}
const BIT: Record<Exclude<Kind, 'look'>, number> = { place: 1, act: 2, who: 4, nerf: 8 };
const TITLE: Record<Kind, string> = { look: 'Regarde', place: 'Pose l’élastique', act: 'Il fait quoi ?', who: 'C’est qui ?', nerf: 'Quel nerf ?' };

const buildSteps = (ms: Muscle[]): Step[] => {
  const first = ms.flatMap<Step>((m) => [...(stars(m.q) & 1 ? [] : [{ m, k: 'look' as const }]), { m, k: 'place' }, { m, k: 'act' }]);
  const mix = (k: Kind) => shuffle(ms).map((m) => ({ m, k }));
  return [...first, ...mix('who'), ...mix('nerf'), ...mix('place').filter((s) => !(stars(s.m.q) & 1))];
};

export const MusclesPlay: React.FC<{ ms: Muscle[]; title: string; onExit: () => void; onMore: () => void }> = ({ ms, title, onExit, onMore }) => {
  const [steps, setSteps] = useState(() => buildSteps(ms));
  const [i, setI] = useState(0);
  const [res, setRes] = useState<boolean | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [good, setGood] = useState(0);
  const [combo, setCombo] = useState(0);
  const st = steps[i];
  const asked = steps.filter((s) => s.k !== 'look').length;

  useEffect(() => {
    document.body.classList.add('immersive');
    top();
    return () => document.body.classList.remove('immersive');
  }, []);
  useEffect(() => {
    if (!st) {
      sfx.complete();
      confetti();
    }
  }, [st]);

  const right = !st ? '' : st.k === 'act' ? movesTxt(st.m) : st.k === 'who' ? st.m.name : nerfShort(st.m);
  const opts = useMemo(
    () => (!st ? [] : st.k === 'act' ? actionOptions(st.m) : st.k === 'who' ? nameOptions(st.m) : st.k === 'nerf' ? nerfOptions(st.m) : []),
    [st]
  );

  const finish = (ok: boolean) => {
    const s = st as Step & { k: Exclude<Kind, 'look'> };
    pediStore.recordMus(s.m.q, BIT[s.k], ok);
    setRes(ok);
    setCombo(ok ? combo + 1 : 0);
    if (ok) {
      setGood(good + 1);
      if (combo >= 2) sfx.combo(combo);
    } else setSteps([...steps, { ...st, again: true }]);
  };
  const next = () => {
    sfx.select();
    setRes(null);
    setPicked(null);
    setI(i + 1);
    top();
  };

  if (!st)
    return (
      <div className="ls ls-end">
        <div className="end-hero">
          <div className="end-medal">
            <Zap size={40} />
          </div>
          <h1>{ms.length > 1 ? `${ms.length} muscles tendus !` : 'Muscle tendu !'}</h1>
          <p>{title}</p>
        </div>
        <div className="fiche-list">
          {ms.map((m) => (
            <div key={m.q} className="mu-endrow">
              <strong>{m.name}</strong>
              <Stars q={m.q} />
              <small>
                <i className="o" /> {lm(m.o[0]).n} <i className="t" /> {lm(m.t[0]).n}
              </small>
            </div>
          ))}
        </div>
        <div className="end-tiles">
          <div className="end-tile xp">
            <b>
              {good}/{asked}
            </b>
            <span>bonnes réponses</span>
          </div>
          <div className="end-tile">
            <b>
              {pediStore.musKnown(MUSCLES)}/{MUSCLES.length}
            </b>
            <span>muscles sus</span>
          </div>
        </div>
        <div className="ls-actions end-actions">
          <button type="button" className="cbtn light" onClick={onExit}>
            Terminer
          </button>
          <button type="button" className="cbtn" data-primary onClick={onMore}>
            Encore 3
          </button>
        </div>
      </div>
    );

  const m = st.m;
  const loge = logeOf(m);
  const hideName = st.k === 'who' && res === null;
  return (
    <div className="ls mu-ls" style={{ ['--pc' as string]: loge.c }}>
      <header className="ls-top">
        <button type="button" className="ls-x" aria-label="Quitter" onClick={onExit}>
          <X size={20} />
        </button>
        <div className="ls-progress">
          <span style={{ width: `${(i / steps.length) * 100}%` }} />
        </div>
        {combo > 1 && (
          <span className="mu-combo" key={combo}>
            <Zap size={14} fill="currentColor" /> {combo}
          </span>
        )}
      </header>
      <section key={i} className="ls-card anim-fade-up">
        <div className="ls-band">
          <div className="ls-band-txt">
            <small>
              {TITLE[st.k]}
              {st.again ? ' · on le refait' : ''}
              {st.k !== 'nerf' && ` · ${loge.n}`}
            </small>
            <strong>{hideName ? 'Quel est ce muscle ?' : m.name}</strong>
          </div>
        </div>
        <div className="ls-body">
          {st.k === 'look' && <MuscleLook m={m} />}
          {st.k === 'place' && <Place m={m} onDone={finish} />}
          {['act', 'who', 'nerf'].includes(st.k) && (
            <>
              <div className="mu-figs mid">
                <Cord m={m} cap={false} />
                {res !== null && st.k === 'act' && <MovePane m={m} />}
              </div>
              {st.k === 'act' && res === null && <p className="mu-hint">L’élastique raccourcit : le bleu se rapproche du rouge. Qu’est-ce qui bouge ?</p>}
              <div className="q-opts">
                {opts.map((o) => {
                  const cls = res === null ? '' : o === right ? 'right' : o === picked ? 'wrong' : 'dim';
                  if (cls === 'dim') return null;
                  return (
                    <button
                      key={o}
                      type="button"
                      className={`q-opt ${cls}`}
                      disabled={res !== null}
                      onClick={() => {
                        const ok = o === right;
                        if (ok) sfx.correct();
                        else sfx.wrong();
                        setPicked(o);
                        finish(ok);
                      }}
                    >
                      <span>{o}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>
      {st.k === 'look' && (
        <div className="ls-actions">
          <button type="button" className="cbtn" data-primary onClick={next}>
            C’est vu, je le pose
          </button>
        </div>
      )}
      {res !== null && (
        <div className={`ls-sheet ${res ? 'good' : 'bad'} pop in`}>
          <div className="ls-sheet-head" style={{ marginBottom: 10 }}>
            <span className="ls-sheet-ic">{res ? <Check size={22} color="#fff" strokeWidth={3} /> : <X size={22} color="#fff" />}</span>
            <div>
              <strong>{res ? 'Oui !' : 'Raté, il reviendra'}</strong>
            </div>
          </div>
          <div className="mu-recap">
            {st.k === 'place' || st.k === 'who' ? (
              <>
                <div className="pt">
                  <i className="o" /> <Md text={m.oTxt} />
                </div>
                <div className="pt">
                  <i className="t" /> <Md text={m.tTxt} />
                </div>
              </>
            ) : (
              <Md text={st.k === 'act' ? m.act : m.nerf} />
            )}
            {!res && st.k !== 'nerf' && (
              <div className="mu-recap-tip">
                <Lightbulb size={15} /> <Md text={m.tip} />
              </div>
            )}
          </div>
          <button type="button" className={`cbtn ${res ? 'good' : 'bad'}`} onClick={next}>
            Continuer
          </button>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ accueil */
const VIEWS: ViewId[] = ['face', 'dos', 'profil', 'dessus', 'plante'];
/** Vue où le plus de muscles touchent le carrefour. */
const hubView = (id: LmId, ms: Muscle[]) => {
  const n = (v: ViewId) => (lm(id).at[v] ? ms.filter((m) => [...m.o, ...m.t].filter((x) => x !== id && lm(x).at[v]).length).length : 0);
  return VIEWS.reduce((a, b) => (n(b) > n(a) ? b : a));
};

const Hub: React.FC<{ id: LmId; ms: Muscle[] }> = ({ id, ms }) => {
  const v = hubView(id, ms);
  return (
    <div className="mu-hub anim-fade-up">
      <MuscleFig v={v} box={boundsOf(ms, v)} m={ms} colors={COLORS} dots={[{ id, k: ms[0].o.includes(id) ? 'o' : 't' }]} draw label={`${lm(id).n} : ${ms.map((m) => m.name).join(', ')}`} />
      <ul>
        {ms.map((m, i) => (
          <li key={m.q}>
            <i style={{ background: COLORS[i] }} />
            <span>
              <strong>{m.name}</strong>
              <small>{m.o.includes(id) ? `part d’ici → ${lm(m.t[0]).n}` : `arrive ici, vient de : ${lm(m.o[0]).n}`}</small>
            </span>
          </li>
        ))}
        {id === 'oie' && <li className="tip">SGS : Sartorius, Gracile, Semi-tendineux.</li>}
      </ul>
    </div>
  );
};

export const Chev: React.FC<{ on: boolean }> = ({ on }) => (
  <ChevronDown size={20} className="ic" style={{ transform: on ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
);

export const MusclesHome: React.FC<{ onBack: () => void; onPlay: (ms: Muscle[], title: string, pool: Muscle[]) => void }> = ({ onBack, onPlay }) => {
  usePedi();
  const [tab, setTab] = useState<'loges' | 'hubs' | 'rules'>('loges');
  const [open, setOpen] = useState<string | null>(null);
  const [mus, setMus] = useState<number | null>(null);
  const known = pediStore.musKnown(MUSCLES);
  const today = pediStore.musToday(MUSCLES);
  const play = (pool: Muscle[], title: string) => onPlay(nextMuscles(pool), title, pool);
  const next = nextMuscles(MUSCLES);

  return (
    <div className="home anim-fade-up">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={18} /> Pédi
      </button>
      <div className="hello">
        <p className="kicker">Origine · terminaison · action · nerf</p>
        <h1>
          Un muscle, <span>c’est un élastique</span>
        </h1>
      </div>
      <div className="today-card">
        <div className="today-top">
          <GoalRing value={Math.min(today, MUS_DAILY)} max={MUS_DAILY} />
          <div className="today-txt">
            <span className="today-k">Muscles du jour · 3 min</span>
            <strong>{next.map((m) => m.name).join(', ')}</strong>
            <span>
              {known}/{MUSCLES.length} muscles sus
            </span>
          </div>
        </div>
        <button type="button" className="cbtn white" onClick={() => play(MUSCLES, 'Muscles du jour')}>
          <Play size={18} fill="currentColor" /> Jouer 3 muscles
        </button>
      </div>

      <div className="mu-legend">
        <span>
          <i className="o" /> départ (origine)
        </span>
        <b aria-hidden />
        <span>
          <i className="t" /> arrivée (terminaison)
        </span>
      </div>

      <div className="chip-tabs">
        {(
          [
            ['loges', 'Par loge'],
            ['hubs', 'Les carrefours'],
            ['rules', '4 règles pour deviner'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} type="button" className={`chip-tab ${tab === k ? 'on' : ''}`} onClick={() => (sfx.tap(), setTab(k), setOpen(null))}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'loges' && (
        <div className="fiche-list">
          {LOGES.map((l) => {
            const ms = MUSCLES.filter((m) => m.loge === l.id);
            const got = ms.reduce((a, m) => a + nStars(m.q), 0);
            const isOpen = open === l.id;
            return (
              <div key={l.id} style={{ ['--pc' as string]: l.c }}>
                <button type="button" className="fiche-row" aria-expanded={isOpen} onClick={() => (sfx.tap(), setOpen(isOpen ? null : l.id), setMus(null))}>
                  <span className="fr-thumb mu-thumb">
                    <MuscleFig v={ms[0].v} box={boundsOf(ms, ms[0].v)} m={ms} colors={ms.map(() => l.c)} label="" />
                  </span>
                  <span className="fr-main">
                    <strong>{l.n}</strong>
                    <small>
                      {ms.length} muscles · {l.nerf}
                    </small>
                    <span className="mu-bar">
                      <span style={{ width: `${(got / (ms.length * 4)) * 100}%` }} />
                    </span>
                  </span>
                  <Chev on={isOpen} />
                </button>
                {isOpen && (
                  <div className="mu-open anim-fade-up">
                    <button type="button" className="cbtn full" onClick={() => play(ms, l.n)}>
                      <Play size={17} fill="currentColor" /> Jouer cette loge
                    </button>
                    {ms.map((m) => (
                      <div key={m.q} className="mu-item">
                        <button type="button" aria-expanded={mus === m.q} onClick={() => (sfx.tap(), setMus(mus === m.q ? null : m.q))}>
                          <strong>{m.name}</strong>
                          <Stars q={m.q} />
                          <Chev on={mus === m.q} />
                        </button>
                        {mus === m.q && <MuscleLook m={m} />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'hubs' && (
        <>
          <p className="memo-line">Les points où plusieurs muscles se retrouvent. Un seul point appris, plusieurs réponses gagnées.</p>
          <div className="fiche-list">
            {HUBS.map((h) => (
              <div key={h.id}>
                <button type="button" className="fiche-row" aria-expanded={open === h.id} onClick={() => (sfx.tap(), setOpen(open === h.id ? null : h.id))}>
                  <span className="fr-thumb mu-n">{h.ms.length}</span>
                  <span className="fr-main">
                    <strong>{lm(h.id).n}</strong>
                    <small>{h.ms.map((m) => m.name).join(', ')}</small>
                  </span>
                  <Chev on={open === h.id} />
                </button>
                {open === h.id && <Hub id={h.id} ms={h.ms} />}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'rules' && (
        <ol className="mu-rules">
          <li>
            <strong>Il raccourcit, donc il rapproche.</strong>
            <p>L’arrivée va vers le départ. Si tu vois où sont les deux bouts, tu devines l’action.</p>
          </li>
          <li>
            <strong>Il agit sur chaque articulation qu’il croise.</strong>
            <p>Le gastrocnémien part au-dessus du genou : il plie le genou et pointe le pied. Le soléaire part en dessous : il pointe juste le pied.</p>
          </li>
          <li>
            <strong>À la cheville : regarde par où il passe.</strong>
            <p>Devant, il relève le pied. Derrière, il le pointe. En dedans : inversion. En dehors : éversion.</p>
          </li>
          <li>
            <strong>Aux orteils : long = jusqu’au bout.</strong>
            <p>Les longs finissent sur la phalange distale. Les courts s’arrêtent avant.</p>
          </li>
        </ol>
      )}
      <p className="test-src">
        Os : BodyParts3D (© DBCLS, CC BY-SA 2.1 Japon), détourés et animés ; pied : Bourgery et Jacob, domaine public. Textes : anat palpatoire UEM 1-3.
      </p>
    </div>
  );
};
