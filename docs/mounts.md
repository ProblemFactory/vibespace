# Mounts (shared storage — S3, Drive, WebDAV, SFTP, VibeSpace)

The sidebar's **Remote** tab (Storage section) manages rclone-backed mounts of several source types — the shared-storage half of the [collaboration design](design-collaboration.md). **Add mount** picks a type and shows only that type's fields:

| Type | What you provide |
|------|------------------|
| **S3 / MinIO** | endpoint, bucket, prefix, access + secret key |
| **Google Drive** | click **Connect Google Drive** — a guided sign-in, no terminal or token wrangling (advanced users can still paste an `rclone authorize` token) |
| **WebDAV / Nextcloud** | URL, username, password/app-token |
| **SFTP** | ssh host/user/port, remote path, private-key path *or* password |
| **Another VibeSpace** | the other instance's URL + a bridge token (`vsmt_…`) it minted for you |
| **Custom (any rclone backend)** | an rclone backend name (dropbox, b2, azureblob, mega, …) + its config params as `key = value` lines |

All secrets are AES-256-GCM encrypted at rest in `data/mounts.json`; passwords rclone needs obscured are obscured only at mount time (argv is never used).

> **rclone not installed?** Mounts are powered by [rclone](https://rclone.org). If it isn't on the machine, the Storage section shows a one-click **Install rclone** button that downloads the official static binary into `data/bin` (a version we've verified end-to-end) — no terminal, no package manager.

### Connecting Google Drive (no terminal)

Click **Connect Google Drive** in the Add-mount dialog. VibeSpace runs the OAuth handshake for you:
- **Same machine** (VibeSpace and your browser on one computer): a Google sign-in page opens, you approve, and the connection completes on its own.
- **Remote deployment** (VibeSpace on a server): after you approve, the browser tries to reach `127.0.0.1` and shows a "can't connect" page — that's expected. Copy that page's address from the address bar and paste it into the box that appears; VibeSpace finishes the exchange. The Drive token is filled in automatically either way.
- **Account in a different browser**: the dialog also shows the authorization link as a copyable row — copy it into whichever browser holds the Google/Microsoft account, approve there, then paste the failed `127.0.0.1` address back the same way. Any browser can complete the consent.

## One flat list of connections

Storage is a single list of connected places — S3, Google Drive, Nextcloud/WebDAV, SFTP, a folder someone shared, or another VibeSpace. They're all equal; there is no special "my storage" slot. **Connect storage** adds any type (add = connect, one step). Each row is one connection: a green dot when connected, a folder button to browse it in the file explorer, and a disconnect/remove button.

> Team deployments can still set `VIBESPACE_S3_*` — on first boot it's imported once as a normal S3 connection named "My storage" (auto-connected). After that it's just another row you can rename or re-point (its connection settings stay deployment-managed and can't be edited or deleted in-app).

## Submounts (`remote:path`)

Think of it as rclone syntax: the part before the colon is the connection, the part after is a path. **Every storage row can hold submounts** (↳ rows nested under it) — one R2/S3 token, one Google Drive sign-in or one SFTP host backing any number of mounted paths (＋ on the row). Refreshing the parent's token/keys heals every submount under it at once.

- **Bucket-scoped tokens are auto-detected**: some S3/R2 tokens can only access specific buckets and can't open the account root. Mounting such a token at the root would "succeed" and then error on every file. VibeSpace probes first and marks the record **credential-only** — a key icon in place of the status dot, no Connect action — and asks you to add a submount with a specific bucket.
- Bucket names are strict: lowercase letters, digits and hyphens only (`example-prod-data`, not `Example_Prod_Data`). If the token can't access the path you typed, the mount fails immediately with a pointer instead of connecting a dead folder.
- **Google Drive re-authorization**: if Google reports the saved sign-in as expired/revoked (`invalid_grant`), the row's error line and the edit dialog offer **Re-authorize Google Drive…** — the same guided sign-in used when adding a Drive connection, writing the fresh token back into the existing record. If Google no longer accepts the OAuth client itself, the row says that instead: signing in again with the same client changes nothing, so open **Edit** (✎), check the client or choose another, and sign in once.

**Mount point path**: changing a mount's folder is validated **before** anything is touched — VibeSpace creates the new directory first (if the location needs root and passwordless `sudo` is available, it escalates automatically and hands ownership back; otherwise the dialog shows the exact `sudo mkdir`/`chown` commands to run). Only after the new path is ready does the mount move; the old empty folder is swept away automatically (retried past the lazy unmount — a folder with real content is never touched).

**Edit** (✎) exposes every connection field for your own mounts — S3 endpoint/bucket/keys, custom-rclone parameters, WebDAV/SFTP hosts and secrets, Drive token. Every field is **prefilled with its real current value, secrets included** (access/secret keys, OAuth tokens, passwords, bearer tokens, rclone params), so you read and edit them directly; on save only the fields you changed are written (an unchanged secret isn't re-encrypted). For custom-rclone mounts, clearing a parameter's value removes it. Changing the **OAuth client** of a Google Drive or Gmail connection is a re-authorization: a token only works with the client that minted it, so **Save** stores your other changes and then opens **Re-authorize** under the new client — sign in once and the new client and its token are saved together. Until you finish, the connection keeps its current client and sign-in. **Duplicate** (⧉) derives a new standalone mount from an existing connection.

## Sharing a folder from your S3 storage

Any S3 connection that holds your own full credentials shows a **share** button on its row: it mints a down-scoped link for a subfolder (see below). Imported shares and non-S3 connections can't mint (only full-credential S3 can), so they don't show it.

## Mount mechanics

- Mounts live under `VIBESPACE_MOUNT_BASE` (default `~/vibespace-mounts`, the Docker compose sets `/workspace`); each mount can override with a custom absolute path.
- `rclone mount` runs **detached** — mounts survive server restarts (adopted from `/proc/mounts` on boot; anything desired-but-dead is auto-remounted).
- Credentials are AES-256-GCM encrypted at rest in `data/mounts.json` and passed to rclone via child env (never argv).
- Status dots: green = mounted, red = error (hover for the rclone log tail), grey = unmounted. **Open** browses the mount in the file explorer.
- rclone mounts are right for **datasets, artifacts, docs, checkpoints** — not live git working trees or `~/.claude` (no POSIX locking).

### Read/write caching (since 2.110.0)

Every rclone mount runs with `--vfs-cache-mode full`: reads are cached chunk-wise on local disk, writes land locally first and upload in the background (~5s after close). The cache is **persistent per mount** (`data/vfs-cache/<id>`, override the root with `VIBESPACE_VFS_CACHE_DIR`) — a write that hadn't finished uploading when the daemon crashed **resumes uploading after reconnect**, also when the storage's sign-in was renewed or changed in between, as long as it is still the same storage and account. Files VibeSpace cannot tell to be of that storage stay where they are, and the storage's row says how many there are and in which folder. Another remote path opens another part of that cache even where it names the same files (for an SFTP storage with a password as for one with a key file): what still waited under the old path stays there, and the row says it in the same way. Removing a storage deletes its cache with it: the question says first how many files were not uploaded, or that this is not known. A file that waited is written over a newer one of the same name on the storage. Per-mount disk budget: Settings → *Storage mount cache size (GB)* (default 10 GB, applied on the next connect). Caveat: a "saved" file may still be uploading for a few seconds — the object store lags the local view briefly.

### Auto-recovery (since 2.110.0)

A connected mount is **supervised**: if the rclone daemon dies (crash, OOM kill) or the mount starts hanging IO (unreachable backend — it's torn down to protect the server), the health watchdog reconnects it automatically with backoff (1 → 2 → 5 → 10 min cap). The row shows "auto-reconnecting (attempt N)" while it retries. Auth-class failures (revoked share, expired credential) are **not** retried — those need you, and the row keeps the actionable error instead. Only an explicit **Unmount** stops the supervision.

## Mounting YOUR storage on a remote machine (reverse mount)

The opposite direction of everything above: a remote host you registered
(Remote tab → Machines) mounts a folder from THIS instance. Host row → the
folder icon ("share a folder onto this machine") → pick a folder + read-only /
read-write. Active reverse-mounts appear as child rows under the host with an
unmount button.

Transport: with the device agent connected (default since 2.158.0), the remote
reaches this instance **through the device tunnel** — a loopback port on the
remote whose bytes ride the agent link, so it works through NAT with no public
address, VPN, or Tailscale, and survives link drops without remounting. The
`tunnel`/`address` badge on the row shows which path is in use;
`agentd.publicUrl` is only the fallback for hosts without the agent. OS-aware
mounting on the remote: Linux rclone/FUSE, macOS rclone or native
`mount_webdav`, Windows rclone or native `net use`. See docs/device-agent.md.

## Sharing a folder

The **share** button on an S3 connection row mints a **down-scoped credential** for a subfolder, using that connection's own key:

- With `mc` installed (bundled in the Docker image): a permanent MinIO **service account** restricted to that folder — revoke = delete, from the "Shares I created" list.
- Without `mc`: **STS AssumeRole** temporary credentials (≤7 days; the link records the expiry).

The share link (`vibespace-share:v1:…`) **embeds the credential** — treat it like a key: send over company chat, never public channels. Read-only or read-write is your choice at mint time.

## Importing a share

**Import share link** → paste → the folder mounts under the granted mode. Revoked service-account shares stop working immediately; expired STS shares show EXPIRED.

# Remote hosts (same sidebar tab)

The Remote tab's **Hosts** section manages ssh machines that run agent sessions (see [design-collaboration.md](design-collaboration.md)).

- **Add host** — name, user, host, port; auth via your `~/.ssh` keys (default) or a VibeSpace-generated ed25519 key (the public key is shown for `authorized_keys`). The row shows live status after a connectivity test: latency + which tools are already installed (READY / NEEDS SETUP badge).
- **Bootstrap** — a step-progress dialog (Connect → dtach → Node.js → Claude CLI) with an expandable live log; idempotent, installs only what's missing (package manager with passwordless sudo, dtach source build, nvm, Claude native installer).
- **New session on a host** — the New Session dialog has a Host dropdown (both terminal and chat modes are supported — see Remote chat sessions below). The terminal spawn chain is `local dtach → pty-wrapper → ssh -t → remote dtach → login shell → claude`: a network drop or local server restart doesn't kill the remote agent; the local side re-attaches through both dtach layers.
- Remote sessions appear in the main session list **grouped under a `host:` prefix** with a host badge, and the backend-filter popover gains a **Location** section (Local / each host, multi-select).
- **Remote chat sessions**: pick a host + Chat mode — stream-json flows over a clean `ssh -T` pipe (no remote dtach: a pty layer would corrupt the JSON). Trade-off: an ssh drop ends the remote process (transcript survives remotely, resume-able); terminal mode survives drops via remote dtach.
- Shipped since: resuming remotely-discovered stopped sessions (`createSession({resumeId, hostId, cwd})`), live remote discovery in the sidebar's Recent/History host switchers, and remote transcript search/history (the JSONL is pulled into a local cache — see [Session Management](sessions.md#recent--history-on-a-remote-host)). Closing a remote *terminal* window locally detaches it — the agent keeps running under the remote dtach.

## Proxied endpoints (Cloudflare) — signing gotcha

If the S3 endpoint sits behind a CDN/proxy that rewrites the `Accept-Encoding` header (Cloudflare does), an S3 signature that holds that header no longer matches: `SignatureDoesNotMatch`. Which of rclone's requests hold it depends on its version and its flags. Measured on 2026-12-22 with three versions (list, read, small write and stat):

| rclone | permanent keys | temporary (STS) keys |
|---|---|---|
| **1.76.1**, the version VibeSpace installs, with `--s3-sign-accept-encoding=false` (VibeSpace passes it to every rclone that knows it) | served | served |
| 1.76.1 without that flag | refused with V4 signatures, served with V2 signatures | refused |
| 1.69.3, the version VibeSpace installed before (it does not know that flag) | refused with V4, served with V2 | refused |
| 1.65.2 with `--s3-use-accept-encoding-gzip=false` (VibeSpace passes it to every rclone that knows it) | served | served |

The first time it starts after an update, VibeSpace fetches the new version, checks it against the vendor's published checksum, asks it its version, and only then puts it in the old one's place. A machine that cannot fetch it, or on which it does not run, keeps the version it has and works as before. A paired machine that already has VibeSpace's own 1.69.3 copy keeps that copy.

That flag is one more setting of the storage, and rclone keeps the files still waiting to be uploaded in a folder named after its settings. So VibeSpace hands that folder on when it gives the flag for the first time. When the folder cannot be read or renamed at that moment, the storage is connected without the flag, as before, and the next connection tries again. For temporary keys behind such a proxy, a connection without the flag is refused, as it was before the update, and the storage's row says so; connecting it again works once that folder can be read and renamed. A custom rclone storage of the S3 kind that opens a whole account, with no bucket in its path, connects without the flag as long as a folder of an earlier connection stands: VibeSpace cannot tell for certain whose files wait there.

**Going back to an older VibeSpace.** An older version does not open the new folder. Files that still wait in it are not uploaded while the older version runs, and it does not say so. They are taken up again when the newer version runs. Let the uploads finish before going back. An S3 storage that was added on the newer version with permanent keys, behind a proxy that rewrites headers, does not connect there: the newer version has noted that it needs no V2 signature, and the older one goes by that note. Remove it and add it again after going back.

The same holds for the way back up: files saved while the older version ran, and still waiting when the newer one starts again, stay in the folder the older one used. The storage's row says how many there are and where.

Not measured: any other version, a real CDN (the test's own proxy rewrites every request; a real one may leave some alone), a large upload in parts, and V2 with temporary keys.

What VibeSpace does:

- **Permanent keys**: a probe at the mount's start detects a mismatch and falls back to V2 signatures by itself. A storage already served by V2 stays on it.
- **Temporary (STS) shares** work through such a proxy with the version VibeSpace installs. An rclone that does not know the flag above can't serve them there, and V2 is no way out (session tokens require V4): the mount fails with a message that says so. Use a service-account share (`mc` installed on the owner side), or un-proxy the endpoint (grey-cloud the DNS record). Putting an older rclone on the machine is no lasting way out: VibeSpace runs its own copy first when it has one, and raises that copy to the version it installs at its next start.

The probe result is kept per mount together with the version of rclone that gave it. It is asked again only when that version or the storage's server address changes, at the mount's next start.


## Mounting another VibeSpace (the bridge)

Two VibeSpace instances can mount each other's folders over a built-in **WebDAV bridge**, without exposing an S3 bucket or ssh account.

**On the sharing side** — Storage → **Share via bridge**: pick a folder (absolute path on that machine) and RO/RW, and it mints a **scoped mount token** and a `vibespace-mount:v1:…` link. The token:

- is a random 256-bit value, stored **hashed** (a leaked `data/mount-tokens.json` can't be replayed);
- carries its own **root directory** (chroot — path traversal and symlink escapes are rejected server-side) and **ro/rw** flag (ro tokens 403 on every write);
- is listed under **Bridge tokens** and revocable any time (revoke = the mounter loses access immediately).

**On the mounting side** — paste the link into **Import share link** (or **Add mount → Another VibeSpace**). It mounts the shared folder read/write per the token. Under the hood this is a WebDAV mount against the sharing instance's `/dav` endpoint with the token as a Bearer credential, so **any** WebDAV client (rclone, macOS Finder, Windows Explorer, phone file managers) can mount it too — the token is the only credential; `/dav` bypasses the normal cookie login.

The bridge implements the WebDAV subset clients need (OPTIONS, PROPFIND, HEAD, GET with Range, PUT, MKCOL, DELETE, MOVE, COPY); locks aren't implemented (rclone doesn't use them).


## Importing an existing rclone config

If you already have remotes configured with `rclone config` on another machine, **Import rclone config** (Storage footer) takes the whole `rclone.conf` (find it with `rclone config file`): paste it, tick which remotes to bring in, and each becomes a mount. Remotes that wrap another remote (`crypt`, `alias`, `combine`, `union`, `chunker`) are shown greyed — they reference a second remote the simple importer can't resolve; recreate those with the Custom type if needed. All values are encrypted at rest.

## Advanced: custom backends and options

Every mount type accepts an **Extra rclone options** field (`key = value` per line) that's merged into the rclone config — for custom API keys, tuning flags (`chunk_size`, `upload_concurrency`), or provider quirks.

For a backend not in the type list, pick **Custom (any rclone backend)**: give the rclone backend name and its params as `key = value` lines (see [rclone.org/docs](https://rclone.org/docs/) for each backend's keys — e.g. Backblaze `b2` wants `account` + `key`, Dropbox wants `token`). All values are encrypted at rest.

Google Drive can use **your own OAuth client** (Google Cloud project) instead of rclone's shared one. In **Connect storage** the choice **OAuth client** lists the instance's presets first, then your own client, and the built-in one last. Where the instance has one preset, or one named `default`, the built-in client is not offered: VibeSpace signs in with that preset. With no preset your own client is chosen: fill its ID and secret, and the guided Connect flow uses them.

**Why the built-in client comes last.** All rclone users share it, and it will be heavily rate limited from 1 April 2027 (the notice in rclone v1.76.1 and [its maintainer's post](https://forum.rclone.org/t/google-drive-and-google-photos-users-action-required/54005?page=2)). A Google Drive storage that signs in with it says so on its row. To move it: when no file waits to be uploaded, open **Edit** (✎), choose a preset or enter your own client, and sign in again. The new sign-in does not carry files that were still waiting. [How to make your own client](https://rclone.org/drive/#making-your-own-client-id): publish the app there, because Google ends the sign-ins of an app left in **Testing** after a week. A storage that uses a service account never uses the shared client. A Google Photos storage made through **Custom (any rclone backend)** without a `client_id` meets the same limit, and its row does not say so: add `client_id` and `client_secret` to its parameters, with a new token.