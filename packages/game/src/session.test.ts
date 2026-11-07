/**
 * session.ts — the loop, head-less. Wave C's done-line lives here: a fixture
 * stage is winnable and losable through `session.feedKeys(...)`, with a locked
 * key rejected in character.
 *
 * The fixture sweep doubles as the honest half of M3's solution-replay gate:
 * every stage in `content/stages/` must WIN through its own shipped solution,
 * not merely feed it without rejection (Wave B's weaker check).
 *
 * "The dials" at the bottom is Wave D's done-line, both halves: the identical
 * solution scoring differently across the three presets, and the clean-run flag
 * surviving until a hint request breaks it.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  GameSession,
  allowsBeat,
  parseStage,
  stageKeyPolicy,
  type Difficulty,
  type SessionEvent,
  type SessionSnapshot,
  type Stage,
} from './index.ts';

const stagesDir = fileURLToPath(new URL('../../../content/stages', import.meta.url));

function loadStage(file: string): Stage {
  return parseStage(JSON.parse(readFileSync(join(stagesDir, file), 'utf8')));
}

const ofType = <T extends SessionEvent['type']>(events: SessionEvent[], type: T) =>
  events.filter((e): e is Extract<SessionEvent, { type: T }> => e.type === type);

describe('every shipped fixture wins by its own solution', () => {
  for (const file of readdirSync(stagesDir).filter((f) => f.endsWith('.json'))) {
    it(file, () => {
      const stage = loadStage(file);
      const session = new GameSession(stage);
      session.feedKeys(stage.solution);
      expect(session.outcome).toEqual({ status: 'won' });
      expect(session.keystrokes).toBeLessThanOrEqual(stage.par);
    });
  }
});

describe('the tick', () => {
  it('a whole insert session is ONE tick', () => {
    // Three insert sessions, three ticks — `i`, `o` and `O` all open one, and
    // each collapses to a single tick however many characters it carried. The
    // nine-key one is the reason this test exists: without the collapse it
    // would be nine.
    const session = new GameSession(loadStage('act1-two-worlds.json'));
    const events = session.feedKeys('ihello, <Esc>olater<Esc>O<Esc>');
    const ticks = ofType(events, 'Tick');
    expect(ticks).toHaveLength(3);
    expect(ticks.map((t) => t.command.keystrokes)).toEqual([9, 7, 2]);
    // The SESSION total, not just core's per-command field — a budget that
    // counted commands instead of keystrokes would satisfy every other test.
    expect(ticks.map((t) => t.keystrokes)).toEqual([9, 16, 18]);
    expect(session.keystrokes).toBe(18);
    expect(session.outcome).toEqual({ status: 'won' });
  });

  it('<Esc> escapes insert mode even on a stage that does not list it', () => {
    // act2 allows `i` (for `di(`) and never lists `<Esc>` — the exact shape
    // that used to soft-lock: enter insert, and no key on earth gets you out.
    const session = new GameSession(loadStage('act2-grammar-awakens.json'));
    session.feed('i');
    expect(session.engine.mode).toBe('insert');
    const events = session.feed('<Esc>');
    expect(ofType(events, 'KeyRejected')).toHaveLength(0);
    expect(session.engine.mode).toBe('normal');
    expect(ofType(events, 'Tick')).toHaveLength(1); // the session resolved
  });

  it(':q and :w pass through as host events, not silence', () => {
    // Zero-I/O core delegates save/quit to the host, and they leave no trace
    // in engine state to read back — this stream is their only conduit.
    //
    // An INLINE ungated stage, not a fixture: `act1-two-worlds` was the corpus's
    // only ungated stage and M5 Wave B gated it, so every shipped stage now
    // locks `:` — which is correct content (Act I teaches modes and motions, not
    // the command line) and would silently turn this into a test that the
    // command line is unreachable. Ungated is the property under test, so it is
    // stated here instead of borrowed.
    const session = new GameSession(
      parseStage({ id: 'q', act: 1, title: 'Q', buffer: ['x'], par: 1, solution: 'x', win: [{ kind: 'buffer-equals', lines: [''] }] }),
    );
    const events = session.feedKeys(':q<CR>');
    expect(events).toContainEqual({ type: 'QuitRequested', force: false });
    const saved = session.feedKeys(':w<CR>');
    expect(saved).toContainEqual({ type: 'BufferSaved', force: false });
  });

  it('a FAILED command still ticks — only the key policy makes a keypress free', () => {
    const session = new GameSession(loadStage('act1-four-directions.json'));
    // `h` at 0:0 fails (motion-failed), resolves, and counts.
    const events = session.feed('h');
    expect(ofType(events, 'CommandRefused')).toHaveLength(1);
    expect(ofType(events, 'Tick')).toHaveLength(1);
    expect(session.keystrokes).toBe(1);
  });

  it('exhausting the keystroke budget loses, and names the budget', () => {
    // On `nomagic` ALONE: Wave D made the budget a hard fail on Hard only,
    // scored-but-not-enforced everywhere else (`difficulty.ts`). This test read
    // `new GameSession(stage)` until then, which is now a run that survives.
    const stage = loadStage('act1-four-directions.json');
    const session = new GameSession(stage, { difficulty: 'nomagic' });
    const events = session.feedKeys('h'.repeat(21));
    expect(session.outcome).toEqual({ status: 'lost', by: { kind: 'keystrokes-over', max: 20 } });
    // The loss latched on the 21st tick, not before.
    expect(ofType(events, 'Tick')).toHaveLength(21);
  });
});

describe('key gating in character', () => {
  it('a locked key is rejected with the in-fiction line and changes nothing', () => {
    const session = new GameSession(loadStage('act1-four-directions.json'));
    const before = JSON.stringify(session.engine.snapshot());
    const events = session.feed('x');
    expect(events).toEqual([
      { type: 'KeyRejected', key: 'x', reason: 'key-locked', line: 'You have not been given that key yet.' },
    ]);
    expect(session.keystrokes).toBe(0);
    expect(JSON.stringify(session.engine.snapshot())).toBe(before);
  });

  it('PROPERTY: a locked key never ticks, whatever came before it', () => {
    const stage = loadStage('act1-four-directions.json');
    const allowed = fc.array(fc.constantFrom('h', 'j', 'k', 'l', 'g', 'G', '^', '$', '2', '5'), { maxLength: 8 });
    const locked = fc.constantFrom('x', 'i', 'd', 'w', 'v', 'u');
    fc.assert(
      fc.property(allowed, locked, (prefix, key) => {
        const session = new GameSession(stage);
        for (const k of prefix) session.feed(k);
        const keystrokes = session.keystrokes;
        const entities = session.entities;
        const outcome = session.outcome;
        const snap = JSON.stringify(session.engine.snapshot());
        const events = session.feed(key);
        expect(ofType(events, 'Tick')).toHaveLength(0);
        expect(session.keystrokes).toBe(keystrokes);
        expect(session.entities).toBe(entities);
        expect(session.outcome).toBe(outcome);
        expect(JSON.stringify(session.engine.snapshot())).toBe(snap);
      }),
    );
  });
});

/** A hallway with a chaser: goal at 0:5, threat starting at 0:3. */
const hallway = (): Stage =>
  parseStage({
    id: 'hallway',
    act: 1,
    title: 'Hallway',
    buffer: ['abcdef'],
    entities: [
      { id: 'exit', kind: 'goal', at: { line: 0, col: 5 }, glyph: 'X' },
      { id: 'stalker', kind: 'threat', at: { line: 0, col: 3 }, glyph: '?' },
    ],
    par: 2,
    solution: '5l',
    win: [{ kind: 'cursor-on', entity: 'exit' }],
    lose: [{ kind: 'threat-reaches-cursor' }],
  });

/** `lhh` walks the cursor back into the chaser's path: caught on the third act. */
function runHallway(stage: Stage, difficulty: Difficulty): GameSession {
  const session = new GameSession(stage, { difficulty });
  session.feedKeys('lhh');
  return session;
}

