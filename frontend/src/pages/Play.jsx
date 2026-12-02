import { useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import MemoryGame from '../games/MemoryGame';
import WordSearch from '../games/WordSearch';
import PuzzleGame from '../games/PuzzleGame';
import GuessGame from '../games/GuessGame';
import { getBestScore } from '../offline/scores';

const GAMES = [
  { id: 'memory', icon: '🃏' }, { id: 'wordsearch', icon: '🔤' }, { id: 'puzzle', icon: '🧩' }, { id: 'guess', icon: '🖼' },
];

function Hub() {
  const { t } = useTranslation();
  const [best, setBest] = useState({});
  useEffect(() => {
    Promise.all(GAMES.map(async (g) => [g.id, await getBestScore(g.id)])).then((e) => setBest(Object.fromEntries(e)));
  }, []);
  return (
    <div className="container page">
      <h1>🎮 {t('games.title')}</h1>
      <p className="muted">{t('games.lead')}</p>
      <div className="grid cols-2">
        {GAMES.map((g) => (
          <Link key={g.id} to={`/play/${g.id}`} className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div style={{ fontSize: '2.4rem' }} aria-hidden="true">{g.icon}</div>
            <h2>{t(`games.${g.id}`)}</h2>
            <p className="muted">{t(`games.${g.id}D`)}</p>
            {best[g.id] > 0 && <span className="chip">🏆 {best[g.id]}</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Play() {
  return (
    <Routes>
      <Route index element={<Hub />} />
      <Route path="memory" element={<MemoryGame />} />
      <Route path="wordsearch" element={<WordSearch />} />
      <Route path="puzzle" element={<PuzzleGame />} />
      <Route path="guess" element={<GuessGame />} />
    </Routes>
  );
}
