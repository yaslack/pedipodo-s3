// L'oral en blocs : le socle, 8 familles, puis « raconte » (tirage au sort, à voix haute).
// Progression rangée avec l'Express : mots/<sujet> = leçon réussie, dit/<sujet> = raconté (6 points sur 8).
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Dices, Lightbulb, Mic, Play, X, Zap } from 'lucide-react';
import { FAMILLES, PLAN, SUJETS, phrases, type Famille, type SujetF } from '../../data/pedi/oral';
import { shuffle } from '../../data/pedi/muscles';
import { confetti, sfx } from '../../utils/fx';
import { pediStore, usePedi } from '../../utils/pediStore';
import { B, Visual } from '../ExpressVis';
import { GoalRing } from './ui';

const PASS = 6;
// accolades : scrollTo renvoie une Promise dans les Chrome récents, useEffect(top) planterait
const top = () => {
  window.scrollTo({ top: 0 });
};
const has = (k: string) => (pediStore.get().exp?.[k] ?? 0) > 0;
const vu = (id: string) => has(`mots/${id}`);
const pret = (id: string) => has(`dit/${id}`);
export const oralReady = () => SUJETS.filter((s) => pret(s.id)).length;

/** Le socle se récite avec le même écran qu'un sujet. */
const SOCLE: SujetF = {
  id: 'socle',
  t: 'Le socle',
  v: ['p', ['Il **sent** mal', 'neuropathie'], ['Il **cicatrise** mal', 'mauvaise circulation'], ['Il **se défend** mal', 'immunité basse']],
  dit: {},
  mots: [],
  f: { id: 'socle', t: 'Le socle', p: '', v: ['s'], dit: {}, sujets: [] },
};

const Points: React.FC<{ s: SujetF }> = ({ s }) => (
  <ol className="o-pts">
    {PLAN.map((pl, i) => {
      const { own, base, fam } = phrases(s, i + 1);
      return (
        <li key={i} style={{ ['--pc' as string]: `var(--p${i + 1})` }}>
          <b>{pl.t}</b>
          {own && (
            <p>
              <B t={own} />
            </p>
          )}
          {base && (
            <p className={own ? 'base' : ''}>
              {own && <em>{fam ? 'Famille' : 'Socle'}</em>}
              <B t={base} />
            </p>
          )}
        </li>
      );
    })}
  </ol>
);

const Shell: React.FC<{ pct: number; onExit: () => void; children: React.ReactNode; k: React.Key }> = ({ pct, onExit, children, k }) => {
  useEffect(() => {
    document.body.classList.add('immersive');
    return () => document.body.classList.remove('immersive');
  }, []);
  useEffect(top, [k]);
  return (
    <div className="ls mu-ls x-ls">
      <header className="ls-top">
        <button type="button" className="ls-x" aria-label="Quitter" onClick={onExit}>
          <X size={20} />
        </button>
        <div className="ls-progress">
          <span style={{ width: `${pct * 100}%` }} />
        </div>
      </header>
      <section key={k} className="ls-card anim-fade-up">
        {children}
      </section>
    </div>
  );
};
const Band: React.FC<{ k: string; t: string }> = ({ k, t }) => (
  <div className="ls-band">
    <div className="ls-band-txt x-band">
      <small>{k}</small>
      <strong>{t}</strong>
    </div>
  </div>
);
const Next: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <div className="ls-actions">
    <button type="button" className="cbtn" data-primary onClick={onClick}>
      {children}
    </button>
  </div>
);

/* ------------------------------------------------------------------ leçon : une famille */
type Step = { k: 'histoire' } | { k: 'voir' | 'mots'; s: SujetF } | { k: 'qui'; s: SujetF; mot: string };

