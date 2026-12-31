// Records what failclosed answers to the two examples on /proof, for tests/proofStructure.test.ts.
// Run it again, from the tag, when failclosed has a new release:
//   npx tsx scripts/recordFailclosedExamples.ts <path of a failclosed checkout>
//
// The inputs come from the data the page uses. The tool runs by its own command line, from a
// copy of the HEAD of that checkout. If HEAD is not the release of its version, the newest
// release in the checkout answers the same inputs, and the record names it. Two things are
// stand-ins: the reviewer prints the example, and `gh` answers with one open pull request
// without comments. Needs git and python3 3.11 or newer; CI does not run this.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENARIOS } from '../components/GateSimulator';

const RECORD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../tests/fixtures/failclosedExamples.json');

// One open pull request from `example` into `main`. failclosed asks for its head and for the
// commit of its base branch, and reviews only what the one adds to the other.
const ghStandIn = (base: string, head: string): string => `#!/usr/bin/env python3
import json, sys
args = sys.argv[1:]
empty = {"pageInfo": {"hasNextPage": False, "endCursor": None}, "nodes": []}
if args[:2] == ["auth", "status"]:
    pass
elif args[:2] == ["pr", "list"]:
    print(json.dumps([{"number": 1, "baseRefName": "main", "headRefOid": "${head}", "isCrossRepository": False}]))
elif args[:2] == ["repo", "view"]:
    print(json.dumps({"owner": {"login": "example"}, "name": "example"}))
elif args[:2] == ["api", "repos/{owner}/{repo}/git/ref/heads/main"]:
    print("${base}")
elif args[:2] == ["api", "graphql"]:
    sys.stdin.read()
    print(json.dumps({"data": {"repository": {"pullRequest": {
        "number": 1, "url": "https://example.invalid/1", "title": "example", "state": "OPEN",
        "comments": empty, "reviews": empty, "reviewThreads": empty}}}}))
else:
    sys.exit(f"gh stand-in: no answer for {args}")
`;

// Without its settings file failclosed starts its default reviewer, `codex`. This one stands in
// its place on the PATH, so that a run can never reach the real one.
const CODEX_STAND_IN = `#!/bin/sh
echo "codex stand-in: failclosed did not use the reviewer of its settings file" >&2
exit 1
`;

const checkout = process.argv[2];
if (!checkout) {
  console.error('usage: npx tsx scripts/recordFailclosedExamples.ts <path of a failclosed checkout>');
  process.exit(2);
}
// An older python3 has no tomllib, and then failclosed ignores its settings file without a word.
if (spawnSync('python3', ['-c', 'import tomllib']).status !== 0) {
  console.error('python3 must be 3.11 or newer (it must have tomllib): nothing was run or recorded');
  process.exit(1);
}

const work = mkdtempSync(path.join(os.tmpdir(), 'failclosed-examples-'));
const at = (...parts: string[]): string => path.join(work, ...parts);
const git = (...args: string[]): string => execFileSync('git', args, { encoding: 'utf8' }).trim();

git('clone', '-q', path.resolve(checkout), at('tool'));
const commit = git('-C', at('tool'), 'rev-parse', 'HEAD');
const version = /^version = "([^"]+)"/m.exec(readFileSync(at('tool', 'pyproject.toml'), 'utf8'))?.[1];
if (!version) throw new Error('no version in the pyproject.toml of the checkout');

// A main branch keeps the number of the last release until the next one. HEAD is the release only
// when the tag of its version points at exactly this commit. A missing tag means: not released.
const tags = git('-C', at('tool'), 'tag', '--list', '--sort=-version:refname').split('\n').filter((tag) => /^v\d+\.\d+\.\d+$/.test(tag));
const commitOf = (tag: string): string => git('-C', at('tool'), 'rev-parse', `${tag}^{commit}`);
const released = tags.includes(`v${version}`) && commitOf(`v${version}`) === commit;
const releaseTag = released ? `v${version}` : tags[0];
if (!releaseTag) throw new Error('nothing recorded, the checkout has no release tag: fetch the tags, so that the release can answer too');
if (!released) git('-c', 'advice.detachedHead=false', 'clone', '-q', '--branch', releaseTag, path.resolve(checkout), at('release'));

