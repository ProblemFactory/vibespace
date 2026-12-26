#!/usr/bin/env node
// design 005 §2.B (B-fd1f) — AN AGENT'S PROPOSAL CARRIES FILES, BOUND TO THE APPROVAL. The CLI reads the files and sends
// their bytes IN the proposal; the server bounds them, names them, sniffs and hashes them, writes them under
// outbox-files/<proposal>/<n> only once every refusal is past; the card's digest covers name + size + sha256; the send
// re-hashes and hands the adapter THOSE bytes (a changed file = `attachment-changed`, nothing sent); an unsent end takes
// the files at once, a sent one 7 days later. Owner Q2 = NO: an agent's attachment follows channels.guardAttachmentsReview
// and the channel's policy (no always-approve override). Every new rule has a patched-copy control (⑦).
//   ① PURE: bounds, the name rule, sniffType, the mismatch chip, attachVerdict, the digest, decideOutbound (Q2), the receipt
//   ② engine: propose → approve → send through a scripted adapter that records the bytes it was handed
//   ③ retention: reject / expire / the 7-day sweep / an orphan / a stale stage / a pruned record
//   ④ the owner-only file route (nosniff, sandbox, inline only for the four sniffed rasters)
//   ⑤ the registry row; ⑥ Gmail multipart parsed back + the upload form; ⑦ the CLI; ⑧ censuses; ⑨ controls
//   ⑩ verify r1: the owner's edit (C1), the card re-hashes (C2), agent bearers 403 (C3), the held bound (C4), a lone surrogate (C10),
//     the CLI reads through one descriptor (D4), V10 pinned three ways — each with its patched-copy control
//   ⑪ lane lark-upload-preflight; ⑫ B-574d: the files are written off the loop, and who may send is asked behind that write
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync, spawn } from 'node:child_process';
import http from 'node:http';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';   // lane dc-channels-seams: the engine + its three family files as one text
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
const P = require(path.join(REPO, 'src/channel-policy.js'));
const OF = require(path.join(REPO, 'src/channel-outbox-files.js'));
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const GM = require(path.join(REPO, 'src/channels/gmail.js'));
const CC0 = require(path.join(REPO, 'src/channel-caps.js'));
const STORE = require(path.join(REPO, 'src/channel-store.js'));
const express = require('express');
const SRC = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
const ROOT = scratch('chan-attach-send');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('chan-attach-send', REPO);
const quiet = { log() {}, warn() {}, error() {} };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const b64 = (b) => Buffer.from(b).toString('base64');
const PNG = fake.fixturePng('attach-1');
const ZIP = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('zip body')]);
const HTML = Buffer.from('  <!DOCTYPE html><script>alert(1)</script>');

// ═══ ① PURE ═══════════════════════════════════════════════════════════════
console.log('① PURE: bounds, names, types, the row, the digest, the decision, the receipt');
function pureLegs(Pm, tag = '') {
  const r = [];
  const vp = (attachments) => Pm.validateProposal({ text: 'hi', attachments });
  const v11 = vp(Array.from({ length: 11 }, (_, i) => ({ name: `f${i}.txt`, data: b64('x') })));
  r.push(['eleven files ⇒ attachment-count', !v11.ok && v11.why === 'attachment-count', JSON.stringify(v11)]);
  const big = 'A'.repeat(12e6);   // 9 MB each decoded
  const v26 = vp([{ name: 'a.bin', data: big }, { name: 'b.bin', data: big }, { name: 'c.bin', data: big }]);
  r.push(['27 MB together ⇒ attachment-too-large', !v26.ok && v26.why === 'attachment-too-large', JSON.stringify(v26).slice(0, 200)]);
  const v0 = vp([{ name: 'empty.txt', data: '' }]);
  r.push(['a 0-byte file ⇒ attachment-empty', !v0.ok && v0.why === 'attachment-empty', JSON.stringify(v0)]);
  const vOld = vp([{ name: 'a.pdf', bytes: 10 }]);
  r.push(['the old names-only shape {name, bytes} ⇒ attachment-data (no bytes, nothing to send)', !vOld.ok && vOld.why === 'attachment-data', JSON.stringify(vOld)]);
  const vBad = vp([{ name: 'a.pdf', data: 'not base64!' }]);
  r.push(['data that is not base64 ⇒ attachment-data', !vBad.ok && vBad.why === 'attachment-data', JSON.stringify(vBad)]);
  for (const [name, why] of [['../x', 'a path'], ['a/b.txt', 'a separator'], ['a\\b.txt', 'a backslash'], ['x\r\nBcc: e@x.com', 'CR/LF'], [`cod${String.fromCodePoint(0x202e)}fdp.exe`, 'an RTL override'], [`a${String.fromCodePoint(0x200b)}.png`, 'a zero-width space'], ['a\nb.png', 'a line feed'], ['a\tb.png', 'a tab'], ['x'.repeat(201), 'past 200 characters'], [' a.png', 'an edge space'], ['..', 'a parent']]) {
    const v = vp([{ name, data: b64('x') }]);
    r.push([`a name with ${why} ⇒ attachment-name, refused (never cleaned)`, !v.ok && v.why === 'attachment-name', JSON.stringify(v).slice(0, 200)]);
  }
  const good = vp([{ name: '报告 v2.pdf', data: b64(ZIP) }, { name: 'shot.png', data: b64(PNG) }]);
  r.push(['a CJK name with a space and two files ⇒ accepted, sizes counted from the base64', good.ok && good.proposal.attachments.length === 2 && good.proposal.attachments[1].bytes === PNG.length, JSON.stringify(good).slice(0, 200)]);
  const sn = (b) => { const t = Pm.sniffType(b); return `${t.kind}:${t.mime}`; };
  const SNIFF = [[PNG, 'image:image/png'], [Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]), 'image:image/jpeg'], [Buffer.from('GIF89a...'), 'image:image/gif'], [Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')]), 'image:image/webp'],
    [Buffer.from('%PDF-1.7'), 'file:application/pdf'], [ZIP, 'file:application/zip'], [Buffer.from([0x1f, 0x8b, 8]), 'file:application/gzip'], [HTML, 'file:text/html'], [Buffer.from('<?xml version="1.0"?><svg xmlns="x"/>'), 'file:image/svg+xml'],
    [Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('<svg onload=x>')]), 'file:image/svg+xml'], [Buffer.from('plain words, 中文'), 'file:text/plain'], [Buffer.from([0, 1, 2, 3]), 'file:application/octet-stream']];
  const badSniff = SNIFF.filter(([b, want]) => sn(b) !== want).map(([b, want]) => `${want} got ${sn(b)}`);
  r.push(['sniffType: the four rasters are images; pdf / zip / gzip / html / svg (BOM too) / text / binary are files with their type', !badSniff.length, badSniff.join('; ')]);
  const mm = [Pm.nameTypeMismatch('report.pdf', 'application/zip'), Pm.nameTypeMismatch('x.docx', 'application/zip'), Pm.nameTypeMismatch('x.png', 'text/html'), Pm.nameTypeMismatch('x.csv', 'text/plain'), Pm.nameTypeMismatch('x.PNG', 'image/png')];
  r.push(['the chip: .pdf holding a ZIP and .png holding HTML say so; .docx (a zip), .csv, .PNG do not', !!mm[0] && mm[0].ext === 'pdf' && mm[1] === null && !!mm[2] && mm[3] === null && mm[4] === null, JSON.stringify(mm)]);
  const files = (n, bytes = 10, kind = 'image') => Array.from({ length: n }, (_, i) => ({ name: `f${i}`, bytes, kind }));
  const GROW = { maxCount: 10, maxTotalBytes: 25e6, withText: true };
  const SPLIT = { images: { maxCount: 4, maxBytes: 10e6, withText: true }, files: { maxCount: 1, maxBytes: 30e6, withText: false } };
  const av = [
    [Pm.attachVerdict(null, files(1), { channel: 'Lark', why: 'not measured' }), 'attachments-not-offered', /Lark does not take attachments from an agent \(not measured\)/],
    [Pm.attachVerdict(GROW, files(11)), 'attachment-count', null], [Pm.attachVerdict(GROW, files(2, 13e6)), 'attachment-too-large', null], [Pm.attachVerdict(GROW, files(10, 2e6)), null, null],
    [Pm.attachVerdict(SPLIT, [...files(1), ...files(1, 10, 'file')]), 'attachment-shape', null], [Pm.attachVerdict(SPLIT, files(1, 10, 'file'), { hasText: true }), 'attachment-shape', /its own message/],
    [Pm.attachVerdict(SPLIT, files(5)), 'attachment-count', null], [Pm.attachVerdict(SPLIT, files(2, 11e6)), 'attachment-too-large', null], [Pm.attachVerdict(SPLIT, files(3), { hasText: true }), null, null], [Pm.attachVerdict(null, [], {}), null, null],
  ];
  const badAv = av.filter(([v, want, rx]) => (want ? v.ok || v.why !== want || (rx && !rx.test(v.error)) : !v.ok)).map(([v, want]) => `${want} ← ${JSON.stringify(v)}`);
  r.push(['attachVerdict: null row by name with its reason; one row (count / total); two rows (shape / text / count / per-file size); none ⇒ ok', !badAv.length, badAv.join('; ')]);
  const base = { id: 'p-1-1', adapterId: 'a', convId: 'c', text: 'same words', state: 'awaiting-approval' };
  const A1 = [{ n: 0, name: 'shot.png', bytes: 3, sha256: 'a'.repeat(64), mime: 'image/png', kind: 'image' }];
  const A2 = [{ ...A1[0], sha256: 'b'.repeat(64) }];
  const dSame = Pm.shownDigest({ ...base, attachments: A1 }), dOther = Pm.shownDigest({ ...base, attachments: A2 }), dName = Pm.shownDigest({ ...base, attachments: [{ ...A1[0], name: 'shot2.png' }] }), dNone = Pm.shownDigest({ ...base, attachments: [] });
  r.push(['THE DIGEST covers each file: the same text with other bytes (sha256) or another name is another digest', dSame !== dOther && dSame !== dName && dSame !== dNone, JSON.stringify([dSame, dOther, dName])]);
  r.push(['…and a proposal without stored files keeps the digest it had (names-only records too)', Pm.shownDigest({ ...base, attachments: [{ name: 'old.pdf', bytes: 9 }] }) === dNone, '']);
  // Q2 (owner 2026-10-02 21:55 PDT: NO) — the EXISTING switch and the channel's policy decide; no override
  const q2 = [];
  for (const guard of [true, false]) for (const mode of ['direct', 'review']) for (const authority of ['send', 'draft']) {
    const d = Pm.decideOutbound({ channelPolicy: { mode }, guards: { attachmentsReview: guard, linksReview: true, offHours: { enabled: false } }, proposal: { text: 'x', attachments: A1, authority } });
    const want = guard || mode === 'review' || authority === 'draft' ? 'review' : 'direct';
    if (d.mode !== want || d.reasons.includes('attachments') !== guard) q2.push(`${guard}/${mode}/${authority} → ${d.mode} ${d.reasons}`);
  }
  r.push(['Q2: the guard ON ⇒ the reason `attachments` on every row; OFF + direct + send ⇒ direct (no always-approve override)', !q2.length, q2.join('; ')]);
  const rc = Pm.receiptFor({ ...base, state: 'sent', result: { vendorMessageId: 'v1', sentAs: 'user' }, attachments: [{ ...A1[0], bytes: 1258291 }, { n: 1, name: 'r.pdf', bytes: 348160, sha256: 'c'.repeat(64), mime: 'application/pdf', kind: 'file' }] });
  const blk = Pm.renderReceiptBlock(rc, { adapterLabel: 'Mail', title: 'T' });
  r.push(['THE RECEIPT lists each file: name, size, sha256', /with 2 attachments: shot\.png 1\.2 MB sha256 aaaaaaaaaaaa, r\.pdf 340 KB sha256 cccccccccccc/.test(blk), blk]);
  return r.map(([n, p, d]) => [tag + n, p, d]);
}
for (const [n, p, d] of pureLegs(P)) ok(verdictOf(p), n, d);

