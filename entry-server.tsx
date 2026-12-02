// Build-time render of the real page components (specs/visible-initial-html-spec.md).
// `vite build --ssr entry-server.tsx` bundles this into build-ssr/, outside the
// deployed build/, and scripts/injectRouteMeta.ts calls render() for each route
// in its rendered-route set. The client (index.tsx) hydrates the result.
//
// Hydration discipline: a component must not read window, the clock, or
// randomness while rendering; do that in effects. A render-time read either
// fails here or makes the client markup differ from this one.
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { CorpusProvider } from './corpusContext';
import { WorkShowcaseProvider } from './components/WorkShowcaseContext';
import { getWorkShowcaseSsr } from './worksShowcaseSsr';
import { matchWorkShowcaseSlug } from './clientPreload';
import { THOUGHTS } from './constants.generated';
import { GUIDES } from './constants.guides.generated';
import { NOTES_META } from './constants.notes.index';
import { NOTES } from './constants.notes.generated';

const SSR_CORPUS = {
  thoughts: THOUGHTS,
  guides: GUIDES,
  notesMeta: NOTES_META,
  notes: NOTES,
};

export function render(url: string): string {
  const slug = matchWorkShowcaseSlug(url.split('?')[0]);
  const initialShowcase = slug ? (getWorkShowcaseSsr(slug) ?? null) : null;
  return renderToString(
    <React.StrictMode>
      <CorpusProvider initial={SSR_CORPUS}>
        <WorkShowcaseProvider initialShowcase={initialShowcase}>
          <StaticRouter location={url}>
            <App />
          </StaticRouter>
        </WorkShowcaseProvider>
      </CorpusProvider>
    </React.StrictMode>,
  );
}
