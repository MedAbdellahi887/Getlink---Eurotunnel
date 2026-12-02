import { getDb } from './db';

const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`).replace(/[^\w-]/g, '');

/** Enregistre un score localement (toujours) ; la synchronisation se fait plus tard. */
export async function saveScoreLocal({ player, activity, score, durationSec = 0, difficulty = 'easy' }) {
  const entry = {
    clientId: uid(),
    player: (player || 'Voyageur').slice(0, 24),
    activity,
    score: Math.max(0, Math.round(score)),
    durationSec: Math.max(0, Math.round(durationSec)),
    difficulty,
    playedAt: new Date().toISOString(),
    synced: 0,
  };
  try {
    await (await getDb()).put('scores', entry);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('scores:changed'));
  return entry;
}

export async function getLocalScores(activity) {
  try {
    const all = await (await getDb()).getAll('scores');
    return all
      .filter((s) => !activity || s.activity === activity)
      .sort((a, b) => b.score - a.score || a.durationSec - b.durationSec);
  } catch {
    return [];
  }
}

export async function getBestScore(activity) {
  const list = await getLocalScores(activity);
  return list.length ? list[0].score : 0;
}

export async function getPending() {
  try {
    return (await (await getDb()).getAll('scores')).filter((s) => !s.synced);
  } catch {
    return [];
  }
}

export async function markSynced(ids) {
  const db = await getDb();
  const tx = db.transaction('scores', 'readwrite');
  for (const id of ids) {
    const s = await tx.store.get(id);
    if (s) await tx.store.put({ ...s, synced: 1 });
  }
  await tx.done;
}
