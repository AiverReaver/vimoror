/**
 * The selection, through a real `VimEngine`: the only inputs are what the
 * engine parks in `state` after real keys, so nothing here is a hand-built
 * `visualStart` that could drift from what `v`, `V` and `<C-v>` actually leave.
 *
 * The expected masks were taken from Vim 9.1 in a pty (`screenattr()` per cell
 * after `:redraw`, from a `<Cmd>` mapping so visual mode stayed on) over this
 * same buffer. One adjustment, because Vim leaves the cell under the cursor to
 * the terminal and does not give it a highlight attribute: the cursor's own cell
 * is counted as selected here, which is what the player sees in Vim too.
 *
 * A mask is one string per buffer row, one character per cell INCLUDING the
 * end-of-line cell, `#` selected and `.` not — so a row `ab` is three characters
 * wide, and `###` means the line break is part of the selection.
 */

import { readRegister, VimEngine } from '@vimorror/core';
import { describe, expect, it } from 'vitest';

import { selectionLabel, visualSelection, type SelectionSpan } from './visual-selection.ts';

const BUFFER = ['hello world', 'ab', '', 'the quick brown', 'x', 'tail end'];

const engineAfter = (keys: string): VimEngine => {
  const engine = new VimEngine(BUFFER);
  engine.feedKeys(keys);
  return engine;
};

const maskOf = (lines: readonly string[], spans: readonly SelectionSpan[]): string[] =>
  lines.map((line, i) => {
    const span = spans.find((s) => s.line === i);
    return Array.from({ length: line.length + 1 }, (_, col) =>
      span !== undefined && col >= span.from && col <= span.to ? '#' : '.',
    ).join('');
  });

const masksAfter = (keys: string): string[] => {
  const { state } = engineAfter(keys);
  return maskOf(state.lines, visualSelection(state));
};

/** Every cell unselected, except the rows named. */
const rows = (selected: Record<number, string>): string[] =>
  BUFFER.map((line, i) => selected[i] ?? '.'.repeat(line.length + 1));

const CHARWISE: [string, string, string[]][] = [
  ['one line, inclusive of the cursor', 'llv3l', rows({ 0: '..####......' })],
  ['a single cell', 'v', rows({ 0: '#...........' })],
  ['from the last character', '$v', rows({ 0: '..........#.' })],
  // `$` parks the cursor on the end-of-line cell and the selection takes it.
  ['ending on the line break after $', 'llv$', rows({ 0: '..##########' })],
  [
    'across lines: every row but the last takes its break, an empty row shows one cell',
    'llvjjj',
    rows({ 0: '..##########', 1: '###', 2: '#', 3: '###.............' }),
  ],
  ['upward from the anchor', '3Gv0kk', rows({ 0: '############', 1: '###', 2: '#' })],
  ['on an empty line (v there selects its newline)', '3Gv', rows({ 2: '#' })],
  ['a $ on a later line', 'llvj$', rows({ 0: '..##########', 1: '###' })],
  [
    'ending on the end of a one-character line',
    'llvjjjj',
    rows({ 0: '..##########', 1: '###', 2: '#', 3: '################', 4: '##' }),
  ],
];

const LINEWISE: [string, string, string[]][] = [
  ['one line, with its break cell', 'jV', rows({ 1: '###' })],
  ['down from the anchor', 'jVjj', rows({ 1: '###', 2: '#', 3: '################' })],
  ['up from the anchor', '5GVk', rows({ 3: '################', 4: '##' })],
  ['on an empty line', '3GV', rows({ 2: '#' })],
  ['everything', 'VG', BUFFER.map((line) => '#'.repeat(line.length + 1))],
];

