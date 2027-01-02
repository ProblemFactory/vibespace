#!/usr/bin/env node
// test-card-grammar — THE CARD GRAMMAR as a census (lane api-call-card-words; docs/kb-patterns.md «Card grammar»):
// a proposal / approval card says WHO does WHAT to WHICH named thing; every raw string (URL, sha, byte count, an id of
// 16+ chars) lives under ONE element marked data-fold="tech"; the policy is a chip, never a "—— " sentence; the title
// is ≤ 90 chars and said once; no BUTTON label carries a URL or a method + path (the always-allow button says
// the plain phrase; the shape it grants is a 「以后放行：…」 line in the fold).
//   ① the renderers: every src/lib file that draws a decision card (an Approve / Reject / Allow / Deny label + a card /
//      proposal / permission class) is RENDERED here, or carries no tell; THE EXCEPTION LIST IS EMPTY (lane
//      card-grammar-exceptions rendered its last three) — a new renderer with a tell is RED until it is rendered here
//   ② the raw-API card (src/lib/channel-api-card-view.js, bundled with esbuild over a small fake DOM), three fixtures
//      (a known docx delete, an unknown call, a known non-delete send with the agent's why) × en / zh: the chat card,
//      the Outbox row + its expanded card (no second title), the fold, the chips, Reject's reason popover
//   ③ RED controls: the .263 API card's own words (a raw URL title, the URL, the header, "Body · 38 B · sha256 …",
//      the "—— always asks" sentence) fail the grammar; the real card with its fold mark stripped fails it too; the r1
//      always-allow label 「执行，并始终允许 POST open.feishu.cn/open-apis/im/*/messages」 fails the button leg
//   ④ the three cards that were the exception list (lane card-grammar-exceptions), REAL modules bundled over this fake DOM,
//      en + zh: the Outbox proposal's ATTACHMENT rows (src/lib/channel-outbox.js — name + 「图片 · 2 KB」, the mime / the
//      bytes / the sha256 under ONE 技术细节 fold), the chat's image card (src/lib/chat-renderers.js — 「PNG · 12 KB」), the
//      For-you row of a raw-API proposal (src/lib/user-todos-row.js over the real store + the real wordsOf: the card's own
//      title, the policy a chip, the method + URL + sha256 in the fold above Approve)
//   ⑤ RED controls: a raw sha / mime / id PLANTED outside the fold of each of the three is RED by name; each fold's mark
//      stripped is RED; the .270 words (the old attachment meta, the old image meta, the old For-you item) are RED
import './scratch.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}`); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 900)); } };

// ── THE GRAMMAR (over any element tree with tagName / className / dataset / childNodes / textContent) ──
const TITLE_MAX = 90;
const TELLS = {
  url: /https?:\/\/|\/open-apis\/|\/api\/[\w.]+|\/gmail\/v1\//,
  sha: /\bsha256\b|\b[0-9a-f]{16,}\b/i,
  bytes: /\b\d+(?:\.\d+)? ?(?:B|KB|MB)\b/,
  rawId: /[A-Za-z0-9_-]{16,}/g,
  mime: /\b(?:application|image|text|audio|video|font|multipart)\/[a-z0-9][\w.+-]*/i,
  sentence: /—— /,
  button: /https?:\/\/|\b(?:GET|POST|PUT|PATCH|DELETE|HEAD)\s+\S*\/|\/[\w.*-]+\/[\w.*-]+/,   // a URL, a method + path, a path
};
const cls = (n) => String(n.className || '').split(/\s+/);
/** The visible text pieces OUTSIDE the tech fold (`chips: false` = without the size chips' text too). */
function outsideText(n, out = [], { chips = true } = {}) {
  if (n.nodeType === 3) { if (n.data.trim()) out.push(n.data); return out; }
  if (n.dataset && n.dataset.fold === 'tech') return out;
  if (n.hidden) return out;
  if (!chips && n.dataset && n.dataset.chip === 'size') return out;
  for (const c of n.childNodes || []) outsideText(c, out, { chips });
  if (n.tagName === 'INPUT' && n.placeholder) out.push(n.placeholder);
  return out;
}
/** A SIZE CHIP (data-chip="size", lane card-grammar-exceptions) may say a size in the reader's words — 「图片 · 2.3 MB」:
 *  every · part a word (no digit) or ONE human size; a raw byte count (「14336 B」) in it is still the bytes tell. */
const HUMAN_SIZE = /^(?:\d{1,4} (?:B|KB)|\d+(?:\.\d)? (?:MB|GB))$/;
const sizeChipOk = (s) => { const parts = String(s).trim().split(' · '); return parts.filter((x) => HUMAN_SIZE.test(x)).length <= 1 && parts.every((x) => HUMAN_SIZE.test(x) || !/\d/.test(x)); };
const all = (n, pred, out = []) => { if (n.nodeType !== 3) { if (pred(n)) out.push(n); for (const c of n.childNodes || []) all(c, pred, out); } return out; };
function violations(root, { titleSel = 'chan-api-head' } = {}) {
  const v = [];
  const text = outsideText(root).join(' ');
  const inFold = (n) => { for (let x = n; x; x = x.parentNode) if (x.dataset && x.dataset.fold === 'tech') return true; return false; };
  if (TELLS.url.test(text)) v.push('url');
  if (TELLS.sha.test(text)) v.push('sha');
  if (TELLS.bytes.test(outsideText(root, [], { chips: false }).join(' ')) || all(root, (n) => n.dataset && n.dataset.chip === 'size' && !n.hidden && !inFold(n)).some((c) => !sizeChipOk(c.textContent))) v.push('bytes');
  if (TELLS.mime.test(text)) v.push('mime');
  if ((text.match(TELLS.rawId) || []).some((tok) => /\d/.test(tok))) v.push('raw-id');
  if (TELLS.sentence.test(text)) v.push('sentence');
  if (all(root, (n) => cls(n).includes('chan-api-chip') || cls(n).includes('ut-api-chip')).some((c) => /—/.test(c.textContent))) v.push('chip-sentence');
  if (all(root, (n) => n.tagName === 'BUTTON' && !inFold(n)).some((b) => TELLS.button.test(b.textContent))) v.push('button-raw');
  const heads = all(root, (n) => cls(n).includes(titleSel));
  if (heads.some((h) => h.textContent.length > TITLE_MAX)) v.push('title-long');
  return v;
}

