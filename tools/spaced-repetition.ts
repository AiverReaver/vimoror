/**
 * Spaced repetition, made measurable — `docs/M6-PLAN.md`'s "Spaced repetition,
 * made measurable" and M6 Wave B's track 3b.
 *
 * **Rule**: every stage from Act II on (`stage.act >= 2`) must ship a
 * `solution` that presses at least one key some EARLIER campaign stage's
 * `teachesKeys` declares, expanded through `expandKeySpecs` (so a macro like
 * `{printable}` counts by its members, same as `gating.ts` reads it). Measured
 * against today's corpus it already passes: `act2-grammar-awakens`'s `di(G`
 * presses `G`, which `act1-four-directions` teaches.
 *
 * This is a "requires" check, not a "permits" check, on purpose.
 * `M6-PLAN.md`'s fact 7 measured that requiring `allowedKeys` to be a SUPERSET
 * of every earlier-taught key would force every ex-command stage's gate open
 * to `{printable}` and every letter-typing stage wide open too — the gate
 * would then lock nothing, for every stage whose route types free text. That
 * is fact 7's ceiling turned into a rule, and this function deliberately does
 * not enforce it. Requiring the SOLUTION to press just one earlier-taught key
 * is the weaker, still-measurable claim: the stage's own shipped route
 * demonstrably reuses something taught before it, without constraining what
 * else the stage may permit.
 *
 * A stage's own `teachesKeys` never count toward ITS OWN requirement (a lesson
 * cannot cite itself as review), and a LATER stage's `teachesKeys` never count
 * either (a skill authored for stage 9 cannot retroactively excuse stage 5) —
 * both follow from pooling `teachesKeys` into the taught set only AFTER a
 * stage has been checked against it, once per stage, in manifest order.
 *
 * **A known weakness, recorded here rather than fixed**: `<Esc>` is in
 * `act1-two-worlds`'s `teachesKeys`, and it is pressed by every route that
 * ends an insert session — so ANY later insert-mode stage "passes" this check
 * on `<Esc>` alone, with no real transfer of a skill measured. Excluding
 * `<Esc>` from the taught pool (or from what counts as "a key") is a pedagogy
 * call for a future plan revision to make, not this wave's.
 *
 * **A second literalism, this one FIXED rather than recorded**: a bare
 * `tokenize(stage.solution)` treats a count-prefix digit (the `9` in `9x`) as
 * an ordinary pressed key, identical in kind to the real command it
 * precedes. `act1-four-directions` teaches the digits 1-9 (its `123456789`
 * spec, for the count itself), so — unfolded — ANY later solution with a
 * numeric repeat count (`2dd`, `3j`, `10j`, `9x`, ...) would trivially
 * satisfy this check off that one Act I stage regardless of what command the
 * count precedes, silencing the check for most realistic Act II+ solutions
 * and missing exactly the case `M6-PLAN.md`'s "validate:stages rejects a
 * fixture that requires no earlier skill" line names. Fixed below by folding
 * count-digit TOKEN runs to one opaque `{count}` token after tokenizing
 * (`foldCounts`) — the same idea as the `{count}` `engine.ts`'s unexported
 * `shapeOf` folds a resolved command's `keys` into, and the same reason
 * `scoring.ts`'s `isExemptUndo` checks a command's *shape*, not its raw keys.
 */

import { expandKeySpecs, type Stage } from '../packages/game/src/index.ts';
import { tokenize } from '../packages/vim-core/src/index.ts';

/**
 * `['9', 'x']` → `['{count}', 'x']`: fold a run of digit TOKENS (first one
 * 1-9, same as a real Vim count — a leading `0` alone is the home-line
 * motion, not a count, so it is left as its own token) into one opaque
 * `'{count}'` string, same idea as `engine.ts`'s unexported `shapeOf`.
 *
 * This folds the already-tokenized array, not the raw string: `tokenize`
 * only treats `<...>` as one notated token, so replacing count-digit runs
 * with the literal text `{count}` in the raw string FIRST and then
 * tokenizing that would explode `{count}` back into single-char tokens
 * `'{'`,`'c'`,`'o'`,`'u'`,`'n'`,`'t'`,`'}'` — and `'o'` (open-line-below) is
 * a real taught key in the shipped corpus (`act1-two-worlds`), so that
 * naive version would let a bare digit rescue an untaught `x` through the
 * word "count" itself. Folding tokens, not characters, avoids that.
 */
function foldCounts(tokens: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; ) {
    if (/^[1-9]$/.test(tokens[i]!)) {
      let j = i + 1;
      while (j < tokens.length && /^[0-9]$/.test(tokens[j]!)) j++;
      out.push('{count}');
      i = j;
    } else {
      out.push(tokens[i]!);
      i++;
    }
  }
  return out;
}

export type SpacedRepProblem = {
  readonly stageId: string;
  readonly detail: string;
};

/**
 * `stages` MUST already be in `content/campaign.json`'s order — "earlier"
 * means earlier in THIS array. This function does not sort, re-derive, or
 * otherwise infer order from `act`/`id`/authoring time; a caller that hands it
 * a different ordering (directory order, say) gets a silently wrong answer,
 * the exact ordering trap `M6-PLAN.md`'s fact 1 names for `curriculum.md`.
 */
export function spacedRepetitionProblems(stages: readonly Stage[]): SpacedRepProblem[] {
  const problems: SpacedRepProblem[] = [];
  const taughtSoFar = new Set<string>();

  for (const stage of stages) {
    if (stage.act >= 2) {
      const solutionKeys = foldCounts(tokenize(stage.solution));
      const requiresEarlier = solutionKeys.some((key) => taughtSoFar.has(key));
      if (!requiresEarlier) {
        const pressed = [...new Set(solutionKeys)].map((k) => JSON.stringify(k)).join(', ');
        problems.push({
          stageId: stage.id,
          detail: `  its solution presses only ${pressed} — none of that is a key any EARLIER campaign stage teaches. Add a key from an earlier stage's teachesKeys to the route, or teach it here for the first time.`,
        });
      }
    }
    // Pooled only AFTER the check above runs: this stage's own teachesKeys
    // must not rescue its own requirement, and must not reach backward to
    // rescue a stage already checked.
    for (const key of expandKeySpecs(stage.teachesKeys)) taughtSoFar.add(key);
  }

  return problems;
}
