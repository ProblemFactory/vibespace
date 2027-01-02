#!/usr/bin/env node
// THE IN-PROCESS EXECUTOR (row B-98ea unit 1, lane A, lane hub-loop-stalls; 主开发 r6913 / r6995) over stand-ins of the keeper, the
// dialog watch, the link engine and the browser route's bracket (each records what it was asked):
//   ① THE ROW IS JUDGED FIRST: a caller its link's entries do not admit — and an unknown profile — hear the same not_granted, and NO
//     holder is minted for it. RED: a door that mints the holder before the row's verdict.
//   ② THE SCOPE ROAD ONLY: any other road refused by name before a holder is minted (peer_profile_kind, its why).
//   ③ ONE COMMAND: the keeper's attach with the linked holder's facts, the clock's instant, the dialog watch armed and ended, ONE driver
//     call under the lease with the 60 s deadline, the audit line naming the link and the stated key, the output scrubbed, the answer
//     belted (every conversation of this VibeSpace foreign to it); the driver's own JSON line is the output.
//   ④ THE LEASE READ AGAIN: unticked (or End link) while the command ran ⇒ grant_ended and NO output. RED: the release-like door that
//     answers without reading the lease again.
//   ⑤ one command a holder (busy); ⑥ 120 asks a minute a link (peer_rate); ⑦ a scrub refused ⇒ no output; ⑧ a person's prompt standing
//     ⇒ peer_needs_owner, nothing run; ⑨ no bracket in this tree ⇒ peer_unavailable; ⑩ a refused attach answers its code
//     (not_owner ⇒ not_granted, browser_paused / browser_restarting by name).
//   ⑰ (row B-98ea unit 2d C4a) THE PICTURE: the run's gates, then NO standing fact (a dialog, a blind watch, a loop, a busy page,
//     Chrome's own window; a vault secret standing ⇒ picture_unreadable), the keeper's capture, its bytes; the lease read again; the
//     closed codes (r9999: a ratio refusal's numbers on this side's own warn line, numbers only — never on the answer); THE NOTE NEVER
//     RIDES A PICTURE (r9077 (1)); the real route answers the bytes and ONE ASCII header. REDS: a picture
//     passing a loop; a door taking the note for a picture.
// Run: node scripts/test-browser-peer-door.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, freePort } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { standInTwins } from './lib/stand-in-twin.mjs';   // 主开发 r7813 (2): a typed stand-in answer pinned to its real maker's text
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PD = require('../src/server/browser-peer-door.js');
const PK = require('../src/browser-passkey.js'), ST = require('../src/browser-stuck.js');
const B = require('../src/browser-profiles.js'), T = require('../src/browser-takeover.js');   // 主开发 r7813 (2): the grant and the paused answer by their makers   // 主开发 r7813 (2): the dialog answer's blocks by their OWN makers
const M = mutantCopies('browser-peer-door', REPO);
const PNG4 = require('../src/browser-peer-png.js').encode({ width: 4, height: 3, channels: 4, pixels: Buffer.alloc(48, 90) });   // row B-98ea unit 2d C4b: a real picture for the meeting
const { ok, report } = checker();
let clock = Date.UTC(2026, 11, 1, 12, 0, 0);
const now = () => clock;
const LINK = { id: 'pl-1a2b3c4d', name: 'Desk B' }, CONV = { key: 'conv-b-1', name: 'Planner' };
const PID = 'bp-0000c001', OTHER = 'bp-0000c002';
const quiet = { log() { }, warn() { }, error() { } };
const J = JSON.stringify, NOTE = '5eed00000000c001';   // a hand-back note's name, as the engine makes one

/** a stand-in world: the row admits LINK on PID only; `opts` places what each leg needs */
/** 主开发 r7813 (2): THE STAND-IN ANSWERS IN THE REAL SHAPE — the dialog answer's blocks are made by their modules' OWN makers: the
 *  passkey block by src/browser-passkey.js passkeyBlock (NEVER null: «none», «unknown» when nothing stands — the stand-in that left it
 *  out kept this suite green while every linked ask was refused), the prompt by src/browser-stuck.js promptBlock (null when none);
 *  the answer's frame (src/routes/browser.js dialogAnswerFor, no maker of its own) is pinned to the real one's text by ⑧'s twin */
function dialogFact({ prompt = false, passkey = 'none', facts = {} } = {}) {
  const pk = passkey === PK.PASSKEY_OPEN_CODE || passkey === PK.PASSKEY_ASK_CODE ? { state: passkey, record: { id: 'pk-0001', kind: 'get', rpId: 'shop.example', tab: 'T-1', startedAt: clock }, text: 'a passkey asks' }
    : passkey === 'unknown' ? { state: 'unknown', why: 'not-watched' }
    : passkey === 'refused' ? { state: 'refused', why: 'no_passkey', rpId: 'shop.example', text: 'no passkey is kept for shop.example' } : { state: passkey };
  // 主开发 r7853 (4): THE FRAME IN FULL — every field the real dialog answer always carries (src/routes/browser.js dialogAnswerFor,
  // pinned both ways by ⑮), and the standing facts a leg plants on it (a dialog open, a loop, a page that answers nothing, Chrome's own window)
  return { watched: true, profileId: PID, passkey: PK.passkeyBlock(pk), prompt: prompt ? ST.promptBlock({ id: 'pr-0001', type: 'http-auth', openedAt: clock, origin: 'https://shop.example', realm: 'shop', scheme: 'basic' }, { now: clock }) : null,
    open: facts.open || null, text: '', notes: [], stuck: null, blind: !!facts.blind, unattributed: !!facts.unattributed, loading: null, loop: facts.loop || null, loopShared: !!facts.loopShared,
    ...(facts.pageBusy ? { pageBusy: facts.pageBusy } : {}), ...(facts.native ? { native: facts.native } : {}) };
}
function world({ picture = null, pictureLeaseGone = false, linkId = LINK.id, execFailed = false, note = undefined, road = { ok: true }, leaseGoneAfterRun = false, scrubRefused = false, prompt = false, passkey = 'none', facts = {}, unread = false, fillRefused = false, endAtFill = false, paused = null, scrubTooLarge = false, attachCode = null, slowRun = null, attachGate = null, execThrows = false, scrubGate = null, bracket = true, out = '{"success":true,"data":{"title":"Orders — sess-local-9"}}' } = {}) {
  const asked = { picture: [], holders: 0, attach: [], exec: [], audit: [], dialog: [], tell: 0, ended: 0, detached: [], answered: [], fill: [] };
  const leases = new Map();
  // the facts a leg awaits (never a sleep): the attach and the driver call ENTERED
  const fact = () => { let r = null; const p = new Promise((x) => { r = x; }); return { p, r }; };
  const entered = { attach: fact(), exec: fact(), scrub: fact() };
  let standing = true;   // the link and its holder stand (End link pressed ⇒ false)
  // 主开发 r7813 (2): the grant made by the model's own maker (useOfRows), never typed
  const profile = (id) => (id === PID || id === OTHER ? { id, label: id === PID ? 'Shop' : 'Other', grantUse: B.useOfRows([{ door: 'browser-profile', resource: id, to: id === PID ? [{ kind: 'peer', peer: linkId, of: 'everyone' }] : [{ kind: 'everyone' }], except: [] }]) } : null);
  const keeper = {
    // 主开发 r7319 M1: ONLY members the real keeper exports (test-browser-peer-holder holds the door's calls to the real export list)
    profile, namedIds: () => [PID, OTHER],
    peerRoadOf: () => road,
    attach: async (o) => { asked.attach.push(o); entered.attach.r(); if (attachGate) await attachGate; if (attachCode) throw Object.assign(new Error(attachCode), { code: attachCode }); leases.set(o.browserKey, [{ profileId: o.profileId, browserKey: o.browserKey, sessionId: null, targetId: null, since: clock, input: 'agent', viewers: 0, carrierLostAt: null, peer: o.peer }]); return {}; },   // r7853 (4): the lease in full (decideAttach's)
    detach: (o) => { asked.detached.push(o); leases.delete(o.browserKey); },
    tell: () => { asked.tell++; }, pausedVerdictFor: () => (paused === null ? null : T.browserPausedRefusal({ state: { takenAt: paused, lastUserInputAt: paused }, now: clock })), clock: () => clock,   // r7813 (2): by its maker
    execForLease: async (pid, bk, argv, o) => { asked.exec.push({ pid, bk, argv, o }); entered.exec.r(); if (execThrows) throw new Error('the runtime threw'); if (slowRun) await slowRun; if (leaseGoneAfterRun) leases.delete(bk); return { ok: !execFailed, code: execFailed ? 1 : 0, stdout: out + '\n', stderr: 'a stderr line that never crosses', json: null, error: null }; },
    auditPeer: (o) => { asked.audit.push(o); }, noteLeaseUrl: () => { }, awaitInterruptionSettled: async () => { }, interruptionFor: () => null,
    leasesFor: (bk) => leases.get(bk) || [],
    pictureForLease: async (pid, bk, o) => { asked.picture.push({ pid, bk, o }); if (pictureLeaseGone) leases.delete(bk); return picture; },   // row B-98ea 2d C4a: the keeper's capture (an export: test-browser-peer-holder ⑧)
  };
  // 主开发 r7996: the watch's answer to a page dialog, the live fill's verdict and the re-check after a lift (each pinned both ways in ⑮)
  const dialogs = { answer: async (t, o) => { asked.answered.push(o); if (!facts.open) return { ok: false, code: 'no_dialog', error: 'No page dialog is open' }; return { ok: true, dialog: { type: 'confirm', message: 'Delete the draft?' }, text: o.accept ? 'the page dialog was accepted' : 'the page dialog was dismissed' }; },
    liveFillVerdictFor: (t, o) => { asked.fill.push(o); return fillRefused ? { ok: false, code: 'login_fill_running', error: 'a sign-in is being filled on this tab — reading it waits until the fill ends' } : { ok: true }; },
    recheckPostLiftFor: async () => { if (endAtFill) standing = false; return { ok: true, refilled: false }; },   // r8103: `endAtFill` — End link pressed while the door awaits the fill's re-check
    scrubOutput: async (t, o) => { entered.scrub.r(); if (scrubGate) await scrubGate; return scrubTooLarge ? { refused: 'over the scrub bound', tooLarge: true, cap: 4, sizes: {} } : scrubRefused ? { refused: 'worker down', sizes: {} } : { out: o.out.replace('a-vault-value', '•••'), err: '', changed: false }; } };
  const engine = { ...(note !== undefined ? { noteSaid: () => (note ? { id: NOTE, ...note } : null), noteRead: (bk, ids) => { if (!ids.includes(NOTE)) return false; note = null; return true; } } : {}), holderFor: async (f) => { asked.holders++; return { ok: true, browserKey: 'bk-5eed0001', created: true }; }, holderOf: (bk) => (standing && bk === 'bk-5eed0001' ? { link: LINK.id, key: CONV.key, name: CONV.name, at: clock, lastUsedAt: clock } : null) };
  const br = bracket ? {
    dialogAnswerFor: async (k, f, pid, o) => { asked.dialog.push(o); return o.arm && !unread ? { ...(facts.checkActiveTabFence ? { checkActiveTabFence: true } : {}), ...(facts.scrubOutput ? { scrubOutput: true } : {}), dialog: dialogFact({ prompt, passkey, facts }) } : {}; },   // r7996: `unread` — the real answer when no watch, no target or a throw
    dialogTargetFor: () => ({ ok: true, profileId: PID, ephemeral: false, sessionId: null, browserKey: 'bk-5eed0001' }), endVerb: () => { asked.ended++; },
    foreignOf: () => ({ ids: new Set(['sess-local-9']), pids: new Set() }),
  } : null;
  return { keeper, dialogs, engine, bracket: br, asked, leases, entered, end: () => { standing = false; } };
}
/** row B-98ea 2d C4a: a copy of the door with ONE named edit */
const MC4 = (src, at, to, tag) => M.load('src/server/browser-peer-door.js', anchored(src, at, to, tag), tag);
const doorOf = (w, mod = PD) => mod.create({ keeper: w.keeper, dialogs: w.dialogs, engine: w.engine, bracket: w.bracket || { dialogAnswerFor: 1 }, now, log: quiet });
const ARGV = ['get', 'title'];
// the keeper's road refused, in the real answer's shape (src/server/browser-keeper.js peerRoadOf: ok, code, why, error)
const ROAD_REFUSED = { ok: false, code: 'peer_profile_kind', why: 'mediated', error: '"Shop" cannot be used from a linked VibeSpace (mediated): only a profile on this computer\'s own browser, used through its scoped address, can be' };

console.log('① the row is judged first');
{
  const w = world();
  const d = doorOf(w);
  const a = await d.run({ link: LINK, conversation: CONV, profile: OTHER, argv: ARGV });
  const b = await d.run({ link: LINK, conversation: CONV, profile: 'bp-0000ffff', argv: ARGV });
  ok(!a.ok && a.code === 'not_granted' && !b.ok && b.code === 'not_granted' && JSON.stringify(Object.keys(a)) === JSON.stringify(Object.keys(b)) && w.asked.holders === 0 && w.asked.attach.length === 0, 'a profile its link\'s entries do not admit («All agents» there) and an unknown profile hear the SAME not_granted — and NO holder is minted', { a, b, asked: w.asked });
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const RED = anchored(SRC, "    const allowed = admitted(k, profileId, link.id, conversation.key);\n    noteAsk(link.id, conversation, allowed);   // row B-98ea unit 3: the asked list, after the verdict (never awaited)\n    if (!allowed) return no('not_granted');   // the row judged NOW; unknown and refused alike\n", '', 'the holder minted before the verdict');   // row B-98ea unit 3: the verdict's three lines (the ask noted after it)
  const wr = world();
  const rr = await doorOf(wr, M.load('src/server/browser-peer-door.js', RED, 'mint-first')).run({ link: LINK, conversation: CONV, profile: OTHER, argv: ARGV });
  ok(wr.asked.holders === 1, 'RED (a door without the row\'s verdict first): a holder is minted for a caller the row refuses', { rr, asked: wr.asked });
}

