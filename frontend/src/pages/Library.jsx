import { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { Anchor, ArrowLeft, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Clock, Drama, Heart, Library as LibraryIcon, Minus, Plus, Rabbit, Swords } from 'lucide-react';
import { Reveal, Stagger, staggerItem } from '../effects/Reveal';
import { BOOKS, LANGS, bookById, loadBook, readingMinutes } from '../data/books';
import { kvGet, kvSet } from '../offline/db';

const CAT_ICON = { history: Swords, romance: Heart, drama: Drama, kids: Rabbit, fantasy: Anchor };
const SIZES = [0.95, 1.05, 1.15, 1.3];
const progressKey = (id) => `book:${id}`;

export default function Library() {
  return (
    <Routes>
      <Route index element={<Shelf />} />
      <Route path=":id/:lang" element={<Reader />} />
    </Routes>
  );
}

/** « 3 h 15 » ou « 45 min » */
function duration(min, t) {
  if (min < 60) return t('library.min', { n: min });
  const h = Math.floor(min / 60);
  const m = Math.round((min % 60) / 5) * 5;
  return m ? t('library.hmin', { h, m: String(m).padStart(2, '0') }) : t('library.h', { h });
}

/** Couverture dessinée : couleur du genre, icône, titre et auteur, comme un vrai livre. */
function Cover({ book, lang }) {
  const Icon = CAT_ICON[book.category];
  return (
    <div className={`book-cover tone-${book.tone}${book.coverImg ? ' has-art' : ''}`} aria-hidden="true">
      {book.coverImg && <img className="book-cover-art" src={book.coverImg} alt="" loading="lazy" />}
      <span className="book-spine" />
      <Icon className="book-cover-ico" size={34} strokeWidth={1.8} />
      <strong className="book-cover-title">{book.title[lang]}</strong>
      <span className="book-cover-author">{book.author}</span>
    </div>
  );
}

function Shelf() {
  const { t, i18n } = useTranslation();
  const ui = i18n.language === 'en' ? 'en' : 'fr';
  const [saved, setSaved] = useState({});
  useEffect(() => {
    Promise.all(BOOKS.map(async (b) => [b.id, await kvGet(progressKey(b.id), null)])).then((e) => setSaved(Object.fromEntries(e)));
  }, []);

  return (
    <div className="container page">
      <Link to="/explore" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('explore.back')}</Link>
      <Reveal className="page-head">
        <span className="page-ico" aria-hidden="true"><LibraryIcon size={26} /></span>
        <div>
          <h1>{t('library.title')}</h1>
          <p className="muted">{t('library.lead')}</p>
        </div>
      </Reveal>
      <Stagger className="book-list">
        {BOOKS.map((b) => {
          const s = saved[b.id];
          return (
            <motion.article key={b.id} variants={staggerItem} className="book-card">
              <Cover book={b} lang={ui} />
              <div className="book-body">
                <span className="book-cat">{t(`library.cat.${b.category}`)}</span>
                <h2>{b.title[ui]}</h2>
                <p className="book-by">{b.author} · {b.year}{b.illustrator ? ` · ${t('library.illustrated', { name: b.illustrator })}` : ''}</p>
                <p className="book-blurb">{b.blurb[ui]}</p>
                <p className="book-meta">
                  <span><BookOpen size={14} aria-hidden="true" /> {t(b.chapterKind === 'act' ? 'library.acts' : 'library.chapters', { n: b.chapters })}</span>
                  <span><Clock size={14} aria-hidden="true" /> {duration(readingMinutes(b, ui), t)}</span>
                </p>
                <div className="book-langs" role="group" aria-label={t('library.chooseLang')}>
                  {LANGS.map((l) => (
                    <Link key={l} to={`/library/${b.id}/${l}`} lang={l} className={`book-lang${l === ui ? ' is-ui' : ''}`}>
                      <span className="book-lang-code">{l.toUpperCase()}</span>
                      <span>{t(`library.read.${l}`)}</span>
                      {b.original === l && <span className="book-orig">{t('library.original')}</span>}
                    </Link>
                  ))}
                </div>
                {s && (
                  <Link to={`/library/${b.id}/${s.lang}?c=${s.ch + 1}`} className="book-resume">
                    {t('library.resume', { n: s.ch + 1, lang: s.lang.toUpperCase() })} <ChevronRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </motion.article>
          );
        })}
      </Stagger>
      <p className="book-credit muted">{t('library.credit')}</p>
    </div>
  );
}

/** Menu des chapitres : un bouton qui ouvre la liste, Échap ou un clic dehors la ferme. */
function ChapterMenu({ ch, total, label, titles, onPick }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const list = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    list.current?.querySelector('[aria-current="true"]')?.focus();
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="reader-menu" ref={box}>
      <button type="button" className="reader-menu-btn" aria-expanded={open} aria-controls="reader-chapters" onClick={() => setOpen((o) => !o)}>
        <span>{label(ch)}</span> <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div id="reader-chapters" className="reader-menu-list" ref={list} role="group" aria-label={t('library.goTo')}>
          {Array.from({ length: total }, (_, i) => (
            <button key={i} type="button" aria-current={i === ch} onClick={() => { onPick(i); setOpen(false); }}>
              <span className="reader-menu-n">{label(i)}</span>
              {titles?.[i]?.title && <span className="reader-menu-t">{titles[i].title}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Une illustration du livre : posée sur une feuille, elle apparaît en douceur et s'agrandit au toucher. */
function Illustration({ item, side, onOpen }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  return (
    <motion.figure
      className={`reader-fig side-${side}`}
      initial={reduce ? false : { opacity: 0, x: side === 'left' ? -28 : 28, rotate: side === 'left' ? -4 : 4 }}
      whileInView={{ opacity: 1, x: 0, rotate: side === 'left' ? -1.5 : 1.5 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <button type="button" className="reader-fig-btn" onClick={() => onOpen(item)} aria-label={t('library.zoom', { alt: item.alt })}>
        <img src={`/books/${item.img}`} alt={item.alt} loading="lazy" decoding="async" />
      </button>
      <figcaption>{item.alt}</figcaption>
    </motion.figure>
  );
}

/** Illustration en grand : Échap, un clic ou le bouton la referment. */
function Zoom({ item, onClose }) {
  const { t } = useTranslation();
  const close = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    close.current?.focus();
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="reader-zoom" role="dialog" aria-modal="true" aria-label={item.alt} onClick={onClose}>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={`/books/${item.img}`} alt={item.alt} />
        <figcaption>{item.alt}</figcaption>
      </figure>
      <button ref={close} type="button" className="btn" onClick={onClose}>{t('library.closeZoom')}</button>
    </div>
  );
}

function Reader() {
  const { t } = useTranslation();
  const { id, lang: rawLang } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const book = bookById(id);
  const lang = LANGS.includes(rawLang) ? rawLang : 'fr';
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [size, setSize] = useState(1);
  const [progress, setProgress] = useState(0);
  const article = useRef(null);
  const [zoom, setZoom] = useState(null);

  const total = book?.chapters ?? 0;
  const ch = Math.min(Math.max(Number(params.get('c')) || 1, 1), Math.max(total, 1)) - 1;

  useEffect(() => { kvGet('reader:size', 1).then((v) => setSize(Math.min(Math.max(v, 0), SIZES.length - 1))); }, []);
  useEffect(() => {
    if (!book) return undefined;
    let live = true;
    setData(null);
    setError(false);
    loadBook(book.id, lang).then((d) => live && setData(d)).catch(() => live && setError(true));
    return () => { live = false; };
  }, [book, lang]);
  // Mémorise la page : le livre reprend là où on l'a laissé
  useEffect(() => { if (book) kvSet(progressKey(book.id), { lang, ch }); }, [book, lang, ch]);
  useEffect(() => { window.scrollTo(0, 0); }, [ch, lang]);
  // Avancement dans le chapitre
  useEffect(() => {
    const on = () => {
      const el = article.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      setProgress(span <= 0 ? 1 : Math.min(1, Math.max(0, -r.top / span)));
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [data, ch]);

  if (!book) return <div className="container page"><Link to="/library" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('library.back')}</Link><p>{t('library.notFound')}</p></div>;

  const go = (n) => setParams({ c: String(n + 1) });
  const switchLang = (l) => navigate(`/library/${book.id}/${l}?c=${ch + 1}`, { replace: true });
  const changeSize = (d) => { const v = Math.min(Math.max(size + d, 0), SIZES.length - 1); setSize(v); kvSet('reader:size', v); };
  const chapter = data?.chapters[ch];
  const label = (n) => t(book.chapterKind === 'act' ? 'library.act' : 'library.chapter', { n: n + 1 });

  return (
    <div className="reader">
      <div className="reader-bar">
        <div className="container reader-bar-in">
          <Link to="/library" className="back-link reader-back"><ArrowLeft size={16} aria-hidden="true" /> <span>{t('library.back')}</span></Link>
          <strong className="reader-title" lang={lang}>{book.title[lang]}</strong>
          <div className="seg" role="group" aria-label={t('library.chooseLang')}>
            {LANGS.map((l) => (
              <button key={l} type="button" aria-pressed={l === lang} onClick={() => switchLang(l)} lang={l} title={t(`library.read.${l}`)}>{l.toUpperCase()}</button>
            ))}
          </div>
          <ChapterMenu ch={ch} total={total} label={label} titles={data?.chapters} onPick={go} />
          <div className="reader-size" role="group" aria-label={t('library.textSize')}>
            <button type="button" onClick={() => changeSize(-1)} disabled={size === 0} aria-label={t('library.smaller')}><Minus size={16} aria-hidden="true" /></button>
            <span aria-hidden="true">Aa</span>
            <button type="button" onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label={t('library.bigger')}><Plus size={16} aria-hidden="true" /></button>
          </div>
        </div>
        <i className="reader-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      </div>

      <div className="container">
        <article ref={article} className={`reader-text${book.verse ? ' is-verse' : ''}`} lang={lang} style={{ '--reader-size': SIZES[size] }}>
          <header className="reader-head">
            <span className="book-cat">{label(ch)} / {total}</span>
            {chapter?.title && <h1>{chapter.title}</h1>}
            {ch === 0 && <p className="reader-by">{book.author} · {book.year}{book.translator?.[lang] ? ` · ${book.translator[lang]}` : ''}</p>}
          </header>
          {error && <p role="alert">{t('library.error')}</p>}
          {!data && !error && <p className="muted" aria-live="polite">{t('common.loading')}</p>}
          {(() => {
            let n = 0; // les images alternent à gauche et à droite du texte
            return chapter?.paras.map((p, i) => (typeof p === 'string'
              ? <p key={i}>{p}</p>
              : <Illustration key={i} item={p} side={n++ % 2 ? 'right' : 'left'} onOpen={setZoom} />));
          })()}
        </article>

        {zoom && <Zoom item={zoom} onClose={() => setZoom(null)} />}
        {data && (
          <nav className="reader-nav" aria-label={t('library.goTo')}>
            {ch > 0 ? (
              <button type="button" className="btn secondary" onClick={() => go(ch - 1)}><ChevronLeft size={18} aria-hidden="true" /> {label(ch - 1)}</button>
            ) : <span />}
            {ch < total - 1 ? (
              <button type="button" className="btn" onClick={() => go(ch + 1)}>{label(ch + 1)} <ChevronRight size={18} aria-hidden="true" /></button>
            ) : (
              <Link to="/library" className="btn">{t('library.finished')}</Link>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