// ── ① THE RENDERERS (grep-derived) ──
console.log('① the decision-card renderers in src/lib');
const RENDERED = {
  'src/lib/channel-api-card-view.js': 'the raw-API proposal card — rendered in ② (chat, Outbox row + card, API access dialog)',
  'src/lib/channel-outbox.js': 'the reply / compose proposal card\'s ATTACHMENT rows — rendered in ④ (name + kind · size; the mime / bytes / sha256 in the fold)',
  'src/lib/chat-renderers.js': 'the chat\'s image card — rendered in ④ (the format word + a human size)',
  'src/lib/user-todos-row.js': 'the For-you row of a raw-API proposal — rendered in ④ (the card\'s title, the policy chip, the call in the fold)',
};
// THE EXCEPTION LIST — cards that still lead with raw strings. EMPTY since lane card-grammar-exceptions (B-17e5): a card
// that cannot be rendered here yet is listed with its reason, and the list is the backlog
const EXCEPTIONS = {};
const STATIC = [['sha', /sha256|bodySha/], ['bytes', /sizeText\(|fmtBytes\(|formatBytes\(/], ['raw-path', /\$\{[\w.]*method\} \$\{[\w.]*(?:path|host)/], ['url', /`https?:\/\/\$\{/]];
const libFiles = fs.readdirSync(path.join(ROOT, 'src/lib')).filter((f) => f.endsWith('.js')).map((f) => `src/lib/${f}`);
const derived = libFiles.filter((f) => { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); return /t\('(?:Approve|Reject|Allow|Deny|Always Allow|Allow once)'\)/.test(s) && /-card|proposal|-prop\b|permission/.test(s); });
const C = require(path.join(ROOT, 'src/channel-api-card.js'));
const tellsOf = (f) => { const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n'); const out = []; lines.forEach((l, i) => { for (const [k, re] of STATIC) if (re.test(l)) out.push(`${k}@${i + 1}`); }); return out; };
console.log(`    derived (${derived.length}): ${derived.map((f) => path.basename(f)).join(', ')}`);
ok(gateOf(Object.keys(RENDERED).every((f) => derived.includes(f))) && derived.length >= 4, 'the derivation finds the rendered cards and the other decision cards', derived);
const unlisted = derived.filter((f) => !RENDERED[f] && !EXCEPTIONS[f] && tellsOf(f).length);
ok(!unlisted.length, 'every decision-card renderer with a raw-string tell is rendered here or listed as an exception', unlisted.map((f) => `${f}: ${tellsOf(f).join(' ')}`));
const stale = Object.keys(EXCEPTIONS).filter((f) => !derived.includes(f) || !tellsOf(f).length);
ok(!stale.length, 'every listed exception still has a tell (a fixed card leaves the list)', stale);
ok(!Object.keys(EXCEPTIONS).length, 'THE EXCEPTION LIST IS EMPTY — every decision-card renderer with a tell is rendered here', Object.keys(EXCEPTIONS));
console.log(`    EXCEPTION LIST: ${Object.keys(EXCEPTIONS).length ? '' : '(empty)'}`);
for (const [f, why] of Object.entries(EXCEPTIONS)) console.log(`      - ${f} — ${why} [${tellsOf(f).join(' ')}]`);
for (const f of Object.keys(RENDERED)) console.log(`      ✓ ${f} — ${RENDERED[f]}${tellsOf(f).length ? ` [static: ${tellsOf(f).join(' ')}]` : ''}`);
for (const f of derived.filter((x) => !RENDERED[x] && !EXCEPTIONS[x])) console.log(`      · ${f} — no static tell (not rendered here)`);

// ── A SMALL FAKE DOM (what the card views touch): elements, text, innerHTML parsed, a small selector engine ──
class Txt { constructor(s) { this.nodeType = 3; this.data = String(s); this.parentNode = null; } get textContent() { return this.data; } remove() { if (this.parentNode) this.parentNode.removeChild(this); } }
const VOID = new Set(['IMG', 'BR', 'INPUT', 'HR', 'META', 'LINK', 'SOURCE', 'WBR']);
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (x) => String(x).replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(/x/i.test(e[1]) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] ?? m));
/** innerHTML → nodes (the markup our renderers build: tags, quoted attributes, entities, void and self-closed tags). */
function parseHtml(html, parent) {
  const stack = [parent];
  for (const m of String(html).matchAll(/<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|[^<]+|</g)) {
    const top = stack[stack.length - 1];
    if (m[0].startsWith('<!--')) continue;
    if (m[1]) { const i = stack.map((e) => e.tagName).lastIndexOf(m[1].toUpperCase()); if (i > 0) stack.length = i; continue; }
    if (!m[2]) { top.appendChild(new Txt(decode(m[0]))); continue; }
    const e = new El(m[2]);
    for (const a of m[3].matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      const k = a[1], v = decode(a[2] ?? a[3] ?? a[4] ?? '');
      if (k === 'class') e.className = v;
      else if (k.startsWith('data-')) e.dataset[k.slice(5).replace(/-([a-z])/g, (_, x) => x.toUpperCase())] = v;
      else if (k === 'hidden' || k === 'open' || k === 'disabled') e[k] = true;
      else { e.setAttribute(k, v); if (['title', 'href', 'src', 'alt', 'type', 'id'].includes(k)) e[k] = v; }
    }
    top.appendChild(e);
    if (!m[4] && !VOID.has(e.tagName)) stack.push(e);
  }
}
/** One compound selector (tag . [attr] [attr="v"] :scope) / a chain with descendant and > — what the renderers query. */
function compound(e, c, scope) {
  if (c === ':scope') return e === scope;
  const m = /^([a-z][\w-]*)?((?:\.[\w-]+|\[[^\]]+\])*)$/i.exec(c);
  if (!m || (m[1] && e.tagName !== m[1].toUpperCase())) return false;
  for (const part of m[2].match(/\.[\w-]+|\[[^\]]+\]/g) || []) {
    if (part[0] === '.') { if (!cls(e).includes(part.slice(1))) return false; continue; }
    const am = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(part);
    const k = am[1], v = k.startsWith('data-') ? e.dataset[k.slice(5).replace(/-([a-z])/g, (_, x) => x.toUpperCase())] : k === 'open' ? (e.open ? '' : null) : e.getAttribute(k);
    if (v === undefined || v === null || (am[2] !== undefined && String(v) !== am[2])) return false;
  }
  return true;
}
function matchSel(e, sel, scope) {
  const toks = String(sel).replace(/\s*>\s*/g, ' > ').trim().split(/\s+/);
  const rec = (n, i) => {
    if (!compound(n, toks[i], scope)) return false;
    if (i === 0) return true;
    if (toks[i - 1] === '>') return !!n.parentNode && n.parentNode.nodeType === 1 && rec(n.parentNode, i - 2);
    for (let a = n.parentNode; a && a.nodeType === 1; a = a.parentNode) if (rec(a, i - 1)) return true;
    return false;
  };
  return rec(e, toks.length - 1);
}
class El {
  constructor(tag) { this.nodeType = 1; this.tagName = tag.toUpperCase(); this.childNodes = []; this.dataset = {}; this.attrs = {}; this.className = ''; this.parentNode = null; this.listeners = {}; this.hidden = false; this.open = false; this.placeholder = ''; this.value = ''; this.type = ''; this.href = ''; this.title = ''; this.id = ''; this.style = { setProperty(k, v) { this[k] = String(v); }, removeProperty(k) { delete this[k]; } }; }
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get isConnected() { return true; }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(''); }
  set textContent(v) { for (const n of this.childNodes) n.parentNode = null; this.childNodes = []; if (v !== '' && v != null) this.appendChild(new Txt(v)); }
  set innerHTML(v) { this.textContent = ''; parseHtml(v, this); }
  get classList() { return { contains: (c) => cls(this).includes(c), add: (...cs) => { for (const c of cs) if (!cls(this).includes(c)) this.className = `${this.className} ${c}`.trim(); }, remove: (...cs) => { this.className = cls(this).filter((x) => x && !cs.includes(x)).join(' '); }, toggle: (c, on) => { const has = cls(this).includes(c); const want = on === undefined ? !has : !!on; if (want && !has) this.className = `${this.className} ${c}`.trim(); if (!want && has) this.className = cls(this).filter((x) => x !== c).join(' '); return want; } }; }
  appendChild(n) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.push(n); return n; }
  append(...ns) { for (const n of ns) this.appendChild(typeof n === 'string' ? new Txt(n) : n); }
  prepend(...ns) { for (const n of ns.reverse()) this.insertBefore(typeof n === 'string' ? new Txt(n) : n, this.childNodes[0] || null); }
  replaceChildren(...ns) { this.textContent = ''; this.append(...ns); }
  insertBefore(n, ref) { if (!ref) return this.appendChild(n); if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.splice(this.childNodes.indexOf(ref), 0, n); return n; }
  removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  replaceWith(n) { const p = this.parentNode; if (!p) return; p.insertBefore(n, this); p.removeChild(this); }
  after(n) { const p = this.parentNode; const i = p.childNodes.indexOf(this); p.insertBefore(n, p.childNodes[i + 1] || null); }
  contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  removeEventListener() {}
  dispatch(type, ev = {}) { const e = { type, target: this, preventDefault() {}, stopPropagation() {}, ...ev }; for (const fn of this.listeners[type] || []) fn(e); }
  click() { this.dispatch('click'); if (typeof this.onclick === 'function') this.onclick({ preventDefault() {}, stopPropagation() {} }); }
  focus() { globalThis.__focused = this; }
  getBoundingClientRect() { return { top: 0, bottom: 20, left: 0, right: 500, width: 500, height: 20 }; }
  matches(sel) { return String(sel).split(',').some((x) => matchSel(this, x.trim(), null)); }
  closest(sel) { for (let e = this; e && e.nodeType === 1; e = e.parentNode) if (e.matches(sel)) return e; return null; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { return all(this, (n) => n !== this && String(sel).split(',').some((x) => matchSel(n, x.trim(), this))); }
}
const body = new El('body');
globalThis.document = { createElement: (tag) => new El(tag), createTextNode: (s) => new Txt(s), getElementById: (id) => all(body, (n) => n.id === id)[0] || null, body, documentElement: new El('html'), head: new El('head'), addEventListener() {}, removeEventListener() {}, querySelector: (q) => body.querySelector(q), querySelectorAll: (q) => body.querySelectorAll(q) };

// ── THE BUNDLE: the REAL card view; utils.js (fetch / toast) and i18n.js (the dictionaries, a switchable language) stubbed ──
const esbuild = require('esbuild');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-card-grammar-'));
const stubs = {
  'utils.js': 'export const fetchJson = (...a) => globalThis.__fetchJson(...a); export const showToast = (...a) => { (globalThis.__toasts ||= []).push(a); };',
  'i18n.js': `import zh from ${JSON.stringify(path.join(ROOT, 'src/lib/i18n-zh.js'))}; import ja from ${JSON.stringify(path.join(ROOT, 'src/lib/i18n-ja.js'))};
    const D = { zh, ja };
    export function resolveLang() { return globalThis.__LANG || 'en'; }
    export function t(str, params) { const d = D[globalThis.__LANG]; let s = (d && d[str]) || str; if (params) s = s.replace(/\\{(\\w+)\\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m)); return s; }`,
};
const out = await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/lib/channel-api-card-view.js')], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
  plugins: [{ name: 'stubs', setup(b) {
    b.onResolve({ filter: /^\.\/(utils|i18n)\.js$/ }, (a) => (a.importer.endsWith('channel-api-card-view.js') ? { path: path.basename(a.path), namespace: 'stub' } : null));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubs[a.path], loader: 'js', resolveDir: ROOT }));
  } }],
});
const bundle = path.join(tmp, 'card-view.cjs');
fs.writeFileSync(bundle, out.outputFiles[0].text);
const V = require(bundle);
const calls = [];
let cards = [];
globalThis.__fetchJson = async (url, opts = {}) => { calls.push({ url, body: opts.body ? JSON.parse(opts.body) : null }); return url === '/api/channels/api' ? { cards } : { ok: true }; };

// ── ② THE RAW-API CARD — three fixtures ──
const DOC = 'DocFixtureAAAAAAAAAA1', BLK = 'BlkFixtureBBBBBBBBBB2', T0 = Date.now();
const base = (o) => ({ status: 'pending', cred: 'lark-1', credLabel: 'Lark · ops', at: T0 - 3600e3, conv: 'agent-1', principal: { kind: 'agent', id: 'agent-1', name: 'Odd jobs' }, host: 'open.feishu.cn', query: [], headers: { 'content-type': 'application/json' }, bodySha: 'ab'.repeat(32), tier: 'write-ask', digest: 'd-1', ...o });
const FX = {
  docxDelete: base({ id: 'api-docx', method: 'DELETE', path: `/open-apis/docx/v1/documents/${DOC}/blocks/${BLK}/children/batch_delete`, body: '{"start_index":0,"end_index":3}', bodyBytes: 31, sensitive: 'delete' }),
  unknown: base({ id: 'api-unknown', method: 'POST', path: '/open-apis/contact/v3/users/ou_fixture1234567890abcdef/x1', body: '{"a":1}', bodyBytes: 7, sensitive: null, offersAlways: true, shape: 'POST open.feishu.cn/open-apis/contact/*/users/*/x1' }),
  gen: base({ id: 'api-gen', method: 'DELETE', path: `/open-apis/docx/v1/documents/${DOC}/blocks/${BLK}/children/batch_delete`, body: '{}', bodyBytes: 2, sensitive: 'delete' }),   // no count in the body ⇒ the GENERATED words
  send: base({ id: 'api-send', method: 'POST', path: '/open-apis/im/v1/messages', query: [['receive_id_type', 'chat_id']], body: '{"receive_id":"oc_fixture","msg_type":"text"}', bodyBytes: 46, sensitive: null, offersAlways: true, shape: 'POST open.feishu.cn/open-apis/im/*/messages', objectName: 'Product room', objectConv: { adapterId: 'lark-1', convId: 'oc_fixture' }, note: 'post the weekly summary' }),
};
// B-fc37: the send, approved, then redirected by the vendor (307) onto a sensitive path the fence did not clear — the
// outcome says so, the target is a fold line, the door is 「重新提交」; once resubmitted the door is gone
const REDIR_TO = 'POST open.feishu.cn/open-apis/drive/v1/permissions/doc_1/members';
FX.redirected = { ...FX.send, id: 'api-redirected', status: 'failed', result: { code: 'api_redirect_unjudged', error: 'the vendor answered 307 …', status: 307, from: 'POST open.feishu.cn/open-apis/im/v1/messages', to: REDIR_TO, why: 'approval', resubmit: true } };
const opened = [];
const app = { openChannel: (a, c) => opened.push([a, c]), ws: { onGlobal() {} } };
const WANT = {
  en: { gen: 'Odd jobs wants to batch-delete document block children “DocFixtu…”', docxDelete: 'Odd jobs wants to delete 3 blocks (1–3) from the document “DocFixtu…”', unknown: 'Odd jobs wants to call the Lark API (POST users)', send: 'Odd jobs wants to send a message in Product room', chip: 'Delete · always asks', fold: 'Technical details',
    alwaysSend: 'Run and never ask again (send a message in Product room)', alwaysUnknown: 'Run and never ask again (call the Lark API)', allowLine: 'Allowed from then on: POST open.feishu.cn/open-apis/im/*/messages' },
  zh: { gen: 'Odd jobs 想批量删除 文档块的子块（DocFixtu…）', docxDelete: 'Odd jobs 想删除文档《DocFixtu…》里的 3 个块（第 1–3 个）', unknown: 'Odd jobs 想调用 Lark API（POST users）', send: 'Odd jobs 想在 Product room 发消息', chip: '删除 · 总是询问', fold: '技术细节',
    alwaysSend: '执行，并以后不再问（在 Product room 发消息）', alwaysUnknown: '执行，并以后不再问（调用 Lark API）', allowLine: zhSays('Allowed from then on: {shape}', { shape: 'POST open.feishu.cn/open-apis/im/*/messages' }) },
};
// lane outbox-window-scroll-filter: the Outbox ROW is «actor · action» — an object known by its id alone is not on it (the card's fold has it)
Object.assign(WANT.en, { docxRow: 'Odd jobs · delete 3 blocks (1–3) from a document', objLine: 'Object id: ' });
Object.assign(WANT.zh, { docxRow: 'Odd jobs · 删除文档里的 3 个块（第 1–3 个）', objLine: '对象 id：' });
Object.assign(WANT.en, { redirected: WANT.en.send, redirOutcome: 'The vendor redirected it — not followed', redirLine: `The vendor redirected it (307) to ${REDIR_TO} — not followed: it would need your approval`, resubmit: 'Resubmit', resubmitted: 'The vendor redirected it — resubmitted as a new card' });
Object.assign(WANT.zh, { redirected: WANT.zh.send, redirOutcome: '服务方把它重定向到了别处 — 未跟随', redirLine: `服务方把它重定向（307）到 ${REDIR_TO} — 未跟随：需要你的批准`, resubmit: '重新提交', resubmitted: '服务方把它重定向到了别处 — 已重新提交为新卡片' });
for (const lang of ['en', 'zh']) {
  globalThis.__LANG = lang === 'en' ? null : lang;
  console.log(`② the raw-API card (${lang})`);
  for (const [k, rec] of Object.entries(FX)) {
    const c = V.renderApiCard(rec, null, { app });
    const head = c.querySelector('.chan-api-head'), tech = c.querySelectorAll('.chan-api-tech');
    ok(gateOf(head) && head.textContent === WANT[lang][k], `${k}: the title = actor + verb + named object — "${head && head.textContent}"`, head && head.textContent);
    ok(!violations(c).length, `${k}: no raw string outside the fold, policy as a chip, title ≤ ${TITLE_MAX}`, { v: violations(c), text: outsideText(c) });
    const fold = tech[0];
    ok(tech.length === 1 && fold.dataset.fold === 'tech' && fold.open === false && fold.childNodes[0].tagName === 'SUMMARY' && gateOf(/https:\/\/open\.feishu\.cn\/open-apis\//.test(fold.textContent)) && gateOf(/sha256 abab/.test(fold.textContent)) && gateOf(/\d+ B/.test(fold.textContent)) && gateOf(fold.textContent.includes('content-type: application/json')) && fold.childNodes[0].textContent === WANT[lang].fold,
      `${k}: ONE collapsed 技术细节 fold holds the method + full URL, the header, the size + sha256, the body`, fold && fold.textContent.slice(0, 300));
  }
  const d = V.renderApiCard(FX.docxDelete, null, { app });
  const chips = d.querySelectorAll('.chan-api-chip').map((x) => x.textContent);
  ok(chips[0] === WANT[lang].chip && !d.querySelector('.chan-api-always'), `the delete's policy is ONE chip "${chips[0]}" (and no always-allow)`, chips);
  ok(V.renderApiCard(FX.docxDelete, null, { app }).querySelector('.chan-api-body').textContent === '{\n  "start_index": 0,\n  "end_index": 3\n}', 'the body is pretty-printed in the fold');
  const s = V.renderApiCard(FX.send, null, { app });
  const link = s.querySelector('.chan-api-obj');
  link.dispatch('click');
  ok(link.tagName === 'A' && gateOf(opened.length) && opened[opened.length - 1][1] === 'oc_fixture', 'a named chat is a link that opens its conversation', opened);
  ok(s.querySelector('.chan-api-note').textContent === '“post the weekly summary”', 'the agent\'s own --why is a quoted line under the title');
  // the always-allow button: the plain phrase; the shape it grants is the fold's line
  const u = V.renderApiCard(FX.unknown, null, { app });
  ok(s.querySelector('.chan-api-always').textContent === WANT[lang].alwaysSend && u.querySelector('.chan-api-always').textContent === WANT[lang].alwaysUnknown, `the always-allow button says the plain phrase — "${s.querySelector('.chan-api-always').textContent}" / "${u.querySelector('.chan-api-always').textContent}"`);
  ok(s.querySelector('.chan-api-allowline').textContent === WANT[lang].allowLine && s.querySelector('.chan-api-allowline').parentNode.dataset.fold === 'tech' && !d.querySelector('.chan-api-allowline'), 'the shape it will allow is a line inside the 技术细节 fold (none on a card that offers no always-allow)');
  const btns = [d, s, u].flatMap((c) => c.querySelectorAll('.mounts-btn'));
  ok(btns.length >= 7 && verdictOf(btns.every((b) => !TELLS.button.test(b.textContent))), `no button label carries a URL / method + path (${btns.length} buttons)`, btns.map((b) => b.textContent));
  ok(V.renderApiCard(FX.docxDelete, null, { app }).querySelector('.chan-api-objid').textContent === 'DocFixtu…', 'an unnamed document is its id in an 8-char chip');
  // B-fc37: a card the vendor redirected — the outcome by name, where it pointed INSIDE the fold, 「重新提交」 the one door
  const rd = V.renderApiCard(FX.redirected, null, { app });
  const rline = rd.querySelector('.chan-api-redirectline'), rbtn = rd.querySelectorAll('.mounts-btn');
  ok(rd.querySelector('.chan-api-outcome').textContent === WANT[lang].redirOutcome && gateOf(rline) && rline.textContent === WANT[lang].redirLine && rline.parentNode.dataset.fold === 'tech', `a redirected card: the outcome "${WANT[lang].redirOutcome}", where the vendor pointed + why as a 技术细节 line`, { out: rd.querySelector('.chan-api-outcome').textContent, line: rline && rline.textContent });
  ok(rbtn.length === 1 && rbtn[0].textContent === WANT[lang].resubmit && gateOf(/chan-api-resubmit/.test(rbtn[0].className)) && !TELLS.button.test(rbtn[0].textContent) && !rd.querySelector('.chan-api-approve'), `its one door is the button "${WANT[lang].resubmit}" (no Approve / Reject on a decided card)`, rbtn.map((b) => b.textContent));
  const n0 = calls.length;
  rbtn[0].dispatch('click');
  await new Promise((r) => setTimeout(r, 0));
  ok(verdictOf(calls.slice(n0).some((c) => c.url === '/api/channels/api/proposals/api-redirected/resubmit' && c.body && c.body.shown === 'd-1')), 'pressing it posts the card\'s digest to …/resubmit (a NEW card is filed; nothing runs)', calls.slice(n0));
  const done = V.renderApiCard({ ...FX.redirected, resubmittedAs: 'api-next' }, null, { app });
  ok(done.querySelector('.chan-api-outcome').textContent === WANT[lang].resubmitted && !done.querySelector('.chan-api-resubmit'), 'once resubmitted: the outcome says so and the door is gone', done.querySelector('.chan-api-outcome').textContent);
  // actions: Approve needs no reason; Reject asks in a popover
  calls.length = 0;
  const a = V.renderApiCard(FX.send, null, { app });
  ok(!a.querySelector('.chan-api-why') && !a.querySelector('.chan-api-reject-pop'), 'no reason box until Reject is pressed');
  a.querySelector('.chan-api-approve').click();
  await new Promise((r) => setTimeout(r, 0));
  ok(verdictOf(calls.some((x) => x.url === '/api/channels/api/proposals/api-send/approve' && x.body.shown === 'd-1' && !('reason' in x.body))), 'Approve: the frozen digest, no reason', calls);
  a.querySelector('.chan-api-reject').click();
  const pop = a.querySelector('.chan-api-reject-pop');
  ok(!!pop && !!pop.querySelector('.chan-api-why') && globalThis.__focused === pop.querySelector('.chan-api-why') && !calls.some((x) => /reject$/.test(x.url)), 'Reject opens the reason popover (focused) and sends nothing yet');
  pop.querySelector('.chan-api-why').value = 'wrong room';
  pop.querySelector('.chan-api-reject-go').click();
  await new Promise((r) => setTimeout(r, 0));
  ok(gateOf(calls.some((x) => x.url === '/api/channels/api/proposals/api-send/reject' && x.body.reason === 'wrong room')) && !a.querySelector('.chan-api-reject-pop'), 'the popover\'s Reject sends the reason and closes', calls);
  // the Outbox: row = «actor · action» + chip + outcome; the expanded card never repeats the title (lane outbox-window-scroll-filter: the
  // row never carries the object's id — the card's 技术细节 fold does)
  cards = [FX.docxDelete, FX.unknown, FX.send];
  const sec = V.apiOutboxSection(app);
  await new Promise((r) => setTimeout(r, 0));
  const rows = sec.el.querySelectorAll('.chan-api-orow');
  const r0 = rows[0];
  ok(rows.length === 3 && r0.querySelector('.chan-api-orow-head').textContent === WANT[lang].docxRow && !/DocFixtu/.test(r0.textContent) && r0.querySelector('.chan-api-orow-chip').textContent === WANT[lang].chip && !r0.querySelector('.chan-api-orow-chip').hidden && verdictOf(/23/.test(r0.querySelector('.chan-api-orow-out').textContent)), 'the Outbox row: «actor · action» (no id) + the policy chip + 等你决定 · 23 h', rows.map((r) => r.textContent));
  ok(verdictOf(rows[2].querySelector('.chan-api-orow-chip').hidden), 'a non-sensitive row draws no chip');
  const objl = sec.el.querySelector('.chan-api-card .chan-api-objline');
  ok(gateOf(objl) && objl.parentNode.dataset.fold === 'tech' && objl.textContent === `${WANT[lang].objLine}${DOC}`, 'the object\'s whole id is a line of the opened card\'s 技术细节 fold', objl && objl.textContent);
  const open = sec.el.querySelectorAll('.chan-api-card');
  ok(open.length === 3 && gateOf(open.every((c) => !c.querySelector('.chan-api-head') && !c.querySelector('.chan-api-outcome') && !c.querySelector('.chan-api-chip-warn'))) && gateOf(rows.every((r) => r.classList.contains('chan-orow-open'))) && gateOf(open.every((c) => !violations(c).length)) && verdictOf(rows.every((r) => !violations(r, { titleSel: 'chan-api-orow-head' }).length)), 'the expanded cards repeat neither the title nor the row\'s chip / outcome, and rows + cards pass the grammar', open.map((c) => violations(c)));
  sec.stop();
}

// ── ②b B-c507 (the owner's report on 2.369.429: «Shift+Enter does not make a new line but sends» — a sent refusal cannot be
// taken back): A REFUSAL'S REASON BOX HOLDS LINES. reasonBox (channel-api-card-view.js) is the ONE box of the API card and of the
// Outbox's two: a text area; ONLY a plain Enter sends; Shift+Enter is the text area's own new line (not prevented, nothing sent);
// an Enter the input method owns (its composing flag, its key code 229) and the Enter in a composition's end burst send nothing;
// a chord sends nothing; the reason goes with its new lines; its bound is the receipt's (what the agent reads whole), said when
// met; a redraw while it waits keeps the open box. Each leg RED on its own changed copy of the view (the old one-line handler
// first: the owner's road). Real keys in real Chrome: test-voice-follow-chrome (B-c507) ──
console.log('②b the refusal\'s reason box (B-c507)');
const VIEW_SRC = fs.readFileSync(path.join(ROOT, 'src/lib/channel-api-card-view.js'), 'utf8');
const viewOf = async (src, name) => {
  const r = await esbuild.build({
    stdin: { contents: src, resolveDir: path.join(ROOT, 'src/lib'), sourcefile: 'channel-api-card-view.js', loader: 'js' }, bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
    plugins: [{ name: 'stubs', setup(b) {
      b.onResolve({ filter: /^\.\/(utils|i18n)\.js$/ }, (a) => (/channel-api-card-view\.js$|<stdin>$/.test(a.importer) ? { path: path.basename(a.path), namespace: 'stub' } : null));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubs[a.path], loader: 'js', resolveDir: ROOT }));
    } }],
  });
  const f = path.join(tmp, `card-view-${name}.cjs`);
  fs.writeFileSync(f, r.outputFiles[0].text);
  return require(f);
};
const tick = () => new Promise((r) => setTimeout(r, 0));
const reasonFacts = async (VV) => {
  globalThis.__LANG = null;
  calls.length = 0;
  const o = {};
  const c = VV.renderApiCard(FX.send, null, { app });
  c.querySelector('.chan-api-reject').click();
  const f = c.querySelector('.chan-api-reject-pop .chan-api-why');
  if (!f) return { none: true };
  const bound = c.querySelector('.chan-api-reject-pop .chan-reason-bound');
  const sent = () => calls.filter((x) => x.url === '/api/channels/api/proposals/api-send/reject').map((x) => x.body.reason);
  const key = (ev) => { let prevented = false; f.dispatch('keydown', { key: 'Enter', keyCode: 13, isComposing: false, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, preventDefault() { prevented = true; }, ...ev }); return prevented; };
  o.tag = f.tagName; o.max = f.maxLength; o.boundHidden = !bound || bound.hidden;
  f.value = 'x'.repeat(400); f.dispatch('input');
  o.boundAt = bound && !bound.hidden ? bound.textContent : null;
  f.value = 'line one'; f.dispatch('input');
  o.boundBelow = !bound || bound.hidden;
  o.shiftPrevented = key({ shiftKey: true }); await tick(); o.shiftSent = sent().length; o.openAfterShift = !!c.querySelector('.chan-api-reject-pop');
  o.composingPrevented = key({ isComposing: true }); o.k229Prevented = key({ keyCode: 229 }); await tick(); o.composingSent = sent().length;
  f.dispatch('compositionend'); o.burstPrevented = key({}); await tick(); o.burstSent = sent().length;
  o.chordPrevented = [key({ ctrlKey: true }), key({ metaKey: true }), key({ altKey: true })].some(Boolean); await tick(); o.chordSent = sent().length;
  // a redraw while it waits (a drawn word changed, still pending) keeps the card — and the box with what was typed
  const kept = VV.renderApiCard({ ...FX.send, body: '{"receive_id":"oc_fixture","msg_type":"text","n":2}', bodyBytes: 52 }, c, { app });
  o.kept = kept === c && c.querySelector('.chan-api-reject-pop .chan-api-why') === f;
  f.value = 'line one\nline two\nline three';
  o.enterPrevented = key({}); await tick();
  o.sent = sent();
  return o;
};
const R = await reasonFacts(V);
ok(R.tag === 'TEXTAREA', 'B-c507: the API card\'s reason box is a TEXT AREA (it can hold a line)', R);
ok(R.max === 400 && R.boundHidden === true && R.boundAt === 'At most 400 characters' && R.boundBelow === true, 'B-c507: its bound is the receipt\'s (400 on both roads, 主开发 r7611: what the agent reads whole) — unsaid below it, said when met', R);
ok(R.shiftPrevented === false && R.shiftSent === 0 && R.openAfterShift === true, 'B-c507: Shift+Enter is the text area\'s own new line (not prevented) and sends NOTHING', R);
ok(R.composingPrevented === false && R.k229Prevented === false && R.composingSent === 0, 'B-c507: an Enter the input method owns (composing flag; key code 229) sends nothing', R);
ok(R.burstPrevented === true && R.burstSent === 0, 'B-c507: the Enter in a composition\'s end burst (the owner\'s Chrome: a plain keydown) sends nothing, and makes no line', R);
ok(R.chordPrevented === false && R.chordSent === 0, 'B-c507: Ctrl / Cmd / Alt + Enter send nothing (only a plain Enter sends)', R);
ok(R.kept === true, 'B-c507: a redraw while the proposal still waits keeps the card and its open box (what was typed is never dropped)', R);
ok(R.enterPrevented === true && R.sent.length === 1 && R.sent[0] === 'line one\nline two\nline three', 'B-c507: a plain Enter sends ONCE, the reason with its new lines as typed', R);
const cut = (src, a, b) => { if (src.split(a).length !== 2) return null; return src.replace(a, b); };
const REASON_REDS = [
  ['the old one-line handler (Enter in any spelling sends — the owner\'s road)', (s) => cut(s, "    if (!enterSubmits(e)) return;   // not Enter, or the input method's own\n    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;   // Shift+Enter: the text area's new line; no chord sends\n    e.preventDefault();\n    if (guard.enter(e) === 'send') send();", "    if (enterSubmits(e)) { e.preventDefault(); send(); }"), (r) => r.shiftSent > 0],
  ['no input-method guard (any Enter key)', (s) => cut(s, "    if (!enterSubmits(e)) return;   // not Enter, or the input method's own\n", "    if (e.key !== 'Enter') return;\n"), (r) => r.composingSent > 0],
  ['no composition end burst', (s) => cut(s, "  field.addEventListener('compositionend', () => guard.compositionend());\n", ''), (r) => r.burstSent > 0],
  ['Enter never sends', (s) => cut(s, "    if (guard.enter(e) === 'send') send();", '    guard.enter(e);'), (r) => r.sent.length === 0],
  ['a redraw drops the open box', (s) => cut(s, "  if (prev && prev._actionable && m.actionable && prev.querySelector('.chan-api-reject-pop')) return prev;\n", ''), (r) => r.kept === false],
  ['no bound', (s) => cut(s, '  if (max > 0) field.maxLength = max;\n', ''), (r) => r.max !== 400],
];
for (const [i, [label, apply, isRed]] of REASON_REDS.entries()) {
  const src = apply(VIEW_SRC);
  if (!src) { ok(false, `B-c507 RED «${label}»: its anchor is gone in src/lib/channel-api-card-view.js`); continue; }
  const r = await reasonFacts(await viewOf(src, `c507-${i}`));
  ok(isRed(r), `B-c507 RED «${label}» ⇒ its leg reads red`, r);
}
globalThis.__LANG = null;

// ── ③ RED CONTROLS ──
console.log('③ RED controls');
const mk = (tag, cl, kids = [], extra = {}) => { const e = new El(tag); e.className = cl; for (const k of kids) e.append(k); Object.assign(e, extra); return e; };
// the .263 card, word for word as its renderer drew it (title / outcome / request + header / open body fold / sensitive sentence / reason box)
const OLD = mk('div', 'chan-api-card', [
  mk('div', 'chan-api-head', [`Odd jobs 想调用 Lark · ops · DELETE /open-apis/docx/v1/documents/${DOC}/blocks/${BLK}/children/batch_delete`]),
  mk('div', 'chan-api-outcome', ['等你决定 · 23 小时后过期']),
  mk('div', 'chan-api-req', [mk('code', '', [`DELETE open.feishu.cn/open-apis/docx/v1/documents/${DOC}/blocks/${BLK}/children/batch_delete`]), mk('div', 'chan-api-hdr', ['content-type: application/json'])]),
  mk('details', 'chan-api-body', [mk('summary', '', ['请求体 · 38 B · sha256 5144aa00bb11cc22']), mk('pre', '', ['{"start_index":0,"end_index":3}'])], { open: true }),
  mk('div', 'chan-api-sensitive', ['敏感操作 —— 总是会问你（delete）']),
  mk('div', 'chan-api-actions', [mk('input', 'chan-api-why', [], { placeholder: zhSays('Why (the agent reads it)') })]),
]);
const vOld = violations(OLD);
ok(verdictOf(['url', 'sha', 'bytes', 'raw-id', 'sentence', 'title-long'].every((k) => vOld.includes(k))), `CONTROL: the .263 API card fails the grammar (${vOld.join(', ')})`, vOld);
const stripped = V.renderApiCard(FX.docxDelete, null, { app });
delete stripped.querySelector('.chan-api-tech').dataset.fold;
const r1 = mk('div', 'chan-api-card', [mk('div', 'chan-api-actions', [mk('button', 'mounts-btn chan-api-always', ['执行，并始终允许 POST open.feishu.cn/open-apis/im/*/messages'])])]);
ok(gateOf(violations(r1).includes('button-raw')) && verdictOf(TELLS.button.test('Run and always allow POST slack.com/api/chat.postMessage')), 'CONTROL: the r1 always-allow label (the raw shape on the button) fails the button leg', violations(r1));
const vS = violations(stripped);
ok(gateOf(vS.includes('url')) && gateOf(vS.includes('sha')) && verdictOf(vS.includes('bytes')), `CONTROL: the real card with its fold mark stripped fails it (${vS.join(', ')})`, vS);

// ── ④ THE THREE CARDS THAT WERE THE EXCEPTION LIST — the REAL modules in one bundle (the real i18n, a language per copy) ──
console.log('④ the attachment rows, the chat image card, the For-you API row (real modules)');
const saved = {};
const def = (k, v) => { saved[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); };
const noop = () => {};
const store = new Map();
class NoObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
for (const [k, v] of Object.entries({ window: globalThis, localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }, navigator: { language: 'en', userAgent: 'node' },
  addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop }), requestAnimationFrame: (fn) => setTimeout(fn, 0), cancelAnimationFrame: noop,
  getComputedStyle: () => ({ getPropertyValue: () => '' }), innerWidth: 1280, innerHeight: 800, location: { origin: 'http://test', href: 'http://test/', hostname: 'test', protocol: 'http:', pathname: '/' },
  MutationObserver: NoObserver, ResizeObserver: NoObserver, IntersectionObserver: NoObserver, fetch: async () => ({ ok: true, json: async () => ({}) }) })) def(k, v);
