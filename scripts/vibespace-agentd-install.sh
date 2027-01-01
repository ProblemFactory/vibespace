#!/usr/bin/env bash
# vibespace-agentd standalone installer — run THIS machine as a VibeSpace
# device (Mac / Linux / any box), so a VibeSpace server can reach its
# sessions, files and mounts. No VibeSpace server needed here.
#
#   Reachable machine (you can ssh to it): the VibeSpace UI's "Add machine"
#   already handles it — you don't need this script.
#
#   NAT'd / firewalled machine (laptop, home Mac): use DIAL-OUT — this daemon
#   dials your VibeSpace instance. Make the pairing on VibeSpace's own page (Remote
#   tab, "Pair a device"; docs/device-agent.md): it shows the whole command, of this shape:
#       curl -fsSL <vibespace>/agentd-install.sh | VIBESPACE_DIAL_TOKEN=<t> VIBESPACE_HOST_TOKEN=<h> bash -s -- \
#         --dial wss://<vibespace-host>/api/agentd-dial?device=<id> --allow run,files,sessions,upgrade
#   (the tokens in the environment, never on a command line other users can read; --dial-token / --host-token still work)
#   --allow (lane device-allow-flags, design q-042 D5): what the VibeSpace may do on THIS machine — all, none, or some of
#   run, files, input, socks, lan, sessions, upgrade. It lands in <root>/state/policy.json; only running this command
#   again on this machine changes it (the VibeSpace cannot). Without --allow a re-run keeps the list it already has.
#
# Requires: curl (or wget) + tar. Node is provisioned automatically (into the
# install root, verified against nodejs.org's SHASUMS256.txt) if the machine
# has none — see the NODE RUNTIME block below.
set -euo pipefail

BUNDLE_URL="${VIBESPACE_AGENTD_URL:-}"   # where to fetch agentd.js (a VibeSpace serves it at /agentd.js)
DIAL_URL=""
# verify-r3 B-inst: the pasted command hands the two tokens in the ENVIRONMENT of this shell (`… | VIBESPACE_DIAL_TOKEN=…
# VIBESPACE_HOST_TOKEN=… bash -s -- …`), never in an argv every local user reads through /proc/<pid>/cmdline; the
# --dial-token / --host-token flags still work for commands generated before. Read once and UNSET: nothing this
# installer starts (the daemon's detached fallback inherits our environment, and every session it runs inherits the
# daemon's) ever sees them — the one child that needs the dial token gets it in ITS environment only.
DIAL_TOKEN="${VIBESPACE_DIAL_TOKEN:-}"; HOST_TOKEN="${VIBESPACE_HOST_TOKEN:-}"
unset VIBESPACE_DIAL_TOKEN VIBESPACE_HOST_TOKEN
NODE_BIN_OVERRIDE="${VIBESPACE_NODE_BIN:-}"; NODE_ONLY=""; NO_CHECK=""; ALLOW=""
HUB_ID=""; T0=$(date +%s)   # lane mac-repair-retires-stale: the hub's id (the dial check names it) + when this run began
while [ $# -gt 0 ]; do case "$1" in
  --dial) DIAL_URL="$2"; shift 2;;
  --no-check) NO_CHECK=1; shift;;             # skip the dial check below (lane-pairing ⑤ — ON by default)
  --dial-token) DIAL_TOKEN="$2"; shift 2;;
  --host-token) HOST_TOKEN="$2"; shift 2;;
  --bundle-url) BUNDLE_URL="$2"; shift 2;;
  --node) NODE_BIN_OVERRIDE="$2"; shift 2;;   # use THIS node, skip discovery
  --node-only) NODE_ONLY=1; shift;;           # resolve/provision node, print it, exit (support + tests)
  --allow) ALLOW="$2"; shift 2;;              # lane device-allow-flags: this machine's own allow list (written below)
  --setup) SETUP="$2"; shift 2;;              # lane machine-needs-at-pairing pick 3: mac, sharing, xpra — what this machine will be used for
  --allow=*) ALLOW="${1#--allow=}"; shift;;
  *) echo "unknown arg: $1"; exit 2;;
esac; done

# THE DIAL ADDRESS IS CHECKED BEFORE ANYTHING IS WRITTEN (lane-pairing ⑤, the owner's Mac 2026-09-27: a hand-typed
# address the Mac could not reach was installed anyway and the row said only "offline"). First its scheme, here,
# before anything is fetched; then — once the bundle is on disk — the daemon's OWN dial, once (--dial-check below).
case "$DIAL_URL" in
  ws://*|wss://*|"") ;;
  *) echo "✗ the dial address must start with ws:// or wss:// — got: $DIAL_URL"; exit 2;;
esac

# ROOT: one machine can pair to SEVERAL VibeSpace instances — a dial-out
# install keys its root (daemon + tokens + bundle, each self-upgrading from
# its own server) by the dial host, so instances never clobber each other.
# The standing daemon (ssh-reachable machine) keeps the classic shared root.
if [ -z "${VIBESPACE_DEVICE_ROOT:-}${VIBESPACE_AGENTD_ROOT:-}" ] && [ -n "$DIAL_URL" ]; then
  DIAL_HOST=$(printf '%s' "$DIAL_URL" | sed -E 's|^[a-z]+://([^/:?]+).*|\1|' | tr -cd 'A-Za-z0-9.-')
  ROOT="$HOME/.vibespace/device@${DIAL_HOST:-dial}"
else
  ROOT="${VIBESPACE_DEVICE_ROOT:-${VIBESPACE_AGENTD_ROOT:-$HOME/.vibespace/agentd}}"
fi

VER="${VIBESPACE_AGENTD_VERSION:-standalone}"
mkdir -p "$ROOT/$VER" "$ROOT/state"; chmod 700 "$ROOT" "$ROOT/state"

# ── NODE RUNTIME ─────────────────────────────────────────────────────────────
# A device needs node TWICE: as the daemon's interpreter AND for every
# `#!/usr/bin/env node` agent tool the server ships into ~/.vibespace/bin later
# (the 2.244.4 chicken-and-egg). Demanding a preinstalled node was the #1
# pairing blocker, so: use a suitable one if the machine has it, otherwise
# provision a PRIVATE one into $ROOT/node — no root, no system state, no PATH
# pollution outside this script. The daemon's spawnEnv() prepends its own node
# dir to every child's PATH, so the agent tools resolve too. `rm -rf $ROOT`
# stays a complete uninstall (daemon AND its runtime).
NODE_MIN=18
# pinned LTS; bump via nodejs.org/dist/index.json — v22.23.4 = the Node.js security releases of 2026-10-21 (the hub's floor
# table, src/device-runtime.js NODE_FLOORS, names that advisory; this pin is never below its line's floor)
NODE_VERSION="${VIBESPACE_NODE_VERSION:-v22.23.4}"
NODE_MIRROR="${VIBESPACE_NODE_MIRROR:-https://nodejs.org/dist}"
NODE_FLAVOR="${VIBESPACE_NODE_FLAVOR:-}"             # e.g. -musl with unofficial-builds
PRIV_NODE="$ROOT/node/bin/node"

fetch_quiet() { # url dest
  if command -v curl >/dev/null 2>&1; then curl -fsSL --retry 3 --connect-timeout 20 -o "$2" "$1"
  elif command -v wget >/dev/null 2>&1; then wget -q -O "$2" "$1"
  else echo "need curl or wget"; return 1; fi
}
fetch_show() { # url dest (visible progress — this is a ~40MB download)
  if command -v curl >/dev/null 2>&1; then curl -fL --progress-bar --retry 3 --connect-timeout 20 -o "$2" "$1"
  elif command -v wget >/dev/null 2>&1; then wget -q --show-progress -O "$2" "$1"
  else echo "need curl or wget"; return 1; fi
}
sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | awk '{print $1}'
  elif command -v openssl >/dev/null 2>&1; then openssl dgst -sha256 "$1" | awk '{print $NF}'
  else printf ''; fi
}

