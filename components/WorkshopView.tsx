import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, ExternalLink, MapPin } from 'lucide-react';
import { AI_RELIABILITY_BRIDGE } from '../constants';
import { availabilityNotice, type WorkshopPage } from '../workshopData';

// Workshop companion page (/workshops/<slug>). An undecided value in the page data is
// null: its line is left out, and one availability notice names what is still open, so
// nothing is guessed. Static data only: the build-time render and the hydrating client
// produce the same markup.

const MaterialLink = ({ label, url }: { label: string; url: string | null }) =>
  url === null ? null : (
    <li>
      {label}:{' '}
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-copper-300 underline underline-offset-4 hover:text-copper-400">
        {url} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
    </li>
  );

const Command = ({ children }: { children: string }) => (
  <code className="font-mono text-xs text-copper-300">{children}</code>
);

// Every second part of a text split at its backticks is code.
const withCode = (text: string) =>
  text.split('`').map((part, i) => (i % 2 === 1 ? <Command key={i}>{part}</Command> : part));

const AvailabilityNotice = ({ workshop }: { workshop: WorkshopPage }) => {
  const text = availabilityNotice(workshop);
  return text === null ? null : (
    <p data-availability-notice="" className="text-sm text-slate-300">{text}</p>
  );
};

export const WorkshopView = ({ workshop: w }: { workshop: WorkshopPage }) => (
  <div className="pt-20">
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-14">
      <header className="meridian-plate-accent rounded-lg p-6 sm:p-10 space-y-5">
        <Link to="/speaking" className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs text-slate-300 hover:text-copper-300">
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Speaking
        </Link>
        <p className="folio-index text-copper-400">
          {w.event.stage} · {w.event.conference}
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-tight">{w.title}</h1>
        <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-[62ch]">{w.summary}</p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="font-mono text-xs uppercase tracking-wider text-slate-400">When</dt>
            <dd className="text-slate-100">
              <Calendar className="inline w-3.5 h-3.5 mr-1 text-copper-400" aria-hidden="true" />
              {w.event.dateLabel}, {w.event.timeLabel} ({w.event.dayLabel})
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-wider text-slate-400">Where</dt>
            <dd className="text-slate-100">
              <MapPin className="inline w-3.5 h-3.5 mr-1 text-copper-400" aria-hidden="true" />
              {w.event.venue}. {w.event.attendance}.
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-mono text-xs uppercase tracking-wider text-slate-400">Format</dt>
            <dd className="text-slate-100">{w.event.format}</dd>
          </div>
        </dl>
        <p className="text-sm text-slate-100">{w.event.passNote}</p>
        <a
          href={w.event.sessionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-copper-300 hover:text-copper-400"
        >
          OpsWorld sessions <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>
      </header>

      <section aria-labelledby="workshop-build-heading" className="space-y-4">
        <h2 id="workshop-build-heading" className="text-2xl font-semibold text-white">What you will build in 50 minutes</h2>
        <p className="text-sm leading-relaxed text-slate-300">{w.build.intro}</p>
        <ul className="space-y-2 text-sm text-slate-300 list-disc pl-5">
          {w.build.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        {w.build.deliverablesDetail === null ? null : (
          <p className="text-sm text-slate-300">Exact starter files and exercise outputs: {w.build.deliverablesDetail}</p>
        )}
      </section>

      <section aria-labelledby="workshop-setup-heading" className="space-y-4">
        <h2 id="workshop-setup-heading" className="text-2xl font-semibold text-white">Before you arrive: setup checklist</h2>
        <p className="text-sm leading-relaxed text-slate-300">{w.setup.intro}</p>
        <ul className="space-y-3 text-sm text-slate-300">
          {w.setup.items.map((item) => (
            <li key={item.label} className="meridian-plate rounded-sm p-4">
              <strong className="text-white">{item.label}:</strong> {item.detail}
              {item.command ? (
                <>
                  {' '}
                  <Command>{item.command}</Command>
                </>
              ) : null}
              {item.commandNote ? <> {withCode(item.commandNote)}</> : null}
              {item.note ? (
                <p className="mt-3">
                  <strong className="text-white">{item.note.lead}</strong> {withCode(item.note.body)}
                </p>
              ) : null}
            </li>
          ))}
          {w.materials.starterRepoUrl === null ? null : (
            <li className="meridian-plate rounded-sm p-4">
              <strong className="text-white">Starter repository:</strong> Clone the starter repository before you arrive (link under Session materials).
            </li>
          )}
          {w.setup.starterRepoVerifyCommand === null ? null : (
            <li className="meridian-plate rounded-sm p-4">
              <strong className="text-white">Setup check command:</strong>{' '}
              <code className="font-mono text-xs text-copper-300">{w.setup.starterRepoVerifyCommand}</code>
            </li>
          )}
        </ul>
        <h3 className="text-lg font-semibold text-white pt-2">Session materials</h3>
        {Object.values(w.materials).some((url) => url !== null) ? (
          <ul className="space-y-2 text-sm text-slate-300">
            <MaterialLink label="Starter repo" url={w.materials.starterRepoUrl} />
            <MaterialLink label="Slides" url={w.materials.slidesUrl} />
            <MaterialLink label="Recording" url={w.materials.recordingUrl} />
          </ul>
        ) : null}
        <AvailabilityNotice workshop={w} />
      </section>

      <section aria-labelledby="workshop-agenda-heading" className="space-y-4">
        <h2 id="workshop-agenda-heading" className="text-2xl font-semibold text-white">
          {w.agenda.timingConfirmed ? 'Agenda (50 minutes)' : 'Planned agenda (50 minutes)'}
        </h2>
        <p className="text-sm text-slate-300">
          Slot: {w.event.dateLabel}, {w.event.timeLabel}.
          {w.agenda.timingConfirmed ? null : ' The segment times below are planned. The split may change slightly before the session.'}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="font-mono text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th scope="col" className="py-2 pr-4">Time (PST)</th>
                <th scope="col" className="py-2 pr-4">Minutes</th>
                <th scope="col" className="py-2 pr-4">Segment</th>
                <th scope="col" className="py-2">Focus</th>
              </tr>
            </thead>
            <tbody>
              {w.agenda.items.map((row) => (
                <tr key={row.time} className="border-t border-white/10 align-top">
                  <td className="py-2 pr-4 whitespace-nowrap">{row.time}</td>
                  <td className="py-2 pr-4">{row.minutes}</td>
                  <td className="py-2 pr-4 text-white">{row.segment}</td>
                  <td className="py-2">{row.focus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="workshop-concepts-heading" className="space-y-4">
        <h2 id="workshop-concepts-heading" className="text-2xl font-semibold text-white">Solution docs and runbook freshness</h2>
        {w.concepts.map((c) => (
          <p key={c.term} className="text-sm leading-relaxed text-slate-300">
            <strong className="text-white">{c.term}.</strong> {c.body}
          </p>
        ))}
      </section>

      <section aria-labelledby="workshop-implementation-heading" className="meridian-plate-accent rounded-lg p-6 sm:p-8 space-y-4">
        <h2 id="workshop-implementation-heading" className="text-2xl font-semibold text-white">{w.implementation.heading}</h2>
        <p className="text-sm leading-relaxed text-slate-300">{w.implementation.body}</p>
        <a
          href={AI_RELIABILITY_BRIDGE.href}
          data-cta-location="workshop_implementation"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-sm bg-copper-300 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-copper-400 transition-colors"
        >
          Orion Intelligence Agency: AI Reliability <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      </section>

      <section aria-labelledby="workshop-speaker-heading" className="space-y-4">
        <h2 id="workshop-speaker-heading" className="text-2xl font-semibold text-white">Speaker</h2>
        <p className="text-base text-white">
          <strong>{w.speaker.name}</strong>, {w.speaker.role}, {w.speaker.organization}
        </p>
        {w.coFacilitator ? (
          <p className="text-base text-white">
            Co-facilitator: {w.coFacilitator.name}, {w.coFacilitator.role}, {w.coFacilitator.organization}
          </p>
        ) : null}
        {w.speaker.paragraphs.map((p) => (
          <p key={p} className="text-sm leading-relaxed text-slate-300">{p}</p>
        ))}
        <h3 className="text-lg font-semibold text-white pt-2">Recognition and speaking</h3>
        <ul className="space-y-2 text-sm text-slate-300 list-disc pl-5">
          {w.speaker.recognition.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-4 pt-2">
          <Link to="/about" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-mono text-copper-300 hover:text-copper-400">
            Full background <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link to="/speaking" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-mono text-copper-300 hover:text-copper-400">
            Talks and workshops <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </article>
  </div>
);

export default WorkshopView;
