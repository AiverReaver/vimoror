# Curriculum — 13 stages in 6 acts

**This file owns the single reconciled table** of acts, stages and skills. It is
the M0 spine `MergedPlan.md:335` promised "so authoring has a spine before M5",
written at M5 Wave A instead — see `docs/M5-PLAN.md` fact 5.

Read it when authoring a stage: it says what a stage is *for*, which skills are
still unclaimed, and the conventions an author would otherwise re-decide per
stage. It does **not** describe the stage file format — `packages/game/src/schema.ts`
is the only authority on that, and there is deliberately no prose mirror of it
(see the last section).

`MergedPlan.md`'s own Curriculum section is where this table came from and stays
the record of *why*; this is the live copy, and the one that gets updated.
`docs/CHECKLIST.md` used to hold a second copy and now points here.

## The table

A researched 12-stage progression (~63 atomic skills) grouped into thematic
acts. **Stage 12 is split**, because the source curriculum and its story beats
disagreed about it: the search/replace mechanics stay at 12, and `:w` acceptance
becomes Stage 13.

**Stage numbers are curriculum numbers, not play order.** They run out of
sequence across acts on purpose (Act III is 9 and 11, Act V is 10 and 12b).
Play order is `content/campaign.json`, a flat ordered list the unlock chain
reads.

| Act | Stages | Skills | Authored today |
|---|---|---|---|
| **I — The Cold Buffer** | 1 Two Worlds · 2 Four Directions · 3 Word Power | modes, `Esc`, `i o O` · `hjkl 0 ^ $ gg G` + counts · `w b e W B E f F t T ; ,` | all three ship, and **the row is closed** — stage 1 at M5 Wave B, stages 2–3 at Wave C — see below |
| **II — The Deletions** | 4 First Blood · 5 The Grammar Awakens · 6 Change & Build · 7 Inventory · 8 Precision Objects | `x X r u C-r` · `d` + composition, `dd D` · `c C s S a I A R` · `y p P`, registers · text objects, `%` | stage 5 only (`act2-grammar-awakens`, declaring `d` and `i(`) |
| **III — The Recursion** | 9 The Echo · 11 Automation | `.` dot-repeat · `q @ @@`, marks, `C-o C-i` | nothing authored |
| **IV — The Search** | 12a | `/ ? n N * #` | nothing authored |
| **V — The Rewrite** | 10 Paint Mode · 12b | `v V C-v` · `:s`, ranges, `:g` `:v` | nothing authored |
| **VI — Write and Quit** | 13 The File, Saved | buffers, `:w`, `ZZ` / `ZQ` | nothing authored |

**The spine is operator + motion = action.** Shortcuts are revealed as *sugar
after* the grammar lands — `x` is secretly `dl`, `D` is `d$`, `s` is `cl` —
turning "that's the same rule again" into a payoff rather than more rote
memorisation.

## Act I, skill by skill

The row above is a claim; this is the measurement. Every cell was produced by
expanding each stage's `teachesKeys` through `expandKeySpecs` and diffing
against the skills the row asks for — first **measured 2026-08-20** against the
three stage files as they shipped at M5 Wave A, **re-measured the same day**
after Wave B authored stage 1, and **re-measured a third time on 2026-08-21**
after Wave C declared stages 2 and 3. Every row now reads *covered*, which is
the whole of Wave C's job.

| Skill | Stage | Declared taught by | Permitted by | Status |
|---|---|---|---|---|
| modes, `Esc` | 1 Two Worlds | `act1-two-worlds` (`<Esc>`) | never lockable, so never listed — convention 3 | **covered at Wave B** |
| `i` | 1 Two Worlds | `act1-two-worlds` (inside `ioO`) | yes | **covered at Wave B**; the keystroke is also claimed by stage 5, see convention 1 |
| `o` `O` | 1 Two Worlds | `act1-two-worlds` (inside `ioO`) | yes | **covered at Wave B**, and both are now pressed by the shipped solution `ihello, <Esc>olater<Esc>O<Esc>` |
| `hjkl` `0` `^` `$` | 2 Four Directions | `act1-four-directions` (inside `hjkl0^$`) | yes | covered |
| `gg` | 2 Four Directions | `act1-four-directions` (`gg`) | yes | **covered at Wave C** |
| `G` | 2 Four Directions | `act1-four-directions` | yes | covered |
| counts `1`–`9` | 2 Four Directions | `act1-four-directions` (`123456789`) | yes | **covered at Wave C** |
| `w` `e` `W` `E` | 3 Word Power | `act1-word-power` (inside `wbeWBE`) | yes | covered |
| `b` `B` | 3 Word Power | `act1-word-power` (inside `wbeWBE`) | yes | **covered at Wave C** |
| `f` `t` | 3 Word Power | `act1-word-power` (inside `fFtT`) | yes | covered |
| `F` `T` | 3 Word Power | `act1-word-power` (inside `fFtT`) | yes | **covered at Wave C** |
| `;` `,` | 3 Word Power | `act1-word-power` | yes | covered |

Three things this measurement changed about what M5 believed:

