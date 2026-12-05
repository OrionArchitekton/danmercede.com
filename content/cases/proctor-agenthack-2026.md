---
title: "Proctor: regression-testing AI agents that never answer the same way twice"
slug: proctor-agenthack-2026
date: 2026-07-23
category: Hackathon finalist
evidence_class: Demonstration / benchmark
description: "Proctor, a behavioral regression tester for AI agents, was selected as one of 31 finalists from 203 judged solutions at UiPath AgentHack 2026 (Track 3)."
lead: "Proctor, my regression tester for AI agents whose output is never the same twice, was selected as one of 31 finalists from 203 judged solutions (11 in Track 3: UiPath Test Cloud) at UiPath AgentHack 2026."
youtube: GaTzq_fDmqU
source_repo: https://github.com/OrionArchitekton/proctor
source_repo_label: "Inspect Proctor on GitHub"
reviewed: 2026-12-05
reviewed_sha256: 1b1a5cab18e35f8a9086fc8bbb0846a5ad308473923911f4be92979167d97813
---

## Problem

Change an agent's prompt or model and its output is never byte-identical, so snapshot tests break on every run. The worse failure is quiet: an answer can look plausible and carry every required field while the business value is wrong. An invoice extractor that reports a total of 100 when the line items add to 150 passes any schema check.

## What I built

- Proctor learns a behavioral contract for each agent from sample runs: required fields plus invariants such as line items summing to the total, one currency, a nonempty vendor and parseable dates.
- After a prompt or model change it reruns the same inputs and classifies each failure as a real regression, a legitimate evolution or flaky.
- Regressions and evolutions pause a durable workflow until a person decides. Only an approved evolution with a proposed patch creates a new contract version; approving a regression never turns the failed report into a pass.
- For the hackathon it ran on UiPath's public REST API: test reports went to an Orchestrator queue and approval tasks opened in Action Center. The Test Cloud Test Set path is wired, but the hackathon license blocked test-case authoring, so the queue was the live results channel, and the README says so.

## Verified outcome

- Selected finalist, UiPath AgentHack 2026, Track 3 (UiPath Test Cloud): per [UiPath's official finalist announcement](https://forum.uipath.com/t/this-years-uipath-agenthack-finalist-teams-are-here/5762660), more than 1,400 projects started, more than 500 were submitted, 203 solutions reached judging, and 31 finalists were selected (11 in Track 3: UiPath Test Cloud). This was a selected hackathon prototype only: there was no live finale presentation and no prize.
- Reproduced at a pinned commit on five invoice fixtures: the good path passed 45 of 45 assertions; the degraded path passed 40 of 45, every failure on the invoice-total invariant, verdict real-regression.
- 77 unit tests and one suspend-and-resume integration cycle passed.
- Public MIT repo, a demo video of about three minutes, a step-by-step guide and a technical post on the UiPath forum.

## What it shows

Before you swap a model or edit a prompt in an agent that touches money or customers, you can know what broke and who approves the change. I test the business rules your process depends on, not whether the output looks right.

## Sources

- [UiPath finalist announcement](https://forum.uipath.com/t/this-years-uipath-agenthack-finalist-teams-are-here/5762660)
- [Repository](https://github.com/OrionArchitekton/proctor)
- [Project page](/works/proctor/)
- [Step-by-step guide](/guides/regression-test-ai-agent-prompt-model-change)
- [Technical post on the UiPath forum](https://forum.uipath.com/t/behavioral-contracts-regression-testing-an-agent-whose-output-is-never-the-same-twice/5763587)
