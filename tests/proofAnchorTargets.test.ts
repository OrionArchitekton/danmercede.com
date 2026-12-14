import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { proofAnchorTargetIds } from './proofAnchorTargets';

// Review cycle 3 on #290 (MEDIUM): the built /proof anchor test swept every
// body id. With VITE_BUTTONDOWN_USERNAME set, the newsletter form renders
// <input id="bd-email"> inside the page body, and the test then demanded a
// scroll margin on a form field and failed for a reason unrelated to anchors.
const page = (extra = '') => new JSDOM(`<!doctype html><html><body><div id="root">
  <div class="sticky"><nav><a href="#approach">Approach</a></nav></div>
  <main id="main-content">
    <section id="approach"><h2>Approach</h2></section>
    <section id="gate-simulator"><h3 id="gate-simulator-heading">Demo</h3></section>
    <span id="authority"></span>
    ${extra}
  </main></div></body></html>`).window.document;

test('section, heading and deep-link ids are anchor targets', () => {
  const ids = proofAnchorTargetIds(page());
  for (const id of ['approach', 'gate-simulator', 'gate-simulator-heading', 'authority']) {
    assert.ok(ids.has(id), `#${id} is an anchor target`);
  }
});

test('form field ids (the env-gated newsletter form) are not anchor targets', () => {
  const ids = proofAnchorTargetIds(page(`<form id="bd-form"><label for="bd-email">Email</label><input id="bd-email" type="email"><select id="bd-topic"></select><textarea id="bd-note"></textarea><button id="bd-submit">Subscribe</button></form>`));
  for (const id of ['bd-email', 'bd-topic', 'bd-note', 'bd-submit', 'bd-form']) {
    assert.ok(!ids.has(id), `#${id} is a form id, not a fragment target`);
  }
  assert.ok(ids.has('approach'), 'real targets still count');
});
