# vibespace-ask — full manual

Files an item into the USER's **For you tray** (its label in their language:
For you / 待你处理 / あなた宛て; where it sits is theirs to choose — your
injected rules and every `vibespace-ask` answer name its label and its CURRENT
place): something only the human can do (a
decision, missing input, a review). The inverse of your own todo list. The
tray is a NOTIFICATION MIRROR — the full question, options and your
recommendation must ALSO be in your chat reply; never let the tray be the
only copy.

**Name it the way the user sees it.** When you tell the user you filed
something, use the words the `vibespace-ask` answer printed — e.g. "I added it
to the “待你处理” tray at the top right of your screen": the label they read and
the place it is NOW (they may have moved it, and a phone has it in the top
bar). Never a place from memory, and never "your inbox" or "your queue".

`--card-address` (given at the filing) also prints that filing's own card address: ONLY for a message you send the user OUTSIDE VibeSpace yourself (a Lark message, a mail) — NEVER in your chat reply (this conversation already shows the card; link a file by its absolute path). Without it no address is printed.

**A setting the owner must change** (lane setting-doors, 2026-11-14): when an ask needs a setting changed, the ask carries that setting's link — `vibespace://settings/<key>`, the key exactly as Settings prints it on the row (e.g. `vibespace://settings/spend.unattendedPerInstanceDay`) — never a path in words. The owner's press opens Settings on that one row; the link never writes a value, and an agent cannot write the spending rows itself.

**A change the owner can take in one press** (lane setting-doors pick 2, 2026-11-15): for the three spending ceilings only (`spend.unattendedPerIdentityHour`, `spend.unattendedPerIdentityDay`, `spend.unattendedPerInstanceDay`), the ask may carry the change itself — `vibespace-ask "The lanes hit today's ceiling — raise it so the release can finish?" --propose spend.unattendedPerInstanceDay=1600 --until 6h`. The owner sees the row, its value now, your value and the moment, and ONE button that names them; the press changes it, and at the moment it goes back by itself. A RAISE always needs `--until` (a time of day like `22:00`, a stretch like `90m` / `6h`, 5 minutes to 48 hours); a lower may last. Any other setting: give its link, never `--propose`. You never write a setting yourself.

**In a team** (`vibespace-docs team`, «Questions»): what a member asks goes to its LEAD, unless that gave it the right `ask`. The answer of the command says so, and then nothing of it is in the user's tray: the lead answers it, or passes it on to the user. `--urgency high` wakes the lead. An ask with `--grant` or `--propose` is the user's own button and goes to the user.

## Verbs

```
vibespace-ask "the question"  --detail "options + your recommendation" --urgency high
vibespace-ask "Run the migration now?" --options "run now|wait for backup"
vibespace-ask "Review the dry run?" --artifact out/DRY-DUMP.md /p/<id>   # chips the user opens in one press
vibespace-ask list                     # your session's open items
vibespace-ask resolve <id|text-match>  # the MOMENT they answer (a chat answer counts)
vibespace-ask show <id>                # one item of yours in full, any status, with the user's reply
vibespace-ask clear <id>               # an item YOU filed: it stays in the tray with its time, its words become "[cleared at the user's request]"
```

- `--options "A|B|C"` = up to 6 one-click answers (≤ 40 chars each, distinct,
  non-empty, no `|` inside a label — `"A||B"` or a trailing `|` is refused by
  name, never trimmed away). The user sees them as chips; clicking one replies
  with exactly that label. Decisions with options sort first in the inbox.

- `--artifact <path|/p/id>…` = up to 8 things the user should OPEN from the
  item: a file you want reviewed, a design folder (it holds `design.json`), a
  page you published (`/p/<id>`). Every argument after the flag until the next
  flag; a path is absolute against your shell's cwd. They show as chips under
  the question (the tray row AND the For you window); one press opens each in
  its viewer / the Design window / the page. Each is CHECKED at submit: the file
  exists and is readable on YOUR machine, a design folder holds its manifest, a
  page is published — any that would not open ⇒ NOTHING is filed, the CLI prints
  one line per bad attachment with the fix and exits 2; fix it and run the same
  `vibespace-ask` again (no duplicate is left behind). The attachments also show
  in your conversation's Artifacts list.
- Paths and links you WRITE in the question or `--detail` are clickable for the
  user: absolute paths, `~/…`, relative paths (`docs/plan.md`, or a bare
  filename in backticks) resolved against your cwd on your machine, http(s)
  links, `/p/<id>` pages.

- One item per genuine decision — don't split a single question into several
  items, don't re-file what's already open (re-filing the same text refreshes
  the existing item instead of duplicating).
- `--urgency low|normal|high|urgent` drives the taskbar badge tier.
- RESOLVE YOURSELF when the user answers anywhere (chat included). Leaving
  answered items open trains the user to ignore the inbox.

## Long or quoted text (`--text-file` / `--text -`)

