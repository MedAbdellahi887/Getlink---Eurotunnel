import { createLogger, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// Le site marche sans le serveur API (port 4000) : il vérifie seulement sa présence de temps en temps.
// Quand l'API n'est pas lancée, on n'affiche qu'un seul avertissement au lieu d'une erreur toutes les 15 s.
const logger = createLogger();
const logError = logger.error;
let warned = false;
logger.error = (msg, opts) => {
  if (typeof msg === 'string' && msg.includes('http proxy error') && msg.includes('/api/')) {
    if (!warned) logger.warn('[api] serveur API (port 4000) non lancé : le site fonctionne en mode hors ligne. Pour l\'activer : npm run dev:api');
    warned = true;
    return;
  }
  logError(msg, opts);
};

export default defineConfig({
  customLogger: logger,
  // Tailwind ne sert qu'au Musée du Futur (src/musee/index.css) ; le site garde sa propre feuille de style.
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:4000' },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 1800,
    // Deux pages dans la même application : le site (/) et le Musée du Futur, défi principal (/musee/).
    rollupOptions: {
      input: {
        site: fileURLToPath(new URL('./index.html', import.meta.url)),
        musee: fileURLToPath(new URL('./musee/index.html', import.meta.url)),
      },
    },
  },
});
