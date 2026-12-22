# VibeSpace — Kubernetes deployment (one instance per user)

Deploy VibeSpace on any Kubernetes cluster with an RWO StorageClass, an ingress
controller, and (optionally) cert-manager. Each user gets an isolated pod + PVC.

## Layout

- `docker/Dockerfile` + `docker/entrypoint.sh` — the container image. **Pets model**:
  the app is baked as a known-good git checkout at `/opt/vibespace-dist`; the
  entrypoint seeds it into the per-user PVC (`~/vibespace`) on first boot and runs
  from there, so a user can `git pull` to self-update and fork/modify VibeSpace,
  and it all survives pod rebuilds. Persistent per-user customization (apt packages,
  env) goes in `~/.vibespace-init.sh`, replayed each boot. `docker/npmrc` and
  `docker/profile-path.sh` make npm install a program under the home (below).
- `helm/vibespace-user/` — one Helm release = one user (Deployment + PVC + Service
  + Ingress + Secret + optional NetworkPolicy). All values are placeholders.

## Build & push the image

```
docker build -f deploy/docker/Dockerfile --build-arg VIBESPACE_IMAGE_VERSION=<tag> \
  -t <your-registry>/vibespace:<tag> .
docker push <your-registry>/vibespace:<tag>
```

The image carries a base-id stamp: `/usr/share/vibespace/image.json`
(`{version, built, codename}` — `version` is the build argument above) and
`/usr/share/vibespace/base-packages.tsv` (every installed package: name, arch,
version). The build fails by name when `/etc/os-release` has no
`VERSION_CODENAME`, or sudo / visudo / debootstrap / the app-system tarball is
missing (see "App system" below).

## Add a user

```
helm install u-<user> deploy/helm/vibespace-user -n vibespace \
  --set user=<user> --set password=<pw> \
  --set domain=<your-domain> \
  --set storage.className=<your-rwo-sc> \
  --set image.repository=<your-registry>/vibespace --set image.tag=<tag>
```

The user reaches `https://<user>.<domain>`. TLS: set `ingress.wildcardCertSecret`
to a pre-issued `*.<domain>` wildcard secret (recommended — a wildcard needs a
DNS-01 issuer), or `ingress.clusterIssuer` for a cert-manager per-host cert.

## Clerk SSO (optional)

Set `clerk.publishableKey` + `clerk.allowedEmails` to put an instance behind
Clerk sign-in (password auth still works alongside; with no password set, Clerk
alone enables auth). `allowedEmails` is a comma list — `@example.com` entries
allow a whole domain; an EMPTY list rejects everyone, so each per-user instance
must name its owner. One-time Clerk dashboard step: the session token must
carry an email claim — add `{"email": "{{user.primary_email_address}}"}` under
**Sessions → Customize session token** (or create a JWT template named
`vibespace` with that claim; the login page tries the template first). The
server verifies tokens against Clerk's JWKS (derived from the publishable key)
— no Clerk secret key is needed anywhere.

## Fleet telemetry (optional)

Point every instance's `telemetry.forwardUrl` at
`https://<collector-host>/api/telemetry/ingest` with a shared
`telemetry.forwardToken`; give ONE instance the same token as
`telemetry.ingestToken` — that instance becomes the collector and its
⚙ → Diagnostics report gains a per-instance **Fleet** section. Batches carry
anonymous instance ids and error names/stacks/metrics only, never content.
The same target also receives every agent feedback report filed on the instance
(`vibespace-feedback` — an agent's own words about VibeSpace, with its
conversation and Task Group names), and the instance pulls the collector's
«handled in» marks back every 6 h; the collector lists the reports in
⚙ System ▸ Agent feedback… with the instance's name.

### The feedback relay

When the collector is not a VibeSpace instance (a small app that takes
telemetry only), its host answers 404 at the feedback paths: every instance
keeps its reports and asks again once a day. A relay on that host may hand the
reports on to the maintainers' hub. What it owes:

- Two paths and methods, nothing else: `POST /api/feedback/forward` and
  `GET /api/feedback/forward/marks` (its query string `?since=…` too).
- To the hub, unchanged: the headers `Authorization`,
  `X-VibeSpace-Feedback-Origin` and `Content-Type`, and the body (up to 64 KB).
  `X-VibeSpace-Feedback-Origin` names the instance: without it the hub refuses
  every report.
  A body or a `Content-Type` lost on the way is refused too (`body_bad`).
- Back to the instance, unchanged: the status, the JSON body and the header
  `X-VibeSpace-Version`. An instance lets a report go only on the hub's own
  answer; a page or an answer of the relay's own keeps the report.
- When the relay cannot reach the hub: 502, 503 or 504 within 10 seconds. An
  instance then tries again within the hour. 404, 405 and 501 stop it for a day
  at once; 401, a page and a redirect do after they came again and again.
- No sign-in layer and no redirect over the two paths: the bearer token is the
  credential, and an instance follows no redirect.
- The maintainers' hub holds the same shared token as its
  `VIBESPACE_TELEMETRY_INGEST_TOKEN`. That token also opens
  `/api/telemetry/ingest` there: the relay carries the two feedback paths only.
- The relay opens ONLY after both paths were tried through it from ONE
  instance: a report filed there is on the maintainers' hub once, and a mark
  made on the hub came back to it.
- After it opens, an instance that had stopped asks again within a day.
- An instance older than the release that brought this section judges an answer
  by its status alone. On a road that answers with a page it can lose reports:
  update the instances first.

The hub's log says what the forward path took and what both paths refused
(`[feedback] the forward door…`), at most two lines an hour for one origin or one
refusal.

## Notes

- **Home volume ownership**: the pod sets `fsGroup: 1000` so the non-root `vibe`
  user (uid 1000) can write the freshly-provisioned RWO volume.
- **No cluster credentials in the pod** (`automountServiceAccountToken: false`).
- **No hostname env**: VibeSpace is origin-relative; the only per-instance env is
  `VIBESPACE_PASSWORD`. Hostname lives only in the Ingress.
- **Updates**: app updates = `git pull` in the PVC (no pod rebuild, sessions
  survive); base-image updates = a rolling image bump (rebuilds the pod).
- **Agent CLIs at a rebuild**: the image holds Claude Code and Codex as npm had
  them on the day it was built. The pod's start puts a Claude Code copy into the
  home when none is there, and that copy stays. Codex has none until the person
  presses «Install persistent copy» or «Update» on its row in Manage agents: both
  put it into the home (an Update installs nothing where the newest runs
  already). A copy in the home wins over the image's, also when the image's is
  newer; the row then says so. Codex's gets no newer by itself; Claude Code's
  updates itself. To
  follow the image again: `npm uninstall -g @openai/codex`, then a new shell. A
  terminal that already ran the program keeps the place it remembers until a new
  shell (or `hash -r`). With less than 1 GiB free in the home, and on an
  image built before `docker/npmrc`, an Update goes into the image's folder, and
  a rebuild brings the old version back.
- **What npm installs stays**: `npm install -g` puts a program into `~/.local`,
  whoever runs it (a person or an agent), and `~/.local/bin` stands first on the
  path. That holds for the browser driver too: a copy installed that way stands
  before the image's pinned one, and a rebuild no longer heals a wrong one. The
  browser command says so when its version is another; `npm uninstall -g
  agent-browser` brings the pinned one back. Three things differ from before:
  `npm ls -g` and `npm update -g` see the home's programs only (the image's:
  `--prefix /usr/local`); `npm install -g @anthropic-ai/claude-code` is refused (EEXIST)
  where the home holds Claude Code's own installer's copy, with everything else
  named on that line (a `~/.vibespace-init.sh` that holds it needs that name
  taken out); and the machine's npm settings are read from
  `/usr/local/etc/npmrc` also by a person with a prefix of their own.
  Root keeps the image's folder, which ends with the container: `sudo npm`, a
  `kubectl exec`, an image built from this one. To install into the home from a
  `kubectl exec`: `runuser -l <name> -c 'npm install -g …'`.
- **`npx <a program of the image>`** runs the project's own copy, then the
  home's, then the image's: npx NAME runs the copy npm or the image installed; a
  start script of another tool is run by its own name. npm's own npx would not
  look into the image's folder, and would fetch the registry's package of that
  name: «codex» there is another project (a static site generator), not OpenAI's.
  So the image puts a small file in front of it (`docker/npx-image.js`), and the
  build asks it for every npm program of the image. It does not cover
  `npm exec codex`, a version in the name (`npx codex@latest`: always the
  registry's), nor an npm or a node a person installs over the image's (nvm,
  `npm install -g npm`): call the program by its own name there, or name the
  package: `npx @openai/codex`.
- **NetworkPolicy**: `networkPolicy.enabled` + `allowedInternalCidrs` lock down an
  agent container's egress (needs a NetworkPolicy-enforcing CNI). Off by default.
  `networkPolicy.ingress` is its own switch for what may reach the pod: «The entry policy» below.

Deployment-specific values (your domain, registry, storage class, issuer,
allow-listed CIDRs) belong in a private values file, not in this repo.

## Disk and eviction — ephemeral storage and priority

Everything an instance writes OUTSIDE its home PVC is the pod's **ephemeral
storage**, on the node's own disk: the container's writable layer (`/tmp` —
the image sets no `TMPDIR`, so agent-browser profiles, downloads and build
scratch land there; apt packages replayed by `~/.vibespace-init.sh`) and the
container's log. When a node's disk fills, the kubelet evicts pods in this
order:

1. pods whose ephemeral-storage usage is **over their request** — a pod with
   no request (= 0) is over it from its first byte;
2. among those, the **lowest priority** first;
3. then the one furthest over its request.

A chart that declares no request therefore puts every instance at the head of
that queue — ahead of the pod actually filling the disk, if that one declared
a request and a higher priority. So the chart declares, per pod
(`resources` in values.yaml):

| value | default | why |
|---|---|---|
| `resources.requests.ephemeral-storage` | `2Gi` | above what an instance writes there — a fleet of 17 measured on 2026-10-15: median 0, p90 8 MiB, all but one ≤ 59 MiB; the scheduler reserves it on the node |
| `resources.limits.ephemeral-storage` | `20Gi` | 2.4× the largest instance measured (8.3 GiB), so none is evicted by its own limit; one that writes more is evicted ALONE (its running conversations end and come back stopped, the home PVC is untouched) instead of filling the node for every user |

An instance ALREADY over the request — that fleet's 8.3 GiB one (browser
profiles, tmp files and caches in `/tmp`) — still ranks among the pods over
theirs in step 1: give that release a larger request in its upgrade (e.g.
`resources.requests.ephemeral-storage=10Gi`); the priority class orders that
group (step 2). Change either key per release the same way, or drop one with
`=null`. A private values file that names `resources` without these keys
keeps them (helm merges nested maps).

