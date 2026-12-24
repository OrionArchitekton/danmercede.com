import { LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
}

export interface Pillar {
  title: string;
  icon: LucideIcon;
  description?: string;
}

export interface Venture {
  name: string;
  role: string;
  description: string;
  ecosystemRole: string;
  systemRelationship: string;
  operatingConstraints: string;
  link?: string;
  status: string;
  logo: string;
  slug: string;
}

import type { ProofCaseEvidenceClass } from './data/proofCases';

export interface Thought {
  title: string;
  preview: string;
  date: string;
  category: string;
  // Per-thought route slug (substrate `slug`). Drives /thoughts/<slug> routing,
  // prerender, and sitemap parity (round-2 R2).
  slug: string;
  // Full rendered essay body (substrate canonical markdown body, blank-line-
  // separated paragraphs). Baked into the served per-thought page so no-JS
  // answer engines read the full corpus, not just the `preview` lead (R1).
  body: string;
}

export interface Guide {
  title: string;
  slug: string;          // /guides/<slug> routing + sitemap parity
  date: string;          // YYYY-MM-DD (original publish date)
  modified?: string;     // YYYY-MM-DD of a substantive content change; drives sitemap/Article freshness, never a build or reread stamp
  reviewed?: string;     // YYYY-MM-DD of the last full reread for accuracy; a reread stamp, NOT a "last tested" claim
  automated?: true;      // set by the automated guides pipeline when no human reread the guide; never together with reviewed
  youtube?: string;      // optional 11-character YouTube video id; renders the click-to-load player (specs/guide-video-embed-spec.md)
  image?: string;        // optional representative local raster under /assets/guides/; used for search and sharing
  imageAlt?: string;     // required with image; describes the figure, not the site-wide author card
  category: string;      // surface label, e.g. "Self-Hosting"
  description: string;   // meta description (head + JSON-LD)
  lead: string;          // positioning line rendered under the H1
  body: string;          // full markdown body (rendered by the in-house Markdown renderer)
}

// A proof case (/proof/cases/<slug>): a real, sourced case narrative compiled from
// content/cases/*.md with the guides frontmatter contract plus hash-bound review
// integrity (`reviewed` + `reviewedSha256`) and strict evidence classification.
// Never automated: a case makes real-world claims, so scripts/compileCases.mjs
// refuses `automated: true`.
export type ProofCase = Omit<Guide, 'automated'> & {
  evidenceClass: ProofCaseEvidenceClass;
  reviewedSha256?: string;
  sourceRepo?: string;
  sourceRepoLabel?: string;
};

export interface Diagram {
  title: string;
  slug: string;          // /diagrams/<slug> routing + sitemap parity
  date: string;          // YYYY-MM-DD (publish date; drives sitemap lastmod)
  alt: string;           // substrate alt_text — baked <img alt> + ImageObject.description + crawl body
  caption: string;       // substrate caption — visible <figcaption> + meta description
  src: string;           // public asset on .com: /assets/diagrams/<slug>.<ext>
}

export interface Work {
  title: string;
  description: string;
  category: string;        // surface label, e.g. "Open Source"
  repo: string;            // codeRepository URL (GitHub) — drives the JSON-LD codeRepository
  link?: string;           // primary external link (defaults to repo if absent)
  gist?: string;           // optional supporting gist URL surfaced as a sample
  video?: string;          // optional demo video URL (e.g. YouTube)
  license?: string;        // e.g. "MIT"
  date?: string;           // YYYY-MM-DD (shipped/published)
  slug: string;
}

export interface Belief {
  statement: string;
  detail: string;
}

export interface Resource {
  title: string;
  description: string;
  category: 'lead-magnet' | 'template' | 'sales-collateral' | 'diagram' | 'deck';
  fileName: string;
  filePath: string;
  enforcementLayers: number[];
  enforcementLayer: number;
  riskDomain: string;
  gated: boolean;
  enforcementPoint: string;
  artifactType: 'evidence-pack' | 'blueprint' | 'template' | 'one-sheet' | 'diagram' | 'deck';
  fileType: 'pdf' | 'docx' | 'pptx';
  fileSize: string;
  // Plain label shown on /proof (e.g. "Speaker one-sheet"); says what the file is.
  downloadLabel?: string;
}

