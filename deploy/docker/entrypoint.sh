#!/usr/bin/env bash
# VibeSpace pod entrypoint — PETS model (see docs/design-k8s-deployment.md §4).
# The container is a thin runtime; VibeSpace itself lives in the PVC (~/vibespace)
# so users can fork/modify it and it survives pod rebuilds. First boot seeds the
# PVC from the baked known-good copy (offline, no network).
set -euo pipefail

APP="$HOME/vibespace"
DIST="/opt/vibespace-dist"

# Company presets (lane cluster-presets, verify r1 ④): the chart mounts them as
# FILES and sets VIBESPACE_PRESETS_DIR — and passes NO preset env any more. A
# VibeSpace older than 2.369.200 has no reader for the directory, so a pod on
# the new chart with an old app has NO company presets at all, silently. Say
# it, on every (re)spawn, until the checkout carries the reader (⚙ → Update
# VibeSpace… brings it: since 2.369.397 no boot pulls — a restart keeps its version).
presets_reader_check() {
  if [ -n "${VIBESPACE_PRESETS_DIR:-}" ] && [ ! -f "$1/src/server/cluster-presets.js" ]; then
    local v; v="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$1/package.json" 2>/dev/null | head -1)"
    echo "[entrypoint] WARNING: company presets are mounted at $VIBESPACE_PRESETS_DIR but this VibeSpace (${v:-unknown}) predates the presets reader (2.369.200) and the chart passes them as env no more — the instance has NO company presets until the app updates (⚙ → Update VibeSpace…, or by hand — a restart updates nothing), or set presets.volume=false on the release" >&2
  fi
}

# 1. Seed the app into the PVC on first boot (from the image, offline).
if [ ! -e "$APP/server.js" ]; then
  echo "[entrypoint] first boot — seeding VibeSpace into $APP"
  mkdir -p "$APP"
  cp -a "$DIST/." "$APP/"
  # https origin so a user without ssh keys can self-update (⚙ → Update VibeSpace)
  git -C "$APP" remote set-url origin https://github.com/ProblemFactory/vibespace.git 2>/dev/null || true
fi
mkdir -p "$APP/data"
# npm's global folder (the image's npm installs under the home, deploy/docker/npmrc) is there before anyone installs into it:
# `npm ls -g` fails by name on a folder that is not. A home with no room left is no reason to stop here.
mkdir -p "$HOME/.local/lib/node_modules" 2>/dev/null || true
# A home that has no ~/.profile gets one: an installer that adds its line to a login shell's file (nvm's) looks for a file that is there.
[ -e "$HOME/.profile" ] || { echo '# ~/.profile: read by a login shell, after the image puts ~/.local/bin first' > "$HOME/.profile"; } 2>/dev/null || true

# THE PROFILE LOCKS OF THE POD BEFORE THIS ONE (row B-079b N5a, lane bl-jobs; 主开发 r6797 / r6889) — THE ONE EXCEPTION to «nothing
# is deleted at a start». A Chrome-family profile holds three lock files while its browser runs, each a LINK the browser writes
# (SingletonLock → «<hostname>-<pid>», SingletonSocket, SingletonCookie). Every process of a pod ends at a rebuild, so HERE —
# before the server, before any browser of this pod — every such lock is the previous run's. A NEW hostname made Chromium refuse
# the profile («in use … on another computer», the desktop browser's old report); the SAME hostname (this container restarted
# inside its pod: a crash, a probe's restart) is worse: Chrome trusts the lock's pid, which this run may have given to ANOTHER
# browser — about 20 s of tries on the gone socket, then that process is killed (Chromium's process_singleton_posix.cc). So the
# three lock names, and NOTHING ELSE of a profile, are removed — and only where the entry IS a link (a plain file of such a name
# is somebody else's and stays) — in the product's own profile roots: the conversations' kept profiles (data/browser-profiles/
# <key>), the named profiles (~/.agent-browser/vs-bp-<id>) and the Chrome-family desktop profiles by their fixed names
# (src/desktop-browser-app.js's table). An absent root is no error; a folder with a link on its path (itself or above) is left
# whole and SAID, one line on this script's error stream with the folder's own id only (no path of the home, no account); a lock
# that could not be removed is said the same way. This script runs only in the image (a machine that is not a pod never runs it).
vs_link_on_path() { [ -L "$1" ] || [ "$(cd -P -- "$1" 2>/dev/null && pwd -P)" != "$1" ]; }
vs_root_ok() {   # $1 = a profile root, $2 = its id: absent → no (silent); a link on its path → no, said once
  [ -d "$1" ] || return 1
  if vs_link_on_path "$1"; then echo "[entrypoint] profile locks left: $2 has a link on its path" >&2; return 1; fi
  return 0
}
vs_clear_profile_locks() {   # $1 = one profile folder (a Chrome user-data-dir), $2 = its id for a line (never a path)
  local d=$1 id=$2 f
  vs_root_ok "$d" "$id" || return 0
  for f in SingletonLock SingletonSocket SingletonCookie; do
    if [ -L "$d/$f" ]; then rm -f -- "$d/$f" 2>/dev/null || echo "[entrypoint] a profile lock could not be removed: ${id}/${f}" >&2; fi
  done
  return 0
}
vs_clear_profile_roots() {   # $1 = the home folder, $2 = the application's data folder
  local h=$1 data=$2 d
  if vs_root_ok "$data/browser-profiles" browser-profiles; then
    for d in "$data/browser-profiles"/*/; do d=${d%/}; vs_clear_profile_locks "$d" "browser-profiles/${d##*/}"; done
  fi
  if vs_root_ok "$h/.agent-browser" .agent-browser; then
    for d in "$h/.agent-browser"/vs-bp-*/; do d=${d%/}; vs_clear_profile_locks "$d" ".agent-browser/${d##*/}"; done
  fi
  for d in .config/google-chrome .config/google-chrome-beta .config/google-chrome-unstable .config/chromium \
    .config/microsoft-edge .config/microsoft-edge-beta .config/microsoft-edge-dev \
    .config/BraveSoftware/Brave-Browser .config/BraveSoftware/Brave-Browser-Beta .config/BraveSoftware/Brave-Browser-Nightly \
    .config/vivaldi .config/vivaldi-snapshot; do
    vs_clear_profile_locks "$h/$d" "$d"
  done
  return 0
}
vs_clear_profile_roots "$HOME" "$APP/data"