# major version of a candidate binary; empty/garbage = unusable. NEVER trips
# set -e (every call is evaluated inside an `if`, and the probe itself || true).
node_major() { "$1" -e 'process.stdout.write(process.versions.node.split(".")[0])' 2>/dev/null || true; }
node_ok() {
  [ -n "${1:-}" ] || return 1
  [ -x "$1" ] || return 1
  _m=$(node_major "$1")
  case "$_m" in ''|*[!0-9]*) return 1;; esac
  [ "$_m" -ge "$NODE_MIN" ]
}
newest_nvm() {
  _l=$(ls -1d "$HOME"/.nvm/versions/node/*/bin/node 2>/dev/null || true)
  [ -n "$_l" ] || return 0
  _p=$(printf '%s\n' "$_l" | sort -V 2>/dev/null | tail -1 || true)
  [ -n "$_p" ] || _p=$(printf '%s\n' "$_l" | sort | tail -1 || true)   # BSD sort has no -V
  printf '%s' "$_p"
}
find_node() {
  # order: explicit override → OUR private copy (durable + version-pinned; an
  # nvm path baked into a launchd plist breaks at the user's next nvm upgrade)
  # → PATH → newest nvm (curl|bash is NON-login: nvm.sh is never sourced — the
  # most common "no node" report on a machine that HAS node) → usual spots.
  for c in "$NODE_BIN_OVERRIDE" "$PRIV_NODE" "$(command -v node 2>/dev/null || true)" \
           "$(newest_nvm)" /opt/homebrew/bin/node /usr/local/bin/node /usr/bin/node \
           "$HOME/.local/bin/node" /snap/bin/node; do
    if node_ok "$c"; then printf '%s' "$c"; return 0; fi
  done
  return 1
}

node_platform() {
  case "$(uname -s)" in
    Linux) NOS=linux;;
    Darwin) NOS=darwin;;
    *) echo "  ✗ no automatic Node install for $(uname -s) — install node ≥$NODE_MIN yourself"; return 1;;
  esac
  case "$(uname -m)" in
    x86_64|amd64) NARCH=x64;;
    aarch64|arm64) NARCH=arm64;;
    armv7l|armv7|armhf) NARCH=armv7l;;
    ppc64le) NARCH=ppc64le;;
    s390x) NARCH=s390x;;
    *) echo "  ✗ no automatic Node install for CPU $(uname -m) — install node ≥$NODE_MIN yourself"; return 1;;
  esac
  # official linux builds are glibc-only; on musl they die with a baffling
  # "not found". Refuse honestly instead of shipping a broken daemon.
  if [ "$NOS" = linux ] && [ -z "$NODE_FLAVOR" ] && \
     { [ -f /etc/alpine-release ] || ldd --version 2>&1 | grep -qi musl || ls /lib/ld-musl-* >/dev/null 2>&1; }; then
    echo "  ✗ this machine uses musl libc (Alpine/OpenWrt) — official Node builds are glibc-only."
    echo "    Install node, then re-run the SAME pairing command:"
    echo "        apk add --no-cache nodejs npm"
    echo "    …or use the musl build:"
    echo "        VIBESPACE_NODE_MIRROR=https://unofficial-builds.nodejs.org/download/release \\"
    echo "        VIBESPACE_NODE_FLAVOR=-musl  <same command>"
    return 1
  fi
}

install_private_node() { # [replace] — `replace`: the pin moved past this install's own node (the headline says so)
  node_platform || return 1
  TARN="node-$NODE_VERSION-$NOS-$NARCH$NODE_FLAVOR.tar.gz"
  TMP="$ROOT/.node-dl.$$"
  rm -rf "$TMP"; mkdir -p "$TMP"
  trap 'rm -rf "$TMP"' EXIT INT TERM
  if [ "${1:-}" = replace ]; then echo "→ installing Node $NODE_VERSION in place of this install's own $PRIV_V"
  else echo "→ no usable Node ≥$NODE_MIN on this machine — installing a private one for VibeSpace only"; fi
  echo "  $NODE_MIRROR/$NODE_VERSION/$TARN"
  echo "  → $ROOT/node   (~40MB download; nothing outside this folder is touched)"
  if ! fetch_show "$NODE_MIRROR/$NODE_VERSION/$TARN" "$TMP/$TARN"; then
    # a device that reaches THIS instance but not nodejs.org (corporate/CN):
    # fall back to the instance's own mirror route, derived from the bundle URL
    # we were handed (it is by definition reachable from here).
    ALT=$(printf '%s' "$BUNDLE_URL" | sed -n -E 's|^(https?://[^/]+).*|\1|p')
    if [ -n "$ALT" ] && fetch_show "$ALT/vibespace-node/$NODE_VERSION/$TARN" "$TMP/$TARN"; then
      echo "  (nodejs.org unreachable — fetched through this VibeSpace instance)"
      NODE_MIRROR="$ALT/vibespace-node"
    else
      echo "  ✗ download failed"; return 1
    fi
  fi
  if ! fetch_quiet "$NODE_MIRROR/$NODE_VERSION/SHASUMS256.txt" "$TMP/SHASUMS256.txt"; then
    echo "  ✗ could not fetch SHASUMS256.txt — refusing to install an unverified runtime"; return 1
  fi
  WANT=$(awk -v f="$TARN" '$2==f {print $1}' "$TMP/SHASUMS256.txt" | head -1 || true)
  GOT=$(sha256_of "$TMP/$TARN" || true)
  if [ -z "$WANT" ]; then echo "  ✗ $TARN is not listed in SHASUMS256.txt (bad version or platform)"; return 1; fi
  if [ -z "$GOT" ]; then
    if [ "${VIBESPACE_NODE_SKIP_VERIFY:-}" = 1 ]; then echo "  ⚠ checksum NOT verified (VIBESPACE_NODE_SKIP_VERIFY=1)"
    else
      echo "  ✗ no sha256sum / shasum / openssl here — cannot verify the download."
      echo "    Install one of them, or re-run with VIBESPACE_NODE_SKIP_VERIFY=1 to accept it unverified."
      return 1
    fi
  elif [ "$GOT" != "$WANT" ]; then
    echo "  ✗ checksum mismatch for $TARN"; echo "      expected $WANT"; echo "      got      $GOT"; return 1
  else
    echo "  ✓ checksum verified"
  fi
  tar -xzf "$TMP/$TARN" -C "$TMP" || { echo "  ✗ extract failed (corrupt download, or no tar/gzip here)"; return 1; }
  SRC="$TMP/node-$NODE_VERSION-$NOS-$NARCH$NODE_FLAVOR"
  [ -x "$SRC/bin/node" ] || { echo "  ✗ unexpected archive layout ($SRC/bin/node missing)"; return 1; }
  # smoke-run BEFORE committing: wrong arch, musl, a noexec $HOME all fail here
  "$SRC/bin/node" -e 'process.exit(0)' 2>/dev/null || {
    echo "  ✗ the downloaded node cannot run on this machine (wrong build, or \$HOME is mounted noexec)"; return 1; }
  # commit atomically: rename inside $ROOT (same filesystem) so a crash can
  # never leave a half-extracted $ROOT/node behind
  rm -rf "$ROOT/node.old"
  if [ -e "$ROOT/node" ]; then mv "$ROOT/node" "$ROOT/node.old"; fi   # NB: `[ ] && mv` would exit under set -e
  mv "$SRC" "$ROOT/node"
  rm -rf "$ROOT/node.old" "$TMP"
  trap - EXIT INT TERM
  echo "  ✓ Node $("$ROOT/node/bin/node" -v) installed at $ROOT/node"
}

# An explicit override that can't run must SAY so — falling through to another
# node silently would bill the user's debugging to the wrong hypothesis.
if [ -n "$NODE_BIN_OVERRIDE" ] && ! node_ok "$NODE_BIN_OVERRIDE"; then
  echo "⚠ --node $NODE_BIN_OVERRIDE is not a usable node ≥$NODE_MIN — ignoring it and looking elsewhere"
fi
# THE PIN MOVED (lane device-node-version — the Node.js security releases of 2026-10-21): this install's OWN node
# ($ROOT/node, provisioned by an earlier run of this script) older than NODE_VERSION is replaced by the pinned one,
# verified like a first provisioning (a rename inside $ROOT — the agent running on the old one keeps its inode until the
# take-over below restarts it). A failed download keeps the one it had (said, not fatal). A node this machine HAD (PATH,
# nvm, /usr/…, --node) is never touched: the hub's Machines card says when it is below the fixed release, with its upgrade
# line. The agent's self-upgrade (landBundle) lands a bundle only — re-running this command is how its node moves.
ver_lt() { # a b → true when version a is older than b (vX.Y.Z; awk, as BSD sort has no -V)
  awk -v a="$1" -v b="$2" 'BEGIN { sub(/^v/, "", a); sub(/^v/, "", b); split(a, x, "."); split(b, y, ".")
    for (i = 1; i <= 3; i++) { if (x[i] + 0 < y[i] + 0) exit 0; if (x[i] + 0 > y[i] + 0) exit 1 }; exit 1 }'
}
PRIV_V=""
if [ -z "$NODE_BIN_OVERRIDE" ] && node_ok "$PRIV_NODE"; then PRIV_V=$("$PRIV_NODE" -v 2>/dev/null || true); fi
if [ -n "$PRIV_V" ] && ver_lt "$PRIV_V" "$NODE_VERSION"; then
  echo "→ this install's own Node $PRIV_V is older than the pinned $NODE_VERSION — replacing it"
  if ! install_private_node replace; then
    echo "  ⚠ Node $NODE_VERSION could not be installed — keeping $PRIV_V for now (run this command again to retry)"
  fi
fi
NODE_BIN="$(find_node || true)"
if [ -z "$NODE_BIN" ]; then
  if ! install_private_node; then
    echo ""
    echo "✗ no Node ≥$NODE_MIN on this machine and the automatic install failed — nothing was changed."
    echo "  Fix it one of these ways, then re-run the SAME pairing command:"
    echo "   • install node:              brew install node | apt install nodejs | apk add nodejs npm"
    echo "   • point at an existing one:  --node /path/to/bin/node"
    echo "   • use a mirror:              VIBESPACE_NODE_MIRROR=https://npmmirror.com/mirrors/node <command>"
    exit 1
  fi
  NODE_BIN="$PRIV_NODE"
  node_ok "$NODE_BIN" || { echo "✗ the installed node at $NODE_BIN is unusable"; exit 1; }
fi
NODE_DIR=$(cd "$(dirname "$NODE_BIN")" 2>/dev/null && pwd || true)
[ -n "$NODE_DIR" ] || { echo "✗ cannot resolve the directory of $NODE_BIN"; exit 1; }
NODE_BIN="$NODE_DIR/$(basename "$NODE_BIN")"
# npm and every `#!/usr/bin/env node` shebang must resolve to THE SAME node
export PATH="$NODE_DIR:$PATH"
printf '%s' "$NODE_BIN" > "$ROOT/state/node-path"     # support breadcrumb
echo "→ node: $NODE_BIN ($("$NODE_BIN" -v))"
if [ "$NODE_ONLY" = 1 ]; then exit 0; fi

if [ -n "$BUNDLE_URL" ]; then
  echo "→ fetching agentd bundle from $BUNDLE_URL"
  fetch_quiet "$BUNDLE_URL" "$ROOT/$VER/vibespace-device.js" || { echo "✗ could not fetch $BUNDLE_URL — this device cannot reach that address. → pick an address this device can reach, in the pairing dialog"; exit 12; }
elif [ -f "./data/bin/vibespace-agentd.js" ]; then
  cp ./data/bin/vibespace-agentd.js "$ROOT/$VER/vibespace-device.js"
else
  echo "no --bundle-url and no local bundle; pass --bundle-url <vibespace>/agentd.js"; exit 1
fi
ln -sfn "$ROOT/$VER" "$ROOT/current"

# THE DIAL CHECK (lane-pairing ⑤): the daemon's own dial, ONE attempt carrying a probe header — the server checks
# the token and answers 200 WITHOUT registering the device. A failure prints its class by name + the remedy and
# exits BEFORE the host token, dial.json or the launchd / systemd unit are written (exit 10 dns · 11 tls · 12
# unreachable · 13 not a VibeSpace dial endpoint · 14 refused by the server · 15 other · 16 the hub cannot read its
# paired machines right now: a wait — run the same command again in a few minutes). --no-check skips it.
if [ -n "$DIAL_URL" ] && [ -z "$NO_CHECK" ]; then
  DHOST=$(printf '%s' "$DIAL_URL" | sed -E 's|^[a-z]+://([^/?]+).*|\1|')
  echo "→ checking that this device can dial ${DHOST}…"
  set +e
  CHECK_OUT=$(VIBESPACE_DIAL_TOKEN="$DIAL_TOKEN" VIBESPACE_DEVICE_ROOT="$ROOT" VIBESPACE_AGENTD_ROOT="$ROOT" "$NODE_BIN" "$ROOT/current/vibespace-device.js" --dial-check "$DIAL_URL" 2>&1)
  CHECK_RC=$?
  set -e
  printf '%s\n' "$CHECK_OUT" | sed 's/^/  /'
  if [ "$CHECK_RC" -eq 16 ]; then
    echo "… nothing was installed yet — $DHOST cannot read its paired machines right now; run this same command again in a few minutes"
    exit "$CHECK_RC"
  fi
  if [ "$CHECK_RC" -ne 0 ]; then
    echo "✗ nothing was installed — the device cannot dial $DHOST: $(printf '%s' "$CHECK_OUT" | head -1)"
    exit "$CHECK_RC"
  fi
  # lane mac-repair-retires-stale: the hub names itself in its answer (an older hub does not) — kept in dial.json below
  HUB_ID=$(printf '%s\n' "$CHECK_OUT" | sed -n 's/^hub id: \(vh-[0-9a-f]\{16\}\)$/\1/p' | head -1)
fi

# THE ALLOW LIST (lane device-allow-flags, design q-042 D5): written by the agent's OWN parser (`--write-policy`, PURE
# src/device-policy.js) into state/policy.json at 0600 — BEFORE the host token, dial.json or the unit: an unknown flag
# stops here (exit 2) with nothing installed. The daemon reads it when it starts (the take-over below restarts it).
if [ -n "$ALLOW" ]; then
  if ! VIBESPACE_DEVICE_ROOT="$ROOT" VIBESPACE_AGENTD_ROOT="$ROOT" "$NODE_BIN" "$ROOT/current/vibespace-device.js" --write-policy "$ALLOW"; then
    echo "✗ nothing was installed — the --allow list was refused (above)"; exit 2
  fi
fi

# node-pty for TERMINAL sessions (B-0d70): the daemon bundle is zero-dep, but a
# terminal-on-dial session opens a real device-side pty via node-pty. Best-
# effort install into the agentd root (node-pty ships prebuilds for mac/linux/
# win — usually just a download, no compiler). CHAT/files/mounts never need it,
# so a failure here is non-fatal (terminal shows a clear message if it's
# missing). Skip if already present.
# the check must SPAWN a real pty, not just require() the module — a broken
# spawn-helper loads fine and then fails every terminal with 'posix_spawnp
# failed' (real Mac report on node 25 + node-pty stable); the beta line is
# what VS Code ships and carries the macOS spawn fixes.
pty_ok() {
  "$NODE_BIN" -e "const pty=require('$ROOT/node_modules/node-pty');const p=pty.spawn('sh',['-c','exit 0'],{name:'xterm',cols:8,rows:4,cwd:process.env.HOME});p.onExit(()=>process.exit(0));setTimeout(()=>process.exit(1),4000);" >/dev/null 2>&1
}
# npm from the SAME node (a provisioned runtime ships its own; a system node
# may have none at all — then terminal sessions are simply unavailable)
NPM_BIN="$NODE_DIR/npm"
[ -x "$NPM_BIN" ] || NPM_BIN="$(command -v npm 2>/dev/null || true)"
if ! pty_ok; then
  if [ -z "$NPM_BIN" ]; then
    echo "  ⚠ no npm alongside this node — terminal sessions unavailable on this device (chat/files/mounts still work)"
  else
  echo "→ installing node-pty for terminal sessions (best-effort)…"
  ( cd "$ROOT" && { [ -f package.json ] || echo '{"name":"vibespace-agentd-deps","private":true}' > package.json; }
    "$NPM_BIN" install --no-audit --no-fund --loglevel=error node-pty >/dev/null 2>&1 ) || true
  if pty_ok; then
    echo "  ✓ node-pty ready (pty spawn verified)"
  else
    echo "  ⚠ stable node-pty can't spawn a pty on this node — trying node-pty@beta…"
    ( cd "$ROOT" && "$NPM_BIN" install --no-audit --no-fund --loglevel=error node-pty@beta >/dev/null 2>&1 ) || true
    if pty_ok; then echo "  ✓ node-pty (beta) ready (pty spawn verified)"
    else echo "  ⚠ terminal sessions unavailable on this device — chat/files/mounts still work"; fi
  fi
  fi
fi

# host token: provided (from pairing) or minted locally
if [ -n "$HOST_TOKEN" ]; then ( umask 077; printf '%s' "$HOST_TOKEN" > "$ROOT/state/token" )
elif [ ! -f "$ROOT/state/token" ]; then
  "$NODE_BIN" -e 'process.stdout.write("vsht_"+require("crypto").randomBytes(24).toString("hex"))' > "$ROOT/state/token"
fi
chmod 600 "$ROOT/state/token"
echo "→ host token at $ROOT/state/token"
# lane lg-remote-hardening (design q-042 D3 half b): a pairing run here is the person re-trusting a hub — the hub key this
# device pinned is forgotten; the next hub that proves its key under this token is pinned
rm -f "$ROOT/state/hub.pub"
# THE RELEASE-KEY PIN RESETS (design q-042 D2): a (re-)pair is the owner's own act — a new trust-on-first-use. The bundle
# just landed pins ITS release keys at its first start (src/agentd/agentd.js) — when it carries none (a build before the
# first signed release), the first validly signed update it is offered; a lost release key is recovered this way. The
# version floor resets with it (fix r2: the newest version this install ran — a re-pair may land an older hub's agent).
rm -f "$ROOT/state/trusted-keys.json" "$ROOT/state/release-floor.json"

# Persist the dial config so the daemon can start ARGLESS forever after (it
# re-dials from state/dial.json; no tokens in any unit file or argv).
export VIBESPACE_DEVICE_ROOT="$ROOT"
export VIBESPACE_AGENTD_ROOT="$ROOT" # legacy bundle compat
if [ -n "$DIAL_URL" ]; then
  # the token in the writer's ENVIRONMENT (verify-r3 B-inst — it rode this node's argv); atomic at 0600; + the hub's id
  # when the dial check learned it (lane mac-repair-retires-stale — not a secret: the address of a hub, never a key)
  VIBESPACE_DIAL_TOKEN="$DIAL_TOKEN" "$NODE_BIN" -e 'const fs=require("fs"),f=process.argv[1],t=f+".tmp-"+process.pid,h=process.argv[3]||"";try{fs.unlinkSync(t)}catch{};fs.writeFileSync(t,JSON.stringify({url:process.argv[2],token:process.env.VIBESPACE_DIAL_TOKEN||"",...(/^vh-[0-9a-f]{16}$/.test(h)?{hub:h}:{})}),{mode:0o600});fs.renameSync(t,f)' \
    "$ROOT/state/dial.json" "$DIAL_URL" "$HUB_ID"
  echo "→ dial config persisted ($ROOT/state/dial.json)"
fi

# >>> B-8475 THE IMAGE'S USER BOOT HOOK — its functions (scripts/test-agent-lock.mjs runs this part in a real bash; the hub's
# ssh unpair ships it, up to its end marker, on `bash -s` stdin and calls drop_hook_block) >>>
# A container has no supervisor (the fleet image: no systemd), but its entrypoint (deploy/docker/entrypoint.sh, installed as
# /usr/local/bin/vibespace-entrypoint) runs ~/.vibespace-init.sh at every start. There THIS installer registers the agent's
# START — one marked block per root, right under the hook's `#!` line (a hand-written hook may end in `exit 0`) — so a
# recreated container brings the agent back from its own files. A re-install replaces its own block; a retired older
# install's block, a supervised re-install's and an ssh unpair's leave. The hook is written THROUGH its real file (a
# symlinked hook keeps its link, the file its mode) and only a whole begin…end pair is ever removed. A block left behind
# does nothing once its root is gone (it tests the agent's files first).
HOOK="$HOME/.vibespace-init.sh"
HOOK_RUNNER=/usr/local/bin/vibespace-entrypoint
hook_runs_here() { # this image runs the user boot hook at every container start: its entrypoint is there and names the hook
  [ -x "$HOOK_RUNNER" ] && grep -qF '.vibespace-init.sh' "$HOOK_RUNNER" 2>/dev/null
}
hook_block() { # the block for $KEY / $ROOT, at install time — the start under THE DEVICE AGENT'S OWN ENV RULE (below). The
  # whole block is a SUBSHELL that starts the agent and ends at once: the agent is never the hook's child (a person's hook
  # that ends in `wait` returns; setsid does not fork inside a non-interactive shell's job) and no variable is left set
  local R; R=$(printf '%q' "$ROOT")
  cat <<HOOK_EOF
# >>> vibespace-device $KEY >>> (written by its installer: the device agent's start at every container start)
( R=$R
  if [ -s "\$R/state/dial.json" ] && [ -e "\$R/current/vibespace-device.js" ]; then
    N=\$(cat "\$R/state/node-path" 2>/dev/null); [ -x "\$N" ] || N=\$(command -v node)
    S=nohup; command -v setsid >/dev/null 2>&1 && S=setsid
    # the device agent's env rule (src/agent-env.js daemonEnv: a DENY list — the hub's own agent is born so): the
    # entrypoint's proxy, CA store, locale stay; VIBESPACE_* but the agent's own, npm_*, AGENT_BROWSER_* and these go.
    # The DEVICE's own start is daemonEnv WITHOUT a credential drop list — as the agent's own restart and this installer's
    # first start (the hub's local agent also drops the harness credential names: its env is the hub's)
    for V in \$(env | sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/\1/p'); do
      case "\$V" in
        VIBESPACE_API|VIBESPACE_SESSION_TOKEN|VIBESPACE_TASK_ID|VIBESPACE_REMOTE_SID|VIBESPACE_REMOTE_RETRY|VIBESPACE_KEEPER_DIR|VIBESPACE_INSTANCE_NAME|VIBESPACE_DEVICE_ROOT|VIBESPACE_AGENTD_ROOT|VIBESPACE_NODE_MODULES|VIBESPACE_AGENTD_VERSION|VIBESPACE_INPUT_STUB_FILE|VIBESPACE_DIROPS_TEST|VIBESPACE_SYSINFO_ROOT|VIBESPACE_MIC_HELPER|VIBESPACE_SOUND_FFMPEG|VIBESPACE_NODE_MIRROR|VIBESPACE_RUNTIME_SWITCH|VIBESPACE_RUNTIME_REEXEC) ;;
        VIBESPACE_*|npm_*|AGENT_BROWSER_*|PORT|HOST|NODE_ENV|NODE_OPTIONS|CLAUDE_CODE_OAUTH_TOKEN|CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR) unset "\$V" ;;
      esac
    done
    if [ -n "\$N" ]; then
      VIBESPACE_DEVICE_ROOT="\$R" VIBESPACE_AGENTD_ROOT="\$R" "\$S" "\$N" "\$R/current/vibespace-device.js" </dev/null >>"\$R/state/agentd.out" 2>&1 &
    fi
  fi )
# <<< vibespace-device $KEY <<<
HOOK_EOF
}
hook_file() { # the hook's REAL file — a symlinked hook is written through its link
  readlink -f "$HOOK" 2>/dev/null || printf '%s\n' "$HOOK"
}
hook_put() { # $1 = the new text, written beside $2 (the real file) → renamed over it, the old file's mode kept; a hook that
  # belongs to ANOTHER user (a root `kubectl exec` over the person's file, a hook made root's on purpose) is never replaced
  if [ -e "$2" ] && [ ! -O "$2" ]; then rm -f "$1"; echo "  ⚠ $HOOK belongs to another user — left as it is" >&2; return 1; fi
  chmod --reference="$2" "$1" 2>/dev/null || chmod "$(stat -c %a "$2" 2>/dev/null || stat -f %Lp "$2" 2>/dev/null || echo 600)" "$1" 2>/dev/null || true
  mv -f "$1" "$2" || { rm -f "$1"; return 1; }
}
drop_hook_block() { # $1 = a key — its whole begin…end block leaves; a begin without its end is LEFT, and said
  [ -f "$HOOK" ] || return 0
  grep -qF "# >>> vibespace-device $1 >>>" "$HOOK" || return 0   # nothing of this key's: a hand-written hook is never rewritten
  local T rc=0; T=$(hook_file)
  awk -v b="# >>> vibespace-device $1 >>>" -v e="# <<< vibespace-device $1 <<<" 'index($0, b) == 1 && !skip { skip = 1; next } skip && index($0, e) == 1 { skip = 0; next } !skip { print } END { if (skip) exit 3 }' "$T" > "$T.vs-tmp.$$" || rc=$?
  if [ "$rc" -ne 0 ]; then
    rm -f "$T.vs-tmp.$$"
    if [ "$rc" -eq 3 ]; then echo "  ⚠ $HOOK holds the start of the vibespace-device $1 block but not its end — left as it is (remove that block by hand)" >&2
    else echo "  ⚠ $HOOK could not be rewritten (nothing could be written beside $T) — left as it is" >&2; fi
    return 1
  fi
  hook_put "$T.vs-tmp.$$" "$T"
}
register_boot_hook() { # this root's block, once, right under the hook's `#!` line (at the very top of a hook without one)
  [ -O "$HOME" ] || { echo "  ⚠ $HOME belongs to another user — the start is not registered in its boot hook" >&2; return 1; }
  if [ ! -e "$HOOK" ]; then ( umask 077; printf '#!/bin/bash\n# ~/.vibespace-init.sh: run by this container'"'"'s entrypoint at every start (the image'"'"'s user boot hook)\n' > "$HOOK" ) || return 1; fi
  drop_hook_block "$KEY" || return 1
  local T; T=$(hook_file)
  hook_block > "$T.vs-blk.$$" || { rm -f "$T.vs-blk.$$"; return 1; }
  awk -v f="$T.vs-blk.$$" 'function blk(  l) { while ((getline l < f) > 0) print l; close(f); put = 1 } NR == 1 && /^#!/ { print; blk(); next } NR == 1 { blk() } { print } END { if (!put) blk() }' "$T" > "$T.vs-tmp.$$" || { rm -f "$T.vs-blk.$$" "$T.vs-tmp.$$"; return 1; }
  rm -f "$T.vs-blk.$$"
  hook_put "$T.vs-tmp.$$" "$T"
}
root_of_pid() { # $1 = a live pid → the root its agent runs with, by the agent's own rule (src/agentd/lock-holder.js: DEVICE_ROOT,
  # else AGENTD_ROOT, else <HOME>/.vibespace/agentd), or nothing when its environment cannot be read (no /proc; another user's)
  [ -r "/proc/$1/environ" ] || return 0
  tr '\0' '\n' 2>/dev/null < "/proc/$1/environ" | awk 'index($0, "VIBESPACE_DEVICE_ROOT=") == 1 && !sd { sd = 1; d = substr($0, 23) } index($0, "VIBESPACE_AGENTD_ROOT=") == 1 && !sa { sa = 1; a = substr($0, 23) } index($0, "HOME=") == 1 && !sh { sh = 1; h = substr($0, 6); sub(/\/+$/, "", h) } END { if (d != "") print d; else if (a != "") print a; else if (h != "") print h "/.vibespace/agentd" }' || true
}
same_root() { # $1 $2 = two roots → 0 when they are ONE folder: compared canonically (a symlinked spelling of a root is that root —
  # the image's /home/vibe → /home/<name>); a folder that cannot be entered is compared as written, its trailing / dropped
  local a b
  a=$(cd -P "$1" 2>/dev/null && pwd -P) || a=${1%/}
  b=$(cd -P "$2" 2>/dev/null && pwd -P) || b=${2%/}
  [ "$a" = "$b" ]
}
# <<< B-8475 <<<
# >>> r8020 THE KILL LAW AT THE INSTALLER >>>
# A SIGNAL GOES ONLY TO THE PROCESS THE CHECK SAW (主开发 r8020). The installer ends a running agent by the number in its lock — a record
# with no start — so the agent's START is read at the check (beside its command line and its folder, as before) and read again and
# equal at EVERY signal, the hard one after the wait too. A start that differs (the number handed to another process, a reboot, a
# zombie): that process is not ours, nothing is sent, and the old agent is taken as gone. Where the agent's OWN birth record stands
# (state/agentd.birth, written by the agent itself since 2.369.430) and names that pid on this boot, the start must equal it too; an
# agent older than 430 has none: the start captured at the check is its identity (a missing record never refuses by itself). A
# start that cannot be read is NOT READ — not gone and not ours: nothing is signalled, said by name with the command a person can run.
# vs_same_proc is src/proc-identity.js procIdentityShellFns() VERBATIM (test-agent-lock pins it byte for byte): the tree's own token
# forms — Linux /proc/<pid>/stat field 22 counted after the LAST ') ' as l<ticks>; elsewhere `ps -o lstart=` in the C locale and UTC
# as u<…>. It is always called with its three words (set -u) and in a test's place (if / while / ||: set -e reads no failure in it).
vs_same_proc() {
  VS_SAME_WHY=unknown-identity
  case "$1" in ''|*[!0-9]*) return 1;; esac
  [ -n "$2" ] || return 1
  if [ -n "$3" ] && [ -r /proc/sys/kernel/random/boot_id ] && [ "$(cat /proc/sys/kernel/random/boot_id)" != "$3" ]; then VS_SAME_WHY=gone; return 1; fi
  vs_sp_cur=; vs_sp_state=
  if [ -r "/proc/$1/stat" ]; then
    vs_sp_st=$(cat "/proc/$1/stat" 2>/dev/null)
    vs_sp_rest=${vs_sp_st##*) }
    vs_sp_t=$(printf '%s\n' "$vs_sp_rest" | cut -d' ' -f20)
    [ -n "$vs_sp_st" ] && [ -n "$vs_sp_t" ] && { vs_sp_cur=l$vs_sp_t; vs_sp_state=$(printf '%s\n' "$vs_sp_rest" | cut -d' ' -f1); }
  fi
  if [ -z "$vs_sp_cur" ]; then
    vs_sp_ps=$(LC_ALL=C LANG=C TZ=UTC0 ps -p "$1" -o lstart= 2>/dev/null); vs_sp_rc=$?
    vs_sp_ps=$(printf '%s\n' "$vs_sp_ps" | sed 's/^ *//;s/ *$//;s/  */ /g')
    if [ -n "$vs_sp_ps" ]; then vs_sp_cur=u$vs_sp_ps; elif [ "$vs_sp_rc" != 1 ]; then VS_SAME_WHY=unknown; return 1; fi
  fi
  [ -n "$vs_sp_cur" ] || { VS_SAME_WHY=gone; return 1; }
  case "$vs_sp_cur" in u*) case "$2" in p*)
    vs_sp_old=$(ps -p "$1" -o lstart= 2>/dev/null | sed 's/^ *//;s/ *$//;s/  */ /g'); vs_sp_tok=$(printf '%s\n' "$2" | sed 's/^p//;s/^ *//;s/ *$//;s/  */ /g')
    if [ -n "$vs_sp_old" ] && [ "$vs_sp_old" = "$vs_sp_tok" ]; then VS_SAME_WHY=same; return 0; fi
    VS_SAME_WHY=unknown; return 1;; esac;; esac
  case "$vs_sp_cur" in l*) case "$2" in l*) ;; *) VS_SAME_WHY=unknown; return 1;; esac;; *) case "$2" in u*) ;; *) VS_SAME_WHY=unknown; return 1;; esac;; esac
  [ "$vs_sp_cur" = "$2" ] || { VS_SAME_WHY=pid-recycled; return 1; }
  case "$vs_sp_state" in Z|X|x) VS_SAME_WHY=zombie; return 1;; esac
  VS_SAME_WHY=same; return 0
}
vs_ended() { vs_e=; [ -r "/proc/$1/stat" ] && while IFS= read -r vs_l; do vs_e=$vs_l; done 2>/dev/null < "/proc/$1/stat"; vs_e=${vs_e##*) }; case "$vs_e" in [Xx]' '*) return 0 ;; Z' '*) [ ! "$(printf '%s\n' "$vs_e" | cut -d' ' -f18)" -gt 1 ] ;; *) return 1 ;; esac; }
seen_start() { # $1 = a pid → SEEN_START = its start token now ('' when gone or not read) · SEEN_WHY = the twin's word for it
  vs_sp_cur=; vs_same_proc "$1" l0 "" >/dev/null 2>&1 || true   # the twin reads the start (vs_sp_cur) before it compares; l0 is no start
  SEEN_START=$vs_sp_cur; SEEN_WHY=$VS_SAME_WHY
}
birth_start_of() { # $1 = an agent's root, $2 = a pid → the start the agent's OWN birth record gives for THAT pid on THIS boot, or nothing
  local f="$1/state/agentd.birth" b bp bs bb
  [ -r "$f" ] || return 0
  b=$(cat "$f" 2>/dev/null) || return 0
  bp=$(printf '%s' "$b" | sed -n 's/.*"pid":\([0-9][0-9]*\).*/\1/p')
  bs=$(printf '%s' "$b" | sed -n 's/.*"start":"\([^"]*\)".*/\1/p')
  bb=$(printf '%s' "$b" | sed -n 's/.*"boot":"\([^"]*\)".*/\1/p')
  { [ -n "$bs" ] && [ "$bp" = "$2" ]; } || return 0
  if [ -n "$bb" ] && [ -r /proc/sys/kernel/random/boot_id ] && [ "$(cat /proc/sys/kernel/random/boot_id)" != "$bb" ]; then return 0; fi
  printf '%s' "$bs"
}
seen_agent() { # $1 = the lock's pid, $2 = the agent's root → 0 with SEEN_START = the ONE process every signal may reach; else 1 with
  # SEEN_WHY = gone (no such process now) | not-ours (its start differs from the agent's own birth record, in the same form) | not-read
  # (no start read now, or one read in another form than the record's)
  local bs
  seen_start "$1"
  if [ -z "$SEEN_START" ]; then if [ "$SEEN_WHY" != gone ]; then SEEN_WHY=not-read; fi; return 1; fi
  bs=$(birth_start_of "$2" "$1")
  if [ -n "$bs" ] && [ "$bs" != "$SEEN_START" ]; then if [ "${bs:0:1}" != "${SEEN_START:0:1}" ]; then SEEN_WHY=not-read; else SEEN_WHY=not-ours; fi; SEEN_START=; return 1; fi   # r8037: another FORM (a ps read beside a /proc record) is not read, never not ours
  SEEN_WHY=ok; return 0
}
signal_seen() { # $1 = pid, $2 = the start the check saw, $3 = TERM | KILL → 0 sent (it was still that process) · 1 not ours now (gone,
  # another start, a zombie): nothing sent · 2 not read: nothing sent
  if ! vs_same_proc "$1" "$2" ""; then if [ "$VS_SAME_WHY" = unknown ]; then return 2; fi; return 1; fi
  kill -$3 "$1" 2>/dev/null || true
  return 0
}
end_seen() { # $1 = pid, $2 = the start the check saw → SIGTERM, a wait (up to 5 s) while it is still that process, then SIGKILL ONLY
  # to it → 0 ended (or gone, or another process holds the number now: nothing more sent) · 2 not read (nothing more sent) · 3 still there
  local rc=0 w=0
  signal_seen "$1" "$2" TERM || rc=$?
  if [ "$rc" = 1 ]; then return 0; fi; if [ "$rc" = 2 ]; then return 2; fi
  while [ $w -lt 5 ] && vs_same_proc "$1" "$2" ""; do sleep 1; w=$((w+1)); done
  rc=0; signal_seen "$1" "$2" KILL || rc=$?
  if [ "$rc" = 1 ]; then return 0; fi; if [ "$rc" = 2 ]; then return 2; fi
  sleep 1
  if vs_same_proc "$1" "$2" ""; then return 3; fi
  if [ "$VS_SAME_WHY" = unknown ]; then return 2; fi
  return 0
}
left_as_is() { # $1 = what was seen, $2 = what the person can do → THE RUNNING AGENT IS LEFT AS IS (主开发 r8036 / r8037): the words say the
  # truth of the machine, and the install ENDS here with its own code (20) — the hub's road that runs the installer turns it into these words
  echo "$1"
  echo "  the new pairing is written: an agent of 2.170 or later takes it within about 30 s; an older agent keeps its old pairing until it is stopped"
  if [ -n "${ALLOW:-}" ]; then echo "  (its allow list is read when it starts — it takes effect at its next start)"; fi
  echo "  NOT run: the supervisor's unit, the check that the agent runs, and the retire of older installs — they run when this command is run again"
  echo "$2"
  exit 20
}
end_unlocked_agent() { # $1 = an agent's root whose lock names NO live agent → THE LAWFUL COVER (主开发 r8036): the agent's OWN birth record
  # names one process by its number AND its start (on this boot) — while it is that process, it is ended by end_seen. A dead or reused
  # number is left; an agent older than 2.369.430 has no record and is left, as it was in the release (no signal by a pattern, ever)
  local f="$1/state/agentd.birth" b bp bs bb rc
  [ -r "$f" ] || return 0
  b=$(cat "$f" 2>/dev/null) || return 0
  bp=$(printf '%s' "$b" | sed -n 's/.*"pid":\([0-9][0-9]*\).*/\1/p')
  bs=$(printf '%s' "$b" | sed -n 's/.*"start":"\([^"]*\)".*/\1/p')
  bb=$(printf '%s' "$b" | sed -n 's/.*"boot":"\([^"]*\)".*/\1/p')
  { [ -n "$bp" ] && [ -n "$bs" ]; } || return 0
  if ! vs_same_proc "$bp" "$bs" "$bb"; then
    if [ "$VS_SAME_WHY" = unknown ]; then left_as_is "→ this folder's own record names an agent (pid $bp) that the lock does not, and its start could not be read here: it is NOT stopped" "  if it still runs, stop it yourself, then run this command again: kill $bp"; fi
    return 0
  fi
  echo "→ an agent of this folder runs without its lock (pid $bp, by its own birth record) — stopping it"
  rc=0; end_seen "$bp" "$bs" || rc=$?
  if [ "$rc" = 2 ]; then left_as_is "→ the agent (pid $bp) was sent the stop signal, but its start could not be read again: it may have stopped, or still run (nothing more was sent)" "  if it still runs, stop it yourself, then run this command again: kill $bp"; fi
  if [ "$rc" = 3 ]; then echo "→ pid $bp won't die (often: stuck on a dead network mount) — a new agent may run beside it until it does; clear the stuck mount (or reboot) and re-run this command"; fi
  return 0
}
stop_sibling_agent() { # $1 = a retired sibling's folder under ~/.vibespace → its detached agent (ppid 1) holding the sibling's lock is
  # stopped only when its command line names vibespace-device, it is an agent of THAT root (B-8475), and (r8020) only the process the
  # check saw: its start read at the check and again at every signal
  local N="$1" SP SR rc
  SP=$(cat "$HOME/.vibespace/$N/state/agentd.lock" 2>/dev/null || true)
  case "$SP" in ''|*[!0-9]*) SP="";; esac
  if [ -n "$SP" ] && kill -0 "$SP" 2>/dev/null; then
    case "$(ps -p "$SP" -o command= 2>/dev/null || true)" in
      *vibespace-device*)
        # B-8475: …and only when it is an agent of THAT root (a recreated container's fresh pids can give it to another)
        SR=$(root_of_pid "$SP")
        if [ -n "$SR" ] && ! same_root "$SR" "$HOME/.vibespace/$N"; then
          echo "  ⚠ $N's lock names pid $SP, an agent of another root ($SR) — not stopped"
        elif ! seen_agent "$SP" "$HOME/.vibespace/$N"; then
          case "$SEEN_WHY" in
            not-read) echo "  ⚠ $N's agent (pid $SP) was not stopped: its start could not be read here, so it cannot be told from a process that took its number — stop it yourself: kill $SP";;
            not-ours) echo "  ⚠ $N's lock names pid $SP, which looks like its agent but is not the one its own record names — not stopped (if it is $N's agent, stop it yourself; it may be another program that took the number)";;
            *) echo "  $N's agent (pid $SP) is gone — nothing to stop";;
          esac
        else
          rc=0; end_seen "$SP" "$SEEN_START" || rc=$?
          if [ "$rc" = 2 ]; then echo "  ⚠ $N's agent (pid $SP) was not stopped further: its start could not be read again — stop it yourself: kill $SP"; fi
          if [ "$rc" = 3 ]; then echo "  ⚠ $N's agent (pid $SP) did not end (often: stuck on a dead network mount)"; fi
        fi
        ;;
    esac
  fi
}
# <<< r8020 <<<
# >>> B-a40d THE HUB'S TEARDOWN >>>
# THE HUB's TEARDOWN OF A DIAL-OUT (row B-a40d's second place; 主开发 r8037 / r8747 / r8749 / r8804; lane bl-windows). The hub sends ONE
# text, on `bash -s`, ONCE (src/server/dial-teardown.js teardownScript): its first line `set -- '<the folder's name>'`, then its own GUARD
# (the word has the folder name's shape and nothing else, HOME is set: else it refuses — nothing signalled, nothing removed), then this
# file's B-8475 and r8020 blocks and this one (functions only), then `vs_hub_teardown "$1"`. It ends, each only while it is still that
# process (vs_same_proc, read again at every signal): the agent by its OWN birth record, each conversation it holds by its own meta (one
# whose meta's OWN status field says it ended is skipped: neither judged nor said). Never by a pattern. A START IS ONE VALUE from its read
# to its compare (r8804 (1): a Mac's start, «uThu Dec 3 10:00:00 2026», holds spaces): each judged process is kept as its own pair in
# two arrays, never in a word list. A number of nought or one is never judged, signalled or said; a number past seven digits is one entry
# «not read». THE RUN'S OWN DEADLINE (r8804 (2)): 20 s of its own clock, read before EVERY act that signals or removes (the supervisors'
# stop, the hook block, each signal, each removal) — past it nothing more is done, what was not done is LEFT «time» and the end line says
# «why=time»; the supervisors are ASKED, never waited on past their share (systemctl --no-block; launchd's stop in the background, waited
# for only until 10 s of the budget are left for the signals — r8930 (2)). ONE shared wait: SIGTERM to all, at most 5 s for all,
# then SIGKILL to each still standing. «ended» counts only a process this run judged and then SAW end (gone, another start, a zombie).
# What no record proves, or what was not read, differs or still stands, is LEFT and SAID; then the folder is KEPT (a live writer's folder
# is never removed under it) and only its dial record and sign-in file go, so that it can no longer dial. Else the folder goes: never
# with a trailing slash or a glob; a link alone, as a link; on its own file system where this machine's rm can be told so
# (--one-file-system); its presence is READ after and said. ONE end line, the last: VS_TEARDOWN <done|kept>[ why=time] agent=<…>
# pid=<n|-> ended=<n> nleft=<n> left=<pid|-:why,… at most 8> folder=<…>
vs_td_pid() { # $1 = a process number as a record holds it → 0 it may name ONE other process (2…9999999, no leading nought) · 1 refused at
  # the read (empty, 0 = the caller's own group, 1 = init, a leading nought, not digits): never judged, signalled or said · 2 past its bound
  case "$1" in ''|0*|1|*[!0-9]*) return 1;; esac
  [ ${#1} -le 7 ] || return 2
  return 0
}
vs_td_late() { # the run's OWN deadline: past $lim seconds of its own clock ($SECONDS from t0) — and once past, it stays past
  [ -n "$late" ] && return 0
  [ $((SECONDS - t0)) -ge "$lim" ] || return 1
  late=1; return 0
}
vs_td_left() { # $1 = a number (- when it is past its bound or not read in time), $2 = why → one entry of the end line (8 at most), all counted
  nleft=$((nleft+1)); if [ "$nleft" -le 8 ]; then left="$left,$1:$2"; fi; return 0
}
vs_td_judged() { # $1 = pid, $2 = its start → kept as ITS OWN PAIR (the start whole, spaces and all), judged and signalled by its index
  tp[$n]=$1; ts[$n]=$2; n=$((n+1))
}
vs_hub_teardown() { # $1 = the folder's name, guarded before this file's blocks → ONE end line
  local root="$HOME/.vibespace/$1" key t0=$SECONDS lim=20 late="" bj="" n=0 i p w left="" nleft=0 ended=0 agent=none apid=- b bp bs bb lr lp lrc brc crc f cp cs killed="" kept="" fs onefs=""
  local -a tp ts
  key=$(printf '%s' "$1" | tr -c 'A-Za-z0-9.-' '-' | sed 's/-*$//')   # the installer's own rule (KEY, below): the unit's, the label's and the hook block's key
  vs_td_late || systemctl --user --no-block disable --now "vibespace-device-$key.service" >/dev/null 2>&1 || true
  # launchd's stop is ASKED in the background, its client's streams let go (it never holds the hub's answer open): a stuck agent's
  # bootout waits for its job's exit timeout, so the run waits for it only until 10 s of its own budget are left for the signals
  if ! vs_td_late; then ( exec >/dev/null 2>&1 </dev/null; launchctl bootout "gui/$(id -u)/cc.vibespace.device.$key" ) & bj=$!; fi
  vs_td_late || drop_hook_block "$key" 1>&2 || true
  w=0; while [ -n "$bj" ] && kill -0 "$bj" 2>/dev/null && [ $((SECONDS - t0)) -lt $((lim - 10)) ]; do sleep 0.1; w=$((w+1)); done
  if [ ! -e "$root" ] && [ ! -L "$root" ]; then echo "VS_TEARDOWN done agent=none pid=- ended=0 nleft=0 left= folder=absent"; return 0; fi
  # the agent, by its OWN birth record (pid, start, boot — written by the agent itself since 2.369.430); a record with no start proves nothing
  b=; [ -r "$root/state/agentd.birth" ] && b=$(cat "$root/state/agentd.birth" 2>/dev/null)
  bp=$(printf '%s' "$b" | sed -n 's/.*[{,]"pid":\([0-9][0-9]*\).*/\1/p' | head -1)
  bs=$(printf '%s' "$b" | sed -n 's/.*[{,]"start":"\([^"]*\)".*/\1/p' | head -1)
  bb=$(printf '%s' "$b" | sed -n 's/.*[{,]"boot":"\([^"]*\)".*/\1/p' | head -1)
  lr=; [ -r "$root/state/agentd.lock" ] && lr=$(head -c 64 "$root/state/agentd.lock" 2>/dev/null | tr -cd '0-9')
  lrc=0; vs_td_pid "$lr" || lrc=$?; lp=; [ "$lrc" = 0 ] && lp=$lr
  brc=0; vs_td_pid "$bp" || brc=$?
  if [ "$brc" = 2 ]; then agent=left-not-read
  elif [ "$brc" = 0 ] && [ -n "$bs" ]; then
    if vs_same_proc "$bp" "$bs" "$bb"; then vs_td_judged "$bp" "$bs"; agent=judged; apid=$bp
    elif [ "$VS_SAME_WHY" = unknown ]; then agent=left-not-read; apid=$bp
    else agent=gone; fi
  fi
  # no record names a live agent, yet its lock's number answers: an agent this run cannot prove — LEFT, its number SAID, never signalled.
  # The lock's number is set aside only where the record PROVED that number is not the agent now (gone: no process, or another start)
  if [ "$agent" = none ] || [ "$agent" = gone ]; then
    if [ "$lrc" = 2 ]; then agent=left-not-read
    elif [ -n "$lp" ] && { [ "$agent" = none ] || [ "$lp" != "$bp" ]; } && kill -0 "$lp" 2>/dev/null && ! vs_ended "$lp"; then
      if [ "$agent" = gone ]; then agent=left-differs; else agent=left-no-birth; fi; apid=$lp
    fi
  fi
  # each conversation the agent holds, by its own meta (childPid, startTime); its record's OWN status field («"exited":») skips it
  for f in "$root"/state/sessions/*.json; do
    [ -e "$f" ] || continue
    grep -q '[{,]"exited":' "$f" 2>/dev/null && continue
    cp=$(sed -n 's/.*[{,]"childPid":\([0-9][0-9]*\).*/\1/p' "$f" | head -1)
    crc=0; vs_td_pid "$cp" || crc=$?
    [ "$crc" = 1 ] && continue
    if [ "$crc" = 2 ]; then vs_td_left - not-read; continue; fi
    if [ $((SECONDS - t0)) -ge $((lim + 5)) ]; then vs_td_left - time; continue; fi   # past even its reads' bound: not read in time
    cs=$(sed -n 's/.*[{,]"startTime":"\([^"]*\)".*/\1/p' "$f" | head -1)
    if [ -z "$cs" ]; then kill -0 "$cp" 2>/dev/null && ! vs_ended "$cp" && vs_td_left "$cp" no-birth; continue; fi
    if vs_same_proc "$cp" "$cs" ""; then
      if vs_td_late; then vs_td_left "$cp" time; else vs_td_judged "$cp" "$cs"; fi
    elif [ "$VS_SAME_WHY" = unknown ]; then vs_td_left "$cp" not-read; fi
  done
  # ONE shared wait: SIGTERM to every judged process, at most 50 × 0.1 s for all, then SIGKILL to each still standing — each only while it
  # is that process, and only before the run's own deadline
  i=0; while [ "$i" -lt "$n" ]; do vs_td_late && break; signal_seen "${tp[$i]}" "${ts[$i]}" TERM || true; i=$((i+1)); done
  w=0
  while [ "$w" -lt 50 ] && ! vs_td_late; do
    p=; i=0; while [ "$i" -lt "$n" ]; do vs_same_proc "${tp[$i]}" "${ts[$i]}" "" && p=1; i=$((i+1)); done
    [ -n "$p" ] || break
    sleep 0.1; w=$((w+1))
  done
  i=0; while [ "$i" -lt "$n" ]; do vs_td_late && break; signal_seen "${tp[$i]}" "${ts[$i]}" KILL && killed=1; i=$((i+1)); done
  if [ -n "$killed" ]; then sleep 1; fi
  # the last read: «ended» only for a process judged above and now SEEN gone (no process, another start, a zombie)
  i=0; while [ "$i" -lt "$n" ]; do
    p=${tp[$i]}
    if vs_same_proc "$p" "${ts[$i]}" ""; then
      if [ -n "$late" ]; then vs_td_left "$p" time; [ "$p" = "$apid" ] && agent=left-time
      else vs_td_left "$p" stands; [ "$p" = "$apid" ] && agent=left-stands; fi
    else
      case "$VS_SAME_WHY" in
        gone|pid-recycled|zombie) ended=$((ended+1)); [ "$p" = "$apid" ] && agent=ended;;
        *) vs_td_left "$p" not-read; [ "$p" = "$apid" ] && agent=left-not-read;;
      esac
    fi
    i=$((i+1))
  done
  left=${left#,}
  case "$agent" in left-*) kept=1;; esac
  [ "$nleft" -gt 0 ] && kept=1
  if [ -n "$kept" ] || vs_td_late; then
    if vs_td_late; then fs=untouched   # past the run's own deadline: nothing is removed, not even the dial record
    else rm -f -- "$root/state/dial.json" "$root/state/token" 2>/dev/null || true; fs=kept; fi   # it can no longer dial; the folder stays under whatever still runs
    echo "VS_TEARDOWN kept${late:+ why=time} agent=$agent pid=$apid ended=$ended nleft=$nleft left=$left folder=$fs"; return 0
  fi
  # the removal: no trailing slash, no glob; a link alone as a link; on its own file system where this rm can be told so
  if [ -L "$root" ]; then rm -f -- "$root" 2>/dev/null; fs=link-removed
  else
    if rm --help 2>&1 | grep -q -e '--one-file-system'; then onefs=--one-file-system; fi
    rm -rf $onefs -- "$root" 2>/dev/null; fs=removed
  fi
  if [ -e "$root" ] || [ -L "$root" ]; then fs=still-there; fi   # its presence is READ, never an unconditional word
  echo "VS_TEARDOWN done agent=$agent pid=$apid ended=$ended nleft=0 left= folder=$fs"
}
# <<< B-a40d <<<

