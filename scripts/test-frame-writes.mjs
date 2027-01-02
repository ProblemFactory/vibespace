#!/usr/bin/env node
// A PAGE HANDED TO A FRAME IS DRAWN, WHATEVER THE ORDER (2027-01-02: an HTML preview came up and turned white). Both halves of the frame host as they ship — src/lib/frame-host.js and the host's own line of
// src/server/frame-host.js — in a small browser with its own clock: a navigation that answers after so many ms, a page that loads, messages that take their way, a frame whose `load` fires for every document in it.
//  ① two writes: the host answers after 0…600 ms, the second write comes after 0…600 ms; at the end the frame shows the page written last, and the caller heard it load, never another
//  ② the same where a navigation is lost: Chrome swallows one that begins in the moment in which the page before it arrives (measured 2027-01-02: the hub is never asked for it), and by the HTML standard a `document.open` stops one under way
//  ③ seeded worlds: up to five writes, every host with an answer time of its own, pages that load slowly, the frame taken out of the page and put back, the browser's Back
//  ④ who asks without the mark of the write gets nothing: a link may bring another site's page into the frame
//  ⑤ the editor: a change of size writes nothing, but a page that came up while its box had no width is written once more
//  ⑥ the red copies: the halves as they were until 2027-01-02, two without the second go, one that answers whoever asks, the editor that draws at each size
import './scratch.mjs';   // FIRST of the lib imports (B-ba47); nothing is started here
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker, gateOf, verdictOf } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const CLIENT = read('src/lib/frame-host.js'), { HOST_JS } = createRequire(import.meta.url)('../src/server/frame-host.js');
const once = (src, from, to) => { if (src.split(from).length !== 2) throw new Error(`the anchor stands ${src.split(from).length - 1} times: ${from.slice(0, 80)}`); return src.replace(from, () => to); };

/** The two halves, ready to be put into as many worlds as one likes. */
const clientOf = (src) => new Function('window', 'crypto', 'Event', 'WeakRef', 'location', src.replace(/^export /gm, '') + '\nreturn writeFrame;');
const hostOf = (js) => new Function('window', 'parent', 'location', 'document', 'addEventListener', js);
const NOW = { client: clientOf(CLIENT), host: hostOf(HOST_JS) };
const OLD = {   // (both halves as they were until 2027-01-02, by letter)
  client: clientOf(`function hostLoad(e) {
  const f = e.currentTarget;
  if (!f.__frameWait) return;
  f.__frameWait = false;
  e.stopImmediatePropagation();
  try { f.contentWindow.postMessage({ vsFrameDoc: 1, html: f.__frameDoc }, '*'); } catch { }
}
export function writeFrame(f, html, src) {
  if (!f.__frameHosted) { f.__frameHosted = true; f.addEventListener('load', hostLoad, true); }
  f.__frameDoc = String(html == null ? '' : html);
  f.__frameWait = true;
  f.src = src;
}`),
  host: hostOf("(function(){var done=false;addEventListener('message',function(e){if(done||e.source!==parent||parent===window)return;var d=e.data;if(!d||d.vsFrameDoc!==1||typeof d.html!=='string')return;done=true;document.open();document.write(d.html);document.close();});})();"),
};