console.log('①b row B-98ea unit 3 R6 (主开发 r11206): THE ASK NOTED on its link\'s list AFTER its verdict — the same verdict; a note that throws changes nothing');
{
  const NSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  /** one ask through a stand-in engine whose noteAsk does `noteBy`: the order of the row's read and the note, what was noted, the answer */
  const askWith = async (noteBy, profile, { verb = 'run', mod = PD } = {}) => {
    const w = world(); const seq = [], noted = [];
    const prof = w.keeper.profile; w.keeper.profile = (id) => { seq.push('judge'); return prof(id); };
    if (noteBy) w.engine.noteAsk = (o) => { seq.push('note'); noted.push({ ...o, holdersThen: w.asked.holders, attachThen: w.asked.attach.length }); if (noteBy === 'throw') throw new Error('the list cannot be kept'); };
    const d = doorOf(w, mod), conversation = { ...CONV, from: ['conv-b-0'] };
    let a;
    try { a = verb === 'run' ? await d.run({ link: LINK, conversation, profile, argv: ARGV }) : d.profiles({ link: LINK, conversation }); } catch (e) { a = { threw: String(e && e.message) }; }
    return { a, seq, noted };
  };
  const view = (a) => JSON.stringify([a.ok, a.code, a.exit, a.lease, a.out, a.profiles, a.threw]);
  const yes = await askWith('note', PID), no1 = await askWith('note', OTHER), lst = await askWith('note', null, { verb: 'profiles' });
  const n = yes.noted[0] || {}, m = no1.noted[0] || {}, l = lst.noted[0] || {};
  ok(yes.noted.length === 1 && n.link === LINK.id && n.key === CONV.key && n.name === CONV.name && n.admitted === true && JSON.stringify(n.from) === '["conv-b-0"]' && n.holdersThen === 0 && n.attachThen === 0 && yes.seq.indexOf('judge') > -1 && yes.seq.indexOf('judge') < yes.seq.indexOf('note') && yes.a.ok === true,
    'browser.run: the ask is noted ONCE, AFTER the row\'s verdict and before any holder or attach — its link, key, name, «from», and admitted', { noted: yes.noted, seq: yes.seq });
  ok(no1.noted.length === 1 && m.admitted === false && no1.a.code === 'not_granted' && l.admitted === true && lst.noted.length === 1 && Array.isArray(lst.a.profiles) && lst.a.profiles.length === 1,
    'a refused ask is noted as refused; browser.profiles notes ONE ask, admitted when some profile here admits it', { refused: no1.noted, profiles: lst.noted });
  const plainY = await askWith(null, PID), plainN = await askWith(null, OTHER), plainL = await askWith(null, null, { verb: 'profiles' });
  const thrY = await askWith('throw', PID), thrN = await askWith('throw', OTHER), thrL = await askWith('throw', null, { verb: 'profiles' });
  ok(view(yes.a) === view(plainY.a) && view(no1.a) === view(plainN.a) && view(lst.a) === view(plainL.a), 'THE SAME VERDICT: each answer is the answer of a door with no list at all', { yes: view(yes.a), plain: view(plainY.a) });
  ok(thrY.noted.length === 1 && view(thrY.a) === view(plainY.a) && view(thrN.a) === view(plainN.a) && view(thrL.a) === view(plainL.a), 'A NOTE THAT THROWS CHANGES NOTHING: the three answers stand as they were', { run: view(thrY.a), refused: view(thrN.a), profiles: view(thrL.a) });
  const BARE = MC4(NSRC, "  const noteAsk = (link, conversation, ok) => { try { if (typeof engine.noteAsk === 'function') engine.noteAsk({ link, key: conversation.key, name: conversation.name || '', admitted: !!ok, from: conversation.from || null }); } catch { /* the verdict stands */ } };\n",
    "  const noteAsk = (link, conversation, ok) => { if (typeof engine.noteAsk === 'function') engine.noteAsk({ link, key: conversation.key, name: conversation.name || '', admitted: !!ok, from: conversation.from || null }); };\n", 'note-unguarded');
  const red = await askWith('throw', PID, { mod: BARE }), redL = await askWith('throw', null, { verb: 'profiles', mod: BARE });
  ok(view(red.a) !== view(plainY.a) && view(redL.a) !== view(plainL.a), 'RED (a copy whose note is not guarded): a note that throws takes the ask with it — the leg above would be red', { run: view(red.a), profiles: view(redL.a) });
}

console.log('② the scope road only');
{
  const w = world({ road: ROAD_REFUSED });
  const a = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!a.ok && a.code === 'peer_profile_kind' && a.why === 'mediated' && w.asked.holders === 0 && w.asked.exec.length === 0, 'a road that is not the scope road is refused BY NAME (its why) before a holder is minted', a);
}

console.log('③ one command');
{
  const w = world({ out: '{"success":true,"data":{"title":"Orders — sess-local-9 a-vault-value"}}' });
  const a = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  const at = w.asked.attach[0] || {}, ex = w.asked.exec[0] || {}, au = w.asked.audit[0] || {};
  ok(at.browserKey === 'bk-5eed0001' && at.peer && at.peer.link === LINK.id && at.peer.key === CONV.key && !at.sessionId, 'the keeper\'s attach with the linked holder\'s facts (its link, the stated key), no session', at);
  ok(ex.pid === PID && JSON.stringify(ex.argv) === JSON.stringify(ARGV) && ex.o && ex.o.timeout === PD.COMMAND_MS && PD.COMMAND_MS === 60000, 'ONE driver call under the lease, the 60 s deadline', ex);
  ok(w.asked.dialog.length === 2 && w.asked.dialog[0].arm === true && w.asked.dialog[1].ended === true && w.asked.tell === 1, 'the dialog watch armed before and ended after; the holder told (no profile_changed)', w.asked.dialog);
  ok(au.peer === LINK.id && au.conversation === CONV.key && au.browserKey === 'bk-5eed0001' && au.sessionId === undefined, 'the audit line (the keeper\'s auditPeer: the store writer\'s append, off the loop — r7319) names the link and the stated key', au);
  ok(a.ok && a.exit === 0 && a.lease === 'new' && a.at === clock && /Orders/.test(a.out) && a.out.includes('•••') && !a.out.includes('a-vault-value') && !a.out.includes('sess-local-9') && !JSON.stringify(a).includes('stderr'), 'the answer: the driver\'s own JSON line, scrubbed, BELTED (this VibeSpace\'s conversation id masked), no error stream', a);
}

console.log('④ the lease read again');
{
  const w = world({ leaseGoneAfterRun: true });
  const a = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!a.ok && a.code === 'grant_ended' && a.out === undefined && w.asked.exec.length === 1, 'UNTICKED WHILE IT RAN: grant_ended and NO output', a);
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const RED = anchored(SRC, "      if (!(k.leasesFor(bk) || []).some((l) => l && l.profileId === profileId)) return no('grant_ended');\n", '', 'no second read of the lease', { count: 2 });
  const wr = world({ leaseGoneAfterRun: true });
  const r = await doorOf(wr, M.load('src/server/browser-peer-door.js', RED, 'no-reread')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(r.ok && typeof r.out === 'string' && r.out.length > 0, 'RED (a door that does not read the lease again): the page\'s output crosses after the untick', r);
}