# THE DEVICE AGENT's SYSTEMD UNIT, its text in ONE place (B-43ba, 主开发 r10388): written by the take-over below (an installer's
# unit is cured BEFORE its stop) and by the install further down. KillMode=process and OOMPolicy=continue, as the hub's own unit
# (scripts/install-service.sh): a stop, a crash of the agent or one process ended for memory ends the AGENT only, never the
# conversations it started — measured on a test machine (systemd 259): today's text ended every conversation at each of them, and
# at every agent update. VIBESPACE_SUPERVISED=1 is the product's own mark (the hub's run.sh precedent): a supervisor starts this
# agent again, so its update hands over by exit only (src/agentd/reexec.js supervisorOf). $KEY, $ROOT and $NODE_BIN are the caller's.
write_systemd_unit() {   # r10606 (5): written BESIDE its name and renamed — a write cut short (a full disk) is never what the manager reads
  local f t
  mkdir -p "$HOME/.config/systemd/user"
  f="$HOME/.config/systemd/user/vibespace-device-$KEY.service"; t="$f.vs-new.$$"
  cat > "$t" <<UNIT_EOF
[Unit]
Description=VibeSpace device agent ($KEY)
[Service]
Environment=VIBESPACE_DEVICE_ROOT=$ROOT
Environment=VIBESPACE_AGENTD_ROOT=$ROOT
Environment=VIBESPACE_SUPERVISED=1
ExecStart=$NODE_BIN $ROOT/current/vibespace-device.js
Restart=always
RestartSec=5
KillMode=process
OOMPolicy=continue
StandardOutput=append:$ROOT/state/agentd.out
StandardError=append:$ROOT/state/agentd.out
[Install]
WantedBy=default.target
UNIT_EOF
  [ $? -eq 0 ] || { rm -f "$t"; return 1; }
  mv -f "$t" "$f" || { rm -f "$t"; return 1; }
}

