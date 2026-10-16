/**
 * Semantics the golden harness structurally cannot see, pinned by hand.
 *
 * Vim omits EMPTY registers from the oracle's output, so a golden can never
 * distinguish "register untouched" from "register overwritten with nothing" —
 * yet real Vim 9.1 makes exactly that distinction (verified by hand on
 * 2026-08-11, vim 9.1.1752, `-u NONE` + the harness baseline options):
 *
 *  - an empty-region YANK still writes its registers, clearing them
 *  - `C` on an empty line writes an empty small delete ("- and unnamed)
 *  - `dl`, `cl`/`s` and `D` on an empty line touch no register at all
 *
 * Also here: snapshot/restore round-trips that no golden exercises.
 */

import { describe, expect, it } from 'vitest';

import { VimEngine } from './engine.ts';
import { DEFAULT_OPTIONS } from './operators.ts';
import { MAX_COUNT } from './state.ts';
import type { ResolvedCommand } from './types.ts';

/** An engine whose unnamed and "0 registers are seeded with 'a'. */
function seeded(): VimEngine {
  const engine = new VimEngine(['ab', ''], { line: 0, col: 0 });
  engine.feedKeys('yl');
  expect(engine.snapshot().registers['"']?.text).toBe('a');
  expect(engine.snapshot().registers['0']?.text).toBe('a');
  engine.feedKeys('j');
  return engine;
}

describe('empty-region register semantics (hand-verified against Vim 9.1)', () => {
  it('yank over an empty region clears the unnamed and "0 registers', () => {
    const engine = seeded();
    engine.feedKeys('yl');
    expect(engine.snapshot().registers['"']).toEqual({ text: '', type: 'charwise' });
    expect(engine.snapshot().registers['0']).toEqual({ text: '', type: 'charwise' });
  });

  it('an explicit-register empty yank clears that register but keeps "0', () => {
    const engine = seeded();
    engine.feedKeys('"ayl');
    expect(engine.snapshot().registers['a']).toEqual({ text: '', type: 'charwise' });
    expect(engine.snapshot().registers['"']?.text).toBe('');
    expect(engine.snapshot().registers['0']?.text).toBe('a');
  });

  it('C on an empty line writes an empty small delete, keeping "0', () => {
    const engine = seeded();
    engine.feedKeys('CX<Esc>');
    expect(engine.lines).toEqual(['ab', 'X']);
    expect(engine.snapshot().registers['"']?.text).toBe('');
    expect(engine.snapshot().registers['-']?.text).toBe('');
    expect(engine.snapshot().registers['0']?.text).toBe('a');
  });

  it.each(['dl', 'sZ<Esc>', 'clZ<Esc>', 'D'])('%s on an empty line touches no register', (keys) => {
    const engine = seeded();
    engine.feedKeys(keys);
    expect(engine.snapshot().registers['"']?.text).toBe('a');
    expect(engine.snapshot().registers['-']).toBeUndefined();
  });
});

describe('put from a register with nothing in it', () => {
  // The goldens pin the BUFFER, cursor and undo consequences of all three
  // register states. What they cannot see is the reported event, because Vim's
  // beep is not in the oracle's output — and that event is what the game layer
  // renders in character, so it is worth pinning here.

  const rejections = (engine: VimEngine, keys: string) =>
    engine.feedKeys(keys).filter((e) => e.type === 'InvalidCommand');

  it('an UNSET register reports empty-register, and still mints an undo node', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    engine.feedKeys('x');
    expect(rejections(engine, '"zp')).toEqual([
      { type: 'InvalidCommand', keys: '"zp', reason: 'empty-register' },
    ]);
    // The node was minted before the register lookup failed, so `u` burns on it.
    engine.feedKeys('u');
    expect(engine.lines).toEqual(['bc']);
  });

  it('a WRITTEN-but-empty register is put silently, with no rejection', () => {
    const engine = new VimEngine(['abc', ''], { line: 0, col: 0 });
    engine.feedKeys('xj');
    engine.feedKeys('yl'); // yank over an empty region: written, and empty
    expect(rejections(engine, 'p')).toEqual([]);
    engine.feedKeys('u');
    expect(engine.lines).toEqual(['bc', '']);
  });

  it('the black hole reads back as written-but-empty, not as unset', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    engine.feedKeys('x');
    expect(rejections(engine, '"_p')).toEqual([]);
    engine.feedKeys('u');
    expect(engine.lines).toEqual(['bc']);
  });
});