describe('threats', () => {
  it('threats move one step per tick, toward the cursor', () => {
    const session = new GameSession(hallway());
    const events = session.feed('l'); // cursor 0:1; threat 0:3 -> 0:2
    const moved = ofType(events, 'ThreatMoved');
    expect(moved).toHaveLength(1);
    expect(moved[0]!.entity.at).toEqual({ line: 0, col: 2 });
    expect(session.outcome).toEqual({ status: 'playing' });
  });

  it('a threat that moves onto the cursor loses the stage', () => {
    const session = new GameSession(hallway());
    session.feed('l'); // cursor 0:1, threat -> 0:2
    session.feed('h'); // cursor 0:0, threat -> 0:1
    session.feed('h'); // fails, still ticks: threat -> 0:0 == cursor
    expect(session.outcome).toEqual({ status: 'lost', by: { kind: 'threat-reaches-cursor' } });
  });

  it('standing in a threat is safe — the threat must do the reaching', () => {
    const session = new GameSession(hallway());
    session.feed('l'); // cursor 0:1, threat -> 0:2
    session.feed('l'); // cursor 0:2, ON the threat; zero gap, threat holds, no reach
    expect(session.outcome).toEqual({ status: 'playing' });
  });

  it('outrunning the chase to the goal wins', () => {
    const session = new GameSession(hallway());
    session.feedKeys('5l'); // cursor 0:5 == exit; threat only reaches 0:4
    expect(session.outcome).toEqual({ status: 'won' });
  });

  it('the stage entities never move — only the session copy does', () => {
    const stage = hallway();
    const session = new GameSession(stage);
    session.feed('l');
    expect(stage.entities[1]!.at).toEqual({ line: 0, col: 3 });
    expect(session.entities[1]!.at).toEqual({ line: 0, col: 2 });
  });

  it('conditions read the LIVE positions — cursor-on a threat that has MOVED', () => {
    // The one wiring only a session-level test can see: rules.test.ts proves
    // evalCondition honors whatever entities it is handed, but nothing else
    // proves the session hands it the post-step copy rather than the authored
    // one. Every fixture's cursor-on target is stationary, so authored and
    // live coincide everywhere but here.
    const stage = parseStage({
      id: 'hallway-touch',
      act: 1,
      title: 'Touch',
      buffer: ['abcdef'],
      entities: [
        { id: 'exit', kind: 'goal', at: { line: 0, col: 5 }, glyph: 'X' },
        { id: 'stalker', kind: 'threat', at: { line: 0, col: 3 }, glyph: '?' },
      ],
      par: 5,
      solution: '5l',
      win: [{ kind: 'cursor-on', entity: 'exit' }],
      lose: [{ kind: 'cursor-on', entity: 'stalker' }],
    });
    const session = new GameSession(stage);
    session.feed('l'); // cursor 0:1; threat chases 0:3 -> 0:2
    expect(session.outcome).toEqual({ status: 'playing' });
    session.feed('l'); // cursor 0:2, where the threat NOW stands (authored: 0:3)
    expect(session.outcome).toEqual({ status: 'lost', by: { kind: 'cursor-on', entity: 'stalker' } });
  });
});

describe('act2-grammar-awakens end to end', () => {
  it('wins by its own solution, surviving a tick spent inside the threat', () => {
    const stage = loadStage('act2-grammar-awakens.json');
    const session = new GameSession(stage);
    const events = session.feedKeys(stage.solution); // di(G
    // After di( the cursor sits at 0:12, INSIDE the-aside's static rectangle.
    // Zero chase gap: the threat holds, nothing reaches, the stage survives
    // the first command of its own solution — the decision Wave B left open.
    expect(session.outcome).toEqual({ status: 'won' });
    // Entity coordinates are static: di( shortened line 0 by 13 characters and
    // the rectangle did not re-anchor (it moved later only by its own chase).
    const beats = ofType(events, 'BeatFired').map((e) => e.beat.id);
    expect(beats).toEqual(['aside-noticed', 'aside-removed']);
  });

  it('a beat fires once, not once per tick its condition holds', () => {
    const session = new GameSession(loadStage('act2-grammar-awakens.json'));
    const first = session.feedKeys('di('); // cursor 0:12, inside the-aside
    expect(ofType(first, 'BeatFired').map((e) => e.beat.id)).toEqual(['aside-noticed']);
    const second = session.feed('l'); // 0:13, still inside
    expect(ofType(second, 'BeatFired')).toHaveLength(0);
  });
});

