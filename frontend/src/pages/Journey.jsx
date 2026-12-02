import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useJourney } from '../contexts/JourneyContext';
import { useSettings } from '../contexts/SettingsContext';
import { useConn } from '../contexts/ConnectionContext';
import { DEMO_SEC, EVENTS, TOTAL_SEC } from '../data/journey';
import { fmtClock } from '../utils/format';

export default function Journey() {
  const { t } = useTranslation();
  const j = useJourney();
  const { autoTheme, setAutoTheme, autoLang, setAutoLang } = useSettings();
  const { status: conn } = useConn();
  const [showHistory, setShowHistory] = useState(true);
  const running = j.status === 'running';
  const idleOrDone = j.status === 'idle' || j.status === 'finished';
  const pct = Math.round(j.fraction * 100);

  return (
    <div className="container page">
      <h1>🚆 {t('journey.title')}</h1>

      <div className="card zonebanner" style={{ marginBottom: 16 }}>
        <span className="chip">{t('journey.zone')}</span>
        <span className="big">{t(`journey.zones.${j.zone}`)}</span>
        <span className="chip">{t('journey.stage')} : {t(`journey.stages.${j.stage}`)}</span>
        <span className={`conn ${conn}`}><span className="dot" aria-hidden="true" /> {t(`conn.${conn}`)}</span>
        {j.mode === 'demo' && j.status !== 'idle' && <span className="chip">🎬 {t('journey.modeDemo')}</span>}
      </div>

      <div className="sim-top">
        <div className="card stat"><div className="label">{t('journey.total')}</div><div className="value">35:00</div></div>
        <div className="card stat"><div className="label">{t('journey.elapsed')}</div><div className="value">{fmtClock(j.virtualElapsed)}</div></div>
        <div className="card stat"><div className="label">{t('journey.remaining')}</div><div className="value">{fmtClock(j.virtualRemaining)}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="track" role="progressbar" aria-label={t('journey.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div className="bar" style={{ width: `${pct}%` }} />
        </div>
        <div className="markers" aria-hidden="true">
          {EVENTS.map((e) => {
            const at = j.mode === 'demo' ? e.demoAtSec / DEMO_SEC : e.atSec / TOTAL_SEC;
            return <span key={e.id} style={{ left: `${at * 100}%`, opacity: j.fired.includes(e.id) ? 1 : 0.4 }}>{e.icon}</span>;
          })}
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          {idleOrDone && <button className="btn" onClick={() => j.start('real')}>▶ {t('journey.start')}</button>}
          {running && <button className="btn" onClick={j.pause}>⏸ {t('journey.pause')}</button>}
          {j.status === 'paused' && <button className="btn" onClick={j.resume}>▶ {t('journey.resume')}</button>}
          <button className="btn secondary" onClick={j.reset}>↺ {t('journey.reset')}</button>
          <button className="btn red" onClick={() => j.start('demo')}>🎬 {t('journey.demoStart')}</button>
        </div>
        {j.status === 'finished' && <p style={{ marginTop: 12 }}><strong>{t('journey.finished')}</strong></p>}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>{t('journey.trigger')}</h2>
        <div className="event-btns">
          {EVENTS.map((e) => (
            <button key={e.id} className={`btn secondary ${j.fired.includes(e.id) ? 'done' : ''}`} onClick={() => j.fire(e.id, { manual: true })}>
              <span aria-hidden="true">{e.icon}</span> {e.order}. {t(`journey.events.${e.id}.name`)}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 14 }}>
          <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={autoTheme} onChange={(e) => setAutoTheme(e.target.checked)} style={{ width: 20, height: 20 }} /> {t('settings.autoTheme')}</label>
          <label className="row" style={{ gap: 8, marginTop: 6 }}><input type="checkbox" checked={autoLang} onChange={(e) => setAutoLang(e.target.checked)} style={{ width: 20, height: 20 }} /> {t('settings.autoLang')}</label>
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
          <ul className="history" style={{ marginTop: 12 }}>
            {j.history.length === 0 && <li className="muted">{t('journey.emptyHistory')}</li>}
            {[...j.history].reverse().map((h, i) => (
              <li key={`${h.id}-${h.at}-${i}`}>
                <span aria-hidden="true">{EVENTS.find((e) => e.id === h.id)?.icon}</span>
                <strong>{t(`journey.events.${h.id}.name`)}</strong>
                <span className="muted">· {new Date(h.at).toLocaleTimeString()}</span>
                {h.manual && <span className="chip">manual</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
