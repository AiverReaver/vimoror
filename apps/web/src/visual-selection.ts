/**
 * The live visual selection, from the engine's state to the cells it covers and
 * the size Vim's showcmd would print.
 *
 * Pure and React-free, like `confirm-prompt.ts`: `frame.ts` paints what
 * `visualSelection` returns, the status line prints what `selectionLabel`
 * returns, and neither knows how a selection is shaped. The shape is the
 * engine's own — `state.ts`'s `selectionRange` is the operator's view of the
 * same three rules (unexported, so restated here), and
 * `visual-selection.test.ts` holds the two together by yanking each selection
 * and comparing the register with the painted cells.
 *
 * **Buffers in this game contain no tabs and no wide characters, so a character
 * column IS a display column.** Real Vim measures a block in display columns and
 * would split on a tab; this module does not, and a stage that put a tab in its
 * buffer would draw a block one cell off. `schema.ts` does not forbid one — it
 * is a content convention, not a guard.
 *
 * What is painted, checked against Vim 9.1 in a pty (`screenattr()` per cell
 * after `:redraw`, from a `<Cmd>` mapping so visual mode stays on):
 *
 * - **Charwise** runs from the earlier end to the later, inclusive, and every
 *   row but the last also takes its LINE BREAK — one cell past the text, the
 *   end-of-line position (`col === line.length`). An empty row in the middle
 *   shows that one cell. This is fact 4 of `docs/HANDOFF.md` made visible: `v$`
 *   parks the cursor on that cell, and the selection ending there takes the
 *   break, which is why `v$d` joins the next line up.
 * - **Linewise** is every row from end to end, break cell included.
 * - **Blockwise** is the rectangle of columns between the anchor and the
 *   cursor, on every row between them, each row CLIPPED TO ITS OWN TEXT. A row
 *   shorter than the block's left edge shows nothing at all — Vim highlights
 *   nothing on it, not a padded cell and not the break (an empty row mid-block
 *   included), because there is no character there to select. A `$`-block
 *   (`desiredCol === MAX_COL`, the same test `selectionRange` makes) runs every
 *   row to its own last character, and takes no break cell either: a block
 *   region never contains a line break, so the cursor parked on a row's end of
 *   line sits on an unpainted cell.
 *
 *   **One exception, the ANCHOR row.** When the block's left edge is that row's
 *   end-of-line cell — always so for an empty anchor row (`<C-v>j` from a blank
 *   line) — Vim lights that one cell, though it holds no character and the
 *   operator takes nothing from it. Without this, 62 of 1,740 random selections
 *   differed from Vim, all of them this cell on an anchor row; a MIDDLE row in
 *   the same position stays dark. The cursor row's equivalent cell is the
 *   cursor's own (a left edge on a row's break cell means the cursor is on it),
 *   which Vim leaves to the terminal cursor and the runner to its outline, so it
 *   is not decided here.
 *
 * The cursor's cell is not special-cased: where it falls inside the region it is
 * painted like any other (the render package draws its hollow outline over the
 * inversion with a `difference` blend), and where it falls outside — the block
 * rows above — it is simply an outline on an unpainted cell.
 */

import { comparePos, isVisual, MAX_COL, type EditorState } from '@vimorror/core';

/**
 * Cells `from..to` of buffer row `line`, both ends inclusive. `to` may equal the
 * row's length — the end-of-line cell. At most one span per row, which the
 * painter relies on: it inverts, so a cell covered twice would be un-inverted.
 */
export type SelectionSpan = { readonly line: number; readonly from: number; readonly to: number };

type SelectionState = Pick<EditorState, 'mode' | 'lines' | 'cursor' | 'visualStart' | 'desiredCol'>;

/** One span per selected row, in buffer space; empty outside visual mode. */
export function visualSelection(state: SelectionState): readonly SelectionSpan[] {
  const { mode, lines, cursor } = state;
  if (!isVisual(mode)) return [];

  const anchor = state.visualStart ?? cursor;
  const backwards = comparePos(cursor, anchor) < 0;
  const first = backwards ? cursor : anchor;
  const last = backwards ? anchor : cursor;
  const left = Math.min(anchor.col, cursor.col);
  const right = state.desiredCol === MAX_COL ? Number.POSITIVE_INFINITY : Math.max(anchor.col, cursor.col);

  const spans: SelectionSpan[] = [];
  for (let line = first.line; line <= last.line; line += 1) {
    const length = (lines[line] ?? '').length;
    let from = 0;
    let to = length;
    if (mode === 'visual') {
      if (line === first.line) from = first.col;
      // Never past the break cell: the engine clamps a visual cursor to `length` at most.
      if (line === last.line) to = last.col;
    } else if (mode === 'visual-block') {
      from = left;
      to = Math.min(right, length - 1);
      // `from === length` already means `to < from`: the left edge is this row's break cell.
      if (from === length && line === anchor.line) to = from;
    }
    if (from <= to) spans.push({ line, from, to });
  }
  return spans;
}

const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'}`;

/**
 * The selection's size, the way Vim's showcmd prints it in visual mode:
 * characters for a charwise selection on one line, lines for a charwise
 * selection across lines and for a linewise one, `<rows>x<cols>` for a block.
 *
 * Worded (`3 chars`, `4 lines`) where Vim prints a bare number, because the
 * status line has room and a bare `4` beside `visual` does not say what it
 * counts. Read off the two corners rather than off the painted cells, as Vim
 * does — so `v$` counts the end-of-line cell (`llv$` on `hello world` is 10, as
 * Vim prints), and a `$`-block's width is its corner-to-corner span, not its
 * widest row (`l<C-v>$jjj` over rows of 11 and 15 characters reads `4x15`,
 * measured). That is Vim's own number, kept rather than corrected: the engine
 * is checked against Vim everywhere else, and a label that disagreed with the
 * oracle would be the one thing in the status line that did.
 *
 * `undefined` outside visual mode, which is how the status line drops it.
 */
export function selectionLabel(state: SelectionState): string | undefined {
  const { mode, cursor } = state;
  if (!isVisual(mode)) return undefined;
  const anchor = state.visualStart ?? cursor;
  const rows = Math.abs(cursor.line - anchor.line) + 1;
  const cols = Math.abs(cursor.col - anchor.col) + 1;
  if (mode === 'visual-block') return `${rows}x${cols}`;
  if (mode === 'visual-line' || rows > 1) return plural(rows, 'line');
  return plural(cols, 'char');
}
