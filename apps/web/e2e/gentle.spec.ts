/**
 * Spec 4 — Gentle Mode suppresses a startling beat, and suppresses nothing else.
 *
 * This is the hole M4 recorded rather than hid, and M5 Wave A narrowed: it was
 * never true that no shipped stage authors a `startling` beat —
 * `act2-grammar-awakens` has authored one since M2 — it is that the suite plays
 * only Act I, where none was authored, so **nothing in it was ever suppressed**.
 * `act1-word-power` now carries `still-moving`, and this spec is the other half.
 *
 * What it is actually for, given `packages/game/src/gentle.test.ts` already
 * proves `allowsBeat`'s whole truth table five ways: the unit test owns the
 * PREDICATE, and this owns the WIRING — that a `comfort` in the stored envelope
 * reaches `GameSession`, that `session.ts` filters at the emission point, and
 * that the difference arrives in the DOM. Neither one can see the other's half.
 *
 * **Both assertions are positive, and that is the whole design.** `runner.tsx`
 * keeps exactly one beat (`beat: previous?.beat` in `viewOf` — a beat lingers
 * until the next one), so a suppressed beat does not blank the line, it leaves
 * the PREVIOUS beat's text standing. So at the same keystroke of the same route
 * the two runs show two different, known, exact strings, and a spec that would
 * otherwise have to assert an absence asserts a presence in both directions.
 * That matters because the failure mode this spec exists to catch — Gentle Mode
 * wired to nothing at all — makes the gentle run show the sting, which a
 * `toContainText` on the control beat fails on. An absence assertion would not.
 *
 * Four things about the route are load-bearing rather than incidental:
 *
 * - **`still-moving` is FIRST in the stage's `beats` array, and that is a fact
 *   rather than a preference.** `session.ts` iterates the array in authored
 *   order and the reducer is last-write-wins over one commit, so on any tick
 *   where two beats fire the LATER entry owns the line. This route never
 *   collides — `counted` fires at key four and a fired beat cannot re-fire — but
 *   `jjllf,`, which is what a player reaches for before they know `f`, fires
 *   both at key six. Sting-last there would show the startle to a jump-scares-ON
 *   player and hide `counted`'s "it does not close around you" from them, while
 *   a Gentle Mode player read it — comfort buying strictly more reassurance,
 *   which is the inversion `docs/CHECKLIST.md`'s M3 Wave E block already caught
 *   once in a different disguise. Nothing in the schema or any test pins the
 *   order, so it is written here and in the checklist.
 *
 * - **It stops at six keys, and the count is asserted before the line is read.**
 *   `still-moving` fires on `keystrokes-over: 5`, so key six is the first tick
 *   it can reach the screen. The gentle run's expectation — that the line still
 *   says what it said at key four — would be satisfied at keys four and five
 *   too, so without `· 6/8 keys` in front of it that assertion could pass on a
 *   route that never got far enough to be suppressed. That is the one way this
 *   spec could have passed vacuously, and the status line closes it.
 * - **`:set magic` is asserted, and not as decoration.** Threat cadence is a
 *   difficulty dial: on `verymagic` the follower moves at half rate and has not
 *   reached the cursor by key six, so `counted` — the control the gentle run
 *   reads — has not fired yet and the line is still empty. Measured. The seeded
 *   envelope says `magic`; this asserts the game agreed.
 * - **Both runs play to the end and assert the same score.** The story bible's
 *   promise is that comfort changes WHICH beats you see and nothing else — same
 *   buffer, same ticks, same outcome — so two runs that diverge mid-route and
 *   record byte-identical progress are that promise, checked.
 *
 * The jump-scare toggle is deliberately left ON in the gentle fixture, so the
 * axis under test is `gentle` alone rather than either switch happening to be
 * off. Its own row of `allowsBeat` is unit-tested and needs no browser.
 */

import { expect, test, type Page } from '@playwright/test';

import { command, play, seedSave, stageReady, storedSave, uncaughtErrors, UNLOCKED_THROUGH_ACT1 } from './shell.ts';

/** Six of `act1-word-power`'s eight — `jjf,;www` stopped one key past the sting. */
const TO_THE_STING = 'jjf,;w';
/** The remaining two, which reach the third door and end the run. */
const THE_REST = 'ww';

