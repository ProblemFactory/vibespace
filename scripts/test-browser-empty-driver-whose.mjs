#!/usr/bin/env node
// test-browser-empty-driver-whose.mjs — WHOSE BROWSER IT IS, AND WHAT A PERSON DOES, where a driver lives and has no browser (row B-a756; lane bl-fleet; split from
// test-browser-empty-driver, for each half to stay quick). The stand-in driver and the hub over it: scripts/lib/empty-driver-world.mjs, with what was seen and what is proven.
//   ⑥ whose it is: a browser under another program's name, one that left its parent, somebody else's on the folder
//   ⑦ a person: who drives, who pressed Stop meanwhile (before the hub is told, before the second run, between the two tries of a start), who pressed Restart
//   ⑧ a Restart: allowed on an empty driver, refused on one that starts or that answers
//   ⑩ after a restart of the machine: the record stands, its driver and its browser are gone, and their numbers are another program's
//   RED beside each, by a changed copy of the line it stands on.
// Run: node scripts/test-browser-empty-driver-whose.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { BFX, BORN, DIRARG, DRV, EV, K, OPEN, SID, WAIT, alive, at, copyOf, endBrowser, finish, gate, goesDark, hub, lap, launched, lockOf, logs, names, ok, program, runs, since, sleep } from './lib/empty-driver-world.mjs';

// ── ⑥ ──
lap('⑥ whose browser it is');
/** the agent's tool says «exited early» of a driver whose browser stands: it is asked for by parentage */
const other = async (Kmod, tag, { name = 'own-kernel', mute = true, apart = false } = {}) => { const w = hub(Kmod, tag); at.name = name; at.apart = apart; await w.agent(OPEN); const d1 = w.drv(), b = d1.browser; at.mute = mute; const au = await w.door('/api/agent/browser/audit', { profile: w.id(), verb: 'snapshot', ok: false, earlyExit: '1' });
  const out = { empty: au.empty, driver: runs(d1), browser: alive(b), marked: !!w.rec().empty }; w.end(); return out; };
const E1 = await other(K, 'another name'), e1 = await other(copyOf('no-parentage', [["if (row.chrome.length) return 'browser';", '']]), 'another name, red');
ok(E1.empty.taken === false && E1.empty.why === 'browser' && E1.driver && E1.browser && !E1.marked, 'a browser that is another program than Chrome stands behind its driver: the driver is not empty, and neither is touched', E1); ok(e1.empty.taken === true && !e1.driver, 'RED, its children not asked: a driver with a living browser is ended', e1);
const APART = { name: 'chrome', mute: false, apart: true }, E2 = await other(K, 'its own word', APART), e2 = await other(copyOf('word-not-asked', [["if (i.browser === true) return 'browser';", '']]), 'its own word, red', APART);
ok(E2.empty.why === 'browser' && E2.driver && E2.browser, 'a browser that is no child of the driver: the driver\'s own word that it has one is enough', E2); ok(e2.empty.taken === true && !e2.driver, 'RED, its word not asked: it is ended', e2);
/** somebody else's browser takes the folder while ours comes up */
const stranger = async (Kmod, tag) => { const w = hub(Kmod, tag, { folder: true }); let c = null;
  at.lateLock = async (dir) => { if (c) return; c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e9)', '--', DIRARG + dir], { argv0: 'chrome', stdio: 'ignore', env: { PATH: process.env.PATH } }); BORN.add(c.pid, 'somebody else\'s browser'); fs.symlinkSync(`${os.hostname()}-${c.pid}`, path.join(dir, 'SingletonLock')); };
  const r = await w.agent(OPEN), out = { refused: r.refused || null, stranger: alive(c.pid), lock: lockOf(w.dir) === c.pid, drivers: launched }; w.end(); return out; };
const E3 = await stranger(K, 'a stranger'); ok(E3.refused === 'profile_locked' && E3.stranger && E3.lock && E3.drivers === 1, 'somebody else\'s browser took the folder meanwhile: refused by name, no second start, and it and its lock stay', E3);

