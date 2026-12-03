import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSettings } from './SettingsContext';
import { DEMO_SEC, DEMO_STEPS, EVENTS, TOTAL_SEC } from '../data/journey';
import { ls } from '../utils/storage';
import { sfx } from '../audio/sound';

const Ctx = createContext(null);
export const useJourney = () => useContext(Ctx);

const KEY = 'msm.journey';
const initialState = { mode: 'real', status: 'idle', elapsed: 0, fired: [], history: [], baseLang: null };

const durationOf = (mode) => (mode === 'demo' ? DEMO_SEC : TOTAL_SEC);
const timeOf = (ev, mode) => (mode === 'demo' ? ev.demoAtSec : ev.atSec);

export function JourneyProvider({ children }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { autoTheme, autoLang, setThemeOverride, setLangAuto } = useSettings();

  const [state, setState] = useState(() => {
    const saved = ls.getJson(KEY);
    if (!saved) return initialState;
    // Une traversée en cours est rechargée en pause : rien n'avance pendant que la page est fermée.
    // Sauf au retour du Musée du Futur (/musee/), qui a continué à compter le temps (`handoffAt`).
    const fromMuseum = saved.status === 'running' && saved.handoffAt && Date.now() - saved.handoffAt < 20000;
    const { handoffAt, ...rest } = saved; // eslint-disable-line no-unused-vars
    return { ...initialState, ...rest, status: saved.status === 'running' && !fromMuseum ? 'paused' : saved.status };
  });
  const [toasts, setToasts] = useState([]);
  const [shaking, setShaking] = useState(false);
  const [familyOpen, setFamilyOpen] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const settingsRef = useRef({ autoTheme, autoLang });
  settingsRef.current = { autoTheme, autoLang };
  const demoStepsDone = useRef(new Set());

  useEffect(() => {
    ls.setJson(KEY, state);
  }, [state]);

  const pushToast = useCallback((text, kind = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((l) => [...l.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 6000);
  }, []);
  const dismissToast = useCallback((id) => setToasts((l) => l.filter((x) => x.id !== id)), []);

  // Applique les effets d'un événement (thème, langue, vibration, modale).
  const applyEffects = useCallback(
    (id, { announce = true } = {}) => {
      const { autoTheme: aT, autoLang: aL } = settingsRef.current;
      const key = `journey.events.${id}.msg`;
      sfx.event(id);
      if (id === 'disturbance') {
        setShaking(true);
        setTimeout(() => setShaking(false), 900);
      }
      if (id === 'tunnel' && aT) setThemeOverride('dark');
      if (id === 'uk') {
        setThemeOverride(null); // fin du tunnel
        if (aL) setLangAuto('en');
      }
      if (id === 'france-return' && aL) setLangAuto('fr');
      if (id === 'family-break') setFamilyOpen(true);
      if (announce) {
        // Le message du contrôle britannique est affiché en anglais, comme dans la consigne.
        const lng = id === 'uk' && aL ? 'en' : id === 'france-return' && aL ? 'fr' : undefined;
        pushToast(t(key, lng ? { lng } : undefined), id);
      }
    },
    [pushToast, setLangAuto, setThemeOverride, t]
  );

  const fire = useCallback(
    (id, { manual = false } = {}) => {
      const s = stateRef.current;
      applyEffects(id);
      setState((p) => ({
        ...p,
        fired: p.fired.includes(id) ? p.fired : [...p.fired, id],
        history: [...p.history, { id, at: Date.now(), atSec: Math.round(p.elapsed), manual }],
      }));
      return s;
    },
    [applyEffects]
  );

  // Restaure thème/langue cohérents après un rechargement en cours de traversée.
  useEffect(() => {
    const f = stateRef.current.fired;
    if (stateRef.current.status === 'idle' || stateRef.current.status === 'finished') return;
    if (f.includes('tunnel') && !f.includes('uk') && settingsRef.current.autoTheme) setThemeOverride('dark');
    if (f.includes('uk') && !f.includes('france-return') && settingsRef.current.autoLang) setLangAuto('en');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Horloge : tic régulier basé sur le temps réel écoulé (robuste aux onglets ralentis).
  useEffect(() => {
    if (state.status !== 'running') return undefined;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      const s = stateRef.current;
      if (s.status !== 'running') return;
      const dur = durationOf(s.mode);
      const elapsed = Math.min(dur, s.elapsed + dt);
      const due = EVENTS.filter((e) => !s.fired.includes(e.id) && timeOf(e, s.mode) <= elapsed);
      due.forEach((e) => fire(e.id));
      if (s.mode === 'demo') {
        DEMO_STEPS.forEach((step, i) => {
          if (elapsed >= step.atSec && !demoStepsDone.current.has(i)) {
            demoStepsDone.current.add(i);
            if (step.closeFamily) setFamilyOpen(false);
            navigate(step.to);
          }
        });
      }
      setState((p) => ({ ...p, elapsed, status: elapsed >= dur ? 'finished' : p.status }));
    }, 250);
    return () => clearInterval(timer);
  }, [state.status, fire, navigate]);

  useEffect(() => {
    if (state.status === 'finished') { pushToast(t('journey.finished'), 'done'); sfx.win(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status === 'finished']);

  const start = useCallback(
    (mode = 'real') => {
      demoStepsDone.current = new Set();
      setFamilyOpen(false);
      setThemeOverride(null);
      setState({ ...initialState, mode, status: 'running', baseLang: i18n.language });
      if (mode === 'demo') {
        // La démo part toujours du français pour que le passage FR → EN → FR soit visible.
        if (i18n.language !== 'fr') setLangAuto('fr');
        navigate('/journey');
      }
    },
    [i18n.language, navigate, setThemeOverride]
  );
  const pause = useCallback(() => setState((p) => (p.status === 'running' ? { ...p, status: 'paused' } : p)), []);
  const resume = useCallback(() => setState((p) => (p.status === 'paused' ? { ...p, status: 'running' } : p)), []);
  const reset = useCallback(() => {
    const base = stateRef.current.baseLang;
    demoStepsDone.current = new Set();
    setFamilyOpen(false);
    setThemeOverride(null);
    if (base) setLangAuto(base);
    setState(initialState);
  }, [setLangAuto, setThemeOverride]);

  const dur = durationOf(state.mode);
  const fraction = Math.min(1, state.elapsed / dur);
  // Horloge « virtuelle » sur 35 min, même en démonstration accélérée.
  const virtualElapsed = fraction * TOTAL_SEC;
  const f = state.fired;

  const { stage, zone } = useMemo(() => {
    if (state.status === 'idle') return { stage: 'boarding', zone: 'france' };
    if (state.status === 'finished') return { stage: 'arrived', zone: 'france' };
    if (f.includes('family-break')) return { stage: 'break', zone: 'france' };
    if (f.includes('france-return')) return { stage: 'back', zone: 'france' };
    if (f.includes('uk')) return { stage: 'uk', zone: 'uk' };
    if (f.includes('tunnel')) return { stage: 'tunnel', zone: 'tunnel' };
    return { stage: 'departure', zone: 'france' };
  }, [f, state.status]);

  const value = useMemo(
    () => ({
      ...state, fraction, virtualElapsed, virtualRemaining: TOTAL_SEC - virtualElapsed, realRemaining: dur - state.elapsed,
      stage, zone, shaking, toasts, dismissToast, familyOpen, setFamilyOpen, start, pause, resume, reset, fire,
    }),
    [state, fraction, virtualElapsed, dur, stage, zone, shaking, toasts, dismissToast, familyOpen, start, pause, resume, reset, fire]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
