# Story bible

**One page, so a stage's voice is decided once instead of per stage.** The other
M0 spine doc is `docs/curriculum.md`, which owns what a stage teaches; this one
owns how it speaks. `MergedPlan.md`'s Story section stays the record of *why*
each beat exists.

The premise, stated once: you wake as a cursor in a cold, corrupted buffer. The
text is someone's unfinished work. The antagonist is not a monster but **the
Doubt** — the unsaved self, which rewrites you as you try to rewrite it. Vim's
real mechanics are already precise metaphors for the psychology of self-doubt,
so the mechanic *is* the meaning and the prose never has to explain it.

## Invariants — these are not style preferences

- **100% original in-game text.** Learn-Vim is CC BY-NC-SA 4.0 and Vim's own
  docs are under the Open Publication License; both are **reference-only**.
  Curriculum *ordering* is an uncopyrightable idea, wording is not. Copying
  either one's prose or examples would force this game to be NonCommercial and
  ShareAlike. Nothing is pasted, ever — not a sentence, not an example buffer.
- **No doubt is ever killed for XP.** Every one resolves through integration or
  conscious choice.
- **No self-harm imagery.** Loss is shown only through abstraction — deletion,
  silence, a blank buffer. No diagnosis is ever named.
- **Never colour alone.** Every colour-coded element carries a redundant glyph
  or label, which is why `glyph` is required on an entity and `label` is how the
  overlay says what a thing is.
- **No penalty, no judgmental copy.** Comfort and difficulty are the player's
  choices about tolerance and challenge; nothing reports that Gentle Mode was on
  and `scoring.ts` never reads it. Copy never grades the player.

## Where prose lives

The entire authorable prose surface is `content/stages/*.json`:

| Field | What it is | Voice |
|---|---|---|
| `title` | the stage name | two or three words, title case — *Two Worlds*, *Word Power*, *The Grammar Awakens* |
| `buffer[]` | the text the player edits, diegetically someone's unfinished work | lowercase, no terminal punctuation, reads as a draft |
| `entities[].label` | what a thing is, for the overlay and for screen readers | lowercase noun phrase, no full stop — *the way out*, *an aside that has been here longer than you have* |
| `beats[].text` | the story, fired by a condition | one to three short declarative sentences, sentence case, full stops |

**Everything else that talks is code, and M5 does not touch it:**

- outcome lines — `apps/web/src/runner.tsx` (`lossLine` at line 84, and the
  `[+] you are through` / `[-] it ended here` markers in the overlay)
- key-rejection lines — `packages/game/src/gating.ts`'s `REJECTION_LINES`, a
  total map over core's 17 `InvalidReason`s, written in the Acts I–III register
- hints are not prose at all — `hints.ts` returns the next keystrokes

There is **no `content/story/` directory**, despite the tree in
`MergedPlan.md:120`. A beat is a `{ id, text, startling, on }` record inside the
stage that fires it, because the trigger is a condition and conditions live in
the stage. Don't create one. **[M6 Wave D correction: `on` is one condition OR
an all-of array of two or more — "the undo boss" needed to say "this redo, and
the buffer is final," which no single condition kind can. See
`docs/CHECKLIST.md`'s Wave D block.]**

## Voice, as it already ships

Descriptive, not aspirational — every rule below is what the four shipped
stages and the rejection lines already do.

- **Second person, present tense.** The player is *you* and is never named.
- **The mechanic is stated, then what it means. Never the lesson.** "It was
  never load-bearing. You have read past it a hundred times and the sentence
  held anyway." No beat names a key, and no beat tells the player what to press —
  that is the hint layer's job, and a beat that instructs stops being story.
- **Short.** One to three sentences. A beat lingers on screen until the next one,
  so length is the whole cost.
- **Flat.** No exclamation marks. No gore, no shouting, no italics-as-emphasis.
  The dread is in what the sentence declines to say.
- **The room is complicit, not evil.** "The room does not stay open that long."
  "It was only ever moving when you moved." Things follow, wait, and decline;
  nothing lunges.
- **Second-person history.** The strongest shipped lines assert something about
  the player's past — *you counted them without being asked to*, *you have read
  past it a hundred times* — which is how a buffer implies a life.

## Beats, keyed to acts and skills — never stage numbers

