---
name: handoff
description: Compact the current conversation into a handoff document for another agent to pick up.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

Write a handoff document summarising the current conversation so a fresh agent can continue the work. Save locally to `.artifacts/handoffs/YYYY-MM-DD-topic.md` at the repository root. Create the directory as needed, use a unique slug and return the path. Do not access Notion.

Briefly cover the objective, confirmed decisions, current state, file references, verification evidence, remaining work, known issues and next action.

Start the document with the date and time you wrote it, and tell the next agent that every claim was true then but may have moved on: check any state (branches, PRs, issues) before acting on it.

Include a "suggested skills" section in the document, naming which skills the next agent should call the Skill tool for.

Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.

Redact any sensitive information, such as API keys, passwords, or personally identifiable information.

If the user passed arguments, treat them as a description of what the next session will focus on and tailor the doc accordingly.

_Spots Map adaptation of [Matt Pocock’s handoff](https://github.com/mattpocock/skills/blob/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/productivity/handoff/SKILL.md) under the [MIT license](../LICENSE-mattpocock). Only local storage and the summary checklist differ._
