# VibeSpace — K8s deployment image (PETS model, thin runtime base).
# The built app is baked at /opt/vibespace-dist as a KNOWN-GOOD SEED; the
# entrypoint copies it into the per-user PVC (~/vibespace) on first boot and
# runs from there, so users can fork/modify VibeSpace and it survives pod
# rebuilds. See docs/design-k8s-deployment.md §4.
#
#   build:  docker build -f deploy/docker/Dockerfile --build-arg VIBESPACE_IMAGE_VERSION=<ver> -t <registry>/vibespace:<ver> .
#   (build context = repo root)

# ── Rung A of the app system (App persistence Layer 1, docs/design-app-persistence.zh.md §3.2) ──
# A minbase userland of THIS image's own release and arch (the same base image ⇒ the same VERSION_CODENAME and
# dpkg architecture as the final stage), taken in its OWN stage so the layer is cached apart from everything below
# (it changes only with the base image or the mirror argument). The server unpacks it into
# ~/.vibespace/sysroot/rootfs on Set up… (offline, seconds) instead of running debootstrap there (rung B, ~20 s +
# network). debootstrap needs no extra privilege for a minbase here: its proc mount inside the target fails as a
# warning only, and nothing in the tarball depends on it. Dropped before the tar: debootstrap's download cache
# (var/cache/apt/archives/*.deb) and the package lists — Set up runs apt-get update inside the app system first anyway.
FROM node:22-bookworm-slim AS minbase
ARG DEBIAN_MIRROR=http://deb.debian.org/debian
RUN set -e; . /etc/os-release; test -n "$VERSION_CODENAME"; \
    apt-get update && apt-get install -y --no-install-recommends debootstrap ca-certificates; \
    rm -rf /var/lib/apt/lists/*; \
    debootstrap --variant=minbase "$VERSION_CODENAME" /sysroot "$DEBIAN_MIRROR"; \
    test -f /sysroot/etc/os-release; \
    rm -f /sysroot/var/cache/apt/archives/*.deb; rm -rf /sysroot/var/lib/apt/lists/*; \
    mkdir -p /out && tar -C /sysroot -czpf /out/sysroot-minbase.tar.gz --numeric-owner . && rm -rf /sysroot

FROM node:22-bookworm-slim

# Runtime deps (same set as the single-container Dockerfile):
# dtach = session persistence; procps/psmisc = discovery; zip/unzip/tar = archives;
# git/curl = tooling + self-update; python3/make/g++ = node-pty native fallback;
# fontconfig = /api/fonts; openssh-client = remote hosts; rclone/fuse3 = S3 mounts.
# tini = pid 1 (see ENTRYPOINT below): a real init that REAPS every orphan.
# sudo (with visudo — the app system's boot install checks its drop-in with `visudo -cf` before installing it) +
# debootstrap = the app system's rung B (a userland built on the PVC when no tarball is baked; found in /usr/sbin).
# strace: the hub's own check of a new Claude Code (src/claude-oat-probe.js) proves nothing leaves the machine — without it
# a new version's long-lived-token accounts wait for a VibeSpace update (lane cli-self-measure)
RUN apt-get update && apt-get install -y --no-install-recommends \
      dtach procps psmisc zip unzip tar git curl ca-certificates strace \
      python3 make g++ fontconfig openssh-client rclone fuse3 sudo ceph-common kmod \
      tini debootstrap \
    && rm -rf /var/lib/apt/lists/*

# In-container desktop (noVNC through VibeSpace's own auth — src/vnc.js):
# TigerVNC bound to localhost + XFCE + Chromium. Started LAZILY by the server
# on the first desktop window; nothing runs for users who never open one.
# xpra is the FIRST rung of the desktop-app ladder (docs/design-desktop-apps §3): the package is present so the
# ladder picks it, nothing is enabled or started here — the keeper starts one per app session.
# D7 (docs/design-desktop-apps-seamless §5, owner 2026-09-25): xpra comes from xpra.org's bookworm repository,
# PINNED to 6.x — ONE protocol version fleet-wide, the one the rung was built and measured on (6.5.3); bookworm's own
# 3.1.3 (its html5 protocol never measured — the old §9-1 / §9-4) is no longer installed. The same source + pin the
# in-product install rung writes on a paired Linux box (src/desktop-apps.js xpraInstallPlan). xpra-x11 (the X11 server
# half) and xpra-html5 (the hosted client's worker) are RECOMMENDS of xpra-server there — named, since this image
# installs with --no-install-recommends. So is python3-setproctitle: with it xpra rewrites its own process title and
# environ (xpra/util/system.py) — the shape the rung was measured on; without it (3.6.0-rc1) the environ stays as spawned.
# xterm is the default registry's first row (presence-checked, never assumed).
# xdotool + wmctrl (P8-2 x4, design §7 / §9-8): the vnc-display rung's APP-FIT step
# moves/resizes the app's window to the framebuffer through xdotool (measured on
# the dev box's Xtigervnc 1.15 + xdotool 3.2016), and asks xfwm4 — present here —
# to maximise the app's CLIENT window (never the WM frame) through wmctrl; without
# them the keeper records the refusal by name and the app is shown where X put it.
# The WM path was MEASURED 2026-09-22 with this image's own xfwm4 4.18 against a
# scratch X (§9-8): the frame becomes exactly the framebuffer.
# xvfb (2026-09-30, a fleet user's Google sign-in refused as "this browser may
# not be secure"): the agent browser's hidden-window rung (src/browser-display.js)
# lets agent-browser start its OWN invisible Xvfb for a headed launch, so the
# browser reports a normal `Chrome/<major>` UA instead of `HeadlessChrome/…`;
# without the binary every fleet pod falls to the headless rung, which sign-in
# pages read as automation. at-spi2-core + gir1.2-atspi-2.0 + python3-gi: the
# window-target TREE (src/window-targets-helper.py reads libatspi through
# GObject introspection) — without them every shared window is pixels-only;
# xdotool above is the window-target INPUT rung (XTest) as well as the app-fit.
# x11vnc (3.6.0): the vnc-display rung's second recipe, Xvfb + x11vnc
# (src/desktop-apps.js `needs`), beside Xvnc. xclip: the X clipboard the
# server's image paste and the desktop apps' clipboard read and write
# (src/routes/files.js, the xpra clipboard leg). ffmpeg: the pixels of a
# shared window (x11grab, src/window-desktop.js captureVerdict refuses
# `capture_unavailable` without it).
RUN install -d -m 0755 /usr/share/keyrings \
    && curl -fsSL https://xpra.org/xpra.asc -o /usr/share/keyrings/xpra.asc.new \
    && (K=/usr/share/keyrings/xpra.asc.new; echo '4df3209ea4b759f0b5838b60baedb6893ec62df7abad9046462176a6e6a7ed7d  '"$K" | sha256sum -c --status || { rm -f "$K"; echo "the key file at https://xpra.org/xpra.asc is not the pinned one (SHA-256 4df3209ea4b759f0b5838b60baedb6893ec62df7abad9046462176a6e6a7ed7d, xpra.org's key B4993B57323148E37977E5D873254CAD17978FAF alone) - a key the publisher changed is refused too - nothing was changed" >&2; exit 3; }) \
    && mv -f /usr/share/keyrings/xpra.asc.new /usr/share/keyrings/xpra.asc \
    && printf '%s\n' 'Types: deb' 'URIs: https://xpra.org' 'Suites: bookworm' 'Components: main' 'Signed-By: /usr/share/keyrings/xpra.asc' > /etc/apt/sources.list.d/xpra.sources \
    && printf '%s\n' 'Package: xpra*' 'Pin: version 6.*' 'Pin-Priority: 1001' > /etc/apt/preferences.d/xpra-vibespace
RUN apt-get update && apt-get install -y --no-install-recommends \
      tigervnc-standalone-server dbus-x11 xfce4-session xfwm4 xfce4-panel \
      xfdesktop4 xfce4-terminal thunar chromium xterm xdotool wmctrl \
      xpra xpra-x11 xpra-html5 python3-setproctitle \
      xvfb at-spi2-core gir1.2-atspi-2.0 python3-gi \
      x11vnc xclip ffmpeg \
      fonts-noto-cjk fonts-noto-color-emoji xdg-utils \
      adwaita-icon-theme \
    && rm -rf /var/lib/apt/lists/*
# Chromium in an unprivileged container: the setuid/user-namespace sandbox is
# unavailable (couldn't launch at all) and /dev/shm is tiny. Acceptable for a
# single-user container. Debian chromium sources /etc/chromium.d/*.
RUN mkdir -p /etc/chromium.d && printf '%s\n' 'export CHROMIUM_FLAGS="$CHROMIUM_FLAGS --no-sandbox --disable-dev-shm-usage"' > /etc/chromium.d/99-container
# Curated XFCE defaults (system-wide, read from /etc/xdg when the user has no
# config yet — i.e. a fresh desktop). Fixes two stock-panel bugs on first boot:
# (1) the default panel ships an EMPTY 4th launcher — a "Settings" button with
# no command that does nothing when clicked (real report); we point it at
# xfce4-settings-manager. (2) the Terminal/File Manager launchers use
# `exo-open --launch <Category>` which silently no-ops with no preferred app
# registered — helpers.rc sets all three (Terminal/Files/Browser).
# The panel launchers bind DIRECTLY to their apps (xfce4-terminal / thunar /
# chromium / xfce4-settings-manager) instead of `exo-open --launch <Category>`
# — the exo indirection silently no-ops without a registered preferred app and
# was a recurring "the button does nothing" source (user directive: bind the
# browser straight to chromium).
COPY deploy/docker/xfce/xfconf/xfce-perchannel-xml/xfce4-panel.xml /etc/xdg/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml
COPY deploy/docker/xfce/panel/ /etc/xdg/xfce4/panel/
COPY deploy/docker/xfce/helpers.rc /etc/xdg/xfce4/helpers.rc
# fuse mounts as the non-root user: fusermount3 must be SETUID ROOT — the
# standard desktop-Linux mechanism. In-container capability grants don't
# survive a non-root execve (CapEff stays 0), so setuid is the only reliable
# path (pod still needs the /dev/fuse device + default allowPrivilegeEscalation).
# fusermount also wants /etc/mtab.
RUN chmod u+s /usr/bin/fusermount3 && ln -sf /proc/self/mounts /etc/mtab

# Agent CLIs + mc (share-credential minting). bypassPermissions is blocked for
# root → the app runs as the non-root `vibe` user below.
# dl.min.io answered 410 Gone on 2026-09-30 (MinIO retired its download host);
# the last community release of mc lives on GitHub — pinned by tag AND sha256
# (amd64 / arm64), so a moved or replaced asset fails the build by name.
RUN set -e; arch="$(dpkg --print-architecture)"; \
    case "$arch" in \
      amd64) sha=01f866e9c5f9b87c2b09116fa5d7c06695b106242d829a8bb32990c00312e891 ;; \
      arm64) sha=14c8c9616cfce4636add161304353244e8de383b2e2752c0e9dad01d4c27c12c ;; \
      *) echo "mc: no pinned build for $arch" >&2; exit 1 ;; \
    esac; \
    curl -fsSL "https://github.com/minio/mc/releases/download/RELEASE.2025-08-13T08-35-41Z/mc.linux-${arch}.RELEASE.2025-08-13T08-35-41Z" -o /usr/local/bin/mc \
    && echo "${sha}  /usr/local/bin/mc" | sha256sum -c - \
    && chmod +x /usr/local/bin/mc
# rclone at /usr/local/bin (shadows Debian's 1.60): the version and the vendor's
# digests of src/rclone-pin.js, checked before it is unpacked (test-rclone-pin
# holds the two together). A proxy in front of an S3 storage (Cloudflare) rewrites
# the Accept-Encoding header, and a signature that holds it is refused: this
# version leaves the header out by a flag VibeSpace gives it, temporary keys too.
RUN set -e; arch="$(dpkg --print-architecture)"; \
    case "$arch" in \
      amd64) sha=76e009a1d5d9325eeec3f9e0f6140c48f7b06a8cc66cec4d8ce8f1024ffa6c31 ;; \
      arm64) sha=3eef4b7ed3f71f9d8c37ab63939caafb35f61441819bb91c53b4ce5c1181c698 ;; \
      *) echo "rclone: no pinned build for $arch" >&2; exit 1 ;; \
    esac; \
    curl -fsSL "https://downloads.rclone.org/v1.76.1/rclone-v1.76.1-linux-${arch}.zip" -o /tmp/rc.zip \
    && echo "${sha}  /tmp/rc.zip" | sha256sum -c - \
    && unzip -j /tmp/rc.zip -d /usr/local/bin '*/rclone' && chmod +x /usr/local/bin/rclone && rm /tmp/rc.zip
