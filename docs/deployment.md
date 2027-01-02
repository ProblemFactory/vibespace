# Deployment

How to run VibeSpace for a team: password auth + Docker.

## Password authentication

A newly installed VibeSpace has no password. **Each browser needs an access code once**, the first time it opens VibeSpace; after that it stays signed in, as after a password. Give the server a password and browsers sign in with the password instead. Either way everything (pages, APIs, WebSockets, the embedded browser proxy) requires that sign-in.

### The access code

- **On the computer that runs VibeSpace**, open the address that the terminal prints at the start, such as `http://localhost:3456/code#K7QM-3XPD`. It includes the access code. The code leaves the address as soon as the page opens; it is in no log and goes to no other site. Whoever types `localhost` by hand needs the access code like everybody else.
- **In another browser or on another computer**, open VibeSpace by its own address and enter the access code. Small letters and a missing dash are fine.
- **To show the access code again:** `~/.vibespace/local/bin/vibespace code` on the computer that runs VibeSpace, whether it runs in a terminal or as a service. For a container of your own: `docker exec NAME sh -c "~/.vibespace/local/bin/vibespace code"`. In a browser that is signed in: ⚙ → System → **Other browsers…**.
- **To sign out every other browser:** ⚙ → System → Other browsers… → **Sign out other browsers**. They then need a new access code.
- Five wrong codes lock an address for a minute; after fifty from anywhere, a new access code is made.
- A password or single sign-on replaces the access code. Remove the password again, and a new access code is required; the browser that removed it stays signed in.
- Several VibeSpaces on one computer, or behind tunnels to `localhost`, keep their own sign-in in one browser. Keep them on the same version.
- Doors with a key of their own need no access code: paired machines, webhooks, WebDAV, shared pages.
- **A VibeSpace from before access codes** that has no password goes on as it was. It is told so once in For you, where it can set a password or require an access code.
- **Your own gate in front.** If a sign-in of your own stands in front of VibeSpace and you want none here, start it with `VIBESPACE_SIGNIN=open`. Use it only then: without such a gate, whoever reaches the port can read your conversations and run commands on that computer. The start says so in its log.

### A password

**Ways to set the password:**

