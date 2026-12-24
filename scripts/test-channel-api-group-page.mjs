#!/usr/bin/env node
// test-channel-api-group-page — ONE CARD FOR MANY, THE PAGE (主开发 r5730 / r5731, the owner's yes r5735; lane bl-proposals): the
// PURE view model (src/channel-api-group.js viewOf) and the REAL card (src/lib/channel-api-card-view.js, esbuild → node over a
// minimal DOM), the mock's three scenes.
//   ① THE VIEW, scene by scene: a dozen uploads through a chat-and-documents account (one bulk press, the hour, its hint); three
//      mails through a mail account — a kind with NO describer still reads right (the vendors' catalogue), and a write gets no
//      hour; ten uploads and a delete (the bulk press covers the ten, the delete asks alone, said); zh and ja from the dictionaries
//   ② THE CARD: ONE card, every call a line, NO button on a line, three presses (the bulk press, the hour, the deny); a line
//      pressed opens that call ALONE (its own card, its own Approve); the bulk press sends exactly the covered lines' ids, each
//      with the digest drawn, to the card-of-many route
//   ③ RED CONTROL (a patched copy): a bulk press that sends every line — the delete rides it
import { scratch } from './scratch.mjs';   // §113: the first import after node's own
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = require(path.join(ROOT, 'src/channel-api-group.js'));
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof name !== 'string' || !name) throw new TypeError('ok(condition, name): the name is a string — a swapped call'); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}`); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 600)); } };

const T0 = Date.UTC(2026, 10, 28, 9, 42);
let seq = 0;
const call = (o = {}) => ({ id: `api-${String(++seq).padStart(12, '0')}`, status: 'pending', cred: 'docs-1', credLabel: 'Team chat & docs', conv: 'conv-1', at: T0 + seq,
  principal: { kind: 'agent', id: 'conv-1', name: 'Report helper' }, method: 'POST', host: 'open.feishu.cn', path: '/open-apis/drive/v1/files/upload_all',
  query: [], headers: {}, body: `--b\r\nContent-Disposition: form-data; name="parent_node"\r\n\r\nfldQ3\r\n--b--`, bodyBytes: 2400000, digest: `d${seq}`.padEnd(64, '0'), sensitive: 'upload', ...o });
const time = (ms) => new Date(ms).toISOString().slice(11, 16);
const zh = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-zh.js')).href)).default;
const tOf = (d) => (k, p) => String(d[k] !== undefined ? d[k] : k).replace(/\{(\w+)\}/g, (x, n) => (p && p[n] !== undefined ? String(p[n]) : x));

console.log('① the view, scene by scene');
const scene1 = Array.from({ length: 12 }, () => call());
const mails = Array.from({ length: 3 }, () => call({ cred: 'mail-1', credLabel: 'Shared mailbox', host: 'gmail.googleapis.com', path: '/gmail/v1/users/me/messages/send', body: '{"raw":"fixture"}', bodyBytes: 3000, sensitive: null }));
const scene3 = [...Array.from({ length: 10 }, () => call()), call({ method: 'DELETE', path: '/open-apis/drive/v1/files/fldOld', body: null, bodyBytes: 0, sensitive: 'delete' })];
{
  const v = G.viewOf(G.cardsOf(scene1)[0], { now: T0, time });
  ok(v.heading === 'Report helper is waiting on you: 12 calls through Team chat & docs' && v.lines.length === 12 && v.lines.every((l) => l.size === '2.3 MB' && l.words && !/Report helper/.test(l.words)),
    '① scene 1: ONE card for the conversation and account — 12 lines, each its words and its size (the actor said once, in the heading)', { heading: v.heading, line: v.lines[0] });
  ok(v.bulk && v.bulk.text === 'Approve these 12: 12 uploads' && v.bulk.items.length === 12 && v.deny.text === 'Deny these 12' && v.hours.length === 1 && v.hours[0].text === 'Allow uploads for 1 hour' && v.hint === 'This conversation and Team chat & docs only, until 10:42. Each one shows a notice.',
    '① …one bulk press that says what it covers, «Allow uploads for 1 hour» and its hint (the hour\'s end), «Deny these 12»', { bulk: v.bulk && v.bulk.text, hours: v.hours.map((h) => h.text), hint: v.hint });
  const z = G.viewOf(G.cardsOf(scene1)[0], { t: tOf(zh), lang: 'zh', now: T0, time });
  ok(z.bulk.text === '批准这 12 个：12 个上传' && z.hours[0].text === '允许上传 1 小时' && /^Report helper 正在等你/.test(z.heading), '① …and in zh, from the dictionary', { bulk: z.bulk.text, hour: z.hours[0].text, heading: z.heading });
  const m = G.viewOf(G.cardsOf(mails)[0], { now: T0, time });
  ok(m.lines.length === 3 && m.lines.every((l) => l.words && !/call the .* API/.test(l.words)) && m.bulk.text === 'Approve these 3: 3 write calls' && m.hours.length === 0 && m.hint === null,
    '① scene 2: three mails through a mail account — a kind with NO describer still reads right (the vendors\' catalogue), and a write gets no hour', { line: m.lines[0], bulk: m.bulk.text });
  const x = G.viewOf(G.cardsOf(scene3)[0], { now: T0, time });
  ok(x.bulk.text === 'Approve these 10: 10 uploads' && x.bulk.items.length === 10 && x.aloneFoot === '1 delete asks alone — open it to decide' && x.lines[10].alone && x.lines[10].chip === 'asks alone' && x.hours[0].items.length === 10,
    '① scene 3: ten uploads and a delete — the bulk press covers the ten, the delete asks alone (its chip, said under the press), the hour never covers it', { bulk: x.bulk.text, foot: x.aloneFoot });
}

console.log('② the card (the real page module over a minimal DOM)');
const esbuild = require(path.join(ROOT, 'node_modules/esbuild'));
const dir = scratch('api-group-page');
fs.mkdirSync(dir, { recursive: true });
const stub = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
const bundle = async (name, contents = null) => {
  const out = path.join(dir, `${name}.mjs`);
  const src = path.join(ROOT, 'src/lib/channel-api-card-view.js');
  await esbuild.build({ ...(contents ? { stdin: { contents, resolveDir: path.dirname(src), sourcefile: 'channel-api-card-view.js', loader: 'js' } } : { entryPoints: [src] }), bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stub] });
  return import(pathToFileURL(out).href);
};
class N {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = tag === '#text' ? 3 : 1; this.childNodes = []; this.parentNode = null; this.dataset = {}; this.attrs = {}; this._cls = new Set(); this.style = {}; this._text = ''; }
  get className() { return [...this._cls].join(' '); }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get classList() { const s = this._cls; return { add: (...c) => c.forEach((x) => s.add(x)), remove: (...c) => c.forEach((x) => s.delete(x)), contains: (c) => s.has(c), toggle: (c, on) => { const v = on === undefined ? !s.has(c) : !!on; if (v) s.add(c); else s.delete(c); return v; } }; }
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
  get firstElementChild() { return this.children[0] || null; }
  get nextElementSibling() { const p = this.parentNode; if (!p) return null; const c = p.children; return c[c.indexOf(this) + 1] || null; }
  get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return e === body; }
  get textContent() { return this.nodeType === 3 ? this._text : this.childNodes.map((n) => n.textContent).join(''); }
  set textContent(v) { if (this.nodeType === 3) { this._text = String(v); return; } this.childNodes = []; if (String(v)) this.appendChild(Object.assign(new N('#text'), { _text: String(v) })); }
  appendChild(n) { if (n.parentNode) n.remove(); n.parentNode = this; this.childNodes.push(n); return n; }
  append(...ns) { for (const n of ns) this.appendChild(typeof n === 'string' ? Object.assign(new N('#text'), { _text: n }) : n); }
  insertBefore(n, ref) { if (!ref) return this.appendChild(n); if (n.parentNode) n.remove(); const i = this.childNodes.indexOf(ref); n.parentNode = this; this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, n); return n; }
  remove() { if (this.parentNode) { const p = this.parentNode; p.childNodes = p.childNodes.filter((x) => x !== this); this.parentNode = null; } }
  replaceWith(n) { const p = this.parentNode; if (!p) return; p.insertBefore(n, this); this.remove(); }
  after(n) { const p = this.parentNode; if (!p) return; const i = p.childNodes.indexOf(this); p.insertBefore(n, p.childNodes[i + 1] || null); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(k, fn) { (this._on || (this._on = {}))[k] = fn; } removeEventListener() {} focus() {}
  getBoundingClientRect() { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; }
  get offsetWidth() { return 0; }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = String(v); }
  fire(k) { const f = this._on && this._on[k]; return f ? f({ preventDefault() {}, stopPropagation() {}, target: this }) : undefined; }
  _all() { const out = []; const walk = (n) => { for (const c of n.children) { out.push(c); walk(c); } }; walk(this); return out; }
  querySelectorAll(sel) { return this._all().filter((e) => String(sel).split(',').some((s) => match(e, s.trim(), this))); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
const match = (e, sel, scope) => { const parts = sel.replace(':scope > ', '').trim(); const m = /^([a-z]+)?((?:\.[\w-]+)*)$/i.exec(parts); if (!m) return false; if (m[1] && e.tagName !== m[1].toUpperCase()) return false; if (sel.startsWith(':scope > ') && e.parentNode !== scope) return false; return (m[2].match(/\.[\w-]+/g) || []).every((c) => e._cls.has(c.slice(1))); };
const body = new N('body');
const def = (k, v) => { try { Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); } catch {} };
const noop = () => {};
class NoopObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
for (const k of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver']) def(k, NoopObserver);
def('window', globalThis);
for (const [k, v] of Object.entries({ addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }), requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: noop, getComputedStyle: () => ({ getPropertyValue: () => '' }), innerWidth: 1280, innerHeight: 800, location: { href: 'http://localhost/', origin: 'http://localhost', pathname: '/', search: '', hash: '', host: 'localhost' } })) def(k, v);
def('document', { createElement: (t) => new N(t), createElementNS: (ns, t) => new N(t), createTextNode: (s) => Object.assign(new N('#text'), { _text: String(s) }), getElementById: (id) => body._all().find((e) => e.id === id) || null, body, documentElement: new N('html'), head: new N('head'), addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [] });
def('navigator', { language: 'en', userAgent: 'node' });
const kept = new Map();
def('localStorage', { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) });
const posts = [];
const net = { records: [], press: () => ({ ok: true, ran: [], after: [] }) };   // the hub as the page meets it: its records, and a press's answer (null = not JSON)
def('fetch', async (url, opts = {}) => { posts.push({ url: String(url), body: opts.body ? JSON.parse(opts.body) : null }); const a = /\/api\/channels\/api$/.test(String(url)) ? { ok: true, cards: net.records } : net.press(); return { ok: true, status: a ? 200 : 404, headers: { get: () => 'application/json' }, json: async () => { if (a === null) throw new SyntaxError('Unexpected token < in JSON'); return a; }, text: async () => (a ? JSON.stringify(a) : '<html>') }; });
let V = null, loadErr = null;
try { V = await bundle('page'); } catch (e) { loadErr = e; }
ok(!!V && typeof V.placeApiGroups === 'function', '② the page module bundles and loads over the minimal DOM', loadErr && String(loadErr.stack || loadErr).slice(0, 500));
const drawScene3 = (Mod) => { const box = new N('div'); body.appendChild(box); Mod.placeApiGroups(box, scene3); return box; };
if (V) {
  const box = drawScene3(V);
  const cards = box.querySelectorAll('.chan-api-group'), card = cards[0], lines = card ? card.querySelectorAll('.chan-api-line') : [];
  const nested = lines.filter((l) => l.querySelectorAll('button').length > 0).length;
  const presses = card ? card.querySelectorAll('.chan-api-group-actions').flatMap((a) => a.children.filter((c) => c.tagName === 'BUTTON')) : [];
  ok(cards.length === 1 && lines.length === 11 && nested === 0, '② ONE card, every call a line, NO button on a line (no «show more»)', { cards: cards.length, lines: lines.length, nested });
  ok(presses.length === 3 && presses[0].textContent === 'Approve these 10: 10 uploads' && presses[1].textContent === 'Allow uploads for 1 hour' && presses[2].textContent === 'Deny these 10',
    '② three presses: the bulk press saying what it covers, the hour, the deny', presses.map((p) => p.textContent));
  ok(lines[10].textContent.includes('asks alone') && card.textContent.includes('1 delete asks alone — open it to decide'), '② the delete\'s line says it asks alone, and the card says it under the presses');
  lines[3].fire('click');
  const alone = card.querySelectorAll('.chan-api-line-card');
  ok(alone.length === 1 && alone[0].querySelectorAll('.chan-api-approve').length === 1 && lines[3]._cls.has('chan-api-line-open'), '② a line pressed opens that ONE call alone — its own card, its own Approve', { alone: alone.length });
  posts.length = 0;
  await presses[0].fire('click');
  const p = posts.find((x) => /\/api\/channels\/api\/cards\/approve$/.test(x.url));
  const want = scene3.slice(0, 10).map((r) => `${r.id}:${r.digest}`).join();
  ok(!!p && p.body.conv === 'conv-1' && p.body.cred === 'docs-1' && p.body.items.map((i) => `${i.id}:${i.shown}`).join() === want,
    '② the bulk press sends exactly the covered lines — each id with the digest drawn, the delete not among them', p && p.body);
}

if (V) {
  const one = [call({ cred: 'solo-1', credLabel: 'Solo account', sensitive: null, bodyBytes: 100 })];
  const box = new N('div'); body.appendChild(box); V.placeApiGroups(box, one);
  ok(box.querySelectorAll('.chan-api-group').length === 0 && box.children.length === 1 && box.children[0].dataset.key === one[0].id && box.querySelectorAll('.chan-api-approve').length === 1 && G.drawsAlone(G.cardsOf(one)[0]),
    '② a card of ONE is the call\'s own card (keyed by the call, its own Approve) — never «Approve these 1»', { keys: box.children.map((c) => c.dataset.key) });
}

if (V) {
  // row B-60d4: the card of many draws where a storage's command runs and lands, under the command
  const st = (line, o = {}) => call({ cred: 'store-1', credLabel: 'Bucket', method: 'RCLONE', host: 'mount:s1', path: line, body: null, bodyBytes: 0, sensitive: null, headers: { 'x-rclone-cwd': '/work/here', ...o } });
  const box = new N('div'); body.appendChild(box); V.placeApiGroups(box, [st('copy ./a VS:b'), st('copy VS:b ./a', { 'x-rclone-lands': '/work/here/a' })]);
  const lines = box.querySelectorAll('.chan-api-line').map((l) => ({ what: l.querySelector('.chan-api-line-what').textContent, under: l.querySelectorAll('.chan-api-line-under').map((u) => u.textContent).join('|') }));
  ok(lines.length === 2 && lines[0].what.includes('rclone copy ./a VS:b') && lines[0].under === 'in /work/here' && lines[1].under === 'in /work/here|lands at /work/here/a', '② row B-60d4: a storage\'s command on the card of many stands with the folder it runs in and the place it lands', lines);
}

if (V) {
  // r5809 MUST 1: a press that gets NO answer (a route that is not there: not JSON), or an answer that is not a verdict, SAYS SO and
  // gives the buttons back — never a silent press
  for (const [tag, ans] of [['not JSON', null], ['no verdict', { cards: [] }]]) {
    net.press = () => ans;
    const box = drawScene3(V), card = box.querySelectorAll('.chan-api-group')[0], b = card.querySelectorAll('.chan-api-bulk')[0];
    await b.fire('click');
    const live = card.querySelectorAll('.chan-api-group-actions')[0].children.filter((c) => c.tagName === 'BUTTON');
    const toasts = body.textContent.includes('The answer to this press did not arrive — the card shows what ran; press again for what still waits');   // r5931 (i): true once some calls ran
    ok(!!(live.length === 3 && live.every((x) => !x.disabled) && toasts), `② a press with ${tag} SAYS SO («The answer to this press did not arrive…» — r5931 (i): never «nothing was decided», which is false once some ran) and gives the three buttons back`, { enabled: live.map((x) => !x.disabled), toasts });
  }
  net.press = () => ({ ok: true, ran: [], after: [] });
  // the chat: a pair's waiting calls in the row of its newest line, the other rows pointing to it; a card of one in its own row; a
  // decided call beside them keeps its own card
  const u = Array.from({ length: 3 }, () => call()), decided = call({ status: 'ran', result: { status: 200, bytes: 10 } }), solo = call({ cred: 'solo-1', credLabel: 'Solo account', sensitive: null, bodyBytes: 100 });
  net.records = [...u, decided, solo];
  const rows = [[u[0].id, decided.id], [u[1].id], [u[2].id], [solo.id]].map(() => { const c = new N('div'); body.appendChild(c); return c; });
  const idsOf = [[u[0].id, decided.id], [u[1].id], [u[2].id], [solo.id]];
  rows.forEach((c, i) => V.chatApiCards(null, c, idsOf[i]));
  await new Promise((r) => setTimeout(r, 30));
  const kinds = rows.map((c) => { const b = c.querySelectorAll('.chat-api-cards')[0]; return b ? b.children.map((x) => (x._cls.has('chan-api-group') ? 'many' : x._cls.has('chan-api-in-card') ? 'points' : 'own')) : []; });
  ok(JSON.stringify(kinds) === JSON.stringify([['points', 'own'], ['points'], ['many'], ['own']]),
    '② the chat: the card of many in the row of its newest line, the other rows say «In the card below», a decided call keeps its own card beside, a card of one is the call\'s own card in its own row', kinds);
  // r5931 M1: a press that ran nothing SAYS SO in the code's words and gives the buttons back; (d) a press refused whole, in the
  // person's words by its code; (c) an end already past draws the card's end anew and says so
  const pressOn = async (cls, ans) => { net.press = () => ans; const box = drawScene3(V), card = box.querySelectorAll('.chan-api-group')[0]; const b = card.querySelectorAll(cls)[0]; await b.fire('click'); net.press = () => ({ ok: true, ran: [], after: [] }); return card; };
  const liveOf = (card) => card.querySelectorAll('.chan-api-group-actions')[0].children.filter((c) => c.tagName === 'BUTTON');
  {
    const card = await pressOn('.chan-api-bulk', { ok: true, ran: [], notRun: { n: 3, codes: [{ code: 'store-blocked', n: 3 }] }, changed: [], after: [], alone: [], gone: [], foreign: [], over: [] });
    ok(body.textContent.includes('3 did not run: Channels are paused right now') && liveOf(card).every((x) => !x.disabled), '② r5931 M1: a press whose every line was refused SAYS SO — «3 did not run: Channels are paused right now» — and gives the buttons back', liveOf(card).map((x) => !x.disabled));
  }
  {
    const card = await pressOn('.chan-api-bulk', { ok: false, code: 'human_only', error: 'the hub\'s own English' });
    ok(body.textContent.includes('Only a person on this VibeSpace page can press this') && !body.textContent.includes('the hub\'s own English') && liveOf(card).every((x) => !x.disabled), '② r5931 (d): a press refused whole by THE person verdict says it in the person\'s words by its code, never the hub\'s English');
  }
  {
    net.press = () => ({ ok: false, code: 'window_end_required', error: 'x' });
    const box = drawScene3(V), card = box.querySelectorAll('.chan-api-group')[0], hint = card.querySelectorAll('.chan-api-hour-hint')[0];
    hint.textContent = 'a stale end';
    await card.querySelectorAll('.chan-api-hour')[0].fire('click');
    net.press = () => ({ ok: true, ran: [], after: [] });
    ok(hint.textContent !== 'a stale end' && /until /.test(hint.textContent) && body.textContent.includes('The end the card showed had already passed'), '② r5931 (c): an end already past at the press draws the card\'s end ANEW (its hint, and the end the next press sends) and says so', hint.textContent);
  }
  {
    posts.length = 0;
    const box = drawScene3(V), card = box.querySelectorAll('.chan-api-group')[0], t0 = Date.now();
    await card.querySelectorAll('.chan-api-hour')[0].fire('click');
    await card.querySelectorAll('.chan-api-deny')[0].fire('click');
    const hp = posts.find((x) => /\/api\/channels\/api\/cards\/window$/.test(x.url)), dp = posts.find((x) => /\/api\/channels\/api\/cards\/deny$/.test(x.url));
    const ten = scene3.slice(0, 10).map((r) => `${r.id}:${r.digest}`).join();
    ok(!!(hp && hp.body.cls === 'upload' && hp.body.items.map((i) => `${i.id}:${i.shown}`).join() === ten && hp.body.until > t0 && hp.body.until <= Date.now() + 3600e3 && hp.body.seen.length === 11 && hp.body.conv === 'conv-1' && hp.body.cred === 'docs-1'),
      '② r5931 (j): the HOUR\'s press sends its class, exactly that class\'s drawn lines (id + digest), the end the card shows, and every line drawn', hp && { cls: hp.body.cls, n: hp.body.items.length, until: hp.body.until });
    ok(!!(dp && dp.body.items.map((i) => `${i.id}:${i.shown}`).join() === ten && dp.body.cls === undefined && dp.body.seen.length === 11), '② r5931 (j): the DENY\'s press sends the covered lines — the delete never among them — and every line drawn', dp && dp.body);
  }
}

if (V) {
  ok(V.heldRefusalText('api_body_unread') === "The request's body could not be read from storage right now — nothing ran; the card still waits: approve it again once the storage answers"
    && V.heldRefusalText('api_body_not_kept') === 'The body could not be kept on disk (the storage did not write it) — nothing was filed; press it again'
    && typeof zh["The request's body could not be read from storage right now — nothing ran; the card still waits: approve it again once the storage answers"] === 'string',
    '② r5789 (2): the body\'s two refusals reach a person in the page\'s words by their codes (zh and ja beside), never the server\'s English');
}

if (V) {
  // r5789 must 1 (lane bl-proposals): A FORM DRAWN BY ITS PARTS — on the call's own card a text field as text, a picture as the picture
  // (its address the owner's route, set as a property), any other file by its name, kind and size, the rest counted; on a card of
  // many's line, its picture, small
  const parts = [{ n: 0, name: 'image_type', file: null, kind: null, size: 7, text: 'message', cut: false }, { n: 1, name: 'image', file: 'cat.png', kind: 'image/png', size: 208, picture: 'image/png' }, { n: 2, name: 'doc', file: 'a.svg', kind: 'image/svg+xml', size: 70 }];
  const up = call({ cred: 'solo-2', credLabel: 'Pictures', body: null, bodyKind: 'multipart/form-data', bodyBytes: 400, bodyParts: parts, bodyPartsMore: 2 });
  const box = new N('div'); body.appendChild(box); V.placeApiGroups(box, [up]);
  const pv = box.querySelectorAll('.chan-api-parts')[0], img = pv ? pv.querySelectorAll('.chan-api-part-img')[0] : null;
  ok(!!(pv && pv.querySelectorAll('.chan-api-part-text')[0].textContent === 'image_typemessage' && img && img.src === `/api/channels/api/proposals/${up.id}/parts/1` && img.alt === 'cat.png · image/png · 208 B'
    && pv.querySelectorAll('.chan-api-part-file')[0].textContent === 'a.svg · image/svg+xml · 70 B' && pv.textContent.includes('2 more parts') && box.textContent.includes('drawn by its parts above')),
    '② r5789: a form drawn by its parts on the call\'s own card — the text field as text, the PNG as a picture from the owner\'s route (an address set as a property), the SVG as its name, kind and size, the rest counted', pv && pv.textContent);
  const many = [call({ bodyParts: parts }), call({ bodyParts: parts })];
  const b2 = new N('div'); body.appendChild(b2); V.placeApiGroups(b2, many);
  const pics = b2.querySelectorAll('.chan-api-line-pic');
  ok(pics.length === 2 && pics[0].src === `/api/channels/api/proposals/${many[0].id}/parts/1` && pics[1].src === `/api/channels/api/proposals/${many[1].id}/parts/1`, '② r5789: a card of many — each line its picture, small (the line opened alone draws every part)', pics.map((p) => p.src));
}

console.log('③ red control (a patched copy)');
{
  const SRC = fs.readFileSync(path.join(ROOT, 'src/lib/channel-api-card-view.js'), 'utf8');
  const A = "  const src = action === 'hour' ? view.hours.find((h) => h.cls === cls) : action === 'deny' ? view.deny : view.bulk;";
  ok(SRC.split(A).length === 2, '③ control setup: the press\'s cover is one line of the page (the anchor is in the source)');
  let R = null; try { R = await bundle('red-all', SRC.replace(A, "  const src = action === 'hour' ? view.hours.find((h) => h.cls === cls) : action === 'deny' ? view.deny : { items: card.lines.map((l) => ({ id: l.id, shown: l.shown })) };")); } catch (e) { R = null; }
  if (R) {
    const box = drawScene3(R), card = box.querySelectorAll('.chan-api-group')[0];
    const b = card.querySelectorAll('.chan-api-bulk')[0];
    posts.length = 0;
    await b.fire('click');
    const p = posts.find((x) => /\/cards\/approve$/.test(x.url));
    ok(!!p && p.body.items.length === 11 && p.body.items.some((i) => i.id === scene3[10].id), 'RED ② a bulk press that sends every line: the DELETE rides it', p && p.body.items.length);
  } else ok(false, 'RED ② the patched copy bundles');
}

console.log(fail ? `FAILED: ${fail} of ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