// ── ⑦ ──
lap('⑦ a person meanwhile');
const driven = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = await goesDark(w), r = await w.agent(['snapshot'], { between: async () => { w.kk.takeover({ browserKey: w.key, profileId: null, viewerId: 'v1', sessionId: SID }); } }); const out = { empty: r.empty, stands: runs(d1), drivers: launched }; w.end(); return out; };
const F1 = await driven(K, 'driven'), f1 = await driven(copyOf('driver-not-asked', [["if (heldByPerson(p)) return no('driven');", ''], ["if (heldByPerson(p)) return 'driven';", '']]), 'driven, red');
ok(!!F1.empty && F1.empty.taken === false && F1.empty.why === 'driven' && F1.stands, 'a person holds this browser: its driver is left to them', F1); ok(!f1.stands, 'RED, not asked who drives: it is ended under their hands', f1);
const pressed = async (Kmod, tag, what) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = await goesDark(w), r = await w.agent(['snapshot'], { between: async () => { d1.dark = false; w.pressed = await w.press(what); } }); const out = { press: w.pressed.status, refused: r.refused || null, empty: r.empty || null, ok: r.ok === true, gone: !runs(d1), drivers: launched }; w.end(); return out; };
const FORGETS = [['const pressedSince = (id, at) => { const t = pressed.get(id) || 0; return t > at && t <= now(); };', 'const pressedSince = () => false;']], F2 = await pressed(K, 'a Stop meanwhile', 'stop'), f2 = await pressed(copyOf('forgets-the-press', FORGETS), 'a Stop meanwhile, red', 'stop');
ok(F2.press === 200 && F2.empty && F2.empty.why === 'pressed' && F2.gone && F2.drivers === 1, 'a person pressed Stop while the command was on its way: it is not run again, nothing is opened, and the agent is told whose press it was', F2); ok(f2.press === 200 && f2.ok && f2.drivers === 2, 'RED, the press forgotten: the browser they closed opens again', f2);
const between2 = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); await goesDark(w); let press = null; const r = await w.agent(['snapshot'], { meanwhile: async () => { press = await w.press('stop'); } }), out = { press: press && press.status, refused: r.refused || null, said: String(r.said || ''), drivers: launched }; w.end(); return out; };
const F4 = await between2(K, 'a Stop before the second run'); ok(F4.press === 200 && F4.refused === 'browser_stopped' && F4.said.includes('the user closed this browser') && F4.drivers === 1, '…and between the driver\'s end and the second run: that one is refused by name', F4);
/** between the two tries of a start the record is not live: a Stop finds nothing to end there */
const twoTries = async (Kmod, tag) => { const w = hub(Kmod, tag); at.dark = (n) => n === 1; let press = null, state = null; at.early = async () => { for (let i = 0; i < 2000 && w.rec().state !== 'failed'; i++) await sleep(1); state = w.rec().state; press = w.press('stop'); };
  const r = await w.agent(OPEN), p = await press, out = { formed: state === 'failed' && !!p && p.status === 200, refused: r.refused || null, ok: r.ok === true, drivers: launched, left: [...DRV.values()].filter(runs).length, record: w.rec().state, by: w.rec().stoppedBy || null }; w.end(); return out; };
