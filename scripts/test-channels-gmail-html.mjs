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
// 主开发 r9135's FOLLOW (the kept body's FULL round, not taken: its MUST and five REQUIRED), each with its RED:
//   ⑯ (MUST) a mail a read --around SHOWED (the saved copy lacks it): its picture inside served, exactly one message read — RED (the
//      «carries that row» test on the stored carrier only): not found
//   ⑰ (1) a kept body that cannot be read just now: the read says so in a line of its own (never «not kept»), the old record's
//      picture names the read failure, a NEW record's stored row goes the base road (one message read); a held body whose keep
//      throws is said and its bytes serve — REDs: the failure taken for «not kept»; the keep uncaught (the read rejects)
//   ⑱ (2) a new mail whose raw is cut (a long To) keeps its text form: never judged old — RED (the cut form without it)
//   ⑲ (3) (4) derived after the read's `since`, the newest first; the read's end stops the work between mails — REDs: no since,
//      the oldest first, no stop
//   ⑳ (5) the memo dropped with a conversation's trimmed records and with an account's purge (a bare store) — REDs: each drop
//      line removed; the head read's bound is the store's KEPT_BODY_HEAD_BYTES (the engine passes none)
// 主开发 r9205's SMALL FOLLOW (the short round's two shoulds), each with its RED:
//   ㉑ (a) a derive that THROWS and a LASTING file error (EACCES): each its own plain line at every read, said by name ONCE (the
//      failure remembered under the body's mark, never parsed again); a passing error (EIO) keeps «could not be read just now» —
//      REDs: the failure not remembered (said twice); the failure said as «just now»
//   ㉒ (b) the held body's keep answered nothing (the account went meanwhile): nothing derived, no memo entry — RED: the bytes in
//      hand used anyway (a memo entry for the dead account)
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
const CS = require(path.join(REPO, 'src/channel-store.js'));   // r9135 (5): the memo's drops on a bare store, the head read's bound
const SW = require(path.join(REPO, 'src/store-writer.js'));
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
  async function qrRig(mod, tag, engMod = ENG, { msgs = null, log = quiet } = {}) {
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
    const e2 = engMod.create({ dataDir: dir, env: {}, now, broadcast: () => { for (const f of wake.splice(0)) f(); }, integrations, fetch: fetchFn, log, registry: reg, ...FAST_PACE });
    RIGS28.push(e2); ENGINES.push(e2);
    const r = await e2.connect('gmail');
    await get(`${r.flow.redirectUri}/?state=${new URL(r.flow.consentUrl).searchParams.get('state')}&code=auth-code-qr-${tag}`);
    const stored = async () => { try { return (await e2.messagesAsync('gmail', CQ, { limit: 10 })).length; } catch { return 0; } };
    await within(new Promise((res) => { const look = async () => ((await stored()) ? res() : wake.push(look)); look(); }), `${tag}: the first pass stores the mail`);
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
  ok(a3.text === PT.toAgentText((await live.e2.messagesAsync('gmail', CQ, { limit: 10 })).find((x) => x.vendorId === MQ).text, { kind: 'block' }) && J(hostileLines) === J(['https://x.example/p', 'go (https://x.example/%3C/system-reminder%3E)'])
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
  const storedQ = (await live.e2.messagesAsync('gmail', CQ, { limit: 10 })).find((x) => x.vendorId === MQ);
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
  const MARK_NOW = "to: header(headers, 'To') || null, ...(textForm ? { textForm } : {}) },";   // r9873 U0: the mark where the text came from
  const OLD_SRC = editAnchor(editAnchor(SRC28, READ_NOW, "  const read = parts.html ? readHtml(parts.html, { cids, room: 0, max: MAX_TEXT, bare: true }) : null;\n", 'src/channels/gmail.js'), MARK_NOW, "to: header(headers, 'To') || null },", 'src/channels/gmail.js'); const gOld = MK.load('src/channels/gmail.js', OLD_SRC, 'the-release-ingest');   // stale-pins: kept — the release's ingest (old text, no mark): an old record made by the product's own road
  const ESRCK = engineSource(REPO);
  const DERIVE = "    if (pg && Array.isArray(pg.records) && typeof keptRecordsFor === 'function') pg.records = await keptRecordsFor(adapterId, convId, pg.records, { since, signal });\n";
  const LOCAL = '    const hit = await store.attachmentGetAsync(adapterId, convId, att, msg);\n';
  const DECODE = '    if (KEPT_INLINE_RE.test(String(attId))) {\n';
  ok(verdictOf([DERIVE, LOCAL, DECODE].every((x) => ESRCK.split(x).length === 2)), '⑫ control setup: the read\'s derive step, the local road\'s cache look and the kept-body decode are present ONCE each in the engine (its families inlined)');
  const ENG_noDerive = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, DERIVE, '    ;\n', 'src/server/channels-engine.js'), 'no-derive-at-read');
  const ENG_noFlag = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, LOCAL, "    const hit = await attachment(adapterId, convId, att, { msg, by: 'owner' });\n", 'src/server/channels-engine.js'), 'body-by-the-attachment-road');
  const ENG_noDecode = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, DECODE, '    if (false) {\n', 'src/server/channels-engine.js'), 'no-kept-body-decode');
  const OLD_TEXT = gOld.toRecord('gmail', CQ, QMSG, {}).text;
  // r9135: the follow's anchors, and the REDs cut at them
  const SHOWN = "      const carrier0 = stored0 || shownCarrier(adapterId, convId, attId, msg);\n";
  const NEWEST = "    for (let i = list.length - 1; i >= 0; i--) {   // newest first: the page is in stored order, oldest first\n";
  const SINCE = "      if (!noRowKept && (!r || !r.vendorId || (sinceAt !== null && !(Number(r.at) > sinceAt)) || !ad.keptTextNeeded(r))) continue;\n";   // r9873 U1: a no-row mail's kept part beside it
  const ABORT = "      if (signal && signal.aborted) break;   // the read ended: nothing more is read for it\n";
  const UNREAD_READ = "      else { try { html = (await store.readHeadAsync(kf.file)).toString('utf8'); } catch (err) { if (KEPT_LASTING_RE.test(String(err && err.code))) return keptFailed(adapterId, convId, msg, kf.sig, 'unreadable', `${err.code}: ${err.message}`); log.warn(`[channels] ${adapterId}/${convId}: a kept formatted body could not be read (${(err && err.code) || (err && err.message) || err})`); return { unread: true }; } }\n";
  const PUT_CATCH = "      } catch (err) { log.warn(`[channels] ${adapterId}/${convId}: a held formatted body could not be kept (${(err && err.code) || (err && err.message) || err}) — read from the bytes in hand`); }\n";
  ok(verdictOf([SHOWN, NEWEST, SINCE, ABORT, UNREAD_READ, PUT_CATCH].every((x) => ESRCK.split(x).length === 2)), '⑯–⑲ control setup: the shown carrier\'s test, the newest-first walk, the since filter, the signal\'s stop, the head read\'s «unread» and the held body\'s caught keep are present ONCE each in the engine (its families inlined)');
  const ENG_storedOnly = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, SHOWN, '      const carrier0 = stored0;\n', 'src/server/channels-engine.js'), 'stored-carrier-only');
  const ENG_unreadNotKept = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, UNREAD_READ, UNREAD_READ.replace('return { unread: true }', 'return { notKept: true }'), 'src/server/channels-engine.js'), 'unread-as-not-kept');
  const ENG_putUncaught = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, PUT_CATCH, '      } finally { }\n', 'src/server/channels-engine.js'), 'held-keep-uncaught');
  const ENG_noSince = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, SINCE, '      if (!noRowKept && (!r || !r.vendorId || !ad.keptTextNeeded(r))) continue;\n', 'src/server/channels-engine.js'), 'every-mail-derived');
  const ENG_noAbort = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, ABORT, '', 'src/server/channels-engine.js'), 'no-stop-at-the-end');
  const ENG_oldestFirst = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, NEWEST, '    for (let i = 0; i < list.length; i++) {\n', 'src/server/channels-engine.js'), 'oldest-first');
  const HELD_TAKE = "      held.delete(k); heldBytes -= h.data.length;\n      return { data: h.data, mime: 'text/html', name: BODY_NAME };\n";
  const gOldHeld = MK.load('src/channels/gmail.js', editAnchor(OLD_SRC, HELD_TAKE, "      return { data: h.data, mime: 'text/html', name: BODY_NAME };\n", 'src/channels/gmail.js'), 'release-ingest-held-stays');
  const vCalls = (rig, from) => rig.calls.slice(from).filter((c) => c.host === 'gmail.googleapis.com').map((c) => `${c.method} ${c.path.replace('/gmail/v1/users/me', '')}${c.q.format ? `?format=${c.q.format}` : ''}`);
  const storedOf = async (rig) => (await rig.e2.messagesAsync('gmail', CQ, { limit: 10 })).find((x) => x.vendorId === MQ);
  const bodyGone = async (rig) => { const b = await rig.e2.store.attachmentGetAsync('gmail', CQ, 'part:0', MQ); if (b && b.file) { fs.rmSync(b.file, { force: true }); fs.rmSync(b.file + '.json', { force: true }); } return !!(b && b.file); };
  const old = await qrRig(gOld, 'old');
  // ⑫ the body kept
  const s12 = await storedOf(old), c12 = old.calls.length;
  const a12 = await agentText(old);
  const calls12 = vCalls(old, c12);
  const rows12 = (a12.rc && a12.rc.attachments) || [];
  const memo12 = old.e2.store.keptTextCensus().count, a12again = await agentText(old), memo12b = old.e2.store.keptTextCensus().count;
  const s12after = await storedOf(old);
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
  const OVER_LINE = '(this mail\'s link addresses and pictures are given by a read of 50 messages or fewer)';
  const overIds = (x) => (x && Array.isArray(x.records) ? x.records.filter((y) => String(y.text).endsWith(OVER_LINE)).map((y) => y.vendorId) : []);
  const order52 = ar && Array.isArray(ar.records) ? ar.records.map((x) => x.vendorId) : [];
  const big3 = path.join(ROOT, 'head-over.bin'); fs.writeFileSync(big3, Buffer.alloc(CS.KEPT_BODY_HEAD_BYTES + 1024 * 1024, 120));   // past the store's bound, whatever it is
  const head = await manyRig.e2.store.readHeadAsync(big3);   // r9135 (5): the bound the engine's reads take — the store's own (they pass none)
  const headCalls = ESRCK.split('readHeadAsync(').length - 1, headBare = ESRCK.split('store.readHeadAsync(kf.file)').length - 1;
  const manyRed = await qrRig(gOld, 'old-many-red', ENG_oldestFirst, { msgs: many52 });
  const arRed = await manyRed.e2.readForAsync(AG, 'gmail', CQ, { limit: 60 });
  ok(texts.length === 52 && derived === 50 && over === 2 && J(overIds(ar)) === J(['m-k00', 'm-k01']) && J(order52) === J(many52.map((m) => m.id))
    && Number.isInteger(CS.KEPT_BODY_HEAD_BYTES) && CS.KEPT_BODY_HEAD_BYTES > 0 && head.length === CS.KEPT_BODY_HEAD_BYTES && headCalls === 2 && headBare === 2
    && J(overIds(arRed)) === J(['m-k50', 'm-k51']),
    `⑮ ⑲ (3) a read of 52 old mails derives 50 (${derived}), the NEWEST first: the line on the ${over} oldest (${J(overIds(ar))}), the page in its own order; a kept file's head read stops at the store's KEPT_BODY_HEAD_BYTES (${head.length}), the engine's ${headCalls} head reads passing none (${headBare}) — RED (the oldest first): the line on ${J(overIds(arRed))}`);
  // ── 主开发 r9135: THE KEPT BODY's FOLLOW ──
  const UNREAD_LINE = "(this mail's formatted part could not be read just now; another read may give its link addresses and pictures)";
  const NOT_KEPT_LINE = "(this mail's formatted part — its link addresses and pictures — is not kept on this hub; the text above is as it was stored)";
  // ⑯ (MUST) a mail a read --around SHOWED (the vendor's thread gained it after the saved copy): its picture inside — one message read
  const MQ2 = 'm-q2';
  const QMSG2 = { ...QMSG, id: MQ2, internalDate: String(T0 - 1800e3), payload: { ...QMSG.payload, headers: QMSG.payload.headers.map((h) => (h.name === 'Message-ID' ? { name: 'Message-ID', value: '<qr2@parking.example>' } : h)) } };
  const shownLeg = async (engMod, tag) => {
    const msgs = [QMSG];
    const rig = await qrRig(gmail, tag, engMod, { msgs });
    msgs.push(QMSG2);
    const around = await rig.e2.readAroundFor(AG, 'gmail', CQ, MQ);
    const c0 = rig.calls.length;
    const p = await rig.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ2, by: 'agent', principal: AG });
    return { rig, around, p, calls: vCalls(rig, c0), stored2: !!(await rig.e2.messagesAsync('gmail', CQ, { limit: 10 })).find((x) => x.vendorId === MQ2) };
  };
  const s16 = await shownLeg(ENG, 'shown'), s16r = await shownLeg(ENG_storedOnly, 'shown-red');
  const got16 = s16.p && s16.p.ok && s16.p.file ? fs.readFileSync(s16.p.file) : null;
  const shown16 = !!(s16.around && s16.around.ok && Array.isArray(s16.around.records) && s16.around.records.some((x) => x.vendorId === MQ2));
  ok(shown16 && !s16.stored2 && gateOf(got16) && Buffer.compare(got16, PNG) === 0 && J(s16.calls) === J([`GET /messages/${MQ2}?format=full`]) && !!s16r.p && s16r.p.ok === false && s16r.p.code === 'not-found',
    `⑯ (MUST) a mail a read --around SHOWED (${shown16 ? 'shown' : 'NOT shown'}; the saved copy lacks it: ${!s16.stored2}): its picture inside served (${got16 ? got16.length : 0} bytes), exactly one message read (${J(s16.calls)}) — RED (the «carries that row» test on the stored carrier only): ${s16r.p && s16r.p.code}`,
    J({ p: s16.p && { ok: s16.p.ok, code: s16.p.code, error: s16.p.error }, around: s16.around && { ok: s16.around.ok, code: s16.around.code, error: s16.around.error } }));
  // ⑰ (1) TRUE ON EVERY ROAD: a kept body that cannot be read just now (its head read fails)
  const EIO = () => Promise.reject(Object.assign(new Error('the head read failed (this leg)'), { code: 'EIO' }));
  const unreadLeg = async (engMod, tag) => {
    const rig = await qrRig(gOld, tag, engMod);
    const rh = rig.e2.store.readHeadAsync;
    rig.e2.store.readHeadAsync = EIO;
    const c0 = rig.calls.length;
    const a = await agentText(rig);
    const p = await rig.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG });
    const calls = vCalls(rig, c0);
    rig.e2.store.readHeadAsync = rh;
    const again = await agentText(rig);
    return { a, p, calls, again };
  };
  const u17 = await unreadLeg(ENG, 'old-unread'), u17r = await unreadLeg(ENG_unreadNotKept, 'old-unread-red');
  const rhN = s16.rig.e2.store.readHeadAsync; s16.rig.e2.store.readHeadAsync = EIO;   // a NEW record's stored row, its kept body unreadable
  const c17n = s16.rig.calls.length;
  const p17n = await s16.rig.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG });
  const calls17n = vCalls(s16.rig, c17n); s16.rig.e2.store.readHeadAsync = rhN;
  ok(u17.a.text.startsWith(OLD_TEXT) && u17.a.text.endsWith(UNREAD_LINE) && !u17.a.text.includes(NOT_KEPT_LINE) && !!u17.p && u17.p.ok === false && u17.p.code === 'store-error' && /could not be read just now/.test(String(u17.p.error)) && u17.calls.length === 0
    && u17.again.text.includes(MARK_QR) && !!p17n && p17n.ok === true && J(calls17n) === J([`GET /messages/${MQ}?format=full`]) && u17r.a.text.endsWith(NOT_KEPT_LINE),
    `⑰ (1) a kept body that cannot be read just now: the agent's read says it in a line of its own (never «not kept»), the old record's picture names the read failure (${u17.p && u17.p.code}), ZERO vendor calls (${J(u17.calls)}); once it reads, the next read derives it; a NEW record's stored row goes the base road (${J(calls17n)}, ${p17n && p17n.ok ? 'served' : 'NOT served'}) — RED (the failure taken for «not kept»): «…${u17r.a.text.slice(-50)}»`,
    J({ tail: u17.a.text.slice(-140), p: u17.p, p17n: p17n && { ok: p17n.ok, code: p17n.code, error: p17n.error } }));
  const putLeg = async (engMod, tag) => {
    const warns = [];
    const rig = await qrRig(gOldHeld, tag, engMod, { log: { log() {}, info() {}, warn: (x) => warns.push(String(x)), error() {} } });
    await bodyGone(rig);
    const put0 = rig.e2.store.attachmentPut;
    rig.e2.store.attachmentPut = () => Promise.reject(Object.assign(new Error('the disk refused (this leg)'), { code: 'EIO' }));
    const c0 = rig.calls.length;
    let a = null, threw = null;
    try { a = await agentText(rig); } catch (e) { threw = e; }
    rig.e2.store.attachmentPut = put0;
    return { a, threw, warns, calls: vCalls(rig, c0) };
  };
  const p17 = await putLeg(ENG, 'old-put-throws'), p17r = await putLeg(ENG_putUncaught, 'old-put-throws-red');
  const said17 = p17.warns.find((w) => w.includes('a held formatted body could not be kept')) || '';
  ok(!!p17.a && p17.a.text.includes(MARK_QR) && p17.threw === null && said17 !== '' && p17.calls.length === 0 && p17r.threw !== null,
    `⑰ (1) a held body whose keep throws: caught and said («${said17.slice(0, 90)}»), the bytes in hand derive the text, ZERO vendor calls (${J(p17.calls)}) — RED (the keep uncaught): the read rejected (${p17r.threw && p17r.threw.message})`,
    J({ threw: p17.threw && String(p17.threw.stack || p17.threw).slice(0, 300), tail: p17.a && p17.a.text.slice(-140) }));
  // ⑱ (2) A NEW MAIL JUDGED OLD: a raw over the record's bound (a long To) — the cut form keeps the text form
  const BIG_TO = Array.from({ length: 450 }, (_, i) => `member.${i}@example.com`).join(', ');
  const QBIG = { ...QMSG, id: 'm-bigto', payload: { ...QMSG.payload, headers: QMSG.payload.headers.map((h) => (h.name === 'To' ? { name: 'To', value: BIG_TO } : h)) } };
  const recBig = gmail.toRecord('gmail', CQ, QBIG, {});
  const SRC_CR = fs.readFileSync(path.join(REPO, 'src/channel-record.js'), 'utf-8');
  const CUT_FORM = "  if (json.length > MAX_RAW_BYTES) return { truncated: true, synthetic: raw.synthetic === true, ...(Number.isFinite(raw.textForm) ? { textForm: raw.textForm } : {}) };   // B-dbe2 r9135 (2): a new mail's text form survives the cut (never judged old)";
  const CRr = MK.load('src/channel-record.js', editAnchor(SRC_CR, CUT_FORM, '  if (json.length > MAX_RAW_BYTES) return { truncated: true, synthetic: raw.synthetic === true };', 'src/channel-record.js'), 'cut-form-without-text-form');   // stale-pins: kept — the RED's replacement, the cut form as it stood
  const redBig = CRr.makeRecord({ ...recBig, raw: { subject: 'Your parking is confirmed', labelIds: ['INBOX'], messageId: '<qr1@parking.example>', to: BIG_TO, textForm: 2 } });
  ok(!!recBig.raw && recBig.raw.truncated === true && recBig.raw.textForm === 2 && gmail.keptTextNeeded(recBig) === false && !!redBig.raw && redBig.raw.truncated === true && !('textForm' in redBig.raw) && gmail.keptTextNeeded(redBig) === true,
    `⑱ (2) a new mail whose raw passes the record's bound (a ${BIG_TO.length}-character To) keeps its text form in the cut form (${J(recBig.raw)}): never judged old — RED (the cut form without it): judged old (${gmail.keptTextNeeded(redBig)})`);
  // ⑲ (3) (4) THE FIFTY GO WHERE THE READ LOOKS, AND THE READ's END ENDS THE WORK
  const six = Array.from({ length: 6 }, (_, i) => ({ ...QMSG, id: `m-s${i}`, internalDate: String(T0 - 7200e3 + i * 1000) }));
  const walkLeg = async (engMod, tag) => {
    const rig = await qrRig(gOld, tag, engMod, { msgs: six });
    const st = rig.e2.store, n0 = st.keptTextCensus().count;
    const rs = await rig.e2.readForAsync(AG, 'gmail', CQ, { limit: 50, since: T0 - 7200e3 + 3 * 1000 });   // m-s4 and m-s5 come after it
    const nSince = st.keptTextCensus().count - n0;
    const signal = { get aborted() { return st.keptTextCensus().count >= 3; } };   // the read's end lands once three are derived
    await rig.e2.readForAsync(AG, 'gmail', CQ, { limit: 50, signal });
    return { rs, nSince, nAbort: st.keptTextCensus().count - n0 };
  };
  const w19 = await walkLeg(ENG, 'old-walk'), w19s = await walkLeg(ENG_noSince, 'old-walk-nosince'), w19a = await walkLeg(ENG_noAbort, 'old-walk-noabort');
  const ids19 = w19.rs && Array.isArray(w19.rs.records) ? w19.rs.records.map((x) => x.vendorId) : [];
  ok(J(ids19) === J(['m-s4', 'm-s5']) && w19.rs.records.every((x) => x.text.includes(MARK_QR)) && w19.nSince === 2 && w19.nAbort === 3 && w19s.nSince === 6 && w19a.nAbort === 6,
    `⑲ (3) (4) a read with a since derives only the mails it gives (${w19.nSince} of 6: ${J(ids19)}); a read whose end lands after three derived stops there (${w19.nAbort}) — REDs: every mail derived (${w19s.nSince}), no stop (${w19a.nAbort})`);
  // ⑳ (5) THE MEMO GOES WITH THE RECORDS: a trim of one conversation, then the account's purge (a bare store and its writer)
  const SRC_CS = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const HOOK_DROP = "    if (!what || (what.kind !== 'append' && what.kind !== 'side')) dropKeptTexts(adapterId, convId);   // B-dbe2 r9003: a conversation's kept-body texts go where its records are removed (the counts' rule)\n";
  const PURGE_DROP = "    dropKeptTexts(adapterId);   // B-dbe2 r9003: and its kept-body texts\n";
  const CSnoHook = MK.load('src/channel-store.js', editAnchor(SRC_CS, HOOK_DROP, '', 'src/channel-store.js'), 'memo-past-a-trim');
  const CSnoPurge = MK.load('src/channel-store.js', editAnchor(SRC_CS, PURGE_DROP, '', 'src/channel-store.js'), 'memo-past-a-purge');
  const memoLeg = async (mod, tag) => {
    const dir = path.join(ROOT, `memo-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const w = SW.create({ log: quiet });
    let t = T0;
    const st = mod.createChannelStore({ dir, now: () => (t += 1000), log: quiet, writer: w });
    try {
      const r = (conv, id, at) => ({ ...rec1, convId: conv, vendorId: id, at });
      await st.appendRecords('gmail', 'c-a', [r('c-a', 'a1', T0 - 2000), r('c-a', 'a2', T0 - 1000)]);
      await st.appendRecords('gmail', 'c-b', [r('c-b', 'b1', T0 - 1000)]);
      st.keptTextSet('gmail', 'c-a', 'a1', 'fa#1', { text: 'A', rows: [] });
      st.keptTextSet('gmail', 'c-b', 'b1', 'fb#1', { text: 'B', rows: [] });
      const n0 = st.keptTextCensus().count;
      const tr = st.trim('gmail', 'c-a', { days: 36500, maxRecords: 1, floorDays: 0 });
      const n1 = st.keptTextCensus().count, aGone = !st.keptTextGet('gmail', 'c-a', 'a1', 'fa#1'), bStays = !!st.keptTextGet('gmail', 'c-b', 'b1', 'fb#1');
      const pg = await st.purgeAccount('gmail');
      return { n0, n1, n2: st.keptTextCensus().count, aGone, bStays, bGone: !st.keptTextGet('gmail', 'c-b', 'b1', 'fb#1'), removed: tr && tr.removed, purge: pg && (pg.ok === false ? pg.code : 'ok') };
    } finally { try { st.close(); } catch { } try { w.stop(); } catch { } }
  };
  const m20 = await memoLeg(CS, 'live'), m20h = await memoLeg(CSnoHook, 'nohook'), m20p = await memoLeg(CSnoPurge, 'nopurge');
  ok(m20.n0 === 2 && m20.removed === 1 && m20.n1 === 1 && m20.aGone && m20.bStays && m20.purge === 'ok' && m20.n2 === 0 && m20.bGone && m20h.n1 === 2 && m20p.n2 === 1,
    `⑳ (5) the kept-body texts' memo goes with the records: a trim of one conversation drops its mail's entry (${m20.n0} → ${m20.n1}, the other kept), the account's purge the rest (${m20.n2}); a later read finds none and parses again — REDs: the write hook's drop removed (${m20h.n1} after the trim), the purge's (${m20p.n2} after it)`,
    J({ m20, m20h, m20p }));
  // ── 主开发 r9205: THE SMALL FOLLOW ──
  const UNPARSED_LINE = "(this mail's formatted part was read, but it could not be turned into text; the text above is as it was stored)";
  const UNREADABLE_LINE = "(this mail's formatted part is kept on this hub, but its file cannot be read; the text above is as it was stored)";
  const FAIL_MEMO = "      store.keptTextSet(adapterId, convId, msg, sig, { failed: kind, text: '', rows: [] });\n", FAIL_RET = "    return { [kind]: true };\n", GONE = "        if (!put) return null;   // r9205 (b): the account went meanwhile (its purge refused the keep): nothing for it, no memo entry\n", TFB = "function textFromBody(html, rec, fact = null) {\n  const stored = String((rec && rec.text) || '');\n";
  ok(verdictOf([FAIL_MEMO, FAIL_RET, GONE].every((x) => ESRCK.split(x).length === 2) && OLD_SRC.split(TFB).length === 2), '㉑ ㉒ control setup: the failure\'s memo line, its answer and the purged keep\'s line are present ONCE each in the engine; textFromBody\'s head once in gmail.js');
  const ENG_failForgot = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, FAIL_MEMO, '', 'src/server/channels-engine.js'), 'failure-not-remembered');
  const ENG_failJustNow = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, FAIL_RET, '    return { unread: true };\n', 'src/server/channels-engine.js'), 'failure-said-just-now');
  const ENG_goneUsed = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, GONE, '', 'src/server/channels-engine.js'), 'purged-keep-used');
  const gThrows = MK.load('src/channels/gmail.js', editAnchor(OLD_SRC, TFB, TFB.replace('{\n', "{\n  if (rec) throw new TypeError('a walk that breaks (this leg)');\n"), 'src/channels/gmail.js'), 'release-ingest-derive-throws');
  // ㉑ (a): two reads of a body whose derive throws; then the body gone and the kept-file look refused EACCES (two reads, an ask);
  // then refused EIO (a read)
  const failLeg = async (engMod, tag) => {
    const warns = [];
    const rig = await qrRig(gThrows, tag, engMod, { log: { log() {}, info() {}, warn: (x) => warns.push(String(x)), error() {} } });
    const c0 = rig.calls.length;
    const t1 = (await agentText(rig)).text, t2 = (await agentText(rig)).text;
    const said1 = warns.filter((w) => w.includes('could not be turned into text'));
    await bodyGone(rig);
    const fget = rig.e2.store.files.get;
    rig.e2.store.files.get = () => Promise.reject(Object.assign(new Error('permission denied (this leg)'), { code: 'EACCES' }));
    const t3 = (await agentText(rig)).text, t4 = (await agentText(rig)).text;
    const p = await rig.e2.attachment('gmail', CQ, 'inline:1', { msg: MQ, by: 'agent', principal: AG });
    const said3 = warns.filter((w) => w.includes('cannot be read'));
    rig.e2.store.files.get = () => Promise.reject(Object.assign(new Error('a passing fault (this leg)'), { code: 'EIO' }));
    const t5 = (await agentText(rig)).text;
    rig.e2.store.files.get = fget;
    return { t1, t2, t3, t4, t5, p, said1, said3, calls: vCalls(rig, c0) };
  };
  const f21 = await failLeg(ENG, 'old-fails'), f21m = await failLeg(ENG_failForgot, 'old-fails-forgot'), f21j = await failLeg(ENG_failJustNow, 'old-fails-justnow');
  ok(f21.t1.startsWith(OLD_TEXT) && f21.t1.endsWith(UNPARSED_LINE) && f21.t2.endsWith(UNPARSED_LINE) && f21.said1.length === 1 && f21.said1[0].includes('TypeError: a walk that breaks')
    && f21.t3.endsWith(UNREADABLE_LINE) && f21.t4.endsWith(UNREADABLE_LINE) && f21.said3.length === 1 && f21.said3[0].includes('EACCES')
    && !!f21.p && f21.p.ok === false && f21.p.code === 'store-error' && /cannot be read/.test(String(f21.p.error)) && !/just now/.test(String(f21.p.error))
    && f21.t5.endsWith("(this mail's formatted part could not be read just now; another read may give its link addresses and pictures)") && f21.calls.length === 0
    && f21m.said1.length >= 2 && f21m.said3.length >= 2 && f21j.t1.endsWith("(this mail's formatted part could not be read just now; another read may give its link addresses and pictures)") && f21j.t3.includes('could not be read just now'),
    `㉑ (a) a derive that throws: its own line at each read (never «another read may give»), said ONCE by name («${(f21.said1[0] || '').slice(0, 110)}»); a lasting file error (EACCES): its own line, said once, the picture refused ${f21.p && f21.p.code} «${f21.p && f21.p.error}»; a passing one (EIO): «just now»; ZERO vendor calls (${J(f21.calls)}) — REDs: not remembered (said ${f21m.said1.length} and ${f21m.said3.length} times); said as «just now»`,
    J({ t1: f21.t1.slice(-120), t3: f21.t3.slice(-120), t5: f21.t5.slice(-120), said1: f21.said1, said3: f21.said3 }));
  // ㉒ (b): the held body's keep answered nothing (the account went meanwhile)
  const goneLeg = async (engMod, tag) => {
    const rig = await qrRig(gOldHeld, tag, engMod);
    await bodyGone(rig);
    const put0 = rig.e2.store.attachmentPut;
    rig.e2.store.attachmentPut = async () => null;
    const m0 = rig.e2.store.keptTextCensus().count;
    const a = await agentText(rig);
    rig.e2.store.attachmentPut = put0;
    return { a, memo: rig.e2.store.keptTextCensus().count - m0 };
  };
  const g22 = await goneLeg(ENG, 'old-held-gone'), g22r = await goneLeg(ENG_goneUsed, 'old-held-gone-red');
  ok(g22.a.text.startsWith(OLD_TEXT) && g22.a.text.endsWith(NOT_KEPT_LINE) && !g22.a.text.includes('[image') && g22.memo === 0 && g22r.memo === 1 && g22r.a.text.includes(MARK_QR),
    `㉒ (b) the held body's keep answered nothing (the account went meanwhile): nothing derived («not kept»), no memo entry (${g22.memo}) — RED (the bytes in hand used anyway): derived, ${g22r.memo} memo entry for the dead account`);
  // ㉓ 主开发 r9873 U0 (M8): AN HTML PART THE VENDOR SERVES BY ATTACHMENT ID — never read at ingest, so its text never came from the HTML
  // (the snippet, or the sender's plain part) and the record is never marked as readHtml's: the agent's read says the formatted part is
  // not kept (never the snippet as if whole); once the part is kept (a person's open — planted here on the cache road it lands on), the
  // read gives readHtml's: the snippet REPLACED; a plain part kept as written with the pictures' block after it
  const SNIP23 = 'Parking confirmed for booking 123, scan the code at the gate';   // a snippet that is NOT the formatted part's opening words
  const BYID = { ...QMSG, snippet: SNIP23, payload: { ...QMSG.payload, parts: [{ partId: '0', mimeType: 'text/html', headers: [], body: { attachmentId: 'att-html', size: QHTML.length } }, QMSG.payload.parts[1]] } };
  const PLAIN23 = 'Your parking is confirmed. Scan the code at the gate.';
  const BYID_PLAIN = { ...QMSG, payload: { ...QMSG.payload, mimeType: 'multipart/alternative', parts: [{ partId: '0', mimeType: 'text/plain', headers: [], body: { data: Buffer.from(PLAIN23).toString('base64url'), size: PLAIN23.length } }, { partId: '1', mimeType: 'text/html', headers: [], body: { attachmentId: 'att-html', size: QHTML.length } }] } };
  const PLAIN_ONLY = { ...QMSG, payload: { mimeType: 'text/plain', partId: '', headers: QMSG.payload.headers, body: { data: Buffer.from(PLAIN23).toString('base64url'), size: PLAIN23.length } } };
  const MARK_U0 = "to: header(headers, 'To') || null, ...(textForm ? { textForm } : {}) },";
  const SNIP_U0 = "return (rec && rec.raw && rec.raw.textForm === 1) || stored === old || (stored.length > 0 && old.startsWith(stored)); };";   // r10010 (5): inside the lazy compare now
  ok(verdictOf([MARK_U0, SNIP_U0].every((x) => SRC28.split(x).length === 2)), '㉓ control setup: the mark\'s line and the read\'s snippet rule are present ONCE each in the adapter');
  const gMark2 = MK.load('src/channels/gmail.js', editAnchor(SRC28, MARK_U0, "to: header(headers, 'To') || null, textForm: 2 },", 'src/channels/gmail.js'), 'u0-mark-always-2');
  const gNoSnip = MK.load('src/channels/gmail.js', editAnchor(SRC28, SNIP_U0, 'return stored === old || (stored.length > 0 && old.startsWith(stored)); };', 'src/channels/gmail.js'), 'u0-snippet-kept');
  const rB = gmail.toRecord('gmail', CQ, BYID, {}), rP = gmail.toRecord('gmail', CQ, BYID_PLAIN, {}), rI = gmail.toRecord('gmail', CQ, QMSG, {}), rO = gmail.toRecord('gmail', CQ, PLAIN_ONLY, {});
  const rBred = gMark2.toRecord('gmail', CQ, BYID, {});
  ok(rB.raw.textForm === 1 && rB.text === SNIP23 && gmail.keptTextNeeded(rB) === true && rB.attachments.some((a) => a.id === 'part:0' && a.role === 'body')
    && !('textForm' in rP.raw) && rP.text === PLAIN23 && gmail.keptTextNeeded(rP) === true
    && rI.raw.textForm === 2 && gmail.keptTextNeeded(rI) === false && rO.raw.textForm === 2 && gmail.keptTextNeeded(rO) === false
    && rBred.raw.textForm === 2 && gmail.keptTextNeeded(rBred) === false,
    `㉓ the mark says where the text came from: an HTML part served by attachment id — the snippet «${rB.text}» marked 1, the plain part beside it no mark, both OWED; an HTML part carried inline, and a mail with no formatted part, marked 2 (not owed) — RED (the release's mark on every record): marked ${rBred.raw.textForm}, owed ${gmail.keptTextNeeded(rBred)} — no run would ever owe it`);
  const u0Leg = async (mod, tag, msg, att) => {
    const rig = await qrRig(mod, tag, ENG, { msgs: [msg] });
    const c0 = rig.calls.length;
    const before = await agentText(rig);
    await rig.e2.store.attachmentPut('gmail', CQ, att, { msg: MQ, data: Buffer.from(QHTML), mime: 'text/html' });
    const after = await agentText(rig);
    return { stored: await storedOf(rig), before: before.text, after: after.text, calls: vCalls(rig, c0) };
  };
  const u0 = await u0Leg(gmail, 'u0-byid', BYID, 'part:0'), u0p = await u0Leg(gmail, 'u0-byid-plain', BYID_PLAIN, 'part:1'), u0r = await u0Leg(gNoSnip, 'u0-byid-red', BYID, 'part:0');
  ok(u0.stored && u0.stored.raw && u0.stored.raw.textForm === 1 && u0.before.startsWith(SNIP23) && u0.before.endsWith(NOT_KEPT_LINE)
    && u0.after.includes('Manage booking (https://parking.example/b/123?x=1&y=2)') && u0.after.includes(MARK_QR) && !u0.after.includes('Pictures in the formatted mail:') && !u0.after.endsWith(NOT_KEPT_LINE)
    && u0p.before.startsWith(PLAIN23) && u0p.before.endsWith(NOT_KEPT_LINE) && u0p.after.startsWith(PLAIN23) && u0p.after.includes('Pictures in the formatted mail:') && u0p.after.includes(MARK_QR)
    && u0.calls.length === 0 && u0p.calls.length === 0
    && u0r.after.startsWith(SNIP23) && u0r.after.includes('Pictures in the formatted mail:') && !u0r.after.includes('Manage booking (https://parking.example'),
    `㉓ an AGENT's read of such a mail, through the real engine: before the part is kept «…${u0.before.slice(-60)}» (the snippet said not whole); once kept, the snippet REPLACED by readHtml's (the booking's address, «${MARK_QR}»); the plain part kept with the pictures' block after it; ZERO vendor calls by the reads (${J(u0.calls)}) — RED (a read that keeps the snippet as if it were the sender's text): «${u0r.after.slice(0, 50).replace(/\n/g, ' / ')}…» with the pictures' block, no address`,
    J({ before: u0.before.slice(0, 80), after: u0.after.slice(0, 120), plain: u0p.after.slice(0, 120) }));
  // ㉔ 主开发 r9873 U1 (M1 + the L1 fact): A MAIL STORED WITH NO BODY ROW (before 2.369.197) — an agent's read finds the formatted part the
  // older mails' run kept for it (planted here as the run will land it: the cache, under the reserved name body:<message id>, the
  // plain-or-html fact beside it): «html» — readHtml's text replaces the stored one; «plain» — the stored text stands, the pictures'
  // block after it (even where the stored text equals the formatted part's words: the fact decides, never a compare); nothing kept —
  // nothing said (today's read), and no file of a part opened to learn it (the cache's ledger answers)
  const NOROW = "    parts.attachments.unshift(parts.htmlPart);\n";
  const KNOWN = "        && typeof store.attachmentKnownAsync === 'function' && await store.attachmentKnownAsync(adapterId, convId, keptBodyName(r), String(r.vendorId)));\n";
  const FACT = "  const fromHtml = fact === 'html' ? true : fact === 'plain' ? false : wasHtmlByCompare();\n";   // r10010 (5): the compare runs only when no fact decides
  ok(verdictOf(OLD_SRC.split(NOROW).length === 2 && ESRCK.split(KNOWN).length === 2 && SRC28.split(FACT).length === 2), '㉔ control setup: the body row\'s line (in the release-ingest copy), the read\'s look for a no-row mail\'s kept part (in the engine) and the fact\'s rule (in the adapter) are present ONCE each');
  const gB = MK.load('src/channels/gmail.js', editAnchor(OLD_SRC, NOROW, '', 'src/channels/gmail.js'), 'ingest-before-body-rows');
  const gBnoFact = MK.load('src/channels/gmail.js', editAnchor(editAnchor(OLD_SRC, NOROW, '', 'src/channels/gmail.js'), FACT, '  const fromHtml = wasHtmlByCompare();\n', 'src/channels/gmail.js'), 'ingest-before-body-rows-fact-ignored');
  const ENG_noRowBlind = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, KNOWN, '        && false);\n', 'src/server/channels-engine.js'), 'no-row-part-never-looked-up');
  const B_PLAIN = { ...QMSG, payload: { ...QMSG.payload, mimeType: 'multipart/alternative', parts: [{ partId: '0', mimeType: 'text/plain', headers: [], body: { data: Buffer.from(OLD_TEXT).toString('base64url'), size: OLD_TEXT.length } }, { ...QMSG.payload.parts[0], partId: '2' }, QMSG.payload.parts[1]] } };
  const OMR = require(path.join(REPO, 'src/old-mail-run.js'));   // r10010 (1): the landing's form from its ONE place (never a literal)
  const u1Leg = async (mod, engMod, tag, msg, fact) => {
    const rig = await qrRig(mod, tag, engMod, { msgs: [msg] });
    const s = await storedOf(rig);
    const g0 = rig.e2.store.attachmentGetAsync; let opened = 0;
    rig.e2.store.attachmentGetAsync = async (...a) => { opened++; return g0(...a); };
    const before = await agentText(rig);
    const openedBefore = opened;
    const L = OMR.keptBodyLanding({ vendorId: MQ }, QHTML, fact);
    if (L) await rig.e2.store.attachmentPut('gmail', CQ, L.att, { msg: L.msg, data: L.data, mime: L.mime, textFrom: L.textFrom });
    else await rig.e2.store.attachmentPut('gmail', CQ, OMR.keptBodyName(MQ), { msg: MQ, data: Buffer.from(QHTML), mime: 'text/html', textFrom: fact });   // no fact / an odd one: the landing refuses it; planted raw to prove the read guesses nothing
    const after = await agentText(rig);
    const openedAfter = opened;   // r10010 (3): the POSITIVE CONTROL — the counter that says «no file opened» before does count after the plant
    rig.e2.store.attachmentGetAsync = g0;
    return { s, before: before.text, after: after.text, openedBefore, openedAfter };
  };
  const ADDR = 'Manage booking (https://parking.example/b/123?x=1&y=2)';
  const b1 = await u1Leg(gB, ENG, 'u1-norow-html', QMSG, 'html'), b1r = await u1Leg(gB, ENG_noRowBlind, 'u1-norow-blind', QMSG, 'html');
  const b2 = await u1Leg(gB, ENG, 'u1-norow-plain', B_PLAIN, 'plain'), b2r = await u1Leg(gBnoFact, ENG, 'u1-norow-plain-nofact', B_PLAIN, 'plain');
  ok(b1.s && !b1.s.attachments.some((a) => a && a.role === 'body') && !(b1.s.raw && b1.s.raw.textForm) && gmail.keptTextMaybe(b1.s) === true && gmail.keptTextNeeded(b1.s) === false
    && !b1.before.includes('(this mail') && b1.openedBefore === 0 && b1.after.includes(ADDR) && b1.after.includes(MARK_QR) && !b1.after.includes('(this mail')
    && !b1r.after.includes(ADDR) && !b1r.after.includes('(this mail'),
    `㉔ a mail stored with NO body row (no mark): before anything is kept its read says nothing new and opens no file of a part (${b1.openedBefore}); its part kept under body:<id> with the fact «html» — the agent's read gives the booking's address and «${MARK_QR}» — RED (a read that never looks for the reserved name): still no address`,
    J({ before: b1.before.slice(0, 80), after: b1.after.slice(0, 120) }));
  ok(b2.s && b2.s.text === OLD_TEXT && b2.after.startsWith(OLD_TEXT) && b2.after.includes('Pictures in the formatted mail:') && b2.after.includes(MARK_QR) && !b2.after.includes(ADDR)
    && b2r.after.includes(ADDR),
    `㉔ the fact «plain» decides: a stored plain part equal to the formatted part's own words stands, the pictures' block after it (no link address replaces it) — RED (a copy that ignores the fact, the compare alone): the formatted part's read replaced the sender's plain text («${(b2r.after.match(/Manage booking[^\n]*/) || [''])[0].slice(0, 70)}»)`,
    J({ plain: b2.after.slice(0, 120), red: b2r.after.slice(0, 120) }));
  ok(b1.openedAfter > b1.openedBefore && OMR.keptBodyLanding({ vendorId: MQ }, QHTML, null) === null && OMR.keptBodyName(MQ) === `${OMR.KEPT_BODY_PREFIX}${MQ}`,
    `㉔ r10010 (1) (3): the plant goes through the product's own landing (src/old-mail-run.js — no fact, nothing to land); the opened counter is live: ${b1.openedBefore} before, ${b1.openedAfter} after the plant (its «0» above is no dead counter)`);
  // ㉔b r10010 (2) NO FACT, NO GUESS — a kept part with no fact, or one outside plain/html: the read is today's (the stored text, nothing
  // derived), never the compare of texts — RED: a copy that guesses by the compare (the guard removed): the formatted part's read replaces
  // the sender's plain text
  const NOFACT = "  if (keptTextMaybe(rec) && fact !== 'plain' && fact !== 'html') return { text: stored, rows: [] };\n";
  const gBguess = MK.load('src/channels/gmail.js', editAnchor(editAnchor(OLD_SRC, NOROW, '', 'src/channels/gmail.js'), NOFACT, '', 'src/channels/gmail.js'), 'ingest-before-body-rows-guess');
  const b3 = await u1Leg(gB, ENG, 'u1-norow-nofact', B_PLAIN, null), b3w = await u1Leg(gB, ENG, 'u1-norow-oddfact', B_PLAIN, 'markdown'), b3r = await u1Leg(gBguess, ENG, 'u1-norow-guess', B_PLAIN, null);
  ok(b3.after === b3.before && b3w.after === b3w.before && !b3.after.includes(ADDR) && !b3.after.includes('Pictures in the formatted mail:') && b3r.after.includes(ADDR),
    `㉔b NO FACT, NO GUESS: a kept part with no fact — and one with the fact «markdown» — gives today's read (the stored text, nothing derived) — RED (a copy that guesses by the compare): the formatted part's read replaced the sender's plain text`, J({ nofact: b3.after.slice(0, 80), red: b3r.after.slice(0, 120) }));
  // ㉔c r10010 (3) THE HTML FACT DECIDES — a stored text the compare calls PLAIN (a note not the formatted part's words, nor their start):
  // the fact «html» replaces it with the formatted part's read — RED (the fact ignored, the compare alone): the note stands
  const SNIP_TEXT = 'A short note the sender typed above the booking.';
  const B_SNIP = { ...QMSG, payload: { ...QMSG.payload, mimeType: 'multipart/alternative', parts: [{ partId: '0', mimeType: 'text/plain', headers: [], body: { data: Buffer.from(SNIP_TEXT).toString('base64url'), size: SNIP_TEXT.length } }, { ...QMSG.payload.parts[0], partId: '2' }, QMSG.payload.parts[1]] } };
  const b4 = await u1Leg(gB, ENG, 'u1-norow-snip-html', B_SNIP, 'html'), b4r = await u1Leg(gBnoFact, ENG, 'u1-norow-snip-factless', B_SNIP, 'html');
  ok(b4.s && b4.s.text === SNIP_TEXT && b4.after.includes(ADDR) && !b4.after.startsWith(SNIP_TEXT) && !b4r.after.includes(ADDR) && b4r.after.startsWith(SNIP_TEXT),
    `㉔c the fact «html» decides where the compare says plain: the sender's note is replaced by the formatted part's read (the booking's address) — RED (the fact ignored): the note stands`, J({ html: b4.after.slice(0, 80), red: b4r.after.slice(0, 80) }));
  // ㉔d r10010 (5) THE MEMO's MARK CARRIES THE FACT — the same bytes kept again with the other fact are derived anew — RED (a mark
  // without the fact): the first fact's text served again
  const SIGF = "      return hit && hit.file ? { file: hit.file, sig: `${hit.file}#${(hit.meta && hit.meta.bytes) || ''}#${(hit.meta && hit.meta.textFrom) || ''}`, textFrom:";
  const ENG_sigNoFact = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, SIGF, "      return hit && hit.file ? { file: hit.file, sig: `${hit.file}#${(hit.meta && hit.meta.bytes) || ''}`, textFrom:", 'src/server/channels-engine.js'), 'memo-mark-without-fact');
  const factMemoLeg = async (engMod, tag) => {
    const rig = await qrRig(gB, tag, engMod, { msgs: [B_PLAIN] });
    const put = async (fact) => { const L = OMR.keptBodyLanding({ vendorId: MQ }, QHTML, fact); await rig.e2.store.attachmentPut('gmail', CQ, L.att, { msg: L.msg, data: L.data, mime: L.mime, textFrom: L.textFrom }); };
    await put('html'); const a = await agentText(rig);
    await put('plain'); const b = await agentText(rig);
    return { a: a.text, b: b.text };
  };
  const m1 = await factMemoLeg(ENG, 'u1-memo-fact'), m1r = await factMemoLeg(ENG_sigNoFact, 'u1-memo-nofact');
  ok(m1.a.includes(ADDR) && !m1.b.includes(ADDR) && m1.b.startsWith(OLD_TEXT) && m1r.b.includes(ADDR),
    `㉔d the memo's mark carries the fact: the same bytes kept again as «plain» read as the plain part (no booking address) — RED (a mark without the fact): the «html» text served again`, J({ a: m1.a.slice(0, 60), b: m1.b.slice(0, 60), red: m1r.b.slice(0, 60) }));
  // ㉔e r10010 (5) THE BARE WALK ONLY WHEN NO FACT DECIDES — counted in a copy (a counter on the walk); RED: a copy that walks always
  const BARE = '  const wasHtmlByCompare = () => { const old = readHtml(html, { bare: true, max: MAX_TEXT }).text;';
  const COUNTED = BARE.replace('{ const old', '{ globalThis.__u2BareWalks = (globalThis.__u2BareWalks || 0) + 1; const old');
  const gCount = MK.load('src/channels/gmail.js', editAnchor(SRC28, BARE, COUNTED, 'src/channels/gmail.js'), 'bare-walk-counted');
  const gEager = MK.load('src/channels/gmail.js', editAnchor(editAnchor(SRC28, BARE, COUNTED, 'src/channels/gmail.js'), FACT, "  const eager = wasHtmlByCompare();\n  const fromHtml = fact === 'html' ? true : fact === 'plain' ? false : eager;\n", 'src/channels/gmail.js'), 'bare-walk-eager');
  const walks = (g) => {
    globalThis.__u2BareWalks = 0;
    const recX = { vendorId: 'mX', text: OLD_TEXT, attachments: [] };
    g.textFromBody(QHTML, recX, 'html'); g.textFromBody(QHTML, recX, 'plain');
    const withFact = globalThis.__u2BareWalks;
    g.textFromBody(QHTML, { ...recX, attachments: [{ id: 'part:2', role: 'body', name: 'message.html' }] }, null);   // a body row's mail, no fact: the compare is its rule
    return { withFact, noFact: globalThis.__u2BareWalks - withFact };
  };
  const w1 = walks(gCount), w1r = walks(gEager);
  delete globalThis.__u2BareWalks;
  ok(w1.withFact === 0 && w1.noFact === 1 && w1r.withFact === 2, `㉔e the bare walk (the old ingest's text, a second parse of up to 2 MiB) runs only when no fact decides: ${w1.withFact} walks for two reads with a fact, ${w1.noFact} for one without — RED (a copy that walks always): ${w1r.withFact}`, J({ w1, w1r }));
  // ㉕ U3c unit A (主开发 r11120 A1 / A2): THE PERSON's WINDOW DRAWS A KEPT BODY — the mail stored with NO body row (the release-ingest
  // copy), its formatted part landed through the run's own landing. The PAGE the window reads (the messages route's two engine calls:
  // messagesAsync, then keptStates) carries ONE body row {body:<id>, role body, text/html, kept} FIRST, and the frame's own pick
  // (src/mail-frame.js bodyAttachmentOf) takes it; the person's open of it serves the KEPT bytes from the cache, ZERO vendor calls; those
  // bytes through the frame's own sanitizer (the one renderer): the markup kept, the script gone, the remote pictures blocked (Show
  // pictures), the javascript link dropped. Before the part is kept: no row (today's page), and the open of the reserved name is not
  // found with ZERO calls and NO read of the conversation's tail (never the vendor road). A mail with a LIVE body row gains nothing. The
  // stored record untouched; an agent's copy never carries the row. REDs: a copy with no derived row (the page as before — the frame is
  // never asked); a copy without the reserved name's guard (the open reads the conversation's tail on its way to the vendor's verdict)
  {
    const MFR = require(path.join(REPO, 'src/mail-frame.js'));
    const KHTML = editAnchor(QHTML, '<p>Your parking is confirmed.</p>', '<script>parent.__kept = 1</script><p><b>Your parking</b> is confirmed.</p>', 'the kept body');
    const ROWS_AT = "    const records = await keptBodyRows(rec, adapterId, convId, records0);   // U3c unit A (r11120 A1): an old mail's kept body, the window's one frame\n";
    const GUARD = "    if (OldMailRun.isKeptBodyName(String(attId)) && (() => { const e0 = adapterFor(rec); return !!(e0 && e0.adapter && typeof e0.adapter.keptTextMaybe === 'function'); })()) return { ok: false, code: 'not-found', error: 'that mail\\'s full text is not kept on this hub' };\n";
    const GUARD_ALL = "    if (OldMailRun.isKeptBodyName(String(attId))) return { ok: false, code: 'not-found', error: 'that mail\\'s full text is not kept on this hub' };\n";   // r11190 U3's red: the guard for EVERY adapter
    ok(verdictOf(ESRCK.split(ROWS_AT).length === 2 && ESRCK.split(GUARD).length === 2), '㉕ control setup: the page\'s kept body rows and the reserved name\'s guard are present ONCE each in the engine');
    const ENG_noRows = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, ROWS_AT, '    const records = records0;\n', 'src/server/channels-engine.js'), 'no-kept-body-row');
    const ENG_noGuard = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, GUARD, '', 'src/server/channels-engine.js'), 'reserved-name-unguarded');
    const BODY = OMR.keptBodyName(MQ);
    const page = async (rig) => { const recs = await rig.e2.messagesAsync('gmail', CQ, { limit: 50 }); return (await rig.e2.keptStates('gmail', CQ, recs)).find((x) => x && x.vendorId === MQ) || null; };
    const open = async (rig) => {
      const c0 = rig.calls.length, t0 = rig.e2.store.readTail; let tails = 0;
      rig.e2.store.readTail = (...a) => { tails++; return t0(...a); };
      try { const r = await rig.e2.attachment('gmail', CQ, BODY, { msg: MQ }); return { r, tails, calls: vCalls(rig, c0) }; } finally { rig.e2.store.readTail = t0; }
    };
    const leg = async (engMod, tag, ingest = gB) => {
      const rig = await qrRig(ingest, tag, engMod, { msgs: [QMSG] });
      const before = await page(rig), openBefore = await open(rig);
      const L = OMR.keptBodyLanding({ vendorId: MQ }, KHTML, 'html');
      await rig.e2.store.attachmentPut('gmail', CQ, L.att, { msg: L.msg, data: L.data, mime: L.mime, textFrom: L.textFrom });
      const c0 = rig.calls.length;
      const after = await page(rig), openAfter = await open(rig), ag = await agentText(rig);
      return { before, openBefore, after, openAfter, agent: ag.rc, stored: await storedOf(rig), pageCalls: vCalls(rig, c0) };
    };
    const k1 = await leg(ENG, 'u3ca-kept'), k1r = await leg(ENG_noRows, 'u3ca-no-row'), k1g = await leg(ENG_noGuard, 'u3ca-unguarded'), k1l = await leg(ENG, 'u3ca-live', gmail);
    const bodyRows = (x) => (x && Array.isArray(x.attachments) ? x.attachments.filter((a) => a && a.role === 'body') : []);
    const row = bodyRows(k1.after)[0] || null, pick = k1.after ? MFR.bodyAttachmentOf(k1.after) : null;
    const served = k1.openAfter.r && k1.openAfter.r.ok && k1.openAfter.r.file ? fs.readFileSync(k1.openAfter.r.file, 'utf8') : null;
    const clean = served == null ? null : MFR.sanitizeMailHtml(served, { pictures: false, cid: {} });
    ok(!!k1.before && bodyRows(k1.before).length === 0 && k1.openBefore.r.ok === false && k1.openBefore.r.code === 'not-found' && k1.openBefore.calls.length === 0 && k1.openBefore.tails === 0
      && bodyRows(k1.after).length === 1 && k1.after.attachments[0] === row && J(row) === J({ id: BODY, role: 'body', mime: 'text/html', kept: true }) && pick === row
      && !bodyRows(k1.stored).length && !(k1.agent && Array.isArray(k1.agent.attachments) && k1.agent.attachments.some((a) => a && String(a.id).startsWith(OMR.KEPT_BODY_PREFIX)))
      && !bodyRows(k1r.after).length && !(k1r.after && MFR.bodyAttachmentOf(k1r.after)),
      `㉕ A1 the PAGE of a mail stored with no body row: nothing kept — no body row (today's page); its part kept — ONE body row first, ${J(row)}, the frame's own pick (bodyAttachmentOf); the stored record keeps none, the agent's copy carries none — RED (a copy with no derived row): the page as before, no body for the frame (${bodyRows(k1r.after).length} rows)`,
      J({ before: k1.before && k1.before.attachments, after: k1.after && k1.after.attachments, red: k1r.after && k1r.after.attachments }));
    ok(served === KHTML && k1.openAfter.calls.length === 0 && k1.pageCalls.length === 0 && !!clean && clean.ok === true && clean.html.includes('<b>Your parking</b>') && !/<script|__kept|javascript:/i.test(clean.html)
      && clean.blockedImages >= 2 && !clean.html.includes('https://pictures.example/qr/123.png') && clean.html.includes('https://parking.example/b/123'),
      `㉕ A1 the person's open of that row serves the KEPT bytes (${served == null ? 'none' : served.length + ' bytes'}, the same as landed) with ZERO vendor calls (the page's reads none either); through the frame's ONE sanitizer: the markup kept («<b>Your parking</b>»), the script and the javascript link gone, ${clean ? clean.blockedImages : '?'} remote pictures blocked until Show pictures, the booking's link kept`,
      J({ open: k1.openAfter.r && { ok: k1.openAfter.r.ok, code: k1.openAfter.r.code }, calls: k1.openAfter.calls, clean: clean && { blocked: clean.blockedImages, head: clean.html.slice(0, 160) } }));
    // ㉕b r11190 U3: THE GUARD ONLY FOR AN ADAPTER THAT KEEPS TEXTS — an adapter with no keptTextMaybe (another vendor's peer may name a
    // file «body:x» of its own): that file goes the road of any file (one read of its message) — RED: the guard for every adapter (not
    // found, nothing asked)
    const ENG_guardAll = MK.load('src/server/channels-engine.js', editAnchor(ESRCK, GUARD, GUARD_ALL, 'src/server/channels-engine.js'), 'reserved-name-every-adapter');
    const noKeep = { ...gmail, create: (record, deps) => { const impl = gmail.create(record, deps); impl.keptTextMaybe = undefined; return impl; } };   // the SAME instance, its keptTextMaybe gone (a spread could drop what is not its own)
    noKeep.adapter = noKeep;   // the rig registers `mod.adapter`: this module, never the original it was spread from
    const peerLeg = async (engMod, tag) => {
      const rig = await qrRig(noKeep, tag, engMod, { msgs: [QMSG] });
      const peer = { ...await storedOf(rig), vendorId: 'm-peer', attachments: [{ id: 'body:x', name: 'peer.bin', bytes: 9, mime: 'application/octet-stream' }] };
      await rig.e2.store.appendRecords('gmail', CQ, [peer]);
      const c0 = rig.calls.length;
      const r = await rig.e2.attachment('gmail', CQ, 'body:x', { msg: 'm-peer' });
      return { r: { ok: r.ok, code: r.code, error: r.error }, calls: vCalls(rig, c0) };
    };
    const p1 = await peerLeg(ENG, 'u3ca-peer'), p1r = await peerLeg(ENG_guardAll, 'u3ca-peer-red');
    ok(p1.calls.length >= 1 && !/full text is not kept/.test(String(p1.r.error || '')) && p1r.calls.length === 0 && /full text is not kept/.test(String(p1r.r.error || '')),
      `㉕b the reserved name's guard only where the adapter KEEPS texts: an adapter that keeps none opens a peer's «body:x» like any file (${p1.calls.length} vendor read(s): ${J(p1.calls)}) — RED (the guard for every adapter): «${p1r.r.error}», nothing asked`, J({ p1, p1r }));
    ok(k1g.openBefore.r.ok === false && k1g.openBefore.calls.length === 0 && k1g.openBefore.tails >= 1 && k1.openBefore.tails === 0
      && bodyRows(k1l.after).length === 1 && !bodyRows(k1l.after)[0].kept && String(bodyRows(k1l.after)[0].id) !== BODY,
      `㉕ the reserved name is served from the cache ALONE: not kept is not found at the cache (${k1.openBefore.tails} reads of the conversation's tail) — RED (no guard): the open went on toward the vendor's road (${k1g.openBefore.tails} tail read(s)); a mail with a LIVE body row keeps its one live row («${bodyRows(k1l.after)[0] && bodyRows(k1l.after)[0].id}»), even with a part kept under its reserved name`,
      J({ unguarded: k1g.openBefore, live: k1l.after && k1l.after.attachments }));
  }
  for (const x of copiesCensus(MK.files, MK.dir, REPO, { minCopies: 4, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  for (const x of copiesCensus(M28.files, M28.dir, REPO, { minCopies: 4, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  for (const x of copiesCensus(ME28.files, ME28.dir, REPO, { minCopies: 1, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  for (const e of RIGS28) { try { e.stop(); } catch {} }
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e}`);
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
