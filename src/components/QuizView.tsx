import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  Info,
  RotateCcw,
  Shuffle,
  Target,
  Timer,
  X,
} from "lucide-react";
import { MCQQuestion, UEData, UserProgress } from "../types/revision";
import { ueHex, ueShortCode } from "../utils/colors";
import { confetti, sfx } from "../utils/fx";

export type QuizMode = "all" | "annales" | "mistakes" | "exam";

interface QuizViewProps {
  ues: UEData[];
  selectedUEId: string;
  onChangeUE: (ueId: string) => void;
  progress: UserProgress;
  onRecordAnswer: (
    ueId: string,
    questionId: string,
    isCorrect: boolean,
  ) => void;
  initialMode?: QuizMode;
}

interface SessionItem {
  ueId: string;
  ueCode: string;
  question: MCQQuestion;
}

type Kind = "train" | "paper" | "exam";
type Filter = "all" | "annales" | "profs" | "mistakes" | "new";

interface Session {
  kind: Kind;
  title: string;
  items: SessionItem[];
  deferred: boolean; // correction à la fin (conditions d'examen)
  seconds: number | null;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Nombre d'items (A-E) où la réponse cochée diffère du corrigé. */
function discordances(q: MCQQuestion, picked: number[]): number {
  let n = 0;
  q.options.forEach((_, i) => {
    if (picked.includes(i) !== q.correctIndices.includes(i)) n++;
  });
  return n;
}

/** Barème par discordances (type faculté) : 0 → 1 pt, 1 → 0,5, 2 → 0,2, 3+ → 0. */
function points(d: number): number {
  return d === 0 ? 1 : d === 1 ? 0.5 : d === 2 ? 0.2 : 0;
}

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const isUnofficial = (q: MCQQuestion) => /non officiel/i.test(q.source);

export const QuizView: React.FC<QuizViewProps> = ({
  ues,
  selectedUEId,
  onChangeUE,
  progress,
  onRecordAnswer,
  initialMode = "all",
}) => {
  const [scope, setScope] = useState<string>(selectedUEId || "ALL");
  const [kind, setKind] = useState<Kind>(
    initialMode === "exam"
      ? "exam"
      : initialMode === "annales"
        ? "paper"
        : "train",
  );
  const [filter, setFilter] = useState<Filter>(
    initialMode === "mistakes" ? "mistakes" : "all",
  );
  const [paperDeferred, setPaperDeferred] = useState(true);
  const [paperTimed, setPaperTimed] = useState(true);

  const [session, setSession] = useState<Session | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [comboFlash, setComboFlash] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [openReview, setOpenReview] = useState<number | null>(null);

  // Plein écran pendant une série (comme une séance RemPodo)
  useEffect(() => {
    if (session && !finished) document.body.classList.add("immersive");
    else document.body.classList.remove("immersive");
    return () => document.body.classList.remove("immersive");
  }, [session, finished]);

  useEffect(() => {
    if (selectedUEId && !session) setScope(selectedUEId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUEId]);

  // Chrono
  useEffect(() => {
    if (secondsLeft === null || finished || !session) return;
    if (secondsLeft <= 0) {
      finishSession();
      return;
    }
    const t = setTimeout(() => {
      setSecondsLeft((s) => (s !== null ? s - 1 : null));
      if (secondsLeft <= 11) sfx.tick();
    }, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, finished, session]);

  const scopeUEs = useMemo(
    () => (scope === "ALL" ? ues : ues.filter((u) => u.id === scope)),
    [ues, scope],
  );

  const trainPool = useMemo<SessionItem[]>(() => {
    const items: SessionItem[] = [];
    for (const ue of scopeUEs) {
      for (const q of ue.questions) {
        const qp = progress.questions[`${ue.id}:${q.id}`];
        if (filter === "annales" && !q.isAnnale) continue;
        if (
          filter === "profs" &&
          (q.isAnnale || !/QCM|QSM|Moodle|entraînement/i.test(q.source))
        )
          continue;
        if (filter === "mistakes" && (!qp || qp.lastCorrect)) continue;
        if (filter === "new" && qp) continue;
        items.push({ ueId: ue.id, ueCode: ue.code, question: q });
      }
    }
    return items;
  }, [scopeUEs, filter, progress.questions]);

  const papers = useMemo(() => {
    const list: {
      ue: UEData;
      year: string;
      items: SessionItem[];
      best?: number;
    }[] = [];
    for (const ue of scopeUEs) {
      const byYear: Record<string, MCQQuestion[]> = {};
      for (const q of ue.questions) {
        if (q.isAnnale && q.annaleYear) (byYear[q.annaleYear] ||= []).push(q);
      }
      for (const year of Object.keys(byYear).sort().reverse()) {
        const qs = byYear[year].sort(
          (a, b) => (a.annaleNum ?? 0) - (b.annaleNum ?? 0),
        );
        const done = qs.filter((q) => progress.questions[`${ue.id}:${q.id}`]);
        const ok = qs.filter(
          (q) => progress.questions[`${ue.id}:${q.id}`]?.lastCorrect,
        ).length;
        list.push({
          ue,
          year,
          items: qs.map((q) => ({ ueId: ue.id, ueCode: ue.code, question: q })),
          best:
            done.length === qs.length
              ? Math.round((ok / qs.length) * 100)
              : undefined,
        });
      }
    }
    return list;
  }, [scopeUEs, progress.questions]);

  const examPool = useMemo<SessionItem[]>(
    () =>
      scopeUEs.flatMap((ue) =>
        ue.questions.map((q) => ({
          ueId: ue.id,
          ueCode: ue.code,
          question: q,
        })),
      ),
    [scopeUEs],
  );

  const start = (s: Session) => {
    sfx.select();
    setSession(s);
    setIdx(0);
    setAnswers({});
    setChecked({});
    setFinished(false);
    setCombo(0);
    setOpenReview(null);
    setSecondsLeft(s.seconds);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const finishSession = useCallback(() => {
    if (!session) return;
    // En mode différé, on enregistre toutes les réponses à la fin.
    if (session.deferred) {
      session.items.forEach((it, i) => {
        const picked = answers[i];
        if (picked && picked.length)
          onRecordAnswer(
            it.ueId,
            it.question.id,
            discordances(it.question, picked) === 0,
          );
      });
    }
    setFinished(true);
    setSecondsLeft(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [session, answers, onRecordAnswer]);

  // ---------- Résultats ----------
  const results = useMemo(() => {
    if (!session) return null;
    let pts = 0;
    let perfect = 0;
    let answered = 0;
    const per = session.items.map((it, i) => {
      const picked = answers[i] ?? [];
      const d = discordances(it.question, picked);
      const p = picked.length ? points(d) : 0;
      if (picked.length) answered++;
      pts += p;
      if (picked.length && d === 0) perfect++;
      return { d, p, picked };
    });
    const note20 = session.items.length ? (pts / session.items.length) * 20 : 0;
    return { pts, perfect, answered, per, note20 };
  }, [session, answers]);

  useEffect(() => {
    if (finished && results && session) {
      const pct = results.note20 / 20;
      if (pct >= 0.7) {
        sfx.complete();
        confetti({ count: pct >= 0.9 ? 220 : 140 });
      } else sfx.partial();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  // ---------- Écran de configuration ----------
  if (!session) {
    const mistakesInScope = scopeUEs.reduce(
      (acc, u) =>
        acc +
        u.questions.filter(
          (q) => progress.questions[`${u.id}:${q.id}`]?.lastCorrect === false,
        ).length,
      0,
    );
    const newInScope = scopeUEs.reduce(
      (acc, u) =>
        acc +
        u.questions.filter((q) => !progress.questions[`${u.id}:${q.id}`])
          .length,
      0,
    );
    const scopeLabel = scope === "ALL" ? "toutes UE" : scopeUEs[0]?.code;

    return (
      <div className="rp-page">
        <h1 className="page-title">QCM</h1>
        <p className="rp-sub">
          Les vrais sujets de la fac, vérifiés contre les corrigés. Entraîne-toi
          comme le jour J.
        </p>

        <div className="chip-tabs">
          <button
            className={`chip-tab ${scope === "ALL" ? "on" : ""}`}
            onClick={() => {
              sfx.tap();
              setScope("ALL");
            }}
          >
            Toutes
          </button>
          {ues.map((ue) => (
            <button
              key={ue.id}
              className={`chip-tab ${scope === ue.id ? "on" : ""}`}
              onClick={() => {
                sfx.tap();
                setScope(ue.id);
                onChangeUE(ue.id);
              }}
            >
              {ue.code}
              <small>{ue.questions.length}</small>
            </button>
          ))}
        </div>

        <div className="seg">
          {(
            [
              ["train", "Entraînement", Target],
              ["paper", "Annales", FileText],
              ["exam", "Examen blanc", Timer],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              className={kind === k ? "on" : ""}
              onClick={() => {
                sfx.tap();
                setKind(k);
              }}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </div>

        {kind === "train" && (
          <>
            <div className="chip-wrap">
              {(
                [
                  ["all", "Tout", null],
                  ["new", "Jamais faites", newInScope],
                  ["annales", "Annales", null],
                  ["profs", "QCM des profs", null],
                  ["mistakes", "Mes erreurs", mistakesInScope],
                ] as const
              ).map(([f, label, count]) => (
                <button
                  key={f}
                  className={`chip-tab ${filter === f ? "on" : ""}`}
                  onClick={() => {
                    sfx.tap();
                    setFilter(f);
                  }}
                >
                  {label}
                  {count !== null && (
                    <small
                      className={f === "mistakes" && count > 0 ? "bad" : ""}
                    >
                      {count}
                    </small>
                  )}
                </button>
              ))}
            </div>
            <div className="start-card">
              <div className="big">
                {trainPool.length}
                <small>question{trainPool.length > 1 ? "s" : ""}</small>
              </div>
              <p>
                Correction détaillée après chaque question, ordre aléatoire.
              </p>
              <div className="start-row">
                {[10, 20].map((n) => (
                  <button
                    key={n}
                    className="cbtn light"
                    disabled={trainPool.length === 0}
                    onClick={() =>
                      start({
                        kind: "train",
                        title: `Série de ${Math.min(n, trainPool.length)}`,
                        items: shuffle(trainPool).slice(0, n),
                        deferred: false,
                        seconds: null,
                      })
                    }
                  >
                    {Math.min(n, trainPool.length)}
                    <small>questions</small>
                  </button>
                ))}
                <button
                  className="cbtn"
                  disabled={trainPool.length === 0}
                  onClick={() =>
                    start({
                      kind: "train",
                      title: "Toutes les questions",
                      items: shuffle(trainPool),
                      deferred: false,
                      seconds: null,
                    })
                  }
                >
                  Tout
                  <small>{trainPool.length} Q</small>
                </button>
              </div>
            </div>
          </>
        )}

        {kind === "paper" && (
          <>
            <div className="chip-wrap">
              <button
                className={`chip-tab ${paperDeferred ? "on" : ""}`}
                onClick={() => setPaperDeferred((v) => !v)}
              >
                {paperDeferred
                  ? "✓ Correction à la fin"
                  : "Correction à chaque question"}
              </button>
              <button
                className={`chip-tab ${paperTimed ? "on" : ""}`}
                onClick={() => setPaperTimed((v) => !v)}
              >
                {paperTimed ? "✓ Chrono 1 min 30 / Q" : "Sans chrono"}
              </button>
            </div>
            {papers.length === 0 ? (
              <div className="rp-note">
                <Info size={16} />
                <span>
                  Pas d'annale pour cette matière (UEM 1-3 et UEM 2-3 sont des
                  épreuves de l'IFPP) : entraîne-toi avec les QCM de cours et
                  l'oral.
                </span>
              </div>
            ) : (
              <div className="fiche-list">
                {papers.map((p) => (
                  <button
                    key={`${p.ue.id}-${p.year}`}
                    className={`fiche-row ${p.best !== undefined && p.best >= 70 ? "done" : ""}`}
                    style={{ ["--pc" as string]: ueHex(p.ue.color) }}
                    onClick={() =>
                      start({
                        kind: "paper",
                        title: `${p.ue.code} — Annale ${p.year}`,
                        items: p.items,
                        deferred: paperDeferred,
                        seconds: paperTimed
                          ? Math.round(p.items.length * 90)
                          : null,
                      })
                    }
                  >
                    <span className="fr-num">{ueShortCode(p.ue.code)}</span>
                    <span className="fr-main">
                      <strong>Session 1 — {p.year}</strong>
                      <span className="fr-tags">
                        {p.best !== undefined ? (
                          <span
                            className={`pill ${p.best >= 70 ? "good" : "hot"}`}
                          >
                            {p.best}% parfaites
                          </span>
                        ) : (
                          <span className="pill">pas encore fait</span>
                        )}
                        <small>
                          {p.ue.shortTitle} · {p.items.length} Q
                        </small>
                      </span>
                    </span>
                    <ChevronRight size={20} className="ic" />
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {kind === "exam" && (
          <div className="start-card">
            <div className="big">
              Examen blanc<small>{scopeLabel}</small>
            </div>
            <p>
              Questions tirées au hasard, chronométrées, sans correction avant
              la fin. Note sur 20 avec le barème par discordances.
            </p>
            <div
              className="start-row"
              style={{ gridTemplateColumns: "repeat(3, 1fr)" }}
            >
              {[
                [10, 15],
                [20, 30],
                [40, 60],
              ].map(([n, min], i) => (
                <button
                  key={n}
                  className={`cbtn ${i === 1 ? "" : "light"}`}
                  disabled={examPool.length === 0}
                  onClick={() =>
                    start({
                      kind: "exam",
                      title: `Examen blanc ${scopeLabel}`,
                      items: shuffle(examPool).slice(0, n),
                      deferred: true,
                      seconds: min * 60,
                    })
                  }
                >
                  {Math.min(n, examPool.length)} Q<small>{min} min</small>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rp-foot">
          <Info size={14} />
          <span>
            Comme le jour J, l'app n'indique pas combien de propositions sont
            justes. Barème estimé : 0 discordance = 1 pt, 1 = 0,5 pt, 2 = 0,2
            pt, 3 ou plus = 0.
          </span>
        </div>
      </div>
    );
  }

  // ---------- Bilan ----------
  if (finished && results) {
    const pct = results.note20 / 20;
    const tone = pct >= 0.7 ? "good" : pct >= 0.5 ? "mid" : "bad";
    const mistakes = session.items
      .map((it, i) => ({ it, i }))
      .filter(
        ({ i }) => results.per[i].d !== 0 || !results.per[i].picked.length,
      );
    return (
      <div className="rp-page ls-end">
        <div className="end-hero">
          <div className={`end-medal ${tone}`}>
            <Award size={52} />
          </div>
          <span className="kicker-sm">{session.title}</span>
          <div className="end-note">
            {results.note20.toFixed(1).replace(".", ",")}
            <small> / 20</small>
          </div>
          <p>
            {pct >= 0.85
              ? "Énorme ! Tu es prêt·e pour ce sujet."
              : pct >= 0.7
                ? "Très bien ! Encore un petit effort sur les erreurs."
                : pct >= 0.5
                  ? "C'est en bonne voie. Relis les corrections, puis refais tes erreurs."
                  : "Normal au début ! Chaque erreur corrigée aujourd'hui, c'est un point le jour J."}
          </p>
        </div>
        <div className="end-tiles">
          <div className="end-tile">
            <b>{results.perfect}</b>
            <span>parfaites</span>
          </div>
          <div className="end-tile">
            <b>{mistakes.length}</b>
            <span>à revoir</span>
          </div>
          <div className="end-tile">
            <b>{session.items.length - results.answered}</b>
            <span>sans réponse</span>
          </div>
        </div>
        <div className="end-btns">
          {mistakes.length > 0 && (
            <button
              className="cbtn bad"
              onClick={() =>
                start({
                  kind: "train",
                  title: "Refaire mes erreurs",
                  items: shuffle(mistakes.map((m) => m.it)),
                  deferred: false,
                  seconds: null,
                })
              }
            >
              <RotateCcw size={18} /> Refaire mes {mistakes.length} erreur
              {mistakes.length > 1 ? "s" : ""}
            </button>
          )}
          <button
            className="cbtn"
            onClick={() =>
              start({
                ...session,
                items:
                  session.kind === "paper"
                    ? session.items
                    : shuffle(session.items),
              })
            }
          >
            <Shuffle size={18} /> Recommencer
          </button>
          <button
            className="cbtn light"
            onClick={() => {
              sfx.tap();
              setSession(null);
            }}
          >
            Retour aux QCM
          </button>
        </div>

        <h2 className="sec-title" style={{ margin: "6px 2px 0" }}>
          Correction
        </h2>
        <div className="fiche-list">
          {session.items.map((it, i) => {
            const r = results.per[i];
            const open = openReview === i;
            const t = !r.picked.length
              ? ""
              : r.d === 0
                ? "good"
                : r.d === 1
                  ? "mid"
                  : "bad";
            return (
              <div key={i} className="rev-row">
                <button onClick={() => setOpenReview(open ? null : i)}>
                  <span className={`rev-n ${t}`}>
                    {it.question.annaleNum ?? i + 1}
                  </span>
                  <span>{it.question.question}</span>
                  <span className="rev-pts">
                    {r.picked.length
                      ? `${r.p.toString().replace(".", ",")} pt`
                      : "—"}
                  </span>
                  <ChevronDown
                    size={18}
                    style={{
                      color: "var(--muted)",
                      transform: open ? "rotate(180deg)" : undefined,
                      transition: "transform .2s",
                    }}
                  />
                </button>
                {open && (
                  <div className="rev-body">
                    <QuestionBody
                      item={it}
                      picked={r.picked}
                      revealed
                      showExpl
                      onToggle={() => {}}
                      onZoom={setZoomImg}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {zoomImg && (
          <ZoomModal src={zoomImg} onClose={() => setZoomImg(null)} />
        )}
      </div>
    );
  }

  // ---------- Question en cours ----------
  const current = session.items[idx];
  const picked = answers[idx] ?? [];
  const isChecked = !!checked[idx];
  const total = session.items.length;
  const answeredCount = Object.values(answers).filter((a) => a.length).length;
  const d = discordances(current.question, picked);

  const toggle = (o: number) => {
    if (isChecked) return;
    sfx.tap();
    setAnswers((prev) => {
      const cur = prev[idx] ?? [];
      return {
        ...prev,
        [idx]: cur.includes(o)
          ? cur.filter((x) => x !== o)
          : [...cur, o].sort(),
      };
    });
  };

  const check = () => {
    if (!picked.length || isChecked) return;
    setChecked((c) => ({ ...c, [idx]: true }));
    onRecordAnswer(current.ueId, current.question.id, d === 0);
    if (d === 0) {
      const n = combo + 1;
      setCombo(n);
      if (n >= 3) {
        sfx.combo(n);
        setComboFlash((k) => k + 1);
      } else sfx.correct();
    } else {
      setCombo(0);
      if (d === 1) sfx.partial();
      else {
        sfx.wrong();
        setShakeKey((k) => k + 1);
      }
    }
  };

  const next = () => {
    if (idx + 1 >= total) {
      if (
        session.deferred &&
        answeredCount < total &&
        !confirm(
          `${total - answeredCount} question(s) sans réponse. Terminer quand même ?`,
        )
      )
        return;
      finishSession();
      return;
    }
    sfx.flip();
    setIdx((i) => i + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const prev = () => {
    if (idx === 0) return;
    sfx.flip();
    setIdx((i) => i - 1);
  };

  const showSheet = !session.deferred && isChecked;
  const tone = d === 0 ? "good" : d === 1 ? "mid" : "bad";
  const progressPct =
    ((idx + (isChecked || session.deferred ? 1 : 0)) / total) * 100;

  return (
    <QuizKeyboard
      onKey={(k) => {
        const n = "abcde".indexOf(k.toLowerCase());
        const m = "12345".indexOf(k);
        if (n >= 0 && n < current.question.options.length) toggle(n);
        else if (m >= 0 && m < current.question.options.length) toggle(m);
        else if (k === "Enter") {
          if (!session.deferred && !isChecked) check();
          else next();
        } else if (k === "ArrowRight" && (session.deferred || isChecked))
          next();
        else if (k === "ArrowLeft" && session.deferred) prev();
      }}
    >
      <div
        className="ls rp-page"
        style={{ gap: 0, paddingBottom: showSheet ? 300 : 0 }}
      >
        <header className="ls-top">
          <button
            type="button"
            className="ls-x"
            aria-label="Quitter la série"
            onClick={() => {
              if (
                Object.keys(answers).length === 0 ||
                confirm(
                  "Quitter cette série ? Les questions déjà validées sont gardées.",
                )
              ) {
                sfx.tap();
                setSession(null);
              }
            }}
          >
            <X size={20} />
          </button>
          <div className="ls-progress">
            <span style={{ width: `${progressPct}%` }} />
          </div>
          {combo >= 2 && !session.deferred ? (
            <span key={comboFlash} className="ls-xp hot anim-pop">
              <Flame size={15} className="ic" /> {combo}
            </span>
          ) : secondsLeft !== null ? (
            <span className={`ls-timer ${secondsLeft <= 60 ? "over" : ""}`}>
              <Clock size={14} style={{ verticalAlign: -2, marginRight: 3 }} />
              {fmtTime(secondsLeft)}
            </span>
          ) : (
            <span className="ls-timer">
              {idx + 1}/{total}
            </span>
          )}
        </header>

        {session.deferred && (
          <div className="q-nav" style={{ marginBottom: 12 }}>
            {session.items.map((it, i) => (
              <button
                key={i}
                className={i === idx ? "cur" : answers[i]?.length ? "ans" : ""}
                onClick={() => setIdx(i)}
              >
                {it.question.annaleNum ?? i + 1}
              </button>
            ))}
          </div>
        )}

        <div
          key={`${idx}-${shakeKey}`}
          className={
            shakeKey && isChecked && d >= 2 ? "anim-shake" : "anim-fade-up"
          }
        >
          <QuestionBody
            item={current}
            picked={picked}
            revealed={isChecked}
            onToggle={toggle}
            onZoom={setZoomImg}
          />
        </div>

        {!showSheet && (
          <div className="ls-actions">
            {session.deferred ? (
              <>
                <button
                  className="cbtn light"
                  style={{ minWidth: 0, flex: "0 0 64px" }}
                  disabled={idx === 0}
                  onClick={prev}
                  aria-label="Précédente"
                >
                  <ArrowLeft size={20} />
                </button>
                <button className="cbtn" data-primary onClick={next}>
                  {idx + 1 >= total ? "Terminer et voir ma note" : "Suivante"}
                </button>
              </>
            ) : (
              <button
                className="cbtn"
                data-primary
                disabled={!picked.length}
                onClick={check}
              >
                Valider
              </button>
            )}
          </div>
        )}

        {showSheet &&
          createPortal(
            <div className={`ls-sheet ${tone} in pop`}>
              <div className="ls-sheet-head">
                <span className="ls-sheet-ic">
                  {d === 0 ? (
                    <Check size={22} color="#fff" strokeWidth={3} />
                  ) : (
                    <X size={22} color="#fff" strokeWidth={3} />
                  )}
                </span>
                <div>
                  <strong>
                    {d === 0 ? "Parfait !" : d === 1 ? "Presque !" : "Raté"}
                  </strong>
                  <span>
                    {d === 0
                      ? "+1 pt"
                      : d === 1
                        ? "1 discordance : +0,5 pt"
                        : d === 2
                          ? "2 discordances : +0,2 pt"
                          : `${d} discordances : 0 pt`}{" "}
                    · Réponse{" "}
                    {current.question.correctIndices
                      .map((i) => LETTERS[i])
                      .join(", ")}
                  </span>
                </div>
              </div>
              <p className="q-expl">{current.question.explanation}</p>
              <button
                className={`cbtn ${tone === "good" ? "good" : tone === "mid" ? "warn" : "bad"}`}
                data-primary
                onClick={next}
              >
                {idx + 1 >= total ? "Voir le bilan" : "Continuer"}
              </button>
            </div>,
            document.body,
          )}
      </div>
      {zoomImg && <ZoomModal src={zoomImg} onClose={() => setZoomImg(null)} />}
    </QuizKeyboard>
  );
};

// ---------- Sous-composants ----------

const QuestionBody: React.FC<{
  item: SessionItem;
  picked: number[];
  revealed: boolean;
  showExpl?: boolean;
  onToggle: (i: number) => void;
  onZoom: (src: string) => void;
}> = ({ item, picked, revealed, showExpl, onToggle, onZoom }) => {
  const q = item.question;
  return (
    <div className="q-card">
      <div className="fp-pills">
        <span className="pill ue" style={{ ["--pc" as string]: "var(--p1)" }}>
          {item.ueCode}
        </span>
        <span className={`pill ${q.isAnnale ? "hot" : ""}`}>
          {q.isAnnale && q.annaleYear
            ? `Annale ${q.annaleYear} · Q${q.annaleNum}`
            : q.source}
        </span>
        {isUnofficial(q) && <span className="pill">corrigé non officiel</span>}
      </div>

      <h2>{q.question}</h2>

      {q.image && (
        <button className="q-img" onClick={() => onZoom(q.image!)}>
          <img
            src={`${import.meta.env.BASE_URL}${q.image}`}
            alt="Illustration de la question"
            loading="lazy"
          />
        </button>
      )}

      <div className="q-opts">
        {q.options.map((opt, o) => {
          const isPicked = picked.includes(o);
          const isRight = q.correctIndices.includes(o);
          const st = !revealed
            ? isPicked
              ? "on"
              : ""
            : isRight && isPicked
              ? "right"
              : isRight
                ? "missed"
                : isPicked
                  ? "wrong"
                  : "dim";
          return (
            <button
              key={o}
              disabled={revealed}
              onClick={() => onToggle(o)}
              className={`q-opt ${st}`}
            >
              <span className="q-let">{LETTERS[o]}</span>
              <span>{opt}</span>
              {st === "missed" && <em>OUBLIÉE</em>}
              {st === "wrong" && <em>FAUSSE</em>}
            </button>
          );
        })}
      </div>

      {revealed && showExpl && (
        <div className="q-ans">
          <b>
            <BookOpenCheck size={16} /> Réponse :{" "}
            {q.correctIndices.map((i) => LETTERS[i]).join(", ")}
          </b>
          <p>{q.explanation}</p>
        </div>
      )}
    </div>
  );
};

const ZoomModal: React.FC<{ src: string; onClose: () => void }> = ({
  src,
  onClose,
}) => (
  <div
    className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-3"
    onClick={onClose}
  >
    <img
      src={`${import.meta.env.BASE_URL}${src}`}
      alt="Illustration agrandie"
      className="max-w-full max-h-full rounded-2xl bg-white"
    />
    <button
      className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white"
      aria-label="Fermer"
    >
      <X className="w-6 h-6" />
    </button>
  </div>
);

const QuizKeyboard: React.FC<{
  onKey: (k: string) => void;
  children: React.ReactNode;
}> = ({ onKey, children }) => {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") e.preventDefault();
      onKey(e.key);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onKey]);
  return <>{children}</>;
};