Plan B numbered its beats off its own curriculum and only beat 1 aligned, so
beats are keyed to an act and a skill here and `docs/curriculum.md` owns the
stage table. Seven named beats; **six are authored** — "hello, world" at M5
Wave B, "the word that isn't wrong" at M6 Wave C, "the undo boss" and "the
macro that isn't yours" at M6 Wave D, and "someone else's handwriting" and
"rewriting the sentence" at M6 Wave E. The twenty-one that have shipped
alongside them (three in `act1-word-power`, two in `act2-grammar-awakens`, two
in `act2-first-blood`, one in `act2-change-and-build`, two in `act2-inventory`,
two in `act2-precision-objects`, three in `act3-echo`, one in
`act3-automation`, one in `act4-handwriting`, two in `act5-paint-mode`, two in
`act5-rewrite`) are unnamed atmosphere, not these.

| Beat | Act, skill | Theme | Premise |
|---|---|---|---|
| **"hello, world"** ✅ | I, `i` | procrastination | an empty file in darkness; idle too long and the placeholder retypes itself into something anxious. Pressing `i` reveals the level was always there, just unlit — insert mode as the light switch |
| **"the word that isn't wrong"** ✅ | II, `c` | perfectionism | the exit is only reachable by leaving several "wrong" words untouched; the level is *unsolvable* if you try to perfect everything |
| **"the undo boss"** ✅ | III, `u`/`C-r` | rumination | every `u` shows a glimpse of the version where the bad thing didn't happen, then snaps back. You win by pressing `C-r` deliberately — choosing acceptance. The boss shrinks into a companion |
| **"the macro that isn't yours"** ✅ | III, `q`/`@` | habits | a macro you recorded earlier runs loose, "helpfully" repeating a harmful edit. You fix it by reading the register and re-recording over it: habits are edited, not fought |
| **"someone else's handwriting"** ✅ | IV, `/` | impostor syndrome | you hunt for evidence of your inadequacy in others' pristine buffers and find they share your flaws. The exit unlocks when you search your *own* buffer and find something worth keeping |
| **"rewriting the sentence"** ✅ | V, `:s` | the self-narrative | substitutions revert the instant you look away — until you realise *you* are reverting them. Resolved with the `/c` confirm flag, instance by instance; blunt `:%s/` global positivity is explicitly rejected as false |
| **"the file, saved"** | VI, `:w` | acceptance | a final boss is telegraphed and never comes; the only tension is your own hesitation to let the file be what it is. The file stays editable after the credits |

**What "hello, world" became, and what it had to give up.** Authored on
`act1-two-worlds` as the beat id `hello-world`, `startling: false`, triggered by
`buffer-equals ["hello, world"]` — so it fires on the tick the first insert
session closes, which is the closest a beat can get to "on `i`". The premise's
two mechanical halves are **not** authored and could not be: an idle timer that
retypes the placeholder needs the director, and a level that is dark until lit
needs the renderer. Neither exists, and the ceiling below says so. What survived
is the half that was always the point — the room was already there — asserted
about the player's past rather than shown: *The room was here the whole time,
unlit. You have walked past this file for weeks and called that thinking.* The
beat names no key and no mode, per the voice rules; the lighting metaphor lives
in "unlit" and nowhere else.

**What "the word that isn't wrong" became, and what it had to give up.**
Authored on `act2-change-and-build` as the beat id `the-word-that-isnt-wrong`,
`startling: false`, triggered by `command-used { pattern: "^\d*[cC]" }` — so it
fires on the tick the player's first change-family command resolves, which is
the closest a beat can get to "on the choice to rewrite something" rather than
on any one word. The premise's "unsolvable if you try to perfect everything"
half is not narrated — no condition can say "you left this one alone" in the
moment, only that the FINAL buffer matches a target — but it is *enforced*
rather than approximated: the voice words `gonna` and `kinda` sit inside the
`buffer-equals` win, so a player who "fixes" either one cannot win until they
undo it, which is the mechanic being the meaning rather than the prose
explaining it. What could not be authored is a beat that fires at the
moment of temptation, on a specific word; what shipped instead fires once, on
the first sign the player has started rewriting at all: *You could change
every word in this room. Some of them were never wrong, only yours.* The rule
line the buffer states to itself — `"fix only what slipped and keep what i
meant"` — carries the legibility the beat declines to (convention 13,
`docs/curriculum.md`), since a beat that named the rule would be instructing,
not story.

