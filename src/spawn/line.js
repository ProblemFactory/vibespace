/**
 * THE SESSION SPAWN LINE (lane antigravity-spawn-argv, 2026-10-21) — PURE. The ONE builder of what a local session's
 * dtach (or the R6 daemon pipe) runs, for every harness — claude, codex, the ACP agents, antigravity, a shell terminal,
 * the remote roads' local ssh:
 *
 *     node <wrapper> <bufferFile> <metaFile> <ONE executable> …its args          + the session's env
 *
 * THE WRAPPER CONTRACT (data/bin/*-wrapper.js): argv[4] is ONE executable and argv[5…] are ITS args. chat-wrapper
 * appends its stream flags after them; agy-wrapper puts its own flags FIRST (`agy --input-format stream-json … <the
 * settings row's extra args>`). Both read argv[4] as the program they run.
 *
 * THE SESSION'S NAMES RIDE THE SPAWN'S ENV, NEVER THE LINE. EDITOR, the session id and token, PATH, the display, the
 * browser pairs and the adapter's env all go there. The wrapper is born with that env and hands it to its CLI
 * (`env: process.env`).
 *
 * Until 2.369.336 they rode the line as an `env K=V … <cli>` prefix INSIDE the wrapper's argv. That made `/usr/bin/env`
 * the program agy-wrapper ran, with agy's flags in front of the assignments (`env --input-format …` ⇒ env's usage exit
 * 125), so every Antigravity conversation died at its start. It also put the session token in /proc/<pid>/cmdline,
 * which every user of the machine can read, for the whole life of every session (and into the wrappers' spawn logs).
 * test-session-spawn-line is the table and its mutant.
 *
 * B-460d (the owner's yes, 2026-11-17): WHAT A CONVERSATION STARTS NEVER OUTRANKS THE HUB. A local line may start with
 * the CPU priority it runs at — `nice -n 5 node <wrapper> …` — so its FIRST process is born below the hub and
 * everything the wrapper starts inherits it (never a set-priority call after the fork, which races the child's own
 * children). `priority` = { nice: <the nice program's absolute path>, by: 5 } or null (the line as before, byte for
 * byte); src/server/spawn-priority.js decides it, the spawn census (scripts/spawn-env-census.mjs PRIORITY_ROADS) reads it.
 */
'use strict';

const { withHandedMark } = require('../conversation-env.js');   // PURE: the computed mark (B-ba47's follow-up, 主开发 r979)
const ASSIGN = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/;

/** `K=V` strings (the pairs the create path collects) → an env object; a later pair wins, as `env K=V` did. */
function pairsEnv(pairs) {
  const out = {};
  for (const p of pairs || []) {
    const m = ASSIGN.exec(String(p));
    if (!m) throw new Error(`session spawn line: not a NAME=value pair: ${String(p).slice(0, 80)}`);
    out[m[1]] = m[2];
  }
  return out;
}

/** Why `exe` cannot be the line's executable, or null. A launcher (`env`) or an assignment in the executable's place
 *  is the shape that killed every Antigravity start: refused here, by name, before anything spawns. */
function exeRefusal(exe) {
  const s = exe == null ? '' : String(exe);
  if (!s.trim()) return 'session spawn line: no executable';
  if (ASSIGN.test(s)) return `session spawn line: an env assignment where the executable goes: ${s.split('=')[0]}=…`;
  if (/(^|\/)env$/.test(s)) return `session spawn line: ${s} is a launcher, not the agent's executable — the session's names ride the spawn's env`;
  return null;
}

/** B-460d: the niceness a start is lowered by (relative to the hub's own: `nice -n` adds it) */
const PRIORITY_BY = 5;
/** PURE: a start's priority → the words before its program — `<nice> -n <by>` — or none. Refused BY NAME when it is not
 *  an absolute program and a step of 1–19 (a bare `nice` would be looked up on the child's PATH; a 0 is no priority). */
function priorityArgv(priority) {
  if (priority == null) return [];
  const { nice, by } = priority;
  if (typeof nice !== 'string' || !nice.startsWith('/') || /\s/.test(nice)) throw new Error('spawn priority: the nice program must be an absolute path');
  if (!Number.isInteger(by) || by < 1 || by > 19) throw new Error(`spawn priority: a step of 1–19, not ${by}`);
  return [nice, '-n', String(by)];
}

/** PURE (B-460d's remainder): a PAIRED machine's spawn spec {cmd, args} with the start's priority in front — `<nice> -n <by>
 *  cmd …args` (priorityArgv's words) — or the spec as it is (none: the release's, byte for byte). Both dial branches
 *  (src/spawn/dial.js: the chat's pipe session, the terminal's pty) build their spec with it. */
function withPriority({ cmd, args = [] }, priority) {
  const pre = priorityArgv(priority);
  return pre.length ? { cmd: pre[0], args: [...pre.slice(1), cmd, ...args] } : { cmd, args };
}

/** THE LINE: { argv, env } — argv for dtach's tail / the daemon pipe, env for that spawn's `env` option.
 *  `env` = the base the create built (agentEnv + the session's names); `pairs` join it (a later pair wins).
 *  `priority` (B-460d) = { nice, by } — the line starts with `<nice> -n <by>` — or null (none).
 *  `handedFrom` (B-ba47's follow-up, 主开发 r979) = the SANITIZED base the create started from (agentEnv()): the finished env
 *  then carries VIBESPACE_HANDED, the names this line added or changed against it and every VIBESPACE_* name — names only, never
 *  a value (src/conversation-env.js) — so a suite run inside the conversation drops exactly what the hub handed it. */
