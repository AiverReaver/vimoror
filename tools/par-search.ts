/**
 * par-search.ts — does a stage REQUIRE what it teaches?
 *
 * `pnpm par:search content/stages/<id>.json [--max N]`
 *
 * Par is only honest if no cheaper route exists under the stage's own gate
 * (`docs/curriculum.md` convention 11). M6 Wave C's verifiers hand-probed four
 * drafts and missed every shortcut this search then found in seconds:
 * Inventory's 6-key `yj`, a `u` paste-yank-undo route, the `"P` register
 * append, and Precision Objects' `4ldtr` beating `citready<Esc>`.
 *
 * A uniform-cost search (cost = keystrokes) over core's pure `step()`, under
 * the stage's own `KeyPolicy`, deduping on editor state. Two reports:
 *
 * - **Global**: the cheapest winning route, then again with each taught key
 *   locked in turn. A route under par, or one at par that never presses a
 *   taught key, means the stage does not require that key.
 * - **Local, per edit**: for each solution step that changes the buffer, the
 *   cheapest way from the state after the previous edit to the same buffer. An
 *   edit that types text is judged on its LEAD-IN instead — the cheapest way
 *   into insert/replace mode with the buffer, cursor and mode the solution had
 *   when typing began — because searching the typing itself explodes. Local
 *   searches stay small, so they finish where the global one cannot.
 *
 * Approximations, all deliberate (each prints with the report):
 *
 * - In insert/replace mode the search may only type a whole WORD the solution
 *   itself types, or `<Esc>`. A route that types different text is invisible.
 * - Threats never move and `threat-reaches-cursor` never holds. The search
 *   answers "is there a shorter route", not "does it survive the chase";
 *   `validate:stages` replays the chase at all three presets.
 * - The dedupe key is the whole editor state (widened at M6 Wave D for Act
 *   III's dot, macros and marks), with the undo tree reduced to what `u` and
 *   `<C-r>` can reach: each ancestor plus the last-child chain redo follows.
 *   That is exact unless the stage permits `-` or `+`, where `g-`/`g+` can
 *   reach other branches; the CLI warns.
 * - "With k locked" removes `k` from the keys the search presses; a solution
 *   word containing that letter can still be typed.
 * - An ungated stage (no `allowedKeys`) searches a fixed Act I–II alphabet,
 *   not all 95 printables.
 *
 * **A truncated result is a lower bound, never a proof.** "truncated at cost
 * C" means every route cheaper than C was fully explored and none won; routes
 * at C and beyond are unknown. Inventory's global search truncates at 12 with
 * 2M states, and its par of 14 rests on a counting argument instead
 * (`docs/CHECKLIST.md`'s Wave C block). `--max` raises the state cap; memory,
 * not time, is the ceiling (node `--max-old-space-size`).
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  evalCondition,
  expandKeySpecs,
  parseStage,
  solutionPath,
  stageKeyPolicy,
  type Stage,
} from '../packages/game/src/index.ts';
import { render, step, tokenize, VimEngine, type EditorState, type KeyToken, type UndoNode } from '../packages/vim-core/src/index.ts';

export type SearchResult =
  | { readonly kind: 'found'; readonly cost: number; readonly route: string }
  /** Every route cheaper than `at` was explored and none reached the goal. */
  | { readonly kind: 'truncated'; readonly at: number }
  /** Exhaustive up to the cost cap: no route reaches the goal. */
  | { readonly kind: 'none' };

export type EditReport = {
  /** The solution's keys for this edit, including the motions leading to it. */
  readonly keys: string;
  readonly cost: number;
  /** Set when the edit types text: the solution's cost to reach insert/replace mode. */
  readonly leadIn?: number;
  readonly best: SearchResult;
};

export type StageReport = {
  readonly words: readonly string[];
  readonly global: SearchResult;
  readonly locked: readonly { readonly key: KeyToken; readonly result: SearchResult }[];
  readonly edits: readonly EditReport[];
  /** Keys after the last edit, which change no buffer (a motion onto the goal, a final yank). */
  readonly trailing: string;
};

/** Ungated stages only. Fixed rather than all 95 printables, which the search could never finish. */
const UNGATED_ALPHABET = 'hjklwbeWBE0^$xXdcyypPiaIAoOrRsSuGfFtT;,';

/** V8's Map size limit is 2^24 entries; stop well short and report a lower bound instead of crashing. */
const MAP_LIMIT = 15_000_000;

type Node = {
  s: EditorState | undefined;
  readonly cost: number;
  readonly parent: Node | undefined;
  readonly move: readonly KeyToken[];
  readonly cmd: readonly KeyToken[];
  readonly failed: boolean;
  readonly resolved: boolean;
};

const atRest = (s: EditorState): boolean =>
  s.pending.keyBuffer.length === 0 && s.pending.awaiting === undefined && s.insert === undefined && s.visualStart === undefined;

const typing = (s: EditorState): boolean => s.insert !== undefined;

