---
title: "GitHub Now Blocks pull_request_target in Public Repos: How I Fixed a Required Check That Stopped Starting"
slug: pull-request-target-blocked-public-repos
date: 2026-12-03
reviewed: 2026-12-03
category: Agent Engineering
description: "Since December 2, 2026, GitHub Actions blocks pull_request_target by default in public repositories. A blocked run shows startup_failure with zero jobs. This guide covers how to confirm the cause, the one-file Actions policy that fixed my site, why that workflow is safe to allow, and how to prove the fix."
lead: "My site's trusted verification check went from green on December 2 to startup_failure on every run on December 3, with zero jobs and no useful error. The cause was GitHub's new default block on pull_request_target in public repos, and the fix was a policy scoped to one workflow file."
---

On December 3, 2026, every pull request on my site's repository stopped at the same check. The workflow `Substrate Verify (trusted)` reported `startup_failure`, created zero jobs, and left no log. It had passed at 20:51 UTC on December 2, and the workflow file had not changed since June.

The cause was a platform change, not my code. GitHub [announced](https://github.blog/changelog/2026-11-02-pull_request_target-blocked-by-default-december-2/) that from December 2, 2026, Actions blocks `pull_request_target` by default in all public repositories. My site's repo is public, and that check runs on `pull_request_target`.

This guide walks through the symptom, how to confirm it, the scoped fix I applied, why that one workflow is safe to allow, and how I proved it worked.

**Who this is for:** anyone running a `pull_request_target` workflow in a public GitHub repo, and most of all if that workflow is a required check.

---

## What does a blocked pull_request_target run look like?

On December 3, 2026, my repo logged five `Substrate Verify (trusted)` runs between 19:11 and 21:17 UTC, and all five ended in `startup_failure`. Each run had zero jobs and no log. The only text was GitHub's generic line: "This run likely failed because of a workflow file issue."

That message points you at your YAML, which is the wrong place to look. The workflow file was unchanged and valid. A run that never creates a job never reaches the step that would explain itself, so there is nothing to read in the logs.

You can see the shape from the CLI:

```bash
gh run list --workflow substrate-verify.yml --limit 8 \
  --json createdAt,event,conclusion
gh api repos/OWNER/REPO/actions/runs/RUN_ID/jobs -q .total_count   # 0
```

The pattern to look for: event `pull_request_target`, conclusion `startup_failure`, job count `0`, starting on or after December 2.

## Why did GitHub start blocking it on December 2, 2026?

From December 2, 2026, GitHub Actions blocks `pull_request_target` events by default in all public repositories; private and internal repositories are not affected. GitHub's stated reason: the event runs in the context of the base repository and can access its secrets, so a workflow that executes untrusted fork code can leak them.

The [changelog](https://github.blog/changelog/2026-11-02-pull_request_target-blocked-by-default-december-2/) also scheduled two brownout windows before the cutover, on November 9 and 16, 2026, from 16:00 to 18:00 UTC. Outside those windows the rule ran in evaluate mode, so workflows still ran, with warnings.

The [workflow execution docs](https://docs.github.com/en/actions/how-tos/administer/control-workflow-execution) describe this as "a default policy that will block the `pull_request_target` event in public repositories." So the block is a policy, and policies can be layered with your own.

I think the default is right. The trigger hands base-repo secrets to a workflow that a fork's PR can influence, so blocking it by default in public repos moves the risk decision to the owner, which is where it belongs.

## How do you confirm the default block is the cause?

Three checks settled it for my repo on December 3, 2026: the repo was public, the failing workflow's only trigger was `pull_request_target`, and its last success (20:51 UTC, December 2) came before an unbroken run of `startup_failure`. If all three hold, the default policy is the likely cause.

```bash
gh api repos/OWNER/REPO -q .visibility          # public
grep -A3 '^on:' .github/workflows/your-workflow.yml   # pull_request_target
```

The private-repo exemption is the quickest discriminator. If the same workflow fails the same way in a private repo, look elsewhere first.

## How do you allow one workflow without reopening the rest?

On December 3, 2026 (20:51 PT), I added one repository Actions policy that allows `pull_request_target` only for `.github/workflows/substrate-verify.yml`. GitHub's changelog points to exactly this: allow the trigger in an Actions event policy, and use workflow file targeting to allow specific workflows.

The [REST endpoint](https://docs.github.com/en/rest/actions/policies) is `POST /repos/{owner}/{repo}/actions/policies`. It takes a `name`, an `enforcement` mode (`disabled`, `active`, or `evaluate`), an optional `conditions.workflow_path` with `include` and `exclude` lists, and `rules`. The rule type is `restrict_action_events`, whose `allowed_events` names the events that can trigger the matching workflows.

This is the body my policy holds, taken from the policy GitHub returned, with the server-assigned ids and links removed:

```json
{
  "name": "Allow pull_request_target for substrate-verify (trusted lane)",
  "enforcement": "active",
  "conditions": {
    "workflow_path": {
      "include": [".github/workflows/substrate-verify.yml"],
      "exclude": []
    }
  },
  "rules": [
    {
      "type": "restrict_action_events",
      "parameters": { "allowed_events": ["pull_request_target"] }
    }
  ]
}
```

Send it with the API version header the docs specify:

```bash
gh api -X POST repos/OWNER/REPO/actions/policies \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2026-03-10" \
  --input policy.json
```

GitHub stored it with `"target": "actions"`, `"source_type": "Repository"` and `"enforcement": "active"`. The scope is the point. One file gets the trigger back. Every other workflow in the repo stays under GitHub's default, so a future workflow that adopts `pull_request_target` has to earn its own policy.

## Why is this workflow safe to allow?

My verification workflow has been hardened against untrusted PR code since June 9, 2026, and its header says so in one line: it "must NEVER execute PR-controlled code." Allowing `pull_request_target` is only defensible because the workflow treats the PR as data and runs nothing from it.

The workflow file on `main` does four things that matter:

- **It runs base code only.** `pull_request_target` takes the workflow definition from the base branch, so a PR cannot rewrite it. The checkout is pinned to `github.event.pull_request.base.sha`, so only already-merged code executes.
- **It reads PR files as data.** It fetches `refs/pull/N/head` and pulls one generated file out with `git show`. No PR script, test, config, or dependency manifest is evaluated.
- **It installs dependencies from the base lockfile first.** `npm ci` runs before the private content repo is checked out, so install scripts never share a workspace with that content or its credential.
- **It confines the token.** The read token for the private repo lives on one checkout step with `persist-credentials: false`, and the job's own token is `contents: read`.

If your `pull_request_target` workflow checks out the PR head and runs `npm install` or tests, do not allow it. Keep that work off `pull_request_target`.

## How do you prove the fix works?

On December 4, 2026 at 04:53 UTC, a throwaway probe PR, number 275, triggered `Substrate Verify (trusted)` and it finished `success` with one job. That was the first green run since December 2. I closed the PR unmerged a minute later and deleted the branch.

A policy that returns `"enforcement": "active"` tells you GitHub stored it. It does not tell you the workflow starts. Open a disposable PR against the protected branch, watch for the run to reach a job and a `success` conclusion, then close it without merging. If you skip this, the first real PR becomes your test.

## What happens to merges while a required check cannot start?

From 19:11 UTC on December 3, 2026, my site's `main` stopped accepting merges, because `substrate-verify` is a required check and a run with zero jobs never reports success. My merge gate counts any conclusion other than `success`, `neutral`, or `skipped` as a failure, so `startup_failure` reads as red.

That gate is `required-checks-fail-closed`. It waits on `build`, `gitleaks`, and `extractability`, and adds `substrate-verify` once that workflow exists on the base branch. It resolves `substrate-verify` from the workflow-runs API pinned to the workflow file and the `pull_request_target` event, so a PR cannot forge the result with a same-named job.

Fail-closed is the right default, and it stalled merges for nearly ten hours. To merge one PR on December 3, I lifted the check from `main`'s required list long enough to land it, then put it back. The policy and the probe PR came that evening.

Two lessons for your own repo:

1. **A required check that cannot start blocks merges exactly like one that fails.** Platform changes can turn a green gate red without a commit.
2. **Read `startup_failure` with zero jobs as "the platform refused," not "the YAML is broken."** Check visibility, trigger, and the date of the last success before you touch the workflow.

---

**Sources:** GitHub changelog, [pull_request_target blocked by default from December 2](https://github.blog/changelog/2026-11-02-pull_request_target-blocked-by-default-december-2/); GitHub Docs, [Controlling workflow execution](https://docs.github.com/en/actions/how-tos/administer/control-workflow-execution); GitHub REST API, [Actions policies](https://docs.github.com/en/rest/actions/policies).