const F5 = await twoTries(K, 'a Stop between two tries'), f5 = await twoTries(copyOf('forgets-it-there', FORGETS), 'a Stop between two tries, red');
ok(F5.formed && F5.refused === 'browser_stopped' && F5.drivers === 1 && F5.left === 0 && F5.record === 'stopped' && F5.by === 'user', 'a person pressed Stop between the two tries of a start: there is no second one', F5); ok(f5.formed && f5.ok && f5.drivers === 2, 'RED, the press forgotten: the second try opens what they stopped', f5);
const F3 = await pressed(K, 'a Restart meanwhile', 'restart'); ok(F3.press === 200 && F3.ok && F3.drivers === 2, 'a person pressed Restart: the command runs on the new one', F3);
const underWay = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = await goesDark(w); let press = null; const r = await w.agent(['snapshot'], { between: async () => { d1.dark = false; press = w.press('restart'); await sleep(0); } }), p = await press, out = { press: p.status, ok: r.ok === true, empty: r.empty || null, drivers: launched }; w.end(); return out; };
const F6 = await underWay(K, 'a Restart under way'), f6 = await underWay(copyOf('a-closing', [['&& act && !forAgain) pressed.set(', '&& act) pressed.set(']]), 'a Restart under way, red');
ok(F6.press === 200 && F6.ok && F6.drivers === 2, '…and while that Restart is still ending the old one: it waits, and runs', F6); ok(!f6.ok && f6.empty && f6.empty.why === 'pressed', 'RED, its stop taken for a closing: the agent is told that the user closed it', f6);
const resumed = async (Kmod, tag) => { const w = hub(Kmod, tag, { keeps: true }); await w.agent(OPEN); w.store().noteTabs(w.key, [{ url: 'https://example.com/', active: true }]); const d1 = await goesDark(w); let back = null; const r = await w.agent(['snapshot'], { between: async () => { d1.dark = false; await w.press('stop'); const x = await w.press('resume'); back = x.status === 200 || x.code || x.error; } }), out = { back, empty: r.empty || null, runs: !!w.drv() && !!w.drv().browser }; w.end(); w.store().shutdown(); return out; };
const F7 = await resumed(K, 'a Stop and a Resume'), f7 = await resumed(copyOf('stays-closed', [["if (actor === 'user' && e00) pressed.delete(e00.profileId);", '']]), 'a Stop and a Resume, red');
ok(F7.back === true && F7.runs && F7.empty && F7.empty.why === 'browser', 'a person pressed Stop and then Resume: a command that was on its way is not told that they closed it', F7); ok(f7.back === true && f7.empty && f7.empty.why === 'pressed', 'RED, the Resume not asked: it is told so', f7);

// ── ⑧ ──
lap('⑧ a Restart');
const restart = async (Kmod, tag, { dark = true, mute = false, person = false } = {}) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = w.drv(); if (dark) await goesDark(w); if (person) w.kk.takeover({ browserKey: w.key, profileId: null, viewerId: 'v1', sessionId: SID }); at.mute = mute; const r = await w.door('/api/agent/browser/restart', {}); at.mute = false; const gone = !runs(d1), next = dark && !person ? await w.agent(['snapshot']) : null, out = { status: r.status, code: r.code || null, gone, next: next && next.ok === true, drivers: launched }; w.end(); return out; };
const NOTEMPTY = ['empty = await emptyNow(rec, p);', 'empty = false;'], G1 = await restart(K, 'on an empty one'), g1 = await restart(copyOf('unasked', [NOTEMPTY]), 'on an empty one, red');
ok(G1.status === 200 && G1.gone && G1.next && G1.drivers === 2, 'the agent\'s own Restart of a driver with no browser: allowed, it is ended, and the next command has a new one', G1); ok(g1.status !== 200 && g1.code === 'browser_answering' && !g1.gone, 'RED, not asked for: refused as «answering», which was the row', g1);
const G2 = await restart(K, 'by its children', { mute: true }); ok(G2.status === 200 && G2.gone, 'a driver that says nothing of its browser: its children and its folder\'s lock say it', G2);
const G3 = await restart(K, 'on a healthy one', { dark: false }); ok(G3.status !== 200 && !G3.gone, 'one that has its browser is not empty: judged by its pages, as before', G3);
/** the driver says nothing of its browser and has no child; its folder's lock names somebody */
const folder = async (Kmod, tag, { names: its = true } = {}) => { const w = hub(Kmod, tag, { folder: true }); await w.agent(OPEN); const d1 = await goesDark(w), c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e9)', '--', ...(its ? [DIRARG + w.dir] : [])], { argv0: 'chrome', stdio: 'ignore', env: { PATH: process.env.PATH } }); BORN.add(c.pid, 'who the lock names'); fs.symlinkSync(`${os.hostname()}-${c.pid}`, path.join(w.dir, 'SingletonLock'));
  at.mute = true; const r = await w.door('/api/agent/browser/restart', {}); at.mute = false; const out = { status: r.status, code: r.code || null, driver: runs(d1), holder: alive(c.pid) }; w.end(); return out; };
