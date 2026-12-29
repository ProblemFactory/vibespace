# vibespace-vault — what you can do with the vault, and what you never get

Every credential this VibeSpace stores (API keys, OAuth tokens, mount secrets, channel tokens, app logins, passkeys,
two-step seeds) is sealed under ONE vault key that only the user's **second password** opens. After every restart the
vault is **locked** until the user unlocks it on this instance's page.

**What you never get: a value.** No verb, route or message hands an agent a stored value, a two-step seed or a key —
there is no `vibespace-vault get`, and there never will be. You get a **use** (the hub does the thing with the value)
and a **receipt** (`vr-…`, the same one the user's record carries). **Never ask the user for the second password, and
never try to unlock, set up or change the vault** — those are the user's own doors on the page (an agent is refused
`human_only`). **Everything you print is kept** (the transcript, progress lines, For-you details, messages): never write a
credential into any of them.

```
vibespace-vault [status]            the state: unlocked / LOCKED / not set up
vibespace-vault lock                lock it now (a suspected leak, the end of a sensitive task)
vibespace-vault totp <name>         the CURRENT two-step code of an entry you added (totp add) or the user granted you — never its seed
vibespace-vault totp add <name> --from-file <0600 file> | --stdin
                                    store a two-step seed you hold (the otpauth:// link or the seed) as a two-step entry
vibespace-vault login add <origin> --user <name> --from-file <0600 file> | --stdin [--totp <name>]
                                    store a website login you hold (its password) — vibespace-browser fill <@ref> --vault types it onto that site
vibespace-vault mint <name> [--length 24] [--charset ascii-printable|alnum|digits] [--for <host/service>]
                                    the HUB makes a random secret in YOUR namespace and seals it — you never see it
vibespace-vault put <name> --from-file <0600 file> | --stdin
                                    seal a value you ALREADY have (never on the command line)
vibespace-vault put <name> --file <0600 file>
                                    seal a FILE you already have (an SSH key, a certificate, a kubeconfig — up to 1 MB); a run gets it as a 0600 file
vibespace-vault run [--env NAME=vault://…]… [--file NAME=vault://…|@<template>]… [--stdin vault://…] [--timeout <s>] -- <command…>
                                    run a command with a stored secret you never see
vibespace-vault list                what you may use in a run: your own entries, entries the user opened for runs or granted to you —
                                    each with its name and «what it is:» (its description) — read it before you use one
vibespace-vault describe <vault://…> [--name "<new name>"] [--note "<what it is for>"]
                                    PROPOSE a new name / description for an entry in your list — the user allows it (one card)
vibespace-vault request <vault://…> --for "<purpose>"
                                    ask the user for an entry, with what you will run with it
vibespace-vault request <vault://…> --standing --for "<purpose>" [--host <h>[,<h>…] [--tool <cli>]] [--command "<program> [options] <script>"]
                                    ask ONCE for a STANDING grant — the same as the user setting «Who may use it…» on its row
vibespace-vault request "<what you need>" --purpose "<why>" [--into <row>.<field> | --kind api-key|password|secret] [--name <label>] [--note "<what it is for>"] [--host <h>[,<h>…]]
                                    ask the user to PASTE a secret you do not have — a masked box in their For you tray
                                    (--card-address: also print the card's own address — ONLY for a message you send the user OUTSIDE VibeSpace, NEVER your chat reply)
vibespace-vault request --decrypt <vault://…> --purpose "<why>"
                                    ask the user to DECRYPT a key you may use that needs its passphrase — ONE card where THEY type it
                                    (never you); refused at once, with what to do, when this hub cannot decrypt (no ssh-keygen or no
                                    memory-only folder). Your next turn says decrypted (a run needs no passphrase) or refused.
vibespace-vault request "<what you need>" --purpose "<why>" --kind login --host https://<site>
                                    ask the user for a WEBSITE LOGIN on ONE site — the Vault's own login form on one card
vibespace-vault request "<what you need>" --purpose "<why>" --kind file [--name <label>] [--note "<what it is for>"] [--host <h>[,<h>…]]
                                    ask the user for a FILE you do not have (an SSH key, a certificate, a kubeconfig) — a file box on their card
vibespace-vault request "<what you need>" --purpose "<why>" --kind totp [--name <name>]
                                    ask the user for a TWO-STEP CODE — the Vault's own two-step fields on one card
vibespace-vault uses                your grants (standing ones too), your open requests, your own uses (entry, purpose, when, outcome, receipt)
```

## When a run card goes unanswered

If the user does not answer your run card within its minute, your `vibespace-vault run` is refused `ask_expired` — but the card does **not** disappear. It stays in their For you tray as a *late* card for 24 hours, and if they allow it late, **your next run of that exact command passes once** with no new card (round 23: the pass is for THAT command — a different command, even of the same program, draws its own card); then it is spent — run it again and a fresh card appears. So on `ask_expired`, do not re-file a `vibespace-ask` or nag in chat: do other work and simply run the same command again later — a late allow will let that next run through. A late deny, a lock, or the 24 hours ends it.

If the same command will run many times (a loop over 40 files), the refusal — and a run the user let through once (`# vibespace-vault run: …` on stderr) — names the better road: **ask once for a standing grant** (next section). One card instead of forty.

## When the vault is locked

