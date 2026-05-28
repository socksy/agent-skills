---
name: unplop
description: >
  Scan code and schemas for PLOP — Place-Oriented Programming — where new
  information overwrites old instead of accreting, destroying history. Finds
  in-place UPDATEs, mutable status columns, overwrite-on-assign, and proposes
  the append/accretion model. Grounded in Rich Hickey's "Value of Values".
  Use when the user asks to find place-oriented code, mutable state that loses
  history, "can we answer what was true at time T?", or invokes /unplop.
---

Unless instructed otherwise, only consider local changes not yet committed to git. If nothing relevant is uncommitted, look at the current branch from its branch point, or the area the user points at.

You are hunting for **PLOP — Place-Oriented Programming**: treating a storage location as the unit of information, so that writing new information destroys the old. This made sense when memory cost dollars per byte. It doesn't now, and it throws away data you will later wish you had.

The single diagnostic question: **could you answer "what was true at 3pm yesterday?" without consulting a separate audit log?** If no, the data model is place-oriented.

Concrete things to flag:
- **In-place `UPDATE` / overwrite.** `UPDATE orders SET status = ... WHERE id = ...`, assignment to a field that replaces a prior value, a cache line overwritten with no trace of what was there.
- **Update-in-place state machines.** A `status` column marched through `pending → processing → done → refunded`, where only the latest value is queryable. Try to write the query "how long did this sit in `processing`?" — if it needs a separate events table that doesn't exist, that's the tell.
- **Mutable identity carrying value.** An object/record that *is* the thing and *holds* its current value at once, mutated in place — conflating identity, value, state, and time into one cell.
- **Last-write-wins fields** where concurrent writers silently clobber each other, and a lost update is indistinguishable from no update.

For each finding, don't just label it — show the cost the model is hiding (no history, audit-log archaeology, lost-update races, no time-travel) and propose the **accretion** alternative:
- Make events the primary record; derive current state as a view/fold over them (see Worked Example 2 in the synthesis).
- Append, don't overwrite. Keep the prior value queryable.
- Separate identity from value: an identity is a label over a *succession* of immutable values, not a cell you stomp.

Calibrate. Not every mutable variable is PLOP — a loop counter, a local accumulator, an ephemeral cache with a real eviction policy are fine. PLOP is specifically about *information you might need to ask historical questions about* being overwritten. Don't flag throwaway local state. If history genuinely never matters for a piece of data, say so and move on.

This skill is a review by default — report findings, don't rewrite, unless the user asks you to apply a fix.

Read `../simpler/PHILOSOPHY_SYNTHESIS.md` (principles 3–4, the "PLOP" and "Update-in-place state machines" anti-patterns, and Worked Example 2) for the full reasoning.
