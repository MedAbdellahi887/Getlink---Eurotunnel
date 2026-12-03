import { useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import MemoryGame from '../games/MemoryGame';
import WordSearch from '../games/WordSearch';
import PuzzleGame from '../games/PuzzleGame';
import GuessGame from '../games/GuessGame';
import { getBestScore } from '../offline/scores';
import { motion } from 'framer-motion';
import { ArrowLeft, Gamepad2, Grid3x3, Image as ImageIcon, LayoutGrid, Puzzle, Trophy } from 'lucide-react';
import { Reveal, Stagger, staggerItem } from '../effects/Reveal';

const GAMES = [
  { id: 'memory', Icon: LayoutGrid, tone: 'blue' }, { id: 'wordsearch', Icon: Grid3x3, tone: 'teal' },
  { id: 'puzzle', Icon: Puzzle, tone: 'red' }, { id: 'guess', Icon: ImageIcon, tone: 'gold' },
];

function Hub() {
  const { t } = useTranslation();
  const [best, setBest] = useState({});
  useEffect(() => {
    Promise.all(GAMES.map(async (g) => [g.id, await getBestScore(g.id)])).then((e) => setBest(Object.fromEntries(e)));
  }, []);
  return (
    <div className="container page">
      <Link to="/explore" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('explore.back')}</Link>
      <Reveal className="page-head">
        <span className="page-ico" aria-hidden="true"><Gamepad2 size={26} /></span>
        <div>
          <h1>{t('games.title')}</h1>
          <p className="muted">{t('games.lead')}</p>
        </div>
      </Reveal>
      <Stagger className="grid cols-2">
        {GAMES.map(({ id, Icon, tone }) => (
          <motion.div key={id} variants={staggerItem}>
            <Link to={`/play/${id}`} className={`card feature tilt tone-${tone}`}>
              <span className="feature-ico" aria-hidden="true"><Icon size={26} /></span>
              <h2>{t(`games.${id}`)}</h2>
              <p className="muted">{t(`games.${id}D`)}</p>
              {best[id] > 0 && <span className="chip"><Trophy size={14} aria-hidden="true" /> {best[id]}</span>}
            </Link>
          </motion.div>
        ))}
      </Stagger>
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