**What "the undo boss" became, and what it had to give up.** Authored on
`act3-echo` as the beat id `the-undo-boss`, `startling: false`, triggered by an
ALL-OF `[buffer-equals FINAL, command-used "^<C-r>$"]` — the first beat this
game ships that a single condition genuinely cannot state, because "reached the
final buffer" and "reached it by redo" are two separate facts and a beat fires
(and is spent) at most once. Without the all-of trigger, the beat fired on the
FIRST successful redo anywhere — an exploratory `u<C-r>` played long before the
buffer settles — and the real, deliberate redo at the end of the route then
carried no beat at all; that finding (round 1, independently, by all three of
this stage's verifier lenses) is what won the schema its one M6 Wave D code
change. The premise's "every `u` shows a glimpse of the version where the bad
thing didn't happen" is not narrated by the beat itself — no condition can say
what a glimpse LOOKS like, only that a buffer matches — but the room states its
own rule in plain text instead, on its last two lines: *"the room lets you look
back once at how it used to read"* and *"the fix only stays once you choose the
fix again after that"*.
The unnamed `look-back` beat fires on exactly the tick that first sentence
describes (`[PRE, command-used "^u$"]`, PRE being FINAL with one line back to
its typo), so the mechanic states the meaning without the named beat having to.
What could not be authored is the glimpse itself, as an image separate from the
buffer state — *the version where the bad thing didn't happen* is not a
buffer `vim-core` can hold two of at once — and the escalation ceiling calls
this out by name as M7's director work (undo history containing edits the
player didn't make). What shipped instead: *"The checking was never trying to
keep you here. It only wanted one more look. It walks beside you now, instead
of standing in the doorway."* — the companion the premise promises, arrived at
through the player's own redo rather than shown to them.

**What "the macro that isn't yours" became, and what it had to give up.**
Authored on `act3-automation` as the beat id `the-macro-that-isnt-yours`,
`startling: false`, triggered by `command-used "^\d*@[a-z@]$"` — so it fires on
the macro's first RUN, not its recording, which is the closest a beat can get
to "a habit you already taught yourself now just runs." The premise's
"'helpfully' repeating a harmful edit" and "you fix it by reading the register
and re-recording over it" are both explicitly NOT authored, per
`docs/M6-PLAN.md`'s Wave D bullet: this ships **the restrained version**, with no pre-seeded register for the macro to inherit and
nothing for the player to read or re-record — the harm the premise describes is
M7's director work (a register the player didn't write), same ceiling as the
undo boss's glimpse. What the mechanic still carries without it: the player
records the macro themselves, on their own first line's chore, and then
watches it run four more times unattended — "you already taught it what to do"
is true of the player's own hands, not of an inherited habit. What shipped:
*"It does not ask you again. You already taught it what to do, and now it just
does it."*

**What "someone else's handwriting" became, and what it had to give up.**
Authored on `act4-handwriting` as the beat id `someone-elses-handwriting`,
`startling: false`, triggered by `cursor-on` the goal: the word "kept" on the
last line, the only line that says "your page". The premise is carried by the
gate rather than the prose. The only characters a pattern can contain are `,`
and `n`, and "kept" has neither, so you cannot search your way into your own
word directly. You reach it by landing on their copy of it and letting `*`
carry you to yours. The hunt through their pages is the unnamed `the-corridor`
beat on the first `n`. What could not be authored is "pristine buffers" as
separate files: there is one buffer (`docs/M6-PLAN.md` fact 3), so their pages
are lines. What shipped: *"You came to their pages for proof that only you
crossed things out. What you found worth keeping was in your own hand."*

**What "rewriting the sentence" became, and what it had to give up.** Authored
on `act5-rewrite` as the beat id `rewriting-the-sentence`, `startling: false`,
triggered by `buffer-equals` the blunt result: every `always` softened,
theirs included. It is a buffer, not `command-used "^:%s"`, because a
context-selective `:%s` is a correct route and must not be called false, while
`:g/^/s…` is as blunt as `:%s` and must be. `kinder-and-untrue` is the same
judgment once the scribbles are gone. The win does the rejecting: the `them:`
lines sit unchanged inside the target, so the blunt buffer can never win
(`session.test.ts`). The premise's "substitutions revert the instant you look
away" is not authored, since that is the director (M7). "Instance by instance"
is a real route (`:%s///gc` answered `ynyny`), but one of two, beside
`:g/^y/`: a `:s…c` session resolves as one command, so no condition can ask
for the answers one by one (`docs/M6-PLAN.md` fact 4). What shipped: *"Every
line says sometimes now, even the ones that were never yours to soften. It
reads kinder, and it is not true."*

Act meanings, for the register a stage should be written in: **I** learning to
move at all, something moves only when you do · **II** what you delete leaves a
hole that remembers, registers are memories you carry · **III** compulsion, and
the undo tree as paths not taken · **IV** rumination, a corridor where `n` goes
forever · **V** seeing the pattern across a whole life at once, and substituting
it · **VI** the ending is a real Vim choice — save and leave, or quit without
saving.

