/**
 * spaced-repetition.ts — the "requires an earlier-taught key" check.
 *
 * Fixtures are inline `parseStage(...)` literals, in explicit
 * `content/campaign.json` ORDER (an array literal, earliest first) — this
 * function trusts its caller for order and does not infer it, so a test using
 * the wrong order would prove nothing.
 */

import { describe, expect, it } from 'vitest';
import { parseStage, type Stage } from '../packages/game/src/index.ts';
import { spacedRepetitionProblems } from './spaced-repetition.ts';

/** Act I stage teaching `h`/`l`, win unreachable at spawn (goal off to the right). */
const act1 = (id: string, teaches: readonly string[]): Stage =>
  parseStage({
    id,
    act: 1,
    title: id,
    buffer: ['abcdef'],
    entities: [{ id: 'goal', kind: 'goal', at: { line: 0, col: 5 }, glyph: 'X' }],
    par: 5,
    solution: 'lll',
    teachesKeys: teaches,
    win: [{ kind: 'cursor-on', entity: 'goal' }],
  });

/** Act II stage whose SOLUTION is the thing under test; `route`'s keys are what it presses. */
const act2 = (id: string, route: string, teaches: readonly string[] = []): Stage =>
  parseStage({
    id,
    act: 2,
    title: id,
    buffer: ['abcdef'],
    entities: [{ id: 'goal', kind: 'goal', at: { line: 0, col: 5 }, glyph: 'X' }],
    par: 5,
    solution: route,
    teachesKeys: teaches,
    win: [{ kind: 'cursor-on', entity: 'goal' }],
  });

describe('spacedRepetitionProblems', () => {
  it('rejects an Act II stage whose solution presses only untaught keys', () => {
    const stages = [act1('a1', ['h']), act2('a2', 'jjj')]; // `j` taught nowhere
    const problems = spacedRepetitionProblems(stages);
    expect(problems).toHaveLength(1);
    expect(problems[0]!.stageId).toBe('a2');
  });

  it('passes an Act II stage whose solution presses a single earlier-taught key, amid others', () => {
    const stages = [act1('a1', ['l']), act2('a2', 'jjl')]; // `l` taught by a1; `j` is not, and does not need to be
    expect(spacedRepetitionProblems(stages)).toEqual([]);
  });

  it("does not let a stage's own teachesKeys rescue its own requirement", () => {
    // a2 teaches `l` itself and also presses it — that must not count as
    // "earlier", since nothing came before a2 in this campaign.
    const stages = [act2('a2', 'lll', ['l'])];
    const problems = spacedRepetitionProblems(stages);
    expect(problems).toHaveLength(1);
    expect(problems[0]!.stageId).toBe('a2');
  });

  it("does not let a LATER stage's teachesKeys rescue an earlier one", () => {
    // a2 presses `l`, which only a3 (later) teaches — a2 must still fail, and
    // a3 (which presses `l`, taught by nobody before it either) must ALSO fail.
    const stages = [act2('a2', 'lll'), act2('a3', 'lll', ['l'])];
    const problems = spacedRepetitionProblems(stages);
    expect(problems.map((p) => p.stageId).sort()).toEqual(['a2', 'a3']);
  });

  it('exempts Act I stages entirely, however thin their teachesKeys are', () => {
    const stages = [act1('a1', [])]; // teaches nothing, presses `l` (untaught by anyone) — still exempt
    expect(spacedRepetitionProblems(stages)).toEqual([]);
  });

  it("names the stage in the problem's detail", () => {
    const stages = [act2('lonely-stage', 'zzz')];
    const problems = spacedRepetitionProblems(stages);
    expect(problems[0]!.stageId).toBe('lonely-stage');
    expect(problems[0]!.detail).toContain('earlier');
  });

  it('does not let a count PREFIX stand in for the taught key it precedes (a `9` before `x` is a count, not the key `9`)', () => {
    // Mirrors the real corpus: act1-four-directions's teachesKeys include
    // `123456789` (teaching the digits FOR the count itself). a2's solution
    // `9x` presses `x` — taught nowhere — behind a count prefix; unfolded,
    // the raw digit `9` would match act1's taught `9` and wrongly pass. This
    // is the exact fixture M6-PLAN.md's "validate:stages rejects a fixture
    // that requires no earlier skill" line names.
    const stages = [act1('a1', ['hjkl0^$', '123456789']), act2('a2', '9x')];
    const problems = spacedRepetitionProblems(stages);
    expect(problems).toHaveLength(1);
    expect(problems[0]!.stageId).toBe('a2');
  });

  it('a count prefix does not block a genuinely earlier-taught key underneath it', () => {
    const stages = [act1('a1', ['x']), act2('a2', '9x')]; // `x` really is taught by a1 here
    expect(spacedRepetitionProblems(stages)).toEqual([]);
  });

  it('matches the measured corpus fact: a chain of earlier-taught keys clears every later stage', () => {
    // act1-four-directions teaches `G`; act2-grammar-awakens's real solution
    // is `di(G` — this is the exact case `M6-PLAN.md` cites as already
    // passing, reproduced as a fixture rather than read off the shipped file.
    const stages = [act1('act1-four-directions', ['G']), act2('act2-grammar-awakens', 'di(G', ['i('])];
    expect(spacedRepetitionProblems(stages)).toEqual([]);
  });
});
