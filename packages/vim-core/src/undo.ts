/**
 * Snapshot undo tree.
 *
 * A tree rather than a stack because Act III makes it a story mechanic: `g-`
 * and `g+` walk real branches, and Vim genuinely destroys the redo branch the
 * moment you edit after undoing — "dwelling forecloses return" is not a
 * metaphor we invented, it is the data structure.
 *
 * Snapshots are whole-buffer. That is fine at our scale (a stage is a few
 * kilobytes) and it makes `u` exactly restore a prior state, which is what the
 * property test asserts.
 */

import type { Lines } from './buffer.ts';
import { adjustMarks, lineShift, type Marks } from './marks.ts';
import type { Pos } from './types.ts';

export type UndoNode = {
  readonly id: number;
  readonly parent: number | null;
  readonly lines: Lines;
  /** The cursor after the change that created this state. */
  readonly cursor: Pos;
  /**
   * Where the change that created this state BEGAN — Vim's `uh_cursor`. Both
   * `u` and `<C-r>` put the cursor here: undoing a change returns you to where
   * it started, and redoing it does too.
   */
  readonly changeStart: Pos;
  /**
   * The named marks to put back when this node is crossed — Vim's `uh_namedm`.
   * Holds the marks as they stood BEFORE the change on creation, and is swapped
   * with the live marks on every `u`/`<C-r>`, so each direction restores what
   * the other left. Absent on a node nothing recorded marks for (the root, an
   * injected entry, a pre-marks save), which restores nothing.
   */
  readonly marks?: Marks;
  /** Children in creation order. */
  readonly children: readonly number[];
  /**
   * The child `<C-r>` re-applies — the branch last walked through, which is not
   * always the newest (Vim's `curhead`). Absent means the newest child.
   */
  readonly redoTo?: number;
};

export type UndoState = {
  readonly nodes: ReadonlyMap<number, UndoNode>;
  readonly current: number;
  readonly nextId: number;
};

export function initUndo(lines: Lines, cursor: Pos): UndoState {
  const root: UndoNode = { id: 0, parent: null, lines, cursor, changeStart: cursor, children: [] };
  return { nodes: new Map([[0, root]]), current: 0, nextId: 1 };
}

/** Record a new state as a child of the current one. */
export function pushUndo(state: UndoState, lines: Lines, cursor: Pos, changeStart: Pos, marks?: Marks): UndoState {
  const nodes = new Map(state.nodes);
  const parent = nodes.get(state.current);
  if (parent === undefined) return state;

  const id = state.nextId;
  nodes.set(id, { id, parent: state.current, lines, cursor, changeStart, children: [], ...(marks === undefined ? {} : { marks }) });
  nodes.set(state.current, { ...parent, children: [...parent.children, id] });
  return { nodes, current: id, nextId: id + 1 };
}

export type UndoStep = {
  readonly undo: UndoState;
  readonly lines: Lines;
  readonly cursor: Pos;
  /** The live marks after the hop: the node's recorded marks laid over `current`. */
  readonly marks: Marks;
};

/**
 * Cross the change held by node `id`, going from buffer `from` to buffer `to`.
 *
 * Vim does two things here, in this order, and both are needed: `u_undoredo`
 * runs `mark_adjust` over the lines it swaps — so a mark on a line the hop
 * removes is destroyed and the marks below it shift — and then lays the saved
 * `uh_namedm` over the result. The node keeps the live marks for the way back.
 * A mark the node never recorded is left as the adjustment made it.
 */
function swapMarks(nodes: Map<number, UndoNode>, id: number, current: Marks, from: Lines, to: Lines): Marks {
  const node = nodes.get(id)!;
  nodes.set(id, { ...node, marks: current });
  const shift = lineShift(from, to);
  const adjusted = shift === null ? current : adjustMarks(current, shift);
  return node.marks === undefined ? adjusted : { ...adjusted, ...node.marks };
}

export function undo(state: UndoState, marks: Marks): UndoStep | null {
  const node = state.nodes.get(state.current);
  if (node === undefined || node.parent === null) return null;
  const parent = state.nodes.get(node.parent);
  if (parent === undefined) return null;
  const nodes = new Map(state.nodes);
  const restored = swapMarks(nodes, node.id, marks, node.lines, parent.lines);
  nodes.set(parent.id, { ...parent, redoTo: node.id });
  // The cursor returns to where the undone change began (Vim's uh_cursor).
  return { undo: { ...state, nodes, current: parent.id }, lines: parent.lines, cursor: node.changeStart, marks: restored };
}

