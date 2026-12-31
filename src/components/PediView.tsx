// Section Pédi — interface reprise de RemPodo (accueil, collection, liste, page fiche,
// séance « Par cœur ») + anat palpatoire et oral blanc.
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Dices,
  ExternalLink,
  Eye,
  GraduationCap,
  Hand,
  Heart,
  KeyRound,
  Layers,
  Mic,
  Play,
  Sparkles,
  Stethoscope,
  Volume2,
  X,
  Zap,
  Bone,
} from 'lucide-react';
import anatData from '../data/pedi/anat.json';
import { PEDI_LINKS } from '../data/pedi/links';
import { ANAT_DAILY, KNOWN, NEW_PER_SESSION, isWeekend, pediStore, usePedi } from '../utils/pediStore';
import { FICHES, Fiche, coverOf, getFiche, markSegments, partInfo, pc, TTS, BASE } from '../utils/pediText';
import { confetti, sfx } from '../utils/fx';
import { Learn, Session, dailySession, ficheSession, jurySession, partSession, reciteAllSession } from './pedi/Learn';
import { GoalRing, Marked, Md, PBar, Ring8, Zoom } from './pedi/ui';
import { TESTS_DAILY, TestsList, TestsQuiz, testsStore, useTests } from './pedi/Tests';
import { MuscleLook, MusclesHome, MusclesPlay, muscleByQ, nextMuscles } from './pedi/Muscles';
import { Oral, oralReady } from './pedi/Oral';
import { Os, OsLook } from './pedi/Os';
import { MUSCLES, type Muscle } from '../data/pedi/muscles';
import { OS, osByQ } from '../data/pedi/os';
import { TESTS, type ClinTest } from '../data/pedi/tests';

export type { Fiche };
export type PediEntry = { mode: 'home' | 'oral' | 'fiches' | 'anat' | 'jury' | 'tests' | 'muscles' | 'os'; ficheId?: string; start?: 'recite' | 'anat-quiz' | 'tests-quiz' | 'muscles-play' | 'os-play' };
type OpenSheet = (ueId: string, sheetId: string) => void;

interface AnatItem {
  q: number;
  name: string;
  reg: string;
  kind: string;
  pos: string;
  how: string;
  chk: string;
  ins: string;
  o: string;
  t: string;
  nerf: string;
  act: string;
  plates: { pl: string; num: number }[];
}
interface Plate {
  src: string;
  w: number;
  h: number;
  num: [number, number, number, string][];
  leg: [string, string, string][];
  notes: string[];
}
const ANAT = anatData as unknown as { regions: Record<string, string>; items: AnatItem[]; plates: Record<string, Plate> };
const KIND_LABEL: Record<string, string> = { os: 'Os / repère', muscle: 'Muscle', tendon: 'Tendon' };
const CATS: [string, string][] = [
  ['all', 'Toutes'],
  ['peau', 'Peau'],
  ['ongle', 'Ongles'],
  ['med', 'Médicaments'],
  ['vasc', 'Vasculaire'],
];
const top = () => window.scrollTo({ top: 0 });

