import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useCorpus } from '../corpusContext';
import { useCorpusBody, BodyLoadNotice } from './CorpusBodyStatus';
import { NOTES_SEO } from '../constants.meta.generated';
import { noteMeta } from '../seoMeta';
import FollowFieldNotes from './FollowFieldNotes';
import { parseMarkdown } from './Markdown';
import { estimateReadingMinutes, ReadingProgressBar, ShareStrip } from './ArticleEngagement';
import type { Note, NoteMeta } from '../types';

export interface PageMetaProps {
  onMeta?: (override: ReturnType<typeof noteMeta>, opts: { noindex: boolean }) => void;
}

const CONTEXT_LABELS: Record<string, string> = {
  all: 'All notes',
  systems: 'Systems',
  governance: 'Governance',
  execution: 'Execution',
  infra: 'Infra',
  'failure-modes': 'Failure modes',
  signal: 'Signal',
  docs: 'Docs',
};

function labelForContext(ctx: string): string {
  return CONTEXT_LABELS[ctx] ?? ctx;
}

export function splitLeadParagraphs(text: string, maxWordsPerParagraph = 85): string[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const rawParas = clean.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  const result: string[] = [];
  for (const para of rawParas) {
    const words = para.split(/\s+/);
    if (words.length <= maxWordsPerParagraph) {
      result.push(para);
      continue;
    }
    // Split after sentence-ending punctuation, keeping it (no lookbehind: Safari
    // before 16.4 cannot parse it).
    const sentences = para.replace(/([.!?])\s+/g, '$1\u0000').split('\u0000');
    let current = '';
    for (const s of sentences) {
      const candidate = current ? `${current} ${s}` : s;
      if (candidate.split(/\s+/).length > maxWordsPerParagraph && current) {
        result.push(current);
        current = s;
      } else {
        current = candidate;
      }
    }
    if (current) result.push(current);
  }
  return result;
}

