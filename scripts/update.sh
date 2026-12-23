#!/usr/bin/env bash
# Update VibeSpace in place: pull → install deps → build → restart the service.
#
# Safe to run FROM a VibeSpace-spawned terminal: agent sessions live in dtach
# and survive the restart; this terminal reconnects when the server is back.
# (⚙ → "Update VibeSpace…" runs exactly this script in a shell terminal.)
set -euo pipefail
cd "$(dirname "$0")/.."
# B-55ac (主开发 r16219): NO GIT FOLDER, NOTHING TO PULL INTO — the plain Docker image is built without it (.dockerignore), and so is a
# plain copy of the files. The look at the files' owners below ended there with exit 1 and no word, so the page could only say that
# the update had failed. Said here, before the first change; the page shows these lines (src/lib/app.js: the log, on a failure).
# `-e`: in a linked checkout it is a file
if [ ! -e .git ]; then
  echo "✗ Nothing was updated: there is no git folder here ($(pwd)/.git), so an update has nothing to pull into."
  echo "  The plain Docker image is built without one. On the machine that runs the container: pull there, build the image again and"
  echo "  start the container from it (docker compose up -d --build). That ends the conversations running in the container."
  echo "  A copy of the files made without git is updated the way it was made."
  exit 1
fi
# Personalized-user images (3.5.0+) run the container as root and drop to the
# instance user via runuser; the admin's `kubectl exec` update path therefore
# runs git as ROOT against a uid-1000-owned repo → "dubious ownership" aborts
# every update (real regression report). Trust this repo regardless of who runs
# the update — single-user container, and the exec is already privileged.
# B-f6fd: `--after-pull` = the NEW script, exec'd by the old one right after its pull (below): the pull is done — everything
# after the pull runs from the script the pull brought; the lock is re-taken on the inherited fd 9 (the same open file: it
# holds) — fd 9 counts only when it IS the update lock — or taken anew when the mode was typed by hand
AFTER_PULL=; [ "${1:-}" = "--after-pull" ] && AFTER_PULL=1
# …ONCE (batch 11 cure): added only when this user's git config does not list it yet — the hand-over and every later run
# find it and add nothing
case $'\n'"$(git config --global --get-all safe.directory 2>/dev/null || true)"$'\n' in
  *$'\n'"$(pwd)"$'\n'*) ;;
  *) git config --global --add safe.directory "$(pwd)" 2>/dev/null || true ;;
esac
# Single-flight guard: the update restarts the server, whose fresh in-memory
# pid map can't see this still-running script — a second POST /api/self-update
# (another tab / re-click) would interleave a concurrent git pull/npm install.
# flock is Linux-only (macOS lacks flock(1)) — skip the guard there.
mkdir -p data
# Stale lock owned by ANOTHER USER (2.235.1, real fleet incident): an admin
# update that ran as root via kubectl exec left data/.update.lock (and worse,
# working-tree files) root-owned — the user-side update then dies here with
# "Permission denied". Remove-or-explain instead of a bare EACCES.
if [ -e data/.update.lock ] && [ ! -w data/.update.lock ]; then
  rm -f data/.update.lock 2>/dev/null || {
    echo "Update lock data/.update.lock is owned by another user (likely a past root-run admin update)."
    echo "Fix once with:  sudo chown -R $(id -un): ."
    exit 1
  }
fi
if command -v flock >/dev/null 2>&1; then
  { [ -n "$AFTER_PULL" ] && [ /dev/fd/9 -ef data/.update.lock ]; } || exec 9>data/.update.lock
  flock -n 9 || { echo "Another update is already running — aborting this one."; exit 1; }
fi
# Ownership preflight (same incident, the bigger half): a root-run update
# leaves SOURCE files owned by another user — git pull would fail midway with
# a confusing error. Test OWNERSHIP, not writability (2.237.1: the first
# version used `! -writable`, which false-positived on every normal repo —
# git makes pack files 444 read-only BY DESIGN, so updates were blocked
# everywhere the 2.235.1 script had landed; real incident on the dev box).
BADF=$(find .git src server.js package.json ! -user "$(id -un)" -print -quit 2>/dev/null)
if [ -n "$BADF" ]; then
  echo "Repo files are owned by another user (e.g. $BADF) — likely left behind by a past root-run admin update."
  echo "Fix once with:  sudo chown -R $(id -un): ."
  exit 1
