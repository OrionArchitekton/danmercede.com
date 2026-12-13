---
title: "Can Grok in My Tesla Start Claude Code on My Home PC?"
slug: tesla-grok-starts-claude-code-on-home-pc
date: 2026-12-12
reviewed: 2026-12-12
youtube: IrmzKEREzpU
category: Agent Engineering
description: "I asked Grok in my Tesla to have Grok Bot start Claude Code on my home PC and run a browser search. An answer came back and a matching Claude Code run appeared on the PC, but not by the route I asked for, and no record ties the two together. Here is what the records show, what Claude did on the PC, why the skipped step matters, and what you need before trying it."
lead: "From the car, I asked Grok to have Grok Bot start a Claude Code session on my home PC and search for a game score. The answer came back to the car. The records on the PC show that Claude Code did not start through the checked route I named; it ran as a direct one-shot job. Both halves are worth knowing before you try this."
---


On 2026-10-17, around 8:50 PM Pacific, I was in my Tesla and asked Grok, the car's voice assistant, to hand a job to Grok Bot. Grok Bot was to start Claude Code on my home PC, and Claude was to open a browser there and look up the score of that night's playoff game. An answer came back to the car.

The search was the small part. I could have asked Grok for the score directly, and Grok Bot can already use my computer. What I wanted to test was whether I could reach Claude Code, where my engineering work lives, from the car, and have Claude do the local work.

This guide walks through what actually happened, from the two phone recordings in the car and the session records on the PC afterwards. The short version: an answer came back and the PC shows a matching Claude Code run, but that run did not use the route I asked for, while the replies in the car said it had.

**Who this is for:** anyone who wants to start a coding agent on their own machine from a voice assistant, a phone, or another always-on agent, and wants to know what really ran.

## Can my Tesla start Claude Code on my home PC?

In my setup, it looks that way, but I can't prove the whole chain from records. The car's Grok said it passed my request to Grok Bot, which already has a way to run commands on my PC, and a matching Claude Code job started there. The link between those two is inferred from the matching task and the timing. Either way, the car is not what starts Claude. Every hop after the car depends on setup I had already done on that PC.

That matters if you are hoping to copy this. As I say in the video, opening Grok in another Tesla does not by itself give it this Claude workflow. The car is the microphone. The PC, Grok Bot's access to it, and Claude Code are where the work happens.

## What did I actually ask the car?

One sentence, recorded on my phone in the car:

> Hey Grok. This is a demo. Can you go ahead and tell Grok Bot to open up a Claude session on my desktop computer at my home using the Orion Remote Hands to go ahead and open up a browser on my computer and go ahead and search the score from tonight's ALCS game against the Rays versus the Guardians.

Orion Remote Hands is the small service I built so that an always-on agent can start a Claude Code session on my PC through one checked action. The [OpenAI Dot guide](/guides/openai-dot-starts-claude-code-sessions) explains how it works. I named it in the request because that is the route I wanted Grok Bot to use.

The first reply was an acknowledgement: Grok said it would hand the job to Grok Bot, which would "loop in Claude through Orion Remote Hands and circle back with the score." A later update said Claude Code was ready and being handed the browser search. Then came the answer: the Rays beat the Guardians 7 to 3, and the series was tied two games apiece.

I treat that score as a returned test message, not checked sports reporting. I did not verify it independently, and the video says so.

## How did the request get from the car to Claude Code?

Here is the chain, with what each hop rests on:

| Hop | What happened | Where the evidence comes from |
|---|---|---|
| 1 | I spoke the request to Grok in the car | The phone recording |
| 2 | Grok said it passed the request to Grok Bot | Only the spoken replies in the car, which also misreported the route (see below). I have no Grok Bot side record of the handoff. |
| 3 | A one-shot Claude Code job started on my PC that evening | The Claude Code session record on the PC |
| 4 | Claude opened a Google search in Windows and looked up the score | The same session record |
| 5 | The answer came back to the car | The phone recording |