**When a tool you need says the vault is locked (`vault_locked`), the user has already been told** — VibeSpace notes every
refusal itself, and their For you tray names who was stopped and what (this conversation included), with an Unlock button;
a person unlocks it on this instance's page. Do not ask them to unlock it, do not file a `vibespace-ask` about it and do
not repeat it in chat: wait, or do other work, and try the tool again later. Every vault door says it in the same words:
*the vault is locked — a person unlocks it on this instance's page; the user has already been told (their For you tray
names what is waiting on it) — do not ask them to unlock it or for its password: wait, or do other work, and try again
later.*

A lock — by the user, by an agent's `vibespace-vault lock`, or by the idle timer — **ends at once**: every grant an answer
gave you (once / 8 hours), every request still waiting in For you (withdrawn `vault_locked`), every run card waiting, every
`vibespace-vault run` still running (stopped; you get `vault_locked`), and the user's own window that shows stored values.
Ask again after the unlock.

## Namespaces — what a reference may name

- `vault://<store>/<row>/<field>` — the user's stored secrets that a run may use: storage secrets (a mount's keys) and app
  logins. `vibespace-vault list` prints the ones you may use. Each is **closed for runs until the user opens it** (⚙ System
  ▸ Vault…, the row's «Usable by agent runs» — for every conversation) **or answers your `request`** (for yours alone).
- `vault://agent:<scope>/<name>` — YOUR OWN entries (`mint` / `put`): the scope is this conversation, added by the hub; you
  choose only `<name>` (letters, digits, `.` `_` `-`). **Yours to use with no switch, no grant and no card** — this
  conversation runs with them without asking anyone (it keeps them if it ends and comes back, also under another id: an
  entry then still shows the id it was stored under). Another conversation's own
  entry is yours only when the user shares it with you — for the hosts its row names (`vibespace-vault list` shows it);
  anything else is `use_not_granted`. A run that names a shared entry never draws a card: every other entry in it is judged
  by its own rule, and `run_not_admitted` names the first one that is not admitted, with why.
- **Never referenced by a run**: sign-in and login tokens, machine pairing tokens, channel tokens, passkeys, automation
  keys, the stores' own keys — each has its own door (`entry_has_its_own_door` names it).

## Asking for an entry — `request` and `uses`

When a run answers `entry_not_runnable` (closed) or `use_not_granted`, ask the user — once, with the purpose:

    vibespace-vault request vault://mounts/backup/secretKey --for "upload tonight's backup to the bucket"

That files **one** question in the user's For you tray: «<this conversation> asks to use a stored secret», the entry (its
label and reference) and your purpose in your words (a value pasted into it is «redacted»). **Nothing waits on it** and it
never expires; do other work. A second request for the same entry while one is open answers `request_pending`; after a
Deny, the same entry answers `request_quiet` for 10 minutes. The user answers **Allow once** (your next run with it,
within 8 hours), **For 8 hours** (every run with it for 8 hours) — both ask them for the second password, as opening the
entry does — or **Deny**.
A grant opens the entry for this conversation the way «Usable by agent runs» opens it for everyone: each NEW kind of
command still shows the user its run card first. A lock ends every grant.

`vibespace-vault uses` prints what you hold now and what you did: your live grants (entry, purpose, until), your standing
grants («standing · <scope> · since <when>»), your requests still waiting, and your own uses newest first — entry, purpose,
when, door, outcome, receipt, and «by grant · standing vg-…» when a standing grant let it through. Never a value; never
another conversation's. When the vault's audit could not be read whole just now, the uses section says so in its own words
(never «none»): ask again later.

## Asking ONCE for a standing grant — `request --standing`

When you will use an entry again and again (a script over many files, a deploy you run every hour), ask the user ONCE for
exactly the standing permission they would otherwise configure by hand on the entry's row («Who may use it…»):

    vibespace-vault request vault://app-secrets/tts/apiKey --standing --host api.tts.example --for "call the TTS API for the narration"
    vibespace-vault request vault://app-secrets/tts/apiKey --standing --command "python3 transcribe.py" --for "transcribe the 40 interview segments"

- `--host` — where your commands **connect** with it (a host name or address, e.g. `api.openai.com`, `192.168.1.1`; never «any
  host»). Use it for a tool whose destination VibeSpace reads from the command (curl, gh, ssh, psql …). A **wildcard** host
  (`*.example.com`) is for ONE tool — name it: `--host '*.example.com' --tool curl` (without `--tool` it is refused
  `tool_required`, with this very recipe); the grant then covers that tool only.
- `--command "<program> [options] <script>"` — for a program whose destination VibeSpace **cannot** read: a shell or an
  interpreter running a SCRIPT FILE (`python3 transcribe.py`, `python3 -u transcribe.py`, `node upload.js`, `bash sync.sh`,
  `deno run -A main.ts`, `dotnet app.dll`). Name it as you run it, up to and including the script, from the folder you run it
  in — the hub resolves the program on your PATH and pins every word up to the script plus the script's real path and the
  sha256 of its bytes. What follows the script is free (`part01.mp3`, `part02.mp3` …). Only the options the interpreter's
  pin grammar names are pinned; **inline code or a module run is never pinned** (`-c`, `-e`, `--eval`, `eval`, `-m`, `-r`
  …: `command_not_pinnable` — «write the code to a file and run that»), nor an option the grammar does not know, code on
  stdin, a file that is not that interpreter's script, `bun` / `pwsh` / `cmd`, or a program outside the shell and
  interpreter tables (it may run code its arguments name — run a script through its interpreter, or ask with `--host`).
  A word with a URI scheme is a module the interpreter resolves itself, never a file (`deno run npm:pkg/main.ts`,
  `jsr:`, `file:`, `data:`: `why: 'specifier'`); a shell script is named by its path (`bash ./sync.sh`, not `bash sync.sh`
  — a bare name may be looked up on PATH: `why: 'path-search'`).
  A known tool asks with `--host` (`command_has_hosts`). **If you change the script (or the program, or its options), it
  is a new command** — its next run shows the user a card again.

