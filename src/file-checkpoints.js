'use strict';
// file-checkpoints.js — row B-437e U1, THE FILES SWITCH (the owner's decision A, 2026-11-28 — 主开发 r5719; lane lg-rewind). PURE.
// A switch OF EACH CONVERSATION, OFF BY DEFAULT, that lets a person rewind the FILES together with the conversation. The CLI keeps
// file checkpoints only when it STARTS with its harness's switch (claude: CLAUDE_CODE_ENABLE_SDK_FILE_CHECKPOINTING=true —
// src/ckpt-switch.js; the harness names it as rewind.filesSwitch), so the switch is read at a CLI's start, never mid-life:
//   · the conversation's own setting is its session config `fileCheckpoints` (true = on; ABSENT = off: a conversation that never
//     touched it behaves exactly as at 2.369.423 — no stored value changes its meaning), carried to the create like outputStyle;
//   · it applies only where the harness has a files road AND names its switch, in a chat conversation, AND the CLI build that will
//     start has been MEASURED: the switch changes nothing the CLI sends (src/ckpt-switch.js ckptVerdict — 'SAME' only; law 8: a
//     vendor fact is measured before a unit rests on it). Any other answer starts the CLI WITHOUT it and says why;
//   · checkpoints exist only from the moment the CLI started with it (`at`): no promise is made about an earlier message.
// Its readers: src/ws-create.js (the spawn: the env pair + the session's facts), src/server/boot-restore.js (the facts back from
// the session meta at a hub restart), server.js (the live row's fact for Session Properties), src/server/rewind-files-door.js
// (the files tier's gate, `session._fileCheckpoints`). Gate: scripts/test-file-checkpoints.mjs.

const { CKPT_SWITCH, RESUME_VERDICTS } = require('./ckpt-switch.js');

// why a conversation whose switch is on runs WITHOUT file checkpoints (the page says each in words)
const WHY = Object.freeze(['off', 'not-offered', 'not-chat', 'unmeasured', 'not-same']);
// THE SWITCH's VARIABLE per harness — the vendor's own name, ONE row. It lives HERE, not in the harness row: src/harnesses/*.js and
// src/backend-caps.js are inputs of the signed device agent's bundle, and nothing on a device sets this switch; a harness gets it only
// where it ALSO has a files road (src/harnesses/index.js rewindFilesRoad)
const FILES_SWITCHES = Object.freeze({ claude: CKPT_SWITCH });
/** the switch's variable for a harness → its name | null (no files road, or no switch named for it) */
const filesSwitchOf = (backend, { filesRoad = false } = {}) => (filesRoad === true && Object.prototype.hasOwnProperty.call(FILES_SWITCHES, backend) ? FILES_SWITCHES[backend] : null);

/**
 * THE PLAN at a CLI's start → {on, why, verdict, env}. `want` = the conversation's own switch (only `true` is on); `filesSwitch` =
 * the harness's switch name (null: no files road there); `mode` = the conversation's mode; `verdict` = the measured answer for the
 * build that will start ('SAME' | 'DIFFERENT' | 'ALREADY-ON' | 'NO-EFFECT' | null = not measured).
 */
function checkpointsPlan({ want = undefined, filesSwitch = null, mode = 'chat', verdict = null } = {}) {
  const off = (why, extra = {}) => ({ on: false, why, verdict: null, env: null, ...extra });
  if (want !== true) return off('off');
  if (typeof filesSwitch !== 'string' || !filesSwitch) return off('not-offered');
  if (mode !== 'chat') return off('not-chat');
  if (verdict !== 'SAME') return off(verdict ? 'not-same' : 'unmeasured', { verdict: verdict || null });
  return { on: true, why: null, verdict: 'SAME', env: { [filesSwitch]: 'true' } };
}

