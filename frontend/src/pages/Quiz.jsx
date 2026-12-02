import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CATEGORIES, QUESTIONS, buildSession } from '../data/quizData';
import { saveScoreLocal, getBestScore } from '../offline/scores';
import { shuffle } from '../utils/format';
import { usePlayer } from '../hooks/usePlayer';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Award, Handshake, BookOpenCheck, Brain, CheckCircle2, RotateCcw, Star, Timer, Trophy, XCircle } from 'lucide-react';
import { sfx } from '../audio/sound';
import { confetti } from '../effects/confetti';
import { Reveal, Stagger, staggerItem } from '../effects/Reveal';

const POINTS = { easy: 10, medium: 15, hard: 20 };
const TIME_LIMIT = 20;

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
          <path d="M0 0v30h60V0z" fill="#012169" />
          <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
          <path d="M0 0l60 30m0-30L0 30" stroke="#C8102E" strokeWidth="2" />
          <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
          <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
        </g>
      </svg>
    );
  }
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

function QuizHub() {
  const { t } = useTranslation();
  const [best, setBest] = useState({});
  useEffect(() => {
    Promise.all(CATEGORIES.map(async (c) => [c.id, await getBestScore(`quiz-${c.id}`)])).then((e) => setBest(Object.fromEntries(e)));
  }, []);
  return (
    <div className="container page">
      <Reveal className="page-head">
        <span className="page-ico" aria-hidden="true"><Brain size={26} /></span>
        <div>
          <h1>{t('quiz.title')}</h1>
          <p className="muted">{t('quiz.lead')}</p>
        </div>
      </Reveal>
      <Stagger className="grid cols-3">
        {CATEGORIES.map((c, n) => (
          <motion.div key={c.id} variants={staggerItem}>
            <Link to={`/quiz/${c.id}`} className={`card feature tilt tone-${['blue', 'red', 'teal', 'gold'][n % 4]}`}>
              <span className="feature-ico" aria-hidden="true"><CatIcon id={c.id} /></span>
              <h2>{t(`quiz.${c.id}`)}</h2>
              <p className="muted">{t('quiz.questions', { count: QUESTIONS.filter((q) => q.category === c.id).length })}</p>
              {best[c.id] > 0 && <span className="chip"><Trophy size={14} aria-hidden="true" /> {t('games.best')} : {best[c.id]}</span>}
            </Link>
          </motion.div>
        ))}
      </Stagger>
    </div>
  );
}

