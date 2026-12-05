import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ORIGIN = 'http://127.0.0.1:4173';
const CANARY = 'http://127.0.0.1:4199/__design-lint-canary/';

const page = (path, status = 200) => ({ path, url: `${ORIGIN}${path}`, status });
const finding = (file, antipattern, severity = 'warning', advisory = false) => ({
  antipattern,
  name: antipattern,
  severity,
  category: 'quality',
  file,
  line: 0,
  snippet: 'x',
  selector: 'p',
  ...(advisory ? { advisory: true } : {}),
});
const canaryHit = finding(CANARY, 'gradient-text');

async function load() {
  return import('../scripts/designLint.mjs');
}

test('scenario 1: findings on a served site report RAN with per-rule and per-page tallies', async () => {
  const { buildReport } = await load();
  const stdout = JSON.stringify([
    canaryHit,
    finding(`${ORIGIN}/`, 'line-length'),
    finding(`${ORIGIN}/`, 'line-length'),
    finding(`${ORIGIN}/`, 'straggler', 'advisory', true),
    finding(`${ORIGIN}/about/`, 'overused-font'),
  ]);
  const report = buildReport({
    exitCode: 2,
    stdout,
    pages: [page('/'), page('/about/'), page('/proof/')],
    canaryUrl: CANARY,
  });
  assert.equal(report.status, 'RAN');
  assert.equal(report.detector.exitCode, 2);
  assert.equal(report.pagesRequested, 3);
  assert.equal(report.pagesScanned, 3);
  assert.equal(report.pagesWithFindings, 2);
  assert.deepEqual(report.totals, { findings: 4, primary: 3, advisory: 1, bySeverity: { warning: 3, advisory: 1 } });
  assert.equal(report.canary.primaryFindings, 1);
  const lineLength = report.byRule.find((r) => r.rule === 'line-length');
  assert.deepEqual(
    { count: lineLength.count, pages: lineLength.pages, severity: lineLength.severity },
    { count: 2, pages: 1, severity: 'warning' },
  );
  assert.equal(report.byRule[0].rule, 'line-length', 'rules sort by count, highest first');
  const proof = report.byPage.find((p) => p.path === '/proof/');
  assert.deepEqual(proof, { path: '/proof/', findings: 0, primary: 0, advisory: 0 });
  assert.equal(report.byPage.length, 3, 'every scanned page appears, including clean ones');
});

test('scenario 2: a clean site is RAN with zero site findings; canary findings never count', async () => {
  const { buildReport } = await load();
  const report = buildReport({
    exitCode: 2,
    stdout: JSON.stringify([canaryHit]),
    pages: [page('/')],
    canaryUrl: CANARY,
  });
  assert.equal(report.status, 'RAN');
  assert.equal(report.totals.findings, 0);
  assert.equal(report.pagesScanned, 1);
  assert.equal(report.pagesWithFindings, 0);
});

test('scenario 3: exit 1 with an empty array is NOT RUN, never clean', async () => {
  const { buildReport } = await load();
  const report = buildReport({ exitCode: 1, stdout: '[]', pages: [page('/')], canaryUrl: CANARY });
  assert.equal(report.status, 'NOT_RUN');
  assert.match(report.reason, /exit 1/);
  assert.equal(report.pagesScanned, 0);
});

test('scenario 4: a canary without a primary finding is NOT RUN', async () => {
  const { buildReport } = await load();
  for (const stdout of [
    JSON.stringify([finding(`${ORIGIN}/`, 'line-length')]),
    JSON.stringify([finding(CANARY, 'straggler', 'advisory', true)]),
  ]) {
    const report = buildReport({ exitCode: 2, stdout, pages: [page('/')], canaryUrl: CANARY });
    assert.equal(report.status, 'NOT_RUN');
    assert.match(report.reason, /canary/);
  }
});

