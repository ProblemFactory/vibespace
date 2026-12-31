#!/usr/bin/env node
// test-mount-park-start-road — B-edbe's start road (lane bl-scratch, 主开发 r7242; the owner's ask of 12-01: «a mount that wedges is
// parked and then never tried again»): A CONVERSATION IS NEVER STARTED IN THE BARE FOLDER OF A PARKED STORAGE. Split from
// test-mount-park-tries by 主开发 r10627 (lane nl-mounts, row B-a391's third unit) for the fast bound — its legs unchanged, the only legs
// there that bundled the page. FAST, in-process: the REAL cwd-wait verdict over a stand-in manager; the REAL session-lifecycle (an esbuild
// bundle, its imports stubbed) on the stand-in hub of layout-dup-world.
//   (s1) src/server/cwd-wait.js refuses a PARKED storage whether its folder stands or not; (s2) ws-create's ONE send carries the parked
//   mark; (s3) the REAL page says the door's own sentence where the person started, with the row's door
// Each with its RED, a copy through anchored(). Run: node scripts/test-mount-park-start-road.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, tick, S, T, DOC, hub, loadHandler, pageOn, loadLifecycle } from './layout-dup-world.mjs';

const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('mount-park-start-road', REPO);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

console.log('(s1)–(s3) the start road: a conversation is never started in the bare folder of a parked storage');
{
  const NEXT = Date.UTC(2026, 11, 1, 10, 7, 0), MP = '/srv/vs-park/od';
  const mgr = { parkedAt: (p) => (p === MP || String(p).startsWith(MP + '/')) ? { id: 'od', name: 'OneDrive', mp: MP, n: 2, nextAt: NEXT, trying: false, stopped: null } : null, shadowedBy: () => null, pathOf: () => MP };
  const CWSRC = read('src/server/cwd-wait.js');
  const judge = (CW) => { CW.register({ mounts: mgr }); const w = CW.verdict(MP + '/proj', { missing: false }); return { w, words: w ? CW.downWords(MP + '/proj', w) : '' }; };
  const live = judge(require(path.join(REPO, 'src/server/cwd-wait.js')));
  const DOOR = require(path.join(REPO, 'src/mount-door.js'));
  ok(live.w && live.w.why === 'mount_down' && live.w.parked && live.w.parked.at === NEXT && live.words.startsWith(DOOR.parkedSentence('OneDrive', { nextAt: NEXT })),
    `(s1) the folder STANDS (a bare directory) and its storage is parked: refused — mount_down, the parked mark, the door's own sentence («${live.words}»)`);
  const NOPARK = anchored(CWSRC, "  const pk = parkedOf(cwd);\n  if (pk) return { why: 'mount_down', root: pk.mp || null, name: String(pk.name || ''), parked: { at: Number(pk.nextAt) || 0, trying: !!pk.trying, stopped: pk.stopped || null } };\n", '', 'the parked storage refused');
  const red = judge(require(MC.write('src/server/cwd-wait.js', NOPARK, 'no-park')));
  ok(red.w === null, `RED (the release's verdict, in a copy): ${JSON.stringify(red.w)} — the conversation starts in the bare folder`);
  // (s2) ws-create's ONE send carries the mark (a pin of the send, its plant checked)
  const WS = read('src/ws-create.js'), SEND = /code: w\.why, cwd, waitsFor: w\.name, \.\.\.\(w\.held \? \{ held: true \} : \{\}\), \.\.\.\(w\.parked \? \{ parked: w\.parked \} : \{\}\), message: w\.why === 'vault_locked' \? CW\.lockedWords\(cwd, w\) : CW\.downWords\(cwd, w\)/;
  const planted = anchored(WS, '...(w.parked ? { parked: w.parked } : {}), ', '', 'the parked mark sent');
  ok(SEND.test(WS) && !SEND.test(planted), '(s2) ws-create\'s refusal send carries the parked mark beside the door\'s words; RED (the release\'s send, in a copy): the pin goes red');
  // (s3) THE PAGE (the REAL session-lifecycle on the stand-in hub): the door's sentence where the person started it, with the row's door
  const toasts = [];
  globalThis.__edbeToast = (tag) => (m, o = {}) => { toasts.push({ tag, m: String(m), o }); return { remove() {} }; };
  const SRC = read('src/lib/session-lifecycle.js');
  const seamed = (src, tag) => loadLifecycle(anchored(src, 'showToast(', `globalThis.__edbeToast(${JSON.stringify(tag)})(`, tag, { count: 'any' }));
  const page = (install) => {
    const H = hub(loadHandler(), DOC({ 'desk-v': [] }), { alive: [S, T] });
    const P = pageOn(H, install, 'desk-v', { attachMs: 60000 });
    class Life {} install(Life);
    for (const k of ['resumeSession', 'createSession', '_openMountsAt', '_windowPending', '_snapshotWinBounds', '_seatAgain', '_placeCarried', '_reopenWin', '_reopenedAs', '_attachInRow', '_closeSecondView', '_markResume', '_closeFenced', '_fenceSays', '_winIs', '_pendingResumeWin', '_respawnAfterExit']) if (Life.prototype[k]) P.app[k] = Life.prototype[k].bind(P.app);
    Object.assign(P.app, { isMobile: false, _getBackendSessionDefaults: () => ({}), _viewIntoWindow: () => null });
    P.app.sidebar.getSessionConfig = () => ({}); P.app.sidebar._getSessionTasks = () => [];
    P.creates = [];
    P.app.ws.request = (m, cb, o = {}) => { if (m && m.type === 'create') P.creates.push({ m, cb, o }); return () => {}; };
    return P;
  };
  const refuse = async (inst, tag) => {
    const P = page(inst);
    P.app.resumeSession('fade0000-0000-4000-8000-00000000edbe', MP + '/proj', 'Conv on OneDrive', { backend: 'claude', backendSessionId: 'fade0000-0000-4000-8000-00000000edbe' });
    await tick(20);
    const c = P.creates[0];
    if (!c) return null;
    c.cb({ type: 'error', reqId: c.m.reqId, code: 'mount_down', cwd: c.m.cwd, waitsFor: 'OneDrive', parked: { at: NEXT, trying: false, stopped: null }, message: live.words });
    await tick(5);
    return toasts.find((x) => x.tag === tag && x.o && x.o.type === 'error') || null;
  };
  const SPY = anchored(SRC, "parkedWords({ ...msg.parked, name: msg.waitsFor || '' }, t)", "parkedWords({ ...msg.parked, name: msg.waitsFor || '' }, (k, p) => { (globalThis.__edbeParams = globalThis.__edbeParams || []).push(p || {}); return t(k, p); })", 'the words\' params seen');   // the cure (r7301 S7): the name handed, never an unfilled «{name}»
  const t = await refuse(await seamed(SPY, 'edbe-live'), 'edbe-live');
  // the rig's t() hands the dictionary form back unfilled: the key itself proves the sentence chosen
  ok((globalThis.__edbeParams || []).some((p) => p.name === 'OneDrive') && t && /^“(?:OneDrive|\{name\})” is reconnecting by itself \(its listing kept hanging\) — the next try is at .+; press Connect on its row to try now\.$/.test(t.m) && t.o.action && t.o.action.label === 'Show in Remote',
    `(s3) where the person started it: «${t && t.m}», with the row's door «${t && t.o.action && t.o.action.label}»`);
  const NOWORDS = anchored(SRC, "msg.code === 'mount_down' && msg.parked ? parkedWords({ ...msg.parked, name: msg.waitsFor || '' }, t)\n          : ", '', 'the parked words');
  const tr = await refuse(await seamed(NOWORDS, 'edbe-red'), 'edbe-red');
  ok(tr && !/reconnecting by itself/.test(tr.m) && /not mounted right now/.test(tr.m), `RED (the page without the parked words, in a copy): «${tr && tr.m}»`);
}

report();
