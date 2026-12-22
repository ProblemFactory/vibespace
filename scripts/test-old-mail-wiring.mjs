#!/usr/bin/env node
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
// U3c unit C (主开发 r11120 C1–C5): ㉑ THE START — once, through the store's own ledger, nothing while dark (RED: no ledger read: written
// again); ㉒ THE ACCOUNT's OWN PAGE through the real row — dark nothing, the working line, the end lines, the spend road, a person's hold
// and its lift by a sign-in.
// THE WIRING UNIT (主开发 r14829): ㉔ the hub's own wiring (src/server/channels-wiring.js) hands the engine oldMailOn true — read from a
// copy of the wiring loaded while the engine's create is held for one call — and the run on that switch asks; RED: the wiring without
// the line hands no switch, and the run is dark.
// test-old-mail-wiring — U3c unit B (lane lg-providers, 主开发 r11120): THE OLDER MAILS' RUN WIRED INTO THE CHANNELS ENGINE, DARK — through
// the REAL engine (src/server/channels-engine.js) over a FAKE Gmail (made-up ids, no real mailbox, no real provider), each law with its RED
// where it can have one:
//   ① THE SWITCH OFF: the driver is made, a state stands, ticks pass — NO call to the provider, nothing kept. RED: a switch not read
//   ② THE SWITCH ON: ONE read of the old mail's conversation (format=full, told as one call); its formatted part landed under the
//      reserved name WITH its fact; the person's page then carries the kept body row (unit A); the run's state named by the account's id,
//      no address in it
//   ③ THE ENDS, each by its own name: no formatted part «plain-found»; outside the account's coverage «outside»; the vendor's own 404 «gone»
//   ④ B6 A PERSON's OWN OPEN goes at once and is counted in the run's minute: the run's next ask waits. RED: the open not counted
//   ⑤ B1 a second engine in the same process makes no second driver, and says so once
//   ⑥ THE REMOVAL through the live driver's own drop: the state and the marks gone with the account
//   ⑦ B5 the engine hands the driver the ASYNCHRONOUS verdict and reads its own mark off the loop (a text pin: the doors named once)
//   ③ also: a part Gmail serves by its own id «part-by-id» (told apart from «over»); a mail missing from its thread's read «removed» — the
//      run's own word: the stored mail stands byte for byte
//   ⑧ THE LABELS SCOPE: one listing a start of the driver, counted; the thread judged by the listed ids
//   ⑨ THE LANDING HANDS THE BUDGET: «no limit» at every put by default (RED: none handed — the store's 5120 MB fallback); a number set:
//      nothing landed while it stands, the kept texts counted in the same bounded cache
// r11290 (the round's four musts and Q6), each with its RED where it can have one:
//   ① the dark leg counts EVERY call to Gmail's host (Q6), not thread reads alone
//   ④ M1 a person's open of a part Gmail serves by its id (two calls) is counted at its WORST before it goes: the run's next ask waits —
//      RED: the open noted as one (d86e13eb6) — the run asks again, a seventh call with its live read
//   ⑧ M2 / M3 / Q4 the labels listing asked at the step's own door, once; a BLANK labels field is the inbox; a name written the sync's
//      way is found; a name not found HOLDS by name, never «outside»; a query scope held before any read
//   ⑩ M4 forty conversations with no old mail ahead: the run walks past them — RED: an empty page read as the end (d86e13eb6)
// r11335 (the short round on the cure), each with its RED:
//   ⑧ P3 two labels whose names read as one key: BOTH ids kept — RED: the last one wins (e26f95f01); P4 a blank labels field read as
//      the inbox — RED: a copy that reads it as a labels scope with no names (every thread «outside»)
//   ⑪ N1 THE LISTING ANSWERS FOR THE NAMES IT WAS ASKED: listed for one name, the field changed to another, a tick — the step lists
//      again and the conversation under the new name is kept, never «outside» — RED: the listing kept under the account alone (e26f95f01)
//   ⑫ N2 A HELD ACCOUNT GIVES UP THE ONE RUNNING PLACE: two accounts, the first holds on a name not found, the second runs — RED: the
//      hold a wait of the step (e26f95f01's form: the place never given back)
// r11390 (the small follow), each with its RED:
//   ⑫ (6) at most ONE step that reaches the provider a tick: the held account's listing ends the tick — RED: the second account asks in
//      the same tick (165885564)
//   ⑬ (4) the in-flight road: the field changed while the ask is out — the hold, the lift, the new listing, the conversation kept; (2) the
//      field changed and PUT BACK — lifted at the next tick whatever the key — RED: held until the next start (165885564); (3) a listing
//      that failed is tried again once ten minutes old — RED: held until the next start; (5) a label deleted and made again under one
//      name at the vendor: a listing past its ten minutes is made again before the ask — RED: the old id judges it «outside»
// Run: node scripts/test-old-mail-wiring.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