console.log('⑤ busy; ⑥ the rate; ⑦ the scrub; ⑧ a prompt; ⑨ no bracket; ⑩ an attach refused');
{
  let release = null; const gate = new Promise((r) => { release = r; });
  const w = world({ slowRun: gate });
  const d = doorOf(w);
  const first = d.run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  await w.entered.exec.p;   // the first command IS in the driver call (a fact, never a sleep)
  const second = await d.run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  release(); const f1 = await first;
  ok(!second.ok && second.code === 'busy' && f1.ok, 'ONE COMMAND A HOLDER: a second while one runs answers busy', { second, f1: f1.ok });
  const d2 = doorOf(world());
  let lim = null; for (let i = 0; i < 121 && !lim; i++) lim = d2.rate(LINK.id);
  ok(!!lim && lim.code === 'peer_rate' && lim.cap === 120, `120 ASKS A MINUTE A LINK: the 121st is refused (${lim && lim.code})`);
  clock += 61000;
  ok(d2.rate(LINK.id) === null, 'a minute later the link asks again');
  const s = await doorOf(world({ scrubRefused: true })).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!s.ok && s.code === 'scrub_unchecked' && s.out === undefined, 'a scrub refused: no output crosses', s);
  const wp = world({ prompt: true });
  const p = await doorOf(wp).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!p.ok && p.code === 'peer_needs_owner' && wp.asked.exec.length === 0 && wp.asked.ended === 1, 'A PERSON\'s PROMPT standing: peer_needs_owner, nothing run (it is answered on this page only)', p);
  // ⑧ 主开发 r7813: A PASSKEY REFUSES ONLY WHILE ONE STANDS (passkey_open / passkey_ask — the route's own rule); «none» and «unknown» never
  const runs = [];
  for (const st of ['none', 'unknown', 'pending', 'refused']) { const w = world({ passkey: st }); const r = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV }); runs.push({ st, ok: r.ok && w.asked.exec.length === 1, r }); }
  ok(runs.every((x) => x.ok), `the FOUR passkey states that pass — «none» (no ceremony), «unknown» (the watch cannot see one), «pending» (younger than PENDING_SAID_MS, not yet said), «refused» (the store refused it: it ended); the watch's block is never null: the command RUNS in each`, runs);
  const stand = [];
  for (const st of [PK.PASSKEY_OPEN_CODE, PK.PASSKEY_ASK_CODE]) { const w = world({ passkey: st }); const r = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV }); stand.push({ st, ok: !r.ok && r.code === 'peer_needs_owner' && w.asked.exec.length === 0 && w.asked.ended === 1, r }); }
  ok(stand.every((x) => x.ok), `a passkey STANDING (${PK.PASSKEY_OPEN_CODE}, ${PK.PASSKEY_ASK_CODE}): peer_needs_owner, nothing run`, stand);
  const SRC8 = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const TODAY8 = anchored(SRC8, "      if (pkStands || d.prompt) return no('peer_needs_owner', { why: pkStands ? 'passkey' : 'prompt' });\n", "      if (d.passkey || d.prompt) return no('peer_needs_owner');\n", 'the passkey read by its presence');   // r7853: the anchor follows the door's line (its why)
  const w8 = world({ passkey: 'none' });
  const r8 = await doorOf(w8, M.load('src/server/browser-peer-door.js', TODAY8, 'passkey-presence')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!r8.ok && r8.code === 'peer_needs_owner' && w8.asked.exec.length === 0, 'RED (today\'s line: a passkey block refuses by its presence): a «none» block refuses the ask — every linked ask refused', r8);
  // ⑧ THE TWIN (no maker of the frame): the real dialog answer carries the watch's passkey block and prompt block, and the watch's
  // passkey block is never null — if either text moves, this stand-in's shape must follow it
  const RB = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'), DW = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  ok(RB.includes('passkey: fct.passkey ? agentPasskeyFor(D, t, fct.passkey) : null') && RB.includes('prompt: fct.prompt || null') && DW.includes('passkey: watched ? PK.passkeyBlock(passkeyIn(pid, scope)) : unknownBlock(pid)') && PK.passkeyBlock({ state: 'none' }) !== null && PK.passkeyBlock({ state: 'unknown', why: 'not-watched' }) !== null,
    'THE TWIN: the real dialog answer (src/routes/browser.js) carries the watch\'s passkey block and prompt block, and that passkey block is never null (src/server/browser-dialogs.js factFor, src/browser-passkey.js passkeyBlock)');
  // 主开发 r7813 (2), the stand-ins' own finds: the PAUSED answer (made by src/browser-takeover.js browserPausedRefusal) names the moment the
  // person took over `takenAt` — the door read «since», which no paused answer has; a reply over the SCRUB's bound answers by name
  const wpz = world({ paused: clock - 5000 });
  const pz = await doorOf(wpz).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!pz.ok && pz.code === 'browser_paused' && pz.since === clock - 5000 && pz.at === clock && wpz.asked.exec.length === 0, `the browser PAUSED (the person took over): browser_paused with the moment it was taken (${pz.since}), nothing run`, pz);
  const PLINE = "      if (paused) return no('browser_paused', paused.takenAt ? { since: paused.takenAt, at: k.clock() } : {});\n";
  const TODAYP = anchored(SRC8, PLINE, "      if (paused) return no('browser_paused', paused.since ? { since: paused.since } : {});\n", 'the paused answer read by «since»');
  const rp = await doorOf(world({ paused: clock - 5000 }), M.load('src/server/browser-peer-door.js', TODAYP, 'paused-since')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!rp.ok && rp.code === 'browser_paused' && rp.since === undefined, 'RED (today\'s line: «since», a field no paused answer has): the moment the person took over is never said', rp);
  // row B-98ea unit 2c (r8718 line 3): THIS side's own clock rides the paused answer, so the asking side says for how long with no clock of its own
  const rpa = await doorOf(world({ paused: clock - 5000 }), M.load('src/server/browser-peer-door.js', anchored(SRC8, PLINE, "      if (paused) return no('browser_paused', paused.takenAt ? { since: paused.takenAt } : {});\n", 'the paused answer without this side\'s clock'), 'paused-no-at')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!rpa.ok && rpa.code === 'browser_paused' && rpa.at === undefined, 'RED (the paused answer without this side\'s clock — the release before unit 2c): the asking side cannot say for how long', rpa);
  const wtl = world({ scrubTooLarge: true });
  const tl = await doorOf(wtl).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!tl.ok && tl.code === 'scrub_too_large' && tl.out === undefined, 'a reply over the scrub\'s bound (the real answer: refused, tooLarge, cap, sizes): scrub_too_large by name, no output crosses', tl);
  // ⑧b 主开发 r7853 (1) / r7996: THE FENCES THE PERSON's OWN COMMAND LINE HONOURS, read from the same answer and judged WITH THE VERB —
  // each refused by name (peer_needs_owner, its why), nothing run, the watch ended; RED for each: a door without the fences RUNS it
  const PLANTS = {
    fill_fence: { fillRefused: true },
    dialog_open: { facts: { open: { type: 'alert', message: 'Saved', url: 'https://shop.example/' } } },
    page_loop: { facts: { loop: { text: 'the page reloads itself', since: clock } } },
    page_busy: { facts: { pageBusy: { silent: ['T-1'], popups: [], boundMs: 3000, text: 'the page answers nothing' } } },
    native_dialog: { facts: { native: { kind: 'window', title: 'Sign in', text: 'Chrome asks for a sign-in' } } },
  };
  let NOFENCE = anchored(SRC8, "      const fence = standingFence(dlg, argv[0], argv[1]);\n      if (fence) return no('peer_needs_owner', { why: fence });\n", '', 'a door without the fences');
  NOFENCE = anchored(NOFENCE, "      if (await fillFenced(ft, fw, verb, argv)) return no('peer_needs_owner', { why: 'fill_fence' });\n", '', 'a door without the fill fence');
  const TODAYF = M.load('src/server/browser-peer-door.js', NOFENCE, 'no-fences');
  const fenced = [];
  for (const [why, opts] of Object.entries(PLANTS)) {
    const wq = world(opts); const q = await doorOf(wq).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
    const wz = world(opts); const z = await doorOf(wz, TODAYF).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
    fenced.push({ why, refused: !q.ok && q.code === 'peer_needs_owner' && q.why === why && wq.asked.exec.length === 0 && wq.asked.ended === 1, red: z.ok && wz.asked.exec.length === 1, q, z });
  }
  for (const x of fenced) ok(x.refused, `the door refuses «${ARGV.join(' ')}» while «${x.why}» stands — peer_needs_owner, why «${x.why}», nothing run, the watch ended`, x.q);
  for (const x of fenced) ok(x.red, `RED as it must be (a door without the fences): «${x.why}» standing, the linked command RUNS`, x.z);
  ok(JSON.stringify([...PD.FENCES].sort()) === JSON.stringify(Object.keys(PLANTS).sort()), `every fence the door names has its leg (${PD.FENCES.join(', ')})`);
  // ⑧c 主开发 r7996: THE WAYS OUT THE PERSON's COMMAND LINE LETS THROUGH RUN AT THE DOOR TOO — the same rule in one place
  // (src/browser-stuck.js standingPasses); RED for each: the door as it stood at ee9d3a3df (each fence judged whatever the verb)
  const VERBLESS = M.load('src/server/browser-peer-door.js', anchored(SRC8, '      const fence = standingFence(dlg, argv[0], argv[1]);\n', '      const fence = standingFence(dlg);\n', 'the fences judged whatever the verb'), 'verbless');
  const wd = world(PLANTS.dialog_open); const da = await doorOf(wd).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(da.ok && wd.asked.answered.length === 1 && wd.asked.answered[0].accept === true && wd.asked.exec.length === 0 && /"answered":"accepted"/.test(da.out) && !/Delete the draft/.test(da.out),
    'a page dialog STANDING on the holder\'s own tab and its «dialog accept»: answered THROUGH THE WATCH (as the person\'s command line does — never the driver\'s own verb), the answer names what was answered, never the page\'s words', { da, answered: wd.asked.answered });
  const wd2 = world(PLANTS.dialog_open); const dd = await doorOf(wd2).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'dismiss'] });
  ok(dd.ok && wd2.asked.answered.length === 1 && wd2.asked.answered[0].accept === false, '…and «dialog dismiss» dismisses it the same way', dd);
  const wdr = world(PLANTS.dialog_open); const dr = await doorOf(wdr, VERBLESS).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(!dr.ok && dr.why === 'dialog_open' && wdr.asked.answered.length === 0, 'RED as it must be (the door as it stood): «dialog accept» refused while the very dialog it answers stands — the tab stuck', dr);
  const OPEN = ['open', 'https://elsewhere.example/'];
  const wl = world(PLANTS.page_loop); const lo = await doorOf(wl).run({ link: LINK, conversation: CONV, profile: PID, argv: OPEN });
  ok(lo.ok && wl.asked.exec.length === 1, 'a navigation LOOP standing and «open …» elsewhere: it RUNS (a loop\'s way out, as the command line lets it)', lo);
  const wlr = world(PLANTS.page_loop); const lr = await doorOf(wlr, VERBLESS).run({ link: LINK, conversation: CONV, profile: PID, argv: OPEN });
  ok(!lr.ok && lr.why === 'page_loop' && wlr.asked.exec.length === 0, 'RED as it must be (the door as it stood): «open» refused under the loop it would leave', lr);
  const wn = world(PLANTS.native_dialog); const no2 = await doorOf(wn).run({ link: LINK, conversation: CONV, profile: PID, argv: OPEN });
  ok(no2.ok && wn.asked.exec.length === 1, 'Chrome\'s own dialog window standing and «open …»: the busy page\'s way out RUNS', no2);
  const wrl = world({ facts: { loop: { text: 'the page reloads itself', since: clock, readable: true } } }); const rl = await doorOf(wrl).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(rl.ok && wrl.asked.exec.length === 1, 'a READABLE loop and a reading verb («get title»): it runs, as the command line lets it', rl);
  // THE ONE RULE: the door asks src/browser-stuck.js, and the person's command line asks the same (its fallback, pinned equal)
  const CLI = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-browser'), 'utf8');
  const fb = /const DIALOG_PASS_FALLBACK = new Set\((\[[^\]]*\])\)/.exec(CLI);
  const fbList = fb ? JSON.parse(fb[1].replace(/'/g, '"')) : null;
  ok(SRC8.includes('ST.standingPasses(') && CLI.includes("DS.dialogPasses(v)") && CLI.includes("DS.loopPasses(v)") && JSON.stringify(fbList) === JSON.stringify([...ST.DIALOG_PASS_VERBS]),
    'ONE RULE IN ONE PLACE: the door asks src/browser-stuck.js standingPasses, the command line asks the same module (dialogPasses, loopPasses), its fallback for an older rules file pinned equal', { fbList });
  // ⑧f 主开发 r8103 (1): CHROME's OWN dialog window — «dialog accept|dismiss» cannot answer it (only a person can, in the live view): refused
  // BY THE ONE RULE, the watch and the driver never asked; RED: the rule as it stood (the busy page's ways out, «dialog» among them)
  const wnd = world(PLANTS.native_dialog); const nd = await doorOf(wnd).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(!nd.ok && nd.code === 'peer_needs_owner' && nd.why === 'native_dialog' && wnd.asked.answered.length === 0 && wnd.asked.exec.length === 0, 'Chrome\'s own dialog window standing and «dialog accept»: refused BY ITS OWN NAME (native_dialog), the watch and the driver never asked', nd);
  const STK = fs.readFileSync(path.join(REPO, 'src/browser-stuck.js'), 'utf8');
  const oldRule = M.write('src/browser-stuck.js', anchored(STK, "  if (fact === 'native_dialog') return str(verb) === 'dialog' ? str(sub) === 'status' : busyPasses(verb);\n", "  if (fact === 'native_dialog') return busyPasses(verb);\n", 'the rule as it stood'), 'rule-old');
  const OLDRULE = M.load('src/server/browser-peer-door.js', anchored(SRC8, "const ST = require('../browser-stuck.js');", `const ST = require(${JSON.stringify(oldRule)});`, 'the door asking the rule as it stood'), 'rule-old-door');
  const wndr = world(PLANTS.native_dialog); const ndr = await doorOf(wndr, OLDRULE).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(!(ndr.why === 'native_dialog') && wndr.asked.answered.length === 1, 'RED as it must be (the rule as it stood: the busy page\'s ways out, «dialog» among them): the «dialog accept» goes past Chrome\'s own window', ndr);
  ok(ST.standingPasses('native_dialog', 'dialog', { sub: 'status' }) && !ST.standingPasses('native_dialog', 'dialog', { sub: 'accept' }) && !ST.standingPasses('native_dialog', 'dialog', { sub: 'dismiss' }) && ST.standingPasses('native_dialog', 'open') && CLI.includes("DS.standingPasses('native_dialog', 'dialog', { sub })"),
    'THE EXCEPTION IN ONE PLACE: under Chrome\'s own window the rule lets «dialog» through only to read its status, and the person\'s command line asks the rule for that case too');
  // ⑧g 主开发 r8103 (2): THE LINK READ AGAIN BEFORE THE ANSWER and BEFORE THE DRIVER's RUN — End link pressed while the door awaited
  const we = world({ ...PLANTS.dialog_open, endAtFill: true }); const ea = await doorOf(we).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(!ea.ok && ea.code === 'grant_ended' && we.asked.answered.length === 0, 'End link pressed while the door awaited (the fill\'s re-check): the dialog is NOT answered — grant_ended before the answer', { ea, answered: we.asked.answered });
  const NOPRE = M.load('src/server/browser-peer-door.js', anchored(SRC8, "        // 主开发 r8103 (2): THE LINK AND ITS HOLDER READ AGAIN BEFORE THE ANSWER — a link ended a moment before has nothing answered\n        if (!stands()) return ended();\n", '', 'the check after the answer only'), 'answer-first');
  const wer = world({ ...PLANTS.dialog_open, endAtFill: true }); const er = await doorOf(wer, NOPRE).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(wer.asked.answered.length === 1, 'RED as it must be (no check before the answer): the ended link\'s dialog IS answered', er);
  const wx = world({ endAtFill: true }); const ex = await doorOf(wx).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!ex.ok && ex.code === 'grant_ended' && wx.asked.exec.length === 0, 'End link pressed while the door awaited: the driver is NOT asked — grant_ended before its run', ex);
  const NOPREX = M.load('src/server/browser-peer-door.js', anchored(SRC8, "      // 主开发 r8103 (2): THE LINK AND ITS HOLDER READ AGAIN BEFORE THE DRIVER's RUN — the fences and the fill verdict above awaited\n      if (!stands()) return ended();\n", '', 'no check before the run'), 'run-first');
  const wxr = world({ endAtFill: true }); const xr = await doorOf(wxr, NOPREX).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(wxr.asked.exec.length === 1, 'RED as it must be (no check before the run): the ended link\'s command reaches the driver', xr);
  // ⑧h 主开发 r8103 (3): «dialog accept» with NO page dialog open goes the watch's road and is answered «no dialog»; the driver never asked
  const wo = world(); const od = await doorOf(wo).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(!od.ok && od.code === 'no_dialog' && wo.asked.answered.length === 1 && wo.asked.exec.length === 0, 'no page dialog open and «dialog accept»: the watch\'s road, answered «no dialog» — the driver\'s own dialog verb never runs for a linked asker', od);
  const DRIVERDLG = M.load('src/server/browser-peer-door.js', anchored(SRC8, "      if (argv[0] === 'dialog') {\n", "      if (argv[0] === 'dialog' && dlg && dlg.dialog && dlg.dialog.open) {\n", 'the watch only while a dialog stands'), 'driver-dialog');
  const wod = world(); const odr = await doorOf(wod, DRIVERDLG).run({ link: LINK, conversation: CONV, profile: PID, argv: ['dialog', 'accept'] });
  ok(wod.asked.exec.length === 1, 'RED as it must be (the door at 3027157a8): with no dialog open the driver\'s own «dialog accept» runs', odr);
  // ⑧i 主开发 r8103 (4): a reading verb under a loop that is NOT readable: refused (beside the readable one, ⑧c)
  const wnr = world(PLANTS.page_loop); const nr = await doorOf(wnr).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!nr.ok && nr.why === 'page_loop' && wnr.asked.exec.length === 0, 'a navigation loop that is NOT readable and a reading verb («get title»): refused page_loop, nothing run', nr);
  // ⑧d 主开发 r7996 (2): «NOT READ» IS NOT «NONE» — an answer with no dialog frame refuses every verb that acts; the reading ones run
  const wu = world({ unread: true }); const uc = await doorOf(wu).run({ link: LINK, conversation: CONV, profile: PID, argv: ['click', '@e7'] });
  const wu2 = world({ unread: true }); const ug = await doorOf(wu2).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!uc.ok && uc.code === 'peer_needs_owner' && uc.why === 'not_read' && wu.asked.exec.length === 0 && ug.ok && wu2.asked.exec.length === 1, 'the dialog facts NOT READ (no watch, no target, a throw): «click» refused «not_read», nothing run; «get title» (it only reads) runs', { uc, ug });
  const NOREAD = M.load('src/server/browser-peer-door.js', anchored(SRC8, "      if ((!dlg || !dlg.dialog) && !readsOnly(argv)) return no('peer_needs_owner', { why: 'not_read' });\n", '', 'not read read as none'), 'unread-none');
  const wur = world({ unread: true }); const ur = await doorOf(wur, NOREAD).run({ link: LINK, conversation: CONV, profile: PID, argv: ['click', '@e7'] });
  ok(ur.ok && wur.asked.exec.length === 1, 'RED as it must be («not read» read as «none»): the click runs on facts nobody read', ur);
  // ⑧e 主开发 r7996 (1): THE FILL FENCE BY THE PERSON's ROAD's OWN VERDICT — asked with the verb AND its arguments (a wait for a text, a click
  // inside a fill's frame are the verdict's to judge, as on the person's road)
  const wf = world(); await doorOf(wf).run({ link: LINK, conversation: CONV, profile: PID, argv: ['wait', '--text', 'Welcome'] });
  ok(wf.asked.fill.length === 1 && JSON.stringify(wf.asked.fill[0].argv) === JSON.stringify(['wait', '--text', 'Welcome']) && wf.asked.fill[0].verb === 'wait',
    'the door asks the live fill\'s OWN verdict with the verb and its arguments (liveFillVerdictFor, as src/routes/browser.js liveFillRefusal does) — never the verb alone', wf.asked.fill);
  const nb = await PD.create({ keeper: world().keeper, engine: world().engine, bracket: {}, now, log: quiet }).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(!nb.ok && nb.code === 'peer_unavailable', `no whole bracket (the browser route's four helpers): ${nb.code}`);
  const r1 = await doorOf(world({ attachCode: 'not_owner' })).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  const r2 = await doorOf(world({ attachCode: 'browser_paused' })).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  const r3 = await doorOf(world({ attachCode: 'browser_restarting' })).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(r1.code === 'not_granted' && r2.code === 'browser_paused' && r3.code === 'browser_restarting', 'an attach refused answers its code by name (not_owner as not_granted)', [r1, r2, r3]);
  const pr = doorOf(world()).profiles({ link: LINK, conversation: CONV });
  ok(pr.ok && pr.profiles.length === 1 && pr.profiles[0].id === PID && JSON.stringify(Object.keys(pr.profiles[0])) === '["id","label"]', 'browser.profiles: only the profiles its link\'s row admits, {id, label} only', pr);
}

