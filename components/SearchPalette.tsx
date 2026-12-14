import React, { useEffect, useRef, useState } from 'react';

type PaletteProps = { isOpen: boolean; onClose: () => void };
type PaletteModule = { default: React.ComponentType<PaletteProps> };

// One shared import of the palette chunk. Preloading on hover or focus of a
// Search button starts it early; a failed import is forgotten so the next
// attempt retries.
export function createPaletteLoader(importer: () => Promise<PaletteModule>) {
  let pending: Promise<PaletteModule> | null = null;
  const load = () => {
    if (!pending) {
      pending = importer().catch((error) => {
        pending = null;
        throw error;
      });
    }
    return pending;
  };
  const preload = () => {
    load().catch(() => {
      // A preload failure surfaces, contained, when search actually opens.
    });
  };
  return { load, preload };
}

const paletteLoader = createPaletteLoader(() => import('./CommandPalette'));
export const preloadSearchPalette = paletteLoader.preload;

const focusSearchTrigger = (opener: HTMLElement | null) => {
  const trigger = opener && opener.isConnected
    ? opener
    : Array.from(document.querySelectorAll<HTMLElement>('[data-search-trigger]')).find((el) => el.offsetParent !== null)
      ?? document.querySelector<HTMLElement>('[data-search-trigger]');
  trigger?.focus();
};

// When search closes from outside (Ctrl+K in the app), the focused control in
// the shell or notice disappears with it. Hand focus back to Search, unless
// the visitor has already moved it somewhere else.
const restoreFocusIfLost = (opener: HTMLElement | null) => {
  const active = document.activeElement;
  if (!active || active === document.body) focusSearchTrigger(opener);
};

// Shown at once while the palette chunk loads, so the first click always
// answers. It is a real modal: focus moves to its Close button and Tab stays
// there; Escape, the backdrop or Close dismisses it and focus returns to the
// Search button. When the palette arrives it takes over focus itself.
const PaletteShell: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const active = document.activeElement;
    openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismiss();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      restoreFocusIfLost(openerRef.current);
    };
  }, []);
  const dismiss = () => {
    focusSearchTrigger(openerRef.current);
    onCloseRef.current();
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search site"
      aria-busy="true"
      onClick={dismiss}
      className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/85 backdrop-blur-sm px-4 pt-16 sm:pt-24"
    >
      <div className="meridian-plate-accent w-full max-w-2xl rounded-lg shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex min-h-[68px] items-center justify-between gap-4 border-b border-white/10 px-4 py-3 bg-navy-midnight/85 text-sm text-slate-300">
          <span>Loading search</span>
          <button
            ref={closeRef}
            type="button"
            onClick={dismiss}
            className="inline-flex min-h-[44px] items-center rounded-sm border border-white/15 px-3 text-slate-200 hover:border-copper-500/55 hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

type BoundaryProps = { onDismiss: () => void; onReload: () => void; children: React.ReactNode };

// Contains a failed palette load (for example a chunk that is gone after a
// deploy) so it cannot unmount the page. The notice is dismissible; the next
// open retries the import (see SearchPalette).
class PaletteBoundary extends React.Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // Contained on purpose: the page and navigation stay usable.
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <PaletteUnavailable onDismiss={this.props.onDismiss} onReload={this.props.onReload} />;
  }
}

// The failed-load notice: it takes focus on its Close button, Tab and
// Shift+Tab stay on its buttons, Escape or Close dismisses it, and focus
// returns to the Search button. Chromium does not
// fetch a failed import again, so reopening search may not recover; Reload
// page loads the current chunks.
const PaletteUnavailable: React.FC<{ onDismiss: () => void; onReload: () => void }> = ({ onDismiss, onReload }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dismiss = () => {
    focusSearchTrigger(null);
    onDismiss();
  };
  const dismissRef = useRef(dismiss);
  dismissRef.current = dismiss;
  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissRef.current();
      } else if (e.key === 'Tab') {
        const buttons = Array.from(boxRef.current?.querySelectorAll('button') ?? []);
        if (buttons.length === 0) return;
        e.preventDefault();
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.shiftKey
          ? (at <= 0 ? buttons.length - 1 : at - 1)
          : (at === -1 || at === buttons.length - 1 ? 0 : at + 1);
        buttons[next].focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      restoreFocusIfLost(null);
    };
  }, []);
  return (
    <div
      ref={boxRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="search-unavailable"
      className="fixed inset-x-4 top-24 z-[70] mx-auto flex max-w-md items-center justify-between gap-4 rounded-sm border border-white/15 bg-slate-950 px-4 py-3 text-sm text-slate-200 shadow-lg"
    >
      <p id="search-unavailable">Search did not load. Reload the page to try again.</p>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={onReload}
          className="inline-flex min-h-[44px] items-center rounded-sm border border-white/15 px-3 text-slate-200 hover:border-copper-500/55 hover:text-white"
        >
          Reload page
        </button>
        <button
          ref={closeRef}
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-[44px] items-center rounded-sm border border-white/15 px-3 text-slate-200 hover:border-copper-500/55 hover:text-white"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export interface SearchPaletteProps extends PaletteProps {
  /** Test seam: how the palette module is loaded. */
  load?: () => Promise<PaletteModule>;
  /** Test seam: how the page reloads from the failed-load notice. */
  reload?: () => void;
}

export const SearchPalette: React.FC<SearchPaletteProps> = ({ isOpen, onClose, load = paletteLoader.load, reload = () => window.location.reload() }) => {
  // React.lazy keeps a rejected import for good. Count failures as they settle,
  // even after search has closed, and start a fresh lazy import on the next
  // open after one, however search was closed (notice, Escape, Ctrl+K, or the
  // loading shell before the import failed).
  const failures = useRef(0);
  const makeLazy = () => React.lazy(() => load().catch((error) => {
    failures.current += 1;
    throw error;
  }));
  const [Palette, setPalette] = useState(makeLazy);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [renewedAt, setRenewedAt] = useState(0);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen && failures.current > renewedAt) {
      setRenewedAt(failures.current);
      setPalette(() => makeLazy());
    }
  }
  if (!isOpen) return null;
  return (
    <PaletteBoundary onDismiss={onClose} onReload={reload}>
      <React.Suspense fallback={<PaletteShell onClose={onClose} />}>
        <Palette isOpen={isOpen} onClose={onClose} />
      </React.Suspense>
    </PaletteBoundary>
  );
};
