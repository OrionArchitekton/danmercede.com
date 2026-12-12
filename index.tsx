import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { CorpusProvider } from './corpusContext';
import { WorkShowcaseProvider } from './components/WorkShowcaseContext';
import { claimPreloadReload, planMount } from './clientPreload';
import { normalizePath } from './hydration';
import { redactUrlForAnalytics, trackEvent } from './analytics/gaConfig';
import { captureEarlySearchClicks } from './earlySearch';
import './index.css';

// Remember a Search click made before the page hydrates (see earlySearch.ts).
captureEarlySearchClicks(document);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// React recovered from markup that did not match its client render. Report it
// once per page load, as the page path only, cleaned like every other GA path. gtag is installed by the Analytics
// effect after hydration commits, so wait briefly for it; with analytics off
// (previews, local builds) this gives up quietly.
let hydrationErrorReported = false;
function reportHydrationError(attempt = 0): void {
  if (hydrationErrorReported) return;
  if (window.gtag) {
    hydrationErrorReported = true;
    trackEvent(window, 'hydration_error', { page_path: redactUrlForAnalytics(normalizePath(window.location.pathname)) });
  } else if (attempt < 10) {
    window.setTimeout(() => reportHydrationError(attempt + 1), 500);
  }
}

async function mount(): Promise<void> {
  // Routes in the build's rendered-route set carry their page render in #root,
  // stamped with the path it was rendered for. Hydrate that markup only on that
  // path; anything else (another route's file, an unknown URL) renders fresh. If a
  // rendered route's data chunk keeps failing, keep its static markup untouched.
  const plan = await planMount(window.location.pathname, rootElement.dataset.renderedPath);
  if (plan.mode === 'static') {
    if (claimPreloadReload(() => window.sessionStorage, window.location.pathname)) {
      window.location.reload();
      return;
    }
    console.error('Initial route data failed to load; keeping the prerendered page without hydrating');
    return;
  }
  const { initialCorpus, initialShowcase } = plan;
  const app = (
    <React.StrictMode>
      <CorpusProvider initial={initialCorpus}>
        <WorkShowcaseProvider initialShowcase={initialShowcase}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </WorkShowcaseProvider>
      </CorpusProvider>
    </React.StrictMode>
  );

  if (plan.mode === 'hydrate') {
    ReactDOM.hydrateRoot(rootElement, app, {
      onRecoverableError: (error) => {
        console.error(error);
        reportHydrationError();
      },
    });
  } else {
    rootElement.textContent = '';
    ReactDOM.createRoot(rootElement).render(app);
  }
}

void mount();
