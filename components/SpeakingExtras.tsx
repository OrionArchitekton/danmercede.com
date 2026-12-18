import React from 'react';
import { ExternalLink } from 'lucide-react';
import GuideVideo, { isYouTubeId } from './GuideVideo';
import {
  formatUsd,
  publishableFeeBands,
  publishableTestimonials,
  type SpeakingClipData,
  type SpeakingTestimonial,
  type WorkshopFeeBand,
} from '../speakingData';

// /speaking blocks added for n1956 (Dan 2026-12-18). Each one renders nothing
// until it has real data: fee bands need both bounds set, testimonials need full
// attribution and a source, and the clip needs a valid YouTube id.

export const WorkshopFeeBands = ({ bands }: { bands: readonly WorkshopFeeBand[] }) => {
  const shown = publishableFeeBands(bands);
  if (shown.length === 0) return null;
  return (
    <section id="workshop-fee-bands" aria-labelledby="workshop-fee-bands-heading" className="meridian-plate rounded-lg p-6 space-y-3">
      <h3 id="workshop-fee-bands-heading" className="text-lg font-semibold text-white">
        Workshop fee bands
      </h3>
      <ul className="space-y-2 text-sm text-slate-300">
        {shown.map((b) => (
          <li key={b.workshopId} className="flex flex-wrap justify-between gap-2 border-b border-white/10 pb-2 last:border-b-0">
            <span>{b.label}</span>
            <span className="font-mono text-copper-300">
              {formatUsd(b.minUsd as number)} to {formatUsd(b.maxUsd as number)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const SpeakingTestimonials = ({ items }: { items: readonly SpeakingTestimonial[] }) => {
  const shown = publishableTestimonials(items);
  if (shown.length === 0) return null;
  return (
    <section id="speaking-testimonials" aria-labelledby="speaking-testimonials-heading" className="space-y-6">
      <h2 id="speaking-testimonials-heading" className="text-2xl sm:text-3xl font-semibold text-white">
        What organizers and attendees said
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {shown.map((t) => (
          <figure key={`${t.name}-${t.sourceUrl}`} className="meridian-plate rounded-lg p-6 space-y-4">
            <blockquote className="text-base leading-relaxed text-slate-100">&ldquo;{t.quote}&rdquo;</blockquote>
            <figcaption className="text-sm text-slate-300">
              <span className="font-semibold text-white">{t.name}</span>, {t.role}, {t.organization}
              {' · '}
              <a
                href={t.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 font-mono text-xs text-copper-300 hover:text-copper-400"
              >
                Source <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
};

export const SpeakingClip = ({ clip }: { clip: SpeakingClipData | null }) => {
  if (!clip || !isYouTubeId(clip.videoId)) return null;
  return (
    <section id="speaking-clip" aria-labelledby="speaking-clip-heading" className="space-y-4">
      <div>
        <h2 id="speaking-clip-heading" className="text-2xl sm:text-3xl font-semibold text-white">
          Watch a talk
        </h2>
        <p className="mt-1 text-sm text-slate-300">{clip.caption}</p>
      </div>
      <div className="max-w-4xl">
        <GuideVideo id={clip.videoId} title={clip.title} className="w-full" />
      </div>
    </section>
  );
};
