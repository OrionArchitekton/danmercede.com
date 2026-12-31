import { GUIDE_LENSES, WORKS, guideMatchesLens, type GuideLensId } from './constants';
import { DIAGRAMS_META as DIAGRAMS, GUIDES_META as GUIDES, THOUGHTS_META as THOUGHTS } from './constants.meta.generated';
import type { GuideMeta } from './types';

export interface GuideJourney {
  read: string;
  work?: string;
  example?: { href: string; title: string; description: string };
}

export const GROKBOT_EXAMPLE_URL = 'https://github.com/OrionArchitekton/orion-skills/tree/e8474511988d3103f226619d5765961537cb9c21/skills/grokbot';

export const KNOWLEDGE_GRAPH_CONTEXT = {
  slug: '2026-09-30-the-knowledge-graph-my-agents-stopped-asking',
  modified: '2026-11-17',
  image: '/assets/guides/conversation-branches/preserve-branches.webp',
  imageAlt: 'Synthetic conversation graph retaining two branches and highlighting the selected ancestry path u1, a2, u3.',
} as const;

// Editorial relationships, not a newest-first recommendation shared by every
// subject. Keep the next read close to the problem the reader just solved.
export const GUIDE_JOURNEYS: Record<string, GuideJourney> = {
  'regression-test-ai-agent-prompt-model-change': {
    read: 'why-agent-code-needs-layered-review',
    work: 'proctor',
    example: {
      href: '/proof?scenario=proctor-drift#gate-simulator',
      title: 'Compare the Proctor approval boundary',
      description: 'An interactive illustration of a drift finding held for review. The guide provides the runnable engine demo.',
    },
  },
  'where-claude-code-usage-goes': { read: 'claude-code-controls-grok-bot', work: 'mcp-context-budget' },
  'claude-code-controls-grok-bot': {
    read: 'where-claude-code-usage-goes',
    work: 'orion-skills',
    example: {
      href: GROKBOT_EXAMPLE_URL,
      title: 'Inspect the bridge and protocol tests',
      description: 'Pinned public source for the request, outbox and unknown-send handling described in this guide.',
    },
  },
  'preserving-conversation-branches-neo4j': {
    read: 'agent-development-evidence-handoff',
    work: 'engram',
    example: {
      href: '/examples/conversation-branches/branches.mjs',
      title: 'Run the synthetic branch validator',
      description: 'Download the Node.js example and its JSON fixture from the guide; no database or API key is needed for validation.',
    },
  },
  'build-a-supervisor-agent': { read: 'coordinate-local-agents-with-orion-pm', work: 'orion-pm' },
  'agent-development-evidence-handoff': { read: 'capture-agent-results-with-byte-bounded-snapshots', work: 'orion-handoff' },
  'done-needs-a-receipt': { read: 'regression-test-ai-agent-prompt-model-change', work: 'proctor' },
  'git-worktree-overlap-report': { read: 'coordinate-local-agents-with-orion-pm', work: 'orion-worktree-report' },
  'capture-agent-results-with-byte-bounded-snapshots': { read: 'agent-development-evidence-handoff', work: 'orion-results' },
  'continue-agent-tasks-with-orion-starter': { read: 'hand-off-local-agent-tasks', work: 'orion-handoff' },
  'hand-off-local-agent-tasks': { read: 'agent-development-evidence-handoff', work: 'orion-handoff' },
  'agent-android-phones': { read: 'multi-agent-browser-pool', work: 'orion-phone' },
  'coordinate-local-agents-with-orion-pm': { read: 'git-worktree-overlap-report', work: 'orion-pm' },
  'operating-ai-agents-windows-wsl-linux': { read: 'self-hosting-websites-and-apps', work: 'orion-skills' },
  'quality-video-on-local-hardware': { read: 'done-needs-a-receipt', work: 'agent-demo-video' },
  'multi-agent-browser-pool': { read: 'giving-your-agent-web-access', work: 'orion-browser' },
  'tesla-grok-starts-claude-code-on-home-pc': { read: 'openai-dot-starts-claude-code-sessions', work: 'orion-skills' },
  'openai-dot-starts-claude-code-sessions': {
    read: 'claude-code-controls-grok-bot',
    work: 'orion-phone',
    example: {
      href: '/proof?scenario=sandbox-drift#gate-simulator',
      title: 'Inspect a bounded execution boundary',
      description: 'Compare an unguarded run against a fail-closed start and action boundary with a verifiable receipt.',
    },
  },
  'the-fail-closed-harness': {
    read: 'regression-test-ai-agent-prompt-model-change',
    work: 'failclosed',
    example: {
      href: '/proof?scenario=failclosed-drift#gate-simulator',
      title: 'Inspect a simulated merge refusal',
      description: 'Compare advisory checks with a required gate and inspect the illustrative decision report.',
    },
  },
  'agent-built-infrastructure-you-can-trust': { read: 'the-fail-closed-harness', work: 'failclosed' },
  'off-budget-subagents-under-claude-code': { read: 'where-claude-code-usage-goes', work: 'orion-skills' },
  'giving-your-agent-web-access': { read: 'multi-agent-browser-pool', work: 'mcp-context-budget' },
  'why-agent-code-needs-layered-review': { read: 'regression-test-ai-agent-prompt-model-change', work: 'failclosed' },
  'governed-double-send-safe-delivery': {
    read: 'claude-code-controls-grok-bot',
    work: 'failclosed',
    example: {
      href: '/proof?scenario=failclosed-drift#gate-simulator',
      title: 'Inspect a fail-closed approval gate',
      description: 'Compare an advisory pass with a deterministic gate and decision report before an outbound send executes.',
    },
  },
  'why-llm-schemas-get-rejected': { read: 'regression-test-ai-agent-prompt-model-change', work: 'schemafit' },
  'verifier-abstention-not-refutation': { read: 'why-agent-code-needs-layered-review', work: 'proctor' },
  'self-hosting-websites-and-apps': {
    read: 'operating-ai-agents-windows-wsl-linux',
    work: 'localfiscal',
    example: {
      href: '/proof#independent',
      title: 'Inspect verifiable engineering proof',
      description: 'Review runnable verification commands and public evidence instead of marketing claims.',
    },
  },
  'pull-request-target-blocked-public-repos': { read: 'the-fail-closed-harness', work: 'failclosed' },
  'plugin-marketplace-listing-prep': { read: 'done-needs-a-receipt', work: 'proctor' },
  'pypi-trusted-publishing-reviewed-bytes': { read: 'plugin-marketplace-listing-prep', work: 'proctor' },
  'keep-ci-linter-exit-codes-honest': { read: 'pypi-trusted-publishing-reviewed-bytes', work: 'proctor' },
};

