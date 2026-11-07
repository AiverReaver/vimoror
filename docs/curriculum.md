# Curriculum — 14 stages in 6 acts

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
acts. **Stage 12 splits twice**, because the source curriculum and its story
beats disagreed about it: the search motions and the substitution mechanics it
bundled together belong to different acts and become **12a** (Act IV) and
**12b** (Act V), and `:w` acceptance becomes its own **Stage 13**. Twelve
researched stages therefore play as **fourteen** — the heading above said
thirteen until M6 Wave C corrected it (`docs/M6-PLAN.md` fact 1), having
counted only the `:w` split and missed the 12a/12b one.

**Stage numbers are curriculum numbers, not play order.** They run out of
sequence across acts on purpose (Act III is 9 and 11, Act V is 10 and 12b).
Play order is `content/campaign.json`, a flat ordered list the unlock chain
reads.

| Act | Stages | Skills | Authored today |
|---|---|---|---|
| **I — The Cold Buffer** | 1 Two Worlds · 2 Four Directions · 3 Word Power | modes, `Esc`, `i o O` · `hjkl 0 ^ $ gg G` + counts · `w b e W B E f F t T ; ,` | all three ship, and **the row is closed** — stage 1 at M5 Wave B, stages 2–3 at Wave C — see below |
| **II — The Deletions** | 4 First Blood · 5 The Grammar Awakens · 6 Change & Build · 7 Inventory · 8 Precision Objects | `x X r u C-r` · `d` + composition, `dd D` · `c C s S a I A R` · `y p P`, registers · text objects, `%` | all five ship, and **the row is closed** — `act2-grammar-awakens` at M2, `act2-first-blood`, `act2-change-and-build`, `act2-inventory` and `act2-precision-objects` at M6 Wave C — see below |
| **III — The Recursion** | 9 The Echo · 11 Automation | `.` dot-repeat · `q @ @@`, marks, `C-o C-i` | both ship, and **the row is closed** — `act3-echo` and `act3-automation` at M6 Wave D — see below |
| **IV — The Search** | 12a Other Hands | `/ ? n N * #` | ships, and **the row is closed** — `act4-handwriting` at M6 Wave E — see below |
| **V — The Rewrite** | 10 Paint Mode · 12b The Same Sentence | `v V C-v` · `:s`, ranges, `:g` `:v` | both ship, and **the row is closed** — `act5-paint-mode` and `act5-rewrite` at M6 Wave E — see below |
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

## Act II, skill by skill

Measured 2026-09-25 against the five Act II stage files as they ship at M6
Wave C, the same method as Act I's table: a scratch script (`act2-skill-table.ts`,
not committed) expands every stage's `teachesKeys` through `expandKeySpecs`,
checks each token against `allowedKeys`, and checks it against `tokenize`d
`solution`. Every row reads *covered*, which is Wave C's done-when for this
table.