// ═══ ② the engine ═══════════════════════════════════════════════════════════
console.log('② the engine: propose → approve → send, the bytes the person saw');
let clock = Date.UTC(2026, 9, 3, 12, 0, 0);
const now = () => clock;
const settings = { 'channels.guardAttachmentsReview': true };
function sendWorld(kind, { row = { maxCount: 10, maxTotalBytes: 25e6, withText: true }, why, audience = false } = {}) {
  const W = { sent: [], composed: [] };
  const mod = {
    kind,
    caps: { ...fake.fakePoll.caps, ...(row ? { sendAttachments: row } : {}), ...(why ? { sendAttachmentsWhy: why } : {}), ...(audience ? { policyModes: ['review', 'direct'], directAudiences: ['dm', 'private', 'public'] } : {}), budget: undefined, pace: undefined },
    create(record, deps) {
      const inner = fake.fakePoll.create(record, { ...deps });
      return Object.assign(Object.create(inner), {
        async convCaps(...a) { if (W.atConvCaps) await W.atConvCaps(); const cc = await inner.convCaps(...a); return W.audience ? { ...cc, audience: { ...W.audience } } : cc; },
        async send(convId, o) { W.sent.push({ convId, text: o.text, attachments: (o.attachments || []).map((a) => ({ ...a })) }); return { ok: true, vendorMessageId: `v-${W.sent.length}`, at: Date.now(), sentAs: 'user' }; },
        async compose(o) { W.composed.push({ ...o }); return { ok: true, vendorMessageId: `c-${W.composed.length}`, threadId: `t-${W.composed.length}`, at: Date.now(), sentAs: 'user' }; },
        async composeCaps(...a) { if (W.atCaps) await W.atCaps(); return inner.composeCaps(...a); },
      });
    },
  };
  return { W, mod };
}
function seed(dataDir, adapters) {
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: adapters.map(([id, kind]) => ({ id, kind, label: id === 'acc' ? 'Team mail' : id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false }, scan: null })) }));
}
async function rig(name, { engineMod = ENG, routesPath = path.join(REPO, 'src/routes/channels.js'), audience = false, bare = false } = {}) {   // `bare`: the engine alone, no door before it and one account asked
  const S = sendWorld('att-send', { audience });
  const N = sendWorld('att-none', { row: null, why: 'not measured on this vendor' });
  const registry = CH.createChannelRegistry();
  registry.register(S.mod);
  registry.register(N.mod);
  const dataDir = path.join(ROOT, name);
  seed(dataDir, [['acc', 'att-send'], ['none', 'att-none']]);
  const eng = engineMod.create({ dataDir, registry, env: {}, now, broadcast: () => {}, serverSetting: (k) => settings[k], liveSessions: () => [], log: quiet });
  await eng.pass('acc', { force: true });
  if (!bare) await eng.pass('none', { force: true });
  const conv = (id) => Object.values(eng.store.index.live()).find((e) => e.adapterId === id && e.convCaps !== undefined) || null;
  const pick = (id) => { const keys = Object.keys(eng.store.index.live()).filter((k) => k.startsWith(id + '/')); return keys.length ? keys[0].slice(id.length + 1) : null; };
  const filesDir = path.join(eng.store.dir, OF.DIR);
  const onDisk = () => { try { return fs.readdirSync(filesDir).sort(); } catch { return []; } };
  if (bare) return { S, N, eng, conv, pick, filesDir, onDisk, dataDir };
  const app = express();
  app.use(express.json({ limit: '50mb' }));
  const rp = require.resolve(routesPath);
  delete require.cache[rp];
  const routes = require(rp);
  delete require.cache[rp];
  routes.setup({ getEngine: () => eng });
  app.use(routes.router);
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { S, N, eng, server, base, conv, pick, filesDir, onDisk, dataDir };
}
const att = (name, buf) => ({ name, data: b64(buf) });
const view = (eng, id) => eng.outboxView ? (eng.outboxView().proposals || []).find((p) => p.id === id) : null;
async function engineLegs(R, tag = '') {
  const r = [];
  const C = R.pick('acc');
  const pr = await R.eng.propose(null, 'acc', C, { text: 'the report', attachments: [att('shot.png', PNG), att('report.pdf', ZIP)] });
  const p = pr.ok ? pr.proposal : null;
  r.push(['propose: awaiting the person, reason `attachments` (the guard is on)', !!p && p.state === 'awaiting-approval' && p.policy.reasons.includes('attachments'), JSON.stringify(pr).slice(0, 300)]);
  if (!p) return r;
  const st = p.attachments || [];
  r.push(['the record keeps name, size, sha256, the SNIFFED type — never the bytes', st.length === 2 && st[0].sha256 === sha(PNG) && st[0].kind === 'image' && st[1].mime === 'application/zip' && st[1].bytes === ZIP.length && !JSON.stringify(st).includes(b64(PNG).slice(0, 40)), JSON.stringify(st)]);
  const ob = fs.readFileSync(path.join(R.eng.store.dir, 'outbox.json'), 'utf-8');
  r.push(['outbox.json holds no file bytes', !ob.includes(b64(PNG).slice(0, 40)), '']);
  const f0 = path.join(R.filesDir, p.id, '0');
  const mode = fs.existsSync(f0) ? (fs.statSync(f0).mode & 0o777) : null;
  r.push([`the files: outbox-files/<id>/<n>, 0600, the exact bytes (mode ${mode && mode.toString(8)})`, mode === 0o600 && fs.readFileSync(f0).equals(PNG) && fs.readFileSync(path.join(R.filesDir, p.id, '1')).equals(ZIP), '']);
  const v0 = view(R.eng, p.id) || p;
  const stale = P.shownDigest({ ...v0, attachments: [{ ...st[0], sha256: 'f'.repeat(64) }, st[1]] });
  const ch = await R.eng.approve(p.id, { shown: stale });
  r.push(['V2: an Approve from a card that showed other bytes ⇒ changed-since-shown, nothing sent', !ch.ok && ch.code === 'changed-since-shown' && R.S.W.sent.length === 0, JSON.stringify(ch).slice(0, 200)]);
  const okA = await R.eng.approve(p.id, { shown: P.shownDigest(v0) });
  const sent = R.S.W.sent[0];
  r.push(['approve → send: the adapter is handed the files, each buffer hashing to the approved sha256', okA.ok && R.S.W.sent.length === 1 && !!sent && sent.attachments.length === 2 && sha(sent.attachments[0].data) === st[0].sha256 && sent.attachments[1].data.equals(ZIP) && sent.attachments[0].name === 'shot.png' && sent.attachments[0].mime === 'image/png', JSON.stringify(okA).slice(0, 200)]);
  // V1: the file rewritten between the card and the send
  const pr2 = await R.eng.propose(null, 'acc', C, { text: 'take two', attachments: [att('shot.png', PNG)] });
  const p2 = pr2.proposal;
  fs.writeFileSync(path.join(R.filesDir, p2.id, '0'), Buffer.concat([PNG, Buffer.from('tampered')]));
  const before = R.S.W.sent.length;
  await R.eng.approve(p2.id, { shown: P.shownDigest(view(R.eng, p2.id) || p2) });
  const q2 = R.eng.store.outbox.snapshot().proposals[p2.id];
  r.push(['V1: a file rewritten after the card ⇒ failed `attachment-changed`, ZERO adapter calls', q2.state === 'failed' && q2.failure && q2.failure.code === 'attachment-changed' && R.S.W.sent.length === before && /not the file that was approved/.test(q2.reason || ''), JSON.stringify([q2.state, q2.reason])]);
  // B-574d (lane nl-journals, 主开发 r4939): THE FOLDER IS GUARDED, not synced — a staged file TORN after the commit (a power cut inside its
  // write: its bytes cut short) refuses the send BY NAME (the send re-reads and re-hashes every file) and sends nothing partial
  const pr3 = await R.eng.propose(null, 'acc', C, { text: 'take three', attachments: [att('shot.png', PNG)] });
  const p3 = pr3.proposal;
  fs.truncateSync(path.join(R.filesDir, p3.id, '0'), Math.floor(PNG.length / 2));
  const before3 = R.S.W.sent.length;
  await R.eng.approve(p3.id, { shown: P.shownDigest(view(R.eng, p3.id) || p3) });
  const q3 = R.eng.store.outbox.snapshot().proposals[p3.id];
  r.push(['T1 (B-574d): a staged file TORN after the commit (cut short) ⇒ failed `attachment-changed` BY NAME, ZERO adapter calls — nothing partial leaves', q3.state === 'failed' && q3.failure && q3.failure.code === 'attachment-changed' && R.S.W.sent.length === before3 && /not the file that was approved/.test(JSON.stringify(q3.failure)), JSON.stringify(q3.failure || {}).slice(0, 200)]);
  // refusals write nothing
  const disk0 = R.onDisk().join();
  const r11 = await R.eng.propose(null, 'acc', C, { text: 'many', attachments: Array.from({ length: 11 }, (_, i) => att(`f${i}.txt`, Buffer.from('x'))) });
  const rNo = await R.eng.propose(null, 'none', R.pick('none'), { text: 'pic', attachments: [att('shot.png', PNG)] });
  const rName = await R.eng.propose(null, 'acc', C, { text: 'name', attachments: [att('../../etc/passwd', PNG)] });
  r.push(['V6/V7: 11 files, a channel without the row (by name, with its reason), a path for a name ⇒ bad-proposal by name, NOTHING on disk', !r11.ok && r11.why === 'attachment-count' && !rNo.ok && rNo.why === 'attachments-not-offered' && /none does not take attachments from an agent \(not measured on this vendor\)/.test(rNo.error) && !rName.ok && rName.why === 'attachment-name' && R.onDisk().join() === disk0, JSON.stringify([r11.why, rNo.error, rName.why, R.onDisk()])]);
  // Q2 through the engine: the guard OFF + a direct account policy + the user's send authority ⇒ sent at once, the bytes verified
  await R.eng.setAccountPolicy('acc', 'direct');
  settings['channels.guardAttachmentsReview'] = false;
  const n0 = R.S.W.sent.length;
  const dr = await R.eng.propose(null, 'acc', C, { text: 'direct one', attachments: [att('a.png', PNG)] });
  settings['channels.guardAttachmentsReview'] = true;
  const gr = await R.eng.propose(null, 'acc', C, { text: 'guarded one', attachments: [att('a.png', PNG)] });
  await R.eng.setAccountPolicy('acc', 'review');
  r.push(['Q2: guard off + direct + send ⇒ sent with its bytes; guard on ⇒ awaiting (attachments) — the existing switch decides', dr.ok && dr.proposal.state === 'sent' && R.S.W.sent.length === n0 + 1 && !!(R.S.W.sent[n0] && R.S.W.sent[n0].attachments[0] && R.S.W.sent[n0].attachments[0].data.equals(PNG)) && gr.ok && gr.proposal.state === 'awaiting-approval' && gr.proposal.policy.reasons.join() === 'attachments', JSON.stringify([dr.proposal && dr.proposal.state, gr.proposal && gr.proposal.policy])]);
  // compose carries them too
  const cp = await R.eng.compose(null, 'acc', { to: 'a@example.com', subject: 'Files', text: 'here', attachments: [att('r.pdf', ZIP)] });
  if (cp.ok) await R.eng.approve(cp.proposal.id, { shown: P.shownDigest(view(R.eng, cp.proposal.id) || cp.proposal) });
  const cpd = R.S.W.composed[R.S.W.composed.length - 1];
  r.push(['compose: a new message carries the files the same way (approved, re-hashed, handed over)', cp.ok && !!cpd && !!(cpd.attachments && cpd.attachments[0] && cpd.attachments[0].data.equals(ZIP)), JSON.stringify(cp).slice(0, 200)]);
  return { legs: r, ids: { sent: p.id, failed: p2.id, guarded: gr.proposal && gr.proposal.id } };
}
const R1 = await rig('main');
const E1 = await engineLegs(R1);
for (const [n, p, d] of E1.legs) ok(verdictOf(p), n, d);

