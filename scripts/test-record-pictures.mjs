#!/usr/bin/env node
// THE PHOTO OF A MESSAGE THAT NEVER ARRIVED STAYS WITH ITS CARD (row B-3a40, 主开发 r18376, lane card-door-in-chat). A message handed to a running turn
// whose program ended before it took it is drawn from its record, `<buffers>/handed/<conversation>.json`. A photo past 2 MiB of record (about 1.5 MB, a
// phone's photo often is) was left out of it, and the run's own files go with the run: the card said «Picture no longer kept» over bytes that had lain
// there. Now the record names the file and the file has a second name beside it (data/bin/chat-wrapper.js nameBeside), read by src/handed-records.js.
// FAST: the REAL wrapper over the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs; no agent program), the REAL teardown and age sweep
// (src/server/wrapper-files.js), the REAL store, normalizer and door. Each red is a copy that leaves one thing out (scripts/mutant-copy.mjs).
//   ① EACH ROAD of the page's table on which the photo was gone: the program ended by itself · a message that jumps the line ended it · Terminate,
//      Restart, a change of account · the machine started anew · a paired machine; each read as another device reads it, and again behind a Resume.
//      RED on each: a wrapper whose record does not name the file
//   ② THE NAME IS GIVEN BEFORE THE RECORD IS WRITTEN: a wrapper killed right behind that write; no link: a copy; no copy either: the words of before,
//      and the journal has the cause; a kept file that is cut short. RED: the name given behind the write; bytes that are not the photo's
//   ③ WHO TAKES A PHOTO AWAY: one that a finished record and an open one name stays, one that only a finished one names goes, a young one stays and is
//      looked at again; past the bound of one conversation the oldest goes, for good. RED each
//   ④ TWO WRAPPERS OF ONE CONVERSATION: the photo another one has named and not yet written of. RED: no regard for its age
//   ⑤ THE CLEAR: the words of the old conversation stay with the old one, with their photo; what was on its way goes along; a later id without the line;
//      the first id of a program moves the records with their pictures; a «Send again» that waits here goes along, and what becomes of it behind the clear
//      is told by the conversation it is in; one that comes back to the first; a file that takes no write is owed it; a wrapper killed while the photo
//      gets its second name, or between the two files (主开发 r18455, r18491).
//      RED each. The page and the door: neither act above the line
//   ⑥ WHAT THE HUB OPENS: its own folder, plain files, the wrapper's own names, the length the record names; an older wrapper's records as they are
//   ⑦ A PHOTO THAT COULD NOT BE READ JUST NOW is not one that is gone: the card says so, an attach and «Send again» read it once more, and nothing is
//      sent without it; a disk that hangs keeps the pictures and never the records; a card above the line of a clear is not asked about; what several
//      conversations hold in memory; the card's id and a list's mark, which walk over no photo. RED each
// Run: node scripts/test-record-pictures.mjs
import { stopWrapper, anchored } from './scratch.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { heldEnds } from './lib/held-ends.mjs';
import { killFrame } from './lib/claude-jump-legs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let passed = 0, failed = 0;
const say = console.log.bind(console);
function ok(c, name, detail) { if (typeof c !== 'boolean') throw new TypeError(`ok(): the condition must be a boolean (${typeof c}) — «${name}»`); if (c) { passed++; say(`  ✓ ${name}`); } else { failed++; say(`  ✗ ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 900)}`); } }
const WD = armWatchdog({ capMs: 45e3 });
const J = JSON.stringify;
const BASE = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-record-pictures-'));
const HOME = path.join(BASE, 'home'); fs.mkdirSync(path.join(HOME, '.claude', 'projects'), { recursive: true });
process.env.HOME = HOME;   // the reader's transcripts live here — never the machine's own home
const CFG = path.join(HOME, '.claude');
process.on('exit', () => { try { fs.rmSync(BASE, { recursive: true, force: true }); } catch { } });
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const SS = require(path.join(ROOT, 'src/session-store.js'));
const HANDED = require(path.join(ROOT, 'src/handed-records.js'));
const KC = require(path.join(ROOT, 'src/kept-copies.js'));
const WF = require(path.join(ROOT, 'src/server/wrapper-files.js'));
const DOOR = require(path.join(ROOT, 'src/server/undelivered-door.js'));
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const { MessageManager } = require(path.join(ROOT, 'src/message-manager.js'));
const { ClaudeCodeAdapter } = require(path.join(ROOT, 'src/adapters/claude-code.js'));
const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
const { endKnown } = heldEnds((n, e) => ok(false, n, e));
const M = mutantCopies('record-pictures', ROOT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(10); } return !!fn(); };