fi
# The tracked files THIS update rewrites (npm install → package-lock.json, npm run build → src/agentd/version.js) are put
# back on EVERY exit from here on — a failed install or build never leaves the checkout dirty, so the next run of this script
# or an admin's bare `git pull --ff-only` is not refused (lane hub-sync-holds rank 12a round 2: no boot heals the tree any
# more — no boot runs an update — and the acceptance panel drove a failed build leaving both modified). A failure is SAID.
# Installed only now, AFTER the single-flight lock: an «Another update is already running» exit must never touch the tree
# the running one is building.
put_back_rewrites() {
  git checkout HEAD -- package-lock.json 2>/dev/null || true
  git checkout HEAD -- src/agentd/version.js 2>/dev/null || true
}
on_exit() {
  rc=$?
  put_back_rewrites
  if [ "$rc" -ne 0 ]; then
    echo "✗ The update stopped (exit $rc). The files it rewrites (package-lock.json, src/agentd/version.js) were put back, so the checkout is clean for the next update."
  fi
  exit "$rc"
}
trap on_exit EXIT
# a signal (the terminal closed — SIGHUP; Ctrl-C; a TERM) exits WITH its status, so on_exit says the failure too (round 3: SIGHUP
# mid-build put the files back but printed nothing)
trap 'exit 129' HUP; trap 'exit 130' INT; trap 'exit 143' TERM
echo "== VibeSpace update: $(git rev-parse --short HEAD) @ $(git rev-parse --abbrev-ref HEAD)"
# Derived/generated tracked files dirty the working tree and block the ff-only
# pull. package-lock.json: an in-container npm (different version) rewrites it.
# RESET EACH PATH INDEPENDENTLY — the real recurring failure was a COMBINED
# `git checkout -- package-lock.json data/bin/vibespace-status`: on instances
# where data/bin/vibespace-status is UNTRACKED (it's generated + gitignored
# now), the whole checkout aborts "pathspec did not match" and resets NEITHER,
# so package-lock.json stays dirty and the pull aborts "local changes would be
# overwritten". package-lock.json is always tracked → reset it on its own.
git checkout HEAD -- package-lock.json 2>/dev/null || true
# src/agentd/version.js is TRACKED but REGENERATED by `npm run build:agentd`
# (it stamps the package version) — so every build leaves the tree dirty and the
# ff-pull aborts. Real fleet incident 2026-07-29: cale's update died exactly
# here. Same family as package-lock.json above; reset it on its own path.
git checkout HEAD -- src/agentd/version.js 2>/dev/null || true
# Any tracked-and-modified generated helper under data/bin (per-path so one bad
# pathspec can't wedge the rest); untracked ones don't block a ff pull.
git ls-files -m data/bin/ 2>/dev/null | xargs -r -n1 git checkout HEAD -- 2>/dev/null || true
PRE_PULL="$(git rev-parse HEAD)"
if [ -z "$AFTER_PULL" ]; then # B-f6fd: the new script (--after-pull) never pulls again
# Last-resort belt: if the tree is STILL dirty enough to block a ff pull, stash
# the leftover noise away (kept, not dropped) so the pull can proceed.
if ! git pull --ff-only; then
  git stash push -u -m "vibespace-update-autostash" >/dev/null 2>&1 || true
  if ! git pull --ff-only; then
    # Upstream history REWRITE rung (2026-08-24: the rclone-binary blobs were
    # scrubbed with filter-repo — every SHA changed, so ff-only can never
    # succeed again on any instance that cloned before the rewrite). Detect
    # real divergence (origin is not an ancestor of HEAD AND HEAD is not an
    # ancestor of origin), keep the old HEAD reachable under a tag so nothing
    # is ever lost, then realign hard. A rewrite is content-identical at the
    # tip, so this is a no-op for the working tree. Local UNPUSHED work makes
    # HEAD strictly ahead (origin IS an ancestor) → that case still fails
    # loudly instead of nuking anything.
    BR="$(git rev-parse --abbrev-ref HEAD)"
    git fetch origin "$BR" || exit 1
    if git merge-base --is-ancestor "origin/$BR" HEAD 2>/dev/null || git merge-base --is-ancestor HEAD "origin/$BR" 2>/dev/null; then
      echo "git pull failed and this is not a history rewrite — resolve manually (git status / git log --oneline origin/$BR..HEAD)"
      exit 1
    fi
    echo "== upstream history was rewritten — realigning (old HEAD kept as a local tag)"
    git tag -f "pre-realign-$(date +%Y%m%d%H%M%S)" HEAD
    git reset --hard "origin/$BR"
  fi
fi
fi # the --after-pull guard
# B-f6fd: THE UPDATE THAT SHIPS A STEP RUNS IT. bash goes on reading THIS file's old inode after the pull replaced it, so a
# step a release adds below this line was skipped on the very update that brought it (measured 2026-10-22: .342's runtime
# step never ran on the pods). The pull moved HEAD ⇒ the rest runs from the script it brought.
if [ -z "$AFTER_PULL" ] && [ "$(git rev-parse HEAD)" != "$PRE_PULL" ]; then
  if [ -f "$(pwd)/scripts/update.sh" ]; then
    echo "== continuing with the updated script"
    exec "${BASH:-bash}" "$(pwd)/scripts/update.sh" --after-pull
  fi
fi
echo "== npm install"
# A stray entry named node_modules/node_modules (a self-referential symlink left
# by an agent whose shell cwd reset to this checkout before its `ln -s`) makes
# npm's reify fail with ENOTDIR on rename — real incident 2026-09-07, the owner's
# Update died at this step. Only a symlink or an EMPTY directory is removed.
if [ -L node_modules/node_modules ]; then
  echo "== removing stray symlink node_modules/node_modules -> $(readlink node_modules/node_modules)"
  rm -f node_modules/node_modules