function QuizGame() {
  const { cat } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const valid = CATEGORIES.some((c) => c.id === cat);

  const [phase, setPhase] = useState('setup'); // setup | play | result
  const [level, setLevel] = useState('easy');
  const [timed, setTimed] = useState(false);
  const [player, setPlayer] = usePlayer();
  const [session, setSession] = useState([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null); // index choisi, -1 si temps écoulé
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [left, setLeft] = useState(TIME_LIMIT);
  const startedAt = useRef(0);
  const savedRef = useRef(false);

  const q = session[i];

  const begin = () => {
    setSession(buildSession(cat, level, shuffle));
    setI(0); setPicked(null); setScore(0); setCorrect(0); setLeft(TIME_LIMIT);
    startedAt.current = Date.now();
    savedRef.current = false;
    setPhase('play');
  };

  const answer = useCallback(
    (idx, timeLeft) => {
      if (picked !== null || !q) return;
      setPicked(idx);
      if (idx === q.answer) sfx.correct(); else sfx.wrong();
      if (idx === q.answer) {
        setCorrect((c) => c + 1);
        setScore((s) => s + POINTS[q.difficulty] + (timed ? Math.ceil(timeLeft / 4) : 0));
      }
    },
    [picked, q, timed]
  );

  // Chronomètre facultatif
  useEffect(() => {
    if (phase !== 'play' || !timed || picked !== null) return undefined;
    setLeft(TIME_LIMIT);
    const id = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) { clearInterval(id); answer(-1, 0); return 0; }
        if (l <= 6) sfx.tick();
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase, timed, i, picked, answer]);

  const next = () => {
    if (i + 1 >= session.length) setPhase('result');
    else { setI(i + 1); setPicked(null); }
  };

  useEffect(() => {
    if (phase !== 'result' || savedRef.current) return;
    savedRef.current = true;
    if (correct >= session.length / 2) { sfx.win(); confetti(); }
    saveScoreLocal({ player: player || 'Voyageur', activity: `quiz-${cat}`, score, durationSec: (Date.now() - startedAt.current) / 1000, difficulty: level });
  }, [phase, cat, score, level, player]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!valid) return <div className="container page"><Link to="/quiz">←</Link></div>;

  if (phase === 'setup') {
    return (
      <div className="container page">
        <Link to="/quiz" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('quiz.otherQuiz')}</Link>
        <h1>{t(`quiz.${cat}`)}</h1>
        <div className="card" style={{ maxWidth: 520 }}>
          <p><strong>{t('games.difficulty')}</strong></p>
          <div className="seg" role="group" aria-label={t('games.difficulty')}>
            {['easy', 'medium', 'hard'].map((d) => <button key={d} aria-pressed={level === d} onClick={() => setLevel(d)}>{t(`games.${d}`)}</button>)}
          </div>
          <p style={{ marginTop: 16 }}><label className="row" style={{ gap: 8 }}><input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} style={{ width: 20, height: 20 }} /> {t('quiz.timer')}</label></p>
          <p><label>{t('games.player')} <input className="field-input" value={player} maxLength={24} onChange={(e) => setPlayer(e.target.value)} /></label></p>
          <button className="btn big" onClick={begin}>{t('quiz.start')}</button>
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    return (
      <div className="container page">
        <motion.div className="card win" initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
          <div className="win-badge" aria-hidden="true">{correct >= 8 ? <Trophy size={44} /> : correct >= 5 ? <Award size={44} /> : <BookOpenCheck size={44} />}</div>
          <h1>{t('quiz.results')}</h1>
          <p style={{ fontSize: '1.4rem' }}>{t('quiz.yourScore')} : <strong>{score}</strong></p>
          <p className="muted">{t('quiz.correctCount', { c: correct, t: session.length })}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={begin}><RotateCcw size={16} aria-hidden="true" /> {t('quiz.again')}</button>
            <button className="btn secondary" onClick={() => navigate('/quiz')}>{t('quiz.otherQuiz')}</button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container page" style={{ maxWidth: 720 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="chip">{t('quiz.question', { n: i + 1, total: session.length })}</span>
        <span className="chip"><Star size={14} aria-hidden="true" /> {score}</span>
        {timed && picked === null && <span className={`chip ${left <= 5 ? 'urgent' : ''}`} aria-live="off"><Timer size={14} aria-hidden="true" /> {t('quiz.secondsLeft', { s: left })}</span>}
      </div>
      <div className="meter" style={{ margin: '12px 0' }}><i style={{ width: `${(i / session.length) * 100}%` }} /></div>
      <AnimatePresence mode="wait">
      <motion.div key={i} className="card" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
        <h2>{q.question[lang]}</h2>
        {q.options[lang].map((o, k) => {
          const cls = picked === null ? '' : k === q.answer ? 'ok' : k === picked ? 'bad' : '';
          return <button key={k} data-silent className={`opt ${cls}`} disabled={picked !== null} onClick={() => answer(k, left)}>{String.fromCharCode(65 + k)}. {o}</button>;
        })}
        {picked !== null && (
          <>
            <div className="explain" role="status">
              <strong className="verdict">{picked === -1 ? t('quiz.timeUp') : picked === q.answer ? <><CheckCircle2 size={18} aria-hidden="true" /> {t('quiz.correct')}</> : <><XCircle size={18} aria-hidden="true" /> {t('quiz.incorrect')}</>}</strong>
              <p style={{ margin: '6px 0 0' }}>{q.explanation[lang]}</p>
            </div>
            <button className="btn" onClick={next}>{i + 1 >= session.length ? t('quiz.finish') : t('quiz.next')} <ArrowRight size={16} aria-hidden="true" /></button>
          </>
        )}
      </motion.div>
      </AnimatePresence>
    </div>
  );
}
