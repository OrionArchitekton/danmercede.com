import React from 'react';
import { useLocation } from 'react-router-dom';

// How many 16 ms ticks to wait for a fragment target to render.
const FRAGMENT_FRAMES = 10;

// A malformed escape (for example #100%) must never throw out of the effect
// and unmount the page; fall back to the literal fragment.
function fragmentId(hash: string): string {
  const raw = hash ? hash.slice(1) : '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

// Scroll handling for client-side navigations.
// Skip the first mount: a route rendered at build time is readable before the
// scripts load, and a visitor who has already scrolled must not be sent back
// to the top when it hydrates. A later navigation with a fragment (for example
// /proof#gate-simulator) scrolls its target into view, which honors the
// target's scroll margin; any other navigation starts at the top.
export const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const firstMount = React.useRef(true);
  const lastPath = React.useRef(pathname);
  React.useEffect(() => {
    const pathChanged = lastPath.current !== pathname;
    lastPath.current = pathname;
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    const id = fragmentId(hash);
    if (!id) {
      if (pathChanged) window.scrollTo(0, 0);
      return;
    }
    let frames = 0;
    let timer = 0;
    let cancelled = false;
    const tryScroll = () => {
      if (cancelled) return;
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ block: 'start' });
        return;
      }
      frames += 1;
      if (frames >= FRAGMENT_FRAMES) {
        // No such target: a new route still starts at the top.
        if (pathChanged) window.scrollTo(0, 0);
        return;
      }
      timer = window.setTimeout(tryScroll, 16);
    };
    tryScroll();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pathname, hash]);
  return null;
};
