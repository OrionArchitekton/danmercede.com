import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import {
  ABOUT_BIO,
  FOOTER_LINKS,
  GUIDES,
  IDENTITY_LINE,
  PROCTOR_FINALIST,
  PROOF_EVIDENCE,
  PUBLISHED_PACKAGES,
  EMPLOYMENT_INTENT,
  RECRUITER_FAST_TRACK,
  RESUME_PDF_PATH,
  UPSTREAM_PROOF_PRS,
  VENTURES,
} from '../constants';
import { SPEAKING_IDENTITY } from '../speakingData';
import { GUIDE_JOURNEYS, guideJourney } from '../contentDiscovery';
import { ROUTE_META, PERSON_ID, WEBSITE_ID, routeJsonLdText } from '../seoMeta';
import ConnectComposer from '../components/ConnectComposer';
import EcosystemMap from '../components/EcosystemMap';
import MeridianArtifactStage from '../components/monograph/MeridianArtifactStage';
import { RelatedContentShelf } from '../components/ArticleEngagement';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('D1: upstream PRs and Dan-owned registry packages are verified and accurately framed', () => {
  assert.equal(UPSTREAM_PROOF_PRS.length, 5);
  const repos = new Set(UPSTREAM_PROOF_PRS.map((item) => item.repo));
  assert.equal(repos.size, 4);
  for (const expected of [
    'https://github.com/EleutherAI/lm-evaluation-harness/pull/3916',
    'https://github.com/truera/trulens/pull/2536',
    'https://github.com/truera/trulens/pull/2537',
    'https://github.com/punkpeye/fastmcp/pull/275',
    'https://github.com/Arize-ai/openinference/pull/3238',
  ]) {
    assert.ok(UPSTREAM_PROOF_PRS.some((p) => p.href === expected), `missing upstream PR: ${expected}`);
  }

  assert.equal(PUBLISHED_PACKAGES.filter((p) => p.registry === 'PyPI').length, 6);
  assert.equal(PUBLISHED_PACKAGES.filter((p) => p.registry === 'npm').length, 1);
  assert.ok(
    !PUBLISHED_PACKAGES.some((p) => /pypi\.org\/project\/failclosed/i.test(p.href)),
    'failclosed must remain GitHub-only, never attributed on PyPI',
  );

  const independent = PROOF_EVIDENCE.find((tier) => tier.id === 'independent');
  assert.ok(independent);
  const indSources = independent.claims.flatMap((c) => c.sources ?? []);
  assert.ok(indSources.includes('https://github.com/EleutherAI/lm-evaluation-harness/pull/3916'));
  assert.ok(indSources.includes('https://github.com/truera/trulens/pull/2536'));
  assert.ok(indSources.includes('https://github.com/truera/trulens/pull/2537'));

  const published = PROOF_EVIDENCE.find((tier) => tier.id === 'published');
  assert.ok(published);
  const pubJson = JSON.stringify(published.claims);
  assert.ok(pubJson.includes('orionintelligenceagency.com/sample-diagnostic'));
  assert.ok(!pubJson.includes('orionintelligenceagency.com/case-studies'), 'retired 404 /case-studies verifier must be replaced');
});

test('D2: IDENTITY_LINE stays verbatim, MeridianArtifactStage demotes .glb and explains business outcome, OIA aligns with catalog', () => {
  assert.equal(
    IDENTITY_LINE,
    'Operator and systems builder. I turn AI experiments into workflows teams can actually run.',
  );
  const stageHtml = renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: ['/'] }, React.createElement(MeridianArtifactStage)),
  );
  assert.match(stageHtml, /stop silent model errors/i);
  const glbAnchor = /<a[^>]*href="\/media\/blender\/meridian-monolith\.glb"[^>]*>/.exec(stageHtml);
  assert.ok(glbAnchor, 'expected 3D source asset link');
  assert.doesNotMatch(glbAnchor[0], /text-copper-/, '.glb link must be demoted from primary copper CTA styling');

  const oia = VENTURES.find((v) => v.slug === 'orion-intelligence');
  assert.ok(oia);
  // The agency offers; the page does not say that it helped.
  assert.equal(oia.description, 'Orion Intelligence Agency offers fixed-scope website and workflow improvements that small and mid-sized businesses can own and maintain.');
  assert.match(oia.operatingConstraints, /Readiness Scan/i);
  assert.match(oia.operatingConstraints, /zero forced monthly retainers/i);
  assert.doesNotMatch(oia.operatingConstraints, /No public package price list/i);
});

