import { useCallback, useEffect, useRef, useState } from 'react';
import { pingApi } from '../api/client';
import { syncPending } from '../offline/sync';
import { getPending } from '../offline/scores';

const SLOW_MS = 1500;
const POLL_MS = 15000;

/**
 * État réel de la connexion : navigator.onLine ne suffit pas, on vérifie l'API
 * avec un délai d'attente. Déclenche la synchronisation au retour du réseau.
 * status : 'online' | 'unstable' | 'offline'
 */
export function useConnection() {
  const [status, setStatus] = useState(navigator.onLine ? 'unstable' : 'offline');
  const [sync, setSync] = useState({ state: 'idle', count: 0 });
  const [pending, setPending] = useState(0);
  const failures = useRef(0);
  const wasDown = useRef(true);

  const refreshPending = useCallback(async () => setPending((await getPending()).length), []);

  const runSync = useCallback(async () => {
    setSync({ state: 'syncing', count: 0 });
    const r = await syncPending();
    if (r.status === 'done') setSync({ state: 'done', count: r.count });
    else if (r.status === 'error') setSync({ state: 'error', count: 0 });
    else setSync({ state: 'idle', count: 0 });
    refreshPending();
  }, [refreshPending]);

  const check = useCallback(async () => {
    if (!navigator.onLine) {
      setStatus('offline');
      wasDown.current = true;
      return;
    }
    try {
      const ms = await pingApi();
      failures.current = 0;
      setStatus(ms > SLOW_MS ? 'unstable' : 'online');
      if (wasDown.current) {
        wasDown.current = false;
        runSync();
      }
    } catch {
      failures.current += 1;
      // Un seul échec : instable ; plusieurs : hors ligne (backend inaccessible).
      setStatus(failures.current >= 2 ? 'offline' : 'unstable');
      if (failures.current >= 2) wasDown.current = true;
    }
  }, [runSync]);

  useEffect(() => {
    check();
    refreshPending();
    const timer = setInterval(check, POLL_MS);
    const on = () => check();
    const off = () => {
      setStatus('offline');
      wasDown.current = true;
    };
    const onScores = () => {
      refreshPending();
      if (!wasDown.current) runSync();
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    window.addEventListener('scores:changed', onScores);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      window.removeEventListener('scores:changed', onScores);
    };
  }, [check, refreshPending, runSync]);

  return { status, sync, pending };
}
