#!/usr/bin/env node
// design 005 §2.B (B-fd1f) — AN AGENT'S PROPOSAL CARRIES FILES, BOUND TO THE APPROVAL. The CLI reads the files and sends
// their bytes IN the proposal; the server bounds them, names them, sniffs and hashes them, writes them under
// outbox-files/<proposal>/<n> only once every refusal is past; the card's digest covers name + size + sha256; the send
// re-hashes and hands the adapter THOSE bytes (a changed file = `attachment-changed`, nothing sent); an unsent end takes
// the files at once, a sent one 7 days later. Owner Q2 = NO: an agent's attachment follows channels.guardAttachmentsReview
// and the channel's policy (no always-approve override). Every rule has a patched-copy control: scripts/test-channel-attach-send-reds.mjs (the legs of both: scripts/channel-attach-world.mjs).
//   ① PURE: bounds, the name rule, sniffType, the mismatch chip, attachVerdict, the digest, decideOutbound (Q2), the receipt
//   ② engine: propose → approve → send through a scripted adapter that records the bytes it was handed
//   ③ retention: reject / expire / the 7-day sweep / an orphan / a stale stage / a pruned record
//   ④ the owner-only file route (nosniff, sandbox, inline only for the four sniffed rasters)
//   ⑤ the registry row; ⑥ Gmail multipart parsed back + the upload form; ⑦ the CLI; ⑧ censuses; ⑨ the controls (the red copies' suite)
//   ⑩ verify r1: the owner's edit (C1), the card re-hashes (C2), agent bearers 403 (C3), the held bound (C4), a lone surrogate (C10),
//     the CLI reads through one descriptor (D4), V10 pinned three ways — each with its patched-copy control
//   ⑪ lane lark-upload-preflight; ⑫ B-574d: the files are written off the loop, and who may send is asked behind that write
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { engineSource } from './channels-engine-src.mjs';   // lane dc-channels-seams: the engine + its three family files as one text
import { verdictOf, gateOf } from './lib/check.mjs';
import { require, REPO, pass, ok, P, CH, GM, CC0, STORE, SRC, ROOT, quiet, PNG, pureLegs, clock, now, sendWorld, rig, engineLegs, retentionLegs, awayLegs, goes, routeLegs, registryLegs, gmailLegs, cliLegs, r1PureLegs, r1EngineLegs, r1CliLeg, BLOCKED, lupRig, lupLegs, judged, fail } from './channel-attach-world.mjs';

// ═══ ① PURE ═══════════════════════════════════════════════════════════════
console.log('① PURE: bounds, names, types, the row, the digest, the decision, the receipt');
for (const [n, p, d] of pureLegs(P)) ok(verdictOf(p), n, d);

// ═══ ② the engine ═══════════════════════════════════════════════════════════
console.log('② the engine: propose → approve → send, the bytes the person saw');
const R1 = await rig('main');
const E1 = await engineLegs(R1);
for (const [n, p, d] of E1.legs) ok(verdictOf(p), n, d);

// ═══ ③ retention ═══════════════════════════════════════════════════════════
console.log('③ retention: an unsent end at once, a sent one after 7 days, orphans, stages, a pruned record');
for (const [n, p, d] of await retentionLegs(R1, E1.ids)) ok(verdictOf(p), n, d);
{
  const dir = path.join(ROOT, 'prune');
  const st = STORE.createChannelStore({ dir, now: () => clock, log: quiet });
  const ids = [];
  await st.outbox.update((ob) => { for (let i = 0; i < STORE.OUTBOX_KEEP + 1; i++) { const id = st.outbox.nextId(); ids.push(id); ob.proposals[id] = { id, state: 'withdrawn', at: i, updatedAt: i, attachments: [] }; } });
  ok(!st.outbox.snapshot().proposals[ids[0]], 'FIXTURE: one past OUTBOX_KEEP is pruned');
  const id = st.outbox.nextId();
  fs.mkdirSync(path.join(st.dir, 'outbox-files', ids[1]), { recursive: true });
  await st.outbox.update((ob) => { ob.proposals[id] = { id, state: 'proposed', at: clock, updatedAt: clock }; });
  // the folder goes OFF the hub's loop (B-574d) and the update's own promise is the record's write, not the removal: what is judged is that it
  // goes, waited for with an end (主开发 r17704: the hosted runner once looked first)
  ok(verdictOf(await goes(path.join(st.dir, 'outbox-files', ids[1]), 10000)), 'a PRUNED record takes its folder with it');
  st.close();
}

