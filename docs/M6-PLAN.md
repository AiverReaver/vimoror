# M6 — Acts II–VI, build plan

`MergedPlan.md:273` gives M6 one line — "Acts II–VI authored; placement
skill-check; free-play rooms" — and `docs/CHECKLIST.md` gives it four unchecked
bullets. Every milestone after M0 "needs its own plan before it starts." This
doc is that decomposition, the same shape as `docs/M1-PLAN.md` through
`M5-PLAN.md`.

M6 delivers **the rest of the game as authored content**: ten new stages across
Acts II–VI, the six named story beats M5 left unwritten, an ending, a placement
check for returning players, and free-play rooms. It is the largest milestone by
far, and most of it is still content authored in the editor the way M5 did it.

**M6 is not "content, not rules" the way M5 was, and that is the first thing
this plan establishes.** M5 could author Act I without touching code because
every Act I beat could be written as text with a trigger, using a condition that
already existed. Measured against source, **four of M6's six beats cannot be
expressed with today's four condition kinds**, Act VI names two keys the engine
does not have, and the hint layer gives wrong advice on exactly the stages that
teach undo and macros. So M6 opens with two code waves that pay those debts,
kept as small as the content actually needs, and only then authors.

## Ten facts verified against source, not trusted from the plan docs

Measured 2026-09-25 against `fbfedd3`. Three of these change what M6 is.

### 1. The curriculum table has fourteen rows, not thirteen — so M6 authors ten stages

`docs/curriculum.md`'s heading says "13 stages in 6 acts." Its table lists
**1, 2, 3 · 4, 5, 6, 7, 8 · 9, 11 · 12a · 10, 12b · 13**, which is fourteen,
because stage 12 was split into 12a/12b *and* `:w` became stage 13. Four ship
(`act1-*` ×3, `act2-grammar-awakens`), so **M6 authors ten**:

| Act | New stages | Skills |
|---|---|---|
| II | 4 First Blood · 6 Change & Build · 7 Inventory · 8 Precision Objects | `x X r u <C-r>` · `c C s S a I A R` · `y p P`, registers · text objects, `%` |
| III | 9 The Echo · 11 Automation | `.` · `q @ @@`, marks, `<C-o> <C-i>` |
| IV | 12a (untitled) | `/ ? n N * #` |
| V | 10 Paint Mode · 12b (untitled) | `v V <C-v>` · `:s`, ranges, `:g` `:v` |
| VI | 13 The File, Saved | `:w`, `ZZ` / `ZQ` (see fact 3 for "buffers") |

Wave C corrects the heading. Two stages have no title yet; titles are content
and go to the waves that author those stages.

### 2. The engine covers Acts II–V, with two divergences a stage must not teach

Every key in Acts II–V is dispatched in `vim-core` (`state.ts:646-1009`,
`textobjects.ts:67-88`, `excmd.ts:146-150`, `subst.ts`). What diverges from real
Vim, and would break "muscle memory transfers" if a solution taught it:

- **Counted undo and redo are ignored.** `doUndo`/`doRedo` take no count
  (`state.ts:2860`, `2896`), so `3u` undoes once. Stage 4 teaches `u`.
- **The two text-object bugs from the 2026-08-18 triage are still open.**
  `aw`/`aW` aborts where Vim succeeds on crossing onto an empty line
  (`textobjects.ts:138`), and `ip` takes **no count at all** — worse than the
  clamp `HANDOFF.md` recorded: `paragraphObject` (`:427-446`) has no count
  parameter and the caller passes none (`:75`). Stage 8 teaches text objects.
- **Blockwise put does not square ragged blocks.** `RegisterValue` carries no
  width (`types.ts:53-56`) and `putBlockwise` (`put.ts:79-95`) inserts rows as
  stored. A rectangular `<C-v>` yank round-trips; a `$`-block put does not match
  Vim. Stage 10 teaches `<C-v>`.
- `:s` supports only the `g` and `c` flags (`subst.ts:57-65`); anything else is
  silently ignored. Enough for 12b.

`validate:stages` replays a solution through `GameSession`, never against real
Vim, so **nothing today would catch a stage whose shipped route exercises one of
these.** Wave A fixes the first two, because they sit on routes Act II will
teach; the blockwise gap is a constraint on stage 10's authoring instead.

**Wave A (done 2026-09-25) fixed counted undo/redo and both text-object bugs,
and its fuzz pass found more divergences that stage authors must route around.**
All of them were present at `fbfedd3`, and the minimized cases are in
`HANDOFF.md`'s triage section:
- `{count}g-`/`g+` past the oldest or newest change is a no-op here, where Vim
  clamps. This matters if Act III's undo boss ever teaches `g-`.
- Any text object in charwise visual mode stays charwise, where Vim forces
  linewise. A stage 8 or 10 route must not use `v` + `ip`.