const HOP = 1, HOST_LOAD = 2, ARRIVES = 12;   // ms: a message's way, the host's own load, how long a page takes to arrive once its answer is there
/** One page with one frame in it. `stops`: document.open stops a navigation under way. `swallows`: one that begins while a page arrives never leaves. */
function world({ client, host }, { stops = false, swallows = false, listens = true } = {}) {
  const tasks = []; let now = 0, seq = 0;
  const at = (ms, run) => tasks.push({ at: now + ms, seq: seq++, run });
  const own = [], page = { postMessage: (data) => at(HOP, () => { for (const fn of own) fn({ data, source: f.proxy }); }) };
  const ls = []; let src = '', nav = null, arriving = null, doc = null, inPage = true, steps = [], on = -1;   // (the browser's history of this frame: its addresses, and which one stands)
  const fire = (ev) => { let stop = false; ev.currentTarget = f; ev.stopImmediatePropagation = () => { stop = true; }; for (const l of [...ls.filter((x) => x.cap), ...ls.filter((x) => !x.cap)]) { if (l.type === ev.type) l.fn(ev); if (stop) return; } };
  const loads = (d, ms) => { const turn = ++d.turn; at(ms, () => { if (doc !== d || d.turn !== turn) return; d.loaded = true; for (const l of [...d.ls]) if (l.type === 'load') l.fn({}); fire({ type: 'load' }); }); };
  /** a document that is there: the host (its line runs) or, by `script`, somebody else's page */
  const comes = (url, script) => {
    const d = doc = { url, shows: null, ls: [], turn: 0, loaded: false, got: [] }, win = {};
    const document = { open() { d.ls = []; d.turn++; if (stops) nav = null; }, write(x) { d.shows = x; }, close() { loads(d, f.slow(d.shows)); } };
    script(win, page, { search: url.includes('?') ? url.slice(url.indexOf('?')) : '' }, document, (type, fn) => d.ls.push({ type, fn }));
    if (d.shows === null) loads(d, HOST_LOAD);
  };
  const begins = (url = src, how = 'push') => { if (arriving && swallows) return; const mine = nav = { url }; at(f.answers(), () => { if (nav !== mine) return; nav = null; arriving = mine; at(ARRIVES, () => { if (arriving !== mine) return; arriving = null; if (how === 'push' || on < 0) { steps = [...steps.slice(0, on + 1), url]; on++; } else if (how === 'replace') steps[on] = url; else on += how; comes(mine.url, host); }); }); };
  const f = {
    answers: () => 0, slow: () => 5,
    proxy: { location: { replace: (u) => { if (inPage) begins(u.replace('https://vs.example', ''), 'replace'); } }, postMessage: (data) => { const d = doc; at(HOP, () => { if (!d || doc !== d) return; d.got.push(data); for (const l of [...d.ls]) if (l.type === 'message') l.fn({ data, source: page }); }); } },
    get contentWindow() { return inPage ? f.proxy : null; },
    get src() { return src; }, set src(v) { src = v; if (inPage) begins(); },
    addEventListener: (type, fn, cap) => ls.push({ type, fn, cap: cap === true }), dispatchEvent: (e) => fire({ type: e.type }),
  };
  const writes = client({ addEventListener: (type, fn) => { if (type === 'message' && listens) own.push(fn); } }, globalThis.crypto, Event, WeakRef, { href: 'https://vs.example/' });
  const told = []; f.addEventListener('load', () => told.push(doc && doc.shows));
  let last = null;
  return {
    f, told, at, write: (html) => { last = html; writes(f, html, '/frame-host?kind=preview'); }, doc: () => doc, comes,
    out() { inPage = false; nav = arriving = doc = null; steps = []; on = -1; }, back() { inPage = true; begins(); },
    /** the browser's own Back: the address before this one → false: there is none, and the page itself is left */
    before() { if (on <= 0) return false; begins(steps[on - 1], -1); return true; },
    run() { for (let n = 0; tasks.length; n++) { if (n > 5000) return 'no end'; tasks.sort((a, b) => a.at - b.at || a.seq - b.seq); const x = tasks.shift(); now = x.at; x.run(); } return ''; },
    /** '' = the page written last is drawn, and its load is the last the caller heard, no other page's among them after it */
    wrong() { const end = this.run(); if (end) return end; if (!doc || doc.shows !== last) return !doc || doc.shows === null ? 'white' : 'an older page'; if (!doc.loaded) return 'never loaded'; if (told.includes(null)) return 'the empty host was told as a page'; return told.length && told[told.length - 1] === last ? '' : 'its load was not told'; },
  };
}

const STEP = 10, TIMES = Array.from({ length: 600 / STEP + 1 }, (_, i) => i * STEP);
/** Every answer time by every time of the second write → how many came out wrong, by what. */
const grid = (halves, o = {}, { later = null } = {}) => {
  const bad = {}; let all = 0, first = '';
  for (const answer of TIMES) for (const gap of TIMES) for (const slow of [0, 15]) {
    const w = world(halves, o); let n = 0; w.f.answers = () => (n++ && later !== null ? later : answer); w.f.slow = () => slow;
    w.write('one'); w.at(gap, () => w.write('two')); const r = w.wrong(); all++;
    if (r) { bad[r] = (bad[r] || 0) + 1; first ||= `answer ${answer} ms, second write ${gap} ms, page loads in ${slow} ms: ${r}`; }
  }
  return { all, wrong: Object.values(bad).reduce((a, b) => a + b, 0), bad, first };
};

const SAME = ['the same answer time for both', null], FIRST = ['the second answered at once', 0], LAST = ['the second answered after 600 ms', 600];
console.log('① two writes, every order');
for (const [what, later] of [SAME, FIRST, LAST]) { const r = grid(NOW, {}, { later }); ok(r.wrong === 0 && r.all === TIMES.length * TIMES.length * 2, `${r.all} orders, ${what}: the page written last is drawn, and its load is told`, r); }

