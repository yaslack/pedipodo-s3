// Séance « Par cœur » — même parcours et même interface que RemPodo :
// Découvre → Complète → Initiales → Récite, partie par partie, en plein écran.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Lightbulb,
  Mic,
  Pencil,
  RefreshCw,
  Square,
  Star,
  Trophy,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import { DAILY_RECITES, KNOWN, PASS, pediStore } from '../../utils/pediStore';
import { FICHES, Fiche, getFiche, markSegments, partInfo, pc, TTS } from '../../utils/pediText';
import { confetti, sfx } from '../../utils/fx';
import { Marked, PBar, Zoom } from './ui';

export type StepT = 'read' | 'cloze' | 'ini' | 'recite' | 'plan';
export interface Step {
  t: StepT;
  fid: string;
  i: number;
  review?: boolean;
  retry?: number;
}
export interface Session {
  kind: 'daily' | 'fiche' | 'all' | 'part' | 'jury';
  title: string;
  fid?: string;
  steps: Step[];
}

const STEPS = [
  { id: 'read', name: 'Découvre', Icon: BookOpen },
  { id: 'cloze', name: 'Complète', Icon: Pencil },
  { id: 'ini', name: 'Initiales', Icon: Type },
  { id: 'recite', name: 'Récite', Icon: Mic },
] as const;

/* ---------------------------------------------------------------- construction des séances */
export function ladder(list: { fid: string; i: number }[]): Step[] {
  const need = list.map((x) => ({ ...x, lv: pediStore.isKnown(x.fid, x.i) ? 2 : pediStore.level(x.fid, x.i) }));
  const steps: Step[] = [];
  need.forEach((x) => {
    if (x.lv < 1) steps.push({ t: 'read', fid: x.fid, i: x.i });
    if (x.lv < 2) steps.push({ t: 'cloze', fid: x.fid, i: x.i });
  });
  need.forEach((x) => {
    if (x.lv < 3) steps.push({ t: 'ini', fid: x.fid, i: x.i });
  });
  need.forEach((x) => steps.push({ t: 'recite', fid: x.fid, i: x.i }));
  return steps;
}

export function dailySession(newPer: number): Session {
  const due = pediStore
    .dueParts(FICHES)
    .slice(0, 12)
    .map((x): Step => ({ t: 'recite', fid: x.fid, i: x.i, review: true }));
  const f = pediStore.currentFiche(FICHES);
  const fresh = f ? pediStore.nextNewParts(f, newPer).map((i) => ({ fid: f.id, i })) : [];
  let steps = [...due, ...ladder(fresh)];
  let title = 'Séance du jour';
  if (!steps.length) {
    const oldest = [...FICHES].sort((a, b) => pediStore.lastSeen(a) - pediStore.lastSeen(b))[0];
    steps = oldest.parts.map((_, i) => ({ t: 'recite' as const, fid: oldest.id, i, review: true }));
    title = `Révision : ${oldest.title}`;
  }
  return { kind: 'daily', title, fid: f?.id, steps };
}

export function ficheSession(f: Fiche, newPer: number): Session {
  const fresh = pediStore.nextNewParts(f, newPer);
  if (fresh.length) {
    pediStore.setCurrent(f.id);
    const due = pediStore.dueParts(FICHES, f.id).map((x): Step => ({ t: 'recite', fid: f.id, i: x.i, review: true }));
    return { kind: 'fiche', title: f.title, fid: f.id, steps: [...due, ...ladder(fresh.map((i) => ({ fid: f.id, i })))] };
  }
  return reciteAllSession(f);
}

export const reciteAllSession = (f: Fiche): Session => ({
  kind: 'all',
  title: `Toute la fiche : ${f.title}`,
  fid: f.id,
  steps: f.parts.map((_, i) => ({ t: 'recite', fid: f.id, i, review: pediStore.isKnown(f.id, i) })),
});

export const partSession = (f: Fiche, i: number): Session => ({
  kind: 'part',
  title: `${f.title} · ${f.parts[i].title}`,
  fid: f.id,
  steps: pediStore.isKnown(f.id, i) ? [{ t: 'ini', fid: f.id, i }, { t: 'recite', fid: f.id, i, review: true }] : ladder([{ fid: f.id, i }]),
});

export const jurySession = (f: Fiche): Session => ({
  kind: 'jury',
  title: `Oral blanc : ${f.title}`,
  fid: f.id,
  steps: [{ t: 'plan', fid: f.id, i: 0 }, ...f.parts.map((_, i) => ({ t: 'recite' as const, fid: f.id, i, review: true }))],
});