const G6 = await folder(K, 'one that left its parent'), g6 = await folder(copyOf('lock-not-asked', [["return h === undefined ? 'unread' : h ? 'browser' : 'none';", "return h === undefined ? 'unread' : 'none';"]]), 'one that left its parent, red');
ok(G6.status !== 200 && G6.driver && G6.holder, 'a browser that left its parent and still holds the folder is a browser: refused as before, neither is touched', G6); ok(g6.status === 200 && !g6.driver, 'RED, the folder not asked: its driver is ended', g6);
const PROOF = ['return B.userDataDirsOf(c.v, [dir]).some((d) => B.sameDir(d, dir) || !d.startsWith(\'/\')) ? { pid, starttime } : null;', 'return { pid, starttime };'], NOTITS = { names: false }, G6b = await folder(K, 'a number that is another\'s', NOTITS), g6b = await folder(copyOf('number-believed', [PROOF]), 'a number that is another\'s, red', NOTITS);
ok(G6b.status === 200 && !G6b.driver && G6b.holder, 'a lock whose number is another program\'s by now holds nothing: the restart is allowed, and that program goes on', G6b); ok(g6b.status !== 200 && g6b.driver, 'RED, the number believed: refused', g6b);
const G7 = await restart(K, 'under a person', { person: true }), g7 = await restart(copyOf('windows-only', [['const heldByPerson = (p) => userDrivesAnyWindowOf(p.id) ||', 'const heldByPerson = (p) => userDrivesAnyWindowOf(p.id) &&']]), 'under a person, red', { person: true });
ok(G7.status !== 200 && G7.code === 'take_over_first' && !G7.gone, 'a person drives the conversation\'s own browser: the agent\'s Restart is refused by name, empty or not', G7); ok(g7.status === 200 && g7.gone, 'RED, only the windows of a shared browser asked: it is ended under their hands', g7);
const starts = async (Kmod, tag) => { const w = hub(Kmod, tag); const g = gate(); at.opening = g.p; const p = w.agent(OPEN); for (let i = 0; i < 400 && !w.drv(); i++) await sleep(5); const r = await w.door('/api/agent/browser/restart', {}), d = w.drv(); g.open(); const first = await p, out = { formed: !!d, status: r.status, stands: runs(d), ok: first.ok === true, drivers: launched }; w.end(); return out; };
const G4 = await starts(K, 'on one that starts'); ok(G4.formed && G4.status !== 200 && G4.stands && G4.ok && G4.drivers === 1, 'one whose browser is still coming up: refused, nothing is ended, and the start goes on to its end', G4);
const shown = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); await goesDark(w); await w.agent(['snapshot'], { between: async () => { w.kk.takeover({ browserKey: w.key, profileId: null, viewerId: 'v1', sessionId: SID }); } });
  const f = w.kk.factFor(BFX.sessionFactsOf(w.session)), out = { stuck: f.stuck || null, words: BFX.browserFactWords(f) }; w.kk.handback({ browserKey: w.key, profileId: null, viewerId: 'v1', sessionId: SID }); const n = EV.length, r = await w.agent(['snapshot']); out.after = { ok: r.ok === true, again: r.again === true, met: since(n).filter((e) => e.ask && e.of === 1).length, drivers: launched }; w.end(); return out; };
