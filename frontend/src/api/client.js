const BASE = import.meta.env.VITE_API_URL || '/api';

/** fetch avec délai d'attente : l'API ne doit jamais bloquer l'interface. */
export async function apiFetch(path, { method = 'GET', body, timeoutMs = 4000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      signal: ctrl.signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export const pingApi = async () => {
  const t0 = performance.now();
  await apiFetch('/journey/status', { timeoutMs: 3000 });
  return Math.round(performance.now() - t0);
};