test('scenario 5: no pages, or a page that does not serve 200, is NOT RUN', async () => {
  const { buildReport } = await load();
  const none = buildReport({ exitCode: 2, stdout: JSON.stringify([canaryHit]), pages: [], canaryUrl: CANARY });
  assert.equal(none.status, 'NOT_RUN');
  assert.match(none.reason, /no pages/);
  const broken = buildReport({
    exitCode: 2,
    stdout: JSON.stringify([canaryHit]),
    pages: [page('/'), page('/gone/', 404)],
    canaryUrl: CANARY,
  });
  assert.equal(broken.status, 'NOT_RUN');
  assert.match(broken.reason, /\/gone\/ \(404\)/);
});

test('scenario 6: malformed output, unknown exit codes, signals and timeouts are NOT RUN', async () => {
  const { buildReport } = await load();
  const cases = [
    { exitCode: 2, stdout: 'Error: boom' },
    { exitCode: 2, stdout: '{"findings":[]}' },
    { exitCode: 3, stdout: JSON.stringify([canaryHit]) },
    { exitCode: null, signal: 'SIGKILL', stdout: '' },
    { exitCode: null, timedOut: true, stdout: '' },
  ];
  for (const c of cases) {
    const report = buildReport({ ...c, pages: [page('/')], canaryUrl: CANARY });
    assert.equal(report.status, 'NOT_RUN', JSON.stringify(c));
    assert.equal(report.pagesScanned, 0);
  }
});

test('the summary leads with the status, exit code and pages scanned', async () => {
  const { buildReport, renderSummary } = await load();
  const ran = renderSummary(
    buildReport({
      exitCode: 2,
      stdout: JSON.stringify([canaryHit, finding(`${ORIGIN}/`, 'line-length')]),
      pages: [page('/'), page('/about/')],
      canaryUrl: CANARY,
    }),
  );
  const firstLines = ran.split('\n').slice(0, 4).join('\n');
  assert.match(firstLines, /RAN/);
  assert.match(firstLines, /exit 2/);
  assert.match(firstLines, /2 pages scanned/);
  assert.match(ran, /\| line-length \|/);
  assert.match(ran, /\| `\/about\/` \| 0 \|/);
  const notRun = renderSummary(buildReport({ exitCode: 1, stdout: '[]', pages: [page('/')], canaryUrl: CANARY }));
  assert.match(notRun.split('\n')[0], /NOT RUN/);
  assert.doesNotMatch(notRun, /\bclean\b/i);
});

test('built pages are every index.html the build emits, as served paths', async () => {
  const { listBuiltPages } = await load();
  const dir = mkdtempSync(join(tmpdir(), 'design-lint-'));
  for (const rel of ['', 'about', 'thoughts/a-post', 'assets']) mkdirSync(join(dir, rel), { recursive: true });
  for (const rel of ['index.html', 'about/index.html', 'thoughts/a-post/index.html', '404.html', 'assets/x.js']) {
    writeFileSync(join(dir, rel), '<!doctype html>');
  }
  assert.deepEqual(listBuiltPages(dir, ORIGIN), [
    { path: '/', url: `${ORIGIN}/` },
    { path: '/about/', url: `${ORIGIN}/about/` },
    { path: '/thoughts/a-post/', url: `${ORIGIN}/thoughts/a-post/` },
  ]);
});

// Report-only shape of the CI job. These hold the line until someone promotes
// the check on purpose (see specs/design-lint-spec.md, "Promotion").
const readRepo = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('the detector is an exact-pinned dev dependency locked with its integrity hash', () => {
  const PKG = JSON.parse(readRepo('package.json'));
  const LOCK = JSON.parse(readRepo('package-lock.json'));
  const version = PKG.devDependencies?.impeccable;
  assert.match(version ?? '', /^\d+\.\d+\.\d+$/, 'impeccable must be an exact version, no range');
  const locked = LOCK.packages?.['node_modules/impeccable'];
  assert.equal(locked?.version, version);
  assert.match(locked?.integrity ?? '', /^sha512-/);
});

