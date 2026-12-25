import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, Play } from 'lucide-react';
import type {
  ShowcaseDemoLine,
  ShowcaseDossierLine,
  ShowcaseEpisodeVideo,
  ShowcaseGallery,
  ShowcaseRecordedDemo,
  ShowcaseSkillCatalog,
  ShowcaseYouTubeVideo,
  WorkShowcase,
} from '../types';
import {
  WORK_SHOWCASE_LOADERS,
  findRetiredWorkRedirect,
  findWorkShowcaseSummary,
  normalizeWorkSlug,
} from '../worksShowcaseIndex';
import { OIA_TRACK_B_LIVE } from '../analytics/oiaBridgeConfig';
import { useInitialWorkShowcase } from './WorkShowcaseContext';

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

function externalLinkProps(href: string): { target?: string; rel?: string } {
  if (!isExternalHref(href)) return {};
  try {
    const u = new URL(href);
    if (u.origin === 'https://www.danmercede.com' || u.origin === 'https://danmercede.com') {
      return {};
    }
  } catch {
    return {};
  }
  return { target: '_blank', rel: 'noopener noreferrer' };
}

function statusPillClass(name: string): string {
  const upper = name.toUpperCase();
  if (
    upper.includes('MERGE_READY') ||
    upper.includes('ALLOW') ||
    upper.includes('PASS') ||
    upper.includes('SUPPORTED') ||
    upper === 'EXIT 0'
  ) {
    return 'border-emerald-400/45 bg-navy-midnight text-emerald-300';
  }
  if (
    upper.includes('BLOCK') ||
    upper.includes('FAIL') ||
    upper.includes('DENY') ||
    upper.includes('CONTRADICTED') ||
    upper === 'EXIT 1'
  ) {
    return 'border-red-400/45 bg-navy-midnight text-red-300';
  }
  if (upper.includes('QUARANTINE') || upper.includes('REVIEW') || upper === 'EXIT 3') {
    return 'border-amber-400/45 bg-navy-midnight text-amber-300';
  }
  return 'border-copper-500/40 bg-navy-midnight text-copper-300';
}

function demoToneClass(tone?: ShowcaseDemoLine['tone']): string {
  if (tone === 'ok') return 'text-emerald-300';
  if (tone === 'fail') return 'text-red-300';
  if (tone === 'muted') return 'text-slate-400';
  return 'text-slate-200';
}