git('init', '-q', '-b', 'main', at('repo'));
function commitFile(text: string): string {
  writeFileSync(at('repo', 'a.txt'), text);
  git('-C', at('repo'), 'add', 'a.txt');
  git('-C', at('repo'), '-c', 'user.name=example', '-c', 'user.email=example@example.invalid', 'commit', '-q', '-m', 'example');
  return git('-C', at('repo'), 'rev-parse', 'HEAD');
}
const base = commitFile('a\n');
git('-C', at('repo'), 'checkout', '-q', '-b', 'example');
const head = commitFile('b\n');
mkdirSync(at('bin'));
writeFileSync(at('bin', 'gh'), ghStandIn(base, head), { mode: 0o755 });
writeFileSync(at('bin', 'codex'), CODEX_STAND_IN, { mode: 0o755 });
writeFileSync(at('context.json'), JSON.stringify({ repo_root: at('repo'), branch: 'example', sha: head }));
const settings = `reviewer_command = "cat ${at('review.json')}"\nworktree_dir = "${at('worktrees')}"\nbot_wait_seconds = 0\n`;

// A finished run gives a whole report with a parsed review. Its exit code does not say that:
// from 0.3.0 on a closed gate ends with 1, and so does a Python that crashed.
function answer(tool: string, input: string) {
  writeFileSync(at('review.json'), input);
  const run = spawnSync(
    'python3',
    ['-B', at(tool, 'run_review_pipeline.py'), '--context', at('context.json'), '--skip-delay', '--json'],
    { encoding: 'utf8', env: { ...process.env, PATH: `${at('bin')}${path.delimiter}${process.env.PATH}` } },
  );
  const stopped = (why: string) => new Error(`nothing recorded, ${why} (exit code ${run.status}): ${run.stderr}`);
  if (run.status === null || /^Traceback /m.test(run.stderr)) throw stopped('the tool crashed');
  let report;
  try {
    report = JSON.parse(run.stdout);
  } catch {
    throw stopped('the tool gave no report');
  }
  if (typeof report?.status !== 'string' || !report.phases?.['2_standard']) throw stopped('the report is not whole');
  const { status, parsed_review, error, stderr } = report.phases['2_standard'];
  if (!parsed_review) throw new Error(`nothing recorded, the review did not run: ${error ?? status}. ${stderr ?? ''}`);
  const { verdict, schema_valid, missing_fields, parse_warnings } = parsed_review;
  return {
    input,
    exit_code: run.status,
    report: {
      phases: { '2_standard': { status, parsed_review: { verdict, schema_valid, missing_fields, parse_warnings } } },
      status: report.status,
    },
  };
}

const { clean, drift } = SCENARIOS.find((s) => s.id === 'failclosed')!.modes;
function answers(tool: string) {
  writeFileSync(at(tool, 'failclosed.toml'), settings);
  // Control: a review in words the tool does not know must be refused. If it passes, the run
  // did not go through the gate and must not become a record.
  const control = answer(tool, '{"verdict": "MERGE_READY", "blocking_findings": 0}');
  if (control.report.status === 'MERGE_READY') throw new Error('the control passed: nothing recorded');
  return { control, examples: { clean: answer(tool, clean.inputLines.join('\n')), drift: answer(tool, drift.inputLines.join('\n')) } };
}

const run = answers('tool');
const releaseRun = released ? run : answers('release');
const release = {
  version: releaseTag.slice(1),
  commit: commitOf(releaseTag),
  status: { clean: releaseRun.examples.clean.report.status, drift: releaseRun.examples.drift.report.status },
};
writeFileSync(RECORD, `${JSON.stringify({ tool: 'failclosed', version, commit, released, release, examples: run.examples }, null, 2)}\n`);
const said = (e: typeof run.control) => `${e.report.status} with exit code ${e.exit_code}`;
const line = (r: typeof run) => `control ${said(r.control)}, clean ${said(r.examples.clean)}, drift ${said(r.examples.drift)}`;
console.log(`failclosed ${version} at ${commit}, ${released ? 'the release' : 'not the release'}: ${line(run)}`);
if (!released) console.log(`release ${release.version} at ${release.commit}: ${line(releaseRun)}`);
console.log(`2 examples recorded; working files stay in ${work}`);
