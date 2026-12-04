import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SceneLoaderFrame } from '../three/SceneLoader';
import { useInView, useMotionValueEvent, useScroll } from 'framer-motion';
import { ArrowRight, Clapperboard, Landmark, TrainFront, Wifi, WifiOff } from 'lucide-react';
import { useJourney } from '../contexts/JourneyContext';
import { useConn } from '../contexts/ConnectionContext';

const Scene3D = lazy(() => import('../three/Scene3D'));

/* Compteur kilométrique : chaque chiffre est une bande 0-9 répétée trois fois.
   Au repos, la bande affiche le vrai chiffre ; à l'entrée à l'écran elle fait un tour
   (deux tours pour le chiffre de droite) et se pose de nouveau sur la valeur réelle. */
function Odometer({ value }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const chars = [...value];
  const digitIdx = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0);
  const last = digitIdx[digitIdx.length - 1];
  return (
    <span ref={ref} className="roll" aria-label={value} role="img">
      {chars.map((c, i) => {
        if (!/\d/.test(c)) return <span key={i} aria-hidden="true">{c}</span>;
        const d = Number(c);
        const order = digitIdx.indexOf(i);
        return (
          <span key={i} aria-hidden="true" className={`odo${seen ? ' go' : ''}`}>
            <span style={{ '--from': i === last ? d : d + 10, '--to': d + 20, '--d': `${order * 0.08}s` }}>
              {Array.from({ length: 30 }, (_, k) => <span key={k} className={k === d + 20 ? 'cur' : undefined}>{k % 10}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/* Moment « chapitres épinglés » : la scène 3D reste à l'écran et le train avance d'une étape à l'autre. */
const STEP_PROGRESS = [0.06, 0.5, 0.94];
const STEP_ZONE = ['france', 'tunnel', 'uk'];

function Chapters() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const [within, setWithin] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    const s = Math.min(2, Math.max(0, Math.floor(p * 3)));
    setStep(s);
    setWithin(Math.min(1, Math.max(0, p * 3 - s)));
  });
  const steps = t('home.chapters.steps', { returnObjects: true });
  const journey = useMemo(() => ({ progress: STEP_PROGRESS[step], tunnelAt: 0.2, ukAt: 0.8 }), [step]);

  const go = (i) => {
    const el = ref.current;
    const pinned = el && el.offsetHeight > window.innerHeight * 1.2;
    if (!pinned) { setStep(i); return; }
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + span * ((i + 0.5) / 3), behavior: 'smooth' });
  };

  return (
    <section ref={ref} className="chapters" aria-labelledby="chapters-title">
      <div className="chapters-pin">
        <div className="container chapters-grid">
          <div>
            <div className="section-head">
              <span className="eyebrow">{t('home.chapters.kicker')}</span>
              <h2 id="chapters-title">{t('home.chapters.title')}</h2>
            </div>
            <ol className="steps">
              {steps.map((s, i) => (
                <li key={s.tag} className={`step${i === step ? ' on' : ''}`}>
                  <button type="button" onClick={() => go(i)} aria-expanded={i === step} data-silent>
                    <span className="num">0{i + 1}</span>
                    <h3>{s.h}</h3>
                    <span className="tag">{s.tag}</span>
                    <span className="step-body"><p>{s.p}</p></span>
                  </button>
                  <div className="step-bar" aria-hidden="true"><i style={{ '--p': i === step ? within : 0 }} /></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="chapters-frame">
            <Suspense fallback={<SceneLoaderFrame className="journey" />}>
              <Scene3D mode="journey" framing="story" journey={journey} zone={STEP_ZONE[step]} />
            </Suspense>
            <span className="frame-label mono" aria-live="polite">
              <span className="dot" aria-hidden="true" />
              <span key={step} className="t-swap">{t('home.chapters.step', { n: step + 1 })} · {steps[step].tag}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Cartes d'activité : un fragment d'interface en boucle, relancé au survol. */
function Activity({ to, title, text, more, children }) {
  const [k, setK] = useState(0);
  return (
    <Link to={to} className="act" onMouseEnter={() => setK((v) => v + 1)}>
      <div className="act-vis" aria-hidden="true" key={k}>{children}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="act-more">{more} <ArrowRight size={18} aria-hidden="true" /></span>
    </Link>
  );
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { start, status } = useJourney();
  const { status: conn } = useConn();

  const begin = () => {
    if (status === 'idle' || status === 'finished') start('real');
    navigate('/journey');
  };
  const demo = () => { start('demo'); navigate('/journey'); };

  const fmt = (n, d) => n.toLocaleString(i18n.language, { minimumFractionDigits: d, maximumFractionDigits: d });
  // Chiffres vérifiés : LeShuttle / Eurotunnel (tunnel, vitesse, départs) et Getlink, résultats annuels 2025 (trafic).
  const stats = [[50.5, 1, 'length'], [38, 0, 'undersea'], [35, 0, 'minutes'], [140, 0, 'speed']];
  const traffic = [[2234093, 0, 'cars'], [1163124, 0, 'trucks'], [11814753, 0, 'eurostar'], [4, 0, 'departures']];

  return (
    <>
      <section className="hero-3d" aria-labelledby="hero-title">
        <Suspense fallback={<SceneLoaderFrame className="hero" />}>
          <Scene3D mode="hero" />
        </Suspense>
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-overlay container">
          <div className="hero-copy t-stagger" data-enter>
            <div className="kicker" style={{ '--i': 0 }}><span className="pulse-dot" aria-hidden="true" />{t('home.kicker')}</div>
            <h1 id="hero-title" className="title-gradient" style={{ '--i': 1 }}>{t('home.title')}</h1>
            <p className="lead" style={{ '--i': 2 }}>{t('home.lead')}</p>
            <div className="row hero-actions" style={{ '--i': 3 }}>
              <button className="btn big" onClick={begin}><TrainFront size={20} aria-hidden="true" /> {t('home.start')}</button>
              <button className="btn secondary big" onClick={demo}><Clapperboard size={18} aria-hidden="true" /> {t('home.demo')}</button>
            </div>
            <p className="note" style={{ '--i': 4 }}>
              {conn === 'offline' ? <WifiOff size={16} aria-hidden="true" /> : <Wifi size={16} aria-hidden="true" />} {t('home.offlineNote')}
            </p>
          </div>
        </div>
      </section>

      <Chapters />

      <section className="screen figures" aria-labelledby="figures-title">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t('home.figuresKicker')}</span>
            <h2 id="figures-title">{t('home.statsTitle')}</h2>
          </div>
          <div className="figures-grid">
            {stats.map(([n, d, k]) => (
              <div key={k} className="figure">
                <Odometer value={fmt(n, d)} />
                <span className="label">{t(`home.stats.${k}`)}</span>
              </div>
            ))}
          </div>
          <h3 className="figures-sub">{t('home.trafficTitle')}</h3>
          <div className="figures-grid traffic">
            {traffic.map(([n, d, k]) => (
              <div key={k} className="figure">
                <Odometer value={fmt(n, d)} />
                <span className="label">{t(`home.traffic.${k}`)}</span>
              </div>
            ))}
          </div>
          <p className="figures-source">{t('home.sources')}</p>
        </div>
      </section>

      <section className="screen" aria-labelledby="acts-title">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t('home.activities.kicker')}</span>
            <h2 id="acts-title">{t('home.activities.title')}</h2>
          </div>
          <div className="acts">
            <Activity to="/journey" title={t('home.f1')} text={t('home.f1d')} more={t('home.activities.open')}>
              <div className="mini-track">
                <span className="mono">35:00</span>
                <div className="rail"><i /><b /></div>
                <div className="stops"><span>FR</span><span>⇄</span><span>UK</span></div>
              </div>
            </Activity>
            <Activity to="/play" title={t('home.f2')} text={t('home.f2d')} more={t('home.activities.open')}>
              <div className="mini-mem">
                {['', 'a', '', 'b', 'b', '', 'a', ''].map((c, i) => <i key={i} className={c}>{c === 'a' ? 'FR' : c === 'b' ? 'UK' : ''}</i>)}
              </div>
            </Activity>
            <Activity to="/library" title={t('home.f3')} text={t('home.f3d')} more={t('home.activities.open')}>
              <div className="mini-doc">
                <div className="cov" />
                <div className="bar" />
                <i /><i /><i />
              </div>
            </Activity>
          </div>
        </div>
      </section>

      <section className="screen close-word" aria-labelledby="close-title">
        <div className="container">
          <h2 id="close-title">{t('home.ctaTitle')}</h2>
          <p>{t('home.ctaText')}</p>
          <button className="btn big" onClick={begin}><TrainFront size={20} aria-hidden="true" /> {t('home.start')}</button>
          <a className="btn secondary big close-musee" href="/musee/"><Landmark size={20} aria-hidden="true" /> {t('home.musee')}</a>
        </div>
      </section>
    </>
  );
}
