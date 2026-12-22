import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Check, Copy, Download, ExternalLink, Mail, Play } from 'lucide-react';
import { trackEvent } from '../analytics/gaConfig';
import {
  ACCEPTED_FUTURE_TALKS,
  CORPORATE_WORKSHOPS,
  DELIVERED_TALKS,
  ORGANIZER_PRESS_KIT,
  SIGNATURE_TALKS,
  SPEAKING_IDENTITY,
  SPEAKING_CLIP,
  SPEAKING_TESTIMONIALS,
  STAGE_PROOF_STRIP,
  WORKSHOP_FEE_BANDS,
} from '../speakingData';
import { SpeakingClip, SpeakingTestimonials, WorkshopFeeBands } from './SpeakingExtras';

export const SpeakingView: React.FC = () => {
  const [copiedBio, setCopiedBio] = useState<'50w' | '100w' | '30s' | null>(null);

  const handleCopy = (key: '50w' | '100w' | '30s', text: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedBio(key);
        window.setTimeout(() => setCopiedBio(null), 1800);
      })
      .catch(() => {});
  };

  return (
    <div className="pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-16">
        {/* Hero */}
        <header className="meridian-plate-accent rounded-lg p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <p className="folio-index text-copper-400">SPEAKING &amp; TECHNICAL WORKSHOPS</p>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-tight">
                AI systems teams can own in production
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-[62ch]">
                {SPEAKING_IDENTITY.tagline} Technical conference talks, developer workshops, and fixed-scope engineering labs rooted in deployed governance gates and reproducible open-source tooling.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href={ORGANIZER_PRESS_KIT.directInquiryHref}
                  data-cta-location="speaking_hero"
                  onClick={() => trackEvent(window, 'generate_lead', { method: 'email', intent: 'speaking' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-sm bg-copper-300 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-copper-400 transition-colors"
                >
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Invite Dan to speak
                </a>
                <a
                  href={ORGANIZER_PRESS_KIT.oneSheetPath}
                  download
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-sm border border-copper-500/45 bg-navy-midnight/85 px-4 py-2.5 text-sm font-semibold text-copper-300 hover:border-copper-300 hover:text-white transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Speaking One-Sheet PDF ({ORGANIZER_PRESS_KIT.oneSheetSizeLabel})
                </a>
                <a
                  href={`/assets/${ORGANIZER_PRESS_KIT.pressKitZipFilename}`}
                  download
                  className="inline-flex min-h-[44px] items-center gap-2 px-2 text-sm font-mono text-slate-200 underline underline-offset-4 hover:text-copper-300"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Press kit (.zip)
                </a>
              </div>
            </div>
            <div className="lg:col-span-4">
              <picture>
                <source
                  type="image/avif"
                  srcSet="/media/portraits/dan-mercede-executive-relaxed-480w.avif 480w, /media/portraits/dan-mercede-executive-relaxed-800w.avif 800w"
                  sizes="(max-width: 1024px) 100vw, 360px"
                />
                <source
                  type="image/webp"
                  srcSet="/media/portraits/dan-mercede-executive-relaxed-480w.webp 480w, /media/portraits/dan-mercede-executive-relaxed-800w.webp 800w"
                  sizes="(max-width: 1024px) 100vw, 360px"
                />
                <img
                  src="/dan-mercede-executive-relaxed.webp"
                  alt="Portrait of Dan Mercede, operator and AI systems builder"
                  width={850}
                  height={680}
                  className="aspect-[4/3] w-full rounded-lg border border-white/10 object-cover object-[50%_8%]"
                />
              </picture>
            </div>
          </div>
        </header>

        {/* Proof Strip */}
        <section aria-labelledby="speaking-proof-heading" className="space-y-4">
          <h2 id="speaking-proof-heading" className="text-xl font-medium text-white">
            Verified stage record
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STAGE_PROOF_STRIP.map((item) => (
              <div key={item.label} className="meridian-plate rounded-lg p-5 flex flex-col justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-copper-400 uppercase tracking-wider">{item.label}</p>
                  <p className="mt-1 text-base font-semibold text-white">{item.value}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.detail}</p>
                </div>
                {item.href.startsWith('/') ? (
                  <Link to={item.href} className="inline-flex min-h-[44px] items-center gap-1 text-xs font-mono text-copper-300 hover:text-copper-400">
                    Inspect <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <a href={item.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1 text-xs font-mono text-copper-300 hover:text-copper-400">
                    Source <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Strict Separation: Past Delivered vs Accepted Future */}
        <section aria-labelledby="speaking-appearances-heading" className="space-y-6">
          <div>
            <h2 id="speaking-appearances-heading" className="text-2xl sm:text-3xl font-semibold text-white">
              Delivered talks and accepted upcoming schedule
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Delivered recordings and speaker pages are separated explicitly from future accepted sessions.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DELIVERED_TALKS.map((talk) => (
              <article key={talk.id} className="meridian-plate rounded-lg p-6 sm:p-7 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-wider text-emerald-300 border border-emerald-400/40 bg-navy-midnight px-2.5 py-0.5 rounded-xs">
                      {talk.label}
                    </span>
                    <span className="font-mono text-xs text-slate-400">{talk.displayDate}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-white">{talk.event}</h3>
                  <p className="text-base italic text-slate-100">&quot;{talk.title}&quot;</p>
                  <p className="text-sm leading-relaxed text-slate-300">{talk.summary}</p>
                </div>
                <div className="pt-3 border-t border-white/10 flex flex-wrap gap-4">
                  <a
                    href={talk.recordingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-copper-300 hover:text-copper-400"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    Watch official recording
                  </a>
                  <a
                    href={talk.speakerPageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-mono text-slate-200 hover:text-copper-300"
                  >
                    Speaker page <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <Link
                    to={talk.companionGuideHref}
                    className="inline-flex min-h-[44px] items-center gap-1 text-sm font-mono text-slate-300 hover:text-copper-300"
                  >
                    Companion guide <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}

            {ACCEPTED_FUTURE_TALKS.map((talk) => (
              <article key={talk.id} className="meridian-plate-accent rounded-lg p-6 sm:p-7 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-wider text-copper-300 border border-copper-500/45 bg-navy-midnight px-2.5 py-0.5 rounded-xs">
                      {talk.label}
                    </span>
                    <span className="font-mono text-xs text-slate-300">{talk.displayDate}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-white">{talk.event}</h3>
                  <p className="font-mono text-xs text-slate-300">
                    <Calendar className="inline w-3.5 h-3.5 mr-1 text-copper-400" aria-hidden="true" />
                    {talk.time} · {talk.format} · {talk.location}
                  </p>
                  <p className="text-base italic text-slate-100">&quot;{talk.title}&quot;</p>
                  <p className="text-sm leading-relaxed text-slate-300">{talk.summary}</p>
                </div>
                <div className="pt-3 border-t border-white/10 flex flex-wrap gap-4">
                  <a
                    href={talk.scheduleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-copper-300 hover:text-copper-400"
                  >
                    {talk.cta} <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <Link
                    to={talk.companionPageHref}
                    className="inline-flex min-h-[44px] items-center gap-1 text-sm font-mono text-slate-200 hover:text-copper-300"
                  >
                    Workshop companion page <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Embedded talk clip (click-to-load, privacy-enhanced host) */}
        <SpeakingClip clip={SPEAKING_CLIP} />

        {/* Signature Talks */}
        <section aria-labelledby="signature-talks-heading" className="space-y-6">
          <div>
            <h2 id="signature-talks-heading" className="text-2xl sm:text-3xl font-semibold text-white">
              Signature conference talks
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Every talk ships with reproducible open-source artifacts and offline backup recordings.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SIGNATURE_TALKS.map((talk) => (
              <article key={talk.id} className="meridian-plate rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-copper-400">{talk.category}</span>
                  <span className="font-mono text-xs text-slate-400">{talk.formats.join(' · ')}</span>
                </div>
                <h3 className="text-xl font-semibold text-white">{talk.title}</h3>
                <p className="text-sm leading-relaxed text-slate-300">{talk.summary}</p>
                <p className="text-xs font-mono text-slate-400">Live mechanism: {talk.liveDemoMechanism}</p>
                <div className="flex flex-wrap gap-4 pt-2 border-t border-white/10">
                  {talk.proofLinks.map((lnk) =>
                    lnk.href.startsWith('/') ? (
                      <Link key={lnk.href} to={lnk.href} className="inline-flex min-h-[44px] items-center gap-1 text-xs font-mono text-copper-300 hover:text-copper-400">
                        {lnk.label} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <a key={lnk.href} href={lnk.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1 text-xs font-mono text-copper-300 hover:text-copper-400">
                        {lnk.label} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ),
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Testimonials: renders only real, fully attributed entries */}
        <SpeakingTestimonials items={SPEAKING_TESTIMONIALS} />

        {/* Private Team Workshops (inquiry routed to /connect) */}
        <section aria-labelledby="workshops-heading" className="space-y-6">
          <div>
            <h2 id="workshops-heading" className="text-2xl sm:text-3xl font-semibold text-white">
              Private team workshops
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Engineering workshops delivered through Orion Intelligence Agency.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CORPORATE_WORKSHOPS.map((ws) => (
              <article key={ws.id} className="meridian-plate rounded-lg p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="font-mono text-xs text-copper-300">{ws.duration}</div>
                  <h3 className="text-xl font-semibold text-white">{ws.name}</h3>
                  <p className="text-xs font-mono text-slate-400">{ws.audience} · {ws.capacity}</p>
                  <p className="text-sm leading-relaxed text-slate-300">{ws.summary}</p>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-5">
                    {ws.curriculum.map((row) => (
                      <li key={row}>{row}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-slate-400 pt-1">{ws.availabilityNote}</p>
                </div>
              </article>
            ))}
          </div>
          <WorkshopFeeBands bands={WORKSHOP_FEE_BANDS} />
          <div className="pt-2">
            <Link
              to="/connect"
              data-cta-location="speaking_workshops"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-sm bg-copper-300 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-copper-400 transition-colors"
            >
              Workshops and talks <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Organizer Press Kit & Bios */}
        <section aria-labelledby="press-kit-heading" className="meridian-plate rounded-lg p-6 sm:p-8 space-y-6">
          <div>
            <h2 id="press-kit-heading" className="text-2xl font-semibold text-white">
              Organizer press kit &amp; copyable bios
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Verified canonical copy, A/V requirements, and print-ready assets for conference organizers.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[
              { key: '50w' as const, label: '50-word program bio', text: SPEAKING_IDENTITY.microBio50w },
              { key: '100w' as const, label: '100-word full bio', text: SPEAKING_IDENTITY.standardBio100w },
              { key: '30s' as const, label: '30-second MC intro', text: SPEAKING_IDENTITY.spokenIntro30s },
            ].map((bio) => (
              <div key={bio.key} className="rounded-sm border border-white/10 bg-navy-midnight/80 p-4 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white mb-2">{bio.label}</h3>
                  <p className="text-xs leading-relaxed text-slate-300">{bio.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(bio.key, bio.text)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-sm border border-white/15 px-3 py-1.5 font-mono text-xs text-slate-200 hover:border-copper-400 hover:text-white"
                >
                  {copiedBio === bio.key ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                  {copiedBio === bio.key ? 'Copied' : 'Copy bio'}
                </button>
              </div>
            ))}
          </div>
          <div className="border-t border-white/10 pt-4 text-xs text-slate-400 space-y-1">
            <p><strong className="text-slate-200">A/V requirement:</strong> {ORGANIZER_PRESS_KIT.avRider}</p>
            <p><strong className="text-slate-200">Business correspondence:</strong> {SPEAKING_IDENTITY.businessContact}</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default SpeakingView;