test('D4 + D6: EcosystemMap shows 3 entities, OIA title is Principal AI Systems Engineer, and /connect emits ContactPage JSON-LD', () => {
  const mapHtml = renderToStaticMarkup(
    React.createElement(EcosystemMap, { selectedSlug: null, onSelect: () => {} }),
  );
  assert.match(mapHtml, /3 entities/);
  assert.doesNotMatch(mapHtml, /6 entities/);

  const oia = VENTURES.find((v) => v.slug === 'orion-intelligence')!;
  assert.match(oia.ecosystemRole, /Principal AI Systems Engineer/);
  assert.doesNotMatch(oia.ecosystemRole, /Founder/);

  const connectMeta = ROUTE_META['/connect'];
  assert.equal(connectMeta.schemaType, 'ContactPage');
  const parsed = JSON.parse(routeJsonLdText('/connect', connectMeta)) as {
    '@graph': Array<Record<string, unknown>>;
  };
  const contactNode = parsed['@graph'].find((n) => n['@type'] === 'ContactPage');
  assert.ok(contactNode, '/connect JSON-LD must include a ContactPage node');
  assert.equal(contactNode['@id'], 'https://www.danmercede.com/connect#contactpage');
  assert.deepEqual(contactNode.mainEntity, { '@id': PERSON_ID });
  assert.deepEqual(contactNode.isPartOf, { '@id': WEBSITE_ID });
  assert.equal(
    parsed['@graph'].filter((n) => n['@type'] === 'Person').length,
    0,
    '/connect route JSON-LD must reference #person, never declare a second Person node',
  );
});

test('D3 + D9: ConnectComposer renders its browser-only controls, all guides resolve work mappings, and Footer has 3 columns with Dev.to', () => {
  assert.equal(RESUME_PDF_PATH, '/assets/Dan_Mercede_Resume.pdf');
  assert.equal(RECRUITER_FAST_TRACK.proofPills.length, 4);

  const composerHtml = renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: ['/connect'] }, React.createElement(ConnectComposer)),
  );
  assert.match(composerHtml, />Write to Dan</);
  assert.match(composerHtml, /mailto:contact@danmercede\.com/);
  assert.match(composerHtml, /mail\.google\.com\/mail\/\?view=cm/);
  assert.match(composerHtml, /Copy the text/);
  assert.match(composerHtml, /orionintelligenceagency\.com\/readiness-scan/);
  assert.match(composerHtml, /orionintelligenceagency\.com\/contact/);

  for (const guide of GUIDES) {
    const journey = guideJourney(guide.slug);
    assert.ok(journey, `guide ${guide.slug} must have a GUIDE_JOURNEYS entry`);
    assert.ok(journey.work, `guide ${guide.slug} must map to a companion work (${Object.keys(GUIDE_JOURNEYS).length} mapped)`);
  }

  const essayShelfHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: ['/thoughts/2026-09-30-the-knowledge-graph-my-agents-stopped-asking'] },
      React.createElement(RelatedContentShelf, {
        kind: 'essay',
        currentSlug: '2026-09-30-the-knowledge-graph-my-agents-stopped-asking',
      }),
    ),
  );
  assert.match(essayShelfHtml, /href="\/connect"/);
  assert.match(essayShelfHtml, /href="\/proof#independent"/);
  assert.doesNotMatch(essayShelfHtml, /data-guide-next-step/);

  const groups = new Set(FOOTER_LINKS.map((l) => l.group));
  assert.deepEqual([...groups].sort(), ['ecosystem', 'explore', 'profiles']);
  assert.ok(FOOTER_LINKS.some((l) => l.href === 'https://dev.to/danmercede' && l.group === 'profiles'));

  const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  assert.match(appSrc, /id="recruiter-fast-track"/);
  assert.match(appSrc, /href=\{RESUME_PDF_PATH\}/);
  assert.match(appSrc, /<ConnectComposer\b/);
  const thoughtsSection = appSrc.slice(appSrc.indexOf('const ThoughtsPage'), appSrc.indexOf('const ThoughtDetailPage'));
  assert.match(thoughtsSection, /<FollowFieldNotes\s*\/>/);
});

