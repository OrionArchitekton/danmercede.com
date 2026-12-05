---
title: Write Down the No
slug: 2026-12-04-write-down-the-no
date: '2026-12-04T19:30:00-08:00'
type: short-essay
claim: When an agent keeps asking for something you already said you don't have, the fix is not a better answer. It is a written rule in agent memory that the thing does not exist, plus striking it from the plans that keep producing the question.
implication: Treat a repeated ask as a cost, not diligence. Any default an agent inherits from a playbook or template needs a durable negative rule when it doesn't apply, or every new session will rediscover it and ask you again.
tags:
- failure-modes
- workflow-ownership
- execution
context: failure-modes
externalContext:
  whyItMatters: Agent-run plans inherit default channels from playbooks and templates, and a session-scoped answer loses to a template-scoped default. Write the no where every session loads it.
  plainTermsNote: A negative rule is a standing instruction in the agent's always-loaded memory that says what does not exist and must not be asked for again.
---

My agents draft go-to-market plans, and every plan came with the same first channel: warm referrals. Ask for introductions, work the referral list. It's in every playbook and template they learned from, so it showed up as step one whether it fit or not.

It didn't apply to this work, and I said so. Then the next session asked for referral names again. And the one after that. Each one treated the ask as diligence, a fair question to confirm before moving on. From my side it was the same question answered over and over, and every repeat cost me a context switch and a little trust that the system was listening.

So the answer wasn't the problem. I had given it. The problem was where it lived: in one conversation that ended, while the default lived in every plan the agents read next. A session-scoped no loses to a template-scoped yes every time.

The fix had two parts. First, a durable negative rule in agent memory, written plainly: this channel does not exist, never ask for it. Second, I struck the channel from the inherited plans, so the default stopped regenerating the question. Neither alone was enough. The memory rule stops the ask, and the edit stops a plan from quietly routing work through a channel that isn't there.

When an agent asks for something you already told it you don't have, don't answer again. Write the no down where every session loads it, and remove the default that keeps producing the question.
