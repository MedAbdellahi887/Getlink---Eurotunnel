import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { DOCS, publishedDocs } from '../data/docs';
import { SCENES, sceneUrl } from '../games/scenes';
import { contentPut, kvGet, kvSet } from '../offline/db';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Clock, Info, MapPin } from 'lucide-react';
import { Reveal, Stagger, staggerItem } from '../effects/Reveal';

export default function Discover() {
  return (
    <Routes>
      <Route index element={<Library />} />
      <Route path=":id" element={<Reader />} />
    </Routes>
  );
}

const sceneOf = (id) => SCENES.find((s) => s.id === id) || SCENES[0];

function Library() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const [progress, setProgress] = useState({});
  const docs = publishedDocs();
  useEffect(() => {
    contentPut('docs', DOCS); // copie hors ligne des documentaires
    Promise.all(docs.map(async (d) => [d.id, await kvGet(`read:${d.id}`, 0)])).then((e) => setProgress(Object.fromEntries(e)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="container page">
      <Link to="/explore" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('explore.back')}</Link>
      <Reveal className="page-head">
        <span className="page-ico" aria-hidden="true"><BookOpen size={26} /></span>
        <div>
          <h1>{t('discover.title')}</h1>
          <p className="muted">{t('discover.lead')}</p>
        </div>
      </Reveal>
      {docs.length === 0 && <p>{t('discover.empty')}</p>}
      <Stagger className="grid cols-3">
        {docs.map((d) => (
          <motion.div key={d.id} variants={staggerItem}>
          <Link to={`/discover/${d.id}`} className="card doc-card tilt">
            <div className="cover-wrap"><img className="cover" alt="" src={sceneUrl(sceneOf(d.scene))} /></div>
            <div className="body">
              <h2 style={{ fontSize: '1.2rem', margin: 0 }}>{d.title[lang]}</h2>
              <p className="muted" style={{ margin: 0 }}>{d.intro[lang]}</p>
              <div className="row" style={{ marginTop: 'auto' }}>
                <span className="chip"><Clock size={14} aria-hidden="true" /> {t('discover.minutes', { n: d.minutes })}</span>
                {progress[d.id] > 0.02 && <span className="chip"><MapPin size={14} aria-hidden="true" /> {Math.round(progress[d.id] * 100)}%</span>}
              </div>
              {progress[d.id] > 0.02 && <div className="meter"><i style={{ width: `${Math.round(progress[d.id] * 100)}%` }} /></div>}
            </div>
          </Link>
          </motion.div>
        ))}
      </Stagger>
    </div>
  );
}

function Reader() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language === 'en' ? 'en' : 'fr';
  const doc = useMemo(() => publishedDocs().find((d) => d.id === id), [id]);
  const [pct, setPct] = useState(0);
  const [saved, setSaved] = useState(0);
  const timer = useRef(null);

  useEffect(() => { kvGet(`read:${id}`, 0).then(setSaved); }, [id]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, window.scrollY / h) : 1;
      setPct(p);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => kvSet(`read:${id}`, p), 400); // mémorise la position de lecture
    };
    window.scrollTo(0, 0);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timer.current); };
  }, [id]);

  if (!doc) return <div className="container page"><p>{t('discover.notFound')}</p><Link to="/discover">← {t('discover.back')}</Link></div>;

  const resume = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: saved * h, behavior: 'smooth' });
  };
  const jump = (sid) => document.getElementById(`sec-${sid}`)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <>
      <div className="readbar" style={{ transform: `scaleX(${pct})` }} role="progressbar" aria-label={t('discover.progress')} aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100} />
      <article className="container page">
        <div className="article">
          <Link to="/discover" className="back-link" onClick={(e) => { e.preventDefault(); navigate('/discover'); }}><ArrowLeft size={16} aria-hidden="true" /> {t('discover.back')}</Link>
          <h1 style={{ marginTop: 12 }}>{doc.title[lang]}</h1>
          <p className="muted" style={{ fontSize: '1.15rem' }}>{doc.intro[lang]}</p>
          <figure>
            <img src={sceneUrl(sceneOf(doc.scene))} alt="" style={{ width: '100%', borderRadius: 14 }} />
            <figcaption>{t('discover.illustrations')}</figcaption>
          </figure>
          {saved > 0.05 && pct < 0.05 && <button className="btn secondary small" onClick={resume}><MapPin size={14} aria-hidden="true" /> {t('discover.resume')} ({Math.round(saved * 100)}%)</button>}
          {doc.sections.length > 1 && (
            <nav className="toc" aria-label={t('discover.toc')} style={{ margin: '16px 0' }}>
              <strong>{t('discover.toc')}</strong>
              <ol>{doc.sections.map((s) => <li key={s.id}><a href={`#sec-${s.id}`} onClick={(e) => { e.preventDefault(); jump(s.id); }}>{s.title[lang]}</a></li>)}</ol>
            </nav>
          )}
          {doc.sections.map((s) => (
            <section key={s.id} id={`sec-${s.id}`}>
              <h2>{s.date && <span className="date-chip">{s.date}</span>}{s.title[lang]}</h2>
              {s.paras[lang].map((p, i) => <p key={i}>{p}</p>)}
              {s.figure && (
                <figure>
                  <img src={sceneUrl(sceneOf(s.figure.scene))} alt={s.figure.caption[lang]} style={{ width: '100%', borderRadius: 14 }} />
                  <figcaption>{s.figure.caption[lang]}</figcaption>
                </figure>
              )}
              {s.note && <p className="explain"><Info size={16} aria-hidden="true" /> {s.note[lang]}</p>}
            </section>
          ))}
          <h2>{t('discover.conclusion')}</h2>
          <p>{doc.conclusion[lang]}</p>
          <h3>{t('discover.credits')}</h3>
          <ul className="muted">{doc.sources.map((s) => <li key={s}>{s}</li>)}<li>{t('discover.illustrations')}</li></ul>
        </div>
      </article>
    </>
  );
}