// ═══ ④ the owner-only file route ═══════════════════════════════════════════
console.log('④ the owner\'s file route');
for (const [n, p, d] of await routeLegs(R1)) ok(verdictOf(p), n, d);

// ═══ ⑤ the registry row ═══════════════════════════════════════════════════
console.log('⑤ the registry: the row validated at registration; an undeclared row refuses attachments by name');
for (const [n, p, d] of registryLegs(CH)) ok(verdictOf(p), n, d);
{
  const reg = CH.createChannelRegistry();
  const { mod } = sendWorld('bare', { row: null });
  reg.register(mod);
  const ad = reg.create('bare', { id: 'bare', kind: 'bare' }, { now });
  let e1 = null, e2 = null;
  try { await ad.send('c', { text: 'x', attachments: [{ name: 'a', data: PNG }] }); } catch (e) { e1 = e; }
  try { await ad.compose({ to: ['a@x.com'], text: 'x', attachments: [{ name: 'a', data: PNG }] }); } catch (e) { e2 = e; }
  ok(gateOf(e1) && e1.code === 'not-supported' && gateOf(e2) && e2.code === 'not-supported', 'an adapter without the row handed attachments: send and compose throw not-supported (the module never runs)', JSON.stringify([e1 && e1.message, e2 && e2.message]));
  ok(gateOf(GM.caps.sendAttachments) && GM.caps.sendAttachments.maxCount === 10 && gateOf(['lark.js', 'slack.js'].every((f) => { const r = require(path.join(REPO, 'src/channels', f)).caps; return r.sendAttachments && r.sendAttachments.maxCount === 10 && r.sendAttachments.maxTotalBytes === 25e6 && r.sendAttachments.withText === true && r.sendAttachmentsWhy === null; })) && !require(path.join(REPO, 'src/channels/agents.js')).caps.sendAttachments, 'the rows: Gmail 10 files / 25 MB with text; Lark and Slack the same bounds (lane channel-send-files: sent in parts — test-channel-send-files); the Agents adapter none');
}

// ═══ ⑥ Gmail ═══════════════════════════════════════════════════════════════
console.log('⑥ Gmail: one multipart/mixed message, parsed back');
for (const [n, p, d] of gmailLegs(GM.buildMime)) ok(verdictOf(p), n, d);
{
  const small = GM.rawRequest('/drafts', 'abc', { draft: true, threadId: 't1' });
  const plain = GM.rawRequest('/messages/send', 'abc');
  const bigRaw = Buffer.alloc(GM.JSON_RAW_MAX).toString('base64url');
  const big = GM.rawRequest('/drafts', bigRaw, { draft: true, threadId: 't1' });
  const bigSend = GM.rawRequest('/messages/send', bigRaw);
  const body = big[1].raw ? big[1].raw.body.toString('latin1') : '';
  ok(small[0] === '/drafts' && small[1].json.message.raw === 'abc' && small[1].json.message.threadId === 't1' && plain[0] === '/messages/send' && plain[1].json.raw === 'abc' && !plain[1].json.message, 'a message under JSON_RAW_MAX keeps the JSON form: a draft {message: {threadId, raw}}, a send {raw} (as before)', JSON.stringify([small, plain]));
  ok(bigSend[0] === '/messages/send?uploadType=multipart' && verdictOf(bigSend[1].raw.body.toString('latin1').includes('\r\n\r\n{}\r\n')), 'a new message past it uploads with empty metadata');
  ok(big[0] === '/drafts?uploadType=multipart' && big[1].upload === true && gateOf(/^multipart\/related; boundary=/.test(big[1].raw.type)) && gateOf(body.includes('{"message":{"threadId":"t1"}}')) && gateOf(body.includes('Content-Type: message/rfc822')) && big[1].raw.body.length > Buffer.from(bigRaw, 'base64url').length, 'past it: the upload form — JSON metadata (the thread) + the message/rfc822 bytes, on the upload path');
  ok(GM.unitsFor('/drafts?uploadType=multipart', 'POST') === 10 && GM.unitsFor('/messages/send?uploadType=multipart', 'POST') === 100 && gateOf(GM.UPLOAD_API.startsWith('https://gmail.googleapis.com/')) && verdictOf(GM.EGRESS.includes('gmail.googleapis.com')), 'the upload form is metered like the JSON one and goes to a declared host');
}

