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
    <BrowserRouter>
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