describe(':w / :q — events the golden oracle cannot express', () => {
  // Neither event is in the comparator's diff surface (buffer/cursor/registers
  // only), so a golden could not tell "emitted BufferSaved" from "did nothing"
  // either way. `:q` is worse than merely untestable there: running it for
  // real against the batched harness process would actually try to quit Vim
  // mid-run and corrupt every case after it, so it must never appear in a
  // wave4-excmd.yaml case. Both are exercised here instead, straight against
  // the engine, where core's zero-I/O contract — no filesystem write, no
  // process exit, just an event for the host to act on — is directly visible.

  it(':w emits BufferSaved and leaves the buffer untouched', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const events = engine.feedKeys(':w<CR>');
    expect(events).toContainEqual({ type: 'BufferSaved', force: false });
    expect(engine.lines).toEqual(['abc']);
    expect(engine.mode).toBe('normal');
  });

  it(':w! sets force', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const events = engine.feedKeys(':w!<CR>');
    expect(events).toContainEqual({ type: 'BufferSaved', force: true });
  });

  it(':q emits QuitRequested without touching the buffer', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const events = engine.feedKeys(':q<CR>');
    expect(events).toContainEqual({ type: 'QuitRequested', force: false });
    expect(engine.lines).toEqual(['abc']);
  });

  it(':q! sets force', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const events = engine.feedKeys(':q!<CR>');
    expect(events).toContainEqual({ type: 'QuitRequested', force: true });
  });
});

