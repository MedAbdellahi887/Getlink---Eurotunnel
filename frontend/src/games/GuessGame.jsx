import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import GameShell from './GameShell';
import { SCENES, norm, sceneUrl } from './scenes';
import { shuffle } from '../utils/format';
import { sfx } from '../audio/sound';
import { Lightbulb, Star } from 'lucide-react';

const GRID = 6; // 36 tuiles à dévoiler
const ROUNDS = 3;
const SPEED = { easy: 2600, medium: 1900, hard: 1300 }; // ms entre deux tuiles révélées

function Board({ level, onWin }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const scenes = useMemo(() => shuffle(SCENES).slice(0, ROUNDS), []);
  const [round, setRound] = useState(0);
  const [total, setTotal] = useState(0);
  const [order, setOrder] = useState(() => shuffle([...Array(GRID * GRID).keys()]));
  const [opened, setOpened] = useState(2);
  const [hint, setHint] = useState(false);
  const [answer, setAnswer] = useState('');
  const [msg, setMsg] = useState('');
  const [over, setOver] = useState(false);
  const t0 = useRef(Date.now());
  const scene = scenes[round];

  useEffect(() => {
    if (over) return undefined;
    const id = setInterval(() => setOpened((o) => Math.min(GRID * GRID, o + 1)), SPEED[level] / 2);
    return () => clearInterval(id);
  }, [level, round, over]);

  const nextRound = (gained) => {
    const sum = total + gained;
    setTotal(sum);
    setAnswer(''); setHint(false); setOver(false);
    if (round + 1 >= ROUNDS) { onWin({ score: sum, durationSec: (Date.now() - t0.current) / 1000 }); return; }
    setRound(round + 1);
    setOrder(shuffle([...Array(GRID * GRID).keys()]));
    setOpened(2);
    setMsg('');
  };

  const submit = (e) => {
    e.preventDefault();
    const ok = scene.name[lang].some((n) => norm(n) === norm(answer)) || Object.values(scene.name).flat().some((n) => norm(n) === norm(answer));
    if (!ok) { setMsg(t('games.wrong')); sfx.wrong(); return; }
    sfx.correct();
    // Plus la réponse est rapide (peu de tuiles ouvertes), plus le score est élevé.
    const speed = Math.round(((GRID * GRID - opened) / (GRID * GRID)) * 100);
    nextRound(Math.max(20, 40 + speed - (hint ? 20 : 0)));
  };

  const giveUp = () => {
    setMsg(t('games.correctWas', { answer: scene.label[lang] }));
    setOpened(GRID * GRID); setOver(true);
  };

  const rank = useMemo(() => {
    const m = new Map(); order.forEach((tile, i) => m.set(tile, i)); return m;
  }, [order]);

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="chip">{t('games.round', { n: round + 1, total: ROUNDS })}</span><span className="chip"><Star size={14} aria-hidden="true" /> {total}</span>
      </div>
      <div className="reveal">
        <img src={sceneUrl(scene)} alt={over ? scene.label[lang] : ''} style={{ display: 'block', width: '100%' }} />
        <div className="cover" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${GRID}, 1fr)`, gridTemplateRows: `repeat(${GRID}, 1fr)` }}>
          {Array.from({ length: GRID * GRID }, (_, k) => <div key={k} className={`tile ${rank.get(k) < opened ? 'open' : ''}`} />)}
        </div>
      </div>
      {over ? (
        <div style={{ marginTop: 12 }}><p role="status"><strong>{msg}</strong></p><button className="btn" onClick={() => nextRound(0)}>→</button></div>
      ) : (
        <form onSubmit={submit} className="row" style={{ marginTop: 12 }}>
          <input className="field-input" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={t('games.answerPlaceholder')} aria-label={t('games.answerPlaceholder')} autoComplete="off" />
          <button className="btn" type="submit">{t('games.submit')}</button>
          <button className="btn secondary" type="button" onClick={() => setHint(true)}><Lightbulb size={16} aria-hidden="true" /> {t('games.hint')}</button>
          <button className="btn secondary" type="button" onClick={() => setOpened((o) => Math.min(GRID * GRID, o + 4))}>{t('games.reveal')}</button>
          <button className="btn secondary" type="button" onClick={giveUp}>{t('games.skip')}</button>
        </form>
      )}
      {hint && !over && <p className="explain"><Lightbulb size={16} aria-hidden="true" /> {scene.hint[lang]}</p>}
      {msg && !over && <p role="status" style={{ color: 'var(--danger)' }}>{msg}</p>}
    </>
  );
}

export default function GuessGame() {
  const { t } = useTranslation();
  return (
    <GameShell activity="guess" title={t('games.guess')}>
      {(level, onWin, round) => <Board key={`${level}-${round}`} level={level} onWin={onWin} />}
    </GameShell>
  );
}
