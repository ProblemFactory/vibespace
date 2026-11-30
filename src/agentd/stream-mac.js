'use strict';
/**
 * THE MAC SCREEN SOURCE — a paired Mac's whole display or ONE of its windows as the stream's picture (DEVICE: inside agentd;
 * design q-041 r3 §1/§3 P3m, lane stream-p3m-build; every number: lane stream-p3m-probe's report). createScreen's darwin
 * branch (src/agentd/stream-screen.js) IS this file — the same `{ facts, source }` and the same source interface:
 *   { kind: 'screen', origin, fps, start(onAccessUnit, onEnd), stop(), requestKeyframe(), setTargetKbps(kbps), stats(), inputTarget() }
 * What runs is decided by src/stream-plan.js planMacScreen (PURE); this file keeps THE HELPER and spawns it.
 *
 * THE HELPER (tools/vibespace-screen/vibespace-screen.swift; its text rides this bundle — src/agentd/mac-helper-source.js):
 *   one binary at a FIXED path, ~/.vibespace/helpers/vibespace-screen (+ .version, .state.json — SP.macHelperPaths). It is
 *   spawned DISCLAIMED (SP.macHelperSpawn: its own `--disclaim` re-spawn) so macOS keys Screen Recording / Accessibility on
 *   IT — never on this agent's node (a plain child of the agent is node BY PATH: measured). ensure(): the version file says the
 *   shipped VERSION ⇒ ready. Else, in order: the hub's prebuilt pushed beside it (`vibespace-screen-<VERSION>` — src/server/
 *   desktop-webrtc.js pushes it over the device link when a stream finds no helper) · built HERE when a compiler exists (both
 *   slices at once, lipo, one ad-hoc signature — SP.macBuildPlan; the compiler is found by FILE under `xcode-select -p`, never
 *   by running the /usr/bin trampoline first, which opens the "install the developer tools" dialog on the owner's screen) ·
 *   else `no_helper` naming both recipes. A REPLACED helper whose old version held its Screen Recording grant is a NEW TCC
 *   client (an ad-hoc grant = path + cdhash: measured), so its state says `regrant` until the facts see the grant again — the
 *   plan then refuses `helper_changed_regrant`, never a bare screen_permission.
 *   THE IDENTITY (lane apple-signing — docs/design-apple-signing.zh.md §2–§3): a pushed prebuilt is JUDGED before it is put at the
 *   fixed path (= before any exec; src/mac-helper-identity.js: `codesign --verify --strict` + `-dv --verbose=4` → developer-id /
 *   adhoc / other / unsigned → swapVerdict against HELPER_TEAM_IDS): refused BY NAME `helper_unsigned` (the file removed, the state
 *   says so, the local build stays the fallback — ad-hoc by construction, never pushed); a Developer ID build by a pinned team is
 *   taken even over an installed ad-hoc build of the SAME version — the LAST re-grant (`helper_signed_regrant`): tccd keys a
 *   Developer ID helper on its requirement (identifier + Team ID), so every later version keeps the grant (regrantVerdict). The
 *   facts carry `helper.identity` + `helper.wantSigned`; the offer answer carries them too and the hub pushes its signed prebuilt
 *   once (src/server/desktop-webrtc.js). The fast path (version file + binary, nothing pushed) still runs NOTHING.
 *   A REFUSAL IS ABOUT BYTES (round 3, acceptance r1 M1): `.state.json` keeps `refused: { version, sha256, code, why, at, agent }` —
 *   the same bytes pushed again stand refused without a codesign run; other bytes, another helper version or an upgraded agent
 *   (the pin commit) are judged afresh. A codesign run that answered nothing (killed by its timeout) is NO verdict: the file stays
 *   (`pending`, judged at the next ensure(); the UNJUDGED_MAX-th time counts as refused). The `helper_unsigned` answer names the
 *   refused bytes, so the hub sends a DIFFERENT prebuilt or says why the same one is not re-sent (pushMacHelper).
 *   ROUND 4 (acceptance r3 minors): `pending` is tied to the pushed FILE — the file gone (a cleanup, a disk tool, a restore) ⇒ pending
 *   dropped, the next push judged afresh (the hub re-sends when the Mac answers no_helper again); a refusal born of UNANSWERED codesign
 *   runs is not for ever: it carries `until` (UNANSWERED_RETRY_MS after the third run) and this process's `boot` — past the time, or at
 *   the agent's next start, the same bytes are judged afresh; its why names the time (the stream verdict's detail; the hub's words too).
 * FACTS (`stream-facts` on a Mac): the helper's own (run disclaimed, so its TCC answer is ITS grant) — displays, windows, TCC,
 *   the lock, its version — and the helper's state; kept FACTS_MS (a window source re-reads once when its window is not in them).
 *   THE GRANT'S EVENTS (lane stream-mac-ax-respawn): the helper keeps the last tcc a facts read saw; every read, and the
 *   Accessibility door (openSettings — then ONE forced re-read), reach whoever listens through ONE hook, `helper.onTcc(fn)` —
 *   THE injector (src/input-inject.js macRespawn: a grant that changed under its resident input child replaces that child).
 * THE PICKER (`stream-windows` on a Mac — int304: the one picker of both platforms): the facts' windows in src/stream-window.js's
 *   shape (SP.macWindowRows); `restore` is Windows' only (a Mac's stream of a minimized window ends): restore_unsupported.
 * THE WINDOW LOOK + THE SCREEN TABLE of src/machine-window.js (`window-track`, `display-facts` — lane mac-window-list-helper:
 *   on a Mac NOTHING under node reads the screen): `look()` = fresh facts, refused BY NAME without the helper's Screen Recording
 *   (the window list needs it — never a node-attributed read instead); `look({ windows: false })` = the table (no grant needed,
 *   the facts kept FACTS_MS); `starts(pids)` = each process's start (`ps -o lstart=` — a process read).
 * THE SOURCE: `vibespace-screen --disclaim capture …` → FLV on stdout (SP.flvReader — no new parser), `key` / `bps <n>` on
 *   stdin (a key on the SAME frame; the bitrate LIVE — no encoder restart), JSON lines on stderr (started
 *   → the input's target, frame → a window that moved, stats once a second, end {code}). ENDINGS BY NAME: the helper's end code
 *   (window_minimized, window_gone, display_gone, screen_permission, encoder_failed, capture_failed, enumeration_timeout,
 *   start_timeout — lane mac-locked-capture's bounds); an exit without one = capture_exited (its last stderr line logged). GONE MEANS GONE (lane stream-fallback-never-silent — incident
 *   inc-mvf7z2a3-9sxi): the helper names EVERY SCStream stop display_gone / window_gone (measured: -3805 «application connection
 *   interrupted» the moment a sibling capture ended), so that word is believed only when two facts reads 1 s apart lack the
 *   display / window (SP.judgeGone); else the SAME session captures again in place — a new helper, the same sid, the rate it had
 *   reached — twice a minute at most (SP.captureRestart), then it ends capture_interrupted.
 * THE LOCK (lane mac-locked-capture — measured on the owner's Mac, macOS 27.0.1: a capture started on a LOCKED screen waited in
 *   ScreenCaptureKit for good, a running one was interrupted ~30 s after the lock and its capture started again waited the same
 *   way, nothing healed at the unlock — the window stayed black): the lock is a STATE of the session (SP.LOCK_RULE), never its
 *   end. The helper's `end locked` (it checks before any ScreenCaptureKit call, and when a bound fires), the plan's facts saying
 *   locked at the start, or ANY ending whose forced facts read says locked (the judge's first read for a gone word) ⇒ no helper
 *   runs; the facts are read every LOCK_RULE.everyMs; the first read that says unlocked captures again IN PLACE (a new helper, the
 *   same session, a key frame first) — the page's picture comes back without a click. Past LOCK_RULE.maxMs the session ends
 *   `screen_locked`. A helper that never says `started` within LOCK_RULE.startMs is ended `start_timeout` (the agent's own bound —
 *   then judged the same way). The host hears every change (`start`'s third hook) and reads `paused()` —
 *   { why: 'locked', since, checks } | null — into each stream-stats push (src/agentd/stream-host.js).
 * THE RATE (lane stream-mac-rate — 「mac画面有了但是压缩的厉害」: the owner's 1440p60 went 8000 → 300 kbps 2.2 s in and stayed —
 *   werift's estimate obeyed, which counts ~one packet a picture: THE ESTIMATE): src/stream-plan.js THE RATE, the window road's rule —
 *   SP.rateFollower with MAC_RATE_RULE: never under the picture's floor (plan.floor — kbpsFloor of its pixels × its rate), an
 *   echo changes nothing, a shortfall held 2 s steps down (`bps`, live), 10 s without one climbs 25 % back toward the cap.
 * THE SOUND (lane speaker-passthrough-v1, backlog B-aec9 — lane stream-audio-probe legs 2a–2d): `source.audio(onPacket, {onEnd})` = the
 *   strip's 「声音」 on THIS session's helper — `audio on` on its stdin turns capturesAudio on in the SAME SCStream (no new TCC class:
 *   it rides Screen Recording, 「屏幕与系统录音」), AudioToolbox encodes Opus, the packets come back as FLV audio tags beside the
 *   pictures (SP.flvReader `audio`) → onPacket. A live switch the helper refuses (its `audio` line names the error) is answered ONCE
 *   by the same capture started again IN PLACE with `--audio` (the picture freezes a moment); `audio off` stops the encoding at
 *   once. A helper started again in place (GONE MEANS GONE) gets the sound back. A NEW HELPER VERSION = the owner switches Screen
 *   Recording on once more for it (helper_changed_regrant — the Machines card says so).
 */
