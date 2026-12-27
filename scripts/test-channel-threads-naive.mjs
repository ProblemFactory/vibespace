#!/usr/bin/env node
// THE NAIVE-USER PASS OF LANE CHANNEL-THREADS (fast; 2026-09-28). A fresh-eyes user walked the threads / reactions /
// reply-placement work in a real browser (zh first, then en and ja; 1280 px and a 360 px phone) against a throwaway
// server on the FAKE adapters + a stub agent running the shipped `vibespace-channels`, and reported what a person
// would say. Each finding that could be proven is fixed and pinned HERE, one section per finding, each with a
// patched-copy control (scripts/mutant-copy.mjs, scratch only) that turns its rows RED:
//   ① "Lark / 飞书 is disabled" in English on a zh page: the thread pane (and the window's Refresh) on a DISABLED
//      account drew the engine's raw sentence — `routeErrorText` had no words for the code `disabled`. The REAL engine
//      answers `disabled` for the thread walk and the refresh; the words are the device's, in both dictionaries.
//   ② the pane's per-reply ↩ ("reply to this message in the thread") on a thread that cannot be answered: it was drawn
//      (always visible on a touch device) and did NOTHING when pressed — the foot was the read-only line. Since lane
//      reaction-hover (2026-10-01) the reply target is picked from the row's hover action bar (`pane.pick(rec)`): the
//      PURE table offers the bar's "thread" action only where thread-reply is offered; the REAL pane over a small fake
//      DOM: no-offer ⇒ the pane wears `chanthread-noreply` (CSS: a stale bar's thread button is not displayed) and a
//      pick changes nothing; offered ⇒ the action shows and a pick targets that reply in the composer.
//   ③ WHO REACTED, in names only: the chip's title read "👌 u-me, Ada, Brook and 7 more" — the account OWNER's own id,
//      and the id of every reactor the conversation has no name for ("u-cass"; on Lark an `ou_…`); the long press
//      listed them as "unknown". The fold marks the owner's entry `self`, whoList counts a nameless reactor in "and N
//      more" and never shows an id, the client says "You". The REAL engine over the fake (its listed reactions + the
//      owner's own click), then the client's words; CONTROL the pre-fix whoList + whoText print the ids.
//   ④ A REACTION IS NOT A MESSAGE in what waits for the agent: the owner's 🎉 on the agent's sent reply became "1 notice
//      is waiting …: a channel message" above the composer, and the agent's next prompt appended "a channel message is
//      answered with vibespace-channels reply …" after "🎉 ×1 on your reply" — an invitation to answer an emoji. The
//      digest is its own kind (`channel-reaction`: "a reaction notice"), the reply hint rides only a channel MESSAGE.
//      The REAL engine files the digest (a sent in-thread reply of the fake, the owner's reaction), the real summary +
//      the real injection render it; CONTROLS the pre-fix kindOf and the pre-fix hint.
//   ⑤ THE REFUSAL SAYS HOW TO ASK: `reply --to <msg> --in-thread` on a Gmail-shaped channel answered "a reply in a thread
//      is not offered on this channel — offered here: chat, quote" — placement NAMES the agent cannot type (there is no
//      --quote flag; a quote is what --to alone gives there). The shipped CLI now adds the flags for what IS offered.
//      The shipped CLI against a stub answering the PURE verdict for the SHIPPED Gmail / Lark rows; CONTROL the CLI
//      copy without the hint.
//   ⑥ THE PANE'S COMPOSER LINE IS WHOLE: "このスレッド内に投稿されます · あなたとしてすぐに送信" was cut on a 360 px phone to
//      "…あなたとしてす…" (the "sent at once, as you" half gone — the main composer's nowrap + ellipsis rule). It wraps
//      in the pane. Here: the rule over the pane's REAL composer (the fake DOM of ②) — the layout itself is measured
//      in chrome (test-channel-threads-ui (h), ja + zh at 360 px, with the pre-fix rule injected as its control).
//   ⑦ WHAT THE PANE SHOWS IS THE OPEN THREAD's (B-54e3; the pane reads its thread again whenever its conversation moves, so an answer meets
//      a switch far more often): thread A's answer came after B was opened — B's pane took A's root, count and key, and asked for A again; the
//      words typed for A stood in B's box, and a send that ended after the switch gave A's box its sent words back; «No replies yet.» said
//      once more at every read. The REAL pane over the fake DOM of ②, each answer given by hand; a RED copy each. And the WINDOW's own text, cut
//      out: a page drawn without its places heals once, ends in one line of words, never draws into a closed window; what is told while a page is out
//      is drawn over it again. RED each.
//   ⑧ WHAT IS NOT HERE YET IS SAID AT ITS SPOT (B-7169, B-24f6): the line of a thread's end once, the line before a message right before it and its day
//      line; what came since the rows were drawn is offered («Show them»), never pushed in; a finished one says how many, and how many name the person; which
//      ones stood before the person's eyes goes with the Mark read. The REAL pane and the REAL src/lib/channel-gaps.js over the fake DOM of ②; a RED copy each.
//      The WINDOW's own road, its text run over such a list: open over a night of 350, it lays two hundred, a pressed page, and what another window marked read.
//   ⑨ AN OLDER PAGE LANDS UNDER A PERSON WHO SCROLLED ON (B-9506): the page asked at a list's top takes a moment, a vendor's a second, and the place was written back as if the
//      reader still stood at the top. The texts of the conversation's window and of an agent group's, and the REAL pane, over a list that has a layout; a RED copy each.
// Zero vendor calls (the fake adapters in-process); per-pid scratch dirs. Run: node scripts/test-channel-threads-naive.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const J = (x) => JSON.stringify(x);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
const dictOf = (f) => { const m = new Map(); for (const ln of read(f).split('\n')) { const x = /^  ('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"): ('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"),?$/.exec(ln); if (x) { try { m.set(new Function('return ' + x[1])(), new Function('return ' + x[2])()); } catch { } } } return m; };
const ZH = dictOf('src/lib/i18n-zh.js'), JA = dictOf('src/lib/i18n-ja.js');
const LATIN_ONLY = /^[\x00-\x7F’—…⋯]*$/;

const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const lark = require(path.join(REPO, 'src/channels/lark.js'));
const WORDS_PATH = path.join(REPO, 'src/lib/channel-words.js');
const Wd = await import(pathToFileURL(WORDS_PATH).href);

const ROOT = scratch('chanthr-naive');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const quiet = { log() { }, warn() { }, error() { } };
const engines = [];
/** The REAL engine over the three fake accounts (the rows the server seeds), `over` patching an account row. */
function fakeEngine(name, over = {}) {
  const dir = path.join(ROOT, name);
  fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  const registry = CH.createChannelRegistry();
  for (const m of [fake.fakePoll, fake.fakePush, fake.fakeScan]) registry.register(m);
  const row = (id) => ({ id, kind: id, label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, reactionPolicy: 'propose', push: null, scan: null, ...(over[id] || {}) });
  fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: fake.FAKE_KINDS.map(row) }));
  const eng = ENG.create({ dataDir: dir, env: {}, registry, broadcast: () => { }, log: quiet, serverSetting: () => undefined, liveSessions: () => [], now: () => Date.now() });
  engines.push(eng);
  return eng;
}
const M = mutantCopies('chanthr-naive', REPO);

// ═══ ① the `disabled` code in words ═══════════════════════════════════════════════════════════════
console.log('① a disabled account\'s refusal is worded in the device\'s language (never the engine\'s English)');
const DISABLED_KEY = 'This account is disabled — enable it to load or send here';   // B-7aef: its door (routeErrorDoor) carries the act
{
  // the browser's shape: a DISABLED Lark account whose topic room was ingested (the REAL Lark normalizer over an
  // invented `omt_` topic), the owner opening its thread — the walk is refused before any vendor call
  const dir = path.join(ROOT, 'disabled');
  fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  const NOW = Date.now(), MIN = 60e3;
  {
    const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
    const st = createChannelStore({ dir: path.join(dir, 'channels'), log: quiet });
    await st.adapters.update((ad) => { ad.adapters.push({ id: 'lark', kind: 'lark', label: 'Lark / 飞书', enabled: false, reactionPolicy: 'propose', auth: { tokenEnc: null, expiresAt: null, scopes: ['im:message'], user: null }, lastPass: null, consecutiveFailures: 0, push: null, scan: null }); });
    await st.index.update(() => { const en = st.index.entry('lark', 'oc_thr'); en.title = 'Topic room'; en.kind = 'group'; en.convCaps = { read: 'yes', sendAs: [], why: 'disabled', at: NOW }; en.lastAt = NOW; en.listedAt = NOW; });
    const item = (id, at, text, sender, extra = {}) => ({ message_id: id, msg_type: 'text', create_time: String(at), chat_id: 'oc_thr', sender: { id: sender, sender_type: 'user' }, body: { content: JSON.stringify({ text }) }, ...extra });
    const names = new Map([['ou_ada', 'Ada'], ['ou_brook', 'Brook']]);
    await st.appendRecords('lark', 'oc_thr', [lark.toRecord('lark', 'oc_thr', item('om_t0', NOW - 30 * MIN, '周会改到几点？', 'ou_ada', { thread_id: 'omt_a' }), { names }), lark.toRecord('lark', 'oc_thr', item('om_t1', NOW - 25 * MIN, '三点吧', 'ou_brook', { root_id: 'om_t0', parent_id: 'om_t0', thread_id: 'omt_a' }), { names })]);
    st.index.flush && st.index.flush();
    st.close && st.close();
  }
  const registry = CH.createChannelRegistry();
  registry.register(lark.adapter);   // int212: the adapter object (as the engine registers it) — B-2198's registry refuses a bearer without the `api` row it carries
  const eng = ENG.create({ dataDir: dir, env: {}, registry, broadcast: () => { }, log: quiet, serverSetting: () => undefined, liveSessions: () => [], now: () => Date.now() });
  engines.push(eng);
  const th = await eng.threadRefresh('lark', 'oc_thr', 'om_t0');
  const rf = await eng.refresh('lark', 'oc_thr');
  ok(gateOf(th) && th.code === 'disabled' && th.error === 'Lark / 飞书 is disabled' && gateOf(rf) && rf.code === 'disabled', 'setup: the REAL engine answers `disabled` — with its English sentence "Lark / 飞书 is disabled" for the agent\'s log — to the thread walk the pane asks on open AND to the window\'s Refresh', J({ th, rf }));
  const w1 = Wd.routeErrorText(th), w2 = Wd.routeErrorText(rf);
  ok(w1 === DISABLED_KEY && w2 === DISABLED_KEY && !w1.includes(th.error), `routeErrorText words the code — "${w1}" — never the raw "${th.error}"`, J({ w1, w2 }));
  ok(gateOf(ZH.has(DISABLED_KEY)) && gateOf(JA.has(DISABLED_KEY)) && !LATIN_ONLY.test(ZH.get(DISABLED_KEY)) && !LATIN_ONLY.test(JA.get(DISABLED_KEY)), `…in both dictionaries, translated: zh "${ZH.get(DISABLED_KEY)}" · ja "${JA.get(DISABLED_KEY)}"`);
  const paneSrc = read('src/lib/channel-thread-pane.js');
  ok(verdictOf(paneSrc.includes("const note = el('div', 'chanthread-note', routeErrorText(r));")), 'WIRING: the pane\'s walk draws its refusal through routeErrorText (the sentence the user saw)');
  // CONTROL: the words module as it was (no case for the code) hands the user the engine's English
  const src = fs.readFileSync(WORDS_PATH, 'utf-8');
  const line = "    case 'disabled': return t('This account is disabled — enable it to load or send here');   // B-7aef: its door is routeErrorDoor's «Enable this account»\n";
  ok(verdictOf(src.includes(line)), 'CONTROL setup: the case line is found verbatim');
  const C = await import(pathToFileURL(M.write(WORDS_PATH, src.replace(line, ''), 'no-disabled-case')).href);
  const c1 = C.routeErrorText(th);
  ok(gateOf(/is disabled$/.test(c1)) && c1 === th.error && verdictOf(LATIN_ONLY.test(c1.replace('飞书', ''))), `CONTROL: the copy without the case answers the engine's raw sentence "${c1}" — the zh page showed exactly that`, c1);
}