describe('ZZ / ZQ — nv_Zet, another pair the golden oracle cannot express', () => {
  // README detail 13: `ZZ`/`ZQ` must never appear in a case's `keys`, not even
  // to prove they fail — running either for real against the batched harness
  // process actually tries to quit Vim mid-run, aborting or hanging the whole
  // generate. Pinned here instead, straight against the engine, the same way
  // `:w`/`:q` are above. Real Vim's `nv_Zet` (normal.c) runs `:x` for `ZZ` and
  // `:q!` for `ZQ`; core has no `:x` and no modified flag to decide one, so
  // per the M6 plan `ZZ` emits both events `:x` would cause, unconditionally.
  //
  // `checkclearopq` — also read from source — is what everything below hangs
  // on: it beeps and clears the pending operator (or, in Visual mode, just
  // beeps) whenever it is called, and Vim's `NV_NCH_NOP` flag means it is
  // called BEFORE a second character is even read when an operator is
  // pending, but AFTER one is read otherwise (including in Visual mode, where
  // an operator is never "pending" the way it is in Normal mode). The
  // `dZ`/visual cases below were measured against real Vim with a scratch
  // probe (`Zx`/`dZx`/`VZxjd` vs. a bare `x`/`Vjd`) before writing any engine
  // code, since neither shape can be goldened directly.

  const zzEvents = [
    { type: 'BufferSaved', force: false },
    { type: 'QuitRequested', force: false },
  ];

  it('ZZ emits BufferSaved then QuitRequested, in that order, and changes nothing else', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 1 });
    const events = engine.feedKeys('ZZ');
    expect(events.filter((e) => e.type === 'BufferSaved' || e.type === 'QuitRequested')).toEqual(zzEvents);
    expect(engine.lines).toEqual(['abc']);
    expect(engine.cursor).toEqual({ line: 0, col: 1 });
    expect(engine.mode).toBe('normal');
    expect(engine.state.registers).toEqual({});
  });

  it('ZQ emits only QuitRequested, forced, with no save', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const events = engine.feedKeys('ZQ');
    expect(events.filter((e) => e.type === 'BufferSaved' || e.type === 'QuitRequested')).toEqual([
      { type: 'QuitRequested', force: true },
    ]);
    expect(engine.lines).toEqual(['abc']);
    expect(engine.cursor).toEqual({ line: 0, col: 0 });
  });

  it('a count is ignored: 3ZZ fires the identical events as a bare ZZ', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const events = engine.feedKeys('3ZZ');
    expect(events.filter((e) => e.type === 'BufferSaved' || e.type === 'QuitRequested')).toEqual(zzEvents);
  });

  it('a register prefix is ignored: "aZZ writes nothing to "a and fires the identical events', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const events = engine.feedKeys('"aZZ');
    expect(events.filter((e) => e.type === 'BufferSaved' || e.type === 'QuitRequested')).toEqual(zzEvents);
    expect(engine.state.registers['a']).toBeUndefined();
  });

  it.each(['x', 'q', 'y', '<Esc>'])('Z followed by %s is an invalid command, both keys consumed', (second) => {
    // `nv_Zet`'s `switch (cap->nchar)` has no `<Esc>` case of its own — unlike
    // `find`/`replace`/`search`/`textobject` above, `<Esc>` is NOT special-
    // cased to cancel quietly here, so `Z<Esc>` falls to the same
    // `default: clearopbeep` as any other wrong second key.
    const engine = new VimEngine(['abcde'], { line: 0, col: 0 });
    const events = engine.feedKeys(`Z${second}`);
    expect(events).toContainEqual({ type: 'InvalidCommand', keys: `Z${second}`, reason: 'unknown-key' });
    expect(events.some((e) => e.type === 'BufferSaved' || e.type === 'QuitRequested')).toBe(false);
    expect(engine.lines).toEqual(['abcde']);
    expect(engine.cursor).toEqual({ line: 0, col: 0 });
    expect(engine.mode).toBe('normal');
  });

  it('an operator pending does not wait for a second character: dZ aborts on Z alone, and the next key is a fresh command', () => {
    // Measured against real Vim: `dZx` on 'abcde' leaves the identical buffer
    // and cursor as a bare `x` from the start. `normal_cmd_needs_more_chars`
    // is false for Z's NV_NCH_NOP flag once an operator is pending, so
    // `checkclearopq` fires on `Z` itself before a second character is ever
    // read — the operator is cleared having consumed only `d` and `Z`, and
    // `x` starts over as its own, unrelated command.
    const engine = new VimEngine(['abcde'], { line: 0, col: 0 });
    const events = engine.feedKeys('dZ');
    expect(events).toContainEqual({ type: 'InvalidCommand', keys: 'dZ', reason: 'no-such-motion' });
    expect(engine.lines).toEqual(['abcde']);
    engine.feedKeys('x');
    expect(engine.lines).toEqual(['bcde']);
  });

  it('Visual mode: Z{c} beeps but the selection survives, for a safe c', () => {
    // Measured: `VZxjd` and `Vjd` land on the identical buffer. `checkclearopq`
    // beeps because VIsual_active is true, and `clearop` only resets the
    // pending operator — it never touches VIsual_active, so the selection (and
    // the anchor it grows from) is untouched.
    const engine = new VimEngine(['one', 'two', 'three'], { line: 0, col: 0 });
    engine.feedKeys('V');
    const events = engine.feedKeys('Zx');
    expect(events).toContainEqual({ type: 'InvalidCommand', keys: 'Zx', reason: 'unknown-key' });
    expect(engine.mode).toBe('visual-line');
    engine.feedKeys('jd');
    expect(engine.lines).toEqual(['three']);
  });

  it('Visual mode: even Z then Z/Q never reaches nv_Zet\'s own switch — it beeps like any other second key', () => {
    // checkclearopq runs BEFORE nv_Zet's `switch (cap->nchar)`, so a second
    // character of literally 'Z' or 'Q' still just beeps in Visual mode — it
    // is never dispatched to the quit logic. (Not run against real Vim: this
    // is exactly the shape README detail 13 forbids feeding to the batched
    // harness. Read directly from `checkclearopq`/`nv_Zet` in normal.c.)
    const engine = new VimEngine(['one', 'two', 'three'], { line: 0, col: 0 });
    engine.feedKeys('V');
    const events = engine.feedKeys('ZZ');
    expect(events).toContainEqual({ type: 'InvalidCommand', keys: 'ZZ', reason: 'unknown-key' });
    expect(events.some((e) => e.type === 'BufferSaved' || e.type === 'QuitRequested')).toBe(false);
    expect(engine.mode).toBe('visual-line');
  });

  it('. after ZZ still repeats the change recorded before it — ZZ is not dot-recorded', () => {
    const engine = new VimEngine(['abcde'], { line: 0, col: 0 });
    engine.feedKeys('x');
    expect(engine.lines).toEqual(['bcde']);
    engine.feedKeys('ZZ');
    engine.feedKeys('.');
    expect(engine.lines).toEqual(['cde']);
  });

  it('ZZ is captured verbatim by an open macro recording, and its events fire again on replay', () => {
    const engine = new VimEngine(['aaaa'], { line: 0, col: 0 });
    engine.feedKeys('qa');
    engine.feedKeys('x');
    const recorded = engine.feedKeys('ZZ');
    expect(recorded).toContainEqual({ type: 'BufferSaved', force: false });
    expect(recorded).toContainEqual({ type: 'QuitRequested', force: false });
    engine.feedKeys('q');
    expect(engine.lines).toEqual(['aaa']);
    expect(engine.state.macros['a']).toEqual(['x', 'Z', 'Z']);

    const replayed = engine.feedKeys('@a');
    expect(engine.lines).toEqual(['aa']);
    expect(replayed).toContainEqual({ type: 'BufferSaved', force: false });
    expect(replayed).toContainEqual({ type: 'QuitRequested', force: false });
  });

  it('CommandResolved reports the plain shape "ZZ"/"ZQ", not folded into any other command', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const fired: ResolvedCommand[] = [];
    engine.onCommandResolved((c) => fired.push(c));
    engine.feedKeys('ZZ');
    expect(fired).toEqual([{ keys: 'ZZ', keystrokes: 2, shape: 'ZZ' }]);

    const engine2 = new VimEngine(['abc'], { line: 0, col: 0 });
    const fired2: ResolvedCommand[] = [];
    engine2.onCommandResolved((c) => fired2.push(c));
    engine2.feedKeys('ZQ');
    expect(fired2).toEqual([{ keys: 'ZQ', keystrokes: 2, shape: 'ZQ' }]);
  });

  it('CommandResolved abstracts a count in the shape: 3ZZ -> "{count}ZZ"', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    const fired: ResolvedCommand[] = [];
    engine.onCommandResolved((c) => fired.push(c));
    engine.feedKeys('3ZZ');
    expect(fired).toEqual([{ keys: '3ZZ', keystrokes: 3, shape: '{count}ZZ' }]);
  });
});

