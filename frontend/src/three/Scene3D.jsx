import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { MousePointerClick } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { sfx } from '../audio/sound';
import { QUAKE_EVENT } from '../effects/useShake';
import SceneLoader from './SceneLoader';

const prefersReduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Scène 3D interactive. Three.js est chargé à la demande (chunk séparé, précaché pour le hors-ligne) ;
 * pendant le chargement (ou sans WebGL) on ne voit que le dégradé ciel / mer du conteneur, jamais une image d'une autre version.
 */
/** Prévient l'écran d'accueil (index.html) que la scène 3D est prête ou ne viendra pas. */
function signalReady() {
  window.dispatchEvent(new Event('msm:scene-ready'));
}

/* Scènes mises de côté quand on quitte une page (clé : mode + cadrage). Au retour, la même scène est
   rebranchée au lieu d'être reconstruite : c'est ce qui rendait l'arrivée sur l'accueil saccadée.
   Trois au plus en réserve (accueil + traversée), pour ménager la mémoire graphique. */
const parked = new Map();
const MAX_PARKED = 3; // accueil (2 scènes) + traversée
function parkScene(key, inst) {
  inst.park();
  parked.get(key)?.dispose();
  parked.delete(key);
  parked.set(key, inst);
  while (parked.size > MAX_PARKED) {
    const [oldKey, old] = parked.entries().next().value;
    parked.delete(oldKey);
    old.dispose();
  }
}

/* Première construction : après l'animation d'entrée de la page, quand le navigateur souffle,
   d'abord celle qui est à l'écran, les autres un peu plus tard. La page glisse d'abord, la 3D arrive ensuite en fondu. */
const ENTER_MS = 650; // sortie (0,16 s) + entrée (0,42 s) de la page, voir App.jsx
function whenSettled(el, signal) {
  return new Promise((resolve) => {
    let near = false;
    let calm = false;
    const go = () => near && calm && !signal.aborted && resolve();
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; io.disconnect(); go(); } }, { rootMargin: '50% 0px' });
    io.observe(el);
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
    const timer = setTimeout(() => idle(() => { calm = true; go(); }, { timeout: 400 }), ENTER_MS);
    // Hors écran (chapitres plus bas sur l'accueil) : construite quand même dans un moment calme,
    // pour ne pas tomber en plein défilement.
    const later = setTimeout(() => idle(() => { near = true; go(); }, { timeout: 2000 }), ENTER_MS * 4);
    signal.addEventListener('abort', () => { io.disconnect(); clearTimeout(timer); clearTimeout(later); });
  });
}

export default function Scene3D({ mode = 'hero', framing, journey, zone, shakeKey, className = '' }) {
  const { t } = useTranslation();
  const { effectiveTheme } = useSettings();
  const host = useRef(null);
  const sceneRef = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | fallback
  const [live, setLive] = useState(false); // modèles chargés et dessinés : la scène apparaît en fondu
  const [progress, setProgress] = useState({ p: 0.04, n: 0, total: 6 });
  const [fact, setFact] = useState(null);
  const [hover, setHover] = useState(null);
  const factIdx = useRef(Math.floor(Math.random() * 6));
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    let cancelled = false;
    let inst = null;
    const abort = new AbortController();
    const key = `${mode}:${framing || ''}`;
    const callbacks = {
      onHover: setHover,
      onProgress: (p, n, total) => { if (!cancelled) setProgress((o) => ({ p: Math.max(o.p, p), n: n ?? o.n, total: total ?? o.total })); },
      onReady: () => { if (!cancelled) { setLive(true); signalReady(); } },
      onTrainClick: () => {
        const facts = tRef.current('scene.facts', { returnObjects: true });
        if (!Array.isArray(facts) || !facts.length) return;
        factIdx.current = (factIdx.current + 1) % facts.length;
        setFact({ id: Date.now(), text: facts[factIdx.current] });
      },
    };
    // Retour sur une page déjà visitée : la scène en réserve est rebranchée telle quelle.
    const kept = parked.get(key);
    if (kept && host.current) {
      parked.delete(key);
      inst = kept;
      inst.attach(host.current, callbacks);
      sceneRef.current = inst;
      setState('ready');
      return () => { cancelled = true; sceneRef.current = null; parkScene(key, inst); };
    }
    Promise.all([import('./ChannelScene'), whenSettled(host.current, abort.signal)])
      .then(([{ ChannelScene, webglAvailable }]) => {
        if (cancelled || !host.current) return;
        if (!webglAvailable()) { setState('fallback'); signalReady(); return; }
        inst = new ChannelScene(host.current, {
          mode,
          framing,
          night: document.documentElement.dataset.theme === 'dark',
          reducedMotion: prefersReduced(),
          sfx,
          ...callbacks,
        });
        sceneRef.current = inst;
        window.msmSplash?.progress(0.7); // moteur 3D prêt, modèles en cours de chargement
        setState('ready');
      })
      .catch(() => { if (!cancelled) { setState('fallback'); signalReady(); } });
    return () => {
      cancelled = true;
      abort.abort();
      sceneRef.current = null;
      if (inst) parkScene(key, inst);
    };
  }, [mode, framing]);

  useEffect(() => { sceneRef.current?.setNight(effectiveTheme === 'dark'); }, [effectiveTheme, state]);
  useEffect(() => { if (journey) sceneRef.current?.setJourney(journey); }, [journey, state]);
  useEffect(() => { sceneRef.current?.setZone(zone); }, [zone, state]);
  useEffect(() => { if (shakeKey) sceneRef.current?.shake(); }, [shakeKey]);
  useEffect(() => {
    const on = (e) => sceneRef.current?.quake(e.detail?.strength ?? 1);
    window.addEventListener(QUAKE_EVENT, on);
    return () => window.removeEventListener(QUAKE_EVENT, on);
  }, []);

  useEffect(() => {
    if (!fact) return undefined;
    const id = setTimeout(() => setFact(null), 7000);
    return () => clearTimeout(id);
  }, [fact]);

  return (
    <div className={`scene3d ${mode} ${className} ${state}${live ? ' live' : ''}`}>
      <div ref={host} className="scene3d-host" role="img" aria-label={t('scene.label')} />
      <AnimatePresence>
        {!live && state !== 'fallback' && (
          <motion.div key="loader" className="scene3d-loader" role="status" aria-label={t('scene.loading')}
            initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.15, duration: 0.3 } }} exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.35 } }}>
            <SceneLoader progress={progress} />
          </motion.div>
        )}
      </AnimatePresence>
      {live && (
        <div className={`scene3d-hint ${hover ? 'active' : ''}`} aria-hidden="true">
          <MousePointerClick size={16} strokeWidth={2} /> <span className="hint-long">{t('scene.hint')}</span><span className="hint-short">{t('scene.hintTouch')}</span>
        </div>
      )}
      <AnimatePresence>
        {fact && (
          <motion.div
            key={fact.id}
            className="scene3d-fact"
            role="status"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          >
            {fact.text}
            <button onClick={() => setFact(null)} aria-label={t('common.close')}>×</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