console.log('⑪ End link mid-command, both windows (主开发 r7319 M4): nothing crosses');
{
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  // (a) End link pressed while the attach still starts the browser: the lease is pushed after it, the command never runs
  let openA = null; const ga = new Promise((r) => { openA = r; });
  const wa = world({ attachGate: ga });
  const pa = doorOf(wa).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  await wa.entered.attach.p; wa.end(); openA();
  const a = await pa;
  ok(!a.ok && a.code === 'grant_ended' && a.out === undefined && wa.asked.exec.length === 0 && wa.asked.detached.length === 1 && wa.leases.size === 0, 'END LINK WHILE THE ATTACH STARTS THE BROWSER: grant_ended, the command never runs, the lease it pushed is detached', { a, asked: wa.asked });
  // (b) End link pressed while the command runs (its lease still there: the owner's detach comes after): no output, the lease detached
  let openB = null; const gb = new Promise((r) => { openB = r; });
  const wb = world({ slowRun: gb });
  const pb = doorOf(wb).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  await wb.entered.exec.p; wb.end(); openB();
  const b = await pb;
  ok(!b.ok && b.code === 'grant_ended' && b.out === undefined && wb.asked.exec.length === 1 && wb.asked.detached.length === 1, 'END LINK WHILE THE COMMAND RUNS, its lease still standing: grant_ended with NO output, the lease detached', { b, asked: wb.asked });
  const NOSTAND = anchored(SRC, '      if (!stands()) return ended();\n', '', 'the five stand checks', { count: 5 });   // the release: the lease alone read again (主开发 r7996 / r8103: + before the dialog's answer and before the driver's run)
  let openR = null; const gr = new Promise((r) => { openR = r; });
  const wr = world({ attachGate: gr });
  const pr = doorOf(wr, M.load('src/server/browser-peer-door.js', NOSTAND, 'no-stand')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  await wr.entered.attach.p; wr.end(); openR();
  const r = await pr;
  ok(r.ok === true && typeof r.out === 'string' && r.out.length > 0 && wr.asked.exec.length === 1, 'RED (the release\'s lease-only read): End link while the attach started the browser — the command runs and its output crosses to the ended link', r);
  let openS = null; const gs = new Promise((x) => { openS = x; });
  const ws = world({ slowRun: gs });
  const ps = doorOf(ws, M.load('src/server/browser-peer-door.js', NOSTAND, 'no-stand-2')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  await ws.entered.exec.p; ws.end(); openS();
  const r2 = await ps;
  ok(r2.ok === true && typeof r2.out === 'string' && r2.out.length > 0, 'RED (the same): End link while the command ran, its lease still standing — the output crosses', r2);
  // (c) 主开发 r7386 (1): THE THIRD WINDOW — End link pressed while the reply's scrub waits on its worker (a reply over 64 KiB)
  let openC = null; const gc = new Promise((x) => { openC = x; });
  const wc = world({ scrubGate: gc });
  const pc = doorOf(wc).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  await wc.entered.scrub.p; wc.end(); openC();
  const c = await pc;
  ok(!c.ok && c.code === 'grant_ended' && c.out === undefined && wc.asked.detached.length === 1, 'END LINK WHILE THE REPLY IS SCRUBBED (the loop turned): grant_ended with NO output, the lease detached — both checks come after the last wait', { c, asked: wc.asked });
  const BEFORE = anchored(SRC, `      // 主开发 r7386 (1): THE THIRD WINDOW — the scrub of a reply over 64 KiB waits on its worker and the loop turns: an End link
      // pressed in that wait ends nothing else. So both checks again AFTER THE LAST WAIT: from here to the answer, synchronous code only
      if (!(k.leasesFor(bk) || []).some((l) => l && l.profileId === profileId)) return no('grant_ended');
      if (!stands()) return ended();
`, '', 'the checks after the scrub');
  let openD = null; const gd = new Promise((x) => { openD = x; });
  const wd = world({ scrubGate: gd });
  const pd = doorOf(wd, M.load('src/server/browser-peer-door.js', BEFORE, 'checks-before-scrub')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  await wd.entered.scrub.p; wd.end(); openD();
  const d = await pd;
  ok(d.ok === true && typeof d.out === 'string' && d.out.length > 0, 'RED (the checks left before the scrub): End link pressed while the reply is scrubbed — one reply crosses to the ended link', d);
}

console.log('⑫ the PURE verb table again (this side never trusts the door\'s check)');
{
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const w = world();
  const a = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ['eval', '1+1'] });
  ok(!a.ok && a.code === 'peer_verb_refused' && w.asked.holders === 0 && w.asked.exec.length === 0, `a verb outside the table is refused by name before a holder is minted (${a.code})`, a);
  const NOPV = anchored(SRC, "    if (!pv.ok) return no(pv.code || 'peer_verb_refused', pv.why ? { why: pv.why } : {});\n", '', 'the verb table');
  const wr = world();
  await doorOf(wr, M.load('src/server/browser-peer-door.js', NOPV, 'no-verbs')).run({ link: LINK, conversation: CONV, profile: PID, argv: ['eval', '1+1'] });
  ok(wr.asked.exec.length === 1, 'RED (a door that trusts the ask\'s check alone): the verb the table never sends reaches the driver');
}

console.log('⑬ the cut on a character\'s edge; ⑭ the dialog watch ended on every road out');
{
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const big = '中'.repeat(Math.ceil(PD.OUT_MAX / 3) + 10);   // three bytes a character: the bound falls inside one
  const w = world({ out: big });
  const a = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(a.ok && a.cut === true && a.total > PD.OUT_MAX && Buffer.byteLength(a.out, 'utf8') <= PD.OUT_MAX && !a.out.includes('\uFFFD') && a.out.endsWith('中'), `the 256 KiB cut never splits a character (${Buffer.byteLength(a.out, 'utf8')} bytes kept of ${a.total})`, { cut: a.cut, total: a.total });
  const RELCUT = anchored(SRC, '      if (cut) out = cutAt(out, OUT_MAX);\n', "      if (cut) out = Buffer.from(out, 'utf8').subarray(0, OUT_MAX).toString('utf8');\n", 'the release cut');   // stale-pins: kept (the release's text planted back as the RED)
  const r = await doorOf(world({ out: big }), M.load('src/server/browser-peer-door.js', RELCUT, 'byte-cut')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(r.ok && r.out.endsWith('\uFFFD'), 'RED (the release\'s byte cut): the answer ends in half a character (U+FFFD)');
  const wt = world({ execThrows: true });
  const t = await doorOf(wt).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV }).then(() => 'answered', (e) => String(e && e.message));
  ok(t === 'the runtime threw' && wt.asked.ended === 1 && wt.asked.dialog.length === 1, 'a driver call that throws: the dialog watch armed for it is ENDED (never left armed)', { t, asked: wt.asked });
}
console.log('⑮b row B-98ea unit 2c (r8718 line 4): THE OWNER\'s HAND-BACK NOTE — kept on the holder\'s record, told with its next answer, once');
{
  const DSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const N = { at: clock - 120000, heldMs: 300000, text: 'pick the blue one' };
  const wn = world({ note: { ...N } });
  const d = doorOf(wn);
  const askd = (read) => d.run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV, ...(read ? { read } : {}) }), a1 = await askd([]), a2 = await askd([]), a3 = await askd([NOTE]), a4 = await askd([]);
  ok(a1.ok && a1.handedBack && a1.handedBack.text === N.text && a1.handedBack.at === N.at && a1.handedBack.heldMs === N.heldMs && a1.handedBack.now === clock && a1.handedBack.id === NOTE && a2.ok && a2.handedBack && a2.handedBack.id === NOTE && a3.ok && !a3.handedBack && !a4.handedBack && !a1[PD.TOLD],
    'the holder\'s hand-back note rides its NEXT answer with this side\'s own clock (the asking side says how long ago), and each one after it by the same name, until an ask says that it was read', { a1: a1.handedBack, a2: a2.handedBack, a3: a3.handedBack, a4: a4.handedBack });
  const older = await doorOf(world({ note: { ...N } })).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV }); ok(older.handedBack.id === NOTE && J(older[PD.TOLD]) === J({ browserKey: 'bk-5eed0001', id: NOTE }) && !J(older).includes('bk-5eed0001'), 'an asking side that says nothing of what it read (an older one): its answer names the note for the route, never on the line', older);
  const wr = world({ note: { ...N } });
  const r1 = await doorOf(wr, M.load('src/server/browser-peer-door.js', anchored(DSRC, "      const out = { ...ans, handedBack: { ...n, now: clock } };\n", '      const out = { ...ans };\n', 'the note never handed'), 'u2c-note-unhanded')).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV });
  ok(r1.ok && !r1.handedBack, 'RED (the door that takes the note and hands nothing): the hand-back is never told — ⑮b reads it', r1);
  /** the door's subscription over a stand-in keeper: a linked hand-back (marked peer by the keeper) → what the engine kept */
  const keptBy = (mod) => {
    const fns = [], kept = [];
    mod.create({ keeper: { onHolderUse: () => () => { }, onInput: (fn) => { fns.push(fn); return () => { }; } }, engine: { holderUsed: () => true, noteHandback: (bk, n) => { kept.push({ bk, ...n }); return true; } }, now, log: quiet });
    for (const fn of fns) { fn({ kind: 'handback', peer: true, browserKey: 'bk-5eed0001', profileId: PID, state: { handedBackAt: clock - 1000 }, heldMs: 240000, note: 'the cart is ready' }); fn({ kind: 'handback', browserKey: 'bk-0000000a', profileId: PID, state: { handedBackAt: clock }, heldMs: 1000, note: 'not a linked one' }); fn({ kind: 'takeover', peer: true, browserKey: 'bk-5eed0001', profileId: PID }); }
    return kept;
  };
  const kept = keptBy(PD);
  ok(kept.length === 1 && kept[0].bk === 'bk-5eed0001' && kept[0].at === clock - 1000 && kept[0].heldMs === 240000 && kept[0].text === 'the cart is ready',
    'the keeper\'s LINKED hand-back is kept on that holder\'s record with the owner\'s words; a conversation\'s own hand-back and a takeover keep nothing', kept);
  const keptRed = keptBy(M.load('src/server/browser-peer-door.js', anchored(DSRC, "    if (typeof k.onInput === 'function' && typeof engine.noteHandback === 'function') k.onInput((ev) => {", "    if (false) k.onInput((ev) => {", 'no hand-back subscription'), 'u2c-no-handback-sub'));
  ok(keptRed.length === 0, 'RED (the door without its hand-back subscription): nothing is kept — ⑮b reads it', keptRed);
  // r9069 (3): THE «never told» LINE WHEN IT IS TRUE — the door's lease subscription: a holder's lease detached, or dropped by the
  // reconcile, hands its key to the engine's dropNote at once (the engine's own line: test-peer-link-engine ⑬); any other lease event
  // and an event with no key hand nothing
  const droppedBy = (mod) => {
    const fns = [], dropped = [];
    mod.create({ keeper: { onHolderUse: () => () => { }, onInput: () => () => { }, onLease: (fn) => { fns.push(fn); return () => { }; } }, engine: { holderUsed: () => true, noteHandback: () => true, dropNote: (bk) => { dropped.push(bk); return true; } }, now, log: quiet });
    for (const fn of fns) { fn({ kind: 'detach', browserKey: 'bk-5eed0001', profileId: PID }); fn({ kind: 'lease-dropped', browserKey: 'bk-5eed0002', profileId: PID }); fn({ kind: 'attach', browserKey: 'bk-5eed0003', profileId: PID }); fn({ kind: 'detach', profileId: PID }); }
    return dropped;
  };
  const dropped = droppedBy(PD);
  ok(dropped.join() === 'bk-5eed0001,bk-5eed0002', 'r9069 (3): a holder\'s lease DETACHED or DROPPED hands its key to the engine at once (the waiting note leaves the record and its link says «never told»); an attach, and an event with no key, hand nothing', dropped);
  const droppedRed = droppedBy(M.load('src/server/browser-peer-door.js', anchored(DSRC, "    if (typeof k.onLease === 'function' && typeof engine.dropNote === 'function') k.onLease((ev) => {", "    if (false) k.onLease((ev) => {", 'no drop subscription'), 'r9069-no-drop-sub'));
  ok(droppedRed.length === 0, 'RED (the door without its lease subscription, as 2c had it): a dropped holder\'s note waits for that link\'s next ask — the drop leg reads it', droppedRed);
}