function sessionSpawnLine({ node, wrapper, bufFile, metaFile, exe, args = [], env = {}, pairs = [], priority = null, handedFrom = null }) {
  const why = exeRefusal(exe);
  if (why) throw new Error(why);
  const finished = { ...env, ...pairsEnv(pairs) };
  return {
    argv: [...priorityArgv(priority), node, wrapper, bufFile, metaFile, String(exe), ...(args || []).map(String)],
    env: handedFrom ? withHandedMark(finished, handedFrom) : finished,
  };
}

/** THE ONE SPLIT of a person's extra arguments (B-3972 (ii-c), 主开发 r11890 M2 — moved verbatim from src/ws-create.js, which the
 *  start's failure card now shares): an array as it is; else the text split shell-style, a quoted segment staying ONE argument (a plain
 *  split broke e.g. --append-system-prompt "two words"), its quotes taken off */
function splitExtraArgs(v) {
  return Array.isArray(v) ? v.map(String)
    : v
      ? (String(v).trim().match(/"[^"]*"|'[^']*'|\S+/g) || []).map((t) => t.replace(/^(["'])(.*)\1$/, '$2'))
      : [];
}

/** THE ssh CHAT's ROAD (B-3972, 主开发 r12036 (S1)) — ONE verdict for the start (src/spawn/ssh.js) and the CLI ask that comes before it
 *  (src/ws-create.js → src/server/remote-cli.js, so the ask asks with the prelude of the spawn that will run): 'keeper' where no device
 *  agent carries the start (the hub runs none) or a surviving KEEPER session is adopted; else 'device', the device agent's pipe session,
 *  whose line carries the base prelude with integration off (no node finder — and the child's PATH is the agent's, its own node's folder
 *  ahead only where its login sh keeps it). A device road whose provisioning fails falls back to the keeper LATE, after the ask: that
 *  ask was asked without the finder, which only prepends — a CLI it found the keeper's line finds too. */
const sshChatRoad = (agentdRemote, data) => {
  const ks = data && data.keeperSid && /^[\w-]+$/.test(data.keeperSid) ? data.keeperSid : null;   // r11890 S2: the real road's own shape test
  return !agentdRemote || (ks && data.keeperKind !== 'agentd') ? 'keeper' : 'device';
};

const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
/** THE REFUSAL OF A START WHOSE ACCOUNT'S FOLDER ON THAT MACHINE HOLDS ANOTHER ACCOUNT's SIGN-IN (row B-9f45, 主开发 r16537): one set of
 *  words for the ship's own look (src/spawn/ssh.js) and for the create's look with shipping off (src/ws-create.js). It names whose sign-in is there
 *  and the ONE act that ends it, by its name on the page; `heldLogin` carries that act's facts, so the page draws it as a button. Its
 *  message keeps the «Account error: » head the page's resume reads. `other` = { email, sameAddress, otherOrg }: the organization is said only
 *  where both sides name one and they differ (`otherOrg`), never for one address alone. THE OTHER SIGN-IN's ADDRESS IS FOR THE OWNER's PAGE
 *  (主开发 r16642 (C2)): a create with no page behind its socket (`_headless` — an automation's open, a For-you reply, a pool's restart)
 *  hands its answer to a caller or a journal line, so it is told the code and this account's name alone. */
const HELD_OTHER = i18nKey('Nothing was started: the sign-in kept on {machine} for “{name}” belongs to {other}. In Manage agents, use “Log in on {machine} as “{name}”…” and sign in with “{name}”, then start again.');
const HELD_OTHER_ORG = i18nKey('Nothing was started: the sign-in kept on {machine} for “{name}” is {other} in another organization. In Manage agents, use “Log in on {machine} as “{name}”…” and sign in with “{name}”, then start again.');
const HELD_OTHER_UNNAMED = i18nKey('Nothing was started: the sign-in kept on {machine} for “{name}” belongs to another account. In Manage agents, use “Log in on {machine} as “{name}”…” and sign in with “{name}”, then start again.');
function heldLoginCard({ ws, reqId, h, account, backend, other }) {
  const said = !(ws && ws._headless === true) && other.email && (other.otherOrg || !other.sameAddress) ? String(other.email) : null;
  const key = !said ? HELD_OTHER_UNNAMED : other.otherOrg ? HELD_OTHER_ORG : HELD_OTHER, params = { machine: String((h && h.name) || ''), name: String((account && account.name) || ''), ...(said ? { other: said } : {}) };
  return { type: 'error', reqId, code: 'held_login_other', message: 'Account error: ' + key.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? params[k] : m)), i18n: { key, params },
    heldLogin: { hostId: (h && h.id) || null, hostName: params.machine, accountId: (account && account.id) || null, name: params.name, backend } };
}

module.exports = { sessionSpawnLine, pairsEnv, exeRefusal, priorityArgv, withPriority, PRIORITY_BY, splitExtraArgs, sshChatRoad, heldLoginCard };