test('the design-lint job is report-only, pinned and runs without telemetry', () => {
  const WORKFLOW = readRepo('.github/workflows/design-lint.yml');
  assert.match(WORKFLOW, /^\s+design-lint:\s*$/m, 'job id design-lint');
  assert.match(WORKFLOW, /name:\s*design-lint\b/);
  const jobBlock = WORKFLOW.slice(WORKFLOW.search(/^\s+design-lint:\s*$/m));
  assert.doesNotMatch(jobBlock.split(/\n\s+steps:/)[0], /^\s+if:/m, 'no job-level if: skip');
  for (const uses of WORKFLOW.matchAll(/uses:\s*(\S+)/g)) {
    assert.match(uses[1], /@[0-9a-f]{40}$/, `action not pinned to a commit SHA: ${uses[1]}`);
  }
  assert.doesNotMatch(WORKFLOW, /npx\s+(-y\s+)?impeccable/, 'never a floating npx install');
  assert.doesNotMatch(WORKFLOW, /@latest/);
  for (const key of ['DO_NOT_TRACK', 'IMPECCABLE_NO_TELEMETRY', 'IMPECCABLE_PRO']) {
    assert.match(WORKFLOW, new RegExp(`${key}:`), `${key} must be set`);
  }
  assert.match(WORKFLOW, /permissions:\s*\n\s+contents:\s*read/);
  assert.match(WORKFLOW, /persist-credentials:\s*false/);
  assert.doesNotMatch(WORKFLOW, /secrets\./, 'untrusted lane carries no secrets');
});

test('the scan deadline starts with the job and leaves room for the report and the upload', () => {
  const WORKFLOW = readRepo('.github/workflows/design-lint.yml');
  const jobMinutes = Number(WORKFLOW.match(/^\s+timeout-minutes:\s*(\d+)/m)?.[1]);
  const firstStep = WORKFLOW.split(/\n\s+steps:\n/)[1].match(/^\s+- name:[\s\S]*?(?=\n\s+- name:)/m)[0];
  const clock = firstStep.match(/DESIGN_LINT_DEADLINE=\$\(\(\s*\$\(date \+%s\)\s*\+\s*(\d+)\s*\*\s*60\s*\)\)/);
  assert.ok(clock, 'the first step, before checkout, sets DESIGN_LINT_DEADLINE from the clock');
  const deadlineMinutes = Number(clock[1]);
  assert.ok(jobMinutes > 0, 'the job declares timeout-minutes');
  // Report writing and the artifact upload run after the scan.
  assert.ok(deadlineMinutes <= jobMinutes - 5, `deadline ${deadlineMinutes} min must leave 5 of ${jobMinutes} min`);
  assert.match(WORKFLOW, /designLint\.mjs[^\n]*--deadline "\$DESIGN_LINT_DEADLINE"/, 'the scan step passes the deadline');
});

const gone = (pid) => {
  try {
    process.kill(pid, 0);
    return false;
  } catch {
    return true;
  }
};

test('the watchdog kills the whole detector process tree, so a hung engine cannot hold the report', { timeout: 30_000 }, async () => {
  const { runDetector } = await load();
  const dir = mkdtempSync(join(tmpdir(), 'dl-tree-'));
  const pidFile = join(dir, 'engine.pid');
  const shim = join(dir, 'shim.mjs');
  // Like the real npm shim: run the engine synchronously with inherited stdio.
  const engine = `require('fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 1000);`;
  writeFileSync(shim, `import { spawnSync } from 'node:child_process';\nspawnSync(process.execPath, ['-e', ${JSON.stringify(engine)}], { stdio: 'inherit' });\n`);
  const enginePid = () => (existsSync(pidFile) ? Number(readFileSync(pidFile, 'utf8')) : 0);
  try {
    const outcome = await Promise.race([
      runDetector(process.execPath, [shim], { ...process.env }, 1_000),
      new Promise((resolve) => setTimeout(() => resolve('hung'), 10_000)),
    ]);
    assert.notEqual(outcome, 'hung', 'runDetector must resolve soon after the watchdog fires');
    assert.equal(outcome.timedOut, true);
    for (let i = 0; i < 20 && !gone(enginePid()); i += 1) await new Promise((r) => setTimeout(r, 100));
    assert.ok(enginePid() > 0 && gone(enginePid()), 'the engine process was killed with the shim');
  } finally {
    if (enginePid() && !gone(enginePid())) process.kill(enginePid(), 'SIGKILL');
  }
});