That files **one** card: «<this conversation> asks for a standing grant on a stored secret» with your purpose, the scope
(«for commands to api.tts.example» / «for the command python3 transcribe.py — VibeSpace cannot see where it sends the
secret; Allow means you trust this command itself») and «until you revoke it». Nothing waits on it. The user answers
**Allow (standing)** (with the second password) or **Deny** (every ask you make for that entry — standing or plain, any
scope — is then quiet for 10 minutes: `request_quiet`; ask once after it, with the scope you want). Their Allow is the
entry's own row: it has no end and a lock does not end it (a locked vault runs nothing; once unlocked, your runs go on with
no card); they see it on the row — «agent 申请 · 11:46» — and ✕ takes it back. The same scope is asked once while open
(`request_pending`); one you already hold answers that you hold it (`already: 'timed'` + its end when what you hold is
time-limited). Each host and each command you hold carries ITS OWN end: a standing grant or a card's «Always» (30 days)
adds the host or command it names and never touches the others; it replaces only the SAME host or command when you hold it
with another end (or its grant ended) — and the user's card says so. If what a card would write changed after the user saw
it, their answer writes nothing: the card is drawn again with the new words (`ask_redrawn`) and they answer again. `list`
and `uses` show it «standing · <scope> · since <when>», each host and command with its own end («hosts a.example (until …),
b.example»). A run outside the scope (another host, another script, another program) still shows its card — and that card's
**«Always (this command)»** (offered where VibeSpace cannot read the destination) writes the same kind of grant from the
user's side.

## What a key is for — its name and description (`--note`, `describe`)

Every entry you may use shows in `vibespace-vault list` with its **name** and **what it is:** — its description. Another
conversation, or you after a compaction, knows a key only by these words, so write them when you CREATE one: `request
"<what>" … --name "acme-api-key" --note "The acme payments sandbox API key (account billing-test): runs the payment tests;
test charges only."`, and `mint` / `put … --note "…"`. Say what it is for — the system, the account or environment, what it
may do; one paragraph, at most 400 characters (a name at most 80); never the value or any part of it (a token's shape is
refused). The user sees your words in the paste box and may change them before pasting — their words win.

To change them LATER — any agent, the one that created it too — propose: `vibespace-vault describe <vault://…> --name "…"
--note "…"`. Nothing changes until the user allows it on ONE card in their For you tray; your next turn says **APPLIED** or
**REFUSED** (then do not propose it again for 10 minutes); a vault lock **WITHDRAWS** it. Only entries in your own `list` can be
named, one proposal per entry at a time (another conversation's waiting one refuses yours — `words_pending`). Rotating a value
(`mint` / `put` of the same name) keeps its name and description; `--note` on an existing name is refused (`words_later`) —
change the words with `describe`. An entry with no description says so in `list` — if you know what it is for, propose one.

## A secret you do not have — `request "<what>"` (the paste box)

Never ask for a password or a key in the chat. Ask the user to paste it into the vault:

    vibespace-vault request "the OpenAI key for the judged rules" --purpose "judge your notification rules" --into llm.apiKey
    vibespace-vault request "the sandbox's admin password" --purpose "log in to the sandbox and reset the demo data" --kind password --name "Sandbox admin"

That files **one** item in the user's For you tray — what you need (your words), what for, and WHERE it goes — with a
masked box, 「存入保险库」 and 「拒绝」. `--into <row>.<field>` names an Integrations card's secret field (`llm.apiKey`,
`dropline.apiKey`, `cloud:browserbase.apiKey` …; VibeSpace uses it there itself); without it the value becomes a NEW vault
entry of `--kind` (api-key · password · secret, default secret) labelled `--name` (default: your words). The CLI answers the
request id; **nothing waits on it** — do other work. At your next turn you read the receipt: **STORED** and where (a field
id, or the entry's `vault://secrets/secret:<id>/secret` — which this conversation may use in `run` for 8 hours: the user's
paste is the grant), **REFUSED** (do not ask again for 10 minutes), or **WITHDRAWN** (the user locked the vault — ask again
once it is unlocked). You never see the value. The same place asked twice while one is open answers the same id; at most 4
open per conversation. `vibespace-vault uses` lists your paste boxes still waiting.

**Name where you will use it** — `--host 192.168.1.1` (host names or addresses, comma-separated, at most 8; never a
wildcard): the request box then tells the user that THIS conversation may use the new entry in commands to those hosts for
**8 hours** (unless they turned that off), and after the paste your receipt says so. Within those 8 hours, a command TOWARD
those hosts runs with no card; a command to ANY OTHER host still shows the user its card, and a vault lock ends the grant.
Name no host and the grant admits nothing — every command shows the user its card. A paste always makes a NEW entry (the same
label gives a new id). If the user turned the setting off, the paste grants nothing: your receipt tells you to `request` the
secret, and the user opens the entry in the Vault window. `vibespace-vault
list` shows an entry you may use as yours «with no card for <hosts>».

