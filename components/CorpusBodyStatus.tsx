import React, { useEffect, useState } from 'react';

// A guide, essay or note page shows its lead at once and loads the full body chunk
// after a client-side visit. If that chunk fails (for example a stale chunk
// after a deploy), the failure is handled here: the page keeps its lead and
// says the full text did not load, with a reload, instead of an uncaught
// rejection and a silently shortened page.
export function useCorpusBody(needed: boolean, ensure: () => Promise<unknown>): boolean {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!needed || failed) return;
    let live = true;
    ensure().catch(() => {
      if (live) setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [needed, failed, ensure]);
  return failed;
}

export const BodyLoadNotice: React.FC<{ kind: 'guide' | 'essay' | 'note'; onReload?: () => void }> = ({
  kind,
  onReload = () => window.location.reload(),
}) => (
  <div
    data-body-load-failed
    role="status"
    className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-sm border border-white/15 bg-slate-950 px-4 py-3 text-sm text-slate-200"
  >
    <p>The full {kind} did not load.</p>
    <button
      type="button"
      onClick={onReload}
      className="inline-flex min-h-[44px] items-center rounded-sm border border-white/15 px-3 text-slate-200 hover:border-copper-500/55 hover:text-white"
    >
      Reload page
    </button>
  </div>
);
