import React from 'react';
import { Link } from 'react-router-dom';
import { Rss } from 'lucide-react';
import { PUBLIC_MAILING_ADDRESS, resolveButtondownConfig } from '../analytics/newsletterConfig';
import { NEWSLETTER } from '../constants';

export default function FollowFieldNotes() {
  const buttondown = resolveButtondownConfig(import.meta.env.VITE_BUTTONDOWN_USERNAME);

  return (
    <section aria-label="Follow new field notes" className="mt-12 space-y-5 border-y border-copper-500/25 bg-navy-deep/60 px-5 py-6 sm:px-7">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Rss size={20} className="shrink-0 text-copper-400" aria-hidden="true" />
          <div>
            <h2 className="text-xl font-semibold text-white">Follow new field notes</h2>
            <p className="text-sm text-slate-300">Get new essays, working notes, and technical guides directly in your reader or inbox.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-5 text-sm font-medium text-copper-400">
          <a href="/feed.xml" type="application/rss+xml" className="py-2 underline underline-offset-4 hover:text-copper-300">RSS feed</a>
          <a href="/atom.xml" type="application/atom+xml" className="py-2 underline underline-offset-4 hover:text-copper-300">Atom feed</a>
          <a href={NEWSLETTER.href} target="_blank" rel="noopener noreferrer" className="py-2 underline underline-offset-4 hover:text-copper-300">
            {NEWSLETTER.name} on LinkedIn
          </a>
        </div>
      </div>

      {buttondown ? (
        <form
          action={buttondown.actionUrl}
          method="post"
          target="popupwindow"
          className="border-t border-white/10 pt-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <label htmlFor="bd-email" className="block font-mono text-xs text-slate-300 mb-1.5">
                Email dispatch (via Buttondown)
              </label>
              <input
                id="bd-email"
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@domain.com"
                className="w-full min-h-[44px] rounded-sm border border-white/15 bg-navy-midnight px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-copper-400 focus:outline-hidden"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm bg-copper-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-copper-400 shrink-0"
            >
              Join email list
            </button>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Consent: only your submitted email is used to send new engineering notes via Buttondown. Unsubscribe anytime in one click. Zero ad profiling.{' '}
            <span>Public mailing address: {PUBLIC_MAILING_ADDRESS}.</span>{' '}
            <Link to="/privacy" className="text-copper-300 underline underline-offset-2 hover:text-copper-400">Privacy policy</Link>.
          </p>
        </form>
      ) : (
        <div className="border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-400 space-y-1">
          <p>
            Direct email dispatch uses Buttondown&apos;s native hosted form when enabled (free tier up to 100 subscribers; one-click unsubscribe and export; zero custom form backend). Until enabled, read via RSS, Atom, or{' '}
            <a href={NEWSLETTER.href} target="_blank" rel="noopener noreferrer" className="text-copper-300 underline underline-offset-2 hover:text-copper-400">
              Fail-Closed Notes on LinkedIn
            </a>.
          </p>
          <p>
            Public mailing address: {PUBLIC_MAILING_ADDRESS}.{' '}
            <Link to="/privacy" className="text-copper-300 underline underline-offset-2 hover:text-copper-400">Privacy &amp; email disclosures</Link>.
          </p>
        </div>
      )}
    </section>
  );
}