## A stored website login that no longer signs in — `request "<what>" --kind login --update <login>`

When a site no longer accepts the password VibeSpace fills for a login you may use, ask the user for its new one — name the login
by the reference you fill with (`web-login:<origin>#<user>`, or the `<site>#<user>` of your `--vault`: the same login):

    vibespace-vault request "the shop's new password" --purpose "the shop refused the sign-in" --kind login --update web-login:https://shop.example.com#alice

- **Say what happened, never a value.** An ask's words — a request's `"<what>"` and `--purpose` (every `--kind`), a run
  request's `--purpose` — are read by VibeSpace's secret belt when you send them. Words it would mark (a word after «password» or
  «passphrase», a `token: …` value, a key-shaped string) file NOTHING: the answer `words_masked` names the part, and you say it
  again without the value — «the shop refused the sign-in», not «the password … is wrong». A `--name` and a `--note` keep their own
  rule: a secret's shape there is refused as `name_secret` / `note_secret`.
- **One card**, whose first line is YOUR claim and purpose («<this conversation> says the stored password for <site> as <user> no
  longer signs in: <purpose>») — VibeSpace has not checked it. The form is the Vault window's own, the site and the user fixed.
- **Its two answers.** The user types the new password (it replaces the stored one; the old one is kept as the previous one),
  or presses «It still works» — then look for another reason the sign-in failed, and do not ask again.
- **Only a login you may use.** Any other name — one you may not use, or none at all — answers ONE sentence: «no web login you may
  use by that name». One open ask a login: when another conversation already asked for it, `login_update_open` — try the login
  again after the user answers. After a refusal the same login is quiet for 10 minutes; a vault lock withdraws it.
- **It stays yours.** The new password changes the login's value only: a login you saved yourself is still yours to fill.
- **Your next turn** reads UPDATED (sign in again with `--vault <login>/password`) or REFUSED — never the password.

## A website login you do not have — `request "<what>" --kind login --host <site>`

On a sign-in page, ask through the vault first and use a takeover last:

    vibespace-vault request "the parts shop login" --purpose "order the replacement parts" --kind login --host https://shop.example.com

**One** card in the user's For you tray. Its first line says who asks, for which site, and that the login is typed only on
that site. Its fields are the Vault window's own 网站登录… form: the site (fixed by your ask), the user name, the password
and an optional two-step code's name.

- **The site.** `--host` is ONE website address: https, or plain http on this machine's localhost only. A bare host
  means https. Anything else is refused by name before any card (`login_site_required`, `login_one_site`,
  `login_bad_origin`). A login has no `--name` or `--note`: its site and its user name it.
- **What lands.** One web login, `web-login:<origin>#<user>`, and nothing else.
- **The tick.** «Let <this conversation> sign in to <site> with it» is ticked unless the user turned
  `vault.requestGrantsRequester` off. With it ticked, this conversation may fill that login, for that account on that
  site, until the user removes it in Vault ▸ Web logins ▸ Use for… — there is no time limit.
- **The receipt** at your next turn says STORED (or UPDATED) for the site.
  - It names the user only when this conversation may sign in with it, and it says how across both standard Chrome and
    custom browser kernels: open `<site>`, run `vibespace-browser snapshot -i`, then fill each field with
    `vibespace-browser fill <@ref> --vault <site>#<user>/user` and `--vault <site>#<user>/password` (plus `/otp` if a
    paired two-step code is asked), and submit the form — VibeSpace never hands you the password.
  - Unticked, it says the user has not allowed it yet. Never ask for the login in the chat.
- **REFUSED and WITHDRAWN** work as for a paste box: do not ask again for 10 minutes after a refusal; after a withdrawal,
  ask again once the vault is unlocked.

## A two-step code you do not have — `request "<what>" --kind totp`

When a CLI, an SSH jump or an API console asks for a two-step code (TOTP) and the vault holds none for it:

    vibespace-vault request "the CI box two-step code" --purpose "sign the release on the CI box" --kind totp --name ci-two-step

**One** card in the user's For you tray. Its first line says who asks and for what. Its fields are the Vault window's own
两步验证… dialog: they paste the site's otpauth link or type its seed, preview the code it makes, and save it.

- **The name.** `--name` proposes one (1–120 letters, digits, «.», «_» or «-» — the Vault's own rule; a bad one is refused
  by name before any card). The user may change it; your receipt names the one stored. A name already in the vault is
  never overwritten — the user picks another. A two-step code has no `--host` or `--note`.
- **What lands.** One two-step entry, `totp:<name>`, and nothing else.
- **The tick.** «Let <this conversation> read its current code — never the seed — while it runs» is ticked unless the user
  turned `vault.requestGrantsRequester` off. With it ticked, this conversation may read the CURRENT code while it runs; a
  restart of this conversation ends it, and the user gives it again in Vault ▸ Two-step codes ▸ Use for….
- **The receipt** at your next turn says STORED, under which name, and whether you may read its code:
  `vibespace-vault totp <name>` answers the current code (never the seed) — type it at once: a code lasts its step
  (30 s for most). Unticked (or this conversation was not running when they saved), it says so: it answers
  `not_granted` until they give it. Never ask for the seed or a code in the chat.