| Skill | Stage | Declared taught by | Permitted by | Pressed by the shipped solution | Status |
|---|---|---|---|---|---|
| `x` `X` | 4 First Blood | `act2-first-blood` (`xX`) | yes | yes (`wexu<C-r>jXj…`) | covered |
| `r` | 4 First Blood | `act2-first-blood` (`r`) | yes | yes (`…ra`) | covered |
| `u` | 4 First Blood | `act2-first-blood` (`u`) | yes | yes | covered |
| `<C-r>` | 4 First Blood | `act2-first-blood` (`<C-r>`) | yes | yes | covered |
| `d` (operator) | 5 The Grammar Awakens | `act2-grammar-awakens` (`d`) | yes | yes (`di(`) | covered |
| `dd` | 5 The Grammar Awakens | `act2-grammar-awakens` (`dd`) | yes | no | covered |
| `D` | 5 The Grammar Awakens | `act2-grammar-awakens` (`D`) | yes | no | **covered at Wave C** — stage 5 gained `D` in `allowedKeys` and declares it, so this row went from unclaimed to covered without a route change |
| `c` `C` | 6 Change & Build | `act2-change-and-build` (`cC`) | yes | yes (`cw`, `Cten`) | covered |
| `s` | 6 Change & Build | `act2-change-and-build` (`sS`) | yes | yes (`sh`) | covered |
| `S` | 6 Change & Build | `act2-change-and-build` (`sS`) | yes | no — declared-only, sugar for `cc` | covered |
| `a` `I` `A` | 6 Change & Build | `act2-change-and-build` (`aIA`) | yes | yes (`ai`, `Id`, `At`) | covered |
| `R` | 6 Change & Build | `act2-change-and-build` (`R`) | yes | yes (`Rme`) | covered |
| `y` `p` `P` | 7 Inventory | `act2-inventory` (`ypP`) | yes | yes | covered |
| registers (named, `"a`) | 7 Inventory | `act2-inventory` (`"a`) | yes | yes (`"ayy`, `"ap`) | covered |
| `iw` `aw` | 8 Precision Objects | `act2-precision-objects` (`iw`, `aw`) | yes | yes (`ciw`/`yiw`, `daw`) | covered |
| `i"` | 8 Precision Objects | `act2-precision-objects` (`i"`) | yes | yes (`ci"`) | covered |
| `a(` | 8 Precision Objects | `act2-precision-objects` (`a(`) | yes | yes (`da(`) | covered |
| `it` | 8 Precision Objects | `act2-precision-objects` (`it`) | yes | yes (`cit`) | covered |
| `%` | 8 Precision Objects | `act2-precision-objects` (`%`) | yes | yes (final key) | covered |

Two things this measurement is worth reading precisely:

- **A declared-only row is not a gap.** `dd`, `D` and `S` are all in a
  `teachesKeys` whose stage's own solution never presses them — the same
  pattern Act I's table already accepted for `F`/`T` (convention 10). `D` in
  particular is new this wave: it was added to `act2-grammar-awakens` purely so
  its row would read *covered* (`docs/M6-PLAN.md`'s Wave C done-line), with no
  change to the stage's route.
- **Convention 6, settled** (see below): `i(` is declared by stage 5, not
  stage 8, because its solution `di(` needs an object to compose `d` with —
  that is the grammar lesson, one stage early on purpose. The text-object ROW
  in the table above — `iw aw i" a( it` and `%` as a family — belongs to stage
  8, which is the only stage that teaches text objects as their own topic.

## Act III, skill by skill

Measured 2026-09-26 against the two Act III stage files as they ship at M6
Wave D, the same method as Act I's and Act II's tables: a scratch script
(`act3-skill-table.ts`, not committed) expands every stage's `teachesKeys`
through `expandKeySpecs`, checks each token against `allowedKeys`, and checks
it against the tokenized `solution`. Every row reads *covered*, which is Wave
D's done-line for this table.

| Skill | Stage | Declared taught by | Permitted by | Pressed by the shipped solution | Status |
|---|---|---|---|---|---|
| `.` dot-repeat | 9 The Echo | `act3-echo` (`.`) | yes | yes (`j0.`×3) | covered |
| `u` `<C-r>` | 9 The Echo | `act3-echo` (`u`, `<C-r>`) — **re-declared** from 4 First Blood | yes | yes (the route's ending `u<C-r>`) | covered — row belongs to First Blood (convention 1's per-row reading); see convention 19 |
| `q` `@` `@@` | 11 Automation | `act3-automation` (`` q@ ``) | yes | yes (`` qq…q@q@@@@@@ ``) | covered |
| marks (`m` `` ` `` `'`) | 11 Automation | `act3-automation` (`m`, `` ` ``, `'`) | yes | `m` and `` ` `` yes, `'` no | covered — `'` is **declared-only sugar**, identical to `` ` `` here because the mark sits at column 0 of a non-blank line |
| `<C-o>` `<C-i>` | 11 Automation | `act3-automation` (`` <C-o><C-i> ``) | yes | yes (final two keys) | covered |

Two things this measurement is worth reading precisely:

- **`u`/`<C-r>` is a re-declaration, not a second claim on the row.** The Echo
  wins ON a redo (`win` is `[buffer-equals FINAL, command-used '^<C-r>$']`, and
  its named beat carries the same pair as an all-of trigger — see convention
  15), so its own `teachesKeys` must
  list `u`/`<C-r>` or the clean-run exemption (`scoring.ts`'s `isExemptUndo`,
  which reads `teachesKeys`) would charge the stage's own taught route for
  playing it. That is convention 1's "claimed by exactly one stage" read per
  ROW, not per keystroke: the `u`/`<C-r>` ROW in the table still belongs to
  First Blood, which is where a player first learns the keys; The Echo's
  declaration is entirely about staying clean-reachable, not about teaching.
- **`'` is declared because it is real Vim notation for the mark family**, not
  because the route needs it. `` ` `` and `'` differ only when the mark is
  mid-line (a linewise jump lands on the first non-blank vs. the exact column);
  Automation's mark always sits at column 0, so they are indistinguishable in
  play and only `` ` `` is pressed. The same pattern Act I's table already
  accepted for `F`/`T` and Act II's for `dd`/`D`/`S`.

## Acts IV and V, skill by skill

Measured 2026-11-07 against the three stage files as they ship at M6 Wave E,
the same method as the tables above: expand each `teachesKeys` through
`expandKeySpecs`, check it against `allowedKeys` and against the tokenized
`solution`. Every row reads *covered*.

| Skill | Stage | Declared taught by | Permitted by | Pressed by the shipped solution | Status |
|---|---|---|---|---|---|
| `?` | 12a Other Hands | `act4-handwriting` (`/?`) | yes | yes (`?,<CR>`) | covered — par-search: required, 6 keys without it |
| `/` | 12a Other Hands | `act4-handwriting` (`/?`) | yes | no — declared-only, the forward twin | covered |
| `n` | 12a Other Hands | `act4-handwriting` (`nN`) | yes | yes | covered |
| `N` | 12a Other Hands | `act4-handwriting` (`nN`) | yes | no — declared-only | covered |
| `*` | 12a Other Hands | `act4-handwriting` (`*#`) | yes | yes (final key) | covered |
| `#` | 12a Other Hands | `act4-handwriting` (`*#`) | yes | no — declared-only, an equal-cost alternative | covered |
| `v` | 10 Paint Mode | `act5-paint-mode` (`v`) | yes | yes (`vwe~`) | covered |
| `V` | 10 Paint Mode | `act5-paint-mode` (`V`) | yes | yes (`Vj~`) | covered |
| `<C-v>` | 10 Paint Mode | `act5-paint-mode` (`<C-v>`) | yes | yes (`<C-v>jjjld`) | covered |
| `:s` | 12b The Same Sentence | `act5-rewrite` (`:s`) | yes | yes (inside `:g`) | covered |
| ranges | 12b The Same Sentence | `act5-rewrite` (`:s`, `g`, `v`) | yes, `%` too | `:g`/`:v` select the range | covered — a `:g`/`:v` pattern is the range here; `%` is permitted so the blunt `:%s` can be tried and answered |
| `:g` | 12b The Same Sentence | `act5-rewrite` (`g`) | yes | yes | covered |
| `:v` | 12b The Same Sentence | `act5-rewrite` (`v`) | yes | yes (`:v/ /d`) | covered |

Two things worth reading precisely:

- **`v` is claimed twice at keystroke level.** Paint Mode's `v` is the visual
  key and The Same Sentence's `v` is the `:v` command letter. Convention 1
  reads "claimed by exactly one stage" per row, and these are two rows.
- **No row here is a numeric range.** 12b's gate has no digits, because a
  digit range (`:2,4s`) would let a player pick lines by number instead of by
  what they say, and that is the lesson. `:g`/`:v` are Vim's pattern ranges.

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
6. **Settled at M6 Wave C: a text object is the motion in "operator + motion",
   so a stage that teaches an operator may preview one.** `act2-grammar-awakens`
   is stage 5 (`d` + composition) and its solution `di(` uses a text object —
   not a stage-8 skill leaking early, but the same "operator + motion" lesson
   the spine above states, landed one stage ahead of its family on purpose.
   Stage 8 (Precision Objects) claims the text-object ROW — `iw aw i" a( it`
   and `%`, taught as their own topic rather than as a means to `d` — with the
   others. The alternative (moving `i(` out of stage 5's solution) would have
   changed literals pinned in four test files for a pedagogy argument that cuts
   both ways; `docs/M6-PLAN.md`'s open judgment call recommended leaving the
   route alone, and this is that recommendation taken.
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
11. **Par is only honest if no cheaper route exists under the stage's own gate**,
    so a shipped route is measured for local optimality edit by edit, not
    assumed from having been played once — `pnpm par:search
    content/stages/<id>.json` (`tools/par-search.ts`) does both the global and
    the per-edit search, and its header lists what it cannot see. M6 Wave C's four content bypasses are
    the evidence a hand-played route misses this: Inventory's two-line direct
    yank (`yjjjjp`, 6 keys against a 14-key intended route), its `u`
    paste-yank-undo shortcut, its `p`/`P` register-name append trick (defeated
    only by the buffer's own target ORDER, not by locking a key), and Precision
    Objects' deletion shortcuts and `da(` reaching ahead across lines. All four
    are closed in the shipped files; `docs/CHECKLIST.md`'s Wave C block has how
    each was found.
12. **A typed word widens the mode-blind gate convention 7 already names**, so
    an author chooses the word's letters as carefully as the keys in
    `allowedKeys`. Change & Build's typed replacements (`wednesday`, `ten`, …)
    and Precision Objects' (`now`, `ready`, `finally`) were checked letter by
    letter against `r`, `x` and `p` — the three commands most likely to open a
    shortcut — and neither stage's word list leaks one. Browser automation
    cannot type a space (M5 Waves B–C), so a Wave C route never does either.
13. **A required change must be inferable from the buffer alone**, because
    `nomagic` shows no hints. Change & Build states its own rule on line 0
    (`"fix only what slipped and keep what i meant"`); Precision Objects writes
    itself a glossary on line 0 (`"later means now, not yet means ready, never
    means finally"`). Both replaced an earlier draft that required a player to
    infer unstated synonyms.
14. **A route may include a round trip hints will never recommend, and that is
    a documented ceiling, not a bug.** First Blood's par-12 solution
    `wexu<C-r>jXjfzra` deliberately plays `u` then `<C-r>` back to the same
    state, because `<C-r>` is taught here and reserved as a WIN condition only
    on Act III's undo boss (`command-used` on the redo, `docs/story-bible.md`'s
    "the undo boss"). `hints.ts`'s last-match rule skips a round trip because
    the state after it equals the state before it, so a player who skips the
    detour finishes 2 under par (10 keys) with a correct hint at every other
    step. Accepted rather than authored around, because "authored around" would
    mean not teaching `<C-r>` here at all.
15. **A beat whose moment IS the win's moment uses an all-of trigger, and a
    beat's trigger names the state its intended tick PRODUCES, not the state it
    starts from.** The Echo's `the-undo-boss` needed to say "this redo, AND the
    buffer is final" — no single condition kind can, since `command-used`
    alone matches the FIRST successful redo anywhere, including an exploratory
    one played long before the buffer settles. M6 Wave D's beat-trigger schema
    change (`beatTriggerSchema`, `docs/CHECKLIST.md`'s Wave D block) makes `on`
    a union of one condition or an all-of array of two or more, mirroring
    `win`. The look-back lesson this measures is about which STATE a condition
    names: `look-back`'s first draft named the state a `u` starts FROM
    (bare `^u$`, fired on any first undo); the shipped version names the state
    the ending `u` PRODUCES (`[PRE, ^u$]`, PRE being FINAL with one line back
    to its typo) — the same look-back-not-look-forward direction a beat's
    trigger has to read in, once "the tick that fires it" and "the tick that
    matters narratively" are different ticks.
16. **A stage that permits no undo or backward motion must still never strand
    navigation.** Both Act III stages permit `k`, taught by neither, purely for
    recovery: The Echo's `u`/`<C-r>` only return the cursor to an earlier
    edit's own site, so an overshoot (`j` past the next typo before fixing it)
    has no other way back without `k`; Automation permits no undo at all, and a
    mark set late (or on the line the player finishes on) can collapse the
    jumplist, leaving `<C-i>` nothing to walk without `k` to reach it directly.
    Recorded as a positive rule rather than a per-stage fix, since both Act III
    stages hit the same dead end independently.
17. **Every buffer line is ≤ 63 characters.** `apps/web/src/frame.ts` sizes the
    frame to `max(MIN_COLS = 64, longest + 1)`, so a line at 64 or more widens
    every room in the campaign to match it — one long line taxes every other
    stage's frame. Round 3's Automation draft had 86- and 98-character lines
    and was rewritten to fit before the file was frozen.
18. **Par-search Part B cannot see cross-segment merges or reorderings, so a
    macro stage is kept digit-free and searched over recording start, end and
    body order instead.** Part B measures per-EDIT local optimality; a macro
    stage's bypasses are shaped differently — a counted replay folds several
    edits into fewer keystrokes (`3@@` for three applications), and a
    reordering moves a motion from outside the recording to inside it (or
    back) without changing what the buffer ends up looking like. Automation's
    two shipped-route bypasses were both of these kinds, closed by removing
    every count digit `1`–`9` from the gate (so `www` cannot fold to `3w`) and
    by a targeted search over the whole reordering class (recording
    boundaries, replay grouping, recursion, full-manual, `k` effects) rather
    than by widening Part B itself.
19. **Re-declaring an earlier stage's undo keys is how a route that undoes
    stays clean-reachable.** `scoring.ts`'s clean-run exemption
    (`isExemptUndo`) reads a stage's OWN `teachesKeys`, so a stage whose route
    presses `u`/`<C-r>` needs them declared even when another, earlier stage is
    where a player actually learns the keys (convention 1's "claimed by
    exactly one stage" is read per ROW, so the `u`/`<C-r>` row in the per-skill
    table above still credits First Blood). The Echo re-declares both for
    exactly this reason: its own taught route ends on a redo, and without the
    re-declaration the stage that teaches "win by choosing `<C-r>`" could never
    itself be won cleanly.

20. **A search stage gates the pattern's characters, and that is its whole
    puzzle.** The gate is mode-blind (convention 7), so every character a
    pattern needs is also a normal-mode command. `<CR>` is a line motion.
    Letters bring `j`/`k`/`w`/`G` and the insert keys. Other Hands permits
    exactly `,` beyond the search keys and `<CR>`, so the typable patterns are
    `,` and `n`, and a word with neither is reachable only by `*`/`#`. A
    player who types the word they can see gets the rejection line. That is
    the same ceiling convention 10 records for `f`, and the hint names the
    route.
21. **An ex stage's gate is its command lines' characters, so the author
    picks the words.** Every letter in `:g/^y/s/alway/sometime` is also a
    normal command. 12b was checked letter by letter for the cheap normal
    route (`<CR>`/`gg`/`dd` for the scribbles, `de` plus typing for the
    words), and both cost more than the ex line. A stage whose target
    selection a `:%s` context pattern could make (one character of difference
    before the word) does not need `:g` at all, so 12b's `you:` and `them:`
    lines are word for word the same after the prefix.
22. **A substitution stage's win must be one that "global" breaks.** A
    lowercase-only edit cannot punish selecting too much, so Paint Mode
    toggles with `~`. The same goes for `buffer-equals` in 12b: the `them:`
    lines are inside the target unchanged, so any route that touches them
    loses the win, not only the blunt one.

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
