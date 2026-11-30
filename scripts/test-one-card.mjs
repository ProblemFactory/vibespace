#!/usr/bin/env node
// test-one-card — THE ONE-CARD PAGE's U1 (row B-3dc8, P1 — 主开发 r6379 / r6400; the build word's items by number):
//   ① THE ADDRESS (item 1): src/card-address.js's rows; the page's CARD_RE literal = the module's one pattern (a copy that cannot part)
//   ② THE FILE (items 2, 6, 7): the meta policy first, both sha256 hashes recomputed; no bundle / socket / markup sink / native
//     dialog in its text; ONE fetch, its paths from a closed list; the RAW bytes against RAW_MAX (gzip printed); the word table
//     whole in en / zh / ja (RED: a planted row without ja) and every word the script asks for in it; the language resolver
//     is the sign-in page's own line; ARM_MS and the arm verdict = channel-policy's
//   ③ THE PAGE IN A STAND-IN BROWSER (items 1, 4, 5, 9, 10, 11): not a card; framed ⇒ nothing; a plain ask drawn as TEXT (no
//     element made from it); the arming hold; a chip / a reply / Done / Undo carry `shown`; every answer that is not ok — a
//     409 changed, a 401, a 503, a 500, a rejected fetch, «it went through» — drawn with the typed text kept; the door for
//     any other item; «gone»; a zh device
//   ④ THE DIGEST AND THE CHIPS ON THE REAL ROUTES (items 9, 10, 11): the item read answers shown / chips / page; a stale
//     `shown` is refused 409 before anything is sent (reply) or changed (the store's setStatus); a fresh one passes;
//     server.js's status line hands it down; askShownDigest moves with every field
//   ⑤ THE HEADERS (item 3): the real static-public sets the one file's three headers, no other file's
//   ⑥ THE SIGN-IN RETURN (item 8): the rendered sign-in page goes back to the card ONLY for a card's fragment, on both roads
//   ⑦ THE ONE DOOR (item 12): the For-you filing's answer carries the card's address from the instance's own record — never
//     the request's Host — or the relative path, said; vibespace-ask prints it
// Run: node scripts/test-one-card.mjs
import './scratch.mjs';   // FIRST (§113): the scratch re-home comes before any other code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';   // THE one assertion helper: the condition first, a boolean

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const express = require('express');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-one-card-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });

const CA = require(path.join(REPO, 'src/card-address.js'));
const AS = require(path.join(REPO, 'src/ask-shown.js'));
const AO = require(path.join(REPO, 'src/ask-options.js'));
const CP = require(path.join(REPO, 'src/channel-policy.js'));
const HTML = read('public/card.html');
const SCRIPT = (HTML.match(/<script>([\s\S]*)<\/script>/) || [])[1] || '';
const STYLE = (HTML.match(/<style>([\s\S]*)<\/style>/) || [])[1] || '';
/** THE BUDGET (item 7): the RAW file's bytes — U1's measure; a later unit raises it only by a named line in its commit */
const RAW_MAX = 12600;