elif [ -d node_modules/node_modules ] && [ -z "$(ls -A node_modules/node_modules 2>/dev/null)" ]; then
  echo "== removing empty stray dir node_modules/node_modules"
  rmdir node_modules/node_modules
fi
npm install --no-audit --no-fund
echo "== build"
npm run build
# lane cluster-presets P6: put the build's OWN tracked rewrites back, so the
# checkout is clean BETWEEN updates — an admin's bare `git pull --ff-only` (or
# the next run of this script; no boot pulls since lane hub-sync-holds rank 12a:
# this script is the ONE update road) must never find package-lock.json /
# src/agentd/version.js modified. THE SAME LIST as deploy/docker/Dockerfile's
# seed step (scripts/test-fleet-image-seed.mjs keeps the two equal, derived from
# package.json's build). Per path, like the
# pre-pull reset above. The installed tree and the built bundles are unchanged.
git checkout HEAD -- package-lock.json 2>/dev/null || true
git checkout HEAD -- src/agentd/version.js 2>/dev/null || true
# lane runtime-floor: the node the restart runs on, against THE floor table (src/runtime-floor.js) — below it the
# product provisions the fixed release for THIS instance (data/runtime/current, sha256-checked) and the server
# switches to it at its start (same pid). Never fails the update: the server keeps the node it has.
echo "== runtime"
node scripts/runtime-check.mjs --provision --root data || echo "  (the runtime check did not finish — the server keeps the node it has)"
echo "== now at $(git rev-parse --short HEAD) (v$(node -p "require('./package.json').version"))"
# B-55ac: DID THIS RUN BRING ANYTHING? The commit it stands on did not move ⇒ the files were the newest already: an ending that
# stopped nothing says that, never «it still runs the version before», which this script cannot know then (the page compares the
# running version with the one above). After the hand-over the commit HAS moved: PRE_PULL is the new script's own look
NEW=1; if [ -z "$AFTER_PULL" ] && [ "$(git rev-parse HEAD)" = "$PRE_PULL" ]; then NEW=; fi
same() {
  echo "✓ Already up to date: this run brought nothing new, and the server was not restarted."
  echo "  If it has run since before an earlier update, restart it yourself to run the new files (agent sessions survive; a container's own restart ends them)."
}
if systemctl --user is-enabled vibespace >/dev/null 2>&1; then
  echo "== restarting vibespace.service"
  systemctl --user restart vibespace
  echo "✓ Updated and restarted. Sessions keep running, except terminals on a paired machine that were started without dtach; the UI reconnects momentarily."
elif [ "${VIBESPACE_SUPERVISED:-}" = "1" ]; then
  # Container / run.sh path: a supervisor loop respawns the server when it
  # exits — ask it to stop and it comes back on the new code. dtach agent
  # sessions share the PID namespace and survive. B-55ac: the number in
  # data/server.pid is no process (it is handed out again once its own has
  # ended) — scripts/hub-stop.mjs signals only THIS folder's server, proven by
  # what the server wrote of itself, once, and answers what it found. The page
  # reads «still runs the version before» (src/lib/app.js): keep those words.
  STOP=0; node scripts/hub-stop.mjs || STOP=$?
  case "$STOP" in
    0) echo "✓ Updated and restarted. The supervisor respawns the server in ~2s; the UI reconnects momentarily." ;;
    5) echo "✓ Updated. The server is still stopping: it comes back on the new version as soon as it has ended." ;;
    4) if [ -z "$NEW" ]; then same; else
       echo "✓ Updated. The files here name no server that runs now. If one does, it still runs the version before:"
       echo "  stop that server process yourself and its supervisor starts it again (agent sessions survive; a container's own restart ends them)."
       fi ;;
    *) if [ -z "$NEW" ]; then same; else
       echo "✓ Updated. Which process is the running server could not be told for certain, so none was stopped: it still runs the version before."
       echo "  Stop that server process yourself and its supervisor starts it again (agent sessions survive; a container's own restart ends them)."
       fi ;;
  esac
elif [ -z "$NEW" ]; then
  same
else
  # B-55ac: no service of the system's, and nothing said that a launcher starts the server again: it is NOT stopped here (nobody
  # may bring it back). A shell beside ./run.sh or in a container has no mark either, so the words say what this run was TOLD,
  # never what is there. The page reads «still runs the version before»: keep those words.
  echo "✓ Updated. This run was not told that anything starts the server again once it ends, so it was not stopped: it still runs the version before."
  echo "  Restart your server process yourself (agent sessions survive; a container's own restart ends them), or install the service: ./scripts/install-service.sh"
  echo "  Does a launcher of your own start it again when it ends? Start the server with VIBESPACE_SUPERVISED=1 in its environment, and the next update from the page restarts it."
fi
