import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { saveScoreLocal, getBestScore } from '../offline/scores';
import { usePlayer } from '../hooks/usePlayer';

/**
 * Cadre commun des mini-jeux : difficulté, pseudo, meilleur score, écran de victoire, rejouer.
 * `children(level, onWin, round)` rend le jeu ; `round` change à chaque nouvelle partie.
 */
export default function GameShell({ activity, title, icon, children }) {
  const { t } = useTranslation();
  const [level, setLevel] = useState('easy');
  const [round, setRound] = useState(0);
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(0);
  const [player, setPlayer] = usePlayer();

  useEffect(() => { getBestScore(activity).then(setBest); }, [activity, result]);

  const onWin = async ({ score, durationSec = 0 }) => {
    await saveScoreLocal({ player: player || 'Voyageur', activity, score, durationSec, difficulty: level });
    setResult({ score, durationSec });
  };
  const restart = () => { setResult(null); setRound((r) => r + 1); };

  return (
    <div className="container page">
      <Link to="/play">← {t('games.back')}</Link>
      <div className="game-head">
        <h1 style={{ margin: 0 }}>{icon} {title}</h1>
        <span className="chip">🏆 {t('games.best')} : {best}</span>
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="seg" role="group" aria-label={t('games.difficulty')}>
          {['easy', 'medium', 'hard'].map((d) => (
            <button key={d} aria-pressed={level === d} onClick={() => { setLevel(d); restart(); }}>{t(`games.${d}`)}</button>
          ))}
        </div>
        <label>{t('games.player')} <input className="field-input" value={player} maxLength={24} onChange={(e) => setPlayer(e.target.value)} style={{ width: 150 }} /></label>
        <button className="btn secondary small" onClick={restart}>↺ {t('games.restart')}</button>
      </div>
      {result ? (
        <div className="card win" style={{ maxWidth: 480, margin: '0 auto' }}>
          <div className="em" aria-hidden="true">🏆</div>
          <h2>{t('games.win')}</h2>
          <p style={{ fontSize: '1.3rem' }}>{t('games.score')} : <strong>{result.score}</strong></p>
          {result.durationSec > 0 && <p className="muted">{t('games.time')} : {Math.round(result.durationSec)} s</p>}
          <button className="btn big" onClick={restart}>↺ {t('games.restart')}</button>
        </div>
      ) : (
        children(level, onWin, round)
      )}
    </div>
  );
}
