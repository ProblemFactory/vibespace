#!/usr/bin/env node
// THE RELAY CLIENT THIS INSTANCE CANNOT PROVE ITS OWN IS TOLD ONCE, AND THE NOTICE GOES BY ITSELF (row B-81ac, 主开发 r13964 / r13967 /
// r14022 / r14027; its scenes moved here from test-frp-own-run ⑫ by r14027 V7).
// Fast, in-process: the REAL plugin (src/plugins/frp.js create(h)) over a hand-made host in a temp folder and a stand-in For-you store;
// each relay client a STAND-IN — a link named frpc to a shell waiting in a builtin read on this suite's own FIFO — started by this suite
// and ended BY ITS IDENTITY (scripts/lib/ends-by-identity.mjs endId), never by a bare number; no relay, no net. The plugin's minute
// look runs every LOOK_MS here and its looks are counted; WANT_MS (15 min) is passed by the clock, never waited for; every wait waits for
// ONE FACT under the one named bound WAIT_MS, and the leg judges that fact.
//  ① THE NOTICE: five publishes of two forwards meet the unproven client — ONE notice (its key, openCap 500, the words by code),
//     standing; gone at the client's end and at a person's take-over; For you held unread: nothing filed, ONE waiter however many asks
//     and looks (r14027 V5), filed at the read; the vault locked: nothing filed; another instance's client: not this cause.
//     REDS: the release's publish (no notice); a waiter a judge
//  ② ACROSS A HUB RESTART (r14022): a notice the record still holds, no forward asking after the start — the start counts as one ask
//     and the notice goes past WANT_MS; the vault locked at the start: a locked minute counts nothing (the bound from the open).
//     REDS: the start that judges nothing (it stands for good); the locked minutes counted (closed at the open)
//  ③ NOT READ IS NEVER «UNPROVEN» (r14027 V3): a hub with no process folder whose own client's birth is read off the loop — the judge
//     attends that read first: the client is this instance's own (the last life's notice closed, none filed about it); a read that
//     answers «unknown» judges nothing. RED: the judge that does not attend (a notice filed about this instance's own client)
//  ④ THE WORDS (r14027 V6): with no start read, the detail names only the road that exists (no take-over: the page needs the start);
//     with the start, the take-over door; every sentence in both tables. RED: the first form's detail
// Run: node scripts/test-frp-unproven-notice.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { endId, idOf } from './lib/ends-by-identity.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const WAIT_MS = 5000;   // THE ONE BOUND: every wait below waits for one fact under it, and its leg judges that fact
const LOOK_MS = 20;   // the plugin's minute look, here
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn) => { const t0 = Date.now(); while (Date.now() - t0 < WAIT_MS) { if (fn()) return true; await sleep(10); } return fn() === true; };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'frp-unproven-notice-'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const RT = require(path.join(REPO, 'src/relay-token.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/plugins/frp.js'), 'utf8');
const M = mutantCopies('frp-unproven-notice', REPO);
const SHELL = ['/usr/bin/dash', '/bin/dash', '/usr/bin/bash', '/bin/bash'].find((p) => fs.existsSync(p));   // never a multicall binary under another name
const BIN = path.join(T, 'bin'); fs.mkdirSync(BIN); fs.symlinkSync(SHELL, path.join(BIN, 'frpc'));   // the stand-in client
const HOLD = path.join(T, 'hold.fifo'); execFileSync('mkfifo', [HOLD], { stdio: 'ignore' });   // a FIFO no one writes: its open waits
const kids = [];   // the identity of every stand-in this suite started
const client = async (conf) => { const c = spawn(path.join(BIN, 'frpc'), ['-c', 'read x < "$1"', 'frpc', HOLD, conf], { stdio: 'ignore' }); await new Promise((r) => c.once('spawn', r)); const id = idOf(c.pid); kids.push(id); return { pid: c.pid, id }; };
const endKids = () => { for (const id of kids) endId(id, 'SIGKILL'); };
process.on('exit', endKids);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { endKids(); try { fs.rmSync(T, { recursive: true, force: true }); } catch { } process.exit(sig === 'SIGINT' ? 130 : 143); });
const alive = (pid) => { const st = PI.statOf(pid); return !!st && st[0] !== 'Z'; };
const KEY = ['k', 'x'.repeat(30)].join('');   // a relay token built at run time
const TEXT_KEY = 'Public addresses are not being updated: a relay client this instance cannot prove its own is running';
const hostOf = (tag, rec) => { const dir = path.join(T, 'frp-' + tag); fs.mkdirSync(dir, { recursive: true }); return { dir, dataDir: path.join(T, 'data-' + tag), sealedDir: path.join(T, 'sealed-' + tag), vault: null, opts: {}, settings: () => ({ serverAddr: '127.0.0.1', serverPort: 9 }), writeSettings() { }, probeProto: async () => 'http', peek: () => rec, rec: () => rec, save() { }, notify() { } }; };
const fyOf = ({ held = false } = {}) => {   // the For-you store's verbs the plugin uses (the alert door's: add with openCap, get, setStatus, the hold)
  const fy = { items: new Map(), adds: [], held, waiting: [], n: 0 };
  Object.assign(fy, {
    add: (sk, o) => { if (fy.held) throw Object.assign(new Error('the list is held'), { code: 'todos-unread' }); fy.adds.push({ sk, ...o }); const it = { id: 'fy-' + (++fy.n), status: 'open', ...o }; fy.items.set(it.id, it); return it; },
    get: (id) => fy.items.get(id) || null,
    setStatus: (id, st, by) => { const it = fy.items.get(id); if (it) { it.status = st; it.by = by; } },
    isHeldUnread: () => fy.held,
    whenRead: (fn) => { fy.waiting.push(fn); },
    read: () => { fy.held = false; for (const fn of fy.waiting.splice(0)) fn(); },
  });
  return fy;
};
const FRP = require(path.join(REPO, 'src/plugins/frp.js'));
const SI = global.setInterval, held = [], tick = { n: 0 };
global.setInterval = (fn, ms, ...a) => { if (ms !== 60e3) return SI(fn, ms, ...a); const t = SI((...x) => { tick.n++; fn(...x); }, LOOK_MS, ...a); held.push(t); return t; };
const looks = async (k = 2) => { const n0 = tick.n; await until(() => tick.n >= n0 + k); return tick.n - n0; };
const quiet = () => { for (const t of held.splice(0)) clearInterval(t); };   // a scene over: its minute look ends with it
const dn0 = Date.now; let skew = 0;
try {
  console.log('① the notice: one, standing, gone by itself; For you held: one waiter');
  // a client of this home whose run record names its pid with no birth: unproven
  const scene = async (FRPm, tag, { heldFy = false, vaultLocked = false, other = false } = {}) => {
    const rec = { enabled: true, config: vaultLocked ? { tokenSealed: true } : { token: KEY } };
    const h = hostOf(tag, rec), fy = fyOf({ held: heldFy });
    h.opts = { forYou: () => fy };
    if (vaultLocked) h.vault = () => ({ state: () => 'locked', secretGet: () => ({ ok: false, code: 'key-unreadable:vault_locked' }) });
    const v = FRPm.create(h);
    const c = await client(path.join(h.dir, 'frpc.toml')); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(c.pid));
    rec.frpcRun = other ? { pid: 999999, at: Date.now() - 3600e3, start: 1 } : { pid: c.pid, at: Date.now() };
    const codes = [];
    for (const name of ['pf-a', 'pf-b', 'pf-a', 'pf-b', 'pf-a']) { try { await v.publish(name, 4100, { proto: 'tcp' }); codes.push('published'); } catch (e) { codes.push(e && e.code); } }
    return { v, h, fy, rec, pid: c.pid, id: c.id, codes };
  };
  const filedOnce = (o) => o.codes.every((c) => c === 'relay_run_unproven') && o.fy.adds.length === 1 && o.fy.adds[0].itemKey === 'relay-run-unproven' && o.fy.adds[0].openCap === 500
    && !!o.fy.adds[0].i18n && !!o.fy.adds[0].i18n.text && o.fy.adds[0].i18n.text.key === TEXT_KEY && !!o.rec.relayUnprovenSaid && o.rec.relayUnprovenSaid.pid === o.pid;
  const doneOf = (o) => (o.fy.items.get('fy-1') || {}).status === 'done';
  const A = await scene(FRP, 'end');
  const filedA = (await until(() => A.fy.adds.length >= 1)) && filedOnce(A), stA = A.v.status();
  endId(A.id, 'SIGTERM');   // the client's end
  const goneA = (await until(() => !alive(A.pid))) && (await until(() => doneOf(A)));
  ok(filedA && stA.unproven === true && stA.heldElsewhere === true && goneA && (A.fy.items.get('fy-1') || {}).by === 'frp' && !A.rec.relayUnprovenSaid && A.fy.adds.length === 1,
    `five publishes of two forwards meet the unproven client (${A.codes.join(' ')}) — ONE notice (its key, openCap 500, the words by code), standing; the status says unproven; the client's end resolves it by itself`, { codes: A.codes, adds: A.fy.adds.length, unproven: stA.unproven, goneA });
  quiet();
  const B = await scene(FRP, 'take'), filedB = (await until(() => B.fy.adds.length >= 1)) && filedOnce(B);
  B.v.canStart = () => null; B.v.start = () => ({ starting: true });   // only the press decides here
  let took = 'took'; try { await B.v.takeOver({ pid: B.pid, start: PI.starttimeOf(B.pid), press: true }); } catch (e) { took = e && e.code; }
  const goneB = (await until(() => !alive(B.pid))) && (await until(() => doneOf(B)));
  ok(filedB && took === 'took' && goneB && B.fy.adds.length === 1 && !B.rec.relayUnprovenSaid,
    `a person's take-over (${took}) ends the cause — the notice filed once before it resolves by itself, nothing filed again`, { took, filedB, goneB, adds: B.fy.adds.length });
  quiet();
  const H = await scene(FRP, 'held', { heldFy: true });
  const n1 = await looks(3), waitersH = H.fy.waiting.length, addsHeld = H.fy.adds.length;
  H.fy.read();
  const filedH = (await until(() => H.fy.adds.length === 1)) && !!H.rec.relayUnprovenSaid && H.rec.relayUnprovenSaid.pid === H.pid;
  ok(addsHeld === 0 && n1 >= 3 && waitersH === 1 && filedH,
    `For you held unread — nothing filed and nothing marked told (${addsHeld}); five asks and ${n1} looks leave ONE waiter (${waitersH}, r14027 V5); at its read the notice is filed`, { addsHeld, n1, waitersH, filedH });
  quiet();
  const ONE_WAITER = "      if (ut && typeof ut.isHeldUnread === 'function' && ut.isHeldUnread() && typeof ut.whenRead === 'function') { if (!unprovenWaiting) { unprovenWaiting = true; ut.whenRead(() => { unprovenWaiting = false; judgeAttended(); }, \"the relay's unproven notice\"); } return; }   // r14027 V5: ONE waiter while held\n";
  const Hr = await scene(M.load('src/plugins/frp.js', anchored(SRC, ONE_WAITER, "      if (ut && typeof ut.isHeldUnread === 'function' && ut.isHeldUnread() && typeof ut.whenRead === 'function') { ut.whenRead(() => judgeAttended(), \"the relay's unproven notice\"); return; }   /* RED: a waiter a judge */\n", 'one waiter while held'), 'waiter-a-judge'), 'held-red', { heldFy: true });
  await looks(3);
  ok(Hr.fy.waiting.length > 1, `RED (a waiter a judge, the first form) — ${Hr.fy.waiting.length} waiters for one held list; the leg above is red on it`);
  quiet();
  const V = await scene(FRP, 'vault', { vaultLocked: true });
  await sleep(3 * LOOK_MS);   // a publish refused by the vault arms no look: nothing comes
  ok(V.codes.every((c) => c === 'vault_locked') && V.fy.adds.length === 0 && !V.rec.relayUnprovenSaid,
    `the vault locked judges nothing — every publish is refused by the vault (${V.codes[0]}), no notice filed (the vault's own speaks)`, { codes: V.codes, adds: V.fy.adds.length });
  quiet();
  const O = await scene(FRP, 'other', { other: true });
  const stO = O.v.status();
  ok(O.codes.every((c) => c === 'relay_held_elsewhere') && O.fy.adds.length === 0 && stO.unproven === false && stO.heldElsewhere === true,
    'ANOTHER instance\'s client (its run record names another pid) is not this cause — no notice, the status says held elsewhere, not unproven', { codes: O.codes, unproven: stO.unproven });
  quiet();
  const Rn = await scene(M.load('src/plugins/frp.js', anchored(SRC, "        if (heldElsewhere()) { const refusal = heldRefusal(); if (refusal.code === 'relay_run_unproven') noteUnprovenAsk(); throw refusal; }", "        if (heldElsewhere()) throw heldRefusal();   /* RED: the release */", 'the publish says the unproven cause'), 'rel-notice'), 'red');
  await sleep(3 * LOOK_MS);   // the release's publish arms no look: nothing comes
  ok(Rn.codes.every((c) => c === 'relay_run_unproven') && Rn.fy.adds.length === 0, `RED (the release's publish) — the same five refusals and NO notice: nobody is told; the notice leg above is red on it`, { adds: Rn.fy.adds.length });
  quiet();

  console.log('② across a hub restart: the start judges a standing notice; a locked minute counts nothing');
  Date.now = () => dn0() + skew;   // WANT_MS passed by the clock
  const restart = async (FRPm, tag, { locked = false } = {}) => {
    const vst = { s: locked ? 'locked' : 'unlocked' };
    const rec = { enabled: false, config: locked ? { tokenSealed: true } : { token: KEY } };   // the addresses turned off: nothing to start
    const h = hostOf(tag, rec), fy = fyOf();
    h.opts = { forYou: () => fy };
    if (locked) h.vault = () => ({ state: () => vst.s, secretGet: () => ({ ok: true, value: Buffer.from(KEY) }) });
    const c = await client(path.join(h.dir, 'frpc.toml')); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(c.pid));
    rec.frpcRun = { pid: c.pid, at: Date.now() };   // the same unproven client, alive across the hub's restart
    const it = fy.add('frp', { origin: 'plugin', itemKey: 'relay-run-unproven', text: 'the last life\'s notice' });
    rec.relayUnprovenSaid = { pid: c.pid, itemId: it.id, at: Date.now() - 60e3 };
    const v = FRPm.create(h); v.install = async () => ({}); v.start = () => ({ starting: true });   // nothing installed or started here
    v.bootReplay();
    return { fy, rec, vst, open: () => (fy.items.get(it.id) || {}).status === 'open', item: () => fy.items.get(it.id) || {} };
  };
  const S1 = await restart(FRP, 'boot');
  const k1 = await looks(), stands1 = S1.open() && !!S1.rec.relayUnprovenSaid;
  skew = 16 * 60e3; const gone1 = await until(() => !S1.open());
  ok(k1 >= 2 && stands1 && gone1 && S1.item().status === 'done' && S1.item().by === 'frp' && !S1.rec.relayUnprovenSaid && S1.fy.adds.length === 1,
    `a notice standing across a hub restart, no forward asking after it — the start counts as one ask (it stands inside the bound: ${stands1}) and past WANT_MS it goes by itself (${S1.item().status})`, { k1, stands1, gone1, adds: S1.fy.adds.length });
  skew = 0; quiet();
  const HOOK = "        try { if (h.peek().relayUnprovenSaid) { unprovenAskAt = Date.now(); unprovenTicking(true); judgeAttended(); } } catch (e) { console.warn('[plugins] frp: the standing unproven notice was not judged at the start:', e && e.message); }\n";
  const S1r = await restart(M.load('src/plugins/frp.js', anchored(SRC, HOOK, '', 'the start judges a standing notice'), 'no-start-judge'), 'boot-red');
  skew = 16 * 60e3; await sleep(3 * LOOK_MS);   // the first form's start arms no look: nothing comes
  ok(S1r.open() && !!S1r.rec.relayUnprovenSaid, 'RED (the first form: the start judges nothing) — past the bound the notice still stands, for good; the leg above is red on it');
  skew = 0; quiet();
  const S2 = await restart(FRP, 'boot-locked', { locked: true });
  skew = 16 * 60e3; const k2 = await looks(), keptLocked = S2.open();   // locked past the bound
  S2.vst.s = 'unlocked'; const k3 = await looks(), keptOpen = S2.open();   // open: the bound counts from the open
  skew = 32 * 60e3; const gone2 = await until(() => !S2.open());
  ok(k2 >= 2 && k3 >= 2 && keptLocked && keptOpen && gone2 && S2.item().status === 'done' && S2.fy.adds.length === 1,
    `the vault locked at the start (as after every start) — locked past the bound it stands (${keptLocked}); at the open it still stands, its bound counted from the open (${keptOpen}); past WANT_MS after the open it goes`, { k2, k3, keptLocked, keptOpen, gone2 });
  skew = 0; quiet();
  const LOCKED = "      if (frpCfg().vaultLocked) { if (unprovenAskAt > 0 && h.peek().relayUnprovenSaid) unprovenAskAt = Date.now(); return; }\n";
  const S2r = await restart(M.load('src/plugins/frp.js', anchored(SRC, LOCKED, "      if (frpCfg().vaultLocked) return;   /* RED: the locked minutes counted */\n", 'a locked minute counts nothing'), 'locked-counted'), 'boot-locked-red', { locked: true });
  skew = 16 * 60e3; await looks(); S2r.vst.s = 'unlocked'; const closedAtOpen = await until(() => !S2r.open());
  ok(closedAtOpen, 'RED (the locked minutes counted against the bound) — the notice is closed at the open though nothing could ask while locked (the sweep\'s next ask files it again: a flap); the leg above is red on it');
  skew = 0; quiet(); Date.now = dn0;

  console.log('③ not read is never «unproven»: the judge attends the read of its own run');
  const hp0 = PI.hasProc, tv0 = PI.tokenVerdicts;
  try {
    const own = async (FRPm, tag, answer) => {   // a hub with no process folder: its own client's birth read off the loop, answering late
      PI.hasProc = () => false; PI.tokenVerdicts = async (list) => { await sleep(3 * LOOK_MS); return list.map(() => answer); };
      const rec = { enabled: false, config: { token: KEY } };
      const h = hostOf(tag, rec), fy = fyOf();
      h.opts = { forYou: () => fy };
      const c = await client(path.join(h.dir, 'frpc.toml')); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(c.pid));
      rec.frpcRun = { pid: c.pid, at: Date.now(), start: 'birth-token-of-this-run', bootId: 'boot-1' };   // THIS instance's own run, its birth recorded
      const it = fy.add('frp', { origin: 'plugin', itemKey: 'relay-run-unproven', text: 'the last life\'s notice' });
      rec.relayUnprovenSaid = { pid: 999998, itemId: it.id, at: Date.now() - 60e3 };   // about a client the last life could not prove: gone now
      const v = FRPm.create(h); v.install = async () => ({}); v.start = () => ({ starting: true });
      v.bootReplay();
      return { fy, rec, open: () => (fy.items.get(it.id) || {}).status === 'open' };
    };
    const U1 = await own(FRP, 'own-same', 'same');
    const closed1 = await until(() => !U1.open()); await looks(2);
    ok(closed1 && U1.fy.adds.length === 1 && !U1.rec.relayUnprovenSaid,
      `the read lands «same»: the client in the pid file is this instance's own — the last life's notice closed, NO notice filed about this instance's own client (${U1.fy.adds.length} item)`, { closed1, adds: U1.fy.adds.length });
    quiet();
    const U2 = await own(FRP, 'own-unknown', 'unknown');
    const k4 = await looks(4);
    ok(k4 >= 4 && U2.open() && U2.fy.adds.length === 1 && !!U2.rec.relayUnprovenSaid && U2.rec.relayUnprovenSaid.pid === 999998,
      `the read answers «unknown»: ${k4} looks judge nothing — nothing closed, nothing filed (not read is never «unproven»)`, { k4, open: U2.open(), adds: U2.fy.adds.length });
    quiet();
    const ATTEND = "    function judgeAttended() { Promise.resolve().then(() => attendRead()).then(() => judgeUnproven(), () => judgeUnproven()).catch((e) => console.warn('[plugins] frp: the unproven notice was not judged:', e && e.message)); }\n";
    const UNREAD = "      { const r = ownRunNow(); if (r && verdictOf(r.pid, r.start, r.boot) === 'unknown') return; }\n";
    const NotAttended = M.load('src/plugins/frp.js', anchored(anchored(SRC, ATTEND, "    function judgeAttended() { try { judgeUnproven(); } catch { } }   /* RED: not attended */\n", 'the judge attends the read'), UNREAD, '', 'an unknown verdict judges nothing'), 'not-attended');
    const U1r = await own(NotAttended, 'own-red', 'same');
    const filedAboutOwn = await until(() => U1r.fy.adds.length === 2);
    ok(filedAboutOwn && !!U1r.rec.relayUnprovenSaid && U1r.rec.relayUnprovenSaid.pid !== 999998, `RED (the judge that does not attend the read) — this instance's OWN client, its birth not read yet, taken for one it cannot prove: a notice filed about itself (${U1r.fy.adds.length} items); the legs above are red on it`);
    quiet();
  } finally { PI.hasProc = hp0; PI.tokenVerdicts = tv0; }

  console.log('④ the words: the detail without a start names only the road that exists');
  const a1 = RT.unprovenAlertOf({ pid: 4242 }), a2 = RT.unprovenAlertOf({ pid: 4242, since: Date.parse('2026-12-01T10:00:00Z') });
  const noStartOk = (a) => a.detail.includes('offers no take-over for it') === true && a.detail.includes('› Take it over') === false && a.i18n.detail[0].key === RT.UNPROVEN_DETAIL_NO_SINCE && a.detail.includes('process 4242') === true;
  const withStartOk = (a) => a.detail.includes('Take it over in Plugins › Public URLs (frp) › Take it over') === true && a.detail.includes('2026-12-01 10:00Z') === true && a.i18n.detail[0].key === RT.UNPROVEN_DETAIL;
  const ZH = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), JA = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const tabled = [RT.UNPROVEN_TEXT, RT.UNPROVEN_DETAIL, RT.UNPROVEN_DETAIL_NO_SINCE].every((k) => ZH.includes(`"${k}":`) === true && JA.includes(`"${k}":`) === true);
  ok(noStartOk(a1) && withStartOk(a2) && tabled && a1.text === TEXT_KEY && /pf-|tcp:|https?:/.test(a1.detail + a2.detail) === false,
    'r14027 V6: with no start read, the detail names only the road there (ending the process; the page offers a take-over only with the start); with the start, the take-over door; every sentence in both tables; no forward, no address', { noStart: a1.detail, withStart: a2.detail.slice(-120), tabled });
  ok(noStartOk({ ...a1, detail: a1.detail.replace('Its start could not be read either, so Plugins › Public URLs (frp) offers no take-over for it: end that process on this machine.', 'Take it over in Plugins › Public URLs (frp) › Take it over, or end that process on this machine.') }) === false,
    'RED (the first form: the take-over door named where the page offers none) — the leg above is red on it');
} finally {
  global.setInterval = SI; Date.now = dn0; quiet();
  endKids();
  fs.rmSync(T, { recursive: true, force: true });
}
report();