// ═══ ② the ↩ where the thread cannot be answered ═══════════════════════════════════════════════════
console.log('② the pane draws no dead ↩ on a thread that cannot be answered');
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this._text = ''; this.className = ''; this.hidden = false; this.dataset = {}; this.style = {}; this.attrs = {}; this.listeners = {}; this.value = ''; this.scrollTop = 0; this.scrollHeight = 0; this.clientHeight = 0; this.clientWidth = 0; this.title = ''; this.type = ''; this.disabled = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  get isConnected() { return true; }
  append(...ns) { for (const n of ns) this.appendChild(n); }
  appendChild(n) { if (n.isFrag) { for (const c of [...n.children]) this.appendChild(c); return n; } if (n.parentNode) n.parentNode.children.splice(n.parentNode.children.indexOf(n), 1); n.parentNode = this; this.children.push(n); return n; }
  insertBefore(n, ref) { if (n.isFrag) { for (const c of [...n.children]) this.insertBefore(c, ref); return n; } if (n.parentNode) n.parentNode.children.splice(n.parentNode.children.indexOf(n), 1); n.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(n); else this.children.splice(i, 0, n); return n; }
  prepend(n) { this.insertBefore(n, this.children[0] || null); }
  remove() { if (this.parentNode) { this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; } }
  set innerHTML(h) { this._html = h; this.children = []; }
  get textContent() { return this.children.length ? this.children.map((c) => c.textContent).join('') : this._text; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
  addEventListener(t, fn) { (this.listeners[t] || (this.listeners[t] = [])).push(fn); }
  focus() { El.focused = this; }
  click() { if (this.onclick) this.onclick({ stopPropagation() { }, preventDefault() { } }); }
  closest() { return null; }
  get classList() { const self = this; const list = () => self.className.split(/\s+/).filter(Boolean); return { contains: (c) => list().includes(c), add: (c) => { if (!list().includes(c)) self.className = [...list(), c].join(' '); }, remove: (c) => { self.className = list().filter((x) => x !== c).join(' '); }, toggle: (c, on) => { const has = list().includes(c); const want = on === undefined ? !has : !!on; if (want && !has) self.className = [...list(), c].join(' '); if (!want && has) self.className = list().filter((x) => x !== c).join(' '); return want; } }; }
  get previousElementSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) - 1] || null : null; }
  get nextElementSibling() { return this.nextSibling; }
  getBoundingClientRect() { const p = this.parentNode; return p && p.boxOf ? p.boxOf(this) : { top: 0, bottom: 1 }; }   // a list with a layout tells where its rows stand (⑨)
  _all() { return this.children.flatMap((c) => [c, ...c._all()]); }
  _is(sel) { const own = /^:scope > \.([\w-]+)\[data-vid="([^"]*)"\]$/.exec(sel); if (own) return this.classList.contains(own[1]) && this.dataset.vid === own[2]; if (sel.startsWith('.')) return this.classList.contains(sel.slice(1)); const a = /^\[data-([\w-]+)\]$/.exec(sel); if (a) return Object.keys(this.dataset).some((k) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()) === a[1]); return this.tagName === sel.toUpperCase(); }
  querySelectorAll(sel) { return this._all().filter((e) => e._is(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
const PANE_PATH = path.join(REPO, 'src/lib/channel-thread-pane.js');
const Pane = await import(pathToFileURL(PANE_PATH).href);   // BEFORE the fake document (utils.js wires page listeners only where one exists)
const realFetch = globalThis.fetch;
globalThis.document = { createElement: (t) => new El(t), createDocumentFragment: () => Object.assign(new El('#frag'), { isFrag: true }) };
const tick = () => new Promise((r) => setTimeout(r, 0));
const REC = (vendorId, text, extra = {}) => ({ vendorId, at: 1000 + vendorId.length, author: { id: 'u-' + vendorId, name: 'N' + vendorId }, text, ...extra });
globalThis.fetch = async () => ({ json: async () => ({ ok: true, records: [REC('m0', 'the root'), REC('m1', 'first reply', { replyTo: 'm0' }), REC('m2', 'second reply', { replyTo: 'm0' })], thread: { key: 'm0', root: 'm0', count: 2, separate: false, walked: true } }) });
/** The REAL pane with a conversation view whose thread-reply offer is `offered` (the window's getConv). */
async function paneWith(mod, offered, why = 'read-only-adapter') {
  const host = new El('div'); host.clientWidth = 1000;
  let conv = { offers: { threadReply: { offered, why: offered ? null : why } }, policy: { mode: 'direct' }, authority: 'send' };
  const p = mod.createThreadPane(host, { base: '/api/channels/a/c', renderRecord: (rec) => { const r = new El('div'); r.className = 'chanmsg'; r.dataset.vid = rec.vendorId; r.textContent = rec.text; return r; }, getConv: () => conv, observe: () => { } });
  p.open({ key: 'm0', root: 'm0', count: 2 });
  for (let i = 0; i < 20 && p.el.querySelectorAll('.chanmsg').length < 3; i++) await tick();
  await tick(); await tick();
  return { p, host, setOffered: (v) => { conv = { ...conv, offers: { threadReply: { offered: v, why: v ? null : why } } }; p.redrawFoot(); } };
}
/** What a person sees and gets (lane reaction-hover): a reply row's bar offers "thread" by the PURE table over the offer
 *  the bar was DRAWN under (`drawnOffered` — a bar drawn before a withdrawal is stale until the window re-syncs it), it is
 *  DISPLAYED unless the pane wears `.chanthread-noreply` (the CSS belt), and its press = `pane.pick(reply)` targets that
 *  reply in the composer ("Replying to …"). */
const CSS = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf-8');
const BM = await import(pathToFileURL(path.join(REPO, 'src/lib/msg-bar-model.js')).href);
const hidesPick = CSS.includes('.chanthread-noreply .chanmsg-bar-btn[data-act="thread"] { display: none; }');
const barOffers = (offered) => BM.msgBarActions({ inPane: true, place: null, conv: { offers: { threadReply: { offered } }, threads: { placements: ['chat', 'quote', 'thread'] } }, composer: 'direct' }).includes('thread');
const judge = (x, drawnOffered) => {
  const rows = x.p.el.querySelectorAll('.chanmsg').length;
  const inBar = barOffers(drawnOffered);
  const shown = inBar && !(hidesPick && x.p.el.classList.contains('chanthread-noreply'));
  const foot = () => x.p.el.querySelector('.chanthread-foot');
  const before = foot().textContent;
  if (shown) x.p.pick(REC('m2', 'second reply', { replyTo: 'm0' }));
  const after = foot().textContent;
  return { rows, inBar, shown, readOnly: !!foot().querySelector('.chanwin-readonly'), pressDid: before !== after, targeted: /Replying to/.test(after) };
}
{
  const ro = judge(await paneWith(Pane, false), false);
  ok(ro.rows === 3 && verdictOf(ro.readOnly), 'setup: the REAL pane over a fake DOM drew the thread (the root + two replies) and the foot is the read-only line', J(ro));
  ok(gateOf(hidesPick) && !ro.inBar && !ro.shown && !ro.pressDid && !ro.targeted, 'a thread that cannot be answered offers NO reply action in the rows\' bar (the PURE table) — nothing to press', J(ro));
  const on = judge(await paneWith(Pane, true), true);
  ok(gateOf(on.inBar) && gateOf(on.shown) && gateOf(on.pressDid) && gateOf(on.targeted) && !on.readOnly, 'where the thread CAN be answered the bar offers it and a press targets that reply ("Replying to …")', J(on));
  const x = await paneWith(Pane, true);
  x.setOffered(false);
  const stale = judge(x, true);
  ok(gateOf(x.p.el.classList.contains('chanthread-noreply')) && stale.shown === false, 'the offer withdrawn while the pane is open (a broadcast redraws the foot): a bar drawn before it is not displayed (`chanthread-noreply`) until the window re-syncs it', J(stale));
  const before = x.p.el.querySelector('.chanthread-foot').textContent;
  x.p.pick(REC('m2', 'second reply', { replyTo: 'm0' }));
  ok(x.p.el.querySelector('.chanthread-foot').textContent === before, '…and a pick that still arrives (a key on the stale button) changes nothing — the pane refuses it');
  x.setOffered(true);
  ok(!x.p.el.classList.contains('chanthread-noreply'), '…and it comes back when the offer does');
  // CONTROL: the pane without the class toggle — a stale bar's reply action is displayed on the read-only thread and its
  // press does nothing (the dead control the user pressed, one window re-sync later)
  const src = fs.readFileSync(PANE_PATH, 'utf-8');
  const toggle = "    pane.classList.toggle('chanthread-noreply', !(offer && offer.offered));\n";
  ok(verdictOf(src.includes(toggle)), 'CONTROL setup: the toggle line is found verbatim');
  const Old = await import(pathToFileURL(M.write(PANE_PATH, src.replace(toggle, ''), 'no-noreply')).href);
  const y = await paneWith(Old, true);
  y.setOffered(false);
  const c = judge(y, true);
  ok(gateOf(c.shown) && !c.pressDid && verdictOf(c.readOnly), 'CONTROL: the copy without the toggle SHOWS the stale reply action on the read-only thread and its press does nothing — the dead control the user pressed', J(c));
}
// ═══ ⑥ the pane's composer line wraps instead of cutting (the chrome leg measures it) ═══════════════════
console.log('⑥ the pane\'s composer line — where and how a reply goes — is never cut');
{
  const x = await paneWith(Pane, true);
  const note = x.p.el.querySelector('.chanwin-note-text');
  const inComposer = (n) => { for (let e = n; e; e = e.parentNode) if (e.classList && e.classList.contains('chanthread-composer')) return true; return false; };
  ok(gateOf(note) && gateOf(/Lands inside this thread · /.test(note.textContent)) && verdictOf(inComposer(note)), `setup: the REAL pane's composer draws its line inside .chanthread-composer ("${note && note.textContent}")`);
  const RULE = /\.chanthread-composer \.chanwin-note-text \{[^}]*white-space: normal;[^}]*overflow: visible;/;
  const css = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf-8');
  const judge = (c) => RULE.test(c) && /\.chanwin-note-text \{[^}]*white-space: nowrap;/.test(c);
  ok(verdictOf(judge(css)), 'the stylesheet lets THAT line wrap (white-space normal, nothing hidden) while the main composer keeps its one-line rule');
  const pre = css.replace(RULE, '.chanthread-composer .x-removed {');
  ok(pre !== css && !judge(pre), 'CONTROL: the stylesheet without the rule is judged red (the chrome leg shows the same copy cutting "…あなたとしてす…")');
  ok(verdictOf(read('scripts/test-channel-threads-ui.mjs').includes("whole(pane.querySelector('.chanthread-foot .chanwin-note-text'), 'pane composer line')")), 'WIRING: the chrome leg (h) measures the pane composer line whole in zh and ja at 360 px');
}
// ═══ ⑦ what the pane shows is the open thread's ══════════════════════════════════════════════════════
console.log('⑦ the pane: an answer, the words of a box, a line it says of itself — each the open thread\'s, and once');
{
  // its toast's door is a list here (the page's needs a page); the rest is the shipped pane
  const SRC = anchored(fs.readFileSync(PANE_PATH, 'utf-8'), "import { fetchJson, showToast, markTyped } from './utils.js';", "import { fetchJson, markTyped } from './utils.js';\nconst showToast = () => {};", 'the toast');
  const paneOf = async (tag, ...cut) => import(pathToFileURL(M.write(PANE_PATH, cut.length ? anchored(SRC, cut[0], cut[1], tag) : SRC, tag)).href);
  const PANE = await paneOf('pane-real');
  const TWO = { a: [REC('a0', 'the root of A'), REC('a1', 'a reply in A', { replyTo: 'a0' })], b: [REC('b0', 'the root of B'), REC('b1', 'a reply in B', { replyTo: 'b0' })] };
  const of = (k, more = {}) => ({ ok: true, records: TWO[k], thread: { key: `${k}0`, root: `${k}0`, count: 1, separate: false, walked: true }, ...more });
  const LATE = { ok: false, code: 'places-unread', error: 'could not be read just now' };
  /** the pane of one module; every ask of it is answered by hand */
  const world = (mod) => {
    const asks = [], host = new El('div'); host.clientWidth = 1000;
    globalThis.fetch = (url, o = {}) => new Promise((go) => { asks.push({ url: String(url), body: o.body ? JSON.parse(o.body) : null, answer: (x) => go({ json: async () => x }) }); });
    const conv = { offers: { threadReply: { offered: true, why: null } }, policy: { mode: 'direct' }, authority: 'send' };
    const p = mod.createThreadPane(host, { base: '/c', renderRecord: (rec) => { const r = new El('div'); r.className = 'chanmsg'; r.dataset.vid = rec.vendorId; r.dataset.at = String(rec.at); r.textContent = rec.text; return r; }, getConv: () => conv, observe: () => { } });
    const foot = () => p.el.querySelector('.chanthread-foot'), list = () => p.el.querySelector('.chanthread-list').children;
    return {
      p, box: () => foot().querySelector('textarea'), rows: () => list().filter((n) => n.classList.contains('chanmsg')).map((n) => n.dataset.vid).join(),
      lines: () => list().filter((n) => n.classList.contains('chanwin-empty') || n.classList.contains('chanthread-note') || n.classList.contains('chan-gap')).length,
      type: (v) => { const ta = foot().querySelector('textarea'); ta.value = v; for (const f of ta.listeners.input || []) f({ target: ta }); },
      press: () => foot().querySelector('[data-thread-send]').click(),
      ask: async () => { for (let i = 0; i < 40 && !asks.length; i++) await tick(); const x = asks.shift() || { url: 'nothing asked', answer: () => { } }; return x; },
      quiet: async () => { for (let i = 0; i < 8; i++) await tick(); return asks.length; },
    };
  };
  const open = async (w, k, more = {}) => { w.p.open({ key: `${k}0`, root: `${k}0`, count: 1, ...more }); const x = await w.ask(); x.answer(of(k)); await w.quiet(); return x.url; };

  const race = async (mod) => {
    const w = world(mod);
    w.p.open({ key: 'a0', root: 'a0', count: 1 }); const first = await w.ask();
    w.p.open({ key: 'b0', root: 'b0', count: 1 }); first.answer(of('a'));
    const second = await w.ask(), key = w.p.key(); second.answer(of('b')); await w.quiet();
    const o = { asked: second.url.split('?')[0], key, rows: w.rows() }; w.p.close(); return o;
  };
  const g = await race(PANE), r = await race(await paneOf('pane-any-answer', '    if (cur !== at) return 0;\n', ''));
  ok(g.asked === '/c/thread/b0' && g.key === 'b0' && g.rows === 'b0,b1', 'A opened, then B before A is answered: B is asked for, and B\'s replies are drawn', J(g));
  ok(r.key === 'a0' && r.asked === '/c/thread/a0', `RED, any answer taken: the pane of B becomes ${r.key}'s and asks for it again`, J(r));

  const words = async (mod) => {
    const w = world(mod), o = {};
    await open(w, 'a'); w.type('words for A'); await open(w, 'b'); o.inB = w.box().value; w.type('words for B');
    await open(w, 'a'); o.inA = w.box().value;
    w.press(); const sent = await w.ask(); o.to = sent.body.replyTo; await open(w, 'b');
    sent.answer({ ok: true, proposal: { state: 'sent' } }); await w.quiet(); o.stillB = w.box().value;
    await open(w, 'a'); o.after = w.box().value;
    w.type('one more'); w.press(); const last = await w.ask(); w.p.close(); last.answer({ ok: true, proposal: { state: 'sent' } }); await w.quiet();
    await open(w, 'a'); o.closed = w.box().value; w.p.close(); return o;
  };
  const wg = await words(PANE), wr = await words(await paneOf('pane-box-of-any', 'if (footOf && ta) drafts.set(footOf.key, ta.value);', 'if (cur && ta) drafts.set(cur.key, ta.value);'));
  const sr = await words(await paneOf('pane-sent-stays', '      drafts.delete(at.key); targets.delete(at.key);\n', '      if (cur) { drafts.delete(cur.key); targets.delete(cur.key); }\n'));
  ok(wg.inB === '' && wg.inA === 'words for A' && wg.to === 'a0' && wg.stillB === 'words for B' && wg.after === '' && wg.closed === '', 'the words typed in a thread wait for that thread; sent, they leave its box, whatever is open when the answer comes — B, or no pane at all', J(wg));
  ok(wr.inB === 'words for A', `RED, a box kept under the thread that is open: B's holds «${wr.inB}»`, J(wr));
  ok(sr.after === 'words for A', `RED, the open thread's words dropped at a send's end: A's box holds «${sr.after}» once more`, J(sr));

  const NONE = { ok: true, code: 'thread-not-loaded', records: [], thread: { key: null, root: 'a0', count: 0, separate: false, walked: false } };
  const said = async (mod) => {
    const w = world(mod), o = {};
    w.p.open({ key: 'a0', root: 'a0', count: 0 }); (await w.ask()).answer(NONE); await w.quiet(); o.first = w.lines();
    for (let i = 0; i < 3; i++) { w.p.onConversation(); (await w.ask()).answer(NONE); await w.quiet(); } o.again = w.lines();
    for (let i = 0; i < 2; i++) { w.p.onConversation(); (await w.ask()).answer(LATE); await w.quiet(); } o.late = w.lines();
    w.p.onPlaces(); (await w.ask()).answer(of('a')); await w.quiet(); o.then = [w.lines(), w.rows()].join(' ');
    // a thread listed apart: the walk's own refusal, the same line, and the walk asked again when they are read
    w.p.open({ key: 'b0', root: 'b0', count: 1, separate: true }); (await w.ask()).answer(of('b', { thread: { ...of('b').thread, separate: true } }));
    const walk = await w.ask(); o.walk = walk.url; walk.answer(LATE); await w.quiet(); o.walkSaid = w.lines();
    w.p.onPlaces(); (await w.ask()).answer(of('b', { thread: { ...of('b').thread, separate: true } })); const more = await w.ask(); o.walkAgain = more.url; more.answer({ ok: true, appended: 0 }); await w.quiet(); o.walkThen = w.lines();
    w.p.close(); return o;
  };
  const s = await said(PANE), sd = await said(await paneOf('pane-says-again', '    if (!prepend) dropEmpty();\n', ''));
  ok(s.first === 1 && s.again === 1 && s.late === 1 && s.then === '0 a0,a1', 'a thread that is not loaded says so in one line, however often it is read; «could not be read» takes that line\'s place; read, neither stands', J(s));
  ok(s.walk === '/c/thread/b0/refresh' && s.walkSaid === 1 && s.walkAgain === s.walk && s.walkThen === 0, 'a walk that could not be told says so once, is asked again when the replies are read, and its line goes', J(s));
  ok(sd.again === 4, `RED, nothing swept: the same line stands ${sd.again} times`, J(sd));

  // B-24f6: a long thread that is still being fetched, and a whole page of it that came since: the pane's newest page is no neighbour of the rows drawn
  const long = async (mod, { refuse = false, end = true } = {}) => {
    const w = world(mod), o = {}, L = w.p.el.querySelector('.chanthread-list'), last = () => { const d = L.children[L.children.length - 1].dataset; return d.gap === 'later' ? 'more' : d.threadLater ? 'later' : d.vid; };
    const page = (from, to, more) => ({ ok: true, records: Array.from({ length: to - from + 1 }, (_, i) => REC(`l${from + i}`, `reply ${from + i}`, { replyTo: 'l0' })), thread: { key: 'l0', root: 'l0', count: to, separate: false, walked: true }, ...(more ? { gaps: [{ later: true, state: 'open' }] } : {}) });
    Object.assign(L, { clientHeight: 100, scrollTop: 0, scrollHeight: 100 });   // who reads stands at the list's end
    const rows = () => { const r = w.rows().split(','); return `${r[0]}…${r.at(-1)} ${r.length}, ${w.lines()} line, ends ${last()}`; };
    w.p.open({ key: 'l0', root: 'l0', count: 49 }); (await w.ask()).answer(page(1, 49, true)); await w.quiet(); o.first = rows();
    w.p.onConversation(); (await w.ask()).answer(page(3, 52, true)); await w.quiet(); o.near = rows();
    L.scrollHeight = end ? 100 : 1000; L.scrollTop = 0;   // …or, by now, further up
    w.p.onConversation(); (await w.ask()).answer(page(71, 120, false)); const back = await w.ask(); o.back = back.url; back.answer(refuse ? LATE : page(21, 70, false)); await w.quiet(); o.far = rows(); o.at = L.scrollTop;
    const show = L.children[L.children.length - 1].querySelector('.mounts-btn');
    if (show) { show.click(); (await w.ask()).answer(page(71, 120, false)); await w.quiet(); o.shown = rows(); }
    w.p.close(); return o;
  };
  const lg = await long(PANE), lk = await long(PANE, { end: false }), lu = await long(PANE, { refuse: true }), lw = await long(PANE, { refuse: true, end: false });
  const lr = await long(await paneOf('pane-gap', '!older(replies[0], oldest) ? [replies[0]] : []', 'false ? [replies[0]] : []')), lx = await long(await paneOf('pane-under-reader', 'if (!whole && !atEnd()) waits = true;', 'if (false) waits = true;'), { refuse: true, end: false });
  ok(lg.first === 'l1…l49 49, 1 line, ends more' && lg.near === 'l1…l52 52, 1 line, ends more', 'a thread that is still being fetched says so behind its last reply, once, whatever comes in between', J(lg));
  ok(lg.far === 'l1…l120 120, 0 line, ends l120' && /[?&]before=1003&beforeId=l71$/.test(lg.back), 'a whole page of later replies: what stands between it and the rows here is read back and drawn too, and the line goes with the last of them', J(lg));
  ok(lk.far === lg.far && lk.at === 0, 'for one who reads further up the same, and nothing moves under their eyes', J(lk));
  ok(lu.far === 'l71…l120 50, 0 line, ends l120', 'not to be read back, for one who stands at the list\'s end: the list is drawn anew with that page, and nothing is left out in the middle', J(lu));
  ok(lw.far === 'l1…l52 52, 1 line, ends later' && lw.at === 0 && lw.shown === 'l71…l120 50, 0 line, ends l120', 'for one who reads further up nothing is drawn anew then: a line behind the last reply says that later ones have arrived, and its button shows them', J(lw));
  ok(lr.far === 'l1…l120 102, 0 line, ends l120', `RED, drawn behind the rows that stand: eighteen replies between them are nowhere (${lr.far})`, J(lr));
  ok(lx.far === 'l71…l120 50, 0 line, ends l120', 'RED, drawn anew under one who reads', J(lx));

  // B-7169: a reply that came between two of the rows drawn (it was missing there), and the line that says so meanwhile
  const between = async (mod) => {
    const w = world(mod), o = {}, R = (i) => ({ ...REC(`k${i}`, `reply ${i}`, { replyTo: 'k0' }), at: 1000 + i }), th = { key: 'k0', root: 'k0', count: 9, separate: false, walked: true };
    const L = w.p.el.querySelector('.chanthread-list'), row = (id) => L.children.find((n) => n.dataset.vid === id), drawnAs = () => L.children.map((n) => (n.dataset.gap ? `[${n.dataset.gap}]` : n.dataset.vid)).join(' ');
    w.p.open({ key: 'k0', root: 'k0', count: 9 });
    (await w.ask()).answer({ ok: true, records: [R(1), R(2), R(8), R(9)], thread: th, gaps: [{ before: 'k8', at: 1008, from: 1002, to: 1008, n: 0, state: 'open' }] }); await w.quiet(); o.missing = drawnAs(); const stood = row('k8');
    w.p.onConversation(); (await w.ask()).answer({ ok: true, records: [1, 2, 5, 6, 8, 9].map(R), thread: th, gaps: [{ before: 'k5', at: 1005, from: 1002, to: 1005, n: 0, state: 'open' }] }); await w.quiet(); o.some = drawnAs();
    w.p.onConversation(); (await w.ask()).answer({ ok: true, records: [1, 2, 3, 4, 5, 6, 8, 9].map(R), thread: th }); await w.quiet(); o.whole = drawnAs(); o.same = row('k8') === stood;
    w.p.close(); return o;
  };
  const bg = await between(PANE), br = await between(await paneOf('pane-between', 'if (next) list.insertBefore(one, next); else list.appendChild(one);', 'list.appendChild(one);'));
  ok(bg.missing === 'k1 k2 [open] k8 k9' && bg.some === 'k1 k2 [open] k5 k6 k8 k9' && bg.whole === 'k1 k2 k3 k4 k5 k6 k8 k9' && bg.same, 'replies missing between two of a thread: said right there; those that come stand at their own place, the rows that stood standing, and the line goes with the last', J(bg));
  ok(verdictOf(/k9.*k5/.test(br.some)), `RED, drawn behind the rows that stand: they end up below the newest (${br.some})`, J(br));

  // B-7169: the hub brought what was missing further up than the newest page reaches: a line stood there, or none (one reply was pushed and stands alone)
  const far = async (mod, alone) => {
    const w = world(mod), o = {}, id = (i) => `k${String(i).padStart(3, '0')}`, R = (i) => ({ ...REC(id(i), `reply ${i}`, { replyTo: 'k000' }), at: 1000 + i }), span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => R(a + i));
    const th = { key: 'k000', root: 'k000', count: 149, separate: false, walked: true }, said = (records, gaps) => ({ ok: true, records, thread: th, ...(gaps ? { gaps } : {}) });
    w.p.open({ key: 'k000', root: 'k000', count: 9 }); (await w.ask()).answer(alone ? said([R(1), R(2), R(149)]) : said([R(1), R(2), ...span(100, 149)], [{ before: id(100), at: 1100, from: 1002, to: 1100, n: 0, state: 'open' }])); await w.quiet();
    o.first = w.lines(); w.p.onConversation(); (await w.ask()).answer(said(span(100, 149)));
    o.asked = []; for (const [a, b] of [[50, 99], [1, 49]]) { const x = await w.ask(); o.asked.push(new URL(x.url, 'http://x').searchParams.get('beforeId')); x.answer(said(span(a, b))); }
    await w.quiet(); const rows = w.rows().split(','); Object.assign(o, { n: rows.length, inOrder: rows.join() === rows.slice().sort().join(), lines: w.lines() }); w.p.close(); return o;
  };
  const fl = await far(PANE, false), fa = await far(PANE, true), rl = await far(await paneOf('pane-line-gone', '...gaps.stale().map(', '...[].map('), false), ra = await far(await paneOf('pane-alone', '!drawn.has(replies[0].vendorId) &&', '!replies.some((x) => drawn.has(x.vendorId)) &&'), true);
  ok(fl.first === 1 && fl.n === 149 && fl.inOrder && fl.lines === 0 && fl.asked.join() === 'k100,k050', 'the hub brought what a line said was missing: it is read back to the reply before that line and drawn there, and the line goes', J(fl));
  ok(fa.n === 149 && fa.inOrder && fa.asked.join() === 'k100,k050', 'one was pushed and stood alone, the ones before it came later: they are read back too', J(fa));
  ok(rl.n === 52 && rl.lines === 0, `RED, the line goes and nothing else: ${149 - rl.n} replies are nowhere, and nothing says so`, J(rl));
  ok(ra.n === 52, `RED, one drawn row taken for the whole page: ${149 - ra.n} replies are nowhere`, J(ra));

  // B-7169: a pane opened from a reply whose thread's first message is not held; that one comes later
  const topped = async (mod) => {
    const w = world(mod), o = {}, R = (i) => ({ ...REC(`t${i}`, `said ${i}`, i ? { replyTo: 't0' } : {}), at: 1000 + i }), said = (root, ...is) => ({ ok: true, records: is.map(R), thread: { key: 'tk', root, count: 2, separate: false, walked: true } });
    w.p.open({ key: 'tk', root: null, count: 1 }); (await w.ask()).answer(said(null, 5)); await w.quiet(); o.first = w.rows();
    w.p.onConversation(); (await w.ask()).answer(said('t0', 0, 5, 6)); await w.quiet(); o.then = w.rows(); w.p.close(); return o;
  };
  const tp = await topped(PANE), tpr = await topped(await paneOf('pane-root-last', 'if (cur.rootRec && recs[0] === cur.rootRec) list', 'if (false) list'));
  ok(tp.first === 't5' && tp.then === 't0,t5,t6', "a thread's first message that comes after its replies were drawn stands on top of them", J(tp));
  ok(tpr.then === 't5,t6,t0', `RED, drawn where the page ends: ${tpr.then}`, J(tpr));

  // ⑧ the one line of src/lib/channel-gaps.js over a window's list
  console.log('⑧ what is not here yet is said at its spot');
  const GAPS_PATH = path.join(REPO, 'src/lib/channel-gaps.js'), GSRC = fs.readFileSync(GAPS_PATH, 'utf-8');
  const gapsOf = async (tag, ...cut) => import(pathToFileURL(M.write(GAPS_PATH, cut.length ? anchored(GSRC, cut[0], cut[1], tag) : GSRC, tag, { same: !cut.length })).href);
  const inWindow = async (mod) => {
    const list = new El('div'), o = {}, shown = [];
    globalThis.CSS = { escape: (s) => s };
    const row = (i) => { const r = new El('div'); r.className = 'chanmsg'; r.dataset.vid = `m${i}`; r.dataset.at = String(1000 + i); return r; };
    const day = () => { const d = new El('div'); d.className = 'chanmsg-day'; return d; };
    const saysAs = () => list.children.map((n) => (n.dataset.gap ? `[${n.dataset.gap}${n.querySelector('.chan-gap-show') ? '+' : ''}]` : n.dataset.vid || 'day')).join(' ');
    const g = mod.createGapLines(list, { show: async (r) => { shown.push(r && r.dataset.vid); } });
    list.append(row(1), row(2), day(), row(8), row(9));
    const S = (id, more = {}) => ({ before: `m${id}`, at: 1000 + id, from: 1002, to: 1000 + id, n: 0, state: 'open', ...more });
    g.heard([S(8)]); g.draw(); o.open = saysAs();
    g.draw(); o.again = saysAs();
    g.heard([S(5, { n: 3 })]); g.draw(); o.behind = saysAs();
    const b = list.querySelector('.chan-gap-show'); if (b) { for (const f of b.listeners.click) f(); await tick(); await tick(); o.free = b.disabled === false; } o.shown = shown.join();
    g.heard([S(3, { n: 5, state: 'done', to: 1007 })]); list.insertBefore(row(3), list.children.find((n) => n.dataset.gap)); g.draw(); o.done = saysAs(); o.words = list.querySelector('.chan-gap').textContent;
    g.heard([]); g.draw(); o.told = saysAs();
    // where nothing says so any longer: which rows have what was brought right before them; and a row being read keeps its place
    const h2 = new El('div'), g2 = mod.createGapLines(h2); h2.append(row(1), row(2), row(8), row(9)); g2.heard([S(8)]); g2.draw(); const behindOf = () => g2.stale().map((x) => `${x.row.dataset.vid}${x.gone ? ' gone' : ''}`).join();
    o.stale = [behindOf()]; g2.heard([S(5)]); o.stale.push(behindOf()); g2.heard([]); o.stale.push(behindOf()); o.stale = o.stale.join(' / ');
    const v = new El('div'), at = (x) => ({ top: v.children.indexOf(x) * 10 - v.scrollTop, bottom: v.children.indexOf(x) * 10 + 10 - v.scrollTop }); v.scrollTop = 25; for (const i of [1, 2, 8, 9]) { const x = row(i); x.getBoundingClientRect = () => at(x); v.append(x); }
    mod.keepView(v, () => v.insertBefore(row(3), v.children[2])); o.view = v.scrollTop;
    const far = new El('div'), gf = mod.createGapLines(far); far.append(row(8), row(9)); gf.heard([S(5)]); gf.draw(); o.above = far.children.length;
    return o;
  };
  const W1 = await inWindow(await gapsOf('gaps-real')), W2 = await inWindow(await gapsOf('gaps-under-the-day', "p && p.classList.contains('chanmsg-day') ? p : row", 'row')), W3 = await inWindow(await gapsOf('gaps-forgotten', "if (s.state === 'done') told.set(keyOf(s), s);", ';'));
  ok(W1.open === 'm1 m2 [open] day m8 m9' && W1.again === W1.open, 'it stands right before the message, above its day line, once', J(W1));
  ok(W1.behind === 'm1 m2 [open+] day m8 m9' && W1.shown === 'm8' && W1.free === true, 'what came since these rows were drawn is offered at the line, and its press asks for what stands before that row', J(W1));
  ok(W1.done === 'm1 m2 [done] m3 day m8 m9' && verdictOf(/^5 messages from .+ to .+ were brought later$/.test(W1.words)) && W1.told === W1.done, 'a finished one says how many came, and stays while the window stands though the hub has let go of it', J(W1));
  // what a finished one says of those that name the person, and what an end is the hub's own; which finished lines were looked at
  const GR = await gapsOf('gaps-words'), saysOf = (more) => GR.gapText({ before: 'm8', at: 1008, from: 1002, to: 1007, n: 5, ...more });
  const says4 = [saysOf({ state: 'done', you: 2 }), saysOf({ state: 'ended' }), saysOf({ state: 'ended', code: 'too-far' }), saysOf({ state: 'open', you: 3 }), saysOf({ state: 'ended', you: 1 })];
  ok(/^5 messages from .+ to .+ were brought later, 2 naming you$/.test(says4[0]) && /still being brought… \(3 of those that came name you\)$/.test(says4[3]) && /the service does not give them \(1 of those that came name you\)$/.test(says4[4]), 'a finished one says how many of them name the person, and so does one that is not finished, of those that came', J(says4));
  ok(/the service does not give them$/.test(says4[1]) && /^Messages from .+ to .+ are missing here: VibeSpace stopped asking for them$/.test(says4[2]), 'where the hub gave up, the words do not say it of the service', J(says4));
  const looked = async (mod) => {
    const eyes = [], was = globalThis.IntersectionObserver; globalThis.IntersectionObserver = class { constructor(cb) { this.cb = cb; this.on = []; eyes.push(this); } observe(x) { this.on.push(x); } disconnect() { this.on = []; } };
    try {
      const list = new El('div'), row = (i) => { const r = new El('div'); r.className = 'chanmsg'; r.dataset.vid = `m${i}`; r.dataset.at = String(1000 + i); return r; }, g = mod.createGapLines(list, { conv: 'a/c' }); list.append(row(1), row(8));
      const S = { key: 'top1', before: 'm8', at: 1008, from: 1002, to: 1008, n: 0 }, seen = () => mod.seenGaps('a/c').join(), o = {}, look = (v) => eyes[0].cb(eyes[0].on.map((target) => ({ target, isIntersecting: v })));
      let desk = true; const onDesk = () => { for (const x of eyes[0].on) x.checkVisibility = () => desk; };
      g.heard([{ ...S, state: 'open' }]); g.draw(); look(true); o.open = seen();
      g.heard([{ ...S, state: 'done', n: 6 }]); g.draw(); onDesk(); look(false); o.far = seen(); document.hidden = true; look(true); o.hidden = seen(); document.hidden = false; desk = false; o.elsewhere = seen();
      desk = true; o.seen = seen(); o.other = mod.seenGaps('a/d').join(); mod.gapsTold('a/c', ['top1']); o.told = seen(); look(false); look(true); o.again = seen();
      g.heard([{ ...S, key: 'top2', state: 'done', n: 1 }]); g.draw(); onDesk(); desk = false; look(true); desk = true; look(false); o.left = seen(); g.cleared(); o.on = eyes[0].on.length; mod.gapsTold('a/c', ['top2']);
      const names = (you) => { g.heard([{ ...S, key: 'top3', state: 'open', you }]); g.draw(); onDesk(); look(true); return seen(); }; o.names = names(2); mod.gapsTold('a/c', ['top3@2']); o.same = names(2); o.more = names(4);
      return o;
    } finally { globalThis.IntersectionObserver = was; }
  };
  const L1 = await looked(await gapsOf('gaps-looked')), L2 = await looked(await gapsOf('gaps-drawn-is-seen', 'if ((inside || inView.has(line)) && shown(line))', 'if (shown(line))')), L3 = await looked(await gapsOf('gaps-asked-once', 'if (c === conv && shown(line)) noteSeen(conv, line._key);', ';')), L4 = await looked(await gapsOf('gaps-told-again', 'if (!(toldIn.get(conv) || new Set()).has(key)) put(', 'put('));
  ok(L1.open === '' && L1.far === '' && L1.hidden === '' && L1.seen === 'top1' && L1.other === '' && L1.told === '' && L1.on === 0, 'a finished line counts as seen once it stood in the view of a page that is looked at, for its own conversation, until a Mark read has told the hub', J(L1));
  ok(L1.elsewhere === '' && L1.again === '' && L1.left === 'top2', 'its window stood on another desktop when it came into view, and no observer calls when that one is shown: it is asked again at the Mark read, and when the line leaves the view. Told once, it is not told with every touch', J(L1));
  ok(L3.seen === '' && L4.told === 'top1', 'RED, asked by the observer alone: the line was read and stays. RED, not kept that it was told: a line in view sends a Mark read with every touch', J({ L3, L4 }));
  const L5 = await looked(await gapsOf('gaps-open-unseen', 'if (io && sight)', "if (io && spot.state === 'done')"));
  ok(L1.names === 'top3@2' && L1.same === '' && L1.more === 'top3@4', 'one that is still being brought, and says that two of those that came name the person: seen with that number, told once; two more came, and it is seen anew', J(L1));
  ok(L5.names === '', 'RED, the finished ones alone: the mark on the row of one that never comes to its end stands for good', J(L5));
  ok(L2.far.split(',').includes('top1'), 'RED, drawn taken for seen: a line far above the view is marked read with the rest', J(L2));
  const W4 = await inWindow(await gapsOf('gaps-view-moves', 'if (moved) list.scrollTop += moved / (box.height / list.offsetHeight || 1);', ''));
  ok(W1.stale === ' / m8 / m8 gone', 'a line whose spot moved, or went, names the row that has the brought messages right before it', J(W1));
  ok(W1.view === 35 && W4.view === 25, 'a row put in further up moves nothing under the reader\'s eyes. RED, not made up for: what is read slides away', J({ real: W1.view, red: W4.view }));
  ok(W1.above === 2, 'a spot older than every row drawn is not said among them', J(W1));
  ok(W2.open === 'm1 m2 day [open] m8 m9', `RED, the day line not reckoned with: it stands between a day and its first message (${W2.open})`, J(W2));
  ok(W3.told === 'm1 m2 m3 day m8 m9', 'RED, not kept: the opening of the window, which is the Mark read, takes the line away before it was read', J(W3));
  // the WINDOW's own text, cut out and run over a list that is no element: what heals a page drawn without its places, and what is told while a page is out
  const WIN = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf-8'), KEY = 'acct/room';
  const cutOf = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`SETUP: the window's text moved: ${from}`); return src.slice(a, b); };
  const windowOf = (src) => {
    const S = { toasts: 0, gained: [], shown: {}, asks: [], ctl: new AbortController(), base: '/c', adapterId: 'acct', convId: 'room', pane: null, t: (s) => s, serial: (fn) => fn(), split: { appendChild() {} }, list: { scrollHeight: 0, scrollTop: 0, clientHeight: 0 },
      el: () => ({ setAttribute() {}, hidden: false }), showToast: () => { S.toasts++; }, gainPlace: (x) => S.gained.push(x.vendorId), applyReactions: (vid, r) => { S.shown[vid] = r.join(); }, fetchJson: (url) => new Promise((go) => S.asks.push({ url, go })) };
    S.winInfo = { _listenerCtl: S.ctl };
    const scope = new Proxy(S, { has: () => true, get: (o, k) => (k === Symbol.unscopables ? undefined : k in o ? o[k] : globalThis[k]) });
    const made = new Function('scope', `with (scope) { return (() => { const key = '${KEY}';
      ${cutOf(src, '  const pagesOwed = new Map(), rowsOwed', '  /** A drawn row gains its place')}
      ${cutOf(src, '  let readsOut = 0;', '  function patch() {')}
      const hear = (msg) => { ${cutOf(src, '    let sideOnly = applySide(msg);', '    if (sideOnly) return;')} };
      return { hear, notePlaces, whileRead, line: () => !placesLine.hidden, owed: () => pagesOwed.size };
    })(); }`)(scope);
    return Object.assign(S, made, { word: (w) => made.hear({ places: { [KEY]: w } }), answer: async (r) => { S.asks.at(-1).go(r); for (let i = 0; i < 4; i++) await tick(); } });
  };
  // …and the list itself: open over the night, its twenty rows stand while a catch-up lands under it, then the rest between them
  const listOf = async (src, tag, gapsFrom = []) => {
    const list = new El('div'), drawn = new Set(), held = [], ctl = new AbortController(), S = { gaps: [], asks: 0, drawnAnew: 0, posts: [], PAGE: 50, BACK_PAGES: 5, base: '/c', adapterId: 'acct', convId: 'room', oldest: 1001, oldestId: 'm001', placesHeard: 0, drawn, list, winInfo: { _listenerCtl: ctl },
      createGapLines: (await gapsOf(tag, ...gapsFrom)).createGapLines, among: STR.among, serial: (fn) => fn(), whileRead: (fn) => fn(), t: (s) => s, showToast() {}, routeErrorText: () => 'refused', isDraftRecord: () => false, dedupeDays() {}, observeRows() {}, notePlaces() {}, applyReactions() {}, applyPagePlaces() {}, renderBar: async () => ({}), renderNow: async () => { S.drawnAnew++; }, tailSlot: () => null,
      seenGaps: () => S.eyes || [], gapsTold: (c, keys) => { S.told = `${c} ${keys}`; },
      rowsOf: (recs) => { const f = document.createDocumentFragment(); for (const x of recs) { drawn.add(x.vendorId); const r = new El('div'); r.className = 'chanmsg'; r.dataset.vid = x.vendorId; r.dataset.at = String(x.at); r.dataset.author = 'ada'; f.appendChild(r); } return f; },
      fetchJson: async (url, o) => { if (o && o.method === 'POST') { S.posts.push(o.body); return { ok: true }; } S.asks++; const q = new URLSearchParams(url.split('?')[1]), b = q.get('before'), have = held.filter((x) => b === null || x.at < Number(b)).sort((x, y) => x.at - y.at); return { ok: true, records: have.slice(-Number(q.get('limit'))), gaps: S.gaps }; } };
    const scope = new Proxy(S, { has: () => true, get: (o, k) => (k === Symbol.unscopables ? undefined : k in o ? o[k] : globalThis[k]) });
    const made = new Function('scope', `with (scope) { return (() => {
      ${cutOf(src, '  const gaps = createGapLines(list,', '  /** Rows for records oldest-first;')}
      ${cutOf(src, '  function tailSeam() {', '  /** ONE QUEUE for every list mutation')}
      ${cutOf(src, '  async function patchNow() {', '  /**\n   * MARKING READ IS A USER ACTION')}
      ${cutOf(src, '  let readInFlight = false, markSaid = false;', '  // P3: this conversation')}
      return { patchNow, markRead };
    })(); }`)(scope);
    const id = (i) => `m${String(i).padStart(3, '0')}`, land = (from, to) => { for (let i = from; i <= to; i++) held.push({ vendorId: id(i), at: 1000 + i }); };
    /** the rows as runs, the line among them */
    const says = () => { const out = []; let a = 0, z = 0; const end = () => { if (a) out.push(a === z ? `${a}` : `${a}-${z}`); a = 0; }; for (const n of list.children) { if (n.dataset.gap) { end(); out.push(`[${n.dataset.gap}${n.querySelector('.chan-gap-show') ? '+' : ''}]`); continue; } const i = Number(n.dataset.vid.slice(1)); if (a && i === z + 1) z = i; else { end(); a = z = i; } } end(); return out.join(' '); };
    return Object.assign(S, made, { land, says, spot: (i, more = {}) => ({ key: id(151), before: id(i), at: 1000 + i, from: 1020, to: 1000 + i, n: 0, state: 'open', ...more }), press: async () => { const b = list.querySelector('.chan-gap-show'); if (b) for (const f of b.listeners.click) f(); for (let i = 0; i < 6; i++) await tick(); } });
  };
  const STR = require(path.join(REPO, 'src/channel-stretch.js'));
  const overNight = async (src, tag, gapsFrom = []) => {
    const w = await listOf(src, tag, gapsFrom), o = {}; w.land(1, 20); w.list.append(w.rowsOf(Array.from({ length: 20 }, (_, i) => ({ vendorId: `m${String(i + 1).padStart(3, '0')}`, at: 1001 + i }))));
    w.land(151, 350); w.gaps = [w.spot(151)]; await w.patchNow(); o.lands = w.says(); o.asks = w.asks;
    w.land(51, 150); w.gaps = [w.spot(51)]; await w.patchNow(); o.offers = w.says(); await w.press(); o.pressed = w.says(); await w.press(); o.twice = w.says();
    w.land(21, 50); w.gaps = []; await w.patchNow(); o.whole = w.says(); o.anew = w.drawnAnew; return o;
  };
  const N1 = await overNight(WIN, 'gaps-night'), N2 = await overNight(anchored(WIN, 'page.length >= PAGE && !page.some((x) => drawn.has(x.vendorId)); n++)', 'false; n++)', 'the newest page alone'), 'gaps-night-page'),
    N3 = await overNight(anchored(WIN, 'for (const x of gaps.stale()) if (x.gone', 'for (const x of []) if (x.gone', 'the line that went not asked'), 'gaps-night-went'), N4 = await overNight(anchored(WIN, 'show: (row) => serial(() => whileRead(() => bringBefore(row)))', 'show: () => {}', 'a press that brings nothing'), 'gaps-night-press');
  ok(N1.lands === '1-20 [open] 151-350' && N1.asks === 5, 'a window that stood open over the night: two hundred land under it, and it reads back page by page to its own rows, the line between', J(N1));
  ok(N2.lands === '1-20 [open+] 301-350', `RED, the newest page alone: a hundred and fifty that are held stand behind three presses (${N2.lands})`, J(N2));
  ok(N1.offers === '1-20 [open+] 151-350' && N1.pressed === '1-20 [open+] 101-350' && N1.twice === '1-20 [open] 51-350', 'what is brought there since is offered at the line, and each press lays a page of it right before the row that stands behind the line then', J(N1));
  const N5 = await overNight(WIN, 'gaps-night-first-row', ['show(rowAfter(made))', 'show(made._row ||= rowAfter(made))']);
  ok(N5.pressed === N1.pressed && N5.twice === N5.pressed, `RED, the row of the first press kept: the second one brings nothing (${N5.twice})`, J(N5));
  ok(N4.pressed === N4.offers, 'RED, the press brings nothing', J(N4));
  ok(N1.whole === '1-350' && N1.anew === 0, 'brought whole, and marked read in another window: this one lays the rest where the line stood', J(N1));
  ok(N3.whole !== '1-350', `RED, not asked where a line went: ${N3.whole}, and nothing says that thirty stand between`, J(N3));
  // row B-d9d2: the sheet of a found message, drawn by the window's own text: a long thread's first message, then the found reply
  const sheetOf = (src) => {
    const day = () => { const d = new El('div'); d.className = 'chanmsg-day'; return d; }, drawRow = (rec, o) => { const r = new El('div'); r.dataset.vid = rec.vendorId; r.cont = o.cont; return r; };
    const draw = new Function('draftsOf', 'dayKey', 'daySeparator', 'renderRecord', 'renderDraftSection', 'gapLine', `${cutOf(src, 'export function renderAroundRows(', '\nexport function openChannelWindow(').replace('export ', '')}\nreturn renderAroundRows;`)((r) => ({ messages: r }), (at) => Math.floor(at / 864e5), day, drawRow, () => null, GR.gapLine);
    return (between, off = 0) => { const at = [1000, 61e3 + off, 121e3 + off], recs = ['m0', 'm70', 'm71'].map((vendorId, i) => ({ vendorId, at: at[i], author: { id: 'ada' } })), rows = draw(recs, { focus: 'm70', ...(between ? { gaps: STR.foundSpots({ from: { at: at[0], id: 'm0' }, to: { at: at[1], id: 'm70' } }) } : {}) });
      return { says: rows.map((n) => (n.dataset.gap ? `[${n.dataset.gap}]` : n.dataset.vid ? n.dataset.vid + (n.cont ? '~' : '') : 'day')).join(' '), words: rows.filter((n) => n.dataset.gap).map((n) => n.textContent).join() }; };
  };
  const SH = sheetOf(WIN), sheet1 = SH(true), sheet2 = SH(true, 2 * 864e5), sheet3 = SH(false), sheetNoLine = sheetOf(anchored(WIN, '    if (gap) out.push(gapLine(gap));\n', '', 'the line of the sheet'))(true), sheetJoined = sheetOf(anchored(WIN, '!!(!gap && prev &&', '!!(prev &&', 'the author said again'))(true);
  ok(sheet1.says === 'day m0 [ended] m70 m71~' && sheet2.says === 'day m0 [ended] day m70 m71~' && verdictOf(/^Messages from .+ to .+ are missing here: VibeSpace stopped asking for them$/.test(sheet1.words)), "a found reply of a long thread: between the thread's first message and it one line says from when to when messages are missing, above its day line", J([sheet1, sheet2]));
  ok(sheet3.says === 'day m0 m70~ m71~' && sheet3.words === '', 'a page with nothing left out says nothing', J(sheet3));
  ok(sheetNoLine.says === 'day m0 m70 m71~' && sheetJoined.says === 'day m0 [ended] m70~ m71~', "RED, no line: the two stand as neighbours. RED, the author not said again: the reply reads as the first message's next words", J([sheetNoLine, sheetJoined]));
  ok(verdictOf(fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf-8').includes('renderAroundRows(x.records || [], { focus: hit.vendorId, gaps: x.gaps })')), "the search dialog's sheet hands the page's spots to those rows");
  const mr = async (src, eyes) => { const w = await listOf(src, 'gaps-mark'); w.eyes = eyes; w.markRead(); await tick(); await tick(); return `${w.posts.join()} · ${w.told || ''}`; };
  const mk = [await mr(WIN, ['m151']), await mr(WIN, [])];
  ok(mk[0] === '{"seen":["m151"]} · acct/room m151' && mk[1].startsWith('{} · '), 'a Mark read names the finished lines that this page has shown, and forgets them once the hub has it', J(mk));
  /** the window is drawn: `read` = its person opened it; how many Mark reads go out */
  const opens = async (src, { read = true, unread = 0, eyes = [] } = {}) => {
    const S = { marks: 0, adapterId: 'acct', convId: 'room', list: new El('div'), gaps: { cleared() {} }, drawn: new Set(), draftsSeen: new Map(), sentSeen: [], draftSec: new El('div'), outboxSec: new El('div'), el: () => new El('div'), t: (s) => s, placesOver() {}, loadPage: async () => 1, renderOutbox: async () => {}, renderBar: async () => ({ unread }), seenGaps: () => eyes, markRead: () => { S.marks++; } };
    const scope = new Proxy(S, { has: () => true, get: (o, k) => (k === Symbol.unscopables ? undefined : k in o ? o[k] : globalThis[k]) });
    await new Function('scope', `with (scope) { return (() => { ${cutOf(src, '  async function renderNow(', '  // Paging upward: one page per top-scroll')} return renderNow; })(); }`)(scope)({ read }); return S.marks;
  };
  const op = [await opens(WIN, { eyes: ['m151'] }), await opens(WIN), await opens(WIN, { unread: 2 }), await opens(WIN, { read: false, unread: 2, eyes: ['m151'] })], opr = await opens(anchored(WIN, 'if (read && (c.unread || seenGaps(`${adapterId}/${convId}`).length)) markRead();', 'if (read && c.unread) markRead();', 'the unread alone'), { eyes: ['m151'] });
  ok(op.join() === '1,0,1,0' && opr === 0, 'the next opening tells of a finished line that was seen, though nothing is unread; a window that is only drawn anew marks nothing read. RED, the unread alone asked: the line stays', J({ op, opr }));
  // the row menu's Mark read, from the panel's own text
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf-8'), item = async (src, answer) => {
    const o = { posts: [], told: '' }, at = src.indexOf("    label: () => t('Mark read'),"), a = src.indexOf('    run: ', at), text = src.slice(a, src.indexOf('\n  });', a)); if (at < 0 || a < 0) throw new Error('SETUP: the menu row moved');
    const { run } = new Function('api', 'seenGaps', 'gapsTold', `return {\n${text}\n};`)(async (url, i) => { o.posts.push(`${url} ${i.body}`); return answer; }, (c) => (c === 'acct/room' ? ['m151'] : []), (c, keys) => { o.told += `${c} ${keys}`; });
    await run({ conv: { adapterId: 'acct', id: 'room' } }); return `${o.posts.join()} · ${o.told}`;
  };
  const pm = [await item(PANEL, { ok: true }), await item(PANEL, null)], pr = await item(anchored(PANEL, 'if (r && r.ok) gapsTold(at, seen); return r;', 'return r;', 'not kept that it was told'), { ok: true });
  ok(pm[0] === '/api/channels/acct/room/read {"seen":["m151"]} · acct/room m151' && pm[1].endsWith(' · '), 'the row menu names them too, and forgets them once the hub has it; refused, they are kept', J(pm));
  ok(pr.endsWith(' · '), 'RED, not kept that they were told: the next touch of that window sends them once more', J(pr));

  const PAGE = { places: 'later', records: [{ vendorId: 'm1', at: 5 }] }, WITH = { records: [{ vendorId: 'm1', at: 5, place: { kind: 'quote' } }] };
  const heals = async (src) => {
    const o = {};
    const a = windowOf(src); a.notePlaces(PAGE, 'limit=50', 0); o.says = a.line(); a.word('landed'); await a.answer(WITH); o.healed = `${a.asks.length} ${a.gained} ${a.line()} ${a.toasts}`;
    const c = windowOf(src); c.notePlaces(PAGE, 'limit=50', 0); c.word('landed'); c.ctl.abort(); await c.answer(WITH); o.closed = `${c.gained.length} ${c.toasts}`;
    const l = windowOf(src); l.notePlaces(PAGE, 'limit=50', 0); for (let i = 0; i < 4; i++) { const n = l.asks.length; l.word('landed'); if (l.asks.length > n) await l.answer(PAGE); } o.late = `${l.asks.length} ${l.toasts} ${l.line()} ${l.owed()}`;
    const u = windowOf(src); u.notePlaces(PAGE, 'limit=50', 0); u.word('unread'); o.unread = `${u.asks.length} ${u.toasts} ${u.line()} ${u.owed()}`;
    return o;
  };
  const h = await heals(WIN), closedRed = await heals(anchored(WIN, "        if (winInfo._listenerCtl?.signal.aborted) return;   // the window closed meanwhile\n", '', 'a closed window')),
    lateRed = await heals(anchored(WIN, ' || (r.places && tries >= PLACES_TRIES)', '', 'asked without end')), unreadRed = await heals(anchored(WIN, 'if (landed) healPlaces().catch(() => {}); else placesUnread();', 'if (landed) healPlaces().catch(() => {});', 'the word not heard'));
  ok(h.says && h.healed === '1 m1 false 0' && h.closed === '0 0', 'a page drawn without its places says so, asks once more at the word «landed», and its rows gain them; a window closed meanwhile draws nothing', J(h));
  ok(h.late === '3 1 false 0' && h.unread === '0 1 false 0', 'three answers still without them, or the word «unread»: said once, the line gone, and nothing more is asked', J(h));
  ok(closedRed.closed === '1 0' && lateRed.late === '4 0 true 1' && unreadRed.unread === '0 0 true 1', 'RED each: a closed window drawn into; a page asked again without end; «unread» not heard, the line stands for good', J({ closedRed, lateRed, unreadRed }));

  const told = async (src) => {
    const w = windowOf(src); let land; const page = new Promise((r) => { land = r; });
    const p = w.whileRead(async () => { await page; w.shown.m1 = 'as the page was read'; });
    w.hear({ patches: { [KEY]: { m1: { reactions: ['told since'] } } } }); const first = w.shown.m1;
    land(); await p; return `${first} · ${w.shown.m1}`;
  };
  const tg = await told(WIN), tr = await told(anchored(WIN, '    if (sideOnly && readsOut) toldMeanwhile.push(msg);\n', '', 'nothing kept for the page'));
  ok(tg === 'told since · told since', 'a reaction told while a page is out: drawn at once, and again over the page that was read before it', tg);
  ok(tr === 'told since · as the page was read', 'RED, not kept: the page draws the older one over it', tr);

  console.log('⑨ an older page lands: the row under the reader stays where it is, wherever they scrolled while the page was read');
  /** The list gets a layout: its rows one under the other, `high(row)` px each, in a view of 400 px, all of it drawn `zoom` times as large */
  const laid = (list, { high = () => 40, zoom = 1 } = {}) => {
    const tall = 400, sum = (xs) => xs.reduce((n, x) => n + high(x), 0); let at = 0;
    Object.defineProperties(list, { scrollHeight: { get: () => Math.max(tall, sum(list.children)) }, clientHeight: { value: tall }, offsetHeight: { value: tall }, scrollTop: { get: () => at, set: (v) => { at = Math.max(0, Math.min(v, list.scrollHeight - tall)); } } });
    list.getBoundingClientRect = () => ({ top: 0, bottom: tall * zoom, height: tall * zoom });
    list.boxOf = (x) => { const top = sum(list.children.slice(0, list.children.indexOf(x))) - at; return { top: top * zoom, bottom: (top + high(x)) * zoom }; };
  };
  const line = (cls) => { const n = new El('div'); n.className = cls; return n; }, rowFor = (vid) => { const r = line('chanmsg'); r.dataset.vid = vid; return r; }, vidOf = (i) => `m${String(i).padStart(3, '0')}`;
  const recsOf = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => ({ vendorId: vidOf(a + i), at: 1000 + a + i, author: { id: 'ada' } }));
  const scoped = (S, text) => new Function('scope', `with (scope) { return (() => { ${text} })(); }`)(new Proxy(S, { has: () => true, get: (o, k) => (k === Symbol.unscopables ? undefined : k in o ? o[k] : globalThis[k]) }));
  const GAPS = await gapsOf('gaps-older-page'), page = (S) => ({ list: new El('div'), PAGE: 50, oldest: 1101, oldestId: vidOf(101), asks: [], keepView: GAPS.keepView, fetchJson: () => new Promise((go) => S.asks.push(go)) });
  /** Each road: a list of the fifty newest, `ask()` = the page above them is asked, `land()` = its fifty come */
  const ROADS = {
    window: async (src, { empty = false, ...more } = {}) => {
      const S = {}; Object.assign(S, page(S), { base: '/c', placesHeard: 0, prepending: false, historyExhausted: false, olderInFlight: false, holdUntil: 0, unreadSaid: false, facts: () => ({}), pageUpVerdict: () => ({ page: true }), serial: (fn) => fn(), loadPage: (o) => made.loadPageNow(o),
        gaps: { heard() {}, draw() {} }, dedupeDays() {}, observeRows() {}, notePlaces() {}, tailSlot: () => null, rowsOf: (recs) => { const f = document.createDocumentFragment(); for (const x of recs) f.appendChild(rowFor(x.vendorId)); return f; } }, more);
      const made = scoped(S, `${cutOf(src, '  async function loadPageNow(', '  /** B-7169: WHAT IS MISSING, AT ITS SPOT;')}\n${cutOf(src, '  function pageUp(cause) {', '  // a wheel is input toward older only')}\nreturn { loadPageNow, pageUp };`);
      S.list.append(...recsOf(101, 150).map((x) => rowFor(x.vendorId)));
      if (empty) { S.list.textContent = ''; S.list.append(line('chanwin-empty')); }
      return { list: S.list, ask: () => made.pageUp('wheel'), land: () => S.asks[0]({ ok: true, records: recsOf(51, 100) }) };
    },
    group: async (src) => {
      const S = {}; Object.assign(S, page(S), { groupId: 'g', group: null, winInfo: {}, asksByItself: () => false, groupGen: 0, groupUnreadSaid: false, seen: new Set(), drawn: new Map(), clearedSeen: new Map(), known: new Map(), learnNames() {}, daySeparator: () => line('chanmsg-day'), dayKey: () => 'one day', authorKey: () => 'ada', GROUP_MS: 1, renderGroupRecord: (x) => rowFor(x.vendorId), dedupeDaysIn() {}, withTaken: (x) => x });
      scoped(S, `${cutOf(src, '  function place(recs, { prepend = false } = {}) {', '  // every group entry a broadcast carried bumps it')}\n${cutOf(src, '  async function loadPage({ prepend = false } = {}) {', '  function drawBar() {')}\n${cutOf(src, "  list.addEventListener('scroll', () => {\n    if (list.scrollTop > 4 || oldest === null) return;", '\n  // ')}`);
      S.list.append(...recsOf(101, 150).map((x) => rowFor(x.vendorId)));
      return { list: S.list, ask: () => S.list.listeners.scroll[0](), land: () => S.asks[0]({ ok: true, records: recsOf(51, 100) }) };
    },
    pane: async (mod, { none = false } = {}) => {
      const w = world(mod), said = (records) => ({ ok: true, records: records.map((x) => ({ ...x, text: 'words' })), thread: { key: vidOf(0), root: vidOf(0), count: 150, separate: false, walked: true } });
      w.p.open({ key: vidOf(0), root: vidOf(0), count: 150 }); (await w.ask()).answer(said([...recsOf(0, 0), ...recsOf(101, 150)])); await w.quiet();
      const list = w.p.el.querySelector('.chanthread-list'); let out = null;
      return { list, ask: async () => { for (const f of list.listeners.wheel) f({ deltaY: -100 }); out = await w.ask(); }, land: () => out.answer(none ? { ...said([]), exhausted: true, olderBeyondReach: true } : said(recsOf(51, 100))), end: () => w.p.close() };
    },
  };
  /** How far the reader's row moves when the page lands: `on` px scrolled down while it was read; `row` = whose place is asked, else the first message in view */
  const lands = async (road, src, { on = 0, row = null, more = {}, ...layout } = {}) => {
    const w = await ROADS[road](src, more); laid(w.list, layout); w.list.scrollTop = 0; await w.ask(); w.list.scrollTop = on;
    const n0 = w.list.children.length, x = w.list.children.find((n) => (row === 'any' || (row ? n.dataset.vid === row : n.classList.contains('chanmsg') && n.getBoundingClientRect().bottom > 0))), was = x.getBoundingClientRect().top;
    w.land(); for (let i = 0; i < 10; i++) await tick(); if (w.end) w.end();
    return w.list.children.length < n0 + 50 ? 'no page landed' : x.getBoundingClientRect().top - was;
  };
  const both = async (road, src, more = {}) => [await lands(road, src, { row: vidOf(101), ...more }), await lands(road, src, { on: 300, ...more })].join();
  const asked = '{ const before = list.scrollHeight; lay(); if (prepend) list.scrollTop = list.scrollHeight - before; }', NOW_KEPT = 'if (prepend) keepView(list, lay); else lay();   // B-9506: from where the reader is NOW, not from where the page was asked\n';
  const redOf = (next, to) => anchored(WIN, NOW_KEPT + next, `${to}\n${next}`, 'the place at the landing'), IN_WINDOW = '    observeRows(list);\n', IN_GROUP = '    if (!prepend && stick)';
  const od = [await both('window', WIN), await both('group', WIN), await both('pane', PANE)];
  const PANE_KEPT = 'keepView(list, () => list.insertBefore(rowsOf(recs, cur.root), rule ? rule.nextSibling : list.firstChild), { behind: rule });';
  const oldPane = await paneOf('pane-older-asked', PANE_KEPT, '{ const before = list.scrollHeight; list.insertBefore(rowsOf(recs, cur.root), rule ? rule.nextSibling : list.firstChild); list.scrollTop = list.scrollHeight - before; }');
  const oldRed = [await both('window', redOf(IN_WINDOW, asked)), await both('group', redOf(IN_GROUP, asked)), await both('pane', oldPane)];
  const noneRed = [await both('window', redOf(IN_WINDOW, 'lay();')), await both('group', redOf(IN_GROUP, 'lay();'))], headRed = await both('pane', await paneOf('pane-older-head', PANE_KEPT, PANE_KEPT.replace(', { behind: rule }', '')));
  ok(od.join(' ') === '0,0 0,0 0,0', 'fifty older messages land above a reader who waited at the top, or had scrolled 300 px on: no row of theirs moves, in a conversation\'s window, an agent group\'s and a thread\'s pane', J(od));
  ok(oldRed.join(' ') === '0,300 0,300 0,300', 'RED (as it was: the place counted from the top the page was asked at): who scrolled on is taken back those 300 px, in each of the three', J(oldRed));
  ok(noneRed.join(' ') === '2000,2000 2040,2040', 'RED, nothing written: the page pushes the reader\'s rows down by its whole height', J(noneRed));
  ok(headRed === '2000,0', 'RED, the thread\'s first message taken for the reader\'s row at the top: it stays, and every reply below it is pushed down', J(headRed));
  // the head alone fills the view: the page lands behind it, out of sight
  const tallHead = { high: (x) => (x.dataset.vid === vidOf(0) ? 900 : 40), row: vidOf(0) }, lh = [await lands('pane', PANE, tallHead), await lands('pane', oldPane, tallHead)];
  ok(lh.join() === '0,-2000', 'a first message longer than the view is being read: it stays. RED, as it was: the replies kept, and it is gone from the screen', J(lh));
  // no message yet, and the channel keeps older ones: the empty list's own line is what stands in view, and the page's newest message is right above it
  const seenRow = 'kids.find(inView)', noLine = await gapsOf('gaps-no-message', `|| ${seenRow}`, ''), eg = [await lands('window', WIN, { row: 'any', more: { empty: true } }), await lands('window', WIN, { row: 'any', more: { empty: true, keepView: noLine.keepView } })];
  ok(eg.join() === '360,2000', 'a page that lands in an empty list leaves the reader at its newest message, the list\'s own line under it. RED, the messages alone asked: they stand at the oldest of the page', J(eg));
  // where nothing older is kept a line says so on top: seen by who waited there, and it moves nobody who scrolled on
  /** → how far a message in view moved when that line came, and how far the list's place went along */
  const tops = async (road, src, on) => {
    let list, says, ask = async () => {}, end = () => {};
    if (road === 'window') {
      list = new El('div'); list.append(...recsOf(101, 150).map((x) => rowFor(x.vendorId)));
      const { markStart } = scoped({ list, keepView: GAPS.keepView, TOP_PX: 4, el: (tag, cls) => line(cls), t: (x) => x }, `${cutOf(src, '  function markStart(', '  /** Drop a day separator')}\nreturn { markStart };`); says = async () => markStart(true);
    } else { const w = await ROADS.pane(src, { none: true }); ({ list, ask, end } = w); says = async () => { w.land(); for (let i = 0; i < 10; i++) await tick(); }; }
    laid(list); list.scrollTop = 0; await ask(); list.scrollTop = on;
    const x = list.children.find((n) => n.dataset.vid === vidOf(110)), was = x.getBoundingClientRect().top; await says(); end();
    return list.children.some((n) => /chanwin-start|chanthread-beyond/.test(n.className)) ? `${x.getBoundingClientRect().top - was} ${list.scrollTop - on}` : 'nothing said';
  };
  const START = 'if (list.scrollTop > TOP_PX) keepView(list, lay); else lay();', BEYOND = 'if (list.scrollTop > TOP_PX) keepView(list, lay, { behind: rule }); else lay();';
  const ts = [await tops('window', WIN, 0), await tops('window', WIN, 300), await tops('pane', PANE, 0), await tops('pane', PANE, 300)], tr2 = [await tops('window', anchored(WIN, START, 'lay();', 'the start\'s line'), 300), await tops('pane', await paneOf('pane-beyond', BEYOND, 'lay();'), 300)];
  ok(ts.join() === '40 0,0 40,40 0,0 40' && tr2.join() === '40 0,40 0', 'the line «the beginning» goes above who waited at the top, in sight; under who scrolled on nothing moves. RED each, put in as it was: their rows go down by its height', J({ ts, tr2 }));
  // a page drawn larger than it is laid out (the size of the interface): a box is told in the screen's pixels
  const zoomRed = await gapsOf('gaps-zoom', ' / (box.height / list.offsetHeight || 1)', ''), zg = [await both('window', WIN, { zoom: 1.25 }), await both('window', WIN, { zoom: 1.25, more: { keepView: zoomRed.keepView } })];
  ok(zg.join(' ') === '0,0 -625,-625', 'the interface drawn a quarter larger: the same. RED, the screen\'s pixels taken for the list\'s own', J(zg));
}
globalThis.fetch = realFetch;
delete globalThis.document;