/** The session's facts from a plan at its start (`now` = the start's time) — what the session object and its meta keep. */
function factsOf(plan, { now = Date.now(), version = null, resume = null, build = null } = {}) {
  if (!plan || plan.why === 'off') return null;   // never touched (or off): nothing kept, as at 2.369.423
  return { on: plan.on === true, at: plan.on === true ? Number(now) || null : null, why: plan.on === true ? null : plan.why, verdict: plan.verdict || null, version: typeof version === 'string' && version ? version.slice(0, 40) : null, resume: RESUME_VERDICTS.includes(resume) ? resume : null, ...(typeof build === 'string' && build ? { build: build.slice(0, 120) } : {}) };   // U1b: the start's build resume verdict; its bytes (r6294 (2): `<version>@<sha256>`)
}

/** The facts kept in a session meta → the same shape (a malformed value is no fact: off) */
function factsFromMeta(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const on = raw.on === true, why = WHY.includes(raw.why) ? raw.why : null;
  if (!on && !why) return null;
  return { on, at: on && Number.isFinite(Number(raw.at)) && Number(raw.at) > 0 ? Number(raw.at) : null, why: on ? null : why, verdict: typeof raw.verdict === 'string' ? raw.verdict.slice(0, 20) : null, version: typeof raw.version === 'string' ? raw.version.slice(0, 40) : null,
    // row B-437e U1b: the start's build resume verdict, the chain's first start (≤ this start) and whether an earlier stretch ended here
    resume: RESUME_VERDICTS.includes(raw.resume) ? raw.resume : null, ...(typeof raw.build === 'string' && raw.build ? { build: raw.build.slice(0, 120) } : {}),
    firstAt: on && Number(raw.firstAt) > 0 && Number(raw.firstAt) <= Number(raw.at) ? Number(raw.firstAt) : null, cut: on && raw.cut === true,
    chainOf: on && typeof raw.chainOf === 'string' && /^[\w-]{8,80}$/.test(raw.chainOf) ? raw.chainOf : null };   // r6228: the conversation the chain was noted for
}

/** row B-437e U1b (主开发 r6228, M2): a session → its facts with the chain's first start ONLY while the session AND its CLI still speak
 *  for the conversation the chain was noted for (`chainOf`): a fork, an implicit fork at a resume, a /clear (the CLI reporting another
 *  conversation id — src/server/stdout/claude-stream-json.js `_cliSaidId`) read as U1 (this run's start). ONE judge for the row and the door */
function factsHeldOf(s) {
  const f = factsFromMeta(s && s._fileCheckpointsFacts);
  if (!f || f.firstAt === null) return f;
  const id = s.claudeSessionId || null, said = typeof s._cliSaidId === 'string' && s._cliSaidId ? s._cliSaidId : null;
  return f.chainOf && f.chainOf === id && (!said || said === f.chainOf) ? f : { ...f, firstAt: null };
}

/** A live session → its fact for the page ({on, at, why, verdict, version}) | null (never touched, or not running with it) */
function liveFactOf(s, accounts = null) {
  const f = factsHeldOf(s);   // a fact read back by boot-restore as stored: a malformed one is no fact; the chain only while it holds (U1b)
  if (!f) return null;
  const out = { on: s._fileCheckpoints === true && f.on === true, at: f.at, why: f.why, verdict: f.verdict, version: f.version, resume: f.resume, firstAt: f.firstAt, cut: f.cut };
  // r5839 (3): a start that found its build unmeasured is told the hub's CURRENT check of the build a next start runs — ONE
  // computation (accounts.ckptCaps, in memory) — so a check that ended is said; a paired machine's start is never this hub's build
  if (f.why === 'unmeasured' && !s.host && accounts && typeof accounts.ckptCaps === 'function') {
    try { const c = accounts.ckptCaps(); if (c) out.check = { state: c.state || null, verdict: c.verdict || null, reason: c.reason || null, cli: c.cli || null }; } catch { }
  }
  return out;
}

module.exports = { WHY, FILES_SWITCHES, filesSwitchOf, checkpointsPlan, factsOf, factsFromMeta, factsHeldOf, liveFactOf };