export function guideJourney(slug: string) {
  const choice = GUIDE_JOURNEYS[slug];
  if (!choice) return null;
  const read = GUIDES.find((guide) => guide.slug === choice.read);
  if (!read || read.slug === slug) throw new Error(`Invalid related guide for ${slug}: ${choice.read}`);
  const work = choice.work ? WORKS.find((item) => item.slug === choice.work) : undefined;
  if (choice.work && !work) throw new Error(`Invalid related project for ${slug}: ${choice.work}`);
  return { read, work, example: choice.example };
}

export const PRIORITY_GUIDE_SLUGS = [
  'regression-test-ai-agent-prompt-model-change',
  'where-claude-code-usage-goes',
  'claude-code-controls-grok-bot',
] as const;

export type CuratedGuideLensId = Exclude<GuideLensId, 'all'>;

export interface TopicClusterGuide {
  guide: GuideMeta;
  lensId: CuratedGuideLensId;
  lensLabel: string;
}

const CURATED_GUIDE_LENSES = GUIDE_LENSES.filter(
  (lens): lens is Exclude<(typeof GUIDE_LENSES)[number], { id: 'all' }> => lens.id !== 'all',
);

const ESSAY_CATEGORY_TO_LENS: Record<string, CuratedGuideLensId> = {
  Architecture: 'agent-systems',
  Enforcement: 'proof-review',
  Doctrine: 'governed-delivery',
};