/**
 * The three beats this spec reads, quoted rather than imported.
 *
 * A spec that computed its expectation from `content/stages/act1-word-power.json`
 * could not fail when that file is wrong, which is the same argument
 * `docs/M5-PLAN.md` settles for the `par` literals. The cost is that editing a
 * beat's prose turns this red — which is the intended price, since a content
 * change may not be deferred past its own wave.
 */
const FOLLOWER = 'You pass straight through it. It does not close around you. It only follows.';
const STING = 'You have stopped noticing it move. It has not stopped.';
const THIRD_DOOR = 'Three doors. You counted them without being asked to,';

/** The seeded profile, with Gentle Mode on and the jump-scare switch left alone. */
const GENTLE = {
  ...UNLOCKED_THROUGH_ACT1,
  settings: { ...UNLOCKED_THROUGH_ACT1.settings, comfort: { gentle: true, jumpScares: true } },
} as const;

/**
 * Seed a profile, open `act1-word-power`, and play to the tick the sting fires on.
 *
 * Not a page object growing toward a DSL — it is here because two tests must
 * make the *identical* approach for their divergence to mean anything, and the
 * only difference between them is the envelope handed in.
 */
async function playToTheSting(page: Page, save: unknown): Promise<void> {
  await seedSave(page, save);
  await page.goto('/');
  // A save the codec could read: no content note, and act 1 is open.
  await expect(page.getByText('press : to open the command line')).toBeVisible();

  await command(page, ':stages');
  await page.getByRole('button', { name: 'Word Power' }).click();
  // See the file comment: the control beat's timing is a function of this.
  await expect(page.locator('.run-head')).toContainText(':set magic');
  await stageReady(page);

  await play(page, TO_THE_STING);
  // Read the count before the line, always. This is the vacuity guard.
  await expect(page.locator('.status')).toContainText('· 6/8 keys');
}

/** What both runs must record, whatever they were shown on the way through. */
const AT_PAR = { completed: true, bestKeystrokes: 8, cleanRun: true };

async function finishAndAssertTheRunWasIdentical(page: Page): Promise<void> {
  await play(page, THE_REST);

  const outcome = page.locator('.outcome');
  await expect(outcome).toContainText('[+] you are through');
  await expect(outcome).toContainText('8 keys, par 8 — exactly par');
  await expect(outcome).toContainText('[*] clean run');

  // The last beat of the stage, in BOTH runs — so what Gentle Mode removed is
  // one declared beat and not the story. `third-door-found` fires on the winning
  // tick, so it also proves the route really ended where the outcome says.
  await expect(page.locator('.dialogue')).toContainText(THIRD_DOOR);

  const finished = await storedSave(page);
  expect(finished.progress['act1-word-power'], 'comfort is not scored').toEqual(AT_PAR);
}

test('with the game as authored, the sting reaches the screen', async ({ page }) => {
  const errors = uncaughtErrors(page);
  await playToTheSting(page, UNLOCKED_THROUGH_ACT1);

  // `still-moving` is `startling: true` and both switches permit it, so it is
  // the most recent beat and it owns the line.
  await expect(page.locator('.dialogue')).toContainText(STING);

  await finishAndAssertTheRunWasIdentical(page);
  expect(errors, 'nothing threw').toEqual([]);
});

test('in Gentle Mode the sting never arrives, and the beat before it still stands', async ({ page }) => {
  const errors = uncaughtErrors(page);
  await playToTheSting(page, GENTLE);

  // Suppressed at the emission point, so the line was never overwritten and
  // `counted` — which fired at key four and is `startling: false` — is still
  // there. This is the assertion that fails if Gentle Mode is wired to nothing.
  await expect(page.locator('.dialogue')).toContainText(FOLLOWER);
  // Said the other way as well, because the two are not the same claim: the one
  // above would also hold if the sting had somehow appended rather than replaced.
  await expect(page.locator('.dialogue')).not.toContainText(STING);

  await finishAndAssertTheRunWasIdentical(page);
  expect(errors, 'nothing threw').toEqual([]);
});
