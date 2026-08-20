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
| **I — The Cold Buffer** | 1 Two Worlds · 2 Four Directions · 3 Word Power | modes, `Esc`, `i o O` · `hjkl 0 ^ $ gg G` + counts · `w b e W B E f F t T ; ,` | all three stages ship; the row is **not** covered — see below |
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
against the skills the row asks for — **measured 2026-08-20**, against the three
stage files as they ship at M5 Wave A.

| Skill | Stage | Declared taught by | Permitted by | Status |
|---|---|---|---|---|
| modes, `Esc` | 1 Two Worlds | — | ungated (`<Esc>` is never lockable) | undeclared |
| `i` | 1 Two Worlds | — | ungated | undeclared; the keystroke is claimed by stage 5, see convention 1 |
| `o` `O` | 1 Two Worlds | — | ungated | undeclared, **and used by no shipped solution** |
| `hjkl` `0` `^` `$` | 2 Four Directions | `act1-four-directions` | yes | covered |
| `gg` | 2 Four Directions | — | `act1-four-directions` | undeclared |
| `G` | 2 Four Directions | `act1-four-directions` | yes | covered |
| counts `1`–`9` | 2 Four Directions | — | `act1-four-directions` | undeclared |
| `w` `e` `W` `E` | 3 Word Power | `act1-word-power` | yes | covered |
| `b` `B` | 3 Word Power | — | `act1-word-power` | undeclared |
| `f` `t` | 3 Word Power | `act1-word-power` | yes | covered |
| `F` `T` | 3 Word Power | — | `act1-word-power` | undeclared |
| `;` `,` | 3 Word Power | `act1-word-power` | yes | covered |

Two things this measurement changed about what M5 believed:

- **Word Power omits four keys, not two.** `docs/M5-PLAN.md` fact 4 and
  `docs/CHECKLIST.md`'s M5 block both said it omits `b`/`B` — both now carry the
  correction, and this is where the measurement lives. Its `teachesKeys`
  is `["ft", ";,", "weWE"]`, which expands to eight keystrokes and leaves
  `b`, `B`, **`F` and `T`** undeclared. All four are already in `allowedKeys`
  (`wbeWBE`, `fFtT`), so all four are one-line declarations rather than four
  problems.
- **`o`/`O` is the only substantive hole.** Every other gap is a declaration of
  a key the stage already permits. No shipped solution presses `o` or `O`
  (`ihello, <Esc>`, `G$`, `jjf,;www`, `di(G`), so a stage 1 that teaches "modes"
  demonstrates only `i`.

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
   the floor (9/9, 8/8, 4/4) and `act1-four-directions` carries one keystroke of
   slack (par 3, a two-key solution) for no recorded reason.
5. **Nothing checks content against this table, and nothing will.**
   `pnpm validate:stages` checks `teachesKeys ⊆ allowedKeys` and never reads
   this file. The mapping above is a human check, which is why it is written out
   per skill instead of asserted per act.
6. **A known cross-row divergence, recorded rather than fixed:**
   `act2-grammar-awakens` is stage 5 (`d` + composition) and its solution
   `di(` uses a text object, which this table assigns to stage 8. Act II is M6's
   to reconcile; M5 touches Act I only.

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