/** 9 étiquettes : les 5 mots du sujet et 4 mots des autres sujets de la famille. */
const Mots: React.FC<{ s: SujetF; onDone: (ok: boolean) => void }> = ({ s, onDone }) => {
  const [chips] = useState(() => shuffle([...s.mots, ...shuffle(s.f.sujets.filter((o) => o.id !== s.id).flatMap((o) => o.mots)).slice(0, 4)]));
  const [hit, setHit] = useState<string[]>([]);
  const found = s.mots.filter((m) => hit.includes(m)).length;
  const bad = hit.length - found;
  const done = found === s.mots.length;
  return (
    <>
      <Band k="Touche ses 5 mots" t={s.t} />
      <div className="ls-body">
        <div className="o-chips">
          {chips.map((m) => {
            const on = hit.includes(m);
            const ok = s.mots.includes(m);
            return (
              <button
                key={m}
                type="button"
                className={on ? (ok ? 'ok' : 'no') : ''}
                disabled={on || done}
                onClick={() => {
                  if (ok) sfx.correct();
                  else sfx.wrong();
                  setHit([...hit, m]);
                }}
              >
                {on && (ok ? <Check size={17} strokeWidth={4} /> : <X size={17} strokeWidth={4} />)} {m}
              </button>
            );
          })}
        </div>
        <p className="mu-hint" role="status">
          {done ? (bad ? `Les 5 y sont, avec ${bad} erreur${bad > 1 ? 's' : ''}. ${bad > 1 ? 'On le refait tout à l’heure.' : ''}` : 'Parfait, sans erreur !') : `${found}/5 trouvés`}
        </p>
      </div>
      {done && <Next onClick={() => onDone(bad < 2)}>Continuer</Next>}
    </>
  );
};

const Lecon: React.FC<{ f: Famille; onExit: () => void; onDire: (s: SujetF) => void }> = ({ f, onExit, onDire }) => {
  const [sujets] = useState(() => SUJETS.filter((s) => s.f === f));
  const [steps, setSteps] = useState<Step[]>(() => [
    { k: 'histoire' },
    ...sujets.flatMap((s): Step[] => [{ k: 'voir', s }, { k: 'mots', s }]),
    ...shuffle(sujets.flatMap((s) => shuffle(s.mots).slice(0, 2).map((mot): Step => ({ k: 'qui', s, mot })))),
  ]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const st = steps[i];
  const go = () => {
    sfx.select();
    setPick(null);
    setI(i + 1);
  };
  useEffect(() => {
    if (!st) {
      sfx.complete();
      confetti();
    }
  }, [st]);

  if (!st) {
    const s = sujets.find((x) => !pret(x.id)) ?? sujets[0];
    return (
      <Shell pct={1} onExit={onExit} k="fin">
        <div className="end-hero">
          <div className="end-medal">
            <Zap size={40} />
          </div>
          <h1>{sujets.length} sujets d’un coup !</h1>
          <p>{f.t}. Maintenant, dis-en un à voix haute.</p>
        </div>
        <div className="ls-actions end-actions">
          <button type="button" className="cbtn light" onClick={onExit}>
            Plus tard
          </button>
          <button type="button" className="cbtn" data-primary onClick={() => onDire(s)}>
            <Mic size={18} /> Raconter
          </button>
        </div>
      </Shell>
    );
  }
  return (
    <Shell pct={i / steps.length} onExit={onExit} k={i}>
      {st.k === 'histoire' && (
        <>
          <Band k={`Une famille, ${sujets.length} sujets`} t={f.t} />
          <div className="ls-body">
            <Visual v={f.v} />
            <div className="x-txt">
              <B t={f.p} />
            </div>
            <h3 className="o-h">À dire pour les {sujets.length} sujets</h3>
            <ol className="o-pts">
              {PLAN.map((pl, n) =>
                f.dit[n + 1] ? (
                  <li key={n} value={n + 1} style={{ ['--pc' as string]: `var(--p${n + 1})` }}>
                    <b>{pl.t}</b>
                    <p>
                      <B t={f.dit[n + 1]!} />
                    </p>
                  </li>
                ) : null
              )}
            </ol>
          </div>
          <Next onClick={go}>J’ai compris</Next>
        </>
      )}
      {st.k === 'voir' && (
        <>
          <Band k="Ce qui change" t={st.s.t} />
          <div className="ls-body">
            <Visual v={st.s.v} />
            <ol className="o-pts">
              {PLAN.map((pl, n) =>
                st.s.dit[n + 1] ? (
                  <li key={n} value={n + 1} style={{ ['--pc' as string]: `var(--p${n + 1})` }}>
                    <b>{pl.t}</b>
                    <p>
                      <B t={st.s.dit[n + 1]!} />
                    </p>
                  </li>
                ) : null
              )}
            </ol>
          </div>
          <Next onClick={go}>Je teste</Next>
        </>
      )}
      {st.k === 'mots' && (
        <Mots
          s={st.s}
          onDone={(ok) => {
            pediStore.recordExp(`mots/${st.s.id}`, ok);
            if (!ok) setSteps([...steps, st]);
            go();
          }}
        />
      )}
      {st.k === 'qui' && (
        <>
          <Band k="Quel sujet ?" t={st.mot} />
          <div className="ls-body">
            <div className="o-qui">
              {sujets.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`cbtn light ${pick && s === st.s ? 'ok' : pick === s.id ? 'no' : ''}`}
                  disabled={!!pick}
                  onClick={() => {
                    const ok = s === st.s;
                    if (ok) sfx.correct();
                    else {
                      sfx.wrong();
                      setSteps([...steps, st]);
                    }
                    setPick(s.id);
                  }}
                >
                  {s.t}
                </button>
              ))}
            </div>
          </div>
          {pick && <Next onClick={go}>{pick === st.s.id ? 'Oui ! Continuer' : 'Raté, il reviendra'}</Next>}
        </>
      )}
    </Shell>
  );
};

