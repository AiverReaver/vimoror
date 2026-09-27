/**
 * Hints — the live state diffed against the golden solution's prefix.
 *
 * A stage ships a `solution` in key notation, and M3's recorder will produce it
 * from real play — one action yielding par, the hint data and a regression test
 * at once. This file is the "hint data" third of that, and it derives EVERYTHING
 * from the recorded solution: there is no second hint field in the schema to
 * drift from the route the stage actually ships. (`M2-PLAN.md` left that choice
 * open for this wave; deriving it is what keeps one recording authoritative.)
 *
 * The mechanism, and why it is a replay rather than a key-prefix match:
 *
 * Comparing what the player has TYPED against the solution's keys breaks the
 * moment a player reaches the same place by another route — `2j` versus `jj`,
 * or a wander out and back. So the solution is replayed once through a real
 * `VimEngine`, recording the buffer and cursor after each RESOLVED command, and
 * the hint is chosen by matching the player's live state against that path.
 * Grouping by resolved command is what makes a hint say `di(` rather than `d`,
 * and it costs nothing: core's `CommandResolved` already fires once per return
 * to rest, insert sessions included.
 *
 * M6 measured that "buffer and cursor" is not enough of a state to match on.
 * `x u <C-r>` returns the buffer and cursor to spawn after `u`, so a
 * buffer-and-cursor match at spawn is ambiguous between "about to press `x`"
 * and "about to press `<C-r>`" — and worse, `qa` / `q` (recording) and a bare
 * `:w<CR>` change NEITHER, so ANY command whose net effect on the buffer and
 * cursor is a no-op is invisible to a match that only looks at those two
 * fields. The root cause is not "undo" or "macros" specifically: it is every
 * hidden field `EditorState` carries besides `lines` and `cursor` — the undo
 * tree's position, an open recording, registers, marks, `.`'s record, the
 * search pattern, which macro `@@` repeats. Naming each one here would be a
 * list that grows every time a stage teaches a new corner of the engine.
 *
 * So tier 1 keeps buffer-and-cursor as a CHEAP PREFILTER (most states in a
 * solution are simply not where the player is), but a candidate state is only
 * ACCEPTED once the rest of the route is proven to replay identically from
 * where the player actually stands: `replays()` feeds the remaining steps'
 * keys through core's pure `step()`, starting from the live engine's own
 * `EditorState`, and requires the same buffer, the same cursor, the same
 * pass/fail AND landing back at rest after every step — a recorded step is
 * always a command that resolved to rest, so a simulated step that leaves the
 * engine mid-command (a bare `q` that opens a fresh await-register wait
 * rather than closing the recording it was supposed to close) is a mismatch
 * even though it hasn't touched buffer, cursor or the failed flag yet. Two
 * states that agree on buffer and cursor but disagree on (say) which redo
 * branch the undo tree is pointed at will now diverge the moment the redo
 * actually runs — which is exactly the bug.
 * Nothing about undo, macros, registers, marks, `.`, search or `@@` is named
 * anywhere in this file: replaying the WHOLE state is what covers all of them
 * at once, including whatever M6 adds later that this file never has to learn
 * about.
 *
 * Two tiers, because a lost player is exactly who asks for a hint:
 *
 * 1. **On path** — buffer and cursor match a state the solution passes
 *    through, AND the remaining route replays identically from the player's
 *    actual (full) state. The LAST such state wins, so a solution that
 *    revisits a position hints the later work rather than sending the player
 *    back through it.
 * 2. **Off path** — the buffer matches, and the candidate's step, pressed from
 *    the player's state, puts them back ON the route: it comes to rest, and
 *    tier 1 accepts where it leaves them. The FIRST such state wins: the
 *    player has the right text and has wandered, so the earliest command
 *    that fits is the one that gets them moving again rather than the last.
 *    It need not land where the route's own step does — `j` from the wrong
 *    column is fine when the route's next command is `0` (the Echo's
 *    `u<C-r>`). Until 2026-09-27
 *    the buffer match was all of it, and an Act III draft measured the cost:
 *    "after `D`", whose step is `j`, matched a player a line further down whose
 *    macro was wrong, and it said `j` again after every `j` until `j` was
 *    refused on the last line. Where the step leads is judged with the caller's
 *    `skipSolved`, or a step that reaches the end's buffer and cursor without
 *    winning is hinted forever (`` `m `` before a jumplist the player has
 *    changed) — except the route's LAST command, which is allowed to finish it.
 *
 * With neither matching there is no honest hint, and this returns `undefined`
 * rather than inventing one — a stage whose buffer the player has edited off the
 * solution's route needs `u`, not a keystroke from a path they are not on.
 *
 * **Mid-command, the hint is what is LEFT of the command, never all of it.**
 * The runner shows the hint after every key on `verymagic`, so the hint is only
 * right if typing it literally from HERE is right: after `d`, `di(` would run
 * `dd`; after `f`, `f,` would find `f`. So a live state with a command in
 * flight (a pending operator, an `f`/`r`/`q`/`:`/`/` argument, an insert
 * session, a visual selection) is matched by splitting each step's keys and
 * asking tier 1's own question of the tail: pressed from the live state, does
 * it finish that step and does the rest of the route replay? Nothing reads
 * what the player typed — a tail that replays is right however they got here.
 * Tier 2 does not apply mid-command: it has no replay to prove a tail with,
 * and a whole command typed on top of a half-typed one is exactly the bug.
 */