// THE SPLIT (主开发 r15490, in the form of r15307 / r15458): the legs of a wait and of an opened conversation (㉒b and ㉒c, between the marks «THE WAITS
// AND THE OPENED ONE: BEGINS» and «ENDS») are more than half of this file's seconds, so they run in the heavy twin
// scripts/test-old-mail-wiring-waits.mjs (OLD_MAIL_WAITS=1, this whole file); here one line names it
const WAITS = process.env.OLD_MAIL_WAITS === '1';
const leftOut = (what) => console.log(`  LEFT OUT (${what}): run by the heavy twin test-old-mail-wiring-waits (r15490)`);

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const gmail = require(path.join(REPO, 'src/channels/gmail.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const STORE = require(path.join(REPO, 'src/server/integration-store.js'));
const OMR = require(path.join(REPO, 'src/old-mail-run.js'));
const OMF = require(path.join(REPO, 'src/old-mail-files.js'));
const FX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/gmail/recorded.json'), 'utf-8'));
const ROOT = scratch('old-mail-wiring');
const T0 = 1_700_000_000_000;
const J = (x) => JSON.stringify(x);
const quiet = { log() {}, warn() {}, error() {} };
const jsonRes = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
const get = (url) => new Promise((resolve) => { http.get(url, (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => resolve({ status: res.statusCode, body: b })); }).on('error', (e) => resolve({ status: 0, body: String(e.message) })); });
const PRESETS = [{ key: 'channels', label: 'Channels', clientId: 'ch.apps.googleusercontent.com', clientSecret: ['channels', 'secret', '0000'].join('-') }];
const storeDir = path.join(ROOT, 'integrations'); fs.mkdirSync(storeDir, { recursive: true });
const integrations = STORE.create({ dataDir: storeDir, env: {}, now: () => T0, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
const ENGINES = [];
process.on('exit', () => { for (const e of ENGINES) { try { e.stop(); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => process.exit(143));

// THE FAKE MAILBOX: one conversation of three old mails (stored as a release before the body rows stored them — no body row, no text
// mark); the vendor's thread read carries each mail's parts as Gmail serves them
const CONV = 'thr_old_0001', CONV2 = 'thr_old_0002';
const b64u = (s) => Buffer.from(s, 'utf-8').toString('base64url');
const HTML = '<html><body><h2>Your parking is confirmed</h2><p>Booking <b>P-123</b>.</p><p><a href="https://parking.example/b/123">Manage booking</a></p></body></html>';
const mail = (id, at, { html = HTML, plain = 'Your parking is confirmed. Booking P-123.', conv = CONV, byId = false } = {}) => ({
  id, threadId: conv, internalDate: String(at), snippet: 'Your parking is confirmed.',
  payload: { mimeType: html ? 'multipart/alternative' : 'text/plain', partId: '', headers: [{ name: 'From', value: 'Parking desk <no-reply@parking.example>' }, { name: 'Subject', value: 'Your parking is confirmed' }, { name: 'To', value: 'member.a@example.com' }],
    ...(html ? { parts: [{ partId: '0', mimeType: 'text/plain', headers: [], body: { data: b64u(plain), size: plain.length } }, { partId: '1', mimeType: 'text/html', headers: [], body: byId ? { attachmentId: 'att-html-1', size: 900000 } : { data: b64u(HTML), size: HTML.length } }, { partId: '2', mimeType: 'application/pdf', filename: 'ticket.pdf', headers: [], body: { attachmentId: 'att-2', size: 9 } }] } : { body: { data: b64u(plain), size: plain.length } }) },
});
const oldRecordOf = (m) => { const r = gmail.toRecord('gmail', m.threadId, { ...m, payload: { ...m.payload, mimeType: 'text/plain', parts: undefined, body: { data: b64u('Your parking is confirmed. Booking P-123.') } } }, {}); r.attachments = [{ id: 'part:2', name: 'ticket.pdf', bytes: 9, mime: 'application/pdf' }]; if (r.raw) delete r.raw.textForm; return r; };   // a file it carries: a person's open reaches the vendor

/** ONE hub: the real engine over the fake Gmail, its account signed in, its conversation's old mails stored, the run's state written (C5's
 *  start stands in: one state), the pace's clock and the run's minute in the suite's hands */
async function rig(tag, { on = true, eng = ENG, gm = gmail, msgs = null, labels = ['INBOX'], threadStatus = 200, log = quiet, own = true, omit = [], settings = {}, options = null, labelList = [], emptyConvs = 0, hooks = null, labelStatus = [], disk = null, sent = null } = {}) {   // `sent`: a leg's own list, every broadcast of the hub put in it
  const calls = [], pace = { t: 0 }, mono = { t: 0 }, lsLeft = [...labelStatus];   // r11390 (3): the labels listing's statuses, one a call (then 200)
  const thread = msgs || [mail('m-old-1', T0 - 3 * 86400e3), mail('m-old-2', T0 - 2 * 86400e3)];
  const convs = [...new Set(thread.map((m) => m.threadId))];
  const fetchFn = async (url, init = {}) => {
    const u = new URL(String(url));
    const form = init.body ? Object.fromEntries(new URLSearchParams(String(init.body))) : null;
    calls.push({ host: u.hostname, method: init.method || 'GET', path: u.pathname.replace('/gmail/v1/users/me', ''), q: Object.fromEntries(u.searchParams) });
    if (u.hostname === 'oauth2.googleapis.com') return jsonRes(form && form.grant_type === 'authorization_code' ? FX.token : FX.tokenRefreshed);
    if (u.hostname !== 'gmail.googleapis.com') return jsonRes({ error: { code: 404, message: 'unrouted host' } }, 404);
    const p0 = u.pathname.replace('/gmail/v1/users/me', '');
    if (p0 === '/profile') return jsonRes({ emailAddress: 'member.a@example.com', historyId: '900', messagesTotal: 2 });
    if (p0 === '/threads') return jsonRes({ threads: [], resultSizeEstimate: 0 });   // the sync stores nothing: the old mails are the store's own
    if (p0 === '/history') return jsonRes({ historyId: '900' });
    if (p0 === '/labels') { const st = lsLeft.length ? lsLeft.shift() : 200; return st === 200 ? jsonRes({ labels: labelList }) : jsonRes({ error: { code: st, message: 'Backend Error' } }, st); }
    { const cid = convs.find((c) => p0 === `/threads/${c}`); if (cid && hooks && typeof hooks.onThread === 'function') await hooks.onThread(cid); if (cid && hooks && hooks.deadFor === cid) return jsonRes({ error: { code: 401, message: 'Invalid Credentials' } }, 401); if (cid) return threadStatus === 200 ? jsonRes({ id: cid, historyId: '900', messages: thread.filter((m) => m.threadId === cid && !omit.includes(m.id)).map((m) => ({ ...m, labelIds: labels })) }) : jsonRes({ error: { code: threadStatus, message: 'Requested entity was not found.', errors: [{ reason: 'notFound' }] } }, threadStatus); }
    { const one = thread.find((m) => p0 === `/messages/${m.id}`); if (one) return jsonRes({ ...one, labelIds: labels }); }
    if (/^\/messages\/[^/]+\/attachments\//.test(p0)) return jsonRes({ data: b64u('a picture'), size: 9 });
    return jsonRes({ error: { code: 404, message: `unrouted ${p0}` } }, 404);
  };
  const dir = path.join(ROOT, `hub-${tag}`); fs.mkdirSync(dir, { recursive: true });
  const reg = CH.createChannelRegistry(); reg.register(gm.adapter);
  const e2 = eng.create({ dataDir: dir, env: {}, now: () => T0, broadcast: (m) => { if (sent) sent.push(m); }, integrations, fetch: fetchFn, log, registry: reg,
    paceClock: () => pace.t, sleep: (ms) => new Promise((z) => { pace.t += ms; setImmediate(z); }), serverSetting: (k) => settings[k],
    diskRead: () => (disk ? disk.now : { free: 1e12, total: 2e12 }),   // the disk's floor read as roomy: a test machine's own disk never holds a leg (r15475: a leg may hand a disk of its own; `now: null` = not read)
    oldMailDriver: true, oldMailOn: on, oldMailMono: () => mono.t, oldMailFirstAskMs: 0 });
  ENGINES.push(e2);
  const r = await e2.connect('gmail');
  await get(`${r.flow.redirectUri}/?state=${new URL(r.flow.consentUrl).searchParams.get('state')}&code=auth-code-${tag}`);
  // the pass after the connect starts INSIDE the consent's callback, after its answer: wait until it has LANDED (the record's lastPass) —
  // a count of looks, never a clock (a fast suite holds no wall-clock bound); then the account idle
  const passed = () => { const r0 = e2.store.adapters.live().adapters.find((x) => x.id === 'gmail'); return !!(r0 && r0.lastPass); };
  for (let i = 0; i < 2000 && !passed(); i++) await new Promise((z) => setTimeout(z, 5));
  if (!passed()) throw new Error(`${tag}: the first pass after the connect never landed within 2000 looks`);
  await e2.idle('gmail'); await e2.settleWakes();
  const empties = Array.from({ length: emptyConvs }, (_, i) => `thr_aaa_${String(i).padStart(3, '0')}`);   // conversations with no old mail, AHEAD of the old ones in the run's order
  await e2.store.index.update(() => { for (const c of [...convs, ...empties]) { const en = e2.store.index.entry('gmail', c); en.title = 'Your parking is confirmed'; en.kind = 'thread'; en.lastAt = T0; en.listedAt = T0; } });
  for (const c of convs) await e2.store.appendRecords('gmail', c, thread.filter((m) => m.threadId === c).map(oldRecordOf));
  if (options) await e2.store.adapters.update((ad) => { const r0 = ad.adapters.find((x) => x.id === 'gmail'); r0.options = { ...(r0.options || {}), ...options }; });
  if (own) await OMF.createOldMailFiles({ dir: path.join(dir, 'channels') }).oldMailWrite('gmail', own === true ? OMR.stateNew() : own, { land: true });   // THE START stands in: one state (or the one a leg hands: a run of an earlier start)
  await e2.idle('gmail'); await e2.settleWakes();   // the passes the setup made due (the conversations named in the index) are over: the account's live work idle
  pace.t += 600e3;   // the pace's bucket stands full again before the run's turn (it goes LAST among the background roads)
  return { e2, calls, dir, pace, mono };
}
/** the SECOND account of a rig made over TWO_CONVS: its own sign-in, the inbox (its default scope), its own conversation of an old mail, its
 *  run's state → its id */
const TWO_CONVS = [mail('m-old-1', T0 - 3 * 86400e3), mail('m-old-3', T0 - 86400e3, { conv: CONV2 })];
async function secondAccount(h, tag) {
  const r = await h.e2.connect('gmail', { clientPreset: 'channels', newAccount: true }), id2 = r.adapter.id;
  await get(`${r.flow.redirectUri}/?state=${new URL(r.flow.consentUrl).searchParams.get('state')}&code=auth-code-${tag}-2`);
  const passed = () => { const r0 = h.e2.store.adapters.live().adapters.find((x) => x.id === id2); return !!(r0 && r0.lastPass); };
  for (let i = 0; i < 2000 && !passed(); i++) await new Promise((z) => setTimeout(z, 5));
  if (!passed()) throw new Error(`${tag}: the second account's first pass never landed within 2000 looks`);
  await h.e2.idle(id2); await h.e2.settleWakes();
  await h.e2.store.index.update(() => { const en = h.e2.store.index.entry(id2, CONV2); en.title = 'Your parking is confirmed'; en.kind = 'thread'; en.lastAt = T0; en.listedAt = T0; });
  await h.e2.store.appendRecords(id2, CONV2, [oldRecordOf(mail('m-old-3', T0 - 86400e3, { conv: CONV2 }))]);
  await OMF.createOldMailFiles({ dir: path.join(h.dir, 'channels') }).oldMailWrite(id2, OMR.stateNew(), { land: true });
  await h.e2.idle(id2); await h.e2.settleWakes(); h.pace.t += 600e3;
  return id2;
}
const threadReads = (calls, from = 0) => calls.slice(from).filter((c) => c.host === 'gmail.googleapis.com' && c.path.startsWith('/threads/thr_'));
const vendorCalls = (calls, from = 0) => calls.slice(from).filter((c) => c.host === 'gmail.googleapis.com');
const keptOf = async (e2, vid) => { const h = await e2.store.attachmentGetAsync('gmail', CONV, OMR.keptBodyName(vid), vid); return h && h.meta ? { bytes: fs.readFileSync(h.file, 'utf8'), fact: h.meta.textFrom || null } : null; };
const stateOf = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'channels', 'gmail', OMR.STATE_FILE), 'utf8')); } catch { return null; } };
const settle = async (h) => { await h.e2.idle('gmail'); await h.e2.settleWakes(); };   // the account's live work over, as the run's ten seconds between ticks would let it be
const tick1 = async (h) => { await settle(h); return h.e2.oldMailTick(); };
const ticks = async (h, n = 8) => { const out = []; for (let i = 0; i < n; i++) { const v = await tick1(h); out.push(v); h.mono.t += 10e3; h.pace.t += 600e3; } return out; };
const close = (h) => { try { h.e2.stop(); } catch { } };

const ESRC = engineSource(REPO);
const MK = mutantCopies('old-mail-wiring', REPO);
const SWITCH = "    if (stopped || !oldMail || oldMailOn !== true || indexHeld()) return { off: true, driver: !!oldMail };\n";
const NOTE = "      const noted = by === 'owner' && oldMail && oldMailAdapter(rec) ? oldMail.noteCall(adapterId, OLD_MAIL_OPEN_WORST) : null;   // U3c unit B (B6; r11290 M1): a PERSON's own read goes at once and is counted in the run's minute AT ITS WORST, before it goes (r11839 M4: moved to the instant it answered)\n";
const ASYNC_VERDICT = "      const verdictOf = (m) => ProcIdentity.tokenVerdicts([{ pid: m.pid, token: m.start, bootId: m.bootId }]).then((a) => a[0]);   // B5: off the loop\n";
ok([SWITCH, NOTE, ASYNC_VERDICT].every((x) => ESRC.split(x).length === 2), 'control setup: the switch\'s read, a person\'s read noted and the asynchronous verdict are present ONCE each in the engine');
const ENG_noSwitch = MK.load('src/server/channels-engine.js', ESRC.replace(SWITCH, () => "    if (stopped || !oldMail || indexHeld()) return { off: true, driver: !!oldMail };\n"), 'switch-not-read');
const ENG_noNote = MK.load('src/server/channels-engine.js', ESRC.replace(NOTE, () => NOTE.replace('oldMail.noteCall(adapterId, OLD_MAIL_OPEN_WORST)', 'oldMail.noteCall(adapterId)')), 'person-open-noted-one');   // r11290 M1's red: the open noted as ONE call

try {
// ═══ ① THE SWITCH OFF ═══
console.log('① the switch off: the driver made, a state standing — no call to the provider, nothing kept');
{
  const offLeg = async (eng, tag) => { const h = await rig(tag, { on: false, eng }); const c0 = h.calls.length; const t = await ticks(h, 4); const out = { t: t[0], reads: vendorCalls(h.calls, c0).length, kept: await keptOf(h.e2, 'm-old-1') }; close(h); return out; };   // r11290 Q6: EVERY call to the vendor's host, not thread reads alone
  const off = await offLeg(ENG, 'off'), red = await offLeg(ENG_noSwitch, 'off-red');
  ok(off.t.off === true && off.t.driver === true && off.reads === 0 && off.kept === null, `THE SWITCH OFF: the driver is made (${J(off.t)}) and NOTHING asks — ${off.reads} calls of any kind to Gmail's host, nothing kept`);
  ok(red.reads >= 1 && red.kept !== null, `RED (a switch not read): the run asks while its switch is off — ${red.reads} read(s), a part kept`);
}

// ═══ ② THE SWITCH ON ═══
console.log('② the switch on: ONE read of the conversation, the part landed with its fact, the page draws it, the state named by the id');
{
  const h = await rig('on');
  const c0 = h.calls.length;
  const t = await ticks(h, 8);
  const reads = threadReads(h.calls, c0), k1 = await keptOf(h.e2, 'm-old-1'), k2 = await keptOf(h.e2, 'm-old-2');
  const page = await h.e2.keptStates('gmail', CONV, await h.e2.messagesAsync('gmail', CONV, { limit: 50 }));
  const row = (page.find((x) => x && x.vendorId === 'm-old-1') || {}).attachments || [];
  const st = stateOf(h.dir), text = fs.readFileSync(path.join(h.dir, 'channels', 'gmail', OMR.STATE_FILE), 'utf8');
  const asked = t.flatMap((x) => (x.seen || []).filter((s) => s.asked !== undefined));
  ok(asked.length === 1 && reads.length === 1 && reads[0].q.format === 'full' && !!k1 && k1.bytes === HTML && k1.fact === 'plain' && !!k2 && k2.fact === 'plain',
    `ONE ASK, ONE READ: the run asks once and the conversation is read ONCE (format=${reads[0] && reads[0].q.format}); BOTH old mails of it landed under their reserved names WITH the fact «${k1 && k1.fact}» (a plain part carried inline)`, J({ asked, reads: reads.length, ticks: t.map((x) => x.seen || x) }));
  ok(row.length >= 1 && row[0].id === OMR.keptBodyName('m-old-1') && row[0].kept === true, `the person's page then carries the kept body row (unit A): ${J(row[0])}`);
  ok(!!st && st.firstDone === true && st.written === true && st.kept >= 1 && !/@|parking is confirmed/i.test(text) && fs.existsSync(path.join(h.dir, 'channels', 'gmail', OMR.STATE_FILE)),
    `THE STATE named by the account's id (channels/gmail/${OMR.STATE_FILE}), its end written; no address, no subject in it (${text.length} bytes)`, st);
  close(h);
}

// ═══ ③ THE ENDS ═══
console.log('③ the ends: no formatted part «plain-found», outside the coverage «outside», the vendor\'s own 404 «gone»');
{
  const endLeg = async (tag, opts) => { const h = await rig(tag, opts); await ticks(h, 6); const st = stateOf(h.dir); close(h); return st && st.rows ? Object.values(st.rows).map((r) => r.end) : null; };
  const plain = await endLeg('plain', { msgs: [mail('m-old-1', T0 - 3 * 86400e3, { html: null })] });
  const outside = await endLeg('outside', { labels: ['CATEGORY_PROMOTIONS'] });
  const gone = await endLeg('gone', { threadStatus: 404 });
  ok(J(plain) === J(['plain-found']) && outside && outside.length === 2 && outside.every((x) => x === 'outside') && gone && gone.length >= 1 && gone.every((x) => x === 'gone'),
    `each end by its own name: no formatted part «${plain}», a thread outside the account's coverage (Inbox; no INBOX label) «${outside}», the vendor's own 404 «${gone}»`);
  const byId = await endLeg('by-id', { msgs: [mail('m-old-1', T0 - 3 * 86400e3, { byId: true })] });
  ok(J(byId) === J(['part-by-id']), `a formatted part Gmail serves by its own id (not carried in the thread's read) ends «${byId}» — told apart from «over», nothing fetched`);
  // r11190 3: «removed» is the run's own ledger's word — NOTHING of the stored mail is changed or deleted by it
  const h = await rig('removed', { omit: ['m-old-2'] });
  const before = J((await h.e2.messagesAsync('gmail', CONV, { limit: 50 })).find((x) => x && x.vendorId === 'm-old-2'));
  await ticks(h, 6);
  const st = stateOf(h.dir), after = J((await h.e2.messagesAsync('gmail', CONV, { limit: 50 })).find((x) => x && x.vendorId === 'm-old-2'));
  close(h);
  const ends = st && st.rows ? Object.values(st.rows).map((r) => r.end) : [];
  ok(J(ends) === J(['removed']) && before === after && before !== undefined && /Booking P-123/.test(before),
    `the asked mail MISSING from its thread's read ends «${ends}» — the run's own word: the stored mail stands byte for byte (its text, its rows), nothing changed or deleted`, { ends });
}

// ═══ ④ B6: A PERSON's OWN OPEN ═══
console.log('④ B6 a person\'s own open goes at once and is counted in the run\'s minute: the run\'s next ask waits');
{
  const openLeg = async (eng, tag) => {
    const h = await rig(tag, { eng, msgs: [mail('m-old-1', T0 - 3 * 86400e3), mail('m-old-2', T0 - 2 * 86400e3, { conv: CONV2 })] });   // two conversations: two asks
    const first = await tick1(h);   // the run's first ask (its one call told)
    const c0 = h.calls.length;
    const open = await h.e2.attachment('gmail', CONV, 'part:2', { msg: 'm-old-1', retry: true });   // a person opens the mail's file — Gmail serves it by its attachment id: the message's read, then the part's
    const went = vendorCalls(h.calls, c0).length;
    h.pace.t += 600e3;   // the pace's bucket full again: only the run's minute can hold its next ask
    const next = await tick1(h);
    close(h);
    return { first, went, next, open: (open && open.ok) || (open && open.code), m0: first.minute, m1: next.minute };
  };
  const real = await openLeg(ENG, 'open'), red = await openLeg(ENG_noNote, 'open-red');
  const askedNext = (v) => (v.seen || []).some((s) => s.asked !== undefined);
  const waitedNext = (v) => (v.seen || []).some((s) => s.wait === 'hub-minute');
  ok(real.went === 2 && real.open === true && waitedNext(real.next) && !askedNext(real.next) && real.m1 - real.m0 >= real.went,
    `M1 A PERSON's OWN OPEN goes at once (${real.went} calls to the provider: the message, then the part by its id) and is counted at its WORST before it goes (the minute ${real.m0} → ${real.m1}): the run's next ask WAITS (${J(real.next)})`, real);
  ok(askedNext(red.next), `RED (the open noted as ONE call — d86e13eb6): the run asks again in the same minute (${J(red.next)}) — with its live read, a seventh call`, red);
}

// ═══ ⑤ B1: ONE DRIVER A PROCESS, ACROSS ENGINES ═══
console.log('⑤ B1 a second engine in the same process makes no second driver, and says so once');
{
  const said = [];
  const a = await rig('one-a');
  const t1 = await tick1(a);
  const b = await rig('one-b', { log: { log() {}, error() {}, warn: (x) => said.push(String(x)) } });
  const t2 = await b.e2.oldMailTick(), t3 = await b.e2.oldMailTick();
  close(a); close(b);
  const lines = said.filter((x) => /one driver in this process already/.test(x));
  ok(t1.off !== true && t2.off === true && t2.driver === false && t3.driver === false && lines.length === 1, `the first engine's driver runs; a SECOND engine in this process makes none (${J(t2)}) and says it ONCE (${lines.length} line)`);
}

// ═══ ⑥ THE REMOVAL ═══
console.log('⑥ the removal through the live driver\'s own drop: the state and the marks gone with the account');
{
  const h = await rig('remove');
  await ticks(h, 2);
  const folder = path.join(h.dir, 'channels', 'gmail');
  const had = fs.readdirSync(folder).filter((f) => f === OMR.STATE_FILE || f.startsWith(OMR.OWNER_PREFIX));
  await h.e2.remove('gmail');
  let left = []; try { left = fs.readdirSync(folder).filter((f) => f === OMR.STATE_FILE || f.startsWith(OMR.OWNER_PREFIX)); } catch { left = []; }
  close(h);
  ok(had.includes(OMR.STATE_FILE) && had.some((f) => f.startsWith(OMR.OWNER_PREFIX)) && left.length === 0, `a removed account's run goes with it: ${had.join(' ')} → none`);
}

// ═══ ⑦ B5 ═══
console.log('⑦ B5 the engine hands the driver the asynchronous verdict and reads its own mark off the loop');
{
  const opener = ESRC.slice(ESRC.indexOf('  async function oldMailOpen() {'), ESRC.indexOf('  function oldMailClose() {'));
  ok(opener.includes(ASYNC_VERDICT) && /ProcIdentity\.processListing\(\)/.test(opener) && !/spawnSync|execFileSync|tokenVerdict\(/.test(opener),
    'the owner\'s verdict through proc-identity\'s ASYNCHRONOUS door (one listing off the loop where there is no /proc); this hub\'s mark read from the kernel\'s /proc, else one listing — no synchronous child');
}

// ═══ ⑧ THE LABELS SCOPE (r11190 4; r11290 M2 / M3 / Q4) ═══
console.log('⑧ the scope: ONE meaning, the adapter\'s; the labels listing once, at the step; a name not found holds; a query scope held before a read');
{
  const scopeLeg = async (tag, options, labelList, labels, gm = gmail) => {
    const h = await rig(tag, { options, labels, labelList, gm });
    const c0 = h.calls.length;
    const t = await ticks(h, 8);
    const calls = vendorCalls(h.calls, c0), st = stateOf(h.dir), kept = await keptOf(h.e2, 'm-old-1');
    close(h);
    return { lists: calls.filter((c) => c.path === '/labels').length, reads: calls.filter((c) => c.path.startsWith('/threads/')).length, kept: !!kept,
      prepared: t.some((x) => (x.seen || []).some((y) => y.prepared === true)), stops: [...new Set(t.flatMap((x) => (x.seen || []).map((y) => y.wait || y.hold).filter(Boolean)))], ends: st && st.rows ? Object.values(st.rows).map((r) => r.end) : [] };
  };
  const listed = await scopeLeg('labels', { scope: 'labels', labels: 'Receipts' }, [{ id: 'Label_7', name: 'Receipts' }, { id: 'Label_9', name: 'Work' }], ['Label_7']);
  const blank = await scopeLeg('labels-blank', { scope: 'labels', labels: '' }, [{ id: 'Label_7', name: 'Receipts' }], ['INBOX']);
  const spelled = await scopeLeg('labels-spelled', { scope: 'labels', labels: 'work stuff' }, [{ id: 'Label_5', name: 'Work Stuff' }], ['Label_5']);
  const missing = await scopeLeg('labels-missing', { scope: 'labels', labels: 'Nowhere' }, [{ id: 'Label_7', name: 'Receipts' }], ['Label_7']);
  const query = await scopeLeg('scope-query', { scope: 'query', query: 'from:parking.example' }, [], ['INBOX']);
  ok(listed.lists === 1 && listed.prepared && listed.kept, `THE LABELS SCOPE: ONE listing in eight ticks, asked at the step's own door (prepared), the thread judged by the listed ids — kept`, listed);
  ok(blank.lists === 0 && blank.kept && !blank.ends.includes('outside'), `M3 a BLANK labels field is the inbox, as the sync reads it — no listing, the inbox thread kept (never «outside»)`, blank);
  ok(spelled.lists === 1 && spelled.kept, `M3 a name written the way the sync accepts it («work stuff» for the label «Work Stuff») is found — kept`, spelled);
  ok(missing.lists === 1 && missing.reads === 0 && !missing.kept && missing.ends.length === 0 && missing.stops.includes('labels-not-found'), `M3 a name the listing does not find HOLDS by name («labels-not-found» — the driver's hold) before any read — never «outside», no end written`, missing);
  ok(query.lists === 0 && query.reads === 0 && query.stops.includes('scope-query'), `Q4 a query scope (the run can only hold it) is held BEFORE a vendor read is spent («scope-query»)`, query);
  // r11335 P3 / P4: the adapter's copies — the last label of a key wins (e26f95f01); a blank field read as a labels scope with no names
  const GSRC = fs.readFileSync(path.join(REPO, 'src/channels/gmail.js'), 'utf8');
  const KEY_NEW = "      const byKey = new Map();   // r11335 P3: two labels that read as ONE key keep BOTH ids (neither one's conversations judged «outside»)\n      for (const l of (d && Array.isArray(d.labels) ? d.labels : [])) { if (!l || l.id == null) continue; const k = labelKey(l.name || ''); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(String(l.id)); }\n";
  const IDS_NEW = "      const ids = [...new Set(want.flatMap((n) => byKey.get(labelKey(n)) || []))];\n";
  const BLANK = "      return names.length ? { kind: 'labels', names } : { kind: 'inbox', names: [] };\n";
  ok([KEY_NEW, IDS_NEW, BLANK].every((x) => GSRC.split(x).length === 2), 'control setup: the listing\'s map of keys, its ids and the blank field\'s reading are present ONCE each in the Gmail adapter');
  const GM_lastWins = MK.load('src/channels/gmail.js', anchored(anchored(GSRC, KEY_NEW, "      const byKey = new Map((d && Array.isArray(d.labels) ? d.labels : []).filter((l) => l && l.id != null).map((l) => [labelKey(l.name || ''), String(l.id)]));\n", 'the last label of a key wins (e26f95f01)'), IDS_NEW, "      const ids = [...new Set(want.map((n) => byKey.get(labelKey(n))).filter(Boolean))];\n", 'its ids one a name (e26f95f01)'), 'labels-one-key-last-wins');
  const GM_blankLabels = MK.load('src/channels/gmail.js', anchored(GSRC, BLANK, "      return { kind: 'labels', names };\n", 'a blank labels field read as a labels scope with no names'), 'blank-labels-no-names');
  const TWIN = [{ id: 'Label_1', name: 'Work Stuff' }, { id: 'Label_2', name: 'work-stuff' }];
  const twin = await scopeLeg('labels-twin', { scope: 'labels', labels: 'work stuff' }, TWIN, ['Label_1']);
  const twinRed = await scopeLeg('labels-twin-red', { scope: 'labels', labels: 'work stuff' }, TWIN, ['Label_1'], GM_lastWins);
  ok(twin.kept && !twin.ends.includes('outside'), `P3 TWO LABELS WHOSE NAMES READ AS ONE KEY («Work Stuff», «work-stuff») keep BOTH ids: the first one's conversation kept`, twin);
  ok(!twinRed.kept && twinRed.ends.includes('outside'), `RED (the last one wins — e26f95f01): the first label's conversation judged «outside» (${twinRed.ends.join(', ')})`, twinRed);
  const blankRed = await scopeLeg('labels-blank-red', { scope: 'labels', labels: '' }, [{ id: 'Label_7', name: 'Receipts' }], ['INBOX'], GM_blankLabels);
  ok(!blankRed.kept && blankRed.ends.includes('outside'), `P4 RED (a copy that reads a blank labels field as a labels scope with no names): the inbox thread judged «outside» (${blankRed.ends.join(', ')}) — the blank leg above would go red`, blankRed);
}

// ═══ ⑪ r11335 N1: THE LISTING ANSWERS FOR THE NAMES IT WAS ASKED ═══
console.log('⑪ N1 listed for one name, the field changed to another: the step lists again; the conversation under the new name kept, never «outside»');
{
  const LIST_KEY = "    if (!L || L.key !== key || oldMailNow() - L.at >= OLD_MAIL_LIST_LIFE_MS) {   // a listing is an answer to a question: these names were never asked, or its answer is past its life (r11390 (5): a label deleted and made again at the vendor is read anew)\n";
  const SCOPE_KEY = " && L.key === oldMailScopeKey(sc) ? { kind: 'labels', ids: L.ids } : { kind: 'query' }; };";
  ok([LIST_KEY, SCOPE_KEY].every((x) => ESRC.split(x).length === 2), 'control setup: the listing asked again for new names, and the scope\'s ids read only for the names they answer, present ONCE each in the engine');
  const ENG_accountListing = MK.load('src/server/channels-engine.js', anchored(anchored(ESRC, LIST_KEY, '    if (!L) {\n', 'the listing asked once an account (e26f95f01)'), SCOPE_KEY, " ? { kind: 'labels', ids: L.ids } : { kind: 'query' }; };", 'its ids read for any names (e26f95f01)'), 'listing-kept-under-the-account');
  const namesLeg = async (eng, tag) => {
    const h = await rig(tag, { eng, options: { scope: 'labels', labels: 'Receipts' }, labels: ['Label_9'], labelList: [{ id: 'Label_7', name: 'Receipts' }, { id: 'Label_9', name: 'Work' }] });
    const c0 = h.calls.length;
    const first = await tick1(h);   // the step's door lists for «Receipts»
    h.mono.t += 10e3; h.pace.t += 600e3;
    await h.e2.store.adapters.update((ad) => { const r0 = ad.adapters.find((x) => x.id === 'gmail'); r0.options = { ...(r0.options || {}), labels: 'Work' }; });   // the person changes the labels field (the Edit dialog's write)
    const t = await ticks(h, 6);
    const calls = vendorCalls(h.calls, c0), st = stateOf(h.dir), kept = await keptOf(h.e2, 'm-old-1');
    close(h);
    return { first: first.seen, lists: calls.filter((c) => c.path === '/labels').length, kept: !!kept, ends: st && st.rows ? Object.values(st.rows).map((r) => r.end) : [], stops: [...new Set(t.flatMap((x) => (x.seen || []).map((y) => y.wait || y.hold).filter(Boolean)))] };
  };
  const real = await namesLeg(ENG, 'names'), red = await namesLeg(ENG_accountListing, 'names-red');
  ok(real.lists === 2 && real.kept && !real.ends.includes('outside'), `N1 THE LISTING ANSWERS FOR THE NAMES IT WAS ASKED: listed for «Receipts», the field changed to «Work» — the step's door lists AGAIN (${real.lists} listings), the conversation under «Work» KEPT, never «outside»`, real);
  ok(red.lists === 1 && !red.kept && red.ends.includes('outside'), `RED (the listing kept under the account alone — e26f95f01): no new listing (${red.lists}), the conversation the sync now covers judged «outside» (${red.ends.join(', ')}) — a final end, its full text never kept`, red);
}

// ═══ ⑫ r11335 N2: A HELD ACCOUNT GIVES UP THE ONE RUNNING PLACE ═══
console.log('⑫ N2 two accounts: the first holds on a name not found, the second runs');
{
  const DSRC = fs.readFileSync(path.join(REPO, 'src/server/old-mail-engine.js'), 'utf8');
  const PREP_HOLD = "      if (pr && typeof pr.hold === 'string' && pr.hold) return hold(account, pr.hold);\n";
  const DRIVER_REQ = "require('./old-mail-engine.js')";
  ok(DSRC.split(PREP_HOLD).length === 2 && ESRC.split(DRIVER_REQ).length === 2, 'control setup: the driver holds at its prepare door ONCE, and the engine requires its driver ONCE');
  const driverWait = MK.write('src/server/old-mail-engine.js', anchored(DSRC, PREP_HOLD, "      if (pr && typeof pr.hold === 'string' && pr.hold) return { wait: pr.hold };\n", 'a scope hold a wait of the step (e26f95f01)'), 'prep-hold-a-wait');
  const ENG_holdWait = MK.load('src/server/channels-engine.js', anchored(ESRC, DRIVER_REQ, `require(${JSON.stringify(driverWait)})`, 'the engine on that driver'), 'scope-hold-a-wait-of-the-step');
  const placeLeg = async (eng, tag) => {
    const h = await rig(tag, { eng, options: { scope: 'labels', labels: 'Nowhere' }, labelList: [{ id: 'Label_7', name: 'Receipts' }], msgs: TWO_CONVS });
    const id2 = await secondAccount(h, tag);
    const settleBoth = async () => { await h.e2.idle(id2); };
    const out = [];
    for (let i = 0; i < 8; i++) { await settleBoth(); const v = await tick1(h); out.push(v); h.mono.t += 10e3; h.pace.t += 600e3; }
    const kept2 = await h.e2.store.attachmentGetAsync(id2, CONV2, OMR.keptBodyName('m-old-3'), 'm-old-3');
    close(h);
    const of = (id) => out.flatMap((x) => (x.seen || []).filter((y) => y.account === id));
    return { id2, tick1: (out[0].seen || []).map((y) => `${y.account === id2 ? 'second' : y.account}:${y.asked !== undefined ? 'asked' : (y.hold || y.wait || (y.prepared ? 'prepared' : '?'))}`), first: of('gmail').map((y) => y.hold || y.wait).filter(Boolean)[0] || null, asked2: of(id2).filter((y) => y.asked !== undefined).length, kept2: !!(kept2 && kept2.meta), waits2: [...new Set(of(id2).map((y) => y.wait).filter(Boolean))] };
  };
  const real = await placeLeg(ENG, 'place'), red = await placeLeg(ENG_holdWait, 'place-red');
  ok(real.first === 'labels-not-found' && real.asked2 >= 1 && real.kept2, `N2 A HELD ACCOUNT GIVES UP THE ONE RUNNING PLACE: the first account holds on a name not found («${real.first}»), the second RUNS — asked ${real.asked2}, its old mail kept`, real);
  ok(red.asked2 === 0 && !red.kept2, `RED (the hold a wait of the step — e26f95f01's form): the place is never given back — the second account never runs (${red.asked2} asks; it waits ${red.waits2.join(', ')})`, red);
  // r11390 (6): AT MOST ONE STEP THAT REACHES THE PROVIDER A TICK — the held account's listing ends the tick; the second asks at the next
  const ONE_A_TICK = 'if (oldMail.callsMade() > c0 || v.asked';
  const ENG_twoATick = MK.load('src/server/channels-engine.js', anchored(ESRC, ONE_A_TICK, 'if (v.asked', 'the tick goes on after a step that called (165885564)'), 'two-steps-a-tick');
  const twoRed = await placeLeg(ENG_twoATick, 'place-tick-red');
  ok(J(real.tick1) === J(['gmail:labels-not-found']) && real.asked2 >= 1, `(6) AT MOST ONE STEP THAT REACHES THE PROVIDER A TICK: the first tick ends at the held account's listing (${real.tick1.join(', ')}); the second account asks at a later tick`, real.tick1);
  ok(twoRed.tick1.includes('gmail:labels-not-found') && twoRed.tick1.includes('second:asked'), `RED (the tick goes on after a step that called — 165885564): the listing AND the second account's ask in one tick (${twoRed.tick1.join(', ')}) — «at most one ask a tick» was not true`, twoRed.tick1);
}

// ═══ ⑬ r11390 (2) (3) (4) (5): THE SCOPE's HOLDS LIFTED BY RULE, THE LISTING's LIFE ═══
console.log('⑬ the in-flight road; a field put back; a failed listing tried again; a listing past its life made again');
{
  const LIFT_ANY = "(hs === 'scope-changed' || (hk !== undefined";
  const RETRY = " || ((hs === 'labels-not-found' || hs === 'labels-list-failed') && aged)";
  const LIFE = " || oldMailNow() - L.at >= OLD_MAIL_LIST_LIFE_MS) {";
  const ENG_keyLift = MK.load('src/server/channels-engine.js', anchored(ESRC, LIFT_ANY, '((hk !== undefined', 'a scope-changed hold lifted only by a new key (165885564)'), 'scope-changed-key-only');
  const ENG_noRetry = MK.load('src/server/channels-engine.js', anchored(ESRC, RETRY, '', 'a failed listing never tried again (165885564)'), 'failed-listing-kept');
  const ENG_noLife = MK.load('src/server/channels-engine.js', anchored(ESRC, LIFE, ') {', 'a listing kept for the driver\'s life (165885564)'), 'listing-lives-forever');
  const RW = [{ id: 'Label_7', name: 'Receipts' }, { id: 'Label_9', name: 'Work' }];
  const setLabels = (h, v) => h.e2.store.adapters.update((ad) => { const r0 = ad.adapters.find((x) => x.id === 'gmail'); r0.options = { ...(r0.options || {}), labels: v }; });
  const sum = async (h, c0, t) => { const calls = vendorCalls(h.calls, c0), st = stateOf(h.dir), kept = await keptOf(h.e2, 'm-old-1'); return { lists: calls.filter((c) => c.path === '/labels').length, kept: !!kept, ends: st && st.rows ? Object.values(st.rows).map((r) => r.end) : [], stops: [...new Set(t.flatMap((x) => (x.seen || []).map((y) => y.wait || y.hold).filter(Boolean)))] }; };
  // (4) THE IN-FLIGHT ROAD: listed for «Receipts»; the field changed to «Work» WHILE the ask is out (the thread under «Work»)
  const flightLeg = async (eng, tag, { putBack = false, threadLabel = 'Label_9' } = {}) => {
    const hooks = {}, h = await rig(tag, { eng, hooks, options: { scope: 'labels', labels: 'Receipts' }, labels: [threadLabel], labelList: RW });
    let flipped = false;
    hooks.onThread = async () => { if (!flipped) { flipped = true; await setLabels(h, 'Work'); } };
    const c0 = h.calls.length;
    const t = [await tick1(h)]; h.mono.t += 10e3; h.pace.t += 600e3;   // the door lists for «Receipts»
    t.push(await tick1(h)); h.mono.t += 10e3; h.pace.t += 600e3;        // the ask: the field changes while it is out
    if (putBack) await setLabels(h, 'Receipts');                           // (2) the person puts it back before the next tick
    t.push(...await ticks(h, 6));
    const out = await sum(h, c0, t);
    close(h);
    return out;
  };
  const flight = await flightLeg(ENG, 'flight');
  ok(flight.stops.includes('scope-changed') && flight.lists === 2 && flight.kept && !flight.ends.includes('outside'), `(4) THE IN-FLIGHT ROAD: the field changed while the ask was out — the ask HOLDS («scope-changed», nothing ended), the hold is lifted at the next tick, the step's door lists AGAIN (${flight.lists} listings) and the conversation under «Work» is KEPT`, flight);
  const back = await flightLeg(ENG, 'flight-back', { putBack: true, threadLabel: 'Label_7' }), backRed = await flightLeg(ENG_keyLift, 'flight-back-red', { putBack: true, threadLabel: 'Label_7' });
  ok(back.stops.includes('scope-changed') && back.kept && back.lists === 1, `(2) A FIELD CHANGED WHILE THE ASK WAS OUT AND PUT BACK: the hold is lifted at the next tick whatever the key — the run goes on with its listing for «Receipts» (${back.lists}) and the conversation is KEPT`, back);
  ok(backRed.stops.includes('scope-changed') && !backRed.kept, `RED (lifted only by a new key — 165885564): put back, the account stays HELD until the next start — nothing kept`, backRed);
  // (3) A LISTING THAT FAILED IN PASSING is tried again once ten minutes old (at the step's door, counted)
  const failLeg = async (eng, tag) => {
    const h = await rig(tag, { eng, options: { scope: 'labels', labels: 'Receipts' }, labels: ['Label_7'], labelList: RW, labelStatus: [500] });
    const c0 = h.calls.length;
    const t = await ticks(h, 5);   // fifty seconds: the listing failed, the account held
    const early = vendorCalls(h.calls, c0).filter((c) => c.path === '/labels').length;
    h.mono.t += 600e3;
    t.push(...await ticks(h, 4));
    const out = { early, ...(await sum(h, c0, t)) };
    close(h);
    return out;
  };
  const fail = await failLeg(ENG, 'list-fail'), failRed = await failLeg(ENG_noRetry, 'list-fail-red');
  ok(fail.early === 1 && fail.stops.includes('labels-list-failed') && fail.lists === 2 && fail.kept, `(3) A LISTING THAT FAILED IN PASSING holds the account («labels-list-failed»; ${fail.early} listing in its first fifty seconds — never a loop), and is TRIED AGAIN once ten minutes old: listed (${fail.lists}), found, the conversation KEPT`, fail);
  ok(failRed.lists === 1 && !failRed.kept, `RED (never tried again — 165885564): the account held until the next start — ${failRed.lists} listing, nothing kept`, failRed);
  // (5) A LABEL DELETED AND MADE AGAIN under one name at the vendor: its threads carry the NEW id; a listing past its ten minutes is made again
  const lifeLeg = async (eng, tag) => {
    const labelList = [{ id: 'Label_9', name: 'Work' }], labels = ['Label_9'];
    const h = await rig(tag, { eng, options: { scope: 'labels', labels: 'Work' }, labels, labelList });
    const c0 = h.calls.length;
    const t = [await tick1(h)];   // the door lists «Work» → Label_9
    labelList.splice(0, labelList.length, { id: 'Label_99', name: 'Work' }); labels.splice(0, labels.length, 'Label_99');   // deleted and made again at the vendor
    h.mono.t += 600e3; h.pace.t += 600e3;   // the run's next turn comes after the listing's ten minutes
    t.push(...await ticks(h, 4));
    const out = await sum(h, c0, t);
    close(h);
    return out;
  };
  const life = await lifeLeg(ENG, 'list-life'), lifeRed = await lifeLeg(ENG_noLife, 'list-life-red');
  ok(life.lists === 2 && life.kept && !life.ends.includes('outside'), `(5) A LABEL DELETED AND MADE AGAIN under one name: the listing past its ten minutes is made AGAIN at the step's door (${life.lists}) — the new id found, the conversation KEPT, never «outside»`, life);
  ok(lifeRed.lists === 1 && lifeRed.ends.includes('outside'), `RED (a listing kept for the driver's life — 165885564): the old id judges the conversation «outside» (${lifeRed.ends.join(', ')}) — a final end`, lifeRed);
}

// ═══ ⑩ r11290 M4: A PAGE SAYS HOW FAR IT WALKED ═══
console.log('⑩ M4 forty conversations with no old mail ahead (more than a page): the run walks past them; the end only when the order is exhausted');
{
  const PASS = "    if (!out.length && walked !== null && i < order.length) out.push({ id: oldMailIdOf(walked, ''), keptPart: true });\n";
  ok(ESRC.split(PASS).length === 2, 'control setup: the page\'s pass-by entry is present once in the engine');
  const ENG_noPass = MK.load('src/server/channels-engine.js', ESRC.replace(PASS, () => ''), 'empty-page-the-end');
  const farLeg = async (eng, tag) => { const h = await rig(tag, { eng, emptyConvs: 40 }); await ticks(h, 8); const k1 = await keptOf(h.e2, 'm-old-1'); const st = stateOf(h.dir); close(h); return { kept: !!k1, written: !!(st && st.written), state: st && { firstDone: st.firstDone, kept: st.kept } }; };
  const real = await farLeg(ENG, 'far'), red = await farLeg(ENG_noPass, 'far-red');
  ok(real.kept && real.written, `M4 the run walks past forty conversations with no old mail (a page holds 32) and keeps the old mails behind them; its end written only when the order is exhausted`, real);
  ok(!red.kept && red.written, `RED (d86e13eb6: an empty page read as the end): the run ENDS after the first page — the old mails behind it never offered`, red);
}

// ═══ ⑨ THE LANDING HANDS THE BUDGET (r11190, required) ═══
console.log('⑨ the landing hands the budget: with no limit set nothing is ever trimmed; with a number set the kept texts count toward it');
{
  const SITE = ", { budgetBytes: lim }); }\n";
  ok(ESRC.split(SITE).length === 2, 'control setup: the landing hands the budget at its one put');
  const ENG_noBudget = MK.load('src/server/channels-engine.js', ESRC.replace(SITE, () => "); }\n"), 'landing-hands-no-budget');
  const budgetLeg = async (eng, tag) => {
    const h = await rig(tag, { eng });
    const put0 = h.e2.store.attachmentPut, seen = [];
    h.e2.store.attachmentPut = (...a) => { seen.push(a[4]); return put0(...a); };
    await ticks(h, 4);
    h.e2.store.attachmentPut = put0;
    const usage = h.e2.store.attachmentUsage('gmail');
    close(h);
    return { budgets: seen.map((o) => (o && 'budgetBytes' in o ? String(o.budgetBytes) : 'none')), usage };
  };
  const real = await budgetLeg(ENG, 'budget'), red = await budgetLeg(ENG_noBudget, 'budget-red');
  ok(real.budgets.length >= 2 && real.budgets.every((b) => b === 'Infinity'), `WITH NO LIMIT SET (the default) the landing hands the store «no limit» at every put (${real.budgets.join(', ')}) — never the store's own 5120 MB fallback: a person's kept file is never trimmed for a kept text`, real);
  ok(red.budgets.length >= 2 && red.budgets.every((b) => b === 'none'), `RED (a landing that hands none): the store's own fallback stands (${red.budgets.join(', ')}) — kept attachments trimmed at 5120 MB on «no limit»`, red);
  const lim = await rig('budget-limit', { settings: { 'channels.attachmentBudgetMB': 64 } });
  const c0 = lim.calls.length;
  const t = await ticks(lim, 4);
  const reads = threadReads(lim.calls, c0).length, kept = await keptOf(lim.e2, 'm-old-1');
  close(lim);
  ok(reads === 0 && kept === null && t.every((x) => (x.seen || []).every((y) => y.wait === 'limit-set')) && real.usage.files >= 2 && real.usage.bytes >= 2 * HTML.length,
    `WITH A NUMBER SET the run lands nothing while it stands (${J(t[0])}); the kept texts sit in the SAME bounded cache as every kept attachment (${real.usage.files} files, ${real.usage.bytes} bytes counted toward the account's limit)`);
}

console.log('㉑ C5 THE START: the engine\'s own ledger road — each account standing at the switch given its state ONCE; nothing while the switch is off');
{
  const START_GATE = "      if (typeof store.oldAttachmentsMoved !== 'function' || (await store.oldAttachmentsMoved(OLD_MAIL_START_ID))) return;";
  ok(ESRC.split(START_GATE).length === 2, 'control setup: the start\'s ledger read is ONE line of the engine');
  const START_ID = "        migrations: [{ id: OLD_MAIL_START_ID, note:";
  ok(ESRC.split(START_ID).length === 2, 'control setup: the start\'s ledger entry is named ONCE');
  const ENG_noLedger = MK.load('src/server/channels-engine.js', ESRC.replace(START_GATE, () => "      if (typeof store.oldAttachmentsMoved !== 'function') return;").replace(START_ID, () => "        migrations: [{ id: OLD_MAIL_START_ID + ':' + Date.now(), note:"), 'start-no-ledger');   // no ledger: neither the entry read nor one id recorded
  // r14858 (round 385's must, shape (a)): THE START IS THE ENGINE's OWN, once a process — the leg starts the engine (its start(), as the
  // hub's wiring does at its boot) with the account standing, and settles what the start tracked; the ticks after it never start the run
  const startLeg = async (eng, tag, on = true, recordedId = '2026-12-old-mail-start', { prior = false } = {}) => {
    const h = await rig(tag, { on, eng, own: false });
    // `prior`: the start's entry already in the store's own ledger, as a PREVIOUS process recorded it — this start must give nothing
    if (prior) fs.writeFileSync(path.join(h.dir, 'channels', 'files-moved.json'), JSON.stringify({ applied: { '2026-12-old-mail-start': T0 } }));
    h.e2.start(); await h.e2.settleWakes();
    await ticks(h, 3);
    const first = stateOf(h.dir);
    // r14288 (the 2.369.450 hosted run's first-try red: «the ledger's applied map empty»): the start's ledger entry is written by the
    // migration runner when its run ENDS, after the tick has returned (the run's own states land before it: `land: true`, awaited by the
    // tick). So the leg reads the ledger only once the store's OWN read says the entry is recorded — the start's own gate
    // (store.oldAttachmentsMoved) — a fact, never a number of ticks. The dark leg (nothing to record) and the red copy (its entry is
    // recorded under another id) read at once, as before.
    if (on && recordedId && !prior) for (let i = 0; i < 4000 && !(await h.e2.store.oldAttachmentsMoved(recordedId)); i++) await new Promise((z) => setTimeout(z, 5));
    let ledger = null; try { ledger = JSON.parse(fs.readFileSync(path.join(h.dir, 'channels', 'files-moved.json'), 'utf8')); } catch { }
    // an account connected AFTER the start ran: the start names the accounts standing at the switch, ONCE — it gives this one nothing
    const r = await h.e2.connect('gmail', { clientPreset: 'channels', newAccount: true }), id2 = r.adapter.id;
    await get(`${r.flow.redirectUri}/?state=${new URL(r.flow.consentUrl).searchParams.get('state')}&code=auth-code-${tag}-2`);
    const passed = () => { const r0 = h.e2.store.adapters.live().adapters.find((x) => x.id === id2); return !!(r0 && r0.lastPass); };
    for (let i = 0; i < 2000 && !passed(); i++) await new Promise((z) => setTimeout(z, 5));
    await h.e2.idle(id2); await h.e2.settleWakes();
    await ticks(h, 3);
    let later = null; try { later = JSON.parse(fs.readFileSync(path.join(h.dir, 'channels', id2, OMR.STATE_FILE), 'utf8')); } catch { }
    close(h);
    return { first, ledger, later };
  };
  const real = await startLeg(ENG, 'start'), off = await startLeg(ENG, 'start-off', false);
  const prior = await startLeg(ENG, 'start-prior', true, '2026-12-old-mail-start', { prior: true }), red = await startLeg(ENG_noLedger, 'start-red', true, null, { prior: true });
  ok(!!real.first && real.first.pass >= 1 && !!(real.ledger && real.ledger.applied && real.ledger.applied['2026-12-old-mail-start']) && real.later === null,
    `THE START with the switch on: the account standing at the engine's start given its state, recorded ONCE in the store's own ledger — an account connected after it is given nothing by any tick (${J(real.later)})`, { ledger: real.ledger });
  ok(off.first === null && !(off.ledger && off.ledger.applied && off.ledger.applied['2026-12-old-mail-start']), 'the switch off: no state written, nothing recorded (the run dark)');
  ok(prior.first === null && prior.later === null, `A START AFTER ONE RECORDED (a previous process's entry in the ledger): nothing given — the standing account ${J(prior.first)}, the later one ${J(prior.later)}`);
  ok(!!red.first, 'RED (no ledger read): the start after one recorded runs again and writes the standing account\'s state — never once');
}

console.log('㉑b r14105 W3: THE START IS A WRITER OF THE SAME STATE — an account removed while the start is out is given no state (a take-back of its id finds no run)');
{
  const MR = require(path.join(REPO, 'src/migration-runner.js'));
  const W3_LINE = '              if ((oldMailDrops.get(id) || 0) !== drops0.get(id)) continue;\n';
  ok(ESRC.split(W3_LINE).length === 2, 'control setup: the start\'s drop check is ONE line of the engine');
  const ENG_noW3 = MK.load('src/server/channels-engine.js', ESRC.replace(W3_LINE, () => ''), 'start-past-a-drop');
  const startDropLeg = async (eng, tag) => {
    const lines = [];
    const h = await rig(tag, { on: true, eng, own: false, log: { log: (l) => lines.push(String(l)), warn: (l) => lines.push(String(l)), error() {} } });
    const run0 = MR.runMigrations;
    let held = false, letGo = null; const gate = new Promise((z) => { letGo = z; });
    // ONE seam: the start's migration waits at its run — its accounts already read — until the leg lets it go
    MR.runMigrations = (opts) => run0({ ...opts, migrations: opts.migrations.map((m) => ({ ...m, run: async (...a) => { held = true; await gate; return m.run(...a); } })) });
    let state = null, said = null;
    try {
      h.e2.start();   // r14858: the engine's own start (never a tick) — the run's start goes out and is held at its run
      for (let i = 0; i < 2000 && !held; i++) await new Promise((z) => setImmediate(z));
      await h.e2.remove('gmail');   // the removal lands while the start is out
      letGo();
      for (let i = 0; i < 2000 && !(said = lines.find((l) => /the older mails' run: \d+ account\(s\) given their state/.test(l))); i++) await new Promise((z) => setTimeout(z, 2));
      state = stateOf(h.dir);
    } finally { MR.runMigrations = run0; close(h); }
    return { held, said: said || null, state };
  };
  const real = await startDropLeg(ENG, 'start-drop'), red = await startDropLeg(ENG_noW3, 'start-drop-red');
  ok(real.held && real.state === null && /: 0 account\(s\) given their state/.test(String(real.said)), `the start held while the account was removed gives it nothing (${real.said}) — no state stands under the id`, real);
  ok(red.held && !!red.state, `RED (the start without its drop check, in a copy): the removed account's state is written after its drop (${red.said})`, red);
}

console.log('㉒ C1–C3 THE ACCOUNT\'s OWN PAGE through the real row: dark, nothing; the working line; the end lines; the spend road; a person\'s hold and its lift');
{
  const rowOf = (h) => (h.e2.digest({ scope: 'accounts' }).adapters || []).find((a) => a.id === 'gmail') || null;
  const dark = await rig('page-dark', { on: false });
  await ticks(dark, 2);
  const darkRow = rowOf(dark); close(dark);
  ok(!!darkRow && darkRow.oldMail === null, 'the switch off: the row says nothing of the run (dark)', darkRow && darkRow.oldMail);
  const h = await rig('page-run');
  const t1 = await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3;
  for (let i = 0; i < 400 && !(rowOf(h) || {}).oldMail; i++) await new Promise((z) => setTimeout(z, 5));   // the count off the loop lands, and draws the line (a count in flight says nothing)
  const during = rowOf(h);
  await ticks(h, 8);
  const after = rowOf(h);
  close(h);
  ok(t1.seen.some((x) => x.asked !== undefined) && during.oldMail && during.oldMail.line === 'working' && during.oldMail.perMin === 3 && !!during.oldMail.figure && (Number.isSafeInteger(during.oldMail.figure.minutes) || Number.isSafeInteger(during.oldMail.figure.hours)),
    `C3: while the run works on the account its row carries the working line (${J(during.oldMail)})`);
  ok(during.budget && during.budget.spentBy && during.budget.spentBy.oldmail > 0 && 'walk' in during.budget.spentBy && 'auto' in during.budget.spentBy,
    `r11290: the account card's spend breakdown lists what the run spent beside the other roads (${J(during.budget && during.budget.spentBy)})`);
  ok(after.oldMail && after.oldMail.line === 'end' && after.oldMail.kept === 2 && after.oldMail.refused === 0 && typeof after.oldMail.sig === 'string',
    `C2: the run's end written — the row carries the end line (${J(after.oldMail)})`);
  const dead = await rig('page-signin', { threadStatus: 401 });
  await ticks(dead, 3);
  const heldRow = rowOf(dead);
  const c0 = dead.calls.length;
  await ticks(dead, 2);
  const still = threadReads(dead.calls, c0).length;
  await dead.e2.store.adapters.update((ad) => { const r0 = ad.adapters.find((x) => x.id === 'gmail'); r0.lastAuthAt = T0 + 1; });   // a person's sign-in
  await ticks(dead, 2);
  const lifted = threadReads(dead.calls, c0).length;
  close(dead);
  ok(heldRow.oldMail && heldRow.oldMail.line === 'hold' && heldRow.oldMail.why === 'signin-dead' && still === 0 && lifted >= 1,
    `C1 / C4: a sign-in dead — the row carries its ONE line (${J(heldRow.oldMail)}), nothing asked while it stands (${still}); a person's sign-in lifts it (${lifted} read)`);
}

// THE WAITS AND THE OPENED ONE: BEGINS (主开发 r15490) — every leg from here to the mark ENDS runs in the heavy twin; a new one goes inside
if (WAITS) {
// THE FORM BEFORE ROUND 466's CURES (主开发 r15517), one copy: four cuts, each read by its own leg of ㉒b (2c, 2c') and ㉒c (2')
const ENG_8da = MK.load('src/server/channels-engine.js', [
  ['          const k = `ahead:${rec.id}/${x.convId}`;\n', '          throw err;\n', 'an opened conversation that cannot be read ends the tick'],
  [" || why === 'person-walk') oldMail.yieldPlace(rec.id);", ') oldMail.yieldPlace(rec.id);', 'the place kept while the history is fetched'],
  ['if (!n || (n.some !== true && !Number.isSafeInteger(n.owed))) oldMailCount(rec, st);', 'if (!n) oldMailCount(rec, st);', 'the count made once'],
  ['return a ? oldMailView(r, oldMailWhy(r, adapterFor(r), a)) : null;', "return a ? oldMailView(r, r.enabled === false ? 'account' : null) : null;", 'the landing draws for no reason'],
].reduce((s, [from, to, what]) => anchored(s, from, to, `${what} (8da4b7671)`), ESRC), 'before-round-466');
console.log('㉒b 主开发 r15475: a WAIT is said and needs nobody — the storage limit (never on a finished account); the hub\'s own disk and storage, said on the page and tried again after an hour');
{
  const HOUR = 3600e3, ROOM = { free: 1e12, total: 2e12 }, LOW = { free: 1e9, total: 2e12 }, BUDGET = 'channels.attachmentBudgetMB';
  const { oldMailNeedsYou } = await import(new URL('../src/lib/channel-groups-view.js', import.meta.url).href);
  const { oldMailLineText } = require(path.join(REPO, 'src/channel-caps.js'));
  const lineOf = (h, id = 'gmail') => { const a = (h.e2.digest({ scope: 'accounts' }).adapters || []).find((x) => x.id === id); return (a && a.oldMail) || null; };
  const asksOf = (calls, from) => vendorCalls(calls, from).filter((c) => c.path === '/labels' || c.path.startsWith('/threads/thr_')).length;   // every call the run itself makes in these legs: a conversation's read, a labels listing
  const is = (v, line, why) => !!v && v.line === line && v.why === why;
  const red = (from, to, what, tag) => MK.load('src/server/channels-engine.js', anchored(ESRC, from, to, what), tag);
  const SAID = "    else if (h && !limit && why !== 'account' && OldMailRun.HUB_RETRY_HOLDS.includes(h.why)) v = { line: 'wait', why: h.why };";
  const DUE = 'const due = recs.filter((r) => oldMail.hubRetryDue(r.id));';
  /** the account's line once it is drawn: the count off the loop lands and draws it (`looks`: a count of looks, never a clock) → the line, or null */
  const drawn = async (h, id = 'gmail', looks = 400) => { for (let i = 0; i < looks && !lineOf(h, id); i++) await new Promise((z) => setTimeout(z, 5)); return lineOf(h, id); };
  const recordOf = (h, id, act) => h.e2.store.adapters.update((ad) => act(ad.adapters.find((x) => x.id === id)));   // a change of the account's record: a person's switch, its own pass
  const forEverEng = red(DUE, 'const due = [];', 'a hold of the hub\'s own never tried again (10d5caab2)', 'hub-hold-for-ever');

  // (1) THE STORAGE LIMIT: a run that stands says it waits, quietly; the limit removed, it goes on; a finished account keeps its end line
  // and an account with no run says nothing
  const lineUnder = async (eng, tag, own, more = {}) => { const f = await rig(tag, { eng, settings: { [BUDGET]: 64 }, own, ...more }); await ticks(f, 2); const v = await drawn(f, 'gmail', 20); close(f); return v; };   // a hub that starts under a limit → the account's line
  const limitLeg = async (eng, tag) => {
    const settings = { [BUDGET]: 64 };
    const h = await rig(`${tag}-run`, { eng, settings });
    const c0 = h.calls.length;
    await ticks(h, 2);
    const waits = await drawn(h), under = threadReads(h.calls, c0).length;
    await recordOf(h, 'gmail', (r0) => { r0.lastPass = { ...r0.lastPass, ok: false }; });   // the account's own pass failed: this tick waits for ANOTHER reason
    await h.e2.oldMailTick();
    const meanwhile = lineOf(h);
    await recordOf(h, 'gmail', (r0) => { r0.lastPass = { ...r0.lastPass, ok: true }; });
    delete settings[BUDGET];
    await ticks(h, 8);
    const after = lineOf(h), finished = stateOf(h.dir);
    close(h);
    return { waits, under, meanwhile, after, written: !!(finished && finished.written), fin: await lineUnder(eng, `${tag}-fin`, finished || true), none: await lineUnder(eng, `${tag}-none`, false), nought: await lineUnder(eng, `${tag}-nought`, true, { msgs: [] }) };
  };
  const lim = await limitLeg(ENG, 'wait-limit');
  ok(is(lim.waits, 'wait', 'limit-set') && oldMailNeedsYou(lim.waits) === false && /storage limit is set/.test(oldMailLineText(lim.waits, {})) && lim.under === 0 && is(lim.meanwhile, 'wait', 'limit-set'),
    `a storage limit set: the run waits and its row says so (${J(lim.waits)}), the account needing NOBODY for it; nothing asked (${lim.under}); the line stays while the tick waits for something else (${J(lim.meanwhile)})`, lim);
  ok(lim.after && lim.after.line === 'end' && lim.after.kept === 2 && lim.written && J(lim.fin) === J(lim.after) && lim.none === null && lim.nought === null,
    `the limit removed, the run goes on to its end (${J(lim.after)}); a FINISHED account under a limit, after a restart, keeps its end line (${J(lim.fin)}); one with no run says nothing (${J(lim.none)}), nor one with a run and no older mail to wait for (${J(lim.nought)})`, lim);
  const forNothing = await lineUnder(red("if (rd.state && oldMailOwes(rec, rd.state)) v = { line: 'wait', why: 'limit-set' };", "if (rd.state) v = { line: 'wait', why: 'limit-set' };", 'the limit said wherever a state stands (f73675e5f)', 'limit-for-nothing'), 'wait-limit-nought', true, { msgs: [] });
  ok(is(forNothing, 'wait', 'limit-set'), 'RED (f73675e5f): an account with no older mail at all asks the person to remove the limit', forNothing);
  const limRed = await limitLeg(red(SAID, `    else if (limit) v = { line: 'hold', why: 'limit-set' };\n${SAID}`, 'the limit a person\'s hold, whatever the run\'s state (10d5caab2)', 'limit-a-hold'), 'wait-limit-red');
  ok(oldMailNeedsYou(limRed.waits) && oldMailNeedsYou(limRed.fin) && oldMailNeedsYou(limRed.none), `RED (10d5caab2): while a limit is set EVERY mail account's section says it needs attention — the run waiting, the run finished (${J(limRed.fin)}), the account with none (${J(limRed.none)})`, limRed);
  const flick = await limitLeg(red("limit = why !== 'account' && Number.isFinite(attachmentBudgetBytes());", "limit = why === 'limit-set';", 'the limit read from the tick\'s reason', 'limit-by-reason'), 'wait-limit-flick');
  ok(is(flick.waits, 'wait', 'limit-set') && !is(flick.meanwhile, 'wait', 'limit-set'), `RED (the limit read from the tick's reason): the line goes while the account's own pass is the reason (${J(flick.meanwhile)}), and comes back`, flick);

  // (2) THE HUB's OWN DISK: said on the page; looked at again an hour after it was met, before any call; with room the run goes on by itself
  const LABELS = { options: { scope: 'labels', labels: 'Receipts' }, labels: ['Label_7'], labelList: [{ id: 'Label_7', name: 'Receipts' }] };   // a coverage by label names: a listing goes before the first read
  const diskLeg = async (eng, tag, bad, more = {}) => {
    const disk = { now: ROOM }, h = await rig(tag, { eng, disk, ...more });
    disk.now = bad;
    const c0 = h.calls.length, reads = () => asksOf(h.calls, c0), out = [];
    const mark = () => out.push({ line: lineOf(h), reads: reads() });
    await ticks(h, 2); mark();                             // met
    h.mono.t += HOUR; await ticks(h, 2); mark();           // an hour on, the disk still so: looked at again, nothing asked
    disk.now = ROOM; await ticks(h, 3); mark();            // room, inside the hour: still waiting
    h.mono.t += HOUR; await ticks(h, 8); mark();           // the hour over
    close(h);
    return out;
  };
  const low = await diskLeg(ENG, 'wait-disk', LOW), unread = await diskLeg(ENG, 'wait-unread', null), byLabel = await diskLeg(ENG, 'wait-labels', LOW, LABELS);
  const goesOn = (r, why) => r.slice(0, 3).every((x) => is(x.line, 'wait', why) && oldMailNeedsYou(x.line) === false && oldMailLineText(x.line, {}) !== '' && x.reads === 0) && r[3].reads >= 1 && r[3].line && r[3].line.line === 'end' && r[3].line.kept === 2;
  ok(goesOn(low, 'disk-low'), `the disk nearly full: the row says it (${J(low[0].line)}), nothing asked of the provider while it is so — at the hour's look neither; with room again the run goes on by itself after the hour (${J(low[3])})`, low);
  ok(goesOn(unread, 'disk-unread'), `the disk not read: said as that (${J(unread[0].line)}), never as full; read again, the run goes on by itself (${J(unread[3])})`, unread);
  ok(goesOn(byLabel, 'disk-low'), `a coverage by label names, the disk nearly full: not even the labels are listed, at the first meeting and at the hour's look (${byLabel[1].reads} calls), and the line stays (${J(byLabel[1].line)})`, byLabel);
  const LOOK = '    if (dh) return { hold: dh };\n    const sc = oldMailScopeNow(ad), key = oldMailScopeKey(sc);\n', ASK = "    if (Number.isFinite(attachmentBudgetBytes())) return { hold: 'limit-set' };   // (the disk's floor";
  const lateLook = MK.load('src/server/channels-engine.js', anchored(anchored(ESRC, LOOK, '    const sc = oldMailScopeNow(ad), key = oldMailScopeKey(sc);\n', 'no look at the prepare door'), ASK, `    { const dh = await oldMailDiskHold(); if (dh) return { hold: dh }; }\n${ASK}`, 'the look in the ask (10d5caab2)'), 'disk-looked-at-in-the-ask');
  const late = await diskLeg(lateLook, 'wait-labels-red', LOW, LABELS);
  ok(late[0].reads >= 1 && is(late[0].line, 'wait', 'disk-low'), `RED (10d5caab2: the look in the ask, after the listing): a full disk still asks the provider for its labels (${late[0].reads})`, late);
  const forEver = await diskLeg(forEverEng, 'wait-disk-red', LOW);
  ok(forEver[3].reads === 0 && is(forEver[3].line, 'wait', 'disk-low'), `RED (10d5caab2: held until the hub's next start): the disk has room for an hour and the run still waits (${J(forEver[3])})`, forEver);
  const silent = await diskLeg(red(SAID, '', 'the hub\'s own hold said nowhere (10d5caab2)', 'hub-hold-silent'), 'wait-disk-silent', LOW);
  ok(silent[0].line === null && silent[1].line === null, 'RED (10d5caab2): the disk nearly full and the account\'s page says nothing', silent);
  const asFull = await diskLeg(red("return dh ? (dh.why === 'unread' ? 'disk-unread' : 'disk-low') : null; }", "return dh ? 'disk-low' : null; }", 'a disk not read held as full (10d5caab2)', 'unread-as-full'), 'wait-unread-red', null);
  ok(is(asFull[0].line, 'wait', 'disk-low'), 'RED (10d5caab2\'s one name for both): a disk that could not be read is said to be nearly full', asFull[0]);

  // (2b) TWO ACCOUNTS: both held by the disk, each line stays at the hour's look; the cause gone, BOTH lines go at the first tick — also the
  // one's that tick did not reach: the running one (the disk's meetings left the second in the hub's one place) asks and ends it
  const twoLeg = async (eng, tag) => {
    const disk = { now: ROOM }, settings = { [BUDGET]: 64 }, h = await rig(tag, { eng, disk, settings, msgs: TWO_CONVS }), id2 = await secondAccount(h, tag);
    const c0 = h.calls.length, out = [];
    const tick = async (n = 1) => { for (let i = 0; i < n; i++) { await h.e2.idle(id2); await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3; } };
    const mark = () => out.push({ first: lineOf(h), second: lineOf(h, id2), asks: asksOf(h.calls, c0) });
    await tick(); await drawn(h); await drawn(h, id2); mark();      // 0 the limit (each account's count of its owed mails lands and draws its line)
    delete settings[BUDGET]; disk.now = LOW; await tick(); mark();  // 1 the limit gone, the disk nearly full
    h.mono.t += HOUR; await tick(); mark();                        // 2 the hour's look, still so
    disk.now = ROOM; h.mono.t += HOUR; await tick(); mark();       // 3 room: one account asks, the other is not reached
    settings[BUDGET] = 64; h.mono.t += 60e3; await tick(); mark(); // 4 the limit again
    delete settings[BUDGET]; h.mono.t += 60e3; await tick(); mark();   // 5 …and gone
    await tick(16); mark();                                        // 6 both to their ends
    close(h);
    return out;
  };
  const two = await twoLeg(ENG, 'wait-two'), both = (i, why) => is(two[i].first, 'wait', why) && is(two[i].second, 'wait', why);
  ok(both(0, 'limit-set') && both(1, 'disk-low') && both(2, 'disk-low') && two[2].asks === 0,
    `two accounts under one limit, then one full disk: each page says its wait, at the hour's look too, and nothing is asked (${two[2].asks})`, two);
  ok(two[3].asks === 1 && two[3].second && two[3].second.line === 'working' && is(two[3].first, 'wait', 'turn') && oldMailNeedsYou(two[3].first) === false && oldMailLineText(two[3].first, {}) !== '' && both(4, 'limit-set')
    && ['first', 'second'].every((k) => !is(two[5][k], 'wait', 'limit-set') && two[6][k] && two[6][k].line === 'end'),
    `the disk has room: the running account asks (${two[3].asks}, ${J(two[3].second)}) and the other's line changes in the SAME tick — it waits its turn (${J(two[3].first)}); the limit set, both say it, and removed, neither; both runs come to their ends`, two);
  const twoRed = await twoLeg(red('for (const rec of stopped ? [] : unmet) await', 'for (const rec of []) await', 'an account the tick did not reach not drawn', 'line-outlives-its-cause'), 'wait-two-red');
  ok(is(twoRed[3].first, 'wait', 'disk-low'), 'RED (an account the tick did not reach not drawn): the disk has room and the other account asks, and this one\'s page still says the disk is nearly full', twoRed[3]);

  // (2c) THE ONE PLACE (主开发 r15490): the running account switched off by the person, its own live pass failing (a sign-in that died), or its
  // history being fetched at the person's press (r15517; here that walk waits for the provider, so it asks nothing), is not held by the run —
  // it gives the hub's place up, the other account runs, and its page no longer says it works; back again, it goes on
  const placeUp = async (eng, tag, cut, mend) => {
    const h = await rig(tag, { eng, msgs: TWO_CONVS }), id2 = await secondAccount(h, tag);
    const tick = async (n = 1) => { for (let i = 0; i < n; i++) { await h.e2.idle(id2); await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3; } };
    const kept2 = async () => { const x = await h.e2.store.attachmentGetAsync(id2, CONV2, OMR.keptBodyName('m-old-3'), 'm-old-3'); return !!(x && x.meta); };
    await tick(); const runs = await drawn(h), waits = await drawn(h, id2);
    await recordOf(h, 'gmail', cut); await tick(4);
    const cutLine = lineOf(h), second = await kept2(), still = lineOf(h, id2);
    await recordOf(h, 'gmail', mend); await tick(12);
    const end = lineOf(h); close(h);
    return { runs, waits, cutLine, second, still, end };
  };
  const OFF = [(r0) => { r0.enabled = false; }, (r0) => { r0.enabled = true; }], DEAD = [(r0) => { r0.lastPass = { ...r0.lastPass, ok: false }; }, (r0) => { r0.lastPass = { ...r0.lastPass, ok: true }; }];
  const WALK = [(r0) => { r0.walk = require(path.join(REPO, 'src/walk-step.js')).fresh(T0, 'owner', 'account', { vendorUntil: T0 + HOUR }); }, (r0) => { delete r0.walk; }];
  const off = await placeUp(ENG, 'place-off', ...OFF), dead = await placeUp(ENG, 'place-dead', ...DEAD), walks = await placeUp(ENG, 'place-walk', ...WALK);
  for (const [what, r] of [['switched off by the person', off], ['its own live pass failing', dead], ['its history being fetched at the person\'s press', walks]]) ok(r.runs && r.runs.line === 'working' && is(r.waits, 'wait', 'turn') && r.second && !(r.cutLine && r.cutLine.line === 'working') && r.end && r.end.line === 'end',
    `the running account, ${what}: the second, that waited its turn (${J(r.waits)}), RUNS and its old mail is kept; the first's page no longer says it works (${J(r.cutLine)}), and back again it goes on to its end (${J(r.end)})`, r);
  const keeps = red("      if (why === 'account' || why === 'live-pass' || why === 'person-walk') oldMail.yieldPlace(rec.id);\n", '', 'the place kept by an account that cannot go (10d5caab2)', 'place-kept');
  const offRed = await placeUp(keeps, 'place-off-red', ...OFF), deadRed = await placeUp(keeps, 'place-dead-red', ...DEAD);
  ok(!offRed.second && !deadRed.second && deadRed.cutLine && deadRed.cutLine.line === 'working', `RED (10d5caab2): the running account cannot go and keeps the place — the second never asks; with a dead sign-in the first's page even says it works (${J(deadRed.cutLine)})`, { offRed, deadRed });
  const walkRed = await placeUp(ENG_8da, 'place-walk-red', ...WALK);
  ok(!walkRed.second && is(walkRed.still, 'wait', 'turn'), `RED (8da4b7671): the running account's history is being fetched and it keeps the place — the second never asks, and its page still says that another account goes first (${J(walkRed.still)})`, walkRed);

  // (2c') THE COUNT OF AN ACCOUNT WHOSE TURN HAS NOT COME (主开发 r15517): one that failed is made again at the count's own pace, never at the
  // ticks between; and its landing draws the line for the reason of THAT moment (here the account's own live pass fails while the count is out)
  const countLeg = async (eng, tag, passFails) => {
    const h = await rig(tag, { eng, msgs: [...TWO_CONVS, mail('m-old-9', T0 - 43200e3, { conv: 'thr_old_0009' })] }), id2 = await secondAccount(h, tag);
    const page0 = h.e2.store.readKeepPageSettled, sw = { fail: !passFails, reads: 0, out: null, land: null };
    if (passFails) sw.out = new Promise((z) => { sw.land = z; });
    h.e2.store.readKeepPageSettled = async (a, ...r) => { if (a === id2) { sw.reads++; if (sw.out) await sw.out; if (sw.fail) throw Object.assign(new Error('EIO, read'), { code: 'EIO' }); } return page0(a, ...r); };
    const tick = async () => { await h.e2.idle(id2); await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3; };
    await tick();
    if (passFails) { await recordOf(h, id2, DEAD[0]); sw.land(); const line = await drawn(h, id2, 40); close(h); return { line, reads: sw.reads }; }
    const first = await drawn(h, id2, 20), r1 = sw.reads;
    sw.fail = false; await tick(); const between = await drawn(h, id2, 20), r2 = sw.reads;
    h.mono.t += HOUR / 2; await tick(); const again = await drawn(h, id2, 40); close(h);
    return { first, r1, between, r2, again, r3: sw.reads };
  };
  const cnt = await countLeg(ENG, 'count-again', false), cntRed = await countLeg(ENG_8da, 'count-again-red', false);
  ok(cnt.first === null && cnt.r1 >= 1 && cnt.between === null && cnt.r2 === cnt.r1 && is(cnt.again, 'wait', 'turn') && cnt.r3 > cnt.r2, `the count of an account whose turn has not come failed: no line (${J(cnt.first)}), no second count at the next tick (${cnt.r2} read(s)); half an hour on it is made again and the page says that it waits its turn (${J(cnt.again)})`, cnt);
  ok(cntRed.r1 >= 1 && cntRed.r3 === cntRed.r1 && cntRed.again === null, `RED (8da4b7671: the count made once): the records can be read again and the page says nothing until the hub's next start (${cntRed.r3} read(s))`, cntRed);
  const lands = await countLeg(ENG, 'count-lands', true), landsRed = await countLeg(ENG_8da, 'count-lands-red', true);
  ok(lands.reads >= 1 && lands.line === null && is(landsRed.line, 'wait', 'turn'), `the account's own live pass fails while its count is out: the landing draws no turn it does not wait for (${J(lands.line)}); RED (8da4b7671): «wait their turn» (${J(landsRed.line)})`, { lands, landsRed });

  // (2d) A HOLD OF THE HUB's OWN ON AN ACCOUNT THE PERSON SWITCHED OFF: «they go on by themselves» is not true of it — not said; back on, said again
  const offHeld = async (eng, tag) => {
    const disk = { now: ROOM }, h = await rig(tag, { eng, disk }), out = [];
    disk.now = LOW; await ticks(h, 2); out.push(lineOf(h));
    await recordOf(h, 'gmail', OFF[0]); await ticks(h, 1); out.push(lineOf(h));
    await recordOf(h, 'gmail', OFF[1]); await ticks(h, 1); out.push(lineOf(h));
    close(h); return out;
  };
  const oh = await offHeld(ENG, 'wait-off'), ohRed = await offHeld(red(SAID, SAID.replace(" && why !== 'account'", ''), 'the hub\'s hold said on an account switched off (f73675e5f)', 'said-while-off'), 'wait-off-red');
  ok(is(oh[0], 'wait', 'disk-low') && oh[1] === null && is(oh[2], 'wait', 'disk-low') && is(ohRed[1], 'wait', 'disk-low'), `an account held by the disk, then switched off: its line goes (${J(oh[1])}), and is back with the account; RED (f73675e5f): it reads that it goes on by itself`, { oh, ohRed });

  // (2e) A STOP WHILE THE HOUR's LOOK IS OUT: nothing reads a driver that went
  const stopLeg = async (eng, tag) => {
    let armed = false, h = null;
    const disk = { bad: null, get now() { if (armed) { armed = false; close(h); } return this.bad || ROOM; } };
    h = await rig(tag, { eng, disk });
    disk.bad = LOW; await ticks(h, 2); const met = lineOf(h);
    h.mono.t += HOUR; await settle(h); armed = true;
    let said = 'nothing thrown'; try { await h.e2.oldMailTick(); } catch (e) { said = String((e && e.message) || e); }
    const looked = !armed; armed = false; close(h); return { met, looked, said };
  };
  const stopped = await stopLeg(ENG, 'stop-in-look'), stoppedRed = await stopLeg(red('async function oldMailTickOf(oldMail) {', 'async function oldMailTickOf() {', 'the tick over the engine\'s own driver (f73675e5f)', 'driver-gone'), 'stop-in-look-red');
  ok(is(stopped.met, 'wait', 'disk-low') && stopped.looked && stopped.said === 'nothing thrown' && stoppedRed.looked && stoppedRed.said !== 'nothing thrown', `the hub stops while the hour's look is out: the tick ends quietly; RED (f73675e5f: the engine's own driver read after the wait): «${stoppedRed.said}»`, { stopped, stoppedRed });

  // (2f) A PERSON's ACT WHILE THE ASK IS OUT: a sign-in lifts the hold that ask meets (the facts are those from before the step); a storage
  // limit set and removed again leaves those facts equal — its hold goes because no limit stands
  const actLeg = async (eng, tag) => {
    const hooks = {}, h = await rig(tag, { eng, hooks, threadStatus: 401 });
    let once = true;
    hooks.onThread = async () => { if (once) { once = false; await recordOf(h, 'gmail', (r0) => { r0.lastAuthAt = T0 + 1; }); } };   // a sign-in lands while the read is out
    const c0 = h.calls.length;
    await ticks(h, 16);
    const n = threadReads(h.calls, c0).length; close(h);
    return n;
  };
  const act = await actLeg(ENG, 'act-in-flight'), actRed = await actLeg(red('oldMailPersonSig.set(rec.id, person0);', 'oldMailPersonSig.set(rec.id, oldMailPersonOf(rec));', 'the person\'s facts read after the step (10d5caab2)', 'act-in-flight-lost'), 'act-in-flight-red');
  ok(act === 2 && actRed === 1, `a sign-in that lands while the ask is out lifts the «sign in again» that ask met: asked once more (${act}), then held; RED (the facts read after the step, 10d5caab2): held for good on a sign-in already made (${actRed})`);

  const limitFlash = async (eng, tag) => {
    const hooks = {}, settings = {}, h = await rig(tag, { eng, hooks, settings });
    let once = true;
    hooks.onThread = async () => { if (once) { once = false; settings[BUDGET] = 64; } };   // the limit set while the read is out…
    const c0 = h.calls.length; await ticks(h, 1);
    delete settings[BUDGET]; await ticks(h, 8);   // …and removed before the next tick
    const r = { asks: threadReads(h.calls, c0).length, line: lineOf(h) }; close(h); return r;
  };
  const flash = await limitFlash(ENG, 'limit-flash'), flashRed = await limitFlash(red("      if (oldMail.heldOf(rec.id) === 'limit-set' && !Number.isFinite(attachmentBudgetBytes())) { oldMail.lift(rec.id); oldMailPersonSig.delete(rec.id); }", '', 'a limit\'s hold lifted by the facts alone (f73675e5f)', 'limit-flash-held'), 'limit-flash-red');
  ok(flash.asks === 2 && flash.line && flash.line.line === 'end' && flash.line.kept === 2 && flashRed.asks === 1 && flashRed.line === null, `a storage limit set while an ask is out and removed before the next tick: asked again and kept (${flash.asks} reads, ${J(flash.line)}); RED (f73675e5f): held for good, with no line (${flashRed.asks} read)`, { flash, flashRed });

  // (3) THE STORAGE FAILED A WRITE: said; asked again once after the hour, never at the ticks between
  const refusing = (h, code, whose = () => true) => { const put0 = h.e2.store.attachmentPut, sw = { on: true }; h.e2.store.attachmentPut = (a, ...r) => (sw.on && whose(a) ? Promise.reject(Object.assign(new Error(`${code}, write`), { code })) : put0(a, ...r)); return sw; };
  const storeLeg = async (eng, tag) => { const h = await rig(tag, { eng }), refuse = refusing(h, 'EIO');
    const c0 = h.calls.length, reads = () => threadReads(h.calls, c0).length;
    await ticks(h, 4);
    const met = lineOf(h), r1 = reads();
    refuse.on = false; await ticks(h, 4);
    const r2 = reads();
    h.mono.t += HOUR; await ticks(h, 8);
    const after = lineOf(h), r3 = reads();
    close(h);
    return { met, r1, r2, r3, after }; };
  const st = await storeLeg(ENG, 'wait-store'), stRed = await storeLeg(forEverEng, 'wait-store-red');
  ok(is(st.met, 'wait', 'store-error') && oldMailNeedsYou(st.met) === false && oldMailLineText(st.met, {}) !== '' && st.r1 === 1 && st.r2 === 1 && st.r3 >= 2 && st.after && st.after.line === 'end' && st.after.kept === 2,
    `a kept text the storage refused: said (${J(st.met)}), one read and no more at the ticks between (${st.r2}); after the hour asked again and kept (${st.r3} reads, ${J(st.after)})`, st);
  ok(stRed.r3 === 1 && is(stRed.after, 'wait', 'store-error'), `RED (10d5caab2: held until the hub's next start): the storage answers again and the run still waits (${stRed.r3} read)`, stRed);
  // …of an account whose turn has not come: due an hour on, its hold goes though another account runs («every hour» is true of it), by no call
  const storeTwo = async (eng, tag) => {
    const h = await rig(tag, { eng, msgs: TWO_CONVS }), id2 = await secondAccount(h, tag);
    await h.e2.store.index.update(() => { const en = h.e2.store.index.entry(id2, CONV); en.title = 'Your parking is confirmed'; en.kind = 'thread'; en.lastAt = T0; en.listedAt = T0; });   // a second conversation of the second account: its run is still at work an hour on
    await h.e2.store.appendRecords(id2, CONV, [oldRecordOf(mail('m-old-1', T0 - 3 * 86400e3))]); await h.e2.idle(id2); await h.e2.settleWakes(); h.pace.t += 600e3;
    refusing(h, 'EIO', (a) => a === 'gmail');
    const tick = async () => { await h.e2.idle(id2); await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3; };
    await tick(); await tick(); const met = lineOf(h);
    const c0 = h.calls.length; h.mono.t += HOUR; await tick();
    const r = { met, after: await drawn(h), asks: asksOf(h.calls, c0), second: await drawn(h, id2) }; close(h); return r;   // the first's owed mails were never counted while it was held: the count lands and draws its line
  };
  const sTwo = await storeTwo(ENG, 'store-two'), sTwoRed = await storeTwo(red(DUE, 'const due = recs.filter((r) => oldMail.hubRetryDue(r.id) && OldMailRun.DISK_HOLDS.includes(oldMail.heldOf(r.id)));', 'the storage\'s hold lifted by no look of the tick (f73675e5f)', 'store-waits-its-turn'), 'store-two-red');
  ok(is(sTwo.met, 'wait', 'store-error') && is(sTwo.after, 'wait', 'turn') && sTwo.asks === 1 && sTwo.second && sTwo.second.line === 'working' && is(sTwoRed.after, 'wait', 'store-error'), `the storage's hold of an account whose turn has not come goes at its hour (${J(sTwo.after)}), the one ask of that tick the running account's; RED: it says «every hour» and nothing tries it (${J(sTwoRed.after)})`, { sTwo, sTwoRed });
  // …a quota: the storage refuses for want of space while the disk shows room — held under the disk's name, and one conversation read an hour
  { const h = await rig('wait-quota'), refuse = refusing(h, 'EDQUOT'), c0 = h.calls.length, out = [];
    const mark = async (n) => { await ticks(h, n); out.push({ line: lineOf(h), reads: threadReads(h.calls, c0).length }); };
    await mark(4); h.mono.t += HOUR; await mark(4); refuse.on = false; await mark(4); h.mono.t += HOUR; await mark(8); close(h);
    ok(out.slice(0, 3).every((x) => is(x.line, 'wait', 'disk-low')) && J(out.slice(0, 3).map((x) => x.reads)) === J([1, 2, 2]) && out[3].line && out[3].line.line === 'end', `a quota, the disk itself with room: said as the disk's, one conversation read an hour (${out.map((x) => x.reads).join(', ')}), and on to its end once the space is there`, out); }
}

console.log('㉒c 主开发 r15490: a conversation a PERSON opened goes first — one ask, the run\'s own; the order and the hub\'s one place stay where they were; the open window shows the text; a hold met on it goes with its cause');
{
  // the background's share of ONE minute, wide: the suite's wall clock stands still, so every ask of a leg is spent in it
  const WIDE = { 'channels.budgetGmailPerMin': 6000, 'channels.walkBudgetSharePct': 50 };
  const many = (n) => Array.from({ length: n }, (_, i) => `thr_many_${String(i).padStart(3, '0')}`), oldOf = (c, i) => mail(`m-${c}`, T0 - (60 - i) * 86400e3, { conv: c });
  const polled = (h, id, convs) => { for (const c of convs) h.e2.store.stamps.set(`${id}/${c}`, { lastPollAt: T0 }); };   // read just now: an opening asks the provider for nothing of its own
  const recordOf = (h, id, act) => h.e2.store.adapters.update((ad) => act(ad.adapters.find((x) => x.id === id)));
  const lineOf = (h, id) => ((h.e2.digest({ scope: 'accounts' }).adapters || []).find((x) => x.id === id) || {}).oldMail || null;
  /** one tick with the accounts idle, the pace's bucket full and a whole minute free → the conversations it asked for, «account/conversation» */
  const turn = async (h, out, ids = ['gmail']) => {
    for (const id of ids) await h.e2.idle(id);
    await h.e2.settleWakes(); h.pace.t += 600e3; h.mono.t += 61e3;
    const c = h.calls.length, v = await h.e2.oldMailTick();
    out.asks.push(...(v.seen || []).filter((s) => s.asked !== undefined).map((s) => `${s.account}/${s.asked.split('\n')[0]}`)); out.reads += threadReads(h.calls, c).length;
  };
  const cut = (from, to, what) => (src) => anchored(src, from, to, what), copy = (tag, ...cuts) => MK.load('src/server/channels-engine.js', cuts.reduce((s, f) => f(s), ESRC), tag);
  const ENG_order = copy('opened-not-first', cut('const ahead = await oldMailAheadNext(oldMail, recs);', 'const ahead = null;', 'the run\'s order alone (d7f0bbdcc)'));
  const ENG_anyBeat = copy('any-beat-window-not-told', cut('if (!was && person === true) oldMailAheadNote(rec, convId);', 'if (!was) oldMailAheadNote(rec, convId);', 'every beat an opening'), cut('if (landed.length) await oldMailRedraw(', 'if (false) await oldMailRedraw(', 'the open window told nothing'));
  const ENG_ownTurn = copy('lifted-at-its-own-turn', cut('      if (oldMail.doneOf(rec.id)) continue;\n', '      if (oldMail.doneOf(rec.id) || (running && rec.id !== running)) continue;\n', 'a hold\'s cause looked at in the account\'s own turn alone (d7f0bbdcc)'));

  // (1) ONE ACCOUNT, SIX CONVERSATIONS: the fourth opened by the person, the fifth's beat an agent's (the route tells a bearer apart), the sixth
  // opened while the account was switched off
  const orderLeg = async (eng, tag) => {
    const convs = many(6), sent = [], h = await rig(tag, { eng, settings: WIDE, sent, msgs: convs.map(oldOf) }), out = { asks: [], reads: 0 };
    polled(h, 'gmail', convs);
    await turn(h, out);
    await recordOf(h, 'gmail', (r0) => { r0.enabled = false; }); await h.e2.watch('gmail', convs[5], { person: true }); await recordOf(h, 'gmail', (r0) => { r0.enabled = true; });
    await h.e2.watch('gmail', convs[3], { person: true }); sent.length = 0;
    await turn(h, out);
    const revisedOf = () => sent.filter((m) => m && m.revised).flatMap((m) => Object.entries(m.revised));
    for (let i = 0; i < 40 && !revisedOf().length; i++) await new Promise((z) => setTimeout(z, 5));   // a count of looks, never a clock
    const [key, rows] = revisedOf()[0] || [null, {}], row = rows[`m-${convs[3]}`] || null;
    out.shown = row ? { key, body: (row.attachments || [])[0] || null, files: (row.attachments || []).length } : null;
    await h.e2.watch('gmail', convs[4]);
    for (let i = 0; i < 6; i++) await turn(h, out);
    out.told = [...new Set(revisedOf().map(([k]) => k))]; await h.e2.settleWakes(); const st = stateOf(h.dir); out.end = st && { kept: st.kept, written: st.written };
    close(h); return { ...out, order: out.asks.map((x) => Number(x.slice(-1))) };
  };
  const real = await orderLeg(ENG, 'opened'), inOrder = await orderLeg(ENG_order, 'opened-red'), beat = await orderLeg(ENG_anyBeat, 'opened-beat-red');
  ok(J(real.order) === J([0, 3, 1, 2, 4, 5]) && real.reads === 6 && real.end && real.end.kept === 6 && real.end.written === true,
    `the conversation the person opened is asked for at the next tick, then the order goes on from where it stood (${real.order.join(' ')}): one read a conversation in all (${real.reads}), the end complete (${J(real.end)}); an agent's beat, and one opened while the account was switched off, change nothing`, real);
  ok(real.shown && real.shown.key === `gmail/${many(6)[3]}` && real.shown.body && real.shown.body.kept === true && real.shown.body.id === OMR.keptBodyName(`m-${many(6)[3]}`) && real.shown.files === 2 && !real.told.includes(`gmail/${many(6)[0]}`),
    `the window that stands open is told of the mail's own row with its kept text in it, its file's row beside it (${J(real.shown)}); a conversation in no window is told to nobody (${real.told.length} told)`, real);
  ok(J(inOrder.order) === J([0, 1, 2, 3, 4, 5]), `RED (d7f0bbdcc: the run's order alone): the opened conversation waits for every one before it (${inOrder.order.join(' ')})`, inOrder);
  ok(J(beat.order) === J([0, 3, 4, 1, 2, 5]) && beat.shown === null, `RED (every beat an opening; the window told nothing): an agent's beat goes first too (${beat.order.join(' ')}), and the open window shows the short text until it is opened again`, beat);

  // (2) TWO ACCOUNTS: the second's opened conversation is asked for while the first's run holds the hub's one place — which stays the first's.
  // Then a refused sign-in met on it: the second is held, stands before nobody, and goes on with the person's sign-in — not days later
  const LAST = 'thr_old_0009', twoLeg = async (eng, tag, dead) => {
    const hooks = {}, h = await rig(tag, { eng, hooks, settings: WIDE, msgs: [...TWO_CONVS, mail('m-old-9', T0 - 43200e3, { conv: LAST })] }), id2 = await secondAccount(h, tag), ids = ['gmail', id2], out = { asks: [], reads: 0, lines: [] };
    polled(h, 'gmail', [CONV, CONV2, LAST]); polled(h, id2, [CONV2]);
    await turn(h, out, ids);
    if (dead) hooks.deadFor = CONV2;
    await h.e2.watch(id2, CONV2, { person: true }); await turn(h, out, ids); out.lines.push(lineOf(h, id2));
    hooks.deadFor = null; await turn(h, out, ids); out.lines.push(lineOf(h, id2));
    if (dead) await recordOf(h, id2, (r0) => { r0.lastAuthAt = T0 + 1; });
    await turn(h, out, ids); out.lines.push(lineOf(h, id2));
    close(h); return { ...out, asks: out.asks.map((x) => x.replace(`${id2}/`, 'second/')) };
  };
  const two = await twoLeg(ENG, 'opened-two', false), held = await twoLeg(ENG, 'opened-held', true), heldRed = await twoLeg(ENG_ownTurn, 'opened-held-red', true), dead = (v) => !!v && v.line === 'hold' && v.why === 'signin-dead';
  ok(J(two.asks) === J([`gmail/${CONV}`, `second/${CONV2}`, `gmail/${CONV2}`, `gmail/${LAST}`]) && two.reads === 4, `two accounts: the second's opened conversation is asked for at once, and the first keeps its turn (${two.asks.join(', ')})`, two);
  ok(J(held.asks) === J([`gmail/${CONV}`, `gmail/${CONV2}`, `second/${CONV2}`]) && dead(held.lines[0]) && dead(held.lines[1]) && !dead(held.lines[2]),
    `the second's sign-in refused at its opened conversation: its page says so (${J(held.lines[0])}) and the first's run goes on beside it; signed in again, its line goes at the next tick and its conversation is asked for then (${held.asks.join(', ')})`, held);
  ok(J(heldRed.asks) === J([`gmail/${CONV}`, `gmail/${CONV2}`, `gmail/${LAST}`]) && dead(heldRed.lines[2]), `RED (d7f0bbdcc: a hold's cause looked at in the account's own turn alone): signed in again, the page still asks for it (${J(heldRed.lines[2])}), until the first's run is over`, heldRed);

  // (2') AN OPENED CONVERSATION WHOSE RECORDS CANNOT BE READ (主开发 r15517): it does not go first, said once; the first's run asks in the same
  // tick; the records readable again, the second reaches it in its own order
  const blindLeg = async (eng, tag) => {
    const said = [], out = { asks: [], reads: 0, threw: [] };
    const h = await rig(tag, { eng, settings: WIDE, msgs: [...TWO_CONVS, mail('m-old-9', T0 - 43200e3, { conv: LAST })], log: { log() {}, info() {}, warn: (x) => said.push(String(x)), error() {} } }), id2 = await secondAccount(h, tag), ids = ['gmail', id2];
    const page0 = h.e2.store.readKeepPageSettled; let blind = true;
    h.e2.store.readKeepPageSettled = async (a, c, ...r) => { if (blind && a === id2 && c === CONV2) throw Object.assign(new Error('EIO, read'), { code: 'EIO' }); return page0(a, c, ...r); };
    polled(h, 'gmail', [CONV, CONV2, LAST]); polled(h, id2, [CONV2]);
    const go = async (n) => { for (let i = 0; i < n; i++) try { await turn(h, out, ids); } catch (e) { out.threw.push(String((e && e.code) || e)); } };
    await go(1); await h.e2.watch(id2, CONV2, { person: true }); await go(2);
    const blindAsks = out.asks.length;
    blind = false; await go(4); close(h);
    return { ...out, blindAsks, asks: out.asks.map((x) => x.replace(`${id2}/`, 'second/')), said: said.filter((x) => /opened by the person/.test(x)).map((x) => x.replace(id2, 'second')) };
  };
  const blindOne = await blindLeg(ENG, 'opened-blind'), blindRed = await blindLeg(ENG_8da, 'opened-blind-red');
  ok(!blindOne.threw.length && blindOne.blindAsks === 3 && J(blindOne.asks) === J([`gmail/${CONV}`, `gmail/${CONV2}`, `gmail/${LAST}`, `second/${CONV2}`]) && blindOne.said.length === 1 && blindOne.said[0].startsWith(`[channels] second/${CONV2}: `) && blindOne.said[0].includes('(EIO)'),
    `an opened conversation whose records cannot be read: the first's run asks at that tick and the next (${blindOne.asks.join(', ')}), said once in the journal by its code («${blindOne.said[0]}»), and read in its own order once it can be`, blindOne);
  ok(blindRed.blindAsks === 1 && J(blindRed.threw) === J(['EIO', 'EIO']), `RED (8da4b7671): every tick ends there (${blindRed.threw.join(', ')}) — no account asks anything while it stands (${blindRed.blindAsks} ask before it was opened)`, blindRed);

  // (3) MANY OPENED: the newest opening first, the last twenty alone; then the order, every conversation once — nobody is put off for good
  { const convs = many(23), h = await rig('opened-many', { settings: WIDE, msgs: convs.map(oldOf) }), out = { asks: [], reads: 0 };
    polled(h, 'gmail', convs);
    for (const c of convs.slice(0, 22)) await h.e2.watch('gmail', c, { person: true });
    for (let i = 0; i < 23; i++) await turn(h, out);
    close(h);
    const order = out.asks.map((x) => Number(x.slice(-3))), want = [...Array.from({ length: 20 }, (_, i) => 21 - i), 0, 1, 22];
    ok(J(order) === J(want) && out.reads === 23, `twenty-two opened one after another: the last twenty go first, the newest opening before the others, then the order with the two that fell off — every conversation once (${out.reads} reads)`, { order, want }); }
}
} else leftOut('the waits of the run on the account\'s page, the hub\'s one place, a conversation the person opened');
// THE WAITS AND THE OPENED ONE: ENDS

console.log('㉓ r11839 (smalls): another hub\'s hold — ONE journal line a process, by the account\'s id, the page silent; an asked mail that ENDED still counts what else of its conversation landed');
{
  const rowOf = (h) => (h.e2.digest({ scope: 'accounts' }).adapters || []).find((a) => a.id === 'gmail') || null;
  const JOURNAL = "      if (v.hold === 'another-hub' && !oldMailSaid.has(`another:${rec.id}`)) { oldMailSaid.add(`another:${rec.id}`); log.log(`[channels] ${rec.id}: the older mails' run is held — another hub process owns it (another-hub)`); }   // r11839 (small): another hub's hold — ONE journal line a process, by the account's id (the page stays silent)\n";
  const LANDED = "    return said(mine && (mine.ok === true || mine.end !== undefined) ? { ...mine, landed, landedBytes } : (mine || { end: 'removed', landed, landedBytes }));   // r11839 (small): an asked mail that ENDED still tells what else of its conversation landed\n";
  ok([JOURNAL, LANDED].every((x) => ESRC.split(x).length === 2), 'control setup: the another-hub journal line and the ended ask\'s landed count are present ONCE each in the engine');
  const ENG_noJournal = MK.load('src/server/channels-engine.js', ESRC.replace(JOURNAL, () => ''), 'another-hub-silent');
  const ENG_endDrops = MK.load('src/server/channels-engine.js', ESRC.replace(LANDED, () => "    return said(mine && mine.ok === true ? { ...mine, landed } : (mine || { end: 'removed' }));\n"), 'end-drops-landed');
  const hubLeg = async (eng, tag) => {
    const said = [];
    const h = await rig(tag, { eng, log: { log: (x) => said.push(String(x)), info() {}, warn() {}, error() {} } });
    const t1 = await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3;
    fs.writeFileSync(path.join(h.dir, 'channels', 'gmail', `${OMR.OWNER_PREFIX}99`), '{}');   // another hub process took a later generation of this account's run
    const t = await ticks(h, 4);
    const row = rowOf(h);
    close(h);
    return { t1, holds: t.flatMap((x) => (x.seen || []).filter((y) => y.hold === 'another-hub')).length, lines: said.filter((x) => /another hub process owns it \(another-hub\)/.test(x)), row };
  };
  const hub = await hubLeg(ENG, 'another-hub'), hubRed = await hubLeg(ENG_noJournal, 'another-hub-red');
  ok(hub.t1.seen.some((x) => x.asked !== undefined) && hub.holds >= 2 && hub.lines.length === 1 && /^\[channels\] gmail: /.test(hub.lines[0]) && hub.row && hub.row.oldMail === null,
    `ANOTHER HUB's HOLD: met at ${hub.holds} ticks, ONE journal line a process naming the account by its id («${hub.lines[0]}»), the account's page silent (${J(hub.row && hub.row.oldMail)})`);
  ok(hubRed.holds >= 2 && hubRed.lines.length === 0, `RED (4a286acee — no line): ${hubRed.holds} ticks held by another hub and nothing in the journal says why`);
  const endLeg = async (eng, tag) => {
    const h = await rig(tag, { eng, omit: ['m-old-1'] });   // the asked mail (the conversation's oldest) is no longer in the vendor's read: it ENDS («removed»); its sibling lands in that ask
    await ticks(h, 8);
    const st = stateOf(h.dir), row = rowOf(h), kept2 = await keptOf(h.e2, 'm-old-2');
    close(h);
    return { kept: st && st.kept, end: st && st.rows && st.rows['thr_old_0001\nm-old-1'], line: row && row.oldMail, kept2: !!kept2 };
  };
  const end = await endLeg(ENG, 'end-landed'), endRed = await endLeg(ENG_endDrops, 'end-landed-red');
  ok(end.kept2 && end.kept === 1 && end.line && end.line.line === 'end' && end.line.kept === 1,
    `N COUNTS WHAT LANDED: the asked mail ended, its sibling landed in that same ask — the state counts it (kept ${end.kept}) and the end line says it (${J(end.line)})`, end);
  ok(endRed.kept2 && endRed.kept === 0, `RED (4a286acee — the ended ask's count dropped): the sibling landed on disk yet the run counts ${endRed.kept}`, endRed);

  // 主开发 r15488: WHAT ONE KEPT TEXT TAKES — the ask tells the bytes it landed, the state adds them, the working line says the mean once a
  // hundred are kept; the end line does not. A run that stands at its hundredth mail is handed (100 of 60 KB), its ask lands two more
  const sizeLeg = async (eng, tag) => {
    const h = await rig(tag, { eng, own: { ...OMR.stateNew(), kept: 100, bytes: 100 * 60 * 1024 } });
    await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3;
    for (let i = 0; i < 400 && !(rowOf(h) || {}).oldMail; i++) await new Promise((z) => setTimeout(z, 5));   // the count off the loop lands and draws the line
    const working = (rowOf(h) || {}).oldMail;
    await ticks(h, 8);
    const st = stateOf(h.dir), after = (rowOf(h) || {}).oldMail;
    close(h);
    return { working, after, kept: st && st.kept, bytes: st && st.bytes };
  };
  const each = Buffer.byteLength(HTML, 'utf8'), size = await sizeLeg(ENG, 'kept-size');
  const sizeRed = await sizeLeg(MK.load('src/server/channels-engine.js', ESRC.replace(LANDED, () => "    return said(mine && (mine.ok === true || mine.end !== undefined) ? { ...mine, landed } : (mine || { end: 'removed', landed }));\n"), 'kept-size-untold'), 'kept-size-red');
  ok(size.working && size.working.line === 'working' && size.working.meanKb >= 58 && size.working.meanKb <= 60 && size.kept === 102 && size.bytes === 100 * 60 * 1024 + 2 * each && size.after && size.after.line === 'end' && size.after.meanKb === undefined,
    `WHAT ONE KEPT TEXT TAKES: past a hundred kept the working line carries the mean (${J(size.working)}); the state added the bytes that landed, exactly (${size.bytes}: two of ${each}); the end line says none`, size);
  ok(sizeRed.kept === 102 && sizeRed.bytes === undefined, `RED (the ask tells its mails and not their size): the size is not known from there on (${J(sizeRed.bytes)}) and no mean is made of a part`, sizeRed);
}

// ═══ ㉔ THE WIRING PASSES THE SWITCH (主开发 r14829) ═══
console.log('㉔ the hub\'s wiring passes the switch: the engine it makes reads oldMailOn true, and the run on that switch asks — RED: the wiring without the line, the run dark');
{
  const WSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-wiring.js'), 'utf8');
  const W_OFF = anchored(WSRC, ', oldMailOn: true });', ' });', 'the wiring without the switch (the release before r14829)');
  /** the options the wiring hands the engine's create: a copy of the wiring loaded while that create is held for ONE call (it reads the
   *  options and stops the wiring there — no router, no groups, no timer made), then the real create put back */
  const optsOf = (src, tag, opts = {}) => {
    const real = ENG.create;
    let seen = null, stop = null;
    ENG.create = (o) => { seen = o; throw Object.assign(new Error('the options read'), { code: 'OPTS_READ' }); };
    try { MK.load('src/server/channels-wiring.js', src, tag, opts).create({ app: {}, dataDir: path.join(ROOT, `wiring-${tag}`) }); } catch (e) { stop = e; } finally { ENG.create = real; }
    return { opts: seen, stopped: !!stop && stop.code === 'OPTS_READ', why: stop && stop.code !== 'OPTS_READ' ? String(stop.message || stop) : null };
  };
  const wired = optsOf(WSRC, 'wiring-as-is', { same: true }), wiredRed = optsOf(W_OFF, 'wiring-no-switch');   // the wiring AS IT IS: a deliberate unpatched copy (its own loading, inside the held create)
  ok(wired.stopped && !!wired.opts && wired.opts.autoReal === true && wired.opts.oldMailOn === true,
    `THE WIRING PASSES THE SWITCH: the engine the hub makes is handed oldMailOn ${J(wired.opts && wired.opts.oldMailOn)} with its real roads (autoReal ${J(wired.opts && wired.opts.autoReal)})`, wired.why);
  ok(wiredRed.stopped && !!wiredRed.opts && wiredRed.opts.oldMailOn !== true, `RED (the wiring without the line): the engine is handed oldMailOn ${J(wiredRed.opts && wiredRed.opts.oldMailOn)}`, wiredRed.why);
  // the run on the switch the wiring handed: it asks; on the red's, it is dark. A switch NOT handed goes to the engine as null (the rig's
  // own default would read a missing one as on; the engine reads only `oldMailOn === true` as on)
  const runLeg = async (opts, tag) => {
    const on = opts && opts.oldMailOn !== undefined ? opts.oldMailOn : null;
    const h = await rig(tag, { on });
    const c0 = h.calls.length;
    const t = await ticks(h, 4);
    const out = { t: t[0], reads: threadReads(h.calls, c0).length, calls: vendorCalls(h.calls, c0).length, kept: await keptOf(h.e2, 'm-old-1') };
    close(h);
    return out;
  };
  const run = await runLeg(wired.opts, 'wired-on'), runRed = await runLeg(wiredRed.opts, 'wired-off');
  ok(run.reads >= 1 && run.kept !== null && (run.kept.fact === 'plain' || run.kept.fact === 'html'), `ON THE WIRING's SWITCH THE RUN ASKS: ${run.reads} thread read(s), the old mail's formatted part kept with its fact (${J(run.kept && run.kept.fact)})`, run);
  ok(runRed.t.off === true && runRed.calls === 0 && runRed.kept === null, `RED (the wiring without the line): the run is DARK (${J(runRed.t)}) — ${runRed.calls} calls of any kind to Gmail's host, nothing kept`, runRed);
}

// ═══ ㉕ THE START ONCE A PROCESS (主开发 r14858, round 385's must, shape (a)) ═══
console.log('㉕ r14858 (round 385\'s must): the run\'s start once a process, from the engine\'s own start — a state write that does not land is said ONCE and no tick starts the run again; RED (the release: the tick starts it): the runner entered at every tick');
{
  const MR = require(path.join(REPO, 'src/migration-runner.js'));
  const SAY_ONCE = "      if (v.notStarted === true && !oldMailStarting && !oldMailSaid.has(`nostate:${rec.id}`)) {";
  const ENG_tickStarts = MK.load('src/server/channels-engine.js', anchored(ESRC, SAY_ONCE, "      if (v.notStarted === true) oldMailStart().catch(() => { });\n" + SAY_ONCE, 'the release: the tick starts the run at every «not started»'), 'tick-starts-the-run');
  const failLeg = async (eng, tag) => {
    const mk0 = OMF.createOldMailFiles, run0 = MR.runMigrations, lines = [];
    let entered = 0, asked = 0, last = Promise.resolve(), h = null;
    // every state write REFUSED (as a stalled data mount answers): the files the engine makes, held for this rig's create only
    OMF.createOldMailFiles = (o) => { const f = mk0(o); return { ...f, oldMailWrite: async () => false }; };
    // the runner entered for the start's entry, counted; its run's end kept, so the leg waits for a start a tick began (a fact, never a clock)
    MR.runMigrations = (opts) => {
      if (!(opts && Array.isArray(opts.migrations) && opts.migrations.some((m) => m && m.id === '2026-12-old-mail-start'))) return run0(opts);
      entered++;
      return run0({ ...opts, migrations: opts.migrations.map((m) => ({ ...m, run: (...a) => { const p = m.run(...a); last = Promise.resolve(p).then(() => { }, () => { }); return p; } })) });
    };
    // a start that settles: every start the engine began (its ledger asked for the start's entry) has entered the runner and its run ended
    const settled = async () => { for (let i = 0; i < 2000 && entered < asked; i++) await new Promise((z) => setImmediate(z)); await last; for (let i = 0; i < 4; i++) await new Promise((z) => setImmediate(z)); };
    try {
      try { h = await rig(tag, { on: true, eng, own: false, log: { log: (l) => lines.push(String(l)), warn: (l) => lines.push(String(l)), error() {} } }); } finally { OMF.createOldMailFiles = mk0; }
      const om0 = h.e2.store.oldAttachmentsMoved;
      h.e2.store.oldAttachmentsMoved = (id, ...rest) => { if (id === '2026-12-old-mail-start') asked++; return om0(id, ...rest); };
      h.e2.start(); await h.e2.settleWakes(); await settled();
      for (let i = 0; i < 5; i++) { await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3; await settled(); }
      await h.e2.settleWakes();
    } finally { MR.runMigrations = run0; if (h) close(h); }
    return { entered, failed: lines.filter((l) => /2026-12-old-mail-start FAILED/.test(l)).length, nostate: lines.filter((l) => /: the older mails' run has no state for this account/.test(l)), state: h ? stateOf(h.dir) : null };
  };
  const once = await failLeg(ENG, 'start-once'), every = await failLeg(ENG_tickStarts, 'start-every-tick');
  ok(once.entered === 1 && once.failed === 1 && once.nostate.length === 1 && /^\[channels\] gmail: /.test(once.nostate[0]) && once.state === null,
    `A STATE WRITE THAT DOES NOT LAND: the runner entered ONCE (${once.entered}) by the engine's start, its failure said ONCE (${once.failed}); five ticks after it start nothing — the account said ONCE by its id («${once.nostate[0]}»)`, once);
  ok(every.entered >= 5 && every.failed >= 5, `RED (the release: the tick starts the run): the runner entered ${every.entered} times and said ${every.failed} failures in five ticks`, every);
}

// ═══ ㉕b THE «NO STATE» LINE NEVER SAID WHILE THE START IS IN FLIGHT (主开发 r14893 (1)) ═══
console.log('㉕b r14893 (1): the «no state» line is never said while the start is in flight — ticks before the states land say nothing, and the account runs once they land; RED (the line said in flight): a line false when written');
{
  const IN_FLIGHT = "      if (v.notStarted === true && !oldMailStarting && !oldMailSaid.has(`nostate:${rec.id}`)) {";
  const ENG_saysInFlight = MK.load('src/server/channels-engine.js', anchored(ESRC, IN_FLIGHT, "      if (v.notStarted === true && !oldMailSaid.has(`nostate:${rec.id}`)) {", 'the line said while the start is in flight'), 'nostate-in-flight');
  const said = (lines) => lines.filter((l) => /: the older mails' run has no state for this account/.test(l)).length;
  const flightLeg = async (eng, tag) => {
    const lines = [], mk0 = OMF.createOldMailFiles;
    let held = false, letGo = null; const gate = new Promise((z) => { letGo = z; });
    // ONE seam, A SLOW DATA MOUNT by construction: the start's state write waits inside the start's own run (the runner has called it, the
    // engine's start awaits it) until the leg lets it go — the files the engine makes, held for this rig's create only. (A seam around the
    // runner's call instead would hold the run BEFORE the engine holds its promise: the start would read as ended while still out.)
    OMF.createOldMailFiles = (o) => { const f = mk0(o); return { ...f, oldMailWrite: async (...a) => { held = true; await gate; return f.oldMailWrite(...a); } }; };
    let h = null, out = null;
    try {
      try { h = await rig(tag, { on: true, eng, own: false, log: { log: (l) => lines.push(String(l)), warn: (l) => lines.push(String(l)), error() {} } }); } finally { OMF.createOldMailFiles = mk0; }
      h.e2.start();
      for (let i = 0; i < 2000 && !held; i++) await new Promise((z) => setImmediate(z));
      // two ticks WHILE the start is out (no settle of the engine's tracked work: the start is part of it and is held)
      const flight = [];
      for (let i = 0; i < 2; i++) { await h.e2.idle('gmail'); flight.push(await h.e2.oldMailTick()); h.mono.t += 10e3; h.pace.t += 600e3; }
      const inFlight = said(lines), notStarted = flight.some((t) => (t.seen || []).some((y) => y.notStarted === true));
      letGo(); await h.e2.settleWakes();
      const t = await ticks(h, 3);
      out = { held, notStarted, inFlight, after: said(lines), state: !!stateOf(h.dir), asked: t.some((x) => (x.seen || []).some((y) => y.asked !== undefined)) };
    } finally { letGo(); if (h) close(h); }
    return out;
  };
  const real = await flightLeg(ENG, 'start-in-flight'), red = await flightLeg(ENG_saysInFlight, 'start-in-flight-red');
  ok(real.held && real.notStarted && real.inFlight === 0 && real.after === 0 && real.state && real.asked,
    `THE START IN FLIGHT: two ticks met the account not started and said NOTHING (${real.inFlight} line); once the states landed the run asked (${J(real)})`, real);
  ok(red.held && red.notStarted && red.inFlight >= 1, `RED (the line said in flight): ${red.inFlight} «no state» line(s) written while the start was still giving the state — false when written`, red);
}

// ═══ ㉖ A DONE ACCOUNT COSTS NOTHING A TICK (主开发 r14858 (1)) ═══
console.log('㉖ r14858 (1): a done account costs nothing a tick — once its end line is drawn, no tick reads its state; RED (a copy without the skip): its state read at every tick');
{
  const SKIP = "      if (oldMail.doneOf(rec.id) && oldMailEndDrawn.has(rec.id)) { seen.push({ account: rec.id, done: true, still: true }); continue; }\n";
  const ENG_noSkip = MK.load('src/server/channels-engine.js', anchored(ESRC, SKIP, '', 'the tick without the done skip'), 'done-not-skipped');
  const lineOf = (h) => { const a = (h.e2.digest({ scope: 'accounts' }).adapters || []).find((x) => x.id === 'gmail'); return a ? a.oldMail : null; };
  const doneLeg = async (eng, tag) => {
    const mk0 = OMF.createOldMailFiles;
    let reads = 0, h = null;
    OMF.createOldMailFiles = (o) => { const f = mk0(o); return { ...f, oldMailRead: async (...a) => { reads++; return f.oldMailRead(...a); } }; };
    try { h = await rig(tag, { eng }); } finally { OMF.createOldMailFiles = mk0; }
    try {
      let end = null;
      for (let i = 0; i < 16 && !(end && end.line === 'end'); i++) { await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3; end = lineOf(h); }
      await tick1(h); h.mono.t += 10e3; h.pace.t += 600e3;   // the tick after the end: its line drawn, the account marked
      const r0 = reads;
      await ticks(h, 5);
      return { end, reads: reads - r0, after: lineOf(h) };
    } finally { close(h); }
  };
  const done = await doneLeg(ENG, 'done-quiet'), doneRed = await doneLeg(ENG_noSkip, 'done-read');
  ok(!!done.end && done.end.line === 'end' && done.reads === 0 && !!done.after && done.after.line === 'end',
    `A DONE ACCOUNT COSTS NOTHING: its end line drawn (${J(done.end)}), then five ticks read its state ${done.reads} times — the end line kept (${J(done.after)})`, done);
  ok(!!doneRed.end && doneRed.end.line === 'end' && doneRed.reads >= 5, `RED (no skip): the done account's state read ${doneRed.reads} times in five ticks`, doneRed);
}

// ═══ ㉗ THE RUN's READ IS NOT A USE (主开发 r14858 (2)) ═══
console.log('㉗ r14858 (2): the run\'s own read of a kept part is not a use — it never moves the part\'s used time; RED (the touching read): the part read outlives a newer one at the eviction');
{
  const KEPT_READ = '    const hit = await store.attachmentMetaAsync(adapterId, convId, name, vid);';
  ok(ESRC.split(KEPT_READ).length === 2, 'control setup: the run\'s kept-part check (its page, its ask, its count) reads through the store\'s no-touch door, ONCE');
  const CSM = require(path.join(REPO, 'src/channel-store.js')), SW = require(path.join(REPO, 'src/store-writer.js'));
  const still = { log() {}, info() {}, warn() {}, error() {} };
  const useLeg = async (read, tag) => {
    const dir = path.join(ROOT, `use-${tag}`); fs.mkdirSync(dir, { recursive: true });
    let t = 2e12; const w = SW.create({ log: still });
    const st = CSM.createChannelStore({ dir, now: () => (t += 1000), log: still, writer: w });
    const name = (vid) => OMR.keptBodyName(vid);
    const put = (vid, budget = Infinity) => st.attachmentPut('gmail', 'thr_use', name(vid), { msg: vid, data: Buffer.from('<p>x</p>'), mime: 'text/html', textFrom: 'html' }, { budgetBytes: budget });
    try {
      await put('a'); await put('b');   // A older than B
      await st.attachmentLedgerSettled('gmail');
      const r0 = await read(st, 'a');   // the run's read of A
      const r = await put('c', 16);   // room for two parts of eight bytes: one goes, the least recently USED
      const left = { a: !!(await st.attachmentMetaAsync('gmail', 'thr_use', name('a'), 'a')), b: !!(await st.attachmentMetaAsync('gmail', 'thr_use', name('b'), 'b')) };
      return { read: !!r0, evicted: r && Array.isArray(r.evicted) ? r.evicted.length : null, left };
    } finally { try { st.close(); } catch { } try { w.stop(); } catch { } }
  };
  const real = await useLeg((st, v) => st.attachmentMetaAsync('gmail', 'thr_use', OMR.keptBodyName(v), v), 'meta');
  const red = await useLeg((st, v) => st.attachmentGetAsync('gmail', 'thr_use', OMR.keptBodyName(v), v), 'get');
  ok(real.read && real.evicted === 1 && real.left.a === false && real.left.b === true, `THE RUN's READ IS NOT A USE: the part it read (the older) is the one the eviction takes (${J(real)})`, real);
  ok(red.read && red.evicted === 1 && red.left.a === true && red.left.b === false, `RED (the touching read): the part read outlives the newer one (${J(red)})`, red);
}

// ═══ ㉘ A MEASURE, THEN THE COORDINATOR's BOUND (主开发 r14858 (3)) ═══
console.log('㉘ r14858 (3): A MEASURE — the main thread\'s time for the walk of every ledger entry (a read\'s, a landing\'s and an eviction\'s — since r15020 no longer a put\'s own turn below the budget) and for the ledger\'s bytes (its stringify), over made-up ledgers of 10 000, 50 000 and 100 000 entries; the run\'s order (one sort of the conversation ids) beside');
{
  const CS_SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
  // r15020: the walk of every entry was a put's own turn; since the running total it is a read's, a landing's and an eviction's only
  const REDUCE = '  function lruWalked(l) { const items = Object.values(l.items); return { bytes: items.reduce((n, x) => n + lruBytesOf(x), 0), files: items.length }; }';
  const BYTES = "    return JSON.stringify(l, RUNTIME_KEYS, 1);   // writeJsonAtomic's own bytes";
  const RK = "const RUNTIME_KEYS = (k, v) => (k.startsWith('_') ? undefined : v);";
  ok([REDUCE, BYTES, RK].every((x) => CS_SRC.split(x).length === 2), 'control setup: the walk of every entry (a put\'s turn before r15020), the ledger\'s stringify and its replacer are each ONE line of the store — the measure times those very expressions');
  const RUNTIME_KEYS = (k, v) => (k.startsWith('_') ? undefined : v);
  const ledgerOf = (n) => { const items = {}; for (let i = 0; i < n; i++) items[`thr_${String(i % 4000).padStart(6, '0')}/${i.toString(16).padStart(8, '0').repeat(5)}`] = { bytes: 20000 + (i % 7000), usedAt: T0 + i }; return { v: 2, items }; };
  const best = (fn, k = 3) => { let m = Infinity, out; for (let i = 0; i < k; i++) { const t0 = performance.now(); out = fn(); m = Math.min(m, performance.now() - t0); } return { ms: m, out }; };
  const rows = [];
  for (const n of [10000, 50000, 100000]) {
    const l = ledgerOf(n);
    const r = best(() => Object.values(l.items).reduce((s, x) => s + (Number(x && x.bytes) || 0), 0));
    const b = best(() => JSON.stringify(l, RUNTIME_KEYS, 1));
    const ids = Array.from({ length: n }, (_, i) => `thr_${(n * 7 - i * 3).toString(36)}`);
    const s = best(() => [...new Set(ids)].sort(), 1);
    rows.push({ n, reduceMs: Number(r.ms.toFixed(2)), stringifyMs: Number(b.ms.toFixed(2)), bytes: b.out.length, orderSortMs: Number(s.ms.toFixed(2)) });
  }
  console.log(`  MEASURE (r14858 (3), the best of three, in process): ${rows.map((x) => `${x.n} entries — the walk of every entry (a put's turn before r15020) ${x.reduceMs} ms, the ledger's stringify ${x.stringifyMs} ms (${x.bytes} bytes); the run's order sort ${x.orderSortMs} ms`).join(' · ')}`);
  ok(rows.length === 3 && rows.every((x) => Number.isFinite(x.reduceMs) && Number.isFinite(x.stringifyMs) && x.bytes > 0), `the measure ran at the three sizes: ${J(rows)}`);
}

for (const x of copiesCensus(MK.files, MK.dir, REPO, { minCopies: WAITS ? 34 : 16, label: '' })) ok(x.pass, x.name, x.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
