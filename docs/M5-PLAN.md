# M5 — Act I authored end to end, build plan

`MergedPlan.md` and `docs/CHECKLIST.md` leave M5 as a single unchecked bullet —
"stages 1–3 authored **in the editor**, proving the whole pipeline without
touching code" — and say every milestone after M0 "needs its own plan before it
starts." This doc is that decomposition, the same way `docs/M1-PLAN.md` through
`M4-PLAN.md` were for theirs.

M5 delivers **Act I as authored content**: its three stages brought to one
standard through the editor, covering their own curriculum row, carrying Act I's
named story beat ("hello, world" — procrastination) and the **first `startling`
beat in shipped Act I content**, which is what finally makes the comfort filter
fire somewhere other than `gentle.test.ts`. It also writes the reference docs
`MergedPlan.md` specified at M0 so "authoring has a spine before M5" — the one
promise in the plan docs that no milestone has kept.

**M5 changes content, not rules.** No Vim command, no schema field, no
difficulty dial, no renderer feature, no engine change. `schema.ts` stays the
single stage authority, `GameSession` stays the single play loop, and the editor
stays the only way a stage gets authored. There is exactly one exception to
"without touching code" and it is not a loophole, it is fact 2 below: the E2E
suite M4 shipped is hardcoded to Act I's exact numbers, so every content change
lands with its spec update in the same wave. A milestone that edits par and
leaves the gate red has not authored anything, it has broken the gate.

## Six facts verified against source, not trusted from the plan docs

Two of these change what M5 is. One of them says a doc the plan docs demand four
times should stay unwritten.

### 1. The editor can author every field Act I needs — checked panel by panel

The bullet's "without touching code" is only true if the editor's authoring
surface already reaches every field the work needs, and that was checked field
by field rather than assumed:

- `metadata-panel.tsx:34` — `EDITS` is `id, act, title, cursor, allowedKeys,
  teachesKeys, par, solution, options`. The `options` grid is a loop over
  `DEFAULT_OPTIONS` itself, so it needs no second table.
- `entities-panel.tsx` — `id`, `kind`, `glyph`, `label`, `at`, `to`, with `kind`
  a selector over all four of `ENTITY_KINDS` (`schema.ts:130` —
  `goal`, `wall`, `threat`, `pickup`).
- `conditions-panel.tsx` — win, lose and beats, including the **`startling`
  toggle at line 188**. A new beat writes `startling: false` explicitly rather
  than omitting it (`draft.ts:472`), which is what makes the flag visible to an
  author instead of a default they never see.
- `files.ts:47` — `showOpenFilePicker` plus `readDraft`. The editor can **open**
  an existing stage, not only export a new one. Without this, "author stage 1 in
  the editor" would have meant retyping it.

Nothing Act I needs is missing. The claim holds, and M5 does not begin with
editor work.

### 2. The E2E suite is hardcoded to Act I's exact numbers — this is the fact that shapes the waves

M4's gate reads Act I's content as literals, in both spec files and the harness:

- `shell.ts:167-168` seeds a save with `act1-two-worlds` at
  `bestKeystrokes: 9` and `act1-four-directions` at `2`.
- `save-round-trip.spec.ts` plays `ihello, <Esc>`, expects
  `11 keys, par 9 — 2 over`, expects `2 keys, par 3 — 1 under`, and asserts the
  recorded progress entry field by field.
- `difficulty-asymmetry.spec.ts` rests on `act1-word-power`'s authored
  `keystrokes-over: 20` — losing at keystroke **21** on `nomagic` — and expects
  `45 keys, par 8 — 37 over` on `verymagic`.

So changing a par, a solution, a buffer or a lose budget in Act I turns
`pnpm test:e2e` red by construction. That is not a flaw in the specs; the
literals are why they read like a description of the game and why they would
catch a scoring regression. But it means **M5 has no wave that only touches
content.** Every stage wave carries its paired spec update, and each wave's
done-when includes the gate green rather than deferring it to a wrap-up.

