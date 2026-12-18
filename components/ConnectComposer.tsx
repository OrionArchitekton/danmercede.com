import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Mail } from 'lucide-react';
import { CONTACT_EMAIL, READINESS_SCAN } from '../constants';
import { trackEvent } from '../analytics/gaConfig';

type PersonalRouteId = 'employment' | 'speaking' | 'collaboration';

interface PersonalRouteOption {
  id: PersonalRouteId;
  label: string;
  subjectPrefix: string;
  placeholder: string;
}

const PERSONAL_ROUTES: readonly PersonalRouteOption[] = [
  {
    id: 'employment',
    label: 'Hiring / Team Role',
    subjectPrefix: 'Role inquiry',
    placeholder: 'Role scope, team context, and timeline (e.g. Staff/Principal AI Systems, Platform, or FDE).',
  },
  {
    id: 'speaking',
    label: 'Speaking / Workshop',
    subjectPrefix: 'Speaking inquiry',
    placeholder: 'Event name, date window, format (conference talk or hands-on workshop), and audience.',
  },
  {
    id: 'collaboration',
    label: 'Open Source / Collab',
    subjectPrefix: 'Collaboration',
    placeholder: 'Repo or topic (failclosed, schemafit, mcp-context-budget, Proctor, or joint engineering work).',
  },
];

const OIA_CONTACT_URL =
  'https://www.orionintelligenceagency.com/contact?utm_source=danmercede.com&utm_medium=hub_cta&utm_campaign=connect_composer';

// Static hrefs for the two draft links: no typed text, no address in a query.
const STATIC_MAILTO_HREF = `mailto:${CONTACT_EMAIL}`;
const STATIC_GMAIL_HREF = 'https://mail.google.com/mail/?view=cm&fs=1';

// Opens a prefilled draft. An object so tests can capture the URL; the browser path
// is a new tab for Gmail and a same-tab navigation for the mail app.
export const composerDraftOpener = {
  open(url: string, newTab: boolean): void {
    if (newTab) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = url;
    }
  },
};

export interface ConnectComposerProps {
  activeIntentId?: string;
}

function toPersonalRoute(intentId?: string): PersonalRouteId {
  if (intentId === 'speaking' || intentId === 'collaboration' || intentId === 'employment') {
    return intentId;
  }
  // /connect leads with AI reliability (an OIA route), so default to speaking, not a role inquiry.
  return 'speaking';
}

