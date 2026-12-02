import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Layout from './layouts/Layout';
import Home from './pages/Home';
import Journey from './pages/Journey';
import Explore from './pages/Explore';
import NotFound from './pages/NotFound';

// Pages lourdes chargées à la demande ; elles sont toutes précachées par le service worker.
const Play = lazy(() => import('./pages/Play'));
const Quiz = lazy(() => import('./pages/Quiz'));
const Discover = lazy(() => import('./pages/Discover'));

// Transition de page : valeurs d'animation (framer-motion), pas des tokens CSS.
const BLUR_IN = 'blur(4px)'; // ds-allow-hardcode
const BLUR_OUT = 'blur(0px)'; // ds-allow-hardcode

export default function App() {
  const { t } = useTranslation();
  const location = useLocation();
  const reduce = useReducedMotion();
  // Une transition par section : naviguer à l'intérieur d'un jeu ou d'un quiz ne rejoue pas l'animation.
  const section = location.pathname.split('/')[1] || 'home';
  return (
    <Layout>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={section}
          initial={reduce ? false : { opacity: 0, y: 14, filter: BLUR_IN }}
          animate={{ opacity: 1, y: 0, filter: BLUR_OUT }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, filter: BLUR_IN }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <Suspense fallback={<p className="container page muted">{t('common.loading')}</p>}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/journey" element={<Journey />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/play/*" element={<Play />} />
              <Route path="/quiz/*" element={<Quiz />} />
              <Route path="/discover/*" element={<Discover />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}
