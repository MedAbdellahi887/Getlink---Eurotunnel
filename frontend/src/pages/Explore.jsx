import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowRight, Brain, Compass, Gamepad2, Landmark, Library, Trophy } from 'lucide-react';
import { Reveal, Stagger, staggerItem } from '../effects/Reveal';
import { CATEGORIES, MIX, QUESTIONS } from '../data/quizData';
import { BOOKS } from '../data/books';
import { getBestScore } from '../offline/scores';

const GAMES = ['memory', 'wordsearch', 'puzzle', 'guess'];
const QUIZZES = [...CATEGORIES.map((c) => c.id), MIX];

/** La lumière suit le pointeur sur la carte (variables CSS, aucun rendu React). */
function follow(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
}

/**
 * Une carte d'exploration : le lien principal couvre toute la carte,
 * les raccourcis (un jeu, un quiz, un documentaire) restent cliquables au-dessus.
 */
function ExploreCard({ index, cls, Icon, tag, title, stat, to, external, cta, shortcuts, jumpLabel }) {
  const Main = external ? 'a' : Link;
  const mainProps = external ? { href: to } : { to };
  return (
    <motion.article variants={staggerItem} className={`xp-card ${cls}`} onPointerMove={follow}>
      <span className="xp-glow" aria-hidden="true" />
      <div className="xp-top">
        <span className="xp-index mono" aria-hidden="true">{String(index).padStart(2, '0')}</span>
        <span className="xp-ico" aria-hidden="true"><Icon size={28} strokeWidth={2} /></span>
      </div>
      <span className="tag">{tag}</span>
      <h2>{title}</h2>
      {stat && <p className="xp-stat">{stat}</p>}
      {shortcuts?.length > 0 && (
        <nav className="xp-jump" aria-label={jumpLabel}>
          {shortcuts.map((s, i) => (
            <Link key={s.to} to={s.to} className="xp-chip" style={{ '--i': i }}>
              {s.label}
              {s.best > 0 && <span className="xp-best"><Trophy size={12} aria-hidden="true" /> {s.best}</span>}
            </Link>
          ))}
        </nav>
      )}
      <Main {...mainProps} className="xp-open">
        {cta} <ArrowRight size={16} aria-hidden="true" />
      </Main>
      <span className="xp-watermark" aria-hidden="true"><Icon size={64} strokeWidth={1.4} /></span>
    </motion.article>
  );
}

export default function Explore() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const [best, setBest] = useState({});
  useEffect(() => {
    const keys = [...GAMES, ...QUIZZES.map((id) => `quiz-${id}`)];
    Promise.all(keys.map(async (k) => [k, await getBestScore(k)])).then((e) => setBest(Object.fromEntries(e)));
  }, []);

  const cards = [
    {
      cls: 'xp-play', Icon: Gamepad2, tag: t('explore.play'), title: t('explore.playD'),
      stat: t('explore.playN', { n: GAMES.length }), to: '/play', cta: t('explore.playOpen'),
      shortcuts: GAMES.map((g) => ({ to: `/play/${g}`, label: t(`games.${g}`), best: best[g] })),
    },
    {
      cls: 'xp-quiz', Icon: Brain, tag: t('explore.quiz'), title: t('explore.quizD'),
      stat: t('explore.quizN', { n: QUESTIONS.length, c: CATEGORIES.length }), to: '/quiz', cta: t('explore.quizOpen'),
      shortcuts: QUIZZES.map((q) => ({ to: `/quiz/${q}`, label: t(`quiz.${q}`), best: best[`quiz-${q}`] })),
    },
    {
      cls: 'xp-discover', Icon: Library, tag: t('explore.library'), title: t('explore.libraryD'),
      stat: t('explore.libraryN', { n: BOOKS.length }), to: '/library', cta: t('explore.libraryOpen'),
      shortcuts: BOOKS.map((b) => ({ to: `/library/${b.id}/${lang}`, label: b.title[lang] })),
    },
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
      <Stagger className="xp-grid">
        {/* Défi principal : le Musée du Futur, servi sous /musee/ */}
        <ExploreCard index={1} cls="xp-musee" Icon={Landmark} tag={t('explore.musee')} title={t('explore.museeD')} to="/musee/" external cta={t('explore.museeOpen')} />
        {cards.map((c, i) => (
          <ExploreCard key={c.cls} index={i + 2} jumpLabel={t('explore.jump', { name: c.tag })} {...c} />
        ))}
      </Stagger>
    </div>
  );
}