export function redo(state: UndoState, marks: Marks): UndoStep | null {
  const node = state.nodes.get(state.current);
  if (node === undefined || node.children.length === 0) return null;
  const childId = node.redoTo ?? node.children[node.children.length - 1]!;
  const child = state.nodes.get(childId);
  if (child === undefined) return null;
  const nodes = new Map(state.nodes);
  const restored = swapMarks(nodes, child.id, marks, node.lines, child.lines);
  nodes.set(node.id, { ...node, redoTo: child.id });
  // Redo also lands where the re-applied change began, not where it ended.
  return { undo: { ...state, nodes, current: child.id }, lines: child.lines, cursor: child.changeStart, marks: restored };
}

/**
 * `g-`/`g+` (and `{count}g-`/`{count}g+`): jump straight to the node whose id
 * is `state.current ± count` — ids are already assigned as a global creation
 * sequence by `pushUndo`, exactly matching Vim's undo sequence numbers, so no
 * separate counter is needed.
 *
 * This is NOT a parent/child hop: crossing into a sibling branch is normal
 * (undo to a common point, then edit again elsewhere). Measured against real
 * Vim 9.1: the cursor follows whichever of `undo()`/`redo()`'s rules the
 * FINAL hop of the real tree-walk would use, even though we jump there
 * directly rather than stepping through it. If the target is an ancestor of
 * the current node, the walk's last hop is an undo, so the cursor is the
 * departing child's `changeStart` (same rule `undo()` uses). Otherwise the
 * walk's last hop redoes INTO the target from its own parent, so the cursor
 * is the target's own `changeStart` (same rule `redo()` uses) — this is what
 * makes a sibling-branch jump land at that branch's own start rather than
 * wherever the cursor happened to be on the branch you left.
 */
export function undoToSeq(state: UndoState, targetId: number, marks: Marks): UndoStep | null {
  const target = state.nodes.get(targetId);
  if (target === undefined) return null;

  // Marks cross every node on the real tree-walk: undo up to the common
  // ancestor, then redo down to the target.
  const up: number[] = [];
  const downFromTarget: number[] = [];
  const above = new Set<number>();
  for (let n = state.nodes.get(targetId); n !== undefined; n = n.parent === null ? undefined : state.nodes.get(n.parent)) {
    above.add(n.id);
  }
  let common: UndoNode | undefined = state.nodes.get(state.current);
  while (common !== undefined && !above.has(common.id)) {
    up.push(common.id);
    common = common.parent === null ? undefined : state.nodes.get(common.parent);
  }
  for (let n: UndoNode | undefined = target; n !== undefined && n.id !== common?.id; n = n.parent === null ? undefined : state.nodes.get(n.parent)) {
    downFromTarget.push(n.id);
  }
  const nodes = new Map(state.nodes);
  let live = marks;
  for (const id of up) {
    const n = state.nodes.get(id)!;
    const parent = state.nodes.get(n.parent!)!;
    live = swapMarks(nodes, id, live, n.lines, parent.lines);
    nodes.set(parent.id, { ...nodes.get(parent.id)!, redoTo: id });
  }
  for (const id of downFromTarget.reverse()) {
    const n = state.nodes.get(id)!;
    const parent = state.nodes.get(n.parent!)!;
    live = swapMarks(nodes, id, live, parent.lines, n.lines);
    nodes.set(parent.id, { ...nodes.get(parent.id)!, redoTo: id });
  }

  let onPathFromCurrent = state.nodes.get(state.current);
  while (onPathFromCurrent !== undefined && onPathFromCurrent.parent !== target.id) {
    onPathFromCurrent = onPathFromCurrent.parent === null ? undefined : state.nodes.get(onPathFromCurrent.parent);
  }
  const cursor = onPathFromCurrent !== undefined ? onPathFromCurrent.changeStart : target.changeStart;

  return { undo: { ...state, nodes, current: target.id }, lines: target.lines, cursor, marks: live };
}
