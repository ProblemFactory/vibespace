#!/usr/bin/env bash
# Install VibeSpace as a systemd USER service (no root needed).
#
#   ./scripts/install-service.sh            # install + enable + start
#   ./scripts/install-service.sh --uninstall
#
# Why a user service (not system): it runs as YOUR user — the server spawns
# agent CLIs and reads ~/.claude / ~/.codex, so it must live in your user
# session anyway. Survives logout via lingering (enabled below). Manage with:
#   systemctl --user status|restart|stop vibespace
#   journalctl --user -u vibespace -f
#
# NOTE: the service does NOT build. Build at deploy time (npm run build),
# then `systemctl --user restart vibespace`. dtach sessions survive restarts.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO_DIR="$(pwd -P)"
NODE_BIN="$(command -v node)"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
UNIT="$UNIT_DIR/vibespace.service"

if [ "${1:-}" = "--uninstall" ]; then
  systemctl --user disable --now vibespace 2>/dev/null || true
  rm -f "$UNIT"
  systemctl --user daemon-reload
  echo "vibespace.service removed"
  exit 0
fi

[ -n "$NODE_BIN" ] || { echo "node not found on PATH" >&2; exit 1; }
mkdir -p "$UNIT_DIR"
cat > "$UNIT" <<EOF
[Unit]
Description=VibeSpace — web workspace for coding agents
# The repo may live on a network mount that appears late — keep retrying
# forever instead of giving up (StartLimitIntervalSec=0 disables the limit).
After=network.target
StartLimitIntervalSec=0

[Service]
Type=simple
WorkingDirectory=$REPO_DIR
ExecStart=$NODE_BIN server.js
Restart=always
RestartSec=5
Environment=PORT=${PORT:-3456}
# systemd's minimal user env has no ~/.local/bin or nvm bin — without this the
# server (and every CLI it spawns) can't find claude/codex/node ('/usr/bin/env:
# claude: No such file or directory' on resume; real incident).
Environment=PATH=$(dirname "$NODE_BIN"):$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin
# Optional operator env for THIS machine (2.369.135): the same variables the
# fleet chart injects from its Secret (the integration presets, the Google
# OAuth client presets, the public URL — see deploy/helm/vibespace-user/values.yaml)
# may be given here so a self-hosted instance gets cluster-style defaults
# without editing this unit. Missing file = ignored. Format: VAR='value' one
# per line, mode 600 — secrets never go in the unit.
EnvironmentFile=-%h/.config/vibespace/env
# Prefer killing memory hogs (browsers, builds) over the workspace server.
OOMScoreAdjust=-500
# An OOM kill of ONE process in this unit must not stop the server (B-442c,
# 2026-10-02 16:23, the owner's ruling): the unit's cgroup holds everything the
# server spawned — dtach sessions, agent CLIs and whatever they run — and
# systemd's default OOMPolicy=stop stopped the WHOLE service when the kernel
# OOM-killed a 45.7 GB scratch vibespace-device a lane's test had leaked in it.
# The kernel still kills the runaway; the server stays up.
OOMPolicy=continue
# Open-files limit, soft AND hard (one value sets both). node raises its OWN soft
# limit to the hard one at startup (measured: under 1024:524288 it runs at
# 524288/524288), so the "LimitNOFILESoft=1024" systemctl shows without this
# line is NOT what the server runs at — this line makes the unit say what the
# process and every session it spawns (dtach, wrappers, agent CLIs) really get.
# It is not the 2026-09-30 12:03 EMFILE: the server held ~75 handles; the
# workspace's FUSE daemon (bindfs, soft 1024) ran out and the file system relayed
# its EMFILE. For a FUSE-mounted workspace raise THAT mount's limit (a drop-in
# with LimitNOFILE= for its .mount unit) — the boot log's [fd] line and the fd
# gauge name who ran out. 524288 = systemd's default HARD limit (the value node
# raises itself to on a stock box); a lower number here would LOWER the server's.
LimitNOFILE=524288
# CRITICAL: only kill the node server on stop/restart — NOT the whole cgroup.
# Agent sessions run in dtach and must survive server restarts (that's the
# whole persistence design); the default control-group KillMode killed every
# dtach session spawned after the service migration on each restart (real
# incident: one session died on every restart while pre-migration ones lived).
KillMode=process

[Install]
WantedBy=default.target
EOF

systemctl --user daemon-reload
systemctl --user enable vibespace >/dev/null
# Lingering keeps user services running without an active login session.
loginctl enable-linger "$USER" 2>/dev/null || true
echo "Installed $UNIT"
echo "Start with: systemctl --user start vibespace"
# the last line: the address to open once it runs, with the code of this browser's first opening where one is asked (src/first-open.js; `vibespace code` shows it again)
"$NODE_BIN" -e 'console.log("Then open " + require("./src/first-open.js").beforeStart("data", { port: process.argv[1] }))' "${PORT:-3456}" || echo "Then open http://localhost:${PORT:-3456}"