| Method | How |
|--------|-----|
| In the app | ⚙ menu → **Set password…** (or the onboarding wizard's "Protect this workspace" step, which can also generate a random one) |
| Environment variable | `VIBESPACE_PASSWORD=yourpassword node server.js` |
| Auto-generate (containers) | `VIBESPACE_GENERATE_PASSWORD=1` — first boot generates a random password, prints it to the log, persists it |
| Persisted state | Once set, the scrypt hash lives in `data/auth.json` |

**Behavior:**
- Login sessions are HttpOnly cookies backed by server-side tokens (`data/auth.json`), valid 180 days, surviving server restarts.
- **With no password and no access code** (a VibeSpace from before access codes, or `VIBESPACE_SIGNIN=open`), **VibeSpace opens only by names that no website can use:** its addresses in figures, `localhost`, names without a dot, names that exist only inside a house or an office (`.local`, `.lan`, `.home`, `.internal` and the like), `*.ts.net`, and the machine's own name. A website could point its own name at your machine, and with nobody signing in its page would pass for VibeSpace's own. A name of your own works by itself once you opened VibeSpace by it over https, through a proxy of yours (see the note on reverse proxies below). If you open it by a name of your own over plain http and want no password, tell it so: `VIBESPACE_PUBLIC_URL=https://vibespace.example.com`, or Settings → *This instance's public address*. It is then also the address VibeSpace gives to your machines and puts into links it shares: paired machines may move to it by themselves (Settings → *Move machines to a ws link automatically*; turn that off where a proxy asks for a sign-in of its own, which a machine cannot give). With a password on, every name works.
- Failed logins are rate-limited per IP (5 wrong → 60s lock). The set-password endpoint is rate-limited the same way.
- Unauthenticated WebSocket upgrades are rejected; browser tabs whose token expires bounce to `/login` automatically.
- Sign out from the toolbar ⚙ menu (revokes the token server-side).
- **Changing (or setting) the password in-app logs out every other device** — only the browser that made the change keeps a fresh token. Changing it requires the current password; removing it (⚙ → Change password… → Remove) brings back the access code; on a VibeSpace from before access codes it disables auth entirely.
- **Precedence:** a password set (or removed) in-app is marked user-set and always wins — `VIBESPACE_PASSWORD` / `VIBESPACE_GENERATE_PASSWORD` only apply while the state was never touched from inside the app. Delete `data/auth.json` to reset everything: every browser then needs the access code again.

## HTTPS on the same port (Tailscale)

Browsers give a page at `http://<LAN address or 100.x>:3456` no *secure context*: the microphone, a Mac's desktop sign-in (WebCrypto) and WebAuthn only work at `localhost` or over https. VibeSpace therefore also answers **https on the same port** (`PORT`, 3456 by default) — one listener tells a TLS handshake from plain http by its first byte, so `http://…:3456` keeps working unchanged.

- **Tailscale (automatic):** on a machine in a tailnet, VibeSpace fetches a certificate for `<machine>.<tailnet>.ts.net` with `tailscale cert` at startup and checks hourly (renewing within 14 days of expiry, no restart). Two one-time steps may be needed: turn on **HTTPS Certificates** in the Tailscale admin console → DNS; and if the server's user is not root, `sudo tailscale set --operator=<user>` once. VibeSpace says which one in Settings and once in For you. Then open `https://<machine>.<tailnet>.ts.net:3456`.
- **Your own certificate:** `VIBESPACE_TLS_CERT=/path/fullchain.pem VIBESPACE_TLS_KEY=/path/key.pem PORT=3456 node server.js` (re-read hourly).
- **Off:** Settings → Session → Secure address (https) → Off (`server.https`), or run behind your own https proxy as before (`X-Forwarded-Proto: https` keeps the Secure cookie).

Settings → Session → **Secure address (https)** shows the live address with a Copy button.

## Config export / import

⚙ menu → **Backup & migrate…** (Export tab) produces a single JSON file for backup or migration to another instance (e.g. a freshly provisioned container — the onboarding wizard has an "Import a config file" entry). Pick what to include:

| Section | Contents |
|---------|----------|
| Settings | every customized option, incl. the Customize-UI arrangement/springs/alignment |
| Custom themes | theme editor creations |
| Layouts & desktops | window layouts, virtual desktops, custom grid presets |
| Session metadata | stars, renames, groups, per-session model/effort/permission configs |
| File bookmarks | file-explorer bookmarks |
| Task Groups | 岗位 definitions — objective, backlogs, activity logs, linked folders, context-dir config (dormant legacy checklists carried through) |
| Usage pricing table | per-model rates + per-account discounts from the Usage window's Pricing editor |
| Browser preferences | theme choice, terminal font, language, usage-view account choices (this browser's localStorage) |

**Sensitive items are opt-in and always encrypted** (AES-256-GCM under a passphrase you type at export; the file only reveals *which* sensitive items it contains, not their contents):
- *VibeSpace password* — the scrypt hash; after import the same password logs in (and all other devices are logged out).
- *Claude / Codex CLI credentials* — `~/.claude/.credentials.json` / `~/.codex/auth.json`; the imported instance needs no re-login. Treat a file containing these like an SSH key.
- *Remote hosts* — ssh host records plus any private keys you uploaded in-app (re-keyed under the new instance).
- *Mounts & shares* — mount definitions with their credentials (any type — S3 / Google Drive / WebDAV / SFTP / VibeSpace↔VibeSpace; decrypted from the instance-local key and re-encrypted under your passphrase). S3 share minting is the S3-specific part.
- *Billing accounts* — the multi-account roster: API keys plus each subscription's login credentials (Claude creds dirs / Codex account homes). On import the keys are re-encrypted under the new instance's own store key, the credential dirs are recreated with tight permissions, and the imported subscriptions are immediately logged in — no re-login per account.

**Import** (⚙ → Backup & migrate… → Import tab, or the wizard) shows what the file contains with per-section checkboxes — each selected section *replaces* the corresponding data (billing accounts merge: existing account ids are never overwritten); sensitive items ask for the passphrase. The page reloads after import. Login tokens are never exported.

**Not in the config file** (by design): the per-request usage **ledger** (`data/usage-history/` — can be tens of MB; copy that directory during migration if you want to keep usage analytics history; its SQLite index under `~/.vibespace/db/` is not data — the index rebuilds itself), session status chips and the For-you inbox (runtime state that decays), and regenerable caches. Live sessions don't migrate either — transcripts live in `~/.claude` / `~/.codex`, so move those separately if the new deployment should see old conversations.

> This is a single shared-password model (one workspace = one team). Per-user accounts are part of the collaboration roadmap — see [design-collaboration.md](design-collaboration.md).

**Reverse proxy note:** run behind HTTPS (nginx/caddy) for anything non-localhost. The cookie sets `Secure` automatically when the request arrives as HTTPS (`X-Forwarded-Proto: https` respected). Let the proxy say that the page came over https (nginx: `proxy_set_header X-Forwarded-Proto $scheme;`) and pass the `Host` header as it came (`proxy_set_header Host $http_host;`): without them many browsers show the page and never connect. If the proxy asks for the sign-in and VibeSpace itself has none, those two are also how VibeSpace knows your name for its own: it takes up the first such name when you open the page, and keeps it for 30 days from your last visit (a proxy that writes a name of its own into `Host` has to pass yours on as `X-Forwarded-Host`). For a second name, or with a browser from before 2023, set `VIBESPACE_PUBLIC_URL` to the address you open it by (with such a browser the proxy has to pass `Host` as it came).

## systemd user service (bare-metal Linux)

For a persistent bare-metal install, run VibeSpace as a systemd *user* service —
it runs as your user (the server spawns agent CLIs and reads `~/.claude`), needs
no root, restarts on crash/OOM, and logs to journald:

```bash
./scripts/install-service.sh        # install + enable + start (also enables lingering)
systemctl --user status vibespace
systemctl --user restart vibespace  # after every `npm run build`
journalctl --user -u vibespace -f
./scripts/install-service.sh --uninstall
```

The unit intentionally does not build; build at deploy time and restart. Running
agent sessions survive restarts (dtach owns them, not the server process).

**A launcher of your own** (a system-wide unit, a process manager): an update from
the page (**⚙ → Update VibeSpace…**) restarts the server only where it was told that
something starts it again. The user unit above, `./run.sh` and the Kubernetes pod need
nothing. For any other launcher, give the server `VIBESPACE_SUPERVISED=1` in its
environment; without it the update lands, the server keeps running the version before,
the dialog says so, and you restart it yourself. The plain Docker image below is no such
case: nothing updates inside it (see its notes).

## Docker

```bash
docker compose up -d
docker compose logs | grep password    # the generated workspace password
```

Or manually:

```bash
docker build -t vibespace .
docker run -d -p 3456:3456 \
  -v vibespace-data:/app/data \
  -v vibespace-claude:/home/vibe/.claude \
  -v /path/to/projects:/workspace \
  --name vibespace vibespace
```

**One-time Claude login** (credentials persist in the `vibespace-claude` volume) — either in-product: ⚙ menu → **Log in to Claude** (opens a terminal window with the CLI started; follow its login flow), or from the host:

```bash
docker exec -it vibespace claude    # then /login in the TUI, exit after
```

**Volumes:**

| Mount | Contents |
|-------|----------|
| `/app/data` | Layouts, settings, session metadata/buffers, auth state |
| `/home/vibe/.claude` | Claude credentials + conversation transcripts |
| `/workspace` (convention) | Your projects — bind-mount local dirs, NFS, or an rclone/JuiceFS mount |

**Notes:**
- The container runs as non-root user `vibe` (uid 1000) — required because Claude blocks `bypassPermissions` for root, and it keeps bind-mount ownership sane.
- A restart never updates VibeSpace (since 2.369.397, on any install) — the one thing a restart may still change is the Node runtime it runs on, when the runtime check provisioned a fixed release below the floor (data/runtime/current); in the container `NO_AUTO_UPDATE=1` also turns off the boot's runtime check.
- **Updating:** the image holds no git checkout, so **⚙ → Update VibeSpace…** changes nothing in it. Pull on the host, build the image again and start the container from it (`docker compose up -d --build`). That ends the conversations running in the container; what the volumes hold stays.
- Codex CLI isn't bundled; add `RUN npm install -g @openai/codex` to the Dockerfile if you need Codex sessions.
- Clipboard image paste requires an X display and is unavailable in the container.

## Bare-metal team server

The non-Docker equivalent:

```bash
git clone https://github.com/ProblemFactory/vibespace && cd vibespace
npm install && npm run build
VIBESPACE_PASSWORD=yourpassword PORT=3456 node server.js
```

Put nginx/caddy with TLS in front, point teammates at the URL, share the password.

## Kubernetes fleet: the browser kernel is a plugin the cluster names

On the Kubernetes chart (deploy/helm/vibespace-user, one pod per user) the fleet's custom browser kernel is the plugin `vibespace.custom-browser` plus the kernel archive its `kernel.json` names. Name it ONCE for every pod in the cluster Secret `vibespace-cluster-presets`, key `fleet` (`fleet.json` → `browserEngine {plugin, source {git, ref = a full commit sha}, kernel {url, sha256}, default, preinstall}`; the fleet admin writes it). Each running pod (app ≥ 2.369.383) follows a change within ~2 minutes with no helm upgrade and no restart: the plugin is updated to the new sha with the cluster's `plugin-git` credential and trusted at that sha only; the kernel is downloaded right away (`preinstall`) or at the next browser start; while a browser runs the current kernel the new one waits beside it, and every browser starts on the current one until no browser runs on it. The chart's `customBrowser` values pin ONE release (its override wins); leave them off for the fleet. Full steps: deploy/README.md «The fleet's browser kernel — a plugin the cluster names».
