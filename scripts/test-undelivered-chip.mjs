#!/usr/bin/env node
// B-5a4d ROOT UNIT 3's cure (the coordinator's r4682 M2 / M3): A «NOT DELIVERED» CHIP AS THE REAL RENDERER DRAWS IT, in the three states
// of r4664 law 2 — the REAL src/lib/chat-renderers.js (esbuild-bundled for node, a small DOM stand-in) built the way the view builds it:
// its constructor's `undeliveredActsOf` is the view's answer, asked of the PURE rule src/lib/undelivered-acts.js with the view's facts.
//   ① LIVE, the running agent advertised the acts — «Send again» and «Dismiss» beside the chip, the words that name them; a press reaches
//      the view's act; a picture-only message offers Dismiss alone (never a button the hub must refuse); «Not confirmed»: Dismiss alone
//      · B-4f35: «Not confirmed» because the link to its machine died (`doubt`): the same act, the sentence of that cause, in a stopped view too; RED: the cause not read
//   ② LIVE, an agent started before the update — no act, the words of before
//      · B-4f35: one that began a moment ago and has not said what it serves — no act and no road named; its word comes by itself and the chips are drawn again; RED: «not known» taken for «no»
//   ③ A STOPPED view — no act, the words that teach the road (resume, then …); a press on the chip itself is enabled (a phone has no hover)
//   RED: a copy of the renderer whose constructor drops the field — every render draws no act and the old words (the round's must)
//   ④ the view's wiring (source pins) and the words in both tables (zh / ja)
// Run: node scripts/test-undelivered-chip.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let passed = 0, failed = 0;
function ok(c, name, detail) { if (typeof c !== 'boolean') throw new TypeError(`ok(): the condition must be a boolean — «${name}»`); if (c) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 700)}`); } }
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

// ── a small DOM stand-in: what applyQueueChip and the user bubble touch (children, class lookups, the chip's title and press)
function mkEl(tag = 'div') {
  const el = {
    tagName: String(tag).toUpperCase(), className: '', dataset: {}, style: {}, title: '', type: '', textContent: '', disabled: false, children: [], parentElement: null, attrs: {}, _html: '',
    classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
    set innerHTML(v) { this._html = String(v); this.children = []; }, get innerHTML() { return this._html; },
    appendChild(c) { if (c && typeof c === 'object') { c.parentElement = this; this.children.push(c); } return c; },
    remove() { const p = this.parentElement; if (p) { p.children = p.children.filter((x) => x !== this); this.parentElement = null; } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener() {}, removeEventListener() {}, closest() { return null; }, insertAdjacentHTML() {}, insertAdjacentElement() {},
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const direct = String(sel).startsWith(':scope > '), cls = String(sel).replace(':scope > ', '').trim().replace(/^\./, '');
      const out = [], walk = (n) => { for (const c of n.children) { if ((' ' + c.className + ' ').includes(' ' + cls + ' ')) out.push(c); if (!direct) walk(c); } };
      walk(this); return out;
    },
  };
  return el;
}
const noop = () => {};
for (const [k, v] of Object.entries({ addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }), requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: noop, getComputedStyle: () => ({ getPropertyValue: () => '' }), innerWidth: 1024, innerHeight: 768, location: { origin: 'http://test', href: 'http://test/', hostname: 'test', protocol: 'http:' }, scrollTo: noop })) {
  try { Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); } catch {}
}
class NoopObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
for (const k of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver']) { try { Object.defineProperty(globalThis, k, { value: NoopObserver, configurable: true, writable: true }); } catch {} }
globalThis.window = globalThis;
globalThis.document = { createElement: mkEl, getElementById: () => null, body: mkEl(), documentElement: mkEl(), head: mkEl(), addEventListener: noop, removeEventListener: noop, querySelector() { return null; }, querySelectorAll() { return []; }, createTextNode: (t) => ({ textContent: t }) };
try { Object.defineProperty(globalThis, 'navigator', { value: { language: 'en', userAgent: 'node' }, configurable: true, writable: true }); } catch {}
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

// ── the REAL renderer, bundled (and a RED copy: the constructor drops the field) — the copy is bundled from stdin beside the real file
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-uchip-'));
process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } });
const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
const bundle = async (name, contents) => {
  const outfile = path.join(dir, name + '.mjs');
  await esbuild.build({ stdin: { contents, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'chat-renderers.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
  return (await import(pathToFileURL(outfile).href)).ChatRenderers;
};
const CR_SRC = read('src/lib/chat-renderers.js');
const FIELD = "    this._undeliveredActsOf = undeliveredActsOf || null;";
const Real = await bundle('real', CR_SRC);
const RedDoubt = await bundle('red-doubt', anchored(CR_SRC, "state === 'unconfirmed' && msg.doubt === 'link' ?", 'false ?', 'the renderer RED: the cause not read'));
const RedLost = await bundle('red-lost', anchored(CR_SRC, "const lost = state === 'removed' && (", 'const lost = false && (', 'the renderer RED: one that was never read is drawn as one taken out'));
const Red = await bundle('red', anchored(CR_SRC, FIELD, '    /* MUTANT: the field dropped */', 'the renderer RED no-field'));
const { undeliveredActsFor } = await import(pathToFileURL(path.join(REPO, 'src/lib/undelivered-acts.js')).href);
// RED of the rule (r4746): a copy of the PURE rule whose canGo says yes to anything — a picture that is no longer kept would offer Send again
const UA_SRC = read('src/lib/undelivered-acts.js'), uaRed = path.join(dir, 'undelivered-acts-red.mjs');
fs.writeFileSync(uaRed, anchored(UA_SRC, "  return blocks.some((b) => !!b && (b.type === 'text' ? typeof b.text === 'string' && b.text.trim() !== '' : b.type === 'image' && (b.late === true || (!b.gone && !!b.data))));", '  return true;   /* MUTANT: any message can go */', 'the rule RED'));
const { undeliveredActsFor: actsRed } = await import(pathToFileURL(uaRed).href);

const WORDS = [{ type: 'text', text: 'the words that never reached the agent' }], PICTURE = [{ type: 'image', mediaType: 'image/png', data: 'iVBORw0KGgo=' }], GONE = [{ type: 'image', mediaType: 'image/jpeg', data: '', gone: true, bytes: 5000000 }], LATE = [{ ...GONE[0], late: true }];
const msgOf = (state, content = WORDS) => ({ id: 'm-' + state, role: 'user', status: 'complete', content, queueState: state, webuiMsgId: 'w-' + state });
const pressed = [], textOf = (el) => (el ? `${el.innerHTML} ${el.textContent} ${el.children.map(textOf).join(' ')}` : '');
const LIVE = { readOnly: false, live: true, advertised: true, act: (k) => pressed.push(k) }, OLD = { readOnly: false, live: true, advertised: false, act: (k) => pressed.push(k) }, STOPPED = { readOnly: true, live: false, advertised: false, act: null };
const draw = (CR, facts, msg) => {
  const r = new CR({ ws: null, sessionId: 's', app: {}, backend: 'claude', compact: false, messageList: mkEl(), undeliveredActsOf: (m) => undeliveredActsFor(m, facts) });
  const el = r.renderUserMsg(msg);
  const chip = el && el.querySelector(':scope > .chat-queue-chip'), buttons = el ? el.querySelectorAll('.chat-undelivered-act') : [];
  return { cls: chip ? chip.className : null, text: textOf(el), title: chip ? chip.title : null, enabled: !!chip && !chip.disabled && typeof chip.onclick === 'function', acts: buttons.map((b) => b.dataset.act), press: (k) => { const b = buttons.find((x) => x.dataset.act === k); if (b) b.onclick({ stopPropagation() {} }); } };
};
const T = {
  live: 'The conversation ended before the agent read this message — send it again or dismiss it',
  old: 'The conversation ended before the agent read this message — send it again',
  starting: 'The conversation ended before the agent read this message',
  stopped: 'The conversation ended before the agent read this message — resume the conversation, then send it again or dismiss it',
  picture: 'The conversation ended before the agent read this message — it has no words to send again: dismiss it, and attach what it carried to a new message',
  lLive: 'The connection to its machine dropped as this message was sent — it may not have reached the agent; dismiss it to take it off here',
  lStopped: 'The connection to its machine dropped as this message was sent — it may not have reached the agent; resume the conversation to dismiss it',
  lOld: 'The connection to its machine dropped as this message was sent — it may not have reached the agent',
  uLive: 'The conversation ended while this message was being handed to the agent — it may not have reached it; dismiss it to take it off here',
};

console.log('① LIVE, the running agent advertised the acts');
const a = draw(Real, LIVE, msgOf('undelivered'));
a.press('resend'); a.press('dismiss');
ok(a.acts.join() === 'resend,dismiss' && a.title === T.live && a.enabled && pressed.join() === 'resend,dismiss', `«Not delivered»: «Send again» and «Dismiss» beside the chip, the words «${a.title}», each press reaches the view's act`, a);
const w = draw(Real, LIVE, msgOf('undelivered', PICTURE)), p = draw(Real, LIVE, msgOf('undelivered', GONE)), u = draw(Real, LIVE, msgOf('unconfirmed'));
ok(w.acts.join() === 'resend,dismiss' && w.title === T.live && p.acts.join() === 'dismiss' && p.title === T.picture && u.acts.join() === 'dismiss' && u.title === T.uLive,
  'a picture alone can be sent again (row B-1e68); one that is no longer kept: Dismiss alone (no button the hub must refuse) and words that say so; «Not confirmed»: Dismiss alone', { w, p, u });