const CommandSnippet: React.FC<{ title: string; note?: string; command: string }> = ({
  title,
  note,
  command,
}) => {
  const [copied, setCopied] = useState(false);
  const [canCopy, setCanCopy] = useState(false);

  useEffect(() => {
    setCanCopy(typeof navigator !== 'undefined' && Boolean(navigator.clipboard));
  }, []);

  const handleCopy = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(command).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }).catch(() => {});
  };

  return (
    <div className="meridian-plate rounded-lg p-5">
      {/* The button has its own room above the command, so it never covers the text.
          The row keeps its height before the button appears (it needs a clipboard). */}
      <div className="mb-3 flex min-h-[44px] items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          {note && <span className="min-w-0 break-words font-mono text-xs text-slate-400">{note}</span>}
        </div>
        {canCopy && (
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy command: ${title}`}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-sm border border-white/15 bg-navy-deep px-3 py-1.5 font-mono text-xs text-slate-200 transition-colors hover:border-copper-500/60 hover:text-copper-300"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
      </div>
      <pre
        tabIndex={0}
        className="overflow-x-auto rounded-sm border border-white/10 bg-navy-midnight p-4 font-mono text-[13px] leading-relaxed text-slate-200"
      >
        <code>{command}</code>
      </pre>
    </div>
  );
};

const RecordedDemoSection: React.FC<{ demo: ShowcaseRecordedDemo }> = ({ demo }) => (
  <section id="recorded-demo" aria-labelledby="heading-recorded-demo" className="meridian-plate rounded-lg p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 id="heading-recorded-demo" className="text-2xl font-medium text-white">
        {demo.title}
      </h2>
      <span className="rounded-xs border border-copper-500/35 bg-copper-500/12 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-copper-300">
        {demo.badge ?? 'Recorded CLI Run'}
      </span>
    </div>

    <video
      controls
      playsInline
      preload="none"
      poster={demo.posterSrc}
      width={1920}
      height={1080}
      aria-labelledby="heading-recorded-demo"
      aria-describedby="recorded-demo-disclosure"
      className="w-full rounded-sm border border-white/10 bg-navy-midnight"
    >
      <source src={demo.videoSrc} type="video/mp4" />
      <track kind="captions" src={demo.captionsSrc} srcLang="en" label="English" />
      Your browser cannot play this video. Use the download link below.
    </video>

    <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
      <a
        href={demo.videoSrc}
        download
        className="inline-flex min-h-[44px] items-center rounded-sm border border-white/15 bg-navy-midnight px-4 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-copper-500/50 hover:text-copper-300"
      >
        Download demo MP4
      </a>
      {demo.publishedVideo && (
        <a
          href={demo.publishedVideo}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-copper-300 underline underline-offset-4 hover:text-copper-400"
        >
          Watch original on YouTube
          <ExternalLink className="ml-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      )}
    </div>

    <p id="recorded-demo-disclosure" className="mt-3 text-xs leading-relaxed text-slate-400">
      {demo.disclosure}
    </p>

    {demo.transcript && (
      <details className="mt-4 rounded-sm border border-white/10 bg-navy-midnight px-4 py-1 text-sm leading-relaxed text-slate-300">
        <summary className="min-h-[44px] cursor-pointer py-2.5 font-medium text-white hover:text-copper-300">
          Read transcript
        </summary>
        <p className="mb-3 mt-1">{demo.transcript}</p>
      </details>
    )}
  </section>
);

// A plain row of pictures from the work itself.
const GallerySection: React.FC<{ gallery: ShowcaseGallery }> = ({ gallery }) => (
  <section id="gallery" aria-labelledby="heading-gallery" className="meridian-plate rounded-lg p-6">
    <h2 id="heading-gallery" className="mb-4 text-2xl font-medium text-white">
      {gallery.heading}
    </h2>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {gallery.images.map((image) => (
        <figure key={image.src}>
          <img
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
            className="h-auto w-full rounded-sm border border-white/10 bg-navy-midnight"
          />
          {image.caption && (
            <figcaption className="mt-2 text-sm leading-relaxed text-slate-300">{image.caption}</figcaption>
          )}
        </figure>
      ))}
    </div>
  </section>
);

const EpisodeVideoSection: React.FC<{ episode: ShowcaseEpisodeVideo }> = ({ episode }) => {
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) frameRef.current?.focus();
  }, [playing]);

  if (!YOUTUBE_ID_RE.test(episode.youtubeId)) return null;

  return (
    <section id="episode-demo" aria-labelledby="heading-episode-demo" className="meridian-plate rounded-lg p-6">
      <h2 id="heading-episode-demo" className="text-2xl font-medium text-white mb-4">
        {episode.heading}
      </h2>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="relative mx-auto w-full max-w-[280px] shrink-0 aspect-[9/16] overflow-hidden rounded-lg border border-white/10 bg-navy-midnight sm:mx-0">
          {playing ? (
            <iframe
              ref={frameRef}
              src={`https://www.youtube-nocookie.com/embed/${episode.youtubeId}?autoplay=1&rel=0`}
              title={`Video: ${episode.title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 h-full w-full border-0"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Play video: ${episode.title}`}
              className="group absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-4 bg-navy-deep text-white transition-colors hover:bg-navy-midnight"
            >
              <span className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
                Daily YouTube Short
              </span>
              <span
                aria-hidden="true"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-copper-500 text-slate-950 transition-transform duration-200 group-hover:scale-105"
              >
                <Play className="h-6 w-6 fill-current" />
              </span>
              <span className="px-4 text-center text-sm font-medium text-copper-300">
                Play episode
              </span>
            </button>
          )}
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-slate-300">
          <p>{episode.disclosure}</p>
          <p className="text-xs text-slate-400">
            Pressing play loads YouTube in privacy-enhanced mode (youtube-nocookie.com).
          </p>
          <a
            href={`https://www.youtube.com/shorts/${episode.youtubeId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center font-medium text-copper-300 underline underline-offset-4 hover:text-copper-400"
          >
            Watch on YouTube
            <ExternalLink className="ml-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};

const YouTubeVideoSection: React.FC<{ video: ShowcaseYouTubeVideo }> = ({ video }) => {
  const [playing, setPlaying] = useState(false);

  if (!YOUTUBE_ID_RE.test(video.youtubeId)) return null;

  return (
    <section id="video-demo" aria-labelledby="heading-video-demo" className="meridian-plate rounded-lg p-6">
      <h2 id="heading-video-demo" className="text-2xl font-medium text-white mb-4">
        {video.title}
      </h2>
      <div className="relative aspect-video w-full overflow-hidden rounded-sm border border-white/10 bg-navy-midnight">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${video.title}`}
            className="group absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-3 bg-navy-deep text-white transition-colors hover:bg-navy-midnight"
          >
            <span
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-copper-500 text-slate-950 transition-transform duration-200 group-hover:scale-105"
            >
              <Play className="h-6 w-6 fill-current" />
            </span>
            <span className="text-sm font-medium text-copper-300">Load YouTube walkthrough</span>
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-slate-400">{video.caption}</p>
        <a
          href={`https://youtu.be/${video.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center text-xs font-mono text-copper-300 underline underline-offset-4 hover:text-copper-400"
        >
          Open on YouTube
          <ExternalLink className="ml-1 h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
};

const WorktreeObservationDemo: React.FC = () => {
  const [partial, setPartial] = useState(false);

  return (
    <section aria-labelledby="heading-worktree-observation" className="meridian-plate rounded-lg p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="heading-worktree-observation" className="text-2xl font-medium text-white">
          Coverage vs. overlap state
        </h2>
        <button
          type="button"
          onClick={() => setPartial((p) => !p)}
          aria-pressed={partial}
          className="inline-flex min-h-[44px] items-center rounded-sm border border-copper-500/45 bg-navy-midnight px-3.5 py-2 font-mono text-xs text-copper-300 transition-colors hover:border-copper-300 hover:text-white"
        >
          {partial ? 'Show complete coverage' : 'Simulate unavailable repo'}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-4 rounded-sm border border-white/10 bg-navy-midnight p-5 font-mono text-sm sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-400">main</p>
          <p className="mt-1 text-slate-200">clean</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">worker-a</p>
          <p className="mt-1 text-copper-300 break-all">shared.txt</p>
        </div>
        <div>
          <p className="text-xs text-slate-400">worker-b</p>
          <p className="mt-1 text-copper-300 break-all">shared.txt</p>
        </div>
        {partial && (
          <div className="sm:col-span-3 border-t border-white/10 pt-3">
            <p className="text-xs text-slate-400">unavailable selection</p>
            <p className="mt-1 text-amber-300">not observed</p>
          </div>
        )}
      </div>
      <div aria-live="polite" className="mt-4 rounded-sm border border-white/10 bg-navy-midnight/60 p-4 font-mono text-xs">
        <p className={partial ? 'text-amber-300 font-semibold' : 'text-red-300 font-semibold'}>
          {partial ? 'PARTIAL COVERAGE · EXIT 3' : 'COMPLETE COVERAGE · EXIT 1'}
        </p>
        <p className="mt-1 text-copper-300">
          {partial ? 'Observed subset: 1 shared path · 1 worktree pair' : '1 shared path · 1 worktree pair'}
        </p>
        <p className="mt-2 text-slate-300 font-sans">
          {partial
            ? 'One added repository is unavailable. Registered total: unknown. The observed pair remains a subset.'
            : 'All three registered worktrees were observed. The two dirty checkouts share one exact path.'}
        </p>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Illustration of the guide example. A shared path is an observation; it does not establish a merge conflict or task ownership.
      </p>
    </section>
  );
};

const DossierInspectorSection: React.FC<{ lines: ShowcaseDossierLine[] }> = ({ lines }) => {
  const [filter, setFilter] = useState<'all' | 'high' | 'questions' | 'summary'>('all');
  const visible = lines.filter((line) => {
    if (filter === 'all') return true;
    if (filter === 'high') return line.group === 'high';
    if (filter === 'questions') return line.group === 'questions';
    return line.group === 'summary' || line.group === 'notice';
  });

  const filters: Array<{ id: 'all' | 'high' | 'questions' | 'summary'; label: string }> = [
    { id: 'all', label: 'Full Dossier (9)' },
    { id: 'high', label: 'High Risk Traps (2)' },
    { id: 'questions', label: 'Questions to Ask (2)' },
    { id: 'summary', label: 'Plain Summary (2)' },
  ];

  return (
    <section aria-labelledby="heading-dossier-inspector" className="meridian-plate rounded-lg p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 id="heading-dossier-inspector" className="text-2xl font-medium text-white">
            Frozen Claude dossier inspector
          </h2>
          <p className="mt-1 font-mono text-xs text-slate-400">
            claude-sonnet-4-6 · temperature 0 · sample lease (tenant view)
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Dossier slice filter">
          {filters.map((item) => {
            const active = item.id === filter;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={
                  active
                    ? 'inline-flex min-h-[44px] items-center rounded-full border border-copper-300 bg-copper-300 px-3.5 py-1.5 font-mono text-xs font-semibold text-slate-950'
                    : 'inline-flex min-h-[44px] items-center rounded-full border border-white/15 bg-navy-midnight px-3.5 py-1.5 font-mono text-xs text-slate-200 transition-colors hover:border-copper-500/50 hover:text-white'
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
      <ul className="mt-4 space-y-2.5">
        {visible.map((line) => (
          <li
            key={line.id}
            className="flex flex-col gap-2 rounded-sm border border-white/10 bg-navy-midnight p-3.5 sm:flex-row sm:items-center sm:gap-4"
          >
            <span className="inline-block w-16 shrink-0 rounded-xs border border-copper-500/40 bg-navy-deep px-2 py-0.5 text-center font-mono text-[11px] font-semibold text-copper-300">
              {line.badge}
            </span>
            <span className="text-sm leading-relaxed text-slate-200">{line.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

const SkillCatalogSection: React.FC<{
  catalog: ShowcaseSkillCatalog;
  commands: WorkShowcase['commands'];
}> = ({ catalog, commands }) => {
  const [cat, setCat] = useState<'all' | 'gates' | 'verification' | 'workflow' | 'ops'>('all');
  const [query, setQuery] = useState('');
  const norm = query.trim().toLowerCase();

  const visible = commands.filter((cmd) => {
    const cmdCat = catalog.categories[cmd.name] ?? 'workflow';
    const matchCat = cat === 'all' || cmdCat === cat;
    const matchQ = !norm || `${cmd.name} ${cmd.description}`.toLowerCase().includes(norm);
    return matchCat && matchQ;
  });

  const options: Array<{ id: 'all' | 'gates' | 'verification' | 'workflow' | 'ops'; label: string }> = [
    { id: 'all', label: `All (${catalog.totalSkills})` },
    { id: 'gates', label: 'Gates & Safety' },
    { id: 'verification', label: 'Verification & QA' },
    { id: 'workflow', label: 'Workflow & Research' },
    { id: 'ops', label: 'Ops & Publishing' },
  ];

  return (
    <section id="skill-catalog" aria-labelledby="heading-skill-catalog" className="meridian-plate rounded-lg p-6">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="heading-skill-catalog" className="text-2xl font-medium text-white">
            Skill catalog ({catalog.version})
          </h2>
          <span className="font-mono text-xs text-copper-300">
            Codex starter: {catalog.codexStarter.join(' · ')}
          </span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter skills by category">
            {options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={cat === opt.id}
                onClick={() => setCat(opt.id)}
                className={
                  cat === opt.id
                    ? 'inline-flex min-h-[44px] items-center rounded-full border border-copper-300 bg-copper-300 px-3.5 py-1.5 font-mono text-xs font-semibold text-slate-950'
                    : 'inline-flex min-h-[44px] items-center rounded-full border border-white/15 bg-navy-midnight px-3.5 py-1.5 font-mono text-xs text-slate-200 transition-colors hover:border-copper-500/50'
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
          <label className="block sm:w-64">
            <span className="sr-only">Search skills</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Filter ${catalog.totalSkills} skills...`}
              className="min-h-[44px] w-full rounded-sm border border-white/15 bg-navy-midnight px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-copper-300 focus:outline-none"
            />
          </label>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((cmd) => (
          <div key={cmd.name} className="rounded-sm border border-white/10 bg-navy-midnight p-4">
            <dt className="font-mono text-sm font-semibold text-copper-300">{cmd.name}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-slate-300">{cmd.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export interface WorkShowcasePageProps {
  slugOverride?: string;
}

export const WorkShowcasePage: React.FC<WorkShowcasePageProps> = ({ slugOverride }) => {
  const params = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const slug = normalizeWorkSlug(slugOverride ?? params.slug);
  const retired = findRetiredWorkRedirect(slug);
  const summary = findWorkShowcaseSummary(slug);
  const ssrOrPreloaded = useInitialWorkShowcase(slug);

  const [showcase, setShowcase] = useState<WorkShowcase | null>(ssrOrPreloaded);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (retired) {
      navigate(retired.destination, { replace: true });
      return;
    }
    if (ssrOrPreloaded && ssrOrPreloaded.slug === slug) {
      setShowcase(ssrOrPreloaded);
      setLoadFailed(false);
      return;
    }
    // Own entries only: a slug like "constructor" would otherwise find a property
    // every object inherits, and calling it would crash the page instead of the 404.
    const loader = Object.prototype.hasOwnProperty.call(WORK_SHOWCASE_LOADERS, slug) ? WORK_SHOWCASE_LOADERS[slug] : undefined;
    if (!loader) {
      setShowcase(null);
      return;
    }
    let active = true;
    setLoadFailed(false);
    loader()
      .then((mod) => {
        if (active) setShowcase(mod.default);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [slug, retired, navigate, ssrOrPreloaded]);

  if (retired) {
    return (
      <div className="pt-20 min-h-[60vh] flex items-center justify-center px-6">
        <div className="max-w-lg text-center">
          <h1 className="text-3xl font-bold text-white mb-4">Showcase Retired</h1>
          <p className="text-slate-300 mb-6">{retired.reason}</p>
          <Link
            to={retired.destination}
            className="inline-flex min-h-[44px] items-center rounded-sm bg-copper-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-copper-400"
          >
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Continue to Works
          </Link>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="pt-20 min-h-[60vh] flex items-center justify-center px-6">
        <div className="max-w-lg text-center">
          <h1 className="text-3xl font-bold text-white mb-4">Work Showcase Not Found</h1>
          <p className="text-slate-300 mb-6">
            The requested project route is not in the active catalog.
          </p>
          <Link
            to="/works"
            className="inline-flex min-h-[44px] items-center rounded-sm bg-copper-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-copper-400"
          >
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to Works
          </Link>
        </div>
      </div>
    );
  }

  if (!showcase) {
    return (
      <div className="pt-24 pb-20 px-6 max-w-5xl mx-auto">
        <Link
          to="/works"
          className="inline-flex min-h-[44px] items-center font-mono text-xs text-copper-300 hover:text-copper-400 mb-6"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Works
        </Link>
        <h1 className="text-4xl font-bold text-white mb-4">{summary.title}</h1>
        <p className="text-lg text-slate-200 max-w-[62ch]">{summary.metaDescription}</p>
        {loadFailed && (
          <p className="mt-6 text-sm text-amber-300">
            Could not load extended showcase details. Check the repository link below.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="pt-20 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/works"
          className="inline-flex min-h-[44px] items-center font-mono text-xs text-copper-300 hover:text-copper-400 transition-colors"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Back to Works
        </Link>
        <span className="rounded-xs border border-copper-500/35 bg-copper-500/12 px-2.5 py-1 font-mono text-[11px] text-copper-300">
          {showcase.classificationLabel}
        </span>
      </div>

      {/* Hero: H1 followed directly by tagline <p> to keep answer-first token budget tight */}
      <header className="meridian-plate-accent rounded-lg p-6 md:p-10">
        <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight mb-4">
          {showcase.title}
        </h1>
        <p className="text-lg md:text-xl text-slate-200 leading-relaxed max-w-[62ch]">
          {showcase.tagline}
        </p>

        <p className="mt-4 font-mono text-xs leading-relaxed text-slate-400">
          {showcase.credibility}
        </p>

        {showcase.originNote && (
          <p className="mt-3 text-sm text-slate-300">{showcase.originNote}</p>
        )}

        {/* A personal project says so once, in the badge above. */}
        {showcase.classification !== 'personal-project' && (
          <p className="mt-3 text-xs text-slate-400">
            Provenance: {showcase.provenanceNote}
          </p>
        )}

        {showcase.notice && (
          <div
            role="note"
            className="mt-5 rounded-sm border-l-2 border-copper-500 bg-navy-midnight/85 px-4 py-3 text-sm leading-relaxed text-slate-200"
          >
            {showcase.notice}
          </div>
        )}

        {showcase.family && (
          <div className="mt-5 rounded-sm border border-white/10 bg-navy-midnight/75 px-4 py-3 text-xs text-slate-300">
            <span>{showcase.family.prefix} </span>
            <a
              href={showcase.family.url}
              {...externalLinkProps(showcase.family.url)}
              className="font-semibold text-copper-300 underline underline-offset-4 hover:text-copper-400"
            >
              {showcase.family.name}
            </a>
            <span>: {showcase.family.description}</span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={showcase.cta.primaryUrl}
            {...externalLinkProps(showcase.cta.primaryUrl)}
            className="inline-flex min-h-[44px] items-center rounded-sm bg-copper-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-copper-400"
          >
            {showcase.cta.primaryLabel}
            {isExternalHref(showcase.cta.primaryUrl) && (
              <ExternalLink className="ml-2 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </a>
          {showcase.cta.secondaryLabel && showcase.cta.secondaryUrl && (
            <a
              href={showcase.cta.secondaryUrl}
              {...externalLinkProps(showcase.cta.secondaryUrl)}
              className="inline-flex min-h-[44px] items-center rounded-sm border border-white/15 bg-navy-midnight px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-copper-500/60 hover:text-copper-300"
            >
              {showcase.cta.secondaryLabel}
              {isExternalHref(showcase.cta.secondaryUrl) && (
                <ExternalLink className="ml-2 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </a>
          )}
          {showcase.interactiveDemo && (
            <a
              href={showcase.interactiveDemo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-sm border border-copper-500/45 bg-navy-deep px-4 py-2.5 font-mono text-xs text-copper-300 transition-colors hover:border-copper-300 hover:text-white"
            >
              {showcase.interactiveDemo.label}
              <ExternalLink className="ml-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      {/* Media / Interactive Demonstration */}
      {showcase.recordedDemo && <RecordedDemoSection demo={showcase.recordedDemo} />}
      {showcase.gallery && <GallerySection gallery={showcase.gallery} />}
      {showcase.episode && <EpisodeVideoSection episode={showcase.episode} />}
      {showcase.video && <YouTubeVideoSection video={showcase.video} />}
      {showcase.supportsWorktreeObservationDemo && <WorktreeObservationDemo />}

      {showcase.metricHighlights && showcase.metricHighlights.length > 0 && (
        <section aria-labelledby="heading-metric-highlights">
          <h2 id="heading-metric-highlights" className="text-2xl font-medium text-white mb-4">
            Architecture properties
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {showcase.metricHighlights.map((item) => (
              <div key={item.label} className="meridian-plate rounded-lg p-5">
                <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-copper-300">{item.value}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {showcase.dossierSamples && showcase.dossierSamples.length > 0 && (
        <DossierInspectorSection lines={showcase.dossierSamples} />
      )}

      {showcase.walkthrough && (
        <section aria-labelledby="heading-walkthrough" className="meridian-plate rounded-lg p-6 space-y-5">
          <h2 id="heading-walkthrough" className="text-2xl font-medium text-white">
            {showcase.walkthrough.heading}
          </h2>
          <ol className="grid grid-cols-1 gap-3 border-y border-white/10 py-4 text-sm sm:grid-cols-3">
            {showcase.walkthrough.steps.map((step) => (
              <li key={step} className="font-mono text-copper-300">
                {step}
              </li>
            ))}
          </ol>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {showcase.walkthrough.metrics.map((m) => (
              <div key={m.label} className="rounded-sm border border-white/10 bg-navy-midnight p-4 font-mono">
                <p className="text-xs text-slate-400">{m.label}</p>
                <p className={`mt-1 text-xl font-semibold ${m.accent ? 'text-copper-300' : 'text-white'}`}>
                  {m.value}
                </p>
              </div>
            ))}
          </div>
          <ul className="space-y-1 text-sm text-slate-300">
            {showcase.walkthrough.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="text-xs text-slate-400">{showcase.walkthrough.disclaimer}</p>
        </section>
      )}

      {/* Problem & Mechanism */}
      <section aria-labelledby="heading-problem-mechanism" className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="meridian-plate rounded-lg p-6 space-y-3">
          <h2 id="heading-problem-mechanism" className="text-2xl font-medium text-white">
            {showcase.problem.heading}
          </h2>
          <p className="text-sm leading-relaxed text-slate-200">{showcase.problem.body}</p>
          {showcase.problem.paragraphs?.map((para) => (
            <p key={para} className="text-sm leading-relaxed text-slate-300">
              {para}
            </p>
          ))}
        </div>

        <div className="meridian-plate rounded-lg p-6 space-y-3">
          <h2 className="text-2xl font-medium text-white">{showcase.whatItDoes.heading}</h2>
          <p className="text-sm leading-relaxed text-slate-200">{showcase.whatItDoes.body}</p>
          {showcase.whatItDoes.paragraphs?.map((para) => (
            <p key={para} className="text-sm leading-relaxed text-slate-300">
              {para}
            </p>
          ))}
        </div>
      </section>

      {/* Pipeline Stages (orion-on-the-clock) */}
      {showcase.stages && (
        <section id="stages" aria-labelledby="heading-stages" className="space-y-4">
          <h2 id="heading-stages" className="text-2xl font-medium text-white">
            {showcase.stages.heading}
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 max-w-[68ch]">{showcase.stages.intro}</p>
          <dl className="space-y-3">
            {showcase.stages.rows.map((row) => (
              <div
                key={row.name}
                className="meridian-plate flex flex-col gap-2 rounded-lg p-4 sm:flex-row sm:items-start sm:gap-6"
              >
                <dt className="shrink-0 sm:w-44 font-mono text-sm font-semibold text-copper-300">
                  {row.name}
                </dt>
                <dd className="text-sm leading-relaxed text-slate-200">{row.description}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Quickstart */}
      <section id="quickstart" aria-labelledby="heading-quickstart" className="space-y-5">
        <div>
          <h2 id="heading-quickstart" className="text-2xl font-medium text-white">
            {showcase.quickstart.heading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300 max-w-[68ch]">
            {showcase.quickstart.intro}
          </p>
          {showcase.quickstart.pluginNote && (
            <p className="mt-2 font-mono text-xs text-copper-300">
              {showcase.quickstart.pluginNote}
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4">
          {showcase.quickstart.blocks.map((block) => (
            <CommandSnippet
              key={block.title}
              title={block.title}
              note={block.note}
              command={block.command}
            />
          ))}
        </div>
        {showcase.quickstart.outro && (
          <p className="text-xs leading-relaxed text-slate-400">{showcase.quickstart.outro}</p>
        )}
      </section>

      {/* Skill Catalog or Command Ledger */}
      {showcase.skillCatalog ? (
        <SkillCatalogSection catalog={showcase.skillCatalog} commands={showcase.commands} />
      ) : showcase.commands.length > 0 ? (
        <section id="commands" aria-labelledby="heading-commands" className="space-y-4">
          <h2 id="heading-commands" className="text-2xl font-medium text-white">
            {showcase.commandsHeading ?? 'Commands & interfaces'}
          </h2>
          <dl className="space-y-3">
            {showcase.commands.map((cmd) => (
              <div
                key={cmd.name}
                className="meridian-plate flex flex-col gap-2 rounded-lg p-4 sm:flex-row sm:items-start sm:gap-6"
              >
                <dt className="shrink-0 sm:w-48">
                  <span
                    className={`inline-block rounded-xs border px-2.5 py-1 font-mono text-xs font-semibold ${statusPillClass(cmd.name)}`}
                  >
                    {cmd.name}
                  </span>
                </dt>
                <dd className="text-sm leading-relaxed text-slate-200">{cmd.description}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {/* Terminal Walkthrough */}
      {showcase.demo && showcase.demo.lines.length > 0 && (
        <section id="terminal-demo" aria-labelledby="heading-terminal-demo" className="space-y-4">
          <div>
            <h2 id="heading-terminal-demo" className="text-2xl font-medium text-white">
              {showcase.demo.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 max-w-[68ch]">
              {showcase.demo.intro}
            </p>
          </div>
          <div tabIndex={0} className="rounded-lg border border-white/10 bg-navy-midnight p-5 font-mono text-[13px] leading-relaxed overflow-x-auto">
            {showcase.demo.lines.map((line, idx) => (
              <div key={idx} className={`[overflow-wrap:anywhere] ${demoToneClass(line.tone)}`}>
                {line.text === '' ? (
                  '\u00a0'
                ) : line.kind === 'command' ? (
                  <>
                    <span className="text-copper-400 select-none">$ </span>
                    <span className="text-white">{line.text}</span>
                  </>
                ) : (
                  line.text
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Differentiators */}
      {showcase.differentiators.points.length > 0 && (
        <section id="differentiators" aria-labelledby="heading-differentiators" className="space-y-4">
          <h2 id="heading-differentiators" className="text-2xl font-medium text-white">
            {showcase.differentiators.heading}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {showcase.differentiators.points.map((point) => (
              <div key={point.title} className="meridian-plate rounded-lg p-5">
                <h3 className="text-lg font-semibold text-white">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{point.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Safety & Cost Boundaries (orion-on-the-clock) */}
      {showcase.safety && (
        <section aria-labelledby="heading-safety" className="space-y-4">
          <h2 id="heading-safety" className="text-2xl font-medium text-white">
            {showcase.safety.heading}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {showcase.safety.points.map((point) => (
              <div key={point.title} className="meridian-plate rounded-lg p-5">
                <h3 className="text-lg font-semibold text-white">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{point.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {showcase.costs && (
        <section aria-labelledby="heading-costs" className="space-y-4">
          <h2 id="heading-costs" className="text-2xl font-medium text-white">
            {showcase.costs.heading}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {showcase.costs.points.map((point) => (
              <div key={point.title} className="meridian-plate rounded-lg p-5">
                <h3 className="text-lg font-semibold text-white">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{point.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* References & Provenance Links */}
      <section aria-labelledby="heading-links" className="meridian-plate rounded-lg p-6 space-y-4">
        <h2 id="heading-links" className="text-xl font-medium text-white">
          Source &amp; references
        </h2>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {showcase.links.map((item) => (
            <li key={item.url}>
              {isExternalHref(item.url) ? (
                <a
                  href={item.url}
                  {...externalLinkProps(item.url)}
                  className="inline-flex min-h-[44px] items-center text-sm text-copper-300 underline underline-offset-4 hover:text-copper-400"
                >
                  {item.label}
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  to={item.url}
                  className="inline-flex min-h-[44px] items-center text-sm text-copper-300 underline underline-offset-4 hover:text-copper-400"
                >
                  {item.label}
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ul>
        <p className="font-mono text-xs text-slate-400">{showcase.footerNote}</p>
      </section>

      {/* Compact OIA Track B Footer Bridge (personal projects have none) */}
      {showcase.trackBBridge && (
        <aside
          aria-labelledby="heading-track-b"
          className="meridian-plate-accent rounded-lg p-6 md:p-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div className="max-w-[58ch]">
            <h2 id="heading-track-b" className="text-xl font-semibold text-white">
              {showcase.trackBBridge.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {showcase.trackBBridge.body}
            </p>
          </div>
          <div data-cta-location="works_fold" className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to={showcase.trackBBridge.fallbackHref}
              className="inline-flex min-h-[44px] items-center rounded-sm bg-copper-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-copper-400"
            >
              Scope reliability work
              <ArrowRight className="ml-1.5 h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <a
              href={
                OIA_TRACK_B_LIVE
                  ? showcase.trackBBridge.ctaHref
                  : showcase.trackBBridge.ctaHref.replace(
                      'https://www.orionintelligenceagency.com/ai-reliability',
                      'https://www.orionintelligenceagency.com/readiness-scan',
                    )
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-sm border border-white/15 bg-navy-midnight px-4 py-2.5 text-xs font-mono text-copper-300 transition-colors hover:border-copper-500/60 hover:text-white"
            >
              {showcase.trackBBridge.ctaLabel}
              <ExternalLink className="ml-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </aside>
      )}
    </div>
  );
};

export default WorkShowcasePage;