console.log('⑮c 主开发 r20201: THE NOTE STAYS UNTIL IT IS READ — through a run that throws; for an older asking side it goes as its answer went out, and stays where that side was gone before');
await (async () => {
  const N3 = { at: clock - 60000, heldMs: 120000, text: 'kept through a throw' }, wt = world({ execThrows: true, note: { ...N3 } });
  const t = await doorOf(wt).run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV, read: [] }).then(() => 'answered', (e) => String(e && e.message)), left = wt.engine.noteSaid();
  ok(t === 'the runtime threw' && !!left && left.text === N3.text, 'a run that throws after its holder is known leaves the hand-back\'s note on the record', { t, left });
  // the ROUTE (src/routes/peer-link.js, real) over a stand-in door: the answer to an older asking side names its note under TOLD
  const express = require('express'), http = require('node:http'), RSRC = fs.readFileSync(path.join(REPO, 'src/routes/peer-link.js'), 'utf8'), SECRET = 'vslk_' + 'x'.repeat(43);
  const until = async (fn, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 10)); } return !!fn(); };   // a wait's bound, never a verdict
  const routeRun = async (gone, RT) => {
    const went = []; let release = null, inDoor = false, closed = false, answered = false; const gate = new Promise((r) => { release = r; });
    const engine = { held: () => false, linkOf: (sx) => (sx === SECRET ? { link: { id: LINK.id, name: LINK.name } } : null), noteNotKnown: (bk, id) => { went.push([bk, id]); return true; } };
    const door = { TOLD: PD.TOLD, rate: () => null, profiles: () => ({}), run: async () => { inDoor = true; await gate; const a = { ok: true, v: 1, exit: 0, out: 'small', handedBack: { id: NOTE, ...N3, now: clock } }; Object.defineProperty(a, PD.TOLD, { value: { browserKey: 'bk-5eed0001', id: NOTE }, enumerable: false }); return a; } };
    const app = express(); app.use((req, res, next) => { req.socket.once('close', () => { closed = true; }); const json = res.json; res.json = (...x) => { answered = true; return json.apply(res, x); }; next(); }); app.use(RT.create({ engine, door, keeper: () => null, authEnabled: () => true, address: () => null, now, log: quiet }).router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); let ended = false;
    try {
      const body = JSON.stringify({ v: 1, ask: 'browser.run', conversation: CONV, profile: PID, argv: ARGV }), q = http.request({ host: '127.0.0.1', port: srv.address().port, method: 'POST', path: '/api/peer-link/ask', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), Authorization: `Bearer ${SECRET}` } });
      q.on('error', () => { }); q.on('response', (r) => { r.resume(); r.on('end', () => { ended = true; }); }); q.end(body); await until(() => inDoor); if (gone) { q.destroy(); await until(() => closed); }
      release(); await until(() => (gone ? answered : ended && went.length)); await new Promise((r) => setTimeout(r, 30)); return went;
    } finally { srv.closeAllConnections?.(); await new Promise((r) => srv.close(() => r())); }
  };
  const RT = require('../src/routes/peer-link.js'), gone = await routeRun(true, RT), sent = await routeRun(false, RT); ok(!gone.length && J(sent) === J([['bk-5eed0001', NOTE]]), 'an older asking side: its answer went out, and the note goes, once; it was gone before the answer, and the note stays', { gone, sent });
  const red = await routeRun(true, M.load('src/routes/peer-link.js', anchored(RSRC, 'if (told && !(res.destroyed || (req.socket && req.socket.destroyed))) res.on(', "if (told) { engine.noteNotKnown(told.browserKey, told.id); } if (false) res.on(", 'let go at once'), 'r20201-let-go')); ok(red.length === 1, 'RED (a route that lets it go whoever is there): that side was gone, and the note with it', red);
})().catch((e) => ok(false, '⑮c threw', e && (e.stack || e.message)));

console.log('⑮ the stand-ins answer in the real shape, both ways (主开发 r7813 (2), r7853 (4))');
{
  // MADE BY THEIR MAKERS (no typed answer): the profile's grant (src/browser-profiles.js useOfRows), the paused answer
  // (src/browser-takeover.js browserPausedRefusal), the dialog answer's passkey and prompt blocks (passkeyBlock, promptBlock).
  // TYPED, each pinned BOTH WAYS to the real function's text — the stand-in's OWN answer handed in, the fields the real one always
  // carries required: no maker, or one that builds the answer only inside a whole keeper / runtime / engine
  const w = world(), wr = world({ road: ROAD_REFUSED }), wt = world({ scrubTooLarge: true }), wf = world({ scrubRefused: true });
  await w.keeper.attach({ profileId: PID, browserKey: 'bk-5eed0001', peer: { link: LINK.id, key: CONV.key } });
  const frame = await w.bracket.dialogAnswerFor(null, { browserKey: 'bk-5eed0001' }, PID, { arm: true });
  const K = 'src/server/browser-keeper.js', E = 'src/server/peer-link-engine.js', R = 'src/routes/browser.js', DW = 'src/server/browser-dialogs.js';
  const TW = [
    { what: 'keeper.namedIds', file: K, at: 'namedIds: () =>', answer: w.keeper.namedIds(), required: [] },
    { what: 'keeper.peerRoadOf (a road)', file: K, at: '  function peerRoadOf(profileId, browserKey) {', answer: w.keeper.peerRoadOf(), required: ['ok'] },
    { what: 'keeper.peerRoadOf (a refusal)', file: K, at: '  function peerRoadOf(profileId, browserKey) {', answer: wr.keeper.peerRoadOf(), required: ['ok', 'code', 'why', 'error'] },
    { what: 'keeper.leasesFor (the lease the attach made)', file: 'src/browser-profiles.js', at: 'function decideAttach({ profile, leases,', answer: w.keeper.leasesFor('bk-5eed0001')[0], required: ['profileId', 'browserKey', 'sessionId', 'targetId', 'since', 'input', 'viewers', 'carrierLostAt', 'peer'] },
    { what: 'keeper.execForLease (the runtime\'s answer)', file: 'src/browser-facts.js', at: '  const runWith = (args, extra, { timeout = 15000, cli = null, attach = null } = {}, ctype = null) => new Promise((resolve) => {', answer: await w.keeper.execForLease(PID, 'bk-5eed0001', ARGV, {}), required: ['ok', 'code', 'stdout', 'stderr', 'json', 'error'] },
    { what: 'dialogs.scrubOutput (clean)', file: DW, at: '  function scrubOutput(target, raw) {', answer: await w.dialogs.scrubOutput(null, { out: 'x', err: '' }), required: ['out', 'err', 'changed'] },
    { what: 'dialogs.scrubOutput (over its bound)', file: DW, at: '  function scrubOutput(target, raw) {', answer: await wt.dialogs.scrubOutput(null, { out: 'x', err: '' }), required: ['refused', 'tooLarge', 'cap', 'sizes'] },
    { what: 'dialogs.scrubOutput (refused)', file: DW, at: '  function scrubOutput(target, raw) {', answer: await wf.dialogs.scrubOutput(null, { out: 'x', err: '' }), required: ['refused', 'sizes'] },
    { what: 'engine.holderFor', file: E, at: "  async function holderFor({ link, key, name = '' } = {}) {", answer: await w.engine.holderFor({}), required: ['ok', 'browserKey', 'created'] },
    { what: 'engine.holderOf (the holder\'s record)', file: E, at: '    st.holders[bk] = { link, key: String(key)', answer: w.engine.holderOf('bk-5eed0001'), required: ['link', 'key', 'name', 'at', 'lastUsedAt'] },
    { what: 'bracket.dialogAnswerFor (its frame)', file: R, at: 'async function dialogAnswerFor(', answer: frame && frame.dialog, required: ['watched', 'profileId', 'passkey', 'prompt', 'open', 'text', 'notes', 'stuck', 'blind', 'unattributed', 'loading', 'loop', 'loopShared'] },
    { what: 'bracket.dialogTargetFor', file: R, at: 'function dialogTargetFor(k, f, profileId) {', answer: w.bracket.dialogTargetFor(), required: ['ok', 'profileId', 'ephemeral', 'sessionId', 'browserKey'] },
    { what: 'bracket.foreignOf', file: R, at: 'function foreignOf(f) {', answer: w.bracket.foreignOf(), required: ['ids', 'pids'] },
    { what: 'dialogs.answer (a page dialog answered)', file: DW, at: '  async function answer({ profileId, browserKey = \'\',', answer: await world({ facts: { open: { type: 'confirm', message: 'Delete the draft?' } } }).dialogs.answer(null, { accept: true }), required: ['ok', 'dialog', 'text'] },
    { what: 'dialogs.answer (no page dialog open)', file: DW, at: '  async function answer({ profileId, browserKey = \'\',', answer: await w.dialogs.answer(null, { accept: true }), required: ['ok', 'code', 'error'] },
    { what: 'dialogs.liveFillVerdictFor (no fill)', file: DW, at: '  function liveFillVerdictFor(target, {', answer: w.dialogs.liveFillVerdictFor(null, {}), required: ['ok'] },
    { what: 'dialogs.liveFillVerdictFor (a fill stands)', file: DW, at: '  function liveFillVerdictFor(target, {', answer: world({ fillRefused: true }).dialogs.liveFillVerdictFor(null, {}), required: ['ok', 'code', 'error'] },
    { what: 'dialogs.recheckPostLiftFor', file: DW, at: '  async function recheckPostLiftFor(target, {', answer: await w.dialogs.recheckPostLiftFor(null, {}), required: ['ok', 'refilled'] },
  ];
  const p = standInTwins(REPO, TW);
  ok(p.length === 0, `THE STAND-INS' TWINS, BOTH WAYS: ${TW.length} answers typed by hand, each field named in its real function's text and every field the real answer always carries carried (${TW.map((x) => x.what).join(' · ')}); 3 more made by their makers (the grant, the paused answer, the dialog answer's blocks)`, p);
  const RED1 = standInTwins(REPO, [{ what: 'bracket.dialogTargetFor, an answer with a field the real one has not', file: R, at: 'function dialogTargetFor(k, f, profileId) {', answer: { ...w.bracket.dialogTargetFor(), grantUntil: 0 }, required: ['ok', 'profileId', 'ephemeral', 'sessionId', 'browserKey'] }]);
  ok(RED1.length === 1 && /«grantUntil»/.test(RED1[0]), `RED as it must be: a stand-in answering a field its real function never answers is named — ${RED1[0]}`);
  const RED2 = standInTwins(REPO, [{ what: 'bracket.dialogAnswerFor, its frame without the passkey block (the r7813 fault)', file: R, at: 'async function dialogAnswerFor(', answer: { watched: true }, required: ['watched', 'passkey'] }]);
  ok(RED2.length === 1 && /LEAVES OUT «passkey»/.test(RED2[0]), `RED as it must be: a stand-in LEAVING OUT a field the real answer always carries is named — ${RED2[0]}`);
}
console.log('⑯ 主开发 r9071 (2): THE TWO REAL SIDES MEET — the REAL asking client and the REAL owning route, engine and door over a loopback listener of the suite\'s own');
await (async () => {
  // the lines are real on both sides (no stand-in line): the owning side's route (src/routes/peer-link.js) over the real engine and the real
  // door, the asking side's client (src/server/browser-peer-client.js). Under the door the world's keeper and dialogs stand in (this
  // suite's own, pinned both ways in ⑮); the client's road is a plain fetch on loopback in the fence's own answer shape (the egress fence
  // refuses this machine's own address by design — its rule is not what meets here)
  const express = require('express'); const http = require('node:http'); const os = require('node:os');
  const E = require('../src/server/peer-link-engine.js'), PC = require('../src/server/browser-peer-client.js'), RT = require('../src/routes/peer-link.js');
  const RSRC = fs.readFileSync(path.join(REPO, 'src/routes/peer-link.js'), 'utf8');
  const writerOf = () => { const W = { produce: null, file: null, dirty(file, o) { W.file = file; W.produce = o.produce; }, async durable(file) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, W.produce()); if (W.onW) W.onW(); return true; } }; return W; };
  const loopback = async (url, o = {}) => { try { const r = await fetch(url, { method: o.method || 'GET', headers: o.headers, body: o.body }); return o.as === 'bytes' ? { ok: r.ok, status: r.status, body: Buffer.from(await r.arrayBuffer()), headers: Object.fromEntries(r.headers), cut: false, sent: true } : { ok: r.ok, status: r.status, body: await r.text(), cut: false, sent: true }; } catch (e) { return { ok: false, code: 'unreachable', sent: false, error: String(e && e.message) }; } };
  const meet = async (routeMod, tag) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peer-meet-' + tag + '-'));
    const state = { w: null, asks: 0 };
    try {
      const e = E.create({ dataDir: path.join(dir, 'a'), now, log: quiet, writer: writerOf(), keyTaken: () => false, hasLease: () => false }); await e.ready();
      const brk = { dialogAnswerFor: (...a) => state.w.bracket.dialogAnswerFor(...a), dialogTargetFor: (...a) => state.w.bracket.dialogTargetFor(...a), endVerb: (...a) => state.w.bracket.endVerb(...a), foreignOf: (...a) => state.w.bracket.foreignOf(...a) };
      const door = PD.create({ keeper: () => state.w && state.w.keeper, dialogs: () => state.w && state.w.dialogs, engine: e, bracket: brk, now, log: quiet });
      const app = express(); app.use((req, _res, next) => { if (req.path === '/api/peer-link/ask') state.asks++; next(); });
      const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const origin = `http://127.0.0.1:${srv.address().port}`;
      app.use(routeMod.create({ engine: e, door, keeper: () => state.w && state.w.keeper, grants: () => null, authEnabled: () => true, address: () => origin, serverSetting: () => undefined, now, log: quiet }).router);
      const entries = new Map();
      const V = { secretPut: (en, s) => { entries.set(en, String(s)); return { ok: true }; }, secretGet: (en) => (entries.has(en) ? { ok: true, value: Buffer.from(entries.get(en)) } : { ok: false, code: 'no_entry' }), secretDrop: (en) => { entries.delete(en); }, state: () => 'unlocked', secretNames: () => [...entries.keys()].map((name) => ({ name })) };
      const c = PC.create({ dataDir: path.join(dir, 'b'), wss: { clients: new Set() }, vault: () => V, writer: writerOf(), fenced: loopback, now, allowPrivate: () => true, log: quiet });
      try {
        const m = await e.mint({ address: origin, name: 'Desk A' });
        const pr = await c.pair(m.code, { name: 'Desk B' });
        const linkId = pr && pr.link ? pr.link.id : null;
        state.w = world({ linkId });
        const st = await c.ask(linkId, 'status', { conversation: CONV });
        const pf = await c.ask(linkId, 'browser.profiles', { conversation: CONV });
        const run = await c.ask(linkId, 'browser.run', { conversation: CONV, profile: PID, argv: ARGV });
        const asksAtRun = state.asks;   // the asks before the first command (the red's own count — later asks, the picture's included, are not its)
        const refusedThere = await c.ask(linkId, 'browser.run', { conversation: CONV, profile: OTHER, argv: ARGV });
        state.w = world({ linkId, execFailed: true });
        const failed = await c.ask(linkId, 'browser.run', { conversation: CONV, profile: PID, argv: ARGV });
        state.w = world({ linkId, picture: { ok: true, png: PNG4, width: 4, height: 3, ratio: 1, painted: 1 } });   // row B-98ea unit 2d C4b: one picture, end to end
        const pic = await c.ask(linkId, 'browser.run', { conversation: CONV, profile: PID, argv: ['screenshot'] });
        state.w = world({ linkId, paused: clock - 2 * 60000 });
        const paused = await c.ask(linkId, 'browser.run', { conversation: CONV, profile: PID, argv: ARGV });
        state.w = world({ linkId });
        const bk = (((e.list().find((l) => l.id === linkId) || {}).holders) || [])[0];
        if (bk && typeof e.noteHandback === 'function') e.noteHandback(bk.browserKey, { at: clock - 3 * 60000, heldMs: 4 * 60000, text: 'the cart is ready' });
        const told = await c.ask(linkId, 'browser.run', { conversation: CONV, profile: PID, argv: ARGV });
        const after = await c.ask(linkId, 'browser.run', { conversation: CONV, profile: PID, argv: ARGV });
        return { picture: !!(pic && pic.ok && Buffer.isBuffer(pic.picture) && pic.picture.equals(PNG4) && pic.width === 4 && pic.height === 3), pair: !!(pr && pr.ok), verbs: pr && pr.link ? pr.link.verbs.length : 0, status: st.ok, profiles: pf.ok && JSON.stringify(pf.profiles || []).includes(PID), run: run.ok && run.code === 0 && /Orders/.test(String(run.out)), refused: refusedThere.code,
          exit: failed.ok ? failed.code : `refused ${failed.code}`, paused: { code: paused.code, said: /has been driving this browser for 2 min/.test(String(paused.error)) }, told: /took this browser over and handed it back 3 min ago, after 4 min — read the page before acting; the owner's note: «the cart is ready»/.test(String(told.out)), once: !/handed it back/.test(String(after.out)), asks: asksAtRun, firstRun: run };
      } finally { await new Promise((r) => srv.close(() => r())); }
    } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* */ } }
  };
  const g = await meet(RT, 'real');
  ok(g.pair && g.verbs > 10 && g.status && g.profiles && g.run, `the pair (its line states ${g.verbs} verbs), the status, the profiles and ONE COMMAND THAT RUNS — the real client against the real route, engine and door`, g);
  ok(g.picture === true, 'row B-98ea unit 2d C4b: ONE PICTURE end to end — the real route\'s bytes and header, read by the real client as the covered picture with its size', g.picture);
  ok(g.refused === 'not_granted', `one the owning side refuses reaches the asking side by its code (${g.refused})`, g);
  ok(g.exit === 1, `a command that failed there reads exit 1 here (the run line's \`exit\` — \`code\` was read and never written) (${g.exit})`, g);
  ok(g.paused.code === 'browser_paused' && g.paused.said && g.told && g.once, '2c on the train: the paused line says who and for how long; a hand-back\'s note is told once, with the owner\'s words', g);
  const RELEASE_PAIR = "    res.json({ ok: true, v: 1, link: r.link, name: r.name, asks: PL.ASKS, limits: LIMITS });\n";
  const r = await meet(M.load('src/routes/peer-link.js', anchored(RSRC, "    res.json(PL.pairLine({ link: r.link, name: r.name, limits: LIMITS }));   // 主开发 r9071: the line both sides read, by its ONE maker (its verbs stated)\n", RELEASE_PAIR, 'the pair line without verbs'), 'pair-no-verbs'), 'red');
  ok(!r.run && r.firstRun && r.firstRun.code === 'peer_verb_refused' && r.asks <= 2, `RED (the pair line without verbs, as it stood): the first command is refused on the asking side before it is sent (${r.firstRun && r.firstRun.code}; the ask door met ${r.asks} time(s) — the status and the profiles only)`, { code: r.firstRun && r.firstRun.code, asks: r.asks });
})().catch((e) => ok(false, '⑯ the meeting threw', e && (e.stack || e.message)));

