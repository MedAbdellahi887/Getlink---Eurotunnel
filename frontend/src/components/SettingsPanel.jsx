import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../contexts/SettingsContext';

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

  return (
    <div className="settings" ref={ref}>
      <button className="btn secondary small" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        <span aria-hidden="true">⚙️</span> {s.lang.toUpperCase()} · {t(`settings.${s.effectiveTheme === 'dark' ? 'dark' : 'light'}`)}
      </button>
      {open && (
        <div className="card popover" role="dialog" aria-label={t('settings.language')}>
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
        </div>
      )}
    </div>
  );
}
