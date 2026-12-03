import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Award, BookOpenCheck, Brain, Check, CheckCircle2, ChevronDown, Clock, Flame, Handshake,
  RotateCcw, Shuffle, SkipForward, Star, Timer, TrainFront, Trophy, X, XCircle,
} from 'lucide-react';
import { CATEGORIES, MIX, POINTS, QUESTIONS, buildSession, countIn, evaluate } from '../data/quizData';
import { saveScoreLocal, getBestScore } from '../offline/scores';
import { shuffle } from '../utils/format';
import { usePlayer } from '../hooks/usePlayer';
import { sfx } from '../audio/sound';
import { confetti } from '../effects/confetti';
import { Reveal, Stagger, staggerItem } from '../effects/Reveal';

const TIME_LIMIT = 20;
const BONUS_TIME = 10;
const COUNTS = [5, 10, 15];
const STREAK_FROM = 3; // bonus de série à partir de 3 bonnes réponses d'affilée
const TONES = { tunnel: 'teal', france: 'blue', uk: 'red', shared: 'gold', mix: 'teal' };

/* Drapeaux dessinés en SVG (jamais d'emoji comme icône). */
function CatIcon({ id }) {
  if (id === 'france') {
    return <svg className="flag-ico" viewBox="0 0 3 2"><rect width="1" height="2" fill="#0055a4" /><rect x="1" width="1" height="2" fill="#fff" /><rect x="2" width="1" height="2" fill="#ef4135" /></svg>; // ds-allow-hardcode (couleurs officielles du drapeau)
  }
  if (id === 'uk') {
    return ( // ds-allow-hardcode (couleurs officielles du drapeau)
      <svg className="flag-ico" viewBox="0 0 60 30">
        <clipPath id="uk-c"><path d="M0 0v30h60V0z" /></clipPath>
        <g clipPath="url(#uk-c)">
          <path d="M0 0v30h60V0z" fill="#012169" /> {/* ds-allow-hardcode : couleurs officielles du drapeau */}
          <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" /> {/* ds-allow-hardcode : couleurs officielles du drapeau */}
          <path d="M0 0l60 30m0-30L0 30" stroke="#C8102E" strokeWidth="2" /> {/* ds-allow-hardcode : couleurs officielles du drapeau */}
          <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" /> {/* ds-allow-hardcode : couleurs officielles du drapeau */}
          <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" /> {/* ds-allow-hardcode : couleurs officielles du drapeau */}
        </g>
      </svg>
    );
  }
  if (id === 'tunnel') return <TrainFront size={26} />;
  if (id === MIX) return <Shuffle size={26} />;
  return <Handshake size={26} />;
}

export default function Quiz() {
  return (
    <Routes>
      <Route index element={<QuizHub />} />
      <Route path=":cat" element={<QuizGame />} />
    </Routes>
  );
}

