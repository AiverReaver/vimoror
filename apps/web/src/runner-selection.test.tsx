/**
 * The selection, from the session to the frame and the status line.
 *
 * `visual-selection.test.ts` pins which cells and `frame.test.ts` pins how they
 * are painted; this pins that the runner actually uses them. Before this file
 * the whole feature could be deleted from `runner.tsx` — the `selection:` in
 * `viewOf`, the span, or `frameOf`'s fourth argument — and typecheck, the unit
 * suite and the e2e suite all stayed green, because no shipped stage allows `v`:
 * neither e2e spec can reach a visual mode. Same shape as `runner-status.test.tsx`
 * and for the same reason.
 *
 * What it cannot reach is the two call sites INSIDE the component (the spawn
 * effect and the key handler), which run only in a browser. Both are the single
 * call `frameOf(session, camera)`, so what they can get wrong is whether they
 * call it at all; the throwaway browser spec recorded in
 * `reports/visual-selection.md` is the witness for that half.
 */

import type { Camera } from '@vimorror/render';
import { GameSession, parseStage } from '@vimorror/game';
import { ENTITY_SKIN, TEXT_BG, TEXT_FG } from '@vimorror/stage-view';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { frameOf, StatusLine, viewOf } from './runner.tsx';

/** Ungated, twelve rows tall so a camera can scroll, with a goal on row 7. */
const stage = parseStage({
  id: 'selection-fixture',
  act: 1,
  title: 'Selection',
  buffer: Array.from({ length: 12 }, (_, i) => `line ${i}`),
  cursor: { line: 0, col: 0 },
  entities: [{ id: 'goal', kind: 'goal', glyph: '*', at: { line: 7, col: 1 } }],
  teachesKeys: [],
  par: 18,
  solution: 'v',
  win: [{ kind: 'buffer-equals', lines: ['zzz'] }],
  lose: [{ kind: 'keystrokes-over', max: 500 }],
});

const camera = (topline: number): Camera => ({ topline, height: 8, width: 64 });
const at = (cells: ReturnType<typeof frameOf>, row: number, col: number) => cells.cells[row * cells.width + col]!;
const isInverted = (cell: { fg: string; bg: string }) => cell.fg === TEXT_BG && cell.bg === TEXT_FG;
const invertedCount = (cells: ReturnType<typeof frameOf>) => cells.cells.filter(isInverted).length;
const markup = (session: GameSession) => renderToStaticMarkup(<StatusLine view={viewOf(session)} par={stage.par} />);

describe('frameOf paints the live selection', () => {
  it('shows nothing selected at rest, and the same frame as before this feature', () => {
    expect(invertedCount(frameOf(new GameSession(stage), camera(0)))).toBe(0);
  });

  it('inverts the selected cells, end-of-line cell included, once v$ is typed', () => {
    const session = new GameSession(stage);
    session.feedKeys('lv$');
    const cells = frameOf(session, camera(0));
    // 'line 0' is six characters: columns 1..5 and the break cell at 6.
    expect([0, 1, 5, 6, 7].map((col) => isInverted(at(cells, 0, col)))).toEqual([false, true, true, true, false]);
    expect(invertedCount(cells)).toBe(6);
  });

  it('paints a linewise selection on the right row under a scrolled camera', () => {
    const session = new GameSession(stage);
    session.feedKeys('jjjjjjjV');
    // Cursor on buffer row 7, topline 6: frame row 1.
    const cells = frameOf(session, camera(6));
    expect([0, 1, 2].map((row) => isInverted(at(cells, row, 0)))).toEqual([false, true, false]);
    // The goal sits on this row at column 1 and keeps its glyph under the inversion.
    expect(at(cells, 1, 1)).toMatchObject({ char: '*', fg: ENTITY_SKIN.goal.bg, bg: ENTITY_SKIN.goal.fg });
  });

  it('is gone after <Esc>', () => {
    const session = new GameSession(stage);
    session.feedKeys('lv$');
    session.feedKeys('<Esc>');
    expect(invertedCount(frameOf(session, camera(0)))).toBe(0);
  });

  it('paints a restored mid-visual snapshot, as a spawn does', () => {
    const live = new GameSession(stage);
    live.feedKeys('lvjj');
    const restored = GameSession.restore(stage, live.snapshot());
    expect(restored.engine.mode).toBe('visual');
    const cells = frameOf(restored, camera(0));
    expect(invertedCount(cells)).toBeGreaterThan(0);
    expect(cells).toEqual(frameOf(live, camera(0)));
  });
});

describe('viewOf carries the size label from the session', () => {
  it('is undefined at rest and in normal mode after a selection ends', () => {
    const session = new GameSession(stage);
    expect(viewOf(session).selection).toBeUndefined();
    session.feedKeys('vl');
    const open = viewOf(session);
    expect(open.selection).toBe('2 chars');
    session.feedKeys('<Esc>');
    // Passed `previous`, as the runner does: a label must not outlive its selection.
    expect(viewOf(session, open).selection).toBeUndefined();
  });

  it.each([
    ['vl', '2 chars'],
    ['vjj', '3 lines'],
    ['Vj', '2 lines'],
    ['<C-v>jjl', '3x2'],
  ])('%s reads %s', (keys, label) => {
    const session = new GameSession(stage);
    session.feedKeys(keys);
    expect(viewOf(session).selection).toBe(label);
  });
});

describe('StatusLine shows it', () => {
  it('adds no span at all outside visual mode', () => {
    expect(markup(new GameSession(stage))).toBe('<p class="status"><span class="mode">normal</span> · 0/18 keys</p>');
  });

  // The count reads 0 for the whole selection: the session charges a visual command
  // when it resolves (`vlx` is three keys, paid at the `x`), so the keys typed so far
  // are not on the counter yet. Existing behaviour, asserted here only so the exact
  // markup below is not mistaken for a bug.
  it('puts the size after the key count, in its own span', () => {
    const session = new GameSession(stage);
    session.feedKeys('<C-v>jjl');
    expect(markup(session)).toBe(
      '<p class="status"><span class="mode">visual-block</span> · 0/18 keys<span class="ghost"> · 3x2</span></p>',
    );
  });

  it('sits before a half-typed command, and both show together', () => {
    const session = new GameSession(stage);
    session.feedKeys('vli');
    expect(markup(session)).toBe(
      '<p class="status"><span class="mode">visual</span> · 0/18 keys' +
        '<span class="ghost"> · 2 chars</span><span class="ghost"> · typed: i</span></p>',
    );
  });

  it('drops it with the selection', () => {
    const session = new GameSession(stage);
    session.feedKeys('vlx');
    expect(markup(session)).not.toContain('ghost');
  });
});
