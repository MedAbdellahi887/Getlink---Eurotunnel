import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './translations';
import '@fontsource-variable/sora';
import '@fontsource-variable/figtree';
import '@fontsource-variable/martian-mono';
import './styles/global.css';
import App from './App';
import { SettingsProvider } from './contexts/SettingsContext';
import { JourneyProvider } from './contexts/JourneyContext';
import { ConnectionProvider } from './contexts/ConnectionContext';
import { registerServiceWorker } from './offline/register';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <SettingsProvider>
        <ConnectionProvider>
          <JourneyProvider>
            <App />
          </JourneyProvider>
        </ConnectionProvider>
      </SettingsProvider>
    </BrowserRouter>
  </React.StrictMode>
);

registerServiceWorker();

// Écran de démarrage (index.html) : la barre suit les vraies étapes, puis window.msmSplash.done() le fait sortir.
// Sur l'accueil, on attend la scène 3D complète (au plus 8 s) ; ailleurs, la première image suffit.
const splash = window.msmSplash;
if (splash) {
  splash.progress(0.45); // le code du site est chargé et s'exécute
  const minShown = new Promise((r) => setTimeout(r, 1200)); // le temps de lire au moins un état
  const ready = location.pathname === '/'
    ? new Promise((r) => { window.addEventListener('msm:scene-ready', r, { once: true }); setTimeout(r, 8000); })
    : new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  Promise.all([minShown, ready, document.fonts?.ready]).then(() => splash.done());
}
