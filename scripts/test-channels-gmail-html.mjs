#!/usr/bin/env node
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
// B-dbe2 (主开发 r8797 / r8909 — the owner's QR code of 2026-12-03: an agent read a parking confirmation mail through the channels
// read and got a blank where it says «Scan the QR code below», the buttons' words without their addresses): WHAT AN HTML MAIL's TEXT
// FORM KEEPS FOR AN AGENT (src/channels/gmail.js readHtml / toRecord / fetchAttachment inline:K). Each law with its RED (copies of
// gmail.js without the link rule, without the picture rule — both: the release's stripper — without the plain part's picture block,
// and a copy of the engine whose fetch-by-itself door takes a derived picture):
//   ① a link keeps its address after its words (http, https, mailto, tel; words that ARE the address printed once; a javascript link
//      its words only) — RED: words bare
//   ② a mark where each picture stood: a part of the mail by its attachment id, a remote picture by its address, one carried inside
//      the HTML as a derived row inline:K (role inline), one of another type said «not offered» with NO row, a pixel no mark — RED:
//      nothing where they stood
//   ③ the owner's shape through the REAL engine, read by an AGENT (readForAsync → agentCopy): the QR's mark after «Scan the QR code
//      below», the addresses, no tag or href anywhere, ZERO calls to any host but the vendor's — RED: the release's stripper
//   (c) an address is another party's text: it rides the record's text through the one belt (the census row agentCopy); a line that
//      is only an address, or one spelled to close a frame, stays text
//   ⑥ the derived picture fetched on the agent's ask: decoded from that message's formatted part, equal to its data address's bytes;
//      cached; another agent: the uniform not-found; a «not offered» picture has no row to ask
//   ⑦ a record's text is written once: the read hands it back with no vendor call (a mail stored before keeps its old text)
//   the fetch by itself never queues a derived picture — RED: a door without the skip
//   ④ the bounds (200 addresses, 50 marks, a long address, a long alt, a part past 512 KB cut and said)
//   ⑤ a mail with both parts: the plain part as written, then its pictures' block — RED: plain only
// 主开发 r8926's REQUIRED FOLLOW (the FULL round wf_ed59634f-f15), each with its RED where it can have one:
//   ⑧ (1)(2) a derived picture is not a FILE the mail carries: the window's file list, the «has an attachment» rule and the
//      search's names ask ONE predicate (channel-record isFileRow) — RED: the rule as it stood (a mail of inline pictures only
//      «has an attachment»)
//   ⑨ (3) a derived row only where the record's bound keeps it: every id a mark names is a row — RED: the rows past the bound
//   ⑩ (4) a tag ends at the first «>» outside a quoted value: a picture whose alt holds «>» keeps its mark and spills nothing — RED:
//      the first «>» anywhere
//   ⑪ (5) a wide space in an address is a UTF-8 escape; a long plain part is cut before the pictures' block, never the block
// 主开发 r9001 / r9003, THE KEPT BODY — an OLD record (stored by the release's ingest: a copy of gmail.js whose toRecord walks bare and
// marks nothing) read by an agent, through the real engine over the fake vendor, each with its RED:
//   ⑫ its body kept: the agent's read gives its addresses and marks and its derived picture row, the stored record untouched, ZERO
//      vendor calls; the memo holds it; a new-kind record is never derived — RED (no derive at the read): the old text
//   ⑬ its body gone (r9003 (2)): the read says «not kept», the old record's picture is not found, ZERO calls — RED (the kept body asked
//      through the attachment road, its fetch, not the local road): the read fetches
//   ⑭ a derived picture from the kept body first: an OLD record's derived row and a NEW record's row, zero calls; a new record's
//      body gone: exactly one message read — RED (no kept-body decode): one read with the body kept
//   ⑮ the person's open of the formatted view keeps a missing body, then the agent's read derives it; the synchronous read says
//      where they are given (never «not kept»); 50 a read, then the line; a kept file's head read is bounded
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// a red control's product edit, its anchor judged BY NAME (the shape suite's B-0d3e form): any count but one is a red row naming it
function editAnchor(text, from, to, file) {
  const t = String(text), n = t.split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, exactly one expected`);
  return t.replace(from, () => to);
}
const gmail = require(path.join(REPO, 'src/channels/gmail.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const STORE = require(path.join(REPO, 'src/server/integration-store.js'));
const FX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/gmail/recorded.json'), 'utf-8'));
const ROOT = scratch('chan-gmail-html');
const FAST_PACE = (() => { let t = 0; return { paceClock: () => t, sleep: (ms) => new Promise((r) => { t += ms; setImmediate(r); }) }; })();
const T0 = 1_700_000_000_000;
let clock = T0;
const now = () => clock;
const jsonRes = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
const get = (url) => new Promise((resolve) => { http.get(url, (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => resolve({ status: res.statusCode, body: b })); }).on('error', (e) => resolve({ status: 0, body: String(e.message) })); });
const quiet = { log() {}, warn() {}, error() {} };
const within = (p, what, ms = 20000) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`«${what}» did not end within ${ms / 1000} s`)), ms); })]).finally(() => clearTimeout(t)); };
// the cluster's Gmail client (a stand-in, its secret joined at run time)
const PRESETS = [{ key: 'channels', label: 'Channels', clientId: 'ch.apps.googleusercontent.com', clientSecret: ['channels', 'secret', '0000'].join('-') }];
const storeDir = path.join(ROOT, 'store'); fs.mkdirSync(storeDir, { recursive: true });
const integrations = STORE.create({ dataDir: storeDir, env: {}, now, broadcast: () => {}, drivePresets: () => PRESETS, log: quiet });
const ENGINES = [];
process.on('exit', () => { for (const e of ENGINES) { try { e.stop(); } catch {} } try { fs.rmSync(ROOT, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {} });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => process.exit(143));

console.log('B-dbe2: an HTML mail read by an agent keeps each link\'s address and a mark where each picture stood');
try {
  const PT = require(path.join(REPO, 'src/peer-text.js'));
  const J = JSON.stringify;
  const SRC28 = fs.readFileSync(path.join(REPO, 'src/channels/gmail.js'), 'utf-8');
  const LINK_RULE = "    if (name === 'a' && !bare) { closeLink(); out += ' '; if (!closing) link = { href: attrsOf(inner, ['href']).href, at: out.length }; i = gt + 1; continue; }\n";
  const PICTURE_RULE = "    if (name === 'img' && !closing && !bare) {\n      const at = attrsOf(inner, ['src', 'alt', 'width', 'height']);\n";
  const PLAIN_BLOCK = "  if (plain && read && (read.pictures.length || read.picturesOver)) {\n";
  ok(verdictOf([LINK_RULE, PICTURE_RULE, PLAIN_BLOCK].every((x) => SRC28.split(x).length === 2)), 'the link rule, the picture rule and the plain part\'s picture block are present ONCE each (the REDs cut exactly them)');
  const M28 = mutantCopies('chan-gmail-dbe2', REPO);
  const noLinks = (t) => editAnchor(t, LINK_RULE, '', 'src/channels/gmail.js');
  const noPictures = (t) => editAnchor(t, PICTURE_RULE, "    if (false) {\n      const at = attrsOf(inner, ['src', 'alt', 'width', 'height']);\n", 'src/channels/gmail.js');
  const gNoLinks = M28.load('src/channels/gmail.js', noLinks(SRC28), 'no-link-rule');
  const gNoPictures = M28.load('src/channels/gmail.js', noPictures(SRC28), 'no-picture-rule');
  const gRelease = M28.load('src/channels/gmail.js', noPictures(noLinks(SRC28)), 'the-release-stripper');
  const gNoBlock = M28.load('src/channels/gmail.js', editAnchor(SRC28, PLAIN_BLOCK, '  if (false) {\n', 'src/channels/gmail.js'), 'no-plain-block');

  // THE OWNER's SHAPE (made-up sender and hosts): an HTML-only confirmation mail — a code picture carried INSIDE the HTML, a second
  // one of a type not offered, a remote one, a part of the mail by its Content-ID, three links (http, mailto, javascript), a pixel
  const CQ = 'thr_qr_0001', MQ = 'm-qr';
  const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');   // a made-up picture: a PNG's head
  const QHTML = '<html><body><p>Your parking is confirmed.</p><p>Scan the QR code below at the gate:</p>'
    + `<p><img alt="QR code" src="data:image/png;base64,${PNG.toString('base64')}"></p>`
    + '<p><img alt="Seal" src="data:image/svg+xml;base64,PHN2Zy8+"></p>'
    + '<p><img src="https://pictures.example/qr/123.png" alt="QR code, if the one above does not show"></p>'
    + '<p><img src="cid:logo@example" alt="Logo"></p>'
    + '<p><a href="https://parking.example/b/123?x=1&amp;y=2">Manage booking</a> · <a href="mailto:help@parking.example">help@parking.example</a> · <a href="javascript:alert(1)">Unsubscribe</a></p>'
    + '<img src="https://track.example/o.gif" width="1" height="1"></body></html>';
  const QMSG = { id: MQ, threadId: CQ, labelIds: ['INBOX'], internalDate: String(T0 - 3600e3), snippet: 'Your parking is confirmed.', payload: { mimeType: 'multipart/related', partId: '',
    headers: [{ name: 'Subject', value: 'Your parking is confirmed' }, { name: 'From', value: 'Parking desk <no-reply@parking.example>' }, { name: 'To', value: 'member.a@example.com' }, { name: 'Message-ID', value: '<qr1@parking.example>' }],
    parts: [{ partId: '0', mimeType: 'text/html', headers: [], body: { data: Buffer.from(QHTML).toString('base64url'), size: QHTML.length } },
      { partId: '1', mimeType: 'image/png', filename: '', headers: [{ name: 'Content-ID', value: '<logo@example>' }], body: { attachmentId: 'att-logo', size: 812 } }] } };
  const MARK_QR = '[image: QR code — attachment image-1.png, id inline:1]';
  const MARK_SEAL = '[image: Seal — carried inside the mail (image/svg+xml), not offered]';
  const MARK_REMOTE = '[image: QR code, if the one above does not show — https://pictures.example/qr/123.png]';
  const MARK_CID = '[image: Logo — attachment image, id part:1]';

  // ① LINKS, and ② PICTURES — the record as ingest writes it (toRecord: pure, it calls nothing)
  const rec1 = gmail.toRecord('gmail', CQ, QMSG, {}), relRec = gRelease.toRecord('gmail', CQ, QMSG, {});
  const t1 = rec1.text, tRel = relRec.text;
  const tNoL = gNoLinks.toRecord('gmail', CQ, QMSG, {}).text, tNoP = gNoPictures.toRecord('gmail', CQ, QMSG, {}).text;
  ok(t1.includes('Manage booking (https://parking.example/b/123?x=1&y=2)') && t1.split('help@parking.example').length === 2 && !t1.includes('mailto:') && t1.includes('Unsubscribe') && !t1.includes('javascript')
    && !tNoL.includes('https://parking.example') && tNoL.includes('Manage booking'),
    `① a link keeps its address after its words («Manage booking (https://parking.example/b/123?x=1&y=2)», &amp; decoded once); a link whose words ARE its address prints it once; a javascript link keeps its words only — RED (no link rule): «${(tNoL.match(/Manage booking[^\n·]*/) || [''])[0].trim()}», no address`, J({ t1 }));
  const inl = rec1.attachments.filter((a) => a.role === 'inline');
  ok([MARK_QR, MARK_SEAL, MARK_REMOTE, MARK_CID].every((m) => t1.includes(m)) && !t1.includes('track.example') && !t1.includes('data:')
    && J(inl) === J([{ id: 'inline:1', name: 'image-1.png', bytes: PNG.length, mime: 'image/png', role: 'inline' }]) && rec1.attachments.some((a) => a.id === 'part:1' && a.cid === 'logo@example') && !rec1.attachments.some((a) => a.id === 'inline:2')
    && !tNoP.includes('[image'),
    `② a mark where each picture stood: the one carried inside as a derived row (inline:1, ${PNG.length} bytes, role inline), the svg one said as not offered and given NO row, the remote one by its address, the mail's own part by its id, the pixel no mark — RED (no picture rule): ${tNoP.includes('[image') ? 'marks' : 'nothing where they stood'}`, J({ t1, inl }));

  // ③④⑥⑦ through the REAL engine over a fake vendor, read by an AGENT (the read route's engine call, readForAsync → agentCopy)
  const RIGS28 = [];
  async function qrRig(mod, tag, engMod = ENG, { msgs = null } = {}) {
    const calls = [], wake = [];
    const fetchFn = async (url, init = {}) => {
      const u = new URL(String(url));
      const form = init.body ? Object.fromEntries(new URLSearchParams(String(init.body))) : null;
      calls.push({ host: u.hostname, method: init.method || 'GET', path: u.pathname, q: Object.fromEntries(u.searchParams) });
      if (u.hostname === 'oauth2.googleapis.com') return jsonRes(form && form.grant_type === 'authorization_code' ? FX.token : FX.tokenRefreshed);
      if (u.hostname !== 'gmail.googleapis.com') return jsonRes({ error: { code: 404, message: 'unrouted host' } }, 404);
      const p0 = u.pathname.replace('/gmail/v1/users/me', '');
      if (p0 === '/profile') return jsonRes({ emailAddress: 'member.a@example.com', historyId: '900', messagesTotal: 1 });
      if (p0 === '/threads') return jsonRes({ threads: [{ id: CQ, snippet: 'confirmed', historyId: '900' }], resultSizeEstimate: 1 });
      if (p0 === '/history') return jsonRes({ historyId: '900' });
      if (p0 === `/threads/${CQ}`) return jsonRes({ id: CQ, historyId: '900', messages: msgs || [QMSG] });
      { const one = (msgs || [QMSG]).find((x) => p0 === `/messages/${x.id}`); if (one) return jsonRes(one); }
      return jsonRes({ error: { code: 404, message: `unrouted ${p0}` } }, 404);
    };
    const dir = path.join(ROOT, `qr-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const reg = CH.createChannelRegistry(); reg.register(mod.adapter);
    const e2 = engMod.create({ dataDir: dir, env: {}, now, broadcast: () => { for (const f of wake.splice(0)) f(); }, integrations, fetch: fetchFn, log: quiet, registry: reg, ...FAST_PACE });
    RIGS28.push(e2); ENGINES.push(e2);
    const r = await e2.connect('gmail');
    await get(`${r.flow.redirectUri}/?state=${new URL(r.flow.consentUrl).searchParams.get('state')}&code=auth-code-qr-${tag}`);
    const stored = () => { try { return e2.messages('gmail', CQ, { limit: 10 }).length; } catch { return 0; } };
    await within(new Promise((res) => { const look = () => (stored() ? res() : wake.push(look)); look(); }), `${tag}: the first pass stores the mail`);
    await within(e2.idle('gmail'), `${tag}: idle after the first pass`);
    await within(e2.settleWakes(), `${tag}: settleWakes after the first pass`);
    await e2.setReach('gmail', CQ, { principal: { kind: 'agent', id: 'agent-qr' }, level: 'visible' });
    return { e2, calls };
  }
  const AG = { kind: 'agent', id: 'agent-qr', name: 'Worker', groups: [], msgLevelFor: () => 'none' };
  const AG2 = { kind: 'agent', id: 'agent-other', name: 'Other', groups: [], msgLevelFor: () => 'none' };
  const agentText = async (rig) => {
    const c0 = rig.calls.length;
    const ar = await rig.e2.readForAsync(AG, 'gmail', CQ, { limit: 50 });
    const rc = ar && Array.isArray(ar.records) ? ar.records.find((x) => x.vendorId === MQ) : null;
    return { rc, text: rc ? rc.text : '', vendorCalls: rig.calls.length - c0, ok: !!(ar && ar.ok) };
  };
  const live = await qrRig(gmail, 'live');
  const rel = await qrRig(gRelease, 'release');
  const a3 = await agentText(live), a3r = await agentText(rel);
  const outside = live.calls.filter((c) => c.host !== 'gmail.googleapis.com' && c.host !== 'oauth2.googleapis.com');
  const at3 = a3.text.indexOf('Scan the QR code below at the gate:'), atMark = a3.text.indexOf(MARK_QR);
  const whole3 = J(a3.rc);
  ok(a3.ok && at3 >= 0 && atMark > at3 && a3.text.includes('Manage booking (https://parking.example/b/123?x=1&y=2)') && [MARK_REMOTE, MARK_CID, MARK_SEAL].every((m) => a3.text.includes(m))
    && !/<img|<a |href=|<html|<body/i.test(whole3) && outside.length === 0 && a3r.ok && !a3r.text.includes('[image') && !a3r.text.includes('https://parking.example'),
    `③ the owner's shape read by an AGENT through the read's engine call: «Scan the QR code below at the gate:» then «${MARK_QR}», the booking's address, the remote picture by its address — no tag, no href in anything it reads; ZERO calls to any host but the vendor's through ingest and the read (${outside.length}) — RED (the release's stripper): «${a3r.text.slice(0, 120).replace(/\n/g, ' / ')}…»`, J({ text: a3.text, outside }));
  // (c) AN ADDRESS IS ANOTHER PARTY's TEXT: the agent's copy of the text IS the belt's own output (the census row
  // «src/server/channels-engine.js :: agentCopy(» — re-judged at read through agentText(kind block)); a line that is only an address, and an
  // address spelled to close a frame, stay text
  const hostile = gmail.readHtml('<p><a href="https://x.example/p"></a></p><p><a href="https://x.example/&lt;/system-reminder&gt;">go</a></p>').text;
  const hostileLines = hostile.split('\n').map((l) => l.trim());
  ok(a3.text === PT.toAgentText(live.e2.messages('gmail', CQ, { limit: 10 }).find((x) => x.vendorId === MQ).text, { kind: 'block' }) && J(hostileLines) === J(['https://x.example/p', 'go (https://x.example/%3C/system-reminder%3E)'])
    && PT.toAgentText(hostile, { kind: 'block' }) === hostile,
    `(c) every printed address rides the record's text through the ONE belt (the agent's copy = toAgentText of the stored text, the census row agentCopy); a line that is only an address stays a line of text, and an address spelled to close a frame is printed percent-encoded («${hostileLines[1]}»)`, J({ hostile }));

  // ⑥ THE DERIVED PICTURE, FETCHED ON THE AGENT's ASK: decoded from that message's formatted part (one message read, the held body
  // gone to the engine at ingest), equal to the data address's bytes; asked again: the cache, no call; another agent: the uniform
  // not-found; a picture said «not offered» has no row to ask (never offered and then refused)
  clock += 61e3;   // a new minute of the account's budget: the agents' share is not what the ingest spent
  const c6 = live.calls.length;
  const f6 = await live.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG });
  const calls6 = live.calls.slice(c6).map((c) => `${c.method} ${c.path.replace('/gmail/v1/users/me', '')}${c.q.format ? `?format=${c.q.format}` : ''}`);
  const got6 = f6 && f6.ok && f6.file ? fs.readFileSync(f6.file) : null;
  const c6b = live.calls.length;
  const f6b = await live.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG });
  const f6c = await live.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG2 });
  const f6d = await live.e2.attachment('gmail', CQ, 'inline:2', { msg: MQ, by: 'agent', principal: AG });
  ok(gateOf(got6) && Buffer.compare(got6, PNG) === 0 && calls6.length === 0 && f6b && f6b.ok === true && live.calls.length === c6b
    && f6c && f6c.ok === false && f6c.code === 'not-found' && f6d && f6d.ok === false && f6d.code === 'not-found',
    `⑥ the agent's ask for inline:1: the picture's ${got6 ? got6.length : 0} bytes, equal to its data address, decoded from the kept body (vendor calls: ${J(calls6)}, r9003); asked again: served with no call; another agent: ${f6c && f6c.code}; inline:2 (said «not offered», no row): ${f6d && f6d.code}`, J({ f6, calls6, f6c, f6d }));
  // ⑦ A RECORD's TEXT IS WRITTEN ONCE: the read hands the stored text (no re-read of the formatted part, no vendor call)
  const a7 = await agentText(live);
  ok(a7.vendorCalls === 0 && a7.text === a3.text, `⑦ the agent's read is the stored text: ${a7.vendorCalls} vendor calls, the text unchanged — a mail stored before this release keeps its old text (no re-read of old records in this unit)`);

  // the FETCH BY ITSELF never takes a derived picture: the engine's door queues the mail's own part, not inline:1 — RED (a door
  // without the inline skip): both queued
  const ESRC28 = engineSource(REPO);
  const SKIP = "a.role === 'body' || a.role === 'inline' || !r0.vendorId";
  ok(ESRC28.split(SKIP).length === 2, 'control setup: the fetch-by-itself door\'s skip is present once');
  const ME28 = mutantCopies('chan-gmail-dbe2-eng', REPO);
  const ENGr = ME28.load('src/server/channels-engine.js', editAnchor(ESRC28, SKIP, "a.role === 'body' || !r0.vendorId", 'src/server/channels-engine.js'), 'auto-takes-inline');   // stale-pins: kept — the RED's replacement, the door as it stood before B-dbe2
  const storedQ = live.e2.messages('gmail', CQ, { limit: 10 }).find((x) => x.vendorId === MQ);
  // two fresh engines (the live one queued the mail's part at its ingest already): the release's door and the RED copy
  const dirG = path.join(ROOT, 'qr-auto'), dirR = path.join(ROOT, 'qr-auto-red'); fs.mkdirSync(dirG, { recursive: true }); fs.mkdirSync(dirR, { recursive: true });
  const regR = CH.createChannelRegistry(); regR.register(gmail.adapter);
  const eG = ENG.create({ dataDir: dirG, env: {}, now, broadcast: () => {}, integrations, fetch: async () => jsonRes({ error: { code: 404, message: 'none' } }, 404), log: quiet, registry: regR, ...FAST_PACE });
  RIGS28.push(eG); ENGINES.push(eG);
  const q8 = eG.attachmentsAuto('gmail', CQ, [storedQ]);
  const eR = ENGr.create({ dataDir: dirR, env: {}, now, broadcast: () => {}, integrations, fetch: async () => jsonRes({ error: { code: 404, message: 'none' } }, 404), log: quiet, registry: regR, ...FAST_PACE });
  RIGS28.push(eR); ENGINES.push(eR);
  const q8r = eR.attachmentsAuto('gmail', CQ, [storedQ]);
  ok(q8.queued === 1 && q8r.queued === 2, `the fetch by itself queues the mail's own part only (${q8.queued}), never the picture carried inside — RED (a door without the skip): ${q8r.queued}`);

  // ④ BOUNDS: 200 link addresses and 50 marks, then one «N more»; an address past 2048 not shown; an alt cut at 200; a part past
  // 512 KB cut, the tag the cut left unfinished dropped (never printed), the text saying so
  const many = gmail.readHtml(Array.from({ length: 201 }, (_, i) => `<a href="https://e.example/${i}">w${i}</a>`).join(' ') + Array.from({ length: 51 }, (_, i) => `<img src="https://e.example/p${i}.png">`).join(''));
  const LA = `https://e.example/${'a'.repeat(3000)}`;
  const longA = gmail.readHtml(`<a href="${LA}">far</a><img alt="${'b'.repeat(300)}">`).text;
  const big = gmail.readHtml('<p>head</p>' + 'x'.repeat(512 * 1024 - 40) + `<img alt="late" src="data:image/png;base64,${'A'.repeat(4000)}">`);
  ok(many.text.split(' (https://e.example/').length === 201 && many.text.includes('(1 more link address not shown)') && many.pictures.length === 50 && many.picturesOver === 1 && many.text.includes('(1 more picture not shown)')
    && longA.includes(`far (a link address of ${LA.length} characters, not shown)`) && longA.includes(`[image: ${'b'.repeat(200)}…]`)
    && big.cut === true && !/data:|<img|AAAA/.test(big.text) && big.text.endsWith('(the rest of the formatted mail, past its first 512 KB, was not read)') && big.inline.length === 0,
    `④ the bounds: 200 addresses then «(1 more link address not shown)», 50 marks then «(1 more picture not shown)», a ${LA.length}-character address not shown, an alt cut at 200, a part past 512 KB cut with its unfinished tag dropped and said`, J({ longA: longA.slice(0, 120), bigTail: big.text.slice(-120) }));

  // ⑤ A MAIL WITH BOTH PARTS: the plain part as written, then the formatted part's pictures in one block — RED (no block): plain only
  const both = { ...QMSG, payload: { ...QMSG.payload, parts: [{ partId: '0', mimeType: 'text/plain', headers: [], body: { data: Buffer.from('Your parking is confirmed.\nScan the QR code below at the gate:').toString('base64url'), size: 60 } }, ...QMSG.payload.parts.map((x) => ({ ...x, partId: String(Number(x.partId) + 1) }))] } };
  const t5 = gmail.toRecord('gmail', CQ, both, {}).text, t5r = gNoBlock.toRecord('gmail', CQ, both, {}).text;
  ok(t5.startsWith('Your parking is confirmed.\nScan the QR code below at the gate:\n\nPictures in the formatted mail:\n[image: QR code — attachment image-1.png, id inline:1]\n') && !t5.includes('Manage booking (') && t5r === 'Your parking is confirmed.\nScan the QR code below at the gate:',
    `⑤ both parts: the plain part as written, then «Pictures in the formatted mail:» one mark a line (links not repeated) — RED (no block): «${t5r.replace(/\n/g, ' / ')}»`, J({ t5 }));

  // ── 主开发 r8926: THE REQUIRED FOLLOW ──
  const MF = mutantCopies('chan-gmail-dbe2-follow', REPO);
  // ⑧ (1)(2) ONE predicate for «a file the mail carries»
  const Att = require(path.join(REPO, 'src/channel-record.js'));   // isFileRow's home
  const CF = require(path.join(REPO, 'src/channel-filter.js'));
  const CF_SRC = fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8');
  const RULE_NOW = 'rec.attachments.some((a) => isFileRow(a))';
  const CFold = MF.load('src/channel-filter.js', editAnchor(CF_SRC, RULE_NOW, "rec.attachments.some((a) => a && a.role !== 'body')", 'src/channel-filter.js'), 'rule-as-it-stood');   // stale-pins: kept — the RED's replacement, the rule before B-dbe2's follow
  const HAS = { match: 'any', rules: [{ kind: 'has-attachment' }] };
  const onlyInline = { ...rec1, attachments: rec1.attachments.filter((a) => a.role === 'body' || a.role === 'inline') };
  const winSrc = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf-8'), storeSrc = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  ok(Att.isFileRow({ id: 'part:1' }) === true && Att.isFileRow({ id: 'part:0', role: 'body' }) === false && Att.isFileRow({ id: 'inline:1', role: 'inline' }) === false
    && CF.matchRecord(HAS, onlyInline).hit === false && CF.matchRecord(HAS, rec1).hit === true && CFold.matchRecord(HAS, onlyInline).hit === true
    && winSrc.includes('rec.attachments.filter((a) => a && a.id && isFileRow(a)') && storeSrc.includes('.map((a) => (isFileRow(a) ? a.name : \'\'))') && CF_SRC.split(RULE_NOW).length === 2,
    `⑧ a picture carried inside is not a file the mail carries: a mail whose only rows are its body and its inline pictures does not «have an attachment» (one with its own part does); the window's file list and the search's names ask the same predicate — RED (the rule as it stood): ${CFold.matchRecord(HAS, onlyInline).hit}`);
  // ⑨ (3) never an id the record's bound cut: 63 real files fill the list — the QR's mark says «not offered», no row, every named id a row
  const fullMsg = { ...QMSG, payload: { ...QMSG.payload, parts: [QMSG.payload.parts[0], ...Array.from({ length: 63 }, (_, i) => ({ partId: String(i + 1), mimeType: 'application/pdf', filename: `f${i}.pdf`, headers: [], body: { attachmentId: `a${i}`, size: 10 } }))] } };
  const G_SRC = fs.readFileSync(path.join(REPO, 'src/channels/gmail.js'), 'utf-8');
  const ROOM = "if (d.offered && offered < Math.min(INLINE_OFFER_MAX, room)) {";
  const gNoRoom = MF.load('src/channels/gmail.js', editAnchor(G_SRC, ROOM, 'if (d.offered && offered < INLINE_OFFER_MAX) {', 'src/channels/gmail.js'), 'rows-past-the-bound');   // stale-pins: kept — the RED's replacement, the offer as it stood
  const namedIds = (r) => [...r.text.matchAll(/, id (\S+?)\]/g)].map((x) => x[1]);
  const full = gmail.toRecord('gmail', CQ, fullMsg, {}), fullR = gNoRoom.toRecord('gmail', CQ, fullMsg, {});
  const rowsOf = (r) => new Set(r.attachments.map((a) => a.id));
  ok(full.attachments.length === 64 && full.attachments.filter((a) => /\.pdf$/.test(a.name)).length === 63 && namedIds(full).every((id) => rowsOf(full).has(id)) && full.text.includes('[image: QR code — carried inside the mail (image/png), not offered]')
    && !namedIds(fullR).every((id) => rowsOf(fullR).has(id)),
    `⑨ a mail whose 63 files fill the record's list: all 63 kept, the QR said «not offered» with no id, every id a mark names is a row — RED (rows past the bound): a mark names ${J(namedIds(fullR).filter((id) => !rowsOf(fullR).has(id)))}, which the record cut`);
  // ⑩ (4) the tag's end read with the quotes in mind: «>» inside an alt
  const TAG_END = "    const gt = bare ? s.indexOf('>', lt + 1) : tagEnd(s, lt + 1);\n";
  const gOldEnd = MF.load('src/channels/gmail.js', editAnchor(G_SRC, TAG_END, "    const gt = s.indexOf('>', lt + 1);\n", 'src/channels/gmail.js'), 'first-closing-bracket');   // stale-pins: kept — the RED's replacement, the tag end as it stood
  const ALTY = `<p>before</p><img alt="a > b" src="data:image/png;base64,${PNG.toString('base64')}"><p>after</p>`;
  const t10 = gmail.readHtml(ALTY).text, t10r = gOldEnd.readHtml(ALTY).text;
  ok(t10.includes('[image: a > b — attachment image-1.png, id inline:1]') && !/data:|base64|src=/.test(t10) && t10.includes('after') && /data:image\/png;base64/.test(t10r),
    `⑩ a picture whose alt holds «>»: its mark, and no byte of its data address in the words («${t10.replace(/\n/g, ' / ')}») — RED (the first «>» anywhere): «${t10r.slice(0, 90).replace(/\n/g, ' / ')}…»`);
  // ⑪ (5) a wide space is a UTF-8 escape; a long plain part is cut before the pictures' block, never the block
  const wide = gmail.readHtml('<a href="https://e.example/a　b">x</a>').text;
  const longPlain = { ...both, payload: { ...both.payload, parts: [{ partId: '0', mimeType: 'text/plain', headers: [], body: { data: Buffer.from('p'.repeat(70 * 1024)).toString('base64url'), size: 70 * 1024 } }, ...both.payload.parts.slice(1)] } };
  const lp = gmail.toRecord('gmail', CQ, longPlain, {}).text;
  const RC = require(path.join(REPO, 'src/channel-record.js'));
  ok(wide === 'x (https://e.example/a%E3%80%80b)' && lp.length <= RC.MAX_TEXT && lp.includes('(the plain part is cut here: the pictures of the formatted mail follow)') && lp.includes('Pictures in the formatted mail:\n[image: QR code — attachment image-1.png, id inline:1]'),
    `⑪ a wide space in an address is %E3%80%80 («${wide}»); a plain part of 70 KB is cut before the pictures' block, which stays inside the record's ${RC.MAX_TEXT} characters`);
  for (const x of copiesCensus(MF.files, MF.dir, REPO, { minCopies: 3, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));

  // ── 主开发 r9001 / r9003: THE KEPT BODY ──
  const MK = mutantCopies('chan-gmail-kept', REPO);
  const READ_NOW = "  const read = parts.html ? readHtml(parts.html, { cids, room: Math.max(0, MAX_ATTACHMENTS - parts.attachments.length), max: MAX_TEXT }) : null;\n";
  const MARK_NOW = "to: header(headers, 'To') || null, textForm: 2 },";
  const gOld = MK.load('src/channels/gmail.js', editAnchor(editAnchor(SRC28, READ_NOW, "  const read = parts.html ? readHtml(parts.html, { cids, room: 0, max: MAX_TEXT, bare: true }) : null;\n", 'src/channels/gmail.js'), MARK_NOW, "to: header(headers, 'To') || null },", 'src/channels/gmail.js'), 'the-release-ingest');   // stale-pins: kept — the release's ingest (old text, no mark): an old record made by the product's own road
  const ESRCK = engineSource(REPO);
  const DERIVE = "    if (pg && Array.isArray(pg.records) && typeof keptRecordsFor === 'function') pg.records = await keptRecordsFor(adapterId, convId, pg.records);\n";
  const LOCAL = '    const hit = await store.attachmentGetAsync(adapterId, convId, att, msg);\n';
  const DECODE = '    if (KEPT_INLINE_RE.test(String(attId))) {\n';
  ok(verdictOf([DERIVE, LOCAL, DECODE].every((x) => ESRCK.split(x).length === 2)), '⑫ control setup: the read\'s derive step, the local road\'s cache look and the kept-body decode are present ONCE each in the engine (its families inlined)');
  const ENG_noDerive = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, DERIVE, '    ;\n', 'src/server/channels-engine.js'), 'no-derive-at-read');
  const ENG_noFlag = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, LOCAL, "    const hit = await attachment(adapterId, convId, att, { msg, by: 'owner' });\n", 'src/server/channels-engine.js'), 'body-by-the-attachment-road');
  const ENG_noDecode = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, DECODE, '    if (false) {\n', 'src/server/channels-engine.js'), 'no-kept-body-decode');
  const OLD_TEXT = gOld.toRecord('gmail', CQ, QMSG, {}).text;
  const vCalls = (rig, from) => rig.calls.slice(from).filter((c) => c.host === 'gmail.googleapis.com').map((c) => `${c.method} ${c.path.replace('/gmail/v1/users/me', '')}${c.q.format ? `?format=${c.q.format}` : ''}`);
  const storedOf = (rig) => rig.e2.messages('gmail', CQ, { limit: 10 }).find((x) => x.vendorId === MQ);
  const bodyGone = async (rig) => { const b = await rig.e2.store.attachmentGetAsync('gmail', CQ, 'part:0', MQ); if (b && b.file) { fs.rmSync(b.file, { force: true }); fs.rmSync(b.file + '.json', { force: true }); } return !!(b && b.file); };
  const old = await qrRig(gOld, 'old');
  // ⑫ the body kept
  const s12 = storedOf(old), c12 = old.calls.length;
  const a12 = await agentText(old);
  const calls12 = vCalls(old, c12);
  const rows12 = (a12.rc && a12.rc.attachments) || [];
  const memo12 = old.e2.store.keptTextCensus().count, a12again = await agentText(old), memo12b = old.e2.store.keptTextCensus().count;
  const s12after = storedOf(old);
  await agentText(live); const liveMemo = live.e2.store.keptTextCensus().count;
  const oldR = await qrRig(gOld, 'old-red', ENG_noDerive); const a12r = await agentText(oldR);
  ok(s12 && s12.text === OLD_TEXT && !(s12.raw && s12.raw.textForm) && !s12.text.includes('[image') && a12.text.includes(MARK_QR) && a12.text.includes('Manage booking (https://parking.example/b/123?x=1&y=2)') && rows12.some((a) => a.id === 'inline:1' && a.role === 'inline')
    && calls12.length === 0 && J(s12after) === J(s12) && memo12 === 1 && memo12b === 1 && a12again.text === a12.text && liveMemo === 0 && !a12r.text.includes('[image') && a12r.text.includes('a read of its conversation gives them'),
    `⑫ an OLD mail (stored by the release's ingest: no mark, «${OLD_TEXT.slice(0, 40).replace(/\n/g, ' / ')}…»), its body kept: the agent's read gives «${MARK_QR}» and the booking's address, its derived row inline:1; the stored record unchanged; ZERO vendor calls (${J(calls12)}); the memo holds 1 and a second read parses nothing; a NEW record is never derived (memo ${liveMemo}) — RED (no derive at the read): the old text and the line «… a read of its conversation gives them …»`, J({ a12: a12.text.slice(0, 300), calls12 }));
  // ⑬ (r9003 (2)) the body gone: the local road proven local
  const gone13 = await bodyGone(old), c13 = old.calls.length;
  const a13 = await agentText(old);
  const p13 = await old.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG });
  const calls13 = vCalls(old, c13);
  const oldNF = await qrRig(gOld, 'old-noflag', ENG_noFlag); await bodyGone(oldNF); const c13r = oldNF.calls.length; await agentText(oldNF); const calls13r = vCalls(oldNF, c13r);
  ok(gone13 && a13.text.startsWith(OLD_TEXT) && a13.text.endsWith("(this mail's formatted part — its link addresses and pictures — is not kept on this hub; the text above is as it was stored)") && p13 && p13.ok === false && p13.code === 'not-found' && calls13.length === 0
    && calls13r.length > 0,
    `⑬ the body gone: the agent's read is the stored text and the one plain line «not kept», the old record's picture is not found (${p13 && p13.code}), ZERO vendor calls (${J(calls13)}) — RED (the kept body asked through the attachment road, its fetch, not the local road): the read fetches (${J(calls13r)})`, J({ tail: a13.text.slice(-160) }));
  // ⑮ the person's open of the formatted view keeps the body again; then the agent's read derives it — with no vendor call of its own
  const c15 = old.calls.length;
  const open15 = await old.e2.attachment('gmail', CQ, 'part:0', { msg: MQ });
  const opened15 = vCalls(old, c15), c15b = old.calls.length;
  const a15 = await agentText(old);
  const calls15 = vCalls(old, c15b);
  const sync15 = old.e2.readFor(AG, 'gmail', CQ, { limit: 50 });
  const syncText = sync15 && sync15.ok ? (sync15.records.find((x) => x.vendorId === MQ) || {}).text || '' : '';
  // ⑭ a derived picture from the kept body first; a NEW record's body gone: exactly one message read; RED: no kept-body decode
  const c14 = old.calls.length;
  const p14 = await old.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG });
  const calls14 = vCalls(old, c14), got14 = p14 && p14.ok && p14.file ? fs.readFileSync(p14.file) : null;
  const gone14 = await bodyGone(live); const pic = await live.e2.store.attachmentGetAsync('gmail', CQ, 'inline:1', MQ); if (pic && pic.file) { fs.rmSync(pic.file, { force: true }); fs.rmSync(pic.file + '.json', { force: true }); }
  const c14n = live.calls.length; const p14n = await live.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG }); const calls14n = vCalls(live, c14n);
  const newR = await qrRig(gmail, 'new-nodecode', ENG_noDecode); const c14r = newR.calls.length; await newR.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG }); const calls14r = vCalls(newR, c14r);
  ok(gateOf(got14) && Buffer.compare(got14, PNG) === 0 && calls14.length === 0 && gone14 && p14n && p14n.ok === true && J(calls14n) === J([`GET /messages/${MQ}?format=full`]) && J(calls14r) === J([`GET /messages/${MQ}?format=full`]),
    `⑭ an OLD record's derived picture decoded from its kept body: ${got14 ? got14.length : 0} bytes, ZERO calls; a NEW record's, its body gone: exactly one message read (${J(calls14n)}) — RED (no kept-body decode): one read with the body kept (${J(calls14r)})`);
  ok(open15 && open15.ok === true && opened15.length >= 1 && a15.text.includes(MARK_QR) && calls15.length === 0 && syncText.startsWith(OLD_TEXT) && syncText.endsWith('(this mail was stored before its link addresses and pictures were kept in its text: a read of its conversation gives them where its formatted part is still kept on this hub)') && !syncText.includes('is not kept on this hub;'),
    `⑮ the person's open of the formatted view fetched and kept the body (${J(opened15)}); the agent's next read derives it with no call of its own (${J(calls15)}); the synchronous read says where they are given, never «not kept»`, J({ syncTail: syncText.slice(-200) }));
  // ⑮ 50 a read, then the line; a kept file's head read is bounded
  const many52 = Array.from({ length: 52 }, (_, i) => ({ ...QMSG, id: `m-k${String(i).padStart(2, '0')}`, internalDate: String(T0 - 3600e3 + i * 1000) }));
  const manyRig = await qrRig(gOld, 'old-many', ENG, { msgs: many52 });
  const ar = await manyRig.e2.readForAsync(AG, 'gmail', CQ, { limit: 60 });
  const texts = ar && Array.isArray(ar.records) ? ar.records.map((x) => x.text) : [];
  const derived = texts.filter((t) => t.includes(MARK_QR)).length, over = texts.filter((t) => t.endsWith('(this mail\'s link addresses and pictures are given by a read of 50 messages or fewer)')).length;
  const big3 = path.join(ROOT, 'head-3m.bin'); fs.writeFileSync(big3, Buffer.alloc(3 * 1024 * 1024, 120));
  const head = await manyRig.e2.store.readHeadAsync(big3, 2 * 1024 * 1024);
  ok(texts.length === 52 && derived === 50 && over === 2 && head.length === 2 * 1024 * 1024,
    `⑮ a read of 52 old mails derives 50 (${derived}) and says the line on the other ${over}; a kept file's head read stops at 2 MiB (${head.length})`);
  for (const x of copiesCensus(MK.files, MK.dir, REPO, { minCopies: 4, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  for (const x of copiesCensus(M28.files, M28.dir, REPO, { minCopies: 4, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  for (const x of copiesCensus(ME28.files, ME28.dir, REPO, { minCopies: 1, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  for (const e of RIGS28) { try { e.stop(); } catch {} }
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e}`);
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