- **Word Power omitted four keys, not two.** `docs/M5-PLAN.md` fact 4 and
  `docs/CHECKLIST.md`'s M5 block both said it omits `b`/`B` — both now carry the
  correction, and this is where the measurement lives. Its `teachesKeys`
  was `["ft", ";,", "weWE"]`, which expands to eight keystrokes and left
  `b`, `B`, **`F` and `T`** undeclared. All four were already in `allowedKeys`
  (`wbeWBE`, `fFtT`), so all four were one-line declarations rather than four
  problems. **Closed at Wave C** by widening the two specs in place rather than
  appending a fifth and sixth: `["fFtT", ";,", "wbeWBE"]`, which is the same
  three concepts per spec and reads as the families the row names. Four
  Directions took the two additions the row asked for the same way,
  `["hjkl0^$", "gg", "G", "123456789"]` — `gg` next to `G`, mirroring
  `allowedKeys`' own order, and counts last as the separate claim convention 2
  describes.
- **`o`/`O` was the only substantive hole, and Wave B closed it.** Every other
  gap is a declaration of a key the stage already permits. At Wave A no shipped
  solution pressed `o` or `O` (`ihello, <Esc>`, `G$`, `jjf,;www`, `di(G`), so a
  stage 1 that taught "modes" demonstrated only `i`. Stage 1's route is now
  `ihello, <Esc>olater<Esc>O<Esc>` — three insert sessions, one per key, par 18
  — winning on `buffer-equals ["hello, world", "", "later"]`: the greeting by
  `i`, the last line by `o`, and the blank between them by `O`, which is the one
  of the pair a stage with no motions cannot substitute for the other.
- **`teachesKeys` is not metadata — it is player-facing copy**, which is
  convention 9 below and the one thing Wave C found that changes how this whole
  table should be read. Every wave before it treated the field as pedagogy
  bookkeeping; it is rendered verbatim to the player on the stage-select screen.

## Conventions

Decided once here rather than per stage.

1. **`teachesKeys` is keystroke-level, not command-level.** `KeyPolicy` is
   checked per keystroke, so a spec is expanded to keystrokes and nothing
   remembers which command they belonged to. Measured consequence:
   `act2-grammar-awakens` declares `["d", "i("]`, which expands to `d`, `i`,
   `(` — so an Act II stage claims the keystroke `i`, the insert key this table
   assigns to Act I. Nothing in that file is wrong, and dropping `i(` would stop
   it declaring the text object it exists to teach. So **"claimed by exactly one
   stage" is read per row, not per raw keystroke** — including in
   `docs/M5-PLAN.md`'s done-line.
2. **`0` is both a motion and a count digit.** `act1-four-directions` declares it
   once inside `hjkl0^$`; counts are `1`–`9` and are a separate claim, since a
   stage can permit digits for counts without teaching `0` as line-start.
3. **`<Esc>` is never gateable.** `ALWAYS_ALLOWED` in `schema.ts` grants it
   whatever `allowedKeys` says, and `gating.ts` adds it to every policy it
   builds, because a stage that permits `i` without `<Esc>` soft-locks the
   player. A mode-switching stage may declare it taught; it never needs to
   permit it.
4. **par sits on the shipped solution's length** for a stage teaching one
   specific route, so "at par" keeps meaning "played the intended route". Spend
   slack only where a stage has two legitimate routes of different lengths.
   `schema.ts` enforces the floor (par below the solution's keystroke count is
   an error) and no ceiling. Measured: three of the four shipped stages sit on
   the floor (18/18, 8/8, 4/4) and `act1-four-directions` carries one keystroke
   of slack (par 3, a two-key solution). **Wave C found the reason and kept the
   slack rather than closing it**: `2 keys, par 3 — 1 under` is the only
   *under par* result any shipped stage can produce, and
   `apps/web/e2e/save-round-trip.spec.ts` asserts that exact string — so bringing
   stage 2 to the convention would delete the scoring display's under-par branch
   from the E2E suite to satisfy a convention about pars. The slack is now
   deliberate: it is the one stage that proves the third branch exists. Wave B kept
   stage 1 on the floor when its par moved from 9 to 18, so "at par" still means
   "played the intended route" — and on an insert stage that is a stronger claim
   than elsewhere, since every character of the greeting is one of the eighteen.
5. **Nothing checks content against this table, and nothing will.**
   `pnpm validate:stages` checks `teachesKeys ⊆ allowedKeys` and never reads
   this file. The mapping above is a human check, which is why it is written out
   per skill instead of asserted per act. The subset rule it *does* check is
   keystroke-level on both sides (`schema.ts:411-421`, both through
   `expandKeySpecs`), and it is live rather than vacuous — verified at Wave C
   with a negative control: `teachesKeys` gaining `"z"` on Four Directions fails
   with `teachesKeys.4: teaches "z", which allowedKeys locks`. One consequence
   worth knowing before trusting it too far: `expandKeySpecs` returns a **Set**,
   so `"gg"` collapses to the single token `g` and is indistinguishable from
   `"g"` to the checker. Writing `"gg"` is honest authoring notation, not a
   stricter assertion — a stage could declare `"gg"` while permitting only `"g"`
   and nothing would object.