/* ---------------------------------------------------------------- composant */
interface UI {
  revealed: Set<number>;
  all: boolean;
  peek: Set<number>;
  checked: Set<number>;
  hint: boolean;
  phase: 'ask' | 'check' | 'result';
  result: { pct: number; passed: boolean; xp: number; ficheDone: boolean } | null;
  planShown: boolean;
}
const freshUi = (): UI => ({
  revealed: new Set(),
  all: false,
  peek: new Set(),
  checked: new Set(),
  hint: false,
  phase: 'ask',
  result: null,
  planShown: false,
});

export const Learn: React.FC<{
  session: Session;
  onClose: () => void;
  onMore?: (fid: string) => void;
  newPer: number;
}> = ({ session, onClose, onMore, newPer }) => {
  const [steps, setSteps] = useState<Step[]>(session.steps);
  const [pos, setPos] = useState(0);
  const [ui, setUi] = useState<UI>(freshUi);
  const [tts, setTts] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [sheetIn, setSheetIn] = useState(false);
  const stats = useRef({ xp: 0, combo: 0, recites: 0, pctSum: 0, passed: [] as { fid: string; i: number; firstTime: boolean }[], touched: new Set<string>(session.steps.map((s) => s.fid)) });
  const [, force] = useState(0);
  const t0 = useRef(Date.now());
  const [sec, setSec] = useState(0);
  const isJury = session.kind === 'jury';

  useEffect(() => {
    document.body.classList.add('immersive');
    window.scrollTo({ top: 0 });
    return () => {
      document.body.classList.remove('immersive');
      TTS.stop();
    };
  }, []);
  useEffect(() => {
    if (!isJury) return;
    const id = setInterval(() => setSec(Math.floor((Date.now() - t0.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, [isJury]);
  useEffect(() => {
    if (ui.phase === 'result') {
      const id = requestAnimationFrame(() => setSheetIn(true));
      return () => cancelAnimationFrame(id);
    }
    setSheetIn(false);
  }, [ui.phase]);

  const step = steps[pos];
  const fiche = step ? getFiche(step.fid)! : undefined;
  const info = useMemo(() => (step && fiche ? partInfo(fiche, step.i) : null), [step, fiche]);

  const gain = (n: number) => {
    stats.current.xp += n;
  };

  const next = () => {
    TTS.stop();
    setTts(false);
    if (step && ui.phase !== 'result') {
      if (step.t === 'read') {
        pediStore.bump(step.fid, step.i, 1);
        gain(5);
      }
      if (step.t === 'cloze') {
        pediStore.bump(step.fid, step.i, 2);
        gain(5);
      }
      if (step.t === 'ini') {
        pediStore.bump(step.fid, step.i, 3);
        gain(5);
      }
    }
    sfx.select();
    const np = pos + 1;
    setPos(np);
    setUi(freshUi());
    window.scrollTo({ top: 0 });
    if (np >= steps.length) {
      setTimeout(() => {
        sfx.complete();
        if (stats.current.passed.length) confetti();
      }, 150);
      if (isJury && session.fid) {
        const note = Math.round((stats.current.pctSum / Math.max(1, stats.current.recites)) * 20);
        pediStore.recordJury(session.fid, note);
      }
    }
  };

  const validateRecite = () => {
    if (!step || !info) return;
    const total = info.sentences.length || 1;
    const pct = ui.checked.size / total;
    const r = pediStore.recite(step.fid, step.i, pct, ui.hint);
    const s = stats.current;
    let xp = r.xp;
    if (r.passed) {
      s.combo++;
      if (s.combo >= 3) xp += 5;
      if (!s.passed.some((x) => x.fid === step.fid && x.i === step.i)) s.passed.push({ fid: step.fid, i: step.i, firstTime: !r.wasKnown });
    } else {
      s.combo = 0;
      if (!isJury && (step.retry ?? 0) < 2) {
        setSteps((st) => [
          ...st,
          { t: 'ini', fid: step.fid, i: step.i, retry: (step.retry ?? 0) + 1 },
          { t: 'recite', fid: step.fid, i: step.i, retry: (step.retry ?? 0) + 1 },
        ]);
      }
    }
    s.recites++;
    s.pctSum += pct;
    gain(xp);
    const fp = pediStore.ficheProgress(fiche!);
    const ficheDone = r.passed && fp.known === fp.total && !r.wasKnown;
    if (r.passed) (pct === 1 ? sfx.combo(s.combo) : sfx.correct());
    else if (pct >= 0.5) sfx.partial();
    else sfx.wrong();
    if (ficheDone) confetti();
    setUi((u) => ({ ...u, phase: 'result', result: { pct, passed: r.passed, xp, ficheDone } }));
  };

  /* ---------------- écran de fin */
  if (!step) {
    const s = stats.current;
    const gp = pediStore.global(FICHES);
    const avg = s.recites ? Math.round((s.pctSum / s.recites) * 100) : null;
    const today = pediStore.todayLog();
    const newly = s.passed.filter((x) => x.firstTime).length;
    const more = !isJury && session.fid && !pediStore.ficheKnown(getFiche(session.fid)!) && (session.kind === 'daily' || session.kind === 'fiche');
    const note = isJury ? Math.round((s.pctSum / Math.max(1, s.recites)) * 20) : null;
    return (
      <div className="ls ls-end">
        <div className="end-hero">
          <div className="end-medal">
            <Trophy size={40} />
          </div>
          <h1>{isJury ? `${note}/20` : 'Séance terminée'}</h1>
          <p>
            {isJury
              ? `Oral blanc en ${Math.floor(sec / 60)} min ${String(sec % 60).padStart(2, '0')}${sec > 900 ? ' (au-delà de 15 min)' : ''}`
              : newly
                ? `${newly} nouvelle${newly > 1 ? 's' : ''} partie${newly > 1 ? 's' : ''} apprise${newly > 1 ? 's' : ''} par cœur.`
                : 'Tes révisions sont faites.'}
          </p>
        </div>
        <div className="end-tiles">
          <div className="end-tile xp">
            <b>+{s.xp}</b>
            <span>XP</span>
          </div>
          <div className="end-tile">
            <b>{avg == null ? '—' : `${avg} %`}</b>
            <span>récité</span>
          </div>
          <div className="end-tile">
            <b>
              {Math.min(today.recites, DAILY_RECITES)}/{DAILY_RECITES}
            </b>
            <span>objectif</span>
          </div>
        </div>
        <div className="end-fiches">
          {[...s.touched].map((fid) => {
            const f = getFiche(fid);
            if (!f) return null;
            const fp = pediStore.ficheProgress(f);
            return (
              <div key={fid} className="end-fiche">
                <div className="end-fiche-head">
                  <span>
                    Fiche {f.n} · {f.title}
                  </span>
                  <b>
                    {fp.known}/{fp.total}
                  </b>
                </div>
                <PBar fiche={f} big />
              </div>
            );
          })}
        </div>
        <div className="end-total">
          ❤️ <b>{gp.known}</b> partie{gp.known > 1 ? 's' : ''} sue{gp.known > 1 ? 's' : ''} sur {gp.parts} · <b>{gp.fichesKnown}</b>/{gp.fiches} fiches entières
        </div>
        <div className="ls-actions end-actions">
          {more && (
            <button type="button" className="cbtn" data-primary onClick={() => onMore?.(session.fid!)}>
              + Encore {newPer} parties
            </button>
          )}
          <button type="button" className={`cbtn ${more ? 'light' : ''}`} onClick={onClose}>
            Terminer
          </button>
        </div>
      </div>
    );
  }

  if (!fiche || !info) return null;
  const color = pc(step.i);
  const pct = Math.round((pos / steps.length) * 100);
  const s = stats.current;
  const idx = STEPS.findIndex((x) => x.id === step.t);

  /* ---------------- corps selon l'étape */
  let hint: React.ReactNode = null;
  let body: React.ReactNode = null;
  let actions: React.ReactNode = null;

  if (step.t === 'plan') {
    hint = (
      <>
        <Mic size={15} className="inline -mt-0.5 mr-1" /> Le jury attend <b>les 8 parties dans l'ordre</b>. Annonce ton plan à voix haute.
      </>
    );
    body = ui.planShown ? (
      <div className="ls-plan">
        {fiche.parts.map((p, i) => (
          <div key={i} className="fp-part" style={{ ['--pc' as string]: pc(i) }}>
            <span className="fp-num">{i + 1}</span>
            <span className="fp-ptxt">
              <strong>{p.title}</strong>
              <small>{p.q}</small>
            </span>
          </div>
        ))}
      </div>
    ) : (
      <div className="ls-recite">
        <div className="ls-mic">
          <Mic size={34} />
        </div>
        <p className="ls-big">Annonce le plan</p>
        <p className="ls-muted">5 min de préparation, 15 min en tout. Le chrono tourne.</p>
      </div>
    );
    actions = ui.planShown ? (
      <button type="button" className="cbtn" data-primary onClick={next}>
        Commencer l'exposé <ArrowRight size={17} />
      </button>
    ) : (
      <button type="button" className="cbtn" data-primary onClick={() => (sfx.flip(), setUi((u) => ({ ...u, planShown: true })))}>
        Vérifier mon plan
      </button>
    );
  } else if (step.t === 'read') {
    hint = (
      <>
        <Volume2 size={15} className="inline -mt-0.5 mr-1" /> Lis-la <b>à voix haute</b>, deux fois. Dire les mots aide à les retenir.
      </>
    );
    body = (
      <>
        <div className="ls-text">
          <Marked segs={markSegments(info.text, info.terms)} />
        </div>
        {info.memoChips.length > 0 && (
          <>
            <div className="ls-sub">
              <KeyRound size={14} /> À retenir
            </div>
            <div className="ls-chips">
              {info.memoChips.map((c) => (
                <span key={c} className="ls-chip">
                  {c}
                </span>
              ))}
            </div>
          </>
        )}
        {info.illus.length > 0 && (
          <div className="ls-illus">
            {info.illus.map((src) => (
              <img key={src} src={src} alt="" loading="lazy" onClick={() => setZoom(src)} />
            ))}
          </div>
        )}
      </>
    );
    actions = (
      <>
        {TTS.supported() && (
          <button
            type="button"
            className="cbtn light"
            onClick={() => {
              if (tts) {
                TTS.stop();
                setTts(false);
              } else {
                setTts(true);
                TTS.speak(info.text, () => setTts(false));
              }
            }}
          >
            {tts ? (
              <>
                <Square size={16} /> Stop
              </>
            ) : (
              <>
                <Volume2 size={17} /> Écouter
              </>
            )}
          </button>
        )}
        <button type="button" className="cbtn" data-primary onClick={next}>
          J'ai lu <ArrowRight size={17} />
        </button>
      </>
    );
  } else if (step.t === 'cloze') {
    const order = info.blankOrder;
    const blanks = new Set(order);
    const left = order.filter((k) => !ui.revealed.has(k));
    hint = (
      <>
        <Pencil size={15} className="inline -mt-0.5 mr-1" /> Dis le mot caché <b>avant</b> de toucher le trou.
      </>
    );
    body = (
      <>
        <div className="ls-text">
          {info.units.map((u, k) => {
            if (!blanks.has(k)) return u.k === 'key' ? <span key={k} className="kwsoft">{u.text}</span> : <React.Fragment key={k}>{u.text}</React.Fragment>;
            if (ui.revealed.has(k))
              return (
                <span key={k} className="blank open">
                  {u.text}
                </span>
              );
            return (
              <button
                key={k}
                type="button"
                className="blank"
                style={{ ['--len' as string]: Math.min(14, Math.max(3, u.text.length)) }}
                aria-label="Mot caché"
                onClick={() => {
                  sfx.tap();
                  setUi((x) => ({ ...x, revealed: new Set(x.revealed).add(k) }));
                }}
              />
            );
          })}
        </div>
        <div className="ls-count">
          {order.length - left.length} / {order.length} trous
        </div>
      </>
    );
    actions = left.length ? (
      <>
        <button type="button" className="cbtn light" onClick={() => setUi((x) => ({ ...x, revealed: new Set(order) }))}>
          Tout voir
        </button>
        <button
          type="button"
          className="cbtn"
          data-primary
          onClick={() => {
            sfx.tap();
            setUi((x) => ({ ...x, revealed: new Set(x.revealed).add(left[0]) }));
          }}
        >
          Trou suivant
        </button>
      </>
    ) : (
      <button type="button" className="cbtn" data-primary onClick={next}>
        Continuer <ArrowRight size={17} />
      </button>
    );
  } else if (step.t === 'ini') {
    hint = (
      <>
        <Type size={15} className="inline -mt-0.5 mr-1" /> Récite le texte <b>avec seulement les initiales</b>. Touche une lettre si tu bloques.
      </>
    );
    body = (
      <div className={`ls-text ls-ini ${ui.all ? 'all' : ''}`}>
        {info.units.map((u, k) => {
          if (u.k === 's') return <React.Fragment key={k}>{u.text.replace(/\s+/g, ' ')}</React.Fragment>;
          const open = ui.all || ui.peek.has(k);
          const peek = () => setUi((x) => ({ ...x, peek: new Set(x.peek).add(k) }));
          if (u.k === 'key') {
            if (open)
              return (
                <span key={k} className="ini-word key">
                  {u.text}
                </span>
              );
            const ini = u.text
              .split(/([\s'’-]+)/)
              .map((w) => (/^[\s'’-]+$/.test(w) ? w.replace(/\s+/g, ' ') : w.charAt(0)))
              .join('');
            return (
              <button key={k} type="button" className="ini key" onClick={peek}>
                {ini}
              </button>
            );
          }
          return open ? (
            <span key={k} className="ini-word">
              {u.text}
            </span>
          ) : (
            <button key={k} type="button" className="ini" onClick={peek}>
              {u.text.charAt(0)}
            </button>
          );
        })}
      </div>
    );
    actions = (
      <>
        <button type="button" className="cbtn light" onClick={() => setUi((x) => ({ ...x, all: !x.all }))}>
          {ui.all ? (
            <>
              <EyeOff size={16} /> Cacher
            </>
          ) : (
            <>
              <Eye size={16} /> Voir le texte
            </>
          )}
        </button>
        <button type="button" className="cbtn" data-primary onClick={next}>
          Je l'ai dit <ArrowRight size={17} />
        </button>
      </>
    );
  } else {
    // récitation
    if (ui.phase === 'ask') {
      body = (
        <div className="ls-recite">
          <div className="ls-mic">
            <Mic size={34} />
          </div>
          <p className="ls-big">Récite la partie {step.i + 1}</p>
          <p className="ls-q">« {info.p.q || info.p.title} »</p>
          <p className="ls-muted">À voix haute, sans regarder, comme devant le jury.</p>
          {ui.hint ? (
            <>
              <div className="ls-sub">
                <Lightbulb size={14} /> Indice
              </div>
              <div className="ls-chips">
                {info.memoChips.map((c) => (
                  <span key={c} className="ls-chip">
                    {c}
                  </span>
                ))}
              </div>
            </>
          ) : (
            !isJury &&
            info.memoChips.length > 0 && (
              <button type="button" className="ls-link" onClick={() => setUi((x) => ({ ...x, hint: true }))}>
                <Lightbulb size={15} /> Un indice ? (mots-clés)
              </button>
            )
          )}
        </div>
      );
      actions = (
        <button type="button" className="cbtn" data-primary onClick={() => (sfx.flip(), setUi((x) => ({ ...x, phase: 'check' })))}>
          J'ai récité, je vérifie
        </button>
      );
    } else {
      const total = info.sentences.length || 1;
      const n = ui.checked.size;
      const p = Math.round((n / total) * 100);
      hint =
        ui.phase === 'check' ? (
          <>
            <Check size={15} className="inline -mt-0.5 mr-1" /> Touche chaque idée que tu as <b>vraiment dite</b>.
          </>
        ) : null;
      body = (
        <>
          <div className="ls-checklist">
            {info.sentences.map((sent, k) => (
              <button
                key={k}
                type="button"
                className={`ls-check ${ui.checked.has(k) ? 'on' : ''}`}
                disabled={ui.phase === 'result'}
                onClick={() => {
                  sfx.tap();
                  setUi((x) => {
                    const c = new Set(x.checked);
                    if (c.has(k)) c.delete(k);
                    else c.add(k);
                    return { ...x, checked: c };
                  });
                }}
              >
                <span className="ls-box">
                  <Check size={15} strokeWidth={3} />
                </span>
                <span className="ls-check-txt">
                  <Marked segs={markSegments(sent, info.terms)} />
                </span>
              </button>
            ))}
          </div>
          <div className={`ls-score ${p >= PASS * 100 ? 'ok' : p >= 50 ? 'mid' : 'low'}`}>
            <div className="ls-score-bar">
              <span style={{ width: `${p}%` }} />
              <i style={{ left: `${PASS * 100}%` }} />
            </div>
            <span className="ls-score-txt">
              {n} / {total} · {p} %
            </span>
          </div>
        </>
      );
      actions =
        ui.phase === 'result' ? null : (
          <>
            <button type="button" className="cbtn light" onClick={() => setUi((x) => ({ ...x, checked: new Set(info.sentences.map((_, k) => k)) }))}>
              Tout dit
            </button>
            <button type="button" className="cbtn" data-primary onClick={validateRecite}>
              Valider
            </button>
          </>
        );
    }
  }

  const r = ui.result;
  const tone = r ? (r.passed ? 'good' : r.pct >= 0.5 ? 'mid' : 'bad') : 'good';
  const mmss = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="ls" style={{ ['--pc' as string]: color }}>
      <header className="ls-top">
        <button type="button" className="ls-x" aria-label="Quitter la séance" onClick={onClose}>
          <X size={20} />
        </button>
        <div className="ls-progress">
          <span style={{ width: `${pct}%` }} />
        </div>
        {isJury ? (
          <span className={`ls-timer ${sec > 900 ? 'over' : ''}`}>{mmss}</span>
        ) : (
          <span className={`ls-xp ${s.combo >= 3 ? 'hot' : ''}`}>
            {s.combo >= 3 ? <Flame size={15} className="ic" /> : <Star size={14} fill="currentColor" className="ic" />}
            {s.combo >= 3 ? s.combo : s.xp}
          </span>
        )}
      </header>
      <section key={pos} className="ls-card anim-fade-up">
        {step.t !== 'plan' ? (
          <div className="ls-band">
            <span className="ls-num">{step.i + 1}</span>
            <div className="ls-band-txt">
              <small>
                Fiche {fiche.n} · {fiche.title}
              </small>
              <strong>{info.p.title}</strong>
              <em>{info.p.q}</em>
            </div>
            {step.review && !isJury && (
              <span className="ls-tag">
                <RefreshCw size={12} /> Révision
              </span>
            )}
          </div>
        ) : (
          <div className="ls-band" style={{ ['--pc' as string]: 'var(--primary)' }}>
            <span className="ls-num">{fiche.n}</span>
            <div className="ls-band-txt">
              <small>Oral blanc · sujet tiré au sort</small>
              <strong>{fiche.title}</strong>
            </div>
          </div>
        )}
        {idx >= 0 && !(step.t === 'recite' && step.review) && (
          <div className="ls-ladder" aria-label="Étapes">
            {STEPS.map((st, k) => (
              <span key={st.id} className={`ls-rung ${k < idx ? 'done' : ''} ${k === idx ? 'on' : ''}`}>
                <span className="ls-rung-ic">{k < idx ? <Check size={13} /> : <st.Icon size={13} />}</span>
                <span className="ls-rung-txt">{st.name}</span>
              </span>
            ))}
          </div>
        )}
        {hint && <p className="ls-hint">{hint}</p>}
        <div className="ls-body">{body}</div>
      </section>
      {actions && <div className="ls-actions">{actions}</div>}
      {ui.phase === 'result' && r && (
        <div className={`ls-sheet ${tone} ${sheetIn ? 'in' : ''}`}>
          <div className="ls-sheet-head">
            <span className="ls-sheet-ic">{r.passed ? <Check size={22} color="#fff" strokeWidth={3} /> : <RefreshCw size={22} color="#fff" />}</span>
            <div>
              <strong>
                {r.ficheDone ? 'Fiche entière sue !' : r.passed ? (Math.round(r.pct * 100) === 100 ? 'Parfait !' : 'Partie sue !') : r.pct >= 0.5 ? 'Presque !' : 'On la retravaille'}
              </strong>
              <span>
                {r.ficheDone
                  ? 'Les 8 parties de la fiche sont dans ta tête. Elles reviendront juste avant que tu les oublies.'
                  : r.passed
                    ? s.combo >= 3
                      ? `Série de ${s.combo} parties réussies d'affilée.`
                      : "Elle reviendra juste avant que tu l'oublies."
                    : isJury
                      ? 'Note-la : tu la retravailleras en séance par cœur.'
                      : "Elle revient tout à l'heure dans la séance, avec les initiales."}
              </span>
            </div>
            <span className="ls-sheet-xp">
              <Star size={14} fill="currentColor" className="ic" /> +{r.xp}
            </span>
          </div>
          <button type="button" className={`cbtn ${tone === 'good' ? 'good' : tone === 'mid' ? 'warn' : 'bad'}`} data-primary onClick={next}>
            Continuer
          </button>
        </div>
      )}
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

export { KNOWN };
