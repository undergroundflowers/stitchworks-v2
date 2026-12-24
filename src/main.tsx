import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './design/theme.css';
import './index.css';
import App from './App.tsx';
import { ErrorBoundary, ToastProvider, ConfirmProvider } from './components';
import { startTheme } from './design/theme';
import { startFileLinkTracking } from './store/fileLink';
import { startScenarioRunSaving } from './simulation/scenario-runs';
import { startCroppedTextMarquee } from './lib/croppedTextMarquee';

// Show the saved theme (light unless the user picked dark).
startTheme();

// Restore which .swproj file the open factory is linked to, and watch for edits.
startFileLinkTracking();

// Save each finished simulation run to the scenario it belongs to.
startScenarioRunSaving();

// Any cropped single-line text slides on hover so it can be read in full.
startCroppedTextMarquee();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <ErrorBoundary scope="app">
        <ToastProvider>
          <ConfirmProvider>
            <App />
          </ConfirmProvider>
        </ToastProvider>
      </ErrorBoundary>
    </HashRouter>
  </StrictMode>,
);
