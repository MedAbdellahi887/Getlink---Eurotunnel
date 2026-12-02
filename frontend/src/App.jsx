import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Layout from './layouts/Layout';
import Home from './pages/Home';
import Journey from './pages/Journey';
import Explore from './pages/Explore';
import NotFound from './pages/NotFound';

// Pages lourdes chargées à la demande ; elles sont toutes précachées par le service worker.
const Play = lazy(() => import('./pages/Play'));
const Quiz = lazy(() => import('./pages/Quiz'));
const Discover = lazy(() => import('./pages/Discover'));

export default function App() {
  const { t } = useTranslation();
  return (
    <Layout>
      <Suspense fallback={<p className="container page muted">{t('common.loading')}</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/journey" element={<Journey />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/play/*" element={<Play />} />
          <Route path="/quiz/*" element={<Quiz />} />
          <Route path="/discover/*" element={<Discover />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