RUN npm install -g @anthropic-ai/claude-code @openai/codex
# agent-browser = the engine the agent's browser runs on (data/bin/vibespace-browser
# drives it). PINNED to the version src/browser-verbs.js measured its verb and
# flag tables on (TABLE_VERSION); the build fails by name if npm hands back
# anything else. Baked here so every pod has it. What a person or an agent
# installs with npm goes under the home (the npm step below), outlives a rebuild
# and stands BEFORE this copy; the browser command says so when that one's
# version is another. Its postinstall points
# /usr/local/bin/agent-browser at the native binary; nothing is downloaded at
# runtime: with no ~/.agent-browser/browsers it launches the Debian chromium
# installed above (in the CDP census).
RUN npm install -g agent-browser@0.38.2 \
    && test "$(agent-browser --version)" = "agent-browser 0.38.2"

# node:22 ships a `node` user at UID 1000 — remove it so `vibe` gets 1000
# (matches the default host user, keeps bind-mount ownership sane).
# Single-user container: the npm global tree belongs to `vibe`, so a step that
# still names /usr/local (`npm i -g --prefix /usr/local …`, a home whose own
# ~/.npmrc says so) works without root.
RUN userdel -r node 2>/dev/null || true; \
    useradd -m -u 1000 -s /bin/bash vibe; \
    chown -R vibe:vibe /usr/local/lib/node_modules /usr/local/bin