# THE TAKE-OVER's CURE, ITS READ-BACK AND ITS ONE LINE (B-43ba, 主开发 r10399, r10402): the unit's file written again (write_systemd_unit),
# its manager told to read it again — never a restart — and only the RUNNING unit's own answer counts as cured: its kill mode, by the
# manager's show (KillMode=process: the ONE definition, src/agentd/reexec.js curedOf). A shell that lacks the manager's runtime folder's
# name (some remote logins) names it for these calls when the folder plainly exists, and tries once more. The read-back runs whatever
# the write did (a cured machine whose file cannot be written now is told nothing). ONE line, BEFORE the stop, only of an agent that
# runs INSIDE its unit (its own control group, read first; outside, it is ended alone and its conversations live — nothing is said;
# unreadable counts as inside, said with MAY): WILL only on the manager's own reading of another kill mode, MAY where it did not answer.
vs_runtime_dir() { echo "/run/user/$(id -u)"; }
vs_agent_cgroup() { grep '^0::' "/proc/$1/cgroup" 2>/dev/null || true; }   # $1 = the agent's pid → its unified control-group line
vs_unit_mode() {  # daemon-reload then show -p KillMode "$1" — the plain property, its name stripped (r10606 (4): every manager knows this form;
                  # the value-only flag is younger than some); on failure: the last line of its own words, status 1
  local out
  out=$(systemctl --user daemon-reload 2>&1) || { printf '%s\n' "$out" | tail -n 1; return 1; }
  out=$(systemctl --user show -p KillMode "$1" 2>&1) || { printf '%s\n' "$out" | tail -n 1; return 1; }
  case "$out" in *KillMode=*) printf '%s\n' "$out" | sed -n 's/^KillMode=//p' | tail -n 1 ;; *) printf '%s\n' "$out" | tail -n 1; return 1 ;; esac
}
cure_unit_before_stop() {   # $1 = the key, $2 = the pid of the agent the take-over saw
  local unit="vibespace-device-$1.service" mode="" ok=1 wrote=1 rt="" cg="" inside=unknown verb="" why=""
  KEY=$1
  cg=$(vs_agent_cgroup "${2:-}")
  if [ -n "$cg" ]; then case "$cg" in */"$unit") inside=yes;; *) inside=no;; esac; fi
  write_systemd_unit 2>/dev/null || wrote=0
  mode=$(vs_unit_mode "$unit") || ok=0
  if [ "$mode" != process ] && [ -z "${XDG_RUNTIME_DIR:-}" ]; then
    rt=$(vs_runtime_dir)
    if [ -d "$rt" ]; then ok=1; mode=$(export XDG_RUNTIME_DIR="$rt"; vs_unit_mode "$unit") || ok=0; fi
  fi
  if [ "$mode" = process ]; then return 0; fi    # cured: the running unit's own reading, whatever the write did
  if [ "$inside" = no ]; then return 0; fi       # its agent runs outside the unit: it is ended alone, its conversations live
  if [ "$ok" = 1 ]; then
    verb=WILL; why="its service manager still reads KillMode=${mode:-nothing}"
    if [ "$wrote" = 0 ]; then why="$why, and its file could not be written"; fi
    if [ "$inside" = unknown ]; then verb=MAY; why="$why; whether the agent runs under that setting could not be read"; fi
    echo "→ This re-install $verb END the conversations running on this machine: the agent's service setting could not be fixed first ($why)."
  else
    echo "→ This re-install MAY END the conversations running on this machine: the agent's service setting could not be checked from this shell (its service manager did not answer: ${mode:-no words})."
  fi
  return 0
}