/* ------------------------------------------------------------------ raconter un sujet */
const Dire: React.FC<{ s: SujetF; onExit: () => void; onMore: () => void }> = ({ s, onExit, onMore }) => {
  const [n, setN] = useState(0);
  const [see, setSee] = useState(false);
  const [hint, setHint] = useState(false);
  const [miss, setMiss] = useState<number[]>([]);
  const { own, base, fam } = phrases(s, Math.min(Math.max(n, 1), PLAN.length));
  const good = PLAN.length - miss.length;

  const mark = (ok: boolean) => {
    if (ok) sfx.correct();
    else sfx.tick();
    const m = ok ? miss : [...miss, n];
    setMiss(m);
    setSee(false);
    setHint(false);
    setN(n + 1);
    if (n === PLAN.length) {
      const passed = PLAN.length - m.length >= PASS;
      pediStore.recordExp(`dit/${s.id}`, passed);
      if (passed) {
        sfx.complete();
        confetti();
      }
    }
  };

  if (n === 0)
    return (
      <Shell pct={0} onExit={onExit} k={0}>
        <Band k={s === SOCLE ? 'À savoir une seule fois' : 'Ton sujet'} t={s.t} />
        <div className="ls-body">
          <div className="x-txt">Le jour J, tu écris d’abord ces 8 titres sur ton brouillon. Ici, tu dis chaque point <strong>à voix haute</strong>, puis tu vérifies.</div>
          <ol className="o-pts mini">
            {PLAN.map((p, i) => (
              <li key={i} style={{ ['--pc' as string]: `var(--p${i + 1})` }}>
                <b>{p.t}</b>
              </li>
            ))}
          </ol>
        </div>
        <Next onClick={() => (sfx.select(), setN(1))}>
          <Mic size={18} /> Je commence
        </Next>
      </Shell>
    );
  if (n > PLAN.length)
    return (
      <Shell pct={1} onExit={onExit} k="fin">
        <div className="end-hero">
          <div className="end-medal">
            <Mic size={38} />
          </div>
          <h1>
            {good} points sur {PLAN.length}
          </h1>
          <p>{good >= PASS ? `${s.t} : tu tiens le sujet.` : `Il en faut ${PASS}. Relis ce qui manque et recommence.`}</p>
        </div>
        {miss.length > 0 && (
          <ol className="o-pts">
            {miss.map((m) => (
              <li key={m} value={m} style={{ ['--pc' as string]: `var(--p${m})` }}>
                <b>{PLAN[m - 1].t}</b>
                <p>
                  <B t={phrases(s, m).own ?? phrases(s, m).base ?? ''} />
                </p>
              </li>
            ))}
          </ol>
        )}
        <div className="ls-actions end-actions">
          <button type="button" className="cbtn light" onClick={onExit}>
            Terminer
          </button>
          {good >= PASS ? (
            <button type="button" className="cbtn" data-primary onClick={onMore}>
              <Dices size={18} /> Un autre
            </button>
          ) : (
            <button type="button" className="cbtn" data-primary onClick={() => (setMiss([]), setN(1))}>
              Recommencer
            </button>
          )}
        </div>
      </Shell>
    );
  return (
    <Shell pct={(n - 1) / PLAN.length} onExit={onExit} k={n}>
      <div style={{ ['--pc' as string]: `var(--p${n})`, display: 'contents' }}>
        <Band k={`${s.t} · point ${n} sur 8`} t={PLAN[n - 1].t} />
        <div className="ls-body">
          {!see ? (
            <div className="o-say">
              <span className="o-mic">
                <Mic size={34} />
              </span>
              <strong>{PLAN[n - 1].q}</strong>
              <small>{own ? 'Dis-le à voix haute, avec tes mots.' : fam ? 'C’est la phrase de la famille.' : 'C’est la phrase du socle.'}</small>
            </div>
          ) : (
            <div className="o-rep">
              {own && (
                <p>
                  <B t={own} />
                </p>
              )}
              {base && (
                <p className={own ? 'base' : ''}>
                  {own && <em>{fam ? 'Famille' : 'Socle'}</em>}
                  <B t={base} />
                </p>
              )}
            </div>
          )}
          {!see && hint && <Visual v={s.v} />}
        </div>
        <div className="ls-actions o-act">
          {see ? (
            <>
              <button type="button" className="cbtn bad" onClick={() => mark(false)}>
                Oublié
              </button>
              <button type="button" className="cbtn good" onClick={() => mark(true)}>
                Je l’ai dit
              </button>
            </>
          ) : (
            <>
              <button type="button" className="cbtn light" disabled={hint} onClick={() => (sfx.tap(), setHint(true))}>
                <Lightbulb size={18} /> Image
              </button>
              <button type="button" className="cbtn" data-primary onClick={() => (sfx.select(), setSee(true))}>
                Vérifier
              </button>
            </>
          )}
        </div>
      </div>
    </Shell>
  );
};