/* ------------------------------------------------------------------ liens avec la fac */
const FacLinks: React.FC<{ ficheId: string; onOpenSheet: OpenSheet }> = ({ ficheId, onOpenSheet }) => {
  const links = PEDI_LINKS[ficheId];
  if (!links?.length) return null;
  return (
    <div className="more">
      <div className="sec-head">
        <h2>Aussi à la fac</h2>
        <span className="pill fac">
          <GraduationCap size={13} /> {[...new Set(links.map((l) => l.ueCode))].join(' + ')} · 7 jan.
        </span>
      </div>
      {links.map((l) => (
        <button
          key={l.sheetId}
          type="button"
          className="more-row"
          onClick={() => {
            sfx.select();
            onOpenSheet(l.ueId, l.sheetId);
          }}
        >
          <span className="more-ic c1">
            <GraduationCap size={22} />
          </span>
          <span>
            <strong>{l.label}</strong>
            <small>{l.why}</small>
          </span>
          <ExternalLink size={18} className="ic" />
        </button>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ page d'une fiche */
const FichePage: React.FC<{
  fiche: Fiche;
  onBack: () => void;
  onGo: (f: Fiche) => void;
  onStart: (s: Session) => void;
  onOpenSheet: OpenSheet;
}> = ({ fiche, onBack, onGo, onStart, onOpenSheet }) => {
  usePedi();
  const [zoom, setZoom] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [tab, setTab] = useState<'parts' | 'memo' | 'jury' | 'photos' | 'livret'>('parts');
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const [speaking, setSpeaking] = useState<number | null>(null);
  const fp = pediStore.ficheProgress(fiche);
  const fresh = pediStore.nextNewParts(fiche, NEW_PER_SESSION);
  const nextI = fresh[0];
  const cv = coverOf(fiche);
  const idx = FICHES.findIndex((f) => f.id === fiche.id);
  const jury = pediStore.get().jury[fiche.id];

  useEffect(() => () => TTS.stop(), []);

  const tabs: [typeof tab, string][] = [
    ['parts', 'Les 8 parties'],
    ['memo', 'Mots-clés'],
    ['jury', 'Questions du jury'],
    ...(fiche.photos.length ? ([['photos', 'Photos']] as [typeof tab, string][]) : []),
    ...(fiche.livret ? ([['livret', 'Livret']] as [typeof tab, string][]) : []),
  ];

  return (
    <div className="fiche-page anim-fade-up">
      <div className="fp-nav">
        <button type="button" className="back-link" onClick={onBack}>
          <ArrowLeft size={18} /> Mes fiches
        </button>
        <div className="fp-nav-arrows">
          <button type="button" className="icon-btn" aria-label="Fiche précédente" disabled={idx <= 0} onClick={() => onGo(FICHES[idx - 1])}>
            <ChevronLeft size={20} />
          </button>
          <button type="button" className="icon-btn" aria-label="Fiche suivante" disabled={idx >= FICHES.length - 1} onClick={() => onGo(FICHES[idx + 1])}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="fp-hero">
        {cv && <img className="fp-cover" src={cv} alt="" onClick={() => setZoom(cv)} />}
        <div className="fp-head">
          <div className="fp-pills">
            <span className="pill">Fiche {fiche.n} / 25</span>
            <span className={`pill cat-${fiche.cat}`}>{fiche.catName}</span>
            {jury && <span className="pill">Oral blanc : {jury.best}/20</span>}
          </div>
          <h1>{fiche.title}</h1>
          <p className="fp-sub">
            <Heart size={15} fill={fp.known ? 'var(--primary)' : 'none'} color="var(--primary)" />
            {fp.known === fp.total ? 'Toute la fiche est sue par cœur' : `${fp.known} / ${fp.total} parties sues par cœur`}
          </p>
          <PBar fiche={fiche} big />
          {fiche.sourceNote && <p className="memo-line">⚠️ {fiche.sourceNote}</p>}
        </div>
      </div>

      <div className="fp-cta">
        <button
          type="button"
          className="cbtn"
          onClick={() => {
            sfx.select();
            onStart(ficheSession(fiche, NEW_PER_SESSION));
          }}
        >
          {fresh.length ? (
            <>
              <Play size={18} fill="currentColor" /> Apprendre {fresh.length > 1 ? `les parties ${fresh[0] + 1} à ${fresh[fresh.length - 1] + 1}` : `la partie ${fresh[0] + 1}`}
            </>
          ) : (
            <>
              <Mic size={18} /> Réciter toute la fiche
            </>
          )}
        </button>
        <div className="fp-cta-row">
          <button type="button" className="cbtn light" onClick={() => onStart(reciteAllSession(fiche))}>
            <Layers size={16} /> Toute
          </button>
          <button type="button" className="cbtn light" onClick={() => onStart(jurySession(fiche))}>
            <Mic size={16} /> Oral
          </button>
          <button type="button" className="cbtn light" onClick={() => setTab('memo')}>
            <KeyRound size={16} /> Mots-clés
          </button>
        </div>
      </div>

      <FacLinks ficheId={fiche.id} onOpenSheet={onOpenSheet} />

      <div className="chip-tabs" style={{ marginTop: 18 }}>
        {tabs.map(([k, l]) => (
          <button key={k} type="button" className={`chip-tab ${tab === k ? 'on' : ''}`} onClick={() => (sfx.tap(), setTab(k))}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'parts' && (
        <>
          <div className="fp-parts">
            {fiche.parts.map((p, i) => {
              const lv = pediStore.level(fiche.id, i);
              const isOpen = open === i;
              const info = isOpen ? partInfo(fiche, i) : null;
              return (
                <div key={i} style={{ ['--pc' as string]: pc(i) }}>
                  <button
                    type="button"
                    className={`fp-part ${lv >= KNOWN ? 'known' : ''} ${i === nextI ? 'next' : ''}`}
                    onClick={() => {
                      sfx.tap();
                      TTS.stop();
                      setSpeaking(null);
                      setOpen(isOpen ? null : i);
                    }}
                  >
                    <span className="fp-num">{lv >= KNOWN ? <Check size={18} strokeWidth={3} /> : i + 1}</span>
                    <span className="fp-ptxt">
                      <strong>{p.title}</strong>
                      <small>{p.q}</small>
                    </span>
                    <span className="fp-lv" aria-label={`Étape ${lv} sur 4`}>
                      {[1, 2, 3, 4].map((k) => (
                        <i key={k} className={lv >= k ? 'on' : ''} />
                      ))}
                    </span>
                  </button>
                  {info && (
                    <div className="fp-body anim-fade-up" style={{ paddingTop: 10 }}>
                      <div className="oral-say">
                        <div className="oral-k">Ce que je dis à l'oral</div>
                        <Marked segs={markSegments(info.text, info.terms)} />
                      </div>
                      {info.memoChips.length > 0 && (
                        <div className="ls-chips">
                          {info.memoChips.map((c) => (
                            <span key={c} className="ls-chip">
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                      {info.illus.length > 0 && (
                        <div className="ls-illus">
                          {info.illus.map((src) => (
                            <img key={src} src={src} alt="" loading="lazy" onClick={() => setZoom(src)} />
                          ))}
                        </div>
                      )}
                      <div className="cur-actions">
                        <button type="button" className="cbtn" onClick={() => onStart(partSession(fiche, i))}>
                          {lv >= KNOWN ? (
                            <>
                              <Mic size={17} /> Réciter
                            </>
                          ) : (
                            <>
                              <Play size={17} fill="currentColor" /> Apprendre
                            </>
                          )}
                        </button>
                        {TTS.supported() && (
                          <button
                            type="button"
                            className="cbtn light"
                            onClick={() => {
                              if (speaking === i) {
                                TTS.stop();
                                setSpeaking(null);
                              } else {
                                setSpeaking(i);
                                TTS.speak(info.text, () => setSpeaking(null));
                              }
                            }}
                          >
                            <Volume2 size={17} /> {speaking === i ? 'Stop' : 'Écouter'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="fp-legend">
            Chaque partie monte 4 marches : <b>Découvre</b>, <b>Complète</b>, <b>Initiales</b>, <b>Récite</b>. Une partie sue revient en révision juste avant
            que tu l'oublies.
          </p>
        </>
      )}

      {tab === 'memo' && (
        <div className="fp-parts">
          {fiche.memo.map((m, i) => (
            <div key={i} className="fp-part" style={{ ['--pc' as string]: pc(i), cursor: 'default' }}>
              <span className="fp-num">{i + 1}</span>
              <span className="fp-ptxt">
                <strong>{m.q}</strong>
                <small style={{ color: 'var(--ink)' }}>{m.k}</small>
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'jury' && (
        <div className="fp-parts">
          {fiche.quiz.map((q, i) => (
            <button
              key={i}
              type="button"
              className="fp-part"
              style={{ ['--pc' as string]: 'var(--primary)', alignItems: 'flex-start' }}
              onClick={() => {
                sfx.flip();
                setShown((s) => ({ ...s, [i]: !s[i] }));
              }}
            >
              <span className="fp-num">?</span>
              <span className="fp-ptxt">
                <strong>{q.q}</strong>
                {shown[i] ? (
                  <small className="anim-fade-up" style={{ color: 'var(--good)', fontWeight: 800 }}>
                    {q.a}
                  </small>
                ) : (
                  <small>Réponds à voix haute, puis touche pour voir</small>
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      {tab === 'photos' && (
        <div className="grid grid-cols-2 gap-2.5">
          {fiche.photos.map((ph) => (
            <button key={ph.src} type="button" className="card text-left p-2 cursor-zoom-in" onClick={() => setZoom(BASE + ph.src)}>
              <img src={BASE + ph.src} alt={ph.cap} loading="lazy" className="w-full aspect-square object-cover rounded-xl bg-white" />
              <div className="memo-line mt-1.5 leading-tight">{ph.cap}</div>
            </button>
          ))}
        </div>
      )}

      {tab === 'livret' && (
        <div
          className="card p-4 text-[15px] leading-relaxed space-y-2 [&_h4]:font-black [&_h4]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-extrabold"
          dangerouslySetInnerHTML={{ __html: fiche.livret }}
        />
      )}
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

/* ------------------------------------------------------------------ anat palpatoire */
const PlateView: React.FC<{ plateId: string; num: number; onZoom: (s: string) => void }> = ({ plateId, num, onZoom }) => {
  const pl = ANAT.plates[plateId];
  if (!pl) return null;
  const mark = pl.num.find((m) => m[0] === num);
  const leg = pl.leg[num - 1];
  return (
    <div className="space-y-1">
      <div className="relative rounded-2xl overflow-hidden bg-[#fdf8ef]" style={{ border: '2px solid var(--border)' }}>
        <button type="button" onClick={() => onZoom(BASE + pl.src)} className="block w-full cursor-zoom-in">
          <img src={BASE + pl.src} alt="" loading="lazy" className="w-full" />
        </button>
        {mark && (
          <span
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black text-white anim-glow"
            style={{
              left: `${(mark[1] / pl.w) * 100}%`,
              top: `${(mark[2] / pl.h) * 100}%`,
              border: '3px solid var(--primary)',
              background: 'color-mix(in srgb, var(--primary) 30%, transparent)',
              textShadow: '0 0 3px #000',
            }}
          >
            {num}
          </span>
        )}
      </div>
      {leg && (
        <div className="memo-line">
          n° {num} : <b style={{ color: 'var(--ink)' }}>{leg[0]}</b>
          {leg[1] ? ` — ${leg[1]}` : ''}
        </div>
      )}
    </div>
  );
};

const AnatDetail: React.FC<{ it: AnatItem; onZoom: (s: string) => void }> = ({ it, onZoom }) => {
  const sec = (k: string, color: string, body: React.ReactNode) => (
    <div className="oral-say" style={{ ['--pc' as string]: color, fontSize: 15 }}>
      <div className="oral-k">{k}</div>
      {body}
    </div>
  );
  const muscle = muscleByQ(it.q);
  const os = osByQ(it.q);
  return (
    <div className="flex flex-col gap-2.5">
      {it.pos && sec('Position', 'var(--p1)', it.pos)}
      {it.how && sec('Comment le trouver', 'var(--p5)', <Md text={it.how} />)}
      {it.chk && sec('Vérifier / interpréter', 'var(--p3)', <Md text={it.chk} />)}
      {muscle && <MuscleLook m={muscle} texts={false} />}
      {os && <OsLook o={os} texts={false} />}
      {it.o &&
        sec(
          'Origine · terminaison · innervation · action',
          'var(--p2)',
          <div className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1.5">
            <b>Origine</b>
            <Md text={it.o} />
            <b>Terminaison</b>
            <Md text={it.t} />
            <b>Innervation</b>
            <Md text={it.nerf} />
            <b>Action</b>
            <Md text={it.act} />
          </div>
        )}
      {it.ins && sec("Ce qui s'y insère", 'var(--p4)', <Md text={it.ins} />)}
      {it.plates.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-3">
          {it.plates.slice(0, 2).map((p) => (
            <PlateView key={p.pl + p.num} plateId={p.pl} num={p.num} onZoom={onZoom} />
          ))}
        </div>
      )}
    </div>
  );
};

const AnatQuiz: React.FC<{ items: AnatItem[]; title: string; onExit: () => void }> = ({ items, title, onExit }) => {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [ok, setOk] = useState(0);
  const [sheet, setSheet] = useState<boolean | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const done = i >= items.length;
  const it = items[i];

  useEffect(() => {
    document.body.classList.add('immersive');
    top();
    return () => document.body.classList.remove('immersive');
  }, []);
  useEffect(() => {
    if (done) {
      sfx.complete();
      if (ok >= items.length * 0.8) confetti();
    }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (good: boolean) => {
    pediStore.recordAnat(it.q, good);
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

  if (done) {
    const known = ANAT.items.filter((a) => pediStore.get().anat[String(a.q)]?.known).length;
    return (
      <div className="ls ls-end">
        <div className="end-hero">
          <div className="end-medal">
            <Hand size={40} />
          </div>
          <h1>
            {ok}/{items.length} repères
          </h1>
          <p>{title}</p>
        </div>
        <div className="end-tiles">
          <div className="end-tile xp">
            <b>{ok}</b>
            <span>sus</span>
          </div>
          <div className="end-tile">
            <b>{items.length - ok}</b>
            <span>à revoir</span>
          </div>
          <div className="end-tile">
            <b>
              {known}/{ANAT.items.length}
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
  }

  return (
    <div className="ls" style={{ ['--pc' as string]: 'var(--p5)' }}>
      <header className="ls-top">
        <button type="button" className="ls-x" aria-label="Quitter" onClick={onExit}>
          <X size={20} />
        </button>
        <div className="ls-progress">
          <span style={{ width: `${(i / items.length) * 100}%` }} />
        </div>
        <span className="ls-timer">
          {i + 1}/{items.length}
        </span>
      </header>
      <section key={it.q} className="ls-card anim-fade-up">
        <div className="ls-band">
          <span className="ls-num">{it.q}</span>
          <div className="ls-band-txt">
            <small>
              {KIND_LABEL[it.kind] ?? it.kind} · {ANAT.regions[it.reg]}
            </small>
            <strong>{it.name}</strong>
          </div>
        </div>
        {!shown ? (
          <div className="ls-body">
            <div className="ls-recite">
              <div className="ls-mic">
                <Hand size={34} />
              </div>
              <p className="ls-big">Palpe-le et explique</p>
              <p className="ls-muted">
                {it.o
                  ? 'Origine, terminaison, innervation, action, puis comment tu le palpes.'
                  : 'Position du sujet, comment tu le trouves, comment tu vérifies.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="ls-body">
            <AnatDetail it={it} onZoom={setZoom} />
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
              <strong>{sheet ? 'Repère su !' : 'On le revoit'}</strong>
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

const AnatList: React.FC<{ onQuiz: (items: AnatItem[], title: string) => void; onBack: () => void }> = ({ onQuiz, onBack }) => {
  const st = usePedi();
  const [reg, setReg] = useState<string>('all');
  const [kind, setKind] = useState<string>('all');
  const [openQ, setOpenQ] = useState<number | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const items = ANAT.items.filter((a) => (reg === 'all' || a.reg === reg) && (kind === 'all' || a.kind === kind));
  const known = ANAT.items.filter((a) => st.anat[String(a.q)]?.known).length;
  const today = pediStore.todayLog();

  return (
    <div className="home anim-fade-up">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={18} /> Pédi
      </button>
      <div className="hello">
        <p className="kicker">UEM 1-3 · écrit du 5 janvier</p>
        <h1>
          Anat <span>palpatoire</span>
        </h1>
      </div>
      <div className="today-card">
        <div className="today-top">
          <GoalRing value={Math.min(today.anat, ANAT_DAILY)} max={ANAT_DAILY} />
          <div className="today-txt">
            <span className="today-k">Aujourd'hui</span>
            <strong>{ANAT_DAILY} repères à palper</strong>
            <span>
              {known}/{ANAT.items.length} repères sus
            </span>
          </div>
        </div>
        <button type="button" className="cbtn white" onClick={() => onQuiz(pediStore.nextAnat(items, ANAT_DAILY), `${ANAT_DAILY} repères du jour`)}>
          <Hand size={18} /> Je m'interroge
        </button>
      </div>
      <div>
        <div className="chip-tabs" style={{ marginBottom: 8 }}>
          {[['all', 'Tout'], ...Object.entries(ANAT.regions)].map(([k, v]) => (
            <button key={k} type="button" className={`chip-tab ${reg === k ? 'on' : ''}`} onClick={() => setReg(k)}>
              {v}
            </button>
          ))}
        </div>
        <div className="chip-tabs">
          {[
            ['all', 'Tous'],
            ['os', 'Os'],
            ['muscle', 'Muscles'],
            ['tendon', 'Tendons'],
          ].map(([k, v]) => (
            <button key={k} type="button" className={`chip-tab ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="fiche-list">
        {items.map((it) => {
          const ap = st.anat[String(it.q)];
          const isOpen = openQ === it.q;
          const color = ap?.known ? 'var(--good)' : ap ? 'var(--warn)' : 'var(--muted)';
          return (
            <div key={it.q}>
              <button type="button" className="fiche-row" onClick={() => (sfx.tap(), setOpenQ(isOpen ? null : it.q))}>
                <span className="fr-thumb" style={{ display: 'grid', placeItems: 'center', background: ap?.known ? 'var(--good)' : 'var(--surface-2)' }}>
                  <span style={{ fontWeight: 900, fontSize: 18, color: ap?.known ? '#fff' : color }}>{ap?.known ? <Check size={24} strokeWidth={3} /> : it.q}</span>
                </span>
                <span className="fr-main">
                  <strong>{it.name}</strong>
                  <small>
                    {KIND_LABEL[it.kind] ?? it.kind} · {ANAT.regions[it.reg]}
                    {ap && !ap.known ? ` · ${ap.ok} su / ${ap.ko} raté` : ''}
                  </small>
                </span>
                <ChevronDown size={20} className="ic" style={{ transform: isOpen ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
              </button>
              {isOpen && (
                <div className="anim-fade-up" style={{ padding: '10px 2px 6px' }}>
                  <AnatDetail it={it} onZoom={setZoom} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Zoom src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
};

/* ------------------------------------------------------------------ vue principale */
type View = { v: 'home' } | { v: 'oral' } | { v: 'fiches' } | { v: 'fiche'; id: string } | { v: 'anat' } | { v: 'jury' } | { v: 'tests' } | { v: 'muscles' } | { v: 'os' };

export const PediView: React.FC<{ entry?: PediEntry; onOpenUEM13: () => void; onOpenSheet: OpenSheet }> = ({ entry, onOpenUEM13, onOpenSheet }) => {
  const st = usePedi();
  const [view, setView] = useState<View>(() =>
    entry?.ficheId ? { v: 'fiche', id: entry.ficheId } : entry?.mode && entry.mode !== 'home' ? ({ v: entry.mode } as View) : { v: 'home' }
  );
  const [session, setSession] = useState<Session | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [anatQuiz, setAnatQuiz] = useState<{ items: AnatItem[]; title: string } | null>(null);
  const [testsQuiz, setTestsQuiz] = useState<{ items: ClinTest[]; title: string } | null>(null);
  const [play, setPlay] = useState<{ ms: Muscle[]; title: string; pool: Muscle[] } | null>(null);
  const tst = useTests();
  const [cat, setCat] = useState('all');
  const [drawn, setDrawn] = useState<Fiche | null>(null);

  useEffect(() => {
    if (entry?.start === 'recite') start(dailySession(NEW_PER_SESSION));
    else if (entry?.start === 'tests-quiz') setTestsQuiz({ items: testsStore.next(TESTS, TESTS_DAILY), title: `${TESTS_DAILY} tests du jour` });
    else if (entry?.start === 'muscles-play') setPlay({ ms: nextMuscles(MUSCLES), title: 'Muscles du jour', pool: MUSCLES });
    else if (entry?.start === 'anat-quiz') setAnatQuiz({ items: pediStore.nextAnat(ANAT.items, ANAT_DAILY), title: `${ANAT_DAILY} repères du jour` });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (s: Session) => {
    sfx.select();
    setSession(s);
    setSessionKey((k) => k + 1);
  };
  const go = (v: View) => {
    sfx.select();
    setView(v);
    top();
  };

  const today = pediStore.todayLog();
  const weekend = isWeekend();
  const gp = useMemo(() => pediStore.global(FICHES), [st]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = useMemo(() => pediStore.currentFiche(FICHES), [st]); // eslint-disable-line react-hooks/exhaustive-deps
  const due = useMemo(() => pediStore.dueParts(FICHES).length, [st]); // eslint-disable-line react-hooks/exhaustive-deps
  const anatKnown = ANAT.items.filter((a) => st.anat[String(a.q)]?.known).length;

  if (session)
    return (
      <div className="max-w-2xl mx-auto">
      <Learn
        key={sessionKey}
        session={session}
        newPer={NEW_PER_SESSION}
        onClose={() => {
          setSession(null);
          top();
        }}
        onMore={(fid) => {
          const f = getFiche(fid);
          if (f) start(ficheSession(f, NEW_PER_SESSION));
        }}
      />
      </div>
    );
  if (anatQuiz)
    return (
      <div className="max-w-2xl mx-auto">
      <AnatQuiz
        items={anatQuiz.items}
        title={anatQuiz.title}
        onExit={() => {
          setAnatQuiz(null);
          top();
        }}
      />
      </div>
    );

  if (view.v === 'fiche') {
    const f = getFiche(view.id);
    if (f)
      return (
        <div className="max-w-2xl mx-auto pb-10">
          <FichePage
            key={f.id}
            fiche={f}
            onBack={() => go({ v: 'fiches' })}
            onGo={(g) => go({ v: 'fiche', id: g.id })}
            onStart={start}
            onOpenSheet={onOpenSheet}
          />
        </div>
      );
  }

  if (testsQuiz)
    return (
      <div className="max-w-2xl mx-auto">
        <TestsQuiz
          key={testsQuiz.title + testsQuiz.items.map((t) => t.id).join()}
          items={testsQuiz.items}
          title={testsQuiz.title}
          onExit={() => {
            setTestsQuiz(null);
            top();
          }}
        />
      </div>
    );

  if (play)
    return (
      <div className="max-w-2xl mx-auto">
        <MusclesPlay
          key={play.ms.map((m) => m.q).join()}
          ms={play.ms}
          title={play.title}
          onExit={() => {
            setPlay(null);
            top();
          }}
          onMore={() => {
            sfx.select();
            const rest = play.pool.filter((m) => !play.ms.includes(m));
            setPlay({ ...play, ms: nextMuscles(rest.length ? rest : MUSCLES.filter((m) => !play.ms.includes(m))) });
          }}
        />
      </div>
    );

  if (view.v === 'oral')
    return (
      <div className="max-w-2xl mx-auto pb-10">
        <Oral onBack={() => go({ v: 'home' })} />
      </div>
    );

  if (view.v === 'os')
    return (
      <div className="max-w-2xl mx-auto pb-10">
        <Os onBack={() => go({ v: 'home' })} start={entry?.start === 'os-play'} />
      </div>
    );

  if (view.v === 'muscles')
    return (
      <div className="max-w-2xl mx-auto pb-10">
        <MusclesHome onBack={() => go({ v: 'home' })} onPlay={(ms, title, pool) => (sfx.select(), setPlay({ ms, title, pool }))} />
      </div>
    );

  if (view.v === 'tests')
    return (
      <div className="max-w-2xl mx-auto pb-10">
        <TestsList onBack={() => go({ v: 'home' })} onQuiz={(items, title) => (sfx.select(), setTestsQuiz({ items, title }))} />
      </div>
    );

  if (view.v === 'anat')
    return (
      <div className="max-w-2xl mx-auto pb-10">
        <AnatList onBack={() => go({ v: 'home' })} onQuiz={(items, title) => (sfx.select(), setAnatQuiz({ items, title }))} />
      </div>
    );

  if (view.v === 'fiches') {
    const list = FICHES.filter((f) => cat === 'all' || f.cat === cat);
    return (
      <div className="max-w-2xl mx-auto pb-10 anim-fade-up">
        <button type="button" className="back-link" onClick={() => go({ v: 'home' })}>
          <ArrowLeft size={18} /> Pédi
        </button>
        <h1 className="page-title">Mes 25 fiches</h1>
        <div className="chip-tabs">
          {CATS.map(([k, l]) => (
            <button key={k} type="button" className={`chip-tab ${cat === k ? 'on' : ''}`} onClick={() => (sfx.tap(), setCat(k))}>
              {l}
            </button>
          ))}
        </div>
        <div className="fiche-list">
          {list.map((f) => {
            const fp = pediStore.ficheProgress(f);
            const cv = coverOf(f);
            const links = PEDI_LINKS[f.id];
            return (
              <button key={f.id} type="button" className="fiche-row" onClick={() => go({ v: 'fiche', id: f.id })}>
                <span className="fr-thumb">
                  {cv && <img src={cv} alt="" loading="lazy" />}
                  <b>{f.n}</b>
                </span>
                <span className="fr-main">
                  <strong>{f.title}</strong>
                  <PBar fiche={f} />
                  <small>
                    {fp.known === fp.total ? (
                      <>
                        <Check size={13} strokeWidth={3} color="var(--good)" /> Sue par cœur
                      </>
                    ) : (
                      `${fp.known}/${fp.total} parties`
                    )}
                    {links && <span className="pill fac">+ {[...new Set(links.map((l) => l.ueCode))].join(' + ')}</span>}
                  </small>
                </span>
                <ChevronRight size={20} className="ic" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (view.v === 'jury')
    return (
      <div className="max-w-2xl mx-auto pb-10 home anim-fade-up">
        <button type="button" className="back-link" onClick={() => go({ v: 'home' })}>
          <ArrowLeft size={18} /> Pédi
        </button>
        <div className="hello">
          <p className="kicker">Comme le jour J</p>
          <h1>
            Oral <span>blanc</span>
          </h1>
        </div>
        <div className="today-card">
          <div className="today-top">
            <div className="today-ring" style={{ display: 'grid', placeItems: 'center' }}>
              <Dices size={44} />
            </div>
            <div className="today-txt">
              <span className="today-k">{drawn ? `Sujet n° ${drawn.n}` : 'Tirage au sort'}</span>
              <strong>{drawn ? drawn.title : 'Un sujet parmi les 25'}</strong>
              <span>Annonce le plan puis récite les 8 parties. 15 min en tout.</span>
            </div>
          </div>
          {drawn ? (
            <div className="grid grid-cols-[1fr,1.4fr] gap-2.5 relative z-[1]">
              <button
                type="button"
                className="cbtn white"
                style={{ fontSize: 16 }}
                onClick={() => {
                  sfx.tick();
                  const pool = FICHES.flatMap((f) => Array(1 + f.parts.length - pediStore.ficheProgress(f).known).fill(f));
                  setDrawn(pool[Math.floor(Math.random() * pool.length)]);
                }}
              >
                <Dices size={17} /> Retirer
              </button>
              <button type="button" className="cbtn white" style={{ fontSize: 16 }} onClick={() => start(jurySession(drawn))}>
                <Mic size={17} /> Passer l'oral
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="cbtn white"
              onClick={() => {
                sfx.tick();
                const pool = FICHES.flatMap((f) => Array(1 + f.parts.length - pediStore.ficheProgress(f).known).fill(f));
                setDrawn(pool[Math.floor(Math.random() * pool.length)]);
              }}
            >
              <Dices size={18} /> Tirer un sujet
            </button>
          )}
        </div>
        <div className="more">
          <h2>Anat palpatoire</h2>
          <button
            type="button"
            className="more-row"
            onClick={() => {
              sfx.select();
              setAnatQuiz({ items: [...ANAT.items].sort(() => Math.random() - 0.5).slice(0, 5), title: "5 repères tirés au sort, comme à l'épreuve" });
            }}
          >
            <span className="more-ic c4">
              <Hand size={22} />
            </span>
            <span>
              <strong>Tirer 5 repères</strong>
              <small>Au hasard parmi les 59</small>
            </span>
            <ChevronRight size={20} className="ic" />
          </button>
          <button
            type="button"
            className="more-row"
            onClick={() => (sfx.select(), setTestsQuiz({ items: [...TESTS].sort(() => Math.random() - 0.5).slice(0, 3), title: "3 tests cliniques tirés au sort" }))}
          >
            <span className="more-ic c6">
              <Stethoscope size={22} />
            </span>
            <span>
              <strong>Tirer 3 tests cliniques</strong>
              <small>Au hasard parmi les {TESTS.length} (hanche, genou, pied, rachis)</small>
            </span>
            <ChevronRight size={20} className="ic" />
          </button>
          <h2 style={{ marginTop: 14 }}>Mes notes</h2>
          {FICHES.filter((f) => st.jury[f.id]).length === 0 ? (
            <p className="memo-line" style={{ margin: '0 4px' }}>
              Pas encore d'oral blanc. Ta note s'affichera ici.
            </p>
          ) : (
            FICHES.filter((f) => st.jury[f.id]).map((f) => (
              <button key={f.id} type="button" className="more-row" onClick={() => go({ v: 'fiche', id: f.id })}>
                <span className="more-ic c3" style={{ fontWeight: 900 }}>
                  {f.n}
                </span>
                <span>
                  <strong>{f.title}</strong>
                  <small>Meilleure note</small>
                </span>
                <span className="badge-n">{st.jury[f.id].best}/20</span>
              </button>
            ))
          )}
        </div>
      </div>
    );

  /* ---------------- accueil */
  const curFp = cur ? pediStore.ficheProgress(cur) : null;
  const curCv = cur ? coverOf(cur) : undefined;

  return (
    <div className="max-w-2xl mx-auto pb-10 home stagger">
      <div className="hello">
        <p className="kicker">UEM 2-3 · oral du lundi 4 janvier</p>
        <h1>
          Ton oral <span>de pédi</span>
        </h1>
      </div>

      <div className="today-card">
        <div className="today-top">
          <GoalRing value={oralReady()} max={FICHES.length} />
          <div className="today-txt">
            <span className="today-k">Le plus rapide</span>
            <strong>Les 25 sujets en 8 familles</strong>
            <span>Des dessins animés et 5 mots par sujet</span>
          </div>
        </div>
        <button type="button" className="cbtn white" onClick={() => go({ v: 'oral' })}>
          <Play size={18} fill="currentColor" /> C'est parti
        </button>
      </div>

      {weekend && (
        <div className="today-card">
          <div className="today-top">
            <GoalRing value={Math.min(today.anat, ANAT_DAILY)} max={ANAT_DAILY} />
            <div className="today-txt">
              <span className="today-k">Week-end · UEM 1-3</span>
              <strong>Agathe, Zabra & anat palpa</strong>
              <span>Les cours de Dr Glintzbeck et Dr Zabraniecki + {ANAT_DAILY} repères</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 relative z-[1]">
            <button type="button" className="cbtn white" style={{ fontSize: 16 }} onClick={() => (sfx.select(), onOpenUEM13())}>
              <BookOpen size={17} /> Cours
            </button>
            <button
              type="button"
              className="cbtn white"
              style={{ fontSize: 16 }}
              onClick={() => (sfx.select(), setAnatQuiz({ items: pediStore.nextAnat(ANAT.items, ANAT_DAILY), title: `${ANAT_DAILY} repères du jour` }))}
            >
              <Hand size={17} /> Repères
            </button>
          </div>
        </div>
      )}

      {cur && curFp ? (
        <div className="cur-card">
          <div className="cur-main" onClick={() => go({ v: 'fiche', id: cur.id })}>
            {curCv ? (
              <img className="cur-thumb" src={curCv} alt="" />
            ) : (
              <span className="cur-thumb" style={{ display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 28, color: 'var(--primary)' }}>
                {cur.n}
              </span>
            )}
            <div className="cur-meta">
              <span className="cur-k">
                <BookOpen size={14} /> Fiche en cours · {cur.n}/25
              </span>
              <h2>{cur.title}</h2>
              <PBar fiche={cur} />
              <span className="cur-sub">
                {curFp.known}/{curFp.total} parties sues
              </span>
            </div>
          </div>
          <div className="cur-actions">
            <button type="button" className="cbtn" onClick={() => start(ficheSession(cur, NEW_PER_SESSION))}>
              Continuer
            </button>
            <button type="button" className="cbtn light" onClick={() => go({ v: 'fiche', id: cur.id })}>
              <BookOpen size={17} /> Lire
            </button>
          </div>
        </div>
      ) : (
        <div className="cur-card all-done">
          <div className="cur-meta">
            <span className="cur-k">
              <Sparkles size={14} /> Bravo
            </span>
            <h2>Les 25 fiches sont sues par cœur !</h2>
            <span className="cur-sub">Les révisions reviennent chaque jour dans la séance.</span>
          </div>
        </div>
      )}

      <div className="stat-row">
        <div className="stat-tile">
          <b>
            {gp.known}
            <small>/{gp.parts}</small>
          </b>
          <span>parties sues</span>
        </div>
        <div className="stat-tile">
          <b>
            {gp.fichesKnown}
            <small>/25</small>
          </b>
          <span>fiches entières</span>
        </div>
        <div className="stat-tile">
          <b>
            {anatKnown}
            <small>/{ANAT.items.length}</small>
          </b>
          <span>repères anat</span>
        </div>
      </div>

      <div>
        <div className="sec-head">
          <h2>Ma collection</h2>
          <span className="sec-legend">
            <i className="lg-full" /> sue <i className="lg-half" /> en cours
          </span>
        </div>
        <div className="coll">
          <div className="coll-grid" style={{ paddingTop: 8 }}>
            {FICHES.map((f) => {
              const fp = pediStore.ficheProgress(f);
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`coll-tile ${fp.known === fp.total ? 'done' : ''} ${cur?.id === f.id ? 'cur' : ''}`}
                  title={f.title}
                  onClick={() => go({ v: 'fiche', id: f.id })}
                >
                  <span className="coll-ring">
                    <Ring8 fiche={f} />
                    <b>{fp.known === fp.total ? <Check size={20} strokeWidth={3.5} /> : f.n}</b>
                  </span>
                  <span className="coll-name">{f.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="more">
        <h2>Plus</h2>
        <button type="button" className="more-row" onClick={() => go({ v: 'fiches' })}>
          <span className="more-ic c1">
            <Layers size={22} />
          </span>
          <span>
            <strong>Toutes les fiches</strong>
            <small>Lire, apprendre ou réciter une fiche</small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
        <button type="button" className="more-row" onClick={() => go({ v: 'jury' })}>
          <span className="more-ic c3">
            <Mic size={22} />
          </span>
          <span>
            <strong>Oral blanc</strong>
            <small>Sujet tiré au sort, plan + chrono</small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
        <button type="button" className="more-row" onClick={() => go({ v: 'muscles' })}>
          <span className="more-ic c7">
            <Zap size={22} />
          </span>
          <span>
            <strong>Muscles : l'élastique</strong>
            <small>
              {pediStore.musKnown(MUSCLES)}/{MUSCLES.length} sus · origine, terminaison, action, nerf
            </small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
        <button type="button" className="more-row" onClick={() => go({ v: 'os' })}>
          <span className="more-ic c3">
            <Bone size={22} />
          </span>
          <span>
            <strong>Os : le doigt dessus</strong>
            <small>
              {pediStore.musKnown(OS)}/{OS.length} sus · où, le geste, ce qui s'y accroche
            </small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
        <button type="button" className="more-row" onClick={() => go({ v: 'anat' })}>
          <span className="more-ic c4">
            <Hand size={22} />
          </span>
          <span>
            <strong>Anat palpatoire</strong>
            <small>
              {anatKnown}/{ANAT.items.length} repères · UEM 1-3
            </small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
        <button type="button" className="more-row" onClick={() => go({ v: 'tests' })}>
          <span className="more-ic c6">
            <Stethoscope size={22} />
          </span>
          <span>
            <strong>Tests cliniques</strong>
            <small>
              {TESTS.filter((t) => tst.t[t.id]?.known).length}/{TESTS.length} tests · hanche, genou, pied, rachis
            </small>
          </span>
          <ChevronRight size={20} className="ic" />
        </button>
        {due > 0 && (
          <button
            type="button"
            className="more-row"
            onClick={() =>
              start({
                kind: 'daily',
                title: 'Révisions',
                steps: pediStore.dueParts(FICHES).map((x) => ({ t: 'recite', fid: x.fid, i: x.i, review: true })),
              })
            }
          >
            <span className="more-ic c5">
              <Heart size={22} />
            </span>
            <span>
              <strong>Toutes les révisions</strong>
              <small>Les parties qui reviennent aujourd'hui</small>
            </span>
            <span className="badge-n">{due}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default PediView;