// ═══ ⑦ the CLI ═════════════════════════════════════════════════════════════
console.log('⑦ the CLI: --attach reads here, checks first, sends the bytes');
for (const [n, p, d] of await cliLegs(path.join(REPO, 'data/bin/vibespace-channels'))) ok(verdictOf(p), n, d);

// ═══ ⑧ censuses ════════════════════════════════════════════════════════════
console.log('⑧ censuses: no agent route serves an outbox file; the server opens no path an agent names');
{
  const AR = SRC('src/agent-routes.js');
  ok(!/outboxAttachment|outbox-files|outbox\/:id\/attachment/.test(AR), 'V8: src/agent-routes.js reaches no outbox file (only the owner route in src/routes/channels.js does)');
  const OFS = SRC('src/channel-outbox-files.js');
  const fsCalls = [...OFS.matchAll(/fs(?:\.promises)?\.(\w+)\(([^)]*)\)/g)].map((m) => [m[1], m[2]]);
  const named = fsCalls.filter(([, arg]) => /name/i.test(arg));
  ok(fsCalls.length >= 8 && !named.length, `V10: every fs call in src/channel-outbox-files.js takes a path built from the proposal id + index (${fsCalls.length} calls, none from a name)`, JSON.stringify(named));
  const ENGS = engineSource(REPO);
  const near = ENGS.split('\n').filter((l) => /attachments/.test(l) && /fs\.(read|open|stat|createReadStream)/.test(l));
  ok(!near.length, 'V10: the engine opens no file on an attachment line (bytes come IN the proposal; files go through OF)', near.join('\n'));
}