console.log('② where a navigation is lost');
for (const [o, how] of [[{ swallows: true }, 'begun while a page arrives'], [{ stops: true }, 'stopped by a page that is written'], [{ swallows: true, stops: true }, 'either way']]) for (const [what, later] of [SAME, LAST]) {
  const r = grid(NOW, o, { later }); ok(r.wrong === 0, `${how}; ${r.all} orders, ${what}: drawn`, r);
}
/** the second write in the very turn in which the first one's host was answered */
const meets = (halves, stops) => { const w = world(halves, { stops }); let twice = false; w.f.answers = () => 20; const post = w.f.proxy.postMessage; w.f.proxy.postMessage = (d) => { post(d); if (!twice) { twice = true; w.write('two'); } }; w.write('one'); return w.wrong(); };
ok(meets(NOW, false) === '' && meets(NOW, true) === '', 'the second write in the turn of the first one\'s answer: its navigation is stopped by the first page and goes again', [meets(NOW, false), meets(NOW, true)]);
/** the answer is there, the page arrives, and the second write falls into that moment */
const falls = (halves) => { const w = world(halves, { swallows: true }); w.f.answers = () => 290; w.write('one'); w.at(300, () => w.write('two')); return w.wrong(); };
ok(falls(NOW) === '', 'answered after 290 ms, written again after 300: swallowed, and it goes again when the first host asks', falls(NOW));
/** written five times, then Back until the page is left: how often, and what stood there on the way */
const back = (halves) => { const w = world(halves), seen = []; for (const n of '12345') { w.write(n); w.run(); } while (w.before()) { w.run(); seen.push(w.doc().shows); if (seen.length === 20) return 'never left'; } return `${seen.length} · ${seen.some((x) => x === null) ? 'white' : 'drawn'}`; };
ok(back(NOW) === '0 · drawn', 'written five times, the browser\'s Back leaves the page at the first press: no drawing is a step of its own', back(NOW));
const put = world(NOW); put.write('one'); put.run(); put.write('two'); put.run(); put.out(); put.back(); ok(put.wrong() === '' && put.f.src !== put.f.__frameAt, 'a frame that is taken out and put back begins at its first address, and shows the newest', put.doc());

console.log('③ seeded worlds');
const seeded = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const worlds = (halves, N) => { const bad = []; for (let s = 1; s <= N; s++) { const r = seeded(s), upTo = (n) => Math.floor(r() * (n + 1)), w = world(halves, { stops: r() < 0.5, swallows: r() < 0.5 }); w.f.answers = () => upTo(r() < 0.5 ? 8 : 300); w.f.slow = () => upTo(r() < 0.5 ? 4 : 120);
  let t = 0; w.write('0'); for (let i = 1, n = 1 + upTo(3); i <= n; i++) { t += upTo(r() < 0.5 ? 12 : 320); w.at(t, () => w.write(String(i))); if (r() < 0.2) { w.at(t + 1, () => w.out()); w.at(t + 1 + upTo(40), () => w.back()); } }
  if (r() < 0.2) w.at(t + 700, () => { w.before(); });
  const no = w.wrong(); if (no) bad.push(`seed ${s}: ${no}`); } return bad; };
const ws = worlds(NOW, 4000); ok(ws.length === 0, '4000 worlds: the page written last is drawn in each', ws.slice(0, 5));

console.log('④ who asks gets nothing without the mark');
/** another site's page in the frame, asking in every way it can think of → what it was handed */
const stranger = (halves) => { const w = world(halves); w.write('<p>mine'); w.run(); const mark = new URLSearchParams(w.f.__frameAt.split('?')[1]).get('w');
  w.comes('https://other.example/', (win, up, location, document, on) => { on('message', () => {}); for (const m of ['', 'x', true, 1, {}, null, mark && mark.slice(1)]) up.postMessage({ vsFrameReady: m }); up.postMessage('vsFrameReady'); up.postMessage(null); up.postMessage({ vsFrameTaken: 'x' }); up.postMessage({ vsFrameShown: 'x' }); });
  const other = w.doc(), told = w.told.length; w.run(); return { got: other.got, mark, told: w.told.length - told, url: w.doc().url }; };
const st = stranger(NOW); ok(st.got.length === 0 && st.told <= 1 && (st.url === 'https://other.example/' || st.url.startsWith('/frame-host?')), 'a page of another site in the frame asks nine ways and is handed nothing (one that names a mark is sent away: the frame goes back to our page)', st);
ok(gateOf(/^[0-9a-f]{24}$/.test(st.mark)) && stranger(NOW).mark !== st.mark, 'the mark is 24 random letters, new with each write', st.mark);
const before = world({ client: OLD.client, host: NOW.host }, { listens: false }); before.write('<p>x'); ok(before.wrong() === '', 'a page that was loaded before this build hands its document over unasked, and the new host takes it');