function resolvePrimaryLensId(kind: 'guide' | 'essay' | 'diagram', currentSlug: string): CuratedGuideLensId {
  if (kind === 'guide') {
    const match = CURATED_GUIDE_LENSES.find((lens) => lens.slugs.includes(currentSlug));
    return match ? match.id : 'agent-systems';
  }
  if (kind === 'essay') {
    const essay = THOUGHTS.find((t) => t.slug === currentSlug);
    return (essay && ESSAY_CATEGORY_TO_LENS[essay.category]) || 'agent-systems';
  }
  const diagram = DIAGRAMS.find((d) => d.slug === currentSlug);
  const text = `${currentSlug} ${diagram?.title ?? ''} ${diagram?.caption ?? ''}`.toLowerCase();
  if (/review|receipt|verif|gate|fail-closed|monitor|audit|proof|abstain/.test(text)) {
    return 'proof-review';
  }
  if (/agent|model|schema|context|tool|memory|mcp|orchestr|graph/.test(text)) {
    return 'agent-systems';
  }
  return 'governed-delivery';
}

// Topic-clustered guide recommendations backed strictly by GUIDE_LENSES:
// same curated lens first, then other curated lenses in GUIDE_LENSES order.
export function selectTopicClusterGuides(
  kind: 'guide' | 'essay' | 'diagram',
  currentSlug: string,
  limit = 3,
): TopicClusterGuide[] {
  const primaryId = resolvePrimaryLensId(kind, currentSlug);
  const primary = CURATED_GUIDE_LENSES.find((lens) => lens.id === primaryId) ?? CURATED_GUIDE_LENSES[0];
  const others = CURATED_GUIDE_LENSES.filter((lens) => lens.id !== primary.id);
  const guideBySlug = new Map(GUIDES.map((g) => [g.slug, g] as const));

  const picked: TopicClusterGuide[] = [];
  const seen = new Set<string>(kind === 'guide' ? [currentSlug] : []);

  const takeFromLens = (lens: (typeof CURATED_GUIDE_LENSES)[number], cap: number) => {
    let added = 0;
    for (const slug of lens.slugs) {
      if (picked.length >= limit || added >= cap) break;
      if (seen.has(slug)) continue;
      const guide = guideBySlug.get(slug);
      if (!guide) continue;
      seen.add(slug);
      picked.push({ guide, lensId: lens.id, lensLabel: lens.label });
      added += 1;
    }
  };

  // Same lens first (leave at least one slot for another curated lens when limit > 1).
  const primaryCap = limit > 1 ? Math.max(1, limit - 1) : limit;
  takeFromLens(primary, primaryCap);
  for (const lens of others) {
    takeFromLens(lens, limit - picked.length);
  }
  if (picked.length < limit) {
    takeFromLens(primary, limit - picked.length);
  }
  return picked;
}

export interface GuideLensTrack<T extends { slug: string }> {
  id: CuratedGuideLensId;
  label: string;
  description: string;
  guides: T[];
}

// Organize /guides into the 3 existing curated GUIDE_LENSES tracks plus any
// unlensed guides so no published guide disappears from the index and no new
// taxonomy is invented.
export function groupGuidesByLensTracks<T extends { slug: string }>(
  guides: readonly T[],
): { tracks: GuideLensTrack<T>[]; unlensed: T[] } {
  const tracks: GuideLensTrack<T>[] = CURATED_GUIDE_LENSES.map((lens) => ({
    id: lens.id,
    label: lens.label,
    description: lens.description,
    guides: guides.filter((guide) => guideMatchesLens(guide, lens.id)),
  }));
  const unlensed = guides.filter(
    (guide) => !CURATED_GUIDE_LENSES.some((lens) => guideMatchesLens(guide, lens.id)),
  );
  return { tracks, unlensed };
}
