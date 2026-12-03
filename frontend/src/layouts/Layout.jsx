import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, Home, TrainFront, Clapperboard } from 'lucide-react';
import ConnectionBadge from '../components/ConnectionBadge';
import Logo from '../components/Logo';
import SettingsPanel from '../components/SettingsPanel';
import Toasts from '../components/Toasts';
import FamilyBreak from '../components/FamilyBreak';
import SoundDirector from '../effects/SoundDirector';
import { useInteractionFX } from '../effects/useInteractionFX';
import { QUAKE_EVENT, useShake } from '../effects/useShake';
import { sfx } from '../audio/sound';
import { useSettings } from '../contexts/SettingsContext';
import { useJourney } from '../contexts/JourneyContext';

const ICONS = { '/': Home, '/journey': TrainFront, '/explore': Compass };
/** Mini-jeux, quiz et documentaires vivent dans Explorer : le menu y reste allumé. */
const IN_EXPLORE = ['/play', '/quiz', '/discover', '/library'];

/** « Mission sous la Manche » → « Mission » appuyé + le reste plus léger (même texte, même nom accessible). */
function wordmark(name) {
  const [first, ...rest] = name.split(' ');
  return rest.length ? <><b>{first}</b> {rest.join(' ')}</> : name;
}

export default function Layout({ children }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { shaking, mode, status, fraction, realRemaining } = useJourney();
  useInteractionFX();
  const { shakeOn } = useSettings();
  useShake(shakeOn);

  // Secousse : toute l'interface tremble, avec grondement et vibration (Android).
  const [quaking, setQuaking] = useState(0);
  useEffect(() => {
    let timer = 0;
    const on = (e) => {
      const k = e.detail?.strength ?? 1;
      sfx.quake?.(k);
      navigator.vibrate?.([90, 40, 140, 40, 70]);
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      setQuaking(0);
      requestAnimationFrame(() => setQuaking(k > 0.66 ? 2 : 1));
      clearTimeout(timer);
      timer = setTimeout(() => setQuaking(0), 1100);
    };
    window.addEventListener(QUAKE_EVENT, on);
    return () => { window.removeEventListener(QUAKE_EVENT, on); clearTimeout(timer); };
  }, []);

  // Entre deux sections, App remonte en haut à la fin de la sortie ; ici, seulement à l'intérieur d'une section.
  const lastSection = useRef(pathname.split('/')[1]);
  useEffect(() => {
    const sec = pathname.split('/')[1];
    if (sec === lastSection.current && !pathname.startsWith('/discover')) window.scrollTo(0, 0);
    lastSection.current = sec;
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
  ];
  const footerLinks = [
    ...links,
    ['/play', t('nav.play')],
    ['/quiz', t('nav.quiz')],
    ['/library', t('nav.library')],
    ['/discover', t('nav.discover')],
  ];
  const raw = `/${pathname.split('/')[1]}`;
  const section = IN_EXPLORE.includes(raw) ? '/explore' : raw;

  return (
    <div className={`app${pathname === '/' && atTop ? ' home-top' : ''}${quaking ? ` quake q${quaking}` : ''}`}>
      <div className="bg-fx" aria-hidden="true" />
      <a className="skip" href="#main">{t('app.skip')}</a>
      <header className="header">
        <div className="container">
          <Link to="/" className="brand">
            <span className="brand-mark"><Logo /></span>
            <span className="brand-word">{wordmark(t('app.name'))}</span>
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
                {footerLinks.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}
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