# TAKE OVER from a daemon already running for THIS root (re-pair / identity
# rotation): an OLD daemon keeps its old in-memory identity and holds the
# singleton, so the new pairing never took effect ("already running" forever —
# real incident). New daemons adopt a rewritten dial.json by themselves, but
# an old bundle predating that must be replaced here. Verify the lock pid's
# command line before killing (a recycled pid must not hit an innocent process).
take_over_agent() {   # r8020: a function (test-agent-lock drives it with stand-ins), called once right below its end
if [ -f "$ROOT/state/agentd.lock" ]; then
  OLDPID=$(cat "$ROOT/state/agentd.lock" 2>/dev/null || true)
  if [ -n "$OLDPID" ] && kill -0 "$OLDPID" 2>/dev/null; then
    OLDCMD=$(ps -p "$OLDPID" -o command= 2>/dev/null || true)
    # B-8475: an agent of ANOTHER root at this pid (a recreated container's fresh pids) is not ours — never stopped; the lock is stale
    OLDROOT=$(root_of_pid "$OLDPID"); if [ -n "$OLDROOT" ] && ! same_root "$OLDROOT" "$ROOT"; then OLDCMD="(an agent of another root)"; fi
    case "$OLDCMD" in
      *vibespace-device*|*agentd*)
        # r8020: its START at the check (the agent's own birth record agreeing where it stands) — the ONE process the signals below reach
        if ! seen_agent "$OLDPID" "$ROOT"; then
          if [ "$SEEN_WHY" = not-read ]; then
            left_as_is "→ the running daemon for this root (pid $OLDPID) is NOT stopped: its start could not be read here, so it cannot be told from a process that took its number; its lock is kept" "  to restart it now, stop it yourself and run this command again: kill $OLDPID"
          fi
          if [ "$SEEN_WHY" = not-ours ]; then   # r8036 (2): the lock is KEPT — two agents on one folder is worse than a lock that stands
            left_as_is "→ pid $OLDPID holds this folder's lock and looks like its agent (its command line and its folder), but it is NOT the agent this folder's own record names (another start): nothing was stopped, the lock is kept" "  if pid $OLDPID is this folder's agent, stop it and run this command again — it may be another program that took the number: check its command line first"
          fi
          echo "→ pid $OLDPID is gone — clearing its lock"
          rm -f "$ROOT/state/agentd.lock"
          end_unlocked_agent "$ROOT"
          return 0
        fi
        echo "→ replacing the running daemon for this root (pid $OLDPID)"
        # silence the supervisor FIRST — killing a KeepAlive/Restart-managed
        # daemon otherwise just respawns it into a fight with our new one
        KEY0=$(basename "$ROOT" | tr -c 'A-Za-z0-9.-' '-' | sed 's/-*$//')
        launchctl bootout "gui/$(id -u)/cc.vibespace.device.$KEY0" 2>/dev/null || true
        # B-43ba (主开发 r10388 (3 iii)): an installer's unit is CURED BEFORE its stop — written again and read again by its manager,
        # never restarted here — so the stop below ends the agent only and its conversations live (measured: a running unit obeys
        # its re-read file at once). Stopped first, the old text ended every conversation of this machine at a re-run of this command.
        if command -v systemctl >/dev/null 2>&1 && [ -f "$HOME/.config/systemd/user/vibespace-device-$KEY0.service" ] && [ -n "${NODE_BIN:-}" ]; then
          cure_unit_before_stop "$KEY0" "$OLDPID"   # r10399, r10402: read back; said in one line, before the stop, only of an agent inside its unit
        fi
        command -v systemctl >/dev/null 2>&1 && systemctl --user stop "vibespace-device-$KEY0.service" 2>/dev/null || true
        rc=0; end_seen "$OLDPID" "$SEEN_START" || rc=$?   # r8020: SIGTERM, the wait, SIGKILL — each only while it is still the process seen
        if [ "$rc" = 2 ]; then   # r8037 (2): after its supervisor was stopped and perhaps its SIGTERM — it may have stopped
          left_as_is "→ the running daemon (pid $OLDPID) was sent the stop signal and its supervisor was stopped, but its start could not be read again: it may have stopped, or still run (nothing more was sent); its lock is kept" "  if it still runs, stop it yourself, then run this command again: kill $OLDPID"
        fi
        if [ "$rc" = 3 ]; then
          # unkillable (usually wedged in an uninterruptible syscall — a dead
          # network mount). Not fatal: the new pairing is already ON DISK and a
          # 2.170+ daemon re-reads it every dial attempt — it adopts by itself.
          echo "→ pid $OLDPID won't die (often: stuck on a dead network mount) — that's OK:"
          echo "  the new pairing is saved and the running daemon adopts it within ~30s."
          [ -n "$ALLOW" ] && echo "  (its allow list is read when it starts — it takes effect at its next start)"
          echo "  If the machine stays offline, clear the stuck mount (or reboot) and re-run this command."
          exit 0
        fi
        # r10606 (1): the lock is removed only while it names the process this take-over ended — an update landing in the gap leaves its
        # successor alive under the cured text, and the lock it holds is its own (two agents on one root otherwise)
        if [ "$(head -c 64 "$ROOT/state/agentd.lock" 2>/dev/null | tr -cd '0-9')" = "$OLDPID" ]; then rm -f "$ROOT/state/agentd.lock"; fi
        ;;
      "")
        # can't verify — leave it alone (the new daemon's ps check handles a
        # stale/recycled pid by itself)
        ;;
      *)
        echo "→ stale lock (pid $OLDPID is not our daemon) — clearing"
        rm -f "$ROOT/state/agentd.lock"
        end_unlocked_agent "$ROOT"   # r8036: the lock named no agent — the agent's own record may name one
        ;;
    esac
  else
    rm -f "$ROOT/state/agentd.lock"
    end_unlocked_agent "$ROOT"
  fi
