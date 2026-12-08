#!/usr/bin/env node
// THE LENT PASSKEY'S CLEAN-UP — split from test-browser-passkey (B-e601, lane bl-ci, 2026-11-19, the coordinator's ruling: the fast tier
// keeps at most 12 rows over 10 s, and test-browser-passkey read 11.8 s alone on the test machine with lg-leak-census' B-1327 legs).
// Its last part moved here VERBATIM — everything after ⑨r11's own block in the ⑨r2 block: B-d981 (1) + (4) on the person's road,
// ⑨r9's give-back exits, the B-97ae walks (a document gone mid-ceremony; a clean-up the browser refused is said, never believed; a
// Cancel ends only what was pending) and B-97ae rounds 2 and 3 (what is said about a leftover is true for as long as it is said).
// Only what those legs read came with them: the fake realm, the fake CDP world (sock2 / world2), the lent-store and chrome fakes,
// the clean-up helpers. The checker: the suite's own ok(), guarded — a swapped call (a name that is not a string) throws.
// In-process, no network, no real browser.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import os from 'os';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { gateOf, verdictOf } from './lib/check.mjs';   // ⑨r4's judges (moved from test-browser-passkey, r9524)
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PK = require(path.join(REPO, 'src/browser-passkey.js'));
let pass = 0, fail = 0;
const keepAlive = setInterval(() => {}, 1000); // the watch's timers are unref'd — the suite holds the loop
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } return !!c; };
// ⑨r4's anchored copies (moved from test-browser-passkey, r9524): the same editAnchor, verbatim
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const SENT = 'This page is waiting for a passkey (vercel.com) and nothing in VibeSpace answers it — cancel it (`vibespace-browser passkey cancel`) and use the page\'s other way in (a recovery code, a password), or ask the user to sign in on their own device.';


function fakeRealm({ any = true, one = false } = {}) {
  const calls = [], sent = [], busyRefused = [];
  class CredentialsContainer {}
  // `one` (⑨r4): Chrome as MEASURED (acceptance r3, S11c) — ONE WebAuthn request per page: a second while one is open is refused
  // with OperationError at once, the open one untouched; an aborted one is gone (the next one is taken)
  let open = null;
  const native = (kind) => ({ [kind](opts, ...rest) {
    calls.push({ kind, self: this, opts, rest });
    if (!opts || !opts.publicKey) return Promise.resolve({ type: 'password' });
    const sig = opts.signal;
    if (one && open) { busyRefused.push(kind); return Promise.reject(new DOMException('A request is already pending.', 'OperationError')); }
    const pr = new Promise((res, rej) => {
      if (opts.publicKey.answer) return res({ type: 'public-key' });
      if (sig) { if (sig.aborted) return rej(sig.reason); sig.addEventListener('abort', () => rej(sig.reason), { once: true }); }
    });
    if (one) { open = pr; const free = () => { if (open === pr) open = null; }; pr.then(free, free); }
    return pr;
  } })[kind];
  for (const k of ['get', 'create', 'store']) Object.defineProperty(CredentialsContainer.prototype, k, { value: native(k), writable: true, enumerable: true, configurable: true });
  const AS = any ? AbortSignal : new Proxy(AbortSignal, { get: (t, p) => (p === 'any' ? undefined : Reflect.get(t, p)) });
  // lane passkey-binding-isolated: the main world reports through a SECRET-named CustomEvent on `document`; the real binding
  // lives in the ISOLATED-WORLD reporter (a separate global sharing this document). Here: one EventTarget shared by both halves.
  const doc = new EventTarget();
  const binding = 'vs' + 'b'.repeat(24), chan = 'vspc' + 'c'.repeat(32);
  const G = { CredentialsContainer, AbortController, AbortSignal: AS, CustomEvent, EventTarget, document: doc, location: { hostname: 'vercel.com' }, JSON, Promise, Object, Reflect, Map, String, Date };
  const box = {}; // lane passkey-prewrap-fix: the hook's ctl (the watch reaches it through the private field; here: cfg.expose)
  const cfg = { chan, key: 'k'.repeat(32), expose: (c) => { box.ctl = c; } };
  const RG = { document: doc, EventTarget, [binding]: (s) => sent.push(JSON.parse(s)) }; // the isolated-world reporter half: its own global, the same document
  PK.installReporter(RG, { binding, chan });
  return { G, cfg, calls, sent, nav: new CredentialsContainer(), box, doc, binding, chan, RG, busyRefused };
}