export const ConnectComposer: React.FC<ConnectComposerProps> = ({ activeIntentId }) => {
  const [routeId, setRouteId] = useState<PersonalRouteId>(() => toPersonalRoute(activeIntentId));
  const [senderName, setSenderName] = useState('');
  const [organization, setOrganization] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const activeRoute = PERSONAL_ROUTES.find((r) => r.id === routeId) ?? PERSONAL_ROUTES[0];
  const trimmedName = senderName.trim();
  const trimmedOrg = organization.trim();
  const trimmedMessage = message.trim();

  const subjectParts = [activeRoute.subjectPrefix];
  if (trimmedName) {
    subjectParts.push(trimmedOrg ? `${trimmedName} (${trimmedOrg})` : trimmedName);
  } else if (trimmedOrg) {
    subjectParts.push(trimmedOrg);
  }
  const composedSubject = subjectParts.join(': ');

  const signatureLines = [trimmedName, trimmedOrg].filter(Boolean);
  const composedBody = [
    'Hi Dan,',
    '',
    trimmedMessage || activeRoute.placeholder,
    ...(signatureLines.length > 0 ? ['', signatureLines.join(' | ')] : []),
  ].join('\n');

  // The prefilled draft URLs are built here but opened only from the click handler.
  // The rendered anchors keep static hrefs (STATIC_*_HREF), because GA4 Enhanced
  // Measurement reports an outbound click's full href as link_url: a draft in the
  // href would reach Google Analytics the moment the visitor clicks.
  const mailtoDraftUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(composedSubject)}&body=${encodeURIComponent(composedBody)}`;
  const gmailDraftUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${encodeURIComponent(composedSubject)}&body=${encodeURIComponent(composedBody)}`;

  const formattedPlaintext = [
    `To: ${CONTACT_EMAIL}`,
    `Subject: ${composedSubject}`,
    '',
    composedBody,
  ].join('\n');

  const handleCopyInquiry = () => {
    if (!trimmedMessage) {
      setFeedback({
        tone: 'error',
        text: 'Add a short message first so Dan has context, or use the direct route cards above.',
      });
      return;
    }
    if (!navigator.clipboard?.writeText) {
      setFeedback({
        tone: 'error',
        text: 'Clipboard access is unavailable in this browser. Use Open in email app or Compose in Gmail instead.',
      });
      return;
    }
    navigator.clipboard
      .writeText(formattedPlaintext)
      .then(() => {
        setCopied(true);
        setFeedback({ tone: 'ok', text: 'Formatted inquiry copied to clipboard.' });
        trackEvent(window, 'generate_lead', { method: 'composer_copy', intent: routeId });
        window.setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => {
        setFeedback({
          tone: 'error',
          text: 'Could not copy automatically. Use Open in email app or Compose in Gmail instead.',
        });
      });
  };

  const handleLaunchClick = (method: 'composer_mailto' | 'composer_gmail', event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!trimmedMessage) {
      event.preventDefault();
      setFeedback({
        tone: 'error',
        text: 'Add a short message first so your draft opens prefilled with context.',
      });
      return;
    }
    event.preventDefault();
    setFeedback({
      tone: 'ok',
      text: method === 'composer_gmail' ? 'Opening prefilled draft in Gmail.' : 'Opening prefilled draft in your email app.',
    });
    // Open first: a failing analytics callback must never stop the draft.
    if (method === 'composer_gmail') {
      composerDraftOpener.open(gmailDraftUrl, true);
    } else {
      composerDraftOpener.open(mailtoDraftUrl, false);
    }
    try {
      trackEvent(window, 'generate_lead', { method, intent: routeId });
    } catch {
      // Measurement is best effort.
    }
  };

  // A middle-click (auxclick, button 1) would follow the static href; open the
  // prefilled draft instead, the same way a primary click does.
  const handleLaunchAuxClick = (method: 'composer_mailto' | 'composer_gmail', event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 1) return;
    handleLaunchClick(method, event);
  };

  return (
    <section
      id="quick-inquiry"
      aria-labelledby="quick-inquiry-heading"
      className="scroll-mt-24 meridian-plate rounded-lg p-5 sm:p-6 space-y-5"
    >
      <div className="border-b border-white/10 pb-3">
        <p className="folio-index text-copper-400">QUICK INQUIRY COMPOSER // ZERO-BACKEND DRAFT</p>
        <h2 id="quick-inquiry-heading" className="mt-1 text-xl font-semibold text-white">
          Draft a direct note in seconds
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          Runs entirely in your browser: builds a prefilled email draft or copies formatted text to your clipboard without sending form data to third-party servers.
        </p>
      </div>

      <div>
        <span className="block font-mono text-xs text-slate-300 mb-2">1. Choose personal route</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose inquiry route">
          {PERSONAL_ROUTES.map((route) => {
            const active = route.id === routeId;
            return (
              <button
                key={route.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setRouteId(route.id);
                  setFeedback(null);
                }}
                className={`inline-flex min-h-[44px] items-center rounded-sm border px-3.5 py-2 font-mono text-xs transition-colors ${
                  active
                    ? 'border-copper-300 bg-copper-300 text-slate-950 font-semibold'
                    : 'border-white/15 bg-navy-midnight/80 text-slate-200 hover:border-copper-500/50 hover:text-white'
                }`}
              >
                {route.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="inquiry-name" className="block font-mono text-xs text-slate-300 mb-1.5">
            Your name
          </label>
          <input
            id="inquiry-name"
            type="text"
            value={senderName}
            onChange={(e) => {
              setSenderName(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Alex Rivera"
            className="w-full min-h-[44px] rounded-sm border border-white/15 bg-navy-midnight px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-copper-400 focus:outline-hidden"
          />
        </div>
        <div>
          <label htmlFor="inquiry-org" className="block font-mono text-xs text-slate-300 mb-1.5">
            Company or context (optional)
          </label>
          <input
            id="inquiry-org"
            type="text"
            value={organization}
            onChange={(e) => {
              setOrganization(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Team, conference, or repo"
            className="w-full min-h-[44px] rounded-sm border border-white/15 bg-navy-midnight px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-copper-400 focus:outline-hidden"
          />
        </div>
      </div>

      <div>
        <label htmlFor="inquiry-message" className="block font-mono text-xs text-slate-300 mb-1.5">
          Message or brief
        </label>
        <textarea
          id="inquiry-message"
          rows={3}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (feedback) setFeedback(null);
          }}
          placeholder={activeRoute.placeholder}
          className="w-full rounded-sm border border-white/15 bg-navy-midnight px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-copper-400 focus:outline-hidden"
        />
        <p className="mt-1.5 font-mono text-[11px] text-slate-400">
          Subject preview: <span className="text-slate-200">{composedSubject}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={STATIC_MAILTO_HREF}
          data-cta-location="connect_composer_mailto"
          onClick={(e) => handleLaunchClick('composer_mailto', e)}
          onAuxClick={(e) => handleLaunchAuxClick('composer_mailto', e)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-sm bg-copper-300 px-4 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-copper-400 transition-colors"
        >
          <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
          Open in email app
        </a>
        <a
          href={STATIC_GMAIL_HREF}
          target="_blank"
          rel="noopener noreferrer"
          data-cta-location="connect_composer_gmail"
          onClick={(e) => handleLaunchClick('composer_gmail', e)}
          onAuxClick={(e) => handleLaunchAuxClick('composer_gmail', e)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-white/15 bg-navy-midnight/85 px-4 text-xs sm:text-sm font-medium text-slate-100 hover:border-copper-300/60 hover:text-copper-300 transition-colors"
        >
          Compose in Gmail <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={handleCopyInquiry}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-white/15 bg-navy-midnight/85 px-4 font-mono text-xs text-slate-200 hover:border-copper-500/50 hover:text-white transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
          {copied ? 'Copied inquiry' : 'Copy formatted inquiry'}
        </button>
      </div>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className={`text-xs font-mono ${feedback.tone === 'error' ? 'text-amber-300' : 'text-emerald-400'}`}
        >
          {feedback.text}
        </p>
      )}

      {/* Route 4: Business AI implementation stays explicitly separated via OIA */}
      <div className="border-t border-white/10 pt-4">
        <p className="font-mono text-xs text-copper-400 mb-1">BUSINESS AI IMPLEMENTATION // ROUTE 4 (OIA)</p>
        <p className="text-xs leading-relaxed text-slate-300 mb-3">
          Looking to put one workflow into production for your business? Commercial engagements run through Orion Intelligence Agency (fixed-scope Readiness Scan first, then scoped implementation sprints).
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={READINESS_SCAN.href}
            target="_blank"
            rel="noopener noreferrer"
            data-cta-location="connect_composer_oia_scan"
            onClick={() => trackEvent(window, 'generate_lead', { method: 'oia_readiness_scan', intent: 'implementation' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono text-copper-300 hover:text-copper-400 underline underline-offset-4"
          >
            OIA Readiness Scan <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <a
            href={OIA_CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-cta-location="connect_composer_oia_contact"
            onClick={() => trackEvent(window, 'generate_lead', { method: 'oia_contact', intent: 'implementation' })}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono text-slate-300 hover:text-white underline underline-offset-4"
          >
            OIA Contact Page <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default ConnectComposer;