const SP = require('../stream-plan.js');
const DFILE = require('./durable-file.js');   // B-93e7: the device's one door — the helper's state and version take their name only after ONE sync
const SRC = require('./mac-helper-source.js');
const MI = require('../mac-helper-identity.js'); // lane apple-signing: who signed a pushed helper, and whether it goes to the fixed path
const SND = require('../sound-model.js'); // lane speaker-passthrough-v1: the sound's limits + the Opus packet's samples
const MW = require('../machine-window.js');
const crypto = require('crypto'); // lane apple-signing round 3: a refusal names the BYTES it judged (sha256 of the pushed file)
const AGENT_VERSION = process.env.VIBESPACE_AGENTD_VERSION || require('./version.js').VERSION; // …and the agent that judged them (an upgraded agent judges afresh)

const FACTS_MS = 30000;
const RUN_MS = 20000;          // one facts run
const BUILD_MS = 120000;       // one swiftc slice at most (measured ≈ 4–6 s a slice on an M4 Pro)
const TAIL = 3;
const UNJUDGED_MAX = 3;        // round 3: codesign runs that answered NOTHING on the same bytes before they count as refused
const UNANSWERED_RETRY_MS = 30 * 60 * 1000; // round 4: such a refusal expires after this (the same bytes judged again), and at the agent's next start
const BOOT = `${process.pid}@${Date.now().toString(36)}`; // round 4: this agent process — a refusal born of unanswered runs does not outlive it
const named = (code, error, extra) => ({ ok: false, code, error, ...(extra || {}) });
const RECIPE = 'on the Mac: `xcode-select --install` (the Command Line Tools — the agent then builds its screen helper itself), or put the release\'s prebuilt helper (vibespace-screen + .version, and its .identity.json when the release published one) in the hub\'s data/bin/helpers/ — the hub pushes what it has and the Mac judges it';
/** What a hub needs to know about a judged push (round 3): the refused bytes (never sent again — a DIFFERENT prebuilt is judged afresh)
 *  or the bytes still being judged. */
const pushWord = (h) => ({ ...(h && h.refused ? { refused: { version: h.refused.version, sha256: h.refused.sha256, code: h.refused.code, why: h.refused.why, agent: h.refused.agent, ...(h.refused.until ? { until: h.refused.until } : {}) } } : {}), ...(h && h.pending ? { pending: { version: h.pending.version, sha256: h.pending.sha256, tries: h.pending.tries } } : {}) });

