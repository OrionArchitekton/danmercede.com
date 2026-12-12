import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { PUBLIC_MAILING_ADDRESS, resolveButtondownConfig, type ButtondownConfig } from '../analytics/newsletterConfig';
import { ctaClickParams } from '../analytics/ctaClick';
import { analyticsReferrer, trackEvent } from '../analytics/gaConfig';

// Buttondown's hosted embed form, as Buttondown documents it: a plain HTML form that
// POSTs to /api/emails/embed-subscribe/<username> with an `email` field and
// `embed=1`. Buttondown asks that the endpoint never be called with fetch, because
// a subscriber may need to finish a CAPTCHA or fix a typo on its response page, so
// the form opens that page in a new tab and this site stores nothing.
const ENV_USERNAME: string | undefined =
  typeof import.meta !== 'undefined' ? import.meta.env?.VITE_BUTTONDOWN_USERNAME : undefined;

const SUBMIT_LABEL = 'Join email list';

export const SIGNUP_SUBMITTED_TEXT =
  'Almost done: finish in the Buttondown tab that just opened, then confirm from your inbox if Buttondown asks.';

export function ButtondownSignupForm({ config, location }: { config: ButtondownConfig; location: string }) {
  const emailId = useId();
  const [submitted, setSubmitted] = useState(false);

  // The browser still submits the form natively; this only records the intent with
  // the site's existing cta_click event (bucketed destination, no address).
  const onSubmit = () => {
    const params = ctaClickParams({
      href: config.actionUrl,
      label: SUBMIT_LABEL,
      location,
      pageHref: window.location.href,
      referrer: analyticsReferrer(window),
    });
    if (params) trackEvent(window, 'cta_click', params);
    setSubmitted(true);
  };

  return (
    <form
      action={config.actionUrl}
      method="post"
      target="_blank"
      onSubmit={onSubmit}
      className="border-t border-white/10 pt-5 space-y-3"
    >
      <input type="hidden" name="embed" value="1" />
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1 min-w-0">
          <label htmlFor={emailId} className="block font-mono text-xs text-slate-300 mb-1.5">
            Email dispatch (via Buttondown)
          </label>
          <input
            id={emailId}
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
          {SUBMIT_LABEL}
        </button>
      </div>
      <p aria-live="polite" className="text-sm text-copper-300 min-h-[1.25rem]">
        {submitted ? SIGNUP_SUBMITTED_TEXT : ''}
      </p>
      <p className="text-xs leading-relaxed text-slate-400">
        Consent: only your submitted email is used to send new engineering notes via Buttondown. Unsubscribe anytime in one click. Zero ad profiling.{' '}
        <span>Public mailing address: {PUBLIC_MAILING_ADDRESS}.</span>{' '}
        <Link to="/privacy" className="text-copper-300 underline underline-offset-2 hover:text-copper-400">Privacy policy</Link>.
      </p>
    </form>
  );
}

// End-of-guide signup. Renders nothing until VITE_BUTTONDOWN_USERNAME names a real
// Buttondown list, so the guide page is unchanged while the list is off.
export default function GuideEmailSignup({ username = ENV_USERNAME }: { username?: string }) {
  const config = resolveButtondownConfig(username);
  if (!config) return null;
  return (
    <section aria-label="Get new guides by email" className="mt-12 space-y-4 border-y border-copper-500/25 bg-navy-deep/60 px-5 py-6 sm:px-7">
      <div className="flex items-start gap-4">
        <Mail size={20} className="mt-1 shrink-0 text-copper-400" aria-hidden="true" />
        <div>
          <h2 className="text-xl font-semibold text-white">Get the next guide by email</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">
            New guides on running AI agents your team can rely on: gates, handoffs, and receipts, sent when they publish.
          </p>
        </div>
      </div>
      <ButtondownSignupForm config={config} location="guide_signup" />
    </section>
  );
}