describe('command-used', () => {
  /**
   * `entities`/`win` here exist only so the stage parses and never wins by
   * accident mid-probe — `buffer-equals` against a string none of these routes
   * ever produces. This group's whole point is the `Tick.command.keys` field,
   * never the outcome.
   */
  const keysProbe = (): Stage =>
    parseStage({
      id: 'keys-probe',
      act: 1,
      title: 'Keys Probe',
      buffer: ['aaaa'],
      par: 40,
      solution: 'x',
      win: [{ kind: 'buffer-equals', lines: ['unreachable'] }],
    });

  it(
    'qa…q, @a, 2@a, @@ each resolve as their own command — the exact shape ' +
      'measured against a bare VimEngine before this kind was built on it',
    () => {
      const session = new GameSession(keysProbe());
      const events = session.feedKeys('qaxq@a2@a@@');
      expect(ofType(events, 'Tick').map((t) => t.command.keys)).toEqual(['qa', 'x', 'q', '@a', '2@a', '@@']);
    },
  );

  it(':w<CR> resolves as one command, and BufferSaved precedes its Tick in the same feed', () => {
    const session = new GameSession(keysProbe());
    const events = session.feedKeys(':w<CR>');
    expect(events.map((e) => e.type)).toEqual(['BufferSaved', 'Tick']);
    expect(ofType(events, 'Tick')[0]?.command.keys).toBe(':w<CR>');
  });

  it('u, 3u, <C-r>, 3<C-r> each resolve as ONE command carrying their own count prefix verbatim', () => {
    // Four undoable edits first, so undo/redo below have real history to walk
    // — irrelevant to what is being pinned (the `keys` string), but without it
    // every one of these would fail on `nothing-to-undo`/`nothing-to-redo`,
    // which `command-used` treats identically to any other failure and this
    // test is not the one guarding that.
    const session = new GameSession(keysProbe());
    session.feedKeys('xxxx');
    for (const keys of ['u', '3u', '<C-r>', '3<C-r>']) {
      const events = session.feedKeys(keys);
      expect(ofType(events, 'Tick').map((t) => t.command.keys)).toEqual([keys]);
    }
  });

  it(':%s/…/gc<CR> with confirm answers resolves as ONE command whose keys carry the answers', () => {
    // Two lines, one `a` each: `y` on the first match, `n` on the second, and
    // the loop is out of matches — the confirm session ends there, so `yn` is
    // the WHOLE session, not a prefix of one still waiting on more responses.
    const stage = parseStage({
      id: 'confirm-probe',
      act: 1,
      title: 'Confirm Probe',
      buffer: ['a', 'a'],
      par: 20,
      solution: 'x',
      win: [{ kind: 'buffer-equals', lines: ['unreachable'] }],
    });
    const session = new GameSession(stage);
    const events = session.feedKeys(':%s/a/b/gc<CR>yn');
    const ticks = ofType(events, 'Tick');
    expect(ticks).toHaveLength(1);
    expect(ticks[0]?.command.keys).toBe(':%s/a/b/gc<CR>yn');
    // 'y' took the first match, 'n' declined the second.
    expect(session.engine.lines).toEqual(['b', 'a']);
  });

  describe('the undo boss fixture', () => {
    /**
     * `x` empties the one-character buffer — that is `X`, the `buffer-equals`
     * half of `win`. Reaching it by retyping is always available (it is one
     * `x` away from spawn); reaching it by REDO is the beat this condition
     * exists to require, so `win` also needs the tick's own command to have
     * been a working `<C-r>`.
     */
    const undoBoss = (): Stage =>
      parseStage({
        id: 'undo-boss',
        act: 3,
        title: 'Undo Boss',
        buffer: ['a'],
        par: 10,
        solution: 'xu<C-r>',
        win: [
          { kind: 'buffer-equals', lines: [''] },
          { kind: 'command-used', pattern: '<C-r>$' },
        ],
      });

    it('the redo route wins: edit, undo, redo', () => {
      const session = new GameSession(undoBoss());
      const events = session.feedKeys('xu<C-r>');
      expect(session.outcome).toEqual({ status: 'won' });
      // Not won before the redo — buffer-equals alone is not enough.
      const outcomes = ofType(events, 'OutcomeDecided');
      expect(outcomes).toHaveLength(1);
    });

    it('retyping X — the same edit, with no redo in the route — does NOT win', () => {
      const session = new GameSession(undoBoss());
      session.feedKeys('x'); // buffer is now '' — buffer-equals holds, command-used does not
      expect(session.outcome).toEqual({ status: 'playing' });
    });

    it('retyping X and then a <C-r> that fails (nothing to redo yet) does NOT win', () => {
      const session = new GameSession(undoBoss());
      const events = session.feedKeys('x<C-r>'); // no `u` before it — nothing to redo
      expect(ofType(events, 'CommandRefused').map((e) => e.reason)).toContain('nothing-to-redo');
      expect(session.outcome).toEqual({ status: 'playing' });
    });

    it('a counted redo wins too — the pattern is unanchored on the left, by design', () => {
      // Two changes, so `2u` and `2<C-r>` are both exact: M6 Wave A made a count
      // real for undo and redo, and an exact count never beeps.
      const session = new GameSession(parseStage({ ...undoBoss(), buffer: ['ab'], solution: 'xx2u2<C-r>' }));
      session.feedKeys('xx2u2<C-r>');
      expect(session.outcome).toEqual({ status: 'won' });
    });

    it('an OVERSHOOTING counted redo does not win, though it redid something', () => {
      // M6 Wave A: `3<C-r>` with one change to redo redoes it and then beeps,
      // emitting `InvalidCommand` for the whole command — so the buffer reaches
      // X on a tick whose command FAILED. The conservative reading (rules.ts):
      // a command that beeped was not "used". The player is not stuck — the
      // hint from X is `u`, since `u <C-r>` replays the rest of the route.
      const session = new GameSession(undoBoss());
      const events = session.feedKeys('xu3<C-r>');
      expect(session.engine.lines).toEqual(['']);
      expect(ofType(events, 'CommandRefused').map((e) => e.reason)).toContain('nothing-to-redo');
      expect(session.outcome).toEqual({ status: 'playing' });
      expect(new GameSession(undoBoss(), { difficulty: 'magic' }).hint()?.keys).toBe('x');
      const stuck = new GameSession(undoBoss(), { difficulty: 'magic' });
      stuck.feedKeys('xu3<C-r>');
      expect(stuck.hint()?.keys).toBe('u');
    });
  });

  describe('act3-echo, SHIPPED: the undo boss is unwinnable without <C-r> (M6 Wave D done-line)', () => {
    /**
     * Loaded from `content/stages/act3-echo.json` itself — not a fixture — so
     * a mutation of the SHIPPED file, not a copy of its shape, is what proves
     * these assertions load-bearing (see the mutation notes in `docs/CHECKLIST.md`'s
     * Wave D block). `win` is `[buffer-equals FINAL, command-used '^<C-r>$']`,
     * so retyping the same four lines reaches FINAL without ever satisfying the
     * second clause.
     */
    const echo = () => loadStage('act3-echo.json');
    const RETYPE = 'cwthe<Esc>j0cwthe<Esc>j0cwthe<Esc>j0cwthe<Esc>'; // 30 keys, no `.`, no `u`/`<C-r>` anywhere

    it('the shipped solution wins at par, and the named beat fires on its own final keystroke (the redo)', () => {
      const session = new GameSession(echo());
      const events = session.feedKeys(echo().solution);
      expect(session.outcome).toEqual({ status: 'won' });
      expect(session.keystrokes).toBe(echo().par);
      // The beat is spent on the LAST tick, the redo — not on any earlier one.
      const fired = ofType(events, 'BeatFired').map((e) => e.beat.id);
      expect(fired.at(-1)).toBe('the-undo-boss');
      const ticks = ofType(events, 'Tick');
      expect(ticks.at(-1)?.command.keys).toBe('<C-r>');
    });

    it('retyping every line — reaching FINAL with no redo anywhere in the route — does NOT win', () => {
      const session = new GameSession(echo());
      const events = session.feedKeys(RETYPE);
      expect(session.engine.lines).toEqual(echo().win.find((c) => c.kind === 'buffer-equals')?.lines);
      expect(session.outcome).toEqual({ status: 'playing' });
      expect(ofType(events, 'BeatFired').map((e) => e.beat.id)).toEqual(['already-underway', 'four-times']);
    });

    it('a <C-r> after the retype fails (nothing to redo) and still does not win — u<C-r> from there recovers the win', () => {
      const session = new GameSession(echo());
      session.feedKeys(RETYPE); // FINAL, but reached by retyping — not won
      const failed = session.feed('<C-r>');
      expect(ofType(failed, 'CommandRefused').map((e) => e.reason)).toContain('nothing-to-redo');
      expect(session.outcome).toEqual({ status: 'playing' });
      session.feed('u'); // undoes the last retype (line 3), back to PRE
      const events = session.feed('<C-r>'); // redoes it — FINAL, reached by <C-r> this time
      expect(session.outcome).toEqual({ status: 'won' });
      expect(ofType(events, 'BeatFired').map((e) => e.beat.id)).toEqual(['the-undo-boss']);
    });

    it('`.` after `u` reaches FINAL by repeat, not by redo, and does not win — the eventual redo does', () => {
      const session = new GameSession(echo());
      session.feedKeys('cwthe<Esc>j0.j0.j0.u'); // 16 keys: the canonical route, minus its final <C-r>
      expect(session.outcome).toEqual({ status: 'playing' }); // undone back to PRE
      const dotEvents = session.feed('.'); // repeats the fix at the cursor `u` left — FINAL again, via `.`
      expect(session.engine.lines).toEqual(echo().win.find((c) => c.kind === 'buffer-equals')?.lines);
      expect(session.outcome).toEqual({ status: 'playing' });
      expect(ofType(dotEvents, 'BeatFired')).toHaveLength(0);
      session.feed('u'); // undo the `.`'s own edit, back to PRE again
      const redoEvents = session.feed('<C-r>'); // and THIS redo wins it
      expect(session.outcome).toEqual({ status: 'won' });
      expect(ofType(redoEvents, 'BeatFired').map((e) => e.beat.id)).toEqual(['the-undo-boss']);
    });

    it('an exploratory u<C-r> right after the FIRST fix neither wins nor fires the-undo-boss — the real winning redo, later, does', () => {
      const session = new GameSession(echo());
      session.feedKeys('cwthe<Esc>'); // one line fixed, three still typo'd — not FINAL
      session.feed('u');
      const explore = session.feed('<C-r>'); // a working redo, but the buffer is not FINAL yet
      expect(session.outcome).toEqual({ status: 'playing' });
      expect(ofType(explore, 'BeatFired')).toHaveLength(0); // command-used held; buffer-equals did not — all-of did not
      const rest = session.feedKeys('j0.j0.j0.u<C-r>'); // finishes the route for real
      expect(session.outcome).toEqual({ status: 'won' });
      expect(ofType(rest, 'BeatFired').map((e) => e.beat.id)).toContain('the-undo-boss');
    });
  });

  it('a beat fires exactly once, on the matching tick, and not on a failed match', () => {
    const stage = parseStage({
      id: 'beat-probe',
      act: 3,
      title: 'Beat Probe',
      buffer: ['a'],
      par: 10,
      solution: 'xu<C-r>',
      win: [{ kind: 'buffer-equals', lines: ['unreachable'] }],
      beats: [{ id: 'redo-glimpse', text: 'It came back the way you sent it away.', startling: false, on: { kind: 'command-used', pattern: '<C-r>$' } }],
    });
    const session = new GameSession(stage);
    // A failing <C-r> — nothing to redo — must not fire the beat.
    const failed = session.feed('<C-r>');
    expect(ofType(failed, 'BeatFired')).toHaveLength(0);
    session.feedKeys('xu'); // now there IS something to redo
    const succeeded = session.feed('<C-r>');
    expect(ofType(succeeded, 'BeatFired').map((e) => e.beat.id)).toEqual(['redo-glimpse']);
    // And not again on a second matching tick — `firedBeats` already has it.
    session.feedKeys('u');
    const again = session.feed('<C-r>');
    expect(ofType(again, 'BeatFired')).toHaveLength(0);
  });

  it('a lose on command-used loses with `by` naming it', () => {
    const stage = parseStage({
      id: 'lose-probe',
      act: 3,
      title: 'Lose Probe',
      buffer: ['a'],
      par: 10,
      solution: 'xu<C-r>',
      win: [{ kind: 'buffer-equals', lines: ['unreachable'] }],
      lose: [{ kind: 'command-used', pattern: '<C-r>$' }],
    });
    const session = new GameSession(stage);
    session.feedKeys('xu');
    session.feed('<C-r>');
    expect(session.outcome).toEqual({ status: 'lost', by: { kind: 'command-used', pattern: '<C-r>$' } });
  });

  it(':w<CR> is matchable, and BufferSaved still passes through on the winning tick', () => {
    const stage = parseStage({
      id: 'save-probe',
      act: 6,
      title: 'Save Probe',
      buffer: ['a'],
      par: 10,
      solution: ':w<CR>',
      win: [{ kind: 'command-used', pattern: '^:w<CR>$' }],
    });
    const session = new GameSession(stage);
    const events = session.feedKeys(':w<CR>');
    expect(events).toContainEqual({ type: 'BufferSaved', force: false });
    expect(session.outcome).toEqual({ status: 'won' });
  });

  it(
    'a failed motion on verymagic still counts as failed for command-used, even though ' +
      "`silenceFailedMotions` hides its CommandRefused — repair-round regression: `#tick` " +
      'must see `commandFailed` regardless of whether the event that says so ever left `feed`',
    () => {
      // `h` at 0:0 is `motion-failed` — verymagic's own silencing swallows the
      // `CommandRefused` event for exactly that reason, but the motion still
      // failed, and `commandFailed` must still reach `rules.ts`'s `evalCondition`
      // (decision #4's explicit "must still count as failed on verymagic").
      const stage = parseStage({
        id: 'verymagic-silenced-probe',
        act: 1,
        title: 'Verymagic Silenced Probe',
        buffer: ['a'],
        par: 10,
        solution: 'x',
        win: [{ kind: 'command-used', pattern: '^h$' }],
      });
      const session = new GameSession(stage, { difficulty: 'verymagic' });
      const events = session.feed('h');
      // The silence really did apply — this is the branch the regression targets.
      expect(ofType(events, 'CommandRefused')).toHaveLength(0);
      // A failed `h` still resolved, so `command-used '^h$'` saw a matching
      // `keys` — and must still lose to `commandFailed`.
      expect(ofType(events, 'Tick')).toHaveLength(1);
      expect(session.outcome).toEqual({ status: 'playing' });
    },
  );

  it(
    "a replay's own inner failure is invisible to command-used — repair-round regression: " +
      'a macro that CLIPS a motion partway through its body must still satisfy a pattern ' +
      'written for the macro itself, per decision #5\'s ceiling ("@a resolves as keys @a ' +
      'whatever its body did")',
    () => {
      // Record `ll` into register a on a 2-char line: the first `l` moves the
      // cursor onto the last column, the second `l` is `motion-failed` (nowhere
      // left to go) — recording an INVALID inner keystroke, same as any typed
      // one. Replaying it with `@a` re-runs that same failing `l` internally
      // (`engine.ts` `feed`'s own comment: a replay surfaces its inner keys'
      // rejections through this event stream) and halts, but `@a` ITSELF still
      // resolves and ticks — core's `doMacroReplay` returns normally, it does
      // not raise a SECOND `InvalidCommand` for the outer `@a`. Before this
      // repair, `session.ts#feed` set one `commandFailed` boolean for the whole
      // `feed()` call, so the inner `l`'s failure wrongly failed the outer
      // `@a`'s own tick and the macro beat could never fire.
      const stage = parseStage({
        id: 'macro-inner-failure-probe',
        act: 5,
        title: 'Macro Inner Failure Probe',
        buffer: ['ab'],
        par: 10,
        solution: 'qallq@a',
        win: [{ kind: 'command-used', pattern: '^@a$' }],
      });
      const session = new GameSession(stage);
      session.feedKeys('qallq'); // record: l succeeds, l fails (motion-failed) — recording still stops normally
      expect(session.outcome).toEqual({ status: 'playing' });
      const events = session.feedKeys('@a');
      // The inner failure really did surface — this is the branch under test.
      expect(ofType(events, 'CommandRefused').map((e) => e.reason)).toContain('motion-failed');
      // ...but it is the INNER `l`'s failure, not `@a`'s own — the outer
      // replay still resolves as a working command and the win fires.
      expect(ofType(events, 'Tick').map((t) => t.command.keys)).toEqual(['@a']);
      expect(session.outcome).toEqual({ status: 'won' });
    },
  );

  it('a failed command whose InvalidCommand keys are not its typed keys still counts as failed', () => {
    // Measured: a put from an empty register reports `""p` for a typed `p` or
    // `2p`, and a visual put reports `""p` while resolving as `vp`/`Vp`. A keys
    // comparison alone would call all four "not this command's own failure" and
    // let a put that put nothing satisfy a pattern written for it.
    for (const keys of ['p', '2p', 'vp', 'Vp']) {
      const stage = parseStage({
        id: 'failed-put-probe',
        act: 2,
        title: 'Failed Put Probe',
        buffer: ['ab'],
        par: 10,
        solution: 'yyp',
        win: [{ kind: 'command-used', pattern: 'p$' }],
      });
      const session = new GameSession(stage);
      const events = session.feedKeys(keys);
      expect(ofType(events, 'CommandRefused').map((e) => e.reason), keys).toEqual(['empty-register']);
      expect(session.outcome, keys).toEqual({ status: 'playing' });
      session.feedKeys('yyp');
      expect(session.outcome, keys).toEqual({ status: 'won' });
    }
  });

  describe("an all-of BEAT trigger (M6 Wave D) — the undo boss's own shape", () => {
    /**
     * The motivating case, played out on a BEAT rather than `win`: "reached
     * FINAL, and reached it by redo." Two edits (`xx`: 'ab' -> 'b' -> ''), two
     * undos back to spawn, then two SEPARATE redos — the first lands on 'b'
     * (a working `<C-r>`, but not yet the final buffer), the second on ''
     * (both hold at once). A single-condition `command-used '<C-r>$'` beat
     * would fire on the FIRST redo and be spent before the real win; this one
     * must not.
     *
     * `win` is deliberately unwinnable (`docs/M6-PLAN.md`'s own idiom, also
     * used above for the macro-beat probe), so the beat's own firing is the
     * only thing this test is about.
     */
    const beatProbe = (): Stage =>
      parseStage({
        id: 'all-of-beat-probe',
        act: 3,
        title: 'All-Of Beat Probe',
        buffer: ['ab'],
        par: 10,
        solution: 'xxuu<C-r><C-r>',
        win: [{ kind: 'buffer-equals', lines: ['definitely-not-the-buffer'] }],
        beats: [
          {
            id: 'the-undo-boss',
            text: 'It came all the way back, on purpose.',
            startling: false,
            on: [{ kind: 'buffer-equals', lines: [''] }, { kind: 'command-used', pattern: '<C-r>$' }],
          },
        ],
      });

    it('an exploratory redo before the buffer is final does NOT fire it, and does not spend it', () => {
      const session = new GameSession(beatProbe());
      session.feedKeys('xxuu'); // back to spawn, 'ab'
      const firstRedo = session.feed('<C-r>'); // -> 'b': command-used holds, buffer-equals does not
      expect(session.engine.lines).toEqual(['b']);
      expect(ofType(firstRedo, 'BeatFired')).toHaveLength(0);

      const secondRedo = session.feed('<C-r>'); // -> '': BOTH hold now
      expect(session.engine.lines).toEqual(['']);
      expect(ofType(secondRedo, 'BeatFired').map((e) => e.beat.id)).toEqual(['the-undo-boss']);
    });

    it('retyping to empty, with no redo anywhere in the route, never fires it', () => {
      const session = new GameSession(beatProbe());
      const events = session.feedKeys('xx'); // buffer-equals holds; command-used never does
      expect(session.engine.lines).toEqual(['']);
      expect(ofType(events, 'BeatFired')).toHaveLength(0);
    });
  });
});

