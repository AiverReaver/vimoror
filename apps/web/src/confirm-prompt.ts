/**
 * The question Vim asks while a `:s…c` session waits on a match.
 *
 * The engine parks in `awaiting === 'confirm-subst'` with the cursor on the
 * match, but `presentConfirmMatch` resets `keyBuffer` to empty — so the ghost
 * the status line reads from `PendingView` is blank for the whole session and
 * the player is left holding a highlighted match with no idea a y/n is wanted.
 * The full `Pending` still carries the job, so this reads that instead of
 * widening `PendingView`.
 *
 * Real Vim prints `replace with X (y/n/a/q/l/^E/^Y)?`. `^E`/`^Y` (scroll the
 * view) are not implemented here, so offering them would be a lie; the five
 * answers this engine takes are the five listed. `X` is the replacement as
 * typed in the `:s` command (`job.replacement`, pre-expansion), which is what
 * Vim prints too — not what the match would become.
 *
 * **Only the answers the stage lets the player press are listed.** The same
 * "would be a lie" applies to a locked `q`, and worse: a locked answer is a
 * `key-locked` rejection, and `reject()` replaces `pending` outright, so the
 * session ends WITHOUT committing — accepted matches stay in the buffer with no
 * undo node. The list reads `state.keyPolicy` so the prompt never sends the
 * player at that cliff; a stage author who locks an answer still gets the
 * cliff for whoever presses it anyway, so `y n a q l` should all be allowed.
 * `<Esc>` is `ALWAYS_ALLOWED` and ends the session cleanly, so it is what is
 * named when no answer is open.
 *
 * `undefined` outside a confirm session, which is also how it clears: every
 * ending route (`q`, `<Esc>`, `a`, `l`, the last match answered) leaves
 * `pending` as EMPTY_PENDING, with no `awaiting` and no `substJob`.
 */

import type { EditorState, KeyToken } from '@vimorror/core';

const ANSWERS: readonly KeyToken[] = ['y', 'n', 'a', 'q', 'l'];

export function confirmPrompt({ pending, keyPolicy }: Pick<EditorState, 'pending' | 'keyPolicy'>): string | undefined {
  if (pending.awaiting !== 'confirm-subst' || pending.substJob === undefined) return undefined;
  // `isPolicyAllowed`'s rule (vim-core state.ts, unexported): denied wins, then `allowed` if set.
  const open = ANSWERS.filter((k) => !keyPolicy?.denied?.has(k) && (keyPolicy?.allowed?.has(k) ?? true));
  return `replace with ${pending.substJob.replacement} (${open.length === 0 ? '<Esc>' : open.join('/')})?`;
}