// ═══ ③ who reacted, in names only ════════════════════════════════════════════════════════════════
console.log('③ who reacted: names only — "You" for the owner, a nameless reactor counted, never an id');
{
  const eng = fakeEngine('who');
  await eng.pass('fake-poll', { force: true });
  const ids = ['fake-poll-ops-m3', 'fake-poll-ops-m4', 'fake-poll-ops-m5'];
  await eng.reactionsRefresh('fake-poll', 'fake-poll-ops', ids);
  await new Promise((res) => setTimeout(res, 20));   // a person's click comes after the list, never inside its millisecond
  const r = await eng.react('fake-poll', 'fake-poll-ops', 'fake-poll-ops-m4', 'fire');   // the owner's own click on a chip others hold
  const list = r && r.ok ? r.reactions : [];
  const fire = list.find((x) => x.key === 'fire');
  const ids4 = fire ? fire.by.map((b) => b.id) : [];
  ok(gateOf(fire) && gateOf(fire.mine) && gateOf(ids4.includes('u-me')) && verdictOf(fire.by.some((b) => !b.name && !b.self)), 'setup: the REAL engine\'s fold for the owner\'s 🔥 on m4 — `mine`, the owner\'s id in `by`, and a reactor the room has no name for (the fake\'s "u-cass": Cass never wrote in Ops room)', J(fire && fire.by));
  ok(fire.by.filter((b) => b.self === true).map((b) => b.id).join() === 'u-me', 'the fold marks the OWNER\'s entry `self` (the token\'s id) and no other', J(fire.by));
  const Pick = await import(pathToFileURL(path.join(REPO, 'src/lib/reaction-picker.js')).href);
  const words = Pick.whoText(fire);
  const idsShown = ids4.filter((id) => words.includes(id));
  ok(gateOf(/^You, /.test(words)) && idsShown.length === 0 && verdictOf(/and \d+ more$/.test(words)), `the chip's who-words: "${words}" — the owner is "You", no id appears (${ids4.length} ids in \`by\`)`, J({ words, idsShown }));
  const n = Number((/and (\d+) more$/.exec(words) || [])[1]);
  const drawn = words.split(' and ')[0].split(', ').length;
  ok(drawn + n === fire.count, `…and it still COUNTS everyone: ${drawn} drawn + ${n} more = ${fire.count}`);
  const other = [...eng.reactionsFor('fake-poll', 'fake-poll-ops', ids).values()].flat().find((x) => !x.mine && x.by.some((b) => !b.name));
  ok(gateOf(other) && !other.by.map((b) => b.id).some((id) => Pick.whoText(other).includes(id)), `a chip that is not the owner's, with a nameless reactor: "${other && Pick.whoText(other)}" — no id`, J(other && other.by));
  const PICK_SRC = read('src/lib/reaction-picker.js');
  ok(gateOf(PICK_SRC.includes("if (x.mine === true) { pop.appendChild(el('div', 'rx-who-row', t('You'))); rows++; }")) && gateOf(PICK_SRC.includes("if (b && b.self !== true && b.name) { pop.appendChild(el('div', 'rx-who-row', b.name)); rows++; }")) && !PICK_SRC.includes("b.name || t('unknown')"), 'WIRING: the long-press list says "You" for the owner and draws a row only for a NAME (no "unknown" rows — counted in "and N more")');
  ok(ZH.get('You') === '你' && JA.get('You') === 'あなた', 'the word "You" is in both dictionaries (你 / あなた)');
  // CONTROL: the pre-fix pair — whoList mapping `name || id`, whoText without the owner — prints the ids
  const RX_PATH = path.join(REPO, 'src/channel-reactions.js');
  const rxSrc = fs.readFileSync(RX_PATH, 'utf-8');
  const a = rxSrc.indexOf('function whoList(x, max = 3) {'), b = rxSrc.indexOf('\n}\n', a) + 3;
  ok(a > 0 && b > a, 'CONTROL setup: whoList is found');
  const oldWhoList = "function whoList(x, max = 3) {\n  const names = (x && Array.isArray(x.by) ? x.by : []).map((b) => b && (b.name || b.id)).filter(Boolean);\n  const shown = names.slice(0, Math.max(1, max));\n  const more = Math.max(0, (Number(x && x.count) || 0) - shown.length);\n  return { names: shown, more };\n}\n";
  const rxOld = M.write('src/channel-reactions.js', rxSrc.slice(0, a) + oldWhoList + rxSrc.slice(b), 'old-wholist');
  const pSrc = fs.readFileSync(path.join(REPO, 'src/lib/reaction-picker.js'), 'utf-8');
  const newWho = "  const parts = [...(w.self ? [t('You')] : []), ...w.names];\n  if (!parts.length) return x && x.count ? t('{n} reactions', { n: x.count }) : '';\n  const names = parts.join(', ');";
  const oldWho = "  if (!w.names.length) return x && x.count ? t('{n} reactions', { n: x.count }) : '';\n  const names = w.names.join(', ');";
  ok(gateOf(pSrc.includes(newWho)) && verdictOf(pSrc.includes("import * as Rx from '../channel-reactions.js';")), 'CONTROL setup: whoText\'s body and its import are found');
  const pOld = editAnchor(editAnchor(pSrc, newWho, oldWho, "src/lib/reaction-picker.js"), "import * as Rx from '../channel-reactions.js';", `import * as Rx from ${JSON.stringify(pathToFileURL(rxOld).href)};`, "src/lib/reaction-picker.js");
  const PickOld = await import(pathToFileURL(M.write(path.join(REPO, 'src/lib/reaction-picker.js'), pOld, 'old-whotext')).href);
  const cw = PickOld.whoText(fire);
  ok(gateOf(/u-me/.test(cw)) && !/^You/.test(cw), `CONTROL: the pre-fix pair words the same fold "${cw}" — the owner's own id, the words the user read`, cw);

  // ── B-0f7e: THE ROW OF A LIST THE SERVICE DID NOT END, drawn and patched: each count «87+», the row's end «150+ in all» — a word, no
  // button, always last; the chips are the same nodes when a click comes in, and the next whole list takes every mark away ──
  const RXM = require(RX_PATH);
  const SOME = 'Only some of the reactions to this message were read, so there may be more of each.';
  class Row extends El {
    querySelectorAll(sel) { const kid = /^:scope > \.([\w-]+)$/.exec(sel); return kid ? this.children.filter((c) => c.classList.contains(kid[1])) : super.querySelectorAll(sel); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    get firstElementChild() { return this.children[0] || null; }
    get lastElementChild() { return this.children[this.children.length - 1] || null; }
  }
  const VOCAB = { keys: [{ key: 'THUMBSUP', glyph: '👍', label: 'thumbs up' }, { key: 'HEART', glyph: '❤️', label: 'heart' }] };
  const people = new Map([['ou_a', 'Ada'], ['ou_b', 'Bo']]);
  const listed = (at, extra) => ({ k: 'rx', msg: 'm', at, form: 'snapshot', src: 'list', list: [{ key: 'THUMBSUP', count: 87, by: ['ou_a'], rids: ['r1'] }, { key: 'HEART', count: 63, by: ['ou_b'], rids: ['r2'] }], ...extra });
  const clicked = { k: 'rx', msg: 'm', at: 2000, form: 'delta', op: 'add', key: 'PARTY', actor: { id: 'ou_a', name: 'Ada' }, src: 'event' };
  const foldOf = (...side) => RXM.foldReactions(side, { names: people, vocabulary: VOCAB });
  const drive = (P) => {
    const row = new Row('div'), rec = { vendorId: 'm' }, texts = () => row.children[0].children.map((c) => c.textContent);
    P.patchReactionStrip(row, rec, foldOf(listed(1000, { more: true })), {});
    const strip = row.children[0], first = strip.children[0], end = strip.children[2], out = { drawn: texts() };
    out.end = end ? { tag: end.tagName, title: end.title } : null;
    out.chip = { title: first.title, label: first.getAttribute('aria-label') };
    P.patchReactionStrip(row, rec, foldOf(listed(1000, { more: true }), clicked), {});
    out.clicked = texts(); out.sameNodes = strip.children[0] === first && row.children[0] === strip;
    P.patchReactionStrip(row, rec, foldOf(listed(3000, {})), {});
    out.whole = texts(); out.wholeTitle = strip.children[0].title;
    P.patchReactionStrip(row, rec, foldOf(), {});
    out.gone = row.children.length;
    return out;
  };
  globalThis.document = { createElement: (t) => new Row(t) };
  try {
    const d = drive(Pick);
    ok(d.drawn.join(' ') === '👍87+ ❤️63+ 150+ in all' && d.end.tag === 'SPAN' && d.end.title === SOME && d.chip.title === `👍 Ada and 86 more · ${SOME}` && d.chip.label === 'thumbs up 87+', `B-0f7e: a row of which the service holds more: "${d.drawn.join(' ')}" — and a chip's hover says why`, J(d));
    ok(d.clicked.join(' ') === '👍87+ ❤️63+ :PARTY:1+ 151+ in all' && d.sameNodes, `B-0f7e: a reaction that comes in: "${d.clicked.join(' ')}" — the end stays last, the chips are the same nodes`, J(d.clicked));
    ok(d.whole.join(' ') === '👍87 ❤️63' && !d.wholeTitle.includes(SOME) && d.gone === 0, 'B-0f7e: the next list that is whole takes every mark away, and the last reaction gone takes the row with it', J([d.whole, d.wholeTitle, d.gone]));
    const noEnd = editAnchor(editAnchor(pSrc, '  spellTotal(strip, list);\n  if (!list.length) strip.remove();\n', '  if (!list.length) strip.remove();\n', 'src/lib/reaction-picker.js'), "import * as Rx from '../channel-reactions.js';", `import * as Rx from ${JSON.stringify(pathToFileURL(RX_PATH).href)};`, 'src/lib/reaction-picker.js');
    const r = drive(await import(pathToFileURL(M.write(path.join(REPO, 'src/lib/reaction-picker.js'), noEnd, 'end-not-patched')).href));
    ok(r.clicked.join(' ') === '👍87+ ❤️63+ 150+ in all :PARTY:1+' && r.whole.includes('150+ in all'), `CONTROL: a patch that leaves the end alone: "${r.clicked.join(' ')}", and a whole list that still says 150+`, J([r.clicked, r.whole]));
  } finally { delete globalThis.document; }
  ok(PICK_SRC.includes("if (x.atLeast) pop.appendChild(el('div', 'rx-who-bound', moreWords()));") && gateOf(ZH.get(SOME)) && gateOf(JA.get(SOME)), 'WIRING: the long-press list says it too (a phone has no hover), in the three languages');
}

// ═══ ④ a reaction digest is not a channel message ════════════════════════════════════════════════
console.log('④ a reaction on the agent\'s message waits as "a reaction notice" — never "a channel message", never a reply hint');
{
  const S = require(path.join(REPO, 'src/stash-summary.js'));
  const { renderMsgStash } = require(path.join(REPO, 'src/agent-routes.js'));
  const dir = path.join(ROOT, 'digest');
  fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  const registry = CH.createChannelRegistry();
  for (const m of [fake.fakePoll, fake.fakePush, fake.fakeScan]) registry.register(m);
  fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: 'fake-poll', kind: 'fake-poll', label: 'fake-poll', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, reactionPolicy: 'propose', push: null, scan: null }] }));
  const ladder = { calls: [], stash: [], async deliverToConversation(cid, text, opts) { ladder.calls.push({ cid, text, opts }); return { ok: true, lane: 'message' }; }, stashFor(cid, env) { ladder.stash.push({ cid, ts: Date.now(), ...env }); return { stored: true, why: null }; }, stashPeek(cid) { return ladder.stash.filter((x) => x.cid === cid); } };
  const eng = ENG.create({ dataDir: dir, env: {}, registry, broadcast: () => { }, log: quiet, deliver: ladder, serverSetting: () => undefined, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], now: () => Date.now() });
  engines.push(eng);
  const AGP = { kind: 'agent', id: 'agent-1', name: 'Worker' };
  await eng.pass('fake-poll', { force: true });
  await eng.setAccess('fake-poll', { kind: 'conversation', convId: 'fake-poll-ops' }, [{ principal: AGP, authority: 'draft' }]);
  const pr = await eng.propose({ ...AGP, groups: [], msgLevelFor: () => 'none' }, 'fake-poll', 'fake-poll-ops', { text: 'on it', replyTo: 'fake-poll-ops-m7', placement: 'thread' });
  const ap = pr.ok ? await eng.approve(pr.proposal.id) : null;
  await eng.settleWakes();
  const sentId = ap && ap.proposal && ap.proposal.result && ap.proposal.result.vendorMessageId;
  await eng.pass('fake-poll', { force: true });   // the fake files an in-thread reply into its world: the next pass ingests it
  ladder.stash.length = 0; ladder.calls.length = 0;
  const rx = sentId && eng.store.findRecord('fake-poll', 'fake-poll-ops', sentId) ? await eng.react('fake-poll', 'fake-poll-ops', sentId, 'tada') : null;
  for (let i = 0; i < 50 && !ladder.stash.length; i++) await new Promise((r) => setTimeout(r, 10));
  const dg = ladder.stash.filter((x) => x.cid === 'agent-1');
  ok(gateOf(sentId) && gateOf(rx) && gateOf(rx.ok) && dg.length === 1 && gateOf(/🎉 ×1 on your reply in Ops room/.test(dg[0].text)) && dg[0].source === 'channel' && dg[0].fromName === S.REACTION_DIGEST_FROM, 'setup: the REAL engine — the agent\'s in-thread reply sent (approved), the owner\'s 🎉 on it ⇒ ONE digest line in the agent\'s next-turn stash, filed under the one sender name', J({ sentId, rx: rx && rx.ok, dg }));
  const words = S.stashSummaryWords(S.summarize({ msg: dg }), (x, v) => (v ? x.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : x));
  ok(S.kindOf(dg[0]) === 'channel-reaction' && words.parts.join() === 'a reaction notice' && !/channel message/.test(words.parts.join()), `the strip above the composer: "${words.head}: ${words.parts.join(', ')}" — a reaction, never "a channel message"`, J(words));
  const inj = renderMsgStash(dg).text;
  ok(gateOf(/🎉 ×1 on your reply in Ops room/.test(inj)) && !/a channel message is answered with vibespace-channels reply/.test(inj), 'the agent\'s next prompt carries the digest line WITHOUT the "answer it with vibespace-channels reply" hint', inj);
  const withMsg = renderMsgStash([...dg, { source: 'channel', kind: 'notification', fromName: 'Channels · fake-poll', text: 'Ada: can someone look?', ts: Date.now() }]).text;
  ok(verdictOf(/a channel message is answered with vibespace-channels reply/.test(withMsg)), '…the hint still rides a stash that holds a channel MESSAGE (the digest beside it changes nothing)');
  ok(verdictOf(read('src/server/channels-engine.js').includes("const RX_DIGEST_FROM = require('../stash-summary.js').REACTION_DIGEST_FROM;")), 'WIRING: the engine files the digest under the ONE spelling the summary and the injection read');
  const k2 = ['a reaction notice', '{n} reaction notices'];
  ok(verdictOf(k2.every((k) => ZH.has(k) && JA.has(k) && !LATIN_ONLY.test(ZH.get(k)) && !LATIN_ONLY.test(JA.get(k)))), `the words in both dictionaries: zh "${ZH.get(k2[0])}" / "${ZH.get(k2[1])}" · ja "${JA.get(k2[0])}"`);
  ok(verdictOf(S.KIND_ORDER.every((k) => S.partWords({ kind: k, n: 1, label: 'X' }, (x) => x) !== 'a notice')), 'every kind in KIND_ORDER has its own words (the new one included — never the generic "a notice")');
  // CONTROLS: the pre-fix kindOf (a digest is a "channel message") and the pre-fix hint (it rides any channel source)
  const SS_PATH = path.join(REPO, 'src/stash-summary.js');
  const ssSrc = fs.readFileSync(SS_PATH, 'utf-8');
  const k1 = "  if (src === 'channel') return from === REACTION_DIGEST_FROM ? 'channel-reaction' : 'channel';";
  ok(verdictOf(ssSrc.includes(k1)), 'CONTROL setup: the kind line is found');
  const SOld = M.load('src/stash-summary.js', ssSrc.replace(k1, "  if (src === 'channel') return 'channel';"), 'old-kind');
  const wOld = SOld.stashSummaryWords(SOld.summarize({ msg: dg }), (x, v) => (v ? x.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : x));
  ok(wOld.parts.join() === 'a channel message', `CONTROL: the pre-fix kind words the owner's 🎉 as "${wOld.parts.join()}" — the strip the user read`, J(wOld.parts));
  const AR_PATH = path.join(REPO, 'src/agent-routes.js');
  const arSrc = fs.readFileSync(AR_PATH, 'utf-8');
  const h1 = "  if (shown.some((e) => e.source === 'channel' && stashSummary.kindOf(e) !== 'channel-reaction')) hints.push(";
  ok(verdictOf(arSrc.includes(h1)), 'CONTROL setup: the hint line is found');
  const AOld = M.load('src/agent-routes.js', arSrc.replace(h1, "  if (shown.some((e) => e.source === 'channel')) hints.push("), 'old-hint');
  ok(verdictOf(/a channel message is answered with vibespace-channels reply/.test(AOld.renderMsgStash(dg).text)), 'CONTROL: the pre-fix injection tells the agent to answer the 🎉 with `vibespace-channels reply`');
}