// ═══ ③ retention ═══════════════════════════════════════════════════════════
console.log('③ retention: an unsent end at once, a sent one after 7 days, orphans, stages, a pruned record');
async function retentionLegs(R, ids) {
  const r = [];
  const C = R.pick('acc');
  const pj = await R.eng.propose(null, 'acc', C, { text: 'to reject', attachments: [att('x.png', PNG)] });
  await R.eng.reject(pj.proposal.id, {});
  const qj = R.eng.store.outbox.snapshot().proposals[pj.proposal.id];
  r.push(['reject ⇒ the folder is gone at once; the record keeps name / size / sha256 and says when', !fs.existsSync(path.join(R.filesDir, pj.proposal.id)) && !!qj.attachmentsGoneAt && qj.attachments[0].sha256 === sha(PNG), JSON.stringify(qj.attachments)]);
  clock += 25 * 3600e3;
  await R.eng.expireSweep();
  const qe = ids.guarded ? R.eng.store.outbox.snapshot().proposals[ids.guarded] : null;
  r.push(['expire (24 h unapproved) ⇒ its folder is gone', !!qe && qe.state === 'expired' && !fs.existsSync(path.join(R.filesDir, ids.guarded)), JSON.stringify(qe && qe.state)]);
  fs.mkdirSync(path.join(R.filesDir, 'p-orphan-1'), { recursive: true });
  const stale = path.join(R.filesDir, '.stage-old');
  fs.mkdirSync(stale, { recursive: true });
  const old = new Date(clock - 2 * 3600e3); fs.utimesSync(stale, old, old);
  const kept = await R.eng.filesSweep();
  r.push(['the sweep at +1 day: the SENT proposal keeps its files; an orphan folder and a stale stage are removed', fs.existsSync(path.join(R.filesDir, ids.sent)) && !fs.existsSync(path.join(R.filesDir, 'p-orphan-1')) && !fs.existsSync(stale) && !kept.includes(ids.sent), JSON.stringify([kept, R.onDisk()])]);
  clock += 7 * 24 * 3600e3;
  const gone = await R.eng.filesSweep();
  const qs = R.eng.store.outbox.snapshot().proposals[ids.sent];
  r.push(['the sweep past 7 days: the sent and the failed proposals\' files are removed, the records keep the facts', gone.includes(ids.sent) && gone.includes(ids.failed) && !fs.existsSync(path.join(R.filesDir, ids.sent)) && !!qs.attachmentsGoneAt && qs.attachments.length === 2, JSON.stringify(gone)]);
  return r;
}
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
  const goes = async (dirOf, ms) => { for (let i = 0; i < ms / 20 && fs.existsSync(dirOf); i++) await new Promise((r) => setTimeout(r, 20)); return !fs.existsSync(dirOf); };
  ok(verdictOf(await goes(path.join(st.dir, 'outbox-files', ids[1]), 10000)), 'a PRUNED record takes its folder with it');
  st.close();
  // RED CONTROL: a store whose prune forgets the folder keeps it past the same look
  const S0 = SRC('src/channel-store.js'), DROP = 'delete ob.proposals[p.id]; dropOutboxFiles(p.id);';
  if (S0.split(DROP).length !== 2) throw new Error('control prune-keeps-the-folder: anchor missing');
  const S2 = M.load('src/channel-store.js', S0.replace(DROP, 'delete ob.proposals[p.id];'), 'prune-keeps-the-folder'), s2 = S2.createChannelStore({ dir: path.join(ROOT, 'prune-red'), now: () => clock, log: quiet }), first = s2.outbox.nextId();
  fs.mkdirSync(path.join(s2.dir, 'outbox-files', first), { recursive: true });
  await s2.outbox.update((ob) => { ob.proposals[first] = { id: first, state: 'withdrawn', at: 0, updatedAt: 0, attachments: [] }; for (let i = 1; i <= STORE.OUTBOX_KEEP; i++) { const x = s2.outbox.nextId(); ob.proposals[x] = { id: x, state: 'withdrawn', at: i, updatedAt: i, attachments: [] }; } });
  ok(!s2.outbox.snapshot().proposals[first] && !(await goes(path.join(s2.dir, 'outbox-files', first), 400)), 'control: a prune that forgets the folder leaves it standing (the leg above would be red)');
  s2.close();
}

// ═══ ④ the owner-only file route ═══════════════════════════════════════════
console.log('④ the owner\'s file route');
async function routeLegs(R) {
  const r = [];
  const C = R.pick('acc');
  const pr = await R.eng.propose(null, 'acc', C, { text: 'look', attachments: [att('shot.png', PNG), att('pretty.png', HTML)] });
  const id = pr.proposal.id;
  const g = async (n, q = '?inline=1') => { const res = await fetch(`${R.base}/api/channels/outbox/${id}/attachment/${n}${q}`); return { status: res.status, h: res.headers, buf: Buffer.from(await res.arrayBuffer()) }; };
  const a = await g(0), b = await g(1), c = await g(7);
  r.push(['a sniffed PNG is served inline as image/png with nosniff + a sandbox CSP + no-store', a.status === 200 && a.h.get('content-type') === 'image/png' && /^inline/.test(a.h.get('content-disposition')) && a.h.get('x-content-type-options') === 'nosniff' && /sandbox/.test(a.h.get('content-security-policy')) && a.h.get('cache-control') === 'no-store' && a.buf.equals(PNG), JSON.stringify([a.status, a.h.get('content-type'), a.h.get('content-disposition')])]);
  r.push(['V4: an HTML page NAMED .png is never inline — octet-stream, a download', b.status === 200 && b.h.get('content-type') === 'application/octet-stream' && /^attachment/.test(b.h.get('content-disposition')), JSON.stringify([b.h.get('content-type'), b.h.get('content-disposition')])]);
  r.push(['an index the proposal does not have ⇒ 404', c.status === 404, String(c.status)]);
  return r;
}
for (const [n, p, d] of await routeLegs(R1)) ok(verdictOf(p), n, d);

