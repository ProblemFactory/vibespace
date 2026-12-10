#!/usr/bin/env node
// THE PASSKEY HOOK AND A PAGE's FIRST DOCUMENT (B-23e3) — split from test-browser-passkey-cleanup (主开发 r10100 (3): that suite read
// 10.9 / 11.1 s alone at 9bb9613dd, over the fast tier's bound for one row; a probe of each check's time put B-23e3's legs at 2.9 s of its
// 11.6). B-23e3's legs moved here VERBATIM: unit (a) (the keeper's door waits on the arm's END, whenArmed's answers) and SHAPE A (a window
// kept through a navigation: the hook's verbs, the watch's road at a commit, one reporter a document, the reporter-stands state). With
// them came the fake realm and the fake CDP world's helper block WHOLE (sock2 / world2 and the helpers they read; the block's helpers
// read each other). The checker: the suite's own ok(), guarded — a swapped call (a name that is not a string) throws.
// ROAD (ii), its follow and its tiny follow moved WHOLE to test-browser-passkey-late-doc (主开发 r10966 T6: no suite boards past ten seconds).
// THE OWED ARM (主开发 r10891): an arm call the browser has not answered within its bound is OWED — its entry kept, the same chain going on at
// the answer; «gone» at the tab's, the session's and the watch's end; the two causes in their words; the callers of the owed mode counted.
// Its TINY FOLLOW (主开发 r10966 T1–T5): gone is never «failed»; every owed option counted however written; the line of the tab it is about;
// the two early answers' reds; the re-attach clears the cause.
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

