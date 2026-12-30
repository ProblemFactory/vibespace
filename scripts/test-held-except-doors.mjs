#!/usr/bin/env node
// test-held-except-doors — lane held-except-doors (2026-10-31; the vault-standing-request r11 acceptance, claims[0].measured
// (d)): «A DIALOG NEVER DROPS AN EXCEPTION IT DID NOT SHOW AS REMOVED». Every grant door but the vault's saved `except: []`
// whenever its «除了» row was not offered (no Task Group / All agents picked), so a grant the owner narrowed to «everyone in
// Team except Cee» became «everyone in Team» the next time the dialog was saved for another reason — the owner's «Group grants
// need member exceptions» law broken on shipped doors.
// Each door's REAL dialog module (src/lib, bundled by esbuild; its page edge stubbed at the import line: utils' fetch / modal /
// toast, the picker's DOM — the picker's ARITHMETIC is the tree's own src/lib/principal-picker-model.js, as the real picker
// calls it —, build-version, i18n's dictionaries) is driven through the acceptance's shape; its request goes through the
// door's REAL server verdict into THE ONE WRITER (src/server/grants-store.js, a memory store):
//   ① browser profile «Who can use it» (browser-who-dialog.js → B.usePatchVerdict → the writer)
//   ② channel API access (channel-api-dialog.js → F.apiGrant → CG.setApiRows)
//   ③ channel «Grant access…» (channel-filter-editor.js grantAccessBody → CG.setGrainRows, the access row)
//   ④ channel «Notify…» (channel-filter-editor.js showNotifyDialog → CG.setGrainRows, the watch row)
//   ⑤ machine «Who can use it» (exit-access-dialog.js → E.patchVerdict → E.exitRows → the writer), Nobody included
//   ⑥ automation key «授权给…» (vault-automation.js showGrantPicker → the grant's use row, as setExcept writes it)
//   ⑦ Task Group outside visibility (task-groups.js _setVisibility: Closed keeps the 除了; a removal names itself)
// Per door: (a) CONTROL an untouched Save keeps the exception; (b) THE (d) SHAPE un-pick the Task Group (or All agents) and
// keep a conversation ⇒ the request still carries the exception, the stored row keeps it, the dialog says nothing went;
// (c) the group picked again later ⇒ the member is still left out (GM.admits: excepted); (d) a removal through the picker (the
// chip's ✕) ⇒ SAID («Cee will no longer be excluded») and NAMED (`removeExcept`) ⇒ the writer takes it (the member admitted
// again); (e) that same request with its name stripped (a forged / older page) ⇒ refused `except_unnamed`, the store as it was.
// RED: `REPO=<a git archive of c0faf8120 (or bf66cbc3e) + node_modules + src/lib/build-version.js> node
// scripts/test-held-except-doors.mjs` — the (b) (c) (d) (e) legs of every door red by name.
// r2 (主开发's acceptance of 3f8134f16): ⑧ an except-only row is a ROW — the account's last Task Group removed, the REAL engine's
// view draws {to: [], except: [Em]}, «Grant access…» (the REAL picker) shows it «Kept from an earlier grant — left out», saves
// over it and its ✕ names the removal; ⑨ the writers that give a member its OWN entry (the compat assignment, an agent's own
// watch, the owner's Approve) lift that member's kept exception BY NAME, and every channel route answers except_conflicts 409;
// ⑩ a pending fork's `webui:<id>` exception kept / named as STORED and renamed by name (E.rekeyForkExcept); ⑪ «Nobody» sends
// a kept exception as stored (a stopped conversation is no 410). RED on 3f8134f16 by name.
// r3 (主开发's acceptance of d4418c363): THE KEPT LINE NEVER LIES — ⑫ the automation key draws none over the group grant its
// Save deletes and SAYS the exception going; ⑬ the vault door's kept ✕ is said and named; ⑭ the browser door sends a kept
// exception whose conversation runs by its STORED key (no 410). RED on d4418c363 by name.
// r4 (主开发's acceptance of fb98bebee): ⑮ the machine dialog's «Nobody» draws the kept 除了 and honours its ✕; ⑯ the browser door
// rides the keys captured at open through a stop broadcast; ⑰ the automation key's exceptions are per grant (an untouched Save
// posts nothing). The writer's REPAIR of an unreadable row: test-grants-store ⑨. RED on fb98bebee by name.
// r5 (主开发's acceptance of 6f68c1a1d): ⑱ the automation key — what the person SEES is what is saved: a grant the Save adds takes
// the 除了 shown, the line counts it, a last carrier un-picked is said. RED on 6f68c1a1d by name.
// r6 (主开发's acceptance of ddd6a46c2): ⑲ nothing the person did not do is a change — a chip leaves with its last carrier and a
// re-pick is new; a group picked itself keeps its 除了 as its own kept line; a new grant says it takes the chips shown.
// B-574d (after ⑤): A SAVE OF WHICH A HALF STANDS — the same dialogs over a store whose disk refuses the write (lib/held-grants.mjs). Row B-3bb4, in the same block: …and what stands cannot be read.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';   // B-0d3e: THE ONE DOOR for a red control's edit (㉖, ㉗)
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldGrants, asked } from './lib/held-grants.mjs';
const REPO = path.resolve(process.env.REPO || new URL('..', import.meta.url).pathname);
const require = createRequire(path.join(REPO, 'package.json'));
const esbuild = require('esbuild');
const T0 = Date.now();
let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (d !== undefined ? '\n    ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } };
const J = JSON.stringify;
const SCR = fs.mkdtempSync(path.join(os.tmpdir(), `vs-held-except-doors-${process.pid}-`));
process.on('exit', () => { try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => process.exit(1));
const GM = require(path.join(REPO, 'src/grant-model.js'));
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
const CGM = require(path.join(REPO, 'src/server/channels-grants.js'));
const B = require(path.join(REPO, 'src/browser-profiles.js'));
const E = require(path.join(REPO, 'src/exit-reach.js')), LST = require(path.join(REPO, 'src/list-stamp.js'));
const F = await import(pathToFileURL(path.join(REPO, 'src/channel-filter.js')).href);
const FA = require(path.join(REPO, 'src/channel-api.js'));   // the raw API's PURE rules (apiGrant — what setTiers maps a tier row through)
const PMpath = path.join(REPO, 'src/lib/principal-picker-model.js');
const PM = await import(pathToFileURL(PMpath).href);

// ── a fake element tree: what the dialogs touch, nothing more ──
// the fake DOM's shared halves (r6 — the fast tier's sum: a style object with three closures per element, and a new classList
// object per access, were most of the allocation the real picker's draws made)
const STYLE_PROTO = { setProperty(k, v) { this[k] = String(v); }, removeProperty(k) { delete this[k]; }, getPropertyValue(k) { return this[k] || ''; } };
const CLASSLIST_PROTO = {
  add(...a) { const c = this.el._cls; for (const x of a) if (!c.includes(x)) c.push(x); },
  remove(...a) { const c = this.el._cls; for (const x of a) { const i = c.indexOf(x); if (i >= 0) c.splice(i, 1); } },
  contains(x) { return this.el._cls.includes(x); },
  toggle(x, on) { const c = this.el._cls; const has = c.includes(x); const want = on === undefined ? !has : !!on; if (want && !has) c.push(x); if (!want && has) c.splice(c.indexOf(x), 1); return want; },
};
class FakeEl {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentElement = null; this.dataset = {}; this.style = Object.create(STYLE_PROTO); this._text = ''; this._cls = []; this._ls = {}; this.attrs = {}; this.value = ''; this.checked = false; this.disabled = false; this.hidden = false; this.title = ''; this.type = ''; this.name = ''; this.id = ''; this.innerHTML = ''; }
  get className() { return this._cls.join(' '); }
  set className(v) { this._cls = String(v).split(/\s+/).filter(Boolean); }
  get classList() { if (!this._cl || this._cl.el !== this) this._cl = Object.assign(Object.create(CLASSLIST_PROTO), { el: this }); return this._cl; }   // one per element (the fast tier's sum)
  get textContent() { return this.children.length ? this.children.map((c) => c.textContent).join('') : this._text; }
  set textContent(v) { this.children.forEach((c) => { c.parentElement = null; }); this.children = []; this._text = v == null ? '' : String(v); }
  get parentNode() { return this.parentElement; }
  get childNodes() { return this.children; }
  removeChild(n) { const i = this.children.indexOf(n); if (i >= 0) this.children.splice(i, 1); n.parentElement = null; return n; }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  get isConnected() { return true; }
  get options() { return this.children.filter((c) => c.tagName === 'OPTION'); }
  appendChild(n) { if (n.parentElement) n.parentElement.children.splice(n.parentElement.children.indexOf(n), 1); n.parentElement = this; this.children.push(n); return n; }
  append(...ns) { for (const n of ns) if (n != null) this.appendChild(typeof n === 'string' ? Object.assign(new FakeEl('#text'), { _text: n }) : n); }
  prepend(...ns) { for (const n of ns.reverse()) if (n != null) this.insertBefore(typeof n === 'string' ? Object.assign(new FakeEl('#text'), { _text: n }) : n, this.firstChild); }
  insertBefore(n, ref) { if (n.parentElement) n.parentElement.children.splice(n.parentElement.children.indexOf(n), 1); n.parentElement = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(n); else this.children.splice(i, 0, n); return n; }
  replaceChildren(...ns) { this.textContent = ''; this.append(...ns); }
  before(...ns) { for (const n of ns) this.parentElement.insertBefore(n, this); }
  contains(n) { return n === this || this.all.includes(n); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  toggleAttribute(k, on) { if (on === undefined ? !(k in this.attrs) : on) this.attrs[k] = ''; else delete this.attrs[k]; }
  addEventListener(ev, fn) { (this._ls[ev] ||= []).push(fn); }
  removeEventListener(ev, fn) { this._ls[ev] = (this._ls[ev] || []).filter((f) => f !== fn); }
  fire(ev) { const e = { type: ev, target: this, preventDefault() { }, stopPropagation() { } }; for (const fn of this._ls[ev] || []) fn(e); const h = this['on' + ev]; if (typeof h === 'function') return h.call(this, e); return undefined; }
  click() { return this.fire('click'); }
  focus() { } blur() { } select() { } scrollIntoView() { }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  closest() { return null; } matches() { return false; }
  get all() { const out = [], st = this.children.slice().reverse(); while (st.length) { const n = st.pop(); out.push(n); for (let i = n.children.length - 1; i >= 0; i--) st.push(n.children[i]); } return out; }   // pre-order, one array (the fast tier's sum)
  _match(sel) { return sel.startsWith('.') ? sel.slice(1).split('.').every((c) => this._cls.includes(c)) : this.tagName === sel.toUpperCase(); }
  querySelectorAll(sel) { const parts = String(sel).split(',').map((s) => s.trim()); const m = /^:scope\s*>\s*(.+)$/.exec(parts[0]); return m ? this.children.filter((c) => c._match(m[1].trim())) : this.all.filter((c) => parts.some((p) => c._match(p))); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  remove() { if (this.parentElement) this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1); this.parentElement = null; }
}
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.document = { createElement: (t) => new FakeEl(t), createElementNS: (ns, t) => new FakeEl(t), createTextNode: (s) => Object.assign(new FakeEl('#text'), { _text: String(s) }), createDocumentFragment: () => new FakeEl('#fragment'), addEventListener() { }, removeEventListener() { }, documentElement: new FakeEl('html'), body: new FakeEl('body'), head: new FakeEl('head'), querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, activeElement: null, visibilityState: 'visible', hasFocus: () => true };
globalThis.addEventListener = () => { }; globalThis.removeEventListener = () => { };
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0); globalThis.cancelAnimationFrame = (h) => clearTimeout(h);
globalThis.matchMedia = () => ({ matches: false, addEventListener() { }, removeEventListener() { } });
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
if (!globalThis.navigator) globalThis.navigator = { language: 'en', userAgent: 'node' };
const textOf = (n) => (n ? n.textContent : '');
const findDeep = (root, pred) => { if (!root) return null; const st = root.children.slice().reverse(); while (st.length) { const n = st.pop(); if (pred(n)) return n; for (let i = n.children.length - 1; i >= 0; i--) st.push(n.children[i]); } return null; };   // pre-order, stops at the first (the fast tier's sum)
const byCls = (root, cls) => findDeep(root, (n) => n._cls.includes(cls));
const shown = (n) => !!n && n.style.display !== 'none' && !n.hidden;

// ── THE PAGE: what a dialog reaches outside its own module (one page record per dialog) ──
const PAGE = { cur: null };
// r11 (the .370 mirror's FAST red, run 41359602824): A PAGE'S TIMERS DIE WITH THE PAGE. The Notify editor's debounced estimate
// (250 ms, never cancelled on close) fired into whichever page was current by then — 90–180 pages later on this box, an early
// automation / browser leg on a runner 3× slower — and that leg's exact request list read a request it never made. Each timer is
// owned by the page current when it was set; the next page's creation clears every one still pending (a page never receives a
// request from another leg's dialog).
const realSetTimeout = globalThis.setTimeout, realClearTimeout = globalThis.clearTimeout, realSetInterval = globalThis.setInterval, realClearInterval = globalThis.clearInterval;
// (the store writer is the hub's, in this process beside the page: its next step, dropped with a page, would leave every file of the hub unwritten for good — the grants are written by it, B-574d)
const ofTheWriter = () => /[\\/]store-writer\.js:/.test(String(new Error().stack));
globalThis.setTimeout = (fn, ms, ...a) => { const P = ofTheWriter() ? null : PAGE.cur; const id = realSetTimeout((...x) => { if (P) P.timers.delete(id); fn(...x); }, ms, ...a); if (P) P.timers.add(id); return id; };
globalThis.setInterval = (fn, ms, ...a) => { const P = PAGE.cur; const id = realSetInterval(fn, ms, ...a); if (P) P.timers.add(id); return id; };
const disposePage = (P) => { if (!P) return; for (const id of P.timers) { realClearTimeout(id); realClearInterval(id); } P.timers.clear(); P.gone = true; };
/** r11: a Save is looked at once IT has settled — every request its page made has answered and the continuations ran (a
 *  setImmediate turn after the last one; never a timer's tick), bounded by the harness's budget: past it the page is marked
 *  `unsettled` and the leg reads that, never a silent pass. */
async function settledOf(P, budgetMs = 5000) {
  const t0 = Date.now();
  do { await new Promise((r) => setImmediate(r)); } while (P.inflight > 0 && Date.now() - t0 < budgetMs);
  if (P.inflight > 0) P.unsettled = true;
  return !P.unsettled;
}
const saved = async (P, p) => { const r = await p; await settledOf(P); return r; };
const tWords = (s, p) => (p ? String(s).replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : String(s));
globalThis.__hx = {
  t: tWords,
  fetchJson: (u, o) => PAGE.cur.fetch(String(u), o || {}),
  api: (u, o) => PAGE.cur.fetch(String(u), o || {}),
  showToast: (m) => { PAGE.cur.toasts.push(String(m)); },
  grantHalfWords: (half) => GS.NOT_SAVED[half] || null,   // (the page's own sentences: test-grants-doors)
  lastPersonAct: () => (PAGE.cur && PAGE.cur.act) || null, pageClock: () => (PAGE.cur && PAGE.cur.clock) || 0,   // the late-focus door's two questions of the page (⑱b)
  createModalShell: (o) => { const P = PAGE.cur, of = `${o && o.id} ${o && o.key}`; if (P.open.has(of)) { P.raised++; return { raised: true, live: () => true, ready: Promise.resolve(true) }; } P.open.add(of); let gone = false, next = null;   // (row B-3bb4: a second open of one subject raises the first, as the real shell)
    const dialog = new FakeEl('div'), body = new FakeEl('div'); dialog.appendChild(body); P.shell = { dialog, body, opts: o }; const close = () => { P.closed++; if (!gone) P.open.delete(of); gone = true; try { o && o.onClose && o.onClose(); } catch { } const go = next; next = null; if (go) go(); };
    const dismiss = () => { if (o && o.unsaved && typeof o.unsaved.isDirty === 'function' && o.unsaved.isDirty()) { P.asks++; return; } close(); };
    return { dialog, body, overlay: dialog, close, live: () => P.live !== false && !gone, dismiss, leave: (go) => { next = go; if (go) dismiss(); }, raised: false, ready: Promise.resolve(true) }; },   // B-f212: `dismiss` = the shell's guard (a dirty dialog asks — counted —, a clean one closes); r18502: `leave` = its door into another form, opened once this one has closed
  picker: (o) => PAGE.cur.picker(o),
  roster: (app, opts = {}) => PAGE.cur.rosterRows.filter((r) => opts.groups !== false || r.kind !== 'group'),
};
/** A page for ONE dialog: `routes(url, opts, body)` answers its requests (each recorded); the pickers it builds are the
 *  stub below — their state set by the test, their arithmetic the REAL model's (PM.exceptSaved, as the picker calls it). */
function newPage({ routes, roster = [] }) {
  const starve = Number(process.env.HX_STARVE_MS || 0);   // r11 CONTROL: a starved loop (a slow runner) — each page busy-waits this long
  if (starve > 0) { const t0 = Date.now(); while (Date.now() - t0 < starve) { /* the loop held, as on a loaded runner */ } }
  disposePage(PAGE.cur);
  const P = { posts: [], toasts: [], closed: 0, asks: 0, raised: 0, open: new Set(), shell: null, pickers: [], rosterRows: roster, timers: new Set(), inflight: 0 };
  P.fetch = async (url, o) => { P.inflight++; try { let body = {}; try { body = o && o.body ? JSON.parse(o.body) : {}; } catch { body = {}; } const sent = (o && o.method) || 'GET', read = sent === 'POST' && /^\/api\/(?:vault|automation|may-use)\b.*\/read$/.test(url), method = read ? 'GET' : sent; if (read) url = url.slice(0, -5); /* row B-fa62: a person's read is a POST at «<its path>/read»; the tables below name it as the read it is */ if (method !== 'GET') P.posts.push({ url, method, body }); const r = await routes(url, method, body); return JSON.parse(J(r === undefined ? { error: 'no route', code: 'not-found' } : r)); } finally { P.inflight--; } };
  P.picker = (o) => {
    const raw = () => (typeof o.items === 'function' ? o.items() : o.items) || [];
    const allRow = o.everyone && typeof o.everyone === 'object' ? PM.everyoneRow({ key: o.everyone.key || 'everyone:*', name: 'All agents' }) : null;
    const source = () => { const r = raw(); return allRow && !r.some((x) => x && PM.isEveryone(x)) ? [allRow, ...r] : r; };
    const extra = () => { const e = o.except && o.except.extra; return (typeof e === 'function' ? e() : e) || []; };
    const st = { sel: (o.selected || []).map(String), ex: ((o.except && o.except.selected) || []).map(String), only: ((o.only && o.only.keys) || []).map(String) };
    const kept0 = ((o.except && !globalThis.__unheld && o.except.held) || st.ex).map(String), dropped = new Set(kept0.filter((k) => !st.ex.includes(k))), sentOut = [];   // (the real picker's own two lines: what stands, and whom the person took away of it)
    const known = new Map();
    const note = () => { for (const r of [...source(), ...extra()]) if (r && r.key != null && !known.has(String(r.key))) known.set(String(r.key), r); };
    note();
    const fire = () => { if (typeof o.onChange === 'function') o.onChange(st.sel.slice(), null); };
    const api = {
      el: new FakeEl('div'), o, st,
      selected: () => st.sel.slice(),
      selectedRows: () => { const now = source(); return st.sel.map((k) => now.find((r) => String(r.key) === k)).filter(Boolean); },   // (of the rows as they are now, like the real one)
      setSelected: (keys) => { st.sel = (keys || []).map(String); st.ex = st.ex.filter((k) => !st.sel.includes(k)); },
      refresh: () => { note(); },
      keep: (keys) => { if (!globalThis.__unsentEx) sentOut.push(...keys.map(String).filter((k) => st.ex.includes(k) && !kept0.includes(k))); },
      except: (o = {}) => { const held = (o && Array.isArray(o.held)) || sentOut.length ? [...new Set([...((o && o.held) || []).map(String), ...sentOut])].filter((k) => !dropped.has(k)) : null; return o && o.nobody ? held || [] : PM.exceptSaved(source(), st.sel, st.ex, { ...o, held }); },   // THE real picker's answer (src/lib/principal-picker.js api.except; r4: «Nobody» — the held ones)
      setNobody() { },
      setExcept: (keys) => { st.ex = (keys || []).map(String); dropped.clear(); },
      // lane lg-group-parents U5b's «仅本组» (B-f212 r513): the real picker's answer — null when the door does not offer the switch
      onlyKeys: () => (o.only ? st.sel.filter((k) => st.only.includes(k)) : null),
      setOnly: (keys) => { if (o.only) st.only = (keys || []).map(String).filter((k) => st.sel.includes(k)); },
      knownRows: () => { note(); return [...known.values()]; },
      nameOf: (k) => (known.get(k) || {}).name || k,
      focus() { }, setBusy: (b) => { st.busy = !!b; }, close() { },
      // the test's hands: a pick (a member picked itself leaves the 除了 — the real picker's syncExcept), a chip's ✕ in «除了»
      pick: (keys) => { st.sel = keys.map(String); st.ex = st.ex.filter((k) => !st.sel.includes(k)); note(); fire(); },
      leaveOut: (k) => { st.ex = [...st.ex, String(k)]; note(); fire(); }, letIn: (k) => { dropped.add(k); st.ex = st.ex.filter((x) => x !== k); fire(); },   // a member ticked in «除了»; the ✕ on the kept line
      flipOnly: (k) => { if (!o.only) return; st.only = st.only.includes(k) ? st.only.filter((x) => x !== k) : [...st.only, k]; fire(); },   // a group chip's «仅本组» switch
      unexcept: (k) => { if (sentOut.includes(k)) dropped.add(k); st.ex = st.ex.filter((x) => x !== k); if (o.except && typeof o.except.onChange === 'function') o.except.onChange(PM.exceptSaved(source(), st.sel, st.ex)); fire(); },
    };
    P.pickers.push(api);
    return api;
  };
  PAGE.cur = P;
  return P;
}
const tick = () => new Promise((r) => setTimeout(r, 0));

// ── the bundle: every door's dialog module, as it ships, its page edge stubbed at the import line ──
const exportNames = (src) => { const out = new Set(); for (const m of src.matchAll(/^export\s+(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/gm)) out.add(m[1]); for (const m of src.matchAll(/^export\s+(?:const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1]); for (const m of src.matchAll(/^export\s*\{([^}]*)\}/gm)) for (const x of m[1].split(',')) { const n = x.trim().split(/\s+as\s+/).pop(); if (n) out.add(n); } return [...out]; };
const HOOKED = { 'utils.js': ['fetchJson', 'api', 'showToast', 'createModalShell', 'lastPersonAct', 'pageClock', 'grantHalfWords'], 'principal-picker.js': [] };
function stubOf(file) {
  const base = path.basename(file);
  if (base === 'build-version.js') return 'export const BUILD_VERSION = "test";';
  if (base === 'i18n.js') return 'export const t = (s, p) => globalThis.__hx.t(s, p); export const tc = (c, s, p) => globalThis.__hx.t(s, p); export const getLangPref = () => "en"; export const resolveLang = () => "en"; export const deviceLocale = () => undefined; export const setLang = () => {}; export const applyI18nToDom = () => {};';
  // the picker: the stub below (its state set by the test) — or, once `globalThis.__hx.real` is set (r2's legs ⑧–⑪), THE REAL
  // src/lib/principal-picker.js bundled beside it (`hx-real:`), so one build serves both
  if (base === 'principal-picker.js') return `import * as Real from ${J('hx-real:' + file)};\nexport const principalPicker = (o) => (globalThis.__hx.real ? Real.principalPicker(o) : globalThis.__hx.picker(o)); export const rosterFromApp = (a, o) => (globalThis.__hx.real ? Real.rosterFromApp(a, o) : globalThis.__hx.roster(a, o));\n` + exportNames(fs.readFileSync(file, 'utf8')).filter((n) => !['principalPicker', 'rosterFromApp'].includes(n)).map((n) => `export const ${n} = (...a) => (globalThis.__hx.real ? Real.${n}(...a) : undefined);`).join('\n');
  // utils.js: the four the dialogs ask of the page, hooked; every other export a quiet no-op (never a DOM), but for what hands its own argument on (readAnswer: an answer is never lost in it)
  return exportNames(fs.readFileSync(file, 'utf8')).map((n) => (HOOKED['utils.js'].includes(n) ? `export const ${n} = (...a) => globalThis.__hx.${n}(...a);` : n === 'MODAL_OPEN_EVENT' ? `export const ${n} = 'vs-modal-open';` : n === 'OWN_GESTURE_MS' ? `export const ${n} = 4000;` : n === 'halfStands' ? /^export function halfStands\(.*\}$/m.exec(fs.readFileSync(file, 'utf8'))[0] : n === 'readAnswer' ? 'export const readAnswer = (r) => r;' : n === 'heardAnswer' ? 'export const heardAnswer = (b) => ({ body: b, stands: false });' : `export const ${n} = () => undefined;`)).join('\n');
}
async function bundleDoors() {
  const lib = path.join(REPO, 'src/lib');
  // the doors' OWN entry functions only (named — esbuild leaves the rest of the dialog modules' exports out: the fast tier's sum)
  const NEED = [['browser-who-dialog', ['openWhoDialog']], ['channel-api-dialog', ['showApiAccessDialog']], ['channel-filter-editor', ['grantAccessBody', 'showGrantAccessDialog', 'showNotifyDialog']], ['exit-access-dialog', ['openExitAccessDialog']], ['vault-automation', ['showGrantPicker']], ['browser-who-model', ['pickerRows', 'draftExcept', 'peerAgain']], ['vault-use-row', ['showUseGrantDialog']], ['window-share', ['renderPicker']], ['channel-reach-editor', ['showAccountReachDialog']], ['principal-picker', ['principalPicker']]];   // r3: + the browser door's model, the vault «Who may use» door; lane lg-group-parents (the cure's cure, ㉖): + the window Share dialog's picker
  const entry = NEED.map(([m, names], i) => `import { ${names.join(', ')} } from ${J(path.join(lib, m + '.js'))};\nexport const D${i} = { ${names.join(', ')} };`).join('\n');
  const stubs = { name: 'page-edge', setup(b) {
    b.onResolve({ filter: /^\.\/(utils|i18n|principal-picker|build-version)\.js$/ }, (a) => (a.importer.startsWith(lib + path.sep) ? { path: path.join(lib, a.path.slice(2)), namespace: 'stub' } : undefined));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubOf(a.path), loader: 'js' }));
    b.onResolve({ filter: /^hx-real:/ }, (a) => ({ path: a.path.slice('hx-real:'.length) }));   // the real picker file (its own imports: the page edge above)
  } };
  const out = path.join(SCR, 'doors.bundle.mjs');
  await esbuild.build({ stdin: { contents: entry, resolveDir: lib, loader: 'js' }, bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], outfile: out, plugins: [stubs], logLevel: 'silent', minifyWhitespace: true, legalComments: 'none' });   // r2: whitespace-minified — 3 MB of comment-rich sources parse in less time (the fast tier's sum)
  const M = await import(pathToFileURL(out).href);
  return { BW: M.D0, CA: M.D1, CF: M.D2, EX: M.D3, VA: M.D4, WM: M.D5, VU: M.D6, WS: M.D7, CR: M.D8, PP: M.D9 };   // (PP: the picker itself, no stand-in)
}
// r2: the channels engine's modules (legs ⑧–⑨) are required WHILE the bundle builds (esbuild works in its own process)
const D_P = bundleDoors();
D_P.catch(() => { });
const CHX = require(path.join(REPO, 'src/channels/index.js'));
const CREC = require(path.join(REPO, 'src/channel-record.js'));
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
let D;
try { D = await D_P; } catch (e) { ok(false, 'the five dialog modules bundle (esbuild, the page edge stubbed)', String((e && e.errors && e.errors.map((x) => x.text).join(' | ')) || (e && e.message) || e)); console.log(`\nFAILED (${pass} passed, ${fail} failed)`); process.exit(1); }
ok(gateOf(['openWhoDialog'].every((f) => typeof D.BW[f] === 'function')) && typeof D.CA.showApiAccessDialog === 'function' && typeof D.CF.grantAccessBody === 'function' && typeof D.CF.showNotifyDialog === 'function' && typeof D.EX.openExitAccessDialog === 'function' && typeof D.VA.showGrantPicker === 'function', 'the five dialog modules bundle as they ship (the page edge stubbed at the import line only)');
const pkOf = (p) => GM.principalKey(p);
const exKeys = (row) => ((row && row.except) || []).map(pkOf).sort();
// THE WORLD: one Task Group «Team» (Ada, Bo and Cee in it), Cee left out; Ada also picked by name
const TEAM = { kind: 'group', id: 'g-team' }, ADA = { kind: 'conversation', key: 'cid-ada' }, CEE = { kind: 'conversation', key: 'cid-cee' };
const admitsCee = (rows) => GM.admits(rows, { conversationKey: 'cid-cee', groupIds: ['g-team'] });

// ═══ ① browser profile «Who can use it» ═══════════════════════════════════════════════════════════════════════════════
console.log('① browser profile «Who can use it» (browser-who-dialog.js → B.usePatchVerdict → the ONE writer)');
{
  const PID = 'bp-0000a001', DOOR = 'browser-profile';
  const st = GS.create({ memory: true });
  const seed = () => { st.remove(DOOR, PID, 'user'); st.set(DOOR, PID, { to: [TEAM, ADA], except: [CEE] }, 'user'); };
  const prof = () => ({ id: PID, label: 'Work', grantUse: B.useOfRows(st.rowsFor(DOOR, PID), { browserKeyOf: () => null }) });
  const app = { sidebar: { _webuiSessions: [], _tasks: [{ id: 'g-team', title: 'Team' }], _getSessionTaskGroups: () => [], getCustomName: () => '', _allSessions: [{ sessionId: 'cid-ada', name: 'Ada' }, { sessionId: 'cid-bo', name: 'Bo' }, { sessionId: 'cid-cee', name: 'Cee' }] } };
  // the keeper's PATCH, as src/routes/browser-trace.js + browser-keeper.js updateProfile run it (nothing live to resolve here)
  const routes = async (url, method, body) => {
    if (url === `/api/browser/profiles/${PID}/use`) { const p = prof(); return { profile: { id: p.id, label: p.label, legacy: false }, use: B.useDigestOf(p), base: B.useStamp(p), usedBy: [], createdBy: null }; }
    if (url === `/api/browser/profiles/${PID}` && method === 'PATCH') {
      const p = prof();
      const sv = B.useShapeVerdict(body.use); if (!sv.ok) return { error: sv.error, code: sv.code };
      const bv = B.useBaseVerdict(p, body.base); if (!bv.ok) return { error: bv.error, code: bv.code };
      const v = B.usePatchVerdict({ profile: p, use: body.use, knownTask: (tid) => tid === 'g-team', knownKey: () => false, conversationOf: () => null }); if (!v.ok) return { error: v.error, code: v.code };
      const w = st.set(DOOR, PID, { to: v.row.to, except: v.row.except, removeExcept: Array.isArray(body.removeExcept) ? body.removeExcept : [] }, 'user');
      return w.ok ? { ok: true, profile: { id: PID, label: 'Work' }, detached: [] } : { error: w.error, code: w.code };
    }
    return undefined;
  };
  const open = async () => { const P = newPage({ routes }); const h = await D.BW.openWhoDialog(app, PID, {}); return { P, h, pk: P.pickers[0] }; };
  const note = (P) => byCls(P.shell && P.shell.dialog, 'bwho-unexcept');
  const row = () => st.rowsFor(DOOR, PID)[0] || null;
  const said = (P) => { const n = note(P); return shown(n) ? textOf(n) : ''; };
  // (a) CONTROL
  seed();
  { const { P, h } = await open(); await saved(P, h.save()); const b = (P.posts[0] || {}).body || {};
    ok(J(exKeys(row())) === J(['conversation:cid-cee']) && J(((b.use || {}).except || []).map((x) => x.key)) === J(['cid:cid-cee']) && !said(P), '(a) CONTROL: an untouched Save keeps the exception (the body carries it, the row keeps it, nothing said)', { body: b, row: row() }); }
  // (b) THE (d) SHAPE: Team un-picked, Ada kept — the 除了 row is no longer offered
  seed();
  { const { P, h, pk } = await open(); pk.pick(['session:bk:cid:cid-ada']); const sawNote = said(P); await saved(P, h.save()); const b = (P.posts[0] || {}).body || {};
    ok(J(((b.use || {}).except || []).map((x) => x.key)) === J(['cid:cid-cee']) && !b.removeExcept, '(b) Team un-picked, Ada kept: the Save still SENDS the exception it never showed as removed (nothing named)', b);
    ok(J(exKeys(row())) === J(['conversation:cid-cee']) && J((row() || {}).to || []) === J([ADA]) && !sawNote, '(b) …the stored row keeps it — {to: Ada, except: Cee}; the dialog said nothing went', { row: row(), sawNote }); }
  // (c) Team picked again later: Cee is still left out
  { const { P, h, pk } = await open(); pk.pick(['task:g-team', 'session:bk:cid:cid-ada']); await saved(P, h.save());
    const v = admitsCee(st.rowsFor(DOOR, PID));
    ok(P.posts.length === 1 && v.code === 'excepted' && J(exKeys(row())) === J(['conversation:cid-cee']), '(c) Team picked again in a later dialog: Cee is still excluded (GM.admits: excepted)', { v, row: row() }); }
  // (d) a removal through the picker (the chip's ✕) ⇒ said, named, written
  seed();
  let dBody = null;
  { const { P, h, pk } = await open(); pk.unexcept('session:x:cid:cid-cee'); const s = said(P); await saved(P, h.save()); dBody = (P.posts[0] || {}).body || {};
    ok(s === 'Cee will no longer be excluded', '(d) the ✕ on «除了：Cee» is SAID before Save: «Cee will no longer be excluded»', s);
    ok(J(dBody.removeExcept) === J(['conversation:cid-cee']) && J(exKeys(row())) === J([]) && admitsCee(st.rowsFor(DOOR, PID)).ok === true, '(d) …and NAMED on the wire (removeExcept) — the writer takes it: Cee is admitted again', { body: dBody, row: row() }); }
  // (e) the same Save with its name stripped (a forged / older page) ⇒ refused by name, nothing written
  seed();
  { const before = J(st.rowsFor(DOOR, PID)); const P = newPage({ routes }); const { removeExcept, ...forged } = dBody || {}; const r = await P.fetch(`/api/browser/profiles/${PID}`, { method: 'PATCH', body: J({ ...forged, base: B.useStamp(prof()) }) });
    ok(r.code === 'except_unnamed' && J(st.rowsFor(DOOR, PID)) === before, '(e) that Save with removeExcept stripped is refused except_unnamed — the store as it was', { r, removeExcept }); }
}

// the channel world: a roster as rosterFromApp spells it (Team; Ada, Bo, Cee live in it); the store's spelling for the rows
const CH_ROSTER = [{ key: 'group:g-team', kind: 'group', id: 'g-team', name: 'Team', groupIds: [], groupNames: [] },
  ...[['cid-ada', 'Ada'], ['cid-bo', 'Bo'], ['cid-cee', 'Cee']].map(([id, name]) => ({ key: `agent:${id}`, kind: 'agent', id, name, live: true, groupIds: ['g-team'], groupNames: ['Team'], webuiId: `w-${id}` }))];
const CH_APP = { sidebar: { _webuiSessions: [['cid-ada', 'Ada'], ['cid-bo', 'Bo'], ['cid-cee', 'Cee']].map(([id, name]) => ({ id: `w-${id}`, backendSessionId: id, name })), _tasks: [{ id: 'g-team', title: 'Team' }] } };
const CTEAM = { kind: 'group', id: 'g-team', name: 'Team' }, CADA = { kind: 'agent', id: 'cid-ada', name: 'Ada' };

// ═══ ② channel API access ═════════════════════════════════════════════════════════════════════════════════════════════
console.log('② channel API access (channel-api-dialog.js → F.apiGrant → CG.setApiRows → the ONE writer)');
{
  const CRED = 'cred-a1', DOOR = 'channel-api';
  const st = GS.create({ memory: true });
  const CG = CGM.create({ grants: st });
  const seed = () => { st.remove(DOOR, CRED, 'user'); st.set(DOOR, CRED, { to: [{ ...TEAM, tier: 'read' }, { ...ADA, tier: 'read' }], except: [CEE] }, 'user'); };
  // src/server/channel-api.js setTiers → channels-engine setApiGrants → CG.setApiRows, as the route hands them the body
  const routes = async (url, method, body) => {
    if (url === '/api/channels/api') return { ok: true, creds: [{ id: CRED, label: 'Slack', source: 'channels', grants: CG.apiGrants().filter((g) => g.scope && g.scope.id === CRED).map((g) => ({ principal: g.principal, tier: g.api, perDay: g.perDay || null })), except: [...CG.rowOf(CG.DOORS.api, CRED).except], shapes: [], sensitive: [] }], cards: [] };
    if (url === `/api/channels/api/${CRED}/grants` && method === 'PUT') {
      const rows = (body.grants || []).filter((r) => r && r.tier && r.tier !== 'none').map((r) => FA.apiGrant({ principal: r.principal, cred: CRED, tier: r.tier, perDay: r.perDay, at: 1, by: 'user', allWrite: r.allWrite === true }));
      const w = CG.setApiRows(CRED, rows, { except: body.except, removeExcept: Array.isArray(body.removeExcept) ? body.removeExcept : [], by: 'user' });
      return w.ok ? { ok: true, ...(w.endedWindows ? { endedWindows: w.endedWindows } : {}) } : { ok: false, code: w.code, error: w.error };   // r5982 (b): the engine hands the page the hours a save ended
    }
    return undefined;
  };
  const open = async () => { const P = newPage({ routes, roster: CH_ROSTER }); await D.CA.showApiAccessDialog(CH_APP, CRED); return { P, pk: P.pickers[0], save: () => saved(P, P.shell.opts.unsaved.save()) }; };
  const row = () => st.rowsFor(DOOR, CRED)[0] || null;
  const said = (P) => { const n = byCls(P.shell && P.shell.dialog, 'chan-api-unexcept'); return shown(n) ? textOf(n) : ''; };
  seed();
  { const { P, save } = await open(); await save(); const b = (P.posts[0] || {}).body || {};
    ok(J(exKeys(row())) === J(['conversation:cid-cee']) && J((b.except || []).map(pkOf)) === J(['conversation:cid-cee']) && !said(P), '(a) CONTROL: an untouched Save keeps the exception', { body: b, row: row() }); }
  seed();
  { const { P, pk, save } = await open(); pk.pick(['agent:cid-ada']); const s0 = said(P); await save(); const b = (P.posts[0] || {}).body || {};
    ok(J((b.except || []).map(pkOf)) === J(['conversation:cid-cee']) && !b.removeExcept && !s0, '(b) Team un-picked, Ada kept: the Save still sends the exception (nothing said, nothing named)', b);
    ok(J(exKeys(row())) === J(['conversation:cid-cee']) && J(((row() || {}).to || []).map(pkOf)) === J(['conversation:cid-ada']), '(b) …the stored tier row keeps it — {to: Ada, except: Cee} (no Task Group left, the exception held)', row()); }
  { const { P, pk, save } = await open(); pk.pick(['agent:cid-ada', 'group:g-team']); await save();
    ok(P.posts.length === 1 && admitsCee(st.rowsFor(DOOR, CRED)).code === 'excepted', '(c) Team granted again later: Cee is still excluded', row()); }
  seed();
  let dBody = null;
  { const { P, pk, save } = await open(); pk.unexcept('agent:cid-cee'); const s = said(P); await save(); dBody = (P.posts[0] || {}).body || {};
    ok(s === 'Cee will no longer be excluded', '(d) the ✕ on «除了：Cee» is SAID under the picker', s);
    ok(J(dBody.removeExcept) === J(['conversation:cid-cee']) && J(exKeys(row())) === J([]), '(d) …and NAMED (removeExcept) — written', { body: dBody, row: row() }); }
  seed();
  { const before = J(st.rowsFor(DOOR, CRED)); const P = newPage({ routes }); const { removeExcept, ...forged } = dBody || {}; const r = await P.fetch(`/api/channels/api/${CRED}/grants`, { method: 'PUT', body: J(forged) });
    ok(r.code === 'except_unnamed' && J(st.rowsFor(DOOR, CRED)) === before, '(e) that Save with removeExcept stripped is refused except_unnamed — the store as it was', r); }
  // r5982 (b): A SAVE THAT ENDS A STANDING HOUR SAYS SO — Ada's own tier taken away ends Ada's «Allow uploads for 1 hour», and the dialog says it
  seed();
  { const WIN = require(path.join(REPO, 'src/channel-api-window.js'));
    CG.setApiWindow(CRED, CADA, (e) => WIN.open(e, 'upload', { now: Date.now(), by: 'user' }), { by: 'user' });
    const { P, pk, save } = await open(); pk.pick(['group:g-team']); await save();
    ok(!CG.apiWindows().length && verdictOf(P.toasts.some((m) => m === 'This save ended the hour for uploads from Ada — taking access away ends it')), '(f) r5982: a Save that takes Ada\'s access away ENDS that standing hour and SAYS so, naming the class and the conversation', P.toasts); }
}

// ═══ ③ channel «Grant access…» ════════════════════════════════════════════════════════════════════════════════════════
console.log('③ channel «Grant access…» (channel-filter-editor.js grantAccessBody → CG.setGrainRows, the access row)');
const CH_RES = 'conversation:a1/c1';
const chanWorld = () => { const st = GS.create({ memory: true }); return { st, CG: CGM.create({ grants: st }) }; };
const grainView = (CG, res = CH_RES) => ({ access: CG.accessOf(res).map((r) => ({ principal: r.principal, authority: r.authority })), watchers: CG.watchOf(res).to.map((e) => ({ principal: GM.toChannelPrincipal(e), mode: 'all', notify: 'wake' })), except: [...CG.exceptOf(res)], watchExcept: [...CG.watchOf(res).except] });
{
  const { st, CG } = chanWorld();
  const seed = () => { st.remove('channel-reach', CH_RES, 'user'); st.set('channel-reach', CH_RES, { to: [{ ...TEAM, authority: 'draft' }, { ...ADA, authority: 'draft' }], except: [CEE] }, 'user'); };
  // src/server/channels-access.js setGrain → CG.setGrainRows (the access row; the body's except / removeExcept, a person's)
  const routes = async (url, method, body) => {
    if (url === '/api/channels/a1/c1/access' && method === 'PUT') { const w = CG.setGrainRows(CH_RES, { access: body.access, ...(body.except !== undefined ? { except: body.except } : {}), ...(Array.isArray(body.removeExcept) ? { removeExcept: body.removeExcept } : {}) }, 'user'); return w.ok ? { ok: true } : { ok: false, code: w.code, error: w.error }; }
    return undefined;
  };
  const open = () => { const P = newPage({ routes, roster: CH_ROSTER }); const v = grainView(CG); const stt = { kind: 'conversation', name: 'Launch chat', conv: { adapterId: 'a1', id: 'c1' }, ...v, eligibleAbove: [], caps: { offersSend: false, sendWhy: 'read-only-adapter', policyRequiresReview: true }, accessUrl: '/api/channels/a1/c1/access', watchersUrl: '/api/channels/a1/c1/watchers', stamp: F.grainStamp(v) }; const body = new FakeEl('div'); const part = D.CF.grantAccessBody(CH_APP, stt, body, { close: () => { P.closed++; }, target: { kind: 'conversation', conv: stt.conv }, notify: false }); P.shell = { dialog: body }; return { P, part, pk: P.pickers[0] }; };
  const row = () => st.rowsFor('channel-reach', CH_RES)[0] || null;
  const said = (P) => { const n = byCls(P.shell.dialog, 'chan-access-unexcept'); return shown(n) ? textOf(n) : ''; };
  seed();
  { const { P, part } = open(); await saved(P, part.save()); const b = (P.posts[0] || {}).body || {};
    ok(J(exKeys(row())) === J(['conversation:cid-cee']) && J((b.except || []).map(pkOf)) === J(['conversation:cid-cee']) && !said(P), '(a) CONTROL: an untouched Save keeps the exception', { body: b, row: row() }); }
  seed();
  { const { P, part, pk } = open(); pk.pick(['agent:cid-ada']); const s0 = said(P); await saved(P, part.save()); const b = (P.posts[0] || {}).body || {};
    ok(J((b.except || []).map(pkOf)) === J(['conversation:cid-cee']) && !b.removeExcept && !s0, '(b) Team un-picked, Ada kept: the Save still sends the exception (nothing said, nothing named)', b);
    ok(J(exKeys(row())) === J(['conversation:cid-cee']), '(b) …the stored access row keeps it (no Task Group left, the exception held — never «none left ⇒ the list goes»)', row()); }
  { const { P, part, pk } = open(); pk.pick(['agent:cid-ada', 'group:g-team']); await saved(P, part.save());
    ok(P.posts.length === 1 && admitsCee(st.rowsFor('channel-reach', CH_RES)).code === 'excepted', '(c) Team given access again later: Cee is still excluded', row()); }
  seed();
  let dBody = null;
  { const { P, part, pk } = open(); pk.unexcept('agent:cid-cee'); const s = said(P); await saved(P, part.save()); dBody = (P.posts[0] || {}).body || {};
    ok(s === 'Cee will no longer be excluded', '(d) the ✕ on «除了：Cee» is SAID under the picker', s);
    ok(J(dBody.removeExcept) === J(['conversation:cid-cee']) && J(exKeys(row())) === J([]), '(d) …and NAMED (removeExcept) — written', { body: dBody, row: row() }); }
  seed();
  { const before = J(st.rowsFor('channel-reach', CH_RES)); const P = newPage({ routes }); const { removeExcept, ...forged } = dBody || {}; const r = await P.fetch('/api/channels/a1/c1/access', { method: 'PUT', body: J(forged) });
    ok(r.code === 'except_unnamed' && J(st.rowsFor('channel-reach', CH_RES)) === before, '(e) that Save with removeExcept stripped is refused except_unnamed — the store as it was', r); }
}

// ═══ ④ channel «Notify…» ══════════════════════════════════════════════════════════════════════════════════════════════
console.log('④ channel «Notify…» (channel-filter-editor.js showNotifyDialog → CG.setGrainRows, the watch row)');
{
  const { st, CG } = chanWorld();
  const seed = () => { for (const d of ['channel-reach', 'channel-watch']) st.remove(d, CH_RES, 'user'); st.set('channel-reach', CH_RES, { to: [{ ...TEAM, authority: 'draft' }, { ...ADA, authority: 'draft' }] }, 'user'); st.set('channel-watch', CH_RES, { to: [TEAM, ADA], except: [CEE] }, 'user'); };
  const routes = async (url, method, body) => {
    if (url === '/api/channels/a1/c1') { const v = grainView(CG); return { conversation: { id: 'c1', title: 'Launch chat', own: v, eligibleAbove: [], authorityCaps: { offersSend: false, sendWhy: 'read-only-adapter', policyRequiresReview: true }, watchers: [], stats: null }, adapter: { id: 'a1', auth: {} } }; }
    if (url === '/api/channels/a1/c1/watchers' && method === 'PUT') { const w = CG.setGrainRows(CH_RES, { watchers: body.watchers, ...(body.except !== undefined ? { watchExcept: body.except } : {}), ...(Array.isArray(body.removeExcept) ? { watchRemoveExcept: body.removeExcept } : {}) }, 'user'); return w.ok ? { ok: true } : { ok: false, code: w.code, error: w.error }; }
    return undefined;
  };
  const open = async () => { const P = newPage({ routes, roster: CH_ROSTER }); await D.CF.showNotifyDialog(CH_APP, { kind: 'conversation', conv: { adapterId: 'a1', id: 'c1' } }); const ex = P.pickers.find((p) => p.o.cls === 'pp-except-only'); return { P, ex, save: () => saved(P, P.shell.opts.unsaved.save()) }; };
  const row = () => st.rowsFor('channel-watch', CH_RES)[0] || null;
  const said = (P) => { const n = byCls(P.shell && P.shell.dialog, 'chan-watch-unexcept'); return shown(n) ? textOf(n) : ''; };
  // the Team notification's ✕ (its row's own remove button)
  const dropTeam = (P) => { const boxes = P.shell.dialog.all.filter((n) => n._cls.includes('chan-af-rm')); const pk = P.pickers.filter((p) => p.o.compact); const i = pk.findIndex((p) => p.selected()[0] === 'group:g-team'); if (i >= 0 && boxes[i]) boxes[i].click(); return i >= 0 && !!boxes[i]; };
  seed();
  { const { P, ex, save } = await open(); const ready = !!ex; await save(); const b = (P.posts[0] || {}).body || {};
    ok(gateOf(ready) && J(exKeys(row())) === J(['conversation:cid-cee']) && J((b.except || []).map(pkOf)) === J(['conversation:cid-cee']) && !said(P), '(a) CONTROL: an untouched Save keeps the exception', { ready, body: b, row: row() }); }
  seed();
  { const { P, save } = await open(); const dropped = dropTeam(P); const s0 = said(P); await save(); const b = (P.posts[0] || {}).body || {};
    ok(gateOf(dropped) && J((b.watchers || []).map((w) => w.principal.kind + ':' + w.principal.id)) === J(['agent:cid-ada']) && J((b.except || []).map(pkOf)) === J(['conversation:cid-cee']) && !b.removeExcept && !s0, '(b) the Team notification removed, Ada\'s kept: the Save still sends the exception (nothing said, nothing named)', { dropped, b });
    ok(J(exKeys(row())) === J(['conversation:cid-cee']), '(b) …the stored watch row keeps it', row()); }
  seed();
  let dBody = null;
  { const { P, ex, save } = await open(); if (ex) ex.unexcept('agent:cid-cee'); const s = said(P); await save(); dBody = (P.posts[0] || {}).body || {};
    ok(s === 'Cee will no longer be excluded', '(d) the ✕ on «除了：Cee» is SAID under the notifications', s);
    ok(J(dBody.removeExcept) === J(['conversation:cid-cee']) && J(exKeys(row())) === J([]), '(d) …and NAMED (removeExcept) — written', { body: dBody, row: row() }); }
  seed();
  { const before = J(st.rowsFor('channel-watch', CH_RES)); const P = newPage({ routes }); const { removeExcept, ...forged } = dBody || {}; const r = await P.fetch('/api/channels/a1/c1/watchers', { method: 'PUT', body: J(forged) });
    ok(r.code === 'except_unnamed' && J(st.rowsFor('channel-watch', CH_RES)) === before, '(e) that Save with removeExcept stripped is refused except_unnamed — the store as it was', r); }
  // (f) row B-88d0: Ada came by Team alone, left it, and has no access of its own: the hub says of its row that no wake reaches it (`viaGone`), and Ada is nobody this dialog may offer.
  //   Its row says WHOM it is about; the note stands while that name does; it is no part of the day's total.
  //   RED on this unit's first form, by name: the row asked «Who gets woken?» beside the note, and the Save asked to pick one
  //   Row B-88b4: a Save that holds it is SENT with all its rows, and the words of that Save name it as one that gets nothing now (it was refused as a whole, by that one's name, and so
  //   were the others with it: RED, where the dialog's own look is not told what stood); so is one that is not running, of which nothing is said. `answer`: the hub refuses that Save
  //   `half`: the person has it told at its next turn, and the disk takes the taking-away half of that Save alone: the dialog is drawn anew over the lists as they stand, with what the person changed
  const gone = async (word, { runs = true, CF = D.CF, answer = null, out: leftOut = false, half = false } = {}) => {
    seed(); st.set('channel-reach', CH_RES, { to: [{ ...TEAM, authority: 'draft' }] }, 'user');
    const asSaid = (list) => list.map((w) => (w.principal.id === 'cid-ada' ? { ...w, principal: { ...w.principal, name: 'Ada' }, ...(leftOut ? {} : { via: 'g-team' }), ...(word ? { viaGone: true, ...(leftOut ? { leftOut: true } : {}) } : {}) } : w));
    const P = newPage({ roster: CH_ROSTER.filter((r) => runs || r.id !== 'cid-ada').map((r) => (r.id === 'cid-ada' ? { ...r, groupIds: [], groupNames: [] } : r)), routes: async (url, method, body) => {
      if (method === 'PUT' && answer) return answer; if (method === 'PUT' && half) return { status: 500, ok: false, code: 'not_written', error: 'HALF', grantHalf: 'taken' }; const a = await routes(url, method, body); if (a && a.conversation) a.conversation.own = { ...a.conversation.own, watchers: asSaid(a.conversation.own.watchers) }; return a && a.ok && method === 'PUT' ? { ...a, watchers: asSaid(body.watchers) } : a; } });
    await CF.showNotifyDialog(CH_APP, { kind: 'conversation', conv: { adapterId: 'a1', id: 'c1' } });
    const all = (re, cls) => P.shell.dialog.all.filter((n) => n._cls.includes(cls) && re.test(textOf(n)) && shown(n)).map(textOf), picks = () => P.pickers.filter((p) => p.o.compact), ada = picks().find((p) => p.selected()[0] === 'agent:cid-ada'), at = ada ? picks().indexOf(ada) : -1;
    const drawn = (p) => ((p.o.items() || []).find((x) => String(x.key) === p.selected()[0]) || {}).name || 'nobody', notes = () => all(/^Not woken now/, 'chan-warn'), said = () => all(/Ada will be woken/, 'chan-notify-preview'), sent = () => P.posts.filter((q) => /\/watchers$/.test(String(q.url)));
    const out = { who: ada ? drawn(ada) : 'no row', note: notes(), woken: said().length };
    if (ada) { ada.pick(['agent:cid-bo']); out.other = notes().length; ada.pick(['agent:cid-ada']); out.back = notes().length; }
    const whens = (v) => P.shell.dialog.all.filter((n) => n.tagName === 'INPUT' && n.type === 'radio' && n.value === v)[at]; if (half) { whens('wake').checked = false; whens('next-turn').checked = true; whens('next-turn').fire('change'); }
    await saved(P, P.shell.opts.unsaved.save()); if (half) out.anew = { note: notes(), woken: said().length, next: !!(whens('next-turn') || {}).checked }; out.said = P.toasts.slice(); out.sent = sent().map((q) => (q.body.watchers || []).map((w) => w.principal.id).join()); out.open = P.closed === 0 && picks().length === 2 && at >= 0; return out;
  };
  // (g) row B-ea06: «Also notified here through the account or a rule» names one no wake reaches as the cards do
  const also = async (word, CF = D.CF) => { seed(); const P = newPage({ roster: CH_ROSTER, routes: async (url, method, body) => { const a = await routes(url, method, body); if (a && a.conversation) a.conversation.watchers = [{ principal: { kind: 'agent', id: 'cid-bo', name: 'Bo' }, notify: 'wake', mode: 'all', source: 'account' }, { principal: { kind: 'agent', id: 'cid-cee', name: 'Cee' }, notify: 'wake', mode: 'all', source: 'pattern', ...(word ? { viaGone: true } : {}) }]; return a; } }); await CF.showNotifyDialog(CH_APP, { kind: 'conversation', conv: { adapterId: 'a1', id: 'c1' } }); return P.shell.dialog.all.map(textOf).filter((x) => /^Also notified here/.test(x)).map((x) => x.split('. ')[0]); };
  const BARE = await (async () => { const f = path.join(SCR, 'doors.bare-names.mjs'); fs.writeFileSync(f, anchored(fs.readFileSync(path.join(SCR, 'doors.bundle.mjs'), 'utf8'), '.map(notifiedName)', '.map((w)=>principalText(w.principal))', 'the sentence draws the bare name')); return (await import(pathToFileURL(f).href)).D2; })();
  const said2 = await also(true), plain2 = await also(false), bare2 = await also(true, BARE);
  ok(said2[0] === 'Also notified here through the account or a rule: Bo, Cee (gets nothing now)' && plain2[0] === 'Also notified here through the account or a rule: Bo, Cee' && bare2[0] === plain2[0], '(g) the sentence about who is notified here from above names one no wake reaches with the cards\' own clause; CONTROL: without the hub\'s word it is named alone; RED (the sentence draws the bare name): as if it were woken', { said2, plain2, bare2 });
  const paged = async (name, from, to, why) => { const f = path.join(SCR, `doors.${name}.mjs`); fs.writeFileSync(f, anchored(fs.readFileSync(path.join(SCR, 'doors.bundle.mjs'), 'utf8'), from, to, why)); return (await import(pathToFileURL(f).href)).D2; };
  const UNTOLD = await paged('what-stood', ',was:st.watchers}', '}', 'the dialog\'s own look is not told what stood');
  const NOTE = 'Not woken now — it was added through a Task Group that no longer covers it.', told = await gone(true), plain = await gone(false), away = await gone(false, { runs: false }), ASKED = await gone(true, { CF: UNTOLD }), AWAY = await gone(false, { runs: false, CF: UNTOLD });
  const refused = await gone(true, { answer: { status: 400, code: 'watcher-needs-access', error: 'ENGLISH', principal: { kind: 'agent', id: 'cid-bo', name: 'Bo' } } }), unread = await gone(true, { answer: { status: 503, code: 'grants-unread', error: 'ENGLISH' } }), leftOut = await gone(true, { out: true });
  ok(told.who === 'Ada' && J(told.note) === J([NOTE]) && told.woken === 0 && told.other === 0 && told.back === 1, '(f) a notification no wake reaches names whom it is about, and says why, once; not beside another name picked in its place; nothing there says it will be woken', told);
  ok(J(told.sent) === J(['g-team,cid-ada']) && told.said.length === 1 && /^Notifications saved: Group · .+ wake.*, Ada \(gets nothing now\)$/.test(told.said[0]) && !told.open, '(f) a Save that holds it is sent whole, and its words name that one as getting nothing now', told);
  ok(ASKED.sent.length === 0 && /^Ada has no access here/.test(ASKED.said[0]) && AWAY.sent.length === 0 && /^Ada is not running/.test(AWAY.said[0]), '(f) RED (the dialog\'s own look is not told what stood): refused by its name, and nothing is sent; one that does not run likewise', { ASKED, AWAY });
  ok(J(refused.said) === J(['Bo has no access here — grant access first (Grant access…), then notify']) && refused.open && J(unread.said) === J(['Who may use what could not be read: nothing was saved.']) && unread.open, '(f) a Save that the hub refuses, for one put in new without access or while the grants cannot be read, says which, in the page\'s words, and the dialog stays open with its rows', { refused, unread });
  ok(J(leftOut.note) === J(['Not woken now — it is left out of the access here (Grant access…).']), '(f) one that came by no group and is left out of the access itself: its row says that, and names no Task Group', leftOut);
  const HUSHED = await paged('hushed', ',viaGone:w.viaGone,leftOut:w.leftOut}', '}', 'a row the person changed loses the hub\'s word'), laid = await gone(true, { half: true }), LOSES = await gone(true, { half: true, CF: HUSHED });
  ok(J(laid.anew) === J({ note: [NOTE], woken: 0, next: true }) && LOSES.anew.note.length === 0 && LOSES.anew.next, '(f) a Save of which a half stands draws the dialog anew: the row the person changed says still that no wake reaches it; RED (the hub\'s word is not laid with it): it does not', { laid: laid.anew, LOSES: LOSES.anew });
  // the dialog of an account or of a rule is not told who has access above it: whom the hub lists there is no question of the page's
  const scoped = async (CF = D.CF) => {
    const RULE_ = { id: 'pa1', patternLabel: 'Ops', pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, access: [{ principal: TEAM, authority: 'draft' }], watchers: [{ principal: TEAM, notify: 'wake', mode: 'all', dailyWakeCap: 5 }, { principal: { kind: 'agent', id: 'cid-ada', name: 'Ada' }, notify: 'wake', mode: 'all', dailyWakeCap: 5 }] };
    const P = newPage({ roster: CH_ROSTER.map((r) => (r.id === 'cid-ada' ? { ...r, groupIds: [], groupNames: [] } : r)), routes: async (url, method, body) => (method === 'PUT' ? { ok: true, watchers: body.watchers } : /\/adapters\/a1\/view$/.test(url) ? { adapter: { id: 'a1', label: 'Mail', auth: {}, sendAs: [], patterns: [RULE_], accountGrain: { access: [], watchers: [] } } } : undefined) });
    await CF.showNotifyDialog(CH_APP, { kind: 'pattern', adapter: { id: 'a1' }, id: 'pa1' });
    await saved(P, P.shell.opts.unsaved.save()); return `${P.posts.filter((q) => /\/watchers$/.test(String(q.url))).map((q) => (q.body.watchers || []).map((w) => w.principal.id).join()).join(' | ') || 'nothing sent'}: ${P.toasts[0]}`;
  };
  const ruled = await scoped(), RULED = await scoped(await paged('above', 'inherited:st.eligibleAbove||st.watchers,', 'inherited:st.eligibleAbove||[],', 'a rule\'s dialog judges by the rule\'s own access'));
  ok(ruled.startsWith('g-team,cid-ada: Notifications saved: ') && RULED.startsWith('nothing sent: Ada has no access here'), '(f) a rule notifies one whose access is the account\'s: a Save that holds it is sent; RED (judged by the rule\'s own access): refused by its name', { ruled, RULED });
  // (h) row B-88b4: «Removing access also removes the notification of …» in «Grant access…», asked by the hub's own rule: it was said, at the opening already, of whoever has no access row of its own there,
  //   and so of one that its Task Group or the account lets in, and that keeps its notification. `kind`: the chat's dialog or a rule's (`above` = who the account lets in there)
  const WHO = (id, name, more = {}) => ({ principal: { kind: 'agent', id: `cid-${id}`, name }, notify: 'wake', mode: 'all', ...more }), gives = (...who) => who.map((principal) => ({ principal, authority: 'draft' })), [ADA_, BO_, CEE_] = [WHO('ada', 'Ada', { via: 'g-team' }), WHO('bo', 'Bo'), WHO('cee', 'Cee')], TEAM_ = { principal: TEAM, notify: 'wake', mode: 'all' };
  const takes = async (kind, CF = D.CF) => {
    const own = { access: gives(TEAM, CEE_.principal), watchers: kind === 'chat' ? [TEAM_, ADA_, BO_, CEE_] : [TEAM_, CEE_], except: [], watchExcept: [] }, caps = { offersSend: false, sendWhy: 'read-only-adapter', policyRequiresReview: true };
    const P = newPage({ roster: CH_ROSTER, routes: async (url) => (/\/adapters\/a1\/view$/.test(url) ? { adapter: { id: 'a1', label: 'Mail', auth: {}, sendAs: [], patterns: [{ id: 'pa1', patternLabel: 'Ops', pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, ...own }], accountGrain: { access: gives(TEAM), watchers: [] } } }
      : url === '/api/channels/a1/c1' ? { conversation: { id: 'c1', title: 'Launch chat', own, eligibleAbove: [{ principal: BO_.principal, via: 'account', except: [] }], authorityCaps: caps, watchers: [], stats: null }, adapter: { id: 'a1', auth: {} } } : undefined) });
    await CF.showGrantAccessDialog(CH_APP, kind === 'chat' ? { kind: 'conversation', conv: { adapterId: 'a1', id: 'c1' } } : { kind: 'pattern', adapter: { id: 'a1' }, id: 'pa1' });
    const said = () => (P.shell.dialog.all.filter((n) => shown(n) && /^Removing access also/.test(textOf(n))).map(textOf)[0] || 'nothing').replace(/^Removing access also removes the notification of: /, ''), after = (keys) => { P.pickers[0].pick(keys); return said(); };
    return { opened: said(), team: after(['group:g-team']), cee: after(['agent:cid-cee']), all: after(['everyone:*']), nobody: after([]) };
  };
  const TAKEN = 'wasLetIn(w)&&!nowLetIn(w)', chat = await takes('chat'), BY_ROW = await takes('chat', await paged('by-row', TAKEN, '!st.access.some((r)=>r.principal.id===w.principal.id)', 'whoever has no row of its own there')), rule = await takes('rule'), NOT_ABOVE = await takes('rule', await paged('not-above', 'inherited:st.above}', 'inherited:[]}', 'the access above is not asked'));
  ok(chat.opened === 'nothing' && chat.team === 'Cee' && /^Group · [^,]+, Ada$/.test(chat.cee) && chat.all === 'nothing' && /^Group · [^,]+, Ada, Cee$/.test(chat.nobody), '(h) «Grant access…» says whose notification goes with the access taken away, and of no other: nothing at its opening; the group\'s goes with whom it let in; nobody\'s where All agents have access; one the account lets in keeps it throughout', chat);
  ok(BY_ROW.opened === 'Ada, Bo' && rule.opened === 'nothing' && rule.cee === 'nothing' && rule.nobody === 'Cee' && /^Group · [^,]+$/.test(NOT_ABOVE.cee), '(h) RED (whoever has no row of its own there): said at the opening of two that keep it; a rule\'s dialog: the account\'s access counts; RED (it is not asked): the group it lets in is named', { BY_ROW, rule, NOT_ABOVE });
  ok(plain.who === 'Ada' && plain.note.length === 0 && plain.woken === 1, '(f) CONTROL: without the hub\'s word the row is drawn by its name, and nothing is said of it', plain);
  ok(away.who === 'Ada' && away.note.length === 0 && J(away.sent) === J(['g-team,cid-ada']) && away.said.length === 1 && /^Notifications saved: .*Ada wake/.test(away.said[0]), '(f) one that is not running: nothing is said beside its row, and a Save that holds it is sent whole', away);
}

// ═══ ⑤ machine «Who can use it» ═══════════════════════════════════════════════════════════════════════════════════════
console.log('⑤ machine «Who can use it» (exit-access-dialog.js → E.patchVerdict → E.exitRows → the ONE writer)');
{
  const H = 'h-box';
  const st = GS.create({ memory: true });
  const seed = () => { for (const g of ['use', 'run']) st.remove('exit', `${H}:${g}`, 'user'); st.set('exit', `${H}:use`, { to: [TEAM, ADA], except: [CEE] }, 'user'); };
  // the hub's roster names the lists (GM.namesNow, as exit-routes' rosterNow hands it); this page's own roster lists Team only
  const HUB_ROSTER = { sessions: [['cid-ada', 'Ada'], ['cid-cee', 'Cee']].map(([cid, name]) => ({ id: `w-${cid}`, backendSessionId: cid, name })), groups: [{ id: 'g-team', title: 'Team' }] };
  const accessNow = () => E.exitAccessOf({ exit: { ask: false } }, { use: st.rowsFor('exit', `${H}:use`), run: st.rowsFor('exit', `${H}:run`) });
  // exit-proxy.js view / setAccess, as src/server/exit-routes.js hands them the body (the conversations here are not running)
  const routes = async (url, method, body) => {
    if (url === `/api/hosts/${H}/exit-access` && method === 'GET') { const a = accessNow(); return { machine: { id: H, name: 'Box', online: true }, access: E.exitView(a, { roster: HUB_ROSTER }), base: E.exitStamp(a), usedBy: { use: [], run: [] }, lastRun: null, audit: [], hub: null }; }
    if (url === `/api/hosts/${H}/exit-access` && method === 'PATCH') { const v = E.patchVerdict(accessNow(), body, { now: 5, by: 'user' }); if (!v.ok) return { status: 400, error: v.error || v.code, code: v.code }; const w = st.setMany(E.exitRows(v.access, H, v.removeExcept), 'user'); return w.ok ? { access: E.exitView(v.access), base: E.exitStamp(v.access) } : { status: 409, error: w.error, code: w.code }; }
    return undefined;
  };
  globalThis.fetch = async (url, o = {}) => { const r = await PAGE.cur.fetch(String(url), { ...o, method: o.method || 'GET' }); const status = r && r.status ? r.status : 200; return { ok: status < 400, status, json: async () => r }; };
  const roster = [{ key: 'group:g-team', kind: 'group', id: 'g-team', name: 'Team', groupIds: [], groupNames: [] }];
  const open = async () => { const P = newPage({ routes, roster }); await D.EX.openExitAccessDialog({ sidebar: {} }, { hostId: H, name: 'Box' }); const pk = P.pickers[0]; const save = byCls(P.shell && P.shell.body, 'exit-access-save'); return { P, pk, save: async () => { try { await save.click(); } catch (e) { P.threw = String((e && e.message) || e); } await settledOf(P); } }; };   // (c0faf8120's Save threw «extra is not defined» on a list naming a conversation that is not running — said by the leg)
  const useRow = () => st.rowsFor('exit', `${H}:use`)[0] || null;
  const said = (P) => { const secs = P.shell.body.all.filter((n) => n._cls.includes('exit-access-unexcept')); const n = secs[0]; return shown(n) ? textOf(n) : ''; };
  const radio = (P, grant, m) => P.shell.body.all.find((n) => n.tagName === 'INPUT' && n.name === `exit-${grant}-mode` && n.value === m);
  seed();
  { const { P, save } = await open(); await save(); const b = (P.posts[0] || {}).body || {};
    ok(J(exKeys(useRow())) === J(['conversation:cid-cee']) && J((((b.use || {}).except) || []).map((x) => x.key)) === J(['cid-cee']) && !said(P), '(a) CONTROL: an untouched Save keeps the exception', { threw: P.threw, body: b, row: useRow() }); }
  seed();
  { const { P, pk, save } = await open(); pk.pick(['agent:cid-ada']); const s0 = said(P); await save(); const b = (P.posts[0] || {}).body || {};
    ok(J((((b.use || {}).except) || []).map((x) => x.key)) === J(['cid-cee']) && !(b.use || {}).removeExcept && !s0, '(b) Team un-picked, Ada kept: the Save still sends the exception (nothing said, nothing named)', b);
    ok(J(exKeys(useRow())) === J(['conversation:cid-cee']) && J(((useRow() || {}).to || []).map(pkOf)) === J(['conversation:cid-ada']), '(b) …the stored network row keeps it — {to: Ada, except: Cee}', useRow()); }
  { const { P, pk, save } = await open(); pk.pick(['agent:cid-ada', 'group:g-team']); await save();
    ok(P.posts.length === 1 && admitsCee(st.rowsFor('exit', `${H}:use`)).code === 'excepted', '(c) Team picked again later: Cee is still excluded', useRow()); }
  seed();
  { const { P, save } = await open(); const r = radio(P, 'use', 'nobody'); if (r) { r.checked = true; r.onchange(); } await save(); const b = (P.posts[0] || {}).body || {};
    ok(!!r && (b.use || {}).mode === 'nobody' && J(exKeys(useRow())) === J(['conversation:cid-cee']) && J((useRow() || {}).to || []) === J([]), '(b2) «Nobody» KEEPS the list\'s exception (an except-only row — it holds again when a Task Group is given back)', { body: b, row: useRow() }); }
  seed();
  let dBody = null;
  { const { P, pk, save } = await open(); pk.unexcept('agent:cid-cee'); const s = said(P); await save(); dBody = (P.posts[0] || {}).body || {};
    ok(s === 'Cee will no longer be excluded', '(d) the ✕ on «除了：Cee» is SAID in its list', s);
    ok(J((dBody.use || {}).removeExcept) === J(['conversation:cid-cee']) && J(exKeys(useRow())) === J([]), '(d) …and NAMED (use.removeExcept) — written', { body: dBody, row: useRow() }); }
  seed();
  { const before = J(st.rowsFor('exit', `${H}:use`)); const P = newPage({ routes }); const forged = JSON.parse(J(dBody || {})); if (forged.use) delete forged.use.removeExcept; forged.base = E.exitStamp(accessNow()); const r = await P.fetch(`/api/hosts/${H}/exit-access`, { method: 'PATCH', body: J(forged) });
    ok(r.code === 'except_unnamed' && J(st.rowsFor('exit', `${H}:use`)) === before, '(e) that Save with removeExcept stripped is refused except_unnamed — the store as it was', r); }
}

// ═══ B-574d (主开发 r17725) — A SAVE OF WHICH A HALF STANDS ════════════════════════════════════════════════════════════
// The disk refuses the write: what the Save took away holds, what it gave does not, so the list has moved by this very Save. The window is drawn anew on what stands, with the half's own words, and the next
// Save goes in. Left as it was, it kept the stamp of before: «try that part again» was refused as «changed elsewhere», and the picks were gone.
console.log('B-574d: a Save of which a half stands (the disk refuses the write): the window is drawn anew on what stands, and the next Save goes in');
{
  const { world, over } = heldGrants(path.join(SCR, 'held')), w = world({ mod: GS }), g = w.g, CG = CGM.create({ grants: g }), CREW = { kind: 'group', id: 'g-crew' }, H = 'h-half', PID = 'bp-0000a0b1';
  const crew = { key: 'group:g-crew', kind: 'group', id: 'g-crew', name: 'Crew', groupIds: [], groupNames: [] }, roster = [...CH_ROSTER, crew], APP = { sidebar: { ...CH_APP.sidebar, _tasks: [...CH_APP.sidebar._tasks, { id: 'g-crew', title: 'Crew' }] } };
  const answer = (r, more = {}) => (r.ok ? { ok: true, ...more } : { error: r.error || r.code, code: r.code }), chat = { kind: 'conversation', conv: { adapterId: 'a1', id: 'c1' } };
  const SENDS = { on: false }, drawnChat = () => ({ conversation: { id: 'c1', title: 'Launch chat', own: grainView(CG), eligibleAbove: [], authorityCaps: SENDS.on ? { offersSend: true, policyRequiresReview: false } : { offersSend: false, sendWhy: 'read-only-adapter', policyRequiresReview: true }, watchers: [], stats: null }, adapter: { id: 'a1', auth: {} } });   // (SENDS: «May reply directly» is offered there)
  const grain = (body, next, res = CH_RES) => { const was = grainView(CG, res), v = F.grainBaseVerdict(was, body.base), gives = v.unsaid ? CG.grainGives(res, { ...next, lift: 'always' }, { access: was.access, watchers: was.watchers }) : [];   // (as setGrain judges it: over a stamp that does not say everything nothing is given)
    return answer(!v.ok ? v : gives.length ? { ok: false, code: LST.BASE_NEEDED, error: LST.WORDS[LST.BASE_NEEDED] } : CG.setGrainRows(res, next, 'user')); }, ACC = 'account:a1';
  const exitNow = () => E.exitAccessOf({ exit: { ask: false } }, { use: g.rowsFor('exit', `${H}:use`), run: g.rowsFor('exit', `${H}:run`) }), HUB = { sessions: [{ id: 'w-cid-ada', backendSessionId: 'cid-ada', name: 'Ada' }], groups: [{ id: 'g-team', title: 'Team' }, { id: 'g-crew', title: 'Crew' }] };
  const both = [TEAM, ADA], reach = both.map((e) => ({ ...e, authority: 'draft' }));
  // each window: the row it writes, what the hub answers it, and how it is opened
  const ADA_BK = 'bk-0000ada1', BO_BK = 'bk-000000b0', KEYS = { 'w-cid-ada': ADA_BK, 'w-cid-bo': BO_BK, 'w2-cid-bo': BO_BK }, CONV = { [ADA_BK]: 'cid-ada', [BO_BK]: 'cid-bo' }, RUNS = APP.sidebar._webuiSessions, BW_RUNS = [], MADE = { by: null, bare: null }, bkOf = (id) => (MADE.bare && id.endsWith(MADE.bare) ? null : KEYS[id] || null);   // (BW_RUNS: the browser's sidebar, the same array while a scene lasts · MADE.by: the conversation that made the profile · MADE.bare: one that has no browser key)
  const LINK = { id: 'pl-0000000b', name: 'Box B', from: 'b', at: 1, asked: [] };
  const WINDOWS = {
    browser: { row: ['browser-profile', PID], to: both, open: (DD) => DD.BW.openWhoDialog({ sidebar: { ...APP.sidebar, _webuiSessions: BW_RUNS, _getSessionTaskGroups: () => [], getCustomName: () => '', _allSessions: [{ sessionId: 'cid-ada', name: 'Ada' }, { sessionId: 'cid-cee', name: 'Cee' }] } }, PID, {}),   // (Ada runs: one that does not is taken by its place in the list alone)
      routes: (url, method, body) => { const p = { id: PID, label: 'Work', grantUse: B.useOfRows(g.rowsFor('browser-profile', PID), { browserKeyOf: (k) => (k === MADE.bare ? null : Object.keys(CONV).find((b) => CONV[b] === k) || null) }) };
        if (method === 'GET') return { profile: { id: PID, label: 'Work', legacy: false }, use: B.useDigestOf(p), base: B.useStamp(p), usedBy: [], createdBy: MADE.by };
        const gone = [...(body.use.who || []), ...(body.use.except || [])].find((x) => x.session && !BW_RUNS.some((s) => s.id === x.session)); if (gone) return { ...answer({ code: 'session-gone', error: 'gone' }), session: gone.session };   // (as the route resolves a picked session)
        const keyed = (l) => l.map((x) => (x.session ? { kind: 'session', key: bkOf(x.session) || `cid:${x.session.replace(/^w2?-/, '')}` } : x)), use = { ...body.use, ...(body.use.who ? { who: keyed(body.use.who) } : {}), ...(body.use.except ? { except: keyed(body.use.except) } : {}) };
        const bv = B.useBaseVerdict(p, body.base), v = bv.ok ? B.usePatchVerdict({ profile: p, use, knownTask: () => true, knownKey: (k) => k in CONV || k.startsWith('cid:'), conversationOf: (k) => (k.startsWith('cid:') ? k.slice(4) : CONV[k] || null) }) : bv; return v.ok ? answer(g.set('browser-profile', PID, { to: v.row.to, except: v.row.except, removeExcept: body.removeExcept || [] }, 'user'), { profile: { id: PID, label: 'Work' }, detached: [] }) : answer(v); } },
    access: { row: ['channel-reach', CH_RES], to: reach, open: (DD) => DD.CF.showGrantAccessDialog(APP, chat), routes: (url, method, body) => (method === 'GET' ? drawnChat() : grain(body, { access: body.access, except: body.except, removeExcept: body.removeExcept || [] })) },
    account: { row: ['channel-reach', ACC], to: reach, open: (DD) => DD.CR.showAccountReachDialog(APP, { id: 'a1' }),   // (the same lists, inside «Reach & policy…» of a whole account)
      routes: (url, method, body) => (method === 'GET' ? { adapter: { id: 'a1', label: 'Chat', sendAs: [], policy: { mode: 'review', source: 'default' }, accountGrain: grainView(CG, ACC) } } : grain(body, { access: body.access, except: body.except, removeExcept: body.removeExcept || [] }, ACC)) },
    notify: { row: ['channel-watch', CH_RES], to: both, first: () => g.set('channel-reach', CH_RES, { to: reach }, 'user'), open: (DD) => DD.CF.showNotifyDialog(APP, chat), routes: (url, method, body) => (method === 'GET' ? drawnChat() : /\/watchers$/.test(url) ? grain(body, { watchers: body.watchers, watchExcept: body.except, watchRemoveExcept: body.removeExcept || [] }) : undefined) },
    machine: { row: ['exit', `${H}:use`], to: both, open: (DD) => DD.EX.openExitAccessDialog({ sidebar: {} }, { hostId: H, name: 'Box' }),
      routes: (url, method, body) => { const a = exitNow(); if (method === 'GET') return { machine: { id: H, name: 'Box', online: true }, access: E.exitView(a, { roster: HUB }), base: E.exitStamp(a), usedBy: { use: [], run: [] }, lastRun: null, audit: [], hub: null };
        const named = (l) => l && l.map((x) => (x.kind === 'session' ? { kind: 'conversation', key: x.session.slice(2), name: x.name } : x)), side = (s) => (s ? { ...s, ...(s.who ? { who: named(s.who) } : {}), ...(s.except ? { except: named(s.except) } : {}) } : s);   // (as the route resolves a picked session)
        const gone = ['use', 'run'].flatMap((g2) => [...((body[g2] || {}).who || []), ...((body[g2] || {}).except || [])]).some((x) => x.kind === 'session' && !APP.sidebar._webuiSessions.some((s) => s.id === x.session)); if (gone) return answer({ code: 'session-gone', error: 'gone' });
        const v = E.patchVerdict(a, { ...body, use: side(body.use), run: side(body.run) }, { now: 5, by: 'user' }); return v.ok ? answer(g.setMany(E.exitRows(v.access, H, v.removeExcept), 'user'), { access: E.exitView(v.access), base: E.exitStamp(v.access) }) : answer(v); } },
  };
  const ids = (r) => ((r && r.to) || []).map((e) => e.id || e.key).sort().join(), label = (r) => ({ 'group:g-team': 'Team', 'group:g-crew': 'Crew', 'agent:cid-ada': 'Ada' })[r.key] || r.name, named = (pk) => pk.selected().map((k) => label(pk.knownRows().find((r) => String(r.key) === k) || { key: k, name: k }));   // (a notification's row writes «Group · …»)
  /** `names` are the ones the first Save leaves picked. → what was said, what the window shows after it (`beside`: its line «Now: …»), what stands; and once the disk writes again, what the next Save has put on it: as the
   *  window stands by then, `next` changed in it (in the notifications Team taken away) */
  const scene = async (DD, name, get = WINDOWS[name].routes, { runs = true, row = null, linked = false } = {}) => {   // one window over its row (Ada and Team, or `row`), as it was opened; `get` = what the hub answers its readings; `runs`: Ada's conversation does; `linked`: a linked VibeSpace stands
    APP.sidebar._webuiSessions = RUNS.filter((s) => runs || s.backendSessionId !== 'cid-ada'); BW_RUNS.splice(0, 9, ...['Ada', 'Bo'].map((n) => ({ id: `w-cid-${n.toLowerCase()}`, backendSessionId: `cid-${n.toLowerCase()}`, name: n, browserKey: bkOf(`w-cid-${n.toLowerCase()}`) })));
    const X = WINDOWS[name], notify = name === 'notify'; for (const [d, r] of [['channel-watch', CH_RES], ['channel-reach', CH_RES], X.row]) g.remove(d, r, 'user'); X.first?.(); g.set(...X.row, row ? row(X) : { to: X.to }, 'user'); w.lands();
    const P = newPage({ roster: roster.filter((r) => runs || r.id !== 'cid-ada'), routes: async (url, method, body) => (/peer-link\/links$/.test(url) ? (linked && s.links ? { links: [LINK], linkable: false } : undefined) : method === 'GET' ? get(url, method, body) : (await asked(() => X.routes(url, method, body), GS)).body) }), s = { links: true }; await X.open(DD); if (linked) await settledOf(P); let at = 0;
    const picks = () => P.pickers.slice(at).filter((p) => (!notify || p.o.compact) && P.shell.dialog.contains(p.el)), names = () => picks().flatMap(named).sort().join();
    const save = async () => { const n = P.pickers.length; await P.shell.opts.unsaved.save(); await settledOf(P); const anew = P.pickers.length > n; if (anew) at = n; return anew; };   // → whether the window was drawn anew
    const press = (want) => { if (!notify) { const pk = picks()[0], key = (n) => (pk.knownRows().find((r) => label(r) === n) || {}).key; pk.pick(want.map(key)); return; }
      const rows = picks(), rm = P.shell.dialog.all.filter((n) => n._cls.includes('chan-af-rm')); rows.forEach((p, i) => { if (!want.includes(named(p)[0])) rm[i].click(); }); for (const n of want.filter((n) => !rows.some((p) => named(p).includes(n)))) { P.shell.body.all.filter((x) => x._cls.includes('chan-af-add')).at(-1).click(); const p = picks().at(-1); if (!named(p).includes(n)) p.pick([p.knownRows().find((r) => label(r) === n).key]); } };   // (one that is missing is made anew: «Add a notification» stands under the rows)
    const ex = () => P.pickers.slice(at).find((p) => p.o.except && P.shell.dialog.contains(p.el)), leaveOut = (n) => { const p = ex(); p.leaveOut(p.knownRows().find((r) => r.name === n).key); };
    const ends = (cid) => { P.rosterRows = P.rosterRows.filter((r) => r.id !== cid); APP.sidebar._webuiSessions = APP.sidebar._webuiSessions.filter((x) => x.backendSessionId !== cid); const i = BW_RUNS.findIndex((x) => x.backendSessionId === cid); if (i >= 0) BW_RUNS.splice(i, 1); };   // a conversation ends while the window is open
    const begins = (cid) => { BW_RUNS.push({ id: `w2-${cid}`, backendSessionId: cid, name: 'Bo', browserKey: bkOf(`w2-${cid}`) }); };   // …and runs again, in the browser's sidebar, as another session
    const tier = (n, v) => { const key = picks()[0].knownRows().find((r) => label(r) === n).key; for (const r of P.shell.dialog.all.filter((x) => String(x.name).startsWith('chan-auth-') && x.name.endsWith(key))) { r.checked = r.value === v; if (r.checked) r.onchange(); } };
    const mode = (m) => { for (const r of P.shell.dialog.all.filter((n) => n.name === 'exit-use-mode')) { r.checked = r.value === m; if (r.checked) r.onchange(); } };
    const flip = (n) => { const pk = picks()[0]; pk.flipOnly(pk.knownRows().find((r) => label(r) === n).key); };   // («this group only», by the key that window has the group under)
    return Object.assign(s, { X, P, notify, picks, names, save, press, ex, leaveOut, ends, begins, mode, tier, flip, out: () => { const p = ex(); return p.st.ex.map((k) => p.nameOf(k)).sort().join(); }, beside: () => P.shell.dialog.all.filter((n) => n._cls.includes('vw-ak-nowline')).map((n) => n.textContent).join(' | ') });
  };
  const run = async (DD, name, names, next = null) => {   // `next`: what is picked then, of what stands picked (null: left as the window shows it)
    const { X, P, notify, picks, save, press, names: drawn, beside } = await scene(DD, name);
    press(names); w.fails(true); const anew = await save();
    const out = { said: P.toasts.at(-1) || '', drawn: anew ? drawn() : 'as it was', beside: beside(), dirty: P.shell.opts.unsaved.isDirty(), stands: ids(g.rowsFor(...X.row)[0]) }; w.lands();
    const now = picks().flatMap(named), l = next ? next(now) : notify ? [] : [...new Set([...now, 'Crew'])]; if (l) press(l); await save(); return { ...out, then: ids(w.row(...X.row)) };
  };
  const all = async (DD) => ({ browser: await run(DD, 'browser', ['Team', 'Crew']), access: await run(DD, 'access', ['Team', 'Crew']), account: await run(DD, 'account', ['Team', 'Crew']), machine: await run(DD, 'machine', ['Team', 'Crew']), notify: await run(DD, 'notify', ['Team']) });
  const other = async (file, ...how) => { const f = path.join(SCR, file); fs.writeFileSync(f, how.reduce((s, [anchor, to, why]) => anchored(s, anchor, to, why), fs.readFileSync(path.join(SCR, 'doors.bundle.mjs'), 'utf8'))); const M = await import(pathToFileURL(f).href); return { BW: M.D0, CF: M.D2, EX: M.D3, CR: M.D8, WS: M.D7 }; };
  const RED = await other('doors.half-left.mjs', [/function halfStands\((\w+)\)\{return[^}]*\}/, 'function halfStands($1){return false}', 'the windows stay as they were']);
  const cured = await all(D), red = await all(RED), given = await run(D, 'browser', ['Ada', 'Team', 'Crew']), half = (k) => ({ said: GS.NOT_SAVED[k], drawn: k === 'both' ? 'Crew,Team' : 'Team', beside: k === 'both' ? 'Now: Team' : '', dirty: k === 'both', stands: 'g-team' });
  const as = {}, WHO = ['browser', 'access', 'account', 'machine']; for (const k of WHO) as[k] = await run(D, k, ['Team', 'Crew'], () => null);
  for (const k of WHO) ok(J(cured[k]) === J({ ...half('both'), then: 'g-crew,g-team' }), `${k}: Ada taken away and Crew given in one Save the disk refuses: the window says which half stands, keeps Crew as it was picked with «Now: Team» beside it, and the next Save puts it on the disk`, cured[k]);
  ok(Object.values(as).every((r) => r.then === 'g-crew,g-team' && r.drawn === 'Crew,Team'), '…and nothing has to be picked again: pressed as the window stands, the next Save gives Crew', as);
  ok(J(cured.notify) === J({ ...half('taken'), then: '' }), 'notify: Ada\'s notification taken away in a Save the disk refuses: it stays away, the window shows Team\'s alone, and the next Save goes in', cured.notify);
  ok(given.said.endsWith(GS.NOT_SAVED.given) && given.drawn === 'as it was' && given.stands === 'cid-ada,g-team' && given.then === 'cid-ada,g-crew,g-team', 'CONTROL: a Save that only gives, refused by the disk: the row is as it was, so the window keeps its picks, and the same Save again goes in', given);
  ok(Object.values(red).every((r) => r.drawn === 'as it was' && r.then === 'g-team'), 'RED (the windows as they were): each keeps the stamp of before, and its next Save is refused', red);
  // RED (the join of the two): the windows drawn on what stands and nothing else, as they were for one commit: Crew has to be found and picked again
  const LOSES = await other('doors.picks-lost.mjs', [/function seenAgain\((\w+),(\w+),(\w+),(\w+)\)\{/, 'function seenAgain($1,$2,$3,$4){return{...$4,read:$4,same:true,beside:false,theirs:false};', 'the picks are not kept']);
  const bare = {}; for (const k of WHO) bare[k] = await run(LOSES, k, ['Team', 'Crew'], () => null);
  ok(Object.values(bare).every((r) => r.drawn === 'Team' && !r.beside && r.then === 'g-team'), 'RED (the picks are not laid over what stands): the windows show Team alone, and the next Save gives Crew nothing', bare);

  // ── row B-3bb4: …AND WHAT STANDS CANNOT BE READ. The windows closed first and read then: where the reading failed the picks were gone with the window (a linked machine's stayed, over the stamp of before: its next
  // Save was refused as «changed elsewhere», of its own change). `moved`: 'half' = the disk refuses this Save, 'else' = Ada was taken away on another device before it. Two presses while nothing can be read, then the
  // disk writes and the hub answers: two more. → what each press left: a new window or the same one, whom it shows, how many writes went out by then, how often the lists were read in it, and whether everything can be
  // pressed again · `shuts`: the person closes the window while that is being read · `twice`: presses the Save of «You have unsaved changes» meanwhile · `picks`: ticks these after the first press (Ada's conversation does not run then, where the hub takes one that does not) · `sees`: the readings answer
  const NOW = { half: GS.NOT_SAVED.both, else: ' now; nothing was saved', none: 'so nothing was saved.' };
  const LISTS = /\/(use|exit-access|view|c1)$/, dark = async (DD, name, moved, { presses = 4, shuts = false, twice = false, sees = shuts || twice, picks = null, first = null, between = null, row = null, linked = false } = {}) => {
    let blind = !sees, armed = false, s = null, reads = 0, second = null; const steps = [];
    s = await scene(DD, name, (...a) => { if (LISTS.test(a[0])) reads++; if (armed && shuts) { armed = false; s.P.live = false; s.P.shell.opts.onClose?.(); } if (armed && twice) { twice = false; second = s.P.shell.opts.unsaved.save(); } return armed && blind ? { error: 'no answer', code: 'down' } : WINDOWS[name].routes(...a); }, { runs: !picks || name === 'browser' || name === 'notify', row, linked });
    if (first) first(s); else s.press(s.notify ? ['Team'] : ['Team', 'Crew']); if (moved === 'half') w.fails(true); else { g.set(...s.X.row, { to: s.X.to.filter((e) => e.id === 'g-team') }, 'user'); w.lands(); }
    armed = true; let anews = 0;
    for (let i = 0; i < presses; i++) {
      if (i === 2) { blind = false; w.lands(); }
      const said = s.P.toasts.length; reads = 0; let anew = await s.save(); if (second) { await second; await settledOf(s.P); } if (anew) anews++;
      const D = s.P.shell.dialog, saves = D.all.filter((n) => n.tagName === 'BUTTON' && n.textContent === 'Save');
      steps.push({ window: anew ? 'new' : s.P.closed > anews ? 'gone' : 'same', shows: s.names(), writes: s.P.posts.length, reads, free: saves.length === 1 && !saves[0].disabled && !D.all.some((n) => n.inert) && !s.picks().some((p) => p.st.busy), beside: s.beside(), out: s.out(), dirty: s.P.shell.opts.unsaved.isDirty(), notes: D.textContent, said: s.P.toasts.slice(said).join(' | ') });
      if (i === 0 && picks) { s.press(picks); steps[0].unsaved = s.P.shell.opts.unsaved.isDirty(); }
      if (i === 0 && between) between(s);
    }
    w.lands(); const R = w.row(...s.X.row); return { steps, then: ids(R), left: ids({ to: (R && R.except) || [] }), body: (s.P.posts.at(-1) || {}).body };
  };
  const says = (x, k) => x.said.includes(NOW[k]), line = (x) => `${x.window} ${x.shows} ${x.writes}${x.free ? '' : ' (held)'}`;
  for (const k of [...WHO, 'notify']) {
    const mine = k === 'notify' ? 'Team' : 'Crew,Team', h = await dark(D, k, 'half'), half = k === 'notify' ? GS.NOT_SAVED.taken : NOW.half, [a, b, c, d] = h.steps;
    ok(line(a) === `same ${mine} 1` && a.said.includes(half) && line(b) === `same ${mine} 1` && !says(b, 'none') && !b.said.includes(half) && b.said !== '', `${k}: a half of the Save stands and what stands cannot be read: the window stays with its picks and says which half; pressed again it reads, says why not, and sends nothing`, { a, b });
    ok(line(c) === `new ${mine} 1` && c.reads === 1 && c.said.endsWith(half) && c.beside === (k === 'notify' ? '' : 'Now: Team') && d.writes === 2 && d.said !== '' && !/not |nothing/i.test(d.said) && h.then === (k === 'notify' ? 'g-team' : 'g-crew,g-team'), `${k}: …once it can be read, that press draws it, the picks over it, in the words of that half, and sends nothing; the next one goes in`, { c, d, then: h.then });
    const Q = k === 'notify' ? { ticks: ['Team', 'Ada'], shows: 'Ada,Team', then: 'cid-ada,g-team' } : { ticks: ['Ada', 'Team'], shows: 'Ada,Team', then: 'cid-ada,g-team' };
    const back = await dark(D, k, 'half', { picks: Q.ticks }), [p0, p1, p2, p3] = back.steps;   // (the ticks are again those the window was opened with)
    ok(line(p0) === `same ${mine} 1` && p0.unsaved === true && line(p1) === `same ${Q.shows} 1` && line(p2) === `new ${Q.shows} 1` && p2.beside.startsWith('Now: ') && /team/i.test(p2.beside) && !/ada/i.test(p2.beside) && p3.writes === 2 && back.then === Q.then, `${k}: Ada, whom that Save took out, ticked again before what stands was read: it is still unsaved, stands in the new window as the person's pick, and the next Save gives it back`, { ...back, want: Q });
    const [now] = (await dark(D, k, 'else', { presses: 1, sees: true })).steps, [two] = (await dark(D, k, 'half', { presses: 1, twice: true })).steps;
    ok(line(now) === 'new Team 1' && now.reads === 1 && now.beside === '' && says(now, 'else') && !says(now, 'none'), `${k}: changed on another device and read at once: the window opens on what stands, and says so`, now);
    ok(line(two) === `new ${mine} 1` && two.reads === 1 && two.said === half, `${k}: the Save of «You have unsaved changes» pressed while what stands is being read is the same Save: one write, one reading, the picks kept, and no word of another window`, two);
    const e = (await dark(D, k, 'else', { presses: 3 })).steps;
    ok(line(e[0]) === `same ${mine} 1` && says(e[0], 'none') && !says(e[0], 'else') && line(e[1]) === `same ${mine} 1` && line(e[2]) === 'new Team 1' && says(e[2], 'else'), `${k}: changed on another device and not to be read: the window stays, and says that nothing was saved; it says «here it is as it is now» once it shows that`, e);
    const [x] = (await dark(D, k, 'half', { presses: 1, shuts: true })).steps, [y] = (await dark(D, k, 'else', { presses: 1, shuts: true })).steps;
    ok(x.window !== 'new' && x.said === half && y.window !== 'new' && says(y, 'none') && !says(y, 'else'), `${k}: closed by the person while what stands was being read: it does not open again, and what became of the Save was said`, { x, y });
  }
  // …AND WHOEVER IS NAMED IN IT. A window made anew knows people by the roster and by what stands: one who was picked, or left out, and whose conversation has ended since is in neither, and went from the next Save without a word
  // (one left out came in again); in the browser's window the same conversation goes by another key once it has ended
  const EVERY = [...WHO, 'notify'], GONE = 'is not running any more', CEE = { kind: 'conversation', key: 'cid-cee' }, BO = { kind: 'conversation', key: 'cid-bo' };
  const RESTS = { between: (s) => { if (!s.notify && s.X !== WINDOWS.browser) s.press(['Crew', 'Team', 'Cee']); s.leaveOut('Bo'); s.ends('cid-bo'); s.ends('cid-cee'); } };
  const rests = async (DD, k) => { const { steps, then, left } = await dark(DD, k, 'half', RESTS); return { shows: steps[2].shows, out: steps[2].out, said: steps[3].said, names: k === 'browser' ? 'Bo' : 'Cee', then, left }; };
  const restsAre = (k, r) => (k === 'browser' || k === 'machine' ? r.out === 'Bo' && r.said.includes(`"${r.names}" ${GONE}`) && r.then === 'g-team' && r.left === '' : k === 'notify' ? r.shows === 'Team' && r.out === 'Bo' && r.then === 'g-team' && r.left === 'cid-bo' : r.shows === 'Cee,Crew,Team' && r.out === 'Bo' && r.then === 'cid-cee,g-crew,g-team' && r.left === 'cid-bo');
  for (const k of EVERY) { const r = await rests(D, k); ok(restsAre(k, r), k === 'browser' || k === 'machine' ? `${k}: Bo left out before what stands was read, and that conversation ended: the new window still has Bo by name, and the Save, which names one that runs by its session, is refused by name; nothing goes in as if nobody had been left out` : `${k}: ${k === 'notify' ? '' : 'Cee picked and '}Bo left out before what stands was read, their conversations ended since: the new window has them by name, and the next Save writes them`, r); }
  const TICKED = async (DD, k) => { const s = await scene(DD, k); s.press(['Ada', 'Team', 'Bo']); s.ends('cid-bo'); await s.save(); return ids(w.row(...s.X.row)); }, ticked = { access: await TICKED(D, 'access'), account: await TICKED(D, 'account') };
  ok(Object.values(ticked).every((x) => x === 'cid-ada,cid-bo,g-team'), 'a channel, an ordinary Save: Bo picked, the conversation ended before the press: Bo is written as picked, by the row Bo was picked from', ticked);
  const ENDED = async (DD) => { const s = await scene(DD, 'browser'); s.press(['Ada', 'Team', 'Crew']); s.ends('cid-ada'); await s.save(); return ids(w.row(...s.X.row)); }, ended = await ENDED(D), toast = PAGE.cur.toasts.at(-1) || '';
  ok(ended === 'cid-ada,g-crew,g-team' && ['Ada', 'Team', 'Crew'].every((n) => toast.includes(n)), 'browser, an ordinary Save: Ada in the list, and that conversation ends while the dialog is open: Ada stays in the list, and the Save says so', { ended, toast });
  MADE.by = { key: BO_BK, conversationId: 'cid-bo' };   // …and the conversation that made the profile, which has a row of its own at rest
  const MAKER = { row: (X) => ({ to: X.to, except: [BO] }), first: (s) => { s.ex().letIn(s.ex().st.ex[0]); s.press(['Team', 'Crew']); }, between: (s) => s.ends('cid-bo') }, made = await dark(D, 'browser', 'half', RESTS), letIn = await dark(D, 'browser', 'half', MAKER);
  ok(made.steps[2].out !== '' && made.left === 'cid-bo' && made.then === 'g-crew,g-team', 'browser: Bo, whose conversation made the profile, left out and then ended: Bo can be named there, and is left out on the disk', made);
  ok(/will no longer be excluded/.test(letIn.steps[2].notes) && letIn.left === '' && letIn.then === 'g-crew,g-team', '…and let in again in a Save of which only the taking away stands, then ended: the new window says «will no longer be excluded», and the next Save does it', letIn);
  MADE.by = null;
  { const s = await scene(D, 'browser'); s.press(['Team', 'Bo']); s.ends('cid-bo'); await s.save(); const got = { then: ids(w.row(...s.X.row)), said: s.P.toasts.at(-1) || '' }; ok(got.then === 'g-team' && /Team/.test(got.said) && !/\bBo\b/.test(got.said), 'browser, an ordinary Save: Bo picked, not in the list yet, and that conversation ends before the press: it cannot be named there, and the Save does not say that Bo may use it', got); }
  const TAKEN = { first: (s) => s.press(['Ada', 'Crew']), between: (s) => { s.press(['Crew']); s.ends('cid-ada'); } }, taken = await dark(D, 'browser', 'half', TAKEN);
  ok(taken.steps[2].shows === 'Crew' && taken.steps[2].beside === 'Now: Ada' && taken.then === 'g-crew', 'browser: Ada unticked before what stands was read, and that conversation ended: Ada stays unticked in the new window, «Now: Ada» beside it, and goes with the next Save', taken);
  // an exception taken away on the kept line («Kept from an earlier grant») while only one of the half stands
  const LINE = { row: (X) => ({ to: [...X.to.filter((e) => e.key === 'cid-ada'), { ...X.to.find((e) => e.key === 'cid-ada'), ...BO }], except: [CEE] }), first: (s) => { s.ex().letIn(s.ex().st.ex[0]); s.press(['Bo']); } };
  const lineOf = async (k) => { const { steps, then, left } = await dark(D, k, 'half', LINE); return { shows: steps[2].shows, says: /(Cee|cid-cee) will no longer be excluded/.test(steps[2].notes), then, left }; };
  const kept = {}, unheld = {}; for (const k of EVERY) kept[k] = await lineOf(k); globalThis.__unheld = true; try { for (const k of EVERY) unheld[k] = await lineOf(k); } finally { delete globalThis.__unheld; }
  ok(Object.values(kept).every((r) => r.shows === 'Bo' && r.says && r.then === 'cid-bo' && r.left === ''), 'Cee, left out from an earlier grant, let in again on that line in a Save of which only the taking away stands: the new window says «will no longer be excluded», and the next Save does it', kept);
  ok(Object.values(unheld).every((r) => !r.says && r.left === 'cid-cee'), 'RED (the picker is not told what stands): Cee is left out again without a word', unheld);
  // …and «除了» is a pick like the others, whatever else is changed before what stands is read
  const UNTICK = { first: (s) => { s.press(['Team']); s.leaveOut('Bo'); }, between: (s) => s.press(['Ada']) }, unticked = {}, untold = {}, was2 = (r) => ({ shows: r.steps[2].shows, out: r.steps[2].out, says: / will no longer be excluded/.test(r.steps[2].notes), then: r.then, left: r.left });
  for (const k of EVERY) unticked[k] = was2(await dark(D, k, 'half', UNTICK)); globalThis.__unsentEx = true; try { for (const k of EVERY) untold[k] = was2(await dark(D, k, 'half', UNTICK)); } finally { delete globalThis.__unsentEx; }
  ok(Object.values(unticked).every((r) => r.shows === 'Ada' && r.out === 'Bo' && !r.says && r.then === 'cid-ada' && r.left === 'cid-bo'), 'each window: Bo left out of Team in a Save of which that half stands, and Team unticked before what stands was read: nobody took the exception away, so Bo stays left out of any Task Group picked later, as in a window opened anew', unticked);
  ok(Object.values(untold).every((r) => r.says && r.left === ''), 'RED (the picker is not told what that Save sent): the window says «will no longer be excluded» of what nobody took away, and the next Save does it', untold);
  const OWNROW = { row: (X) => ({ to: [...X.to, BO] }), first: (s) => s.press(['Team', 'Bo']), between: (s) => { s.press(['Team']); s.leaveOut('Bo'); } }, ownRow = was2(await dark(D, 'notify', 'half', OWNROW));
  ok(ownRow.shows === 'Team' && ownRow.out === 'Bo' && ownRow.then === 'g-team' && ownRow.left === 'cid-bo', 'notify: Bo\'s own notification taken away and Bo left out of Team\'s, before what stands was read: the new window has both, though Bo\'s row still stands', ownRow);
  const GIVEN = { first: (s) => s.press(['Team']), between: (s) => { s.leaveOut('Bo'); w.lands(); g.set(...s.X.row, { to: [TEAM, BO] }, 'user'); } }, overGiven = async (DD) => { const r = await dark(DD, 'notify', 'half', GIVEN); return { ...was2(r), beside: r.steps[2].beside }; }, givenBo = await overGiven(D);
  ok(givenBo.shows === 'Team' && givenBo.out === 'Bo' && /Now: .*\bcid-bo\b/.test(givenBo.beside) && givenBo.then === 'g-team' && givenBo.left === 'cid-bo', 'notify: Bo left out of Team\'s before what stands was read, and given a notification of its own on another device meanwhile: the person\'s exception stands in the new window, «Now: …» names what the other device did, and the next Save writes it', givenBo);
  const UNPICKED = { first: (s) => s.press(['Team', 'Bo']), between: (s) => s.ends('cid-bo') }, unpicked = async (DD) => { const x = (await dark(DD, 'browser', 'half', UNPICKED)).steps[2]; return { shows: x.shows, says: /Bo cannot be picked any more/.test(x.notes) }; }, unpickedBo = await unpicked(D);
  ok(J(unpickedBo) === J({ shows: 'Team', says: true }), 'browser: Bo picked in a Save of which that half does not stand, and that conversation ended: it can be picked no more, and the new window says so by name', unpickedBo);
  // …a tier and «this group only», switched in that Save and switched back before what stands was read: what the person holds by then is the person's, though it is what the window was opened with
  const AROUND = { row: (X) => ({ to: X.to.map((e) => (e.id === 'g-team' && SENDS.on ? { ...e, authority: 'send' } : e)) }), first: (s) => { s.press(['Team', 'Crew']); if (SENDS.on) s.tier('Team', 'draft'); s.flip('Team'); }, between: (s) => { if (SENDS.on) s.tier('Team', 'send'); s.flip('Team'); } };
  const teamOf = (r) => { const e = ((r && r.to) || []).find((x) => x.id === 'g-team') || {}; return `${e.authority || '-'}${e.only ? ' only' : ''}`; }, around = async (DD, k) => { SENDS.on = k === 'access'; let half = ''; try { const r = await dark(DD, k, 'half', { ...AROUND, between: (s) => { half = teamOf(g.rowsFor(...s.X.row)[0]); AROUND.between(s); } }); return { half, beside: r.steps[2].beside, then: r.then, team: teamOf(w.row(...WINDOWS[k].row)) }; } finally { SENDS.on = false; } };
  const arounds = {}; for (const k of WHO) arounds[k] = await around(D, k);
  ok(WHO.every((k) => arounds[k].half.endsWith(' only') && arounds[k].then === 'g-crew,g-team') && WHO.map((k) => arounds[k].team).join() === '-,send,draft,-' && arounds.access.half === 'draft only' && /May draft replies/.test(arounds.access.beside), 'each list window: Team narrowed in a Save of which that half stands (to «this group only»; at a channel to «May draft replies» too), and set back before what stands was read: the new window holds what the person set, and the next Save writes it', arounds);
  // …A PAGE OF TODAY OVER A MARK IT HAS NOT READ. «This group only» is of a row's stamp and does not move its time, so a page of today that read the list before the mark sends, letter for letter, the stamp of a page from before the update: where it
  // gives, the hub cannot tell the two apart and asks for a reading. This page can read: it does, like over any list that moved
  const MARK = { row: (X) => ({ to: X.to.filter((e) => e.id === 'g-team') }) }, marked = async (DD, k) => { const s = await scene(DD, k, undefined, MARK), was = J(g.rowsFor(...s.X.row)[0].to); g.set(...s.X.row, { to: s.X.to.filter((e) => e.id === 'g-team').map((e) => ({ ...e, only: true })) }, 'user'); const both2 = () => s.press(['Team', 'Ada']);
    both2(); const anew = await s.save(), out = { was, anew, said: s.P.toasts.at(-1) || '', shows: s.names(), stands: ids(g.rowsFor(...s.X.row)[0]) }; both2(); await s.save(); const R = w.row(...s.X.row); return { ...out, then: ids(R), team: teamOf(R) }; };
  const marks = {}, MARKED = ['access', 'account', 'notify']; for (const k of MARKED) marks[k] = await marked(D, k);
  ok(MARKED.every((k) => { const r = marks[k]; return r.anew && says(r, 'else') && r.shows === 'Team' && r.stands === 'g-team' && r.then === 'cid-ada,g-team' && r.team.endsWith(' only'); }), 'a channel\'s three windows: Team marked «this group only» on another device since the list was read, and Ada given here: the window is drawn anew on what stands and says so, nothing was saved, and the next Save gives Ada and keeps the mark', marks);
  // …and the second click of a double one on Save is none, in these windows too: the form it lands on may be one nobody has read
  const DOUBLE = async (DD, k) => { const s = await scene(DD, k); s.press(s.notify ? ['Team'] : ['Team', 'Crew']); const at = s.P.shell.dialog.all.find((n) => n.tagName === 'BUTTON' && n.textContent === 'Save'), press = async (detail) => { at.onclick({ detail, stopPropagation() { } }); await settledOf(s.P); return s.P.posts.length; }; return [await press(2), await press(1)].join(); }, doubles = {}; for (const k of EVERY) doubles[k] = await DOUBLE(D, k);
  ok(EVERY.every((k) => doubles[k] === '0,1'), 'each window: the second click of a double one on Save sends nothing; CONTROL: one click does', doubles);
  // THE SHARE DIALOG OF A WINDOW writes at every pick, and the picker is held while it does: whoever was typing in «Except» has the keyboard again with the answer, unless it has gone elsewhere
  const SHARE = async (DD, moves = false) => { const real = globalThis.__hx.real, plain = FakeEl.prototype.focus, was = document.activeElement; globalThis.__hx.real = true; FakeEl.prototype.focus = function () { document.activeElement = this; };
    try { newPage({ routes: async () => ({ ok: true }) }); const WR = require(path.join(REPO, 'src/window-reach.js')), host = document.createElement('div'), left = [], sessions = ['ada', 'bo'].map((n) => ({ id: `w-${n}`, backendSessionId: `cid-${n}`, name: n })), sent = [];
      const model = () => WR.pickerModel({ sessions, groups: [{ id: 'tg-p', title: 'P' }], record: { mode: 'auto', rows: [{ principal: { kind: 'group', id: 'tg-p', name: 'P' }, by: 'user', grantedAt: 1 }], except: left.slice() } }), draw = (busy = false) => DD.WS.renderPicker(host, { model: model(), onToggle: () => { }, onMode: () => { }, onExcept: (l) => { sent.push(l.length); }, busy, showMode: false, roster: { sessions, groups: [] }, app: { sidebar: { _webuiSessions: sessions, _tasks: [{ id: 'tg-p', title: 'P' }], _getSessionTaskGroups: () => [{ id: 'tg-p', title: 'P' }] } } });
      draw(); const inner = byCls(host, 'pp-except-picker'), box = inner.all.find((n) => n.tagName === 'INPUT'), part = byCls(host, 'pp-except'); byCls(host, 'pp-except-toggle').click(); box.focus(); const row = byCls(inner, 'pp-list').children.find((n) => /ada/.test(textOf(n))); row.click();
      const typing = document.activeElement === box; draw(true); const held = part.inert === true; if (part.contains(document.activeElement)) document.activeElement = document.body;   // (what `inert` does to the keyboard)
      const other = document.createElement('input'); if (moves) other.focus(); draw(); return { formed: typing && held && sent.join() === '1', at: document.activeElement === box ? 'Except' : document.activeElement === other ? 'elsewhere' : 'nowhere', free: !part.inert };
    } finally { globalThis.__hx.real = real; FakeEl.prototype.focus = plain; document.activeElement = was; } }, share = [await SHARE(D), await SHARE(D, true)];
  ok(J(share) === J([{ formed: true, at: 'Except', free: true }, { formed: true, at: 'elsewhere', free: true }]), 'a window\'s Share dialog: somebody ticked in «Except» is written at once, and the keyboard is in that box again with the answer; CONTROL: gone to another box meanwhile, it stays there', share);
  const OUT = { first: (s) => s.press(['Team']), between: (s) => s.leaveOut('Bo') }, asks = async (DD) => { const s = await scene(DD, 'machine'), dirty = () => s.P.shell.opts.unsaved.isDirty(), at = [dirty()]; s.leaveOut('Bo'); at.push(dirty()); return [...at, (await dark(DD, 'machine', 'half', { first: OUT.first })).steps[2].dirty, (await dark(DD, 'machine', 'half', OUT)).steps[2].dirty]; }, asked2 = await asks(D);
  ok(J(asked2) === J([false, true, false, true]), 'machine: somebody left out and nothing else changed is something unsaved, in a window just opened and in one made anew over what stands', asked2);
  const AGAIN = async (DD) => { const s = await scene(DD, 'browser'); s.leaveOut('Bo'); s.ends('cid-bo'); s.begins('cid-bo'); await s.save(); return { left: ids({ to: w.row(...s.X.row).except || [] }), said: s.P.toasts.at(-1) || '' }; }, runsAgain = await AGAIN(D);
  ok(runsAgain.left === 'cid-bo' && !runsAgain.said.includes(GONE), 'browser: Bo left out, and that conversation ended and runs again before the press: Bo is left out by the session it has now', runsAgain);
  const KEYLESS = { first: (s) => { s.press(['Team', 'Crew']); s.leaveOut('Bo'); }, between: (s) => s.ends('cid-bo') }, keyless = async (DD) => { MADE.bare = 'cid-bo'; try { return was2(await dark(DD, 'browser', 'half', KEYLESS)); } finally { MADE.bare = null; } }, noKey = await keyless(D);
  ok(noKey.out !== '' && !noKey.out.includes(',') && noKey.then === 'g-crew,g-team' && noKey.left === 'cid-bo', 'browser: Bo has no browser key yet, is left out, and ends before what stands was read: one Bo is drawn, the one that stands, and the next Save goes in', noKey);
  const PICKED = async (DD) => { const s = await scene(DD, 'browser', undefined, { row: (X) => ({ to: X.to, except: [BO] }) }); s.ends('cid-bo'); s.begins('cid-bo'); const pk = s.picks()[0]; pk.pick([...pk.selected(), 'session:w2-cid-bo']); const says = /Bo will no longer be excluded/.test(s.P.shell.dialog.textContent); await s.save(); const R = w.row(...s.X.row); return { says, then: ids(R), left: ids({ to: R.except || [] }) }; }, picked = await PICKED(D);
  ok(picked.says && picked.then === 'cid-ada,cid-bo,g-team' && picked.left === '', 'browser: Bo stands left out, runs again as another session and is picked: the window says «will no longer be excluded», and the Save names Bo once, as picked', picked);
  const EARLY = D.WM.pickerRows({ use: { mode: 'all', except: [{ kind: 'session', key: 'cid:webui:w-f', conversationId: 'webui:w-f' }] } }, { sessions: [{ id: 'w-f', name: 'New' }] }).exceptSelected.join();
  ok(EARLY === 'session:w-f', 'browser: one left out before it had an id of its own, and that runs, is drawn as the conversation it is', EARLY);
  const FORKS = (early) => D.WM.pickerRows({ use: { mode: 'all', except: [{ kind: 'session', key: 'cid:cid-bo', conversationId: 'cid-bo' }] } }, { sessions: [{ id: 'w-f', backendSessionId: 'cid-bo', name: 'Bo again', early }] }).exceptSelected.join();
  ok(FORKS({ fork: true }) === 'session:x:cid:cid-bo' && FORKS(undefined) === 'session:w-f', 'browser: a fork of Bo that waits for its first message is not drawn as Bo, who is left out; CONTROL: a conversation that shows an id of its own is', [FORKS({ fork: true }), FORKS(undefined)]);
  const SHUT = async (DD, how) => { const X = WINDOWS.browser, real = X.routes, s = await scene(DD, 'browser'); s.press(['Team', 'Crew']); if (how === 'half') w.fails(true); if (how === 'else') { g.set(...s.X.row, { to: [TEAM] }, 'user'); w.lands(); } X.routes = (u, m, b) => { if (m !== 'GET') { s.P.live = false; s.P.shell.opts.onClose?.(); } return real(u, m, b); }; try { await s.save(); } finally { X.routes = real; w.lands(); } return s.P.toasts.at(-1) || ''; }, shuts3 = async (DD) => [await SHUT(DD, 'half'), await SHUT(DD, 'lands'), await SHUT(DD, 'else')], shutSaid = await shuts3(D);
  ok(shutSaid[0] === NOW.half && /^Who can use Work/.test(shutSaid[1]) && says({ said: shutSaid[2] }, 'none'), 'browser: closed while the Save was on its way: what became of it is said all the same: a half stands, it is saved, or nothing was', shutSaid);
  // the machine's «Nobody», and back
  const BACK = { first: (s) => s.mode('nobody'), between: (s) => s.mode('only') }, nobody = await dark(D, 'machine', 'half', BACK), stays = await dark(D, 'machine', 'half', { first: (s) => s.mode('nobody') });
  ok(nobody.steps[2].shows === 'Ada,Team' && nobody.steps[2].beside === 'Now: Nobody' && nobody.then === 'cid-ada,g-team', 'machine: set to Nobody, and back to «Agents you pick» before what stands was read: those ticked there are the person\'s picks in the new window, «Now: Nobody» beside them, and the next Save gives it back', nobody);
  ok(stays.steps[2].shows === '' && stays.then === '', 'CONTROL: left at Nobody, nobody is ticked behind it, and the next Save keeps it at Nobody', stays);
  // the last notification taken away: a row that fills itself with the first agent would be one nobody asked for
  const none = await run(D, 'notify', [], () => null);
  ok(none.drawn === '' && none.dirty === false && none.beside === '' && none.then === '' && none.said.endsWith(GS.NOT_SAVED.taken), 'notify: the only notification taken away in a Save the disk refuses: the new window has no row, and the Save after it wakes nobody', none);
  // the choices of a linked VibeSpace, where the links do not answer the new window
  const LINKED = { linked: true, between: (s) => { const box = s.P.shell.dialog.all.find((n) => n._cls.includes('bwho-peer-row')).children[0]; box.checked = true; box.fire('change'); s.links = false; } };
  const peersOf = (r) => ((r.body.use || {}).who || []).filter((x) => x.kind === 'peer').map((x) => `${x.peer} ${x.of}`).join(), linked = await dark(D, 'browser', 'half', LINKED);
  ok(peersOf(linked) === `${LINK.id} everyone`, 'browser: «All conversations of Box B» ticked before what stands was read, and the links do not answer the new window: the next Save still sends it', linked);
  const c = (all, allow, leave) => ({ all, allow: allow.split('').map((key) => ({ key, name: `n${key}` })), leave: leave.split('').map((key) => ({ key, name: `n${key}` })) }), flat = (x) => `${x.all} ${x.allow.map((y) => y.key).sort().join('')} ${x.leave.map((y) => y.key).sort().join('')}`;
  const again = [[c(false, 'ab', ''), c(false, 'abc', ''), c(false, 'abc', ''), c(false, 'b', ''), 'false b '], [c(false, 'ab', ''), c(false, 'ab', ''), c(false, 'abc', ''), c(false, 'b', ''), 'false bc '], [c(false, 'ab', ''), c(false, 'b', ''), c(false, 'ab', ''), c(false, 'b', ''), 'false ab '],
    [c(true, '', 'a'), c(true, '', ''), c(true, '', ''), c(true, '', 'ab'), 'true  b'], [c(true, '', ''), c(false, '', ''), c(false, '', ''), c(true, '', 'a'), 'false  a'], [c(false, '', ''), c(false, '', ''), c(false, '', ''), c(true, 'a', 'b'), 'true a b']].map(([r, s, m, n, want]) => [flat(D.WM.peerAgain(r, s, m, n)), want]);
  ok(again[0][0] === 'false bc ' && again.slice(1).every(([got, want]) => got === want), 'one link\'s choices, tick by tick: what the person changed, against the reading or against that Save, is as it was held; a conversation taken away on another device meanwhile stays away', again);
  const OLD = await other('doors.anew.mjs', [/if\((\w+)&&(\w+)\.live\(\)\)\{owed=null;/, "if(($1||globalThis.__anew==='first')&&($2.live()||globalThis.__anew==='shut')){owed=null;", 'the window closes before what stands is read, or opens again once closed'], [/else\{owed=why;/, "else{owed=globalThis.__anew==='forgets'?null:why;", 'what is still to be read is forgotten'],
    [/function seenAgain\((\w+),(\w+),(\w+),(\w+)\)\{const own=\[\1,\.\.\.\2\]/, "function seenAgain($1,$2,$3,$4){const own=[$1,...(globalThis.__anew==='unsent'?[]:$2)]", 'the picks are held against the reading alone'], [/if\((\w+)\)return \1;const parts=/, "if($1&&globalThis.__anew!=='twice')return $1;const parts=", 'a second Save goes out beside the first'],
    [/rowsAtRest=\((\w+),(\w+),(\w+),(\w+)\)=>/, "rowsAtRest=($1,$2,$3,$4)=>globalThis.__anew==='rowless'?[]:", 'whoever ended has no row'], [/if\((live\d*)\)(\w+)\.push\(/, "if($1&&globalThis.__anew!=='rowless')$2.push(", 'one left out who ended is dropped'],
    [/\|\|(\w+)\.knownRows\(\)\.filter\(/, "||(globalThis.__anew==='unnamed'?[]:$1.knownRows()).filter(", 'a pick is named by the roster alone'], [/function pickNow\((\w+),(\w+),(\w+),(\w+)=(false|!1)\)\{/, "function pickNow($1,$2,$3,$4=$5){if(globalThis.__anew==='onekey')return $3;", 'a key is a key for good'],
    [/selected:(\w+)===(["'])nobody\2\?\[\]:/, "selected:$1==='nobody'&&globalThis.__anew!=='hidden'?[]:", 'the ticks behind «Nobody» are sent'], [/if\(!(\w+)\.length\)(syncAll\d*)\(\)/, "if(!$1.length)globalThis.__anew==='filled'?addRow(null):$2()", 'an empty list fills a row'],
    [/if\(!(laying\w*)\)/, "if(!$1||globalThis.__anew==='dropped')", 'the rows that stand are told to the exceptions too'], [/((\w+)\.picker\.except\(\{held:\2\.held,nobody:\2\.mode===(["'])nobody\3\}\))\.slice\(\)\.sort\(\)/, "(globalThis.__anew==='unasked'?[]:$1.slice().sort())", 'who is left out is no change'], [/if\((half\w*)\|\|(\w+)&&\2\.code===(["'])list-changed\3\)/, "if(globalThis.__anew==='mute')return;if($1||$2&&$2.code==='list-changed')", 'a closed window says nothing'], [/function sameWho\((\w+),(\w+),(\w+)\)\{/, "function sameWho($1,$2,$3){if(globalThis.__anew==='onekey')return $2===$3;", 'one left out by another key is somebody else'],
    [/\|\|(\w+)\.code===(["'])base_needed\2\)/, "||$1.code==='base_needed'&&globalThis.__anew!=='unread')", 'a list that moved is asked for by one of its two names alone'], [/if\(!\((\w+)&&\1\.detail>1\)\)/, "if(globalThis.__anew==='double'||!($1&&$1.detail>1))", 'a second click is a press'],
    [/\[\.\.\.(\w+)\.gone,\.\.\.(\w+)\]/, "[...$1.gone,...(globalThis.__anew==='laidover'?[]:$2)]", 'a row laid meanwhile takes the exception away'], [/(\w+)\.code===(["'])session-gone\2\?\{/, "$1.code==='session-gone'&&globalThis.__anew!=='nameless'?{", 'whoever has ended is not named'],
    [/\[\.\.\.(unpicked\w*)\.map\(/, "[...(globalThis.__anew==='nameless'?[]:$1).map(", 'a pick that went is not said'], [/\[(\w+)\.read,\1\.sent\]\.some\((\(?\w+\)?)=>(at\w*)\(/, "(globalThis.__anew==='unsent'?[$1.read]:[$1.read,$1.sent]).some($2=>$3(", 'the tiers are held against the reading alone'],
    [/if\((\w+)\|\|!(keysWere\w*)\)return;/, "if($1||!$2||globalThis.__anew==='keyless')return;", 'the keyboard is not given back'],
    [/peerArrays\(peerDrawn\((\w+)\)\)/, "peerArrays(globalThis.__anew==='undrawn'?{all:false,allow:new Map,leave:new Map}:peerDrawn($1))", 'the choices of links that do not answer are those that stand']);
  const red3 = async (how, k, ...a) => { globalThis.__anew = how; try { return (await dark(OLD, k, ...a)).steps; } finally { delete globalThis.__anew; } };
  const first = {}, forgets = {}, shut = {}; for (const k of ['browser', 'access', 'account', 'notify']) first[k] = await red3('first', k, 'half', { presses: 1 }); for (const k of [...WHO, 'notify']) forgets[k] = await red3('forgets', k, 'half', { presses: 2 }); for (const k of ['browser', 'access', 'machine']) shut[k] = await red3('shut', k, 'half', { presses: 1, shuts: true });
  const unsent = {}, twice = {}; for (const k of WHO) unsent[k] = await red3('unsent', k, 'half', { presses: 3, picks: ['Ada', 'Team'] }); for (const k of [...WHO, 'notify']) twice[k] = await red3('twice', k, 'half', { presses: 1, twice: true });
  const rowless = {}; for (const k of EVERY) { globalThis.__anew = 'rowless'; try { rowless[k] = await rests(OLD, k); } finally { delete globalThis.__anew; } }
  ok(EVERY.every((k) => rowless[k].left === '' && !rowless[k].said.includes(GONE)), 'RED (whoever ended has no row in the new window): the Save goes in, and Bo, who was left out, is let in without a word', rowless);
  const as2 = async (how, f) => { globalThis.__anew = how; try { return await f(); } finally { delete globalThis.__anew; } };
  const reds = { ticked: await as2('unnamed', () => TICKED(OLD, 'access')), ended: await as2('onekey', () => ENDED(OLD)), taken: (await as2('onekey', () => dark(OLD, 'browser', 'half', TAKEN))).then, nobody: (await as2('hidden', () => dark(OLD, 'machine', 'half', BACK))).steps[2].shows, none: (await as2('filled', () => run(OLD, 'notify', [], () => null))).then, linked: peersOf(await as2('undrawn', () => dark(OLD, 'browser', 'half', LINKED))) };
  ok(reds.ticked === 'cid-ada,g-team' && reds.ended === 'g-crew,g-team' && reds.taken === 'cid-ada,g-crew' && reds.nobody === '' && reds.none !== '' && reds.linked === '', 'RED, one each (picked by the roster alone · one key for a conversation · the ticks behind «Nobody» · a row that fills itself · the links\' choices only as they are drawn): each goes wrong as it did', reds);
  const reds2 = { own: was2(await as2('dropped', () => dark(OLD, 'notify', 'half', OWNROW))).left, asks: await as2('unasked', () => asks(OLD)), again: (await as2('onekey', () => AGAIN(OLD))).said.includes(GONE), noKey: (await as2('onekey', () => keyless(OLD))).out.includes(','), shut: (await as2('mute', () => shuts3(OLD))).join(''), picked: await as2('onekey', () => PICKED(OLD)) };
  ok(reds2.own === '' && J(reds2.asks) === J([false, false, false, false]) && reds2.again && reds2.noKey && reds2.shut === '' && reds2.picked.left === 'cid-bo' && !reds2.picked.says, 'RED, one each (the exceptions hear of the rows that stand · who is left out is no change · one key for a conversation, twice · a closed window says nothing): Bo is let in, nothing is asked, the Save is refused, Bo is drawn twice and goes under two keys, and nobody hears what became of the Save', reds2);
  const reds4 = { marks: {}, doubles: {}, around: {}, given: await as2('laidover', () => overGiven(OLD)), unpicked: await as2('nameless', () => unpicked(OLD)), named: await as2('nameless', () => rests(OLD, 'browser')), share: await as2('keyless', () => SHARE(OLD)) };
  for (const k of MARKED) reds4.marks[k] = await as2('unread', () => marked(OLD, k)); for (const k of EVERY) reds4.doubles[k] = await as2('double', () => DOUBLE(OLD, k)); for (const k of WHO) reds4.around[k] = await as2('unsent', () => around(OLD, k));
  ok(MARKED.every((k) => { const r = reds4.marks[k]; return !r.anew && /reload the page/.test(r.said) && r.then === 'g-team'; }), 'RED (`base_needed` is no list that moved, as it was): told to reload, the window stays over the stamp of before, and is refused at every press', reds4.marks);
  ok(EVERY.every((k) => reds4.doubles[k].startsWith('1,')) && WHO.every((k) => reds4.around[k].team.endsWith(' only')) && reds4.around.access.team === 'draft only', 'RED, one each (a second click is a press · a tier and «this group only» held against the reading alone): it is sent, and what the person set back goes without a word', { doubles: reds4.doubles, around: reds4.around });
  ok(reds4.given.left === '' && reds4.given.then === 'cid-bo,g-team' && !reds4.unpicked.says && reds4.named.said.includes('That conversation') && reds4.share.formed && reds4.share.at === 'nowhere', 'RED, one each (a row laid meanwhile wins · a pick that went, and one that has ended, are not named · the keyboard is not given back): Bo is notified though left out, nobody hears whom it is about, and the letters typed next go nowhere', { given: reds4.given, unpicked: reds4.unpicked, named: reds4.named.said, share: reds4.share });
  ok(Object.values(first).every(([a]) => a.window === 'gone'), 'RED (closed first and read then, as they were): the window is gone with its picks', first);
  ok(Object.values(forgets).every(([, b]) => b.writes === 2 && says(b, 'none')), 'RED (what is to be read is forgotten): the next press sends over the stamp of before, and the person\'s own change is said to be somebody else\'s', forgets);
  ok(Object.values(shut).every(([a]) => a.window === 'new'), 'RED (nobody asks whether the window is still open): closed by the person, it opens again', shut);
  ok(Object.values(unsent).every(([, , c]) => c.window === 'new' && c.shows === 'Team' && c.beside === ''), 'RED (held against the reading alone, as it was): Ada ticked again is no change of the person\'s, and goes without a word', unsent);
  ok(Object.values(twice).every(([a]) => a.writes === 2), 'RED (two Saves side by side): the second goes out over the stamp of before', twice);
  over();
}

// ═══ ⑥ automation key «授权给…» ══════════════════════════════════════════════════════════════════════════════════════
console.log('⑥ automation key «授权给…» (vault-automation.js showGrantPicker → the grant\'s use row, as setExcept writes it)');
{
  const st = GS.create({ memory: true });
  const GID = 'ag-00000000000a';
  const seed = () => { st.remove('automation-key-use', GID, 'user'); st.set('automation-key-use', GID, { to: [TEAM], except: [CEE] }, 'user'); };
  const key = () => ({ id: 'ak-00000001', name: 'deploy', grants: [{ id: GID, subject: 'group:g-team', mode: 'always', reach: 'opened', except: [...((st.rowsFor('automation-key-use', GID)[0] || {}).except || [])] }] });
  const data = { subjects: { groups: [{ subject: 'group:g-team', name: 'Team' }], sessions: [['cid-ada', 'Ada'], ['cid-cee', 'Cee']].map(([id, name]) => ({ subject: `session:${id}`, name, groupIds: ['g-team'] })) } };
  // src/server/automation-engine.js setExcept: the grant's use row rewritten with the body's except, the names it gives
  const routes = async (url, method, body) => {
    if (url === `/api/automation/grants/${GID}/except` && method === 'POST') { const n = GM.normRow(st.rowsFor('automation-key-use', GID)[0]); const w = st.set('automation-key-use', GID, { to: n.row.to, except: body.except || [], removeExcept: Array.isArray(body.removeExcept) ? body.removeExcept : [] }, 'user'); return w.ok ? { ok: true } : { ok: false, code: w.code, error: w.error }; }
    if (method !== 'GET') return { ok: true };
    return undefined;
  };
  const open = () => { const P = newPage({ routes }); D.VA.showGrantPicker(key(), data, { refresh: () => { } }); return { P, pk: P.pickers[0], save: () => P.shell.opts.unsaved.save() }; };
  const row = () => st.rowsFor('automation-key-use', GID)[0] || null;
  const said = (P) => { const n = byCls(P.shell && P.shell.body, 'vw-ak-unexcept'); return shown(n) ? textOf(n) : ''; };
  seed();
  { const { P, save } = await open(); await save();
    ok(P.posts.length === 0 && J(exKeys(row())) === J(['conversation:cid-cee']) && !said(P), '(a) CONTROL: an untouched Save writes nothing — the exception kept', { posts: P.posts, row: row() }); }
  seed();
  let dBody = null;
  { const { P, pk, save } = await open(); pk.unexcept('group:g-team' === 'x' ? '' : 'session:cid-cee'); const s = said(P); await save(); dBody = ((P.posts.find((p) => /\/except$/.test(p.url)) || {}).body) || {};
    ok(s === 'Cee will no longer be excluded', '(d) the ✕ on «除了：Cee» is SAID under the picker', s);
    ok(J(dBody.removeExcept) === J(['conversation:cid-cee']) && J(exKeys(row())) === J([]), '(d) …and NAMED (removeExcept) — the Team grant\'s row written', { body: dBody, row: row() }); }
  seed();
  { const before = J(st.rowsFor('automation-key-use', GID)); const P = newPage({ routes }); const { removeExcept, ...forged } = dBody || {}; const r = await P.fetch(`/api/automation/grants/${GID}/except`, { method: 'POST', body: J(forged) });
    ok(r.code === 'except_unnamed' && J(st.rowsFor('automation-key-use', GID)) === before, '(e) that Save with removeExcept stripped is refused except_unnamed — the store as it was', r); }
}

// ═══ ⑦ Task Group outside visibility ═════════════════════════════════════════════════════════════════════════════════
console.log('⑦ Task Group outside visibility (task-groups.js _setVisibility — Closed keeps the 除了; a removal names itself)');
{
  const { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js'));
  const st = GS.create({ memory: true });
  const dataDir = path.join(SCR, 'tg'); fs.mkdirSync(dataDir, { recursive: true });
  const tg = new TaskGroupManager({ dataDir, onChange: () => { }, readUserState: () => ({}), getSetting: () => undefined, isPathShadowed: () => false, grants: st });
  const id = tg.create({ title: 'Team' }).id;
  const vis = () => tg.visibilityOf(id);
  tg.update(id, { externalVisibility: 'visible', externalVisibilityExcept: [CEE] });
  ok(J(vis()) === J({ externalVisibility: 'visible', externalVisibilityExcept: [CEE] }), '(a) CONTROL: Visible, Cee left out');
  tg.update(id, { externalVisibility: null });
  ok(J(vis().externalVisibilityExcept) === J([CEE]), '(b) Closed KEEPS the members left out (an except-only row)', vis());
  tg.update(id, { externalVisibility: 'visible' });
  ok(J(vis()) === J({ externalVisibility: 'visible', externalVisibilityExcept: [CEE] }), '(c) opened again: Cee is still left out', vis());
  let refused = null; try { tg.update(id, { externalVisibilityExcept: [] }); } catch (e) { refused = e; }
  ok(gateOf(refused) && refused.code === 'except_unnamed' && J(vis().externalVisibilityExcept) === J([CEE]), '(e) a change that leaves Cee out UNNAMED is refused except_unnamed (the row as it was)', refused && { code: refused.code, msg: refused.message });
  tg.update(id, { externalVisibilityExcept: [], externalVisibilityRemoveExcept: ['conversation:cid-cee'] });
  ok(J(vis().externalVisibilityExcept) === J([]), '(d) the ✕ named (externalVisibilityRemoveExcept) — written', vis());
  // the detail's live «除了» row (src/lib/task-detail.js, judged): the group is always picked, so the row is always offered and a
  // chip's ✕ IS the shown removal (each change lands at its click); its PATCH names what the ✕ took away
  const TD = fs.readFileSync(path.join(REPO, 'src/lib/task-detail.js'), 'utf8');
  ok(gateOf(/pickToRow\(rows, \[evGroupKey\], keys, \{ held: evHeld \}\)/.test(TD)) && verdictOf(/externalVisibilityRemoveExcept: gone/.test(TD)), 'the detail\'s live 除了 row passes the stored list (held) and names what a ✕ takes away (externalVisibilityRemoveExcept)');
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r2 — 主开发's acceptance of 3f8134f16 (held-except-doors/accept-r1-verdict.json): «AN EXCEPT-ONLY ROW IS A ROW» (it is read,
// drawn, kept and removed by name like any other — hidden, every later Save left it out unnamed and was refused), «A WRITE
// THAT GIVES A MEMBER ITS OWN ENTRY LIFTS THAT MEMBER'S OWN EXCEPTION, BY NAME» (server-side, through the ONE writer — never
// except_conflicts, never a 500), and «A KEPT EXCEPTION RIDES AS IT IS STORED» (never re-resolved, never renamed unnamed).
// The legs below drive the REAL channels engine (a fake adapter, a scratch data dir), the REAL «Grant access…» and machine
// dialogs with the REAL picker (src/lib/principal-picker.js bundled — only utils / i18n / build-version stubbed), and the
// routes' own status functions (their text, as shipped). RED on 3f8134f16 by name.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// THE REAL PICKER: the one doors bundle carries it beside the stub (part 1's `hx-real:`); from here on the dialogs draw it
globalThis.__hx.real = true;
const RD = D;
// the real picker, read off the fake DOM: its main rows, its kept line (r2), its «除了» chips
const kidOf = (n, cls) => (n ? n.children.find((c) => c._cls.includes(cls)) || null : null);
const ppRow = (pp, key) => { const l = kidOf(pp, 'pp-list'); return l ? l.children.find((n) => n.dataset.key === key) || null : null; };
const keptOf = (pp) => { const k = kidOf(pp, 'pp-kept'); if (!shown(k)) return null; const chips = k.children.filter((c) => c._cls.includes('pp-kept-chip')); return { text: textOf(k), names: chips.map((c) => textOf(kidOf(c, 'pp-kept-name'))), x: (key) => kidOf(chips.find((c) => c.dataset.key === key), 'pp-kept-x') }; };
const exChipsOf = (pp) => { const w = kidOf(pp, 'pp-except'); const inner = w && w.all.find((n) => n._cls.includes('pp-except-picker')); return shown(w) && shown(inner) ? inner.all.filter((n) => n._cls.includes('pp-chip')).map((c) => textOf(kidOf(c, 'pp-chip-name'))) : []; };
{ // row B-3bb4: the picker itself, as the scenes' stand-in answers for it: what a Save left out is kept while no Task Group is picked, till its ✕; and while a Save is on its way «除了» takes no key
  const BO = 'agent:cid-bo', TEAM = 'group:g-team', p = D.PP.principalPicker({ items: [{ key: TEAM, kind: 'group', id: 'g-team', name: 'Team' }, ...['ada', 'bo'].map((n) => ({ key: `agent:cid-${n}`, kind: 'agent', id: `cid-${n}`, name: n, groupIds: ['g-team'] }))], multi: true, selected: [TEAM], everyone: { key: 'everyone:*' }, except: { selected: [BO], held: [] } });
  p.setSelected(['agent:cid-ada']); const got = [p.except({ held: [] })], line = () => { const k = kidOf(p.el, 'pp-kept'); return shown(k) && /bo/.test(textOf(k)); }, lines = [line()], keep = (k) => { p.setSelected([TEAM]); p.keep(k); p.setSelected(['agent:cid-ada']); }; keep([BO]); got.push(p.except({ held: [] }), p.except({ held: [], nobody: true })); lines.push(line()); const parts = [kidOf(p.el, 'pp-except'), kidOf(p.el, 'pp-kept')], inert = () => parts.map((n) => !!n.inert); p.setBusy(true); const busy = inert(); p.setBusy(false); const free = inert();
  p.setSelected([TEAM]); const x = kidOf(parts[0].all.find((n) => n._cls.includes('pp-chip') && n.dataset.key === BO), 'pp-chip-x'); x.click(); p.setSelected(['agent:cid-ada']); got.push(p.except({ held: [] })); lines.push(line()); keep([BO]); got.push(p.except({ held: [] }));
  ok(J(got) === J([[], [BO], [BO], [], []]) && J(lines) === J([false, true, false]) && J(busy) === J([true, true]) && J(free) === J([false, false]), 'the picker: Bo, left out in a Save that may stand, is kept while Team is not picked, on the kept line and under «Nobody» too, and goes by the ✕ alone; a Save on its way holds the exceptions with the rest', { got, lines, busy, free });
}
const exChipX = (pp, key) => { const w = kidOf(pp, 'pp-except'); const chip = w && w.all.find((n) => n._cls.includes('pp-chip') && n.dataset.key === key); return kidOf(chip, 'pp-chip-x'); };

// ── THE REAL CHANNELS ENGINE (a fake adapter, no messages): Em (m1) and Mo (m2) in Task Groups G1 / G2, Ex (x1) in none ──
// (CHX / CREC / ENG — the channels engine's modules — are required at the top, while the bundles build)
const ENGINES = [];
const E_LIVE = [{ cid: 'm1', name: 'Em', groups: ['g1'] }, { cid: 'x1', name: 'Ex', groups: [] }, { cid: 'm2', name: 'Mo', groups: ['g2'] }];
const EG1 = { kind: 'group', id: 'g1', name: 'G1' }, EG2 = { kind: 'group', id: 'g2', name: 'G2' }, EM1 = { kind: 'agent', id: 'm1', name: 'Em' };
const LEFT_M1 = [{ kind: 'agent', id: 'm1' }];
const E_APP = { sidebar: { _webuiSessions: [['m1', 'Em'], ['x1', 'Ex'], ['m2', 'Mo']].map(([id, name]) => ({ id: `w-${id}`, backendSessionId: id, name })), _tasks: [{ id: 'g1', title: 'G1' }, { id: 'g2', title: 'G2' }],
  _getSessionTaskGroups: (s) => ({ 'w-m1': [{ id: 'g1', title: 'G1' }], 'w-m2': [{ id: 'g2', title: 'G2' }] }[s.id] || []) } };
let engN = 0;
const filesUnder = (dir, name) => { const out = []; const walk = (d) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, x.name); if (x.isDirectory()) walk(p); else if (x.name === name) out.push(p); } }; walk(dir); return out; };
/** ONE engine for every leg below (the fast tier's sum: a world after the first costs ~3 ms, the first ~20): several accounts
 *  (`ids` — each its own account grain) of one fake kind, each listing the same conversations (`convs`); `at(A, conv)` = the
 *  leg's handle on one account (and one conversation of it). */
async function engWorld({ ids = ['hxe'], convs = ['ops'] } = {}) {
  const KIND = 'hxe';
  const mod = { kind: KIND, caps: { receive: 'poll', history: 'page', pollInterval: { hot: 30, cold: 300, floor: 10 }, listConversations: true, sendAs: ['user'], identityMarking: 'none', identityMarkingWhere: null, identityMarkingText: null, tosRisk: 'none', idempotency: 'key', threading: 'thread-id', editSent: false, readReceipts: false, attachments: 'metadata' },
    create() { return { auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['fake'], why: null }; } },
      async listConversations() { return { conversations: convs.map((id) => CREC.makeConversation({ id, vendorId: id, title: `Room ${id}`, kind: 'group', participants: 'Ada', lastAt: null })), cursor: null, complete: true }; },
      async convCaps() { return { read: 'yes', sendAs: ['user'], why: null, at: Date.now() }; },
      async history() { return { records: [], anchor: null, reachedAnchor: true, complete: true }; },
      async send() { return { ok: true, vendorMessageId: 'x', at: Date.now(), sentAs: 'user' }; }, async reconcile() { return { unknown: true }; } }; } };
  const dataDir = path.join(SCR, `eng-${++engN}`);
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), J({ v: 1, adapters: ids.map((id) => ({ id, kind: KIND, label: `${id} mail`, enabled: true, linkedAt: 1, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: null, scan: null })) }));
  const registry = CHX.createChannelRegistry(); registry.register(mod);
  const todos = [];
  const userTodos = { add(key, it) { const x = { id: `todo-${todos.length + 1}`, status: 'open', sessionKey: key, ...it }; todos.push(x); return x; }, get(id) { return todos.find((x) => x.id === id) || null; }, setStatus() { }, resolveAnswered() { } };
  const e = ENG.create({ dataDir, env: {}, registry, broadcast: () => { }, log: { log() { }, warn() { }, error() { } }, deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() { } }, userTodos, serverSetting: () => undefined, liveSessions: () => E_LIVE, now: () => Date.now() });
  ENGINES.push(e);
  for (const id of ids) await e.pass(id, { force: true });
  const rows = () => { GS.forDir(dataDir).landNow(); const f = filesUnder(dataDir, 'grants.json')[0]; return f ? JSON.parse(fs.readFileSync(f, 'utf8')).rows : []; };
  const rowOf = (door, res) => rows().find((r) => r.door === door && r.resource === res) || null;
  const audit = () => { GS.forDir(dataDir).landNow(); const f = filesUnder(dataDir, 'grants-audit.jsonl')[0]; return f ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };
  const at = (A, OPS = convs[0]) => ({ e, A, OPS, todos, view: () => JSON.parse(J(e.adapterView(e.adapterRecords().adapters.find((r) => r.id === A)))), rowOf, audit, ACCT: { kind: 'account' }, OPSC: { kind: 'conversation', convId: OPS }, RA: `account:${A}`, RC: `conversation:${A}/${OPS}` });
  return { e, at };
}
const EW = await engWorld({ ids: ['hxa', 'hxb', 'hxc', 'hxd'], convs: ['c1', 'c2', 'c3', 'c4'] });
// routes/channels.js's account routes as they hand the engine a body (`exceptOf`: the except list + the names a Save gives)
const exceptOfBody = (b) => ({ ...(b && Object.prototype.hasOwnProperty.call(b, 'except') ? { except: b.except } : {}), ...(b && Array.isArray(b.removeExcept) ? { removeExcept: b.removeExcept } : {}) });
const acctRoutes = (w) => async (url, method, body) => {
  if (url === `/api/channels/adapters/${w.A}/view` && method === 'GET') return { adapter: w.view() };
  if (url === `/api/channels/adapters/${w.A}/access` && method === 'PUT') return w.e.setAccess(w.A, w.ACCT, body.access, { base: body.base, ...exceptOfBody(body) });
  return undefined;
};
const openAcct = async (w) => {
  const P = newPage({ routes: acctRoutes(w) });
  await RD.CF.showGrantAccessDialog(E_APP, { kind: 'account', adapter: { id: w.A } });
  const pp = byCls(P.shell && P.shell.body, 'chan-access-pick');
  return { P, pp, said: () => { const n = byCls(P.shell && P.shell.body, 'chan-access-unexcept'); return shown(n) ? textOf(n) : ''; }, save: async () => { await saved(P, P.shell.opts.unsaved.save()); }, lastPut: () => (P.posts.filter((p) => p.method === 'PUT').slice(-1)[0] || {}).body || null };
};
const exOf = (r) => ((r && r.except) || []).map(pkOf).sort();
const toOf = (r) => ((r && r.to) || []).map(pkOf).sort();

// ═══ ⑧ BLOCKER — the account's last Task Group removed: the kept 除了 is a ROW (read, drawn, saved over, removed by name) ═══
console.log('⑧ r2 BLOCKER: an except-only account row is READ and DRAWN — «Grant access…» saves over it and its ✕ names the removal (the REAL engine + dialog + picker)');
if (RD) {
  const w = EW.at('hxa');
  // 1. the owner grants Task Group G1, Em left out; 2. later, in the same dialog, removes G1 (the held 除了 rides — r1)
  const s1 = await w.e.setAccess(w.A, w.ACCT, [{ principal: EG1, authority: 'draft' }], { except: LEFT_M1 });
  { const d = await openAcct(w); const g = ppRow(d.pp, 'group:g1'); if (g) g.click(); await d.save(); }
  const stored = w.rowOf('channel-reach', w.RA);
  ok(gateOf(s1.ok) && J(toOf(stored)) === J([]) && J(exOf(stored)) === J(['conversation:m1']), '(setup) G1 granted with Em left out, then G1 removed in «Grant access…»: the account\'s reach row is {to: [], except: [Em]} (kept — r1)', { s1, stored });
  const g0 = w.view().accountGrain;
  ok(!!g0 && J(exOf(g0)) === J(['conversation:m1']) && J(g0.access) === J([]), '(a) the account view DRAWS that row: accountGrain is non-null with except [Em] (3f8134f16: null — «nothing here», so the dialog drew no 除了)', g0);
  // 3. the owner re-opens «Grant access…» to grant Ex alone
  let d = await openAcct(w);
  const k0 = keptOf(d.pp);
  ok(!!k0 && J(k0.names) === J(['Em']) && verdictOf(/^Kept from an earlier grant — left out:/.test(k0.text)), '(b) the re-opened dialog SHOWS the kept exception under the picker: «Kept from an earlier grant — left out: Em»', k0 || textOf(d.pp));
  { const x = ppRow(d.pp, 'agent:x1'); if (x) x.click(); }
  await d.save();
  const b3 = d.lastPut();
  const r3 = w.rowOf('channel-reach', w.RA);
  ok(!!b3 && J((b3.except || []).map((p) => p.kind + ':' + (p.key || p.id))) === J(['conversation:m1']) && !d.P.toasts.some((m) => /changed while the dialog was open/.test(m)) && J(toOf(r3)) === J(['conversation:x1']) && J(exOf(r3)) === J(['conversation:m1']), '(c) its Save granting Ex LANDS — the kept 除了 posted as held, never except_unnamed, never the «changed while open» reopen loop', { body: b3, toasts: d.P.toasts, row: r3 });
  // 4. the kept line's ✕ takes Em away: SAID, NAMED, written
  d = await openAcct(w);
  const k1 = keptOf(d.pp);
  const x1 = k1 && k1.x('agent:m1');
  if (x1) x1.click();
  const s4 = d.said();
  const k1b = keptOf(d.pp);
  await d.save();
  const b4 = d.lastPut();
  const r4 = w.rowOf('channel-reach', w.RA);
  ok(!!x1 && s4 === 'Em will no longer be excluded' && !k1b, '(d) the kept line\'s ✕ on Em: the line goes and the dialog SAYS «Em will no longer be excluded»', { kept: k1, said: s4, after: k1b });
  ok(!!b4 && J(b4.removeExcept) === J(['conversation:m1']) && J(exOf(r4)) === J([]) && J(toOf(r4)) === J(['conversation:x1']), '(d) …its Save NAMES the removal (removeExcept [conversation:m1]) and the row is {to: [Ex], except: []}', { body: b4, row: r4 });
  // 5. THE DESIGNED MEANING: the kept 除了 holds again when a Task Group is given — the 除了 row shows it the moment G2 is picked
  const w2 = EW.at('hxb');
  await w2.e.setAccess(w2.A, w2.ACCT, [{ principal: EG1, authority: 'draft' }], { except: LEFT_M1 });
  await w2.e.setAccess(w2.A, w2.ACCT, [], { except: LEFT_M1 });
  const d5 = await openAcct(w2);
  { const g = ppRow(d5.pp, 'group:g2'); if (g) g.click(); }
  const chips5 = exChipsOf(d5.pp), k5 = keptOf(d5.pp);
  await d5.save();
  const r5 = w2.rowOf('channel-reach', w2.RA);
  ok(J(chips5) === J(['Em']) && !k5 && J(toOf(r5)) === J(['group:g2']) && J(exOf(r5)) === J(['conversation:m1']) && GM.admits([r5], { conversationKey: 'm1', groupIds: ['g2'] }).code === 'excepted', '(e) G2 picked: the 除了 row shows «Em» (the kept row, made visible) and the Save keeps it — Em stays out of G2 (the owner\'s exclusion, as designed)', { chips: chips5, kept: k5, row: r5 });
}

// ═══ ⑨ MAJOR — a write that gives a member its OWN entry lifts that member's own (kept) exception BY NAME ═══
console.log('⑨ r2 MAJOR: the writers that give a member its own entry over its kept exception LIFT it by name (one audit line) — never except_conflicts, never a 500');
{
  const liftedIn = (w, door, res) => w.audit().filter((l) => l.door === door && l.resource === res && l.except && Array.isArray(l.except.removed) && l.except.removed.includes('conversation:m1'));
  // (a) the compatibility assignment (PUT …/:convId/assignment) naming Em, over the conversation's kept exception
  const a = EW.at('hxc', 'c1');
  await a.e.setAccess(a.A, a.OPSC, [{ principal: EG1, authority: 'draft' }], { except: LEFT_M1 });
  await a.e.setAccess(a.A, a.OPSC, [], { except: LEFT_M1 });
  const ra = await a.e.setAssignment(a.A, a.OPS, { principal: EM1, authority: 'draft', notify: 'wake', mode: 'all' });
  const rowA = a.rowOf('channel-reach', a.RC);
  ok(gateOf(ra) && gateOf(ra.ok) && J(toOf(rowA)) === J(['conversation:m1']) && J(exOf(rowA)) === J([]) && liftedIn(a, 'channel-reach', a.RC).length === 1, '(a) setAssignment(Em) over Em\'s kept exception LANDS — the exception lifted by name, one audit line naming it (3f8134f16: except_conflicts)', { ra: ra && { ok: ra.ok, code: ra.code, error: ra.error }, row: rowA, audit: liftedIn(a, 'channel-reach', a.RC) });
  // (b) an agent's own `vibespace-channels watch` over a DORMANT exception (G1's notification removed in Notify…)
  const b = EW.at('hxc', 'c2');
  await b.e.setAccess(b.A, b.OPSC, [{ principal: EG1, authority: 'draft' }]);
  await b.e.setWatchers(b.A, b.OPSC, [{ principal: EG1, notify: 'wake', mode: 'all', dailyWakeCap: 5 }], { except: LEFT_M1 });
  await b.e.setWatchers(b.A, b.OPSC, [], { except: LEFT_M1 });
  const mine = await b.e.agentWatch({ kind: 'agent', id: 'm1', name: 'Em', groups: ['g1'], msgLevelFor: () => 'none' }, `${b.A}/${b.OPS}`, {});
  const rowB = b.rowOf('channel-watch', b.RC);
  ok(gateOf(mine) && gateOf(mine.ok) && J(toOf(rowB)) === J(['conversation:m1']) && J(exOf(rowB)) === J([]) && liftedIn(b, 'channel-watch', b.RC).length === 1, '(b) Em\'s own watch over a DORMANT exception (no Task Group / All agents on the row) LANDS, lifting it by name — never «excepted: a Task Group row leaves you out» (no such row exists)', { mine: mine && { ok: mine.ok, code: mine.code, error: mine.error }, row: rowB });
  // control: a LIVE exception (G1 still notified, Em left out) is the owner's — the agent's own watch never lifts it
  const c = EW.at('hxc', 'c3');
  await c.e.setAccess(c.A, c.OPSC, [{ principal: EG1, authority: 'draft' }]);
  await c.e.setWatchers(c.A, c.OPSC, [{ principal: EG1, notify: 'wake', mode: 'all', dailyWakeCap: 5 }], { except: LEFT_M1 });
  const live = await c.e.agentWatch({ kind: 'agent', id: 'm1', name: 'Em', groups: ['g1'], msgLevelFor: () => 'none' }, `${c.A}/${c.OPS}`, {});
  ok(gateOf(live) && !live.ok && live.code === 'excepted' && J(exOf(c.rowOf('channel-watch', c.RC))) === J(['conversation:m1']), '(b) CONTROL: beside a live Task Group row the exception is the owner\'s — the agent\'s own watch is refused «excepted», the row as it was', live);
  // (c) the owner's Approve of Em's wake ask over the dormant exception (the For-you card's Approve)
  const d = EW.at('hxc', 'c4');
  await d.e.setAccess(d.A, d.OPSC, [{ principal: EG1, authority: 'draft' }]);
  await d.e.setWatchers(d.A, d.OPSC, [{ principal: EG1, notify: 'wake', mode: 'all', dailyWakeCap: 5 }], { except: LEFT_M1 });
  await d.e.setWatchers(d.A, d.OPSC, [], { except: LEFT_M1 });
  const ask = await d.e.agentWatch({ kind: 'agent', id: 'm1', name: 'Em', groups: ['g1'], msgLevelFor: () => 'none' }, `${d.A}/${d.OPS}`, { delivery: 'wake', why: 'r2' });
  const reqId = ((d.e.store.index.table('watchRequests') || []).find((r) => r && r.status === 'open') || {}).id;
  const appr = reqId ? await d.e.decideRequest(reqId, true, 'user', { person: true }) : null;
  const rowD = d.rowOf('channel-watch', d.RC);
  ok(gateOf(ask) && ask.ok !== false && !!reqId && gateOf(appr) && gateOf(appr.ok) && J(toOf(rowD)) === J(['conversation:m1']) && J(exOf(rowD)) === J([]) && liftedIn(d, 'channel-watch', d.RC).length === 1, '(c) the owner\'s Approve of Em\'s wake ask LANDS, lifting the kept exception by name (3f8134f16: except_conflicts — the card\'s Approve answered HTTP 500)', { ask, reqId, appr: appr && { ok: appr.ok, code: appr.code, error: appr.error }, row: rowD });
  // (d) THE ROUTES: a forced conflict (a client that sends a member both given and left out) answers 409 by name, never 500
  const RT = fs.readFileSync(path.join(REPO, 'src/routes/channels.js'), 'utf8'), AR = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  const fnText = (src, head) => { const i = src.indexOf(head); if (i < 0) return null; const j = src.indexOf('\n}\n', i); return j < 0 ? null : src.slice(i, j + 2); };
  const g400 = /^const GRAIN_400 = [^\n]*$/m.exec(RT);
  const statusOf = (fn, r) => { const res = { code: 200, status(s) { this.code = s; return this; }, json(b) { this.body = b; return this; }, setHeader() { } }; fn(res, r); return { status: res.code, code: res.body && res.body.code, error: res.body && res.body.error }; };
  const mk = (src, head, pre = '') => { const t = fnText(src, head); if (!t) return null; try { return new Function(`${pre}\n${t}\nreturn ${/function (\w+)/.exec(t)[1]};`)(); } catch { return null; } };
  const answer = mk(RT, 'function answer(res, r) {', g400 ? g400[0] : ''), scopeAnswer = mk(RT, 'function scopeAnswer(res, r) {', g400 ? g400[0] : ''), answer3 = mk(RT, 'function answer3(res, r) {', fnText(RT, 'function answer3Status(r) {') || '');   // B-82c2 the second follow: answer3 reads ONE status table (answer3Status) — evaluated with it
  const ca = /const chanAnswer = \(res, r\) => \{[\s\S]*?\n\};\n/.exec(AR);
  let chanAnswer = null; try { chanAnswer = ca ? new Function(`${ca[0]}\nreturn chanAnswer;`)() : null; } catch { chanAnswer = null; }
  const CONFLICT = { ok: false, code: 'except_conflicts', error: 'conversation:m1 is both given and excepted — a member with its own grant here cannot also be left out of it' };
  const got = { answer: answer && statusOf(answer, CONFLICT), scopeAnswer: scopeAnswer && statusOf(scopeAnswer, CONFLICT), answer3: answer3 && statusOf(answer3, CONFLICT), chanAnswer: chanAnswer && statusOf(chanAnswer, CONFLICT), excepted: chanAnswer && statusOf(chanAnswer, { ok: false, code: 'excepted', error: 'the user left you out' }) };
  ok(verdictOf(['answer', 'scopeAnswer', 'answer3', 'chanAnswer'].every((k) => got[k] && got[k].status === 409 && got[k].code === 'except_conflicts' && /both given and excepted/.test(got[k].error))), '(d) every channel route answers a forced except_conflicts 409 WITH its sentence — the owner\'s grain routes, the P3 verbs (the Approve), the agent\'s CLI routes (3f8134f16: 500)', got);
  ok(gateOf(got.excepted) && got.excepted.status === 403 && got.excepted.code === 'excepted', '(d) …and the agent\'s «excepted» refusal is a 403 by name (it was a 500)', got.excepted);
  const DARK = { ok: false, code: 'grants-unread', error: 'who may use this and who is notified cannot be read now; nothing was written' }, dark = Object.fromEntries(Object.entries({ answer, scopeAnswer, answer3, chanAnswer }).map(([k, fn]) => [k, fn ? statusOf(fn, DARK) : null]));
  ok(Object.values(dark).every((x) => x && x.status === 503 && x.code === 'grants-unread' && x.error === DARK.error), '(d) …and while who may use what cannot be read, each of the four answers 503 by that name (row B-88b4)', dark);
  const NO_ACCESS = { ok: false, code: 'watcher-needs-access', error: 'agent Bo has no access here' }, none = Object.fromEntries(Object.entries({ answer, scopeAnswer, answer3, chanAnswer }).map(([k, fn]) => [k, fn ? statusOf(fn, NO_ACCESS) : null]));
  ok(Object.values(none).every((x) => x && x.status === 400 && x.code === 'watcher-needs-access' && x.error === NO_ACCESS.error), '(d) …and one with no access there is refused 400 by that name at each of the four, the Approve too (row B-88b4; it was a 500)', none);
  // B-574d: which half of a change stands goes on from the door to the page through answers that list their fields by hand: a channel's and a desktop app's
  const DR = fs.readFileSync(path.join(REPO, 'src/routes/desktop-apps.js'), 'utf8'), fail = mk(DR, 'function fail(res, e) {', (/^const D014_STATUS = [\s\S]*?\}\);/m.exec(DR) || [''])[0]);
  const wire = (fn, r) => { const res = { code: 200, status(s) { this.code = s; return this; }, json(b) { this.body = b; return this; } }; fn(res, r); return [res.code, res.body.code, res.body.grantHalf || null, res.body.grantKept || null]; }, err = (code, more = {}) => Object.assign(new Error('x'), { code }, more);
  const on = { chan: wire(scopeAnswer, { ok: false, code: 'not_written', error: 'x', grantHalf: 'taken', grantKept: 'rule' }), app: wire(fail, err('not_written', { grantHalf: 'given' })), back: wire(fail, err('share_taken_back')) };
  ok(J(on.chan.slice(1)) === J(['not_written', 'taken', 'rule']) && J(on.app) === J([503, 'not_written', 'given', null]) && J(on.back) === J([409, 'share_taken_back', null, null]), '(d) …which half of a change stands, and what is there yet, reach the page from a channel\'s door and from a window\'s request; a share taken back meanwhile is a 409, one that is not on the disk a 503', on);
  // (e) a compat unassign keeps the kept row; assigning G2 after it keeps Em out of G2 — and «Grant access…» SHOWS «除了 Em»
  if (RD) {
    const e = EW.at('hxd');
    await e.e.setAccess(e.A, e.ACCT, [{ principal: EG1, authority: 'draft' }], { except: LEFT_M1 });
    const un = await e.e.setScopeAssignment(e.A, { kind: 'account' }, null);
    const as = await e.e.setScopeAssignment(e.A, { kind: 'account' }, { principal: EG2, authority: 'draft', notify: 'wake', mode: 'all' });
    const rowE = e.rowOf('channel-reach', e.RA);
    const dE = await openAcct(e);
    const chipsE = exChipsOf(dE.pp);
    ok(gateOf(un.ok) && gateOf(as.ok) && J(toOf(rowE)) === J(['group:g2']) && J(exOf(rowE)) === J(['conversation:m1']) && J(chipsE) === J(['Em']), '(e) compat unassign ⇒ assign G2: the row is {to: [G2], except: [Em]} (the owner\'s exclusion holds, as designed) and «Grant access…» shows «除了：Em» the moment it opens', { un: un.ok, as: as.ok, row: rowE, chips: chipsE });
  }
}

// ═══ ⑩ MINOR 1 — an exception stored under a pending fork's `webui:<id>` key: kept as stored, named as stored, renamed by name ═══
console.log('⑩ r2 MINOR 1: the machine dialog over an exception stored under a pending fork\'s webui:<id> key (the REAL dialog + picker)');
const forkWorld = (H, seedRow) => {
  const st = GS.create({ memory: true });
  const seed = () => { for (const g of ['use', 'run']) st.remove('exit', `${H}:${g}`, 'user'); st.set('exit', `${H}:use`, seedRow, 'user'); };
  // the hub's sessions (exit-routes' activeSessions): a fork with its own id now (cidF, webui F1), Ada, Cee
  const SESS = new Map([['F1', 'cidF'], ['w-cid-ada', 'cid-ada'], ['w-cid-cee', 'cid-cee']]);
  const sidebar = { _webuiSessions: [['F1', 'cidF', 'Fork'], ['w-cid-ada', 'cid-ada', 'Ada'], ['w-cid-cee', 'cid-cee', 'Cee']].map(([id, cid, name]) => ({ id, backendSessionId: cid, name })), _tasks: [{ id: 'g-team', title: 'Team' }], _getSessionTaskGroups: () => [{ id: 'g-team', title: 'Team' }] };
  const HUB = () => ({ sessions: sidebar._webuiSessions.map((s) => ({ id: s.id, backendSessionId: s.backendSessionId, name: s.name })), groups: [{ id: 'g-team', title: 'Team' }] });
  const accessNow = () => E.exitAccessOf({ exit: { ask: false } }, { use: st.rowsFor('exit', `${H}:use`), run: st.rowsFor('exit', `${H}:run`) });
  // src/server/exit-routes.js PATCH: a LIVE row ({kind:'session'}) resolved to its key (gone ⇒ 410 session-gone), then the
  // fork re-key (E.rekeyForkExcept — r2), then exit-proxy setAccess (patchVerdict → exitRows → the ONE writer)
  const live = (row) => { if (!row || row.kind !== 'session') return row; const k = SESS.get(row.session); if (!k) throw Object.assign(new Error(`"${row.name || row.session}" is not running any more — pick it again when it is`), { code: 'session-gone' }); return { kind: 'conversation', key: k }; };
  const routes = async (url, method, body) => {
    if (url === `/api/hosts/${H}/exit-access` && method === 'GET') { const a = accessNow(); return { machine: { id: H, name: 'Box', online: true }, access: E.exitView(a, { roster: HUB() }), base: E.exitStamp(a), usedBy: { use: [], run: [] }, lastRun: null, audit: [], hub: null }; }
    if (url === `/api/hosts/${H}/exit-access` && method === 'PATCH') {
      const b = { ...body };
      try {
        for (const g of ['use', 'run']) {
          if (!b[g] || typeof b[g] !== 'object') continue;
          if (Array.isArray(b[g].who)) b[g] = { ...b[g], who: b[g].who.map(live) };
          if (Array.isArray(b[g].except)) { const g1 = { ...b[g], except: b[g].except.map(live) }; b[g] = typeof E.rekeyForkExcept === 'function' ? E.rekeyForkExcept(g1, (sid) => SESS.get(sid) || null) : g1; }
        }
      } catch (e) { return { status: 410, error: e.message, code: e.code }; }
      const v = E.patchVerdict(accessNow(), b, { now: 5, by: 'user' });
      if (!v.ok) return { status: 400, error: v.error || v.code, code: v.code };
      const w = st.setMany(E.exitRows(v.access, H, v.removeExcept), 'user');
      return w.ok ? { access: E.exitView(v.access), base: E.exitStamp(v.access) } : { status: 409, error: w.error, code: w.code };
    }
    return undefined;
  };
  const open = async () => { const P = newPage({ routes }); globalThis.fetch = async (url, o = {}) => { const r = await PAGE.cur.fetch(String(url), { ...o, method: o.method || 'GET' }); const status = r && r.status ? r.status : 200; return { ok: status < 400, status, json: async () => r }; }; await RD.EX.openExitAccessDialog({ sidebar }, { hostId: H, name: 'Box' }); const pp = P.shell.body.all.find((n) => n._cls.includes('pp') && n.parentElement && n.parentElement._cls.includes('exit-access-picker')); const btn = byCls(P.shell && P.shell.body, 'exit-access-save'); return { P, pp, save: async () => { try { await btn.click(); } catch (e) { P.threw = String((e && e.message) || e); } await settledOf(P); }, said: () => { const n = byCls(P.shell.body, 'exit-access-unexcept'); return shown(n) ? textOf(n) : ''; }, refused: () => textOf(byCls(P.shell.body, 'exit-access-refuse')), lastPatch: () => (P.posts.filter((p) => p.method === 'PATCH').slice(-1)[0] || {}).body || null }; };
  const radio = (P, grant, m) => P.shell.body.all.find((n) => n.tagName === 'INPUT' && n.name === `exit-${grant}-mode` && n.value === m);
  return { st, seed, SESS, sidebar, open, radio, row: () => st.rowsFor('exit', `${H}:use`)[0] || null };
};
{
  const FORK_X = { kind: 'conversation', key: 'webui:F1' };
  // PURE: the stored row drawn over the live roster — the fork's live row, its STORED key kept beside it
  const pick = PM.rowToPick({ to: [TEAM], except: [FORK_X] }, [{ key: 'agent:cidF', kind: 'agent', id: 'cidF', name: 'Fork', webuiId: 'F1', groupIds: ['g-team'], groupNames: ['Team'] }], {});
  ok(J(pick.except) === J(['agent:cidF']) && !!pick.storedKey && pick.storedKey['agent:cidF'] === 'conversation:webui:F1', '(a) PURE rowToPick: the fork\'s exception is drawn as its live row (agent:cidF) and carries the key it is STORED under (storedKey → conversation:webui:F1)', pick);
  ok(typeof E.rekeyForkExcept === 'function' && J(E.rekeyForkExcept({ mode: 'only', except: [FORK_X, CEE] }, (sid) => (sid === 'F1' ? 'cidF' : null))) === J({ mode: 'only', except: [{ kind: 'conversation', key: 'cidF' }, CEE], removeExcept: ['conversation:webui:F1'] }) && gateOf(E.rekeyForkExcept) && J(E.rekeyForkExcept({ mode: 'only', except: [FORK_X] }, () => 'webui:F1')) === J({ mode: 'only', except: [FORK_X] }), '(a) PURE E.rekeyForkExcept: a fork that has its own id now ⇒ its exception RENAMED by name (the old key in removeExcept); still pending ⇒ as it is', null);
  if (RD) {
    const fw = forkWorld('h-fork', { to: [TEAM], except: [FORK_X] });
    fw.seed();
    { const d = await fw.open(); await d.save(); const b = d.lastPatch() || {};
      ok(!d.threw && J(((b.use || {}).except || [])) === J([FORK_X]) && J(exKeys(fw.row())) === J(['conversation:cidF']) && !d.refused(), '(b) an untouched Save sends the fork\'s exception AS STORED and the route renames it to the fork\'s own id — it LANDS (3f8134f16: the dialog re-resolved it to conversation:cidF, left webui:F1 unnamed ⇒ except_unnamed, the whole dialog stuck)', { threw: d.threw, body: b, row: fw.row(), refused: d.refused() }); }
    fw.seed();
    { const d = await fw.open(); const x = exChipX(d.pp, 'agent:cidF'); if (x) x.click(); const s = d.said(); await d.save(); const b = d.lastPatch() || {};
      ok(!!x && s === 'Fork will no longer be excluded' && J((b.use || {}).removeExcept) === J(['conversation:webui:F1']) && J(exKeys(fw.row())) === J([]), '(c) the owner\'s ✕ on «除了：Fork» is SAID and NAMED by the key it is stored under (removeExcept [conversation:webui:F1]) — written', { x: !!x, said: s, body: b, row: fw.row(), refused: d.refused() }); }
  }
}

// ═══ ⑪ MINOR 2 — under «Nobody» a kept exception rides as stored: one whose conversation stopped meanwhile never refuses the Save ═══
console.log('⑪ r2 MINOR 2: «Nobody» sends the list\'s kept exceptions as STORED — a conversation that stopped while the dialog was open is no 410');
if (RD) {
  const fw = forkWorld('h-nobody', { to: [TEAM], except: [CEE] });
  fw.seed();
  const d = await fw.open();
  // Cee ends while the dialog is open (the hub's session gone, the sidebar's row gone)
  fw.SESS.delete('w-cid-cee');
  fw.sidebar._webuiSessions = fw.sidebar._webuiSessions.filter((s) => s.id !== 'w-cid-cee');
  const r = fw.radio(d.P, 'use', 'nobody'); if (r) { r.checked = true; r.onchange(); }
  await d.save();
  const b = d.lastPatch() || {};
  ok(!!r && !d.threw && (b.use || {}).mode === 'nobody' && J(((b.use || {}).except || [])) === J([CEE]) && J(exKeys(fw.row())) === J(['conversation:cid-cee']) && J(toOf(fw.row())) === J([]) && !d.refused(), '(a) Nobody + Cee ended meanwhile: the Save sends Cee\'s exception as stored ({kind:conversation, key}) and LANDS (3f8134f16: sent as a live session ⇒ 410 «"Cee" is not running any more», a conversation the owner cannot see under Nobody)', { threw: d.threw, body: b, row: fw.row(), refused: d.refused() });
}
for (const e of ENGINES) { try { e.stop(); } catch { } }

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r3 — 主开发's acceptance of d4418c363 (held-except-doors/accept-r2-verdict.json): THE KEPT LINE NEVER LIES. A door whose
// model keeps no except-only row (the automation key) draws no kept line and SAYS the exceptions its Save deletes; a kept
// line's ✕ is the dialog's state (the vault door saved the ✕-ed one again); a kept exception rides AS STORED in every door
// (the browser door re-resolved a running one as a live session ⇒ 410 once it stopped). The REAL dialogs + the REAL picker.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const ppOf = (root) => findDeep(root, (n) => n._cls.includes('pp') && n._cls.includes('pp-multi') && !n._cls.includes('pp-except-picker'));

// ═══ ⑫ MAJOR — the automation key «授权给…»: no kept line over a delete; the Save SAYS what it takes away ═══
console.log('⑫ r3 MAJOR: automation key «授权给…» — Team un-picked: no kept line (its grant is deleted with its 除了), the dialog SAYS «Cee will no longer be excluded»');
{
  const st = GS.create({ memory: true });
  const GT = 'ag-0000000000t1', GA = 'ag-0000000000a1', KID = 'ak-00000002';
  const seed = () => { for (const g of [GT, GA]) st.remove('automation-key-use', g, 'user'); st.set('automation-key-use', GT, { to: [TEAM], except: [CEE] }, 'user'); st.set('automation-key-use', GA, { to: [ADA] }, 'user'); };
  const key = () => ({ id: KID, name: 'deploy', grants: [GT, GA].filter((g) => st.rowsFor('automation-key-use', g).length).map((g) => ({ id: g, subject: g === GT ? 'group:g-team' : 'session:cid-ada', mode: 'always', reach: 'opened', except: [...((st.rowsFor('automation-key-use', g)[0] || {}).except || [])] })) });
  const data = { subjects: { groups: [{ subject: 'group:g-team', name: 'Team' }], sessions: [['cid-ada', 'Ada'], ['cid-cee', 'Cee']].map(([id, name]) => ({ subject: `session:${id}`, name, groupIds: ['g-team'] })) } };
  // src/server/automation-engine.js: DELETE a grant ⇒ dropRows (its exceptions NAMED — the engine's own road); POST /except
  const routes = async (url, method, body) => {
    const del = /^\/api\/automation\/grants\/([^/]+)$/.exec(url);
    if (del && method === 'DELETE') { const g = del[1]; const held = (st.rowsFor('automation-key-use', g)[0] || {}).except || []; const w = st.set('automation-key-use', g, { to: [], except: [], removeExcept: held }, 'user'); return w.ok ? { ok: true } : { ok: false, code: w.code, error: w.error }; }
    const ex = /^\/api\/automation\/grants\/([^/]+)\/except$/.exec(url);
    if (ex && method === 'POST') { const n = GM.normRow(st.rowsFor('automation-key-use', ex[1])[0]); const w = st.set('automation-key-use', ex[1], { to: n.row.to, except: body.except || [], removeExcept: Array.isArray(body.removeExcept) ? body.removeExcept : [] }, 'user'); return w.ok ? { ok: true } : { ok: false, code: w.code, error: w.error }; }
    if (method !== 'GET') return { ok: true };
    return undefined;
  };
  const open = () => { const P = newPage({ routes }); D.VA.showGrantPicker(key(), data, { refresh: () => { } }); const pp = ppOf(P.shell && P.shell.body); return { P, pp, said: () => { const n = byCls(P.shell.body, 'vw-ak-unexcept'); return shown(n) ? textOf(n) : ''; }, save: async () => { await saved(P, P.shell.opts.unsaved.save()); } }; };
  seed();
  { const { P, pp, said, save } = open();
    const g = ppRow(pp, 'group:g-team'); if (g) g.click();
    const k = keptOf(pp), s = said();
    ok(!!g && !k, '(a) Team un-picked, Ada kept: NO kept line — this door\'s exceptions live on the group grant the Save deletes (d4418c363 drew «Kept from an earlier grant — left out: Cee · They stay…» over the delete)', { kept: k });
    ok(s === 'Cee will no longer be excluded', '(b) …the dialog SAYS before Save: «Cee will no longer be excluded»', s);
    await save();
    const reqs = P.posts.map((x) => `${x.method} ${x.url}`);
    ok(J(reqs) === J([`DELETE /api/automation/grants/${GT}`]) && !st.rowsFor('automation-key-use', GT).length && J(exKeys(st.rowsFor('automation-key-use', GA)[0])) === J([]) && verdictOf(P.toasts.includes('Saved')), '(c) …the Save deletes Team\'s grant — its exception named by the engine (dropRows) — and nothing else; what was said happened', { reqs, toasts: P.toasts, rows: [GT, GA].map((x) => st.rowsFor('automation-key-use', x)) }); }
  seed();
  { const { P, pp, save } = open();
    const x = exChipX(pp, 'session:cid-cee'); if (x) x.click();
    await save();
    const b = (P.posts.find((q) => q.url.endsWith('/except')) || {}).body || {};
    ok(!!x && J(b.removeExcept) === J(['conversation:cid-cee']) && J(exKeys(st.rowsFor('automation-key-use', GT)[0])) === J([]) && J(toOf(st.rowsFor('automation-key-use', GT)[0])) === J(['group:g-team']), '(d) CONTROL — the ✕ road: Team kept, «除了：Cee» ✕ ⇒ the grant\'s 除了 dropped BY NAME (removeExcept), Team\'s grant kept', { x: !!x, body: b }); }
}

// ═══ ⑬ MINOR 1 — the vault «Who may use»: the kept line's ✕ is the dialog's state ═══
console.log('⑬ r3 MINOR 1: vault «Who may use» — the kept line\'s ✕ is SAID in the preview and NAMED on the wire (the REAL dialog + picker)');
{
  const ENTRY = 'local:api-key#password';
  const VU_APP = { sidebar: { _webuiSessions: [['cid-ada', 'Ada'], ['cid-cee', 'Cee']].map(([id, name]) => ({ id: `w-${id}`, backendSessionId: id, name })), _tasks: [{ id: 'g-team', title: 'Team' }], _getSessionTaskGroups: () => [{ id: 'g-team', title: 'Team' }] } };
  const member = { kind: 'conversation', key: 'cid-ada', principal: 'conversation:cid-ada', name: 'Ada', hosts: ['api.example.com'], scopes: [{ kind: 'host', host: 'api.example.com' }] };
  const row = { id: ENTRY, label: 'API key', run: { use: { to: [member], except: [{ ...CEE, principal: 'conversation:cid-cee', name: 'Cee' }], entryHosts: [] } } };
  const routes = async (url, method, body) => (url === '/api/vault/use-grants' && method === 'POST' ? { ok: true, use: { to: body.to, except: body.except } } : method !== 'GET' ? { ok: true } : undefined);
  const P = newPage({ routes });
  D.VU.showUseGrantDialog(row, { app: VU_APP, refresh: () => { } });
  const pp = ppOf(P.shell && P.shell.body);
  const k0 = keptOf(pp);
  const x = k0 && k0.x('agent:cid-cee'); if (x) x.click();
  const gone = P.shell.body.all.filter((n) => n._cls.includes('vw-use-except-gone')).map(textOf);
  await saved(P, P.shell.opts.unsaved.save());
  const b = (P.posts.find((q) => q.url === '/api/vault/use-grants') || {}).body || {};
  ok(!!k0 && J(k0.names) === J(['Cee']), '(a) Ada kept, Cee left out from an earlier grant: the kept line draws «Cee»', k0);
  ok(!!x && J(gone) === J(['Cee will no longer be excluded']), '(b) its ✕ ⇒ the preview SAYS «Cee will no longer be excluded» (d4418c363: nothing — pickToRow put the held one back)', { gone });
  ok(J(b.except || null) === J([]) && J(b.removeExcept) === J(['conversation:cid-cee']), '(c) …and the Save NAMES it: except [] + removeExcept [conversation:cid-cee] (d4418c363: except [Cee] again, no removeExcept)', b);
}

// ═══ ⑭ MINOR 2 — the browser «Who can use it»: a kept exception rides AS STORED, a running one too ═══
console.log('⑭ r3 MINOR 2: browser «Who can use it» — a kept exception whose conversation runs is sent by its STORED key; it stopping before Save is no 410');
{
  const view = { use: { mode: 'only', who: [{ kind: 'session', key: 'cid:cid-ada', conversationId: 'cid-ada', live: true, name: 'Ada' }], except: [{ kind: 'session', key: 'cid:cid-cee', conversationId: 'cid-cee', live: true, name: 'Cee' }] } };
  const sessions = [['cid-ada', 'Ada'], ['cid-cee', 'Cee']].map(([id, name]) => ({ id: `w-${id}`, backendSessionId: id, name }));
  const model = D.WM.pickerRows(view, { sessions });
  const sent = D.WM.draftExcept(model.exceptSelected, model);
  ok(J(model.exceptSelected) === J(['session:w-cid-cee']) && J(sent) === J([{ kind: 'session', key: 'cid:cid-cee' }]), '(a) PURE: a held exception whose conversation runs is drawn as its live row and sent AS STORED ({kind:session, key}) — never {kind:session, session} (d4418c363: a live pick the route re-resolves)', { selected: model.exceptSelected, sent });
  // the door: «only Ada», Cee left out and running; Cee stops before Save — the route resolves a LIVE pick (session-gone 410) as
  // src/routes/browser.js resolveExceptRows does, and passes a stored key through
  const PID = 'bp-0000a003', DOOR = 'browser-profile';
  const st = GS.create({ memory: true });
  st.set(DOOR, PID, { to: [ADA], except: [CEE] }, 'user');
  const SESS = new Set(['w-cid-ada', 'w-cid-cee']);
  const app = { sidebar: { _webuiSessions: sessions.map((s) => ({ ...s })), _tasks: [{ id: 'g-team', title: 'Team' }], _getSessionTaskGroups: () => [], getCustomName: () => '', _allSessions: [{ sessionId: 'cid-ada', name: 'Ada' }, { sessionId: 'cid-cee', name: 'Cee' }] } };
  const prof = () => ({ id: PID, label: 'Work', grantUse: B.useOfRows(st.rowsFor(DOOR, PID), { browserKeyOf: () => null }) });
  const routes = async (url, method, body) => {
    if (url === `/api/browser/profiles/${PID}/use`) { const p = prof(); const use = B.useDigestOf(p); return { profile: { id: p.id, label: p.label, legacy: false }, use: { ...use, except: (use.except || []).map((w) => (w.conversationId && SESS.has(`w-${w.conversationId}`) ? { ...w, live: true, name: w.conversationId === 'cid-cee' ? 'Cee' : 'Ada' } : w)) }, base: B.useStamp(p), usedBy: [], createdBy: null }; }
    if (url === `/api/browser/profiles/${PID}` && method === 'PATCH') {
      const ex = [];
      for (const r of (body.use && body.use.except) || []) {
        if (r.kind === 'session' && r.session !== undefined) { if (!SESS.has(r.session)) return { status: 410, error: 'that conversation is not running any more — pick it again from the list', code: 'session-gone' }; ex.push({ kind: 'session', key: `cid:${String(r.session).replace(/^w-/, '')}` }); }
        else ex.push(r);
      }
      const use = { ...body.use, except: ex };
      const p = prof();
      const sv = B.useShapeVerdict(use); if (!sv.ok) return { error: sv.error, code: sv.code };
      const v = B.usePatchVerdict({ profile: p, use, knownTask: (tid) => tid === 'g-team', knownKey: () => false, conversationOf: () => null }); if (!v.ok) return { error: v.error, code: v.code };
      const w = st.set(DOOR, PID, { to: v.row.to, except: v.row.except, removeExcept: Array.isArray(body.removeExcept) ? body.removeExcept : [] }, 'user');
      return w.ok ? { ok: true, profile: { id: PID, label: 'Work' }, detached: [] } : { error: w.error, code: w.code };
    }
    return undefined;
  };
  const P = newPage({ routes });
  const h = await D.BW.openWhoDialog(app, PID, {});
  SESS.delete('w-cid-cee');   // Cee's conversation stops while the dialog is open
  let threw = null; try { await h.save(); } catch (e) { threw = String((e && e.message) || e); }
  await settledOf(P);
  const b = (P.posts[0] || {}).body || {};
  const r0 = st.rowsFor(DOOR, PID)[0] || null;
  ok(!threw && J(((b.use || {}).except) || []) === J([{ kind: 'session', key: 'cid:cid-cee' }]) && J(exKeys(r0)) === J(['conversation:cid-cee']) && !P.toasts.some((m) => /not running any more/.test(m)), '(b) the door: an untouched Save while Cee stopped sends Cee\'s exception AS STORED and LANDS — no 410 «pick it again from the list» (d4418c363: refused)', { threw, body: b, row: r0, toasts: P.toasts });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r4 — 主开发's acceptance of fb98bebee (held-except-doors/accept-r3-verdict.json): the machine dialog's «Nobody» keeps, shows
// and lets the person take away a kept 除了 (never writes back what was ✕-ed); the browser door's kept exceptions ride by the
// keys captured at OPEN (a stop broadcast re-draws, never drops); the automation key's exceptions are PER GRANT (an untouched
// Save narrows nothing). (The writer's REPAIR of an unreadable row is test-grants-store ⑨.) RED on fb98bebee by name.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

// ═══ ⑮ MINOR 1 — the machine dialog under «Nobody»: the kept line is drawn there, and its ✕ is honoured ═══
console.log('⑮ r4 MINOR 1: the machine dialog — «Nobody» shows the kept 除了 and honours its ✕ (said, named, never written back)');
{
  const fw = forkWorld('h-nobody2', { to: [ADA], except: [CEE] });
  fw.seed();
  const d = await fw.open();
  const k0 = keptOf(d.pp);
  const x = k0 && k0.x('agent:cid-cee'); if (x) x.click();
  const s0 = d.said();
  const r = fw.radio(d.P, 'use', 'nobody'); if (r) { r.checked = true; r.onchange(); }
  const s1 = d.said();
  await d.save();
  const b = d.lastPatch() || {};
  ok(!!x && s0 === 'Cee will no longer be excluded' && s1 === 'Cee will no longer be excluded', '(a) the kept line\'s ✕ on Cee is SAID — and still said once the list is switched to Nobody', { kept: k0, s0, s1 });
  ok(!!r && (b.use || {}).mode === 'nobody' && J((b.use || {}).except || []) === J([]) && J((b.use || {}).removeExcept) === J(['conversation:cid-cee']) && J(exKeys(fw.row())) === J([]), '(b) …Save under Nobody sends except [] + removeExcept [Cee] — the ✕ honoured (fb98bebee: wrote Cee back as stored)', { body: b.use, row: fw.row() });
  fw.seed();
  const d2 = await fw.open();
  const r2 = fw.radio(d2.P, 'use', 'nobody'); if (r2) { r2.checked = true; r2.onchange(); }
  const k2 = keptOf(d2.pp);
  const seenUp = (n) => { for (let p = n; p; p = p.parentElement) if ((p.style && p.style.display === 'none') || p.hidden) return false; return !!n; };
  const keptNode = kidOf(d2.pp, 'pp-kept');
  ok(!!r2 && !!k2 && J(k2.names) === J(['Cee']) && verdictOf(seenUp(keptNode)), '(c) under Nobody the list\'s kept 除了 is DRAWN and SEEN («Kept from an earlier grant — left out: Cee ✕», nothing above it hidden) — never invisible (fb98bebee: the picker\'s wrap hidden under Nobody)', { k2, seen: seenUp(keptNode) });
}

// ═══ ⑯ MINOR 2 — the browser door: a stop broadcast between open and Save never drops a kept exception ═══
console.log('⑯ r4 MINOR 2: browser «Who can use it» — a conversation stopping while the dialog is open re-draws the model; the kept exception rides by the key captured at open');
{
  const PID = 'bp-0000a004', DOOR = 'browser-profile';
  const st = GS.create({ memory: true });
  st.set(DOOR, PID, { to: [ADA], except: [CEE] }, 'user');
  const SESS = new Set(['w-cid-ada', 'w-cid-cee']);
  const listeners = [];
  const sessions = [['cid-ada', 'Ada'], ['cid-cee', 'Cee']].map(([id, name]) => ({ id: `w-${id}`, backendSessionId: id, name }));
  const app = { ws: { onGlobal: (fn) => listeners.push(fn), offGlobal: () => { } }, sidebar: { _webuiSessions: sessions.map((s) => ({ ...s })), _tasks: [{ id: 'g-team', title: 'Team' }], _getSessionTaskGroups: () => [], getCustomName: () => '', _allSessions: [{ sessionId: 'cid-ada', name: 'Ada' }, { sessionId: 'cid-cee', name: 'Cee' }] } };
  const prof = () => ({ id: PID, label: 'Work', grantUse: B.useOfRows(st.rowsFor(DOOR, PID), { browserKeyOf: () => null }) });
  const routes = async (url, method, body) => {
    if (url === `/api/browser/profiles/${PID}/use`) { const p = prof(); const use = B.useDigestOf(p); return { profile: { id: p.id, label: p.label, legacy: false }, use: { ...use, except: (use.except || []).map((w) => (w.conversationId && SESS.has(`w-${w.conversationId}`) ? { ...w, live: true, name: 'Cee' } : w)) }, base: B.useStamp(p), usedBy: [], createdBy: null }; }
    if (url === `/api/browser/profiles/${PID}` && method === 'PATCH') {
      const ex = [];
      for (const r of (body.use && body.use.except) || []) {
        if (r.kind === 'session' && r.session !== undefined) { if (!SESS.has(r.session)) return { status: 410, error: 'that conversation is not running any more — pick it again from the list', code: 'session-gone' }; ex.push({ kind: 'session', key: `cid:${String(r.session).replace(/^w-/, '')}` }); }
        else ex.push(r);
      }
      const use = { ...body.use, except: ex };
      const p = prof();
      const v = B.usePatchVerdict({ profile: p, use, knownTask: (tid) => tid === 'g-team', knownKey: () => false, conversationOf: () => null }); if (!v.ok) return { error: v.error, code: v.code };
      const w = st.set(DOOR, PID, { to: v.row.to, except: v.row.except, removeExcept: Array.isArray(body.removeExcept) ? body.removeExcept : [] }, 'user');
      return w.ok ? { ok: true, profile: { id: PID, label: 'Work' }, detached: [] } : { error: w.error, code: w.code };
    }
    return undefined;
  };
  const P = newPage({ routes });
  const h = await D.BW.openWhoDialog(app, PID, {});
  // Cee's conversation STOPS: server.js broadcasts the new active list, the picker re-reads its rows (the model is rebuilt)
  SESS.delete('w-cid-cee');
  app.sidebar._webuiSessions = app.sidebar._webuiSessions.filter((s) => s.id !== 'w-cid-cee');
  for (const fn of listeners) fn({ type: 'active-sessions' });
  await tick(); await tick();
  let threw = null; try { await h.save(); } catch (e) { threw = String((e && e.message) || e); }
  await settledOf(P);
  const b = (P.posts[0] || {}).body || {};
  const r0 = st.rowsFor(DOOR, PID)[0] || null;
  ok(listeners.length > 0 && !threw && J(((b.use || {}).except) || []) === J([{ kind: 'session', key: 'cid:cid-cee' }]) && J(exKeys(r0)) === J(['conversation:cid-cee']) && !P.toasts.some((m) => /changed while the dialog was open|not running any more/.test(m)), '(a) the stop broadcast between open and an untouched Save: the body carries Cee\'s STORED key, the Save lands, Cee still excepted (fb98bebee: the re-drawn model dropped it ⇒ except_unnamed, «This grant changed…»)', { listeners: listeners.length, threw, body: b.use, row: r0, toasts: P.toasts });
}

// ═══ ⑰ MINOR 3 — the automation key: the exceptions are PER GRANT; an untouched Save narrows nothing ═══
console.log('⑰ r4 MINOR 3: automation key «授权给…» — G1 (除了 Cee) + G2 (none, Cee its member): an untouched Save posts NOTHING; the dialog says whose 除了 it is');
{
  const st = GS.create({ memory: true });
  const G1 = 'ag-0000000000g1', G2 = 'ag-0000000000g2', G3S = 'group:g-ops', KID = 'ak-00000003';
  const OPS = { kind: 'group', id: 'g-two' };
  st.set('automation-key-use', G1, { to: [TEAM], except: [CEE] }, 'user');
  st.set('automation-key-use', G2, { to: [OPS] }, 'user');
  const key = () => ({ id: KID, name: 'deploy', grants: [[G1, 'group:g-team'], [G2, 'group:g-two']].map(([g, subject]) => ({ id: g, subject, mode: 'always', reach: 'opened', except: [...((st.rowsFor('automation-key-use', g)[0] || {}).except || [])] })) });
  const data = { subjects: { groups: [{ subject: 'group:g-team', name: 'Team' }, { subject: 'group:g-two', name: 'Two' }, { subject: G3S, name: 'Ops' }], sessions: [['cid-ada', 'Ada', ['g-team']], ['cid-cee', 'Cee', ['g-team', 'g-two']]].map(([id, name, groupIds]) => ({ subject: `session:${id}`, name, groupIds })) } };
  const routes = async (url, method, body) => (method !== 'GET' ? { ok: true, ...(url.endsWith('/grants') ? { added: body.subjects.map((subject) => ({ subject })) } : {}) } : undefined);   // (row B-acf4: the page reads which of them the hub made)
  const open = () => { const P = newPage({ routes }); D.VA.showGrantPicker(key(), data, { refresh: () => { } }); return { P, pp: ppOf(P.shell && P.shell.body), save: async () => { await saved(P, P.shell.opts.unsaved.save()); } }; };
  { const { P, save } = open();
    const note = byCls(P.shell.body, 'vw-ak-except-of');
    const said = shown(note) ? textOf(note) : '';
    await save();
    ok(said === 'Cee is left out of Team only', '(a) the dialog SAYS whose 除了 it is: «Cee is left out of Team only» (the row draws both grants\' exceptions together)', said);
    ok(!P.posts.some((q) => /\/except$/.test(q.url)), '(b) an UNTOUCHED Save posts no «除了» at all — Two\'s grant is not narrowed to leave Cee out (fb98bebee: posted Two\'s except [Cee], «Saved»)', P.posts.map((q) => `${q.method} ${q.url} ${J(q.body)}`)); }
  { const { P, pp, save } = open();
    const g3 = ppRow(pp, G3S); if (g3) g3.click();
    await save();
    const add = P.posts.find((q) => /\/keys\/[^/]+\/grants$/.test(q.url));
    ok(!!g3 && !!add && J(add.body.subjects) === J([G3S]) && J((add.body.except || []).map((x) => x.key)) === J(['cid-cee']) && !P.posts.some((q) => /\/except$/.test(q.url)) && J(P.toasts) === J(['Saved']), '(c) adding Ops: its grant takes the «除了» SHOWN (r5 — what the person sees is what is saved; r4 posted except []), and no other grant is written', P.posts.map((q) => `${q.method} ${q.url} ${J(q.body)}`)); }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r5 — 主开发's acceptance of 6f68c1a1d (held-except-doors/accept-r4-verdict.json): the automation key — WHAT THE PERSON SEES
// IS WHAT IS SAVED. A grant this Save adds takes every «除了» chip shown (r4 posted it with none: Cee granted under «除了：Cee»);
// the per-grant line counts the grants it adds; a held exception whose last carrier is un-picked is SAID before the Save.
// (The repair audit's exact `dropped`: test-grants-store ⑨.) The REAL dialog + the REAL picker; RED on 6f68c1a1d by name.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
console.log('⑱ r5 MAJOR: automation key «授权给…» — a grant the Save ADDS takes the 除了 shown; the line counts it; a last carrier un-picked is said');
{
  const GT = 'ag-00000000r5t1', GW = 'ag-00000000r5w2', KID = 'ak-00000005';
  const TWO = { kind: 'group', id: 'g-two' };
  const data = { subjects: { groups: [{ subject: 'group:g-team', name: 'Team' }, { subject: 'group:g-two', name: 'Two' }, { subject: 'group:g-ops', name: 'Ops' }], sessions: [['cid-ada', 'Ada', ['g-team']], ['cid-cee', 'Cee', ['g-team', 'g-two']]].map(([id, name, groupIds]) => ({ subject: `session:${id}`, name, groupIds })) } };
  const keyOf = (grants) => ({ id: KID, name: 'deploy', grants: grants.map(([id, subject, except]) => ({ id, subject, mode: 'always', reach: 'opened', except })) });
  const routes = async (url, method, body) => (method !== 'GET' ? { ok: true, ...(url.endsWith('/grants') ? { added: body.subjects.map((subject) => ({ subject })) } : {}) } : undefined);
  const open = (k) => { const P = newPage({ routes }); D.VA.showGrantPicker(k, data, { refresh: () => { } }); const pp = ppOf(P.shell && P.shell.body); const line = (cls) => { const n = byCls(P.shell.body, cls); return shown(n) ? textOf(n) : ''; }; return { P, pp, said: () => line('vw-ak-unexcept'), only: () => line('vw-ak-except-of'), save: async () => { await saved(P, P.shell.opts.unsaved.save()); } }; };
  const reqs = (P) => P.posts.map((q) => `${q.method} ${q.url.replace(/^\/api\/automation/, '')} ${J(q.body)}`);
  const exOf = (q) => ((q && q.body && q.body.except) || []).map((x) => `${x.kind}:${x.key || x.id}`);
  // (a) Team (除了 Cee) — All agents picked: the new grant takes «除了：Cee» as shown
  { const { P, pp, only, save } = open(keyOf([[GT, 'group:g-team', [CEE]]]));
    const all = ppRow(pp, 'everyone:*'); if (all) all.click();
    const chips = exChipsOf(pp), line = only();
    await save();
    const add = P.posts.find((q) => /\/keys\/[^/]+\/grants$/.test(q.url));
    ok(!!all && J(chips) === J(['Cee']) && !line && !!add && J(add.body.subjects) === J(['everyone:*']) && J(exOf(add)) === J(['conversation:cid-cee']) && !P.posts.some((q) => /\/except$/.test(q.url)), '(a) Team (除了 Cee) + All agents picked: «除了：Cee» shown ⇒ the new All agents grant is posted WITH except [Cee] (6f68c1a1d: except [] — Cee granted under «除了：Cee»)', { chips, line, reqs: reqs(P) }); }
  // (b) Team (除了 Cee) + Two (none, Cee its member) — Team un-picked: the exception's LAST carrier goes ⇒ said before the Save
  { const { P, pp, said, only, save } = open(keyOf([[GT, 'group:g-team', [CEE]], [GW, 'group:g-two', []]]));
    const line0 = only();
    const g = ppRow(pp, 'group:g-team'); if (g) g.click();
    const s = said();
    await save();
    ok(line0 === 'Cee is left out of Team only', '(b) setup: «Cee is left out of Team only» (Two carries none)', line0);
    ok(!!g && s === 'Cee will no longer be excluded' && J(reqs(P).map((x) => x.split(' ').slice(0, 2).join(' '))) === J([`DELETE /grants/${GT}`]), '(b) Team — the last grant carrying Cee — un-picked: the dialog SAYS «Cee will no longer be excluded» before the Save; the Save deletes Team only (6f68c1a1d: nothing said)', { said: s, reqs: reqs(P) }); }
  // (c) Team (除了 Cee) + Two (none) — Ops ADDED: it takes «除了：Cee» as shown, and the line counts it
  { const { P, pp, only, save } = open(keyOf([[GT, 'group:g-team', [CEE]], [GW, 'group:g-two', []]]));
    const o = ppRow(pp, 'group:g-ops'); if (o) o.click();
    const line = only();
    await save();
    const add = P.posts.find((q) => /\/keys\/[^/]+\/grants$/.test(q.url));
    ok(!!o && line === 'Cee is left out of Team, Ops only' && !!add && J(add.body.subjects) === J(['group:g-ops']) && J(exOf(add)) === J(['conversation:cid-cee']) && !P.posts.some((q) => /\/except$/.test(q.url)), '(c) Ops added beside Team (除了 Cee) and Two: the new grant takes except [Cee] and the line counts it — «Cee is left out of Team, Ops only»; Two is not written (6f68c1a1d: «…Team only», Ops posted with except [])', { line, reqs: reqs(P) }); }
  // (d) CONTROL: the untouched Save still posts nothing
  { const { P, save } = open(keyOf([[GT, 'group:g-team', [CEE]], [GW, 'group:g-two', []]]));
    await save();
    ok(!P.posts.length, '(d) CONTROL: an untouched Save posts nothing (no grant narrowed, none widened)', reqs(P)); }
}

// ═══ ⑱b row B-acf4 — the key's forms over a key that was changed on another device while they stood open: what the person reads, and what the next Save sends. The REAL forms; each law has a
// switch in the bundle (globalThis.__acf4red), and with it on the law is gone ═══
console.log('⑱b row B-acf4: «授权给…», the key\'s form and the reach\'s, over a key that was changed elsewhere meanwhile');
{
  const lib = path.join(REPO, 'src/lib'), file = path.join(lib, 'vault-automation.js'), out = path.join(SCR, 'va-acf4.bundle.mjs'), AK = require(path.join(REPO, 'src/automation-keys.js'));
  const PLANTS = [
    ["if (!l || (k && k.grants.some((g) => g.subject === s && g.mode === 'always'))) stayed.add(s); else went++;", "if (globalThis.__acf4red !== 'again' && (!l || (k && k.grants.some((g) => g.subject === s && g.mode === 'always')))) stayed.add(s); else went++;"],
    ['(openSeen ? ed.value() : { ...at.limits,', "(globalThis.__acf4red === 'hidden' || (openSeen && !(globalThis.__acf4red === 'dropped' && !ticked().includes(OPEN_VERB))) ? ed.value() : { ...at.limits,"],
    ["|| r.code === 'except_unnamed')", "|| (r.code === 'except_unnamed' && globalThis.__acf4red !== 'unnamed'))"],
    ['for (const g of exceptOn) if (!stayed.has(g.subject)) {', "for (const g of exceptOn) if (globalThis.__acf4red === 'after' || !stayed.has(g.subject)) {"],
    ['openSeen = opens.checked || (openSeen && ', "openSeen = opens.checked || (globalThis.__acf4red !== 'forgot' && openSeen && "],
    ['read: () => whole(at.limits, at.scopes)', "read: () => (globalThis.__acf4red === 'first' ? whole(key.limits, key.scopes) : whole(at.limits, at.scopes))"],
    ['draw(seen.value, ', "draw(globalThis.__acf4red === 'reach' ? (Array.isArray(mine) ? { taskGroups: mine } : mine) : seen.value, "],
    ['...held.filter((v) => !SCOPES.some((x) => x.verb === v))', "...(globalThis.__acf4red === 'unknown' ? [] : held).filter((v) => !SCOPES.some((x) => x.verb === v))"],
    ['if (unsent()) {', "if (unsent() && globalThis.__acf4red !== 'quiet') {"],
    ['beside.scopes = beside.scopes || saysNow(\'scopes\');', "beside.scopes = beside.scopes || (globalThis.__acf4red === 'unsaid' ? undefined : saysNow('scopes'));"],
    // (row B-574d, round 829) what is not there any more, and what the form is drawn on after a half
    ['return it || (l.held ? null : {', "return it || (l.held || globalThis.__acf4red === 'away' ? null : {"],
    ["thereOf(l, key.id); if (now && !now.gone) data = l; return now; }, move: (s) => { at = s;", "thereOf(l, key.id); if (now && !now.gone) data = l; return now; }, move: (s) => { if (globalThis.__acf4red !== 'moved') at = s;"],
    ['asRead = s.limits; },', "if (globalThis.__acf4red !== 'asread') asRead = s.limits; },"],
    ["thereOf(l, key.id, g.id); if (now && !now.gone) data = l; return now; }, move: (s) => { at = s;", "thereOf(l, key.id, g.id); if (now && !now.gone) data = l; return now; }, move: (s) => { if (globalThis.__acf4red !== 'moved') at = s;"],
    [': [...new Set(v.map((p) => normPath(p) || p))]);', ": globalThis.__acf4red === 'folder' ? v : globalThis.__acf4red === 'double' ? v.map((p) => normPath(p) || p) : [...new Set(v.map((p) => normPath(p) || p))]);"],
  ], SHARED = [   // …and in what the forms share (src/lib/save-over.js, row B-708a)
    ['left() { if (live()) return false;', "left() { if (globalThis.__acf4red === 'left' || live()) return false;"],
    ["lateFocus(node, { win: { content: root, element: root?.closest('.window') }, since }); } };", "if (globalThis.__acf4red === 'grab') node.focus(); else if (globalThis.__acf4red !== 'focus') lateFocus(node, { win: { content: root, element: root?.closest('.window') }, since: globalThis.__acf4red === 'late' ? startNow() : since }); } };"],
    ['if (!(e && e.detail > 1)) act();', "if (globalThis.__acf4red === 'press' || !(e && e.detail > 1)) act();"],
    ['for (const n of parts) n.inert = true;', "if (globalThis.__acf4red !== 'loose') for (const n of parts) n.inert = true;"],
    // the one helper of the four forms (round 807), each law of it taken away by name
    ["const why = r && r.grantHalf ? 'half'", "const why = r && r.grantHalf && globalThis.__acf4red !== 'stays' && !(globalThis.__acf4red === 'before' && r.grantHalf === 'given') ? 'half'"],
    ['|| r.notOnDisk ? ', "|| (r.notOnDisk && globalThis.__acf4red !== 'kept') ? "],
    ["if (why === 'lost' || (why === 'no' && form.looks)) {", "if (globalThis.__acf4red !== 'since' && (why === 'lost' || (why === 'no' && form.looks) || (why === 'changed' && globalThis.__acf4red === 'forgiven'))) {"],
    ["why === 'lost' || halfStands(r)", "why === 'lost' || (globalThis.__acf4red === 'keepall' ? why === 'half' : halfStands(r))"],
    ['sent ? [...air, sent] : air', "sent && globalThis.__acf4red !== 'sentless' ? [...air, sent] : air"],
    ["theirs = why !== 'half' && (", "theirs = why !== 'half' && globalThis.__acf4red !== 'mute' && ("],
    ['if (seen.same && !again) form.move(now);', "if (seen.same && !again && globalThis.__acf4red !== 'between' && globalThis.__acf4red !== 'before') form.move(now);"],
    ['else if (theirs && form.left())', "else if ((theirs || globalThis.__acf4red === 'shut') && form.left())"],
    ['|| again) { first = null;', "|| again || globalThis.__acf4red === 'between' || globalThis.__acf4red === 'before') { first = null;"],
    ["|| form.looks ? await look(", "|| (form.looks && globalThis.__acf4red !== 'half') ? await look("],
    ['for (let last = false; ; last = true) {', "for (let last = false; ; last = globalThis.__acf4red !== 'endless' || (globalThis.__acf4n = (globalThis.__acf4n || 0) + 1) % 5 === 0) {"],
    ["if (last || why === 'half' || !(got === 'same' ||", "if (globalThis.__acf4red === 'word' && why === 'half' && got === 'same') return { r: { ok: true }, got }; if (last || (why === 'half' && globalThis.__acf4red !== 'twice') || !((got === 'same' && globalThis.__acf4red !== 'once') ||"],
    ["shown && why === 'half' ? 'half' : 'own'", "shown && why === 'half' && globalThis.__acf4red !== 'unseen' ? 'half' : 'own'"],
    ["if (mark !== turn) return 'unread';", "if (mark !== turn && globalThis.__acf4red !== 'other') return 'unread';"],
    ['if (mark !== turn || form.ok(r))', "if ((mark !== turn && globalThis.__acf4red !== 'other') || form.ok(r))"],
  ], OTHERS = {   // row B-708a: the three forms of the other «who may use it» lists
    'login-grant-model.js': [["...(typeof g.stamp === 'string' ? { stamp: g.stamp } : {})", "...(typeof g.stamp === 'string' && globalThis.__acf4red !== 'unstamped' ? { stamp: g.stamp } : {})"]],
    'principal-picker-model.js': [["const as = (p) => !off(p, 'selected').length", "const as = (p) => !off(p, 'selected').filter((k) => globalThis.__acf4red !== 'part' || has(read, 'selected', k) !== has(now, 'selected', k)).length"]],
    'vault-login-grants.js': [['savePlanOver([first && first.row, stored, landed.row].filter(Boolean), ', "savePlanOver(globalThis.__acf4red === 'ground' ? [stored] : globalThis.__acf4red === 'unasked' ? [stored, landed.row] : [first && first.row, stored, landed.row].filter(Boolean), "],
      // …'keeps': the last write is kept, and sent again at a press that finds what the form holds (as before round 812)
      ["{ const r = await post('/api/vault/web-logins/grants', { name, scope, subject: g.subject, ...(g.except ? { except: g.except } : {}), base });", "{ globalThis.__acf4last = () => post('/api/vault/web-logins/grants', { name, scope, subject: g.subject, ...(g.except ? { except: g.except } : {}), base }); const r = await globalThis.__acf4last();"],
      ["{ const r = await post('/api/vault/web-logins/ungrant', { resource, principal: k });", "{ globalThis.__acf4last = () => post('/api/vault/web-logins/ungrant', { resource, principal: k }); const r = await globalThis.__acf4last();"],
      ['send: (first) => write(first),', "send: (first) => (globalThis.__acf4red === 'keeps' && first ? globalThis.__acf4last() : write(first)),"],
      ["if (typeof r.stamp === 'string') base = r.stamp;", "if (typeof r.stamp === 'string' && globalThis.__acf4red !== 'first') base = r.stamp;"], ['|| dark) { unread', "|| (dark && globalThis.__acf4red !== 'dark')) { unread"],
      ["if (!here || d.state === 'locked' || (!e && ", "if (!here || (globalThis.__acf4red !== 'locked' && d.state === 'locked') || (globalThis.__acf4red !== 'locked' && !e && "]],
    'channel-api-dialog.js': [['const now = v && cur.id === of && (v.creds || []).find((x) => x.id === of);', "const now = v && (globalThis.__acf4red === 'other' || cur.id === of) && (v.creds || []).find((x) => x.id === cur.id);"], ['c.shapes = (c.shapes || [])', "if (globalThis.__acf4red === 'redraw') draw(); c.shapes = (c.shapes || [])"], ["if (!decidedNotSaved(r) && (!r || r.error)) {", "if ((globalThis.__acf4red === 'stands' || !decidedNotSaved(r)) && (!r || r.error)) {"],
      ['return s.unsaid || !x ? s.principalName', "return globalThis.__acf4red === 'filed' || s.unsaid || !x ? s.principalName"], ["${unsaid ? ` · ${unsaid}` : ''}", "${unsaid && globalThis.__acf4red !== 'filed' ? ` · ${unsaid}` : ''}"],
      ["cap.value = r.perDay ? String(r.perDay) : ''; });   // as the hub", "if (globalThis.__acf4red === 'typed') r.perDay = Number(cap.value); cap.value = r.perDay ? String(r.perDay) : ''; });   // as the hub"]],
    'connections-dialog.js': [],
  };
  const stubs = { name: 'page-edge-va', setup(b) {
    b.onResolve({ filter: /^\.\/(utils|i18n|principal-picker|build-version)\.js$/ }, (a) => (a.importer.startsWith(lib + path.sep) ? { path: path.join(lib, a.path.slice(2)), namespace: 'stub' } : undefined));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubOf(a.path), loader: 'js' }));
    b.onResolve({ filter: /^hx-real:/ }, (a) => ({ path: a.path.slice('hx-real:'.length) }));
    b.onLoad({ filter: /[\\/](vault-automation|save-over|principal-picker-model|login-grant-model|vault-login-grants|channel-api-dialog|connections-dialog)\.js$/ }, (a) => (path.dirname(a.path) === lib ? { contents: (a.path === file ? PLANTS : OTHERS[path.basename(a.path)] || SHARED).reduce((src, [from, to]) => anchored(src, from, to, 'B-acf4 ⑱b RED'), fs.readFileSync(a.path, 'utf8')) + (path.basename(a.path) === 'connections-dialog.js' ? '\nexport { whoDialog };' : ''), loader: 'js', resolveDir: lib } : undefined));
  } };
  await esbuild.build({ stdin: { contents: `export { showGrantPicker, showEditDialog, showReachDialog, showAuditDialog } from ${J(file)};\nexport { showLoginGrantPicker } from './vault-login-grants.js';\nexport { showApiAccessDialog } from './channel-api-dialog.js';\nexport { whoDialog } from './connections-dialog.js';`, resolveDir: lib, loader: 'js' }, bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], outfile: out, plugins: [stubs], logLevel: 'silent' });
  const VA = await import(pathToFileURL(out).href), red = async (name, f) => { globalThis.__acf4red = name; try { return await f(); } finally { delete globalThis.__acf4red; } };
  const NOTHING = 'This was changed somewhere else while this window was open, so nothing was saved.', KID = 'ak-0000acf40001';
  const data = { subjects: { groups: [['group:g-team', 'Team'], ['group:g-two', 'Two'], ['group:g-ops', 'Ops'], ['group:g-dev', 'Dev']].map(([subject, name]) => ({ subject, name })), sessions: [] }, limitChoices: { accounts: [], permissionModes: [{ backend: 'claude', value: 'default', label: 'Default' }, { backend: 'claude', value: 'plan', label: 'Plan' }], models: [] } };
  const G = (id, subject) => ({ id: `ag-0000acf4000${id}`, subject, mode: 'always', reach: 'opened', except: [], stamp: `g${id}` });
  // «授权给…»: `held` the grants the form was opened with, `pick` the rows pressed; at the hub `now` stands, `gone` was taken back there, `there` was given there meanwhile
  const grants = async ({ held = [], pick, now = [], gone = [], there = [] }) => {
    const P = newPage({ routes: async (url, method, body) => (url === '/api/automation/keys' ? { ok: true, ...data, keys: [{ id: KID, name: 'deploy', grants: now }] } : method === 'DELETE' ? (gone.some((id) => url.endsWith(id)) ? { ok: false, code: 'not_found', error: 'not found' } : { ok: true }) : method === 'POST' && url.endsWith('/grants') ? { ok: true, added: body.subjects.filter((s) => !there.includes(s)).map((subject) => ({ subject })) } : undefined) });
    VA.showGrantPicker({ id: KID, name: 'deploy', grants: held }, data, { refresh: () => { } }); const pp = ppOf(P.shell && P.shell.body); let formed = true;
    for (const s of pick) { const r = ppRow(pp, s); if (r) r.click(); else formed = false; }
    await saved(P, P.shell.opts.unsaved.save()); return formed && P.closed === 1 ? P.toasts : ['NOT FORMED', formed, P.closed, ...P.toasts];
  };
  const T1 = G(1, 'group:g-team'), W1 = G(2, 'group:g-two'), AGAIN = { held: [T1], pick: ['group:g-team'], now: [G(9, 'group:g-team')], gone: [T1.id] };
  const again = await grants(AGAIN), notAgain = await grants({ ...AGAIN, now: [] }), unseen = await red('again', () => grants(AGAIN));
  ok(J(again) === J([NOTHING]) && J(notAgain) === J(['Saved']), '(a) a grant taken back elsewhere and given there again: un-picked here, its Save does not say «Saved» while that one still has the key; one that was only taken back is gone as asked', { again, notAgain });
  ok(J(unseen) === J(['Saved']), '(a) RED (nobody looks whether it was given again): «Saved», and it still has the key', unseen);
  const part = await grants({ held: [T1, W1], pick: ['group:g-team', 'group:g-two'], now: [G(9, 'group:g-team')], gone: [T1.id] }), many = await grants({ pick: ['group:g-team', 'group:g-two', 'group:g-ops', 'group:g-dev'], there: ['group:g-team', 'group:g-two', 'group:g-ops'] }), none = await grants({ pick: ['group:g-team'], there: ['group:g-team'] });
  const NOT_FOR = (names) => `Saved, but not for ${names}: that was changed somewhere else meanwhile and stays as it is.`;
  ok(J(part) === J([NOT_FOR('Team')]) && J(many) === J([NOT_FOR('Team, Two and 1 more')]) && J(none) === J([NOTHING]), '(b) what was changed elsewhere is named, two names at most, beside what did go in; where nothing went in, it is no «Saved»', { part, many, none });
  // …and a grant that stood here all along: its switch or its «除了» changed elsewhere (the picker's stand-in, its hands the test's)
  const stood = async ({ answers = {}, pick = [], flip = false, lift = false }) => {
    const real = globalThis.__hx.real; globalThis.__hx.real = false;
    try {
      const P = newPage({ routes: async (url, method, body) => (method === 'GET' ? undefined : answers[url.split('/').pop()] || (url.endsWith('/grants') ? { ok: true, added: body.subjects.map((subject) => ({ subject })) } : { ok: true })) });
      VA.showGrantPicker({ id: KID, name: 'deploy', grants: [{ ...T1, except: [CEE] }] }, data, { refresh: () => { } }); const pk = P.pickers[0];
      if (pick.length) pk.pick(['group:g-team', ...pick]); if (flip) pk.flipOnly('group:g-team'); if (lift) pk.unexcept(pk.st.ex[0]);
      await saved(P, P.shell.opts.unsaved.save()); return { says: P.toasts, sent: P.posts.map((q) => q.url.split('/').pop()) };
    } finally { globalThis.__hx.real = real; }
  };
  const UNNAMED = { ok: false, code: 'except_unnamed', error: 'left out elsewhere' }, OTHER = { ok: false, code: 'list_changed', error: 'changed' }, OUT = { answers: { except: UNNAMED }, pick: ['group:g-ops'], lift: true };
  const outs = [await stood(OUT), await stood({ ...OUT, pick: [] })], outRed = await red('unnamed', () => stood(OUT));
  ok(J(outs[0]) === J({ says: [NOT_FOR('Team')], sent: ['grants', 'except'] }) && J(outs[1]) === J({ says: [NOTHING], sent: ['except'] }) && J(outRed.says) === J(['Not done — left out elsewhere']), '(b) somebody was left out of a grant elsewhere: its Save says it stays as it is, beside the one that went in; RED (taken for another failure): «Not done» alone, while the new one has the key', { outs, outRed });
  const FLIP = { answers: { only: OTHER }, flip: true, lift: true }, fl = await stood(FLIP), flRed = await red('after', () => stood(FLIP));
  ok(J(fl) === J({ says: [NOTHING], sent: ['only'] }) && J(flRed) === J({ says: [NOT_FOR('Team')], sent: ['only', 'except'] }), '(b) «this group only» refused because the grant was changed elsewhere: it stays so whole, and what else was changed of it here is not sent; RED: it is, and the person reads that it stays as it is', { fl, flRed });
  const both = await stood({ answers: { only: OTHER, grants: { ok: false, code: 'failed', error: 'the disk' } }, pick: ['group:g-ops'], flip: true });
  ok(J(both.says) === J(['Not done — the disk']), '(b) a failure of another kind beside it is what is said', both);
  // the key's own form: `now` stands at the hub under the stamp «s2»; a Save over «s1» is refused, and the form reads again. `later`: it is changed there once more. `meanwhile`: what the person does while a Save is on its way
  const LIM = { cwdRoots: ['/w/a'], accounts: ['subscription'], permissionModes: ['default'], models: ['default'], modes: ['chat'] }, OPENS = ['conversations.open', 'conversations.resume'];
  // `takes(body, set)`: what the hub makes of a Save in the place of the plain answer (`set`: what stands behind it)
  // `reads`: what the hub answers when it is asked for the list, in the place of the list itself (null: that)
  const keyForm = async ({ own = {}, held = OPENS, limits = {}, now, lose = 0, over = null, meanwhile = () => { }, takes = null, reads = () => null }) => {
    const key = { id: KID, name: 'deploy', scopes: held, limits: { ...LIM, ...own }, stamp: 's1', grants: [] }; let stands = { ...key, ...now, limits: { ...key.limits, ...limits }, stamp: 's2' }, lost = lose;
    const P = newPage({ routes: async (url, method, body) => (url === '/api/automation/keys' ? reads() || { ok: true, ...data, keys: [stands] } : url.startsWith('/api/files') ? { path: '/w', items: [] } : method === 'POST' ? (meanwhile(P), takes ? takes(body, (more) => { stands = { ...stands, ...more }; }) : lost-- > 0 ? undefined : body.base === (over || stands.stamp) ? { ok: true } : { ok: false, code: 'list_changed', error: 'changed' }) : undefined) });
    VA.showEditDialog(key, data, { refresh: () => { } }); await settledOf(P);
    const body = P.shell.body, box = (cls) => findDeep(byCls(body, cls), (n) => n.tagName === 'INPUT');
    return { P, body, later: (more) => { stands = { ...stands, ...more }; }, tick: (value, on) => { const b = findDeep(body, (n) => n.tagName === 'INPUT' && n.value === value); b.checked = on; b.fire('change'); }, ticked: (value) => findDeep(body, (n) => n.tagName === 'INPUT' && n.value === value).checked, last: () => P.toasts[P.toasts.length - 1], tickAny: () => { const b = box('vw-ak-acct-any'); b.checked = true; b.onchange(); }, addFolder: (p) => { byCls(body, 'vw-ak-path').value = p; byCls(body, 'vw-ak-add-root').click(); }, press: async (detail) => { const b = byCls(P.shell.dialog, 'vw-ak-edit-save'); b.onclick(detail === undefined ? undefined : { detail }); await settledOf(P); }, save: () => saved(P, P.shell.opts.unsaved.save()), under: () => byCls(body, 'vw-ak-form').children[1] };
  };
  // the verb that opens is taken away elsewhere while an account is widened here: the limits it judged are not on the form any more
  const veiled = async () => { const f = await keyForm({ now: { scopes: ['conversations.resume'] } }); f.tickAny(); const r1 = await f.save(), line = f.under(), hidden = byCls(f.body, 'vw-ak-limwrap')._cls.includes('vw-ak-modes-only'); await f.save(); const b = (f.P.posts[1] || {}).body || {}; return { r1, hidden, says: line._cls.includes('vw-ak-nowline') ? textOf(line) : '', scopes: b.scopes, accounts: (b.limits || {}).accounts, base: b.base, end: f.P.toasts[f.P.toasts.length - 1] }; };
  const RESUME = AK.scopeOf('conversations.resume').label, v = await veiled(), vRed = await red('hidden', veiled), uRed = await red('unsaid', veiled);
  ok(v.r1 === false && v.hidden && v.says === `Now: ${RESUME}` && J(v.scopes) === J(['conversations.resume']) && J(v.accounts) === J(['subscription']) && v.base === 's2' && v.end === 'Saved', '(c) an account widened here, the verb that opens taken away elsewhere: the form says under the verbs what stands, and its next Save sends no limit it does not show', v);
  ok(vRed.accounts === 'any' && uRed.says === '', '(c) RED: every limit is sent, seen or not: the wider account is written unseen · RED: nothing under the verbs says why the limits are gone', { sent: vRed.accounts, says: uRed.says });
  // …and what the person changed there and the Save does not send is said beside that verb (主开发 r17813)
  const told = (f) => { const l = byCls(f.body, 'vw-ak-verbs').children, i = l.findIndex((n) => n._cls.includes('vw-ak-nowline')); return i < 0 ? '' : `${l[i - 1].children[0].value}: ${textOf(l[i])}`; }, TELLS = 'conversations.open: The limits you changed are not saved while this is not ticked.';
  const tells = async () => { const f = await keyForm({ now: { scopes: ['conversations.resume'] } }), out = []; f.tickAny(); out.push(told(f)); await f.save(); out.push(told(f)); f.tick('conversations.open', true); out.push(told(f)); return out; };
  const both2 = async () => { const f = await keyForm({ own: { cwdRoots: ['/w/a', '/w/b'] } }), out = []; f.tick('conversations.open', false); f.tick('conversations.resume', false); out.push(told(f)); f.tick('conversations.open', true); byCls(findDeep(f.body, (n) => n.dataset.root === '/w/b'), 'vw-ak-x').click(); f.tick('conversations.open', false); out.push(told(f)); f.tick('conversations.resume', true); out.push(told(f)); return out; };
  const te = await tells(), b2 = await both2(), teRed = await red('quiet', tells);
  // …a folder taken off, which stands at the hub from then on though the disk refused it (B-574d): it is no limit that waits for a tick
  const offStands = async () => { const f = await keyForm({ own: { cwdRoots: ['/w/a', '/w/b'] }, takes: (b, set) => { set({ scopes: b.scopes, limits: b.limits, stamp: 's3' }); return { ok: false, code: 'not_written', error: 'HALF taken', grantHalf: 'taken' }; } }); byCls(findDeep(f.body, (n) => n.dataset.root === '/w/b'), 'vw-ak-x').click(); await f.save(); for (const v of OPENS) f.tick(v, false); return [f.last(), told(f)]; }, offs = await offStands(), offsRed = await red('asread', offStands);
  ok(J(offs) === J(['HALF taken', '']) && J(offsRed) === J(['HALF taken', TELLS]), '(c) a folder taken off by a Save of which that half stands, then the verbs un-ticked: nothing is said of limits that are not saved; RED (held against the limits as they were before that Save): it is', { offs, offsRed });
  ok(J(te) === J(['', TELLS, '']) && J(b2) === J(['', TELLS, '']), '(c) a limit changed here that the Save will not send (the verb it hangs on was taken away elsewhere, or un-ticked here with the other): one line beside that verb says so, and goes once it is sent; a key whose limits were not touched has none', { te, b2 });
  ok(J(teRed) === J(['', '', '']), '(c) RED: «Saved», and no word of the limit that went nowhere', teRed);
  // the other way round: narrowed in sight, then the verb un-ticked
  const narrowed = async () => { const f = await keyForm({ own: { cwdRoots: ['/w/a', '/w/b'] }, over: 's1' }), chip = findDeep(f.body, (n) => n.dataset.root === '/w/b'), opens = findDeep(f.body, (n) => n.tagName === 'INPUT' && n.value === 'conversations.open'); byCls(chip, 'vw-ak-x').click(); opens.checked = false; opens.fire('change'); await f.save(); const b = (f.P.posts[0] || {}).body || {}; return [b.scopes, (b.limits || {}).cwdRoots, f.P.toasts]; };
  const nr = await narrowed(), nrRed = await red('dropped', narrowed);
  ok(J(nr) === J([['conversations.resume'], ['/w/a'], ['Saved']]) && J(nrRed[1]) === J(['/w/a', '/w/b']), '(c) a folder taken out here, then the verb that opens un-ticked: the folder goes too; RED: «Saved», and it is back the day that verb is ticked again', { nr, nrRed });
  // …and a refusal between the two: the un-tick is laid over what stands, and the folder taken out before it is not forgotten
  const keptOut = async () => { const f = await keyForm({ own: { cwdRoots: ['/w/a', '/w/b'] }, limits: { permissionModes: ['default', 'plan'] } }); byCls(findDeep(f.body, (n) => n.dataset.root === '/w/b'), 'vw-ak-x').click(); f.tick('conversations.open', false); const r1 = await f.save(); await f.save(); const b = (f.P.posts[1] || {}).body || {}, l = b.limits || {}; return [r1, b.base, b.scopes, l.cwdRoots, l.permissionModes, f.last()]; };
  const ko = await keptOut(), koRed = await red('forgot', keptOut);
  ok(J(ko) === J([false, 's2', ['conversations.resume'], ['/w/a'], ['default', 'plan'], 'Saved']) && J(koRed[3]) === J(['/w/a', '/w/b']) && koRed[5] === 'Saved', '(c) the same with a refusal between: the next Save takes the folder out, and what was changed elsewhere stands; RED: «Saved», and the folder is still in the key', { ko, koRed });
  // changed elsewhere once more, before the second Save: a verb given there in between and taken away again is nobody's tick here
  const once = async () => { const f = await keyForm({ now: { scopes: [...OPENS, 'conversations.status'] } }); f.tick('conversations.rename', true); const r = [await f.save()], came = f.ticked('conversations.status'); f.later({ scopes: OPENS, stamp: 's3' }); r.push(await f.save()); await f.save(); return { r, came, sent: f.P.posts.map((p) => [p.body.base, p.body.scopes.filter((v) => !OPENS.includes(v)).sort()]), end: f.last(), closed: f.P.closed }; };
  const o2 = await once(), o2Red = await red('first', once), RN = 'conversations.rename', ST = 'conversations.status';
  ok(J(o2) === J({ r: [false, false], came: true, sent: [['s1', [RN]], ['s2', [RN, ST]], ['s3', [RN]]], end: 'Saved', closed: 1 }) && J(o2Red.sent[2]) === J(['s3', [RN, ST]]), '(c) refused twice: each Save goes out over the last reading, and a verb that came and went elsewhere is not back; RED (held against the first reading): it is', { o2, o2Red });
  // …a Save of which a half stands, for the disk refused the rest (B-574d, round 819), or whose answer was lost: what stands then is this form's OWN work. `steps` = what the hub makes of each Save in turn: null (it went in, its answer is
  // lost) or which half of it stands, on which verbs; `acts` = what the person does before each (`elsewhere(scopes)`: the key is changed by somebody else)
  const RS = 'conversations.resume', SOME = [...OPENS, RN, ST], keyHalf = async (steps, acts = [(f) => { f.tick(RN, true); f.tick(RS, false); }]) => {
    let base = 's1', n = 1; const sent = [], seen = [], total = steps.length + 1, f = await keyForm({ takes: (b, set) => {
      sent.push(b.base); if (b.base !== base) return { ok: false, code: 'list_changed', error: 'changed' };
      const s = steps.shift(), to = (scopes) => { base = `s${++n}`; set({ scopes, stamp: base }); };
      if (s === null) { to(b.scopes); return null; } if (s) { to(s.to); return { ok: false, code: 'not_written', error: `HALF ${s.half}`, grantHalf: s.half }; } to(b.scopes); return { ok: true };
    } });
    const elsewhere = (scopes) => { base = `s${++n}`; f.later({ scopes, stamp: base }); };
    for (let i = 0; i < total && !f.P.closed; i++) { acts[i]?.(f, elsewhere); await f.save(); const u = f.under(); seen.push([f.last(), SOME.filter(f.ticked).map((v) => v.split('.')[1]).join(), u._cls.includes('vw-ak-nowline') ? textOf(u) : '', byCls(f.body, 'vw-ak-changed').hidden]); }
    return { seen, sent, end: ((f.P.posts.slice(-1)[0] || {}).body || {}).scopes.slice().sort(), closed: f.P.closed, says: f.P.toasts };
  };
  const NARROW = { half: 'both', to: ['conversations.open'] }, OPEN_WORD = AK.scopeOf('conversations.open').label, kh = await keyHalf([NARROW]), khRed = await red('stays', () => keyHalf([NARROW])), ELSEWHERE = /changed somewhere else|now shows/;
  ok(J(kh.seen) === J([['HALF both', 'open,rename', `Now: ${OPEN_WORD}`, true], ['Saved', 'open,rename', `Now: ${OPEN_WORD}`, true]]) && J(kh.sent) === J(['s1', 's2']) && kh.closed === 1 && J(kh.end) === J(['conversations.open', RN]) && khRed.closed === 0 && ELSEWHERE.test(khRed.says.slice(-1)[0]), '(c) a Save of which a half stands: the form is drawn on that with the verb ticked here kept, the words are that half\'s, and the next Save goes in; RED (the form stays as it was): refused as «changed somewhere else», of its own first one', { kh, khRed });
  const TICKS = [(f) => f.tick(RN, true), (f) => f.tick(ST, true)], kl = await keyHalf([null], TICKS), klRed = await red('since', () => keyHalf([null], TICKS));
  ok(kl.closed === 1 && J(kl.sent) === J(['s1', 's1', 's2']) && J(kl.end) === J([...OPENS, RN, ST].sort()) && !kl.says.some((x) => ELSEWHERE.test(x)) && klRed.closed === 0 && ELSEWHERE.test(klRed.says.slice(-1)[0]), '(c) …its answer lost, and one more verb ticked since: it goes in over that, in one press, with no word of somebody else; RED (its own Save is not known): «changed somewhere else»', { kl, klRed });
  const ASWAS = { half: 'given', to: OPENS }, kb = await keyHalf([null, ASWAS], TICKS.slice(0, 1)), kbRed = await red('before', () => keyHalf([null, ASWAS], TICKS.slice(0, 1)));
  ok(J(kb.seen.map((x) => x[1])) === J(Array(3).fill('open,resume,rename')) && kb.seen[1][0] === 'HALF given' && kb.seen[2][0] === 'Saved' && kb.closed === 1 && !kb.says.some((x) => ELSEWHERE.test(x)) && ELSEWHERE.test(kbRed.says.slice(-1)[0]), '(c) …its answer lost, sent once more over what stands, and that does not reach the disk: never «Saved» before it has; pressed again it goes in; RED (that answer is not read as its own work): «changed somewhere else», of its own Save', { kb, kbRed });
  // …the verb goes, and the disk refuses that: the form is drawn on the key without it from then on. Ticked again it is the person's own, also where the next Save is refused for what somebody else did
  const LAID = [(f) => f.tick(RS, false), (f, elsewhere) => { f.tick(RS, true); elsewhere(['conversations.open', ST]); }], backOn = () => keyHalf([{ half: 'taken', to: ['conversations.open'] }], LAID), ka = await backOn(), kaRed = await red('moved', backOn);
  ok(ka.seen[0][0] === 'HALF taken' && J(ka.seen.map((x) => x[1])) === J(['open', 'open,resume,status']) && ELSEWHERE.test(ka.seen[1][0]) && J(kaRed.seen.map((x) => x[1])) === J(['open', 'open,status']), '(c) a verb taken away, which the disk refused, and ticked again: it is the person\'s, and stays ticked where that Save is refused for a change made elsewhere; RED (held against the key as it was before): it is gone from the form', { ka, kaRed });
  // …and a key that is not there any more when the form comes to read what a half left: that is said, not that no server answers. A list the hub cannot read itself says nothing of any key
  const REVOKED = 'The key was revoked — mint a new one in the Vault window and grant it', goneKey = async (list) => { const answers = [{ ok: false }, list]; const f = await keyForm({ takes: () => ({ ok: false, code: 'not_written', error: 'HALF both', grantHalf: 'both' }), reads: () => answers.shift() || null }); f.tick(RN, true); await f.save(); f.later({ revokedAt: 5 }); await f.save(); return [f.P.toasts, f.P.posts.length, f.P.closed]; };
  const gk = await goneKey(null), gkRed = await red('away', () => goneKey(null)), gkHeld = await goneKey({ ok: true, ...data, keys: [], held: { code: 'automation_unread' } }), NOBODY = 'Not done — server unreachable';
  ok(J(gk) === J([['HALF both', REVOKED], 1, 0]) && J(gkRed[0]) === J(['HALF both', NOBODY]) && J(gkHeld[0]) === J(['HALF both', NOBODY]), '(c) the key was revoked before the form could read what stands of it: the next press says so and sends nothing, and a list the hub cannot read is no such word; RED (a key that is not there counts as a list that was not read): «server unreachable»', { gk, gkRed, gkHeld });
  // a verb the hub knows and this page does not (the page is the older one)
  const newer = async () => { const f = await keyForm({ held: [...OPENS, 'conversations.zz-newer'], now: {}, over: 's1' }); f.tick('conversations.rename', true); await f.save(); return [((f.P.posts[0] || {}).body || {}).scopes.includes('conversations.zz-newer'), f.last()]; };
  const nw = await newer(), nwRed = await red('unknown', newer);
  ok(J(nw) === J([true, 'Saved']) && J(nwRed) === J([false, 'Saved']), '(c) a verb of the key that this page does not know has a box of its own, and a Save keeps it; RED (only the page\'s own table is drawn): it is taken away unsaid', { nw, nwRed });
  // the answer of the first Save is lost; the folder was typed with a slash behind it, and the hub keeps it without
  const slash = async (typed = ['/w/b/']) => { const f = await keyForm({ limits: { cwdRoots: ['/w/a', '/w/b'] }, lose: 1 }); for (const p of typed) f.addFolder(p); await f.save(); await f.save(); return { sent: f.P.posts.map((p) => p.body.limits.cwdRoots), end: f.P.toasts[f.P.toasts.length - 1], closed: f.P.closed }; };
  const sl = await slash(), slRed = await red('folder', () => slash()), TWICE = ['/w/b', '/w/b/'], tp = await slash(TWICE), tpRed = await red('double', () => slash(TWICE));
  ok(J(sl.sent[0]) === J(['/w/a', '/w/b/']) && sl.end === 'Saved' && sl.closed === 1 && slRed.closed === 0 && /changed somewhere else/.test(slRed.end), '(d) a Save whose answer was lost, a folder in it typed with a slash behind it: pressed again it is done; RED (compared as typed): «changed somewhere else», of the person\'s own Save', { sl, slRed });
  ok(J(tp.sent[0]) === J(['/w/a', '/w/b', '/w/b/']) && tp.end === 'Saved' && tp.closed === 1 && tpRed.closed === 0, '(d) …and typed twice, once with that slash: it is one folder; RED (counted twice): changed somewhere else', { tp, tpRed });
  // closed before the refusal came; the second click of a double one
  const left = async () => { const f = await keyForm({ now: { scopes: ['conversations.open'] } }); f.P.live = false; await f.save(); return f.P.toasts; };
  const lf = await left(), lfRed = await red('left', left);
  ok(J(lf) === J([NOTHING]) && lfRed.length === 1 && /The form now shows/.test(lfRed[0]), '(e) the form was closed before its Save was refused: it is said that nothing was saved, and no word of a form that is gone; RED: it speaks of what the form now shows', { lf, lfRed });
  const twice = async () => { const f = await keyForm({ now: { scopes: ['conversations.open'] } }); f.tickAny(); await f.press(1); await f.press(2); const n = f.P.posts.length; await f.press(1); return [n, f.P.posts.length]; };
  const tw = await twice(), twRed = await red('press', twice);
  ok(J(tw) === J([1, 2]) && twRed[0] === 2, '(f) a double click whose first press is refused and read again before the second: the second one saves nothing, the next press does; RED: what the form had just drawn is saved unread', { tw, twRed });
  // the keyboard's second press goes to what has the focus (a click by Enter counts none): the sentence, not Save
  const focused = async (meanwhile) => { const plain = FakeEl.prototype.focus, seen = []; FakeEl.prototype.focus = function () { seen.push(this.className); }; try { const f = await keyForm({ now: { scopes: ['conversations.open'] }, meanwhile }); seen.length = 0; f.P.clock = 10; await f.press(0); return seen; } finally { FakeEl.prototype.focus = plain; } };
  const fo = await focused(), foRed = await red('focus', () => focused());
  ok(J(fo) === J(['vw-ak-changed']) && !foRed.length, '(f) after a refusal the sentence has the focus: an Enter still held does not save what nobody has read; RED: it stays on Save', { fo, foRed });
  // …but not out of a field the person went on in while that Save was on its way (a chat beside the form)
  const away = () => focused((P) => { P.act = { at: 20, target: null, part: null }; P.clock = 30; }), aw = await away(), awRed = [await red('grab', away), await red('late', away)];
  ok(!aw.length && J(awRed) === J([['vw-ak-changed'], ['vw-ak-changed']]), '(f) somebody who went on elsewhere while the Save was on its way keeps the keyboard; RED (a bare focus · the start read when the refusal is there): the next letters go to the sentence', { aw, awRed });
  // the reach's own form, refused and drawn anew: two groups were read, one of them was taken out elsewhere, and a third is ticked here
  const reachForm = async () => {
    const g = { ...T1, reach: { taskGroups: ['g-team', 'g-two'] } }, there = { ...g, reach: { taskGroups: ['g-team'] }, stamp: 'g9' };
    const P = newPage({ routes: async (url, method, body) => (url === '/api/automation/keys' ? { ok: true, ...data, keys: [{ id: KID, name: 'deploy', grants: [there] }] } : method === 'POST' ? (body.base === there.stamp ? { ok: true } : OTHER) : undefined) });
    VA.showReachDialog({ id: KID, name: 'deploy' }, g, data, { refresh: () => { } }); findDeep(P.shell.body, (n) => n.tagName === 'INPUT' && n.value === 'g-ops').checked = true;
    const r1 = await saved(P, P.shell.opts.unsaved.save()), says = textOf(byCls(P.shell.body, 'vw-ak-nowline')); await saved(P, P.shell.opts.unsaved.save());
    return { r1, says, sent: P.posts.map((p) => [p.body.base, p.body.reach.taskGroups]), end: P.toasts[P.toasts.length - 1], closed: P.closed };
  };
  const rf = await reachForm(), rfRed = await red('reach', reachForm);
  ok(J(rf) === J({ r1: false, says: 'Now: Team', sent: [['g1', ['g-team', 'g-two', 'g-ops']], ['g9', ['g-team', 'g-ops']]], end: 'Saved', closed: 1 }) && J(rfRed.sent[1]) === J(['g9', ['g-team', 'g-two', 'g-ops']]), '(g) a Task Group taken out of a reach elsewhere: the form says what stands, and its next Save gives the one ticked here and not that one back; RED (the form keeps what it held): it is back', { rf, rfRed });
  // …and over a disk that refuses (B-574d): Two is taken out and Ops ticked here, `steps` = what the hub makes of each Save in turn: null (its answer is lost, it went in) or which half of it stands, on which groups
  // (`keys`: what the list says of the key then, one answer a reading; `acts` may change the reach elsewhere too, by the second they are handed)
  const reachHalf = async (steps, acts = [(set) => { set('g-ops', true); set('g-two', false); }], keys = []) => {
    const g = { ...T1, reach: { taskGroups: ['g-team', 'g-two'] } }; let there = g, n = 9; const now = (taskGroups) => { there = { ...g, reach: { taskGroups }, stamp: `g${n++}` }; };
    const P = newPage({ routes: async (url, method, body) => { if (method !== 'POST') return url === '/api/automation/keys' ? { ok: true, ...data, keys: keys.length ? keys.shift() : [{ id: KID, name: 'deploy', grants: [there] }] } : undefined; if (body.base !== there.stamp) return OTHER; const s = steps.shift(); if (s === null) { now(body.reach.taskGroups); return { error: 'lost' }; } if (s) { now(s.to); return { ok: false, code: 'not_written', error: `HALF ${s.half}`, grantHalf: s.half }; } return { ok: true }; } });
    const box = (v) => findDeep(P.shell.body, (x) => x.tagName === 'INPUT' && x.value === v), ticks = () => ['g-team', 'g-two', 'g-ops'].filter((v) => box(v).checked), seen = [], total = steps.length + 1; VA.showReachDialog({ id: KID, name: 'deploy' }, g, data, { refresh: () => { } });
    for (let i = 0; i < total && !P.closed; i++) { acts[i]?.((v, on) => { box(v).checked = on; }, now); await saved(P, P.shell.opts.unsaved.save()); seen.push([P.toasts.slice(-1)[0], ticks(), textOf(byCls(P.shell.body, 'vw-ak-nowline'))]); }
    return { seen, sent: P.posts.map((p) => p.body.base), end: P.posts.slice(-1)[0].body.reach.taskGroups, closed: P.closed };
  };
  const BOTH = { half: 'both', to: ['g-team'] }, rh = await reachHalf([BOTH]), rhRed = await red('stays', () => reachHalf([BOTH])), rl = await reachHalf([null, { half: 'both', to: ['g-team', 'g-two'] }]), rlRed = await red('between', () => reachHalf([null, { half: 'both', to: ['g-team', 'g-two'] }]));
  ok(J(rh) === J({ seen: [['HALF both', ['g-team', 'g-ops'], 'Now: Team'], ['Saved', ['g-team', 'g-ops'], 'Now: Team']], sent: ['g1', 'g9'], end: ['g-team', 'g-ops'], closed: 1 }) && rhRed.closed === 0 && /The form now shows/.test(rhRed.seen[1][0]), '(g) a reach of which a half stands: the form is drawn on that with Ops kept, the words are that half\'s, and the next Save goes in; RED (it stays as it was): refused as «changed somewhere else», of its own first one', { rh, rhRed });
  ok(J(rl.sent) === J(['g1', 'g1', 'g9', 'g10']) && J(rl.seen[1]) === J(['HALF both', ['g-team', 'g-ops'], 'Now: Team, Two']) && rl.closed === 1 && J(rl.end) === J(['g-team', 'g-ops']) && J(rlRed.seen[1][1]) === J(['g-team', 'g-two']), '(g) …its first answer lost, sent once more over what stands, and that does not reach the disk: never «Saved», with the picks as they were made and what stands said beside them; RED (held against the row in between): Ops is gone from the form', { rl, rlRed });
  // …round 807: its first answer lost, and what the hub's memory held is taken back as it was before; and one more changed after the lost answer, then a half
  const BEFORE = { half: 'given', to: ['g-team', 'g-two'] }, rg = await reachHalf([null, BEFORE]), rgRed = await red('before', () => reachHalf([null, BEFORE]));
  ok(J(rg.seen.map((x) => x[1])) === J([['g-team', 'g-ops'], ['g-team', 'g-ops'], ['g-team', 'g-ops']]) && rg.seen[1][0] === 'HALF given' && rg.seen[2][0] === 'Saved' && rg.closed === 1 && J(rg.end) === J(['g-team', 'g-ops']) && /The form now shows/.test(rgRed.seen[2][0]), '(g) …the answer lost, sent once more, and «it is as it was before»: pressed again it goes in; RED (that answer is not read as its own work): «changed somewhere else», of its own Save', { rg, rgRed });
  const MORE = [(set) => set('g-ops', true), (set) => set('g-two', false)], rm = await reachHalf([null, BOTH], MORE), rmRed = await red('between', () => reachHalf([null, BOTH], MORE));
  ok(J(rm.seen[1]) === J(['HALF both', ['g-team', 'g-ops'], 'Now: Team']) && rm.seen[2][0] === 'Saved' && J(rm.end) === J(['g-team', 'g-ops']) && J(rmRed.seen[1][1]) === J(['g-team']), '(g) …the answer lost, Two taken out since, and a half: Ops of the first Save is still picked, and goes in; RED (held against the row in between): it is gone from the form', { rm, rmRed });
  // the audit window: a file the hub could not read is said, and what waits in its memory is shown all the same; it is never «no line yet»
  const auditOf = async (answer) => { const P = newPage({ routes: async (url) => (/\/audit$/.test(url) ? { ok: true, lines: [], ...answer } : undefined) }); await VA.showAuditDialog({ id: KID, name: 'deploy' }, data); await settledOf(P); const n = byCls(P.shell.body, 'vw-ak-lost'), e = byCls(P.shell.body, 'vw-empty'); return [n ? textOf(n) : '', e ? textOf(e) : '', byCls(P.shell.body, 'vw-ak-audit-list').children.filter((x) => x._cls.includes('vw-ak-audit-line')).map(textOf).join()]; };
  const LINE = { at: '2026-01-02T03:04:05.000Z', key: KID, subject: 'owner', verb: 'key.mint', ok: true }, UNREAD = 'The audit file could not be read (EIO), so this list may miss lines', au = [await auditOf({}), await auditOf({ unread: 'EIO' }), await auditOf({ unread: 'EIO', lines: [LINE] }), await auditOf({ lines: [{ ...LINE, verb: 'key.undone', ok: false, code: 'not_landed', by: 'hub', note: 'key.grant', subject: 'group:g-team' }] })];
  ok(J(au.slice(0, 2)) === J([['', 'No audit line for this key yet', ''], [UNREAD, '', '']]) && au[2][0] === UNREAD && /You/.test(au[2][2]), '(g) the audit window over a file that could not be read: it says so, beside the lines that wait in memory, and never that there is none', au);
  ok(/VibeSpace.*took back what you had just given: the disk did not save it.*→ Team/.test(au[3][2]) && !/key\.grant|You/.test(au[3][2]), '(g) …and a grant that the hub took back stands there as the hub\'s own word, to whom it was given beside it', au[3]);
  // …the two above for a reach: a Task Group taken out, which the disk refused, and ticked again; and a grant, or its key, that is not there any more when the form reads what a half left
  const backIn = () => reachHalf([{ half: 'taken', to: ['g-team'] }], [(set) => set('g-two', false), (set, elsewhere) => { set('g-two', true); elsewhere(['g-team', 'g-ops']); }]), ra = await backIn(), raRed = await red('moved', backIn);
  ok(ra.seen[0][0] === 'HALF taken' && J(ra.seen.map((x) => x[1])) === J([['g-team'], ['g-team', 'g-two', 'g-ops']]) && J(raRed.seen[1][1]) === J(['g-team', 'g-ops']), '(g) …taken out, which the disk refused, and ticked again: it stays ticked where that Save is refused for a change made elsewhere; RED (held against the reach as it was before): it is gone from the form', { ra, raRed });
  const noReach = async (keys) => (await reachHalf([BOTH], undefined, [keys])).seen[0][0], reachGone = [await noReach([{ id: KID, name: 'deploy', grants: [] }]), await noReach([]), await red('away', () => noReach([]))];
  ok(J(reachGone) === J(['This grant was taken back while the dialog was open, so nothing was saved.', REVOKED, 'HALF both']), '(g) …the grant, or its key, is not there any more: that is said; RED: the words of a Save that a person would press again', reachGone);
  // the reach of a grant that was taken back
  const P = newPage({ routes: async (url, method) => (method === 'POST' ? { ok: false, code: 'not_found', error: 'not found' } : undefined) }); VA.showReachDialog({ id: KID, name: 'deploy' }, T1, data, { refresh: () => { } }); await saved(P, P.shell.opts.unsaved.save());
  ok(J(P.toasts) === J(['This grant was taken back while the dialog was open, so nothing was saved.']) && P.closed === 0, '(g) the reach of a grant that was taken back elsewhere: the Save says so', P.toasts);

  // row B-708a: the other three forms, each opened over Ada and Bo: Cee is picked here, and at the hub `elsewhere` stands meanwhile (nothing: as it was read). The picker's stand-in
  const GSV = require(path.join(REPO, 'src/grant-save.js')), at = (to, door, resource, except = []) => ({ door, resource, to, except }), conv = (...ids) => ids.map((id) => ({ kind: 'conversation', key: `cid-${id}` })), keys = (l) => l.map((k) => `agent:cid-${k}`), NAMES = { ada: 'Ada', bo: 'Bo', cee: 'Cee', dan: 'Dan' }, CN = `cn-${'0'.repeat(12)}`;   // CN: an id of the shape the model asks for; a row of any other cannot be read, and all such rows stamp alike
  const FORMS = {
    'a website login': (w) => {
      const origin = 'https://shop.example.test', name = `web-login:${origin}#ada`, res = `${origin}#ada`, subjects = { groups: [], sessions: Object.entries(NAMES).map(([id, n]) => ({ subject: `session:cid-${id}`, name: n, groupIds: [] })) };
      const facts = (to, stamp) => ({ subjects, entries: [{ name, origin, user: 'ada', byWhat: {}, grants: [{ ...at(to, 'browser-login', res), scope: 'this-account', stamp }] }] });
      return { list: '/api/vault/web-logins', reads: () => facts(w.to, w.stamp()), open: () => VA.showLoginGrantPicker(facts(w.to, w.stamp()).entries[0], facts(w.to, w.stamp()), { refresh: () => { } }), takes: (b, url) => { const k = `cid-${String(b.subject || b.principal).split('cid-')[1]}`; w.to = url.endsWith('/ungrant') ? w.to.filter((e) => e.key !== k) : [...w.to.filter((e) => e.key !== k), { kind: 'conversation', key: k }]; return { ok: true, stamp: w.stamp() }; } };
    },
    'a connection': (w) => ({ list: '/api/sync/grants', reads: () => ({ data: { [`connection\u0000${CN}`]: at(w.to, 'connection', CN, w.except) } }), open: () => VA.whoDialog(CH_APP, { id: CN, label: 'One' }, at(w.to, 'connection', CN), () => { PAGE.cur.toasts.push('Saved'); }), takes: (b) => { w.to = b.to; w.except = b.except || []; return { ok: true }; }, no: () => ({ row: at(w.to, 'connection', CN, w.except) }) }),
    'the raw API': (w) => {
      const cred = (id, to, stamp) => ({ id, label: id, source: 'channels', stamp, shapes: (w.shapes || []).filter(() => id === 'cr-1'), sensitive: [], except: id === 'cr-1' ? w.except : [], grants: to.map((e) => ({ principal: e.kind === 'group' ? { kind: 'group', id: e.id, name: 'Team', ...(e.only ? { only: true } : {}) } : { kind: 'agent', id: e.key, name: e.key }, tier: e.tier || 'read', perDay: e.perDay || null })) });
      return { list: '/api/channels/api', reads: () => ({ creds: [cred('cr-1', w.to, w.stamp()), cred('cr-2', conv('bo'), 'other')], cards: [] }), open: () => VA.showApiAccessDialog(CH_APP, 'cr-1'), takes: (b) => { w.except = b.except || []; w.to = b.grants.map((g) => ({ ...(g.principal.kind === 'group' ? { kind: 'group', id: g.principal.id } : { kind: 'conversation', key: g.principal.id }), ...(g.tier !== 'read' ? { tier: g.tier } : {}), ...(g.perDay ? { perDay: Math.min(100000, Math.floor(g.perDay)) } : {}) })); return { ok: true }; } };   // as src/channel-api.js apiGrant keeps the number
    },
  };
  const inert = (n) => { for (let x = n; x; x = x.parentNode) if (x.inert) return true; return false; };
  const seenIn = (n) => (n && !n.hidden ? textOf(n) : '');
  /** `sets(P)`: what the person sets beside the ticks before the first Save · `during(P)`: what the person does while the first Save is on its way · `answers(n, body, w)`: what the hub says to the n-th write in the place of its own answer (`lost`: written, and no answer came,
   *  or 'said': one with no code; `notOnDisk`: written, and not on the disk yet) · `then`, `last`: what is done before each further Save · `shapes`: the raw API's always allowed calls */
  const other = async (what, { elsewhere = null, live = true, during = null, answers = () => undefined, pick = keys(['ada', 'bo', 'cee']), sets = null, then = null, last = null, shapes = null } = {}) => {
    const real = globalThis.__hx.real; globalThis.__hx.real = false;
    try {
      let held = null; const w = { to: conv('ada', 'bo'), except: [], shapes, stamp: () => (what === 'a connection' ? GSV.rowStamp(at(w.to, 'connection', CN, w.except)) : `s ${J(w.to)}${w.except.length ? J(w.except) : ''}`) }, form = FORMS[what](w), was = w.stamp(); let n = 0;
      const P = newPage({ roster: [...CH_ROSTER, { ...CH_ROSTER[3], key: 'agent:cid-dan', id: 'cid-dan', name: 'Dan', webuiId: 'w-cid-dan' }], routes: async (url, method, body) => {   // (a row is written of whom the picker knows)
        if (method === 'GET') return url === form.list ? (answers('read', url, w) || { ok: true, ...form.reads() }) : url.endsWith('log?n=20') ? { lines: [] } : undefined; if (method === 'DELETE') { w.shapes = []; return { ok: true }; }
        n++; if (n === 1) held = inert(pk().el); if (n === 1 && during) await during(P); const said = answers(n, body, w); if (said && (said.lost || said.notOnDisk)) form.takes(body, url); if (said && said.half) { w.to = said.to; w.except = said.except || []; return { ok: false, code: 'not_written', error: `HALF ${said.half}`, grantHalf: said.half }; } if (said) return !said.lost ? said : said.lost === 'said' ? { error: 'lost' } : null;
        return url.endsWith('/ungrant') || body.base === w.stamp() ? form.takes(body, url) : { ok: false, code: 'list_changed', error: 'changed', ...(form.no ? form.no() : {}) };
      } });
      await form.open(); const pk = () => P.pickers[P.pickers.length - 1], save = () => saved(P, P.shell.opts.unsaved.save());
      pk().pick(pick); if (sets) await sets(P); if (elsewhere) w.to = elsewhere; P.live = live; await save();
      const first = { says: P.toasts.slice(), open: P.closed === 0, drawn: P.pickers.length, sel: pk().selected(), now: textOf(byCls(P.shell.body, 'vw-ak-nowline')) };
      let mid = null; if (then) { then(pk(), P, w); await save(); mid = { sel: pk().selected().slice().sort(), open: P.closed === 0, now: textOf(byCls(P.shell.body, 'vw-ak-nowline')) }; } if (last) { last(pk(), P, w); await save(); }
      return { first, mid, held: [held, inert(pk().el)], refused: seenIn(byCls(P.shell.body, 'vw-login-refusal') || byCls(P.shell.body, 'connection-who-refusal')), was, bases: P.posts.map((q) => q.body.base), sent: P.posts.map((q) => `${q.url.split('/').pop()} ${q.body.subject || q.body.principal || ''}`.trim()), says: P.toasts, closed: P.closed, to: w.to.map((e) => e.key || e.id), except: w.except.map((e) => e.key || e.id), rows: w.to, pk: pk() };
    } finally { globalThis.__hx.real = real; }
  };
  const each = async (f) => { const out = []; for (const k of Object.keys(FORMS)) out.push([k, await f(k)]); return out; }, wrongOf = (rows, is) => rows.filter(([k, r]) => !is(r, k)).map(([k, r]) => [k, { ...r, pk: undefined }]);
  const inShort = (rows, is) => rows.filter(([k, r]) => !is(r, k)).map(([k, r]) => [k, r.mid, r.closed, r.to.join(' '), r.sent.length, r.says.slice(-2).map((x) => x.slice(0, 40)), r.pk.selected().length]);   // the forms that are wrong, short enough for one line of a log
  // row B-3bb4: …and a Save of theirs that may stand left Bo out of Team; Team is unticked and Ada ticked before the next one: nobody took that away
  { const OUTOF = (answers) => ({ pick: ['group:g-team'], sets: (P) => P.pickers.at(-1).leaveOut('agent:cid-bo'), answers, then: (pk) => { hides = false; pk.pick(keys(['ada'])); } }); let hides = false;
  const outLost = OUTOF((n) => (n === 1 ? { lost: true } : undefined)), outHalf = { last: () => { }, ...OUTOF((n) => { if (n === 1) { hides = true; return { half: 'both', to: [{ kind: 'group', id: 'g-team' }], except: conv('bo') }; } return n === 'read' && hides ? { error: 'the network' } : undefined; }) };   // (a half that is read only at the next press is drawn by that press; the one after it goes in)
  const outs = async () => { const out = []; for (const k of ['a connection', 'the raw API']) for (const [how, scene] of [['lost', outLost], ['half', outHalf]]) { const r = await other(k, scene); out.push([k, how, r.to.join(), r.except.join(), r.closed]); } return out; }, outsOf = await outs(); globalThis.__unsentEx = true; let outsRed; try { outsRed = await outs(); } finally { delete globalThis.__unsentEx; } const outsLess = await red('sentless', outs);
  const undone = OUTOF((n) => { if (n === 1) { hides = true; return { half: 'given', to: conv('ada', 'bo') }; } return n === 'read' && hides ? { error: 'the network' } : undefined; }), none = async () => { const out = []; for (const k of ['a connection', 'the raw API']) { const r = await other(k, undone); out.push([k, r.to.join(), r.except.join(), r.closed]); } return out; }, noneOf = await none(), noneRed = await red('keepall', none);
  ok(noneOf.every(([, to, ex, closed]) => to === 'cid-ada' && ex === '' && closed === 1), '(h) …and a Save of which nothing stands: Bo is no exception of a grant that never was, and the next Save writes Ada alone', noneOf);
  ok(noneRed.every(([, to, ex]) => to === 'cid-ada' && ex === 'cid-bo'), 'RED (every half is taken for one that stands): Bo is written as left out, by a Save that names Ada alone', noneRed);
  ok(outsOf.every(([, , to, ex, closed]) => to === 'cid-ada' && ex === 'cid-bo' && closed === 1), '(h) a connection and the raw API: Bo left out of Team in a Save whose answer was lost, or of which a half stands that could not be read, and Team unticked since: the next Save writes Ada, and Bo stays left out of any Task Group picked later', outsOf);
  ok(outsRed.every(([, , to, ex]) => to === 'cid-ada' && ex === ''), 'RED (the picker is not told what that Save left out): Bo goes from the exceptions, though nobody took that away', outsRed);
  ok(outsLess.every(([, how, to, ex]) => to === (how === 'half' ? 'g-team' : 'cid-ada') && ex === 'cid-bo'), 'RED (a half that is read only later is held against the first reading alone): Team, which the person had taken out again, is drawn as picked, and Ada, ticked again, is gone', outsLess); }
  const plain = await each((k) => other(k)), plainRed = await red('unstamped', () => other('a website login', { then: () => { } }));
  ok(!wrongOf(plain, (r) => J(r.bases) === J([r.was]) && /cid-ada/.test(r.was) && /cid-bo/.test(r.was) && r.closed === 1 && r.to.length === 3).length, '(h) the other three forms over a list nobody touched: the first Save says which one it was read from, and goes in', wrongOf(plain, () => false));
  ok(plainRed.closed === 0 && J(plainRed.to) === J(['cid-ada', 'cid-bo']) && plainRed.bases.every((b) => b === ''), '(h) RED (a login\'s row is drawn without its stamp): its Save is refused every time, though nobody changed it', { ...plainRed, pk: undefined });
  const changedAt = await each((k) => other(k, { elsewhere: conv('ada'), then: () => { } }));
  ok(!wrongOf(changedAt, (r) => r.first.open && r.first.drawn === 3 && J(r.first.sel) === J(keys(['ada', 'cee'])) && r.first.now === 'Now: Ada' && r.first.says.length === 1 && /The form now shows/.test(r.first.says[0]) && r.closed === 1 && J(r.to.slice().sort()) === J(['cid-ada', 'cid-cee'])).length, '(i) Bo is taken away elsewhere: each stays open on what stands, with Cee kept and «Now: Ada» beside it, and its next Save gives Cee alone', wrongOf(changedAt, () => false));
  const gone = await each((k) => other(k, { elsewhere: conv('ada'), live: false })), goneRed = await red('left', () => each((k) => other(k, { elsewhere: conv('ada'), live: false })));
  ok(!wrongOf(gone, (r) => J(r.says) === J([NOTHING]) && r.first.drawn < 3).length && goneRed.every(([, r]) => r.first.drawn === 3 && /The form now shows/.test(r.says[0])), '(j) closed before the refusal came: nothing of theirs is drawn anew, and it is said that nothing was saved; RED: each draws a form that is gone and speaks of it', { gone: wrongOf(gone, () => false), goneRed: goneRed.map(([k, r]) => [k, r.says]) });
  // a login's Save is one write a tick: a part of it may go in
  const LOGIN = 'a website login', HALF = { pick: keys(['ada', 'bo', 'cee', 'dan']), answers: (n) => (n === 2 ? { ok: false, code: 'not_written', error: 'the disk' } : undefined), then: (pk) => pk.pick(keys(['ada', 'bo'])) };
  const half = await other(LOGIN, HALF), halfRed = await red('half', () => other(LOGIN, HALF));
  ok(half.first.open && half.first.now === 'Now: Ada, Bo, Cee' && J(half.sent.slice(2)) === J(['ungrant conversation:cid-cee']) && half.closed === 1 && J(half.to) === J(['cid-ada', 'cid-bo']) && J(halfRed.to) === J(['cid-ada', 'cid-bo', 'cid-cee']) && J(halfRed.says.slice(-1)) === J(['Saved']), '(k) Cee went in and the next one did not: the form shows what stands, and Cee un-ticked goes again; RED (its own reading stays): «Saved», and Cee keeps the login', { half: { ...half, pk: undefined }, halfRed: { ...halfRed, pk: undefined } });
  const lost = await other(LOGIN, { answers: (n) => (n === 1 ? { lost: true } : undefined) }); let blind = true;
  const LATER = { answers: (n) => (n === 1 ? { lost: true } : n === 'read' && blind ? { error: 'the network' } : undefined), then: (pk) => { blind = false; pk.pick(keys(['ada', 'bo'])); } }, later = await other(LOGIN, LATER); blind = true; const sinceRed = await red('since', () => other(LOGIN, LATER));
  ok(lost.closed === 1 && J(lost.says) === J(['Saved']) && lost.sent.length === 2 && lost.sent[0] === lost.sent[1] && later.first.open && J(later.sent.slice(1)) === J(['ungrant conversation:cid-cee']) && J(later.to) === J(['cid-ada', 'cid-bo']) && later.closed === 1 && J(sinceRed.to) === J(['cid-ada', 'cid-bo', 'cid-cee']) && sinceRed.pk.selected().includes(keys(['cee'])[0]), '(k) the answer was lost and what stands is what the form holds: sent once more over that, and saved. Where that could not be read either, the next Save reads it before it plans, and Cee un-ticked since goes; RED (Cee is taken for one given elsewhere): Cee is ticked again and keeps the login', { lost: { ...lost, pk: undefined }, later: { ...later, pk: undefined }, sinceRed: { ...sinceRed, pk: undefined } });
  // one Save of two ticks is two writes: the second goes over the stamp the first one's answer brought
  const TWO = { pick: keys(['ada', 'bo', 'cee', 'dan']) }, two = await other(LOGIN, TWO), twoRed = await red('first', () => other(LOGIN, TWO));
  ok(two.closed === 1 && two.to.length === 4 && two.bases[0] === two.was && two.bases.length === 2 && /cid-cee/.test(two.bases[1]) && twoRed.closed === 0 && twoRed.to.length === 3 && /The form now shows/.test(twoRed.says[0]), '(k) two ticks in one Save: each write says the row it goes over; RED (the second says what was first read): «changed somewhere else», of the form\'s own first write', { two: { ...two, pk: undefined }, twoRed: { ...twoRed, pk: undefined } });
  // …and what is read after it says nothing of who may: a locked vault lists no login, and a login may be gone
  const SAYS_ELSE = /changed somewhere else|now shows/;
  const NONE = { pick: keys(['ada']), answers: (n) => (n === 1 ? { ok: false, code: 'vault_locked', error: 'locked' } : n === 'read' ? { ok: true, state: 'locked', subjects: { groups: [], sessions: [] }, entries: [] } : undefined) }, shut = await other(LOGIN, NONE), shutRed = await red('locked', () => other(LOGIN, NONE));
  const missing = await other(LOGIN, { pick: [], answers: (n) => (n === 1 ? { error: 'lost' } : n === 'read' ? { ok: true, state: 'unlocked', subjects: { groups: [], sessions: [] }, entries: [] } : undefined) });
  ok(shut.closed === 0 && !shut.says.length && /^The vault is locked/.test(shut.refused) && J(shut.to) === J(['cid-ada', 'cid-bo']) && J(shut.pk.selected()) === J(keys(['ada'])) && shutRed.closed === 0 && SAYS_ELSE.test(shutRed.says.slice(-1)[0]) && !shutRed.pk.selected().length && missing.closed === 0 && missing.refused === 'Not saved (not_found).', '(k) Bo un-ticked, and the vault was locked meanwhile: the form says so and stays, Ada ticked, as it does over a login that is gone; RED (an empty list is taken for «nobody may»): «changed somewhere else», and Ada is un-ticked in the form, to go with the next Save', { shut: { ...shut, pk: undefined }, shutRed: { ...shutRed, pk: undefined }, missing: { ...missing, pk: undefined } });
  const DARK = { pick: keys(['ada']), answers: (n) => (n === 1 ? { ok: false, code: 'unknown_shape', error: 'unread' } : n === 'read' ? { ok: true, state: 'unlocked', subjects: { groups: [], sessions: [] }, entries: [{ name: 'web-login:https://shop.example.test#ada', origin: 'https://shop.example.test', user: 'ada', byWhat: {}, grants: [{ resource: 'https://shop.example.test#ada', scope: 'this-account', unknown: true }] }] } : undefined) }, dark = await other(LOGIN, DARK), darkRed = await red('dark', () => other(LOGIN, DARK));
  ok(dark.closed === 0 && !dark.says.length && dark.refused === 'Not saved (unknown_shape).' && J(dark.to) === J(['cid-ada', 'cid-bo']) && J(dark.pk.selected()) === J(keys(['ada'])) && darkRed.closed === 0 && SAYS_ELSE.test(darkRed.says.slice(-1)[0]) && !darkRed.pk.selected().length, '(k) Bo un-ticked, and the hub cannot read who may: that is not «nobody», the form says it was not saved; RED: «changed somewhere else», and Ada is un-ticked in the form', { dark: { ...dark, pk: undefined }, darkRed: { ...darkRed, pk: undefined } });
  const CLOSED = { ...LATER, then: (pk, P) => { LATER.then(pk); P.live = false; } }; blind = true; const cl = await other(LOGIN, CLOSED); blind = true; const clRed = await red('shut', () => other(LOGIN, CLOSED));
  ok(J(cl.sent.slice(1)) === J(['ungrant conversation:cid-cee']) && J(cl.to) === J(['cid-ada', 'cid-bo']) && J(clRed.to) === J(['cid-ada', 'cid-bo', 'cid-cee']) && J(clRed.says.slice(-1)) === J([NOTHING]), '(k) the form was closed while that second Save read again: it is still planned over what stands, and Cee goes; RED (a form that is gone is not read into): the Save ends there, and Cee keeps the login', { cl: { ...cl, pk: undefined }, clRed: { ...clRed, pk: undefined } });
  const LATE = { elsewhere: conv('ada'), answers: (n) => (n === 'read' && blind ? { error: 'the network' } : undefined), then: () => { blind = false; } }; blind = true; const la = await other(LOGIN, LATE); blind = true; const laRed = await red('mute', () => other(LOGIN, LATE));
  ok(la.first.open && la.closed === 0 && la.sent.length === 1 && /The form now shows/.test(la.says.slice(-1)[0]) && J(la.pk.selected()) === J(keys(['ada', 'cee'])) && laRed.closed === 1 && !laRed.says.some((x) => /The form now shows/.test(x)), '(k) refused because it was changed elsewhere, and what stands could not be read: the next Save reads it, says so and stops there; RED: it is saved over what nobody has been shown', { la: { ...la, pk: undefined }, laRed: { ...laRed, pk: undefined } });
  ok(half.pk.o.except.kept === false, '(k) this form offers to take away no exception that none of its writes could', half.pk.o.except);
  // the other two write a list whole, in one request: its answer is lost, and the person presses Save again. Their own write is no news to them
  const API = 'the raw API', WHOLE = ['a connection', API], LOST = (n) => (n === 1 ? { lost: true } : undefined), whole = async (o) => { const out = []; for (const k of WHOLE) out.push([k, await other(k, { answers: LOST, ...o })]); return out; }, ELSE = /changed somewhere else|now shows/, UNPICK = { then: (pk) => pk.pick(keys(['ada', 'bo'])) };
  const pressed = await whole({ then: () => { } }), outAgain = await whole({ ...UNPICK, answers: (n) => (n === 1 ? { lost: 'said' } : undefined) }), keptRed = await red('since', () => whole(UNPICK)), pressedRed = await red('once', () => whole({ then: () => { } }));
  ok(!wrongOf(pressed, (r) => r.first.open && r.closed === 1 && r.sent.length === 3 && J(r.to) === J(['cid-ada', 'cid-bo', 'cid-cee']) && !r.says.some((x) => ELSE.test(x))).length && !wrongOf(pressedRed, (r) => r.closed === 0 && r.sent.length === 2).length, '(n) the answer was lost, and pressed again what stands is what the form holds: sent once more over that, and saved; RED (not sent once more): the form never ends', { pressed: wrongOf(pressed, () => false), pressedRed: wrongOf(pressedRed, () => false) });
  ok(!wrongOf(outAgain, (r) => r.closed === 1 && r.sent.length === 3 && J(r.to) === J(['cid-ada', 'cid-bo']) && !r.says.some((x) => ELSE.test(x))).length && !wrongOf(keptRed, (r) => r.closed === 0 && r.to.includes('cid-cee') && r.pk.selected().includes(keys(['cee'])[0]) && ELSE.test(r.says.slice(-1)[0])).length, '(n) …and Cee un-ticked since goes, in the one press, with no word of somebody else; RED (its own Save is not known): «changed somewhere else», with Cee ticked again', { outAgain: wrongOf(outAgain, () => false), keptRed: wrongOf(keptRed, () => false) });
  const beside = await whole({ then: (pk, P, w) => { pk.pick(keys(['ada', 'bo'])); w.to = conv('ada', 'cee'); } });
  ok(!wrongOf(beside, (r) => r.closed === 0 && J(r.pk.selected()) === J(keys(['ada'])) && r.to.length === 2 && ELSE.test(r.says.slice(-1)[0])).length, '(n) …where somebody else took Bo away in between, that is said and nothing is written: Bo is out as it stands, and Cee as the person left it', wrongOf(beside, () => false));
  // …a list is written whole: of what it sent a part does not stand by itself. Cee is taken away again elsewhere, and Dan stands
  const FOUR = keys(['ada', 'bo', 'cee', 'dan']), APART = { pick: FOUR, then: (pk, P, w) => { w.to = conv('ada', 'bo', 'dan'); } }, apart = await whole(APART), apartRed = await red('part', () => whole(APART));
  ok(!wrongOf(apart, (r) => r.closed === 0 && J(r.to) === J(['cid-ada', 'cid-bo', 'cid-dan']) && J(r.pk.selected().sort()) === J(FOUR) && ELSE.test(r.says.slice(-1)[0])).length && !wrongOf(apartRed, (r) => r.closed === 1 && r.to.includes('cid-cee') && !r.says.some((x) => ELSE.test(x))).length, '(n) …two went in and one of them was taken away again elsewhere: that is said, and the person\'s own tick waits for the next Save; RED (what stands is explained name by name): Cee is given back without a word', { apart: wrongOf(apart, () => false), apartRed: wrongOf(apartRed, () => false) });
  const LPART = { pick: FOUR, answers: (n, b, w) => (n === 2 ? { lost: true } : n === 'read' ? void (w.to = w.to.filter((e) => e.key !== 'cid-cee')) : undefined) }, lp = await other(LOGIN, LPART), lpRed = await red('part', () => other(LOGIN, LPART));
  ok(lp.first.open && lp.first.now === 'Now: Ada, Bo, Dan' && J(lp.first.sel.slice().sort()) === J(FOUR) && ELSE.test(lp.first.says.slice(-1)[0]) && !lpRed.first.says.some((x) => ELSE.test(x)), '(n) …and of a login: the first write was answered, the second one\'s answer was lost, and the first one\'s is gone again: said too; RED: it is not', { lp: { ...lp, pk: undefined }, lpRed: { ...lpRed, pk: undefined } });
  // …refused as changed elsewhere with what stands not to be read, and put back since as it was: the refusal still holds
  const BACK = { ...LATE, then: (pk, P, w) => { blind = false; w.to = conv('ada', 'bo'); } }; blind = true; const pb = await other(LOGIN, BACK); blind = true; const pbRed = await red('forgiven', () => other(LOGIN, BACK));
  ok(pb.closed === 0 && pb.sent.length === 1 && ELSE.test(pb.says.slice(-1)[0]) && J(pb.pk.selected()) === J(keys(['ada', 'bo', 'cee'])) && pbRed.closed === 1 && !pbRed.says.some((x) => ELSE.test(x)), '(k) refused as changed elsewhere, nothing to be read, and by the next Save it stands again as it did: it was changed all the same, said before anything is written; RED (the refusal is forgotten): saved without a word', { pb: { ...pb, pk: undefined }, pbRed: { ...pbRed, pk: undefined } });
  // …the form was closed meanwhile; and changed elsewhere in the moment between its two Saves
  const GONE = { ...UNPICK, then: (pk, P) => { UNPICK.then(pk); P.live = false; } }, goes = await whole(GONE), goesRed = await red('shut', () => whole(GONE)), second = await whole({ ...UNPICK, answers: (n, b, w) => (n === 3 ? void (w.to = conv('ada', 'cee')) : LOST(n)) });
  ok(!wrongOf(goes, (r) => r.sent.length === 3 && J(r.to) === J(['cid-ada', 'cid-bo']) && !r.says.some((x) => ELSE.test(x))).length && !wrongOf(goesRed, (r) => r.sent.length === 2 && r.to.includes('cid-cee')).length, '(n) …closed while the second Save is on its way: its own work alone stood in the way, so it goes out once more and Cee goes; RED (a closed form sends no more): Cee stays', { goes: wrongOf(goes, () => false), goesRed: wrongOf(goesRed, () => false) });
  ok(!wrongOf(second, (r) => r.closed === 0 && r.sent.length === 3 && J(r.to) === J(['cid-ada', 'cid-cee']) && J(r.pk.selected()) === J(keys(['ada'])) && ELSE.test(r.says.slice(-1)[0])).length, '(n) …and where Bo is taken away between the two, the second refusal is somebody else\'s: said, nothing written', wrongOf(second, () => false));
  // the join with the grants written off the loop (B-574d): what the hub has in memory may not be on its disk. Bo is taken away and Cee given in one Save the disk refuses: Bo stays away, Cee is not in, and the row has moved
  const HALVE = { pick: keys(['ada', 'cee']), answers: (n) => (n === 1 ? { half: 'both', to: conv('ada') } : undefined), then: () => { } }, halves = await whole(HALVE), halvesRed = await red('stays', () => whole(HALVE));
  ok(!wrongOf(halves, (r) => r.first.open && r.first.drawn === 3 && J(r.first.sel) === J(keys(['ada', 'cee'])) && r.first.now === 'Now: Ada' && !r.says.some((x) => ELSE.test(x)) && r.closed === 1 && r.sent.length === 2 && J(r.to) === J(['cid-ada', 'cid-cee'])).length && !wrongOf(halvesRed, (r) => r.first.drawn === 1 && r.closed === 0 && ELSE.test(r.says.slice(-1)[0])).length, '(o) a Save of which a half stands: the form is drawn on that, with Cee kept and «Now: Ada» beside it, nobody else is said to have changed it, and the next Save gives Cee; RED (the form stays as it was): the next Save is refused as «changed somewhere else», of its own first one', { halves: wrongOf(halves, () => false), halvesRed: wrongOf(halvesRed, () => false) });
  const OWED = { answers: (n) => (n === 1 ? { lost: true } : n === 3 ? { half: 'given', to: conv('ada', 'bo') } : undefined), then: () => { } }, unsure = await whole(OWED), unsureRed = await red('between', () => whole(OWED));
  ok(!wrongOf(unsure, (r) => r.closed === 0 && r.sent.length === 3 && J(r.to) === J(['cid-ada', 'cid-bo']) && J(r.pk.selected()) === J(keys(['ada', 'bo', 'cee'])) && !r.says.some((x) => /^Saved/.test(x) || ELSE.test(x))).length && !wrongOf(unsureRed, (r) => J(r.pk.selected()) === J(keys(['ada', 'bo']))).length, '(o) the answer was lost, what stands is what the form holds, and it does not reach the disk: never «Saved», and Cee stays picked; RED (the picks are held against the row in between, its own): Cee is gone from the form', { unsure: wrongOf(unsure, () => false), unsureRed: wrongOf(unsureRed, () => false) });
  // …round 807, each of the forms: «it is as it was before» after a lost answer, and pressed again; and one more picked after the lost answer, then a half of either kind. (Writes: the login asks by itself, the others at the next press)
  const PRESS = { then: () => { }, last: () => { } }, atN = (form, l, w) => (n) => (n === 1 ? { lost: true } : n === (form === LOGIN ? l : w) ? null : undefined), all4 = async (f) => { const out = []; for (const k of [...WHOLE, LOGIN]) out.push([k, await f(k)]); return out; };
  const backTo = (form) => ({ ...PRESS, ...(form === LOGIN ? { last: null } : {}), answers: (n) => (atN(form, 2, 3)(n) === null ? { half: 'given', to: conv('ada', 'bo') } : atN(form, 2, 3)(n)) }), THREE = keys(['ada', 'bo', 'cee']);
  const asBefore = await all4((k) => other(k, backTo(k))), asBeforeRed = await red('before', () => whole({ ...backTo(API) }));
  const goesIn = (r, k) => J((r.mid.open ? r.mid : r.first).sel.slice().sort()) === J(THREE) && r.closed === 1 && J(r.to) === J(['cid-ada', 'cid-bo', 'cid-cee']) && (k === API || r.says.slice(-1)[0] === 'Saved') && !r.says.some((x) => ELSE.test(x)), blamed = (r) => r.says.some((x) => ELSE.test(x)) && r.closed === 0 && !r.pk.selected().includes(keys(['cee'])[0]);   // (the raw API's form closes without a word)
  ok(asBefore.length === 3 && asBefore.every(([k, r]) => goesIn(r, k)) && asBeforeRed.length === 2 && asBeforeRed.every(([, r]) => blamed(r)), '(o) the answer was lost, it was sent once more, and that answer says «it is as it was before»: Cee stays picked, and pressed again it goes in; RED (that answer is not read as its own work): refused as «changed somewhere else», of its own Save, and Cee is gone from the form', { asBefore: inShort(asBefore, goesIn), asBeforeRed: inShort(asBeforeRed, blamed) });
  let dim = true; const oneMore = (form, half, to, picks) => { dim = true; const at2 = form === LOGIN ? 2 : 3; return { answers: (n) => (n === 1 ? { lost: true } : n === 'read' && dim && form === LOGIN ? { error: 'the network' } : n === at2 ? { half, to } : undefined), then: (pk) => { dim = false; pk.pick(picks); }, last: () => { } }; };
  const G4 = (k) => oneMore(k, 'given', conv('ada', 'bo'), keys(['ada', 'bo', 'cee', 'dan'])), B3 = (k) => oneMore(k, 'both', conv('ada'), keys(['ada', 'cee', 'dan']));
  for (const [what, scene, ids, now] of [['given', G4, ['ada', 'bo', 'cee', 'dan'], 'Now: Ada, Bo'], ['both', B3, ['ada', 'cee', 'dan'], 'Now: Ada']]) {
    const more = await all4((k) => other(k, scene(k))), moreRed = await red('between', () => all4((k) => other(k, scene(k))));
    const held = (r) => r.mid.open && J(r.mid.sel) === J(keys(ids)) && r.mid.now === now && r.closed === 1 && J(r.to.slice().sort()) === J(ids.map((x) => `cid-${x}`)) && !r.says.some((x) => ELSE.test(x)), fell = (r) => !r.mid.sel.includes(keys(['cee'])[0]) && !r.to.includes('cid-cee');
    ok(more.length === 3 && more.every(([, r]) => held(r)) && moreRed.length === 3 && moreRed.every(([, r]) => fell(r)), `(o) the answer was lost, Dan picked since, and a half («${what}»): Cee of the first Save and Dan are both picked still, with what stands beside them, and go in; RED (the picks are held against the row in between): Cee is gone from the form without a word`, { more: inShort(more, held), moreRed: inShort(moreRed, fell) });
  }
  const TAKEN = { pick: keys(['ada', 'cee']), answers: (n) => (n === 2 ? { half: 'taken', to: conv('ada', 'cee') } : undefined), then: () => { } }, taken = await other(LOGIN, TAKEN), takenRed = await red('word', () => other(LOGIN, TAKEN)), takenTwice = await red('twice', () => other(LOGIN, { ...TAKEN, then: null }));
  ok(taken.first.open && taken.first.says.length === 0 && taken.refused === 'HALF taken' && J(taken.first.sel) === J(keys(['ada', 'cee'])) && taken.closed === 1 && taken.sent.length === 4 && takenTwice.first.open === false && takenTwice.sent.length === 4 && J(taken.says) === J(['Saved']) && J(taken.to) === J(['cid-ada', 'cid-cee']) && J(takenRed.first.says) === J(['Saved']), '(o) a login: Cee is given, and Bo\'s going does not reach the disk: what stands is what the form holds, but the hub has just said that it is not on the disk: that is said, nothing is sent again by itself, and the next press asks anew; RED (what stands is taken at its word): «Saved», of what a restart brings back; RED (sent again at once): two writes more that nobody pressed', inShort([['taken', { ...taken, mid: taken.first }], ['word', { ...takenRed, mid: takenRed.first }], ['twice', { ...takenTwice, mid: takenTwice.first }]], () => false));
  // …the once-more has no answer either: what the form holds stands at the hub by its own work, and Cee is un-ticked since
  const UNTICK = (pk) => pk.pick(keys(['ada', 'bo'])), LOST2 = (form) => ({ answers: (n) => (n === 1 || n === (form === LOGIN ? 2 : 3) ? { lost: true } : undefined), ...(form === LOGIN ? { then: UNTICK } : { then: () => { }, last: UNTICK }) }), isOut = (r) => r.first.open && r.closed === 1 && J(r.to) === J(['cid-ada', 'cid-bo']) && !r.says.some((x) => ELSE.test(x));
  const twice2 = await all4((k) => other(k, LOST2(k))), HALFOUT = { ...TAKEN, then: (pk) => pk.pick(keys(['ada'])) }, halfOut = await other(LOGIN, HALFOUT), groundRed = await red('ground', async () => [await other(LOGIN, LOST2(LOGIN)), await other(LOGIN, HALFOUT)]);
  ok(twice2.length === 3 && twice2.every(([, r]) => isOut(r)) && J(halfOut.to) === J(['cid-ada']) && halfOut.closed === 1 && groundRed.every((r) => r.closed === 1 && r.to.includes('cid-cee') && J(r.says) === J(['Saved'])), '(o) two answers were lost, or a half stands, and Cee is un-ticked since: Cee goes; RED (a login is planned over what the form was drawn on alone): «Saved», and Cee keeps the login', { twice2: inShort(twice2, isOut), halfOut: inShort([['half', halfOut]], () => false), groundRed: inShort(groundRed.map((r, i) => [i, r]), () => false) });
  // …round 812: the first write did NOT go in and nothing could be read, and the pick is taken back: what is sent is what is picked now, never a write kept from the press before
  const NOTIN = (at, pick, now) => ({ pick: keys(pick), answers: (n) => (n === at ? { error: 'lost' } : n === 'read' && blind ? { error: 'the network' } : undefined), then: (pk) => { blind = false; pk.pick(keys(now)); } }), AB2 = ['ada', 'bo'], ABC3 = ['ada', 'bo', 'cee'];
  const back = async () => { const out = []; for (const [k, at, pick, now, sent] of [['Cee ticked and un-ticked', 1, ABC3, AB2, 1], ['Bo un-ticked and ticked', 1, ['ada'], AB2, 1], ['two ticked, the second one un-ticked', 2, [...ABC3, 'dan'], ABC3, 3]]) { blind = true; const r = await other(LOGIN, NOTIN(at, pick, now)); out.push([k, { ...r, want: now.map((x) => `cid-${x}`), wrote: sent }]); } blind = true; return out; };
  const asPicked = (r) => r.first.open && r.closed === 1 && J(r.to.slice().sort()) === J(r.want) && r.sent.length === r.wrote && J(r.says) === J(['Saved']), notPicked = (r) => r.closed === 1 && J(r.to.slice().sort()) !== J(r.want) && J(r.says) === J(['Saved']), took = await back(), tookRed = await red('keeps', back);
  ok(took.length === 3 && took.every(([, r]) => asPicked(r)) && tookRed.length === 3 && tookRed.every(([, r]) => notPicked(r)), '(k) a login: the write did not go in, nothing could be read, and the pick is taken back: the next Save leaves who may as it is picked now (Cee stays out, Bo stays in, Dan stays out); RED (the last write of the press before is sent again): «Saved», and Cee has the login, Bo has lost it, Dan has it', { took: inShort(took, asPicked), tookRed: inShort(tookRed, notPicked) });
  // …Cee went in and nobody knows whether it is on the disk; Dan, not sent yet, is un-ticked: Cee is asked again, though both rows hold Cee by now
  const ASK = { pick: keys([...ABC3, 'dan']), answers: LOST, then: (pk) => pk.pick(keys(ABC3)) }, asked = await other(LOGIN, ASK), askedRed = await red('unasked', () => other(LOGIN, ASK));
  ok(asked.first.open && asked.first.now === 'Now: Ada, Bo, Cee' && J(asked.sent) === J(['grants session:cid-cee', 'grants session:cid-cee']) && asked.closed === 1 && J(asked.to) === J(ABC3.map((x) => `cid-${x}`)) && askedRed.closed === 1 && askedRed.sent.length === 1, '(o) a login: Cee\'s answer was lost, Dan is un-ticked: «Saved» is said on an answer about Cee; RED (the row of before is not planned over): «Saved», and nobody was asked', inShort([['asked', { ...asked, mid: asked.first }], ['red', { ...askedRed, mid: askedRed.first }]], () => false));
  // …a half stands and what stands could not be read; meanwhile somebody else gives Dan: the next press shows that and sends nothing, the one after it goes in
  const OWEDHALF = { pick: keys(['ada', 'cee']), answers: (n) => { if (n === 1) { blind = true; return { half: 'both', to: conv('ada') }; } return n === 'read' && blind ? { error: 'the network' } : undefined; }, then: (pk, P, w) => { blind = false; w.to = [...w.to, ...conv('dan')]; }, last: () => { } }, halfLater = () => all4((k) => { blind = false; return other(k, OWEDHALF); });   // (the raw API's form reads the list as it opens: the network goes with the first Save)
  const looked = (r) => r.first.open && r.mid.open && J(r.mid.sel) === J(keys(['ada', 'cee', 'dan'])) && r.closed === 1 && J(r.to.slice().sort()) === J(['cid-ada', 'cid-cee', 'cid-dan']), sentUnseen = (r) => !r.mid.open, hl = await halfLater(), hlRed = await red('unseen', halfLater); blind = true;
  ok(hl.length === 3 && hl.every(([, r]) => looked(r)) && hlRed.length === 3 && hlRed.every(([, r]) => sentUnseen(r)), '(o) a half stands and what stands could be read only at the next press: that press shows it, Dan given elsewhere with it, and sends nothing; the one after it goes in; RED: a list nobody has seen goes out under «Saved»', { hl: inShort(hl, looked), hlRed: inShort(hlRed, sentUnseen) });
  const STILL = { elsewhere: conv('ada', 'bo', 'cee'), answers: (n) => (n === 'read' ? undefined : { ok: false, code: 'list_changed', error: 'changed', row: at(conv('ada', 'bo', 'cee'), 'connection', CN) }) }, still3 = [...await whole(STILL), [LOGIN, await other(LOGIN, STILL)]], stillRed = await red('endless', () => whole(STILL));
  ok(still3.length === 3 && !wrongOf(still3, (r) => r.sent.length === 2 && r.closed === 0 && !r.says.includes('Saved') && /changed/.test(r.refused || r.says.slice(-1)[0])).length && !wrongOf(stillRed, (r) => r.sent.length === 6).length, '(o) a hub that goes on refusing though what stands is what the form holds: asked once more and no oftener, then it is said and the form stays; RED: it is asked again and again', { still3: wrongOf(still3, () => false), stillRed: wrongOf(stillRed, () => false) });
  const tierOf = (P, id, tier) => { const sel = byCls(P.shell.body.all.find((n) => n._cls.includes('chan-api-row') && n.dataset.key === `agent:cid-${id}`), 'chan-api-tier'); sel.value = tier; sel.fire('change'); }, UP = { pick: keys(['ada', 'bo']), answers: LOST, sets: (P) => tierOf(P, 'ada', 'write-ask'), then: (pk, P) => tierOf(P, 'ada', 'read') };
  const up = await other(API, UP), upRed = await red('since', () => other(API, UP));
  ok(up.closed === 1 && J(up.rows) === J(conv('ada', 'bo')) && !up.says.some((x) => ELSE.test(x)) && upRed.closed === 0 && upRed.rows[0].tier === 'write-ask', '(n) a tier raised, the answer lost, set back since: it is lowered again; RED: it stays raised, «changed somewhere else»', { up: { ...up, pk: undefined }, upRed: { ...upRed, pk: undefined } });
  // …kept by the hub and not on its disk yet is written too; whoever was added here keeps the tier set here; a number is held as the hub keeps it; and a Revoke draws nothing over what is not saved
  const STANDS = { answers: (n) => (n === 1 ? { ok: false, code: 'not-durable', notOnDisk: true, error: 'not on the disk yet', endedWindows: [{ cls: 'upload', conv: 'cid-ada' }] } : undefined) }, sd = await other(API, STANDS), sdRed = await red('stands', () => other(API, STANDS));
  ok(!sd.first.open && sd.closed === 1 && sd.sent.length === 1 && J(sd.to) === J(ABC3.map((x) => `cid-${x}`)) && sd.says.length === 1 && /This save ended the hour/.test(sd.says[0]) && sdRed.first.open && sdRed.closed === 0 && J(sdRed.says) === J(['not on the disk yet']), '(n) a Save that stands and is not on the disk yet is done: the form closes, once, and an hour that it ended is said; RED (taken for a refusal): it stays open under an error, for a second Save', { sd: { ...sd, pk: undefined }, sdRed: { ...sdRed, pk: undefined } });
  const NOTYET = { ...UNPICK, answers: (n) => (n === 1 ? { ok: false, code: 'kept-not-on-disk', notOnDisk: true, error: 'not on the disk yet' } : undefined) }, ny = await other(API, NOTYET), nyRed = await red('kept', () => other(API, NOTYET));
  ok(ny.closed === 1 && J(ny.to) === J(['cid-ada', 'cid-bo']) && !ny.says.some((x) => ELSE.test(x)) && nyRed.closed === 0 && ELSE.test(nyRed.says.slice(-1)[0]), '(n) kept and not on the disk yet, under a code that the form does not know: it stands, and Cee un-ticked since goes; RED (taken for a refusal): «changed somewhere else», of its own Save', { ny: { ...ny, pk: undefined }, nyRed: { ...nyRed, pk: undefined } });
  const added = await other(API, { answers: LOST, sets: (P) => tierOf(P, 'cee', 'write-ask'), then: (pk, P, w) => { w.to = conv('ada', 'bo', 'cee'); }, last: () => { } });
  ok(added.closed === 1 && ELSE.test(added.says[added.says.length - 1]) && J(added.rows) === J([...conv('ada', 'bo'), { ...conv('cee')[0], tier: 'write-ask' }]), '(n) somebody added here whose tier was lowered elsewhere since: said, and the tier set here is kept for the next Save', { ...added, pk: undefined });
  const capOf = (P, id, v) => { const c = byCls(P.shell.body.all.find((n) => n._cls.includes('chan-api-row') && n.dataset.key === `agent:cid-${id}`), 'chan-api-cap'); c.value = v; c.fire('change'); return c.value; }, MANY = { pick: keys(['ada', 'bo']), answers: LOST, sets: (P) => { seenCap.push(capOf(P, 'ada', '250000.5')); }, then: () => { } }, seenCap = [], calls = await other(API, MANY), callsRed = await red('typed', () => other(API, MANY));
  ok(seenCap[0] === '100000' && calls.closed === 1 && calls.rows[0].perDay === 100000 && !calls.says.some((x) => ELSE.test(x)) && callsRed.closed === 0 && ELSE.test(callsRed.says.slice(-1)[0]), '(n) a number of calls over the most there is shows as what the hub keeps, so pressed again it is done; RED (held as typed): «changed somewhere else», of its own number', { seenCap, calls: { ...calls, pk: undefined }, callsRed: { ...callsRed, pk: undefined } });
  let rowWent = null; const REVOKE = { shapes: [{ id: 'sh-1', shape: 'POST /x', principalName: 'Ada' }], sets: async (P) => { byCls(P.shell.body, 'chan-api-shape').children.slice(-1)[0].click(); await settledOf(P); rowWent = !byCls(P.shell.body, 'chan-api-shape') && /No call shapes are always allowed/.test(textOf(P.shell.body)); } }, rv = await other(API, REVOKE), rvGone = rowWent, rvRed = await red('redraw', () => other(API, REVOKE));
  ok(rvGone === true && rv.closed === 1 && J(rv.to) === J(['cid-ada', 'cid-bo', 'cid-cee']) && J(rvRed.to) === J(['cid-ada', 'cid-bo']) && J(rvRed.says) === J([]), '(n) an always allowed call taken back while Cee is ticked and not saved: its row goes, and Cee stays ticked; RED (the form is drawn anew): «Saved», without Cee', { rvGone, rv: { ...rv, pk: undefined }, rvRed: { ...rvRed, pk: undefined } });
  // row B-0b74: under whom an always allowed call stands: its conversation as it is called now, though the name of then is kept beside it; and where nobody can say which that is, the line says that it lets nothing run, with its Revoke
  let wordRows = null; const WORDS = { shapes: [{ id: 'sh-1', shape: 'POST /x', principal: 'agent:cid-cee', principalName: 'Then' }, { id: 'sh-2', shape: 'POST /y', principal: 'agent:cid-gone', principalName: 'Then' }, { id: 'sh-3', shape: 'POST /z', principal: 'agent:cid-ada', principalName: 'Then', unsaid: 'unread' }, { id: 'sh-4', shape: 'POST /w', principal: 'agent:cid-ada', principalName: 'Then', unsaid: 'not-shown' }],
    sets: (P) => { wordRows = P.shell.body.all.filter((x) => x._cls.includes('chan-api-shape')).map((x) => textOf(x)); } }; await other(API, WORDS); const wordsOf = wordRows; await red('filed', () => other(API, WORDS));
  ok(J(wordsOf) === J(['POST /x · CeeRevoke', 'POST /y · ThenRevoke', 'POST /z · Then · Paused: VibeSpace cannot tell right now which conversation this belongs to. It looks again in a few minutes.Revoke', 'POST /w · Then · Not in use any more: VibeSpace cannot tell which conversation this belongs to now, so such a call asks you again.Revoke']) && wordRows.every((x) => /^POST \/[xyzw] · Then(Revoke)?$/.test(x)), '(n) an always allowed call stands under the conversation as it is called now; one that nobody can say whose it is says that it lets nothing run; RED (the name of then alone): neither is said', { wordsOf, wordRows });
  // the raw API: another credential is picked while the Save is on its way; and what stands there is «this group only»
  let shutPick = null; const SWITCH = { elsewhere: conv('ada'), during: (P) => { const pick = byCls(P.shell.body, 'chan-api-cred'); shutPick = inert(pick); pick.value = 'cr-2'; pick.fire('change'); } }, sw = await other(API, SWITCH), swRed = await red('other', () => other(API, SWITCH));
  ok(shutPick === true && sw.closed === 0 && sw.says.length === 1 && /changed while the dialog was open/.test(sw.says[0]) && J(sw.first.sel) === J(keys(['bo'])) && sw.sent.length === 1 && J(swRed.bases.slice(1)) === J(['other']), '(l) which account it is takes no press while a Save is on its way; were another one looked at when the refusal of the first one\'s Save comes, it is said, and the form stays on the other; RED: that one is taken for the one that was saved, and is saved in its place', { sw: { ...sw, pk: undefined }, swRed: { ...swRed, pk: undefined } });
  const only = await other(API, { elsewhere: [...conv('ada', 'bo'), { kind: 'group', id: 'g-team', only: true }] });
  ok(only.first.now === 'Now: Ada, Bo, Team (this group only)', '(l) what stands is said with «this group only» where a group is marked so', only.first);
  // while a Save is on its way its form takes no press and no key: a tick changed after they were read would go with the form, under «Saved». Six forms: [while it is on its way, after it]
  const still = async () => {
    const seen = [], part = (P, value) => (value ? findDeep(P.shell.body, (n) => n.tagName === 'INPUT' && n.value === value) : P.shell.body.children[0]); let at = null;
    const f = await keyForm({ now: {}, over: 's1', meanwhile: (P0) => { at = inert(part(P0, 'conversations.open')); } }); f.tick('conversations.rename', true); await f.save(); seen.push(['the key', at, inert(part(f.P, 'conversations.open'))]);
    for (const [what, value, open] of [['a reach', 'g-ops', () => VA.showReachDialog({ id: KID, name: 'deploy' }, { ...T1, reach: { taskGroups: ['g-team'] } }, data, { refresh: () => { } })], ['«Grant to…»', null, () => VA.showGrantPicker({ id: KID, name: 'deploy', grants: [] }, data, { refresh: () => { } })]]) {
      at = null; const P1 = newPage({ routes: async (url, method, body) => (method === 'GET' ? undefined : (at = inert(part(P1, value)), { ok: true, added: (body.subjects || []).map((subject) => ({ subject })) })) }); open();
      if (value) part(P1, value).checked = true; else ppRow(ppOf(P1.shell.body), 'group:g-team').click(); const el = part(P1, value); await saved(P1, P1.shell.opts.unsaved.save()); seen.push([what, at, inert(el)]);
    }
    for (const what of Object.keys(FORMS)) seen.push([what, ...(await other(what)).held]);
    return seen;
  };
  const st6 = await still(), st6Red = await red('loose', still);
  ok(st6.length === 6 && st6.every(([, on, after]) => on === true && after === false) && changedAt.every(([, r]) => J(r.held) === J([true, false])) && st6Red.every(([, on]) => on === false), '(m) each of the six forms takes no press while its Save is on its way, and does again after it, a refusal as well; RED: a tick changed in between is not in what was sent, and the form closes under «Saved»', { st6, st6Red });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r6 — 主开发's acceptance of ddd6a46c2 (held-except-doors/accept-r5-verdict.json): the automation key — NOTHING THE PERSON DID
// NOT DO IS A CHANGE. A chip leaves the row with its last carrier (said) and a chip added after that is new; an exception the
// picker cannot draw as a chip (its group is picked itself) is its own kept line with a ✕, never «taken away» by the picker's
// drop; a grant the Save adds says it takes the chips shown. (The repair audit of a non-list `except`: test-grants-store ⑨.)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
console.log('⑲ r6: automation key — a chip leaves with its last carrier; re-adding it is new; a group picked itself keeps its 除了 as its own line');
{
  const GT = 'ag-00000000r6t1', GW = 'ag-00000000r6w2', GA = 'ag-00000000r6a3', KID = 'ak-00000006';
  const GROUP_TEAM = { kind: 'group', id: 'g-team' }, GROUP_OPS = { kind: 'group', id: 'g-ops' };
  const data = { subjects: { groups: [{ subject: 'group:g-team', name: 'Team' }, { subject: 'group:g-two', name: 'Two' }, { subject: 'group:g-ops', name: 'Ops' }], sessions: [['cid-ada', 'Ada', ['g-team']], ['cid-cee', 'Cee', ['g-team', 'g-two']]].map(([id, name, groupIds]) => ({ subject: `session:${id}`, name, groupIds })) } };
  const keyOf = (grants) => ({ id: KID, name: 'deploy', grants: grants.map(([id, subject, except]) => ({ id, subject, mode: 'always', reach: 'opened', except })) });
  const routes = async (url, method, body) => (method !== 'GET' ? { ok: true, ...(url.endsWith('/grants') ? { added: body.subjects.map((subject) => ({ subject })) } : {}) } : undefined);
  const open = (k) => { const P = newPage({ routes }); D.VA.showGrantPicker(k, data, { refresh: () => { } }); const pp = ppOf(P.shell && P.shell.body); const line = (cls) => { const n = byCls(P.shell.body, cls); return shown(n) ? textOf(n) : ''; }; return { P, pp, line, said: () => line('vw-ak-unexcept'), dirty: () => P.shell.opts.unsaved.isDirty(), save: async () => { await saved(P, P.shell.opts.unsaved.save()); } }; };
  const reqs = (P) => P.posts.map((q) => `${q.method} ${q.url.replace(/^\/api\/automation/, '')} ${J(q.body)}`);
  const innerRow = (pp, key) => { const w = kidOf(pp, 'pp-except'); const tg = w && kidOf(w, 'pp-except-toggle'); const inner = w && w.all.find((n) => n._cls.includes('pp-except-picker')); if (inner && !shown(inner) && tg) tg.click(); const l = inner && kidOf(inner, 'pp-list'); return l ? l.children.find((n) => n.dataset.key === key) || null : null; };
  // (1) Team (除了 Cee) + Two (none, Cee in both): Team un-picked ⇒ the chip LEAVES (said); Cee picked again ⇒ NEW: Two takes it
  { const { P, pp, said, save } = open(keyOf([[GT, 'group:g-team', [CEE]], [GW, 'group:g-two', []]]));
    const g = ppRow(pp, 'group:g-team'); if (g) g.click();
    const chips1 = exChipsOf(pp), s1 = said();
    ok(!!g && J(chips1) === J([]) && s1 === 'Cee will no longer be excluded', '(a) Team — Cee\'s last carrier — un-picked: the «Cee» chip LEAVES the row and the line says why (ddd6a46c2: the chip stayed beside «…no longer excluded»)', { chips: chips1, said: s1 });
    const r = innerRow(pp, 'session:cid-cee'); if (r) r.click();
    const chips2 = exChipsOf(pp), s2 = said();
    await save();
    const two = P.posts.find((q) => q.url.endsWith(`/grants/${GW}/except`));
    ok(!!r && J(chips2) === J(['Cee']) && !s2 && !!two && J(two.body.except.map((x) => x.key)) === J(['cid-cee']) && verdictOf(P.posts.some((q) => q.method === 'DELETE' && q.url.endsWith(`/grants/${GT}`))), '(b) Cee picked again after that is NEW: Two takes it (POST Two except [Cee]) and Team is deleted — nothing said goes (ddd6a46c2: the re-pick ignored, only DELETE Team)', { chips: chips2, said: s2, reqs: reqs(P) }); }
  // (2) All agents (除了 Team) + Team (除了 Cee): the picker cannot draw «Team» as a chip (Team is picked itself) — its own kept line
  { const { P, pp, line, dirty, save } = open(keyOf([[GA, 'everyone:*', [GROUP_TEAM]], [GT, 'group:g-team', [CEE]]]));
    const own = line('vw-ak-own-kept'), d0 = dirty();
    await save();
    ok(gateOf(/^Team is left out of All agents/.test(own)) && !d0 && !P.posts.length, '(c) All agents (除了 Team) + Team picked: «Team is left out of All agents ✕» is drawn; the dialog is not dirty and an untouched Save posts NOTHING (ddd6a46c2: posted All agents\' removeExcept [group:g-team] — a silent widening)', { own, dirty: d0, reqs: reqs(P) }); }
  { const { P, said, dirty, save } = open(keyOf([[GA, 'everyone:*', [GROUP_TEAM]], [GT, 'group:g-team', [CEE]]]));
    const x = P.shell.body.all.find((n) => n._cls.includes('vw-ak-own-x')); if (x) x.click();
    const s = said(), d1 = dirty();
    await save();
    const all = P.posts.find((q) => q.url.endsWith(`/grants/${GA}/except`));
    ok(!!x && s === 'Team will no longer be excluded' && gateOf(d1) && !!all && J(all.body.except) === J([]) && J(all.body.removeExcept) === J(['group:g-team']) && !P.posts.some((q) => q.url.endsWith(`/grants/${GT}/except`)), '(d) its ✕ ⇒ said, the dialog dirty, and the Save takes Team out of All agents\' 除了 BY NAME — Team\'s own grant untouched', { said: s, dirty: d1, reqs: reqs(P) }); }
  // (3) the design note: a grant the Save ADDS takes every chip shown — SAID before the Save
  { const { P, pp, line, save } = open(keyOf([[GA, 'everyone:*', [GROUP_OPS]]]));
    const t0 = ppRow(pp, 'group:g-team'); if (t0) t0.click();
    const nl = line('vw-ak-except-new');
    await save();
    const add = P.posts.find((q) => /\/keys\/[^/]+\/grants$/.test(q.url));
    ok(!!t0 && nl === 'Ops will be left out of Team too' && !!add && J(add.body.subjects) === J(['group:g-team']) && J(add.body.except.map((x) => x.id)) === J(['g-ops']), '(e) Team added next to «All agents 除了 Ops»: the dialog SAYS «Ops will be left out of Team too» before the Save, and the new grant carries it (the row is one list — what you see is what is saved)', { line: nl, reqs: reqs(P) }); }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r7 — 主开发's acceptance of e9fbc8a2c (held-except-doors/accept-r6-verdict.json): the automation key — an own kept line is a
// fact about ANOTHER grant, kept until ITS ✕ whatever happens to its subject's own pick; a sequence that cancels out is no
// change (the dialog compares SETS; a chip returning with its carrier takes its old place). Then ㉑, THE PROPERTY LEG: a seeded
// walk over the REAL dialog + the REAL picker on the REAL store — this door's gate from r7 on. (The audit's masked list entry:
// test-grants-store ⑨.)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const R7 = (() => {
  const GROUPS = [['g-team', 'Team'], ['g-two', 'Two'], ['g-ops', 'Ops']];
  const MEMBERS = { 'cid-ada': ['g-team'], 'cid-cee': ['g-team', 'g-two'], 'cid-dee': ['g-two'], 'cid-eve': ['g-ops'] };
  const NAMES = { 'cid-ada': 'Ada', 'cid-cee': 'Cee', 'cid-dee': 'Dee', 'cid-eve': 'Eve' };
  const data = { subjects: { groups: GROUPS.map(([id, name]) => ({ subject: `group:${id}`, name })), sessions: Object.keys(MEMBERS).map((id) => ({ subject: `session:${id}`, name: NAMES[id], groupIds: MEMBERS[id] })) } };
  const SUBJECTS = ['everyone:*', ...GROUPS.map(([id]) => `group:${id}`), ...Object.keys(MEMBERS).map((id) => `session:${id}`)];
  const byName = new Map([['All agents', 'everyone:*'], ...GROUPS.map(([id, n]) => [n, `group:${id}`]), ...Object.keys(NAMES).map((id) => [NAMES[id], `session:${id}`])]);
  const pkOfKey = (k) => (String(k).startsWith('session:') ? `conversation:${String(k).slice('session:'.length)}` : String(k));
  const principalOf = (s) => GM.fromAutomationGrant({ subject: s }).to[0];
  const groupishS = (s) => s === 'everyone:*' || String(s).startsWith('group:');
  /** The dialog's hands and eyes — the person's view only (DOM), never the module's state. */
  const open = (key, routes) => {
    const P = newPage({ routes });
    D.VA.showGrantPicker(key, data, { refresh: () => { } });
    const body = P.shell.body, pp = ppOf(body);
    const line = (cls) => { const n = byCls(body, cls); return shown(n) ? textOf(n) : ''; };
    const exWrap = () => kidOf(pp, 'pp-except');
    const inner = () => { const w = exWrap(); return w ? w.all.find((n) => n._cls.includes('pp-except-picker')) || null : null; };
    const ownEl = byCls(body, 'vw-ak-own-kept'), ownBox = () => ownEl;   // the dialog's own nodes, found once (the fast tier's sum)
    const radioEls = body.all.filter((n) => n.tagName === 'INPUT' && n.type === 'radio' && String(n.name).startsWith('vw-ak-reach-')), radios = () => radioEls;
    return {
      P, pp, line,
      said: () => line('vw-ak-unexcept'),
      only: () => line('vw-ak-except-of'),
      dirty: () => P.shell.opts.unsaved.isDirty(),
      save: () => saved(P, P.shell.opts.unsaved.save()),   // r11: the Save settled (its own requests answered), never a timer's tick
      picked: () => { const l = kidOf(pp, 'pp-list'); return l ? l.children.filter((n) => n._cls.includes('pp-on')).map((n) => n.dataset.key).sort() : []; },
      chips: () => { const i = inner(); return shown(exWrap()) && shown(i) ? i.all.filter((n) => n._cls.includes('pp-chip')).map((c) => c.dataset.key) : []; },
      own: () => { const n = ownBox(); return shown(n) ? n.children.filter((c) => c._cls.includes('vw-ak-own-item')).map((c) => ({ key: c.dataset.key, text: textOf(c).replace(/✕$/, '') })) : []; },
      ownX: (k) => { const n = ownBox(); const it = n && n.children.find((c) => c.dataset.key === k); return it ? kidOf(it, 'vw-ak-own-x') : null; },
      row: (k) => ppRow(pp, k),
      innerRows: () => { const w = exWrap(), i = inner(); if (!shown(w) || !i) return []; const tg = kidOf(w, 'pp-except-toggle'); if (!shown(i) && tg) tg.click(); const l = kidOf(i, 'pp-list'); return l ? l.children.filter((n) => n._cls.includes('pp-row') && n.dataset.key) : []; },
      chipX: (k) => { const i = inner(); const c = i && i.all.find((n) => n._cls.includes('pp-chip') && n.dataset.key === k); return c ? kidOf(c, 'pp-chip-x') : null; },
      reach: () => (radios().find((r) => r.checked) || {}).value || 'opened',
      setReach: (v) => { const rs = radios(); const r = rs.find((x) => x.value === v); if (!r) return false; for (const x of rs) x.checked = false; r.checked = true; r.fire('change'); return true; },
    };
  };
  /** The effective state the person sees: the picks, every exception drawn (chips and own kept lines, by principal), the reach. */
  const words = (s) => String(s || '').split(' · ').filter(Boolean).sort();
  const stateOf = (d) => J([d.picked(), [...new Set([...d.chips(), ...d.own().map((o) => o.key)].map(pkOfKey))].sort(), d.reach(), words(d.only()), d.own().map((o) => o.text).sort(), words(d.said())]);   // r8: the words too — the same members with another per-grant plan read differently
  /** A key's world on the ONE store, its routes the automation engine's writes (addGrants / dropRows / setExcept) over it. */
  const world = (KID) => {
    const DOOR = 'automation-key-use';
    const st = GS.create({ memory: true }), grants = [], writes = [];
    let n = 0;
    const rowOf = (id) => st.rowsFor(DOOR, id)[0] || null;
    const key = () => ({ id: KID, name: 'deploy', grants: grants.map((g) => ({ id: g.id, subject: g.subject, mode: 'always', reach: 'opened', except: [...((rowOf(g.id) || {}).except || [])] })) });
    const add = (s, except) => { const id = `ag-p${String(++n).padStart(10, '0')}`; const w = st.set(DOOR, id, { to: [principalOf(s)], except: groupishS(s) ? except : [] }, 'user'); writes.push({ op: 'add', s, ok: w.ok, code: w.code }); if (w.ok) grants.push({ id, subject: s }); return w; };
    const routes = async (url, method, body) => {
      if (method === 'GET') return undefined;
      let m;
      if (method === 'POST' && /\/api\/automation\/keys\/[^/]+\/grants$/.test(url)) {
        const made = []; for (const s of body.subjects || []) { if (grants.some((g) => g.subject === s)) continue; const w = add(s, body.except || []); if (!w.ok) return { error: w.error, code: w.code }; made.push({ subject: s }); }
        return { ok: true, added: made };
      }
      if (method === 'DELETE' && (m = /\/api\/automation\/grants\/([^/]+)$/.exec(url))) {   // dropRows: the grant's exceptions go with it, named
        const id = decodeURIComponent(m[1]), r = rowOf(id), at = grants.findIndex((g) => g.id === id);
        const w = st.setMany([{ door: DOOR, resource: id, to: [], except: [], removeExcept: (r && r.except) || [] }], 'user');
        writes.push({ op: 'drop', id, ok: w.ok, code: w.code });
        if (!w.ok) return { error: w.error, code: w.code };
        if (at >= 0) grants.splice(at, 1);
        return { ok: true };
      }
      if (method === 'POST' && (m = /\/api\/automation\/grants\/([^/]+)\/except$/.exec(url))) {   // setExcept: the row's own `to`, the except posted, what it loses named
        const id = decodeURIComponent(m[1]), nr = rowOf(id) ? GM.normRow(rowOf(id)) : null;
        const w = nr && nr.ok ? st.setMany([{ door: DOOR, resource: id, to: nr.row.to, except: body.except || [], removeExcept: body.removeExcept || [] }], 'user') : { ok: false, code: 'not_found' };
        writes.push({ op: 'except', id, ok: w.ok, code: w.code, principal: w.principal });
        return w.ok ? { ok: true, grant: { id } } : { error: w.error, code: w.code };
      }
      return undefined;
    };
    return { st, grants, writes, key, add, routes, rowOf, DOOR };
  };
  const rngOf = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const CONVS = Object.keys(MEMBERS).map((id) => `session:${id}`);
  const covers = (k, m) => k === 'everyone:*' || (String(k).startsWith('group:') ? MEMBERS[m].includes(String(k).slice('group:'.length)) : k === `session:${m}`);
  const seedWorld = (W, rnd) => {
    const n = 1 + Math.floor(rnd() * 3);
    const subs = SUBJECTS.slice().sort(() => rnd() - 0.5).slice(0, n);
    if (rnd() < 0.4 && !subs.includes('everyone:*')) subs.unshift('everyone:*');   // the shapes the rounds found: All agents beside a group
    for (const s of subs) {
      const pool = s === 'everyone:*' ? [...CONVS, 'group:g-team', 'group:g-two', 'group:g-ops'] : s.startsWith('group:') ? CONVS.filter((c) => covers(s, c.slice('session:'.length))) : [];
      const ex = pool.filter(() => rnd() < 0.35);
      W.add(s, ex.map(principalOf));
    }
  };
  const splitLines = (s) => String(s || '').split(' · ').filter(Boolean);
  /** What the dialog's WORDS promise, per member: granted by a picked subject that does not leave it out (a chip leaves it out of
   *  every picked group / All agents grant unless its «… only» line names fewer; an own kept line, of the grants it names). */
  const promised = (pre) => {
    const onlyOf = new Map();
    for (const p of splitLines(pre.only)) { const m = /^(.+) is left out of (.+) only$/.exec(p); if (m) onlyOf.set(byName.get(m[1]), m[2].split(', ').map((n) => byName.get(n))); }
    const ownOf = pre.own.map((o) => { const m = /^(.+) is left out of (.+)$/.exec(o.text); return { key: o.key, grants: m ? m[2].split(', ').map((n) => byName.get(n)) : [] }; });
    const E = (S) => [...pre.chips.filter((k) => !onlyOf.has(k) || onlyOf.get(k).includes(S)), ...ownOf.filter((o) => o.grants.includes(S)).map((o) => o.key)];
    return (m) => pre.picked.some((S) => covers(S, m) && !(groupishS(S) && E(S).some((x) => covers(x, m))));
  };
  /** r9 — the WORDS oracle, per grant: the «除了» each picked group / All agents grant must hold after the Save, read off what the
   *  dialog said before it — a chip: every picked grant, unless its «… only» line names fewer; a kept line: exactly the grants it
   *  names; anything else (said «… will no longer be excluded», or never drawn): none. Subject → sorted principal keys. */
  const promisedExcept = (pre) => {
    const onlyOf = new Map();
    for (const p of splitLines(pre.only)) { const m = /^(.+) is left out of (.+) only$/.exec(p); if (m) onlyOf.set(byName.get(m[1]), m[2].split(', ').map((n) => byName.get(n))); }
    const ownOf = pre.own.map((o) => { const m = /^(.+) is left out of (.+)$/.exec(o.text); return { key: o.key, grants: m ? m[2].split(', ').map((n) => byName.get(n)) : [] }; });
    return (S) => [...new Set([...pre.chips.filter((k) => !onlyOf.has(k) || onlyOf.get(k).includes(S)), ...ownOf.filter((o) => o.grants.includes(S)).map((o) => o.key)].map(pkOfKey))].sort();
  };
  /** The words checked against the store after a Save → null, or what differs: each picked grant's «除了» exactly as said; each
   *  member's verdict as the words promise; a member said «no longer excluded» excepted nowhere. */
  const wordsVsStore = (pre, W) => {
    const want = promisedExcept(pre), verdict = promised(pre), rows = W.grants.map((g) => W.rowOf(g.id)).filter(Boolean);
    for (const g of W.grants) if (groupishS(g.subject)) { const got = ((W.rowOf(g.id) || {}).except || []).map(pkOf).sort(); if (J(got) !== J(want(g.subject))) return { grant: g.subject, said: want(g.subject), stored: got }; }
    for (const m of Object.keys(MEMBERS)) { const got = GM.admits(rows, { conversationKey: m, groupIds: MEMBERS[m] }); if (!!got.ok !== verdict(m)) return { member: m, promised: verdict(m), got: got.ok ? 'ok' : got.code }; }
    const going = splitLines(pre.said).map((p) => byName.get((/^(.+) will no longer be excluded$/.exec(p) || [])[1])).filter(Boolean).map(pkOfKey);
    for (const r of rows) { const hit = (r.except || []).map(pkOf).find((pk) => going.includes(pk)); if (hit) return { saidGoing: hit, stillOn: r.to.map(pkOf) }; }
    return null;
  };
  return { GROUPS, MEMBERS, NAMES, data, SUBJECTS, byName, pkOfKey, principalOf, groupishS, open, stateOf, world, rngOf, CONVS, covers, seedWorld, splitLines, promised, promisedExcept, wordsVsStore };
})();

console.log('⑳ r7 MAJOR: automation key — the own kept line is ANOTHER grant\'s 除了: it lives until ITS ✕, whatever happens to its subject\'s pick; a sequence that cancels out is no change');
{
  const { open, world, principalOf } = R7;
  const reqs = (P) => P.posts.filter((q) => q.url.startsWith('/api/automation')).map((q) => `${q.method} ${q.url.replace(/^\/api\/automation/, '')} ${J(q.body)}`);
  const seed = (rows) => { const W = world('ak-00000007'); for (const [s, ex] of rows) W.add(s, ex.map(principalOf)); return W; };
  const exOf = (W, s) => { const g = W.grants.find((x) => x.subject === s); return g ? ((W.rowOf(g.id) || {}).except || []).map(pkOf).sort() : null; };
  // (a) All agents (除了 Team) + Team's own grant: Team un-picked ⇒ the exception STAYS (r8: drawn as a chip now that Team is not
  // picked — one set, a view); the Save deletes Team's grant only
  { const W = seed([['everyone:*', ['group:g-team']], ['group:g-team', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const t = d.row('group:g-team'); if (t) t.click();
    const own = d.own().map((o) => o.text), chips = d.chips(), said = d.said(), dirty = d.dirty();
    await d.save();
    const r = reqs(d.P);
    ok(!!t && J(own) === J([]) && gateOf(chips.includes('group:g-team')) && said === 'Cee will no longer be excluded' && gateOf(dirty) && r.length === 1 && gateOf(/^DELETE \/grants\/ag-p\d+ /.test(r[0])) && J(exOf(W, 'everyone:*')) === J(['group:g-team']) && !W.grants.some((g) => g.subject === 'group:g-team'), '(a) All agents (除了 Team) + Team, Team UN-PICKED (to revoke Team\'s own grant): All agents\' «除了 Team» stays — the kept line is drawn as the chip «除了：Team» (r8: one set, the line a view; only Team\'s OWN 除了 Cee is said to go, with its grant); the Save posts ONLY the DELETE of Team\'s grant — All agents still leaves Team out (e9fbc8a2c: the line died, removeExcept [group:g-team] — Team got the key through All agents)', { own, chips, said, dirty, reqs: r, all: exOf(W, 'everyone:*') }); }
  // (b) …and picked again: back to what was opened — not dirty, nothing posted
  { const W = seed([['everyone:*', ['group:g-team']], ['group:g-team', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const t = d.row('group:g-team'); if (t) { t.click(); t.click(); }
    const own = d.own().map((o) => o.text), dirty = d.dirty();
    await d.save();
    ok(!!t && J(own) === J(['Team is left out of All agents']) && !dirty && !reqs(d.P).length, '(b) Team un-picked and picked again: the line is there, the dialog is NOT dirty, the Save posts nothing', { own, dirty, reqs: reqs(d.P) }); }
  // (c) the exception's ✕ (its chip, Team un-picked): said, and the Save names it
  { const W = seed([['everyone:*', ['group:g-team']], ['group:g-team', []]]);
    const d = open(W.key(), W.routes);
    const t = d.row('group:g-team'); if (t) t.click();
    const x = d.chipX('group:g-team'); if (x) x.click();
    const said = d.said();
    await d.save();
    const all = d.P.posts.find((q) => /\/except$/.test(q.url));
    ok(!!x && said === 'Team will no longer be excluded' && !!all && J(all.body.except) === J([]) && J(all.body.removeExcept) === J(['group:g-team']) && J(exOf(W, 'everyone:*')) === J([]) && verdictOf(d.P.posts.some((q) => q.method === 'DELETE')), '(c) …its ✕ (Team un-picked: the chip «除了：Team») ⇒ said «Team will no longer be excluded», the Save takes Team out of All agents\' 除了 BY NAME and deletes Team\'s grant', { said, reqs: reqs(d.P) }); }
  // (d) Team (除了 Cee): Cee picked ITSELF ⇒ its own line; Cee un-picked ⇒ the chip again (r8: a view), not dirty, nothing posted
  { const W = seed([['group:g-team', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const c = d.row('session:cid-cee'); if (c) c.click();
    const own1 = d.own().map((o) => o.text), d1 = d.dirty();
    if (c) c.click();
    const own2 = d.own().map((o) => o.text), chips2 = d.chips(), d2 = d.dirty(), said = d.said();
    await d.save();
    ok(!!c && J(own1) === J(['Cee is left out of Team']) && gateOf(d1) && J(own2) === J([]) && J(chips2) === J(['session:cid-cee']) && !d2 && !said && !reqs(d.P).length && J(exOf(W, 'group:g-team')) === J(['conversation:cid-cee']), '(d) Team (除了 Cee): Cee picked itself ⇒ «Cee is left out of Team ✕»; Cee un-picked ⇒ «除了：Cee» again (the same member, drawn as a chip), NOT dirty, the Save posts nothing — Team still leaves Cee out (e9fbc8a2c: dirty, removeExcept [conversation:cid-cee])', { own1, own2, chips2, d1, d2, said, reqs: reqs(d.P) }); }
  // (e) Team (除了 Cee) + Two (除了 Dee): Team un-picked and picked again ⇒ «Cee» back at its OLD place, not dirty
  { const W = seed([['group:g-team', ['session:cid-cee']], ['group:g-two', ['session:cid-dee']]]);
    const d = open(W.key(), W.routes);
    const c0 = d.chips();
    const t = d.row('group:g-team'); if (t) t.click();
    const c1 = d.chips();
    if (t) t.click();
    const c2 = d.chips(), dirty = d.dirty();
    await d.save();
    ok(!!t && J(c0) === J(['session:cid-cee', 'session:cid-dee']) && J(c1) === J(['session:cid-dee']) && J(c2) === J(c0) && !dirty && !reqs(d.P).length, '(e) Team (除了 Cee) + Two (除了 Dee): Team un-picked then picked again ⇒ the chips read [Cee, Dee] as opened, the dialog is NOT dirty, nothing posted (e9fbc8a2c: [Dee, Cee] and dirty — a false Save / Discard prompt)', { c0, c1, c2, dirty, reqs: reqs(d.P) }); }
  // (f) a held chip that left with its carrier, its subject picked meanwhile, the carrier picked again ⇒ its own line (never lifted)
  { const W = seed([['group:g-team', ['session:cid-cee']], ['group:g-two', []]]);
    const d = open(W.key(), W.routes);
    const t = d.row('group:g-team'), c = d.row('session:cid-cee');
    if (t && c) { t.click(); c.click(); t.click(); }
    const own = d.own().map((o) => o.text), said = d.said();
    await d.save();
    ok(!!t && !!c && J(own) === J(['Cee is left out of Team']) && !said && J(exOf(W, 'group:g-team')) === J(['conversation:cid-cee']) && !d.P.posts.some((q) => /\/except$/.test(q.url)) && verdictOf(W.grants.some((g) => g.subject === 'session:cid-cee')), '(f) Team un-picked (the «Cee» chip leaves), Cee picked itself, Team picked again ⇒ «Cee is left out of Team ✕»; the Save grants Cee and keeps Team\'s 除了', { own, said, reqs: reqs(d.P) }); }
  // (g) a chip only the person added, dropped by a pick of its own subject ⇒ back as a chip on the un-pick
  { const W = seed([['everyone:*', []]]);
    const d = open(W.key(), W.routes);
    const r = d.innerRows().find((n) => n.dataset.key === 'session:cid-eve'); if (r) r.click();
    const c0 = d.chips();
    const e = d.row('session:cid-eve'); if (e) { e.click(); e.click(); }
    const c1 = d.chips();
    ok(!!r && !!e && J(c0) === J(['session:cid-eve']) && J(c1) === J(c0), '(g) «除了：Eve» added by the person (no grant carries it), Eve picked and un-picked ⇒ the chip is back', { c0, c1 }); }
}

// ═══ ㉑ THE PROPERTY LEG — a seeded random walk; the invariants after EVERY step and at every Save ═══
console.log('㉑ r7 THE PROPERTY LEG: a seeded walk over the REAL automation-key dialog + picker on the REAL store (3 seeds × 200 steps) — what the person did is what is saved');
{
  const { MEMBERS, SUBJECTS, byName, pkOfKey, groupishS, open, stateOf, world, rngOf, seedWorld, splitLines, wordsVsStore } = R7;
  const walk = async (seed, STEPS) => {
    const rnd = rngOf(seed), R = (a) => a[Math.floor(rnd() * a.length)];
    const log = [];
    let W = world('ak-0000000p'), d = null, S0 = '', pressed = null, saves = 0, placed = null, stored = null;
    seedWorld(W, rnd);
    const reopen = () => { d = open(W.key(), W.routes); S0 = stateOf(d); pressed = new Set(); placed = new Set(); stored = W.key().grants.map((g) => [g.subject, g.except.map(pkOf)]); log.push(`open ${J(W.key().grants.map((g) => [g.subject, g.except.map(pkOf)]))}`); };
    reopen();
    const red = (inv, detail) => ({ seed, inv, detail, steps: log.slice() });
    for (let i = 0; i < STEPS; i++) {
      const r = rnd(), before = stateOf(d), dirty0 = d.dirty();
      let pair = false;
      if (r < 0.28) { const k = R(SUBJECTS); log.push(`pick ${k}`); d.row(k).click(); }
      else if (r < 0.38) { const k = R(SUBJECTS); log.push(`pick+unpick ${k}`); d.row(k).click(); d.row(k).click(); pair = true; }
      else if (r < 0.52) {
        const rows = d.innerRows().filter((n) => !n._cls.includes('pp-disabled'));
        if (!rows.length) { log.push('add — the 除了 row offers none'); continue; }
        const n = R(rows), on = n._cls.includes('pp-on'), k = n.dataset.key;
        log.push(`${on ? 'un-add' : 'add'} ${k}`);
        if (on) { pressed.add(pkOfKey(k)); placed.delete(pkOfKey(k)); } else placed.add(pkOfKey(k));
        n.click();
      } else if (r < 0.58) {
        const rows = d.innerRows().filter((n) => !n._cls.includes('pp-disabled') && !n._cls.includes('pp-on'));
        if (!rows.length) { log.push('add+✕ — none offered'); continue; }
        const k = R(rows).dataset.key;
        log.push(`add+✕ ${k}`);
        d.innerRows().find((n) => n.dataset.key === k).click();
        const x = d.chipX(k); if (!x) return red('the chip just added is drawn with its ✕', { k, chips: d.chips() });
        x.click(); pair = true;
      } else if (r < 0.68) { const ch = d.chips(); if (!ch.length) { log.push('✕ chip — none'); continue; } const k = R(ch); log.push(`✕ chip ${k}`); pressed.add(pkOfKey(k)); placed.delete(pkOfKey(k)); d.chipX(k).click(); }
      else if (r < 0.75) { const o = d.own(); if (!o.length) { log.push('✕ own line — none'); continue; } const k = R(o).key; log.push(`✕ own line ${k}`); pressed.add(pkOfKey(k)); placed.delete(pkOfKey(k)); d.ownX(k).click(); }
      else if (r < 0.80) { const v = R(['opened', 'instance']); log.push(`reach ${v}`); d.setReach(v); }
      else if (r < 0.83) { const was = d.reach(); log.push(`reach ${was === 'opened' ? 'instance' : 'opened'} and back`); d.setReach(was === 'opened' ? 'instance' : 'opened'); d.setReach(was); pair = true; }
      else {
        // ── a Save: what the person saw (the words), then what the store holds ──
        const pre = { picked: d.picked(), chips: d.chips(), own: d.own(), only: d.only(), said: d.said(), st: stateOf(d), dirty: d.dirty(), rows: new Map(W.grants.map((g) => [g.id, ((W.rowOf(g.id) || {}).except || []).map(pkOf)])) };
        log.push(`save ${J({ picked: pre.picked, chips: pre.chips, own: pre.own.map((o) => o.text), only: pre.only, said: pre.said })}`);
        const n0 = d.P.posts.length, w0 = W.writes.length;
        const res = await d.save();
        const posts = d.P.posts.slice(n0).filter((q) => q.url.startsWith('/api/automation')), writes = W.writes.slice(w0);
        log.push(`  posted ${J(posts.map((q) => `${q.method} ${q.url.replace(/^\/api\/automation/, '')} ${J(q.body)}`))}`);
        if (!pre.dirty && posts.length) return red('(a) a dialog that is not dirty posts nothing', { posts: posts.map((q) => q.url) });
        if (pre.dirty && !posts.length && res !== false) return red('(a) a dirty dialog writes something, or its Save refuses and says why (r9: dirty ⇔ a Save would write)', { pre: pre.st });
        if (pre.st === S0 && posts.length) return red('(a) the state the dialog opened with is saved as nothing', { posts: posts.map((q) => q.url) });
        const refused = writes.find((w) => !w.ok);
        if (refused) return red('(d) the ONE writer accepts every write the Save makes (no except_unnamed)', refused);
        const setPk = [...new Set([...pre.chips, ...pre.own.map((o) => o.key)].map(pkOfKey))];   // r8: (c) THE SET — chips and kept lines alike (chips-only was the hole)
        for (const q of posts) if (/\/keys\/[^/]+\/grants$/.test(q.url)) for (const s of (q.body.subjects || []).filter(groupishS)) if (J((q.body.except || []).map(pkOf).sort()) !== J(setPk.filter((pk) => pk !== pkOfKey(s)).sort())) return red('(c) a grant the Save adds carries exactly the SET drawn (chips and kept lines; never its own subject)', { body: q.body, chips: pre.chips, own: pre.own });
        for (const [id, was] of pre.rows) {   // (b) a kept grant loses only what the person ✕-ed
          const now = W.rowOf(id); if (!now) continue;
          const lost = was.filter((pk) => !(now.except || []).map(pkOf).includes(pk) && !pressed.has(pk));
          if (lost.length) return red('(b) a Save never removes an exception whose ✕ was not pressed from a grant still picked', { id, lost, was, now: (now.except || []).map(pkOf), pressed: [...pressed] });
        }
        if (res === false) { log.push('  refused by the dialog (said)'); continue; }
        saves++;
        if (J(W.grants.map((g) => g.subject).sort()) !== J(pre.picked)) return red('(d) the grants after the Save are the picks', { grants: W.grants.map((g) => g.subject), picked: pre.picked });
        const wv = wordsVsStore(pre, W);   // r9: THE WORDS — each grant's «除了» exactly as said, «no longer excluded» excepted nowhere
        if (wv) return red('(d) after the Save the store is what the dialog SAID before it — each grant\'s 除了, each verdict, what it said goes', wv);
        const want = R7.promised(pre), rows = W.grants.map((g) => W.rowOf(g.id)).filter(Boolean);
        for (const m of Object.keys(MEMBERS)) {
          const got = GM.admits(rows, { conversationKey: m, groupIds: MEMBERS[m] });
          if (!!got.ok !== want(m)) return red('(d) every member\'s verdict after the Save is the one the dialog\'s words promised', { member: m, promised: want(m), got: got.ok ? 'ok' : got.code, rows: rows.map((x) => [x.to.map(pkOf), (x.except || []).map(pkOf)]) });
        }
        const seen = pre.st;
        if (rnd() < 0.2 || !W.grants.length) { W = world('ak-0000000p'); seedWorld(W, rnd); reopen(); continue; }
        reopen();
        if (J(JSON.parse(stateOf(d)).slice(0, 2)) !== J(JSON.parse(seen).slice(0, 2))) return red('(d) opened again, the dialog shows what it saved', { saved: seen, reopened: stateOf(d) });
        continue;
      }
      // ── after every step ──
      const now = stateOf(d), dirty = d.dirty();
      if (now === S0 && dirty) return red('(a) back at the state it opened with ⇒ not dirty', { state: now });
      if (pair && (now !== before || dirty !== dirty0)) return red('(a) a pair that cancels out changes nothing (state and dirty)', { before, after: now, dirty0, dirty });
      const gone = splitLines(d.said()).map((p) => byName.get((/^(.+) will no longer be excluded$/.exec(p) || [])[1])).filter(Boolean);
      const drawnEx = new Set([...d.chips(), ...d.own().map((o) => o.key)].map(pkOfKey));
      const both = gone.filter((k) => drawnEx.has(pkOfKey(k)));
      if (both.length) return red('the words never say one is left out AND no longer excluded', { both, said: d.said() });
      // r9 (f): every member drawn as left out was PLACED by the person, or is stored on a picked grant that kept it (r8 moved an
      // exception whose storing grant was revoked onto a group granted next — nobody placed it there)
      const pickedNow = d.picked();
      const unplaced = [...drawnEx].filter((pk) => !placed.has(pk) && !stored.some(([sub, ex]) => pickedNow.includes(sub) && ex.includes(pk)));
      if (unplaced.length) return red('(f) every member drawn as left out was placed by the person or is stored on a picked grant', { unplaced, chips: d.chips(), own: d.own().map((o) => o.text) });
    }
    return { seed, saves, steps: log.length };
  };
  const SEEDS = [7, 1009, 31337];
  for (const s of SEEDS) {
    const v = await walk(s, 200);
    if (v.inv) console.log(`    RED seed ${v.seed} — ${v.inv}\n    ${J(v.detail)}\n    steps (${v.steps.length}):\n      ${v.steps.join('\n      ')}`);   // the whole list, never cut
    ok(!v.inv, `seed ${s}: 200 steps (picks, pick+unpick pairs, chip adds / ✕ / add+✕ pairs, own-line ✕, reach) — (a) cancel-out ⇒ not dirty, nothing posted; (b) no exception lifted without its ✕ from a grant still picked; (c) an added grant carries the SET drawn; (d) the writer accepts every write, the store is what the words said (each grant's 除了, each verdict, «no longer excluded» nowhere); (f) nothing drawn that the person did not place or a picked grant does not store${v.inv ? '' : ` — ${v.saves} Saves`}`, v.inv ? `seed ${v.seed}: ${v.inv} — the step list above` : undefined);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r8 — 主开发's acceptance of d0b61c909 (held-except-doors/accept-r7-verdict.json), the structural round: ONE STATE, ONE VIEW. The
// automation key's «除了» is ONE set (held at open + the person's adds − the person's ✕); picks only change which grants exist,
// the chips and kept lines are a view of (set, picks), a grant the Save adds takes the WHOLE set. ㉒ the two MAJORs by name;
// ㉓ THE DIFFERENTIAL WALK — the same action list with and without pick + un-pick pairs, compared by the posts and GM.admits.
// (The audit's masker: test-grants-store ⑨.)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
console.log('㉒ r8 MAJORS: a pick + un-pick moves nothing between chips and kept lines — a grant added later takes the whole set; a carrier\'s pair never loses a chip');
{
  const { open, world, principalOf } = R7;
  const reqs = (P) => P.posts.filter((q) => q.url.startsWith('/api/automation')).map((q) => `${q.method} ${q.url.replace(/^\/api\/automation/, '')} ${J(q.body)}`);
  const seed = (rows) => { const W = world('ak-00000008'); for (const [s, ex] of rows) W.add(s, ex.map(principalOf)); return W; };
  const exOf = (W, s) => { const g = W.grants.find((x) => x.subject === s); return g ? ((W.rowOf(g.id) || {}).except || []).map(pkOf).sort() : null; };
  const verdict = (W, m, groupIds) => { const v = GM.admits(W.grants.map((g) => W.rowOf(g.id)).filter(Boolean), { conversationKey: m, groupIds }); return v.ok ? 'ok' : v.code; };
  const added = (P) => P.posts.filter((q) => /\/keys\/[^/]+\/grants$/.test(q.url));
  // (a) MAJOR 1 — All agents (除了 Cee): Cee clicked by mistake and clicked again, then Team Two granted ⇒ Two takes «除了 Cee»
  { const W = seed([['everyone:*', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const c = d.row('session:cid-cee'); if (c) { c.click(); c.click(); }
    const chips = d.chips(), own = d.own().map((o) => o.text), dirty = d.dirty();
    const two = d.row('group:g-two'); if (two) two.click();
    const nl = d.line('vw-ak-except-new');
    await d.save();
    const add = added(d.P)[0];
    ok(!!c && !!two && J(chips) === J(['session:cid-cee']) && J(own) === J([]) && !dirty && nl === 'Cee will be left out of Two too' && !!add && J((add.body.except || []).map(pkOf)) === J(['conversation:cid-cee']) && J(exOf(W, 'group:g-two')) === J(['conversation:cid-cee']) && verdict(W, 'cid-cee', ['g-team', 'g-two']) !== 'ok', '(a) MAJOR 1 — All agents (除了 Cee), Cee picked and un-picked (a stray click): «除了：Cee» is still a chip, not dirty; Team Two then granted ⇒ «Cee will be left out of Two too», Two is written WITH except [Cee] and Cee is refused (d0b61c909: the chip became a line for good, Two written with none — Cee in through Two)', { chips, own, dirty, line: nl, reqs: reqs(d.P), cee: verdict(W, 'cid-cee', ['g-team', 'g-two']) }); }
  // (b) …and with Cee STILL picked (a kept line) when Two is added: the new grant takes the whole set, the line included
  { const W = seed([['everyone:*', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const c = d.row('session:cid-cee'), two = d.row('group:g-two');
    if (c && two) { c.click(); two.click(); }
    const own = d.own().map((o) => o.text), nl = d.line('vw-ak-except-new');
    await d.save();
    ok(!!c && !!two && J(own) === J(['Cee is left out of All agents, Two']) && nl === 'Cee will be left out of Two too' && J(exOf(W, 'group:g-two')) === J(['conversation:cid-cee']) && J(exOf(W, 'everyone:*')) === J(['conversation:cid-cee']), '(b) Cee picked itself (its kept line) and Team Two added: the line names both grants, the new-grant line says it, Two is written with except [Cee] — a new grant takes chips AND kept lines (what the person sees is what is saved)', { own, line: nl, reqs: reqs(d.P) }); }
  // (c) MAJOR 2 — All agents + Team (除了 Cee): Team revoked, «除了 Cee» added to All agents, Cee picked, Team on + off, Cee un-picked
  { const W = seed([['everyone:*', []], ['group:g-team', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const t = d.row('group:g-team'); if (t) t.click();
    const r = d.innerRows().find((n) => n.dataset.key === 'session:cid-cee'); if (r) r.click();
    const c = d.row('session:cid-cee');
    if (t && c) { c.click(); t.click(); t.click(); c.click(); }
    const chips = d.chips(), said = d.said();
    await d.save();
    const all = d.P.posts.find((q) => /\/except$/.test(q.url));
    ok(!!t && !!r && !!c && J(chips) === J(['session:cid-cee']) && !said && !!all && J(all.body.except.map(pkOf)) === J(['conversation:cid-cee']) && J(exOf(W, 'everyone:*')) === J(['conversation:cid-cee']) && !W.grants.some((g) => g.subject === 'group:g-team') && verdict(W, 'cid-cee', ['g-team', 'g-two']) !== 'ok', '(c) MAJOR 2 — Team (除了 Cee) revoked, «除了 Cee» added to All agents, Cee picked, Team picked + un-picked, Cee un-picked: the chip is there, nothing said; the Save deletes Team and writes All agents except [Cee] — Cee refused (d0b61c909: the chip lost, «Cee will no longer be excluded», Cee in through All agents)', { chips, said, reqs: reqs(d.P), cee: verdict(W, 'cid-cee', ['g-team', 'g-two']) }); }
  // (d) a grant never takes its own subject: «除了：Ops» added to All agents, Ops granted ⇒ Ops written with none, All agents with Ops
  { const W = seed([['everyone:*', []]]);
    const d = open(W.key(), W.routes);
    const r = d.innerRows().find((n) => n.dataset.key === 'group:g-ops'); if (r) r.click();
    const o = d.row('group:g-ops'); if (o) o.click();
    const own = d.own().map((x) => x.text);
    await d.save();
    ok(!!r && !!o && J(own) === J(['Ops is left out of All agents']) && J(exOf(W, 'group:g-ops')) === J([]) && J(exOf(W, 'everyone:*')) === J(['group:g-ops']) && !W.writes.some((w) => !w.ok), '(d) «除了：Ops» added under All agents, then Ops granted itself: «Ops is left out of All agents ✕»; Ops\' new grant is written WITHOUT itself, All agents with Ops — the writer accepts both', { own, reqs: reqs(d.P), writes: W.writes }); }
}

console.log('㉓ r8 THE DIFFERENTIAL WALK: the same action list with and without pick + un-pick pairs (subjects AND carriers) — the posts and every member\'s verdict after each Save are the same');
{
  const { MEMBERS, SUBJECTS, CONVS, open, world, rngOf, seedWorld, wordsVsStore } = R7;
  const EX = [...CONVS, 'group:g-team', 'group:g-two', 'group:g-ops'];
  const actionsOf = (rnd, n) => {
    const R = (a) => a[Math.floor(rnd() * a.length)], out = [];
    for (let i = 0; i < n; i++) {
      const r = rnd();
      out.push(r < 0.34 ? { op: 'pick', k: R(SUBJECTS) } : r < 0.6 ? { op: 'add', k: R(EX) } : r < 0.72 ? { op: 'x', k: R(EX) } : r < 0.8 ? { op: 'xown', k: R(EX) } : r < 0.86 ? { op: 'reach', v: R(['opened', 'instance']) } : { op: 'save' });
    }
    out.push({ op: 'save' });
    return out;
  };
  const withPairs = (acts, rnd) => { const R = (a) => a[Math.floor(rnd() * a.length)], out = []; for (const a of acts) { if (rnd() < 0.2) out.push({ op: 'pair', k: R(SUBJECTS) }); out.push(a); } return out; };
  const run = async (seed, acts) => {
    const W = world('ak-0000000d'); seedWorld(W, rngOf(seed ^ 0x5eed));
    let d = open(W.key(), W.routes);
    const saves = [], log = [];
    let words = null;
    for (const a of acts) {
      log.push(a.op === 'reach' ? `reach ${a.v}` : a.op === 'save' ? 'save' : `${a.op} ${a.k}`);
      if (a.op === 'pick') { const n = d.row(a.k); if (n) n.click(); }
      else if (a.op === 'pair') { const n = d.row(a.k); if (n) { n.click(); d.row(a.k).click(); } }
      else if (a.op === 'add') { const n = d.innerRows().find((x) => x.dataset.key === a.k && !x._cls.includes('pp-disabled') && !x._cls.includes('pp-on')); if (n) n.click(); }
      else if (a.op === 'x') { const x = d.chipX(a.k); if (x) x.click(); }
      else if (a.op === 'xown') { const x = d.ownX(a.k); if (x) x.click(); }
      else if (a.op === 'reach') d.setReach(a.v);
      else {
        const n0 = d.P.posts.length;
        const pre = { picked: d.picked(), chips: d.chips(), own: d.own(), only: d.only(), said: d.said() };   // r9: what the dialog SAID before the Save
        const res = await d.save();
        const posts = d.P.posts.slice(n0).filter((q) => q.url.startsWith('/api/automation')).map((q) => `${q.method} ${q.url.replace(/^\/api\/automation/, '')} ${J(q.body)}`);
        const rows = W.grants.map((g) => W.rowOf(g.id)).filter(Boolean);
        saves.push({ posts, verdicts: Object.keys(MEMBERS).map((m) => { const v = GM.admits(rows, { conversationKey: m, groupIds: MEMBERS[m] }); return `${m}:${v.ok ? 'ok' : v.code}`; }) });
        if (res !== false) { const wv = wordsVsStore(pre, W); if (wv && !words) words = { save: saves.length - 1, said: pre, differs: wv }; }   // r9: THE WORDS oracle
        if (res !== false) d = open(W.key(), W.routes);
      }
    }
    return { saves, log, words };
  };
  for (const s of [11, 2027, 4242]) {
    const acts = actionsOf(rngOf(s), 150);
    const A = await run(s, acts), B = await run(s, withPairs(acts, rngOf(s * 7 + 1)));
    const at = A.saves.findIndex((x, i) => J(x) !== J(B.saves[i]));
    const bad = at >= 0 || A.saves.length !== B.saves.length;
    if (bad) console.log(`    RED seed ${s} — save #${at} differs\n    without pairs: ${J(A.saves[at])}\n    with pairs:    ${J(B.saves[at])}\n    steps with pairs (${B.log.length}):\n      ${B.log.join('\n      ')}`);   // the whole list, never cut
    ok(!bad, `seed ${s}: 150 actions, then the same list with ${B.log.length - A.log.length} pick + un-pick pairs inserted — (e) every Save posts the same and every member's verdict (GM.admits over the stored rows) is the same${bad ? '' : ` — ${A.saves.length} Saves compared`}`, bad ? `seed ${s}: save #${at} differs — the step list above` : undefined);
    const wr = A.words || B.words, wl = A.words ? A.log : B.log;
    if (wr) console.log(`    RED seed ${s} — the words: save #${wr.save}\n    ${J(wr)}\n    steps (${wl.length}):\n      ${wl.join('\n      ')}`);
    ok(!wr, `seed ${s}: THE WORDS (r9) — after every Save of both runs the store is what the dialog said before it: each grant's 除了 exactly as said (a chip on every picked grant unless «… only», a kept line on the grants it names), each member's verdict, and a member said «no longer excluded» excepted nowhere`, wr ? `seed ${s}: the words differ — the step list above` : undefined);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r9 — 主开发's acceptance of dd04ecdae (held-except-doors/accept-r8-verdict.json): the set's two edges. A ✕-ed member added back
// is «as stored» only while a picked grant STORES it (a new grant alone is not that — the kept grants must take the re-add); a
// held member the dialog says is GOING leaves the set — no new grant takes it until its storing grant is back or the person
// adds it. (The audit's two-way masker: test-grants-store ⑨; THE WORDS oracle: ㉑ (d) and ㉓.)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
console.log('㉔ r9: a re-add reaches the kept grants it belongs to; a member said «no longer excluded» rides onto no new grant');
{
  const { open, world, principalOf } = R7;
  const reqs = (P) => P.posts.filter((q) => q.url.startsWith('/api/automation')).map((q) => `${q.method} ${q.url.replace(/^\/api\/automation/, '')} ${J(q.body)}`);
  const seed = (rows) => { const W = world('ak-00000009'); for (const [s, ex] of rows) W.add(s, ex.map(principalOf)); return W; };
  const exOf = (W, s) => { const g = W.grants.find((x) => x.subject === s); return g ? ((W.rowOf(g.id) || {}).except || []).map(pkOf).sort() : null; };
  const verdict = (W, m, groupIds) => { const v = GM.admits(W.grants.map((g) => W.rowOf(g.id)).filter(Boolean), { conversationKey: m, groupIds }); return v.ok ? 'ok' : v.code; };
  const addEx = (d, k) => { const r = d.innerRows().find((n) => n.dataset.key === k && !n._cls.includes('pp-on')); if (r) r.click(); return !!r; };
  // (a) MAJOR 2 — Team (除了 Cee) + Two (Cee a member): Cee ✕-ed, Team revoked, Ops granted, Cee added back ⇒ Two takes it too
  { const W = seed([['group:g-team', ['session:cid-cee']], ['group:g-two', []]]);
    const d = open(W.key(), W.routes);
    const x = d.chipX('session:cid-cee'); if (x) x.click();
    const t = d.row('group:g-team'), o = d.row('group:g-ops');
    if (t && o) { t.click(); o.click(); }
    const back = addEx(d, 'session:cid-cee');
    const only = d.only(), chips = d.chips();
    await d.save();
    ok(!!x && !!t && !!o && gateOf(back) && J(chips) === J(['session:cid-cee']) && !only && J(exOf(W, 'group:g-two')) === J(['conversation:cid-cee']) && J(exOf(W, 'group:g-ops')) === J(['conversation:cid-cee']) && !W.grants.some((g) => g.subject === 'group:g-team') && verdict(W, 'cid-cee', ['g-team', 'g-two']) !== 'ok', '(a) MAJOR 2 — Team (除了 Cee) + Two: Cee ✕-ed, Team revoked, Ops granted, Cee added back to the row ⇒ the add reaches EVERY picked grant (no «only» line): Two AND Ops are written with except [Cee], Cee refused (dd04ecdae: a «restore» carried by Ops alone — «Cee is left out of Ops only», Two kept none, Cee in through Two)', { only, chips, reqs: reqs(d.P), cee: verdict(W, 'cid-cee', ['g-team', 'g-two']) }); }
  // (b) MINOR 1 — Team (除了 Cee) revoked, Ops granted: Cee is SAID going and Ops is written with none
  { const W = seed([['group:g-team', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const t = d.row('group:g-team'), o = d.row('group:g-ops');
    if (t && o) { t.click(); o.click(); }
    const said = d.said(), chips = d.chips(), nl = d.line('vw-ak-except-new');
    await d.save();
    ok(!!t && !!o && said === 'Cee will no longer be excluded' && J(chips) === J([]) && !nl && J(exOf(W, 'group:g-ops')) === J([]), '(b) MINOR 1 — Team (除了 Cee) revoked, Ops granted: «Cee will no longer be excluded» stays said, no chip, no «…too» line; Ops is written with except [] (dd04ecdae: the chip came back and Ops was written except [Cee] — a member nobody placed there)', { said, chips, line: nl, reqs: reqs(d.P) }); }
  // (c) …a group exception the same: All agents (除了 Ops) revoked, Team granted ⇒ Team written with none
  { const W = seed([['everyone:*', ['group:g-ops']]]);
    const d = open(W.key(), W.routes);
    const a = d.row('everyone:*'), t = d.row('group:g-team');
    if (a && t) { a.click(); t.click(); }
    const said = d.said();
    await d.save();
    ok(!!a && !!t && said === 'Ops will no longer be excluded' && J(exOf(W, 'group:g-team')) === J([]), '(c) MINOR 1 — All agents (除了 Ops) revoked, Team granted: «Ops will no longer be excluded»; Team is written with except [] (dd04ecdae: Team took «除了 Ops» — Team members also in Ops lose the key)', { said, reqs: reqs(d.P) }); }
  // (d) …it rejoins with its storing grant: Team picked again while Ops is added ⇒ the chip is back and Ops takes it (said so)
  { const W = seed([['group:g-team', ['session:cid-cee']]]);
    const d = open(W.key(), W.routes);
    const t = d.row('group:g-team'), o = d.row('group:g-ops');
    if (t && o) { t.click(); o.click(); t.click(); }
    const chips = d.chips(), nl = d.line('vw-ak-except-new');
    await d.save();
    ok(!!t && !!o && J(chips) === J(['session:cid-cee']) && nl === 'Cee will be left out of Ops too' && J(exOf(W, 'group:g-ops')) === J(['conversation:cid-cee']) && J(exOf(W, 'group:g-team')) === J(['conversation:cid-cee']), '(d) …Team picked again (Ops added meanwhile): «除了：Cee» is back with the grant that stores it, «Cee will be left out of Ops too», Ops written with except [Cee]', { chips, line: nl, reqs: reqs(d.P) }); }
  // (e) CONTROL: Cee ✕-ed and added back while Team (which stores it) is picked ⇒ as stored — not dirty, nothing posted
  { const W = seed([['group:g-team', ['session:cid-cee']], ['group:g-two', []]]);
    const d = open(W.key(), W.routes);
    const x = d.chipX('session:cid-cee'); if (x) x.click();
    const back = addEx(d, 'session:cid-cee');
    const dirty = d.dirty(), only = d.only();
    await d.save();
    ok(!!x && gateOf(back) && !dirty && only === 'Cee is left out of Team only' && !reqs(d.P).length, '(e) CONTROL: Cee ✕-ed and added back while Team (which stores it) is picked: as stored — «Cee is left out of Team only», not dirty, nothing posted', { dirty, only, reqs: reqs(d.P) }); }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// r11 — the .370 mirror (run 41359602824): the FAST job red on ⑫(c) at runner load 6.4→6.8 (int361: 8 of 30 under 6 parallel —
// ⑫(c), ⑯(a), (b)s — every one a leg that reads its page's exact request list after a Save). The cause, measured: the Notify
// editor's debounced estimate (250 ms, never cancelled on close) fired into whichever page was current — on a slow runner an
// early automation / browser leg's. ㉕ pins the harness's own isolation; the starved-loop CONTROL runs the whole suite with
// HX_STARVE_MS swept (logs/r11/starve-*.log).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
console.log('㉕ r11: the harness — a page never receives a request another leg\'s dialog left behind; a Save is looked at once it settled');
{
  const A = newPage({ routes: async () => ({ ok: true }) });
  setTimeout(() => { globalThis.__hx.fetchJson('/api/channels/a1/c1/estimate', { method: 'POST', body: '{}' }); }, 5);   // a debounced request the dialog never cancels
  const B = newPage({ routes: async () => ({ ok: true }) });
  { const t0 = Date.now(); while (Date.now() - t0 < 15) { /* the loop held past the debounce, as on a loaded runner */ } }
  await new Promise((r) => realSetTimeout(r, 10));
  await settledOf(B);
  ok(gateOf(A.gone) && !A.posts.length && !B.posts.length, '(a) a timer page A left behind (a 5 ms debounced request) is cleared when page B opens — B never receives it, even with the loop held past it (88d8189cd: it reached B — the mirror\'s ⑫(c))', { a: A.posts.map((q) => q.url), b: B.posts.map((q) => q.url) });
  const C = newPage({ routes: async (url) => { for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); return { ok: true, url }; } });
  const late = (async () => { await new Promise((r) => setImmediate(r)); return globalThis.__hx.fetchJson('/api/automation/grants/ag-x', { method: 'DELETE' }); })();
  const done = await settledOf(C);
  ok(gateOf(done) && C.posts.length === 1 && C.inflight === 0 && !!(await late), '(b) settledOf waits for the Save\'s OWN requests — one that answers three turns later is recorded and answered before the leg looks (one timer tick was the old wait)', { posts: C.posts.map((q) => q.url), inflight: C.inflight });
}

// ═══ ㉖ B-f212 — the vault «Who may use»: a landed Save leaves the picker on the hub's row; the ends count from the landed Save ═══
// r11's two follow-ups (lane vault-standing-request): (1) a member the hub SWEPT at a Save (its only scope an ended 1-hour window,
// pruned) stayed picked — the next Save posted it as new to the row and asked for its hosts; (2) a chosen end counted from each
// Save — a repeated Save (the row landed, the policy did not) re-posted the row with LATER ends. The REAL dialog; the REDs are
// the same dialog bundled with each fix taken back.
console.log('㉖ B-f212: vault «Who may use» — a swept member leaves the picker at the landed Save; a repeated Save posts the SAME ends (they count from the landed Save; r13: a Save the owner changed counts from its press)');
{
  const realWas = globalThis.__hx.real; globalThis.__hx.real = false;   // the read (r1): ㉖ reads the STUB picker's state (⑧–⑪ left the real one on)
  let vuBuilds = 0;
  async function bundleVU(mutate = null) {
    const lib = path.join(REPO, 'src/lib'), file = path.join(lib, 'vault-use-row.js');
    const stubs = { name: 'page-edge-vu', setup(b) {
      b.onResolve({ filter: /^\.\/(utils|i18n|principal-picker|build-version)\.js$/ }, (a) => (a.importer.startsWith(lib + path.sep) ? { path: path.join(lib, a.path.slice(2)), namespace: 'stub' } : undefined));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubOf(a.path), loader: 'js' }));
      b.onResolve({ filter: /^hx-real:/ }, (a) => ({ path: a.path.slice('hx-real:'.length) }));
      if (mutate) b.onLoad({ filter: /vault-use-row\.js$/ }, (a) => (a.path === file ? { contents: mutate(fs.readFileSync(file, 'utf8')), loader: 'js', resolveDir: lib } : undefined));
    } };
    const out = path.join(SCR, `vu-${++vuBuilds}.bundle.mjs`);
    await esbuild.build({ stdin: { contents: `export { showUseGrantDialog } from ${J(file)};`, resolveDir: lib, loader: 'js' }, bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], outfile: out, plugins: [stubs], logLevel: 'silent' });
    return (await import(pathToFileURL(out).href)).showUseGrantDialog;
  }
  const swap = (from, to) => (src) => anchored(src, from, to, 'B-f212 ㉖ RED');   // r13 (rule (b)): exactly once — through THE one door (scripts/scratch.mjs anchored: «ANCHOR GONE» / «ANCHOR NOT UNIQUE» by name)
  const VU_APP = { sidebar: { _webuiSessions: [['cid-ada', 'Ada'], ['cid-cee', 'Cee']].map(([id, name]) => ({ id: `w-${id}`, backendSessionId: id, name })), _tasks: [], _getSessionTaskGroups: () => [], getCustomName: () => '', _allSessions: [] } };
  const ENTRY = 'local:api-key#password';
  const sweepRoutes = (calls) => async (url, method, body) => {
    if (url === '/api/vault/use-grants' && method === 'POST') { calls.push(body); return { ok: true, use: { to: (body.to || []).filter((m) => Array.isArray(m.scopes) && m.scopes.length).map((m) => ({ ...m, principal: `conversation:${m.key}`, hosts: m.scopes.filter((sc) => sc.host).map((sc) => sc.host), scopes: m.scopes.map((sc) => (sc.command ? { kind: 'command', ...sc } : { kind: 'host', ...sc })) })), except: [] } }; }   // the hub's public row (publicFor's shape: hosts + kinded scopes); it prunes a member sent with no scope
    if (url === '/api/vault/use-policy') return { ok: false, code: 'not_written' };   // the policy half refused: the dialog stays open
    return method !== 'GET' ? { ok: true } : undefined;
  };
  const drive = async (show, { members, end = null }) => {
    const calls = [];
    const P = newPage({ routes: sweepRoutes(calls) });
    show({ id: ENTRY, label: 'API key', run: { use: { to: members, except: [], entryHosts: [] } } }, { app: VU_APP, refresh: () => { } });
    const pol = byCls(P.shell.body, 'vw-use-policy-in'), endSel = byCls(P.shell.body, 'vw-use-end'), err = byCls(P.shell.body, 'vault-secret-error');
    if (end) endSel.value = end;
    pol.value = 'Only for the staging deploy';
    const pressAt = Date.now();
    await saved(P, P.shell.opts.unsaved.save());
    const first = { posts: calls.length, picked: P.pickers[0] ? P.pickers[0].selected() : null, err: textOf(err) };
    await new Promise((r) => realSetTimeout(r, 15));   // the clock moves between the two presses
    await saved(P, P.shell.opts.unsaved.save());
    return { first, pressAt, posts: calls.length, picked: P.pickers[0] ? P.pickers[0].selected() : null, err: textOf(err), untils: calls.map((b) => (b.to || []).flatMap((m) => (m.scopes || []).map((sc) => sc.until || 0))) };
  };
  const now = Date.now();
  const ada = { kind: 'conversation', key: 'cid-ada', principal: 'conversation:cid-ada', name: 'Ada', hosts: ['api.example.com'], scopes: [{ kind: 'host', host: 'api.example.com', until: now + 30 * 86400e3 }] };
  const cee = { kind: 'conversation', key: 'cid-cee', principal: 'conversation:cid-cee', name: 'Cee', hosts: [], scopes: [{ kind: 'window', until: now - 60e3, expired: true }] };   // ONLY an ended 1-hour window: pruned at the Save
  const real = await bundleVU();
  const a = await drive(real, { members: [ada, cee] });
  ok(a.first.posts === 1 && !(a.first.picked || []).some((k) => k.includes('cid-cee')) && gateOf((a.first.picked || []).some((k) => k.includes('cid-ada'))) && verdictOf(/policy was not/.test(a.first.err)),
    '(a) the row lands with Cee SWEPT (the policy half refused, the dialog open): the picker holds the hub\'s row — Ada, no Cee', a.first);
  ok(a.posts === 1 && !/Name the hosts/.test(a.err), '(b) …so the repeated Save posts NO row again and asks nobody\'s hosts (only the policy is tried again)', { posts: a.posts, err: a.err });
  const r1 = await drive(await bundleVU(swap('return { selected: pk.selected, except: pk.except,', 'return { selected: prev.selected, except: pk.except,')), { members: [ada, cee] });   // the landing law's rowFields: the landed row's members ignored (the pick as pressed)
  ok(gateOf((r1.first.picked || []).some((k) => k.includes('cid-cee'))) && verdictOf(/Name the hosts (?:Cee|cid-cee) may use it for/.test(r1.err)), '(c) RED — the swept member left in the picker (r11\'s shape): the repeated Save asks «Name the hosts Cee may use it for»', { picked: r1.first.picked, err: r1.err });
  const b = await drive(real, { members: [ada], end: '8h' });
  ok(b.first.posts === 1 && b.posts === 1 && b.untils[0].length === 1 && b.untils[0][0] >= b.pressAt + 8 * 3600e3 && b.untils[0][0] <= Date.now() + 8 * 3600e3, '(d) «8 hours» chosen: 8 hours from the PRESS, posted ONCE — the repeated Save is the same row (its ends count from the first landed Save), never re-posted', b);
  const r2 = await drive(await bundleVU(swap('endId: endSel.value, endFrom: endsFrom() });', 'endId: endSel.value });')), { members: [ada], end: '8h' });   // stale-pins: kept — a RED control: the pre-B-f212 end (from each Save) restored on purpose
  ok(r2.posts === 2 && r2.untils[1][0] > r2.untils[0][0], '(e) RED — the end counted from each Save (r11\'s shape): the repeated Save re-posts the row with a LATER end', { posts: r2.posts, untils: r2.untils });
  // r13 (three readers of B-f212): the pin only says whether anything CHANGED since the row landed — a Save that CHANGES the row
  // (another end chosen later in the same open dialog) counts its ends from ITS press, never the first landing's; that landing
  // moves the pin, so the next repeated Save posts nothing again
  const drive2 = async (show, { routes = sweepRoutes, change = true } = {}) => {
    const calls = [];
    const P = newPage({ routes: routes(calls) });
    show({ id: ENTRY, label: 'API key', run: { use: { to: [ada], except: [], entryHosts: [] } } }, { app: VU_APP, refresh: () => { } });
    const pol = byCls(P.shell.body, 'vw-use-policy-in'), endSel = byCls(P.shell.body, 'vw-use-end');
    endSel.value = '8h'; pol.value = 'Only for the staging deploy';
    await saved(P, P.shell.opts.unsaved.save());   // the row lands; the policy half refused: the dialog stays open
    await new Promise((r) => realSetTimeout(r, 15));
    if (change) endSel.value = '30d';   // the owner chooses another end in the same open dialog (else: nothing the owner changed)
    const press2 = Date.now();
    await saved(P, P.shell.opts.unsaved.save());
    await new Promise((r) => realSetTimeout(r, 15));
    await saved(P, P.shell.opts.unsaved.save());   // a repeated Save of what landed
    return { posts: calls.length, press2, untils: calls.map((b) => (b.to || []).flatMap((m) => (m.scopes || []).map((sc) => sc.until || 0))) };
  };
  const f = await drive2(real);
  ok(f.posts >= 2 && f.untils[1].length === 1 && f.untils[1][0] >= f.press2 + 30 * 86400e3, '(f) r13: another end chosen after the row landed ⇒ the row posts again with «30 days» counted from THAT press (not from the first landing)', f);
  ok(f.posts === 2, '(g) r13: …and the next repeated Save posts nothing (the landing moved the pin)', { posts: f.posts });
  const pinFrom = '    if (endPin != null && !p.error && p.changed && inputsOf() !== landedInputs) { saveAt = Date.now(); p = planOf(); }\n';
  const pinMove = 'landRow(r, base); endPin = at; landedInputs = inputsKeyOf(clean); previewNow(); }';
  const srcVU = fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf8');
  ok(srcVU.split(pinFrom).length === 2 && srcVU.split(pinMove).length === 2, 'the RED controls\' plants are where they claim: the changed Save\'s own instant, and the landing that moves the pin — each once', { from: srcVU.split(pinFrom).length - 1, move: srcVU.split(pinMove).length - 1 });
  const rf = await drive2(await bundleVU(swap(pinFrom, '')));
  ok(rf.posts === 2 && rf.untils[1][0] < rf.press2 + 30 * 86400e3, '(h) RED — the pin applied to a Save that CHANGES the row (B-f212\'s shape): «30 days» counted from the first landing, short of 30 days from the press', rf);
  const rg = await drive2(await bundleVU(swap(pinMove, 'landRow(r, base); if (endPin == null) { endPin = at; landedInputs = inputsKeyOf(clean); } previewNow(); }')));   // stale-pins: kept — a RED control: the pin set only at the first landing, restored on purpose
  ok(rg.posts === 3, '(i) RED — the pin kept at the FIRST landing: the repeated Save after the changed one posts the row a third time', { posts: rg.posts, untils: rg.untils });
  // r13 (the shoulds' read): a change the HUB made is no reason to count anew — an older hub answers a landed Save WITHOUT the
  // row (every next Save then posts the row whole): with nothing the owner changed, the repeated Save posts the SAME ends
  const noUseRoutes = (calls) => async (url, method, body) => {
    if (url === '/api/vault/use-grants' && method === 'POST') { calls.push(body); return { ok: true }; }   // no `use` in the answer
    if (url === '/api/vault/use-policy') return { ok: false, code: 'not_written' };
    return method !== 'GET' ? { ok: true } : undefined;
  };
  const j = await drive2(real, { routes: noUseRoutes, change: false });
  ok(j.posts >= 2 && verdictOf(j.untils.every((u) => u.length === 1 && u[0] === j.untils[0][0])), '(j) r13: a hub answer with no row (an older hub) and nothing the owner changed ⇒ every repeated Save posts the SAME «8 hours» end', j);
  const inPlant = ' && inputsOf() !== landedInputs';
  ok(srcVU.split(inPlant).length === 2 && verdictOf(/try \{ plan = planNow\(\); \}/.test(srcVU)), 'the plant of (k) is where it claims (the owner\'s inputs, once), and the preview draws planNow — the Save\'s own plan', srcVU.split(inPlant).length - 1);
  const rk = await drive2(await bundleVU(swap(inPlant, '')), { routes: noUseRoutes, change: false });
  ok(rk.posts >= 2 && rk.untils[1][0] > rk.untils[0][0], '(k) RED — re-timed on ANY change (the hub\'s too): the repeated Save over an older hub posts a LATER end (B-f212\'s own fault back)', { posts: rk.posts, untils: rk.untils });
  // r14 (主开发's read of r13): an EDIT while the Save's post is in flight — the preview redraws the shared instant — the landing
  // pins THIS Save's own instant and the inputs it POSTED, so the owner's next Save (another end) counts from its own press
  const drive3 = async (show, { revert = false } = {}) => {
    const calls = [], base = sweepRoutes(calls); let during = null;
    const P = newPage({ routes: async (url, method, body) => { if (url === '/api/vault/use-grants' && method === 'POST' && during) { const d = during; during = null; await new Promise((r) => realSetTimeout(r, 15)); d(); } return base(url, method, body); } });
    show({ id: ENTRY, label: 'API key', run: { use: { to: [ada], except: [], entryHosts: [] } } }, { app: VU_APP, refresh: () => { } });
    const pol = byCls(P.shell.body, 'vw-use-policy-in'), endSel = byCls(P.shell.body, 'vw-use-end');
    endSel.value = '8h'; pol.value = 'Only for the staging deploy';
    during = () => { endSel.value = '30d'; endSel.fire('change'); };   // the owner picks another end while the post is in flight (the preview redraws)
    await saved(P, P.shell.opts.unsaved.save());   // «8 hours» lands; the policy half refused: the dialog stays open
    await new Promise((r) => realSetTimeout(r, 15));
    if (revert) { endSel.value = '8h'; endSel.fire('change'); }   // the owner takes the in-flight edit back: what landed is what the dialog says again
    const press2 = Date.now();
    await saved(P, P.shell.opts.unsaved.save());   // the owner's «30 days» (or, reverted, a repeated Save of what landed)
    return { edited: during === null, posts: calls.length, press2, untils: calls.map((b) => (b.to || []).flatMap((m) => (m.scopes || []).map((sc) => sc.until || 0))) };
  };
  const n3 = await drive3(real);
  ok(gateOf(n3.edited) && n3.posts === 2 && n3.untils[1].length === 1 && n3.untils[1][0] >= n3.press2 + 30 * 86400e3, '(n) r14: another end picked WHILE the first Save was in flight ⇒ the next Save posts «30 days» counted from its own press (the landing pinned what was posted)', n3);
  // the read of r14: the instant half on its own — an edit in flight TAKEN BACK before the next Save: that Save is a repeated Save of
  // what landed (ends from the press that posted it) ⇒ it posts NOTHING; RED (q): the landing pins the flight's instant (the shared one)
  const n4 = await drive3(real, { revert: true });
  ok(gateOf(n4.edited) && n4.posts === 1, '(p) r14: an end picked while the post was in flight, then taken back ⇒ the next Save posts nothing (the pin is the press that posted, not the flight)', n4);
  const rq = await drive3(await bundleVU(swap(pinMove, 'landRow(r, base); endPin = saveAt; landedInputs = inputsKeyOf(clean); previewNow(); }')), { revert: true });
  ok(gateOf(rq.edited) && rq.posts === 2 && rq.untils[1][0] > rq.untils[0][0], '(q) RED — the landing pins the shared instant (the preview\'s, during the flight): the taken-back Save re-posts the row with a LATER end (B-f212\'s own fault)', { posts: rq.posts, untils: rq.untils });
  ok(srcVU.split(pinMove).length === 2, 'the RED control\'s plant of (o) is where it claims: the landing pins the Save\'s own instant and inputs, once', srcVU.split(pinMove).length - 1);
  const ro = await drive3(await bundleVU(swap(pinMove, 'landRow(r, base); endPin = saveAt; landedInputs = inputsOf(); previewNow(); }')));   // stale-pins: kept — a RED control: r13's landing (the shared instant, the inputs as shown) restored on purpose
  ok(gateOf(ro.edited) && ro.posts === 2 && ro.untils[1][0] < ro.press2 + 30 * 86400e3, '(o) RED — the landing reads the shared instant and the inputs as the page shows them (r13): the in-flight edit counts as landed, the «30 days» count from the flight — short of 30 days from the press', { posts: ro.posts, untils: ro.untils, press2: ro.press2 });
  // r13 «also» (B-bc3b's read: the own-entry dialog words had only a picture) — the REAL dialog over an agent's OWN entry says a
  // grantee gets no card (another host is refused), and the «let the agent ask … --standing» line is not there (another
  // conversation's --standing ask is refused on it); an owner's entry keeps that line
  const dialogText = async (show, own) => {
    const P = newPage({ routes: sweepRoutes([]) });
    show({ id: own ? 'agent:cid-ada/deploy-key' : ENTRY, label: own ? 'Agent secret · deploy-key' : 'API key', run: { use: { to: [], except: [], entryHosts: [], ...(own ? { own: true } : {}) } } }, { app: VU_APP, refresh: () => { } });
    return textOf(P.shell.body);
  };
  const ownT = await dialogText(real, true), ownerT = await dialogText(real, false);
  ok(gateOf(/Another host, or a command that could go anywhere, is refused/.test(ownT)) && gateOf(/Another conversation sends an agent's value only to the hosts you name here/.test(ownT)) && !/Let the agent ask/.test(ownT) && gateOf(/Let the agent ask/.test(ownerT)) && gateOf(/\(a shell, a script\), still asks you\./.test(ownerT)) && !/still asks you/.test(ownT) && !/could go anywhere, is refused/.test(ownerT),   // the -moved2 restack: the hint and the ask line in lane ui-plain-words' words (no command name)
    '(l) r13: an agent\'s OWN entry — its dialog says another host is refused and shows no «Let the agent ask» line; an owner\'s entry says another host still asks you and keeps the ask line', { own: ownT.slice(0, 400), owner: /Let the agent ask/.test(ownerT) });
  const askPlant = '  if (!u.own) body.append(askAgent);';
  ok(srcVU.split(askPlant).length === 2, 'the RED control\'s plant of (m) is where it claims: the ask line held back on an own entry, once', srcVU.split(askPlant).length - 1);
  const ownR = await dialogText(await bundleVU(swap(askPlant, '  body.append(askAgent);')), true);
  ok(verdictOf(/Let the agent ask/.test(ownR)), '(m) RED — the dialog without the own-entry rule ⇒ an agent\'s own entry offers «Let the agent ask» (a road that is refused there)', ownR.slice(0, 200));
  // ═══ ㉗ B-f212 THE LANDING LAW (主开发 r281) — a landing never takes a person's unsaved pick ═══
  // What the person changed since the Save was pressed is kept over the landed row and stays unsaved; a dialog with an unsaved
  // edit is never closed by a landing (it asks, as the person's own close does); the same when the landing is another client's
  // save. THE TABLE and THE SEEDED LAW over src/lib/landing-merge.js (PURE), then the REAL dialog on a memory hub; every RED is
  // that code with one rule taken back, each plant proved first through anchored()
  console.log('㉗ B-f212: the landing law — the person\'s change since the press is kept over the landed row and stays unsaved; a landing never closes a dialog with an unsaved edit (it asks); the same for another client\'s save');
  const LMpath = path.join(REPO, 'src/lib/landing-merge.js');
  const LMsrc = fs.readFileSync(LMpath, 'utf8');
  const LM = await import(pathToFileURL(LMpath).href);
  const lmOf = async (src) => import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`);   // a mutant of the PURE module (it imports nothing)
  const setOf = (a) => [...new Set([...(a || [])].map(String))].sort();
  const sameF = (a, b) => J(Array.isArray(a) || Array.isArray(b) ? setOf(a) : a) === J(Array.isArray(a) || Array.isArray(b) ? setOf(b) : b);
  // [what, base, now, landed, clean, → fields, unsaved, moved]
  const TABLE = [
    ['nothing changed in flight: the page is what landed, clean', { s: ['A'], h: 'x' }, { s: ['A'], h: 'x' }, { s: ['A'], h: 'x' }, { s: ['A'], h: 'x' }, { s: ['A'], h: 'x' }, [], []],
    ['(a) a member picked in flight: kept over the landed row, unsaved', { s: ['A'] }, { s: ['A', 'C'] }, { s: ['A'] }, { s: ['A'] }, { s: ['A', 'C'] }, ['s'], []],
    ['a member taken out in flight: stays out, unsaved', { s: ['A', 'B'] }, { s: ['B'] }, { s: ['A', 'B'] }, { s: ['A', 'B'] }, { s: ['B'] }, ['s'], []],
    ['the hub swept B at the Save (an ended 1-hour window): B leaves, clean', { s: ['A', 'B'] }, { s: ['A', 'B'] }, { s: ['A'] }, { s: ['A', 'B'] }, { s: ['A'] }, [], ['s']],
    ['the hub swept B while C was picked in flight: B leaves, C stays, unsaved', { s: ['A', 'B'] }, { s: ['A', 'B', 'C'] }, { s: ['A'] }, { s: ['A', 'B'] }, { s: ['A', 'C'] }, ['s'], ['s']],
    ['B taken out in flight AND swept by the hub: out, clean', { s: ['A', 'B'] }, { s: ['A'] }, { s: ['A'] }, { s: ['A', 'B'] }, { s: ['A'] }, [], []],
    ['another client added D while C is picked here: both, unsaved', { s: ['A'] }, { s: ['A', 'C'] }, { s: ['A', 'D'] }, { s: ['A'] }, { s: ['A', 'C', 'D'] }, ['s'], ['s']],
    ['another client took A out, untouched here: out, clean', { s: ['A'] }, { s: ['A'] }, { s: [] }, { s: ['A'] }, { s: [] }, [], ['s']],
    ['the hosts typed in flight: kept, unsaved', { h: 'x' }, { h: 'y' }, { h: 'x' }, { h: 'q' }, { h: 'y' }, ['h'], []],
    ['another client\'s hosts, untouched here: followed, clean', { h: 'x' }, { h: 'x' }, { h: 'z' }, { h: 'x' }, { h: 'z' }, [], ['h']],
    ['both changed the hosts: the person\'s kept, unsaved', { h: 'x' }, { h: 'y' }, { h: 'z' }, { h: 'x' }, { h: 'y' }, ['h'], []],
    ['an edit in flight taken back before the landing: what landed, clean', { h: 'x' }, { h: 'x' }, { h: 'x' }, { h: 'q' }, { h: 'x' }, [], []],
    ['a field this landing does not carry (the policy, while only the row landed): shown as it is, its compare kept', { p: 'new' }, { p: 'new' }, {}, { p: 'old' }, { p: 'new' }, ['p'], []],
    ['a box unticked in flight: kept, unsaved', { o: true }, { o: false }, { o: true }, { o: true }, { o: false }, ['o'], []],
  ];
  const tableRun = (M) => TABLE.map(([what, base, now, landed, clean, want, unsaved, moved]) => { const L = M.landingOf({ base, now, landed, clean }); const good = Object.keys(want).every((f) => sameF(L.fields[f], want[f])) && J(setOf(L.unsaved)) === J(setOf(unsaved)) && J(setOf(L.moved)) === J(setOf(moved)); return { what, good, got: { fields: L.fields, unsaved: L.unsaved, moved: L.moved } }; });
  for (const r of tableRun(LM)) ok(verdictOf(r.good), `(t) ${r.what}`, r.got);
  // THE SEEDED LAW — every case judged by the law's own words, the facts judged printed
  const lawRun = (M, seeds = [7, 41, 212], n = 300) => {
    const U = ['A', 'B', 'C', 'D', 'E'], V = ['x', 'y', 'z'];
    const facts = { cases: 0, keptSet: 0, followedSet: 0, keptValue: 0, followedValue: 0, unsaved: 0, clean: 0, broken: [] };
    for (const seed of seeds) {
      let st = seed >>> 0; const rnd = () => { st = (st + 0x6D2B79F5) >>> 0; let x = st; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };   // mulberry32
      const sub = () => U.filter(() => rnd() < 0.5), val = () => V[Math.floor(rnd() * V.length)];
      for (let i = 0; i < n; i++) {
        const base = { s: sub(), h: val() }, now = rnd() < 0.3 ? { s: [...base.s], h: base.h } : { s: sub(), h: val() }, landed = { s: sub(), h: val() };
        const L = M.landingOf({ base, now, landed, clean: { s: [], h: '' } });
        const out = new Set(setOf(L.fields.s)), b = new Set(base.s), nw = new Set(now.s), ld = new Set(landed.s);
        facts.cases++;
        const bad = (law) => { if (facts.broken.length < 4) facts.broken.push({ law, seed, i, base, now, landed, fields: L.fields }); };
        for (const k of U) {
          const touched = b.has(k) !== nw.has(k);
          if (touched) { facts.keptSet++; if (out.has(k) !== nw.has(k)) bad('K: the person\'s set change is kept'); }
          else { facts.followedSet++; if (out.has(k) !== ld.has(k)) bad('F: an untouched key follows what landed'); }
        }
        if (now.h !== base.h) { facts.keptValue++; if (L.fields.h !== now.h) bad('K: the person\'s value is kept'); }
        else { facts.followedValue++; if (L.fields.h !== landed.h) bad('F: an untouched value follows what landed'); }
        const differs = !sameF(L.fields.s, landed.s) || L.fields.h !== landed.h;
        if (differs) facts.unsaved++; else facts.clean++;
        if (differs !== L.unsaved.length > 0 || !sameF(L.clean.s, landed.s) || L.clean.h !== landed.h) bad('U: unsaved ⇔ it differs from what landed; the compare is what landed');
        if (J(base.s.slice().sort()) === J(now.s.slice().sort()) && base.h === now.h && (L.unsaved.length || !sameF(L.fields.s, landed.s))) bad('N: nothing changed since the press ⇒ the page is exactly what landed');
        const again = M.landingOf({ base: L.clean, now: L.fields, landed, clean: L.clean });
        if (again.moved.length || !sameF(again.fields.s, L.fields.s) || again.fields.h !== L.fields.h) bad('I: the same landing again moves nothing');
      }
    }
    return facts;
  };
  const law = lawRun(LM);
  console.log(`    the law judged: ${law.cases} cases (seeds 7 / 41 / 212) — set keys the person changed ${law.keptSet}, untouched ${law.followedSet}; values the person changed ${law.keptValue}, untouched ${law.followedValue}; left unsaved ${law.unsaved}, clean ${law.clean}`);
  ok(law.cases === 900 && !law.broken.length && law.keptSet > 100 && law.followedSet > 100 && law.keptValue > 100 && law.followedValue > 100 && law.unsaved > 50 && law.clean > 50, '(t) THE SEEDED LAW: in every case the person\'s change is kept (K), what the person did not touch follows what landed (F), unsaved ⇔ it differs from what landed (U), no change ⇒ exactly what landed (N), the same landing again moves nothing (I) — and every branch was reached', law);
  // REDs of the PURE law: the landed SET wins over the pick (the row's fault (a)); the landed VALUE wins over the typing
  const setLoses = await lmOf(anchored(LMsrc, 'out = [...new Set([...keysOf(landed[f]).filter((k) => !removed.has(k)), ...added])];', 'out = keysOf(landed[f]);', '㉗ RED the landed set wins'));
  const valLoses = await lmOf(anchored(LMsrc, 'out = sameField(n, base[f]) ? landed[f] : n;', 'out = landed[f];', '㉗ RED the landed value wins'));
  const tS = tableRun(setLoses).filter((r) => !r.good).map((r) => r.what), lS = lawRun(setLoses);
  const tV = tableRun(valLoses).filter((r) => !r.good).map((r) => r.what), lV = lawRun(valLoses);
  ok(gateOf(tS.some((w) => w.startsWith('(a)'))) && verdictOf(lS.broken.some((x) => x.law.startsWith('K: the person\'s set'))), '(t) RED — the landed set wins (the row\'s fault (a)): the table\'s «(a) a member picked in flight» row and the law\'s K are red', { table: tS, law: lS.broken.slice(0, 1) });
  ok(gateOf(tV.some((w) => w.startsWith('the hosts typed in flight'))) && verdictOf(lV.broken.some((x) => x.law.startsWith('K: the person\'s value'))), '(t) RED — the landed value wins: the table\'s «the hosts typed in flight» row and the law\'s K are red', { table: tV, law: lV.broken.slice(0, 1) });

  // ── THE REAL DIALOG on a memory hub: POST /api/vault/use-grants writes the row and answers it (as the hub's door does), GET
  // /api/vault/contents lists it, the policy door keeps its words; `hold` runs inside a POST before it writes (the person's hands
  // while the Save is in flight), `getHold` holds a read's answer (taken when it was asked) until the test lets it go
  const ROSTER27 = [{ key: 'agent:cid-cee', kind: 'agent', id: 'cid-cee', name: 'Cee', groupIds: [], groupNames: [] }];
  const hubOf = (members, { policyOk = true } = {}) => {
    const H = { row: { to: members.map((m) => ({ ...m })), except: [], entryHosts: [] }, policy: '', posts: [], gets: 0, hold: null, getHold: null, getReply: null, gate: false, gates: [], log: [] };
    const useOf = () => ({ ...H.row, to: H.row.to.map((m) => ({ ...m })), ...(H.policy ? { policy: { text: H.policy } } : {}) });
    H.routes = async (url, method, body) => {
      if (url === '/api/vault/use-grants' && method === 'POST') {
        H.posts.push(body); H.log.push('post');
        if (H.hold) { const h = H.hold; H.hold = null; await h(); }
        if (H.gate) await new Promise((go) => H.gates.push({ body, go }));   // r365 (2): the post waits until the test lets it land — the hub writes in the order released
        H.row = { ...H.row, to: (body.to || []).filter((m) => Array.isArray(m.scopes) && m.scopes.length).map((m) => ({ ...m, principal: m.kind === 'group' ? `group:${m.id}` : `conversation:${m.key}`, hosts: m.scopes.filter((sc) => sc.host).map((sc) => sc.host), scopes: m.scopes.map((sc) => (sc.command ? { kind: 'command', ...sc } : { kind: 'host', ...sc })) })), except: [] };
        H.log.push('landed');
        return { ok: true, use: useOf() };
      }
      if (url === '/api/vault/use-policy') { H.log.push('policy'); if (!policyOk) return { ok: false, code: 'not_written' }; H.policy = body.text; return { ok: true }; }
      if (url === '/api/vault/contents' && method === 'GET' && H.getReply) { H.gets++; H.log.push('get'); return H.getReply(); }   // r365 (1): the hub's answer as the test sets it (unknown, refused, locked, gone)
      if (url === '/api/vault/contents' && method === 'GET') { H.gets++; H.log.push('get'); const asked = useOf(); if (H.getHold) { const h = H.getHold; H.getHold = null; await h(); } H.log.push('got'); return { ok: true, state: 'unlocked', rows: [{ id: ENTRY, label: 'API key', run: { use: asked } }] }; }
      return method !== 'GET' ? { ok: true } : undefined;
    };
    H.other = (to, { policy } = {}) => { H.row = { ...H.row, to: to.map((m) => ({ ...m })) }; if (policy !== undefined) H.policy = policy; };   // another client's save, written in the hub
    return H;
  };
  const wsApp = () => { const fns = []; return { app: { ...VU_APP, ws: { onGlobal: (fn) => { fns.push(fn); }, offGlobal: (fn) => { const i = fns.indexOf(fn); if (i >= 0) fns.splice(i, 1); } } }, notify: () => { for (const fn of fns.slice()) fn({ type: 'vault-contents' }); }, fns }; };
  const openL = (show, H, app = VU_APP, roster = ROSTER27) => {
    const P = newPage({ routes: H.routes, roster });
    show({ id: ENTRY, label: 'API key', run: { use: { to: H.row.to.map((m) => ({ ...m })), except: [], entryHosts: [] } } }, { app, refresh: () => { } });
    const q = (c) => byCls(P.shell.body, c);
    return { P, pk: P.pickers[0], hosts: q('vw-use-hosts'), end: q('vw-use-end'), pol: q('vw-use-policy-in'), dirty: () => !!P.shell.opts.unsaved.isDirty(), save: () => saved(P, P.shell.opts.unsaved.save()) };
  };
  const K_ADA = 'agent:cid-ada', K_CEE = 'agent:cid-cee';
  const keysTo = (b) => ((b && b.to) || []).map((m) => m.key).sort();
  const hostsTo = (b) => [...new Set(((b && b.to) || []).flatMap((m) => (m.scopes || []).map((sc) => sc.host).filter(Boolean)))].sort();
  // ONE mutant bundle for the dialog's REDs (the fast tier's sum: one esbuild build, not six) — each rule taken back behind its
  // own switch (globalThis.__f212red), each plant proved through anchored()
  const REDS = {
    base: ['landRow(r, base);', "landRow(r, globalThis.__f212red === 'base' ? fieldsNow() : base);"],   // the landing's base read AT the landing: every change counts as posted (fault (a))
    close: ['if (!unsavedNow()) { close();', "if (globalThis.__f212red === 'close' || !unsavedNow()) { close();"],   // a whole landing closes whatever is left (fault (b))
    hear: ['    app.ws.onGlobal(onContents);\n', "    if (globalThis.__f212red !== 'hear') app.ws.onGlobal(onContents);\n"],   // another client's save is never heard
    extra: ['if (fresh.length) {', "if (globalThis.__f212red !== 'extra' && fresh.length) {"],   // a member the picker has not seen is not joined to its rows
    stale: ['if (flying || at !== landings) owed = true;', "if (flying || (globalThis.__f212red !== 'stale' && at !== landings)) owed = true;"],   // a read older than a landing is taken as news
    flight: ['if (flying || reading) { owed = true; return; }', "if ((globalThis.__f212red !== 'flight' && flying) || reading) { owed = true; return; }"],   // a read is made while the Save is in flight
    one: ['if (!saving) {', "if (globalThis.__f212red === 'one' || !saving) {"],   // r365 (2): every press posts at once — two posts out, each landing its own reply
    unknown: [': !lu || lu.unknown || !Array.isArray(lu.to) ?', ": !lu || (globalThis.__f212red !== 'unknown' && lu.unknown) || !Array.isArray(lu.to) ?"],   // r365 (1): a row the hub could not read lands as an empty one
    pol: ['const polWas = polLanded, polNow = base.policy;', "const polWas = globalThis.__f212red === 'pol' ? ((u.policy && u.policy.text) || '') : polLanded, polNow = base.policy;"],   // the policy compared with the open's words, not what landed
    drawn: ['const v = hostsViewOf(ms), kept = describes(prev, ms);', "const v = hostsViewOf(ms), kept = globalThis.__f212red !== 'drawn' && describes(prev, ms);"],   // the hosts this dialog's own Save wrote redrawn from the landed row
    onlyrow: ['  const fieldsNow = () => Object.fromEntries(FIELDS.map((f) => [f.name, f.read()]));', "  if (globalThis.__f212red === 'onlyrow') FIELDS.splice(FIELDS.findIndex((f) => f.name === 'only'), 1);\n  const fieldsNow = () => Object.fromEntries(FIELDS.map((f) => [f.name, f.read()]));"],   // r513: «仅本组» left out of the dialog's field table
    stampedunread: ['let unread = !!u.unknown && revOfUse(u) == null;', "let unread = !!u.unknown && (globalThis.__f212red === 'stampedunread' || revOfUse(u) == null);"],   // the tracer: every unknown row blocked, a stamped one too
    stampless: ['...(rev != null ? { rev } : {})', "...(rev != null && globalThis.__f212red !== 'stampless' ? { rev } : {})"],   // ㉘: the Save sends no stamp (the release)
    refusal: ["if (r && r.code === 'row_changed' && r.use && Array.isArray(r.use.to) && !r.use.unknown && !r.use.unverified) {", "if (globalThis.__f212red !== 'refusal' && r && r.code === 'row_changed' && r.use && Array.isArray(r.use.to) && !r.use.unknown && !r.use.unverified) {"],   // ㉘: the hub's refusal is not landed
    gained: ["err.textContent = t('Someone changed who may use it while you were editing — this shows it as it is now, with your own changes kept; Save again to keep them') + (gained.length && typedValues ?", "err.textContent = t('Someone changed who may use it while you were editing — this shows it as it is now, with your own changes kept; Save again to keep them') + (globalThis.__f212red !== 'gained' && gained.length && typedValues ?"],   // r1260 (2): the line leaves out the gained member
    unread: ["    if (unread) { err.textContent = readFailed ? failWord : t('Who may use it is being read first — Save again once it shows'); readRow(); return false; }", "    if (globalThis.__f212red !== 'unread' && unread) { err.textContent = readFailed ? failWord : t('Who may use it is being read first — Save again once it shows'); readRow(); return false; }"],   // r1260 (3): a Save over a row that could not be read
    greyed: ["  if (unread) { stale.textContent = t('Who may use it could not be read just now — this shows it as last read'); stale.hidden = false; ready.then(", "  if (unread) { if (globalThis.__f212red === 'greyed') save.disabled = true; stale.textContent = t('Who may use it could not be read just now — this shows it as last read'); stale.hidden = false; ready.then("],   // r1423: the tip before — the Save greyed at the open
    failwords: ["err.textContent = readFailed ? failWord : t('Who may use it is being read first — Save again once it shows');", "err.textContent = readFailed && globalThis.__f212red !== 'failwords' ? failWord : t('Who may use it is being read first — Save again once it shows');"],   // r1423: a read that keeps failing still says «being read»
    stalewords: ['if (err.textContent) err.textContent = failWord;', "if (err.textContent && globalThis.__f212red !== 'stalewords') err.textContent = failWord;"],   // the tracer: a press's «being read» left standing after its read failed
    remedy: ["failWord = locked || (listed && !x) ? word : t('Who may use it could not be read — nothing was saved; close it and open it again (it stays as it is)');", "failWord = globalThis.__f212red !== 'remedy' && (locked || (listed && !x)) ? word : t('Who may use it could not be read — nothing was saved; close it and open it again (it stays as it is)');"],   // the tracer: a locked vault told to close and open it again   // r1260 (3): a Save over a row that could not be read
    readrev: ['rev = revOfUse(lu); land(clean, rowFields(lu, clean, { policy: true }));', "if (globalThis.__f212red !== 'readrev') rev = revOfUse(lu); land(clean, rowFields(lu, clean, { policy: true }));"],   // round lens 3: the re-read keeps the old stamp
    landrev: ['stale.hidden = true; rev = revOfUse(lu); }   // the hub just answered the row', "stale.hidden = true; if (globalThis.__f212red !== 'landrev') rev = revOfUse(lu); }   // the hub just answered the row"],   // round lens 3: a landed Save keeps the old stamp
    kept: ['keptPress = null; if (refused) return false; return doSave();', "keptPress = null; if (refused && globalThis.__f212red !== 'kept') return false; return doSave();"],   // ㉘ (the read): a press kept over a refusal posts at once
    undecided: ['{ undecided: undecidedNow })', "{ undecided: globalThis.__f212red !== 'undecided' && undecidedNow })"],   // r3130 MUST 2: today's plan — an undecided row's Save with no edit posts nothing
    undecidedlive: ["if (lu) undecidedNow = lu.unverifiedWhy === 'marks_undecided';", "if (lu && globalThis.__f212red !== 'undecidedlive') undecidedNow = lu.unverifiedWhy === 'marks_undecided';"],   // r3130 MUST 2: the open's «undecided» kept after the row landed
    lockedword: ['|| !!(lu && lu.unverified && !lu.unverifiedWhy);', "|| !!(lu && lu.unverified && (globalThis.__f212red === 'lockedword' || !lu.unverifiedWhy));"],   // r3130 MUST 2: today's reader — every unverified row read as «the vault is locked»
    off: ['offContents = () => { try { app.ws.offGlobal(onContents); } catch { } };', "offContents = () => { if (globalThis.__f212red === 'off') return; try { app.ws.offGlobal(onContents); } catch { } };"],   // the listener outlives the dialog
  };
  const mutantVU = await bundleVU((src) => Object.entries(REDS).reduce((acc, [name, [from, to]]) => anchored(acc, from, to, `㉗ RED ${name}`), src));
  const asRed = async (name, fn) => { globalThis.__f212red = name; try { return await fn(mutantVU); } finally { globalThis.__f212red = null; } };
  // (a) + (b): a member picked while the Save's post is in flight
  const inFlightPick = async (show) => {
    const H = hubOf([ada]);
    const d = openL(show, H);
    d.end.value = '8h'; d.end.fire('change');   // the row changes: «8 hours»
    H.hold = () => { d.pk.pick([K_ADA, K_CEE]); };   // the person picks Cee while the post is in flight
    const said = await d.save();
    const after = { picked: setOf(d.pk.selected()), dirty: d.dirty(), closed: d.P.closed, asks: d.P.asks, said, posted: keysTo(H.posts[0]), stored: H.row.to.map((m) => m.key) };
    const said2 = await d.save();   // the person's own Save of what is left (the ask's Save, or the dialog's)
    return { ...after, second: { posts: H.posts.length, posted: keysTo(H.posts[1]), closed: d.P.closed, said: said2, dirty: d.dirty() } };
  };
  const fa = await inFlightPick(real);
  ok(J(fa.posted) === J(['cid-ada']) && J(fa.stored) === J(['cid-ada']) && J(fa.picked) === J([K_ADA, K_CEE]) && verdictOf(fa.dirty), '(a) a member picked WHILE the Save is in flight is KEPT over the landed row (Ada landed; Ada + Cee picked) and stays UNSAVED', fa);
  ok(fa.closed === 0 && fa.asks === 1 && fa.said === 'what you changed while it was saving', '(b) …and the landing does not close the dialog over it: it ASKS, as the person\'s own close does (the ask\'s Save hears «what you changed while it was saving»)', fa);
  ok(fa.second.posts === 2 && J(fa.second.posted) === J(['cid-ada', 'cid-cee']) && fa.second.closed === 1 && fa.second.said === true && !fa.second.dirty, '(a) …the next Save posts Cee too, lands clean and closes', fa.second);
  const ra = await asRed('base', inFlightPick);
  ok(!ra.picked.includes(K_CEE) && ra.closed === 1, '(a) RED — the landing\'s base read at the landing (every change taken as posted): Cee reset by the landed row and the dialog closed', ra);
  const rb = await asRed('close', inFlightPick);
  ok(gateOf(rb.picked.includes(K_CEE)) && rb.closed === 1 && rb.asks === 0, '(b) RED — a whole landing closes whatever is left: the dialog closed over Cee, no ask', rb);
  // CONTROL: no edit in flight ⇒ the landing closes the dialog as before, no ask
  {
    const H = hubOf([ada]);
    const d = openL(real, H);
    d.end.value = '8h'; d.end.fire('change');
    const said = await d.save();
    ok(said === true && d.P.closed === 1 && d.P.asks === 0 && H.posts.length === 1, '(b) CONTROL — nothing changed in flight: the landing closes the dialog, no ask', { said, closed: d.P.closed, asks: d.P.asks });
  }
  // (a) for words and a box's kin: the hosts typed in flight, the policy typed in flight (the row and the policy both land)
  {
    const H = hubOf([ada]);
    const d = openL(real, H);
    d.end.value = '8h'; d.end.fire('change'); d.pol.value = 'Words A';
    H.hold = () => { d.hosts.value = 'b.example'; d.hosts.fire('input'); d.pol.value = 'Words B'; };
    const said = await d.save();
    ok(J(hostsTo(H.posts[0])) === J(['api.example.com']) && H.policy === 'Words A' && d.hosts.value === 'b.example' && d.pol.value === 'Words B' && gateOf(d.dirty()) && d.P.closed === 0 && d.P.asks === 1, '(a) the hosts and the policy typed in flight are KEPT (the row landed with api.example.com, the policy with «Words A») and stay unsaved; the dialog asks', { posted: hostsTo(H.posts[0]), policy: H.policy, hosts: d.hosts.value, pol: d.pol.value, dirty: d.dirty(), closed: d.P.closed, asks: d.P.asks, said });
    const before = d.P.posts.filter((q) => q.url === '/api/vault/use-policy').length;
    await d.save();
    const pols = d.P.posts.filter((q) => q.url === '/api/vault/use-policy').map((q) => q.body.text);
    ok(H.posts.length === 2 && J(hostsTo(H.posts[1])) === J(['b.example']) && J(pols.slice(before)) === J(['Words B']) && d.P.closed === 1, '(a) …the next Save posts the row with b.example and the policy «Words B» — the policy compared against what LANDED («Words A»), not the open\'s', { posts: H.posts.length, hosts: hostsTo(H.posts[1]), pols });
  }
  // MULTI-CLIENT: another client's save lands in an open dialog by the same law (its base: what this dialog last knew)
  const otherSave = async (show) => {
    const H = hubOf([ada]);
    const w = wsApp();
    const d = openL(show, H, w.app);
    d.pk.pick([K_ADA, K_CEE]);   // the person picks Cee — unsaved
    H.other([{ ...ada, hosts: ['b.example'], scopes: [{ kind: 'host', host: 'b.example', until: now + 30 * 86400e3 }] }], { policy: 'Other words' });   // another client's save: Ada for b.example, a policy
    w.notify(); await settledOf(d.P);
    const after = { gets: H.gets, picked: setOf(d.pk.selected()), hosts: d.hosts.value, pol: d.pol.value, dirty: d.dirty(), closed: d.P.closed, asks: d.P.asks };
    await d.save();
    return { ...after, posted: keysTo(H.posts[0]), postedHosts: hostsTo(H.posts[0]), polPosts: d.P.posts.filter((q) => q.url === '/api/vault/use-policy').length, listeners: w.fns.length, closedAfter: d.P.closed };
  };
  const fm = await otherSave(real);
  ok(fm.gets === 1 && J(fm.picked) === J([K_ADA, K_CEE]) && gateOf(fm.dirty) && fm.closed === 0 && fm.asks === 0, 'MULTI-CLIENT: another client\'s save lands in the open dialog (its notify ⇒ ONE read of the row): Cee, picked here, is KEPT and stays unsaved; the dialog never closes', fm);
  ok(fm.hosts === 'b.example' && fm.pol === 'Other words', 'MULTI-CLIENT: …what the person did not touch FOLLOWS the other client\'s save (the hosts b.example, the policy «Other words»)', fm);
  ok(J(fm.posted) === J(['cid-ada', 'cid-cee']) && J(fm.postedHosts) === J(['b.example']) && fm.polPosts === 0 && fm.closedAfter === 1 && fm.listeners === 0, 'MULTI-CLIENT: …the next Save posts Ada and Cee for b.example (never the stale api.example.com), no policy (it is what landed); the listener leaves with the dialog', fm);
  const rm = await asRed('hear', otherSave);
  ok(rm.gets === 0 && J(rm.postedHosts) === J(['api.example.com']), 'MULTI-CLIENT RED — the dialog deaf to another client\'s save: the next Save posts the stale api.example.com over it', rm);
  const rpol = await asRed('pol', otherSave);
  ok(rpol.polPosts === 1, 'MULTI-CLIENT RED — the policy compared with the words at the open, not what landed: the next Save posts «Other words» again', { polPosts: rpol.polPosts });
  const roff = await asRed('off', otherSave);
  ok(roff.listeners === 1, 'MULTI-CLIENT RED — the listener kept when the dialog closes: it outlives the dialog', { listeners: roff.listeners });
  // MULTI-CLIENT: a member the picker has not seen (another client granted Zed) joins its rows — the next Save keeps Zed
  const zedSave = async (show) => {
    const H = hubOf([ada]);
    const w = wsApp();
    const d = openL(show, H, w.app);
    const zed = { kind: 'conversation', key: 'cid-zed', principal: 'conversation:cid-zed', name: 'Zed', hosts: ['api.example.com'], scopes: [{ kind: 'host', host: 'api.example.com', until: now + 30 * 86400e3 }] };
    H.other([ada, zed]);
    w.notify(); await settledOf(d.P);
    const after = { picked: setOf(d.pk.selected()), dirty: d.dirty() };
    d.end.value = '8h'; d.end.fire('change');
    await d.save();
    return { ...after, posted: keysTo(H.posts[0]) };
  };
  const fz = await zedSave(real);
  ok(gateOf(fz.picked.includes('agent:cid-zed')) && !fz.dirty && J(fz.posted) === J(['cid-ada', 'cid-zed']), 'MULTI-CLIENT: a member the picker had not seen (Zed, granted elsewhere) joins it, clean — and the next Save keeps Zed', fz);
  const rz = await asRed('extra', zedSave);
  ok(!rz.posted.includes('cid-zed'), 'MULTI-CLIENT RED — the unseen member not joined to the picker\'s rows: the next Save drops Zed', rz);
  // A READ AND A SAVE: a read that began before this dialog's own landing answers with the row as it WAS — read again, never
  // taken as news; a notify while the Save's post is in flight reads only after it landed
  const staleRead = async (show) => {
    const H = hubOf([ada], { policyOk: false });   // the policy half refused: the dialog stays open after the row lands
    const w = wsApp();
    const d = openL(show, H, w.app);
    d.pol.value = 'Only for the staging deploy';
    d.hosts.value = 'c.example'; d.hosts.fire('input');
    let release = null; H.getHold = () => new Promise((r) => { release = r; });
    w.notify();   // a notify: the dialog's read is asked NOW (it answers api.example.com, held)
    for (let i = 0; i < 200 && !release; i++) await new Promise((r) => setImmediate(r));
    const p = d.P.shell.opts.unsaved.save();   // the Save presses while that read is out
    for (let i = 0; i < 2000 && !H.log.includes('policy'); i++) await new Promise((r) => setImmediate(r));
    const landedFirst = H.log.includes('landed') && !H.log.includes('got');
    if (release) release();
    await saved(d.P, p);
    return { landedFirst, held: !!release, gets: H.gets, hosts: d.hosts.value, stored: hostsTo({ to: H.row.to }), log: H.log.join(' ') };
  };
  const fs1 = await staleRead(real);
  ok(gateOf(fs1.held) && gateOf(fs1.landedFirst) && fs1.gets === 2 && fs1.hosts === 'c.example' && J(fs1.stored) === J(['c.example']), 'A READ AND A SAVE: the read asked before the Save landed answers the OLD row after it — read again (2 reads), the dialog keeps c.example as landed', fs1);
  const rs1 = await asRed('stale', staleRead);
  ok(gateOf(rs1.landedFirst) && rs1.hosts === 'api.example.com', 'RED — the older read taken as news: the dialog shows the OLD api.example.com over the row that landed', rs1);
  const flightRead = async (show) => {
    const H = hubOf([ada], { policyOk: false });
    const w = wsApp();
    const d = openL(show, H, w.app);
    d.pol.value = 'Only for the staging deploy';
    d.end.value = '8h'; d.end.fire('change');
    H.hold = () => { w.notify(); };   // a notify while the post is in flight (the hub's own, for this Save)
    await d.save();
    await settledOf(d.P);
    return { log: H.log.join(' '), gets: H.gets };
  };
  const ff = await flightRead(real);
  ok(verdictOf(/^post landed policy get got$/.test(ff.log)), 'A READ AND A SAVE: a notify while the Save\'s post is in flight ⇒ the read is made only after the Save is done (post · landed · policy · get)', ff);
  const rf1 = await asRed('flight', flightRead);
  ok(verdictOf(/^post get/.test(rf1.log)), 'RED — a read made while the Save is in flight: post · get … (the read raced the Save)', rf1);
  // r365's should: THE REMOVAL IN FLIGHT on the real dialog (the direction where a person believes an access was taken away)
  const ceeM = { kind: 'conversation', key: 'cid-cee', principal: 'conversation:cid-cee', name: 'Cee', hosts: ['api.example.com'], scopes: [{ kind: 'host', host: 'api.example.com', until: now + 30 * 86400e3 }] };
  const inFlightTakeOut = async (show) => {
    const H = hubOf([ada, ceeM]);
    const d = openL(show, H);
    d.end.value = '8h'; d.end.fire('change');
    H.hold = () => { d.pk.pick([K_ADA]); };   // the person takes Cee OUT while the post (Ada + Cee) is in flight
    const said = await d.save();
    const after = { picked: setOf(d.pk.selected()), dirty: d.dirty(), closed: d.P.closed, asks: d.P.asks, said, posted: keysTo(H.posts[0]), stored: H.row.to.map((m) => m.key).sort() };
    await d.save();
    return { ...after, second: { posted: keysTo(H.posts[1]), stored: H.row.to.map((m) => m.key).sort(), closed: d.P.closed } };
  };
  const fo = await inFlightTakeOut(real);
  ok(J(fo.posted) === J(['cid-ada', 'cid-cee']) && J(fo.picked) === J([K_ADA]) && gateOf(fo.dirty) && fo.closed === 0 && fo.asks === 1, '(a) a member taken OUT while the Save is in flight stays OUT over the landed row (Ada + Cee landed), unsaved — the dialog asks, never closes', fo);
  ok(J(fo.second.posted) === J(['cid-ada']) && J(fo.second.stored) === J(['cid-ada']) && fo.second.closed === 1, '(a) …and the next Save posts Ada alone: the hub holds what the dialog showed', fo.second);
  const ro2 = await asRed('base', inFlightTakeOut);
  ok(gateOf(ro2.picked.includes(K_CEE)) && ro2.closed === 1, '(a) RED — the landing\'s base read at the landing: Cee put back by the landed row and the dialog closed as saved', ro2);
  // r365 (1): A ROW THAT COULD NOT BE READ IS NOT AN EMPTY ROW — the dialog's read answered unknown / refused / locked / unverified /
  // gone while the person has a pick: nothing is unpicked, the line says it, the next Save posts the person's own state
  const STALE = 'vw-use-stale';
  const unreadable = async (show, reply, { reread = false } = {}) => {
    const H = hubOf([ada]);
    const w = wsApp();
    const d = openL(show, H, w.app);
    d.pk.pick([K_ADA, K_CEE]);
    H.getReply = reply;
    w.notify(); await settledOf(d.P);
    const note = byCls(d.P.shell.body, STALE);
    const after = { picked: setOf(d.pk.selected()), note: textOf(note), shown: !!note && !note.hidden, dirty: d.dirty() };
    if (reread) {   // the row read again as the hub holds it: the line goes, the person's pick stays
      H.getReply = null;
      w.notify(); await settledOf(d.P);
      return { ...after, cleared: !!note && note.hidden, pickedAfter: setOf(d.pk.selected()) };
    }
    await d.save();   // the next Save, right after the read that could not be taken
    return { ...after, posted: keysTo(H.posts[0]) };
  };
  const READS = [
    ['the row marked unknown (empty lists)', () => ({ ok: true, state: 'unlocked', rows: [{ id: ENTRY, label: 'API key', run: { use: { unknown: true, to: [], except: [] } } }] }), /could not be read just now/],
    ['a refused read', () => ({ ok: false, code: 'not_read' }), /could not be read just now/],
    ['a locked vault', () => ({ ok: false, code: 'vault_locked' }), /The vault is locked/],
    ['an unverified row (a locked vault cannot verify it)', () => ({ ok: true, state: 'unlocked', rows: [{ id: ENTRY, label: 'API key', run: { use: { unverified: true, to: [], except: [] } } }] }), /The vault is locked/],
    ['the entry gone', () => ({ ok: true, state: 'unlocked', rows: [] }), /«API key» was removed from the vault/],
  ];
  for (const [what, reply, words] of READS) {
    const u1 = await unreadable(real, reply), u2 = await unreadable(real, reply, { reread: true });
    ok(J(u1.picked) === J([K_ADA, K_CEE]) && gateOf(u1.shown) && gateOf(words.test(u1.note)) && gateOf(u1.dirty) && J(u1.posted) === J(['cid-ada', 'cid-cee']), `r365 (1) ${what}: the landing is NOT taken — nothing unpicked, the dialog says «${u1.note}», the next Save posts the person's own Ada + Cee`, u1);
    ok(gateOf(u2.shown) && gateOf(u2.cleared) && J(u2.pickedAfter) === J([K_ADA, K_CEE]), `r365 (1) ${what}: …a good read of the row clears the line, the person's pick kept`, u2);
  }
  const ru = await asRed('unknown', (show) => unreadable(show, READS[0][1]));
  ok(!ru.picked.includes(K_ADA) && !ru.shown && !ru.posted.includes('cid-ada'), 'r365 (1) RED — the unknown row read as empty: Ada unpicked with no word, and the next Save removes Ada\'s access', ru);
  // r365 (2): ONE SAVE IN FLIGHT — two presses, the posts held at the hub and released oldest first, then newest first
  const until = async (c, n = 2000) => { for (let i = 0; i < n && !c(); i++) await new Promise((r) => setImmediate(r)); return c(); };
  const twoPresses = async (show, order) => {
    const H = hubOf([ada]); H.gate = true;
    const d = openL(show, H);
    let done = 0; const fin = () => { done++; };
    d.pk.pick([K_ADA, K_CEE]);
    d.P.shell.opts.unsaved.save().then(fin, fin);   // press 1: Ada + Cee
    await until(() => H.gates.length === 1);
    d.pk.pick([K_ADA]); d.end.value = '8h'; d.end.fire('change');   // the person takes Cee back out (and picks «8 hours») while press 1's post is out …
    d.P.shell.opts.unsaved.save().then(fin, fin);   // … and presses Save again
    await until(() => H.gates.length === 2, 200);   // a second post reaches the hub only if two may be out
    const outAtOnce = H.gates.length;
    let closedWith = null;
    for (let step = 0; step < 6 && (done < 2 || H.gates.length); step++) {
      if (!(await until(() => H.gates.length > 0 || done === 2, 400)) || !H.gates.length) break;
      const g = order === 'newest' ? H.gates.pop() : H.gates.shift(), left = H.gates.length;
      g.go();
      await until(() => d.P.closed > 0 || H.gates.length !== left || done === 2, 400);   // THIS release's reply handled: the dialog closed, a kept press posted, or both presses ended
      if (d.P.closed && !closedWith) closedWith = { out: H.gates.length, held: H.row.to.map((m) => m.key).sort() };
    }
    await settledOf(d.P);
    return { order, outAtOnce, posts: H.posts.map(keysTo), stored: H.row.to.map((m) => m.key).sort(), closed: d.P.closed, asks: d.P.asks, closedWith, done };
  };
  for (const order of ['oldest', 'newest']) {
    const tp = await twoPresses(real, order);
    ok(tp.outAtOnce === 1 && J(tp.posts) === J([['cid-ada', 'cid-cee'], ['cid-ada']]) && J(tp.stored) === J(['cid-ada']) && tp.closed === 1 && tp.asks === 0 && gateOf(tp.closedWith) && tp.closedWith.out === 0 && J(tp.closedWith.held) === J(['cid-ada']) && tp.done === 2,
      `r365 (2) two presses, released ${order} first: ONE post out at a time — the second press is KEPT and posts Ada alone once the first reply landed; the dialog closes with no post out and the hub holding Ada alone, no ask`, tp);
  }
  const rt = await asRed('one', (show) => twoPresses(show, 'newest'));
  ok(rt.outAtOnce === 2 && gateOf(rt.closedWith) && rt.closedWith.out === 1 && verdictOf(rt.stored.includes('cid-cee')), 'r365 (2) RED — every press posts at once, the hub takes them newest first: the dialog closes on «Cee removed» with a post still out, and the hub ends holding Cee', rt);
  // the hosts this dialog's own Save wrote are not redrawn from the landed row (they already describe it)
  const ownWords = async (show) => {
    const H = hubOf([ada], { policyOk: false });   // the policy half refused: the dialog stays open after the row lands
    const d = openL(show, H);
    d.hosts.value = 'c.example a.example'; d.hosts.fire('input');
    d.pol.value = 'Only for the staging deploy';
    await d.save();
    return { hosts: d.hosts.value, stored: hostsTo({ to: H.row.to }) };
  };
  const fw = await ownWords(real);
  ok(fw.hosts === 'c.example a.example' && J(fw.stored) === J(['a.example', 'c.example']), 'the hosts as this dialog\'s own Save typed them («c.example a.example») stay as typed once the row lands — they describe it', fw);
  const rw = await asRed('drawn', ownWords);
  ok(rw.hosts === 'c.example, a.example', 'RED — the landed row redraws the person\'s own words: «c.example, a.example»', rw);
  // r513: «仅本组» (only this group — the train's line 61) IS ONE MORE NAMED FIELD of the dialog: counted unsaved like every other,
  // merged by the same rule, kept as last read when the row could not be read, posted by the kept press as it is at that moment
  const TEAM_ROW = { key: 'group:g-team', kind: 'group', id: 'g-team', name: 'Team', groupIds: [], groupNames: [] };
  const ROSTER_G = [...ROSTER27, TEAM_ROW];
  const team = (only) => ({ kind: 'group', id: 'g-team', principal: 'group:g-team', name: 'Team', hosts: ['api.example.com'], scopes: [{ kind: 'host', host: 'api.example.com', until: now + 30 * 86400e3 }], ...(only ? { only: true } : {}) });
  const onlyOf = (b) => ((b && b.to) || []).filter((m) => m.kind === 'group').map((m) => `${m.id}:${m.only === true ? 'only' : m.only === false ? 'all' : '-'}`);
  const K_TEAM = 'group:g-team';
  // the unsaved guard: a change of «仅本组» ALONE is unsaved; taken back, it is not
  const onlyGuard = async (show) => {
    const H = hubOf([team(false)]);
    const d = openL(show, H, VU_APP, ROSTER_G);
    const before = d.dirty();
    d.pk.flipOnly(K_TEAM);
    const flipped = d.dirty();
    d.pk.flipOnly(K_TEAM);
    return { before, flipped, back: d.dirty() };
  };
  const og = await onlyGuard(real);
  ok(!og.before && gateOf(og.flipped) && !og.back, 'r513 «仅本组» — the unsaved guard: switching it ALONE makes the dialog unsaved; switching it back makes it clean again', og);
  // the landing (the dialog's own Save in flight): switched while the post is out ⇒ KEPT and unsaved, the dialog asks; the next Save posts it
  const onlyInFlight = async (show) => {
    const H = hubOf([team(false)]);
    const d = openL(show, H, VU_APP, ROSTER_G);
    d.end.value = '8h'; d.end.fire('change');
    H.hold = () => { d.pk.flipOnly(K_TEAM); };
    await d.save();
    const after = { only: d.pk.onlyKeys(), dirty: d.dirty(), closed: d.P.closed, asks: d.P.asks, posted: onlyOf(H.posts[0]) };
    await d.save();
    return { ...after, second: { posted: onlyOf(H.posts[1]), stored: onlyOf({ to: H.row.to }), closed: d.P.closed } };
  };
  const oi = await onlyInFlight(real);
  ok(J(oi.posted) === J(['g-team:-']) && J(oi.only) === J([K_TEAM]) && gateOf(oi.dirty) && oi.closed === 0 && oi.asks === 1, 'r513 «仅本组» — switched while the Save is in flight: KEPT over the landed row and unsaved; the dialog asks, never closes', oi);
  ok(J(oi.second.posted) === J(['g-team:only']) && J(oi.second.stored) === J(['g-team:only']) && oi.second.closed === 1, 'r513 «仅本组» — …the next Save posts Team only:true and the hub holds it', oi.second);
  // another client's landing: an UNTOUCHED «仅本组» follows the hub's row; a switched one is kept
  const onlyOther = async (show, flip) => {
    const H = hubOf([team(false)]);
    const w = wsApp();
    const d = openL(show, H, w.app, ROSTER_G);
    if (flip) d.pk.flipOnly(K_TEAM);   // the person switches it here (unsaved)
    H.other([{ ...team(!flip), hosts: ['b.example'], scopes: [{ kind: 'host', host: 'b.example', until: now + 30 * 86400e3 }] }]);   // elsewhere: Team only (untouched case) / all (switched case), for b.example
    w.notify(); await settledOf(d.P);
    return { only: d.pk.onlyKeys(), hosts: d.hosts.value, dirty: d.dirty() };
  };
  const oo1 = await onlyOther(real, false), oo2 = await onlyOther(real, true);
  ok(J(oo1.only) === J([K_TEAM]) && oo1.hosts === 'b.example' && !oo1.dirty, 'r513 «仅本组» — another client switched it on, untouched here: it FOLLOWS the hub\'s row, clean', oo1);
  ok(J(oo2.only) === J([K_TEAM]) && oo2.hosts === 'b.example' && verdictOf(oo2.dirty), 'r513 «仅本组» — switched here and another client saved Team as all: the person\'s switch is KEPT and unsaved; the hosts follow', oo2);
  // the row that could not be read: the switch kept as last read; the next Save posts it
  const onlyUnread = async (show) => {
    const H = hubOf([team(false)]);
    const w = wsApp();
    const d = openL(show, H, w.app, ROSTER_G);
    d.pk.flipOnly(K_TEAM);
    H.getReply = READS[0][1];
    w.notify(); await settledOf(d.P);
    const after = { only: d.pk.onlyKeys(), shown: !byCls(d.P.shell.body, STALE).hidden };
    H.getReply = null;
    await d.save();
    return { ...after, posted: onlyOf(H.posts[0]) };
  };
  const ou = await onlyUnread(real);
  ok(J(ou.only) === J([K_TEAM]) && gateOf(ou.shown) && J(ou.posted) === J(['g-team:only']), 'r513 «仅本组» — the row could not be read (unknown): the switch kept as last read, the line shown, the next Save posts Team only:true', ou);
  // the kept press: a press while a post is out posts «仅本组» as it is at THAT moment
  const onlyKept = async (show) => {
    const H = hubOf([team(false)]); H.gate = true;
    const d = openL(show, H, VU_APP, ROSTER_G);
    let done = 0; const fin = () => { done++; };
    d.end.value = '8h'; d.end.fire('change');
    d.P.shell.opts.unsaved.save().then(fin, fin);
    await until(() => H.gates.length === 1);
    d.pk.flipOnly(K_TEAM);
    d.P.shell.opts.unsaved.save().then(fin, fin);
    for (let step = 0; step < 4 && (done < 2 || H.gates.length); step++) { if (!(await until(() => H.gates.length > 0 || done === 2, 400)) || !H.gates.length) break; const left = H.gates.length - 1; H.gates.shift().go(); await until(() => d.P.closed > 0 || H.gates.length !== left || done === 2, 400); }
    await settledOf(d.P);
    return { posts: H.posts.map(onlyOf), stored: onlyOf({ to: H.row.to }), closed: d.P.closed, asks: d.P.asks };
  };
  const ok2 = await onlyKept(real);
  ok(J(ok2.posts) === J([['g-team:-'], ['g-team:only']]) && J(ok2.stored) === J(['g-team:only']) && ok2.closed === 1 && ok2.asks === 0, 'r513 «仅本组» — the kept press posts the switch as it is at that moment (Team only:true), after the first reply; closed clean', ok2);
  // RED: «仅本组» left out of the dialog's field table — a change of it alone is not unsaved, and a landing closes over it
  const ro1 = await asRed('onlyrow', onlyGuard), ro3 = await asRed('onlyrow', onlyInFlight);
  ok(!ro1.flipped && ro3.closed === 1 && ro3.asks === 0, 'r513 RED — «仅本组» left out of the field table: switching it alone counts as no change, and the landing closes the dialog over it, no ask', { guard: ro1, landing: { closed: ro3.closed, asks: ro3.asks, only: ro3.only } });
  // ═══ ㉘ B-f212's remainder (主开发 r1163 / r1177): THE ROW'S STAMP — while this dialog is open a run card's «Always» adds ONE member
  // in the hub (not a whole-row write: never judged; it moves the row's stamp). The dialog never heard it; its Save over the old
  // stamp is REFUSED BY NAME and the row that holds lands with the person's own edit kept (still unsaved, the words said, open);
  // Save again sends the new stamp and keeps both. REDs (the one mutant bundle): no stamp sent ⇒ the hub writes the dialog's row
  // over the card's member (the release: the last writer wins); the refusal not landed ⇒ the card's member is never shown and the
  // next Save is refused again
  console.log('㉘ B-f212\'s remainder: a Save over a row the dialog never saw is refused by name; the row that holds lands with the person\'s own change kept');
  const ceeLive = { kind: 'conversation', key: 'cid-cee', principal: 'conversation:cid-cee', name: 'Cee', hosts: ['c.example'], scopes: [{ kind: 'host', host: 'c.example', until: now + 30 * 86400e3 }] };
  const stampHub28 = (members) => {
    const H = hubOf(members); H.rev = 7; const inner = H.routes;
    const useNow = () => ({ ...H.row, to: H.row.to.map((m) => ({ ...m })), rev: H.rev });
    H.routes = async (url, method, body) => {
      if (url === '/api/vault/use-grants' && method === 'POST' && body && body.rev !== undefined && body.rev !== H.rev) { H.posts.push(body); if (H.hold) { const h = H.hold; H.hold = null; await null; await h(); } return { ok: false, code: 'row_changed', error: 'someone changed who may use it since this page read it', use: useNow() }; }   // the hub's refusal (src/server/vault-use-grants.js setRow)
      const r = await inner(url, method, body);
      if (url === '/api/vault/use-grants' && method === 'POST' && r && r.ok) { H.rev++; return { ...r, use: { ...r.use, rev: H.rev } }; }
      if (url === '/api/vault/contents' && r && Array.isArray(r.rows)) return { ...r, rows: r.rows.map((x) => ({ ...x, run: { ...(x.run || {}), use: { ...((x.run && x.run.use) || {}), rev: H.rev } } })) };   // the contents row carries the stamp
      return r;
    };
    H.otherS = (to) => { H.other(to); H.rev++; };   // another client's whole-row Save: the stamp moves
    H.card = (m) => { H.row = { ...H.row, to: [...H.row.to, { ...m }] }; H.rev++; };   // a run card's «Always»: ONE member (addMember) — never judged, the stamp moves
    return H;
  };
  const stampFlow = async (show) => {
    const H = stampHub28([ada]);
    const P = newPage({ routes: H.routes, roster: ROSTER27 });
    show({ id: ENTRY, label: 'API key', run: { use: { to: H.row.to.map((m) => ({ ...m })), except: [], entryHosts: [], rev: H.rev } } }, { app: VU_APP, refresh: () => { } });
    const q = (c) => byCls(P.shell.body, c), endSel = q('vw-use-end'), errEl = q('vault-secret-error');
    endSel.value = '8h'; endSel.fire('change');   // the person's own edit: «8 hours»
    H.card(ceeLive);   // …and while the dialog is open, a run card's «Always» for Cee lands in the hub
    const said = await saved(P, P.shell.opts.unsaved.save());
    const sentOf = (b) => (!b ? null : b.rev === undefined ? 'none' : b.rev);
    const first = { sent: sentOf(H.posts[0]), said, picked: setOf(P.pickers[0].selected()), end: endSel.value, dirty: !!P.shell.opts.unsaved.isDirty(), closed: P.closed, err: errEl ? errEl.textContent : null, stored: H.row.to.map((m) => m.key).sort() };
    const said2 = await saved(P, P.shell.opts.unsaved.save());
    return { ...first, second: { sent: sentOf(H.posts[1]), posted: keysTo(H.posts[1]), said: said2, closed: P.closed, stored: H.row.to.map((m) => m.key).sort(), rev: H.rev } };
  };
  const WAIT28 = 'Who may use it is being read first — Save again once it shows', FAIL28 = 'Who may use it could not be read — nothing was saved; close it and open it again (it stays as it is)';
  const WORDS28 = 'Someone changed who may use it while you were editing — this shows it as it is now, with your own changes kept; Save again to keep them', WORDS28G = 'Your hosts and end will apply to the new member too — see «What Save writes»';
  const sf = await stampFlow(real);
  ok(sf.sent === 7 && J(sf.picked) === J([K_ADA, K_CEE]) && sf.end === '8h' && gateOf(sf.dirty) && sf.closed === 0 && sf.err === `${WORDS28} ${WORDS28G}` && J(sf.stored) === J(['cid-ada', 'cid-cee'])
    && sf.second.sent === 8 && J(sf.second.posted) === J(['cid-ada', 'cid-cee']) && J(sf.second.stored) === J(['cid-ada', 'cid-cee']) && sf.second.closed === 1,
  `㉘ a Save over a row the dialog never saw (a card's «Always» for Cee landed meanwhile) is refused by name: the row that holds lands — Cee in — with the person's «8 hours» kept and unsaved, the words said, the dialog open; Save again sends the new stamp and keeps both — ${J(sf)}`, sf);
  const sfN = await asRed('stampless', stampFlow), sfR = await asRed('refusal', stampFlow);
  // the read: a press KEPT while the refused Save was out is not posted — the person sees the row that holds first (with their
  // change kept) and the words; their next press is their own. RED: the kept press posts the merged row at once (the refusal
  // never seen: a value the other client set is written over silently)
  const keptFlow = async (show) => {
    const H = stampHub28([ada]);
    const P = newPage({ routes: H.routes, roster: ROSTER27 });
    show({ id: ENTRY, label: 'API key', run: { use: { to: H.row.to.map((m) => ({ ...m })), except: [], entryHosts: [], rev: H.rev } } }, { app: VU_APP, refresh: () => { } });
    const q = (c) => byCls(P.shell.body, c), endSel = q('vw-use-end'), errEl = q('vault-secret-error');
    endSel.value = '8h'; endSel.fire('change');
    H.card(ceeLive);
    let kept = null; H.hold = () => { kept = P.shell.opts.unsaved.save(); };   // the person presses Save again while the post is out
    const said = await saved(P, P.shell.opts.unsaved.save());
    const saidKept = kept ? await saved(P, kept) : 'no kept press';
    return { said, saidKept, posts: H.posts.length, closed: P.closed, dirty: !!P.shell.opts.unsaved.isDirty(), err: errEl ? errEl.textContent : null, picked: setOf(P.pickers[0].selected()), stored: H.row.to.map((m) => m.key).sort() };
  };
  const kf = await keptFlow(real), kfR = await asRed('kept', keptFlow);
  ok(kf.posts === 1 && kf.closed === 0 && gateOf(kf.dirty) && kf.err === `${WORDS28} ${WORDS28G}` && J(kf.picked) === J([K_ADA, K_CEE]) && kf.saidKept === false,
    `the read: a press kept while the refused Save was out is NOT posted — one post, the dialog open, the row that holds shown with the person's change kept, the words said — ${J(kf)}`, kf);
  ok(kfR.posts === 2 && kfR.closed === 1, `RED control: the kept press posts at once ⇒ two posts, the dialog closed — the refusal never seen — ${J(kfR)}`, kfR);
  // r1260 (2): the held row GAINED a member (Cee, the card's) and the person typed a value (the end «8 hours»): the refusal's line
  // says the value applies to the new member too (stampFlow's line above, both words). RED: the sentence left out
  const sfG = await asRed('gained', stampFlow);
  ok(sfG.err === WORDS28, `RED control: the line leaves out the gained member ⇒ the person's «8 hours» is written onto Cee unsaid — ${J({ err: sfG.err })}`, sfG);
  // r1260 (3) + r1423: a row whose facts could not be read at the open (use.unknown, no stamp): the Save stays LIVE — a press before
  // the read posts nothing and says it is being read; once the row lands (its stamp in it) the Save sends the stamp and keeps the
  // person's pick. RED: Save posting over it ⇒ a stampless post written unjudged over the row it never read (Ada lost)
  const unknownFlow = async (show, { stamped = false } = {}) => {
    const H = stampHub28([ada]);
    const P = newPage({ routes: H.routes, roster: ROSTER27 });
    show({ id: ENTRY, label: 'API key', run: { use: { unknown: true, to: [], except: [], entryHosts: [], ...(stamped ? { rev: H.rev } : {}) } } }, { app: VU_APP, refresh: () => { } });
    const q = (c) => byCls(P.shell.body, c), saveB = byCls(P.shell.dialog, 'vw-use-save'), hostsIn = q('vw-use-hosts'), errEl = q('vault-secret-error');   // the footer sits beside the body, in the dialog
    const disabledAtOpen = !!(saveB && saveB.disabled);
    P.pickers[0].pick([K_CEE]); hostsIn.value = 'c.example'; hostsIn.fire('input');   // the person picks Cee at once
    const p1 = P.shell.opts.unsaved.save();   // …and presses Save before the row is read
    const pressWords = errEl ? errEl.textContent : null;
    const postsAtPress = H.posts.length, sentFirst = H.posts[0] ? (H.posts[0].rev === undefined ? 'none' : H.posts[0].rev) : null;
    const said1 = await saved(P, p1);   // the read the open asked lands meanwhile
    const enabled = !!(saveB && !saveB.disabled), picked = setOf(P.pickers[0].selected());
    const said2 = await saved(P, P.shell.opts.unsaved.save());
    const last = H.posts[H.posts.length - 1] || null;
    return { disabledAtOpen, pressWords, postsAtPress, sentFirst, said1, enabled, picked, said2, posts: H.posts.length, sent: last ? (last.rev === undefined ? 'none' : last.rev) : null, stored: H.row.to.map((m) => m.key).sort(), closed: P.closed, gets: H.gets };
  };
  const uf = await unknownFlow(real), ufR = await asRed('unread', unknownFlow);
  ok(!uf.disabledAtOpen && uf.pressWords === WAIT28 && uf.postsAtPress === 0 && uf.said1 === false && uf.gets >= 1 && gateOf(uf.enabled) && J(uf.picked) === J([K_ADA, K_CEE]) && uf.posts === 1 && uf.sent === 7 && J(uf.stored) === J(['cid-ada', 'cid-cee']) && uf.closed === 1,
    `r1260 (3) + r1423: a row whose facts could not be read at the open is never saved over — the Save a LIVE button (never greyed), a press posts nothing and says it is being read first, the row read; then the Save sends its stamp and keeps both — ${J(uf)}`, uf);
  // the tracer's read: a row the hub cannot read but STILL STAMPS (its stored shape unreadable — the window says «Save it again to
  // repair it») keeps its Save — the press posts at once, with that stamp (the hub judges it). RED: every unknown row blocked
  const us = await unknownFlow(real, { stamped: true }), usR = await asRed('stampedunread', (show) => unknownFlow(show, { stamped: true }));
  ok(!us.disabledAtOpen && us.postsAtPress === 1 && us.sentFirst === 7, `the tracer's read: an unknown row the hub still stamps keeps its Save — the press posts its stamp (the repair road) — ${J(us)}`, us);
  ok(usR.postsAtPress === 0, `RED control: every unknown row blocked ⇒ a row the hub stamps can never be saved again (the repair road shut) — ${J({ postsAtPress: usR.postsAtPress })}`, usR);
  // r1423 (the owner's rule: NO GREYED-OUT CONTROL WITH A HINT): the Save is never disabled while the row is unread. RED: the tip
  // before — the Save greyed at the open
  const ufG = await asRed('greyed', unknownFlow);
  ok(verdictOf(ufG.disabledAtOpen), `RED control: the Save greyed at the open (the tip before r1423) ⇒ a dead button beside a hint — ${J({ disabledAtOpen: ufG.disabledAtOpen })}`, ufG);
  // r1423: a read that KEEPS FAILING — the Save stays live, a press posts nothing, reads again and says what a person can do (close
  // it and open it again; nothing was saved). RED: it still says «being read»
  const unknownFail = async (show, { reply = () => ({ ok: false, code: 'not_read' }), early = false } = {}) => {
    const H = stampHub28([ada]); H.getReply = reply;   // every read of the row answers so
    const P = newPage({ routes: H.routes, roster: ROSTER27 });
    show({ id: ENTRY, label: 'API key', run: { use: { unknown: true, to: [], except: [], entryHosts: [] } } }, { app: VU_APP, refresh: () => { } });
    const errEl = byCls(P.shell.body, 'vault-secret-error'), saveB = byCls(P.shell.dialog, 'vw-use-save');
    let pressed = null;
    if (early) { pressed = P.shell.opts.unsaved.save(); }   // the tracer: a press BEFORE the open's read came back
    const wordsEarly = early && errEl ? errEl.textContent : null;
    await settledOf(P);   // the read(s) come back unread
    if (early) { const said = await saved(P, pressed); return { disabled: !!(saveB && saveB.disabled), wordsEarly, words: errEl ? errEl.textContent : null, said, posts: H.posts.length, gets: H.gets }; }
    const gets0 = H.gets;
    const p = P.shell.opts.unsaved.save();
    const words = errEl ? errEl.textContent : null;
    const said = await saved(P, p);
    return { disabled: !!(saveB && saveB.disabled), gets0, words, said, posts: H.posts.length, gets: H.gets };
  };
  const ufF = await unknownFail(real), ufFR = await asRed('failwords', unknownFail);
  ok(!ufF.disabled && ufF.gets0 >= 1 && ufF.words === FAIL28 && ufF.said === false && ufF.posts === 0 && ufF.gets > ufF.gets0, `r1423: a read that keeps failing — the Save live, a press posts nothing, reads again, and says to close it and open it again — ${J(ufF)}`, ufF);
  ok(ufFR.words === WAIT28 && ufFR.posts === 0, `RED control: a failing read still answered «being read» ⇒ a press that never says what a person can do — ${J({ words: ufFR.words })}`, ufFR);
  // the tracer's read: (a) a press BEFORE the read came back — its «being read» follows the read that then failed; (b) a LOCKED vault
  // says its own status (unlocking re-reads by itself), never «close and open it again». REDs: the words left standing; the
  // locked vault told to close and open it again
  const ufE = await unknownFail(real, { early: true }), ufER = await asRed('stalewords', (show) => unknownFail(show, { early: true }));
  ok(!ufE.disabled && ufE.wordsEarly === WAIT28 && ufE.words === FAIL28 && ufE.posts === 0, `the tracer's read: a press before the read came back says «being read», and the words follow the read that then failed — ${J(ufE)}`, ufE);
  ok(ufER.wordsEarly === WAIT28 && ufER.words === WAIT28, `RED control: the press's «being read» left standing after its read failed — ${J({ wordsEarly: ufER.wordsEarly, words: ufER.words })}`, ufER);
  const LOCK28 = 'The vault is locked — who may use it could not be read just now; this shows it as last read';
  const lockedReply = () => ({ ok: false, code: 'vault_locked' });
  const ufL = await unknownFail(real, { reply: lockedReply }), ufLR = await asRed('remedy', (show) => unknownFail(show, { reply: lockedReply }));
  ok(!ufL.disabled && ufL.words === LOCK28 && ufL.posts === 0, `the tracer's read: a LOCKED vault — a press says the vault is locked (its own status), never «close it and open it again» — ${J(ufL)}`, ufL);
  ok(ufLR.words === FAIL28, `RED control: the locked vault told to close and open it again — ${J({ words: ufLR.words })}`, ufLR);
  ok(ufR.postsAtPress === 1 && ufR.sentFirst === 'none', `RED control: Save offered over a row that could not be read ⇒ a stampless post, written unjudged — ${J({ postsAtPress: ufR.postsAtPress, sentFirst: ufR.sentFirst, stored: ufR.stored })}`, ufR);
  // round lens 3: the dialog takes the NEW stamp from (a) its re-read after another client's Save and (b) its own Save that landed
  // — so neither is refused next. REDs: the re-read keeps the old stamp; the landed Save keeps the old stamp
  const readFlow = async (show) => {
    const H = stampHub28([ada]); const w = wsApp();
    const P = newPage({ routes: H.routes, roster: ROSTER27 });
    show({ id: ENTRY, label: 'API key', run: { use: { to: H.row.to.map((m) => ({ ...m })), except: [], entryHosts: [], rev: H.rev } } }, { app: w.app, refresh: () => { } });
    H.otherS([ada, ceeLive]); w.notify(); await settledOf(P);   // another client's Save lands and the vault says so: the dialog re-reads
    const endSel = byCls(P.shell.body, 'vw-use-end'); endSel.value = '8h'; endSel.fire('change');
    const said = await saved(P, P.shell.opts.unsaved.save());
    const b = H.posts[0] || null;
    return { picked: setOf(P.pickers[0].selected()), sent: b ? (b.rev === undefined ? 'none' : b.rev) : null, posts: H.posts.length, said, closed: P.closed, gets: H.gets };
  };
  const rd = await readFlow(real), rdR = await asRed('readrev', readFlow);
  ok(J(rd.picked) === J([K_ADA, K_CEE]) && rd.sent === 8 && rd.posts === 1 && rd.closed === 1, `the round's lens 3 (a): the re-read after another client's Save takes its stamp — the Save sends it and lands, no refusal — ${J(rd)}`, rd);
  ok(rdR.sent === 7 && rdR.closed === 0, `RED control: the re-read keeps the old stamp ⇒ the Save is refused over a row the dialog had shown — ${J(rdR)}`, rdR);
  const twoSaves = async (show) => {
    const H = stampHub28([ada]);
    const P = newPage({ routes: H.routes, roster: ROSTER27 });
    show({ id: ENTRY, label: 'API key', run: { use: { to: H.row.to.map((m) => ({ ...m })), except: [], entryHosts: [], rev: H.rev } } }, { app: VU_APP, refresh: () => { } });
    const q = (c) => byCls(P.shell.body, c), endSel = q('vw-use-end'), hostsIn = q('vw-use-hosts');
    endSel.value = '8h'; endSel.fire('change');
    H.hold = () => { hostsIn.value = 'z.example'; hostsIn.fire('input'); };   // the person types while the first Save is out: the dialog stays open
    const s1 = await saved(P, P.shell.opts.unsaved.save());
    const s2 = await saved(P, P.shell.opts.unsaved.save());
    const sentOf = (b) => (!b ? null : b.rev === undefined ? 'none' : b.rev);
    return { s1, s2, sent: H.posts.map(sentOf), posts: H.posts.length, closed: P.closed, rev: H.rev };
  };
  const ts = await twoSaves(real), tsR = await asRed('landrev', twoSaves);
  ok(J(ts.sent) === J([7, 8]) && ts.closed === 1, `the round's lens 3 (b): two Saves in a row from one dialog — the second sends the stamp the first landed, and lands — ${J(ts)}`, ts);
  ok(J(tsR.sent) === J([7, 7]) && tsR.closed === 0, `RED control: the landed Save keeps the old stamp ⇒ the dialog's next Save is refused over its own write — ${J(tsR)}`, tsR);
  ok(sfN.sent === 'none' && J(sfN.stored) === J(['cid-ada']) && !sfR.picked.includes(K_CEE) && sfR.second.sent === 7 && sfR.second.closed === 0,
    `RED control: no stamp sent ⇒ the hub writes the dialog's row over the card's member (Cee lost — the release's last writer wins); the refusal not landed ⇒ Cee never shown and the next Save refused again — ${J({ stampless: { sent: sfN.sent, stored: sfN.stored }, refusal: { picked: sfR.picked, err: sfR.err, second: sfR.second } })}`, { sfN, sfR });
  // ═══ r3130 MUST 2 (lane lg-vault-env, round wzlpe5oa8): THE WAY OUT of a row whose vault-use marks were lost (UNDECIDED) ═══
  // the owner's Save decides it: the press with NO edit posts the row whole and says the members are in use again; the decided
  // row's repeated Save posts nothing; a re-read of an undecided or a held row never says «the vault is locked». REDs (the one
  // mutant bundle's switches): today's plan (the press posts nothing — the row stays undecided), the open's state kept after the
  // landing, today's reader
  console.log('  r3130 MUST 2: vault «Who may use» — an undecided row\'s Save with no edit posts it (it decides); its reader never says «locked»');
  {
    const undRow = (extra = {}) => ({ id: ENTRY, label: 'API key', run: { use: { to: [{ ...ada }], except: [], entryHosts: [], unverified: true, unverifiedWhy: 'marks_undecided', ...extra } } });
    const undRoutes = (calls, { policy = true } = {}) => async (url, method, body) => {
      if (url === '/api/vault/use-grants' && method === 'POST') { calls.push(body); return { ok: true, use: { to: (body.to || []).map((m) => ({ ...m, principal: `conversation:${m.key}`, name: 'Ada', hosts: (m.scopes || []).filter((sc) => sc.host).map((sc) => sc.host) })), except: body.except || [] } }; }
      if (url === '/api/vault/use-policy') return policy ? { ok: true } : { ok: false, code: 'not_written' };
      return method !== 'GET' ? { ok: true } : undefined;
    };
    const press = async (show) => {   // ONE press, no edit
      const calls = [];
      const P = newPage({ routes: undRoutes(calls) });
      show(undRow(), { app: VU_APP, refresh: () => { } });
      await saved(P, P.shell.opts.unsaved.save());
      return { posts: calls.length, toasts: P.toasts.slice(), closed: P.closed };
    };
    const twice = async (show) => {   // the row decided, the policy half refused (the dialog stays open): the repeated Save
      const calls = [];
      const P = newPage({ routes: undRoutes(calls, { policy: false }) });
      show(undRow(), { app: VU_APP, refresh: () => { } });
      byCls(P.shell.body, 'vw-use-policy-in').value = 'Only for the staging deploy';
      await saved(P, P.shell.opts.unsaved.save());
      await saved(P, P.shell.opts.unsaved.save());
      return { posts: calls.length, closed: P.closed };
    };
    const reread = async (show, why) => {   // another client's save heard: the row read again answers it unverified by `why`
      const H = wsApp();
      const P = newPage({ routes: async (url, method) => (url === '/api/vault/contents' && method === 'GET' ? { ok: true, rows: [undRow({ unverifiedWhy: why })] } : method !== 'GET' ? { ok: true } : undefined) });
      show(undRow({ unverifiedWhy: why }), { app: H.app, refresh: () => { } });
      H.notify();
      await saved(P, Promise.resolve());
      return textOf(byCls(P.shell.body, 'vw-use-stale'));
    };
    const p1 = await press(real), p1R = await asRed('undecided', press);
    ok(p1.posts === 1 && gateOf(p1.toasts.includes('Saved — these members are in use again')) && p1.closed === 1, `r3130 MUST 2 (a): an UNDECIDED row's Save with no edit POSTS the row whole (it decides) and says «these members are in use again» — ${J(p1)}`, p1);
    ok(p1R.posts === 0, `RED control (today's plan): the same press posts nothing — the row stays undecided — ${J(p1R)}`, p1R);
    const t2 = await twice(real), t2R = await asRed('undecidedlive', twice);
    ok(t2.posts === 1 && t2.closed === 0, `r3130 MUST 2 (b): …once that Save landed the row is decided — the repeated Save posts no row again (only the policy is tried again) — ${J(t2)}`, t2);
    ok(t2R.posts === 2, `RED control: the open's «undecided» kept after the landing ⇒ the repeated Save posts the row again — ${J(t2R)}`, t2R);
    const wu = await reread(real, 'marks_undecided'), wh = await reread(real, 'marks_unread'), wuR = await asRed('lockedword', (s) => reread(s, 'marks_undecided'));
    ok(!/locked/i.test(wu) && gateOf(/marks could not be read/.test(wh)) && !/locked/i.test(wh), `r3130 MUST 2 (c): the row's reader never reads an undecided or a held row as «the vault is locked» (undecided: «${wu}»; held: «${wh}»)`, { wu, wh });
    ok(verdictOf(/The vault is locked/.test(wuR)), `RED control (today's reader): an undecided row re-read says «The vault is locked» — «${wuR}»`, wuR);
  }
  globalThis.__hx.real = realWas;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// ㉖ lane lg-group-parents — the cure's cure (主开发 13:30Z, the MUST): AN OPEN WINDOW SHARE DIALOG READS «仅本组» FROM THE STORE
// AT EVERY DRAW. The REAL src/lib/window-share.js renderPicker over the REAL picker: a view whose only-set differs redraws the
// chip's face (a second client's change); a press that FAILED is put back by the redraw from the unchanged view; the busy draw
// before the call keeps the pressed face. RED on 5e33c0b59 by name (the switch was handed to the picker once, when it was built).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
console.log('㉖ lane lg-group-parents: the window Share dialog re-reads «this group only» from the store at every draw');
{
  newPage({ routes: async () => ({ ok: true }) });
  const WR = require(path.join(REPO, 'src/window-reach.js'));
  const recOf = (only) => ({ mode: 'auto', rows: [{ principal: { kind: 'group', id: 'tg-p', name: 'P', ...(only ? { only: true } : {}) }, by: 'user', grantedAt: 1 }], except: [] });
  const host = document.createElement('div'), presses = [];
  const draw = (only, busy = false) => D.WS.renderPicker(host, { model: WR.pickerModel({ sessions: [], groups: [{ id: 'tg-p', title: 'P' }], record: recOf(only) }), onToggle: () => { }, onMode: () => { }, onOnly: (r, on) => { presses.push(`${r.id}:${on}`); }, busy, showMode: false });
  const sw = () => host.all.find((n) => n._cls.includes('pp-chip-only') && !!n.parentElement && n.parentElement.dataset.key === 'group:tg-p') || null;
  const face = () => { const b = sw(); return b ? `${b.getAttribute('aria-pressed')}|${b._cls.includes('on')}` : 'no switch'; };
  draw(true); const f1 = face();
  draw(false); const f2 = face();   // a second client switched it off: the store's view now says «and its child groups»
  draw(true); const f3 = face();    // …and on again
  ok(f1 === 'true|true' && f2 === 'false|false' && f3 === 'true|true', '(a) a view whose «this group only» differs redraws the switch\'s face — on, off (another client\'s change), on again — never the face the dialog was built with', { f1, f2, f3 });
  const b0 = sw(); if (b0) b0.click(); const f4 = face();   // this client presses it off: ONE call
  draw(true, true); const f5 = face();   // the busy draw before the call answers: the pressed face kept
  draw(true); const f6 = face();         // the call FAILED: the view is unchanged ⇒ the switch back
  ok(!!b0 && f4 === 'false|false' && presses.join(',') === 'tg-p:false' && f5 === 'false|false' && f6 === 'true|true', '(b) a press is ONE call; the busy draw keeps the pressed face; a press that FAILED is put back by the redraw from the unchanged view (the chip says what the store says)', { f4, f5, f6, presses });
}

console.log(`\n${fail ? "FAILED" : "ALL PASS"} (${pass} passed, ${fail} failed) — ${Date.now() - T0} ms`);
process.exit(fail ? 1 : 0);