// ═══ ⑩ verify r1 ═══════════════════════════════════════════════════════════
console.log('⑩ verify r1: the owner\'s edit, the card\'s bytes, agent tokens, the held bound, broken names, the CLI\'s read, the V10 census');
for (const [n, p, d] of r1PureLegs(P)) ok(verdictOf(p), n, d);
for (const [n, p, d] of await r1EngineLegs(R1)) ok(verdictOf(p), n, d);
for (const [n, p, d] of await r1CliLeg(path.join(REPO, 'data/bin/vibespace-channels'))) ok(verdictOf(p), n, d);
// V10, pinned three ways: the outbox-files module's every fs path, the agent's two doors, the engine's attachment functions
const fsFirstArgs = (src) => [...src.matchAll(/\bfs(?:\.promises)?\.(\w+)\(/g)].map((m) => { let i = m.index + m[0].length, d = 0, s = ''; for (; i < src.length; i++) { const ch = src[i]; if ((ch === ',' || ch === ')') && d === 0) break; if ('([{'.includes(ch)) d++; if (')]}'.includes(ch)) d--; s += ch; } return `${m[1]}(${s.trim()})`; });
const OF_PATHS = ['rm(dir)', 'mkdir(filesRoot(root))', "mkdtemp(path.join(filesRoot(root), '.stage-'))", 'writeFile(path.join(dir, String(f.n)))', 'rename(dir)', 'stat(f)', 'readFile(f)', 'readdir(filesRoot(root))', 'stat(full)'];
const ofOdd = (src) => fsFirstArgs(src).filter((x) => !OF_PATHS.includes(x));
const doorOf = (src, route) => { const a = src.indexOf(`app.post('${route}'`); if (a < 0) return null; const b = src.indexOf('\napp.', a + 10); return src.slice(a, b < 0 ? undefined : b); };
const doorsReading = (src) => ['/api/agent/channels/reply', '/api/agent/channels/compose'].filter((r) => { const d = doorOf(src, r); return d === null || /\bfs\.|readFile|createReadStream|openSync|require\('fs'\)/.test(d); });
const engReading = (src) => ['attachPrepare', 'outboxAttachment', 'filesSweep'].filter((n) => { const a = src.indexOf(`function ${n}(`); if (a < 0) return true; return /\bfs\.|readFile|createReadStream/.test(src.slice(a, src.indexOf('\n  }\n', a))); });
{
  const OFS = SRC('src/channel-outbox-files.js'), ARS = SRC('src/agent-routes.js'), ENS = engineSource(REPO);
  ok(!ofOdd(OFS).length && fsFirstArgs(OFS).length >= 9, 'V10: every fs call in src/channel-outbox-files.js takes a PINNED path (the channels dir + the proposal id + the index) — a new one is red until reviewed', JSON.stringify(ofOdd(OFS)));
  ok(!doorsReading(ARS).length, 'V10: the agent\'s reply / compose doors read no file — the bytes come IN the body', JSON.stringify(doorsReading(ARS)));
  ok(!engReading(ENS).length, 'V10: the engine\'s attachPrepare / outboxAttachment / filesSweep touch the disk only through src/channel-outbox-files.js', JSON.stringify(engReading(ENS)));
  const anchor = (src, from, tag) => { if (!src.includes(from)) throw new Error(`r1 control ${tag}: anchor missing`); return src.replace(from, (m) => m); };
  anchor(OFS, "const data = Buffer.from(String(a.data), 'base64');", 'of');
  ok(ofOdd(OFS.replace("const data = Buffer.from(String(a.data), 'base64');", "const data = a.path ? fs.readFileSync(String(a.path)) : Buffer.from(String(a.data), 'base64');")).length === 1, 'control: an outbox-files module that reads a path the proposal names is red');
  const rd = "app.post('/api/agent/channels/reply', async (req, res) => {\n";
  anchor(ARS, rd, 'door');
  ok(verdictOf(doorsReading(ARS.replace(rd, `${rd}  const peek = require('fs').readFileSync(String((req.body || {}).path));\n`)).includes('/api/agent/channels/reply')), 'control: a reply door that opens a path from the body is red');
  const ap = '  function attachPrepare(rec, proposal, ctx = null, cc = null) {\n';
  anchor(ENS, ap, 'eng');
  ok(verdictOf(engReading(ENS.replace(ap, `${ap}    const extra = fs.readFileSync(String(proposal.path));\n`)).includes('attachPrepare')), 'control: an attachPrepare that opens a named path is red');
}
// ═══ ⑪ lane lark-upload-preflight ═══════════════════════════════════════════
// userW inc-muxsy69b-mjg1 (MEASURED 2026-10-07, a fleet pod on 2.369.226): a Lark proposal carried ONE .md; the owner saw
// the chip and approved; the text landed, the file was refused 99991679 (the token lacked im:resource:upload / im:resource)
// and the owner was told nothing. Fixtures: the measured shape (a files row that cannot send), a Lark-shaped account WITH
// the upload scope (lands, no warning), a mail-shaped account (multipart, no files row) as the control.
console.log('⑪ lane lark-upload-preflight: a file the account cannot carry is said BEFORE the approve; a partial send reaches the owner');
{
  const RL = await lupRig('lup');
  for (const [n, p, d] of await lupLegs(RL)) ok(verdictOf(p), n, d);
  ok(CC0.offers({ sendAttachments: { maxCount: 1 } }, { read: 'yes', sendAs: ['user'], at: Date.now(), files: BLOCKED }, 'send-attachment').why === 'attachments-not-sendable', 'the send-attachment offer: a files row that cannot send ⇒ attachments-not-sendable');
}
// ═══ ⑫ B-574d: the files are written off the loop ═══════════════════════════
// One propose may carry 25 MB. They are written off the loop, so the hub answers others meanwhile, and what decides who may send can change
// while the write runs: each leg holds that write, changes ONE thing, lets the write go and reads what became of the proposal.
console.log('⑫ B-574d: the files are written off the loop; who may send is asked behind that write; a refused one leaves nothing');
{
  for (const [n, p, d] of [...await judged('off-loop', {}, /^O/), ...await judged('off-loop-seen', { audience: true }, /^A/)]) ok(verdictOf(p), n, d);
}
// ═══ ⑬ row B-e5ba: the drive with the data folder is away ═══════════════════
console.log('⑬ row B-e5ba (主开发 r18763): the drive with the data folder does not answer: the minute\'s look at this folder holds nobody, and what its late answer removes is judged by what stands then');
for (const [n, p, d] of await awayLegs(await rig('away', { bare: true }))) ok(verdictOf(p), n, d);
R1.server.close();
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
