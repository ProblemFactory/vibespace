#!/usr/bin/env node
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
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
// Run: node scripts/test-old-mail-wiring.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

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
async function rig(tag, { on = true, eng = ENG, msgs = null, labels = ['INBOX'], threadStatus = 200, log = quiet, own = true, omit = [], settings = {}, options = null, labelList = [], emptyConvs = 0 } = {}) {
  const calls = [], pace = { t: 0 }, mono = { t: 0 };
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
    if (p0 === '/labels') return jsonRes({ labels: labelList });
    { const cid = convs.find((c) => p0 === `/threads/${c}`); if (cid) return threadStatus === 200 ? jsonRes({ id: cid, historyId: '900', messages: thread.filter((m) => m.threadId === cid && !omit.includes(m.id)).map((m) => ({ ...m, labelIds: labels })) }) : jsonRes({ error: { code: threadStatus, message: 'Requested entity was not found.', errors: [{ reason: 'notFound' }] } }, threadStatus); }
    { const one = thread.find((m) => p0 === `/messages/${m.id}`); if (one) return jsonRes({ ...one, labelIds: labels }); }
    if (/^\/messages\/[^/]+\/attachments\//.test(p0)) return jsonRes({ data: b64u('a picture'), size: 9 });
    return jsonRes({ error: { code: 404, message: `unrouted ${p0}` } }, 404);
  };
  const dir = path.join(ROOT, `hub-${tag}`); fs.mkdirSync(dir, { recursive: true });
  const reg = CH.createChannelRegistry(); reg.register(gmail.adapter);
  const e2 = eng.create({ dataDir: dir, env: {}, now: () => T0, broadcast: () => {}, integrations, fetch: fetchFn, log, registry: reg,
    paceClock: () => pace.t, sleep: (ms) => new Promise((z) => { pace.t += ms; setImmediate(z); }), serverSetting: (k) => settings[k],
    diskRead: () => ({ free: 1e12, total: 2e12 }),   // the disk's floor read as roomy: a test machine's own disk never holds a leg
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
  for (const c of convs) e2.store.appendRecords('gmail', c, thread.filter((m) => m.threadId === c).map(oldRecordOf));
  if (options) await e2.store.adapters.update((ad) => { const r0 = ad.adapters.find((x) => x.id === 'gmail'); r0.options = { ...(r0.options || {}), ...options }; });
  if (own) await OMF.createOldMailFiles({ dir: path.join(dir, 'channels') }).oldMailWrite('gmail', OMR.stateNew(), { land: true });   // THE START stands in: one state
  await e2.idle('gmail'); await e2.settleWakes();   // the passes the setup made due (the conversations named in the index) are over: the account's live work idle
  pace.t += 600e3;   // the pace's bucket stands full again before the run's turn (it goes LAST among the background roads)
  return { e2, calls, dir, pace, mono };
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
const NOTE = "      if (by === 'owner' && oldMail && oldMailAdapter(rec)) oldMail.noteCall(adapterId, OLD_MAIL_OPEN_WORST);   // U3c unit B (B6; r11290 M1): a PERSON's own read goes at once and is counted in the run's minute AT ITS WORST, before it goes\n";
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
  const scopeLeg = async (tag, options, labelList, labels) => {
    const h = await rig(tag, { options, labels, labelList });
    const c0 = h.calls.length;
    const t = await ticks(h, 8);
    const calls = vendorCalls(h.calls, c0), st = stateOf(h.dir), kept = await keptOf(h.e2, 'm-old-1');
    close(h);
    return { lists: calls.filter((c) => c.path === '/labels').length, reads: calls.filter((c) => c.path.startsWith('/threads/')).length, kept: !!kept,
      prepared: t.some((x) => (x.seen || []).some((y) => y.prepared === true)), waits: [...new Set(t.flatMap((x) => (x.seen || []).map((y) => y.wait).filter(Boolean)))], ends: st && st.rows ? Object.values(st.rows).map((r) => r.end) : [] };
  };
  const listed = await scopeLeg('labels', { scope: 'labels', labels: 'Receipts' }, [{ id: 'Label_7', name: 'Receipts' }, { id: 'Label_9', name: 'Work' }], ['Label_7']);
  const blank = await scopeLeg('labels-blank', { scope: 'labels', labels: '' }, [{ id: 'Label_7', name: 'Receipts' }], ['INBOX']);
  const spelled = await scopeLeg('labels-spelled', { scope: 'labels', labels: 'work stuff' }, [{ id: 'Label_5', name: 'Work Stuff' }], ['Label_5']);
  const missing = await scopeLeg('labels-missing', { scope: 'labels', labels: 'Nowhere' }, [{ id: 'Label_7', name: 'Receipts' }], ['Label_7']);
  const query = await scopeLeg('scope-query', { scope: 'query', query: 'from:parking.example' }, [], ['INBOX']);
  ok(listed.lists === 1 && listed.prepared && listed.kept, `THE LABELS SCOPE: ONE listing in eight ticks, asked at the step's own door (prepared), the thread judged by the listed ids — kept`, listed);
  ok(blank.lists === 0 && blank.kept && !blank.ends.includes('outside'), `M3 a BLANK labels field is the inbox, as the sync reads it — no listing, the inbox thread kept (never «outside»)`, blank);
  ok(spelled.lists === 1 && spelled.kept, `M3 a name written the way the sync accepts it («work stuff» for the label «Work Stuff») is found — kept`, spelled);
  ok(missing.lists === 1 && missing.reads === 0 && !missing.kept && missing.ends.length === 0 && missing.waits.includes('labels-not-found'), `M3 a name the listing does not find HOLDS by name («labels-not-found») before any read — never «outside», no end written`, missing);
  ok(query.lists === 0 && query.reads === 0 && query.waits.includes('scope-query'), `Q4 a query scope (the run can only hold it) is held BEFORE a vendor read is spent («scope-query»)`, query);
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

for (const x of copiesCensus(MK.files, MK.dir, REPO, { minCopies: 4, label: '' })) ok(x.pass, x.name, x.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