const link = { ...msgOf('unconfirmed'), doubt: 'link' }, l = [LIVE, STOPPED, OLD].map((facts) => draw(Real, facts, link)), lr = draw(RedDoubt, LIVE, link);
ok(JSON.stringify(l.map((x) => [x.acts.join(), x.title])) === JSON.stringify([['dismiss', T.lLive], ['', T.lStopped], ['', T.lOld]]) && l.every((x) => x.enabled), 'the link to its machine died under it: «Not confirmed», Dismiss alone, the sentence says that cause (live, stopped, an older agent), and a press on the chip shows it', l);
ok(lr.title === T.uLive, 'RED: a renderer that does not read the cause says that the conversation ended, and it goes on', lr);
const pr = (() => { const r = new Real({ ws: null, sessionId: 's', app: {}, backend: 'claude', compact: false, messageList: mkEl(), undeliveredActsOf: (m) => actsRed(m, LIVE) }); const el = r.renderUserMsg(msgOf('undelivered', GONE)); return el.querySelectorAll('.chat-undelivered-act').map((b) => b.dataset.act); })();
ok(pr.join() === 'resend,dismiss', 'RED: a copy of the rule that says yes to anything offers Send again on a picture that is no longer kept — a button the hub must refuse', pr);
// row B-3a40: a picture that could not be read just now can go (the press reads it again), and its place on the card says which of the two it is; a card above the line of a clear offers neither act
const lt = draw(Real, LIVE, msgOf('undelivered', LATE)), ab = draw(Real, LIVE, { ...msgOf('undelivered'), beforeClear: true });
ok(lt.acts.join() === 'resend,dismiss' && lt.title === T.live && /The picture could not be read just now/.test(lt.text) && !/Picture no longer kept/.test(lt.text) && /Picture no longer kept/.test(p.text), 'a picture that could not be read just now: the card says so and Send again is offered; one that is no longer kept says that', { lt, p });
ok(ab.acts.length === 0, 'a card above the line of a clear is the conversation\'s before: neither act', ab);
{ // row B-e4c4: …but for one that went along with the program at that clear: its record is with the conversation that runs now
  const above = { beforeClear: true, wentAlong: true }, un = draw(Real, LIVE, { ...msgOf('unconfirmed'), ...above }), no = draw(Real, LIVE, { ...msgOf('undelivered'), ...above }), st = draw(Real, STOPPED, { ...msgOf('unconfirmed'), ...above });
  ok(un.acts.join() === 'dismiss' && no.acts.join() === 'resend,dismiss' && st.acts.length === 0 && st.title === draw(Real, STOPPED, msgOf('unconfirmed')).title, 'one that went along at the clear is offered what any card is, and says the same words in a stopped view', { un, no, st });
}
console.log('② LIVE, an agent started before the update');
const o = draw(Real, OLD, msgOf('undelivered'));
ok(o.acts.length === 0 && o.title === T.old && o.enabled, `no act; the words of before («${o.title}»); the chip still shows its words on a press`, o);
{ // row B-4f35 (主开发 r18594): …and one that began a moment ago and has not said what it serves
  const STARTING = { ...OLD, starting: true }, st = draw(Real, STARTING, msgOf('undelivered')), su = draw(Real, STARTING, { ...msgOf('unconfirmed'), doubt: 'link' }), above = draw(Real, STARTING, { ...msgOf('undelivered'), beforeClear: true });
  ok(st.acts.length === 0 && st.title === T.starting && st.enabled && su.acts.length === 0 && su.title === T.lOld && above.title === T.old, `an agent that has not said yet what it serves: no act, and no word that names a road («${st.title}»)`, { st, su, above });
  // the page's own two lines: the answer of an attach («not known»), then the word that comes behind it; the chips are drawn again at each step, and not where nothing changed
  const CVL = read('src/lib/chat-view.js'), one = (head) => { const i = CVL.indexOf(head); return CVL.slice(i, CVL.indexOf('\n', i)); }, FACT = one("if ('undeliveredActs' in meta) {"), WORD = one("if (op.subtype === 'undelivered-acts') {");
  const page = (fact) => { const v = { drawn: [], _refreshQueueChips() { this.drawn.push(this._undeliveredActsLive); }, _applyLiveMeta: new Function('meta', fact) }, hear = new Function('op', WORD); v._applyLiveMeta({ name: 'x' }); v._applyLiveMeta({ undeliveredActs: null }); hear.call(v, { subtype: 'undelivered-acts', data: { acts: true } }); hear.call(v, { subtype: 'undelivered-acts', data: { acts: true } }); return v.drawn; };
  const drawn = page(FACT), before = page(anchored(FACT, 'meta.undeliveredActs === null ? null : ', '', 'not known is kept apart from no'));
  ok(JSON.stringify(drawn) === '[null,true]' && JSON.stringify(before) === '[true]', 'the page keeps «not known» apart from «no», and draws its chips again as the word comes, once · RED: told «not known», it draws the words of an older agent till then', { drawn, before });
}
console.log('③ A STOPPED view');
const s = draw(Real, STOPPED, msgOf('undelivered'));
ok(s.acts.length === 0 && s.title === T.stopped && s.enabled, `no act; the chip TEACHES the road («${s.title}») and shows it on a press (a phone)`, s);
const nl = draw(Real, { ...STOPPED, nameless: true }, msgOf('undelivered'));
ok(nl.acts.length === 0 && nl.title === T.starting && nl.enabled && draw(Real, { ...LIVE, nameless: true }, msgOf('undelivered')).title === T.live, 'a conversation that its program never named: nothing can be resumed, and the words name no road', nl);
const r = draw(Red, LIVE, msgOf('undelivered')), rs = draw(Red, STOPPED, msgOf('undelivered'));
ok(r.acts.length === 0 && r.title === T.old && rs.title === T.old, 'RED: a renderer whose constructor drops the field draws no act and the old words — in a live view and a stopped one alike', { r, rs });