// ── the wrapper and its copies ──
const WRAPPER = path.join(ROOT, 'data/bin/chat-wrapper.js'), CW_SRC = read('data/bin/chat-wrapper.js');
const wrapperCopy = (tag, edits) => {   // a moved anchor THROWS by the copy's name, and so does a copy that does not parse: its scene would be red for that, and not for what it leaves out
  const text = edits.reduce((s, [from, to]) => anchored(s, from, to, 'the wrapper copy ' + tag), CW_SRC);
  try { vm.compileFunction(text.replace(/^#!.*/, '')); } catch (e) { throw new Error(`the wrapper copy ${tag} does not parse: ${e.message}`); }
  return M.write('data/bin/chat-wrapper.js', text, tag);
};
const NAMED = 'if (ref && nameBeside(ref, KEPT_DIR, dir)) beside.add(KC.nameOf(ref));';
const NOLINK = ['try { fs.linkSync(src, to); syncPicture(to); }', "try { throw Object.assign(new Error('no links in this folder'), { code: 'EPERM' }); }"];
const WRITTEN = "  for (const id of mine.keys()) if (!all.has(id) && own(id)) HR.delete(id);   // this wrapper's memory: what was written, never more\n";
// THE SCENES' OWN PLACEMENTS, by a file and never by a clock: a wrapper that stands at one point of its code (it writes `<gate>.at`) until the file `gate` is there
const standsAt = (when) => `  if (${when}) { fs.writeFileSync(process.env.PLACED_GATE + '.at', '1'); while (!fs.existsSync(process.env.PLACED_GATE)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10); }\n`;
// the file of the one that is left refuses its first write at the clear and takes the next, and the wrapper stands behind the write of the file it names
const ONCE = [["  try { renameSynced(tmp, file, text,", "  try { if (PLACES.size && !global.refusedOnce && !file.includes(process.env.PLACED_FILE)) { global.refusedOnce = true; throw Object.assign(new Error('no room'), { code: 'ENOSPC' }); } renameSynced(tmp, file, text,"], [WRITTEN, standsAt('PLACES.size && name === process.env.PLACED_FILE') + WRITTEN]];
const WHILE_NAMING = ["  unnamedWhy = 'it did not stay there';\n", "  unnamedWhy = 'it did not stay there';\n" + standsAt('dir.includes(process.env.PLACED_FILE)')];   // before a photo gets its name beside the conversation it names
const BEHIND_THE_WRITE = [WRITTEN, standsAt('[...HR.values()].some((r) => refsOf(r).length)') + WRITTEN];
const CUT = [NAMED, `if (ref) fs.truncateSync(path.join(KEPT_DIR, KC.nameOf(ref)), 9);   // the run's own file, cut short\n    ${NAMED}`];
const SMALL = ['KC.capDir(dir)', 'KC.capDir(dir, 2000000)'];   // one conversation may keep one photo of 1.7 MB, no second
const NOCOPY = ["renameSynced(`${to}.${process.pid}.tmp`, to, fs.readFileSync(src), { mode: 0o600, where: 'a picture of the handed records', say: log });", "throw Object.assign(new Error('nothing fits here'), { code: 'ENOSPC' });"];
const NOREAD = ['m.set(KC.nameOf(ref), fs.readFileSync(path.join(KEPT_DIR, KC.nameOf(ref))));', "throw Object.assign(new Error('a disk that reads nothing'), { code: 'EIO' });"];   // the run's own file is there, and its bytes are not to be had
const W = {
  unnamed: wrapperCopy('unnamed', [[NAMED, 'if (!ref) { }   /* MUTANT: the record does not name the file */']]),
  nolink: wrapperCopy('nolink', [NOLINK]),
  nocopy: wrapperCopy('nocopy', [NOLINK, NOCOPY]),
  noread: wrapperCopy('noread', [NOLINK, NOCOPY, NOREAD]),
  quietEdit: wrapperCopy('quiet-edit', [NOLINK, NOCOPY, ['if (note) log(`handed records: ${entry.msgId}: ${note}`); ', '']]),
  noreadRed: wrapperCopy('noread-red', [NOLINK, NOCOPY, NOREAD, ['unread.has(KC.nameOf(ref)) || ', '']]),
  killed: wrapperCopy('killed', [BEHIND_THE_WRITE]),
  behind: wrapperCopy('behind', [BEHIND_THE_WRITE, [NAMED, 'if (ref) { beside.add(KC.nameOf(ref)); setImmediate(() => nameBeside(ref, KEPT_DIR, dir)); }   /* MUTANT: named behind the write */'], ['  holdPictures(picturesDirOf(name), KEPT_DIR, mine.values());\n', '']]),
  absent: wrapperCopy('absent', [['    if (keep.has(n)) continue;\n', '']]),
  noage: wrapperCopy('noage', [['if (Date.now() - fs.lstatSync(path.join(dir, n)).mtimeMs < PICTURE_YOUNG_MS) young = true; else fs.unlinkSync(path.join(dir, n));', 'fs.unlinkSync(path.join(dir, n));   /* MUTANT: its age never asked */']]),
  cut: wrapperCopy('cut', [CUT]),
  cutRed: wrapperCopy('cut-red', [CUT, ['if (!ref || named(b) || lost(b) ||', 'if (!ref || named(b) ||']]),
  small: wrapperCopy('small', [SMALL]),
  smallAgain: wrapperCopy('small-again', [SMALL, ['!evictedPictures.has(KC.nameOf(ref)) && ', '']]),
  smallNamed: wrapperCopy('small-named', [SMALL, ['if (beside.delete(n)) why.set(', 'if (beside.has(n)) why.set(']]),
  held: wrapperCopy('held', [['  const evicted = beside.size ? KC.capDir(dir) : [];', standsAt('beside.size') + '  const evicted = beside.size ? KC.capDir(dir) : [];']]),   // between the name it gives and the record it writes
};
const AGED_BY_FILE = [['const PICTURE_YOUNG_MS = 60000;', 'const PICTURE_YOUNG_MS = { valueOf: () => (fs.existsSync(process.env.PLACED_OLD) ? -1 : 1e15) };'], ['}, PICTURE_YOUNG_MS + 1000);', '}, 50);']];
W.aged = wrapperCopy('aged', AGED_BY_FILE);
W.once = wrapperCopy('once', [...AGED_BY_FILE, ['  if (!young || lookAgain.has(file)) return;', '  return;   // MUTANT: never looked at again']]);
// a disk with no room while the file PLACED_SICK is there: for everything («1»), or for the files of the conversation it names
const sick = (at) => `{ let s = ''; try { s = fs.readFileSync(process.env.PLACED_SICK, 'utf8'); } catch { } if (s === '1' || (s && ${at}.includes(s))) throw Object.assign(new Error('no room'), { code: 'ENOSPC' }); } `;
const NOROOM = ["  try { renameSynced(tmp, file, text,", `  try { ${sick('file')}renameSynced(tmp, file, text,`], THERE = "      if (!liesThere(from, ref)) { unnamedWhy = 'its kept file could not be found whole'; return false; }\n", NOPLACE = [THERE, `${THERE}      ${sick('to')}\n`];
W.owes = wrapperCopy('owes', [NOROOM]);
W.forgets = wrapperCopy('forgets', [NOROOM, ['{ open: [...openOf(id), left] }', '{ }   /* MUTANT: where it still stands open is forgotten */']]);
W.handedOnly = wrapperCopy('handed-only', [[' ...handed, ...promptQueue, writingJump', ' ...handed, writingJump']]);
W.stays = wrapperCopy('stays', [NOPLACE]);
W.staysNot = wrapperCopy('stays-not', [NOPLACE, ['if (moved) fs.rmSync(wasDir', 'fs.rmSync(wasDir']]);
W.moves = wrapperCopy('moves', [['  const another = cleared || convSaid;', '  const another = false;   // MUTANT: every later id is the same conversation']]);
W.uncrossed = wrapperCopy('uncrossed', [['setPlace(id, { crossed: true, here: false,', 'setPlace(id, { here: false,']]);
const EQUALS_STAY = [' || laterWord(r, was)) into.set(id, r);', ') into.set(id, r);'];
W.goesAnyway = wrapperCopy('goes-anyway', [NOPLACE, ['nameBeside(ref, from, to) || !liesThere(from, ref)', '(nameBeside(ref, from, to), true)']]);
W.endsOnly = wrapperCopy('ends-only', [NOROOM, ['  if (PLACES.size || [...HR.values()].some((r) => !FINISHED.has(r.state))) writeRecords();', '  /* MUTANT: not tried once more at the end */']]);
W.unmarked = wrapperCopy('unmarked', [NOROOM, EQUALS_STAY]);
W.endsFirst = wrapperCopy('ends-first', [NOROOM, ['ids.filter((id) => wrote.get(homeOf(id)) && openOf(id).length)', 'ids.filter((id) => openOf(id).length)']]);
W.lastAlone = wrapperCopy('last-alone', [NOROOM, ['[...openOf(id), left]', '[left]']]);
W.oldWords = wrapperCopy('old-words', [NOPLACE, EQUALS_STAY]);
W.strips = wrapperCopy('strips', [NOPLACE, ['keptCopyOf(c.line, entry.msgId)', 'keptCopyOf(c.line)']]);
W.unasked = wrapperCopy('unasked', [NOROOM, ['{ ...asWritten(r), crossed: true }', 'asWritten(r)']]);
W.nowhere = wrapperCopy('nowhere', [['  if (mid && placeOf(mid).crossed) { reachesHere(mid); writeRecords(); }', '  /* MUTANT: not said to have reached this conversation */'], ['  if (!OFFSET_MODE) openerBack();\n', '']]);   // …nor given back at the end, which would hide it (row B-2f5a)
W.picky = wrapperCopy('picky', [NOROOM, NOPLACE]);
W.onePass = wrapperCopy('one-pass', [NOROOM, NOPLACE, ['  for (const name of new Set([...over].flatMap(openOf))) if (writeOne(name, over)) for (const id of over) setPlace(id, { open: openOf(id).filter((n) => n !== name) });\n', '']]);
W.between = wrapperCopy('between', ONCE);
W.notAgain = wrapperCopy('not-again', [...ONCE, ['const took = wrote.get(name) || writeOne(name);', 'const took = wrote.has(name) ? wrote.get(name) : writeOne(name);']]);
W.nextFirst = wrapperCopy('next-first', [...ONCE, ['[...ids.flatMap(openOf), now, ...ids.map(homeOf)]', '[now, ...ids.map(homeOf), ...ids.flatMap(openOf)]']]);
W.naming = wrapperCopy('naming', [WHILE_NAMING]);
W.untold = wrapperCopy('untold', [WHILE_NAMING, ['const told = [left, writeOne(left)];', 'const told = [left, null];   // MUTANT: the one that is left hears of the clear behind the photos']]);
W.unreached = wrapperCopy('unreached', [['        reachesHere(String(id));\n', '']]);
W.deadEnd = wrapperCopy('dead-end', [["(rankOf(r) === rankOf(was) || (was.state === 'dismissed' && was.via === 'clear'))", 'rankOf(r) === rankOf(was)']]);
W.begun = wrapperCopy('begun', [['[...startingCopies.map((msgId) => ({ msgId })), ...handed,', '[...handed,']]);
W.copiedOnly = wrapperCopy('copied-only', [['if (mid && (copies.has(mid) || HR.has(mid))) {', 'if (mid && copies.has(mid)) {']]);

// ── a conversation: its working folder, its transcript, its buffers folder (the hub's BUFFERS_DIR) ──
const CLI = path.join(BASE, 'stand-in-cli');   // an executable that runs the stand-in: its argv is the CLI's own list (a jump starts it anew from that)
fs.writeFileSync(CLI, `#!/bin/sh\nexec '${process.execPath}' '${path.join(ROOT, 'scripts/fixtures/claude-stand-in-cli.cjs')}' "$@"\n`, { mode: 0o755 });
let k = 0;
const uuid = (n) => '55555555-0000-4000-8000-' + String(n).padStart(12, '0');
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const FIRST = () => ({ type: 'user', uuid: uuid(90000 + (++k)), timestamp: ago(60000), message: { role: 'user', content: 'start the long task' } });
function conversation(tag) {
  const cwd = fs.realpathSync(fs.mkdtempSync(path.join(BASE, 'cwd-' + tag + '-'))), conv = uuid(++k);
  const proj = path.join(CFG, 'projects', SS.cwdToProjectDir(cwd)); fs.mkdirSync(proj, { recursive: true });
  const buffers = path.join(BASE, 'buffers-' + tag); fs.mkdirSync(buffers, { recursive: true });
  fs.mkdirSync(cwd + '-cap');
  const c = { tag, cwd, conv, buffers, handed: path.join(buffers, HANDED.DIRNAME), says: (id, recs) => fs.writeFileSync(path.join(proj, id + '.jsonl'), recs.map((r) => J({ sessionId: id, cwd, ...r })).join('\n') + '\n') };
  c.says(conv, [FIRST()]);
  return c;
}
const recordsOf = (c, id = c.conv) => { try { return new Map(JSON.parse(fs.readFileSync(HANDED.fileOf(c.buffers, id), 'utf8')).frames.map((r) => [r.msgId, r])); } catch { return new Map(); } };
/** the program shows these taken in at a tool's result: the CLI's own record of each, by its stamp */
const takenIn = (c, ids, conv = c.conv, of = conv) => c.says(conv, [FIRST(), ...ids.map((id) => ({ type: 'attachment', uuid: uuid(80000 + (++k)), timestamp: ago(0), attachment: { type: 'queued_command', prompt: words(id), source_uuid: (recordsOf(c, of).get(id) || {}).cliUuid } }))]);
const words = (id) => 'the words of ' + id;
const photo = () => crypto.randomBytes(1700000);   // 1.7 MB: 2.27 million characters of base64, past the 2 MiB of one record
const SHA = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 32);
const besides = (c, conv = c.conv) => path.join(c.handed, conv + '.img');
const lies = (c, bytes, conv = c.conv) => { try { return fs.lstatSync(path.join(besides(c, conv), SHA(bytes) + '.jpg')); } catch { return null; } };
const age = (c, bytes, ms) => { const t = (Date.now() - ms) / 1000; fs.utimesSync(path.join(besides(c), SHA(bytes) + '.jpg'), t, t); };

/** the wrapper as the hub starts a resumed conversation (a NEW hub id each time) */
function startWrapper(c, hubId, { wrapper = WRAPPER, env = {}, args = ['--resume', c.conv] } = {}) {
  const buf = path.join(c.buffers, hubId + '.buf'), meta = path.join(c.buffers, hubId + '.json'), starts = path.join(c.buffers, hubId + '.starts');
  const child = spawn(process.execPath, [wrapper, buf, meta, CLI, ...args], { cwd: c.cwd, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, HOME, CLAUDE_CONFIG_DIR: CFG, VIBESPACE_SKIP_AGENT_HOOKS: '1', STAND_IN_LONG_MS: '60000', STAND_IN_ARGV_LOG: starts, STAND_IN_ANSWER_CONTROLS: '1', STAND_IN_CAPTURE_DIR: c.cwd + '-cap', ...env } });
  const out = []; let lb = '';
  child.stdin.on('error', () => { });
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { out.push(JSON.parse(l)); } catch { } } });
  const exited = new Promise((r) => child.once('exit', r));
  const sidecar = () => { try { return JSON.parse(fs.readFileSync(meta, 'utf8')); } catch { return {}; } };
  const w = { c, child, out, hubId, buf, sidecar, gone: () => child.exitCode !== null || child.signalCode !== null, starts: () => { try { return fs.readFileSync(starts, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } },
    log: () => { try { return fs.readFileSync(path.join(c.buffers, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } },
    send: (o) => child.stdin.write((typeof o === 'string' ? o : J(o)) + '\n'),
    /** the CLI by its wrapper's own record: number, start and boot, written at its spawn */
    cli: () => { const m = sidecar(); return Number(m.childPid) > 1 ? PI.identityFromToken(m.childPid, m.childStart, m.childBoot) : null; },
    up: () => until(() => !!w.cli()),
    over: () => Promise.race([exited, sleep(9000)]) };
  return w;
}
/** a turn runs a tool that runs on */
async function working(w) {
  const n = w.out.filter((r) => r.type === 'assistant').length;
  w.send(ad.formatChatInput('TOOL-A run a slow command', 'm-tool-' + (++k)).stdinPayload);
  return until(() => w.out.filter((r) => r.type === 'assistant').length > n);
}
/** the clears that are over: the wrapper says a clear's line behind all it wrote for it */
const clears = (w) => w.out.filter((r) => r.type === 'conversation_reset').length;
/** the program has read the whole line of that message (its own capture, written before anything else). One that ends before it has: the message was never handed, it goes back into the box (B-4f35) */
const arrived = (c, id) => fs.readdirSync(c.cwd + '-cap').some((f) => fs.readFileSync(path.join(c.cwd + '-cap', f), 'utf8').includes(words(id) + '"'));
/** …and a person's message with its pictures is handed to it, as the page sends one */
const frameOf = (id, pics, more = {}) => J({ type: 'user', message: { role: 'user', content: [...pics.map((b) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b.toString('base64') } })), { type: 'text', text: words(id) }] }, ...more });
async function hand(w, id, ...pics) {
  w.send(ad.formatChatInput(frameOf(id, pics), id, { steer: true }).stdinPayload);
  return until(() => w.gone() || (w.out.some((r) => r.type === 'input_handover' && r.state === 'handed' && (r.msg_ids || []).includes(id)) && arrived(w.c, id)));
}
const endCli = (w) => { const id = w.cli(); if (id) endKnown(id, 'the wrapper\'s CLI'); return w.over(); };
const teardown = (w) => WF.removeWrapperFiles(w.c.buffers, w.hubId);   // THE HUB's EXIT TEARDOWN (src/server/session-stdout.js calls it): the run's own pictures go too

/** THE CARD as a device that opens the conversation now is told it: read from the disk, nothing remembered → { chip, words, photos: 'whole' | 'gone' | 'late' each } | null */
async function card(c, id, pics = [], conv = c.conv, { cold = true, session = {} } = {}) {
  if (cold) HANDED._cache.delete(HANDED.fileOf(c.buffers, conv));
  await SS.warmSessionJsonlAsync(conv, c.cwd, { handedDir: c.buffers });   // the store's own warm: the road of a stopped view and of an attach
  const mm = manager(c, conv, session), m = mm.messages.find((x) => x.role === 'user' && x.webuiMsgId === id);
  return m ? { chip: m.queueState || null, words: J(m.content).includes(words(id)), photos: m.content.filter((b) => b.type === 'image').map((b, i) => (b.late ? 'late' : b.gone ? 'gone' : pics[i] && b.data === pics[i].toString('base64') ? 'whole' : 'another')).join() } : null;
}
function manager(c, conv, session = {}, Manager = MessageManager) {
  const sm = new SS.SessionMessages({ backendSessionId: conv, claudeSessionId: conv, cwd: c.cwd, buffer: '', ...session }, 'view', { buffersDir: c.buffers });
  const mm = new Manager('record-pictures'); mm.convertHistory(sm.raw());
  return mm;
}
const is = (x, chip, photos) => !!x && x.chip === chip && x.words && x.photos === photos;

