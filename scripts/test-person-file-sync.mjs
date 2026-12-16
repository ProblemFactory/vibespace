#!/usr/bin/env node
// test-person-file-sync — B-ddf3 (lane bl-scratch, 2026-11-21): THE «PERSON» FAMILY OF ROW B-9275, cured one site at a time.
// THE LAW (B-9275): a file's new bytes are on disk before its name points at them; a failed sync is a failed write, said to
// the person. FAST, in-process: each cured site runs for real on a scratch HOME, with the file system's calls RECORDED (the
// real calls still run) — the order is read from what the site did, never from its text.
//   ⓪ a mail message's copy (src/gmail-sync.js _writeMessage, FIRST by the coordinator's r1347): its file NAME is the «seen»
//     mark, so an empty copy would stay empty for good — written, synced once at its end and renamed on the thread pool (no
//     sync write on the loop); a failed sync is said by name, nothing renamed, the message not marked seen.
//     RED: today's writer (written on the loop, renamed with nothing synced).
//   ① a conversation transcript rescued in place (src/transcript-service.js rescue): the backup and the rewritten transcript
//     are synced BEFORE the swap, through the thread pool (no fsyncSync on the loop); a failed sync throws by name, nothing
//     swapped, the transcript's bytes as they were, the temp gone, the backup kept.
//     RED: today's rescue (the sync taken out): the swap happens with nothing synced, and a failed sync is never seen.
//   ② a CLI's own settings file (src/harness-config.js commitWrite / commitCreate — B-ddf3 unit 2 line 2): the shipped helper's
//     writer (every machine's, the hub's own since line 1) syncs its temp before the rename or the link; a failed sync is an
//     «error» receipt said by name, the file as it was, no temp left. RED: today's writer (both syncs taken out).
// The census of the renames (test-temp-rename-census) reads the sites «synced» (OWED_MAX 150 → 148 by unit 1; 146 → 144 by this unit, on the train's count).
//   ③–⑧ B-ddf3 unit 3 (lane bl-vault, 主开发 r4361): a copy from another machine (src/routes/files.js crossHostTransfer), a copy or
//     move across devices (src/safe-fs-worker.js), a DAV upload (src/webdav.js PUT), a design file (src/design-fs.js writeUser), a
//     Task Group export (src/task-groups.js exportToFile) and a published page (src/server/published-pages.js publishContent): each
//     synced ONCE before its rename, off the hub's loop; a PLACED refusal of the sync is said by name, nothing renamed, no temp left;
//     RED: each with the sync taken out. The census reads them «synced» (OWED_MAX 141 → 133, browser-serve's planned copy «derived»).
//   ⓓ and ③–⑧ the cure of line 1044 (主开发 r4634): ONE door, src/fd-close.js — line 1017's two names ONCE, byte for byte, and
//     syncUnsupportedLands beside them: a file system that does not do a sync (EINVAL, ENOTSUP, EOPNOTSUPP, ENOSYS) LANDS the file,
//     said ONCE a site; every other failure of the sync or of the CLOSE is a failed write. Each site also: a PLACED failure at the
//     close, a destination that already stands (byte for byte after each placed failure), and RED copies of the 31dca7dd2 form.
//     ⑦ two exports to one path at once (each its own temp); ⑧ the person's own Publish PLACED inside the content's write (one
//     source, one page), two re-publishes at once (one order), a page taken down mid-write (it stays down).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
// B-1db4's last round (主开发 r6726 2, law 9): the transfer's hub half asks the file pool by lstat (`standing`) — never a synchronous
// test on the hub's loop; this suite's requests carry a pool that answers that one question (any other op is refused loudly)
const STANDING_POOL = { call: async (op, x) => { if (op !== 'standing') throw new Error(`the suite: an unexpected pool op ${op}`); return { stands: ((x && x.paths) || []).map((q) => { try { fs.lstatSync(q); return true; } catch { return false; } }) }; } };

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('person-file-sync', REPO);
const ROOT = scratch('person-file-sync');
fs.mkdirSync(ROOT, { recursive: true });
let seq = 0;   // each run's own folder

// THE RECORDER: the real fs calls run; each one this law is about is written down in order. `fail(kind, p)` PLACES an answer at a
// call: false = none; true = a failed call (EIO); a string = a failed call with THAT code (EINVAL: a file system that does not do a
// sync); a function = a placed HOLD (run and awaited inside the call, then the call goes on). Kinds: sync and close (a handle of
// fs.promises.open), fsyncSync and closeSync (a number fs.openSync gave), rename (fs.promises.rename: a HOLD only)
// the gate's egress sampler (scripts/egress-sampler.cjs) appends its OWN lines to its own file when a child of an earlier leg ends —
// appendFileSync goes through writeFileSync, so a recorder window can catch it: that file is the harness's, never a person's
const EGRESS_FILE = process.env.VIBESPACE_SUITE_EGRESS_FILE || '', egressOwn = (p) => !!EGRESS_FILE && (String(p) === EGRESS_FILE || String(p) === `${EGRESS_FILE}.child.cjs`);
async function recorded(fn, fail = () => false) {
  const log = [], P = fs.promises, keep = { open: P.open, rename: P.rename, unlink: P.unlink, renameSync: fs.renameSync, fsyncSync: fs.fsyncSync, closeSync: fs.closeSync, linkSync: fs.linkSync, openSync: fs.openSync, writeFileSync: fs.writeFileSync, copyFileSync: fs.copyFileSync };
  const fdPath = new Map(), base = (p) => path.basename(String(p));
  const refused = (kind, p, f) => { const code = typeof f === 'string' ? f : 'EIO'; log.push(`FAILED ${kind} ${base(p)}`); return Object.assign(new Error(`${code}: a planted failed ${kind}`), { code }); };
  P.open = async (p, ...a) => {
    const h = await keep.open.call(P, p, ...a), sync0 = h.sync.bind(h), close0 = h.close.bind(h), read0 = h.read.bind(h);
    h.read = async (...r) => { const f = fail('read', p); if (typeof f === 'function') await f(); else if (f) throw refused('read', p, f); return read0(...r); };   // B-ddf3 (r5760): a read placed (a failure, or a HOLD)
    h.sync = async () => { const f = fail('sync', p); if (typeof f === 'function') await f(); else if (f) throw refused('sync', p, f); log.push(`sync ${base(p)}`); return sync0(); };
    h.close = async () => { const f = fail('close', p); if (typeof f === 'function') await f(); else if (f) { await close0().catch(() => { }); throw refused('close', p, f); } log.push(`close ${base(p)}`); return close0(); };
    return h;
  };
  fs.openSync = (p, ...a) => { const fd = keep.openSync(p, ...a); fdPath.set(fd, p); return fd; };
  fs.fsyncSync = (fd) => { const p = fdPath.get(fd) || '?', f = fail('fsyncSync', p); if (typeof f === 'function') f(); else if (f) throw refused('fsyncSync', p, f); log.push(`fsyncSync ${base(p)}`); return keep.fsyncSync(fd); };
  fs.closeSync = (fd) => { if (!fdPath.has(fd)) return keep.closeSync(fd); const p = fdPath.get(fd), f = fail('closeSync', p); fdPath.delete(fd); if (f && typeof f !== 'function') { keep.closeSync(fd); throw refused('closeSync', p, f); } return keep.closeSync(fd); };
  fs.renameSync = (a, b) => { log.push(`rename ${base(a)}`); return keep.renameSync(a, b); };
  P.rename = async (a, b) => { const f = fail('rename', a); if (typeof f === 'function') await f(); log.push(`rename ${base(a)}`); return keep.rename.call(P, a, b); };
  P.unlink = async (a) => { const f = fail('unlink', a); if (typeof f === 'function') await f(); log.push(`unlink ${base(a)}`); return keep.unlink.call(P, a); };   // B-ddf3 (r5680): a HOLD only (a take-down placed during a twin's removal)
  fs.writeFileSync = (p, ...a) => { if (!egressOwn(p)) log.push(`writeFileSync ${base(p)}`); return keep.writeFileSync(p, ...a); };
  fs.linkSync = (a, b) => { log.push(`link ${base(a)}`); return keep.linkSync(a, b); };
  fs.copyFileSync = (a, b, ...m) => { const f = fail('copyFileSync', b); if (f && typeof f !== 'function') { const src = fs.readFileSync(a); keep.writeFileSync(b, src.subarray(0, src.length >> 1)); throw refused('copyFileSync', b, f); } log.push(`copyFileSync ${base(b)}`); return keep.copyFileSync(a, b, ...m); };   // B-ddf3 (r5680): the release's in-place snapshot, on the loop; a PLACED failure tears it mid-copy (half the new bytes over the file, as a full disk leaves it)
  try { const r = await fn(); return { log, r }; } catch (e) { return { log, err: e }; } finally { Object.assign(P, { open: keep.open, rename: keep.rename, unlink: keep.unlink }); Object.assign(fs, { renameSync: keep.renameSync, fsyncSync: keep.fsyncSync, closeSync: keep.closeSync, linkSync: keep.linkSync, openSync: keep.openSync, writeFileSync: keep.writeFileSync, copyFileSync: keep.copyFileSync }); }
}
const before = (log, a, b) => log.indexOf(a) >= 0 && log.indexOf(b) >= 0 && log.indexOf(a) < log.indexOf(b);

