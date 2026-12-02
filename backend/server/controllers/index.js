import { journey, activitiesData, getQuizQuestions } from '../services/contentService.js';
import { saveScore, getLeaderboard, countScores, storageMode } from '../services/scoreService.js';
import { HttpError } from '../middleware/errorHandler.js';

const startedAt = Date.now();
let lastSync = null;

// ---- Journey ----
export const journeyConfig = (_req, res) => res.json(journey.config);
export const journeyEvents = (_req, res) => res.json(journey.events);
export const journeyStatus = (_req, res) =>
  res.json({
    status: 'ok',
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    storage: storageMode(),
    serverTime: new Date().toISOString(),
  });

// ---- Activities ----
export const listActivities = (_req, res) => res.json(activitiesData.activities);

export const getActivity = (req, res, next) => {
  const activity = activitiesData.activities.find((a) => a.id === req.params.id);
  if (!activity) return next(new HttpError(404, 'Activité introuvable'));
  res.json(activity);
};

export const quizQuestions = (req, res) => {
  const { category, lang, difficulty } = req.query;
  const safeLang = ['fr', 'en'].includes(lang) ? lang : undefined;
  res.json(getQuizQuestions({ category, lang: safeLang, difficulty }));
};

export const treasureHunt = (_req, res) => res.json(activitiesData.treasureHunt);

// ---- Scores ----
export const postScore = async (req, res) => {
  const result = await saveScore(req.body);
  res.status(result.duplicate ? 200 : 201).json(result);
};

export const leaderboard = async (req, res) => {
  res.json(await getLeaderboard(req.validatedQuery));
};

// ---- Sync ----
export const postSync = async (req, res) => {
  const results = [];
  for (const s of req.body.scores) {
    try {
      const r = await saveScore(s);
      results.push({ clientId: s.clientId, status: r.duplicate ? 'duplicate' : 'saved' });
    } catch {
      results.push({ clientId: s.clientId, status: 'error' });
    }
  }
  lastSync = new Date().toISOString();
  res.json({ results, syncedAt: lastSync });
};

export const syncStatus = async (_req, res) =>
  res.json({ lastSync, totalScores: await countScores(), storage: storageMode() });