- A second `ip` on a multi-line selection does not extend it.
- `{count}_` from the last line and `{count}gE` past the buffer start are both
  wrong.
- A counted `iw`/`iW` whose walk fails near the buffer end under-delivers
  instead of aborting.

### 3. Act VI names two keys the engine does not have, and a feature the game should not add

- **`ZZ` and `ZQ` do not exist.** There is no `Z` case; it falls to
  `reject(..., 'unknown-key')` at `state.ts:1007`.
- **`:w` and `:q` are events, not behaviour** (`state.ts:2851-2854`), emitting
  `BufferSaved` / `QuitRequested`. The session passes both through without
  recording them (`session.ts:213-214`); the runner shows `written.` for `:w`
  and leaves the stage on `:q` (`runner.tsx:416`, `444-447`).
- **There is one buffer.** `EditorState.lines` is a single field
  (`state.ts:128`); `:e`, `:bn`, `:ls`, `:wq`, `:x` are all `unknown-command`.

(**`ZZ`/`ZQ` exist as of Wave A**: `ZZ` emits `BufferSaved` then
`QuitRequested`, and `ZQ` emits `QuitRequested {force: true}`. Their
`CommandResolved` shapes are `ZZ`/`ZQ`. Nothing in `apps/` changed, so the
runner still treats them exactly as it treats `:w`/`:q`.)

The curriculum row's "buffers" should be **dropped, not built.** A buffer list
is real engine work for a skill the story contradicts: the Acts IV–VI reveal is
"every 'different' buffer was the same file at different points in undo
history" (`story-bible.md`). One file is the premise. Act VI teaches `:w`, `ZZ`
and `ZQ`; Wave A adds the two missing keys.

### 4. A condition can see five things, and four beats need a sixth

`RuleContext` is `{lines, cursor, entities, keystrokes, reached}` and nothing
else (`rules.ts:23-32`, built at `session.ts:294-300`). The session holds no
command history and no save flag, and does not pass through mode, registers or
undo position. Against the six unwritten beats:

| Beat | Expressible today? |
|---|---|
| "the word that isn't wrong" (II, `c`) | **yes**: a `buffer-equals` win that leaves the "wrong" words in place, plus a budget |
| "the undo boss" (III, win by pressing `<C-r>`) | **no**: the redone buffer can also be retyped |
| "the macro that isn't yours" (III, `q`/`@`) | **no**: nothing sees a macro run |
| "someone else's handwriting" (IV, `/`) | **yes**: `cursor-on` an entity you only reach by search |
| "rewriting the sentence" (V, `:s` with `/c`) | **half**: a selective `buffer-equals` makes a blunt `:%s/` unwinnable, but nothing can *answer* it |
| "the file, saved" (VI, `:w`) | **no**: `BufferSaved` leaves no trace a rule reads |

