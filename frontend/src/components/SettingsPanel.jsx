import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Settings2, Sun, Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { sfx, unlock } from '../audio/sound';
import { motionNeedsPermission, quake, requestMotionPermission } from '../effects/useShake';

export default function SettingsPanel() {
  const { t } = useTranslation();
  const s = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const dark = s.effectiveTheme === 'dark';
  const toggleSound = () => { unlock(); s.setSoundOn(!s.soundOn); };

  return (
    <div className="settings" ref={ref}>
      <button className="icon-btn" onClick={toggleSound} aria-pressed={s.soundOn} aria-label={t('settings.sound')} title={t('settings.sound')}>
        {s.soundOn ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
      </button>
      <button className="btn secondary small" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        <Settings2 size={16} aria-hidden="true" /> {s.lang.toUpperCase()}
        {dark ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
        <span className="sr-only">{t('settings.settings')}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="card popover glass"
            role="dialog"
            aria-label={t('settings.settings')}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
          >
            <div className="field">
              <div className="muted"><strong>{t('settings.language')}</strong></div>
              <div className="seg" role="group" aria-label={t('settings.language')}>
                {['fr', 'en'].map((l) => (
                  <button key={l} aria-pressed={s.lang === l} onClick={() => s.setLang(l)}>{l === 'fr' ? 'Français' : 'English'}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <div className="muted"><strong>{t('settings.theme')}</strong></div>
              <div className="seg" role="group" aria-label={t('settings.theme')}>
                {['light', 'dark', 'system'].map((v) => (
                  <button key={v} aria-pressed={s.theme === v && !s.themeOverride} onClick={() => s.setTheme(v)}>{t(`settings.${v}`)}</button>
                ))}
              </div>
            </div>
            <label className="check"><input type="checkbox" checked={s.autoTheme} onChange={(e) => s.setAutoTheme(e.target.checked)} /> {t('settings.autoTheme')}</label>
            <label className="check"><input type="checkbox" checked={s.autoLang} onChange={(e) => s.setAutoLang(e.target.checked)} /> {t('settings.autoLang')}</label>
            <label className="check">
              <input
                type="checkbox" checked={s.shakeOn}
                onChange={async (e) => {
                  const on = e.target.checked;
                  if (on && motionNeedsPermission() && (await requestMotionPermission()) !== 'granted') return;
                  s.setShakeOn(on);
                  if (on) quake(0.6); // aperçu immédiat
                }}
              /> {t('settings.shake')}
            </label>
            {s.shakeOn && motionNeedsPermission() && (
              <button className="btn secondary small" onClick={() => requestMotionPermission().then((r) => r === 'granted' && quake(0.6))}>{t('settings.shakeAllow')}</button>
            )}
            <hr className="sep" />
            <label className="check"><input type="checkbox" checked={s.soundOn} onChange={(e) => { unlock(); s.setSoundOn(e.target.checked); }} /> {t('settings.sound')}</label>
            <label className="check"><input type="checkbox" checked={s.ambientOn} disabled={!s.soundOn} onChange={(e) => s.setAmbientOn(e.target.checked)} /> {t('settings.ambient')}</label>
            <label className="range">
              <span className="muted"><strong>{t('settings.volume')}</strong> · {Math.round(s.volume * 100)}%</span>
              <input
                type="range" min="0" max="1" step="0.05" value={s.volume} disabled={!s.soundOn}
                onChange={(e) => s.setVolume(Number(e.target.value))}
                onPointerUp={() => sfx.correct()}
              />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
