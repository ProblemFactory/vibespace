#!/usr/bin/env node
// test-orphan-run-stands.mjs — DOES THE RUN OF AN OLD RECORD STILL STAND ON ITS MACHINE (row B-7c5e, lane bl-fleet).
// THE LAW: a start of the hub that finds the old record of a conversation on another machine asks that machine for the run, by the run's own id and its birth, in BOTH places where a machine keeps its runs: the old keeper's folder and the one of each agent there. «No such record»
// says that it has ended only where both were read and say so; a place that could not be read says nothing, and the conversation may run still: no key starts it a second time.
// THE RIG: the real restore and re-adoption of the hub (src/server/boot-restore.js) over one folder of records; a stand-in for `ssh` hands the real question to a shell over a made home. Nothing of a real machine is asked. A RED CONTROL stands beside each rule, by a changed copy.
// Run: node scripts/test-orphan-run-stands.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker({ log: (t) => console.log(t), err: (t) => console.error(t) }), M = mutantCopies('orphan-run-stands', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const BR_REL = 'src/server/boot-restore.js', WS_REL = 'src/writer-sweep.js', BR = require(path.join(REPO, BR_REL)), PI = require(path.join(REPO, 'src/proc-identity.js'));
const DIR = scratchDir('orphan-run-stands'), HOMES = path.join(DIR, 'homes'), BIN = path.join(DIR, 'bin'), BORN = PI.birthOf(process.pid).token;
fs.mkdirSync(BIN, { recursive: true });
const SLIM = path.join(DIR, 'slim'); fs.mkdirSync(SLIM);
// a machine: it runs what it is handed, over a home of its own. One has no `ps`; the login shell of another says something of its own first
fs.writeFileSync(path.join(BIN, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\nm=\${1#h=}; HOME="$VS_HOMES/$m"; export HOME\ncase $m in slim) PATH="${SLIM}:$PATH"; export PATH;; chatty) echo "SSH_AGENT_PID=1234; export SSH_AGENT_PID;";; esac\nexec sh -c "$last"\n`, { mode: 0o755 });
fs.writeFileSync(path.join(BIN, 'dtach'), '#!/bin/sh\nexit 0\n', { mode: 0o755 }); fs.writeFileSync(path.join(SLIM, 'ps'), '#!/bin/sh\nexit 127\n', { mode: 0o755 });

// WHAT A MACHINE HOLDS of the run: folder → nothing, a link to itself (nobody can read it), or the record of that run. The run's process, where one lives, is this suite's own
const run = (more = {}) => JSON.stringify({ childPid: process.pid, startedAt: 1, cmd: ['claude'], startTime: BORN, ...more }), AGENT = 'agentd/state/sessions', OTHERS = 'device@other/state/sessions', LOOP = Symbol('a link to itself'), DEAD = Symbol('a link to a disk that is not there'); let gone = 4194303; while (fs.existsSync(`/proc/${gone}`)) gone--;   // (a number that nothing has)
const PLACES = {
  agent: { run: null, [AGENT]: run() }, both: { run: run({ exited: 0 }), [AGENT]: run() }, alone: { [AGENT]: run() }, chatty: { run: null, [AGENT]: run() }, named: { run: null, [AGENT]: run({ cmd: ['claude', '--name', 'exited', '--verbose'] }) }, birthless: { run: null, [AGENT]: run({ startTime: undefined }) }, paired: { run: null, [AGENT]: null, [OTHERS]: run() },
  unread: { run: null, [AGENT]: LOOP }, half: { run: LOOP, [AGENT]: null }, empty: { run: null, [AGENT]: '' }, nameless: { run: null, [AGENT]: run({ childPid: undefined }) }, lost: { run: null, agentd: DEAD }, beside: { run: null, [AGENT]: run({ exited: 0 }), [OTHERS]: LOOP }, hollow: { 'agentd.log': 'a file' }, loop: LOOP, bare: {},
  none: { run: null, [AGENT]: null }, ended: { run: null, [AGENT]: run({ exited: 0 }) }, reused: { run: null, [AGENT]: run({ startTime: `${BORN.slice(0, 1)}1` }) }, slim: { run: null, [AGENT]: run({ childPid: gone, startTime: `${BORN.slice(0, 1)}1` }) }, others: { run: null, 'agentd.log': 'a file', [AGENT]: null },
  kept: { run: JSON.stringify({ childPid: process.pid, childStart: BORN }), [AGENT]: null } };
const NAMES = Object.keys(PLACES), sidOf = (k) => `k${NAMES.indexOf(k) + 1}`, convOf = (k) => `c0ffee07-0000-4000-8000-${String(NAMES.indexOf(k) + 1).padStart(12, '0')}`;
for (const k of NAMES) { const home = path.join(HOMES, k), base = path.join(home, '.vibespace'); fs.mkdirSync(home, { recursive: true }); if (PLACES[k] === LOOP) { fs.symlinkSync(base, base); continue; }
  for (const [dir, has] of Object.entries(PLACES[k])) { const at = path.join(base, dir); fs.mkdirSync(path.dirname(at), { recursive: true }); if (has === LOOP || has === DEAD) { fs.symlinkSync(has === LOOP ? at : path.join(DIR, 'no-such-disk'), at); continue; } if (dir.endsWith('.log')) { fs.writeFileSync(at, has); continue; } fs.mkdirSync(at, { recursive: true }); if (has !== null) fs.writeFileSync(path.join(at, `${sidOf(k)}.json`), has); } }

/** ONE START OF THE HUB over the old records of these conversations, one on each machine → {held: which may run still, open: whose road is open, on: the runs a window came back for, said: what it said of them} */
let starts = 0; const start = async (BRm, which = NAMES) => {
  const d = path.join(DIR, `hub-${++starts}`), dirs = Object.fromEntries(['meta', 'bufs', 'socks'].map((x) => [x, path.join(d, x)])), idOf = (k) => `sess-${NAMES.indexOf(k) + 1}-${1793400000000 + NAMES.indexOf(k)}`, active = new Map(), said = [], real = { log: console.log, warn: console.warn }; for (const x of Object.values(dirs)) fs.mkdirSync(x, { recursive: true });
  for (const k of which) fs.writeFileSync(path.join(dirs.meta, `cw-${idOf(k).slice(5)}.json.orphan`), JSON.stringify({ webuiSessionId: idOf(k), host: k, keeperSid: sidOf(k), mode: 'chat', backend: 'claude', claudeSessionId: convOf(k), backendSessionId: convOf(k), name: k, orphanedAt: 1 }));
  const hosts = { held: () => false, get: (id) => ({ id, name: id }), sshArgs: (h) => [`h=${h.id}`], sshEnv: () => ({ ...process.env, VS_HOMES: HOMES, PATH: `${BIN}:${process.env.PATH}` }) };
  const api = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: dirs.bufs, META_DIR: dirs.meta, SOCKETS_DIR: dirs.socks, DTACH_CMD: path.join(BIN, 'dtach'), NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach() { }, setupSessionPty() { }, readSessionMeta: () => null, writeSessionMeta() { }, deleteSessionMeta() { },
    broadcastToSession() { }, broadcastActiveSessions() { }, refreshWebuiPids() { }, getHosts: () => hosts, getDialBridge: () => null, agentEnv: () => ({ PATH: process.env.PATH }), readoptGapMs: 0 });
  console.log = console.warn = (...a) => said.push(a.join(' '));
  try { await api.restoreSessions(); await api.whenRoadsKnown(); if (!which.every((k) => BRm.mayRunYet(convOf(k)))) return { formed: false }; await api.readoptOrphanKeeperSessions(); } finally { Object.assign(console, real); for (const s of active.values()) { try { s.pty.kill(); } catch { } } }
  return { formed: true, held: which.filter((k) => BRm.mayRunYet(convOf(k))).join(), open: which.filter((k) => api.roadOf(idOf(k)) === 'machine').join(), on: [...active.values()].map((s) => s.keeperSid).join(), said: said.filter((l) => /still run(s)? on /.test(l)) };
};
const copyBy = (from, to, why) => M.load(BR_REL, anchored(read(BR_REL), from, to, why), why.replace(/[^a-z]+/g, '-')), askedBy = (from, to, why) => copyBy("require('../writer-sweep').runStandsScript()", `require(${JSON.stringify(M.write(WS_REL, anchored(read(WS_REL), from, to, why), why.replace(/[^a-z]+/g, '-')))}).runStandsScript()`, `${why}, by the hub`);

console.log('— ① BOTH PLACES, BY THE RUN\'S ID AND ITS BIRTH');
const LIVES = ['agent', 'both', 'alone', 'chatty', 'named', 'birthless', 'paired'], NOT_KNOWN = ['unread', 'half', 'empty', 'nameless', 'lost', 'beside', 'hollow', 'loop', 'bare'], HELD = [...LIVES, ...NOT_KNOWN].join();
const all = await start(BR);
ok(!!BORN && all.formed && all.held === HELD && all.open === HELD, 'a run that an agent of that machine keeps may run still: its own agent\'s or another hub\'s, beside an ended record of the old keeper, with no such folder there, behind a login shell that says something first, with a conversation named «exited», or by a record from before a birth was written; so may one where a place cannot be read (a link to a disk that is not there is one), also beside an ended record, where its record says nothing yet, or where that home has no such place at all. No record in either place, a file beside them, a record that has ended, a process that is gone, on a machine without `ps` too, or whose number is another program\'s now: it has ended', all);
ok(all.on === sidOf('kept'), 'a window comes back by itself for the run that the old keeper keeps, as ever, and for no other', all.on);
const tells = (k) => all.said.filter((l) => l.includes(` on ${k}`)).join('|'), own = LIVES.slice(0, -1);
ok(all.said.length === LIVES.length + NOT_KNOWN.length && own.every((k) => tells(k).includes(`still runs on ${k}, kept by the agent there`) && tells(k).includes('a Resume goes into that run')) && tells('paired').includes('kept by the agent of another hub there') && !tells('paired').includes('Resume') && NOT_KNOWN.every((k) => tells(k).includes(`may still run on ${k}: a place`)), 'the journal says of each why it is held: a run that the agent there keeps, which a Resume goes into; one that another hub\'s agent keeps, which it does not; and one that is not known', all.said);

console.log('— ② EACH RULE TAKEN AWAY');
const old = await start(copyBy("const probe = ['sh', '-c', require('../writer-sweep').runStandsScript(), 'sh', meta.keeperSid];", "const probe = ['sh', '-c', 'K=\"$HOME/.vibespace/run/$1.json\"; [ -e \"$K\" ] || exit 3; P=$(sed -n \"s/.*\\\\\"childPid\\\\\":\\\\([0-9]*\\\\).*/\\\\1/p\" \"$K\" | head -1); [ -n \"$P\" ] && kill -0 \"$P\" 2>/dev/null || exit 4; echo \"PID=$P\"', 'sh', meta.keeperSid];", 'the old question'), ['agent', 'paired', 'alone', 'kept']);
ok(old.formed && old.held === '' && old.on === sidOf('kept'), 'RED (the old question, which reads the old keeper\'s folder alone): each run that an agent keeps is taken for ended, and nothing holds that conversation back', old);
const blind = await start(askedBy('\n[ -n "$no" ] && exit 5\n[ -n "$over" ]', '\n[ -n "$over" ]', 'one place read and the other refused is an answer'), NOT_KNOWN.filter((k) => !['hollow', 'loop', 'bare'].includes(k))), dark = await start(askedBy('vs_in "$V" || exit 5', 'vs_in "$V" || exit 3', 'no place read is an answer'), ['loop', 'bare']), hollow = await start(askedBy('\n[ -n "$saw" ] && exit 3\nexit 5', '\nexit 3', 'no such place is an answer'), ['hollow']);
ok([blind, dark, hollow].every((x) => x.formed && x.held === ''), 'RED three times (one place read and the other refused, none read, or none there, is taken for an answer): each of these is said to have ended, which nobody knows', { blind, dark, hollow });
const looked = await start(askedBy('grep -q -x -F -e "\\${1##*/}" && no=1', 'grep -q -x -F -e "\\${1##*/}"', 'a look that failed is «not there»'), ['unread', 'half', 'lost']);
ok(looked.formed && looked.held === '', 'RED (a look that failed is taken for «not there»): what stands behind a link that leads nowhere is said to have ended', looked);
const number = await start(askedBy('  vs_rec_lives "$1" "$P" || { over=1; return 1; }\n}\nvs_in "$V"', '  kill -0 "$P" 2>/dev/null || { over=1; return 1; }\n}\nvs_in "$V"', 'its birth is not asked'), ['reused']);
ok(number.formed && number.held === 'reused', 'RED (its birth is not asked): a process number that another program has now holds that conversation for the hub\'s life', number);
const word = await start(askedBy(`grep -q '"exited":'`, `grep -q '"exited"'`, 'the word alone'), ['named']), noPs = await start(askedBy('  [ -r /proc/self/stat ] && [ ! -e "/proc/$P" ] && { over=1; return 1; }\n', '', 'its birth alone is asked'), ['slim']);
ok(word.formed && word.held === '' && noPs.formed && noPs.held === 'slim', 'RED twice: a conversation named «exited» is said to have ended; and where there is no `ps`, one whose process is gone is held', { word, noPs });
const banner = await start(copyBy("if (kept || !/^PID=\\d+$/m.test(out || '')) {", "if (!(out || '').includes('PID=')) {", 'an answer is read anywhere in a line'), ['chatty']);
ok(banner.formed && banner.on === sidOf('chatty'), 'RED (an answer is read anywhere in what came home): a login shell\'s own line is taken for a run of the old keeper, a window opens on nothing, and the record of the run that lives is gone', banner);

report();
