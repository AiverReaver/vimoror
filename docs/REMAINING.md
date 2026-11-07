# What is left — snapshot 2026-10-24

Measured against `main` at `d681443` (pulled 2026-10-24, already up to date).
This is a one-page roll-up; the plan of record stays `MergedPlan.md`, the
tracker stays `docs/CHECKLIST.md`, and the M6 decomposition stays
`docs/M6-PLAN.md`. Everything below was checked against source, not only read
from those docs.

## Where the project stands

| Milestone | Status |
|---|---|
| M0 `vim-core` interpreter + golden harness | done |
| M1 `@vimorror/render` (glyph grid, CRT post-FX) | done |
| M2 `@vimorror/game` (schema, rules, gating, hints, scoring, Gentle Mode) | done |
| M3 `apps/editor` (stage editor, solution recorder, validator) | done |
| M4 `apps/web` (title, settings, save, audio, runner) | done |
| M5 Act I authored (stages 1–3) | done |
| M6 Acts II–VI, placement, free-play | **Waves A–E done (E on 2026-11-07); F, G not started** |
| M7 horror layer (director caller) | proposed in `M6-PLAN.md`, no plan written |

Gate, re-run today:

- `pnpm typecheck` — clean
- `pnpm validate:stages` — 13 stage files valid (after Wave E, 2026-11-07)
- `pnpm test` — 2123 passed (40 files, after Wave E)
- `pnpm test:e2e` — 8/8 passed
- `pnpm goldens:verify` and `pnpm test:fuzz` — not re-run here (need local Vim;
  last recorded: 1232 goldens clean, fuzz seed 1 at 1537 mismatches after M6
  Wave A)

Content shipped: 13 of 14 curriculum stages (`content/campaign.json`), Acts
I–V complete. 6 of 7 named story beats authored.

## M6 — the remaining two waves

Order is fixed by `M6-PLAN.md`: F needs Wave B (done); G needs F.

### Wave E — Acts IV and V — done 2026-11-07

`act4-handwriting` (Other Hands), `act5-paint-mode` (Paint Mode) and
`act5-rewrite` (The Same Sentence) ship. Both beats are authored, and the
blunt `:%s` is measured unwinnable in `session.test.ts`. `docs/CHECKLIST.md`'s
Wave E block has the detail. Gate: 2123 tests, 13 stages valid, E2E 8/8.

### Wave F — Act VI and the ending (1 stage, 1 beat, new app code)

- **Stage 13 "The File, Saved"** — `:w`, `ZZ`, `ZQ`. Engine side is ready
  (`ZZ`/`ZQ` added in Wave A). Drop "buffers" from the curriculum row (one file
  is the story's premise; decided in `M6-PLAN.md` fact 3).
- Beat **"the file, saved"**: win on `:w` via `command-used`.
- **Net-new app code — the game has no ending today.** Verified: on the last
  stage `onNext` is `undefined` (`apps/web/src/app.tsx`), a decided session
  ignores input, and `QuitRequested` just returns to the select screen
  (`runner.tsx`). Needs:
  - an end/credits screen;
  - `ZZ` on the final stage ends the game, `ZQ` leaves without saving;
  - a post-win mode where the buffer still accepts keys.
- **Done when:** a new E2E spec seeds a save through 12b, plays 13, sees the end
  screen, then types into the buffer. First E2E spec past Act I.

### Wave G — placement, free-play, wrap-up

- **Placement check.** Verified not started: `unlockedIds`
  (`apps/web/src/progression.ts`) still stops at the first uncompleted stage.
  Recommended rule: open through the furthest completed stage plus one, and let
  each act's last stage serve as its check. Rewrites
  `progression.test.ts:41-43` deliberately. Also removes the re-lock that
  inserting stage 4 caused for returning saves.
- **Free-play rooms.** Recommended: required ordinary stages, one per act II–V,
  ungated (`allowedKeys` absent), real prose/code, `buffer-equals` win, par
  with slack. No schema change.
- Close the M6 block in `CHECKLIST.md`, update `HANDOFF.md`, sweep "M6 done
  when" item by item.
- **Done when:** a fresh save skips Act II by winning its check, every free-play
  room is in the campaign and passes the gate.

## After M6 — the horror layer (proposed M7)

Verified: `VimEngine.director` (`injectEdit`, `injectUndoEntry`,
`rewriteRegister`) has **zero callers** in `apps/` or `packages/game/`, and
render's `Cell.glitch` is unused. Every escalation technique in
`docs/story-bible.md` waits on this:

- Acts I–III: buffer edits itself behind you; status line echoes keys a beat
  late; glyph decay on repeated visits; a stage where `Esc` is dead (conflicts
  with `ALWAYS_ALLOWED` — needs a design decision).
- Acts IV–VI: undo history with edits you didn't make; phantom second cursor;
  Undo flickering away; clinical log-speak; play-stat references (never PII);
  the "same file in undo history" reveal.
- Deferred halves of shipped beats: the undo boss's "glimpse", the pre-seeded
  dirty register for "the macro that isn't yours", the idle-retype in "hello,
  world".

Needs its own plan: a scheduler from beats to `director.*`, plus runner and
renderer work.

## Standing debts (not owned by any milestone)

Engine (`vim-core`):
- Fuzz campaign: `pnpm test:fuzz` not clean over 10k (1537 at seed 1). Use
  `pnpm fuzz:triage` to minimize.
- Known divergences from Vim, still open: `{count}g-`/`g+` past the ends
  no-ops instead of clamping; text objects in charwise visual stay charwise;
  `{count}_` from the last line; `{count}gE` past buffer start; counted
  `iw`/`iW` near buffer end under-delivers instead of aborting; marks set after
  a change then undone (`CHECKLIST.md` "known gap, not asserted").
- Not implemented: `[[ ]]`, `H M L` (ungoldenable, need a pty oracle), `o`/`O`
  with `autoindent`, blockwise register width.

Harness:
- `curswant` captured in every golden, compared in none.
- Mode goldens need a pty oracle.
- Undo-block goldens depend on author-declared `keys:` boundaries.

Game layer (explicitly out of M6):
- Walls and pickups are inert — a wall blocks no motion. Real-time threats
  unbuilt.
- Undo budgets / `'undolevels'=-1` — needs a core option and a schema field.
- `verymagic` silences failures rather than clamping before dispatch.
- `command-used` and undo scoring cannot see commands inside a replay
  (`@a`, `.`, `:normal`).
- A mid-stage save restored after a stage file changes is judged against the
  new stage (`GameSession.restore` checks id only). `SCHEMA_VERSION = 1`, no
  migration. Harmless until `apps/web` is deployed.
- `:play <id>` does not check the lock.

Performance ceilings (marked `ponytail:` in source):
- Hints replay the route per request (`hints.ts`).
- Undo tree stores a whole buffer per node, so saves grow with edits × buffer
  size (`engine.ts`).

Not started anywhere:
- Deployment — `.github/workflows/` holds `ci.yml` only; `apps/web` ships
  nowhere.

## Doc drift found during this pass

- `docs/HANDOFF.md` header and counts stop at M6 Wave D (1900 tests, 1200
  goldens); today is 2103 tests and 1232 goldens after the 2026-10-15/16
  runner and `vim-core` review fixes.
- `docs/CHECKLIST.md` (M5 block, "Found, not fixed") still says `gating.ts`'s
  header reads "16 members"; it was corrected at M6 Wave B.