else
  end_unlocked_agent "$ROOT"   # r8036: no lock at all — the agent's own record may name an agent of this folder running without it
fi
}
take_over_agent


# PERSISTENCE (the dead-Mac lesson: a daemon killed by a crash/reboot/upgrade
# hiccup stayed dead forever — nothing restarted it). Register a supervisor:
#   macOS  : launchd LaunchAgent (RunAtLoad + KeepAlive = restart on crash)
#   Linux  : systemd user unit (Restart=always; best-effort linger for logout)
#   neither: fall back to the old detached start (no persistence).
# Keyed by the root's basename so multi-instance pairings coexist.
KEY=$(basename "$ROOT" | tr -c 'A-Za-z0-9.-' '-' | sed 's/-*$//')
# $NODE_BIN is already an ABSOLUTE path (resolved/provisioned above) — launchd
# and systemd get no PATH of ours, so it must never be a bare `node`.
# (主开发 r8020) this root's running agent was ended by the TAKE OVER above — by its lock, and only the process its check saw (its
# start read at the check and again at every signal). The `pkill -f <root>/current/vibespace-device.js` that stood here is gone: it
# signalled EVERY process whose command line names that file (a person's editor, a shell command) and never the agent itself once
# its title reads vibespace-device.

started=""
if [ "$(uname -s)" = "Darwin" ]; then
  LABEL="cc.vibespace.device.$KEY"
  PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
  mkdir -p "$HOME/Library/LaunchAgents"
  cat > "$PLIST" <<PLIST_EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array>
    <string>$NODE_BIN</string>
    <string>$ROOT/current/vibespace-device.js</string>
  </array>
  <key>EnvironmentVariables</key><dict>
    <key>VIBESPACE_DEVICE_ROOT</key><string>$ROOT</string>
    <key>VIBESPACE_AGENTD_ROOT</key><string>$ROOT</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>10</integer>
  <key>StandardOutPath</key><string>$ROOT/state/agentd.out</string>
  <key>StandardErrorPath</key><string>$ROOT/state/agentd.out</string>