**Priority.** `priorityClassName` stays empty (the cluster's default, usually
0 — the first thing anything else preempts or evicts). Give the fleet a class
ABOVE your batch / CI work and with `preemptionPolicy: Never`, so it outranks
that work for a slot without ever evicting anything itself; the same class
keeps an instance behind that work in step 2 above. Create it once per
cluster (pick a value above your batch classes; ≥ 1000000000 is reserved for
the system):

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: vibespace-interactive
value: 100000
preemptionPolicy: Never
globalDefault: false
description: "Interactive VibeSpace workspaces: above batch work, never preempts."
```

### Rolling it out to existing releases

`helm upgrade --reuse-values` keeps the values the release was installed with
— its old chart's defaults included — so it never picks up a default added to
values.yaml later. The new keys need `--set` (not a values file: the chart's
values.yaml or a fleet-wide file laid over an older release also changes
everything else added since that release was installed):

```
helm upgrade u-<user> deploy/helm/vibespace-user -n vibespace --reuse-values \
  --set resources.requests.ephemeral-storage=2Gi \
  --set resources.limits.ephemeral-storage=20Gi \
  --set priorityClassName=vibespace-interactive
```

(the last line only once the class exists). `--reset-then-reuse-values` (helm
≥ 3.14) would pick the defaults up by itself, but with every other default
added since that release's chart — use it only after a render diff.

- **Each upgrade that changes the pod template recreates the pod** (this
  chart's does; strategy `Recreate`, one RWO volume): the pod goes down once,
  and EVERY RUNNING CONVERSATION IN IT ENDS — each comes back stopped, to be
  resumed; the home PVC stays. Ride the next
  planned roll (an image bump), or tell the user first.
- **Dry-run first**: `--dry-run` prints the manifest. For a release whose
  chart is otherwise current, its Deployment differs from
  `helm get manifest u-<user>` only in the two `ephemeral-storage` lines (and
  `priorityClassName`); anything else in the diff is an older chart's change
  arriving with it — read it before you roll.
- **The probes (B-b1f7)**: applying this chart CHANGES THE POD TEMPLATE, so
  each pod goes down once at the rollout (`Recreate`) and every running
  conversation in it ends and comes back stopped, to be resumed — say so to
  its user first. From this chart on, the dry-run diff also shows a
  `startupProbe`, both `initialDelaySeconds` gone and the liveness
  `failureThreshold` 10 → 31 (a kill only after 15 min of failure; a held hub
  leaves the load balancer instead), readiness stating `failureThreshold: 3`
  (the Kubernetes default: no change) and the new comment block above them. `--reuse-values` needs no `--set` for them
  (the template's defaults equal values.yaml's), and the render refuses any
  probe number under 1, a window of 600 s or less, a liveness under the startup
  budget and a timeout over its period. A boot may take up to 15 min before
  its first answer, past the Deployment's default progress deadline (600 s):
  `kubectl rollout status` can report a slow boot as failed while the pod is
  still starting — read the pod, not the deadline. `helm upgrade --wait` gives
  up at its own `--timeout` (5m by default): pass `--timeout 16m`, and never
  `--atomic` (its rollback recreates the pod — the booting hub and every
  conversation it was resuming — and brings back the old liveness).
  Whether the cluster's ingress keeps a live connection open when readiness
  takes a pod out was NOT measured (that is today's behaviour, unchanged here).
- **Check the Deployment, not the helm values** (they drift):
  `kubectl -n vibespace get deploy vibespace-<user> -o jsonpath='{.spec.template.spec.containers[0].resources}'`.

## Company presets — OAuth clients and integration keys (optional)

Some integrations need a credential a user would otherwise have to obtain
themselves: the Google OAuth client Drive and Gmail sign in with, a Lark app's
id/secret, a browser key. The cluster supplies these as COMPANY PRESETS; each
instance shows where its presets come from in ⚙ → Integrations & keys, and
**a user's own key always wins** over a preset.

### Add or rotate a company OAuth client: edit ONE Secret

Every user's pod mounts the namespace-wide Secret `vibespace-cluster-presets`
(read-only, at `/etc/vibespace/presets`). Create it once, and use the SAME
command to add, rotate or remove a client later — **every instance picks the
change up within ~2 min, with no helm upgrade and no restart**:

```
kubectl -n vibespace create secret generic vibespace-cluster-presets \
  --from-file=gdriveClients=gdrive-clients.json \
  --from-file=integrations=integrations.json \
  --from-file=fleet=fleet.json \
  --dry-run=client -o yaml | kubectl apply -f -
```

Every key is optional (omit a `--from-file` you do not use). The files hold
the same JSON the chart always took:

| Secret key | File shape | Read by |
|---|---|---|
| `gdriveClients` | `[{key, label, clientId, clientSecret, clientType?, relayUrl?, instanceAddress?}, …]` — Google OAuth clients (Drive mounts, Gmail mounts and Gmail channel accounts). Name the one channels should default to `channels` when you provide more than one. Optional facts a Gmail sign-in reads: `"clientType": "web"` or `"desktop"` (which kind of Google client it is), `"relayUrl"` (its relay page), `"instanceAddress": "listed"` (the client lists every instance's own `https://<host>/api/channels/oauth/cb/gmail`) | `src/mounts.js` (`drivePresets`) |
| `integrations` | `[{id, key?, label?, values: {…}}, …]` — one entry per registry row id (`src/integration-registry.js`); `values` keys are that row's field keys | `src/server/integration-store.js` |
| `fleet` | `{"relayUrl": "https://admin.<domain>/relay/"}` — the fleet's sign-in relay page (below, "One sign-in redirect per vendor app") | `src/server/integration-store.js` (`fleetRelayUrl`) |

How it works: Kubernetes updates a mounted Secret in place by atomically
swapping the volume's `..data` link (within the kubelet's sync period — 1 min
by default — plus its watch delay); the server watches the directory
(`src/server/cluster-presets.js`), re-reads it once, re-applies the presets
live (the Integrations window, the storage and channel sign-in dialogs, every
consumer's next request) and logs ONE line naming which keys were added,
removed or rotated — never a value. A file that cannot be parsed keeps the
previous presets in effect and is reported (log + the Integrations window);
it never takes the instance down. A mount stores a preset's KEY, so a
rotated secret reaches every mount (a running rclone mount at its next
remount) and a withdrawn key is reported by name, never silently replaced by
another client. A Google Drive or Gmail mount also keeps the OAuth client its
token was minted under (a Google refresh token answers to no other): when a
DIFFERENT client is put under the same key, or the key is withdrawn, the mount
goes on refreshing with its own client and the hub's log says so once per
mount it mounts or checks. A mount set up before this, or from a pasted token,
learns its client at its first successful refresh. Before you delete a replaced
client at Google, re-authorize each Drive and Gmail mount set up under that key
(the log names the ones it has met), or it stops at its next refresh.

### A new user inherits them; per-user blocks are overrides

A new user's release needs no preset block at all — the pod mounts the
cluster Secret. A release MAY carry its own `presets.override`
(`{gdriveClients: [...], integrations: [...]}`) — or, as before, the legacy
`gdrive.clients` / `integrations:` blocks, which now mean the same thing. The
override is layered over the cluster Secret **per key**: an entry whose key
the cluster also names replaces it for that user; the cluster's other entries
stay. The override lives in the release's override Secret
(`vibespace-<user>-preset-override`, owned by the chart) and is projected next
to the cluster's; changing it is a helm upgrade that touches only that Secret,
so the pod does not roll and the instance picks it up live. A key you drop
from the values leaves that Secret on the same upgrade.

Chart values: `presets.volume` (default `true`), `presets.clusterSecret`
(default `vibespace-cluster-presets`), `presets.mountPath` (default
`/etc/vibespace/presets`), `presets.override`, `presets.relayUrl` (this
release's own relay page — the override's `fleet` key). Both projected sources are
`optional`: a missing Secret or key projects nothing (the instance then says
"Company presets: none — ask your admin"), never a pod that cannot start.

### Migrating an existing release (one roll, the last)

A release installed before this chart keeps its env (`VIBESPACE_GDRIVE_CLIENTS`
/ `VIBESPACE_INTEGRATIONS`, read at boot) until its next `helm upgrade`, which
switches it to the volume: the env goes, the volume comes — that roll is the
last one a preset change ever needs. Before it, check the VibeSpace version
INSIDE the pod (a helm upgrade does not update the app in the PVC): an app
older than 2.369.200 reads no presets directory, so either let the user
update first or keep `presets.volume=false` (the env form, rendered exactly as
before) until it does. The pod's entrypoint says it on every start (a
`WARNING: company presets are mounted at … but this VibeSpace (…) predates the
presets reader` line in the pod log) until the checkout carries the reader —
⚙ → Update VibeSpace… (scripts/update.sh) brings it — a pod never pulls at boot (NO_AUTO_UPDATE=1 in the image). Create `vibespace-cluster-presets` first so the
switched instances have the company's clients from their first boot.

**Drop the blocks the cluster Secret now carries.** After the switch a
release's legacy `gdrive.clients` / `integrations:` blocks are its per-key
override: an entry whose key the cluster Secret also names keeps replacing
it, so a later rotation in the cluster Secret never reaches that user. When
a block equals the cluster's, drop it in the same upgrade
(`--set gdrive.clients=null --set integrations=null`, or empty lists in the
values file) and keep only the entries that really differ for that user.