console.log('⑯b 主开发 r20201: THE OWNER\'s WORDS AT A HAND-BACK, over two real sides — the line breaks, a side starts again, the other one never comes back: they are read once, or the owner sees that they were not');
await (async () => {
  const express = require('express'), http = require('node:http'), os = require('node:os'), FP = 'src/server/peer-link-engine.js', FD = 'src/server/browser-peer-door.js', FC = 'src/server/browser-peer-client.js', read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const MODS = { E: require('../' + FP), PD, PC: require('../' + FC), RT: require('../src/routes/peer-link.js') }, WORDS = 'the cart is ready', SAYS = /handed it back .*the owner's note: «the cart is ready»/;
  const writer = () => ({ dirty(file, o) { this.p = o.produce; }, async durable(file) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, this.p()); return true; } });
  const sides = async (over = {}) => {
    const D = { ...MODS, ...over }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peer-words-')), s = { w: null, line: 'whole', bodies: [] }, entries = new Map();
    const V = { secretPut: (en, x) => { entries.set(en, String(x)); return { ok: true }; }, secretGet: (en) => (entries.has(en) ? { ok: true, value: Buffer.from(entries.get(en)) } : { ok: false, code: 'no_entry' }), secretDrop: (en) => { entries.delete(en); }, state: () => 'unlocked', secretNames: () => [...entries.keys()].map((name) => ({ name })) };
    // the road, in the fence's own answers. `breaks`: this side is gone as the head of the answer arrives · `forgets`: what it read is not said · `older`: it knows of no such thing
    const road = (url, o) => new Promise((done) => {
      const u = new URL(url); let body = o.body; const b = JSON.parse(body); if (b.ask === 'browser.run') { if (s.line === 'forgets') b.read = []; if (s.line === 'older') delete b.read; body = JSON.stringify(b); s.bodies.push(b); }
      const q = http.request({ host: u.hostname, port: u.port, path: u.pathname, method: 'POST', agent: false, headers: { ...o.headers, 'content-length': Buffer.byteLength(body) } }); q.on('error', () => done({ ok: false, code: 'lost', error: 'the answer broke off' }));
      q.on('response', (r) => { if (s.line === 'breaks' && b.ask === 'browser.run') { q.destroy(); done({ ok: false, code: 'lost', error: 'the answer broke off' }); return; } let text = ''; r.setEncoding('utf8'); r.on('data', (d) => { text += d; }); r.on('end', () => done({ ok: r.statusCode === 200, status: r.statusCode, body: text, cut: false, sent: true })); }); q.end(body);
    });
    const owner = async () => { if (s.srv) { s.srv.closeAllConnections(); await new Promise((r) => s.srv.close(r)); }
      const e = D.E.create({ dataDir: path.join(dir, 'a'), now, log: quiet, writer: writer(), keyTaken: () => false, hasLease: () => true }); await e.ready(); s.e = e;
      const br = Object.fromEntries(['dialogAnswerFor', 'dialogTargetFor', 'endVerb', 'foreignOf'].map((n) => [n, (...a) => s.w.bracket[n](...a)])), door = D.PD.create({ keeper: () => s.w && s.w.keeper, dialogs: () => s.w && s.w.dialogs, engine: e, bracket: br, now, log: quiet }), app = express();
      app.use(D.RT.create({ engine: e, door, keeper: () => s.w && s.w.keeper, grants: () => null, authEnabled: () => true, address: () => s.origin, serverSetting: () => undefined, now, log: quiet }).router); s.srv = http.createServer(app); s.port = s.port || await freePort(); await new Promise((r) => s.srv.listen(s.port, '127.0.0.1', r)); s.origin = `http://127.0.0.1:${s.port}`; };
    const asker = () => { s.c = D.PC.create({ dataDir: path.join(dir, 'b'), wss: { clients: new Set() }, vault: () => V, writer: writer(), fenced: road, now, allowPrivate: () => true, log: quiet }); };
    await owner(); asker(); const m = await s.e.mint({ address: s.origin, name: 'Desk A' }), pr = await s.c.pair(m.code, { name: 'Desk B' }); s.id = pr.link.id; s.w = world({ linkId: s.id });
    /** one command of the agent: what it reads. `stopped`: the command is gone before the answer comes back to it */
    const command = async ({ stopped = false, keep = false } = {}) => { const a = await s.c.ask(s.id, 'browser.run', { conversation: CONV, profile: PID, argv: ARGV }), reached = a[D.PC.DELIVERED]; if (reached && !keep) reached(!stopped); return { text: stopped ? '' : String(a.out || a.error || ''), says: !stopped && SAYS.test(String(a.out || a.error || '')), code: a.code, reached }; };
    const row = () => s.e.list().find((l) => l.id === s.id), holder = () => row().holders[0]; await command(); s.back = (text = WORDS) => s.e.noteHandback(holder().browserKey, { at: clock - 60000, heldMs: 120000, text });
    return { s, command, row, holder, owner, asker, on: async (line, o) => { s.line = line; const r = await command(o); s.line = 'whole'; return r; }, end: async () => { s.srv.closeAllConnections(); await new Promise((r) => s.srv.close(r)); fs.rmSync(dir, { recursive: true, force: true }); } };
  };
  const play = async (fn, over) => { const w = await sides(over); try { return await fn(w); } finally { await w.end(); } }, lines = (w) => w.row().untold.map((u) => [u.unknown === true, u.why || '']);
  const broke = (over) => play(async (w) => { w.s.back(); const lost = await w.on('breaks'), waits = w.holder().noteWaits, again = await w.command(), then = await w.command(), rest = w.holder().noteWaits; return { lost: [lost.code, lost.says], waits, again: again.says, then: then.says, rest, lines: lines(w) }; }, over);
  const g = await broke(), one = J({ lost: ['outcome_unknown', false], waits: true, again: true, then: false, rest: false, lines: [] }); ok(J(g) === one, 'the line breaks as the answer goes out: the words wait, come with the next answer, and are read once', g);
  const WAS = { PD: M.load(FD, anchored(read(FD), 'n = engine.noteSaid(told.bk, { one: !Array.isArray(args.read) });', 'n = engine.noteSaid(told.bk); if (n) engine.noteRead(told.bk, [n.id]);', 'handed is read'), 'r20201-as-it-was') }, r = await broke(WAS); ok(!r.again && !r.then && !r.waits && !r.lines.length, 'RED CONTROL (handed to the system counts as read): the words are gone, and neither side says it', r);
  const twice = (over) => play(async (w) => { w.s.back(); const first = await w.command(), again = await w.on('forgets'), third = await w.command(); return [first.says, again.says, third.says, w.holder().noteWaits]; }, over);
  const t2 = await twice(), ONCE = { PC: M.load(FC, anchored(read(FC), ' || heardBy(r, key).includes(id)) return null;', ') return null;', 'told as it comes'), 'r20201-told-twice') }, t2r = await twice(ONCE); ok(J(t2) === J([true, false, false, false]) && t2r[1] === true, 'that it was read is lost on the way: the words come again, and the agent hears them once. RED CONTROL (told as it comes): twice', { t2, t2r });
  const both = await play(async (w) => { w.s.back(); const a = await w.command({ keep: true }), b = await w.command(); a.reached(false); const c = await w.command(); return [a.says, b.says, c.says, w.holder().noteWaits]; }); ok(J(both) === J([true, false, true, true]), 'two answers under way at once: one of them says it; it broke off at its agent, so the next one says it', both);
  const stop = await play(async (w) => { w.s.back(); await w.command({ stopped: true }); const a = await w.command(), b = await w.command(); return [a.says, b.says, w.holder().noteWaits]; }); ok(J(stop) === J([true, false, false]), 'the agent\'s command was stopped while it waited for the answer: nobody read it, and the next one does', stop);
  const starts = async (over) => play(async (w) => { w.s.back(); await w.on('breaks'); await new Promise((x) => setTimeout(x, 5)); await w.owner(); const waits = w.holder().noteWaits, a = await w.command(); await new Promise((x) => setTimeout(x, 5)); w.asker(); const b = await w.on('forgets'), c = await w.command(); return [waits, a.says, b.says, c.says, w.holder().noteWaits]; }, over);
  const st = await starts(), FORGETS = { PC: M.load(FC, anchored(read(FC), '...((h) => (h.length ? { heard: h } : {}))(heardFrom(r.heard))', '', 'a start forgets what was read'), 'r20201-forgets') }, str = await starts(FORGETS); ok(J(st) === J([true, true, false, false, false]) && str[2] === true, 'the owner\'s VibeSpace starts again with the words still unread: they are there, and told; the other one starts again behind them: not told twice. RED CONTROL (a start forgets what was read): twice', { st, str });
  const never = await play(async (w) => { w.s.back(); const h = w.holder(), waits = [h.noteWaits, h.noteAt === clock - 60000]; w.s.e.dropNote(h.browserKey); const untold = lines(w); w.s.back(); await w.on('breaks'); w.s.e.dropNote(h.browserKey); return { waits, untold, then: lines(w).slice(1), rest: w.holder().noteWaits }; });
  ok(J(never) === J({ waits: [true, true], untold: [[false, '']], then: [[true, '']], rest: false }), 'the other one never comes back: the owner sees that the words wait, and as its holder ends, that they were never told, or that it never said it read them', never);
  const old = await play(async (w) => { w.s.back(); const a = await w.on('older'), b = await w.on('older'); return [a.says, b.says, w.holder().noteWaits, lines(w), w.s.bodies.at(-1).read]; }); ok(J(old) === J([true, false, false, [[true, 'older']], undefined]), 'an older VibeSpace: told once, and the owner sees that it is not known', old);
  const LINE = (x) => [...x.text.matchAll(/the owner's note: «(w\d)»/g)].map((m) => m[1]).join(' '), many = (over) => play(async (w) => { for (const x of ['w1', 'w2']) w.s.back(x); const a = await w.on('breaks'), b = await w.command(), c = await w.command(); for (const x of ['w3', null, 'w4']) w.s.back(x); const d = await w.command(), e = await w.command(); return [LINE(a), LINE(b), LINE(c), LINE(d), LINE(e), w.holder().noteWaits, lines(w)]; }, over);
  const mm = await many(), LAST = { E: M.load(FP, anchored(read(FP), 'const list = [...notesOf(x).filter((o) => o.text), noteOf(', 'const list = [noteOf(', 'the newest alone'), 'r20201-newest-alone') }, mmr = await many(LAST); ok(J(mm) === J(['', 'w1 w2', '', 'w3 w4', '', false, []]) && mmr[1] === 'w2' && !mmr[6].length, 'handed back twice before it was read: both are told, in their order, once, and no line is left. RED CONTROL (the newest alone): the first words are gone, and nobody says it', { mm, mmr });
  const full = await play(async (w) => { for (const x of ['w1', 'w2', 'w3', 'w4', 'w5']) w.s.back(x); const a = await w.command(); return [LINE(a), lines(w)]; }); ok(J(full) === J(['w2 w3 w4 w5', [[false, 'newer']]]), 'more than wait at once: the oldest leaves its line', full);
  const olds = await play(async (w) => { for (const x of ['w1', 'w2']) w.s.back(x); const a = await w.on('older'), b = await w.on('older'), c = await w.on('older'); return [LINE(a), LINE(b), LINE(c), lines(w), w.holder().noteWaits]; }); ok(J(olds) === J(['w1', 'w2', '', [[true, 'older'], [true, 'older']], false]), 'an older VibeSpace is told them one after the other', olds);
  const seen = await play(async (w) => { const at = () => { const h = w.holder(); return [h.noteWaits, h.noteSent === true]; }; w.s.back(); const a = at(), r1 = await w.command(), b = at(); await w.command(); const c = at(); return [a, r1.says, b, c]; }); ok(J(seen) === J([[true, false], true, [true, true], [false, false]]), 'what the owner sees: not sent yet; sent, and not confirmed while its agent has read it and asks nothing more; gone once it said so', seen);
  const B = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'), door = B.slice(B.indexOf("router.post('/api/agent/browser/peer-run'"), B.indexOf("router.post('/api/agent/browser/resolve'")); ok(/\.toldBy\(a, req, res\);\n\s*res\.status\(/.test(door), 'the agent\'s door hands each answer to that one judge before it goes out');
  const hop = async (gone) => { const seen = []; let rel = null, inside = false; const gate = new Promise((x) => { rel = x; }), srv = http.createServer(async (req, res) => { inside = true; await gate; MODS.PC.toldBy({ [MODS.PC.DELIVERED]: (v) => seen.push(v) }, req, res); res.end('{}'); }); const port = await freePort(); await new Promise((x) => srv.listen(port, '127.0.0.1', x)); let over = false; const q = http.get({ port, host: '127.0.0.1', agent: false }, (x) => { x.resume(); x.on('end', () => { over = true; }); }); q.on('error', () => { over = true; }); while (!inside) await new Promise((x) => setTimeout(x, 5)); if (gone) q.destroy(); await new Promise((x) => setTimeout(x, 30)); rel(); for (let i = 0; i < 200 && !(over && seen.length); i++) await new Promise((x) => setTimeout(x, 5)); srv.closeAllConnections(); await new Promise((x) => srv.close(x)); return seen; };
  const hops = [await hop(false), await hop(true)]; ok(J(hops) === J([[true], [false]]), 'an answer that went out to its command reached it; one whose command was gone reached nobody', hops);
})().catch((e) => ok(false, '⑯b threw', e && (e.stack || e.message)));

