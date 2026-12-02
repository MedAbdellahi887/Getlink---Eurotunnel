import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Brain, Compass, Gamepad2, Home, TrainFront, Clapperboard } from 'lucide-react';
import ConnectionBadge from '../components/ConnectionBadge';
import SettingsPanel from '../components/SettingsPanel';
import Toasts from '../components/Toasts';
import FamilyBreak from '../components/FamilyBreak';
import SoundDirector from '../effects/SoundDirector';
import { useInteractionFX } from '../effects/useInteractionFX';
import { useJourney } from '../contexts/JourneyContext';

const ICONS = { '/': Home, '/journey': TrainFront, '/explore': Compass, '/play': Gamepad2, '/quiz': Brain, '/discover': BookOpen };

export default function Layout({ children }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { shaking, mode, status, fraction, realRemaining } = useJourney();
  useInteractionFX();

  useEffect(() => {
    if (!pathname.startsWith('/discover')) window.scrollTo(0, 0);
  }, [pathname]);

  // Sur l'accueil, l'en-tête reste transparent au-dessus de la scène 3D, puis se fige au défilement.
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const on = () => setAtTop(window.scrollY < 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const links = [
    ['/', t('nav.home'), true],
    ['/journey', t('nav.journey')],
    ['/explore', t('nav.explore')],
    ['/play', t('nav.play')],
    ['/quiz', t('nav.quiz')],
    ['/discover', t('nav.discover')],
  ];
  const section = `/${pathname.split('/')[1]}`;

  return (
    <div className={`app${pathname === '/' && atTop ? ' home-top' : ''}`}>
      <div className="bg-fx" aria-hidden="true"><i /><i /><i /></div>
      <a className="skip" href="#main">{t('app.skip')}</a>
      <header className="header">
        <div className="container">
          <Link to="/" className="brand">
            <span className="brand-mark"><TrainFront aria-hidden="true" strokeWidth={2.2} /></span>
            <span>{t('app.name')}</span>
          </Link>
          <nav className="nav" aria-label="Navigation">
            {links.map(([to, label, end]) => {
              const Icon = ICONS[to];
              const active = end ? pathname === '/' : section === to;
              return (
                <NavLink key={to} to={to} end={end} className={active ? 'active' : ''}>
                  {active && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <Icon size={17} strokeWidth={2.2} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="header-tools">
            <ConnectionBadge />
            <SettingsPanel />
          </div>
        </div>
        {mode === 'demo' && status === 'running' && (
          <div className="demo-strip">
            <div className="container">
              <Clapperboard size={15} aria-hidden="true" /> {t('journey.demoActive')} · {Math.ceil(realRemaining)} s · {Math.round(fraction * 100)}%
            </div>
            <i style={{ transform: `scaleX(${fraction})` }} />
          </div>
        )}
      </header>
      <main id="main" className={shaking ? 'shake' : ''}>
        {children}
      </main>
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <strong>{t('app.name')}</strong>
              <span className="muted">{t('home.footer')}</span>
              <div className="flagbar" aria-hidden="true"><i className="b" /><i className="w" /><i className="r" /></div>
            </div>
            <nav aria-label={t('app.name')}>
              <ul className="footer-links">
                {links.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}
              </ul>
            </nav>
          </div>
          <div className="footer-base mono"><span>FR ⇄ UK</span><span>50,5 km · 35 min</span></div>
        </div>
      </footer>
      <Toasts />
      <FamilyBreak />
      <SoundDirector />
    </div>
  );
}
