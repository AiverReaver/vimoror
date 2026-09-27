/**
 * hints.ts — the live state diffed against the solution's own replay.
 *
 * Two things here are the whole design, and each has a case that fails loudly
 * if it regresses: a hint is a COMMAND (`di(`, not `d`), and a hint is chosen by
 * matching STATE rather than typed keys, so a player who reached the same place
 * by another route is still on the path.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { initState, tokenize, VimEngine } from '@vimorror/core';
import { GameSession, hintFor, parseStage, solutionPath, type Stage } from './index.ts';

const stagesDir = fileURLToPath(new URL('../../../content/stages', import.meta.url));
const loadStage = (file: string): Stage => parseStage(JSON.parse(readFileSync(join(stagesDir, file), 'utf8')));

const nav = () => loadStage('act1-four-directions.json'); // solution: G$
const grammar = () => loadStage('act2-grammar-awakens.json'); // solution: di(G
const insert = () => loadStage('act1-two-worlds.json'); // solution: ihello, <Esc>olater<Esc>O<Esc>

describe('solutionPath', () => {
  it('groups by resolved command, not by keystroke', () => {
    // Four keys, two steps — the reason hints say `di(` instead of `d`.
    const steps = solutionPath(grammar());
    expect(steps.map((s) => s.keys)).toEqual(['di(', 'G']);
    expect(steps[0]!.lines[0]).toBe('delete the () doubt');
    expect(steps[1]!.cursor).toEqual({ line: 2, col: 0 });
  });

  it('a whole insert session is ONE step, exactly as it is one tick', () => {
    // Eighteen keys, three steps — and the hint says the whole insertion rather
    // than the key that opened it, which is what makes `o` and `O` teachable at
    // all: a hint of bare `o` would leave the player in insert mode with no idea
    // what to type.
    expect(solutionPath(insert()).map((s) => s.keys)).toEqual(['ihello, <Esc>', 'olater<Esc>', 'O<Esc>']);
  });
});

describe('hintFor', () => {
  it('hints the first command at spawn', () => {
    const stage = nav();
    // A fresh, untouched engine's own state — the honest "what does spawn
    // look like" rather than a bare {lines, cursor} literal, now that
    // `hintFor` verifies a candidate by replaying from the player's FULL
    // state (see `hints.ts`'s header).
    const spawn = new VimEngine(stage.buffer, stage.cursor, stage.options).state;
    expect(hintFor(stage, spawn)).toEqual({
      keys: 'G',
      index: 0,
      total: 2,
      onPath: true,
    });
  });

  it('advances as the player walks the path', () => {
    const stage = nav();
    const session = new GameSession(stage);
    session.feed('G');
    expect(session.hint()).toEqual({ keys: '$', index: 1, total: 2, onPath: true });
  });

  it('runs dry once the solution is complete — a solved stage has nothing to hint', () => {
    const stage = grammar();
    const session = new GameSession(stage);
    session.feedKeys('di(G');
    expect(session.hint()).toBeUndefined();
  });

  it('a route the solution never takes still gets the state it lands in', () => {
    // `jjj$` reaches the goal without ever typing `G`. A key-prefix hint would
    // have declared the player off-path at the first keystroke; matching state
    // sees the win.
    const stage = nav();
    const session = new GameSession(stage);
    session.feedKeys('jjj$');
    expect(session.engine.cursor).toEqual({ line: 3, col: 14 });
    expect(session.hint()).toBeUndefined();
  });

  it('off the path, hints the earliest command that fits the buffer', () => {
    const stage = nav();
    const session = new GameSession(stage);
    session.feed('j'); // 1:0 — a position the solution never passes through
    expect(session.hint()).toEqual({ keys: 'G', index: 0, total: 2, onPath: false });
  });

  it('gives nothing when the buffer itself is off the route', () => {
    // The honest answer to "I have edited this into something the solution
    // never produces" is `u`, not a keystroke from a path the player is not on.
    const off = initState(['nothing like the stage'], { line: 0, col: 0 }, grammar().options);
    expect(hintFor(grammar(), off)).toBeUndefined();
  });

  it('mid-insert, hints only what is left of the session — the part already typed is not typed twice', () => {
    const session = new GameSession(insert());
    session.feedKeys('ihel');
    expect(session.engine.lines).toEqual(['helworld']);
    expect(session.hint()).toEqual({ keys: 'lo, <Esc>', index: 0, total: 3, onPath: true });
  });
});

describe('the hint policy', () => {
  it('nomagic refuses, and charges nothing for asking', () => {
    const session = new GameSession(nav(), { difficulty: 'nomagic' });
    expect(session.hint()).toBeUndefined();
    expect(session.score.hintsShown).toBe(0);
    expect(session.score.clean).toBe(true);
  });

  it('magic answers on request, and every request counts', () => {
    const session = new GameSession(nav(), { difficulty: 'magic' });
    expect(session.hint()?.keys).toBe('G');
    expect(session.hint()?.keys).toBe('G');
    expect(session.score.hintsShown).toBe(2);
  });

  it('a decided session is frozen for hints too — a score cannot change after the run', () => {
    const session = new GameSession(nav(), { difficulty: 'magic' });
    session.feedKeys('G$');
    expect(session.outcome).toEqual({ status: 'won' });
    expect(session.hint()).toBeUndefined();
    expect(session.score.hintsShown).toBe(0);
    expect(session.score.clean).toBe(true);
  });

  it('a LOST session likewise, though the route is still readable directly', () => {
    const stage = nav();
    const session = new GameSession(stage, { difficulty: 'nomagic' });
    session.feedKeys('h'.repeat(21)); // over the budget, and nomagic enforces it
    expect(session.outcome.status).toBe('lost');
    expect(session.hint()).toBeUndefined();
    expect(session.score.hintsShown).toBe(0);
    // `hintFor` is pure and exported, so a loss screen can still show the route.
    expect(hintFor(stage, session.engine.state)?.keys).toBe('G');
  });

  it('verymagic answers without counting — the run was never clean anyway', () => {
    const session = new GameSession(nav(), { difficulty: 'verymagic' });
    expect(session.hint()?.keys).toBe('G');
    expect(session.score.hintsShown).toBe(0);
    expect(session.score.clean).toBe(false);
  });
});

/**
 * M6's fix: buffer and cursor alone are not enough state to match a hint on.
 * Every fixture below is a command that changes NEITHER (undo returning to
 * spawn, a macro's own start/stop, `:w`) or a command whose correctness
 * depends on state the old matcher never read (a redo tree with an extra
 * branch, a macro register holding the wrong body). None of these use
 * shipped content — M5's lesson, restated in M6-PLAN.md, is that a test
 * reading `content/stages/*.json` breaks when a stage moves.
 */