// ═══ ⑤ the placement refusal says which flags ask for what is offered ════════════════════════════════
console.log('⑤ a placement refusal tells the agent which FLAGS ask for what the channel offers');
{
  const http = await import('node:http');
  const { execFile } = await import('node:child_process');
  const P = require(path.join(REPO, 'src/channel-policy.js'));
  const gmail = require(path.join(REPO, 'src/channels/gmail.js'));
  let answer = null;
  const server = http.createServer((req, res) => { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { res.writeHead(answer.ok ? 200 : 409, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(answer.ok ? answer : { ...answer, error: answer.error || 'refused', code: answer.code })); }); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const API = `http://127.0.0.1:${server.address().port}`;
  const CLI = path.join(REPO, 'data/bin/vibespace-channels');
  const run = (cli, argv) => new Promise((res) => execFile(process.execPath, [cli, ...argv], { env: { PATH: process.env.PATH, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: 'vsst_test' }, timeout: 15000 }, (e, so, se) => res({ code: e ? e.code : 0, out: String(so || ''), err: String(se || '') })));
  // the refusals the engine hands back — the PURE verdict for the SHIPPED rows (the engine returns it as is)
  const gThread = P.placementVerdict({ requested: 'thread', replyTo: 'm-1', caps: gmail.caps, parent: { inThread: false } });
  const gBoth = P.placementVerdict({ requested: 'thread+chat', replyTo: 'm-1', caps: gmail.caps, parent: { inThread: false } });
  const lBoth = P.placementVerdict({ requested: 'thread+chat', replyTo: 'm-1', caps: lark.caps, parent: { inThread: false } });
  ok(!gThread.ok && gThread.code === 'placement-not-offered' && J(gThread.offered) === J(['chat', 'quote']) && !lBoth.ok && J(lBoth.offered) === J(['chat', 'quote', 'thread']), 'setup: the verdicts — Gmail offers chat + quote, Lark chat + quote + thread', J([gThread, lBoth]));
  answer = gThread;
  const a = await run(CLI, ['reply', 'gmail-1/t-1', 'x', '--to', 'm-1', '--in-thread']);
  ok(a.code === 1 && gateOf(/offered here: chat, quote \[placement-not-offered\]/.test(a.err)) && verdictOf(a.err.includes('ask for what is offered with: chat: leave out --to · quote: --to <msg id>')), `Gmail-shaped, --in-thread: the refusal + "${(a.err.split('\n')[1] || '').trim()}"`, a.err);
  answer = gBoth;
  const b = await run(CLI, ['reply', 'gmail-1/t-1', 'x', '--to', 'm-1', '--also-in-chat']);
  ok(b.code === 1 && verdictOf(b.err.includes('ask for what is offered with: chat: leave out --to · quote: --to <msg id>')), 'Gmail-shaped, --also-in-chat: the same flags', b.err);
  answer = lBoth;
  const c = await run(CLI, ['reply', 'lark-1/oc_x', 'x', '--to', 'm-1', '--also-in-chat']);
  ok(c.code === 1 && verdictOf(c.err.includes('ask for what is offered with: chat: leave out --to · quote: --to <msg id> · thread: --to <msg id> --in-thread')), 'Lark-shaped, --also-in-chat: the flags for chat, quote AND thread', c.err);
  answer = P.placementVerdict({ requested: 'quote', replyTo: 'm-1', caps: lark.caps, parent: { inThread: true } });
  const d = await run(CLI, ['reply', 'lark-1/oc_x', 'x', '--to', 'm-1']);
  ok(d.code === 1 && gateOf(/--in-thread/.test(d.err)) && !d.err.includes('ask for what is offered with'), 'a parent-in-thread refusal already names its flags (--in-thread) — no second line', d.err);
  // B-24f6: the words at a thread's end travel twice, once more as the note that a command from before prints: this one says them once
  const END = '(later replies are still being brought)', readsThread = async (cli) => { const x = await run(cli, ['read', 'slack-1/C1', '--thread', 'm-1']); return `${x.code} ${x.out.split(END).length - 1}`; };
  answer = { ok: true, conversation: { key: 'slack-1/C1', title: 'Ops' }, thread: { key: 'm-1', count: 1 }, records: [{ at: 1, vendorId: 'm-2', text: 'a reply', author: { name: 'Ada' }, gapAfter: END }], note: END };
  const once = await readsThread(CLI), twice = await readsThread(M.write('data/bin/vibespace-channels', editAnchor(fs.readFileSync(CLI, 'utf-8'), 'if (r.note && !(recs.length && recs[recs.length - 1].gapAfter === r.note))', 'if (r.note)', 'data/bin/vibespace-channels'), 'said-twice', { esm: false }));
  ok(once === '0 1' && twice === '0 2', 'a thread whose later replies are still being brought: the command says so once. RED, the note printed beside it: twice', J({ once, twice }));
  // CONTROL: the CLI copy without the hint leaves the agent with the placement names only
  const cliSrc = fs.readFileSync(CLI, 'utf-8');
  const hook = " placementHint(j); process.exit(1); }";
  ok(verdictOf(cliSrc.includes(hook)), 'CONTROL setup: the hint call is found');
  answer = gThread;
  const o = await run(M.write('data/bin/vibespace-channels', cliSrc.replace(hook, ' process.exit(1); }'), 'no-hint', { esm: false }), ['reply', 'gmail-1/t-1', 'x', '--to', 'm-1', '--in-thread']);
  ok(o.code === 1 && gateOf(/offered here: chat, quote/.test(o.err)) && !/--to <msg id>/.test(o.err), 'CONTROL: the copy without it answers "offered here: chat, quote" and nothing the agent can type', o.err);
  server.close();
}

for (const e of engines) try { e.stop(); } catch { }
for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 7, label: 'chanthr-naive: ' })) ok(verdictOf(row.pass), row.name, row.detail);
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