# WHERE npm PUTS A PROGRAM (row B-e243): under the home, which a rebuild keeps —
# never into this image's own folder, which goes with the container (an agent
# program updated there fell back to the image's version at the next rebuild).
# npm's own settings file says it (deploy/docker/npmrc) and every login shell
# finds ~/.local/bin first (deploy/docker/profile-path.sh). Root keeps /usr/local:
# the build and `sudo` by /root/.npmrc, a `kubectl exec` and an image built FROM
# this one by npm_config_prefix (at the end; the boot takes it away from the app).
# `npx <a program of the image>` still finds it: npm's npx knows only the home's
# folder and would fetch the registry's package of that name
# (deploy/docker/npx-image.js stands in front of it, linked as npx).
# It stands AFTER the global installs above, and the build ASKS npm, a login shell
# and npx (every npm program of this image, as vibe with a new home, told to
# install nothing): another answer fails it by name.
COPY deploy/docker/npmrc /usr/local/lib/node_modules/npm/npmrc
COPY deploy/docker/profile-path.sh /etc/profile.d/vibespace-path.sh
COPY deploy/docker/npx-image.js /usr/local/lib/node_modules/npm/bin/npx-image.js
RUN set -e; echo 'prefix=/usr/local' > /root/.npmrc; \
    chmod 755 /usr/local/lib/node_modules/npm/bin/npx-image.js; ln -sfn ../lib/node_modules/npm/bin/npx-image.js /usr/local/bin/npx; \
    want() { [ -n "$2" ] && [ "$2" = "$3" ] || { echo "$1 is «$2», not «$3»" >&2; exit 1; }; }; \
    want "npm's global folder for root" "$(HOME=/root npm prefix -g --no-update-notifier)" /usr/local; \
    want "npm's global folder for vibe" "$(runuser -u vibe -- env HOME=/home/vibe npm prefix -g --no-update-notifier)" /home/vibe/.local; \
    want "the first folder of vibe's login shell" "$(runuser -u vibe -- env HOME=/home/vibe bash -lc 'echo "${PATH%%:*}"')" /home/vibe/.local/bin; \
    new="$(runuser -u vibe -- mktemp -d)"; as() { runuser -u vibe -- env HOME="$new" "$@" < /dev/null; }; asked=' '; \
    for at in /usr/local/bin/*; do \
      case "$(readlink -f "$at")" in /usr/local/lib/node_modules/*) ;; *) continue ;; esac; \
      n="${at##*/}"; asked="$asked$n "; want "what npx $n runs for vibe" "$(as npx --no -- "$n" --version)" "$(as "$at" --version)"; \
    done; \
    for n in claude codex agent-browser; do case "$asked" in *" $n "*) ;; *) echo "npx was not asked for $n: no npm program of that name in /usr/local/bin" >&2; exit 1 ;; esac; done; \
    rm -rf "$new" /home/vibe/.npm