describe(':s ... c — sequential confirm responses (hand-verified through a real pty)', () => {
  // The golden oracle cannot see this at all: `feedkeys(..., 'xt')` under -es
  // drives the FIRST confirm response correctly but silently drops every
  // later one in the same `:s` invocation (measured with a scratch probe —
  // see tools/goldens/README.md and the wave4-subst.yaml file header).
  // Confirmed as an -es/feedkeys artifact, not real Vim, by driving actual
  // interactive Vim through a pty on 2026-08-16 (vim 9.1.1752, harness
  // baseline options): 5 keystrokes of `y` against 5 matches produced "Q Q Q
  // Q Q" and Vim's own "5 substitutions on 1 line" message. Every case here
  // is a direct transcription of that pty session or Vim's documented
  // `:help :s_flags` key semantics, exercised straight against the engine.

  it('every "y" in a row accepts every match — the pty-measured case', () => {
    const engine = new VimEngine(['x x x x x'], { line: 0, col: 0 });
    engine.feedKeys(':s/x/Q/gc<CR>yyyyy');
    expect(engine.lines).toEqual(['Q Q Q Q Q']);
  });

  it('y then n then y: accept, skip, accept — on one line', () => {
    const engine = new VimEngine(['x a x a x'], { line: 0, col: 0 });
    engine.feedKeys(':s/x/Q/gc<CR>yny');
    expect(engine.lines).toEqual(['Q a x a Q']);
  });

  it('y then n then y across separate lines (no g needed — one match per line)', () => {
    const engine = new VimEngine(['x1', 'x2', 'x3'], { line: 0, col: 0 });
    engine.feedKeys(':%s/x/Q/c<CR>yny');
    expect(engine.lines).toEqual(['Q1', 'x2', 'Q3']);
  });

  it('a after some manual decisions accepts itself and every remaining match', () => {
    const engine = new VimEngine(['x a x a x'], { line: 0, col: 0 });
    engine.feedKeys(':s/x/Q/gc<CR>na');
    expect(engine.lines).toEqual(['x a Q a Q']);
  });

  it('a sequence of accepts is ONE undo block, not one per match', () => {
    const engine = new VimEngine(['x x x'], { line: 0, col: 0 });
    engine.feedKeys(':s/x/Q/gc<CR>yyy');
    expect(engine.lines).toEqual(['Q Q Q']);
    engine.feedKeys('u');
    expect(engine.lines).toEqual(['x x x']);
  });

  it('cursor lands on first non-blank of the LAST accepted line, not the last prompt', () => {
    const engine = new VimEngine(['x1', 'x2', 'y3'], { line: 0, col: 0 });
    engine.feedKeys(':%s/x/Q/c<CR>yy');
    expect(engine.lines).toEqual(['Q1', 'Q2', 'y3']);
    expect(engine.cursor).toEqual({ line: 1, col: 0 });
  });
});