# XFCE: seed the curated defaults into the user config ONCE (PVC-persisted).
# The /etc/xdg copies alone left panel launchers broken on fresh pods (the
# four-gears report — the documented live repair wrote ~/.config by hand);
# combined with the image's icon theme this makes a fresh desktop right.
if [ ! -d "$HOME/.config/xfce4" ]; then
  mkdir -p "$HOME/.config" 2>/dev/null || true   # a home that takes no write is no reason to stop here
  cp -a /etc/xdg/xfce4 "$HOME/.config/xfce4" 2>/dev/null || true
fi

# 2. User boot hook — persistent customization (apt installs, env, dotfiles) that
#    the ephemeral rootfs can't keep across pod rebuilds. Runs every boot.
if [ -f "$HOME/.vibespace-init.sh" ]; then
  echo "[entrypoint] running ~/.vibespace-init.sh"
  bash "$HOME/.vibespace-init.sh" || echo "[entrypoint] init hook failed (continuing)"
fi

# 2b. Persistent CLI migration (2.229.0, the userW rollback incident): the
#     image bakes an npm-global claude in the EPHEMERAL layer — a user's
#     `claude update` is silently reverted by the next pod rebuild (real
#     incident: 3 days of Opus 5, then a rebuild put the opus alias back on
#     4.8). Default to a PERSISTENT user-local install: if the PVC has no
#     ~/.local/bin/claude yet, fetch the native installer in the BACKGROUND
#     (never blocks boot; offline boot just skips — the baked copy still
#     works). ~/.local/bin wins PATH, so once present it takes over for new
#     sessions at the next server (re)start. Opt out: VIBESPACE_NO_CLI_MIGRATE=1.
if [ -z "${VIBESPACE_NO_CLI_MIGRATE:-}" ] && [ ! -x "$HOME/.local/bin/claude" ]; then
  (
    if curl -fsSL --max-time 300 https://claude.ai/install.sh | bash >>"$HOME/.vibespace-cli-migrate.log" 2>&1; then
      echo "[entrypoint] persistent claude installed: $("$HOME/.local/bin/claude" --version 2>/dev/null | head -1)"
    else
      echo "[entrypoint] persistent claude install skipped (offline or installer failed — baked copy still active)"
    fi
  ) &
fi

# 3. Run from the PVC. Build only if the bundle is missing (a fresh git pull that
#    the user hasn't rebuilt yet); a normal boot finds the baked bundle → no-op.
cd "$APP"
if [ ! -f public/bundle.js ]; then
  echo "[entrypoint] building bundle"
  npm run build
fi

# 4. SUPERVISED run (not exec): node exiting must NOT kill the container —
#    dtach agent sessions live in this PID namespace and a pod restart kills
#    them all. The respawn loop is what makes in-place self-update work:
#    scripts/update.sh (⚙ → Update VibeSpace…) asks this folder's own server to
#    stop (scripts/hub-stop.mjs), the loop starts it again on the new code, sessions survive. VIBESPACE_SUPERVISED=1
#    advertises this restart path to update.sh. SIGTERM (pod shutdown)
#    forwards to node and exits the loop.
export VIBESPACE_SUPERVISED=1
echo "[entrypoint] starting VibeSpace on :${PORT:-3456} (supervised)"
child=0
on_term() { [ "$child" != 0 ] && kill -TERM "$child" 2>/dev/null; wait "$child" 2>/dev/null; exit 0; }
trap on_term TERM INT
while true; do
  presets_reader_check "$APP"
  node server.js &
  child=$!
  rc=0; wait "$child" || rc=$?
  echo "[entrypoint] server exited rc=$rc — respawning in 2s (update restart or crash; dtach sessions survive)"
  sleep 2
done
