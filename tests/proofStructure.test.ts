import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { RESOURCES, proofGroupFor } from '../constants';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appSrc = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
const proofPage = appSrc.slice(appSrc.indexOf('const ResourcesPage = '), appSrc.indexOf('const CaseStudyPage = '));

/**
 * 2026-09-29 site audit, Proof: a sales sheet, a speaker bio, a blank template,
 * and a runtime receipt are not interchangeable kinds of proof. The page used
 * an enforcement-layer taxonomy for every download, so the speaking one-sheet
 * read as an "L4: Gated Substrate" artifact whose output was an "egress reject
 * record". The page now separates evidence, approach, reference material, and
 * commercial/speaking material, and downloads carry no enforcement-layer labels.
 */

test('the Proof page leads with evidence, then cases, then approach, then reference, then commercial', () => {
  const order = ['id="evidence-first"', 'id="cases"', 'id="approach"', 'id="production"', 'id="commercial"'].map((needle) => {
    const at = proofPage.indexOf(needle);
    assert.ok(at >= 0, `expected ${needle} on the Proof page`);
    return at;
  });
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'sections are out of order');
  assert.ok(
    proofPage.indexOf('<EvidenceSection />') < proofPage.indexOf('id="approach"'),
    'checkable claims must come before the architecture explanations',
  );
});

// Real, sourced case narratives sit directly after the checkable claims, and link to
// /proof/cases/<slug>, never to /case-studies (illustrative reference architectures).
test('the Proof page lists every proof case right after the evidence, linked under /proof/cases', () => {
  const cases = proofPage.slice(proofPage.indexOf('id="cases"'), proofPage.indexOf('id="approach"'));
  assert.ok(cases.length > 0 && proofPage.indexOf('id="cases"') > proofPage.indexOf('<EvidenceSection />'));
  assert.match(cases, /PROOF_CASES\.map\(/);
  assert.match(cases, /to=\{`\/proof\/cases\/\$\{c\.slug\}`\}/);
  assert.doesNotMatch(cases, /case-studies/);
});

test('every download lands in exactly one plainly labeled group', () => {
  assert.ok(RESOURCES.length > 0, 'expected downloads to classify');
  for (const r of RESOURCES) {
    const group = proofGroupFor(r);
    assert.ok(['resources', 'commercial'].includes(group), `${r.title}: unexpected group ${group}`);
  }
  assert.equal(proofGroupFor(RESOURCES.find((r) => r.fileName === 'Speaking_One_Sheet.pdf')!), 'commercial');
  assert.equal(proofGroupFor(RESOURCES.find((r) => r.fileName === 'Case_Study_Template.docx')!), 'resources');
});

test('downloads no longer wear enforcement-layer labels', () => {
  assert.ok(!proofPage.includes('<ProofArtifactCard'), 'the Proof page must not render downloads as enforcement artifacts');
  assert.doesNotMatch(appSrc, /Download Proof Asset/, 'a sales sheet or template is not a proof asset');
  assert.match(proofPage, /<DownloadCard /);
});

test('no download is marked gated, because DownloadCard has no gated path', () => {
  // DownloadCard always links the file. Gating a resource without first adding a
  // gated branch to DownloadCard would silently serve it anyway.
  const gated = RESOURCES.filter((r) => r.gated).map((r) => r.fileName);
  assert.deepEqual(gated, [], 'add a gated branch to DownloadCard before marking a resource gated');
});

// 2026-09-29, audit item 1.4 (Dan): the priced engagement sheet is retired from this
// site. Implementation inquiries go through the Contact intents instead.
test('the priced engagement sheet is retired and Proof points commercial inquiries at Contact', () => {
  assert.ok(!RESOURCES.some((r) => /What_We_Deliver/i.test(r.fileName)), 'no download entry');
  assert.ok(!fs.existsSync(path.join(root, 'public/assets/What_We_Deliver.pdf')), 'no served file');
  assert.doesNotMatch(proofPage, /Service and speaking documents/, 'no service document remains');
  const commercial = proofPage.slice(proofPage.indexOf('id="commercial"'));
  assert.ok(commercial.length < proofPage.length, 'expected the commercial section (positive control)');
  assert.match(commercial, /to="\/connect"/, 'the commercial section must route inquiries to Contact');
});

// Acceptance review 2026-12-05: the gate simulator receipt cut a long JSON
// value mid-word at 390 px (and by 45 px at 1280) with no sign that it
// scrolled, because overlay scrollbars stay hidden on mobile and macOS. The
// receipt wraps instead, so every value is visible without scrolling.
test('the gate simulator receipt wraps long values instead of clipping them', async () => {
  const React = await import('react');
  const { renderToString } = await import('react-dom/server');
  const { MemoryRouter } = await import('react-router-dom');
  const { JSDOM } = await import('jsdom');
  const { default: GateSimulator } = await import('../components/GateSimulator');
  const html = renderToString(
    React.createElement(MemoryRouter, { initialEntries: ['/proof'] }, React.createElement(GateSimulator)),
  );
  const doc = new JSDOM(html).window.document;
  const receipt = doc.querySelector('pre[aria-label="Emitted decision receipt"]');
  assert.ok(receipt, 'the receipt renders');
  const cls = (receipt!.getAttribute('class') ?? '').split(/\s+/);
  assert.ok(cls.includes('whitespace-pre-wrap'), 'the receipt keeps JSON indentation but wraps long lines');
  assert.ok(cls.includes('break-words'), 'a single long token breaks rather than overflowing');
  assert.ok(!cls.includes('whitespace-pre'), 'no unwrapped whitespace-pre on the receipt');
});
