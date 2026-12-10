#!/usr/bin/env node
// A DOCUMENT THE HOOK REACHED LATE (B-23e3 ROAD (ii)) — split from test-browser-passkey-first-doc (主开发 r10966 T6: that suite read 9.4 s
// alone and quiet at 38f94f9fb after five rounds of growth, and no suite boards past ten seconds). ROAD (ii), its FOLLOW (主开发 r10547) and
// its TINY FOLLOW (r10648) moved here VERBATIM: the late mark believed only on what the hub did or on this version's own answer — the
// release 2.369.439's own hook (scripts/fixtures/passkey-hook-release-439.txt, frozen) stands in for an older one. With them came the fake
// realm and the fake CDP world's helper block WHOLE, as r10100 (3) moved it (sock2 / world2 and the helpers they read; the block's helpers
// read each other). The checker: the suite's own ok(), guarded — a swapped call (a name that is not a string) throws.
// In-process, no network, no real browser.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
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

console.log('B-23e3 ROAD (ii): a document the hook reached late (moved from test-browser-passkey-first-doc, 主开发 r10966 T6)');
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
  function world2({ modPath = null, holders = 'human', store = null, hostId = null, print = true, rearmMs = 20, url = 'ws://fake', ep = null, drainMs = null, beatMs = null, holdMaxMs = null, two = false /* ⑨r8: a second tab T2 */, callTimeoutMs = null, enableTimeoutMs = null /* r10648 (4) */, leftMax = null /* B-97ae round 2 */, names = null /* r9274: each holder's own tabs (browserKey → tab ids, read at each ask: a leg may name a tab the person's later) */ } = {}) {
    const world = { sockets: 0, refuse: false, pending: [], print, two, said: [], ended: [] /* ⑨r10: forYou.ended */, H: { human: holders !== 'agent', agent: holders !== 'human' } };
    const f = sock2(world);
    let clock = 1_000_000;
    const listeners = new Set(), items = [], events = [];
    const keeper = { profile: () => ({ id: PID, label: 'Mine' }), cdpEndpointFor: async (pid, o) => { (world.eps = world.eps || []).push(!!(o && o.fresh)); return ep || (hostId ? { ok: false, code: 'remote', error: 'the browser runs on another machine' } : { ok: true, url }); }, viewersFor: () => world.viewers || 0 /* B-346d: the live views watching it now */ /* the keeper's own answers (its hostId branch is ITS — the machine handle's) */, onLease: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
      browserOf: () => ({ state: 'ready', launch: 'attach', displaySession: { id: 'da-0000x2', display: ':1' }, ...(hostId ? { hostId } : {}) }), setFor: (bk) => (bk === CK ? { attachments: [{ profileId: PID }] } : null), ephemeralFor: () => null };
    const holdersOf = () => [...(world.H.agent ? [{ browserKey: CK, sessionId: 's-c', ephemeral: false }] : []), ...(world.H.human ? [{ browserKey: HK, sessionId: null, ephemeral: false, human: true, input: 'user' }] : [])];
    const passkeys = store ? { read: () => store.file, write: (o) => { store.file = JSON.parse(JSON.stringify(o)); }, cipher: store.cipher } : null;
    const mkD = () => { const d = require(modPath || path.join(REPO, 'src/server/browser-dialogs.js')).create({ keeper, WebSocketImpl: f.FakeWS, log: { warn: (l) => world.said.push(String(l)), log() {} }, now: () => clock, holdersOf, ...(drainMs != null ? { drainMs } : {}), ...(beatMs != null ? { holdBeatMs: beatMs } : {}), ...(holdMaxMs != null ? { holdMaxMs } : {}), ...(callTimeoutMs != null ? { callTimeoutMs } : {}), ...(enableTimeoutMs != null ? { enableTimeoutMs } : {}), ...(leftMax != null ? { leftMax } : {}), leaseCountOf: () => holdersOf().length, passkeys,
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
  // B-23e3 ROAD (ii) (主开发 r9787, r9819 (A), r10225): A DOCUMENT THE HOOK REACHED LATE. The arm's reach puts the hook into a document
  // already running; the hook keeps that document's own age at its entry and answers it («reached»); the tab's current document is
  // marked. LAW (1): «none» is never said of it where the product says «none» in words — the status and cancel answer the unknown form
  // with its own words (r10225 (2): what is known, never that a request existed) — while a verb's block that prints nothing for none
  // prints nothing for it either (unless the page is stuck); a commit to a new document ends the mark (no lapse: r10225 (3)).
  // LAW (2): the pending list is read AFTER the reporter is in; an end heard before its record existed leaves no record that never ends.
  // LAW (4): the age is the one the document's own realm read («reached at N ms»); a hook the new-document script put in answers none
  {
    const DSR = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8'), MR = mutantCopies('browser-passkey-road-two', REPO);
    // r10547 M1: this version's hook answers «reached» in its own shape (PK.REACHED_SHAPE); `late: false` = a hook the new-document script
    // put in before any page script
    const tag = (ms, late = true) => ({ v: PK.REACHED_SHAPE, late, ms });
    // the arm over the fake world: `fresh` = no hook found in the live document (the hub puts it in itself: pkReach's fresh install);
    // `hook` = a stand-in hook's verbs (the release's own, below); `between` = a commit heard while the arm asks the page (r10547 R1)
    const armLate = async (modPath, { reached = tag(137), fresh = false, hook = null, between = false } = {}) => {
      const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
      if (fresh) X.world.docSlots = [];
      X.world.hook = hook || ((args) => { const v = args[1]; if (v === 'pending' && between) setTimeout(() => X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/moved', loaderId: 'L8' } } }), 0); return v === 'reached' ? reached : v === 'pending' ? [] : 1; });
      const evs = []; X.D.onChange((ev) => evs.push(ev));
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      const e = X.w().targets.get('T1');
      await until2(() => (X.D._reporterOn(PID, 'T1') === true ? true : null), 1000);
      return { X, e, evs };
    };
    const roadLeg = async (modPath, opts = {}) => {
      const { X, e } = await armLate(modPath, opts);
      const log = X.f.log;
      const iRep = log.findIndex((m) => m.method === 'Runtime.evaluate' && /function installReporter\(/.test(String(m.params.expression)));
      const iPend = log.findIndex((m) => m.method === 'Runtime.callFunctionOn' && verbOf(m) === 'pending');
      const quiet = X.D.passkeyIn(PID, null), said = X.D.passkeyIn(PID, null, { late: true }), cancel = await X.D.cancelPasskey({ profileId: PID });
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/next', loaderId: 'L9' } } });
      await until2(() => (e.pk.loaderOf && e.pk.loaderOf.get('T1') === 'L9' ? true : null), 1000);
      const afterNav = X.D.passkeyIn(PID, null, { late: true });
      X.D.shutdown();
      return { lateSet: !!e.pk.late, marked: e.pk.late ? e.pk.late.ms : null, quiet: quiet.state, said: said.state, saidV: said, why: said.why || null, reachedMs: said.reachedMs, text: PK.passkeyBlock(said).text || null, cancel: { state: cancel.state, text: cancel.text }, order: iRep >= 0 && iPend > iRep, afterNav: afterNav.state };
    };
    const rd = await roadLeg(null);
    ok(rd.marked === 137 && rd.quiet === 'none' && rd.said === 'unknown' && rd.why === PK.FIRST_UNSEEN && rd.reachedMs === 137 && /^The first 137 ms of a page in this browser were not watched, so a passkey request made then would show no banner and no Cancel\./.test(String(rd.text)) && rd.cancel.state === 'unknown' && rd.cancel.text === rd.text && rd.afterNav === 'none',
      'B-23e3 ROAD (ii) (r9787 (1), (4); r10225 (1)-(3)) A DOCUMENT THE HOOK REACHED LATE: the tab\'s current document is marked with the age the hook read at its entry (137 ms); the status and cancel say the unknown form in its own words (never «none», never that a request existed); a verb\'s block that prints nothing for none prints nothing (no stuck page); a commit to a new document ends the mark (no lapse)', rd);
    ok(rd.order === true, 'B-23e3 ROAD (ii) (r9787 (2)) THE PENDING LIST IS READ AFTER THE REPORTER IS IN (the arm\'s reach, by the command log)', rd);
    const born = await roadLeg(null, { reached: tag(null, false) });
    ok(born.marked === null && born.said === 'none', 'B-23e3 ROAD (ii) (r9787 (4)): a hook the new-document script put in answers no age, and its document is never marked — «none» stays true there', born);
    const noMark = await roadLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, '    e.pk.late = { doc: doc0, ms: PK.reachedMsOf(ms) };\n', '', 'road: no mark'), 'road-no-mark'));
    ok(noMark.said === 'none' && noMark.cancel.text === PK.NONE_TEXT, 'B-23e3 ROAD (ii) RED «the mark cut»: the late document is said as «none» — by the status and by cancel\'s words', noMark);
    const readEarly = await roadLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, '    if (arm) {\n      await pkArmReporter(w, e, ctx, sid);', "    if (arm) {\n      await call(w, 'Runtime.callFunctionOn', { objectId: f.ctl, functionDeclaration: PK.CTL_FN, arguments: [{ value: e.pk.key }, { value: 'pending' }, { value: 0 }], returnByValue: true }, sid);   // RED: the list read before the reporter\n      await pkArmReporter(w, e, ctx, sid);", 'road: read early'), 'road-read-early'));
    ok(readEarly.order === false, 'B-23e3 ROAD (ii) RED «the list read before the reporter»: the command log shows the pending read ahead of the reporter\'s put', readEarly);
    // LAW (2), its second half: an ask whose start came before the reporter is named by the pending list; its END is heard before the list
    // is recorded (the arm still pairing). No record of it may stay pending
    const endLeg = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.hold = new Set(['WebAuthn.addVirtualAuthenticator']); X.world.held = [];
      X.world.hook = (args) => { const v = args[1]; return v === 'pending' ? [{ ev: 'start', id: 7, kind: 'get', rpId: 'site.example', origin: 'https://site.example', age: 5 }] : v === 'reached' ? 40 : 1; };
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open');
      const listed = await until2(() => (X.f.log.some((m) => m.method === 'Runtime.callFunctionOn' && verbOf(m) === 'pending') ? true : null), 1000);
      const holding = await until2(() => (X.world.held.length ? true : null), 1000);   // the pairing held: the list is not recorded yet
      X.say({ ev: 'end', id: 7, outcome: 'error', name: 'NotAllowedError' });   // its end, heard before its record
      await sleep2(20); free7(X);
      await until2(() => (X.w().targets.get('T1').pk.armDone ? true : null), 1000);
      const recs = X.w().targets.get('T1').pk.records.filter((r) => r.n === 7);
      X.D.shutdown();
      return { listed: !!listed, holding: !!holding, recs: recs.length, pending: recs.filter((r) => r.outcome === 'pending').length };
    };
    const el = await endLeg(null);
    ok(el.listed && el.holding && el.pending === 0, 'B-23e3 ROAD (ii) (r9787 (2)) NO RECORD THAT NEVER ENDS: an ask named by the pending list whose end was heard before the list was recorded leaves no pending record', el);
    const elRed = await endLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, "      if (e.pk.endedEarly && e.pk.endedEarly.has(`${p.ctx}:${ev.id}`)) continue;   // …nor one whose end was heard before it was recorded\n", '', 'road: end forgotten'), 'road-end-forgotten'));
    ok(elRed.pending === 1, 'B-23e3 ROAD (ii) RED «the early end forgotten»: the list makes a pending record whose end already came — it never ends', elRed);

    // r10648 (3): the same scene, and the tab COMMITS before the list is recorded — the old document's context is destroyed (Chrome's order:
    // the commit, then its contexts go). Its early end is forgotten at the commit, so only the context's own death keeps a record off it
    const goneLeg = async (modPath) => {
      const X = world2({ holders: 'agent', store: VAULT5(), print: false, ...(modPath ? { modPath } : {}) });
      X.world.hold = new Set(['WebAuthn.addVirtualAuthenticator']); X.world.held = [];
      X.world.hook = (args) => { const v = args[1]; return v === 'pending' ? [{ ev: 'start', id: 7, kind: 'get', rpId: 'site.example', origin: 'https://site.example', age: 5 }] : 1; };
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open');
      const listed = await until2(() => (X.f.log.some((m) => m.method === 'Runtime.callFunctionOn' && verbOf(m) === 'pending') ? true : null), 1000);
      const holding = await until2(() => (X.world.held.length ? true : null), 1000);
      X.say({ ev: 'end', id: 7, outcome: 'error', name: 'NotAllowedError' });
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/next', loaderId: 'L9' } } });
      X.f.push({ method: 'Runtime.executionContextDestroyed', sessionId: 'S-T1', params: { executionContextId: 7 } });
      await sleep2(20); free7(X);
      await until2(() => (X.w().targets.get('T1').pk.armDone ? true : null), 1000);
      const recs = X.w().targets.get('T1').pk.records.filter((r) => r.n === 7);
      X.D.shutdown();
      return { listed: !!listed, holding: !!holding, pending: recs.filter((r) => r.outcome === 'pending').length };
    };
    const gone = await goneLeg(null);
    ok(gone.listed && gone.holding && gone.pending === 0, 'B-23e3 ROAD (ii) TINY FOLLOW (r10648 (3)): an ask the list names, ended early, on a tab that then commits — its context gone, no pending record is left on it', gone);
    const goneRed = await goneLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, '      if (!e.pk.ctxs.has(Number(p.ctx))) continue;', '      /* RED: the follow as lined — no look at the context */', 'road: gone context kept'), 'road-gone-context'));
    ok(goneRed.pending === 1, 'B-23e3 ROAD (ii) TINY FOLLOW RED «the follow as lined» (r10648 (3)): the list makes a pending record on a context that is gone — it never ends', goneRed);

    // ── ROAD (ii)'s FOLLOW (主开发 r10547, its FULL round's must and laws) ──
    // M1 — THE MARK STANDS ON WHAT THE HUB ITSELF DID, OR ON AN ANSWER ONLY THIS VERSION'S HOOK GIVES. After an update the hub re-arms
    // the hooks standing in open pages: they are the OLDER release's code. THE STAND-IN FOR AN OLDER VERSION IS THAT VERSION'S OWN CODE —
    // the release 2.369.439's installHook, frozen as a fixture, put into a stand-in realm; the watch's verbs reach its own ctl (the
    // re-key a real re-arm does through REARM_FN is the fake world's own answer, so the leg hands the hook its own key)
    const OLD_HOOK = fs.readFileSync(path.join(REPO, 'scripts/fixtures/passkey-hook-release-439.txt'), 'utf8');
    const oldInstall = new Function(`${OLD_HOOK}\nreturn installHook;`)();
    // r10648 (1): «never edited» BY A TEST — the body (after the five header lines) pinned by its bytes, as read from the release's own file
    // (660648051:src/browser-passkey.js, installHook's 156 lines): an edit that keeps the 0 answer is red here
    const OLD_BODY = OLD_HOOK.split('\n').slice(5).join('\n'), OLD_PIN = '34442a7ebe054ebc5ef676e9b1a5fb533c1cf223e620df022fd4c41ee5af8b7b';
    const pinOf = (t) => crypto2.createHash('sha256').update(t, 'utf8').digest('hex');
    const ANY_LINE = '      if (putLate || (got && got.late)) pkMarkLate(e, ctx, doc0, got && got.late ? got.ms : null);\n';
    const oldLeg = async (modPath) => {
      const r = fakeRealm(); const put = oldInstall(r.G, r.cfg);
      const own = typeof r.box.ctl === 'function' ? r.box.ctl(r.cfg.key, 'reached', 0) : 'no ctl';
      const leg = await roadLeg(modPath, { hook: (args) => r.box.ctl(r.cfg.key, args[1], args[2]) });
      return { put, own, ...leg, saidV: undefined };
    };
    const old = await oldLeg(null);
    ok(pinOf(OLD_BODY) === OLD_PIN && pinOf(OLD_BODY.replace('return 0;', 'return 1;')) !== OLD_PIN, 'B-23e3 ROAD (ii) TINY FOLLOW (r10648 (1)): the frozen hook is the release .439\'s own BY ITS BYTES — its body\'s sha256 pinned; one changed answer is another hash (its red)', { got: pinOf(OLD_BODY), pin: OLD_PIN });
    ok(old.put === true && old.own === 0 && old.lateSet === false && old.said === 'none' && old.cancel.text === PK.NONE_TEXT,
      'B-23e3 ROAD (ii) FOLLOW (r10547 M1): the release 2.369.439\'s OWN hook (frozen) answers «reached» with 0, a verb it does not know; a re-arm that finds it standing marks nothing — the status and cancel say «none», as true of a document hooked from its start', old);
    const oldRed = await oldLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, ANY_LINE, "      { const ms = a && a.result && a.result.result ? a.result.result.value : null; if (typeof ms === 'number' && Number.isFinite(ms)) pkMarkLate(e, ctx, doc0, ms); }   // RED: road (ii) as lined — any number read as an age\n", 'road: any number an age'), 'road-any-number'));
    ok(oldRed.marked === 0 && oldRed.said === 'unknown' && /^The first 0 ms of a page in this browser were not watched/.test(String(oldRed.text)),
      'B-23e3 ROAD (ii) FOLLOW RED «road (ii) as lined» (r10547 M1): the old hook\'s 0 is read as an age — a document hooked from its start is said «The first 0 ms … were not watched»', oldRed);
    // M1, the hub's own half: where the hub ITSELF put the hook into a running document, the mark needs no answer (the age an ornament)
    const fr = await roadLeg(null, { fresh: true });
    const frNoAge = await roadLeg(null, { fresh: true, reached: tag(null) });   // a clock the page broke: no age
    const frLost = await roadLeg(null, { fresh: true, reached: 1 });   // an answer not in the shape (lost on the way): the hub still knows
    ok(fr.lateSet && fr.marked === 137 && frNoAge.lateSet && frNoAge.marked === null && /^The start of a page in this browser was not watched, so a passkey request made then would show no banner and no Cancel\./.test(String(frNoAge.text)) && frNoAge.cancel.text === frNoAge.text && frLost.lateSet === true && frLost.said === 'unknown',
      'B-23e3 ROAD (ii) FOLLOW (r10547 M1): the hub\'s OWN install into a running document is marked late by what the hub did — with the age the page\'s clock gave (137 ms), with none when it gave none (the no-age words, status and cancel alike), and when the answer is not in the shape at all', { fr, frNoAge, frLost });
    const frRed = await roadLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, ANY_LINE, '      if (got && got.late) pkMarkLate(e, ctx, doc0, got.ms);   // RED: the mark only on the page\'s answer\n', 'road: only on the answer'), 'road-only-answer'), { fresh: true, reached: 1 });
    ok(frRed.lateSet === false && frRed.said === 'none', 'B-23e3 ROAD (ii) FOLLOW RED «the mark only on the answer» (r10547 M1): the hub\'s own late install goes unmarked when the page\'s answer is lost — «none» said of a document whose start nobody watched', frRed);
    // THE HOOK'S OWN HALF: the real installHook in a stand-in realm, late and not, then the verb through its keyed channel; a clock
    // the page broke (NaN, a throw) gives no age and the hook still goes in
    const half = (late, now) => { const r = fakeRealm(); if (now) r.G.performance = { now }; const put = PK.installHook(r.G, { ...r.cfg, late }); const ans = r.box.ctl(r.cfg.key, 'reached', 0); return { put, ans, read: PK.reachedOf(ans), wrongKey: r.box.ctl('x'.repeat(32), 'reached', 0) }; };
    const hLate = half(true, () => 1234.4), hBorn = half(false, () => 99), hNaN = half(true, () => NaN), hThrow = half(true, () => { throw new Error('a page broke its clock'); });
    ok(hLate.put === true && hLate.ans.v === PK.REACHED_SHAPE && hLate.read.late === true && hLate.read.ms === 1234 && hBorn.read.late === false && hBorn.read.ms === null && hNaN.put === true && hNaN.read.late === true && hNaN.read.ms === null && hThrow.put === true && hThrow.read.late === true && hThrow.read.ms === null && hLate.wrongKey === -2 && PK.reachedOf(0) === null && PK.reachedOf(1234) === null && PK.reachedOf(null) === null,
      'B-23e3 ROAD (ii) FOLLOW (r10547): THE HOOK\'S OWN HALF — the real installHook put in late answers «reached» in this version\'s shape with its realm\'s age (1234 ms), one put in by the new-document script answers late:false; a clock the page broke (NaN, a throw) gives no age and the hook still goes in; the verb answers only its key; a bare number (an older hook\'s) reads as nothing', { hLate, hBorn, hNaN, hThrow });
    const pkSrc2 = fs.readFileSync(path.join(REPO, 'src/browser-passkey.js'), 'utf8');
    const PKold = mutantCopies('browser-passkey-clock', REPO).load('src/browser-passkey.js', anchored(pkSrc2, "  if (cfg.late) { try { const n = G.performance && typeof G.performance.now === 'function' ? Number(G.performance.now()) : NaN; reachedAt = n >= 0 && n < 1e12 ? Math.round(n) : null; } catch (e) { reachedAt = null; } }\n", "  if (cfg.late) reachedAt = G.performance && typeof G.performance.now === 'function' ? Math.max(0, Math.round(G.performance.now())) : null;   // RED: road (ii) as lined\n", 'hook: the clock read bare'), 'hook-clock-bare');
    let thrown = null; try { const r = fakeRealm(); r.G.performance = { now: () => { throw new Error('a page broke its clock'); } }; PKold.installHook(r.G, { ...r.cfg, late: true }); } catch (err) { thrown = String(err && err.message); }
    ok(thrown === 'a page broke its clock', 'B-23e3 ROAD (ii) FOLLOW RED «the clock read bare» (road (ii) as lined): a page whose clock throws aborts the hook\'s install — no hook at all on that document', { thrown });
    // r10648 (2): while the reach reads the tab's document, a second arm of the same tab writes the SAME id — no commit: the mark stands
    // (every frame-tree answer held; while they wait — the reach's read among them — the SAME id is written; then they go)
    const sameLeg = async (modPath) => {
      const X = world2({ holders: 'agent', print: false, ...(modPath ? { modPath } : {}) });
      X.world.hold = new Set(['Page.getFrameTree']); X.world.held = [];
      X.world.hook = (args) => { const v = args[1]; return v === 'reached' ? tag(137) : v === 'pending' ? [] : 1; };
      const armP = X.D.arm(PID);
      const sends = () => X.f.log.filter((m) => m.method === 'Page.getFrameTree' && m.sessionId === 'S-T1').length;
      await until2(() => (sends() >= 2 ? true : null), 300);
      const n = sends(), t = X.w() && X.w().targets.get('T1');
      const pre = !!(t && t.pk.loaderOf && t.pk.loaderOf.get('T1'));
      if (t) (t.pk.loaderOf || (t.pk.loaderOf = new Map())).set('T1', 'L-T1');
      X.world.hold = null; X.world.held.splice(0).forEach((f) => f());
      await armP; await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 500);
      const e = X.w().targets.get('T1');
      await until2(() => (X.D._reporterOn(PID, 'T1') === true ? true : null), 1000);
      const said = X.D.passkeyIn(PID, null, { late: true });
      X.D.shutdown();
      return { sends: n, pre, filled: t ? 1 : 0, lateSet: !!e.pk.late, said: said.state };
    };
    const same = await sameLeg(null);
    ok(same.filled >= 1 && same.pre === false && same.lateSet === true && same.said === 'unknown', 'B-23e3 ROAD (ii) TINY FOLLOW (r10648 (2)): a second arm of the tab writes the SAME document id while the reach reads it — no commit, the late document is marked', same);
    const sameRed = await sameLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, '    if (meanwhile && meanwhile !== lo) return null;', '    if (meanwhile) return null;   /* RED: the follow as lined — any write a commit */', 'road: any write a commit'), 'road-any-write'));
    ok(sameRed.filled >= 1 && sameRed.pre === false && sameRed.lateSet === false && sameRed.said === 'none', 'B-23e3 ROAD (ii) TINY FOLLOW RED «any write a commit» (the follow as lined): the same id written by a second arm reads as a commit — the mark is missed, «none» said of a late document', sameRed);
    // R1 — the mark goes on the document that was reached: its id is taken before the asks; a commit heard between them is a new document
    const r1 = await roadLeg(null, { between: true });
    ok(r1.lateSet === false && r1.said === 'none', 'B-23e3 ROAD (ii) FOLLOW (r10547 R1): a commit heard while the arm asks the page — the reached document is gone, and the NEW one (hooked from its start) is never marked', r1);
    const r1Red = await roadLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, '    if (!(e.pk.loaderOf && e.pk.loaderOf.get(String(fid)) === doc0)) return;   // r10547 R1: a commit came between the reach and here — never on the new document\n', '    doc0 = (e.pk.loaderOf && e.pk.loaderOf.get(String(fid))) || doc0;   // RED: the document read after the asks (road (ii) as lined)\n', 'road: read after the asks'), 'road-read-after'), { between: true });
    ok(r1Red.lateSet === true && r1Red.said === 'unknown', 'B-23e3 ROAD (ii) FOLLOW RED «the document read after the asks» (r10547 R1): the new document, hooked from its start, is marked late', r1Red);
    // R2 — a cancel still cancels what can be cancelled: an autofill get passed to Chrome (it waits for nobody, so the verdict is «none»)
    // is cancelled as the release did; the late words come only when nothing was there to cancel
    const r2Leg = async (modPath) => {
      const sent = [];
      const { X, e } = await armLate(modPath, { hook: (args) => { const v = args[1]; sent.push(v); return v === 'reached' ? tag(137) : v === 'pending' ? [] : 1; } });
      X.say({ ev: 'start', id: 9, kind: 'get', rpId: 'site.example', origin: 'https://site.example', mediation: 'conditional' });
      await until2(() => (e.pk.records.some((x) => x.n === 9 && x.outcome === 'pending') ? true : null), 1000);
      const status = X.D.passkeyIn(PID, null, { late: true });
      const c = await X.D.cancelPasskey({ profileId: PID });
      const c2 = await X.D.cancelPasskey({ profileId: PID });
      X.D.shutdown();
      return { status: status.state, n: c.n, text: c.text, cancels: sent.filter((v) => v === 'cancel').length, then: { n: c2.n, state: c2.state || null, text: c2.text } };
    };
    const r2 = await r2Leg(null);
    ok(r2.status === 'unknown' && r2.n === 1 && r2.cancels === 1 && /^Cancelled the page's passkey request \(site\.example\)/.test(String(r2.text)) && r2.then.n === 0 && r2.then.state === 'unknown' && r2.then.text === PK.lateText(137),
      'B-23e3 ROAD (ii) FOLLOW (r10547 R2): on a late document a cancel still cancels what the hook holds (an autofill get passed to Chrome) and says so; the late words only when nothing was there to cancel', r2);
    const r2Red = await r2Leg(MR.write('src/server/browser-dialogs.js', anchored(DSR, "    const v = passkeyIn(pid, scopeFor(t));\n    if (v.state === 'unknown') return { ok: true, n: 0, state: 'unknown', ...(v.why ? { why: v.why } : {}), text: PK.passkeyBlock(v).text };   // B-23e3 (r10891): a known cause in its own words (UNKNOWN_TEXT otherwise, as before)\n", "    const v = passkeyIn(pid, scopeFor(t), { late: true });   // RED: road (ii) as lined — the late words before the loop\n    if (v.state === 'unknown') return { ok: true, n: 0, state: 'unknown', ...(v.why ? { why: v.why } : {}), text: v.why === PK.FIRST_UNSEEN ? PK.passkeyBlock(v).text : PK.UNKNOWN_TEXT };\n", 'road: cancel words first'), 'road-cancel-first'));
    ok(r2Red.n === 0 && r2Red.cancels === 0 && r2Red.text === PK.lateText(137), 'B-23e3 ROAD (ii) FOLLOW RED «road (ii) as lined» (r10547 R2): the late words come before the loop — the autofill get the release cancelled is left open', r2Red);
    // R3 + THE ROADS THAT SAY THE LATE FORM: a verb's block and the person's line on a STUCK page; the line read again where its inputs
    // move — the stuck verdict, and the tab's commit; the status route's text; the person's words in zh and ja
    const r3Leg = async (modPath) => {
      const { X, e, evs } = await armLate(modPath);
      const at = { profileId: PID, browserKey: CK, sessionId: 's-c' };
      const fact0 = X.D.passkeyFactOf(at), block0 = X.D.factFor({ ...at, consume: false });
      const n0 = evs.length;
      for (let i = 0; i < 3; i++) X.D.noteOutcome(PID, { state: 'timeout', browserKey: CK });
      const told = evs.slice(n0);
      const fact1 = X.D.passkeyFactOf(at), block1 = X.D.factFor({ ...at, consume: false });
      const n1 = evs.length;
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/next', loaderId: 'L9' } } });
      await until2(() => (e.pk.loaderOf && e.pk.loaderOf.get('T1') === 'L9' ? true : null), 1000);
      const atCommit = evs.slice(n1), fact2 = X.D.passkeyFactOf(at);
      X.D.shutdown();
      const pkOf = (f) => (f && f.passkey ? f.passkey : null);
      return { fact0: fact0 ? (pkOf(fact0) ? pkOf(fact0).why || pkOf(fact0).state : 'fact') : null, block0: block0 && block0.passkey ? block0.passkey.state : null,
        stuckTold: told.some((ev) => ev.kind === 'stuck') && told.some((ev) => ev.kind === 'passkey' && ev.targetId === 'T1'),
        person: pkOf(fact1) ? { why: pkOf(fact1).why || null, ms: pkOf(fact1).reachedMs, block: pkOf(fact1) } : null,
        verb: block1 && block1.passkey ? { why: block1.passkey.why || null, text: block1.passkey.text || null } : null,
        commitTold: atCommit.some((ev) => ev.kind === 'passkey' && ev.targetId === 'T1'), fact2: fact2 ? (pkOf(fact2) ? pkOf(fact2).why || pkOf(fact2).state : 'fact') : null };
    };
    const r3 = await r3Leg(null);
    const fillT = (tab) => (s0, p0) => String(tab[s0] || s0).replace(/\{(\w+)\}/g, (m, k) => (p0 && p0[k] !== undefined ? String(p0[k]) : m));
    const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
    const en = r3.person ? PK.passkeyWords(r3.person.block).line : null, zh = r3.person ? PK.passkeyWords(r3.person.block, fillT(ZH)).line : null, ja = r3.person ? PK.passkeyWords(r3.person.block, fillT(JA)).line : null;
    ok(r3.fact0 === null && r3.block0 === 'none' && !!r3.person && r3.person.why === PK.FIRST_UNSEEN && r3.person.ms === 137 && !!r3.verb && r3.verb.why === PK.FIRST_UNSEEN && r3.verb.text === PK.lateText(137) && r3.stuckTold === true && r3.commitTold === true && r3.fact2 === null,
      'B-23e3 ROAD (ii) FOLLOW (r10547 R3; the owed legs): a late document says nothing in a verb\'s block or to the person while its page answers; once the page is STUCK the verb\'s block and the person\'s line say the late form — the watch tells the tab again at the stuck verdict\'s change, and again at the commit that ends the mark, where the line goes', r3);
    ok(en === 'The first 137 ms of a page in this browser were not watched, so a passkey request made then would show no banner and no Cancel. If a page seems stuck, go to another page or close its tab.' && typeof zh === 'string' && zh !== en && zh.includes('137') && /页面/.test(zh) && typeof ja === 'string' && ja !== en && ja.includes('137') && /ページ/.test(ja),
      'B-23e3 ROAD (ii) FOLLOW (r10547 R4; the owed legs): the person\'s words name no «this page» — «a page in this browser», in en, zh and ja (each its own table\'s words, the age kept)', { en, zh, ja });
    // r10648 (4): a red of its own for each re-read
    const r3RedStuck = await r3Leg(MR.write('src/server/browser-dialogs.js', anchored(DSR, "    if (ev && (ev.kind === 'stuck' || ev.kind === 'held' || ev.kind === 'held-cleared')) lateTold(ev.profileId);\n", '', 'road: no re-read at stuck'), 'road-no-reread-stuck'));
    ok(r3RedStuck.stuckTold === false && r3RedStuck.commitTold === true, 'B-23e3 ROAD (ii) FOLLOW RED «no re-read at the stuck verdict» (r10547 R3, r10648 (4)): the page turned stuck and the late tab is not told again — a live view keeps its line from before', r3RedStuck);
    const r3RedCommit = await r3Leg(MR.write('src/server/browser-dialogs.js', anchored(DSR, " if (wasLate !== !!lateNow(e)) emit({ kind: 'passkey', profileId: w.profileId, targetId: e.targetId, state: PK.passkeyVerdict(e.pk.records, now()).state });", '', 'road: no re-read at commit'), 'road-no-reread-commit'));
    ok(r3RedCommit.stuckTold === true && r3RedCommit.commitTold === false, 'B-23e3 ROAD (ii) FOLLOW RED «no re-read at the commit» (r10547 R3, r10648 (4)): the late mark ended and nothing says so — a live view keeps the late line on the new page', r3RedCommit);
    // THE HELD KINDS (r10648 (4)): a second tab whose Page.enable never answers is HELD («held») — the late tab is told again there too
    const heldLeg = async (modPath) => {
      const X = world2({ holders: 'agent', print: false, two: true, enableTimeoutMs: 300, ...(modPath ? { modPath } : {}) });
      X.world.onSend = (m) => { X.world.hold = m.method === 'Page.enable' && m.sessionId === 'S-T2' ? new Set(['Page.enable']) : null; if (!X.world.held) X.world.held = []; };
      X.world.hook = (args) => { const v = args[1]; return v === 'reached' ? tag(137) : v === 'pending' ? [] : 1; };
      const evs = []; X.D.onChange((ev) => evs.push(ev));
      await X.D.arm(PID); await until2(() => X.w() && X.w().state === 'open'); await until2(X.armed, 1000);
      const e = X.w().targets.get('T1');
      await until2(() => (e.pk.late ? true : null), 1000);
      const held = await until2(() => (evs.some((ev) => ev.kind === 'held' && ev.targetId === 'T2') ? true : null), 2000);
      await sleep2(10);
      const at = evs.findIndex((ev) => ev.kind === 'held' && ev.targetId === 'T2');
      const told = at >= 0 && evs.slice(at).some((ev) => ev.kind === 'passkey' && ev.targetId === 'T1');
      X.D.shutdown();
      return { late: !!e.pk.late, held: !!held, told };
    };
    const hd = await heldLeg(null);
    ok(hd.late && hd.held && hd.told === true, 'B-23e3 ROAD (ii) TINY FOLLOW (r10547 R3, r10648 (4)): THE HELD KINDS — another tab of the browser is held at its enable («held»), and the late tab is told again', hd);
    const hdRed = await heldLeg(MR.write('src/server/browser-dialogs.js', anchored(DSR, "    if (ev && (ev.kind === 'stuck' || ev.kind === 'held' || ev.kind === 'held-cleared')) lateTold(ev.profileId);", "    if (ev && ev.kind === 'stuck') lateTold(ev.profileId);   /* RED: the held kinds cut */", 'road: held kinds cut'), 'road-held-cut'));
    ok(hdRed.late && hdRed.held && hdRed.told === false, 'B-23e3 ROAD (ii) TINY FOLLOW RED «the held kinds cut» (r10648 (4)): a hold moves the stuck verdict and the late tab is not told again', hdRed);
    // THE STATUS ROUTE's TEXT (src/routes/browser.js passkeyStatusReply): the block's own words — its RED the release's text for unknown
    const RB = require(path.join(REPO, 'src/routes/browser.js'));
    const RT = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
    const routeText = RB.passkeyStatusReply(rd.saidV, null).text;
    const RBold = mutantCopies('browser-route-status', REPO).load('src/routes/browser.js', anchored(RT, "v.state === 'unknown' ? (PK.passkeyBlock(v).text || PK.UNKNOWN_TEXT)", "v.state === 'unknown' ? PK.UNKNOWN_TEXT /* RED: the release's text */", 'route: unknown text'), 'route-unknown-text');
    const routeOld = RBold.passkeyStatusReply(rd.saidV, null).text;
    ok(routeText === PK.lateText(137) && routeOld === PK.UNKNOWN_TEXT, 'B-23e3 ROAD (ii) FOLLOW (the owed legs): the status route says a late document\'s own words (its RED: the release\'s text says «started before VibeSpace could watch» of it)', { routeText, routeOld });
  }
}

clearInterval(keepAlive);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