// Wording of 2026-12-22: plain words on the contact page, the hiring line, and an
// email address that works without the form.
test('the contact page speaks plainly, carries the hiring line and keeps the direct email', () => {
  assert.equal(
    EMPLOYMENT_INTENT.detail,
    "I help teams adopt AI, improve operations and put new workflows into practice. I'm open to full-time and contract roles.",
  );
  const composerHtml = renderToStaticMarkup(
    React.createElement(MemoryRouter, { initialEntries: ['/connect'] }, React.createElement(ConnectComposer)),
  );
  const visible = composerHtml.replace(/<[^>]+>/g, ' ');
  assert.ok(visible.includes('Do you want one AI workflow running in your business?'), 'the business question is the short one');
  const placeholders = [...composerHtml.matchAll(/(?:placeholder|aria-label)="([^"]*)"/g)].map((m) => m[1]).join(' ');
  assert.doesNotMatch(`${visible} ${placeholders}`, /zero-backend|composer|\broute\b|formatted|prefilled|\bFDE\b|\/\//i);

  const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const connect = appSrc.slice(appSrc.indexOf('const ConnectPage ='), appSrc.indexOf('const RolesPage ='));
  assert.match(connect, /href=\{`mailto:\$\{CONTACT_EMAIL\}`\}\s+data-cta-location="connect_direct_email"/);
  assert.doesNotMatch(connect, /Previewing route|Implementation routing|attribution tags/);
});

test('Proof EvidenceSection emits anchor-safe tier ids (including #independent) with sticky-bar scroll margin', () => {
  assert.ok(PROOF_EVIDENCE.some((tier) => tier.id === 'independent'), 'PROOF_EVIDENCE must include the independent tier');
  const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const evidenceSrc = appSrc.slice(appSrc.indexOf('const EvidenceSection ='), appSrc.indexOf('const DownloadCard ='));
  assert.match(evidenceSrc, /key=\{tier\.id\}\s+id=\{tier\.id\}/, 'EvidenceSection must emit id={tier.id} on each tier container');
  assert.match(evidenceSrc, /\bscroll-mt-40\b/, 'EvidenceSection tier anchors must clear both sticky bars with scroll-mt-40');
  assert.match(RECRUITER_FAST_TRACK.logistics, /runnable at \/proof\./);
});

test('master n1380 chronology: Apple and Diageo via Mosaic (2006-2009), Nestle USA (2011-2014), zero direct Diageo employment phrasing', () => {
  const surfaces: Array<[string, string]> = [
    ['ABOUT_BIO', ABOUT_BIO.sections.flatMap((s) => s.paragraphs).join('\n')],
    ['SPEAKING_IDENTITY', SPEAKING_IDENTITY.standardBio100w],
    ['App.tsx OPERATING_MILESTONES', fs.readFileSync(path.join(root, 'App.tsx'), 'utf8')],
    ['dan-mercede-resume.html', fs.readFileSync(path.join(root, 'docs/one-sheets/dan-mercede-resume.html'), 'utf8')],
    ['speaking-one-sheet.html', fs.readFileSync(path.join(root, 'docs/one-sheets/speaking-one-sheet.html'), 'utf8')],
  ];
  for (const [label, text] of surfaces) {
    assert.doesNotMatch(text, /field\s+sales\s+at\s+Diageo|\bat\s+Diageo\b/i, `${label} must not read as direct Diageo employment`);
    for (const required of ['Mosaic', 'Diageo', '2006-2009', '2011-2014']) {
      assert.ok(text.includes(required), `${label} must include settled n1380 token: ${required}`);
    }
  }
});

test('Decisions H, D, and I: verified UiPath 31/203 finalist framing without prize/finale overclaim, clean sameAs, Tier 1 browser-native composer', () => {
  const independent = PROOF_EVIDENCE.find((tier) => tier.id === 'independent')!;
  const uipathClaim = independent.claims.find((c) => /UiPath selected Proctor/.test(c.claim));
  assert.ok(uipathClaim, 'PROOF_EVIDENCE independent tier must carry UiPath AgentHack 2026 claim');
  assert.equal(uipathClaim.claim, 'UiPath selected Proctor as one of 31 AgentHack 2026 finalists from 203 judged submissions, including 11 finalists in the Test Cloud track.');
  // This group promises that no entry rests on our own word, so the entry says only
  // what the two linked UiPath pages show.
  assert.doesNotMatch(uipathClaim.claim, /finale/i);
  // 31 is the number for all three tracks together, not for Track 3.
  assert.equal(PROCTOR_FINALIST.label, 'Finalist, UiPath AgentHack 2026 (31 of 203 judged submissions, all tracks)');
  assert.ok(
    (uipathClaim.sources ?? []).includes('https://forum.uipath.com/t/this-years-uipath-agenthack-finalist-teams-are-here/5762660'),
  );
  assert.ok(
    (uipathClaim.sources ?? []).includes('https://forum.uipath.com/t/here-are-the-uipath-agenthack-2026-winners/5766658'),
    'the winners page stays beside the finalists page',
  );

  const uipathSurfaces: Array<[string, string]> = [
    ['App.tsx homepage proof strip', fs.readFileSync(path.join(root, 'App.tsx'), 'utf8')],
    ['dan-mercede-resume.html', fs.readFileSync(path.join(root, 'docs/one-sheets/dan-mercede-resume.html'), 'utf8')],
    ['speaking-one-sheet.html', fs.readFileSync(path.join(root, 'docs/one-sheets/speaking-one-sheet.html'), 'utf8')],
  ];
  for (const [label, text] of uipathSurfaces) {
    assert.match(text, /31 finalists from 203 judged submissions/, `${label} must use verified UiPath 31/203 finalist wording`);
    assert.doesNotMatch(text, /203 judged submissions, Track 3/, `${label}: 31 is the number for all tracks together`);
    assert.match(text, /no finale presentation or prize/i, `${label} must explicitly state no finale presentation or prize`);
    assert.doesNotMatch(
      text,
      /AgentHack[^.\n]{0,120}\b(?:winner|won\s+(?:first|1st|a\s+prize|the\s+prize|award)|presented\s+at\s+the\s+finale)\b/i,
      `${label} must never imply a prize, win, or finale presentation`,
    );
  }

  // Decision D: index.html Person.sameAs stays clean of redirected satellites and same-origin paths.
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const excluded of ['danielmercede.com', 'danmercede.info', 'danielmercede.info', 'danmercede.com/notes']) {
    assert.ok(!indexHtml.includes(excluded), `index.html Person.sameAs must not contain ${excluded}`);
  }

  // Decision I: ConnectComposer stays Tier 1 browser-native with zero server-side form APIs.
  const composerSrc = fs.readFileSync(path.join(root, 'components/ConnectComposer.tsx'), 'utf8');
  assert.doesNotMatch(composerSrc, /\bfetch\s*\(|\/api\/|resend/i, 'ConnectComposer must remain strictly Tier 1 browser-native');
});

test('Decision H: no content source or generated constant claims a UiPath AgentHack finale presentation', () => {
  // Every markdown source under content/ plus every generated constants file the
  // compile scripts emit. Proctor was a selected finalist only: no finale
  // presentation and no prize, so the only permitted "finale" wording is the
  // explicit negation ("no finale presentation", "no live finale presentation").
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(full);
      return /\.mdx?$/.test(entry.name) ? [full] : [];
    });
  const generated = fs
    .readdirSync(root)
    .filter((name) => /^constants\..*generated\.ts$|^constants\.notes\.index\.ts$/.test(name))
    .map((name) => path.join(root, name));
  const sources = [...walk(path.join(root, 'content')), ...generated];
  assert.ok(generated.length >= 5, 'expected the generated constants files to be scanned');
  assert.ok(
    sources.some((file) => file.endsWith('2026-07-23-partial-oracles-for-agent-testing.md')),
    'expected the partial-oracles note to be scanned',
  );

  const allowedNegation = /\bno\s+(?:live\s+)?finale\s+presentation\b/gi;
  const finaleWording = /\b(?:finale|finals|live\s+final|grand\s+final)\b/gi;
  const offenders: string[] = [];
  for (const file of sources) {
    const text = fs.readFileSync(file, 'utf8');
    if (!/AgentHack|UiPath/i.test(text)) continue;
    const stripped = text.replace(allowedNegation, '');
    for (const match of stripped.matchAll(finaleWording)) {
      const at = match.index ?? 0;
      offenders.push(
        `${path.relative(root, file)}: ...${stripped.slice(Math.max(0, at - 80), at + 20).replace(/\s+/g, ' ')}...`,
      );
    }
  }
  assert.deepEqual(offenders, [], `UiPath AgentHack finale-presentation overclaim found:\n${offenders.join('\n')}`);
});

test('Fork Around & Find Out names the hackathon by the title of its own page (luma.com/hacksprint-sf)', async () => {
  const { WORKS } = await import('../constants');
  const { default: showcase } = await import('../data/fork-around-find-out');
  const texts = JSON.stringify([WORKS, PROOF_EVIDENCE, showcase]).match(/Daytona HackSprint.{0,40}/g) ?? [];
  assert.equal(texts.length, 6);
  for (const text of texts) assert.ok(text.startsWith('Daytona HackSprint w/ Braintrust - SF, July 2026'), text);
});
