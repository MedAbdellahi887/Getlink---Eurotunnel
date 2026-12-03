// Génère dist/sw.js après `vite build` : précache de TOUS les fichiers produits (pages, JS, CSS, icônes).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const dist = path.resolve('dist');
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const files = walk(dist)
  .map((p) => '/' + path.relative(dist, p).split(path.sep).join('/'))
  .filter((p) => p !== '/sw.js');
// Version = empreinte du CONTENU de chaque fichier : un modèle .glb modifié (même nom) change la version.
const hash = createHash('sha1');
files.forEach((f) => { hash.update(f); hash.update(readFileSync(path.join(dist, f))); });
const version = hash.digest('hex').slice(0, 10);

const sw = `/* Généré automatiquement par scripts/generate-sw.mjs — ne pas modifier à la main. */
const CACHE = 'msm-${version}';
// ignoreVary : les requêtes de modules (mode cors) portent un en-tête Origin absent des entrées précachées ;
// sans cette option, « Vary: Origin » fait échouer la correspondance hors ligne.
const MATCH = { ignoreVary: true };
const PRECACHE = ${JSON.stringify(['/', ...files], null, 1)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('msm-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api')) return; // l'API gère elle-même ses erreurs

  // Navigation (SPA) : réseau si possible, sinon l'application en cache.
  if (req.mode === 'navigate') {
    // Le Musée du Futur (/musee/) est une seconde page de l'application, avec son propre index.
    const page = url.pathname.startsWith('/musee') ? '/musee/index.html' : '/index.html';
    event.respondWith(fetch(req).catch(() => caches.match(page, MATCH).then((r) => r || caches.match('/', MATCH))));
    return;
  }
  // Ressources : cache d'abord, puis réseau (et mise en cache au passage).
  event.respondWith(
    caches.match(req, MATCH).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
`;
writeFileSync(path.join(dist, 'sw.js'), sw);
console.log(`[sw] ${files.length + 1} fichiers précachés (version ${version})`);
