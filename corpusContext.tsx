import React, { createContext, useCallback, useContext, useState } from 'react';
import type { Guide, Note, NoteMeta, Thought } from './types';

export interface CorpusState {
  thoughts: Thought[] | null;
  guides: Guide[] | null;
  notesMeta: NoteMeta[] | null;
  notes: Note[] | null;
}

interface CorpusContextValue extends CorpusState {
  ensureThoughts: () => Promise<Thought[]>;
  ensureGuides: () => Promise<Guide[]>;
  ensureNotesMeta: () => Promise<NoteMeta[]>;
  ensureNotes: () => Promise<Note[]>;
}

const EMPTY_CORPUS: CorpusState = {
  thoughts: null,
  guides: null,
  notesMeta: null,
  notes: null,
};

/** Test seam: how the thoughts and guides bodies load after a client-side visit. */
export interface CorpusLoaders {
  thoughts?: () => Promise<Thought[]>;
  guides?: () => Promise<Guide[]>;
}

const CorpusContext = createContext<CorpusContextValue>({
  ...EMPTY_CORPUS,
  ensureThoughts: async () => [],
  ensureGuides: async () => [],
  ensureNotesMeta: async () => [],
  ensureNotes: async () => [],
});

export async function preloadCorpusForPath(pathname: string): Promise<CorpusState> {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const out: CorpusState = { ...EMPTY_CORPUS };

  if (clean.startsWith('/thoughts/')) {
    const mod = await import('./constants.generated');
    out.thoughts = mod.THOUGHTS;
  } else if (clean.startsWith('/guides/')) {
    const mod = await import('./constants.guides.generated');
    out.guides = mod.GUIDES;
  } else if (clean === '/notes') {
    const mod = await import('./constants.notes.index');
    out.notesMeta = mod.NOTES_META;
  } else if (clean.startsWith('/notes/')) {
    // A note detail page renders from the full bundle only; the archive index loads
    // when /notes is visited, so an index chunk failure cannot block this page.
    const mod = await import('./constants.notes.generated');
    out.notes = mod.NOTES;
  }
  return out;
}

export const CorpusProvider: React.FC<{
  initial?: Partial<CorpusState>;
  loaders?: CorpusLoaders;
  children: React.ReactNode;
}> = ({ initial, loaders, children }) => {
  const [state, setState] = useState<CorpusState>(() => ({
    thoughts: initial?.thoughts ?? null,
    guides: initial?.guides ?? null,
    notesMeta: initial?.notesMeta ?? null,
    notes: initial?.notes ?? null,
  }));

  const ensureThoughts = useCallback(async () => {
    if (state.thoughts) return state.thoughts;
    const thoughts = loaders?.thoughts ? await loaders.thoughts() : (await import('./constants.generated')).THOUGHTS;
    setState((prev) => ({ ...prev, thoughts }));
    return thoughts;
  }, [state.thoughts, loaders]);

  const ensureGuides = useCallback(async () => {
    if (state.guides) return state.guides;
    const guides = loaders?.guides ? await loaders.guides() : (await import('./constants.guides.generated')).GUIDES;
    setState((prev) => ({ ...prev, guides }));
    return guides;
  }, [state.guides, loaders]);

  const ensureNotesMeta = useCallback(async () => {
    if (state.notesMeta) return state.notesMeta;
    const mod = await import('./constants.notes.index');
    setState((prev) => ({ ...prev, notesMeta: mod.NOTES_META }));
    return mod.NOTES_META;
  }, [state.notesMeta]);

  const ensureNotes = useCallback(async () => {
    if (state.notes) return state.notes;
    const mod = await import('./constants.notes.generated');
    setState((prev) => ({ ...prev, notes: mod.NOTES }));
    return mod.NOTES;
  }, [state.notes]);

  return (
    <CorpusContext.Provider
      value={{
        ...state,
        ensureThoughts,
        ensureGuides,
        ensureNotesMeta,
        ensureNotes,
      }}
    >
      {children}
    </CorpusContext.Provider>
  );
};

export const useCorpus = () => useContext(CorpusContext);
