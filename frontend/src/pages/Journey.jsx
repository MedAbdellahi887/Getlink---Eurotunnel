import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SceneLoaderFrame } from '../three/SceneLoader';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, ArrowRight, Check, Clapperboard, Flag, Pause, Play, RotateCcw, TrainFront, Users } from 'lucide-react';
import { useJourney } from '../contexts/JourneyContext';
import { useSettings } from '../contexts/SettingsContext';
import { useConn } from '../contexts/ConnectionContext';
import { DEMO_SEC, EVENTS, TOTAL_SEC } from '../data/journey';
import { fmtClock } from '../utils/format';
import { Reveal } from '../effects/Reveal';

const Scene3D = lazy(() => import('../three/Scene3D'));
const EV_ICON = { disturbance: Activity, tunnel: TrainFront, uk: Flag, 'france-return': Flag, 'family-break': Users };

/* ---------- Avant le départ : carte d'embarquement ----------
   Données réelles (LeShuttle) : 35 min en moyenne (35 min 17 s mesurées), 58,44 km de quai à quai,
   140 km/h au maximum, jusqu'à 4 départs par heure. Les horloges suivent l'heure réelle de Paris et de Londres. */
const CROSSING_MIN = 35;
const FACTS = [['time', 35, 0], ['distance', 58.4, 1], ['speed', 140, 0], ['departures', 4, 0]];

function useNow(every = 15000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), every); return () => clearInterval(id); }, [every]);
  return now;
}