describe('hidden state — undo, recording and command-used routes', () => {
  // A sentinel `win` that never holds is enough for `parseStage` — none of
  // these fixtures is played to a win, so what it says never matters, only
  // that it does not already hold at spawn.
  const NEVER = [{ kind: 'buffer-equals', lines: ['definitely-not-the-buffer'] }];

  const undoRoute = () =>
    parseStage({
      id: 'undo-route',
      act: 1,
      title: 'Undo Route',
      buffer: ['hello'],
      par: 3,
      solution: 'xu<C-r>',
      win: NEVER,
    });

  describe('x u <C-r> — undo returns to a state buffer/cursor cannot tell from spawn', () => {
    it('hints x at spawn, not <C-r> — the plan\'s own done-line', () => {
      const stage = undoRoute();
      const spawn = new VimEngine(stage.buffer, stage.cursor, stage.options).state;
      expect(hintFor(stage, spawn)?.keys).toBe('x');
    });

    it('hints u after x', () => {
      // The state right after `x` and the state right after the WHOLE route
      // (`<C-r>` redoes the very same edit) are buffer-and-cursor IDENTICAL —
      // a second collision, distinct from fact 5's "after `u` looks like
      // spawn" one. `hintFor`'s own contract says the fully-solved position
      // wins when nothing says otherwise (`HintOptions.skipSolved`'s doc), so
      // this goes through `session.hint()`, exactly as the runner does, which
      // is what actually excludes it — a still-`playing` session cannot
      // honestly BE at the solved state.
      const stage = undoRoute();
      const session = new GameSession(stage);
      session.feed('x');
      expect(session.outcome).toEqual({ status: 'playing' });
      expect(session.hint()?.keys).toBe('u');
    });

    it('hints <C-r> after xu — back at the spawn-shaped state, but now really the redo point', () => {
      const stage = undoRoute();
      const session = new GameSession(stage);
      session.feedKeys('xu');
      // Buffer and cursor here are IDENTICAL to spawn's — this is the exact
      // ambiguity fact 5 measures. Only a replay of what `<C-r>` actually
      // redoes (vs. what `x` would do next) tells them apart.
      expect(session.engine.lines).toEqual(stage.buffer);
      expect(session.engine.cursor).toEqual(stage.cursor);
      expect(hintFor(stage, session.engine.state)?.keys).toBe('<C-r>');
    });

    it('a player at the spawn buffer/cursor via a DIFFERENT redo branch is never told <C-r>', () => {
      const stage = undoRoute();
      // dd (delete the whole line) then u: buffer and cursor land back on
      // spawn's, exactly like the solution's own `xu` — but this player's
      // undo tree has no `x` edit to redo into.
      const engine = new VimEngine(stage.buffer, stage.cursor, stage.options);
      engine.feedKeys('ddu');
      expect(engine.lines).toEqual(stage.buffer);
      expect(engine.cursor).toEqual(stage.cursor);
      const hint = hintFor(stage, engine.state);
      expect(hint?.keys).not.toBe('<C-r>');
      // The honest hint: replaying the WHOLE route from here (a fresh `x`
      // branches off this player's tree same as it would off a clean one)
      // still reproduces the solution, so the match falls back to spawn.
      expect(hint?.keys).toBe('x');
    });
  });

  const macroRoute = () =>
    parseStage({
      id: 'macro-route',
      act: 1,
      title: 'Macro Route',
      buffer: ['hello'],
      par: 6,
      solution: 'qaxq@a',
      win: NEVER,
    });

  describe('qa x q @a — recording changes neither buffer nor cursor', () => {
    it('hints qa at spawn', () => {
      const stage = macroRoute();
      const spawn = new VimEngine(stage.buffer, stage.cursor, stage.options).state;
      expect(hintFor(stage, spawn)?.keys).toBe('qa');
    });

    it('hints x mid-recording, right after qa', () => {
      const stage = macroRoute();
      const session = new GameSession(stage);
      session.feedKeys('qa');
      expect(session.engine.state.recording).toEqual({ register: 'a', keys: [] });
      expect(hintFor(stage, session.engine.state)?.keys).toBe('x');
    });

    it('hints q after qax, to close the recording', () => {
      const stage = macroRoute();
      const session = new GameSession(stage);
      session.feedKeys('qax');
      expect(hintFor(stage, session.engine.state)?.keys).toBe('q');
    });

    it('hints @a after qaxq — the recorded `x` really ran, so buffer/cursor stay where `x` left them', () => {
      const stage = macroRoute();
      const session = new GameSession(stage);
      session.feedKeys('qaxq');
      // `q` (stop recording) is the same kind of no-op on buffer/cursor as
      // `qa` (start) was — the state right before `q` and right after it are
      // identical, which is the SAME class of bug this track fixes, just one
      // command later in the same route.
      expect(session.engine.lines).toEqual(['ello']);
      expect(session.engine.cursor).toEqual({ line: 0, col: 0 });
      expect(hintFor(stage, session.engine.state)?.keys).toBe('@a');
    });

    it('a player who recorded a DIFFERENT body into "a" is never told @a from the post-recording state', () => {
      const stage = macroRoute();
      const session = new GameSession(stage);
      session.feedKeys('qayq'); // records "y" (no motion) rather than "x"
      expect(session.engine.lines).toEqual(stage.buffer); // y alone never edits
      expect(session.engine.cursor).toEqual(stage.cursor);
      expect(hintFor(stage, session.engine.state)?.keys).not.toBe('@a');
    });
  });

  it('yy j p — yank changes neither buffer nor cursor, so spawn must hint yy, not j', () => {
    const stage = parseStage({
      id: 'yank-route',
      act: 1,
      title: 'Yank Route',
      buffer: ['one', 'two'],
      par: 4,
      solution: 'yyjp',
      win: NEVER,
    });
    const spawn = new VimEngine(stage.buffer, stage.cursor, stage.options).state;
    expect(hintFor(stage, spawn)?.keys).toBe('yy');
  });

  it('a repeated search that wraps onto itself is not confused with one that never ran — replays() must compare pass/fail, not just position', () => {
    // `/foo<CR>n` against a buffer with exactly ONE match for "foo": `/foo<CR>`
    // lands on it, and `n` (repeat, same direction) WRAPS back onto that same
    // match — a genuine search that SUCCEEDS but is a cursor/lines no-op. A
    // player who never searched and instead walked to the identical spot
    // (`llll`) shares that exact cursor and buffer, but their own `n` has no
    // previous pattern to repeat (`state.ts`'s `n`/`N` case: `searchPattern
    // === ''` returns `null`, an `InvalidCommand`) — a FAILING no-op that is
    // lines/cursor-identical to the solution's succeeding one. Only the
    // `failed !== s.failed` line in `replays()` tells them apart; without it
    // this player — who has never pressed `/` — gets told to press `n`.
    const stage = parseStage({
      id: 'search-route',
      act: 1,
      title: 'Search Route',
      buffer: ['xxx foo xxx'],
      par: 6,
      solution: '/foo<CR>n',
      win: NEVER,
    });
    const engine = new VimEngine(stage.buffer, stage.cursor, stage.options);
    engine.feedKeys('llll'); // col 0 -> col 4: the same cell /foo<CR> would land on
    expect(engine.cursor).toEqual({ line: 0, col: 4 });
    expect(engine.lines).toEqual(stage.buffer);
    // skipSolved: true forces the scan past the (trivially-matching) end
    // state down to the `n` candidate, exactly as `GameSession.hint()` always
    // does — see `HintOptions.skipSolved`'s own doc.
    const hint = hintFor(stage, engine.state, { skipSolved: true });
    expect(hint?.keys).not.toBe('n');
    expect(hint).toEqual({ keys: '/foo<CR>', index: 0, total: 2, onPath: false });
  });

  it('off the route, never hints a step that fails or goes nowhere from where the player stands', () => {
    // Measured on an Act III draft, shrunk: a motion (`j`) right after an
    // edit, then a macro. Pressing `@q` while q is still recording stores
    // `xj@q`, not `xj`, so tier 1 rejects every later position. The buffer is
    // still on the route, and tier 2's first buffer match is "after `x`",
    // whose step is `j`. Before tier 2 checked where its step leads, it said
    // `j` here, and again after each `j`, until `j` was refused on the last
    // line.
    const stage = parseStage({
      id: 'macro-then-move',
      act: 1,
      title: 'Macro Then Move',
      buffer: ['top', 'xa', 'xb', 'xc', 'end'],
      par: 8,
      solution: 'jqqxjq@q',
      win: NEVER,
    });
    const session = new GameSession(stage);
    session.feedKeys('jqqxj@qq');
    expect(session.engine.lines).toEqual(['top', 'a', 'xb', 'xc', 'end']); // the route's own buffer after `x`
    expect(session.engine.state.registers['q']?.text).toBe('xj@q');
    expect(session.hint()).toBeUndefined();
  });

  it('off the route, a step that rejoins the route is hinted even when it lands off the route\'s own cursor', () => {
    // The Echo's shape (`act3-echo`): `u<C-r>` parks the cursor at the
    // change's start, 0:0, not the route's 0:2. From there `j` lands on 1:0,
    // not the route's 1:2, but the route's next `0` goes to 1:0 anyway, so
    // the player is back on the route. A tier 2 that required `j` to land
    // exactly where the route's `j` does gave nothing here.
    const stage = parseStage({
      id: 'echo-shaped',
      act: 1,
      title: 'Echo Shaped',
      buffer: ['teh a', 'teh b'],
      par: 13,
      solution: 'cwthe<Esc>j0.',
      win: NEVER,
    });
    const session = new GameSession(stage);
    session.feedKeys('cwthe<Esc>u<C-r>');
    expect(session.engine.cursor).toEqual({ line: 0, col: 0 });
    expect(session.hint()).toEqual({ keys: 'j', index: 1, total: 4, onPath: false });
    session.feed('j');
    expect(session.hint()).toEqual({ keys: '.', index: 3, total: 4, onPath: true });
  });

  it('off the route, reaching the route\'s end only counts for the route\'s last command', () => {
    // `hint()` passes `skipSolved`, so tier 2 judges where its step leads the
    // same way. Otherwise `` `m `` here "reached" the end (0:0, same buffer),
    // the next call refused that end, and it said `` `m `` forever: this
    // player's jumplist sends `<C-o>` to line 2, not line 1.
    const jumps = parseStage({
      id: 'jump-route',
      act: 1,
      title: 'Jump Route',
      buffer: ['a', 'bb', 'c'],
      par: 11,
      solution: 'mmjx`m<C-o><C-i>',
      win: NEVER,
    });
    const lost = new GameSession(jumps);
    lost.feedKeys('mmjxj');
    expect(lost.hint()).toBeUndefined();
    // The route's LAST command may finish it: Grammar Awakens' `G` from
    // anywhere after `di(`, which the rule above would otherwise refuse.
    const grammarShaped = parseStage({
      id: 'grammar-shaped',
      act: 1,
      title: 'Grammar Shaped',
      buffer: ['delete the (parenthetical) doubt', 'keep this line', 'and this one too'],
      par: 5,
      solution: 'di(G',
      win: NEVER,
    });
    const session = new GameSession(grammarShaped);
    session.feedKeys('di(h');
    expect(session.hint()).toEqual({ keys: 'G', index: 1, total: 2, onPath: false });
    // ...and only if it comes to rest. `qaxq`'s closing `q`, pressed by a
    // player who never started recording, opens a register wait on the end's
    // exact buffer and cursor.
    const unrecorded = new GameSession(parseStage({ ...macroRoute(), solution: 'qaxq', par: 4 }));
    unrecorded.feed('x');
    expect(unrecorded.hint()).toBeUndefined();
  });

  it('a bare q mid-command (awaiting a register letter) is never told to press the delete that comes after it', () => {
    // The track's own prompt names this exact shape: "a lone `q` from a state
    // that is not recording starts waiting for a register and changes neither
    // buffer nor cursor". A route ending in a BARE closing `q` (nothing after
    // it) is what isolates this: replaying that closing `q` from a state that
    // is NOT recording doesn't close anything, it re-opens a second
    // await-register wait — and since it is the LAST step in the candidate's
    // remaining route, there is no later step left to also diverge on lines
    // or cursor and catch the bug some other way; only an explicit at-rest
    // check does.
    const stage = parseStage({
      id: 'macro-close-route',
      act: 1,
      title: 'Macro Close Route',
      buffer: ['hello'],
      par: 4,
      solution: 'qaxq',
      win: NEVER,
    });
    const session = new GameSession(stage);
    session.feed('q'); // half-typed: awaiting a register letter, not spawn's `qa`
    expect(session.engine.state.pending.awaiting).toBe('macro-register');
    expect(session.engine.lines).toEqual(stage.buffer);
    expect(session.engine.cursor).toEqual(stage.cursor);
    // Without the at-rest check, this live state (buffer/cursor identical to
    // spawn AND to the state right after `qa`) wrongly matches "right after
    // `qa`", and replaying the route's closing `q` from there lands on the
    // exact same buffer/cursor the recording's `x`+`q` recorded — for the
    // WRONG reason (a second open await, not a closed recording) — so it
    // hints `x`, telling a player who hasn't even finished `q` to press `x`
    // (which would be consumed as a register name, not a delete).
    const hint = hintFor(stage, session.engine.state, { skipSolved: true });
    expect(hint?.keys).not.toBe('x');
    // Honest answer: the player is halfway through the route's first command,
    // so the hint is the half they have not typed. `qa` here would record into
    // `q` and then append.
    expect(hint?.keys).toBe('a');
  });

  it('a stray earlier mark does not fool the per-step cursor check inside replays()', () => {
    // `replays()`'s `!samePos(state.cursor, s.cursor)` line has no coverage
    // anywhere else in this suite (every other fixture's cursor mismatch is
    // also a lines mismatch or a failed-flag mismatch). Isolate it: a route
    // whose buffer NEVER changes (only marks and the cursor move), so the
    // only thing that can catch a stale mark is cursor equality after the
    // step that reads it.
    const stage = parseStage({
      id: 'mark-route',
      act: 1,
      title: 'Mark Route',
      buffer: ['aaaa'],
      par: 7,
      solution: 'llma0`a',
      win: NEVER,
    });
    const engine = new VimEngine(stage.buffer, stage.cursor, stage.options);
    // Set mark `a` stale at col3 (`$ma`), then walk to col2 the OTHER way
    // (`0ll`) — cursor and lines land exactly where the solution's own `ll`
    // does, but the mark itself was never re-set here.
    engine.feedKeys('$ma0ll');
    expect(engine.cursor).toEqual({ line: 0, col: 2 });
    const hint = hintFor(stage, engine.state, { skipSolved: true });
    // The honest hint is `ma` (re-set the mark before jumping to it) — not
    // `0`, which only replays correctly if `` `a `` still lands on col2, and
    // it won't: this player's mark is stale at col3.
    expect(hint?.keys).not.toBe('0');
    expect(hint?.keys).toBe('ma');
  });

  it('hintFor itself (opts omitted) reports nothing at a genuinely-solved position, even one an earlier step also matches', () => {
    // `HintOptions.skipSolved`'s doc promises a caller with the default
    // (`false`) — a loss/post-mortem screen genuinely at the end — still gets
    // "solved", not an earlier revisited step. `GameSession.hint()` always
    // passes `skipSolved: true`, so nothing else in this suite exercises the
    // direct-`hintFor`-with-default-false side of that contract.
    const stage = parseStage({
      id: 'save-route',
      act: 1,
      title: 'Save Route',
      buffer: ['ab'],
      par: 4,
      solution: 'x:w<CR>',
      win: [
        { kind: 'buffer-equals', lines: ['b'] },
        { kind: 'keystrokes-over', max: 3 },
      ],
    });
    const session = new GameSession(stage);
    session.feedKeys('x:w<CR>');
    expect(session.outcome).toEqual({ status: 'won' });
    expect(hintFor(stage, session.engine.state)).toBeUndefined();
  });

  it('a route ending in :w<CR> — a still-playing session at the pre-:w state gets :w<CR>, not nothing', () => {
    // Without `command-used` (a parallel track), the win condition that keeps
    // the session `playing` right up to `:w` is a keystroke floor: `x` alone
    // is 1 keystroke, the full route is 4, so `keystrokes-over: 3` is false
    // until `:w<CR>` itself resolves. `:w` changes neither buffer nor cursor,
    // so the pre-`:w` and post-`:w` states are IDENTICAL — the exact shape of
    // the bug `HintOptions.skipSolved` exists for.
    const stage = parseStage({
      id: 'save-route',
      act: 1,
      title: 'Save Route',
      buffer: ['ab'],
      par: 4,
      solution: 'x:w<CR>',
      win: [
        { kind: 'buffer-equals', lines: ['b'] },
        { kind: 'keystrokes-over', max: 3 },
      ],
    });
    const session = new GameSession(stage);
    session.feed('x');
    expect(session.outcome).toEqual({ status: 'playing' });
    expect(session.engine.lines).toEqual(['b']);
    expect(session.hint()).toEqual({ keys: ':w<CR>', index: 1, total: 2, onPath: true });
    session.feedKeys(':w<CR>');
    expect(session.outcome).toEqual({ status: 'won' });
  });

  it('mid-command: a half-typed d at spawn hints the rest of the route\'s first command', () => {
    // Wave B pinned `di(` here, and the runner shows the hint after every key
    // on `verymagic`, so a player who typed it literally got `dd` and then
    // insert mode. The hint is what to press FROM HERE: `i(`.
    const stage = parseStage({
      id: 'grammar-shaped',
      act: 1,
      title: 'Grammar Shaped',
      buffer: ['delete the () doubt', 'and rise.'],
      par: 5,
      solution: 'di(G',
      win: NEVER,
    });
    const session = new GameSession(stage);
    session.feed('d');
    expect(session.engine.pending.operator).toBe('d');
    // Not just `.keys`: `onPath` too — the remainder is verified by the same
    // replay tier 1 uses, from the live state with `d` still pending.
    expect(hintFor(stage, session.engine.state)).toEqual({ keys: 'i(', index: 0, total: 2, onPath: true });
  });

  it('hint() never mutates the live engine — mid-recording included', () => {
    const stage = macroRoute();
    const session = new GameSession(stage);
    session.feedKeys('qa'); // resolved and at rest, but with an open recording
    const before = JSON.stringify(session.engine.snapshot());
    const hint = session.hint();
    expect(hint?.keys).toBe('x');
    expect(JSON.stringify(session.engine.snapshot())).toBe(before);
  });

  it('the on-request charging rule is unchanged by the replay rewrite', () => {
    const stage = macroRoute();
    const session = new GameSession(stage, { difficulty: 'magic' });
    session.feedKeys('qa');
    session.hint();
    session.hint();
    expect(session.score.hintsShown).toBe(2);
  });
});

