import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GameShell from './GameShell';
import { shuffle } from '../utils/format';
import { sfx } from '../audio/sound';

// Concept classique du jeu de paires, réimplémenté de zéro (aucun code tiers repris).
const SYMBOLS = ['🗼', '🎡', '🏰', '🇫🇷', '🇬🇧', '🚆', '🚢', '✈️', '🥐', '☕', '🚌', '🚇', '👑', '🥖', '🌉', '🎭'];
const CFG = { easy: { pairs: 6, cols: 4 }, medium: { pairs: 8, cols: 4 }, hard: { pairs: 12, cols: 6 } };

function Board({ level, onWin }) {
  const { t } = useTranslation();
  const { pairs, cols } = CFG[level];
  const deck = useMemo(() => shuffle([...SYMBOLS.slice(0, pairs), ...SYMBOLS.slice(0, pairs)]).map((s, i) => ({ id: i, s })), [pairs]);
  const [open, setOpen] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [secs, setSecs] = useState(0);
  const [running, setRunning] = useState(false);
  const lock = useRef(false);
  const done = matched.length === deck.length;

  useEffect(() => {
    if (!running || done) return undefined;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running, done]);

  useEffect(() => {
    if (!done) return;
    const base = { easy: 600, medium: 900, hard: 1400 }[level];
    onWin({ score: Math.max(50, base - moves * 15 - secs * 3), durationSec: secs });
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const flip = (card) => {
    if (lock.current || open.includes(card.id) || matched.includes(card.id)) return;
    setRunning(true);
    sfx.flip();
    const next = [...open, card.id];
    setOpen(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next.map((id) => deck.find((c) => c.id === id));
      if (a.s === b.s) { setMatched((m) => [...m, a.id, b.id]); setOpen([]); setTimeout(() => sfx.match(), 250); }
      else { lock.current = true; setTimeout(() => sfx.miss(), 450); setTimeout(() => { setOpen([]); lock.current = false; }, 800); }
    }
  };

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="chip">{t('games.moves')} : {moves}</span><span className="chip">{secs} s</span>
      </div>
      <div className="memory" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, maxWidth: cols * 110 }}>
        {deck.map((c) => {
          const flipped = open.includes(c.id), ok = matched.includes(c.id);
          return (
            <button key={c.id} data-silent className={`mcard ${flipped ? 'flipped' : ''} ${ok ? 'matched' : ''}`} onClick={() => flip(c)} aria-label={flipped || ok ? c.s : '?'} aria-pressed={flipped || ok}>
              <span className="inner"><span className="face front">?</span><span className="face back">{c.s}</span></span>
            </button>
          );
        })}
      </div>
    </>
  );
}

export default function MemoryGame() {
  const { t } = useTranslation();
  return (
    <GameShell activity="memory" title={t('games.memory')}>
      {(level, onWin, round) => <Board key={`${level}-${round}`} level={level} onWin={onWin} />}
    </GameShell>
  );
}