test('a scan that reaches its deadline before the detector starts is NOT RUN', async () => {
  const { buildReport } = await load();
  const report = buildReport({ exitCode: null, deadlineReached: true, stdout: '', pages: [page('/')], canaryUrl: CANARY });
  assert.equal(report.status, 'NOT_RUN');
  assert.match(report.reason, /deadline/);
  assert.equal(report.pagesScanned, 0);
});

test('route checks and the scan share one deadline, so a stalled server still gets a NOT RUN report', { timeout: 60_000 }, async () => {
  const { main } = await load();
  const sockets = new Set();
  const server = createServer(() => {}); // accepts connections, never answers
  server.on('connection', (s) => sockets.add(s));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'dl-deadline-'));
  const build = join(dir, 'build');
  mkdirSync(build, { recursive: true });
  writeFileSync(join(build, 'index.html'), 'x');
  for (let i = 0; i < 20; i += 1) {
    mkdirSync(join(build, `p${i}`));
    writeFileSync(join(build, `p${i}`, 'index.html'), 'x');
  }
  const out = join(dir, 'out');
  const savedSummary = process.env.GITHUB_STEP_SUMMARY;
  delete process.env.GITHUB_STEP_SUMMARY;
  const started = Date.now();
  try {
    const code = await main(['--build-dir', build, '--origin', origin, '--out', out, '--detector', join(dir, 'never-started'), '--deadline', String(Math.floor(Date.now() / 1000) + 3)]);
    assert.equal(code, 1);
    assert.ok(Date.now() - started < 15_000, `took ${Date.now() - started} ms; the deadline is 3 s away`);
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    assert.equal(report.status, 'NOT_RUN');
    assert.match(report.reason, /deadline/);
    assert.match(readFileSync(join(out, 'detector.stderr.txt'), 'utf8'), /not started/);
  } finally {
    if (savedSummary !== undefined) process.env.GITHUB_STEP_SUMMARY = savedSummary;
    for (const s of sockets) s.destroy();
    server.close();
  }
});

test('a findings array with a null or non-object entry is NOT RUN, and the report is still built', async () => {
  const { buildReport, renderSummary } = await load();
  for (const stdout of [JSON.stringify([null, canaryHit]), JSON.stringify([1]), JSON.stringify([canaryHit, 'x'])]) {
    const report = buildReport({ exitCode: 2, stdout, pages: [page('/')], canaryUrl: CANARY });
    assert.equal(report.status, 'NOT_RUN', stdout);
    assert.match(report.reason, /not a JSON array of findings/);
    assert.match(renderSummary(report), /NOT RUN/);
  }
});

