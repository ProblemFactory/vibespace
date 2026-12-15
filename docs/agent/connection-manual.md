# A tool that holds its own sign-in — `vibespace-connection`

The user may declare, in VibeSpace's Connections, a command-line tool that keeps its OWN sign-in in its own
folder (VibeSpace never reads, copies or keeps that sign-in). `vibespace-connection` runs such a tool for THIS
conversation: it asks VibeSpace once whether the user chose this conversation for the connection, then starts
your command here, as its own child.

A plain command that starts the tool by itself works wherever the tool and its sign-in are in reach: the user's choice decides only which conversations THIS command serves.

This tool is in your context only while the user has Connections turned on.

## The verbs

```
vibespace-connection list                  the connections open to THIS conversation: id, label, state, as of
vibespace-connection status <id>           one connection's state as its last reading says it
vibespace-connection run <id> -- <cmd…>    ask once, then run <cmd…> here as this command's own child
vibespace-connection request <id>          ask the user to look at the connection (one card; signed out, this conversation also waits)
```

`list`, `status` and `request` are reads and an ask: they need no permission. `run` starts a command, so it
asks the user each time unless they allowed that line.

`list` and `status` answer the declared fields only: the id, the label, the state (`signed in`, `signed out` or
`unknown`), the expiry when the tool states one, and when it was last read. What the tool itself printed is
never handed to you.

## The run

- **Two connections of one tool share its config.** The tool runs with this conversation's own HOME, and VibeSpace's own
  status and sign-in runs use the user's HOME: two connections the user declared for the SAME tool read and write that
  tool's one config, so signing in one can change the account the other acts as. A known limit: when the user has two
  connections of one tool, check which account the tool answers as before you act.
- **One ask, at every run.** `run` asks VibeSpace whether this conversation may use the connection NOW; nothing
  is kept between runs. The ask carries the connection's id and nothing of your command: `<cmd…>` never leaves
  this process.
- **No answer, no run.** Only VibeSpace's own answer saying yes starts your command. A refusal, an answer that
  does not come within the call's bound, a VibeSpace it cannot reach, an answer that is not VibeSpace's verdict,
  Connections turned off, a list of connections or of grants VibeSpace cannot read right now: nothing is
  started, and the refusal says by name what to do.
- **Signed out.** When the connection's last reading says it is signed out, `run` refuses `approval_needed`
  before anything starts, and THIS CONVERSATION WAITS for the sign-in: the user has one card about it (none is
  filed when they closed that card in the last ten minutes, or while their own sign-in is running — it shows its
  own card), and once they approve the sign-in this conversation is woken — if it is running on the VibeSpace
  machine then, else at a later status check; a wake refused then (by the spend guard, or with no way in)
  reaches it at its next turn. At most 64 conversations wait on one connection: past that, the oldest leaves
  the list and is not told. A conversation the connection is not granted to is told only that, and never waits.
  `vibespace-connection request <id>` files the same card and waits the same way. A reading that cannot tell
  (`unknown`) never blocks a run.
- **Which names are handed.** Only the names the user DECLARED for the connection, and their values are VibeSpace's own: the values its own environment holds on the VibeSpace machine, not yours. A value that
  reads as a secret (a credential inside a URL, a pasted key under a plain name) is NEVER handed: the run is
  refused `value_held_back`, naming the name and never the value. Nothing was run: ask the user to change the
  connection's declaration (that name, or the value VibeSpace runs with).
- **Your command's world.** `<cmd…>` gets your own environment plus those declared names; nothing else of
  VibeSpace's. Your terminal, its output, its signals and its exit code are yours (SIGTERM, SIGHUP and SIGQUIT
  pass to it; with no terminal, SIGINT too).
- **After a failure.** When the command exits non-zero (not by a signal), ONE report follows, again with the id
  only: VibeSpace reads the sign-in again (at most once a minute per connection; that bound is VibeSpace's own
  memory, so a restart allows one more read). A card goes to the user's For you ONLY where that reading SAYS
  signed out; this conversation then waits for the sign-in and is woken as «Signed out» says above. Where the
  reading cannot tell, nothing is filed — a failed command need not be
  the tool; if you believe the sign-in is the cause, `request` asks the user. If VibeSpace does not answer the
  report, the command says so and your command's exit code stands.
- **A request** (`request <id>`) files or redraws the connection's one card, naming THIS conversation (by
  VibeSpace's own name for it). Where the reading says signed out, this conversation also waits for the sign-in
  (as «Signed out» says above). Otherwise the request starts no wait: where the reading says signed in, a wait
  this conversation had ends (it has its answer); where it cannot tell, a wait it already has stands. A card the
  user closed is not filed again by an
  ask for ten minutes, unless the reading changed; the command then says that no card stands.
- **What VibeSpace keeps.** Each `run` and `request` leaves one line on the user's Connections page: when,
  this conversation (or job), and the verdict (used, refused by its code, requested) — never a word of your
  command. A direct run of the tool leaves no line. Who may use a connection is the user's choice there.

## A Background Work job

Inside a job the command sends the job's own bearer; VibeSpace judges the job's conversation, at every call, no
wider. Refused by name: `owner_not_running` (the conversation is not running: the user resumes it),
`job_not_running` (only a running job may ask), `job_no_owner`.

## A conversation on a paired machine

A connection's tool and its sign-in are on the VibeSpace machine: a conversation running on a paired machine is
refused `connection_hub_only`, whatever the id.

## Refusals

`connections_off` · `store_unreadable` · `grants_unreadable` · `no_such_connection` · `not_granted` ·
`approval_needed` · `value_held_back` · `connection_hub_only` · `session_token_required` · `owner_not_running` ·
`job_not_running` · `job_no_owner` · `unavailable` — each printed as `refused [code] — why`, then `→ what to do`.

## Exit codes

| Code | Meaning |
|---|---|
| your command's | `run`: the command's own exit code (128 + the signal's own number when a signal ended it, whichever signal) |
| 0 | `list`, `status`, `request` answered |
| 1 | refused by name (nothing was run), or a usage error |
| 2 | not inside a VibeSpace conversation or a Background Work job, or a `--call-timeout` it cannot read; nothing was sent |
| 3 | VibeSpace could not be reached, or its answer was not its verdict; nothing was run |
| 124 | VibeSpace did not answer within the call's bound (`--call-timeout 30s`, before `--`); nothing was run |
| 126 / 127 | the command could not be started / was not found |
