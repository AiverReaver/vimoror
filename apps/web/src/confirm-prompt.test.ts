/**
 * The confirm prompt, through a real `VimEngine`: the status line's only source
 * for it is `engine.state` (`pending` and `keyPolicy`), so that is what is read
 * here rather than a hand-built state that could drift from what the engine
 * actually parks in.
 */

import { VimEngine, type KeyPolicy } from '@vimorror/core';
import { stageKeyPolicy } from '@vimorror/game';
import { describe, expect, it } from 'vitest';

import { confirmPrompt } from './confirm-prompt.ts';

const PROMPT = 'replace with b (y/n/a/q/l)?';

/** Three matches (two on line 0 under `g`, one on line 1), session open on the first. */
function openSession(cmd = ':%s/a/b/gc<CR>', policy?: KeyPolicy): VimEngine {
  const engine = new VimEngine(['a a', 'a']);
  engine.feedKeys(cmd);
  // After opening, so the policy under test need not admit `:%s/abgc<CR>`.
  if (policy !== undefined) engine.setKeyPolicy(policy);
  return engine;
}

const promptOf = (engine: VimEngine) => confirmPrompt(engine.state);

describe('the prompt is Vim’s question, while a confirm session waits', () => {
  it('reads the replacement as typed, in the answers this engine supports', () => {
    expect(promptOf(openSession())).toBe(PROMPT);
  });

  it('prints the replacement before expansion, as Vim does', () => {
    expect(promptOf(openSession(':%s/a/[&]/gc<CR>'))).toBe('replace with [&] (y/n/a/q/l)?');
  });

  // Each of these was checked against Vim 9.1 in a pty: the replacement is
  // printed raw, backslashes kept, an empty one leaves two spaces.
  it.each([
    ['empty', ':%s/a//gc<CR>', 'replace with  (y/n/a/q/l)?'],
    ['a group reference', ':%s/\\(a\\)/\\1x/gc<CR>', 'replace with \\1x (y/n/a/q/l)?'],
    ['padded with spaces', ':%s/a/ b /gc<CR>', 'replace with  b  (y/n/a/q/l)?'],
    ['under another delimiter', ':%s#a#b/c#gc<CR>', 'replace with b/c (y/n/a/q/l)?'],
  ])('prints a replacement that is %s verbatim', (_what, cmd, expected) => {
    expect(promptOf(openSession(cmd))).toBe(expected);
  });

  it.each([
    ['a one-line range', ':2s/a/b/c<CR>'],
    ['a to-the-end range', ':.,$s/a/b/c<CR>'],
    ['the previous search as the pattern', '/a<CR>:%s//b/c<CR>'],
    ['the flags in either order', ':%s/a/b/cg<CR>'],
  ])('opens for %s', (_what, cmd) => {
    expect(promptOf(openSession(cmd))).toBe(PROMPT);
  });

  it('persists across y and n while matches remain', () => {
    const engine = openSession();
    engine.feedKeys('y');
    expect(promptOf(engine)).toBe(PROMPT);
    engine.feedKeys('n');
    expect(promptOf(engine)).toBe(PROMPT);
  });
});

describe('the prompt never outlives or precedes the session', () => {
  it('is absent before any command and while the command line is still being typed', () => {
    const engine = new VimEngine(['a a', 'a']);
    expect(promptOf(engine)).toBeUndefined();
    engine.feedKeys(':%s/a/b/gc');
    expect(promptOf(engine)).toBeUndefined();
  });

  it('is absent for a :s without the c flag', () => {
    const engine = new VimEngine(['a a', 'a']);
    engine.feedKeys(':%s/a/b/g<CR>');
    expect(promptOf(engine)).toBeUndefined();
  });

  it.each([
    ['a pattern with no match', ':s/zzz/b/c<CR>'],
    ['an empty pattern with no previous search', ':%s//b/c<CR>'],
    ['a c flag inside :g, which the engine refuses up front', ':g/a/s/a/b/c<CR>'],
  ])('never opens for %s', (_what, cmd) => {
    expect(promptOf(openSession(cmd))).toBeUndefined();
  });

  it.each([
    ['the last match answered', 'yyn'],
    ['q', 'q'],
    ['<Esc>', '<Esc>'],
    ['a', 'a'],
    ['l', 'l'],
  ])('is gone once the session ends by %s', (_route, keys) => {
    const engine = openSession();
    engine.feedKeys(keys);
    expect(engine.state.pending.awaiting).toBeUndefined();
    expect(promptOf(engine)).toBeUndefined();
  });

  it('is gone after q even when matches had been accepted first', () => {
    const engine = openSession();
    engine.feedKeys('yq');
    expect(promptOf(engine)).toBeUndefined();
  });
});

/**
 * A locked answer is a `key-locked` rejection, and a rejection replaces
 * `pending` — the session ends without committing. The prompt must not offer
 * what the player cannot press.
 */
describe('the prompt lists only the answers the stage lets the player press', () => {
  const answersShown = (engine: VimEngine) => /\(([^()]*)\)\?$/.exec(promptOf(engine) ?? '')?.[1];

  it('follows a real stage policy, <Esc> always among the allowed keys', () => {
    const policy = stageKeyPolicy({ allowedKeys: ['ynl'] });
    expect(answersShown(openSession(':%s/a/b/gc<CR>', policy))).toBe('y/n/l');
  });

  it('lets `denied` win over `allowed`, as the reducer does', () => {
    const policy = { allowed: new Set(['y', 'n', 'a', 'q', 'l']), denied: new Set(['q']) };
    expect(answersShown(openSession(':%s/a/b/gc<CR>', policy))).toBe('y/n/a/l');
  });

  it('names <Esc> when no answer is open, since it is never lockable', () => {
    const policy = stageKeyPolicy({ allowedKeys: ['x'] });
    expect(answersShown(openSession(':%s/a/b/gc<CR>', policy))).toBe('<Esc>');
  });

  // The rule is copied from vim-core's unexported `isPolicyAllowed`; this is the
  // drift guard — what is listed is exactly what the engine does not lock.
  it.each([
    ['no policy', undefined],
    ['allowed only', stageKeyPolicy({ allowedKeys: ['yq'] })],
    ['denied only', { denied: new Set(['a', 'l']) }],
    ['both', { allowed: new Set(['y', 'n', 'a']), denied: new Set(['n']) }],
    ['nothing open', stageKeyPolicy({ allowedKeys: ['x'] })],
  ] as const)('lists exactly the answers the engine accepts, under %s', (_name, policy) => {
    const accepted = ['y', 'n', 'a', 'q', 'l'].filter(
      (key) => !openSession(':%s/a/b/gc<CR>', policy).feed(key).some((e) => e.type === 'KeyRejected'),
    );
    expect(answersShown(openSession(':%s/a/b/gc<CR>', policy))).toBe(accepted.length === 0 ? '<Esc>' : accepted.join('/'));
  });
});