test('a failed or slow install, build or preview still ends in a NOT RUN report and an artifact', () => {
  const WORKFLOW = readRepo('.github/workflows/design-lint.yml');
  const step = (name) => WORKFLOW.match(new RegExp(`- name: ${name}[\\s\\S]*?(?=\\n\\s+- name:|$)`))?.[0] ?? '';
  const minutes = (s) => Number(s.match(/timeout-minutes:\s*(\d+)/)?.[1]);
  const install = step('Install dependencies');
  const build = step('Build');
  assert.ok(minutes(install) > 0 && minutes(build) > 0, 'install and build carry their own step timeouts');
  const deadline = Number(WORKFLOW.match(/DESIGN_LINT_DEADLINE=\$\(\(\s*\$\(date \+%s\)\s*\+\s*(\d+)\s*\*\s*60/)?.[1]);
  // Checkout, setup and the 60 s preview wait take about 3 minutes; leave 1 for the scan to report.
  assert.ok(minutes(install) + minutes(build) + 4 <= deadline, 'a hung install or build fails before the scan deadline');
  assert.match(step('Scan served pages'), /if:\s*\$\{\{\s*!cancelled\(\)\s*\}\}/, 'the scan step runs after an earlier step fails');
  assert.doesNotMatch(step('Serve the built site locally'), /curl\s+-[a-zA-Z]*f/, 'readiness must not require / to serve 200');
});

test('with no build output the scan still writes a NOT RUN report that says so', { timeout: 30_000 }, async () => {
  const { main } = await load();
  const dir = mkdtempSync(join(tmpdir(), 'dl-nobuild-'));
  const out = join(dir, 'out');
  const savedSummary = process.env.GITHUB_STEP_SUMMARY;
  delete process.env.GITHUB_STEP_SUMMARY;
  try {
    const code = await main(['--build-dir', join(dir, 'missing'), '--out', out, '--detector', join(dir, 'never-started')]);
    assert.equal(code, 1);
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    assert.equal(report.status, 'NOT_RUN');
    assert.match(report.reason, /no pages to scan/);
  } finally {
    if (savedSummary !== undefined) process.env.GITHUB_STEP_SUMMARY = savedSummary;
  }
});

test('scenario 8: a failed build that left pages behind is NOT RUN and the detector never starts', { timeout: 30_000 }, async () => {
  const { main } = await load();
  const dir = mkdtempSync(join(tmpdir(), 'dl-buildfail-'));
  const build = join(dir, 'build');
  mkdirSync(join(build, 'about'), { recursive: true });
  writeFileSync(join(build, 'index.html'), '<!doctype html>');
  writeFileSync(join(build, 'about', 'index.html'), '<!doctype html>');
  // A detector that leaves a marker if it is ever spawned.
  const marker = join(dir, 'detector-ran');
  const detector = join(dir, 'detector.sh');
  writeFileSync(detector, `#!/bin/sh\ntouch ${JSON.stringify(marker)}\necho '[]'\nexit 2\n`, { mode: 0o755 });
  const savedSummary = process.env.GITHUB_STEP_SUMMARY;
  delete process.env.GITHUB_STEP_SUMMARY;
  try {
    for (const value of ['false', 'FALSE', '', 'yes']) {
      const out = join(dir, `out-${value || 'empty'}`);
      const code = await main(['--build-dir', build, '--out', out, '--detector', detector, '--build-ok', value]);
      assert.equal(code, 1, `--build-ok ${JSON.stringify(value)}`);
      const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
      assert.equal(report.status, 'NOT_RUN');
      assert.equal(report.reason, 'build step failed');
      assert.equal(report.pagesScanned, 0);
      assert.equal(report.pagesRequested, 2, 'the pages left behind are listed, not scanned');
      assert.match(readFileSync(join(out, 'summary.md'), 'utf8'), /Reason: build step failed/);
      assert.match(readFileSync(join(out, 'detector.stderr.txt'), 'utf8'), /not started/);
      assert.equal(existsSync(marker), false, 'the detector must not be spawned after a failed build');
    }
    // Only the literal "true" counts as a good build; then the scan proceeds.
    const okOut = join(dir, 'out-true');
    await main(['--build-dir', build, '--origin', 'http://127.0.0.1:9', '--out', okOut, '--detector', detector, '--build-ok', 'true']);
    const okReport = JSON.parse(readFileSync(join(okOut, 'report.json'), 'utf8'));
    assert.notEqual(okReport.reason, 'build step failed');
    assert.equal(existsSync(marker), true, 'with --build-ok true the detector starts');
  } finally {
    if (savedSummary !== undefined) process.env.GITHUB_STEP_SUMMARY = savedSummary;
  }
});

test('the build-failed reason outranks every other NOT RUN reason in the report logic', async () => {
  const { buildReport } = await load();
  const report = buildReport({ exitCode: 2, buildFailed: true, stdout: JSON.stringify([canaryHit]), pages: [page('/')], canaryUrl: CANARY });
  assert.equal(report.status, 'NOT_RUN');
  assert.equal(report.reason, 'build step failed');
  assert.equal(report.pagesScanned, 0);
});

test('the scan step is told whether the Build step succeeded', () => {
  const WORKFLOW = readRepo('.github/workflows/design-lint.yml');
  const step = (name) => WORKFLOW.match(new RegExp(`- name: ${name}[\\s\\S]*?(?=\\n\\s+- name:|$)`))?.[0] ?? '';
  assert.match(step('Build'), /^\s+id:\s*build\s*$/m, 'the Build step has id: build');
  assert.match(
    step('Scan served pages'),
    /designLint\.mjs[^\n]*--build-ok "\$\{\{\s*steps\.build\.outcome == 'success'\s*\}\}"/,
    'the scan step passes the Build step outcome',
  );
});

test('after a failed build the pages left behind are never route-checked', { timeout: 30_000 }, async () => {
  const { main } = await load();
  let requests = 0;
  const server = createServer((req, res) => {
    requests += 1;
    res.writeHead(200);
    res.end('ok');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'dl-noprobe-'));
  const build = join(dir, 'build');
  mkdirSync(join(build, 'about'), { recursive: true });
  writeFileSync(join(build, 'index.html'), 'x');
  writeFileSync(join(build, 'about', 'index.html'), 'x');
  const out = join(dir, 'out');
  const savedSummary = process.env.GITHUB_STEP_SUMMARY;
  delete process.env.GITHUB_STEP_SUMMARY;
  try {
    const code = await main(['--build-dir', build, '--origin', origin, '--out', out, '--detector', join(dir, 'never-started'), '--build-ok', 'false']);
    assert.equal(code, 1);
    assert.equal(requests, 0, 'no HTTP request reaches the preview origin after a failed build');
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    assert.equal(report.reason, 'build step failed');
    assert.deepEqual(report.pages.map((p) => p.path), ['/', '/about/']);
    for (const p of report.pages) assert.match(String(p.status), /not checked/);
  } finally {
    if (savedSummary !== undefined) process.env.GITHUB_STEP_SUMMARY = savedSummary;
    server.close();
  }
});

test('a failed build still writes its report when the build output cannot be listed', { timeout: 30_000 }, async () => {
  const { main } = await load();
  const dir = mkdtempSync(join(tmpdir(), 'dl-unlistable-'));
  const notADir = join(dir, 'build');
  writeFileSync(notADir, 'a regular file where the build directory should be');
  const out = join(dir, 'out');
  const savedSummary = process.env.GITHUB_STEP_SUMMARY;
  delete process.env.GITHUB_STEP_SUMMARY;
  try {
    const code = await main(['--build-dir', notADir, '--out', out, '--detector', join(dir, 'never-started'), '--build-ok', 'false']);
    assert.equal(code, 1);
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    assert.equal(report.status, 'NOT_RUN');
    assert.equal(report.reason, 'build step failed');
    assert.match(readFileSync(join(out, 'detector.stderr.txt'), 'utf8'), /could not list build output/);
  } finally {
    if (savedSummary !== undefined) process.env.GITHUB_STEP_SUMMARY = savedSummary;
  }
});

test('a preview server that accepts connections and never answers cannot hold the readiness step', () => {
  const WORKFLOW = readRepo('.github/workflows/design-lint.yml');
  const step = (name) => WORKFLOW.match(new RegExp(`- name: ${name}[\\s\\S]*?(?=\\n\\s+- name:|$)`))?.[0] ?? '';
  const ready = step('Serve the built site locally');
  assert.equal(Number(ready.match(/timeout-minutes:\s*(\d+)/)?.[1]), 2, 'the readiness step stops at 2 minutes');
  const probes = [...ready.matchAll(/^\s*(?:if\s+)?curl\b[^\n]*/gm)].map((m) => m[0]);
  assert.ok(probes.length > 0, 'the readiness step probes with curl');
  for (const probe of probes) assert.match(probe, /--max-time 2\b/, `every readiness probe is bounded: ${probe.trim()}`);
  // A readiness timeout fails that step; the scan still runs and, told the
  // readiness outcome, writes NOT RUN without probing (see the preview tests).
  assert.match(step('Scan served pages'), /if:\s*\$\{\{\s*!cancelled\(\)\s*\}\}/);
});

test('a failed preview readiness step is NOT RUN, even if the routes answer later', { timeout: 30_000 }, async () => {
  const { main, buildReport } = await load();
  let requests = 0;
  const server = createServer((req, res) => {
    requests += 1;
    res.writeHead(200);
    res.end('late but fine');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), 'dl-preview-'));
  const build = join(dir, 'build');
  mkdirSync(build, { recursive: true });
  writeFileSync(join(build, 'index.html'), 'x');
  const marker = join(dir, 'detector-ran');
  const detector = join(dir, 'detector.sh');
  writeFileSync(detector, `#!/bin/sh\ntouch ${JSON.stringify(marker)}\necho '[]'\nexit 2\n`, { mode: 0o755 });
  const savedSummary = process.env.GITHUB_STEP_SUMMARY;
  delete process.env.GITHUB_STEP_SUMMARY;
  try {
    for (const value of ['false', '']) {
      const out = join(dir, `out-${value || 'empty'}`);
      const code = await main(['--build-dir', build, '--origin', origin, '--out', out, '--detector', detector, '--build-ok', 'true', '--preview-ok', value]);
      assert.equal(code, 1);
      const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
      assert.equal(report.status, 'NOT_RUN');
      assert.equal(report.reason, 'preview server did not start');
      assert.equal(requests, 0, 'no route is probed after readiness failed');
      assert.equal(existsSync(marker), false, 'the detector is not started after readiness failed');
    }
    // A failed build outranks a failed preview.
    const both = join(dir, 'out-both');
    await main(['--build-dir', build, '--origin', origin, '--out', both, '--detector', detector, '--build-ok', 'false', '--preview-ok', 'false']);
    assert.equal(JSON.parse(readFileSync(join(both, 'report.json'), 'utf8')).reason, 'build step failed');
  } finally {
    if (savedSummary !== undefined) process.env.GITHUB_STEP_SUMMARY = savedSummary;
    server.close();
  }
  const r = buildReport({ exitCode: 2, previewFailed: true, stdout: JSON.stringify([canaryHit]), pages: [page('/')], canaryUrl: CANARY });
  assert.equal(r.reason, 'preview server did not start');
});

test('the scan step is told whether the preview readiness step succeeded', () => {
  const WORKFLOW = readRepo('.github/workflows/design-lint.yml');
  const step = (name) => WORKFLOW.match(new RegExp(`- name: ${name}[\\s\\S]*?(?=\\n\\s+- name:|$)`))?.[0] ?? '';
  assert.match(step('Serve the built site locally'), /^\s+id:\s*preview\s*$/m, 'the readiness step has id: preview');
  assert.match(
    step('Scan served pages'),
    /designLint\.mjs[^\n]*--preview-ok "\$\{\{\s*steps\.preview\.outcome == 'success'\s*\}\}"/,
    'the scan step passes the readiness step outcome',
  );
});
