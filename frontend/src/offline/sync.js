import { getPending, markSynced } from './scores';
import { apiFetch } from '../api/client';

let running = false;

/**
 * Envoie les scores en attente. Idempotent côté serveur (clientId) : un envoi
 * interrompu peut être rejoué sans créer de doublons.
 * Retourne { status: 'idle'|'done'|'error'|'busy', count }.
 */
export async function syncPending() {
  if (running) return { status: 'busy', count: 0 };
  running = true;
  try {
    const pending = await getPending();
    if (!pending.length) return { status: 'idle', count: 0 };
    const payload = pending.slice(0, 200).map(({ synced, ...s }) => s);
    const res = await apiFetch('/sync', { method: 'POST', body: { scores: payload } });
    const ok = res.results.filter((r) => r.status === 'saved' || r.status === 'duplicate').map((r) => r.clientId);
    await markSynced(ok);
    const failed = res.results.length - ok.length;
    return { status: failed ? 'error' : 'done', count: ok.length };
  } catch {
    return { status: 'error', count: 0 };
  } finally {
    running = false;
  }
}