console.log('① the address (item 1): one closed list, one pattern');
{
  const rows = [['#foryou/ut-0123456789', '/card.html#foryou/ut-0123456789'], ['#foryou/a_B-9', '/card.html#foryou/a_B-9'], ['#outbox/p-1', null], ['#vault/x', null],
    ['#foryou/', null], ['#foryou/' + 'a'.repeat(81), null], ['#foryou/a/b', null], ['#foryou/a?x=1', null], ['#foryou/a%2Fb', null], ['foryou/a', null], ['', null], [null, null], ['#FORYOU/a', null]];
  const bad = rows.filter(([h, want]) => CA.cardReturnOf(h) !== want).map(([h]) => h);
  ok(!bad.length && JSON.stringify(CA.CARD_KINDS) === JSON.stringify(['foryou']), `cardReturnOf: a card's fragment returns to /card.html + it, anything else nothing (${rows.length} rows; U1's one kind: foryou)`, bad);
  const u = [CA.cardUrlOf('https://hub.example', 'foryou', 'ut-1'), CA.cardUrlOf('https://hub.example/', 'foryou', 'ut-1'), CA.cardUrlOf('', 'foryou', 'ut-1'), CA.cardUrlOf(null, 'foryou', 'ut-1'),
    CA.cardUrlOf('javascript:alert(1)', 'foryou', 'ut-1'), CA.cardUrlOf('https://hub.example/sub', 'foryou', 'ut-1'), CA.cardUrlOf('https://hub.example', 'outbox', 'p'), CA.cardUrlOf('https://hub.example', 'foryou', 'a b')];
  ok(u[0].url === 'https://hub.example/card.html#foryou/ut-1' && !u[0].relative && u[1].url === u[0].url && u[2].url === '/card.html#foryou/ut-1' && u[2].relative && u[3].relative && u[4].relative && u[4].url === '/card.html#foryou/ut-1' && u[5].relative && u[6] === null && u[7] === null,
    'cardUrlOf: the instance\'s own origin + the card\'s path; no origin (or one that is not a bare http(s) origin) ⇒ the relative path, said; no address for a kind or id outside the rule', u);
  const lit = (SCRIPT.match(/const CARD_RE = \/(.+)\/;/) || [])[1];
  ok(!!lit && new RegExp(lit).source === CA.CARD_HASH_RE.source, 'the page\'s CARD_RE literal is the module\'s one pattern (the sign-in page writes the module\'s own source)', { page: lit, module: CA.CARD_HASH_RE.source });
}