**One new kind covers all four gaps**: a condition true on the tick whose
resolved command's `shape` matches an authored pattern. A resolved command's
`shape` is its keys with digits replaced by `{count}` (`engine.ts:447-449`), so
`<C-r>`, `@a` and `:w<CR>` are all visible shapes. Because `win` requires ALL
its conditions (`rules.ts:68`), `[buffer-equals X, command-used "<C-r>"]` means
"reached X, and reached it by redo", which is exactly the undo boss.
**[M6 Wave D correction: this solved the WIN, not the BEAT — `the-undo-boss`
is a beat, and a beat's own `on` still took one condition until Wave D's
all-of trigger. See `docs/CHECKLIST.md`'s Wave D block.]**

What it touches, measured by grepping every exhaustive switch over
`Condition['kind']`:
- `schema.ts:170-176`, the union. The won-at-spawn check at `:395` already
  treats an unknown kind as "not yet".
- `rules.ts:41-53`, which has no default branch, so a new kind is a compile
  error until it is handled.
- `session.ts:294-300`, which must pass the tick's command into the rule context.
- `runner.tsx:83-94`, `lossLine`.
- `draft.ts:282-291` and `449-459`, the hand-listed `CONDITION_KINDS` and
  `blankCondition`.
- `conditions-panel.tsx:68-96`, a field editor.

Six files, and the compile guards find all but the last. `difficulty.ts` and
`validate-stages.ts` need nothing.

**Corrected at Wave B (done 2026-09-25): it matches `keys`, not `shape`.**
Measured: `shapeOf` rewrites digits inside ex and search text too, so
`:s/1/2/g<CR>` shapes to `:s/{count}/{count}/g<CR>` and an author's literal
pattern would never fire. `keys` is also the only notation an author sees. Two
more rules the paragraph above did not anticipate:

- **A command that failed does not count**, or a `<C-r>` with nothing to redo
  would win the undo boss after a retype.
- **Which failure is a command's own had to be measured.** Core's
  `InvalidCommand.keys` is the typed keys for most commands, but not for an
  empty put (`""p`) or for any visual command. And a replay surfaces its body's
  failures under the body's keys. `session.ts` compares keys only for replays
  and ex commands.

`docs/CHECKLIST.md`'s Wave B block has the three rounds this took.

**A resolved command is coarser than a keystroke, and that bounds the `/c`
beat.** A `:s///c` confirm session is not at rest (`engine.ts:420-427`), so
`:s/x/y/gc<CR>yny` resolves as **one** command, and its shape carries every
answer. "Instance by instance" is therefore one tick, not several. A pattern
can still tell `:%s/…/g` from `:s/…/c`, and that is all the beat needs.

### 5. Hints give wrong advice on undo and macro routes

`hints.ts:100-105` matches live state against the recorded route on **buffer
and cursor only**, and tier 1 takes the **last** match. Both measured:

- **An undo route**: for `x u <C-r>`, the state after `u` equals spawn, so at
  spawn the hint is `<C-r>`, which fails with `nothing-to-redo`.
- **A macro route**: `qa` and `q` change neither buffer nor cursor, so the
  last-match rule skips past the recording and can hint `@a` to a player who
  has recorded nothing.

Stage 4 (`u`/`<C-r>`), stage 11 (`q`/`@`) and the undo boss all ship routes of
exactly this shape, and on `verymagic` a hint is recomputed after every key
(`runner.tsx:442`). Wave B makes the matched state carry what these routes
change: the undo tree's position, and whether a recording is live.

**Corrected at Wave B (done): the root cause is wider, and the fix replays
instead.** Last-match skips EVERY command that changes neither buffer nor
cursor. Undo and recording are two of them; `yy` (stage 7), `ma` (stage 11) and
a final `:w<CR>` (stage 13) are three more. The last one reads as "solved" to a
player who has not saved.

Carrying more state would have fixed only the two cases above. Instead, a
candidate is accepted only if the rest of the route replays identically through
`step()` from the player's full `EditorState`. The replay must land on the same
lines and cursor, fail exactly where the solution failed, and come to rest.
`hintFor` takes an `EditorState` now.

### 6. A clean run is unreachable on the stages that teach undo

`clean` requires `undos === 0` (`scoring.ts:98`), and `<C-r>`, `u`, `g-`, `g+`
all count (`scoring.ts:72`). So on stage 4 and the undo boss, **playing the
stage's own taught route can never be a clean run.** A flag that is unreachable
on the room that teaches the key grades the player for doing the lesson, which
is the judgmental copy `story-bible.md` forbids. Wave B's fix: an undo does not
break a clean run on a stage whose `teachesKeys` declares that undo key. That is
one read of a field the stage already has, not a new field.

**As built (Wave B, done):** `isExemptUndo` checks every token of the undo's
base shape, with the count and register prefix stripped, against the expanded
`teachesKeys`. An exempt undo is not counted in `undos` at all, so there is no
new snapshot field. The honest cost is that a genuine recovery `u` is exempt on
such a stage too.

### 7. Gating is per keystroke and mode-blind, so ex and search stages are nearly ungated

`step()` checks the policy before dispatch in every mode (`state.ts:543`),
including command-line text, `/` text, insert typing, confirm answers, and the
inner keys of `@` and `:normal`. `ALWAYS_ALLOWED` is `<Esc>` alone
(`schema.ts:88`); `<CR>` and `<BS>` are not in it. **No shipped stage permits
`:`.** So:

- Any stage that uses the command line must permit `:`, `<CR>` and every
  character its commands contain. For Acts IV–V, whose routes are search
  patterns and `:s` bodies, that is effectively `{printable}`, and the gate then
  locks nothing. Curriculum convention 7 already records the letter-typing case;
  this is the same ceiling for the command line.
- Permitting `:` also permits `:q`, which leaves the stage (`runner.tsx:444`).
  That is fine, since leaving is always allowed, but it means an ex-command
  stage cannot trap the player on the command line.
- A mid-stage `:set <difficulty>` is refused (`runner.tsx:410-414`), so an
  ungated stage still cannot change its own dial.
- `"a` is two keystrokes (`"`, `a`); `<C-r>`, `<C-v>`, `<C-o>` are one token
  each (`keys.ts:77-120`).

Also: `gating.ts:11` says core's `InvalidReason` union is "16 members wide". It
is 17 (`types.ts:61-91`), and `REJECTION_LINES` maps all 17. M5 found this and
left it for "whoever next edits that file". Wave B is that edit.

### 8. Inserting stage 4 re-locks every returning player's Act II — by design

`unlockedIds` (`progression.ts:35-46`) walks `content/campaign.json` in order
and **stops at the first stage not completed.** The comment at `:39-42` names
this exact case, and `progression.test.ts:41-43` pins it. So First Blood
inserted before `act2-grammar-awakens` shows a finished Grammar Awakens as
locked, `[-] locked · par 4 · best N`, because `!open` is checked before `done`
(`select-screen.tsx:102-108`). There is no save migration: `SCHEMA_VERSION = 1`
is a literal and a mismatch orphans the save (`save.ts:53`, `200-229`).

Two further measured edges:
- **A mid-stage snapshot survives a content change and is judged against the
  new stage.** `GameSession.restore` checks only the id (`session.ts:257-259`)
  and restores the old buffer, entities, tallies and fired beats, re-deriving
  only the key policy. Any M6 edit to a shipped stage's buffer can resume a
  save into a state the new win condition never expected.
- **`:play <id>` does not check the lock** (`app.tsx:172-174`).

Nothing in the repo deploys `apps/web` (`.github/workflows/` holds `ci.yml`
only), so no real player has a save to break. That makes re-locking acceptable
now and makes fact 10's progression change free to take.

### 9. The game has no ending

When the last campaign stage is won, `onNext` is `undefined` (`app.tsx:238`,
`249-251`), the next-stage button hides (`runner.tsx:548-552`), and the player
gets retry or leave. A decided session is frozen: `feed` returns `[]`
(`session.ts:202`), and the runner's key handler stands down
(`runner.tsx:41-44`). Nothing in `apps/web/src` matches "credit". So Act VI's
"the file stays editable after the credits" is net-new app code: an end screen,
plus a post-win mode where the buffer still takes keys. It is the one M6
deliverable that is neither content nor a debt.

### 10. The director exists, is tested, and has no caller

`VimEngine.director` (`engine.ts:243-296`) offers `injectEdit`,
`injectUndoEntry` ("edits you didn't make") and `rewriteRegister`. Its
determinism under replay is tested (`session.test.ts:487-489`, `553-558`). **No
game or web code calls it**, nothing schedules it from a beat, and render's
`glitch` is "unused until M2's director wires it up" (`render/src/types.ts:8`).
Every horror-escalation technique in `story-bible.md` needs a caller, and **no
milestone owns building one**. M2 said it "arrives with the horror layer at
M4"; M4 did not build it and M6 is not scoped to.

This plan does not absorb it. M6 beats stay text with a trigger, exactly as
M5's did, and the horror layer is proposed as **M7** under open judgment calls.
The one beat whose premise cannot be approximated without it, "the macro that
isn't yours" (a register that is already dirty when you arrive), is recorded
under the same heading.

## The hardcoded consumers — measured before any stage moves

M5's biggest lesson was that its file lists were short, so this list was
grepped rather than recalled:

- **Campaign shape:** `apps/web/src/select-screen.test.ts:20-24` pins the exact
  grouping `[1, [three ids]], [2, ['act2-grammar-awakens']]`, so it breaks on the
  first manifest change. `save-round-trip.spec.ts:210` expects Grammar Awakens
  disabled after two wins, which still holds with stage 4 inserted.
  `first-run.spec.ts:95-97,135-138` covers Act I lock state only.
- **`act2-grammar-awakens`'s content** is read by:
  - `hints.test.ts:26-29,62,86`, the steps `['di(', 'G']`
  - `session.test.ts:73`, `249-270`, `367-368`, `399-404`, `636-675`
  - `apps/editor/src/recorder.test.ts:27-136`, `249`: `di(G` gives par 4, and
    **`x` must be rejected**
  - `draft.test.ts:179`
- **Button-name locators match substrings.** A new title containing "Two
  Worlds", "Four Directions", "Word Power" or "Grammar Awakens" makes a
  strict-mode locator ambiguous.
- **Swept automatically, so a new stage is covered with no test edit:**
  - `schema.test.ts:338-373` (parses, replays with no key rejected)
  - `session.test.ts:40-50` (wins at or under par)
  - `draft.test.ts:42-59` (byte round trip, including key order)
  - `campaign.test.ts:23-63` (manifest and directory agree, acts never go
    backwards)
  - `validate-stages.ts` (a win at all three presets)

The `recorder.test.ts` line is the one that bites. The spaced-repetition rule
(below) says stage 5 should permit stage 4's `x`, and that test uses `x` as its
known-locked key. Wave C moves that test to a key no Act II stage permits.

## File breakdown

### `packages/vim-core/` — Wave A only

- `state.ts` / `undo.ts` — counted `u` and `<C-r>`; `ZZ` (emit `BufferSaved`
  then `QuitRequested`, as `:x` would) and `ZQ` (`QuitRequested` with
  `force: true`).
- `textobjects.ts` — `aw`/`aW` across an empty line; a counted `ip`.
- Goldens for every fix, generated against Vim 9.1. **`ZZ`/`ZQ` are almost
  certainly ungoldenable** — the oracle Vim exits — which is the `H M L`
  situation; they get unit tests on the emitted events instead, and that is
  recorded rather than discovered mid-wave.

### `packages/game/` and `tools/` — Wave B only

- `schema.ts` / `rules.ts` / `session.ts` — the one new condition kind (fact 4).
  Working name `command-used { pattern }`: a regular expression source, compiled
  and rejected at parse time if invalid, tested against the tick's resolved
  `shape`. It fires only on the tick the command resolves, never at spawn.
- `hints.ts` — the matched state carries undo position and recording state
  (fact 5).
- `scoring.ts` — the clean-run exemption for a stage that teaches undo (fact 6).
- `gating.ts:11` — 16 → 17.
- `tools/validate-stages.ts` — the spaced-repetition check below. As built, the
  rule lives in a new pure `tools/spaced-repetition.ts` with its own test,
  because `validate-stages.ts` calls `process.exit` and cannot be imported.

### `apps/web/` and `apps/editor/` — Waves B, F, G

- Wave B: `runner.tsx`'s `lossLine`, plus `draft.ts` and
  `conditions-panel.tsx`, for the new kind.
- Wave F: the end screen and the post-win editable buffer (fact 9), and
  whatever `ZZ` needs from the runner. Today `QuitRequested` leaves the stage,
  and on the final stage it has to end the game instead.
- Wave G: progression and select-screen changes for placement.

### `content/` — Waves C–G, authored in the editor

Ten stage files, `campaign.json` growing in act order (4 inserted before 5),
each new file exported through `readDraft` → `exportStage` so `draft.test.ts`'s
key-order round trip holds. Where the recorder cannot type a space under browser
automation (M5 Waves B and C), the headless route M5 Wave D proved
byte-identical stands in.

## Spaced repetition, made measurable

`CHECKLIST.md`'s M6 bullet says every later stage "silently requires earlier
motions." Like M5's curriculum row, that is a claim until it is measured. The
cheapest measurement: **`validate:stages` fails a stage from Act II on whose
shipped solution presses no key that some earlier campaign stage's
`teachesKeys` declares.** It is a check on data the stage already carries, and
it runs in the existing gate. Measured against today's corpus it already passes:
`act2-grammar-awakens`'s `di(G` presses `G`, which Four Directions teaches.

It checks "requires", not "permits". Requiring that `allowedKeys` be a superset
of all earlier taught keys would force every ex stage to `{printable}` and
every letter-typing stage wide open, which is fact 7's ceiling turned into a
rule.

**As built (Wave B, done):** check 4 of `validate:stages`, in
`content/campaign.json` order. Two things the paragraph above did not foresee:

- **Count digits fold to one `{count}` token first.** Four Directions teaches
  `1`–`9`, so otherwise `9x` would satisfy the rule on its count alone.
- **`<Esc>` is taught by stage 1 and pressed by every insert route**, so any
  later insert stage passes on it alone. Whether to exclude it is a pedagogy
  call, left open.

## Build order — seven waves

Every wave ends with the full gate green: `pnpm typecheck`, `pnpm test`,
`pnpm validate:stages`, `pnpm goldens:verify`, `pnpm test:e2e`. `goldens:verify`
is **zero changed bytes** everywhere except Wave A, where the change is only
new cases added.

1. **Wave A — the engine debts Acts II and VI rest on.** Counted `u`/`<C-r>`,
   `aw` across an empty line, counted `ip`, `ZZ`/`ZQ`. `vim-core` only.
   **Done when:** each fix has goldens that fail without it (mutation-checked),
   `ZZ`/`ZQ` have event-level unit tests, the fuzz mismatch count at seed 1 is
   re-measured and recorded (it should fall, and a rise means a fix broke
   something), and no file outside `packages/vim-core/`, `tools/goldens/cases/`,
   `tools/goldens/goldens/` and `docs/` changed. (The original line omitted the
   two goldens directories, which the goldens cannot avoid.)
   **Done 2026-09-25.** 41 goldens and 15 unit tests were added; seed 1 went
   **1785 → 1537** (the baseline was re-measured, since the older figure of 1828
   had drifted). The 4 newly failing ids each trace to a pre-existing bug that
   a correct fix unmasked, and none to a regression. The record is in
   `CHECKLIST.md`.
2. **Wave B — the game-layer debts.** The new condition kind end to end
   (schema, rules, session, runner, editor), hints on undo and macro routes,
   the clean-run exemption, the spaced-repetition check, and the `gating.ts`
   comment. First verify the shapes the kind will match, `qa…q`, `@a` and
   `:w<CR>`, by resolving them in a test rather than assuming them from
   `engine.ts:447`. **Done when:** a fixture stage can be won only by `<C-r>`,
   the editor authors the new kind round-trip, a hint at spawn on an `x u <C-r>`
   route is `x`, `validate:stages` rejects a fixture that requires no earlier
   skill, and all four existing stages pass unchanged.
   **Done 2026-09-25**, every clause verified independently. Four deviations,
   each measured:
   - the kind matches `keys`, not `shape` (fact 4);
   - hints replay the full state, not two more fields (fact 5);
   - count digits fold in the spaced-repetition check;
   - a counted overshoot, which Wave A made fail, does not satisfy
     `command-used`.

   The editor was also checked in the browser. Gate with Wave A: 1855 tests,
   1200 goldens unchanged, E2E 8/8.
3. **Wave C — Act II.** Stages 4, 6, 7 and 8, and "the word that isn't wrong"
   on 6 (`c`). Insert 4 before 5 in `campaign.json`. Stage 5 gains stage 4's
   keys in `allowedKeys`, and `recorder.test.ts`'s locked key moves. Update
   `select-screen.test.ts:20-24`. Correct curriculum's "13 stages" heading and
   settle convention 6 (stage 5's `i(`, see open calls). **Done when:**
   curriculum's per-skill table has an Act II section with every row covered,
   all five Act II stages complete in the app, and the gate is green.
   **Done 2026-09-26.** Six content deviations from this paragraph, each
   measured:
   - **Stage 5 also gained and declares `D`**, not only stage 4's five keys, so
     its row in the per-skill table reads *covered* rather than merely
     "permitted, undeclared" — a one-key addition beyond what this bullet
     specified, with no route change.
   - **`recorder.test.ts`'s locked key moved to `<C-v>`, not merely "moved".**
     `x` was the plan's own example of the key stage 5 would newly permit; the
     replacement had to be a key no *Act II* stage permits at all, which ruled
     out reusing another Act I key already spoken for elsewhere. `<C-v>` fits
     and is unclaimed campaign-wide (no Act II stage teaches Paint Mode's key).
   - **Convention 6 settled as recommended, not renegotiated**: stage 5's route
     stays `di(G`; the table now states plainly that a text object may be the
     motion inside "operator + motion" one stage before its own family, rather
     than continuing to record the divergence as open.
   - **Par optimality is not asserted from having been hand-played once — it is
     measured**, by `par-search.ts` (a uniform-cost search over `vim-core`'s
     pure `step()`; a scratch script during the wave, landed after it as
     `tools/par-search.ts`), and it is what found three of the four
     content bypasses this wave closed before the stage files were frozen (a
     fourth needed the same search widened to 2M states). This bullet's own
     "Done when" said nothing about optimality; `docs/CHECKLIST.md`'s Wave C
     block has the four bypasses and how each was found.
   - **Inventory ships without `u`.** On an earlier revision, permitting it
     (consistent with "Stage 5 gains stage 4's keys" as a pattern) let a
     search find an 11-key paste-yank-undo win against the intended 14. The
     shipped layout's reversed target order defeats that witness, but no
     exhaustive search with `u` was run, and the stage does not teach undo,
     so it stays locked; a mistaken put costs a retry, as on Two Worlds.
   - **The First Blood hint ceiling is accepted, not fixed.** The shipped route
     plays a `u`/`<C-r>` round trip that `hints.ts`'s last-match rule will never
     recommend (the state after the redo equals the state before the undo), so
     a player who skips the round trip finishes 2 under par with correct hints
     throughout. Filed as found-and-not-fixed rather than reworked, because
     `<C-r>` is deliberately reserved as a WIN condition for Act III's undo
     boss and the round trip is how stage 4 teaches it without pre-empting that
     boss.
   Gate: 1855 → 1871 tests (35 files), `validate:stages` 8/8, goldens 1200
   unchanged, E2E 8/8.
4. **Wave D — Act III.** Stages 9 and 11; "the undo boss" (win on
   `<C-r>`, per fact 4) and "the macro that isn't yours" (the restrained
   version: fire on the macro's run, no pre-seeded register). **Done when:**
   Act III's rows are covered, the undo boss is **unwinnable without `<C-r>`**
   (a unit test plays the retype route and asserts no win), and hints on both
   stages are verified in the app rather than only in tests.
   **Done 2026-09-26.** Designed and adversarially verified over four rounds
   (`docs/CHECKLIST.md`'s Wave D block has the round-by-round record). Five
   deviations from this paragraph, the first a code change and the rest content:
   - **A one-condition beat trigger could not say "this redo, and the buffer is
     final", so the user approved (asked mid-wave) letting a beat's `on` be an
     ALL-OF array, exactly as `win` already is.** `schema.ts` gains
     `beatTriggerSchema` (`beatConditions`, a canonical-form rule: a one-element
     array is never written, `min(2)`), `rules.ts` extracts
     `allConditionsHold` for both `win` and a beat, `session.ts`'s beat check
     calls it, and the editor (`draft.ts`'s `triggerConditions`/
     `triggerFromConditions`, `conditions-panel.tsx`) authors it through the
     same `ConditionList` `win` already uses. This is the one place Wave D
     touched code, not content — see the `Testing` section's note below.
   - **`k` is permitted on both stages, taught by neither** — pure recovery. The
     Echo has no other way back onto an overshot line once `u`/`<C-r>` only
     jump to an earlier edit's own site; Automation has no way to recover a
     late-set mark from a collapsed jumplist without it. A stage that permits
     no undo or backward motion must still never strand navigation (curriculum
     convention 15).
   - **The Echo re-declares `u`/`<C-r>` in `teachesKeys`**, First Blood's own
     keys, so its own taught route stays clean-reachable under the exemption
     `isExemptUndo` reads (`scoring.ts`) — the same rule Wave C's stage 4
     needed for itself, now needed a second time by the stage that WINS on a
     redo.
   - **Automation's gate carries no count digit `1`–`9`.** A counted replay
     (`3@@`) folds the macro's four applications below par; the fix was
     removing the digits, not locking `@`, since `@` is the stage's own lesson.
   - **The shipped Automation route is a reordering the round-2 bypass hunter's
     own exhaustive search (which started AFTER the recording closed) could not
     see**, found by the round-2 engine/gate/hints lens instead: opening the
     recording on line 0 with the body's `j` folded into it, rather than a
     separate leading `j`, saves one key. Adopted as the shipped 24-key route
     after a targeted search over the whole reordering class found nothing
     cheaper.
   Gate: 1882 → 1895 tests (35 files: +13 — the Wave D unit test this bullet's
   done-line names, plus the dynamic per-stage sweeps picking up two new stage
   files), `validate:stages` **10/10**, goldens 1200 unchanged, E2E 8/8. (1882,
   not 1871, is the correct baseline here: the all-of trigger code change above
   was gated on its own first, `docs/CHECKLIST.md`'s Wave D block has that
   1871 → 1882 arithmetic.)
5. **Wave E — Acts IV and V.** Stages 12a, 10 and 12b; "someone else's
   handwriting" and "rewriting the sentence". Stage 10's `<C-v>` route avoids
   `$`-blocks under `p` (fact 2). 12b's win is a selective `buffer-equals`, so a
   blunt `:%s/…/g` cannot win; a non-startling beat on a `command-used` pattern
   for `:%s` names it as false, in the voice rules' terms, without naming a
   key. **Done when:** rows covered, the blunt route is measured unwinnable,
   and both untitled stages have titles.
   **Done 2026-11-07.** 12a is `act4-handwriting` "Other Hands", 10 is
   `act5-paint-mode`, 12b is `act5-rewrite` "The Same Sentence".
   `docs/CHECKLIST.md`'s Wave E block has the measurements. Four deviations:
   - **`rewriting-the-sentence` fires on the blunt result's BUFFER, not on a
     `command-used "^:%s"` pattern.** A context-selective `:%s` is a correct
     route, and `:g/^/s…` is as blunt as `:%s`. Only the buffer tells them
     apart.
   - **Paint Mode toggles with `~`, not visual `u`.** Lowercasing does nothing
     to lowercase text, so `VGu` beat every `v` route. Toggling punishes
     selecting too much.
   - **`tools/par-search.ts` types `/`, `?` and `:` lines as single moves**,
     and a bug that change exposed is fixed: it returned the first goal
     GENERATED, which a multi-key move can make more expensive than a
     one-key route found later.
   - **12b's par rests on a hand argument.** With the fix in place its local
     searches truncate (lower bounds 5 and 6), and the CHECKLIST block writes
     the argument out.
   Gate: 2103 → 2123 tests, `validate:stages` 13/13, E2E 8/8, goldens
   unchanged.
6. **Wave F — Act VI and the ending.** Stage 13 and "the file, saved": win on
   `:w`, `ZZ` ends the game, `ZQ` leaves without saving, which is Act VI's "real
   Vim choice". Then the end screen, and the buffer still editable after it.
   **Done when:** a new E2E spec seeds a save through stage 12b, plays 13, sees
   the end screen, and types into the buffer after it. That spec is the first
   in the suite past Act I.
7. **Wave G — placement, free-play, wrap-up.** The placement check and the
   free-play rooms (open calls below settle their shape), the M6 block in
   `CHECKLIST.md`, `HANDOFF.md`, and this plan's corrections. **Done when:** a
   fresh save can skip Act II by winning its check, every free-play room is in
   the campaign and passes the gate, and "M6 done when" is swept item by item.

Waves A and B are independent of each other and could run in parallel. C
through F each need B, and G needs F.

## Testing

`pnpm validate:stages` is the first signal on every content wave, as in M5, and
M6 widens it with the spaced-repetition check. Per the repo's rule, **any new
test that passes on its first run is mutation-tested**. The likely candidates
are Wave B's "unwinnable without `<C-r>`" case (mutate: drop the `command-used`
condition from the fixture's `win`) and Wave A's goldens (mutate: revert the
fix).

New unit surface is confined to Waves A and B. Content waves add no unit tests
beyond the one Wave D names, because the sweeps in the hardcoded-consumers
section already pick up every new file.

**Honest correction: Wave D was not purely a content wave.** Its one code
deviation — a beat's trigger gaining the all-of shape `win` already had — came
with its own new unit surface, same as Waves A and B: `schema.ts` +3,
`session.ts` +2, `draft.ts` +6, all mutation-checked (`docs/CHECKLIST.md`'s
Wave D block). Those were gated in on their own before any Act III content
existed. The retype-route test this section's first paragraph names is the
only unit test Act III's *content* adds; it, too, is mutation-checked, against
the shipped file rather than a fixture copy.

## "M6 done when"

1. Ten new stages ship, and every row of `docs/curriculum.md`'s table (fourteen
   stages, heading corrected) reads *covered* in a per-skill table, as Act I
   does.
2. All six remaining named beats are authored, each text with a trigger, and
   each original.
3. Every stage from Act II on passes the spaced-repetition check in
   `validate:stages`.
4. No shipped route exercises a known engine divergence. Counted undo, `aw`
   across empty lines and counted `ip` are fixed and goldened; blockwise-put
   width is avoided and recorded.
5. Hints are correct on undo and macro routes, and a clean run is reachable on
   every stage by its own taught route.
6. The game has an ending, the buffer stays editable after it, and an E2E spec
   proves both.
7. A placement check lets a returning player skip ahead, and free-play rooms
   ship.
8. The full gate is green, with `goldens:verify` changing only by Wave A's added
   cases.

**Explicitly NOT in M6:**
- **The horror layer**: the director's caller, the late status line, glyph
  decay, the dead-`Esc` stage, the phantom cursor. See fact 10.
- A buffer list. See fact 3.
- `H M L` and `[[ ]]`.
- Undo budgets and `'undolevels'=-1` (`MergedPlan.md:62`), which need both a
  core option and a schema field and have no stage asking for them.
- Walls that block motion.

## Open judgment calls

- **Where does the horror layer go?** Recommendation: **M7**, planned after
  M6. It needs a scheduler from beats to `director.*`, plus renderer and runner
  work, and the story bible's escalation ceiling is already written against it.
  Folding it into M6 would make the biggest milestone bigger. M6's beats are
  deliberately authorable without it, as M5's were.
- **Stage 5's `i(`** (curriculum convention 6). Recommendation: **leave the
  solution alone** and settle the convention: a text object is the motion in
  "operator + motion", so stage 5 previewing one is the grammar lesson rather
  than a stage-8 skill leaking early. Stage 8 claims the text-object row with
  the others (`iw aw i" a( it`) and `%`. Changing stage 5's route would move
  literals in four test files for a pedagogy argument that cuts both ways.
- **Placement check shape.** Recommendation: change `unlockedIds` from "stop at
  the first uncompleted" to **"open through the furthest completed stage, plus
  one"**, and let each act's last stage be attempted directly as its check. By
  the spaced-repetition rule, that stage already requires its act. A win there
  opens everything up to the next act. This is one rule change, and it also
  removes fact 8's re-lock for free. It deliberately inverts
  `progression.test.ts:41-43`, which Wave G rewrites rather than deletes.
- **Free-play rooms: required or optional?** Recommendation: **required,
  ordinary stages**: ungated (`allowedKeys` absent), real prose or code in the
  buffer, `buffer-equals` win, par with slack per curriculum convention 4's
  two-routes exception. No schema field. Optional rooms would need an "optional"
  flag the unlock chain reads, and the interleaving they exist for only works
  if players actually play them. One per act, II–V.
- **`command-used` pattern: regex or prefix?** Regex, because the `/c` beat
  must tell `:%s/…/g` from `:s/…/c` whatever the player's pattern text is. A
  prefix covers `<C-r>`, `@a` and `:w` but not that. The editor edits it as a
  plain text field.
- **Should the undo boss's "glimpse of the other version" be approximated?**
  No. It is `injectUndoEntry` territory (fact 10). The beat ships as its
  resolution, acceptance chosen by `<C-r>`, and the glimpse waits for M7, the
  same trade M5 made for "hello, world"'s idle timer.

## Critical files

- `packages/game/src/schema.ts` — conditions (170-176), par floor (441),
  budget floor (448), `ALWAYS_ALLOWED` (88).
- `packages/game/src/rules.ts` / `session.ts:294-315` — rule context and
  evaluation order: beats, then lose before win.
- `packages/game/src/hints.ts:95-110` and `scoring.ts:68-98` — facts 5 and 6.
- `packages/vim-core/src/state.ts` (`stepNormal`, `doUndo`, `doRedo`),
  `textobjects.ts`, `excmd.ts` — fact 2 and 3.
- `apps/web/src/{progression,app,runner,select-screen}.tsx?` — unlock chain,
  the missing ending, `:w`/`:q` handling.
- `apps/editor/src/{draft,conditions-panel}.tsx?` — the hand-listed condition
  kinds.
- `docs/curriculum.md` and `docs/story-bible.md` — the table M6 closes and the
  voice it writes in.
