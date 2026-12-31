// Os « le doigt dessus » : regarder le doigt trouver l'os, le toucher soi-même, puis retrouver son nom,
// le geste et ce qui s'y accroche. Sessions de 4 repères, ~3 minutes.
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Lightbulb, Play, X, Zap } from 'lucide-react';
import { Box, MUSCLES, ViewId, shuffle } from '../../data/pedi/muscles';
import { CADRES, OS, Os as OsT, ZONES, dotOf, dotsForOs, optionsOs } from '../../data/pedi/os';
import { OS_DAILY, pediStore, usePedi } from '../../utils/pediStore';
import { confetti, sfx } from '../../utils/fx';
import { MuscleFig, boundsOf, cords } from './MuscleFig';
import { COLORS, Chev, Pane, Stars, nStars, nextMuscles, stars } from './Muscles';
import { GoalRing, Md } from './ui';

const PER_SESSION = 4;
const top = () => {
  window.scrollTo({ top: 0 });
};
const VIEW: Record<ViewId, string> = { face: 'De face', dos: 'De dos', profil: 'De profil, côté externe', dessus: 'Pied vu de dessus', plante: 'Sous le pied' };
const zoneOf = (o: OsT) => ZONES.find((z) => z.id === o.z)!;

/* ------------------------------------------------------------------ figures */
const Fig: React.FC<{ o: OsT; finger?: boolean; cap?: string }> = ({ o, finger, cap }) => {
  const { v, box: b } = CADRES[o.c];
  // pied entier : on zoome autour du point
  const box: Box = b[3] > 1000 ? [b[0], Math.min(Math.max(o.at[v]![0][1] - 330, b[1]), 650), b[2], 640] : [...b];
  return (
    <Pane cap={cap ?? VIEW[v]}>
      <MuscleFig v={v} box={box} dots={[{ ...dotOf(o, v), k: 'o' }]} finger={finger ? o.doigt : undefined} label={`${o.name}, ${VIEW[v]}`} />
    </Pane>
  );
};