export interface CaseStudyMetric {
  label: string;
  value: string;
}

export interface CaseStudy {
  title: string;
  slug: string;
  industry: string;
  enforcementLayers: number[];
  layerNames: string[];
  metrics?: CaseStudyMetric[];
  description: string;
  fileName: string;
  filePath: string;
  enforcementPoints: string[];
  commercialMapping: string[];
  relatedWorkSlug: string;
  relatedWorkNote: string;
  relatedDiagramSlug: string;
}
export interface EvidenceClaim {
  /**
   * 'check' means the claim is independently reproducible and MUST ship a
   * concrete verify plus a source href. 'limitation' is an editorial statement
   * about the strength of the evidence, which cannot be measured and therefore
   * must NOT pretend to carry a check. Keeping them distinct is what stops the
   * page promising a verification it cannot deliver.
   */
  kind: 'check' | 'limitation';
  /** One factual sentence. Every number here must be reproducible by `verify`. */
  claim: string;
  /** Required for kind 'check': a runnable command or a URL, never a placeholder. */
  verify?: string;
  verifyKind?: 'command' | 'url';
  /**
   * One source URL per fact the claim asserts. A claim naming three repositories
   * carries three sources, so a reader is never asked to accept part of a
   * multi-target claim on the strength of a single link.
   */
  sources?: string[];
}

export interface EvidenceTier {
  id: string;
  title: string;
  /** What KIND of evidence this tier is, stated plainly so tiers are not conflated. */
  note: string;
  claims: EvidenceClaim[];
}

export interface NoteExternalContext {
  whyItMatters?: string;
  plainTermsNote?: string;
  guideUrl?: string;
  guideLabel?: string;
}

export interface NoteImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface Note {
  title: string;
  slug: string;
  date: string;
  type: string;
  context: string;
  tags: string[];
  claim: string;
  implication?: string;
  status?: string;
  whatBroke?: string;
  whatChanged?: string;
  hypothesis?: string;
  constraint?: string;
  result?: string;
  resultDetails?: string;
  nextStep?: string;
  openQuestion?: string;
  archiveNotice?: string;
  externalContext?: NoteExternalContext;
  image?: NoteImage;
  body: string;
}

export type ThoughtMeta = Omit<Thought, 'body'> & { readingMinutes?: number; wordCount?: number };
export type GuideMeta = Omit<Guide, 'body'> & { readingMinutes?: number; formatLabels?: string[] };
export type NoteMeta = Pick<Note, 'title' | 'slug' | 'date' | 'type' | 'context' | 'tags' | 'claim' | 'implication'>;
export type NoteSeo = Pick<Note, 'slug' | 'title' | 'date' | 'claim'>;

export type WorkCategory = 'Open Source' | 'Agent Project' | 'Personal Project';

export type WorkClassification =
  | 'open-source-tool'
  | 'internal-system'
  | 'prototype'
  | 'hackathon-prototype'
  | 'personal-project';

export interface ShowcaseLink {
  label: string;
  url: string;
  primary?: boolean;
}

export interface ShowcaseCommandRow {
  name: string;
  description: string;
}

export interface ShowcaseDemoLine {
  kind: 'command' | 'output' | 'comment';
  text: string;
  tone?: 'ok' | 'fail' | 'muted';
}

export interface ShowcaseQuickstartBlock {
  title: string;
  note?: string;
  command: string;
}

export interface ShowcasePoint {
  title: string;
  body: string;
}

export interface ShowcaseFamily {
  prefix: string;
  name: string;
  url: string;
  description: string;
  workflowLabel?: string;
  workflowUrl?: string;
}