import { render, step, tokenize, VimEngine, type EditorState, type Pos } from '@vimorror/core';
import type { Stage } from './schema.ts';

/** What the solution is at after one of its resolved commands. */
export type SolutionStep = {
  /** The command as typed, e.g. `di(` — never a bare `d`. */
  readonly keys: string;
  readonly lines: readonly string[];
  readonly cursor: Pos;
  /**
   * True when this command resolved but FAILED — an `InvalidCommand` among its
   * events, the same thing `validate-stages.ts`'s header calls out: a recorded
   * human route may legitimately contain a motion that failed (`dd` on the
   * last line, a `/` that finds nothing) and still resolves and ticks. Recorded
   * so `replays()` can require the SAME step to fail, not merely land on the
   * same text — a step that silently no-ops onto the right buffer is not the
   * same step as one that got there by actually running and failing.
   */
  readonly failed: boolean;
};

/** A bare position in the route: what buffer and cursor look like at some point. */
type RoutePos = {
  readonly lines: readonly string[];
  readonly cursor: Pos;
};

export type Hint = {
  /** What to press next: the solution's next command, or mid-command only what is left of it (`i(` after `d`). */
  readonly keys: string;
  /** How many of the solution's commands are already behind this hint. */
  readonly index: number;
  readonly total: number;
  /** False when only the buffer matched, and this step puts the player back on the route — they have wandered off it. */
  readonly onPath: boolean;
};

/** The stage fields a hint needs: everything the engine starts from, plus the route. */
export type Hintable = Pick<Stage, 'buffer' | 'cursor' | 'options' | 'solution'>;

export type HintOptions = {
  /**
   * Skip the candidate that sits past the solution's last command — the
   * position where there is nothing left to replay, so `replays()` accepts it
   * FOR FREE (an empty remaining route trivially "replays"). That is exactly
   * how a route ending in `:w<CR>` said "solved" to a player who had not saved
   * yet: `:w` changes neither buffer nor cursor, so the state right before it
   * and the state right after it are identical, and without this flag the
   * backward scan finds the (vacuously-passing) AFTER state first and reports
   * no hint at all, rather than the `:w<CR>` the player still needs to press.
   *
   * `GameSession.hint()` always passes this, because it only ever calls in
   * while the session is still `playing` (see its own guard) — a session that
   * has not won cannot honestly BE at the fully-solved state, so a match there
   * is a false positive, never the truth. `hintFor` itself defaults this to
   * `false` and keeps meaning what its own doc always has for a caller asking
   * from wherever a run genuinely ended (a loss screen showing the route the
   * player was on): "past the end is the solved case, not a failure."
   */
  readonly skipSolved?: boolean;
};

/**
 * Replay the solution, capturing the state after each resolved command.
 *
 * No key policy is attached: `stageSchema` has already proven every key of the
 * solution is one the stage permits, so gating here could only fail in ways the
 * stage is already guaranteed against.
 */
export function solutionPath(stage: Hintable): readonly SolutionStep[] {
  const engine = new VimEngine([...stage.buffer], stage.cursor, stage.options);
  const steps: SolutionStep[] = [];
  // An `InvalidCommand` for the command in flight always arrives in the SAME
  // `feed()` call as its `CommandResolved` (measured: a failed command still
  // resolves and ticks, `InvalidCommand` first) — so this only ever needs to
  // survive from one key to the next within a single step, never across one.
  let failed = false;
  for (const key of tokenize(stage.solution)) {
    for (const e of engine.feed(key)) {
      if (e.type === 'InvalidCommand') failed = true;
      if (e.type !== 'CommandResolved') continue;
      steps.push({ keys: e.command.keys, lines: [...engine.lines], cursor: engine.cursor, failed });
      failed = false;
    }
  }
  return steps;
}

function sameLines(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((line, i) => line === b[i]);
}

function samePos(a: Pos, b: Pos): boolean {
  return a.line === b.line && a.col === b.col;
}

/**
 * At rest = no half-typed command anywhere — the same notion `vim-core`'s own
 * `atRest` checks (not exported, so restated here rather than plumbed out for
 * one caller). `recording` is deliberately NOT a barrier, for the same reason
 * it isn't one there: an open `q` recording spans whole commands, it is not
 * itself a half-typed one.
 */
function atRest(s: EditorState): boolean {
  return (
    s.pending.keyBuffer.length === 0 &&
    s.pending.awaiting === undefined &&
    s.insert === undefined &&
    s.visualStart === undefined
  );
}