**A release switched with an older chart (before 2.369.203)** kept its
override in the release's own Secret, written through `stringData`, and a
helm upgrade never removes a `stringData` key from the stored Secret — a
dropped block stays there. Upgrading to this chart stops projecting it (the
override moves to its own Secret; this upgrade rolls the pod once), but the
stale credential copy stays in the release Secret: list its key names and
remove the leftover `gdriveClients` / `integrations` keys (only on the volume
form — under `presets.volume=false` the env reads them):

```
kubectl -n vibespace get secret vibespace-<user> \
  -o go-template='{{range $k, $v := .data}}{{$k}}{{"\n"}}{{end}}'
kubectl -n vibespace patch secret vibespace-<user> --type=json \
  -p '[{"op":"remove","path":"/data/gdriveClients"}]'
kubectl -n vibespace patch secret vibespace-<user> --type=json \
  -p '[{"op":"remove","path":"/data/integrations"}]'
```

(`patch` refuses a key that is not there — harmless.) The instance follows
within ~2 min; its Company presets line then says the entries come from the
cluster.

### Rules

- **Never `value:`, always a Secret** — the chart keeps every credential in a
  Secret (the projected volume, or `secretKeyRef` in the env form). A
  `value:` prints the credential in `kubectl get deploy -o yaml`.
- **Self-hosting without Kubernetes**: point `VIBESPACE_PRESETS_DIR` at a
  local directory holding `integrations.json` / `gdrive-clients.json` /
  `fleet.json` (and `override/…`), or keep the env: `VIBESPACE_GDRIVE_CLIENTS`,
  `VIBESPACE_INTEGRATIONS`, and the single-field form
  `VIBESPACE_INTEGRATION_<ID>_<FIELD>` (id and field upper-cased, `-` → `_`,
  e.g. `VIBESPACE_INTEGRATION_LARK_APPSECRET`) for docker-compose. The
  directory wins for a kind it holds a file for; the env is the fallback.
  When the JSON form and the single-field form both name the same row, **the
  JSON form wins** and the server says so once.
