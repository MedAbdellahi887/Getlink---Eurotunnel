import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GameShell from './GameShell';
import { SCENES, sceneUrl } from './scenes';
import { shuffle } from '../utils/format';
import { sfx } from '../audio/sound';
import { Eye } from 'lucide-react';

const SIZE = { easy: 3, medium: 4, hard: 5 };

function Board({ level, onWin }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const n = SIZE[level];
  const scene = useMemo(() => SCENES[Math.floor(Math.random() * SCENES.length)], []);
  const url = useMemo(() => sceneUrl(scene), [scene]);
  const [order, setOrder] = useState(() => {
    let o;
    do { o = shuffle([...Array(n * n).keys()]); } while (o.every((v, i) => v === i));
    return o;
  });
  const [sel, setSel] = useState(null);
  const [moves, setMoves] = useState(0);
  const [t0] = useState(() => Date.now());

  const tap = (pos) => {
    if (sel === null) { setSel(pos); sfx.tick(); return; }
    if (sel === pos) { setSel(null); return; }
    const o = [...order];
    [o[sel], o[pos]] = [o[pos], o[sel]];
    setOrder(o); setSel(null); setMoves((m) => m + 1);
    if (o[pos] === pos || o[sel] === sel) sfx.match(); else sfx.flip();
    if (o.every((v, i) => v === i)) {
      const secs = (Date.now() - t0) / 1000;
      onWin({ score: Math.max(50, n * n * 60 - (moves + 1) * 10 - Math.round(secs)), durationSec: secs });
    }
  };

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="chip">{t('games.moves')} : {moves}</span><span className="chip">{scene.label[lang]}</span>
        <details><summary className="btn secondary small" aria-label={scene.label[lang]}><Eye size={16} aria-hidden="true" /></summary><img alt={scene.label[lang]} src={url} width="140" height="140" style={{ borderRadius: 10, marginTop: 8 }} /></details>
      </div>
      <div className="puzzle" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {order.map((piece, pos) => {
          const pr = Math.floor(piece / n), pc = piece % n;
          return (
            <button key={pos} data-silent className={`piece ${sel === pos ? 'sel' : ''} ${piece === pos ? 'ok' : ''}`} onClick={() => tap(pos)} aria-label={`${pos + 1}`}
              style={{ backgroundImage: `url("${url}")`, backgroundSize: `${n * 100}% ${n * 100}%`, backgroundPosition: `${n > 1 ? (pc / (n - 1)) * 100 : 0}% ${n > 1 ? (pr / (n - 1)) * 100 : 0}%` }} />
          );
        })}
      </div>
    </>
  );
}

export default function PuzzleGame() {
  const { t } = useTranslation();
  return (
    <GameShell activity="puzzle" title={t('games.puzzle')}>
      {(level, onWin, round) => <Board key={`${level}-${round}`} level={level} onWin={onWin} />}
    </GameShell>
  );
}