/** The undo tree as `u`/`<C-r>` see it: every ancestor, each with the redo chain below it. Ids are dropped. */
function undoView(u: EditorState['undoState']): unknown[] {
  const out: unknown[] = [];
  for (let id: number | null = u.current; id !== null; ) {
    const node: UndoNode = u.nodes.get(id)!;
    const redo: unknown[] = [];
    for (let c: UndoNode = node; c.children.length > 0; ) {
      c = u.nodes.get(c.children[c.children.length - 1]!)!;
      redo.push([c.lines, c.changeStart]);
    }
    out.push([node.lines, node.changeStart, redo]);
    id = node.parent;
  }
  return out;
}

function keyOf(s: EditorState, cmd: readonly KeyToken[], failed: boolean): string {
  // Everything but the undo tree (reduced above) and fields that never differ
  // between two states of one search. All the rest are plain records, so JSON
  // is a faithful key.
  const { undoState, keyPolicy: _p, options: _o, replaying: _r, macroReplaying: _m, macroDepth: _d, inGlobal: _g, ...rest } = s;
  return createHash('sha1').update(JSON.stringify([rest, undoView(undoState), cmd, failed])).digest('base64');
}

function routeOf(n: Node): string {
  const moves: (readonly KeyToken[])[] = [];
  for (let x: Node | undefined = n; x !== undefined; x = x.parent) moves.push(x.move);
  return render(moves.reverse().flat());
}

/** The runs of text the solution types in insert/replace mode — the only text the search may type. */
function typedWords(stage: Stage): string[] {
  const words = new Set<string>();
  let s = new VimEngine([...stage.buffer], stage.cursor, stage.options).state;
  let run = '';
  for (const key of tokenize(stage.solution)) {
    if (typing(s) && key !== '<Esc>') run += key;
    if (key === '<Esc>' && run !== '') {
      words.add(run);
      run = '';
    }
    s = step(s, key).state;
  }
  return [...words];
}

function spawn(stage: Stage): EditorState {
  return { ...new VimEngine([...stage.buffer], stage.cursor, stage.options).state, keyPolicy: stageKeyPolicy(stage) };
}

function winsOnTick(stage: Stage, n: Node, s: EditorState): boolean {
  const ctx = {
    lines: s.lines,
    cursor: s.cursor,
    entities: stage.entities,
    keystrokes: n.cost,
    reached: new Set<string>(),
    command: { keys: render(n.cmd), keystrokes: n.cmd.length, shape: '' },
    commandFailed: n.failed,
  };
  return stage.win.every((c) => c.kind !== 'threat-reaches-cursor' && evalCondition(c, ctx));
}

/** Uniform-cost search from `start` for the cheapest node `goal` accepts, up to `costCap` keystrokes. */
function search(
  start: EditorState,
  keys: readonly KeyToken[],
  words: readonly (readonly KeyToken[])[],
  goal: (n: Node, s: EditorState) => boolean,
  costCap: number,
  max: number,
): SearchResult {
  const buckets: (Node[] | undefined)[] = [];
  const best = new Map<string, number>();
  const done = new Set<string>();
  const push = (n: Node, s: EditorState): void => {
    const k = keyOf(s, n.cmd, n.failed);
    const known = best.get(k);
    if (known !== undefined && known <= n.cost) return;
    best.set(k, n.cost);
    (buckets[n.cost] ??= []).push(n);
  };
  push({ s: start, cost: 0, parent: undefined, move: [], cmd: [], failed: false, resolved: true }, start);

  let expanded = 0;
  for (let c = 0; c <= costCap && c < buckets.length; c++) {
    const bucket = buckets[c];
    buckets[c] = undefined;
    for (const n of bucket ?? []) {
      const s = n.s!;
      const k = keyOf(s, n.cmd, n.failed);
      if (done.has(k) || best.get(k)! < n.cost) continue;
      done.add(k);
      if (++expanded > max || best.size > MAP_LIMIT) return { kind: 'truncated', at: c };

      const moves = typing(s) ? [['<Esc>'], ...words] : keys.map((key) => [key]);
      for (const move of moves) {
        let next = s;
        let failed = n.failed;
        let cmd = n.cmd;
        let resolved = false;
        // Every key pressed here is permitted: the alphabet is the stage's own
        // policy (minus any key locked for this search), and typed words come
        // from the solution, which the schema already checked against it.
        for (const key of move) {
          const result = step(next, key);
          if (result.events.some((e) => e.type === 'InvalidCommand')) failed = true;
          next = result.state;
          cmd = [...cmd, key];
          if (atRest(next)) resolved = true;
        }
        const child: Node = { s: next, cost: n.cost + move.length, parent: n, move, cmd, failed, resolved };
        if (goal(child, next)) return { kind: 'found', cost: child.cost, route: routeOf(child) };
        if (child.cost > costCap) continue;
        push(resolved ? { ...child, cmd: [], failed: false } : child, next);
      }
      n.s = undefined; // children carry their own state; the route survives through parent/move
    }
  }
  return { kind: 'none' };
}