// ══ ① the roads ══
const FAR = { VIBESPACE_REMOTE_SID: 'sess-1-1' };   // a paired machine: the wrapper runs here over a transport, and knows no CLI of its own
async function road(kind, { wrapper = WRAPPER, resume = true } = {}) {
  const c = conversation(kind + (wrapper === WRAPPER ? '' : '-red')), id = 'm-' + c.tag, p = photo(), env = kind === 'paired' ? FAR : {};
  const w = startWrapper(c, 'sess-1-' + c.tag, { wrapper, env });
  const handed = await working(w) && await hand(w, id, p), first = w.cli(), links = (lies(c, p) || {}).nlink || 0;
  if (kind === 'ended') await endCli(w);
  if (kind === 'jumped') {
    w.send(killFrame());   // the person's «now»: the program is ended for it, a new one starts, the wrapper lives
    await until(() => w.gone() || (w.starts() === 2 && w.cli() && w.cli().pid !== first.pid && recordsOf(c).get(id)?.state !== 'handed'));
    await endCli(w);
  }
  if (kind === 'terminated' || kind === 'paired') { await stopWrapper(w.child); if (first) endKnown(first, 'the CLI of the terminated run'); }
  if (kind === 'machine') { w.child.kill('SIGKILL'); await w.over(); if (first) endKnown(first, 'the CLI of the machine that went down'); await WF.sweepAgedWrapperFiles(c.buffers, { cutoff: Date.now() + 1000, activeSessions: new Map() }); } else await teardown(w);
  const left = fs.existsSync(path.join(c.buffers, w.hubId + '.img')), then = await card(c, id, [p]);
  if (!resume) return { handed, starts: w.starts(), links, left, then };
  const w2 = startWrapper(c, 'sess-2-' + c.tag, { env });   // …and behind a Resume: another hub id, another wrapper
  await w2.up(); if (kind !== 'paired') await until(() => recordsOf(c).get(id)?.state === 'undelivered');
  await stopWrapper(w2.child); await teardown(w2);
  return { handed, starts: w.starts(), links, left, then, resumed: await card(c, id, [p]) };
}
const KINDS = ['ended', 'jumped', 'terminated', 'machine', 'paired'];

// ══ ② named before it is written ══
async function placed(tag, wrapper, { kill = false } = {}) {
  const c = conversation(tag), id = 'm-' + tag, p = photo(), gate = path.join(BASE, tag + '.gate'), w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { PLACED_GATE: gate } });
  await working(w); const cli = w.cli(), sent = hand(w, id, p);
  let stood = false;
  if (kill) { stood = await until(() => fs.existsSync(gate + '.at')); w.child.kill('SIGKILL'); await w.over(); if (cli) endKnown(cli, 'the CLI of the wrapper that was killed'); }   // killed right behind the record's write
  await sent; const at = lies(c, p);
  if (!kill) await endCli(w);
  await teardown(w);
  const r = recordsOf(c).get(id);
  return { stood, nlink: at ? at.nlink : 0, state: r && r.state, names: !!r && String(r.copy).includes(SHA(p)), log: /a picture got no name beside the records/.test(w.log()), why: ((/1 picture\(s\) got no name beside the records (\([^)]*\)[^—]*)—/.exec(w.log()) || [])[1] || '').trim(), card: await card(c, id, [p]), whole: !!lies(c, p) };
}

// ══ ③ who takes it away ══
async function shared(tag, wrapper = WRAPPER) {
  const c = conversation(tag), p = photo(), q = photo(); leave(c, 'm-open-' + tag, p);   // one of a run before: this wrapper has it in the file alone, and would not name its photo again
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper }); await working(w);
  await hand(w, 'm-taken-' + tag, p); await hand(w, 'm-done-' + tag, q);
  const lay = !!lies(c, p) && !!lies(c, q);
  age(c, p, 120000); age(c, q, 120000); takenIn(c, ['m-taken-' + tag, 'm-done-' + tag]);
  await endCli(w); await teardown(w);
  return { lay, states: ['taken', 'open', 'done'].map((x) => (recordsOf(c).get(`m-${x}-${tag}`) || {}).state).join(), open: await card(c, 'm-open-' + tag, [p]), p: !!lies(c, p), q: !!lies(c, q) };
}
/** a record as a wrapper that is gone left it, with its photo beside it */
function leave(c, id, bytes, { state = 'undelivered', ref = null } = {}) {
  const kept = ref || { type: 'kept', media_type: 'image/jpeg', bytes: bytes.length, ...KC.writeKept(besides(c), bytes, 'jpg') };
  const copy = J({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: kept }, { type: 'text', text: words(id) }] }, msgId: id, cliUuid: uuid(70000 + (++k)), _fromWebui: true, webui_copy: true, timestamp: ago(30000) });
  const f = HANDED.fileOf(c.buffers, c.conv), frames = [...recordsOf(c).values(), { msgId: id, cliUuid: uuid(70000 + k), copy, cli: null, state, at: Date.now() - 30000, settledAt: Date.now() - 20000, via: 'exit' }];
  fs.mkdirSync(c.handed, { recursive: true }); fs.writeFileSync(f, J({ v: 1, conv: c.conv, frames }));
  return copy;
}
async function youngOne(tag, wrapper, goesBy) {
  const c = conversation(tag), id = 'm-' + tag, p = photo(), old = path.join(BASE, tag + '.old'); leave(c, id, p);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { PLACED_OLD: old } });
  await w.up(); await until(() => !!(w.sidecar().caps || {}).undeliveredActs);
  w.send({ type: 'undelivered-dismiss', msg_id: id });   // the person takes the card off: the record is finished
  const dismissed = await until(() => recordsOf(c).get(id)?.state === 'dismissed');
  await sleep(150); const young = !!lies(c, p);
  fs.writeFileSync(old, '1');
  const goes = await goesBy(() => !lies(c, p));
  await stopWrapper(w.child); await teardown(w);
  return { dismissed, young, goes };
}

async function pastItsBound(tag, wrapper) {   // a conversation that may keep one photo: a message with one, then a message with two
  const c = conversation(tag), [p, q, r] = [photo(), photo(), photo()], a = 'm-a-' + tag, b = 'm-b-' + tag, w = startWrapper(c, 'sess-1-' + tag, { wrapper });
  await working(w); await hand(w, a, p); const first = !!lies(c, p); age(c, p, 120000); await hand(w, b, q, r);
  const named = [q, r].map((x) => +String((recordsOf(c).get(b) || {}).copy).includes(SHA(x))).join('');
  await endCli(w); await teardown(w);
  return { first, named, lie: [p, q, r].map((x) => +!!lies(c, x)).join(''), why: /1 picture\(s\) got no name beside the records \(past 64 MB of its conversation\)/.test(w.log()), cards: [await card(c, a, [p]), await card(c, b, [q, r])] };
}

// ══ ④ two wrappers of one conversation ══
async function twoWrappers(tag, wrapper = WRAPPER) {
  const c = conversation(tag), p = photo(), gate = path.join(BASE, tag + '.gate'), a = 'm-a-' + tag, b = 'm-b-' + tag;
  const w1 = startWrapper(c, 'sess-1-' + tag, { wrapper }), w2 = startWrapper(c, 'sess-2-' + tag, { wrapper: W.held, env: { PLACED_GATE: gate } });
  await Promise.all([working(w1), working(w2)]);
  await hand(w1, a, p); age(c, p, 120000);
  const sent = hand(w2, b, p), named = await until(() => fs.existsSync(gate + '.at'));   // the second has given its name, and its record is not written
  takenIn(c, [a]); await endCli(w1); await teardown(w1);
  const between = { a: recordsOf(c).get(a)?.state, b: recordsOf(c).has(b), lies: !!lies(c, p) };
  fs.writeFileSync(gate, '1'); await sent;
  await endCli(w2); await teardown(w2);
  return { named, between, card: await card(c, b, [p]) };
}