Long or quoted text: `--text-file <path>` or `--text -` (stdin) for the question, `--detail-file <path>` (`-` = stdin)
for `--detail`; the CLI refuses stray words. The question is ONE argument: a word after it (a quote that closed the
shell string early, a `--detail` value that split) is REFUSED by name — exit 2, nothing filed. (It used to be joined
in, which lost the quotes and hid the mistake.) A flag the command does not take is REFUSED by name too — exit 2, nothing filed, the refusal listing the command's own flags (a mistyped flag used to become the question, or the item a resolve looked for); a text that begins with `--` goes by `--text-file` / `--text -`. A long detail from a QUOTED heredoc expands nothing:

    vibespace-ask "Which plan?" --options "A|B" --detail-file - <<'EOF'
    A: keeps "the old ids" … B: …
    EOF

The text is the file's bytes with ONE trailing newline trimmed; the tray keeps a question up to 500 characters and a
detail up to 8000 (a longer one is CUT and said). The answer says `sent: N characters + --detail M` — the stored counts.

## What the user sees

The For you button (in the taskbar by default; Customize mode moves it to any
bar) with per-urgency count pills; a new item also pops a toast naming where
the tray is on that screen; items grouped by session
(clicking jumps into your conversation); a ⤢ on every item opens the For you
WINDOW, where a long item is read at full width (markdown rendered — headings,
lists, code blocks, tables), answered, marked done or dismissed.
Items you file with detail ship up to 8000 chars of context (the question
itself up to 500) — write the detail so the user can decide WITHOUT opening
the conversation. A longer detail is cut and the CLI SAYS so (`NOTE: your
--detail was CUT at 8000 characters`): the part after the cut never reached
the user — put the whole content in your chat reply.

## Replies from the inbox

The user can answer an item right in the inbox. The reply reaches you as an
ordinary USER message (their own typing — it may arrive mid-turn and be
queued like anything they type), shaped exactly like this:

```
[For you reply #ut-3f9a1c2b7d]
> filed 12 min ago (2026-09-23 06:02 UTC) · urgency high
> Approve the migration plan before I continue
> detail:
> Options: A) run now  B) wait for tonight's backup. I recommend B.
> … (detail cut at 1500 of 1987 chars — `vibespace-ask show ut-3f9a1c2b7d` prints the whole item)
> options: run now | wait for backup

wait for backup — and tell me when it is done.
```

- Line 1 is always `[For you reply #<id>]` — the id of YOUR item it answers.
- Every `> ` line quotes the item: when it was filed and its urgency, the
  whole text, `> detail:` and the first 1500 chars of the detail (a cut adds
  the `… (detail cut at …)` line, only when something was cut), and
  `> options: …` when the item had options.
- After one blank line: the user's reply, verbatim. With options it may be
  exactly one of your labels (a chip click).
- The item is already resolved (`resolved by reply`) when you read this —
  `vibespace-ask resolve <id>` on it is a harmless no-op. Answer in chat.

## When NOT to use it

- Progress reports → `vibespace-task progress` (group log), not the inbox.
- Things YOU will do later → your own todo list / group backlog.
- Job events → automatic (Background Work notifies); don't hand-file those.

## The full teaching behind the session intro's pointer line

Every session's first prompt carries ONE line for this tool and points here (2.369.227 — the first prompt context must leave room for notices and messages). These are the words it used to carry in full:

Whenever you ask the user ANYTHING — a question in chat, or ending a turn waiting on their decision/input/review — ALSO file it in their For you tray with `vibespace-ask`. They are often NOT watching this window; the tray is how they find waiting questions across all sessions. When you mention it to the user, call it "the For you tray at the bottom right" (where it sits on their screen) — never "your inbox", a word they cannot find on screen:

```sh
vibespace-ask "question or decision needed" [--detail "context + your recommendation"] [--urgency low|normal|high|urgent] [--options "A|B|C"]
```

```sh
vibespace-ask list / vibespace-ask resolve <id|text> / vibespace-ask show <id>
```

The user can reply from the For you tray: that message opens with `[For you reply #<id>]` and quotes your item; an option chip replies with the label itself.

The MOMENT the user answers (in chat or anywhere), resolve the item YOURSELF with `vibespace-ask resolve` — never leave answered items for them to tick. Not for your own working steps — those belong in your normal todo list.

The For you item is a NOTIFICATION MIRROR, not the message itself: everything you file (the question, options, your recommendation) must ALSO appear IN FULL in your chat reply — never say something only in the tray (the user reads and copies from chat; tray rows are hard to read at length).

Whenever you ask the user anything or end a turn waiting on them — file it in their For you tray (name it with its label and place as your rules and the answer say, never "your inbox") AND write the full question (options + recommendation) in your CHAT REPLY; the tray only notifies, never the sole copy:

Resolve it YOURSELF the moment they answer (chat counts): `vibespace-ask resolve <id>`
