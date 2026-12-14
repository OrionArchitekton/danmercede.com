// A Search click that lands before the client hydrates has no React handler
// yet, so it would be lost (the entry first awaits the route's data chunk).
// The entry installs this capture at once; the app takes the click when it
// mounts and opens search for it. After that the app's own handlers rule.
let pending = false;
let listener: ((event: Event) => void) | null = null;
let listening: Document | null = null;

export function captureEarlySearchClicks(doc: Document): void {
  if (listener) return;
  listener = (event) => {
    const target = event.target as Element | null;
    if (target && typeof target.closest === 'function' && target.closest('[data-search-trigger]')) pending = true;
  };
  listening = doc;
  doc.addEventListener('click', listener, true);
}

export function takeEarlySearchClick(doc: Document): boolean {
  if (listener) {
    (listening ?? doc).removeEventListener('click', listener, true);
    listener = null;
    listening = null;
  }
  const clicked = pending;
  pending = false;
  return clicked;
}
