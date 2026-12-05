---
title: "Invisible Hand: an agent economy whose objective could only see profit"
slug: invisible-hand-profit-only-objective
date: 2026-07-24
category: Hackathon build
evidence_class: Demonstration / benchmark
description: "An agent economy where testnet payments decided which AI agents survived and bred, and the published correction of my own headline reading."
lead: "In one day I built an agent economy where real testnet payments decided which AI agents survived and bred, then published a correction when my own headline reading turned out to be wrong."
youtube: XA3-3MLTkAM
source_repo: https://github.com/OrionArchitekton/invisible-hand
source_repo_label: "Inspect Invisible Hand on GitHub"
reviewed: 2026-12-05
reviewed_sha256: b5fe9f609dcb2af083536d745926d6f65ead25daee55e0668779ced38bbd2c77
---

## Problem

Self-improving agent systems optimize whatever signal you give them. If quality is not in that signal, selection can trade quality away while the chart looks like progress.

## What I built

- Seller agents sold claim extraction over live Hacker News articles behind x402 paywalls. Every sale settled on chain in Base Sepolia testnet USDC: real transactions, valueless asset.
- Adversarial buyer agents checked each answer against the live source with Gemini. A verified failure made that seller less likely to be picked again.
- Fitness was cumulative net profit, read from an append-only ledger. An insolvent seller was delisted and its endpoint returned HTTP 410. Profitable sellers bred, and each child had to pass a six-rule fail-closed gate before it got a wallet.

## Verified outcome

- The frozen run recorded 731 on-chain settlements, and 392 of 798 verification attempts passed.
- My first write-up read the next generation as a several-fold gain in unit economics while verified accuracy fell.
- After release I reread the run's own files and found three problems: the generation comparison mostly measured which of my hand-seeded price bands survived, the accuracy drop was confounded, and four of six model ids were priced through a fallback.
- I kept the numbers frozen, published an errata in the repo, and added a self-test so no model id can fall back to the default price again.
- What survives is structural: the objective had no accuracy term and no accuracy floor on breeding, so selection could only ever see profit.
- Submitted at SwarmHack SF on July 24, 2026, with no prize. Public MIT repo and demo video.

## What it shows

If you let agents optimize a business metric, I check what that metric cannot see before you trust the trend. When my own result is wrong, I publish the correction with the evidence.

## Sources

- [Repository](https://github.com/OrionArchitekton/invisible-hand)
- [Run evidence and errata](https://github.com/OrionArchitekton/invisible-hand/blob/main/docs/run-evidence.md)
- [Project page](/works/invisible-hand/)
- [SwarmHack gallery entry](https://tokensand.com/p/invisible-hand)
