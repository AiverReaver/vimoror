/**
 * par-search.ts — the search that found M6 Wave C's four shortcuts.
 *
 * Inline fixtures small enough to search exhaustively in milliseconds. Each
 * expectation was measured before it became an assertion.
 */

import { describe, expect, it } from 'vitest';
import { parseStage } from '../packages/game/src/index.ts';
import { searchStage } from './par-search.ts';

/** Delete the X. The shipped route wanders (`llhx`); `lx` does it in two. */
const wasteful = parseStage({
  id: 'wasteful',
  act: 1,
  title: 'Wasteful',
  buffer: ['aXb'],
  allowedKeys: ['hl', 'x'],
  teachesKeys: ['x'],
  par: 4,
  solution: 'llhx',
  win: [{ kind: 'buffer-equals', lines: ['ab'] }],
});

describe('searchStage', () => {
  it('finds a winning route cheaper than par, globally and for the edit itself', () => {
    const report = searchStage(wasteful);
    expect(report.global).toEqual({ kind: 'found', cost: 2, route: 'lx' });
    expect(report.edits).toEqual([{ keys: 'llhx', cost: 4, best: { kind: 'found', cost: 2, route: 'lx' } }]);
  });

  it('proves a taught key is required when locking it leaves no route at all', () => {
    // `h` and `l` cannot delete anything, and three cursor columns are a
    // finite space, so the search is exhaustive rather than truncated.
    expect(searchStage(wasteful).locked).toEqual([{ key: 'x', result: { kind: 'none' } }]);
  });

  it('judges an edit that types text on its lead-in into insert mode', () => {
    // `li` reaches insert mode at column 1 in two keys; `a` gets there in one.
    // The typed word `b` is the solution's own, and the only text searched.
    const report = searchStage(
      parseStage({
        id: 'lead-in',
        act: 1,
        title: 'Lead In',
        buffer: ['ac'],
        allowedKeys: ['hlia', 'b'],
        par: 4,
        solution: 'lib<Esc>',
        win: [{ kind: 'buffer-equals', lines: ['abc'] }],
      }),
    );
    expect(report.words).toEqual(['b']);
    expect(report.edits).toEqual([{ keys: 'lib<Esc>', cost: 4, leadIn: 2, best: { kind: 'found', cost: 1, route: 'a' } }]);
    expect(report.global).toEqual({ kind: 'found', cost: 3, route: 'ab<Esc>' });
  });

  it('keeps two states apart when only their undo trees differ', () => {
    // `ra` replaces `a` with `a`: the text is unchanged but an undo node and a
    // dot record exist. `rau` is then `ra` in every field but the redo it
    // holds, and it costs more, so a key blind to the undo tree prunes it as
    // already seen and the redo win becomes invisible (measured: `none`).
    // Mutation-checked by dropping the undo view from the key.
    const redoOnly = parseStage({
      id: 'redo-only',
      act: 1,
      title: 'Redo Only',
      buffer: ['a'],
      allowedKeys: ['ra', 'u', '<C-r>'],
      par: 4,
      solution: 'rau<C-r>',
      win: [
        { kind: 'buffer-equals', lines: ['a'] },
        { kind: 'command-used', pattern: '^<C-r>$' },
      ],
    });
    expect(searchStage(redoOnly).global).toEqual({ kind: 'found', cost: 4, route: 'rau<C-r>' });
  });

  it('reports a truncated search as a lower bound, not as "no route"', () => {
    expect(searchStage(wasteful, 1).global).toEqual({ kind: 'truncated', at: 1 });
  });

  it('types a search pattern as one move, trying its substrings, so a shorter pattern is found', () => {
    // The solution types `/xb`; `/x` reaches the same goal one key sooner.
    // Searched key by key, a `{printable}` gate would explode — so a pattern
    // is one move, and the candidates are the solution's own patterns, their
    // substrings, and the buffer's short runs of permitted keys.
    const report = searchStage(
      parseStage({
        id: 'pattern',
        act: 4,
        title: 'Pattern',
        buffer: ['xa xb'],
        entities: [{ id: 'goal', kind: 'goal', at: { line: 0, col: 3 }, glyph: 'X', label: 'the goal' }],
        allowedKeys: ['/', 'xb', '<CR>'],
        par: 4,
        solution: '/xb<CR>',
        win: [{ kind: 'cursor-on', entity: 'goal' }],
      }),
    );
    expect([...report.lines.search].sort()).toEqual(['b', 'x', 'xb']);
    expect(report.lines.ex).toEqual([]);
    expect(report.global).toEqual({ kind: 'found', cost: 3, route: '/x<CR>' });
  });

  it('types an ex line whole, never key by key', () => {
    const report = searchStage(
      parseStage({
        id: 'ex-line',
        act: 5,
        title: 'Ex Line',
        buffer: ['a', 'b'],
        allowedKeys: [':', 'd', '<CR>'],
        par: 3,
        solution: ':d<CR>',
        win: [{ kind: 'buffer-equals', lines: ['b'] }],
      }),
    );
    expect(report.lines).toEqual({ search: [], ex: ['d'] });
    expect(report.global).toEqual({ kind: 'found', cost: 2, route: 'dd' });
  });
});
