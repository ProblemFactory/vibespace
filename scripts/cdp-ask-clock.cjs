// THE ASKS' CLOCK (主开发 r17704 / r17707, lane bl-scratch, 2026-12-25). A suite that drives a browser sends it asks over a DevTools
// socket and waits for the answers. 251 suites did it with no end to that wait: test-channel-threads-ui stood 13 minutes on the hosted
// runner after a page had stopped answering, and its log named neither the ask nor who had stood still. The same thing was cured in one
// suite at a time twice before (r5959, r8962). Here it is one clock for every suite: scripts/scratch.mjs, each suite's first import,
// installs it, and no suite is changed.
//
// WHAT IT JUDGES. Only a suite that stands: its last act is an ask that has had no answer for LOOK_MS (a line printed, another ask, a child
// ended by the suite is an act; so a wait the suite ends by itself is never judged). It ends nothing for being slow. It ASKS THE SAME PAGE a small
// ask of its own:
//   · the page answers ⇒ the long ask is a promise the suite waits for with right: one line says so, nothing is red, and it looks again later
//   · no answer in OWN_MS ⇒ the suite ends red. The LAST line alone tells who stood still, the page or the browser (whoStood, below)
//   · the browser says the page crashed and an ask waits there ⇒ red at once, unless the suite crashed a page by itself (Page.crash, or it ended a process just before)
//   · a page the suite closed by itself (its socket, its tab over the socket or over /json/close, its browser) is not one that hangs
// ITS OWN ASKS carry numbers from OWN_ID0 on, which no suite counts to, and their answers never reach the suite.
// NOT COVERED: a suite that keeps asking another page beside the ask that hangs (it acts, so it is not judged): the gate's clock ends it, as before.
// NOT TOLD: which process is which page's. «Busy» is the busiest page process of that browser: beside other pages at work it may be one of theirs.
// A CommonJS file, read with `require` inside a try: a scratch tree that copies scratch.mjs alone has no clock, and breaks at nothing.
'use strict';
const fs = require('node:fs');
const { ChildProcess } = require('node:child_process');
const dc = require('node:diagnostics_channel');