/**
 * Does the rest of the route replay identically from `start`? Feeds each
 * remaining step's keys through the pure reducer and requires that after
 * EVERY step the buffer, the cursor and the pass/fail outcome all match the
 * solution's own recording of that step.
 *
 * This is the whole hidden-state fix: `start` carries the player's full
 * `EditorState` — undo tree, recording, registers, marks, dot, search pattern,
 * macros, all of it — and none of those fields is read here by name. If any of
 * them disagrees with what the solution's own replay had at this point, the
 * SAME keys will do something different this time (a redo that lands
 * somewhere else, a `q`/`@` that plays back the wrong body, a `.`/`n`/`;`
 * that repeats or finds the wrong thing) and the check fails on its own.
 */
function replays(start: EditorState, steps: readonly SolutionStep[]): boolean {
  let state = start;
  for (const s of steps) {
    let failed = false;
    for (const key of tokenize(s.keys)) {
      const result = step(state, key);
      state = result.state;
      if (result.events.some((e) => e.type === 'InvalidCommand')) failed = true;
    }
    // `solutionPath` only records a step on `CommandResolved`, which fires at
    // return-to-rest — so a genuine replay of `s.keys` must ALSO land at rest.
    // Without this, a step like a bare `q` (closing a recording) replayed from
    // a state that was never recording doesn't close anything: it opens a NEW
    // await-register wait, which touches neither cursor nor lines nor raises
    // `InvalidCommand` — so it would sail past the three checks below and get
    // accepted as "replayed", even though the command that actually ran is not
    // the one the solution recorded. This is the "a lone `q` ... changes
    // neither buffer nor cursor" case the track's own prompt names by name.
    if (!atRest(state)) return false;
    if (failed !== s.failed) return false;
    if (!samePos(state.cursor, s.cursor)) return false;
    if (!sameLines(state.lines, s.lines)) return false;
  }
  return true;
}

/**
 * Tier 1: the LAST route position whose buffer and cursor match `live` and from
 * which the rest of the route replays, or -1. Backwards — `findLastIndex` is
 * ES2023 and the workspace's `lib` is not, which is not worth a root tsconfig
 * edit.
 */
function onRoute(live: EditorState, steps: readonly SolutionStep[], route: readonly RoutePos[], skipSolved = false): number {
  for (let k = route.length - 1; k >= 0; k--) {
    if (skipSolved && k === steps.length) continue; // see `HintOptions.skipSolved`
    const s = route[k]!;
    if (samePos(s.cursor, live.cursor) && sameLines(s.lines, live.lines) && replays(live, steps.slice(k))) return k;
  }
  return -1;
}

export function hintFor(stage: Hintable, live: EditorState, opts: HintOptions = {}): Hint | undefined {
  // ponytail: the path is replayed, and every tier-1 candidate re-verified by
  // replaying its own suffix, per request. Measured worst case — the longest
  // shipped solution (`act1-two-worlds`'s 18 keys / 3 commands), `hint()`
  // called at spawn every time so tier 1 always falls through to a full
  // 3-command replay: ~10µs/call (20k calls, Node 24). Mid-command tries every
  // tail of every step, unfiltered: ~22µs mid-insert on the same route, match
  // or no match. Runner recomputes on every key on `verymagic`, so that is the
  // per-keystroke cost this adds — nowhere near a frame budget. Memoize `solutionPath` per stage, and
  // short-circuit `replays()` on the first buffer/cursor mismatch it already
  // does, if a longer recorded solution or a pathological revisit pattern
  // ever makes this measurable.
  const steps = solutionPath(stage);

  // Mid-command: the tail of some step, proven from the live state (header).
  // From `j = 1`, longest first: never re-type what is typed (`"a"ayy` also
  // replays), and a shorter tail that replays can be another command (`/o<CR>`
  // for the route's `/oo<CR>`).
  if (!atRest(live)) {
    for (let k = steps.length - 1; k >= 0; k--) {
      const tokens = tokenize(steps[k]!.keys);
      for (let j = 1; j < tokens.length; j++) {
        const keys = render(tokens.slice(j));
        if (replays(live, [{ ...steps[k]!, keys }, ...steps.slice(k + 1)])) {
          return { keys, index: k, total: steps.length, onPath: true };
        }
      }
    }
    return undefined;
  }

  // route[k] is where the solution stands BEFORE steps[k] — so route[0] is the
  // spawn, and the hint from any matched state k is steps[k] itself.
  const route: readonly RoutePos[] = [{ lines: stage.buffer, cursor: stage.cursor }, ...steps];

  let index = onRoute(live, steps, route, opts.skipSolved);
  const onPath = index >= 0;
  // Tier 2: the first buffer match whose own step, pressed from here, puts the
  // player back on the route (header). Measured: ~47µs on `act3-automation`'s
  // off-route state, against ~33µs for the buffer-only match it replaced.
  if (!onPath) {
    index = route.findIndex((s, k) => {
      if (k === steps.length || !sameLines(s.lines, live.lines)) return false;
      const after = tokenize(steps[k]!.keys).reduce((state, key) => step(state, key).state, live);
      return atRest(after) && onRoute(after, steps, route, opts.skipSolved && k < steps.length - 1) >= 0;
    });
  }

  // Past the end is the solved case, not a failure: there is nothing left to hint.
  const next = index < 0 ? undefined : steps[index];
  return next === undefined ? undefined : { keys: next.keys, index, total: steps.length, onPath };
}