console.log('② the file (items 2, 6, 7): its policy, its census, its budget, its words, its arming');
{
  const b64 = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('base64');
  const policy = (HTML.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || [])[1] || '';
  const want = `default-src 'none'; script-src 'sha256-${b64(SCRIPT)}'; style-src 'sha256-${b64(STYLE)}'; connect-src 'self'; img-src 'none'; base-uri 'none'; form-action 'none'`;
  const at = (n) => HTML.indexOf(n);
  ok(policy === want && at('Content-Security-Policy') < at('<style>') && at('Content-Security-Policy') < at('<script>') && /^<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy"/.test(HTML),
    'ONE meta policy, right after the charset and before the style and the script, its two hashes those of the file\'s one style block and one script', { policy, want });
  ok(/<meta name="referrer" content="no-referrer">/.test(HTML) && /<link rel="icon" href="data:,">/.test(HTML) && (HTML.match(/<link\b/g) || []).length === 1 && (HTML.match(/<script\b/g) || []).length === 1 && (HTML.match(/<style\b/g) || []).length === 1,
    'no Referer (meta), the icon a data: address (no /favicon.ico request), ONE script, ONE style block, no other link');
  const sinks = ['<script src', 'import(', 'import ', 'bundle', 'WebSocket', 'EventSource', "'/ws", 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'alert(', 'confirm(', 'prompt(', 'eval(', 'new Function', 'setAttribute(', 'srcdoc', '.src ='];
  const found = sinks.filter((x) => HTML.includes(x));
  ok(!found.length, `no bundle, no socket, no markup sink, no native dialog in the page's text (${sinks.length} needles)`, found);
  const fetches = (SCRIPT.match(/\bfetch\(/g) || []).length, paths = [...new Set([...SCRIPT.matchAll(/'(\/[^']*)'/g)].map((x) => x[1]))];
  ok(fetches === 1 && JSON.stringify(paths.sort()) === JSON.stringify(['/', '/api/user-todos/', '/login', '/reply'].sort()), 'ONE fetch in the page; its only paths: the For-you item routes (/api/user-todos/<id>, its /reply), /login (the sign-in link) and / (the door)', { fetches, paths });
  const raw = Buffer.byteLength(HTML), gz = zlib.gzipSync(Buffer.from(HTML), { level: 9 }).length;
  ok(raw <= RAW_MAX, `the RAW bytes: ${raw} ≤ ${RAW_MAX} (item 7's ratchet) — gzip ${gz} (printed, not judged: compression is the hub's middleware)`, { raw, gz });
  const W = new Function(`return ${(SCRIPT.match(/const W = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)();
  const whole = (tbl) => Object.entries(tbl || {}).filter(([, v]) => !v || ['en', 'zh', 'ja'].some((l) => typeof v[l] !== 'string' || !v[l].trim())).map(([k]) => k);
  ok(!!W && Object.keys(W).length >= 30 && !whole(W).length, `the page's word table: ${W ? Object.keys(W).length : 0} rows, every one whole in en / zh / ja`, whole(W));
  ok(whole({ ...W, planted: { en: 'x', zh: 'x' } }).join() === 'planted', 'RED: a planted row without its ja is named');
  const asked = [...new Set([...SCRIPT.matchAll(/\bw\('([^']+)'/g)].map((x) => x[1]))].filter((k) => !W[k]);
  ok(!asked.length, 'every word the script asks for (w(\'…\')) is a row of the table', asked);
  const lp = read('src/login-page.js'), langLine = (s) => (s.match(/const LANG = \(\(\) => \{[^\n]*\n[^\n]*\}\)\(\);/) || [])[0];
  ok(!!langLine(SCRIPT) && langLine(SCRIPT).replace(/^\s+/gm, '') === langLine(lp).replace(/^\s+/gm, ''), 'the language: the sign-in page\'s exact resolver (localStorage vibespace.lang, else the browser\'s; only en / zh / ja)');
  const arm = Number((SCRIPT.match(/const ARM_MS = (\d+);/) || [])[1]);
  const pageArm = new Function(`${(SCRIPT.match(/const armVerdict = [^\n]+/) || [''])[0]}\nreturn armVerdict;`)();
  const cases = [{ armedAt: 1700, now: 1000, trusted: true }, { armedAt: 1700, now: 1700, trusted: true }, { armedAt: 1700, now: 1000, trusted: false }, { armedAt: 0, now: 5, trusted: true }, { armedAt: 1700, now: 1699 }];
  ok(arm === CP.ARM_MS && cases.every((c) => JSON.stringify(pageArm(c)) === JSON.stringify(CP.armVerdict(c))), `the arming (item 5): the page's ARM_MS (${arm}) and its verdict = channel-policy's over ${cases.length} cases`);
}

// ── ③ the page in a stand-in browser ──
class Node0 {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.children = []; this.className = ''; this._t = ''; this.on = {}; this.value = ''; this.placeholder = ''; this.type = ''; this.href = ''; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  append(...n) { this.children.push(...n); }
  replaceChildren(...n) { this.children = [...n]; this._t = ''; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  get classList() { const me = this; const set = () => new Set(me.className.split(/\s+/).filter(Boolean)); return { add(c) { const s = set(); s.add(c); me.className = [...s].join(' '); }, remove(c) { const s = set(); s.delete(c); me.className = [...s].join(' '); }, contains(c) { return set().has(c); } }; }
  all() { return [this, ...this.children.flatMap((c) => c.all())]; }
  querySelector(sel) { const c = sel.replace(/^\./, ''); return this.all().slice(1).find((n) => n.classList.contains(c)) || null; }
}
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); };
/** One page: `answers(path, opts)` → {status, body} | 'reject'. */
async function page({ hash = '#foryou/ut-abc', answers, lang = null, framed = false, nav = 'en-US' }) {
  const doc = { created: [], documentElement: { lang: '' }, title: '' };
  const root = new Node0('main', doc);
  doc.getElementById = (id) => (id === 'c' ? root : null);
  doc.createElement = (t) => { doc.created.push(String(t).toLowerCase()); return new Node0(t, doc); };
  const clock = { t: 1000000 }, timers = [], calls = [];
  const win = {}; win.self = win; win.top = framed ? {} : win;
  const fetchStub = async (p, o) => { calls.push({ path: p, method: (o && o.method) || 'GET', body: o && o.body ? JSON.parse(o.body) : null, cred: o && o.credentials }); const a = answers(p, o || {}, calls); if (a === 'reject') throw new TypeError('Failed to fetch'); return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body }; };
  const ls = { getItem: (k) => (k === 'vibespace.lang' ? lang : null) };
  new Function('document', 'window', 'location', 'fetch', 'localStorage', 'navigator', 'setTimeout', 'Date', SCRIPT)(doc, win, { hash }, fetchStub, ls, { language: nav }, (f, ms) => timers.push({ f, at: clock.t + ms }), { now: () => clock.t });
  await flush();
  const P = {
    root, doc, calls, clock,
    text: () => root.textContent,
    nodes: () => root.all(),
    buttons: () => root.all().filter((n) => n.tagName === 'BUTTON'),
    button: (label) => root.all().find((n) => n.tagName === 'BUTTON' && n.textContent === label),
    box: () => root.all().find((n) => n.tagName === 'TEXTAREA'),
    links: () => root.all().filter((n) => n.tagName === 'A').map((a) => ({ text: a.textContent, href: a.href })),
    wait: async (ms = 800) => { clock.t += ms; for (const t of timers.splice(0)) if (t.at <= clock.t) t.f(); await flush(); },
    click: async (b, trusted = true) => { for (const f of (b && b.on.click) || []) f({ isTrusted: trusted }); await flush(); },
    type: async (s) => { const b = P.box(); b.value = s; for (const f of b.on.input || []) f({}); },
    posts: () => calls.filter((c) => c.method === 'POST'),
  };
  return P;
}
const ITEM = (o = {}) => ({ id: 'ut-abc', text: 'Ship it <img src=x onerror=alert(1)>?', detail: 'line one\n<b>line two</b>', status: 'open', via: 'ask', sessionName: 'Builder', createdAt: 5, ...o });
const readOf = (item, o = {}) => ({ status: 200, body: { item, shown: 'S-' + item.status + (o.v || ''), chips: o.chips || ['Yes', 'No'], page: o.page || 'ask' } });

console.log('③ the page in a stand-in browser (items 1, 4, 5, 9, 10, 11)');
{
  const P = await page({ hash: '#outbox/p-1', answers: () => ({ status: 500, body: {} }) });
  const Q = await page({ hash: '#foryou/../x', answers: () => ({ status: 500, body: {} }) });
  ok(/This address is not a card\./.test(P.text()) && JSON.stringify(P.links()) === JSON.stringify([{ text: 'Open it in VibeSpace', href: '/' }]) && !P.calls.length && /not a card/.test(Q.text()) && !Q.calls.length,
    'a kind outside the list or a malformed id: «not a card» and the door to / — nothing is asked', { p: P.text(), calls: P.calls.length });
  const F = await page({ framed: true, answers: () => readOf(ITEM()) });
  ok(F.root.children.length === 0 && !F.calls.length, 'framed by another page: nothing is drawn, nothing is asked');
}
{
  let item = ITEM();
  const P = await page({ answers: (p, o) => { if (o.method !== 'POST') return readOf(item); item = { ...item, status: 'done', resolvedBy: 'reply', reply: { text: JSON.parse(o.body).text } }; return { status: 200, body: { ok: true, msgId: 'm' } }; } });
  const made = P.doc.created;
  ok(P.calls[0].path === '/api/user-todos/ut-abc' && P.calls[0].cred === 'same-origin' && /Builder asks/.test(P.text()) && P.text().includes('Ship it <img src=x onerror=alert(1)>?') && P.text().includes('line one\n<b>line two</b>') && !made.includes('img') && !made.includes('b') && made.filter((t) => t === 'a').length === 0,
    'a plain ask: its question, detail and asker drawn as TEXT (markup stays letters; no element is made from an item\'s words, no link)', { made: [...new Set(made)] });
  ok(JSON.stringify(P.buttons().map((b) => b.textContent)) === JSON.stringify(['Yes', 'No', 'Send', 'Done', 'Dismiss']) && !!P.box(), 'its chips are the read\'s chips (item 10), then a reply box, Send, Done and Dismiss');
  await P.click(P.button('Yes'));
  ok(!P.posts().length && /Just appeared — read it first, then press\./.test(P.text()), 'ARMING (item 5): a trusted press inside ARM_MS sends nothing and says so');
  await P.wait();
  await P.click(P.button('Yes'));
  const post = P.posts()[0];
  ok(!!post && post.path === '/api/user-todos/ut-abc/reply' && post.body.text === 'Yes' && post.body.shown === 'S-open' && Object.keys(post.body).sort().join() === 'shown,text',
    'after ARM_MS the chip sends its label as the reply, carrying the read\'s `shown` (items 9, 10) — and no token, no other field', post);
  ok(/Sent\./.test(P.text()) && !P.box() && P.calls.filter((c) => c.method === 'GET').length === 2, 'the answer is drawn from ONE fresh read: «Sent.», the box gone with the open state');
}
{
  let item = ITEM(), mode = 'changed', v = '';
  const P = await page({ answers: (p, o) => {
    if (o.method !== 'POST') return readOf(item, { v });
    if (mode === 'changed') { mode = 'changed2'; v = '-v2'; return { status: 409, body: { code: 'changed_since_shown', error: 'changed' } }; }
    if (mode === 'changed2') { mode = '401'; return { status: 401, body: { error: 'unauthorized' } }; }
    if (mode === '401') { mode = '503'; return { status: 503, body: { code: 'todos-unread', error: 'held' } }; }
    if (mode === '503') { mode = '500'; return { status: 500, body: { code: 'send_failed', error: 'boom' } }; }
    if (mode === '500') { mode = 'net'; return 'reject'; }
    return { status: 200, body: { ok: true } };
  } });
  await P.wait(); await P.type('my long typed reply');
  await P.click(P.button('Send'));
  ok(/It changed since you saw it — read it again\./.test(P.text()) && P.box().value === 'my long typed reply', '409 changed (item 9): the card redrawn from a fresh read, «it changed», the typed reply back in the box');
  await P.wait(); await P.click(P.button('Send'));
  ok(P.posts()[1].body.shown === 'S-open-v2' && /Signed out — what you typed is still here\./.test(P.text()) && P.box().value === 'my long typed reply' && P.links().some((l) => l.text === 'Sign in' && l.href === '/login#foryou/ut-abc'),
    '401 (item 4): «signed out», the typed text still in the box, a sign-in link back to THIS card; the press carried the NEW digest', P.links());
  await P.wait(); await P.click(P.button('Send'));
  ok(/The tray cannot be read right now — nothing changed\./.test(P.text()) && P.box().value === 'my long typed reply', '503 todos-unread (item 4): said by name, the text kept');
  await P.wait(); const gets0 = P.calls.filter((c) => c.method === 'GET').length; await P.click(P.button('Send'));
  ok(/Not sent\. Not sent — press again when ready\./.test(P.text()) && P.box().value === 'my long typed reply' && P.calls.filter((c) => c.method === 'GET').length === gets0 + 1, '500 (item 4): ONE fresh read; still open with the same digest ⇒ the words and «press again», the text kept, no second send by itself');
  await P.wait(); const posts0 = P.posts().length; await P.click(P.button('Send'));
  ok(/No connection — nothing was sent\./.test(P.text()) && P.box().value === 'my long typed reply' && P.posts().length === posts0 + 1, 'a rejected fetch (item 4): said, the text kept, nothing sent again by itself');
}
{
  let item = ITEM();
  const P = await page({ answers: (p, o) => { if (o.method === 'POST') { item = { ...item, status: 'done', resolvedBy: 'reply', reply: { text: 'hello' } }; return 'reject'; } return readOf(item); } });
  await P.wait(); await P.type('hello'); await P.click(P.button('Send'));
  ok(/It went through\./.test(P.text()), 'a rejected fetch whose reply DID land (the fresh read: resolved by the reply) ⇒ «it went through»');
}
{
  let item = ITEM();
  const P = await page({ answers: (p, o) => { if (o.method === 'POST') { const b = JSON.parse(o.body); item = { ...item, status: b.status }; return { status: 200, body: { success: true } }; } return readOf(item); } });
  await P.wait(); await P.click(P.button('Done'));
  ok(P.posts()[0].body.status === 'done' && P.posts()[0].body.shown === 'S-open' && /Marked done\./.test(P.text()) && !!P.button('Undo'), 'Done carries `shown`; drawn «Marked done.» with Undo');
  await P.wait(); await P.click(P.button('Undo'));
  ok(P.posts()[1].body.status === 'open' && P.posts()[1].body.shown === 'S-done' && /Open again\./.test(P.text()) && !!P.box(), 'Undo reopens it with the digest of the card it pressed; the open card is back');
}
{
  const P = await page({ answers: () => readOf(ITEM({ action: { type: 'vault-run-ask' } }), { page: 'door', chips: [] }) });
  ok(/This kind of item is answered in VibeSpace\./.test(P.text()) && !P.buttons().length && !P.box() && P.links().some((l) => l.href === '/'), 'any other kind of item (item 11): its words and the door to /, no press');
  const G = await page({ answers: () => ({ status: 404, body: { code: 'not_found' } }) });
  ok(/This item is gone/.test(G.text()) && G.links().some((l) => l.href === '/'), 'a 404: «gone» and the door');
  const Z = await page({ lang: 'zh', answers: () => readOf(ITEM()) });
  ok(Z.doc.documentElement.lang === 'zh-CN' && Z.text().includes('发送') && Z.text().includes('Builder 问') && Z.doc.title === 'VibeSpace — 一张卡片', 'a zh device: the page\'s own zh words (the per-device choice)');
}

console.log('④ the digest and the chips on the real routes (items 9, 10, 11)');
{
  const UT = require(path.join(REPO, 'src/user-todos.js'));
  const R = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
  const store = new UT.UserTodoManager({ dataDir: path.join(TMP, 'todos'), onChange: () => { } });
  const plain = store.add('claude:s1', { text: 'Which one?', detail: 'Yes / No', by: 'agent', origin: 'agent', via: 'ask' });
  const opts = store.add('claude:s1', { text: 'Pick', detail: 'd', by: 'agent', origin: 'agent', via: 'ask', options: ['Red', 'Blue'] });
  const sent = [];
  const app = express(); app.use(express.json());
  R.registerItemReadRoute(app, { userTodos: store });
  R.registerUserTodoReplyRoutes(app, { userTodos: store, activeSessions: new Map([['s1', { pty: {}, mode: 'chat', name: 'one' }]]), sessionStatusKey: (s, id) => 'claude:' + id, sendUserInput: (id, frame) => { sent.push(frame); return { ok: true, msgId: 'm-' + sent.length }; } });
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const call = (p, body) => new Promise((resolve, reject) => { const b = body ? JSON.stringify(body) : null; const r = http.request({ host: '127.0.0.1', port: srv.address().port, path: p, method: b ? 'POST' : 'GET', headers: b ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } : {} }, (x) => { let d = ''; x.on('data', (c) => d += c); x.on('end', () => resolve({ status: x.statusCode, json: JSON.parse(d || '{}') })); }); r.on('error', reject); r.end(b || undefined); });
  const r1 = await call('/api/user-todos/' + plain.id), r2 = await call('/api/user-todos/' + opts.id);
  ok(r1.status === 200 && r1.json.shown === AS.askShownDigest(store.get(plain.id)) && r1.json.page === 'ask' && JSON.stringify(r1.json.chips) === JSON.stringify(AO.askOptions(store.get(plain.id), store.get(plain.id).detail)) && r1.json.chips.length === 2 && JSON.stringify(r2.json.chips) === JSON.stringify(['Red', 'Blue']),
    'the item read answers shown (askShownDigest), page: ask and the app\'s own chips — parsed from the detail, or the explicit options', { chips1: r1.json.chips, chips2: r2.json.chips });
  const stale = await call(`/api/user-todos/${plain.id}/reply`, { text: 'A', shown: 'q1:00000000ffffffff:1' });
  ok(stale.status === 409 && stale.json.code === 'changed_since_shown' && !sent.length && store.get(plain.id).status === 'open', 'a reply carrying a stale `shown`: 409 changed_since_shown, NOTHING sent, the item still open');
  const fresh = await call(`/api/user-todos/${plain.id}/reply`, { text: 'A', shown: r1.json.shown });
  ok(fresh.status === 200 && fresh.json.ok === true && sent.length === 1 && store.get(plain.id).status !== 'open', 'the same reply with the read\'s `shown`: sent once, the item resolved by it');
  const again = await call(`/api/user-todos/${plain.id}/reply`, { text: 'A again', shown: r1.json.shown });
  ok(again.status === 409 && again.json.code === 'changed_since_shown' && sent.length === 1, 'pressed again from the same card after it was answered: refused — the status is in the digest (the route never refuses on status)');
  const appCard = await call(`/api/user-todos/${opts.id}/reply`, { text: 'Red' });
  ok(appCard.status === 200 && sent.length === 2, 'a reply with NO `shown` (the app\'s own card) takes its road unchanged');
  srv.close();
  const one = store.add('claude:s1', { text: 'Status?', detail: 'x', by: 'agent', origin: 'agent', via: 'ask' });
  let threw = null; try { store.setStatus(one.id, 'done', 'user', { shown: 'q1:0:0' }); } catch (e) { threw = e; }
  const before = store.get(one.id).status;
  store.setStatus(one.id, 'done', 'user', { shown: AS.askShownDigest(store.get(one.id)) });
  ok(!!threw && threw.code === 'changed_since_shown' && before === 'open' && store.get(one.id).status === 'done', 'the store\'s setStatus: a stale `shown` throws changed_since_shown and changes nothing; the fresh one marks it');
  const SRV = read('server.js');
  ok(/userTodos\.setStatus\(req\.params\.id, req\.body\?\.status, 'user', \{ pressed: press, shown: req\.body\?\.shown \}\)/.test(SRV) && /e\.code === 'decision_final' \|\| e\.code === 'changed_since_shown'\)/.test(SRV), 'server.js\'s status route hands the press\'s `shown` down and answers the refusal 409 by its code (two lines edited, none added)');
  const base = { id: 'ut-1', text: 't', detail: 'd', options: ['a'], status: 'open', createdAt: 1 };
  const moves = ['id', 'text', 'detail', 'options', 'status', 'createdAt'].filter((k) => AS.askShownDigest({ ...base, [k]: k === 'options' ? ['b'] : k === 'createdAt' ? 2 : 'z' }) === AS.askShownDigest(base));
  ok(!moves.length && AS.askShownDigest(base) === AS.askShownDigest({ ...base, urgency: 'high', reply: null }), 'askShownDigest moves with each shown field (id, text, detail, options, status, createdAt) and with nothing else', moves);
  const kinds = [[{ via: 'ask' }, true], [{ via: 'ask', action: { type: 'x' } }, false], [{ via: 'ask', i18n: { text: { key: 'k' } } }, false], [{ via: 'ask', jobId: 'j' }, false], [{ via: 'ask', card: {} }, false], [{ via: 'ask', kind: 'notice' }, false], [{ origin: 'agent' }, false], [{ via: 'ask', open: { kind: 'x' } }, false]];
  ok(kinds.every(([i, want]) => AS.isPagePlainAsk(i) === want), 'the page\'s kind (item 11): an agent\'s own ask with no action, keys, card, job, notice kind or open target is a plain ask; anything else the door');
}

console.log('⑤ the headers (item 3): the one file\'s, from static-public\'s own table');
{
  const SP = require(path.join(REPO, 'src/server/static-public.js'));
  const pub = path.join(TMP, 'public'); fs.mkdirSync(path.join(pub, 'sub'), { recursive: true });
  fs.writeFileSync(path.join(pub, 'card.html'), HTML); fs.writeFileSync(path.join(pub, 'style.css'), 'b{}'); fs.writeFileSync(path.join(pub, 'sub', 'card.html'), 'x');
  const app = express(); app.use(SP.create(pub));
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const get = (p) => new Promise((resolve, reject) => { http.get({ host: '127.0.0.1', port: srv.address().port, path: p }, (x) => { x.resume(); x.on('end', () => resolve({ status: x.statusCode, h: x.headers })); }).on('error', reject); });
  const c = await get('/card.html'), s = await get('/style.css'), n = await get('/sub/card.html');
  ok(c.status === 200 && c.h['content-security-policy'] === "frame-ancestors 'none'" && c.h['referrer-policy'] === 'no-referrer' && c.h['cache-control'] === 'no-store', '/card.html: frame-ancestors none, no Referer, no-store', c.h);
  ok(s.status === 200 && !s.h['content-security-policy'] && !s.h['referrer-policy'] && s.h['cache-control'] !== 'no-store' && n.status === 200 && !n.h['content-security-policy'], 'another public file — and a file of the same name in a sub-folder — gets none of them');
  srv.close();
}

console.log('⑥ the sign-in return (item 8): back to the card only for a card\'s fragment');
{
  const LP = require(path.join(REPO, 'src/login-page.js'));
  const page = LP.loginHtml({ passwordEnabled: true, nonce: 'n', lang: 'en' });
  const homeSrc = (page.match(/const HOME = [^\n]+\n\s*const home = [^\n]+/) || [''])[0];
  const homeOf = (hash) => new Function('location', `${homeSrc}\nreturn home();`)({ hash });
  const rows = [['#foryou/ut-1', '/card.html#foryou/ut-1'], ['', '/'], ['#outbox/p', '/'], ['#foryou/a/../../x', '/'], ['#//evil.example', '/'], ['#foryou/ut-1#x', '/'], ['#foryou/' + 'b'.repeat(81), '/']];
  const bad = rows.filter(([h, want]) => homeOf(h) !== want);
  ok(!!homeSrc && !bad.length, `the rendered sign-in page's return: /card.html + the fragment ONLY for a card's, else / (${rows.length} rows) — never a URL from the address`, bad);
  ok((page.match(/location\.href = home\(\)/g) || []).length === 1 && !/location\.href = '\/'/.test(page), 'the password road goes home() (the SSO exchange too, when single sign-on is on)');   // stale-pins: kept (a deliberate absence check: the release's «go to /» is gone from both roads)
  const sso = LP.loginHtml({ passwordEnabled: true, nonce: 'n', lang: 'en', clerk: { enabled: true, publishableKey: 'pk_test_x', frontendApi: 'clerk.example' } });
  ok((sso.match(/location\.href = home\(\)/g) || []).length === 2 && /redirectToSignIn\(\{ redirectUrl: location\.href \}\)/.test(sso), 'with single sign-on: both roads go home(); the SSO button returns to location.href, fragment and all (said, not proven: the vendor\'s page is outside the tree)');
}

console.log('⑦ the one door (item 12): the filing\'s answer carries the card\'s address');
{
  const ST = read('src/agent-routes/status.js'), AR = read('src/agent-routes.js'), PP = read('src/server/published-pages.js'), ASK = read('data/bin/vibespace-ask');
  ok(/const card = cardUrlOf\(\(\(\) => \{ try \{ return cardBase\(\); \} catch \{ return ''; \} \}\)\(\), 'foryou', item\.id\);/.test(ST) && /const ack = \{ success: true, item, \.\.\.\(card \? \{ card \} : \{\}\),/.test(ST) && !/cardUrlOf\([^)]*req\./.test(ST),
    'the ack builds the card from cardBase() (never from the request)');
  ok(/cardBase: \(\) => \{ const pp = getPublishedPages\(\); return pp && typeof pp\.publicBase === 'function' \? pp\.publicBase\(\) : ''; \}/.test(AR) && /const publicBase = \(\) => String\(publicUrl\(\) \|\| ''\)/.test(PP),
    'cardBase is the published pages\' own publicUrl — the instance\'s address record (server.js hands it instanceUrl.url()), no Host anywhere on the road');
  const runAsk = (answer) => { const out = []; const line = (ASK.match(/ {2}if \(answer\.card && answer\.card\.url\)[^\n]+/) || [''])[0]; new Function('answer', 'console', line)(answer, { log: (s) => out.push(s) }); return out; };
  const abs = runAsk({ card: { url: 'https://hub.example/card.html#foryou/ut-1', relative: false } }), rel = runAsk({ card: { url: '/card.html#foryou/ut-1', relative: true } }), none = runAsk({});
  ok(/on a phone: https:\/\/hub\.example\/card\.html#foryou\/ut-1 {2}\(the card alone/.test(abs[0] || '') && /on a phone: \/card\.html#foryou\/ut-1 {2}\(a path on this hub: the instance has no public address set/.test(rel[0] || '') && !none.length,
    'vibespace-ask prints «on a phone: <address>», and says when it is only a path (no public address set)', { abs, rel });
}

report();
