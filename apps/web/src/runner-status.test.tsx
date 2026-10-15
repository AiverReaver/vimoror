/**
 * The status line's confirm prompt, from the session to the markup.
 *
 * `confirm-prompt.test.ts` pins the sentence; this pins that the runner
 * actually shows it. Before this file the whole feature could be deleted from
 * `runner.tsx` (the `prompt:` in `viewOf`, or the span) and typecheck, the unit
 * suite and the e2e suite stayed green — no shipped stage allows `:`, so
 * neither e2e spec can reach a confirm session. These two halves are the ones
 * the browser would have been the only witness to.
 */

import { GameSession, parseStage } from '@vimorror/game';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { StatusLine, viewOf } from './runner.tsx';

const PROMPT = 'replace with b (y/n/a/q/l)?';

/** Ungated, so `:` opens the command line; `['a a', 'a']` gives a three-match session. */
const stage = parseStage({
  id: 'confirm-prompt-fixture',
  act: 1,
  title: 'Confirm',
  buffer: ['a a', 'a'],
  cursor: { line: 0, col: 0 },
  entities: [],
  teachesKeys: [],
  par: 18,
  solution: ':',
  win: [{ kind: 'buffer-equals', lines: ['zzz'] }],
  lose: [{ kind: 'keystrokes-over', max: 500 }],
});

const markup = (session: GameSession) => renderToStaticMarkup(<StatusLine view={viewOf(session)} par={stage.par} />);

describe('viewOf carries the prompt from the session', () => {
  it('is undefined at rest and while the command is still being typed', () => {
    const session = new GameSession(stage);
    expect(viewOf(session).prompt).toBeUndefined();
    session.feedKeys(':%s/a/b/gc');
    expect(viewOf(session).prompt).toBeUndefined();
  });

  it('is the question once the session opens, and gone when it ends', () => {
    const session = new GameSession(stage);
    session.feedKeys(':%s/a/b/gc<CR>');
    const open = viewOf(session);
    expect(open.prompt).toBe(PROMPT);
    session.feedKeys('yyn');
    // Passed `previous`, as the runner does: a prompt must not ride along with the beat.
    expect(viewOf(session, open).prompt).toBeUndefined();
  });
});

describe('StatusLine shows it, as a question rather than as typing', () => {
  it('adds no span at all outside a session', () => {
    expect(markup(new GameSession(stage))).toBe('<p class="status"><span class="mode">normal</span> · 0/18 keys</p>');
  });

  it('renders the prompt in its own span, with no "typed:" label', () => {
    const session = new GameSession(stage);
    session.feedKeys(':%s/a/b/gc<CR>');
    const html = markup(session);
    expect(html).toContain(`<span class="ghost"> · ${PROMPT}</span>`);
    expect(html).not.toContain('typed:');
  });

  it('shows "typed:" for a half-typed command and no prompt', () => {
    const session = new GameSession(stage);
    session.feedKeys(':%s/a/b/gc');
    const html = markup(session);
    expect(html).toContain('typed: :%s/a/b/gc');
    expect(html).not.toContain('replace with');
  });

  it('drops the prompt when the session ends', () => {
    const session = new GameSession(stage);
    session.feedKeys(':%s/a/b/gc<CR>q');
    expect(markup(session)).not.toContain('ghost');
  });
});