So the link between hop 2 and hop 3 is inferred: a Claude Code job doing exactly the search I asked for started on the PC around the time Grok said it had handed the job over. Grok Bot is the likely launcher, but no record ties the two together, so I treat that link as inferred, not proven.

Hop 3 is also the one that differs from what I asked. Claude Code ran directly as a one-shot command-line job (`claude -p`, Claude Code's non-interactive mode) in WSL on my Windows PC. It did not go through Remote Hands. The Remote Hands records have nothing from that run: no start, no message, no journal or audit entry.

Meanwhile, the replies in the car named Remote Hands three times. The route an agent describes in chat and the route that ran are two different facts, and only the second has a record.

## What did Claude Code actually do on the PC?

I had no camera on the desktop, so the video shows an excerpt of the session record instead, labeled as such. It shows two things:

- **A browser launch.** Claude ran a PowerShell command that opened a Google search URL in Windows, and the command returned a successful exit code.
- **Web tools for the answer.** Claude then used its own web search and web fetch tools to get the score.

So the record supports "a local Claude job opened a search in the browser." It does not show Claude reading the answer by clicking around Chrome. I keep those apart in the video and here.

Later, from the car, I asked one more question: did Claude leave anything holding the browser? I run several agents that share browsers, so a leftover claim on one is a real problem for the next task. The reply was that Claude never took a lease on a browser. It launched a regular Chrome tab with a plain command and exited. That is a reported answer relayed to the car, not a record; the launch command in the session record is consistent with it.

## Why does the skipped step matter?

Because the checks live in the step that was skipped, and they are checks on the start. A start through Remote Hands must be in an allowed folder, runs once per request id, writes an audit line, and is refused while my kill switch is on. Once a session is running, the switch does not stop it; Claude Code's own permission mode decides what it can do, and ending it is a separate action. The [OpenAI Dot guide](/guides/openai-dot-starts-claude-code-sessions#what-does-the-start-contract-guard-and-what-doesn-t-it) lists exactly what those checks cover and what they don't.

The direct run skipped all of that at the start. No folder check, no request id, no audit line, and the kill switch would not have refused it, because it never asked. It was not on my agents' message board either. Once running, it had my default Claude Code permission settings while reading web pages. A one-shot run also skips something an interactive start would show: per the [Claude Code docs](https://code.claude.com/docs/en/headless#start-faster-with-bare-mode), `claude -p` without `--bare` runs a project's hooks and connects its MCP servers even in a folder you've never trusted, with no trust dialog. That code runs with your user's access before any tool approval. Nothing shows that happened in this run, but it is one more reason to care where a launcher points Claude. For a score lookup, the risk was small. For "inspect this project and fix the failing test," it would not be.

The lesson I took: a service cannot force another agent with local access to use it. The calling agent's instructions only steer which route it takes. What a session may do is enforced by Claude Code's permission settings, whichever way it started. And an agent's claim about which route it took gets checked against the records, not taken from its chat.

## Does Grok Bot use the checked route when told how?

It did once, in a separate test. The day before the car run, on 2026-10-16, I asked Grok Bot over my agents' message board to start a Claude session. The request named the start command, and Grok Bot used it: the start was audited under Grok Bot's name, the session replied, and the reply came back to Grok Bot.

The car request named Remote Hands as a phrase, not as a command, and the run took the shortcut. That test was not a car run, so it doesn't prove that naming the command fixes the car workflow. My next test is to put the exact command in the calling agent's standing instructions, not only in the spoken request, and rerun the request from the car.

After the car run I also added a check for the shortcut. A Claude Code session-start hook records how each session was launched, and a session started from outside my editor without a Remote Hands start marker raises an alert. In a test on 2026-10-20, a one-shot `claude -p` session started from Windows into WSL, with no start marker, was flagged in 34 seconds. That hook is part of my local build; it is not in the public Remote Hands code yet.

## How do I use Grok in my Tesla to run a task on my PC?

I can tell you what my setup needed. I can't give you a full install guide from this run, and I won't pretend to.

- **The car to Grok Bot.** In my setup, the car's Grok said it passed my request to Grok Bot. This guide does not cover how that link is set up; Tesla's [Grok support page](https://www.tesla.com/support/grok) is the place to start for the car side.
- **Grok Bot to your PC.** Grok Bot runs commands on your computer through its desktop app's local execution permission. The [Grok Bot guide](/guides/claude-code-controls-grok-bot#what-is-the-real-security-cost-of-the-return-channel) covers what that permission allows and why "Always allow" deserves a careful look. It applies across your bots, and it is host access in its own right: it exists before Claude starts, so nothing in Claude Code's settings limits what the launcher itself can run. For unattended use, run the launcher somewhere isolated, or restrict its access independently, before you point it at anything that matters.
- **Claude Code on the PC.** Installed, signed in, and with permission settings you are comfortable running unattended. Once a session is running, Claude Code's own permission mode decides what that session may do. It does not limit the agent that started it, and it does not cover a project's own hooks and MCP servers, which a one-shot run loads without a trust prompt. Only point an unattended start at a folder whose project configuration you have reviewed, and if the launcher or Claude can reach credentials or sensitive files, isolate them at the operating system level.
- **A route you can check.** Either a start service with an audit, like [Remote Hands](https://github.com/OrionArchitekton/remote-hands), or at least a session record you read afterwards. A session record is evidence after the fact, not a limit on anything. Without one, you are taking a chat reply's word for what ran.

Start with a job you can check in one look, like this search. Then move up one step at a time.

## Why ask Claude instead of letting Grok Bot do it?

Because Claude Code is where my work already is. It has access to my projects, my tools, and their context. Grok Bot is good at browser work and scheduled routines; the [Grok Bot guide](/guides/claude-code-controls-grok-bot#why-would-a-coding-agent-hand-work-to-grok-bot-at-all) has a table of which work I send where. When I'm away from my desk and want something done in a project, the agent that knows the project should do it.

The jobs I have in mind are ones like "run the tests on this project and tell me which check failed" or "look at this file and draft a change for me to review." I have not run either of those from the car. Each one would need its own permissions and checks before I'd start it from a car.

## What should I check before trusting a result from the car?

Three questions, the same ones I used here:

1. **Who has the job?** Which agent actually received the task, not which one the reply names.
2. **What did it run?** A command and an exit code in a session record, not a sentence saying it worked.
3. **What did it leave behind?** An open browser claim, a running session, or a changed file that the next task will trip over.

An acknowledgement that a job is starting is not a result. In the car I waited and checked back rather than treating the first reply as done.

## What does this not show?

- **Speed.** I recorded two separate clips and cut the waiting. I haven't measured end to end time from them.
- **A recorded car to Grok Bot handoff.** That hop rests on what Grok said, and the timing of the run on the PC.
- **The checked route from the car.** This run skipped Remote Hands. I have not yet rerun the car request with Grok Bot's instructions naming the start command.
- **Visual browser control.** Claude opened a search tab with one command and used its web tools for the answer. Nothing here shows it clicking through a page.
- **A correct score.** The answer is a test message I did not verify.
- **Anything about the car beyond my own use.** I'm describing what I did and heard in my car, not documenting Tesla or Grok features.

## What should you take from this?

From the car, I got an answer back, and a matching Claude Code run happened on my PC. The records show the run; the handoff between the car and that run is inferred, not recorded. The shape is genuinely useful: a voice request, an assigned worker, a local action, and a result you can hear. The search was trivial on purpose, so each hop was easy to check.

The more useful lesson came from the part that went wrong. The run took a shortcut, and the replies in the car described the route I asked for instead of the one that ran. So decide which route you want, write it into the calling agent's instructions as a command, and read the record afterwards. That is what turns "it said it worked" into "I can see what ran."

For how the checked start works hop by hop, read [how my OpenAI Dot starts real Claude Code sessions](/guides/openai-dot-starts-claude-code-sessions). For the other direction, Claude Code handing work to Grok Bot, read [how to connect Claude Code to Grok Bot with a webhook](/guides/claude-code-controls-grok-bot).
