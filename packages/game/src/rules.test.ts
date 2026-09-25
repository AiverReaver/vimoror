/**
 * rules.ts — condition evaluation and the outcome order.
 *
 * The one decision pinned here rather than anywhere else: LOSE BEFORE WIN on
 * the same tick. Flip that order and exactly one test fails, by name.
 */

import { describe, expect, it } from 'vitest';
import { evalCondition, evaluate, type Entity, type RuleContext } from './index.ts';

const goal: Entity = { id: 'goal', kind: 'goal', at: { line: 1, col: 3 }, glyph: 'X' };

const ctx = (patch: Partial<RuleContext> = {}): RuleContext => ({
  lines: ['ab', 'cdef'],
  cursor: { line: 0, col: 0 },
  entities: [goal],
  keystrokes: 0,
  reached: new Set(),
  // Neutral defaults for `command-used`: a command no shipped pattern in this
  // file's own tests is written to match, and not failed — a case that cares
  // patches both explicitly.
  command: { keys: 'x', keystrokes: 1, shape: 'x' },
  commandFailed: false,
  ...patch,
});

describe('evalCondition', () => {
  it('cursor-on tests the LIVE entity position handed to it', () => {
    const c = { kind: 'cursor-on', entity: 'goal' } as const;
    expect(evalCondition(c, ctx({ cursor: { line: 1, col: 3 } }))).toBe(true);
    expect(evalCondition(c, ctx())).toBe(false);
    // A moved copy of the entity wins over the authored coordinates.
    const movedGoal: Entity = { ...goal, at: { line: 0, col: 0 } };
    expect(evalCondition(c, ctx({ entities: [movedGoal] }))).toBe(true);
  });

  it('cursor-on an unknown entity is false, not a crash', () => {
    expect(evalCondition({ kind: 'cursor-on', entity: 'ghost' }, ctx())).toBe(false);
  });

  it('buffer-equals is exact, length included', () => {
    expect(evalCondition({ kind: 'buffer-equals', lines: ['ab', 'cdef'] }, ctx())).toBe(true);
    expect(evalCondition({ kind: 'buffer-equals', lines: ['ab'] }, ctx())).toBe(false);
    expect(evalCondition({ kind: 'buffer-equals', lines: ['ab', 'cdeF'] }, ctx())).toBe(false);
  });

  it('keystrokes-over is strictly over — winning on the budget itself is safe', () => {
    const c = { kind: 'keystrokes-over', max: 5 } as const;
    expect(evalCondition(c, ctx({ keystrokes: 5 }))).toBe(false);
    expect(evalCondition(c, ctx({ keystrokes: 6 }))).toBe(true);
  });

  it('threat-reaches-cursor reads the transient reached set', () => {
    const c = { kind: 'threat-reaches-cursor' } as const;
    expect(evalCondition(c, ctx())).toBe(false);
    expect(evalCondition(c, ctx({ reached: new Set(['t']) }))).toBe(true);
  });

  it('command-used matches the resolved KEYS, unanchored', () => {
    const c = { kind: 'command-used', pattern: '<C-r>$' } as const;
    expect(evalCondition(c, ctx({ command: { keys: '<C-r>', keystrokes: 1, shape: '<C-r>' } }))).toBe(true);
    // Unanchored on the left: a count prefix still matches an end-anchored pattern.
    expect(evalCondition(c, ctx({ command: { keys: '3<C-r>', keystrokes: 2, shape: '{count}<C-r>' } }))).toBe(true);
    expect(evalCondition(c, ctx({ command: { keys: 'u', keystrokes: 1, shape: 'u' } }))).toBe(false);
  });

  it('command-used matches keys, NOT shape — digits inside the pattern text are literal', () => {
    // Measured against `shapeOf`: `:s/2024/x/g<CR>` shapes to
    // `:s/{count}/x/g<CR>`, which would never match a literal `2024` pattern
    // if this condition read shape instead of keys.
    const c = { kind: 'command-used', pattern: '^:s/2024/' } as const;
    const command = { keys: ':s/2024/x/g<CR>', keystrokes: 15, shape: ':s/{count}/x/g<CR>' };
    expect(evalCondition(c, ctx({ command }))).toBe(true);
  });

  it('command-used is false on a FAILED command even when the pattern matches its keys', () => {
    const c = { kind: 'command-used', pattern: '<C-r>$' } as const;
    const command = { keys: '<C-r>', keystrokes: 1, shape: '<C-r>' };
    expect(evalCondition(c, ctx({ command, commandFailed: false }))).toBe(true);
    expect(evalCondition(c, ctx({ command, commandFailed: true }))).toBe(false);
  });

  it(
    "command-used compiles with the SAME 'u' flag schema.ts validated the pattern with " +
      '(repair-round regression: a hand-rolled second `new RegExp` here could silently drop ' +
      "it — `\\p{L}` matches a letter WITH `u` and matches the literal text `p{L}` WITHOUT it)",
    () => {
      const c = { kind: 'command-used', pattern: '^\\p{L}$' } as const;
      const command = { keys: 'g', keystrokes: 1, shape: 'g' };
      expect(evalCondition(c, ctx({ command }))).toBe(true);
    },
  );
});

describe('evaluate', () => {
  const winOnGoal = [{ kind: 'cursor-on', entity: 'goal' } as const];

  it('win requires ALL conditions', () => {
    const stage = {
      win: [...winOnGoal, { kind: 'buffer-equals' as const, lines: ['nope'] }],
      lose: [],
    };
    expect(evaluate(stage, ctx({ cursor: { line: 1, col: 3 } }))).toEqual({ status: 'playing' });
  });

  it('lose fires on ANY condition and names which one', () => {
    const budget = { kind: 'keystrokes-over', max: 3 } as const;
    const stage = { win: winOnGoal, lose: [{ kind: 'threat-reaches-cursor' } as const, budget] };
    expect(evaluate(stage, ctx({ keystrokes: 4 }))).toEqual({ status: 'lost', by: budget });
  });

  it('wins when every condition holds and nothing fires', () => {
    const stage = { win: winOnGoal, lose: [{ kind: 'threat-reaches-cursor' } as const] };
    expect(evaluate(stage, ctx({ cursor: { line: 1, col: 3 } }))).toEqual({ status: 'won' });
  });

  it('lose beats win on the same tick — the threat gets you at the exit', () => {
    const reach = { kind: 'threat-reaches-cursor' } as const;
    const stage = { win: winOnGoal, lose: [reach] };
    const tied = ctx({ cursor: { line: 1, col: 3 }, reached: new Set(['t']) });
    expect(evaluate(stage, tied)).toEqual({ status: 'lost', by: reach });
  });
});
