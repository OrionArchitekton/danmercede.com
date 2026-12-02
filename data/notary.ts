import type { WorkShowcase } from '../types';

export const showcase: WorkShowcase = {
  "slug": "notary",
  "routePath": "/works/notary/",
  "title": "Notary",
  "category": "Agent Project",
  "classification": "hackathon-prototype",
  "classificationLabel": "Hackathon prototype (non-client)",
  "tagline": "The context lie detector for your DataHub catalog.",
  "description": "The context lie detector for data catalogs: an agent that cross-examines a catalog's claims (units, freshness, completeness, enums, deprecation) against the warehouse with deterministic SQL, adjudicates each as CONFIRMED, CONTRADICTED, or UNVERIFIABLE with evidence, and writes what it learned back to DataHub as a trust ledger, evidence dossier, and provenance-labeled correction. The evaluation table is published verbatim, misses included: 9 of 12 planted lies caught and 0 of the 6 adjudicated controls misclassified, because for a trust product a wrong CONTRADICTED is worse than a declared miss. Built for the DataHub Agent Hackathon (Category 1: Agents That Do Real Work).",
  "metaDescription": "Point Notary at a DataHub asset and it verifies the catalog against the warehouse: extracts checkable claims behind strict entailment gates, probes with bounded read-only SQL, adjudicates each claim with evidence, and writes back a reversible trust ledger. Apache-2.0.",
  "canonical": "https://www.danmercede.com/works/notary/",
  "repoUrl": "https://github.com/OrionArchitekton/notary",
  "license": "Apache-2.0",
  "date": "2026-07-19",
  "stack": "Python / DataHub / Deterministic SQL / Apache-2.0",
  "provenanceNote": "Solo hackathon prototype built by Dan Mercede to test a specific reliability or governance mechanism. Not a commissioned client engagement.",
  "interactiveDemo": {
    "label": "Launch Frozen Replay Demo",
    "url": "https://notary-replay.vercel.app"
  },
  "hasRecordedDemo": false,
  "credibility": "Open source (Apache-2.0) · Python · all 7 spec scenarios test-demonstrated, CI green · DataHub Agent Hackathon 2026.",
  "problem": {
    "heading": "The problem",
    "body": "Data catalogs accumulate claims about units, freshness, completeness, enums, and deprecation, and nothing checks whether they are still true. A column labeled USD that actually stores integer cents makes an agent quote revenue 100x off, with the catalog’s authority behind it. As agents inherit catalogs as ground truth, a stale claim becomes an amplifier: the downstream answer carries the lie with the catalog’s confidence."
  },
  "whatItDoes": {
    "heading": "What Notary does",
    "body": "Point Notary at a DataHub asset and it runs a verification loop. It reads the asset’s live descriptions from DataHub, extracts typed, checkable claims behind strict entailment gates (an unstated claim never reaches a probe; a failed extraction is disclosed, never guessed), then probes the warehouse with bounded, read-only, capped SQL. It adjudicates each claim CONFIRMED, CONTRADICTED, or UNVERIFIABLE with evidence, and writes back through the DataHub MCP Server a trust ledger, an evidence dossier, a provenance-labeled corrected description, and an incident on dangerously-wrong high-usage assets. Every write is reversible."
  },
  "cta": {
    "primaryLabel": "View on GitHub",
    "primaryUrl": "https://github.com/OrionArchitekton/notary",
    "secondaryLabel": "Watch the demo",
    "secondaryUrl": "https://youtu.be/eMN0t10ZndM"
  },
  "quickstart": {
    "heading": "Quickstart",
    "intro": "No API key needed: extraction replays captured completions by default. Python with uv.",
    "blocks": [
      {
        "title": "Clone and install",
        "command": "git clone https://github.com/OrionArchitekton/notary\ncd notary\nuv venv && uv pip install -e '.[dev]'"
      },
      {
        "title": "See the honest eval table (no DataHub needed)",
        "note": "Regenerates the published evaluation verbatim, misses included.",
        "command": ".venv/bin/python -m notary.eval"
      },
      {
        "title": "Zero-setup hosted replay",
        "note": "Frozen and reproducible; nothing is generated on load.",
        "command": "open https://notary-replay.vercel.app"
      },
      {
        "title": "Full local run against DataHub",
        "command": "pip install acryl-datahub && datahub docker quickstart\nNOTARY_RUN_DATE=2026-07-18 .venv/bin/python -m notary.run --asset '<urn>' --demo"
      }
    ]
  },
  "commands": [
    {
      "name": "notary.eval",
      "description": "Regenerates the honest evaluation table with no DataHub required: 9 of 12 planted lies caught, 0 of 6 adjudicated controls misclassified, published verbatim with misses included."
    },
    {
      "name": "notary.run",
      "description": "The full verification loop against a DataHub asset: read the live descriptions, extract checkable claims, probe the warehouse read-only, adjudicate with evidence, and write back the trust ledger."
    },
    {
      "name": "notary.rollback",
      "description": "Reverses every write Notary made to DataHub: trust ledger, evidence dossier, corrected description, and any incident, so a verification run is never a one-way door."
    },
    {
      "name": "hosted replay",
      "description": "A frozen, reproducible bundle at notary-replay.vercel.app: the whole verification story renders with nothing generated on load and no credentials."
    },
    {
      "name": "test suite",
      "description": "All 7 spec scenarios are demonstrated by the tests; 10 are live DataHub integration round-trips (skipped without a local quickstart), the rest deterministic replay and eval."
    }
  ],
  "commandsHeading": "Commands & interfaces",
  "demo": {
    "heading": "How it works",
    "intro": "One asset becomes a set of checkable claims, bounded probes, and evidence-backed verdicts. The model proposes claims; a deterministic gate and read-only probes dispose.",
    "lines": [
      {
        "kind": "comment",
        "text": "# 1. Point Notary at a DataHub asset; it reads the live descriptions"
      },
      {
        "kind": "command",
        "text": "python -m notary.run --asset '<urn>' --demo"
      },
      {
        "kind": "output",
        "text": "Read the asset’s claims from DataHub (GraphQL)",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 2. Extract typed, checkable claims behind strict entailment gates"
      },
      {
        "kind": "output",
        "text": "Extracted claims across 5 types; an unstated claim never reaches a probe",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 3. Probe the warehouse with bounded, read-only, capped SQL"
      },
      {
        "kind": "output",
        "text": "Probe: the measured unit scale disagrees with the \"USD\" label",
        "tone": "muted"
      },
      {
        "kind": "output",
        "text": "Verdict: CONTRADICTED  (probe SQL + measured value attached)",
        "tone": "fail"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 4. Honest, test-guarded evaluation, published with the misses included"
      },
      {
        "kind": "output",
        "text": "9 of 12 planted lies caught, 3 missed",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": "0 of 6 adjudicated controls misclassified (0 false positives)",
        "tone": "ok"
      },
      {
        "kind": "output",
        "text": ""
      },
      {
        "kind": "comment",
        "text": "# 5. Write back a trust ledger; every write reverses"
      },
      {
        "kind": "output",
        "text": "Wrote trust ledger + evidence dossier via the DataHub MCP Server"
      },
      {
        "kind": "output",
        "text": "Reversible: python -m notary.rollback",
        "tone": "muted"
      }
    ]
  },
  "differentiators": {
    "heading": "Why it is different",
    "points": [
      {
        "title": "The model proposes, the gate disposes",
        "body": "Claims are extracted behind strict entailment gates: an unstated claim never becomes a probe, and a failed extraction is disclosed rather than guessed. The language model only proposes what is checkable; deterministic gates and read-only probes decide what is true."
      },
      {
        "title": "Bounded, read-only probes with evidence",
        "body": "Every verdict is grounded in a bounded, read-only, capped SQL probe against the warehouse. Each claim is adjudicated CONFIRMED, CONTRADICTED, or UNVERIFIABLE and carries an evidence dossier: the probe SQL, the measured value, and the claim diff."
      },
      {
        "title": "Honest evaluation, misses included",
        "body": "The evaluation is published verbatim: 9 of 12 planted lies caught and 0 of 6 adjudicated controls misclassified. A wrong CONTRADICTED is treated as worse than a declared miss, so contradictions are issued only under corroboration and the failures are printed alongside the wins."
      },
      {
        "title": "Every write reverses",
        "body": "Notary writes back a trust ledger, an evidence dossier, a provenance-labeled corrected description, and an incident on dangerously-wrong high-usage assets, all through the DataHub MCP Server. Because every write is reversible with notary.rollback, running it against a live catalog is never a one-way door."
      }
    ]
  },
  "links": [
    {
      "label": "GitHub repository",
      "url": "https://github.com/OrionArchitekton/notary",
      "primary": true
    },
    {
      "label": "Demo video",
      "url": "https://youtu.be/eMN0t10ZndM",
      "primary": true
    },
    {
      "label": "Try it live",
      "url": "https://notary-replay.vercel.app",
      "primary": true
    },
    {
      "label": "All builds on /works",
      "url": "/works"
    }
  ],
  "footerNote": "Apache-2.0 licensed. Built by Dan Mercede for the DataHub Agent Hackathon 2026 (Category 1: Agents That Do Real Work).",
  "trackBBridge": {
    "heading": "Need production AI reliability controls for your team?",
    "body": "If you are turning agent prototypes into governed, team-owned production workflows, Orion Intelligence Agency scopes fixed-fee AI reliability architecture and review engagements.",
    "ctaLabel": "Explore OIA AI Reliability",
    "ctaHref": "https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=works_fold&utm_content=notary",
    "fallbackHref": "/connect?topic=implementation&work=notary"
  }
};

export default showcase;
