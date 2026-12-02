import { openDB } from 'idb';

const DB_NAME = 'mission-manche';
const DB_VERSION = 1;

let dbPromise;
export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('kv'); // préférences nécessaires, progression des jeux, lecture
        const scores = db.createObjectStore('scores', { keyPath: 'clientId' });
        scores.createIndex('synced', 'synced');
        scores.createIndex('activity', 'activity');
        db.createObjectStore('content', { keyPath: 'key' }); // quiz, documentaires (copie hors ligne)
      },
    });
  }
  return dbPromise;
}

export async function kvGet(key, fallback = null) {
  try {
    const v = await (await getDb()).get('kv', key);
    return v === undefined ? fallback : v;
  } catch {
    return fallback;
  }
}

export async function kvSet(key, value) {
  try {
    await (await getDb()).put('kv', value, key);
  } catch {
    /* stockage indisponible (navigation privée) : on continue sans persistance */
  }
}

export async function contentPut(key, data) {
  try {
    await (await getDb()).put('content', { key, data, savedAt: Date.now() });
  } catch {
    /* ignore */
  }
}

export async function contentGet(key) {
  try {
    const r = await (await getDb()).get('content', key);
    return r ? r.data : null;
  } catch {
    return null;
  }
}
