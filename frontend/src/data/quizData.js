import quiz from './quiz.json';
import { contentPut } from '../offline/db';

// Le JSON est embarqué dans le bundle (donc hors ligne). Une copie est aussi placée
// dans IndexedDB pour que les données restent disponibles même hors du cache applicatif.
export const QUESTIONS = quiz;
contentPut('quiz', quiz);

export const CATEGORIES = [
  { id: 'france', icon: '🇫🇷' },
  { id: 'uk', icon: '🇬🇧' },
  { id: 'shared', icon: '🤝' },
];

const ORDER = { easy: ['easy', 'medium', 'hard'], medium: ['medium', 'easy', 'hard'], hard: ['hard', 'medium', 'easy'] };

/** Tire `count` questions pour une catégorie en privilégiant le niveau demandé. */
export function buildSession(category, level, shuffle, count = 10) {
  const pool = QUESTIONS.filter((q) => q.category === category);
  const picked = [];
  for (const diff of ORDER[level] || ORDER.easy) {
    picked.push(...shuffle(pool.filter((q) => q.difficulty === diff)));
    if (picked.length >= count) break;
  }
  return shuffle(picked.slice(0, count));
}