// ══ ⑤ the clear ══
async function cleared(tag, wrapper = WRAPPER) {
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, way = 'm-way-' + tag, p = photo(), q = photo(), reset = path.join(BASE, tag + '.reset');
  leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset } });
  await working(w); await hand(w, way, q);
  fs.writeFileSync(reset, J({ id: next }));
  await until(() => recordsOf(c, next).has(way) && (wrapper !== WRAPPER || recordsOf(c).get(way)?.state === 'dismissed'));
  await endCli(w); await teardown(w);
  return { reset: w.out.some((r) => r.type === 'conversation_reset'), old: { here: await card(c, old, [p]), there: await card(c, old, [p], next) }, way: { here: await card(c, way, [q]), there: await card(c, way, [q], next) } };
}
async function laterId(tag) {   // the program names another conversation at its next turn, and says no line of a clear
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, way = 'm-way-' + tag, p = photo(), q = photo(), reset = path.join(BASE, tag + '.reset');
  leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { env: { STAND_IN_RESET_FILE: reset } });
  w.send(ad.formatChatInput('a first turn', 'm-first-' + tag).stdinPayload); await until(() => w.out.some((r) => r.type === 'result'));
  fs.writeFileSync(reset, J({ id: next, quiet: true })); await until(() => !fs.existsSync(reset));
  await working(w); await hand(w, way, q); await endCli(w); await teardown(w);
  return { old: { here: await card(c, old, [p]), there: await card(c, old, [p], next) }, way: { here: await card(c, way, [q]), there: await card(c, way, [q], next) } };
}
async function heldAgain(tag, wrapper = WRAPPER) {   // «Send again» pressed while a turn runs: the new message waits in the wrapper as the conversation is cleared
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, id = 'm-again-' + tag, p = photo(), reset = path.join(BASE, tag + '.reset');
  leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset } }); await working(w);
  w.send(ad.formatChatInput(frameOf(id, [p], { webui_resend_of: old }), id, {}).stdinPayload);
  const waits = await until(() => recordsOf(c).get(id)?.state === 'handed') && !arrived(c, id);
  fs.writeFileSync(reset, J({ id: next })); await until(() => w.out.some((r) => r.type === 'conversation_reset')); await hand(w, 'm-later-' + tag);   // (its record is written behind the clear's)
  const there = recordsOf(c, next).get(id)?.state || null, here = recordsOf(c).get(id)?.state || null, resent = recordsOf(c).get(old)?.state;
  await endCli(w); await teardown(w);   // it never ran: its words go back into the box
  const back = w.out.some((r) => r.type === 'queue_dropped' && r.by === 'exit' && (r.items || []).some((x) => x.msgId === id));
  return { waits, there, here, resent, back, cards: [await card(c, id, [p]), await card(c, id, [p], next)] };
}
async function owedOne(tag, wrapper) {   // no room on the disk as the conversation is cleared
  const c = conversation(tag), next = uuid(++k), way = 'm-way-' + tag, q = photo(), reset = path.join(BASE, tag + '.reset'), sick = path.join(BASE, tag + '.sick');
  c.says(next, [FIRST()]); const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_SICK: sick } });
  await working(w); await hand(w, way, q);
  fs.writeFileSync(sick, '1'); fs.writeFileSync(reset, J({ id: next })); await until(() => clears(w) === 1);
  const during = { there: recordsOf(c, next).get(way)?.state || null, here: recordsOf(c).get(way)?.state || null };
  fs.unlinkSync(sick); await hand(w, 'm-later-' + tag);   // there is room again, and the next write comes
  const after = { there: recordsOf(c, next).get(way)?.state || null, here: recordsOf(c).get(way)?.state || null };
  await endCli(w); await teardown(w);
  return { during, after, photo: (await card(c, way, [q], next))?.photos };
}
/** the state of a message in the file of either conversation, and where its photo lies */
const both = (c, next, id, q) => ({ there: recordsOf(c, next).get(id)?.state || null, here: recordsOf(c).get(id)?.state || null, photo: [lies(c, q, next) ? 'there' : '', lies(c, q) ? 'here' : ''].filter(Boolean).join() });
async function photoBehind(tag, wrapper) {   // the records find room as it is cleared, the photo does not
  const c = conversation(tag), next = uuid(++k), way = 'm-way-' + tag, q = photo(), reset = path.join(BASE, tag + '.reset'), full = path.join(BASE, tag + '.sick');
  c.says(next, [FIRST()]); const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_SICK: full } });
  await working(w); await hand(w, way, q); age(c, q, 120000);
  fs.writeFileSync(full, '1'); fs.writeFileSync(reset, J({ id: next }));
  await until(() => clears(w) === 1);
  const during = both(c, next, way, q), card1 = await card(c, way, [q]);
  fs.unlinkSync(full); await hand(w, 'm-later-' + tag); const after = both(c, next, way, q);   // there is room again: it stays all the same
  takenIn(c, [way], next, c.conv); await endCli(w); await teardown(w);   // the program took it in behind the clear: the new conversation's file says so
  return { during, card1, after, end: both(c, next, way, q), there: await card(c, way, [q], next), here: await card(c, way, [q]) };
}
async function endOwed(tag, wrapper, { toTheEnd = false, resume = toTheEnd } = {}) {   // the next one's file takes no write as it is cleared, and the program ends with nothing more said
  const c = conversation(tag), next = uuid(++k), way = 'm-way-' + tag, q = photo(), reset = path.join(BASE, tag + '.reset'), full = path.join(BASE, tag + '.sick');
  c.says(next, [FIRST()]); const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_SICK: full } });
  await working(w); await hand(w, way, q);
  fs.writeFileSync(full, toTheEnd ? next : '1'); fs.writeFileSync(reset, J({ id: next })); await until(() => clears(w) === 1);
  if (!toTheEnd) fs.unlinkSync(full);
  await endCli(w); await teardown(w);
  if (resume) { const w2 = startWrapper(c, 'sess-2-' + tag, { wrapper, env: { PLACED_SICK: full } }); await w2.up(); await until(() => /handed records at this start: 1 frame/.test(w2.log())); await stopWrapper(w2.child); await teardown(w2); }   // …and the one that was left is resumed
  return { ...both(c, next, way, q), cards: [await card(c, way, [q]), await card(c, way, [q], next)] };
}
async function clearedTwice(tag, wrapper) {   // the second conversation's file takes no write at all, and the program goes on with a third
  const c = conversation(tag), second = uuid(++k), third = uuid(++k), way = 'm-way-' + tag, q = photo(), reset = path.join(BASE, tag + '.reset'), full = path.join(BASE, tag + '.sick'), at = (id) => recordsOf(c, id).get(way) || {};
  c.says(second, [FIRST()]); c.says(third, [FIRST()]); const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_SICK: full } });
  await working(w); await hand(w, way, q); fs.writeFileSync(full, second);
  fs.writeFileSync(reset, J({ id: second })); await until(() => at(c.conv).crossed); fs.writeFileSync(reset, J({ id: third })); await until(() => at(third).state === 'handed');
  await endCli(w); await teardown(w);
  return { states: [c.conv, second, third].map((id) => at(id).state || null), cards: [await card(c, way, [q]), await card(c, way, [q], third)] };
}
async function editedHeld(tag, wrapper) {   // a «Send again» that waits as the conversation is cleared, with no room for its photo, is edited then, and the wrapper is killed
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, id = 'm-again-' + tag, p = photo(), reset = path.join(BASE, tag + '.reset'), full = path.join(BASE, tag + '.sick'); leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_SICK: full } }); await working(w); const cli = w.cli();
  w.send(ad.formatChatInput(frameOf(id, [p], { webui_resend_of: old }), id, {}).stdinPayload);
  const held = () => (w.sidecar().queue || []).find((q) => q.msgId === id); await until(held);
  fs.writeFileSync(full, '1'); fs.writeFileSync(reset, J({ id: next })); await until(() => w.out.some((r) => r.type === 'conversation_reset'));
  w.send(ad.formatQueueOp({ op: 'edit', id: (held() || {}).id || '-', text: 'said in other words' }));
  const edited = await until(() => w.out.some((r) => r.type === 'queue_op_result' && r.op === 'edit' && r.ok));
  w.child.kill('SIGKILL'); await w.over(); if (cli) endKnown(cli, 'the CLI of the wrapper that was killed'); await teardown(w);
  const copy = String((recordsOf(c).get(id) || {}).copy);
  return { edited, there: recordsOf(c, next).has(id), says: copy.includes('said in other words') ? 'the new words' : copy.includes(words(id)) ? 'the old words' : 'nothing', named: copy.includes(SHA(p)) };
}
async function editedWithout(tag, wrapper) {   // a «Send again» waits whose photo got no name beside the records, and its words are edited: how often the journal says that the photo is lost
  const c = conversation(tag), old = 'm-old-' + tag, id = 'm-again-' + tag; leave(c, old, photo());
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper }); await working(w); w.send(ad.formatChatInput(frameOf(id, [photo()], { webui_resend_of: old }), id, {}).stdinPayload);
  const held = () => (w.sidecar().queue || []).find((q) => q.msgId === id), said = () => w.log().split('\n').filter((l) => l.includes(`handed records: ${id}: 1 picture(s) got no name beside the records (ENOSPC)`)).length; await until(held);
  const pressed = said(); w.send(ad.formatQueueOp({ op: 'edit', id: (held() || {}).id || '-', text: 'said in other words' })); const edited = await until(() => w.out.some((r) => r.type === 'queue_op_result' && r.op === 'edit' && r.ok));
  await endCli(w); await teardown(w);
  return { edited, pressed, then: said() };
}
async function steeredHeld(tag, wrapper) {   // a «Send again» goes along, is handed to the running turn behind the clear, and the next one's file takes no write; the wrapper is killed and the one before resumed
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, id = 'm-again-' + tag, p = photo(), reset = path.join(BASE, tag + '.reset'), full = path.join(BASE, tag + '.sick'); leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_SICK: full } }); await working(w); const cli = w.cli();
  w.send(ad.formatChatInput(frameOf(id, [p], { webui_resend_of: old }), id, {}).stdinPayload);
  const held = () => (w.sidecar().queue || []).find((q) => q.msgId === id); await until(held);
  fs.writeFileSync(full, next); fs.writeFileSync(reset, J({ id: next })); await until(() => recordsOf(c).get(id)?.crossed);
  w.send(ad.formatQueueOp({ op: 'steer', id: (held() || {}).id || '-' })); const given = await until(() => w.out.some((r) => r.type === 'input_handover' && r.state === 'handed' && (r.msg_ids || []).includes(id)) && arrived(c, id));
  w.child.kill('SIGKILL'); await w.over(); if (cli) endKnown(cli, 'the CLI of the wrapper that was killed'); await teardown(w);
  const w2 = startWrapper(c, 'sess-2-' + tag, { wrapper, env: { PLACED_SICK: full } }); await w2.up(); await until(() => /handed records at this start: 1 frame/.test(w2.log())); const asked = /1 on the way as the conversation was cleared/.test(w2.log()); await stopWrapper(w2.child); await teardown(w2);
  return { given, asked, there: recordsOf(c, next).has(id), card: await card(c, id, [p]) };
}
async function steeredThere(tag, wrapper) {   // a «Send again» that waits goes along, is handed to the running turn behind the clear, and the program ends before it took it
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, id = 'm-again-' + tag, p = photo(), reset = path.join(BASE, tag + '.reset'); leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset } }); await working(w);
  w.send(ad.formatChatInput(frameOf(id, [p], { webui_resend_of: old }), id, {}).stdinPayload);
  const held = () => (w.sidecar().queue || []).find((q) => q.msgId === id); await until(held);
  fs.writeFileSync(reset, J({ id: next })); await until(() => recordsOf(c, next).has(id));
  w.send(ad.formatQueueOp({ op: 'steer', id: (held() || {}).id || '-' })); const given = await until(() => w.out.some((r) => r.type === 'input_handover' && r.state === 'handed' && (r.msg_ids || []).includes(id)) && arrived(c, id));
  await endCli(w); await teardown(w);
  return { given, here: await card(c, id, [p]), there: await card(c, id, [p], next) };
}
async function killedBetween(tag, wrapper) {   // a clear, and the wrapper is killed where its copy stands; the one that was left is resumed
  const c = conversation(tag), next = uuid(++k), way = 'm-way-' + tag, q = photo(), reset = path.join(BASE, tag + '.reset'), gate = path.join(BASE, tag + '.gate'); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_GATE: gate, PLACED_FILE: next } }); await working(w); const cli = w.cli(); await hand(w, way, q);
  fs.writeFileSync(reset, J({ id: next })); const stood = await until(() => fs.existsSync(gate + '.at'));
  w.child.kill('SIGKILL'); await w.over(); if (cli) endKnown(cli, 'the CLI of the wrapper that was killed'); await teardown(w);
  const left = [c.conv, next].map((conv) => { const r = recordsOf(c, conv).get(way) || {}; return `${r.state}${r.crossed ? ' crossed' : ''}`; });
  const w2 = startWrapper(c, 'sess-2-' + tag); await w2.up(); const judged = await until(() => /handed records at this start: 1 frame/.test(w2.log())), asked = /1 on the way as the conversation was cleared/.test(w2.log()); await stopWrapper(w2.child); await teardown(w2);
  return { stood, left, judged, asked, cards: [await card(c, way, [q]), await card(c, way, [q], next)] };
}
async function ownTurn(tag, wrapper, { quiet = false } = {}) {   // …it runs as a turn of its own when the running one is over, and the program ends before that turn begins (quiet: no line of a clear, that turn's first line names the next conversation)
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, id = 'm-again-' + tag, p = photo(), [reset, over, said] = ['.reset', '.over', '.said'].map((x) => path.join(BASE, tag + x)); leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, STAND_IN_RELEASE_FILE: over, STAND_IN_PROMPT_HOOK_CMD: `while [ ! -e '${said}' ]; do sleep 0.02; done` } });
  fs.writeFileSync(said, '1'); w.send(ad.formatChatInput('TOOL-LONGER- run a slow command', 'm-tool-' + tag).stdinPayload); await until(() => w.out.some((r) => r.type === 'assistant'));
  w.send(ad.formatChatInput(frameOf(id, [p], { webui_resend_of: old }), id, {}).stdinPayload); const waits = await until(() => recordsOf(c).get(id)?.state === 'handed') && !arrived(c, id);
  fs.writeFileSync(reset, J({ id: next, quiet })); await until(() => (quiet ? !fs.existsSync(reset) : recordsOf(c, next).has(id)));
  if (!quiet) fs.unlinkSync(said); fs.writeFileSync(over, '1'); const given = await until(() => arrived(c, id) && (!quiet || w.out.some((r) => r.subtype === 'init' && r.session_id === next)));
  await endCli(w); fs.writeFileSync(said, '1'); await teardown(w);
  return { waits, given, states: [recordsOf(c).get(id)?.state || null, recordsOf(c, next).get(id)?.state || null], here: await card(c, id, [p]), there: await card(c, id, [p], next) };
}
async function pressedIdle(tag, wrapper) {   // «Send again» pressed while nothing runs, and the first line of its turn names the next conversation
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, id = 'm-again-' + tag, p = photo(), reset = path.join(BASE, tag + '.reset'); leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset } });
  w.send(ad.formatChatInput('a first turn', 'm-first-' + tag).stdinPayload); await until(() => w.out.some((r) => r.type === 'result'));
  fs.writeFileSync(reset, J({ id: next, quiet: true })); await until(() => !fs.existsSync(reset));
  w.send(ad.formatChatInput(frameOf(id, [p], { webui_resend_of: old }), id, {}).stdinPayload); const given = await until(() => arrived(c, id) && w.out.some((r) => r.subtype === 'init' && r.session_id === next));
  await endCli(w); await teardown(w);
  return { given, states: [recordsOf(c).get(id)?.state || null, recordsOf(c, next).get(id)?.state || null], old: recordsOf(c).get(old)?.state, there: await card(c, id, [p], next) };
}
async function cameBack(tag, wrapper) {   // the program goes on with another conversation and then with the first one again, a message on its way all the while
  const c = conversation(tag), next = uuid(++k), way = 'm-way-' + tag, q = photo(), reset = path.join(BASE, tag + '.reset'), at = (conv) => recordsOf(c, conv).get(way)?.state || null; c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset } }); await working(w); await hand(w, way, q);
  fs.writeFileSync(reset, J({ id: next })); await until(() => at(c.conv) === 'dismissed'); fs.writeFileSync(reset, J({ id: c.conv })); await until(() => at(next) === 'dismissed');
  const states = [at(c.conv), at(next)]; await endCli(w); await teardown(w);
  return { states, cards: [await card(c, way, [q]), await card(c, way, [q], next)] };
}
async function endsBehind(tag, wrapper) {   // the first one's file takes no write as it is cleared, a finished record of it waits with the open one; then a second clear, with no room for the photo
  const c = conversation(tag), second = uuid(++k), third = uuid(++k), old = 'm-old-' + tag, id = 'm-again-' + tag, p = photo(), reset = path.join(BASE, tag + '.reset'), full = path.join(BASE, tag + '.sick'), at = (conv) => recordsOf(c, conv).get(id) || {}; leave(c, old, p); c.says(second, [FIRST()]); c.says(third, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { wrapper, env: { STAND_IN_RESET_FILE: reset, PLACED_SICK: full } }); await working(w);
  w.send(ad.formatChatInput(frameOf(id, [p], { webui_resend_of: old }), id, {}).stdinPayload); await until(() => at(c.conv).state === 'handed');
  fs.writeFileSync(full, c.conv); fs.writeFileSync(reset, J({ id: second })); await until(() => clears(w) === 1); const before = at(c.conv).state;
  fs.writeFileSync(full, third); fs.writeFileSync(reset, J({ id: third })); await until(() => clears(w) === 2);
  const states = [c.conv, second, third].map((x) => at(x).state || null); await endCli(w); await teardown(w);
  return { before, states };
}
async function noRoomThere(tag, wrapper) {   // a new conversation's first id is said while no picture finds room in its folder
  const n = conversation(tag), way = 'm-way-' + tag, q = photo(), said = path.join(BASE, tag + '.said'), sick = path.join(BASE, tag + '.sick'), own = path.join(n.handed, 'hub-sess-1-' + tag + '.img', SHA(q) + '.jpg');
  const w = startWrapper(n, 'sess-1-' + tag, { wrapper, args: ['--session-id', n.conv], env: { PLACED_SICK: sick, STAND_IN_PROMPT_HOOK_CMD: `while [ ! -e '${said}' ]; do sleep 0.02; done` } });
  await w.up(); w.send(ad.formatChatInput('TOOL-A run a slow command', 'm-tool-' + tag).stdinPayload); await until(() => w.out.some((r) => r.subtype === 'session_state_changed' && r.state === 'running'));
  await hand(w, way, q); const before = fs.existsSync(own); fs.writeFileSync(sick, '1'); fs.writeFileSync(said, '1');
  await until(() => recordsOf(n).has(way) && !fs.existsSync(path.join(n.handed, 'hub-sess-1-' + tag + '.json'))); const stays = fs.existsSync(own), there = !!lies(n, q);
  fs.unlinkSync(sick); await endCli(w); await teardown(w);
  return { before, stays, there, then: await card(n, way, [q]) };
}
async function firstId(tag) {   // a resume whose program answers with another id, and a new conversation whose id is not said yet
  const c = conversation(tag), next = uuid(++k), old = 'm-old-' + tag, p = photo(); leave(c, old, p); c.says(next, [FIRST()]);
  const w = startWrapper(c, 'sess-1-' + tag, { args: ['--resume', c.conv, '--session-id', next] });
  await working(w); await until(() => recordsOf(c, next).has(old)); await endCli(w); await teardown(w);
  const n = conversation(tag + '-new'), way = 'm-way-' + tag, q = photo(), said = path.join(BASE, tag + '.said'), w2 = startWrapper(n, 'sess-2-' + tag, { args: ['--session-id', n.conv], env: { STAND_IN_PROMPT_HOOK_CMD: `while [ ! -e '${said}' ]; do sleep 0.02; done` } });   // its first turn stands before its init until the scene says
  await w2.up(); w2.send(ad.formatChatInput('TOOL-A run a slow command', 'm-tool-' + tag).stdinPayload); await until(() => w2.out.some((r) => r.subtype === 'session_state_changed' && r.state === 'running'));
  await hand(w2, way, q); const before = fs.readdirSync(n.handed).sort(); fs.writeFileSync(said, '1');
  await until(() => recordsOf(n).has(way)); await endCli(w2); await teardown(w2);
  return { moved: await card(c, old, [p], next), before, after: fs.readdirSync(n.handed).sort(), begun: await card(n, way, [q]), conv: n.conv };
}