function BoardingPass({ onStart, onDemo }) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const lang = i18n.language;
  const clock = (d, timeZone) => d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', timeZone });
  const eta = clock(new Date(now.getTime() + CROSSING_MIN * 60000), 'Europe/London');
  const checks = t('journey.board.checks', { returnObjects: true });
  const [done, setDone] = useState(() => new Set());
  const toggle = (i) => setDone((o) => { const n = new Set(o); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const allDone = done.size === checks.length;

  return (
    <section className="board card" aria-labelledby="board-title">
      <span className="eyebrow">{t('journey.board.kicker')}</span>
      <h2 id="board-title" className="sr-only">{t('journey.board.title')}</h2>
      <div className="board-route">
        <div className="board-end">
          <span className="board-label">{t('journey.board.from')} · FR</span>
          <strong>Coquelles</strong>
          <span className="board-clock mono">{clock(now, 'Europe/Paris')}</span>
          <span className="board-label">{t('journey.board.paris')}</span>
        </div>
        <div className="board-line" aria-hidden="true">
          <span className="board-dur mono">{CROSSING_MIN} min</span>
          <span className="board-rail"><i /><TrainFront size={16} /></span>
        </div>
        <div className="board-end end">
          <span className="board-label">{t('journey.board.to')} · UK</span>
          <strong>Folkestone</strong>
          <span className="board-clock mono">{clock(now, 'Europe/London')}</span>
          <span className="board-label">{t('journey.board.london')}</span>
        </div>
      </div>
      <p className="board-eta">{t('journey.board.eta', { time: eta })}</p>

      <ul className="board-facts">
        {FACTS.map(([k, n, d]) => (
          <li key={k}><strong className="mono">{n.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d })}</strong><span>{t(`journey.board.facts.${k}`)}</span></li>
        ))}
      </ul>

      <div className="board-checks">
        <h3>{allDone ? t('journey.board.checkDone') : t('journey.board.checkTitle')} <span className="muted mono">{done.size}/{checks.length}</span></h3>
        <ul>
          {checks.map((c, i) => (
            <li key={c}>
              <label className={`board-check${done.has(i) ? ' on' : ''}`}>
                <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} />
                <span className="box" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
                <span>{c}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div className="row board-actions">
        <button className="btn big" onClick={onStart}><Play size={18} aria-hidden="true" /> {t('journey.board.start')}</button>
        <button className="btn secondary big" onClick={onDemo}><Clapperboard size={18} aria-hidden="true" /> {t('journey.board.demo')}</button>
      </div>
      <p className="board-source">{t('journey.board.source')}</p>
    </section>
  );
}

export default function Journey() {
  const { t } = useTranslation();
  const j = useJourney();
  const { autoTheme, setAutoTheme, autoLang, setAutoLang } = useSettings();
  const { status: conn } = useConn();
  const [showHistory, setShowHistory] = useState(true);
  const running = j.status === 'running';
  const idleOrDone = j.status === 'idle' || j.status === 'finished';
  const pct = Math.round(j.fraction * 100);

  const at = (e) => (j.mode === 'demo' ? e.demoAtSec / DEMO_SEC : e.atSec / TOTAL_SEC);
  const journey3d = useMemo(() => ({
    progress: j.fraction,
    tunnelAt: at(EVENTS.find((e) => e.id === 'tunnel')),
    ukAt: at(EVENTS.find((e) => e.id === 'uk')),
  }), [j.fraction, j.mode]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="container page">
      <Reveal className="page-head">
        <span className="page-ico" aria-hidden="true"><TrainFront size={26} /></span>
        <h1>{t('journey.title')}</h1>
      </Reveal>

      <div className={j.status === 'idle' ? 'board-wrap' : undefined}>
      {j.status === 'idle' && <BoardingPass onStart={() => j.start('real')} onDemo={() => j.start('demo')} />}
      <div className="journey-stage">
        <Suspense fallback={<SceneLoaderFrame className="journey" />}>
          <Scene3D mode="journey" journey={journey3d} zone={j.zone} shakeKey={j.shaking ? 1 : 0} />
        </Suspense>
        <div className="journey-hud">
          <AnimatePresence mode="wait">
            <motion.div key={j.zone} className="zone-pill glass" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <span className="muted">{t('journey.zone')}</span>
              <strong>{t(`journey.zones.${j.zone}`)}</strong>
            </motion.div>
          </AnimatePresence>
          <div className="hud-chips">
            <span className="chip glass">{t('journey.stage')} : {t(`journey.stages.${j.stage}`)}</span>
            <span className={`conn ${conn} glass`}><span className="dot" aria-hidden="true" /> {t(`conn.${conn}`)}</span>
            {j.mode === 'demo' && j.status !== 'idle' && <span className="chip glass"><Clapperboard size={14} aria-hidden="true" /> {t('journey.modeDemo')}</span>}
          </div>
        </div>
      </div>

      </div>

      {/* Pendant la traversée : la porte vers le Musée du Futur (défi principal), page /musee/ du même site */}
      {(j.status === 'running' || j.status === 'paused') && (
        <a className="time-portal" href="/musee/">
          <span className="time-portal-rings" aria-hidden="true"><i /><i /><i /><i /></span>
          <span className="time-portal-text">
            <span className="time-portal-kicker">{t('journey.portal.kicker')}</span>
            <span className="time-portal-title">{t('journey.portal.title')}</span>
            <span className="time-portal-lead">{t('journey.portal.lead')}</span>
          </span>
          <span className="time-portal-cta">{t('journey.portal.cta')} <ArrowRight size={18} aria-hidden="true" /></span>
        </a>
      )}

      {j.status !== 'idle' && (<>
      <div className="sim-top">
        <div className="card stat"><div className="label">{t('journey.total')}</div><div className="value">35:00</div></div>
        <div className="card stat"><div className="label">{t('journey.elapsed')}</div><div className="value">{fmtClock(j.virtualElapsed)}</div></div>
        <div className="card stat accent"><div className="label">{t('journey.remaining')}</div><div className="value">{fmtClock(j.virtualRemaining)}</div></div>
      </div>

      <div className="card progress-card">
        <div className="track" role="progressbar" aria-label={t('journey.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div className={`bar ${running ? 'live' : ''}`} style={{ transform: `scaleX(${j.fraction})` }} />
          <span className="track-train" style={{ left: `${j.fraction * 100}%` }} aria-hidden="true"><TrainFront size={16} /></span>
        </div>
        <div className="markers" aria-hidden="true">
          {EVENTS.map((e) => {
            const Icon = EV_ICON[e.id];
            const fired = j.fired.includes(e.id);
            return <span key={e.id} className={`marker ${fired ? 'fired' : ''}`} style={{ left: `${at(e) * 100}%` }}><Icon size={14} /></span>;
          })}
        </div>
        <div className="row" style={{ marginTop: 'var(--space-2)' }}>
          {idleOrDone && <button className="btn" onClick={() => j.start('real')}><Play size={16} aria-hidden="true" /> {t('journey.start')}</button>}
          {running && <button className="btn" onClick={j.pause}><Pause size={16} aria-hidden="true" /> {t('journey.pause')}</button>}
          {j.status === 'paused' && <button className="btn" onClick={j.resume}><Play size={16} aria-hidden="true" /> {t('journey.resume')}</button>}
          <button className="btn secondary" onClick={j.reset}><RotateCcw size={16} aria-hidden="true" /> {t('journey.reset')}</button>
          <button className="btn red" onClick={() => j.start('demo')}><Clapperboard size={16} aria-hidden="true" /> {t('journey.demoStart')}</button>
        </div>
        {j.status === 'finished' && <p className="finished-msg"><strong>{t('journey.finished')}</strong></p>}
      </div>
      </>)}

      <div className="card">
        <h2>{t('journey.trigger')}</h2>
        <div className="event-btns">
          {EVENTS.map((e) => {
            const Icon = EV_ICON[e.id];
            return (
              <button key={e.id} className={`btn secondary ${j.fired.includes(e.id) ? 'done' : ''}`} onClick={() => j.fire(e.id, { manual: true })} data-silent>
                <span className="ev-ico" aria-hidden="true"><Icon size={16} /></span> {e.order}. {t(`journey.events.${e.id}.name`)}
              </button>
            );
          })}
        </div>
        <div className="toggles">
          <label className="check"><input type="checkbox" checked={autoTheme} onChange={(e) => setAutoTheme(e.target.checked)} /> {t('settings.autoTheme')}</label>
          <label className="check"><input type="checkbox" checked={autoLang} onChange={(e) => setAutoLang(e.target.checked)} /> {t('settings.autoLang')}</label>
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>{t('journey.history')}</h2>
          <button className="btn secondary small" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>
            {showHistory ? t('journey.hideHistory') : t('journey.showHistory')}
          </button>
        </div>
        {showHistory && (
          <ul className="history">
            {j.history.length === 0 && <li className="muted">{t('journey.emptyHistory')}</li>}
            <AnimatePresence initial={false}>
              {[...j.history].reverse().map((h) => {
                const Icon = EV_ICON[h.id] || Activity;
                return (
                  <motion.li key={`${h.id}-${h.at}`} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}>
                    <span className="ev-ico" aria-hidden="true"><Icon size={16} /></span>
                    <strong>{t(`journey.events.${h.id}.name`)}</strong>
                    <span className="muted">· {new Date(h.at).toLocaleTimeString()}</span>
                    {h.manual && <span className="chip">manual</span>}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}
