import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { MousePointerClick } from 'lucide-react';
import TunnelIllustration from '../components/TunnelIllustration';
import { useSettings } from '../contexts/SettingsContext';
import { sfx } from '../audio/sound';

const prefersReduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Scène 3D interactive. Three.js est chargé à la demande (chunk séparé, précaché pour le hors-ligne) ;
 * l'illustration SVG reste affichée tant que la scène n'est pas prête ou si WebGL est indisponible.
 */
export default function Scene3D({ mode = 'hero', framing, journey, zone, shakeKey, className = '' }) {
  const { t } = useTranslation();
  const { effectiveTheme } = useSettings();
  const host = useRef(null);
  const sceneRef = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | fallback
  const [fact, setFact] = useState(null);
  const [hover, setHover] = useState(null);
  const factIdx = useRef(Math.floor(Math.random() * 6));
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    let cancelled = false;
    let inst = null;
    import('./ChannelScene')
      .then(({ ChannelScene, webglAvailable }) => {
        if (cancelled || !host.current) return;
        if (!webglAvailable()) { setState('fallback'); return; }
        inst = new ChannelScene(host.current, {
          mode,
          framing,
          night: document.documentElement.dataset.theme === 'dark',
          reducedMotion: prefersReduced(),
          sfx,
          onHover: setHover,
          onTrainClick: () => {
            const facts = tRef.current('scene.facts', { returnObjects: true });
            if (!Array.isArray(facts) || !facts.length) return;
            factIdx.current = (factIdx.current + 1) % facts.length;
            setFact({ id: Date.now(), text: facts[factIdx.current] });
          },
        });
        sceneRef.current = inst;
        setState('ready');
      })
      .catch(() => !cancelled && setState('fallback'));
    return () => { cancelled = true; inst?.dispose(); sceneRef.current = null; };
  }, [mode]);

  useEffect(() => { sceneRef.current?.setNight(effectiveTheme === 'dark'); }, [effectiveTheme, state]);
  useEffect(() => { if (journey) sceneRef.current?.setJourney(journey); }, [journey, state]);
  useEffect(() => { sceneRef.current?.setZone(zone); }, [zone, state]);
  useEffect(() => { if (shakeKey) sceneRef.current?.shake(); }, [shakeKey]);

  useEffect(() => {
    if (!fact) return undefined;
    const id = setTimeout(() => setFact(null), 7000);
    return () => clearTimeout(id);
  }, [fact]);

  return (
    <div className={`scene3d ${mode} ${className} ${state}`}>
      <div ref={host} className="scene3d-host" role="img" aria-label={t('scene.label')} />
      {state !== 'ready' && (
        <div className="scene3d-fallback">
          <TunnelIllustration label={t('home.illustration')} />
          {state === 'loading' && <span className="scene3d-loading">{t('scene.loading')}</span>}
        </div>
      )}
      {state === 'ready' && (
        <div className={`scene3d-hint ${hover ? 'active' : ''}`} aria-hidden="true">
          <MousePointerClick size={16} strokeWidth={2} /> {t('scene.hint')}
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
