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
vibespace-connection request <id>          ask the user to look at the connection (one card; waits for nobody)
```

`list` and `status` answer the declared fields only: the id, the label, the state (`signed in`, `signed out` or
`unknown`), the expiry when the tool states one, and when it was last read. What the tool itself printed is
never handed to you.

## The run

- **One ask, at every run.** `run` asks VibeSpace whether this conversation may use the connection NOW; nothing
  is kept between runs. The ask carries the connection's id and nothing of your command: `<cmd…>` never leaves
  this process.
- **No answer, no run.** A refusal, an answer that does not come within the call's bound, a VibeSpace it cannot
  reach, Connections turned off, a list of connections or of grants VibeSpace cannot read right now: nothing is
  started, and the refusal says by name what to do.
- **Signed out.** When the connection's last reading says it is signed out, `run` refuses `approval_needed`
  before anything starts; `vibespace-connection request <id>` asks the user to sign in. A reading that cannot
  tell (`unknown`) never blocks a run.
- **Your command's world.** `<cmd…>` gets your own environment plus the connection's declared plain names, their
  values as the VibeSpace machine holds them; nothing else of VibeSpace's. Your terminal, its output, its signals
  and its exit code are yours (SIGTERM, SIGHUP and SIGQUIT pass to it; with no terminal, SIGINT too).
- **After a failure.** When the command exits non-zero (not by a signal), ONE report follows, again with the id
  only: VibeSpace reads the sign-in again (at most once a minute per connection); when the reading is not
  «signed in», it files ONE card in the user's For you (a later report redraws that card, never a second) and
  keeps this conversation on the connection's waiting list. Nothing wakes you when it is renewed: check with
  `status`. If VibeSpace does not answer the report, the command says so and your command's exit code stands.
- **A request** (`request <id>`) files or redraws the same one card and adds nobody to the waiting list.

## A Background Work job

Inside a job the command sends the job's own token; VibeSpace judges the job's conversation, at every call, no
wider. Refused by name: `owner_not_running` (the conversation is not running: the user resumes it),
`job_not_running` (only a running job may ask), `job_no_owner`.

## A conversation on a paired machine

A connection's tool and its sign-in are on the VibeSpace machine: a conversation running on a paired machine is
refused `connection_hub_only`.

## Refusals

`connections_off` · `store_unreadable` · `grants_unreadable` · `no_such_connection` · `not_granted` ·
`approval_needed` · `connection_hub_only` · `session_token_required` · `owner_not_running` · `job_not_running` ·
`job_no_owner` · `unavailable` — each printed as `refused [code] — why`, then `→ what to do`.

## Exit codes

| Code | Meaning |
|---|---|
| your command's | `run`: the command's own exit code (128 + the signal's number when a signal ended it) |
| 0 | `list`, `status`, `request` answered |
| 1 | refused by name (nothing was run), or a usage error |
| 2 | not inside a VibeSpace conversation or a Background Work job, or a `--call-timeout` it cannot read; nothing was sent |
| 3 | VibeSpace could not be reached; nothing was run |
| 124 | VibeSpace did not answer within the call's bound (`--call-timeout 30s`, before `--`); nothing was run |
| 126 / 127 | the command could not be started / was not found |