# The instance user OWNS their container: passwordless sudo (user request —
# in-terminal apt installs etc.). The rootfs is EPHEMERAL — persistent setup
# belongs in ~/.vibespace-init.sh (re-run each boot), now with sudo available.
# Root stays confined to the pod's namespaces/securityContext; the app itself
# still runs as vibe (Claude blocks bypassPermissions as root).
RUN echo 'vibe ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/vibe && chmod 0440 /etc/sudoers.d/vibe

# Bake the app into the SEED location as a REAL git checkout (public repo), so
# the entrypoint's copy into the PVC is a working checkout — users can then
# ⚙ → Update (git pull) and fork/modify (the pets model). A plain `COPY . .`
# would drop .git (.dockerignore) and break self-update. npm ci + build here so
# first boot is a fast offline copy, not a network clone.
ARG VIBESPACE_REF=master
# reset --hard (not checkout): a SHA ref must NOT leave the seed on a detached
# HEAD — the PVC copy inherits it and `git pull` self-update breaks.
# THE SEED IS CLEAN BY ASSERTION (lane cluster-presets P6): the build's own
# tracked rewrites (package-lock.json under an npm that reformats it,
# src/agentd/version.js stamped by build:agentd — THE SAME LIST as
# scripts/update.sh's, derived from package.json's build by scripts/test-fleet-image-seed.mjs) go
# back to the commit's, then `git status --porcelain` must be EMPTY or the
# image build fails naming the file: a fresh pod's first bare
# `git pull --ff-only` must never meet a modified tree. A tracked file a build
# rewrites is a bug to name (add it to both lists), never to tolerate.
RUN git clone https://github.com/ProblemFactory/vibespace /opt/vibespace-dist \
    && cd /opt/vibespace-dist \
    && git reset --hard "$VIBESPACE_REF" \
    && npm ci \
    && npm run build \
    && git checkout HEAD -- package-lock.json \
    && git checkout HEAD -- src/agentd/version.js \
    && dirty="$(git status --porcelain)" \
    && if [ -n "$dirty" ]; then echo "the seed checkout is DIRTY after the build (a tracked file a build rewrites, or an unignored build output):" >&2; echo "$dirty" >&2; exit 1; fi \
    && chown -R vibe:vibe /opt/vibespace-dist
