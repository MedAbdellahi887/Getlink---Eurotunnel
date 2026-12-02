import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Brain, Compass, Gamepad2 } from 'lucide-react';
import { Reveal, Stagger, staggerItem } from '../effects/Reveal';

export default function Explore() {
  const { t } = useTranslation();
  const cats = [
    ['play', '/play', 'cat-play', Gamepad2],
    ['quiz', '/quiz', 'cat-quiz', Brain],
    ['discover', '/discover', 'cat-discover', BookOpen],
  ];
  return (
    <div className="container page">
      <Reveal className="page-head">
        <span className="page-ico" aria-hidden="true"><Compass size={26} /></span>
        <div>
          <h1>{t('explore.title')}</h1>
          <p className="muted">{t('explore.lead')}</p>
        </div>
      </Reveal>
      <Stagger className="grid cols-3">
        {cats.map(([k, to, cls, Icon]) => (
          <motion.div key={k} variants={staggerItem}>
            <Link to={to} className={`cat-card tilt ${cls}`}>
              <span className="tag">{t(`explore.${k}`)}</span>
              <h2>{t(`explore.${k}D`)}</h2>
              <span className="cat-ico" aria-hidden="true"><Icon size={64} strokeWidth={1.6} /></span>
              <span className="cat-open">{t('explore.open')} <ArrowRight size={16} aria-hidden="true" /></span>
            </Link>
          </motion.div>
        ))}
      </Stagger>
    </div>
  );
}