/* ------------------------------------------------------------------ accueil */
/** Tirage : d'abord un sujet vu mais pas encore raconté, sinon un pas prêt, sinon n'importe lequel. */
const draw = (not?: string): SujetF => {
  const rest = SUJETS.filter((s) => s.id !== not);
  const pools = [rest.filter((s) => vu(s.id) && !pret(s.id)), rest.filter((s) => !pret(s.id)), rest];
  return shuffle(pools.find((p) => p.length)!)[0];
};

export const Oral: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  usePedi();
  const [lecon, setLecon] = useState<Famille | null>(null);
  const [dire, setDire] = useState<SujetF | null>(null);
  const [fiche, setFiche] = useState<SujetF | null>(null);
  const [roll, setRoll] = useState<{ s: SujetF; left: number } | null>(null);
  const ready = oralReady();

  // le tirage : les titres défilent, puis s'arrêtent sur le sujet
  useEffect(() => {
    if (!roll || roll.left === 0) return;
    const id = setTimeout(() => {
      sfx.tick();
      setRoll({ s: roll.left === 1 ? draw(roll.s.id) : shuffle(SUJETS)[0], left: roll.left - 1 });
    }, 60 + (14 - roll.left) * 12);
    return () => clearTimeout(id);
  }, [roll]);

  const home = () => {
    setLecon(null);
    setDire(null);
    setFiche(null);
    setRoll(null);
    top();
  };
  const spin = () => {
    home();
    sfx.select();
    setRoll({ s: draw(dire?.id), left: 14 });
  };
  const say = (s: SujetF) => {
    sfx.select();
    setLecon(null);
    setRoll(null);
    setDire(s);
  };

  if (lecon) return <Lecon key={lecon.id} f={lecon} onExit={home} onDire={say} />;
  if (dire) return <Dire key={dire.id} s={dire} onExit={home} onMore={spin} />;
  if (fiche)
    return (
      <div className="x-page anim-fade-up">
        <button type="button" className="back-link" onClick={() => (sfx.tap(), setFiche(null), top())}>
          <ArrowLeft size={18} /> Les familles
        </button>
        <h1 className="page-title">{fiche.t}</h1>
        {fiche === SOCLE && (
          <p className="x-txt" style={{ margin: 0 }}>
            <B t="Ces 8 phrases marchent pour **presque tous les sujets**. Même avec un trou, tu as quelque chose à dire à chaque point." />
          </p>
        )}
        {fiche !== SOCLE && <Visual v={fiche.v} />}
        <Points s={fiche} />
        {fiche === SOCLE && (
          <>
            <h3 className="o-h">« Et chez un diabétique ? » Trois raisons</h3>
            <Visual v={SOCLE.v} />
            <p className="x-txt" style={{ margin: 0 }}>
              <B t="Donc : soin **très doux**, je **ne perce pas**, je **ne blesse pas**, je teste au **monofilament**, et j’**oriente** au moindre doute." />
            </p>
            <h3 className="o-h">Si tu as un blanc</h3>
            <div className="mu-tip">
              <Lightbulb size={20} />
              <div>
                <B t="« Concrètement, au cabinet, voilà ce que je fais… » Puis tu enchaînes sur **ton rôle**. Et si tu ne sais pas : « Dans le doute, **j’oriente vers le médecin**. »" />
              </div>
            </div>
          </>
        )}
        <button type="button" className="cbtn" onClick={() => say(fiche)}>
          <Mic size={18} /> Raconter à voix haute
        </button>
      </div>
    );

  const next = FAMILLES.find((f) => f.sujets.some((s) => !vu(s.id)));
  const socleOk = pret('socle');
  return (
    <div className="x-page anim-fade-up">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={18} /> Pédi
      </button>
      <h1 className="page-title">Les 25 sujets</h1>
      <div className="today-card">
        <div className="today-top">
          <GoalRing value={ready} max={SUJETS.length} />
          <div className="today-txt">
            <span className="today-k">{roll ? (roll.left ? 'Tirage au sort…' : 'Ton sujet') : 'Oral du 4 janvier'}</span>
            <strong aria-live="polite">{roll ? roll.s.t : !socleOk ? 'D’abord le socle' : next ? next.t : 'Raconte-les tous'}</strong>
            <span>
              {ready}/{SUJETS.length} sujets racontés
            </span>
          </div>
        </div>
        <div className="o-two">
          <button type="button" className="cbtn white" disabled={!!roll?.left} onClick={spin}>
            <Dices size={18} /> Tirer
          </button>
          {roll ? (
            <button type="button" className="cbtn white" disabled={!!roll.left} onClick={() => say(roll.s)}>
              <Mic size={18} /> Raconter
            </button>
          ) : !socleOk ? (
            <button type="button" className="cbtn white" onClick={() => (sfx.select(), setFiche(SOCLE), top())}>
              <Play size={18} fill="currentColor" /> Le socle
            </button>
          ) : (
            <button type="button" className="cbtn white" onClick={() => (next ? (sfx.select(), setLecon(next)) : spin())}>
              <Play size={18} fill="currentColor" /> {next ? 'Apprendre' : 'Au hasard'}
            </button>
          )}
        </div>
      </div>

      <button type="button" className="more-row" onClick={() => (sfx.select(), setFiche(SOCLE), top())}>
        <span className="more-ic c3">{socleOk ? <Check size={22} strokeWidth={4} /> : <Zap size={22} />}</span>
        <span>
          <strong>Le socle</strong>
          <small>8 phrases qui servent dans presque tous les sujets</small>
        </span>
        <ChevronRight size={20} className="ic" />
      </button>

      {FAMILLES.map((f, i) => {
        const list = SUJETS.filter((s) => s.f === f);
        const all = list.every((s) => pret(s.id));
        return (
          <section key={f.id} className="x-idea" style={{ ['--pc' as string]: `var(--p${i + 1})` }}>
            <header>
              <span className="x-num">{all ? <Check size={20} strokeWidth={4} /> : i + 1}</span>
              <h3>{f.t}</h3>
            </header>
            <div className="o-suj">
              {list.map((s) => (
                <button key={s.id} type="button" className={pret(s.id) ? 'ok' : vu(s.id) ? 'vu' : ''} onClick={() => (sfx.tap(), setFiche(s), top())}>
                  <i>{pret(s.id) && <Check size={12} strokeWidth={5} color="#fff" />}</i>
                  {s.t}
                </button>
              ))}
            </div>
            <button type="button" className="cbtn light" onClick={() => (sfx.select(), setLecon(f))}>
              <Play size={17} fill="currentColor" /> {list.every((s) => vu(s.id)) ? 'Revoir' : 'Apprendre'} les {list.length} ensemble
            </button>
          </section>
        );
      })}
      <p className="fp-legend">
        Un point plein : tu l’as raconté. À moitié : tu connais ses mots. Touche un sujet pour le lire.
      </p>
    </div>
  );
};