- **REFUSED and WITHDRAWN** work as for a paste box.

## Using a stored secret in a command — `run`

You write a **reference** where the value goes; the hub puts the value into the command it starts for you and hands you
back the output with the value blanked to `[vault:<store>/<row>/<field>]`.

**No card each time** when the user gave this conversation a **standing approval** for the entry and the hosts your command
reaches (the Vault window's «Who may use it…», or their «Always» on an earlier card — `vibespace-vault list` says «with no
card for <hosts>»), or — if they turned it on — when their **policy judge** finds the command inside the policy they wrote
for the entry. The answer then says `by: grant` / `by: policy`. Another host, or a command whose destination cannot be told
(a shell, an interpreter, a config file), still shows them its card.

- **How the value reaches the command** (never its command line — every user of the machine can read that):
  - `--env GH_TOKEN=vault://…` — an environment variable (the usual way: gh, aws, psql's PGPASSWORD, rclone);
  - `--file KEY=vault://…` — a 0600 file, its PATH in `$KEY`; `$VAULT_FILE{KEY}` (or `$VAULT_FILE{<store>/<row>/<field>}`)
    in the command is that path: `ssh -i '$VAULT_FILE{KEY}' host`, `curl -K '$VAULT_FILE{CFG}' https://…`;
  - `--file CFG=@./curl.cfg` — a TEMPLATE you wrote (in the project, the temp folder or ~/Downloads) whose `$VAULT{…}` are
    filled in: `.npmrc`, a kubeconfig, a `my.cnf`, a curl config with a header;
  - `--stdin vault://…` — the value and a newline on stdin (`docker login --password-stdin`, `gh auth login --with-token`).
  Quote `$VAULT_FILE{…}` so your own shell leaves it alone. The file is shredded when the command ends.
- **The run card — the user decides each new command SHAPE**: an urgent For-you card «<this conversation> wants to run a
  command with a stored secret» showing the whole command (references, never values), the program that runs, the secrets
  and how each is given, the hosts, the folder — **Allow once / Always (this command) / Deny** (允许一次 / 总是（这条命令） / 拒绝); a card that names no single command
  offers «Always let this conversation use it (these hosts)» (总是允许这个对话用它（这些主机）) in its place.
  *This shape = the tool + its flags + the hosts + the entries; positional arguments may change.* On a shared (cluster)
  instance every run asks unless the user chose «always»; on their own machine a shape allowed once runs again without
  asking until the vault locks. **Your own entries draw no card** (see «Your own secrets» below); a card that does come
  says who stored each secret and why it asks. «Always» is not offered for a shell, an interpreter, a tool whose destination is unknown,
  or a program an agent could have written. The call waits up to 60 s for the answer.
- **Refused by name, before anything runs**: a reference on the command line (`argv_refused`); a tool that prints,
  transforms, packs, copies or traces what it reads (`cat`, `echo`, `env`, `base64`, `xxd`, `tar`, `openssl`, `cp`, `tee`,
  `strace` …: `tool_prints_secrets`); a wrapper (`sudo`, `xargs`, `timeout`, `nohup` …: `tool_wraps_another`); VibeSpace's
  own CLIs; env names that change what the tool loads or obeys (`LD_PRELOAD`, `NODE_OPTIONS`, `GIT_SSH_COMMAND`, `PATH`, a
  proxy, an interpreter's own startup-code variable — `LUA_INIT`, `PHPRC`, `DOTNET_STARTUP_HOOKS`, `R_PROFILE_USER`,
  `JULIA_DEPOT_PATH`, `PYTHONWARNINGS` …: `env_refused`); a value under 8 bytes (`entry_too_short_to_mask`).
- **It runs on this instance**, in your folder (the project, a git worktree under its `.claude/worktrees/` too; the temp folder or ~/Downloads), 120 s by default
  (`--timeout`, ≤ 600 s), output ≤ 2 MiB; the exit code is the command's. When it ends, anything it left running ends
  too. A remote conversation and `--on` are not here yet (`device_road_later`).
- **The output scrubber replaces the VALUES you injected, never a field by its name, and never cuts the output** (round 21): it blanks each injected value and its common encodings (raw, base64, hex, URL, JSON-escaped, UTF-16, …) to `[vault:<store>/<row>/<field>]` wherever they appear — a JSON field the tool returns that happens to be named `key` / `auth` / `token` is the tool's own data and is left alone (it is not a secret unless its VALUE is one you injected), and the whole output arrives (a value cut off by the 2 MiB bound, a timeout or a lock shows a `[vault:…]` placeholder only over the trailing bytes that could be a half value — clean output at a cut arrives clean, never a dropped byte; round 23).
- **The scrubber is a sieve, not a wall**: the output is scrubbed of the value's common spellings; a command that
  re-encodes it can still show it — the owner sees the whole command before it runs. (The spellings: itself, base64,
  base32, URL-encoded, JSON-, HTML- or backslash-escaped, hex, UTF-16, quoted-printable, coloured or wrapped. A part of a
  value is never blanked; a value under 8 bytes is never used at all.) Never try to get around it — do not write the
  value into a file and read it back, do not transform it, do not send it anywhere the user did not see on the card. Every run is recorded (the command, the secrets it used, what came
  of it — never the value).

## Your own secrets — `mint` and `put`

- **mint `<name>`** — the **hub** generates a random value and seals it as `agent:<this conversation>/<name>`. You get back
  only the name and a `vault://` reference; **you never see the value.** For registering an account, setting a service
  password, generating a token. Pick the charset and length for the target (`--charset ascii-printable|alnum|digits`,
  `--length` 8–256, default 24 printable ASCII). The user can reveal it in ⚙ System ▸ Vault… behind the second password.
  Provenance: *agent minted · never shown.*
- **put `<name>`** — seal a value you **already have** (a key a vendor page handed you). It rides a **0600 file**
  (`--from-file`) or **stdin** (`--stdin`) — **never the command line** (`value_in_argv`). Provenance: *agent stored · the
  agent saw the plaintext* — the copy in this transcript is **not** protected, so rotate the value when you can.
- **put `<name>` `--file <0600 file>`** — seal a FILE you already have: an SSH private key, a certificate or a chain, a
  kubeconfig, a service-account JSON, an app's licence file (up to **1 MB**, any bytes, read as bytes, its name kept). The
  answer names it (name, size, kind) and tells you the copy on your disk is still there — **delete it yourself** (VibeSpace
  never deletes your files). A run gets the file as a **0600 file for that run only**, named `f<slot>-<its name>` (a tool
  that wants its extension gets it): `run --file KEY=vault://agent:<conv>/<name> -- ssh -i '$VAULT_FILE{KEY}' user@host`.
  A file is never an `--env` value, `--stdin`, inside a template or on the command line (`file_needs_file`), and you never
  read it back. A private key that needs its **passphrase** is stored as it is — a command run with it needs that
  passphrase, and VibeSpace never types it. A text value stays text and a file stays a file: a put of the other kind under
  the same name is refused (`is_a_file` / `not_a_file`) — put it under a new name. The output of a run is masked for the
  file in 64-character pieces of its base64 and hex (a small file whole, folded too), every distinct line of 16 bytes or more
  (up to 4 096 lines and 256 KiB of lines; a PEM BEGIN / END line is the format's, not masked) and its whole text trimmed when
  it is short (a token file). **What is not masked:** a line of the file printed in ANOTHER encoding (that line's base64, its
  JSON escape) — the lines as they are, the file's own base64 and hex, and a small file whole in every spelling, are; a line
  SHORTER than 16 bytes of a file over 2 KiB printed alone (a short `.env` line such as `grep DB_PASS .env`); and a
  field you DECODE and print (`jq -r .private_key`, a kubeconfig's base64 `client-key-data`) is no line of the file — do not
  print it. A run carries files of up to **24 KB** in all (every file it names,
  together): a larger one stays in the vault and the run is refused `file_too_large_for_a_run` before any card, the file and
  its line count named — use a smaller file, or ask the user for what you need.

Creating needs no approval (it costs nothing and leaks nothing), and neither does USING your own entry: `run` with it asks
nobody — no switch, no grant, no card (`list` names it «yours»; `request` for it answers that it is yours). After a resume as
a copy, for a value, a two-step code and a login alike: what a conversation stored is used with no card by the next copy a
resume makes of it AND by that conversation itself, opened again; each alone uses what it stores since. A copy that is copied
in its turn hands it on: the newer one uses it, and the one in between, opened again, does not. The ONE question
left is for a **minted** value: a run that sends it to a host other than the one you minted it `--for` (or to any host,
without `--for`) shows the user ONE card naming both hosts; once allowed, that host is asked no more until the vault locks.
A command whose destination cannot be told asks too: a shell, an interpreter, a config file, a routing flag, the project's
own code, a client's shell escape (`psql -c '\! …'`, `psql -f <file>`, `mysql -e 'system …'`) — and a known tool naming no host the vault can read (`curl -s` with no address, `psql` over a service or
`PGSERVICE`, `rclone remote:`, `git push origin`, `kubectl` on its kubeconfig): every tool the vault knows reaches the
network, so «no host read» is not «no host». It asks ONCE per command shape on the user's own machine and EVERY run on a
shared (cluster) instance, unless the user chose «Always (this command)» — or «Always let this conversation use it (these hosts)» on a card that names
no single command (where offered, behind the second password). A host
written without `https://` (`curl api.example.com`), in a connection string (`psql "host=…"`), attached (`-hdb.example.com`)
or in a host list (`postgresql://a,b/db`) is read like any other. So name the host, in the tool itself:
`curl https://<its host>/…`, `psql -h <its host>` — never a script. Every use is still recorded (`uses`), scrubbed and refused
by the same tables.

## A Background Work job that needs a secret — `vibespace-job run … --vault`

A job that runs after this conversation (a bot, a sync, a cron) needs its key at EVERY start — after a crash, after VibeSpace restarts, at each fire. Declare it when you create the job; the hub hands it over each time:

```
vibespace-job run "python3 bot.py" --name tg-bot --keep-up --vault TG_TOKEN=vault://agent:<this conversation>/tg-token
```

- `--vault NAME=vault://…` — up to 8 per job; NAME is upper case (`^[A-Z][A-Z0-9_]{0,63}$`). The job's record and `vibespace-job show` keep the REFERENCE, never the value.
- **Which entries:** your OWN entry (what `put` / `mint` made in this conversation) or a key the user stored for agents (`vault://secrets/secret:<id>/secret`). One you stored before this conversation got another id runs for you, but a NEW job is refused it: store it again first (`put`). A minted value you never saw cannot be put again: a new `mint` makes ANOTHER value, which the service does not know until it is changed there too. Another conversation's entry is refused `use_not_granted`; a sign-in, a pairing, a channel or a store key `entry_not_for_jobs`.
- **Who approves:** a value you PUT (you saw it) needs nobody — the job starts at once. A value the hub MINTED, or a key the user stored, needs the user's approval of THIS job (once per job, never per start): the job waits and ONE card for the job lands in the user's For-you tray, naming the job, every entry it waits for (and those already approved, as standing), its program (its real path, and whether an agent can change it), its folder and its command. Their **Allow** (with their second password, once a card) lets this job use them all at every start — the job starts by itself; their **Deny** refuses the job (`vault_denied`), and none of its entries is asked again for this conversation for 10 minutes (`ask_quiet`). At most 4 of a conversation's jobs wait on cards at once (`too_many_asks`). Removing or stopping a waiting job closes its card; `vibespace-job start` asks again. A scheduled job's approval is the schedule's: every run reads it. If the user takes an approval back (✕ on the entry's Vault row: that entry; ✕ on the job card: all of them) or deletes the entry, the job is stopped at once and you are told (a value it already read cannot be taken back); removing a job, or clearing its content, drops its approval — its next start asks again. Locking the vault stops nothing that runs: only new starts wait.
- **What the CLI says:** a job that waits is never «started» — `run` and `start` print `waiting: … NOT started — <what it waits for and the door>` first (exit 0: the job exists; `show` / `poll` say the same), and a schedule whose fires would wait prints `scheduled: … — but each fire's run WAITS`.
- **How the job reads it:** its env holds only `TG_TOKEN_FD=4` (the first value fd 4, the next 5 …). Read that fd ONCE, early:
  - python: `token = open(int(os.environ["TG_TOKEN_FD"]), "rb").read().decode()`
  - sh: `TOKEN=$(cat <&4)` (the number `$TG_TOKEN_FD` names)
  - node: `const token = require('fs').readFileSync(Number(process.env.TG_TOKEN_FD), 'utf8')`
  A second read is empty, and `/dev/fd/4` cannot be opened (it is a socket) — read the NUMBER. A program that re-execs itself or starts a reloader (Flask / uvicorn `--reload`, a `subprocess` with `close_fds`) does not hand the fd on: read the value first and keep it in memory.
- **Its log, live:** the masker writes every finished line as it comes; at a pause it holds back only the last few characters of an UNFINISHED line that could begin a stored value, until more output or the job's end — end your lines with a newline and the log never lags. Two exceptions: a line holding a stored value split between stdout and stderr stays out of the log until more output or the job's end; and a wrapper that is killed (past the stop's kill step, out of memory, the machine lost) loses what it holds back — the unfinished line's last characters, or up to one window of output if no pause came.
- **Where it never is:** the job's env, its argv, its spec file, the hub's journal, the audit (one `vault-use` line per start: its name, the door `service`, a receipt — `ok` once the job's wrapper took the value, `refused:<why>` when it refused the run before reading it, e.g. `refused:update_window` while VibeSpace updates; a refused start is no use), a card or any answer to you. The job's LOG (it lives in the hub's data folder) is masked by the VALUE (every spelling `run` knows) and by shape before it is written — a job given values is never started without that masker — but the masker is a sieve, not a wall: a value your program prints in a form it does not know can still land in the log. Never print the value.
- **Your program's own side:** in sh, `curl -H "Authorization: Bearer $TOKEN"` puts the value on curl's ARGV (any `ps` shows it) — hand it on stdin or a file the tool reads (`curl -H @-`); an `export` puts it in the env of every child. Where the program keeps it after reading is the program's.
- **Locked:** a start while the vault is locked WAITS — never a failed run, never a park — and starts by itself when a person unlocks it (⚙ System ▸ Vault…); the user's unlock item names the job. Locking the vault does not stop a job that runs.
- **What it does not promise:** this keeps a value from being SHOWN by accident. An agent that changes the program can make it print the value, and a value already given cannot be taken back — to retire a key, rotate it at its provider.
- **Who else can start it:** a conversation that holds CONTROL of the job (the job shared with it, or with its group, with control) can `start` it — and that start hands the approved values to the program, exactly as yours does. Approving a job is approving every start of it, by whoever may start it.
- A job never calls the vault itself: `vibespace-vault run / request / uses` with a job's token answer `job_no_use`.

## A seed or a login you hold — `totp add` and `login add`

**A two-step seed or a website password goes in as ITS KIND — never as a free `put`.** The vault then does the work and you
never need the value again:

- **totp add `<name>`** — the `otpauth://` link or the base32 seed, from a **0600 file** (`--from-file`) or **stdin**
  (`--stdin`), never the command line. It becomes the two-step entry `totp:<name>`, yours: `vibespace-vault totp <name>`
  answers its CURRENT code to this conversation with no grant (another conversation needs the user's word: Vault ▸ Two-step codes ▸ Use for…), also after a
  resume as a copy gave it another id. You never read the seed back. A name already in the vault is refused (`exists` — pick another).
- **login add `<origin>` --user `<name>`** — a website login you were given: its password from a 0600 file or stdin,
  optionally `--totp <name>` (a two-step entry YOU added with `totp add` — another is refused `bad_totp`). It becomes a web-login entry, yours: `vibespace-browser
  fill <@ref> --vault <origin>#<name>/password` types it on your tab (Hub types — VibeSpace never returns the password or the code) with no
  grant, also after your conversation got another id; another conversation needs the user's word: Vault ▸ Web logins ▸ Use for…. A login already kept for that account is never written over
  (`login_exists`).

Both answer the entry's name — never the value. The copy in this transcript is not protected: tell the user to rotate a
password you were handed in the chat when they can.

## Every refusal and the door the user uses

| Code | What it means | The user's door |
|---|---|---|
| `vault_locked` | the vault is locked; the user has already been told | Unlock… at the top of the page (the second password) — wait |
| `vault_not_set_up` | no second password yet — nothing is sealed | ⚙ System ▸ Vault… (set it up) |
| `todos-unread` (503) | For you cannot read its saved list right now: nothing was filed — a paste request (`request "<what>" --purpose …`) and `describe` answer it; `request <vault://…>` (plain or `--standing`) and a run card answer `ask_unfiled` while it lasts. It is read again soon — the CLI says so and exits 1, it does not retry | — ask again once it reads |
| `human_only` | a person's door (unlock, set up, change, show a value, open for runs, answer a card) | the page |
| `entry_not_runnable` | the entry is closed for runs (never one of your own) | the Vault window row's «Usable by agent runs» — or your `request` in For you |
| `use_not_granted` | this conversation may not use it (another conversation's own entry the user has not shared with you for this host, or a grant that ended) | your `request` in For you — for another conversation's entry, only the user's share opens it (its row's «Who may use it…») |
| `owner_unread` (503) | which conversation stored this value, two-step code or login cannot be told just now (VibeSpace is reading its Task Group list again); nothing ran, nothing was filled or saved | — (the same command again in a few minutes; after ten minutes of the same word tell the user, with `vibespace-ask` and in your reply, and go on without it: no wait without an end) |
| `owner_not_shown` (409) | the value, two-step code or login stands under an id this conversation may have had before, and nothing shows that this conversation stored it (its id changed before VibeSpace kept such changes, or too long ago); nothing ran, nothing was filled or saved | a value: store it again (`put`; a new `mint` is another value, to be changed at the service too), or the user shares it with this conversation (its row's «Who may use it…») — a login: the user's «Use for…» on its row (Vault ▸ Web logins ▸ Use for…) — a two-step code, also one that `login add --totp` or a fill of `/otp` was refused for: the user's «Use for…» on the CODE's own row (Vault ▸ Two-step codes ▸ Use for…); then `vibespace-vault totp <name>` answers it, and a login is saved without `--totp` |
| `run_not_admitted` (+ `why`) | a run that names an entry shared with you: each entry is judged by its own rule and the one named is not admitted (a value you minted for another host, or a run whose destination cannot be read; an entry with no standing approval for you — an approval of your request or a pasted one is not read in such a run) — such a run never draws a card | run that entry on its own (it draws its own card), or without the shared entry |
| `entry_has_its_own_door` | a sign-in / pairing / channel token, a passkey, a key | the door the answer names (Channels panel, Accounts…) |
| `entry_unknown` | no such entry (any more) | — (`vibespace-vault list`) |
| `request_pending` · `request_quiet` | you already asked for that entry / the user said no a moment ago (10 minutes) | For you (the open question) |
| `scope_required` · `command_unreadable` · `command_has_hosts` · `standing_bad_host` | a standing request named no scope / a `--command` whose script is missing or over 1 MiB / a known tool (ask `--host`) / not a host | — (fix the words) |
| `command_not_pinnable` (+ `why`) | the `--command` cannot be pinned to what runs: inline code or a module (`-c` / `-e` / `eval` / `-m` …), an option the interpreter's grammar does not name, no script, a file that is not its script, an interpreter with no grammar, a program outside the tables | write the code to a file and ask for «<interpreter> <file>» — or ask with `--host` |
| `tool_required` · `standing_bad_tool` | a wildcard `--host` with no `--tool` / a `--tool` that is not a CLI whose destination VibeSpace reads | add `--tool <the CLI you run>` (curl, gh, aws …) |
| `ask_pending` · `ask_denied` · `ask_expired` · `ask_unfiled` · `ask_changed` | the run card waits / said no / got no answer in 60 s / could not be filed / changed after it was shown — nothing ran | For you (the run card) |
| `not_granted` (totp) | the user has not granted this two-step code to this conversation (a code you added yourself needs no grant) | Vault ▸ Two-step codes ▸ Use for…, on the code's own row |
| `exists` · `login_exists` | `totp add` / `login add`: that name or that account is in the vault already | — (another name; the user deletes) |
| `argv_refused` · `tool_prints_secrets` · `tool_wraps_another` · `env_refused` · `entry_too_short_to_mask` · `cwd_refused` | the run's plan is refused | — (change the command) |
| `job_no_use` | a Background Work job never calls the vault itself | declare its values when you create it: `vibespace-job run … --vault NAME=vault://…` (below) |
| `device_road_later` | a run on a paired machine is not here yet | — |
| `too_many_runs` · `too_many_requests` · `too_many_askers` | too many at once (4 runs, or 8 open requests, per conversation; 32 conversations asking at once) | — (wait) |
| `bad_name` · `value_in_argv` · `bad_length` · `bad_charset` | mint / put's own words | — |