console.log('B-23e3: the passkey hook and a page\'s first document (moved from test-browser-passkey-cleanup, 主开发 r10100 (3)): unit (a), SHAPE A');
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
  function world2({ modPath = null, holders = 'human', store = null, hostId = null, print = true, rearmMs = 20, url = 'ws://fake', ep = null, drainMs = null, beatMs = null, holdMaxMs = null, two = false /* ⑨r8: a second tab T2 */, callTimeoutMs = null, enableTimeoutMs = null /* r10648 (4) */, reEnableMs = null /* r10978: the held tab's re-ask */, leftMax = null /* B-97ae round 2 */, names = null /* r9274: each holder's own tabs (browserKey → tab ids, read at each ask: a leg may name a tab the person's later) */ } = {}) {
    const world = { sockets: 0, refuse: false, pending: [], print, two, said: [], ended: [] /* ⑨r10: forYou.ended */, H: { human: holders !== 'agent', agent: holders !== 'human' } };
    const f = sock2(world);
    let clock = 1_000_000;
    const listeners = new Set(), items = [], events = [];
    const keeper = { profile: () => ({ id: PID, label: 'Mine' }), cdpEndpointFor: async (pid, o) => { (world.eps = world.eps || []).push(!!(o && o.fresh)); return ep || (hostId ? { ok: false, code: 'remote', error: 'the browser runs on another machine' } : { ok: true, url }); }, viewersFor: () => world.viewers || 0 /* B-346d: the live views watching it now */ /* the keeper's own answers (its hostId branch is ITS — the machine handle's) */, onLease: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
      browserOf: () => ({ state: 'ready', launch: 'attach', displaySession: { id: 'da-0000x2', display: ':1' }, ...(hostId ? { hostId } : {}) }), setFor: (bk) => (bk === CK ? { attachments: [{ profileId: PID }] } : null), ephemeralFor: () => null };
    const holdersOf = () => [...(world.H.agent ? [{ browserKey: CK, sessionId: 's-c', ephemeral: false }] : []), ...(world.H.human ? [{ browserKey: HK, sessionId: null, ephemeral: false, human: true, input: 'user' }] : [])];
    const passkeys = store ? { read: () => store.file, write: (o) => { store.file = JSON.parse(JSON.stringify(o)); }, cipher: store.cipher } : null;
    const mkD = () => { const d = require(modPath || path.join(REPO, 'src/server/browser-dialogs.js')).create({ keeper, WebSocketImpl: f.FakeWS, log: { warn: (l) => world.said.push(String(l)), log() {} }, now: () => clock, holdersOf, ...(drainMs != null ? { drainMs } : {}), ...(beatMs != null ? { holdBeatMs: beatMs } : {}), ...(holdMaxMs != null ? { holdMaxMs } : {}), ...(callTimeoutMs != null ? { callTimeoutMs } : {}), ...(enableTimeoutMs != null ? { enableTimeoutMs } : {}), ...(reEnableMs != null ? { reEnableMs } : {}), ...(leftMax != null ? { leftMax } : {}), leaseCountOf: () => holdersOf().length, passkeys,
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
  // B-23e3 SHAPE A (主开发 r10100, the should): A SECOND PUT IN THE SAME WORLD IS REFUSED BY THE REPORTER ITSELF. Between the put's look at
  // the frame's current document and the making of its world, a commit can land in the browser before its event reaches the hub: the
  // world is then made in the NEW document under the OLD document's mark (the state reads «no»: safe). A document born after the arm got
  // its reporter from the arm's new-document script, in the SAME named world (src/server/browser-dialogs.js: Page.createIsolatedWorld and
  // the script both name w.pkWorld). The install takes this arm's binding off its world's global at once, so any later install there —
  // that put, or the commit's own road — finds no binding and answers false, with no listener added: one report per event, whatever the
  // order. Judged on the REAL installReporter over one world's stand-in global. RED: a copy whose install leaves the binding on its global
  // answers true twice, and every report is sent twice
  {
    const TAKE_OFF = '  try { delete G[cfg.binding]; } catch (e) { /* this world is page-unreachable; a name left here is harmless */ }\n';
    const twice = (P) => {
      const sent = [], doc = new EventTarget(), binding = 'vs' + 'b'.repeat(24), chan = 'vsc-' + 'c'.repeat(12);
      const G = { document: doc, EventTarget, [binding]: (d) => { sent.push(d); } };
      const first = P.installReporter(G, { binding, chan }), second = P.installReporter(G, { binding, chan });
      doc.dispatchEvent(new CustomEvent(chan, { detail: 'one ask' }));
      return { first, second, sent: sent.length, left: typeof G[binding] };
    };
    const one = twice(PK);
    ok(one.first === true && one.second === false && one.sent === 1 && one.left === 'undefined', 'B-23e3 SHAPE A (r10100, the should) A SECOND PUT IN ONE WORLD IS REFUSED BY THE REPORTER ITSELF: the first install answers true and takes the binding off its world\'s global; a second in the same world (a put under the document before\'s mark, or the commit\'s own road) finds none and answers false — one report per event', one);
    const pkSrc = fs.readFileSync(path.join(REPO, 'src/browser-passkey.js'), 'utf8');
    const keeps = mutantCopies('browser-passkey-second-install', REPO).load('src/browser-passkey.js', anchored(pkSrc, TAKE_OFF, '  // RED: the binding left on its world\'s global\n', 'second install: the take-off cut'), 'second-install-keeps');
    const two = twice(keeps);
    ok(two.first === true && two.second === true && two.sent === 2, 'B-23e3 SHAPE A RED «the binding left on its world\'s global» (r10100, the should): a second install in the same world answers true — two listeners, every report sent twice', two);
  }
  // ── B-23e3 THE OWED ARM (主开发 r10891; the lane's ten lines 3–9) ──
  // An arm call the browser has not answered within its bound is OWED, never dropped: its entry stays, and the browser's answer goes on the
  // SAME chain — the same binding and key, each of the four calls sent once (no second hook script, no second binding: the one-reporter law
  // by construction). Bounded by the tab's own events, no timer of its own; the tab says its true cause meanwhile; the door answers at once;
  // nothing of the hub waits on it or asks again. Over the stand-in world (its call bound 40 ms; `world.hold` keeps an answer back), each leg
  // with its RED over a copy of the product
  {
    const DSO = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8'), MO = mutantCopies('browser-passkey-owed-arm', REPO);
    const BOUND = 40, at = { profileId: PID, browserKey: CK, sessionId: 's-c' };
    const kindOf = (m) => (m.method === 'Page.addScriptToEvaluateOnNewDocument' ? (m.params && m.params.worldName ? 'reporter' : 'hook') : m.method);
    const ARM4 = ['Runtime.addBinding', 'hook', 'reporter', 'Runtime.enable'];
    const OWED_OPT = '{ owed: { tid: e.targetId, on: () => pkArmOwed(w, e, method) } }';
    // the world: the arm's call `held` (one of ARM4) on each session of `sessions` gets no answer until the leg sends it (answer())
    const owedWorld = (modPath, held, { sessions = ['S-T1'], ...o } = {}) => {
      const X = world2({ holders: 'agent', print: false, callTimeoutMs: BOUND, ...o, ...(modPath ? { modPath } : {}) });
      const firsts = new Set(sessions); X.world.held = [];
      X.world.onSend = (m) => { const hit = firsts.has(m.sessionId) && kindOf(m) === held; if (hit) firsts.delete(m.sessionId); X.world.hold = hit ? new Set([m.method]) : null; };
      const evs = []; X.D.onChange((ev) => evs.push(ev));
      const tab = (id = 'T1') => (X.w() && X.w().targets.get(id)) || null;
      const sent = (sid = 'S-T1') => Object.fromEntries(ARM4.map((k) => [k, X.f.log.filter((m) => m.sessionId === sid && kindOf(m) === k).length]));
      const answer = () => { X.world.onSend = null; X.world.hold = null; X.world.held.splice(0).forEach((f) => f()); };
      const ended = (id = 'T1') => { const t = tab(id); return !!t && !!t.pk.armDone && !t.pk.arming; };
      return { X, evs, tab, sent, answer, ended };
    };
    const methodOf = (k) => (k === 'hook' || k === 'reporter' ? 'Page.addScriptToEvaluateOnNewDocument' : k);
    // (a) EACH OF THE FOUR CALLS held past the bound, then answered
    const legA = async (modPath, held) => {
      const W = owedWorld(modPath, held), { X } = W;
      const ready = X.D.arm(PID).then(() => 'answered');
      const isHeld = await until2(() => X.world.held.length > 0, 2000);
      await until2(() => { const e = W.tab(); return !!e && (!!e.pk.armOwed || !!e.pk.armDone); }, 2000);   // owed — or, on a copy that drops it, ended
      const e = W.tab();
      const o = { owed: !!(e && e.pk.armOwed), binding: e && e.pk.binding, key: e && e.pk.key, entries: X.w() ? X.w().owed.size : -1 };
      const readyV = await Promise.race([ready, sleep2(300).then(() => 'waited')]);   // the watch's ready never waits on an owed answer
      const door = await Promise.race([X.D.whenArmed(PID, 'T1', { ms: 60000 }), sleep2(300).then(() => ({ waited: true }))]);   // the world's clock never moves: only an answer at once comes
      const sentAt = JSON.stringify(W.sent());
      await X.D.arm(PID); await sleep2(BOUND * 2);   // another arm asked while owed, and two bounds: nothing is sent again
      const quiet = JSON.stringify(W.sent()) === sentAt;
      W.answer();
      await until2(() => W.ended(), 2000);
      const t = W.tab();
      const bindings = new Set(X.f.log.filter((m) => m.sessionId === 'S-T1' && m.method === 'Runtime.addBinding').map((m) => m.params.name)).size;
      const out = { held, isHeld, ...o, readyV, door, quiet, armed: !!(t && t.pk.armed), same: !!t && t.pk.binding === o.binding && t.pk.key === o.key, sent: W.sent(), bindings, left: X.w() ? X.w().owed.size : -1,
        told: W.evs.filter((ev) => ev.kind === 'passkey' && ev.targetId === 'T1' && ev.hook).map((ev) => ev.state), said: X.world.said.some((l) => l.includes(`the passkey hook's ${methodOf(held)} got no answer`)) };
      X.D.shutdown();
      return out;
    };
    for (const held of ARM4) {
      const a = await legA(null, held);
      ok(a.isHeld && a.owed && a.entries === 1 && a.readyV === 'answered' && a.door.armed === false && a.door.owed === true && a.quiet && a.armed && a.same && JSON.stringify(a.sent) === JSON.stringify({ 'Runtime.addBinding': 1, hook: 1, reporter: 1, 'Runtime.enable': 1 }) && a.bindings === 1 && a.left === 0 && JSON.stringify(a.told) === '["owed","armed"]' && a.said,
        `B-23e3 THE OWED ARM (r10891 (3), (8), (c)) — ${held} held past the bound: the arm is OWED (its one entry stays; the watch's ready and the door answer at once — «not armed yet»; nothing is sent again); at the browser's answer the SAME chain goes on — the same binding and key, each of the four calls sent ONCE — and the tab is armed; the state moved twice (owed, armed)`, a);
    }
    const dropped = MO.write('src/server/browser-dialogs.js', anchored(DSO, OWED_OPT, '{} /* RED: the release — dropped at the bound */', 'owed: dropped'), 'owed-dropped');
    const aR1 = await legA(dropped, 'hook');
    ok(aR1.owed === false && aR1.armed === false && aR1.sent.reporter === 0 && aR1.sent['Runtime.enable'] === 0,
      'B-23e3 THE OWED ARM RED «the release: dropped at the bound»: the arm ends unarmed at the bound, the browser\'s late answer meets no entry, and the chain never goes on — the tab is unarmed for its life', aR1);
    const fresh = MO.write('src/server/browser-dialogs.js', anchored(anchored(DSO, OWED_OPT, '{}', 'owed: dropped (fresh)'), 'e.pk.armOwed = null; heard(); pkKeptOwed(w, e); });', "e.pk.armOwed = null; heard(); pkKeptOwed(w, e); if (!e.pk.armed && !e.pk.againArm && e.sid && w.targets.get(e.targetId) === e) { e.pk.againArm = 1; armPasskey(w, e); } });   // RED: a fresh second arm at the failure", 'owed: a fresh second arm'), 'owed-fresh-second');
    const aR2 = await legA(fresh, 'hook');
    ok(aR2.sent.hook === 2 && aR2.bindings === 2,
      'B-23e3 THE OWED ARM RED «a fresh second arm» (the lane\'s line 2): a new binding and key, and the first arm\'s hook script — carried out late by the browser — stands beside the second: two hook scripts, two stamps on every later document', aR2);
    // r10966 T4: THE TWO EARLY ANSWERS, each its own RED by name (legA's door and readyV fields are what they turn): the door's owed line cut
    // waits for the bound; the socket's ready waiting on the arm itself (the release's line) waits for an answer the browser may not send
    const DOOR_OWED = "        if (e && e.pk && e.pk.arming && e.pk.armOwed) return done({ armed: false, owed: true, why: 'not armed yet: the browser has not answered (the arm is owed; it goes on when the browser answers)' });   // B-23e3 (r10891, line 8): an OWED arm is answered at once — never held to the bound as if still pairing\n";
    const aR3 = await legA(MO.write('src/server/browser-dialogs.js', anchored(DSO, DOOR_OWED, '', 'owed: the door waits'), 'owed-door-waits'), 'hook');
    ok(aR3.owed && aR3.door.waited === true, 'B-23e3 THE OWED ARM RED «the door\'s owed answer cut» (r10966 T4): whenArmed is asked while the arm is owed and gives no answer — the door waits for its bound as if the arm were still pairing', aR3);
    const aR4 = await legA(MO.write('src/server/browser-dialogs.js', anchored(DSO, '(e.pk.arming ? e.pk.armHeard : null)', 'e.pk.arming /* RED: the release — the ready waits on the arm itself */', 'owed: the ready waits'), 'owed-ready-waits'), 'hook');
    ok(aR4.owed && aR4.readyV === 'waited', 'B-23e3 THE OWED ARM RED «the ready waits on the arm» (r10966 T4): the socket\'s ready waits for the owed answer itself — the watch\'s arm gives no answer while the browser is silent', aR4);
    // (a), its bound: THE CALLERS COUNTED — the owed mode is named by ONE call site, armHook's armCall, and armCall carries the arm's four
    // calls, in order; every other caller of call keeps its bound (a new owed caller is red here until it is named). RED: a copy where the
    // reporter's put names it too
    // r10966 T2: EVERY OWED OPTION, HOWEVER IT IS WRITTEN — each «call(w,» of the watch (never its definition, never x.call) is read WHOLE to
    // its matching paren (strings, templates and comments stepped over) and counted by its SIXTH argument, the option's place: a literal, a
    // name, a line of its own all count
    const argsAt = (src, open) => {   // the top-level argument texts of the call whose «(» is at `open`, or null
      const args = []; let depth = 0, cur = '';
      for (let i = open; i < src.length; i++) {
        const ch = src[i];
        if (ch === '/' && src[i + 1] === '/') { const j = src.indexOf('\n', i); i = j < 0 ? src.length : j; continue; }
        if (ch === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? src.length : j + 1; continue; }
        if (ch === "'" || ch === '"' || ch === '`') { let j = i + 1; while (j < src.length && src[j] !== ch) j += src[j] === '\\' ? 2 : 1; cur += src.slice(i, j + 1); i = j; continue; }
        if (ch === '(' || ch === '{' || ch === '[') { depth++; if (depth === 1) continue; }
        else if (ch === ')' || ch === '}' || ch === ']') { depth--; if (depth === 0) { if (cur.trim()) args.push(cur.trim()); return args; } }
        else if (ch === ',' && depth === 1) { args.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      return null;
    };
    const census = (src) => {
      const body0 = src.indexOf('  async function armHook(w, e, sid) {'), body1 = src.indexOf('\n  }\n', body0);
      const en0 = src.indexOf('  async function enable(w, e, { reask = false } = {}) {'), en1 = src.indexOf('\n  }\n', en0);   // r10978: the enable's own site
      let all = 0; const sites = [];
      for (const m of src.matchAll(/(^|[^\w.$])call\(\s*w\s*,/g)) {
        const at = m.index + m[1].length;
        if (src.slice(Math.max(0, at - 9), at) === 'function ') continue;   // the definition itself
        all++;
        const a = argsAt(src, src.indexOf('(', at));
        if (a && a.length >= 6) sites.push({ inArm: at > body0 && at < body1, inEnable: en0 >= 0 && at > en0 && at < en1, method: a[1], sixth: a[5].replace(/\s+/g, ' ').slice(0, 60) });
      }
      const body = body0 >= 0 && body1 > body0 ? src.slice(body0, body1) : '';
      return { all, sites: sites.length, inArm: sites.filter((x) => x.inArm).length, inEnable: sites.filter((x) => x.inEnable && x.method === "'Page.enable'").length, sixth: sites.map((x) => x.sixth), uses: [...src.matchAll(/\barmCall\('([\w.]+)'/g)].map((m) => m[1]), usesInArm: [...body.matchAll(/\barmCall\('([\w.]+)'/g)].length };
    };
    const PUT = "    const iso = await call(w, 'Page.createIsolatedWorld', { frameId: fid, worldName: w.pkWorld }, sid);";
    const cs = census(DSO);
    const csR = {   // REDS: a second owed caller, written three ways
      literal: census(anchored(DSO, PUT, "    const iso = await call(w, 'Page.createIsolatedWorld', { frameId: fid, worldName: w.pkWorld }, sid, callTimeoutMs, { owed: { tid: e.targetId, on: () => {} } });   // RED: another owed caller", 'owed: another caller, literal')).sites,
      byName: census(anchored(DSO, PUT, "    const ow = { owed: { tid: e.targetId, on: () => {} } };   // RED: the option through a name\n    const iso = await call(w, 'Page.createIsolatedWorld', { frameId: fid, worldName: w.pkWorld }, sid, callTimeoutMs, ow);", 'owed: another caller, by name')).sites,
      ownLine: census(anchored(DSO, PUT, "    const iso = await call(w, 'Page.createIsolatedWorld', { frameId: fid, worldName: w.pkWorld }, sid, callTimeoutMs,\n      { owed: { tid: e.targetId, on: () => {} } });   // RED: the option on a line of its own", 'owed: another caller, own line')).sites,
    };
    ok(cs.sites === 2 && cs.inArm === 1 && cs.inEnable === 1 && cs.usesInArm === 4 && JSON.stringify(cs.uses) === JSON.stringify(['Runtime.addBinding', 'Page.addScriptToEvaluateOnNewDocument', 'Page.addScriptToEvaluateOnNewDocument', 'Runtime.enable']) && cs.all > 50 && csR.literal === 3 && csR.byName === 3 && csR.ownLine === 3,
      `B-23e3 THE OWED ARM (r10891 (a), r10966 T2, r10978) THE CALLERS COUNTED: of the watch's ${cs.all} call sites, read whole, TWO pass a sixth argument (the owed option), each named — enable()'s first Page.enable, and armHook's armCall, which carries the arm's four calls in order; every other caller keeps its bound and drops a late answer. RED «another owed caller», written as a literal, through a name, on a line of its own: three sites each — a new one must be named here`, { cs, csR });
    // (b) THE COMMIT DURING THE OWED WAIT: the hook script owed; the tab commits meanwhile (remembered: the arm is still out); at the answer the
    // arm goes on — its reach finds no hook in the running document and puts it in itself (the late road, its late mark true), then the
    // remembered commit's road runs on the same document: ONE reporter put there (the mark at the put). RED: the mark at the put cut — two
    const legB = async (modPath) => {
      const W = owedWorld(modPath, 'hook'), { X } = W;
      X.world.docSlots = [];   // the running document holds no hook of this arm (the script landed after its commit)
      X.world.hook = (args) => { const v = args[1]; return v === 'reached' ? { v: PK.REACHED_SHAPE, late: true, ms: 90 } : v === 'pending' ? [] : 1; };
      X.D.arm(PID);
      await until2(() => { const e = W.tab(); return !!e && !!e.pk.armOwed; }, 2000);
      X.f.push({ method: 'Page.frameNavigated', sessionId: 'S-T1', params: { frame: { id: 'T1', url: 'https://site.example/popup', loaderId: 'L2' } } });   // the commit, heard while the arm is owed
      const kept = await until2(() => { const e = W.tab(); return e && e.pk.keptOwed ? true : null; }, 1000);
      W.answer();
      await until2(() => W.ended(), 2000);
      const t = W.tab();
      const road = t && t.pk.keptRun ? await Promise.race([t.pk.keptRun, sleep2(1000).then(() => 'late')]) : null;
      await sleep2(20);
      const puts = X.f.log.filter((m) => m.method === 'Page.createIsolatedWorld' && m.sessionId === 'S-T1' && m.params.frameId === 'T1').length;
      const said = X.D.passkeyIn(PID, null, { late: true });
      const out = { kept: !!kept, armed: !!(t && t.pk.armed), late: t && t.pk.late ? { doc: t.pk.late.doc, ms: t.pk.late.ms } : null, installs: X.world.installs || 0, road, puts, said: said.why || said.state, sent: W.sent() };
      X.D.shutdown();
      return out;
    };
    const b = await legB(null);
    ok(b.kept && b.armed && !!b.late && b.late.doc === 'L2' && b.late.ms === 90 && b.installs === 1 && !!b.road && b.road.stale === 1 && b.puts === 1 && b.said === PK.FIRST_UNSEEN && b.sent.hook === 1 && b.sent.reporter === 1,
      'B-23e3 THE OWED ARM (r10891 (4), (5)) THE COMMIT DURING THE OWED WAIT: remembered while the arm is out; at the answer the arm\'s reach puts the hook into the running document itself (the late road: its mark true, 90 ms) and the remembered commit\'s road runs on the same document — ONE reporter put there, one hook script, one reporter script', b);
    const bR = await legB(MO.write('src/server/browser-dialogs.js', anchored(DSO, '    if (mark && at.get(String(fid)) === mark) return false;\n', '    /* RED: no mark at the put */\n', 'owed: the mark cut'), 'owed-mark-cut'));
    ok(bR.puts === 2, 'B-23e3 THE OWED ARM RED «the mark at the put cut»: the reach\'s put and the remembered road\'s put both land on the one document — two reporters', bR);
    // (c) THE TAB, ITS SESSION OR ITS WATCH GOING WHILE OWED (r10891 (b)): its entry answered «gone» at that end — the arm ends unarmed, no
    // entry left, no cause of «failed» (gone is no refusal). RED: nothing answered «gone» — the entry waits on a tab that is no more
    const legC = async (modPath, how, wait = 2000) => {   // r10966 T4: the green wait is long (an answer in the end's own step ends it at once); a red's is short
      const W = owedWorld(modPath, 'reporter'), { X } = W;
      X.D.arm(PID);
      await until2(() => { const e = W.tab(); return !!e && !!e.pk.armOwed; }, 2000);
      const w0 = X.w(), e0 = W.tab(), id = [...w0.owed.keys()][0], had = w0.owed.size;
      if (how === 'tab') X.f.push({ method: 'Target.targetDestroyed', params: { targetId: 'T1' } });
      else if (how === 'session') X.f.push({ method: 'Target.detachedFromTarget', params: { sessionId: 'S-T1', targetId: 'T1' } });
      else X.f.sock().close();   // the watch's socket ends
      const ended = await until2(() => (e0.pk.armDone && !e0.pk.arming ? true : null), wait);
      // r10966 T1: the door asked after the SESSION's end (the tab still stands) says gone — never «the arm failed»
      const door = how === 'session' ? await Promise.race([X.D.whenArmed(PID, 'T1', { ms: 60000 }), sleep2(300).then(() => ({ waited: true }))]) : null;
      const out = { how, had, ended: !!ended, armed: !!e0.pk.armed, entries: w0.owed.size, waits: w0.waiting.has(id), owedCause: !!e0.pk.armOwed, failed: !!e0.pk.armFailed, door };
      W.answer();   // the browser's late answer meets no entry
      X.D.shutdown();
      return out;
    };
    for (const how of ['tab', 'session', 'watch']) {
      const c = await legC(null, how);
      ok(c.had === 1 && c.ended && !c.armed && c.entries === 0 && !c.waits && !c.owedCause && !c.failed && (how !== 'session' || (!!c.door && c.door.gone === true && !/failed/.test(String(c.door.why)))),
        `B-23e3 THE OWED ARM (r10891 (b), r10966 T1) — the ${how === 'tab' ? 'tab' : how === 'session' ? 'tab\'s session' : 'watch'} ends while the arm is owed: its entry is answered «gone» at once, the arm ends unarmed, nothing waits (never «failed»: gone is no refusal)${how === 'session' ? '; the door says gone, never «the arm failed»' : ''}`, c);
    }
    const DOOR_GONE = "        if (e && e.pk && e.pk.armDone && !e.pk.armed && !e.pk.arming && e.pk.armGone) return done({ armed: false, gone: true, why: 'not armed: its session with the browser ended while the arm was out (gone, nothing refused; it is armed again when the tab attaches again)' });   // B-23e3 (r10966 T1): gone is never «failed»\n";
    const cRd = await legC(MO.write('src/server/browser-dialogs.js', anchored(DSO, DOOR_GONE, '', 'owed: the door says failed'), 'owed-door-failed'), 'session');
    ok(!!cRd.door && /the arm failed/.test(String(cRd.door.why)), 'B-23e3 THE OWED ARM RED «the door\'s gone answer cut» (r10966 T1): after the session\'s end the door says «the arm failed» — a refusal nobody made', cRd);
    // r10966 T1: A SOCKET ALREADY GONE WHEN THE ARM'S NEXT CALL IS MADE, and A SEND THAT THROWS — no browser refused anything: the arm ends
    // on the gone road (no «arm-failed» cause; the door says gone). RED: the unit as lined (those two errors read as the browser's)
    const legLocal = async (modPath, how) => {
      const X = world2({ holders: 'agent', print: false, callTimeoutMs: BOUND, ...(modPath ? { modPath } : {}) });
      X.world.onSend = (m) => {
        if (how === 'socket' && m.sessionId === 'S-T1' && kindOf(m) === 'Runtime.addBinding') X.f.sock().readyState = 3;   // gone by the arm's next call (its close not yet heard)
        if (how === 'throw' && m.sessionId === 'S-T1' && kindOf(m) === 'hook') throw new Error('write after the socket closed');
      };
      X.D.arm(PID);
      await until2(() => { const e = X.w() && X.w().targets.get('T1'); return !!e && !!e.pk.armDone && !e.pk.arming; }, 2000);
      const e = X.w().targets.get('T1');
      const door = await Promise.race([X.D.whenArmed(PID, 'T1', { ms: 60000 }), sleep2(300).then(() => ({ waited: true }))]);
      const v = X.D.passkeyIn(PID, null);
      const out = { how, armed: !!e.pk.armed, failed: !!e.pk.armFailed, gone: !!e.pk.armGone, why: v.why || null, door };
      X.world.onSend = null;
      X.D.shutdown();
      return out;
    };
    const asLinedLocal = MO.write('src/server/browser-dialogs.js', anchored(anchored(DSO,
      ", ...(owed ? { gone: true } : {}) });   // B-23e3 (r10966 T1): no browser refused it — an arm call takes the gone road", ' });', 'owed: not connected read as refused'),
      ", ...(owed ? { gone: true } : {}) }); }   // r10966 T1: a send that throws is the socket's, not the browser's: gone", ' }); }', 'owed: a throw read as refused'), 'owed-local-as-lined');
    for (const how of ['socket', 'throw']) {
      const l = await legLocal(null, how), lR = await legLocal(asLinedLocal, how);
      ok(!l.armed && !l.failed && l.gone && l.why !== PK.ARM_FAILED && l.door.gone === true && !/failed/.test(String(l.door.why)),
        `B-23e3 THE OWED ARM (r10966 T1) — ${how === 'socket' ? 'the socket already gone when the arm\'s next call is made' : 'a send that throws'}: the arm ends on the GONE road — no «arm-failed» cause, the door says gone`, l);
      ok(lR.failed && lR.why === PK.ARM_FAILED && /the arm failed/.test(String(lR.door.why)),
        `B-23e3 THE OWED ARM RED «the unit as lined» (r10966 T1) — ${how === 'socket' ? 'a gone socket' : 'a send that throws'} is told «the browser answered the setup with an error»: a refusal nobody made`, lR);
    }
    const goneCut = MO.write('src/server/browser-dialogs.js', anchored(DSO, '      if (!pred(o)) continue;\n', '      continue;   // RED: nothing is answered «gone»\n', 'owed: gone cut'), 'owed-gone-cut');
    for (const how of ['tab', 'session']) {
      const cR = await legC(goneCut, how, 300);
      ok(!cR.ended && cR.entries === 1 && cR.waits, `B-23e3 THE OWED ARM RED «nothing answered gone» — the ${how === 'tab' ? 'tab' : 'tab\'s session'} ended and its owed entry still waits, the arm still out`, cR);
    }
    // (b), its count: THE MOST A WATCH HOLDS IS ONE A TAB — two tabs each owed hold two entries, and two bounds and another arm later still two
    {
      const W = owedWorld(null, 'reporter', { two: true, sessions: ['S-T1', 'S-T2'] }), { X } = W;
      X.D.arm(PID);
      await until2(() => !!(W.tab('T1') && W.tab('T1').pk.armOwed && W.tab('T2') && W.tab('T2').pk.armOwed), 2000);
      const n1 = X.w().owed.size, tabs = X.w().targets.size;
      await X.D.arm(PID); await sleep2(BOUND * 2);
      const n2 = X.w().owed.size;
      W.answer(); await until2(() => W.ended('T1') && W.ended('T2'), 2000);
      const n3 = X.w().owed.size, armed2 = !!(W.tab('T1').pk.armed && W.tab('T2').pk.armed);
      X.D.shutdown();
      ok(n1 === 2 && tabs === 2 && n2 === 2 && n3 === 0 && armed2, 'B-23e3 THE OWED ARM (r10891 (b)) THE MOST A WATCH HOLDS: one owed entry a tab — no arm starts while one is out and the four calls are chained; two tabs owed hold two, two bounds and another arm later still two, none after the answers', { n1, tabs, n2, n3, armed2 });
    }
    // (d) THE WORDS: an OWED arm says «arm-owed» — in the status, cancel, a verb's block, the status route and to the person (en / zh / ja);
    // an arm the browser REFUSED says «arm-failed»; never «it started before VibeSpace could watch»; the state moves when the arm lands
    const ZHo = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, JAo = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
    const fillO = (tab) => (s0, p0) => String(tab[s0] || s0).replace(/\{(\w+)\}/g, (m, k) => (p0 && p0[k] !== undefined ? String(p0[k]) : m));
    const RBo = require(path.join(REPO, 'src/routes/browser.js'));
    const legD = async (modPath) => {
      const W = owedWorld(modPath, 'Runtime.enable'), { X } = W;
      X.D.arm(PID);
      await until2(() => { const e = W.tab(); return !!e && !!e.pk.armOwed; }, 2000);
      const v = X.D.passkeyIn(PID, null), vl = X.D.passkeyIn(PID, null, { late: true }), cancel = await X.D.cancelPasskey({ profileId: PID });
      const fact = X.D.passkeyFactOf(at), block = X.D.factFor({ ...at, consume: false });
      W.answer();
      await until2(() => W.ended(), 2000);
      const after = X.D.passkeyIn(PID, null).state;
      X.D.shutdown();
      const F = world2({ holders: 'agent', print: false, callTimeoutMs: BOUND, ...(modPath ? { modPath } : {}) });
      F.world.fail = new Map([['Page.addScriptToEvaluateOnNewDocument', 'refused by the world']]);   // the browser refuses the hook script
      await F.D.arm(PID);
      await until2(() => { const e = F.w() && F.w().targets.get('T1'); return !!e && !!e.pk.armDone && !e.pk.arming; }, 2000);
      const fv = F.D.passkeyIn(PID, null), ffact = F.D.passkeyFactOf(at), fdoor = await F.D.whenArmed(PID, 'T1', { ms: 60 }), fsaid = F.world.said.some((l) => l.includes('(Page.addScriptToEvaluateOnNewDocument: refused by the world)'));
      F.D.shutdown();
      return { v, vl: vl.why || vl.state, cancel: { why: cancel.why, text: cancel.text }, person: fact && fact.passkey ? fact.passkey : null, verb: block && block.passkey ? { why: block.passkey.why, text: block.passkey.text } : null, route: RBo.passkeyStatusReply(v, null).text, after, fv, fperson: ffact && ffact.passkey ? ffact.passkey : null, fdoor, fsaid };
    };
    const d = await legD(null);
    const wordsOf = (b0) => (b0 ? { en: PK.passkeyWords(b0).line, zh: PK.passkeyWords(b0, fillO(ZHo)).line, ja: PK.passkeyWords(b0, fillO(JAo)).line, retry: PK.passkeyWords(b0).retry } : null);
    const dw = wordsOf(d.person), fw = wordsOf(d.fperson);
    const r1228 = (x) => !!x && /sign-in prompts/.test(x.en) && /If the page seems stuck/.test(x.en) && !/passkey requests|started before/.test(x.en) && x.zh !== x.en && /浏览器/.test(x.zh) && x.ja !== x.en && /ブラウザー/.test(x.ja) && x.retry === '';
    ok(d.v.why === PK.ARM_OWED && PK.passkeyBlock(d.v).text === PK.ARM_OWED_TEXT && d.vl === PK.ARM_OWED && d.cancel.why === PK.ARM_OWED && d.cancel.text === PK.ARM_OWED_TEXT && !!d.verb && d.verb.why === PK.ARM_OWED && d.verb.text === PK.ARM_OWED_TEXT && d.route === PK.ARM_OWED_TEXT && !!d.person && d.person.why === PK.ARM_OWED && r1228(dw) && d.after === 'none' && !/started before/.test(PK.ARM_OWED_TEXT),
      'B-23e3 THE OWED ARM (r10891 (6), (c)) THE WORDS OF AN OWED ARM: the status, cancel, a verb\'s block and the status route say «the browser has not answered the setup of its watch there» — never «started before»; the person\'s line in en, zh and ja (r1228\'s form, no button); once the arm lands the state is «none»', { d, dw });
    ok(d.fv.why === PK.ARM_FAILED && PK.passkeyBlock(d.fv).text === PK.ARM_FAILED_TEXT && !!d.fperson && d.fperson.why === PK.ARM_FAILED && r1228(fw) && d.fdoor.armed === false && /the arm failed/.test(String(d.fdoor.why)) && d.fsaid,
      'B-23e3 THE OWED ARM (r10891 (7)) AN ARM THE BROWSER REFUSED says «arm-failed» — the watch could not be set up there (the agent\'s words, the person\'s in en, zh and ja); the door answers «the arm failed» at once; the journal names the refused call', { fv: d.fv, fw, fdoor: d.fdoor });
    const dR = await legD(MO.write('src/server/browser-dialogs.js', anchored(DSO, '    if (tabs.some((e) => !e.pk.armed && ((e.pk.arming && e.pk.armOwed) || (e.enableOwed && !e.enabled)))) return PK.ARM_OWED;   // r10978: the enable is the setup\'s first step\n    if (tabs.some((e) => !e.pk.armed && !e.pk.arming && e.pk.armFailed)) return PK.ARM_FAILED;\n', '    /* RED: the release — no known cause */\n', 'owed: no cause'), 'owed-no-cause'));
    ok(!dR.v.why && PK.passkeyBlock(dR.v).text === PK.UNKNOWN_TEXT && dR.cancel.text === PK.UNKNOWN_TEXT && !dR.fv.why,
      'B-23e3 THE OWED ARM RED «the release\'s words»: an owed arm and a refused one are told «it started before VibeSpace could watch them» — untrue of both', { v: dR.v, cancel: dR.cancel, fv: dR.fv });
    // r10966 T3: THE LINE SPEAKS OF THE TAB IT IS ABOUT — a web page unarmed for no known cause (its attach refused) beside a blank popup whose
    // arm is owed: the person's line is that web page's own (the plain unknown), never the blank popup's «arm-owed». RED: the unit as lined
    const legT3 = async (modPath) => {
      const W = owedWorld(modPath, 'reporter', { two: true, sessions: ['S-T2'] }), { X } = W;
      X.world.fail = new Map([['Target.attachToTarget', (m) => (m.params && m.params.targetId === 'T1' ? 'attach refused by the world' : null)]]);
      X.D.arm(PID);
      await until2(() => !!(W.tab('T2') && W.tab('T2').pk.armOwed), 2000);
      X.f.push({ method: 'Target.targetInfoChanged', params: { targetInfo: { targetId: 'T2', type: 'page', url: 'about:blank', title: '', browserContextId: 'CTX1' } } });
      await until2(() => (W.tab('T2') && W.tab('T2').url === 'about:blank' ? true : null), 1000);
      const fact = X.D.passkeyFactOf(at), all = X.D.passkeyIn(PID, null);
      W.answer(); X.D.shutdown();
      return { person: fact && fact.passkey ? { why: fact.passkey.why || null, text: fact.passkey.text } : null, all: all.why || all.state, t1: W.tab('T1') ? { url: W.tab('T1').url, armed: !!W.tab('T1').pk.armed } : null };
    };
    const t3 = await legT3(null);
    ok(!!t3.person && t3.person.why === null && t3.person.text === PK.UNKNOWN_TEXT && t3.all === PK.ARM_OWED,
      'B-23e3 THE OWED ARM (r10966 T3): the line beside a web page unarmed for no known cause is that page\'s own (the plain unknown), never the «arm-owed» of a blank popup beside it; the agent\'s words over the browser still say «arm-owed» («a page in this browser»)', t3);
    const T3_NOW = "    if (b && b.state === 'unknown' && b.why !== PK.FIRST_UNSEEN) { const own = passkeyTabs(w, scope).filter((e) => !e.pk.armed && /^https?:/i.test(e.url || '')); if (!own.length) return null; const why = unarmedWhy(own); return unknown(why ? PK.passkeyBlock({ state: 'unknown', why }) : undefined); }";
    const T3_LINED = "    if (b && b.state === 'unknown' && b.why !== PK.FIRST_UNSEEN) return passkeyTabs(w, scope).some((e) => !e.pk.armed && /^https?:/i.test(e.url || '')) ? unknown(b.why === PK.ARM_OWED || b.why === PK.ARM_FAILED ? b : undefined) : null;   /* RED: the unit as lined */";
    const t3R = await legT3(MO.write('src/server/browser-dialogs.js', anchored(DSO, T3_NOW, T3_LINED, 'owed: another tab\'s cause'), 'owed-other-tab-cause'));
    ok(!!t3R.person && t3R.person.why === PK.ARM_OWED, 'B-23e3 THE OWED ARM RED «the unit as lined» (r10966 T3): the web page\'s line says the blank popup\'s «arm-owed»', t3R);
    // r10966 T5: THE RE-ATTACH CLEARS THE CAUSE — an arm the browser refused («arm-failed»); the watch's socket ends and the next arm attaches
    // the tab again on a new socket, where the browser takes the setup: the tab is armed, its cause gone, the door answers armed
    {
      const X = world2({ holders: 'agent', print: false, callTimeoutMs: BOUND });
      X.world.fail = new Map([['Page.addScriptToEvaluateOnNewDocument', 'refused by the world']]);
      await X.D.arm(PID);
      await until2(() => { const e = X.w() && X.w().targets.get('T1'); return !!e && !!e.pk.armDone && !e.pk.arming; }, 2000);
      const w0 = X.w(), before = X.D.passkeyIn(PID, null).why || null;
      X.world.fail = null;   // the browser takes the setup now
      X.f.sock().close();
      await until2(() => (w0.state === 'down' ? true : null), 2000);
      await X.D.arm(PID);   // the next command on this browser: a new socket, the tab attached again
      await until2(() => { const e = X.w() && X.w() !== w0 && X.w().targets.get('T1'); return !!e && !!e.pk.armDone && !e.pk.arming; }, 2000);
      const after = X.D.passkeyIn(PID, null), door = await X.D.whenArmed(PID, 'T1', { ms: 500 });
      X.D.shutdown();
      ok(before === PK.ARM_FAILED && after.state === 'none' && !after.why && door.armed === true,
        'B-23e3 THE OWED ARM (r10966 T5): THE RE-ATTACH CLEARS THE CAUSE — a refused arm says «arm-failed»; attached again on a new socket where the browser takes the setup, the tab is armed and says no cause, and the door answers armed', { before, after, door });
    }

    // ── B-23e3 THE ENABLE, OWED (主开发 r10977 / r10978): box row 2921 read the other half of the held first load's race — the tab's FIRST
    // Page.enable unanswered in place of the arm's own calls. The first enable is owed (the second named site): at its bound the tab is said
    // HELD, the door and the socket's ready answer at once, the cause is «arm-owed»; at its answer the tab is enabled ONCE and goes on at once
    // to its arm. The re-ask stays as before (a plain call under its bound, after reEnableMs): whichever answer comes first enables, the later
    // one does nothing, and the first's entry is answered «gone» when the re-ask enabled the tab (at most one owed entry a tab)
    const enWorld = (modPath, o = {}) => world2({ holders: 'agent', print: false, callTimeoutMs: BOUND, enableTimeoutMs: BOUND, ...o, ...(modPath ? { modPath } : {}) });
    const enables = (X) => X.f.log.filter((m) => m.sessionId === 'S-T1' && m.method === 'Page.enable').length;
    const holdEnables = (X, which) => { let n = 0; X.world.held = []; X.world.onSend = (m) => { if (m.sessionId === 'S-T1' && m.method === 'Page.enable') { n++; X.world.hold = which.has(n) ? new Set(['Page.enable']) : null; } else X.world.hold = null; }; return () => n; };
    const E_OWED = "call(w, 'Page.enable', {}, e.sid, enableTimeoutMs, { owed: { tid: e.targetId, on: () => { enableOwed(w, e); heard(); } } })";
    // E1 THE LATE FIRST ANSWER ENABLES AT ONCE (the re-ask far off): held and «arm-owed» at the bound, the door and the ready at once; at the
    // answer enabled, the hold cleared, the arm begun — ONE Page.enable sent. RED: the release (the first enable under its bound, dropped)
    const legE1 = async (modPath, wait = 2000) => {
      const X = enWorld(modPath); holdEnables(X, new Set([1]));
      const evs = []; X.D.onChange((ev) => evs.push(ev));
      const ready = X.D.arm(PID).then(() => 'answered');
      await until2(() => { const t = X.w() && X.w().targets.get('T1'); return !!t && (!!t.enableOwed || !!t.heldAt); }, 2000);
      const t0 = X.w().targets.get('T1');
      const atOwed = { owed: !!t0.enableOwed, held: !!t0.heldAt, entries: X.w().owed.size, methods: [...X.w().owed.values()].map((o) => o.method).join(','), cause: X.D.passkeyIn(PID, null).why || null };
      const readyV = await Promise.race([ready, sleep2(300).then(() => 'waited')]);
      const door = await Promise.race([X.D.whenArmed(PID, 'T1', { ms: 60000 }), sleep2(300).then(() => ({ waited: true }))]);
      X.world.onSend = null; X.world.hold = null; X.world.held.splice(0).forEach((f) => f());   // the first enable's answer comes
      await until2(() => { const t = X.w().targets.get('T1'); return !!t && t.enabled && !!t.pk.armDone && !t.pk.arming; }, wait);
      const t = X.w().targets.get('T1');
      const out = { atOwed, readyV, door, enabled: !!t.enabled, held: !!t.heldAt, armed: !!t.pk.armed, enables: enables(X), heldSaid: evs.some((ev) => ev.kind === 'held' && ev.targetId === 'T1'), cleared: evs.some((ev) => ev.kind === 'held-cleared' && ev.targetId === 'T1'), left: X.w().owed.size };
      X.D.shutdown();
      return out;
    };
    const e1 = await legE1(null);
    ok(e1.atOwed.owed && e1.atOwed.held && e1.atOwed.entries === 1 && e1.atOwed.methods === 'Page.enable' && e1.atOwed.cause === PK.ARM_OWED && e1.readyV === 'answered' && e1.door.owed === true && /its enable/.test(String(e1.door.why)) && e1.enabled && !e1.held && e1.armed && e1.enables === 1 && e1.heldSaid && e1.cleared && e1.left === 0,
      'B-23e3 THE ENABLE, OWED (r10978) — the first enable held past its bound: the tab is said HELD and «arm-owed», the ready and the door answer at once («not armed yet: the browser has not answered its enable»); at its late answer the tab is enabled at once — the hold cleared, the arm begun and armed — with ONE Page.enable sent', e1);
    const e1R = await legE1(MO.write('src/server/browser-dialogs.js', anchored(DSO, E_OWED, "call(w, 'Page.enable', {}, e.sid, enableTimeoutMs) /* RED: the release — the first enable dropped at its bound */", 'enable: dropped'), 'enable-dropped'), 300);
    ok(e1R.held && !e1R.enabled && !e1R.armed,
      'B-23e3 THE ENABLE RED «the release: dropped at its bound» (r10978): the first enable\'s late answer meets no entry — the tab stays held and unarmed until a re-ask thirty seconds later (a popup\'s ask in that time unseen)', e1R);
    // E2 THE RE-ASK's ANSWER ENABLES WHERE THE FIRST NEVER COMES: the re-ask (a plain call) answers, the tab is enabled and armed, the first's
    // entry answered «gone» (no owed entry left); the first's late answer then does nothing
    {
      const X = enWorld(null, { reEnableMs: 60 }); const nOf = holdEnables(X, new Set([1]));
      X.D.arm(PID);
      await until2(() => { const t = X.w() && X.w().targets.get('T1'); return !!t && t.enabled && !!t.pk.armDone && !t.pk.arming; }, 2000);
      const t = X.w().targets.get('T1');
      const e2 = { enabled: !!t.enabled, armed: !!t.pk.armed, enables: nOf(), left: X.w().owed.size, owedCause: !!t.enableOwed };
      X.world.onSend = null; X.world.hold = null; X.world.held.splice(0).forEach((f) => f());   // the first enable's late answer
      await sleep2(30);
      e2.prompts = X.f.log.filter((m) => m.sessionId === 'S-T1' && m.method === 'Page.setInterceptFileChooserDialog').length;
      e2.bindings = X.f.log.filter((m) => m.sessionId === 'S-T1' && m.method === 'Runtime.addBinding').length;
      X.D.shutdown();
      ok(e2.enabled && e2.armed && e2.enables === 2 && e2.left === 0 && !e2.owedCause && e2.prompts === 1 && e2.bindings === 1,
        'B-23e3 THE ENABLE, OWED (r10978) — the first enable never answered, the re-ask (a plain call, as before) answered: the tab is enabled and armed, the first\'s owed entry answered «gone» (none left), and the first\'s late answer does nothing', e2);
    }
    // E3 BOTH ANSWER: the first, then the re-ask — the tab is enabled ONCE (its prompts and its arm put once). RED: the guard cut — twice
    const legE3 = async (modPath) => {
      const X = enWorld(modPath, { reEnableMs: 60, enableTimeoutMs: 200 }); const nOf = holdEnables(X, new Set([1, 2]));   // the re-ask's own bound (200 ms) outlasts the leg's release
      X.D.arm(PID);
      await until2(() => (nOf() >= 2 && X.world.held.length >= 2 ? true : null), 2000);   // the first owed, the re-ask out: both held
      const [first, second] = X.world.held.splice(0);
      X.world.onSend = null; X.world.hold = null;
      first(); second();   // the first answers, then the re-ask, in that order
      await until2(() => { const t = X.w().targets.get('T1'); return !!t && t.enabled && !!t.pk.armDone && !t.pk.arming; }, 2000);
      await sleep2(30);
      const out = { enables: nOf(), prompts: X.f.log.filter((m) => m.sessionId === 'S-T1' && m.method === 'Page.setInterceptFileChooserDialog').length, armed: !!X.w().targets.get('T1').pk.armed };
      X.D.shutdown();
      return out;
    };
    const e3 = await legE3(null);
    ok(e3.enables === 2 && e3.prompts === 1 && e3.armed, 'B-23e3 THE ENABLE, OWED (r10978) — the first enable and the re-ask both answer: the tab is enabled ONCE (its prompts put once, its arm once); the later answer does nothing', e3);
    const e3R = await legE3(MO.write('src/server/browser-dialogs.js', anchored(DSO, "      if (e.enabled) return;   // r10978: the later answer finds the tab enabled and does nothing\n", '', 'enable: twice'), 'enable-twice'));
    ok(e3R.prompts === 2, 'B-23e3 THE ENABLE RED «the guard cut» (r10978): the later answer runs the enabled road again — the tab\'s prompts put twice', e3R);
    // E4 THE ENDS: the tab closed, its session gone, the watch down while the first enable is owed — answered «gone»: no entry left, the
    // enable's cause cleared, nothing enabled, never «failed»
    for (const how of ['tab', 'session', 'watch']) {
      const X = enWorld(null); holdEnables(X, new Set([1]));
      X.D.arm(PID);
      await until2(() => { const t = X.w() && X.w().targets.get('T1'); return !!t && !!t.enableOwed; }, 2000);
      const w0 = X.w(), t0 = w0.targets.get('T1'), had = w0.owed.size;
      if (how === 'tab') X.f.push({ method: 'Target.targetDestroyed', params: { targetId: 'T1' } });
      else if (how === 'session') X.f.push({ method: 'Target.detachedFromTarget', params: { sessionId: 'S-T1', targetId: 'T1' } });
      else X.f.sock().close();
      await until2(() => (!t0.enableOwed ? true : null), 2000);
      const e4 = { how, had, left: w0.owed.size, waits: w0.waiting.size > 0 && [...w0.owed.values()].length > 0, owed: !!t0.enableOwed, enabled: !!t0.enabled, failed: !!t0.pk.armFailed };
      X.world.onSend = null; X.world.held.splice(0).forEach((f) => f());
      X.D.shutdown();
      ok(e4.had === 1 && e4.left === 0 && !e4.owed && !e4.enabled && !e4.failed,
        `B-23e3 THE ENABLE, OWED (r10978) — the ${how === 'tab' ? 'tab closed' : how === 'session' ? 'tab\'s session gone' : 'watch down'} while the first enable is owed: its entry answered «gone», nothing enabled, never «failed»`, e4);
    }
  }
}

clearInterval(keepAlive);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