/* ---------------- Accueil des quiz ---------------- */
function QuizHub() {
  const { t } = useTranslation();
  const [best, setBest] = useState({});
  const ids = [...CATEGORIES.map((c) => c.id), MIX];
  useEffect(() => {
    Promise.all(ids.map(async (id) => [id, await getBestScore(`quiz-${id}`)])).then((e) => setBest(Object.fromEntries(e)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="container page">
      <Link to="/explore" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('explore.back')}</Link>
      <Reveal className="page-head">
        <span className="page-ico" aria-hidden="true"><Brain size={26} /></span>
        <div>
          <h1>{t('quiz.title')}</h1>
          <p className="muted">{t('quiz.lead')}</p>
        </div>
      </Reveal>
      <Stagger className="quiz-hub">
        {ids.map((id) => (
          <motion.div key={id} variants={staggerItem} className={id === MIX ? 'quiz-hub-mix' : undefined}>
            <Link to={`/quiz/${id}`} className={`card feature tilt tone-${TONES[id]}`}>
              <span className="feature-ico" aria-hidden="true"><CatIcon id={id} /></span>
              <h2>{t(`quiz.${id}`)}</h2>
              <p className="muted">{t(`quiz.desc.${id}`)}</p>
              <div className="quiz-hub-meta">
                <span className="chip">{t('quiz.questions', { count: countIn(id) })}</span>
                {best[id] > 0 && <span className="chip"><Trophy size={14} aria-hidden="true" /> {t('games.best')} : {best[id]}</span>}
              </div>
            </Link>
          </motion.div>
        ))}
      </Stagger>
    </div>
  );
}

/* ---------------- Une partie ---------------- */
function QuizGame() {
  const { cat } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const valid = cat === MIX || CATEGORIES.some((c) => c.id === cat);

  const [phase, setPhase] = useState('setup'); // setup | play | result
  const [level, setLevel] = useState('easy');
  const [count, setCount] = useState(10);
  const [timed, setTimed] = useState(false);
  const [player, setPlayer] = usePlayer();

  const [session, setSession] = useState([]);
  const [i, setI] = useState(0);
  const [result, setResult] = useState(null); // { response, ratio, correct, points, bonus, skipped, timeUp }
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [log, setLog] = useState([]);
  const [jokers, setJokers] = useState({ fifty: true, skip: true, time: true });
  const [hidden, setHidden] = useState([]); // options retirées par le 50/50
  const [left, setLeft] = useState(TIME_LIMIT);
  const [prevBest, setPrevBest] = useState(0);
  const startedAt = useRef(0);
  const savedRef = useRef(false);

  const q = session[i];
  const answered = result !== null;

  const begin = () => {
    setSession(buildSession(cat, level, shuffle, count));
    setI(0); setResult(null); setScore(0); setStreak(0); setBestStreak(0); setLog([]);
    setJokers({ fifty: true, skip: true, time: true }); setHidden([]); setLeft(TIME_LIMIT);
    startedAt.current = Date.now();
    savedRef.current = false;
    getBestScore(`quiz-${cat}`).then((b) => setPrevBest(b || 0));
    setPhase('play');
  };

  const submit = useCallback((response, { timeUp = false } = {}) => {
    if (answered || !q) return;
    const r = evaluate(q, response);
    const base = Math.round(POINTS[q.difficulty] * r.ratio) + (timed && r.ratio > 0 ? Math.ceil(left / 4) : 0);
    const nextStreak = r.correct ? streak + 1 : 0;
    const bonus = r.correct && nextStreak >= STREAK_FROM ? 5 * (nextStreak - STREAK_FROM + 1) : 0;
    if (r.correct) sfx.correct(); else if (r.ratio > 0) sfx.tick?.(); else sfx.wrong();
    setStreak(nextStreak);
    setBestStreak((b) => Math.max(b, nextStreak));
    setScore((s) => s + base + bonus);
    const entry = { response, ...r, points: base + bonus, bonus, timeUp };
    setResult(entry);
    setLog((l) => [...l, { q, ...entry }]);
  }, [answered, q, timed, left, streak]);

  const skip = () => {
    if (answered || !jokers.skip) return;
    setJokers((j) => ({ ...j, skip: false }));
    const entry = { response: null, ratio: 0, correct: false, points: 0, bonus: 0, skipped: true };
    setResult(entry);
    setLog((l) => [...l, { q, ...entry }]);
  };

  const fifty = () => {
    if (answered || !jokers.fifty || q?.type !== 'mcq') return;
    const wrong = shuffle(q.options[lang].map((_, k) => k).filter((k) => k !== q.answer)).slice(0, 2);
    setHidden(wrong);
    setJokers((j) => ({ ...j, fifty: false }));
  };

  const moreTime = () => {
    if (answered || !jokers.time || !timed) return;
    setLeft((l) => l + BONUS_TIME);
    setJokers((j) => ({ ...j, time: false }));
  };

  const next = useCallback(() => {
    if (i + 1 >= session.length) setPhase('result');
    else { setI(i + 1); setResult(null); setHidden([]); setLeft(TIME_LIMIT); }
  }, [i, session.length]);

  // Chronomètre facultatif.
  useEffect(() => {
    if (phase !== 'play' || !timed || answered) return undefined;
    const id = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) { clearInterval(id); return 0; }
        if (l <= 6) sfx.tick();
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase, timed, i, answered]);
  useEffect(() => { if (phase === 'play' && timed && left === 0 && !answered) submit(null, { timeUp: true }); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clavier : Entrée pour continuer (les réponses sont gérées par chaque type de question).
  useEffect(() => {
    if (phase !== 'play' || !answered) return undefined;
    const onKey = (e) => { if (e.key === 'Enter' && !e.target.closest('button, input')) { e.preventDefault(); next(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, answered, next]);

  useEffect(() => {
    if (phase !== 'result' || savedRef.current) return;
    savedRef.current = true;
    const good = log.filter((l) => l.correct).length;
    if (good >= session.length / 2) { sfx.win(); confetti(); }
    saveScoreLocal({ player: player || 'Voyageur', activity: `quiz-${cat}`, score, durationSec: (Date.now() - startedAt.current) / 1000, difficulty: level });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!valid) return <div className="container page"><Link to="/quiz" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('quiz.otherQuiz')}</Link></div>;

  /* ----- réglages ----- */
  if (phase === 'setup') {
    return (
      <div className="container page">
        <Link to="/quiz" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('quiz.otherQuiz')}</Link>
        <div className="quiz-setup">
          <div className="quiz-setup-head">
            <span className={`feature-ico tone-${TONES[cat]}`} aria-hidden="true"><CatIcon id={cat} /></span>
            <div>
              <h1>{t(`quiz.${cat}`)}</h1>
              <p className="muted">{t(`quiz.desc.${cat}`)} · {t('quiz.questions', { count: countIn(cat) })}</p>
            </div>
          </div>
          <div className="card quiz-setup-card">
            <div className="field">
              <span className="field-label" id="lvl">{t('quiz.difficulty')}</span>
              <div className="seg" role="group" aria-labelledby="lvl">
                {['easy', 'medium', 'hard'].map((d) => <button key={d} aria-pressed={level === d} onClick={() => setLevel(d)}>{t(`games.${d}`)}</button>)}
              </div>
            </div>
            <div className="field">
              <span className="field-label" id="cnt">{t('quiz.count')}</span>
              <div className="seg" role="group" aria-labelledby="cnt">
                {COUNTS.map((n) => <button key={n} aria-pressed={count === n} onClick={() => setCount(n)}>{n}</button>)}
              </div>
            </div>
            <label className="check"><input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} /> {t('quiz.timer')}</label>
            <label className="field">
              <span className="field-label">{t('games.player')}</span>
              <input className="field-input" value={player} maxLength={24} onChange={(e) => setPlayer(e.target.value)} />
            </label>
            <ul className="quiz-types" aria-label={t('quiz.lead')}>
              {['mcq', 'tf', 'order', 'estimate'].map((k) => <li key={k} className="chip">{t(`quiz.types.${k}`)}</li>)}
            </ul>
            <button className="btn big" onClick={begin}>{t('quiz.start')} <ArrowRight size={18} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    );
  }

  /* ----- résultats ----- */
  if (phase === 'result') {
    const good = log.filter((l) => l.correct).length;
    const acc = session.length ? good / session.length : 0;
    const stars = acc >= 0.9 ? 3 : acc >= 0.6 ? 2 : acc >= 0.3 ? 1 : 0;
    const verdict = acc === 1 ? 'perfect' : acc >= 0.7 ? 'great' : acc >= 0.4 ? 'good' : 'keep';
    return (
      <div className="container page quiz-result">
        <motion.div className="card win" initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
          <div className="win-badge" aria-hidden="true">{stars === 3 ? <Trophy size={44} /> : stars === 2 ? <Award size={44} /> : <BookOpenCheck size={44} />}</div>
          <h1>{t(`quiz.verdicts.${verdict}`)}</h1>
          <div className="stars" role="img" aria-label={`${stars} / 3`}>
            {[0, 1, 2].map((k) => <Star key={k} size={34} className={k < stars ? 'on' : ''} style={{ '--k': k }} aria-hidden="true" />)}
          </div>
          <p className="quiz-score">{t('quiz.yourScore')} : <strong>{score}</strong>{score > prevBest && prevBest > 0 && <span className="chip accent">{t('quiz.newBest')}</span>}</p>
          <p className="muted">{t('quiz.correctCount', { c: good, t: session.length })} · {t('quiz.bestStreak', { n: bestStreak })}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={begin}><RotateCcw size={16} aria-hidden="true" /> {t('quiz.again')}</button>
            <button className="btn secondary" onClick={() => navigate('/quiz')}>{t('quiz.otherQuiz')}</button>
          </div>
        </motion.div>
        <Review log={log} lang={lang} />
      </div>
    );
  }

  /* ----- question ----- */
  return (
    <div className="container page quiz-play">
      <div className="quiz-top">
        <span className="chip">{t('quiz.question', { n: i + 1, total: session.length })}</span>
        <AnimatePresence>
          {streak >= 2 && (
            <motion.span key="streak" className="chip streak" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
              <Flame size={14} aria-hidden="true" /> {t('quiz.streak', { n: streak })}
            </motion.span>
          )}
        </AnimatePresence>
        <span className="chip score-chip"><Star size={14} aria-hidden="true" /> <motion.span key={score} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{score}</motion.span></span>
        {timed && !answered && <span className={`chip ${left <= 5 ? 'urgent' : ''}`}><Timer size={14} aria-hidden="true" /> {t('quiz.secondsLeft', { s: left })}</span>}
      </div>
      <div className="quiz-dots" aria-hidden="true">
        {session.map((_, k) => {
          const l = log[k];
          return <i key={k} className={k === i ? 'now' : l ? (l.skipped ? 'skip' : l.correct ? 'ok' : l.ratio > 0 ? 'half' : 'bad') : ''} />;
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={i} className="card quiz-card" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
          <div className="quiz-card-meta">
            <span className="q-type">{t(`quiz.types.${q.type}`)}</span>
            <span className={`q-diff ${q.difficulty}`}>{t(`games.${q.difficulty}`)}</span>
          </div>
          <h2>{q.question[lang]}</h2>

          {q.type === 'mcq' && <McqQ q={q} lang={lang} result={result} hidden={hidden} onAnswer={submit} />}
          {q.type === 'tf' && <TfQ q={q} result={result} onAnswer={submit} />}
          {q.type === 'order' && <OrderQ q={q} lang={lang} result={result} onAnswer={submit} />}
          {q.type === 'estimate' && <EstimateQ q={q} lang={lang} result={result} onAnswer={submit} />}

          {!answered && (
            <div className="q-jokers" role="group" aria-label={t('quiz.jokers')}>
              <span className="muted">{t('quiz.jokers')}</span>
              {q.type === 'mcq' && <button className="btn secondary small" disabled={!jokers.fifty} onClick={fifty}>{t('quiz.fifty')}</button>}
              {timed && <button className="btn secondary small" disabled={!jokers.time} onClick={moreTime}><Clock size={14} aria-hidden="true" /> {t('quiz.moreTime')}</button>}
              <button className="btn secondary small" disabled={!jokers.skip} onClick={skip}><SkipForward size={14} aria-hidden="true" /> {t('quiz.skip')}</button>
            </div>
          )}

          {answered && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className={`explain ${result.correct ? 'is-ok' : result.ratio > 0 ? 'is-half' : 'is-bad'}`} role="status">
                <strong className="verdict">
                  {result.skipped ? <><SkipForward size={18} aria-hidden="true" /> {t('quiz.skipped')}</>
                    : result.timeUp ? <><Timer size={18} aria-hidden="true" /> {t('quiz.timeUp')}</>
                    : result.correct ? <><CheckCircle2 size={18} aria-hidden="true" /> {t('quiz.correct')}</>
                    : result.ratio > 0 ? <><CheckCircle2 size={18} aria-hidden="true" /> {q.type === 'estimate' ? t('quiz.close') : t('quiz.partial')}</>
                    : <><XCircle size={18} aria-hidden="true" /> {t('quiz.incorrect')}</>}
                  {result.points > 0 && <span className="q-points">+{result.points}</span>}
                </strong>
                {result.bonus > 0 && <p className="q-bonus"><Flame size={14} aria-hidden="true" /> {t('quiz.streakBonus', { n: result.bonus })}</p>}
                <p>{q.explanation[lang]}</p>
              </div>
              <button className="btn" onClick={next} autoFocus>{i + 1 >= session.length ? t('quiz.finish') : t('quiz.next')} <ArrowRight size={16} aria-hidden="true" /></button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
      <p className="quiz-keys muted">{t('quiz.keys')}</p>
    </div>
  );
}

/* ---------------- Types de questions ---------------- */
function useKeys(active, handler) {
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => { if (!e.target.closest('input, textarea') && !e.metaKey && !e.ctrlKey) handler(e.key.toLowerCase(), e); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, handler]);
}

function McqQ({ q, lang, result, hidden, onAnswer }) {
  const opts = q.options[lang];
  const picked = result?.response;
  const onKey = useCallback((k) => {
    const n = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
    if (n >= 0 && n < opts.length && !hidden.includes(n)) onAnswer(n);
  }, [opts.length, hidden, onAnswer]);
  useKeys(!result, onKey);
  return (
    <div className="q-opts">
      {opts.map((o, k) => {
        const cls = !result ? '' : k === q.answer ? 'ok' : k === picked ? 'bad' : 'dim';
        if (hidden.includes(k) && !result) return <div key={k} className="opt gone" aria-hidden="true" />;
        return (
          <button key={k} data-silent className={`opt ${cls}`} disabled={!!result} onClick={() => onAnswer(k)}>
            <span className="opt-key" aria-hidden="true">{String.fromCharCode(65 + k)}</span> {o}
          </button>
        );
      })}
    </div>
  );
}

function TfQ({ q, result, onAnswer }) {
  const { t } = useTranslation();
  const onKey = useCallback((k) => {
    if (k === 'v' || k === 't' || k === '1') onAnswer(true);
    if (k === 'f' || k === '2') onAnswer(false);
  }, [onAnswer]);
  useKeys(!result, onKey);
  return (
    <div className="q-tf">
      {[true, false].map((v) => {
        const cls = !result ? '' : v === q.answer ? 'ok' : v === result.response ? 'bad' : 'dim';
        return (
          <button key={String(v)} data-silent className={`opt tf ${v ? 'yes' : 'no'} ${cls}`} disabled={!!result} onClick={() => onAnswer(v)}>
            {v ? <Check size={28} aria-hidden="true" /> : <X size={28} aria-hidden="true" />}
            <span>{v ? t('quiz.true') : t('quiz.false')}</span>
          </button>
        );
      })}
    </div>
  );
}

function OrderQ({ q, lang, result, onAnswer }) {
  const { t } = useTranslation();
  const items = q.items[lang];
  const pool = useMemo(() => {
    // Jamais déjà dans le bon ordre : on remélange tant que c'est le cas.
    let p = shuffle(items.map((_, k) => k));
    while (p.every((v, k) => v === k)) p = shuffle(p);
    return p;
  }, [q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picks, setPicks] = useState([]);
  const full = picks.length === items.length;
  const tap = (k) => { if (!result && !picks.includes(k)) setPicks((p) => [...p, k]); };
  const shown = result ? result.response || [] : picks;

  return (
    <div className="q-order">
      {!result && <p className="muted q-hint">{t('quiz.orderHint')}</p>}
      <ol className="q-slots">
        {items.map((_, slot) => {
          const k = shown[slot];
          const state = result ? (k === slot ? 'ok' : 'bad') : '';
          return (
            <li key={slot} className={`q-slot ${k != null ? 'filled' : ''} ${state}`}>
              <span className="q-slot-n" aria-hidden="true">{slot + 1}</span>
              {k != null ? <span>{items[k]}</span> : <span className="muted">{t('quiz.orderSlot', { n: slot + 1 })}</span>}
              {result && k !== slot && <span className="q-slot-fix">{items[slot]}</span>}
            </li>
          );
        })}
      </ol>
      {!result && (
        <>
          <div className="q-pool">
            {pool.map((k) => (
              <button key={k} className="q-chip" disabled={picks.includes(k)} onClick={() => tap(k)} data-silent>{items[k]}</button>
            ))}
          </div>
          <div className="row">
            <button className="btn" disabled={!full} onClick={() => onAnswer(picks)}><Check size={16} aria-hidden="true" /> {t('quiz.validate')}</button>
            <button className="btn secondary" disabled={!picks.length} onClick={() => setPicks([])}><RotateCcw size={16} aria-hidden="true" /> {t('quiz.orderReset')}</button>
          </div>
        </>
      )}
    </div>
  );
}

function EstimateQ({ q, lang, result, onAnswer }) {
  const { t } = useTranslation();
  const { min, max, step, answer, unit } = q.estimate;
  const mid = Math.round((min + max) / 2 / step) * step;
  const [v, setV] = useState(mid);
  const fmt = (n) => `${n.toLocaleString(lang)}${unit[lang] ? ` ${unit[lang]}` : ''}`;
  const pos = (n) => `${((n - min) / (max - min)) * 100}%`;
  const val = result ? result.response : v;

  return (
    <div className="q-est">
      <output className="q-est-value" htmlFor={`est-${q.id}`}>{fmt(val ?? mid)}</output>
      {!result ? (
        <>
          <input id={`est-${q.id}`} type="range" min={min} max={max} step={step} value={v} onChange={(e) => setV(Number(e.target.value))} aria-valuetext={fmt(v)} />
          <div className="q-est-scale muted" aria-hidden="true"><span>{fmt(min)}</span><span>{fmt(max)}</span></div>
          <p className="muted q-hint">{t('quiz.estimateHint')}</p>
          <button className="btn" onClick={() => onAnswer(v)}><Check size={16} aria-hidden="true" /> {t('quiz.validate')}</button>
        </>
      ) : (
        <div className="q-est-track" aria-hidden="true">
          <i className="you" style={{ left: pos(val ?? min) }} />
          <i className="truth" style={{ left: pos(answer) }} />
        </div>
      )}
      {result && <p className="q-est-legend"><span className="you">{t('quiz.yourAnswer', { v: val == null ? t('quiz.noAnswer') : fmt(val) })}</span><span className="truth">{t('quiz.rightAnswer', { v: fmt(answer) })}</span></p>}
    </div>
  );
}

/* ---------------- Revue des réponses ---------------- */
function Review({ log, lang }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const show = (q, r) => {
    if (r == null) return t('quiz.noAnswer');
    if (q.type === 'mcq') return q.options[lang][r];
    if (q.type === 'tf') return r ? t('quiz.true') : t('quiz.false');
    if (q.type === 'order') return r.map((k) => q.items[lang][k]).join(' → ');
    return `${r.toLocaleString(lang)} ${q.estimate.unit[lang]}`.trim();
  };
  const truth = (q) => {
    if (q.type === 'mcq') return q.options[lang][q.answer];
    if (q.type === 'tf') return q.answer ? t('quiz.true') : t('quiz.false');
    if (q.type === 'order') return q.items[lang].join(' → ');
    return `${q.estimate.answer.toLocaleString(lang)} ${q.estimate.unit[lang]}`.trim();
  };
  return (
    <div className="card quiz-review">
      <button className="quiz-review-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {t('quiz.review')} <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && (
        <ol>
          {log.map(({ q, response, correct, ratio, skipped }, k) => (
            <li key={q.id} className={correct ? 'ok' : ratio > 0 ? 'half' : 'bad'}>
              <span className="quiz-review-n" aria-hidden="true">{correct ? <Check size={14} /> : k + 1}</span>
              <div>
                <strong>{q.question[lang]}</strong>
                {!correct && <p className="muted">{skipped ? t('quiz.skipped') : t('quiz.yourAnswer', { v: show(q, response) })}</p>}
                <p>{t('quiz.rightAnswer', { v: truth(q) })}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export { QUESTIONS };
