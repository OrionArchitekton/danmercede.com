import React from 'react';
import { Link } from 'react-router-dom';
import { Rss } from 'lucide-react';
import { PUBLIC_MAILING_ADDRESS, resolveButtondownConfig } from '../analytics/newsletterConfig';
import { NEWSLETTER } from '../constants';
import { ButtondownSignupForm } from './EmailSignup';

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
        <ButtondownSignupForm config={buttondown} location="follow_field_notes" />
      ) : (
        <div className="border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-400 space-y-1">
          <p>
            Direct email dispatch uses Buttondown&apos;s native hosted form when enabled (one-click unsubscribe; zero custom subscriber database on this site). Until enabled, read via RSS, Atom, or Fail-Closed Notes on LinkedIn above.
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