/** THE HELPER of this Mac: its fixed place, version, build / prebuilt, TCC memory. */
function createMacHelper({ execFile, fs, home, log = () => { }, now = Date.now, version = SRC.VERSION, source = SRC.SOURCE, env = process.env, teamIds = MI.HELPER_TEAM_IDS, codesign = MI.MAC_CODESIGN, agentVersion = AGENT_VERSION, boot = BOOT } = {}) {
  const P = SP.macHelperPaths(home);
  let building = null;
  const run = (file, args, timeout = RUN_MS, more = null) => new Promise((resolve) => {
    try { execFile(file, args, { env: more ? { ...env, ...more } : env, timeout, maxBuffer: 4 << 20, encoding: 'utf8' }, (err, stdout, stderr) => resolve({ err, stdout: String(stdout || ''), stderr: String(stderr || '') })); } catch (e) { resolve({ err: e, stdout: '', stderr: '' }); }
  });
  const isFile = (f) => { try { return fs.statSync(f).isFile(); } catch { return false; } };
  const installed = () => { try { return fs.readFileSync(P.version, 'utf8').trim() || null; } catch { return null; } };
  const readState = () => { try { const o = JSON.parse(fs.readFileSync(P.state, 'utf8')); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
  const writeState = (o) => { try { fs.mkdirSync(P.dir, { recursive: true }); DFILE.writeDurable({ fs, file: P.state, tmp: `${P.state}.${process.pid}.tmp`, data: JSON.stringify(o), log, what: 'the mac screen helper\'s state' }); } catch (e) { log(`[stream] mac helper state not written (${e && e.code})`); } };
  const sha256Of = (f) => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch { return null; } };
  /** A refusal / a pending judgment is a fact about BYTES of THIS helper version judged by THIS agent (round 3) — any other is stale.
   *  Round 4: a refusal born of unanswered codesign runs (`until`) stands only in the process that recorded it and before its time. */
  const own = (r) => (r && typeof r === 'object' && r.version === version && r.agent === agentVersion && typeof r.sha256 === 'string' && (r.until == null || (r.boot === boot && now() < r.until)) ? r : null);
  const pendingOf = (st) => (isFile(P.incoming(version)) ? own(st.pending) : null); // round 4: a pending judgment is about a FILE — gone, it is no fact
  /** A codesign run that answered NOTHING (killed by its timeout) is no verdict about the file (round 3, acceptance r1 M1). */
  const timedOut = (r) => !!(r.err && (r.err.killed === true || r.err.signal));
  const unjudged = (what, r) => ({ kind: 'unjudged', teamId: null, identifier: null, cdhash: null, authority: [], why: `codesign ${what} answered nothing in 30 s (${(r.err && r.err.signal) || 'timeout'})` });
  /** A compiler on this Mac — by FILE (the Command Line Tools or Xcode under `xcode-select -p`). → '/usr/bin/swiftc' | null */
  async function compiler() {
    const r = await run('/usr/bin/xcode-select', ['-p'], 5000);
    const dirs = [...new Set([r.err ? '' : r.stdout.trim(), '/Library/Developer/CommandLineTools'].filter(Boolean))];
    for (const d of dirs) for (const f of [`${d}/usr/bin/swiftc`, `${d}/Toolchains/XcodeDefault.xctoolchain/usr/bin/swiftc`]) if (isFile(f)) return '/usr/bin/swiftc'; // statSync follows the CLT's swiftc → swift-frontend link
    return null;
  }
  /** Who signed a file (lane apple-signing): the strict verification, then the facts — and for a Developer ID build the designated
   *  requirement it carries (round 2: READ from the file — what tccd will key the grant on — never assumed; one that is not THE
   *  Developer ID requirement is refused). All through codesign ON THE MAC. → identityVerdict's (+ requirement) */
  async function identityOf(file) {
    const [vf, dv, dr] = MI.verifyPlan(file, codesign);
    const v = await run(vf.file, vf.args, 30000);
    if (timedOut(v)) return unjudged('--verify --strict', v);
    if (v.err) return { kind: 'unsigned', teamId: null, identifier: null, cdhash: null, authority: [], why: `codesign --verify refused it (${(v.stderr.trim().split('\n').pop() || v.err.message || '').slice(0, 160)})` };
    const d = await run(dv.file, dv.args, 30000);
    if (timedOut(d)) return unjudged('-dv', d);
    const id = MI.identityVerdict(MI.parseCodesignInfo(d.stderr || d.stdout), { teamIds });
    if (id.kind !== 'developer-id') return id; // an ad-hoc requirement is its cdhash by construction; other / unsigned are refused already
    const r = await run(dr.file, dr.args, 30000);
    if (timedOut(r)) return unjudged('-dr -', r);
    const req = MI.parseDesignatedRequirement(`${r.stderr || ''}\n${r.stdout || ''}`);
    const bad = r.err ? `codesign -dr failed (${(r.stderr.trim().split('\n').pop() || r.err.message || '').slice(0, 160)})` : MI.requirementVerdict(req, { teamId: id.teamId, identifier: id.identifier });
    if (bad) return { ...id, kind: 'other', why: `its designated requirement is not the Developer ID one the grant must key on — ${bad}` };
    return { ...id, requirement: req.designated };
  }
  async function build(swiftc) {
    const dir = `${P.dir}/.build-${process.pid}`, src = `${dir}/vibespace-screen.swift`, out = `${dir}/vibespace-screen`;
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(src, SP.macHelperSourceFile(version, source));
      const plan = SP.macBuildPlan({ swiftc, src, dir, out });
      const t0 = now();
      const slices = await Promise.all(plan.slices.map((s) => run(s.file, s.args, BUILD_MS)));
      const bad = slices.find((r) => r.err);
      if (bad) return named('no_helper', `the screen helper did not build here (${(bad.stderr.trim().split('\n').find((l) => /error/.test(l)) || (bad.err && bad.err.message) || '').slice(0, 200)}) — ${RECIPE}`);
      for (const s of plan.after) { const r = await run(s.file, s.args, 30000); if (r.err) return named('no_helper', `the screen helper did not build here (${s.file}: ${(r.stderr.trim() || r.err.message).slice(0, 160)})`); }
      fs.chmodSync(out, 0o755);
      // B-93e7: the binary's bytes ON DISK before its name — the version file written after it vouches for them. A sync that FAILS
      // keeps it out (built again at the next check); a sync not offered is said once and it goes in as before
      { let bfd = null, bErr = null, cErr = null;
        try { bfd = fs.openSync(out, DFILE.SYNC_OPEN); fs.fsyncSync(bfd); } catch (e) { bErr = e; }
        if (bfd != null) { try { fs.closeSync(bfd); } catch (e) { cErr = e; } }
        const bad = cErr || (bErr && DFILE.syncRefusal(bErr) === 'failed' ? bErr : null);
        if (bad) return named('no_helper', `the screen helper was built but could not be synced to disk (${bad.code || 'error'}) — it is not put in place; the next check builds it again`);
        if (bErr) DFILE.sayOnce('mac-helper-sync-not-offered', `[stream] this folder offers no sync of the screen helper (${bErr.code}) — it is put in place as before`, log); }
      fs.renameSync(out, P.bin);
      return { ok: true, ms: now() - t0 };
    } catch (e) { return named('no_helper', `the screen helper did not build here (${(e && (e.code || e.message)) || e})`); }
    finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ } }
  }
  function view(extra = {}) {
    const st = readState();
    const identity = st.identity && typeof st.identity === 'object' ? st.identity : null;
    return { state: 'ready', bin: P.bin, dir: P.dir, version, have: installed(), how: st.how || null, buildMs: st.buildMs == null ? null : st.buildMs, regrant: !!st.regrant, granted: !!st.granted, identity, wantSigned: MI.wantSigned(identity, teamIds), refused: own(st.refused), pending: pendingOf(st), ...extra };
  }
  /** → { state: 'ready', bin, … } | { state: 'missing', code: 'no_helper' | 'helper_unsigned', error, dir, version, have, canBuild } */
  function ensure() {
    const have = installed();
    const pushed = P.incoming(version);
    const hasPushed = isFile(pushed);
    if (have === version && isFile(P.bin) && !hasPushed) { const st0 = readState(); if (st0.pending) writeState({ ...st0, pending: null }); return Promise.resolve(view()); } // round 4: a pending judgment whose file is gone is dropped (nothing else runs)
    if (building) return building;
    building = (async () => {
      const st = readState();
      const wasGranted = !!(have && st.version === have && (st.granted || st.regrant));
      const from = have && st.version === have && st.identity && typeof st.identity === 'object' ? st.identity : null;
      // ROUND 3 (acceptance r1 M1): a refusal is a fact about the BYTES this agent judged — { version, sha256, code, why, at, agent }:
      // the same bytes pushed again stand refused (nothing re-run); other bytes, another helper version or an upgraded agent are
      // judged afresh. A codesign run that answered nothing is NO verdict: the file stays (pending) up to UNJUDGED_MAX times.
      let how = null, ms = null, why = null, identity = null, refused = own(st.refused), pending = hasPushed ? own(st.pending) : null; // round 4: no file ⇒ no pending (the next push is judged afresh; the hub re-sends on no_helper)
      try { fs.mkdirSync(P.dir, { recursive: true }); } catch { /* the build says it */ }
      if (hasPushed) { // lane apple-signing: JUDGED before it is put in place — never exec'd first
        const sha = sha256Of(pushed);
        if (refused && refused.sha256 === sha) { // the hub re-sent the very bytes this agent refused: the verdict stands, nothing runs
          try { fs.unlinkSync(pushed); } catch { /* gone already */ }
          log(`[stream] mac screen helper ${version}: the pushed helper is the one refused before (sha256 ${String(sha).slice(0, 12)}…) — ${refused.code}: ${refused.why}`);
        } else {
          refused = null;
          const v = await identityOf(pushed);
          if (v.kind === 'unjudged') {
            const tries = (pending && pending.sha256 === sha ? pending.tries : 0) + 1;
            pending = null;
            if (tries >= UNJUDGED_MAX) { try { fs.unlinkSync(pushed); } catch { /* gone already */ } const until = now() + UNANSWERED_RETRY_MS; refused = { version, sha256: sha, code: 'helper_unsigned', why: `codesign did not answer ${tries} times (${v.why}); it will be tried again at ${new Date(until).toISOString()}, or at the agent's next start`, at: now(), agent: agentVersion, until, boot }; log(`[stream] mac screen helper ${version}: a pushed helper was refused after ${tries} unanswered codesign runs (${v.why}) — judged again after ${new Date(until).toISOString()}, or at the next start`); }
            else { pending = { version, sha256: sha, tries, why: v.why, at: now(), agent: agentVersion }; log(`[stream] mac screen helper ${version}: the pushed helper could not be judged yet (${v.why}; try ${tries} of ${UNJUDGED_MAX}) — kept, judged again at the next check`); }
          } else {
            pending = null;
            const sv = MI.swapVerdict({ installed: have ? { version: have, identity: from } : null, incoming: { version, identity: v }, teamIds });
            if (sv.take) {
              try {
                fs.chmodSync(pushed, 0o755);
                // B-93e7: the pushed binary's bytes ON DISK before its name (as the built one's)
                let bfd = null, bErr = null, cErr = null;
                try { bfd = fs.openSync(pushed, DFILE.SYNC_OPEN); fs.fsyncSync(bfd); } catch (e) { bErr = e; }
                if (bfd != null) { try { fs.closeSync(bfd); } catch (e) { cErr = e; } }
                const bad = cErr || (bErr && DFILE.syncRefusal(bErr) === 'failed' ? bErr : null);
                if (bad) throw bad;
                if (bErr) DFILE.sayOnce('mac-helper-sync-not-offered', `[stream] this folder offers no sync of the screen helper (${bErr.code}) — it is put in place as before`, log);
                fs.renameSync(pushed, P.bin); how = 'prebuilt'; identity = v;
              } catch (e) { why = `the pushed helper could not be put in place (${e && e.code})`; } // a Developer ID identity carries the requirement READ from the file (identityOf) — what tccd keys the grant on rides the state
            } else {
              try { fs.unlinkSync(pushed); } catch { /* gone already */ }
              if (sv.code) { refused = { version, sha256: sha, code: sv.code, why: sv.why, at: now(), agent: agentVersion }; log(`[stream] mac screen helper ${version}: a pushed helper was refused (${sv.code} — ${sv.why})`); }
            }
          }
        }
      }
      const pushFacts = { refused: refused || null, pending: pending || null }; // what the state says about pushes — a no-op push clears an old refusal too (round 3)
      const keep = () => { if (hasPushed || (st.refused || null) !== pushFacts.refused || (st.pending || null) !== pushFacts.pending) writeState({ ...st, ...pushFacts }); }; // written only when something changed (a stale one dropped counts)
      if (!how && have === version && isFile(P.bin)) { keep(); return view(); } // the installed one stays (nothing to swap, the swap was refused, or the judge has not answered)
      const swiftc = how ? null : await compiler();
      if (!how && swiftc) { const b = await build(swiftc); if (b.ok) { how = 'built'; ms = b.ms; identity = { kind: 'adhoc', teamId: null, identifier: null, cdhash: null, authority: [], why: 'built here (codesign -s -)' }; } else why = b.error; }
      if (!how) {
        const miss = { dir: P.dir, version, have, canBuild: !!swiftc, archs: SP.MAC_HELPER.archs };
        if (refused) { keep(); return { state: 'missing', code: 'helper_unsigned', error: `${SP.MAC_WHY.helper_unsigned} (${refused.why})`, ...miss, refused }; }
        if (pending) { keep(); return { state: 'missing', code: 'no_helper', error: `the pushed screen helper could not be judged yet (${pending.why}; try ${pending.tries} of ${UNJUDGED_MAX}) — it is judged again at the next check`, ...miss, pending }; }
        keep();
        return { state: 'missing', code: 'no_helper', error: why || `the Mac has no screen helper ${version} and no compiler to build it — ${RECIPE}`, ...miss };
      }
      try { DFILE.writeDurable({ fs, file: P.version, tmp: `${P.version}.${process.pid}.tmp`, data: version, log, what: 'the mac screen helper\'s version' }); }   /* B-93e7 */ catch (e) { return { state: 'missing', code: 'no_helper', error: `the helper's version could not be written (${e && e.code})`, dir: P.dir, version, have, canBuild: !!swiftc }; }
      const regrant = MI.regrantVerdict({ wasGranted, from, to: identity });
      writeState({ version, how, buildMs: ms, at: now(), granted: false, regrant, rowAsked: null, identity, ...(refused ? { refused } : {}) });
      const replaced = have ? ` (replaces ${have}${have === version ? ', the ad-hoc build of the same version' : ''}${regrant ? (identity && identity.kind === 'developer-id' ? ' — its Screen Recording grant does not carry over ONE LAST time: helper_signed_regrant (a Developer ID helper keeps it from now on)' : ' — its Screen Recording grant does not carry over: helper_changed_regrant') : wasGranted ? ' — the same Developer ID identity: the grant carries over' : ''})` : '';
      log(`[stream] mac screen helper ${version} ${how}${ms != null ? ` in ${ms} ms` : ''}${identity ? ` [${identity.kind}${identity.teamId ? ` by team ${identity.teamId}` : ''}]` : ''}${replaced}`);
      return view();
    })().finally(() => { building = null; });
    return building;
  }
  /** What the facts saw (their tcc — or its Screen Recording word alone): the grant under THIS version (a grant seen clears
   *  regrant); the tcc is KEPT and told to every listener (lane stream-mac-ax-respawn: { t: 'facts', to: <accessibility> }). */
  // the state is about the INSTALLED helper: a state file that names no version (a helper put there by hand) is that one's
  const current = () => { const st = readState(); return st.version === version || (!st.version && installed() === version) ? { ...st, version } : null; };
  let tcc = null;
  const tccSubs = new Set();
  const tell = (e) => { for (const fn of [...tccSubs]) { try { fn(e); } catch (err) { log(`[stream] a tcc listener threw (${err && err.message})`); } } };
  function sawTcc(seen) {
    const screen = seen && typeof seen === 'object' ? seen.screen : seen;
    const st = current();
    if (st && screen === 'granted' && (!st.granted || st.regrant)) writeState({ ...st, granted: true, regrant: false });
    if (seen && typeof seen === 'object') { tcc = { screen: seen.screen, accessibility: seen.accessibility }; tell({ t: 'facts', to: tcc.accessibility }); }
  }
  /** The Accessibility door was opened (「打开系统设置」 → that pane): the owner is about to change the grant. */
  function sawDoor(pane) { if (pane === 'accessibility') tell({ t: 'door' }); }
  /** ONE hook: fn hears every facts read ({ t: 'facts', to }) and the door ({ t: 'door' }) — the kept tcc at once. → unsubscribe */
  function onTcc(fn) { tccSubs.add(fn); if (tcc) fn({ t: 'facts', to: tcc.accessibility }); return () => { tccSubs.delete(fn); }; }
  /** Ask the helper once per version to add its (off) row in Settings — the owner then only toggles it. */
  function rowAsked() { const st = current(); if (!st || st.rowAsked === version) return true; writeState({ ...st, rowAsked: version }); return false; }
  const spawnPlan = (cmd, args = []) => SP.macHelperSpawn(P.bin, cmd, args);
  return { paths: P, version, ensure, sawTcc, sawDoor, onTcc, rowAsked, spawnPlan, installed, run };
}

