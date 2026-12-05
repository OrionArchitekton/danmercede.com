---
title: "NODES 2026: Don't Flatten the Tree"
slug: nodes-2026-dont-flatten-the-tree
date: 2026-11-12
category: Conference talk
evidence_class: Internal AI operational outcome
description: "My NODES 2026 talk on ingesting branched AI conversations into a Neo4j knowledge graph without flattening them, plus a runnable companion guide."
lead: "I spoke at Neo4j NODES 2026 on keeping branched AI conversations intact in a knowledge graph, and published a runnable companion guide."
youtube: UNQyEG5QIO0
source_repo: /guides/preserving-conversation-branches-neo4j
source_repo_label: "Inspect companion guide and validator"
reviewed: 2026-12-05
reviewed_sha256: a2851debe31a70510f5e7d892422f2a3d3c15348961957b294bc0da81f8fe9cc
---

## Problem

Teams that feed chat history into a knowledge graph usually flatten each conversation into one transcript. That drops the branches where decisions were made, links answers from sibling branches as if they were one conversation, and lets agents retrieve contradictory advice as if it were consensus.

## What I built

- An ingest pipeline from ChatGPT conversation exports into a Neo4j 5 graph enriched by Cognee, used as a knowledge layer for my own AI coding agents (an internal personal-production workflow, not an external client engagement).
- It walked the full message tree, serialized each branch on its own, and derived branch identity from the branch's path, so replacing one leaf changed only that path.
- Re-running an export was a no-op, the same branch arriving from two sources counted once, and Cypher queries returned branch-aware provenance.
- A live storage-identity migration kept every node and relationship identity; I later reproduced it in isolation and checked it against canonical hashes.
- Before the talk I re-tested every claim in the abstract against the running system.

## Verified outcome

- Listed on the official NODES 2026 speaker page: Data Intelligence track, November 12, 2026, 19:30 to 20:00 UTC.
- Delivered live on November 12, 2026, with the [official Neo4j talk recording on YouTube](https://www.youtube.com/watch?v=UNQyEG5QIO0).
- Companion guide published November 17, 2026: a five-message synthetic tree and a dependency-free Node program that rejects duplicate IDs, unknown parents, cycles and multiple roots, then generates Cypher with uniqueness constraints and MERGE.
- The guide states its limits: the Cypher was checked against Neo4j's documentation, not run against a database, and the example proves a data-model property, not retrieval quality.

## What it shows

If you plan to feed chat logs or agent transcripts into retrieval, I settle identity, re-run safety and provenance before the data goes in, so the graph cannot invent agreement that never happened. Retrieved context stays advisory; your current code and instructions still govern the work.

## Sources

- [NODES 2026 speaker page](https://neo4j.com/nodes/speakers/dan-mercede/)
- [Official talk recording (Neo4j on YouTube)](https://www.youtube.com/watch?v=UNQyEG5QIO0)
- [Companion guide](/guides/preserving-conversation-branches-neo4j)