// ── ⓪ a mail message's copy ────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⓪ a mail message\'s copy (src/gmail-sync.js _writeMessage)');
const GM_REL = 'src/gmail-sync.js', GM = fs.readFileSync(path.join(REPO, GM_REL), 'utf8');
async function mailRun(mod, fail) {
  const dir = path.join(ROOT, `mail-${++seq}`), raw = Buffer.from('Subject: a planted message\r\n\r\n' + 'x'.repeat(64 * 1024)), seen = new Set();
  fs.mkdirSync(dir, { recursive: true });
  const { GmailSync } = require(mod), g = Object.create(GmailSync.prototype);
  g._api = async () => ({ raw: raw.toString('base64url'), internalDate: String(Date.UTC(2026, 10, 21, 9, 30)), labelIds: ['INBOX'] });
  const out = await recorded(() => g._writeMessage({ cfg: { dir, groupBy: '' }, count: 0 }, 'id1', seen), fail);
  const files = fs.readdirSync(dir), eml = files.find((f) => f.endsWith('_id1.eml'));
  return { ...out, seen: seen.has('id1'), files, bytes: eml ? fs.readFileSync(path.join(dir, eml)) : null, raw };
}
{
  const m = await mailRun(path.join(REPO, GM_REL));
  ok(!m.err && m.seen && !!m.bytes && m.bytes.equals(m.raw), 'the message lands whole under its name and is marked seen', m.err ? m.err.message : m.files.join(', '));
  ok(before(m.log, 'sync .tmp-id1', 'rename .tmp-id1') && !m.log.some((x) => /^(writeFileSync|fsyncSync) /.test(x)), 'its bytes are synced ONCE at their end, BEFORE the rename — on the thread pool, no sync write on the loop', m.log.join(' → '));
  const f = await mailRun(path.join(REPO, GM_REL), (k, p) => k === 'sync' && /\.tmp-id1$/.test(String(p)));
  ok(!!f.err && /gmail: message id1 could not be put on disk \(EIO\) — not saved/.test(f.err.message), 'a failed sync is a failed copy, said by name', f.err ? f.err.message : 'NO ERROR');
  ok(!f.seen && f.files.length === 0 && !f.log.some((x) => x.startsWith('rename')), '…nothing renamed, no temp left, the message NOT marked seen (the next pass fetches it again)', `${f.files.join(', ') || 'no file'} · ${f.log.join(' → ')}`);
  const todayGm = anchored(GM, /\n    \/\/ B-ddf3 \(THE LAW of B-9275[\s\S]*?await fs\.promises\.rename\(tmp, /, "\n    fs.writeFileSync(tmp, raw);\n    fs.renameSync(tmp, ", 'today: the message written on the loop, renamed with nothing synced');
  const t = await mailRun(MC.write(GM_REL, todayGm, 'today-mail'));
  ok(!t.err && t.seen && t.log.includes('writeFileSync .tmp-id1') && !t.log.some((x) => x.startsWith('sync')), 'RED (today\'s writer): written on the loop and renamed with nothing synced — the order leg above reads it', t.log.join(' → '));
}

// ── ① the transcript rescued in place ────────────────────────────────────────────────────────────────────────────────────────
console.log('① a conversation transcript rescued in place (src/transcript-service.js rescue)');
const TS_REL = 'src/transcript-service.js', TS = fs.readFileSync(path.join(REPO, TS_REL), 'utf8');
// 主开发 r10125 (lane bl-scratch): the rescue's backup and swap run on ITS OWN WORKER now (src/transcript-rescue-worker.js) — here its op
// runs IN PLACE (the rescue's `call` seam) so this process records its calls; the holder check answers «nobody» (the `ask` seam: fuser's
// own exit 1 — the starter's road is test-rescue-off-loop-real's)
const RW_REL = 'src/transcript-rescue-worker.js', RW = fs.readFileSync(path.join(REPO, RW_REL), 'utf8');
const nobody = async () => ({ started: true, code: 1, stdout: '', stderr: '' });
const inPlace = (wm) => async (op, q) => require(wm).runOp(op, q).result;
async function rescueRun(mod, fail, wm = path.join(REPO, RW_REL), callOv = null) {
  const home = path.join(ROOT, `home-${++seq}`), cid = '11111111-2222-3333-4444-555555555555';
  const proj = path.join(home, '.claude', 'projects', '-tmp-x');
  fs.mkdirSync(proj, { recursive: true });
  const fp = path.join(proj, cid + '.jsonl');
  const rec = (u, p, text) => JSON.stringify({ type: 'user', uuid: u, parentUuid: p, sessionId: cid, message: { role: 'user', content: [{ type: 'text', text: text || 'ok' }] } });
  const bytes = [rec('u1', null), rec('u2', 'u1', 'M'.repeat(12 * 1024)), rec('u3', 'u2')].join('\n') + '\n';
  fs.writeFileSync(fp, bytes);
  const HOME0 = process.env.HOME;
  process.env.HOME = home;   // the transcript is found under $HOME/.claude/projects
  try {
    const svc = require(mod).createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
    const out = await recorded(() => svc.rescue({ sessionId: cid, cwd: '/tmp/x', backend: 'claude' }, { maxLineBytes: 4096, call: callOv || inPlace(wm), ask: nobody }), fail);
    const left = fs.readdirSync(proj);
    return { ...out, fp, bytes, now: fs.readFileSync(fp, 'utf8'), tmpLeft: left.some((n) => /\.rescue-tmp(-\d+)?$/.test(n)),   // r10792 R1: a rescue's temp has a name of its own
      backups: left.filter((f) => f.includes('.pre-rescue-')) };
  } finally { process.env.HOME = HOME0; }
}
{
  const live = await rescueRun(path.join(REPO, TS_REL));
  const L = live.log, backup = live.backups[0] || '?', stage = backup + '.stage', tmpN = ((L.find((x) => /^rename .*\.rescue-tmp-\d+$/.test(x)) || '').replace(/^rename /, '')) || '?';   // r10792 R1: its own name
  ok(!live.err && !!live.r && live.r.replaced === 1, `the rescue stubs the oversized record (${live.err ? live.err.message : JSON.stringify({ replaced: live.r.replaced, lines: live.r.lines })})`);
  ok(before(L, `fsyncSync ${stage}`, `link ${stage}`) && before(L, `link ${stage}`, `rename ${tmpN}`) && before(L, `fsyncSync ${tmpN}`, `rename ${tmpN}`),
    'the backup is synced BEFORE its name points at it (its stage synced, then linked to its name), and the rewritten transcript BEFORE the swap', L.join(' → '));
  console.log(`    the order: ${L.join(' → ')}`);
  const body = TS.slice(TS.indexOf('  async function rescue(ref'), TS.indexOf('  /** lane chat-attachments-persist (the cut)'));
  ok(body.length > 2000 && !/\bfs\.\w+Sync\(/.test(body) && !/\bexecFileSync\(/.test(body), 'the syncs — and every other file call of the rescue — run on ITS WORKER (主开发 r10125): the rescue\'s own code on the loop makes no synchronous call', body.length);
  for (const [what, failOn, kept] of [['the rewritten transcript', (k, p) => k === 'fsyncSync' && /\.rescue-tmp-\d+$/.test(String(p)), 1], ['its backup', (k, p) => k === 'fsyncSync' && /\.pre-rescue-\d+\.stage$/.test(String(p)), 0]]) {
    const f = await rescueRun(path.join(REPO, TS_REL), failOn);
    ok(!!f.err && /could not be put on disk \(EIO\)/.test(f.err.message) && f.err.message.includes(what) && /nothing was replaced/.test(f.err.message),
      `a failed sync of ${what} is a failed rescue, said by name`, f.err ? f.err.message : 'NO ERROR');
    ok(f.now === f.bytes && !f.tmpLeft && f.backups.length === kept && !f.log.some((x) => x.startsWith('rename')),
      `…and nothing is swapped: the transcript's bytes as they were, the temp gone, ${kept ? 'the backup kept' : 'no backup left (its stage removed)'} (${f.backups.length})`, f.log.join(' → '));
  }
  // RED: today's rescue — the worker's two syncs taken out (anchored: a moved line fails by name)
  const todayRw = anchored(anchored(RW, "    try { fs.fsyncSync(out); } catch (e) { e.stage = 'sync'; throw e; }", '', 'today: the backup swapped with nothing synced'), "h = fs.openSync(tmp, 'r+'); fs.fsyncSync(h);", "h = fs.openSync(tmp, 'r+');", 'today: the temp swapped with nothing synced');
  const today = await rescueRun(path.join(REPO, TS_REL), undefined, MC.write(RW_REL, todayRw, 'today-rescue'));
  ok(!today.err && !today.log.some((x) => x.startsWith('fsyncSync')) && today.log.some((x) => x.startsWith('rename')), 'RED (today\'s rescue): the swap happens with nothing synced — the leg above reads it', today.log.join(' → '));
  const todayFail = await rescueRun(path.join(REPO, TS_REL), (k, p) => k === 'fsyncSync' && /\.rescue-tmp-\d+$/.test(String(p)), MC.write(RW_REL, todayRw, 'today-rescue-fail'));
  ok(!todayFail.err && todayFail.now !== todayFail.bytes, 'RED (today\'s rescue): a failing disk is never asked, the transcript is swapped anyway', todayFail.err ? todayFail.err.message : 'swapped');
}

// ①w r7308 THE WHOLE-BYTES LAW (主开发 r7297 / r7308 / r7322, lane card-door-in-chat; lane lg-rewind's r7287): the rescue's read of the
// transcript that ends EARLY (the file cut under it — placed in the rewrite's own reads, 主开发 r10792 P1: the rewrite is the worker's, here
// in place: its reads past half the file answer nothing) replaces NOTHING: refused by name, the transcript as it was, the temp gone, the
// backup kept. RED CONTROL: the release's rescue (the worker's whole-bytes check cut) swaps the short temp over the transcript
{
  const early = (wm) => async (op, q) => {
    const M = require(wm);
    if (op !== 'rewrite') return M.runOp(op, q).result;
    const half = Math.floor(fs.statSync(q.fp).size / 2), r0 = fs.readSync;
    fs.readSync = function (fd, buf, off, len, pos) { if (typeof pos === 'number') { if (pos >= half) return 0; len = Math.min(len, half - pos); } return r0.call(this, fd, buf, off, len, pos); };   // its reads end at half the file (a file under one piece too)
    try { return M.runOp(op, q).result; } finally { fs.readSync = r0; }
  };
  const e1 = await rescueRun(path.join(REPO, TS_REL), undefined, undefined, early(path.join(REPO, RW_REL)));
  ok(!!e1.err && /read \d+ of \d+ bytes/.test(e1.err.message) && /nothing was replaced/.test(e1.err.message) && e1.now === e1.bytes && !e1.tmpLeft && e1.backups.length === 1,
    `①w a rescue whose read ended early replaces nothing — said by name («${e1.err && e1.err.message.slice(0, 90)}»), the transcript as it was, the temp gone, the backup kept`, e1.err ? e1.err.message : 'NO ERROR');
  const relWB = MC.write(RW_REL, anchored(RW, "    if (at && pos !== at.size) throw coded(`read ${pos} of ${at.size} bytes`, 'RESCUE_SHORT_READ', { stage: 'law' });\n", '', 'r7308 the release: no whole-bytes check'), 'release-whole-bytes');
  const e2 = await rescueRun(path.join(REPO, TS_REL), undefined, undefined, early(relWB));
  ok(!e2.err && e2.now !== e2.bytes && !e2.now.includes('"uuid":"u3"'), 'RED (the release\'s rescue, the worker\'s check cut): the short temp is swapped over the transcript — its last lines lost', e2.err ? e2.err.message : `now ${e2.now.length} of ${e2.bytes.length} bytes`);
}

// ── ② a CLI's own settings file ──────────────────────────────────────────────────────────────────────────────────────────────
console.log('② a CLI\'s own settings file (src/harness-config.js commitWrite / commitCreate — the shipped helper\'s writer)');
const HC_REL = 'src/harness-config.js', HCT = fs.readFileSync(path.join(REPO, HC_REL), 'utf8');
const PLAN = { v: 1, files: [{ harness: 'claude', id: 'settings', rel: ['.claude', 'settings.json'], format: 'json', createIfMissing: 'dir-exists', set: [{ key: 'transcriptRetentionDays', path: ['cleanupPeriodDays'], value: 36500 }] }] };
async function cliRun(mod, { exists = true, fail, mode = null } = {}) {
  const home = path.join(ROOT, `home-${++seq}`), dir = path.join(home, '.claude'), file = path.join(dir, 'settings.json');
  fs.mkdirSync(dir, { recursive: true });
  const was = exists ? JSON.stringify({ model: 'opus', cleanupPeriodDays: 30 }, null, 2) + '\n' : null;
  if (was !== null) { fs.writeFileSync(file, was); if (mode != null) fs.chmodSync(file, mode); }
  const out = await recorded(() => require(mod).applyConfigPlan(PLAN, { home }), fail);
  const receipt = out.r && out.r.receipts && out.r.receipts[0];
  return { ...out, receipt, was, now: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null, mode: fs.existsSync(file) ? fs.statSync(file).mode & 0o777 : null, tmpLeft: fs.readdirSync(dir).some((f) => f.endsWith('.tmp')) };
}
{
  for (const [road, exists, last] of [['an existing file (commitWrite)', true, 'rename settings.json.tmp'], ['a created file (commitCreate)', false, 'link settings.json.tmp']]) {
    const live = await cliRun(path.join(REPO, HC_REL), { exists });
    ok(!live.err && live.receipt && live.receipt.state === 'applied' && JSON.parse(live.now).cleanupPeriodDays === 36500 && before(live.log, 'fsyncSync settings.json.tmp', last) && !live.tmpLeft,
      `${road}: the temp is synced BEFORE its name points at it, the key applied, no temp left`, live.log.join(' → '));
    const f = await cliRun(path.join(REPO, HC_REL), { exists, fail: (k, p) => k === 'fsyncSync' && /settings\.json\.tmp$/.test(String(p)) });
    ok(!f.err && f.receipt && f.receipt.state === 'error' && /settings\.json: the new settings could not be put on disk \(EIO\) — not written, the file is as it was/.test(f.receipt.reason || ''),
      `${road}: a failed sync is a failed write, said by name in the receipt the hub reads («could not be put on disk (EIO) — not written»)`, f.receipt);
    ok(f.now === f.was && !f.tmpLeft && !f.log.some((x) => x === last), `${road}: …and the file is as it was (${f.was === null ? 'still absent' : 'its bytes unchanged'}), no temp left, nothing renamed or linked`, f.log.join(' → '));
  }
  // the shipped helper embeds THIS text: every machine's helper writes the same way (test-claude-retention pins the embed too)
  ok(fs.readFileSync(path.join(REPO, 'data/bin/vibespace-hook-register.mjs'), 'utf8').includes(HCT), 'the shipped helper (data/bin/vibespace-hook-register.mjs) carries this writer byte for byte');
  // RED: today's writer — both syncs taken out (anchored: a moved line fails by name)
  const SYNC_LINE = "    try { fs.fsyncSync(fd); } catch (e) { throw syncRefused(tmp, file, e); }\n";
  const todayHc = anchored(anchored(HCT, '  ' + SYNC_LINE, '', 'today: commitCreate links with nothing synced'), SYNC_LINE, '', 'today: commitWrite renames with nothing synced');   // commitCreate's (deeper) line first: the shallower anchor is a substring of it
  for (const [road, exists, last] of [['commitWrite', true, 'rename settings.json.tmp'], ['commitCreate', false, 'link settings.json.tmp']]) {
    const t = await cliRun(MC.write(HC_REL, todayHc, `today-${road}`), { exists, fail: (k, p) => k === 'fsyncSync' && /settings\.json\.tmp$/.test(String(p)) });
    ok(t.receipt && t.receipt.state === 'applied' && !t.log.some((x) => x.startsWith('fsyncSync')) && t.log.includes(last),
      `RED (today's ${road}): the name points at a temp nothing synced, and a failing disk is never asked — the legs above read it`, t.log.join(' → '));
  }
  // r2814: A READ-ONLY SETTINGS FILE (no owner write bit: 0444, 0400) IS STILL REPLACED, as in the release (a rename needs the folder's
  // permission only): ONE descriptor writes the bytes, sets the mode and syncs them — never a second open the mode refuses
  const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;   // a mode does not stop root's open: the RED reads only unprivileged
  const SECOND_OPEN = anchored(HCT, /  const fd = fs\.openSync\(tmp, 'w', mode == null \? 0o666 : mode\);\n  try \{\n    fs\.writeFileSync\(fd, out\);\n    if \(mode != null\) fs\.fchmodSync\(fd, mode\);[^\n]*\n    try \{ fs\.fsyncSync\(fd\); \} catch \(e\) \{ throw syncRefused\(tmp, file, e\); \}\n  \} finally \{ fs\.closeSync\(fd\); \}\n/,
    "  fs.writeFileSync(tmp, out, mode == null ? undefined : { mode });\n  if (mode != null) fs.chmodSync(tmp, mode);\n  try { const fd = fs.openSync(tmp, 'r+'); try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); } } catch (e) { throw syncRefused(tmp, file, e); }\n", 'line 534: a second open of the temp to sync it');
  for (const ro of [0o444, 0o400]) {
    const r = await cliRun(path.join(REPO, HC_REL), { exists: true, mode: ro });
    ok(!!(!r.err && r.receipt && r.receipt.state === 'applied' && JSON.parse(r.now).cleanupPeriodDays === 36500 && r.mode === ro && before(r.log, 'fsyncSync settings.json.tmp', 'rename settings.json.tmp') && !r.tmpLeft),
      `a read-only settings file (0${ro.toString(8)}) is still replaced: the key applied, its mode kept (0${ro.toString(8)}), the sync recorded before the rename, no temp left`, { log: r.log.join(' → '), mode: r.mode && r.mode.toString(8), receipt: r.receipt });
    const rm = await cliRun(MC.write(HC_REL, SECOND_OPEN, `second-open-${ro.toString(8)}`), { exists: true, mode: ro });
    ok(isRoot || !!(rm.receipt && rm.receipt.state === 'error' && /could not be put on disk \(EACCES\)/.test(rm.receipt.reason || '') && rm.now === rm.was),
      isRoot ? `RED (line 534's second open, 0${ro.toString(8)}): not read as root — a mode does not stop root's open; it is read where the suite runs unprivileged (the test machine, the hosted runner)`
        : `RED (line 534's second open, 0${ro.toString(8)}): the write that worked in the release is REFUSED («could not be put on disk (EACCES)»), the file left as it was`, rm.receipt);
  }
}


// ── B-ddf3 unit 3 (lane bl-vault, 主开发 r4361; its cure, r4634): six more «person» sites, each run for real on a scratch folder, its fs
//    calls RECORDED. At each: the live road (synced before the rename); a PLACED failure at the sync and at the CLOSE (said by name,
//    nothing renamed, no temp left), on a new name and over a destination that already STANDS (byte for byte as it was after each); a
//    PLACED «no sync» answer (the file lands, said ONCE a site); RED copies: the sync taken out (today's order), and the door's reading
//    taken out (the 31dca7dd2 form: a folder whose file system does not do a sync refused the person's file) ──
const { Readable } = await import('node:stream');
const without = (text, re, why) => anchored(text, re, '', why);   // a red copy: a block taken out (anchored: a moved line fails by name)
const tmpLeft = (dir, re) => fs.readdirSync(dir).filter((n) => re.test(n));
const OLD = Buffer.from('the person\'s own bytes, standing there before\n'.repeat(64));
const said = [];   // the sites' own sink (the hub's journal: console.warn), read for «said once a site»
{ const warn0 = console.warn; console.warn = (...a) => { const s = a.map(String).join(' '); said.push(s); if (!/its file system does not do a sync/.test(s)) warn0.apply(console, a); }; }
const saidOf = (where) => said.filter((s) => s.includes(`${where}: its file system does not do a sync (`));
const SITE = {
  cht: { where: 'a copy between machines', tag: 'files', then: 'fault = se;' },
  sfw: { where: 'a copy across devices', tag: 'safe-fs', then: 'fault = se;' },
  dav: { where: 'a WebDAV upload', tag: 'webdav', then: 'fault = se;' },
  dfs: { where: 'a design file', tag: 'design', then: 'throw se;', own: "if (!(se && NO_SYNC.has(se.code))) throw se; if (!noSyncSaid) { noSyncSaid = true; try { console.warn(`[design] ${noSyncWords('a design file', se.code)}`); } catch { } } }", ownTo: 'throw se; }' },   // the DEVICE's own reading (r4675): never the hub's helper
  tg: { where: 'a Task Group export', tag: 'task-groups', then: 'fault = se;' },
  pp: { where: 'a published page', tag: 'pages', then: 'fault = se;' },
};
const doorCall = (s) => "if (!FC.syncUnsupportedLands(se, '" + s.where + "', (l) => console.warn(`[" + s.tag + "] ${l}`))) " + s.then;   // stale-pins: kept (the five HUB sites' door call; design-fs keeps its OWN reading since r4675 — its red is SITE.dfs.own)
const noDoor = (text, s) => s.own ? anchored(text, s.own, s.ownTo, `the 31dca7dd2 form at ${s.where}: no sync at all is a refused file`) : anchored(text, doorCall(s), s.then, `the 31dca7dd2 form at ${s.where}: no sync at all is a refused file`);
// «said once a site»: the FIRST no-sync answer at a site says its words once (the site's name and the code, no path); a later one, nothing
function saidOnce(s, code, before, what) {
  const now = saidOf(s.where);
  ok(now.length === 1 && before === 0 && now[0].includes(`${s.where}: its file system does not do a sync (${code}) — its new bytes took their name unsynced`) && !/\/(tmp|var|home)\//.test(now[0]),
    `${what}: said ONCE in the site's own sink — «${s.where}: its file system does not do a sync (${code}) …», no path`, now);
}

// ⓓ THE DOOR (src/fd-close.js): line 1017's two names ONCE, byte for byte, and this unit's one function beside them
console.log('ⓓ the door (src/fd-close.js): SYNC_UNSUPPORTED and its words as the helper writes them (line 1017\'s, its comment by line 2296), once; syncUnsupportedLands');
{
  const FC_REL = 'src/fd-close.js', FCT = fs.readFileSync(path.join(REPO, FC_REL), 'utf8');
  // THE MEETING (主开发 r4635): line 1017 (lane bl-jobs, B-bcb8 unit B) adds these lines at this place; this unit adds the same lines.
  // The united file declares them ONCE, as line 1017 writes them — a second declaration, or one letter apart, is red here
  const L1017 = "/** THE codes of a sync the file system REFUSES TO DO AT ALL (r4474): EINVAL — the kernel's own answer for a file system with no fsync\n *  operation at all (Linux vfs_fsync_range), and fsync(2)'s for a file kind that cannot be synced; ENOTSUP / EOPNOTSUPP — a file\n *  system (some network and FUSE ones) answering that it does not support the operation (one number on Linux, two names elsewhere);\n *  ENOSYS — the call itself not implemented (Linux's FUSE layer turns a daemon's ENOSYS into success; another kernel may pass it on).\n *  EVERY OTHER CODE (EIO, ENOSPC, EDQUOT, EROFS, an unknown one) is where a WRITE error first shows on a network folder: the bytes may\n *  not be there — a FAILED WRITE. ONE SET FOR BOTH DOORS (主开发 r5010): the store writer's thread (src/store-writer-worker.js) reads THIS\n *  constant, no second list. The kernel's own code, read at v7.0.14: fs/sync.c vfs_fsync_range answers -EINVAL when the file's\n *  operations have no fsync; fs/fuse/file.c fuse_fsync turns a daemon's -ENOSYS into success and asks it no more */\nconst SYNC_UNSUPPORTED = new Set(['EINVAL', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS']);\n/** THE words of a sync the file system does not do (the one spelling) */\nfunction syncUnsupportedWords(where, code) { return `${where}: its file system does not do a sync (${code}) — its new bytes took their name unsynced`; }\n";   // r5346: the block as the helper writes it at the train's candidate 4d78a1334 — line 1017's set and words, its comment reworded by line 2296 (nl-mounts: the store writer reads the same constant)
  const oneBlock = (text) => text.split(L1017).length === 2 && (text.match(/\bconst SYNC_UNSUPPORTED\b/g) || []).length === 1 && (text.match(/\bfunction syncUnsupportedWords\b/g) || []).length === 1;
  ok(oneBlock(FCT), 'the set and its words stand ONCE, byte for byte as the helper writes them at the candidate (its comment, the four codes, the words: line 1017\'s, the comment reworded by line 2296)');
  const twice = FCT.replace(L1017, L1017 + '\n' + L1017), letter = FCT.replace("'ENOSYS']);", "'ENOSIS']);"), moved = FCT.replace(L1017, L1017.replace('took their name unsynced', 'took its name unsynced'));
  ok(!oneBlock(twice) && !oneBlock(letter) && !oneBlock(moved) && twice !== FCT && letter !== FCT && moved !== FCT, 'CONTROL: declared twice, one code a letter apart, or the words a word apart — each is red');
  ok(!/require\((?!['"]fs['"])[^)]*\)/.test(FCT.replace(/^\s*(\/\/|\*).*$/gm, '')), 'the door still requires node\'s fs only (the wrappers load it eagerly)');
  const FCM = require(path.join(REPO, FC_REL)), heard = [], hear = (l) => heard.push(l), e = (code) => Object.assign(new Error(`${code}: made up`), { code });
  ok([...FCM.SYNC_UNSUPPORTED].sort().join(',') === 'EINVAL,ENOSYS,ENOTSUP,EOPNOTSUPP', 'exactly four codes mean «this file system does not do a sync»', [...FCM.SYNC_UNSUPPORTED]);
  const lands = ['EINVAL', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].map((c) => FCM.syncUnsupportedLands(e(c), 'a made-up site', hear));
  ok(lands.every((x) => x === true) && heard.length === 1 && heard[0] === FCM.syncUnsupportedWords('a made-up site', 'EINVAL'), 'each of the four LANDS (true); the words said ONCE a site, at its first', heard);
  const fails = ['EIO', 'ENOSPC', 'EDQUOT', 'EROFS', 'EMADEUP'].map((c) => FCM.syncUnsupportedLands(e(c), 'a second made-up site', hear)).concat([FCM.syncUnsupportedLands(new Error('no code'), 'a third', hear), FCM.syncUnsupportedLands(null, 'a fourth', hear)]);
  ok(fails.every((x) => x === false) && heard.length === 1, 'EIO, ENOSPC, EDQUOT, EROFS, an unknown code, no code: a FAILED WRITE (false), nothing said', fails);
  ok(FCM.syncUnsupportedLands(e('EINVAL'), 'a fifth', () => { throw new Error('a sink that throws'); }) === true, 'a sink that throws: the file still lands, nothing more');
  // THE DEVICE's OWN READING (主开发 r4675): src/design-fs.js rides the device bundle and never asks the hub's helper; its four codes and its
  // words are the helper's LETTER FOR LETTER (test-architecture §107: the bundle does not carry src/fd-close.js)
  const DFST = fs.readFileSync(path.join(REPO, 'src/design-fs.js'), 'utf8');
  const codesOf = (text, name) => ((text.match(new RegExp(`const ${name} = new Set\\((\\[[^\\]]*\\])\\);`)) || [])[1] || null);
  const wordsOf = (text, re) => ((text.match(re) || [])[1] || null);
  const FC_WORDS = /function syncUnsupportedWords\(where, code\) \{ return (`[^`]*`); \}/, DFS_WORDS = /const noSyncWords = \(where, code\) => (`[^`]*`);/;
  const samePin = (dfs) => !!codesOf(FCT, 'SYNC_UNSUPPORTED') && codesOf(dfs, 'NO_SYNC') === codesOf(FCT, 'SYNC_UNSUPPORTED') && !!wordsOf(FCT, FC_WORDS) && wordsOf(dfs, DFS_WORDS) === wordsOf(FCT, FC_WORDS);
  ok(samePin(DFST) && !/require\([^)]*fd-close/.test(DFST), 'the design file\'s OWN reading (a device input): the helper\'s four codes and its words, letter for letter — and it never asks src/fd-close.js', { codes: codesOf(DFST, 'NO_SYNC'), words: wordsOf(DFST, DFS_WORDS) });
  ok(!samePin(DFST.replace("'ENOSYS']);", "'ENOSIS']);")) && !samePin(DFST.replace('took their name unsynced`;', 'took its name unsynced`;')) && DFST.includes("'ENOSYS']);") && DFST.includes('took their name unsynced`;'), 'CONTROL: one code a letter apart, or the words a word apart — red');
  // ONE CADENCE (主开发 r4675): in the helper only syncUnsupportedLands reads the set or says the words — once a site for the life of a
  // process or of a worker thread; line 1017's rename door, once united here, says through it (its own say at every write is red)
  const cadenceOne = (text) => { const i = text.indexOf('function syncUnsupportedLands('), j = i < 0 ? -1 : text.indexOf('\n}\n', i); if (i < 0 || j < 0) return false; const rest = text.slice(0, i) + text.slice(j); return !/SYNC_UNSUPPORTED\.has\(/.test(rest) && (rest.match(/\bsyncUnsupportedWords\(/g) || []).length === 1; };
  const L1017_SYNC = "    if (sync) { try { fs.fsyncSync(fd); } catch (e) { if (!SYNC_UNSUPPORTED.has(e && e.code)) throw e; try { if (typeof say === 'function') say(syncUnsupportedWords(where, e.code)); } catch { /* a sink that throws says nothing more */ } } }   // r4563: `sync: false` — a caller's named choice (a buffer)";   // line 1017's own rename door's sync line, as it stands on its tip (d4e8e2535): its own say at every write
  ok(cadenceOne(FCT) && !cadenceOne(FCT + '\nfunction renameSyncedAsWritten(fd, where, say, sync) {\n' + L1017_SYNC + '\n}\n'), 'ONE cadence: only syncUnsupportedLands reads the set and says the words — CONTROL: line 1017\'s rename door as written on its tip (its own say at every write) is red');
  if (typeof FCM.renameSynced === 'function') {   // the united file (line 1017 and this line both in): its rename door says ONCE a site
    const heardR = [], dirR = path.join(ROOT, `united-${++seq}`); fs.mkdirSync(dirR, { recursive: true });
    const k0 = fs.fsyncSync; fs.fsyncSync = () => { throw Object.assign(new Error('EINVAL: a placed no-sync'), { code: 'EINVAL' }); };
    try { for (const n of ['a', 'b']) FCM.renameSynced(path.join(dirR, `${n}.tmp`), path.join(dirR, `${n}.json`), '{}', { where: 'a united made-up record', say: (l) => heardR.push(l) }); } finally { fs.fsyncSync = k0; }
    ok(heardR.length === 1 && fs.existsSync(path.join(dirR, 'a.json')) && fs.existsSync(path.join(dirR, 'b.json')), 'the united rename door: both records LAND on a folder with no sync, its words said ONCE a site', heardR);
  } else console.log('  · line 1017\'s rename door is not in this tree: the cadence census above judges it once both are in');
}

// ③ a file copied from another machine into the person's folder (src/routes/files.js crossHostTransfer, the file case)
console.log('③ a copy from another machine (src/routes/files.js crossHostTransfer)');
const FILES_REL = 'src/routes/files.js', FILES = fs.readFileSync(path.join(REPO, FILES_REL), 'utf8');
const withCht = (text) => text + '\nmodule.exports.__crossHostTransfer = crossHostTransfer;   // the suite\'s own handle (this copy only)\n';
async function chtRun(modPath, fail, { stand = null } = {}) {
  const dir = path.join(ROOT, `cht-${++seq}`); fs.mkdirSync(dir, { recursive: true });
  const buf = Buffer.from('a made-up file of the person\'s\n'.repeat(4096)), dest = path.join(dir, 'copied.txt');
  if (stand) fs.writeFileSync(dest, stand);   // a destination that already stands (the copy with overwrite)
  const stand_ = { info: async () => ({ isDirectory: false }), _run: async () => `${buf.length}\n`, _spawn: () => { const c = new (require('node:events'))(); c.stdout = Readable.from([buf]); c.stdout.once('end', () => setImmediate(() => c.emit('close', 0, null))); return c; } };   // the other machine: a stand-in of the suite's own — a child's shape, its end said after its stream (B-e0df unit X hears a reader's end)
  const cht = require(modPath).__crossHostTransfer;
  const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } };
  const out = await recorded(() => cht({ body: { src: '/made-up/source.txt', dest, srcHost: 'h-made-up', overwrite: !!stand }, app: { locals: { safeFs: STANDING_POOL, getRemoteFs: () => stand_ } } }, res, { move: false }), fail);
  return { ...out, log: out.log.map((x) => x.replace(/\.vs-partial-[A-Za-z0-9-]+/g, '.vs-partial')), res, dest, buf, dir, now: fs.existsSync(dest) ? fs.readFileSync(dest) : null };   // r6846: its partial's tag read as `.vs-partial`
}
{
  const S = SITE.cht, at = (kind, code = true) => (k, p) => k === kind && /\.vs-partial(-[A-Za-z0-9-]+)?$/.test(String(p)) ? code : false;   // r6846: the file road's partial carries its call's tag
  const FILES_LIVE = MC.write(FILES_REL, withCht(FILES), 'files-live');   // the module with the suite's own handle (one copy, reused)
  const live = await chtRun(FILES_LIVE);
  ok(!live.err && live.res.code === 200 && !!live.now && live.now.equals(live.buf), 'the copy lands whole under its name', live.err ? live.err.message : JSON.stringify(live.res.body));
  ok(before(live.log, 'sync copied.txt.vs-partial', 'rename copied.txt.vs-partial') && !live.log.some((x) => /^(writeFileSync|fsyncSync) /.test(x)), 'its partial is synced ONCE at its end, BEFORE the rename — through the thread pool (no writeFileSync / fsyncSync of it)', live.log.join(' → '));
  // 主开发 r6632 (3): NOTHING SYNCHRONOUS AGAINST THE DESTINATION ON THE LOOP — a copy that lands, and one that fails at its sync, ask no
  // statSync / renameSync / rmSync of the partial (its size, rename and removal awaited, in the same order); RED: the three lines as taken
  const syncOn = async (modPath, fail) => {
    const seen = [], keep = { statSync: fs.statSync, renameSync: fs.renameSync, rmSync: fs.rmSync };
    for (const k of Object.keys(keep)) fs[k] = function (p, ...a) { if (/\.vs-partial(-[A-Za-z0-9-]+)?$/.test(String(p))) seen.push(`${k} ${path.basename(String(p)).replace(/\.vs-partial-[A-Za-z0-9-]+$/, '.vs-partial')}`); return keep[k].call(fs, p, ...a); };   // r6846: the partial carries its call's tag, read as `.vs-partial`
    try { return { ...(await chtRun(modPath, fail)), seen }; } finally { Object.assign(fs, keep); }
  };
  const TAKEN3 = anchored(anchored(anchored(FILES, '(await fs.promises.stat(part)).size !== srcSize', 'fs.statSync(part).size !== srcSize', 'the size awaited'), '        await fs.promises.rename(part, dPath);\n', '        fs.renameSync(part, dPath);\n', 'the rename awaited'),   // stale-pins: kept — the RED restores the taken lines
    '        if (made) partGone = fs.promises.rm(part, { force: true }).catch(() => { });\n', '        if (made) { try { fs.rmSync(part, { force: true }); } catch {} }\n', 'the removal awaited');   // stale-pins: kept — the RED restores the taken lines
  const TAKEN3_AT = MC.write(FILES_REL, withCht(TAKEN3), 'files-sync-taken');
  const s3 = await syncOn(FILES_LIVE), s3f = await syncOn(FILES_LIVE, at('sync')), r3 = await syncOn(TAKEN3_AT), r3f = await syncOn(TAKEN3_AT, at('sync'));
  ok(s3.res.code === 200 && !s3.seen.length && before(s3.log, 'sync copied.txt.vs-partial', 'rename copied.txt.vs-partial') && s3f.res.code === 400 && !s3f.seen.length && tmpLeft(s3f.dir, /vs-partial/).length === 0
    && r3.seen.includes('statSync copied.txt.vs-partial') && r3.seen.includes('renameSync copied.txt.vs-partial') && r3f.seen.includes('rmSync copied.txt.vs-partial'),
    `NOTHING SYNCHRONOUS AGAINST THE DESTINATION ON THE LOOP (主开发 r6632 (3)): a copy that lands and one that fails at its sync ask no statSync / renameSync / rmSync of the partial, its order kept (synced, then renamed); RED (the lines as taken): ${r3.seen.join(', ')} · ${r3f.seen.join(', ')}`, { s3: s3.seen, s3f: s3f.seen, r3: r3.seen, r3f: r3f.seen });
  for (const kind of ['sync', 'close']) {
    const f = await chtRun(FILES_LIVE, at(kind));
    ok(f.res.code === 400 && /copied\.txt could not be put on disk \(EIO\) — not saved/.test(String(f.res.body && f.res.body.error)) && !f.now && tmpLeft(f.dir, /vs-partial/).length === 0 && !f.log.some((x) => x.startsWith('rename')),
      `a PLACED failure at the ${kind} is a failed copy, said by name (the answer the page toasts): nothing renamed, no partial left`, `${JSON.stringify(f.res.body)} · ${f.log.join(' → ')}`);
    const s = await chtRun(FILES_LIVE, at(kind), { stand: OLD });
    ok(s.res.code === 400 && !!s.now && s.now.equals(OLD) && tmpLeft(s.dir, /vs-partial/).length === 0, `…over a file that already STANDS (the copy with overwrite): after the placed failure at the ${kind} it is byte for byte as it was`, `${JSON.stringify(s.res.body)} · ${s.now ? s.now.length : 'gone'} bytes`);
  }
  const n0 = saidOf(S.where).length, ns = await chtRun(FILES_LIVE, at('sync', 'EINVAL'));
  ok(ns.res.code === 200 && !!ns.now && ns.now.equals(ns.buf) && ns.log.some((x) => x === 'rename copied.txt.vs-partial'), 'a file system that does NOT DO A SYNC (a placed EINVAL): the copy LANDS whole', `${ns.res.code} · ${ns.log.join(' → ')}`);
  saidOnce(S, 'EINVAL', n0, 'its no-sync answer');
  const ns2 = await chtRun(FILES_LIVE, at('sync', 'EINVAL'));
  ok(ns2.res.code === 200 && saidOf(S.where).length === 1, '…a second such copy lands too, and nothing more is said (once a site)', saidOf(S.where));
  const nd = await chtRun(MC.write(FILES_REL, withCht(noDoor(FILES, S)), 'files-nodoor'), at('sync', 'EINVAL'));
  ok(nd.res.code === 400 && !nd.now, 'RED (the 31dca7dd2 form, the door\'s reading taken out): a folder with no sync REFUSED the person\'s copy', JSON.stringify(nd.res.body));
  const today = without(FILES, /\n {8}\/\/ B-ddf3 \(lane bl-vault, r4361\): the copy's bytes[\s\S]*?nothing was replaced`\); \}/, 'today: the partial renamed with nothing synced');
  const t = await chtRun(MC.write(FILES_REL, withCht(today), 'files-today'), at('sync'));
  ok(t.res.code === 200 && !t.log.some((x) => x.startsWith('sync')) && t.log.some((x) => x.startsWith('rename')), 'RED (today\'s copy): renamed with nothing synced, and a failing disk is never asked', t.log.join(' → '));
}

// ④ a copy or move across devices (src/safe-fs-worker.js copy / move — the pool's worker, its ops run here in-process)
console.log('④ a copy or move across devices (src/safe-fs-worker.js copy, move)');
const SFW_REL = 'src/safe-fs-worker.js', SFW = fs.readFileSync(path.join(REPO, SFW_REL), 'utf8');
const withOps = (text) => text + '\nmodule.exports.__OPS = OPS;   // the suite\'s own handle (this copy only)\n';
const plain = (log) => log.map((x) => x.replace(/\.vs-partial-[A-Za-z0-9-]+/g, '.vs-partial'));   // r5732: a partial's name carries its call's tag; the legs read it as `.vs-partial`
async function sfwRun(modPath, op, fail, { exdev = false, stand = false } = {}) {
  const dir = path.join(ROOT, `sfw-${++seq}`), src = path.join(dir, 'src-tree'), dest = path.join(dir, 'dest-tree');
  fs.mkdirSync(path.join(src, 'inner'), { recursive: true });
  fs.writeFileSync(path.join(src, 'a.txt'), 'made-up a'); fs.writeFileSync(path.join(src, 'inner', 'b.txt'), 'made-up b');
  if (stand) { fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'old.txt'), OLD); }   // a destination that already stands
  const OPS = require(modPath).__OPS;
  const keepRename = fs.renameSync;
  if (exdev) fs.renameSync = function placedCrossDevice(a, b) { if (path.resolve(String(a)) === src) throw Object.assign(new Error('EXDEV: a placed cross-device rename'), { code: 'EXDEV' }); return keepRename.call(fs, a, b); };   // the cross-device road, placed
  try {
    const out = await recorded(() => OPS[op]({ src, dest, overwrite: false }), fail);
    out.log = plain(out.log);
    return { ...out, dir, src, dest, srcLeft: fs.existsSync(src), old: fs.existsSync(path.join(dest, 'old.txt')) ? fs.readFileSync(path.join(dest, 'old.txt')) : null, files: fs.existsSync(path.join(dest, 'a.txt')) || fs.existsSync(path.join(dest, 'inner')) ? [fs.existsSync(path.join(dest, 'a.txt')), fs.existsSync(path.join(dest, 'inner', 'b.txt'))] : null };
  } finally { fs.renameSync = keepRename; }
}
const SFW_LIVE = MC.write(SFW_REL, withOps(SFW), 'sfw-live');   // the worker with the suite's own handle (one copy, reused)
{
  const S = SITE.sfw;
  for (const [op, exdev] of [['copy', false], ['move', true]]) {
    const live = await sfwRun(SFW_LIVE, op, undefined, { exdev });
    ok(!live.err && !!live.files && live.files.every(Boolean) && (op === 'copy' || !live.srcLeft), `${op}: the tree lands whole under its name${op === 'move' ? ' and its source goes' : ''}`, live.err ? live.err.message : JSON.stringify(live.files));
    ok(before(live.log, 'fsyncSync a.txt', 'rename dest-tree.vs-partial') && before(live.log, 'fsyncSync b.txt', 'rename dest-tree.vs-partial'), `${op}: EVERY file of its partial is synced at the end of the copy, BEFORE the rename (on the pool's thread)`, live.log.join(' → '));
    for (const kind of ['fsyncSync', 'closeSync']) {
      const f = await sfwRun(SFW_LIVE, op, (k, p) => k === kind && /b\.txt$/.test(String(p)), { exdev });
      // 主开发 r7975 (1): a COPY to a new name stops in the one coded sentence, naming the file it failed at by its place in the tree
      // («inner/b.txt», df8ebdbed); the move keeps its own words
      const said = op === 'copy' ? /^nothing landed in .+: inner\/b\.txt: the disk could not read or write it$/ : /dest-tree could not be put on disk \(EIO\) — not saved/;
      ok(!!f.err && said.test(f.err.message) && !f.files && tmpLeft(f.dir, /vs-partial/).length === 0 && f.srcLeft && !f.log.some((x) => x === 'rename dest-tree.vs-partial'),
        `${op}: a PLACED failure at the ${kind === 'fsyncSync' ? 'sync' : 'close'} is a failed ${op}, said by name (the toast's words): nothing renamed, no partial left, the SOURCE kept`, `${f.err ? f.err.message : 'NO ERROR'} · ${fs.readdirSync(f.dir).join(', ')}`);
    }
  }
  // the staged road never takes a name that stands: a copy onto a standing destination is refused before any byte (EEXIST); a move with
  // overwrite removes its destination before the copy, as the release did — said as left on row B-ddf3, never reached here
  const s = await sfwRun(SFW_LIVE, 'copy', (k) => k === 'fsyncSync', { stand: true });
  ok(!!s.err && s.err.code === 'EEXIST' && !!s.old && s.old.equals(OLD) && !s.files && tmpLeft(s.dir, /vs-partial/).length === 0, 'over a destination that already STANDS: the staged copy is refused (EEXIST) before any byte — the standing file byte for byte as it was', s.err ? s.err.code : 'NO ERROR');
  const n0 = saidOf(S.where).length, ns = await sfwRun(SFW_LIVE, 'copy', (k) => k === 'fsyncSync' ? 'EINVAL' : false);
  ok(!ns.err && !!ns.files && ns.files.every(Boolean) && ns.log.includes('rename dest-tree.vs-partial'), 'a file system that does NOT DO A SYNC (EINVAL at every file): the copy LANDS whole', ns.err ? ns.err.message : ns.log.join(' → '));
  saidOnce(S, 'EINVAL', n0, 'its no-sync answer (once for the whole tree; once a site in each pool WORKER: each has its own — here the worker\'s ops run in-process)');
  const nm = await sfwRun(SFW_LIVE, 'move', (k) => k === 'fsyncSync' ? 'ENOSYS' : false, { exdev: true });
  ok(!nm.err && !!nm.files && nm.files.every(Boolean) && !nm.srcLeft && saidOf(S.where).length === 1, '…a cross-device move on it (ENOSYS) lands, its source goes after the rename, and nothing more is said', nm.err ? nm.err.message : saidOf(S.where));
  const nd = await sfwRun(MC.write(SFW_REL, withOps(noDoor(SFW, S)), 'sfw-nodoor'), 'copy', (k) => k === 'fsyncSync' ? 'EINVAL' : false);
  ok(!!nd.err && !nd.files, 'RED (the 31dca7dd2 form, the door\'s reading taken out): a folder with no sync REFUSED the copy', nd.err ? nd.err.message : 'NO ERROR');
  const today = without(SFW, /\n {4}\/\/ B-ddf3 \(lane bl-vault, r4361\): every file of the partial[\s\S]*?\n {4}\}(?=\n {4}return part;)/, 'today: the staged copy renamed with nothing synced');
  ok(today !== SFW && (today.match(/fsyncSync/g) || []).length < (SFW.match(/fsyncSync/g) || []).length, 'RED setup: today\'s worker (its sync walk taken out)', today === SFW ? 'nothing removed' : 'removed');
  const t = await sfwRun(MC.write(SFW_REL, withOps(today), 'sfw-today'), 'copy', (k) => k === 'fsyncSync');
  ok(!t.err && !t.log.some((x) => x.startsWith('fsyncSync')) && t.log.includes('rename dest-tree.vs-partial'), 'RED (today\'s copy): renamed with nothing synced, and a failing disk is never asked', t.log.join(' → '));
}

// ④b THE OVERWRITE ROAD (B-ddf3, lane bl-vault, 主开发 r5680): copy({overwrite}) keeps its MERGE, each file through its own synced
// partial; move({overwrite}) keeps its REPLACE, but never removes the destination before its replacement has landed — over a FILE and a
// TREE that stand, on one device and across devices (placed EXDEV); a PLACED sync failure leaves the destination byte for byte; REDs: the
// release's copy written over in place (no sync asked) and the release's move (its destination removed FIRST: gone after a failed copy)
console.log('④b the overwrite road (src/safe-fs-worker.js copy / move with overwrite, over a destination that STANDS)');
const NEW = Buffer.from('the new bytes of the person\'s file\n'.repeat(32));
async function owRun(modPath, op, fail, { exdev = false, kind = 'file', finalFail = false, putBackFail = false, mine = false, asideRmFail = false } = {}) {
  const dir = path.join(ROOT, `ow-${++seq}`); fs.mkdirSync(dir, { recursive: true });
  let src, dest;
  if (kind === 'file') { src = path.join(dir, 'new.txt'); dest = path.join(dir, 'there.txt'); fs.writeFileSync(src, NEW); fs.writeFileSync(dest, OLD); }
  else {
    src = path.join(dir, 'src-tree'); dest = path.join(dir, 'dest-tree');
    fs.mkdirSync(path.join(src, 'inner'), { recursive: true }); fs.writeFileSync(path.join(src, 'a.txt'), NEW); fs.writeFileSync(path.join(src, 'inner', 'b.txt'), NEW);
    const at0 = kind === 'tree-link' ? path.join(dir, 'elsewhere') : dest;   // 'tree-link' (r7001): the person's tree stands ELSEWHERE, a link to it at the name
    fs.mkdirSync(at0); fs.writeFileSync(path.join(at0, 'a.txt'), OLD); fs.writeFileSync(path.join(at0, 'only-there.txt'), OLD);   // the person's tree that stands
    if (kind === 'tree-link') fs.symlinkSync(at0, dest);
  }
  if (mine) fs.writeFileSync(dest + '.vs-partial', OLD);   // r5732: the person's OWN file of that very name, beside it
  const OPS = require(modPath).__OPS, keepRename = fs.renameSync, keepRm = fs.rmSync;
  if (asideRmFail) fs.rmSync = function placedRm(p, ...a) { if (/\.vs-old-/.test(path.basename(String(p)))) throw Object.assign(new Error('EBUSY: a placed failed removal'), { code: 'EBUSY' }); return keepRm.call(fs, p, ...a); };   // r6651 (7): the set-aside's removal refused
  fs.renameSync = function placed(a, b) {
    const A = path.resolve(String(a)), B = path.resolve(String(b));
    if (exdev && (A === src || A.startsWith(src + path.sep))) throw Object.assign(new Error('EXDEV: a placed cross-device rename'), { code: 'EXDEV' });   // the cross-device road, placed (B-e0df round 3: a merge renames each file under the source)
    if (finalFail && /\.vs-partial-/.test(A) && (B === dest || B.startsWith(dest + path.sep))) throw Object.assign(new Error('EIO: a placed failed final rename'), { code: 'EIO' });   // the staged copy's last rename, refused (a merge's: each file's)
    if (putBackFail && /\.vs-old-/.test(A) && B === dest) throw Object.assign(new Error('EIO: a placed failed put-back'), { code: 'EIO' });
    return keepRename.call(fs, a, b);
  };
  try {
    const out = await recorded(() => OPS[op]({ src, dest, overwrite: true }), fail);
    out.log = plain(out.log);
    const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p) : null);
    return { ...out, dir, src, dest, srcLeft: fs.existsSync(src), at: read(kind === 'file' ? dest : path.join(dest, 'a.txt')), onlyThere: kind === 'tree' ? read(path.join(dest, 'only-there.txt')) : null, inner: kind === 'tree' ? read(path.join(dest, 'inner', 'b.txt')) : null,
      left: fs.readdirSync(dir).filter((n) => /\.vs-(partial-|old-)/.test(n)).concat(kind === 'tree' && fs.existsSync(dest) && fs.lstatSync(dest).isDirectory() ? fs.readdirSync(dest).filter((n) => /\.vs-partial/.test(n)) : []),
      mine: mine ? read(dest + '.vs-partial') : null, asides: fs.readdirSync(dir).filter((n) => /\.vs-old-/.test(n)) };
  } finally { fs.renameSync = keepRename; fs.rmSync = keepRm; }
}
{
  const same = (b, w) => !!b && Buffer.compare(b, w) === 0;
  const atPartial = (k, p) => k === 'fsyncSync' && /\.vs-partial/.test(String(p));
  // copy, over a FILE that stands
  const c1 = await owRun(SFW_LIVE, 'copy');
  ok(!c1.err && same(c1.at, NEW) && before(c1.log, 'fsyncSync there.txt.vs-partial', 'rename there.txt.vs-partial') && !c1.left.length, 'copy with overwrite over a FILE: the new bytes land through its own partial, synced BEFORE the rename that replaces the old one (nothing left beside it)', `${c1.err ? c1.err.message : ''} ${c1.log.join(' → ')}`);
  const c2 = await owRun(SFW_LIVE, 'copy', atPartial);
  ok(!!c2.err && /^landed 0 of 1 in .+: there\.txt: the disk could not read or write it$/.test(c2.err.message) && same(c2.at, OLD) && !c2.left.length, '…a PLACED sync failure is a failed copy said by name: the file that stood is byte for byte as it was, no partial left', c2.err ? c2.err.message : 'NO ERROR');
  // copy, over a TREE that stands: the MERGE kept (what only the destination holds stays)
  const c3 = await owRun(SFW_LIVE, 'copy', undefined, { kind: 'tree' });
  ok(!c3.err && same(c3.at, NEW) && same(c3.inner, NEW) && same(c3.onlyThere, OLD) && before(c3.log, 'fsyncSync a.txt.vs-partial', 'rename a.txt.vs-partial') && before(c3.log, 'fsyncSync b.txt.vs-partial', 'rename b.txt.vs-partial') && !c3.left.length,
    'copy with overwrite over a TREE: the MERGE kept (the file only the destination holds stays), EACH file landed through its own synced partial', `${c3.err ? c3.err.message : ''} ${c3.log.join(' → ')}`);
  const c4 = await owRun(SFW_LIVE, 'copy', (k, p) => k === 'fsyncSync' && /a\.txt\.vs-partial-/.test(String(p)), { kind: 'tree' });
  ok(!!c4.err && /^landed [01] of 2 in .+dest-tree: a\.txt: the disk could not read or write it$/.test(c4.err.message) && same(c4.at, OLD) && same(c4.onlyThere, OLD) && !c4.left.length, '…a PLACED sync failure on one file: that file is byte for byte as it was, the rest of the tree untouched by it, no partial left', c4.err ? c4.err.message : 'NO ERROR');
  // move, over a FILE that stands: one device (one rename) and across devices (staged and synced first)
  const m1 = await owRun(SFW_LIVE, 'move');
  ok(!m1.err && same(m1.at, NEW) && !m1.srcLeft && !m1.left.length, 'move with overwrite over a FILE on one device: one rename replaces it, the source gone', m1.err ? m1.err.message : m1.log.join(' → '));
  const m2 = await owRun(SFW_LIVE, 'move', undefined, { exdev: true });
  ok(!m2.err && same(m2.at, NEW) && !m2.srcLeft && before(m2.log, 'fsyncSync there.txt.vs-partial', 'rename there.txt.vs-partial') && !m2.left.length, '…across devices: the copy staged and SYNCED beside it first, renamed over it, the source removed only after', `${m2.err ? m2.err.message : ''} ${m2.log.join(' → ')}`);
  const m3 = await owRun(SFW_LIVE, 'move', atPartial, { exdev: true });
  ok(!!m3.err && /could not be put on disk \(EIO\)/.test(m3.err.message) && same(m3.at, OLD) && m3.srcLeft && !m3.left.length, '…a PLACED sync failure across devices: the file that stood byte for byte as it was, the SOURCE kept, nothing left', m3.err ? m3.err.message : 'NO ERROR');
  // move, over a TREE that stands: ONE counted MERGE (B-e0df round 3, r6076 (2): what only the destination holds STAYS — the release
  // replaced the whole tree); on one device each file renamed into place, across devices each staged and synced beside its name first
  const m4 = await owRun(SFW_LIVE, 'move', undefined, { kind: 'tree' });
  ok(!m4.err && same(m4.at, NEW) && same(m4.inner, NEW) && same(m4.onlyThere, OLD) && !m4.srcLeft && !m4.left.length && !m4.asides.length, 'move with overwrite over a TREE on one device: MERGED — a.txt and inner/b.txt landed, only-there.txt STAYS, the source gone after, nothing set aside', m4.err ? m4.err.message : m4.log.join(' → '));
  const m5 = await owRun(SFW_LIVE, 'move', (k, p) => k === 'fsyncSync' && /b\.txt\.vs-partial/.test(String(p)), { kind: 'tree', exdev: true });
  const m5n = m5.err && /^landed (\d) of 2 in /.exec(m5.err.message);
  ok(!!m5n && /dest-tree: inner\/b\.txt: the disk could not read or write it$/.test(m5.err.message) && same(m5.at, m5n[1] === '1' ? NEW : OLD) && same(m5.onlyThere, OLD) && m5.inner === null && m5.srcLeft && fs.existsSync(path.join(m5.src, 'inner', 'b.txt')) && !m5.left.length,
    '…across devices with a PLACED sync failure on one file: «landed N of 2 …: inner/b.txt: …» — what landed stays, that file\'s source KEPT, only-there.txt stays, nothing left beside a name', m5.err ? m5.err.message : 'NO ERROR');
  const m6 = await owRun(SFW_LIVE, 'move', undefined, { kind: 'tree', exdev: true });
  ok(!m6.err && same(m6.at, NEW) && same(m6.inner, NEW) && same(m6.onlyThere, OLD) && !m6.srcLeft && !m6.left.length && before(m6.log, 'fsyncSync a.txt.vs-partial', 'rename a.txt.vs-partial') && before(m6.log, 'fsyncSync b.txt.vs-partial', 'rename b.txt.vs-partial'), '…across devices: each file staged and SYNCED beside its name first, renamed into place, only-there.txt stays, the source removed only after', m6.err ? m6.err.message : m6.log.join(' → '));
  // REDs: the release's overwrite road, in copies (anchored: a moved line fails by name)
  const relCopy = anchored(SFW, "    if (overwrite) { mergeOver(src, dest, tag, { cancel, shown }); return { result: { success: true } }; }\n", "    if (overwrite) { fs.cpSync(src, dest, { recursive: true, force: true }); return { result: { success: true } }; }\n", 'the release: a copy with overwrite written over the old one in place');
  const r1 = await owRun(MC.write(SFW_REL, withOps(relCopy), 'sfw-ow-copy-release'), 'copy', atPartial);
  ok(!r1.err && same(r1.at, NEW) && !r1.log.some((x) => x.startsWith('fsyncSync')) && !r1.log.some((x) => x.startsWith('rename')), 'RED (the release\'s copy with overwrite): written over the person\'s file IN PLACE, no partial, nothing synced, a failing disk never asked', r1.log.join(' → '));
    // restated by B-1db4's last round (r6726 1, law 9) and the 427 form: the move tests the destination by lstat (`held`) and says a set-aside
    // left (r6651 (7)) in the same line; the red keeps its meaning (the release: a move with overwrite removes the destination first)
    // B-e0df round 3 (r7001): a folder onto a folder is routed to its merge one line above the move-over road — the red cuts both lines
    const relMove = anchored(SFW, /    if \(held && !fs\.lstatSync\(dest\)\.isSymbolicLink\(\)[^\n]*\n    if \(held\) \{ const kept = moveOver\(src, dest, tag, shown\);[^\n]*\n/, "    if (held) { try { fs.rmSync(dest, { recursive: true, force: true }); } catch {} }\n", 'the release: a move with overwrite removes the destination first');
  const r2 = await owRun(MC.write(SFW_REL, withOps(relMove), 'sfw-ow-move-release'), 'move', atPartial, { exdev: true });
  ok(!!r2.err && r2.at === null, 'RED (the release\'s move with overwrite): the destination REMOVED FIRST — after the failed copy across devices the person\'s file is GONE', r2.err ? r2.err.message : 'NO ERROR');
  // ④c THE ROUND's MUST AND SHOULDS (主开发 r5732, round w8d746f98). THE LAW: A SYMBOLIC LINK AT THE DESTINATION IS NEVER FOLLOWED — a
  // folder copied with overwrite onto a LINK to a folder elsewhere, at the top and one level down, is refused BY NAME before anything is
  // replaced, the link's target byte for byte; RED: 31a873660's merge (it wrote through the link)
  const linkRun = async (modPath, { deep = false } = {}) => {
    const dir = path.join(ROOT, `ow-link-${++seq}`), src = path.join(dir, 'src-tree'), dest = path.join(dir, 'dest-tree'), outside = path.join(dir, 'outside');
    fs.mkdirSync(path.join(src, 'inner'), { recursive: true }); fs.writeFileSync(path.join(src, 'a.txt'), NEW); fs.writeFileSync(path.join(src, 'inner', 'b.txt'), NEW);
    fs.mkdirSync(outside); fs.writeFileSync(path.join(outside, 'a.txt'), OLD); fs.writeFileSync(path.join(outside, 'b.txt'), OLD);   // a folder the person never chose
    if (deep) { fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'a.txt'), OLD); fs.symlinkSync(outside, path.join(dest, 'inner')); } else fs.symlinkSync(outside, dest);
    const OPS = require(modPath).__OPS, out = await recorded(() => OPS.copy({ src, dest, overwrite: true }));
    const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f) : null);
    return { ...out, outA: read(path.join(outside, 'a.txt')), outB: read(path.join(outside, 'b.txt')), destA: deep ? read(path.join(dest, 'a.txt')) : null,
      linkStays: fs.lstatSync(deep ? path.join(dest, 'inner') : dest).isSymbolicLink(), left: fs.readdirSync(outside).concat(deep ? fs.readdirSync(dest) : []).filter((n) => /\.vs-partial/.test(n)) };
  };
  const k1 = await linkRun(SFW_LIVE);
  ok(!!k1.err && k1.err.code === 'ENOTDIR' && /^dest-tree is a link, not a folder \(a copy never writes through a link\) — nothing was replaced$/.test(k1.err.message) && same(k1.outA, OLD) && same(k1.outB, OLD) && k1.linkStays && !k1.left.length,
    'a folder copied with overwrite onto a LINK to a folder elsewhere: refused BY NAME (ENOTDIR, «dest-tree is a link …»), the link\'s target byte for byte, the link kept', k1.err ? k1.err.message : 'NO ERROR');
  const k2 = await linkRun(SFW_LIVE, { deep: true });
  ok(!!k2.err && k2.err.code === 'ENOTDIR' && /^dest-tree\/inner is a link, not a folder \(a copy never writes through a link\) — nothing was replaced$/.test(k2.err.message) && same(k2.outB, OLD) && same(k2.destA, OLD) && k2.linkStays && !k2.left.length,
    '…ONE LEVEL DOWN (dest-tree/inner a link): refused by that name BEFORE anything is replaced — the link\'s target byte for byte, and the destination\'s own a.txt too', k2.err ? k2.err.message : 'NO ERROR');
  const MERGE_31A = "function mergeOver(src, dest, tag) {\n  for (const stack = [[src, dest]]; stack.length;) {\n    const [s, d] = stack.pop(), lst = fs.lstatSync(s);\n    if (lst.isDirectory()) { fs.mkdirSync(d, { recursive: true }); for (const n of fs.readdirSync(s)) stack.push([path.join(s, n), path.join(d, n)]); continue; }\n    if (!lst.isFile()) { fs.cpSync(s, d, { force: true }); continue; }\n    stageCopy(s, d, tag);\n  }\n}\n";   // 31a873660's merge, carried (a depth-1 clone may lack that commit)
  const merge31a = anchored(SFW, /function mergeOver\(src, dest, tag, o = \{\}\) \{\n[\s\S]*?\n\}\n/, MERGE_31A, '31a873660\'s merge: no read of the destination\'s kind');
  const k3 = await linkRun(MC.write(SFW_REL, withOps(merge31a), 'sfw-merge-31a'), { deep: true });
  ok(!k3.err && same(k3.outB, NEW), 'RED (31a873660\'s merge): the copy WROTE THROUGH the link — the outside folder\'s b.txt replaced, a folder the person never chose', k3.err ? k3.err.message : `outside b.txt ${same(k3.outB, NEW) ? 'REPLACED' : 'kept'}`);
  // a FILE copied over a FOLDER and a FOLDER over a FILE: each refused by name, what stands byte for byte (the release's cpSync refused both)
  const kindRun = async (srcKind) => {
    const dir = path.join(ROOT, `ow-kind-${++seq}`), src = path.join(dir, 'src'), dest = path.join(dir, 'there');
    fs.mkdirSync(dir, { recursive: true });
    if (srcKind === 'file') { fs.writeFileSync(src, NEW); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'kept.txt'), OLD); }
    else { fs.mkdirSync(src); fs.writeFileSync(path.join(src, 'a.txt'), NEW); fs.writeFileSync(dest, OLD); }
    const OPS = require(SFW_LIVE).__OPS, out = await recorded(() => OPS.copy({ src, dest, overwrite: true }));
    return { ...out, stands: srcKind === 'file' ? (fs.existsSync(path.join(dest, 'kept.txt')) ? fs.readFileSync(path.join(dest, 'kept.txt')) : null) : fs.readFileSync(dest), left: fs.readdirSync(dir).filter((n) => /\.vs-partial/.test(n)) };
  };
  const f1 = await kindRun('file');
  ok(!!f1.err && f1.err.code === 'EISDIR' && /^there is a folder, not a file — /.test(f1.err.message) && same(f1.stands, OLD) && !f1.left.length, 'a FILE copied with overwrite over a FOLDER: refused by name (EISDIR), the folder byte for byte', f1.err ? f1.err.message : 'NO ERROR');
  const f2 = await kindRun('dir');
  ok(!!f2.err && f2.err.code === 'ENOTDIR' && /^there is a file, not a folder — /.test(f2.err.message) && same(f2.stands, OLD) && !f2.left.length, 'a FOLDER copied with overwrite over a FILE: refused by name (ENOTDIR), the file byte for byte', f2.err ? f2.err.message : 'NO ERROR');
  // a move with overwrite of a file over a folder, and of a folder over a file: REFUSED BY NAME before anything moved (B-e0df round 3: the
  // merge's own law, as the copy's), what stands byte for byte, the source kept
  const moveKind = async (srcKind) => {
    const dir = path.join(ROOT, `ow-mkind-${++seq}`), src = path.join(dir, 'src'), dest = path.join(dir, 'there');
    fs.mkdirSync(dir, { recursive: true });
    if (srcKind === 'file') { fs.writeFileSync(src, NEW); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'kept.txt'), OLD); }
    else { fs.mkdirSync(src); fs.writeFileSync(path.join(src, 'a.txt'), NEW); fs.writeFileSync(dest, OLD); }
    const OPS = require(SFW_LIVE).__OPS, out = await recorded(() => OPS.move({ src, dest, overwrite: true }));
    return { ...out, srcLeft: fs.existsSync(src), now: srcKind === 'file' ? (fs.lstatSync(dest).isFile() ? fs.readFileSync(dest) : null) : (fs.lstatSync(dest).isDirectory() ? fs.readFileSync(path.join(dest, 'a.txt')) : null), left: fs.readdirSync(dir).filter((n) => /\.vs-(partial|old)/.test(n)) };
  };
  const mk1 = await moveKind('file'), mk2 = await moveKind('dir');
  ok(!!mk1.err && mk1.err.code === 'EISDIR' && /^there is a folder, not a file — nothing was replaced$/.test(mk1.err.message) && mk1.now === null && mk1.srcLeft && !mk1.left.length, 'a FILE moved with overwrite over a FOLDER: refused by name (EISDIR), the folder as it was, the source kept', mk1.err ? mk1.err.message : mk1.log.join(' → '));
  ok(!!mk2.err && mk2.err.code === 'ENOTDIR' && /^there is a file, not a folder — nothing was replaced$/.test(mk2.err.message) && mk2.now === null && mk2.srcLeft && !mk2.left.length, 'a FOLDER moved with overwrite over a FILE: refused by name (ENOTDIR), the file as it was, the source kept', mk2.err ? mk2.err.message : mk2.log.join(' → '));
  // A FAILED FINAL RENAME across devices (placed EXDEV, then a staged copy's own rename refused): the merge stops at that file, «landed 0 of
  // 2 …», the tree as it stood, the SOURCE kept, no partial; RED: the source removed BEFORE a file's final rename is gone with it
  const ff = await owRun(SFW_LIVE, 'move', undefined, { kind: 'tree', exdev: true, finalFail: true });
  ok(!!ff.err && ff.err.code === 'EIO' && /^landed 0 of 2 in /.test(ff.err.message) && same(ff.at, OLD) && same(ff.onlyThere, OLD) && ff.srcLeft && !ff.left.length, 'a FAILED FINAL RENAME across devices: «landed 0 of 2 …», the tree as it stood, the SOURCE kept, no partial', ff.err ? ff.err.message : 'NO ERROR');
  const ffm = await owRun(SFW_LIVE, 'move', undefined, { kind: 'file', exdev: true, finalFail: true });
  ok(!!ffm.err && same(ffm.at, OLD) && ffm.srcLeft && !ffm.left.length, '…over a FILE: the file that stood byte for byte, the SOURCE kept, no partial', ffm.err ? ffm.err.message : 'NO ERROR');
  const SWAP_THEN_RM = "  try { swap(part); } catch (e) { try { fs.rmSync(part, { recursive: true, force: true }); } catch {} throw e; }\n  fs.rmSync(src, { recursive: true, force: true });\n";   // 主开发 r7001: the move-over road keeps its swap (a link at the name sets aside)
  const rmFirst = anchored(SFW, SWAP_THEN_RM, "  fs.rmSync(src, { recursive: true, force: true });\n  try { swap(part); } catch (e) { try { fs.rmSync(part, { recursive: true, force: true }); } catch {} throw e; }\n", 'the source removed before the final rename');
  const ffr = await owRun(MC.write(SFW_REL, withOps(rmFirst), 'sfw-rm-first'), 'move', undefined, { kind: 'file', exdev: true, finalFail: true });
  ok(!!ffr.err && !ffr.srcLeft, 'RED (the source removed before the final rename): after the failed rename the SOURCE is GONE', ffr.err ? `${ffr.err.message} · source ${ffr.srcLeft ? 'kept' : 'GONE'}` : 'NO ERROR');
  // TWO DISKS COMPARED FIRST (the should): across them no rename of the source is tried — each file staged and synced beside its name,
  // then renamed into place (driven through a copy whose compare answers «two disks»; one disk here). A MERGE SETS NOTHING ASIDE (B-e0df
  // round 3): the set-aside and its put-back went with the replace — no `.vs-old-` name is made on any road above; RED: the folder
  // REPLACED (the release's word, in a copy) loses what only the destination held
  const twoDisks = anchored(SFW, "const sameDisk = (src, dest) => { try {", "const sameDisk = (src, dest) => { if (src) return false; try {", 'the disks\' compare answering «two disks»');
  const td = await owRun(MC.write(SFW_REL, withOps(twoDisks), 'sfw-two-disks'), 'move', undefined, { kind: 'tree' });
  ok(!td.err && same(td.at, NEW) && same(td.onlyThere, OLD) && !td.srcLeft && !td.left.length && before(td.log, 'fsyncSync a.txt.vs-partial', 'rename a.txt.vs-partial') && before(td.log, 'fsyncSync b.txt.vs-partial', 'rename b.txt.vs-partial') && ![m4, m5, m6, ff, td].some((r) => r.asides.length),
    'across TWO DISKS (compared first): each file staged and synced before its rename into place, only-there.txt stays; no merge sets anything aside (no `.vs-old-`)', td.log.join(' → '));
  const replaced = anchored(SFW, "{ const r = moveMerge(src, dest, tag, { cancel, shown, plain: true }); return", "{ fs.rmSync(dest, { recursive: true, force: true }); fs.renameSync(src, dest); const r = { kept: [] }; return", 'the folder replaced (the release\'s word)');
  const rp = await owRun(MC.write(SFW_REL, withOps(replaced), 'sfw-replaced'), 'move', undefined, { kind: 'tree' });
  ok(!rp.err && rp.onlyThere === null && same(rp.at, NEW), 'RED (the folder REPLACED, in a copy): only-there.txt — what only the destination held — is GONE', rp.err ? rp.err.message : `only-there ${rp.onlyThere === null ? 'GONE' : 'kept'}`);
  // THE PARTIAL's NAME IS ITS CALL's OWN (the should): a person's own `<name>.vs-partial` stays byte for byte; two copies of one name at
  // once (the second placed INSIDE the first's sync, as a second pool worker interleaves) each land their own partial; RED: the one name
  const mineRun = await owRun(SFW_LIVE, 'copy', undefined, { mine: true });
  ok(!mineRun.err && same(mineRun.at, NEW) && same(mineRun.mine, OLD) && !mineRun.left.length, 'a person\'s own file named `there.txt.vs-partial` beside it: byte for byte after the copy with overwrite (the partial is the call\'s own name)', mineRun.err ? mineRun.err.message : 'NO ERROR');
  const twoAtOnce = async (modPath) => {
    const dir = path.join(ROOT, `ow-two-${++seq}`), a = path.join(dir, 'a.txt'), b = path.join(dir, 'b.txt'), dest = path.join(dir, 'there.txt');
    fs.mkdirSync(dir); fs.writeFileSync(a, NEW); fs.writeFileSync(b, Buffer.from('the second copy\'s bytes\n'.repeat(16))); fs.writeFileSync(dest, OLD);
    const OPS = require(modPath).__OPS;
    let second = null;
    const out = await recorded(() => OPS.copy({ src: a, dest, overwrite: true }), (k, p) => k === 'fsyncSync' && /there\.txt\.vs-partial/.test(String(p)) && !second ? () => { second = { r: null }; try { second.r = OPS.copy({ src: b, dest, overwrite: true }); } catch (e) { second.err = e; } } : false);
    return { ...out, second, now: fs.readFileSync(dest), left: fs.readdirSync(dir).filter((n) => /\.vs-partial/.test(n)) };
  };
  const two = await twoAtOnce(SFW_LIVE);
  ok(!two.err && !!two.second && !two.second.err && same(two.now, NEW) && !two.left.length, 'TWO copies with overwrite of one name at once: both answered, each through its OWN partial — the later rename\'s bytes stand whole, no partial left', `${two.err ? two.err.message : 'ok'} · ${two.second && two.second.err ? two.second.err.message : 'ok'} · ${two.left.join(', ')}`);
  const oneName = anchored(SFW, "  const part = `${dest}.vs-partial-${tagOf(tag)}`;\n  try {\n", "  const part = dest + '.vs-partial';\n  try {\n    fs.rmSync(part, { recursive: true, force: true });\n", '31a873660\'s one partial name, removed first');   // r7823: the stage's head as it stands (a file-by-file walk or one cpSync after it) — the defect whole on both
  const two2 = await twoAtOnce(MC.write(SFW_REL, withOps(oneName), 'sfw-one-name'));
  ok(!!two2.err && two2.err.code === 'ENOENT', 'RED (31a873660\'s one partial name): the second copy took the first\'s partial — the first copy FAILS (its partial gone from under it)', two2.err ? two2.err.message : 'NO ERROR');
  const mine2 = await owRun(MC.write(SFW_REL, withOps(oneName), 'sfw-one-name-mine'), 'copy', undefined, { mine: true });
  ok(!mine2.err && mine2.mine === null, 'RED (31a873660\'s one partial name): the person\'s own `there.txt.vs-partial` is REMOVED by the copy', mine2.mine === null ? 'removed' : 'kept');
  // 主开发 r6651 (6), handed from lane bl-vault: A SECOND REFUSAL OF A REPLACE SAYS WHAT WAS REPLACED BEFORE IT STOPPED — a link appears at
  // one of two folders DURING the merge (placed at the first file's sync: the folder the walk has not reached), or the second file's sync
  // fails: refused there, the words say the one file already replaced (never «nothing was replaced»), the link's target byte for byte;
  // RED: the count cut (the merge as taken)
  const midRun = async (modPath, { failSecond = false } = {}) => {
    const dir = path.join(ROOT, `ow-mid-${++seq}`), src = path.join(dir, 'src-tree'), dest = path.join(dir, 'dest-tree'), outside = path.join(dir, 'outside');
    for (const n of ['one', 'two']) { fs.mkdirSync(path.join(src, n), { recursive: true }); fs.writeFileSync(path.join(src, n, `${n}.txt`), NEW); fs.mkdirSync(path.join(dest, n), { recursive: true }); fs.writeFileSync(path.join(dest, n, `${n}.txt`), OLD); }
    fs.mkdirSync(outside); fs.writeFileSync(path.join(outside, 'one.txt'), OLD); fs.writeFileSync(path.join(outside, 'two.txt'), OLD);
    let first = null;
    const OPS = require(modPath).__OPS, out = await recorded(() => OPS.copy({ src, dest, overwrite: true }), (k, p) => {
      if (k !== 'fsyncSync' || !/\.vs-partial-/.test(String(p))) return false;
      if (!first) { first = path.basename(path.dirname(String(p))); if (failSecond) return false; return () => { const other = path.join(dest, first === 'one' ? 'two' : 'one'); fs.rmSync(other, { recursive: true, force: true }); fs.symlinkSync(outside, other); }; }
      return failSecond;
    });
    const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f) : null), other = first === 'one' ? 'two' : 'one';
    return { ...out, first, other, landedNew: first ? read(path.join(dest, first, `${first}.txt`)) : null, otherNow: read(path.join(dest, other, `${other}.txt`)), outOne: read(path.join(outside, 'one.txt')), outTwo: read(path.join(outside, 'two.txt')),
      left: fs.readdirSync(outside).concat(fs.readdirSync(path.join(dest, other))).filter((n) => /\.vs-partial/.test(n)) };
  };
  const COUNT_CUT = MC.write(SFW_REL, withOps(anchored(SFW, "  } catch (e) { if (!landed && !e.cancelled && e && e.refused) throw e; throw plainStop(landed, total, one ? path.dirname(o.shown || dest) : (o.shown || dest), rel, e); }", '  } catch (e) { throw e; }', 'the count said')), 'sfw-count-cut');   // stale-pins: kept — the RED cuts the count
  const mid = await midRun(SFW_LIVE), rMid = await midRun(COUNT_CUT), mid2 = await midRun(SFW_LIVE, { failSecond: true }), rMid2 = await midRun(COUNT_CUT, { failSecond: true });
  ok(!!mid.err && mid.err.code === 'ENOTDIR' && /^landed 1 of \d+ in .+: .+: a link stands in its place$/.test(mid.err.message)   /* round 3's second follow (r7340 F1): every road's ONE sentence */ && same(mid.landedNew, NEW) && same(mid.outOne, OLD) && same(mid.outTwo, OLD) && !mid.left.length
    && !!rMid.err && / — nothing was replaced$/.test(rMid.err.message) && same(rMid.landedNew, NEW),
    `a link that appears at a folder DURING the merge (after ${mid.first}'s file landed): «${mid.err ? mid.err.message : 'NO ERROR'}», the link's target byte for byte; RED (the count cut): «${rMid.err ? rMid.err.message : 'NO ERROR'}» while ${rMid.first}/${rMid.first}.txt WAS replaced`, { mid: mid.err && mid.err.message, rMid: rMid.err && rMid.err.message });
  ok(!!mid2.err && /^landed 1 of \d+ in .+: .+: the disk could not read or write it$/.test(mid2.err.message) && same(mid2.landedNew, NEW) && same(mid2.otherNow, OLD) && !mid2.left.length
    && !!rMid2.err && /— not saved, nothing was replaced$/.test(rMid2.err.message) && same(rMid2.landedNew, NEW),
    `…the second file's sync failing: «${mid2.err ? mid2.err.message : 'NO ERROR'}», that file byte for byte as it stood; RED (the count cut): «${rMid2.err ? rMid2.err.message : 'NO ERROR'}» while one WAS replaced`, { mid2: mid2.err && mid2.err.message, rMid2: rMid2.err && rMid2.err.message });
  // 主开发 r6651 (7), handed from lane bl-vault: A SET-ASIDE THAT CANNOT BE REMOVED AFTER A MOVE IS TOLD TO THE PERSON — the old tree's removal
  // refused (a placed EBUSY): the move done, its answer names the folder left and where, the route's reply carries it as a note the page
  // words (fsNoteText, run here with the dictionaries: en / zh / ja); RED: the set-aside said only to the journal (the answer's field cut)
  // B-e0df round 3 (r7001): a folder onto a folder now MERGES (nothing set aside) — the set-aside's case is a LINK at the name, the folder in its place
  const KEPT_CUT = MC.write(SFW_REL, withOps(anchored(SFW, '  if (sameDisk(src, dest)) { try { swap(src); RENAMED = src; return kept; }', '  if (sameDisk(src, dest)) { try { swap(src); RENAMED = src; return null; }', 'the set-aside returned')), 'sfw-kept-cut');   // stale-pins: kept — the RED cuts the answer's field
  const ak = await owRun(SFW_LIVE, 'move', undefined, { kind: 'tree-link', asideRmFail: true }), rAk = await owRun(KEPT_CUT, 'move', undefined, { kind: 'tree-link', asideRmFail: true });
  const akAt = ak.asides[0] ? path.join(ak.dir, ak.asides[0]) : null, akR = (ak.r && ak.r.result) || {};
  const DO_MOVE = require(MC.write(FILES_REL, FILES + '\nmodule.exports.__doMove = doMove;   // the suite\'s own handle (this copy only)\n', 'files-do-move')).__doMove;
  const routeMove = async (sfwPath) => {
    const dir = path.join(ROOT, `ow-route-${++seq}`), src = path.join(dir, 'src-tree'), dest = path.join(dir, 'dest-tree');
    fs.mkdirSync(src, { recursive: true }); fs.writeFileSync(path.join(src, 'a.txt'), NEW); const away = path.join(dir, 'elsewhere'); fs.mkdirSync(away); fs.writeFileSync(path.join(away, 'a.txt'), OLD); fs.symlinkSync(away, dest);   // a LINK at the name (r7001)
    const OPS = require(sfwPath).__OPS, keepRm = fs.rmSync, res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } };
    fs.rmSync = function placedRm(p, ...a) { if (/\.vs-old-/.test(path.basename(String(p)))) throw Object.assign(new Error('EBUSY: a placed failed removal'), { code: 'EBUSY' }); return keepRm.call(fs, p, ...a); };
    try { await DO_MOVE({ body: { src, dest, overwrite: true }, query: {}, app: { locals: { safeFs: { call: async (op, p) => OPS[op](p).result } } } }, res); } finally { fs.rmSync = keepRm; }
    return { res, dir, asides: fs.readdirSync(dir).filter((n) => /\.vs-old-/.test(n)) };
  };
  const rt = await routeMove(SFW_LIVE), rRt = await routeMove(KEPT_CUT), note = (rt.res.body && rt.res.body.notes && rt.res.body.notes[0]) || {};
  // the laws unit's should (r6759): a Cancel pressed WHILE this machine's move runs (one call of the worker: it cannot stop it) — the road
  // HOLDS it: the op is never marked «cancelled» at the press, and the reply carries the move's note; RED (the hold cut): «cancelled» at once
  // (the page's sink then drops the reply and its note)
  const HOLD_CUT = anchored(anchored(FILES, "    if (op) { if (op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was moved', cancelled: true }); op.holdsCancel = true; }\n", '', 'this machine\'s move holds its Cancel'),
    "  op.holdsCancel = true;   // the copy and the move HOLD their Cancel (the DELETE only asks)\n", '', 'the mark\'s hold (r7516 (1))');   // BOTH holds cut: the defect whole
  const DO_MOVE_HC = require(MC.write(FILES_REL, HOLD_CUT + '\nmodule.exports.__doMove = doMove;   // the suite\'s own handle (this copy only)\n', 'files-do-move-hold-cut')).__doMove;
  const heldMove = async (doMove) => {
    const dir = path.join(ROOT, `ow-held-${++seq}`), src = path.join(dir, 'src-tree'), dest = path.join(dir, 'dest-tree'), away = path.join(dir, 'elsewhere');
    fs.mkdirSync(src, { recursive: true }); fs.writeFileSync(path.join(src, 'a.txt'), NEW); fs.mkdirSync(away); fs.writeFileSync(path.join(away, 'a.txt'), OLD); fs.symlinkSync(away, dest);
    const OPS = require(SFW_LIVE).__OPS, keepRm = fs.rmSync, res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } };
    const op = { done: 0, total: 0, status: 'running', error: null, cancel: null }; let atPress = null;
    // the DELETE route's own three steps, pressed the moment the worker's move is asked (a fact of the road, never a timer)
    const call = async (name, p) => { if (name === 'move') { op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; try { op.cancel?.(); } catch { } atPress = op.status; } return OPS[name](p).result; };
    fs.rmSync = function placedRm(p, ...a) { if (/\.vs-old-/.test(path.basename(String(p)))) throw Object.assign(new Error('EBUSY: a placed failed removal'), { code: 'EBUSY' }); return keepRm.call(fs, p, ...a); };
    try { await doMove({ body: { src, dest, overwrite: true }, query: {}, _transferOp: op, app: { locals: { safeFs: { call } } } }, res); } finally { fs.rmSync = keepRm; }
    return { atPress, held: !!op.holdsCancel, res };
  };
  const hm = await heldMove(DO_MOVE), rHm = await heldMove(DO_MOVE_HC);
  ok(hm.atPress === 'running' && hm.held && hm.res.code === 200 && hm.res.body.notes && hm.res.body.notes[0].code === 'aside_kept' && HOLD_CUT !== FILES && rHm.atPress === 'cancelled',
    `a Cancel pressed while this machine's move ran: held (the op still «${hm.atPress}»), the reply's note «${hm.res.body && hm.res.body.notes && hm.res.body.notes[0].code}» reaches the page; RED (the hold cut): «${rHm.atPress}» at the press — the reply and its note dropped`, { hm: { atPress: hm.atPress, body: hm.res.body }, rHm: rHm.atPress });
  const OPS_TEXT = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8');
  const fnOf = (name) => { const i = OPS_TEXT.indexOf(`export function ${name}(`), j = OPS_TEXT.indexOf('\n}\n', i); return OPS_TEXT.slice(i + 'export '.length, j + 2); };
  const dictOf = async (lang) => { const f = path.join(ROOT, `dict-${lang}.mjs`); fs.copyFileSync(path.join(REPO, `src/lib/i18n-${lang}.js`), f); return (await import(f)).default; };
  const DICTS = { en: {}, zh: await dictOf('zh'), ja: await dictOf('ja') };
  const noteSays = (lang, n) => new Function('t', `${fnOf('fsNoteText')}\nreturn fsNoteText;`)((s, p) => { let x = Object.prototype.hasOwnProperty.call(DICTS[lang], s) ? DICTS[lang][s] : s; if (p) x = x.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)); return x; })(n);
  const words = { en: noteSays('en', note), zh: noteSays('zh', note), ja: noteSays('ja', note) }, rtAt = rt.asides[0] ? path.join(rt.dir, rt.asides[0]) : null;
  ok(!ak.err && !!akAt && akR.asideKept === akAt && akR.asideWhy === 'EBUSY' && same(ak.at, NEW) && same(fs.readFileSync(path.join(akAt, 'a.txt')), OLD) && same(fs.readFileSync(path.join(akAt, 'only-there.txt')), OLD) && !ak.srcLeft
    && rt.res.code === 200 && rt.res.body.success === true && note.code === 'aside_kept' && note.name === 'dest-tree' && !!rtAt && note.aside === rt.asides[0] && note.dir === rt.dir && note.why === 'EBUSY'
    && words.en === `«dest-tree» was replaced, but the one it replaced could not be removed (EBUSY): it is left as ${rt.asides[0]} in ${rt.dir}` && words.zh !== words.en && words.zh.includes(rt.dir) && words.ja !== words.en && words.ja.includes(rt.dir)
    && !!rAk.r && !rAk.r.result.asideKept && rAk.asides.length === 1 && rRt.res.code === 200 && !rRt.res.body.notes && rRt.asides.length === 1,
    `a set-aside the move could not remove: the move done, its answer names it (${akAt ? path.basename(akAt) : '?'}, byte for byte the old tree), the reply's note says «${words.en}» / «${words.zh}» / «${words.ja}»; RED (the answer's field cut): the folder left (${rRt.asides.join(', ')}) and the reply says nothing`, { akR, note, rRt: rRt.res.body });
  // …and across devices (its staged copy renamed in, the set-aside's removal refused): the same answer; RED: that road's return cut
  const KEPT_CUT_X = MC.write(SFW_REL, withOps(anchored(SFW, '  fs.rmSync(src, { recursive: true, force: true });\n  return kept;\n}\n', '  fs.rmSync(src, { recursive: true, force: true });\n}\n', 'the set-aside returned across devices')), 'sfw-kept-cut-x');   // stale-pins: kept — the RED cuts the answer's field
  const akx = await owRun(SFW_LIVE, 'move', undefined, { kind: 'tree-link', exdev: true, asideRmFail: true }), rAkx = await owRun(KEPT_CUT_X, 'move', undefined, { kind: 'tree-link', exdev: true, asideRmFail: true });
  const akxAt = akx.asides[0] ? path.join(akx.dir, akx.asides[0]) : null;
  ok(!akx.err && !!akxAt && !!akx.r && akx.r.result.asideKept === akxAt && same(akx.at, NEW) && same(fs.readFileSync(path.join(akxAt, 'only-there.txt')), OLD) && !akx.srcLeft && !!rAkx.r && !rAkx.r.result.asideKept && rAkx.asides.length === 1,
    `…ACROSS DEVICES (the staged copy renamed in): its answer names it too (${akxAt ? path.basename(akxAt) : '?'}, the old tree byte for byte); RED (that road's return cut): the folder left (${rAkx.asides.join(', ')}), the answer silent`, { akx: akx.r && akx.r.result, rAkx: rAkx.r && rAkx.r.result });
  // SAID, not changed (one line each): a stop between the two renames leaves the old one as `<name>.vs-old-<tag>` beside it (kb, notes);
  // a case-only rename of a folder on a case-folding disk, and two hard links of one file, answer by the rename's own law (nothing lost)
}

