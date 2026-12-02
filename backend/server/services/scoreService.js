import Score from '../models/Score.js';
import { isDbConnected } from '../config/db.js';

// Repli en mémoire quand MongoDB n'est pas disponible (démo, développement).
const memory = new Map();

/** Enregistre un score de façon idempotente. Retourne { saved, duplicate }. */
export async function saveScore(data) {
  if (isDbConnected()) {
    try {
      await Score.create(data);
      return { saved: true, duplicate: false };
    } catch (err) {
      if (err.code === 11000) return { saved: false, duplicate: true };
      throw err;
    }
  }
  if (memory.has(data.clientId)) return { saved: false, duplicate: true };
  memory.set(data.clientId, { ...data, createdAt: new Date() });
  return { saved: true, duplicate: false };
}

export async function getLeaderboard({ activity, limit = 10 }) {
  if (isDbConnected()) {
    const filter = activity ? { activity } : {};
    return Score.find(filter)
      .sort({ score: -1, durationSec: 1 })
      .limit(limit)
      .select('-_id player activity score durationSec difficulty playedAt')
      .lean();
  }
  return [...memory.values()]
    .filter((s) => !activity || s.activity === activity)
    .sort((a, b) => b.score - a.score || a.durationSec - b.durationSec)
    .slice(0, limit)
    .map(({ clientId, createdAt, ...rest }) => rest);
}

export async function countScores() {
  return isDbConnected() ? Score.countDocuments() : memory.size;
}

export const storageMode = () => (isDbConnected() ? 'mongodb' : 'memory');
