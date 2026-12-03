import { lazy, Suspense, useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Layout from './layouts/Layout';
import Home from './pages/Home';
import Journey from './pages/Journey';
import Explore from './pages/Explore';
import NotFound from './pages/NotFound';

// Pages lourdes chargées à la demande, puis préchargées dès que le navigateur est libre :
// au premier clic elles sont déjà là, plus de « Chargement… » entre deux pages.
const loaders = {
  play: () => import('./pages/Play'),
  quiz: () => import('./pages/Quiz'),
  discover: () => import('./pages/Discover'),
  library: () => import('./pages/Library'),
};
const Play = lazy(loaders.play);
const Quiz = lazy(loaders.quiz);
const Discover = lazy(loaders.discover);
const Library = lazy(loaders.library);

// Ordre du menu : sert à savoir dans quel sens on « voyage » (vers la droite = vers l'Angleterre).
const ORDER = ['home', 'journey', 'explore', 'play', 'quiz', 'discover', 'library'];

/* Transition de page (valeurs framer-motion, alignées sur les jetons transitions.dev) :
   sortie courte et discrète, entrée plus longue qui glisse dans le sens du trajet.
   Seulement opacité + transform : pas de flou plein écran, fluide même avec la scène 3D. */
const EASE_OUT = [0.22, 1, 0.36, 1]; // --ease-smooth-out
const EASE_IN = [0.4, 0, 1, 1];
const SHIFT = 28; // ds-allow-hardcode : distance de glissement (px)
const page = {
  initial: (d) => ({ opacity: 0, x: d * SHIFT, y: d ? 0 : 10 }),
  animate: { opacity: 1, x: 0, y: 0, transition: { duration: 0.42, ease: EASE_OUT } },
  exit: (d) => ({ opacity: 0, x: d * -SHIFT * 0.5, y: d ? 0 : -6, transition: { duration: 0.16, ease: EASE_IN } }),
};
const fade = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.12 } } };

export default function App() {
  const { t } = useTranslation();
  const location = useLocation();
  const reduce = useReducedMotion();
  // Une transition par section : naviguer à l'intérieur d'un jeu ou d'un quiz ne rejoue pas l'animation.
  const section = location.pathname.split('/')[1] || 'home';

  // Sens du déplacement par rapport à la section précédente (-1, 0 ou 1).
  const prev = useRef(section);
  const dir = useRef(0);
  const crossings = useRef(0);
  if (prev.current !== section) {
    const a = ORDER.indexOf(prev.current);
    const b = ORDER.indexOf(section);
    dir.current = a < 0 || b < 0 ? 0 : Math.sign(b - a);
    crossings.current += 1;
    prev.current = section;
  }

  useEffect(() => {
    const warm = () => Object.values(loaders).forEach((load) => load().catch(() => {}));
    const id = window.requestIdleCallback ? requestIdleCallback(warm, { timeout: 4000 }) : setTimeout(warm, 2500);
    return () => (window.cancelIdleCallback ? cancelIdleCallback(id) : clearTimeout(id));
  }, []);

  // On remonte en haut quand l'ancienne page a fini de partir (pas de saut visible pendant la sortie).
  const toTop = () => { if (!location.pathname.startsWith('/discover/')) window.scrollTo(0, 0); };

  return (
    <Layout>
      {/* Barre de trajet : traverse l'écran à chaque changement de page, FR → UK ou UK → FR selon le sens. */}
      {!reduce && crossings.current > 0 && (
        <span key={crossings.current} className={`route-bar${dir.current < 0 ? ' back' : ''}`} aria-hidden="true" />
      )}
      <AnimatePresence mode="wait" initial={false} custom={dir.current} onExitComplete={toTop}>
        <motion.div key={section} className="route" custom={dir.current} variants={reduce ? fade : page} initial="initial" animate="animate" exit="exit">
          <Suspense fallback={<p className="container page muted">{t('common.loading')}</p>}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/journey" element={<Journey />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/play/*" element={<Play />} />
              <Route path="/quiz/*" element={<Quiz />} />
              <Route path="/discover/*" element={<Discover />} />
              <Route path="/library/*" element={<Library />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}