</dict></plist>
PLIST_EOF
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  if launchctl bootstrap "gui/$(id -u)" "$PLIST" 2>/dev/null || launchctl load -w "$PLIST" 2>/dev/null; then
    started="launchd ($LABEL — survives reboots, auto-restarts on crash)"
  fi
elif command -v systemctl >/dev/null 2>&1 && systemctl --user show-environment >/dev/null 2>&1; then
  UNIT="vibespace-device-$KEY.service"
  write_systemd_unit   # B-43ba: the ONE text (above the take-over)
  systemctl --user daemon-reload
  if systemctl --user enable --now "$UNIT" >/dev/null 2>&1; then
    started="systemd user unit ($UNIT — auto-restarts; survives reboots"
    if loginctl enable-linger "$USER" 2>/dev/null; then started="$started, linger on)"; else started="$started; run 'sudo loginctl enable-linger $USER' so it survives logout)"; fi
  fi
fi

# remember where the (append-only) log ends — a failure report must show THIS
# run's output, not hours-old history (real report: stale 'already running'
# lines from dead pids read as a fresh failure)
# (the redirect is INSIDE the group: `wc < missing 2>/dev/null` still prints the
# shell's own "No such file" — redirections apply left to right, and on a FIRST
# install the log never exists yet)
LOG_OFF=$( { wc -c < "$ROOT/state/agentd.out"; } 2>/dev/null || echo 0)

if [ -z "$started" ]; then
  # fallback: detached one-shot (no persistence — the pre-2.162 behavior).
  # macOS has NO setsid(1) (real report: silent non-start) — nohup there.
  START=("$NODE_BIN" "$ROOT/current/vibespace-device.js")
  if command -v setsid >/dev/null 2>&1; then
    setsid "${START[@]}" </dev/null >>"$ROOT/state/agentd.out" 2>&1 &
  else
    nohup "${START[@]}" </dev/null >>"$ROOT/state/agentd.out" 2>&1 &
  fi
  started="detached process (NO persistence — rerun after a reboot)"
  # B-8475: a container whose image runs the user boot hook at every start — a DIAL pairing's start is registered there, once
  # the agent is up (below: a failed install leaves no registered start)
  HOOK_WANTED=; if hook_runs_here && [ -s "$ROOT/state/dial.json" ]; then HOOK_WANTED=1; fi
else
  drop_hook_block "$KEY" || true   # B-8475: a supervisor starts it now — an older container block of this root leaves
fi

# verify by the LOCK pid, not pgrep-by-path: the daemon rewrites its process
# title to 'vibespace-device' (no path in ps), so a path pgrep never matches a
# HEALTHY daemon and reported success as 'exited immediately' (real report)
daemon_up() {
  P=$(cat "$ROOT/state/agentd.lock" 2>/dev/null)
  [ -n "$P" ] || return 1
  { kill -0 "$P" 2>/dev/null && ! vs_ended "$P"; } || return 1
  case "$(ps -p "$P" -o command= 2>/dev/null)" in *vibespace-device*|*agentd*|"") return 0;; *) return 1;; esac
}
i=0; while [ $i -lt 8 ] && ! daemon_up; do sleep 1; i=$((i+1)); done
if daemon_up; then
  if [ -n "${HOOK_WANTED:-}" ] && register_boot_hook; then started="detached process — its start is registered in ~/.vibespace-init.sh, which this container runs at every start"; fi
  echo "✓ vibespace device agent running via $started (pid $(cat "$ROOT/state/agentd.lock" 2>/dev/null))"
  echo "  Output: $ROOT/state/agentd.out"