// ⑤ a DAV upload (src/webdav.js, the PUT)
console.log('⑤ a DAV upload (src/webdav.js PUT)');
const DAV_REL = 'src/webdav.js', DAV = fs.readFileSync(path.join(REPO, DAV_REL), 'utf8');
async function davRun(modPath, fail, { stand = null, onStream = null } = {}) {
  const dir = path.join(ROOT, `dav-${++seq}`); fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, 'upload.txt');
  if (stand) fs.writeFileSync(target, stand);   // a file that already stands under the name (the upload replaces it: 204)
  const { registerWebdav } = require(modPath);
  let handler = null;
  registerWebdav({ use: (p, fn) => { if (p === '/dav') handler = fn; } }, { tokens: { resolve: () => ({ mode: 'rw', root: dir }) } });   // a token store of the suite's own: one share, the scratch folder
  const buf = Buffer.from('a made-up upload\n'.repeat(2048));
  const req = Object.assign(Readable.from([buf]), { method: 'PUT', path: '/upload.txt', url: '/upload.txt', headers: {} });
  let done; const finished = new Promise((r) => { done = r; });
  const answers = [];
  const res = { code: 200, text: '', headers: {}, headersSent: false, set(k, v) { this.headers[k] = v; return this; }, type() { return this; }, status(c) { this.code = c; return this; },
    end() { answers.push(this.code); this.headersSent = true; done(); return this; }, send(t) { this.text = String(t); answers.push(this.code); this.headersSent = true; done(); return this; } };
  const keepCWS = fs.createWriteStream;
  let stream = null;
  fs.createWriteStream = (...a) => { const w = keepCWS(...a); stream = w; if (onStream) onStream(w); return w; };   // the suite's own hand on the upload's stream (its landing's end is waited for)
  let answered = false;
  try {
    const out = await recorded(async () => { await handler(req, res); answered = await Promise.race([finished.then(() => true), new Promise((r) => setTimeout(() => r(false), 5000))]); if (stream && stream.landing) await stream.landing; }, fail);   // the first answer, then the landing's OWN end (a second answer or a late rename is seen)
    if (!answered) ok(false, 'HARNESS: the upload was never answered within 5 s (the wait\'s own bound)');
    return { ...out, res, dir, buf, answers, now: fs.existsSync(target) ? fs.readFileSync(target) : null };
  } finally { fs.createWriteStream = keepCWS; }
}
{
  const S = SITE.dav, at = (kind, code = true) => (k, p) => k === kind && /\.vsdav-/.test(String(p)) ? code : false;
  const live = await davRun(path.join(REPO, DAV_REL));
  ok(live.res.code === 201 && !!live.now && live.now.equals(live.buf), 'the upload lands whole under its name (201)', `${live.res.code} ${live.res.text}`);
  ok(live.log.some((x) => /^sync upload\.txt\.vsdav-/.test(x)) && live.log.findIndex((x) => /^sync upload\.txt\.vsdav-/.test(x)) < live.log.findIndex((x) => /^rename upload\.txt\.vsdav-/.test(x)) && !live.log.some((x) => /^(writeFileSync|fsyncSync) /.test(x)), 'its temp is synced ONCE at its end, BEFORE the rename — through the thread pool', live.log.join(' → '));
  const over = await davRun(path.join(REPO, DAV_REL), undefined, { stand: OLD });
  ok(over.res.code === 204 && !!over.now && over.now.equals(over.buf), 'over a file that stands: replaced whole (204)', `${over.res.code}`);
  for (const kind of ['sync', 'close']) {
    const f = await davRun(path.join(REPO, DAV_REL), at(kind));
    ok(f.res.code === 500 && /upload\.txt could not be put on disk \(EIO\) — not saved/.test(f.res.text) && !f.now && tmpLeft(f.dir, /vsdav-/).length === 0 && !f.log.some((x) => x.startsWith('rename')) && f.answers.length === 1,
      `a PLACED failure at the ${kind} is a failed upload, said by name (a 500 whose body names it), answered once: nothing renamed, no temp left (removed BEFORE the answer — no wait)`, `${f.res.code} ${f.res.text} · ${fs.readdirSync(f.dir).join(', ') || 'empty'}`);
    const s = await davRun(path.join(REPO, DAV_REL), at(kind), { stand: OLD });
    ok(s.res.code === 500 && !!s.now && s.now.equals(OLD) && tmpLeft(s.dir, /vsdav-/).length === 0, `…over a file that already STANDS: after the placed failure at the ${kind} it is byte for byte as it was`, `${s.res.code} · ${s.now ? s.now.length : 'gone'} bytes`);
  }
  // ONE ANSWER (r4634 small c): the stream's own failure after its finish (its close: a network folder's deferred write error) answers 500
  // first — PLACED: the suite's hand on the stream emits it while the landing is held at its sync; the landing then answers nothing more
  // and renames nothing
  let wHand = null;
  const once = await davRun(path.join(REPO, DAV_REL), (k, p) => k === 'sync' && /\.vsdav-/.test(String(p)) ? async () => { wHand.emit('error', Object.assign(new Error('EIO: a placed late close of the upload\'s stream'), { code: 'EIO' })); } : false, { onStream: (w) => { wHand = w; } });
  ok(!!wHand && once.answers.length === 1 && once.answers[0] === 500 && !once.now && !once.log.some((x) => x.startsWith('rename')), 'the stream\'s own failure while the upload lands: ONE answer (500), nothing renamed after it, nothing in its place', `${JSON.stringify(once.answers)} · ${once.log.join(' → ')}`);
  const twiceText = anchored(anchored(DAV, "  if (!fault && streamFailed()) fault = streamFailed();   // the stream's own write or close failed meanwhile: a failed upload\n", '', 'the 31dca7dd2 form: the stream\'s failure not read'),
    'then(() => { if (!res.headersSent) res.status(existed ? 204 : 201).end(); }', 'then(() => { res.status(existed ? 204 : 201).end(); }', 'the 31dca7dd2 form: answered again');
  const twiceText2 = anchored(twiceText, 'async () => { await fsp.unlink(tmp).catch(() => {}); if (!res.headersSent) res.status(500).end(); });', 'async () => { await fsp.unlink(tmp).catch(() => {}); res.status(500).end(); });', 'the 31dca7dd2 form: its failed rename answered again');
  let wHand2 = null;
  const tw = await davRun(MC.write(DAV_REL, twiceText2, 'dav-twice'), (k, p) => k === 'sync' && /\.vsdav-/.test(String(p)) ? async () => { wHand2.emit('error', Object.assign(new Error('EIO: a placed late close'), { code: 'EIO' })); } : false, { onStream: (w) => { wHand2 = w; } });
  ok(tw.answers.length === 2 && tw.answers[0] === 500 && tw.log.some((x) => x.startsWith('rename')), 'RED (the 31dca7dd2 form): answered TWICE (the 500, then the landing\'s own answer) and a rename tried after its failure was said', `${JSON.stringify(tw.answers)} · ${tw.log.join(' → ')}`);
  const n0 = saidOf(S.where).length, ns = await davRun(path.join(REPO, DAV_REL), at('sync', 'EOPNOTSUPP'));
  ok(ns.res.code === 201 && !!ns.now && ns.now.equals(ns.buf), 'a file system that does NOT DO A SYNC (a placed EOPNOTSUPP): the upload LANDS whole (201)', `${ns.res.code} ${ns.res.text}`);
  saidOnce(S, 'EOPNOTSUPP', n0, 'its no-sync answer');
  const nd = await davRun(MC.write(DAV_REL, noDoor(DAV, S), 'dav-nodoor'), at('sync', 'EOPNOTSUPP'));
  ok(nd.res.code === 500 && !nd.now, 'RED (the 31dca7dd2 form, the door\'s reading taken out): a folder with no sync REFUSED the upload', `${nd.res.code}`);
  const today = without(DAV, / try \{ await h\.sync\(\); \} catch \(se\) \{ if \(!FC\.syncUnsupportedLands\(se, 'a WebDAV upload'[^\n]*?\) fault = se; \}/, 'today: the upload renamed with nothing synced');
  const t = await davRun(MC.write(DAV_REL, today, 'dav-today'), at('sync'));
  ok(t.res.code === 201 && !t.log.some((x) => x.startsWith('sync')), 'RED (today\'s upload): renamed with nothing synced, and a failing disk is never asked', `${t.res.code} · ${t.log.join(' → ')}`);
}

// ⑥ a design file of the person's (src/design-fs.js writeUser, through its action)
console.log('⑥ a design file (src/design-fs.js writeUser)');
const DFS_REL = 'src/design-fs.js', DFS = fs.readFileSync(path.join(REPO, DFS_REL), 'utf8');
async function dfsRun(modPath, fail, { stand = null } = {}) {
  const dir = path.join(ROOT, `design-${++seq}`); fs.mkdirSync(dir, { recursive: true });
  const text = JSON.stringify({ tweak: 'a made-up value' }), f = path.join(dir, 'user.json');
  if (stand) fs.writeFileSync(f, stand);   // the tweak values that already stand
  const out = await recorded(() => require(modPath).run('write-user', { dir, text }), fail);
  return { ...out, dir, text, now: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null };
}
{
  const S = SITE.dfs, at = (kind, code = true) => (k, p) => k === kind && /\.user\.json\./.test(String(p)) ? code : false;
  const live = await dfsRun(path.join(REPO, DFS_REL));
  const iS = live.log.findIndex((x) => /^sync \.user\.json\..*\.tmp$/.test(x)), iR = live.log.findIndex((x) => /^rename \.user\.json\..*\.tmp$/.test(x));
  ok(!!live.r && live.r.ok === true && live.now === live.text && iS >= 0 && iS < iR, 'the design file lands whole, its handle synced BEFORE the rename (on the thread pool)', `${JSON.stringify(live.r)} · ${live.log.join(' → ')}`);
  for (const kind of ['sync', 'close']) {
    const f = await dfsRun(path.join(REPO, DFS_REL), at(kind));
    ok(!!f.r && f.r.ok === false && f.r.code === 'write_failed' && /\(EIO\)/.test(String(f.r.why || f.r.error || '')) && f.now === null && tmpLeft(f.dir, /\.tmp$/).length === 0 && !f.log.some((x) => x.startsWith('rename')), `a PLACED failure at the ${kind} is a failed write said by name (write_failed, the chip's words): nothing renamed, no temp left`, `${JSON.stringify(f.r)} · ${f.log.join(' → ')}`);
    const s = await dfsRun(path.join(REPO, DFS_REL), at(kind), { stand: OLD.toString() });
    ok(!!s.r && s.r.ok === false && s.now === OLD.toString() && tmpLeft(s.dir, /\.tmp$/).length === 0, `…over the tweak values that already STAND: after the placed failure at the ${kind} they are byte for byte as they were`, JSON.stringify(s.r));
  }
  const n0 = saidOf(S.where).length, ns = await dfsRun(path.join(REPO, DFS_REL), at('sync', 'EINVAL'));
  ok(!!ns.r && ns.r.ok === true && ns.now === ns.text, 'a file system that does NOT DO A SYNC (a placed EINVAL): the design file LANDS', JSON.stringify(ns.r));
  saidOnce(S, 'EINVAL', n0, 'its no-sync answer');
  const nd = await dfsRun(MC.write(DFS_REL, noDoor(DFS, S), 'design-nodoor'), at('sync', 'EINVAL'));
  ok(!!nd.r && nd.r.ok === false && nd.now === null, 'RED (the 31dca7dd2 form, the door\'s reading taken out): a folder with no sync REFUSED the design file', JSON.stringify(nd.r));
  const today = without(DFS, /\n {4}try \{ await fh\.sync\(\); \}[^\n]*/, 'today: the handle closed and renamed with nothing synced');
  const t = await dfsRun(MC.write(DFS_REL, today, 'design-today'), at('sync'));
  ok(!!t.r && t.r.ok === true && !t.log.some((x) => x.startsWith('sync')), 'RED (today\'s write): renamed with nothing synced, and a failing disk is never asked', t.log.join(' → '));
}

// ⑦ an export the person asked for (src/task-groups.js TaskGroupManager.exportToFile)
console.log('⑦ a Task Group export (src/task-groups.js exportToFile)');
const TG_REL = 'src/task-groups.js', TG = fs.readFileSync(path.join(REPO, TG_REL), 'utf8');
const TG_TMP = /^group\.md\.\d+\.[0-9a-f]{12}\.tmp$/;   // its OWN temp a call (r4634 small a)
async function tgRun(modPath, fail, { stand = null, twice = false } = {}) {
  const dir = path.join(ROOT, `export-${++seq}`); fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
  const { TaskGroupManager } = require(modPath);
  const m = new TaskGroupManager({ dataDir: path.join(dir, 'data'), onChange: () => { } });
  const t = m.create({ title: 'a made-up group', objective: 'made-up', folders: [dir] });
  const file = path.join(dir, 'out', 'group.md');
  if (stand) fs.writeFileSync(file, stand);   // an export that already stands at the path
  let second = null, started = false;
  // TWO EXPORTS TO ONE PATH AT ONCE (a double press): the first HELD at its sync while the second runs whole (PLACED, no clock)
  const f2 = twice ? (k, p) => k === 'sync' && !started ? async () => { started = true; second = await m.exportToFile(t.id, file).then((r) => ({ r }), (e) => ({ e })); } : false : fail;
  const out = await recorded(() => m.exportToFile(t.id, file), f2);
  return { ...out, dir, file, second, now: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null, text: m.renderRepoFile(m.get(t.id)) };
}
{
  const S = SITE.tg, at = (kind, code = true) => (k, p) => k === kind && TG_TMP.test(path.basename(String(p))) ? code : false;
  const live = await tgRun(path.join(REPO, TG_REL));
  ok(!live.err && live.r === live.file && !!live.now && /made-up group/.test(live.now), 'the export lands whole under its name', live.err ? live.err.message : String(live.r));
  const iS = live.log.findIndex((x) => /^sync group\.md\.\d+\.[0-9a-f]+\.tmp$/.test(x)), iR = live.log.findIndex((x) => /^rename group\.md\.\d+\.[0-9a-f]+\.tmp$/.test(x));
  ok(iS >= 0 && iS < iR && !live.log.some((x) => /^(writeFileSync|fsyncSync) /.test(x)), 'it is written and synced BEFORE the rename — through the thread pool (no writeFileSync / fsyncSync: the loop\'s other sync calls are the censuses\' — test-sync-fs-census, test-store-write-census)', live.log.join(' → '));
  for (const kind of ['sync', 'close']) {
    const f = await tgRun(path.join(REPO, TG_REL), at(kind));
    ok(!!f.err && /group\.md could not be put on disk \(EIO\) — not exported/.test(f.err.message) && !f.now && tmpLeft(path.join(f.dir, 'out'), /\.tmp$/).length === 0 && !f.log.some((x) => x.startsWith('rename')), `a PLACED failure at the ${kind} is a failed export said by name (the toast's words): nothing renamed, no temp left`, f.err ? f.err.message : 'NO ERROR');
    const s = await tgRun(path.join(REPO, TG_REL), at(kind), { stand: OLD.toString() });
    ok(!!s.err && s.now === OLD.toString() && tmpLeft(path.join(s.dir, 'out'), /\.tmp$/).length === 0, `…over an export that already STANDS: after the placed failure at the ${kind} it is byte for byte as it was`, s.err ? s.err.message : 'NO ERROR');
  }
  const two = await tgRun(path.join(REPO, TG_REL), undefined, { twice: true });
  ok(!two.err && two.r === two.file && !!two.second && two.second.r === two.file && two.now === two.text && tmpLeft(path.join(two.dir, 'out'), /\.tmp$/).length === 0, 'TWO EXPORTS TO ONE PATH AT ONCE (the first held at its sync while the second runs whole): EACH answered rightly, the file one whole export, no temp left', `${two.err ? two.err.message : 'ok'} · ${two.second && (two.second.e ? two.second.e.message : 'ok')}`);
  const shared = anchored(anchored(TG, "    const tmp = `${absPath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;", "    const tmp = absPath + '.tmp';", 'the 31dca7dd2 form: one temp for every export to a path'), "fs.promises.open(tmp, 'wx')", "fs.promises.open(tmp, 'w')", 'the 31dca7dd2 form: its open');   // stale-pins: kept (the release form WRITTEN BACK by this red copy — a replacement, never an anchor)
  const tw = await tgRun(MC.write(TG_REL, shared, 'export-shared'), undefined, { twice: true });
  ok(!!tw.err && /ENOENT/.test(tw.err.message), 'RED (the 31dca7dd2 form, one temp a path): the first export is answered WRONGLY (its rename finds no temp: ENOENT) for a file that was written', tw.err ? tw.err.message : 'NO ERROR');
  const n0 = saidOf(S.where).length, ns = await tgRun(path.join(REPO, TG_REL), at('sync', 'ENOTSUP'));
  ok(!ns.err && ns.now && /made-up group/.test(ns.now), 'a file system that does NOT DO A SYNC (a placed ENOTSUP): the export LANDS', ns.err ? ns.err.message : 'ok');
  saidOnce(S, 'ENOTSUP', n0, 'its no-sync answer');
  const ns2 = await tgRun(path.join(REPO, TG_REL), at('sync', 'EINVAL'));
  ok(!ns2.err && saidOf(S.where).length === 1, '…an EINVAL after it lands too, and nothing more is said (once a site)', saidOf(S.where));
  const nd = await tgRun(MC.write(TG_REL, noDoor(TG, S), 'export-nodoor'), at('sync', 'EINVAL'));
  ok(!!nd.err && !nd.now, 'RED (the 31dca7dd2 form, the door\'s reading taken out): a folder with no sync REFUSED the export', nd.err ? nd.err.message : 'NO ERROR');
  const today = without(TG, /\n {4}if \(h && !fault\) \{ try \{ await h\.sync\(\); \}[^\n]*/, 'today: the export renamed with nothing synced');
  const t = await tgRun(MC.write(TG_REL, today, 'export-today'), at('sync'));
  ok(!t.err && !t.log.some((x) => x.startsWith('sync')), 'RED (today\'s export, the sync taken out): renamed with nothing synced, a failing disk never asked', t.log.join(' → '));
}

// ⑧ a page's published content (src/server/published-pages.js publishContent)
console.log('⑧ a published page (src/server/published-pages.js publishContent)');
const PP_REL = 'src/server/published-pages.js', PP = fs.readFileSync(path.join(REPO, PP_REL), 'utf8');
const AGENT = '<!doctype html><title>a made-up page</title>', AGENT2 = '<!doctype html><title>a made-up page, again</title>';
const snaps = (dir) => { try { return fs.readdirSync(path.join(dir, 'published-pages')).filter((n) => /\.(html|bin)$/.test(n)); } catch { return []; } };
async function ppRun(modPath, fail, { first = false, html = AGENT, srcKey = 'local:/made-up/page.html', hand = null } = {}) {
  const dir = path.join(ROOT, `pages-${++seq}`); fs.mkdirSync(dir, { recursive: true });
  const pages = require(modPath).create({ dataDir: dir });
  const ctx = { dir, pages };
  if (first) ctx.firstAns = await pages.publishContent({ html: AGENT, name: 'made-up', srcKey, sessionId: 's-made-up' });   // the page as it stands
  const f = hand ? hand(ctx) : fail;
  const out = await recorded(() => pages.publishContent({ html, name: 'made-up', srcKey, sessionId: 's-made-up' }), f);
  if (ctx.later) ctx.laterAns = await ctx.later;
  return { ...out, ...ctx, list: pages.list({}) };
}
const pageText = (r) => { const p = r.list[0]; try { return fs.readFileSync(path.join(r.dir, 'published-pages', p.id + '.html'), 'utf8'); } catch { return null; } };
{
  const S = SITE.pp, at = (kind, code = true) => (k, p) => k === kind && /\.html\.tmp$/.test(String(p)) ? code : false;
  const live = await ppRun(path.join(REPO, PP_REL));
  const iS = live.log.findIndex((x) => /^sync .*\.html\.tmp$/.test(x)), iR = live.log.findIndex((x) => /^rename .*\.html\.tmp$/.test(x));
  ok(!live.err && !!live.r && !!live.r.page && live.list.length === 1, 'the page is published and recorded', live.err ? live.err.message : JSON.stringify(live.r && (live.r.error || live.r.page && live.r.page.id)));
  ok(iS >= 0 && iS < iR && !live.log.some((x) => /^(writeFileSync|fsyncSync) .*\.html/.test(x)), 'its content is written and synced BEFORE the rename — through the thread pool (no writeFileSync / fsyncSync of it: the loop\'s other sync calls are the censuses\')', live.log.join(' → '));
  for (const kind of ['sync', 'close']) {
    const f = await ppRun(path.join(REPO, PP_REL), at(kind));
    ok(!!f.r && /the page could not be put on disk \(EIO\) — not published/.test(String(f.r.error)) && f.list.length === 0 && tmpLeft(path.join(f.dir, 'published-pages'), /\.tmp$/).length === 0 && !f.log.some((x) => x.startsWith('rename')), `a PLACED failure at the ${kind} is a failed publish said by name: nothing renamed, nothing recorded, no temp left`, `${JSON.stringify(f.r)} · ${f.log.join(' → ')}`);
    const s = await ppRun(path.join(REPO, PP_REL), at(kind), { first: true, html: AGENT2 });
    ok(!!s.r && !!s.r.error && s.list.length === 1 && pageText(s) === AGENT && s.list[0].size === Buffer.byteLength(AGENT) && tmpLeft(path.join(s.dir, 'published-pages'), /\.tmp$/).length === 0, `…a RE-publish over the page that STANDS: after the placed failure at the ${kind} its content is byte for byte as it was, its row unchanged`, `${JSON.stringify(s.r)} · ${pageText(s)}`);
  }
  // r4634 MUST 1 → r5680: ONE SOURCE, ONE PAGE, WHOEVER PUBLISHES — the person's own Publish asked INSIDE an agent's content write (at its
  // sync, a hold) now WAITS in its source's order (both roads in one order since r5680): one row, the agent's page first, the person's
  // Publish then replacing it (the same id, its content the person's), one file. Both defences judged alone, and the release's road red
  const personRun = async (modPath) => {
    const dir = path.join(ROOT, `pages-person-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report.html'), MINE = '<!doctype html><title>the person\'s own</title>'; fs.writeFileSync(file, MINE);
    const pages = require(modPath).create({ dataDir: dir });
    let personAsk = null;
    const out = await recorded(async () => { const a = await pages.publishContent({ html: AGENT, name: 'made-up', srcKey: 'local:' + file, sessionId: 's-made-up' }); return { a, person: personAsk ? await personAsk : null }; },
      (k, p) => k === 'sync' && /\.html\.tmp$/.test(String(p)) && !personAsk ? async () => { personAsk = pages.publish({ srcPath: file, name: 'the person\'s' }); } : false);
    const rows = pages.list({}).filter((p) => p.srcKey === 'local:' + file);
    return { ...out, a: out.r && out.r.a, person: out.r && out.r.person, dir, rows, files: snaps(dir), list: rows, MINE };
  };
  const one = await personRun(path.join(REPO, PP_REL));
  ok(!!one.person && !!one.person.page && !!one.a && !!one.a.page && one.rows.length === 1 && one.person.page.id === one.a.page.id && one.a.page.replaced === false && one.person.page.replaced === true && pageText(one) === one.MINE && one.files.length === 1,
    'the person\'s Publish asked INSIDE an agent\'s write WAITS in its source\'s order: ONE row; the agent\'s page first, the person\'s Publish then replaces it (the same id), its content the person\'s, one file', `${one.rows.length} row(s) · ${one.files.join(', ')} · ${JSON.stringify({ a: one.a && (one.a.page ? one.a.page.replaced : one.a.error), person: one.person && (one.person.page ? one.person.page.replaced : one.person.error) })}`);
  const ORDER_LINE = "    return inOrder('local:' + abs, () => publishNow({ ...args, abs }));\n", NO_ORDER_LINE = "    return publishNow({ ...args, abs });\n";
  const READ_RE = / else \{\n {6}\/\/ r4634 MUST 1[\s\S]*?\n {6}\}\n {4}\}/;
  const noOrderP = anchored(PP, ORDER_LINE, NO_ORDER_LINE, 'the person\'s Publish outside its source\'s order');
  const o1 = await personRun(MC.write(PP_REL, noOrderP, 'pages-noorder-person'));
  ok(o1.rows.length === 1 && o1.files.length === 1, 'DEFENCE alone: the Publish outside the order still makes ONE page — the read again by the source ADOPTS the row that appeared', `${o1.rows.length} row(s) · ${o1.files.join(', ')}`);
  const r1x = await personRun(MC.write(PP_REL, anchored(PP, READ_RE, '', 'no read again by the source'), 'pages-noread'));
  ok(r1x.rows.length === 1 && r1x.files.length === 1, 'DEFENCE alone: with no read again by the source, the ORDER still makes ONE page', `${r1x.rows.length} row(s) · ${r1x.files.join(', ')}`);
  const both = anchored(anchored(PP, ORDER_LINE, NO_ORDER_LINE, 'the person\'s Publish outside its source\'s order'), READ_RE, '', 'no read again by the source');
  const two = await personRun(MC.write(PP_REL, both, 'pages-noorder-noread'));
  ok(two.rows.length === 2 && two.files.length === 2, 'RED (the release\'s interleave: the Publish outside the order AND no read again by the source): TWO pages for one source, served from two files', `${two.rows.length} row(s) · ${two.files.join(', ')}`);
  // …a row TAKEN DOWN during the adoption's own rename (r4675's should; a HOLD at the rename). An adoption forms only where a row of the
  // source appeared during a write — a lift, or (here) a copy whose Publish skips the order: the person's Publish adopts the agent's row
  const adoptDown = async (modPath) => {
    const dir = path.join(ROOT, `pages-adopt-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report.html'); fs.writeFileSync(file, '<!doctype html><title>the person\'s own</title>');
    // every broadcast the store makes (its onPublished: what every client's list is told) — the person's publish names its page «the person's»
    const sent = [], pages = require(modPath).create({ dataDir: dir, onPublished: (pg, extra) => { sent.push({ id: pg && pg.id, name: pg && pg.name, removed: !!(extra && extra.removed) }); } });
    let personAsk = null, agentP = null, agentDone = null, removed = null;
    // placed, no clock: the person's Publish (outside the order) is held at ITS sync until the agent's publish has answered, so the agent's
    // row stands first and the person's Publish is the one that adopts it
    const out = await recorded(async () => { agentP = pages.publishContent({ html: AGENT, name: 'made-up', srcKey: 'local:' + file, sessionId: 's-made-up' }); agentDone = await agentP; return personAsk ? await personAsk : null; },
      (k, p) => k === 'sync' && /\.html\.tmp$/.test(String(p)) && !personAsk ? async () => { personAsk = pages.publish({ srcPath: file, name: 'the person\'s' }); }
        : k === 'sync' && /\.html\.tmp$/.test(String(p)) && personAsk ? async () => { await agentP; }
        : k === 'rename' && agentDone && agentDone.page && !removed && /\.html$/.test(String(p)) && !String(p).includes(agentDone.page.id) ? async () => { removed = pages.remove(agentDone.page.id); } : false);
    return { ...out, dir, removed, sent, list: pages.list({}), files: snaps(dir) };
  };
  const personSent = (x) => x.sent.filter((e) => e.name === 'the person\'s' && !e.removed).length;
  const ad = await adoptDown(MC.write(PP_REL, noOrderP, 'pages-noorder-adopt'));
  ok(!!ad.removed && !!ad.r && /taken down while it was being published — not published/.test(String(ad.r.error)) && ad.list.length === 0 && ad.files.length === 0 && personSent(ad) === 0, 'the adopted row TAKEN DOWN during the adoption\'s rename: said by name, no row, no file of it left, never broadcast as published', `${JSON.stringify(ad.r)} · ${ad.files.join(', ')}`);
  const noAdoptDown = anchored(noOrderP, "        if (!store.pages.some((p) => p.id === appeared.id)) { await fs.promises.unlink(into).catch(() => { }); return { ok: false, answer: { error: 'the page was taken down while it was being published — not published' } }; }   // taken down during the rename or its twin's removal (r4675 / w7e5c5694's shoulds): read AFTER the last await\n", '', 'no read after the adoption\'s rename');
  const ad2 = await adoptDown(MC.write(PP_REL, noAdoptDown, 'pages-noadoptdown'));
  // law 9 (lane lg-store-writes, the pages' small unit, 主开发 r6600): each publish road now reads its row again after its LAST await too (the
  // twin's removal comes after the list landed), so without the adoption's own read the answer still says «taken down» and no file is left;
  // what this read alone keeps is the BROADCAST: without it the gone row is written over in memory and told to every client as published
  ok(!!ad2.r && /taken down while it was being published/.test(String(ad2.r.error)) && ad2.list.length === 0 && personSent(ad2) === 1, 'RED (no read after the adoption\'s rename): a page whose row is gone is BROADCAST to every client as published (the read after the last await still answers it taken down)', `${JSON.stringify(ad2.r && (ad2.r.page ? 'a page' : ad2.r.error))} · ${personSent(ad2)} broadcast(s) of the person\'s page · ${ad2.files.join(', ')}`);
  // ONE ORDER A SOURCE: a second re-publish arriving while the first is held at its sync waits for it (the publishing map)
  // the hold starts the second; if it BEGAN AT ONCE (no order: its first act, the list's hold read, ran inside the call) the hold waits for it
  // to end, so its write meets the first's on the same temp (placed, no clock); in order it waits behind the first, never for it
  const queued = (ctx) => { let reads = 0; const hd = ctx.pages._hold, held0 = hd.held.bind(hd); hd.held = () => { reads++; return held0(); };
    return (k, p) => k === 'sync' && /\.html\.tmp$/.test(String(p)) && !ctx.later ? async () => { const r0 = reads; ctx.later = ctx.pages.publishContent({ html: AGENT, name: 'made-up', srcKey: 'local:/made-up/page.html' }); if (reads > r0) await ctx.later.catch(() => { }); } : false; };
  const q = await ppRun(path.join(REPO, PP_REL), undefined, { first: true, html: AGENT2, hand: queued });
  ok(!!q.r && !!q.r.page && !!q.laterAns && !!q.laterAns.page && q.list.length === 1 && pageText(q) === AGENT && tmpLeft(path.join(q.dir, 'published-pages'), /\.tmp$/).length === 0, 'TWO RE-PUBLISHES OF ONE PAGE AT ONCE: the second waits for the first, both answered, one row, the later content stands', `${JSON.stringify(q.r && (q.r.error || 'ok'))} · ${JSON.stringify(q.laterAns && (q.laterAns.error || 'ok'))}`);
  const noOrder = anchored(PP, 'const run = prev.then(fn, fn);', 'const run = fn();', 'no order a source');
  const q2 = await ppRun(MC.write(PP_REL, noOrder, 'pages-noorder'), undefined, { first: true, html: AGENT2, hand: queued });
  ok(!!q2.r && !!q2.r.page && !!q2.laterAns && !!q2.laterAns.page && pageText(q2) === AGENT2, 'RED (no order a source): the LATER asked content is written over by the earlier one, whose rename landed last (each its own temp since r5760)', `${JSON.stringify(q2.r && (q2.r.error || 'ok'))} · ${pageText(q2) === AGENT2 ? 'the earlier content stands' : 'the later stands'}`);
  // A PAGE TAKEN DOWN WHILE ITS RE-PUBLISH IS WRITTEN (placed at the sync): it stays down, said; its content just written removed
  const takeDown = (ctx) => (k, p) => k === 'sync' && /\.html\.tmp$/.test(String(p)) && !ctx.removed ? async () => { ctx.removed = ctx.pages.remove(ctx.firstAns.page.id); } : false;
  const d = await ppRun(path.join(REPO, PP_REL), undefined, { first: true, html: AGENT2, hand: takeDown });
  ok(!!d.r && /taken down while it was being published — not published/.test(String(d.r.error)) && d.list.length === 0 && snaps(d.dir).length === 0, 'a page TAKEN DOWN while its re-publish is written: it stays down, said by name, no file of it left', `${JSON.stringify(d.r)} · ${snaps(d.dir).join(', ')}`);
  const noDown = anchored(PP, "      if (!cur) { await fs.promises.unlink(fp).catch(() => { }); return { ok: false, answer: { error: 'the page was taken down while it was being published — not published' } }; }\n", '', 'no read of a take-down');
  const d2 = await ppRun(MC.write(PP_REL, noDown, 'pages-nodown'), undefined, { first: true, html: AGENT2, hand: takeDown });
  ok(d2.list.length === 1, 'RED (no read of the take-down): the page taken down is PUBLISHED BACK', `${d2.list.length} row(s)`);
  // THE KIND FLIP's TWIN (round w7e5c5694's should, closed at r5680): a page re-published as ANOTHER KIND (html → binary) has its old
  // twin removed BEFORE its row is read again — a take-down placed DURING that removal (a HOLD at the twin's unlink) stays down: no answer
  // with a page whose row is gone, no file of it left
  const BIN = Buffer.from('made-up binary bytes of a page'), MT = 'application/pdf';
  const flipRun = async (modPath) => {
    const dir = path.join(ROOT, `pages-flip-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    const pages = require(modPath).create({ dataDir: dir }), srcKey = 'local:/made-up/flip.html';
    const first = await pages.publishContent({ html: AGENT, name: 'made-up', srcKey, sessionId: 's-made-up' });
    let removed = null;
    const out = await recorded(() => pages.publishContent({ html: BIN, name: 'made-up', srcKey, sessionId: 's-made-up', mediaType: MT }),
      (k, p) => k === 'unlink' && first.page && path.basename(String(p)) === first.page.id + '.html' && !removed ? async () => { removed = pages.remove(first.page.id); } : false);
    return { ...out, dir, first, removed, list: pages.list({}), files: snaps(dir) };
  };
  const fl = await flipRun(path.join(REPO, PP_REL));
  ok(!!fl.removed && !!fl.r && /taken down while it was being published — not published/.test(String(fl.r.error)) && fl.list.length === 0 && fl.files.length === 0, 'a page re-published as ANOTHER KIND, taken down DURING its old twin\'s removal: said by name, no row, no file of it left', `${JSON.stringify(fl.r)} · ${fl.files.join(', ')}`);
  // 主开发 r6600 (lane lg-store-writes, the pages' small unit): the twin is removed only once the LIST landed (a list write that fails puts
  // the old kind back onto a file still there), so each publish road reads its row again AFTER that removal, its last await (law 9: the
  // release's in-landing removal these reds planted back is gone; the red is now that read taken out)
  const READ_AFTER = "    if (!store.pages.some((p) => p.id === rec.id)) { await fs.promises.unlink(landed.file).catch(() => { }); return { error: 'the page was taken down while it was being published — not published' }; }   // a take-down during the twin's removal stays down: read AFTER the last await (r4675 / w7e5c5694's shoulds)\n";
  const END_CONTENT = "    return { page: { ...pub(rec, req), replaced } };\n  }\n\n  function setFlags(", END_PERSON = "    return { page: { ...pub(rec, req), replaced } };\n  }\n\n  // THE PAGE's LANDING";
  const twinLate = anchored(PP, READ_AFTER + END_CONTENT, END_CONTENT, 'an agent\'s publish with no read after the twin\'s removal');
  const fl2 = await flipRun(MC.write(PP_REL, twinLate, 'pages-twinlate'));
  ok(!!fl2.removed && !!fl2.r && !!fl2.r.page && fl2.list.length === 0, 'RED (no read after the twin\'s removal): answered WITH a page whose row is gone', `${JSON.stringify(fl2.r && (fl2.r.page ? 'a page' : fl2.r.error))} · ${fl2.files.join(', ')}`);
  // …and the ADOPTION's twin (the same should, its adoption branch): the person's Publish (an .html page) adopting an agent's row of
  // another kind (binary) removes that row's twin, then reads the row — a take-down placed during that removal stays down. Driven through
  // the copy whose Publish skips the order (an adoption forms only so, or by a lift), the person's Publish held at ITS sync until the
  // agent's publish answered (placed, no clock)
  const flipAdopt = async (modPath) => {
    const dir = path.join(ROOT, `pages-flipadopt-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report.html'); fs.writeFileSync(file, '<!doctype html><title>the person\'s own</title>');
    const pages = require(modPath).create({ dataDir: dir });
    let personAsk = null, agentP = null, agentDone = null, removed = null;
    const out = await recorded(async () => { agentP = pages.publishContent({ html: BIN, name: 'made-up', srcKey: 'local:' + file, sessionId: 's-made-up', mediaType: MT }); agentDone = await agentP; return personAsk ? await personAsk : null; },
      (k, p) => k === 'sync' && /\.bin\.tmp$/.test(String(p)) && !personAsk ? async () => { personAsk = pages.publish({ srcPath: file, name: 'the person\'s' }); }
        : k === 'sync' && /\.html\.tmp$/.test(String(p)) && personAsk ? async () => { await agentP; }
        : k === 'unlink' && agentDone && agentDone.page && !removed && path.basename(String(p)) === agentDone.page.id + '.bin' ? async () => { removed = pages.remove(agentDone.page.id); } : false);
    return { ...out, dir, removed, list: pages.list({}), files: snaps(dir) };
  };
  const fa = await flipAdopt(MC.write(PP_REL, noOrderP, 'pages-noorder-flipadopt'));
  ok(!!fa.removed && !!fa.r && /taken down while it was being published — not published/.test(String(fa.r.error)) && fa.list.length === 0 && fa.files.length === 0, 'the adopted row of ANOTHER KIND taken down DURING its twin\'s removal: said by name, no row, no file of it left', `${JSON.stringify(fa.r)} · ${fa.files.join(', ')}`);
  const CHECK_LINE = "        if (!store.pages.some((p) => p.id === appeared.id)) { await fs.promises.unlink(into).catch(() => { }); return { ok: false, answer: { error: 'the page was taken down while it was being published — not published' } }; }   // taken down during the rename or its twin's removal (r4675 / w7e5c5694's shoulds): read AFTER the last await\n";
  const adoptLate = anchored(noOrderP, READ_AFTER + END_PERSON, END_PERSON, 'the person\'s Publish with no read after the adoption twin\'s removal');
  const fa2 = await flipAdopt(MC.write(PP_REL, adoptLate, 'pages-noorder-adoptlate'));
  ok(!!fa2.removed && !!fa2.r && !!fa2.r.page && fa2.list.length === 0, 'RED (no read after the adoption twin\'s removal): answered WITH a page whose row is gone', `${JSON.stringify(fa2.r && (fa2.r.page ? 'a page' : fa2.r.error))} · ${fa2.files.join(', ')}`);
  // a hold begun during the adoption's rename: read again after it (the should's guard) — not driven: a hold begins only at the store's
  // first read (src/store-read-hold.js start), never during a write, and no fixture plants one by a road the product lacks (law 9) — said
  // a hold of the list begins only at the store's first read (src/store-read-hold.js start): it cannot begin during a write — the check
  // after the write stays as a guard, not driven here (said)
  const n0 = saidOf(S.where).length, ns = await ppRun(path.join(REPO, PP_REL), at('sync', 'EINVAL'));
  ok(!!ns.r && !!ns.r.page && ns.list.length === 1 && pageText(ns) === AGENT, 'a file system that does NOT DO A SYNC (a placed EINVAL): the page is PUBLISHED, its content whole', JSON.stringify(ns.r && (ns.r.error || 'ok')));
  saidOnce(S, 'EINVAL', n0, 'its no-sync answer');
  const nd = await ppRun(MC.write(PP_REL, noDoor(PP, S), 'pages-nodoor'), at('sync', 'EINVAL'));
  ok(!!nd.r && !!nd.r.error && nd.list.length === 0, 'RED (the 31dca7dd2 form, the door\'s reading taken out): a folder with no sync REFUSED the publish', JSON.stringify(nd.r));
  const today = without(PP, /\n {6}if \(h && !fault && live\.on\) \{ try \{ await h\.sync\(\); \}[^\n]*/, 'today: the page renamed with nothing synced');
  const t = await ppRun(MC.write(PP_REL, today, 'pages-today'), at('sync'));
  ok(!!t.r && !!t.r.page && !t.log.some((x) => x.startsWith('sync')), 'RED (today\'s publish, the sync taken out): renamed with nothing synced, a failing disk never asked', t.log.join(' → '));
  // ⑧b THE PERSON'S OWN PUBLISH (publish: the Pages page's Publish, POST /api/pages/publish; B-ddf3 slice 2, r5680). The release copied the
  // snapshot IN PLACE over the page's own file ON THE HUB's LOOP (copyFileSync: no temp, no sync — a failure or a power loss mid-copy left a
  // torn page under its share link); it now lands through the SAME door as an agent's publish: a temp through the thread pool, synced, renamed
  const MINE = '<!doctype html><title>the person\'s own</title>', MINE2 = '<!doctype html><title>the person\'s own, again (' + 'x'.repeat(4096) + ')</title>';
  const pubRun = async (modPath, fail, { stand = false, ro = false, big = null } = {}) => {
    const dir = path.join(ROOT, `pages-pub-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report.html'); fs.writeFileSync(file, big || MINE);
    const pages = require(modPath).create({ dataDir: dir });
    const firstAns = stand ? await pages.publish({ srcPath: file, name: 'the person\'s' }) : null;
    if (stand) fs.writeFileSync(file, MINE2);
    if (ro) fs.chmodSync(file, 0o444);   // r5760: a file a tool made read-only
    const out = await recorded(() => pages.publish({ srcPath: file, name: 'the person\'s' }), fail);
    const row = pages.list({})[0], at = row ? path.join(dir, 'published-pages', row.id + '.html') : null;
    return { ...out, dir, file, firstAns, list: pages.list({}), pageMode: at && fs.existsSync(at) ? fs.statSync(at).mode & 0o777 : null, pageBytes: at && fs.existsSync(at) ? fs.statSync(at).size : null };
  };
  const pl = await pubRun(path.join(REPO, PP_REL));
  const pS = pl.log.findIndex((x) => /^sync .*\.html\.tmp$/.test(x)), pR = pl.log.findIndex((x) => /^rename .*\.html\.tmp$/.test(x));
  ok(!pl.err && !!pl.r && !!pl.r.page && pl.r.page.replaced === false && pl.list.length === 1 && pageText(pl) === MINE, 'the person\'s Publish: the page is published and recorded, its content the person\'s file', pl.err ? pl.err.message : JSON.stringify(pl.r && (pl.r.error || pl.r.page.id)));
  ok(pS >= 0 && pS < pR && !pl.log.some((x) => /^(copyFileSync|writeFileSync|fsyncSync) .*\.html/.test(x)), '…its snapshot is written into a temp and SYNCED BEFORE the rename, through the thread pool (no copyFileSync / writeFileSync / fsyncSync of it on the loop)', pl.log.join(' → '));
  for (const kind of ['sync', 'close']) {
    const f = await pubRun(path.join(REPO, PP_REL), at(kind));
    ok(!!f.r && /the page could not be put on disk \(EIO\) — not published, nothing was replaced/.test(String(f.r.error)) && f.list.length === 0 && tmpLeft(path.join(f.dir, 'published-pages'), /\.tmp$/).length === 0 && !f.log.some((x) => x.startsWith('rename')), `the person's Publish, a PLACED failure at the ${kind}: a failed publish said by name — nothing renamed, nothing recorded, no temp left`, `${JSON.stringify(f.r)} · ${f.log.join(' → ')}`);
    const s = await pubRun(path.join(REPO, PP_REL), at(kind), { stand: true });
    ok(!!s.firstAns && !!s.firstAns.page && !!s.r && !!s.r.error && s.list.length === 1 && s.list[0].id === s.firstAns.page.id && pageText(s) === MINE && s.list[0].size === Buffer.byteLength(MINE) && tmpLeft(path.join(s.dir, 'published-pages'), /\.tmp$/).length === 0, `…a RE-Publish over the page that STANDS: after the placed failure at the ${kind} the page under its share link is byte for byte as it was, its row unchanged`, `${JSON.stringify(s.r)} · ${(pageText(s) || '').length} bytes`);
  }
  const pn = await pubRun(path.join(REPO, PP_REL), at('sync', 'EINVAL'));
  ok(!!pn.r && !!pn.r.page && pn.list.length === 1 && pageText(pn) === MINE, 'the person\'s Publish on a file system that does NOT DO A SYNC (a placed EINVAL): the page is PUBLISHED, its content whole', JSON.stringify(pn.r && (pn.r.error || 'ok')));
  ok(saidOf(S.where).length === 1, '…said by the SAME site as the agent\'s publish («a published page», already said once above): nothing more — ONE door for both roads', saidOf(S.where));
  // RED: the release's Publish — the copy IN PLACE over the standing page's file, a failure placed mid-copy (half the new bytes written)
  const LAND_CALL = /\n {4}const landed = await landPage\(\{ key: srcKey, rec: rec0,[\s\S]*?\n {4}let \{ rec \} = landed; const \{ replaced \} = landed;\n/;
  const RELEASE = "\n    let rec = rec0; const replaced = !!rec, landed = { size: st.size };\n    try {\n      fs.mkdirSync(pagesDir, { recursive: true });\n      fs.copyFileSync(abs, path.join(pagesDir, draft.id + '.html'));\n    } catch (e) { return { error: 'copy failed: ' + e.message }; }\n";
  const relPub = anchored(PP, LAND_CALL, RELEASE, 'the release\'s Publish: copyFileSync in place on the loop');
  const rp = await pubRun(MC.write(PP_REL, relPub, 'pages-release-publish'), (k, p) => k === 'copyFileSync' && /\.html$/.test(String(p)), { stand: true });
  const torn = pageText(rp);
  ok(!!rp.r && /copy failed/.test(String(rp.r.error)) && rp.list.length === 1 && torn !== MINE && torn !== MINE2 && !!torn && MINE2.startsWith(torn) && !rp.log.some((x) => /^sync /.test(x)), 'RED (the release\'s Publish, copied in place): a failure placed mid-copy leaves the standing page TORN under its share link — half the new bytes, nothing synced', `${JSON.stringify(rp.r)} · ${(torn || '').length} of ${MINE2.length} bytes · ${rp.log.join(' → ')}`);
  // ⑧c THE ROUND w6b1837ef (主开发 r5760). ITS MUST: A READ-ONLY FILE IS PUBLISHED — the published copy's mode is the PAGE's own, never the
  // source's (f0fe1f06f's copy kept a 0444 source's mode; the sync's read-write open of that temp was refused: «could not be put on disk»)
  const roProbe = path.join(ROOT, `ro-probe-${++seq}`); fs.writeFileSync(roProbe, 'x'); fs.chmodSync(roProbe, 0o444);
  let roHolds = false; try { fs.openSync(roProbe, 'r+'); } catch (e) { roHolds = e.code === 'EACCES' || e.code === 'EPERM'; }   // the plant's witness: this user cannot write a 0444 file
  if (!roHolds) console.log('  ⊘ SKIP the read-only legs: this user opens a 0444 file for writing anyway (root) — the plant cannot hold here');
  else {
    const ro1 = await pubRun(path.join(REPO, PP_REL), undefined, { ro: true });
    ok(!ro1.err && !!ro1.r && !!ro1.r.page && ro1.list.length === 1 && pageText(ro1) === MINE && ro1.pageMode !== null && (ro1.pageMode & 0o600) === 0o600, 'a READ-ONLY file (0444) is PUBLISHED: the page served from its own copy, the person\'s bytes, the copy\'s mode the page\'s own (read-write for its owner, never the source\'s 0444)', `${JSON.stringify(ro1.r && (ro1.r.error || 'ok'))} · mode ${ro1.pageMode !== null ? ro1.pageMode.toString(8) : '—'}`);
    const ro2 = await pubRun(path.join(REPO, PP_REL), undefined, { ro: true, stand: true });
    ok(!ro2.err && !!ro2.r && !!ro2.r.page && ro2.r.page.replaced === true && ro2.list.length === 1 && pageText(ro2) === MINE2, '…and published AGAIN over its page, the source still read-only: replaced, the new bytes', JSON.stringify(ro2.r && (ro2.r.error || 'ok')));
    const COPY_NOW = PP.slice(PP.indexOf("      try { h = await fs.promises.open(tmp, 'w'); } catch (e) { fault = e; }"), PP.indexOf("      } else if (h && !fault) { try { await h.writeFile(buf); size = buf.length; } catch (e) { fault = e; } }\n") + "      } else if (h && !fault) { try { await h.writeFile(buf); size = buf.length; } catch (e) { fault = e; } }\n".length);
    const COPY_F0F = "      if (file) { try { await fs.promises.copyFile(file, tmp); size = fs.statSync(file).size; } catch (e) { fault = e; words = 'copy failed: ' + e.message; } }   // the person's Publish: a failed copy says so, as it did\n      if (!fault) { try { if (file) h = await fs.promises.open(tmp, 'r+'); else { h = await fs.promises.open(tmp, 'w'); await h.writeFile(buf); size = buf.length; } } catch (e) { fault = e; } }\n";   // f0fe1f06f's copy, carried (a depth-1 clone may lack that commit)
    const f0f = anchored(PP, COPY_NOW, COPY_F0F, 'f0fe1f06f\'s copy: the source\'s mode kept');
    const ro3 = await pubRun(MC.write(PP_REL, f0f, 'pages-f0f-copy'), undefined, { ro: true });
    ok(COPY_NOW.length > 200 && !!ro3.r && /could not be put on disk \((EACCES|EPERM)\)/.test(String(ro3.r.error)) && ro3.list.length === 0, 'RED (f0fe1f06f\'s copy): the read-only file\'s Publish FAILS — «could not be put on disk (EACCES)», nothing published', JSON.stringify(ro3.r));
  }
  // (c) THE RECORDED SIZE IS THE LANDED FILE's: the file grows between the stat and the copy (placed at the copy's first read)
  let grown = false;
  const grow = (k, p) => k === 'read' && /report\.html$/.test(String(p)) && !grown ? () => { grown = true; fs.appendFileSync(p, '<!-- grown after the stat -->'); } : false;
  const sz = await pubRun(path.join(REPO, PP_REL), grow);
  ok(!!sz.r && !!sz.r.page && sz.list.length === 1 && sz.list[0].size === sz.pageBytes && sz.pageBytes === Buffer.byteLength(MINE) + Buffer.byteLength('<!-- grown after the stat -->'), 'the RECORDED SIZE is the landed file\'s (the file grew after the stat): the row and the page file agree', `row ${sz.list[0] && sz.list[0].size} · file ${sz.pageBytes}`);
  grown = false;
  const statSize = anchored(PP, "    rec.size = landed.size;   // r5760 (c): the LANDED file's bytes, never a size read before the copy\n", "    rec.size = st.size;\n", 'the size read before the copy');
  const sz2 = await pubRun(MC.write(PP_REL, statSize, 'pages-stat-size'), grow);
  ok(!!sz2.r && !!sz2.r.page && sz2.list[0].size !== sz2.pageBytes, 'RED (the size read before the copy): the row\'s size is NOT the page file\'s', `row ${sz2.list[0] && sz2.list[0].size} · file ${sz2.pageBytes}`);
  // THE COPY's OWN FAILURE (the round's should): a read failing after one chunk landed in the temp — «copy failed», the temp removed, the
  // page that stood byte for byte
  const BIG = Buffer.from('<!doctype html><title>a large page of the person\'s</title>' + 'y'.repeat(300 * 1024));
  let reads = 0;
  const second = (k, p) => (k === 'read' && /report\.html$/.test(String(p)) && ++reads === 2 ? true : false);
  const cf = await pubRun(path.join(REPO, PP_REL), second, { big: BIG });
  ok(!!cf.r && /^copy failed: EIO/.test(String(cf.r.error)) && cf.list.length === 0 && tmpLeft(path.join(cf.dir, 'published-pages'), /\.tmp$/).length === 0, 'a read FAILING MID-COPY (one chunk already in the temp): «copy failed», nothing published, no temp left', `${JSON.stringify(cf.r)} · reads ${reads}`);
  reads = 0;
  const cfs = await pubRun(path.join(REPO, PP_REL), second, { big: BIG, stand: true });
  ok(!!cfs.r && /^copy failed/.test(String(cfs.r.error)) && cfs.list.length === 1 && pageText(cfs) === BIG.toString() && tmpLeft(path.join(cfs.dir, 'published-pages'), /\.tmp$/).length === 0, '…over a page that STANDS: the page byte for byte as it was, no temp left', JSON.stringify(cfs.r));
  // (a) A LANDING THAT NEVER ENDS HAS A BOUND (the store's own `landMs`): the first Publish's copy HELD at its read (placed, never
  // answered until released) is refused BY NAME at the bound; the next asked Publish of the same file goes on and lands; when the held read
  // is answered at last, the late landing renames nothing (its temp removed); RED: f0fe1f06f's landing (no bound) holds the order.
  // THE BOUND's MOMENT IS A FACT THE LEG FIRES, NEVER A CLOCK (主开发 r7430): the store's own bound timer (`landMs` BOUND_MS, a value nothing
  // else here sets) is CAUGHT, every other timer stays the real one. The leg fires it once the first Publish is held at its read and the
  // other file has landed — the held Publish's bound is then the ONLY one standing (asserted: the next Publish of the same file starts only
  // after its answer, in the file's order). The next Publish's bound is never fired: it lands by its own fact, however slow a loaded
  // machine (a real 40 ms bound refused it there: runs 175063856-20261201115131-both and a929306ff-20261202025036-both)
  const BOUND_MS = 47;
  const boundTimers = () => {   // setTimeout of BOUND_MS caught (the leg fires it), every other timer the real one; a cleared one marked
    const realSet = globalThis.setTimeout, realClear = globalThis.clearTimeout, caught = [];
    globalThis.setTimeout = (fn, ms, ...a) => {
      if (ms !== BOUND_MS) return realSet(fn, ms, ...a);
      const t = { fn, a, cleared: false, fired: false, unref() { return t; }, ref() { return t; }, hasRef() { return false; } };
      caught.push(t);
      return t;
    };
    globalThis.clearTimeout = (t) => { if (t && caught.includes(t)) { t.cleared = true; return undefined; } return realClear(t); };
    return {
      fire: () => { const standing = caught.filter((t) => !t.cleared && !t.fired); for (const t of standing) { t.fired = true; t.fn(...t.a); } return standing.length; },
      restore: () => { globalThis.setTimeout = realSet; globalThis.clearTimeout = realClear; },
    };
  };
  const MINE3 = '<!doctype html><title>the person\'s file, a third time</title>';
  const until = async (fact, what, turns = 400) => { for (let i = 0; i < turns; i++) { if (fact()) return true; await new Promise((r) => setTimeout(r, 5)); } console.log(`  harness: «${what}» not seen within ${turns} turns of 5 ms`); return false; };
  const boundRun = async (modPath, turns = 400) => {   // the wait for the answers: a GREEN leaves it at its fact; a RED copy pays its ceiling
    const dir = path.join(ROOT, `pages-bound-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report.html'), other = path.join(dir, 'other.html'); fs.writeFileSync(file, MINE); fs.writeFileSync(other, MINE);
    const pages = require(modPath).create({ dataDir: dir, landMs: BOUND_MS });
    let release = null, heldOnce = false, firstDone = false, secondDone = false, firstAns = null;
    const held = new Promise((r) => { release = r; });
    const T = boundTimers();
    try {
    const out = await recorded(async () => {
      const first = pages.publish({ srcPath: file, name: 'the person\'s' }).then((x) => { firstDone = true; firstAns = x; return x; });
      fs.writeFileSync(file, MINE2);   // the file as the NEXT asked Publish reads it (the held one has not read it yet)
      const secondP = pages.publish({ srcPath: file, name: 'the person\'s' }).then((x) => { secondDone = true; return x; });
      const otherAns = await pages.publish({ srcPath: other, name: 'another file' });   // ANOTHER file's order: it lands meanwhile
      const isHeld = await until(() => heldOnce, 'the first Publish held at its read');
      const fired = T.fire();   // THE BOUND's MOMENT, fired by the leg at its fact
      await until(() => firstDone && secondDone, 'both Publishes of the held file answered (a RED copy expects this not to be seen)', turns);
      const s1 = { firstDone, secondDone, isHeld, fired };
      fs.writeFileSync(file, MINE3);   // what the late landing reads once its read is answered
      release();
      const a2 = await secondP; await first;
      return { a1: firstAns, a2, otherAns, s1 };
    }, (k, p) => k === 'read' && path.resolve(String(p)) === file && !heldOnce ? (heldOnce = true, () => held) : false);
    const tmpGone = await until(() => tmpLeft(path.join(dir, 'published-pages'), /\.tmp$/).length === 0, 'the late landing\'s temp removed');
    const rows = pages.list({}).filter((x) => x.srcKey === 'local:' + file);
    return { ...out, ...(out.r || {}), dir, tmpGone, rows, text: rows[0] ? fs.readFileSync(path.join(dir, 'published-pages', rows[0].id + '.html'), 'utf8') : null };
    } finally { T.restore(); }
  };
  const b1 = await boundRun(path.join(REPO, PP_REL));
  ok(!!b1.a1 && b1.a1.code === 'page_landing_slow' && new RegExp(`did not finish within ${BOUND_MS} ms .* — nothing was replaced$`).test(String(b1.a1.error)) && b1.s1.isHeld && b1.s1.fired === 1, 'a Publish whose copy NEVER ENDS (its read held): refused BY NAME at the bound («did not finish within …», page_landing_slow) — the bound fired by the leg at its fact, the held Publish\'s the ONLY one standing then', JSON.stringify({ a1: b1.a1, s1: b1.s1 }));
  ok(!!b1.a2 && !!b1.a2.page && b1.rows.length === 1 && b1.text === MINE2 && b1.tmpGone, '…the NEXT asked Publish of the same file goes on and lands (one row, its bytes), and the late landing, answered at last (the file changed again meanwhile), renames nothing — its temp removed', `${JSON.stringify(b1.a2 && (b1.a2.error || 'ok'))} · ${b1.rows.length} row(s) · temp gone ${b1.tmpGone}`);
  const noBound = anchored(PP, "    try { return await Promise.race([landNow(args, live), late]); } finally { clearTimeout(timer); }\n", "    clearTimeout(timer); return landNow(args, live);\n", 'f0fe1f06f\'s landing: no bound');
  const b2 = await boundRun(MC.write(PP_REL, noBound, 'pages-nobound'), 40);   // 40 turns of 5 ms after the bound's moment (the cured landing answers at that moment)
  ok(!!b2.otherAns && !!b2.otherAns.page && b2.s1.isHeld && b2.s1.fired === 0 && !b2.s1.firstDone && !b2.s1.secondDone, 'RED (f0fe1f06f, no bound): another file\'s Publish lands meanwhile, yet at the bound\'s moment NO bound stands, and the held file\'s Publish and the next one of it get NO answer — the order held for as long as the read', JSON.stringify({ other: !!(b2.otherAns && b2.otherAns.page), first: b2.s1.firstDone, second: b2.s1.secondDone }));
  // THE ORDER IS WHAT MAKES THE LAST ASKED WRITE STAND (the round's should): without it, an agent's write held at its rename until the
  // person's Publish (asked after it) answered lands LAST and adopts the person's row — the agent's content stands, the person's lost
  const lastAsked = async (modPath) => {
    const dir = path.join(ROOT, `pages-last-${++seq}`); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report.html'); fs.writeFileSync(file, MINE);
    const pages = require(modPath).create({ dataDir: dir });
    let personAsk = null;
    const out = await recorded(async () => { const a = await pages.publishContent({ html: AGENT, name: 'made-up', srcKey: 'local:' + file, sessionId: 's-made-up' }); return { a, person: personAsk ? await personAsk : null }; },
      (k, p) => k === 'sync' && /\.1\.html\.tmp$/.test(String(p)) && !personAsk ? async () => { personAsk = pages.publish({ srcPath: file, name: 'the person\'s' }); }
        : k === 'rename' && /\.1\.html\.tmp$/.test(String(p)) && personAsk ? async () => { await personAsk; } : false);
    const rows = pages.list({});
    return { ...out, rows, text: rows[0] ? fs.readFileSync(path.join(dir, 'published-pages', rows[0].id + '.html'), 'utf8') : null };
  };
  const la = await lastAsked(MC.write(PP_REL, noOrderP, 'pages-noorder-last'));
  ok(la.rows.length === 1 && la.text === AGENT, 'RED (the Publish outside the order): the agent\'s write, held at its rename, lands after the person\'s Publish asked later — ONE row, but the AGENT\'s content stands: the last asked write is lost', `${la.rows.length} row(s) · ${la.text === AGENT ? 'the agent\'s' : la.text === MINE ? 'the person\'s' : String(la.text).slice(0, 40)}`);
}
// browser-serve's planLaunch file is NOT a person's file (a planned copy, made again at every start): read «derived» by the census

report();