function createMacScreen({ spawn, execFile, env = process.env, fs = require('fs'), log = () => { }, now = Date.now, home = null, helper = null, codesign = MI.MAC_CODESIGN, agentVersion = AGENT_VERSION, lockRule = SP.LOCK_RULE } = {}) {
  const H = helper || createMacHelper({ execFile, fs, home: home || (env && env.HOME) || require('os').homedir(), log, now, env, codesign, agentVersion });
  let memo = null, inflight = null;
  async function readFacts() {
    const h = await H.ensure();
    const base = { ok: true, platform: 'darwin', at: now(), helper: h };
    if (h.state !== 'ready') return { ...base, tcc: { screen: 'unknown', accessibility: 'unknown' }, displays: [], windows: [], primary: { code: h.code, error: h.error } };
    const sp = H.spawnPlan('facts');
    const r = await H.run(sp.file, sp.args, RUN_MS);
    const d = SP.parseMacFacts(r.stdout);
    if (!d.ok) return { ...base, tcc: { screen: 'unknown', accessibility: 'unknown' }, displays: [], windows: [], displaysError: (r.stderr.trim().split('\n').pop() || (r.err && r.err.message) || d.error).slice(0, 200), primary: { code: 'facts_failed', error: d.error } };
    H.sawTcc(d.tcc);
    const facts = { ...base, helper: { ...h, ...(d.tcc.screen === 'granted' ? { regrant: false, granted: true } : {}), reports: d.version, disclaimed: d.disclaimed }, tcc: d.tcc, locked: d.locked, front: d.front, os: d.os, arch: d.arch, displays: d.displays, windows: d.windows };
    const p = SP.planScreen(facts);
    facts.primary = p.ok ? { mode: p.mode, encoder: p.encoder.label, display: p.display.id, w: p.w, h: p.h, fps: p.fps, rung: p.rung } : { code: p.code, error: p.error };
    return facts;
  }
  function facts({ force = false } = {}) {
    if (!force && memo && now() - memo.at < FACTS_MS) return Promise.resolve(memo);
    if (!inflight) inflight = readFacts().then((f) => { memo = f.ok && f.helper && f.helper.state === 'ready' ? f : null; inflight = null; return f; }, (e) => { inflight = null; return named('facts_failed', String((e && e.message) || e)); });
    return inflight;
  }
  /** A session's source: the plan from fresh-enough facts, or its refusal by name (no_helper carries what the hub needs to push one). */
  async function source(msg = {}, { maxKbps = 8000 } = {}) {
    const want = msg.sourceKind === 'window' ? { window: msg.sourceId == null ? '' : String(msg.sourceId) } : { display: msg.sourceId || null };
    let f = await facts();
    let plan = f.ok ? SP.planScreen(f, { ...want, kbps: maxKbps }) : f;
    if (!plan.ok && f.ok) { f = await facts({ force: true }); plan = f.ok ? SP.planScreen(f, { ...want, kbps: maxKbps }) : f; } // a refusal re-reads once (a window opened a second ago, a grant just given)
    if (!plan.ok) {
      if ((plan.code === 'no_helper' || plan.code === 'helper_unsigned') && f.helper) return { ...plan, helper: { dir: f.helper.dir, version: f.helper.version, archs: SP.MAC_HELPER.archs, ...pushWord(f.helper) } }; // round 3: a refusal / a pending judgment names its bytes — the hub sends a DIFFERENT prebuilt or says why not
      if ((plan.code === 'screen_permission' || plan.code === 'helper_changed_regrant' || plan.code === 'helper_signed_regrant') && !H.rowAsked()) registerRow(f);
      return plan;
    }
    return macSource(plan, maxKbps, f);
  }
  /** THE PICKER's list (the agent's `stream-windows` op — int304: the one picker of both platforms): the helper's fresh facts'
   *  windows in THE shape (SP.macWindowRows), or the refusal that keeps them (no helper, Screen Recording off — titles need it). */
  async function windows() {
    const f = await facts({ force: true });
    if (!f.ok) return f;
    const h = f.helper || {};
    if (h.state !== 'ready') return named(h.code || 'no_helper', h.error || SP.MAC_WHY.no_helper);
    if (!f.tcc || f.tcc.screen !== 'granted') { const rc = h.regrant ? SP.macRegrantCode(h) : 'screen_permission'; return named(rc, SP.MAC_WHY[rc], { settings: SP.MAC_SETTINGS.screen }); }
    return { ok: true, platform: 'darwin', helper: { bin: h.bin, version: h.version }, windows: SP.macWindowRows(f) };
  }
  /** THE WINDOW LOOK of src/machine-window.js (window-track: `look()`, fresh) and the screen table (display-facts: `look({ force:
   *  false, windows: false })` — displays need no grant): the helper's facts, or the refusal BY NAME that keeps them — no helper,
   *  or Screen Recording off for vibespace-screen (other apps' windows and titles need it). Never a read under node instead. */
  async function look({ force = true, windows = true } = {}) {
    const f = await facts({ force });
    if (!f.ok) return f;
    const h = f.helper || {};
    if (h.state !== 'ready') return named(h.code || 'no_helper', h.error || SP.MAC_WHY.no_helper);
    if (windows && (!f.tcc || f.tcc.screen !== 'granted')) { const rc = h.regrant ? SP.macRegrantCode(h) : 'screen_permission'; return named(rc, SP.MAC_WHY[rc], { settings: SP.MAC_SETTINGS.screen }); }
    return f;
  }
  /** Each process's start (epoch ms; a pid that does not run is absent) — `ps -o pid= -o lstart=` in the C locale: a PROCESS read
   *  (macOS `open -a` hands the launch to launchd, so the look finds the launched app by its start). */
  async function starts(pids) {
    const list = [...new Set((pids || []).map(Number).filter((p) => Number.isInteger(p) && p > 0))].slice(0, 200);
    if (!list.length) return new Map();
    // ps prints the start in ITS env's zone and psStarts reads it in THIS process's zone (主开发 2026-11-17): the zone the parser
    // reads in goes to ps — this process's TZ, or none when it has none (an undefined entry leaves a child's env, so ps falls back
    // to the machine's own zone, as the parse does). Else a start is off by the two zones' offset against the launch time.
    const r = await H.run('/bin/ps', ['-o', 'pid=', '-o', 'lstart=', '-p', list.join(',')], 5000, { LC_ALL: 'C', LANG: 'C', TZ: process.env.TZ });
    return MW.psStarts(r.stdout); // ps exits 1 when one pid is gone and still prints the others
  }
  /** 「打开系统设置」 ON the Mac (lane stream-mac-stall — the agent's `settings-open` op): `/usr/bin/open <the pane's deep link>`,
   *  LaunchServices shows System Settings at that pane in the owner's session (measured on the owner's Mac: exit 0 in 77 ms, no
   *  TCC request — `open` needs no grant). The pane BY NAME from SP.MAC_SETTINGS — no text from the hub reaches argv. → { ok, pane }
   *  Lane stream-mac-ax-respawn: the Accessibility pane's door is told to the helper's listeners, and once `open` answers the
   *  facts are re-read (forced) — THE injector replaces an input child born before the door when that read returns.
   *  B-cef0 U1 (the owner: «你得同时打开finder窗口让我方便拖动进去，不然我根本找不到bin在哪»): `reveal: 'helper'` (its ONE value — the
   *  hub refuses any other before it asks; capability `settings-reveal`) ALSO shows a Finder window with the helper selected —
   *  `/usr/bin/open -R <H.paths.bin>`: THIS agent's own fixed path as a list of arguments, nothing from the hub or the page in it,
   *  no shell. Each half answered BY NAME: { ok, pane, opened: ['settings', 'finder'] } · the pane opened and the Finder half failed
   *  ({ ok: true, opened: ['settings'], failed: { finder: { code: 'no_helper_file' | 'reveal_failed', error } } }) · a pane that did
   *  not open is the refusal it always was, the Finder half then not tried (`failed.finder.code: 'not_tried'`). */
  function openSettings(pane, { reveal = null } = {}) {
    const helperHalf = reveal === 'helper';
    if (helperHalf) return openPane(pane).then((r) => (r && r.ok ? revealHelper().then((f) => (f.ok ? { ...r, opened: ['settings', 'finder'] } : { ...r, opened: ['settings'], failed: { finder: f } })) : { ...r, failed: { finder: { code: 'not_tried', error: 'the Settings pane did not open, so the Finder window was not asked' } } }));
    return openPane(pane);
  }
  /** B-cef0 U1: the helper file in a Finder window, selected — `open -R` on the agent's own path (no grant needed: LaunchServices). */
  function revealHelper() {
    let isFile = false; try { isFile = fs.statSync(H.paths.bin).isFile(); } catch { /* absent */ }
    if (!isFile) return Promise.resolve({ code: 'no_helper_file', error: 'the screen helper is not on this Mac yet, so there is nothing to show in Finder' });
    return new Promise((resolve) => {
      try { execFile('/usr/bin/open', ['-R', H.paths.bin], { env, timeout: 10000 }, (err) => resolve(err ? { code: 'reveal_failed', error: `open -R did not show it (${err.code || err.message})` } : { ok: true })); } catch (e) { resolve({ code: 'reveal_failed', error: `open -R did not show it (${(e && e.code) || e})` }); }
    });
  }
  function openPane(pane) {
    // lane machine-needs-at-pairing pick 2: a DOOR that is a program (the Command Line Tools' own installer, SP.MAC_DOORS) — by name
    if (Object.prototype.hasOwnProperty.call(SP.MAC_DOORS, pane)) {
      const [file, ...args] = SP.MAC_DOORS[pane];
      return H.run(file, args, 10000).then((r) => (!r.err || /already installed/i.test(r.stderr || r.stdout) ? { ok: true, pane, already: !!r.err } : named('open_failed', `${file} did not show its installer (${String(r.stderr || r.err.message || r.err.code).trim().slice(0, 120)})`))); // the helper's ONE run
    }
    const url = Object.prototype.hasOwnProperty.call(SP.MAC_SETTINGS, pane) ? SP.MAC_SETTINGS[pane] : null;
    if (!url) return Promise.resolve(named('bad_pane', `no Settings pane named ${JSON.stringify(String(pane).slice(0, 20))}`));
    H.sawDoor(pane);
    return new Promise((resolve) => {
      try { execFile('/usr/bin/open', [url], { env, timeout: 10000 }, (err) => resolve(err ? named('open_failed', `open did not show it (${err.code || err.message})`) : { ok: true, pane })); } catch (e) { resolve(named('open_failed', `open did not show it (${(e && e.code) || e})`)); }
    }).then((r) => { if (pane === 'accessibility') facts({ force: true }); return r; });
  }
  /** 「还原它」 is Windows' (a Mac's stream of a minimized window ENDS window_minimized — SCK sends no picture): refused by name. */
  async function restore() { return named('restore_unsupported', 'a minimized Mac window is restored on the Mac itself (its stream ends while it is minimized)'); }
  /** ONE capture that only adds the helper's (off) Screen Recording row — the owner then toggles it; it ends at once. */
  function registerRow(f) {
    const d = (f.displays || []).find((x) => x.main) || (f.displays || [])[0];
    const sp = H.spawnPlan('capture', ['--display', d ? d.id : '1', '--register-row']);
    try { const c = spawn(sp.file, sp.args, { env, stdio: ['ignore', 'ignore', 'ignore'] }); c.on('error', () => { }); } catch { /* the next refusal asks again */ }
  }

  function macSource(plan, maxKbps, f = {}) {
    const st = { aus: 0, keyWaitMs: null, keysAnswered: 0, rateChanges: 0, helper: null, captureRestarts: 0, locks: 0, resumes: 0 };
    const rate = SP.rateFollower({ kbps: plan.kbps, cap: maxKbps, floor: plan.floor || 0, rule: SP.MAC_RATE_RULE }); // THE RATE (src/stream-plan.js)
    let child = null, onAu = null, onEnd = null, stopped = false, keyAskedAt = null, t0 = 0, lastTs = -1, started = null, target = null, ended = null;
    let aud = null, withAudio = false; // lane speaker-passthrough-v1: THE SOUND's capture (source.audio) · the helper runs with --audio
    let lock = null, onPause = null, startedBy = null; // THE LOCK: { since, checks, timer } while the screen is locked · the host's hook · the child whose `started` came
    const restartsAt = []; // GONE MEANS GONE: when the capture was started again in place
    const tail = [];
    const say = (line) => { if (child && child.stdin && !child.stdin.destroyed) { try { child.stdin.write(line + '\n'); } catch { /* its exit says it */ } } };
    function finish(code, why) {
      if (stopped) return;
      stopped = true;
      if (lock) { clearTimeout(lock.timer); lock = null; }
      if (child && child.exitCode == null && child.pid > 0) { try { child.kill(); } catch { /* gone */ } }   // B-147f: a real pid only (a start that failed has none)
      log(`[stream] mac screen source ended: ${code}${why ? ` (${why})` : ''}`);
      try { onEnd && onEnd(code); } catch { /* the host's */ }
    }
    function onLine(l) {
      let o = null;
      try { o = JSON.parse(l); } catch { tail.push(l.slice(0, 200)); if (tail.length > TAIL) tail.shift(); return; }
      if (!o || typeof o !== 'object') return;
      if (o.t === 'started') { started = o; startedBy = child; target = SP.macInputTarget(o); if (aud && aud.waiter && o.audio === true) aud.waiter({ on: true }); }
      else if (o.t === 'audio') { if (aud && aud.waiter) aud.waiter(o); else if (aud && aud.state === 'live' && o.on === false && o.error) audioEnded('capture_failed', String(o.error).slice(0, 200)); }
      else if (o.t === 'frame' && started) { started = { ...started, frame: o.frame }; target = SP.macInputTarget(started); }
      else if (o.t === 'stats') st.helper = o;
      else if (o.t === 'end') ended = { code: String(o.code || 'capture_failed').slice(0, 40), error: String(o.error || '').slice(0, 200) };
    }
    function startHelper() {
      const sp = H.spawnPlan(plan.args[0], [...plan.args.slice(1), ...(withAudio ? ['--audio'] : [])]); // lane speaker-passthrough-v1: --audio = the sound from the start (the way back)
      const c = child = spawn(sp.file, sp.args, { env, stdio: ['pipe', 'pipe', 'pipe'] });
      c.on('error', (e) => { if (c === child) finish('capture_failed', `the screen helper: ${e && (e.code || e.message)}`); });
      // its end line may trail the exit: judged once its stderr closed (200 ms at most)
      c.on('exit', (code, sig) => { if (stopped || c !== child) return; let once = false; const go = () => { if (!once) { once = true; died(c, code, sig); } }; if (c.stderr.readableEnded) go(); else { c.stderr.once('close', go); setTimeout(go, 200).unref?.(); } });
      if (c.stdin) c.stdin.on('error', () => { /* its exit says it */ });
      // THE LOCK's belt: a helper silent past startMs is ended with a named reason (start_timeout) — one without the bounds waits in ScreenCaptureKit for good
      const bound = setTimeout(() => { if (stopped || c !== child || startedBy === c || c.exitCode != null || ended) return; ended = { code: 'start_timeout', error: `the screen helper said nothing for ${lockRule.startMs / 1000} s (ScreenCaptureKit did not answer)` }; if (c.signalCode == null && c.pid > 0) { try { c.kill(); } catch { /* its exit says it */ } } }, lockRule.startMs);   // B-27e8: a real pid only (a start that failed has none), of a child not ended (one ended by a signal has no exit code: its signal's says it)
      bound.unref?.();
      c.on('exit', () => clearTimeout(bound));
      let buf = '';
      if (!c.stderr || !c.stdout) return;   // B-147f: a start that failed at once has no pipes — its listener says the end
      c.stderr.setEncoding('utf8');
      c.stderr.on('data', (d) => { if (c !== child) return; buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) onLine(l); } if (buf.length > 65536) buf = ''; });
      const r = SP.flvReader();
      c.stdout.on('data', (d) => {
        if (stopped || c !== child) return;
        for (const ev of r.push(d)) {
          if (ev.type === 'bad') { finish('encoder_failed', ev.error); return; }
          if (ev.type === 'audio') { onAudio(ev); continue; } // lane speaker-passthrough-v1: the sound's packet
          const ts = Math.max(lastTs + 1, Math.round((Math.max(now(), t0) - t0) * 90));
          lastTs = ts;
          st.aus++;
          rate.sent(ev.nalus.reduce((n, x) => n + x.length, 0), now());
          if (ev.key && keyAskedAt != null) { st.keyWaitMs = now() - keyAskedAt; st.keysAnswered++; keyAskedAt = null; }
          try { onAu({ nalus: ev.nalus.filter((n) => (n[0] & 0x1f) !== 9).map((n) => Buffer.from(n.buffer, n.byteOffset, n.length)), key: ev.key, ts90k: ts >>> 0 }); } catch { /* the host's */ }
        }
      });
    }
    /** The helper ended by itself: by its own name — but its display_gone / window_gone only when THE FACTS agree (GONE MEANS
     *  GONE, above); a word the facts refute starts the capture again in this same session (the picture freezes a moment). */
    function died(c, code, sig) {
      if (stopped || c !== child) return;
      const said = ended, gone = plan.kind === 'window' ? 'window_gone' : 'display_gone';
      if (said && said.code === 'locked') { lockedNow(said.error); return; } // THE LOCK: the helper saw it (at its start, or when a bound fired)
      if (!said || said.code !== gone) { unlessLocked(c, said ? said.code : 'capture_exited', () => finish(said ? said.code : 'capture_exited', said ? said.error : `the screen helper exit ${code == null ? sig : code}${tail.length ? ': ' + tail[tail.length - 1] : ''}`)); return; }
      const want = plan.kind === 'window' ? { window: plan.window.id } : { display: plan.display.id };
      const what = plan.kind === 'window' ? `window ${plan.window.id}` : `display ${plan.display.id}`;
      let first = null; // THE LOCK: the judge's first read says whether the screen is locked
      SP.judgeGone(() => facts({ force: true }).then((x) => { if (!first) first = x; return x; }), want, (ms) => new Promise((r) => { setTimeout(r, ms); })).then((v) => {
        if (stopped || c !== child) return;
        if (first && first.ok && first.locked === true) { lockedNow(`the helper said ${said.code} on a locked screen (${said.error})`); return; } // ScreenCaptureKit interrupts a capture on a locked screen; started again there it waits for good
        if (v === 'gone') { finish(said.code, said.error); return; }
        const seen = v === 'present' ? 'still list' : 'could not be read for';
        if (!SP.captureRestart(restartsAt, now())) { finish('capture_interrupted', `the helper said ${said.code} again while the facts ${seen} ${what} (${said.error})`); return; }
        restartsAt.push(now()); st.captureRestarts++;
        log(`[stream] mac screen source: the helper said ${said.code} (${said.error}) but the facts ${seen} ${what} — capturing it again in place (${st.captureRestarts})`);
        again();
      });
    }
    /** The capture again IN PLACE (a new helper, this session): its first picture a key frame, the rate the session had reached
     *  (not the plan's), the sound back with it (lane speaker-passthrough-v1) — after a gone word the facts refuted, or the unlock. */
    function again() {
      ended = null;
      if (keyAskedAt == null) keyAskedAt = now();
      try { startHelper(); } catch (e) { finish('capture_failed', String((e && e.message) || e)); return; }
      if (rate.kbps !== plan.kbps) say(`bps ${rate.kbps * 1000}`);
      if (aud && aud.state === 'live') { aud.fresh = true; if (!withAudio) say('audio on'); }
      if (aud && aud.deferred) { aud.deferred = false; say('audio on'); } // asked while the screen was locked
    }
    // ── THE LOCK (lane mac-locked-capture) ──
    const paused = () => (lock ? { why: 'locked', since: lock.since, checks: lock.checks } : null);
    const tell = () => { try { onPause && onPause(paused()); } catch { /* the host's */ } };
    /** An ending on a LOCKED screen is the lock — one forced facts read says it (a helper without the bounds fails or waits there);
     *  else `fn`, the ending by its own name. */
    function unlessLocked(c, code, fn) {
      facts({ force: true }).then((x) => { if (stopped || c !== child) return; if (x && x.ok && x.locked === true) lockedNow(`the capture ended ${code} on a locked screen`); else fn(); });
    }
    /** No helper runs while the screen is locked: the facts every everyMs (watch), the session goes on (the host is told). */
    function lockedNow(why) {
      if (stopped) return;
      if (!lock) {
        lock = { since: now(), checks: 0, timer: null }; st.locks++;
        log(`[stream] mac screen source: the Mac's screen is locked (${why}) — no capture until it is unlocked (its facts every ${lockRule.everyMs / 1000} s, ${Math.round(lockRule.maxMs / 60000)} min at most)`);
        tell();
      }
      clearTimeout(lock.timer);
      lock.timer = setTimeout(watch, lockRule.everyMs); lock.timer.unref?.();
    }
    async function watch() {
      const l = lock;
      if (stopped || !l) return;
      l.checks++;
      const x = await facts({ force: true });
      if (stopped || lock !== l) return;
      const v = SP.lockStep({ since: l.since, now: now(), locked: x && x.ok && typeof x.locked === 'boolean' ? x.locked : null }, lockRule);
      if (v === 'end') { finish('screen_locked', `the Mac's screen stayed locked ${Math.round((now() - l.since) / 60000)} min — unlock it, then stream again`); return; }
      if (v === 'watch') { l.timer = setTimeout(watch, lockRule.everyMs); l.timer.unref?.(); return; }
      lock = null; st.resumes++;
      log(`[stream] mac screen source: the Mac's screen is unlocked after ${Math.round((now() - l.since) / 1000)} s — capturing it again in place`);
      keyAskedAt = now(); // the new helper's first picture is a key frame (the lock's wait is no key wait)
      tell();
      again();
    }
    // ── THE SOUND (lane speaker-passthrough-v1) ──
    function onAudio(ev) {
      if (!aud || (aud.state !== 'live' && aud.state !== 'starting')) return; // off: the helper's last packets in flight are dropped
      const payload = Buffer.from(ev.payload.buffer, ev.payload.byteOffset, ev.payload.length);
      aud.packets++; aud.bytes += payload.length;
      const fresh = aud.fresh; aud.fresh = false;
      try { aud.onPacket({ payload, samples: SND.opusSamples(payload) || SND.SOUND.samples, fresh, at: now() }); } catch { /* the host's */ }
    }
    function audioEnded(code, error) {
      const a = aud; if (!a) return;
      a.state = 'failed'; a.code = code; a.error = error; a.ended = { why: code, at: now() };
      log(`[stream] mac sound ended: ${code}${error ? ` (${error})` : ''}`);
      try { a.onEnd(code, error); } catch { /* the host's */ }
    }
    /** The same capture again IN PLACE with --audio (a live switch the helper refused): a new helper, the same session. */
    function relaunchWithAudio() {
      const old = child;
      withAudio = true;
      if (keyAskedAt == null) keyAskedAt = now(); // its first picture is a key frame
      try { startHelper(); } catch (e) { return false; }
      if (rate.kbps !== plan.kbps) say(`bps ${rate.kbps * 1000}`);
      if (old) { try { old.stdin.write('quit\n'); } catch { /* gone */ } setTimeout(() => { if (old.exitCode == null && old.signalCode == null && old.pid > 0) { try { old.kill(); } catch { /* gone */ } } }, 1000).unref?.(); }   // B-27e8: a real pid only, of a child not ended (one ended by a signal has no exit code: its signal's says it)
      return true;
    }
    function audioCapture(onPacket, { onEnd: onAudioEnd = () => { } } = {}) {
      const a = { state: 'off', road: 'sck', packets: 0, bytes: 0, runs: 0, relaunched: false, startedAt: null, ended: null, code: null, error: null, onPacket, onEnd: onAudioEnd, fresh: true, waiter: null, mark: { at: now(), bytes: 0 } };
      return {
        start() {
          if (stopped) return Promise.resolve(named('not_found', 'the picture ended'));
          if (lock) return Promise.resolve(named('screen_locked', 'the Mac\'s screen is locked — its sound comes with the picture once it is unlocked')); // THE LOCK
          aud = a; a.state = 'starting'; a.runs++; a.startedAt = now(); a.fresh = true; a.code = null; a.error = null; a.ended = null;
          return new Promise((resolve) => {
            const done = (v) => { clearTimeout(timer); a.waiter = null; if (v.ok) { a.state = 'live'; log(`[stream] mac sound on (SCK capturesAudio${a.relaunched ? ', the capture started again with --audio' : ''})`); } else { a.state = 'failed'; a.code = v.code; a.error = v.error; } resolve(v); };
            const timer = setTimeout(() => done(named('capture_failed', `the Mac's sound did not start within ${SND.SOUND_LIMITS.startMs / 1000} s`)), SND.SOUND_LIMITS.startMs);
            timer.unref?.();
            a.waiter = (o) => {
              if (o.on === true) { done({ ok: true }); return; }
              const why = String(o.error || 'refused').slice(0, 200);
              if (!a.relaunched && relaunchWithAudio()) { a.relaunched = true; log(`[stream] mac sound: the live switch was refused (${why}) — the capture again with --audio`); return; } // the started line answers
              done(named(/permission|-3801|not authorized/i.test(why) ? 'screen_permission' : 'capture_failed', `the Mac's sound could not start (${why})`));
            };
            if (child) say('audio on'); // a helper started with --audio answers it at once (its stream has the sound already)
            else a.deferred = true; // asked before the picture started (a remembered 「声音」 at the answer): told when the helper starts
          });
        },
        stop(why = 'off') { if (aud === a) aud = null; if (a.state !== 'failed') a.state = 'off'; a.ended = a.ended || { why: String(why).slice(0, 40), at: now() }; a.waiter = null; say('audio off'); },
        stats() {
          const t = now(), dt = Math.max(1, t - a.mark.at) / 1000, kbps = Math.round(((a.bytes - a.mark.bytes) * 8) / dt / 1000);
          a.mark = { at: t, bytes: a.bytes };
          const h = st.helper && st.helper.audio && typeof st.helper.audio === 'object' ? st.helper.audio : null;
          return { state: a.state, road: a.road, packets: a.packets, bytes: a.bytes, kbps, runs: a.runs, relaunched: a.relaunched, startedAt: a.startedAt, ended: a.ended && { ...a.ended }, code: a.code, error: a.error, helper: h ? { packets: Number(h.packets) || 0, buffers: Number(h.buffers) || 0, peakDb: Number.isFinite(Number(h.peakDb)) ? Number(h.peakDb) : null } : null };
        },
      };
    }
    return {
      ok: true, kind: 'screen', origin: plan.origin, fps: plan.fps, mode: plan.mode, encoder: plan.encoder.label, window: plan.window,
      audio: audioCapture, // lane speaker-passthrough-v1: THE SOUND on this session's own SCStream
      // lane stream-mac-stall: THE SWITCHER's rows — the display streamed + the Mac's displays (the helper's facts this plan read; a
      // pick restarts the stream with `source: {kind: 'display', id}`): the strip showed none, so one display was all there was
      // (lane desktop-display-modes: + primary, HDR and the real pixels pw × ph — the Windows rows' shape; x/y/w/h stay points)
      ...(f.tcc ? { tcc: { accessibility: f.tcc.accessibility } } : {}), // lane desktop-display-modes commit 2: the page's Accessibility banner goes when a start's facts say granted
      ...(plan.kind === 'display' && plan.display ? { display: plan.display.id, displays: (f.displays || []).map((d) => ({ id: d.id, main: !!d.main, primary: !!d.main, x: d.x, y: d.y, w: d.w, h: d.h, pw: d.pw, ph: d.ph, hdr: !!d.hdr, name: d.name || null })) } : {}),
      start(onAccessUnit, onEnded, onPaused) {
        if (onAu || stopped) return;
        onAu = onAccessUnit; onEnd = onEnded || null; onPause = onPaused || null; t0 = now(); rate.begin(t0);
        if (keyAskedAt == null) keyAskedAt = t0; // the helper's first picture is a key frame
        if (f.locked === true) lockedNow('the facts of the offer say so'); // THE LOCK: never a helper spawned onto a locked screen
        else {
          try { startHelper(); } catch (e) { finish('capture_failed', String((e && e.message) || e)); }
          if (aud && aud.deferred) { aud.deferred = false; say('audio on'); } // lane speaker-passthrough-v1: the sound asked before the picture started
        }
        log(`[stream] mac screen source: ${plan.kind} ${plan.kind === 'window' ? plan.window.id : plan.display.id} ${plan.w}×${plan.h} @ ${plan.fps} fps (${plan.rung}), VideoToolbox ${rate.kbps} kbps (floor ${rate.floor})`);
      },
      paused, // THE LOCK: { why: 'locked', since, checks } | null — read into every stream-stats push
      stop() { if (stopped) return; stopped = true; if (lock) { clearTimeout(lock.timer); lock = null; } say('quit'); const c = child; if (c) setTimeout(() => { if (c.exitCode == null && c.signalCode == null && c.pid > 0) { try { c.kill(); } catch { /* gone */ } } }, 1000).unref?.(); },   // B-27e8: a real pid only, of a child not ended (one ended by a signal has no exit code: its signal's says it)
      requestKeyframe() { if (keyAskedAt == null) keyAskedAt = now(); say('key'); },
      setTargetKbps(want) {
        if (!onAu || stopped || lock) return; // THE LOCK: nothing is sent — no estimate judges it
        const d = rate.estimate(want, now());
        if (!d.change) return;
        st.rateChanges++;
        say(`bps ${rate.kbps * 1000}`);
        log(`[stream] mac screen source: ${rate.kbps} kbps (${d.why}: the estimate's median ${Math.round(d.median)} kbps, floor ${rate.floor})`);
      },
      stats() {
        const h = st.helper || {};
        return { mode: plan.mode, encoder: plan.encoder.label, encoderId: plan.encoder.id, note: plan.note, kind: plan.kind, display: plan.display ? plan.display.id : null, window: plan.window, w: plan.w, h: plan.h, rung: plan.rung, white: null, kbps: rate.kbps, floor: rate.floor, rate: rate.last,
          encodeMs: h.encMs == null ? null : h.encMs, captureMs: h.capMs == null ? null : h.capMs, timing: 'helper', lowLatency: h.lowLatency == null ? null : h.lowLatency,
          captured: h.captured || 0, idle: h.idle || 0, repeats: h.repeats || 0, aus: st.aus, dropped: h.dropped || 0, restarts: 0, captureRestarts: st.captureRestarts, rateChanges: st.rateChanges, keyWaitMs: st.keyWaitMs, keysAnswered: st.keysAnswered,
          locked: paused(), locks: st.locks, resumes: st.resumes, // THE LOCK (lane mac-locked-capture)
          ecoqos: 'n/a' }; // lane stream-sdr-ecoqos: Windows' power throttling (EcoQoS) is not a Mac's — nothing opted out here, no details row
      },
      /** Where the picture sits on the Mac (the helper's started / frame lines) — the injector maps picture pixels with it. */
      inputTarget() { return target; },
      // lane apple-signing: the helper's identity facts ride the offer answer — the hub pushes its SIGNED prebuilt once when `wantSigned`
      helper: { dir: H.paths.dir, version: H.version, identity: (f.helper && f.helper.identity) || null, wantSigned: !!(f.helper && f.helper.wantSigned), ...pushWord(f.helper) },
      // lane desktop-handover: ONE still (`desktop-grab`) is the helper's to take, and the helper has no still verb yet — a new verb
      // is a new helper VERSION, and a new version asks the owner to switch Screen Recording on again: it rides the helper's next
      // version, refused by name until then (the hand-over's input works: the session's own sink above)
      still: () => Promise.resolve({ ok: false, code: 'mac_still_pending', error: 'the Mac\'s screen helper takes no still picture yet — click / type / key / scroll work now; the screenshot comes with the helper\'s next version (the owner then switches Screen Recording on again for it)' }),
    };
  }

  return { facts, source, windows, restore, look, starts, openSettings, helper: H };
}

module.exports = { createMacScreen, createMacHelper, FACTS_MS, RECIPE, AGENT_VERSION, UNJUDGED_MAX, UNANSWERED_RETRY_MS };