describe(':g/:v — a body the golden oracle cannot safely drive', () => {
  // `:s ... c` as a :g body is a genuine real-Vim feature (confirmed with a
  // scratch probe: the confirm loop really does run once per matched line),
  // but this project's oracle already cannot drive one plain `:s ... c`
  // session past its first response (wave4-subst.yaml's own header) — asking
  // it to drive one from inside `:g` on top of that is unmeasurable, so this
  // engine rejects the combination outright, UP FRONT, before touching
  // anything at all. That "touching nothing" is the one thing a golden could
  // never prove either way (the comparator only diffs buffer/cursor/
  // registers, never the specific InvalidReason), so both halves — the
  // rejection itself and its true no-op side effects — are pinned here.

  it('rejects a confirm-flagged :s body without moving the cursor at all', () => {
    const engine = new VimEngine(['x1', 'y', 'x2', 'y'], { line: 1, col: 0 });
    const events = engine.feedKeys(':g/x/s/x/y/gc<CR>');
    expect(events).toContainEqual(expect.objectContaining({ type: 'InvalidCommand', reason: 'invalid-global' }));
    expect(engine.lines).toEqual(['x1', 'y', 'x2', 'y']);
    // Real Vim, by contrast, DOES walk the cursor to the last matched line
    // here (verified with the same probe) even though nothing ends up
    // confirmed — this engine's up-front rejection never even starts the
    // scan, so the cursor is untouched instead. That divergence is the whole
    // point of this test existing outside the golden family.
    expect(engine.cursor).toEqual({ line: 1, col: 0 });
  });

  it('a nested :g/:v body is rejected the same way, on every matched line', () => {
    const engine = new VimEngine(['x1', 'y', 'x2', 'y'], { line: 0, col: 0 });
    const events = engine.feedKeys(':g/x/g/y/d<CR>');
    const rejections = events.filter((e) => e.type === 'InvalidCommand' && e.reason === 'invalid-global');
    // Once per outer-matched line (x1, x2) — the outer loop never aborts on
    // the inner rejection, matching real Vim's own "visits every match
    // regardless" behavior for a per-line body failure.
    expect(rejections).toHaveLength(2);
    expect(engine.lines).toEqual(['x1', 'y', 'x2', 'y']);
  });
});

describe('snapshot/restore', () => {
  it('restoring a mid-insert snapshot yields a live normal-mode engine', () => {
    const engine = new VimEngine(['abc'], { line: 0, col: 0 });
    engine.feedKeys('iX');
    // Insert-mode edits apply live, so the typed text is already in the buffer;
    // a snapshot cannot and must not roll the half-finished session back.
    expect(engine.lines).toEqual(['Xabc']);

    const restored = VimEngine.restore(engine.snapshot());
    expect(restored.mode).toBe('normal');
    expect(restored.lines).toEqual(['Xabc']);
    // The restored engine must accept keys — a zombie rejects even <Esc>.
    restored.feedKeys('x');
    expect(restored.lines).toEqual(['Xbc']);
  });

  it('options survive the snapshot round-trip', () => {
    const engine = new VimEngine(['foo'], { line: 0, col: 0 }, { ...DEFAULT_OPTIONS, shiftwidth: 2 });
    const restored = VimEngine.restore(engine.snapshot());
    restored.feedKeys('>>');
    expect(restored.lines).toEqual(['  foo']);
  });
});

