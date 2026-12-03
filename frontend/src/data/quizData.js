import quiz from './quiz.json';
import { contentPut } from '../offline/db';

// Le JSON est embarqué dans le bundle (donc hors ligne). Une copie est aussi placée
// dans IndexedDB pour que les données restent disponibles même hors du cache applicatif.
export const QUESTIONS = quiz;
contentPut('quiz', quiz);

/* Types de questions :
   - mcq      : 4 choix, `answer` = index de la bonne réponse
   - tf       : vrai / faux, `answer` = booléen
   - order    : `items` donnés dans le bon ordre (mélangés à l'affichage)
   - estimate : curseur, `estimate` = { min, max, step, answer, tolerance, unit } */
export const CATEGORIES = [{ id: 'tunnel' }, { id: 'france' }, { id: 'uk' }, { id: 'shared' }];
export const MIX = 'mix';
export const POINTS = { easy: 10, medium: 15, hard: 20 };

const ORDER = { easy: ['easy', 'medium', 'hard'], medium: ['medium', 'easy', 'hard'], hard: ['hard', 'medium', 'easy'] };

export const countIn = (category) => (category === MIX ? QUESTIONS.length : QUESTIONS.filter((q) => q.category === category).length);

/** Tire `count` questions (une catégorie ou toutes) en privilégiant le niveau demandé,
 *  avec un mélange garanti des types : environ 1/4 de frises et d'estimations, 1/5 de vrai ou faux. */
export function buildSession(category, level, shuffle, count = 10) {
  const pool = category === MIX ? QUESTIONS : QUESTIONS.filter((q) => q.category === category);
  const rank = Object.fromEntries((ORDER[level] || ORDER.easy).map((d, k) => [d, k]));
  // Mélange puis tri stable par niveau : le niveau demandé d'abord, au hasard à l'intérieur.
  const ranked = shuffle(pool).sort((a, b) => rank[a.difficulty] - rank[b.difficulty]);
  const isSpecial = (q) => q.type === 'order' || q.type === 'estimate';
  const quota = [[isSpecial, Math.round(count / 4)], [(q) => q.type === 'tf', Math.round(count / 5)]];
  const chosen = [];
  for (const [test, n] of quota) chosen.push(...ranked.filter(test).slice(0, n));
  for (const q of ranked) { if (chosen.length >= count) break; if (!chosen.includes(q)) chosen.push(q); }
  chosen.length = Math.min(chosen.length, count);
  // Répartit les questions « spéciales » sur toute la partie, jamais deux d'affilée.
  const special = shuffle(chosen.filter(isSpecial));
  const rest = shuffle(chosen.filter((q) => !isSpecial(q)));
  const out = [];
  const gap = Math.max(1, Math.floor(rest.length / (special.length + 1)));
  while (rest.length || special.length) {
    for (let k = 0; k < gap && rest.length; k += 1) out.push(rest.shift());
    if (special.length) out.push(special.shift());
  }
  return out;
}

/** Note une réponse : ratio entre 0 et 1 (1 = parfait) et « correct » pour les séries. */
export function evaluate(q, response) {
  if (response == null) return { ratio: 0, correct: false };
  if (q.type === 'tf') return grade(response === q.answer ? 1 : 0);
  if (q.type === 'order') {
    // `response` = indices des éléments dans l'ordre choisi ; la bonne réponse est 0, 1, 2, 3.
    const good = response.filter((v, k) => v === k).length;
    return grade(good === response.length ? 1 : good / response.length / 2);
  }
  if (q.type === 'estimate') {
    const { answer, tolerance } = q.estimate;
    const off = Math.abs(response - answer);
    return grade(off <= tolerance ? 1 : off <= tolerance * 3 ? 0.5 : 0);
  }
  return grade(response === q.answer ? 1 : 0);
}
const grade = (ratio) => ({ ratio, correct: ratio === 1 });
