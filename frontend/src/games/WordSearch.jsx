import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GameShell from './GameShell';
import { shuffle } from '../utils/format';
import { sfx } from '../audio/sound';

// Mots cachés : génération de grille écrite pour ce projet (placement aléatoire avec essais).
const WORDS = {
  fr: {
    travel: ['TUNNEL', 'TRAIN', 'VALISE', 'BILLET', 'FRONTIERE', 'PASSEPORT', 'VOYAGE', 'NAVETTE', 'QUAI', 'DOUANE'],
    france: ['PARIS', 'LOUVRE', 'BAGUETTE', 'FROMAGE', 'VERSAILLES', 'NORMANDIE', 'EIFFEL', 'CALAIS', 'LOIRE', 'CROISSANT'],
    uk: ['LONDRES', 'TAMISE', 'ECOSSE', 'GALLES', 'DOUVRES', 'CHURCHILL', 'OXFORD', 'CORNOUAILLES', 'MANCHESTER', 'SHAKESPEARE'],
  },
  en: {
    travel: ['TUNNEL', 'TRAIN', 'SUITCASE', 'TICKET', 'BORDER', 'PASSPORT', 'JOURNEY', 'SHUTTLE', 'PLATFORM', 'CUSTOMS'],
    france: ['PARIS', 'LOUVRE', 'BAGUETTE', 'CHEESE', 'VERSAILLES', 'NORMANDY', 'EIFFEL', 'CALAIS', 'RIVIERA', 'CROISSANT'],
    uk: ['LONDON', 'THAMES', 'SCOTLAND', 'WALES', 'DOVER', 'CHURCHILL', 'OXFORD', 'CORNWALL', 'MANCHESTER', 'SHAKESPEARE'],
  },
};
const CFG = { easy: { size: 10, count: 5, dirs: [[0, 1], [1, 0]] }, medium: { size: 12, count: 7, dirs: [[0, 1], [1, 0], [1, 1]] }, hard: { size: 12, count: 9, dirs: [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]] } };
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function generate(words, size, dirs) {
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placed = [];
  for (const w of words) {
    let ok = false;
    for (let tries = 0; tries < 200 && !ok; tries++) {
      const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
      const r = Math.floor(Math.random() * size), c = Math.floor(Math.random() * size);
      const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
      if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
      let fits = true;
      for (let k = 0; k < w.length; k++) {
        const ch = grid[r + dr * k][c + dc * k];
        if (ch && ch !== w[k]) { fits = false; break; }
      }
      if (!fits) continue;
      for (let k = 0; k < w.length; k++) grid[r + dr * k][c + dc * k] = w[k];
      placed.push({ word: w, r, c, dr, dc });
      ok = true;
    }
  }
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!grid[r][c]) grid[r][c] = ALPHA[Math.floor(Math.random() * 26)];
  return { grid, placed };
}

function Board({ level, onWin }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const [theme, setTheme] = useState('travel');
  const cfg = CFG[level];
  const data = useMemo(() => {
    const pool = WORDS[lang][theme].filter((w) => w.length <= cfg.size);
    const words = shuffle(pool).slice(0, cfg.count);
    return generate(words, cfg.size, cfg.dirs);
  }, [lang, theme, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const [found, setFound] = useState([]); // mots trouvés
  const [foundCells, setFoundCells] = useState(new Set());
  const [start, setStart] = useState(null);
  const [t0] = useState(() => Date.now());

  const lineCells = (a, b) => {
    const dr = Math.sign(b.r - a.r), dc = Math.sign(b.c - a.c);
    const len = Math.max(Math.abs(b.r - a.r), Math.abs(b.c - a.c));
    if (!(a.r === b.r || a.c === b.c || Math.abs(b.r - a.r) === Math.abs(b.c - a.c))) return null;
    return Array.from({ length: len + 1 }, (_, k) => ({ r: a.r + dr * k, c: a.c + dc * k }));
  };

  const tap = (r, c) => {
    if (!start) { setStart({ r, c }); sfx.tick(); return; }
    const cells = lineCells(start, { r, c });
    setStart(null);
    if (!cells) { sfx.miss(); return; }
    const str = cells.map((p) => data.grid[p.r][p.c]).join('');
    const rev = [...str].reverse().join('');
    const hit = data.placed.find((p) => !found.includes(p.word) && (p.word === str || p.word === rev));
    if (!hit) sfx.miss();
    if (hit) {
      sfx.match();
      const nf = [...found, hit.word];
      setFound(nf);
      setFoundCells((s) => new Set([...s, ...cells.map((p) => `${p.r}-${p.c}`)]));
      if (nf.length === data.placed.length) {
        const secs = (Date.now() - t0) / 1000;
        onWin({ score: Math.max(50, Math.round(data.placed.length * 100 - secs)), durationSec: secs });
      }
    }
  };

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <span>{t('games.theme')} :</span>
        <div className="seg" role="group" aria-label={t('games.theme')}>
          {['travel', 'france', 'uk'].map((k) => <button key={k} aria-pressed={theme === k} onClick={() => { setTheme(k); setFound([]); setFoundCells(new Set()); setStart(null); }}>{t(`games.themes.${k}`)}</button>)}
        </div>
      </div>
      <div className="ws-grid" style={{ gridTemplateColumns: `repeat(${cfg.size}, 1fr)` }}>
        {data.grid.map((row, r) => row.map((ch, c) => {
          const cls = foundCells.has(`${r}-${c}`) ? 'found' : start && start.r === r && start.c === c ? 'sel' : '';
          return <button key={`${r}-${c}`} data-silent className={`ws-cell ${cls}`} style={{ border: 0 }} onClick={() => tap(r, c)} aria-label={ch}>{ch}</button>;
        }))}
      </div>
      <h3 style={{ marginTop: 16 }}>{t('games.words')} ({found.length}/{data.placed.length})</h3>
      <ul className="words">
        {data.placed.map((p) => <li key={p.word} className={`chip ${found.includes(p.word) ? 'found' : ''}`}>{p.word}</li>)}
      </ul>
    </>
  );
}

export default function WordSearch() {
  const { t } = useTranslation();
  return (
    <GameShell activity="wordsearch" title={t('games.wordsearch')}>
      {(level, onWin, round) => <Board key={`${level}-${round}`} level={level} onWin={onWin} />}
    </GameShell>
  );
}