// ═══ ⑤ the registry row ═══════════════════════════════════════════════════
console.log('⑤ the registry: the row validated at registration; an undeclared row refuses attachments by name');
function registryLegs(CHm) {
  const r = [];
  const base = fake.fakePoll.caps;
  const tryCaps = (c) => { try { CHm.createChannelRegistry().validateCaps('x', c); return null; } catch (e) { return e.message; } };
  r.push(['the Gmail row, the split row, null and absent are accepted', tryCaps({ ...base, sendAttachments: GM.caps.sendAttachments }) === null && tryCaps({ ...base, sendAttachments: { images: { maxCount: 9, maxBytes: 1e7, withText: true }, files: { maxCount: 1, maxBytes: 3e7, withText: false } } }) === null && tryCaps({ ...base, sendAttachments: null, sendAttachmentsWhy: 'why' }) === null, '']);
  const bads = [{ ...base, sendAttachments: { maxCount: 0, maxTotalBytes: 1, withText: true } }, { ...base, sendAttachments: { maxCount: 1, maxTotalBytes: 1 } }, { ...base, sendAs: [], sendAttachments: { maxCount: 1, maxTotalBytes: 1, withText: true } }, { ...base, sendAttachments: { images: { maxCount: 1 } } }, { ...base, sendAttachmentsWhy: '' }];
  const missed = bads.map((c, i) => [i, tryCaps(c)]).filter(([, e]) => !e);
  r.push(['a malformed row, a row on a read-only adapter, an empty reason are refused at registration', !missed.length, JSON.stringify(missed)]);
  return r;
}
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
function gmailLegs(build) {
  const r = [];
  const longName = '季度报告'.repeat(30) + '.pdf';
  const evil = 'x"; name=evil.exe\r\nBcc: spy@evil.example\r\n.png';
  const files = [{ name: 'shot.png', mime: 'image/png', sha256: sha(PNG), data: PNG }, { name: longName, mime: 'application/zip', sha256: sha(ZIP), data: ZIP }, { name: evil, mime: 'text/html\r\nX-Evil: 1', sha256: 'zz', data: HTML }];
  const mime = build({ from: 'me@x.com', to: 'you@x.com', subject: 'S', text: 'hello 世界', attachments: files });
  const lines = mime.split('\r\n');
  const ct = /^Content-Type: multipart\/mixed; boundary="([^"]+)"$/m.exec(mime);
  r.push(['multipart/mixed with a quoted boundary', !!ct, mime.slice(0, 300)]);
  if (!ct) return r;
  const bd = ct[1];
  const parts = mime.split(`\r\n--${bd}`).slice(1).filter((x) => !x.startsWith('--'));
  const parsed = parts.map((x) => { const [h, ...rest] = x.replace(/^\r\n/, '').split('\r\n\r\n'); return { h: h.replace(/\r\n /g, ' '), body: rest.join('\r\n\r\n') }; });
  r.push(['four parts: the text, then one per file', parsed.length === 4 && /text\/plain/.test(parsed[0].h) && Buffer.from(parsed[0].body, 'base64').toString('utf-8') === 'hello 世界', JSON.stringify(parsed.map((x) => x.h))]);
  const dec = (i) => Buffer.from(parsed[i].body.replace(/\r\n/g, ''), 'base64');
  r.push(['each file decodes to its exact bytes; base64 lines ≤ 76', dec(1).equals(PNG) && dec(2).equals(ZIP) && dec(3).equals(HTML) && parsed.slice(1).every((x) => x.body.split('\r\n').every((l) => l.length <= 76)), '']);
  const star = (h) => { const pieces = [...h.matchAll(/filename\*(\d+)?\*?=(?:UTF-8'')?([^;\s]+)/g)].map((m) => m[2]); return decodeURIComponent(pieces.join('')); };
  r.push(['RFC 2231: the long CJK name continues in pieces and reads back whole; the type is the sniffed one', star(parsed[2].h) === longName && /Content-Type: application\/zip; name=/.test(parsed[2].h) && /filename\*0\*=UTF-8''/.test(parsed[2].h), parsed[2].h.slice(0, 200)]);
  r.push(['V3: a name with CR/LF + "Bcc:" and a type with CR/LF are INERT — no Bcc / X-Evil header line, the type falls back to octet-stream', !lines.some((l) => /^(Bcc|X-Evil):/i.test(l)) && /Content-Type: application\/octet-stream; name="x_; name=evil.exe Bcc: spy@evil.example .png"/.test(parsed[3].h), parsed[3].h]);
  r.push(['no line passes RFC 5322\'s 998', lines.every((l) => l.length <= 998), String(Math.max(...lines.map((l) => l.length)))]);
  r.push(['without files the message is text/plain as before', /Content-Type: text\/plain; charset="UTF-8"/.test(build({ to: 'a@x.com', text: 'x' })) && !/multipart/.test(build({ to: 'a@x.com', text: 'x', attachments: [] })), '']);
  return r;
}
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
async function cliLegs(cliPath) {
  const r = [];
  // THE RUN'S OWN MARK (主开发 r559, B-1217 member 18): the stand-in listens on a loopback port ANY process of the box can reach — a
  // stray request under the whole tier's load once made «no request at all» and «the first request» red. The CLI is pointed at a path
  // minted for this run; the legs judge ONLY the requests under it, and every url the stand-in saw is printed (a stray: printed, never judged)
  const MARK = '/run-' + crypto.randomBytes(8).toString('hex');
  const seen = [];   // EVERY request the stand-in saw, in order
  const ours = () => seen.filter((x) => x.url.startsWith(MARK + '/')), strays = () => seen.filter((x) => !x.url.startsWith(MARK + '/'));
  const saw = () => seen.map((x) => (x.url.startsWith(MARK + '/') ? '<run>' + x.url.slice(MARK.length) : 'STRAY ' + x.url));
  const srv = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { let j = null; try { j = b ? JSON.parse(b) : null; } catch { j = { unparsed: b.length }; } seen.push({ url: req.url, body: j }); if (!req.url.startsWith(MARK + '/')) { res.statusCode = 404; return res.end('{}'); } const body = j || {}; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: true, proposal: { id: 'p-1-1', state: 'awaiting-approval', policy: { reasons: ['attachments'] }, attachments: (body.attachments || []).map((a, n) => ({ n, name: a.name, bytes: Buffer.from(a.data, 'base64').length, sha256: sha(Buffer.from(a.data, 'base64')), mime: 'image/png' })) } })); }); });
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const env = { PATH: process.env.PATH, HOME: ROOT, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}${MARK}`, VIBESPACE_SESSION_TOKEN: 'vst_x' };
  // CONTROL (a stray, sent as the load once did): a request of another process reaches the port before the legs run
  await new Promise((res) => { const q = http.request({ host: '127.0.0.1', port: srv.address().port, path: '/api/agent/channels/acc/c1/reply', method: 'POST', headers: { 'Content-Type': 'application/json' } }, (a) => { a.resume(); a.on('end', res); }); q.on('error', res); q.end(JSON.stringify({ text: 'a stray', attachments: [] })); });
  const run = (args) => new Promise((resolve) => { const ch = spawn(process.execPath, [cliPath, ...args], { env }); let out = '', err = ''; ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { err += d; }); ch.on('close', (code) => resolve({ code, out, err })); });
  const dir = path.join(ROOT, 'cli');
  fs.mkdirSync(path.join(dir, 'folder'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'shot.png'), PNG);
  fs.writeFileSync(path.join(dir, 'empty.txt'), '');
  const huge = path.join(dir, 'huge.bin');
  fs.writeFileSync(huge, ''); fs.truncateSync(huge, 26e6);   // sparse: 26 MB that cost nothing to "have"
  const d = await run(['reply', 'acc/c1', 'hi', '--attach', path.join(dir, 'folder')]);
  const e = await run(['reply', 'acc/c1', 'hi', '--attach', path.join(dir, 'empty.txt')]);
  const h = await run(['reply', 'acc/c1', 'hi', '--attach', huge]);
  const many = await run(['reply', 'acc/c1', 'hi', ...Array.from({ length: 11 }, () => ['--attach', path.join(dir, 'shot.png')]).flat()]);
  r.push(['a directory, an empty file, 26 MB together, 11 files ⇒ refused before any request (exit 1, said)', [d, e, h, many].every((x) => x.code === 1) && /is a directory/.test(d.err) && /has no bytes/.test(e.err) && /26\.0 MB together/.test(h.err) && /at most 10 attachments/.test(many.err) && ours().length === 0, JSON.stringify([d.err, e.err, h.err, many.err, saw()])]);
  const g = await run(['reply', 'acc/c1', 'hi there', '--attach', path.join(dir, 'shot.png'), '--why', 'asked']);
  const sb = ours()[0] && ours()[0].body;
  r.push(['a file: the request carries {name: its basename, data: base64 of its bytes}; the answer\'s list is printed', g.code === 0 && sb && sb.text === 'hi there' && sb.attachments.length === 1 && sb.attachments[0].name === 'shot.png' && Buffer.from(sb.attachments[0].data, 'base64').equals(PNG) && /with 1 attachment: shot\.png \(image\/png, \d+ bytes, sha256 [0-9a-f]{12}\)/.test(g.out), JSON.stringify([g.code, g.out, g.err, saw()])]);
  const u = await run(['reply', 'acc/c1', '--attach']);
  r.push(['usage names --attach', u.code === 1 && /--attach <path>/.test(u.err), u.err]);
  // the stray is printed, never judged: over EVERY request (the old judgement) both legs above would be red — over the run's own, green
  const mine = strays().find((x) => x.body && x.body.text === 'a stray'), first = ours()[0];
  const old = { refusedSaw: first ? seen.indexOf(first) : seen.length, firstWasStray: !!first && seen.indexOf(mine) < seen.indexOf(first) };
  r.push(['CONTROL (a stray request on the stand-in\'s port, as the whole tier\'s load sent): it is printed, never judged — the old judgement over EVERY request is red («no request at all» saw it, «the first request» was the stray\'s)', !!mine && old.refusedSaw >= 1 && old.firstWasStray && ours().length >= 1, JSON.stringify({ saw: saw(), old })]);
  console.log(`  the stand-in saw ${seen.length} request(s): ${saw().join(', ')}`);
  srv.close();
  return r;
}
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

// ═══ ⑨ patched-copy controls ═══════════════════════════════════════════════
console.log('⑨ controls: each rule removed in a copy turns its leg red');
const POL = SRC('src/channel-policy.js');
function polCopy(tag, from, to) { if (!POL.includes(from)) throw new Error(`control ${tag}: anchor missing`); return M.load('src/channel-policy.js', POL.replace(from, to), tag); }
const legRed = (rows, rx) => rows.filter(([n]) => rx.test(n)).some(([, p]) => !p);
ok(verdictOf(legRed(pureLegs(polCopy('no-count', 'if (v.length > ATTACH_MAX_COUNT)', 'if (false)'), 'C '), /eleven files/)), 'control: without the count bound eleven files pass');
ok(verdictOf(legRed(pureLegs(polCopy('no-sep', "if (/[/\\\\]/.test(name) || name === '.' || name === '..')", 'if (false)'), 'C '), /a path ⇒/)), 'control: without the separator rule `../x` is a name');
ok(verdictOf(legRed(pureLegs(polCopy('no-hidden', 'const hid = hiddenCharsOf(name, { joiners: true });', 'const hid = [];'), 'C '), /RTL override/)), 'control: without the hidden-character rule an RTL override passes');
ok(verdictOf(legRed(pureLegs(polCopy('no-digest', '...(storedAttachments(q).length ? [storedAttachments(q).map', '...(false ? [storedAttachments(q).map'), 'C '), /THE DIGEST/)), 'control: a digest without the files approves other bytes');
const ENGSRC = engineSource(REPO);
function engCopy(tag, from, to) {   // `from`: a piece of the engine's text, or a list of [from, to] where a red takes more than one
  let text = ENGSRC;
  for (const [a, b] of Array.isArray(from) ? from : [[from, to]]) { if (!text.includes(a)) throw new Error(`control ${tag}: anchor missing`); text = text.replace(a, b); }
  return M.load('src/server/channels-engine.js', text, tag);
}
{
  const Rv = await rig('ctl-noverify', { engineMod: engCopy('no-verify', 'const fv = !targetWhy && stored.length ? await OF.verify(store.dir, p.id, stored) : null;', 'const fv = null;') });
  const legs = (await engineLegs(Rv, 'C ')).legs;
  ok(verdictOf(legRed(legs, /V1:/)), 'control: an engine that does not re-hash at the send sends a rewritten file (V1 red)');
  ok(verdictOf(legRed(legs, /T1 \(B-574d\)/)), 'control (B-574d): an engine that does not re-hash at the send sends a TORN file\'s partial bytes (T1 red)');
  Rv.server.close();
  const Rr = await rig('ctl-noremove', { engineMod: engCopy('no-remove', "if (verdict.ok && OF.UNSENT_ENDS.includes(to)) { try { OF.remove(store.dir, id); }", 'if (false) { try { OF.remove(store.dir, id); }') });
  const E = await engineLegs(Rr, 'C ');
  ok(verdictOf(legRed(await retentionLegs(Rr, E.ids), /reject ⇒/)), 'control: an engine whose transitions keep the files leaves a rejected proposal\'s folder');
  Rr.server.close();
  const Rs = await rig('ctl-stage-refused', { engineMod: engCopy('stage-refused', "    if (!att.ok) return att.answer;\n", "    if (!att.ok) { await OF.stage(store.dir, OF.prepare(v.proposal.attachments)); return att.answer; }\n") });
  const Es = (await engineLegs(Rs, 'C ')).legs;
  ok(verdictOf(legRed(Es, /NOTHING on disk/)), 'control: an engine that writes the files of a REFUSED proposal is caught by the refusal leg (nothing on disk)');
  Rs.server.close();
}
{
  const RSRC = SRC('src/routes/channels.js');
  const from = "    const raster = INLINE_IMAGE.has(mime);\n    const inline = raster && String(req.query.inline || '') === '1';\n    const name = String(r.meta.name";
  if (!RSRC.includes(from)) throw new Error('route control anchor');
  const rp = M.write('src/routes/channels.js', RSRC.replace(from, "    const raster = true;\n    const inline = raster && String(req.query.inline || '') === '1';\n    const name = String(r.meta.name"), 'inline-all');
  const Rx = await rig('ctl-inline', { routesPath: rp });
  ok(verdictOf(legRed(await routeLegs(Rx), /V4:/)), 'control: a route that trusts any type draws an HTML page named .png inline');
  Rx.server.close();
}
{
  const GSRC = SRC('src/channels/gmail.js');
  const from = ".replace(/\\p{Cc}+/gu, ' ')";
  if (!GSRC.includes(from)) throw new Error('gmail control anchor');
  const G2 = M.load('src/channels/gmail.js', GSRC.replace(from, '').replace("/^[a-z0-9][a-z0-9.+-]*\\/[a-z0-9][a-z0-9.+-]*$/.test(String(f.mime || ''))", 'true'), 'crlf');
  ok(verdictOf(legRed(gmailLegs(G2.buildMime), /V3:/)), 'control: a MIME builder that keeps CR/LF in a name or a type lets a Bcc header through');
  const CSRC = SRC('src/channels/index.js');
  const cf = 'if (Array.isArray(o.attachments) && o.attachments.length && !caps.sendAttachments) throw';
  if (!CSRC.includes(cf)) throw new Error('registry control anchor');
  const CH2 = M.load('src/channels/index.js', CSRC.replace(cf, 'if (false) throw'), 'no-row-check');
  const reg = CH2.createChannelRegistry();
  reg.register(sendWorld('bare2', { row: null }).mod);
  let threw = false;
  try { await reg.create('bare2', { id: 'bare2', kind: 'bare2' }, { now }).send('c', { text: 'x', attachments: [{ name: 'a', data: PNG }] }); } catch { threw = true; }
  ok(!threw, 'control: a registry without the row check hands an undeclared adapter the files');
}
// ═══ ⑩ verify r1 ═══════════════════════════════════════════════════════════
console.log('⑩ verify r1: the owner\'s edit, the card\'s bytes, agent tokens, the held bound, broken names, the CLI\'s read, the V10 census');
const PNG2 = fake.fixturePng('innocent-2');
const LONE = `a${String.fromCharCode(0xd800)}.png`;
function r1PureLegs(Pm, tag = '') {
  const r = [];
  const v = Pm.validateProposal({ text: 'x', attachments: [{ name: LONE, data: b64('x') }] });
  r.push(['C10: a name with a lone surrogate ⇒ attachment-name (Gmail\'s RFC 2231 name and the download header cannot encode it)', !v.ok && v.why === 'attachment-name', JSON.stringify(v).slice(0, 160)]);
  const mine = (id, state, bytes, by = { kind: 'agent', id: 'a1' }, extra = {}) => ({ id, state, draftedBy: by, attachments: [{ n: 0, name: 'f', bytes, sha256: 'a'.repeat(64) }], ...extra });
  const ob = { p1: mine('p1', 'awaiting-approval', 60e6), p2: mine('p2', 'sent', 90e6), p3: mine('p3', 'awaiting-approval', 90e6, { kind: 'agent', id: 'a2' }), p4: mine('p4', 'rejected', 90e6), p5: mine('p5', 'unknown', 30e6, undefined, { attachmentsGoneAt: 1 }) };
  const H = (list, by = { kind: 'agent', id: 'a1' }) => (Pm.attachHeldVerdict ? Pm.attachHeldVerdict(ob, by, list) : { ok: true });
  const hOk = H([{ bytes: 40e6 }]), hNo = H([{ bytes: 41e6 }]), hOther = H([{ bytes: 10e6 }], { kind: 'agent', id: 'a2' }), hUser = H([{ bytes: 25e6 }], { kind: 'user', id: null });
  r.push(['C4: ONE drafter\'s undecided proposals hold at most 100 MB (60 + 40 ok, 60 + 41 ⇒ attachments-held); sent / rejected / files-gone ones and other drafters do not count', hOk.ok && !hNo.ok && hNo.why === 'attachments-held' && /withdraw/.test(hNo.error || '') && hOther.ok && hUser.ok, JSON.stringify([hOk, hNo.why, hOther, hUser])]);
  return r.map(([n, p, d]) => [tag + n, p, d]);
}
for (const [n, p, d] of r1PureLegs(P)) ok(verdictOf(p), n, d);
async function r1EngineLegs(R, tag = '', { held = true } = {}) {
  const r = [];
  const C = R.pick('acc');
  const AG = { kind: 'agent', id: 'r1-agent', name: 'Worker', groups: [], msgLevelFor: () => 'none' };
  await R.eng.setReach('acc', C, { principal: { kind: 'agent', id: 'r1-agent', name: 'Worker' }, level: 'visible' });
  const p = (await R.eng.propose(AG, 'acc', C, { text: 'see attached', attachments: [att('shot.png', PNG)] })).proposal;
  const n0 = R.S.W.sent.length;
  const a = await R.eng.approve(p.id, { text: 'see the attached picture', shown: P.shownDigest(view(R.eng, p.id) || p) });
  const s0 = R.S.W.sent[n0];
  r.push(['C1: the owner EDITS the text of a proposal carrying a file and approves ⇒ sent with the edited text and the approved bytes', a.ok && !!s0 && /attached picture/.test(s0.text) && sha(s0.attachments[0].data) === sha(PNG), JSON.stringify(a).slice(0, 200)]);
  const q = (await R.eng.propose(AG, 'acc', C, { text: 'chart', attachments: [att('chart.png', PNG)] })).proposal;
  const get = async (h = {}) => { const res = await fetch(`${R.base}/api/channels/outbox/${q.id}/attachment/0?inline=1`, { headers: h }); return { status: res.status, buf: Buffer.from(await res.arrayBuffer()) }; };
  const g0 = await get();
  fs.writeFileSync(path.join(R.filesDir, q.id, '0'), PNG2);
  const g1 = await get();
  fs.writeFileSync(path.join(R.filesDir, q.id, '0'), PNG);
  const b1 = await get({ Authorization: 'Bearer vsst_x' }), b2 = await get({ Authorization: 'Bearer jbt_x' });
  r.push(['C2: the card\'s route serves the approved bytes; a file rewritten on disk ⇒ 409 attachment-changed, none of its bytes served', g0.status === 200 && g0.buf.equals(PNG) && g1.status === 409 && !g1.buf.equals(PNG2) && /attachment-changed/.test(g1.buf.toString()), JSON.stringify([g0.status, g1.status, g1.buf.length])]);
  r.push(['C3: an agent\'s (vsst_) or a job\'s (jbt_) bearer ⇒ 403 agent_forbidden (sign-in off has no cookie gate)', b1.status === 403 && b2.status === 403 && /agent_forbidden/.test(b1.buf.toString()), JSON.stringify([b1.status, b2.status])]);
  await R.eng.withdrawProposal({ proposalId: q.id, by: AG });
  if (!held) return r.map(([n, pp, d]) => [tag + n, pp, d]);   // the held bound's control is PURE (r1PureLegs)
  const big = att('b.bin', Buffer.alloc(24e6, 7));
  const d0 = R.onDisk().length;
  const got = [];
  for (let i = 0; i < 5; i++) got.push(await R.eng.propose(AG, 'acc', C, { text: `big ${i}`, attachments: [{ ...big, name: `b${i}.bin` }] }));
  r.push(['C4: four 24 MB proposals wait; the fifth ⇒ attachments-held by name, nothing on disk for it', got.slice(0, 4).every((x) => x.ok) && !got[4].ok && got[4].why === 'attachments-held' && R.onDisk().length === d0 + 4, JSON.stringify(got.map((x) => x.ok || x.why))]);
  for (const x of got) if (x.ok) await R.eng.withdrawProposal({ proposalId: x.proposal.id, by: AG });
  const again = await R.eng.propose(AG, 'acc', C, { text: 'after withdraw', attachments: [big] });
  r.push(['C4: …a withdrawn proposal frees its room at once', again.ok, JSON.stringify(again).slice(0, 160)]);
  if (again.ok) await R.eng.withdrawProposal({ proposalId: again.proposal.id, by: AG });
  return r.map(([n, pp, d]) => [tag + n, pp, d]);
}
for (const [n, p, d] of await r1EngineLegs(R1)) ok(verdictOf(p), n, d);
// D4: the CLI reads what it looked at — a preload swaps the file for a FIFO right after the CLI's first look (stat or open)
async function r1CliLeg(cliPath, tag = '') {
  const dir = path.join(ROOT, `race-${tag ? 'c' : 'h'}`);
  fs.mkdirSync(dir, { recursive: true });
  const victim = path.join(dir, 'report.txt');
  fs.writeFileSync(victim, 'quarterly numbers\n');
  const pre = path.join(dir, 'race.cjs');
  fs.writeFileSync(pre, `const fs = require('fs'); const cp = require('child_process'); const T = ${JSON.stringify(victim)}; let done = false;
