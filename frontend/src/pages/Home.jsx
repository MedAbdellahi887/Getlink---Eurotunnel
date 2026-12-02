import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TunnelIllustration from '../components/TunnelIllustration';
import { useJourney } from '../contexts/JourneyContext';
import { useConn } from '../contexts/ConnectionContext';

export default function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { start, status } = useJourney();
  const { status: conn } = useConn();

  const begin = () => {
    if (status === 'idle' || status === 'finished') start('real');
    navigate('/journey');
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <div>
            <div className="kicker">{t('home.kicker')}</div>
            <h1>{t('home.title')}</h1>
            <p className="lead">{t('home.lead')}</p>
            <div className="row" style={{ marginBottom: 18 }}>
              <button className="btn red big" onClick={begin}>🚆 {t('home.start')}</button>
              <Link className="btn secondary big" to="/explore">{t('home.explore')}</Link>
              <button className="btn secondary big" onClick={() => start('demo')}>🎬 {t('home.demo')}</button>
            </div>
            <p className="note"><span aria-hidden="true">{conn === 'offline' ? '📴' : '✅'}</span> {t('home.offlineNote')}</p>
          </div>
          <TunnelIllustration label={t('home.illustration')} />
        </div>
      </section>
      <div className="flagbar" aria-hidden="true"><i className="b" /><i className="w" /><i className="r" /></div>
      <section className="container page">
        <div className="grid cols-3">
          {[['🚆', 'f1', '/journey'], ['🎮', 'f2', '/explore'], ['📖', 'f3', '/discover']].map(([ico, k, to]) => (
            <Link key={k} to={to} className="card feature" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="ico" aria-hidden="true">{ico}</div>
              <h3>{t(`home.${k}`)}</h3>
              <p className="muted">{t(`home.${k}d`)}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