function normalizeNoteMarkdown(md: string): string {
  // Prevent duplicate H1 or skipped heading levels inside note bodies.
  const lines = md
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      if (/^#\s+/.test(line)) return `## ${line.replace(/^#\s+/, '')}`;
      return line;
    });
  let inFence = false;
  let minLevel = 6;
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{2,6})\s+/);
    if (m && m[1].length < minLevel) minLevel = m[1].length;
  }
  const shift = minLevel > 2 ? minLevel - 2 : 0;
  inFence = false;
  return lines
    .map((line) => {
      if (/^```/.test(line.trim())) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      const m = line.match(/^(#{2,6})(\s+.*)$/);
      if (!m) return line;
      const nextLevel = Math.max(2, Math.min(3, m[1].length - shift));
      return `${'#'.repeat(nextLevel)}${m[2]}`;
    })
    .join('\n');
}

export const NotesPage: React.FC = () => {
  const { notesMeta, ensureNotesMeta } = useCorpus();
  const [activeContext, setActiveContext] = useState<string>('all');
  const [query, setQuery] = useState<string>('');

  useEffect(() => {
    if (!notesMeta) {
      void ensureNotesMeta();
    }
  }, [notesMeta, ensureNotesMeta]);

  const items: NoteMeta[] = useMemo(() => {
    if (notesMeta) return notesMeta;
    return NOTES_SEO.map((n) => ({
      slug: n.slug,
      title: n.title,
      date: n.date,
      type: 'working-note',
      context: 'systems',
      tags: [],
      claim: n.claim,
    }));
  }, [notesMeta]);

  const contexts = useMemo(
    () => ['all', ...Array.from(new Set(items.map((n) => n.context).filter(Boolean))).sort()],
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((n) => {
      if (activeContext !== 'all' && n.context !== activeContext) return false;
      if (!q) return true;
      return `${n.title} ${n.claim} ${n.context} ${n.tags.join(' ')}`.toLowerCase().includes(q);
    });
  }, [items, activeContext, query]);

  return (
    <div className="pt-20">
      <section className="py-12 md:py-20 px-6 max-w-5xl mx-auto">
        <div className="mb-10">
          <p className="font-mono text-xs uppercase tracking-widest text-copper-400 mb-3">
            WORKING LOG // {items.length} FIELD NOTES
          </p>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-4">Notes</h1>
          <p className="text-slate-300 text-lg max-w-2xl leading-relaxed">
            Short engineering logs, verification findings, and system observations consolidated from the working log.
            Longer essays live on <Link to="/thoughts" className="text-copper-400 hover:text-copper-300 underline underline-offset-4">Writing</Link>;
            step-by-step manuals live on <Link to="/guides" className="text-copper-400 hover:text-copper-300 underline underline-offset-4">Guides</Link>.
          </p>
        </div>

        <div className="flex flex-col gap-4 mb-8">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter working notes by topic">
            {contexts.map((ctx) => (
              <button
                key={ctx}
                type="button"
                onClick={() => setActiveContext(ctx)}
                aria-pressed={activeContext === ctx}
                className={
                  'min-h-11 rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-wider transition-colors ' +
                  (activeContext === ctx
                    ? 'border-copper-500 bg-copper-500 text-slate-950 font-semibold'
                    : 'border-white/15 text-slate-300 hover:border-copper-500/50 hover:text-white')
                }
              >
                {labelForContext(ctx)}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-3 rounded-sm border border-white/15 bg-navy-deep px-4 py-3 focus-within:border-copper-400">
            <Search size={17} className="text-copper-400 shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter notes by keyword or tag"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-hidden placeholder:text-slate-400"
            />
          </label>
        </div>

        <p className="font-mono text-xs uppercase tracking-widest text-slate-400 mb-6" aria-live="polite">
          Showing {filtered.length} of {items.length} notes
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((note) => (
            <article
              key={note.slug}
              className="rounded-sm border border-white/10 bg-navy-deep/70 p-5 flex flex-col justify-between hover:border-copper-500/40 transition-colors"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs font-mono">
                  <span className="text-copper-400">{labelForContext(note.context)}</span>
                  <span className="text-slate-400">{note.date.slice(0, 10)}</span>
                </div>
                <h2 className="text-lg font-semibold text-white mb-2 leading-snug">
                  <Link to={`/notes/${note.slug}`} className="hover:text-copper-300 transition-colors">
                    {note.title}
                  </Link>
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">{note.claim}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <Link
                  to={`/notes/${note.slug}`}
                  className="inline-flex min-h-11 items-center gap-1.5 font-mono text-xs text-copper-300 hover:text-copper-400"
                >
                  Read note <ArrowRight size={14} aria-hidden="true" />
                </Link>
                {note.tags.length > 0 && (
                  <span className="font-mono text-[11px] text-slate-400 truncate max-w-[12rem]">
                    {note.tags.slice(0, 3).join(' · ')}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>

        <div className="mt-14 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-white/10 bg-navy-deep/50 px-5 py-4">
            <p className="text-sm text-slate-300">
              Subscribe directly to working notes without cross-post delay.
            </p>
            <div className="flex gap-5 text-sm font-medium text-copper-400">
              <a href="/notes/feed.xml" type="application/rss+xml" className="py-1 underline underline-offset-4 hover:text-copper-300">Notes RSS</a>
              <a href="/notes/atom.xml" type="application/atom+xml" className="py-1 underline underline-offset-4 hover:text-copper-300">Notes Atom</a>
            </div>
          </div>
          <FollowFieldNotes />
        </div>
      </section>
    </div>
  );
};

export function dedupeWhyItMatters(note: Pick<Note, 'claim' | 'implication' | 'externalContext'>): string | null {
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ');
  const raw = note.externalContext?.whyItMatters;
  if (!raw) return null;
  let remaining = norm(raw);
  for (const existing of [note.claim, note.implication]) {
    if (!existing) continue;
    const target = norm(existing);
    if (target && remaining.includes(target)) {
      remaining = norm(remaining.replace(target, ''));
    }
  }
  return remaining.length > 0 ? remaining : null;
}

export const NoteDetailView: React.FC<{
  slug: string | undefined;
  note: Note | undefined;
}> = ({ slug, note }) => {
  const { ensureNotes } = useCorpus();
  const seoFallback = NOTES_SEO.find((n) => n.slug === slug);

  const bodyFailed = useCorpusBody(!note && !!seoFallback, ensureNotes);

  if (!seoFallback && !note) {
    return (
      <div className="pt-20 min-h-[60vh] flex items-center justify-center px-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Note Not Found</h1>
          <Link to="/notes" className="text-copper-400 hover:text-copper-300 font-mono text-sm">
            Back to Notes
          </Link>
        </div>
      </div>
    );
  }

  const title = note?.title ?? seoFallback?.title ?? 'Working Note';
  const claim = note?.claim ?? seoFallback?.claim ?? '';
  const isoDay = (note?.date ?? seoFallback?.date ?? '').slice(0, 10);
  const claimParagraphs = splitLeadParagraphs(claim);
  const normalizedBody = note?.body ? normalizeNoteMarkdown(note.body) : '';
  const bodyBlocks = normalizedBody ? parseMarkdown(normalizedBody).blocks : [];
  const readMinutes = estimateReadingMinutes(`${claim}\n${note?.body ?? ''}`);

  const whyItMatters = note ? dedupeWhyItMatters(note) : null;
  const structuredFields: Array<{ heading: string; text: string }> = note
    ? [
        note.implication ? { heading: 'Operational implication', text: note.implication } : null,
        note.whatBroke ? { heading: 'What broke', text: note.whatBroke } : null,
        note.hypothesis ? { heading: 'Hypothesis', text: note.hypothesis } : null,
        note.constraint ? { heading: 'Constraint', text: note.constraint } : null,
        note.whatChanged ? { heading: 'What changed', text: note.whatChanged } : null,
        note.result ? { heading: 'Observed result', text: note.result } : null,
        note.resultDetails ? { heading: 'Verification details', text: note.resultDetails } : null,
        note.nextStep ? { heading: 'Next step', text: note.nextStep } : null,
        note.openQuestion ? { heading: 'Open question', text: note.openQuestion } : null,
        whyItMatters ? { heading: 'Why it matters', text: whyItMatters } : null,
        note.externalContext?.plainTermsNote
          ? { heading: 'In plain terms', text: note.externalContext.plainTermsNote }
          : null,
      ].filter((x): x is { heading: string; text: string } => Boolean(x))
    : [];

  return (
    <div className="pt-20">
      <ReadingProgressBar />
      <section className="py-10 md:py-16 px-6 max-w-3xl mx-auto">
        <div className="mb-6">
          <Link to="/notes" className="text-copper-400 hover:text-copper-300 font-mono text-sm inline-flex items-center gap-1 min-h-11">
            &lt;- All working notes
          </Link>
        </div>

        <article className="border-l-2 border-copper-500 pl-6">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">{title}</h1>

          {claimParagraphs.length > 0 && (
            <p className="text-slate-200 text-lg leading-relaxed mb-5">{claimParagraphs[0]}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 mb-6 text-xs font-mono text-slate-400">
            {note?.context && <span className="text-copper-400">{labelForContext(note.context)}</span>}
            <Link to="/about" rel="author" className="hover:text-copper-300">
              By Dan Mercede
            </Link>
            <span>{isoDay}</span>
            <span>{readMinutes} min read</span>
            {note?.status && <span>Status: {note.status}</span>}
          </div>

          {claimParagraphs.slice(1).map((p, idx) => (
            <p key={idx} className="text-slate-300 leading-relaxed mb-4">
              {p}
            </p>
          ))}

          {bodyFailed && <BodyLoadNotice kind="note" />}

          {note?.image && (
            <figure className="my-8 rounded-lg border border-white/10 bg-navy-deep p-3">
              <img
                src={note.image.src}
                alt={note.image.alt}
                className="w-full h-auto rounded-sm"
                loading="lazy"
                decoding="async"
              />
              {note.image.caption && (
                <figcaption className="mt-3 text-sm text-slate-300">{note.image.caption}</figcaption>
              )}
            </figure>
          )}

          {note?.archiveNotice && (
            <p className="my-4 rounded-sm border border-white/10 bg-navy-deep/80 p-4 text-sm text-slate-300">
              {note.archiveNotice}
            </p>
          )}

          {structuredFields.map((f) => (
            <section key={f.heading} className="mt-6">
              <h2 className="text-xl font-semibold text-white mb-2">{f.heading}</h2>
              <p className="text-slate-300 leading-relaxed">{f.text}</p>
            </section>
          ))}

          {bodyBlocks.length > 0 && <div className="mt-6 space-y-4">{bodyBlocks}</div>}

          {note?.externalContext?.guideUrl && (
            <section className="mt-8 rounded-sm border border-copper-500/30 bg-navy-deep p-5">
              <h2 className="text-lg font-semibold text-white mb-2">Related implementation guide</h2>
              <p className="text-sm text-slate-300 mb-3">
                For the full architecture and reproducible checks behind this field note, read the companion guide on danmercede.com.
              </p>
              <Link
                to={note.externalContext.guideUrl.replace(/^https:\/\/www\.danmercede\.com/, '')}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-copper-300 hover:text-copper-400"
              >
                {note.externalContext.guideLabel ?? 'Read companion guide'}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </section>
          )}

          <p className="mt-8 text-xs font-mono text-slate-400">
            Working log note preserved under canonical archive routes at danmercede.com/notes.
          </p>

          <ShareStrip title={title} path={`/notes/${slug ?? ''}`} />

          <div className="mt-6 rounded-sm border border-white/10 bg-navy-deep/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-copper-400">NEXT STEP // FIELD LOG</p>
              <p className="mt-1 text-sm text-slate-300">
                Inspect runnable proof checks or reach out about roles, workshops, and workflow implementation.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/proof#independent"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-white/15 bg-navy-midnight/80 px-3.5 text-xs font-mono text-slate-200 hover:border-copper-300/60 hover:text-copper-300 transition-colors"
              >
                Inspect proof <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                to="/connect"
                data-cta-location="note_cta"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-copper-300 px-4 text-xs font-semibold text-slate-950 hover:bg-copper-400 transition-colors"
              >
                Contact Dan <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
};