describe('the dials', () => {
  /** 19 wasted `h`s and then the real route: wins, but 21 keystrokes against a budget of 20. */
  const WASTEFUL = 'h'.repeat(19) + 'G$';

  it('the IDENTICAL run scores differently at every preset', () => {
    const stage = loadStage('act1-four-directions.json');
    const runs = (['verymagic', 'magic', 'nomagic'] as const).map((difficulty) => {
      const session = new GameSession(stage, { difficulty });
      session.feedKeys(WASTEFUL);
      return { outcome: session.outcome, score: session.score };
    });
    const [easy, normal, hard] = runs;

    // Same keys, same keystrokes, same distance from par at all three.
    expect(runs.map((r) => r.score.keystrokes)).toEqual([21, 21, 21]);
    expect(runs.map((r) => r.score.delta)).toEqual([18, 18, 18]);

    // Easy: won, but never a clean run — the hint was on screen throughout.
    expect(easy!.outcome).toEqual({ status: 'won' });
    expect(easy!.score.clean).toBe(false);
    // Normal: won and clean. The budget is scored (delta 18), not enforced.
    expect(normal!.outcome).toEqual({ status: 'won' });
    expect(normal!.score.clean).toBe(true);
    // Hard: the budget is a hard fail, and it fires on the very tick the cursor
    // lands on the exit — lose is evaluated before win.
    expect(hard!.outcome).toEqual({ status: 'lost', by: { kind: 'keystrokes-over', max: 20 } });
  });

  it('the clean-run flag survives everything until a hint request breaks it', () => {
    const session = new GameSession(loadStage('act1-four-directions.json'));
    expect(session.score.clean).toBe(true);
    session.feedKeys('jjh'); // wandering, and a failed motion, are not recoveries
    expect(session.score.clean).toBe(true);
    expect(session.hint()?.keys).toBe('G');
    expect(session.score.clean).toBe(false);
    expect(session.score.hintsShown).toBe(1);
  });

  it('an undo breaks it too, and is counted by command shape', () => {
    const stage = parseStage({
      id: 'undoable',
      act: 1,
      title: 'Undoable',
      buffer: ['abcdef'],
      par: 4,
      solution: 'xxx',
      win: [{ kind: 'buffer-equals', lines: ['def'] }],
    });
    const session = new GameSession(stage);
    session.feedKeys('xx');
    expect(session.score.clean).toBe(true);
    session.feedKeys('2u'); // counted undo: shape `{count}u`
    expect(session.score.undos).toBe(1);
    expect(session.score.clean).toBe(false);
  });

  describe('an undo the stage TEACHES is not counted (M6-PLAN fact 6)', () => {
    /**
     * `x` deletes `a` -> "bcdef"; `u` undoes -> "abcdef"; `<C-r>` redoes ->
     * "bcdef" again — the redone buffer is IDENTICAL to the buffer right after
     * `x`, so a win condition cannot key off buffer content here without
     * winning (and freezing the session) one keystroke early. `goal` sits at
     * col 5 ('f'), which none of `x`/`u`/`<C-r>` ever moves the cursor onto —
     * an unreachable win keeps the session `playing` for the whole route so
     * these tests can read `score` after every key, exactly like the tally
     * itself does.
     */
    const undoLesson = (teaches: readonly string[]) =>
      parseStage({
        id: 'undo-lesson',
        act: 1,
        title: 'Undo Lesson',
        buffer: ['abcdef'],
        entities: [{ id: 'goal', kind: 'goal', at: { line: 0, col: 5 }, glyph: 'X' }],
        par: 5,
        solution: 'xu<C-r>',
        teachesKeys: teaches,
        win: [{ kind: 'cursor-on', entity: 'goal' }],
      });

    it('is clean on magic and nomagic, playing the taught edit/u/<C-r> route', () => {
      for (const difficulty of ['magic', 'nomagic'] as const) {
        const session = new GameSession(undoLesson(['u', '<C-r>']), { difficulty });
        session.feedKeys('xu<C-r>');
        expect(session.outcome).toEqual({ status: 'playing' }); // goal never reached — see fixture note
        expect(session.score.undos).toBe(0);
        expect(session.score.clean).toBe(true);
      }
    });

    it('is NOT clean on verymagic — hints are always on screen regardless (unchanged)', () => {
      const session = new GameSession(undoLesson(['u', '<C-r>']), { difficulty: 'verymagic' });
      session.feedKeys('xu<C-r>');
      expect(session.score.undos).toBe(0); // the exemption itself still holds
      expect(session.score.clean).toBe(false); // but verymagic's own rule still breaks it
    });

    it('a counted undo and a registered undo are exempt too — same shape, same lesson', () => {
      const countedSession = new GameSession(undoLesson(['u', '<C-r>']));
      countedSession.feedKeys('x3u'); // {count}u strips to the same base shape as `u`
      expect(countedSession.score.undos).toBe(0);

      const registerSession = new GameSession(undoLesson(['u', '<C-r>']));
      registerSession.feedKeys('x"au'); // "au strips to `u` too
      expect(registerSession.score.undos).toBe(0);
    });

    it('teaching only `u` does not exempt `<C-r>`', () => {
      const session = new GameSession(undoLesson(['u'])); // <C-r> deliberately NOT taught
      session.feedKeys('xu<C-r>');
      expect(session.score.undos).toBe(1); // the `u` was free; the `<C-r>` was not
    });

    it('a stage that teaches nothing undo-ish is unchanged', () => {
      // The pre-existing fixture above, re-run to prove the new code path is a
      // no-op when `teachesKeys` has nothing to do with undo.
      const stage = parseStage({
        id: 'undoable-untaught',
        act: 1,
        title: 'Undoable, Untaught',
        buffer: ['abcdef'],
        par: 4,
        solution: 'xxx',
        win: [{ kind: 'buffer-equals', lines: ['def'] }],
      });
      const session = new GameSession(stage);
      session.feedKeys('xx');
      session.feedKeys('2u');
      expect(session.score.undos).toBe(1);
      expect(session.score.clean).toBe(false);
    });

    it('snapshot -> restore carries the right undo count either way', () => {
      const stage = undoLesson(['u', '<C-r>']);
      const live = new GameSession(stage);
      live.feed('x');
      live.feed('u'); // exempt: taught
      const restored = GameSession.restore(stage, live.snapshot());
      expect(restored.score.undos).toBe(0);
      restored.feed('<C-r>'); // exempt too
      expect(restored.score.undos).toBe(0);

      // And restoring a session whose earlier undo WAS counted keeps counting it
      // — the taught set is re-derived from the (restored) stage, not carried.
      const untaught = undoLesson(['u']); // <C-r> not taught here
      const liveUntaught = new GameSession(untaught);
      liveUntaught.feed('x');
      liveUntaught.feed('u'); // exempt
      liveUntaught.feed('<C-r>'); // not exempt: <C-r> untaught here
      expect(liveUntaught.score.undos).toBe(1);
      const restoredUntaught = GameSession.restore(untaught, liveUntaught.snapshot());
      expect(restoredUntaught.score.undos).toBe(1);
    });
  });

  it('verymagic swallows the failure LINE and nothing else about the failure', () => {
    const stage = loadStage('act1-four-directions.json');
    const easy = new GameSession(stage, { difficulty: 'verymagic' });
    const events = easy.feed('h'); // `h` at 0:0 — motion-failed
    expect(ofType(events, 'CommandRefused')).toHaveLength(0);
    // Still resolved, still cost a keystroke, still ticked the world: only the
    // key policy makes a keypress free, at every difficulty.
    expect(ofType(events, 'Tick')).toHaveLength(1);
    expect(easy.keystrokes).toBe(1);
    expect(easy.engine.cursor).toEqual({ line: 0, col: 0 });

    const normal = new GameSession(stage);
    expect(ofType(normal.feed('h'), 'CommandRefused')).toHaveLength(1);
  });

  it('verymagic never swallows a rejection or any other refusal', () => {
    // The silence is scoped to `motion-failed`. A locked key still teaches, and
    // a `u` with nothing behind it still says so.
    const session = new GameSession(loadStage('act1-four-directions.json'), { difficulty: 'verymagic' });
    expect(ofType(session.feed('x'), 'KeyRejected')).toHaveLength(1);
    const ungated = new GameSession(
      parseStage({ id: 'u', act: 1, title: 'U', buffer: ['ab'], par: 1, solution: 'x', win: [{ kind: 'buffer-equals', lines: ['b'] }] }),
      { difficulty: 'verymagic' },
    );
    const refused = ofType(ungated.feed('u'), 'CommandRefused');
    expect(refused.map((e) => e.reason)).toEqual(['nothing-to-undo']);
  });

  it('half speed: the chase that catches you on magic misses on verymagic', () => {
    const stage = hallway();
    expect(runHallway(stage, 'magic').outcome).toEqual({ status: 'lost', by: { kind: 'threat-reaches-cursor' } });
    // Same three acts, but the threat only stepped on the second of them.
    const easy = runHallway(stage, 'verymagic');
    expect(easy.outcome).toEqual({ status: 'playing' });
    expect(easy.entities[1]!.at).toEqual({ line: 0, col: 2 });
  });

  it('PROPERTY: comfort settings change which beats fire and nothing else', () => {
    const stage = loadStage('act2-grammar-awakens.json');
    const keys = fc.array(fc.constantFrom('d', 'i', '(', 'G', 'j', 'k', 'l', 'h', 'y', 'p', 'b', 'e', 'w'), { maxLength: 10 });
    const comforts = fc.constantFrom(
      { gentle: false, jumpScares: true },
      { gentle: true, jumpScares: true },
      { gentle: false, jumpScares: false },
      { gentle: true, jumpScares: false },
    );
    fc.assert(
      fc.property(keys, comforts, (typed, comfort) => {
        const authored = new GameSession(stage);
        const comfortable = new GameSession(stage, { comfort });
        const a = typed.flatMap((k) => authored.feed(k));
        const b = typed.flatMap((k) => comfortable.feed(k));

        // Same world, key for key: buffer, cursor, entities, score, outcome.
        expect(comfortable.engine.lines).toEqual(authored.engine.lines);
        expect(comfortable.engine.cursor).toEqual(authored.engine.cursor);
        expect(comfortable.entities).toEqual(authored.entities);
        expect(comfortable.score).toEqual(authored.score);
        expect(comfortable.outcome).toEqual(authored.outcome);
        // Same event stream too, once the beats are set aside.
        expect(b.filter((e) => e.type !== 'BeatFired')).toEqual(a.filter((e) => e.type !== 'BeatFired'));

        // And the beats that did fire are exactly the permitted ones.
        const expected = ofType(a, 'BeatFired').filter((e) => allowsBeat(e.beat, comfort));
        expect(ofType(b, 'BeatFired')).toEqual(expected);
      }),
    );
  });

  it('a suppressed beat is spent, not deferred — it never fires later', () => {
    const stage = loadStage('act2-grammar-awakens.json');
    const session = new GameSession(stage, { comfort: { gentle: true, jumpScares: true } });
    const events = session.feedKeys(stage.solution);
    // `aside-removed` is the startling one, and its condition still holds after.
    expect(ofType(events, 'BeatFired').map((e) => e.beat.id)).toEqual(['aside-noticed']);
    expect(session.outcome).toEqual({ status: 'won' });
  });
});