# NOTE: do NOT `rm -rf data` — data/bin/ holds TRACKED static tools the server
# references (pty-wrapper.js, chat-wrapper.js, vibespace-*). A fresh clone's
# data/ contains only those (runtime state is gitignored), so keep it.

COPY deploy/docker/entrypoint.sh /usr/local/bin/vibespace-entrypoint
COPY deploy/docker/boot-root.sh /usr/local/bin/vibespace-boot
RUN chmod +x /usr/local/bin/vibespace-entrypoint /usr/local/bin/vibespace-boot

# The app system's rung A tarball (the minbase stage above) + THE BASE-ID STAMP (design §3.7): image.json
# {version, built, codename} and base-packages.tsv (every installed package of THIS image: name, arch, version — tab
# separated, sorted; the apt layers above are the last to install any) so "the base moved" is a fact, never a guess.
# The build fails by name when /etc/os-release carries no VERSION_CODENAME (the app system's identity and its Rebase
# verdict read it) or when sudo / visudo / debootstrap / the tarball is missing.
COPY --from=minbase /out/sysroot-minbase.tar.gz /usr/share/vibespace/sysroot-minbase.tar.gz
ARG VIBESPACE_IMAGE_VERSION=dev
RUN set -e; . /etc/os-release; \
    if [ -z "${VERSION_CODENAME:-}" ]; then echo "/etc/os-release carries no VERSION_CODENAME" >&2; exit 1; fi; \
    for f in /usr/bin/sudo /usr/sbin/visudo /usr/sbin/debootstrap; do [ -x "$f" ] || { echo "missing $f" >&2; exit 1; }; done; \
    tar -tzf /usr/share/vibespace/sysroot-minbase.tar.gz ./etc/os-release > /dev/null; \
    printf '{"version":"%s","built":"%s","codename":"%s"}\n' "$VIBESPACE_IMAGE_VERSION" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$VERSION_CODENAME" > /usr/share/vibespace/image.json; \
    dpkg-query -W -f='${db:Status-Abbrev}\t${Package}\t${Architecture}\t${Version}\n' | awk -F'\t' '$1 ~ /^ii/ { print $2 "\t" $3 "\t" $4 }' | sort > /usr/share/vibespace/base-packages.tsv; \
    [ -s /usr/share/vibespace/base-packages.tsv ]