/**
 * The runner recomputes the hint after every key on `verymagic`, mid-command
 * included, so the hint is only ever right if TYPING IT LITERALLY is right.
 * Found on shipped routes: `di(G` after `d` hinted `di(` (→ `dd`, then insert
 * mode), `jjf,;www` after `jjf` hinted `f,` (→ `f` found as the target).
 */
describe('mid-command: the hint is what is left to press, never the whole command again', () => {
  // Follow the hint literally, as a player on `verymagic` would, from wherever
  // `prefix` left them. The bound only stops a hint loop from hanging the run.
  const follow = (stage: Stage, prefix: readonly string[]) => {
    const session = new GameSession(stage, { difficulty: 'verymagic' });
    for (const key of prefix) session.feed(key);
    for (let n = 0; n < 32 && session.outcome.status === 'playing'; n++) {
      const hint = session.hint();
      if (hint === undefined) break;
      session.feedKeys(hint.keys);
    }
    return session.outcome.status;
  };

  // Every prefix of the solution, stopping mid-command wherever it happens to.
  const fromEveryPrefix = (stage: Stage) => {
    const keys = tokenize(stage.solution);
    return keys.map((_, n) => ({ prefix: keys.slice(0, n).join(''), outcome: follow(stage, keys.slice(0, n)) }));
  };
  const allWon = (stage: Stage) =>
    tokenize(stage.solution).map((_, n) => ({ prefix: tokenize(stage.solution).slice(0, n).join(''), outcome: 'won' }));

  // Read by directory rather than by name, so a stage that moves or lands
  // (M6 Wave C's `act2-first-blood`) is covered without editing this file.
  it.each(readdirSync(stagesDir).filter((f) => f.endsWith('.json')))('%s: the hint, typed literally from any prefix of the route, wins', (file) => {
    const stage = loadStage(file);
    expect(fromEveryPrefix(stage)).toEqual(allWon(stage));
  });

  // Shapes the shipped stages do not reach yet: `act2-first-blood`'s find and
  // replace (`fz`, `ra` — both consume the next key as their argument), and a
  // half-extended visual selection, which Wave B recorded as falling to tier 2.
  const fixture = (id: string, buffer: string[], solution: string, lines: string[]) =>
    parseStage({ id, act: 1, title: id, buffer, par: tokenize(solution).length, solution, win: [{ kind: 'buffer-equals', lines }] });

  it.each([
    ['find then replace', fixture('find-replace', ['a fizz of z'], 'fzra', ['a fiaz of z'])],
    ['charwise visual', fixture('visual-route', ['one', 'two', 'three'], 'vjd', ['wo', 'three'])],
    ['search and ex text', fixture('ex-route', ['one', 'two'], '/two<CR>:s/t/T/<CR>', ['one', 'Two'])],
    ['register prefix', fixture('register-route', ['one', 'two'], '"ayyj"ap', ['one', 'two', 'one'])],
  ])('%s: the hint, typed literally from any prefix of the route, wins', (_, stage) => {
    expect(fromEveryPrefix(stage)).toEqual(allWon(stage));
  });

  it('after f, the hint is the find target alone; after r, the replacement alone', () => {
    const stage = fixture('find-replace', ['a fizz of z'], 'fzra', ['a fiaz of z']);
    const session = new GameSession(stage);
    session.feed('f');
    expect(session.hint()).toEqual({ keys: 'z', index: 0, total: 2, onPath: true });
    session.feedKeys('zr');
    expect(session.hint()).toEqual({ keys: 'a', index: 1, total: 2, onPath: true });
  });

  it('when several tails replay, the longest that is not the whole command wins', () => {
    // After `"a`, `"ayy` replays too (`"a"ayy` yanks into `a`), but it re-types
    // what the player already typed; the hint is `yy`.
    const register = new GameSession(fixture('register-route', ['one', 'two'], '"ayyj"ap', ['one', 'two', 'one']));
    register.feedKeys('"a');
    expect(register.hint()?.keys).toBe('yy');
    // After `/o`, a bare `<CR>` replays too (`/o` finds the same cell `/oo`
    // does), but it is a different search than the route's; the hint is `o<CR>`.
    const search = new GameSession(fixture('search-tail', ['xoo o'], '/oo<CR>x', ['xo o']));
    search.feedKeys('/o');
    expect(search.hint()?.keys).toBe('o<CR>');
  });

  it('a tail that finishes the step but into the wrong register is not a hint — the rest of the route has to replay too', () => {
    // `"by` then `y` resolves as `"byy`: same buffer, same cursor, at rest,
    // exactly what the route's `"ayy` records. Only replaying on to `"ap`,
    // which puts from an empty `a`, shows the player is not on the route.
    const stage = fixture('register-route', ['one', 'two'], '"ayyj"ap', ['one', 'two', 'one']);
    const session = new GameSession(stage);
    session.feedKeys('"by');
    expect(session.hint()).toBeUndefined();
  });

  it('a half-typed command that does not lead back onto the route gets nothing, not a command it would swallow', () => {
    // At rest after `j` the player is off the route and tier 2 says `G`. With
    // a `2` pending, `G` would run as `2G` — so there is no honest hint.
    const session = new GameSession(nav());
    session.feed('j');
    expect(session.hint()?.keys).toBe('G');
    session.feed('2');
    expect(session.hint()).toBeUndefined();
  });
});