describe('a decided session is frozen', () => {
  it('ignores keys after a win', () => {
    const stage = loadStage('act1-four-directions.json');
    const session = new GameSession(stage);
    session.feedKeys(stage.solution);
    expect(session.outcome).toEqual({ status: 'won' });
    const keystrokes = session.keystrokes;
    expect(session.feed('h')).toEqual([]);
    expect(session.keystrokes).toBe(keystrokes);
  });

  it('a mid-string loss freezes the rest of the string', () => {
    const session = new GameSession(loadStage('act1-four-directions.json'), { difficulty: 'nomagic' });
    const events = session.feedKeys('h'.repeat(30));
    expect(ofType(events, 'Tick')).toHaveLength(21); // 21 lost it; 9 ignored
  });
});

// ---------------------------------------------------------------------------
// Wave E — the director-determinism test, one layer up
// ---------------------------------------------------------------------------

/**
 * The milestone keystone. `MergedPlan.md` states M2's done-line as: *a replay
 * containing injected edits must reproduce byte-identically from its snapshot.
 * If horror breaks replay, the director API is wrong.* Wave A proved that for
 * the ENGINE (`engine.test.ts`); this is the same claim for the session wrapped
 * around it, which until this wave had no `snapshot`/`restore` at all — nine
 * pieces of state vanished on every reload, none of them loudly.
 *
 * Two assertions here because Wave A's suite needed both, and neither is
 * optional: **re-snapshot the restored session and compare JSON strings** (the
 * only thing that sees a `Set` reaching JSON as `{}`) and **exercise a
 * `$`-in-visual selection** (the only shape that sees a cursor clamped on
 * restore — and, as it turned out, the only shape that sees a mid-command
 * keystroke count silently refunded).
 */

