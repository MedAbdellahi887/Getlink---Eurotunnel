import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { saveScoreLocal, getBestScore } from '../offline/scores';
import { usePlayer } from '../hooks/usePlayer';
import { motion } from 'framer-motion';
import { ArrowLeft, Grid3x3, Image as ImageIcon, LayoutGrid, Puzzle, RotateCcw, Trophy } from 'lucide-react';
import { sfx } from '../audio/sound';
import { confetti } from '../effects/confetti';

const ICONS = { memory: LayoutGrid, wordsearch: Grid3x3, puzzle: Puzzle, guess: ImageIcon };

/**
 * Cadre commun des mini-jeux : difficulté, pseudo, meilleur score, écran de victoire, rejouer.
 * `children(level, onWin, round)` rend le jeu ; `round` change à chaque nouvelle partie.
 */
export default function GameShell({ activity, title, children }) {
  const { t } = useTranslation();
  const [level, setLevel] = useState('easy');
  const [round, setRound] = useState(0);
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(0);
  const [player, setPlayer] = usePlayer();
  const Icon = ICONS[activity] || Trophy;

  useEffect(() => { getBestScore(activity).then(setBest); }, [activity, result]);

  const onWin = async ({ score, durationSec = 0 }) => {
    await saveScoreLocal({ player: player || 'Voyageur', activity, score, durationSec, difficulty: level });
    setResult({ score, durationSec });
    sfx.win();
    confetti();
  };
  const restart = () => { setResult(null); setRound((r) => r + 1); };

  return (
    <div className="container page">
      <Link to="/play" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('games.back')}</Link>
      <div className="game-head">
        <div className="page-head flush">
          <span className="page-ico" aria-hidden="true"><Icon size={24} /></span>
          <h1>{title}</h1>
        </div>
        <span className="chip"><Trophy size={14} aria-hidden="true" /> {t('games.best')} : {best}</span>
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="seg" role="group" aria-label={t('games.difficulty')}>
          {['easy', 'medium', 'hard'].map((d) => (
            <button key={d} aria-pressed={level === d} onClick={() => { setLevel(d); restart(); }}>{t(`games.${d}`)}</button>
          ))}
        </div>
        <label>{t('games.player')} <input className="field-input" value={player} maxLength={24} onChange={(e) => setPlayer(e.target.value)} style={{ width: 150 }} /></label>
        <button className="btn secondary small" onClick={restart}><RotateCcw size={14} aria-hidden="true" /> {t('games.restart')}</button>
      </div>
      {result ? (
        <motion.div className="card win" initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
          <div className="win-badge" aria-hidden="true"><Trophy size={44} /></div>
          <h2>{t('games.win')}</h2>
          <p style={{ fontSize: '1.3rem' }}>{t('games.score')} : <strong>{result.score}</strong></p>
          {result.durationSec > 0 && <p className="muted">{t('games.time')} : {Math.round(result.durationSec)} s</p>}
          <button className="btn big" onClick={restart}><RotateCcw size={18} aria-hidden="true" /> {t('games.restart')}</button>
        </motion.div>
      ) : (
        children(level, onWin, round)
      )}
    </div>
  );
}
