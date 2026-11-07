# HANDOFF — M0 through **M5 complete** (2026-09-06); **M6 Waves A–D done** (2026-09-26)

Read this first when continuing work. The plan of record is `MergedPlan.md`;
the tracking doc is `docs/CHECKLIST.md`; the harness gospel is
`tools/goldens/README.md`. This file only carries what those three do not: the
current verified state, and the engine-internals notes a newcomer would
otherwise have to rediscover by reading `state.ts` end to end.

**M1 (`@vimorror/render`) is done as of 2026-08-17** — all five waves A–E,
against `docs/M1-PLAN.md`. Everything below the header is still about
`vim-core`/M0 and remains accurate; render's own hard-won details live in
`docs/CHECKLIST.md`'s M1 section (the phosphor-accumulator copy, the
`{alpha: false}` trap, `GlyphGrid.invalidate()`, the two-canvas context split)
rather than being duplicated here.

`docs/WAVE3-REPORT.md` is the standalone handoff for Wave 3 — the two bugs it
fixed in existing code, and the two open items below written out in full for a
reader with no context.

---

## Where the project stands

- **Milestone:** **M0 is done** — all four waves complete, plus the scripted
  demo (`tools/demo.ts`) and CI workflow (`.github/workflows/ci.yml`) that
  close it out. See `docs/CHECKLIST.md`'s "M0 done when" for the formal
  criteria, including the 2026-08-16 revision that dropped "fuzz clean over
  10k sequences" as a one-time gate (it's now a continuously-run tool
  instead — see below). Waves 1, 2, 3 and 4:
  - 3a–3f (registers, text objects, visual modes, marks/jumplist, dot-repeat,
    the open visual edges) — done, see the Wave 3 notes below
  - 4a `g-`/`g+` undo-tree navigation — done
  - 4b search motions `/ ? n N * #` — done
  - 4c macros `q @ @@` with halt-on-error — done
  - 4d command-line mode, ranges, `:d :m :t :normal :set` — done
  - 4e `:s` substitution (flags `g`/`c`, capture groups, empty-pattern reuse) — done
  - 4f `:g`/`:v` — done
  - 4g wrap-up — **done**: `tools/goldens/fuzz.ts` (sanitized random
    key-sequence differential testing vs. real Vim, `pnpm test:fuzz`), which
    found and fixed four real engine bugs on its very first runs. See "Wave
    4g — the fuzz harness" below
- **Oracle:** real Vim 9.1 at `/usr/bin/vim`. Goldens are generated locally and
  committed, so CI never needs Vim.
- **Verified green**, all four commands clean:

```bash
pnpm goldens:generate && pnpm test && pnpm typecheck && pnpm goldens:verify
```

  And, from M4 Wave E, the browser gate — chromium only, ~3 seconds, no Vim and
  no local browser needed since Playwright brings its own:

```bash
pnpm test:e2e
```

  **Current as of M6 Wave D (2026-09-26), plus `tools/par-search.ts`
  (2026-09-27): 1200 goldens, 1900 tests, and 10 stage files valid.** Wave A added 41 goldens and 15 `semantics.test.ts`
  cases for counted `u`/`<C-r>`, `aw` across an empty line, counted `ip`/`ap`,
  and `ZZ`/`ZQ`, and all 1159 earlier goldens stayed byte-identical. Wave B
  added 70 tests and no goldens: the `command-used` condition, hints that
  replay hidden state, the clean-run exemption and the spaced-repetition
  check. `pnpm validate:stages` now runs a fourth check. Wave C authored Act
  II's four remaining stages (First Blood, Change & Build, Inventory,
  Precision Objects — campaign then eight stages, all five of Act II ship) and
  added 16 tests, picked up entirely by the dynamic per-stage sweeps with no
  new test file. Wave D authored Act III's two stages (The Echo, Automation —
  campaign now **ten** stages; Acts I–III's ten curriculum stages all ship, four
  of the fourteen remain for Acts IV–VI), plus its own one code change (a beat's trigger gains the all-of shape
  `win` already had, for "the undo boss": **1871 → 1882** tests for that change
  alone), then **1882 → 1895** for the content: the Wave D unit test
  (`docs/M6-PLAN.md`'s own done-line, +5) plus the dynamic per-stage sweeps
  picking up two new stage files (+8). Goldens are unchanged through both Waves
  C and D (nothing under `packages/vim-core/` or `tools/goldens/` moved either
  wave) and `pnpm test:e2e` stays 8/8 throughout. Both Act III stages were also
  played in the real app, with hints read at every step boundary, and the
  editor authored an all-of trigger round-trip. After both waves the search
  that found their shortcuts landed as `tools/par-search.ts` (`pnpm
  par:search content/stages/<id>.json`), with Wave D's widened dedupe key and
  5 tests of its own: **1895 → 1900**. Run it on every new stage before
  trusting its par; a truncated result is a lower bound, never a proof.
  `docs/CHECKLIST.md`'s M6 Wave A through D blocks, and the par-search entry
  after them, have the full record. The history below stops at M5.

  **1159 goldens, isolation verified** (every case re-run in its own Vim process
  and diffed). Nothing is mid-flight. The count has moved once since M0's 1153,
  by the six cases the 2026-08-18 triage pass added for the uncounted `aw`/`aW`
  abort cursor — M1, M2 and M3 have added none, and every wave of all three
  re-ran `goldens:verify` and confirmed **zero golden bytes changed**. The
  repo-wide TEST count has grown with them, from M0's 1221 to **1467** at M2 Wave
  E, **1629** at M3 Wave E, **1630** at M4 Wave A (the one new test is
  `stage-view`'s `font.test.ts`; the 66 moved tests moved, they did not
  multiply), **1656** at M4 Wave B (+7 `campaign.test.ts`, +2 `font.test.ts`,
  +17 `frame.test.ts`), **1693** at M4 Wave C (+28 `shell-commands.test.ts`,
  +5 `settings-screen.test.ts`, +4 `select-screen.test.ts`) and **1728** at M4
  Wave D (+14 `save.test.ts`, +13 `progression.test.ts`, +8 `audio.test.ts`) — and
  **still 1728 at M4 Wave E, which is the expected number**: Wave E's six tests
  are Playwright, run by `pnpm test:e2e`, and vitest's `apps/**/*.test.ts`
  include glob is the whole of what keeps the two suites out of each other's
  directories (so a new E2E file has to be named `*.spec.ts`). **1729** at M5
  Wave A (+1 `schema.test.ts`, the seven-fields-are-required half), and **still
  1729 at M5 Wave B** — that wave changed eight files and added no test, because
  everything it touched was an existing literal or an existing fixture choice.
  The per-wave arithmetic is in `docs/CHECKLIST.md`. `pnpm validate:stages`
  reports **4 stage files valid** — the fourth is M3 Wave E's `act1-word-power`,
  authored in the editor.

  `pnpm test:fuzz` is separate from the above and NOT yet clean over a full
  10k-sequence run — it's a live differential tool, not a committed-golden
  check, and still surfaces further candidate mismatches in complex
  multi-atom compositions beyond the four already fixed. This no longer
  blocks M0 (see the revision note above); it stays a permanent, continuously-
  run tool rather than a checkbox. See below.

## The four things not to re-break

### 1. Undo minting is about `u_save`, not about success

> What decides whether a node is minted is whether the command reached its
> `u_save` before bailing out — **not** whether it succeeded.

Measured with `undotree().seq_cur`. `p` from an **unset** register raises E353,
changes nothing, and *still* mints a node, because `u_save` runs before `do_put`
looks the register up. `~` on an empty line beeps inside `nv_tilde` *before* any
save and mints nothing. `commit()` must never go back to comparing content.

Wave 3 added two more of the same shape: a bare `}` at the end of the buffer
(and `{` at the start) **succeeds without moving**, so `d}` there runs a
degenerate region and mints a node — while `d2}` fails outright and mints none.

### 2. There are THREE states of a register, not two

| state | `p` behaviour |
|---|---|
| UNSET (never written) | E353, puts nothing, **still mints an undo node** |
| WRITTEN BUT EMPTY | successful zero-character put, reports nothing |
| holding text | the ordinary case |

`"_` reads back as **written-but-empty**, so `"_p` is a silent no-op and not an
error. A register holding one empty LINE is in the third group.

### 3. A mark is destroyed by deleting its line, not relocated

Marks shift down when lines are inserted above and up when they are deleted
above — but a mark whose **own** line is deleted is *gone*, and jumping to it
raises E20 exactly as an unset mark does. An implementation that only shifts
passes every other case in `wave3-marks.yaml` and fails exactly one.

The jumplist takes the same shift with the **opposite** deletion rule: an entry
inside a deleted range clamps to the start of the deletion rather than being
dropped, so the list never develops holes.

### 4. Visual mode's cursor may sit ON the end-of-line NUL

`$` is the only motion that puts it there (`l` refuses without 'virtualedit').
An inclusive selection whose end lands past the line then takes the **line
break**, which is why `v$d` joins the next line up while `vlld` over the same
three characters leaves an empty line behind. The same rule explains a selection
on an empty line yielding `"\n"`. The column is legal only WHILE visual mode is
active: every non-operator exit (`<Esc>`, the `v`/`V` toggle, `:`) clamps the
cursor back onto the last character (measured: real Vim's `v$<Esc>x` deletes
it), while `lastVisual` keeps the raw column so `gv` still reselects out to the
line break — added at M2 Wave C, when an adversarial review caught the engine
no-op'ing where Vim deletes.

## Wave 4g — the fuzz harness

`tools/goldens/fuzz.ts`: random key-sequence differential testing against real
Vim, reusing `generate.ts`'s `runVim` oracle and `compare.ts`'s `runGolden`
comparator unchanged — a fuzzed case is just an uncommitted golden, diffed on
buffer + cursor + registers and thrown away. Batched like `generate.ts` (250
cases per Vim process); 10k sequences run in about a minute. `pnpm test:fuzz
[count]`, `VIMORROR_FUZZ_SEED=n` for a reproducible run. Full design rationale
and the sanitizer writeup are in `docs/CHECKLIST.md`'s 4g entry — this section
only carries the four real bugs it found and fixed, since those are exactly
the kind of engine-internals rule a newcomer would otherwise have to
rediscover by reading the diff.

1. **`gen.vim`'s own setup was leaking a phantom jumplist entry into every
   case.** `:edit!` (used to load each case's buffer) pushes the file's
   opening position onto the jumplist — confirmed with a scratch probe:
   `getjumplist()` right after `:edit!` already holds one entry at line 1,
   before `cursor()` ever runs. A case's very first `<C-o>` therefore popped
   that phantom entry instead of correctly finding an empty jumplist, even
   with nothing the case's own keys did ever having jumped. Fixed with
   `silent! clearjumps` in `s:Setup()`, next to `delmarks!` — a full
   regenerate changed zero bytes of every committed golden, confirming this
   was a pure gap, not a tradeoff.
2. **A counted `iw`/`aw` that overshoots the buffer CLAMPED instead of
   aborting.** `"_9diw` on a short two-line buffer used to delete the entire
   rest of the buffer; real Vim leaves it completely untouched once the count
   can't be satisfied — same "not found aborts the operator" rule as `di(`
   with no bracket, just not one anyone had reason to write a case for. Real
   Vim's cursor still lands wherever the failed internal word-walk got to
   rather than staying put, so `textobjects.ts`'s `ObjectResult` type grew an
   optional `abortCursor`, threaded through `invalid()`'s new optional cursor
   param in `state.ts`.
3. **`+`/`-` beeped on every count overshoot, not just from the boundary
   line.** `j`/`k` (`moveDown`/`moveUp`) already had the right rule — fails
   ONLY when the cursor starts on the last/first line, clamps otherwise,
   mirroring the doubled-operator `cursor_down()` precedent (`2dd` on the
   last line beeps, `9dd` mid-buffer clamps to the end) — but
   `moveLineDownFirstNonBlank`/`moveLineUpFirstNonBlank` had no boundary
   check at all and failed unconditionally past the end. Now mirrors
   `moveUp`/`moveDown` exactly.

### The 2026-08-18 triage pass

`tools/goldens/triage.ts` (`pnpm fuzz:triage`) is the tool 4g's instructions
described but did not build: it sorts mismatches by ATOM COUNT and then
**minimizes** each one, greedily dropping atoms and then buffer lines for as long
as the case still diverges, one batched Vim process per round. A random fuzz
mismatch is a 60-key sequence over a five-line buffer and nearly all of it is
noise; the first run of this reduced one to **`yaW` on `['   ']`**. `IDS=1` prints
just the failing ids, for set-diffing a fix (a net count cannot tell "fixed 5,
broke 2" from "fixed 3").

**One real engine bug fixed from it.** An UNCOUNTED `aw`/`aW` whose forward walk
runs off the end of the buffer aborts — and real Vim still moves the cursor to
wherever the walk got to, exactly as the COUNTED overshoot 4g fixed does.
`textobjects.ts` set `abortCursor` only on the counted path, so `yaW` on a
whitespace-only line left the cursor at column zero where Vim leaves it on the
line's last character. The landing is computable rather than guessed:
`beforeNextWord` never fails and `endWord` fails only when `incPos` reports `-1`,
which happens only at the buffer's last position — so a failed walk always
stopped there. Measured over `['   ']`, `['     ']`, `['ab  ']` and
`['   ', '   ']`: 0:2, 0:4, 0:3, 1:2. Six goldens pin it, and all six fail
without the fix. Set-diffed over a 1500-case sample: **3 fixed, 0 broken.**

**The tell that separates abort from success here is the REGISTER, not the
cursor**, and it is worth knowing before touching this code: `yaW` on `['   ']`
aborts and leaves the register untouched, while `yaW` on `['   ', '']` SUCCEEDS
and writes a charwise register — because **an empty line counts as a word**, so
the forward walk finds one. Both leave the cursor at 0:0 in a successful-looking
way, so a probe that reads only the cursor cannot tell them apart. Two cases in
the hand probe looked like regressions from the fix for exactly this reason:
they were already failing on the register, and the fix only made the existing
error visible in a second field.

**Two bugs isolated but NOT fixed** at the time — **both fixed at M6 Wave A
(2026-09-25)**, ported from Vim 9.1.1752's `end_word` and `current_par`. The
bullets are kept because the measurements are still the ones the goldens pin:

- **`aw`/`aW` aborts where Vim succeeds when the walk crosses onto an empty
  line.** Measured: `['   ', '']` `yaW` yanks charwise in Vim and aborts here;
  `['   ', '']` `daW` deletes both lines linewise in Vim. The cause is
  `endWord`'s `skip(CHAR_BLANK)` treating an empty line's NUL as one more blank
  and walking off the buffer, where Vim's `end_word` takes an `empty` flag that
  makes an empty line terminate the walk successfully. Needs care at Vim-source
  level rather than a guess.
- **A counted `ip` that overshoots CLAMPS instead of aborting** — the same shape
  as 4g's `iw`/`aw` finding, in the paragraph object. `"09dip` on `['   ']`
  leaves Vim's buffer untouched and empties ours, writing three registers Vim
  never writes.

Fuzzing at only a few hundred sequences per run already surfaces further
candidate mismatches beyond these, mostly in complex multi-atom
compositions (visual blockwise register type/width, `iw`/`aw` across several
consecutive blank lines with a count) — not yet individually triaged. `pnpm
test:fuzz` currently exits non-zero over a full 10k run for exactly this
reason; treat that as expected, live state, not a regression, until each one
is either confirmed as a bug and fixed or confirmed as a fuzzer-alphabet
artifact and excluded.

**What M6 Wave A's fuzz pass found (2026-09-25), all pre-existing and all still
open.** Seed 1 went **1785 → 1537** (252 ids fixed, measured against a baseline
re-taken at `fbfedd3`). Four ids newly failed, and each was prefix-minimized to
an older bug that a correct fix had been hiding. Two wrongs had cancelled at
base. Every case below fails identically at `fbfedd3`:

- **`{count}g-`/`g+` overshoot is a no-op; Vim clamps.** `doUndoSeq` does one
  `undoToSeq(current + delta)` lookup and fails when that node does not exist,
  where Vim's `undo_time` walks to the nearest one. `['aaa','bbb']` at `[1,1]`
  with groups `['x','j','x','5g-']`: Vim gives `['aaa','bbb']` at 0:0; the
  engine is left at `['aa','bb']`. This is the bug behind fuzz `c-1720`, which
  the old uncounted `9g~ip` had masked by minting a spurious undo node.
- **`{count}_` from the LAST line clamps; Vim fails.** It is the `+`/`-` shape
  4g fixed in `moveLineDownFirstNonBlank`. `['tb axg']` at col 5, `2_`: Vim
  stays put, the engine goes to col 0. Fuzz `c-2935`.
- **`{count}gE` past the buffer start lands wrong.** `['pas d','p',…]` from
  1:0, `3gE`: Vim lands on 0:0. Fuzz `c-9797`.
- **`<{count}e` on a blank last line.** `['rhx{x','seg[yw','ytt"q','   ']` at
  `[4,7]`, groups `['3daW','"02<lt>2e']`: Vim shifts the last line to `''`, the
  engine leaves it. Fuzz `c-2326`.
- **A text object in visual mode forces `VIsual_mode = 'V'` in Vim**, and this
  engine keeps charwise. `['a','b','','c']` at `[1,1]`, `vipd`: Vim gives
  `['','c']` with a linewise `"a\nb\n"`; the engine differs in buffer AND
  register type.
- **`current_par`'s `goto extend` is unported**, so a second `ip` on a
  multi-line selection is wrong. `['a','b','','c','d']`, `VipipD`: Vim gives
  `['c','d']`.
- **`beforeNextWord` discards `fwdWordWalk`'s `failed` flag**, so a counted
  `iw`/`iW` whose `fwd_word` step fails near the buffer end under-delivers
  instead of aborting (Vim's `fwd_word(...) == FAIL && count > 1`).
  `['','\tfoo','  ','ab','']` at `[4,2]`, `4diW`: Vim aborts. **This is the
  "`iw`/`aw` with a count across blank lines" item above, and it is NOT the
  empty-line root cause.** It cannot reach `aw`/`aW`.
- **`aw`'s take-leading-whitespace fixup eats column-0 indent**, which Vim's
  `include_white` guard does not. `['a.b','\tfoo','cd','cd']` at `[2,2]`,
  `daW`: Vim leaves `'\t'` and registers `foo`; the engine takes the tab too.
- **An aborted counted `c`-object lands one column left of Vim.**
  `['  ','ab']` at `[2,1]`, `4caw<kkk><Esc>`.

None of these is on a route M6 ships; `docs/M6-PLAN.md` fact 2 names
the divergences a stage must avoid.

## Engine architecture notes

- `packages/vim-core/src/state.ts` is the reducer core: `step(state, key)`.
  - `step()` now wraps `dispatch()` with `recordChange()`, the `.` recorder. It
    watches what a key *did* rather than asking each command to declare itself,
    so a command added later cannot silently forget to be repeatable.
  - `applyLinewise()` — doubled ops synthesize Vim's `nv_lineop`:
    `cursor_down(count-1)` (fails ONLY from the last line) + first-non-blank
    landing (except yank, which keeps the column).
  - `runOperator()` — per-op cursor/register/undo rules. Its optional flags are
    now a named object (`RunOperator`) rather than a tail of booleans:
    - `fromObject` — a linewise **object** pulls the yank cursor to column zero
      (`yip`), a linewise **motion** leaves the column alone (`yy`, `y_`).
    - `fromVisual` — Vim's `oap->is_VIsual`. It implies `fromObject`, and it
      **suppresses `op_delete`'s linewise promotion**. Buffer and cursor come
      out identical either way; only the register's TYPE differs, so this is
      invisible until something puts the register back.
    - `shiftCount` — a count in **visual** mode multiplies a shift.
  - `stepVisual()` — the anchor (`visualStart`) is fixed and the cursor moves,
    so every motion extends a selection for free. It leaves visual mode
    *before* running the operator and must carry `pending.register` across.
  - `insertKey()` — one code path for live insert keys AND counted-repeat
    replay, because a counted insert repeats RAW keystrokes.
  - `finishInsert()` performs **blockwise replication**. `session.blockRows`
    now carries `pad` (`A` pads a short row, `I` and `c` skip it),
    `toEndOfLine` (`<C-v>$A`) and `landCol` (where the cursor ends up).
- `motions.ts`: `fwdWordWalk` (`fwd_word`), `moveWordEndBackward`
  (`bckend_word`), `moveParagraph` (`findpar`) and `moveSentence` (`findsent`).
  The virtual end-of-line position is load-bearing throughout. `MotionContext`
  has `oneMore` (Vim's `one_more`), set only from visual mode.
  `incPos`/`decPos`/`fwdWordWalk` are exported **because `textobjects.ts`
  reuses them** — do not re-implement them there.
- `marks.ts`: marks, the jumplist, and the adjustment both need. The adjustment
  is modelled as *(first differing line, net line-count delta)* — exact for the
  pure insertions and deletions that matter, a deliberate approximation for an
  edit that deletes and inserts at once. It is applied in **`mutate()` as well
  as `commit()`**: `o`/`O` open their line long before `<Esc>`, so a shift
  deferred to `finishInsert` would compare two buffers that both already
  contain the new line.
- `keys.ts`: **one key is one token, and the plain character wins.** `<lt>`,
  `<Space>`, `<Bar>`, `<Bslash>` and `<gt>` are notation ALIASES that resolve to
  `<`, `' '`, `|`, `\` and `>` — not named tokens of their own — because a
  keyboard delivers the character and a second token for the same key diverges
  from real Vim on whichever side is not the one the engine checks. Adding a
  named alias for a key that already has a printable spelling re-introduces
  that bug; `tools/goldens/keynotation.ts` resolves all five the same way, and
  the two parsers must agree on behaviour even though they share no code.
  `render` is the exact INVERSE of `tokenize` (M3's recorder depends on it) and
  escapes a literal `<` as `<lt>` — but **only when the rendered suffix holds a
  `>` for it to reach**, so `<<` still displays as `<<` in a hint. Fixed at M3
  Wave A; `docs/CHECKLIST.md`'s M3 section has the measurements.
- `dot.ts`: the `.` record — resolved-command tokens **plus** raw insert
  keystrokes. Count digits are stripped from the tokens and stored separately
  (`Pending.dotKeys` is maintained alongside `keyBuffer` for exactly this),
  because a count on the `.` *replaces* the whole effective count rather than
  multiplying it.
- `textobjects.ts`: objects return an `OperatorRange` directly. The traps, all
  measured: `end_word`'s `stop` flag; quotes are **chained** not paired
  disjointly; `i{` is genuinely linewise when the braces sit on their own lines;
  `di(` searches AHEAD across lines despite `:h ib`.
- `operators.ts`: `OperatorRange` has three kinds — charwise (`end` EXCLUSIVE),
  linewise, and blockwise (`endCol` INCLUSIVE, plus `toEndOfLine` for `$`
  blocks; use `blockRowEnd()` rather than reading `endCol` directly).
- `put.ts`: the register's TYPE decides the shape of a put, not the key.
- `undo.ts`: every node stores `changeStart` (Vim's `uh_cursor`).
- `registers.ts`: uppercase append promotes to linewise if either side is
  linewise, and two blocks stack **ragged**. `forcesNumbered` now covers
  `% { } ( )` and `` ` `` — all of which write **both** `"1` and `"-` on a
  small single-line delete.
- `search.ts` / `vimregex.ts`: `/ ? n N * #` are ordinary `MOTION_KEYS` entries
  (`n`/`N`, pure, read `state.searchPattern`) plus a `/`/`?` accumulator shaped
  exactly like `f`/`t`'s single-char wait, just running to `<CR>` instead of
  one key — so both got dot-repeat and operator-pending composition for free.
  `*`/`#` must search from the identified word's OWN start column, not the raw
  cursor column, or a backward search mid-word re-finds the word it is
  standing on instead of skipping past it.
- `macros.ts`: recording is raw keystrokes, mirroring `dot.ts`'s insert-session
  half — replaying `macroText()`'s rendered string back through `tokenize()`
  would be lossy. `macroReplaying` (distinct from `.`'s `replaying`) suppresses
  re-capture into an ACTIVE outer `q` recording without also suppressing `.`'s
  own dot-record — `excmd.ts`'s `:normal` reuses this exact flag for the same
  reason, see below.
- `subst.ts`: `:s`'s own module, deliberately NOT folded into `excmd.ts` —
  the file header there already scopes it out ("commands that don't need
  substitution logic"). Pure, like `motions.ts`/`search.ts`: a delimiter-based
  argument grammar (any punctuation but letters/digits/`\ " |` as delimiter;
  an escaped delimiter survives as a literal character in both pattern and
  replacement), matching built directly on 4b's `vimregex.ts` — which already
  turns `\(`/`\)` into real JS capture groups, so this module only adds the
  REPLACEMENT-side escapes (`&`/`\0` → whole match, `\1`–`\9` → capture group,
  `\\x` → `x` literally). `findNextMatch` is the one function `state.ts`'s
  confirm loop calls repeatedly; the eager (`g`-only) path never touches it,
  going straight through `substituteRange`'s single pass instead.
- `state.ts`'s `:s` orchestration — measured with a scratch probe before
  writing any code, several results refuting a first guess:
  - the pattern (resolved — empty reuses `state.searchPattern`) writes
    `searchPattern` AND `searchDirection: 'forward'` AND the `"/` register
    unconditionally, even on total failure, mirroring `/`'s own early-write.
    Dropping the `searchDirection` write is the easy mistake: a bare `n`
    right after a FAILED `:s` still needs to repeat the pattern it just
    recorded, and `n`/`N` refuse to move at all when `searchDirection` is
    `undefined` — caught by a golden, not anticipated.
  - unlike `:d`, `:s` writes NO other register — confirmed via probe that
    the replaced text never touches `"`/`"1`.
  - undo mints a node only once a substitution actually lands (E486 mints
    nothing) — `:s`'s `u_save` is deferred past the search, unlike `p`'s,
    which runs before the register lookup that can fail. Cursor on success is
    the first non-blank of the LAST line that actually changed, not
    `range.last`; `changeStart` (`u`'s landing spot) is the range's FIRST
    line, matching `doExDelete`/`doExMove`.
  - the `c`-flag confirm loop is `pending.awaiting: 'confirm-subst'`, the same
    shape `command-line`/`search` already use, carrying a `SubstJob` (fixed
    params + running tally + the ONE match currently up for a decision).
    `y`/`l` splice via `mutate()` (no undo block yet, exactly insert mode's
    session pattern) and search onward; `a` loops the same splice-and-search
    internally without re-entering the pending machinery, so it can resolve
    an entire multi-line range from ONE key. **The oracle can only drive ONE
    confirm response correctly per `:s` invocation** — a genuine `-es`/
    `feedkeys` limitation, confirmed against a real pty (see harness notes
    below) — so the sequential `y`/`n`/`a` behavior across several matches is
    pinned in `semantics.test.ts` instead of a golden.
- `state.ts`'s `:g`/`:v` orchestration (`doExGlobal`) — measured against real
  Vim 9.1 with several scratch probes, three results contradicting the
  original design sketch's own default assumptions:
  - **undo is coalesced into ONE node for the whole command**, not one per
    processed line — measured with `undotree().seq_cur`: a single `u` fully
    restores every line `:g/a/d` deleted at once, and a second `u` press is a
    true no-op with nothing left below it. This is the one point where `:g`
    diverges from every other multi-step feature in this file, which mints a
    node per edit. The fix is NOT routing every sub-command through `mutate()`
    (the design sketch's fallback plan) — each body invocation is left to
    self-`commit()` into a scratch copy of the state exactly as it would
    standalone, registers-and-all, and only that scratch copy's OWN N-node
    undo chain is discarded at the end in favor of one `pushUndo` bridging the
    ORIGINAL undo tree straight to the final buffer. Marks/jumps/pcmark are
    NOT rebuilt from a single before/after diff the way undo is — a
    scattered, non-adjacent edit set (`:g/[ace]/d` on `a b c d e`) proves a
    single `lineShift(before, after)` computes the WRONG final position for a
    mark that survived (verified by hand: it would land two lines short) — so
    those three fields are carried forward from the scratch copy's own
    already-correct incremental shifting instead, and only undo/pending get
    overwritten.
  - **a per-line body failure never aborts the loop** — confirmed for both an
    ordinary `:s` pattern-not-found (E486) and a nested `:g`/`:v` (E147):
    every originally-matched line is visited regardless, and in real Vim the
    nested-global exception only ever escapes AFTER the whole loop finishes,
    never mid-loop. This engine goes one step further and never surfaces an
    aggregate failure for the outer call at all — deliberately simpler than
    replicating Vim's actual split, where a nested global whose OWN cmdline
    carries an explicit range throws E147 but a rangeless one is a true
    silent no-op (verified: zero exception, zero buffer change, either way).
    Both collapse to the same immediate `invalid-global` rejection here,
    thrown on every attempt regardless of whether it carries a range.
  - **a confirm-flagged `:s` body is rejected up front, before touching
    anything** — no cursor move, no match scan, nothing. This is the one
    spot the design sketch flagged as "pending" that a probe fully resolved:
    real Vim genuinely DOES drive its confirm loop from inside `:g` (the
    cursor walks to the last matched line even when nothing ends up
    confirmed, because the harness's `-es` stdin runs dry mid-prompt with no
    response queued) — but since this project's oracle already cannot drive
    one plain `:s ... c` session past its first response (4e's own finding),
    asking it to drive one from inside `:g` on top of that is unmeasurable.
    Failing loudly and completely, rather than silently reproducing whatever
    partial state the harness happened to leave behind, is the deliberate
    choice — and it makes this one case impossible to pin as a golden (real
    Vim's cursor move vs. this engine's total no-op is a genuine, permanent
    divergence), so it is pinned directly in `semantics.test.ts` instead.
  - the matched-line set is a `K.Marks`-shaped record keyed by ascending
    numeric strings, built once before the body ever runs — `Object.entries`
    hands back the earliest remaining entry for free, `K.adjustMarks` drops
    an entry whose own line a prior iteration's edit already swept away
    (Vim's own mark-based skip), and a body that inserts new lines never
    grows the set, so newly-created lines are never visited. All three fall
    out of reusing `marks.ts`'s existing machinery — **except one shape it
    cannot represent**, caught only by hand-testing against the exact
    scenario the design brief flagged as a priority (a `:m`/`:t` body):
    `K.lineShift`'s "first differing line + net delta" model reads a
    net-ZERO-delta edit as "nothing moved," which is wrong for a body that
    REORDERS lines without changing their count — `:g/x/m$` on a
    scattered-match buffer silently mispositioned every match after the
    first. `remapMatchedByContent` (next to `doExGlobal`) is the fallback:
    a real line-content LCS between before/after, used only when
    `K.lineShift` returns `null` for a genuinely-changed buffer, so a
    reordered match is followed to its new index instead of ignored.
    Approximate only for genuinely duplicate-content lines, where content
    alone can't disambiguate identity — real Vim's line-pointer tracking has
    no such gap.
  - the pattern (resolved — empty reuses `state.searchPattern`) writes
    `searchPattern`/`searchDirection: 'forward'`/the `"/` register
    unconditionally, mirroring `:s`'s own early-write, and BEFORE checking
    whether anything actually matched — zero matches is then a silent no-op
    in real Vim (confirmed: no exception, no message, unlike `:s`'s E486),
    which this engine represents as the existing `pattern-not-found`
    rejection reusing `state`'s already-pattern-written copy, so the
    resulting buffer/cursor state matches even though internally it is
    modelled as a failure.
- `excmd.ts`: pure like `motions.ts`/`operators.ts` — a range parser, command-
  name resolution, and pure line-splice helpers for `:m`/`:t`. `state.ts` owns
  every side effect. `:` is `pending.awaiting: 'command-line'`, the same shape
  `/`/`?` already use — not a new top-level mode, even though `Mode` has
  carried an unused `'command-line'` variant since M0 (like
  `'operator-pending'`). Two things worth knowing before touching `:normal`:
  - it does **not** shift-adjust its ranged targets the way marks do — measured
    against real Vim, `:1,2normal dd` runs at FIXED line numbers 1 and 2,
    picking up whatever now sits at line 2 after line 1's removal, not the
    original line 2. `clamp()` alone handles a target running off a shrunk
    buffer's end.
  - its inner keys reuse `macroReplaying` (see `macros.ts` above), and MUST
    start from a fresh `pending` — the outer `:...<CR>` left `pending.awaiting`
    at `'command-line'`, and without resetting it the first replayed key
    re-enters that branch and gets appended to the command text instead of
    running.
  - `recordChange` excludes `before.pending.awaiting === 'command-line'`
    outright: an ex command must never become the `.` record itself.

## Harness notes

- **Never run two fuzz or triage processes in the same checkout at once**
  (found at M6 Wave A). `runVim` writes `tools/goldens/.work/spec-<tag>.json`
  and `out-<tag>.json` under fixed tags, so concurrent runs overwrite each
  other's batches and report garbage. It looks exactly like a
  non-reproducible baseline: two agents measured about 10 of 1785 ids in
  common. Run sequentially, or in separate worktrees (each has its own
  `.work/`), and seed 1 reproduces id for id.

- **A case ending mid-recording used to corrupt the next case in the same
  batch** (found at M6 Wave D authoring Automation, fixed 2026-09-27).
  Batching prefixes of a stage route — `mmjqq0`, then `mmjqq03wh` — left
  `reg_recording()` on, so the second case's first `q` stopped the leftover
  recording instead of starting its own: three false register mismatches that
  one-process-per-case runs never showed.
  `s:Setup()` now stops any open recording (a typed `q` through the same `'xt'`
  path, before `s:ResetRegisters()` clears what it wrote, and throws if the
  recording is still on). Zero committed golden bytes changed. It bit fuzz,
  triage and ad-hoc route checkers, never `goldens:verify`, which re-runs every
  case alone. `@@`'s last-register memory still leaks (README detail 12).

- `gen.vim` wraps **each group in its own `try`** — E353 raises a catchable
  exception out of `feedkeys`, and one `try` around the whole loop abandoned
  every remaining group.
- Cases that mean to fail declare `expectError: true`. Note that a *beep* is not
  an exception: `u` with nothing to undo reports no error, so declaring one
  there is itself flagged as a problem.
- Reading Vim's `'[` and `']` marks is the fastest way to learn what region an
  operator actually used. A scratch probe harness that reuses `gen.vim` with an
  extra `eval()` hook — for `undotree().seq_cur`, `getpos()`, `getjumplist()` —
  is worth rebuilding on day one of Wave 4; nearly every semantic decision in
  Wave 3 came out of one. **Have it run keys through `keynotation.ts`**, or
  `<Esc>` gets typed into the buffer as literal text.
- **`feedkeys(..., 'xt')` cannot drive more than one `:s ... c` confirm
  response per invocation.** Found in 4e with a scratch probe: five `y`
  keystrokes against five matches on one line produced only ONE replacement,
  with `mode()` still reporting `c` afterward — later responses aren't
  misapplied, just silently dropped. Confirmed as an `-es`/`feedkeys` artifact
  rather than real Vim by driving actual interactive Vim through a Python
  `pty`: the identical five keystrokes there produced all five replacements
  and Vim's own "5 substitutions on 1 line" message. This is the pty-oracle
  candidate Wave 3e's decision flagged as unresolved — it turned out to be
  `:s`'s confirm flag, not macros — and the decision held: goldens stay
  restricted to single-response-resolving confirm cases, and the sequential
  behavior is pinned in `semantics.test.ts` off the pty transcript instead of
  building a pty oracle. `docs/CHECKLIST.md`'s harness-limitations section has
  the full writeup.
- **`:edit!` also pushes a phantom jumplist entry** — the same class of
  per-case setup leak `tools/goldens/README.md`'s detail 8 already documents
  for undo history, just for the jumplist instead: `getjumplist()` right
  after `:edit!` holds one entry at the file's opening line, before
  `cursor()` ever runs. `s:Setup()` now runs `silent! clearjumps` right
  after `delmarks!` — found by fuzzing 4g, when a case's very first `<C-o>`
  (with nothing of its own ever having jumped) popped that entry instead of
  correctly finding an empty jumplist. A full regenerate changed zero bytes
  of every committed golden.

## Known open edges

- `[[ ]]` section motions are not implemented. `H M L` are **decided**: core
  stays viewport-free and they arrive at M1 fed a window height + topline.
- `o`/`O` with `autoindent` don't copy the indent (baseline is `noautoindent`).
- `curswant` is captured in every golden but not compared. Deferred
  deliberately, tracked in the checklist.
- `EngineSnapshot`'s missing history is **closed as of M2 Wave A** — the undo
  tree, `.` record, marks, jumplist, `pcmark`, `lastFind`, macros, `keyPolicy`,
  `visualStart` and `lastVisual` all round-trip now. Still excluded on purpose:
  the **insert session** and an in-progress **`q` recording**, both being
  half-finished commands that a reload does not resume. Three traps if you touch
  this, all of which fail SILENTLY rather than loudly:
  - `UndoState.nodes` is a `Map` and `KeyPolicy`'s sets are `Set`s, and
    `JSON.stringify` renders both as `{}`. The only thing that catches it is
    re-snapshotting a restored engine and diffing the JSON, which
    `engine.test.ts` does.
  - `restore()` rebuilds through the ordinary constructor, so the saved cursor
    gets `clamp(..., allowEndOfLine: false)`. That is wrong for visual mode,
    where `$` legitimately sits on the end-of-line NUL (fact 4 above) — a
    restored `v$` was one character short, and `v$d` stopped joining the next
    line up. Re-clamped with `true` for visual now, mirroring `gv`. A test whose
    selection stops short of the line end cannot see this.
  - a restored `undoState.current` naming a node the save does not contain makes
    every `u` a silent no-op; `rebuildUndo` falls back to the fresh root.
  - **the fourth, added at M2 Wave E: a mid-visual restore lands MID-COMMAND, so
    the keys already spent on the selection have to come back too.**
    `#pendingKeys` was dropped outright on the premise that "a restore lands at
    rest" — which the visual-mode preservation two bullets up had already
    falsified. A restored `v$` then `d` resolved a ONE-keystroke `d` where the
    live engine resolved a three-keystroke `v$d`: buffer, cursor, mode and
    registers all identical, and the SCORE silently cheaper, so a stage saved
    mid-selection came back refunded. `pendingKeys` is now in `EngineSnapshot`
    and is recorded **only in visual mode** — recording it in any other
    half-typed state (insert, replace, an `awaiting` accumulator, a bare count or
    operator) carries a value `restore()` then discards, which breaks round-trip
    idempotence; `session.test.ts`'s locked-key property catches that within one
    run, its counterexample being a bare `2` followed by a locked key. Every
    other in-flight command forfeits its keys with the half-command itself, the
    same rule `feed()` applies to a command aborted by a rejected key — and that
    rule is REUSED for the one overlap rather than restated: `restore()` rebuilds
    `pending` empty even in visual mode, so a selection holding a half-typed
    motion or count (`vf`, `vj2`) loses that half as well, and exactly
    `pending.keyBuffer` is sliced off what gets recorded. `vf` records `v`.
- The blockwise register's WIDTH is not modelled — the comparator maps any
  `\x16…` type to `blockwise` and ignores the width, so a width-only divergence
  would not be caught today.

## Commit shape of Waves D and E, and the one thing a bisect will hit

Both waves are committed as of 2026-08-20 — **`da7a5e1`** *M4 Wave D: the game
remembers, and the test that was guarding nothing*, then Wave E, which is the
commit carrying this paragraph. Every other wave in this repo landed as one
commit of its own and these two keep that, so the history still says what each
wave was. Three notes survive the commits, because each one is invisible from the
log:

- **`pnpm install` fails at Wave D alone, and no staging order avoids it.** One
  `pnpm-lock.yaml` holds both `zod` (Wave D) and `@playwright/test` (Wave E), so
  whichever commit it lands in, the other commit's manifests disagree with it —
  and `ci.yml` installs with `--frozen-lockfile`, which is an error on exactly
  that disagreement. It landed with Wave D. Only regenerating a D-only lockfile
  would have avoided it, which is not worth it for one intermediate commit. Both
  commits go out together so CI runs on the tip, where the pair is consistent.
  Anything that checks out `da7a5e1` on its own — a bisect, mostly — needs a
  plain `pnpm install` first. Nothing after Wave E is affected.
- **`apps/web/src/runner.tsx` is whole in Wave D, blur fix included.** The file
  carries both waves: Wave D's `initialSnapshot`/`onSnapshot` wiring and Wave E's
  `blurAfter` calls in the outcome overlay. Wave D's `app.tsx` passes both props,
  so holding the file back would have made `da7a5e1` fail to typecheck — worse
  than a slightly impure commit. The blur calls are inert on their own and rode
  in early.
- **All three docs are whole in Wave E.** `docs/{CHECKLIST,HANDOFF,M4-PLAN}.md`
  were each written to at Wave D and again at Wave E, so none of them splits.
  They cost nothing either way: no build reads them.

**`graphify-out/` is now ignored** — 1.5 MB at the repo root from graphify, a
local analysis tool, none of it part of this project. It was untracked and in no
ignore file, which meant a single `git add -A` would have swept half a megabyte
of generated HTML into a wave commit. `.gitignore` gained `graphify-out/` with a
comment saying whose output it is. That decision was deliberately left open
during M4 — M4's done-when 7 enumerates exactly which root files the milestone
was allowed to touch, and whether another tool's output belongs in *this*
project's ignore file was not M4's call to make quietly. It is made now, on
purpose, and it is the third root edit past what done-when 7 lists.

## What comes next

**M6 Wave E (Acts IV–V) is done as of 2026-11-07**: three stages, 13 in the
campaign, 2123 tests. `docs/CHECKLIST.md`'s Wave E block has the detail. One
tool fix there matters to earlier waves: `tools/par-search.ts` used to return
the first goal it generated, which is wrong once a move types several keys (a
word, a `/` or `:` line). Re-run the same day on every stage that types (Two
Worlds, Change & Build, Precision Objects, The Echo, Automation): no new
bypass. Automation's first edit reads "CHEAPER" (`jwwwhD`) only because a local
search drops the `mm`/`qq` setup that later edits need, which is convention
18's known blind spot.

**`docs/REMAINING.md` (2026-10-24) is the one-page roll-up of everything still
open** — M6 Waves E–G, the proposed M7 horror layer, and the standing debts —
re-verified against source and the gate on that date.

**M4 (`apps/web`) is DONE as of 2026-08-20** — all five waves A–E against
`docs/M4-PLAN.md`, and all seven of its "M4 done when" criteria swept explicitly
in `docs/CHECKLIST.md`. The fourth package exists, the app's walls stand up, the
stage runner plays (all four shipped stages completable with real keystrokes,
each at par, and the difficulty asymmetry holding in the shell), the front door
is a real `VimEngine` whose command line IS the shell's, the game remembers
(settings, progress, unlock state and a mid-stage snapshot in `localStorage`,
plus a procedural drone that starts only after a user gesture) — and there is
now an automated gate over all of it. The per-item record is in
`docs/CHECKLIST.md`'s five M4 blocks.

**M5 (Act I authored end to end) is DONE as of 2026-09-06** — all four waves
A–D against `docs/M5-PLAN.md`, written before any of it started, the same rule
M1–M4 each followed: the spine (`curriculum.md`, `story-bible.md`), stage 1 in
the editor, stages 2–3 with Act I's curriculum row closed, and the first
`startling` beat in Act I with the E2E test that proves Gentle Mode suppresses
it. Every wave's per-item record is in `docs/CHECKLIST.md`. **M6 (Acts II–VI) is
the next milestone; its plan is `docs/M6-PLAN.md` (2026-09-25). Waves A (the
`vim-core` debts), B (the game-layer debts), C (Act II, all five stages) and D
(Act III, both stages) are done; Wave E (Acts IV and V) is next.**

**What Wave B leaves for the content waves.** Each of these is invisible from
the code until a stage trips on it:

- **`command-used` matches the command's `keys` as typed, not its `shape`.**
  Author patterns against the same notation as `solution`:
  - `"a<C-r>` carries its register prefix, so `^<C-r>$` misses it.
  - A `:s…/c` confirm session resolves as ONE command with the answers
    appended (`:%s/a/b/gc<CR>yn`), so `/c<CR>$` never matches a real one.
  - A count is the pattern's business: `^\d*<C-r>$`.
- **A command that failed never satisfies it, and since Wave A a counted
  overshoot fails.** `3<C-r>` with one change to redo redoes it, beeps, and
  does not count. The undo boss is therefore won by a redo that succeeded.
- **"Its own failure" is decided in `session.ts`, and core's failure keys are
  not the typed keys** for an empty put (`""p`) or any visual command. The rule
  (`CAN_FAIL_INSIDE`) compares keys only for replays and ex commands. A new
  replay-shaped command belongs in that regex.
- **Declare undo keys in `teachesKeys`.** `isExemptUndo` reads it, and a stage
  that teaches `u`/`<C-r>` without declaring them can never be played clean by
  its own route.
- **Every new stage from Act II on must press a key an earlier stage teaches**,
  and a count prefix no longer counts on its own. `<Esc>` still does, which is a
  known weakness recorded in `tools/spaced-repetition.ts`.
- **`hintFor` takes an `EditorState` now** and replays the rest of the route
  through `step()`. Any state core grows later is covered automatically. Tier 2
  (off the route) matches on the buffer. Since 2026-09-27 the candidate's step,
  pressed from the player's state, must also come to rest back ON the route,
  meaning tier 1 accepts the result. It need not land on the route's own
  cursor. Before this, a motion right after an edit (Wave D's Automation draft,
  `j` after `D`) was hinted forever. Now a player that no step can bring back
  gets `undefined`. The lookahead judges with the caller's `skipSolved`, and
  only the route's last command may count reaching the end. It is one step
  deep, so a hint that needs pressing twice to rejoin the route is refused.
- **`docs/M6-PLAN.md` was untracked while Waves A and B ran**, so no worktree
  could read it. Every agent read it from the main checkout. Commit it with the
  waves.

**What M6 Wave D leaves for Acts IV–VI: a beat's trigger can be an all-of
array, not only one condition.** Authoring "the undo boss" needed a beat to
say "reached the final buffer, AND reached it by redo" — a fact no single
condition kind can state, since `command-used` alone is true on the FIRST
matching command anywhere, including one played long before the buffer
settles. `schema.ts`'s `beatTriggerSchema` is
`z.union([conditionSchema, z.array(conditionSchema).min(2)])` — `min(2)`
because a one-element array is never the canonical form, so there is exactly
one spelling of "this beat needs one condition" (write it bare). Read a
beat's conditions with `beatConditions(beat)`, never `beat.on` directly, and
evaluate them with `rules.ts`'s `allConditionsHold` (the same function `win`
uses) rather than a second `.every(evalCondition)`. The editor authors this
through `draft.ts`'s `triggerConditions`/`triggerFromConditions` and
`conditions-panel.tsx`'s `ConditionList`, the same widget `win` already used —
no new UI concept, just the same one applied to one more field. A stage
whose beat needs "this tick, AND the win state" is the shape to watch for:
if a beat's condition is also true well before the moment the beat is meant
to mark, it needs a second condition pinning it to the state that tick
actually produces, not a rewrite of the first condition.

**What Wave D shipped, and the one fact it found that no plan predicted.**
`act1-word-power` carries `still-moving` — `"You have stopped noticing it move.
It has not stopped."`, `startling: true`, firing on `keystrokes-over: 5`, which
is keystroke 6 of the stage's own solution at all three presets. It is the first
beat in the corpus to use `keystrokes-over` as a *beat* condition, and it was
written back through `readDraft` → `exportStage` — the editor's own call — so the
bytes are byte-identical to a save from the export pane (1814 out, 1814 back).
`apps/web/e2e/gentle.spec.ts` is the other half: two tests, 6/6 → 8/8.

**The fact: where a startling beat sits in `stage.beats` is a content decision,
and nothing enforces it.** `session.ts:302` iterates the array in authored order
and `runner.tsx`'s reducer is last-write-wins over one commit, so on a tick where
two beats fire the LATER entry owns the single `.dialogue` node. The shipped
solution never collides — but `jjllf,`, which is what a player reaches for before
they know `f`, fires `counted` and `still-moving` together at keystroke 6. With
the startle last, a jump-scares-ON player sees it and never reads `counted`'s
*it does not close around you*, while a Gentle Mode player does: **comfort buying
strictly more reassurance**, which is M3 Wave E's inversion rebuilt out of array
position rather than out of the flag. `still-moving` is therefore FIRST. No
schema rule, no validator and no test pins that, so it is written in three places
on purpose — here, `docs/story-bible.md`, and `gentle.spec.ts`'s own header.

Three more Wave D facts worth not rediscovering:

- **`:set magic` is load-bearing in `gentle.spec.ts`.** Threat cadence is a
  difficulty dial, so on `verymagic` the follower has not reached the cursor by
  keystroke 6 and `counted` — the control the Gentle run reads — has not fired.
  The Gentle side's `.dialogue` is then EMPTY rather than holding the control.
  The spec asserts the preset so a changed fixture fails on the line that names
  the cause.
- **The status-line read in front of every `.dialogue` read is the vacuity
  guard.** Proved by mutation rather than asserted: with the assertion point
  moved to keystroke 4 and the route left complete, removing `· 6/8 keys` makes
  the Gentle test **pass** — it reads a line that was never suppressed because
  the beat had not fired yet.
- **`max: 5` is defended by nothing.** The schema's budget floor reads
  `stage.lose` and its par floor reads `stage.par`; neither walks `beats`. A
  typo'd `max` silently orphans the beat and only `gentle.spec.ts` notices. And
  `jj43l` wins the stage in 5 keystrokes, skipping both beats — inherent to a
  keystroke trigger, since a beat is not a gate.

**What Wave B shipped.** `act1-two-worlds` went from seven fields to ten, every
one of them through the editor's panels: a real key gate
(`["ioO", "hello,", "later", "<Space>"]` — `d`, `x`, `w` and `:` are locked and
rejected in character), `teachesKeys ["ioO", "<Esc>"]`, par **9 → 18**, the
solution `ihello, <Esc>olater<Esc>O<Esc>`, a win on
`buffer-equals ["hello, world", "", "later"]`, and Act I's named story beat
`hello-world`. **Both `o` and `O` are now pressed by a shipped solution** — M5's
done-when 2 and the one substantive hole in Act I. The route has no motion in it
at all: three insert sessions, `i` for the greeting, `o` for the last line, `O`
for the blank between them, and `O` is the one of the pair a motionless stage
cannot substitute for the other.

**Wave B's four findings, and the first two change what M5's boundary can be:**

- **The plan's "paired E2E updates" list is short by one spec.**
  `first-run.spec.ts` plays stage 1 more than any other file — `0/9 keys`, the
  solution key for key, `9 keys, par 9 — exactly par`, and the solution again in
  the 2x-display test — and no list in `M5-PLAN.md` mentioned it.
- **The E2E suite is not the only hardcoded consumer.** Three unit files read the
  shipped stage and assert on its contents: `hints.test.ts` (the solution's step
  list), `session.test.ts` (a win from nine keys, plus a `:q`/`:w` test that
  needed the stage to be **ungated** — it was the corpus's only ungated stage, so
  gating it left none, and that test now builds its own), and
  `apps/editor/src/draft.test.ts` (that the fixture is exactly seven fields with
  no `allowedKeys`). **That last one is the test Wave A said did not exist**: its
  correction to fact 3 checked `packages/game` and not `apps/editor`, so the
  silent-deletion risk was real, one directory over. Both of its cases now use an
  inline literal, the same repair Wave A made in `schema.test.ts`. Eight files
  changed, not the five done-when 8 allows; the rule that still held is the one
  worth keeping — **no schema, engine, renderer or editor change.**
- **A latent bug in `schema.test.ts`'s corpus sweep, tripped for the first time.**
  Its "plays its own solution with no key rejected" case built the policy inline
  as `{ allowed: expandKeySpecs(stage.allowedKeys) }`, a second copy of
  `gating.ts`'s rule missing `ALWAYS_ALLOWED`. No gated stage's solution had ever
  pressed `<Esc>`, so nothing caught it until stage 1 became one — and it then
  failed with `<Esc>` "key-locked" while the schema, the shipped session and
  `validate:stages` all agreed the solution was fine. It calls `stageKeyPolicy`
  now.
- **The editor's recorder could not be driven here, and `validate:stages` is
  exactly what stood in.** The browser automation available in this environment
  cannot synthesise a space keydown (it delivers `event.key: ""`, which
  `keyTokenFor` rightly refuses), so the playtest could not type `hello, ` and
  `arm as solution + par` was unreachable. `solution`/`par` went in through the
  metadata panel — the same `field-set` action arming writes through — and the
  check arming would have run is `replayAtPresets`, which `recorder.ts` documents
  as `validate:stages`'s own loop through the same public API. Anyone authoring
  the rest of Act I by hand should know the recorder is the better route when a
  human is at the keyboard, and that nothing about the pipeline is broken.

**Wave A's own three findings, all of which shrink or move later work:**

- **The seven-field proof already existed, so Wave A wrote no new fixture test.**
  `schema.test.ts`'s *resolves every default* has parsed exactly the seven fields
  `act1-two-worlds` ships since M2 Wave B, and `gating.test.ts:13` pins
  absent-means-ungated. Both use inline literals, so growing stage 1 destroys
  neither — the plan's fact 3 named a risk that does not exist. What *was*
  missing is the converse: nothing proved the seven are all REQUIRED, so a
  `.default()` on one of them would have dropped the floor to six silently. One
  test now covers that, mutation-checked five ways (only that test catches a
  default on `par`; the older case catches the rest).
- **`act1-word-power` omits four keys, not two.** Its `teachesKeys` expands to
  `f t ; , w e W E`, leaving `b`, `B`, **`F` and `T`** undeclared against the
  curriculum row — all four already in `allowedKeys`, so Wave C's declaration is
  four specs rather than two. The per-skill measurement is in
  `docs/curriculum.md`.
- **The Gentle Mode E2E hole is narrower than M4 stated.** It is not that no
  shipped stage authors a `startling` beat — `act2-grammar-awakens` has authored
  one since M2 (`aside-removed`). It is that the E2E suite plays only the three
  Act I stages, none of which has one, so nothing in the suite is ever
  suppressed and `gentle.test.ts` remains the only place the filter removes a
  beat. Wave D's job is unchanged; the reason for it is now stated correctly.

**Three things the plan established against source that change what M5 is**, and
the first is the one that will bite anyone who skips the plan:

- **M4's E2E suite is hardcoded to Act I's exact numbers** — `shell.ts` seeds
  the `bestKeystrokes`, the specs assert `par N — M over` verbatim, and the
  asymmetry spec rests on `act1-word-power`'s authored `keystrokes-over: 20`. So
  editing any Act I par, solution, buffer or budget turns `pnpm test:e2e` red by
  construction. M5 has no wave that touches content alone; each stage wave
  carries its spec update and ends with the gate green. **Wave B measured that
  this understates the coupling** — `first-run.spec.ts` is a fourth E2E file the
  plan's list omits, and three unit files read the shipped stage too. See Wave
  B's findings above; the numbers now in the specs are stage 1's post-Wave-B
  ones (18/18, and 20 for the reload detour).
- **`act1-two-worlds`'s seven-field thinness WAS a proof, and is not any more.**
  `CHECKLIST.md` recorded it as the proof that authoring a stage takes seven
  fields. Wave A measured that `schema.test.ts` and `gating.test.ts` carried the
  claim in inline literals, so growing the stage was safe there — and Wave B
  found `apps/editor/src/draft.test.ts` asserting it against the real file, which
  Wave A's check had not looked at. Stage 1 is ten fields and gated now;
  `schema.test.ts`'s `minimal` const is where the seven-field floor lives.
- **`docs/stage-schema.md` stays unwritten, and is now closed as decided.**
  `schema.ts` is the authority and already comments the four rules an author gets
  wrong (absent-vs-empty `allowedKeys` 402, `teachesKeys ⊆ allowedKeys` 415, the
  par floor 441, the budget floor 448); a prose mirror is a second authority that
  goes stale, which is the argument M4 already used for refusing a Zod mirror of
  `EngineSnapshot`. `docs/curriculum.md`'s last section carries the pointer.
  `MergedPlan.md` took a dated revision note; `PlanA.md` and
  `docs/{M2,M4}-PLAN.md` keep their mentions on purpose, as the record of what
  was true when they were written.

`H`/`M`/`L` are still unconsumed and are explicitly not M5 — the camera exists in
front of the engine, but teaching them is a stage in a later act.

`pnpm test:e2e` is the new command. Six Playwright tests in `apps/web/e2e/`,
chromium only, ~3 seconds, `retries: 0`; `playwright.config.ts`'s `webServer`
starts `pnpm dev` itself, so it is one command from a cold checkout and there is
no second way to start the game. CI runs it as a separate `e2e` job — the first
end-to-end suite this repo can run in CI at all, because Playwright brings its
own browser while every Vim-dependent script cannot.

Twelve things a newcomer needs from those five waves:

- **`@vimorror/stage-view` is the browser-shared presentation kit**, and the
  reason it exists rather than living in game or render is a dependency rule,
  not taste: `stage-cells.ts` needs BOTH, game must not depend on render and
  render must not know stages. Anything both apps draw with belongs here.
  `getFontAtlas()` is now the only legal way either app bakes an atlas, and
  `CELL_W`/`CELL_H` (9x18) are the one shared cell geometry.
- **The plan said three editor import sites; there were four.**
  `recorder.test.ts` imports `keyTokenFor` too. Grep, don't count from a doc.
- **Playwright landed at Wave E with the specs it runs**, not at Wave A with the
  other root edits, because `playwright test` with zero specs exits 1 and a red
  CI job would have stayed red for three waves. Three traps it cost, all
  measured: `reducedMotion` is **not** a top-level test option in 1.62 (it goes
  in `contextOptions`), `deviceScaleFactor` is the opposite (top-level, because
  `devices['Desktop Chrome']` sets it there and top-level beats
  `contextOptions`), and `page.keyboard.type(':play')` needs its `Enter` as a
  **separate** `press` — the same terminator rule the browser tool has.
- **An auto-retrying matcher can wait out the very race you are testing.**
  `expect(body).toBeFocused()` passed against a button that really did hold focus
  after a click, because the overlay unmounted mid-retry and focus fell back to
  the body on its own. Anything about a transient state wants a single-shot
  `page.evaluate`. This is how Wave E's one real bug was nearly missed after it
  had already been found.
- **`0/9 keys` is not a gate that the stage can take a key.** The status line
  prints `view?.keystrokes ?? 0` on the runner's FIRST commit, before the session
  effect has run, so a spec that types on seeing it feeds `sessionRef.current ===
  null` and the keys vanish. `stageReady()` waits on `post-fx`, which is set
  inside the atlas continuation and therefore strictly after the session exists.
  Between two stages even that is not enough — `post-fx` is already resolved from
  the run before it, because the renderer effect depends only on the atlas scale
  — so a transition waits on the status line showing the NEW stage's tally.
- **`computer{action:"key"}` sends `comma`/`semicolon`/`space` as
  multi-character `event.key` values**, which `keyTokenFor` correctly refuses — a
  browser-driven playtest then silently records fewer keystrokes than you sent.
  Send the literal `,` and `;`; a literal space the tool cannot express at all
  (`key` splits on whitespace), so dispatch that one as a `KeyboardEvent` with
  `key: ' '`, which is what a real browser sends. The tool also **does not
  activate a focused button** — Enter arrives as a trusted keydown and no click
  follows, proved against a plain `<button>` the app never touches — and
  coordinate clicks are in the **screenshot's** frame, not the viewport's. Click
  by `ref`. **`Return`, `colon` and `exclam` are multi-character too** — use the
  literals `:` and `!`, and spell Enter **`Enter`**; Enter also has to be its own
  tool call, since `: p l a y Enter` in one batch loses it every time. And a
  `KeyboardEvent` dispatched on `document` never arrives: both the runner and the
  title stand down for any target that is not `document.body` (that is what lets
  a focused button keep its own keys), so dispatch on `document.body` and let it
  bubble — which is the only way to send that literal space. Ten entries now, in
  the same class as M3's `computer{action:"type"}` and `shift+g` traps.
- **The runner's DPR handling does NOT match M4-PLAN.md, on purpose.** Fact 4
  prescribes sizing the canvas at `cells x cellSize x devicePixelRatio` and
  calling `renderer.resize()`; `GlyphGrid.#drawCell` blits every cell at
  `atlas.cellW`x`atlas.cellH` and nothing else, so that draws a 1x frame into a
  2x buffer and leaves three quarters of the canvas blank. The scale has to reach
  the **atlas** — `getFontAtlas(scale)` is memoised per integer scale (1..3), the
  backing store comes from `atlas.cellW`, the CSS box from `CELL_W`. Forced to
  scale 2 on a 1x display and measured: 1152x288 behind a 576x144 box.
- **A shipped stage does scroll, and the clip has one case a playtest still
  cannot reach.** No stage is taller than its viewport as authored, but play grows
  the buffer: `act2-grammar-awakens` permits `y` and `p`, so `yy` then eight `p`
  reaches `topline: 1` on `verymagic` (measured — on `magic` the full-cadence
  threat catches the cursor first and the stage is lost to
  `threat-reaches-cursor`). At that `topline` the pickup authored on buffer line 1
  draws on frame row 0 and the goal from line 2 on row 1, so the plain shift is
  visible by hand. What is NOT reachable is a rectangle STRADDLING the top edge,
  and structurally so: every rectangle in all four stages is a single row
  (`1..1`, `0..0`, `2..2`, `0..0`). That is the case a test caught and a playtest
  could not, and it is the one that fails silently — `stage-cells.ts`'s `drawable`
  refuses a negative `at.line`, so subtracting `topline` and handing it over makes
  such a wall **vanish** rather than clip. The anchor is clamped to row 0 when the
  far corner is still visible, and deliberately NOT for a single cell (a goal that
  scrolls off must go, not stick to the top row). `frame.ts` is pure so all of
  this is testable at all.

- **The save is a codec, not a serializer, and it never destroys data.**
  `save.ts` wraps a `SessionSnapshot` untouched — `session.ts` had already solved
  the `Set`-JSONs-to-`{}` trap, authored-vs-evolved and the mid-visual clamp, and
  none of it is re-solved. `engine` is left OPAQUE inside the envelope on
  purpose: a Zod mirror of `EngineSnapshot` would be a second authority on core's
  save format, so `VimEngine.restore`'s throw plus `GameSession.restore`'s
  deliberate stage-mismatch throw are the guard, caught in the runner and
  answered with a fresh session. A payload that fails the schema is renamed to
  `vimorror.save.orphan.v<N>`, never deleted — and if the orphan write itself
  fails, the ORIGINAL is left in place rather than removed.
- **`snapshotSchema` is `.passthrough()`, and the test that proves it must use a
  field the schema has never heard of.** Round-tripping a real snapshot does NOT
  prove it: today the schema and `SessionSnapshot` agree exactly, so stripping,
  passing through and rejecting are indistinguishable, and swapping
  `.passthrough()` for `.strict()` survived the mutation until the test was
  fixed. The failure it guards is the next field `session.ts` adds.
- **`GameSession.restore` owns the resumed run's difficulty**, taking it from the
  snapshot by design. So `runner.tsx` reads `session.difficulty` — not its
  `difficulty` prop — for the header and the hint policy: a run left mid-stage
  and resumed after the player changed `:set` at the title continues at the
  difficulty it was really played at, and the header must not claim otherwise.
- **Audio's failure mode is silence, not an error.** An `AudioContext` built
  before a user gesture is not refused — it is created `suspended`, so the code
  runs, the nodes connect and nothing ever sounds. `ensureAudio()` is therefore
  called from ONE `pointerdown`/`keydown` pair in `app.tsx` (capture phase, so
  the runner's `preventDefault` cannot get in front of it), and `audioStatus()`
  is exported so the state can be READ in the browser instead of inferred.
  Measured both sides: `state: 'none'` before any gesture, `running` after.

The plan itself has two load-bearing verified facts, both still standing:
the diegetic `:set` needs zero core changes — measured on a live engine,
`CommandResolved` carries the full typed keys for known AND unknown ex
commands (core's `applyOneSetArg` silently ignores `verymagic`/`magic`/
`nomagic`), so the title screen is a real `VimEngine` buffer and the shell's
whole command vocabulary is one interceptor over `command.keys` — and the
seam lift has no legal home in any existing package (game must not depend on
render, render must not know stages), so Wave A creates the fourth package,
`@vimorror/stage-view` (`stage-cells.ts` + `keyboard.ts` moved verbatim, plus
`font.ts`, the atlas memo extracted from `grid-pane.tsx`). Three things this
repo already decided that M4 inherits rather than re-litigates: those two
files were written to be lifted (their headers say so); the CRT pipeline is
M4's runtime dress and deliberately absent from the editor; and Zustand was
left untaken at M3 explicitly so M4 could decide it — the plan decides
**against**: the shell's loop is a rAF callback reading a ref, the editor's
own proven shape.

**All seven Wave 4 sub-waves are done — Wave 4 as a whole is complete, and so
are Waves 1–4.** The engine itself has no more waves queued.

The scripted demo and the CI workflow are both **done**:

- `tools/demo.ts` (`pnpm demo`) — four self-asserting scenes, each restoring
  an engine from a JSON snapshot, running `d2w` / `ci(` / `qa…q@a` /
  `:%s//g`, then serializing the result and restoring a second engine from
  THAT JSON to prove the round trip is lossless. Expected outcomes are taken
  from already Vim-verified goldens, not hand-guessed. Exits non-zero on any
  mismatch.
- `.github/workflows/ci.yml` — `pnpm typecheck` then `pnpm test`. Goldens are
  pre-generated and committed, so this needs no Vim; `goldens:generate`/
  `:verify` and `test:fuzz` all spawn a real Vim process and deliberately
  stay local-only.

**M0 is formally done** — see `docs/CHECKLIST.md`'s "M0 done when" and the
2026-08-16 revision note there and in `MergedPlan.md`, which dropped "fuzz
clean over 10k sequences" as a one-time gate in favor of treating the fuzz
harness as a permanent, continuously-run tool.

That revision doesn't make the remaining fuzz mismatches unimportant — just
non-blocking. Worth doing early in whatever comes after M0:

- **Triage the remaining fuzz candidates.** `pnpm test:fuzz` still exits
  non-zero over a full 10k run — **1828 mismatches of 10000 at seed 1**
  (**1785** re-measured at `fbfedd3`, **1537** after M6 Wave A),
  measured 2026-08-18, so this is a campaign rather than a handful. Use
  `pnpm fuzz:triage`, which minimizes; two already-isolated bugs and the
  measured method are under "The 2026-08-18 triage pass" above. Run it, pick a handful of the shortest
  remaining mismatches (short atom count = least confounded), and for each
  one determine with a scratch probe against real Vim whether it's a genuine
  engine bug (fix it, add a golden, same as this wave's four) or a
  fuzzer-alphabet artifact (exclude the offending combination from
  `fuzz.ts`, document why, same as this wave's `COUNT+'0'` exclusion). Note
  that the `<`/`>` exclusion this list used to name alongside it is **gone as of
  M3 Wave A** — `tokenize` now resolves `<lt>` to `'<'`, which is a self-closing
  spelling with no bare bracket to mis-pair, so the shift operators are fuzzed
  again and immediately added real finds (count-on-shift multiplying the indent,
  `<` over a tab-indented line) to this same backlog. Two patterns worth checking first, since they showed up
  repeatedly: visual blockwise register TYPE (not just the
  already-documented width) coming back linewise/charwise where real Vim
  keeps it blockwise, and `iw`/`aw` with a count spanning several consecutive
  blank/whitespace-only lines.
- ~~`docs/curriculum.md` / `story-bible.md` / `stage-schema.md`~~ — **closed at
  M5 Wave A, 2026-08-20.** The first two are written and own their content; the
  third is closed as decided-not-written, `schema.ts` being the authority. They
  were tracked in `docs/CHECKLIST.md`'s "Docs written at M0" section and never
  part of the formal "M0 done when" gate.
- `H`/`M`/`L` — unblocked since M1 Wave A locked `Camera`'s `{topline,
  height}` shape, and deliberately kept OUT of M1 (`M1-PLAN.md` explains
  why: it is pure `vim-core` grammar work touching zero render files).
  **Two things measured on 2026-08-18 that change how it has to be picked up**,
  because this entry used to end "author a golden family" and that is not
  possible:
  - **`H`/`M`/`L` are UNGOLDENABLE with the current harness** — the same class
    as the mode goldens, and for the same reason. Under `-es` there is a
    nominal window (`winheight(0)` reports 23) but it is **never scrolled**:
    after `20G` then `zz` on a 40-line buffer, `line('w0')` stays at 20 and
    `line('w$')` reports 40. Driving real interactive Vim through a Python
    `pty` at the identical 24-row size gives topline 9, botline 31 — and
    **every value differs**: `H` is 9 interactively against 19 under `-es`,
    `M` is 20 against 30, `L` is 31 against 40. So the oracle cannot see this
    feature at all, and the route is 4e's precedent: pin the semantics in a
    hand-written test off a pty transcript, exactly as the sequential
    `:s ... c` confirm behaviour is pinned in `semantics.test.ts`.
  - **The semantics themselves are now measured**, so that probing is done.
    At topline 9 / botline 31 / `scrolloff=0`: `H` → 9, `M` → 20 (the midpoint
    of the visible range), `L` → 31, `3H` → 11 (`topline + count - 1`), `3L`
    → 29 (`botline - count + 1`). Still to probe before writing code:
    `scrolloff`, first-non-blank landing, clamping at the buffer's own ends,
    linewise operator composition, and the jumplist/pcmark push these three
    make as jump motions.

  Worth stating plainly: **nothing consumes `H`/`M`/`L` until M4** puts a real
  camera in front of the engine, so building the viewport plumbing now is
  speculative. The measurements above are the part worth having early, and they
  are recorded so the next attempt does not start by rediscovering that the
  harness cannot help.
- M2 (`@vimorror/game`) has its plan: **`docs/M2-PLAN.md`**, waves A–E.
  **All five waves are done — M2 is complete, and all six of its "M2 done when"
  criteria were swept explicitly at Wave E.** A was the `vim-core` debt M2 rests on
  (`EngineSnapshot`'s missing history and `CommandResolved` never firing for a
  one-key command); B is the stage schema — `packages/game/src/{schema,
  entities,index}.ts`, three hand-authored `content/stages/` fixtures, and
  `pnpm validate:stages`; C is the loop — `tick.ts`, `rules.ts`, `gating.ts`,
  `session.ts`, every fixture now WINNING through `session.feedKeys(stage.
  solution)` head-lessly; D is the dials — `difficulty.ts`, `hints.ts`,
  `scoring.ts`, `gentle.ts`; E is the wrap-up — `GameSession.snapshot()`/
  `restore()`, the director-determinism test one layer up, and the two open
  decisions. `docs/CHECKLIST.md`'s M2 section carries what building each taught. Wave C settled its three inherited decisions — one
  resolved command is one tick (insert session included), entity coordinates
  stay static under buffer edits, and standing in a threat is safe because
  `reached` requires the threat to have MOVED onto the cursor (zero chase gap
  → no move → no reach) — plus one of its own: lose is evaluated before win
  on the same tick. `docs/M2-PLAN.md`'s Wave E entry and `docs/CHECKLIST.md`'s
  "Wave E — wrap-up, and the open-item ledger" hold **every** open item Waves
  A–D found, deferred or left behind, split into what Wave E closed and what is
  deliberately carried past M2. **The second list is where to start on whatever
  comes next**; nothing in it belongs to M2.
- **The three Wave E facts a newcomer would otherwise rediscover the hard way:**
  - **`GameSession.snapshot()`/`restore()` splits state into AUTHORED and
    EVOLVED, and that split is the whole design.** Evolved state is carried: the
    engine, the LIVE entity positions, the four tallies, the outcome, the fired
    beats, and the difficulty and comfort settings — nine things a reload used
    to drop in silence, three of them added by Wave D. Authored state is NOT:
    `win`/`lose`/`beats`/`par`/`solution`/`allowedKeys` are re-read from the
    `Stage` the host passes to `restore()`, so a stage corrected in M3's editor
    re-gates an old save instead of a stale policy living on inside it. `#lose`
    is re-derived by the ordinary constructor rather than becoming a tenth
    carried field. `stageId` guards the seam and **throws** — the one loud
    failure on a surface where everything else fails quietly, because a play
    restored onto the wrong stage runs perfectly and evaluates the wrong
    conditions. `#firedBeats` is a `Set` and JSONs to `{}`, so it travels as an
    array; only a re-snapshot-and-diff test sees that class of failure, which is
    why the keystone has one.
  - **The keystone test earned its cost on its first run**, finding the
    mid-visual keystroke refund written up under "Known open edges" above. The
    shape of it matters more than the fix: every test that already existed
    compared buffer, cursor, mode and registers, and all four matched. What
    diverged was the resolved command's COUNT — which is why the session-level
    test compares **event streams** rather than end state alone (ticks, threat
    moves and beats all travel in the stream, so one equality pins the tick
    count, the live entity positions and the fired-beat set at once). And
    because all 23 new tests passed immediately, they were **mutation-tested**
    rather than trusted: 17 mutants, 16 dead on the first sweep, and the lone
    survivor — the key-policy re-derive, indistinguishable from copying — got
    the one test that separates them. The sweep ended at 19 mutants, zero holes.
  - **Both Wave E decisions came out "don't build it", and the measurements are
    the argument.** No per-stage difficulty override: difficulty is the PLAYER's
    choice, no dial would consume a stage-level one, and "this stage is harder"
    is already authorable in `par`, a `keystrokes-over` budget, threat placement
    and `allowedKeys`. And a replay can still hide an undo from the clean-run
    flag — but the surface is `@`/`:normal` and **not** `.` (measured: `xxu`
    then `.` repeats the `x`, since an undo is not a change and never enters the
    dot record), recording counts its own `u` normally (`qauq` is three resolved
    commands, so only the REPLAY is opaque), and the tempting
    `undoState.current` watch was measured and rejected: it catches a macro body
    of a bare `u` and misses `xu` outright, because the pointer returns to the
    very node it started from while the buffer really was edited and really
    undone. The real fix is core surfacing a replay's inner resolved commands.
- **The four Wave D facts a newcomer would otherwise rediscover the hard way**,
  all measured rather than assumed:
  - **A keystroke budget is a hard fail on `nomagic` ALONE.** `MergedPlan.md`'s
    difficulty table says Normal scores it "not enforced", so the DEFAULT
    session no longer loses to `keystrokes-over` — a behaviour change to Wave
    C, whose two budget tests now name the preset. It reaches `rules.ts` as a
    FILTERED lose list, never a branch: that is what "difficulty is pure
    modifier config" means in practice.
  - **Core already clamps the positions "motions clamp instead of failing"
    names.** `w` past the last word lands on the last character and reports no
    failure at all; `3w` overshooting does the same; `l` at EOL and `h` at
    column 0 have nowhere else to go. So `verymagic`'s motion dial only
    swallows the in-character LINE — the command still resolves, still costs,
    still ticks — and it silences an aborted operator (`dfz`) with it.
  - **Undo detection reads the command SHAPE, and a register prefix reaches
    undo.** `"au` really undoes (the register is ignored, as in real Vim) and
    resolves as `"au`, so `isUndoCommand` strips counts AND register prefixes
    in any order. `U` is an unknown key here and `:undo` an unknown command, so
    the complete list is `u`, `<C-r>`, `g-`, `g+`.
  - **A suppressed beat is marked FIRED.** Gentle Mode and the jump-scare
    toggle filter at the emission point only, so buffer, ticks, entities, score
    and outcome are identical either way — which is what lets one player's
    replay reproduce under another's comfort settings.
- **M3 (`apps/editor`) has its plan: `docs/M3-PLAN.md`**, waves A–E, same shape
  as M1's and M2's. **All five waves are done — A and B on 2026-08-18, C, D and E
  on 2026-08-19 — and all six "M3 done when" criteria were swept explicitly at
  Wave E** (see `docs/CHECKLIST.md`'s M3 section for the sweep with numbers).
  Wave E is the round trip: `export-pane.tsx` (the export had no reader, so a
  browser without File System Access could not get a stage out at all and nothing
  but a human could check what the editor writes) and
  `content/stages/act1-word-power.json`, Act I stage 3, **every byte of it
  produced by the editor UI** — buffer typed, both entities painted on the grid,
  panels filled, solution `jjf,;www` recorded on the playtest capture box and
  armed at par 8, then read out of the export pane byte-identically (same SHA-256
  on both sides) and committed. Wave A was the
  two debts M3 rests on, both in packages rather than `apps/`: `keys.ts`'s
  `render`/`tokenize` round trip (see the `keys.ts` bullet under "Engine
  architecture notes" above) and `schema.ts`'s `StageInput` export, the AUTHORED
  shape an editor must edit instead of the parsed `Stage`. Zero golden bytes
  changed and the fuzz mismatch count is unmoved at a fixed seed. **Wave B is the
  first `apps/` package** — `apps/editor`, React 19 + Vite on port 5174
  (`pnpm dev:editor`, with a `.claude/launch.json` entry so it is previewable):
  the document model (`draft.ts`), the pure stage-to-cells skin
  (`stage-cells.ts`), File System Access open/save (`files.ts`), the reducer, and
  the dual pane with live sync. 1544 tests (from 1483), zero golden bytes
  changed, demo 4/4. Waves C–E are structured editing, the recorder, and the
  round trip; the plan's five verified-against-source facts are still the part
  worth reading before picking them up — two of them REMOVE work the older plan
  docs still list (the stage validator already shipped; no Zustand).
- **The six Wave E facts a newcomer would otherwise rediscover the hard way**,
  all measured rather than assumed:
  - **`f`/`t`'s TARGET character is gated by `allowedKeys`, and no schema rule
    warns you in time.** `KeyPolicy` is checked per KEYSTROKE, so `fd` needs `d`
    permitted — and granting `d` to an Act I movement stage hands the player the
    delete operator three acts early. The first recorded route died on exactly
    this (`d  You have not been given that key yet.` in the playtest log). The fix
    that generalises: jump to a character the stage ALREADY permits for its own
    sake — `act1-word-power` targets `,`, which is in `";,"` as the reverse-`f`
    motion. `stageSchema` does check the solution's tokens against `allowedKeys`,
    but only once a route exists, so this is a design constraint on the BUFFER,
    not something to discover at validation time.
  - **A stage can lose on `verymagic` while winning on `magic` and `nomagic`, and
    the easiest preset being the fatal one is not a bug.** `threatPeriod: 2`
    **skips** a chase step (`session.ts`: `ticks % period === 0`), it does not slow
    one down — so at half cadence a threat sits somewhere ELSE, not merely further
    away. Measured with a per-tick probe: authored at `0:28..0:31` the follower was
    still at `1:27..1:30` on tick 3 and stepped onto `2:28..2:31` exactly as `;`
    put the cursor on column 31, while full cadence had already dragged it left to
    `2:26..2:29` and it never touched. **Difficulty is not monotone for a
    positional threat.** This is what `validate-stages.ts`'s three-preset loop and
    `recorder.ts`'s `replayAtPresets` are for, now demonstrated on a stage nobody
    wrote to demonstrate it — and it surfaced in the editor at record time rather
    than on a red build, which is the whole argument for running the gate there.
    **The fix that matters is not placement.** Re-anchoring the follower made the
    GOLDEN route safe at all three presets and left the property untouched for
    every other route — an adversarial review then found a learner drilling the
    taught key `E` losing on `verymagic` at keystroke 6 and winning on the other
    two. Since the mechanism is structural, any lethal chaser has this shape, so
    the shipped stage makes Act I's follower **non-lethal** and leaves the first
    fatal threat to Act II, where `act2-grammar-awakens` already is one.
  - **A stage can be hostile to every route but its own and pass every gate.**
    `stageSchema` compares only the SHIPPED solution against `par` and the budget;
    `validate-stages.ts` replays only the shipped solution. The first draft of this
    stage set `keystrokes-over` to 12 *because* that was the pure-`w` route's exact
    cost, which read as elegant and meant an `e` drill overran by one keystroke and
    died **on the goal cell one tick after the win beat fired**, and a single
    exploratory `b` cost the stage. **Set a budget from the worst route you would
    still call correct, never from the second-best one** — `par` is what a good
    route costs, the budget is what a wrong APPROACH costs. Shipped at 20: every
    word-motion drill wins at every preset, only character-crawling loses, and only
    on `nomagic` where the budget is enforced.
  - **`startling` marks a startle, not a mood — a beat that teaches a rule can
    never carry it.** `gentle.ts` promises "all mechanics and story intact; startle
    beats and look-away tricks off", so flagging the beat that says *standing in
    this thing is survivable* meant exactly the player who most needed telling was
    the one not told, measured with `comfort: {gentle: true}`. `act2-grammar-awakens`
    had it the right way round already: explanatory beat unflagged, eerie beat
    flagged.
  - **Standing in a threat is safe, and the shipped stage proves it on its golden
    route.** On `magic`/`nomagic` tick 3 leaves the cursor at `2:14` inside the
    follower's `2:11..2:17`; `reached` requires the threat to have MOVED onto the
    cursor, and one already covering it has no gap to close. The `counted` beat
    fires precisely there. It does not fire on `verymagic`, where the follower is a
    line behind on that tick — the condition is simply accurate, and nothing in the
    gate reads beats.
  - **A render is not a `try` block, and Wave E put a serializer in one.**
    `exportStage` throwing was fine from `save()`, which catches it into a notice;
    the export pane made it a blank page. Reachable and reproduced: **`JSON.parse`
    is iterative in V8 while `JSON.stringify` recurses per level**, so `readDraft`
    (which checks only `buffer`) admits a 10,000-deep document that `stageFileName`
    and `parseDraft` both survive and `exportStage` alone kills with a `RangeError`
    — unmounting the React tree and the issues pane about to explain the file.
    `draft.ts`'s `safeExportStage` is the guard, the third door in the family
    `drawableEntities` and `listOf` already cover — **and catching is only half of
    it**: below the throwing band the same shape SUCCEEDS, turning a 2KB file into
    a 2MB export and an 8KB file into 32MB, which costs about a second of blocked
    main thread per keystroke and leaves the issues pane mounted but unreachable.
    `MAX_SHOWN_BYTES` bounds it at 1MB, `stage-cells.ts`'s `MAX_FRAME_COLS` being
    the same ceiling in the same spirit.
  - **Driving React panes programmatically has two batching traps that read as
    editor bugs.** A whole drag dispatched in ONE task paints nothing (`onDown`
    sets `drag` with `setState`; `onUp` reads the same render's closure), and so
    does arming a palette tool and clicking in the same task. And reading the
    export pane in the call that mutated the draft returns the PREVIOUS value —
    the same class as Wave D's "the assertion must be a separate tool call".
- **The five Wave D facts a newcomer would otherwise rediscover the hard way**,
  all measured rather than assumed:
  - **`par` is the recorded TOKEN count, and `session.keystrokes` is the wrong
    number that happens to be equal.** `schema.ts` compares
    `tokenize(solution).length > par`, so par must be at least the token count;
    keystrokes counts only RESOLVED commands. They diverge exactly when a key was
    rejected (`x` on act2: 1 token, 0 keystrokes) and agree at every clean win,
    because a win is evaluated inside a tick and therefore lands at rest with
    every fed token belonging to some resolved command. `recorder.ts` carries both
    and the keystone asserts the equality rather than the code assuming it — which
    is also why the mutation sweep's lone survivor (`par: rec.keystrokes`) is a
    genuinely equivalent mutant and not a hole.
  - **A rejected key and a FAILED command are opposite shapes, and only one of
    them blocks arming.** A failed command still resolves — `dfz`, or `k` at line
    0, emits `InvalidCommand` AND `CommandResolved` — so it ticks, costs a
    keystroke, and stays armable, exactly as `validate-stages.ts`'s header claims a
    human route may. A rejected key returns early, forfeits `pending.keyBuffer`,
    and never ticks, so the recording cannot be repaired by dropping it: the
    surviving tokens would splice a dangling operator onto whatever came next.
  - **The recorder must refuse on ANY `KeyRejected`, not only the fed key's, and
    the hole is reachable.** A rejection from INSIDE a replay (`@a`, `:normal`)
    surfaces on the same stream with a different key and forfeits nothing, so
    `schema.ts`'s top-level-token check cannot see it while `validate:stages` —
    which filters every `KeyRejected` — can. Measured: a stage gated to `l` alone,
    replayed with `xlll`, **wins with `x` rejected**. So `replayAtPresets`'s `won`
    flag carries the rejection term as well as the outcome, or the editor blesses a
    route CI fails.
  - **A real browser puts the SHIFTED character in `event.key`, so `keyboard.ts`
    reads `shiftKey` for exactly one thing** — letting `shift-Tab` out of the
    capture box, which otherwise consumes `<Tab>` and `<Esc>` and is a keyboard
    trap. Uppercasing from `shiftKey` instead would be wrong on every non-US
    layout. **The preview automation is the trap here**: `computer{action:"key",
    text:"shift+g"}` delivers `{key: 'g', code: '', shiftKey: true}`, so the engine
    correctly reads a `g` operator prefix and waits; a bare `"G"` reproduces a real
    keyboard. And `computer{action:"type"}` cannot drive the pane at all — it
    inserts text without firing `keydown`.
  - **The live session cannot live in the reducer, so the plan's `mode` field does
    not exist.** A `GameSession` is mutable and un-serialisable; a `mode` in
    `store.ts` beside a session held in a ref elsewhere is two sources of truth for
    one fact. `app.tsx` holds a `PlayView | undefined` in `useState` and its
    presence IS the mode — which is also what lets ONE `GridPane` draw the draft
    while editing and the session while playing, with no second canvas. The two
    surfaces that read their feedback back through the grid (the buffer textarea,
    the paint tool) freeze while a session runs; the panels stay live, because
    raising `par` mid-playtest is exactly the edit an author wants.
- **The four Wave C facts a newcomer would otherwise rediscover the hard way**,
  all measured rather than assumed:
  - **"Every schema field is reachable from the UI" cannot be a test, so it is a
    conditional type — and the plan's own answer for it does not work.** The plan
    said the guard is that "the panels build off the `StageInput` type rather than
    hand-listed field names", but a panel is not introspectable: being typed on
    `StageInput` forces nothing about whether a given FIELD has an input rendered
    for it, and a test can only check the list it already knows. So each pane
    exports `EDITS` (the fields it owns, `satisfies readonly (keyof StageDraft)[]`)
    and `app.tsx` asserts the four lists cover `keyof StageDraft` between them,
    verified to fail on purpose. It is half of a pair: `draft.ts`'s `FIELD_ORDER`
    guard already forces a new field to be EXPORTED, so a field added to
    `stageShape` can be neither silently unauthorable nor silently dropped from
    every save. `CONDITION_KINDS` needs the same treatment for the same reason —
    a Zod `discriminatedUnion` exports no runtime member list, and M3 may not add
    one to `schema.ts`.
  - **An empty input box is an ABSENT field, and exactly one field makes that
    load-bearing.** `allowedKeys` omitted is ungated while `allowedKeys: []` is
    rejected outright, so `specsOrAbsent` maps an empty textarea to `undefined` and
    the editor can never emit the one value of that field that is never right. The
    rule generalises for free everywhere else, and it is what keeps `options` from
    materializing: `withOption` returns `undefined` once the last override is
    cleared, so the export never carries an `"options": {}` the author is not
    writing. The alternative — substituting a `0` or an empty array — invents a
    value the author did not choose and reports a different error about it.
  - **A `<select>` whose value matches no option silently renders the FIRST one.**
    Measured in the browser on a hand-edited file: a `lose` condition that was
    `null` displayed `cursor-on`, the editor asserting a kind nothing in the draft
    said. One branch in `ChoiceField` covers both real cases — a missing value
    shows the field's placeholder (or `(unset)`), an unmatched one shows
    `<value> (unknown)` — which is also what keeps a stale entity reference visible
    while the issues pane complains about it, instead of quietly reading as the
    first entity in the list.
  - **A list field off a hand-edited FILE need not be a list, and the fix must not
    filter.** `readDraft` admits `{"win": 3}` on purpose (the schema reports it on
    the next render), so `listOf` substitutes `[]` rather than letting a panel's
    `.map` throw and take the issues pane down with it — Wave B's blank-page lesson
    on four new panels. But it never DROPS a malformed member, because the panels
    write back by index and dropping one would renumber the survivors and send the
    next edit to the wrong one; the item-level reads are guarded individually
    (`entity.at?.line`) so a malformed entity can still be edited rather than only
    skipped the way `drawable` skips it for drawing.
- **The five Wave B facts a newcomer would otherwise rediscover the hard way**,
  all measured rather than assumed:
  - **A malformed entity used to blank the whole editor, and the fix is a
    RENDERABILITY check, not a validation rule.** `kind: "walls"` — a plausible
    typo — made `ENTITY_SKIN[kind]` undefined, `skin.fg` threw from inside a
    `useEffect`, React unmounted the tree, and the issues pane that was about to
    say `entities.0.kind: Invalid enum value ... received 'walls'` never
    rendered. Two siblings from the same hole: a missing `at` throws on `.col`,
    and `glyph: 7` survives all the way to `GlyphGrid`'s
    `cell.char.charCodeAt(0)`. The guard is `stage-cells.ts`'s `drawable`, at the
    one point every render routes through — it asks *can this be drawn*, never
    *is this valid*, because `schema.ts` remains the only authority on the second
    question and is already reporting on the same draft. `Object.hasOwn` rather
    than a bare index, for the reason `schema.ts` documents on `KEY_MACROS`:
    `kind: "toString"` would otherwise find an inherited function and pass.
  - **The frame is an ALLOCATION, so it needs a bound — and the bound belongs at
    the end-of-line position, not at a cap.** A hand-edited `col: 1e9` made
    `padEnd` throw `RangeError: Invalid string length`; `col: 1e6` built eighteen
    million `Cell`s and then set `canvas.width` past the 65535 a browser accepts.
    A `MAX_FRAME_COLS` cap fixed the crash and the BROWSER then showed why the
    cap was the wrong fix: a 512-column frame is a 4608-pixel canvas that
    squeezed the buffer pane down to its own label. The frame now stops one
    column past the longest line — the only reason to exceed it is an entity at
    the legal end-of-line position — so a runaway number cannot size the preview
    at all. The cap survives for a runaway LINE, which has the same shape and no
    other bound. The quiet member of the family is a FRACTIONAL col:
    `line * width + col` becomes a STRING key on the cells array, and the entity
    then renders with neither tint nor glyph.
  - **`GlyphGrid`'s cursor is an exact inversion, so it goes INVISIBLE on a
    mid-grey cell.** The M1 checklist's claim that a `difference` blend is
    "visible on any `fg`/`bg`" is false: the danger band is roughly 112..143 per
    channel, where `|c - (255 - c)|` drops to a couple of values. A stage's spawn
    very often sits on a painted cell, so every `ENTITY_SKIN` background and
    `TEXT_BG` is dark, and a test asserts the inversion delta against a NUMBER
    rather than against the table. The companion trap is that a palette test
    comparing a cell to `ENTITY_SKIN[kind]` is self-referential and passes for
    any table at all — including one whose foreground equals its own background,
    where the glyph is still stamped, in the background colour, and "never colour
    alone" silently becomes colour alone.
  - **A canvas hands out exactly one context type, and the editor's is 2D.** The
    visible element goes straight to `GlyphGrid` (no CRT pipeline — that is M4's
    runtime dress), which means nothing may ever ask that element for WebGL:
    `getContext('2d')` would then return null and the constructor throws. The two
    things `pipeline.ts` was doing that a direct consumer must do itself are the
    cursor mapping and `invalidate()` after **any** `canvas.width` assignment —
    `diffCells` catches a changed cell grid on its own but not a same-size
    resize, where the diff is empty and the canvas would simply stay blank.
    Alongside it: the font atlas is memoised at module scope AND the memo is
    cleared on failure, because every `bakeFontAtlas` call leaks a `FontFace`
    into `document.fonts` (a set of OBJECTS, so a duplicate is kept rather than
    replacing) plus an `OffscreenCanvas` — two of each under `StrictMode`'s
    double-invoke, and a cached REJECTED promise would make one missing woff2
    permanent for the life of the page.
  - **The textarea normalises line breaks, which is a silent data-loss path for
    content off disk.** A file holding `["a\rb"]` loaded, reported
    `buffer.0: a buffer line may not contain a newline` correctly — and then the
    author's first keystroke split that line in two, moving every `cursor` and
    `entities[].at.line` below it onto different content. That is exactly the
    renumbering `lineSchema` refuses to do on the author's behalf, so `readDraft`
    refuses such a file at the door. Not a duplicate of `lineSchema`: the reason
    is that the editor cannot HOLD the file without changing it. The same door
    checks only `buffer` — the one field no pane can render without — and asserts
    the rest of the draft type, which is what `drawable` above covers on the way
    in.
- **The adversarial review Wave A left unfinished is now done** — re-run at
  Wave C with its four missing lenses plus fresh ones on the loop code: 16
  confirmed findings (every one adversarially verified, plus 2 re-verified by
  hand), all fixed in the same change. The full list is in
  `docs/CHECKLIST.md`'s Wave C section; the headline ones were `<Esc>` being
  lockable (the shipped act2 fixture soft-locked the player in insert mode on
  a key it teaches), a macro halted by a locked inner key mutating the buffer
  while resolving nothing, a mid-insert snapshot whose undo tree lost the
  saved text, and `qa@aq` + `@a` crashing the engine with a stack overflow.

No open design questions carry over from 4f — the one item 4e's handoff
flagged as unresolved (whether `:g` containing `:s ... c` is worth
supporting) is now answered: rejected outright, by design, see the `:g`/`:v`
orchestration notes above.
