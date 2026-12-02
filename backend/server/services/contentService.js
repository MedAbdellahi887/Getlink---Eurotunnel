import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => JSON.parse(readFileSync(path.join(dir, rel), 'utf8'));

export const journey = read('../data/journey.json');
export const activitiesData = read('../data/activities.json');

// Source unique des questions : le fichier du frontend (il doit rester modifiable facilement
// et être embarqué hors ligne). Le backend le relit pour exposer l'API.
const QUIZ_PATH = path.join(dir, '../../../frontend/src/data/quiz.json');

export function getQuizQuestions({ category, lang, difficulty } = {}) {
  if (!existsSync(QUIZ_PATH)) return [];
  const all = JSON.parse(readFileSync(QUIZ_PATH, 'utf8'));
  return all
    .filter((q) => (!category || q.category === category) && (!difficulty || q.difficulty === difficulty))
    .map((q) => {
      if (!lang) return q;
      return {
        id: q.id,
        category: q.category,
        difficulty: q.difficulty,
        question: q.question[lang],
        options: q.options[lang],
        answer: q.answer,
        explanation: q.explanation[lang],
      };
    });
}
