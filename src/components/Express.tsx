// Express : l'essentiel d'une matière en petites idées animées. À lire (page) ou à jouer
// (4 idées, vrai/faux sur les propositions d'annales, ~3 minutes).
import React, { useEffect, useState } from 'react';
import { Check, ClipboardCheck, Lightbulb, Play, RotateCcw, X, Zap } from 'lucide-react';
import { EXPRESS, Idea, VF, ideaVFs, ideaYears } from '../data/express';
import { shuffle } from '../data/pedi/muscles';
import type { UEData } from '../types/revision';
import { confetti, sfx } from '../utils/fx';
import { EXP_KNOWN, pediStore, usePedi } from '../utils/pediStore';
import { GoalRing, Md } from './pedi/ui';
import { B, Visual } from './ExpressVis';

const PER_SESSION = 4;
const top = () => window.scrollTo({ top: 0 });
const key = (ue: UEData, i: Idea) => `${ue.id}/${i.k}`;
const score = (ue: UEData, i: Idea) => pediStore.get().exp?.[key(ue, i)];
export const expKnown = (ue: UEData) => EXPRESS[ue.id].filter((i) => (score(ue, i) ?? 0) >= EXP_KNOWN).length;

/** D'abord les idées commencées mais pas sues, puis les nouvelles dans l'ordre, puis les sues. */
const pick = (ue: UEData): Idea[] => {
  const rank = (i: Idea) => (score(ue, i) === undefined ? 1 : score(ue, i)! >= EXP_KNOWN ? 2 : 0);
  const todo = EXPRESS[ue.id].filter((i) => rank(i) < 2);
  return (todo.length ? [...todo].sort((x, y) => rank(x) - rank(y)) : shuffle(EXPRESS[ue.id])).slice(0, PER_SESSION);
};

const Look: React.FC<{ i: Idea }> = ({ i }) => (
  <>
    <Visual v={i.v} />
    <div className="x-txt">
      <Md text={i.p} />
    </div>
    {i.tip && (
      <div className="mu-tip">
        <Lightbulb size={20} />
        <div>
          <Md text={i.tip} />
        </div>
      </div>
    )}
  </>
);

export const ExpressPage: React.FC<{ ue: UEData; onPlay: () => void; onQuiz: () => void }> = ({ ue, onPlay, onQuiz }) => {
  usePedi();
  const ideas = EXPRESS[ue.id];
  const known = expKnown(ue);
  return (
    <div className="x-page">
      <div className="today-card">
        <div className="today-top">
          <GoalRing value={known} max={ideas.length} />
          <div className="today-txt">
            <span className="today-k">
              {ue.title} · {+ue.examDate.slice(8, 10)} jan.
            </span>
            <strong>{known === ideas.length ? 'Tu sais l’essentiel !' : pick(ue)[0].t}</strong>
            <span>
              {known}/{ideas.length} idées sues
            </span>
          </div>
        </div>
        <button type="button" className="cbtn white" onClick={() => (sfx.select(), onPlay())}>
          <Play size={18} fill="currentColor" /> Jouer 4 idées · 3 min
        </button>
      </div>
      {ideas.map((i, n) => {
        const years = ideaYears(ue, i);
        const ok = (score(ue, i) ?? 0) >= EXP_KNOWN;
        return (
          <section key={i.k} className="x-idea" style={{ ['--pc' as string]: `var(--p${(n % 6) + 1})` }}>
            <header>
              <span className="x-num">{ok ? <Check size={20} strokeWidth={4} /> : n + 1}</span>
              <h3>{i.t}</h3>
            </header>
            {years.length > 0 && <span className={`pill ${years.length > 1 ? 'hot' : ''}`}>Tombé en {years.join(' et ')}</span>}
            <Look i={i} />
          </section>
        );
      })}
      <button type="button" className="cbtn" onClick={onQuiz}>
        <ClipboardCheck size={18} /> M’entraîner sur les QCM
      </button>
    </div>
  );
};

type Step = { idea: Idea; vf?: VF; again?: boolean };

/** Une idée = la regarder, 2 vrai/faux, puis un 3e mélangé à la fin. Annales d'abord, un vrai et un faux si possible. */
const build = (ue: UEData, ideas: Idea[]): Step[] => {
  const last: Step[] = [];
  const first = ideas.flatMap((idea): Step[] => {
    const pool = shuffle(ideaVFs(ue, idea)).sort((x, y) => Number(!!y.src) - Number(!!x.src));
    const one = pool[0];
    const two = pool.find((v) => v.ok !== one.ok) ?? pool[1];
    const three = pool.find((v) => v !== one && v !== two);
    if (three) last.push({ idea, vf: three });
    return [{ idea }, ...shuffle([one, two]).map((vf) => ({ idea, vf }))];
  });
  return [...first, ...shuffle(last)];
};

