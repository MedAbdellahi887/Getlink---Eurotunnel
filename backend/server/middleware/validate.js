import { z } from 'zod';

export const ACTIVITIES = ['quiz-france', 'quiz-uk', 'quiz-shared', 'memory', 'wordsearch', 'puzzle', 'guess'];

export const scoreSchema = z.object({
  clientId: z.string().min(8).max(64).regex(/^[\w-]+$/),
  player: z.string().trim().min(1).max(24),
  activity: z.enum(ACTIVITIES),
  score: z.number().int().min(0).max(100000),
  durationSec: z.number().int().min(0).max(7200).optional().default(0),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('easy'),
  playedAt: z.coerce.date().optional(),
});

export const syncSchema = z.object({
  scores: z.array(scoreSchema).max(200),
});

export const leaderboardQuery = z.object({
  activity: z.enum(ACTIVITIES).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export const validateBody = (schema) => (req, _res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (e) {
    next(e);
  }
};

export const validateQuery = (schema) => (req, _res, next) => {
  try {
    req.validatedQuery = schema.parse(req.query);
    next();
  } catch (e) {
    next(e);
  }
};