/** Save and load exactly as M4's `localStorage` will: through actual JSON. */
function roundTrip(stage: Stage, session: GameSession): GameSession {
  return GameSession.restore(stage, JSON.parse(JSON.stringify(session.snapshot())) as SessionSnapshot);
}

/** Everything a player can observe of a session. `hint()` is excluded: it CHARGES. */
function observable(s: GameSession) {
  return {
    lines: [...s.engine.lines],
    cursor: s.engine.cursor,
    mode: s.engine.mode,
    registers: s.engine.state.registers,
    entities: s.entities,
    keystrokes: s.keystrokes,
    outcome: s.outcome,
    score: s.score,
  };
}

/** Ungated (so a rich tail runs), with a chaser, a beat, and a goal off the script's route. */
const haunted = (): Stage =>
  parseStage({
    id: 'haunted',
    act: 3,
    title: 'Haunted',
    buffer: ['alpha beta', 'gamma delta', 'epsilon zeta'],
    entities: [
      { id: 'exit', kind: 'goal', at: { line: 2, col: 11 }, glyph: 'X' },
      { id: 'follower', kind: 'threat', at: { line: 2, col: 0 }, glyph: '?' },
    ],
    par: 40,
    solution: 'G$',
    win: [{ kind: 'cursor-on', entity: 'exit' }],
    beats: [
      { id: 'breath', text: 'It is closer than it was.', startling: false, on: { kind: 'cursor-on', entity: 'follower' } },
    ],
  });

/** Player keys interleaved with every director mutation, building history of each kind. */
function script(s: GameSession): void {
  s.feedKeys('dw');
  s.engine.director.injectEdit({ start: { line: 1, col: 0 }, end: { line: 1, col: 5 }, text: 'WATCH' });
  s.feedKeys('majjyy');
  s.engine.director.rewriteRegister('z', 'not yours', 'charwise');
  s.feedKeys('qcxq');
}

describe('the director-determinism test, one layer up', () => {
  it('a replay mixing player keys with injected edits reproduces byte-identically', () => {
    const stage = haunted();
    const live = new GameSession(stage);
    script(live);

    const restored = roundTrip(stage, live);
    expect(observable(restored)).toEqual(observable(live));

    // Consume every kind of history the script built, in one go: undo tree,
    // redo, dot record, macro, mark, and a director-rewritten register.
    const tail = 'u<C-r>.@cd`a"zp';
    const liveEvents = live.feedKeys(tail);
    // The event streams are the strong half — ticks, threat moves and beats all
    // travel in them, so equality here pins the tick count, the live entity
    // positions and the fired-beat set at once.
    expect(restored.feedKeys(tail)).toEqual(liveEvents);
    expect(observable(restored)).toEqual(observable(live));
  });

  it('is idempotent: a restored session re-snapshots to the identical JSON', () => {
    // The canary for a `Set` that reached JSON as `{}` — `#firedBeats` is the
    // one here, and the script fires `breath`, so the set is genuinely non-empty.
    const stage = haunted();
    const live = new GameSession(stage);
    script(live);
    expect(live.snapshot().firedBeats).toEqual(['breath']);

    const once = JSON.stringify(live.snapshot());
    expect(JSON.stringify(roundTrip(stage, live).snapshot())).toEqual(once);
  });

  it('a mid-visual `$` selection survives, keystrokes included', () => {
    // `$` parks the cursor ON the end-of-line NUL and an inclusive selection
    // ending there takes the LINE BREAK, which is why `v$d` joins the next line
    // up. A restore that clamps gives `['', 'cd']`; one that forgets the keys
    // already spent scores the delete at 1 keystroke instead of 3.
    const stage = parseStage({
      id: 'visual-save',
      act: 5,
      title: 'Visual Save',
      buffer: ['ab', 'cd'],
      par: 3,
      solution: 'v$d',
      win: [{ kind: 'buffer-equals', lines: ['cd'] }],
    });
    const live = new GameSession(stage);
    live.feedKeys('v$');

    const restored = roundTrip(stage, live);
    expect(restored.engine.mode).toBe('visual');
    expect(restored.engine.cursor).toEqual({ line: 0, col: 2 });

    const liveEvents = live.feedKeys('d');
    expect(restored.feedKeys('d')).toEqual(liveEvents);
    expect(restored.engine.lines).toEqual(['cd']);
    expect(restored.keystrokes).toBe(3);
    expect(observable(restored)).toEqual(observable(live));
  });

  it('a director injection is not a player act — it never ticks', () => {
    // The horror layer edits the buffer without advancing the world: no
    // keystroke, no tick, no chase step. Otherwise the director could kill you.
    const stage = hallway();
    const live = new GameSession(stage);
    live.engine.director.injectEdit({ start: { line: 0, col: 0 }, end: { line: 0, col: 1 }, text: 'Z' });
    expect(live.keystrokes).toBe(0);
    expect(live.entities).toEqual(stage.entities);

    const restored = roundTrip(stage, live);
    expect(observable(restored)).toEqual(observable(live));
    expect(restored.engine.lines).toEqual(['Zbcdef']);
  });
});