console.log('③b given back because its program never read it (row B-fea9)');
const back = (CR, doubt) => draw(CR, LIVE, { ...msgOf('removed'), ...(doubt ? { doubt } : {}) }), marks = (d) => [/ chat-queue-chip-undelivered\b/.test(d.cls), / chat-queue-chip-removed\b/.test(d.cls), d.text.includes('<span>Not delivered</span>'), d.enabled].join();
const torn = back(Real, 'torn'), exit = back(Real, 'exit'), out = back(Real, null), rl = back(RedLost, 'exit');
ok(marks(torn) === 'true,false,true,true' && marks(exit) === 'true,false,true,true' && torn.title !== exit.title && torn.acts.length === 0 && exit.acts.length === 0, 'it wears the mark of an undelivered message, its cause in words on a press too, and no act (its words are back)', { torn, exit });
ok(marks(out) === 'false,true,false,false' && /\.chat-queue-chip-removed \{ text-decoration: line-through; \}/.test(read('public/chat.css')), 'one that a person took out keeps the struck «Removed»', out);
ok(/ chat-queue-chip-removed\b/.test(rl.cls), 'RED: drawn as one that was taken out, struck through: nobody learns that it was not delivered', rl);

console.log('③c what waited, and is on the hub\'s list no more (src/lib/chat-waits.js)');
const CW = anchored(read('src/lib/chat-waits.js'), 'const ASKED_MS = [60, 300, 1200, 3000];', 'const ASKED_MS = [2, 6, 12, 20];', 'the moments it asks at'), rest = (ms) => new Promise((f) => setTimeout(f, ms));
const waitsOf = async (name, contents) => { const outfile = path.join(dir, name + '.mjs'); await esbuild.build({ stdin: { contents, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'chat-waits.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile, logLevel: 'silent' }); return (await import(pathToFileURL(outfile).href)).createWaits; };
const rowsOf = (w) => w.el.children[0].children.map((b) => [b.words, b.state, b.mark].join(': ')).join(' / '), ROWS = [{ msgId: 'a', at: 1, text: 'one' }, { msgId: 'b', at: 2, text: 'two' }, { msgId: 'c', at: 3, text: 'three', attachments: 1, names: ['shot.png'] }];
const waitsIn = (make) => { const at = {}, w = make({ draw: (m) => Object.assign(mkEl(), { words: m.content[0].text }), chip: (el, m) => { el.state = m.queueState; el.mark = m.waitsFor; }, stands: (x) => at[x.id] || '' }); return { w, at }; };
const leaves = async (make) => { const { w, at } = waitsIn(make); w.set(ROWS, { starting: true }); const before = rowsOf(w); w.set([], { went: ['a'] }); const first = rowsOf(w); at.b = 'box'; await rest(120); const then = rowsOf(w); w.landed('z', 'three'); return { before, first, then, again: rowsOf(w) }; };
const Waits = await waitsOf('waits', CW), lv = await leaves(Waits), rlv = await leaves(await waitsOf('waits-red', anchored(CW, 'else if (!x.lost && !x.leaves) leave(x);', 'else if (!x.lost) drop(id);', 'the row that leaves RED'))), W1 = 'Waiting for the agent to start', NEVER = 'three: undelivered: Not delivered · shot.png';
ok(lv.before === `one: queued: ${W1} / two: queued: ${W1} / three: queued: 1 attachment(s) · ${W1}` && !lv.first.includes('one') && lv.first.includes('two') && lv.first.includes('three'), 'one that went leaves at once; of the others nobody has said where they are', lv);
ok(lv.then === NEVER && lv.again === '', '…one that stands in the box a moment later goes; one that stands nowhere stays with its words, «Not delivered», its picture by name; sent again, it is not there twice', lv);
ok(rlv.then === '', 'RED (it leaves with the list): its words are gone in silence', rlv);
const { w: w2, at: at2 } = waitsIn(Waits); w2.set([{ msgId: 'l', at: 1, text: 'long', cut: true }, ROWS[1]]); w2.lost('l'); w2.lost('b'); w2.set([]); const both2 = rowsOf(w2); at2.b = 'box'; w2.set([]); const live2 = rowsOf(w2); w2.set([], { fresh: true }); const fresh2 = rowsOf(w2); at2.l = 'drawn'; w2.judge(); const drawn2 = rowsOf(w2);
ok(both2 === 'long…: undelivered: Not delivered · shown in part / two: undelivered: Not delivered' && live2 === both2 && fresh2 === 'long…: undelivered: Not delivered · shown in part' && drawn2 === '', 'an end leaves them standing, a long one says that it is shown in part; the answer to an attach takes off what stands in the box by then, and a history that is drawn what stands in it', { both2, live2, fresh2, drawn2 });
const nv = draw(Real, STOPPED, { ...msgOf('undelivered'), waitsFor: 'Not delivered · shown in part' });
ok(nv.text.includes('<span>Not delivered · shown in part</span>') && nv.title === 'This message did not reach the agent. Copy it from here to send it again.' && / chat-queue-chip-undelivered\b/.test(nv.cls), 'the real chip says the same, and on a press what to do', nv);

console.log('④ the view\'s wiring and the words in both tables');
const CV = read('src/lib/chat-view.js');
const ctor = CV.slice(CV.indexOf('this._renderers = new ChatRenderers({'), CV.indexOf('this._renderers = new ChatRenderers({') + 4000);
ok(ctor.includes('undeliveredActsOf: (m) => this._undeliveredActsOf(m),') && /\n  _undeliveredActsOf\(msg\) \{\n    return undeliveredActsFor\(msg, \{ readOnly: !!this\._readOnly, live: !this\._disconnected, advertised: this\._undeliveredActsLive === true, act:/.test(CV)
  && /_setReadOnly\(\) \{[\s\S]*?this\._refreshQueueChips\?\.\(\);[^\n]*\n  \}/.test(CV),
  'the view builds its renderer WITH its answer, asks the PURE rule with its own facts, and repaints the chips when it turns read-only');
const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
const keys = [...Object.values(T), 'This message did not reach the agent. Copy it from here to send it again.', 'Send again', 'undelivered::Dismiss', 'Sent again', 'Removed, not delivered', 'The picture could not be read just now', 'The picture could not be read just now, so nothing was sent'];
const missing = keys.filter((k) => !ZH.includes(JSON.stringify(k) + ':') || !JA.includes(JSON.stringify(k) + ':'));
ok(missing.length === 0, `every word of the three states is in both tables (zh / ja): ${keys.length} keys`, missing);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
