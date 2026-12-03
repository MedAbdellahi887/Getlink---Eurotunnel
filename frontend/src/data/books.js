/**
 * La bibliothèque : cinq livres du domaine public, chacun en français et en anglais.
 *
 * Textes : Project Gutenberg (domaine public), découpés en chapitres dans
 * public/books/<id>.<fr|en>.json  →  { chapters: [{ title, paras: [texte] }] }.
 * Les deux versions d'un livre ont les mêmes chapitres : changer de langue garde la page.
 *
 * `words` sert à estimer le temps de lecture ; `original` indique la langue d'écriture.
 *
 * Couvertures (public/books/covers, domaine public, via Wikimedia Commons et Project Gutenberg) :
 *   Trois Mousquetaires : d'après Maurice Leloir (1894) · Persuasion : C. E. Brock (1909)
 *   Cyrano : affiche de Lucien Métivet (1897) · Alice : E. Gertrude Thomson (1890)
 *   Vingt mille lieues : Alphonse de Neuville (1869), mis en couleurs
 */
export const BOOKS = [
  {
    id: 'musketeers',
    coverImg: '/books/covers/musketeers.jpg',
    category: 'history',
    author: 'Alexandre Dumas',
    year: 1844,
    original: 'fr',
    chapters: 68,
    tone: 'red',
    title: { fr: 'Les Trois Mousquetaires', en: 'The Three Musketeers' },
    blurb: {
      fr: 'Paris, 1625. Le jeune d’Artagnan rejoint Athos, Porthos et Aramis, et traverse la Manche pour sauver l’honneur de la reine.',
      en: 'Paris, 1625. Young d’Artagnan joins Athos, Porthos and Aramis, and crosses the Channel to save the queen’s honour.',
    },
    translator: { en: 'Anonymous English translation' },
    words: { fr: 223575, en: 227801 },
  },
  {
    id: 'persuasion',
    coverImg: '/books/covers/persuasion.jpg',
    category: 'romance',
    author: 'Jane Austen',
    year: 1817,
    original: 'en',
    chapters: 24,
    tone: 'rose',
    title: { fr: 'Persuasion', en: 'Persuasion' },
    blurb: {
      fr: 'Huit ans après avoir renoncé à l’homme qu’elle aimait, Anne Elliot le retrouve. Une seconde chance, à Bath et au bord de la mer.',
      en: 'Eight years after giving up the man she loved, Anne Elliot meets him again. A second chance, in Bath and by the sea.',
    },
    translator: { fr: 'Traduction de Mme Letorsay (1882), plus courte que l’original' },
    words: { fr: 46849, en: 83232 },
  },
  {
    id: 'cyrano',
    coverImg: '/books/covers/cyrano.jpg',
    category: 'drama',
    author: 'Edmond Rostand',
    year: 1897,
    original: 'fr',
    chapters: 5,
    chapterKind: 'act',
    verse: true,
    tone: 'violet',
    title: { fr: 'Cyrano de Bergerac', en: 'Cyrano de Bergerac' },
    blurb: {
      fr: 'Poète, bretteur, et doté d’un nez immense : Cyrano aime Roxane en secret et prête ses mots à un autre.',
      en: 'Poet, swordsman, and gifted with an enormous nose: Cyrano loves Roxane in secret and lends his words to another man.',
    },
    translator: { en: 'Translated by Gladys Thomas and Mary F. Guillemard (1898)' },
    words: { fr: 37655, en: 35670 },
  },
  {
    id: 'alice',
    coverImg: '/books/covers/alice.jpg',
    category: 'kids',
    author: 'Lewis Carroll',
    year: 1865,
    original: 'en',
    chapters: 12,
    tone: 'teal',
    title: { fr: 'Alice au pays des merveilles', en: 'Alice’s Adventures in Wonderland' },
    blurb: {
      fr: 'Alice suit un lapin blanc dans son terrier et tombe dans un pays où rien ne se passe comme prévu.',
      en: 'Alice follows a white rabbit down its hole and lands in a country where nothing goes as expected.',
    },
    translator: { fr: 'Traduction d’Henri Bué (1869)' },
    // Images en couleurs, domaine public : Arthur Rackham (1907) et John Tenniel colorié (The Nursery Alice, 1890)
    illustrator: 'Arthur Rackham, John Tenniel',
    words: { fr: 25630, en: 26309 },
  },
  {
    id: 'twenty-thousand-leagues',
    coverImg: '/books/covers/twenty-thousand-leagues.jpg',
    category: 'fantasy',
    author: 'Jules Verne',
    year: 1870,
    original: 'fr',
    chapters: 47,
    tone: 'blue',
    title: { fr: 'Vingt mille lieues sous les mers', en: 'Twenty Thousand Leagues Under the Seas' },
    blurb: {
      fr: 'Prisonnier du Nautilus, le professeur Aronnax fait le tour du monde sous la mer avec le mystérieux capitaine Nemo.',
      en: 'Held aboard the Nautilus, Professor Aronnax travels the world under the sea with the mysterious Captain Nemo.',
    },
    translator: { en: 'Translated by F. P. Walter' },
    words: { fr: 142934, en: 141880 },
  },
];

export const LANGS = ['fr', 'en'];
const WORDS_PER_MIN = 230;

export const bookById = (id) => BOOKS.find((b) => b.id === id) || null;

/** Durée de lecture estimée, en minutes. */
export const readingMinutes = (book, lang) => Math.round(book.words[lang] / WORDS_PER_MIN);

/** Les textes, chargés à la demande puis gardés en mémoire (et hors ligne par le service worker). */
const cache = new Map();
export function loadBook(id, lang) {
  const key = `${id}.${lang}`;
  if (!cache.has(key)) {
    cache.set(key, fetch(`/books/${key}.json`).then((r) => {
      if (!r.ok) throw new Error(`book ${key}: ${r.status}`);
      return r.json();
    }).catch((e) => { cache.delete(key); throw e; }));
  }
  return cache.get(key);
}
