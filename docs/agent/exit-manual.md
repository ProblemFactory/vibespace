# A paired machine as an exit — `vibespace-exit`

Use this ONLY when a request needs THAT machine's network position (a region, an internal / VPN network,
a fixed source IP) or must run ON that machine (its GPU, its tools, its files). By default you go direct
(this instance's own network). Reach for an exit deliberately, for the one command that needs it.

## Who may (the user decides)

The user opens each paired machine to conversations under "Who can use it" (Remote tab → the machine
row's «Exit: network — … · commands — …» line, or Manage agents → Machines). TWO separate grants per machine:

- **Borrow its network** — `use` / `url`: a SOCKS5 proxy; the tool runs HERE, only its traffic leaves
  from the machine. Proxy-aware TCP only (curl / git / most CLIs honour `ALL_PROXY`); never ICMP, UDP
  is spotty.
- **Run commands on it** — `run`: a command runs ON the machine as its user, up to 30 s. With "ask me
  each time" every command first waits (≤ 60 s) for the user's Allow in their For you tray — ask the
  user in the chat too; a refused or unanswered ask names itself.

`vibespace-exit list` prints what THIS conversation may do on each machine (`network: yes/no ·
commands: yes/ask/no`). A refusal names the grant you lack and that the user can allow it under "Who
can use it" — never another conversation.

**A Background Work job uses exactly what its conversation may** (B-36d1). Inside a job, `vibespace-exit`
sends the job's own `VIBESPACE_JOB_TOKEN`; the hub resolves it to the job's conversation and judges THAT
conversation's grant at every call — a revoke stops the job's next call, and the job's network pair (its
own SOCKS user and password, never the conversation's) is dropped when the grant goes, when the job's run
ends and when the conversation ends. Its runs show in the machine's Commands list as «background job
«name» of <conversation>», and the machine row counts the jobs' uses since VibeSpace started. Refused by
name: `owner_not_running` (the conversation ended or was archived, or came back from a restart as history
only — the user resumes it; idle between turns or waiting out a usage wall counts as running), `job_no_owner`,
`job_not_running`, `job_elsewhere` (a job record tied to a paired machine — jobs run on the VibeSpace
machine), and `ask_needs_person` ("ask me each time" is on: a job cannot wait for an answer —
the user turns the ask off for the conversation, or the conversation runs the command itself). `runs` in a
job lists the job's own runs, and a conversation's own `runs` lists its jobs' runs too (each with its job); a pull
lands under the conversation's project, the temp folder or ~/Downloads. A job whose conversation runs on a paired
machine may do exactly what that conversation may: `run`, and never `use`, `pull` or `push` (refused `remote_session`,
as for the conversation itself).

## The verbs

```
vibespace-exit list                      machines open to THIS conversation
eval "$(vibespace-exit use <machine>)"   export ALL_PROXY / HTTPS_PROXY / HTTP_PROXY for this shell line
vibespace-exit url <machine>             just the socks5h url (for --proxy)
vibespace-exit run <machine> -- <cmd>    run <cmd> ON the machine (≤ 30 s)
vibespace-exit runs [<machine>] [--limit N]   your own recent runs there, newest first
vibespace-exit pull <machine> <remote-path> [<local-path>] [--overwrite]   copy ONE file from the machine to here
vibespace-exit push <local-path> <machine> <remote-path> [--overwrite]     copy ONE file from here to the machine
```

`<machine>` = its id, its exact name or a unique substring of either; omit it when only one machine is
open to you.

## The shell is the MACHINE's (read this before `run`)

`run` hands the machine ONE line; the machine's own agent runs it under the interpreter it has.

**Words or a line (2.369.408).** ONE word after `--` is that line as written — `vibespace-exit run box -- 'ls -la | head'`: the
machine's shell reads its pipe. TWO OR MORE words are an argv and arrive WORD FOR WORD: the hub quotes each once for the
machine's shell, so `vibespace-exit run box -- bash -c 'ls /srv; df -h'` runs exactly `bash`, `-c` and that script (before, the
words were joined with spaces and re-split there — another command ran). An empty word stays a word. On Windows (cmd.exe) the
words are put in cmd.exe's own form — a word with spaces in double quotes, backslashes as typed (`-- powershell -NoProfile
-Command "Get-ChildItem C:\x"` works); a word holding a double quote, `& | < > ^ ( ) % !`, an empty word or a space AND a trailing
backslash cannot pass word for word and is refused by name, nothing runs: write ONE line in cmd.exe's own quoting. A word holding `,` `;`
or `=` is put in double quotes too (cmd's built-ins split on them) — `echo` prints the quotes as typed (`-- echo a=b` prints `"a=b"`);
such a word that ENDS in a backslash (`INSTALLDIR=C:\App\`) passes as it is; `*` and `?` still reach the program, which expands them.


- **Windows** — `cmd.exe /d /s /c "<line>"`. One line only: join steps with `&` or `&&` (a line
  break would be refused by name — `cmd.exe runs one line`). Inner quotes, pipes, `%VAR%` and `^` are
  cmd's own; ONE word after `--` is not re-quoted on the way (two or more words are, as above). PowerShell needs its own call: `powershell -NoProfile
  -Command "…"`. Paths use backslashes or quoted forward slashes as cmd accepts them.
- **macOS / Linux / BSD** — `sh -lc <line>`: a login shell, so the user's PATH applies; multi-line
  commands are fine.

The machine's row (Remote tab) states its platform once it has dialed in. A machine whose agent is
older than this VibeSpace still gets the old `sh -lc` form — on a Windows machine that fails at once
with `sh: not found on that machine`; ask the user to update the agent there (the row's Test connection
does it).

## What comes back, and what is kept

- `run` prints the command's stdout and stderr whole (the machine keeps 1 MiB of stdout / 64 KiB of
  stderr per run — a cut is said) and exits with the command's own exit code; `124` = killed at the
  30 s cap; a recorded line on stderr says `# ran on <machine> — exit N, 1.2 s (recorded)`.
- On Windows a `run` line is at most 8191 characters (cmd.exe's own limit) and ONE line — a longer or
  multi-line command is refused by name before anything runs.
- On Windows the output is decoded per the machine's console code page (GBK on a Chinese system, …)
  unless it is already UTF-8; the reply's `encoding` names the decoding used.
- **A command that could not START is said by name** — `could not start `hostname` on "<machine>" —
  sh: not found on that machine (ENOENT); nothing ran.` — and the CLI exits with the shell's own code:
  `127` not found, `126` not executable. Never a bare "exit 1" for a child that never ran.
- Every run leaves a card in the user's chat ("Machines · <machine>": the exit line, the first lines of
  stderr — else stdout — and "Show output"), the machine's row shows its last run, and the user's
  "Commands…" list on the machine keeps the last 50 runs with the **first 4 KiB of stdout and stderr**
  (the stored heads; credentials inside URLs are cut, and a secret SHAPE — a private-key block, a
  secret-named `KEY=value`, a bearer, a known token prefix, `password <x>` — is kept as `«redacted»`;
  the whole stream still comes back to you). `vibespace-exit runs` prints the same heads for
  YOUR runs only — one line per run (the verdict, the duration, the interpreter, the command) and the
  first line of its output. You never see another conversation's runs.
- A revoke while a command runs cannot stop it (no cancel); the record says access was removed.

## Files: `pull` / `push`

- One regular file per call, under the SAME grant as `run` (and its "ask me each time": the ask shows
  `pull <remote> → <local>`). The machine's agent reads / writes it with its own file operations — no
  shell, so it works the same on Windows; no 30 s cap and no output bound: the bound is the user's
  setting (default 1 GiB; a bigger file is refused `too_big` with both sizes).
- The remote path is absolute in the machine's own spelling (`C:\Users\me\out.zip`, `/home/me/out.zip`;
  `~/…` when its agent expands it). A folder: archive it first with `run` (`tar -czf`, `Compress-Archive`).