const CARD_FILES = { outbox: 'src/lib/channel-outbox.js', chat: 'src/lib/chat-renderers.js', row: 'src/lib/user-todos-row.js', actions: 'src/lib/user-todos-actions.js' };
/** One bundle of the three renderers + the For-you words; `patch` = {file: [from, to]} (a mutant copy for ⑤). */
async function cardBundle(tag, patch = {}) {
  const r = await esbuild.build({
    stdin: { contents: `export { renderProposalCard } from './${CARD_FILES.outbox}'; export { imageMediaHtml } from './${CARD_FILES.chat}'; export { renderRow, patchRow, runFactsHtml, apiMoreHtml } from './${CARD_FILES.row}'; export { inboxModel } from './${CARD_FILES.actions}'; export { renderApiCard } from './src/lib/channel-api-card-view.js'; export { forYouOf } from './src/channel-api-card.js';`, resolveDir: ROOT, loader: 'js' },
    bundle: true, format: 'cjs', platform: 'node', target: 'es2022', write: false, logLevel: 'silent', loader: { '.css': 'text' },
    plugins: [{ name: 'card-stubs', setup(b) {
      b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' }));
      for (const [file, [from, to]] of Object.entries(patch)) b.onLoad({ filter: new RegExp(`${file.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}$`) }, (a) => { const src = fs.readFileSync(a.path, 'utf8'); if (!src.includes(from)) throw new Error(`mutant anchor gone in ${file}`); return { contents: src.replace(from, to), loader: 'js' }; });
    } }],
  });
  const out = {};
  for (const lang of ['en', 'zh']) {   // the real i18n reads the device's language once, at load: one module copy per language
    const file = path.join(tmp, `cards-${tag}-${lang}.cjs`);
    fs.writeFileSync(file, r.outputFiles[0].text);
    store.set('vibespace.lang', lang);
    out[lang] = require(file);
  }
  return out;
}
let B = null, bundleErr = null;
try { B = await cardBundle('real'); } catch (e) { bundleErr = e; }
ok(!!B && typeof B.en.renderProposalCard === 'function' && typeof B.zh.renderRow === 'function', 'the real Outbox card, chat renderer and For-you row bundle and load over the fake DOM (en + zh)', bundleErr && String(bundleErr.stack || bundleErr).slice(0, 600));
const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
const todos = new UserTodoManager({ dataDir: tmp, expirySweepMs: 0 });
const outboxApp = { openChannel() {}, openChannelOutbox() {} };
const FILES = [
  { n: 0, name: 'shot.png', bytes: 2048, mime: 'image/png', sha256: 'b'.repeat(64), kind: 'image' },
  { n: 1, name: 'q3.pdf', bytes: 14336, mime: 'application/pdf', sha256: 'c'.repeat(64), kind: 'file' },
  { n: 2, name: 'plan.docx', bytes: 1258291, mime: 'application/zip', sha256: 'd'.repeat(64), kind: 'file' },
  { n: 3, name: 'evil.png', bytes: 120, mime: 'text/html', sha256: 'e'.repeat(64), kind: 'file' },
];
const PROP = { id: 'p-cg1', adapterId: 'lark-1', adapterLabel: 'Lark', convId: 'oc_1', key: 'lark-1/oc_1', state: 'awaiting-approval', text: 'the quarter, attached', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, attachments: FILES, canDecide: true, sendAs: 'user' };
const ROWWANT = {
  en: { meta: ['Image · 2 KB', 'PDF · 14 KB', 'Document · 1.2 MB', 'Web page · 120 B'], mismatch: 'named .png, but its bytes are HTML', unknownImage: 'Image · 2.9 MB', plan: 'Delete · always asks Lark · ops · expires 24 h after it was asked' },
  zh: { meta: ['图片 · 2 KB', 'PDF · 14 KB', '文档 · 1.2 MB', '网页 · 120 B'], mismatch: '名为 .png，但它的内容是 HTML', unknownImage: '图片 · 2.9 MB', plan: '删除 · 总是询问 Lark · ops · 提出 24 小时后过期' },
};
const outboxBox = (M) => M.renderProposalCard(outboxApp, PROP).querySelector('.chan-prop-files');
const mediaCard = (M, o) => { const d = new El('div'); d.innerHTML = M.imageMediaHtml(o); return d; };
const MEDIA = { path: '/home/u/shots/a b.png', mediaType: 'image/png', bytes: 12345 };
const fyItem = (rec) => todos.add(`channels-${rec.id}`, { ...C.forYouOf(rec), origin: 'channels' });
const fyRow = (M, item, resolved = false) => M.renderRow({ item, resolved }, M.inboxModel({ ws: { onGlobal() {}, on() {} } }).rowCtx);
const docOrder = (root, a, b) => { const list = all(root, () => true); return list.indexOf(a) >= 0 && list.indexOf(a) < list.indexOf(b); };
// device-update unit 3 (round 396 S5): «Try once more» PRESSED FROM THE PAGE — the model's ONE declared-buttons door posts the machine's
// press door (POST /api/hosts/:id/agent-update); a refusal is said on THAT item's own line (the row context the row draws it from) in its
// sentence, in the page's language; an answer outside the list says «could not be tried»; a try that started clears the line.
// RED: a bundle without the line's write.
if (B) {
  const upd = todos.add('machines', { origin: 'machines', itemKey: 'agent-update:host-dial-P1', text: "P1's agent could not update to 9.9.9 yet", detail: 'Tried 3 times.', action: { type: 'agent-update-failed', hostId: 'host-dial-P1' }, by: 'agent', sessionName: 'Machines' });
  const pressLeg = async (M, answers) => {
    const posts = [], said = [], keep = globalThis.fetch;
    let k = 0;
    // the page reads its list first (GET /api/user-todos — the kit's first reading, blscr2234n: that read took the first answer): the list
    // answers with the item; only the press door's posts take the answers, in order
    globalThis.fetch = async (url, opts = {}) => {
      const u = String(url);
      if (!/\/agent-update$/.test(u)) return { ok: true, status: 200, json: async () => ({ todos: { open: [upd], resolved: [] } }) };
      posts.push(`${opts.method || 'GET'} ${u}`); const body = answers[Math.min(k++, answers.length - 1)]; return { ok: body.ok === true, status: body.ok ? 202 : 409, json: async () => body };
    };
    try {
      const model = M.inboxModel({ ws: { onGlobal() {}, on() {} } });
      await new Promise((res) => setTimeout(res, 20));   // the list's read lands before the first press (a fact of the page: it reads, then is pressed)
      for (let i = 0; i < answers.length; i++) { const r = await model.runAction(upd, 'retry'); said.push([r, model.rowCtx.movedOf(upd.id) ? model.rowCtx.movedWords(upd.id) : '']); }
    } finally { globalThis.fetch = keep; }
    return { posts, said };
  };
  const ANS = [{ ok: false, code: 'in-use' }, { ok: false, code: 'a-word-of-its-own' }, { ok: false, code: 'not-connected' }, { ok: true, code: 'started' }];
  const PW = { en: ['In use — try again once the machine is free', 'The update could not be tried', 'The machine is not connected — try again once it connects'], zh: ['正在使用中，等空了再试', '这次没能试成更新', zhSays('The machine is not connected — try again once it connects')] };
  for (const lang of ['en', 'zh']) {
    const g = await pressLeg(B[lang], ANS), w = PW[lang];
    ok(g.posts.length === 4 && g.posts.every((p) => p === 'POST /api/hosts/host-dial-P1/agent-update') && g.said[0][0] === false && g.said[0][1] === w[0] && g.said[1][1] === w[1] && g.said[2][1] === w[2] && g.said[3][0] === true && verdictOf(g.said[3][1] === ''),
      `(${lang}) «Try once more» from the page: each press posts the machine's door; «in use», an answer outside the list and «not connected» are said on that item's own line in their sentences; a try that started clears it`, g);
  }
  let RB = null; try { RB = await cardBundle('nopress', { 'src/lib/user-todos-actions.js': ["        pressSaid.set(rec.id, { code: (r && typeof r.code === 'string' && r.code) || 'failed', sig: wordsSig(byId(rec.id) || rec) }); ", '        '] }); } catch (e) { RB = null; }
  const rg = RB ? await pressLeg(RB.en, ANS.slice(0, 1)) : null;
  ok(!!rg && rg.said[0][0] === false && rg.said[0][1] === '', 'RED (a bundle without the line\'s write): the refusal is said nowhere — the leg above would go red', rg);
}
if (B) for (const lang of ['en', 'zh']) {
  const M = B[lang], W8 = ROWWANT[lang], TW = WANT[lang];
  console.log(`  (${lang})`);
  // (1) the Outbox proposal's attachment rows
  const box = outboxBox(M);
  const metas = box.querySelectorAll('.chan-prop-file-meta');
  ok(metas.map((x) => x.textContent).join('|') === W8.meta.join('|') && verdictOf(metas.every((x) => x.dataset.chip === 'size')), `outbox: each attachment row names its kind + a human size in a size chip — ${metas.map((x) => `「${x.textContent}」`).join(' ')}`, metas.map((x) => x.textContent));
  ok(!violations(box).length, 'outbox: no sha256 / mime / raw byte count / URL outside the fold (the rows, the chips, the note)', { v: violations(box), text: outsideText(box) });
  const chips = box.querySelectorAll('.chan-prop-file-chip').map((x) => x.textContent);
  ok(chips.length === 1 && chips[0] === W8.mismatch, `outbox: the name / type mismatch chip names the FORMAT, never the mime literal — "${chips[0]}"`, chips);
  const bf = box.querySelectorAll('[data-fold="tech"]');
  const want = FILES.every((a) => bf[0] && bf[0].textContent.includes(`${a.name} · ${a.mime} · ${a.bytes} B · sha256 ${a.sha256}`));
  ok(bf.length === 1 && bf[0].tagName === 'DETAILS' && !bf[0].open && bf[0].firstChild.tagName === 'SUMMARY' && bf[0].firstChild.textContent === TW.fold && verdictOf(want), 'outbox: ONE collapsed 技术细节 fold holds every file\'s type, exact bytes and whole sha256', bf[0] && bf[0].textContent.slice(0, 300));
  const gone = M.renderProposalCard(outboxApp, { ...PROP, id: 'p-cg2', state: 'sent', attachmentsGoneAt: 1 }).querySelector('.chan-prop-files');
  ok(!violations(gone).length && gone.querySelectorAll('[data-fold="tech"]').length === 1, 'outbox: a card whose files are gone keeps the names + kinds, the checksums in the fold', violations(gone));
  // (2) the chat's image card
  const mc = mediaCard(M, MEDIA), meta = mc.querySelector('.chat-media-meta');
  ok(gateOf(meta) && meta.textContent === 'PNG · 12 KB' && meta.dataset.chip === 'size' && !violations(mc).length, `chat: the image card says its format + a human size — "${meta && meta.textContent}", no mime literal`, { meta: meta && meta.textContent, v: violations(mc) });
  const odd = mediaCard(M, { path: '/x/p.ppm', mediaType: 'image/x-portable-pixmap', bytes: 3e6 }).querySelector('.chat-media-meta');
  const bare = mediaCard(M, { mediaType: 'image/gif', bytes: 2048 }), pasted = mediaCard(M, { dataUrl: 'data:image/png;base64,AAAA', mediaType: 'image/png', name: 'Image' });
  ok(odd.textContent === W8.unknownImage && bare.textContent === 'GIF · 2 KB' && bare.querySelector('.chat-tool-image-chip').dataset.chip === 'size' && pasted.querySelector('.chat-media-meta').textContent === 'PNG' && verdictOf([bare, pasted].every((x) => !violations(x).length)),
    `chat: a format with no common name is "${odd.textContent}"; the chip with no picture "${bare.textContent}"; a pasted picture "PNG"`, [odd.textContent, bare.textContent]);
  // (3) the For-you row of a raw-API proposal — filed through the REAL store, worded by the REAL wordsOf
  for (const k of ['docxDelete', 'unknown', 'send']) {
    const item = fyItem(FX[k]), row = fyRow(M, item);
    const text = row.querySelector('.ut-text'), fold = row.querySelectorAll('[data-fold="tech"]'), approve = row.querySelector('.ut-proposal-approve');
    ok(gateOf(text) && text.textContent === TW[k], `For you · ${k}: the row says the CARD's title — "${text && text.textContent}"`, text && text.textContent);
    ok(!violations(row, { titleSel: 'ut-text' }).length, `For you · ${k}: no URL / sha / raw id / byte count outside the fold (title ≤ ${TITLE_MAX})`, { v: violations(row, { titleSel: 'ut-text' }), text: outsideText(row) });
    ok(fold.length === 1 && fold[0].tagName === 'DETAILS' && !fold[0].open && fold[0].firstChild.textContent === TW.fold && gateOf(fold[0].textContent.includes(`https://${FX[k].host}${FX[k].path}`)) && gateOf(fold[0].textContent.includes(`sha256 ${'ab'.repeat(32)}`)) && gateOf(/\d+ B/.test(fold[0].textContent)) && gateOf(approve) && verdictOf(docOrder(row, fold[0], approve)),
      `For you · ${k}: ONE collapsed 技术细节 fold ABOVE Approve holds the method + full URL, the body size + sha256`, fold[0] && fold[0].textContent.slice(0, 240));
    if (k === 'docxDelete') ok(gateOf(row.querySelector('.ut-api-chip')) && row.querySelector('.ut-api-chip').textContent === TW.chip && row.querySelector('.ut-proposal-plan').textContent === W8.plan, `For you · the policy is a chip on the plan line — "${row.querySelector('.ut-proposal-plan').textContent}"`, row.querySelector('.ut-proposal-plan') && row.querySelector('.ut-proposal-plan').textContent);
    if (k === 'send') ok(!row.querySelector('.ut-api-chip') && !TELLS.url.test(item.text) && item.text === WANT.en.send, `For you · a non-sensitive call draws no chip; the agent's own English item text is the title too ("${item.text}")`, item.text);
  }
  const done = fyItem({ ...FX.send, id: 'api-send-done' });
  const doneRow = fyRow(M, { ...done, status: 'done', resolvedBy: 'channel-api', resolvedFact: C.resolvedFactOf({ ...FX.send, status: 'rejected', decidedBy: 'user' }), resolvedAt: T0 }, true);
  ok(!violations(doneRow, { titleSel: 'ut-text' }).length && doneRow.querySelector('.ut-text').textContent === TW.send, 'For you · a resolved row keeps the title and nothing raw', { v: violations(doneRow, { titleSel: 'ut-text' }), text: outsideText(doneRow) });
}