describe('the nine pieces of session state a reload used to drop', () => {
  it('LIVE threat positions, not the authored ones', () => {
    // A restore that handed back `stage.entities` would teleport every threat to
    // where the author drew it — and then the chase would have to start over.
    const stage = hallway();
    const live = new GameSession(stage);
    live.feedKeys('l'); // cursor 0:1; threat 0:3 -> 0:2

    const restored = roundTrip(stage, live);
    expect(restored.entities[1]!.at).toEqual({ line: 0, col: 2 });
    expect(stage.entities[1]!.at).toEqual({ line: 0, col: 3 });

    // The chase resumes mid-stride, so the catch lands on the same act it would
    // have live — two more steps, not four.
    live.feedKeys('hh');
    restored.feedKeys('hh');
    expect(restored.outcome).toEqual({ status: 'lost', by: { kind: 'threat-reaches-cursor' } });
    expect(observable(restored)).toEqual(observable(live));
  });

  it('the tick count, so a verymagic chase keeps its cadence parity', () => {
    // Half speed is every OTHER tick, so the count's parity — not just its
    // presence — decides which act a threat moves on. A restore at 0 would
    // chase on the wrong turns forever after.
    const stage = hallway();
    const live = new GameSession(stage, { difficulty: 'verymagic' });
    live.feedKeys('l'); // tick 1: odd, no chase
    expect(live.entities[1]!.at).toEqual({ line: 0, col: 3 });

    const restored = roundTrip(stage, live);
    const liveEvents = live.feedKeys('l'); // tick 2: even, chases
    expect(ofType(liveEvents, 'ThreatMoved')).toHaveLength(1);
    expect(restored.feedKeys('l')).toEqual(liveEvents);
  });

  it('the tallies — keystrokes, undos and hints all reach the score', () => {
    const stage = haunted();
    const live = new GameSession(stage);
    live.feedKeys('xu'); // 2 keystrokes, one undo, and the buffer back at spawn
    expect(live.hint()?.keys).toBe('G'); // so the hint is on-path, and charges
    expect(live.score).toMatchObject({ keystrokes: 2, undos: 1, hintsShown: 1, clean: false });

    const restored = roundTrip(stage, live);
    expect(restored.score).toEqual(live.score);
  });

  it('the outcome: a decided session comes back decided, and stays frozen', () => {
    const stage = loadStage('act1-four-directions.json');
    const live = new GameSession(stage);
    live.feedKeys(stage.solution);
    expect(live.outcome).toEqual({ status: 'won' });

    const restored = roundTrip(stage, live);
    expect(restored.outcome).toEqual({ status: 'won' });
    expect(restored.feed('h')).toEqual([]);
    expect(restored.keystrokes).toBe(live.keystrokes);
    expect(restored.hint()).toBeUndefined(); // frozen for hints too
  });

  it('a LOST outcome carries the condition that fired it through JSON', () => {
    const stage = loadStage('act1-four-directions.json');
    const live = new GameSession(stage, { difficulty: 'nomagic' });
    live.feedKeys('h'.repeat(21));
    expect(live.outcome).toEqual({ status: 'lost', by: { kind: 'keystrokes-over', max: 20 } });
    expect(roundTrip(stage, live).outcome).toEqual(live.outcome);
  });

  it('the fired-beat set: a reload does not re-arm a beat that already fired', () => {
    const stage = loadStage('act2-grammar-awakens.json');
    const live = new GameSession(stage);
    expect(ofType(live.feedKeys('di('), 'BeatFired').map((e) => e.beat.id)).toEqual(['aside-noticed']);

    const restored = roundTrip(stage, live);
    // `aside-noticed`'s condition STILL holds — the cursor is still inside
    // the-aside — so an empty restored set would fire it a second time here.
    expect(ofType(restored.feed('l'), 'BeatFired')).toHaveLength(0);
    // And the beat still ahead of the player fires normally.
    expect(ofType(restored.feedKeys('G'), 'BeatFired').map((e) => e.beat.id)).toEqual(['aside-removed']);
    expect(restored.outcome).toEqual({ status: 'won' });
  });

  it('the difficulty setting, and the dial it drives', () => {
    const stage = loadStage('act1-four-directions.json');
    const live = new GameSession(stage, { difficulty: 'nomagic' });
    live.feedKeys('h'.repeat(19));

    const restored = roundTrip(stage, live);
    expect(restored.difficulty).toBe('nomagic');
    expect(restored.modifiers).toEqual(live.modifiers);
    // The budget is enforced on `nomagic` alone, and this run is 19 keystrokes
    // into a budget of 20. Restored as the default `magic`, it would survive.
    restored.feedKeys('hh');
    expect(restored.outcome).toEqual({ status: 'lost', by: { kind: 'keystrokes-over', max: 20 } });
    expect(restored.hint()).toBeUndefined(); // `nomagic` refuses hints outright
  });

  it('the comfort setting, and the beat it suppresses', () => {
    const stage = loadStage('act2-grammar-awakens.json');
    const comfort = { gentle: true, jumpScares: false };
    const live = new GameSession(stage, { comfort });
    live.feedKeys('di(');

    const restored = roundTrip(stage, live);
    expect(restored.comfort).toEqual(comfort);
    // `aside-removed` is the startling one. Restored to the authored default it
    // would fire on the winning tick.
    expect(ofType(restored.feedKeys('G'), 'BeatFired')).toHaveLength(0);
    expect(restored.outcome).toEqual({ status: 'won' });
  });

  it('the key policy is re-derived from the stage, so a locked key stays locked', () => {
    // Not a horror concern — a gameplay-correctness bug any player who reloads
    // can reach. Key gating IS the pedagogy; it must not evaporate on load.
    const stage = loadStage('act1-four-directions.json');
    const live = new GameSession(stage);
    live.feedKeys('jj');

    const restored = roundTrip(stage, live);
    expect(restored.engine.state.keyPolicy).toEqual(stageKeyPolicy(stage));
    expect(restored.feed('x')).toEqual([
      { type: 'KeyRejected', key: 'x', reason: 'key-locked', line: 'You have not been given that key yet.' },
    ]);
    expect(restored.keystrokes).toBe(live.keystrokes);
  });

  it('gating follows the STAGE, so a corrected stage re-gates an old save', () => {
    // The one case that distinguishes re-deriving the policy from taking the
    // engine save's copy, and the reason the split exists: `allowedKeys` is
    // AUTHORED state. A stage fixed in M3's editor — a key it forgot to grant,
    // a key it should never have granted — must take effect on the next load
    // instead of a stale policy persisting inside every save of that stage.
    const authored = {
      id: 'corrected',
      act: 1,
      title: 'Corrected',
      buffer: ['abcdef'],
      par: 3,
      solution: 'lll',
      win: [{ kind: 'cursor-on', entity: 'exit' }],
      entities: [{ id: 'exit', kind: 'goal', at: { line: 0, col: 3 }, glyph: 'X' }],
      allowedKeys: ['l'],
    };
    const live = new GameSession(parseStage(authored));
    live.feedKeys('l');
    expect(ofType(live.feed('h'), 'KeyRejected')).toHaveLength(1);

    const corrected = parseStage({ ...authored, allowedKeys: ['hl'] });
    const restored = GameSession.restore(corrected, JSON.parse(JSON.stringify(live.snapshot())) as SessionSnapshot);
    expect(ofType(restored.feed('h'), 'KeyRejected')).toHaveLength(0);
    expect(restored.engine.cursor).toEqual({ line: 0, col: 0 });
  });

  it('refuses a snapshot that belongs to another stage', () => {
    // The one loud failure on a surface where everything else fails quietly: a
    // play restored onto the wrong stage runs perfectly and evaluates the wrong
    // conditions.
    const live = new GameSession(loadStage('act1-four-directions.json'));
    const snap = JSON.parse(JSON.stringify(live.snapshot())) as SessionSnapshot;
    expect(() => GameSession.restore(loadStage('act1-two-worlds.json'), snap)).toThrow(
      /belongs to stage "act1-four-directions", not "act1-two-worlds"/,
    );
  });
});

/**
 * M6 Wave B integration: each of the three tracks above (`command-used`,
 * hidden-state hints, the taught-undo exemption) was tested alone. These are
 * the interactions a content wave actually hits, where two tracks' changes
 * sit on the same tick or the same hint call.
 */
