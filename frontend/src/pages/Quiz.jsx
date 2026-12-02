import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CATEGORIES, QUESTIONS, buildSession } from '../data/quizData';
import { saveScoreLocal, getBestScore } from '../offline/scores';
import { shuffle } from '../utils/format';
import { usePlayer } from '../hooks/usePlayer';

const POINTS = { easy: 10, medium: 15, hard: 20 };
const TIME_LIMIT = 20;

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
      <h1>🧠 {t('quiz.title')}</h1>
      <p className="muted">{t('quiz.lead')}</p>
      <div className="grid cols-3">
        {CATEGORIES.map((c) => (
          <Link key={c.id} to={`/quiz/${c.id}`} className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div style={{ fontSize: '2.4rem' }} aria-hidden="true">{c.icon}</div>
            <h2>{t(`quiz.${c.id}`)}</h2>
            <p className="muted">{t('quiz.questions', { count: QUESTIONS.filter((q) => q.category === c.id).length })}</p>
            {best[c.id] > 0 && <span className="chip">🏆 {t('games.best')} : {best[c.id]}</span>}
          </Link>
        ))}
      </div>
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
    saveScoreLocal({ player: player || 'Voyageur', activity: `quiz-${cat}`, score, durationSec: (Date.now() - startedAt.current) / 1000, difficulty: level });
  }, [phase, cat, score, level, player]);

  if (!valid) return <div className="container page"><Link to="/quiz">←</Link></div>;

  if (phase === 'setup') {
    return (
      <div className="container page">
        <Link to="/quiz">← {t('quiz.otherQuiz')}</Link>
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
        <div className="card win" style={{ maxWidth: 520, margin: '0 auto' }}>
          <div className="em" aria-hidden="true">{correct >= 8 ? '🏆' : correct >= 5 ? '👏' : '📚'}</div>
          <h1>{t('quiz.results')}</h1>
          <p style={{ fontSize: '1.4rem' }}>{t('quiz.yourScore')} : <strong>{score}</strong></p>
          <p className="muted">{t('quiz.correctCount', { c: correct, t: session.length })}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={begin}>↺ {t('quiz.again')}</button>
            <button className="btn secondary" onClick={() => navigate('/quiz')}>{t('quiz.otherQuiz')}</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container page" style={{ maxWidth: 720 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="chip">{t('quiz.question', { n: i + 1, total: session.length })}</span>
        <span className="chip">⭐ {score}</span>
        {timed && picked === null && <span className="chip" aria-live="off">⏱ {t('quiz.secondsLeft', { s: left })}</span>}
      </div>
      <div className="meter" style={{ margin: '12px 0' }}><i style={{ width: `${(i / session.length) * 100}%` }} /></div>
      <div className="card">
        <h2>{q.question[lang]}</h2>
        {q.options[lang].map((o, k) => {
          const cls = picked === null ? '' : k === q.answer ? 'ok' : k === picked ? 'bad' : '';
          return <button key={k} className={`opt ${cls}`} disabled={picked !== null} onClick={() => answer(k, left)}>{String.fromCharCode(65 + k)}. {o}</button>;
        })}
        {picked !== null && (
          <>
            <div className="explain" role="status">
              <strong>{picked === -1 ? t('quiz.timeUp') : picked === q.answer ? `✅ ${t('quiz.correct')}` : `❌ ${t('quiz.incorrect')}`}</strong>
              <p style={{ margin: '6px 0 0' }}>{q.explanation[lang]}</p>
            </div>
            <button className="btn" onClick={next}>{i + 1 >= session.length ? t('quiz.finish') : t('quiz.next')} →</button>
          </>
        )}
      </div>
    </div>
  );
}