# Container starts as ROOT for one purpose: the boot wrapper renames `vibe`
# to the instance name (guarded — only when the PVC is mounted at the new
# home) then drops to that user via runuser. The app never runs as root.
USER root
# ~/.local/bin on PATH: claude's native installer (the onboarding Install
# button) lands there — on the PVC, so a user-installed CLI survives image
# rebuilds. The dir may not exist yet; PATH entries may dangle harmlessly.
# npm_config_prefix: root with the user's HOME (a `kubectl exec`, a RUN of an image
# built FROM this one) installs into the image, as ever; boot-root.sh drops it
# before the app, whose npm installs under the home (row B-e243).
ENV HOME=/home/vibe \
    PATH=/home/vibe/.local/bin:$PATH \
    npm_config_prefix=/usr/local \
    NO_AUTO_UPDATE=1 \
    VIBESPACE_GENERATE_PASSWORD=1 \
    PORT=3456 \
    HOST=0.0.0.0
WORKDIR /home/vibe
EXPOSE 3456
# pid 1 = tini (3.6.0): every detached process the product starts (dtach
# masters, agent-browser daemons and their Chrome, xpra, Xvfb, install
# runners) is reparented to pid 1 when its parent dies. `runuser` as pid 1
# never reaped them — they stayed zombies until the pod restarted (thousands
# per pod), and a zombie reads ALIVE to `kill -0` and `tail --pid`, so a
# wait on one never ended. tini reaps every orphan and forwards SIGTERM to
# the boot wrapper (runuser passes it on to the supervised entrypoint).
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/vibespace-boot"]