export interface ShowcaseRecordedDemo {
  slug: string;
  title: string;
  posterSrc: string;
  videoSrc: string;
  captionsSrc: string;
  badge?: string;          // default: "Recorded CLI Run"
  disclosure: string;
  transcript: string;
  publishedVideo?: string | null;
}

export interface ShowcaseGalleryImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
}

export interface ShowcaseGallery {
  heading: string;
  images: ShowcaseGalleryImage[];
}

export interface ShowcaseEpisodeVideo {
  heading: string;
  youtubeId: string;
  title: string;
  disclosure: string;
  transcript: string;
}

export interface ShowcaseYouTubeVideo {
  youtubeId: string;
  title: string;
  caption: string;
}

export interface ShowcaseInteractiveDemo {
  label: string;
  url: string;
}

export interface ShowcaseWalkthroughSummary {
  heading: string;
  steps: string[];
  metrics: { label: string; value: string; accent?: boolean }[];
  notes: string[];
  disclaimer: string;
}

export interface ShowcaseDossierLine {
  id: string;
  group: 'summary' | 'high' | 'medium' | 'low' | 'questions' | 'notice';
  badge: string;
  text: string;
}

export interface ShowcaseSkillCatalog {
  version: string;
  totalSkills: number;
  codexStarter: string[];
  categories: Record<string, 'gates' | 'verification' | 'workflow' | 'ops'>;
}

export interface ShowcaseMetricHighlight {
  label: string;
  value: string;
  detail: string;
}

export interface WorkShowcaseSummary {
  slug: string;
  routePath: string;
  title: string;
  category: WorkCategory;
  classification: WorkClassification;
  classificationLabel: string;
  metaDescription: string;
  canonical: string;
  repoUrl: string;
  license?: string;
  date?: string;
  hasRecordedDemo: boolean;
  ogImage?: string;        // 1200x630 share image; defaults to the site card
  ogImageAlt?: string;
}

export interface WorkShowcase extends WorkShowcaseSummary {
  tagline: string;
  description: string;
  stack: string;
  provenanceNote: string;
  interactiveDemo?: ShowcaseInteractiveDemo;
  credibility: string;
  originNote?: string;
  notice?: string;
  family?: ShowcaseFamily;
  problem: {
    heading: string;
    body: string;
    paragraphs?: string[];
  };
  whatItDoes: {
    heading: string;
    body: string;
    paragraphs?: string[];
  };
  cta: {
    primaryLabel: string;
    primaryUrl: string;
    secondaryLabel?: string;
    secondaryUrl?: string;
  };
  recordedDemo?: ShowcaseRecordedDemo;
  gallery?: ShowcaseGallery;
  episode?: ShowcaseEpisodeVideo;
  video?: ShowcaseYouTubeVideo;
  walkthrough?: ShowcaseWalkthroughSummary;
  supportsWorktreeObservationDemo?: boolean;
  dossierSamples?: ShowcaseDossierLine[];
  metricHighlights?: ShowcaseMetricHighlight[];
  skillCatalog?: ShowcaseSkillCatalog;
  stages?: {
    heading: string;
    intro: string;
    rows: ShowcaseCommandRow[];
  };
  quickstart: {
    heading: string;
    intro: string;
    pluginNote?: string;
    outro?: string;
    blocks: ShowcaseQuickstartBlock[];
  };
  commands: ShowcaseCommandRow[];
  commandsHeading?: string;
  demo?: {
    heading: string;
    intro: string;
    lines: ShowcaseDemoLine[];
  };
  differentiators: {
    heading: string;
    points: ShowcasePoint[];
  };
  safety?: {
    heading: string;
    points: ShowcasePoint[];
  };
  costs?: {
    heading: string;
    points: ShowcasePoint[];
  };
  links: ShowcaseLink[];
  footerNote: string;
  trackBBridge?: {         // left out for personal projects, which sell nothing
    heading: string;
    body: string;
    ctaLabel: string;
    ctaHref: string;
    fallbackHref: string;
  };
}

export interface RetiredWorkRedirect {
  slug: string;
  source: string;
  destination: '/works';
  permanent: true;
  reason: string;
}
