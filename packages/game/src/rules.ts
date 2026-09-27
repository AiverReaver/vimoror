/**
 * Win/lose evaluation — pure, run once per tick, after the threats have moved.
 *
 * One condition vocabulary, three consumers: `win` (ALL must hold), `lose`
 * (ANY fires), and a story beat's `on` (evaluated by `session.ts` with the
 * same `evalCondition`). Conditions read LIVE entity positions — threats move,
 * the stage's own array never does — the transient `reached` set, because
 * `threat-reaches-cursor` is an event-shaped condition true only on the tick a
 * threat moves onto the cursor — and, since M6 Wave B, the tick's own resolved
 * command and whether it failed, for `command-used`.
 *
 * **Lose is checked before win.** On the tick where both would fire — the
 * threat lands on you exactly as you land on the exit — the threat gets you.
 * This is a horror game; mercy on ties would be the genre lying about itself.
 * The schema keeps the common case honest anyway: a `keystrokes-over` budget
 * below the shipped solution's length is rejected at parse time, so a stage
 * can never lose-on-tie against its own solution.
 */

import type { Pos, ResolvedCommand } from '@vimorror/core';
import { entityById, occupies } from './entities.ts';
import { compileCommandPattern } from './schema.ts';
import type { Condition, Entity, Stage } from './schema.ts';

export type RuleContext = {
  readonly lines: readonly string[];
  readonly cursor: Pos;
  /** LIVE entity positions, i.e. `session.ts`'s copy after this tick's `stepThreats`. */
  readonly entities: readonly Entity[];
  /** Keystrokes across RESOLVED commands only — rejected keys never counted. */
  readonly keystrokes: number;
  /** Threat ids that moved onto the cursor THIS tick (`ThreatTick.reached`). */
  readonly reached: ReadonlySet<string>;
  /** The command that resolved THIS tick — what `command-used` matches `.pattern` against. */
  readonly command: ResolvedCommand;
  /**
   * Whether `command` failed (core emitted an `InvalidCommand` for it —
   * `session.ts`'s `#tick` sees this before it ever builds a `RuleContext`).
   * A failed command still resolves and ticks, so without this flag
   * `command-used '<C-r>$'` would be satisfiable by a `<C-r>` that redid
   * nothing — defeating the one beat this condition exists for (the undo
   * boss: "reached X, and reached it by redo" has to mean a redo that DID
   * something). See `evalCondition`'s `command-used` case.
   */
  readonly commandFailed: boolean;
};

export type Outcome =
  | { readonly status: 'playing' }
  | { readonly status: 'won' }
  /** `by` names the condition that fired, so M4 can say WHICH death this was. */
  | { readonly status: 'lost'; readonly by: Condition };

export function evalCondition(c: Condition, ctx: RuleContext): boolean {
  switch (c.kind) {
    case 'cursor-on': {
      const target = entityById(ctx.entities, c.entity);
      return target !== undefined && occupies(target, ctx.cursor);
    }
    case 'buffer-equals':
      return c.lines.length === ctx.lines.length && c.lines.every((line, i) => line === ctx.lines[i]);
    case 'keystrokes-over':
      // Strictly over: winning on exactly the budget's last keystroke is a win.
      return ctx.keystrokes > c.max;
    case 'threat-reaches-cursor':
      return ctx.reached.size > 0;
    case 'command-used':
      // Unanchored, tested against KEYS not `shape` — see the schema comment
      // on this union member for why. Compiled through `schema.ts`'s
      // `compileCommandPattern` rather than a second `new RegExp(..., 'u')`
      // here, so parse-time validity and eval-time behaviour share the one
      // flag instead of two call sites that could silently drift apart (see
      // that function's comment). `commandFailed` is checked here rather
      // than folded into a stricter regex so every pattern gets the rule for
      // free, and so an author never has to know it exists.
      //
      // ponytail: a command inside a replay (`@a`, `.`, `:normal`) is
      // invisible — `@a` resolves as keys `@a` whatever its body did, the
      // same ceiling `scoring.ts`'s `isUndoCommand` note names for undo
      // inside a replay. Fix is core surfacing a replay's inner resolved
      // commands (out of M6's bounds); needed only once a stage permitting
      // `q`/`@`/`:normal` wants to gate on what the replay itself did.
      return !ctx.commandFailed && compileCommandPattern(c.pattern).test(ctx.command.keys);
  }
}

/**
 * ALL of `conditions` hold in `ctx`. `win` is the original caller; M6 Wave D's
 * beat trigger (`session.ts`'s `#tick`, over `schema.ts`'s `beatConditions`)
 * reuses it rather than repeating the same `.every(evalCondition)` a second
 * place, so "what does all-of mean" stays answered once.
 */
export function allConditionsHold(conditions: readonly Condition[], ctx: RuleContext): boolean {
  return conditions.every((c) => evalCondition(c, ctx));
}

/**
 * `lose` is taken as its own readonly list rather than off the stage, because
 * it is not always the stage's: `difficulty.ts` hands the session a FILTERED
 * one (an unenforced keystroke budget is simply absent), which is how a
 * difficulty dial changes an outcome without this file learning it exists.
 */
export function evaluate(
  stage: { readonly win: readonly Condition[]; readonly lose: readonly Condition[] },
  ctx: RuleContext,
): Outcome {
  const fired = stage.lose.find((c) => evalCondition(c, ctx));
  if (fired !== undefined) return { status: 'lost', by: fired };
  if (allConditionsHold(stage.win, ctx)) return { status: 'won' };
  return { status: 'playing' };
}
