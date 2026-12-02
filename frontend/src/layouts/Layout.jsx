import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import ConnectionBadge from '../components/ConnectionBadge';
import SettingsPanel from '../components/SettingsPanel';
import Toasts from '../components/Toasts';
import FamilyBreak from '../components/FamilyBreak';
import { useJourney } from '../contexts/JourneyContext';

export default function Layout({ children }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { shaking, mode, status, fraction, realRemaining } = useJourney();

  useEffect(() => {
    if (!pathname.startsWith('/discover')) window.scrollTo(0, 0);
  }, [pathname]);

  const links = [
    ['/', t('nav.home'), true],
    ['/journey', t('nav.journey')],
    ['/explore', t('nav.explore')],
    ['/play', t('nav.play')],
    ['/quiz', t('nav.quiz')],
    ['/discover', t('nav.discover')],
  ];

  return (
    <div>
      <a className="skip" href="#main">{t('app.skip')}</a>
      <header className="header">
        <div className="container">
          <Link to="/" className="brand"><img src="/icons/icon.svg" alt="" /> <span>{t('app.name')}</span></Link>
          <nav className="nav" aria-label="Navigation">
            {links.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
            ))}
          </nav>
          <ConnectionBadge />
          <SettingsPanel />
        </div>
        {mode === 'demo' && status === 'running' && (
          <div className="container muted" style={{ fontSize: '0.85rem', paddingBottom: 6 }}>
            🎬 {t('journey.demoActive')} · {Math.ceil(realRemaining)} s · {Math.round(fraction * 100)}%
          </div>
        )}
      </header>
      <main id="main" className={shaking ? 'shake' : ''}>{children}</main>
      <Toasts />
      <FamilyBreak />
    </div>
  );
}