> **CORRECTED AT WAVE B — the list above is short by one E2E spec and by three
> unit files, and the second half breaks done-when 8.** `first-run.spec.ts` is
> the spec that plays stage 1 most and is missing from every list in this plan:
> it hardcodes `0/9 keys`, the solution key for key, `9 keys, par 9 — exactly
> par`, and the solution a second time in the 2x-display test. Worse for the
> plan's boundary, **the E2E suite is not the only hardcoded consumer.** Three
> unit files read `content/stages/act1-two-worlds.json` and assert on what is in
> it: `packages/game/src/hints.test.ts` (the solution's step list),
> `packages/game/src/session.test.ts` (a win from nine keys, and separately a
> `:q`/`:w` pass-through that needed the stage to be UNGATED), and
> `apps/editor/src/draft.test.ts` (that the fixture is exactly seven fields with
> no `allowedKeys`). So Wave B edited eight files, not five, and done-when 8's
> "nothing changed outside … and the one test case in `schema.test.ts`" was
> never achievable. The rule it was reaching for still held and is the one worth
> keeping: **no schema field, no engine change, no renderer change, no editor
> change** — every edit outside `content/` and `docs/` was a test literal or a
> test's fixture choice.

### 3. Stage 1's thinness is a proof, and no test carries it

`act1-two-worlds.json` is seven fields — `id`, `act`, `title`, `buffer`, `par`,
`solution`, `win` — with no `allowedKeys` (so it is ungated), no `lose`, no
`teachesKeys`, no `entities`, no `beats`. That is deliberate:
`docs/CHECKLIST.md:1438` records it as "ungated, insert-mode, defaults-only, and
therefore **the proof that authoring a stage takes seven fields**."

The trap is that the proof lives nowhere else. `schema.test.ts`'s `base` fixture
(line 25) is eleven fields including `cursor`, `entities`, `allowedKeys` and
`teachesKeys` — it proves the opposite thing, that a fully specified stage
parses. So growing stage 1 to teach `i o O` under a key gate **deletes the only
evidence that the schema's defaults carry a real stage**, silently, and the
milestone that does it would read as pure gain in the diff.

M5 therefore moves the proof before it touches the stage: a seven-field case in
`schema.test.ts` asserting the defaults materialise (`teachesKeys: []`,
`beats: []`, `lose: []`, `allowedKeys` absent and therefore ungated). One test,
before any authoring, and stage 1 is then free.

> **CORRECTED AT WAVE A — the test this prescribes already existed, and was not
> written twice.** Read past `base` and `schema.test.ts:57` is *resolves every
> default*, which parses exactly the seven fields `act1-two-worlds` ships —
> `{id, act, title, buffer, par, solution, win}` — and asserts `cursor`,
> `entities`, `teachesKeys`, `lose`, `beats` and `options` all materialise with
> `allowedKeys` absent. `gating.test.ts:13` pins the "and therefore ungated"
> half. Both use inline literals, so **neither dies when stage 1 grows**: the
> silent-deletion risk this fact is built on does not exist. What the fact got
> right is that the claim is under-pinned — just in the other direction. Nothing
> proved the seven are all REQUIRED, so giving one of them a `.default()` would
> drop the floor to six with all 44 other tests in the file still green. Wave A
> added exactly that half (`takes exactly seven fields — not six, not eight`),
> hoisted the fixture to a `minimal` const both cases share, and mutation-tested
> the pair five ways: a `.default()` on `par` is caught **only** by the new
> test, while `teachesKeys` losing `.default([])`, `beats` turning `.optional()`,
> `lose` losing `.default([])` and an eighth required field are all caught by the
> older one.
>
> **AND CORRECTED AGAIN AT WAVE B — one test DID die when stage 1 grew, in the
> package Wave A did not look in.** `apps/editor/src/draft.test.ts` reads the
> real fixture and asserts `Object.keys(raw)` equals the seven, and separately
> that `parseStage(raw).allowedKeys` is `undefined`. Both broke on the first
> Wave B edit. So fact 3's silent-deletion risk was real after all — it simply
> lived one directory over from where both the fact and Wave A's correction were
> looking. Wave B moved both cases to an inline literal, which is the same repair
> Wave A made in `schema.test.ts`. The lesson is the plan's own, from
> `HANDOFF.md`: grep, don't count from a doc.

### 4. Act I does not cover its own curriculum row

The reconciled table (`docs/curriculum.md` since Wave A moved it out of
`docs/CHECKLIST.md`) gives Act I three
stages and their skills: modes/`Esc`/`i o O` · `hjkl 0 ^ $ gg G` + counts ·
`w b e W B E f F t T ; ,`. What the stages declare:

| Stage | `teachesKeys` | Curriculum asks for | Gap |
|---|---|---|---|
| Two Worlds | *absent* | modes, `Esc`, `i o O` | everything; `o`/`O` appear in no solution |
| Four Directions | `hjkl0^$`, `G` | `hjkl 0 ^ $ gg G` + counts | `gg`, counts — both already in `allowedKeys` |
| Word Power | `ft`, `;,`, `weWE` | `w b e W B E f F t T ; ,` | `b` `B` **`F` `T`** — allowed, never declared taught |

`teachesKeys` is pedagogy metadata the schema requires to be a subset of
`allowedKeys` (`schema.ts:415`), and nothing checks it against the curriculum,
so these gaps are invisible to `pnpm validate:stages` and always will be. Two of
the three are one-line declarations of keys the stage already permits. The real
work is `o`/`O`, which no Act I solution uses at all — a stage 1 that teaches
"modes" while only ever demonstrating `i` is the substantive hole in Act I, and
closing it is what M5 is for.

> **CORRECTED AT WAVE A — Word Power's gap is four keys, not two.** The table
> above was read by eye; expanding each `teachesKeys` spec through
> `expandKeySpecs` gives `f t ; , w e W E`, so `b`, `B`, **`F` and `T`** are all
> undeclared. All four are already permitted (`wbeWBE`, `fFtT`), so Wave C
> declares four specs instead of two and nothing else changes. The full
> per-skill measurement — every Act I skill against every stage's declaration
> and permission — now lives in `docs/curriculum.md`, which is where a later
> wave should check it rather than re-reading the JSON. Two further notes from
> the same measurement: `teachesKeys` is **keystroke**-level, so
> `act2-grammar-awakens`'s `i(` claims the keystroke `i` that this table assigns
> to Act I (read "claimed by exactly one stage" per curriculum row, not per raw
> keystroke), and counts are `1`–`9` because `0` is separately the line-start
> motion, already declared inside `hjkl0^$`.
>
> **AND CORRECTED AT WAVE C — "`teachesKeys` is pedagogy metadata … invisible to
> `pnpm validate:stages` and always will be" is half wrong, and the wrong half
> is the half that matters.** Invisible to the validator, yes. Invisible, no:
> `apps/web/src/select-screen.tsx:109` renders the field **verbatim to the
> player** as `` · teaches ${stage.teachesKeys.join(' ')}`` — unexpanded specs,
> space-joined, on the row a player picks a room from, with the file's own doc
> comment saying why ("a player choosing a room deserves to know it is about `w`
> and `b` before they are inside it"). So this whole wave edits copy, not
> bookkeeping, and the choice of spec *grouping* is a content decision the plan
> never framed as one — which is why Wave C widened Word Power's specs in place
> rather than appending the four keys as two more entries. It is now convention 9
> in `docs/curriculum.md`, together with the cost it makes visible: Four
> Directions' select row now reads `teaches hjkl0^$ gg G 123456789`, where one
> spec covering the count run displays as a number. Recorded as a ceiling; fixing
> the rendering is a `select-screen.tsx` change and done-when 8 forbids it.
> Nothing tests that string either — `select-screen.test.ts` covers `byAct` and
> never renders, and the E2E specs match rows by the button's accessible name,
> which the `teaches` span sits outside. That is the one gap Wave C found and did
> not close, deliberately: it is coverage for a renderer M5 does not own.

### 5. The spine was never written — and one of the three docs should stay unwritten

`docs/curriculum.md`, `docs/story-bible.md` and `docs/stage-schema.md` are
specified at M0, tracked unchecked at `docs/CHECKLIST.md:930` and again at
`1884` — both closed by Wave A — and noted at `docs/HANDOFF.md:811` as never
part of M0's formal gate. `MergedPlan.md:335` is explicit about why they exist:
"so authoring has a spine before M5." None of the three exists. Four documents
reference `docs/curriculum.md` by name.

> **COUNTED AT WAVE A: six, not four**, and the same six name
> `docs/stage-schema.md` — `PlanA.md`, `MergedPlan.md`, `docs/CHECKLIST.md`,
> `docs/HANDOFF.md`, `docs/M2-PLAN.md`, `docs/M4-PLAN.md`. Which matters,
> because "re-point the references" below is not a four-line edit and three of
> the six should not be edited at all: `PlanA.md` is a source plan
> `MergedPlan.md` promises to leave untouched, and the two completed-milestone
> plans record what was true when they were written. What Wave A did instead:
> `MergedPlan.md` took a dated revision note at both the tree and the spine
> promise, `CHECKLIST.md` and `HANDOFF.md` carry the decision, and the three
> historical documents were left alone on purpose and recorded as such.

The lazy reading is "write all three." The right answer is two:

- **`curriculum.md` — write it.** The reconciled table currently lives inside a
  3,600-line tracking document. A checklist tracks; it should not own reference
  data that authoring reads on every stage. M5 reads this table constantly
  (fact 4 is measured against it), so it gets a file, and the checklist points
  at it instead of holding it.
- **`story-bible.md` — write it, thin.** M5 authors prose: beat text, win and
  lose lines, stage titles. The tone rules, the beat list keyed to acts, the
  Acts I–III "restrained and mechanical" escalation ceiling and the
  original-copy licensing invariant are currently spread across `MergedPlan.md`
  and two checklist sections. One page, so Act I's voice is decided once.

  > **CORRECTED AT WAVE A — "win and lose lines" are not content.** A condition
  > carries no text: `lossLine` is a switch over `Condition['kind']` in
  > `apps/web/src/runner.tsx:84`, the `[+] you are through` / `[-] it ended here`
  > markers are in the same overlay, and the 17 key-rejection lines are
  > `gating.ts`'s `REJECTION_LINES`. All of it is source, and done-when 8 below
  > forbids touching it. **The authorable prose surface is exactly four fields**
  > — `title`, `buffer[]`, `entities[].label`, `beats[].text` — which
  > `story-bible.md` now states as a table so no wave edits a source file
  > thinking it is content. Same file, same reason: there is no `content/story/`
  > directory despite `MergedPlan.md:120`'s tree, and none should be created.
- **`stage-schema.md` — do not write it.** `schema.ts` is the authority and is
  already densely commented at the exact points an author gets it wrong (the
  `allowedKeys`-absent-vs-empty distinction at line 402, the par floor at 441,
  the budget floor at 448). A prose mirror is a second authority that goes stale
  the first time a field changes — the same argument M4 used for refusing a Zod
  mirror of `EngineSnapshot`. The references get re-pointed at `schema.ts`
  and the checklist item is closed as **decided, not done**.

### 6. An editor re-save reformats hand-authored JSON, and that noise is expected

`draft.ts:134` exports `JSON.stringify(ordered, null, 2)` plus a trailing
newline. `docs/CHECKLIST.md:2270` already records what that does to the
hand-formatted fixtures: inline `{ "line": 0, "col": 0 }` becomes three lines —
"content and key order match exactly, whitespace does not."

So opening `act1-two-worlds` or `act1-four-directions` in the editor and saving
produces a whitespace diff **on top of** the semantic change, and the reviewer
of an M5 wave has to read a bigger diff than the change deserves. This is not a
bug to fix mid-milestone and not a reason to hand-edit the JSON instead: routing
the edit through the editor is the entire point of M5. It is called out here so
nobody spends a wave "fixing the exporter" to make a diff prettier.

## `par`, and what "at par" currently means

`schema.ts:441` refuses a par below the shipped solution's length ("par is
unreachable by the route the stage ships"), and `448` refuses a `keystrokes-over`
budget below it. So par has a hard floor and no ceiling. Three of the four
shipped stages sit exactly on that floor — Two Worlds 9/9, Word Power 8/8,
The Grammar Awakens 4/4 — and only Four Directions carries slack (par 3, a
two-key solution).

That means **"at par" today means "played the recorded solution keystroke for
keystroke,"** for all but one stage. M5 authors new pars and should decide this
rather than inherit it by accident; the recommendation is under open judgment
calls.

## File breakdown

### `docs/` — new

- **`curriculum.md`** — owns the reconciled table of acts, stages and skills,
  moved out of `CHECKLIST.md` (which then points at it). Adds the column fact 4
  needed and nothing had: which stage's `teachesKeys` claims each skill.
- **`story-bible.md`** — Act I's voice, the beat list keyed to acts and skills
  (never stage numbers), the Acts I–III escalation ceiling, the original-copy
  invariant.

### `content/stages/` — authored in the editor, not hand-edited

- **`act1-two-worlds.json`** — grows from seven fields: `allowedKeys` and
  `teachesKeys` for `i o O` and `Esc`, a solution that actually uses `o` or `O`,
  the "hello, world" beat, and a `lose` if the stage wants one. Its par moves.
- **`act1-four-directions.json`** — `teachesKeys` gains `gg` and counts, both
  already permitted. No mechanical change; a declaration.
- **`act1-word-power.json`** — `teachesKeys` gains `b`, `B`, `F` and `T` (four,
  per fact 4's Wave A correction). If the solution should demonstrate them, par
  moves and fact 2 applies.
- One of the three carries Act I's first **`startling: true`** beat.

`content/campaign.json` changes only if Act I gains or loses a stage — it is a
flat ordered list of four ids today, and the unlock chain reads its order.

### `apps/web/e2e/` — paired updates, never a separate wave

- **`shell.ts`** — the seeded save's `bestKeystrokes` literals.
- **`first-run.spec.ts`** — added at Wave B, and the omission fact 2's
  correction is about: `0/9 keys`, the solution key for key, `9 keys, par 9`, and
  the solution again in the 2x-display test.
- **`save-round-trip.spec.ts`** — the `ihello, <Esc>` route, both
  `N keys, par N` assertions, the recorded-progress object.
- **`difficulty-asymmetry.spec.ts`** — only if `act1-word-power`'s par, solution
  or budget moves.

  > **CORRECTED AT WAVE C — "never a separate wave" is right, but "every stage
  > wave carries its spec update" is not.** Wave C moved no par, solution, buffer
  > or budget, so not one literal in `shell.ts` or the three specs changed and
  > `pnpm test:e2e` was 6/6 before and after. The rule that survives is the one
  > fact 2 actually proves: a content change **may not be deferred past its own
  > wave**, because the gate reads Act I as literals. Whether a given wave owes
  > the specs an edit is a question about what it touched, and a wave that only
  > declares `teachesKeys` owes them nothing — the field is player-visible copy
  > (fact 4's Wave C correction) but sits outside every locator the suite uses.
- **new: `gentle.spec.ts`** — Gentle Mode suppresses Act I's startling beat and
  leaves the non-startling ones. The one test M4's suite could not write.

  > **AS SHIPPED AT WAVE D:** two tests over `act1-word-power`, comfort **seeded**
  > in a local `GENTLE` spread of `UNLOCKED_THROUGH_ACT1` rather than clicked in
  > the settings screen — `shell.ts` is imported by another spec and is not
  > edited. Both halves assert a positive string: the single `beat` slot in
  > `runner.tsx` means a suppressed beat leaves the *previous* one standing, so
  > the two runs read two different known strings at the same keystroke instead
  > of one run reading an absence. The one gap that leaves, stated rather than
  > hidden: `ComfortControls.onChange → setSettings → Runner` is still read by
  > nothing, since this spec seeds comfort instead of toggling it.

### `packages/game/src/schema.test.ts`

- The seven-field minimal case from fact 3 — **which already existed.** What
  Wave A actually added is its converse, that each of the seven is required; see
  fact 3's correction. Still the only source file M5 adds a test to, and it still
  landed in Wave A, before stage 1 was touched.

## Build order — four waves

1. **Wave A — the spine, and the proof moved.** Write `docs/curriculum.md`
   (table moved out of the checklist, skill→stage column added) and
   `docs/story-bible.md`. Re-point the four `stage-schema.md` references at
   `schema.ts` and close that item as decided. Add the seven-field case to
   `schema.test.ts`. **Done when:** no doc references a file that does not
   exist, the curriculum table has exactly one home, `pnpm test` green with the
   new case, and that case fails if `beats`/`lose`/`teachesKeys` stop defaulting.

   **Done, 2026-08-20.** Both docs exist and own their content; the checklist's
   copy of the table is gone and `curriculum.md` carries the per-skill Act I
   mapping the row was never measurable without. `stage-schema.md` is closed as
   decided — `MergedPlan.md` took a dated revision note, `CHECKLIST.md` and
   `HANDOFF.md` record the decision, and `PlanA.md` / `M2-PLAN.md` /
   `M4-PLAN.md` deliberately keep their mentions as the record of what was true
   when they were written. The done-when clause about the new case failing if the
   defaults go is satisfied by the case that was **already there**, which is
   fact 3's correction; the test this wave added covers the requiredness half
   instead, and both were mutation-checked. Three plan errors found and corrected
   inline: fact 3, fact 4's Word Power row, and fact 5's "win and lose lines".
   `pnpm test` 1729 green, `typecheck` clean, `validate:stages` 4/4, `demo` 4/4,
   `test:e2e` 6/6 (untouched — Wave A changes no content and no literal a spec
   reads).
2. **Wave B — stage 1, in the editor.** Open `act1-two-worlds`, author it up to
   the standard: modes and `Esc` declared, `o`/`O` demonstrated by the solution,
   a key gate, and the "hello, world" beat (procrastination — Act I's one named
   story beat, and it belongs to this stage's `i`). Paired: `shell.ts`'s seed
   and `save-round-trip.spec.ts`'s literals. **Done when:** completable in the
   app with real keystrokes at its new par, `validate:stages` green,
   `pnpm test:e2e` **green with the new numbers**, and the beat visibly fires in
   the runner.

   **Done, 2026-08-20.** Seven fields to ten, every one through the editor's
   panels: `allowedKeys ["ioO", "hello,", "later", "<Space>"]`,
   `teachesKeys ["ioO", "<Esc>"]`, par 9 → **18**, solution
   `ihello, <Esc>olater<Esc>O<Esc>`, win
   `buffer-equals ["hello, world", "", "later"]`, and the `hello-world` beat on
   `buffer-equals ["hello, world"]`. The export textarea's 735 bytes went to disk
   verbatim and the file re-opens to the identical 735. Three insert sessions and
   no motion at all: `i` writes the greeting, `o` opens the last line, `O` opens
   the blank between them — and `O` is the one of the pair a motionless stage
   cannot substitute for the other. No `lose`, deliberately: the first room in
   the game should not end on a typo, and `keystrokes-over` is enforced on
   `nomagic`. Gates: `test` 1729, `typecheck` clean, `validate:stages` 4/4,
   `demo` 4/4, `goldens:verify` zero changed bytes, **`test:e2e` 6/6 with the new
   numbers**, plus screenshots of the beat at 9/18 and the win at exactly par.
   Both new E2E assertions mutation-tested two ways each. Three plan errors
   corrected inline: fact 2's file list (above), fact 3's Wave A correction
   (above), and `pnpm demo` (under Testing).

   > **ONE THING THIS WAVE COULD NOT DO, and what stood in for it.** The browser
   > automation available here cannot synthesise a space keydown — it delivers
   > `event.key: ""`, which `keyTokenFor` correctly refuses — so the editor's
   > playtest could not be made to type `hello, ` and `arm as solution + par` was
   > out of reach. `solution` and `par` went in through the metadata panel, which
   > `play-pane.tsx`'s header already names as where an author edits them, and the
   > check arming would have run is `replayAtPresets` — which `recorder.ts`
   > documents as `validate:stages`'s own loop reached through the same public
   > API. So the 4/4 above IS that check rather than a substitute for it. The
   > playtest was still used for what it could reach, and earned its keep: `d`,
   > `x` and `w` each come back "You have not been given that key yet." at zero
   > keystrokes, which is the key gate verified in character.
3. **Wave C — stages 2 and 3, and Act I's curriculum row closed.** Declare `gg`
   and counts `1`–`9` on Four Directions, `b` `B` `F` `T` on Word Power (four,
   not two — fact 4's correction), through the editor.
   Paired spec updates only where a par or solution moved. **Done when:** every
   skill in Act I's curriculum row is claimed by some stage's `teachesKeys`, the
   mapping is written in `curriculum.md`, all three stages complete in the app,
   and the gate is green.

   **Done, 2026-08-21.** Four spec strings across two files, both through the
   editor's `teachesKeys` textarea, both round-tripped byte-identical from disk:
   `act1-four-directions` `["hjkl0^$", "G"]` → `["hjkl0^$", "gg", "G",
   "123456789"]` (1038 bytes out, 1038 back), `act1-word-power`
   `["ft", ";,", "weWE"]` → `["fFtT", ";,", "wbeWBE"]` (1602 / 1602). **No par,
   solution, buffer, entity or budget moved, so no paired spec update was needed
   and none was made** — the one wave of M5 that genuinely touches content alone,
   which fact 2 said could not exist and was right about for the reason it gave
   (a par change) rather than in general. Four Directions took fact 6's reformat
   (inline `{ "line": 0, "col": 0 }` and one-line arrays expanded) on top of its
   four-line semantic change; Word Power was already editor-formatted from M3 and
   its whole diff is 4 lines. Widened in place rather than appended, for
   convention 9's reason. Gates: `test` 1729, `typecheck` clean,
   `validate:stages` 4/4, `goldens:verify` zero changed bytes, **`test:e2e` 6/6
   unchanged**. Played in the app at `:set magic`: Four Directions `2 keys, par 3
   — 1 under · [*] clean run`, Word Power `8 keys, par 8 — exactly par · [*]
   clean run`, both with the four newly-declared skills exercised live first in a
   throwaway session — `3j` and `gg` on stage 2, `b` `B` `F` `T` on stage 3 —
   because a declaration nothing presses is the shape of hole fact 4 found. Two
   plan errors corrected inline (fact 4's "invisible … and always will be", and
   the `apps/web/e2e/` breakdown below) and three findings recorded as
   conventions 4, 9 and 10 in `docs/curriculum.md`.

   > **THE ONE THING WAVE C COULD NOT DO, same wall as Wave B.** Stage 1 is not
   > completable under this browser automation: a synthesised space keydown
   > arrives as `{key: "", code: "", length 0}` — measured again here with a
   > capture listener, so Wave B's finding reproduces exactly — and `keyTokenFor`
   > correctly refuses it, leaving `hello,world` un-spaced and the stage
   > unwinnable. So "all three stages complete in the app" is proved directly for
   > stages 2 and 3 only. Stage 1's half rests on Wave B's own session plus
   > `validate:stages`, which replays all three solutions through a real
   > `GameSession` at all three presets and asserts a win — the same substitution
   > Wave B recorded, and the reason its 4/4 is a check rather than a formality.
4. **Wave D — the first startling beat, and the gate that proves it.** Author one
   `startling: true` beat in Act I, restrained per the escalation ceiling —
   Acts I–III are "mechanical," so no fourth-wall break, no phantom cursor, and
   nothing that needs a renderer or engine feature that does not exist. Add
   `gentle.spec.ts`. Wrap up: the M5 block in `CHECKLIST.md`, `HANDOFF.md`, and
   this plan's own corrections. **Done when:** the E2E suite proves Gentle Mode
   suppresses a real shipped beat — closing the hole M4 recorded explicitly —
   and the full gate is green.

   > **NARROWED AT WAVE A.** The hole is not "no shipped stage authors a
   > `startling` beat" — `act2-grammar-awakens` has authored one since M2
   > (`aside-removed`, on reaching the exit). It is that the E2E suite plays only
   > the three Act I stages, none of which has one, so nothing in the suite is
   > ever suppressed. This wave's job does not change; only the sentence that
   > justifies it does. A cheaper route exists and is **rejected**: pointing a
   > spec at the Act II stage would prove the filter works without Act I ever
   > carrying a beat worth suppressing, and done-when 5 asks for the beat, not
   > just the coverage.

   > **DONE 2026-09-06.** `still-moving` on `act1-word-power`, `keystrokes-over: 5`,
   > **first** in the `beats` array — and that position is the one thing this plan
   > could not have predicted, because it is invisible until two beats share a
   > tick. `apps/web/e2e/gentle.spec.ts` is two tests, both asserting a positive
   > string in both directions rather than an absence, and it was mutation-tested
   > three ways because it passed on its first run. `pnpm test:e2e` 6/6 → 8/8.
   > Wave C's rule held again: this wave moved no par, solution, buffer, entity or
   > budget literal, so the six existing specs needed no edit — only a comment in
   > `first-run.spec.ts` whose claim the new spec falsified. The full record is in
   > `docs/CHECKLIST.md`'s Wave D block.

## Testing

`pnpm validate:stages` and `pnpm demo` already read every stage file, so they
are the first signal on any authoring change and they run in seconds.

> **CORRECTED AT WAVE B: `pnpm demo` reads no stage file at all.** `tools/demo.ts`
> drives four fixed engine scenes (`d2w`, `ci(`, `qa…q@a`, `:%s//g`) whose
> expected buffers come from the committed goldens; it never touches
> `content/stages/`, so no content change can turn it red or green.
> `pnpm validate:stages` is the whole of the first signal — and it is enough,
> because it replays every solution through a real `GameSession` at all three
> presets and asserts a win.
 Beyond
them, M5's testing is mostly **the gate it must not break**: `pnpm test:e2e`
green at the end of every wave, not the end of the milestone.

Two things M5 does not need. No new unit-test surface for content — a stage is
data, and `checkStage`/`rules.ts`/`scoring.ts` are already tested against
fixtures. And no goldens work: `pnpm goldens:verify` covers `vim-core`, which
M5 does not touch, so **zero changed bytes** is an invariant here rather than a
result to check.

One thing it does need, per the repo's own discipline: any new test that passes
on its first run gets mutation-tested. Wave A's seven-field case is the likely
candidate, and the mutation to try is deleting each `.default()` in turn.

## "M5 done when"

1. Act I's three stages are authored **through the editor**, and each one's
   `teachesKeys` claims a real skill from Act I's curriculum row.
2. `o`/`O` are demonstrated by a shipped solution, not merely permitted — the
   substantive hole fact 4 found.
3. Every skill in Act I's curriculum row is claimed by exactly one stage, and
   `docs/curriculum.md` records which.
4. Act I's named story beat ("hello, world") is authored, fires in the runner,
   and its text is original.
5. **One `startling: true` beat ships in Act I**, and `gentle.spec.ts` proves
   Gentle Mode suppresses it while the non-startling beats survive — the E2E
   hole M4 recorded rather than hid.
6. `docs/curriculum.md` and `docs/story-bible.md` exist and own their content;
   no document references `docs/stage-schema.md` as a file that will be written.
7. `pnpm typecheck` / `pnpm test` green repo-wide, `pnpm validate:stages` green,
   `pnpm demo` green for every shipped stage, `pnpm test:e2e` green **including
   the new Gentle Mode spec**, and `pnpm goldens:verify` zero changed bytes.
8. Nothing changed outside `content/stages/`, `apps/web/e2e/`, `docs/`, and the
   one test case in `packages/game/src/schema.test.ts`. No schema field, no
   engine change, no renderer change, no editor change.

**Explicitly NOT in M5:** `H`/`M`/`L`, still unconsumed since M1 — the camera
exists in front of the engine and teaching them is a stage in a later act, per
`M4-PLAN.md`'s own deferral. The horror escalation's mechanical effects (a buffer
that edits itself behind you, glyphs decaying on revisits, a stage where `Esc`
does not work) are engine and renderer features, not beats; a `startling` beat is
text with a trigger, and that is all Wave D authors. Acts II–VI stay M6.

## Open judgment calls

- **Does stage 1 grow, or does Act I gain a fourth stage?** Growing it is
  recommended: `o`/`O` belong with `i` in the mode-switching stage, and a fourth
  Act I stage changes the curriculum table, the unlock chain and the act
  structure to avoid one test fixture. Fact 3's test is the cheaper half of that
  trade. **Settled at Wave B: it grew.** `content/campaign.json` is untouched and
  Act I is still three stages.
- **Should the E2E specs stop hardcoding par and read it from content?** No, not
  in M5. The literals are why the specs read like a description of the game, and
  a spec that computes its own expectation from the file under test cannot fail
  when that file is wrong. Four literals per content change is the right price.
- **Zero-slack par, or a keystroke of room?** Recommendation: keep par on the
  solution's floor for a stage teaching a specific skill, so "at par" keeps
  meaning "played the intended route," and spend slack only where a stage has two
  legitimate routes of different lengths. Whichever way, it goes in
  `curriculum.md` as a convention rather than being re-decided per stage.
  **Settled at Wave B: zero slack**, and it is convention 4 in `curriculum.md`.
  Stage 1 sits on 18/18, which on an insert stage is a stronger claim than
  elsewhere — every character of the greeting is one of the eighteen.
- **Which stage carries the startling beat?** Left to Wave D deliberately, since
  it depends on what the authored prose in Waves B and C actually builds toward.
  The escalation ceiling binds it either way.

## Critical files

- `packages/game/src/schema.ts` — the stage authority. The par floor (441), the
  budget floor (448), `teachesKeys ⊆ allowedKeys` (415), and the
  absent-vs-empty `allowedKeys` rule (402) are the four rules M5 authors against.
- `apps/editor/src/{metadata,entities,conditions}-panel.tsx` — the authoring
  surface, verified complete in fact 1. If a wave finds a missing field, that is
  a plan error, not editor work: stop and re-plan.
- `apps/editor/src/files.ts` / `draft.ts` — open, read, export. `draft.ts:134`
  is the reformat in fact 6.
- `apps/web/e2e/shell.ts` + the three specs — the gate, and the literals fact 2
  is about.
- `content/campaign.json` — the ordered stage list the unlock chain reads.
- `docs/curriculum.md` — the curriculum table, moved there by Wave A, plus the
  per-skill Act I mapping and the authoring conventions. `docs/story-bible.md`
  is its other half: voice, beats, the escalation ceiling, and which four fields
  are prose at all.