describe('M6 Wave B — cross-track interactions', () => {
  describe('the undo boss, whole: taught undo/redo (debts) + command-used win (cmd) + hidden-state hints (hints)', () => {
    /**
     * `teachesKeys` makes the solution's own `u`/`<C-r>` exempt from the undo
     * penalty (`scoring.ts`'s fourth rule); `win`'s second clause requires the
     * WINNING tick's own command to have been a working `<C-r>`, not merely a
     * route that reaches the same buffer (`x` alone already empties it); and
     * `hint()` must replay the player's real undo tree to tell "after `u`,
     * still needs `<C-r>`" apart from spawn — both leave buffer `'a'`, cursor
     * `0:0`, which a buffer/cursor-only hint cannot distinguish.
     */
    const undoBossWhole = (): Stage =>
      parseStage({
        id: 'undo-boss-whole',
        act: 3,
        title: 'Undo Boss, Whole',
        buffer: ['a'],
        par: 10,
        solution: 'xu<C-r>',
        teachesKeys: ['u', '<C-r>'],
        win: [
          { kind: 'buffer-equals', lines: [''] },
          { kind: 'command-used', pattern: '<C-r>$' },
        ],
      });

    it('the route wins at all three presets', () => {
      for (const difficulty of ['verymagic', 'magic', 'nomagic'] as const) {
        const session = new GameSession(undoBossWhole(), { difficulty });
        session.feedKeys('xu<C-r>');
        expect(session.outcome).toEqual({ status: 'won' });
      }
    });

    it('the retype route (just x) does not win, at any preset — buffer-equals alone is not enough', () => {
      for (const difficulty of ['verymagic', 'magic', 'nomagic'] as const) {
        const session = new GameSession(undoBossWhole(), { difficulty });
        session.feedKeys('x');
        expect(session.outcome).toEqual({ status: 'playing' });
      }
    });

    it('on magic, hint() at spawn is x (the route\'s first command), and after xu it is <C-r>', () => {
      const session = new GameSession(undoBossWhole(), { difficulty: 'magic' });
      expect(session.hint()?.keys).toBe('x');
      session.feed('x');
      session.feed('u');
      // Buffer/cursor right after `u` are back at spawn's — a hint that only
      // replayed buffer/cursor could not tell "redo it" (this route, 1 command
      // left) from "type it again" (spawn, 3 commands left) apart. Only a
      // replay of the real undo tree gets `<C-r>` here.
      expect(session.hint()?.keys).toBe('<C-r>');
    });

    it('played without hints, the route is clean on magic and nomagic — the taught undo/redo costs nothing', () => {
      for (const difficulty of ['magic', 'nomagic'] as const) {
        const session = new GameSession(undoBossWhole(), { difficulty });
        session.feedKeys('xu<C-r>');
        expect(session.outcome).toEqual({ status: 'won' });
        expect(session.score.clean).toBe(true);
      }
    });
  });

  describe("Act VI's shape: command-used for :w<CR> (cmd), hinted at the pre-save state (hints)", () => {
    it('hints :w<CR> right before it is pressed, the route wins, and BufferSaved still arrives', () => {
      // Without `command-used`, a stage whose win only needs `:w<CR>`'s EFFECT
      // has to fake a floor (a keystroke count, a buffer that only settles on
      // save) to keep the session `playing` up to the save — `command-used`
      // lets Act VI's actual shape be stated directly: the win needs the SAVE
      // ITSELF to have happened, not just a buffer that could have been saved.
      const stage = parseStage({
        id: 'act-vi-save',
        act: 6,
        title: 'Act VI Save',
        buffer: ['ab'],
        par: 4,
        solution: 'x:w<CR>',
        win: [
          { kind: 'buffer-equals', lines: ['b'] },
          { kind: 'command-used', pattern: '^:w<CR>$' },
        ],
      });
      const session = new GameSession(stage);
      session.feed('x');
      // Buffer already reads 'b' — buffer-equals holds — but command-used does
      // not yet, so the session is still playing right where `:w<CR>` is due.
      expect(session.outcome).toEqual({ status: 'playing' });
      expect(session.engine.lines).toEqual(['b']);
      // `:w` changes neither buffer nor cursor, so the pre-`:w` and post-`:w`
      // states are buffer/cursor-identical — `HintOptions.skipSolved` is what
      // keeps this from reporting nothing at all (`hints.ts`'s header).
      expect(session.hint()).toEqual({ keys: ':w<CR>', index: 1, total: 2, onPath: true });
      const events = session.feedKeys(':w<CR>');
      expect(events).toContainEqual({ type: 'BufferSaved', force: false });
      expect(session.outcome).toEqual({ status: 'won' });
    });
  });

  describe("the macro beat's shape: command-used for @a (cmd) fires only on the replay, hinted at every prefix (hints)", () => {
    it('a beat on @a does not fire on qa or q, fires once the macro actually runs, and hint() is right at each step', () => {
      const stage = parseStage({
        id: 'macro-beat',
        act: 5,
        title: 'Macro Beat',
        buffer: ['hello'],
        par: 6,
        solution: 'qaxq@a',
        win: [{ kind: 'buffer-equals', lines: ['definitely-not-the-buffer'] }], // never holds — the beat is what's under test
        beats: [{ id: 'macro-ran', text: 'The recording plays back.', startling: false, on: { kind: 'command-used', pattern: '^@a$' } }],
      });
      const session = new GameSession(stage);

      expect(session.hint()?.keys).toBe('qa');
      // `qa` is two keystrokes (register-start `q`, then the letter `a`), so
      // this goes through `feedKeys`, not a single `feed` — `feed` takes ONE
      // `KeyToken`, and `qa` fed as one would-be token is not a key at all.
      expect(ofType(session.feedKeys('qa'), 'BeatFired')).toHaveLength(0);
      expect(session.hint()?.keys).toBe('x');

      expect(ofType(session.feed('x'), 'BeatFired')).toHaveLength(0);
      expect(session.hint()?.keys).toBe('q');

      // Stopping the recording is the same kind of buffer/cursor no-op as
      // starting it — and it is not the macro running, so no beat here either.
      expect(ofType(session.feed('q'), 'BeatFired')).toHaveLength(0);
      expect(session.hint()?.keys).toBe('@a');

      // The replay itself: the beat fires exactly here. `@a` is two keystrokes
      // too (`@`, then the register letter), so `feedKeys` again.
      expect(ofType(session.feedKeys('@a'), 'BeatFired').map((e) => e.beat.id)).toEqual(['macro-ran']);
    });
  });
});

describe('act5-rewrite, SHIPPED: a blunt :%s cannot win (M6 Wave E done-line)', () => {
  /**
   * Loaded from `content/stages/act5-rewrite.json` itself, like the undo boss
   * above. The win is a SELECTIVE `buffer-equals`: the `you:` lines soften and
   * the `them:` lines keep `always`, so a substitution over every line can
   * never reach it, and `rewriting-the-sentence` names that as false.
   */
  const rewrite = () => loadStage('act5-rewrite.json');
  const winLines = () => rewrite().win.find((c) => c.kind === 'buffer-equals')?.lines;

  it('the shipped solution wins at par', () => {
    const session = new GameSession(rewrite());
    session.feedKeys(rewrite().solution);
    expect(session.outcome).toEqual({ status: 'won' });
    expect(session.keystrokes).toBe(rewrite().par);
  });

  it('a blunt :%s softens their lines too, fires the named beat, and never wins', () => {
    const session = new GameSession(rewrite());
    const events = session.feedKeys(':%s/always/sometimes/g<CR>');
    expect(ofType(events, 'BeatFired').map((e) => e.beat.id)).toEqual(['rewriting-the-sentence']);
    const rest = session.feedKeys(':v/ /d<CR>');
    expect(ofType(rest, 'BeatFired').map((e) => e.beat.id)).toEqual(['kinder-and-untrue']);
    expect(session.engine.lines).not.toEqual(winLines());
    expect(session.outcome).toEqual({ status: 'playing' });
  });

  it('the /c route, answered instance by instance, wins', () => {
    const session = new GameSession(rewrite());
    const events = session.feedKeys(':%s/always/sometimes/gc<CR>ynyny:v/ /d<CR>');
    expect(session.outcome).toEqual({ status: 'won' });
    expect(ofType(events, 'BeatFired').map((e) => e.beat.id)).toEqual(['only-yours']);
  });
});
