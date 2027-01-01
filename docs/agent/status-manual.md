# vibespace-status — full manual

What the user cannot see of your session. WHETHER YOU WORK, AND AT WHAT, IS
SEEN: VibeSpace reads it from the conversation itself (writing, thinking, a
command, helpers, waiting for a permission, at rest, stopped) and shows that
word everywhere. What you say here stands beside it as a remark of yours, with
its hour, and goes once a later turn ended without it. Say it the MOMENT it is
so.

## States

```
vibespace-status needs-input  --reason "…" --detail "options + your recommendation" --urgency high
vibespace-status blocked      --reason "what blocks you" --detail "what you tried, options" --urgency high
vibespace-status review       --reason "what to review" --detail "where, what to look at" --urgency normal
vibespace-status done         --reason "what finished"
```

- `working` — taken, and shown nowhere: no need to report it. A `--reason`
  with it (the current focus, one line) stands as a remark.
- `needs-input` / `blocked` / `review` — WAITING states: `--reason` AND
  `--detail` are both REQUIRED (the detail is what lets the user act without
  re-asking you). Mirror the actual question with `vibespace-ask` too.
- `done` — this piece of work is finished. Set it even if the conversation
  stays open. It goes as soon as you work again.

`--urgency low|normal|high|urgent` colors the chip and orders attention.

## In a team

A member that sets `blocked` or `needs-input` waits for its LEAD, not for the user (`vibespace-docs team`, «Questions»): its reason and
detail go to that lead as a question, unless one filed with `vibespace-ask` stands already. With the right `ask` it waits for the user, as above.

## Semantics worth knowing

- Status is SESSION-scoped (this conversation), independent of Task Groups.
- If the USER overrides your status in the UI, you receive a notice injected
  into your next turn — respect it; don't silently flip it back.
- `vibespace-status` with no args prints usage + your current state.

## The end-of-turn reminder

At the end of a long turn in which nothing was written down (no status, no
progress, no question), VibeSpace may stop you with "VibeSpace bookkeeping before you stop …" — a note from VibeSpace, not
from the user, which the user sees only as a folded grey line. Answer it with
those of the calls it lists that are due, and then stop: **do not restate your
answer** — the user already has it above — and end with at most one short
line, or nothing. Never tell the user about the bookkeeping itself ("Status is
set to done …" is not news to them).

## The full teaching behind the session intro's pointer line

Every session's first prompt carries ONE line for this tool and points here (2.369.227 — the first prompt context must leave room for notices and messages). These are the words it used to carry in full:

Say what the user cannot see of your session, so it stands on their session board — use the `vibespace-status` command (already on your PATH):

```sh
vibespace-status <needs-input|blocked|review|done> [--urgency low|normal|high|urgent] [--reason "why"]
```

```sh
vibespace-status show (or run it with no arguments) — prints usage + your current status
```

That you work is seen by itself. Say the rest the moment it is so: `blocked` or `needs-input` (with a higher urgency) the moment you are stuck or waiting on the user; `review` when you want them to look; `done` when this piece of work is finished.

What nobody can see of your session — say it the MOMENT it is so. Waiting states REQUIRE both flags:

```sh
vibespace-status blocked --reason "what you're waiting on" --detail "context: options, what you tried, your recommendation" --urgency high
```

(states: needs-input | blocked | review | done — `done` when this piece of work is finished)