else
  echo "✗ the daemon did not stay up — output from THIS run:"
  tail -c +"$((LOG_OFF + 1))" "$ROOT/state/agentd.out" 2>/dev/null | tail -20
  exit 1
fi

# RETIRE THE OLDER INSTALLS OF THIS HUB (lane mac-repair-retires-stale, B-06e9 — the owner's Macbook 2026-10-18: FOUR
# installs, one per hub address ever paired, three re-dialing with old tokens every 30 s for ever). Each pairing installs
# its own root keyed by the dial ADDRESS (ROOT above); installs of DIFFERENT hubs coexist by design. A sibling root whose
# state/dial.json names the SAME hub (`hub` — learned by the dial check above, or by that install at its own accepted
# dial) — or, when neither knows its hub, the same device id — is this machine's older pairing of this hub: its
# supervisor is stopped, its launch item moved to ~/.vibespace/disabled-launchagents/ (never deleted; the root and its
# state stay on disk), and the DETACHED agent holding its state/agentd.lock is stopped only when that pid's command line
# names vibespace-device (the take-over's rule — never a recycled pid). Only once THIS install is live: the dial check
# passed and the new daemon dialed in (its state/dial-status.json `connectedAt` falls in this run) — never before. A
# sibling of another hub is kept; one whose hub is unknown (an install older than this rule that never learned it) is
# LISTED with its exact stop command and not touched.
siblings_of() { # → "<retire|other|unknown><TAB><dir name>" per sibling root
  "$NODE_BIN" -e 'const fs=require("fs"),p=require("path"),[b,me]=process.argv.slice(1),H=/^vh-[0-9a-f]{16}$/;const rd=(n)=>{try{const j=JSON.parse(fs.readFileSync(p.join(b,n,"state","dial.json"),"utf8"));let d="";try{d=new URL(j.url).searchParams.get("device")||""}catch{}return{hub:H.test(j.hub||"")?j.hub:"",dev:d}}catch{return{hub:"",dev:""}}};const o=rd(me);for(const n of fs.readdirSync(b).sort()){if(n===me||!/^device@[A-Za-z0-9.-]+$/.test(n))continue;const s=rd(n);console.log((s.hub&&o.hub?(s.hub===o.hub?"retire":"other"):(!s.hub&&!o.hub&&s.dev&&s.dev===o.dev?"retire":"unknown"))+"\t"+n)}' \
    "$HOME/.vibespace" "$(basename "$ROOT")" 2>/dev/null || true
}
dialed_in() { # the new daemon's own record: connected since this run began
  "$NODE_BIN" -e 'try{const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.exit(Number(j.connectedAt)>=Number(process.argv[2])*1000?0:1)}catch{process.exit(1)}' "$ROOT/state/dial-status.json" "$T0" 2>/dev/null
}
retire_siblings() {
  [ -n "$DIAL_URL" ] && [ -z "$NO_CHECK" ] && [ "$(dirname "$ROOT")" = "$HOME/.vibespace" ] || return 0
  SIBS=$(siblings_of)
  [ -n "$SIBS" ] || return 0
  i=0; while [ $i -lt 20 ] && ! dialed_in; do sleep 1; i=$((i+1)); done
  if ! dialed_in; then
    echo "→ older installs on this machine were NOT retired: this install has not dialed in yet — run this command again once its row reads connected"
    return 0
  fi
  SIBS=$(siblings_of)   # again, now that the daemon may have learned its hub at its first accepted dial
  DIS="$HOME/.vibespace/disabled-launchagents"; TAB=$(printf '\t'); RETIRED=""; NR=0; OTHER=""; UNKNOWN=""
  while IFS="$TAB" read -r V N; do
    [ -n "$N" ] || continue
    K=$(printf '%s' "$N" | tr -c 'A-Za-z0-9.-' '-' | sed 's/-*$//')
    P="$HOME/Library/LaunchAgents/cc.vibespace.device.$K.plist"; U="$HOME/.config/systemd/user/vibespace-device-$K.service"
    case "$V" in
      retire)
        # the supervisor FIRST (a KeepAlive / Restart= one respawns the agent stopped next), its launch item set aside
        if [ -f "$P" ]; then
          if command -v launchctl >/dev/null 2>&1; then launchctl bootout "gui/$(id -u)/cc.vibespace.device.$K" 2>/dev/null || true; fi
          mkdir -p "$DIS"; D="$DIS/$(basename "$P")"; if [ -e "$D" ]; then D="$D.$(date +%s)"; fi; mv "$P" "$D" || echo "  ⚠ could not move $P aside"
        fi
        if [ -f "$U" ]; then
          if command -v systemctl >/dev/null 2>&1; then systemctl --user disable --now "vibespace-device-$K.service" >/dev/null 2>&1 || true; fi
          mkdir -p "$DIS"; D="$DIS/$(basename "$U")"; if [ -e "$D" ]; then D="$D.$(date +%s)"; fi; mv "$U" "$D" || echo "  ⚠ could not move $U aside"
          if command -v systemctl >/dev/null 2>&1; then systemctl --user daemon-reload >/dev/null 2>&1 || true; fi
        fi
        # the detached agent (ppid 1) holding the sibling's lock — only its own, and only the process the check saw (r8020)
        stop_sibling_agent "$N"
        drop_hook_block "$K" || true   # B-8475: a retired install's start leaves the container's boot hook too
        RETIRED="$RETIRED${RETIRED:+, }$N"; NR=$((NR+1))
        ;;
      other) OTHER="$OTHER${OTHER:+, }$N" ;;
      *)
        if [ -f "$P" ]; then STOPW="launchctl bootout gui/\$(id -u)/cc.vibespace.device.$K; "
        elif [ -f "$U" ]; then STOPW="systemctl --user disable --now vibespace-device-$K.service; "
        else STOPW=""; fi
        UNKNOWN="$UNKNOWN    $N — stop it with: ${STOPW}kill \$(cat ~/.vibespace/$N/state/agentd.lock)
"
        ;;
    esac
  done <<SIBS_EOF
$SIBS
SIBS_EOF
  if [ "$NR" -gt 0 ]; then
    if [ "$NR" -eq 1 ]; then W1="1 older install"; else W1="$NR older installs"; fi
    echo "→ retired $W1 of this hub: $RETIRED (kept under ~/.vibespace; their launch items moved to ~/.vibespace/disabled-launchagents/)"
  fi
  if [ -n "$UNKNOWN" ]; then printf '%s\n%s' "→ older installs I cannot attribute, not touched:" "$UNKNOWN"; fi
  if [ -n "$OTHER" ]; then echo "→ kept: $OTHER (another VibeSpace's install on this machine)"; fi
  return 0
}
retire_siblings

# WHAT THIS MACHINE WILL BE USED FOR (lane machine-needs-at-pairing pick 3 — the owner 2026-11-13: «需要 ffmpeg 之类的事情不能在安装的时候
# 自动解决吗？»). The pairing is DONE before any need (the agent runs); a need not met NEVER fails it — the last lines say which are met
# and which are not. --setup mac: the screen helper and its two permissions (System Settings opens at each switch only the person can
# turn on); sharing: Screen Sharing's pane (it listens on the local network — the pairing dialog said so before the tick); xpra: a
# Linux machine's desktop apps (sudo asks once; xpra.org's key is pinned). The plans come from the agent bundle — never a copy here.
SETUP_LINES=""
if [ -n "${SETUP:-}" ]; then
  case ",$SETUP," in *,mac,*|*,sharing,*)
    if [ "$(uname -s)" = Darwin ]; then
      W=""; case ",$SETUP," in *,mac,*) W="mac";; esac; case ",$SETUP," in *,sharing,*) W="${W:+$W,}sharing";; esac
      echo "→ setting up what this Mac will be used for — System Settings opens at each switch only you can turn on"
      OUT=$(env VIBESPACE_DEVICE_ROOT="$ROOT" VIBESPACE_AGENTD_ROOT="$ROOT" "$NODE_BIN" "$ROOT/current/vibespace-device.js" --setup "$W" 2>&1) || true # exit 4 = some need not met: said below, never the pairing's end (set -e)
      printf '%s\n' "$OUT"
      SETUP_LINES="$SETUP_LINES$(printf '%s\n' "$OUT" | grep -E '^(✓|✗|→)' || true)
"
    fi;;
  esac
  case ",$SETUP," in *,xpra,*)
    if [ "$(uname -s)" = Linux ]; then
      # the text sudo runs is the plan's STDOUT only — the agent's stderr (a Node warning, a notice) is kept apart, for the ✗ line
      PERR=$(mktemp); PRC=0; PLAN=$(env VIBESPACE_DEVICE_ROOT="$ROOT" VIBESPACE_AGENTD_ROOT="$ROOT" "$NODE_BIN" "$ROOT/current/vibespace-device.js" --setup-plan xpra 2>"$PERR") || PRC=$? # set -e: the code is read, never fatal
      PWHY=$(head -1 "$PERR" 2>/dev/null | sed 's/^✗ //'); rm -f "$PERR"
      if [ "$PRC" -eq 5 ]; then LINE="✓ xpra: already installed with everything it needs — nothing changed"
      elif [ "$PRC" -ne 0 ]; then LINE="✗ xpra: ${PWHY:-its plan could not be read} — the Apps dialog says what to do"
      else
        echo "→ xpra 6.x for desktop apps (xpra.org's key file checked against its pinned SHA-256): sudo asks for your password once"
        if sudo sh -c "$PLAN" < /dev/tty; then LINE="✓ xpra: installed"
        else LINE="✗ xpra: not installed (sudo was declined, or the install failed — the log above says why); the Apps dialog has «Install xpra on …»"; fi
      fi
      SETUP_LINES="$SETUP_LINES$LINE
"
    fi;;
  esac
  if [ -n "$(printf '%s' "$SETUP_LINES" | tr -d '\n')" ]; then
    echo
    echo "What this machine will be used for:"
    printf '%s' "$SETUP_LINES" | sed '/^$/d; s/^/  /'
    if printf '%s' "$SETUP_LINES" | grep -q '^✗'; then echo "  → the pairing is done; a need not met keeps its button in the machine's windows"; fi
  fi
fi

# CAN IT KEEP A TERMINAL WHEN ITS CONNECTION DROPS (row B-fb3d, 主开发 r15441 3): without dtach a terminal's program here ends with the link. Said once,
# last, with this system's own command; NOTHING IS INSTALLED (VibeSpace puts no program of another maker on a person's machine by itself). The look
# and the words are the agent's own (its bundle, src/dtach-fact.js), never a copy here; a bundle that does not carry the question is not started for it
if grep -q VS-DTACH "$ROOT/current/vibespace-device.js" 2>/dev/null; then
  TERMS=$(env VIBESPACE_DEVICE_ROOT="$ROOT" VIBESPACE_AGENTD_ROOT="$ROOT" "$NODE_BIN" "$ROOT/current/vibespace-device.js" --setup terminals 2>/dev/null </dev/null) || true # it answers 4 where it cannot: the pairing stays done
  if [ -n "$TERMS" ]; then printf '%s\n' "$TERMS"; fi
fi