console.log('⑤ the editor and its size');
const EDITOR = read('src/lib/code-editor.js');
const method = (src, head) => { const i = src.indexOf(`\n  ${head} {`); if (i < 0) throw new Error(`no such method: ${head}`); return src.slice(i + 3, src.indexOf('\n  }', i) + 4); };
/** the two methods as they ship, over a box that changes its width → how often the page was written */
const editor = (src, early = false) => { let size = null; const writes = [], on = {}, box = { clientWidth: 400, appendChild() {} }, frame = { style: {}, setAttribute() {}, addEventListener: (k, fn) => { on[k] = fn; }, get clientWidth() { return box.clientWidth; } };
  const E = new Function('ResizeObserver', 'document', 'writeFrame', 'hostAddress', `return { ${method(src, '_renderPreviewNow()')}, ${method(src, '_renderHtmlPreview(src)')} };`)(class { constructor(fn) { size = fn; } observe() {} }, { createElement: () => frame }, (f, html) => writes.push(html), () => '/frame-host?kind=preview');
  Object.assign(E, { _previewType: 'html', _previewing: true, _previewBody: box, filePath: '/a/b.html', editorView: { state: { doc: { toString: () => '<p>page' } } } });
  const sized = (w) => { box.clientWidth = w; if (size) size(); };
  if (early) { box.clientWidth = 0; E._renderPreviewNow(); const one = writes.length; sized(500); const two = writes.length; on.load(); sized(700); return [one, two, writes.length]; }
  E._renderPreviewNow(); sized(400); on.load(); const first = writes.length; sized(500); sized(700); const wide = writes.length; sized(0); sized(600); const folded = writes.length;
  sized(0); E._renderPreviewNow(); on.load(); const blind = writes.length; sized(640); const seen = writes.length; on.load(); sized(700); return [first, wide, folded, blind, seen, writes.length]; };
let ed = null; try { ed = editor(EDITOR); } catch (e) { ed = String(e); }
ok(JSON.stringify(ed) === '[1,1,1,2,3,3]', 'written once; not again when the box was watched, grew, or was folded away and opened; a page that came up without a width is written once more when there is one', ed);
let wakes = null; try { wakes = editor(EDITOR, true); } catch (e) { wakes = String(e); }
ok(JSON.stringify(wakes) === '[1,2,2]', '…and so is one that was written without a width and got one before it had loaded', wakes);

console.log('⑥ the red copies');
const old = grid(OLD); ok(old.wrong > 0 && old.bad.white > 0, `the halves as they were ⇒ RED: ${old.wrong} of ${old.all} orders are wrong, ${old.bad.white} of them white`, old);
const w290 = world(OLD); w290.f.answers = () => 290; w290.f.slow = () => 15; w290.write('one'); w290.at(300, () => w290.write('two')); ok(w290.wrong() === 'white', 'and the one the person met: the host answers in 290 ms, the editor writes again after 300 ms');
const GOES = 'if (d.vsFrameReady || (d.vsFrameTaken && !f.__frameTaken)) go(f); return;', noTake = { client: clientOf(once(CLIENT, GOES, 'if (d.vsFrameReady) go(f); return;')), host: NOW.host }, noAsk = { client: clientOf(once(CLIENT, GOES, 'if (d.vsFrameTaken && !f.__frameTaken) go(f); return;')), host: NOW.host };
ok(meets(noTake, true) === 'an older page' && meets(noTake, false) === '', 'without the second go when an overtaken page is taken ⇒ RED: it stays where its writing stopped the navigation', meets(noTake, true));
ok(falls(noAsk) === 'white', 'without the second go when an overtaken host asks ⇒ RED: white where the navigation was swallowed', falls(noAsk));
const bySrc = { client: clientOf(once(CLIENT, 'const w = f.__frameUp && f.contentWindow;', 'const w = null;')), host: NOW.host }; ok(back(bySrc) === 'never left' && back(OLD) === '4 · white', 'every address by `src` ⇒ RED: Back never leaves the page, for each older host pushes the newest on top again (the halves as they were: four times white, then left)', [back(bySrc), back(OLD)]);
const gives = { client: clientOf(once(CLIENT, 'if (w !== f.__frameMark) {', 'if (w !== f.__frameMark && !d.vsFrameReady) {')), host: NOW.host }, gg = stranger(gives); ok(gg.got.length > 0 && verdictOf(gg.got[0].html === '<p>mine'), 'without the mark ⇒ RED: another site\'s page is handed the document', gg);
ok(JSON.stringify(editor(once(EDITOR, 'this._previewBlind && this._previewBody.clientWidth', 'this._previewBody.clientWidth'))) !== JSON.stringify(ed), 'the editor that draws at each size ⇒ RED');
report();
