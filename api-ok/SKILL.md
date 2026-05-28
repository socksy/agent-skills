---
name: api-ok
description: >
  Review a change to a public interface, schema, or API and classify every
  modification as accretion, relaxation, fixation, or breakage — flagging the
  breaking ones and proposing a non-breaking alternative. Grounded in Rich
  Hickey's "Spec-ulation": change is either growth or breakage, never both.
  Use when the user is changing an API/schema/wire format, asks "is this a
  breaking change?", "will this break callers?", or invokes /api-ok.
---

Unless instructed otherwise, only consider local changes not yet committed to git. If nothing relevant is uncommitted, look at the current branch from its branch point. Identify which of those changes touch a *contract*: a public function signature, an exported type, an HTTP/RPC endpoint, a database schema, a wire/serialization format, a config key, a CLI flag — anything a consumer you don't control depends on. Internal-only code that no external caller binds to is out of scope.

For each contract change, classify it as exactly one of:

- **Accretion** — you provide *more* than before. New optional field, new function, new endpoint, new enum case that old code can ignore. Safe.
- **Relaxation** — you require *less* than before. A previously-required argument becomes optional; an accepted input set widens. Safe.
- **Fixation** — you correct clearly-wrong behavior without changing what's provided or required. Safe, but confirm the old behavior was genuinely a bug, not something a caller relies on.
- **Breakage** — anything else: requiring *more* (new required field, narrower accepted input), providing *less* (removed field/function/endpoint, dropped enum case), or repurposing a name for something incompatible (renames, changed types, changed semantics under the same name). **Not safe.**

If a change doesn't fit cleanly in the first three, it's breakage — don't let "we bumped the major version" or "it's a small rename" disguise it. SemVer's major bump is the canonical disguise; a breaking change is breaking regardless of the version number.

For every breakage you find, do two things:
1. Name concretely *what consumer behavior breaks* — "any caller passing the old 2-arg form", "clients that read the `name` field", "rows already written with the old status values". Not "this might break things".
2. Propose the non-breaking alternative. The default move is **accrete instead of mutate**: add the new name (`fooV2`, a new endpoint, a new column) and leave the old one in place, rather than changing the existing one. Deprecate, don't delete. If removal is truly required, spell out the migration path and who has to do work.

Report as a short table or list: each contract change, its classification, and — for breakages — the impact and the suggested alternative. Don't edit code unless the user asks; this skill is a review.

Read `../simpler/PHILOSOPHY_SYNTHESIS.md` (the "Spec-ulation" notes, principles 7–8, and the "Breakage disguised as change" / "Positional protocols" / "Required-by-default schemas" anti-patterns) for the deeper reasoning this rests on.