for (const k of ['statSync', 'lstatSync', 'openSync']) { const o = fs[k]; fs[k] = function (p, ...a) { const r = o.call(this, p, ...a); if (!done && String(p) === T) { done = true; fs.renameSync(T, T + '.moved'); cp.spawnSync('mkfifo', [T]); } return r; }; }
`);
  const res = await new Promise((resolve) => {
    const ch = spawn(process.execPath, ['-r', pre, cliPath, 'reply', 'acc/c1', 'hi', '--attach', victim], { env: { PATH: process.env.PATH, HOME: dir, VIBESPACE_API: 'http://127.0.0.1:9', VIBESPACE_SESSION_TOKEN: 'vsst_x' } });
    let err = '';
    const end = () => { try { ch.kill('SIGKILL'); } catch { } }, t = setTimeout(end, 2000);
    process.on('exit', end);   // (a suite that ends early leaves no child behind that hangs on its FIFO)
    ch.stderr.on('data', (x) => { err += x; });
    ch.on('close', (code, sig) => { clearTimeout(t); process.off('exit', end); resolve({ code, sig, err }); });
  });
  return [[`${tag}D4: a FIFO swapped in between the CLI's look and its read never hangs it (it reads the file it looked at)`, res.sig !== 'SIGKILL' && /server unreachable/.test(res.err), JSON.stringify(res).slice(0, 200)]];
}
for (const [n, p, d] of await r1CliLeg(path.join(REPO, 'data/bin/vibespace-channels'))) ok(verdictOf(p), n, d);
// V10, pinned three ways: the outbox-files module's every fs path, the agent's two doors, the engine's attachment functions
const fsFirstArgs = (src) => [...src.matchAll(/\bfs(?:\.promises)?\.(\w+)\(/g)].map((m) => { let i = m.index + m[0].length, d = 0, s = ''; for (; i < src.length; i++) { const ch = src[i]; if ((ch === ',' || ch === ')') && d === 0) break; if ('([{'.includes(ch)) d++; if (')]}'.includes(ch)) d--; s += ch; } return `${m[1]}(${s.trim()})`; });
const OF_PATHS = ['rmSync(dir)', 'rm(dir)', 'mkdir(filesRoot(root))', "mkdtemp(path.join(filesRoot(root), '.stage-'))", 'writeFile(path.join(dir, String(f.n)))', 'rename(dir)', 'statSync(f)', 'readFile(f)', 'existsSync(dir)', 'readdirSync(filesRoot(root))', 'statSync(full)'];
const ofOdd = (src) => fsFirstArgs(src).filter((x) => !OF_PATHS.includes(x));
const doorOf = (src, route) => { const a = src.indexOf(`app.post('${route}'`); if (a < 0) return null; const b = src.indexOf('\napp.', a + 10); return src.slice(a, b < 0 ? undefined : b); };
const doorsReading = (src) => ['/api/agent/channels/reply', '/api/agent/channels/compose'].filter((r) => { const d = doorOf(src, r); return d === null || /\bfs\.|readFile|createReadStream|openSync|require\('fs'\)/.test(d); });
const engReading = (src) => ['attachPrepare', 'outboxAttachment', 'filesSweep'].filter((n) => { const a = src.indexOf(`function ${n}(`); if (a < 0) return true; return /\bfs\.|readFile|createReadStream/.test(src.slice(a, src.indexOf('\n  }\n', a))); });
{
  const OFS = SRC('src/channel-outbox-files.js'), ARS = SRC('src/agent-routes.js'), ENS = engineSource(REPO);
  ok(!ofOdd(OFS).length && fsFirstArgs(OFS).length >= 10, 'V10: every fs call in src/channel-outbox-files.js takes a PINNED path (the channels dir + the proposal id + the index) — a new one is red until reviewed', JSON.stringify(ofOdd(OFS)));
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
// controls: each r1 rule removed in a copy turns its leg red
let pathCli = null;
ok(verdictOf(legRed(r1PureLegs(polCopy('no-surrogate', "  if (/\\p{Cs}/u.test(name)) return no(", '  if (false) return no('), 'C '), /C10:/)), 'control: without the surrogate rule a lone surrogate is a name');
ok(verdictOf(legRed(r1PureLegs(polCopy('no-held', '  if (held + adding <= ATTACH_HELD_MAX) return { ok: true, held };', '  return { ok: true, held };'), 'C '), /C4:/)), 'control: without the held bound a drafter holds any amount');
{
  const R2 = await rig('ctl-r1-edit', { engineMod: engCopy('r1-edit', '      const v = P.validateProposal({ ...p0, text, attachments: undefined });', '      const v = P.validateProposal({ ...p0, text });') });
  ok(verdictOf(legRed(await r1EngineLegs(R2, 'C ', { held: false }), /C1:/)), 'control: an approve that re-validates the STORED files refuses the owner\'s edit (C1 red)');
  R2.server.close();
  const R3 = await rig('ctl-r1-card', { engineMod: engCopy('r1-card', '    const v = await OF.verify(store.dir, p.id, [m]);\n', "    const v = { ok: true, files: [{ data: require('fs').readFileSync(file) }] };\n") });
  ok(verdictOf(legRed(await r1EngineLegs(R3, 'C ', { held: false }), /C2:/)), 'control: a card route that serves the file without re-hashing it draws a rewritten file (C2 red)');
  R3.server.close();
  const RSRC2 = SRC('src/routes/channels.js');
  const bf = "    if (isAgentBearer(req)) return res.status(403).json({ error: 'the user\\'s view — not an agent route', code: 'agent_forbidden' });\n    forHost(req);\n    const r = await engine().outboxAttachment(";
  if (!RSRC2.includes(bf)) throw new Error('r1 bearer control anchor');
  const R4 = await rig('ctl-r1-bearer', { routesPath: M.write('src/routes/channels.js', RSRC2.replace(bf, '    forHost(req);\n    const r = await engine().outboxAttachment('), 'r1-bearer') });
  ok(verdictOf(legRed(await r1EngineLegs(R4, 'C ', { held: false }), /C3:/)), 'control: a file route without the bearer refusal serves an agent token (C3 red)');
  R4.server.close();
  const CLISRC = SRC('data/bin/vibespace-channels');
  const cf = '    const data = Buffer.alloc(size);\n    let got = 0;\n    while (got < size) { const n = fs.readSync(fd, data, got, size - got, got); if (!n) break; got += n; }\n';
  if (!CLISRC.includes(cf)) throw new Error('r1 CLI control anchor');
  pathCli = r1CliLeg(M.write('data/bin/vibespace-channels', CLISRC.replace(cf, '    const data = fs.readFileSync(p);\n    const got = data.length;\n'), 'r1-cli-path'), 'C ');   // (it hangs, as it must, till its two seconds are over: the parts below run meanwhile, and it is judged behind them)
}
// ═══ ⑪ lane lark-upload-preflight ═══════════════════════════════════════════
// userW inc-muxsy69b-mjg1 (MEASURED 2026-10-07, a fleet pod on 2.369.226): a Lark proposal carried ONE .md; the owner saw
// the chip and approved; the text landed, the file was refused 99991679 (the token lacked im:resource:upload / im:resource)
// and the owner was told nothing. Fixtures: the measured shape (a files row that cannot send), a Lark-shaped account WITH
// the upload scope (lands, no warning), a mail-shaped account (multipart, no files row) as the control.
console.log('⑪ lane lark-upload-preflight: a file the account cannot carry is said BEFORE the approve; a partial send reaches the owner');
const UPS = ['im:resource:upload', 'im:resource'];
const BLOCKED = { send: false, why: 'attachments-not-sendable', requiredScopes: UPS };
const W99 = 'lark upload file: Unauthorized. You do not have permission to perform the requested operation on the resource. Please request user re-authorization and try again. required one of these privileges under the user identity: [im:resource:upload, im:resource] (99991679)';
function lupWorld(kind, files) {
  const W = { sent: [], files: files ? { ...files } : null, refuse: false };
  const mod = {
    kind,
    caps: { ...fake.fakePoll.caps, sendAttachments: { maxCount: 10, maxTotalBytes: 25e6, withText: true }, budget: undefined, pace: undefined },
    create(record, deps) {
      const inner = fake.fakePoll.create(record, { ...deps });
      return Object.assign(Object.create(inner), {
        async convCaps(convId) { const c = await inner.convCaps(convId); return W.files ? { ...c, files: { ...W.files } } : c; },
        async send(convId, o) {
          const files = o.attachments || [];
          W.sent.push({ convId, text: o.text, n: files.length });
          const n = W.sent.length;
          const parts = [{ part: 'text', ok: true, vendorMessageId: `t-${n}` }, ...files.map((a, i) => (W.refuse ? { part: 'attachment', name: a.name, ok: false, code: 'forbidden', why: W99, requiredScopes: UPS } : { part: 'attachment', name: a.name, ok: true, vendorMessageId: `f-${n}-${i}` }))];
          return { ok: true, vendorMessageId: `t-${n}`, at: Date.now(), sentAs: 'user', ...(files.length ? { parts } : {}) };
        },
      });
    },
  };
  return { W, mod };
}
async function lupRig(name, engineMod = ENG) {
  const LK = lupWorld('lup-lark', BLOCKED), UP = lupWorld('lup-lark-up', { send: true, why: null, requiredScopes: [] }), GM2 = lupWorld('lup-mail', null);
  const registry = CH.createChannelRegistry();
  for (const m of [LK.mod, UP.mod, GM2.mod]) registry.register(m);
  const dataDir = path.join(ROOT, name);
  seed(dataDir, [['lk', 'lup-lark'], ['lkup', 'lup-lark-up'], ['gm', 'lup-mail']]);
  const todos = [];
  const userTodos = { add: (key, it) => { todos.push({ key, ...it }); return { id: `td-${todos.length}` }; }, get: () => null, setStatus: () => {} };
  const eng = engineMod.create({ dataDir, registry, env: {}, now, broadcast: () => {}, serverSetting: (k) => settings[k], liveSessions: () => [], log: quiet, userTodos });
  for (const id of ['lk', 'lkup', 'gm']) await eng.pass(id, { force: true });
  const pick = (id) => { const keys = Object.keys(eng.store.index.live()).filter((k) => k.startsWith(id + '/')); return keys.length ? keys[0].slice(id.length + 1) : null; };
  return { LK, UP, GM2, eng, todos, pick };
}
const MD = Buffer.from('# the report\n\n14 KB of markdown in the measured send\n');
async function lupLegs(R) {
  const r = [];
  const lk = R.pick('lk'), up = R.pick('lkup'), gm = R.pick('gm');
  const ids0 = Object.keys(R.eng.store.outbox.snapshot().proposals).length;
  // (1) PROPOSE: the measured account refuses the file BY NAME — the scopes and the owner's step — and creates nothing
  const p1 = await R.eng.propose(null, 'lk', lk, { text: 'the report is attached', attachments: [att('report.md', MD)] });
  r.push(['propose refused by name: a file on an account whose sign-in cannot upload ⇒ bad-proposal `attachments-not-sendable`, the scopes and the re-authorize step named, nothing created', !p1.ok && p1.code === 'bad-proposal' && p1.why === 'attachments-not-sendable' && /im:resource:upload or im:resource/.test(p1.error || '') && /re-authorizes the account/.test(p1.error || '') && JSON.stringify(p1.requiredScopes) === JSON.stringify(UPS) && Object.keys(R.eng.store.outbox.snapshot().proposals).length === ids0, JSON.stringify(p1).slice(0, 300)]);
  const p1t = await R.eng.propose(null, 'lk', lk, { text: 'the text alone' });
  r.push(['the same account still proposes the TEXT alone (only the file is refused)', p1t.ok && p1t.proposal.state === 'awaiting-approval', JSON.stringify(p1t).slice(0, 200)]);
  // (2) CONTROLS: an account WITH the upload scope, a mail-shaped account (no files row) — the file lands, no warning
  const p2 = await R.eng.propose(null, 'lkup', up, { text: 'with the scope', attachments: [att('report.md', MD)] });
  const v2 = p2.ok ? view(R.eng, p2.proposal.id) : null;
  const a2 = v2 ? await R.eng.approve(p2.proposal.id, { shown: P.shownDigest(v2) }) : null;
  const p3 = await R.eng.propose(null, 'gm', gm, { text: 'mail', attachments: [att('report.md', MD)] });
  const v3 = p3.ok ? view(R.eng, p3.proposal.id) : null;
  const a3 = v3 ? await R.eng.approve(p3.proposal.id, { shown: P.shownDigest(v3) }) : null;
  r.push(['control: the upload scope held (Lark) and a mail account (multipart) — no warning on the card, the file handed over, sent whole, no For-you item', !!v2 && !v2.filesBlocked && a2 && a2.ok && R.UP.W.sent[0].n === 1 && !v3.filesBlocked && a3 && a3.ok && R.GM2.W.sent[0].n === 1 && !(a2.proposal.reason || '') && !R.todos.some((x) => /WITHOUT the file/.test(x.text)), JSON.stringify([v2 && v2.filesBlocked, a2 && a2.proposal.reason])]);
  // (3) THE CAPABILITY CHANGES between propose and approve: the card WARNS and its Approve is "Send without the file"
  const p4 = await R.eng.propose(null, 'lkup', up, { text: 'before the change', attachments: [att('report.md', MD)] });
  const v4a = view(R.eng, p4.proposal.id);
  R.UP.W.files = { ...BLOCKED };
  await R.eng.store.index.update(() => { const en = R.eng.store.index.entry('lkup', up, { create: false }); en.convCaps = { ...en.convCaps, files: { ...BLOCKED } }; });
  const v4 = view(R.eng, p4.proposal.id);
  r.push(['approve card: the files row turned (the sign-in lost the upload) ⇒ the view carries `filesBlocked` with the scopes', !v4a.filesBlocked && !!v4.filesBlocked && v4.filesBlocked.why === 'attachments-not-sendable' && JSON.stringify(v4.filesBlocked.requiredScopes) === JSON.stringify(UPS), JSON.stringify(v4.filesBlocked)]);
  const n0 = R.UP.W.sent.length;
  const old = await R.eng.approve(p4.proposal.id, { shown: P.shownDigest(v4a) });
  const plain = await R.eng.approve(p4.proposal.id, { shown: P.shownDigest(v4) });
  r.push(['approve card: the card drawn BEFORE the warning approves nothing (changed-since-shown); a plain Approve of the warned card is refused `attachments-not-sendable` — nothing sent', !old.ok && old.code === 'changed-since-shown' && !plain.ok && plain.code === 'attachments-not-sendable' && R.UP.W.sent.length === n0, JSON.stringify([old.code, plain.code, plain.error])]);
  const wo = await R.eng.approve(p4.proposal.id, { shown: P.shownDigest(v4), withoutFiles: true });
  const q4 = R.eng.store.outbox.snapshot().proposals[p4.proposal.id];
  r.push(['"Send without the file": the text goes, the adapter is handed NO file, the record says partly sent (left out at the approve) and the owner gets no For-you item for his own choice', wo.ok && R.UP.W.sent.length === n0 + 1 && R.UP.W.sent[n0].n === 0 && /^partly sent — landed: the text · NOT landed: "report\.md" \(left-out/.test(q4.reason || '') && !!q4.filesLeftOut && !R.todos.some((x) => /WITHOUT the file/.test(x.text)), JSON.stringify([q4.reason, R.todos.map((x) => x.text)])]);
  // (4) A PARTIAL SEND REACHES THE OWNER: the files row said yes, Lark answered 99991679 for the file
  R.UP.W.files = { send: true, why: null, requiredScopes: [] };
  await R.eng.store.index.update(() => { const en = R.eng.store.index.entry('lkup', up, { create: false }); en.convCaps = { ...en.convCaps, files: { ...R.UP.W.files } }; });
  R.UP.W.refuse = true;
  const p5 = await R.eng.propose(null, 'lkup', up, { text: 'the measured send', attachments: [att('report.md', MD)] });
  const a5 = await R.eng.approve(p5.proposal.id, { shown: P.shownDigest(view(R.eng, p5.proposal.id)) });
  const q5 = R.eng.store.outbox.snapshot().proposals[p5.proposal.id];
  const td = R.todos.filter((x) => x.action && x.action.key === `outbox:${p5.proposal.id}`);
  r.push(['partial send: the agent\'s receipt reason stays "partly sent — … NOT landed … needs im:resource:upload, im:resource"', a5.ok && /^partly sent — landed: the text · NOT landed: "report\.md" \(forbidden: .*99991679.* — needs im:resource:upload, im:resource\)$/.test(q5.reason || ''), q5.reason]);
  r.push(['partial send: ONE For-you item (origin channels, keyed by the proposal) "Sent to … WITHOUT the file report.md: …" with the re-authorize step, worded zh/ja through its i18n keys', td.length === 1 && td[0].origin === 'channels' && /^Sent to .+ WITHOUT the file report\.md: forbidden — the sign-in lacks im:resource:upload or im:resource$/.test(td[0].text) && /Re-authorize lkup/.test(td[0].detail) && td[0].i18n && td[0].i18n.text.key === 'Sent to {title} WITHOUT the file {files}: {why}' && td[0].urgency === 'high' && !!q5.partialTodoId, JSON.stringify(td).slice(0, 400)]);
  r.push(['partial send: the Outbox record carries the NOT-landed part (the card and the row read it — "partly sent")', !!(q5.result && q5.result.parts && q5.result.parts.some((x) => !x.ok && x.code === 'forbidden' && JSON.stringify(x.requiredScopes) === JSON.stringify(UPS))), JSON.stringify(q5.result && q5.result.parts)]);
  return r;
}
{
  const RL = await lupRig('lup');
  for (const [n, p, d] of await lupLegs(RL)) ok(verdictOf(p), n, d);
  ok(CC0.offers({ sendAttachments: { maxCount: 1 } }, { read: 'yes', sendAs: ['user'], at: Date.now(), files: BLOCKED }, 'send-attachment').why === 'attachments-not-sendable', 'the send-attachment offer: a files row that cannot send ⇒ attachments-not-sendable');
  // controls: each rule removed in a patched copy turns its leg red
  const C1 = await lupRig('lup-c1', engCopy('lup-propose', "    if (fb) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: 'attachments-not-sendable'", "    if (false) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: 'attachments-not-sendable'"));
  ok(verdictOf(legRed(await lupLegs(C1), /propose refused by name/)), 'control: an engine whose propose does not refuse the file is red (propose not refused)');
  const C2 = await lupRig('lup-c2', engCopy('lup-card', '        if (fb) return { filesBlocked: fb };', '        if (false) return { filesBlocked: fb };'));
  ok(verdictOf(legRed(await lupLegs(C2), /approve card: the files row turned/)), 'control: an approve card without the warning is red');
  const C3 = await lupRig('lup-c3', engCopy('lup-foryou', "    if (to === 'sent') await speakPartial(p1);\n", ''));
  ok(verdictOf(legRed(await lupLegs(C3), /ONE For-you item/)), 'control: a partial send without the For-you item is red');
}
// ═══ ⑫ B-574d: the files are written off the loop ═══════════════════════════
// One propose may carry 25 MB. They are written off the loop, so the hub answers others meanwhile, and what decides who may send can change
// while the write runs: each leg holds that write, changes ONE thing, lets the write go and reads what became of the proposal.
console.log('⑫ B-574d: the files are written off the loop; who may send is asked behind that write; a refused one leaves nothing');
/** the next file laid into a stage of this rig waits for `go()`; `asked` = its write was asked for */
function heldWrite(R) {
  const real = fs.promises.writeFile;
  let go = null, seen = null;
  const asked = new Promise((r) => { seen = r; }), free = new Promise((r) => { go = r; });
  fs.promises.writeFile = async (f, ...rest) => { if (String(f).startsWith(path.join(R.filesDir, '.stage-'))) { seen(true); await free; } return real.call(fs.promises, f, ...rest); };
  return { asked, go: () => { fs.promises.writeFile = real; go(); } };
}
const SHARED = { kind: 'external', orgs: ['Ours', 'Theirs'] };
const OFF_AG = { kind: 'agent', id: 'off-agent', name: 'Worker', groups: [], msgLevelFor: () => 'none' };
/** the legs `rx` names, in this rig: each lays its own ground */
async function offLoopLegs(R, rx = /./) {
  const r = [], C = R.pick('acc'), ob = R.eng.store.outbox, me = { kind: 'agent', id: OFF_AG.id, name: OFF_AG.name }, team = { kind: 'group', id: 'T-off' };
  const grain = async (scope, list) => { const a = await R.eng.setGrain('acc', scope, { access: list }); if (!a.ok) throw new Error(`the harness: the access list was refused (${a.code}: ${a.why || a.error})`); };
  const conv = (authority, principal = me) => grain({ kind: 'conversation', convId: C }, authority ? [{ principal, authority }] : []), account = (authority) => grain({ kind: 'account' }, authority ? [{ principal: me, authority }] : []);
  const rows = () => Object.values(ob.snapshot().proposals), stages = () => R.onDisk().filter((n) => n.startsWith('.stage-')).length, sent = () => R.S.W.sent.length + R.S.W.composed.length;
  const row = (fn) => R.eng.store.index.update(() => fn(R.eng.store.index.entry('acc', C, { create: false }))), readAs = (cc) => row((en) => { en.convCaps = { ...en.convCaps, at: Number(en.convCaps.at) + 1, ...cc }; }), enabled = (on) => R.eng.store.adapters.update(() => { R.eng.store.adapters.live().adapters.find((x) => x.id === 'acc').enabled = on; });
  /** `start()` while the write of its file is held: `act()` then runs, the write goes on, and this is what came of it */
  const during = async (start, act = async () => {}) => {
    const n0 = rows().length, s0 = sent(), d0 = stages(), W = heldWrite(R);
    const p = start().then((ans) => ({ ans }), (err) => ({ threw: String((err && err.message) || err) }));
    const held = await Promise.race([W.asked, p.then(() => false)]), mid = { rows: rows().length - n0, disk: stages() - d0 };
    try { if (held) await act(); } finally { W.go(); }
    const end = await p, id = end.ans && end.ans.proposal && end.ans.proposal.id;
    return { held, mid, ...end, made: rows().length - n0, sent: sent() - s0, stages: stages() - d0, rec: id ? ob.snapshot().proposals[id] : null };
  };
  const reply = (text, by = OFF_AG) => () => R.eng.propose(by, 'acc', C, { text, attachments: [att('a.png', PNG)] });
  const mail = (text, by = OFF_AG) => () => R.eng.compose(by, 'acc', { to: 'a@example.com', subject: 'Files', text, attachments: [att('r.pdf', ZIP)] });
  const direct = async (principal = me) => { await R.eng.refreshConvCaps('acc', C); await R.eng.setPolicy('acc', C, 'direct'); await conv('send', principal); };
  const mailDirect = async () => { await R.eng.setAccountPolicy('acc', 'direct'); await account('send'); };
  const nothing = (x) => x.held === true && !!x.ans && !x.ans.ok && x.made === 0 && x.sent === 0 && x.stages === 0;
  const gone = (x) => nothing(x) && x.ans.code === 'not-found', off = (x) => nothing(x) && x.ans.code === 'send-not-available' && / is disabled$/.test(x.ans.error);
  const waits = (x, why = null) => x.held === true && !!x.ans && x.ans.ok && x.rec.state === 'awaiting-approval' && x.sent === 0 && x.stages === 0 && (!why || x.ans.decision.reasons.includes(why)), out = (x) => x.held === true && !!x.rec && x.rec.state === 'sent' && x.sent === 1 && x.stages === 0;
  const fills = () => ob.update((o) => { o.proposals['p-room-1'] = { id: 'p-room-1', adapterId: 'acc', convId: C, state: 'awaiting-approval', text: 'x', draftedBy: { ...me }, attachments: [{ n: 0, name: 'big.bin', bytes: 100e6, sha256: 'a'.repeat(64), mime: 'application/octet-stream', kind: 'file' }], at: clock, updatedAt: clock, history: [] }; });
  const full = async (start) => { const x = await during(start, fills); await ob.update((o) => { delete o.proposals['p-room-1']; }); return x; }, noRoom = (x) => x.held === true && !!x.ans && !x.ans.ok && x.ans.why === 'attachments-held' && x.made === 1 && x.stages === 0;
  /** how many stages `start` makes: an access that ended before the write */
  const madeBy = async (start) => { let n = 0; const mk = fs.promises.mkdtemp; fs.promises.mkdtemp = (...a) => { if (String(a[0]).startsWith(R.filesDir)) n++; return mk.apply(fs.promises, a); }; try { return { ans: await start(), n }; } finally { fs.promises.mkdtemp = mk; } };
  const LEGS = {
    'O1: while the file is written the hub answers others, the proposal has no record yet and its file lies in a stage; then it is sent with its bytes': async () => { await direct(); const x = await during(reply('while nothing changes'), () => R.eng.setPolicy('acc', C, 'direct')), s = R.S.W.sent[R.S.W.sent.length - 1]; return [out(x) && x.mid.rows === 0 && x.mid.disk === 1 && s.attachments[0].data.equals(PNG), x]; },
    'O2: the agent\'s access is taken away during the write ⇒ the uniform not-found: no record, nothing sent, no file left': async () => { await direct(); const x = await during(reply('access taken'), () => conv(null)); return [gone(x), x]; },
    'O3: the conversation\'s policy goes from direct to review during the write ⇒ it waits for the person, nothing sent': async () => { await direct(); const x = await during(reply('the policy turned'), () => R.eng.setPolicy('acc', C, 'review')); return [waits(x), x]; },
    'O4: the agent may only draft from now on (its access row turned during the write) ⇒ it waits for the person, by the reason `authority`': async () => { await direct(); const x = await during(reply('may draft alone'), () => conv('draft')); return [waits(x, 'authority'), x]; },
    'O5: another proposal of the agent fills its 100 MB during the write ⇒ attachments-held, no record of this one, no file left (a reply and a new message)': async () => { await direct(); await mailDirect(); const x = [await full(reply('no room left')), await full(mail('no room left'))]; return [x.every(noRoom), x]; },
    'O6: the record cannot be written ⇒ the verb says so and no file is left (a reply and a new message)': async () => { await direct(); await mailDirect(); const upd = ob.update, x = []; for (const start of [reply('the record fails'), mail('the record fails')]) { x.push(await during(start, async () => { ob.update = () => { ob.update = upd; return Promise.reject(new Error('the outbox cannot be written')); }; })); ob.update = upd; } return [x.every((y) => y.held === true && /cannot be written/.test(y.threw || '') && y.made === 0 && y.stages === 0), x]; },
    'O7: a new message is written the same way: sent when nothing changes; not-found with nothing left when the access to the account goes; waiting when the account\'s policy turns to review': async () => { await mailDirect(); const c0 = await during(mail('nothing changes')), cOff = await during(mail('access taken'), () => account(null)); await account('send'); const cRev = await during(mail('the policy turned'), () => R.eng.setAccountPolicy('acc', 'review')); return [out(c0) && gone(cOff) && waits(cRev), [c0, cOff, cRev]]; },
    'O8: an access that ended while the vendor was asked ⇒ not-found, and no file was written for it (a reply and a new message)': async () => { await direct(); await account(null); await row((en) => { delete en.convCaps; }); R.S.W.atConvCaps = async () => { R.S.W.atConvCaps = null; await conv(null); }; const a = await madeBy(reply('gone before')); await mailDirect(); R.S.W.atCaps = async () => { R.S.W.atCaps = null; await account(null); }; const b = await madeBy(mail('gone before')); return [[a, b].every((x) => !x.ans.ok && x.ans.code === 'not-found' && x.n === 0) && !R.S.W.atConvCaps && !R.S.W.atCaps, [a, b]]; },
    'O9: the account may no longer write there, and somebody read that during the write ⇒ refused by the verb\'s own words, nothing created': async () => { await direct(); const x = await during(reply('no longer a member'), () => readAs({ read: 'no', sendAs: [], why: 'not-a-member' })); return [nothing(x) && x.ans.code === 'send-not-available' && x.ans.why === 'not-a-member', x]; },
    'O10: the account is switched off during the write ⇒ refused by its name, nothing created (a reply and a new message)': async () => { await direct(); await mailDirect(); const x = []; for (const start of [reply('switched off'), mail('switched off')]) { x.push(await during(start, () => enabled(false))); await enabled(true); } return [x.every(off), x]; },
    'O11: an agent with access through its Task Group: sent while it is a member, not-found when it is taken out during the write': async () => { await direct(team); let groups = [team.id]; const by = { ...OFF_AG, id: 'off-member', groups: [team.id], groupsNow: () => ({ groups, inheritedGroups: [] }) }, a = await during(reply('a member', by)), b = await during(reply('taken out', by), async () => { groups = []; }); return [out(a) && gone(b), [a, b]]; },
    'O13: …and a new message of an agent whose Task Group holds the account': async () => { await mailDirect(); await grain({ kind: 'account' }, [{ principal: team, authority: 'send' }]); let groups = [team.id]; const by = { ...OFF_AG, id: 'off-member', groups: [team.id], groupsNow: () => ({ groups, inheritedGroups: [] }) }; try { const a = await during(mail('a member', by)), b = await during(mail('taken out', by), async () => { groups = []; }); return [out(a) && gone(b), [a, b]]; } finally { await account(null); } },
    'O12: the policy turns while the message answered is looked at, the last wait of a direct send ⇒ it waits for the person, nothing sent': async () => {
      // (its turn is found by a first answer: the look that is its last)
      await direct(); const to = R.eng.store.readTail('acc', C, { limit: 5 }).filter((m) => m && m.vendorId).pop(), look = R.eng.store.lookUpRecord, s0 = sent(); let n = 0, turn = 0;
      R.eng.store.lookUpRecord = async (...a) => { if (++n === turn) await R.eng.setPolicy('acc', C, 'review'); return look.apply(R.eng.store, a); };
      const answer = () => R.eng.propose(OFF_AG, 'acc', C, { text: 'an answer', replyTo: to.vendorId });
      try { const one = await answer(), looks = n; n = 0; turn = looks; const two = await answer(); return [one.ok && one.proposal.state === 'sent' && two.ok && two.proposal.state === 'awaiting-approval' && sent() === s0 + 1, { held: one.ok && one.proposal.state === 'sent' && looks > 0 && n === looks, looks, one: one.ok || one, two: two.ok ? two.decision : two }]; } finally { R.eng.store.lookUpRecord = look; }
    },
    'O14: a proposal that waits for the person in any case, whose agent loses its access during the write ⇒ not-found, no card, no file left': async () => { await direct(); await R.eng.setPolicy('acc', C, 'review'); const x = await during(reply('waits, and access taken'), () => conv(null)); return [gone(x), x]; },
    'O15: a reply into a thread, and the group is read as taking none during the write ⇒ refused by that name, nothing created': async () => { await direct(); const to = R.eng.store.readTail('acc', C, { limit: 5 }).filter((m) => m && m.vendorId).pop(), into = () => R.eng.propose(OFF_AG, 'acc', C, { text: 'into the thread', replyTo: to.vendorId, placement: 'thread', attachments: [att('a.png', PNG)] }), a = await during(into), b = await during(into, () => readAs({ threads: { replyInto: false, mode: null, why: 'topic-forbidden' } })); return [out(a) && nothing(b) && b.ans.code === 'topic-forbidden', [a, b]]; },
    'O16: the agent goes into another Task Group during the write ⇒ the record keeps the groups it is of now (a reply and a new message)': async () => { await direct(); await mailDirect(); const x = []; for (const start of [reply, mail]) { let groups = ['T-before']; x.push(await during(start('another group', { ...OFF_AG, groups, groupsNow: () => ({ groups, inheritedGroups: [] }) }), () => { groups = ['T-now']; })); } return [x.every((y) => out(y) && JSON.stringify(y.rec.drafterGroups) === '["T-now"]'), x]; },
    'O17: the account is removed during the write ⇒ not-found, nothing created (a reply and a new message)': async () => { await direct(); await mailDirect(); const ad = R.eng.store.adapters, x = []; for (const start of [reply('account removed'), mail('account removed')]) { let was = null; x.push(await during(start, () => ad.update(() => { const l = ad.live().adapters; was = l.splice(l.findIndex((a) => a.id === 'acc'), 1)[0]; }))); await ad.update(() => { ad.live().adapters.unshift(was); }); } return [x.every(gone), x]; },
    'O18: the second of two files cannot be written ⇒ the verb says so, nothing created, and the first one does not stay either (a reply and a new message)': async () => {
      await direct(); await mailDirect(); const two = [att('a.png', PNG), att('r.pdf', ZIP)], real = fs.promises.writeFile, x = [];
      for (const start of [() => R.eng.propose(OFF_AG, 'acc', C, { text: 'half', attachments: two }), () => R.eng.compose(OFF_AG, 'acc', { to: 'a@example.com', subject: 'Files', text: 'half', attachments: two })]) {
        let n = 0; const n0 = rows().length, s0 = sent(), d0 = stages(); fs.promises.writeFile = (f, ...a) => (String(f).startsWith(path.join(R.filesDir, '.stage-')) && ++n === 2 ? Promise.reject(new Error('the disk is full')) : real.call(fs.promises, f, ...a));
        try { x.push({ held: null, said: await start().then((a) => (a.ok ? 'ok' : a.code), (e) => e.message), n }); } finally { fs.promises.writeFile = real; } Object.assign(x[x.length - 1], { made: rows().length - n0, sent: sent() - s0, stages: stages() - d0 });
      }
      return [x.every((y) => y.n === 2 && y.said !== 'ok' && y.made === 0 && y.sent === 0 && y.stages === 0), x];
    },
    // (the last one: it sets the clock forward)
    'O20: a reply into a thread, and the group refuses somebody else\'s during the write (the row says so, and nobody read it anew) ⇒ refused by that name, nothing created': async () => { await direct(); const to = R.eng.store.readTail('acc', C, { limit: 5 }).filter((m) => m && m.vendorId).pop(); const x = await during(() => R.eng.propose(OFF_AG, 'acc', C, { text: 'into the thread again', replyTo: to.vendorId, placement: 'thread', attachments: [att('a.png', PNG)] }), () => row((en) => { en.convCaps = { ...en.convCaps, threads: { ...(en.convCaps.threads || {}), replyInto: false, why: 'topic-forbidden' } }; })); return [nothing(x) && x.ans.code === 'topic-forbidden', x]; },
    'O19: the working hours end during the write ⇒ it waits for the person, by the reason `off-hours` (a reply and a new message)': async () => {
      const was = clock, x = []; settings['channels.offHoursTz'] = 'UTC';
      try { for (const start of [reply('late'), mail('late')]) { clock = Date.UTC(2026, 9, 5, 17, 59, 59); await direct(); await mailDirect(); x.push(await during(start, () => { clock += 2000; })); } } finally { clock = was; delete settings['channels.offHoursTz']; }
      return [x.every((y) => waits(y, 'off-hours')), x];
    },
    // A1 to A5: an adapter that sends directly only where it is known who would see it (rig `audience`)
    'A1: the conversation is read as shared with another organization during the write, by somebody else\'s proposal ⇒ this one waits as well (reason audience), and its card says who would see it': async () => { R.S.W.audience = { kind: 'private' }; await direct(); const x = await during(reply('shared meanwhile'), () => readAs({ audience: SHARED })); return [waits(x, 'audience') && x.rec.audience.kind === 'external', x]; },
    'A3: …it becomes direct and somebody else reads who would see it, both during the write ⇒ sent on that reading, which the second asking has not forgotten': async () => { R.S.W.audience = { kind: 'private' }; await direct(); await R.eng.setPolicy('acc', C, 'review'); const x = await during(reply('direct and read'), async () => { await R.eng.setPolicy('acc', C, 'direct'); await readAs({ audience: { kind: 'private' } }); }); return [out(x), x]; },
    'A4: …it becomes direct and the row is changed by something that is no reading ⇒ it waits (reason audience)': async () => { R.S.W.audience = { kind: 'private' }; await direct(); await R.eng.setPolicy('acc', C, 'review'); const x = await during(reply('direct and touched'), async () => { await R.eng.setPolicy('acc', C, 'direct'); await row((en) => { en.convCaps = { ...en.convCaps, threads: { replyInto: false, mode: null, why: 'topic-forbidden' } }; }); }); return [waits(x, 'audience') && !x.rec.audience, x]; },
    'A5: somebody else\'s reading lands right behind the one this proposal asked for: shared with another organization ⇒ it waits (reason audience)': async () => {
      R.S.W.audience = { kind: 'private' }; await direct(); const ix = R.eng.store.index, upd = ix.update; let n = 0;
      const start = () => { ix.update = async (...a) => { const got = await upd.apply(ix, a); if (n++ === 0) { ix.update = upd; await readAs({ audience: SHARED }); } return got; }; return reply('read twice')(); };
      try { const x = await during(start); return [n === 1 && waits(x, 'audience') && x.rec.audience.kind === 'external', x]; } finally { ix.update = upd; }
    },
    'A2: the policy becomes direct only during the write: nobody read for this send who would see it ⇒ it waits (reason audience), and its card names no audience': async () => { R.S.W.audience = { kind: 'private' }; await direct(); await R.eng.setPolicy('acc', C, 'review'); const x = await during(reply('direct meanwhile'), () => R.eng.setPolicy('acc', C, 'direct')); return [waits(x, 'audience') && !x.rec.audience, x]; },
  };
  const guard0 = settings['channels.guardAttachmentsReview'];
  settings['channels.guardAttachmentsReview'] = false;
  try { for (const [name, leg] of Object.entries(LEGS)) if (rx.test(name)) { const [p, d] = await leg(); r.push([name, p === true, JSON.stringify(d).slice(0, 700), [].concat(d).every((x) => x.held !== false)]); } }
  finally { settings['channels.guardAttachmentsReview'] = guard0; }
  return r;
}
{
  const judged = async (name, opts, rx) => offLoopLegs(await rig(name, { ...opts, bare: true }), rx);
  for (const [n, p, d] of [...await judged('off-loop', {}, /^O/), ...await judged('off-loop-seen', { audience: true }, /^A/)]) ok(verdictOf(p), n, d);
  /** a copy with ONE line changed: every leg `rx` names is red, and by what it judges: the write it holds was held (but O1's, whose red is that there was none) */
  const redIn = async (tag, from, to, rx, what) => { const legs = await judged(`ctl-${tag}`, { engineMod: engCopy(tag, from, to), audience: /A\d/.test(rx.source) }, rx); ok(verdictOf(legs.length > 0 && legs.every(([n, p, , held]) => !p && (held || /^O1:/.test(n)))), what, JSON.stringify(legs.map(([n, p, d]) => [n.slice(0, 4), p, d.slice(0, 160)]))); };
  const FIRST = '    { const no = asItStands(); if (no) return no; }\n', LAST = '      const no = asItStands();\n      if (no) return no;\n    }\n';
  await redIn('off-sync', '    staged.dir = await OF.stage(store.dir, att.files);\n' + FIRST, "    { const fs1 = require('fs'), root1 = store.dir + '/outbox-files'; if (att.files.length) { fs1.mkdirSync(root1, { recursive: true }); staged.dir = fs1.mkdtempSync(root1 + '/.stage-'); for (const f of att.files) fs1.writeFileSync(staged.dir + '/' + f.n, f.data, { mode: 0o600 }); } }\n" + FIRST, /^O1:/, 'control: an engine that writes the files on the hub\'s loop is red (O1: no write was ever handed over)');
  await redIn('off-before', [['    staged.dir = await OF.stage(store.dir, att.files);\n' + FIRST, FIRST + '    staged.dir = await OF.stage(store.dir, att.files);\n'], [LAST, '    }\n']], null, /^O(2|3|4|9|10|11):/, 'control: an engine that asks who may send and then writes: every change during the write is missed (O2, O3, O4, O9, O10, O11 red)');
  await redIn('off-ahead', '    staged.dir = await OF.stage(store.dir, att.files);\n' + FIRST, FIRST + '    staged.dir = await OF.stage(store.dir, att.files);\n', /^O14:/, 'control: an engine that asks behind the write only what it is about to send files a card for an agent whose access is gone (O14 red)');
  await redIn('off-thread', 'const no = unsendable() || ((newer || shut) && intoThread ? threadRefused() : null);', 'const no = unsendable();', /^O15:/, 'control: an engine that does not ask the thread again sends into a group known by then to take no such reply (O15 red)');
  await redIn('off-thread-told', 'shut = noThreads(enBy.convCaps);', 'shut = false;', /^O20:/, 'control: …and one that asks only where somebody read it anew sends into a group that has just refused such a reply (O20 red)');
  const REC = 'draftedBy: drafter, ...drafterGroupsOf(by), authority, at: ', WAS = 'draftedBy: drafter, ...drafterGroupsOf(ctx), authority, at: ';
  await redIn('off-record', REC + 'Number(guards', WAS + 'Number(guards', /^O16:/, 'control: an engine that writes down the groups the request came with (O16 red)');
  await redIn('off-record-new', REC + 'cameAt', WAS + 'cameAt', /^O16:/, 'control: …and one that does so for a new message alone (O16 red)');
  await redIn('off-removed', 'const { en: enBy, rec: recBy } = convFor(adapterId, convId);', 'const enBy = convFor(adapterId, convId).en, recBy = rec;', /^O17:/, 'control: an engine that judges by the account as it stood before the write (O17 red)');
  await redIn('off-removed-new', 'recBy = adapterRecords().adapters.find((r) => r.id === adapterId) || null;\n    if (!recBy', 'recBy = rec;\n    if (!recBy', /^O17:/, 'control: …and for a new message alone (O17 red)');
  const OF_WAS = "const OF = require('../channel-outbox-files.js');", half = M.write('src/channel-outbox-files.js', anchored(SRC('src/channel-outbox-files.js'), '  catch (err) { await discard(dir); throw err; }\n', '  catch (err) { throw err; }\n', 'half-kept'), 'half-kept');
  await redIn('off-half', OF_WAS, `const OF = require(${JSON.stringify(half)});`, /^O18:/, 'control: a writer that stops half way and leaves what it had written (O18 red)');
  await redIn('off-hour', 'proposal: { ...v.proposal, authority }, now: now() });   // D2', 'proposal: { ...v.proposal, authority }, now: t });   // D2', /^O19:/, 'control: an engine that judges the hour the request came sends after the working hours (O19 red)');
  await redIn('off-hour-new', 'proposal: { ...v.proposal, authority }, now: now() });\n    const drafter', 'proposal: { ...v.proposal, authority }, now: t });\n    const drafter', /^O19:/, 'control: …and for a new message alone (O19 red)');
  await redIn('off-groups', "if (!ctx || typeof ctx.groupsNow !== 'function') return ctx;", 'return ctx;', /^O1[13]:/, 'control: an engine that keeps the Task Groups the request came with sends for an agent that was taken out (O11, O13 red)');
  await redIn('off-groups-new', 'const by = callerNow(ctx), recBy = adapterRecords()', 'const by = ctx, recBy = adapterRecords()', /^O13:/, 'control: …and one that keeps them for a new message alone (O13 red)');
  await redIn('off-look', LAST, '    }\n', /^O12:/, 'control: an engine that does not ask behind the look at the message answered sends under a policy that is no longer there (O12 red)');
  await redIn('off-room', '    const full = attachNoRoom(ctx, att.files);\n    if (full) return full;\n    // r3:', '    // r3:', /^O5:/, 'control: an engine that does not ask the room again lets an agent hold more than its 100 MB (O5 red)');
  await redIn('off-room-new', '    const full = attachNoRoom(ctx, att.files);\n    if (full) return full;\n    let created = null;\n    await store', '    let created = null;\n    await store', /^O5:/, 'control: …and so does one that forgets it for a new message (O5 red)');
  await redIn('off-left', 'return await proposeStaged(ctx, adapterId, convId, input, guards, staged); } finally { await OF.discard(staged.dir); }', 'return await proposeStaged(ctx, adapterId, convId, input, guards, staged); } finally { }', /^O(2|5|6):/, 'control: an engine that leaves a refused reply\'s files where they were written (O2, O5, O6 red)');
  await redIn('off-left-new', 'return await composeStaged(ctx, adapterId, input, guards, staged); } finally { await OF.discard(staged.dir); }', 'return await composeStaged(ctx, adapterId, input, guards, staged); } finally { }', /^O(5|6|7):/, 'control: …or a refused new message\'s (O5, O6, O7 red)');
  await redIn('off-new', '(agent && !stillSees(by, adapterId, null))) return', 'false) return', /^O7:/, 'control: an engine that does not ask behind a new message\'s write drafts for an agent whose access is gone (O7 red)');
  await redIn('off-first', '    if (!stillSees(callerNow(ctx), adapterId, convId)) return ACL.notFound();   // …and before it', '    // …and before it', /^O8:/, 'control: an engine that writes before it asks writes the files of an agent whose access had ended (O8 red)');
  await redIn('off-first-new', '    if (agent && !stillSees(callerNow(ctx), adapterId, null)) return', '    if (false) return', /^O8:/, 'control: …a new message\'s too (O8 red)');
  await redIn('off-kept', 'const newer = readAt(enBy.convCaps) > seenAt;', 'const newer = false;', /^A1:/, 'control: an engine that keeps its own older reading sends into a conversation known by then to be shared (A1 red)');
  await redIn('off-forgot', '!readAnew && !audienceRead', '!newer && !audienceRead', /^A3:/, 'control: an engine whose second asking forgets the reading that the first one took (A3 red)');
  await redIn('off-any-row', 'const newer = readAt(enBy.convCaps) > seenAt;', 'const newer = JSON.stringify(enBy.convCaps) !== JSON.stringify(enNow.convCaps);', /^A4:/, 'control: an engine that takes any change of the row for a reading sends on an audience that nobody read (A4 red)');
  await redIn('off-seen', 'if (heard) seenAt = readAt(fresh);', 'if (heard) seenAt = readAt(convFor(adapterId, convId).en.convCaps);', /^A5:/, 'control: an engine that takes what lies there for what it heard sends on the older of two readings (A5 red)');
  await redIn('off-unread', '!readAnew && !audienceRead && readWanted(recBy, enBy, by);', 'false;', /^A2:/, 'control: an engine that takes the kept audience for a policy that became direct meanwhile sends on it (A2 red)');
}
ok(verdictOf(legRed(await pathCli, /D4:/)), 'control: a CLI that reads the PATH after looking hangs on a FIFO swapped in (D4 red)');
R1.server.close();
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
