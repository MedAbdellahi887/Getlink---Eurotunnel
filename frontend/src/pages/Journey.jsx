import { lazy, Suspense, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Clapperboard, Flag, Pause, Play, RotateCcw, TrainFront, Users } from 'lucide-react';
import { useJourney } from '../contexts/JourneyContext';
import { useSettings } from '../contexts/SettingsContext';
import { useConn } from '../contexts/ConnectionContext';
import { DEMO_SEC, EVENTS, TOTAL_SEC } from '../data/journey';
import { fmtClock } from '../utils/format';
import { Reveal } from '../effects/Reveal';

const Scene3D = lazy(() => import('../three/Scene3D'));
const EV_ICON = { disturbance: Activity, tunnel: TrainFront, uk: Flag, 'france-return': Flag, 'family-break': Users };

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

      <div className="journey-stage">
        <Suspense fallback={<div className="scene3d journey loading" />}>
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
