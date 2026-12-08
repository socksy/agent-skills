---
name: simpler-review
description: >
  Review a branch or pull request for simplicity, in the Rich Hickey / Clojure
  sense of "simple" (few entangled concerns), and report what is already simple
  and what could be simpler, without editing any code. Written so the user can
  forward it to the author. Use when the user asks whether someone else's
  changes are simple, wants a simplicity review of a PR or branch, asks "would
  /simpler change this?", or invokes /simpler-review.
---

This is the read-only sibling of `simpler`. It reviews; it never edits. Use it on code someone else wrote, or code you want feedback on before touching it.

## Find the change

Unless the user names something else, review the current branch against the default branch. Diff from the merge-base (`git diff $(git merge-base main HEAD) HEAD`), not from the tip of main. If the user names a PR, branch, or commit range, use that instead.

Then narrow it down to the author's own work. Branches often have the default branch merged in, so list the commits (`git log --format='%h %an %s'`) and keep only the ones that belong to the change. If the branch is stacked on another PR, say which commits you reviewed. Skip generated code (`gen/`, `*.pb.go`, `*_pb.ts`, lockfiles, schema dumps) and read the hand-written source and tests.

## Review it

Read `PHILOSOPHY_SYNTHESIS.md` in full before reviewing. It defines "simple" for this skill, and it is not the folk meaning (fewer lines, fewer files, DRYer). Section 3.6 is the checklist and Section 3.7 has worked examples. Example 7 shows a "simplification" that makes things worse. Don't suggest that kind of change.

The one test for every finding: **to change this, must I touch that?** Look for:

- functions that do IO and also decide things, or set up dependencies and also run them
- single-use helpers, interfaces, or options that add a concept and return nothing
- policy written as branches that could be a table
- test fakes that serve several unrelated tests through magic inputs
- tests that live in one package but mostly test another
- reassigned variables, deep nesting, positional parameters, and errors or messages that merge two different failures into one
- names that no longer describe what the thing does

Also note what is already simple. The author needs to know what to keep, and a review that only lists problems reads as a rejection even when the code is good.

Calibrate. Rank findings by how much entanglement they remove, not by how many lines they save. If a finding is a matter of taste, say so. If the code is already simple, say that and keep the list short.

## Report

The user will often forward the report to the author without editing it, so write it in the user's voice:

- Don't refer to yourself ("the agent", "it", "I noticed"). Write the findings as plain statements.
- Don't say the change should or shouldn't merge. That is the user's call.
- Don't claim that `simpler` was run. This skill only reviews against its guidelines.
- Don't add an opener or sign-off. The user writes their own.

Use this shape:

**Looks good:** a few bullets, each naming the thing and why it is simple.

**Nits:** a numbered list, most important first. For each one: the file and symbol, what to change, and what it untangles. Add a short code sketch only when the change is structural and hard to picture from words.

Then give the single most important nit as a ready-to-paste inline PR comment: lead with the concrete cost visible in the diff, answer the obvious objection, name the payoff in tests, and offer it as a follow-up if it would churn the PR.

Don't edit code unless the user asks. If they do, hand over to `simpler`.