## The escalation ceiling

**Acts I–III stay restrained and mechanical.** The techniques the plan reserves
for them: the buffer edits itself behind you and you only notice on scrollback;
the status line echoes your keystrokes a beat late; glyphs decay on repeated
cursor visits; one stage where `Esc` does not work and you are trapped in insert
mode — able to *write* but not to *act* — while something approaches.

**Acts IV–VI earn the bold, sandbox-internal fourth-wall breaks:** undo history
containing edits you didn't make; a phantom second cursor; the Undo menu option
itself flickering away at the rumination beat; flat clinical log-speak;
references to your own play stats, never real PII; the late reveal that every
"different" buffer was the same file at different points in undo history.

**None of the four Acts I–III techniques is authorable today, and that is the
ceiling that binds a beat.** Each one is an engine or renderer feature that does
not exist: a buffer that edits itself needs the director, a late status line
needs the runner, glyph decay needs the renderer, and a dead `Esc` contradicts
`ALWAYS_ALLOWED`. **A beat is text with a trigger.** Authoring one means
choosing one or more conditions that already exist (`cursor-on`,
`buffer-equals`, `keystrokes-over`, `threat-reaches-cursor`, `command-used`)
and writing two sentences. **[M6 Wave D correction: "choosing A condition"
was true only until "the undo boss" needed two of them to hold on the same
tick — see `docs/CHECKLIST.md`'s Wave D block.]** Anything that needs more is a
later milestone, not a beat.

## `startling`, and the Gentle Mode contract

`startling` is a **required** field on every beat — no default, because an author
who forgets the flag ships a startle for a player who asked for none.

What the flag actually does, and the authoring rule that follows from it:
`session.ts` marks a beat fired whether or not it emits it, so suppression
happens at the emission point only. The buffer, the tick, the threat positions,
the score and the outcome are byte-identical with Gentle Mode on or off — that
is what lets one player's replay reproduce under another's comfort settings.

So: **a startling beat may never carry information the player needs.** If the
route depends on reading it, Gentle Mode makes the stage harder, and comfort is
not allowed to cost anything. Put anything load-bearing in a non-startling beat.

Suppression is `gentle.ts`'s `allowsBeat`: a startling beat survives only when
jump-scares are on *and* Gentle Mode is off. A non-startling beat is never
filtered by either switch — the story is not the thing being disabled.

Measured 2026-08-20: **`act2-grammar-awakens` already ships one
`startling: true` beat** (`aside-removed`), so it is not true that no shipped
stage authors one. Act I shipped none, and the E2E suite plays only the three
Act I stages, so nothing in it was ever suppressed and `gentle.test.ts` was the
only place the filter actually removed a beat.

**Closed at M5 Wave D (2026-09-06).** Act I ships one: **`still-moving` on
`act1-word-power`**, firing on `keystrokes-over: 5`, and `apps/web/e2e/gentle.spec.ts`
is where the filter is now seen removing a beat from a screen rather than from a
predicate. One authoring fact came out of it that belongs here rather than only
in the checklist: **where a startling beat sits in a stage's `beats` array is a
content decision.** Beats emit in authored order and the runner keeps one line,
so on a tick where two fire the later entry wins it — and a startling beat placed
after a reassuring one hides the reassurance from exactly the player who did not
ask for comfort. Put the startling beat FIRST.

Wave B moved one thing here without closing that hole: `act1-two-worlds`'s
`hello-world` beat is now asserted **in the E2E suite** (`first-run.spec.ts`
reads `.dialogue` mid-route, and `save-round-trip.spec.ts` reads it after the
reload), so the suite now proves a shipped beat *reaches the screen*. It still
proves nothing about suppression, because a non-startling beat is never filtered
by either switch.

**And the control is not that beat, which is where this paragraph was wrong.**
`act1-two-worlds` authors no `entities`, so `cursor-on` and `threat-reaches-cursor`
are rejected there at parse time, and a `buffer-equals` beat firing mid-route
would overwrite the `.dialogue` that three existing assertions already read. The
controls are **`counted` and `third-door-found` on `act1-word-power`** — both
already shipped, both `startling: false`, both on the drivable route the startling
beat was authored onto. `act1-two-worlds` is also the one Act I stage browser
automation cannot play at all: a synthesised space arrives as `{key: "", code: ""}`,
so `hello,world` never gets its space.