const LOOK_MS = 240000, OWN_MS = 10000, CRASH_MS = 1000, BURST_MS = 1000, KILL_MS = 3000, OWN_ID0 = 2000000000;
/** the sockets that are a browser's: /devtools/page/<id>, /devtools/browser/<id> */
const DEVTOOLS_URL = /^wss?:\/\/([^/]+)\/devtools\/([a-z_]+)\/([^/?#]+)/;
/** PURE: a suite is under the clock when its own text speaks of a browser, or the text of a twin it takes its legs from (the ws package is loaded for no other) */
const DRIVES_A_BROWSER = /chrom(?:e|ium)|devtools|\bcdp\b/i;
const underClock = (text, twin) => [text, ...[...String(text).matchAll(/['"]\.\/(test-[A-Za-z0-9._-]+\.mjs)['"]/g)].map((m) => twin(m[1]))].some((t) => DRIVES_A_BROWSER.test(t));
const CLOSERS = new Set(['Page.close', 'Browser.close', 'Target.closeTarget', 'Target.detachFromTarget', 'Target.disposeBrowserContext']);
const CRASHERS = new Set(['Page.crash', 'Browser.crash']);
const REVIVERS = new Set(['Page.reload', 'Page.navigate']);
const BUSY = 0.5;   // a process that worked half of the time it was looked at is busy

const realSet = setTimeout, realClear = clearTimeout, realEvery = setInterval, realStop = clearInterval, perf = performance;   // a suite may lay a clock of its own over these
const wait = (ms) => new Promise((r) => { realSet(r, ms); });
const oneLine = (v, n = 120) => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const secs = (ms) => `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s`;

/** PURE: what an ask is about, for a line. */
const wordsOf = (method, params) => { const p = params || {}; return `${method}${p.expression != null ? ` «${oneLine(p.expression)}»` : p.url != null ? ` «${oneLine(String(p.url).split(/[?#]/)[0])}»` : p.functionDeclaration != null ? ` «${oneLine(p.functionDeclaration)}»` : ''}`; };

/** PURE: WHO STOOD STILL → { who: 'page' | 'browser', words }. `f`: { door: 'answers' | 'mute' | 'refused', tab: 'answers' | 'mute' | 'refused' | null,
 *  crashed, closed, dialog, busiest: share of the time the busiest page process worked, or null (not read), overMs } */
function whoStood(f) {
  if (f.door === 'refused') return { who: 'browser', words: 'THE BROWSER IS GONE: its port takes no connection' };
  if (f.door === 'mute') return { who: 'browser', words: 'THE BROWSER STOOD STILL: its own port gave no answer either' };
  if (f.crashed) return { who: 'page', words: 'THE PAGE CRASHED, by the browser\'s own word; the browser lives' };
  if (f.closed) return { who: 'page', words: 'THE PAGE WAS CLOSED, and by no ask of this suite; the browser lives' };
  if (f.dialog) return { who: 'page', words: `THE PAGE IS HELD BY A DIALOG OF ITS OWN (${f.dialog}); the browser lives` };
  if (f.tab === 'mute') return { who: 'browser', words: 'THE BROWSER STOOD STILL: its port answers, and a new tab gives no answer either' };
  const beside = f.tab === 'answers' ? 'a new tab answers' : 'the browser\'s port answers';
  if (f.busiest == null) return { who: 'page', words: `THE PAGE STOOD STILL, the browser did not: ${beside} (whether the page worked is not known)` };
  return f.busiest >= BUSY
    ? { who: 'page', words: `THE PAGE IS BUSY WITHOUT END, the browser is not: ${beside}, and a page process worked ${Math.round(f.busiest * 100)} % of the time — a loop in the page's own code` }
    : { who: 'page', words: `THE PAGE STOOD STILL WITHOUT WORK, the browser did not: ${beside}, and no page process worked more than ${Math.round(f.busiest * 100)} % of the time — the page was held, or gone, not busy` };
}

/** The browser processes among this process's own descendants → [{ pid, kind, state, ticks, top, port }] (kind: page · gpu-process · utility · browser; `top` = the
 *  browser it belongs to, `port` = that one's DevTools port); null off Linux. Nothing outside the suite's own children is opened. */
function browserProcs({ root = process.pid, procRoot = '/proc', read = (f) => fs.readFileSync(f, 'latin1'), list = (d) => fs.readdirSync(d) } = {}) {
  const out = [], seen = new Set();
  const kids = (pid) => { const all = []; for (const tid of list(`${procRoot}/${pid}/task`)) for (const c of read(`${procRoot}/${pid}/task/${tid}/children`).trim().split(/\s+/)) if (c) all.push(Number(c)); return all; };
  const walk = (pid, depth, top) => {
    let cs; try { cs = kids(pid); } catch { return; }
    for (const c of cs) {
      if (seen.has(c) || depth > 8) continue;
      seen.add(c);
      let mine = top;
      try {
        const st = read(`${procRoot}/${c}/stat`), x = st.slice(st.lastIndexOf(')') + 2).split(' '), argv = read(`${procRoot}/${c}/cmdline`).split(/\0| (?=--)/);   // Chrome's children write their own line anew, with spaces between the words (read on 159)
        if (/chrom/i.test(argv[0] || '')) { const t = argv.map((a) => /^--type=(.+)$/.exec(a)).find(Boolean), p = argv.map((a) => /^--remote-debugging-port=([1-9]\d*)$/.exec(a)).find(Boolean); if (!t) mine = c; out.push({ pid: c, kind: !t ? 'browser' : t[1] === 'renderer' ? 'page' : t[1], state: x[0], ticks: Number(x[11]) + Number(x[12]), top: mine, port: !t && p ? p[1] : null }); }
      } catch { /* it ended meanwhile */ }
      walk(c, depth + 1, mine);
    }
  };
  try { list(`${procRoot}/${root}/task`); } catch { return null; }
  walk(root, 0, null);
  return out;
}

/**
 * The clock over sockets it is told of. opts: `say(line)`, `end()` (the suite's end, red), `raw(sock, text)` (send past the clock), `door(port, path, ms)` → { ok, body } |
 * { refused } | { mute }, `newTab(port, ms)` → 'answers' | 'mute' | 'refused', `procs()`; times and `now` for a leg. → { open, sent, heard, shut, act, line, tick, state }
 */
function askClock({ say, end, raw, door, newTab, procs = browserProcs, now = () => perf.now(), lookMs = LOOK_MS, ownMs = OWN_MS, crashMs = CRASH_MS, burstMs = BURST_MS, killMs = KILL_MS, ticksPerSec = 100 }) {
  const socks = new Set(), st = { askAt: -Infinity, actAt: -Infinity, killAt: -Infinity, ownN: 0, orders: false, looking: false, over: false, last: '', lastTick: '' };
  const own = new Map();   // the clock's own asks: id → settle
  const open = (url, key) => { const m = DEVTOOLS_URL.exec(String(url)); if (!m) return null; const s = { key, url: String(url), host: m[1], kind: m[2], target: m[3], asks: new Map(), crashed: new Map(), dialogs: new Map(), sids: new Map(), shut: null }; socks.add(s); return s; };
  const act = () => { st.actAt = now(); }, ended = () => { st.actAt = st.killAt = now(); };   // `ended`: the suite ended a process
  const line = (chunk) => { for (const l of String(chunk).split('\n')) if (l.trim()) { st.last = l.trim(); if (/^\s*✓ /.test(l)) st.lastTick = l.trim(); st.actAt = now(); } };
  const closing = (target) => { for (const s of socks) { if (s.target === target) { s.shut = 'suite'; s.asks.clear(); } for (const [sid, t] of s.sids) if (t === target) for (const [id, a] of s.asks) if (a.sid === sid) s.asks.delete(id); } };

  function sent(s, text) {
    if (!s) return;
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m.method !== 'string' || !Number.isFinite(m.id)) return;
    const sid = m.sessionId || '', p = m.params || {};
    st.askAt = now();
    if (CRASHERS.has(m.method)) { st.orders = true; return; }   // never answered; and from here on a crash is the suite's own
    if (CLOSERS.has(m.method)) { if (m.method === 'Page.close') { if (sid) { for (const [id, a] of s.asks) if (a.sid === sid) s.asks.delete(id); } else closing(s.target); } else if (m.method === 'Browser.close') { for (const x of socks) if (x.host === s.host) { x.shut = 'suite'; x.asks.clear(); } } else if (p.targetId) closing(p.targetId); else if (p.sessionId) { for (const [id, a] of s.asks) if (a.sid === p.sessionId) s.asks.delete(id); } return; }
    if (REVIVERS.has(m.method)) s.crashed.delete(sid);
    s.asks.set(m.id, { id: m.id, sid, words: wordsOf(m.method, p), at: now(), said: false, next: lookMs });
  }

  /** an answer or an event → true when it is the clock's own (the suite never sees it) */
  function heard(s, data) {
    if (!s) return false;
    const head = typeof data === 'string' ? data.slice(0, 96) : Buffer.isBuffer(data) ? data.toString('latin1', 0, 96) : '';
    let id = /^\s*\{\s*"id"\s*:\s*(\d+)/.exec(head), m = null;
    if (!id) {
      const ev = /^\s*\{\s*"method"\s*:\s*"([^"]+)"/.exec(head);
      if (ev && !/^(?:Inspector\.target|Target\.(?:targetCrashed|attachedToTarget|detachedFromTarget)|Page\.javascriptDialog)/.test(ev[1])) return false;
      try { m = JSON.parse(String(data)); } catch { return false; }
      if (!m) return false;
      if (!m.method) id = [null, m.id];
    }
    if (id) {
      const n = Number(id[1]);
      if (own.has(n)) { const settle = own.get(n); own.delete(n); try { settle(m || JSON.parse(String(data))); } catch { settle({}); } return true; }
      if (n > OWN_ID0 && n <= OWN_ID0 + st.ownN) return true;   // an own ask's answer that came after its end
      s.asks.delete(n);
      return false;
    }
    const sid = m.sessionId || '', p = m.params || {}, at = now() - st.killAt < killMs ? Infinity : now();   // a word just after the suite ended a process may be its own doing: known, and never red at once
    if (m.method === 'Inspector.targetCrashed') s.crashed.set(sid, at);
    else if (m.method === 'Inspector.targetReloadedAfterCrash') s.crashed.delete(sid);
    else if (m.method === 'Target.targetCrashed') { for (const x of socks) { if (x.target === p.targetId) x.crashed.set('', at); for (const [k, t] of x.sids) if (t === p.targetId) x.crashed.set(k, at); } }
    else if (m.method === 'Target.attachedToTarget') { if (p.sessionId && p.targetInfo) s.sids.set(p.sessionId, p.targetInfo.targetId); }
    else if (m.method === 'Target.detachedFromTarget') s.sids.delete(p.sessionId);
    else if (m.method === 'Page.javascriptDialogOpening') s.dialogs.set(sid, `${p.type || 'dialog'} «${oneLine(p.message, 60)}»`);
    else if (m.method === 'Page.javascriptDialogClosed') s.dialogs.delete(sid);
    return false;
  }
  const shut = (s, by) => { if (!s) return; if (by === 'suite') { s.shut = 'suite'; s.asks.clear(); } else if (!s.shut) s.shut = 'browser'; if (!s.asks.size) socks.delete(s); };

  /** the clock's own ask → 'the answer' | null (none in time, or no road) */
  const ask = (s, sid, method, params, ms) => new Promise((res) => {
    if (s.shut) return res(null);
    const id = OWN_ID0 + ++st.ownN, t = realSet(() => { own.delete(id); res(null); }, ms);
    own.set(id, (m) => { realClear(t); res(m); });
    try { raw(s, JSON.stringify({ id, method, params, ...(sid ? { sessionId: sid } : {}) })); } catch { realClear(t); own.delete(id); res(null); }
  });
  const pageAsk = (s, sid, ms) => (s.kind === 'browser' && !sid ? ask(s, '', 'Browser.getVersion', {}, ms) : ask(s, sid, 'Runtime.evaluate', { expression: "typeof document === 'undefined' ? 'no document' : document.visibilityState + ', ' + document.readyState", returnByValue: true }, ms));

  async function red(s, a, { crashed = false, before = null, t0 = now() }) {
    if (st.over) return;
    const port = (/:(\d+)$/.exec(s.host) || [])[1] || '80';
    const word = crashed || !s.shut ? await ask(s, a.sid, 'Inspector.enable', {}, Math.min(ownMs, 2000)) : null;   // the browser answers this one, and says the crash again when the page's process is gone
    const [v, l, tab] = await Promise.all([door(port, '/json/version', ownMs), door(port, '/json/list', ownMs), newTab(port, ownMs)]);
    const all = procs(), over = now() - t0, top = all && all.find((x) => x.port === port), after = top ? all.filter((x) => x.top === top.pid) : all;   // the browser asked, when its port names it
    if (!s.asks.has(a.id) || st.over) return;   // it came after all
    const pages = before && after ? after.filter((x) => x.kind === 'page').map((x) => { const b = before.find((y) => y.pid === x.pid); return b ? (x.ticks - b.ticks) / ticksPerSec / (over / 1000) : 0; }) : [];
    const rows = l.ok && Array.isArray(l.body) ? l.body : null, here = rows && rows.find((x) => x.id === s.target);
    const f = { door: v.ok ? 'answers' : v.refused ? 'refused' : 'mute', tab, crashed: crashed || s.crashed.has(a.sid), closed: s.shut === 'browser' || (s.kind === 'page' && !!rows && !here), dialog: s.dialogs.get(a.sid) || null, busiest: pages.length ? Math.max(...pages) : null, overMs: over };
    const w = whoStood(f), at = `${s.kind} ${s.target.slice(0, 8)}${here ? ` (${oneLine(String(here.url).split(/[?#]/)[0], 80)})` : ''}${a.sid ? `, session ${a.sid.slice(0, 8)}` : ''}`;
    st.over = true;
    const cpu = (x) => { const b = before && before.find((y) => y.pid === x.pid); return b ? `${Math.round((x.ticks - b.ticks) / ticksPerSec / (over / 1000) * 100)} %` : 'new'; };
    say('');
    say(`  [asks' clock] an ask of this suite was never answered: ${a.words}, sent ${secs(now() - a.at)} ago to ${at}`);
    say(`  [asks' clock] the suite's last line: ${st.last ? `«${oneLine(st.last, 160)}»` : 'none yet'}`);
    say(`  [asks' clock] the page: ${s.shut ? 'its socket was closed by the other side' : crashed ? 'the browser said that it crashed' : `no answer to a small ask in ${secs(ownMs)}`}; the browser about it: ${f.crashed ? 'crashed' : word ? 'nothing of a crash' : 'no answer'}; a dialog of its own: ${f.dialog || 'none'}`);
    say(`  [asks' clock] the browser: its port ${f.door === 'answers' ? `answers${v.body && v.body.Browser ? ` (${oneLine(v.body.Browser, 60)})` : ''}` : f.door}${rows ? `, ${rows.filter((x) => x.type === 'page').length} tab(s)` : ''}; a new tab: ${tab}`);
    say(`  [asks' clock] its processes over ${secs(over)}: ${after ? after.map((x) => `${x.kind} ${x.pid} ${x.state} ${cpu(x)}`).join(' · ') || 'none is a child of this suite' : 'not readable here'}`);
    say(`  ✗ [asks' clock] ${w.words}. The ask: ${a.words}, ${secs(now() - a.at)}, ${at}; the last ✓: ${st.lastTick ? `«${oneLine(st.lastTick.replace(/^✓ /, ''), 100)}»` : 'none yet'}`);
    end();
  }

  async function look(s, a) {
    const t0 = now(), before = procs();
    const got = s.shut ? null : await pageAsk(s, a.sid, ownMs);
    if (!s.asks.has(a.id) || a.at < st.actAt - burstMs || st.askAt - a.at > burstMs) return;   // answered, or the suite went on, while the clock asked
    if (!got) return red(s, a, { before, t0 });
    a.next = now() - a.at + lookMs;
    if (a.said) return;
    a.said = true;
    const v = got.result && got.result.result && got.result.result.value, runs = s.kind === 'browser' && !a.sid ? true : !!(await ask(s, a.sid, 'Runtime.evaluate', { expression: 'new Promise((r) => setTimeout(() => r(1), 50))', awaitPromise: true, returnByValue: true }, Math.min(ownMs, 3000)));
    if (s.asks.has(a.id)) say(`  · [asks' clock] ${a.words} has waited ${secs(now() - a.at)}, and its page answers (${v || 'yes'}; ${runs ? 'its timers run' : 'ITS TIMERS GAVE NO SIGN'}): a promise the suite waits for, nothing is judged`);
  }

  async function tick() {
    if (st.looking || st.over) return;
    const t = now(), waiting = [];
    for (const s of socks) for (const a of s.asks.values()) {
      if (!st.orders && s.crashed.has(a.sid) && t - Math.max(a.at, s.crashed.get(a.sid)) >= crashMs) { st.looking = true; try { await red(s, a, { crashed: true, before: procs(), t0: t }); } finally { st.looking = false; } return; }
      if (t - a.at >= a.next && st.askAt - a.at <= burstMs && st.actAt - a.at <= burstMs) waiting.push([s, a]);
    }
    if (!waiting.length) return;
    st.looking = true;
    try { const asked = new Set(); for (const [s, a] of waiting) { const k = a.sid + '@' + s.url; if (asked.has(k) || st.over) continue; asked.add(k); await look(s, a); } } finally { st.looking = false; }
  }
  return { open, sent, heard, shut, closing, act, ended, line, tick, state: st, socks };
}

/** Lay the clock under every DevTools socket this process opens: the ws package's (`WS`, its class) and node's own. → { clock, off } */
function installAskClock({ WS = null, end = () => process.exit(1), everyMs = 1000, out = 1, ...opts } = {}) {
  const S = Symbol('asks\' clock'), undo = [], proto = WS && WS.prototype, send0 = proto && proto.send;
  const write0 = process.stdout.write;
  const say = (l) => { try { fs.writeSync(out, l + '\n'); } catch { try { write0.call(process.stdout, l + '\n'); } catch { /* no road left */ } } };
  let http = null, timer = null;
  const door = (port, path, ms, method = 'GET') => new Promise((res) => {
    let done = false; const fin = (v) => { if (!done) { done = true; realClear(t); res(v); } }, t = realSet(() => { fin({ mute: true }); try { q.destroy(); } catch { /* it never was */ } }, ms);
    let q = null;
    (async () => {
      http = http || require('node:http');
      q = http.request({ host: '127.0.0.1', port, path, method, agent: false }, (r) => { let b = ''; r.setEncoding('utf8'); r.on('data', (d) => { b += d; }); r.on('end', () => { let body = null; try { body = JSON.parse(b); } catch { /* a word, no list */ } fin({ ok: r.statusCode < 400, status: r.statusCode, body }); }); r.on('error', () => fin({ mute: true })); });
      q.on('error', (e) => fin(e && e.code === 'ECONNREFUSED' ? { refused: true } : { mute: true }));
      q.end();
    })().catch(() => fin({ mute: true }));
  });
  const newTab = async (port, ms) => {
    const t = await door(port, '/json/new?about:blank', ms, 'PUT');
    if (!t.ok || !t.body || !t.body.webSocketDebuggerUrl) return t.mute ? 'mute' : 'refused';
    const C = Native || WS; if (!C) return 'refused';
    const w = Reflect.construct(C, [t.body.webSocketDebuggerUrl]);
    try { return await Promise.race([new Promise((res) => { w.onopen = () => { if (C === WS) send0.call(w, ask1); else w.send(ask1); }; w.onmessage = () => res('answers'); w.onerror = () => res('refused'); }), wait(ms).then(() => 'mute')]); } finally { try { w.close(); } catch { /* gone */ } }
  };
  const ask1 = JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: '1' } });
  const raw = (s, text) => s.key.raw(text);
  const clock = askClock({ say, end, raw, door, newTab, ...opts });
  const start = () => { if (!timer) { timer = realEvery(() => { clock.tick().catch(() => { /* a look that failed judges nothing */ }); }, everyMs); timer.unref(); } };

  if (proto) {
    const own = (k) => Object.getOwnPropertyDescriptor(proto, k), before = { send: own('send'), close: own('close'), terminate: own('terminate'), emit: own('emit') };
    const { close, terminate, emit } = proto;
    const sockOf = (w) => { if (w[S] === undefined) { const u = w.url; if (!u) return null; w[S] = DEVTOOLS_URL.test(u) ? clock.open(u, { raw: (t) => send0.call(w, t) }) : null; if (w[S]) start(); } return w[S]; };
    proto.send = function send(data, ...rest) { const s = sockOf(this); if (s && typeof data === 'string') clock.sent(s, data); return send0.call(this, data, ...rest); };
    proto.close = function closeByTheSuite(...a) { if (this[S]) clock.shut(this[S], this._closeFrameReceived ? 'browser' : 'suite'); return close.apply(this, a); };
    // (the package itself calls close() to answer the other side's own close: that one is the browser's)
    proto.terminate = function terminateByTheSuite(...a) { if (this[S]) clock.shut(this[S], 'suite'); return terminate.apply(this, a); };
    proto.emit = function heardFirst(ev, ...a) { const s = sockOf(this); if (s) { if (ev === 'message') { if (clock.heard(s, a[0])) return true; } else if (ev === 'close') clock.shut(s, 'browser'); } return emit.call(this, ev, ...a); };
    undo.push(() => { for (const [k, d] of Object.entries(before)) { if (d) Object.defineProperty(proto, k, d); else delete proto[k]; } });
  }
  const Native = globalThis.WebSocket;
  if (typeof Native === 'function') {
    const Watched = new Proxy(Native, { construct(T, args, NT) {
      const w = Reflect.construct(T, args, NT === Watched ? T : NT);
      if (!DEVTOOLS_URL.test(String(args[0]))) return w;
      const send = w.send.bind(w), close = w.close.bind(w), s = clock.open(args[0], { raw: send });
      start();
      w.addEventListener('message', (e) => { if (clock.heard(s, e.data)) e.stopImmediatePropagation(); });
      w.addEventListener('close', () => clock.shut(s, 'browser'));
      const lay = (k, value) => Object.defineProperty(w, k, { value, configurable: true, writable: true });
      lay('send', (d) => { if (typeof d === 'string') clock.sent(s, d); return send(d); });
      lay('close', (...a) => { clock.shut(s, 'suite'); return close(...a); });
      return w;
    } });
    const d = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
    Object.defineProperty(globalThis, 'WebSocket', { value: Watched, configurable: true, writable: true, enumerable: d ? d.enumerable : false });
    undo.push(() => { if (d) Object.defineProperty(globalThis, 'WebSocket', d); });
  }
  for (const o of [process.stdout, process.stderr]) {
    const w = o.write, mine = function askClockTap(chunk, ...rest) { try { clock.line(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8')); } catch { /* never in the way */ } return w.call(this, chunk, ...rest); };
    o.write = mine; undo.push(() => { if (o.write === mine) o.write = w; });
  }
  const kill = ChildProcess.prototype.kill, killed = function killByTheSuite(...a) { clock.ended(); return kill.apply(this, a); };
  ChildProcess.prototype.kill = killed; undo.push(() => { if (ChildProcess.prototype.kill === killed) ChildProcess.prototype.kill = kill; });
  const byId = process.kill, told = function killToldTheClock(...a) { if (a[1] !== 0) clock.ended(); return byId.apply(process, a); };   // an end by identity, a group's end
  process.kill = told; undo.push(() => { if (process.kill === told) process.kill = byId; });
  const asked = (m) => { const t = /^\/json\/close\/([^/?#]+)/.exec(String((m && m.request && m.request.path) || '')); if (t) clock.closing(t[1]); };   // a tab closed over the browser's own http door
  for (const ch of ['undici:request:create', 'http.client.request.start']) { dc.subscribe(ch, asked); undo.push(() => dc.unsubscribe(ch, asked)); }
  return { clock, off() { if (timer) realStop(timer); timer = null; for (const u of undo.reverse()) u(); } };
}

module.exports = { LOOK_MS, OWN_MS, CRASH_MS, BURST_MS, KILL_MS, OWN_ID0, DEVTOOLS_URL, DRIVES_A_BROWSER, underClock, wordsOf, whoStood, browserProcs, askClock, installAskClock };