const G5 = await shown(K, 'what is shown'), g5 = await shown(copyOf('not-shown', [["if (r && r.empty && r.state === 'ready') stuck =", "if (false) stuck ="]]), 'what is shown, red');
ok(!!G5.stuck && G5.stuck.why === 'empty' && G5.words.stuck === 'browser did not start' && G5.words.tooltip.includes('This browser did not start — Restart'), 'an empty driver that was left to a person is said on every surface that prints the browser\'s fact, with the way out', G5); ok(G5.after.ok && !G5.after.again && G5.after.met === 0 && G5.after.drivers === 2, '…and once they hand it back, the next command does not meet it again: it is taken away first', G5.after); ok(g5.stuck === null, 'RED, not on the fact: no surface says it', g5);

const pairsAsked = async (env) => { const w = hub(K, 'the display'); await w.agent(OPEN); w.rec().display = { ...(w.rec().display || {}), env }; const r = await w.door('/api/agent/browser/resolve', { handle: '', argv: ['snapshot'], wrapper: true }), has = (r.env || []).filter((kv) => /^(DISPLAY|WAYLAND_DISPLAY|XAUTHORITY|OTHER)=/.test(kv)); w.end(); return has; };
const G9 = await pairsAsked({ DISPLAY: '', WAYLAND_DISPLAY: '', OTHER: 'x' }), g9 = await pairsAsked({}); ok(JSON.stringify(G9) === JSON.stringify(['DISPLAY=', 'WAYLAND_DISPLAY=']) && g9.length === 0, 'the agent\'s command is handed the display its browser was started with, those names alone, and none where the start named none', { G9, g9 });

// ── ⑩ ──
lap('⑩ the machine was started anew: the record stands, its driver and its browser are gone');
/** as a restart of the machine leaves it (主开发 r18535): nobody closed anything, the folder keeps its lock, a hub comes up over the record, and the numbers are another program's by now */
const anew = async (Kmod, tag, act, { dark = () => false } = {}) => {
  const a = hub(Kmod, `${tag}, before`, { folder: true }), first = await a.agent(OPEN), d1 = a.drv(); a.end(); await endBrowser(d1); const gone = new Promise((r) => { d1.c.once('exit', r); }); d1.c.kill('SIGKILL'); await gone;
  const other = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e9)'], { argv0: 'chrome', stdio: 'ignore', env: { PATH: process.env.PATH } }); BORN.add(other.pid, 'who has the numbers now'); fs.symlinkSync(`${os.hostname()}-${other.pid}`, path.join(a.dir, 'SingletonLock'));
  const w = hub(Kmod, tag, { after: a, closeWait: { ...WAIT, boundMs: 600 } }), id = w.id() /* read first: it loads the records */, rec = (w.kk._reg().browsers || {})[id] || {}, stood = rec.state, was = rec.pid; rec.pid = other.pid; if (rec.browser) rec.browser.pid = other.pid; at.dark = dark; logs.length = 0;
  const r = await act(w), out = { formed: first.ok === true && stood === 'ready' && was === d1.pid, status: r.status || null, code: r.code || r.refused || null, ok: r.ok === true, other: alive(other.pid), drivers: launched }; const next = await w.agent(['snapshot']); out.next = next.ok === true; w.end(); return out; };
const asksRestart = (w) => w.door('/api/agent/browser/restart', {}), asksOpen = (w) => w.agent(OPEN);
const I1 = await anew(K, 'a Restart of it', asksRestart), i1 = await anew(copyOf('gone-not-asked', [["if (l === 'gone' || l === 'recycled') return 'gone';", '']]), 'a Restart of it, red', asksRestart);
ok(I1.formed && I1.status === 200 && I1.other && I1.drivers === 1 && I1.next, 'the agent\'s own Restart is allowed, for nobody is there who could answer; the program that has the numbers goes on, and the next command has a new browser', I1); ok(i1.formed && i1.status !== 200 && i1.code === 'browser_answering', 'RED, not asked: refused as «answering», and nobody is there', i1);
const I2 = await anew(K, 'a first start that ends', asksOpen, { dark: (n) => n === 2 });
ok(I2.formed && I2.ok && I2.drivers === 3 && I2.other, 'a command on it starts a new one, and where that one ended as it started once more; the program that has the numbers goes on', I2);

finish(13);
