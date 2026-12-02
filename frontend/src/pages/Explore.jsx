import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function Explore() {
  const { t } = useTranslation();
  const cats = [
    ['play', '/play', 'cat-play', '🎮'],
    ['quiz', '/quiz', 'cat-quiz', '🧠'],
    ['discover', '/discover', 'cat-discover', '📖'],
  ];
  return (
    <div className="container page">
      <h1>{t('explore.title')}</h1>
      <p className="muted">{t('explore.lead')}</p>
      <div className="grid cols-3">
        {cats.map(([k, to, cls, em]) => (
          <Link key={k} to={to} className={`cat-card ${cls}`}>
            <span className="tag">{t(`explore.${k}`)}</span>
            <h2 style={{ margin: 0 }}>{t(`explore.${k}D`)}</h2>
            <span className="em" aria-hidden="true">{em}</span>
            <span className="btn secondary small" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)', alignSelf: 'flex-start' }}>{t('explore.open')} →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
