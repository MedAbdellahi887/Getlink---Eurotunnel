import { Router } from 'express';
import * as c from '../controllers/index.js';
import { validateBody, validateQuery, scoreSchema, syncSchema, leaderboardQuery } from '../middleware/validate.js';

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Journey
router.get('/journey/config', c.journeyConfig);
router.get('/journey/events', c.journeyEvents);
router.get('/journey/status', c.journeyStatus);

// Activities (la route quiz/treasure-hunt doit précéder /:id)
router.get('/activities/quiz/questions', c.quizQuestions);
router.get('/activities/treasure-hunt', c.treasureHunt);
router.get('/activities', c.listActivities);
router.get('/activities/:id', c.getActivity);

// Scores
router.post('/scores', validateBody(scoreSchema), wrap(c.postScore));
router.get('/scores/leaderboard', validateQuery(leaderboardQuery), wrap(c.leaderboard));

// Sync
router.post('/sync', validateBody(syncSchema), wrap(c.postSync));
router.get('/sync/status', wrap(c.syncStatus));

export default router;