const settled = (o) => Promise.all(Object.entries(o).map(async ([name, job]) => [name, await job().catch((e) => ({ threw: String((e && e.stack) || e) }))])).then(Object.fromEntries);
// two groups at a time: a scene waits far more than it works
let agedGone = null; const agedIsGone = new Promise((r) => { agedGone = r; });
const [A, C] = await Promise.all([settled(Object.fromEntries(KINDS.map((x) => [x, () => road(x)]))),
  settled({ nolink: () => placed('nolink', W.nolink), nocopy: () => placed('nocopy', W.nocopy), noread: () => placed('noread', W.noread), noreadRed: () => placed('noread-red', W.noreadRed), shared: () => shared('shared'), absent: () => shared('absent', W.absent), two: () => twoWrappers('two'), twoRed: () => twoWrappers('two-red', W.noage),
    cut: () => placed('cut', W.cut), cutRed: () => placed('cut-red', W.cutRed), small: () => pastItsBound('small', W.small), smallAgain: () => pastItsBound('small-again', W.smallAgain), smallNamed: () => pastItsBound('small-named', W.smallNamed) })]);
WD.section('① the roads, ② to ④');
const [B, F] = await Promise.all([settled({ ...Object.fromEntries(KINDS.map((x) => ['red-' + x, () => road(x, { wrapper: W.unnamed, resume: false })])), killed: () => placed('killed', W.killed, { kill: true }), behind: () => placed('behind', W.behind, { kill: true }) }),
  settled({ held: () => heldAgain('held-again'), handedOnly: () => heldAgain('handed-only', W.handedOnly), owes: () => owedOne('owes', W.owes), forgets: () => owedOne('forgets', W.forgets), stays: () => noRoomThere('stays', W.stays), staysNot: () => noRoomThere('stays-not', W.staysNot),
    naming: () => killedBetween('naming', W.naming), untold: () => killedBetween('untold', W.untold), between: () => killedBetween('between', W.between), nextFirst: () => killedBetween('next-first', W.nextFirst), notAgain: () => killedBetween('not-again', W.notAgain), steered: () => steeredThere('steered-there', WRAPPER), unreached: () => steeredThere('unreached', W.unreached) })]);
WD.section('① their reds, ②, ⑤ what waits, what is owed');
const [E, G] = await Promise.all([settled({ aged: () => youngOne('aged', W.aged, until).finally(() => agedGone()), once: () => youngOne('once', W.once, async (f) => { await agedIsGone; await sleep(200); return f(); }),
  clear: () => cleared('clear'), moves: () => cleared('moves', W.moves), uncrossed: () => cleared('uncrossed', W.uncrossed), later: () => laterId('later'), first: () => firstId('first') }),
  settled({ behind: () => photoBehind('photo-behind', W.stays), behindRed: () => photoBehind('goes-anyway', W.goesAnyway), end: () => endOwed('end-owed', W.owes), endRed: () => endOwed('ends-only', W.endsOnly),
  refused: () => endOwed('refused', W.owes, { toTheEnd: true }), refusedRed: () => endOwed('unmarked', W.unmarked, { toTheEnd: true }), endsFirst: () => endOwed('ends-first', W.endsFirst, { toTheEnd: true, resume: false }) })]);
WD.section('③ the second look, ⑤ the clear, what did not come over');
const [I, L] = await Promise.all([settled({ twice: () => clearedTwice('twice', W.owes), twiceRed: () => clearedTwice('last-alone', W.lastAlone), edited: () => editedHeld('edited', W.stays), oldWords: () => editedHeld('old-words', W.oldWords), strips: () => editedHeld('strips', W.strips) }),
  settled({ steered: () => steeredHeld('steered', W.owes), unasked: () => steeredHeld('unasked', W.unasked), own: () => ownTurn('own-turn'), nowhere: () => ownTurn('nowhere', W.nowhere), behind: () => endsBehind('ends-behind', W.picky), onePass: () => endsBehind('one-pass', W.onePass),
  editedSaid: () => editedWithout('edited-said', W.nocopy), quietEdit: () => editedWithout('quiet-edit', W.quietEdit), back: () => cameBack('came-back'), deadEnd: () => cameBack('dead-end', W.deadEnd), begins: () => ownTurn('begins', WRAPPER, { quiet: true }), begun: () => ownTurn('begun', W.begun, { quiet: true }), idle: () => pressedIdle('idle'), copiedOnly: () => pressedIdle('copied-only', W.copiedOnly) })]);
WD.section('⑤ cleared twice, edited, handed over behind the clear');

say('① A PHOTO OF 1.7 MB in a message that never arrived, on each road on which it was gone');
const SAID = { ended: ['the program ended by itself', 'undelivered', 'undelivered'], jumped: ['a message that jumps the line ended the program, the wrapper lived on', 'undelivered', 'undelivered'], terminated: ['Terminate, Restart, a change of account', 'unconfirmed', 'undelivered'],
  machine: ['the machine started anew: wrapper and program gone without a word, the aged files swept', 'unconfirmed', 'undelivered'], paired: ['a paired machine', 'unconfirmed', 'unconfirmed'] };
for (const x of KINDS) {
  const g = A[x], r = B['red-' + x], [name, chip, later] = SAID[x];
  ok(g.handed === true && g.links === 2 && g.left === false && is(g.then, chip, 'whole') && is(g.resumed, later, 'whole') && g.starts === (x === 'jumped' ? 2 : 1), `${name}: opened anew the card stands with its words and its photo («${chip}»), and so behind a Resume («${later}»); one file under two names, the run's own gone`, g);
  ok(r.handed === true && r.links === 0 && r.left === false && is(r.then, chip, 'gone'), `RED: a wrapper whose record does not name the file: the same road, «no longer kept»`, r);
}