/** Les muscles qui s'y accrochent, en élastiques. */
const Accroche: React.FC<{ o: OsT }> = ({ o }) => {
  const ms = MUSCLES.filter((m) => o.ms.includes(m.q));
  if (!ms.length) return null;
  const n = (v: ViewId) => ms.flatMap((m) => cords(m, v)).filter((c) => c.o && c.t).length;
  const v = (['face', 'dos', 'profil', 'dessus', 'plante'] as ViewId[]).reduce((a, b) => (n(b) > n(a) ? b : a), ms[0].v);
  return (
    <div className="mu-hub os-hub">
      <MuscleFig v={v} box={boundsOf(ms, v)} m={ms} colors={COLORS} dots={[{ ...dotOf(o, v), k: 'o' }]} draw label={ms.map((m) => m.name).join(', ')} />
      <ul>
        {ms.map((m, i) => (
          <li key={m.q}>
            <i style={{ background: COLORS[i] }} />
            <strong>{m.name}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Fiche visuelle d'un os (utilisée aussi dans l'anat palpatoire). */
export const OsLook: React.FC<{ o: OsT; texts?: boolean }> = ({ o, texts = true }) => (
  <div className="mu-look">
    <div className="mu-figs">
      <Fig o={o} finger />
    </div>
    {texts && (
      <div className="mu-facts">
        <div>
          <b>Patient</b>
          <span>{o.pos}</span>
        </div>
        <div>
          <b>Ton geste</b>
          <span>{o.geste}</span>
        </div>
        <div>
          <b>Vérifie</b>
          <span>
            <Md text={o.chk} />
          </span>
        </div>
        <div>
          <b>À retenir</b>
          <strong>{o.att}</strong>
        </div>
      </div>
    )}
    <Accroche o={o} />
    <div className="mu-tip">
      <Lightbulb size={18} />
      <Md text={o.tip} />
    </div>
  </div>
);

/* ------------------------------------------------------------------ session */
type Kind = 'look' | 'place' | 'geste' | 'name' | 'att';
interface Step {
  o: OsT;
  k: Kind;
  again?: boolean;
}
const BIT: Record<Exclude<Kind, 'look'>, number> = { place: 1, geste: 2, name: 4, att: 8 };
const TITLE: Record<Kind, string> = { look: 'Regarde le doigt', place: 'Touche-le', geste: 'Comment tu le trouves ?', name: 'Le doigt est sur…', att: 'Qu’est-ce qu’il y a ici ?' };

const buildSteps = (os: OsT[]): Step[] => {
  const mix = (k: Kind) => shuffle(os).map((o) => ({ o, k }));
  return [...os.flatMap<Step>((o) => [...(stars(o.q) & 1 ? [] : [{ o, k: 'look' as const }]), { o, k: 'place' }]), ...mix('name'), ...mix('att'), ...mix('geste')];
};

const OsPlay: React.FC<{ os: OsT[]; onExit: () => void; onMore: () => void }> = ({ os, onExit, onMore }) => {
  const [steps, setSteps] = useState(() => buildSteps(os));
  const [i, setI] = useState(0);
  const [res, setRes] = useState<boolean | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [good, setGood] = useState(0);
  const st = steps[i];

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
  const opts = useMemo(() => (st && st.k !== 'look' && st.k !== 'place' ? optionsOs(st.o, st.k) : []), [st]);
  const dots = useMemo(() => (st?.k === 'place' ? dotsForOs(st.o) : []), [st]);

  if (!st)
    return (
      <div className="ls ls-end">
        <div className="end-hero">
          <div className="end-medal">
            <Zap size={40} />
          </div>
          <h1>{os.length} repères trouvés !</h1>
          <p>Refais-les sur ta propre jambe, avec ton doigt.</p>
        </div>
        <div className="fiche-list">
          {os.map((o) => (
            <div key={o.q} className="mu-endrow">
              <strong>{o.name}</strong>
              <Stars q={o.q} />
              <small>{o.att}</small>
            </div>
          ))}
        </div>
        <div className="end-tiles">
          <div className="end-tile xp">
            <b>
              {good}/{steps.filter((s) => s.k !== 'look').length}
            </b>
            <span>bonnes réponses</span>
          </div>
          <div className="end-tile">
            <b>
              {pediStore.musKnown(OS)}/{OS.length}
            </b>
            <span>os sus</span>
          </div>
        </div>
        <div className="ls-actions end-actions">
          <button type="button" className="cbtn light" onClick={onExit}>
            Terminer
          </button>
          <button type="button" className="cbtn" data-primary onClick={onMore}>
            Encore {PER_SESSION}
          </button>
        </div>
      </div>
    );

  const { o, k } = st;
  const { v, box } = CADRES[o.c];
  const answer = (x: string, ok: boolean) => {
    if (res !== null) return;
    if (ok) sfx.correct();
    else sfx.wrong();
    pediStore.recordMus(o.q, BIT[k as Exclude<Kind, 'look'>], ok);
    setPicked(x);
    setRes(ok);
    if (ok) setGood(good + 1);
    else setSteps([...steps, { ...st, again: true }]);
  };
  const next = () => {
    sfx.select();
    setRes(null);
    setPicked(null);
    setI(i + 1);
    top();
  };

  return (
    <div className="ls mu-ls" style={{ ['--pc' as string]: zoneOf(o).c }}>
      <header className="ls-top">
        <button type="button" className="ls-x" aria-label="Quitter" onClick={onExit}>
          <X size={20} />
        </button>
        <div className="ls-progress">
          <span style={{ width: `${(i / steps.length) * 100}%` }} />
        </div>
      </header>
      <section key={i} className="ls-card anim-fade-up">
        <div className="ls-band">
          <div className="ls-band-txt">
            <small>
              {TITLE[k]}
              {st.again ? ' · on le refait' : ''}
            </small>
            <strong>{k === 'name' && res === null ? 'Quel est ce repère ?' : o.name}</strong>
          </div>
        </div>
        <div className="ls-body">
          {k === 'look' && <OsLook o={o} />}
          {k === 'place' && (
            <>
              <p className="mu-hint">{res === null ? 'Touche le bon point. Même à côté, ça marche.' : !res && `Tu as touché : ${dots.find((d) => d.id === picked)?.n}.`}</p>
              <div className={`mu-figs ${res === null ? 'big' : 'mid'}`}>
                {res === null ? (
                  <Pane cap={VIEW[v]}>
                    <MuscleFig v={v} box={box} dots={dots} onTap={(id) => answer(id, id === `os${o.q}`)} label="Touche le bon repère" />
                  </Pane>
                ) : (
                  <Fig o={o} finger />
                )}
              </div>
            </>
          )}
          {opts.length > 0 && (
            <>
              {(k !== 'att' || res === null || !o.ms.length) && (
                <div className={`mu-figs ${k === 'geste' && res === null ? 'sm' : 'mid'}`}>
                  <Fig o={o} finger={k === 'name' || (k === 'geste' && res !== null)} />
                </div>
              )}
              {k === 'att' && res !== null && <Accroche o={o} />}
              <div className="q-opts">
                {opts.map((x) => {
                  const cls = res === null ? '' : x === o[k as 'name'] ? 'right' : x === picked ? 'wrong' : 'dim';
                  if (cls === 'dim') return null;
                  return (
                    <button key={x} type="button" className={`q-opt ${cls}`} disabled={res !== null} onClick={() => answer(x, x === o[k as 'name'])}>
                      <span>{x}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>
      {k === 'look' && (
        <div className="ls-actions">
          <button type="button" className="cbtn" data-primary onClick={next}>
            C’est vu, je le touche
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
            {k === 'att' && o.ins ? <Md text={o.ins} /> : o.geste}
            {!res && (
              <div className="mu-recap-tip">
                <Lightbulb size={15} /> <Md text={o.tip} />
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
export const Os: React.FC<{ onBack: () => void; start?: boolean }> = ({ onBack, start }) => {
  usePedi();
  const [play, setPlay] = useState<{ os: OsT[]; pool: OsT[] } | null>(() => (start ? { os: nextMuscles(OS, PER_SESSION), pool: OS } : null));
  const [zone, setZone] = useState<string | null>(null);
  const [os, setOs] = useState<number | null>(null);
  const go = (pool: OsT[]) => {
    sfx.select();
    setPlay({ os: nextMuscles(pool, PER_SESSION), pool });
  };

  if (play)
    return (
      <OsPlay
        key={play.os.map((o) => o.q).join()}
        os={play.os}
        onExit={() => {
          setPlay(null);
          top();
        }}
        onMore={() => {
          const rest = play.pool.filter((o) => !play.os.includes(o));
          go(rest.length ? rest : OS.filter((o) => !play.os.includes(o)));
        }}
      />
    );

  return (
    <div className="home anim-fade-up">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={18} /> Pédi
      </button>
      <div className="hello">
        <p className="kicker">Où · le geste · ce qui s’y accroche</p>
        <h1>
          Les os, <span>le doigt dessus</span>
        </h1>
      </div>
      <div className="today-card">
        <div className="today-top">
          <GoalRing value={Math.min(pediStore.musToday(OS), OS_DAILY)} max={OS_DAILY} />
          <div className="today-txt">
            <span className="today-k">Os du jour · 3 min</span>
            <strong>{PER_SESSION} repères à trouver</strong>
            <span>
              {pediStore.musKnown(OS)}/{OS.length} sus
            </span>
          </div>
        </div>
        <button type="button" className="cbtn white" onClick={() => go(OS)}>
          <Play size={18} fill="currentColor" /> C’est parti
        </button>
      </div>
      <div className="fiche-list">
        {ZONES.map((z) => {
          const l = OS.filter((o) => o.z === z.id);
          const c = CADRES[z.v];
          const isOpen = zone === z.id;
          return (
            <div key={z.id} style={{ ['--pc' as string]: z.c }}>
              <button type="button" className="fiche-row" aria-expanded={isOpen} onClick={() => (sfx.tap(), setZone(isOpen ? null : z.id), setOs(null))}>
                <span className="fr-thumb mu-thumb">
                  <MuscleFig v={c.v} box={c.box} dots={l.map((o) => ({ ...dotOf(o, c.v), k: 'o' }))} label="" />
                </span>
                <span className="fr-main">
                  <strong>{z.n}</strong>
                  <small>{l.length} repères</small>
                  <span className="mu-bar">
                    <span style={{ width: `${(l.reduce((a, o) => a + nStars(o.q), 0) / (l.length * 4)) * 100}%` }} />
                  </span>
                </span>
                <Chev on={isOpen} />
              </button>
              {isOpen && (
                <div className="mu-open anim-fade-up">
                  <button type="button" className="cbtn full" onClick={() => go(l)}>
                    <Play size={17} fill="currentColor" /> Jouer cette zone
                  </button>
                  {l.map((o) => (
                    <div key={o.q} className="mu-item">
                      <button type="button" aria-expanded={os === o.q} onClick={() => (sfx.tap(), setOs(os === o.q ? null : o.q))}>
                        <strong>{o.name}</strong>
                        <Stars q={o.q} />
                        <Chev on={os === o.q} />
                      </button>
                      {os === o.q && <OsLook o={o} />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="test-src">Os : BodyParts3D (© DBCLS, CC BY-SA 2.1 Japon) ; pied : Bourgery et Jacob, domaine public. Textes : anat palpatoire UEM 1-3.</p>
    </div>
  );
};