// ── ⑤ RED CONTROLS for the three ──
console.log('⑤ RED controls (planted raw strings, the folds unmarked, the .270 words)');
if (B) {
  const M = B.en;
  const SUBJECTS = { outbox: () => outboxBox(M), chat: () => mediaCard(M, MEDIA), 'For you': () => fyRow(M, fyItem(FX.docxDelete)) };
  const PLANTS = [['sha', 'e3b0c44298fc1c149afbf4c8996fb924'], ['mime', 'application/pdf'], ['raw-id', 'ou_fixture1234567890abcdef'], ['bytes', '14336 B']];
  for (const [name, mk] of Object.entries(SUBJECTS)) {
    const caught = PLANTS.filter(([tell, raw]) => { const root = mk(); const host = all(root, (n) => n !== root && !n.hidden && !(n.dataset && n.dataset.fold) && n.tagName !== 'BUTTON' && n.tagName !== 'SUMMARY')[0] || root; host.appendChild(new Txt(` ${raw}`)); return violations(root, { titleSel: 'ut-text' }).includes(tell); }).map(([tell]) => tell);
    ok(caught.length === PLANTS.length, `CONTROL ${name}: a raw sha / mime / id / byte count PLANTED outside the fold is RED by name (${caught.join(', ')})`, caught);
    const chipRoot = mk(), chip = all(chipRoot, (n) => n.dataset && n.dataset.chip === 'size')[0];
    if (chip) { chip.textContent = `${chip.textContent} · 14336 B`; ok(verdictOf(violations(chipRoot).includes('bytes')), `CONTROL ${name}: a raw byte count INSIDE a size chip is still RED`, violations(chipRoot)); }
  }
  for (const [name, mk, tells] of [['outbox', () => outboxBox(M), ['sha', 'mime', 'bytes']], ['For you', () => fyRow(M, fyItem(FX.docxDelete)), ['url', 'sha']]]) {
    const root = mk(); for (const fd of root.querySelectorAll('[data-fold="tech"]')) delete fd.dataset.fold;
    const v = violations(root, { titleSel: 'ut-text' });
    ok(verdictOf(tells.every((x) => v.includes(x))), `CONTROL ${name}: the fold with its mark stripped is RED (${v.join(', ')})`, v);
  }
  // the .270 words: the old attachment meta + the old image meta (a mutant bundle of the real modules), the old For-you item
  const OLD_META = "const meta = el('span', 'chan-prop-file-meta', `${kindWord(a)} · ${P.attachmentSize(a.bytes)}`);";
  const OLD_MEDIA = "const meta = [imageFormatWord(mediaType), bytes > 0 ? fmtBytes(bytes) : ''].filter(Boolean).join(' · ');";
  let MB = null, mErr = null;
  try { MB = await cardBundle('m270', { [CARD_FILES.outbox]: [OLD_META, "const meta = el('span', 'chan-prop-file-meta', `${P.attachmentSize(a.bytes)} · ${a.mime} · sha256 ${String(a.sha256).slice(0, 12)}…`);"], [CARD_FILES.chat]: [OLD_MEDIA, "const meta = [mediaType, bytes > 0 ? fmtBytes(bytes) : ''].filter(Boolean).join(' · ');"] }); } catch (e) { mErr = e; }
  const vb = MB ? violations(outboxBox(MB.en)) : [], vm = MB ? violations(mediaCard(MB.en, MEDIA)) : [];
  ok(!!MB && gateOf(vb.includes('sha')) && verdictOf(vb.includes('mime')), `CONTROL outbox: the .270 attachment row 「2 KB · image/png · sha256 bbbbbbbbbbbb…」 is RED (${vb.join(', ')})`, mErr ? String(mErr) : vb);
  ok(!!MB && verdictOf(vm.includes('mime')), `CONTROL chat: the .270 image card 「image/png · 12 KB」 is RED (${vm.join(', ')})`, mErr ? String(mErr) : vm);
  const p = FX.docxDelete, call = `${p.method} ${p.host}${p.path}`;
  const old = todos.add('channels-old', { origin: 'channels', urgency: 'normal', by: 'agent', sessionName: 'Channels', text: `Odd jobs wants to call ${p.credLabel}'s API: ${p.method} ${p.path}`, detail: `${call} — expires 24 h after it was asked`,
    i18n: { text: { key: "{name} wants to call {cred}'s API: {call}", params: { name: 'Odd jobs', cred: p.credLabel, call: `${p.method} ${p.path}` } }, detail: [{ key: '{call} — expires 24 h after it was asked', params: { call } }], source: { key: 'Channels' } }, action: { type: 'channel-api-proposal', id: 'api-old', shown: 'd-1' } });
  const vo = violations(fyRow(M, old), { titleSel: 'ut-text' });
  ok(gateOf(vo.includes('url')) && verdictOf(vo.includes('raw-id')), `CONTROL For you: the .270 item 「Odd jobs wants to call Lark · ops's API: DELETE /open-apis/docx/…」 is RED (${vo.join(', ')})`, vo);
}
// ── ⑤b row B-60d4: WHAT A PERSON ALLOWS IS SEEN WHOLE, or the card says BY NUMBER what it does not show and names where the whole is — a
// storage's command and a Background job's, at each bound: the call's card (the chat's and the Outbox's), its For-you item, the job's card and
// its strip over the message box. RED: a bundle whose lines end early, as they did · a bundle that ends them and says nothing
console.log('⑤b row B-60d4: a long command is seen whole, or its cut is said by number with the way to the whole');
if (B) {
  const VJ = require(path.join(ROOT, 'src/vault-job.js'));
  const END = ' the-last-word', LENS = [401, 1993, 1994, 2000, 2001, 20000];   // «rclone » in front: 1993 is the longest command an item's line holds
  const lineOf = (n, head = 'copy ./a/') => head + 'x'.repeat(n - head.length - END.length) + END;
  let k = 0;
  const call = (line, o = {}) => ({ id: `api-long-${++k}`, status: 'pending', at: T0, method: 'RCLONE', host: 'mount:s1', path: line, query: [], headers: { 'x-rclone-cwd': '/work/here' }, conv: 'agent-1', principal: { kind: 'agent', id: 'agent-1', name: 'Odd jobs' }, cred: 'mount:s1', credLabel: 'Bucket', digest: 'd-1', ...o });
  const itemOf = (M, rec) => todos.add(`channels-${rec.id}`, { ...M.forYouOf(rec), origin: 'channels' });
  const oneText = (root, sel) => { const x = root.querySelector(sel); return x ? x.textContent : ''; };
  /** what the four surfaces of a storage's command say of one `n` characters long */
  const storageFacts = (M, n) => {
    const rec = call(lineOf(n)), whole = `rclone ${lineOf(n)}`, item = itemOf(M, rec), row = fyRow(M, item);
    const fold = row.querySelector('[data-fold="tech"]'), cut = row.querySelector('.ut-api-cut'), approve = row.querySelector('.ut-proposal-approve'), title = oneText(row, '.ut-text');
    return {
      card: [true, false].every((head) => M.renderApiCard(rec, null, { app, head }).querySelector('.chan-api-url').textContent === whole),
      filed: !!item && item.status === 'open' && !!approve, shows: !!fold && fold.textContent.includes(whole), says: !!cut && cut.textContent.includes(String(whole.length)) && cut.textContent.includes('1999'),
      above: !cut || (docOrder(row, cut, approve) && !fold.textContent.includes(cut.textContent)), pointsIn: /whole command is in Technical details|完整命令见/.test(title), counts: title.includes(String(whole.length)),
    };
  };
  const spelled = {};   // the read of the card's own words, for the red bundle below
  const storageRight = (f, n) => f.card && f.filed && f.above && (n + 7 <= 2000 ? f.shows && !f.says : !f.shows && f.says && !f.pointsIn && f.counts);
  for (const lang of ['en', 'zh']) for (const n of LENS) {
    const f = storageFacts(B[lang], n);
    ok(storageRight(f, n), `(${lang}) a storage's command of ${n} characters: its card in the chat and in the Outbox shows every one of them; its item ${n + 7 <= 2000 ? 'does too' : 'says above Approve how long it is, how much of it stands there and where the whole is, and its title does not send the reader into the item for it'}`, f);
  }
  {
    // the folder, the landing place and a vendor call's address, past the item's line: whole on the card, said by number on the item
    const long = `/work/${'d'.repeat(2500)}/end`, M = B.en;
    const rec = call('copy VS:a ./a', { headers: { 'x-rclone-cwd': long, 'x-rclone-lands': `${long}/a` } }), web = { ...FX.send, id: 'api-long-web', query: [['q', `${'y'.repeat(2500)}end`]] };
    const linesOf = (r) => M.renderApiCard(r, null, { app }).querySelectorAll('.chan-api-url').map((x) => x.textContent), cutsOf = (r) => fyRow(M, itemOf(M, r)).querySelectorAll('.ut-api-cut').map((x) => x.textContent);
    const a = linesOf(rec), ca = cutsOf(rec), b = linesOf(web), cb = cutsOf(web);
    ok(a[1] === `in ${long}` && a[2] === `lands at ${long}/a` && ca.length === 2 && ca[0].includes(String(long.length + 3)) && ca[1].includes(String(long.length + 11)) && b[0].endsWith('end') && cb.length === 1 && cb[0].includes(String(b[0].length)),
      'the folder it runs in, the place it lands and a vendor call\'s address are treated the same: whole on the card, each cut line said by number on the item', { a: a.map((x) => x.length), ca, b: b.map((x) => x.length), cb });
    // a line end or a character that is not drawn never makes a line of the card's own; the widest lines still file an item
    const odd = call("copy './a\nin /somewhere/else' VS:b\u202e"), lo = linesOf(odd), ro = fyRow(M, itemOf(M, odd));
    ok(lo.length === 2 && lo[0].includes('⟦U+000A⟧in /somewhere/else') && lo[0].includes('⟦U+202E⟧') && lo[1] === 'in /work/here' && !ro.textContent.includes('\u202e') && ro.querySelector('.ut-text').textContent.includes('⟦U+202E⟧'),
      'a line end and a reordering character inside a command stand as their codes, on the card, in the item and in its title: the card\'s lines are its own', { lo });
    // …a vendor call's address and its headers the same: one line, and the same line on the card and in the item
    const bent = { ...FX.send, id: 'api-bent-web', path: `${FX.send.path}\nDELETE https://else.example/\u202e`, headers: { 'X-Note': 'a\nX-Other: b' } }, bi = itemOf(M, bent), bc = M.renderApiCard(bent, null, { app });
    const bu = bc.querySelectorAll('.chan-api-url').map((x) => x.textContent);
    ok(bu[0] === bi.card.tech[0] && bu[0].includes('\u27e6U+000A\u27e7DELETE https://else.example/') && bu[0].includes('\u27e6U+202E\u27e7') && !/[\n\u202e]/.test(bu[0]) && bc.textContent.includes('X-Note: a\u27e6U+000A\u27e7X-Other: b'),
      'a line end or a reordering character in a vendor call\'s address or header stands as its code: one address, the same on the card and in the item', { card: bu[0], item: bi.card.tech[0] });
    // an item's line ends between characters: never in the middle of one, never in the middle of a character's code; its number is what stands there
    const at = 1999 - 'rclone '.length, ends = [['a character of two halves', `${'x'.repeat(at - 1)}\u{1f600}${'y'.repeat(50)}`], ['a character shown as its code', `${'x'.repeat(at - 4)}\u202e${'y'.repeat(50)}`]].map(([w, line]) => { const c = itemOf(M, call(line)).card; return { w, tail: c.tech[0].slice(-3), clean: /^(?:rclone )x+\u2026$/.test(c.tech[0]), m: c.cut[0].m, shown: c.tech[0].length - 1 }; });
    ok(ends.every((e) => e.clean && e.m === e.shown && e.m < 1999), 'an item\'s line that ends early ends between two characters, and the number it says is the number that stands there', ends);
    // the For-you window's pane: the same words and the same fold as the row
    const past = itemOf(M, call(lineOf(2001))), more = new El('div'); more.innerHTML = M.apiMoreHtml(past, (x, p) => (p ? x.replace(/\{(\w+)\}/g, (m, key) => (p[key] !== undefined ? String(p[key]) : m)) : x));
    const IW = fs.readFileSync(path.join(ROOT, 'src/lib/inbox-window.js'), 'utf8');
    ok(oneText(more, '.ut-api-cut').includes('2008') && !!more.querySelector('[data-fold="tech"]') && M.apiMoreHtml(bi, (x) => x).includes('ut-api-tech') && M.apiMoreHtml({ card: null }, (x) => x) === '' && IW.includes("const more = card || run ? '' : apiMoreHtml(it, t);") && IW.includes("if (more) { const box = mk('div', 'iw-api-more'); box.innerHTML = apiMoreHtml(it, t); apiTechInItem(box); c.detail.append(box); }"),
      'the For-you window\'s pane draws the item\'s fold and what it does not show, as the row does (its title sends the reader to that fold)', { cut: oneText(more, '.ut-api-cut') });
    // the card's own two words in those lines are the page's: on the card, in the item's fold; the paths as they are, the item's kept lines in one spelling
    const paths = { headers: { 'x-rclone-cwd': '/work/in here', 'x-rclone-lands': '/srv/lands at/a' } }, untold = { headers: { 'x-rclone-cwd': '/work/here', 'x-rclone-lands': 'a place that could not be told when it was asked' } };
    const SAID = { en: ['in /work/in here', 'lands at /srv/lands at/a', 'lands at a place that could not be told when it was asked'], zh: ['在 /work/in here 里运行', '保存到 /srv/lands at/a', '保存到哪里，请求时无法确定'] };
    const drawnIn = (lang, o, MM = B[lang]) => { const r = call('copy VS:a ./in', o), item = itemOf(MM, r), card = MM.renderApiCard(r, null, { app }).querySelectorAll('.chan-api-url').map((x) => x.textContent); return { card, fold: oneText(fyRow(MM, item), '[data-fold="tech"]'), kept: item.card.tech }; };
    for (const lang of ['en', 'zh']) {
      const f = drawnIn(lang, paths), u = drawnIn(lang, untold), [cwd, to, no] = SAID[lang];
      ok(f.card.join('|') === `rclone copy VS:a ./in|${cwd}|${to}` && f.fold.includes(`rclone copy VS:a ./in\n${cwd}\n${to}`) && f.kept.join('|') === `rclone copy VS:a ./in|${SAID.en[0]}|${SAID.en[1]}` && u.card[2] === no && u.fold.endsWith(no), `(${lang}) the folder a command runs in and the place it lands are said in the page's language, on the card and in the item's fold; the paths stand as they are; the item keeps its lines in one spelling`, { f, u });
    }
    // …to its last word: two paths of one place, and where the files a download replaces go. The line as it was kept in English; a line that does not
    // read as one of these stays whole as it was kept, never half in one language
    const NO = 'a place that could not be told when it was asked', GO = '; the files it replaces go to ';
    const ENDS = [[`/srv/a${GO}/srv/old b`, '保存到 /srv/a；被替换的文件移到 /srv/old b'], ['/srv/a or /data/a', '保存到 /srv/a 或 /data/a'], [`/srv/a or /data/a${GO}/srv/old or /data/old`, '保存到 /srv/a 或 /data/a；被替换的文件移到 /srv/old 或 /data/old'],
      [`${NO}${GO}/srv/old`, '保存到哪里，请求时无法确定；被替换的文件移到 /srv/old'], [`/srv/a${GO}${NO}`, '保存到 /srv/a；被替换的文件移到哪里，请求时无法确定'], [`/srv/a or b${GO}/srv/c`, '保存到 /srv/a or b；被替换的文件移到 /srv/c'],
      [`/srv/a or /b or /c${GO}/srv/old`, `lands at /srv/a or /b or /c${GO}/srv/old`], ['somewhere else', 'lands at somewhere else']]
      .map(([kept, want]) => { const o = { headers: { 'x-rclone-cwd': '/work/here', 'x-rclone-lands': kept } }, zh = drawnIn('zh', o), en = drawnIn('en', o); return { kept, right: zh.card[2] === want && zh.fold.endsWith(want) && en.card[2] === `lands at ${kept}` && zh.kept[2] === `lands at ${kept}`, zh: zh.card[2], en: en.card[2] }; });
    ok(ENDS.length === 8 && ENDS.every((x) => x.right), '(zh) a landing line is said in the page\'s language to its end, with two paths of one place and with where the replaced files go; one that does not read as such a line stays whole in English; the item keeps its lines in one spelling', ENDS.filter((x) => !x.right));
    spelled.f = drawnIn; spelled.want = SAID.zh[0];
    const q = '"\\'.repeat(3000), wide = itemOf(M, call(`copy ${q}`, { headers: { 'x-rclone-cwd': `/${q}`, 'x-rclone-lands': `/${q}` } }));
    ok(!!wide && wide.status === 'open' && wide.card.tech.length === 3 && wide.card.cut.length === 3 && JSON.stringify(wide.card).length < 24000, 'three lines of quotes and backslashes, each past the bound, still file their item (inside the store\'s 24 000 characters)', wide && JSON.stringify(wide.card).length);
  }
  {
    // the text is whole and each line is its own: that the page DRAWS it so (a box that scrolls, not one inline run) is test-channel-api-chrome ⑪; here, the rule it rests on
    const css = fs.readFileSync(path.join(ROOT, 'public/style.css'), 'utf8').split('\n').filter((l) => l.startsWith('.chan-api-card .chan-api-tech .chan-api-url {')), block = (l) => /\bdisplay: block;/.test(l) && /max-height: \d+em;/.test(l) && /overflow: auto;/.test(l);
    ok(css.length === 1 && block(css[0]) && !block(css[0].replace('display: block; ', '')), 'a technical line of the call\'s card is a block of its own that scrolls inside its height (RED: the same rule without the block)', css);
  }
  // ── a Background job's card ──
  const strip = (M, item) => { const d = new El('div'); d.innerHTML = M.runFactsHtml(item, (x, p) => (p ? x.replace(/\{(\w+)\}/g, (m, key) => (p[key] !== undefined ? String(p[key]) : m)) : x), { strip: true }); return d; };
  const jobItem = (o) => { const c = VJ.askCardOf({ who: 'Chat A', job: { label: 'bot', kind: 'service' }, entries: [{ name: 'TOK', label: 'Telegram bot' }], program: { path: '/usr/bin/python3' }, folder: '/home/u', ...o }), id = (++k).toString(16).padStart(16, '0'); return { c, item: todos.add(`jobs-${id}`, { origin: 'vault', kind: 'action', urgency: 'normal', by: 'agent', sessionName: 'Chat A', text: c.text, detail: c.detail, i18n: c.i18n, facts: c.facts, action: { type: 'vault-job-ask', askId: `vj-${id}`, jobId: 'jb-0000aaaa', conv: 'conv-a', rev: 1, e0: 'secrets:secret:k1#secret' } }) }; };
  const jobFacts = (M, n) => {
    const line = lineOf(n, 'python3 bot.py '), { c, item } = jobItem({ command: line }), row = fyRow(M, item), st = strip(M, item);
    const box = oneText(row, '.ut-run-cmd'), full = oneText(row, '.ut-run-cmd-full'), cut = oneText(row, '.ut-run-cut');
    return { kept: JSON.stringify(item.facts) === JSON.stringify(c.facts), box: box === line, full: full === line, says: cut.includes(String(n)) && cut.includes('1999'), silent: !cut && !full, strip: /The command is cut/.test(oneText(st, '.ut-run-cut')), answers: row.querySelectorAll('.ut-run-answer .ut-act').length === 2 };
  };
  const jobRight = (f, n) => f.kept && f.answers && f.strip && (n <= 2000 ? f.box && f.silent : f.full && f.says);
  for (const lang of ['en', 'zh']) for (const n of [401, 2000, 2001, 20000]) {
    const f = jobFacts(B[lang], n);
    ok(jobRight(f, n), `(${lang}) a job's command of ${n} characters: ${n <= 2000 ? 'every one of them stands in its box' : 'the box says how long it is and how much of it stands there, the fold holds every character'}; the strip over the message box says it is cut there`, f);
  }
  {
    const short = jobItem({ command: 'python3 bot.py' }), sh = strip(B.en, short.item), before = jobItem({ command: 'x' });
    const old = { ...before.item, facts: { ...before.item.facts, command: `${'x'.repeat(399)}…` } }; delete old.facts.whole;
    const ro = fyRow(B.en, old);
    ok(!sh.querySelector('.ut-run-cut') && /the rest is not available/.test(oneText(ro, '.ut-run-cut')) && /the rest is not available/.test(oneText(strip(B.en, old), '.ut-run-cut')), 'a short command says nothing of a cut; a card filed before says that the rest is not there, on the card and on the strip (never that its card holds the whole)', { short: oneText(sh, '.ut-run-cut'), old: oneText(ro, '.ut-run-cut') });
  }
  {
    // what a mask covers is said by number, on the card and on the strip; without one nothing is said
    const line = 'python3 bot.py --token=\u00abredacted\u00bb --run x', mk = (o) => jobItem({ command: line, ...o }).item, hid = mk({ hidden: 36 }), none = mk({});
    const said = (M, item) => ({ card: oneText(fyRow(M, item), '[data-fact="masked"]'), strip: oneText(strip(M, item), '[data-fact="masked"]') }), en = said(B.en, hid), zh = said(B.zh, hid), no = said(B.en, none);
    ok(/36 characters, masked/.test(en.card) && /36 characters, masked/.test(en.strip) && /36 个字符/.test(zh.card) && !no.card && !no.strip && /36 characters here are masked/.test(hid.detail) && !/are masked/.test(none.detail), 'the characters a mask covers are said by number: on the job\'s card, on the strip over the message box and in the item\'s words', { en, zh, no });
    // a card of the version before whose FOLDER ended early says so too
    const o2 = jobItem({ command: 'python3 bot.py' }).item, cutFolder = { ...o2, facts: { ...o2.facts, folder: `/${'d'.repeat(398)}\u2026` } }; delete cutFolder.facts.whole;
    ok(/the rest is not available/.test(oneText(fyRow(B.en, cutFolder), '.ut-run-cut')) && VJ.factsCut(cutFolder.facts) && VJ.factsCut(none.facts) && !VJ.factsCut(o2.facts), 'a card filed before whose folder ends early says that the rest is not there, and counts as one that shows less (as one with a mask and no number does)', oneText(fyRow(B.en, cutFolder), '.ut-run-cut'));
  }
  // ── the reds: one bundle whose lines end early, one that ends them and says nothing ──
  const RC = "const rcloneTech = (p) => [techLine(`rclone ${String((p && p.path) || '')}`)", JR = "rest = (Array.isArray(f.commandRest) ? f.commandRest : []).filter((x) => typeof x === 'string').join('');";
  let R1 = null, R2 = null, rErr = null;
  try {
    R1 = await cardBundle('b60d4-early', { 'src/channel-api-card.js': [RC, `${RC}.slice(0, 2000)`], 'src/foryou-actions.js': [JR, "rest = '';"] });
    R2 = await cardBundle('b60d4-silent', { 'src/lib/channel-api-card-view.js': ['C.techSaid(m.tech, t)', 'm.tech'], 'src/channel-api-card.js': ['cutTitle(titleOf(p), cut[0].n) : titleOf(p);', 'titleOf(p) : titleOf(p);'], 'src/lib/user-todos-row.js': ['${apiCutHtml(apiCardOf(i), t)}', ''], 'src/foryou-actions.js': ['stripCut: whole.length > RUN_STRIP_SEG', 'stripCut: false'] });
  } catch (e) { rErr = e; }
  const early = R1 ? { s: storageFacts(R1.en, 2001), j: jobFacts(R1.en, 2001) } : null, silent = R2 ? { s: storageFacts(R2.en, 2001), j: jobFacts(R2.en, 401) } : null;
  ok(!!early && !early.s.card && !early.s.says && early.s.pointsIn && !early.j.says && !early.j.full, 'RED (a bundle whose lines end at 2 000): the storage\'s card has no last word and its item says nothing of it; the job\'s card neither', early || String(rErr));
  ok(!!silent && silent.s.card && !silent.s.says && silent.s.pointsIn && !silent.j.strip && storageRight(storageFacts(R2.en, 401), 401), 'RED (a bundle that cuts and does not say so): the item\'s title sends the reader into the item for the whole; the strip says nothing (its short command stays right)', silent || String(rErr));
  const asKept = R2 && spelled.f ? spelled.f('zh', { headers: { 'x-rclone-cwd': '/work/in here' } }, R2.zh).card : null;
  ok(!!asKept && asKept[1] === 'in /work/in here' && asKept[1] !== spelled.want, 'RED (the same bundle draws the lines as they are kept): the folder stands in English on a Chinese page', asKept || String(rErr));
}
// ── ⑤c row B-46db: A TEXT WHOSE START ALONE STANDS ON THE CARD SAYS SO BY NUMBER and names the fold that holds the whole, READ WHEN THE FOLD IS
// OPENED: a vendor call's body, a form's text field; bytes that are no text are said; what a person has open stays open when the card is drawn anew. WHAT CAN BE APPROVED IN FOR YOU CAN BE READ THERE: the item's own fold, opened, draws what the
// call's card draws. A read that fails says why. RED: a view without the line · a card drawn anew from nothing · a row whose fold draws the item's own lines alone
console.log('⑤c row B-46db: a long body says how much of it stands on the card, and a fold holds the whole; the For-you item\'s fold draws the same');
{
  const WHOLE = JSON.stringify({ receive_id: 'oc_fixture', text: 'x'.repeat(9000), end: 'the last word\u202e' }), BYTES = Buffer.byteLength(WHOLE), NOTE = `${'n'.repeat(3000)}end`;
  const LAID = `{\n  "receive_id": "oc_fixture",\n  "text": "${'x'.repeat(9000)}",\n  "end": "the last word⟦U+202E⟧"\n}`;
  const long = { ...FX.send, id: 'api-long-body', body: WHOLE.slice(0, 4096), bodyCut: 4096, bodyBytes: BYTES };
  const formRec = { ...FX.send, id: 'api-long-field', body: null, bodyKind: 'multipart/form-data', bodyBytes: 3300, bodyParts: [{ n: 0, name: 'note', file: null, kind: null, size: 3003, text: 'n'.repeat(1024), cut: true, m: 1024 }, { n: 1, name: 'short', file: null, kind: null, size: 2, text: 'hi', cut: false }] };
  const SAY = {
    en: { body: (n, m) => `The request body is ${n} bytes long; its first ${m} characters stand here — the whole is under “Whole request body”.`, field: (n, m) => `This field is ${n} bytes long; its first ${m} characters stand here — the whole is under “Whole field”.`, far: (n) => `This field is ${n} bytes long — the whole is under “Whole field”.`, bodyFold: 'Whole request body', fieldFold: 'Whole field', again: 'It could not be read right now. Close this and open it again to try once more.', other: 'The kept body is not the one this card was filed with, so it is not shown.', lost: 'The kept body is no longer on disk, so it cannot be shown.', none: 'Approving this card runs nothing.', signs: 'Some of this is not text and is drawn as “\ufffd”; the call sends its bytes as they are.', gone: 'That request is gone', line: (n) => `A line of the call is ${n} characters long — the whole of it is under “Technical details”.` },
    zh: { body: (n, m) => zhSays('The request body is {n} bytes long; its first {m} characters stand here — the whole is under “{fold}”.', { n, m, fold: '完整请求正文' }), field: (n, m) => zhSays('This field is {n} bytes long; its first {m} characters stand here — the whole is under “{fold}”.', { n, m, fold: '完整字段' }), far: (n) => zhSays('This field is {n} bytes long — the whole is under “{fold}”.', { n, fold: '完整字段' }), bodyFold: '完整请求正文', fieldFold: '完整字段', again: '现在读取不了。请收起后再展开，重试一次。', other: '保存的正文与这张卡片提交时的不一致，因此不显示。', lost: '保存的正文已不在磁盘上，无法显示。', none: '批准这张卡片不会执行任何操作。', signs: zhSays('Some of this is not text and is drawn as “{sign}”; the call sends its bytes as they are.', { sign: '�' }), gone: '这个请求已不存在', line: (n) => zhSays('A line of the call is {n} characters long — the whole of it is under “{fold}”.', { n, fold: '技术细节' }) },
  };
  const turn = async (fold, open) => { fold.open = open; fold.dispatch('toggle'); await tick(); await tick(); await tick(); };
  const foldFacts = (fold) => (fold ? { label: fold.childNodes[0].textContent, text: fold.querySelector('.chan-api-body').textContent } : null);
  /** the card drawn, its fold opened over `answer`, closed, opened over `then` (the same when not given) */
  const foldRead = async (VV, rec, answer, then = answer) => {
    const real = globalThis.__fetchJson, asked = []; let say = answer;
    globalThis.__fetchJson = async (url) => { asked.push(url); return say; }; globalThis.__toasts = [];
    const card = VV.renderApiCard(rec, null, { app }), lines = card.querySelectorAll('.chan-api-body-cut').map((x) => x.textContent), fold = card.querySelector('.chan-api-whole'), start = card.querySelector('.chan-api-body') && !rec.bodyParts ? card.querySelector('.chan-api-body') : null;
    const before = { start: start && start.textContent, shut: !fold || (!fold.open && foldFacts(fold).text === ''), asked: asked.length };
    if (fold) await turn(fold, true);
    const first = foldFacts(fold), foldSays = fold && fold.querySelector('.chan-api-body-cut') ? fold.querySelector('.chan-api-body-cut').textContent : null;
    say = then;
    if (fold) { await turn(fold, false); await turn(fold, true); }
    globalThis.__fetchJson = real;
    return { lines, before, first, foldSays, second: foldFacts(fold), asked, startStays: !start || start.textContent === before.start, kept: VV.renderApiCard(rec, card, { app }) === card, toasts: globalThis.__toasts.length, presses: card.querySelectorAll('button').length, v: violations(card) };
  };
  const plainPresses = V.renderApiCard(FX.send, null, { app }).querySelectorAll('button').length;
  for (const lang of ['en', 'zh']) {
    globalThis.__LANG = lang === 'en' ? null : lang;
    const W = SAY[lang], b = await foldRead(V, long, { ok: true, text: WHOLE, bytes: BYTES });
    ok(b.lines.join('|') === W.body(BYTES, 4096) && b.before.start === `${WHOLE.slice(0, 4096)}…` && b.before.shut && b.before.asked === 0 && !b.v.length && b.presses === plainPresses, `(${lang}) a body of ${WHOLE.length} characters: its first 4096 stand there, the line over them says how long the whole is and names its fold; the fold is closed, nothing is read, and the card has no press more than another`, { lines: b.lines, before: { ...b.before, start: String(b.before.start).length }, v: b.v, presses: b.presses });
    ok(b.first.label === W.bodyFold && b.first.text === LAID && b.asked.join() === '/api/channels/api/proposals/api-long-body/body' && b.startStays && b.kept && !b.toasts, `(${lang}) the fold opened: all of it, on lines, a character that is not drawn as its code; read once, however often it is opened; the start stays and a redraw of the same card keeps the fold`, { label: b.first.label, asked: b.asked, tail: b.first.text.slice(-40), kept: b.kept });
    const f = await foldRead(V, formRec, { ok: true, text: NOTE, bytes: 3003 });
    ok(f.lines.join('|') === W.field(3003, 1024) && f.first.label === W.fieldFold && f.first.text === NOTE && f.asked.join() === '/api/channels/api/proposals/api-long-field/body?part=0' && !f.v.length, `(${lang}) a form's text field the same, asked for by its number; the field that stands whole says nothing`, { lines: f.lines, asked: f.asked, v: f.v });
    const z = await foldRead(V, { ...formRec, id: 'api-far-field', bodyParts: [{ n: 5, name: 'far', file: null, kind: null, size: 1000, text: '', cut: true, m: 0 }] }, { ok: true, text: NOTE, bytes: 1000 });
    ok(z.lines.join('|') === W.far(1000) && z.first.text === NOTE && z.asked.join() === '/api/channels/api/proposals/api-far-field/body?part=5', `(${lang}) a field nothing of which stands on the card: its length and its fold, no «first 0 characters»`, { lines: z.lines, asked: z.asked });
    const bad = [];
    for (const [answer, words] of [[{ error: 'x', code: 'api_body_unread' }, W.again], [{ error: 'x', code: 'api_frozen_mismatch' }, `${W.other}\n${W.none}`], [{ error: 'x', code: 'api_body_gone' }, `${W.lost}\n${W.none}`], [{ error: 'x', code: 'not-found' }, W.gone], [null, W.again]]) { const r = await foldRead(V, long, answer, { ok: true, text: WHOLE, bytes: BYTES }); bad.push(r.first.text === words && r.startStays && r.asked.length === 2 && r.second.text === LAID); }
    ok(bad.every((x) => x === true), `(${lang}) a read that fails says why in the fold and the start stays: read later, other bytes, a file that is gone, a request that is gone; closed and opened again it is read again`, bad);
    const over = { ...long, status: 'ran', decidedAt: T0, result: { status: 200, bytes: 3 } }, late = [await foldRead(V, over, { error: 'x', code: 'api_body_gone' }), await foldRead(V, over, { error: 'x', code: 'api_frozen_mismatch' })];
    ok(late[0].first.text === W.lost && late[1].first.text === W.other, `(${lang}) …and on a card already decided nothing of what an Approve would do`, late.map((x) => x.first.text));
    // bytes that are no text: said where the text stands, before the press, and in the fold that holds the whole
    const mixed = await foldRead(V, { ...long, bodySigns: true }, { ok: true, text: 'a\ufffdb', bytes: BYTES, signs: true }), small = V.renderApiCard({ ...FX.send, bodySigns: true }, null, { app }), inForm = V.renderApiCard({ ...formRec, bodyParts: [{ ...formRec.bodyParts[1], signs: true }] }, null, { app }), lines = (c) => c.querySelectorAll('.chan-api-body-cut').map((x) => x.textContent).join('|');
    ok(mixed.lines.join('|') === `${W.body(BYTES, 4096)}|${W.signs}` && mixed.foldSays === W.signs && mixed.first.text === 'a\ufffdb' && lines(small) === W.signs && lines(inForm) === W.signs && b.foldSays === null && docOrder(small, small.querySelector('.chan-api-body-cut'), small.querySelector('.chan-api-body')), `(${lang}) a text some of whose bytes are no text says so over it: a long body and in its fold, a short one, a form's field; one that is text does not`, { long: mixed.lines, fold: mixed.foldSays, small: lines(small), form: lines(inForm) });
  }
  globalThis.__LANG = null;
  const short = V.renderApiCard(FX.send, null, { app });
  ok(!short.querySelector('.chan-api-body-cut') && !short.querySelector('.chan-api-whole') && !short.querySelector('.chan-api-body').textContent.includes('…'), 'a body that stands whole says nothing of a cut and has no second fold');
  // the card drawn anew by its hours («expires in …») while a person reads in it
  const redrawn = async (VV) => {
    const real = globalThis.__fetchJson, asked = []; globalThis.__fetchJson = async (url) => { asked.push(url); return { ok: true, text: WHOLE, bytes: BYTES }; };
    const card = VV.renderApiCard(long, null, { app }), list = document.createElement('div'); list.appendChild(card);
    const shut = VV.renderApiCard({ ...long, at: long.at - 3600e3 }, card, { app }), tech = shut.querySelector('.chan-api-tech'), fold = shut.querySelector('.chan-api-whole');
    const before = { anew: shut !== card && shut.parentNode === list, shut: !tech.open && !fold.open };
    tech.open = true; await turn(fold, true); fold.querySelector('.chan-api-body').scrollTop = 120; shut.querySelector('.chan-api-body').scrollTop = 7;
    const next = VV.renderApiCard({ ...long, at: long.at - 7200e3 }, shut, { app }), now = next.querySelector('.chan-api-whole'), boxes = next.querySelectorAll('.chan-api-body');
    globalThis.__fetchJson = real;
    return { ...before, again: next !== shut && next.parentNode === list && list.childNodes.length === 1, tech: next.querySelector('.chan-api-tech').open, same: now === fold, open: now.open, text: foldFacts(now).text === LAID, asked: asked.length, at: boxes.map((x) => x.scrollTop || 0), folds: next.querySelectorAll('.chan-api-whole').length };
  };
  const keeps = await redrawn(V);
  ok(keeps.anew && keeps.shut && keeps.again && keeps.tech && keeps.same && keeps.open && keeps.text && keeps.asked === 1 && keeps.at.join() === '7,120' && keeps.folds === 1, 'a card drawn anew by its hours: one nobody opened stays shut; the technical fold and the fold of the whole body stay open, with what was read (read once) and at the line it was scrolled to', keeps);
  // a fold that could not be read, open while the card is decided: its words are the new card's
  const decidedOver = async (VV) => {
    const real = globalThis.__fetchJson; globalThis.__fetchJson = async () => ({ error: 'x', code: 'api_body_gone' });
    const card = VV.renderApiCard(long, null, { app }), list = document.createElement('div'); list.appendChild(card);
    const fold = card.querySelector('.chan-api-whole'); await turn(fold, true);
    const next = VV.renderApiCard({ ...long, status: 'rejected', decidedAt: T0 }, card, { app }), now = next.querySelector('.chan-api-whole'), open = now.open;
    await turn(now, true); globalThis.__fetchJson = real;   // (a browser says «toggle» by itself when a fold is opened)
    return { anew: next !== card, waits: foldFacts(fold).text, open, after: foldFacts(now).text };
  };
  const over = await decidedOver(V);
  ok(over.anew && over.waits === `${SAY.en.lost}\n${SAY.en.none}` && over.open && over.after === SAY.en.lost, 'a fold that could not be read stays open when the card is decided, and says nothing more of what an Approve would do', over);

  // ── the For-you item: the REAL row, its fold opened over the hub's records ──
  const itemOf = (M, rec) => todos.add(`channels-${rec.id}`, { ...M.forYouOf(rec), origin: 'channels' });
  const cmd = `copy ./a/${'x'.repeat(20000)} the-last-word`, stor = { ...FX.send, id: 'api-item-cmd', method: 'RCLONE', host: 'mount:s1', path: cmd, query: [], headers: { 'x-rclone-cwd': `/work/${'d'.repeat(2500)}/end` }, body: null, bodyBytes: 0, bodySha: null, offersAlways: false };
  const answers = { list: () => ({ cards: [long, formRec, stor] }), body: () => ({ ok: true, text: WHOLE, bytes: BYTES }) };
  /** the row drawn again: its item came once more with another word on its chip */
  const repaint = (M, row, rec) => { const it = { ...itemOf(M, rec) }; it.card = { ...it.card, chip: { key: 'Delete · always asks', params: {} } }; M.patchRow(row, { item: it, resolved: false }, M.inboxModel({ ws: { onGlobal() {}, on() {} } }).rowCtx); };
  const itemFacts = async (M, rec, a = answers, again = false) => {
    const real = globalThis.fetch, asked = []; let say = a;
    globalThis.fetch = async (url) => { if (String(url).startsWith('/api/channels/api')) asked.push(String(url)); return { ok: true, json: async () => (/\/body(\?|$)/.test(String(url)) ? say.body() : say.list()) }; };
    const row = fyRow(M, itemOf(M, rec)); if (again) repaint(M, row, rec);
    const fold = row.querySelector('.ut-api-tech'), box = fold.querySelector('.ut-detail'), before = box.textContent, quiet = asked.length === 0 && !fold.open;
    const cuts = row.querySelectorAll('.ut-api-cut').map((x) => x.textContent), above = docOrder(row, fold, row.querySelector('.ut-proposal-approve')), presses = row.querySelectorAll('button').length;
    await turn(fold, true);
    const drawn = { text: box.textContent, lines: box.querySelectorAll('.chan-api-url').map((x) => x.textContent), said: (fold.querySelector('.chan-api-unread') || { textContent: null }).textContent, whole: foldFacts(fold.querySelector('.chan-api-whole')), parts: box.querySelectorAll('.chan-api-part-value').map((x) => x.textContent) };
    const inner = fold.querySelector('.chan-api-whole'); if (inner) await turn(inner, true);
    say = answers;
    await turn(fold, false); await turn(fold, true);
    const out = { row, fold, before, quiet, cuts, above, presses, more: row.querySelectorAll('button').length - presses, drawn, whole: foldFacts(inner), again: { text: box.textContent, said: fold.querySelectorAll('.chan-api-unread').length }, asked, v: violations(row, { titleSel: 'ut-text' }) };
    globalThis.fetch = real;
    return out;
  };
  const LIST = '/api/channels/api';
  if (B) {
    for (const lang of ['en', 'zh']) {
      const W = SAY[lang], M = B[lang], x = await itemFacts(M, long);
      ok(x.quiet && x.above && x.drawn.lines[0].startsWith('POST https://open.feishu.cn/') && x.drawn.text.includes('content-type: application/json') && x.drawn.text.includes(WHOLE.slice(0, 4096)) && x.drawn.text.includes(W.body(BYTES, 4096)) && x.drawn.whole.label === W.bodyFold && x.whole.text === LAID && x.asked.join() === `${LIST},${LIST}/proposals/api-long-body/body` && x.more === 0 && !x.v.length,
        `(${lang}) the item of a call with a long body: its fold, above Approve, reads nothing until it is opened; opened it draws the address, the headers, the body's start and the fold with the whole of it, and brings no press`, { quiet: x.quiet, above: x.above, asked: x.asked, whole: x.whole && x.whole.text.slice(-30), v: x.v });
      const c = await itemFacts(M, stor), at = `/work/${'d'.repeat(2500)}/end`, folder = lang === 'zh' ? `在 ${at} 里运行` : `in ${at}`;
      ok(!c.before.includes('the-last-word') && c.cuts.length === 2 && c.cuts[0].includes(String(cmd.length + 7)) && c.cuts[1] === W.line(folder.length) && c.drawn.lines.join('|') === `rclone ${cmd}|${folder}`, `(${lang}) a storage's command and its folder, past what an item carries: said by number above, and whole in the fold when it is opened`, { cuts: c.cuts, lines: c.drawn.lines.map((l) => l.length) });
    }
    const M = B.en, W = SAY.en, form = await itemFacts(M, formRec);
    ok(form.drawn.parts.join('|') === `${'n'.repeat(1024)}…|hi` && form.drawn.text.includes(W.field(3003, 1024)) && form.drawn.whole.label === W.fieldFold, 'a form\'s item draws its parts in the fold, a cut field with its own', { parts: form.drawn.parts.map((x) => x.length) });
    ok(!!V.renderApiCard(long, null, { app }).querySelector('.chan-api-allowline') && !(await itemFacts(M, long)).drawn.text.includes('Allowed from then on'), 'the item has no «never ask again», so its fold says nothing of what one would allow (the card, which has it, does)');
    const none = await itemFacts(M, long, { ...answers, list: () => ({ ok: true, held: 'x', code: 'api_unread', creds: [], proposals: [], cards: [] }) }), cut = await itemFacts(M, long, { ...answers, list: () => ({ error: 'x' }) }), gone = await itemFacts(M, long, { ...answers, list: () => ({ cards: [formRec] }) });
    ok([[none, W.again], [cut, W.again], [gone, W.gone]].every(([r, words]) => r.drawn.said === words && r.drawn.text === r.before && r.again.said === 0 && r.again.text.includes(WHOLE.slice(0, 4096))), 'a record that cannot be read (the hub holds its calls unread: its list is empty and says nothing; a read that fails), or is gone: each said in the fold, the item\'s own lines stay; closed and opened again it is read again', { none: none.drawn.said, cut: cut.drawn.said, gone: gone.drawn.said, again: none.again.said });
    // a repaint of the row keeps the fold a person reads
    const kept = await itemFacts(M, long), sig = kept.row.dataset.sig; repaint(M, kept.row, long);
    ok(kept.row.dataset.sig !== sig && kept.row.querySelector('.ut-api-tech') === kept.fold && kept.fold.open === true && kept.fold.querySelector('.chan-api-whole').open === true && kept.row.querySelectorAll('.ut-api-tech').length === 1 && kept.row.querySelector('.ut-api-chip').textContent === 'Delete · always asks', 'a repaint of the row keeps the opened fold as it stands, the whole body open in it');
    const closed = await itemFacts(M, long, answers, true);
    ok(closed.row.querySelector('.ut-api-chip').textContent === 'Delete · always asks' && closed.quiet && closed.drawn.text.includes(W.body(BYTES, 4096)) && closed.whole.text === LAID, 'a row drawn again before its fold was ever opened: opened then, it draws the call\'s card all the same', { text: closed.drawn.text.slice(0, 200) });
    const real = globalThis.fetch, mid = fyRow(M, itemOf(M, long)), midFold = mid.querySelector('.ut-api-tech'); let land = null;
    globalThis.fetch = async (url) => ({ ok: true, json: () => (String(url) === LIST ? new Promise((r) => { land = r; }) : Promise.resolve({})) });
    await turn(midFold, true); repaint(M, mid, long); const waits = typeof land === 'function'; if (waits) land(answers.list()); await tick(); await tick(); await tick();
    globalThis.fetch = real;
    ok(waits && mid.querySelector('.ut-api-tech') === midFold && midFold.open === true && midFold.querySelector('.ut-detail').textContent.includes(W.body(BYTES, 4096)), 'a repaint while the read is under way: the fold a person opened stays, and what was read is drawn in it', { waits, text: midFold.querySelector('.ut-detail').textContent.slice(0, 200) });
  }

  // ── the reds ──
  const HEADLESS = VIEW_SRC.replace('if (m.bodyCut) tech.append(startLine(', 'if (false && m.bodyCut) tech.append(startLine(');
  ok(HEADLESS !== VIEW_SRC && VIEW_SRC.split('if (m.bodyCut) tech.append(startLine(').length === 2, 'control setup: the line and its fold are one statement of the view');
  const R = await foldRead(await viewOf(HEADLESS, 'b46db-silent'), long, { ok: true, text: WHOLE, bytes: BYTES });
  ok(!R.lines.length && R.first === null && R.before.start.endsWith('…') && !R.asked.length, 'RED (a view without the line): the start ends in a bare «…», and nothing says how much is missing or shows it', { lines: R.lines });
  const SHUT = VIEW_SRC.replace('  if (reopen) reopen(card);\n', ''), lostFold = SHUT !== VIEW_SRC ? await redrawn(await viewOf(SHUT, 'b46db-shut')) : null;
  ok(!!lostFold && lostFold.again && !lostFold.tech && !lostFold.same && !lostFold.open && !lostFold.text, 'RED (a card drawn anew from nothing): the hour turns, and what a person was reading before the press is shut', lostFold);
  const OLD_WORDS = VIEW_SRC.replace('if (had && had.dataset.read) x.replaceWith(had); else if (had) x.open = true;', 'if (had) x.replaceWith(had);'), stale = OLD_WORDS !== VIEW_SRC ? await decidedOver(await viewOf(OLD_WORDS, 'b46db-old-words')) : null;
  ok(!!stale && stale.anew && stale.open && stale.after === `${SAY.en.lost}\n${SAY.en.none}`, 'RED (every open fold moved over as it is): a call already decided still says what approving it would do', stale);
  let RB = null, rbErr = null;
  try { RB = await cardBundle('b46db-lines-alone', { 'src/lib/user-todos-row.js': ['  apiTechInItem(el);   // row B-46db\n', ''] }); } catch (e) { rbErr = e; }
  const alone = RB ? await itemFacts(RB.en, long) : null;
  ok(!!alone && alone.drawn.text === alone.before && !alone.asked.length && !alone.drawn.whole && !alone.drawn.text.includes('oc_fixture'), 'RED (a row whose fold draws the item\'s own lines alone): a body is approved in For you that nobody can read there', alone ? { text: alone.drawn.text.slice(0, 200) } : String(rbErr));
}