describe('leaving visual mode (hand-verified against Vim 9.1, 2026-08-18)', () => {
  it('a non-operator exit clamps a `$` cursor back onto the last character', () => {
    // Measured: real Vim's `v$<Esc>x` deletes the last character. The
    // end-of-line NUL is a legal cursor position only WHILE visual mode is
    // active; without the clamp in `leaveVisual` the `x` lands one column out
    // and silently deletes nothing.
    const engine = new VimEngine(['ab', 'cd']);
    engine.feedKeys('v$<Esc>');
    expect(engine.cursor).toEqual({ line: 0, col: 1 });
    engine.feedKeys('x');
    expect(engine.lines).toEqual(['a', 'cd']);
  });

  it('the `v` toggle exit clamps the same way', () => {
    const engine = new VimEngine(['ab', 'cd']);
    engine.feedKeys('v$v');
    expect(engine.cursor).toEqual({ line: 0, col: 1 });
  });

  it('`gv` still reselects out to the end-of-line NUL afterwards', () => {
    // The clamp is on the CURSOR only — `lastVisual` keeps the raw `$`
    // position, or the reselected `v$d` would stop joining the next line up.
    const engine = new VimEngine(['ab', 'cd']);
    engine.feedKeys('v$<Esc>gvd');
    expect(engine.lines).toEqual(['cd']);
  });
});

describe('undo and marks', () => {
  const lines = ['one', 'two', 'three', 'four', 'five'];

  it('g- and g+ carry marks across the same hops u and <C-r> would', () => {
    const e = new VimEngine(lines, { line: 0, col: 0 });
    e.feedKeys('jjma');
    e.feedKeys('ggdd');
    e.feedKeys('g-');
    expect(e.state.marks['a']).toEqual({ line: 2, col: 0 });
    e.feedKeys('g+');
    expect(e.state.marks['a']).toEqual({ line: 1, col: 0 });
  });

  it('marks come back through a snapshot taken after an undo', () => {
    const e = new VimEngine(lines, { line: 0, col: 0 });
    e.feedKeys('jjma');
    e.feedKeys('ggdd');
    const restored = VimEngine.restore(JSON.parse(JSON.stringify(e.snapshot())));
    restored.feedKeys('u');
    expect(restored.state.marks['a']).toEqual({ line: 2, col: 0 });
  });
});

describe('counts and escapes the oracle cannot drive', () => {
  it('a huge count is capped instead of freezing or throwing', () => {
    const e = new VimEngine(['one', 'two'], { line: 0, col: 0 });
    e.feedKeys('yy');
    e.feedKeys('999999999p');
    expect(e.lines.length).toBe(2 + MAX_COUNT);
    const c = new VimEngine(['x'], { line: 0, col: 0 });
    c.feedKeys('yl');
    expect(() => c.feedKeys('99999999999999p')).not.toThrow();
    expect(c.lines[0]!.length).toBe(1 + MAX_COUNT);
  });

  it('operator count times motion count is capped too', () => {
    const e = new VimEngine(['a'], { line: 0, col: 0 });
    e.feedKeys('yy');
    e.feedKeys('99999p');
    e.feedKeys('u');
    e.feedKeys('99999d99999d');
    expect(e.lines.length).toBeGreaterThanOrEqual(1);
  });

  it('\\n in a pattern matches nothing rather than the letter n', () => {
    const e = new VimEngine(['nnn', 'abc'], { line: 0, col: 0 });
    e.feedKeys('/\\n');
    const events = e.feedKeys('<CR>');
    expect(e.cursor).toEqual({ line: 0, col: 0 });
    expect(events.some((ev) => ev.type === 'InvalidCommand')).toBe(true);
  });
});
