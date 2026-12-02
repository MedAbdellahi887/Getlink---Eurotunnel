import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ls } from '../utils/storage';

const Ctx = createContext(null);
export const useSettings = () => useContext(Ctx);

export function SettingsProvider({ children }) {
  const { i18n } = useTranslation();
  const [theme, setThemeState] = useState(() => ls.get('msm.theme', 'system')); // light | dark | system
  const [autoTheme, setAutoThemeState] = useState(() => ls.get('msm.autoTheme', '1') === '1');
  const [autoLang, setAutoLangState] = useState(() => ls.get('msm.autoLang', '1') === '1');
  const [themeOverride, setThemeOverride] = useState(null); // 'dark' pendant le tunnel
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const fn = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  const effectiveTheme = themeOverride || (theme === 'system' ? (systemDark ? 'dark' : 'light') : theme);

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', effectiveTheme === 'dark' ? '#050f1f' : '#0b1f3a');
  }, [effectiveTheme]);

  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  // Choix manuels : mémorisés. Les changements automatiques du voyage ne le sont pas.
  const setTheme = useCallback((v) => {
    setThemeState(v);
    setThemeOverride(null);
    ls.set('msm.theme', v);
  }, []);
  const setLang = useCallback(
    (l) => {
      i18n.changeLanguage(l);
      ls.set('msm.lang', l);
    },
    [i18n]
  );
  const setLangAuto = useCallback((l) => i18n.changeLanguage(l), [i18n]);
  const setAutoTheme = useCallback((v) => {
    setAutoThemeState(v);
    ls.set('msm.autoTheme', v ? '1' : '0');
    if (!v) setThemeOverride(null);
  }, []);
  const setAutoLang = useCallback((v) => {
    setAutoLangState(v);
    ls.set('msm.autoLang', v ? '1' : '0');
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, effectiveTheme, themeOverride, setThemeOverride, autoTheme, setAutoTheme, autoLang, setAutoLang, lang: i18n.language, setLang, setLangAuto }),
    [theme, setTheme, effectiveTheme, themeOverride, autoTheme, setAutoTheme, autoLang, setAutoLang, i18n.language, setLang, setLangAuto]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
