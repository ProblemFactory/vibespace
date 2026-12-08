#!/usr/bin/env node
// THE FAKE KERNEL (lane engine-plugin, 2026-10-25) — a browser program that is not a browser: the custom kernel's CDP face for
// our suites (design-custom-browser-plugin §6.1 — the fast tier's oracle). Shaped after the kernel side's own stub (their main
// 2adc2cf: Target.* with flattened sessions, VibeSpace.getVersion), written here so no suite needs their checkout.
//   as a PROGRAM (what agent-browser or the keeper's attach road launches as «chrome»): `--version` prints FAKE_KERNEL_VERSION;
//     else it serves CDP on 127.0.0.1:<--remote-debugging-port> (0 = any), says «DevTools listening on ws://…» on stderr and
//     writes <--user-data-dir>/DevToolsActivePort (Chrome's two lines); its argv lands in <dir>/fake-kernel-argv.json and every
//     CDP method it was asked in <dir>/fake-kernel-calls.log (one JSON line each)
//   as a MODULE: startFakeKernel({port, dir}) → {port, wsUrl, calls(), close(), + the surface hands below}
// lane browser-surfaces (P1, design §2): THE SURFACE PROTOCOL — `VibeSpace.enable {surfaces:true}` per PAGE SESSION (Q2: every
// VibeSpace.* event rides that flattened session — the frame's top-level `sessionId` AND `params.targetId`), `listSurfaces
// {targetId?}`, `answerSurface {surfaceId, answerId, values?, files?, expectedOrigin?}` with the kernel's six error codes (as a
// result `{ok:false, code}` like their stub — or as a CDP error naming the code: `mode.errorsAs = 'cdp'`), `cancelSurface`.
// Q3/Q10: a session that enabled surfaces is never sent `Page.javascriptDialogOpening` (a js-dialog surface goes NATIVE only to a
// session with Page enabled and surfaces off — agent-browser's own; its `Page.handleJavaScriptDialog` answers the surface);
// `mode.leakNative` breaks that rule on purpose (the watch's belt is tested against it). Module hands: openSurface(spec),
// updateSurface(id, patch), closeSurface(id, {how, by}), surfaces(), answers() (every answerSurface asked), failNext(code).
// As a PROGRAM: a navigation to a url whose fragment says `#vs-surface=<kind>[:<dialogType>]` opens that surface on its tab and
// HOLDS the page (no load events) until the surface closes — then the page "continues" (its load events fire).
// Two more modes: `mode.holdEnable` (a Set of target ids whose Page.enable never answers — a held tab; its surfaces still list)
// and `mode.standard` (every VibeSpace.* method is not found — standard Chrome's answer; a js-dialog goes native to every page session).
// lane passkey-sink (P2, design §3): THE WEBAUTHN LEGS — `triggerWebAuthn(spec)` raises a ceremony the way the kernel side's stub does
// (their v0.1.1 e92cc2c field names): a HELD `webauthn` surface, then `VibeSpace.webauthnRequest {surfaceId, requestId, targetId, kind,
// op, origin, rpId, challenge, clientDataJSON, clientDataHash, user, pubKeyCredParams, allowCredentials, excludeCredentials,
// userVerification, residentKey, mediation, timeoutMs}` on the tab's page sessions → `{request, answerPromise}`; the promise is what
// THE PAGE gets: `VibeSpace.webauthnAnswer {surfaceId|requestId, get | create | error}` lands `{outcome:'completed', get|create}` or
// `{outcome:'cancelled', error}`; `cancelSurface` (and any answerSurface) on it lands `{outcome:'cancelled', error:'NotAllowedError'}`
// (Q4); `abortWebAuthn(requestId)` = the page's own abort (`AbortError`, the surface closed by the page). An unknown id answers
// `no_such_request`. `spec.noClientDataJSON` sends the hash alone (a kernel that keeps the JSON); `mode.features` overrides the
// three features (a kernel with surfaces but no `webauthn`). Hands: triggerWebAuthn, webauthnAnswers(), abortWebAuthn, and
// refuseNextAnswer(code) (B-d981 cure: the next answer meets a request the page just dropped — the page aborted, the answer refused by `code`).
// lane browser-login (P3, design §4): THE CREDENTIAL LEGS in the kernel side's stub's field names (their main): `detectCredentialForm(spec)`
// raises `VibeSpace.credentialFormDetected {surfaceId, formId, targetId, frameId, origin, pageOrigin, frameOrigin, actionOrigin, kind,
// fields[{fieldId, type, role, name, label, constraints?}], hasSubmit}` on the tab's page sessions (`spec.kind` 'signup' ⇒ a user name +
// a new-password field with constraints — Q5b); `VibeSpace.fillCredential {surfaceId|formId, values, expectedOrigin, submit}` refuses
// another origin (`stale_origin`) and an unknown field id (`invalid_values`) and records `{surfaceId, count, expectedOrigin, submit}` in
// `filledCredentials()` — NEVER a value (the fake page keeps what was typed only to submit it); `submit: true` ⇒ the page takes the form:
// `VibeSpace.credentialSubmitted {surfaceId, formId, targetId, origin, pageOrigin, frameOrigin, usernameHint, password, outcome}` with what
// was filled. `submitCredentialForm(spec)` = a submission the page typed itself (the suite hands its `password`). As a PROGRAM:
// `#vs-login=<kind>` on a navigation detects a form of that kind (its origin = the url's); `#vs-typed=<user>:<password>` submits a signup
// the page typed itself.
// lane engine-distribution (主开发 with the kernel side, 2026-10-25): `mode.omitFilledPassword` = THE REAL KERNEL — no `password` in
// credentialSubmitted while the box still holds the value fillCredential wrote (its kernel-private filledByVibeSpaceValue); a value
// anyone else typed rides as before (`typeCredential({surfaceId, fieldId, value})` = someone typing over the box). Default false =
// the echo the P3 suites were written on. `submissions()` = every credentialSubmitted sent: {surfaceId, hasPassword} — never a value.
// lane vault-login-chrome r2c: every call heard carries `seq` (1, 2, … in the order this stub heard it, across its sockets) and `mark()` =
// the last one heard — a leg scopes the socket to the window it measures by its own marks (never a clock: a slow box moves calls in
// time, never in order). r2d: + `id` (the CDP id its sender gave it — a leg finds its OWN call by it, never by its look) and `tab`
// (the tab it rides: its session's target, a browser-level Target.* call's params.targetId, null = none — WHO a call is for, never
// its method's name).
// lane engine-spi-egress: THE EGRESS VARIANT — the kernel honours a proxy as Chromium does: `mode.proxy` (as a PROGRAM:
// `--proxy-server=<url>`) ⇒ a navigation to an http(s) url FETCHES it through that proxy (http: an absolute-form GET; https: a
// CONNECT, nothing past the tunnel) and the page's title becomes `egress <status>: <the answer's first line>`; a loopback host
// goes DIRECT unless `--proxy-bypass-list` holds `<-loopback>` (Chromium's implicit bypass); every fetch lands in `egress()` and
// <dir>/fake-kernel-egress.log. `--vibespace-kernel-features=<a,b>` = `mode.features` (an engine without `surfaces`).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { WebSocketServer } = require('ws');

export const FAKE_KERNEL_VERSION = 'Chromium 150.0.7871.186 vibespace-fake-kernel';
export const KINDS = Object.freeze(['js-dialog', 'http-auth', 'client-cert', 'permission', 'file-chooser', 'download', 'print', 'popup', 'select-popup', 'webauthn', 'credential', 'payment-request', 'external-protocol', 'interstitial', 'fullscreen', 'pointer-lock', 'media-picker', 'device-chooser', 'native-picker', 'suppressed']);
export const FEATURES = Object.freeze(['surfaces', 'webauthn', 'credentials']);
export const ERROR_CODES = Object.freeze(['no_such_surface', 'invalid_action', 'stale_origin', 'no_such_request', 'invalid_values', 'eval_failed']);
const PRODUCT = 'Chrome/150.0.7871.186';

/** A js-dialog surface as the kernel raises it (the bridge's shape: answers + actions, blocking, detail.dialogType). */
export function jsDialogSpec(type = 'confirm', { message = 'Are you sure?', origin = 'https://example.test', defaultPrompt = '' } = {}) {
  const prompt = type === 'prompt';
  return { kind: 'js-dialog', origin, frameOrigin: origin, title: `${type} dialog`, message,
    fields: prompt ? [{ fieldId: 'promptText', type: 'text', label: message, required: false, defaultValue: defaultPrompt }] : [],
    answers: [{ id: 'accept', label: 'OK', kind: prompt ? 'text' : 'accept' }, ...(type !== 'alert' ? [{ id: 'dismiss', label: 'Cancel', kind: 'dismiss' }] : [])],
    blocking: true, modality: 'tab-modal', detail: { dialogType: type, message, defaultPrompt } };
}