- A pull lands at `<local-path>` (default `./<the remote file's name>`; an existing folder takes the
  file inside it) — only under this conversation's project directory, the hub's temp folder (a refusal names it) or ~/Downloads, never in
  ~/.ssh, a `.claude`, a `.git` or VibeSpace's data (`local_path_refused`); a git worktree under the project's
  `.claude/worktrees/` that git itself keeps is the project. An existing file is replaced
  only with `--overwrite` (`exists` otherwise), on either side.
- Every 8 MiB window is checked against the machine's sha256 (an agent older than this checks the
  size: "size verified"); the CLI prints where it landed, the size and the whole sha256. A push needs
  the machine's agent 2.369.205 or later (`device_agent_outdated` says so; pull works with any agent).
- Not resumable: any failure (`hash_mismatch`, `transfer_failed` — a stall, the file changing while it
  is read, your access removed mid-way) keeps NOTHING on the receiving side; run it again.
- A pull's local folder is judged again when the bytes are written and when the file is put in
  place: a folder moved, replaced or removed since you asked is refused (`local_path_refused`, with
  the reason) and never re-made. One pull per local file at a time: a second pull into the same file
  is refused `target_busy` until the first one ends.
- Each transfer is ONE card in the chat and ONE row in the machine's command list (`runs` shows
  `pulled N bytes`). A conversation running on another machine cannot pull (`remote_session`: the local
  path would be the VibeSpace machine's disk).

## Rules

- Never pass tokens or secrets on the command line of a `run`: the whole command is shown to the user
  (the ask, the card, the audit) and kept in the machine's command list.
- Prefer `use` (the tool runs here) when a proxy-aware tool will do; `run` when you need ICMP / UDP /
  the machine's own DNS, tools or files.
- A command carrying Unicode direction controls or invisible characters is refused before it is shown
  (the user must read exactly what runs).
- In the permission modes Plan only and Read only VibeSpace's own tools change nothing: where your program did not
  ask the user about the command or check it itself, `run`, `pull` and `push` are refused by name (`mode_changes_nothing`):
  nothing ran. Tell the user, and go on with what needs no other machine. Where VibeSpace does not know
  your mode, they go as before (an OpenCode terminal started in Plan is one such case): keep to your mode
  yourself there.

## The full teaching behind the session intro's pointer line

Every session's first prompt carries ONE line for this tool and points here (2.369.227 — the first prompt context must leave room for notices and messages). These are the words it used to carry in full:

If a request needs a DIFFERENT machine's network position (a region, an internal/VPN network, a fixed source IP), you can borrow a paired machine's network for that ONE command with `vibespace-exit` (default: go direct — only reach for an exit deliberately):

```sh
vibespace-exit list machines the user enabled as exits
```

```sh
eval "$(vibespace-exit use <machine>)"; curl https://ifconfig.me (borrow its egress via SOCKS for proxy-aware TCP tools)
```

```sh
vibespace-exit run <machine> -- <cmd> run the command ON that machine (ICMP/UDP/its DNS); a file: vibespace-exit pull / push
```

(SOCKS can't carry ping/UDP and needs a proxy-aware tool — when `use` won't work, `run` will. Nothing is available until the user enables a machine as an exit.)