// ── ⑥ lane lg-remote-hardening (B-7f0b — 主开发's ruling of 2026-11-18): THE REAL JUMP of a machine's key item. The watch files it
// (src/server/host-key-watch.js); the bundled For-you model's jump, with a stand-in app, asks the sidebar for THAT machine's
// Host key… dialog by its record id — never Manage Agents (which has no key control). A device-kind item (unit 3) opens the same
// dialog (it holds the device-key section). RED: the release's item, its 'machines' key alone.
console.log('⑥ the real jump: a machine key item opens its machine\'s Host key… dialog');
if (B) {
  const HKW = require(path.join(ROOT, 'src/server/host-key-watch.js')).create({ userTodos: todos });
  HKW.refused({ id: 'host-cg1', name: 'build box' }, { fp: 'SHA256:cg1', pinned: true });
  HKW.refused({ id: 'host-cg2', name: 'lab box' }, { kind: 'device', fp: 'SHA256:cg2', code: 'device-key-mismatch' });
  const itemOf = (id) => todos._state.items.find((i) => i.status === 'open' && i.action && i.action.hostId === id);
  const press = (item) => { const asked = [], agents = [], remote = []; const app = { ws: { onGlobal() {}, on() {} }, sidebar: { _showHostKeyDialog: (h) => asked.push(h), _railShow: (id) => remote.push(id) }, _showAgentsDialog: () => agents.push(1) }; B.en.inboxModel(app).jump(item.sessionKey, item, { close() {} }); return { asked, agents: agents.length, remote: remote.join() }; };
  { // row B-8c64 (主开发 r19590): an item that a JOB filed about a conversation names it on its one button, and that is where the press goes, a stopped Codex one too; a job's own question still opens the job
    const S = { sessionId: 'made-up-1', backend: 'codex', status: 'stopped', name: 'The harbour', cwd: '/made-up' }, to = (M, item) => { const went = [], app = { ws: { onGlobal() {}, on() {} }, sessions: new Map(), sidebar: { _allSessions: [S], getCustomName: () => null }, openJobInteract: (id) => went.push('job ' + id), resumeSession: (id, cwd, name, o) => went.push(`conversation ${id} ${o.backend}`) }; M.inboxModel(app).jump(item.sessionKey, item, { close() {} }); return went.join(); };
    const alarm = { id: 'ut-u', sessionKey: 'codex:made-up-1', jobId: 'jb-1', action: { type: 'urgent-unheard', cid: 'made-up-1' } }, ask = { id: 'ut-q', sessionKey: 'codex:made-up-1', jobId: 'jb-1' }, X = await cardBundle('job-first', { [CARD_FILES.actions]: ['if (item?.jobId && !namesConversation(item)) {', 'if (item?.jobId) {'] });
    ok(to(B.en, alarm) === 'conversation made-up-1 codex' && to(B.en, ask) === 'job jb-1' && to(X.en, alarm) === 'job jb-1', '«Open the conversation» on a job\'s item opens the conversation; RED (a job\'s item is the job\'s): it opens Background Work', { alarm: to(B.en, alarm), ask: to(B.en, ask), red: to(X.en, alarm) });
    // row B-8374: a running conversation with no window here is opened with its id, its program and its machine: it may end before the page's next list says them
    const LIVE = { ...S, status: 'live', webuiId: 'sess-4-1', webuiMode: 'chat', webuiName: 'The harbour', backendSessionId: 'made-up-1', host: 'host-4' }, opened = (M) => { const went = [], app = { ws: { onGlobal() {}, on() {} }, sessions: new Map(), sidebar: { _allSessions: [LIVE], getCustomName: () => null }, attachSession: (id, name, cwd, o) => went.push([id, o.mode, o.backend, o.backendSessionId || null, o.hostId || null].join(' ')) }; M.inboxModel(app).jump('codex:made-up-1', { id: 'ut-n', sessionKey: 'codex:made-up-1' }, { close() {} }); return went.join(); };
    const W = await cardBundle('open-as-was', { [CARD_FILES.actions]: ['{ mode: w.webuiMode, ...openedAs(w) }', '{ mode: w.webuiMode }'] });
    ok(opened(B.en) === 'sess-4-1 chat codex made-up-1 host-4' && opened(W.en) === 'sess-4-1 chat   ', 'the real jump opens a running conversation\'s window with its id, its program and its machine; RED (as it was): with none of them', { now: opened(B.en), red: opened(W.en) });
  }
  const s1 = itemOf('host-cg1'), d1 = itemOf('host-cg2');
  const r1 = s1 ? press(s1) : null, r2 = d1 ? press(d1) : null;
  ok(!!r1 && r1.asked.length === 1 && r1.asked[0].id === 'host-cg1' && r1.asked[0].name === 'build box' && r1.agents === 0, 'the REAL jump (the bundled For-you model, a stand-in app): the watch\'s «host key changed» item asks the sidebar for build box\'s Host key… dialog by its record id — Manage Agents is never opened', r1);
  ok(!!r2 && r2.asked.length === 1 && r2.asked[0].id === 'host-cg2' && r2.agents === 0 && d1.action.kind === 'device', 'a device-kind item (unit 3) opens the same dialog of its machine by its id (the dialog reads the WHOLE record, so it shows the device-key section — pinned in test-host-key-pin)', r2);
  const rel = s1 ? (() => { const x = { ...s1 }; delete x.action; return x; })() : null;
  const rr = rel ? press(rel) : null;
  ok(!!rr && rr.asked.length === 0 && rr.agents === 0 && rr.remote === 'mounts' && r1.remote === '', 'RED CONTROL: an item with its \'machines\' key alone (no action) lands on the machines, in Remote (row B-6631) — the legs above open the dialog instead', rr);
}
for (const [k, d] of Object.entries(saved)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(fail ? `FAILED: ${fail} of ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