console.log('⑰ row B-98ea unit 2d C4a: THE PICTURE — the run\'s gates, no standing fact, the keeper\'s capture, its bytes and one header; the note never rides it');
await (async () => {
  const DSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const PLm = require('../src/peer-link.js'), PVm = require('../src/browser-peer-verbs.js'), PPm = require('../src/browser-peer-picture.js');
  const PNG8 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const SHOT = ['screenshot'];
  const TAKEN = { ok: true, png: PNG8, width: 100, height: 60, ratio: 1, painted: 3 };
  const shot = (w, mod = PD) => doorOf(w, mod).run({ link: LINK, conversation: CONV, profile: PID, argv: SHOT });
  const w = world({ picture: TAKEN });
  const a = await shot(w);
  ok(a.ok && Buffer.isBuffer(a.picture) && a.picture.equals(PNG8) && a.line.width === 100 && a.line.height === 60 && a.line.at === clock && a.line.lease === 'new' && !('out' in a),
    'the picture answers its covered bytes and a small line (its size, the lease, this side\'s clock) — no text', { line: a.line });
  ok(w.asked.exec.length === 0 && w.asked.picture.length === 1 && w.asked.picture[0].pid === PID && w.asked.picture[0].bk === 'bk-5eed0001' && w.asked.picture[0].o.since === clock && w.asked.attach.length === 1,
    'taken by the keeper\'s capture on the holder\'s road (pictureForLease, since the ask began) — never the driver\'s own screenshot (no driver call)', { picture: w.asked.picture, exec: w.asked.exec.length });
  ok(w.asked.audit.length === 1 && w.asked.audit[0].ok === true && w.asked.audit[0].peer === LINK.id && w.asked.dialog.some((o) => o.ended === true), 'its audit line names the link; the dialog watch armed for it is ended', { audit: w.asked.audit, dialog: w.asked.dialog });
  // A PICTURE PASSES NO STANDING FACT — each by its why, the capture never asked
  const SCENES = [['a page dialog open', { open: { id: 'dl-1', type: 'confirm' } }, 'dialog_open'], ['a tab the watch cannot see into', { blind: true }, 'watch_blind'], ['a dialog the watch cannot place', { unattributed: true }, 'watch_blind'],
    ['a navigation loop (a loop\'s way out for the person\'s own command line, never for a linked asker)', { loop: { urls: ['https://shop.example/a', 'https://shop.example/b'], readable: false } }, 'page_loop'], ['a loop on a shared browser', { loopShared: true }, 'page_loop'],
    ['a page that answers nothing', { pageBusy: { code: 'page_busy', text: 'the page answers nothing', silent: [], popups: [], boundMs: 3000 } }, 'page_busy'], ['Chrome\'s own window', { native: { kind: 'beforeunload', text: 'Leave site?' } }, 'native_dialog']];
  for (const [label, facts, why] of SCENES) {
    const ws = world({ picture: TAKEN, facts });
    const r = await shot(ws);
    ok(!r.ok && r.code === 'peer_needs_owner' && r.why === why && ws.asked.picture.length === 0, `${label}: peer_needs_owner (${why}) — no picture taken`, r);
  }
  const wsec = world({ picture: TAKEN, facts: { scrubOutput: true } }); const rsec = await shot(wsec);
  ok(!rsec.ok && rsec.code === 'picture_unreadable' && !rsec.why && wsec.asked.picture.length === 0 && Object.prototype.hasOwnProperty.call(PPm.UNREADABLE_WHYS, PD.pictureFence({ dialog: {}, scrubOutput: true }).why),
    'a profile whose vault secrets the text road scrubs: picture_unreadable (its why, secret_on_page, said on this side only) — a filled name may be painted where no box covers it', rsec);
  const wun = world({ picture: TAKEN, unread: true }); const run = await shot(wun);
  const wfill = world({ picture: TAKEN, fillRefused: true }); const rfill = await shot(wfill);
  ok(run.code === 'peer_needs_owner' && run.why === 'not_read' && rfill.code === 'peer_needs_owner' && rfill.why === 'fill_fence' && wun.asked.picture.length === 0 && wfill.asked.picture.length === 0,
    'a dialog answer not read (a picture is no reading verb) and a vault fill standing: peer_needs_owner — no picture taken', { run, rfill });
  const LOOPRED = MC4(DSRC, "  if (d.loop || d.loopShared) return { code: 'peer_needs_owner', why: 'page_loop' };\n", '', 'c4a-loop');
  const wl = world({ picture: TAKEN, facts: SCENES[3][1] }); const rl = await shot(wl, LOOPRED);
  ok(rl.ok === true && wl.asked.picture.length === 1, 'RED (a door whose picture passes a loop as the person\'s own command line does): a page in a loop is pictured — ⑰ reads it', { ok: rl.ok });
  // the lease read again after the capture; the keeper's refusals cross by the closed codes
  const wg = world({ picture: TAKEN, pictureLeaseGone: true }); const rg = await shot(wg);
  ok(!rg.ok && rg.code === 'grant_ended' && !rg.picture, 'the lease gone while the capture ran (untick, End link): grant_ended and NO bytes', rg);
  const AFTERRED = MC4(DSRC, '        if (after) return after;\n', '', 'c4a-no-after');
  const wgr = world({ picture: TAKEN, pictureLeaseGone: true }); const rgr = await shot(wgr, AFTERRED);
  ok(rgr.ok === true && Buffer.isBuffer(rgr.picture), 'RED (a door that does not read the lease again after the capture): the bytes of a page whose lease was taken away leave — ⑰ reads it', { ok: rgr.ok });
  const codes = [];
  for (const c of ['picture_busy', 'picture_too_large', 'picture_unreadable', 'browser_interrupted', 'scope_unavailable', 'grant_ended', 'browser_no_cdp', 'not_attached']) { const wc = world({ picture: { ok: false, code: c, why: 'moved' } }); const rc = await shot(wc); codes.push([c, rc.code, rc.why || null]); }
  ok(codes.every(([c, got, why]) => got === (PD.PICTURE_ANSWERS.includes(c) ? c : 'picture_unreadable') && why === null) && PD.PICTURE_ANSWERS.length === 13 && require('../src/browser-peer-picture.js').PART_CODES.every((c) => PD.PICTURE_ANSWERS.includes(c)),   // unit 2e: + the five part codes
    `the keeper's refusal crosses by its closed code (${PD.PICTURE_ANSWERS.join(', ')}); any other is picture_unreadable — the why never crosses`, codes);
  // 主开发 r9999 (3): A RATIO REFUSAL's NUMBERS reach this side's own warn line — numbers only, each by its name; a word the detail
  // carries (never numbers) is not said; the answer keeps only the code
  const warns = [];
  const wq = world({ picture: { ok: false, code: 'picture_unreadable', why: 'ratio', detail: { scale: 2, readScale: 1, dpr: 1.5, innerH: 900, imageH: 1350, page: 'typed words' } } });
  const rq = await PD.create({ keeper: wq.keeper, dialogs: wq.dialogs, engine: wq.engine, bracket: wq.bracket || { dialogAnswerFor: 1 }, now, log: { log() { }, error() { }, warn: (l) => warns.push(String(l)) } }).run({ link: LINK, conversation: CONV, profile: PID, argv: SHOT });
  const wl1 = warns.find((l) => l.includes('a picture NOT TAKEN')) || '';
  ok(!rq.ok && rq.code === 'picture_unreadable' && !rq.why && !('detail' in rq) && wl1.includes('(ratio)') && wl1.includes('scale 2, readScale 1, dpr 1.5, innerH 900, imageH 1350') && !wl1.includes('typed words'),
    'a ratio refusal\'s numbers (the two scales, the device ratio, the window, the image) are said on the owning side\'s own warn line, each by its name — never a word, never on the answer', { warn: wl1, rq });
  // r9077 (1): THE NOTE NEVER RIDES A PICTURE — a note waiting, a picture asked, the note still there, then told ONCE with the next answer with words
  const N = { at: clock - 60000, heldMs: 120000, text: 'the blue one, please' };
  const wn = world({ picture: TAKEN, note: { ...N } }); const dn = doorOf(wn);
  const p1 = await dn.run({ link: LINK, conversation: CONV, profile: PID, argv: SHOT }), t1 = await dn.run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV }), t2 = await dn.run({ link: LINK, conversation: CONV, profile: PID, argv: ARGV, read: [NOTE] });
  ok(p1.ok && !p1.handedBack && t1.ok && t1.handedBack && t1.handedBack.text === N.text && t2.ok && !t2.handedBack, 'a note waiting, a picture asked: the picture carries no note; the next answer with words tells it, once', { p1: !!p1.handedBack, t1: t1.handedBack, t2: !!t2.handedBack });
  const NOTERED = MC4(DSRC, "    if (told.picture) return ans;   // row B-98ea 2d C4a (r9077 (1)): a picture carries no person's words — the note waits for an answer with words\n", '', 'c4a-note');
  const wnr = world({ picture: TAKEN, note: { ...N } }); const dr = doorOf(wnr, NOTERED);
  const q1 = await dr.run({ link: LINK, conversation: CONV, profile: PID, argv: SHOT });
  ok(q1.ok && !!q1.handedBack, 'RED (a door that hands the note with a picture): the owner\'s words ride a picture, whose line never says them — ⑰ reads it', { q1: q1.handedBack });
  // THE ROUTE (real) over a stand-in door: the picture's answer is its bytes and ONE ASCII header the reader reads back exactly
  const express = require('express'); const http = require('node:http');
  const RT = require('../src/routes/peer-link.js');
  const SECRET = 'vslk_' + 'p'.repeat(43);
  const viaRoute = async (doorAnswer) => {
    const engine = { held: () => false, linkOf: (sx) => (sx === SECRET ? { link: { id: LINK.id, name: LINK.name } } : null), noteNotKnown: () => true };
    const door = { TOLD: PD.TOLD, rate: () => null, profiles: () => ({ ok: true, v: 1, profiles: [] }), run: async () => doorAnswer };
    const app = express(); app.use(RT.create({ engine, door, keeper: () => null, authEnabled: () => true, address: () => null, now, log: quiet }).router);
    const srv = http.createServer(app); await new Promise((res) => srv.listen(0, '127.0.0.1', res));
    try {
      const body = JSON.stringify({ v: 1, ask: 'browser.run', conversation: CONV, profile: PID, argv: SHOT });
      const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/peer-link/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SECRET}` }, body });
      return { status: r.status, type: r.headers.get('content-type'), header: r.headers.get(PLm.PICTURE_HEADER), store: r.headers.get('cache-control'), bytes: Buffer.from(await r.arrayBuffer()) };
    } finally { srv.closeAllConnections?.(); await new Promise((res) => srv.close(() => res())); }
  };
  const ra = await viaRoute(a);
  const line = PLm.readPictureHeader(ra.header);
  ok(ra.status === 200 && /^image\/png/.test(String(ra.type)) && ra.store === 'no-store' && ra.bytes.equals(PNG8) && /^[A-Za-z0-9_-]+$/.test(String(ra.header)) && ra.header.length <= PLm.PICTURE_HEADER_MAX,
    'THE ROUTE: 200, image/png, the covered bytes as the body, its line in ONE ASCII header (base64url, bounded)', { status: ra.status, type: ra.type, header: ra.header });
  ok(!!line && Object.keys(line).sort().join() === [...PLm.PICTURE_LINE_FIELDS].sort().join() && line.width === 100 && line.height === 60 && line.lease === 'new' && line.at === clock && line.v === PLm.V,
    'the header read back is exactly the line\'s fields (its size, the lease, this side\'s clock) — no person\'s words', line);
  const rr = await viaRoute({ ok: false, v: 1, code: 'picture_busy' });
  ok(rr.status === 409 && /json/.test(String(rr.type)) && rr.header === null && JSON.parse(rr.bytes.toString('utf8')).code === 'picture_busy', 'a refused picture answers 409 JSON by its code, no picture header', { status: rr.status, type: rr.type });
  ok(PLm.readPictureHeader('x'.repeat(PLm.PICTURE_HEADER_MAX + 1)) === null && PLm.readPictureHeader('not base64url!') === null && PLm.readPictureHeader(Buffer.from('[1]').toString('base64url')) === null,
    'the header\'s reader refuses one past its bound, one not base64url, one not an object');
  ok(PVm.peerReply(SHOT, 'a text').ok === false && PVm.peerReply(SHOT, 'a text').why === PVm.PICTURE_TEXT_WHY, 'the verb table\'s rule: a picture\'s reply never crosses as text');
})().catch((e) => ok(false, '⑰ the picture threw', e && (e.stack || e.message)));

console.log('⑱ unit 2e (主开发 r10255 (2), r10433): the holder\'s snapshot NOTED at this door by the command line\'s own reader; a picture of ONE PART asks the keeper with its ref and the note\'s reader for the tab it takes');
await (async () => {
  const DSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const SNAP = JSON.stringify({ success: true, data: { snapshot: '- button "Go" [ref=e1]\n- textbox "Name" [ref=e2]', refs: { e1: { role: 'button', name: 'Go' }, e2: { role: 'textbox', name: 'Name' } } }, error: null });
  const noteOf = (w) => { const noted = []; w.dialogs.noteSnapshot = async (t, o) => { noted.push({ t, o }); return { ok: true, count: (o.parsedRefs || []).length, seq: 4100 + noted.length }; }; return noted; };
  const snap = (w, mod = PD) => doorOf(w, mod).run({ link: LINK, conversation: CONV, profile: PID, argv: ['snapshot', '-i'] });
  const w1 = world({ out: SNAP }); const n1 = noteOf(w1); await snap(w1);
  const want = JSON.stringify([{ ref: '@e1', role: 'button', name: 'Go', nth: 0 }, { ref: '@e2', role: 'textbox', name: 'Name', nth: 0 }]);
  ok(n1.length === 1 && JSON.stringify(n1[0].o.parsedRefs) === want && n1[0].o.since === clock && n1[0].t && n1[0].t.browserKey === 'bk-5eed0001' && w1.asked.exec.length === 1,
    'a linked «snapshot -i» that ran: its refs noted for the holder\'s tab by the command line\'s OWN reader (parseSnapshotRefs: role, name, nth), since the ask began — the tree crosses as before', n1.map((x) => x.o));
  const w2 = world({ out: 'nothing a reader can read' }); const n2 = noteOf(w2); await snap(w2);
  ok(n2.length === 1 && JSON.stringify(n2[0].o.parsedRefs) === '[]', 'a reply the reader cannot read notes an EMPTY list — the slot replaced, so a picture of a part is refused by name, never an older snapshot\'s refs', n2.map((x) => x.o));
  const PVd = require('../src/browser-peer-verbs.js');
  // r10646 (THE MUST): THE TREE's OWN BOUND — a reply past PVd.TREE_ON_LOOP_MAX is never parsed on the hub's loop: the note is EMPTY
  const BIG = JSON.stringify({ success: true, data: { snapshot: '- button "Go" [ref=e1]\n' + '- text "row"\n'.repeat(Math.ceil((PVd.TREE_ON_LOOP_MAX + 1024) / 13)), refs: { e1: { role: 'button', name: 'Go' }, e2: { role: 'textbox', name: 'Name' } } }, error: null });
  const wB = world({ out: BIG }); const nB = noteOf(wB); await snap(wB);
  ok(Buffer.byteLength(BIG) > PVd.TREE_ON_LOOP_MAX && nB.length === 1 && JSON.stringify(nB[0].o.parsedRefs) === '[]', `a reply past the tree's own bound (${PVd.TREE_ON_LOOP_MAX / 1024} KiB) is never parsed on the hub's loop: the note is EMPTY (a part from it refused stale by name; the asker's tree refused too_large by the same bound)`, nB.map((x) => x.o.parsedRefs.length));
  const NOBOUND = MC4(DSRC, "          let refs = []; if (!treeOver) {", "          let refs = []; if (true) {", 'u2e-note-no-bound');
  const wNB = world({ out: BIG }); const nNB = noteOf(wNB); await snap(wNB, NOBOUND);
  ok(nNB.length === 1 && nNB[0].o.parsedRefs.length === 2, 'RED (a door copy that parses past the bound): the whole reply is parsed on the loop and its refs noted — the leg above reads it', nNB.map((x) => x.o.parsedRefs.length));
  const w3 = world({ out: SNAP, execFailed: true }); const n3 = noteOf(w3); await snap(w3);
  ok(n3.length === 0, 'a snapshot that did not run notes nothing', n3.length);
  const NONOTE = MC4(DSRC, "      if (argv[0] === 'snapshot' && x && x.ok) {", "      if (false) {", 'u2e-no-note');
  const w4 = world({ out: SNAP }); const n4 = noteOf(w4); await snap(w4, NONOTE);
  ok(n4.length === 0, 'RED (a door copy without the note): the holder\'s snapshot is never noted — a picture of a part would find no snapshot; the leg above reads it', n4.length);
  // r10717 (1): THE TREE's OWN SNAPSHOT — the slot's sequence the note wrote crosses WITH the tree (the asker carries it back with a
  // picture of one part); a side whose note is not made hands none
  const wq = world({ out: SNAP }); noteOf(wq); const aq = await snap(wq);
  const wq0 = world({ out: SNAP }); const aq0 = await snap(wq0);
  ok(aq.ok && aq.snap === '4101' && typeof aq.out === 'string' && aq.out.length > 0 && aq0.ok && !Object.prototype.hasOwnProperty.call(aq0, 'snap'), 'r10717 (1): a linked «snapshot -i»\'s tree crosses with the slot\'s own sequence its note wrote (a string of digits); with no note made, none is handed', { snap: aq.snap, none: aq0.snap });
  const NOSNAP = MC4(DSRC, ", ...(snapSeq ? { snap: snapSeq } : {})", '', 'u2e-door-no-snap');
  const wqr = world({ out: SNAP }); noteOf(wqr); const aqr = await snap(wqr, NOSNAP);
  ok(aqr.ok && aqr.snap === undefined, 'RED (a door copy that hands no sequence): the tree crosses alone — the asker has no snapshot of its own to name, the leg above reads it', aqr.snap);
  // r10717 (3): ONE TEXT FOR THE NOTE AND THE TREE — the reply TRIMMED, as peerReply measures it. A reply past the bound is refused
  // tree_too_large at the door (its note EMPTY, the scrub never asked) even where the scrub would bring it under; a reply past it only by
  // its trailing blanks is read whole (the tree crosses, its refs noted, its sequence handed)
  const treeOf = (n) => JSON.stringify({ success: true, data: { snapshot: '- button "Go" [ref=e1]\n- text "a-vault-value"\n' + 'x'.repeat(n), refs: { e1: { role: 'button', name: 'Go' } } }, error: null });
  const n0 = Buffer.byteLength(treeOf(0)), EDGE = treeOf(PVd.TREE_ON_LOOP_MAX + 2 - n0);   // 2 bytes over; the world's scrub takes 4 off
  const scrubCount = (w) => { const s0 = w.dialogs.scrubOutput; const c = { n: 0 }; w.dialogs.scrubOutput = async (...a) => { c.n++; return s0(...a); }; return c; };
  const wE = world({ out: EDGE }); const nE = noteOf(wE); const cE = scrubCount(wE); const aE = await snap(wE);
  ok(Buffer.byteLength(EDGE) === PVd.TREE_ON_LOOP_MAX + 2 && !aE.ok && aE.code === 'tree_too_large' && nE.length === 1 && nE[0].o.parsedRefs.length === 0 && cE.n === 0 && aE.snap === undefined,
    'r10717 (3): ONE TEXT — a reply 2 bytes past the bound (one the scrub would bring under it) is refused tree_too_large at the door: its note EMPTY, the scrub never asked, no sequence handed (never a tree that crosses with an empty note)', { code: aE.code, refs: nE.map((x) => x.o.parsedRefs.length), scrubbed: cE.n });
  const TWOTEXTS = MC4(DSRC, "      if (treeOver) return no('tree_too_large');", '', 'u2e-two-texts');
  const wE2 = world({ out: EDGE }); const nE2 = noteOf(wE2); const aE2 = await snap(wE2, TWOTEXTS);
  ok(aE2.ok && nE2.length === 1 && nE2[0].o.parsedRefs.length === 0, 'RED (a door copy whose tree is judged on the scrubbed text alone): the tree crosses while its note is EMPTY — every part of it refused stale for ever, the leg above reads it', { ok: aE2.ok, refs: nE2.map((x) => x.o.parsedRefs.length) });
  const TRAIL = SNAP + ' '.repeat(PVd.TREE_ON_LOOP_MAX);
  const wT = world({ out: TRAIL }); const nT = noteOf(wT); const aT = await snap(wT);
  ok(Buffer.byteLength(TRAIL) > PVd.TREE_ON_LOOP_MAX && aT.ok && aT.snap === '4101' && nT.length === 1 && nT[0].o.parsedRefs.length === 2, 'r10717 (3): a reply past the bound only by its trailing blanks is the tree peerReply reads — it crosses, its two refs noted, its sequence handed', { ok: aT.ok, code: aT.code, refs: nT.map((x) => x.o.parsedRefs.length) });
  const RAWTEXT = MC4(DSRC, "String(x.stdout || '').trim() : '';", "String(x.stdout || '') : '';", 'u2e-raw-text');
  const wT2 = world({ out: TRAIL }); const nT2 = noteOf(wT2); const aT2 = await snap(wT2, RAWTEXT);
  ok(!aT2.ok && nT2.length === 1 && nT2[0].o.parsedRefs.length === 0, 'RED (a door copy that measures the raw reply): the same tree is refused and its note EMPTY by another text than peerReply\'s — the leg above reads it', { code: aT2.code, refs: nT2.map((x) => x.o.parsedRefs.length) });
  // A PICTURE OF ONE PART: the keeper asked with the ref and the reader of the note, for the tab its road takes
  const PNG8 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const w5 = world({ picture: { ok: true, png: PNG8, width: 30, height: 10, ratio: 1, painted: 0 } });
  const refAsked = []; w5.dialogs.pictureRefFor = (t, ref, sq) => { refAsked.push({ t, ref, sq }); return (tid) => ({ ok: true, spec: { ref, role: 'button', name: 'Go', nth: 0, tid } }); };
  const a5 = await doorOf(w5).run({ link: LINK, conversation: CONV, profile: PID, argv: ['screenshot', '@e1'], snap: '4101' });
  const o5 = (w5.asked.picture[0] || {}).o || {};
  const sp5 = o5.part && typeof o5.part.specOf === 'function' ? o5.part.specOf('TAB0001') : null;
  ok(a5.ok && a5.line.width === 30 && o5.since === clock && o5.part && o5.part.ref === '@e1' && refAsked.length === 1 && refAsked[0].ref === '@e1' && refAsked[0].sq === '4101' && refAsked[0].t.browserKey === 'bk-5eed0001' && sp5 && sp5.ok && sp5.spec.tid === 'TAB0001' && w5.asked.exec.length === 0,
    'a picture of one part: the keeper\'s capture asked with the ref and the note\'s reader (its epoch read at the ask), which answers for the tab the keeper\'s road takes — no driver call', { part: o5.part && o5.part.ref, spec: sp5 });
  const w6 = world({ picture: { ok: true, png: PNG8, width: 30, height: 10, ratio: 1, painted: 0 } });
  await doorOf(w6).run({ link: LINK, conversation: CONV, profile: PID, argv: ['screenshot', '@e1'] });
  const o6 = (w6.asked.picture[0] || {}).o || {}, sp6 = o6.part && typeof o6.part.specOf === 'function' ? o6.part.specOf('TAB0001') : null;
  ok(!!sp6 && sp6.ok === false && sp6.why === 'no_snapshot', 'a side with no reader of the note: the part has no snapshot — refused by name on the keeper\'s road, never a guess', sp6);
  const w7 = world({ picture: { ok: true, png: PNG8, width: 100, height: 60, ratio: 1, painted: 0 } });
  await doorOf(w7).run({ link: LINK, conversation: CONV, profile: PID, argv: ['screenshot'] });
  ok(!((w7.asked.picture[0] || {}).o || {}).part, 'the viewport asks no part (2d\'s road unchanged)');
  const bad = [];
  for (const c of require('../src/browser-peer-picture.js').PART_CODES) {
    const w = world({ picture: { ok: false, code: c } }); const r = await doorOf(w).run({ link: LINK, conversation: CONV, profile: PID, argv: ['screenshot', '@e1'] });
    if (r.ok || r.code !== c) bad.push([c, r.code]);
  }
  ok(bad.length === 0, 'each part refusal crosses by its own code (the asking side words it) — never folded into picture_unreadable', bad);
})().catch((e) => ok(false, '⑱ the part picture threw', e && (e.stack || e.message)));

report();
