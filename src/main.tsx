import '@fontsource-variable/manrope/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initializeLocale } from './i18n';
import { SoundProvider } from './audio/SoundProvider';
import './styles.css';
import './pageMotion.css';
import './components/KControl.css';
import './components/SignalIdentity.css';
import './components/PortfolioEvolution.css';
import './components/thread/ContinuousStory.css';
import './components/ProjectThemes.css';
import './components/ExhibitionDetails.css';
import './components/Exhibition.css';
import './components/lab/Labs.css';
import './components/lab/LegacyDemos.css';
import './reader.css';
import './i18n/locale.css';
import { cleanupLegacyRuntime } from './utils/legacyRuntime';

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

// Don't replace a working static profile if the application arrived after
// the boot timeout (or without its stylesheet). Direct articles have no loader.
if (document.documentElement.dataset.booting || !root.querySelector('.plain-profile')) {
  initializeLocale();
  createRoot(root).render(
    <StrictMode>
      <SoundProvider>
        <App />
      </SoundProvider>
    </StrictMode>,
  );
}

const runCleanup = () => {
  void cleanupLegacyRuntime().catch(() => {
    // Legacy cache cleanup should never block the portfolio.
  });
};

if ('requestIdleCallback' in window) {
  window.requestIdleCallback(runCleanup, { timeout: 2500 });
} else {
  globalThis.setTimeout(runCleanup, 1200);
}