6. **A known cross-row divergence, recorded rather than fixed:**
   `act2-grammar-awakens` is stage 5 (`d` + composition) and its solution
   `di(` uses a text object, which this table assigns to stage 8. Act II is M6's
   to reconcile; M5 touches Act I only.
7. **A gate on an insert stage cannot lock the letters it asks for, and the
   policy is mode-blind.** `KeyPolicy` is checked per keystroke and knows nothing
   about mode (`state.ts`'s `isPolicyAllowed`), so `act1-two-worlds` permitting
   the letters of `hello,` and `later` also permits `h`/`l` as motions, `e` as a
   word motion, `a` as append and `r` as replace-char. That is inherent rather
   than an oversight: the alternative is `{printable}`, which permits all 95 and
   gates nothing at all. What the tight list still buys is real — no operators,
   no counts, no `$`/`^`/`G`/`gg`, and no command line — so it is a floor on what
   a letter-typing stage can lock, not a reason to stop gating. Two notes for
   whoever authors the next one: a typed space is `<Space>` in a spec, because a
   trailing literal space is invisible in the editor's textarea and in review;
   and writing the specs as the words the stage asks for (`"hello,"`, `"later"`)
   reads as what it is — six keys and five keys — since a spec has always been
   keystrokes rather than a command.
8. **Not every stage needs a `lose`.** `act1-two-worlds` deliberately ships none.
   It is the first room in the game, every character of the greeting costs a
   keystroke, and a `keystrokes-over` budget — enforced on `nomagic` — would end
   the run on a typo. Stages 2 and 3 both carry `keystrokes-over: 20`; stage 1 is
   the one stage that cannot be lost, and that is content, not an omission.
9. **`teachesKeys` is player-facing copy, so spec GROUPING is a content
   decision.** `apps/web/src/select-screen.tsx:109` renders it raw —
   `` · teaches ${stage.teachesKeys.join(' ')}`` — as the one line that says what
   a room is for, unexpanded, on the row the player picks from. Two consequences
   an author has to hold at once. **Group by family, not by what the solution
   presses**: Wave C widened Word Power's `"ft"`/`"weWE"` to `"fFtT"`/`"wbeWBE"`
   instead of appending `"bB"` and `"FT"`, because five entries read as
   *the three we meant plus two we forgot* and three read as the three families.
   And **notation is the display**, so `teaches hjkl0^$ gg G 123456789` is what
   Four Directions now says: the counts spec reads as a number rather than as
   nine keys. That is the honest cost of one entry covering the run
   (`schema.ts:60-67` blesses exactly this — "`0123456789` covers counts in one
   entry with no special syntax") and of `allowedKeys` already carrying the same
   shape; the alternative is nine one-character entries. Recorded as a ceiling,
   not fixed, because prettier rendering is a `select-screen.tsx` change and M5
   changes content, not code. **Nothing tests this string**:
   `apps/web/src/select-screen.test.ts` covers `byAct` only and never renders,
   and the E2E specs match stage rows by the button's accessible name, which the
   `teaches` text sits outside of — so the field's one player-visible consumer is
   unguarded, and that is where a future assertion belongs.
10. **A gated `f`/`F`/`t`/`T` can only target a key the stage also permits**, and
    that bounds how much a stage can actually teach them. `KeyPolicy` is checked
    per keystroke and is mode-blind (convention 7); the same blindness applies to
    a motion's ARGUMENT, which is not a mode but is just as invisible to the
    policy. Measured in the app on the shipped `act1-word-power`: `fr` — jump to
    the `r` of "corridor" — comes back **"You have not been given that key
    yet."**, because `r` is in neither `wbeWBE`, `fFtT`, `;,` nor `hjkl`. `fl`,
    `Ft` and `Te` all work, because `l`, `t` and `e` are permitted. The stage's
    own route is unaffected and coherent by design — `jjf,;www` targets `,`,
    which `";,"` permits, and line 3 is full of commas precisely so `f,` then `;`
    is the drill. But it means Wave C's `F`/`T` declaration is honest about
    permission and thin on practice: 16 of 26 letters are reachable targets, and
    neither key appears in the shipped solution. Widening `allowedKeys` with the
    buffer's own letters — the trick `act1-two-worlds` uses with `"hello,"` and
    `"later"` — would fix it, changes a **gate** rather than a declaration, and
    so was deliberately left to whoever revisits Act I's difficulty.

## Where the stage format is defined

`packages/game/src/schema.ts`, and nowhere else. It is densely commented at the
exact points an author gets it wrong:

- `allowedKeys` absent vs. `[]` — absent means ungated, `[]` is rejected (line 402)
- `teachesKeys ⊆ allowedKeys` — a stage cannot teach a key it rejects (line 415)
- the par floor — par unreachable by the shipped solution is an error (line 441)
- the `keystrokes-over` budget floor — a budget under the solution is an error (line 448)

**`docs/stage-schema.md` is deliberately not written.** A prose mirror of a Zod
schema is a second authority that goes stale the first time a field changes —
the same argument M4 used for refusing a Zod mirror of `EngineSnapshot`. Read
the schema.