say('② THE NAME BEFORE THE RECORD');
ok(B.killed.stood && is(B.killed.card, 'unconfirmed', 'whole') && B.killed.names, 'a wrapper killed right behind the write of its record: what the record names lies there, the card has its photo', B.killed);
ok(B.behind.stood && is(B.behind.card, 'unconfirmed', 'gone') && B.behind.names && !B.behind.whole, 'RED: the name given behind the write: the record names a file that is not there', B.behind);
ok(C.nolink.nlink === 1 && is(C.nolink.card, 'undelivered', 'whole') && !C.nolink.log, 'a folder that takes no link: a copy of its own, and the photo stands', C.nolink);
ok(C.nocopy.nlink === 0 && is(C.nocopy.card, 'undelivered', 'gone') && !C.nocopy.names && C.nocopy.log && C.nocopy.why === '(ENOSPC) and cannot stand in one, for its bound', 'neither link nor copy: the record names nothing, the card says «no longer kept» as before, the journal says why', C.nocopy);
ok(C.noread.nlink === 0 && is(C.noread.card, 'undelivered', 'gone') && !C.noread.names && C.noread.why === '(ENOSPC)', '…and the run\'s own file cannot be read either: the same card, and the journal says that the photo went', C.noread);
ok(is(C.noreadRed.card, 'undelivered', 'gone') && C.noreadRed.why === '', 'RED: a read that failed is told nobody: the photo is out of the record and no line says so', C.noreadRed);
ok(C.cut.nlink === 0 && is(C.cut.card, 'undelivered', 'gone') && !C.cut.names && C.cut.why === '(its kept file could not be found whole)', 'the run\'s own file is cut short: no name, no bytes of it in the record, «no longer kept», and the journal says so', C.cut);
ok(is(C.cutRed.card, 'undelivered', 'another'), 'RED: what is left of it taken for the photo', C.cutRed);

say('③ WHO TAKES IT AWAY');
ok(C.shared.lay && C.shared.states === 'landed,undelivered,landed' && is(C.shared.open, 'undelivered', 'whole') && C.shared.p && !C.shared.q, 'a photo sent twice, one message taken in and one not: it stays for the open one; a photo whose only message was taken in goes with that write', C.shared);
ok(C.absent.states === 'landed,undelivered,landed' && !C.absent.p && is(C.absent.open, 'undelivered', 'gone'), 'RED: a sweep that does not ask the open records takes the photo of the open message', C.absent);
ok(E.aged.dismissed && E.aged.young && E.aged.goes === true, 'a card dismissed while its photo is young: the photo stays, and is looked at again when it is not', E.aged);
ok(E.once.dismissed && E.once.young && E.once.goes === false, 'RED: a wrapper that does not look again leaves it lying', E.once);

const one = (g) => g.first && ['01', '10'].includes(g.named) && g.lie === '0' + g.named && is(g.cards[0], 'undelivered', 'gone') && is(g.cards[1], 'undelivered', g.named === '01' ? 'gone,whole' : 'whole,gone');
ok(one(C.small) && C.small.why, 'past what one conversation may keep the oldest goes, for good, and a message whose own photo went for it names the one that lies there; each card says so, and the journal', C.small);
ok(!one(C.smallAgain) && C.smallAgain.lie[0] === '1', 'RED: the next write gives the one that went its name again: no bound', C.smallAgain);
ok(!one(C.smallNamed) && C.smallNamed.named === '11', 'RED: the record names a photo that went a moment before', C.smallNamed);

say('④ TWO WRAPPERS OF ONE CONVERSATION');
ok(C.two.named && J(C.two.between) === J({ a: 'landed', b: false, lies: true }) && is(C.two.card, 'undelivered', 'whole'), 'one ends as its message was taken in, while the other has named the same photo and not written its record yet: the photo stays, and the other\'s card has it', C.two);
ok(C.twoRed.named && J(C.twoRed.between) === J({ a: 'landed', b: false, lies: false }), 'RED: a sweep that does not ask the age takes the photo away under the other (its next write gives the name again: a kill before that leaves the card without)', C.twoRed);

say('⑤ THE CLEAR');
ok(E.clear.reset && is(E.clear.old.here, 'undelivered', 'whole') && E.clear.old.there === null, 'the words of the old conversation stay with the old one, with their photo, and the new one draws none of them', E.clear);
ok(is(E.clear.way.there, 'unconfirmed', 'whole') && E.clear.way.here === null, 'a message on its way as it was cleared goes along, with its photo, in one of the two alone; no word came of it, so it is «Not confirmed»: the one before may have it', E.clear.way);
ok(E.moves.reset && E.moves.old.there !== null, 'RED: a wrapper that takes every id for the same conversation carries the old words into the new one', E.moves);
ok(E.uncrossed.reset && is(E.uncrossed.way.there, 'undelivered', 'whole'), 'RED: without the mark of the crossing the new transcript\'s silence is taken for a proof («Not delivered»)', E.uncrossed);
ok(is(E.later.old.here, 'undelivered', 'whole') && E.later.old.there === null && is(E.later.way.there, 'undelivered', 'whole') && E.later.way.here === null, 'a program that names another conversation and says no line of a clear: the same', E.later);
ok(is(E.first.moved, 'undelivered', 'whole') && J(E.first.before) === J(['hub-sess-2-first.img', 'hub-sess-2-first.json']) && J(E.first.after) === J([E.first.conv + '.img', E.first.conv + '.json']) && is(E.first.begun, 'undelivered', 'whole'),
  'the FIRST id a program says moves the records with their photos: a resume it answers with another id, and a new conversation whose records lay under the hub\'s own id until then', E.first);
ok(F.held.waits && F.held.back && F.held.there === 'handed' && F.held.here === 'dismissed' && F.held.resent === 'resent' && J(F.held.cards) === J([null, null]), 'a «Send again» that waits here goes along with what was handed; it never ran, its words go back into the box, and neither conversation draws it', F.held);
ok(F.handedOnly.waits && F.handedOnly.back && F.handedOnly.there === null && F.handedOnly.here === 'handed' && is(F.handedOnly.cards[0], 'unconfirmed', 'whole'), 'RED: a clear that takes along what was handed alone: the one before draws a message that is back in the box', F.handedOnly);
ok(F.naming.stood && F.naming.judged && F.naming.asked && J(F.naming.left) === J(['handed crossed', 'undefined']) && is(F.naming.cards[0], 'unconfirmed', 'whole') && F.naming.cards[1] === null, 'the wrapper is killed as it names the photo beside the next conversation: the one that was left has been told of the clear before, and says «Not confirmed» as it is resumed, for the program may have had the message', F.naming);
ok(F.untold.stood && F.untold.judged && J(F.untold.left) === J(['handed', 'undefined']) && is(F.untold.cards[0], 'undelivered', 'whole'), 'RED: told of it behind the photos: it calls the message «Not delivered», with «Send again»', F.untold);
ok(F.between.stood && F.between.judged && F.between.asked && J(F.between.left) === J(['handed crossed', 'handed crossed']) && F.between.cards.every((x) => is(x, 'unconfirmed', 'whole')), '…and where that one\'s file refused the write, it is asked once more, and before the next one\'s: the wrapper is killed between the two, the message stands in both, and both say «Not confirmed»', F.between);
ok(F.nextFirst.stood && J(F.nextFirst.left) === J(['handed', 'handed crossed']) && is(F.nextFirst.cards[0], 'undelivered', 'whole'), 'RED: the next one\'s file first: the one before still does not know of the clear', F.nextFirst);
ok(F.notAgain.stood && F.notAgain.judged && J(F.notAgain.left) === J(['handed', 'handed crossed']) && is(F.notAgain.cards[0], 'undelivered', 'whole'), 'RED: not asked once more: the same', F.notAgain);
ok(F.steered.given && F.steered.here === null && is(F.steered.there, 'undelivered', 'whole'), 'a «Send again» that went along is handed to the running turn behind the clear, and the program ends before it took it: this conversation\'s transcript proves it', F.steered);
ok(F.unreached.given && is(F.unreached.there, 'unconfirmed', 'whole'), 'RED: not said to have reached this conversation: it stays «Not confirmed»', F.unreached);
ok(J(F.owes.during) === J({ there: null, here: 'handed' }) && J(F.owes.after) === J({ there: 'handed', here: 'dismissed' }) && F.owes.photo === 'whole', 'no room on the disk as it is cleared: the message stays where it was; the next write brings it over, with its photo, and ends it in the one before', F.owes);
ok(J(F.forgets.after) === J({ there: 'handed', here: 'handed' }), 'RED: what the file of the one before did not take is forgotten: the message stands in both', F.forgets);
ok(J(G.behind.during) === J({ there: null, here: 'handed', photo: 'here' }) && is(G.behind.card1, 'unconfirmed', 'whole') && J(G.behind.after) === J(G.behind.during) && G.behind.end.here === 'landed' && G.behind.end.there === null && G.behind.there === null && G.behind.here === null,
  'room for the records as it is cleared, and none for the photo: the message stays with the one before, photo and all («Not confirmed»), and that the program took it in is written there', G.behind);
ok(J(G.behindRed.during) === J({ there: 'handed', here: 'dismissed', photo: '' }), 'RED: a message that goes along whatever becomes of its photo: named where it does not lie, and the one name it had is taken away', G.behindRed);
ok(J([G.end.there, G.end.here, G.end.photo.includes('there')]) === J(['handed', 'dismissed', true]) && G.end.cards[0] === null && is(G.end.cards[1], 'unconfirmed', 'whole'), 'the file of the next one took no write, and the program ends with nothing more said: tried once more at the end, it is over', G.end);
ok(G.endRed.there === null && G.endRed.here === 'handed', 'RED: a wrapper that does not try at its end leaves it with the one before', G.endRed);
ok(G.refused.there === null && is(G.refused.cards[0], 'unconfirmed', 'whole') && G.refused.cards[1] === null, 'that file takes none to the end: the message stays with the one before, photo and all, and a resume of that one says «Not confirmed»: the next one may have it', G.refused);
ok(G.refusedRed.there === null && is(G.refusedRed.cards[0], 'undelivered', 'whole'), 'RED: the crossing not marked in the one before: its silence is taken for a proof («Not delivered»)', G.refusedRed);
ok(G.endsFirst.there === null && G.endsFirst.here === 'dismissed' && J(G.endsFirst.cards) === J([null, null]), 'RED: ended in the one before though the next one never took it: it stands nowhere', G.endsFirst);
ok(J(I.twice.states) === J(['dismissed', null, 'handed']) && I.twice.cards[0] === null && is(I.twice.cards[1], 'unconfirmed', 'whole'), 'cleared twice, and the file between takes no write: the message is with the third, with its photo, and ended in the first', I.twice);
ok(J(I.twiceRed.states) === J(['handed', null, 'handed']), 'RED: a wrapper that remembers the last one alone leaves it standing in the first too', I.twiceRed);
ok(I.edited.edited && !I.edited.there && I.edited.says === 'the new words' && I.edited.named, 'a «Send again» that waits at a clear without room for its photo is edited, and the wrapper killed: its record has the new words, and the photo', I.edited);
ok(I.oldWords.edited && I.oldWords.says === 'the old words', 'RED: a merge that keeps what is there keeps the old words', I.oldWords);
ok(I.strips.edited && I.strips.says === 'the new words' && !I.strips.named, 'RED: an edit that looks for the photo beside the new conversation loses it', I.strips);
ok(L.editedSaid.edited && L.editedSaid.pressed === 1 && L.editedSaid.then === 2, 'an edit whose photo got no name beside the records says so in the journal, as the press before it did', L.editedSaid);
ok(L.quietEdit.edited && L.quietEdit.pressed === 1 && L.quietEdit.then === 1, 'RED: an edit that keeps the cause to itself', L.quietEdit);
ok(L.steered.given && L.steered.asked && !L.steered.there && is(L.steered.card, 'unconfirmed', 'whole'), 'a «Send again» that went along is handed over behind the clear, the next one\'s file takes no write, the wrapper is killed: resumed, the one before says «Not confirmed», for the program was given it', L.steered);
ok(L.unasked.given && is(L.unasked.card, 'undelivered', 'whole'), 'RED: the file it still stands open in no longer says that it crossed: «Not delivered», and it can be sent a second time', L.unasked);
ok(L.own.waits && L.own.given && L.own.here === null && is(L.own.there, 'undelivered', 'whole'), 'one that runs as a turn of its own behind the clear, and the program ends before that turn begins: this conversation\'s transcript proves it («Not delivered»)', L.own);
ok(L.nowhere.waits && L.nowhere.given && is(L.nowhere.there, 'unconfirmed', 'whole'), 'RED: not said to have reached this conversation: it stays «Not confirmed», and cannot be sent again', L.nowhere);
ok(L.behind.before === 'handed' && J(L.behind.states) === J(['dismissed', 'handed', null]), 'cleared twice, the second time without room for the photo: the oldest file was written before the one the message stands in, and ends it in the same step', L.behind);
ok(L.onePass.before === 'handed' && J(L.onePass.states) === J(['handed', 'handed', null]), 'RED: each file written once: the message stands in both until the next write', L.onePass);
ok(J(L.back.states) === J(['handed', 'dismissed']) && is(L.back.cards[0], 'unconfirmed', 'whole') && L.back.cards[1] === null, 'the program comes back to the first conversation: the message comes back with it, though that file had ended it at the clear', L.back);
ok(J(L.deadEnd.states) === J(['dismissed', 'dismissed']) && J(L.deadEnd.cards) === J([null, null]), 'RED: an end by a clear that nothing takes the place of: the message stands nowhere', L.deadEnd);
ok(L.begins.waits && L.begins.given && J(L.begins.states) === J(['dismissed', 'handed']) && L.begins.here === null && is(L.begins.there, 'unconfirmed', 'whole'), 'the first line of its own turn names another conversation: it runs in that one, and goes along', L.begins);
ok(L.begun.waits && L.begun.given && J(L.begun.states) === J(['handed', null]), 'RED: a turn that begins is not counted as on its way: the message stays with the one before, whose silence would be taken for a proof', L.begun);
ok(L.idle.given && J(L.idle.states) === J(['dismissed', 'handed']) && L.idle.old === 'resent' && is(L.idle.there, 'unconfirmed', 'whole'), 'the same for one that was pressed while nothing ran', L.idle);
ok(L.copiedOnly.given && J(L.copiedOnly.states) === J(['handed', null]), 'RED: only what had waited is counted: it stays with the one before', L.copiedOnly);
ok(F.stays.before && F.stays.stays && !F.stays.there && is(F.stays.then, 'undelivered', 'whole'), 'a photo that finds no room in the folder of the first id: its old name stays, and the next write brings it over', F.stays);
ok(F.staysNot.before && !F.staysNot.stays && !F.staysNot.there, 'RED: the folder of before is taken away with the only name the photo had beside a record', F.staysNot);