const BLOCKWISE: [string, string, string[]][] = [
  ['a single cell', '<C-v>', rows({ 0: '#...........' })],
  [
    'down-right, clipped to a short row and showing nothing on an empty one',
    'l<C-v>lljjj',
    rows({ 0: '.###........', 1: '.#.', 3: '.###............' }),
  ],
  [
    'left edge past a short row: only the rows long enough show anything',
    '4l<C-v>jjj',
    rows({ 0: '....#.......', 3: '....#...........' }),
  ],
  [
    'up-left: the columns are the min and max, whichever corner the cursor is in',
    '4Gllll<C-v>kkkhh',
    rows({ 0: '..###.......', 3: '..###...........' }),
  ],
  ['column 0 skips the empty row between', '<C-v>jjj', rows({ 0: '#...........', 1: '#..', 3: '#...............' })],
  [
    'a $-block runs every row to its own end, with no break cell',
    '2l<C-v>$jjj',
    rows({ 0: '..#########.', 3: '..#############.' }),
  ],
  ['a $-block starting at column 0', '<C-v>$jj', rows({ 0: '###########.', 1: '##.' })],
  // The remembered column is MAXCOL from the `$` in normal mode, and `<C-v>` keeps it —
  // the engine's operator makes the same test, and the yank check below holds them together.
  ['a $ typed before <C-v> makes a $-block too', '$<C-v>jj', rows({ 0: '###########.', 1: '##.' })],
  // The ANCHOR row's end-of-line cell, when it is the block's left edge, is lit in Vim although
  // nothing is there to take. The same cell on a MIDDLE row stays dark: see 'column 0 skips the
  // empty row between' above, and the cursor row's own is the cursor's cell, left to its outline.
  ['an empty anchor row lights its one end-of-line cell, anchor on top', '3G<C-v>j', rows({ 2: '#', 3: '#...............' })],
  ['an empty anchor row lights its one end-of-line cell, anchor at the bottom', '3G<C-v>k', rows({ 1: '#..', 2: '#' })],
  ['an empty anchor row in a $-block', '3G<C-v>$j', rows({ 2: '#', 3: '###############.' })],
  // `v$o` parks the anchor on the break cell of 'ab'; the cursor then sits to its right, so
  // that cell is the left edge of a row that is not empty.
  ['a non-empty anchor row whose break cell is the left edge', '2Gv$o<C-v>gg3l', rows({ 0: '..##........', 1: '..#' })],
];

describe('charwise (v)', () => {
  it.each(CHARWISE)('%s', (_name, keys, expected) => {
    expect(engineAfter(keys).mode).toBe('visual');
    expect(masksAfter(keys)).toEqual(expected);
  });
});

describe('linewise (V)', () => {
  it.each(LINEWISE)('%s', (_name, keys, expected) => {
    expect(engineAfter(keys).mode).toBe('visual-line');
    expect(masksAfter(keys)).toEqual(expected);
  });
});

describe('blockwise (<C-v>)', () => {
  it.each(BLOCKWISE)('%s', (_name, keys, expected) => {
    expect(engineAfter(keys).mode).toBe('visual-block');
    expect(masksAfter(keys)).toEqual(expected);
  });
});

describe('the shape follows the mode, with the anchor kept', () => {
  it('re-reads the same corners as V, then as a block, when the mode changes', () => {
    const engine = engineAfter('llvj');
    const charwise = maskOf(engine.state.lines, visualSelection(engine.state));
    engine.feedKeys('V');
    expect(maskOf(engine.state.lines, visualSelection(engine.state))).toEqual(rows({ 0: '############', 1: '###' }));
    engine.feedKeys('<C-v>');
    expect(engine.state.visualStart).toEqual({ line: 0, col: 2 });
    // Anchor column 2, cursor on the end of 'ab' (column 2): one column, and 'ab' has no column 2 character.
    expect(maskOf(engine.state.lines, visualSelection(engine.state))).toEqual(rows({ 0: '..#.........' }));
    engine.feedKeys('v');
    expect(maskOf(engine.state.lines, visualSelection(engine.state))).toEqual(charwise);
  });

  it.each(['llvjj', 'jVjj', 'l<C-v>lljjj'])('is the same region after o swaps the ends (%s)', (keys) => {
    const engine = engineAfter(keys);
    const before = maskOf(engine.state.lines, visualSelection(engine.state));
    engine.feedKeys('o');
    expect(engine.state.cursor).not.toEqual(engine.state.visualStart);
    expect(maskOf(engine.state.lines, visualSelection(engine.state))).toEqual(before);
  });

  it('still shows the selection while a text object waits for its letter', () => {
    const engine = engineAfter('llvi');
    expect(engine.mode).toBe('visual');
    expect(maskOf(engine.state.lines, visualSelection(engine.state))).toEqual(rows({ 0: '..#.........' }));
  });

  it('shows the selection gv brings back', () => {
    const engine = engineAfter('llvjj<Esc>');
    expect(visualSelection(engine.state)).toEqual([]);
    engine.feedKeys('gv');
    expect(engine.mode).toBe('visual');
    expect(maskOf(engine.state.lines, visualSelection(engine.state))).toEqual(
      rows({ 0: '..##########', 1: '###', 2: '#' }),
    );
  });
});

describe('nothing is selected outside visual mode', () => {
  it.each([
    ['at rest', ''],
    ['after <Esc>', 'llvjj<Esc>'],
    ['after x', 'vlx'],
    ['after d', 'Vjd'],
    ['after y', '<C-v>jly'],
    ['after c, in insert mode', 'vlc'],
    ['after v toggled off', 'llvjv'],
    ['after V toggled off', 'jVjV'],
    ['after <C-v> toggled off', 'l<C-v>j<C-v>'],
    ['in the command line', 'vj:'],
    ['in insert mode', 'i'],
    ['in operator-pending', 'd'],
  ])('%s', (_name, keys) => {
    const { state } = engineAfter(keys);
    expect(visualSelection(state)).toEqual([]);
    expect(selectionLabel(state)).toBeUndefined();
  });
});