export function searchStage(stage: Stage, max = 300_000): StageReport {
  const policy = stageKeyPolicy(stage);
  const alphabet = policy?.allowed === undefined ? [...tokenize(UNGATED_ALPHABET)] : [...policy.allowed];
  const words = typedWords(stage);
  const wordTokens = words.map((w) => [...tokenize(w)]);
  const cap = Math.max(stage.par, tokenize(stage.solution).length);
  const win = (n: Node, s: EditorState): boolean => n.resolved && winsOnTick(stage, n, s);

  const global = search(spawn(stage), alphabet, wordTokens, win, cap, max);
  const locked = [...expandKeySpecs(stage.teachesKeys)]
    .filter((key) => key !== '<Esc>')
    .map((key) => ({ key, result: search(spawn(stage), alphabet.filter((k) => k !== key), wordTokens, win, cap, max) }));

  const edits: EditReport[] = [];
  let s = spawn(stage);
  let segStart = s;
  let segKeys: KeyToken[] = [];
  let entry: { lines: string; line: number; col: number; mode: string; cost: number } | undefined;
  for (const st of solutionPath(stage)) {
    const before = JSON.stringify(s.lines);
    for (const key of tokenize(st.keys)) {
      const wasTyping = typing(s);
      s = step(s, key).state;
      segKeys = [...segKeys, key];
      if (!wasTyping && typing(s) && entry === undefined) {
        entry = { lines: JSON.stringify(s.lines), line: s.cursor.line, col: s.cursor.col, mode: s.mode, cost: segKeys.length };
      }
    }
    const after = JSON.stringify(s.lines);
    if (after === before) continue;

    let best: SearchResult;
    if (entry !== undefined) {
      const e = entry;
      const sameEntry = (_n: Node, x: EditorState): boolean =>
        typing(x) && x.mode === e.mode && x.cursor.line === e.line && x.cursor.col === e.col && JSON.stringify(x.lines) === e.lines;
      best = search(segStart, alphabet, wordTokens, sameEntry, e.cost, max);
    } else {
      const sameBuffer = (n: Node, x: EditorState): boolean => n.resolved && JSON.stringify(x.lines) === after;
      best = search(segStart, alphabet, wordTokens, sameBuffer, segKeys.length, max);
    }
    edits.push({ keys: render(segKeys), cost: segKeys.length, ...(entry ? { leadIn: entry.cost } : {}), best });
    segStart = s;
    segKeys = [];
    entry = undefined;
  }

  return { words, global, locked, edits, trailing: render(segKeys) };
}

function describe(r: SearchResult): string {
  if (r.kind === 'found') return `${r.cost} keys: ${JSON.stringify(r.route)}`;
  if (r.kind === 'truncated') return `none found; truncated at cost ${r.at} (a LOWER BOUND, not a proof)`;
  return 'no route within the cap';
}

function main(): void {
  const argv = process.argv.slice(2);
  const file = argv.find((a) => !a.startsWith('--'));
  if (file === undefined) {
    console.error('usage: pnpm par:search content/stages/<id>.json [--max N]');
    process.exit(2);
  }
  const maxAt = argv.indexOf('--max');
  const max = maxAt >= 0 ? Number(argv[maxAt + 1]) : undefined;
  const stage = parseStage(JSON.parse(readFileSync(file, 'utf8')));
  const report = searchStage(stage, max);

  console.log(`${stage.id}: par ${stage.par}, solution ${JSON.stringify(stage.solution)} (${tokenize(stage.solution).length} keys)`);
  console.log(`  typed words the search may use: ${JSON.stringify(report.words)}`);
  console.log('  approximations: typing is whole solution words only; threats never move');
  if ([...expandKeySpecs(stage.allowedKeys ?? ['-'])].some((k) => k === '-' || k === '+')) {
    console.log('  WARNING: the stage permits - or + (g-/g+), so the undo part of the dedupe key is approximate');
  }

  console.log('\nGlobal, cheapest winning route (cap = par):');
  console.log(`  all permitted keys: ${describe(report.global)}`);
  for (const { key, result } of report.locked) console.log(`  with ${JSON.stringify(key)} locked: ${describe(result)}`);

  console.log('\nLocal, per edit (an edit that types text is judged on its lead-in):');
  for (const e of report.edits) {
    const spent = e.leadIn === undefined ? e.cost : e.leadIn;
    const verdict = e.best.kind !== 'found' ? '' : e.best.cost < spent ? 'CHEAPER ' : 'optimal ';
    const label = e.leadIn === undefined ? `${e.cost}` : `${e.cost}; lead-in ${e.leadIn}`;
    console.log(`  ${JSON.stringify(e.keys)} (${label}): ${verdict}${describe(e.best)}`);
  }
  if (report.trailing !== '') console.log(`  trailing ${JSON.stringify(report.trailing)} changes no buffer`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