// ══ the hub's side, in process ══
const copyOf = (id, pics) => ({ type: 'user', message: { role: 'user', content: [...pics, { type: 'text', text: words(id) }] }, msgId: id, cliUuid: uuid(60000 + (++k)), _fromWebui: true, webui_copy: true, timestamp: ago(20000), undelivered: true });
const PERSON = { kind: 'human', actBy: null };
/** a live conversation as the door is handed it, its cards drawn from the disk */
function live(c, mm) { const writes = [], sent = []; return { pty: { write: (x) => writes.push(String(x)) }, mode: 'chat', claudeSessionId: c.conv, backendSessionId: c.conv, cwd: c.cwd, _normalizer: mm, _undeliveredActs: true, writes, sent, send: (sid, frame) => { sent.push(JSON.parse(frame).message.content); return { ok: true }; } }; }
const DOOR_SRC = read('src/server/undelivered-door.js'), HR_SRC = read('src/handed-records.js');
{
  const mm = new MessageManager('record-pictures'), id = 'm-above'; mm.convertHistory([copyOf(id, [])]);
  mm.processLive({ type: 'system', subtype: 'vs_cleared', uuid: 'vscleared-x', of: 'x', before: { id: uuid(1), name: null } });
  const s = live({ conv: uuid(2) }, mm), both = (door) => [door.resend(s, 'sess', { by: PERSON, msgId: id, sendUserInput: s.send }), door.dismiss(s, 'sess', { by: PERSON, msgId: id })].map((r) => r.reason || 'ok').join();
  const real = both(DOOR), quiet = s.sent.length + s.writes.length, red = both(M.load('src/server/undelivered-door.js', anchored(DOOR_SRC, "  if (bubble.before) return refused('before-clear');\n", '', 'the door RED above'), 'door-above'));
  ok(real === 'before-clear,before-clear' && quiet === 0 && red !== real && s.sent.length === 1, 'a card above the line of a clear, pressed all the same: both acts are refused by name and nothing goes out; RED: a door that does not ask sends the old words into the new conversation', { real, red, sent: s.sent.length });
}

