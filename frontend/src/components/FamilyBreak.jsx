import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useJourney } from '../contexts/JourneyContext';
import { BILINGUAL, TREASURE } from '../data/family';
import { pick } from '../utils/format';

// Pause en famille : quiz, mini-jeu, chasse au trésor, défi bilingue. Tout est local, donc hors ligne.
export default function FamilyBreak() {
  const { t, i18n } = useTranslation();
  const { familyOpen, setFamilyOpen } = useJourney();
  const navigate = useNavigate();
  const [panel, setPanel] = useState(null); // null | 'hunt' | 'bilingual'
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!familyOpen) { setPanel(null); setIdx(0); }
  }, [familyOpen]);

  useEffect(() => {
    if (!familyOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setFamilyOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [familyOpen, setFamilyOpen]);

  if (!familyOpen) return null;
  const go = (to) => { setFamilyOpen(false); navigate(to); };
  const lang = i18n.language;

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && setFamilyOpen(false)}>
      <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="fb-title">
        <h2 id="fb-title">👨‍👩‍👧 {t('journey.family.title')}</h2>
        {!panel && (
          <div className="grid">
            <button className="btn big" onClick={() => go('/quiz')}>🧠 {t('journey.family.quiz')}</button>
            <button className="btn big" onClick={() => go('/play')}>🎲 {t('journey.family.game')}</button>
            <button className="btn big" onClick={() => setPanel('hunt')}>🔎 {t('journey.family.hunt')}</button>
            <button className="btn big" onClick={() => setPanel('bilingual')}>🇫🇷🇬🇧 {t('journey.family.bilingual')}</button>
          </div>
        )}
        {panel === 'hunt' && (
          <>
            <h3>{t('journey.family.hunt')} · {idx + 1}/{TREASURE.length}</h3>
            <p style={{ fontSize: '1.2rem' }}>{pick(TREASURE[idx].clue, lang)}</p>
            <div className="row">
              <button className="btn" onClick={() => (idx + 1 < TREASURE.length ? setIdx(idx + 1) : setPanel(null))}>{idx + 1 < TREASURE.length ? '✅ →' : '🏆'}</button>
              <button className="btn secondary" onClick={() => setPanel(null)}>←</button>
            </div>
          </>
        )}
        {panel === 'bilingual' && <Bilingual lang={lang} onBack={() => setPanel(null)} t={t} />}
        <div style={{ marginTop: 16 }}>
          <button className="btn secondary small" onClick={() => setFamilyOpen(false)}>{t('journey.family.close')}</button>
        </div>
      </div>
    </div>
  );
}

function Bilingual({ lang, onBack }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const w = BILINGUAL[i];
  const target = lang === 'fr' ? 'en' : 'fr';
  return (
    <>
      <p className="muted">{lang === 'fr' ? 'Comment dit-on en anglais ?' : 'How do you say it in French?'}</p>
      <p style={{ fontSize: '1.6rem', fontWeight: 800 }}>{w[lang]}</p>
      {shown ? <p style={{ fontSize: '1.4rem', color: 'var(--accent)' }}>{w[target]}</p> : <button className="btn secondary" onClick={() => setShown(true)}>👀</button>}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" onClick={() => { setShown(false); setI((i + 1) % BILINGUAL.length); }}>→</button>
        <button className="btn secondary" onClick={onBack}>←</button>
      </div>
    </>
  );
}