console.log('⑩ the lent passkey\'s clean-up (moved from test-browser-passkey ⑨r2\'s block, B-e601): B-d981, ⑨r9\'s give-back exits, B-97ae walks and rounds 2–3');
{
  const PID = 'bp-0000b002', HK = 'hu-0000b002', CK = 'bk-0000c002';
  const tick = () => new Promise((r) => setTimeout(r, 5));   // ⑨r4 / ⑨r5's (moved from test-browser-passkey, r9524)
  const STORE = () => ({ file: null, cipher: PS2.cipherOf(crypto2, crypto2.randomBytes(32)) });   // ⑨r4's (the same as test-browser-passkey's ⑨r3, which stays there)
  const crypto2 = require('crypto'), PS2 = require(path.join(REPO, 'src/browser-passkey-store.js'));
  const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
  // r9709 (1): THE LOOK IN THE ACT — the two lines a copy of the code BEFORE it cuts: a red that stands for an older form takes them out too,
  // or the look in the act catches its own cut (defense in depth; row 759cde53c-20261207064654-box read seven reds so)
  const ACT1 = "    if (!ui && personTab(w, e)) return null;   // r9709 (1): the look, in the act", ACT2 = "    if (!ui && personTab(w, e)) return pkNoPair(w, sid);   // r9709 (1): the look, in the act (named the person's while the enable was out)";
  const noAct = (src) => anchored(anchored(src, ACT1, '    // (no look in the act: the form before r9709)', 'no-act-1'), ACT2, '    // (no look in the act)', 'no-act-2');
  const until2 = async (pred, ms = 2000) => { const t0 = Date.now(); while (!pred() && Date.now() - t0 < ms) await sleep2(2); return pred(); }; // r8: every 2 ms (was 5) — the waits end nearer their facts
  const verbOf = (m) => (m.params && m.params.arguments && m.params.arguments[1] ? m.params.arguments[1].value : null);
  function sock2(world) {
    let slotOf = null, cur = null, n = 0; const log = [];
    class FakeWS {
      constructor() { this.readyState = 0; this.h = {}; cur = this; world.sockets++; setTimeout(() => { if (world.refuse) { this.readyState = 3; if (this.h.error) this.h.error(new Error('connect ECONNREFUSED 127.0.0.1:9')); if (this.h.close) this.h.close(); } else { this.readyState = 1; if (this.h.open) this.h.open(); } }, 0); }
      on(ev, fn) { this.h[ev] = fn; }
      close() { if (this.readyState === 3) return; this.readyState = 3; setTimeout(() => this.h.close && this.h.close(), 0); }
      send(raw) {
        const m = JSON.parse(raw); log.push(m);
        const sid = m.sessionId || null; let result = {}, error = null;
        // ⑨r6: `world.trace` = what was sent ('>') and answered ('<', '!' = an error), in order; `world.rtt` = the answer's delay;
        // `world.hold` = methods whose answers wait in `world.held` until the leg sends them; `world.chrome` = Chromium's WebAuthn environment (below)
        const tag = m.method + (m.method === 'Runtime.callFunctionOn' && verbOf(m) ? ':' + verbOf(m) : '') + (m.params && m.params.authenticatorId ? '(' + m.params.authenticatorId + ')' : '');
        if (world.trace) world.trace.push('>' + tag);
        if (world.onSend) world.onSend(m);
        const failMsg = world.fail && world.fail.has(m.method) ? (typeof world.fail.get(m.method) === 'function' ? world.fail.get(m.method)(m) : world.fail.get(m.method)) : null; // round 3: a function refuses by its params (one credential)
        if (failMsg) error = { message: failMsg }; // B-97ae walk (b): the browser REFUSES this method (its state unchanged)
        else if (world.chrome && world.chrome.envWords && !world.chrome.env && /^WebAuthn\.(getCredentials|addCredential|removeCredential|setUserVerified|removeVirtualAuthenticator|addVirtualAuthenticator)$/.test(m.method)) error = { message: 'The Virtual Authenticator Environment has not been enabled for this session' }; // ⑩ (B-8b15 stage 1): the box's own words once the environment went
        else if (m.method === 'Target.getTargets') result = { targetInfos: [{ targetId: 'T1', type: 'page', url: 'https://vercel.com/login', title: 'Use Your Passkey', browserContextId: 'CTX1' }, ...(world.two ? [{ targetId: 'T2', type: 'page', url: 'https://example.test/', title: 'Two', browserContextId: 'CTX1' }] : []) /* ⑨r8 */, ...(world.print ? [{ targetId: 'PR', type: 'page', url: 'chrome://print/', title: 'Print', browserContextId: 'CTX1' }] : [])] };
        else if (m.method === 'Target.attachToTarget') result = { sessionId: 'S-' + m.params.targetId };
        else if (m.method === 'Browser.getVersion') result = { userAgent: 'Mozilla/5.0 Chrome/154.0.0.0' };
        else if (m.method === 'Runtime.addBinding' && sid === 'S-T3') error = { message: 'no binding here' };
        else if (m.method === 'Page.addScriptToEvaluateOnNewDocument') { if (!m.params.worldName) slotOf = (String(m.params.source).match(/#(vs[0-9a-f]{32})\b/) || [])[1] || null; result = { identifier: '1' }; }
        else if (m.method === 'Runtime.evaluate' && /function installReporter\(/.test(String(m.params.expression))) result = { result: { type: 'boolean', value: !world.reporterFails } };   // 主开发 r10081: the reporter's own answer (true: it stands)
        else if (m.method === 'Page.getFrameTree') result = { frameTree: { frame: { id: sid.slice(2), loaderId: 'L-' + sid.slice(2) } } };   // r10081: the document the browser names when no commit was heard
        else if (m.method === 'Runtime.evaluate' && m.params.expression === 'CredentialsContainer.prototype') result = { result: { type: 'object', objectId: 'P-' + m.params.contextId } };
        else if (m.method === 'Runtime.evaluate' && world.docSlots && /#(vs[0-9a-f]{32})\b/.test(String(m.params.expression))) { world.docSlots.push(String(m.params.expression).match(/#(vs[0-9a-f]{32})\b/)[1]); world.installs = (world.installs || 0) + 1; result = { result: { type: 'boolean', value: true } }; } // ⑨r3: a hook evaluated into the LIVE document (none of ours found there)
        else if (m.method === 'Runtime.evaluate' && m.params.expression === 'String(document.URL)' && world.urlOf) result = { result: { type: 'string', value: world.urlOf(m.params.contextId) } };   // B-23e3 shape A: the context's own address
        else if (m.method === 'Runtime.evaluate') result = { result: { type: 'string', value: 'released' } };
        else if (m.method === 'Runtime.getProperties') result = { result: [], privateProperties: (world.docSlots || (slotOf ? [slotOf] : [])).map((s, i) => ({ name: '#' + s, value: { type: 'function', objectId: 'CTL-' + (i + 1) } })) };
        else if (m.method === 'Runtime.callFunctionOn' && world.hook && m.params.functionDeclaration === PK.CTL_FN) { const v = world.hook(m.params.arguments.map((a) => a.value), m.params.objectId); result = { result: { type: typeof v === 'number' ? 'number' : 'object', value: v } }; } // ⑨r3: the watch's verbs reach a REAL hook
        else if (m.method === 'Runtime.callFunctionOn') result = { result: verbOf(m) === 'pending' ? { type: 'object', value: world.pending } : m.params.functionDeclaration === PK.REARM_FN ? { type: 'object', value: { displaced: [], kept: [] } } : { type: 'number', value: 1 } };
        else if (m.method === 'Page.createIsolatedWorld') result = { executionContextId: 70 };
        else if (world.chrome && m.method === 'WebAuthn.enable') world.chrome.env = true; // ⑨r6 Chromium: enable makes the environment (a no-op when there is one)
        else if (world.chrome && m.method === 'WebAuthn.disable') { world.chrome.env = false; world.chrome.auths.clear(); world.chrome.creds.clear(); world.chrome.uv.clear(); } // … disable drops it and every authenticator in it
        else if (world.chrome && m.method === 'WebAuthn.addVirtualAuthenticator' && !world.chrome.env) error = { message: 'The Virtual Authenticator Environment has not been enabled for this session' };
        else if (world.chrome && m.method === 'WebAuthn.removeVirtualAuthenticator') { world.chrome.auths.delete(m.params.authenticatorId); world.chrome.creds.delete(m.params.authenticatorId); world.chrome.uv.delete(m.params.authenticatorId); }
        else if (world.chrome && m.method === 'WebAuthn.addCredential') { const a = m.params.authenticatorId, cid = m.params.credential && m.params.credential.credentialId, cs = world.chrome.creds.get(a) || new Set(); if (!world.chrome.auths.has(a)) error = { message: 'Could not find a Virtual Authenticator matching the ID' }; else if (cs.has(cid)) error = { message: 'Could not add the credential: its id is already registered' }; else { world.chrome.keys.push(a); world.chrome.creds.set(a, cs.add(cid)); } } // ⑨r7: a credential id already in it is refused
        else if (world.chrome && /^WebAuthn\.(getCredentials|removeCredential|setUserVerified)$/.test(m.method)) { // ⑨r7: each authenticator's credentials and UV
          const a = m.params.authenticatorId, cs = world.chrome.creds.get(a) || new Set();
          if (!world.chrome.auths.has(a)) error = { message: 'Could not find a Virtual Authenticator matching the ID' };
          else if (m.method === 'WebAuthn.getCredentials') result = { credentials: [...cs].map((credentialId) => ({ credentialId })) };
          else if (m.method === 'WebAuthn.removeCredential') { if (!cs.delete(m.params.credentialId)) error = { message: 'Could not find a credential matching the ID' }; }
          else world.chrome.uv.set(a, !!m.params.isUserVerified);
        }
        else if (m.method === 'WebAuthn.addVirtualAuthenticator') result = { authenticatorId: 'AUTH-' + (++n) };
        else if (m.method === 'WebAuthn.getCredentials') result = { credentials: [] };
        if (m.method === 'Runtime.enable' && (sid === 'S-T1' || (world.two && sid === 'S-T2'))) setTimeout(() => this.h.message && this.h.message(JSON.stringify({ method: 'Runtime.executionContextCreated', sessionId: sid, params: { context: { id: 7, auxData: { isDefault: true, frameId: sid.slice(2) } } } })), 0);
        if (world.chrome && m.method === 'WebAuthn.addVirtualAuthenticator' && !error) world.chrome.auths.add(result.authenticatorId);
        const answer = () => { if (world.trace) world.trace.push('<' + tag + (error ? '!' : '')); if (this.h.message) this.h.message(JSON.stringify(error ? { id: m.id, error } : { id: m.id, result })); };
        if (world.hold && world.hold.has(m.method)) { world.held.push(answer); return; }
        setTimeout(answer, world.rtt || 0);
      }
    }
    return { FakeWS, log, push: (o) => cur.h.message(JSON.stringify(o)), sock: () => cur };
  }
  function world2({ modPath = null, holders = 'human', store = null, hostId = null, print = true, rearmMs = 20, url = 'ws://fake', ep = null, drainMs = null, beatMs = null, holdMaxMs = null, two = false /* ⑨r8: a second tab T2 */, callTimeoutMs = null, leftMax = null /* B-97ae round 2 */, names = null /* r9274: each holder's own tabs (browserKey → tab ids, read at each ask: a leg may name a tab the person's later) */ } = {}) {
    const world = { sockets: 0, refuse: false, pending: [], print, two, said: [], ended: [] /* ⑨r10: forYou.ended */, H: { human: holders !== 'agent', agent: holders !== 'human' } };
    const f = sock2(world);
    let clock = 1_000_000;
    const listeners = new Set(), items = [], events = [];
    const keeper = { profile: () => ({ id: PID, label: 'Mine' }), cdpEndpointFor: async (pid, o) => { (world.eps = world.eps || []).push(!!(o && o.fresh)); return ep || (hostId ? { ok: false, code: 'remote', error: 'the browser runs on another machine' } : { ok: true, url }); }, viewersFor: () => world.viewers || 0 /* B-346d: the live views watching it now */ /* the keeper's own answers (its hostId branch is ITS — the machine handle's) */, onLease: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
      browserOf: () => ({ state: 'ready', launch: 'attach', displaySession: { id: 'da-0000x2', display: ':1' }, ...(hostId ? { hostId } : {}) }), setFor: (bk) => (bk === CK ? { attachments: [{ profileId: PID }] } : null), ephemeralFor: () => null };
    const holdersOf = () => [...(world.H.agent ? [{ browserKey: CK, sessionId: 's-c', ephemeral: false }] : []), ...(world.H.human ? [{ browserKey: HK, sessionId: null, ephemeral: false, human: true, input: 'user' }] : [])];
    const passkeys = store ? { read: () => store.file, write: (o) => { store.file = JSON.parse(JSON.stringify(o)); }, cipher: store.cipher } : null;
    const mkD = () => { const d = require(modPath || path.join(REPO, 'src/server/browser-dialogs.js')).create({ keeper, WebSocketImpl: f.FakeWS, log: { warn: (l) => world.said.push(String(l)), log() {} }, now: () => clock, holdersOf, ...(drainMs != null ? { drainMs } : {}), ...(beatMs != null ? { holdBeatMs: beatMs } : {}), ...(holdMaxMs != null ? { holdMaxMs } : {}), ...(callTimeoutMs != null ? { callTimeoutMs } : {}), ...(leftMax != null ? { leftMax } : {}), leaseCountOf: () => holdersOf().length, passkeys,
      tabsOf: ({ browserKey }) => (names ? (names[browserKey] || []).slice() : browserKey === HK || browserKey === CK ? (two ? ['T1', 'T2'] : ['T1']) : []), rearmMs, forYou: { add: (pid, it) => { const same = it.itemKey ? items.findIndex((x) => x.itemKey === it.itemKey) : -1; if (same >= 0) { items[same] = { ...it, status: 'open', id: items[same].id }; return items[same].id; } items.push({ ...it, status: 'open', id: 'todo-' + (items.length + 1) }); return 'todo-' + items.length; } /* B-97ae round 2: the store's identity — an itemKey re-file is the same item, reopened */, resolve: (id) => { (world.resolved = world.resolved || []).push(id); const x = items.find((i) => i.id === id); if (x) x.status = 'done'; }, sweep: (prefix) => { (world.swept = world.swept || []).push(prefix); return 0; }, ended: (id, fact) => world.ended.push({ id, fact }) } }); d.onChange((ev) => events.push(ev)); return d; };
    let D = mkD();
    const lease = async (ev) => { const out = []; for (const fn of listeners) { const r = fn(ev); if (r && typeof r.then === 'function') out.push(r); } await Promise.allSettled(out); };
    const w = () => D._watches.get(PID) || null;
    const calls = (method, pred = () => true) => f.log.filter((m) => m.method === method && pred(m));
    const bind = () => { const b = [...f.log].reverse().find((x) => x.method === 'Runtime.addBinding' && x.sessionId === 'S-T1'); return b ? b.params.name : 'x'; };
    const say = (o, ctx = 7) => f.push({ method: 'Runtime.bindingCalled', sessionId: 'S-T1', params: { name: bind(), executionContextId: ctx, payload: JSON.stringify(o) } });
    const start = (id, rp = 'vercel.com', ctx = 7) => say({ ev: 'start', id, kind: 'get', rpId: rp, origin: 'https://' + rp }, ctx);
    const end = (id) => say({ ev: 'end', id, outcome: 'ok' });
    const armed = () => { const t = w() && w().targets.get('T1'); return !!t && t.pk.armed && !t.pk.arming && t.pk.ctl.has(7); }; // ⑨r6: the person's tab's hook armed and reached in its document — the fact, never a fixed 30 ms
    const opened = async () => { await lease({ kind: 'human-start', profileId: PID, key: HK, launched: true }); await until2(() => w() && w().state === 'open'); await until2(armed, 500); await sleep2(5); };
    return { get D() { return D; }, restart: () => { D.shutdown(); D = mkD(); }, f, world, items, events, lease, w, calls, start, end, opened, armed, say, now: () => clock, step: (ms) => { clock += ms; } };
  }
  const released = (X) => X.calls('Runtime.callFunctionOn', (m) => verbOf(m) === 'release').length;
  const hookRealm = (host = 'github.com', o = {}) => { const r = fakeRealm(o); let hc = 5_000_000; r.G.DOMException = DOMException; r.G.btoa = btoa; r.G.location = { hostname: host, origin: 'https://' + host }; r.G.Date = { now: () => hc }; r.cfg.hold = true; r.cfg.holdMs = 60000; PK.installHook(r.G, r.cfg); return Object.assign(r, { step: (ms) => { hc += ms; }, ctl: (verb, id) => r.box.ctl(r.cfg.key, verb, id) }); };
  const lentStore = () => { const cipher = PS2.cipherOf(crypto2, crypto2.randomBytes(32)); return { file: PS2.withRow(null, PID, { credentialId: 'Kvault097', rpId: 'vercel.com', userName: 'me', displayName: 'Me', keySealed: cipher.seal('pkcs8-key-text'), signCount: 1, createdBy: 'human', createdAt: 1, lastUsedAt: 0, uses: 0, policy: 'yes' }), cipher }; }; // the person's kept key, «always» (S11b's)
  const chrome97 = () => ({ env: false, auths: new Set(), creds: new Map(), uv: new Map(), keys: [] }); // Chromium's WebAuthn environment (⑨r6's model; `keys` = the authenticator each addCredential loaded into — without it the fake refuses the load)
  const atRest97 = async (X, quietMs = 20) => {
    const t0 = Date.now(); let n = -1, since = 0, turns = 0;
    while (Date.now() - t0 < 3000) {
      const tr = X.world.trace, open = tr.filter((x) => x[0] === '>').length - tr.filter((x) => x[0] === '<').length;
      if (tr.length !== n) { n = tr.length; since = Date.now(); turns = 0; } else if (open === 0 && turns >= 5 && Date.now() - since >= quietMs) return true;
      turns++; await sleep2(2);
    }
    return false;
  };
  const cancelRun = async (order, { modPath = null, next = false } = {}) => {
    const X = world2({ holders: 'human', print: false, store: lentStore(), modPath });
    X.world.chrome = chrome97(); X.world.trace = [];
    await X.opened();
    const opening = X.world.said.slice(); // what the watch says opening on this fake (a browser with no VibeSpace surfaces) — nothing more may be said from the lend on
    X.start(1, 'vercel.com'); await until2(() => released(X) > 0); await atRest97(X);
    const T = () => X.w().targets.get('T1').pk;
    const auth1 = T().auth || null, ch = X.world.chrome;
    const lent = { auth: !!auth1 && ch.auths.has(auth1), keys: [...(ch.creds.get(auth1) || [])], uv: ch.uv.get(auth1) === true };
    let reported = order === 'never-reported';
    const endOf = () => { reported = true; X.say({ ev: 'end', id: 1, outcome: 'cancelled', name: 'AbortError' }); };
    X.world.hook = (args) => { if (args[1] === 'cancel') { if (order === 'report-first') endOf(); else if (order === 'answer-first') setTimeout(endOf, 5); } return 1; };
    const cn = await X.D.cancelPasskey({ profileId: PID, browserKey: HK, ephemeral: false }, { by: 'user' });
    X.world.hook = null;
    let auth2 = null;
    if (next) { X.start(2, 'vercel.com'); await until2(() => released(X) > 1, 1000); auth2 = T().auth || null; } // their NEXT sign-in starts at once
    await until2(() => reported, 500); const rest = await atRest97(X); // the Cancel answered, the page's report landed (when it comes), the link quiet
    const on1 = (method) => X.calls(method, (m) => m.params.authenticatorId === auth1);
    const after = { rest, removedIds: X.calls('WebAuthn.removeVirtualAuthenticator').map((m) => m.params.authenticatorId), keyRemoved: on1('WebAuthn.removeCredential').map((m) => m.params.credentialId), uvOff: on1('WebAuthn.setUserVerified').filter((m) => m.params.isUserVerified === false).length,
      auth: T().auth || null, chromeAuths: [...ch.auths], keysOn1: [...(ch.creds.get(auth1) || [])], uvOn: [...ch.uv].filter(([, v]) => v).map(([a]) => a), keysOn2: auth2 ? [...(ch.creds.get(auth2) || [])] : [], opening, said: X.world.said.slice(opening.length) };
    X.D.shutdown();
    return { order, lent, cn: { ok: cn.ok, n: cn.n }, auth1, auth2, after };
  };
  const VAULT5 = () => { const cipher = PS2.cipherOf(crypto2, crypto2.randomBytes(32)); return { file: PS2.withRow(null, PID, { credentialId: 'Kvault005', rpId: 'vercel.com', userName: 'me', displayName: 'Me', keySealed: cipher.seal('pkcs8-key-text'), signCount: 1, createdBy: 'human', createdAt: 1, lastUsedAt: 0, uses: 0, policy: 'yes' }), cipher }; };
  const authOf5 = (X) => X.w().targets.get('T1').pk.auth || null;
  const at6 = (tr, s, from = 0) => { for (let i = from; i < tr.length; i++) if (tr[i] === s) return i; return -1; };
  const chrome6 = () => ({ env: false, auths: new Set(), keys: [], creds: new Map() /* ⑨r7 */, uv: new Map() });
  const rec6 = (X, n) => X.w().targets.get('T1').pk.records.find((r) => r.n === n) || {};
  const doc6 = (X, ctx, frame = 'T1') => X.f.push({ method: 'Runtime.executionContextCreated', sessionId: 'S-T1', params: { context: { id: ctx, auxData: { isDefault: true, frameId: frame } } } });
  const keys7 = (X, a) => [...(X.world.chrome.creds.get(a) || [])].map((s) => String(s).replace(/=+$/, ''));
  const uv7 = (X, a) => X.world.chrome.uv.get(a) === true;
  const free7 = (X) => { X.world.hold = null; X.world.held.splice(0).forEach((f) => f()); };
  // B-d981 (1) + (4), on the person's road (the person's own registration: the vault authenticator paired for it, its «once» taken):
  //   (1) outranked() — a «no» answered while it loads (setUserVerified held) — CLEARS its marks (rec.loaded / rec.uvSet, set as its
  //       load went out — r11) as it releases to Chrome's own window: its end never unloads through a hold already gone. RED with the
  //       clear dropped (the r11 verdict's mutant ran 235 / 0);
  //   (4) the r11 verdict's race (UNVERIFIED there): the window handed to an AGENT between the checks — toAgent keeps the ceremony's
  //       authenticator as the agent's — then the «no»: the person's registration is never released into the agent's authenticator;
  //       refused instead (what went in leaves at its end). RED on the base: released.
  {
    const sceneD = async (modPath, { toAgentMid = false } = {}) => {
      const X = world2({ modPath, holders: 'human', store: VAULT5(), print: false });
      await X.opened(); X.world.chrome = chrome6();
      const untilD = async (pred, ms = 400) => { const t0 = Date.now(); while (!pred() && Date.now() - t0 < ms) await new Promise((r) => setImmediate(r)); return pred(); };
      const vD = (id, verb) => X.calls('Runtime.callFunctionOn', (m) => verbOf(m) === verb && m.params.arguments[2] && m.params.arguments[2].value === id).length;
      const idleD = () => !X.w().targets.get('T1').pk.draining;
      const answerD = async (choice) => { const reg = await X.D.passkeyRegister({ profileId: PID, browserKey: null, rpId: 'example.test', user: 'me' }); return X.D.answerPasskey(reg.proposal.id, { choice, shown: reg.proposal.shown }).ok; };
      const once = await answerD('once');
      X.world.hold = new Set(['WebAuthn.setUserVerified']); X.world.held = [];
      X.say({ ev: 'start', id: 9, kind: 'create', rpId: 'example.test', origin: 'https://example.test' }); const held = await untilD(() => X.world.held.length === 1);
      if (toAgentMid) { X.world.H.human = false; X.world.H.agent = true; await X.lease({ kind: 'human-end', profileId: PID, key: HK, reason: 'released' }); await X.lease({ kind: 'attach', browserKey: CK, profileId: PID, sessionId: 's-c' }); await untilD(() => X.w().mode === 'agent'); }
      const no = await answerD('no');
      free7(X); await untilD(() => vD(9, 'release') + vD(9, 'refuse') > 0 && idleD());
      const r = rec6(X, 9);
      const out = { once, held, no, mode: X.w().mode, rel: vD(9, 'release'), ref: vD(9, 'refuse'), loaded: r.loaded === undefined ? 'undefined' : JSON.stringify(r.loaded), uvSet: r.uvSet === undefined ? 'undefined' : r.uvSet, why: r.why || null };
      X.say({ ev: 'end', id: 9, outcome: 'error', name: 'NotAllowedError' }); await untilD(() => idleD());
      out.uvLeft = [...((X.world.chrome && X.world.chrome.uv) || new Map()).values()].some(Boolean);   // the review: what went in leaves at its end
      X.D.shutdown(); return out;
    };
    const dsD = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const MWD = mutantCopies('browser-passkey-d981-14', REPO);
    const p1 = await sceneD(null);
    ok(p1.once && p1.held && p1.no && p1.mode === 'person' && p1.rel === 1 && p1.ref === 0 && p1.loaded === 'null' && p1.uvSet === null,
      'B-d981 (1): the person\'s registration, a «no» answered while it loads ⇒ released to Chrome\'s own window AND its marks cleared (loaded / uvSet null)', p1);
    const clearCut = " rec.loaded = rec.uvSet = null; await pkOnceGone(w, e, rec); return pkCtl(w, e, rec, 'release'); }";
    ok(dsD.includes(clearCut), 'control setup (B-d981 (1)): the clear is where the control cuts');
    const m1 = await sceneD(MWD.write('src/server/browser-dialogs.js', anchored(dsD, clearCut, " await pkOnceGone(w, e, rec); return pkCtl(w, e, rec, 'release'); }", 'no-person-clear'), 'no-person-clear'));
    ok(m1.rel === 1 && m1.loaded !== 'null', 'CONTROL (B-d981 (1)): the clear dropped ⇒ the released ceremony keeps its marks (RED for the leg above)', m1);
    const p4 = await sceneD(null, { toAgentMid: true });
    ok(p4.once && p4.held && p4.mode === 'agent' && p4.rel === 0 && p4.ref === 1 && p4.why === 'answered-again' && p4.uvLeft === false,
      'B-d981 (4): the window handed to an agent while the person\'s registration loads, then «no» ⇒ refused answered-again — never released into the authenticator that is now the agent\'s', p4);
    const modeCut = "      if (person && personTab(w, e)) { e.pk.holds.delete(rec);";
    ok(dsD.includes(modeCut), 'control setup (B-d981 (4)): the mode check is where the control cuts');
    const m4 = await sceneD(MWD.write('src/server/browser-dialogs.js', anchored(dsD, modeCut, "      if (person) { e.pk.holds.delete(rec);", 'person-branch-any-mode'), 'person-branch-any-mode'), { toAgentMid: true });   // stale-pins: kept — the base's line, written back by this RED control
    ok(m4.rel === 1 && m4.ref === 0, 'CONTROL (B-d981 (4)): the base\'s branch (any mode) RELEASES the «no»\'d registration into the agent\'s authenticator — the race is real (RED for the leg above)', m4);
  }
  // ⑨r9 MINOR — the give-back's two other exits, on the person's road (the person's own registration: the vault authenticator paired for it); RED with back() dropped at that exit alone
  {
    const X = world2({ holders: 'human', store: VAULT5(), print: false });
    await X.opened();
    X.world.chrome = chrome6();
    const until9 = async (pred, ms = 300) => { const t0 = Date.now(); while (!pred() && Date.now() - t0 < ms) await new Promise((r) => setImmediate(r)); return pred(); };
    const grant9 = async () => { const reg = await X.D.passkeyRegister({ profileId: PID, browserKey: null, rpId: 'example.test', user: 'me' }); return X.D.answerPasskey(reg.proposal.id, { choice: 'once', shown: reg.proposal.shown }).ok; };
    const create9 = (id) => X.say({ ev: 'start', id, kind: 'create', rpId: 'example.test', origin: 'https://example.test' });
    const v9 = (id, verb) => X.calls('Runtime.callFunctionOn', (m) => verbOf(m) === verb && m.params.arguments[2] && m.params.arguments[2].value === id).length;
    const pairs9 = () => X.calls('WebAuthn.addVirtualAuthenticator').length, idle9 = () => !X.w().targets.get('T1').pk.draining;
    // exit (2): the person's page gives up while the vault authenticator is pairing for it (the gate race) — the grant comes back
    const g1 = await grant9(), p0 = pairs9();
    create9(1); X.say({ ev: 'end', id: 1, outcome: 'error', name: 'NotAllowedError' });
    await until9(() => X.calls('WebAuthn.removeVirtualAuthenticator').length > 0 && idle9());
    const over = { paired: pairs9() - p0, rel1: v9(1, 'release'), auth: authOf5(X) };
    create9(2); await until9(() => v9(2, 'release') > 0 && idle9());
    const E2 = { g1, over, paired: pairs9() - p0, rel2: v9(2, 'release'), by2: rec6(X, 2).createdBy || null };
    ok(g1 && over.paired === 1 && over.rel1 === 0 && !over.auth && E2.paired === 2 && E2.rel2 === 1 && E2.by2 === 'human',
      '⑨r9 MINOR (exit 2, over after the person\'s pairing): the person\'s registration\'s page gives up while the vault authenticator pairs for it — nothing released, the authenticator gone, the grant GIVEN BACK: the person\'s next registration pairs the vault again (created by the person), never Chrome\'s own window for want of a grant', E2);
    X.say({ ev: 'end', id: 2, outcome: 'ok' }); await until9(() => idle9() && !authOf5(X));
    // exit (3): no authenticator (the pairing refused) — Chrome's own window for it, the grant comes back
    let once = true; X.world.onSend = (m) => { if (once && m.method === 'WebAuthn.addVirtualAuthenticator') { once = false; X.world.chrome.env = false; } };
    const g2 = await grant9(), p1 = pairs9();
    create9(3); await until9(() => v9(3, 'release') > 0 && idle9());
    const none = { tried: pairs9() - p1, rel3: v9(3, 'release'), auth: authOf5(X), by3: rec6(X, 3).createdBy || null };
    X.say({ ev: 'end', id: 3, outcome: 'error', name: 'NotAllowedError' });
    create9(4); await until9(() => v9(4, 'release') > 0 && idle9());
    const E3 = { g2, none, paired: pairs9() - p1, rel4: v9(4, 'release'), by4: rec6(X, 4).createdBy || null };
    ok(g2 && none.tried === 1 && none.rel3 === 1 && !none.auth && !none.by3 && E3.paired === 2 && E3.rel4 === 1 && E3.by4 === 'human',
      '⑨r9 MINOR (exit 3, no authenticator): the vault authenticator refused for the person\'s registration — released to Chrome\'s own window, the grant GIVEN BACK: the person\'s next registration pairs the vault (created by the person)', E3);
    X.say({ ev: 'end', id: 4, outcome: 'ok' });
    // ⑨r10 MAJOR on the person's road: a «no» answered while the vault authenticator pairs for the person's registration — caught right before the release
    const answer10 = async (choice) => { const reg = await X.D.passkeyRegister({ profileId: PID, browserKey: null, rpId: 'example.test', user: 'me' }); return X.D.answerPasskey(reg.proposal.id, { choice, shown: reg.proposal.shown }).ok; };
    await until9(() => idle9() && !authOf5(X));
    const g3 = await grant9(), p2 = pairs9();
    X.world.hold = new Set(['WebAuthn.addVirtualAuthenticator']); X.world.held = [];
    create9(5); await until9(() => X.world.held.length === 1);
    const no10 = await answer10('no');
    free7(X); await until9(() => v9(5, 'release') + v9(5, 'refuse') > 0 && idle9());
    const mid10 = { paired: pairs9() - p2, rel5: v9(5, 'release'), ref5: v9(5, 'refuse'), auth: authOf5(X), by5: rec6(X, 5).createdBy || null };
    X.say({ ev: 'end', id: 5, outcome: 'error', name: 'NotAllowedError' }); await until9(() => idle9());
    create9(6); await until9(() => v9(6, 'release') > 0 && idle9());
    const E4 = { g3, no10, mid10, paired: pairs9() - p2, rel6: v9(6, 'release'), by6: rec6(X, 6).createdBy || null };
    ok(g3 && no10 && mid10.paired === 1 && mid10.rel5 === 1 && mid10.ref5 === 0 && !mid10.auth && !mid10.by5 && E4.paired === 1 && E4.rel6 === 1 && !E4.by6,
      '⑨r10 MAJOR (the person\'s road, right before the release): the person answers «no» while the vault authenticator pairs for the person\'s registration — the authenticator paired for it goes and the page gets Chrome\'s own window (never refused for the vault\'s sake), not created by the person; the person\'s next registration: Chrome\'s own window at once, no pairing (f9fc15aa4: created by the person in the vault)', E4);
    X.say({ ev: 'end', id: 6, outcome: 'ok' });
    X.D.shutdown();
  }
  // B-97ae walk (a): A DOCUMENT GONE MID-CEREMONY ends its ceremonies through THE ONE END, on BOTH roads. The agent's tab keeps
  // its authenticator (it lives with the tab) but never the key or the UV an ended ceremony loaded into it; the person's
  // once-authenticator leaves with its ceremony. Before: pkPageGone removed only the person's once-authenticator — on the agent's
  // tab the loaded key and UV stayed until that tab's next ceremony ended (the acceptance's walk). Judged at rest, nothing said.
  const gone97 = (X, how) => X.f.push(how === 'destroyed' ? { method: 'Runtime.executionContextDestroyed', sessionId: 'S-T1', params: { executionContextId: 7 } } : { method: 'Runtime.executionContextsCleared', sessionId: 'S-T1', params: {} });
  const lendOn97 = async (road, store) => {
    const X = world2({ holders: road === 'agent' ? 'agent' : 'human', store, print: false });
    X.world.chrome = chrome6(); X.world.trace = [];
    if (road === 'agent') { await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5); } else await X.opened();
    const opening = X.world.said.slice();
    X.start(1, 'vercel.com'); await until2(() => released(X) > 0); await atRest97(X);
    const A = authOf5(X);
    return { X, A, opening, lent: { A, keys: A ? keys7(X, A) : [], uv: A ? uv7(X, A) : false } };
  };
  for (const [road, how] of [['agent', 'destroyed'], ['agent', 'cleared'], ['person', 'destroyed'], ['person', 'cleared']]) {
    const { X, A, opening, lent } = await lendOn97(road, VAULT5());
    gone97(X, how);
    const rest = await atRest97(X);
    const r = { road, how, lent, rest, auth: authOf5(X), alive: !!A && X.world.chrome.auths.has(A), keys: A ? keys7(X, A) : [], uv: A ? uv7(X, A) : false, outcome: rec6(X, 1).outcome || null, keyRemoved: X.calls('WebAuthn.removeCredential', (m) => m.params.authenticatorId === A).length, said: X.world.said.slice(opening.length) };
    X.D.shutdown();
    const kept = road === 'agent' ? r.alive && r.auth === A && r.keyRemoved === 1 : !r.alive && !r.auth;
    ok(!!lent.A && lent.keys.join() === 'Kvault005' && lent.uv && rest && /aborted/.test(String(r.outcome)) && !r.keys.length && !r.uv && kept && !r.said.length,
      `B-97ae walk (a) the ${road}'s document ${how} mid-ceremony ⇒ its ceremony ends through the one end: at rest the key ${road === 'agent' ? 'removed once and UV off, the tab\'s own authenticator kept' : 'and UV gone with its once-authenticator'}, not one line said`, r);
  }
  {
    // … and never the NEXT document's: the page navigated (its context gone) and asked again at once in the new document
    const { X, A, opening, lent } = await lendOn97('agent', VAULT5());
    gone97(X, 'destroyed'); doc6(X, 8); X.start(2, 'vercel.com', 8);
    await until2(() => released(X) > 1, 1000); const rest = await atRest97(X);
    const r = { lent, rest, auth: authOf5(X), keys: keys7(X, A), uv: uv7(X, A), rec1: rec6(X, 1).outcome || null, rec2: rec6(X, 2).outcome || null, released: released(X), said: X.world.said.slice(opening.length) };
    X.D.shutdown();
    ok(lent.keys.join() === 'Kvault005' && rest && /aborted/.test(String(r.rec1)) && r.rec2 === 'pending' && r.released === 2 && r.auth === A && r.keys.join() === 'Kvault005' && r.uv && !r.said.length,
      'B-97ae walk (a) … never the next document\'s: a sign-in asked at once in the new document waits for the clean-up, loads its key and UV and keeps them', r);
  }
  // B-97ae walk (b): A CLEAN-UP THE BROWSER REFUSED IS SAID, NEVER BELIEVED. A step answered with an error while the tab's session
  // is live leaves the key (or the UV) where VibeSpace believed it gone: said by name in the server log, the tab named to the
  // person in the For-you tray (resolved when the tab closes — a closed tab takes its authenticator). A refused step the later
  // steps make up for (the authenticator removed) leaves nothing: not said. A session that went (its errors name it) took its
  // authenticators with it — measured on real Chrome (S12): not said.
  const refuseRun = async (road, fail) => {
    const { X, A, opening, lent } = road === 'person-cancel'
      ? await (async () => { const X = world2({ holders: 'human', print: false, store: lentStore() }); X.world.chrome = chrome97(); X.world.trace = []; await X.opened(); const opening = X.world.said.slice(); X.start(1, 'vercel.com'); await until2(() => released(X) > 0); await atRest97(X); const A = authOf5(X); return { X, A, opening, lent: { A, keys: keys7(X, A), uv: uv7(X, A) } }; })()
      : await lendOn97('agent', VAULT5());
    X.world.fail = new Map(fail);
    if (road === 'person-cancel') { X.world.hook = (args) => { if (args[1] === 'cancel') setTimeout(() => X.say({ ev: 'end', id: 1, outcome: 'cancelled', name: 'AbortError' }), 5); return 1; }; await X.D.cancelPasskey({ profileId: PID, browserKey: HK, ephemeral: false }, { by: 'user' }); X.world.hook = null; }
    else gone97(X, 'destroyed');
    await until2(() => false, 30); const rest = await atRest97(X);
    const r = { road, fail: fail.map(([m]) => m), lent, rest, keys: A ? keys7(X, A) : [], said: X.world.said.slice(opening.length), items: X.items.map((it) => it.text), fy: X.items.map((it) => it.i18n && it.i18n.text && it.i18n.text.key) };
    X.world.fail = null;
    return { X, r };
  };
  const REFUSED = 'Internal error', GONE = 'Session with given id not found.';
  {
    const { X, r } = await refuseRun('person-cancel', [['WebAuthn.removeCredential', REFUSED], ['WebAuthn.removeVirtualAuthenticator', REFUSED], ['WebAuthn.disable', REFUSED]]);
    X.f.push({ method: 'Target.targetDestroyed', params: { targetId: 'T1' } }); await sleep2(5);
    const resolved = (X.world.resolved || []).slice(); X.D.shutdown();
    ok(r.lent.keys.join() && r.rest && r.keys.length === 1 && r.said.length === 1 && /the passkey lent to the tab «Use Your Passkey» could not be taken back \(1 key\) — removeCredential: refused \(Internal error\); removeVirtualAuthenticator: refused \(Internal error\); disable: refused \(Internal error\)$/.test(r.said[0]) && r.items.length === 1 && typeof PK.leftForYouItem === 'function' && r.items[0] === PK.leftForYouItem({ tab: 'Use Your Passkey' }).text && r.fy[0] === (PK.LEFT_WORDS || {}).text && resolved.length === 1,
      'B-97ae walk (b) the browser refuses the key\'s removal, the authenticator\'s and the environment\'s on a live session ⇒ said by name ONCE (the server log names the steps), the tab named to the person in the For-you tray, resolved when the tab closes', { ...r, resolved });
  }
  {
    const { X, r } = await refuseRun('person-cancel', [['WebAuthn.removeCredential', REFUSED]]); X.D.shutdown();
    ok(r.rest && !r.keys.length && !r.said.length && !r.items.length, 'B-97ae walk (b) … ONE refused step the later steps make up for (the authenticator removed, the key with it) ⇒ nothing left, nothing said', r);
  }
  {
    const { X, r } = await refuseRun('agent', [['WebAuthn.removeCredential', REFUSED]]); X.D.shutdown();
    ok(r.rest && r.keys.join() === 'Kvault005' && r.said.length === 1 && /could not be taken back \(1 key\) — removeCredential: refused \(Internal error\)$/.test(r.said[0]) && r.items.length === 1,
      'B-97ae walk (b) … on the agent\'s road the tab\'s authenticator stays by design: a refused key removal leaves the key ⇒ said, the tab named', r);
  }
  {
    const { X, r } = await refuseRun('person-cancel', [['WebAuthn.getCredentials', GONE], ['WebAuthn.removeCredential', GONE], ['WebAuthn.setUserVerified', GONE], ['WebAuthn.removeVirtualAuthenticator', GONE], ['WebAuthn.disable', GONE]]); X.D.shutdown();
    ok(r.rest && !r.said.length && !r.items.length, 'B-97ae walk (b) … a session that went (its errors name it) took its authenticators with it — measured on real Chrome (S12) ⇒ not said', r);
  }
  // ── B-97ae ROUND 2 (the acceptance of 0723db7e0): WHAT IS SAID ABOUT A LEFTOVER IS TRUE FOR AS LONG AS IT IS SAID ──
  const leftOf = (X, tid = 'T1') => (X.w() && X.w().targets.get(tid) ? X.w().targets.get(tid).pk.left : null) || null;
  const openFy = (X) => X.items.filter((i) => i.status === 'open');
  const lend97 = async (road, opts = {}) => {
    // r9274: on 'both' T1 is the CONVERSATION's tab (its lease names it; the person browses a tab of their own): a tab a person holds pairs nothing
    const X = world2({ holders: road, store: VAULT5(), print: false, ...(road === 'both' ? { names: { [HK]: [], [CK]: ['T1'] } } : {}), ...opts });
    X.world.chrome = chrome6(); X.world.trace = [];
    if (road !== 'human') { await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5); } else await X.opened();
    const opening = X.world.said.slice();
    X.start(1, 'vercel.com'); await until2(() => released(X) > 0); await atRest97(X);
    return { X, A: authOf5(X), opening };
  };
  const leaveKey97 = async (X) => { X.world.fail = new Map([['WebAuthn.removeCredential', 'Internal error']]); gone97(X, 'destroyed'); await atRest97(X); X.world.fail = null; }; // the agent's ceremony ends with its document; the browser refuses the key's removal
  // MUST 1: THE ITEM LIVES EXACTLY AS LONG AS THE LEFTOVER — a later clean-up that finds the tab clean ends it (resolved, said),
  // the once-key goes with it (a NEW leftover on the tab is said again), and nothing untrue is said meanwhile («not loaded»)
  {
    const { X, A, opening } = await lend97('agent');
    await leaveKey97(X);
    const filed = { left: !!leftOf(X), open: openFy(X).length, said: X.world.said.slice(opening.length) };
    doc6(X, 8); X.start(2, 'vercel.com', 8); await until2(() => released(X) > 1, 1000); await atRest97(X);
    X.say({ ev: 'end', id: 2, outcome: 'ok' }, 8); await atRest97(X);
    const after = { left: leftOf(X), keys: keys7(X, A), open: openFy(X).length, resolved: (X.world.resolved || []).slice(), said: X.world.said.slice(opening.length) };
    X.start(3, 'vercel.com', 8); await until2(() => released(X) > 2, 1000); await atRest97(X);
    X.world.fail = new Map([['WebAuthn.removeCredential', 'Internal error']]); X.say({ ev: 'end', id: 3, outcome: 'ok' }, 8); await atRest97(X); X.world.fail = null;
    const again = { open: openFy(X).length, lines: X.world.said.slice(opening.length).filter((l) => /could not be taken back/.test(l)).length };
    X.D.shutdown();
    ok(filed.left && filed.open === 1 && filed.said.length === 1 && !after.left && !after.keys.length && after.open === 0 && after.resolved.length === 1 && after.said.length === 2 && /the passkey left on the tab «Use Your Passkey» is gone now \(a later clean-up found the tab clean\)$/.test(after.said[1]) && again.open === 1 && again.lines === 2,
      'B-97ae round 2 MUST 1: a later clean-up that finds the tab clean ENDS the leftover — its item resolved, said once; the once-key let go (a new leftover there is said again); the next sign-in that meets the leftover key says nothing untrue («not loaded»)', { filed, after, again });
  }
  for (const how of ['socket', 'detached', 'restart']) {
    const { X } = await lend97('agent');
    await leaveKey97(X);
    const id = (openFy(X)[0] || {}).id || null;
    if (how === 'socket') { X.f.sock().close(); await until2(() => !X.w() || X.w().state !== 'open', 500); await sleep2(10); }
    else if (how === 'detached') { X.f.push({ method: 'Target.detachedFromTarget', params: { sessionId: 'S-T1', targetId: 'T1' } }); await sleep2(10); }
    else { X.restart(); await sleep2(10); }
    const r = { how, id, resolved: (X.world.resolved || []).slice(), open: openFy(X).length, swept: (X.world.swept || []).filter((p) => p === 'pk-left:').length };
    X.D.shutdown();
    ok(!!id && r.resolved.includes(id) && r.open === 0 && r.swept === (how === 'restart' ? 2 : 1),
      `B-97ae round 2 MUST 1 … the ${how === 'socket' ? 'browser\'s socket closing' : how === 'detached' ? 'tab\'s session detaching' : 'hub restarting (shutdown, then a new hub that sweeps a past life\'s items: forYou.sweep(«pk-left:»))'} ends the leftover — it took the authenticator (S12): the item resolved`, r);
  }
  // MUST 2: «REFUSED» IS SAID ONLY OF A REFUSAL — a missed step is LOOKED at; what is said is what was seen
  {
    const { X, A, opening } = await lend97('agent', { callTimeoutMs: 60 });
    X.world.hold = new Set(['WebAuthn.removeCredential']); X.world.held = [];
    gone97(X, 'destroyed'); await until2(() => X.world.held.length > 0, 500); await sleep2(300);
    const r = { keys: keys7(X, A), left: !!leftOf(X), said: X.world.said.slice(opening.length), items: openFy(X).length };
    free7(X); await sleep2(10); X.D.shutdown();
    ok(!r.keys.length && !r.left && !r.said.length && !r.items, 'B-97ae round 2 MUST 2: a removal the browser DID but answered after callTimeoutMs is looked at — the key is gone ⇒ nothing said, no item (never «refused»)', r);
  }
  {
    const { X, opening } = await lend97('agent', { callTimeoutMs: 60 });
    X.world.hold = new Set(['WebAuthn.getCredentials']); X.world.held = [];
    gone97(X, 'destroyed'); await sleep2(400);
    const r = { left: leftOf(X), said: X.world.said.slice(opening.length), items: openFy(X).map((i) => i.text) };
    free7(X); await sleep2(10); X.D.shutdown();
    ok(!!r.left && r.left.unchecked && r.said.length === 1 && /whether the passkey lent to the tab «Use Your Passkey» was taken back could not be checked — the browser did not answer \(getCredentials: did not answer\)$/.test(r.said[0]) && r.items.length === 1 && typeof PK.leftForYouItem === 'function' && r.items[0] === PK.leftForYouItem({ tab: 'Use Your Passkey', unchecked: true }).text,
      'B-97ae round 2 MUST 2 … the look itself got no answer on a live session ⇒ «could not be checked — the browser did not answer», the item «could not check», never «refused»', r);
  }
  // MUST 3(ii): THE HANDOVER agent → person judges its removal as (b) does — refused on a live session ⇒ said, the tab named
  for (const refuse of [true, false]) {
    const { X, A, opening } = await lend97('both');
    const was = X.w().mode;
    if (refuse) X.world.fail = new Map([['WebAuthn.removeVirtualAuthenticator', 'Internal error'], ['WebAuthn.disable', 'Internal error']]);
    X.world.H.agent = false; await X.lease({ kind: 'detach', browserKey: CK, profileId: PID, sessionId: 's-c' }); await until2(() => X.w().mode === 'person', 500); await atRest97(X);
    X.world.fail = null;
    const r = { refuse, was, mode: X.w().mode, alive: X.world.chrome.auths.has(A), keys: keys7(X, A), said: X.world.said.slice(opening.length), items: openFy(X).length };
    X.D.shutdown();
    ok(was === 'agent' && r.mode === 'person' && (refuse ? r.alive && r.keys.join() === 'Kvault005' && r.said.length === 1 && /could not be taken back \(1 key\) — removeVirtualAuthenticator: refused \(Internal error\); disable: refused \(Internal error\)$/.test(r.said[0]) && r.items === 1 : !r.alive && !r.said.length && !r.items),
      `B-97ae round 2 MUST 3(ii): the agent → person handover ${refuse ? 'whose removal the browser refuses on a live session ⇒ said by name, the tab named (before: nothing — the key and UV stayed, the watch believed them gone)' : 'done ⇒ the authenticator gone, nothing said'}`, r);
  }
  // smaller 1: ONE name for the tab — the title cleaned (no bidi / invisible characters, no line breaks), else the ORIGIN, never
  // the address's path or query (a sign-in address can carry a code or an e-mail address)
  for (const [title, url, want] of [['‮evil\nline', 'https://vercel.com/login', 'evil line'], ['', 'https://vercel.com/login?token=abc123&email=me%40x.test', 'https://vercel.com']]) {
    const { X, opening } = await lend97('agent');
    const e = X.w().targets.get('T1'); e.title = title; e.url = url;
    await leaveKey97(X);
    const said = X.world.said.slice(opening.length), item = openFy(X)[0] || null, m = /the tab «([^»]*)»/.exec(said[0] || '');
    X.D.shutdown();
    ok(!!m && !!item && m[1] === want && item.i18n.text.params.tab === want && !/token|email|\?|‮|\n/.test(said[0] + item.text),
      `B-97ae round 2 (smaller 1): the tab is named the same in the log and the item — ${title ? 'its title cleaned' : 'no title ⇒ its ORIGIN'} («${want}»), never the raw title or the address's query`, { said, item: item && item.text });
  }
  // smaller 2: a cap — past `leftMax` tabs of one browser, ONE item counts the rest
  {
    const X = world2({ holders: 'agent', store: VAULT5(), print: false, two: true, leftMax: 1 });
    X.world.chrome = chrome6(); X.world.trace = [];
    await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5);
    const sayT2 = (o, ctx = 7) => { const b = [...X.f.log].reverse().find((x) => x.method === 'Runtime.addBinding' && x.sessionId === 'S-T2'); X.f.push({ method: 'Runtime.bindingCalled', sessionId: 'S-T2', params: { name: b ? b.params.name : 'x', executionContextId: ctx, payload: JSON.stringify(o) } }); };
    X.start(1, 'vercel.com'); sayT2({ ev: 'start', id: 1, kind: 'get', rpId: 'vercel.com', origin: 'https://vercel.com' }); await until2(() => released(X) > 1, 1000); await atRest97(X);
    X.world.fail = new Map([['WebAuthn.removeCredential', 'Internal error']]);
    gone97(X, 'destroyed'); X.f.push({ method: 'Runtime.executionContextDestroyed', sessionId: 'S-T2', params: { executionContextId: 7 } }); await atRest97(X); X.world.fail = null;
    const two = openFy(X).map((i) => i.text);
    X.f.push({ method: 'Target.targetDestroyed', params: { targetId: 'T2' } }); X.f.push({ method: 'Target.targetDestroyed', params: { targetId: 'T1' } }); await sleep2(10);
    const closed = openFy(X).length;
    X.D.shutdown();
    ok(two.length === 2 && two.filter((t) => typeof PK.leftMoreItem === 'function' && t === PK.leftMoreItem({ n: 1 }).text).length === 1 && closed === 0,
      'B-97ae round 2 (smaller 2): past the cap (here 1) the next tab\'s leftover is ONE item that counts the rest — both resolved when their tabs close', { two, closed });
  }
  // smaller 3: a cancel the page did not take says so — never «No passkey request is waiting» while one is
  {
    const X = world2({ holders: 'human', print: false, store: lentStore() }); X.world.chrome = chrome97(); X.world.trace = [];
    await X.opened();
    X.start(1, 'vercel.com'); await until2(() => released(X) > 0); await atRest97(X);
    X.world.hook = (args) => (args[1] === 'cancel' ? 0 : 1);
    const cn = await X.D.cancelPasskey({ profileId: PID, browserKey: HK, ephemeral: false }, { by: 'user' });
    X.world.hook = null;
    const r = { n: cn.n, failed: cn.failed, text: cn.text, rec1: rec6(X, 1).outcome };
    X.D.shutdown();
    ok(cn.ok && r.n === 0 && r.failed === 1 && r.text === "VibeSpace could not cancel the page's passkey request (vercel.com) — the page did not take the cancel, so it is still waiting. Closing the tab ends it." && r.rec1 === 'pending',
      'B-97ae round 2 (smaller 3): a cancel the page did not take (its hook answered 0) says it could not be cancelled — never «No passkey request is waiting» while one is', r);
  }
  // MUST 3(i): A CRASHED PAGE is a page that went — measured on real Chrome (S13): Target.targetCrashed, no context event until a
  // reload, the lent key SURVIVING the crash and the reload. The crash itself ends the ceremony: at rest the key gone, nothing said;
  // the reload after it (contexts cleared, a new one) and the next sign-in there load cleanly and keep their key
  for (const road of ['agent', 'human']) {
    const { X, A, opening } = await lend97(road);
    X.f.push({ method: 'Target.targetCrashed', params: { targetId: 'T1', status: 'crashed', errorCode: 139 } });
    const rest = await atRest97(X);
    const r = { road, rest, outcome: rec6(X, 1).outcome || null, alive: !!A && X.world.chrome.auths.has(A), keys: A ? keys7(X, A) : [], uv: A ? uv7(X, A) : false, said: X.world.said.slice(opening.length) };
    X.f.push({ method: 'Runtime.executionContextsCleared', sessionId: 'S-T1', params: {} }); doc6(X, 8); X.start(2, 'vercel.com', 8);
    await until2(() => released(X) > 1, 1000); await atRest97(X);
    const A2 = authOf5(X), next = { auth: A2, keys: A2 ? keys7(X, A2) : [], rec2: rec6(X, 2).outcome || null, said: X.world.said.slice(opening.length) };
    X.D.shutdown();
    const kept = road === 'agent' ? r.alive : !r.alive;
    ok(rest && /aborted/.test(String(r.outcome)) && kept && !r.keys.length && !r.uv && !r.said.length && next.rec2 === 'pending' && next.keys.join() === 'Kvault005' && !next.said.length,
      `B-97ae round 2 MUST 3(i): the ${road === 'agent' ? "agent's" : "person's"} page CRASHES mid-ceremony (Target.targetCrashed) ⇒ its ceremony ends through the one end — at rest the key and UV gone${road === 'agent' ? ', the tab\'s authenticator kept' : ' with the once-authenticator'}, nothing said; the reload and the next sign-in there load cleanly`, { r, next });
  }
  // ── B-97ae ROUND 3 (the acceptance of 09d06e499): three places where what is said was still not what is so ──
  // MUST 1: USER VERIFICATION LEFT ON IS A LEFTOVER TOO — the key removed, the UV-off refused ⇒ said «0 keys, user verification
  // on», filed with the UV words; a later clean-up that turns it off ends it. The UV-off unanswered ⇒ «could not be checked».
  {
    const { X, A, opening } = await lend97('agent');
    X.world.fail = new Map([['WebAuthn.setUserVerified', (m) => (m.params.isUserVerified === false ? 'Internal error' : null)]]);
    gone97(X, 'destroyed'); await atRest97(X); X.world.fail = null;
    const filed = { left: leftOf(X), keys: keys7(X, A), uv: uv7(X, A), said: X.world.said.slice(opening.length), items: openFy(X).map((i) => i.text) };
    doc6(X, 8); X.start(2, 'vercel.com', 8); await until2(() => released(X) > 1, 1000); await atRest97(X);
    X.say({ ev: 'end', id: 2, outcome: 'ok' }, 8); await atRest97(X);
    const after = { left: leftOf(X), uv: uv7(X, A), open: openFy(X).length, resolved: (X.world.resolved || []).length };
    X.D.shutdown();
    ok(!!filed.left && !filed.keys.length && filed.uv && filed.said.length === 1 && /the passkey lent to the tab «Use Your Passkey» could not be taken back \(0 keys, user verification on\) — setUserVerified: refused \(Internal error\)$/.test(filed.said[0]) && filed.items.length === 1 && typeof PK.leftForYouItem === 'function' && filed.items[0] === PK.leftForYouItem({ tab: 'Use Your Passkey', uvOnly: true }).text && filed.items[0] !== PK.leftForYouItem({ tab: 'Use Your Passkey' }).text && !after.left && !after.uv && after.open === 0 && after.resolved === 1,
      'B-97ae round 3 MUST 1: the key removed but the browser refused to turn user verification off ⇒ a leftover — said «0 keys, user verification on», filed with the UV words; a later clean-up that turns it off ends it', { filed, after });
  }
  {
    const { X, opening } = await lend97('agent', { callTimeoutMs: 60 });
    X.world.hold = new Set(['WebAuthn.setUserVerified']); X.world.held = [];
    gone97(X, 'destroyed'); await sleep2(400);
    const r = { left: leftOf(X), said: X.world.said.slice(opening.length), items: openFy(X).map((i) => i.text) };
    free7(X); await sleep2(10); X.D.shutdown();
    ok(!!r.left && r.said.length === 1 && /whether user verification on the tab «Use Your Passkey» was turned off could not be checked — the browser did not answer \(setUserVerified: did not answer\)$/.test(r.said[0]) && r.items.length === 1 && typeof PK.leftForYouItem === 'function' && r.items[0] === PK.leftForYouItem({ tab: 'Use Your Passkey', unchecked: 'silent' }).text,
      'B-97ae round 3 MUST 1 … the UV-off got no answer (the key gone) ⇒ «whether user verification … was turned off could not be checked», the item «could not check» — never «it is still on that tab»', r);
  }
  // MUST 2: THE PERSON'S OWN CANCEL — the bridge carries `failed` (never `ended`), the live window says the cancel did not go through
  {
    const http = require('http'), WSm = require('ws');
    const SB = require(path.join(REPO, 'src/server/browser-stream.js')), BHS = require(path.join(REPO, 'src/browser-stream.js'));
    const target = BHS.humanTarget({ key: HK, profileId: PID, label: 'Mine' });
    const known = { humanTargetFor: () => target, humanAttach: () => ({ ok: true, take: true }), streamPortFor: async () => ({ ok: true, port: 9 }) };
    const keeper = new Proxy(known, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' ? () => undefined : undefined) });
    const OPEN1 = { state: 'passkey', passkey: { state: 'passkey_open', id: 'T1:7:1', rpId: 'vercel.com', text: 'x' }, headed: false, since: 1, profileId: PID };
    const dl = new Set();
    const dialogs = { arm: async () => ({ ok: true, watched: true }), passkeyFactOf: () => OPEN1, onChange: (fn) => { dl.add(fn); return () => dl.delete(fn); }, cancelPasskey: async () => ({ ok: true, n: 0, failed: 1, rpId: 'vercel.com', text: PK.cancelText({ n: 0, rpId: 'vercel.com', failed: 1 }) }), openOn: () => null };
    class Up { constructor() { this.readyState = 0; this.h = {}; setTimeout(() => { this.readyState = 1; if (this.h.open) this.h.open(); }, 0); } on(ev, fn) { this.h[ev] = fn; return this; } send() {} ping() {} close() { this.readyState = 3; } terminate() { this.readyState = 3; } }
    const bridge = SB.create({ keeper, activeSessions: new Map(), requestAuthed: () => true, log: { warn() {}, log() {} }, dialogs, WebSocketImpl: Up, keepaliveMs: 60000 });
    const srv = http.createServer(); srv.on('upgrade', (req, s, h) => bridge.handleUpgrade(req, s, h));
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const ws = new WSm.WebSocket(`ws://127.0.0.1:${srv.address().port}${bridge.STREAM_PATH}?browse=${HK}`); const got = [];
    ws.on('message', (d) => { try { got.push(JSON.parse(String(d))); } catch { /* */ } }); await new Promise((r) => ws.on('open', r));
    await until2(() => got.some((m) => m.type === 'status' && m.state === 'upstream-open')); await sleep2(40);
    ws.send(JSON.stringify({ type: 'passkey-cancel' })); await until2(() => got.some((m) => m.type === 'passkey-ack'));
    const ack = got.find((m) => m.type === 'passkey-ack') || null;
    try { ws.close(); } catch { /* */ } bridge.shutdown(); await new Promise((r) => srv.close(() => r()));
    // the window's own passkey-ack case, sliced and run over a stub scope (as ⑨r2 MAJOR 2 does)
    const src = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8'), i0 = src.indexOf("      case 'passkey-ack':"), ackCase = i0 >= 0 ? src.slice(i0, src.indexOf('\n', i0)) : '';
    const toasts = [], st = { passkeyCancelling: true, pkRelay: { relay: 1 } };
    let run = null; try { run = new Function('st', 't', 'renderDialog', 'showToast', `return (m) => { switch (m.type) { ${ackCase}\n } };`)(st, (k) => k, () => {}, (m, o) => toasts.push({ m, o })); } catch { run = null; } // eslint-disable-line no-new-func
    if (run && ack) run(ack);
    const toast = toasts[toasts.length - 1] || null;
    ok(!!ack && ack.ok && ack.n === 0 && ack.failed === 1 && ack.ended === undefined && !!run && !!toast && toast.m === "VibeSpace could not cancel the page's passkey request — the page did not take the cancel, so it is still waiting. Closing the tab ends it." && toast.o && toast.o.type === 'error' && st.passkeyCancelling === false && !!st.pkRelay,
      'B-97ae round 3 MUST 2: the PERSON\'s Cancel the page did not take — the bridge answers `failed` (never `ended`), and the live window says it could not be cancelled and keeps the banner (never «The passkey wait had already ended»)', { ack, toast, relay: !!st.pkRelay });
  }
  // MUST 3: A TITLE THAT IS AN ADDRESS IS AN ADDRESS (an untitled page's TargetInfo.title is its URL — measured, S14): named by the
  // tab's ORIGIN; a page naming itself as another site's address is named by its own origin
  {
    const D97 = require(path.join(REPO, 'src/server/browser-dialogs.js')), U = 'https://login.example/untitled?token=abc123&email=me%40x.test'; // (the untitled form itself is measured on real Chrome: S14)
    const cases = typeof D97.tabName === 'function' ? [
      [{ title: U, url: U }, 'https://login.example'], [{ title: U.replace('https://', ''), url: U }, 'https://login.example'],
      [{ title: 'https://bank.example/login', url: 'https://vercel.com/login' }, 'https://vercel.com'], [{ title: 'vercel.com/login?next=/x', url: 'https://vercel.com/login?next=/x' }, 'https://vercel.com'],
      [{ title: 'Use Your Passkey', url: U }, 'Use Your Passkey'], [{ title: '', url: U }, 'https://login.example'], [{ title: '', url: 'data:text/html,x' }, 'this tab'],
    ].map(([inp, want]) => ({ inp, want, got: D97.tabName(inp) })) : [];
    const { X, opening } = await lend97('agent');
    const e = X.w().targets.get('T1'); e.title = 'https://vercel.com/login?token=abc123&email=me%40x.test'; e.url = e.title;
    await leaveKey97(X);
    const said = X.world.said.slice(opening.length), item = openFy(X)[0] || null;
    X.D.shutdown();
    ok(cases.length === 7 && cases.every((c) => c.got === c.want) && /the tab «https:\/\/vercel\.com» could not be taken back/.test(said[0] || '') && !!item && item.i18n.text.params.tab === 'https://vercel.com' && !/token|email/.test((said[0] || '') + item.text),
      'B-97ae round 3 MUST 3: a title that IS an address (the tab\'s own — an untitled page — or one that parses as one) is named by the tab\'s ORIGIN, in the line and the item; a real title stays', { cases: cases.filter((c) => c.got !== c.want), said, item: item && item.text });
  }
  // smaller 1: a look the browser REFUSED is not one it did not answer — two facts, two words (the line and the item)
  {
    const { X, opening } = await lend97('agent');
    X.world.fail = new Map([['WebAuthn.removeCredential', 'Internal error']]);
    X.world.onSend = (m) => { if (m.method === 'WebAuthn.removeCredential') X.world.fail.set('WebAuthn.getCredentials', 'Not allowed'); };
    gone97(X, 'destroyed'); await atRest97(X); X.world.fail = null; X.world.onSend = null;
    const said = X.world.said.slice(opening.length), item = openFy(X)[0] || null;
    X.D.shutdown();
    ok(said.length === 1 && /could not be checked — the browser refused to show what the tab holds \(removeCredential: refused \(Internal error\); getCredentials: refused \(Not allowed\)\)$/.test(said[0]) && !!item && item.detail === (PK.LEFT_WORDS || {}).refusedLookDetail,
      'B-97ae round 3 (smaller 1): a look the browser refused is said «refused to show what the tab holds» — never «did not answer» — and the item\'s detail says the same', { said, detail: item && item.detail });
  }
  // smaller 2: only what was LENT is counted as lent — a key the PAGE made, left behind, is said as what it is (the log), never filed
  {
    const { X, A, opening } = await lend97('agent');
    X.world.chrome.creds.get(A).add('UGFnZU1hZGUx'); // the page registered a passkey of its own during the ceremony
    X.world.fail = new Map([['WebAuthn.removeCredential', (m) => (String(m.params.credentialId) === 'UGFnZU1hZGUx' ? 'Internal error' : null)]]);
    gone97(X, 'destroyed'); await atRest97(X); X.world.fail = null;
    const r = { keys: keys7(X, A), said: X.world.said.slice(opening.length), items: openFy(X).length, left: !!leftOf(X) };
    X.D.shutdown();
    ok(r.keys.join() === 'UGFnZU1hZGUx' && !r.left && r.items === 0 && r.said.length === 1 && /a passkey the page made on the tab «Use Your Passkey» could not be removed from it — removeCredential: refused \(Internal error\)$/.test(r.said[0]),
      'B-97ae round 3 (smaller 2): the lent key removed, a key the PAGE made refused ⇒ never «the passkey VibeSpace lent» (no item) — said as what it is in the log', r);
  }
  // smaller 3: after a page went (a crash here), its drain sends no call that would look for its dead context
  for (const how of ['crash', 'destroyed']) {
    const { X, opening } = await lend97('human');
    const n0 = X.calls('Runtime.callFunctionOn', (m) => verbOf(m) === 'drained').length;
    if (how === 'crash') X.f.push({ method: 'Target.targetCrashed', params: { targetId: 'T1', status: 'crashed', errorCode: 139 } }); else gone97(X, 'destroyed');
    await atRest97(X);
    const r = { how, drained: X.calls('Runtime.callFunctionOn', (m) => verbOf(m) === 'drained').length - n0, said: X.world.said.slice(opening.length) };
    X.D.shutdown();
    ok(r.drained === 0 && !r.said.length, `B-97ae round 3 (smaller 3): a page that went (${how}) gets no «drained» call — its dead context is never looked for (the next sign-in waits out no callTimeoutMs)`, r);
  }
  // smaller 4: the handover's look sees the user verification like the others
  {
    const { X, opening } = await lend97('both');
    X.world.fail = new Map([['WebAuthn.removeVirtualAuthenticator', 'Internal error'], ['WebAuthn.disable', 'Internal error'], ['WebAuthn.setUserVerified', (m) => (m.params.isUserVerified === false ? 'Internal error' : null)]]);
    X.world.H.agent = false; await X.lease({ kind: 'detach', browserKey: CK, profileId: PID, sessionId: 's-c' }); await until2(() => X.w().mode === 'person', 500); await atRest97(X);
    X.world.fail = null;
    const said = X.world.said.slice(opening.length);
    X.D.shutdown();
    ok(said.length === 1 && /could not be taken back \(1 key, user verification on\) — removeVirtualAuthenticator: refused \(Internal error\); disable: refused \(Internal error\); setUserVerified: refused \(Internal error\)$/.test(said[0]),
      'B-97ae round 3 (smaller 4): the handover\'s look sees the user verification too — «1 key, user verification on»', said);
  }
  // B-97ae walk (c): THE CANCEL ENDS WHAT WAS PENDING WHEN IT WAS SENT. A sign-in whose start lands in the same socket read as
  // the cancel's answer (the page asked again at once; ws runs both frames before the await continues — measured by the
  // acceptance) is not the cancel's: it is gated and released as any other. Before: marked «cancelled» by the person, never
  // released — the page waited out its hold.
  {
    const X = world2({ holders: 'human', print: false, store: lentStore() });
    X.world.chrome = chrome97(); X.world.trace = [];
    await X.opened();
    const opening = X.world.said.slice();
    X.start(1, 'vercel.com'); await until2(() => released(X) > 0); await atRest97(X);
    X.world.hook = (args) => { if (args[1] === 'cancel') setTimeout(() => { X.say({ ev: 'end', id: 1, outcome: 'cancelled', name: 'AbortError' }); X.start(2, 'vercel.com'); }, 0); return 1; }; // both frames before the answer
    const cn = await X.D.cancelPasskey({ profileId: PID, browserKey: HK, ephemeral: false }, { by: 'user' });
    X.world.hook = null;
    await until2(() => released(X) > 1, 1000); const rest = await atRest97(X);
    const r = { cn: { ok: cn.ok, n: cn.n }, rest, rec1: rec6(X, 1).outcome || null, rec2: rec6(X, 2).outcome || null, by2: rec6(X, 2).by || null, released: released(X), said: X.world.said.slice(opening.length) };
    X.D.shutdown();
    ok(r.cn.ok && r.cn.n === 1 && rest && r.rec1 === 'cancelled' && r.rec2 === 'pending' && r.by2 === 'human' && r.released === 2 && !r.said.length,
      'B-97ae walk (c) the Cancel ends only what was pending when it was sent: a sign-in that started in the same socket read as its answer is gated and released as any other (never marked «cancelled» by the person)', r);
  }
  // ⑨r4 and ⑨r5 MOVED from test-browser-passkey (主开发 r9524, the 10 s bound; by section ⑨r4 0.97 s, ⑨r5 0.33 s): the person's one
  // request per page, the holder rows, the once-authenticator leaving with its ceremony — moved whole, only their pronouns for the person
  // put in the person's own words (the pronoun census)
  console.log('⑨r4 acceptance r3: one WebAuthn request per page (Chrome as measured) — a modal request ends the open autofill one first; the once-authenticator leaves with its own ceremony; a refusal goes with its browser; «not watching right now»; the cancel names its site');
  // THE HOOK alone, over the fake Chrome as measured (one request per page)
  {
    const settle4 = (pr) => { const o = { v: null }; pr.then(() => { o.v = 'ok'; }, (e) => { o.v = e.name; }); return o; };
    const starts = (r) => r.sent.filter((x) => x.ev === 'start');
    const endOf = (r, id) => r.sent.find((x) => x.ev === 'end' && x.id === id) || null;
    // (a) their autofill PASSED (in flight in Chrome), then their modal get
    const a = hookRealm('github.com', { one: true });
    const a1 = settle4(a.nav.get({ mediation: 'conditional', publicKey: { challenge: 1, rpId: 'github.com' } })); await tick();
    a.ctl('pass', starts(a)[0].id); await tick();
    const a2 = settle4(a.nav.get({ publicKey: { challenge: 1, rpId: 'github.com' } })); await tick();
    a.ctl('release', (starts(a)[1] || {}).id); await tick(); await tick();
    const A = { auto: a1.v, autoEnd: endOf(a, starts(a)[0].id), modal: a2.v, natives: a.calls.length, refused: a.busyRefused.length, sig2: a.calls[1] ? !!(a.calls[1].opts.signal && a.calls[1].opts.signal.aborted) : null };
    // (b) the autofill still HELD (no verdict yet), then a modal get
    const b = hookRealm('github.com', { one: true });
    const b1 = settle4(b.nav.get({ mediation: 'conditional', publicKey: { challenge: 1, rpId: 'github.com' } })); await tick();
    const b2 = settle4(b.nav.get({ publicKey: { challenge: 1, rpId: 'github.com' } })); await tick();
    b.ctl('release', (starts(b)[1] || {}).id); await tick(); await tick();
    const B = { auto: b1.v, autoEnd: endOf(b, starts(b)[0].id), modal: b2.v, natives: b.calls.length, refused: b.busyRefused.length };
    // (c) the agent road: an autofill RELEASED with a key (it holds the document's queue), then a modal get
    const c = hookRealm('github.com', { one: true });
    const c1 = settle4(c.nav.get({ mediation: 'conditional', publicKey: { challenge: 1, rpId: 'github.com' } })); await tick();
    c.ctl('release', starts(c)[0].id); await tick();
    const c2 = settle4(c.nav.get({ publicKey: { challenge: 1, rpId: 'github.com' } })); await tick();
    c.ctl('drained', 0); await tick(); await tick();
    const cStart2 = starts(c)[1] || {};
    c.ctl('release', cStart2.id); await tick(); await tick();
    const C = { auto: c1.v, modalStarted: !!cStart2.id, modal: c2.v, natives: c.calls.length, refused: c.busyRefused.length };
    // CONTROL: a modal never ends a modal — the second queues behind the first (the document's queue, as before)
    const d = hookRealm('github.com', { one: true });
    const d1 = settle4(d.nav.get({ publicKey: { challenge: 1, rpId: 'github.com' } })); await tick();
    d.ctl('release', starts(d)[0].id); await tick();
    const d2 = settle4(d.nav.get({ publicKey: { challenge: 1, rpId: 'github.com' } })); await tick(); await tick();
    const D4 = { first: d1.v, second: d2.v, starts: starts(d).length, natives: d.calls.length };
    ok(A.auto === 'AbortError' && !!A.autoEnd && A.autoEnd.outcome === 'aborted-by-page' && A.autoEnd.name === 'AbortError' && A.modal === null && A.natives === 2 && A.refused === 0 && A.sig2 === false
      && B.auto === 'AbortError' && !!B.autoEnd && B.autoEnd.outcome === 'aborted-by-page' && B.natives === 1 && B.modal === null && B.refused === 0
      && C.auto === 'AbortError' && gateOf(C.modalStarted) && C.modal === null && C.natives === 2 && C.refused === 0
      && D4.first === null && D4.second === null && D4.starts === 1 && D4.natives === 1,
      '⑨r4 THE HOOK (Chrome as measured: one WebAuthn request per page): a request that is not an autofill one ENDS the page\'s open autofill request first — passed and in flight (aborted through the hook\'s own signal), still held (rejected in-page, never sent), released with a key on the agent road (its queue lets go) — the page\'s autofill promise rejects AbortError (end aborted-by-page) and the modal reaches Chrome after it, never OperationError; CONTROL: a modal never ends a modal (the second queues)', { A, B, C, D: D4 });
  }
  // nit 7.1: the person's once-authenticator leaves ONLY with the ceremony that paired it
  {
    const cipher = PS2.cipherOf(crypto2, crypto2.randomBytes(32));
    const store = { file: PS2.withRow(null, PID, { credentialId: 'Kvault004', rpId: 'vercel.com', userName: 'me', displayName: 'Me', keySealed: cipher.seal('pkcs8-key-text'), signCount: 1, createdBy: 'human', createdAt: 1, lastUsedAt: 0, uses: 0, policy: 'yes' }), cipher };
    const X = world2({ holders: 'human', store, print: false });
    await X.opened();
    const verbN = (v) => X.calls('Runtime.callFunctionOn', (m) => verbOf(m) === v).length;
    X.say({ ev: 'start', id: 1, kind: 'get', rpId: 'vercel.com', origin: 'https://vercel.com', mediation: 'conditional' }); await until2(() => verbN('pass') > 0); await sleep2(10);
    X.start(2, 'vercel.com'); await until2(() => released(X) > 0); // (r9: no settle sleep — the pairing and the load come BEFORE the release)
    const paired = { ui: X.calls('WebAuthn.enable').map((m) => m.params.enableUI), auth: X.calls('WebAuthn.addVirtualAuthenticator').length, added: X.calls('WebAuthn.addCredential').length, pass: verbN('pass') };
    const d0 = verbN('drained');
    X.say({ ev: 'end', id: 1, outcome: 'aborted-by-page', name: 'AbortError' }); await sleep2(40);
    const mid = { removed: X.calls('WebAuthn.removeVirtualAuthenticator').length, drained: verbN('drained') - d0, auth: !!X.w().targets.get('T1').pk.auth };
    X.end(2); await until2(() => X.calls('WebAuthn.removeVirtualAuthenticator').length > 0 && X.calls('WebAuthn.disable').length > 0 && verbN('drained') - d0 > 0); // (r9: the end's disable and drained waited for, not 20 ms)
    const after = { removed: X.calls('WebAuthn.removeVirtualAuthenticator').length, disabled: X.calls('WebAuthn.disable').length, drained: verbN('drained') - d0, auth: X.w().targets.get('T1').pk.auth || null };
    ok(paired.pass === 1 && paired.ui.length === 1 && paired.ui[0] === true && paired.auth === 1 && paired.added === 1 && mid.removed === 0 && mid.drained === 0 && gateOf(mid.auth) && after.removed === 1 && after.disabled >= 1 && after.drained === 1 && !after.auth,
      '⑨r4 (nit 7.1) the vault ceremony\'s authenticator leaves ONLY with the ceremony that paired it — their autofill request (passed) ending while their vault sign-in is in flight touches no authenticator and sends no drain; their sign-in\'s own end removes it', { paired, mid, after });
    X.D.shutdown();
  }
  // nits 7.3 + 7.4: a refusal is its browser's (gone when it stops or starts again); no watch, nothing refused ⇒ no claimed cause
  {
    const ep = { ok: false, code: 'not-running', error: 'the browser is not running' };
    const X = world2({ holders: 'human', print: false, ep });
    const pkNow = () => X.D.factFor({ profileId: PID, browserKey: HK, consume: false }).passkey || {};
    const before = pkNow();
    await X.lease({ kind: 'human-start', profileId: PID, key: HK, launched: true }); await sleep2(20);
    const refused = pkNow();
    await X.lease({ kind: 'browser-stopped', profileId: PID }); await sleep2(10);
    const stopped = pkNow();
    await X.lease({ kind: 'human-start', profileId: PID, key: HK, launched: true }); await sleep2(20);
    const again = pkNow();
    X.world.H.human = false; await X.lease({ kind: 'browser-ready', profileId: PID }); await sleep2(10);
    const ready = pkNow();
    const words = PK.passkeyWords(before, null);
    ok(before.why === 'not-watched' && before.text === PK.NOT_WATCHED_TEXT && !/started before/.test(before.text + words.line) && refused.why === 'refused' && gateOf(/not running/.test(refused.text)) && stopped.why === 'not-watched' && again.why === 'refused' && ready.why === 'not-watched',
      '⑨r4 (nits 7.3 + 7.4) a browser with no watch and nothing refused says «not watching right now» (never the claimed «started before» — before the first arm the cause is not known); a refusal is said while it stands and goes with its browser (stopped, started again)', { before: before.why, refused: refused.why, stopped: stopped.why, again: again.why, ready: ready.why, line: words.line });
    X.D.shutdown();
  }
  // the cancel names the site of the request it ended, even when the page's own end lands before the cancel's answer
  {
    const X = world2({ holders: 'human', print: false, store: STORE() });
    await X.opened();
    X.start(1, 'vercel.com'); await until2(() => released(X) > 0); await sleep2(10);
    X.world.hook = (args) => { if (args[1] === 'cancel') X.say({ ev: 'end', id: 1, outcome: 'cancelled', name: 'AbortError' }); return 1; };
    const cn = await X.D.cancelPasskey({ profileId: PID, browserKey: HK, ephemeral: false }, { by: 'user' });
    X.world.hook = null;
    ok(gateOf(cn.ok) && cn.n === 1 && cn.rpId === 'vercel.com' && verdictOf(/\(vercel\.com\)/.test(cn.text)),
      '⑨r4 the cancel names the site of the request it ended (read before its await — the page\'s own end can land first; r3\'s real-Chrome S11b said «this site»)', cn);
    X.D.shutdown();
  }
  // B-97ae (HIGH, the real-Chrome S11b red 6 in 10 on .390): THE KEPT PASSKEY LEAVES WITH ITS CEREMONY HOWEVER IT ENDS — here
  // the person's Cancel (cancelPasskey). The page reports its end through the hook too, but which lands first is Chrome's: the
  // cancel's ANSWER first (the red order: the watch marks the ceremony ended itself) or the page's report first (the green
  // order) — and a page whose report never comes. Every order, judged AT REST (below): the key really loaded, then the key
  // removed (removeCredential), UV off and the authenticator removed EXACTLY ONCE (the fake behaves as Chromium does: a second
  // remove of a gone authenticator is an error), nothing at all said, and never their NEXT sign-in's.
  // AT REST = the moment a person could look at the tab: every call the watch sent is answered and the watch has sent nothing for
  // 20 ms (≥ 5 turns of the loop). Never «wait until it is clean» — a clean-up behind a timer passes that (acceptance: a pkEnd
  // 50 ms late was green on every leg that waited); at rest it is still lent, red by what is on the tab.
  const lentOk = (r) => r.lent.auth && r.lent.keys.length === 1 && r.lent.uv && r.cn.ok && r.cn.n === 1 && r.after.rest && r.after.opening.every((l) => /no VibeSpace surfaces on this browser .* today's dialog road$/.test(l));
  const backOk = (r) => r.after.removedIds.filter((a) => a === r.auth1).length === 1 && r.after.keyRemoved.length === 1 && r.after.keyRemoved[0] === r.lent.keys[0] && r.after.uvOff === 1 && !r.after.keysOn1.length && !r.after.uvOn.includes(r.auth1) && !r.after.said.length;
  for (const order of ['answer-first', 'never-reported', 'report-first']) {
    const r = await cancelRun(order);
    ok(gateOf(lentOk(r)) && gateOf(backOk(r)) && !r.after.auth && !r.after.chromeAuths.length && !r.after.uvOn.length,
      `B-97ae the person's Cancel takes the lent passkey back in EVERY order — ${order}: at rest the key removed, UV off, the authenticator removed exactly once, nothing left on the tab, not one line said from the lend on`, r);
  }
  {
    const r = await cancelRun('answer-first', { next: true });
    ok(gateOf(lentOk(r)) && gateOf(backOk(r)) && !!r.auth2 && r.auth2 !== r.auth1 && r.after.removedIds.length === 1 && r.after.auth === r.auth2 && r.after.chromeAuths.join() === r.auth2 && r.after.keysOn2.length === 1 && r.after.uvOn.join() === r.auth2,
      'B-97ae … never their NEXT sign-in\'s: a sign-in started at once after the Cancel waits for the clean-up (the tab\'s drain), gets its own authenticator, key and UV and keeps them — only the cancelled one\'s go', r);
  }
  {
    const MUTP = mutantCopies('browser-passkey', REPO);
    const dsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const ONE_END = " rpId = rpId || rec.rpId; pkEnd(w, e, rec).catch(";
    // RED CONTROL: the Cancel no longer reaching the one end (the pkEnd it hands each ended ceremony removed) — the key stays
    const mut = MUTP.write('src/server/browser-dialogs.js', editAnchor(dsrc, ONE_END, " rpId = rpId || rec.rpId; void (w, e, rec, () => {}).catch?.(", "src/server/browser-dialogs.js"), 'b97ae-no-end');
    const r = await cancelRun('answer-first', { modPath: mut });
    ok(dsrc.split(ONE_END).length === 2 && gateOf(r.lent.auth) && r.after.removedIds.length === 0 && r.after.auth === r.auth1,
      'B-97ae RED CONTROL: a Cancel that marks the ceremony ended without the one end (05082bbd0\'s cancelPasskey) leaves the person\'s key lent on the tab — the order that was red on real Chrome', r);
    // TIMER CONTROL (acceptance): the one end reached, but 50 ms late — at rest the key, its UV and the authenticator are still on
    // the tab: the legs above are red by BEHAVIOUR on a delayed end, not by a text anchor
    const late = MUTP.write('src/server/browser-dialogs.js', editAnchor(dsrc, ONE_END, " rpId = rpId || rec.rpId; new Promise((go) => setTimeout(go, 50)).then(() => pkEnd(w, e, rec)).catch(", "src/server/browser-dialogs.js"), 'b97ae-late-end');
    for (const order of ['answer-first', 'never-reported']) {
      const t = await cancelRun(order, { modPath: late });
      ok(dsrc.split(ONE_END).length === 2 && gateOf(lentOk(t)) && !backOk(t) && t.after.auth === t.auth1 && t.after.keysOn1.length === 1 && verdictOf(t.after.uvOn.includes(t.auth1)),
        `B-97ae TIMER CONTROL: the one end reached 50 ms late — ${order}: at rest the key, its UV and the authenticator are still lent (the legs above red by behaviour)`, t);
    }
  }
  // THE HOLDER ROWS (found by r4's live ⑪ a2 / g on real Chrome): ONE production composer (browser-dialogs.holdersOfKeeper) gives
  // THEIR row once, flagged — the keeper's list carries it too (holderRows: `human: true`), and r2–r3's inline wiring copied it without
  // the flag, so their own browsing never got their watch. The wiring and test-browser-live build the watch's holdersOf WITH it (no copy).
  {
    const Dm = require(path.join(REPO, 'src/server/browser-dialogs.js')), BP = require(path.join(REPO, 'src/browser-profiles.js'));
    const HUK = 'hu-0000a4a4', CONV = 'bk-0000c4c4';
    const keeperW = (conv) => ({ list: () => ({ leases: BP.holderRows({ leases: conv ? [{ profileId: PID, browserKey: CONV, sessionId: 's-c' }] : [], profiles: [{ id: PID, label: 'Mine' }], browsers: {}, humans: [{ profileId: PID, browserKey: HUK, human: true, input: 'user' }] }) }), humanOf: () => ({ browserKey: HUK, input: 'user' }) });
    const compose = typeof Dm.holdersOfKeeper === 'function' ? Dm.holdersOfKeeper : null;
    const alone = compose ? compose(keeperW(false))(PID) : [], shared = compose ? compose(() => keeperW(true))(PID) : [];
    const listed = keeperW(false).list().leases.filter((l) => l.browserKey === HUK);
    // the REAL watch over the production composer's rows: their browsing alone ⇒ their watch; a conversation beside them ⇒ the agent's
    const modeWith = async (conv) => {
      const world = { sockets: 0, refuse: false, pending: [], print: false, H: {} }; const f = sock2(world);
      const Dw = Dm.create({ keeper: { profile: () => ({ id: PID, label: 'Mine' }), cdpEndpointFor: async () => ({ ok: true, url: 'ws://fake' }), onLease: () => () => {}, browserOf: () => ({ state: 'ready', launch: 'attach' }) }, WebSocketImpl: f.FakeWS, log: { warn() {}, log() {} }, now: () => 1_000_000, holdersOf: compose ? compose(keeperW(conv)) : () => [], leaseCountOf: () => 1, tabsOf: () => ['T1'], rearmMs: 20 });
      await Dw.arm(PID, { by: 'person' }); await until2(() => Dw._watches.get(PID) && Dw._watches.get(PID).state === 'open');
      const m = (Dw._watches.get(PID) || {}).mode; Dw.shutdown(); return m;
    };
    const mode = await modeWith(false), modeShared = await modeWith(true);
    const wsrc = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8'), lsrc = fs.readFileSync(path.join(REPO, 'scripts/test-browser-live.mjs'), 'utf8');
    const wired = /const holdersOf = require\('\.\/browser-dialogs'\)\.holdersOfKeeper\(\(\) => browserKeeper\);/.test(wsrc) && /browser-dialogs'\)\.create\(\{\s*keeper: browserKeeper, holdersOf,/.test(wsrc), live = /const holdersOf = D11\.holdersOfKeeper\(kk\);/.test(lsrc);
    const copies = [wsrc, lsrc].filter((t) => /holdersOf = \(profileId\) =>/.test(t)).length;
    ok(!!compose && listed.length === 1 && listed[0].human === true && alone.filter((h) => h.browserKey === HUK).length === 1 && gateOf(alone.every((h) => h.human)) && alone[0].input === 'user' && shared.filter((h) => !h.human).map((h) => h.browserKey).join() === CONV && mode === 'person' && modeShared === 'agent' && gateOf(wired) && gateOf(live) && copies === 0,
      '⑨r4 THE HOLDER ROWS (live ⑪ a2 / g, real Chrome): ONE production composer (browser-dialogs holdersOfKeeper) gives THEIR row once, flagged — the keeper\'s list carries it too (`human: true`) and r2–r3\'s inline wiring copied it without the flag, so their own browsing never got their watch; over the composer\'s rows their browsing alone ⇒ the person\'s watch, a conversation beside them ⇒ the agent\'s; the wiring and test-browser-live build the watch\'s holdersOf WITH it (no copy left)', { compose: !!compose, listed: listed.length, alone, shared, mode, modeShared, wired, live, copies });
  }
  // ⑨r5 — acceptance r4 of lane passkey-browse-yourself (772222399): every leg below is RED on 772222399 by name
  console.log('⑨r5 acceptance r4: the once-authenticator leaves with its ceremony however it ends (navigation, the gate race, the belt); an autofill that starts while their modal is held ends at its release; the gave-up line goes with its browser');
  // MAJOR 1, path 1: their vault sign-in's document goes (a navigation) while it is in flight — no end will reach pkEnd
  for (const how of ['Runtime.executionContextDestroyed', 'Runtime.executionContextsCleared']) {
    const X = world2({ holders: 'human', store: VAULT5(), print: false });
    await X.opened();
    X.start(1, 'vercel.com'); await until2(() => released(X) > 0);
    const paired = { auth: X.calls('WebAuthn.addVirtualAuthenticator').length, added: X.calls('WebAuthn.addCredential').length, on: authOf5(X) };
    const dis0 = X.calls('WebAuthn.disable').length;
    X.f.push({ method: how, sessionId: 'S-T1', params: how === 'Runtime.executionContextDestroyed' ? { executionContextId: 7 } : {} });
    await until2(() => X.calls('WebAuthn.removeVirtualAuthenticator').length > 0 && X.calls('WebAuthn.disable').length > dis0, 300);
    const rec1 = X.w().targets.get('T1').pk.records.find((r) => r.n === 1) || {};
    const nav = { removed: X.calls('WebAuthn.removeVirtualAuthenticator').length, disabled: X.calls('WebAuthn.disable').length - dis0, auth: authOf5(X), outcome: rec1.outcome };
    X.end(1); await sleep2(5); // the end of a document that went: dropped (its record is no longer pending)
    // their NEXT sign-in, a site with no vault key (their phone / their platform passkey): Chrome's own window, no authenticator on the tab
    const r0 = released(X);
    X.start(2, 'github.com'); await until2(() => released(X) > r0);
    const next = { auth: authOf5(X), paired: X.calls('WebAuthn.addVirtualAuthenticator').length, removed: X.calls('WebAuthn.removeVirtualAuthenticator').length, released: released(X) - r0 };
    ok(paired.auth === 1 && paired.added === 1 && !!paired.on && nav.outcome === 'aborted-by-page' && nav.removed === 1 && nav.disabled >= 1 && nav.auth === null && next.auth === null && next.paired === 1 && next.removed === 1 && next.released === 1,
      `⑨r5 MAJOR 1 (a navigation, ${how.split('.')[1]}): their vault sign-in's document goes while it is in flight — the once-authenticator and the key loaded in it leave WITH it (no end will reach pkEnd: the record is already over); their next sign-in on a site with no vault key meets no virtual authenticator (Chrome's own window, their phone / their own passkeys)`, { paired, nav, next });
    X.D.shutdown();
  }
  // MAJOR 1, path 2: the gate race — their request ends while the gate is still pairing its authenticator
  {
    const X = world2({ holders: 'human', store: VAULT5(), print: false });
    await X.opened();
    X.start(1, 'vercel.com'); X.say({ ev: 'end', id: 1, outcome: 'aborted-by-page', name: 'AbortError' }); // the end lands before pairAuthenticator's first answer
    await until2(() => X.calls('WebAuthn.addVirtualAuthenticator').length > 0, 500); await until2(() => X.calls('WebAuthn.removeVirtualAuthenticator').length > 0, 300); await sleep2(15);
    const race = { add: X.calls('WebAuthn.addVirtualAuthenticator').length, addCred: X.calls('WebAuthn.addCredential').length, removed: X.calls('WebAuthn.removeVirtualAuthenticator').length, auth: authOf5(X), released: released(X), outcome: (X.w().targets.get('T1').pk.records.find((r) => r.n === 1) || {}).outcome };
    ok(race.outcome === 'aborted-by-page' && race.add === 1 && race.addCred === 0 && race.removed === 1 && race.auth === null && race.released === 0,
      '⑨r5 MAJOR 1 (the gate race): an end that lands while the gate is still pairing their authenticator (pkEnd found none to clear) — the gate sees its record already over: the authenticator goes at once, no vault key is loaded into it, nothing is released', race);
    X.D.shutdown();
  }
  // MINOR 2: an autofill request that STARTS while their modal one is HELD (the watch's verdict pending) — the modal's RELEASE ends it
  {
    const settle5 = (pr) => { const o = { v: null }; pr.then(() => { o.v = 'ok'; }, (e) => { o.v = e.name; }); return o; };
    const starts = (r) => r.sent.filter((x) => x.ev === 'start');
    const endOf = (r, id) => r.sent.find((x) => x.ev === 'end' && x.id === id) || null;
    const run = async (verdict) => {
      const r = hookRealm('github.com', { one: true });
      const m = settle5(r.nav.get({ publicKey: { challenge: 1, rpId: 'github.com' } })); await tick(); // their sign-in: held (a card, their policy)
      const a = settle5(r.nav.get({ mediation: 'conditional', publicKey: { challenge: 1, rpId: 'github.com' } })); await tick(); // the page's autofill starts beside it
      const [sm, sa] = starts(r);
      r.ctl('pass', sa && sa.id); await tick(); // their autofill is handed to Chrome as is
      const inChrome = r.calls.length;
      r.ctl(verdict, sm && sm.id); await tick(); await tick();
      return { modal: m.v, auto: a.v, autoEnd: endOf(r, sa && sa.id), modalEnd: endOf(r, sm && sm.id), inChrome, natives: r.calls.length, refused: r.busyRefused.length, last: r.calls.length ? (r.calls[r.calls.length - 1].opts.mediation || 'modal') : null };
    };
    const R = await run('release'), F = await run('refuse');
    ok(R.inChrome === 1 && R.auto === 'AbortError' && !!R.autoEnd && R.autoEnd.outcome === 'aborted-by-page' && R.modal === null && R.natives === 2 && R.last === 'modal' && R.refused === 0
      && F.modal === 'NotAllowedError' && !!F.modalEnd && F.modalEnd.outcome === 'refused' && F.auto === null && !F.autoEnd && F.natives === 1 && F.refused === 0,
      '⑨r5 minor 2: an autofill request that STARTS while their modal one is held (passed to Chrome meanwhile) is ended when the modal is RELEASED — the page\'s autofill rejects AbortError, their sign-in reaches Chrome after it (2 natives, never OperationError); CONTROL: a modal the watch refuses ends nothing (the autofill stays open in Chrome — only a request that goes to Chrome ends it)', { R, F });
  }
  // the refuted finding's one-liner: the given-up socket's line goes with its browser (stopped / started again), as a refusal does
  for (const kind of ['browser-ready', 'browser-stopped']) {
    const X = world2({ holders: 'human', print: false, rearmMs: 1 });
    await X.opened();
    X.world.refuse = true;
    try { X.f.sock().h.close(); } catch { /* */ }
    const pkNow = () => X.D.factFor({ profileId: PID, browserKey: HK, consume: false }).passkey || {};
    await until2(() => pkNow().why === 'gave-up', 1500);
    const gave = pkNow().why;
    X.world.H.human = false; await X.lease({ kind, profileId: PID }); await sleep2(10);
    const after = pkNow();
    ok(gave === 'gave-up' && after.why === 'not-watched' && after.text === PK.NOT_WATCHED_TEXT,
      `⑨r5 the given-up socket's line goes with its browser (${kind}) — «not watching right now», never «stopped retrying» of a browser that is not the one that refused`, { gave, after: after.why });
    X.D.shutdown();
  }
  // ⑨r6 — acceptance r5 of lane passkey-browse-yourself (76fabe39f): every leg below is RED on 76fabe39f by name
  // ⑩–⑩d MOVED VERBATIM from test-browser-passkey (主开发 r9524: its row stood at 9.9 s against the 10 s bound) — the read-back family,
  // beside the law's ⑪ and ⑫ that judge the same roads on a tab a person holds
  // ⑩ B-8b15 stage 1 (主开发 r9026 / r9031 (b)): THE AGENT's SIGN-IN JUDGES BY THE READ-BACK, never by an id that may be dead. The agent's
  // authenticator (a sign-in in flight, its key loaded) is taken by a second session's detach — Chromium drops the tab's whole
  // environment (box row 2575, its words); the NEXT sign-in on the tab finds the dead id: the gate reads it back, pairs again (no UI),
  // loads back what the first had loaded, then the key for the second — said once with the tab. RED: a copy without the gate's
  // read-back loads into the dead id and pairs nothing. r9271 / r9274: on the AGENT's tab — on a tab a person holds the sign-in reads
  // nothing back and pairs nothing (stage 1 paired the person's once-authenticator again here; the law's legs: test-browser-passkey-cleanup)
  {
    const gateLeg = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.chrome.envWords = true; X.world.rtt = 1;
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5);
      X.start(1, 'vercel.com'); await until2(() => released(X) > 0);
      const on1 = authOf5(X), c = X.world.chrome;
      c.env = false; c.auths.clear(); c.creds.clear(); c.uv.clear(); // a second session attached the tab and detached (the box's step)
      X.start(2, 'vercel.com'); await until2(() => released(X) > 1, 1500);
      const on2 = authOf5(X);
      const out = { on1, on2, alive: !!on2 && c.auths.has(on2), env: c.env, creds: on2 ? [...(c.creds.get(on2) || [])].map((x) => String(x).replace(/=+$/, '')) : [], loaded2: rec6(X, 2).loaded || null, released: released(X), said: X.world.said.filter((l) => /the passkey authenticator of tab T1 was gone at a sign-in — paired again, 1 key\(s\) of a sign-in in flight loaded back/.test(l)).length, ui: X.calls('WebAuthn.enable', (m) => m.params && m.params.enableUI === true).length };
      X.D.shutdown();
      return out;
    };
    const g = await gateLeg(null);
    ok(!!g.on1 && !!g.on2 && g.on2 !== g.on1 && g.alive && g.env && JSON.stringify(g.creds) === '["Kvault005"]' && JSON.stringify(g.loaded2) === '["Kvault005"]' && g.released >= 2 && g.said === 1 && g.ui === 0,
      '⑩ B-8b15 stage 1 (r9031 (b)): the agent\'s authenticator taken by a second session\'s detach — the NEXT sign-in on the tab reads it back, pairs again (no UI), loads back the key the first had loaded and the second\'s own, said once with the tab', g);
    const dsrc10 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const noRead = mutantCopies('browser-passkey-b8b15', REPO).write('src/server/browser-dialogs.js', anchored(dsrc10, "      if (!person && e.pk.auth && !personTab(w, e) && (await pkReadBack(w, e)) === 'lost') await pkReviveNow(w, e, 'at a sign-in');", '      if (false) await pkReviveNow(w, e, \'at a sign-in\');', 'stage 1: the gate without its read-back'), 'b8b15-gate-no-read-back');
    const red = await gateLeg(noRead);
    ok(red.on2 === red.on1 && !red.alive && red.said === 0,
      '⑩ RED «the gate judges by the id»: a copy without the read-back keeps the dead id — the second sign-in loads into nothing and nothing is paired', red);
  }
  // ⑩b B-8b15 stage 1 (主开发 r9092 (2)): THE PAIRING LOOKS AGAIN BEFORE IT WRITES. An agent's tab lost its authenticator; the belt
  // (the verb's arm) pairs it again — and a TAKE-OVER lands between the pairing's two asks (WebAuthn.enable answered, the
  // addVirtualAuthenticator still out): toPerson took the authenticator away and the watch is the person's now. The new authenticator
  // is taken away again and nothing is written: a person's watch never holds an empty one with no prompt. RED: the copy without the look.
  {
    const takeOver = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.chrome.envWords = true; X.world.rtt = 1;
      await X.D.arm(PID); await until2(() => !!authOf5(X), 2000);
      const on1 = authOf5(X), c = X.world.chrome;
      c.env = false; c.auths.clear(); c.creds.clear(); c.uv.clear();   // a second session's detach (the box's step)
      X.world.hold = new Set(['WebAuthn.addVirtualAuthenticator']); X.world.held = [];
      const armed = X.D.arm(PID, { target: { profileId: PID, browserKey: CK } });
      await until2(() => X.world.held.length > 0, 2000);
      const w = X.w(), e = w.targets.get('T1'); w.mode = 'person'; e.pk.auth = null;   // the take-over between the two asks (what toPerson does)
      X.world.hold = null; for (const a of X.world.held.splice(0)) a();
      await armed; await sleep2(20);
      const added = X.calls('WebAuthn.addVirtualAuthenticator').length, removed = X.calls('WebAuthn.removeVirtualAuthenticator').map((m) => m.params.authenticatorId);
      const out = { on1, auth: e.pk.auth, held: c.auths.size, removedLast: removed[removed.length - 1] || null, added };
      X.D.shutdown();
      return out;
    };
    const tk = await takeOver(null);
    ok(!!tk.on1 && tk.auth === null && tk.held === 0 && !!tk.removedLast && tk.removedLast !== tk.on1,
      '⑩b (r9092 (2)) a take-over between the pairing\'s two asks: the new authenticator is taken away again and nothing is written — the person\'s watch holds none', tk);
    const dsrc10b = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const noLook = mutantCopies('browser-passkey-b8b15-look', REPO).write('src/server/browser-dialogs.js', anchored(dsrc10b, "    if (id && (w.state !== 'open' || e.sid !== sid0 || e.pk.auth !== dead || (personTab(w, e) && !once0))) {", '    if (false) {', 'stage 1: the pairing that never looks again'), 'b8b15-no-look');
    const red = await takeOver(noLook);
    ok(!!red.auth && red.held === 1, '⑩b RED «the pairing never looks again»: the take-over\'s person watch is left holding an empty authenticator', red);
  }
  // ⑩c B-8b15 stage 2 (the stage-1 cure round's point, 主开发 r9176): THE NULL-ID ROAD LOOKS AGAIN TOO. An agent's tab lost its
  // authenticator; the belt pairs it again, and while the pairing's addVirtualAuthenticator is out the tab's SESSION IS REPLACED (the old
  // detached, the new attach paired its own: C) — then the add answers with no id. What the new attach paired is kept: nothing is
  // written over it. RED: the copy whose null-id road never looks.
  {
    const nullRoad = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.chrome.envWords = true; X.world.rtt = 1;
      await X.D.arm(PID); await until2(() => !!authOf5(X), 2000);
      const c = X.world.chrome;
      c.env = false; c.auths.clear(); c.creds.clear(); c.uv.clear();   // a second session's detach (the box's step)
      X.world.hold = new Set(['WebAuthn.addVirtualAuthenticator']); X.world.held = [];
      X.world.fail = new Map([['WebAuthn.addVirtualAuthenticator', 'a stand-in refusal of the add']]);
      const armed = X.D.arm(PID, { target: { profileId: PID, browserKey: CK } });
      await until2(() => X.world.held.length > 0, 2000);
      const w = X.w(), e = w.targets.get('T1'); e.sid = 'S-T1-again'; e.pk.auth = 'auth-C';   // the session replaced; its new attach paired C
      X.world.hold = null; for (const a of X.world.held.splice(0)) a();
      await armed; await sleep2(20);
      const out = { auth: e.pk.auth };
      X.world.fail = null; X.D.shutdown();
      return out;
    };
    const nr = await nullRoad(null);
    ok(nr.auth === 'auth-C', '⑩c (the round, r9176) the null-id road looks again: a session replaced while the pairing\'s add was out keeps the authenticator its new attach paired — nothing is written over it', nr);
    const dsrc10c = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const noLookNull = mutantCopies('browser-passkey-b8b15-null-look', REPO).write('src/server/browser-dialogs.js', anchored(dsrc10c, "    if (!id && (w.state !== 'open' || e.sid !== sid0 || e.pk.auth !== dead)) return false;\n", '', 'stage 2: the null-id road that never looks'), 'null-look');
    const rn = await nullRoad(noLookNull);
    ok(rn.auth === null, '⑩c RED «the null-id road never looks»: the replaced session\'s authenticator is forgotten (null written over it), and the next gate would pair a second one beside it', rn);
  }
  // ⑩d B-8b15 stage 2 (the round's point, r9176): A LOAD BACK THE STORE REFUSES IS SAID THE GATE's WAY. The agent's sign-in in flight has
  // its key loaded; the authenticator is taken; the next sign-in's read-back pairs again and loads back — and the key file now cannot open
  // the store: the revive calls the gate's own refusal (pkKeyRefused: its words on THAT sign-in's record, the line, the For-you notice),
  // never a log line alone. RED: the stage 1 form (a log line, nothing on the record). The pick form (r9271 / r9274, as ⑩): on the AGENT's
  // tab — stage 2 built it on the person's watch, where the law now reads nothing back (the run of one at be8a29f0d: keyWords null)
  {
    const refusedBack = async (modPath) => {
      const S5 = VAULT5();
      const X = world2({ holders: 'agent', store: S5, print: false, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.chrome.envWords = true; X.world.rtt = 1;
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5);
      X.start(1, 'vercel.com'); await until2(() => released(X) > 0);
      const c = X.world.chrome;
      c.env = false; c.auths.clear(); c.creds.clear(); c.uv.clear();   // a second session's detach
      S5.cipher.open = () => ({ ok: false, code: 'key-unreadable', file: 'browser-passkeys.key', words: 'browser-passkeys.key cannot be read' });   // the key-file law's own refusal shape (browser-passkey-store.js keyRefusal)   // the key file can no longer open the store
      X.start(2, 'vercel.com'); await until2(() => released(X) > 1, 1500);
      const out = { keyWords1: rec6(X, 1).keyWords || null, said: X.world.said.filter((l) => /the passkey store is locked/.test(l)).length };
      X.D.shutdown();
      return out;
    };
    const rb = await refusedBack(null);
    ok(rb.keyWords1 === 'browser-passkeys.key cannot be read' && rb.said >= 1, '⑩d (the round, r9176) a load back the store refuses is said the gate\'s way: the sign-in in flight carries the refusal\'s own words on its record, and the line «the passkey store is locked» is said', rb);
    const dsrc10d = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const logOnly = mutantCopies('browser-passkey-b8b15-log-only', REPO).write('src/server/browser-dialogs.js', anchored(dsrc10d, '        if (refused) { pkKeyRefused(w, rec, refused); continue; }\n', "        if (refused) { say('pk-open:x', 'a stored passkey was not loaded back'); continue; }\n", 'stage 1: the refusal in the log alone'), 'log-only');
    const rl = await refusedBack(logOnly);
    ok(rl.keyWords1 === null, '⑩d RED «the refusal in the log alone»: the sign-in in flight carries nothing of it', rl);
  }
  // ⑪ r9271 / r9274 (主开发's law): ON A TAB A PERSON HOLDS NOTHING OF THE PRODUCT EVER PAIRS, READS BACK INTO A PAIRING OR ANSWERS A
  // CEREMONY. THE SCENE of box rows 2617 (test-browser-x-picture ⑥ «THE RAW FALLBACK») and 2618 (test-browser-human-ui (a2)): a
  // conversation holds the profile (the watch is the AGENT's) and the person browses it themselves — T1 their own tab (Browse yourself
  // names it), T2 the conversation's (its lease names it). Each road read on the person's tab: nothing of WebAuthn there (no read back,
  // no pairing). Its RED: a copy without that road's look reads back (or pairs) on the person's tab — the candidate 55dac7d18's ways.
  {
    const dsL = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const ML = mutantCopies('browser-passkey-person-law', REPO);
    const redL = (anchor, to, tag) => ML.write('src/server/browser-dialogs.js', anchored(dsL, anchor, to, tag), tag);
    const redLA = (anchor, to, tag) => ML.write('src/server/browser-dialogs.js', anchored(noAct(dsL), anchor, to, tag), tag + '-noact');   // a red of a form before r9709
    // r9638 (4): pkPersonFree's two lines — the person's own sign-in, and the AGENT's let go on a tab named the person's (its own once-mark)
    const AGENT_W = /an agent's sign-in on a tab the person now browses themselves was let go/, PERSON_W = /was taken away before their sign-in/;
    const wordsOf = (X) => ({ agentWords: X.world.said.filter((l) => AGENT_W.test(l)).length, personWords: X.world.said.filter((l) => PERSON_W.test(l)).length });
    const LOOK1 = "      if (!person && personTab(w, e)) { if (await pkPersonFree(w, e, { agent: true })) { back(); e.pk.holds.delete(rec); rec.createdBy = null; rec.loaded = rec.uvSet = null; return pkCtl(w, e, rec, 'release'); } why = stands(); if (why) return outranked(why); pkSpend(taken); return pkCtl(w, e, rec, 'release'); } // r9638 (1)";   // r9638 (1) / r9709: the look at the release (its anchor)
    const onL = (X, sid, method = null) => X.f.log.filter((m) => m.sessionId === sid && (method ? m.method === method : /^WebAuthn\./.test(m.method))).length;
    const authL = (X, tid = 'T1') => { const e = X.w() && X.w().targets.get(tid); return (e && e.pk.auth) || null; };
    /** the agent's watch over T1 + T2; `named` = T1 is the person's from the start (else the leg names it later: the arm's race) */
    const sceneL = async (modPath, { named = true, both = false, store = null } = {}) => {
      const names = { [HK]: named ? ['T1'] : [], [CK]: both ? ['T1', 'T2'] : ['T2'] };
      const X = world2({ holders: 'both', store: store || lentStore(), print: false, two: true, names, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6();
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      await until2(() => !!authL(X, 'T2'), 500); await sleep2(5);
      return { X, names, A1: authL(X, 'T1'), A2: authL(X, 'T2'), n0: X.f.log.length };
    };
    const after = (X, n0, sid, method = null) => X.f.log.slice(n0).filter((m) => m.sessionId === sid && (method ? m.method === method : /^WebAuthn\./.test(m.method))).length;
    // (1) THE ARM (human-ui (a2): the person's own tab carries nothing of the product before their page asks)
    const arm = async (modPath) => { const S = await sceneL(modPath); const out = { mode: S.X.w().mode, t1: onL(S.X, 'S-T1'), t2: onL(S.X, 'S-T2', 'WebAuthn.addVirtualAuthenticator'), A1: S.A1 }; S.X.D.shutdown(); return out; };
    const a = await arm(null);
    ok(a.mode === 'agent' && a.t1 === 0 && !a.A1 && a.t2 === 1, '⑪ (r9274) THE ARM on an agent\'s watch: the person\'s own tab (T1) gets nothing of WebAuthn — the conversation\'s tab (T2) its empty authenticator', a);
    const aRed = await arm(redLA("    if (e.pk.armed && pks && w.mode !== 'person' && !personTab(w, e)) e.pk.auth = await pairAuthenticator(w, e, sid);", "    if (e.pk.armed && pks && w.mode !== 'person') e.pk.auth = await pairAuthenticator(w, e, sid);", 'law-arm-by-mode'));
    ok(aRed.t1 >= 2 && !!aRed.A1, '⑪ RED «the arm by the watch\'s mode» (the release\'s and the candidate\'s): the person\'s own tab gets the agent\'s empty authenticator', aRed);
    // (2) THE PERSON's CEREMONY after the arm's race (human-ui (a2): the person's page waits — Chrome's own window, the banner): T1 paired before
    // the keeper named it the person's; their sign-in takes it away INSIDE the drain (remove, disable) BEFORE the release; nothing paired
    const race = async (modPath) => {
      const S = await sceneL(modPath, { named: false }), X = S.X;
      S.names[HK] = ['T1'];
      const n0 = X.f.log.length;
      X.start(1, 'example.test'); await until2(() => released(X) > 0, 1000); await sleep2(5);
      const log = X.f.log.slice(n0), idx = (f) => log.findIndex(f);
      const rm = idx((m) => m.sessionId === 'S-T1' && m.method === 'WebAuthn.removeVirtualAuthenticator'), dis = idx((m) => m.sessionId === 'S-T1' && m.method === 'WebAuthn.disable'), rel = idx((m) => m.method === 'Runtime.callFunctionOn' && verbOf(m) === 'release');
      const out = { A1: S.A1, rm, dis, rel, alive: !!S.A1 && X.world.chrome.auths.has(S.A1), auth: authL(X), adds: after(X, n0, 'S-T1', 'WebAuthn.addVirtualAuthenticator'), by: rec6(X, 1).by || null, ...wordsOf(X) };
      X.D.shutdown(); return out;
    };
    const r2 = await race(null);
    ok(!!r2.A1 && r2.rm >= 0 && r2.dis > r2.rm && r2.rel > r2.dis && !r2.alive && !r2.auth && r2.adds === 0 && r2.by === 'human' && r2.personWords === 1 && r2.agentWords === 0, '⑪ (r9274) the PERSON\'s sign-in on their own tab that the arm paired before the keeper named it: the authenticator taken away inside the drain (remove, then disable) BEFORE the release — Chrome\'s own window answers it, nothing paired; the journal speaks of the person\'s sign-in (r9638 (4))', r2);
    // r9638 (3): the start gate's read of the holder ALONE taken out, both later looks kept: the last look still frees the tab before the
    // release, so what is left of the mistake is the judgment itself — the person's own sign-in judged the AGENT's (never the person's road)
    const r2c = await race(redL('    const person = personTab(w, e); //', "    const person = w.mode === 'person'; //", 'law-gate-start-by-mode'));
    ok(r2c.by === 'agent' && r2c.agentWords >= 1 && r2c.personWords === 0, '⑪ RED «the start gate by the watch\'s mode», the later looks kept (r9638 (3)): the person\'s own sign-in judged the agent\'s («agent», said in the agent\'s words) — the green above reads «human» and the person\'s road', r2c);
    // r9524 (b): the candidate's gate had no last look before the load either — its copy is both (the last look alone would catch the mode's
    // mistake at the load: defense in depth, judged by ⑪ (11)); r9638: nor the look at the release — its copy is all three (judged by ⑪ (12))
    const r2a = await race(ML.write('src/server/browser-dialogs.js', anchored(anchored(anchored(dsL, "    const person = personTab(w, e); //", "    const person = w.mode === 'person'; //", 'law-gate-by-mode'), "      if (!person && personTab(w, e)) { back(); await pkPersonFree(w, e, { agent: true }); return pkCtl(w, e, rec, 'release'); } // r9524 (b): THE LAST LOOK BEFORE THE LOAD", '      // (no last look: the candidate\'s)', 'law-gate-by-mode-no-last'), LOOK1, '      // (no look at the release: the candidate\'s)', 'law-gate-by-mode-no-release-look'), 'law-gate-by-mode'));
    ok(r2a.rel >= 0 && (r2a.rm < 0 || r2a.rm > r2a.rel) && r2a.alive, '⑪ RED «the gate by the watch\'s mode» (the candidate\'s): the person\'s ceremony is released into the agent\'s live empty authenticator (Chrome refuses it at once: row 2618\'s «never pending»)', r2a);
    const r2b = await race(redL("    if (person && e.pk.auth && !e.pk.once) { if (!h.stop) h.stop = pkHold(w, e, rec); await pkDrain(w, e, () => pkPersonFree(w, e)); if (rec.outcome !== 'pending') return; }", '    if (false) { /* (no take-away) */ }', 'law-no-take-away'));
    ok(r2b.rel >= 0 && r2b.rm < 0 && r2b.alive, '⑪ RED «no take-away»: the person\'s road, but the arm\'s empty authenticator still there when the ceremony is released', r2b);
    // (3) THE SIGN-IN's READ-BACK (x-picture ⑥: the arm's authenticator dropped by a product socket before their sign-in — row 2617's road):
    // nothing read back on T1, nothing paired — Chrome's own window
    const dropped = async (modPath) => {
      const S = await sceneL(modPath, { named: false }), X = S.X;
      S.names[HK] = ['T1']; X.world.chrome.auths.delete(S.A1);   // a session of the product detached from T1: its authenticator gone
      const n0 = X.f.log.length;
      X.start(1, 'example.test'); await until2(() => released(X) > 0, 1000); await sleep2(5);
      const out = { A1: S.A1, reads: after(X, n0, 'S-T1', 'WebAuthn.getCredentials'), adds: after(X, n0, 'S-T1', 'WebAuthn.addVirtualAuthenticator'), released: released(X), auth: authL(X), said: X.world.said.filter((l) => /was gone at a sign-in — paired again/.test(l)).length };
      X.D.shutdown(); return out;
    };
    const r3 = await dropped(null);
    ok(!!r3.A1 && r3.reads === 0 && r3.adds === 0 && r3.released === 1 && !r3.auth && r3.said === 0, '⑪ (r9274) THE SIGN-IN\'s READ-BACK on the person\'s own tab whose authenticator a product socket took: nothing read back, nothing paired — Chrome\'s own window answers it', r3);
    // r9638 (2): the candidate's read-back had no holder in its condition either (that read alone now keeps the mode's mistake from reading
    // back: defense in depth, judged by ⑪ (13)) — its copy is both
    const r3a = await dropped(ML.write('src/server/browser-dialogs.js', anchored(anchored(noAct(dsL), "    const person = personTab(w, e); //", "    const person = w.mode === 'person'; //", 'law-gate-by-mode-2'), "      if (!person && e.pk.auth && !personTab(w, e) && (await pkReadBack(w, e)) === 'lost')", "      if (!person && e.pk.auth && (await pkReadBack(w, e)) === 'lost')", 'law-gate-by-mode-2-no-holder'), 'law-gate-by-mode-2'));
    ok(r3a.reads >= 1 && r3a.adds >= 1, '⑪ RED «the gate by the watch\'s mode» (row 2617\'s road at the candidate): the sign-in reads T1 back and pairs a fresh empty authenticator there', r3a);
    // the person's own watch: their ONCE-authenticator (a vault key they chose, in flight) taken by a detach — the next sign-in reads
    // nothing back and pairs nothing (stage 1 paired it again: withdrawn by the law)
    const onceLeg = async (modPath) => {
      const X = world2({ holders: 'human', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      await X.opened(); X.world.chrome = chrome6();
      X.start(1, 'vercel.com'); await until2(() => released(X) > 0);
      const on1 = authL(X); X.world.chrome.env = false; X.world.chrome.auths.clear(); X.world.chrome.creds.clear();
      const n0 = X.f.log.length;
      X.start(2, 'vercel.com'); await until2(() => released(X) > 1, 1500); await sleep2(5);
      const out = { on1, once: !!X.w().targets.get('T1').pk.once, reads: after(X, n0, 'S-T1', 'WebAuthn.getCredentials'), adds: after(X, n0, 'S-T1', 'WebAuthn.addVirtualAuthenticator'), released: released(X) };
      X.D.shutdown(); return out;
    };
    const o = await onceLeg(null);
    ok(!!o.on1 && o.reads === 0 && o.adds === 0 && o.released === 2, '⑪ (r9274) the person\'s watch: their once-authenticator taken by a detach — the next sign-in reads nothing back and pairs nothing', o);
    const oRed = await onceLeg(redL("      if (!person && e.pk.auth && !personTab(w, e) && (await pkReadBack(w, e)) === 'lost') await pkReviveNow(w, e, 'at a sign-in');", "      if (e.pk.auth && (await pkReadBack(w, e)) === 'lost') await pkReviveNow(w, e, 'at a sign-in');", 'law-read-back-anywhere'));
    ok(oRed.reads >= 1 && oRed.adds >= 1, '⑪ RED «the read-back on every tab» (stage 1\'s line): the person\'s tab read back and paired again', oRed);
    // (4) THE BELT (an agent verb while the person browses; T1 inside the verb's scope — both rows name it): T1 read nothing, T2 read
    const belt = async (modPath) => {
      const S = await sceneL(modPath, { named: false, both: true }), X = S.X;
      S.names[HK] = ['T1']; X.world.chrome.auths.delete(S.A1);
      const n0 = X.f.log.length;
      await X.D.arm(PID, { target: { profileId: PID, browserKey: CK } }); await sleep2(5);
      const out = { A1: S.A1, t1: after(X, n0, 'S-T1'), t2reads: after(X, n0, 'S-T2', 'WebAuthn.getCredentials') };
      X.D.shutdown(); return out;
    };
    const b = await belt(null);
    ok(!!b.A1 && b.t1 === 0 && b.t2reads >= 1, '⑪ (r9274) THE BELT: an agent\'s verb reads its own tab (T2) back and the person\'s tab (T1, in its scope) not at all', b);
    const bRed = await belt(redL('    const own = tabs.filter((e) => !personTab(w, e));', '    const own = tabs;', 'law-belt-every-tab'));
    ok(bRed.t1 >= 1, '⑪ RED «the belt over every tab of the verb»: the person\'s tab read back', bRed);
    // (5) THE DOOR (a product socket on the person's tab closed: x-picture's live view, human-ui's window): nothing read back on T1
    const door = async (modPath, { racing = false } = {}) => {
      const S = await sceneL(modPath, { named: false }), X = S.X;
      if (!racing) S.names[HK] = ['T1'];
      X.world.chrome.auths.delete(S.A1);
      const n0 = X.f.log.length;
      let held = null;
      if (racing) { X.world.hold = new Set(['WebAuthn.getCredentials']); X.world.held = []; }
      const p = X.D.tabLetGo(PID, 'T1', 'a cover read');
      if (racing) { held = await until2(() => X.world.held.length === 1, 500); S.names[HK] = ['T1']; free7(X); }   // (6) THE RACE: named the person's while the door's read is out
      const paired = await p; await sleep2(5);
      const out = { A1: S.A1, held, paired, reads: after(X, n0, 'S-T1', 'WebAuthn.getCredentials'), adds: after(X, n0, 'S-T1', 'WebAuthn.addVirtualAuthenticator') };
      X.D.shutdown(); return out;
    };
    const d = await door(null);
    ok(!!d.A1 && d.paired === false && d.reads === 0 && d.adds === 0, '⑪ (r9274) THE DOOR after a product socket on the person\'s own tab: nothing read back, nothing paired', d);
    const dRed = await door(redL('    if (personTab(w, e)) return false; // r9271 / r9274: a tab a person holds — the door reads nothing back there', '    // (no look)', 'law-door-every-tab'));
    ok(dRed.reads >= 1, '⑪ RED «the door on every tab»: the person\'s tab read back', dRed);
    // (6) THE RACE (r9274 (1)): the keeper names T1 the person's while the door's read is out — the revive looks again inside the drain
    const rc = await door(null, { racing: true });
    ok(!!rc.A1 && rc.held && rc.reads === 1 && rc.adds === 0 && rc.paired === false, '⑪ (r9274) THE RACE: T1 named the person\'s while the door\'s read was out — the revive looks again inside the drain: nothing read more, nothing paired', rc);
    const rcRed = await door(redLA("  const pkRevive = (w, e, why) => pkDrain(w, e, async () => (personTab(w, e) ? false : (await pkReadBack(w, e)) === 'lost' ? pkReviveNow(w, e, why) : false));", "  const pkRevive = (w, e, why) => pkDrain(w, e, async () => ((await pkReadBack(w, e)) === 'lost' ? pkReviveNow(w, e, why) : false));", 'law-revive-no-look'), { racing: true });
    ok(rcRed.held && rcRed.adds >= 1, '⑪ RED «the revive that never looks again» (stage 1\'s): the person\'s tab paired', rcRed);
    // (7) THE HAND-BACK TO THE AGENT (toAgent): the person's watch, then a conversation takes the browser — T1 (theirs) nothing, T2 paired
    const back = async (modPath) => {
      const X = world2({ holders: 'human', store: lentStore(), print: false, two: true, names: { [HK]: ['T1'], [CK]: ['T2'] }, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); await X.opened();
      const n0 = X.f.log.length;
      X.world.H.agent = true; await X.lease({ kind: 'attach', browserKey: CK, profileId: PID, sessionId: 's-c' }); await until2(() => X.w().mode === 'agent' && !!authL(X, 'T2'), 500);
      const out = { mode: X.w().mode, t1: after(X, n0, 'S-T1', 'WebAuthn.addVirtualAuthenticator'), t2: after(X, n0, 'S-T2', 'WebAuthn.addVirtualAuthenticator') };
      X.D.shutdown(); return out;
    };
    const k = await back(null);
    ok(k.mode === 'agent' && k.t1 === 0 && k.t2 === 1, '⑪ (r9274) THE HAND-BACK to the agent (toAgent): the conversation\'s tab paired, the person\'s own tab nothing', k);
    const kRed = await back(redLA('      if (pks && e.pk.armed && !e.pk.auth && !personTab(w, e)) e.pk.auth = await pairAuthenticator(w, e, e.sid);', '      if (pks && e.pk.armed && !e.pk.auth) e.pk.auth = await pairAuthenticator(w, e, e.sid);', 'law-to-agent-every-tab'));
    ok(kRed.t1 >= 1, '⑪ RED «the hand-back pairs every tab»: the person\'s own tab paired', kRed);
    // (8) THE PERSON's ROAD on their own tab of an agent's watch: a vault key they set to always — its authenticator for THAT ceremony
    // only (Chrome's UI on), removed and disabled at its end (pkOnceGone by the tab's holder, never the watch's mode)
    const once8 = async (modPath) => {
      const S = await sceneL(modPath, { store: VAULT5() }), X = S.X;
      X.start(1, 'vercel.com'); await until2(() => released(X) > 0, 1000);
      const ui = X.f.log.filter((m) => m.sessionId === 'S-T1' && m.method === 'WebAuthn.enable').map((m) => m.params.enableUI);
      const on = authL(X);
      X.end(1); await until2(() => rec6(X, 1).outcome !== 'pending' && !X.w().targets.get('T1').pk.draining, 500); await until2(() => !authL(X), 60); await sleep2(5);
      const out = { ui, on, after: authL(X), rm: onL(X, 'S-T1', 'WebAuthn.removeVirtualAuthenticator'), dis: onL(X, 'S-T1', 'WebAuthn.disable') };
      X.D.shutdown(); return out;
    };
    const p8 = await once8(null);
    ok(JSON.stringify(p8.ui) === '[true]' && !!p8.on && !p8.after && p8.rm >= 1 && p8.dis >= 1, '⑪ (r9274) the person\'s road on their own tab of an agent\'s watch: a vault key they set to always gets an authenticator for that ceremony only (Chrome\'s UI on), gone at its end', p8);
    const p8Red = await once8(redL("    if (!(e.pk.once && e.pk.auth && personTab(w, e) && e.pk.onceFor === rec)) return false;", "    if (!(e.pk.once && e.pk.auth && w.mode === 'person' && e.pk.onceFor === rec)) return false;", 'law-once-by-mode'));
    ok(!!p8Red.after && p8Red.rm === 0, '⑪ RED «the once-authenticator\'s end by the watch\'s mode»: on the agent\'s watch it stays on the person\'s tab after the ceremony', p8Red);
    // (9) r9294 (1)(a): A POPUP OF THE PERSON's OWN PAGE (window.open, a link to a new tab: the usual «Sign in with …») is the person's —
    // the watch's own witness names it (its opener's holder: the person's key); the arm pairs nothing there. THE REVERSE: a popup of
    // the AGENT's page stays the agent's (its empty authenticator). Each with its red copy
    const popup = async (modPath, opener) => {
      const S = await sceneL(modPath), X = S.X;
      X.f.push({ method: 'Target.targetCreated', params: { targetInfo: { targetId: 'T5', type: 'page', url: 'https://example.test/signin', title: 'Sign in', openerId: opener, browserContextId: 'CTX1', attached: false } } });
      await until2(() => { const e = X.w().targets.get('T5'); return !!e && e.pk.armed && !e.pk.arming; }, 1000); await sleep2(10);
      const e5 = X.w().targets.get('T5');
      const out = { opener, owner: e5 ? e5.owner : null, armed: !!(e5 && e5.pk.armed), t5: onL(X, 'S-T5'), auth: (e5 && e5.pk.auth) || null };
      X.D.shutdown(); return out;
    };
    const pp = await popup(null, 'T1'), pa = await popup(null, 'T2');
    ok(pp.owner === HK && pp.armed && pp.t5 === 0 && !pp.auth, '⑪ (r9294 (1)(a)) A POPUP OF THE PERSON\'s OWN PAGE (its opener T1, the person\'s): the watch names it theirs and the arm pairs nothing there', pp);
    ok(pa.owner === CK && pa.armed && pa.t5 >= 2 && !!pa.auth, '⑪ (r9294, the reverse) a popup of the AGENT\'s page (its opener T2) stays the agent\'s: its empty authenticator', pa);
    const ppRed = await popup(redL('      if (e.owner && parentKey(e.owner) === parentKey(h.browserKey)) return true;', '      // (no witness look)', 'law-no-witness'), 'T1');
    ok(ppRed.owner === HK && ppRed.t5 >= 2, '⑪ RED «no witness look» (the cure as lined): the person\'s popup gets the agent\'s empty authenticator', ppRed);
    const paRed = await popup(redL('      if (e.owner && parentKey(e.owner) === parentKey(h.browserKey)) return true;', '      if (e.owner) return true;', 'law-any-owner'), 'T2');
    ok(paRed.owner === CK && paRed.t5 === 0, '⑪ RED «any owner is the person» (the reverse\'s control): the agent\'s popup gets nothing', paRed);
    // (10) r9294 (2): pkPersonFree LOOKS AGAIN INSIDE THE DRAIN — the person's sign-in waits behind a pairing in flight on T1 (a door's,
    // from before the keeper named T1 theirs); meanwhile T1 is no longer named theirs: the take-away takes NOTHING from what is now the
    // agent's tab. RED: the take-away without its look removes the agent's authenticator
    const lookAgain = async (modPath) => {
      const S = await sceneL(modPath, { named: false }), X = S.X;
      X.world.chrome.auths.delete(S.A1);
      X.world.hold = new Set(['WebAuthn.enable']); X.world.held = [];
      const p = X.D.tabLetGo(PID, 'T1', 'a cover read');
      const held = await until2(() => X.world.held.length === 1, 500);
      S.names[HK] = ['T1']; X.start(1, 'example.test'); await sleep2(20);
      S.names[HK] = [];
      const n0 = X.f.log.length;
      free7(X); await p; await until2(() => released(X) > 0, 1000); await sleep2(10);
      const auth = authL(X);
      const out = { held, auth, alive: !!auth && X.world.chrome.auths.has(auth), removed: after(X, n0, 'S-T1', 'WebAuthn.removeVirtualAuthenticator'), released: released(X) };
      X.D.shutdown(); return out;
    };
    const la = await lookAgain(null);
    ok(la.held && la.alive && la.removed === 0 && la.released === 1, '⑪ (r9294 (2)) the take-away LOOKS AGAIN inside the drain: T1 no longer the person\'s when its turn came — the agent\'s authenticator kept', la);
    const laRed = await lookAgain(redL("    if (!personTab(w, e)) return false;   // r9294 (2): it LOOKS AGAIN inside the drain — a tab no longer the person's keeps what it holds", '    // (no look again)', 'law-free-no-look'));
    ok(laRed.held && laRed.removed >= 1 && !laRed.alive, '⑪ RED «the take-away that never looks again»: the agent\'s authenticator removed from what is now its tab', laRed);
    // (11) r9524 (b), the pick form's short round: THE LAST LOOK BEFORE THE LOAD. The agent's sign-in on T1 (its gate read T1 the agent's at
    // its start) waits in the drain behind its own read-back; meanwhile the keeper names T1 the person's: NOTHING of the agent's loads — the
    // authenticator the arm paired is removed and WebAuthn disabled (the hand-over to the person's form), the sign-in released to Chrome's
    // own window. RED: the gate that reads the tab's holder once, at its start (the release's and the candidate's) loads the agent's key there
    const lastLook = async (modPath) => {
      const S = await sceneL(modPath, { named: false, store: VAULT5() }), X = S.X;
      X.world.hold = new Set(['WebAuthn.getCredentials']); X.world.held = [];
      X.start(1, 'vercel.com');
      const held = !!(await until2(() => X.world.held.length >= 1, 500));
      S.names[HK] = ['T1'];   // the keeper names T1 the person's while the sign-in waits in the drain
      const n0 = X.f.log.length;
      free7(X); await until2(() => released(X) > 0, 1000); await sleep2(10);
      const auth = authL(X);
      const out = { held, A1: S.A1, adds: after(X, n0, 'S-T1', 'WebAuthn.addCredential'), removed: after(X, n0, 'S-T1', 'WebAuthn.removeVirtualAuthenticator'), disabled: after(X, n0, 'S-T1', 'WebAuthn.disable'), auth, released: released(X), by: rec6(X, 1).by || null, ...wordsOf(X) };
      X.D.shutdown(); return out;
    };
    const ll = await lastLook(null);
    ok(ll.held && !!ll.A1 && ll.adds === 0 && ll.removed >= 1 && ll.disabled >= 1 && !ll.auth && ll.released === 1 && ll.by === 'agent' && ll.agentWords === 1 && ll.personWords === 0, '⑪ (r9524 (b)) THE LAST LOOK BEFORE THE LOAD: the agent\'s sign-in whose gate began on its own tab, named the person\'s while it waited in the drain — nothing of the agent\'s loaded, the arm\'s authenticator removed and WebAuthn disabled, the sign-in to Chrome\'s own window; the journal says the AGENT\'s sign-in was let go (r9638 (4))', ll);
    const llRed = await lastLook(ML.write('src/server/browser-dialogs.js', anchored(anchored(dsL, "      if (!person && personTab(w, e)) { back(); await pkPersonFree(w, e, { agent: true }); return pkCtl(w, e, rec, 'release'); } // r9524 (b): THE LAST LOOK BEFORE THE LOAD — the gate read the tab's holder once, at its start; a tab the keeper named the person's since (Browse yourself while this ceremony waited its turn, or while its pairing ran) loads NOTHING of the agent's: the product's authenticator goes as at the hand-over to the person (pkPersonFree: removed, WebAuthn disabled), the ceremony to Chrome's own window, its grant back", '      // (no last look)', 'law-no-last-look'), LOOK1, '      // (no look at the release: the release\'s)', 'law-no-last-look-no-release-look'), 'law-no-last-look'));   // r9638: the release's gate had neither later look
    const llW = await lastLook(redL("{ back(); await pkPersonFree(w, e, { agent: true }); return pkCtl(w, e, rec, 'release'); } // r9524 (b)", "{ back(); await pkPersonFree(w, e); return pkCtl(w, e, rec, 'release'); } // r9524 (b)", 'law-last-look-person-words'));
    ok(llW.removed >= 1 && llW.personWords === 1 && llW.agentWords === 0, '⑪ RED «the last look in the person\'s words» (the tip as lined, r9638 (4)): the agent\'s sign-in let go, and the journal says the person\'s sign-in', llW);
    // (12) r9638 (1): ONE MORE LOOK WHERE THE GRANT IS SPENT AND THE CEREMONY RELEASED. The agent's sign-in on T1 passes the last look before
    // the load (T1 still the agent's) and its key's load is held open; meanwhile the keeper names T1 the person's: the authenticator goes
    // WITH the key loaded in it (removed, WebAuthn disabled) BEFORE the release, the sign-in to Chrome's own window. RED: the tip as lined
    // (no look at the release) releases the sign-in into the agent's authenticator, its key in it, on the tab the person now holds
    const atRelease = async (modPath) => {
      const S = await sceneL(modPath, { named: false, store: VAULT5() }), X = S.X;
      X.world.hold = new Set(['WebAuthn.addCredential']); X.world.held = [];
      X.start(1, 'vercel.com');
      const held = !!(await until2(() => X.world.held.length >= 1, 500));
      S.names[HK] = ['T1'];   // the keeper names T1 the person's while the key's load waits
      const n0 = X.f.log.length;
      free7(X); await until2(() => released(X) > 0, 1000); await sleep2(10);
      const log = X.f.log.slice(n0), idx = (f) => log.findIndex(f);
      const creds = S.A1 ? X.world.chrome.creds.get(S.A1) : null;
      const out = { held, A1: S.A1, rm: idx((m) => m.sessionId === 'S-T1' && m.method === 'WebAuthn.removeVirtualAuthenticator'), rel: idx((m) => m.method === 'Runtime.callFunctionOn' && verbOf(m) === 'release'), disabled: after(X, n0, 'S-T1', 'WebAuthn.disable'), alive: !!S.A1 && X.world.chrome.auths.has(S.A1), keys: creds ? creds.size : 0, auth: authL(X), released: released(X), by: rec6(X, 1).by || null, ...wordsOf(X) };
      X.D.shutdown(); return out;
    };
    const ar = await atRelease(null);
    ok(ar.held && ar.rm >= 0 && ar.rel > ar.rm && ar.disabled >= 1 && !ar.alive && !ar.auth && ar.released === 1 && ar.by === 'agent' && ar.agentWords === 1 && ar.personWords === 0, '⑪ (r9638 (1)) THE LOOK AT THE RELEASE: the agent\'s sign-in named the person\'s while its key\'s load was out — the authenticator removed with the key in it and WebAuthn disabled BEFORE the release, the sign-in to Chrome\'s own window, said in the agent\'s words (and never the person\'s, r9709 (3))', ar);
    const arRed = await atRelease(redL(LOOK1, '      // (no look at the release: the tip as lined)', 'law-no-look-at-release'));
    ok(arRed.held && arRed.rel >= 0 && arRed.rm < 0 && arRed.alive && arRed.keys >= 1, '⑪ RED «no look at the release» (the tip as lined): the sign-in released into the agent\'s authenticator, its key in it, on the tab the person now holds', arRed);
    // (13) r9638 (2): BEFORE THE LOOK. The agent's sign-in waits its turn behind the tab's drain (the last sign-in's unload, held open); the
    // authenticator went meanwhile (a read-back now reads it lost), and the keeper names T1 the person's: the sign-in reads nothing back
    // and PAIRS NOTHING (the holder read in the read-back's own condition). RED: the condition without the holder (the tip as lined) pairs
    // a fresh one, which the pairing's own look-again takes away at once
    const waitedTurn = async (modPath) => {
      const S = await sceneL(modPath, { named: false, store: VAULT5() }), X = S.X;
      X.start(1, 'vercel.com'); await until2(() => released(X) > 0, 1000); await sleep2(5);
      X.world.hold = new Set(['WebAuthn.removeCredential']); X.world.held = [];
      X.end(1);
      const held = !!(await until2(() => X.world.held.length >= 1, 500));
      if (S.A1) X.world.chrome.auths.delete(S.A1);   // the authenticator went meanwhile (a product socket's drop)
      X.start(2, 'vercel.com'); await sleep2(5);   // its gate began on T1 the agent's: it waits its turn behind the unload
      S.names[HK] = ['T1'];
      const n0 = X.f.log.length;
      free7(X); await until2(() => released(X) > 1, 1000); await sleep2(10);
      const out = { held, A1: S.A1, pairs: after(X, n0, 'S-T1', 'WebAuthn.addVirtualAuthenticator'), released: released(X), by: rec6(X, 2).by || null, ...wordsOf(X) };
      X.D.shutdown(); return out;
    };
    const wt = await waitedTurn(null);
    ok(wt.held && !!wt.A1 && wt.pairs === 0 && wt.released === 2 && wt.by === 'agent', '⑪ (r9638 (2)) BEFORE THE LOOK: the agent\'s sign-in named the person\'s while it waited its turn, its authenticator gone — nothing read back, NO pairing at all, the sign-in to Chrome\'s own window', wt);
    const wtRed = await waitedTurn(redLA("      if (!person && e.pk.auth && !personTab(w, e) && (await pkReadBack(w, e)) === 'lost') await pkReviveNow(w, e, 'at a sign-in');", "      if (!person && e.pk.auth && (await pkReadBack(w, e)) === 'lost') await pkReviveNow(w, e, 'at a sign-in');", 'law-read-back-no-holder'));
    ok(wtRed.held && wtRed.pairs >= 1, '⑪ RED «the read-back without the holder» (the tip as lined): a pairing made on the tab the person now holds (and taken away at once)', wtRed);
    // (14) r9709 (1) (主开发, the round on record 3377): THE LOOK LIVES IN THE ACT. The agent's sign-in's read-back is OUT (held) when the
    // keeper names T1 the person's; its authenticator went (the read-back answers «lost») — the revive's pairing looks at the holder in the
    // same synchronous step as its command: NO pairing at all, nothing enabled. RED (the tip as lined: the look only before the read-back
    // and after the pairing): a pairing made and taken away again
    const readBackOut = async (modPath) => {
      const S = await sceneL(modPath, { named: false, store: VAULT5() }), X = S.X;
      if (S.A1) X.world.chrome.auths.delete(S.A1);   // a product socket took the authenticator: the read-back will answer «lost»
      X.world.hold = new Set(['WebAuthn.getCredentials']); X.world.held = [];
      X.start(1, 'vercel.com');
      const held = !!(await until2(() => X.world.held.length >= 1, 500));
      S.names[HK] = ['T1'];   // named the person's while the read-back is out
      const n0 = X.f.log.length;
      free7(X); await until2(() => released(X) > 0, 1000); await sleep2(10);
      const out = { held, A1: S.A1, pairs: after(X, n0, 'S-T1', 'WebAuthn.addVirtualAuthenticator'), enables: after(X, n0, 'S-T1', 'WebAuthn.enable'), released: released(X), by: rec6(X, 1).by || null };
      X.D.shutdown(); return out;
    };
    const rbo = await readBackOut(null);
    ok(rbo.held && !!rbo.A1 && rbo.pairs === 0 && rbo.enables === 0 && rbo.released === 1 && rbo.by === 'agent', '⑪ (r9709 (1)) THE LOOK IN THE ACT: the tab named the person\'s while the sign-in\'s read-back is out — the revive pairs NOTHING (no enable, no authenticator), the sign-in to Chrome\'s own window', rbo);
    const rboRed = await readBackOut(ML.write('src/server/browser-dialogs.js', noAct(dsL), 'act-look'));
    ok(rboRed.held && rboRed.pairs >= 1, '⑪ RED «the look only around the pairing» (the tip as lined): the revive pairs on the tab the person now holds (and takes it away again)', rboRed);
    // r9709 (1): THE CENSUS OVER THE WATCH's SOURCE — every command that PAIRS (WebAuthn.addVirtualAuthenticator) and the RELEASE into a loaded
    // authenticator (the one after its spend) stands with the tab's holder looked at in its own synchronous block: walking up from the command's
    // line, every code line passed awaits nothing until a line that looks (personTab) and returns. RED: a pairing planted without its look
    const lookCensus = (src) => {
      const lines = src.split('\n'), code = (l) => l.replace(/\/\/.*$/, '').trim(), sites = [], bad = [];
      for (let i = 0; i < lines.length; i++) {
        const c = code(lines[i]);
        const pairs = c.includes("call(w, 'WebAuthn.addVirtualAuthenticator'");
        let prev = i - 1; while (prev >= 0 && !code(lines[prev])) prev--;
        const releases = /^await pkCtl\(w, e, rec, 'release'\);$/.test(c) && prev >= 0 && /pkSpend\(/.test(code(lines[prev]));
        if (!pairs && !releases) continue;
        sites.push(i + 1);
        let ok1 = false;
        for (let k = i - 1, n = 0; k >= 0 && n < 6; k--) {
          const t = code(lines[k]); if (!t) continue; n++;
          if (/personTab\(w, e\)/.test(t) && /\breturn\b/.test(t)) { ok1 = true; break; }
          if (/\bawait\b/.test(t) || /\bfunction\b/.test(t)) break;
        }
        if (!ok1) bad.push(i + 1);
      }
      return { sites, bad };
    };
    const lc = lookCensus(dsL);
    const planted = anchored(dsL, "    const sid0 = e.sid;\n    const id = await pairAuthenticator(w, e, sid0);\n", "    const sid0 = e.sid;\n    const id = await pairAuthenticator(w, e, sid0);\n    const planted = await call(w, 'WebAuthn.addVirtualAuthenticator', {}, sid0);\n", 'a pairing without its look (after an await)');
    const lcRed = lookCensus(planted);
    ok(lc.sites.length >= 2 && lc.bad.length === 0, `⑪ (r9709 (1)) THE CENSUS: every pairing command and the release into a loaded authenticator stand with the holder's look in their own synchronous block (${lc.sites.length} sites, lines ${lc.sites.join(', ')})`, lc);
    ok(lcRed.bad.length === 1, '⑪ RED (the census): a pairing planted without its look is named by its line', lcRed);
    // (15) r9709 (2): THE PERSON's LOOK BEFORE THE OUTRANKED ANSWER — the agent's registration with the owner's «once» loads (its verified
    // mark held open); in that one wait the owner answers «no» AND the keeper names T1 the person's: the tab goes the hand-over way (released
    // to Chrome's own window, the authenticator removed), the page is NOT answered by the product. RED (the tip as lined: the outranked
    // answer first): refused
    const outranked2 = async (modPath) => {
      const S = await sceneL(modPath, { named: false, store: VAULT5() }), X = S.X;
      const answer = async (choice) => { const reg = await X.D.passkeyRegister({ profileId: PID, browserKey: CK, rpId: 'example.test', user: 'me' }); return !!(reg.ok && X.D.answerPasskey(reg.proposal.id, { choice, shown: reg.proposal.shown }).ok); };
      const vO = (id, verb) => X.calls('Runtime.callFunctionOn', (m) => verbOf(m) === verb && m.params.arguments[2] && m.params.arguments[2].value === id).length;
      const once = await answer('once');
      X.world.hold = new Set(['WebAuthn.setUserVerified']); X.world.held = [];
      X.say({ ev: 'start', id: 9, kind: 'create', rpId: 'example.test', origin: 'https://example.test' });
      const held = !!(await until2(() => X.world.held.length >= 1, 1000));
      const no = await answer('no'); S.names[HK] = ['T1'];   // the owner's newer answer AND the naming, in one wait
      const n0 = X.f.log.length;
      free7(X); await until2(() => vO(9, 'release') + vO(9, 'refuse') > 0, 1000); await sleep2(10);
      const out = { once, held, no, rel: vO(9, 'release'), ref: vO(9, 'refuse'), removed: after(X, n0, 'S-T1', 'WebAuthn.removeVirtualAuthenticator'), why: rec6(X, 9).why || null };
      X.D.shutdown(); return out;
    };
    const o2 = await outranked2(null);
    ok(o2.once && o2.held && o2.no && o2.rel === 1 && o2.ref === 0 && o2.removed >= 1, '⑪ (r9709 (2)) THE PERSON\'s LOOK BEFORE THE OUTRANKED ANSWER: the owner\'s «no» and the naming land in one wait — the tab goes the hand-over way (released to Chrome\'s own window, the authenticator removed), the page never answered by the product', o2);
    const i0 = dsL.indexOf(LOOK1), j0 = i0 < 0 ? -1 : dsL.indexOf('\n', dsL.indexOf('\n', i0) + 1);
    const asLined = i0 < 0 || j0 < 0 ? null : (() => { const two = dsL.slice(i0, j0 + 1), [lk, wy] = two.split('\n'); return anchored(dsL, two, wy + '\n' + "      if (!person && personTab(w, e) && (await pkPersonFree(w, e, { agent: true }))) { back(); e.pk.holds.delete(rec); rec.createdBy = null; rec.loaded = rec.uvSet = null; return pkCtl(w, e, rec, 'release'); }\n", 'the outranked answer first'); })();
    if (!asLined) ok(false, 'CONTROL setup (r9709 (2)): the look at the release is where the control cuts', { i0, j0 });
    else { const o2Red = await outranked2(ML.write('src/server/browser-dialogs.js', asLined, 'outranked-first')); ok(o2Red.held && o2Red.ref === 1 && o2Red.rel === 0, '⑪ RED «the outranked answer first» (the tip as lined): the page on the tab the person now holds is REFUSED by the product', o2Red); }
    ok(llRed.held && llRed.adds >= 1, '⑪ RED «the gate reads the tab\'s holder once, at its start» (the release\'s and the candidate\'s): the agent\'s stored passkey loaded on the tab the person now holds', llRed);
  }
  // ⑫ B-8b15 stage 2's follow (主开发 r9270 (4)): A TAB IS NEVER LEFT WITHOUT FOR GOOD — the arm's pairing answered nothing (the tab's
  // record holds no authenticator; the door and the belt then skip it): the agent's next sign-in pairs a FRESH one inside the tab's
  // drain and loads its key there. RED: a copy without that pairing releases the sign-in to Chrome's own window with no key loaded
  {
    const fresh = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.fail = new Map([['WebAuthn.addVirtualAuthenticator', 'refused by the leg (the arm\'s pairing answers nothing)']]);
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5);
      const atArm = authOf5(X); X.world.fail = null;
      X.start(1, 'vercel.com'); await until2(() => released(X) > 0, 1000); await sleep2(5);
      const a = authOf5(X);
      const out = { atArm, auth: a, alive: !!a && X.world.chrome.auths.has(a), keys: a ? [...(X.world.chrome.creds.get(a) || [])].map((x) => String(x).replace(/=+$/, '')) : [], released: released(X), said: X.world.said.filter((l) => /held no passkey authenticator at a sign-in — a fresh one paired/.test(l)).length };
      X.D.shutdown(); return out;
    };
    const f = await fresh(null);
    ok(f.atArm === null && f.alive && JSON.stringify(f.keys) === '["Kvault005"]' && f.released === 1 && f.said === 1, '⑫ (r9270 (4)) the arm\'s pairing answered nothing — the agent\'s next sign-in pairs a FRESH authenticator inside the drain, loads its key there and says it once', f);
    const dsF = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const fRed = await fresh(mutantCopies('browser-passkey-fresh', REPO).write('src/server/browser-dialogs.js', anchored(dsF, "    if (!e.pk.auth && !person && pks && e.pk.armed) { if (!h.stop) h.stop = pkHold(w, e, rec); await pkDrain(w, e, () => pkPairFresh(w, e, 'at a sign-in')); if (rec.outcome !== 'pending') return; }", '    if (false) { /* (no fresh pairing) */ }', 'no fresh pairing'), 'no-fresh-pairing'));
    ok(fRed.atArm === null && !fRed.auth && fRed.keys.length === 0 && fRed.released === 1, '⑫ RED «left without for good» (stage 2 as lined): the sign-in is released to Chrome\'s own window, no authenticator, no key', fRed);
  }
  // ⑫b THE PICK FORM of stage 2 (主开发 r9388; the person's-tab law of r9271 / r9274): pkPairFresh LOOKS AGAIN BY THE TAB's HOLDER, never
  // the watch's mode alone. The agent's sign-in on T1 (no authenticator: the arm's pairing answered nothing) pairs a fresh one inside the
  // tab's drain; while that pairing is out the keeper names T1 the person's (Browse yourself, on the agent's watch): what it paired is taken
  // away again (removed, then WebAuthn disabled), nothing is written, and the sign-in goes to Chrome's own window. RED: the looks by the
  // watch's mode alone (stage 2 as lined) write the agent's fresh authenticator on the person's tab
  {
    const freshPerson = async (modPath) => {
      const names = { [HK]: [], [CK]: ['T1', 'T2'] };
      const X = world2({ holders: 'both', store: VAULT5(), print: false, two: true, names, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.fail = new Map([['WebAuthn.addVirtualAuthenticator', 'refused by the leg (the arm\'s pairing answers nothing)']]);
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5);
      const atArm = authOf5(X); X.world.fail = null;
      X.world.hold = new Set(['WebAuthn.enable']); X.world.held = [];
      X.start(1, 'vercel.com');
      const held = !!(await until2(() => X.world.held.length >= 1, 500));
      names[HK] = ['T1']; names[CK] = ['T2'];   // the keeper names T1 the person's while the fresh pairing is out
      const n0 = X.f.log.length;
      free7(X); await until2(() => released(X) > 0, 1000); await sleep2(10);
      const a = authOf5(X);
      const out = { atArm, held, auth: a, alive: !!a && X.world.chrome.auths.has(a), adds: after5(X, n0, 'WebAuthn.addVirtualAuthenticator'), removed: after5(X, n0, 'WebAuthn.removeVirtualAuthenticator'), disabled: after5(X, n0, 'WebAuthn.disable'), released: released(X), freed: X.world.said.filter((l) => /an agent's sign-in on a tab the person now browses themselves was let go/.test(l)).length };   // freed: the gate's last look took away what was paired (r9524 (b)), said in the agent's words (r9638 (4))
      X.D.shutdown(); return out;
    };
    const after5 = (X, n0, method) => X.f.log.slice(n0).filter((m) => m.sessionId === 'S-T1' && m.method === method).length;
    const fp = await freshPerson(null);
    ok(fp.atArm === null && fp.held && !fp.auth && fp.adds === 0 && fp.disabled >= 1 && fp.released === 1, '⑫b (the pick form, r9388; r9709 (1)) the agent\'s fresh pairing on T1, named the person\'s while its enable was out, LOOKS IN ITS ACT: NOTHING paired at all, the enable taken back (WebAuthn disabled), nothing written, the sign-in to Chrome\'s own window', fp);
    // r9524 (the pick form's short round): ONE MUTANT A LOOK — each of pkPairFresh's three looks by the tab's holder alone turned back to the
    // watch's mode, each red on the scene that reaches it. The first look needs its own scene: a SECOND sign-in whose gate began before
    // T1 was named the person's, its fresh pairing queued in the drain behind the first's — when its turn comes T1 is the person's: it
    // pairs NOTHING (the first look); the first sign-in's pairing is taken away by the look-again, as in fp
    const freshPerson2 = async (modPath) => {
      const names = { [HK]: [], [CK]: ['T1', 'T2'] };
      const X = world2({ holders: 'both', store: VAULT5(), print: false, two: true, names, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.fail = new Map([['WebAuthn.addVirtualAuthenticator', 'refused by the leg (the arm\'s pairing answers nothing)']]);
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500); await sleep2(5);
      const atArm = authOf5(X); X.world.fail = null;
      X.world.hold = new Set(['WebAuthn.enable']); X.world.held = [];
      X.start(1, 'vercel.com');
      const held = !!(await until2(() => X.world.held.length >= 1, 500));
      X.start(2, 'vercel.com'); await sleep2(20);   // the second sign-in's gate reads T1 the agent's; its fresh pairing waits in the drain
      names[HK] = ['T1']; names[CK] = ['T2'];
      const n0 = X.f.log.length;
      free7(X); await until2(() => released(X) > 1, 1500); await sleep2(10);
      const a = authOf5(X);
      const out = { atArm, held, auth: a, alive: !!a && X.world.chrome.auths.has(a), adds: after5(X, n0, 'WebAuthn.addVirtualAuthenticator'), removed: after5(X, n0, 'WebAuthn.removeVirtualAuthenticator'), released: released(X) };
      X.D.shutdown(); return out;
    };
    const fp2 = await freshPerson2(null);
    ok(fp2.atArm === null && fp2.held && !fp2.auth && fp2.adds === 0 && fp2.released >= 2, '⑫b (r9524; r9709 (1)) THE FIRST LOOK: a second sign-in whose gate began before T1 was named the person\'s reaches its fresh pairing when T1 is theirs — it pairs NOTHING (no add in all: the look in the act refuses the first sign-in\'s too); both sign-ins to Chrome\'s own window', fp2);
    const dsP = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const MP = mutantCopies('browser-passkey-fresh-person', REPO);
    const look = (from, to, tag) => MP.write('src/server/browser-dialogs.js', anchored(noAct(dsP), from, to, tag), tag);   // stage 2 as lined: before r9709's look in the act
    const r1 = await freshPerson2(look("    if (!pks || w.state !== 'open' || personTab(w, e) || !e.sid || !e.pk.armed || e.pk.auth) return false;   // the pick form (r9388): a tab a person holds", "    if (!pks || w.state !== 'open' || w.mode === 'person' || !e.sid || !e.pk.armed || e.pk.auth) return false;", 'fresh-look-1-by-mode'));
    ok(r1.adds >= 2, '⑫b RED «the first look by the watch\'s mode» (stage 2 as lined): the second sign-in pairs the agent\'s fresh authenticator on the tab the person now holds (the look-again then takes it away — two adds where the cure makes one)', r1);
    const r2 = await freshPerson(look("    if (w.state !== 'open' || e.sid !== sid0 || e.pk.auth || personTab(w, e)) {   // it LOOKS AGAIN by the tab's holder: named the person's while the pairing was out", "    if (w.state !== 'open' || e.sid !== sid0 || e.pk.auth || w.mode === 'person') {", 'fresh-look-2-by-mode'));
    ok(r2.held && r2.freed >= 1 && r2.adds >= 1, '⑫b RED «the look-again by the watch\'s mode» (stage 2 as lined): the agent\'s fresh authenticator WRITTEN on the tab the person now holds — only the gate\'s last look before the load (r9524 (b)) takes it away, its line said', r2);
    ok(fp.freed === 0, '⑫b …and the cure\'s look-again leaves the last look nothing to take away (nothing was written)', fp);
    const r3 = await freshPerson(look("      if (personTab(w, e)) await call(w, 'WebAuthn.disable', {}, sid0);   // as the hand-over to the person: Chrome's own window answers it", "      if (w.mode === 'person') await call(w, 'WebAuthn.disable', {}, sid0);", 'fresh-look-3-by-mode'));
    ok(r3.held && !r3.auth && r3.removed >= 1 && r3.disabled === 0, '⑫b RED «the take-away\'s disable by the watch\'s mode» (stage 2 as lined): what was paired is removed, but WebAuthn stays enabled on the person\'s tab — Chrome\'s own window is not handed back', r3);
  }
  // B-23e3 unit (a) (主开发 r9705): THE WATCH's OWN «ARMED» ANSWER, read where the keeper's door waits before it sends a new tab to its address —
  // an armed tab answers armed; a profile with no watch answers at once (said by the door, never waited for); a tab never attached answers false
  // at the bound. Read only: nothing of the arm changes
  {
    const X = world2({ holders: 'agent', print: false });
    await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
    const wa = await X.D.whenArmed(PID, 'T1', { ms: 500 });
    const order = [], pb = X.D.whenArmed(PID, 'TNEVER', { ms: 60 }).then((v) => { order.push('bound'); return v; }), pn = X.D.whenArmed('bp-0000ffff', 'T1', { ms: 500 }).then((v) => { order.push('unwatched'); return v; });
    X.step(100);   // the watch reads this world's own clock (X.step): moved past the bounded ask's 60 ms
    const [wb, wn] = await Promise.all([pb, pn]);   // by ORDER: the unwatched answer comes before the bounded ask's (never a span against a literal)
    ok(wa.armed === true && wn.armed === false && wn.why === 'not watched' && order[0] === 'unwatched' && wb.armed === false && /the bound \(never attached\)/.test(String(wb.why)),
      'B-23e3 unit (a) (r9705): the watch\'s own «armed» answer — an armed tab answers armed; a profile with no watch answers «not watched» at once; a tab never attached answers false at the bound', { wa, wn, wb });
    X.D.shutdown();
  }
  // B-23e3 unit (a), r9787's MUST (the design read wf_028d3a3b-939): THE DOOR WAITS ON THE ARM's END, never the «armed» flag. The flag is set
  // before the reach, the agent's authenticator's pairing and the pending list. The store wired, the arm's addVirtualAuthenticator held open:
  // whenArmed gives no answer while it is out; at its answer the door sends the tab and the page's first script asks AT ONCE. The ask meets
  // the tab with its ONE authenticator and ends on the product's road (the site's key loaded, released into it). RED: the copy as lined (the
  // flag alone) answers while the pairing is out, and the ask meets a tab with NO authenticator (the gate pairs a second one for it).
  // Judged by ORDER (the pairing's answer, the door's send) and by counts; nothing against the clock
  {
    const doorAsk = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.chrome.envWords = true; X.world.rtt = 1;
      X.world.hold = new Set(['WebAuthn.addVirtualAuthenticator']); X.world.held = [];
      X.D.arm(PID); await until2(() => X.world.held.length > 0, 2000);   // the arm's pairing is out; its flag is set by now
      const e = X.w().targets.get('T1'), flagAtHold = !!(e && e.pk.armed), order = [];
      const wa = X.D.whenArmed(PID, 'T1', { ms: 60000 }).then((v) => { order.push('the door sends'); X.start(1, 'vercel.com'); return v; });   // the first script asks at the send
      await until2(() => order.length > 0, 40);   // a few of whenArmed's looks while the pairing is out (or its answer, on the flag alone)
      if (order.length) await until2(() => X.calls('WebAuthn.addVirtualAuthenticator').length >= 2, 1500);   // the ask the send let in, met with no authenticator
      order.push('the pairing answers'); X.world.hold = null; for (const f of X.world.held.splice(0)) f();
      const answer = await wa;
      await until2(() => released(X) > 0, 1500); await sleep2(20);
      const out = { flagAtHold, order, answer, adds: X.calls('WebAuthn.addVirtualAuthenticator').length, auth: !!authOf5(X), loaded: rec6(X, 1).loaded || null, released: released(X), outcome: rec6(X, 1).outcome || null };
      X.D.shutdown();
      return out;
    };
    const da = await doorAsk(null);
    ok(da.flagAtHold && da.order[0] === 'the pairing answers' && da.answer.armed === true && da.answer.paired === true && da.adds === 1 && da.auth && JSON.stringify(da.loaded) === '["Kvault005"]' && da.released >= 1,
      'B-23e3 unit (a) r9787 (the MUST): THE DOOR WAITS ON THE ARM\'s END — with the store wired and the arm\'s pairing out, «armed» (the flag) is set but whenArmed gives no answer; after the pairing it answers armed and paired, and an ask in the first script of the tab then sent ends on the product\'s road: ONE authenticator, the site\'s key loaded, released into it', da);
    const dsA = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const flagOnly = mutantCopies('browser-passkey-arm-end', REPO).write('src/server/browser-dialogs.js', anchored(dsA, 'if (e && e.pk && e.pk.armed && !e.pk.arming) return done({ armed: true, paired: !!e.pk.auth });', 'if (e && e.pk && e.pk.armed) return done({ armed: true });', 'arm-end-the-flag-alone'), 'arm-end-the-flag-alone');
    const daR = await doorAsk(flagOnly);
    ok(daR.order[0] === 'the door sends' && daR.adds >= 2,
      'B-23e3 unit (a) r9787 RED «the flag alone» (unit (a) as lined): whenArmed answers while the arm\'s pairing is out, and the ask in the first script of the tab then sent meets it with NO authenticator (the gate pairs a second one for it)', daR);
  }
  // B-23e3 unit (a)'s small follow (主开发 r9875 (b)): NO WAIT THAT CANNOT BE WON in whenArmed — (i) an arm that FAILED (its binding
  // refused: armHook ends unarmed and nothing arms the tab again until it attaches again) is answered at once, «the arm failed»; (ii) a tab
  // CLOSED during the wait is answered at once, «the tab went». Judged by ORDER against the world's own clock: each answer comes before
  // the clock is moved past its bound (moved only after a few looks). RED: unit (a) as lined (both lines cut) waits for the bound
  {
    const lateLeg = async (modPath) => {
      const out = {};
      {   // (i) the failed arm
        const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
        X.world.fail = new Map([['Runtime.addBinding', 'refused by the world']]);   // the hook's binding refused: the arm's own first command (only the passkey arm asks it)
        X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open', 2000);
        await until2(() => { const e = X.w() && X.w().targets.get('T1'); return X.calls('Runtime.addBinding').length > 0 && !!e && !e.pk.arming; }, 2000);
        const order = [], p = X.D.whenArmed(PID, 'T1', { ms: 60 }).then((v) => { order.push('answered'); return v; });
        await until2(() => order.length > 0, 300);   // a few looks; the world's clock has not moved
        order.push('the clock moved'); X.step(100);
        out.failed = { v: await p, order };
        X.D.shutdown();
      }
      {   // (ii) the tab closed during the wait (its arm held out)
        const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
        X.world.hold = new Set(['Runtime.enable']); X.world.held = [];
        X.D.arm(PID); await until2(() => X.world.held.length > 0, 2000);
        const order = [], p = X.D.whenArmed(PID, 'T1', { ms: 60 }).then((v) => { order.push('answered'); return v; });
        await sleep2(30);   // the tab seen by a few looks first
        X.f.push({ method: 'Target.targetDestroyed', params: { targetId: 'T1' } });
        await until2(() => order.length > 0, 300);
        order.push('the clock moved'); X.step(100);
        out.gone = { v: await p, order };
        X.world.hold = null; for (const f of X.world.held.splice(0)) f();
        X.D.shutdown();
      }
      return out;
    };
    const lt = await lateLeg(null);
    ok(lt.failed.order[0] === 'answered' && lt.failed.v.armed === false && /the arm failed/.test(String(lt.failed.v.why)) && lt.gone.order[0] === 'answered' && lt.gone.v.armed === false && /the tab went/.test(String(lt.gone.v.why)),
      'B-23e3 unit (a)\'s small follow (r9875 (b)): no wait that cannot be won — an arm that FAILED answers «not armed: the arm failed» and a tab CLOSED during the wait answers «the tab went», each at once, before the world\'s clock moved past the bound', lt);
    const dsL2 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const asLined = mutantCopies('browser-passkey-late-answers', REPO).write('src/server/browser-dialogs.js', anchored(anchored(dsL2,
      "if (e) seen = true; else if (seen) return done({ armed: false, why: 'the tab went (closed during the wait)' });", '', 'late-answers: the gone tab waited for'),
      "if (e && e.pk && e.pk.armDone && !e.pk.armed && !e.pk.arming) return done({ armed: false, why: 'the arm failed (nothing arms this tab again until it attaches again)' });", '', 'late-answers: the failed arm waited for'), 'late-answers-as-lined');
    const ltR = await lateLeg(asLined);
    ok(ltR.failed.order[0] === 'the clock moved' && ltR.gone.order[0] === 'the clock moved',
      'B-23e3 unit (a)\'s small follow RED «unit (a) as lined»: the failed arm and the closed tab are each answered only at the bound, after the world\'s clock moved — a wait that cannot be won', ltR);
  }
  // B-23e3 SHAPE A (主开发 r9945), AT THE HOOK (pure): A WINDOW KEPT THROUGH A NAVIGATION holds one wrapper of the arm per empty document it
  // had (rows 2789, 2814: two stamps), and the document they captured is replaced (row 2821: dead as a channel). The watch's verbs:
  // «stale» (its document is not the window's now), «outer» (its wrapper is the one standing), «doc» (re-point it), «quiet» (an inner
  // wrapper says nothing). ONE ASK → ONE start on the CURRENT document. REDs: no «doc» (nothing reaches the current document); «doc» to
  // both with no «quiet» (two starts for one ask)
  {
    const tickA = () => new Promise((r) => setTimeout(r, 5));
    const keptRealm = async ({ tellDoc = 'outer', quietInner = true } = {}) => {
      const r = fakeRealm(), e1 = {}, e2 = {}, K = r.cfg.key;
      PK.installHook(r.G, { ...r.cfg, expose: (c) => { e1.ctl = c; } });   // the first empty document's install
      PK.installHook(r.G, { ...r.cfg, expose: (c) => { e2.ctl = c; } });   // the second's: the wrapper now standing
      const doc2 = new EventTarget(); r.G.document = doc2;   // the kept window moves on: a new document, the same realm
      const heard = []; PK.installReporter({ document: doc2, EventTarget, [r.binding]: (x) => heard.push(JSON.parse(x)) }, { binding: r.binding, chan: r.chan });   // the reporter on the current document
      const ans = { stale: [e1.ctl(K, 'stale'), e2.ctl(K, 'stale')], outer: [e1.ctl(K, 'outer'), e2.ctl(K, 'outer')] };
      if (tellDoc === 'outer') e2.ctl(K, 'doc'); else if (tellDoc === 'both') { e1.ctl(K, 'doc'); e2.ctl(K, 'doc'); }
      if (quietInner) e1.ctl(K, 'quiet');
      r.nav.get({ publicKey: { challenge: 1 } }); await tickA();
      return { ...ans, starts: heard.filter((x) => x && x.ev === 'start').length };
    };
    const ka = await keptRealm();
    ok(JSON.stringify(ka.stale) === '[1,1]' && JSON.stringify(ka.outer) === '[0,1]' && ka.starts === 1, 'B-23e3 SHAPE A (r9945) at the hook: a kept window with TWO wrappers of the arm — both say «stale», the second is «outer»; told «doc» (the outer) and «quiet» (the inner), ONE ask makes ONE start on the CURRENT document', ka);
    const kNoDoc = await keptRealm({ tellDoc: 'none', quietInner: true });
    ok(kNoDoc.starts === 0, 'B-23e3 SHAPE A RED «no doc» (the reach without the telling): the standing wrapper speaks to the dead document — the current one hears NOTHING', kNoDoc);
    const kBoth = await keptRealm({ tellDoc: 'both', quietInner: false });
    ok(kBoth.starts === 2, 'B-23e3 SHAPE A RED «doc to both, no quiet»: the outer wrapper calls the inner one and BOTH say it — TWO starts for one ask', kBoth);
  }
  // B-23e3 SHAPE A, THE WATCH (the fake world): at a main-frame commit of an armed tab, every stamp of the arm is asked «outer»; the road
  // is decided by THE OUTER's «stale» alone (主开发 r10006 R1); the outer is told «doc», the inner «quiet» (only when an outer was found:
  // small (1)); the binding is added again with the world's name and the reporter put in the live world — NO new hook (no new stamp). The
  // address is never compared (R2). A commit whose outer is NOT stale (a new window, armed by itself) gets nothing more than the asks.
  // REDs: the reach without the telling; the reach that wraps again; the document told to every stamp, no quiet (r10006 small (4)); the
  // address check as it was (R2); every stamp quieted with no outer found (small (1))
  {
    const DS_FILE = 'src/server/browser-dialogs.js', DOC_LINE = "    await ask(outer, 'doc');   // the standing wrapper speaks to the current document", QUIET_LINE = "    for (const id of all) if (id !== outer) await ask(id, 'quiet');   // every inner one passes straight through: one ask, one record";
    const keptLeg = async (modPath, { stale = true, outerId = 'CTL-2', commitUrl = 'https://site.example/page' } = {}) => {
      const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      const e = X.w().targets.get('T1'), slot = X.w().pkSlot, verbs = [];
      X.world.docSlots = [slot, slot];   // two stamps of this arm: CTL-1, CTL-2 (the outer)
      X.world.hook = (args, id) => { const [k, v] = args; verbs.push({ id, v }); if (k !== e.pk.key) return -2; if (v === 'stale') return stale ? 1 : 0; if (v === 'outer') return id === outerId ? 1 : 0; return 1; };
      X.world.urlOf = () => 'https://site.example/page';   // the context's own address NOW (a first script may have rewritten it since the commit: R2)
      const b0 = X.calls('Runtime.addBinding').length, w0 = X.calls('Page.createIsolatedWorld').length, i0 = X.world.installs || 0;
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: commitUrl, loaderId: 'L2' } } });
      await until2(() => !!e.pk.keptRun, 1000); await e.pk.keptRun;   // 主开发 r10036 (2): the road's OWN end, by order — never a bound sat out
      const out = { verbs, binding: X.calls('Runtime.addBinding').length - b0, worlds: X.calls('Page.createIsolatedWorld').length - w0, newHooks: (X.world.installs || 0) - i0, ctl: e.pk.ctl.get(7) || null };
      X.D.shutdown();
      return out;
    };
    const told = (o) => o.verbs.filter((x) => x.v === 'doc' || x.v === 'quiet').map((x) => `${x.id}:${x.v}`).sort().join(',');
    const kg = await keptLeg(null);
    ok(told(kg) === 'CTL-1:quiet,CTL-2:doc' && kg.binding === 1 && kg.worlds === 1 && kg.newHooks === 0 && kg.ctl === 'CTL-2', 'B-23e3 SHAPE A (r9945 / r10006), the watch: a commit that KEPT the window — the stamps asked «outer», the OUTER asked «stale»; the outer told «doc», the inner «quiet»; the binding added again with the world\'s name; the reporter put in the live world; NO new hook (no new stamp)', kg);
    const kn = await keptLeg(null, { stale: false });
    ok(told(kn) === '' && kn.binding === 0 && kn.worlds === 0 && kn.newHooks === 0, 'B-23e3 SHAPE A: a commit whose outer wrapper is NOT stale (a new window, armed by itself) gets nothing more than the asks — no binding again, no second reporter', kn);
    const ka = await keptLeg(null, { commitUrl: 'https://site.example/page?state=s1' });
    ok(told(ka) === 'CTL-1:quiet,CTL-2:doc' && ka.worlds === 1, 'B-23e3 SHAPE A (r10006 R2): a page whose first script rewrote its own address before the watch looked (the commit said ?state=…, the page now says no query) is still the kept window — re-pointed, its reporter put', ka);
    const kq = await keptLeg(null, { outerId: 'none' });
    ok(told(kq) === '' && kq.worlds === 0, 'B-23e3 SHAPE A (r10006 small (1)): no stamp of the arm stands on the prototype (the page replaced the function) — nothing told, nobody quieted', kq);
    const dsK = fs.readFileSync(path.join(REPO, DS_FILE), 'utf8');
    const MK = mutantCopies('browser-passkey-kept-window', REPO);
    const noTell = MK.write(DS_FILE, anchored(anchored(dsK, DOC_LINE, '', 'kept: no doc'), QUIET_LINE, '', 'kept: no quiet'), 'kept-no-tell');
    const kr1 = await keptLeg(noTell);
    ok(told(kr1) === '', 'B-23e3 SHAPE A RED «the reach without the telling»: no «doc», no «quiet» — the standing wrapper still speaks to the dead document (the pure leg: nothing reaches the current one)', kr1);
    const wrapsAgain = MK.write(DS_FILE, anchored(anchored(dsK, DOC_LINE, "    await call(w, 'Runtime.evaluate', { expression: pkSource(w, e), contextId: Number(ctx), returnByValue: true }, sid);", 'kept: wraps again'), QUIET_LINE, '', 'kept: wraps again, no quiet'), 'kept-wraps-again');
    const kr2 = await keptLeg(wrapsAgain);
    ok(kr2.newHooks >= 1 && told(kr2) === '', 'B-23e3 SHAPE A RED «the reach that wraps again»: a new hook evaluated into the kept window — a third stamp, and the two standing wrappers still each say it (two reports for one ask)', kr2);
    const docEvery = MK.write(DS_FILE, anchored(dsK, QUIET_LINE, "    for (const id of all) if (id !== outer) await ask(id, 'doc');", 'kept: doc to every stamp'), 'kept-doc-every');
    const kr3 = await keptLeg(docEvery);
    ok(told(kr3) === 'CTL-1:doc,CTL-2:doc', 'B-23e3 SHAPE A RED «the document told to every stamp, no quiet» (r10006 small (4)): both wrappers speak to the current document — the outer calls the inner, TWO reports for one ask (the pure leg reads the two starts)', kr3);
    const addrAsWas = MK.write(DS_FILE, anchored(dsK, '    const all = await pkFindAll(w, sid, Number(ctx));', "    const r = await call(w, 'Runtime.evaluate', { expression: 'String(document.URL)', contextId: Number(ctx), returnByValue: true }, sid);\n    const at = r && r.result && r.result.result ? r.result.result.value : null;\n    if (typeof at !== 'string' || at !== url || e.sid !== sid) return null;\n    const all = await pkFindAll(w, sid, Number(ctx));", 'kept: the address check as it was'), 'kept-address-check');
    const kr4 = await keptLeg(addrAsWas, { commitUrl: 'https://site.example/page?state=s1' });
    ok(told(kr4) === '' && kr4.worlds === 0, 'B-23e3 SHAPE A RED «the address check as it was» (R2): the page that rewrote its address is skipped — its asks lost for good while the kb said they are seen', kr4);
    const quietAll = MK.write(DS_FILE, anchored(dsK, '    if (!outer) return { stamps: all.length, outer: 0 };   // nothing of this arm stands there: nothing to point, nothing quieted', "    if (!outer) { for (const id of all) await ask(id, 'quiet'); return { stamps: all.length, outer: 0 }; }", 'kept: quiet with no outer'), 'kept-quiet-all');
    const kr5 = await keptLeg(quietAll, { outerId: 'none' });
    ok(told(kr5) === 'CTL-1:quiet,CTL-2:quiet', 'B-23e3 SHAPE A RED «quieted with no outer» (small (1)): a page that replaced the function gets every wrapper of the arm silenced by a road that then tells no one', kr5);
    // 主开发 r10006 R1: ONE ASK, ONE RECORD AT A SECOND COMMIT — the inner, told «quiet», stays stale for the life of its realm; the outer,
    // told «doc», is not. A second main-frame commit on the same realm: no second reporter. RED: the road on ANY stamp's «stale»
    const secondLeg = async (modPath) => {
      const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      const e = X.w().targets.get('T1'), slot = X.w().pkSlot, st = { 'CTL-1': 1, 'CTL-2': 1 }, verbs = [];
      X.world.docSlots = [slot, slot];
      X.world.hook = (args, id) => { const [k, v] = args; verbs.push({ id, v }); if (k !== e.pk.key) return -2; if (v === 'stale') return st[id]; if (v === 'outer') return id === 'CTL-2' ? 1 : 0; if (v === 'doc') st[id] = 0; return 1; };
      const w0 = X.calls('Page.createIsolatedWorld').length;
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page', loaderId: 'L2' } } });
      await until2(() => !!e.pk.keptRun, 1000); const run1 = e.pk.keptRun; await run1;
      const w1 = X.calls('Page.createIsolatedWorld').length, v1 = verbs.length;
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page#two', loaderId: 'L3' } } });
      await until2(() => e.pk.keptRun !== run1, 1000); await e.pk.keptRun;   // r10036 (2): the second road's own end, by order
      const out = { first: w1 - w0, second: X.calls('Page.createIsolatedWorld').length - w1, asked: verbs.slice(v1).map((x) => `${x.id}:${x.v}`) };
      X.D.shutdown();
      return out;
    };
    const k2 = await secondLeg(null);
    ok(k2.first === 1 && k2.second === 0, 'B-23e3 SHAPE A (r10006 R1): a SECOND main-frame commit on the same kept realm — the outer already speaks to the current document, so no second reporter (one ask, one record)', k2);
    const anyStale = MK.write(DS_FILE, anchored(dsK, "    if ((await ask(outer, 'stale')) !== 1) return { stamps: all.length, stale: 0 };   // its document is this window's: a new window, or this road already ran (never a second reporter)", "    { let n = 0; for (const id of all) if ((await ask(id, 'stale')) === 1) n++; if (!n) return { stamps: all.length, stale: 0 }; }", 'kept: any stamp stale'), 'kept-any-stale');
    const k2r = await secondLeg(anyStale);
    ok(k2r.first === 1 && k2r.second === 1, 'B-23e3 SHAPE A RED «the road on ANY stamp\'s stale» (R1): the quiet inner is stale for good, so the second commit puts a SECOND reporter on the live document — two records, two prompts for one ask', k2r);
    // 主开发 r10006 THE MUST: A COMMIT HEARD WHILE THE TAB's OWN ARM IS STILL OUT (the pairing held open) is remembered and its road run when
    // the arm ends: after the pairing returns, the outer told the document, the inner quiet, the reporter put. RED: the guard as it was
    const owedLeg = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.chrome = chrome6(); X.world.chrome.envWords = true; X.world.rtt = 1;
      X.world.hold = new Set(['WebAuthn.addVirtualAuthenticator']); X.world.held = [];
      X.D.arm(PID); await until2(() => X.world.held.length > 0, 2000);   // the arm's pairing is out: armed set, its arm not ended
      const e = X.w().targets.get('T1'), slot = X.w().pkSlot, verbs = [];
      const outAtCommit = !!(e && e.pk.armed && e.pk.arming);
      X.world.docSlots = [slot, slot];
      X.world.hook = (args, id) => { const [k, v] = args; verbs.push({ id, v }); if (k !== e.pk.key) return -2; if (v === 'stale') return 1; if (v === 'outer') return id === 'CTL-2' ? 1 : 0; return 1; };
      const w0 = X.calls('Page.createIsolatedWorld').length;
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page', loaderId: 'L2' } } });
      await until2(() => !!e.pk.keptOwed, 1000);   // r10036 (2): the commit REMEMBERED — while the pairing is held nothing is asked of it
      const askedWhileOut = verbs.length;
      X.world.hold = null; for (const f of X.world.held.splice(0)) f();   // the pairing answers: the arm ends
      await until2(() => !e.pk.arming && e.pk.armDone, 1000); await (e.pk.keptRun || null);   // the arm's end, then the remembered road's own end (none, in the red)
      const out = { outAtCommit, askedWhileOut, told: told({ verbs }), worlds: X.calls('Page.createIsolatedWorld').length - w0, ended: !e.pk.arming && !!e.pk.armed };
      X.D.shutdown();
      return out;
    };
    const ko = await owedLeg(null);
    ok(ko.outAtCommit && ko.askedWhileOut === 0 && ko.ended && ko.told === 'CTL-1:quiet,CTL-2:doc' && ko.worlds >= 1, 'B-23e3 SHAPE A (r10006 THE MUST): a commit heard while the tab\'s own arm was still out (its pairing held) — remembered, and when the arm ended its road ran: the outer told the document, the inner quiet, the reporter put', ko);
    const asWas = MK.write(DS_FILE, anchored(dsK, "    if (e.pk.arming) { e.pk.keptOwed = { fid, url }; return { owed: true }; }   // r10006: remembered — the arm's end runs it", '    if (e.pk.arming) return null;', 'kept: the guard as it was'), 'kept-guard-as-was');
    const kor = await owedLeg(asWas);
    ok(kor.outAtCommit && kor.ended && kor.told === '', 'B-23e3 SHAPE A RED «the guard as it was» (r10006 THE MUST): the commit heard during the pairing is dropped for good — the standing wrapper keeps the dead document, every later ask of that window reaches no one', kor);
    // 主开发 r10036 (2): ONE REPORTER A DOCUMENT, BY CONSTRUCTION — not by the order of commits. (i) TWO ROADS AT ONCE on one tab, both
    // reading the outer «stale» before either tells it; (ii) THE ARM's OWN REACH on a kept realm that shows ONE stamp puts a reporter, then
    // the remembered commit's road puts another. Each ends with ONE reporter on the current document. RED: the put's mark cut
    const twoRoads = async (modPath) => {
      const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      const e = X.w().targets.get('T1'), slot = X.w().pkSlot;
      X.world.docSlots = [slot, slot];
      X.world.hook = (args, id) => { const [k, v] = args; if (k !== e.pk.key) return -2; if (v === 'stale') return 1; if (v === 'outer') return id === 'CTL-2' ? 1 : 0; return 1; };   // stale until the end: both roads go all the way
      const w0 = X.calls('Page.createIsolatedWorld').length;
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page', loaderId: 'L2' } } });
      await until2(() => !!e.pk.keptRun, 1000); const r1 = e.pk.keptRun;
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page#again', loaderId: 'L3' } } });
      await until2(() => e.pk.keptRun !== r1, 1000); const r2 = e.pk.keptRun;
      await Promise.all([r1, r2]);
      const out = { roads: r1 !== r2, reporters: X.calls('Page.createIsolatedWorld').length - w0 };
      X.D.shutdown();
      return out;
    };
    const sameDocAgain = async (modPath) => {
      // the order the readers named, by its effect: a road reaches a document that ALREADY holds this arm's reporter (the arm's own reach
      // put it, or an earlier road did) — the outer still reads stale (the stand-in never flips it), so only the mark can refuse the put
      const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      const e = X.w().targets.get('T1'), slot = X.w().pkSlot;
      X.world.docSlots = [slot, slot];
      X.world.hook = (args, id) => { const [k, v] = args; if (k !== e.pk.key) return -2; if (v === 'stale') return 1; if (v === 'outer') return id === 'CTL-2' ? 1 : 0; return 1; };
      const w0 = X.calls('Page.createIsolatedWorld').length;
      const commit = () => X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page', loaderId: 'L2' } } });
      commit(); await until2(() => !!e.pk.keptRun, 1000); const r1 = e.pk.keptRun; await r1;
      const first = X.calls('Page.createIsolatedWorld').length - w0;
      commit(); await until2(() => e.pk.keptRun !== r1, 1000); await e.pk.keptRun;   // the same document's road again
      const out = { first, reporters: X.calls('Page.createIsolatedWorld').length - w0, marks: [...(e.pk.reporterAt || new Map()).values()].map((m) => String(m).split('|')[0]) };
      X.D.shutdown();
      return out;
    };
    const tr = await twoRoads(null), ro = await sameDocAgain(null);
    ok(tr.roads && tr.reporters === 1 && ro.first === 1 && ro.reporters === 1, 'B-23e3 SHAPE A (r10036 (2)) ONE REPORTER A DOCUMENT, BY CONSTRUCTION: two roads at once on one tab, and a road reaching a document that already holds this arm\'s reporter (the arm\'s own reach, or an earlier road) — each ends with ONE reporter on the current document (the second put refused by the document\'s mark)', { tr, ro });
    const noMark = MK.write(DS_FILE, anchored(dsK, '    if (mark && at.get(String(fid)) === mark) return false;\n', '', 'kept: no mark at the put'), 'kept-no-mark');
    const trR = await twoRoads(noMark), roR = await sameDocAgain(noMark);
    ok(trR.reporters === 2 && roR.reporters === 2, 'B-23e3 SHAPE A RED «no mark at the put» (r10036 (2)): each order puts a SECOND reporter on the same document — two records, two prompts for one ask', { trR, roR });
    // 主开发 r10081 (e): THE REPORTER-STANDS STATE on the stand-ins (the hub's own read, X.D._reporterOn): set ONCE, only when the
    // reporter's evaluate has succeeded; per DOCUMENT; «no» after a navigation until a reporter stands on the new document; «no» when the
    // reporter's evaluate failed. REDs: a setter before the evaluate (it says «yes» over a reporter that never stood); a flag that
    // outlives a navigation (it says «yes» over the document before)
    const stateLeg = async (modPath) => {
      const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      const e = X.w().targets.get('T1'), on = () => X.D._reporterOn(PID, 'T1') === true;
      await until2(() => (on() ? true : null), 1000);   // the arm's own reach put the reporter on the document the browser names
      const afterArm = on();
      X.world.docSlots = [X.w().pkSlot];
      X.world.hook = (args) => { const [k, v] = args; if (k !== e.pk.key) return -2; return v === 'pending' ? [] : 1; };   // the one stamp: outer, stale
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page', loaderId: 'L2' } } });
      await until2(() => (e.pk.loaderOf && e.pk.loaderOf.get('T1') === 'L2' ? true : null), 1000);
      const afterNav = on();   // the commit heard: what stood, stood on the document before
      await until2(() => !!e.pk.keptRun, 1000); const r1 = e.pk.keptRun; await r1;
      const afterRoad = on();
      X.world.reporterFails = true;   // the next reporter's own evaluate answers «false»: it does not stand
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/page#3', loaderId: 'L3' } } });
      await until2(() => e.pk.keptRun !== r1, 1000); await e.pk.keptRun;
      const afterFailed = on();
      X.D.shutdown();
      return { afterArm, afterNav, afterRoad, afterFailed };
    };
    const sg = await stateLeg(null);
    ok(sg.afterArm && !sg.afterNav && sg.afterRoad && !sg.afterFailed, 'B-23e3 SHAPE A (r10081 (e)) THE REPORTER-STANDS STATE: «yes» once the arm\'s reporter stood (its evaluate succeeded) on the document the browser names; «no» at a commit to a new document; «yes» once the road\'s reporter stood there; «no» when the next reporter\'s evaluate failed', sg);
    const SET_LINE = "    if (stood && mark) (e.pk.reporterStands || (e.pk.reporterStands = new Map())).set(String(fid), mark);\n", PUT_LINE = "    const iso = await call(w, 'Page.createIsolatedWorld', { frameId: fid, worldName: w.pkWorld }, sid);\n";
    const setEarly = MK.write(DS_FILE, anchored(anchored(dsK, SET_LINE, '    if (false) { /* RED: the setter moved ahead of the put */ }\n', 'state: no setter after'), PUT_LINE, "    if (mark) (e.pk.reporterStands || (e.pk.reporterStands = new Map())).set(String(fid), mark);\n" + PUT_LINE, 'state: the setter before the evaluate'), 'state-set-early');
    const sgE = await stateLeg(setEarly);
    ok(sgE.afterFailed === true, 'B-23e3 SHAPE A RED «the setter before the evaluate» (r10081 (e)): the state says «yes» over a reporter whose evaluate failed', sgE);
    const outlives = MK.write(DS_FILE, anchored(dsK, "    return !!doc && !!e.pk.reporterStands && e.pk.reporterStands.get(fid) === doc + '|' + e.pk.binding;", '    return !!e.pk.reporterStands && !!e.pk.reporterStands.get(fid);', 'state: a flag per tab'), 'state-outlives');
    const sgO = await stateLeg(outlives);
    ok(sgO.afterNav === true, 'B-23e3 SHAPE A RED «a flag that outlives a navigation» (r10081 (e)): the state says «yes» over the document before', sgO);
  }
}

clearInterval(keepAlive);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