say('⑥ WHAT THE HUB OPENS');
WD.section('⑥');
{
  const c = conversation('opens'), p = photo(), other = conversation('other'), kept = KC.writeKept(besides(c), p, 'jpg'), ref = (o = {}) => ({ type: 'kept', media_type: 'image/jpeg', bytes: p.length, ...kept, ...o });
  const far = photo(), farRef = { ...KC.writeKept(besides(other), far, 'jpg') }, linked = SHA(Buffer.from('a link')); fs.symlinkSync(path.join(besides(other), KC.nameOf(farRef)), path.join(besides(c), linked + '.jpg'));
  const folder = SHA(Buffer.from('a folder')); fs.mkdirSync(path.join(besides(c), folder + '.jpg'));
  const FORMS = { good: ref(), 'another length': ref({ bytes: p.length - 1 }), 'another conversation\'s photo': ref({ ...farRef, bytes: far.length }), 'a link out of the folder': ref({ sha: linked, bytes: far.length }), 'a folder': ref({ sha: folder }), 'a path for a name': ref({ sha: '../' + other.conv + '.img/' + farRef.sha }), 'a file of its own choice': ref({ file: other.conv + '.img/' + KC.nameOf(farRef) }), 'no name (an older wrapper)': { type: 'kept', media_type: 'image/jpeg', bytes: 5000000, gone: true } };
  const inline = { type: 'base64', media_type: 'image/jpeg', data: 'aGVsbG8=' };
  const texts = Object.fromEntries([...Object.entries(FORMS), ['inline (an older wrapper)', inline]].map(([n, r]) => ['f:' + n, leave(c, 'f:' + n, null, { ref: r })]));
  const warned = [], was = console.warn; console.warn = (...a) => warned.push(a.join(' '));
  const seen = async (mod) => { await mod.warm([c.conv], { dir: c.buffers }); return Object.fromEntries(mod.drawnFor(mod.recordsFor([c.conv], { dir: c.buffers })).map(({ rec }) => { const s = rec.message.content[0].source; return [rec.msgId.slice(2), s.type === 'base64' ? s.data.length : s.late ? 'late' : 'gone']; })); };
  const got = await seen(HANDED), follows = await seen(M.load('src/handed-records.js', anchored(HR_SRC, '      const at = path.join(dir, p.name), st = await fsp.lstat(at), stamp = `${st.ino}:${st.size}:${st.mtimeMs}`;', '      const at = await fsp.realpath(path.join(dir, p.name)), st = await fsp.lstat(at), stamp = `${st.ino}:${st.size}:${st.mtimeMs}`;', 'the reader RED link'), 'reader-link')); console.warn = was;
  const whole = p.toString('base64').length;
  ok(got.good === whole && got['inline (an older wrapper)'] === 8 && Object.entries(got).every(([n, x]) => ['good', 'inline (an older wrapper)'].includes(n) || x === 'gone') && Object.keys(got).length === 9, 'the photo by its name and length, an older wrapper\'s inline one as it is; every other form is «no longer kept», and none opens a file outside the record\'s own folder', got);
  ok(warned.some((x) => /in a form that is not the wrapper's: refused/.test(x)) && follows['a link out of the folder'] === far.toString('base64').length, 'a form that is not ours is refused by name; RED: a reader that follows a link draws another conversation\'s photo', { warned, link: follows['a link out of the folder'] });
  // an older wrapper's records behind a write of the new one: the same bytes
  const w = startWrapper(c, 'sess-1-opens'); await working(w); await hand(w, 'm-new-opens', p); await endCli(w); await teardown(w);
  const now = recordsOf(c);
  ok(Object.entries(texts).every(([id, copy]) => now.get(id)?.copy === copy) && now.get('m-new-opens')?.state === 'undelivered', 'the records of an older wrapper stay as they are, byte for byte, behind a write of the new one', { ids: [...now.keys()] });
}

{   // the folder itself, how often a file is read, and how much of it memory holds
  const c = conversation('folder'), other = conversation('folder-other'), p = photo(); leave(other, 'm-other', p); leave(c, 'm-far', null, { ref: { type: 'kept', media_type: 'image/jpeg', bytes: p.length, sha: SHA(p), ext: 'jpg' } });
  fs.symlinkSync(besides(other), besides(c));
  const first = async (mod, x) => { await mod.warm([x.conv], { dir: x.buffers }); return mod.drawnFor(mod.recordsFor([x.conv], { dir: x.buffers })).map(({ rec }) => { const s = rec.message.content[0].source; return s.type === 'base64' ? s.data.length : s.late ? 'late' : 'gone'; }); };
  const was = console.warn; console.warn = () => { };
  const m = conversation('many'), q = photo(), r = { type: 'kept', media_type: 'image/jpeg', bytes: q.length, ...KC.writeKept(besides(m), q, 'jpg') }; for (let i = 0; i < 20; i++) leave(m, 'm-many-' + i, null, { ref: r });
  const real = await first(HANDED, c), red = await first(M.load('src/handed-records.js', anchored(HR_SRC, '      await folder;\n', '', 'the reader RED folder'), 'reader-folder'), c);
  ok(J(real) === J(['late']) && J(red) === J([p.toString('base64').length]), 'a folder that is a link is not the record\'s own: nothing of it is read, and it is not said to be gone; RED: a reader that does not ask draws another conversation\'s photo', { real, red });
  let reads = 0; const counted = { ...fs.promises, readFile: (f, o) => { if (String(f).endsWith('.jpg')) reads++; return fs.promises.readFile(f, o); } };
  await HANDED.warm([m.conv], { dir: m.buffers, fsp: counted }); const all = await first(HANDED, m);
  ok(reads === 1 && all.length === 20 && all.every((n) => n === q.toString('base64').length), 'one photo that twenty records name is read once, and held once', { reads, all });
  const bound = M.load('src/handed-records.js', anchored(HR_SRC, 'const PICTURES_MAX = KC.CAP_BYTES;', 'const PICTURES_MAX = 2000000;', 'a small bound'), 'reader-bound'), b = conversation('bound');   // (two photos of 1.7 MB)
  for (const x of ['old', 'new']) leave(b, 'm-bound-' + x, photo());
  const held = await first(bound, b); console.warn = was;
  ok(J(held) === J(['late', q.toString('base64').length]), 'past what memory may hold a photo is not read: the newest message has its own', held);
  const lots = async (mod, tag) => { const [x, y] = ['x', 'y'].map((n) => { const v = conversation(`lots-${n}-${tag}`); leave(v, 'm-' + n, photo()); return v; }), now = (v) => mod.drawnFor(mod.recordsFor([v.conv], { dir: v.buffers })).map(({ rec }) => rec.message.content[0].source).map((s) => (s.type === 'base64' ? 'whole' : s.late ? 'late' : 'gone')).join(); await mod.warm([x.conv], { dir: x.buffers }); await mod.warm([y.conv], { dir: y.buffers }); const behind = [now(x), now(y)]; await mod.warm([x.conv], { dir: x.buffers }); return [...behind, now(x), now(y)].join(); };
  const several = await lots(bound, 'real'), all2 = await lots(M.load('src/handed-records.js', anchored(anchored(HR_SRC, 'const PICTURES_MAX = KC.CAP_BYTES;', 'const PICTURES_MAX = 2000000;', 'a small bound'), 'boundPictures(file); looks.delete(file);', 'looks.delete(file);', 'the reader RED all'), 'reader-all'), 'red');
  ok(several === 'late,whole,whole,late' && all2 === 'whole,whole,whole,whole', 'two conversations past it: the one read longest ago gives its photo up, never as if it were gone, and has it again at its next read; RED: no bound over several', { several, all: all2 });
}

say('⑦ A PHOTO THAT COULD NOT BE READ JUST NOW');
WD.section('⑦');
{
  const c = conversation('late'), id = 'm-late', p = photo(); leave(c, id, p);
  const was = console.warn; console.warn = () => { };
  const sick = { ...fs.promises, lstat: async () => { throw Object.assign(new Error('the disk does not answer'), { code: 'EIO' }); } }, slow = { ...fs.promises, lstat: () => new Promise(() => { }) };
  const drawn = async (fsp, boundMs) => { await SS.warmSessionJsonlAsync(c.conv, c.cwd, { handedDir: c.buffers }); HANDED._cache.clear(); await HANDED.warm([c.conv], { dir: c.buffers, fsp, ...(boundMs ? { boundMs } : {}) }); return manager(c, c.conv); };
  const says = (mm) => mm.messages.find((m) => m.webuiMsgId === id).content.filter((b) => b.type === 'image').map((b) => (b.late ? 'late' : b.gone ? 'gone' : b.data === p.toString('base64') ? 'whole' : 'another')).join();
  const a = await drawn(sick), s = live(c, a), edits = []; a._emit = (o) => edits.push(o);
  const first = says(a);
  await DOOR.lookAgain(s, { dir: c.buffers });   // behind an attach: the disk answers again
  ok(first === 'late' && says(a) === 'whole' && edits.length === 1 && edits[0].op === 'edit' && a.latePictures().length === 0, 'a disk that does not answer: the card says «could not be read just now», never «no longer kept»; the look behind an attach brings the photo into the card, by one edit to every page', { first, then: says(a), edits: edits.map((e) => e.op) });
  const b = await drawn(sick), t = live(c, b), r1 = DOOR.resend(t, 'sess', { by: PERSON, msgId: id, sendUserInput: t.send, dir: c.buffers }), r2 = DOOR.resend(t, 'sess', { by: PERSON, msgId: id, sendUserInput: t.send, dir: c.buffers }), sent1 = await r1;
  ok(sent1.ok === true && sent1.pictures === 0 && r2.reason === 'pending' && t.sent.length === 1 && t.sent[0].map((x) => x.type).join() === 'image,text' && t.sent[0][0].source.data === p.toString('base64'), 'Send again on it reads it once more first: it goes WITH the photo, once', { sent1, r2, n: t.sent.length });
  fs.renameSync(besides(c), besides(c) + '-away'); fs.symlinkSync(path.basename(besides(c)), besides(c));   // a folder that answers with an error (it names itself)
  const d = await drawn(sick), u = live(c, d), no = await DOOR.resend(u, 'sess', { by: PERSON, msgId: id, sendUserInput: u.send, dir: c.buffers }), again = await DOOR.resend(u, 'sess', { by: PERSON, msgId: id, sendUserInput: u.send, dir: c.buffers });
  const blind = M.load('src/server/undelivered-door.js', anchored(DOOR_SRC, '  if (late()) {', '  if (false) {', 'the door RED blind'), 'door-blind'), v = live(c, await drawn(sick)), red = await blind.resend(v, 'sess', { by: PERSON, msgId: id, sendUserInput: v.send, dir: c.buffers });
  ok(no.reason === 'picture-unread' && again.reason === 'picture-unread' && u.sent.length === 0 && says(d) === 'late', 'it cannot be read still: nothing is sent, the answer says so, and the card can be pressed again', { no, again, sent: u.sent.length });
  ok(red.ok === true && v.sent.length === 1 && v.sent[0].map((x) => x.type).join() === 'text', 'RED: a door that does not look sends the words without the photo, as if it were gone', { red, n: v.sent.length });
  fs.unlinkSync(besides(c)); const e = await drawn(sick); await DOOR.lookAgain(live(c, e), { dir: c.buffers });
  ok(says(e) === 'gone' && e.latePictures().length === 0, 'a photo that is found to be gone is said to be gone', { says: says(e) });
  fs.renameSync(besides(c) + '-away', besides(c));
  const f = await drawn(slow, 200); console.warn = was;
  ok(says(f) === 'late' && f.messages.some((m) => J(m.content).includes(words(id))), 'a disk that does not come back: past the look\'s bound the words are drawn, the photo late', { says: says(f) });
}
{   // the card's id and the mark of the list it stands in: the message's own, and neither walks over a photo (they are made on the hub's loop)
  const { MessageWindow } = require(path.join(ROOT, 'src/message-window.js')), VL = require(path.join(ROOT, 'src/view-list.js')), first = copyOf('m-id', []), of = (source) => ({ ...first, message: { role: 'user', content: [{ type: 'image', source }, { type: 'text', text: words('m-id') }] } });
  const both = [of({ type: 'kept', media_type: 'image/jpeg', bytes: 1700000, gone: true, late: true }), of({ type: 'base64', media_type: 'image/jpeg', data: photo().toString('base64') })], hashKey = MessageWindow.hashKey; let walked = 0;
  const ids = (Manager) => { walked = 0; MessageWindow.hashKey = (s) => { walked = Math.max(walked, s.length); return hashKey(s); }; try { return [new Set(both.map((r) => { const mm = new Manager('record-pictures'); mm.convertHistory([r]); return mm.messages.find((m) => m.webuiMsgId === 'm-id').id; })).size, walked > 1e6]; } finally { MessageWindow.hashKey = hashKey; } };
  const marks = (mod) => { walked = 0; const hash = (s) => { walked = Math.max(walked, s.length); return SHA(Buffer.from(s)).slice(0, 16); }; return [new Set(both.map((rec) => mod.markOf(mod.viewList({ id: 'v', conv: 'c', start: { ino: 1, dev: 1, byte: 0 }, head: { head: 'h', len: 1 }, recs: [{ j: 0, rec }] }), hash))).size, walked > 1e6]; };
  const real = [ids(MessageManager), marks(VL)], red = [ids(M.load('src/message-manager.js', anchored(read('src/message-manager.js'), "    if (raw && raw.webui_copy && (raw.undelivered || raw.unconfirmed) && raw.msgId) return MessageWindow.hashKey('undelivered:' + raw.msgId);\n", '', 'the normalizer RED key'), 'mm-key').MessageManager), marks(M.load('src/view-list.js', anchored(read('src/view-list.js'), 'hash(drawn(rec))', 'hash(JSON.stringify(rec))', 'the list RED mark'), 'list-mark'))];
  ok(J(real) === J([[1, false], [2, false]]) && J(red) === J([[2, true], [2, true]]), 'one card has one id, whether its photo could be read or not, a list with it whole has another mark than one with it late, and neither is made of the photo\'s bytes; RED each: the id and the mark of before', { real, red });
  const WS = read('src/ws-handler.js'), SRV = read('server.js'), line = WS.slice(WS.indexOf('session._undeliveredActs = !!(')).split('\n')[1] || '', load = SRV.indexOf("require('./src/server/undelivered-door.js');"), end = SRV.indexOf("// the start steps' early loads end here");
  ok(line.trim().startsWith("require('./server/undelivered-door.js').lookAgain(session).catch(() => { });") && load > 0 && load < end, 'the look behind an attach stands beside what the page is told of the two acts, by a module that is loaded before the hub listens', { line: line.trim().slice(0, 90), load, end });
}
{   // above the line of a clear · a disk that hangs · how long a look may take
  const was = console.warn; console.warn = () => { };
  const c = conversation('late-above'), id = 'm-late-above', p = photo(), next = uuid(++k), sick = { ...fs.promises, lstat: async () => { throw Object.assign(new Error('the disk does not answer'), { code: 'EIO' }); } }; leave(c, id, p);
  const says = (mm) => mm.messages.find((m) => m.webuiMsgId === id).content.filter((b) => b.type === 'image').map((b) => (b.late ? 'late' : b.gone ? 'gone' : 'whole')).join();
  const above = async (Manager) => {
    await SS.warmSessionJsonlAsync(c.conv, c.cwd, { handedDir: c.buffers }); HANDED._cache.clear(); await HANDED.warm([c.conv], { dir: c.buffers, fsp: sick });
    const mm = manager(c, c.conv, {}, Manager), before = says(mm); mm.processLive({ type: 'system', subtype: 'vs_cleared', uuid: 'vscleared-' + next, of: next, before: { id: c.conv, name: null } });
    await DOOR.lookAgain(live({ ...c, conv: next }, mm), { dir: c.buffers }); return [before, says(mm)].join();
  };
  const real = await above(MessageManager), red = await above(M.load('src/message-manager.js', anchored(read('src/message-manager.js'), ".filter((k) => this.messageIndex.get(this.userMessageIds.get(k))?.beforeClear !== true)", '', 'the normalizer RED above'), 'mm-above').MessageManager);
  ok(real === 'late,late' && red === 'late,gone', 'a card above the line of a clear is not asked about in the new conversation: its photo stays «could not be read just now»; RED: asked there all the same, it is said to be gone while it lies with the one before', { real, red });
  const hung = { ...fs.promises, lstat: (f) => (String(f).includes('.img') ? new Promise(() => { }) : fs.promises.lstat(f)) };
  const seen = async (mod, tag, waits) => { const h = conversation('hangs-' + tag), has = (x) => mod.recordsFor([h.conv], { dir: h.buffers }).has(x), ask = (boundMs) => mod.warm([h.conv], { dir: h.buffers, fsp: hung, boundMs }); leave(h, 'm-a', photo()); await ask(60); await until(() => has('m-a')); leave(h, 'm-b', photo()); const second = ask(500); await (waits ? until(() => has('m-b')) : second); return [has('m-a'), has('m-b')].join(); };
  const kept = seen(HANDED, 'real', true), held = await seen(M.load('src/handed-records.js', anchored(HR_SRC, '      return got;\n    }).catch(() => null).finally(', '      return look(file, fsp).then(() => got);   // MUTANT: the pictures are part of the records\' read\n    }).catch(() => null).finally(', 'the reader RED held'), 'reader-held'), 'red');
  const free = await kept; console.warn = was;
  ok(free === 'true,true' && held === 'true,false', 'a disk that hangs in a photo holds the photo alone: a record written since is read; RED: one read for both, and the new message is not seen as long as it hangs', { free, held });
  const asked = [], again = HANDED.again; HANDED.again = async (ids, msgId, o) => { asked.push(o.boundMs || null); return undefined; };
  const mm = new MessageManager('record-pictures'), late = { type: 'image', source: { type: 'kept', media_type: 'image/jpeg', bytes: 5, gone: true, late: true } }; mm.convertHistory([copyOf('m-slow', [late])]); const s = live(c, mm);
  await DOOR.lookAgain(s); const press = await DOOR.resend(s, 'sess', { by: PERSON, msgId: 'm-slow', sendUserInput: s.send }); HANDED.again = again;
  ok(J(asked) === J([30000, null]) && press.reason === 'picture-unread', 'nobody waits for the look behind an attach: a slow disk has half a minute there, a press has the two seconds of any read', { asked, press });
}

for (const r of copiesCensus(M.files, M.dir, ROOT, { minCopies: 55, label: 'B-3a40 ' })) ok(r.pass, r.name + (r.pass ? '' : ' — ' + r.detail));
say(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
