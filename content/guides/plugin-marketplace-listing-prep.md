---
title: "What should a plugin disclose before a marketplace listing?"
slug: plugin-marketplace-listing-prep
date: 2026-12-11
automated: true
source: https://github.com/OrionArchitekton/agent-demo-video/pull/38
category: Developer Tools
description: "How to prepare an agent plugin for a marketplace listing: display name, icon, plain-language examples, and a network table users can check."
lead: "A reviewer decides on a plugin from what they can see before installing it. A display name, four real example requests and a trigger-by-trigger network table answer most of their questions before they ask."
---

## What does a plugin need before a marketplace listing?

On 2026-11-27, version 0.3.0 of agent-demo-video got four changes ahead of a Grok Bot Marketplace submission: a display name in the plugin manifest, an icon, a plain-language Examples section and a Data and network section. None of them touch runtime code. They change what a reviewer and a user can see before they install anything.

I think this is the right order of work. The plugin already did its job: it makes narrated, captioned demo videos of web apps from a script, headless, and ships a demo-video skill plus a read-only render-reviewer agent. What it lacked was the listing surface. A marketplace reviewer can't run your tool on their own app in the time they have, so they read. And if the reading leaves questions about the network, they either reject or ask, and both cost you a cycle.

So the prep splits into identity (name and icon), intent (what you can ask it to do) and trust (what leaves the machine). The rest of this guide walks through each one with the real lines from that change.

## Why add a displayName when the plugin already has a name?

In the 0.3.0 manifest, the name field is agent-demo-video, an identifier built for npm and the command line. The displayName added on 2026-11-27 reads "Agent Demo Video". You keep the stable slug for installs and scripts, and a listing gets a title a person can read at a glance.

The diff is one line:

```json
  "name": "agent-demo-video",
  "displayName": "Agent Demo Video",
  "version": "0.3.0",
```

Don't rename the package to get a nicer title. The name is what people pin, what the skill invokes and what the npm registry resolves, so changing it breaks every existing install. A separate display field costs nothing and leaves all of that alone.

The icon went in the same change, as a new binary file next to the manifest. There isn't much to say about it except that a listing without one looks unfinished, and you only need to add it once.

## What makes a good Examples section for an agent plugin?

The 2026-11-27 README adds four example requests, written the way a user types them to Claude Code with the plugin installed. Each names a concrete task: a 60-second narrated demo, a silent draft pass with a review step, a 9:16 Shorts render, and recording a settings page behind a login.

Three of them, verbatim:

```text
2. "Do a silent draft pass of my demo.config.json and have the render-reviewer check the contact sheet before we pay for narration." (In a source checkout of this repo you can point it at the bundled `demos/smoke/demo.config.json`; the npm package does not ship `demos/`.)
3. "Render a 9:16 Shorts version of this demo with a hook on the first frame."
4. "My app is behind a login. Set up a saved browser profile and record the settings page."
```

These work because they're requests, not feature bullets. "Supports authenticated pages" tells a reviewer a fact. "My app is behind a login. Set up a saved browser profile and record the settings page." tells them what to type, and it maps one to one onto a capability they can test.

Each example also teaches a workflow. The second one encodes the cheap-first loop: render silent, let the reviewer agent check the contact sheet, and only then pay for narration. So a user who copies it learns the intended order without reading the rest of the docs.

And the parenthetical in example 2 matters more than it looks. The bundled smoke config only exists in a source checkout, because the npm package does not ship the demos directory. If you leave that out, the first person who installs from npm and tries your example hits a missing file, and that's the first impression.

## What belongs in a network disclosure table?

The Data and network section in 0.3.0 lists every outbound call by trigger, endpoint and payload, in eight rows. It opens by saying the tool runs on your machine with no telemetry, then makes that checkable: narration goes to ElevenLabs, package downloads go to npm, and the browser download goes to Playwright's hosts.

The two setup commands each get their own row, because each one makes a network call you should be able to predict:

```bash
npx agent-demo-video@0.3.0
playwright install chromium
```

My position: a network table that names triggers beats any privacy paragraph. "We respect your privacy" can't be checked. "When narration runs with ElevenLabs, unless `FAKE_TTS=1`, each shot's narration text and voice settings go to the text-to-speech endpoint" can be checked by anyone with a proxy.

Three choices in that table are worth copying.

**Scope every row to its trigger.** Five of the eight rows say "only": the `--render-host` row, the `voice.provider: "command"` or `voice.aligner` row, the `brand.motion: true` row, and the intro renderer and `lookCheck` row. So a user who never sets those options can strike those rows from their threat model.

**Say what you can't control.** The recording row admits that your app's pages can load scripts, fonts, APIs, analytics and other origins, and that which ones depends on the app. The tool drives a browser, and a browser loads what the page asks for. So saying that plainly is more honest than implying the tool only talks to localhost.

**Name downstream downloads.** The bundled `tools/align_whisper.py` pulls its Whisper model from Hugging Face on first use, and HyperFrames motion cards may download a headless Chrome build on the first render. Those are easy to forget, because your code didn't make the request. But the user's firewall sees them all the same.

## How do you disclose credentials a child process might see?

In 0.3.0 the tool reads one credential, the ElevenLabs API key, and sends it only to ElevenLabs. The 2026-11-27 disclosure goes further: configured voice commands, aligners and HyperFrames inherit the process environment and can read the key, while intro renderers and look checkers get only five variables.

That second sentence is the one most tools skip. "We only send your key to the vendor" is true of the tool's own code and says nothing about the programs it spawns. If you let users plug in their own commands, those commands run as their own programs with whatever environment you hand them, and what they do with the key is up to them.

So the README says exactly that, and then lists the restricted set for the narrower hooks: `PATH`, `LANG`, `LC_ALL`, `TMPDIR` and `SYSTEMROOT`. You can read the gap between the two groups as a to-do list. If a hook doesn't need the environment, give it the short list, and then the disclosure gets shorter too.

The missing-key case is disclosed as well. Without the key, the run stops before any request, rather than falling back to something the user didn't choose. And when HyperFrames runs, its telemetry, update check and self-install are turned off, so the "no telemetry" claim holds for the optional dependency and not just the core.

## What should stay local, and how do you say so?

The 0.3.0 README closes the section with what never leaves the machine: saved login profiles, renders, captions, contact sheets and reports. Profiles for `target: live` live outside the repo under a cache directory, and the profile directory is never uploaded. Output only leaves during a `--render-host` render, to the host you name.

Two details make this section credible. First, it keeps the saved-profile claim honest: the cookies in that profile still get sent to the sites they belong to when the recording visits them, as with any browser. So "never uploaded" means the directory, not the cookies' normal use.

Second, the remote render path is spelled out as your own `ssh` and `rsync` to a host you chose, carrying the staged render directory. That isn't a service the tool operates. And because it's opt-in by flag, a user can confirm it's off by reading their own command line.

## How do you run this prep on your own plugin?

The 2026-11-27 change touched three files and no runtime code: the manifest, a new icon and the README. You can do the same pass on any agent plugin in an afternoon, and most of the time goes into tracing network calls, not writing prose.

1. Add a display name to the manifest. Leave the package name alone.
2. Add an icon.
3. Write three or four example requests in the user's own words, each mapping to one capability. Flag any example that depends on files the published package doesn't ship.
4. Trace every outbound call. Grep for HTTP clients, then list what your setup commands download and what any spawned program downloads on first use.
5. Build the table as trigger, endpoint, payload. Mark opt-in rows with "only".
6. State which credential you read, where you send it, and which child processes inherit it. If a hook can run with a short allow-list of variables, give it one.
7. End with what stays local, and the single path by which it can leave.

If step 4 turns up a call you didn't know about, that's the reason to do this before a reviewer does.