export const ExpressPlay: React.FC<{ ue: UEData; onExit: () => void; onMore: () => void }> = ({ ue, onExit, onMore }) => {
  const [ideas] = useState(() => pick(ue));
  const [steps, setSteps] = useState(() => build(ue, ideas));
  const [i, setI] = useState(0);
  const [res, setRes] = useState<boolean | null>(null);
  const [good, setGood] = useState(0);
  const [combo, setCombo] = useState(0);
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

  const answer = (v: boolean) => {
    const ok = v === st.vf!.ok;
    if (ok) sfx.correct();
    else sfx.wrong();
    pediStore.recordExp(key(ue, st.idea), ok);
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
    setI(i + 1);
    top();
  };

  if (!st)
    return (
      <div className="ls ls-end x-ls">
        <div className="end-hero">
          <div className="end-medal">
            <Zap size={40} />
          </div>
          <h1>{ideas.length} idées de plus !</h1>
          <p>{ue.title}</p>
        </div>
        <div className="fiche-list">
          {ideas.map((d) => (
            <div key={d.k} className="mu-endrow">
              <strong>{d.t}</strong>
              {(score(ue, d) ?? 0) >= EXP_KNOWN ? <Check size={20} strokeWidth={4} color="var(--good)" /> : <RotateCcw size={18} color="var(--muted)" />}
            </div>
          ))}
        </div>
        <div className="end-tiles x-two">
          <div className="end-tile xp">
            <b>
              {good}/{steps.filter((s) => s.vf).length}
            </b>
            <span>bonnes réponses</span>
          </div>
          <div className="end-tile">
            <b>
              {expKnown(ue)}/{EXPRESS[ue.id].length}
            </b>
            <span>idées sues</span>
          </div>
        </div>
        <div className="ls-actions end-actions">
          <button type="button" className="cbtn light" onClick={onExit}>
            Terminer
          </button>
          <button type="button" className="cbtn" data-primary onClick={onMore}>
            Encore 4
          </button>
        </div>
      </div>
    );

  const { idea, vf } = st;
  return (
    <div className="ls mu-ls x-ls" style={{ ['--pc' as string]: `var(--p${(EXPRESS[ue.id].indexOf(idea) % 6) + 1})` }}>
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
        {vf ? (
          <div className={`ls-body x-vf ${res !== null ? 'done' : ''}`}>
            <div className="x-ask">
              <span className={`pill ${vf.src ? 'hot' : ''}`}>
                {vf.src ?? 'Entraînement'}
                {st.again ? ' · on le refait' : ''}
              </span>
              {vf.stem && <small>{vf.stem}</small>}
              {vf.image && <img className="x-img" src={`${import.meta.env.BASE_URL}${vf.image}`} alt="Photo de la question" />}
              <strong>{vf.txt}</strong>
            </div>
            <div className="x-btns">
              {[false, true].map((v) => (
                <button key={String(v)} type="button" className={`cbtn ${v ? 'good' : 'bad'} ${res !== null && v !== vf.ok ? 'off' : ''}`} disabled={res !== null} onClick={() => answer(v)}>
                  {v ? <Check size={26} strokeWidth={4} /> : <X size={26} strokeWidth={4} />}
                  {v ? 'Vrai' : 'Faux'}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="ls-band">
              <div className="ls-band-txt x-band">
                <small>Regarde</small>
                <strong>{idea.t}</strong>
              </div>
            </div>
            <div className="ls-body">
              <Look i={idea} />
            </div>
            <div className="ls-actions">
              <button type="button" className="cbtn" data-primary onClick={next}>
                J’ai compris
              </button>
            </div>
          </>
        )}
      </section>
      {vf && res !== null && (
        <div className={`ls-sheet ${res ? 'good' : 'bad'} pop in`} role="status">
          <div className="ls-sheet-head">
            <span className="ls-sheet-ic">{res ? <Check size={24} color="#fff" strokeWidth={4} /> : <X size={24} color="#fff" strokeWidth={4} />}</span>
            <div>
              <strong>{res ? 'Oui !' : 'Raté, il reviendra'}</strong>
              <span>C’est {vf.ok ? 'vrai' : 'faux'}.</span>
            </div>
          </div>
          <div className="mu-recap">
            <B t={vf.why} />
          </div>
          <button type="button" className={`cbtn ${res ? 'good' : 'bad'}`} autoFocus onClick={next}>
            Continuer
          </button>
        </div>
      )}
    </div>
  );
};