- **A renamed row keeps its old spellings working** (2.369.272): the language
  model key — the LLM plugin's — is the row `llm`: `VIBESPACE_INTEGRATION_LLM_PROVIDER`,
  `VIBESPACE_INTEGRATION_LLM_APIKEY` and `VIBESPACE_INTEGRATION_LLM_MODEL` (the
  model the cluster chose; the plugin's «Judging model» row defaults to it while
  the cluster's key is in use), or an entry `{"id": "llm", …}` in
  `integrations.json` / `VIBESPACE_INTEGRATIONS`. The pre-rename spellings —
  `VIBESPACE_INTEGRATION_DECISION_API_*` and `{"id": "decision-api", …}` — are
  still read when the new ones say nothing; when both are set the new ones win
  (the server says so once). Move a preset to the new names at its next change.
- **A mistyped block never takes the instance down**: it is logged
  (`[presets] … could not be read` / `[integrations] … unparseable`) and the
  previous presets (or none) stay in effect.
- **Which rows suit a company preset**: register-once, everyone-may-use
  credentials (a Lark app — same tenant only; a Google OAuth client). **Not**
  per-seat keys (a cloud browser's API key): one cluster key there means the
  cluster pays for every user, and users share the vendor's concurrent-session
  cap.
- **Who can read them**: the files are readable by the instance's own user —
  the same exposure the env had. Agent sessions get a sanitized environment
  (no `VIBESPACE_*` but their own), but run as that user.

Values are never copied into the instance's `data/`, so rotating the Secret
rotates every consumer on every instance; a withdrawn default leaves the row
answering "not configured" with the reason, never serving a stale value.

### One sign-in redirect per vendor app — the relay page

A Lark app, a Slack app or a Google OAuth client lists the addresses a sign-in
may come back to. Never list one per pod: every pod's sign-in under a company
app rides ONE relay page, which sends the browser back to the pod it started
from.

**The relay page is a company preset — ONE road, the same Secret as the
clients.** Put it in the cluster Secret's `fleet` key (`fleet.json`, the
table above):

```bash
echo '{"relayUrl": "https://admin.<domain>/relay/"}' > fleet.json
kubectl -n vibespace create secret generic vibespace-cluster-presets \
  --from-file=gdriveClients=gdrive-clients.json \
  --from-file=integrations=integrations.json \
  --from-file=fleet=fleet.json \
  --dry-run=client -o yaml | kubectl apply -f -
```

**A relay change is a Secret patch; every running pod follows within a
minute — no helm upgrade, no restart.** The server logs
`[presets] changed (…): relay page changed (now https://…/relay/)`.

- Until 2.369.347 it was a chart value rendered as the env
  `VIBESPACE_OAUTH_RELAY_URL` (`oauthRelayUrl`), which changes only when a pod
  restarts — while the client rows beside it changed live. A pod that was
  never restarted got the new Google clients and no relay page, so its sign-in
  came back to its own address and Google answered `redirect_uri_mismatch`
  (2026-10-23). The env is read ONE more release as a fallback when the
  presets name no relay page (the server says
  `VIBESPACE_OAUTH_RELAY_URL is read for the last time: move it to the presets' fleet.json (the chart does)`
  at boot), then not at all.
- The chart no longer renders the env. `presets.relayUrl` (one release's own
  page) renders into that release's override Secret as `fleet`
  (`override/fleet.json`, which wins over the cluster's, like the rows) — a
  Secret-only upgrade, the pod does not roll. The old `oauthRelayUrl` is still
  rendered the same way for one release (a values file or `--reuse-values`
  from the 2.369.344 chart keeps working) and the install / upgrade NOTES say
  to move it. The FIRST upgrade onto this chart rolls the pod once (the
  projected volume gains the `fleet.json` items, the env line goes); after it,
  a relay change never does. With `presets.volume=false` no relay page reaches
  the pod (the NOTES say so). An app older than 2.369.348 reads only the env,
  which this chart no longer renders: upgrade the chart once that release is
  out (each instance's ⚙ → Update VibeSpace… brings it — a pod never pulls at boot), or keep a `relayUrl` on the
  company's preset entries until then — a preset's own page wins anyway.
- `"relayUrl": ""` in an override = that release has no relay page.
- The fleet admin (vibespace-admin ≥ 2.11.0) serves the page at `/relay/`,
  allowing the fleet's domain; any https host serving `docs/slack-relay/` with
  `data-allow="<your pods' domain>"` works the same.
- Register, ONCE per company app: that address — and only that. A company
  preset never uses VibeSpace's public relay page (the owner, 2026-10-22): its
  relay is its own `"relayUrl"` (an `integrations.json` Lark or Slack entry's
  values, a `gdrive-clients.json` entry), else the fleet's (`fleet.json`),
  else none. Every instance on the preset rides it — a local hub too. A Google
  client must be a **Web application** client: a Desktop client cannot take an
  https address.
- The public page (`https://problemfactory.github.io/vibespace/slack/`, the
  default of Settings → Channels → relay page) is only for a person's OWN app
  on a VibeSpace with no https address; a company app's setup never shows it.
- Neither set = the preset has no relay page (its setup says so). A sign-in
  then comes back to the instance's own `https://<pod>/api/channels/oauth/cb/<kind>`
  ONLY when the entry says the app lists it — `"instanceAddress": "listed"`
  (in a `gdrive-clients.json` entry, or an `integrations.json` Lark / Slack
  entry's `values`). Otherwise Lark and Gmail come back to their loopback and a
  person on another computer pastes the last page's address back into the
  Connect dialog (the dialog says so before the vendor opens); Slack, which has
  no loopback, says before it opens that the company app cannot bring the
  sign-in back. A Google entry that does not say its `"clientType"` signs in
  first at `http://127.0.0.1:<any port>` (the form Google documents for a
  Desktop app client); the dialog offers Gmail's fixed 127.0.0.1 address (the
  one a Web application client lists — see «Register the redirect URIs»
  below) as a visible second button. Say the type — and a relay page or
  `instanceAddress` — to take the guess away. An edit in the presets directory
  takes effect without a restart; the env `VIBESPACE_GDRIVE_CLIENTS` /
  `VIBESPACE_INTEGRATIONS` is read at boot. ⚙ → Integrations names, per company
  preset, what it does not say and which of the two states it.
- The page sends back a private origin — Tailscale's `100.64.0.0/10` and
  `*.ts.net` included — or an https host under its `data-allow`; it shows the
  code anywhere else.

### The fleet's browser kernel — a plugin the cluster names

The custom browser kernel is a **plugin** (`vibespace.custom-browser`, from
its git repository) plus the kernel archive its `kernel.json` names. The
fleet names it in the cluster Secret's `fleet` key — the same Secret and file
as the relay page:

```bash
cat > fleet.json <<'JSON'
{"relayUrl": "https://admin.<domain>/relay/",
 "browserEngine": {"plugin": "vibespace.custom-browser", "default": true, "preinstall": true,
   "source": {"git": "https://<git host>/<org>/<plugin repository>.git", "ref": "<a FULL 40-hex commit sha>"},
   "kernel": {"url": "", "sha256": ""}}}
JSON
kubectl -n vibespace create secret generic vibespace-cluster-presets \
  --from-file=gdriveClients=gdrive-clients.json \
  --from-file=integrations=integrations.json \
  --from-file=fleet=fleet.json \
  --dry-run=client -o yaml | kubectl apply -f -
```

The plugin repository's credential is the `plugin-git` entry of the same
Secret's `integrations.json` (`{"id": "plugin-git", "key": "default", "values":
{"host": "<git host>", "token": "<read-only token>"}}`). The fleet admin
(vibespace-admin) writes `fleet.json`; it is the other half of this road.
An ssh source (`git@<host>:…`) takes `"deployKey"` instead of the token. Add
`"knownHosts"` beside it: the host's published public keys, one
`<host> <type> <key>` line each (as `ssh-keyscan` prints them; compare them
with the fingerprints the host publishes), as ONE JSON string with the lines
joined by `\n` (an array is not read). A pod has no known_hosts of its own,
so without them its first clone trusts whatever key it meets; with them a
different key refuses the clone as `plugin_git_hostkey`.
A line whose key type this VibeSpace does not know is left out and named in
the pod's log; the other lines still pin the host. With no other line for the
host the clone is refused.

**A kernel bump is a Secret patch: every running pod follows — no helm
upgrade, no restart** (app ≥ 2.369.383):

- A new `ref` (the plugin's commit with its new `kernel.json`), a new
  `kernel {url, sha256}` (the fleet's own artifact host), `default` or
  `preinstall` flipped, the key removed: each pod sees it within ~2 min (the
  presets watch) and logs `[presets] changed (…): browser engine changed (now
  vibespace.custom-browser, …)`, then `[plugins] fleet plugin: cluster pins
  <sha> — updating vibespace.custom-browser from <old sha>`.
- The plugin is updated to the new sha with the `plugin-git` credential. The
  cluster's trust follows the pin exactly: the package at the new full sha is
  trusted by the cluster, the old one is not (the moment the pin moves). A tag
  or branch is installed but never trusted (the owner enables it by hand). ⚙ →
  Plugins reads «Installed and trusted by the cluster · <sha>», after a change
  «Updated by the cluster · <old> → <new> · <when>».
- The kernel: when the kernel in place is not the one the pin names now, it is
  downloaded right away with `"preinstall": true`, else at the next browser
  start (that start still runs the current kernel). A browser running the
  current kernel is never touched — the new kernel waits beside it, and every
  browser starts on the current one until no browser runs on it (⚙ → Plugins and
  Settings → Agent browser say so; Settings names up to three that still do).
- One run at a time per pod; a change during a run queues one more; a failed
  step (git refused, the kernel host down) is said by name (⚙ → Plugins + one
  For-you notice) and tried again at the next change of the Secret or the next
  restart — never in a loop.
- `default: true` makes it the engine of every NEW agent browser (a value the
  person picks in Settings → Agent browser wins); existing profiles keep theirs.
- The chart's `customBrowser` block renders the same object into ONE release's
  override (`override/fleet.json`), which wins over the cluster's as one field
  (a plugin sha and its kernel are a pair). Use it only to pin one pod; for the
  fleet leave it `enabled: false`. An app older than 2.369.383 reads the
  engine only at boot: there a new pin needs a pod restart.

### Register the redirect URIs — your own Google, Lark or Slack app

Running VibeSpace outside the fleet with your OWN vendor app (your own hub, your
own Google client, Lark app or Slack app)? The vendor sends the browser back
after a sign-in only to an address the app lists, and refuses any other on its
OWN page (Google: «Error 400: redirect_uri_mismatch», Lark: 20029) — VibeSpace
never sees that refusal. So register the addresses first. The product shows the
same card, computed for THAT instance, in ⚙ → Integrations and in the Connect
dialog's fold (before the first attempt), each address with a Copy button and
the one a sign-in from that page uses marked.

How the sign-in comes back, for a person's own app — register ONE of these:

1. **VibeSpace's public relay page** `https://problemfactory.github.io/vibespace/slack/`
   (the default of Settings → Channels → relay page): free, no account. It is a
   static page that holds nothing; the BROWSER does the redirect, so the
   instance only needs to be reachable from the browser that approves — the
   same machine, your LAN, Tailscale (`100.64.0.0/10`, `*.ts.net`), `.local` /
   `.lan` / `.home`, `::1` / `fc00::/7`. The relay never contacts the instance.
   It redirects only to such private addresses: a public https hostname is
   shown the code instead, by design (never an open redirect). This address is
   a documented, stable contract.
2. **Your own copy of the page**: the two static files in `docs/slack-relay/`
   on any https host, with `data-allow` set to your domain — register its
   address and enter it in Settings → Channels → relay page.
3. **This instance's own https address** `https://<host>/api/channels/oauth/cb/<kind>`
   — no relay at all.

Last resort, every case: the Connect dialog's fold finishes a sign-in that did
not come back — paste the last page's address there. A company preset never
shows option 1 (its relay page is its own, above).

<!-- oauth-setup:begin — GENERATED from the registry rows' `redirect` blocks by scripts/gen-oauth-setup-doc.mjs (src/oauth-setup.js; test-integration-registry holds it equal): edit the words there, never here -->

#### Lark / 飞书

- Create a custom app in the Lark / Feishu Developer Console (Lark = open.larksuite.com, 飞书 = open.feishu.cn), with the scopes im:message and im:message.send_as_user and a published version.
- Register the ones you use, each exactly as written, under Developer Console → your app → Security Settings → Redirect URLs (<https://open.larksuite.com/app>, <https://open.feishu.cn/app>):
  - `https://problemfactory.github.io/vibespace/slack/` — ① VibeSpace’s public relay page — one page for Lark, Slack and Google; free, no account. It sends the browser back only to a private address (this machine, your network, Tailscale); a public https name is shown the code instead, so it is never an open redirect.
  - ② Or host your own copy (one page serves every provider): the two static files in docs/slack-relay on any https host, with data-allow set to your domain — register its address and set it as the relay page.
  - `https://<host>/api/channels/oauth/cb/lark` — ③ This VibeSpace’s own https address — used when you open VibeSpace from another computer; no relay needed.
  - `http://127.0.0.1:17865/lark/cb` — This machine: used when the browser runs on the VibeSpace machine itself and no relay page is set, and by “Sign in the other way”.
- The client ID and secret: a person’s own app in Connect an account → OAuth client → Custom; a company app in the cluster presets (above).
- If Lark says “20029”, the address it was sent is not on that list: add it there.
- If a sign-in still does not come back, the Connect dialog finishes it: paste the last page’s address into its fold.

#### Gmail — Google

- Create a **Web application** client when this VibeSpace has an https address or uses a relay page (both are https addresses, which a Desktop client can never take); a **Desktop app** client only when the browser runs on the VibeSpace machine itself and no relay page is used — it takes any 127.0.0.1 port, nothing to register.
- Say which kind it is: a company client with `"clientType": "web"` or `"desktop"` in its gdrive-clients.json entry, a person’s own client with the account’s OAuth client type. A Web client signs in on this machine at the fixed address below; a Desktop client never rides a relay page.
- Register the ones you use, each exactly as written, under Google Cloud console → APIs & Services → Credentials → OAuth 2.0 Client IDs → your client → Authorized redirect URIs (<https://console.cloud.google.com/apis/credentials>):
  - `https://problemfactory.github.io/vibespace/slack/` — ① VibeSpace’s public relay page — one page for Lark, Slack and Google; free, no account. It sends the browser back only to a private address (this machine, your network, Tailscale); a public https name is shown the code instead, so it is never an open redirect.
  - ② Or host your own copy (one page serves every provider): the two static files in docs/slack-relay on any https host, with data-allow set to your domain — register its address and set it as the relay page.
  - `https://<host>/api/channels/oauth/cb/gmail` — ③ This VibeSpace’s own https address — used when you open VibeSpace from another computer; no relay needed.
  - `http://127.0.0.1:17866/gmail/cb` — This machine, with a Web application client: used when the browser runs on the VibeSpace machine itself and no relay page is set, and by “Sign in the other way”.
  - `http://127.0.0.1:53682/` — A Google Drive folder (storage) signs in with the same client at this address.
- The client ID and secret: a person’s own app in Connect an account → OAuth client → Custom; a company app in the cluster presets (above).
- If Google says “Error 400: redirect_uri_mismatch”, the address it was sent is not on that list: add it there. An https address and Google still says “Error 400: redirect_uri_mismatch”? The client is a Desktop app client, which cannot take one — create a Web application client, or sign in the other way.
- If a sign-in still does not come back, the Connect dialog finishes it: paste the last page’s address into its fold.

#### Slack

- Create a Slack app at api.slack.com/apps (a workspace app: its Client ID and Secret let every member just press Allow) — or let each person make their own app with a one-time setup token, which needs no address at all.
- Register the ones you use, each exactly as written, under api.slack.com/apps → your app → OAuth & Permissions → Redirect URLs (<https://api.slack.com/apps>):
  - `https://problemfactory.github.io/vibespace/slack/` — ① VibeSpace’s public relay page — one page for Lark, Slack and Google; free, no account. It sends the browser back only to a private address (this machine, your network, Tailscale); a public https name is shown the code instead, so it is never an open redirect.
  - ② Or host your own copy (one page serves every provider): the two static files in docs/slack-relay on any https host, with data-allow set to your domain — register its address and set it as the relay page.
  - `https://<host>/api/channels/oauth/cb/slack` — ③ This VibeSpace’s own https address — used when you open VibeSpace from another computer; no relay needed.
- The client ID and secret: a person’s own app in Connect an account → OAuth client → Custom; a company app in the cluster presets (above).
- If Slack says “redirect_uri did not match any configured URIs”, the address it was sent is not on that list: add it there.
- If a sign-in still does not come back, the Connect dialog finishes it: paste the last page’s address into its fold.

#### Dropline (voice input) — Fish Audio

- Nothing to create and nothing to register: VibeSpace registers its own Fish Audio client the first time you connect.
- `https://<host>/api/channels/oauth/cb/dropline` — The address VibeSpace registers for it — where Fish Audio sends you back.

<!-- oauth-setup:end -->

## The update service (optional) — the fleet's pod self-update road

A small service lets each person start the update of their own pod from a notice (row B-079b). Its files are in
`deploy/fleet-release/`: the namespace, the service (`releaser.yaml`), its network rules and the admission fence
(`admission.yaml`, with its proofs in `admission-proofs.md`). They are written in YAML's JSON form on purpose: the
repository's suites read them with the runtime's own JSON parser.

What it holds, said plainly:
- ONE right, `patch` on the Deployments staged for one target, from the owner's open to the owner's close.
- The admission fence narrows that right to «lift a prepared hold». The owner's command proves the fence on the real cluster
  at every open, and refuses to start the service if a proof fails.
- `close` scales the service to 0 AND deletes its Role and binding: that is the provable off.

On a cluster that enforces network policies, people's pods must stand in the namespace the rule `releaser-ingress` of
`networkpolicy.yaml` names (`fleet-users`), or the service does not answer them.

The service reads no Secret, creates and deletes nothing, runs no helm or kubectl and dials no pod. The names in these files
are made up: the owner's commands write the real ones.

**The owner's commands, first part (stage, status, rights; row B-079b K5's runners R1).** They run from the checkout with the
owner's own rights and end; nothing of theirs stands in the cluster. Each reads the fleet first and PRINTS its plan; a writing
act runs only with `--yes` on the same line, and at every exit — a failure's and an interruption's too — the block «WHAT STANDS
NOW» is read again and printed.
- `deploy/fleet-release/stage.mjs --adopt --chart <chart> --url <the service's origin> [--yes]` — one upgrade a release: the new
  chart, HELD, the release's road (its address and a freshly minted seed) from a private values file; nothing restarts. The
  seed is written only into a private folder (the user's runtime folder when set, else the temp folder; mode 0700, the file
  0600), handed to helm by `-f` and removed at every exit; a folder of the command's prefix left by a hard stop is NAMED at the
  next start, never removed by the command. Every release's facts are read whole first — a release whose stored values could
  not be read is refused by name, never adopted anew over a standing seed — and every dry run is judged before the first write;
  what stands after each write is read from the live workload. ONE release that is refused stops the adopt, and the stage below,
  for every other one (another chart's release too: «A release that names no user», below).
- `deploy/fleet-release/stage.mjs --id <target> --chart <chart> [--set key=value …] --prove <release>[,…] --deadline-days <n> --reason-file <reason.json> [--minutes <n>] [--contact <words>] [--app-floor <x.y.z>] [--target-out <file>] [--side-objects-reviewed] [--yes]`
  — the preflight and the diff for every release (refusals by name; a person's volume — a claim document, or the claim the
  workload mounts — or the workload's kind is never staged; a Secret the release does not render, minted by hand, is named
  «outside the release» and left as it stands),
  then each proving release staged held, released by the owner's own patch and read back on its pod (a bounded wait: it never
  runs `kubectl rollout status`), then every other release staged HELD. A re-run writes nothing it already wrote.
  THE TARGET the open takes is built from your words — the deadline `--deadline-days` whole days from now, the minutes the page
  names, a reason file `{ "en": …, "zh": …, "ja": … }` («en» required; a key that is not a language of the page is refused) —
  judged by the pod's own reader, PRINTED in the plan, and WRITTEN (default `target-<id>.json` in the current folder) once the
  staging is done. Nobody writes it by hand. A file that already stands is kept when its words are the same (a re-run: its
  deadline stays), else the stage is refused before anything is read — the file is never overwritten.
- **A release that names no user.** The stage and the adopt refuse it, and write nothing for any release while it stands in that
  namespace. Look at what it is, before anything else:
  `helm get manifest <release> -n <ns> | grep -A8 '^kind: Deployment'`
  - No Deployment named `vibespace-<user>`: another chart's release. Install it in a namespace of its own, take its data there by
    that chart's own way, then uninstall it here.
  - A Deployment named `vibespace-<user>`: A PERSON'S WORKSPACE whose user stands in no stored value (it stands in a copy of the
    chart's own `values.yaml`, or the workspace hangs under a parent chart). Never uninstall it: the home's claim is part of the
    release and goes with it. The claim and the Deployment are NAMED by the user, so a user stored with another name makes a
    second, empty workspace, and helm deletes the first one WITH ITS HOME. Take the user letter for letter from the label
    `app.kubernetes.io/instance` printed above, never from the release's name (`u-ada` is the release, `ada` the user). Then,
    with the very chart the release has now (`helm list -n <ns>`, its CHART), first a dry run (it only reads: nothing is written):
    `helm upgrade <release> <that chart> -n <ns> --reuse-values --set user=<that user> --dry-run | grep -A3 -E '^kind: (Deployment|PersistentVolumeClaim)'`
    It must print the two names the manifest has now, letter for letter: read them with the same pipe behind
    `helm get manifest <release> -n <ns>`. For the user `ada` both print `name: vibespace-ada` under `kind: Deployment` (the
    workspace) and `name: vibespace-ada` under `kind: PersistentVolumeClaim` (the home's claim). Another name on either, or no
    claim where the manifest has one: stop. The same command without `--dry-run` and the pipe stores the user. Where the pod
    template differs, the pod restarts and every running conversation in it ends (above), so tell the person first. Under a
    parent chart a user stored at the top does not reach the workspace: leave it as it stands and tell the maintainers.
- `deploy/fleet-release/status.mjs --id <target>` — one line a release (at the target · staged and held · releasing · still
  stopping · not back · not staged · no road · no Deployment stands · a fact unread · a newest revision pending or failed, with
  the next step), the loud lines first, the fence and the grant present, absent or not read (a read that failed or was refused is
  never «absent»), and the SERVICE's LOG: one bounded read
  (`kubectl logs deployment/releaser -c releaser --tail=200 --limit-bytes=65536`), its lines judged
  against the service's own closed words (the last 20 printed, a count a word); a line in other words is counted, never printed.
  «still stopping»: an old pod whose stop was asked still stands (a lost node) — no new pod starts while it does; a force delete
  is your own decision, never a command's. THE WINDOW is printed by its dates: the target's deadline and the record's end.
  A release staged and held says what its pod is told:
  - «not asked»: no target is open;
  - «staged and held»: asked, waiting for its person's press;
  - «overdue, never quiet»: past the deadline and still held. After the deadline a QUIET pod updates by itself through the same
    release (the pod's own quiet rule); a pod that is never quiet is never forced;
  - past the end as well, the window has ended and the rest is your hand.
  An old pod whose stop was asked is «stopping» while its own grace period runs; only past that grace is it «still stopping»,
  and only then are you pointed at a force delete (your own decision, never a command's). An ENDED record (evicted, or run to
  its end) holds no rollout — the deployment controller counts no pod in a terminal phase — so one stuck past its grace is said
  after the live pods' word as only what was read: «… — an ended record still listed, N min past its grace». A pod list that
  could not be read is said as not read, never as an empty one. A release of another chart is said as that. When a release, the
  window, the record, the service's code, the fence, the access rule, a binding or the service was not read, the last line names
  each and the command ends 1. Read-only.
- `deploy/fleet-release/check-rights.sh` — what the service's account may do (kinds, verbs, names); each ask bounded (30 s); a
  refused ask (your rights may not impersonate that account), no answer or kubectl absent ends in one plain line. Read-only.
- `deploy/fleet-release/holders.mjs [--namespace <ns>] [--service-namespace <ns>]` — WHO ELSE holds the rights the road rests
  on. Run it beside `check-rights.sh`, before any stage. It reads the cluster's roles and role bindings (the cluster-wide ones,
  and those of the workspaces' and the service's namespaces) and names who may
  - A: edit or delete the fence (the admission policy and its bindings), which drops it in silence;
  - B: act as the service: impersonate it, make its token, run a workload or a command in its namespace;
  - C: change its Deployment (its scale too), its code, its record or its access rule;
  - D: give itself one of these (`escalate`, `bind`, impersonating any person or the administrators' group);
  - E: read the Secrets that hold the pods' keys, by a read or through a workload or a node there, or write the presets Secrets.
  Who ought to hold them is your judgment: it informs and stops nothing. An account of the platform bound by its own role is
  listed apart, with the letters of what it may do; any other account is a holder, also one whose name starts `system:`. A list it
  may not read is `NOT READ`, by its name, and the command then ends 1: run it with rights that may list these objects. It sees
  access rules only, and says what it cannot see. Names go to your terminal, nothing is written. Read-only.
The commands read every release. helm 3 (its source at v3.17.0, cmd/helm/list.go): «By default, it lists only releases that are
deployed or failed.», with a flag «all»; helm 4 (its documentation at 4.3.1): «By default, it lists all releases in any status.»,
with no «all» flag. So the list asks the six status flags by name (`--deployed --failed --pending --superseded --uninstalling
--uninstalled`, which both versions take), then the tool's own default list once more: on helm 4 that names a release in any
other status (helm's «unknown»), which the plan refuses by its status. No helm 3 list shows an «unknown» release at all (its
`--all` set leaves it out: pkg/action/list.go at v3.17.0). Both versions cap a list («By default, up to 256 items may be
returned.», «Setting '--max' to 0 will not return all results.»), so the read pages with `--max` and `--offset`, and a release
named twice across the pages (the fleet changed during the read) refuses the read by name. Every helm and kubectl call has a limit; a call that ignores the
first end is ended hard after 5 s. An output closed under a command (a pager quit, `| head`) ends it through the closing block,
said on the error stream.
helm and kubectl run with a SHORT environment (PATH, HOME, KUBECONFIG, the proxy and locale names, XDG_* and HELM_*): a sign-in
helper your cluster's config starts may need one more NAME — pass it with `--pass-env NAME`. The open (the record, the access
rule, the proofs, the service, the target), close and the by-hand verbs are the commands' second part:
- `deploy/fleet-release/open.mjs --id <target> --target-file <the file the stage wrote> --ceiling <n>/<minutes>|none --end-days <n>|none [--prove-on <release>] [--yes]` — with the service at
  zero: the record and the service's code, the access rule and its binding from ONE list (the releases staged and held for the
  target), the proofs P1–P7 AS THE SERVICE's account (your own rights must allow acting as it: a refusal of that is said and
  proves nothing), the service's way out where a network rule closes it (below), the service to 1, and the target LAST (one field of the cluster presets). A failed proof takes the rule and
  its binding back by exact name and sets nothing. Under a proof that did not come as expected stands what came, in its own words;
  `A PROOF GOT NO ANSWER` means that the server did not answer, so nothing is proved: run the open again. The target file is read by the pod's own reader first. The real server's
  way with these impersonated dry runs is your acceptance step, once, with a real token.
  BOTH LIMITS ARE REQUIRED: an open never starts without them — give each its numbers or the word `none`. FOR THE FIRST UPDATE
  (the owner's decision of 2026-12-02): `--ceiling 5/5 --end-days 7`. After the record is written it is read back, and the open
  says the ceiling and the end as they stand there. `--ceiling 5/5` lets at most 5 releases go in 5 minutes (a press over it is told «held» and asks again). `--end-days 7` sets
  the end of the window: past the target's deadline + 7 days the service releases nothing, the quiet road included, and logs
  «past the end: close me». The right itself ends only at close, and the rest is your hand. `none` for each: no ceiling and no
  end — the plan says so. The plan also prints the deadline by its date: from it (or 48 hours after a pod first showed the
  notice, whichever is later) a pod that stays quiet updates by itself through the same release; a pod never quiet is never
  forced. THE PODS ARE TOLD NO END: a quiet pod's page goes by its own, the deadline + 7 days, until the service refuses a call
  of that pod. With another number, or `none`, the plan prints what the page says and when the service really stops.
  The plan also lists who else holds the rights the road rests on (`holders.mjs`). A list it could not read stands there as
  `NOT READ`: the open goes on when you say `--yes` to that plan. When a holder came or went since the plan you read, or a list was
  read in one run and not in the other, the open says the plan changed and writes nothing: read the new one.
  THE SERVICE's WAY OUT: `networkpolicy.yaml` also closes the service's own calls, and on a cluster that enforces network
  policies a press would lift no hold. The rule that opens the way to the cluster's API is made by the open, for its addresses are
  your cluster's: the open reads the service `kubernetes` in `default` and the addresses behind it, and its plan prints the write
  with every one of them. It is ONE new object, `releaser-egress`, to those addresses and ports and to nothing else, made after the
  proofs and before the service starts, and read back. The close takes it away. Where nothing closes the calls, none is written.
  Another rule of yours stays as it is: the open's stands beside it. A `releaser-egress` you made by hand is never changed or
  removed. It is used as it stands when it leads to every address read, each at its port by the number (what your other rules let
  out counts with it). When it leads elsewhere, the open refuses by its name: give it another name, or add beside it the rule the
  plan prints, `releaser-egress-by-hand` (`-2` and on when one of that name stands: the older one stays until you take it away).
  When it lets nothing out, and your other rules do not lead to every address either, give it another name. To let the service call
  more, add a rule of another name: the close removes the open's whole, with whatever was added to it. Where
  the API's addresses cannot be read clearly the open refuses, writes nothing, and prints the rule for you to add (none where an
  earlier open's rule stands: it names that one). Where another rule of yours lets the calls out it goes on without one: then
  nothing proves that the way leads to the API. The open's last word says NOT PROVED and names what to look at if a press lifts no
  hold. When your cluster's API moves to another address, close and open again:
  an open that meets an earlier open's rule to the old addresses refuses and says so. When the rule it made reads back without the
  open's mark (a webhook took it off), the open stops: the close would leave that rule, so the last line under `WHAT STANDS NOW`
  is the command that removes it, to look at it first. The close says the same of a rule of that name without the mark. The open
  reads `NetworkPolicy` objects, not a network plug-in's other kinds, and a closing one that is being deleted still counts as
  closing. Some plug-ins do not apply a rule by address to the cluster's own nodes, and the plan says so too: if a press lifts no
  hold, look there.
- `deploy/fleet-release/close.mjs [--clear] [--yes]` — the service to zero, the rule and its binding deleted by exact name,
  the service's way out when an open made it (one that still stands is said last, with the command that removes it, and the close ends 1),
  with `--clear` the target removed. Give it the `--service-namespace` of the open: with another one than the
  access rule's binding names it refuses, names the right one and takes nothing away. Where no binding stands, or it was not read (the plan
  says so), nothing tells the right one and the close goes on. The line above `WHAT STANDS NOW` says what it found. `CLOSED … — check: is <name> …?`: that part was not found
  under the name you gave, so look at the name before you go. `NOTHING STOOD`: nothing was found, which is likely another cluster; nothing was closed, and the
  command ends 1.
- `deploy/fleet-release/accept.mjs <step> --report <file> --namespace <a TEST namespace>` — THE ACCEPTANCE on a test namespace
  that holds two test workspaces of this chart (the first proves, the second waits for your one press). The steps, one command
  each, in order: `read` · `stage --chart <chart>` · `open` · `proofs` · `token-proofs` · `watch` · `close` · `report`.
  - `read` checks, before anything is written, what only your cluster can settle: the refusal words, the rights table, the
    tools' flags. It also lists who else holds the rights the road rests on (`holders.mjs`): the names on your terminal, only
    counts and kinds in the report. A list it could not read is «not read»: `read` then ends 1, the steps after it still go, and
    `report` says INCOMPLETE. Run `read` with rights that may list these objects.
  - Every write step shows its plan and waits for you to type `yes`; it then runs exactly that plan.
  - The namespace must be a TEST one: exactly its two test workspaces, and never the chart's own namespace for people's
    workspaces (`fleet-users`). Anything else is a STOP at `read`.
  - A write step goes only after a `read` that was judged and named no STOP. After a STOP, settle it and begin a new report.
    Every step after `read` that asks the cluster (`proofs`, `watch` and `close` too) needs the `--namespace` and the
    `--service-namespace` that `read` was given; another one is refused by name. `close` always runs (a cleanup always has a
    road), but never in `fleet-users`.
  - THE SERVICE's WAY OUT: `read` says before the open what the open will do about it (above), and after the `open` step the kit
    reads again whether anything still closes the way. `read` ends 1 where the open would refuse: settle it, then begin a new
    report, for nothing between `read` and `open` judges it again (`close` the old report first when its stage has run). A way
    that leans on a rule of yours while the API's addresses cannot be read is «not proved» in both rows, so `read` and `open` end 1
    and the steps after them still go: a press that lifts the hold in `watch` is its proof.
  - THE FENCE IN THE TEST NAMESPACE: the fence's binding in `admission.yaml` selects `fleet-users` only. So the kit's `stage`
    writes a SECOND binding of the same policy for the test namespace, `fleet-release-only-<namespace>`, selected by the
    namespace's own name label (`kubernetes.io/metadata.name`), which the cluster sets and nobody can take off. It is a line in
    the stage's printed plan, behind the same `yes`. `close` removes it by that exact name, even after a half-done run. The
    people's binding is never touched. `read` says its state: absent (the stage binds it), as the tree renders it, or a STOP when
    it stands with other content. A refusal proof asked before the stage is «not yet».
  - THE NETWORK RULE FOR THE TEST NAMESPACE: `networkpolicy.yaml` lets only the workspaces of `fleet-users` call the service.
    Where the cluster enforces it, the press of a test workspace would get no answer. So the kit's `stage` adds ONE more rule in the
    service's namespace, `releaser-ingress-<namespace>`: the same port and the same pod label, for the test namespace alone.
    - It is a line in the stage's printed plan, behind the same `yes`. It does not end by itself: it stands until `close` removes
      it by that exact name. `close` does that after a failed press or a half-done run too.
    - The people's rule and its file are never touched. When no `NetworkPolicy` there turns calls to the service away, none is
      needed and none is added. The stage reads that again right before its write. The kit reads the cluster's own `NetworkPolicy` objects, not a network plug-in's other kinds.
    - `read`, `stage`, `watch` and `close` each say its state as a row. A rule of that name this run did not make is a STOP: it is
      never used and never removed. The run knows its own by a mark that stands in the report and on the rule, so close a run with
      its own report.
    - A removal that was not answered is said as STILL STANDING, by `close` and by `report`, with the command that removes it by
      hand: `kubectl delete networkpolicies.networking.k8s.io releaser-ingress-<namespace> -n <the service's namespace>` (the one
      `--service-namespace` named; `rollout-system` when you named none).
  - A skip is not a pass. A `yes` not typed, a measure not seen, a pod file never read and a question not answered each end their
    step with a non-zero code. The `report` names each of them, every step with no section, and every measure or the page's
    question a step's section lacks (an interrupted step). Its first line then says INCOMPLETE, and `report` ends 0 only when
    every step and row passed. It also says what no run of the kit shows: an update by itself at a quiet time; a hold put back
    while the platform is already replacing a pod; and what no step of it does, for your own hand — a held pod deleted and made
    again on the OLD template, the service reached or refused through the people's own network rule, an act tried as the service's
    own account after the close.
  - `open` measures how long a changed target takes to reach a pod; `watch` measures the seconds from your press to the stop
    and the minutes of the rebuild, and asks you once what the page said.
  - `proofs` asks each right as the service, and nothing it asks is kept. The step ends 1 when an answer differs, and when one is
    «not read»: the server did not answer, or the fence's binding or a test workspace's Deployment could not be read. Then run it
    again. Asked before the stage, the fence's proofs are «not yet», which is no fault.
  - `token-proofs` repeats the proofs with a real ten-minute token of the service's account.
  - YOUR OWN FIRST ACCEPTANCE ROWS are three, and none is proven yet. `read`'s «the access rule's refusal»: your client sends a
    patch alone and reads nothing first, for the service may not read. Then `P1`, in `open` and in `proofs`: asked as the service,
    the cluster admits the lift of the waiting workspace's hold (a dry run: nothing is kept). Every proof that patches hands its
    object to `kubectl patch` on standard input for this (`P6` is a list of rights). We read it in the client's source and played
    it with a made-up cluster; no real client and no real server have done it together. An answer with «cannot get resource» means
    that your client reads first. No right is missing: add none, and send the report back. The third is the press in `watch` that
    lifts the hold: only a real cluster shows that the service reaches its API through the rule the open made. We judge what the
    rules say; whether your network plug-in applies them, toward the cluster's own nodes too, is yours to see.
  - A stop (Ctrl-C) during a step ends the command that runs through its closing block, and nothing more is begun. When what the
    step wrote may still stand, its last words say so: run `close` with the same report. Where that report is lost, they name each
    object with the command that removes it by hand.
  - Hand back the ONE report file `report` completes: it holds no secret, no token and no address of your cluster. A right the
    service should not have stands in it by its kind, its verbs and how many names it is for; the names are on your terminal.
- `deploy/fleet-release/hand.mjs` — the by-hand verbs, each printing its plan first: `--pause` / `--resume --id <target>`,
  `--release <release> --id <target>`, `--release-agreed --id <target>` (one fixed read of each staged pod's flag; only the
  agreed released; it ends 1 when a flag was not read, and says how many), `--back <release> --id <target> --chart <chart> [--set …]`, `--rekey <release> --chart <chart> --url <origin>`.

## App system — installed apps that survive a pod rebuild (optional)

`--set appSystem.enabled=true` turns on App persistence Layer 1 (VibeSpace ≥
2.369.210 in the PVC): the pod gets `VIBESPACE_APP_SYSTEM=1` plus the same
securityContext fuse / cephfs already use — `capabilities.add: [SYS_ADMIN]` and
AppArmor `Unconfined` (one SYS_ADMIN when fuse is on too); seccomp stays unset
(a profile, if you ever set one, must allow mount / unshare / chroot). After
listen the server installs its sudo helper and a sudoers drop-in on the pod's
ephemeral rootfs, and Desktop apps → Your installed apps offers **Set up…**: a
Debian userland of the image's own release on the home PVC
(`~/.vibespace/sysroot`) that apt / .deb installs go into. Default `false` =
no env, no extra capability — a release that never sets it renders exactly as
before.

It needs an image built from this Dockerfile (sudo + visudo, debootstrap, and
the baked minbase tarball `/usr/share/vibespace/sysroot-minbase.tar.gz`, which
makes Set up offline — a few seconds instead of a network debootstrap).

Rolling it out:

1. Build the image (above) and enable it on ONE test release first:
   `helm upgrade <release> deploy/helm/vibespace-user --reuse-values --set image.tag=<tag> --set appSystem.enabled=true`.
   The pod's log after start says `[apps] app system: helper + sudoers installed in N ms`
   (or `NOT installed (<code>)` — `sudoers-invalid` / `no-visudo` / `not-root` name the cause).
2. On that pod: Desktop apps → Your installed apps → **Set up…** (the plan
   names the tarball), install `hello` and `xterm` into it, delete the pod, and
   after Ready run `~/.vibespace/sysroot/bin/hello` (no apt, no network); open
   xterm from the catalog (`sys.xterm`).
3. Then the other releases, the same two `--set`s. Watch PVC usage: the
   userland lives on the same disk as the user's data.

Security updates: an image rebuild never patches the app system, so each user
sees "N updates · last refreshed …" with a **Refresh** in Desktop apps — and the
operator has one command per pod that runs exactly that Refresh (the same plan,
the pod's one package slot; nothing new is installed, only what VibeSpace
already installed is upgraded):

    kubectl exec <pod> -- runuser -u <user> -- /home/<user>/vibespace/data/bin/vibespace-app refresh --all

It needs no session: the CLI speaks to that user's VibeSpace over a unix socket
of the account (`~/.vibespace/apps/operator/ops.sock`, opened a few seconds
after the server starts). Exit 0 done · 75 the pod's package slot is busy (try
again later) · 3 VibeSpace is not running there · 1 refused or failed (the log
says why); `--json` prints the result as JSON; `refresh` alone lists the known
updates. A Background Work job the user approves can run the same line on a
schedule.

Turning it off: `--set appSystem.enabled=false`. The rows grey out
(`not-enabled`); the userland stays on the PVC untouched, and the helper and its
drop-in are gone with the next pod (they were on the ephemeral rootfs).

## The instance's pod in its own user namespace (optional, default off)

One value, `userNamespace.enabled` (default `false`). Turned on, the instance's pod gets exactly two fields and nothing
else moves (the added capabilities, the AppArmor line, the volumes and the probes render byte for byte as before):

- `spec.hostUsers: false` — the pod runs in its own user namespace;
- the instance container's `securityContext.procMount: Unmasked`.

**Why.** Two reasons:

1. **A pod that is broken into no longer holds the node's root.** Without it the instance's root IS the node's root, with
   `SYS_ADMIN` (and on some releases `NET_ADMIN`) added. The platform's own words
   (https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/):
   «A process running as root in a container can run as a different (non-root) user in the host; in other words, the
   process has full privileges for operations inside the user namespace, but is unprivileged for operations outside the
   namespace.» — «`CAP_SYS_ADMIN` is limited to the pod's user namespace and invalid outside of it.» — «Without using a
   user namespace a container running as root, in the case of a container breakout, has root privileges on the node. And
   if some capability were granted to the container, the capabilities are valid on the host too. None of this is true
   when we use user namespaces.»
2. **An agent CLI's nested sandbox can mount its own `/proc`** (the Antigravity CLI's sandbox needs it). The runtime's
   default masking of `/proc` stops that mount; `Unmasked` lifts it, and the platform allows it only together with the
   first field: «Setting `procMount` to Unmasked requires the `spec.hostUsers` value in the pod spec to be `false`.»
   (https://kubernetes.io/docs/tasks/configure-pod-container/security-context/)

**What the switch does not do.** The container still runs with no seccomp profile and with AppArmor unconfined, as
before, and the kernel is shared: a kernel fault is still a road to the node. The gain is that the pod's wide capability
holds inside its own namespace and its root is not the node's root.

**What a cluster needs** (each from the platform's documentation):

- **The platform's version.** Both fields are behind feature gates
  (https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates/): `UserNamespacesSupport` and
  `ProcMountType` are beta and **on by default from 1.33**, and stable from 1.36 — «This is a stable feature in
  Kubernetes, and has been since version v1.36.» (…/concepts/workloads/pods/user-namespaces/)
- **The node's kernel.** «In practice this means you need at least Linux 6.3, as tmpfs started supporting idmap mounts in
  that version.» (…/concepts/workloads/pods/user-namespaces/)
- **The container runtime.** «containerd: version 2.0 (and later) supports user namespaces for containers.» — «CRI-O:
  version 1.25 (and later) supports user namespaces for containers.» — and the low-level runtime: «runc version 1.2 or
  greater», «crun version 1.9 or greater» (…/concepts/workloads/pods/user-namespaces/)
- **A volume file system with idmap mounts.** «All the filesystems used in the pod's volumes must support idmap mounts.»
  — «Some popular filesystems that support idmap mounts in Linux 6.3 are: btrfs, ext4, xfs, fat, tmpfs, overlayfs.» —
  «NFS volumes cannot be mounted in a user-namespace pod because the Linux NFS client doesn't yet support idmap mounts.»
  (…/concepts/workloads/pods/user-namespaces/). The home volume's files keep their owners: «the inodes created/read in
  volumes mounted by the pod will be the same as if the pod wasn't using user namespaces.»
- **Nothing the platform refuses beside it**: «if you set `hostUsers: false` then you are not allowed to set any of:
  `hostNetwork: true`, `hostIPC: true`, `hostPID: true`» and «No container can use `volumeDevices` (raw block volumes,
  like /dev/sda) either.» (…/concepts/workloads/pods/user-namespaces/, «Limitations»). This chart asks none of them.

**Turning it on (or off) REBUILDS the pod**: the conversations running in it end with it. **Try it on ONE pod first**, in
three steps, and only then on the rest:

1. **The check script, the switch still off** — inside the pod, as the instance's own user (a terminal of the instance, or an
   exec shell with a terminal into the pod), after adding a folder mount in Storage → Mounts and opening a desktop app:
   `node ~/vibespace/deploy/helm/vibespace-user/userns-check.mjs before`. It prints one line a check — the reply and «as
   expected», «NOT as expected» or «does not apply here» — and records the replies in ONE file, `~/.vibespace-userns-check.json`.
   It is read-only otherwise: no write to any kernel control file, a writability check is the access test only (`test -w`),
   no request but the loopback's sign-in page, no vendor program; each of its two headless-browser commands uses a throwaway
   temp folder it removes at once (`--no-browser` skips both).
2. **The switch** — `helm upgrade <release> deploy/helm/vibespace-user --reuse-values --set userNamespace.enabled=true`; the
   pod is rebuilt. Add the folder mount and open the desktop app again.
3. **The same script, the switch on** — `node ~/vibespace/deploy/helm/vibespace-user/userns-check.mjs after` compares with the
   record; any «NOT as expected» line is the trial's answer. The script ends with what it cannot do — a real conversation
   (in which the agent CLI runs a command in its own sandbox) and a real update in place — and those, with the sights the
   list names (the sign-in, the desktop windows, the vault, a paired machine), are a person's steps.

**Read the cluster, never the tool's word alone** (主开发 r7262). Before the switch, read the upgrade's server dry run
(`--dry-run=server`): an older release takes every later chart change with it, and its difference says which. After the
upgrade, read the LIVE Deployment for the two fields (`hostUsers` on the pod, `procMount` in the instance container's
`securityContext`). Three outcomes: REFUSED — the upgrade fails and leaves a FAILED revision behind (roll it back:
`helm rollback <release>`); TAKEN WITH THE FIELDS DROPPED — the live object lacks them (the cluster's feature is off; the pod
runs as before); TAKEN WITH NO POD — the Deployment carries them but no pod runs (the reason is in its events). The way back
is the same `helm upgrade` with `false`; after it, read the live Deployment again (the two fields gone, a pod running).

**Measured on the test pod, never guessed in the chart.** Each of these is LIKELY refused inside a user namespace and is
NOT MEASURED yet: a kernel CephFS mount the instance makes inside the pod — a person's storage (`cephfs.mons`) and the
operations log's own mount (`opslog`, which warns once and turns itself off for good when its mount is refused) — and the
tunnel device of a `tun` release (kernel-mode Tailscale with `NET_ADMIN`). If one is refused on the test pod, the switch
stays OFF for every release that needs it; the chart refuses a combination by name only once the trial has measured it.
The folder mounts' FUSE program, the files service and the app system's own mounts are checked there too.

## The entry policy: the app port only through the ingress controller (optional, default off)

One switch, `networkPolicy.ingress.enabled` (default `false`), apart from the egress one (`networkPolicy.enabled`). Turned on,
the chart adds ONE object, the NetworkPolicy `vibespace-<user>-ingress`; the pod template does not change, so the policy by
itself rebuilds no pod.

**Why.** Without it any pod of the cluster can reach a user's instance on port 3456 directly, beside the ingress: its sign-in
page, `/hook` and `/api/device-dial`. With it that port answers the ingress controller (a person's page and every device's
dial-in come through it) and the pod itself.

**What it closes: the whole pod, not one port.** The policy selects the instance's pod for all incoming traffic, and the
platform says (https://kubernetes.io/docs/concepts/services-networking/network-policies/): «When a pod is isolated for ingress,
the only allowed connections into the pod are those from the pod's node and those allowed by the `ingress` list of some
NetworkPolicy that applies to the pod for ingress.» What is left open:

| From | To |
|---|---|
| the ingress controller's namespace (`controllerNamespace`) | port 3456 |
| each namespace of `extraNamespaces` | port 3456 |
| each address block of `extraCidrs` | port 3456 |
| every namespace (the metrics scrape, only while `metrics.enabled`) | the metrics port alone |
| the pod itself | every port |

So these are CUT when they come from inside the cluster, and nobody is told but by a failed request:

- **Any other port of the pod**, for one a web server a person runs in it and opens from a neighbour pod by the pod's address.
  `extraNamespaces` does not open it again: it opens 3456 alone. (A page opened through the instance itself still works.)
- **A linked VibeSpace on a private address** (Settings: «Let a linked VibeSpace be reached on a private address»), **a webhook's
  reply to a VibeSpace on a private address**, **telemetry forwarded to a collector's in-cluster address**, and **any other pod
  that calls the instance by its pod's address or by its Service** (port 80 leads to the same 3456). Give them the receiving
  instance's public address, or name the caller's namespace in `extraNamespaces`. A named namespace is let in WHOLE: naming the
  namespace the users' pods live in opens the port to every neighbour again, which is what the policy is for.
- **The metrics port, to a scraper on the host network** whose node is not the pod's: a policy sees a node there, not a
  namespace (below), and `extraCidrs` opens 3456 alone.

**What a cluster needs** (the platform's own words, the same page):

- **A network plugin that enforces it.** «Creating a NetworkPolicy resource without a controller that implements it will have no
  effect.» Nothing reports this: the object is there and the port still answers. Only the neighbour check below shows it.
- **The controller's namespace, by its label.** «The Kubernetes control plane sets an immutable label
  `kubernetes.io/metadata.name` on all namespaces, the value of the label is the namespace name.» Read where the controller
  really runs (`kubectl get pods -A -o wide`); the chart's default is `ingress-nginx`.
- **Whether the controller runs on the host network** (`hostNetwork: true` in its pods). Then no namespace rule may match it:
  «since `hostNetwork` pods have the same IP addresses as the nodes they reside on, their connections will be treated as node
  connections.» Name the nodes' network in `extraCidrs`. Without it a page answers while the controller's pod and the instance's
  pod share a node, and fails (502 or 504) when they do not, so one page that opens proves little: check with the two on
  different nodes. Some clusters rewrite addresses on the way: «the "source IP" that the NetworkPolicy acts on may be the IP of
  a `LoadBalancer` or of the Pod's node, etc.» There too, the address the pod really sees is the one to name.
- **`extraCidrs` must not hold the pods' own addresses.** It opens port 3456 to every address of the block. Where pods take
  their addresses from the nodes' network, or a neighbour on another node arrives with its node's address, naming that network
  lets neighbours in again: the check after the switch shows it, from a neighbour on another node.

**A wrong rule is a 502 or a 504 for every user it reaches.** Turn it on for ONE test release first, on a test cluster, then for
one release of the fleet, and only then for the rest. The values below belong in a private values file, not in this repo.

1. **Before: the neighbour check.** From another pod of the same namespace, ask the instance's pod by its own address
   (`kubectl -n <namespace> get pods -o wide` shows it):

   ```
   curl -sS -m 5 -o /dev/null -w '%{http_code}\n' http://<pod address>:3456/login
   ```

   It must print an HTTP code. Take a neighbour whose own egress is open: the platform asks both sides, «both the egress
   policy on the source pod and the ingress policy on the destination pod need to allow the connection», so a neighbour under
   `networkPolicy.enabled` may be cut already, and its silence proves nothing. `000` here: find out why first, or the check
   after the switch means nothing.
2. **Read the server dry run**: the command of step 3 with `--dry-run=server`. For a release whose chart is current the only
   difference from `helm get manifest u-<user> -n <namespace>` is the one new object. An older release takes every later chart
   change with it; where the pod template is among them the upgrade REBUILDS the pod and every running conversation in it ends.
   Both commands print the release's Secret in clear (the password, the tokens): read them on the screen, save and paste nothing.
3. **The switch**:

   ```
   helm upgrade u-<user> deploy/helm/vibespace-user -n <namespace> --reuse-values \
     --set networkPolicy.ingress.enabled=true \
     --set networkPolicy.ingress.controllerNamespace=<the controller's namespace>
   ```

   and for a controller on the host network one line more: `--set 'networkPolicy.ingress.extraCidrs={<the nodes network>}'`.
   Then read the LIVE object, never the tool's word alone:
   `kubectl -n <namespace> get networkpolicy vibespace-<user>-ingress -o yaml`.
4. **After: the same neighbour check.** Ask the address the pod has NOW: a rebuilt pod has a new one, and a dead address or a pod
   still starting answers nothing either. Read it again (`kubectl -n <namespace> get pods -o wide`), wait until the pod is Ready,
   and open the owner's page. While that page answers, the `curl` of step 1 from the same neighbour, at that address, must print
   `000` (no answer in 5 s); with `extraCidrs` set, from a neighbour on another node too. A code again means one of four things:
   the network plugin does not enforce the policy; or not yet («there is no way to tell from the Kubernetes API when exactly that
   happens»), so ask again after a minute; or `extraCidrs` holds the address the neighbour arrives with; or the neighbour lives
   in a namespace you named.
5. **What must still work**: the owner's page through its address, with a hard reload (for a controller on the host network, with
   its pod and the instance's pod on different nodes); a conversation that answers live for some minutes (its connection stands
   open); a paired machine that dials in ANEW (stop and start its agent: an old connection proves nothing, «it is implementation
   defined as to whether the change will take effect for that existing connection or not»); the metrics scrape; and each caller
   of the list above that the cluster has.

**The way back** is the same upgrade with `networkPolicy.ingress.enabled=false`: with the same chart the object goes and the pod
stays. Read the live list after it (`kubectl -n <namespace> get networkpolicy`) and open the page.

## The release road: a pod asks for its own rebuild (optional, default off)

Three values, all off by default: with them off the chart renders today's objects byte for byte, and an upgrade with a release's
stored values (`--reuse-values`) renders as today. The workload stays a Deployment (one replica, Recreate).

- `rollout.hold: true` renders `paused: true` on the Deployment — **on an upgrade only** (Helm's `.Release.IsUpgrade`: «true if
  the current operation is an upgrade or rollback»; an install never renders it, because a Deployment created held would make
  no pod). A held Deployment keeps its running pod while a new pod template is staged; the pod takes the template only when
  its Deployment is released. On a held release **never** run `kubectl rollout restart` (refused on a paused Deployment) or
  `kubectl rollout status` (it never returns while a template waits); «restart this pod» is a pod delete — and a pod deleted
  while held comes back on the OLD template. What a `helm rollback` does to the hold is NOT read here and is to try at the
  acceptance: whether it renders the templates again or applies the chosen revision's stored objects, and so whether a
  rollback to a revision made without the hold (the install, for one) releases a held Deployment. What is sure: a revision
  made without the hold stores no `paused: true`.
- `podUpdate.generation: <a target's id>` renders, in one upgrade, the pod's env `VIBESPACE_POD_GENERATION` and the
  pod-template annotation `vibespace-built-for` (what a pod is BUILT from) — both change the pod template, so WITHOUT
  `rollout.hold` the pod restarts at that upgrade — and `podStaged` in this release's override fleet file (that one is read
  live, no restart). An id that is not a target's own form (a trailing dash or dot, 41 characters) is refused at render.
- `podRelease.url` + `podRelease.key` (both or neither; written by the owner's stage command, never typed by hand): this pod's
  road to the fleet's release service — the service's ORIGIN (`http://releaser.rollout-system.svc:8080`: a scheme, a host, a
  port; the wire's fixed path is the pod's to add) and the pod's signing seed (the 44-character base64 of 32 raw bytes, the
  wire's form) — written ONLY into this release's
  override fleet file: never an env, never the Deployment. `podRelease.peer` (`{ namespace, podLabels, port }`), only where
  `networkPolicy.enabled`: ONE extra egress entry toward the release service — its namespace AND its pods' labels in one
  entry, one TCP port (a peer without its namespace, with no labels or with a port that is not a number from 1 to 65535 is
  refused at render by the field's name). Name lookups need nothing more there: the egress policy's existing DNS entry admits
  port 53 to the pods of every namespace (a resolver answering on a private or link-local node address is admitted by no entry —
  read on the cluster; one on a PUBLIC node address is admitted by the internet entry, on any port).
- **The pod is the judge of the address.** The pod reads `podRelease.url` by its own parser: the string as written must be its
  own origin (or that and one `/`) — any other form is no road, and the pod stays on the by-hand road. The chart refuses what a
  pattern can see (an upper-case host, a default port written out, a path, a query, a fragment, a user part), and the owner's
  stage command refuses the same forms, and a seed not of the wire's form, before it writes anything.

**The next ordinary upgrade, a fact of this form.** A release's stored values keep `rollout.hold`, so after its pod was
released, the next staging holds it again (wanted); an upgrade typed WITHOUT the hold lifts it — every pod with a staged
template is then rebuilt at once, with no yes (derived from the platform read's row H9; to try at the acceptance).

**A release without the override file** (`presets.volume: false`): the staged mark and the road's field reach no pod there, so
the chart renders neither, and its notes say that this pod cannot ask the release service and stays on the by-hand road. The
hold itself still renders (the owner releases such a release by hand).

## Public URLs / NAT relay (optional)

To expose a machine's port as a shareable public link — or pair two machines
that are both behind NAT — run a small [frp](https://github.com/fatedier/frp)
relay (third-party, Apache-2.0). Setup guide + config template:
[`deploy/frp/`](frp/README.md). Point instances at it via the `frp.*` Helm
values (or `VIBESPACE_FRPS_*` env for a self-run instance). Entirely optional —
without it, device-to-device port forwarding still works over the data plane.