export async function startFakeKernel({ port = 0, dir = null, firstUrl = 'about:blank', mode = {} } = {}) {
  const browserId = crypto.randomUUID();
  const targets = new Map(); // targetId → {targetId, url, title, sessions:Set, held:null|surfaceId}
  const sessions = new Map(); // sessionId → {targetId, ws, page:false, vs:false}
  const surfaces = new Map(); // surfaceId → the surface as raised (+ targetId)
  // B-8b15 stage 1 (主开发 r9092 (7)): mode.virtualAuth — Chromium's WebAuthn virtual environment, per target; ANY session of the target
  // that ends (a detach, or the socket holding it closing) takes it with its authenticators (box row 2575). Opt-in: off, every
  // WebAuthn ask answers {} as before
  const vEnv = new Set(), vAuths = new Map();
  const vDrop = (tid) => { if (!mode.virtualAuth || !vEnv.delete(tid)) return; for (const [a, x] of [...vAuths]) if (x === tid) vAuths.delete(a); };
  const NOT_ENABLED = 'The Virtual Authenticator Environment has not been enabled for this session';
  const answered = [];        // every answerSurface / cancelSurface asked (the suites read it)
  const waPending = new Map(); // lane passkey-sink: surfaceId / requestId → the ceremony the page waits on
  const waAnswered = [];      // every webauthnAnswer asked
  let waRefuseNext = null;    // B-d981 cure: the next answer meets a request the page already dropped (refuseNextAnswer)
  const forms = new Map();     // lane browser-login: surfaceId → the form as detected (+ what the page holds typed: never exposed)
  const filled = [];           // every fillCredential the kernel took: {surfaceId, count, expectedOrigin, submit} — never a value
  const submitted = [];        // lane engine-distribution: every credentialSubmitted sent: {surfaceId, hasPassword} — never a value
  const feats = () => [...(Array.isArray(mode.features) ? mode.features : FEATURES)];
  const calls = [];
  let heard = 0; // lane vault-login-chrome r2c: the sequence number of the last call heard (mark())
  const logFile = dir ? path.join(dir, 'fake-kernel-calls.log') : null;
  const sockets = new Set();
  let seq = 0, sseq = 0;
  const failQueue = [];
  const info = (t) => ({ targetId: t.targetId, type: 'page', title: t.title, url: t.url, attached: t.sessions.size > 0, canAccessOpener: false, browserContextId: 'ctx-1' });
  const send = (ws, o) => { try { ws.send(JSON.stringify(o)); } catch { /* gone */ } };
  const all = (o) => { for (const ws of sockets) send(ws, o); };
  // B-21cc (r2849): `mode.hexIds` = Chrome's own id shape (32 hex) — a suite whose REAL keeper reads a driver's tab list (which keeps
  // only Chrome-shaped ids) names the same page the watch tracks
  const newTarget = (url) => { const t = { targetId: mode.hexIds ? (++seq).toString(16).toUpperCase().padStart(32, '0') : 'T' + (++seq).toString(16).padStart(8, '0').toUpperCase(), url: String(url || 'about:blank'), title: String(url || 'about:blank'), sessions: new Set(), held: null, domOrigin: undefined, frames: new Map(), domNodes: new Map() }; targets.set(t.targetId, t); return t; };
  const attach = (ws, t) => { const sid = 'S' + crypto.randomUUID().replace(/-/g, '').slice(0, 24).toUpperCase(); sessions.set(sid, { targetId: t.targetId, ws, page: false, vs: false, fetch: false, net: false }); t.sessions.add(sid); send(ws, { method: 'Target.attachedToTarget', params: { sessionId: sid, targetInfo: info(t), waitingForDebugger: false } }); return sid; };
  let autoAttach = false, ctxSeq = 10, objSeq = 100, reqSeq = 0;
  const isoContexts = new Map(); // contextId → { targetId, frameId, sandbox }
  const objMap = new Map();      // objectId → { target, fid, node, ctxId }
  const pinCalls = [], insertSnaps = []; let pinLease = null, pinSeq = 0;   // the vault's focus pin (主开发 r7052): every pin call; each insert's count of inert nodes; the one lease standing
  // r7375: the pinned node and the lease's end by the kernel's own clock (mode.pinClock, a suite's held clock; else the real one) —
  // past it the kernel lets the pin go by itself; while it stands an insert lands in THAT node or nowhere (focus_moved)
  let pinNode = 0, pinUntil = 0;
  const pinClock = () => (typeof mode.pinClock === 'function' ? mode.pinClock() : Date.now());
  const pinGone = () => { if (pinLease && pinClock() >= pinUntil) { pinLease = null; pinNode = 0; } };
  const pendingFetches = new Map(); // requestId → { targetId, resourceType, resolve }
  newTarget(firstUrl);
  // lane chrome-157 (vault-login round 32): THE DOCUMENT'S ID as Chrome keeps it — a new loaderId per new document (a navigation,
  // a reload, a setDom told `newDocument`), the same one across a move inside the document
  const loaderOf = (t) => 'L' + t.targetId + (t.doc ? '.' + t.doc : '');
  const frameOf = (t) => ({ id: t.targetId, loaderId: loaderOf(t), url: t.url, domainAndRegistry: String(t.site || ''),   /* (lane chrome-157, L1: Chrome's own registrable domain — '' unless a test names one, setSite) */ securityOrigin: originOfUrl(t.url) || 'null', mimeType: 'text/html', adFrameStatus: { adFrameType: 'none' }, secureContextType: 'InsecureScheme', crossOriginIsolatedContextType: 'NotIsolated', gatedAPIFeatures: [] });
  // ── the surface protocol ──
  const onTarget = (tid, fn) => { for (const [sid, s] of sessions) if (s.targetId === tid) fn(sid, s); };
  /** A VibeSpace.* event on every session of the tab that enabled surfaces (Q2: the frame's sessionId + params.targetId). */
  const vsEvent = (tid, method, params) => onTarget(tid, (sid, s) => { if (s.vs) send(s.ws, { method, params: { ...params, targetId: tid }, sessionId: sid }); });
  // lane engine-spi-egress: one navigation's fetch the way a proxied Chromium makes it (bounded; never throws)
  const egressLog = [];
  const isLoop = (h) => /^(?:localhost|127\.\d+\.\d+\.\d+|\[?::1\]?)$/i.test(String(h || ''));
  function fetchVia(url) {
    let u; try { u = new URL(url); } catch { return Promise.resolve(null); }
    if (!/^https?:$/.test(u.protocol)) return Promise.resolve(null);
    const px = mode.proxy ? (() => { try { return new URL(/^[a-z]+:\/\//i.test(mode.proxy) ? mode.proxy : 'http://' + mode.proxy); } catch { return null; } })() : null;
    const direct = !px || (isLoop(u.hostname) && !String(mode.proxyBypass || '').split(/[;,]/).includes('<-loopback>'));
    const tls = u.protocol === 'https:', port = Number(u.port) || (tls ? 443 : 80);
    return new Promise((resolve) => {
      let done = false;
      const fin = (status, body) => { if (done) return; done = true; const r = { url: String(url), via: direct ? 'direct' : 'proxy', status, body: String(body || '').slice(0, 400) }; egressLog.push(r); if (dir) { try { fs.appendFileSync(path.join(dir, 'fake-kernel-egress.log'), JSON.stringify(r) + '\n'); } catch { /* best effort */ } } resolve(r); };
      const read = (res) => { let b = ''; res.setEncoding('utf8'); res.on('data', (d) => { if (b.length < 4000) b += d; }); res.on('end', () => fin(res.statusCode, b)); res.on('error', () => fin(res.statusCode, b)); };
      const opts = direct ? { host: u.hostname, port, method: 'GET', path: u.pathname + u.search } : tls ? { host: px.hostname, port: Number(px.port) || 80, method: 'CONNECT', path: `${u.hostname}:${port}` } : { host: px.hostname, port: Number(px.port) || 80, method: 'GET', path: String(url), headers: { Host: u.host } };
      const rq = http.request({ ...opts, timeout: 5000 });
      rq.on('response', read);
      rq.on('connect', (res, sock) => { try { sock.destroy(); } catch { /* gone */ } if (res.statusCode === 200) fin(200, 'tunnel'); else read(res); });
      rq.on('timeout', () => { rq.destroy(); fin(0, 'timeout'); });
      rq.on('error', (e) => fin(0, e && e.code ? e.code : 'error'));
      rq.end();
    });
  }
  const loaded = (t) => { const ev = (sid, s, method, params) => send(s.ws, { method, params, sessionId: sid }); onTarget(t.targetId, (sid, s) => { ev(sid, s, 'Page.frameNavigated', { frame: frameOf(t), type: 'Navigation' }); ev(sid, s, 'Page.domContentEventFired', { timestamp: Date.now() / 1000 }); ev(sid, s, 'Page.loadEventFired', { timestamp: Date.now() / 1000 }); for (const name of ['DOMContentLoaded', 'load', 'networkIdle']) ev(sid, s, 'Page.lifecycleEvent', { frameId: t.targetId, loaderId: 'L' + t.targetId, name, timestamp: Date.now() / 1000 }); }); };
  function openSurface(spec = {}) {
    const t = targets.get(spec.targetId) || [...targets.values()][0];
    if (!t) return null;
    const surfaceId = spec.surfaceId || `surf-${spec.kind || 'generic'}-${++sseq}`;
    const now = Date.now();
    const answers = spec.answers || [{ id: 'accept', label: 'OK', kind: 'accept' }, { id: 'dismiss', label: 'Cancel', kind: 'dismiss' }];
    const s = { surfaceId, targetId: t.targetId, frameId: spec.frameId || t.targetId, kind: spec.kind || 'js-dialog', origin: spec.origin || 'https://example.test', frameOrigin: spec.frameOrigin || spec.origin || 'https://example.test',
      title: spec.title || `${spec.kind || 'js-dialog'} surface`, message: spec.message || '', fields: spec.fields || [], answers, actions: spec.actions || answers.map((a) => a.id),
      blocking: spec.blocking ?? true, blocksInput: spec.blocksInput ?? spec.blocking ?? true, modality: spec.modality || 'tab-modal', createdAt: spec.createdAt || now, openedAt: spec.openedAt || now, expiresAt: spec.expiresAt || null, detail: spec.detail || {}, ...(spec.extra || {}) };
    surfaces.set(surfaceId, s);
    if (spec.hold) t.held = surfaceId;
    vsEvent(t.targetId, 'VibeSpace.surfaceOpened', s);
    // Q3: a js-dialog goes NATIVE only to a session with Page on and surfaces off (agent-browser's own); `leakNative` = the broken kernel
    if (s.kind === 'js-dialog') onTarget(t.targetId, (sid, ss) => { if (ss.page && (!ss.vs || mode.leakNative)) send(ss.ws, { method: 'Page.javascriptDialogOpening', params: { url: t.url, message: s.message, type: (s.detail && s.detail.dialogType) || 'alert', hasBrowserHandler: true, defaultPrompt: (s.detail && s.detail.defaultPrompt) || '' }, sessionId: sid }); });
    return s;
  }
  function updateSurface(surfaceId, patch = {}) {
    const s = surfaces.get(surfaceId);
    if (!s) return { ok: false, code: 'no_such_surface' };
    const clean = {};
    for (const k of ['message', 'fields', 'answers', 'detail', 'expiresAt']) if (patch[k] !== undefined) { s[k] = patch[k]; clean[k] = patch[k]; }
    if (patch.title !== undefined) clean.title = patch.title; // a kernel that sends more than the five keys (the watch drops the rest)
    vsEvent(s.targetId, 'VibeSpace.surfaceUpdated', { surfaceId, patch: clean });
    return { ok: true };
  }
  function closeSurface(surfaceId, { how = 'answered', by = 'vibespace', outcome = null, silent = false } = {}) {
    const s = surfaces.get(surfaceId);
    if (!s) return false;
    surfaces.delete(surfaceId);
    if (!silent) vsEvent(s.targetId, 'VibeSpace.surfaceClosed', { surfaceId, how, by, reason: how === 'dismissed' ? 'cancelled' : how, outcome });
    if (s.kind === 'js-dialog') onTarget(s.targetId, (sid, ss) => { if (ss.page && (!ss.vs || mode.leakNative)) send(ss.ws, { method: 'Page.javascriptDialogClosed', params: { result: how === 'answered', userInput: '' }, sessionId: sid }); });
    const t = targets.get(s.targetId);
    if (t && t.held === surfaceId) { t.held = null; setTimeout(() => loaded(t), 5); } // the page continues
    return true;
  }
  const refuse = (code, error) => (mode.errorsAs === 'cdp' ? { __error: { code: -32000, message: `${code}: ${error}`, data: { code } } } : { ok: false, code, error });
  function answerSurface(p) {
    answered.push({ ...p, at: Date.now() });
    if (failQueue.length) { const code = failQueue.shift(); return refuse(code, `forced ${code}`); }
    const s = surfaces.get(p.surfaceId);
    if (!s) return refuse('no_such_surface', `No such surface: ${p.surfaceId}`);
    if (p.expectedOrigin && s.origin && p.expectedOrigin !== s.origin) return refuse('stale_origin', `Origin mismatch: expected ${p.expectedOrigin}, actual ${s.origin}`);
    const act = p.answerId || p.action;
    const allowed = (s.answers || []).map((a) => a.id).concat(s.actions || []);
    if (!allowed.includes(act)) return refuse('invalid_action', `Invalid answer "${act}"`);
    if (p.values && typeof p.values === 'object' && Object.keys(p.values).some((k) => !(s.fields || []).some((f) => f.fieldId === k))) return refuse('invalid_values', 'a value names no field');
    const a = (s.answers || []).find((x) => x.id === act);
    if (s.kind === 'webauthn') waEnd(s.surfaceId, { outcome: 'cancelled', error: 'NotAllowedError' }); // lane passkey-sink: a surface answer never carries a credential
    closeSurface(s.surfaceId, { how: a && a.kind === 'dismiss' ? 'dismissed' : 'answered', by: 'vibespace', outcome: { answerId: act, values: p.values || null, files: p.files || null } });
    return { ok: true, surfaceId: s.surfaceId, outcome: { answerId: act } };
  }
  // ── lane passkey-sink: the webauthn legs ──
  /** The page's promise settles (once): the ceremony leaves the pending map by both its ids. */
  function waEnd(key, result) {
    const entry = waPending.get(key);
    if (!entry) return null;
    waPending.delete(entry.surfaceId); waPending.delete(entry.requestId);
    entry.resolve(result);
    return entry;
  }
  function triggerWebAuthn(spec = {}) {
    const t = targets.get(spec.targetId) || [...targets.values()][0];
    if (!t) return null;
    const op = spec.op || spec.kind || 'get';
    const requestId = spec.requestId || `wa-fake-${++sseq}`;
    const surfaceId = spec.surfaceId || `surf-webauthn-${requestId}`;
    const origin = spec.origin || 'https://example.test';
    const challenge = spec.challenge || crypto.randomBytes(32).toString('base64url');
    const clientDataJSON = spec.clientDataJSON || Buffer.from(JSON.stringify({ type: op === 'create' ? 'webauthn.create' : 'webauthn.get', challenge, origin: spec.clientOrigin || origin, crossOrigin: false })).toString('base64url');
    const clientDataHash = spec.clientDataHash || crypto.createHash('sha256').update(Buffer.from(clientDataJSON, 'base64url')).digest('base64url');
    const req = { surfaceId, requestId, targetId: t.targetId, frameId: t.targetId, kind: op, op, origin, rpId: spec.rpId || new URL(origin).hostname, rpName: spec.rpName || 'Example', challenge,
      ...(spec.noClientDataJSON ? {} : { clientDataJSON }), clientDataHash, user: spec.user || null, pubKeyCredParams: spec.pubKeyCredParams || [{ type: 'public-key', alg: -7 }],
      allowCredentials: spec.allowCredentials || [], excludeCredentials: spec.excludeCredentials || [], userVerification: spec.userVerification || 'preferred', residentKey: spec.residentKey || 'preferred', mediation: spec.mediation || 'optional', timeoutMs: spec.timeoutMs || 60000 };
    const answerPromise = new Promise((resolve) => { const entry = { surfaceId, requestId, req, resolve }; waPending.set(surfaceId, entry); waPending.set(requestId, entry); });
    openSurface({ surfaceId, targetId: t.targetId, kind: 'webauthn', origin, title: `Passkey ${op} (${req.rpId})`, message: `Relying party ${req.rpId} requested Passkey ${op}`, blocking: true,
      answers: [{ id: 'select', label: 'Use Passkey', kind: 'credential' }, { id: 'cancel', label: 'Cancel', kind: 'dismiss' }], detail: { requestId, op, rpId: req.rpId, userVerification: req.userVerification } });
    if (!spec.noRequest) vsEvent(t.targetId, 'VibeSpace.webauthnRequest', req);
    return { request: req, answerPromise };
  }
  function webauthnAnswer(p) {
    waAnswered.push({ ...p, at: Date.now() });
    const key = p.surfaceId || p.requestId;
    if (waRefuseNext && waPending.get(key)) { const code = waRefuseNext; waRefuseNext = null; abortWebAuthn(key); return refuse(code, `No pending webauthn request: ${key}`); } // B-d981 cure: the page went away just before the answer
    const entry = waPending.get(key);
    if (!entry) return refuse('no_such_request', `No pending webauthn request: ${key}`);
    const ok = !!(p.get || p.create);
    waEnd(key, ok ? { outcome: 'completed', ...(p.get ? { get: p.get } : {}), ...(p.create ? { create: p.create } : {}) } : { outcome: 'cancelled', error: String(p.error || 'NotAllowedError') });
    closeSurface(entry.surfaceId, { how: ok ? 'answered' : 'dismissed', by: 'vibespace', outcome: { outcome: ok ? 'completed' : 'cancelled' } });
    return { ok: true, surfaceId: entry.surfaceId, requestId: entry.requestId };
  }
  // ── lane browser-login: the credential legs + r22 DOM/Fetch simulation ──
  function originOfUrl(u) { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.origin : null; } catch { return null; } }
  function matchSel(node, sel) {
    if (!node || node.isConnected === false) return false;
    const parts = String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
    return parts.some((p) => {
      if (p === '*') return true;
      if (p.startsWith('#')) return node.id === p.slice(1);
      if (p === '[contenteditable]') return !!node.isContentEditable;
      if (p === '[role="textbox"]') return node._role === 'textbox';
      if (node._selector && node._selector === p) return true;
      return node._tag === p.toLowerCase();
    });
  }
  function ensureFrameDoc(t, fid, url, isTop) {
    let f = t.frames.get(fid);
    if (f) return f;
    const nodes = [];
    const winListeners = new Map();
    const emitWin = (type, target) => {
      const set = winListeners.get(type);
      if (!set) return;
      for (const fn of [...set]) {
        try { fn({ type, target }); } catch { /* page listener threw */ }
      }
    };
    const moObservers = [];
    const notifyMo = (targetNode, record) => {
      for (const ob of [...moObservers]) {
        if (!ob.active || ob.target !== targetNode) continue;
        if (record.type === 'attributes' && ob.opts && ob.opts.attributes) {
          if (Array.isArray(ob.opts.attributeFilter) && !ob.opts.attributeFilter.includes(record.attributeName)) continue;
          queueMicrotask(() => { if (ob.active) { try { ob.cb([record]); } catch {} } });
        } else if (record.type === 'childList' && ob.opts && ob.opts.childList) {
          queueMicrotask(() => { if (ob.active) { try { ob.cb([record]); } catch {} } });
        }
      }
    };
    const parentBox = {
      nodeType: 1,
      tagName: 'FORM',
      appendChild(child) {
        if (child) {
          const idx = nodes.indexOf(child);
          if (idx >= 0) nodes.splice(idx, 1);
          nodes.push(child);
          child.parentNode = parentBox;
          child.parentElement = parentBox;
          child.isConnected = true;
          t.domNodes.set(child.backendNodeId, child);
          notifyMo(parentBox, { type: 'childList', target: parentBox });
        }
        return child;
      },
    };
    const doc = {
      readyState: 'complete',
      activeElement: null,
      documentElement: { _isDocRoot: true, _fid: fid, appendChild(c) { return parentBox.appendChild(c); } },
      body: { _isDocRoot: true, _fid: fid, appendChild(c) { return parentBox.appendChild(c); } },
      createElement(tag) {
        const tg = String(tag || 'input').toLowerCase();
        const bid = 90000 + (++objSeq);
        let mkId = `dyn-${bid}`;
        const mkAttrs = new Map([['type', 'text'], ['id', mkId]]);
        let mkType = 'text';
        const n2 = {
          nodeType: 1,
          backendNodeId: bid,
          get id() { return mkId; },
          set id(v) {
            mkId = String(v == null ? '' : v);
            if (mkId) { mkAttrs.set('id', mkId); n2._selector = `#${mkId}`; }
            else { mkAttrs.delete('id'); n2._selector = tg; }
            notifyMo(n2, { type: 'attributes', target: n2, attributeName: 'id' });
          },
          _selector: `#${mkId}`,
          _tag: tg,
          _role: tg === 'button' ? 'button' : 'textbox',
          _axName: '',
          _fid: fid,
          _inputEvents: [],
          tagName: tg.toUpperCase(),
          get type() { return mkType; },
          set type(v) { mkType = String(v || 'text').toLowerCase(); mkAttrs.set('type', mkType); notifyMo(n2, { type: 'attributes', target: n2, attributeName: 'type' }); },
          value: '',
          defaultValue: '',
          disabled: false,
          readOnly: false,
          hidden: false,
          inert: false,
          isConnected: false,
          isContentEditable: false,
          ownerDocument: doc,
          parentNode: null,
          parentElement: null,
          shadowRoot: null,
          style: { getPropertyValue: () => '', getPropertyPriority: () => '', setProperty() {}, removeProperty() {} },
          getAttribute: (k) => (mkAttrs.has(k) ? mkAttrs.get(k) : null),
          hasAttribute: (k) => mkAttrs.has(k),
          setAttribute: (k, v) => {
            const ks = String(k), vs = String(v);
            if (ks === 'id') { n2.id = vs; return; }
            if (ks === 'type') { n2.type = vs; return; }
            mkAttrs.set(ks, vs);
            notifyMo(n2, { type: 'attributes', target: n2, attributeName: ks });
          },
          removeAttribute: (k) => {
            const ks = String(k);
            if (ks === 'id') { n2.id = ''; return; }
            mkAttrs.delete(ks);
            notifyMo(n2, { type: 'attributes', target: n2, attributeName: ks });
          },
          remove() {
            n2.isConnected = false;
            n2.parentNode = null;
            n2.parentElement = null;
            const idx = nodes.indexOf(n2);
            if (idx >= 0) nodes.splice(idx, 1);
            t.domNodes.delete(bid);
            notifyMo(parentBox, { type: 'childList', target: parentBox });
          },
          closest: () => null,
          getBoundingClientRect: () => ({ width: 200, height: 32 }),
          scrollIntoView() {},
          focus() {
            if (n2.inert || n2.disabled || n2.isConnected === false) return;
            f.doc.activeElement = n2;
            f.emitWin('focusin', n2);
            f.emitWin('focus', n2);
          },
          select() {
            n2.focus();
            if (f.doc.activeElement === n2) { f.emitWin('selectstart', n2); f.emitWin('select', n2); }
          },
          click() { n2.focus(); },
          blur() { if (f.doc.activeElement === n2) f.doc.activeElement = null; },
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent(ev) { if (ev && ev.type === 'input') n2._inputEvents.push({ type: 'input' }); return true; },
        };
        return n2;
      },
      querySelector(sel) {
        if (!/^[#a-zA-Z0-9_.*,\s[\]="':-]+$/.test(String(sel || ''))) throw new SyntaxError('Invalid selector');
        return nodes.find((n) => matchSel(n, sel)) || null;
      },
      querySelectorAll(sel) { return nodes.filter((n) => matchSel(n, sel)); },
    };
    f = { id: fid, isTop: !!isTop, url: String(url || t.url), nodes, doc, parentBox, moObservers, notifyMo, axPadBytes: 0, winListeners, emitWin, topMarker: isTop ? {} : null, lastCtxId: 0 };
    t.frames.set(fid, f);
    return f;
  }
  // lane chrome-157 (vault-login round 32, Q3's leg): a page that changes its own title and address WITHOUT a navigation (the
  // leg's page copies what was typed into both) — Chrome says so in Target.targetInfoChanged
  function setTitle(targetId, title, url = null) {
    const t = targets.get(targetId); if (!t) return false;
    t.title = String(title); if (url) t.url = String(url);
    all({ method: 'Target.targetInfoChanged', params: { targetInfo: info(t) } });
    return true;
  }
  function setDom(targetId, { url, origin, elements = [], childFrames = [], axPadBytes = 0, newDocument = false } = {}) {
    const t = targets.get(targetId) || [...targets.values()][0];
    if (!t) return false;
    if (newDocument) t.doc = (t.doc || 0) + 1;   // (lane chrome-157: a scene's navigation — a re-render inside the document keeps its id)
    if (url) { t.url = String(url); t.title = String(url); }
    t.domOrigin = origin;
    t.frames.clear();
    t.domNodes.clear();
    const topF = ensureFrameDoc(t, t.targetId, t.url, true);
    topF.axPadBytes = Number(axPadBytes) || 0;
    t.childFrameInfos = childFrames.map((cf, i) => {
      const id = cf.id || `${t.targetId}-CF${i + 1}`;
      const u = String(cf.url || 'https://frame.example.test/');
      ensureFrameDoc(t, id, u, false);
      return { id, parentId: t.targetId, loaderId: `L-${id}`, url: u, securityOrigin: originOfUrl(u) || 'null', mimeType: 'text/html' };
    });
    let bseq = 500;
    for (const raw of elements) {
      const fid = raw.frameId ? String(raw.frameId) : t.targetId;
      const f = ensureFrameDoc(t, fid, t.url, fid === t.targetId);
      const bid = Number(raw.backendNodeId) || (++bseq);
      const tag = String(raw.tag || 'input').toLowerCase();
      const type = String(raw.type || 'text').toLowerCase();
      const attrs = new Map([['type', type], ...(raw.id ? [['id', String(raw.id)]] : []), ...(raw.autocomplete ? [['autocomplete', String(raw.autocomplete)]] : [])]);   // B-33da (r8470): a box's one-time-code hint
      let curType = type;
      const nodeListeners = new Map();
      const node = {
        nodeType: 1,
        backendNodeId: bid,
        id: raw.id ? String(raw.id) : '',
        _selector: raw.selector ? String(raw.selector) : (raw.id ? `#${raw.id}` : ''),
        _tag: tag,
        _role: String(raw.role || raw.axRole || (tag === 'button' ? 'button' : 'textbox')),
        _axName: String(raw.name ?? raw.axName ?? ''),
        _fid: fid,
        _focusHijackId: raw.focusHijackId ? String(raw.focusHijackId) : null,
        _focusHijackMode: raw.focusHijackMode ? String(raw.focusHijackMode) : 'sync',
        _postPrepareAttack: raw.postPrepareAttack ? String(raw.postPrepareAttack) : null,
        _hijackOnClear: !!raw.hijackBeforeInsert,
        _clearOnChange: !!raw.clearOnChange,
        _zeroBounds: !!raw.zeroBounds,
        _inputEvents: [],
        tagName: tag.toUpperCase(),
        get type() { return curType; },
        set type(v) { curType = String(v || 'text').toLowerCase(); attrs.set('type', curType); f.notifyMo(node, { type: 'attributes', target: node, attributeName: 'type' }); },
        value: String(raw.value || ''),
        defaultValue: String(raw.defaultValue || ''),
        disabled: !!raw.disabled,
        readOnly: !!raw.readOnly,
        hidden: !!raw.hidden,
        inert: false,
        isConnected: raw.connected !== false,
        maxLength: raw.maxLength != null ? Number(raw.maxLength) : -1,   // B-33da (r8470): a box of one character (a browser's default: -1)
        form: raw.form ? f.parentBox : null,   // B-33da (r8470): its form owner (the frame's own box)
        isContentEditable: !!raw.contentEditable,   // 主开发 r10302 (row B-f72e): an editable region (a scene's), never by default
        _axReadBack: raw.axReadBack && typeof raw.axReadBack === 'object' ? { role: String(raw.axReadBack.role || ''), name: String(raw.axReadBack.name ?? '') } : null,   // row B-f72e: a planted read-back
        ownerDocument: f.doc,
        parentNode: f.parentBox,
        parentElement: f.parentBox,
        shadowRoot: null,
        style: { getPropertyValue: () => '', getPropertyPriority: () => '', setProperty() {}, removeProperty() {} },
        getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
        hasAttribute: (k) => attrs.has(k),
        setAttribute: (k, v) => {
          attrs.set(String(k), String(v));
          f.notifyMo(node, { type: 'attributes', target: node, attributeName: String(k) });
          if (String(k) === 'inert' && raw.moStripInert) {
            queueMicrotask(() => {
              node.inert = false;
              attrs.delete('inert');
              node.focus();
            });
          }
        },
        removeAttribute: (k) => { attrs.delete(String(k)); f.notifyMo(node, { type: 'attributes', target: node, attributeName: String(k) }); },
        closest: () => null,
        getBoundingClientRect: () => (node._zeroBounds ? { width: 0, height: 0 } : { width: 200, height: 32 }),
        scrollIntoView() {},
        addEventListener(evType, fn) {
          const k = String(evType || '');
          if (!nodeListeners.has(k)) nodeListeners.set(k, new Set());
          if (typeof fn === 'function') nodeListeners.get(k).add(fn);
        },
        removeEventListener(evType, fn) {
          const s = nodeListeners.get(String(evType || ''));
          if (s) s.delete(fn);
        },
        remove() {
          node.isConnected = false;
          node.parentNode = null;
          node.parentElement = null;
          const idx = f.nodes.indexOf(node);
          if (idx >= 0) f.nodes.splice(idx, 1);
          if (f.doc.activeElement === node) {
            f.doc.activeElement = null;
            const bs = nodeListeners.get('blur');
            if (bs) for (const fn of [...bs]) { try { fn({ type: 'blur', target: node }); } catch {} }
          }
          f.notifyMo(f.parentBox, { type: 'childList', target: f.parentBox });
        },
        replaceWith(other) {
          const idx = f.nodes.indexOf(node);
          node.isConnected = false;
          node.parentNode = null;
          node.parentElement = null;
          if (f.doc.activeElement === node) {
            f.doc.activeElement = null;
            const bs = nodeListeners.get('blur');
            if (bs) for (const fn of [...bs]) { try { fn({ type: 'blur', target: node }); } catch {} }
          }
          if (other) {
            other.isConnected = true;
            other.parentNode = f.parentBox;
            other.parentElement = f.parentBox;
            if (idx >= 0) f.nodes.splice(idx, 1, other);
            else f.nodes.push(other);
            t.domNodes.set(other.backendNodeId, other);
          } else if (idx >= 0) {
            f.nodes.splice(idx, 1);
          }
          f.notifyMo(f.parentBox, { type: 'childList', target: f.parentBox });
        },
        click() { node.focus(); },
        select() {
          node.focus();
          if (f.doc.activeElement === node) {
            f.emitWin('selectstart', node);
            f.emitWin('select', node);
          }
        },
        focus() {
          if (node.inert || node.disabled || node.isConnected === false) return;
          const prevAct = f.doc.activeElement;
          f.doc.activeElement = node;
          if (prevAct && prevAct !== node) {
            const pbs = prevAct._nodeListeners && prevAct._nodeListeners.get('blur');
            if (pbs) for (const fn of [...pbs]) { try { fn({ type: 'blur', target: prevAct }); } catch {} }
          }
          f.emitWin('focusin', node);
          f.emitWin('focus', node);
          if (node._focusHijackId) {
            const steal = () => {
              const other = f.nodes.find((o) => o.id === node._focusHijackId || o._selector === node._focusHijackId);
              if (!other) { f.doc.activeElement = null; return; }
              if (node._postPrepareAttack === 'strip-inert') {
                other.inert = false;
                other.removeAttribute('inert');
                other.focus();
                return;
              }
              if (node._postPrepareAttack === 'click') {
                other.click();
                return;
              }
              if (node._postPrepareAttack === 'select') {
                other.inert = false;
                other.removeAttribute('inert');
                other.select();
                return;
              }
              if (node._postPrepareAttack === 'move') {
                f.parentBox.appendChild(node);
                other.inert = false;
                other.removeAttribute('inert');
                other.focus();
                return;
              }
              if (node._postPrepareAttack === 'replace') {
                const dyn = f.doc.createElement('input');
                dyn.id = 'dyn-decoy';
                node.replaceWith(dyn);
                dyn.focus();
                return;
              }
              if (other.inert || other.disabled || other.isConnected === false) return;
              f.doc.activeElement = other;
              f.emitWin('focusin', other);
              f.emitWin('focus', other);
            };
            if (node._focusHijackMode === 'microtask') queueMicrotask(steal);
            else if (node._focusHijackMode === 'timeout') setTimeout(steal, 0);
            else if (node._focusHijackMode === 'post-prepare') setTimeout(steal, 15);
            else steal();
          }
        },
        blur() {
          if (f.doc.activeElement === node) {
            f.doc.activeElement = null;
            const bs = nodeListeners.get('blur');
            if (bs) for (const fn of [...bs]) { try { fn({ type: 'blur', target: node }); } catch {} }
          }
        },
        _nodeListeners: nodeListeners,
        dispatchEvent(ev) {
          if (ev && ev.type === 'input') {
            node._inputEvents.push({ type: 'input' });
            if (node._hijackOnClear) f.doc.activeElement = null;
          }
          if (ev && ev.type === 'change' && node._clearOnChange) node.value = '';
          return true;
        },
      };
      f.nodes.push(node);
      t.domNodes.set(bid, node);
    }
    topF.doc.activeElement = null;
    // (lane chrome-157) A re-render INSIDE the document keeps the isolated worlds Chrome made for it: they
    // see the live DOM, so each is re-bound to the rebuilt frame. A new document ends them (Chrome destroys
    // the contexts), as does a frame the re-render removed.
    for (const [cid, c] of isoContexts) {
      if (c.targetId !== t.targetId) continue;
      if (newDocument || !t.frames.has(c.frameId)) { isoContexts.delete(cid); continue; }
      c.sandbox = createWorldSandbox(t, c.frameId);
      t.frames.get(c.frameId).lastCtxId = cid;
    }
    return true;
  }
  function createWorldSandbox(t, fid) {
    const f = ensureFrameDoc(t, fid, t.url, fid === t.targetId);
    const topF = ensureFrameDoc(t, t.targetId, t.url, true);
    const locOrigin = fid === t.targetId
      ? (t.domOrigin !== undefined ? t.domOrigin : (originOfUrl(f.url) || 'null'))
      : (originOfUrl(f.url) || 'null');
    const win = {
      document: f.doc,
      location: { origin: locOrigin, href: f.url },
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
      Event: class Event { constructor(type, init) { this.type = String(type); this.bubbles = !!(init && init.bubbles); } },
      MutationObserver: class MutationObserver {
        constructor(cb) { this.cb = cb; this.active = false; this.target = null; this.opts = null; }
        observe(target, opts = {}) { this.target = target; this.opts = opts; this.active = true; f.moObservers.push(this); }
        disconnect() { this.active = false; }
      },
      setTimeout,
      clearTimeout,
      queueMicrotask,
      addEventListener(type, fn) {
        const k = String(type || '');
        if (!f.winListeners.has(k)) f.winListeners.set(k, new Set());
        if (typeof fn === 'function') f.winListeners.get(k).add(fn);
      },
      removeEventListener(type, fn) {
        const set = f.winListeners.get(String(type || ''));
        if (set) set.delete(fn);
      },
    };
    win.window = win;
    win.top = f.isTop ? win : { document: topF.doc };
    win.self = win; win.origin = locOrigin;   // B-5f2e (r5875): a window's own origin (self.origin) as a browser answers it — this stand-in sandboxes nothing, so it is the location's
    return vm.createContext(win);
  }
  function readDomValues(targetId) {
    const t = targets.get(targetId) || [...targets.values()][0];
    if (!t) return {};
    const out = {};
    for (const node of t.domNodes.values()) {
      const k = node.id || node._selector || String(node.backendNodeId);
      out[k] = node.value;
    }
    return out;
  }
  function readDomInputCounts(targetId) {
    const t = targets.get(targetId) || [...targets.values()][0];
    if (!t) return {};
    const out = {};
    for (const node of t.domNodes.values()) {
      const k = node.id || node._selector || String(node.backendNodeId);
      out[k] = { valueLen: String(node.value || '').length, inputEvents: node._inputEvents.length, type: node.type };
    }
    return out;
  }
  function simulateSubmitRequest(targetIdOrOpts, opts = {}) {
    const o = typeof targetIdOrOpts === 'object' && targetIdOrOpts !== null ? targetIdOrOpts : { targetId: targetIdOrOpts, ...opts };
    const t = targets.get(o.targetId) || [...targets.values()][0];
    if (!t) return Promise.resolve({ action: 'no_target' });
    const requestId = `req-${++reqSeq}`;
    const url = String(o.url || t.url);
    const method = String(o.method || 'POST');
    const postData = o.omitInlinePostData ? undefined : (o.postData !== undefined ? String(o.postData) : '');
    const fullPostData = o.fullPostData !== undefined ? String(o.fullPostData) : (o.postData !== undefined ? String(o.postData) : '');
    const hasPostData = o.hasPostData !== undefined ? !!o.hasPostData : fullPostData.length > 0;
    const headers = o.headers && typeof o.headers === 'object' ? { ...o.headers } : {};
    const resourceType = String(o.resourceType || 'Fetch');
    return new Promise((resolve) => {
      let sent = 0;
      pendingFetches.set(requestId, {
        targetId: t.targetId,
        resourceType,
        postData: fullPostData,
        fullPostData,
        getPostDataError: o.getPostDataError ? String(o.getPostDataError) : null,
        finish: o.finish !== false,
        resolve,
      });
      onTarget(t.targetId, (sid, s) => {
        if (s.net) {
          send(s.ws, {
            method: 'Network.requestWillBeSent',
            params: { requestId, request: { url, method, headers }, type: resourceType },
            sessionId: sid,
          });
        }
        const matchFetch = s.fetch && (!Array.isArray(s.fetchPatterns) || !s.fetchPatterns.length || s.fetchPatterns.some((pt) => !pt.resourceType || pt.resourceType === resourceType));
        if (matchFetch) {
          sent++;
          send(s.ws, {
            method: 'Fetch.requestPaused',
            params: {
              requestId,
              networkId: requestId,
              request: {
                url,
                method,
                headers,
                hasPostData,
                ...(postData !== undefined ? { postData } : {}),
              },
              frameId: t.targetId,
              resourceType,
            },
            sessionId: sid,
          });
        }
      });
      if (!sent) { pendingFetches.delete(requestId); resolve({ action: 'unwatched' }); }
    });
  }
  function detectCredentialForm(spec = {}) {
    const t = targets.get(spec.targetId) || [...targets.values()][0];
    if (!t) return null;
    const surfaceId = spec.surfaceId || spec.formId || `surf-cred-${++sseq}`;
    const origin = spec.origin || originOfUrl(t.url) || 'https://example.test';
    const kind = spec.kind || 'login';
    const fields = spec.fields || (kind === 'signup'
      ? [{ fieldId: 'f-1-1', type: 'username', role: 'username', name: 'email', label: 'Email' }, { fieldId: 'f-1-2', type: 'new-password', role: 'new-password', name: 'password', label: 'Password', constraints: spec.constraints || { minLength: 8, maxLength: 64, pattern: null, required: true } }]
      : [{ fieldId: 'f-1-1', type: 'username', role: 'username', name: 'username', label: 'Username' }, { fieldId: 'f-1-2', type: 'password', role: 'current-password', name: 'password', label: 'Password', constraints: { minLength: 8, maxLength: 128, pattern: null, required: true } }, ...(spec.otp ? [{ fieldId: 'f-1-3', type: 'otp', role: 'otp', name: 'code', label: 'Code' }] : [])]);
    const form = { surfaceId, formId: surfaceId, targetId: t.targetId, frameId: spec.frameId || 'main', origin, pageOrigin: spec.pageOrigin || origin, frameOrigin: spec.frameOrigin || origin, actionOrigin: spec.actionOrigin || origin, kind, fields, hasSubmit: spec.hasSubmit ?? true };
    forms.set(surfaceId, { form, typed: new Map(), filledBy: new Map() });
    vsEvent(t.targetId, 'VibeSpace.credentialFormDetected', form);
    return form;
  }
  function submitCredentialForm(spec = {}) {
    const f = forms.get(spec.surfaceId || spec.formId || '') || null;
    const t = targets.get((f && f.form.targetId) || spec.targetId) || [...targets.values()][0];
    if (!t) return null;
    const origin = spec.origin || (f && f.form.pageOrigin) || originOfUrl(t.url) || 'https://example.test';
    // the real kernel: the box still holds the vault's own value ⇒ no password in the event (mode.omitFilledPassword)
    const echo = spec.password && !(mode.omitFilledPassword && f && [...f.filledBy].some(([id, v]) => v === spec.password && f.typed.get(id) === v));
    submitted.push({ surfaceId: spec.surfaceId || (f && f.form.surfaceId) || null, hasPassword: !!echo });
    const ev = { surfaceId: spec.surfaceId || (f && f.form.surfaceId) || `surf-cred-${++sseq}`, formId: spec.surfaceId || (f && f.form.surfaceId) || undefined, targetId: t.targetId, origin, pageOrigin: origin, frameOrigin: origin, usernameHint: spec.usernameHint || '', ...(echo ? { password: spec.password } : {}), outcome: spec.outcome || 'navigated' };
    vsEvent(t.targetId, 'VibeSpace.credentialSubmitted', ev);
    return { surfaceId: ev.surfaceId, origin, usernameHint: ev.usernameHint, outcome: ev.outcome };
  }
  function fillCredential(p) {
    const key = p.surfaceId || p.formId || '';
    const f = forms.get(key);
    if (p.expectedOrigin && f && f.form.pageOrigin && p.expectedOrigin !== f.form.pageOrigin) return refuse('stale_origin', `Origin mismatch: expected ${p.expectedOrigin}, actual ${f.form.pageOrigin}`);
    const entries = p.values && typeof p.values === 'object' ? Object.entries(p.values) : [];
    if (!entries.length) return refuse('invalid_values', 'values required');
    if (f) for (const [id] of entries) if (!f.form.fields.some((x) => x.fieldId === id)) return refuse('invalid_values', `Unknown kernel fieldId: ${id}`);
    filled.push({ surfaceId: key || null, count: entries.length, expectedOrigin: p.expectedOrigin || null, submit: !!p.submit });
    if (f) for (const [id, v] of entries) { f.typed.set(id, String(v)); f.filledBy.set(id, String(v)); }
    if (p.submit && f) {
      const typeOf = (id) => (f.form.fields.find((x) => x.fieldId === id) || {}).type;
      const user = [...f.typed].find(([id]) => typeOf(id) === 'username');
      const pw = [...f.typed].find(([id]) => typeOf(id) === 'new-password') || [...f.typed].find(([id]) => typeOf(id) === 'password');
      setTimeout(() => submitCredentialForm({ surfaceId: key, usernameHint: user ? user[1] : '', password: pw ? pw[1] : undefined }), 5);
    }
    return { ok: true, filled: entries.length, surfaceId: key || null };
  }
  /** The page aborts its own ceremony (its AbortSignal, its timeout, a navigation): the surface closes by the page. */
  function abortWebAuthn(key) {
    const entry = waEnd(key, { outcome: 'aborted', error: 'AbortError' });
    if (entry) closeSurface(entry.surfaceId, { how: 'dismissed', by: 'page' });
    return !!entry;
  }
  function answer(ws, m) {
    const p = m.params || {};
    const ss = m.sessionId ? sessions.get(m.sessionId) : null;
    const t = ss ? targets.get(ss.targetId) : null;
    const ev = (method, params) => send(ws, { method, params, ...(m.sessionId ? { sessionId: m.sessionId } : {}) });
    if (mode.standard && /^VibeSpace\./.test(String(m.method))) return { __error: { code: -32601, message: `'${m.method}' wasn't found` } };
    switch (m.method) {
      case 'Browser.getVersion': return { protocolVersion: '1.3', product: PRODUCT, revision: '@fake', userAgent: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) ${PRODUCT} Safari/537.36`, jsVersion: '15.0' };
      case 'Browser.close': setTimeout(() => close().then(() => { if (asProgram) process.exit(0); }), 10); return {};
      case 'Target.setDiscoverTargets': if (p.discover) for (const x of targets.values()) send(ws, { method: 'Target.targetCreated', params: { targetInfo: info(x) } }); return {};
      case 'Target.getTargets': return { targetInfos: [...targets.values()].map(info) };
      case 'Target.getTargetInfo': { const x = targets.get(p.targetId) || t || [...targets.values()][0]; return x ? { targetInfo: info(x) } : { targetInfo: { targetId: browserId, type: 'browser', title: '', url: '', attached: true } }; }
      case 'Target.setAutoAttach': if (!m.sessionId && p.autoAttach && !autoAttach) { autoAttach = true; for (const x of targets.values()) attach(ws, x); } return {};
      case 'Target.createTarget': { const x = newTarget(p.url); all({ method: 'Target.targetCreated', params: { targetInfo: info(x) } }); if (autoAttach) attach(ws, x); return { targetId: x.targetId }; }
      case 'Target.attachToTarget': { const x = targets.get(p.targetId); if (!x) return { __error: { code: -32602, message: 'No target with given id found' } }; return { sessionId: attach(ws, x) }; }
      case 'Target.detachFromTarget': { const sid = p.sessionId || m.sessionId; const x = targets.get((sessions.get(sid) || {}).targetId); if (x) x.sessions.delete(sid); sessions.delete(sid); if (x) vDrop(x.targetId); return {}; }
      case 'Target.closeTarget': { const x = targets.get(p.targetId); if (!x) return { success: false }; targets.delete(x.targetId); for (const s of [...surfaces.values()]) if (s.targetId === x.targetId) surfaces.delete(s.surfaceId); all({ method: 'Target.targetDestroyed', params: { targetId: x.targetId } }); return { success: true }; }
      case 'WebAuthn.enable': if (mode.virtualAuth && t) vEnv.add(t.targetId); return {};
      case 'WebAuthn.disable': if (mode.virtualAuth && t) vDrop(t.targetId); return {};
      case 'WebAuthn.addVirtualAuthenticator': { if (!mode.virtualAuth) return {}; if (!t || !vEnv.has(t.targetId)) return { __error: { code: -32000, message: NOT_ENABLED } }; const a = 'VA-' + crypto.randomUUID().slice(0, 8); vAuths.set(a, t.targetId); return { authenticatorId: a }; }
      case 'WebAuthn.removeVirtualAuthenticator': if (mode.virtualAuth) vAuths.delete(p.authenticatorId); return {};
      case 'WebAuthn.getCredentials': { if (!mode.virtualAuth) return {}; if (!t || !vEnv.has(t.targetId)) return { __error: { code: -32000, message: NOT_ENABLED } }; return vAuths.has(p.authenticatorId) ? { credentials: [] } : { __error: { code: -32000, message: 'Could not find a Virtual Authenticator matching the ID' } }; }
      case 'Page.enable': if (ss) ss.page = true; if (t && mode.holdEnable && mode.holdEnable.has(t.targetId)) return { __noreply: true }; return {};
      case 'Page.getFrameTree': {
        const x = t || [...targets.values()][0];
        return { frameTree: { frame: frameOf(x), ...(x && x.childFrameInfos && x.childFrameInfos.length ? { childFrames: x.childFrameInfos.map((cf) => ({ frame: cf })) } : {}) } };
      }
      case 'Page.createIsolatedWorld': {
        const x = t || [...targets.values()][0];
        const fid = String(p.frameId || (x ? x.targetId : ''));
        const cid = ++ctxSeq;
        const sandbox = x ? createWorldSandbox(x, fid) : vm.createContext({});
        if (x) ensureFrameDoc(x, fid, x.url, fid === x.targetId).lastCtxId = cid;
        isoContexts.set(cid, { targetId: x ? x.targetId : null, frameId: fid, sandbox });
        return { executionContextId: cid };
      }
      case 'DOM.enable': return {};
      case 'Accessibility.getFullAXTree': {
        const x = t || [...targets.values()][0];
        const fid = String(p.frameId || (x ? x.targetId : ''));
        const f = x ? x.frames.get(fid) : null;
        const els = (f ? f.nodes : []).filter((el) => !el.hidden && el.isConnected !== false);
        const pad = f && f.axPadBytes > 0 ? 'x'.repeat(f.axPadBytes) : undefined;
        return {
          nodes: els.map((el) => ({
            nodeId: `ax-${el.backendNodeId}`,
            backendDOMNodeId: el.backendNodeId,
            ignored: false,
            role: { type: 'role', value: el._role },
            name: { type: 'computedString', value: el._axName },
            ...(pad ? { description: { type: 'computedString', value: pad } } : {}),
          })),
        };
      }
      case 'Accessibility.queryAXTree': {
        const x = t || [...targets.values()][0];
        const refObj = p.objectId ? objMap.get(String(p.objectId)) : null;
        const refDom = !refObj && p.backendNodeId ? (x && x.domNodes.get(Number(p.backendNodeId))) : null;
        const fid = String((refObj && refObj.fid) || (refDom && refDom._fid) || p.frameId || (x ? x.targetId : ''));
        const f = x ? x.frames.get(fid) : null;
        const wantRole = p.role !== undefined && p.role !== null && String(p.role) !== '' ? String(p.role).toLowerCase() : null;
        const wantName = p.accessibleName !== undefined && p.accessibleName !== null && String(p.accessibleName) !== '' ? String(p.accessibleName) : null;
        const els = (f ? f.nodes : []).filter((el) => {
          if (el.hidden || el.isConnected === false) return false;
          if (wantRole && String(el._role || '').toLowerCase() !== wantRole) return false;
          if (wantName !== null && String(el._axName || '') !== wantName) return false;
          return true;
        });
        const pad = f && f.axPadBytes > 0 ? 'x'.repeat(f.axPadBytes) : undefined;
        return {
          nodes: els.map((el) => ({
            nodeId: `ax-${el.backendNodeId}`,
            backendDOMNodeId: el.backendNodeId,
            ignored: false,
            role: { type: 'role', value: el._role },
            name: { type: 'computedString', value: el._axName },
            ...(pad ? { description: { type: 'computedString', value: pad } } : {}),
          })),
        };
      }
      case 'Accessibility.getPartialAXTree': {   // 主开发 r10302 (row B-f72e): the fill's read-back of a ref — the node's OWN accessibility node by its backend id
        const x = t || [...targets.values()][0];
        const el = x ? x.domNodes.get(Number(p.backendNodeId)) : null;
        if (!el || el.isConnected === false) return { __error: { code: -32000, message: 'Could not find node with given id' } };
        const rb = el._axReadBack || null;   // a scene's planted read-back that differs from what the list and the query read
        return { nodes: [{ nodeId: `ax-${el.backendNodeId}`, backendDOMNodeId: el.backendNodeId, ignored: !!el.hidden, role: { type: 'role', value: rb ? rb.role : el._role }, name: { type: 'computedString', value: rb ? rb.name : el._axName } }] };
      }
      case 'DOM.describeNode': {
        const x = t || [...targets.values()][0];
        const el = p.objectId ? ((objMap.get(String(p.objectId)) || {}).node || null) : x ? x.domNodes.get(Number(p.backendNodeId)) : null;   // (the vault's focus pin: the selector road describes the isolated world's target by its object)
        if (!el || el.isConnected === false) return { __error: { code: -32000, message: 'Could not find node with given id' } };
        return { node: { nodeId: el.backendNodeId, backendNodeId: el.backendNodeId, nodeName: el.tagName, localName: el._tag, frameId: el._fid } };
      }
      case 'DOM.resolveNode': {
        const x = t || [...targets.values()][0];
        const ctxId = Number(p.executionContextId);
        const ctx = isoContexts.get(ctxId);
        const wantFid = ctx ? ctx.frameId : (x ? x.targetId : '');
        const el = x ? x.domNodes.get(Number(p.backendNodeId)) : null;
        if (!el || el.isConnected === false || el._fid !== wantFid) return { __error: { code: -32000, message: 'Cannot find context or node' } };
        const oid = `obj-${++objSeq}`;
        objMap.set(oid, { target: x, fid: wantFid, node: el, ctxId });
        return { object: { type: 'object', objectId: oid } };
      }
      case 'Runtime.releaseObject': objMap.delete(String(p.objectId || '')); return {};
      case 'Runtime.releaseObjectGroup': return {};
      case 'Runtime.callFunctionOn': {
        const ref = objMap.get(String(p.objectId || ''));
        if (!ref || !ref.node || ref.node.isConnected === false) return { result: { type: 'boolean', value: false } };
        const ctx = isoContexts.get(ref.ctxId) || (ref.target && isoContexts.get((ref.target.frames.get(ref.fid) || {}).lastCtxId));
        if (!ctx || !ctx.sandbox) return { result: { type: 'boolean', value: false } };
        try {
          const fn = vm.runInContext(`(${p.functionDeclaration})`, ctx.sandbox);
          const v = fn.apply(ref.node, (p.arguments || []).map((a) => a.value));
          if (p.awaitPromise && v && typeof v.then === 'function') {
            return Promise.resolve(v).then(
              (val) => ({ result: { type: typeof val, value: val } }),
              (err) => ({ exceptionDetails: { text: String(err && err.message) }, result: { type: 'object', subtype: 'error' } }),
            );
          }
          return { result: { type: typeof v, value: v } };
        } catch (err) {
          return { exceptionDetails: { text: String(err && err.message) }, result: { type: 'object', subtype: 'error' } };
        }
      }
      case 'Input.insertText': {
        // the vault's focus pin (主开发 r7052): what stands INERT in the tab's top document at the insert (the fill's writes to the page,
        // counted), and the pin's own refusal of an insert — a protocol ERROR «focus_moved», nothing typed
        if (t) { const topF0 = t.frames.get(t.targetId); insertSnaps.push({ inert: topF0 ? topF0.nodes.filter((n) => n && n.inert === true).length : 0 }); }
        if (mode.insertFocusMoved) return { __error: { code: -32000, message: 'focus_moved' } };
        // B-33da (主开发 r8457, the kernel's box row 2368): a page whose beforeinput listener TAKES the insert's whole data (it prevents the
        // default and writes its own box with it) — the kernel then answers focus_moved: the insert did not land in the pinned node, the
        // page holds the value. The event reaches the window's listeners of every world as a TRUSTED one (the browser's own, as Chrome's is)
        if (mode.insertTakenThenMoved && t) {
          // r8470: `true` — the page writes what it took into the pinned field; { spread: true } — the six-box widget writes one character a
          // box from the pinned box on (the boxes of one character, in the document's order); { focusTo: id } — then moves the focus there
          const how = typeof mode.insertTakenThenMoved === 'object' ? mode.insertTakenThenMoved : {};
          const topT = t.frames.get(t.targetId), act0 = topT && topT.doc ? topT.doc.activeElement : null;
          const actT = (pinLease && pinNode && topT ? topT.nodes.find((n) => n && Number(n.backendNodeId) === pinNode) : null) || act0;   // the PINNED node (row 2368's shape)
          const text = String(p.text || '');
          const ev = { type: 'beforeinput', isTrusted: true, inputType: 'insertText', data: text, target: actT, defaultPrevented: true };
          for (const fn of [...((topT && topT.winListeners && topT.winListeners.get('beforeinput')) || [])]) { try { fn(ev); } catch { /* a listener threw */ } }
          if (how.spread && actT && topT) {
            const boxes = topT.nodes.filter((n) => n && n.isConnected !== false && Number(n.maxLength) === 1), i0 = boxes.indexOf(actT);
            if (i0 >= 0) [...text].forEach((ch, k) => { if (boxes[i0 + k]) boxes[i0 + k].value = ch; });
          } else if (actT && typeof actT.value === 'string') actT.value = text;   // the page's own write of what it took
          if (how.focusTo && topT) { const to = topT.nodes.find((n) => n && n.id === String(how.focusTo)); if (to && typeof to.focus === 'function') to.focus(); }
          return { __error: { code: -32000, message: 'focus_moved' } };
        }
        pinGone();   // r7375 (2): a pin standing on the tab — the insert lands in THAT node or nowhere (the contract)
        if (pinLease && pinNode && t) { const topP = t.frames.get(t.targetId); const actP = topP && topP.doc ? topP.doc.activeElement : null; if (!actP || Number(actP.backendNodeId) !== pinNode) return { __error: { code: -32000, message: 'focus_moved' } }; }
        const doInsert = () => {
          if (t) {
            const topF = t.frames.get(t.targetId);
            const act = topF && topF.doc ? topF.doc.activeElement : null;
            if (act && act.isConnected !== false && !act.inert && !act.disabled && !act.readOnly && typeof act.value === 'string') {
              act.value += String(p.text || '');
              act._inputEvents.push({ type: 'insertText', len: String(p.text || '').length });
            }
          }
          return {};
        };
        if (mode.preInsertDelayMs > 0) {
          return new Promise((r) => setTimeout(() => r(doInsert()), Number(mode.preInsertDelayMs)));
        }
        return doInsert();
      }
      case 'Fetch.enable': if (ss) { ss.fetch = true; ss.fetchPatterns = Array.isArray(p.patterns) ? p.patterns : [{ urlPattern: '*' }]; } return {};
      case 'Fetch.disable': if (ss) { ss.fetch = false; ss.fetchPatterns = []; } return {};
      case 'Network.enable': if (ss) ss.net = true; return {};
      case 'Network.disable': if (ss) ss.net = false; return {};
      case 'Fetch.getRequestPostData': {
        const pf = pendingFetches.get(String(p.requestId || ''));
        if (!pf) return { __error: { code: -32000, message: 'No pending request' } };
        if (pf.getPostDataError) return { __error: { code: -32000, message: pf.getPostDataError } };
        return { postData: String(pf.fullPostData ?? pf.postData ?? '') };
      }
      case 'Fetch.continueResponse':
      case 'Fetch.continueRequest': {
        const pf = pendingFetches.get(String(p.requestId || ''));
        if (pf) {
          pendingFetches.delete(String(p.requestId));
          pf.resolve({ action: 'continue' });
          if (pf.finish && pf.resourceType !== 'Document') {
            setTimeout(() => onTarget(pf.targetId, (sid, s) => { if (s.net) send(s.ws, { method: 'Network.loadingFinished', params: { requestId: String(p.requestId) }, sessionId: sid }); }), 5);
          }
        }
        return {};
      }
      case 'Fetch.failRequest': {
        const pf = pendingFetches.get(String(p.requestId || ''));
        if (pf) { pendingFetches.delete(String(p.requestId)); pf.resolve({ action: 'fail', errorReason: p.errorReason || 'Failed' }); }
        return {};
      }
      case 'Page.reload': if (t) { t.doc = (t.doc || 0) + 1; setTimeout(() => loaded(t), 5); } return {};   // (lane chrome-157, P4: a reload is a new document — a new loaderId, the same address)
      case 'Page.navigate': if (t) {
        t.doc = (t.doc || 0) + 1;   // (a new document)
        t.url = String(p.url || 'about:blank'); t.title = t.url;
        const want = /#vs-surface=([a-z-]+)(?::([a-z]+))?/.exec(t.url);
        const login = /#vs-login=([a-z-]+)/.exec(t.url), typed = /#vs-typed=([^:#]+):([^#]+)/.exec(t.url); // lane browser-login
        if (login) {
          setDom(t.targetId, {
            url: t.url,
            elements: [
              { id: 'u', tag: 'input', type: 'email', name: 'Username' },
              { id: 'pw', tag: 'input', type: 'password', name: 'Password' },
              { id: 'npw', tag: 'input', type: 'password', name: 'New password' },
            ],
          });
        }
        if (want) setTimeout(() => openSurface(want[1] === 'js-dialog' ? { ...jsDialogSpec(want[2] || 'confirm', { message: 'Leave this page?', origin: 'https://example.test' }), targetId: t.targetId, hold: true } : { kind: want[1], targetId: t.targetId, hold: true }), 30);
        else if (mode.proxy && /^https?:/i.test(t.url)) { const nav = t.url; fetchVia(nav).then((r) => { if (r && t.url === nav) t.title = `egress ${r.status}: ${r.body.trim().split('\n')[0]}`; loaded(t); }); } // lane engine-spi-egress
        else { setTimeout(() => loaded(t), 5); if (login) setTimeout(() => detectCredentialForm({ targetId: t.targetId, kind: login[1] }), 20); if (typed) { const [who, pw] = [typed[1], typed[2]].map(decodeURIComponent); setTimeout(() => submitCredentialForm({ targetId: t.targetId, usernameHint: who, password: pw }), 20); } }
      } return { frameId: t ? t.targetId : 'F', loaderId: t ? loaderOf(t) : 'L' };
      case 'Page.handleJavaScriptDialog': { // agent-browser's own session (surfaces off) answering the native face of a js-dialog surface
        const s = t ? [...surfaces.values()].find((x) => x.targetId === t.targetId && x.kind === 'js-dialog') : null;
        if (!s) return { __error: { code: -32602, message: 'No dialog is showing' } };
        closeSurface(s.surfaceId, { how: p.accept ? 'answered' : 'dismissed', by: 'page' });
        return {};
      }
      case 'Runtime.enable': if (t) setTimeout(() => ev('Runtime.executionContextCreated', { context: { id: 1, origin: '', name: '', uniqueId: 'U' + t.targetId, auxData: { isDefault: true, type: 'default', frameId: t.targetId } } }), 1); return {};
      case 'Runtime.evaluate': {
        const expr = String(p.expression || '');
        // B-33da (主开发 r8331): a page world that REFUSES one expression — its text holds mode.evalFailsOn — answers an exception, as a throw would
        if (mode.evalFailsOn && expr.includes(String(mode.evalFailsOn))) return { exceptionDetails: { text: 'the stand-in: this expression fails here (mode.evalFailsOn)' }, result: { type: 'object', subtype: 'error' } };
        const ctx = p.contextId != null ? isoContexts.get(Number(p.contextId)) : null;
        if (ctx && ctx.sandbox) {
          try {
            const v = vm.runInContext(expr, ctx.sandbox);
            if (!p.returnByValue && v && typeof v === 'object' && (v._isDocRoot || v.nodeType === 1)) {
              const oid = `obj-${++objSeq}`;
              objMap.set(oid, { target: t, fid: v._fid || ctx.frameId, node: v, ctxId: Number(p.contextId) });
              return { result: { type: 'object', objectId: oid } };
            }
            if (p.awaitPromise && v && typeof v.then === 'function') {
              return Promise.resolve(v).then(
                (val) => ({ result: { type: typeof val, value: val } }),
                (err) => ({ exceptionDetails: { text: String(err && err.message) }, result: { type: 'object', subtype: 'error' } }),
              );
            }
            return { result: { type: typeof v, value: v } };
          } catch (err) {
            return { exceptionDetails: { text: String(err && err.message) }, result: { type: 'object', subtype: 'error' } };
          }
        }
        return { result: { type: 'string', value: t ? (/title/.test(expr) ? t.title : t.url) : '' } };
      }
      case 'VibeSpace.getVersion': return { protocol: 1, kinds: [...KINDS], features: feats() };
      case 'VibeSpace.setVaultFocusPin': {   // the vault's focus pin (the contract int359/board/kernel-focus-pin/contract.md): mode.focusPin decides a take
        pinCalls.push({ ...p });
        pinGone();
        if (p.pinned === false) {
          if (mode.pinReleaseFails) return { __error: { code: -32000, message: 'release failed' } };
          if (typeof p.leaseId !== 'string' || !p.leaseId) return { ok: false, pinned: false, code: 'missing_lease_id' };
          if (p.leaseId !== pinLease) return { ok: false, pinned: false, leaseId: p.leaseId, code: 'lease_not_found' };
          pinLease = null; pinNode = 0; return { ok: true, pinned: false, leaseId: p.leaseId };
        }
        const fm = mode.focusPin || 'ok';
        if (fm === 'unknown') return { __error: { code: -32601, message: "'VibeSpace.setVaultFocusPin' wasn't found" } };
        if (fm === 'timeout') return new Promise(() => {});   // never answers
        // r7375 (2): TAKEN but its answer never sent (a busy kernel past the hub's bound); `lateReceiptMs`: the take reached it that late
        if (fm === 'takenLate') { if (pinLease) return { ok: false, pinned: false, code: 'already_pinned' }; pinLease = `lease-${++pinSeq}`; pinNode = Number(p.backendNodeId) || 0; pinUntil = pinClock() + (Number(mode.lateReceiptMs) || 0) + Math.max(100, Math.min(10000, Number(p.ttlMs) || 5000)); return new Promise(() => {}); }
        if (fm === 'malformed') return { ok: 'yes', lease: 7 };
        if (fm !== 'ok') return { ok: false, pinned: false, code: String(fm) };
        if (pinLease) return { ok: false, pinned: false, code: 'already_pinned' };
        pinLease = `lease-${++pinSeq}`; pinNode = Number(p.backendNodeId) || 0;
        const ttlK = Math.max(100, Math.min(10000, Number(p.ttlMs) || 5000)); pinUntil = pinClock() + ttlK;
        return { ok: true, pinned: true, targetId: p.targetId, leaseId: pinLease, ttlMs: Number.isInteger(mode.pinTtlAnswer) ? mode.pinTtlAnswer : ttlK };   // r7375 (1): `pinTtlAnswer`, a kernel answering a shorter ttl
      }
      case 'VibeSpace.enable': {
        if (p.expectedProtocol !== undefined && p.expectedProtocol !== null && Number(p.expectedProtocol) !== 1) return { ok: false, code: 'protocol_mismatch', protocol: 1, expectedProtocol: p.expectedProtocol };
        if (ss && p.surfaces !== false) ss.vs = true;
        return { ok: true, protocol: 1, kinds: [...KINDS], features: feats() };
      }
      case 'VibeSpace.disable': if (ss) ss.vs = false; return { ok: true };
      case 'VibeSpace.listSurfaces': return { surfaces: [...surfaces.values()].filter((s) => !p.targetId || s.targetId === p.targetId) };
      case 'VibeSpace.answerSurface': return answerSurface(p);
      case 'VibeSpace.webauthnAnswer': return webauthnAnswer(p); // lane passkey-sink
      case 'VibeSpace.fillCredential': return fillCredential(p); // lane browser-login
      case 'VibeSpace.cancelSurface': { answered.push({ ...p, cancel: true, at: Date.now() }); const s = surfaces.get(p.surfaceId); if (!s) return refuse('no_such_surface', `No such surface: ${p.surfaceId}`); if (s.kind === 'webauthn') waEnd(s.surfaceId, { outcome: 'cancelled', error: 'NotAllowedError' }); closeSurface(s.surfaceId, { how: 'dismissed', by: 'vibespace', outcome: { cancelled: true, ...(s.kind === 'webauthn' ? { error: 'NotAllowedError' } : {}) } }); return { ok: true, surfaceId: s.surfaceId }; }
      default: return {};
    }
  }
  const server = http.createServer((req, res) => {
    const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    const host = `127.0.0.1:${server.address().port}`;
    if (req.url === '/json/version') return json({ Browser: PRODUCT, 'Protocol-Version': '1.3', 'User-Agent': `Mozilla/5.0 ${PRODUCT}`, 'V8-Version': '15.0', webSocketDebuggerUrl: `ws://${host}/devtools/browser/${browserId}` });
    if (req.url === '/json' || req.url === '/json/list') return json([...targets.values()].map((x) => ({ id: x.targetId, type: 'page', title: x.title, url: x.url, webSocketDebuggerUrl: `ws://${host}/devtools/page/${x.targetId}` })));
    res.writeHead(404); res.end();
  });
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (req, sock, head) => wss.handleUpgrade(req, sock, head, (ws) => {
    sockets.add(ws);
    ws.on('close', () => { sockets.delete(ws); for (const [sid, s] of [...sessions]) if (s.ws === ws) { sessions.delete(sid); const x = targets.get(s.targetId); if (x) x.sessions.delete(sid); vDrop(s.targetId); } });
    ws.on('message', (d) => {
      let m; try { m = JSON.parse(String(d)); } catch { return; }
      const on = m.sessionId ? sessions.get(m.sessionId) : null, tab = on ? on.targetId : !m.sessionId && /^Target\./.test(String(m.method)) && m.params && m.params.targetId ? String(m.params.targetId) : null;
      const safeParams = m.method === 'Input.insertText'
        ? { textLen: String((m.params && m.params.text) || '').length }
        : m.method === 'Runtime.evaluate' && m.params && m.params.contextId != null
          ? { contextId: m.params.contextId, expression: '[isolated-eval]' }
          : (m.params || {});
      calls.push({ seq: ++heard, id: Number.isInteger(m.id) ? m.id : null, method: m.method, session: !!m.sessionId, sessionId: m.sessionId || null, tab, params: safeParams });
      if (logFile) { try { fs.appendFileSync(logFile, JSON.stringify({ method: m.method, session: m.sessionId || null, params: safeParams }) + '\n'); } catch { /* best effort */ } }
      const reply = (res) => {
        if (res && res.__noreply) return;
        send(ws, res && res.__error ? { id: m.id, error: res.__error, ...(m.sessionId ? { sessionId: m.sessionId } : {}) } : { id: m.id, result: res || {}, ...(m.sessionId ? { sessionId: m.sessionId } : {}) });
      };
      const r = answer(ws, m);
      if (r && typeof r.then === 'function') r.then(reply, (err) => reply({ __error: { code: -32000, message: String((err && err.message) || err) } }));
      else reply(r);
    });
  }));
  await new Promise((r, j) => { server.once('error', j); server.listen(Number(port) || 0, '127.0.0.1', r); });
  const bound = server.address().port;
  const wsPath = `/devtools/browser/${browserId}`;
  if (dir) { try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'DevToolsActivePort'), `${bound}\n${wsPath}`); } catch { /* the caller reads stderr then */ } }
  async function close() { for (const ws of sockets) { try { ws.terminate(); } catch { /* gone */ } } await new Promise((r) => server.close(() => r())); }
  return { port: bound, wsUrl: `ws://127.0.0.1:${bound}${wsPath}`, calls: () => calls.slice(), mark: () => heard, close, vaKnown: (a) => vAuths.has(a) /* B-8b15 (mode.virtualAuth) */, // lane vault-login-chrome r2c: + mark()
    // lane browser-surfaces: the suites' hands on the surface protocol
    mode, targets: () => [...targets.values()].map(info), addTarget: (url) => { const x = newTarget(url); all({ method: 'Target.targetCreated', params: { targetInfo: info(x) } }); return x.targetId; },
    closeTarget: (tid) => { const x = targets.get(tid); if (!x) return false; targets.delete(x.targetId); for (const s of [...surfaces.values()]) if (s.targetId === x.targetId) surfaces.delete(s.surfaceId); all({ method: 'Target.targetDestroyed', params: { targetId: x.targetId } }); return true; }, // B-21cc (r2849): a page gone, as Target.closeTarget does it
    openSurface, updateSurface, closeSurface, surfaces: () => [...surfaces.values()], answers: () => answered.slice(), failNext: (code) => failQueue.push(String(code)),
    triggerWebAuthn, webauthnAnswers: () => waAnswered.slice(), abortWebAuthn, // lane passkey-sink
    refuseNextAnswer: (code = 'no_such_request') => { waRefuseNext = String(code); }, // B-d981 cure: the next webauthnAnswer finds the page's request gone (the page aborts first) and is refused by `code`
    detectCredentialForm, submitCredentialForm, filledCredentials: () => filled.map((x) => ({ ...x })), // lane browser-login (never a value)
    submissions: () => submitted.map((x) => ({ ...x })), typeCredential: ({ surfaceId, fieldId, value }) => { const f = forms.get(surfaceId || ''); if (f) f.typed.set(String(fieldId), String(value)); return !!f; }, // lane engine-distribution: the no-echo kernel
    loaderIdOf: (targetId) => { const t = targets.get(targetId); return t ? loaderOf(t) : null; },   // (lane chrome-157: the id of a tab's present document, as Page.getFrameTree names it)
    setSite: (targetId, reg) => { const t = targets.get(targetId); if (t) t.site = String(reg || ''); },   // (lane chrome-157, L1: the registrable domain Chrome would name for the tab's document)
    setDom, setTitle, readDomValues, readDomInputCounts, simulateSubmitRequest, // lane vault-login r22/r23: DOM + Fetch simulation for `fill --vault`
    pinCalls: () => pinCalls.map((x) => ({ ...x })), insertSnaps: () => insertSnaps.slice(), setMode: (patch) => Object.assign(mode, patch || {}), pinHeld: () => pinLease, pinUntil: () => pinUntil,   // the vault's focus pin (主开发 r7052; the lease's end r7375)
    navigate: (tid, url) => { const x = targets.get(tid); if (!x) return false; x.doc = (x.doc || 0) + 1; /* (lane chrome-157, P4: a page's own navigation is a new document — a new loaderId) */ x.url = String(url); x.title = x.url; x.domOrigin = undefined; x.frames.clear(); x.domNodes.clear(); loaded(x); return true; }, // lane browser-login: a page's own navigation (a new document)
    dropSockets: () => { for (const ws of sockets) { try { ws.terminate(); } catch { /* gone */ } } },
    egress: () => egressLog.slice() }; // lane engine-spi-egress: every navigation's fetch (through the proxy or direct)
}

const selfFile = path.normalize(fileURLToPath(import.meta.url));
let asProgram = false;
if (process.argv[1]) {
  if (process.argv[1].startsWith('/')) asProgram = path.normalize(process.argv[1]) === selfFile;
  else { try { asProgram = path.resolve(process.argv[1]) === selfFile; } catch { asProgram = false; } }
}
if (asProgram) {
  const argv = process.argv.slice(2);
  if (argv.includes('--version')) { process.stdout.write(FAKE_KERNEL_VERSION + '\n'); process.exit(0); }
  const flag = (n) => { const a = argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : null; };
  if (argv.includes('--remote-debugging-pipe')) { process.stderr.write('fake kernel: --remote-debugging-pipe is not served (a port only)\n'); process.exit(2); }
  const dir = flag('user-data-dir');
  if (dir) { try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'fake-kernel-argv.json'), JSON.stringify(argv)); } catch { /* best effort */ } }
  const first = argv.filter((x) => !x.startsWith('-')).pop() || 'about:blank';
  const feats = flag('vibespace-kernel-features'), proxy = flag('proxy-server'); // lane engine-spi-egress: the egress variant
  // B-21cc (主开发 r3599 / r3601): run as a PROGRAM, the kernel takes Chrome's own target-id shape (32 hex, `hexIds`) when its kernel
  // script says so (VS_FAKE_KERNEL_IDS=chrome) — a section whose REAL keeper reads the driver's tab list (it keeps only Chrome-shaped
  // ids, as a real Chromium kernel gives) needs it; the other sections keep the short ids they were written on (an env, never an
  // argv switch: the kernel's argv is recorded and read by its own legs)
  const chromeIds = process.env.VS_FAKE_KERNEL_IDS === 'chrome';
  const k = await startFakeKernel({ port: flag('remote-debugging-port') || 0, dir, firstUrl: first, mode: { ...(feats ? { features: feats.split(',').filter(Boolean) } : {}), ...(proxy ? { proxy, proxyBypass: flag('proxy-bypass-list') || '' } : {}), ...(chromeIds ? { hexIds: true } : {}) } });
  process.stderr.write(`\nDevTools listening on ${k.wsUrl}\n`);
  for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => k.close().then(() => process.exit(0)));
}
