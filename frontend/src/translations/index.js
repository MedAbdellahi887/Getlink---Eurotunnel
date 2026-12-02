import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './fr';
import en from './en';

export const LANGS = ['fr', 'en'];

const stored = (() => {
  try {
    return localStorage.getItem('msm.lang');
  } catch {
    return null;
  }
})();
const initial = LANGS.includes(stored) ? stored : (navigator.language || 'fr').startsWith('en') ? 'en' : 'fr';

// Ressources embarquées dans le bundle : aucune requête réseau, donc 100 % hors ligne.
i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: initial,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
});

export default i18n;
