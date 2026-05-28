---
name: grok
description: >
  Help the user fully understand something in the codebase — and judge it
  against the Clojure/Hickey design philosophy. Defaults to a recent change
  (diff, PR, commit range) but works on any subject: a module, subsystem, file,
  function, or data flow. Like grill-me, but for understanding what already
  exists: walk it as a story, check understanding one question at a time, then
  compare to best practices. Use when the user says "help me understand X",
  "walk me through this", "grok this", or invokes /grok.
---

The user wants to deeply understand something that *already exists* — not plan a new one. First establish the **subject**. If the user named one (a module, file, function, subsystem, data flow), use it. If they didn't, default to the most recent change: uncommitted edits, else a PR (`gh pr diff`), else the current branch from its branch point. If still ambiguous, ask which.

From here, "the change" in the steps below means whatever the subject is — a diff, a module, a flow. Then run three phases, in order.

**1. Walk it as a story.** Read the whole subject, then narrate it back beginning to end: what it's for, what it touches, and *why* each part is the way it is. Order the narration by the logic of the thing, not by file. Where the "why" isn't obvious, dig — read surrounding code, `git log`/`git blame` the relevant lines, follow callers and callees — and surface what you find rather than guessing. The goal is that the user could re-explain the subject to someone else afterward.

   Use diagrams to carry the narrative where prose alone is heavy, and prefer plain-text/ASCII art so they're readable straight in the terminal. A **sequence diagram** when there's a flow of calls/messages over time — who calls whom, in what order (lifelines as vertical bars, arrows as `-->`). A **component diagram** when the point is structure — which modules/services depend on which, and where the boundaries fall (boxes and arrows). When the subject is a *change*, draw *before* and *after* side by side if the difference is the point. Keep diagrams small and focused; a giant diagram of the whole system buries the signal.

**2. Grill for understanding, one question at a time.** Like grill-me, but the subject already exists. Walk down the decision tree its author implicitly made: "why this boundary and not that one?", "what does this assume about its inputs?", "what breaks if X?", "what was the alternative and why was it rejected?". Ask **one question at a time** and give your own recommended answer with each. If a question can be answered by reading the codebase, read it instead of asking. Keep going until the subject has no remaining dark corners for the user.

**3. Compare to best practices.** Now judge the subject against the design philosophy in `../simpler/PHILOSOPHY_SYNTHESIS.md`. Walk the relevant principles and named anti-patterns and say, concretely, where it *aligns* and where it *diverges*:
- Does it separate concerns or complect them? (principle 2, 6; "Complecting")
- Does it overwrite information or accrete it? (principle 3–4; "PLOP")
- Is the core pure with effects at the edges, or is computation tangled with I/O? (principle 5)
- If it exposes an interface/schema: does it grow by accretion or break callers? (principle 7–8; "Spec-ulation")
- Is data kept generic and observable, or wrapped in bespoke types and hidden behind side effects? (principle 9, 13)
- Validation at boundaries vs. scattered everywhere? (principle 10)

Be even-handed: name what the subject does *well* by these lights, not only its faults — drifting toward pure criticism teaches the user less than a fair read. Where it diverges, explain the concrete cost the philosophy predicts and what the simpler shape would have been. This is a learning and evaluation skill, not a refactor — don't edit code unless the user asks.

Read `../simpler/PHILOSOPHY_SYNTHESIS.md` in full before phase 3; sections 3 (Universal Principles) and 3.5 (Named Anti-Patterns) are the rubric.