describe('the spans are well formed', () => {
  // One test over every case rather than one per case: the masks above cannot see a
  // span running past the break cell (they stop there), and this is what can.
  it('has one span per row, in order, inside the row and its break cell — for every selection above', () => {
    for (const [name, keys] of [...CHARWISE, ...LINEWISE, ...BLOCKWISE]) {
      const { state } = engineAfter(keys);
      const spans = visualSelection(state);
      const lines = spans.map((s) => s.line);
      expect(new Set(lines).size, name).toBe(lines.length);
      expect([...lines].sort((x, y) => x - y), name).toEqual(lines);
      for (const { line, from, to } of spans) {
        expect(from, name).toBeGreaterThanOrEqual(0);
        expect(from, name).toBeLessThanOrEqual(to);
        expect(to, name).toBeLessThanOrEqual(state.lines[line]!.length);
      }
    }
  });
});

/**
 * What the painted cells say the operator will take, rebuilt from the spans
 * alone — and compared with what `y` really puts in the register. This is the
 * check that the painter and `state.ts`'s `selectionRange` are one rule: it
 * does not know either rule, only that the highlight and the yank must agree.
 */
function textUnder(lines: readonly string[], spans: readonly SelectionSpan[], mode: string): string {
  const slice = ({ line, from, to }: SelectionSpan): string => lines[line]!.slice(from, to + 1);
  if (mode === 'visual-line') return spans.map((s) => `${slice(s)}\n`).join('');
  // The break is part of the selection wherever the span reaches the end-of-line
  // cell — except on the last line of the buffer, which has no break to take.
  return spans.map((s) => slice(s) + (s.to === lines[s.line]!.length && s.line < lines.length - 1 ? '\n' : '')).join('');
}

describe('the highlight is exactly what an operator would take', () => {
  it.each([...CHARWISE, ...LINEWISE])('%s', (_name, keys) => {
    const engine = engineAfter(keys);
    const { state } = engine;
    const painted = textUnder(state.lines, visualSelection(state), state.mode);
    engine.feedKeys('y');
    expect(readRegister(engine.state.registers, '"')?.text).toBe(painted);
  });

  // A block register has one row per buffer row between the corners. A row the
  // block reaches is its painted text; a row it does not reach is no text at all —
  // the register pads one that is wholly short with spaces (so a put stays
  // rectangular, as Vim does), which is why those are compared as blank rather
  // than as an exact string. A lit end-of-line cell on the anchor row is the same:
  // painted, but no character under it, so the register is blank there too.
  it.each(BLOCKWISE)('%s', (_name, keys) => {
    const engine = engineAfter(keys);
    const { state } = engine;
    const spans = visualSelection(state);
    const top = Math.min(state.visualStart!.line, state.cursor.line);
    const bottom = Math.max(state.visualStart!.line, state.cursor.line);
    engine.feedKeys('y');
    const yanked = readRegister(engine.state.registers, '"')!.text.split('\n');
    expect(yanked).toHaveLength(bottom - top + 1);
    yanked.forEach((row, i) => {
      const span = spans.find((s) => s.line === top + i);
      const text = span === undefined ? '' : state.lines[span.line]!.slice(span.from, span.to + 1);
      if (text === '') expect(row.trim()).toBe('');
      else expect(row).toBe(text);
    });
  });
});

describe('the size label is Vim’s showcmd, worded', () => {
  // Every value here was read off Vim 9.1's bottom line (`screenstring()` over the
  // showcmd columns) for the same keys on this same buffer.
  it.each([
    ['characters on one line, counting the cursor', 'llv3l', '4 chars'],
    ['one character, singular', 'v', '1 char'],
    ['an end-of-line cell counts as a character', 'llv$', '10 chars'],
    ['an empty line is one character', '3Gv', '1 char'],
    ['lines once a charwise selection spans two', 'llvj', '2 lines'],
    ['lines across several', 'llvjjj', '4 lines'],
    ['lines upward too', '3Gv0kk', '3 lines'],
    ['a linewise selection of one line, singular', 'jV', '1 line'],
    ['a linewise selection of several lines', 'jVjj', '3 lines'],
    ['rows x columns for a block', 'l<C-v>lljjj', '4x3'],
    ['a block selected up-left reads the same way round', '4Gllll<C-v>kkkhh', '4x3'],
    ['a single-cell block', '<C-v>', '1x1'],
    // Vim's number for a $-block is its corner span (the cursor is on the end of the
    // last row), not the widest row. Kept: the oracle's own figure.
    ['a $-block is the corner-to-corner span, as Vim prints it', 'l<C-v>$jjj', '4x15'],
    ['a $-block on one row counts the end-of-line cell', 'l<C-v>$', '1x11'],
  ])('%s', (_name, keys, label) => {
    expect(selectionLabel(engineAfter(keys).state)).toBe(label);
  });
});
