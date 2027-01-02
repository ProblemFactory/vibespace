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
import { anchored } from './scratch.mjs';   // a red control's edit, by its anchor
import { mutantCopies } from './mutant-copy.mjs';   // a patched copy of a route beside its real requires
import { mkEngine, prime, AGENT, A as FA, C as FC, CH } from './channel-outbox-world.mjs';   // r6552 (7): the REAL channels engine (the outbox suites' one world)
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it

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
const cardZh = (key) => new RegExp(`\\b${key}: \\{ en: .*?zh: '([^']*)'`).exec(SCRIPT)[1];   // the card page's own words: what it says in Chinese under this key
const STYLE = (HTML.match(/<style>([\s\S]*)<\/style>/) || [])[1] || '';
/** THE BUDGET (item 7): the RAW file's bytes — U1's measure; a later unit raises it only by a named line in its commit */
const RAW_MAX = 141800;   // r20173, one Chinese name for one thing: 42 of its sentences say 智能体 where they said agent (two letters more in UTF-8 each): 141 757 raw (+82), rounded to 141 800. Before it: 141 700 — B-5418 unit 3 (主开发 r18473): one of a team asks — the third answer («Only the lead» / «Only this one»), what the first of the two opens and what each leaves out, in en, zh and ja: 141 693 raw (+2 480), rounded to 141 700. Before it: 139 300 — row B-8656, part three (lane lg-providers): one more way a request is over, «its window went on with another conversation before you answered», in en, zh and ja: 139 213 raw (+330), rounded to 139 300. Before it: 138 900 — B-574d «big message» (主开发 r15331 (a)): the two refusals a stored message can meet, in en, zh and ja — the app's own sentences: 138 831 raw (+533), rounded to 138 900. Before it: 138 300 — B-3dc8 P2 U3's FOLLOW (主开发 r9143 (h)): the pin card's ONE sentence now says what a pinned frontend reads — a question whole and the TITLE of every other open item, which can name a conversation or an account — in en, zh and ja: 138 267 raw (+307), rounded to 138 300. Before it: 138 000 — B-3dc8 P2 U2b's PICK FORM (主开发 r8986, a NEW measure at the form's tip with both cards on the one page): 137 960 raw (the train's user name card and the frontend card kind as its follow left it: 131 845 + 6 115), rounded to 138 000. Its lines, the train's first: 主开发 r7907 / r7913 (lane lg-vault-file, a named line): a user name's card on this page — its three words copied with zh and ja from the app's dictionaries, its box SHOWN with the app's placeholder and note (two words), and the field's kind read (the whole page 131 845 raw, gzip -9 40 471); r6423's cure: + four words and its branches (14 464 raw); r6440's: «mine» in the closed draw, the cut press held (15 109 raw); r6453's: the closed states, the reply kept across the sign-in, the look (18 590 raw); r6458's: one keep helper, the copy's lifetime, the smalls (19 645 raw); r6468's: the copy the text's mirror, the text shown on every draw that holds it (19 803 raw); r6474's: the law about words — four words in three languages (a read's own, a heading that claims nothing, an unknown server error, a bare «Signed out.»), the press's outcome kept before a failed read (21 639 raw); U1b: + the outbox card (r6474's law on it: a read's own word, an unnamed error held, the reason and the in-flight edit kept) — its 65 rows of words in en / zh / ja copied from the app's own dictionaries (no person's words cut for size, r6439), its draw, its cut-press hold and the reload on a fragment change (44 678 raw, gzip 15 396); U1b's follow (r6479): four words in three languages (a Done's «done» twice, «Not done», the unread tray's read word) and the kept reply read whatever closed it (46 445 raw, gzip 15 671); and r6481 + r6488 in the same follow: the closed lists of codes that prove nothing moved, the outbox card's held text and its mirror, its warnings («Seen by», the doors for hidden characters and the identity warning), the held send and every end said, the cleared item's word, the card kept under a failed read (55 352 raw, gzip 18 551); r6502's cure: the app's marks and identity line drawn, the ridden text kept whatever the state (57 394 raw, gzip 19 445); r6508: the closed draw's end first, who drafted, the receiver woken, the held line approved, the message and files told apart, the way back from an edit (59 506 raw, gzip 20 088); r6552: the failed and lost ends in the app's own words with the text, the held send's «what will go out», the reaction's and the recall's sentence, the twelve sentences copied with their zh and ja (the unknown ends, the never-retried line, the reaction lines, every adapter's identity sentence), one step at a time, the sign-in door alone (69 789 raw, gzip 22 858) — U1b's ratchet 70000; B-3dc8 U3 (lane bl-vault, a named line), FORMED on U1b's follow f21f7ea5c (主开发 r6598): + the vault's paste card, its cure (r6520, r6531) and its follow (r6578) — 57 093 raw on U1 alone; the whole page 105 177 raw; r6597's smalls under U2: a failed send's bold line in the person's language (eleven of the app's code words copied with zh and ja), each kept text under its own head, the Reject step's line about the kept edit, a closed reaction's sentence in the tense of its end (six rows), the Chinese rows' full-width marks (74 495 raw on U1b alone, gzip 24 074) — and S8 (r6635): the draft card's answer line and action row in the vault form's own sticky row; on this form (bl-vault's small commit 371c9bf00 under it) the whole page 109 385 raw, gzip 33 881; U2 (r6483): + the reach and wake request cards — their read, their words copied with zh and ja from the app's dictionaries, Approve / Deny, the ends (on the vault card's form 371c9bf00 with the smalls and S8: the whole page 121 378 raw, gzip 37 074); r6663: the item drawn by its own named card, the closed request's loud end and no stale line, the page's own words for «already», the asker by name, the account and the counts worded (the whole page 123 671 raw, gzip 37 749) — B-3dc8 U3's follow (lane bl-vault, 主开发 r6703, a named line): the grant sentences under the store's bound, the use approvals' heads and lines in the page's table (L4), the hold's lines (127 488 raw); r6704: «Sign in» in the plain ask's sticky row, the Outbox pointer's own lines in the page's language (four rows copied), no stale «Approve writes», one word each, and (r6714) a refused read keeps its door, «unavailable» off the request card's closed list (the whole page 125 865 raw, gzip 38 420) — THE CHAIN's FORM on 2.369.427 (lane bl-vault, 主开发 r6920): both units' rows together (the whole page 129 760 raw, gzip -9 39 430) — and B-3dc8 P2 U2b's follow (主开发 r8944 (4)(5)(6)): «saving» drawn, «It states the origin», the themed rate box — the page 135 875 raw (the kind 6 115, inside r8764's 6 KB). Earlier: 135 400 — B-3dc8 P2 U2b (主开发 r8764 (1): raised by the measured bytes of the frontend card kind, at most 6 KB raw; r8798: its scope ticks gone, its sentences as they read best): + 5 546 raw (129 760 → 135 306).
/** THE BUDGET AS FETCHED (主开发 r6439): the whole page, every card kind, gzip at its highest level — judged at 24 KB, headroom inside a fresh connection's SECOND flight (~43 KB); ONE file stays */
const GZIP_MAX = 43400;   // B-5418 unit 3 (主开发 r18473): one of a team asks — the third answer and its sentences, in en, zh and ja. Before it: 42 750 — row B-8656, part three (lane lg-providers): the same sentence, 42 678 as the run of its first form read it (node, level 9, this suite's own measure; run a5f4a327f-20261227112407-box), rounded to 42 750. Before it: 42 650 — B-574d «big message» (主开发 r15331 (a)): the two refusals a stored message can meet, in en, zh and ja — 42 585 as the kit's run of one read it at 22298066d (node, level 9, this suite's own measure; run 22298066d-20261222134347-box, the script's hash not yet its own), rounded to 42 650. Before it: 42 400 — B-3dc8 P2 U3's FOLLOW (主开发 r9143 (h)): the pin card's sentence on what a pinned frontend reads (+128 at zlib level 9 over the file; the kit's own measure at the tip restates it). Before it: 42 300 — B-3dc8 P2 U2b's PICK FORM (主开发 r8986, a NEW measure at the form's tip with both cards on the one page): 42 251 as the kit's run of one read it at f407b7249 (node, level 9, this suite's own measure; run f407b7249-20261205130527-box), rounded to 42 300; the train's user name card alone read 40 471 under 40 * 1024. Before it: 41 600 — B-3dc8 P2 U2b's follow (主开发 r8944; r8798 road A): raised by the bytes the gate's own measure read with its «saving», «It states the origin» and the themed rate box — 41 586 (node, level 9) at 54eb32adf, rounded to 41 600. Before it: 41 400 — B-3dc8 P2 U2b (主开发 r8798, road A): raised by the bytes the gate's own measure read with the frontend card kind — 41 393 (node, level 9) at 8d88fde7c, rounded to 41 400; its scope ticks gone first, no sentence shortened for a byte. Before it: 40 * 1024 — 主开发 r6489 (4): the WHOLE page with every kind, 40 KB as fetched (it moved r6439's 24 KB); B-3dc8 U3 restates it; U2 (主开发 r6483): the same 40 KB as fetched, from U2 on

console.log('① the address (item 1): one closed list, one pattern');
{
  const rows = [['#foryou/ut-0123456789', '/card.html#foryou/ut-0123456789'], ['#foryou/a_B-9', '/card.html#foryou/a_B-9'], ['#outbox/p-1', '/card.html#outbox/p-1'], ['#request/rq-1', '/card.html#request/rq-1'], ['#request/wr-1', '/card.html#request/wr-1'], ['#vault/x', null],
    ['#foryou/', null], ['#foryou/' + 'a'.repeat(81), null], ['#foryou/a/b', null], ['#foryou/a?x=1', null], ['#foryou/a%2Fb', null], ['foryou/a', null], ['', null], [null, null], ['#FORYOU/a', null]];
  const bad = rows.filter(([h, want]) => CA.cardReturnOf(h) !== want).map(([h]) => h);
  ok(!bad.length && JSON.stringify(CA.CARD_KINDS) === JSON.stringify(['foryou', 'outbox', 'request', 'frontend']), `cardReturnOf: a card's fragment returns to /card.html + it, anything else nothing (${rows.length} rows; U1's foryou, U1b's outbox, U2's request)`, bad);
  const u = [CA.cardUrlOf('https://hub.example', 'foryou', 'ut-1'), CA.cardUrlOf('https://hub.example/', 'foryou', 'ut-1'), CA.cardUrlOf('', 'foryou', 'ut-1'), CA.cardUrlOf(null, 'foryou', 'ut-1'),
    CA.cardUrlOf('javascript:alert(1)', 'foryou', 'ut-1'), CA.cardUrlOf('https://hub.example/sub', 'foryou', 'ut-1'), CA.cardUrlOf('https://hub.example', 'outbox', 'p'), CA.cardUrlOf('https://hub.example', 'foryou', 'a b'),
    CA.cardUrlOf('https://u:pw@hub.example', 'foryou', 'ut-1'), CA.cardUrlOf('https://u@hub.example/sub', 'foryou', 'ut-1')];
  ok(u[0].url === 'https://hub.example/card.html#foryou/ut-1' && !u[0].relative && u[1].url === u[0].url && u[2].url === '/card.html#foryou/ut-1' && u[2].relative && u[3].relative && u[4].relative && u[4].url === '/card.html#foryou/ut-1' && u[5].url === 'https://hub.example/sub/card.html#foryou/ut-1' && !u[5].relative && u[6].url === 'https://hub.example/card.html#outbox/p' && !u[6].relative && u[7] === null && u[8].relative && u[8].url === '/card.html#foryou/ut-1' && u[9].relative,
    'cardUrlOf: the instance\'s own address (an origin, or one with a path) + the card\'s path; none, one that is not http(s), or one carrying a sign-in part (user:word@ — r6440 (3)) ⇒ the relative path, said; no address for a kind or id outside the rule', u);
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
  // r6520 (5, lane bl-vault): the vault block's ONE attribute writer is a named row — the app's marks are ATTRIBUTES (person-input.js
  // notSignIn); its names and values are literals of that block (test-one-card-vault ② pins every call); any other setAttribute( is red
  const ATTRS_LINE = 'const attrs = (i, list) => { for (const [k, x] of list) i.setAttribute(k, x); return i; };';
  const sunk = (h) => sinks.filter((x) => h.split(ATTRS_LINE).join('').includes(x));
  const found = sunk(HTML);
  ok(!found.length && HTML.split(ATTRS_LINE).length === 2, `no bundle, no socket, no markup sink, no native dialog in the page's text (${sinks.length} needles; the vault's one attribute writer, its named row, once)`, found);
  ok(sunk(HTML.replace('  function say(', "  const x = (n) => n.setAttribute('onclick', 'y');\n  function say(")).join() === 'setAttribute(', 'RED: a second setAttribute( beside the named writer is found');
  const fetches = (SCRIPT.match(/\bfetch\(/g) || []).length, paths = [...new Set([...SCRIPT.matchAll(/'(\/[^']*)'/g)].map((x) => x[1]))];
  ok(fetches === 1 && JSON.stringify(paths.sort()) === JSON.stringify(['/', '/api/channels/outbox/', '/api/channels/reach-requests/', '/api/user-todos/', '/approve', '/login', '/reject', '/reply', '/api/vault/', '/answer', '/api/frontends/requests/', '/read' /* row B-fa62: a pairing request is read by POST */].sort())   /* B-3dc8 U3 (law 9): + the vault's prefix and the paste's tail — test-one-card-vault pins each vault road */, 'ONE fetch in the page (U2: + the request read and decide, /api/channels/reach-requests/<id> and its /approve | /deny); its only paths: the For-you item routes (/api/user-todos/<id>, its /reply), the outbox draft\'s (/api/channels/outbox/<id>, its /approve and /reject), /login (the sign-in link) and / (the door)', { fetches, paths });
  const raw = Buffer.byteLength(HTML), gz = zlib.gzipSync(Buffer.from(HTML), { level: 9 }).length;
  const asFetched = { gzip: zlib.gzipSync(Buffer.from(HTML)).length, br: zlib.brotliCompressSync(Buffer.from(HTML), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }).length };   // r6597: as the hub's compression() serves it
  ok(raw <= RAW_MAX && gz <= GZIP_MAX, `THE BUDGET: as fetched (gzip, level 9) ${gz} ≤ ${GZIP_MAX} bytes (r6439: the whole page, every card kind, within the second flight) — and the RAW bytes ${raw} ≤ ${RAW_MAX} (item 7's deterministic ratchet) — as this hub serves it (compression(): gzip at its default level ${asFetched.gzip}, br at quality 4 ${asFetched.br})`, { raw, gz, asFetched });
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
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.children = []; this.className = ''; this._t = ''; this.on = {}; this.value = ''; this.placeholder = ''; this.type = ''; this.href = ''; this.parent = null; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  append(...n) { for (const c of n) c.parent = this; this.children.push(...n); }
  replaceChildren(...n) { for (const c of n) c.parent = this; this.children = [...n]; this._t = ''; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  get classList() { const me = this; const set = () => new Set(me.className.split(/\s+/).filter(Boolean)); return { add(c) { const s = set(); s.add(c); me.className = [...s].join(' '); }, remove(c) { const s = set(); s.delete(c); me.className = [...s].join(' '); }, contains(c) { return set().has(c); } }; }
  all() { return [this, ...this.children.flatMap((c) => c.all())]; }
  querySelector(sel) { if (!sel.startsWith('.')) return this.all().slice(1).find((n) => n.tagName === sel.toUpperCase()) || null; const c = sel.slice(1); return this.all().slice(1).find((n) => n.classList.contains(c)) || null; }   // r6663 (3): a bare name is a tag
  scrollIntoView() { (this.doc.looked = this.doc.looked || []).push(this); }   // r6663 (3): what the page brought into view, in order
  setAttribute(k, v) { (this.attrs = this.attrs || {})[k] = String(v); }   // r6663: the vault form drawn here too (the every-kind leg), as the vault suite's own stand-in
  getAttribute(k) { return this.attrs && Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  get dataset() { return this._ds || (this._ds = {}); }
  get isConnected() { let n = this; while (n.parent) n = n.parent; return n.tagName === 'MAIN'; }
}
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); };
/** One page: `answers(path, opts)` → {status, body} | 'reject'. */
async function page({ hash = '#foryou/ut-abc', answers, lang = null, framed = false, nav = 'en-US', script = SCRIPT, cookie = '', session = new Map() }) {
  const styleSet = {};
  const doc = { created: [], documentElement: { lang: '', style: { setProperty: (k, v) => { styleSet[k] = v; }, colorScheme: '' } }, title: '', cookie };
  const root = new Node0('main', doc);
  doc.getElementById = (id) => (id === 'c' ? root : null);
  doc.createElement = (t) => { doc.created.push(String(t).toLowerCase()); return new Node0(t, doc); };
  const clock = { t: 1000000 }, timers = [], calls = [];
  const win = { on: {}, addEventListener(t, f) { (win.on[t] = win.on[t] || []).push(f); } }; win.self = win; win.top = framed ? {} : win;
  const loc = { hash, reloads: 0, reload() { loc.reloads++; } };
  const fetchStub = async (p, o) => { calls.push({ path: p, method: (o && o.method) || 'GET', body: o && o.body ? JSON.parse(o.body) : null, cred: o && o.credentials }); const a = answers(p, o || {}, calls); if (a === 'reject') throw new TypeError('Failed to fetch'); return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body }; };
  const ls = { getItem: (k) => (k === 'vibespace.lang' ? lang : null) };
  const ss = { getItem: (k) => (session.has(k) ? session.get(k) : null), setItem: (k, v) => session.set(k, String(v)), removeItem: (k) => session.delete(k) };
  new Function('document', 'window', 'location', 'fetch', 'localStorage', 'navigator', 'setTimeout', 'Date', 'sessionStorage', script)(doc, win, loc, fetchStub, ls, { language: nav }, (f, ms) => timers.push({ f, at: clock.t + ms }), Object.assign(function StandInDate(...a) { return new Date(...a); }, { now: () => clock.t }), ss);   // r6481 (b): a real constructor (the held send's clock time), the stand-in's own now
  await flush();
  const P = {
    root, doc, calls, clock, styleSet, session, win, loc,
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
  const P = await page({ hash: '#vault/x', answers: () => ({ status: 500, body: {} }) });   // U2 made request a kind: a kind still outside the list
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
  ok(P.text().includes('Not sent — press again when ready.') && !P.text().includes('Not sent. Not sent') && P.box().value === 'my long typed reply' && P.calls.filter((c) => c.method === 'GET').length === gets0 + 1, '500 send_failed (item 4): ONE fresh read; still open with the same digest ⇒ «press again» said ONCE (r6423 (e)), the text kept, no second send by itself');
  await P.wait(); const posts0 = P.posts().length; await P.click(P.button('Send'));
  ok(/No connection — it may or may not have been sent\. Read it again before anything else\./.test(P.text()) && !/Not sent/.test(P.text()) && !P.button('Send') && !!P.button('Read it again') && P.box().value === 'my long typed reply' && P.posts().length === posts0 + 1, 'a CUT press (r6440 (1)): ONE honest sentence — never «not sent» — and only «Read it again» before any second Send; the text kept, nothing sent again by itself');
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
// r6453 (the pictures): what a person meets
{
  // (2) the For-you reply rides the sign-in round trip in this tab's session storage, under the item's id
  const session = new Map();
  const P = await page({ session, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readOf(ITEM())) });
  await P.wait(); await P.type('typed before the cookie ran out'); await P.click(P.button('Send'));
  const kept = session.get('vs-card-reply:foryou:ut-abc');
  const B = await page({ session, answers: () => readOf(ITEM()) });
  ok(kept === 'typed before the cookie ran out' && B.box().value === 'typed before the cookie ran out' && session.get('vs-card-reply:foryou:ut-abc') === B.box().value, 'r6453 (2) / r6468: signed out with a typed reply ⇒ kept in this tab\'s session storage under its kind and id; back from the sign-in ⇒ in the box, the copy its mirror', { kept, box: B.box() && B.box().value });
  // (3) the arming note goes when the buttons wake
  const A = await page({ answers: () => readOf(ITEM()) });
  await A.click(A.button('Send'));
  const said = /Just appeared/.test(A.text()); await A.wait();
  ok(said && !/Just appeared/.test(A.text()), 'r6453 (3): «Just appeared — read it first» is said for a held press and GOES when the buttons wake');
  // (4) the hold: the sentence first, the button under it
  const H = await page({ answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'reply_in_flight' } } : readOf(ITEM())) });
  await H.wait(); await H.type('x'); await H.click(H.button('Send'));
  const holdRow = H.root.children.filter((n) => n.tagName === 'DIV').pop(), order = holdRow ? holdRow.children.map((n) => (n.tagName === 'BUTTON' ? 'button' : n.className)) : [];   // B-3dc8 U3 (r6634 3, law 9): the hold's sentence stands IN the sticky row now
  ok(order[0] === 'note' && order.indexOf('button') > 0 && H.button('Read it again').className === 'main', 'r6453 (4) / r6634 (3): the hold says its sentence FIRST, «Read it again» under it — the main action — both in the sticky action row, in view', order);
  // (5) a notice is headed as a notice and simply shown with the door
  const N = await page({ answers: () => readOf(ITEM({ kind: 'notice', by: 'agent', text: 'The nightly run finished.' }), { page: 'door', chips: [] }) });
  ok(/A notice from Builder/.test(N.text()) && !/Builder asks/.test(N.text()) && !/This kind of item is answered in VibeSpace/.test(N.text()) && N.links().some((l) => l.href === '/'), 'r6453 (5): a notice is headed «A notice from NAME» and shown with the door — not «asks», not «this kind is handled in VibeSpace»');
  // (6) the look: ONE main action per state; the app's own ground by the launch ground's strict rule, the ink by its luminance
  const M = await page({ answers: () => readOf(ITEM()) });
  ok(M.buttons().filter((b) => b.className === 'main').map((b) => b.textContent).join() === 'Send', 'r6453 (6): one main action on the open card (Send); the others plain');
  const L = await page({ cookie: 'a=1; vs_ground=%23f5f5f5', answers: () => readOf(ITEM()) }), Dk = await page({ cookie: 'vs_ground=%23101820', answers: () => readOf(ITEM()) }), X = await page({ cookie: 'vs_ground=red;x', answers: () => readOf(ITEM()) });
  ok(L.styleSet['--bg'] === '#f5f5f5' && L.styleSet['--ink'] === '#1e293b' && Dk.styleSet['--bg'] === '#101820' && !Dk.styleSet['--ink'] && !X.styleSet['--bg'], 'r6453 (6): the app\'s own ground (vs_ground) as the page\'s, a light one with the launch\'s dark ink; a word that is no colour changes nothing', { L: L.styleSet, Dk: Dk.styleSet, X: X.styleSet });
  const LG = require(path.join(REPO, 'src/launch-ground.js'));
  const twin = new Function(`${(SCRIPT.match(/  const GROUND_RE = [^\n]+\n  const groundOf = [^\n]+\n  const rgbOf = [^\n]+\n  const onLight = [^\n]+/) || [''])[0]}\nreturn { groundOf, onLight };`)();
  const cookies = ['vs_ground=%23fff', 'vs_ground=%23FFFFFF', 'vs_ground=rgb(10%2C20%2C30)', 'vs_ground=rgba(255%2C255%2C255%2C0.5)', 'vs_ground=%23fff%0A', 'vs_ground=red', 'vs_ground=%22%3E%3Cx', 'vs_ground=url(x)', 'vs_ground=%23ggg', 'x=1', 'vs_ground=%20%20%23123456%09', 'vs_ground=rgb(256%2C0%2C0)'];
  const diff = cookies.filter((c) => { const a = twin.groundOf(c), b = LG.groundOf(c); return a !== b || (a && twin.onLight(a) !== LG.lightGround(a)); });
  ok(!diff.length, `the page's twin of the launch ground's rule (src/launch-ground.js groundOf / lightGround) answers as it does over ${cookies.length} cookies — the quote, the newline, the url() and the out-of-range channel refused alike`, diff);
}
// r6468 THE MIRROR (the shape that replaced r6453 (2) / r6458's per-road calls): the stored copy IS the text — ONE invariant read after EVERY
// step of every scene: the copy equals the text the page holds (the box, or the kept lines of a draw without one), or is absent when that
// text is empty or the page is not the plain ask
const KEY = 'vs-card-reply:foryou:ut-abc';
const textOf = (P) => { if (P.box()) return P.box().value; const k = P.nodes().find((n) => String(n.className).split(' ').includes('kept')); return k ? k.textContent : ''; };
const mirrorScenes = async (script) => {
  const broken = [], facts = {}, steps = [];
  const step = (P, scene, at, plain = true) => { steps.push(scene + ' @ ' + at); const t = textOf(P), c = P.session.has(KEY) ? P.session.get(KEY) : null; if (t.trim() && plain ? c !== t : c !== null) broken.push(`${scene} @ ${at}: text ${JSON.stringify(t)}, copy ${JSON.stringify(c)}`); };
  const answered = (item, text) => ({ ...item, status: 'done', resolvedBy: 'reply', reply: { text } });
  { // A: the loss r6468 found — text typed AFTER a refusal rides the sign-in
    const session = new Map(), P = await page({ script, session, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readOf(ITEM())) });
    await P.wait(); step(P, 'A', 'open');
    await P.type('X'); step(P, 'A', 'typed');
    await P.click(P.button('Send')); step(P, 'A', 'refused as signed out');
    await P.type('X, and more typed after the refusal'); step(P, 'A', 'typed after the refusal');
    const R = await page({ script, session, answers: () => readOf(ITEM()) }); step(R, 'A', 'back from the sign-in');
    facts.A = R.box() ? R.box().value : null;
  }
  { // B: THE MUST — refused with X stored, signed in elsewhere, a cut press that LANDED, «It went through.», a reload
    const session = new Map(); let mode = 'out', item = ITEM();
    const P = await page({ script, session, answers: (pth, o) => { if (o.method !== 'POST') return readOf(item); if (mode === 'out') return { status: 401, body: {} }; item = answered(item, JSON.parse(o.body).text); return 'reject'; } });
    await P.wait(); await P.type('landed through a cut'); await P.click(P.button('Send')); step(P, 'B', 'refused as signed out');
    mode = 'in'; await P.wait(); await P.click(P.button('Send')); step(P, 'B', 'the cut press that landed');
    facts.Bsaid = /It went through\./.test(P.text());
    const R = await page({ script, session, answers: () => readOf(item) }); step(R, 'B', 'a reload');
    facts.B = R.text();
  }
  { // C: a cut press HELD (the hub still sending), the tab then discarded by the phone while the reply landed: the reload
    const session = new Map(); let item = ITEM();
    const P = await page({ script, session, answers: (pth, o) => (o.method === 'POST' ? 'reject' : readOf(item)) });
    await P.wait(); await P.type('held, then landed'); await P.click(P.button('Send')); step(P, 'C', 'the hold');
    facts.Chold = /may or may not have been sent/.test(P.text()) && !!P.button('Read it again');
    item = answered(item, 'held, then landed');
    const R = await page({ script, session, answers: () => readOf(item) }); step(R, 'C', 'the reload');
    facts.C = R.text();
  }
  for (const [name, fail] of [['no connection', 'reject'], ['a 500', { status: 500, body: { error: 'boom' } }], ['signed out', { status: 401, body: {} }]]) { // D: the return whose first read fails, then a reload
    const session = new Map([[KEY, 'kept across a failed read']]);
    const P = await page({ script, session, answers: () => fail }); step(P, 'D', `the return's read: ${name}`);
    const R = await page({ script, session, answers: () => readOf(ITEM()) }); step(R, 'D', `a reload after ${name}`);
    (facts.D = facts.D || []).push(R.box() ? R.box().value : null);
  }
  { // E: a reply landed by the press's own answer
    const session = new Map(); let item = ITEM();
    const P = await page({ script, session, answers: (pth, o) => { if (o.method !== 'POST') return readOf(item); item = answered(item, JSON.parse(o.body).text); return { status: 200, body: { ok: true } }; } });
    await P.wait(); await P.type('sent at once'); step(P, 'E', 'typed'); await P.click(P.button('Send')); step(P, 'E', 'sent');
    const R = await page({ script, session, answers: () => readOf(item) }); step(R, 'E', 'a reload');
    facts.E = R.text();
  }
  { // F: an item that is no plain ask — the copy goes, whatever was kept
    const session = new Map([[KEY, 'kept for an item that is no plain ask']]);
    const P = await page({ script, session, answers: () => readOf(ITEM({ action: { type: 'x' } }), { page: 'door', chips: [] }) }); step(P, 'F', 'the door', false);
  }
  { // G: typed, then cleared
    const session = new Map(), P = await page({ script, session, answers: () => readOf(ITEM()) });
    await P.wait(); await P.type('second thoughts'); step(P, 'G', 'typed'); await P.type(''); step(P, 'G', 'cleared');
  }
  { // H: Done with text in the box — the text was not sent, it stays (on screen and kept)
    const session = new Map(); let item = ITEM();
    const P = await page({ script, session, answers: (pth, o) => { if (o.method !== 'POST') return readOf(item); item = { ...item, status: JSON.parse(o.body).status }; return { status: 200, body: { ok: true } }; } });
    await P.wait(); await P.type('typed, then Done'); await P.click(P.button('Done')); step(P, 'H', 'marked done with text');
    facts.H = P.text();
  }
  { // I: the hold, then «Read it again» meets «signed out», then the return
    const session = new Map(); let mode = 'hold';
    const P = await page({ script, session, answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'reply_in_flight' } } : mode === 'out' ? { status: 401, body: {} } : readOf(ITEM())) });
    await P.wait(); await P.type('typed before the hold'); await P.click(P.button('Send')); step(P, 'I', 'the hold');
    mode = 'out'; await P.wait(); await P.click(P.button('Read it again')); step(P, 'I', 'the read signed out');
    facts.Iout = P.text();
    const R = await page({ script, session, answers: () => readOf(ITEM()) }); step(R, 'I', 'back');
    facts.I = R.box() ? R.box().value : null;
  }
  return { broken, facts, steps };
};
{
  const g = await mirrorScenes(SCRIPT);
  ok(!g.broken.length && g.steps.length >= 25, `r6468 THE MIRROR: after each of the ${g.steps.length} steps of nine scenes the stored copy IS the text the page holds (or absent: no text, or no plain ask)`, g.broken);
  ok(g.facts.A === 'X, and more typed after the refusal', 'r6468 (the loss): the text typed AFTER a refusal rides the sign-in, every word', g.facts.A);
  ok(g.facts.Bsaid && !g.facts.B.includes('What you typed, not sent'), 'r6468 THE MUST: refused with X stored, a cut press that LANDED says «It went through.»; a reload calls nothing «not sent»', g.facts.B.slice(-200));
  ok(g.facts.Chold && /It went through\./.test(g.facts.C) && !g.facts.C.includes('What you typed, not sent'), 'r6468 (the same family, the hold): a cut press held, the tab discarded while the reply landed — the reload finds the answer given IS the text it holds: «It went through.», nothing «not sent»', g.facts.C.slice(-200));
  ok(JSON.stringify(g.facts.D) === JSON.stringify(['kept across a failed read', 'kept across a failed read', 'kept across a failed read']), 'r6468: the return whose first read fails (no connection, a 500, signed out), then a reload — the text is back in the box', g.facts.D);
  ok(/Sent\./.test(g.facts.E) === false && !g.facts.E.includes('What you typed, not sent') && /Answered\./.test(g.facts.E) && !/elsewhere/.test(g.facts.E), 'a reply landed by the press\'s own answer: a reload calls nothing «not sent» and says «Answered.» (r6474 7: it cannot know «elsewhere»)', g.facts.E.slice(-200));
  ok(/Marked done\./.test(g.facts.H) && g.facts.H.includes('What you typed, not sent:') && g.facts.H.includes('typed, then Done'), 'Done with text in the box: the text was not sent — it stays on screen, kept', g.facts.H.slice(-200));
  ok(/Signed out/.test(g.facts.Iout) && g.facts.Iout.includes('typed before the hold') && g.facts.I === 'typed before the hold', 'a READ that meets «signed out» (the hold\'s «Read it again») shows the text under its sentence; back in the box after the return', g.facts.I);
  const r1 = await mirrorScenes(anchored(SCRIPT, 'typed = box.value; mirror(); ', 'typed = box.value; ', 'the mirror cut from the input'));
  ok(r1.broken.some((b) => b.startsWith('A @ typed after the refusal')) && r1.facts.A === 'X', 'RED (the mirror cut from the input): the invariant breaks at the typing, and the sign-in brings back only the text AT the refusal (r6468\'s loss)', r1.broken);
  const r2 = await mirrorScenes(anchored(SCRIPT, '    if (mirror) mirror();   // r6468: the stored copy follows the text at the end of EVERY draw\n', '', 'the mirror cut from the draw'));
  ok(r2.broken.some((b) => b.startsWith('B @ the cut press that landed')), 'RED (the mirror cut from the draw): the must\'s scene — «It went through.» cleared the text, the copy stayed', r2.broken);
  const r3 = await mirrorScenes(anchored(SCRIPT, ' || String(typed).trim() === given);', ');', 'the held text judged against the answer given cut'));
  ok(r3.facts.C.includes('What you typed, not sent'), 'RED (the held text not judged against the answer given): the reload after the hold calls the landed reply «not sent»', r3.facts.C.slice(-200));
  const r4 = await mirrorScenes(anchored(SCRIPT, "(!cur || cur.page === 'ask')", "(cur && cur.page === 'ask')", 'the copy removed before the page is known'));
  ok(r4.facts.D.every((x) => x === '') && r4.broken.some((b) => b.startsWith("D @ the return's read")), 'RED (the copy removed before a read has answered): the return whose read fails loses the text at the reload', r4.facts.D);
}
// r6474 THE LAW ABOUT WORDS: the page says «not sent» / «nothing was sent» ONLY where it KNOWS — (i) the closed draw, beside a held text that
// is not the answer given; (ii) a refusal the hub NAMED (a code of its own). Each numbered item a leg with a red able to fail, then the census
const NOT_SENT = /not sent|nothing was sent|not done/i;   // r6479 (d): a status press's «Not done» is the same claim
const landedAs = (item, text) => ({ ...item, status: 'done', resolvedBy: 'reply', reply: { text } });
const holdThen = async (script, after) => {   // a cut press that LANDED, held (its re-read cut too); then «Read it again» meets `after`
  let item = ITEM(), mode = 'first';
  const P = await page({ script, answers: (pth, o) => { if (o.method === 'POST') { item = landedAs(item, JSON.parse(o.body).text); return 'reject'; } return mode === 'first' ? readOf(item) : mode === 'cut' ? 'reject' : after; } });
  await P.wait(); await P.type('landed while the signal went'); mode = 'cut'; await P.click(P.button('Send'));
  const held = /may or may not have been sent/.test(P.text()) && !!P.button('Read it again');
  mode = 'after'; await P.wait(); await P.click(P.button('Read it again'));
  return { held, text: P.text() };
};
{
  // 1. THE MUST: the hold's «Read it again» meeting no connection, a 500, signed out — the text shown, nothing said about sending
  const roads = [['no connection', 'reject'], ['a 500', { status: 500, body: { error: 'boom' } }], ['signed out', { status: 401, body: {} }]];
  const seen = [];
  for (const [name, after] of roads) seen.push({ name, ...(await holdThen(SCRIPT, after)) });
  ok(seen.every((x) => x.held && !NOT_SENT.test(x.text) && x.text.includes('landed while the signal went')), 'r6474 1 (THE MUST): a cut press that LANDED, held, then «Read it again» meets no connection, a 500 or signed out — the text on screen, and nothing says «not sent»', seen.filter((x) => !x.held || NOT_SENT.test(x.text)).map((x) => x.name + ': ' + x.text.slice(-160)));
  ok(/What you typed:/.test(seen[0].text) && /What you typed:/.test(seen[1].text), 'r6474 1: on the failed-read draws the held text stands under «What you typed:» — a heading that claims nothing');
  const red = await holdThen(anchored(SCRIPT, "...kept('typedHead'), btn(w('retry')", "...kept('unsent'), btn(w('retry')", 'the failed read\'s heading put back to «not sent»'), 'reject');
  ok(NOT_SENT.test(red.text), 'RED (the failed read heads the text «not sent», the cure\'s own must): the landed reply is called «not sent»');
  // 8. the signed-out draw says it once: its own sentence, the text under no heading; «Signed out.» alone when nothing is held
  ok(/Signed out — what you typed is still here\./.test(seen[2].text) && !/What you typed/.test(seen[2].text), 'r6474 8: the signed-out draw says the text is here ONCE (its sentence; the text under no heading)', seen[2].text.slice(-160));
  const red8 = await holdThen(anchored(SCRIPT, "...kept(null), signInLink());", "...kept('typedHead'), signInLink());", 'the signed-out draw heads the text again'), { status: 401, body: {} });
  ok(/What you typed:/.test(red8.text), 'RED (a heading on the signed-out draw): it says the same thing twice');
}
{
  // 2. A READ's failure never speaks about sending: no connection at the first read is the read's own word
  const R0 = await page({ answers: () => 'reject' });
  ok(/No connection — it could not be read\. Try again\./.test(R0.text()) && !NOT_SENT.test(R0.text()) && !!R0.button('Try again'), 'r6474 2: a READ with no connection says its own word («it could not be read»), never «nothing was sent»', R0.text());
  const R1 = await page({ script: anchored(SCRIPT, "r.net ? w('readOffline') : r.d.code", "r.net ? w('pressAgain') : r.d.code", 'a press\'s word on the read'), answers: () => 'reject' });
  ok(NOT_SENT.test(R1.text()), 'RED (a press\'s word on the read): the read speaks about sending');
}
const okThenRead = async (script, read) => {   // a Send the hub answered ok; the read right after it meets `read`
  let item = ITEM(), after = false;
  const P = await page({ script, answers: (pth, o) => { if (o.method === 'POST') { item = landedAs(item, JSON.parse(o.body).text); after = true; return { status: 200, body: { ok: true } }; } return after ? read : readOf(item); } });
  await P.wait(); await P.type('it landed, then the signal went'); await P.click(P.button('Send'));
  return P.text();
};
{
  // 3. A press's outcome is not dropped by the read that follows: «Sent.» first, then the read's word
  const a = await okThenRead(SCRIPT, 'reject'), b = await okThenRead(SCRIPT, { status: 401, body: {} });
  ok(a.indexOf('Sent.') >= 0 && a.indexOf('Sent.') < a.indexOf('No connection — it could not be read.') && !NOT_SENT.test(a) && b.indexOf('Sent.') >= 0 && b.indexOf('Sent.') < b.indexOf('Signed out.') && !/what you typed/.test(b), 'r6474 3: an ok Send whose read fails says «Sent.» FIRST, then the read\'s own word (no connection; signed out — «Signed out.» alone, nothing is held)', { a, b });
  const r = await okThenRead(anchored(SCRIPT, "const first = note ? [el('p', 'note', note)] : [];", 'const first = [];', 'the press\'s outcome dropped by the read'), 'reject');
  ok(!r.includes('Sent.'), 'RED (the outcome dropped): the «Sent.» is gone behind the read\'s failure');
}
const serverError = async (script, read) => {   // a press the hub answered 502 with no code of its own; the fresh read meets `read`
  let mode = 'first';
  const P = await page({ script, answers: (pth, o) => (o.method === 'POST' ? { status: 502, body: {} } : mode === 'first' ? readOf(ITEM()) : read) });
  await P.wait(); await P.type('a server error, its fate unknown'); mode = 'after'; await P.click(P.button('Send'));
  return { text: P.text(), send: !!P.button('Send'), again: !!P.button('Read it again'), box: P.box() && P.box().value };
};
{
  // 4. A server error the hub did not NAME, whose fresh read fails (or still shows it open as shown): its fate is unknown — the hold
  const a = await serverError(SCRIPT, 'reject'), b = await serverError(SCRIPT, readOf(ITEM()));
  ok([a, b].every((x) => /The server answered with an error \(502\) — it may or may not have been sent\./.test(x.text) && !NOT_SENT.test(x.text) && !x.send && x.again && x.box === 'a server error, its fate unknown'), 'r6474 4: an unnamed server error — the read failing, or open as shown — holds: the honest sentence, «Read it again», no Send, the text kept', { a, b });
  const r = await serverError(anchored(SCRIPT, 'const known = stood(r0);', 'const known = !r0.net;', 'an unnamed error taken as named'), 'reject');
  ok(NOT_SENT.test(r.text) && r.send, 'RED (an unnamed server error taken as a named refusal): «Not sent — press again» with Send live');
}
const clearedWhileTyped = async (script) => {   // an ask cleared while a person typed: the 409 re-read finds it a door page
  let item = ITEM(), v = '';
  const P = await page({ script, answers: (pth, o) => { if (o.method === 'POST') { item = { ...item, clearedAt: 9 }; v = '-cleared'; return { status: 409, body: { code: 'changed_since_shown' } }; } return v ? readOf(item, { v, page: 'door', chips: [] }) : readOf(item); } });
  await P.wait(); await P.type('typed while it was cleared'); await P.click(P.button('Send'));
  return P;
};
{
  // 5. THE DOOR DRAW: the held text shown there, not dropped
  const P = await clearedWhileTyped(SCRIPT);
  ok(P.text().includes('What you typed:') && P.text().includes('typed while it was cleared') && !NOT_SENT.test(P.text()) && P.links().some((l) => l.href === '/'), 'r6474 5: an ask cleared while a person typed becomes a door page — the held text shown there under «What you typed:», the door beside it', P.text().slice(-200));
  const R = await clearedWhileTyped(anchored(SCRIPT, "parts.push(...kept('typedHead'), door()); return draw(...parts); }", 'parts.push(door()); return draw(...parts); }', 'the door draw drops the text'));
  ok(!R.text().includes('typed while it was cleared'), 'RED (the door draw without the held text): the text is gone from the screen');
}
const typedInFlight = async (script) => {   // words typed while the Send was in flight, then the hub answers ok
  let item = ITEM(), P = null;
  P = await page({ script, answers: (pth, o) => { if (o.method !== 'POST') return readOf(item); P.type('sent words, and more typed in flight'); item = landedAs(item, JSON.parse(o.body).text); return { status: 200, body: { ok: true } }; } });
  await P.wait(); await P.type('sent words'); await P.click(P.button('Send'));
  return P.text();
};
{
  // 6. An ok reply clears only what was sent: words typed in flight stay (and the closed draw says them, truthfully, as not sent)
  const t = await typedInFlight(SCRIPT);
  ok(/Sent\./.test(t) && t.includes('The answer given:') && t.includes('What you typed, not sent:') && t.includes('sent words, and more typed in flight'), 'r6474 6: words typed while the Send was in flight stay — the closed draw shows them as not sent, beside the answer given', t.slice(-220));
  const r = await typedInFlight(anchored(SCRIPT, "if (act === 'reply' && String(typed).trim() === String(value).trim()) typed = '';", "if (act === 'reply') typed = '';", 'every ok reply clears the whole text'));
  ok(!r.includes('more typed in flight'), 'RED (an ok reply clears the whole text): the words typed in flight are lost');
}
{
  // 7. «Answered.» — after a reload the page cannot know its own earlier reply from another device's
  const item = landedAs(ITEM(), 'an earlier reply');
  const P = await page({ answers: () => readOf(item) });
  ok(/Answered\./.test(P.text()) && !/elsewhere/.test(P.text()), 'r6474 7: an item answered by a reply the page did not send in this life reads «Answered.», never «elsewhere»', P.text().slice(-160));
  const R = await page({ script: anchored(SCRIPT, "answered: { en: 'Answered.'", "answered: { en: 'Answered elsewhere.'", 'the word back to «elsewhere»'), answers: () => readOf(item) });
  ok(/elsewhere/.test(R.text()), 'RED (the old word): «Answered elsewhere.» about a reply it cannot place');
}
{
  // THE CENSUS (r6474): every word of the page's table that says «not sent» / «nothing was sent», every line of the script that writes its key,
  // and every line that draws a word by a key it does not write — each a row naming (i), (ii) or why it draws none; a new site without a row is red
  const lawRows = [
    // the shell (U1) — r6479 (c): every CALL of named() and kept() is a row too (they draw a word through a variable)
    ["const kept = (head) => (typed.trim() ? [...(head ? [el('p', 'note', w(head))]", "the heading its caller writes — each call a row below"],
    ["const outWord = () => w(typed.trim() ? 'signedOut' : 'signedOutBare');", "draws none: two signed-out sentences"],
    ["const named = (r) => (W[r.d.code] ? w(r.d.code)", "(ii) a word by the hub's own code — each call a row below"],
    ["...kept(null), signInLink());", "the signed-out draw: the held text under no heading"],
    ["el('p', 'note', w('gone')), ...kept('typedHead'), door());", "a gone item (a read's, a press's): «What you typed:», a heading that claims nothing"],
    ["r.net ? w('readOffline') : r.d.code === 'todos-unread' ? w('readUnread') : named(r)), ...held0, ...kept('typedHead')", "a READ's own words: the item read answers agent_forbidden, todos-unread (its own word), not_found — none says «not sent»"],
    ["parts.push(...kept('typedHead'), door()); return draw(...parts); }", "the door draw: «What you typed:»"],
    ["parts.push(...kept('unsent'));", "(i) the closed draw: the held text is not the answer kept — the same text is cleared as «mine» just above"],
    ["return load(r.d.error || named(r));", "(ii) the hub's own words for its named «not on disk yet»"],
    ["    render(named(r));", "(ii) a press refused with a code of the hub's own below 500 (no code, a 5xx, a cut request re-read above)"],
    ["return render(r0.net ? w(reply ? 'offlinePress' : 'offlineStatus') : w(reply ? 'serverPress' : 'serverStatus'", "draws none: the hold's «may or may not»"],
    ["const said = r0.net || r0.d.code === 'send_failed' ? '' : named(r0)", "(ii) drawn only after a refusal the hub NAMED; its own «Not sent.» gives way to «press again»"],
    ["if (!r.ok) return render(and(w(reply ? 'pressAgain' : 'pressAgainStatus')));", "(ii) the re-read failed after a refusal the hub NAMED — an unknown fate holds just above"],
    ["render(cur.shown === shown ? and(w(reply ? 'pressAgain' : 'pressAgainStatus')) : w('changed'));", "(ii) still open as shown after a refusal the hub NAMED"],
    // U1b, the outbox card
    ["const outO = () => w((editing !== null && String(editing).trim()) || String(reason).trim() ? 'signedOut' : 'signedOutBare');", "draws none: two signed-out sentences"],
    ["const kv = (k, v) => { const row = el('p', 'detail', w(k) + ': ');", "draws none: a row's label (its value marked as the app marks it)"],
    ["w(idw.marking === 'marked' ? 'o_idMarked' : 'o_idUnknown')", "draws none: the identity warning, as the app words it (r6502)"],
    ["el('p', 'note', w(held.length ? 'signedOut' : 'signedOutBare'))", "draws none: two signed-out sentences"],
    ["el('p', 'note', r.net ? w('readOffline') : named(r)), ...(held.length", "a READ's own words: the outbox read answers agent_forbidden, not-found — none says «not sent»"],
    ["w(x.state === 'sent' ? 'o_alsoSent'", "draws none: another reply's state, the hub's record"],
    ["qt && (qt.author || qt.text) ? w(pk[1]", "draws none: where the reply lands"],
    ["if (p.decisionChanged && open) parts.push(kv('o_changed', w('o_changedV')));", "(ii) the hub's own record: who it notifies changed, and nothing went"],
    ["why: w(WHY[pr.uncheckedWhy] || 'y_none')", "draws none: why names were not checked"],
    ["w('o_notSent', { why: q.reason || q.state || '' })", "(ii) the hub's own answer names the draft's state"],
    ["if (c === 'changed-since-shown' || c === 'page-outdated') return loadO(W[c] ? w(c) : named(r), editing);", "(ii) refusals the hub NAMED, on the closed list"],
    ["if (c === 'mentions-changed') return loadO(w(c), editing !== text ? editing : null);", "(ii) a refusal the hub NAMED, on the closed list"],
    ["if (c === 'send-not-available') return loadO(named(r), editing);", "(ii) on the closed list: nothing was sent, the draft's state moved to failed, the card read again (r6481 (f), r6502 (f))"],
    ["lastHold = r0.net ? w(rej ? 'offlineStatus' : 'offlinePress') : w(rej ? 'serverStatus' : 'serverPress'", "draws none: the hold's «may or may not», the hub's own words inside"],
    ["    foryou: ['agent_forbidden',", "draws none: the For-you card's closed list of codes that prove nothing moved (r6481) — each code a row of the STOOD census"],
    ["    outbox: ['not-found',", "draws none: the outbox card's closed list (r6481) — each code a row of the STOOD census"],
    ["return loadO(w(r.d.state === 'withdrawn' ? 'o_withdrawn' : 'o_noLonger'), editing);", "draws none: the draft's state"],
    ["renderO(named(r));", "(ii) an Approve refused with a code of the hub's own below 500 (no code, a 5xx, a cut request re-read above); a Reject by its name"],
    ["const said = knownO ? named(r0) : '';", "(ii) only when the hub NAMED the refusal"],
    ["if (!r.ok) return renderO(said + ' ' + w(rej ? 'pressAgainStatus' : 'pressAgain'));", "(ii) the re-read failed after a code on the closed list — an unknown fate holds just above"],
    ["renderO(cur.shown === shown ? said + ' ' + w(rej ? 'pressAgainStatus' : 'pressAgain') : w('changed'));", "(ii) still awaiting as shown after a code on the closed list"],
    ["if (!r.ok && cur && cur.proposal) return renderO([lastHold || note, r.net ? w('readOffline') : named(r)].filter(Boolean).join(' ')", "a READ's own words beside the hold's sentence (r6508 (3)): the outbox read answers agent_forbidden, not-found — none says «not sent»"],
    ["if (note && note !== isO && ![w('changed'), w('changed-since-shown'), w('answered'), w('o_noLonger'), w('o_withdrawn'), w('o_sent')].includes(note))", "draws none: comparisons (the closed draw's end stands first, r6508 MUST B)"],
    // r6552: the ends of a closed send, the reaction's sentence, the identity sentence in the page's language, the edit that did not go
    ["const lostWords = (oc) => { const k = LOST[oc.kind];", "a LOST send in the app card's own sentences (r6552 M1): an unknown fate — never «not sent»"],
    ["const endOf = (p, oc) => (p.state === 'failed' ? w('o_notSent'", "(ii) r6552 M1: the hub's RECORD says failed — the send was refused, nothing went; the hub's own reason beside it"],
    ["return words ? w(words[tense],", "draws none: the app card's reaction sentences"],
    ["const inLang = (s) => (W[s] ? w(s) : String(s));", "draws none: an adapter's own identity sentence"],
    ["const head = { sent: 'o_wentOut', sending: 'o_willGo', failed: 'o_notWent'", "(ii) r6552: the heading by the RECORD's end — «what was not sent» only where the hub recorded the send failed"],
    ["else if (head && String(p.text || '').trim()) parts.push(el('p', 'note', w(head))", "the heading the row above picks, by the record's end"],
    ["if (p.state === 'sending' && idw0 && idw0.level === 'warn') parts.push(", "draws none: the identity warning's sentences, while a held send waits"],
    ["if (editing !== null && editing !== p.text && String(editing).trim()) parts.push(el('p', 'note', w('o_typedNotSent'))", "(i) r6552 (2): a CLOSED draft whose record holds what went (or that nothing went) — an edit typed here that is not its text did not go"],
    ["const vsaid = (r) => (W[r.d.code] ? w(r.d.code)", "draws none of «not sent» (B-3dc8 U3): a vault code on VAULT_NOTHING_MOVED only — vrefused and vunlock call it after that list, and no «not sent» word is a vault code"],
    // U2, the request cards
    ["    request: ['human_only',", "draws none: the request card's closed list (U2) — each code a row of the STOOD census"],
    ["const lineOf = (l) => (l && typeof l.key === 'string' && W[l.key] ? w(l.key, l.params || {}) : null);", "draws only a hub key the page's table holds — the request words, copied from the app's dictionaries (none says «not sent»)"],
    ["el('p', 'note', r.net ? w('readOffline') : named(r)), btn(w('retry'), () => loadR(note))", "a READ's own words: the request read answers human_only, cross_site, not-found — none says «not sent»"],
    ["w(q.kind === 'held' ? 'r_heldDoor' : 'r_manyDoor')", "draws none: the two doors"],
    ["el('p', 'note', w(!q.team ? 'r_grants' : q.team.lead ? 'r_grantsLead' : 'r_grantsMember'))", "draws none: what an Allow opens, for one conversation, a team's lead, a member of a team (row B-5418)"],
    ["btn(w(q.team.lead ? 'r_onlyLead' : 'r_onlyThis')", "draws none: the buttons' own words, the third one where one of a team asks (row B-5418)"],
    ["if (stood(r) && r.status < 500) return loadR(named(r));", "(ii) a code on the request card's closed list: the request read again, as it stands"],
    ["if (stood(r) && r.d.code === 'place_unread') return loadR(w('place_unread'));", "(ii) on the same closed list, behind a 503: the hub names it before it gives anything (row B-5418)"],
    ["return renderR(r0.net ? w('offlineStatus') : w('serverStatus', { why: W[r0.d.code] ? w(r0.d.code)", "draws none: the hold's «may or may not», the hub's own words inside"],
    ["const why = elsewhereR ? w(q.status === 'approved' ? 'r_alreadyApproved'", "draws none of «not sent» (r6663 (6)): the page's own words for a request decided elsewhere — already approved, denied or ended"],
    // P2 U2b, the frontend's pairing card
    ["el('p', 'note', r.net ? w('readOffline') : named(r)), btn(w('retry'), () => loadF(note))", "a READ's own words: the pairing request's read answers owner_only, request_ended — none says «not sent»"],
    ["if (stood(r) && r.status < 500) return loadF(named(r));", "(ii) a code on the frontend card's closed list: nothing was pinned or refused, the request read again"],
    ["renderF(r.net ? w('offlineStatus') : w('serverStatus', { why: W[r.d.code] ? w(r.d.code)", "draws none: the hold's «may or may not», the hub's own words inside"],
  ];
  const census = (script) => {
    const T = new Function(`return ${(script.match(/const W = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)();
    const says = Object.keys(T).filter((k) => NOT_SENT.test(T[k].en));
    const body = script.slice(script.indexOf('\n  };', script.indexOf('const W = {')) + 4);
    const sites = body.split('\n').filter((l) => says.some((k) => l.includes(`'${k}'`)) || /\bw\((?!['"])/.test(l) || /\b(named|kept)\(/.test(l));   // r6479 (c): the two helpers' calls too
    return { says, sites: sites.length, unrowed: sites.filter((l) => !lawRows.some(([a]) => l.includes(a))).map((l) => l.trim().slice(0, 140)), stale: lawRows.filter(([a]) => !script.includes(a)).map(([a]) => a) };
  };
  const c = census(SCRIPT);
  ok(c.says.length >= 3 && c.sites >= lawRows.length && !c.unrowed.length && !c.stale.length, `r6474 THE CENSUS: the ${c.says.length} words that say «not sent» (${c.says.join(', ')}) and the ${c.sites} lines that can draw them are rows of (i), (ii) or none`, c);
  const planted = census(SCRIPT.replace('  function say(', "  const lost = () => say(w('unsent'));\n  function say("));
  ok(planted.unrowed.length === 1 && planted.unrowed[0].includes("say(w('unsent'))"), 'RED (a planted line drawing «not sent» with no row): named by the census', planted.unrowed);
  const planted2 = census(SCRIPT.replace('  function say(', "  const lost2 = (r) => say(named(r));\n  function say("));
  ok(planted2.unrowed.length === 1 && planted2.unrowed[0].includes('say(named(r))'), 'RED (r6479 (c): a planted CALL of named() — the hub\'s «Not sent.» through a variable — with no row): named by the census', planted2.unrowed);
}
// r6479 (the last U1 round's smalls, U1b's follow): each a leg with a red able to fail
{
  // (a) the closed draw compares the held text with the item's KEPT reply, whatever closed the item: a cut press that landed while the item was
  // marked done elsewhere (the reopen's seconds) — the landed text is the answer, never «not sent»
  const doneElsewhere = async (script) => {
    let item = ITEM();
    const P = await page({ script, answers: (pth, o) => { if (o.method === 'POST') { item = { ...item, status: 'done', resolvedBy: 'user', reply: { text: JSON.parse(o.body).text } }; return 'reject'; } return readOf(item); } });
    await P.wait(); await P.type('landed while it was marked done'); await P.click(P.button('Send'));
    return P.text();
  };
  const a = await doneElsewhere(SCRIPT);
  ok(!NOT_SENT.test(a) && /It went through\./.test(a) && a.includes('The answer given:'), 'r6479 (a): a cut press that landed while the item was marked done elsewhere — the held text IS the kept reply: «It went through.», nothing «not sent»', a.slice(-200));
  const ar = await doneElsewhere(anchored(SCRIPT, "const given = it.reply ? String(it.reply.text || '').trim() : '';", "const given = it.resolvedBy === 'reply' && it.reply ? String(it.reply.text || '').trim() : '';", 'the kept reply read only when a reply closed the item'));
  ok(NOT_SENT.test(ar), 'RED (the kept reply read only when a reply closed it): the landed text called «not sent» under «The answer given»');
  // (b) on the page: an answer with no code of the hub's own is a fate the page cannot know — re-read, and hold while the item stands as shown
  const noCode = async (script, button) => {
    let mode = 'first';
    const P = await page({ script, answers: (pth, o) => (o.method === 'POST' ? { status: 400, body: { error: 'something broke after it was done' } } : mode === 'first' ? readOf(ITEM()) : readOf(ITEM())) });
    await P.wait(); if (button === 'Send') await P.type('a reply, its fate unknown'); mode = 'after'; await P.click(P.button(button));
    return { text: P.text(), send: !!P.button('Send'), again: !!P.button('Read it again'), gets: P.calls.filter((c) => c.method === 'GET').length };
  };
  const b1 = await noCode(SCRIPT, 'Send'), b2 = await noCode(SCRIPT, 'Done');
  ok(b1.gets === 2 && b1.again && !b1.send && /The server answered with an error \(something broke after it was done\) — it may or may not have been sent\./.test(b1.text) && !NOT_SENT.test(b1.text), 'r6479 (b): a reply answered with NO code of the hub\'s own (a 400) — ONE re-read, the hold, no Send', b1);
  ok(b2.again && /it may or may not have been done\./.test(b2.text) && !/sent/.test(b2.text.replace('Sent', '')) && !NOT_SENT.test(b2.text), 'r6479 (b) + (d): a Done answered with no code — the hold says «it may or may not have been done», never «sent»', b2);
  const br = await noCode(anchored(SCRIPT, "if (r.net || r.status >= 500 || !stood(r)) return recheck(r, reply);", "if (r.net || r.status >= 500) return recheck(r, reply);", 'an answer with no code taken as a refusal'), 'Send');
  ok(br.send && br.gets === 1, 'RED (an answer with no code taken as a refusal): «Refused» drawn with Send live, nothing re-read');
  // (d) a status press refused by a NAMED code, its re-read failing: «Not done», never «Not sent»; a read refused as the tray unread, right after «Sent.»: the read's own word
  const namedDone = async (script) => {
    let mode = 'first';
    const P = await page({ script, answers: (pth, o) => (o.method === 'POST' ? { status: 503, body: { code: 'todos-unread', error: 'held' } } : mode === 'first' ? readOf(ITEM()) : 'reject') });
    await P.wait(); mode = 'after'; await P.click(P.button('Done'));
    return P.text();
  };
  const d1 = await namedDone(SCRIPT);
  ok(/Not done — press again when ready\./.test(d1) && !/Not sent/.test(d1), 'r6479 (d): a Done refused by a NAMED code whose re-read fails says «Not done — press again», never «Not sent»', d1.slice(-160));
  const d1r = await namedDone(anchored(SCRIPT, "if (!r.ok) return render(and(w(reply ? 'pressAgain' : 'pressAgainStatus')));", "if (!r.ok) return render(and(w('pressAgain')));", 'the reply\'s word on a Done'));
  ok(/Not sent/.test(d1r), 'RED (the reply\'s word on a Done): «Not sent» about a Done');
  const unread = async (script) => { let item = ITEM(), after = false; const P = await page({ script, answers: (pth, o) => { if (o.method === 'POST') { item = landedAs(item, JSON.parse(o.body).text); after = true; return { status: 200, body: { ok: true } }; } return after ? { status: 503, body: { code: 'todos-unread', error: 'held' } } : readOf(item); } }); await P.wait(); await P.type('it landed, then the tray was held'); await P.click(P.button('Send')); return P.text(); };
  const d2 = await unread(SCRIPT);
  ok(d2.indexOf('Sent.') >= 0 && /The tray cannot be read right now — try again in a moment\./.test(d2) && !/nothing changed/.test(d2), 'r6479 (d): «Sent.», then a read refused as the tray unread says the read\'s own word — never «nothing changed» beside «Sent.»', d2.slice(-160));
  const d2r = await unread(anchored(SCRIPT, "r.d.code === 'todos-unread' ? w('readUnread') : named(r)", 'named(r)', 'the read\'s own word for the unread tray cut'));
  ok(/nothing changed/.test(d2r), 'RED (the read\'s own word cut): «nothing changed» beside «Sent.»');
  // (e) an Undo pressed while signed out: the sentence AND the sign-in link on the closed card
  const undoOut = async (script) => {
    let item = ITEM(), mode = 'in';
    const P = await page({ script, answers: (pth, o) => { if (o.method === 'POST') { if (mode === 'out') return { status: 401, body: {} }; item = { ...item, status: JSON.parse(o.body).status }; return { status: 200, body: { success: true } }; } return readOf(item); } });
    await P.wait(); await P.click(P.button('Done')); mode = 'out'; await P.wait(); await P.click(P.button('Undo'));
    return { text: P.text(), links: P.links() };
  };
  const e = await undoOut(SCRIPT);
  ok(/Signed out\./.test(e.text) && e.links.some((l) => l.text === 'Sign in' && l.href === '/login#foryou/ut-abc'), 'r6479 (e): an Undo refused as signed out — «Signed out.» and «Sign in» back to this card, on the closed card', e);
  const er = await undoOut(anchored(SCRIPT, "      if (extra) parts.push(extra);   // r6479 (e)", "      // r6479 (e)", 'the closed draw without its extra'));
  ok(!er.links.some((l) => l.text === 'Sign in'), 'RED (the closed draw drops its extra): signed out with no way to sign in');
}
// r6481 MUST 1: THE CLOSED LISTS — each code a page holds as «nothing moved» is a row with the route line that answers it BEFORE any
// effect; the page's lists equal the rows; a row whose line left its file is red; a code planted in a list with no row is named
{
  const STOOD_ROWS = [
    ['foryou', 'agent_forbidden', 'src/routes/user-todos-reply.js', "fail(res, 'agent_forbidden', 'a reply is the user"],
    ['foryou', 'todos-unread', 'src/routes/user-todos-reply.js', "fail(res, 'todos-unread', userTodos.unreadRefusal('a reply'))"],
    ['foryou', 'not_found', 'src/routes/user-todos-reply.js', "if (!item) return fail(res, 'not_found', 'item not found');"],
    ['foryou', 'changed_since_shown', 'src/routes/user-todos-reply.js', "fail(res, 'changed_since_shown', 'what this card showed"],
    ['foryou', 'reply_in_flight', 'src/routes/user-todos-reply.js', "if (replying.has(item.id)) return fail(res, 'reply_in_flight',"],
    ['foryou', 'bad_image', 'src/routes/user-todos-reply.js', "code: 'bad_image'"],
    ['foryou', 'empty', 'src/inbox-reply.js', "if (!text) return { ok: false, code: 'empty'"],
    ['foryou', 'too_long', 'src/inbox-reply.js', "return { ok: false, code: 'too_long', why: `The reply is"],
    ['foryou', 'no_live_session', 'src/routes/user-todos-reply.js', "const code = r && r.code === 'no_session' ? 'no_live_session' : (r && r.code) || 'send_failed';"],
    ['foryou', 'not_chat', 'src/server/user-input.js', "if (!(session.pty && session.mode === 'chat')) return { ok: false, code: 'not_chat'"],
    ['foryou', 'send_failed', 'src/server/user-input.js', "return { ok: false, code: 'send_failed', error: 'writing to the session failed: '"],
    ['foryou', 'send_failed', 'src/routes/user-todos-reply.js', ": { error: e.message, code: 'send_failed' }"],
    ['foryou', 'resume_failed', 'src/routes/user-todos-reply.js', "if (!o || !o.ok) return fail(res, 'resume_failed',"],
    ['foryou', 'decision_row', 'src/user-todos.js', "{ code: 'decision_row',"],
    ['foryou', 'decision_final', 'src/user-todos.js', "{ code: 'decision_final',"],
    ['foryou', 'too_large', 'src/server/user-input.js', "return { ok: false, code: 'too_large', error: refusal"],
    ['foryou', 'input_rejected', 'src/server/user-input.js', "return { ok: false, code: 'input_rejected', error: e.message };"],
    ['foryou', 'stopped_first', 'src/server/user-input.js', "if (T && T.stopped) return { ok: false, code: 'stopped_first'"],   // «big message» (B-574d): before anything is written
    ['foryou', 'not_stored', 'src/server/user-input.js', "return { ok: false, code: 'not_stored', i18n:"],
    ['request', 'human_only', 'src/routes/channels.js', "if (!who.ok) return bad(res, 403, DECIDE_REFUSED[who.code] || DECIDE_REFUSED.cross_site, { code: who.code });"],
    ['request', 'cross_site', 'src/routes/channels.js', "if (!who.ok) return bad(res, 403, DECIDE_REFUSED[who.code] || DECIDE_REFUSED.cross_site, { code: who.code });"],
    ['request', 'bad-request', 'src/routes/channels.js', "if (v !== 'approve' && v !== 'deny') return bad(res, 400, 'verdict must be approve or deny', { code: 'bad-request' });"],
    ['request', 'host-not-served', 'src/routes/channels.js', "e.status = 501; e.code = 'host-not-served';"],
    ['request', 'not-found', 'src/server/channels-access.js', "if (!en) { settleItems(openItemsOf(requestId), 'gone'); return { ok: false, code: 'not-found', error: 'No such request' }; }"],   // r8831 (3): no request moved; its stranded item leaves
    ['request', 'bad-state', 'src/server/channels-access.js', "if (req.status !== 'open') { settleItems([req.todoId], req.status === 'approved' ? 'allowed' : 'denied'); return { ok: false, code: 'bad-state', error: `request already ${req.status}` }; }"],   // r8831 (3): no request moved; its item takes the decision it had
    ['request', 'expired', 'src/server/channels-access.js', "const expiredRefusal = (r) => { const end = askEndOf(r); return { ok: false, code: 'expired'"],
    ['request', 'bad-grant', 'src/server/channels-access.js', "{ ok: false, code: 'bad-grant', error: v.error }"],
    ['request', 'place_moved', 'src/team-answer.js', "if (wordOf(now) !== place) return no('place_moved', { team: now }); }"],   // row B-5418: judged before the grant is made
    ['request', 'place_unread', 'src/team-answer.js', "if (now === undefined) return no('place_unread');"],
    ['outbox', 'not-found', 'src/server/channels-outbound.js', "if (!p0) return { ok: false, code: 'not-found', error: 'no such proposal' };"],
    ['outbox', 'bad-state', 'src/server/channels-outbound.js', "code: 'bad-state', error: `proposal is ${p0.state}, not awaiting approval`"],
    ['outbox', 'page-outdated', 'src/server/channels-outbound.js', "return { ok: false, code: 'page-outdated'"],
    ['outbox', 'changed-since-shown', 'src/server/channels-outbound.js', "if (String(shown) !== now0) return { ok: false, code: 'changed-since-shown'"],
    ['outbox', 'bad-proposal', 'src/server/channels-outbound.js', "code: 'bad-proposal', error: 'a recall has no text to edit"],
    ['outbox', 'wake-count-mismatch', 'src/server/channels-outbound.js', "code: (v && v.code) || 'wake-count-mismatch'"],
    ['outbox', 'rate-floor', 'src/server/channels-outbound.js', "return { ok: false, code: 'rate-floor'"],
    ['outbox', 'mentions-changed', 'src/server/channels-outbound.js', "return { ok: false, code: 'mentions-changed', why: 'mentions-changed'"],
    ['outbox', 'send-not-available', 'src/server/channels-outbound.js', "return { ok: false, code: 'send-not-available', why, error: `cannot send now: ${why}`"],
    ['outbox', 'placement-not-offered', 'src/server/channels-outbound.js', "return { ok: false, code: 'placement-not-offered'"],
    ['outbox', 'attachments-not-sendable', 'src/server/channels-outbound.js', "code: 'attachments-not-sendable', why: 'attachments-not-sendable'"],
    ['outbox', 'bad-request', 'src/routes/channels.js', "code: 'bad-request', why: 'shown-required'"],
    ['outbox', 'host-not-served', 'src/routes/channels.js', "e.status = 501; e.code = 'host-not-served';"],
    ['outbox', 'unavailable', 'src/routes/channels.js', "err.status = 503; err.code = 'unavailable';"],
    // P2 U2b: the frontend card's pin and refuse — each refusal before any row or request moves
    ['frontend', 'owner_only', 'src/routes/frontends.js', "res.status(403).json({ ok: false, code: 'owner_only', error: why === 'bearer'"],
    ['frontend', 'no_press', 'src/server/frontends-store.js', "{ ok: false, code: 'no_press', error: 'only a press on the person"],
    ['frontend', 'request_ended', 'src/server/frontends-store.js', "if (!q || q.state !== 'pending') return Promise.resolve({ ok: false, code: 'request_ended'"],
    ['frontend', 'bad_limit', 'src/server/frontends-store.js', "return Promise.resolve({ ok: false, code: 'bad_limit', error: `a whole number of requests a minute"],
    ['frontend', 'too_many', 'src/server/frontends-store.js', "return Promise.resolve({ ok: false, code: 'too_many', error: `at most ${LIMITS.pinned} paired frontends` });"],
  ];
  const stoodCensus = (script) => {
    const lists = new Function(`return ${(script.match(/const STOOD = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)() || {};
    const out = [];
    for (const kind of Object.keys(lists)) for (const code of lists[kind]) if (!STOOD_ROWS.some(([k, c]) => k === kind && c === code)) out.push(`${kind}:${code} has no row`);
    for (const [kind, code, file, line] of STOOD_ROWS) { if (!(lists[kind] || []).includes(code)) out.push(`${kind}:${code} is a row the page does not hold`); if (!read(file).includes(line)) out.push(`${kind}:${code} — its line left ${file}`); }
    return out;
  };
  const sc = stoodCensus(SCRIPT);
  ok(!sc.length, `r6481 MUST 1 THE CLOSED LISTS: each of the ${STOOD_ROWS.length} rows is a code the page holds as «nothing moved», with the route line that answers it before any effect`, sc);
  const planted = stoodCensus(SCRIPT.replace("    foryou: ['agent_forbidden',", "    foryou: ['made_up_code', 'agent_forbidden',"));
  ok(planted.length === 1 && /made_up_code has no row/.test(planted[0]), 'RED (a code planted in the list with no route line): named', planted);
  // MUST 1 on the For-you card: a code the list lacks is the hold, never «Refused» with Send live
  const off = async (script) => { let mode = 'first'; const P = await page({ script, answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'brand_new_code', error: 'something new' } } : readOf(ITEM())) }); await P.wait(); await P.type('a reply, its fate unknown'); mode = 'after'; await P.click(P.button('Send')); return { text: P.text(), send: !!P.button('Send'), again: !!P.button('Read it again') }; };
  const o1 = await off(SCRIPT);
  ok(!o1.send && o1.again && !NOT_SENT.test(o1.text), 'r6481 MUST 1 on the For-you card: a code the closed list lacks (409 «brand_new_code») — the hold, no Send', o1);
  const o1r = await off(anchored(SCRIPT, "if (r.net || r.status >= 500 || !stood(r)) return recheck(r, reply);", "if (r.net || r.status >= 500 || !r.d.code) return recheck(r, reply);", 'any code taken as a refusal'));
  ok(o1r.send && !o1r.again, 'RED (any code taken as a refusal, the tip): «Refused» drawn with Send live');
  // r6488 (1): a failed read keeps the card it already holds on screen, under the failure line
  const keepCard = async (script) => { let item = ITEM(), after = false; const P = await page({ script, answers: (pth, o) => { if (o.method === 'POST') { item = landedAs(item, JSON.parse(o.body).text); after = true; return { status: 200, body: { ok: true } }; } return after ? 'reject' : readOf(item); } }); await P.wait(); await P.type('sent, then the signal went'); await P.click(P.button('Send')); return P.text(); };
  const kc = await keepCard(SCRIPT);
  ok(kc.indexOf('No connection — it could not be read.') >= 0 && kc.indexOf('No connection — it could not be read.') < kc.indexOf('Ship it') && kc.includes('line one'), 'r6488 (1): a failed read keeps the question and its detail on screen, under the failure line', kc.slice(0, 220));
  const kcr = await keepCard(anchored(SCRIPT, 'const held0 = cur ? headOf(cur.item || {}) : [];', 'const held0 = [];', 'the held card dropped at a failed read'));
  ok(!kcr.includes('Ship it'), 'RED (the held card dropped, the tip): the question leaves the screen');
  // r6488 (2): a cleared ask is worded from the page's own table; the row is the hub's own placeholder (src/record-clear.js), its zh and ja the app's
  const CLR = (read('src/record-clear.js').match(/const CLEARED_TEXT = "([^"]+)";/) || [])[1];
  const cl = await page({ lang: 'zh', answers: () => readOf(ITEM({ text: CLR, detail: CLR, clearedAt: 9 }), { page: 'door', chips: [] }) });
  ok(!!CLR && cl.text().includes('已按用户要求清除') && !cl.text().includes(CLR), 'r6488 (2): a cleared ask on a Chinese page reads «已按用户要求清除», never the hub\'s English placeholder', cl.text().slice(0, 160));
  const clr = await page({ lang: 'zh', script: anchored(SCRIPT, "cleared ? w('cleared') : it.text || ''", "it.text || ''", 'the cleared word cut'), answers: () => readOf(ITEM({ text: CLR, clearedAt: 9 }), { page: 'door', chips: [] }) });
  ok(clr.text().includes(CLR), 'RED (the cleared word cut, the tip): the English placeholder on a Chinese page');
}
// r6458's smalls (b)–(e), as r6468 left them
{
  // (b) an expired ask says so — the store closes it as done with its own word
  const E = await page({ answers: () => readOf(ITEM({ status: 'done', resolvedBy: 'expired' })) });
  ok(/It expired unanswered\./.test(E.text()) && !/Marked done/.test(E.text()), 'r6458 (b): an expired ask (status done, resolved-by «expired») reads «It expired unanswered.»');
  // (c) ONE accent action in the refused press's state: the sign-in link
  const C = await page({ answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readOf(ITEM())) });
  await C.wait(); await C.type('x'); await C.click(C.button('Send'));
  const mains = C.nodes().filter((n) => String(n.className).split(' ').includes('main')).map((n) => n.textContent);
  ok(JSON.stringify(mains) === JSON.stringify(['Sign in']), 'r6458 (c): signed out after a press, the ONE accent action is «Sign in» (Send plain)', mains);
  // (d) a notice the tray itself files is anonymous
  const T = await page({ answers: () => readOf(ITEM({ kind: 'notice', by: 'system', sessionName: 'For you', text: 'A sync finished.' }), { page: 'door', chips: [] }) });
  const V = await page({ answers: () => readOf(ITEM({ kind: 'notice', by: 'system', sessionName: 'Vault', text: 'A key was used.' }), { page: 'door', chips: [] }) });
  const own = (read('src/user-todos.js').match(/kind: 'notice', urgency: 'high', by: 'system', sessionName: '([^']+)'/) || [])[1];
  ok(/A notice/.test(T.text()) && !/A notice from/.test(T.text()) && /A notice from Vault/.test(V.text()) && own === 'For you' && SCRIPT.includes("it.sessionName !== 'For you'"), 'r6458 (d) as r6468 narrowed it: anonymous ONLY under the tray\'s own name (the store files its own notice as «For you», read from src/user-todos.js); every other part keeps its name («A notice from Vault»)', own);
  // (e) «Dismissed.» and the arming note's red twin
  let di = ITEM();
  const Ds = await page({ answers: (pth, o) => { if (o.method === 'POST') { di = { ...di, status: JSON.parse(o.body).status, resolvedBy: 'user' }; return { status: 200, body: { success: true } }; } return readOf(di); } });
  await Ds.wait(); await Ds.click(Ds.button('Dismiss'));
  ok(Ds.posts()[0].body.status === 'dismissed' && /Dismissed\./.test(Ds.text()) && !!Ds.button('Undo'), 'r6458 (e): Dismiss draws «Dismissed.» with Undo');
  const noRemove = anchored(SCRIPT, "const a = root.querySelector('.armnote'); if (a) a.remove();", '', 'the arming note\'s removal cut');
  const A2 = await page({ script: noRemove, answers: () => readOf(ITEM()) });
  await A2.click(A2.button('Send')); await A2.wait();
  ok(/Just appeared/.test(A2.text()), 'RED twin (r6458 (e)): with the removal cut, «Just appeared» stays after the buttons wake');
}
// r6440 THE MUST: the page's OWN landed reply is never called «not sent» — «mine» is judged in the one closed draw both roads reach
const mineRoad = async (script, road) => {
  let item = ITEM(), gets = 0, posted = false;
  const P = await page({ script, answers: (pth, o) => {
    if (o.method === 'POST') { posted = true; const text = JSON.parse(o.body).text; item = { ...item, _landed: text }; return road === 'cut' ? 'reject' : { status: 409, body: { code: 'changed_since_shown' } }; }
    gets++;
    const landed = posted && (road === 'changed' || gets > 2);   // the cut road: the re-read right after the cut still finds it open (the hub still sending)
    return readOf(landed ? { ...ITEM(), status: 'done', resolvedBy: 'reply', reply: { text: item._landed } } : ITEM());
  } });
  await P.wait(); await P.type('the reply that landed'); await P.click(P.button('Send'));
  if (road === 'cut') { await P.wait(); await P.click(P.button('Read it again')); }
  return P;
};
{
  const cut = await mineRoad(SCRIPT, 'cut'), changed = await mineRoad(SCRIPT, 'changed');
  ok(/It went through\./.test(cut.text()) && !cut.text().includes('What you typed, not sent') && /It went through\./.test(changed.text()) && !changed.text().includes('What you typed, not sent'),
    'r6440 THE MUST: a cut press, the hold, «Read it again» finding the item answered by THIS page\'s text ⇒ «It went through.», no «not sent» block — and the «changed» road (the first send landed) the same', { cut: cut.text().slice(-160), changed: changed.text().slice(-160) });
  const tip = anchored(anchored(SCRIPT, "      if (mine && String(typed).trim() === given) typed = '';\n", '', 'the closed draw\'s clear of the sent text cut'), "const is = mine ? w('wentThrough') : ", 'const is = ', 'the closed draw\'s «mine» cut (the tip before cure 2)');
  const R = await mineRoad(tip, 'changed');
  ok(R.text().includes('What you typed, not sent') && !/It went through/.test(R.text()), 'RED (the tip\'s draw): the same «changed» road calls the page\'s own landed reply «not sent»');
}
{
  // r6440 (2): the app's own card says the new refusal through t(r.error) — the route's exact words have their zh and ja rows
  const RT = read('src/routes/user-todos-reply.js'), words = (RT.match(/fail\(res, 'reply_in_flight', '([^']+)'\)/) || [])[1];
  const row = (f) => read(f).includes('\n  ' + JSON.stringify(words) + ': ');
  ok(!!words && row('src/lib/i18n-zh.js') && row('src/lib/i18n-ja.js'), 'r6440 (2): the reply_in_flight refusal\'s exact words are a row in the app\'s zh and ja dictionaries (the app card\'s t(r.error) reads them)', words);
  // B-574d «big message» (round 438): the two refusals a message that is stored first can meet are rows of the page's table — the app's own sentences,
  // each language. RED: the table without a row, or with another sentence, is named
  const TB = new Function(`return ${(SCRIPT.match(/const W = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)(), UIN = read('src/server/user-input.js');
  const keyOf = (code) => (UIN.match(new RegExp(`code: '${code}', i18n: \\{ key: '([^']+)'`)) || [])[1];
  const inApp = (f, k) => { const at = '  ' + JSON.stringify(k) + ': ', l = read(f).split('\n').find((x) => x.startsWith(at)); return l ? JSON.parse((l.slice(at.length).match(/^"(?:[^"\\]|\\.)*"/) || ['null'])[0]) : null; };
  const off = (tbl) => ['stopped_first', 'not_stored'].filter((c) => { const k = keyOf(c), r = tbl[c]; return !(k && r && r.en === k && r.zh && r.zh === inApp('src/lib/i18n-zh.js', k) && r.ja && r.ja === inApp('src/lib/i18n-ja.js', k)); });
  ok(!off(TB).length, 'round 438: «you pressed Stop» and «the storage did not take it» — the page says them in its language, in the app\'s sentences', off(TB));
  ok(off({ ...TB, stopped_first: undefined }).join() === 'stopped_first' && off({ ...TB, not_stored: { ...TB.not_stored, ja: 'x' } }).join() === 'not_stored', 'RED: a table without the row, or with another sentence, is named');
}
// r6423's cure: the legs the round found missing, each red where a red can be planted
const changedThenResolved = async (script) => {
  let item = ITEM();
  const P = await page({ script, answers: (p, o) => { if (o.method !== 'POST') return readOf(item); item = { ...item, status: 'done', resolvedBy: 'agent' }; return { status: 409, body: { code: 'changed_since_shown' } }; } });
  await P.wait(); await P.type('a long reply typed on the bus'); await P.click(P.button('Send'));
  return P;
};
{
  const P = await changedThenResolved(SCRIPT);
  ok(/Marked done\./.test(P.text()) && !/It changed since you saw it/.test(P.text()) && P.text().includes('What you typed, not sent:') && P.text().includes('a long reply typed on the bus') && !P.box(), 'MUST 1: a «changed» whose fresh read finds the item closed elsewhere — it says what it IS («Marked done.», r6453 (1)) and the typed reply STAYS ON SCREEN under «What you typed, not sent:», beside the door');
  const tip = anchored(SCRIPT, "      parts.push(...kept('unsent'));   // r6423 MUST 1: what was typed and not sent stays on screen — r6474 (i): the one draw that KNOWS\n", '', 'the unsent text taken out (the tip)');
  const R = await changedThenResolved(tip);
  ok(!R.text().includes('a long reply typed on the bus'), 'RED (the tip\'s draw): the same «changed» — the typed reply is gone from the screen');
}
const redrawArming = async (script) => {
  let v = '';
  const P = await page({ script, answers: (p, o) => { if (o.method !== 'POST') return readOf(ITEM(), { v }); if (!v) { v = '-v2'; return { status: 409, body: { code: 'changed_since_shown' } }; } return { status: 200, body: { ok: true } }; } });
  await P.wait(); await P.type('x'); await P.click(P.button('Send'));
  const before = P.posts().length; await P.click(P.button('Send'));
  return { P, held: P.posts().length === before && /Just appeared/.test(P.text()) };
};
{
  const a = await redrawArming(SCRIPT);
  ok(a.held, 'item 5: a press straight after the «it changed» REDRAW is held (the arming runs after EVERY draw, not only the first)');
  const once = anchored(SCRIPT, 'armedAt = Date.now() + ARM_MS;', 'armedAt = armedAt || Date.now() + ARM_MS;', 'a draw that arms only once');
  const b = await redrawArming(once);
  ok(!b.held, 'RED (a draw that arms only once): the same press after the redraw is sent');
}
{
  const G = await page({ answers: () => ({ status: 401, body: { error: 'unauthorized' } }) });
  ok(/Signed out/.test(G.text()) && G.links().some((l) => l.href === '/login#foryou/ut-abc'), 'a 401 on the FIRST read: «signed out» and a sign-in link back to this card');
  let item = ITEM(), mode = 'fail';
  const P = await page({ answers: (p, o) => {
    if (o.method === 'POST') return { status: 500, body: { code: 'send_failed', error: 'boom' } };
    if (mode === 'readfail') return { status: 503, body: { code: 'todos-unread', error: 'held' } };
    if (mode === 'other') return readOf({ ...item, status: 'done', resolvedBy: 'reply', reply: { text: 'another device said no' } });
    if (mode === 'moved') return readOf(item, { v: '-moved' });
    return readOf(item);
  } });
  await P.wait(); await P.type('my answer'); mode = 'readfail'; await P.click(P.button('Send'));
  ok(P.text().includes('Not sent — press again when ready.') && P.box().value === 'my answer', 'the re-read FAILS after a 500: «press again», the card and the text kept');
  mode = 'moved'; await P.wait(); await P.click(P.button('Send'));
  ok(/It changed since you saw it/.test(P.text()) && P.box().value === 'my answer', 'the re-read finds the digest MOVED: «it changed», the text back in the box');
  mode = 'other'; await P.wait(); await P.click(P.button('Send'));
  ok(/Answered\./.test(P.text()) && P.text().includes('The answer given:') && !/It went through/.test(P.text()) && P.text().includes('my answer') && P.text().includes('another device said no'), 'the re-read finds ANOTHER device\'s reply: «answered elsewhere» (r6423 (c): «it went through» only for the text this page sent) — the typed text still on screen');
}
{
  const P = await page({ answers: (p, o) => (o.method === 'POST' ? { status: 409, body: { code: 'reply_in_flight', error: 'still sending' } } : readOf(ITEM())) });
  await P.wait(); await P.type('the same words'); await P.click(P.button('Send'));
  ok(/A reply to this is still being sent — read it again in a moment\./.test(P.text()) && !P.button('Send') && !P.button('Yes') && !!P.button('Read it again') && P.box().value === 'the same words', 'MUST 2: a reply still in flight — said by its word, NOTHING to press but «Read it again» (no Send, no chip), the text kept');
  const N = await page({ answers: (p, o) => (o.method === 'POST' ? { status: 404, body: { code: 'not_found' } } : readOf(ITEM())) });
  await N.wait(); await N.click(N.button('Done'));
  ok(/This item is gone/.test(N.text()) && !N.button('Send') && N.links().some((l) => l.href === '/'), 'a press answered 404 not found (r6423 (b)): «gone» and the door — no live Send over a stale card');
  let item = ITEM();
  const D = await page({ answers: (p, o) => { if (o.method === 'POST') { item = { ...item, status: 'done', resolvedBy: 'user' }; return { status: 503, body: { code: 'todos-not-on-disk', error: 'The change is made, but it is not saved to disk yet.' } }; } return readOf(item); } });
  await D.wait(); await D.click(D.button('Done'));
  ok(/The change is made, but it is not saved to disk yet\./.test(D.text()) && !/Answered\./.test(D.text()) && !!D.button('Undo'), 'the person\'s own Done answered «not on disk yet» (r6423 (a)): the hub\'s own words and Undo — never «answered elsewhere»');
  let it2 = ITEM();
  const S = await page({ answers: (p, o) => { if (o.method === 'POST') { it2 = { ...it2, status: 'done', resolvedBy: 'reply', reply: { text: 'ok' } }; return { status: 200, body: { ok: true, written: false, warning: 'Sent, but not on disk yet.' } }; } return readOf(it2); } });
  await S.wait(); await S.type('ok'); await S.click(S.button('Send'));
  ok(/Sent\. Sent, but not on disk yet\./.test(S.text()), 'a reply sent with the hub\'s warning (written: false): the warning is shown beside «Sent.»');
}
{
  const P = await page({ answers: () => readOf(ITEM({ action: { type: 'vault-run-ask' } }), { page: 'door', chips: [] }) });
  ok(/This kind of item is answered in VibeSpace\./.test(P.text()) && !P.buttons().length && !P.box() && P.links().some((l) => l.href === '/'), 'any other kind of item (item 11): its words and the door to /, no press');
  const G = await page({ answers: () => ({ status: 404, body: { code: 'not_found' } }) });
  ok(/This item is gone/.test(G.text()) && G.links().some((l) => l.href === '/'), 'a 404: «gone» and the door');
  const Z = await page({ lang: 'zh', answers: () => readOf(ITEM()) });
  ok(Z.doc.documentElement.lang === 'zh-CN' && Z.text().includes('发送') && Z.text().includes('Builder 问') && Z.doc.title === 'VibeSpace — 一张卡片', 'a zh device: the page\'s own zh words (the per-device choice)');
}

console.log('③b THE OUTBOX DRAFT (U1b, items 13 to 16): every field its digest covers drawn, or the door; the hold, the wake, edit then approve');
{
  // THE CENSUS (item 13): the page's DRAWS + DOORS = the members channel-policy shownFields reads (a new member fails until drawn or doored)
  const CPS = read('src/channel-policy.js'), at0 = CPS.indexOf('function shownFields(');
  const body = CPS.slice(at0, CPS.indexOf('\nfunction ', at0 + 10));
  const members = new Set([...body.matchAll(/\bq\.([a-zA-Z]+)/g)].map((m) => m[1]));
  if (/storedAttachments\(q\)/.test(body)) members.add('attachments');
  if (/placementOf\(q\)/.test(body)) members.add('placement');
  members.delete('kind');   // read only to tell a recall (a DOOR) from the rest
  const listOf = (name) => JSON.parse(((SCRIPT.match(new RegExp(`const ${name} = (\\[[^\\]]*\\]);`)) || [])[1] || '[]').replace(/'/g, '"'));
  const drawn = new Set([...listOf('DRAWS'), ...listOf('DOORS')]);
  const missing = [...members].filter((m) => !drawn.has(m)), extra = [...drawn].filter((m) => !members.has(m));
  ok(members.size >= 14 && !missing.length && !extra.length, `the page draws (or doors) EXACTLY the ${members.size} members channel-policy's shownFields covers`, { missing, extra });
  ok([...members, 'newField'].filter((m) => !drawn.has(m)).join() === 'newField', 'RED: a member added to shownFields that the page neither draws nor doors is named');
  // r6481 (the round's named legs): the census read off the REAL function's text — a control that adds `q.zzz` to the copied body
  const topOf = (b) => { const s0 = new Set([...b.matchAll(/\bq\.([a-zA-Z]+)/g)].map((m) => m[1])); if (/storedAttachments\(q\)/.test(b)) s0.add('attachments'); if (/placementOf\(q\)/.test(b)) s0.add('placement'); s0.delete('kind'); return [...s0].filter((m) => !drawn.has(m)); };
  ok(!topOf(body).length && topOf(body.replace("s(q.sendAs),", "s(q.sendAs), s(q.zzz),")).join() === 'zzz', 'RED (a member planted in the copied shownFields body): the census names it — it reads the real function, not a set the test built', topOf(body.replace("s(q.sendAs),", "s(q.sendAs), s(q.zzz),")));
  // r6481: THE SUB-FIELD CENSUS — every sub-field shownFields reads (the envelope's, the compose's, the anchor's, each file's, the files
  // warning's, a reaction's, a recall's) and every field its decisionSummary reads of the mention decision is a member of the page's SUB,
  // each with its row: drawn as text (proved below), carried by a drawn fact (named), or its kind door-only
  const ds0 = CPS.indexOf('function decisionSummary('), dsBody = CPS.slice(ds0, CPS.indexOf('\n}\n', ds0));
  const subOf = (b, d) => {
    const out = new Set();
    for (const [re, pre] of [[/\benv\.([a-zA-Z0-9]+)/g, 'env'], [/\bcp\.([a-zA-Z0-9]+)/g, 'cp'], [/\ban\.([a-zA-Z0-9]+)/g, 'an'], [/\bq\.reaction\.([a-zA-Z0-9]+)/g, 'reaction'], [/\bq\.recall\.([a-zA-Z0-9]+)/g, 'recall'], [/\bq\.filesBlocked\.([a-zA-Z0-9]+)/g, 'filesBlocked'], [/\ba\.([a-zA-Z0-9]+)/g, 'files']]) for (const m of b.matchAll(re)) out.add(`${pre}.${m[1]}`);
    for (const m of d.matchAll(/\bq\.([a-zA-Z0-9]+)/g)) out.add(`prepared.${m[1]}`);
    return out;
  };
  const SUB_ROWS = {
    'env.to': 'drawn', 'env.cc': 'drawn', 'env.subject': 'drawn', 'cp.to': 'drawn', 'cp.cc': 'drawn', 'cp.subject': 'drawn', 'files.name': 'drawn', 'files.bytes': 'drawn (as KB)',
    'prepared.everyone': 'drawn', 'prepared.open': 'drawn', 'prepared.plain': 'drawn', 'prepared.unchecked': 'drawn', 'prepared.over': 'drawn', 'prepared.unread': 'drawn',
    'env.anchorId': 'carried: the message it answers, drawn by its author and excerpt (replyAnchor) — an id is no reading fact',
    'an.vendorId': 'carried: the same message, drawn by its author and excerpt',
    'files.sha256': 'carried: the bytes\' identity — each file drawn by name and size; other bytes answer changed-since-shown',
    'filesBlocked.why': 'carried: «Send without the file», or the files-only line',
    'prepared.mentions': 'carried: drawn as `notifies`, the same decision\'s names (stored together: channels-outbound storedPrepared)',
    'reaction.op': 'doored', 'reaction.key': 'doored', 'reaction.msg': 'doored', 'recall.msg': 'doored',
  };
  const subPage = new Set(listOf('SUB')), subFn = subOf(body, dsBody);
  const subMissing = [...subFn].filter((m) => !subPage.has(m) || !SUB_ROWS[m]), subExtra = [...subPage].filter((m) => !subFn.has(m));
  ok(subFn.size >= 20 && !subMissing.length && !subExtra.length && read('src/server/channels-outbound.js').includes('const storedPrepared = (d) => ({ mentions: d.mentions, notifies: d.notifies,'), `r6481 THE SUB-FIELD CENSUS: the ${subFn.size} sub-fields the digest reads are the page's SUB, each a row (drawn, carried by a drawn fact, or doored)`, { subMissing, subExtra });
  const subPlanted = subOf(body.replace("s(env.subject)]", "s(env.subject), s(env.zzz)]"), dsBody);
  ok([...subPlanted].filter((m) => !subPage.has(m)).join() === 'env.zzz', 'RED (an envelope member planted in the copied body, e.g. a bcc): named by the sub-field census');
}
const REG = CH.createChannelRegistry(), EW = mkEngine({ name: 'one-card', registry: REG });   // r6552 (7): the engine registers every built-in adapter into THIS registry
await prime(EW.eng);
const capsOrNull = (k) => { try { return REG.capsOf(k); } catch { return null; } };
const PROP = (o = {}) => ({ id: 'p-1', adapterId: 'gm', adapterLabel: 'Mail', convId: 'c1', title: 'Quarterly', state: 'awaiting-approval', text: 'Thanks <b>all</b>', sendAs: 'user', wakes: 0, ...o });
const readO = (proposal, v = '') => ({ status: 200, body: { proposal, shown: 'O-' + proposal.state + v } });
{
  // r6481 (the sub-field census's DRAWN rows, proved here, below the stand-in proposal): each value appears in the drawn text
  const full = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ replyEnvelope: { to: 'to@x.example', cc: 'cc@x.example', subject: 'SUBJ-ONE' }, attachments: [{ name: 'deck.pdf', bytes: 2048 }], prepared: { mentions: [{ id: 'U1' }], notifies: ['Ann'], everyone: true, open: ['openword'], plain: ['plainname'], unchecked: ['uncheckedname'], over: ['overname'], unread: 3 } })) });
  const comp = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ compose: { to: ['cto@x.example'], cc: ['ccc@x.example'], subject: 'CSUBJ-ONE' } })) });
  const ft = full.text(), ct = comp.text();
  const shown = ['to@x.example', 'cc@x.example', 'SUBJ-ONE', 'deck.pdf', '2 KB', 'Ann', 'openword', 'plainname', 'uncheckedname', 'overname'].filter((v) => !ft.includes(v)).concat(['cto@x.example', 'ccc@x.example', 'CSUBJ-ONE'].filter((v) => !ct.includes(v)));
  ok(!shown.length && /Everyone/i.test(ft) && /\b3\b/.test(ft), 'r6481: every DRAWN sub-field\'s value appears on the card (the envelope, the compose, each file, every row of the mention decision)', { missing: shown });
}
{   // row B-0f7e: the list was read to its end and somebody in it has no name: never «more members than were read»
  const T = (await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ prepared: { notifies: ['Sam'], open: ['ghost', '<@U0PAST0002>'], openWhy: 'members-unnamed', unchecked: ['Sam'], uncheckedWhy: 'members-unnamed' } })) })).text();
  ok(T.includes('Not checked: Sam — taken from this chat; another member may bear this name: not every member of the chat could be named') && T.includes('Not looked up: @ghost, <@U0PAST0002> — sent as plain words') && !/more members/.test(T), 'somebody nobody could name: the page says that, never that the chat has more members; a typed id stands as it was typed', T.slice(0, 600));
}
{
  const prop = PROP({ replyAnchor: { vendorId: 'm9', author: { name: 'Dana' }, excerpt: 'Can you send?' }, replyEnvelope: { to: 'dana@x', cc: 'lee@x', subject: 'Re: Q', all: true, added: ['ops@x'] }, honestyLine: '— sent by an agent', attachments: [{ name: 'report.pdf', bytes: 20480 }], placement: 'thread',
    prepared: { notifies: ['Dana'], everyone: true, open: ['ghost'], unchecked: ['Sam'], uncheckedWhy: 'members-partial', plain: ['nobody'], over: ['x1'], unread: 2 }, also: [{ id: 'p-2', state: 'awaiting-approval', by: { kind: 'agent', name: 'Helper' } }] });
  const P = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? { status: 200, body: { ok: true, proposal: { ...prop, state: 'sent' } } } : readO(prop)) });
  const T = P.text(), made = P.doc.created;
  const want = ['Mail · Quarterly', 'In reply to: Dana — Can you send?', 'To (reply all): dana@x', 'Cc: lee@x', 'Cc added by the drafter: ops@x', 'Subject: Re: Q', 'Reply in thread', 'Thanks <b>all</b>', 'report.pdf · 20 KB',
    'Notifies: Dana', 'Notifies everyone', 'Not looked up: @ghost — sent as plain words', 'Not checked: Sam — taken from this chat; another member may bear this name: the chat has more members than one look-up reads',
    'Not a member here: @nobody', 'Past the mark limit: @x1', 'Not read: 2 more @ words', 'Will send as you', 'A sender line will be appended (this channel\'s option is on): — sent by an agent', 'Another reply to this message is waiting — drafted by Helper'];
  const absent = want.filter((x) => !T.includes(x));
  ok(P.calls[0].path === '/api/channels/outbox/p-1' && !absent.length && !made.includes('b') && JSON.stringify(P.buttons().map((b) => b.textContent)) === JSON.stringify(['Reject…', 'Edit…', 'Approve']),
    'a mail reply draft: where, the message it answers, every recipient, the subject, where it lands, the text AS TEXT, the file by name and size, every mention row, the sender identity and line, the other open reply — then Reject / Edit / Approve', absent);
  await P.wait(); await P.click(P.button('Approve'));
  ok(!P.posts().length && /Another reply to this same message is still open or already sent — press Approve again to send this one too/.test(P.text()), 'THE «ALSO» HOLD (item 14): the first Approve only says another reply is open — nothing sent');
  await P.click(P.button('Approve'));
  const post = P.posts()[0];
  ok(!!post && post.path === '/api/channels/outbox/p-1/approve' && post.body.shown === 'O-awaiting-approval' && post.body.expectWakes === 0 && !('text' in post.body) && !('deliver' in post.body), 'the next press sends: the read\'s shown, the wake echo 0, no edit, no deliver (the receipt rides the next turn)', post);
  ok(/Sent/.test(P.text()), 'drawn from a fresh read: «Sent»');
}
{
  const prop = PROP({ adapterId: 'agents', adapterLabel: 'Agents', wakes: 1, draftedBy: { kind: 'agent', id: 'a-1', name: 'Builder' } });
  const P = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'wake-count-mismatch', error: 'x' } } : readO(prop)) });
  ok(P.text().includes('Approving wakes Quarterly now: a billed turn') && !P.text().includes('wakes Builder'), 'THE WAKE IS SAID (item 15, r6508 MUST A): «Approving wakes NAME now: a billed turn» names the RECEIVING conversation (the send is delivered there and starts ITS turn), never the drafter');
  const PW = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "w('o_wakesConv', { name: p.title && p.title !== p.convId ? p.title : w('o_thisConv') })", "w('o_wakesConv', { name: (p.draftedBy && (p.draftedBy.name || p.draftedBy.id)) || w('o_agent') })", 'the drafter named (the tip)'), answers: () => readO(prop) });
  ok(PW.text().includes('wakes Builder'), 'RED (the tip: the drafter named): the wrong agent named beside a billed turn');
  await P.wait(); await P.click(P.button('Approve'));
  ok(P.posts()[0].body.expectWakes === 1 && /This send wakes an agent \(a billed turn\) but the request did not confirm it/.test(P.text()), '… echoed as exactly what it drew (expectWakes 1); a mismatch said by its own words in the page\'s language');
}
{
  const prop = PROP({ filesBlocked: { why: 'no-files' }, attachments: [{ name: 'a.png', bytes: 100 }] });
  const P = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? { status: 200, body: { ok: true, proposal: { ...prop, state: 'sent' } } } : readO(prop)) });
  await P.wait(); await P.click(P.button('Send without the file'));
  ok(P.posts()[0].body.withoutFiles === true, 'a draft whose files this account cannot carry: the button says «Send without the file» and sends that choice (withoutFiles)');
  const E = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ text: '', filesBlocked: { why: 'no-files' } })) });
  ok(!E.button('Send without the file') && !E.button('Approve') && !!E.button('Reject…') && /This draft is only its files/.test(E.text()), '… and a draft that is only its files offers no send button at all, and says why in one line (r6481 (e): never a greyed control)');
  const ER = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, 'const ap = filesOnly ? null : btn(', 'const ap = btn(', 'a send button drawn for a files-only draft'), answers: () => readO(PROP({ text: '', filesBlocked: { why: 'no-files' } })) });
  ok(!!ER.button('Send without the file'), 'RED (r6481 (e): the button back): a send button on a draft that has nothing to send');
}
{
  let v = '', state = 'awaiting-approval', code = 'changed-since-shown';
  const P = await page({ hash: '#outbox/p-1', answers: (pth, o) => {
    if (o.method !== 'POST') return readO(PROP({ state, text: v ? 'the agent\'s new draft' : 'Thanks <b>all</b>' }), v);
    const c = code; v = '-v2'; if (c === 'decided') { state = 'rejected'; return { status: 409, body: { code: 'changed-since-shown' } }; } return { status: 409, body: { code: c } };
  } });
  await P.wait(); await P.click(P.button('Edit…'));
  ok(!!P.box() && P.box().value === 'Thanks <b>all</b>' && !!P.button('Approve edited'), 'Edit opens the draft\'s text in an editor; Approve says «Approve edited»');
  await P.type('my edit, typed on the phone'); await P.wait(); await P.click(P.button('Approve edited'));
  ok(P.posts()[0].body.text === 'my edit, typed on the phone' && P.box() && P.box().value === 'my edit, typed on the phone' && /This proposal changed since the card was drawn/.test(P.text()), 'EDIT THEN APPROVE (item 16): the edit is the press\'s text; refused «changed» ⇒ the card redrawn from a fresh read with the person\'s edit back in an OPEN editor');
  code = 'mentions-changed'; await P.wait(); await P.click(P.button('Approve edited'));
  ok(!P.box() && P.text().includes('the agent\'s new draft') && /Who this message notifies changed — nothing was sent; the card shows it now/.test(P.text()), '«mentions changed» (the edit WAS stored): redrawn with the stored text and the one line, the editor closed');
  await P.wait(); await P.click(P.button('Edit…')); await P.type('a last edit'); code = 'decided'; await P.wait(); await P.click(P.button('Approve edited'));
  ok(!P.button('Approve') && !P.button('Approve edited') && P.text().includes('What you typed here (not sent):') && P.text().includes('a last edit'), 'decided elsewhere while the person edited: the closed card keeps the edit on screen under «What you typed here (not sent)» (the shell\'s MUST 1, on this card; r6552 (2))');
}
{
  // item 16's third refusal: «page outdated» (a page opened before an update) — its own words, the card redrawn from a FRESH read with the edit back in an open editor
  const outdated = async (script) => {
    const O = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'page-outdated' } } : readO(PROP())) });
    await O.wait(); await O.click(O.button('Edit…')); await O.type('typed before the update'); await O.wait(); await O.click(O.button('Approve edited'));
    return { posts: O.posts().length, reads: O.calls.filter((c) => c.method === 'GET').length, box: O.box() ? O.box().value : null, said: /This page was opened before an update/.test(O.text()) };
  };
  const o = await outdated(SCRIPT);
  ok(o.posts === 1 && o.reads === 2 && o.box === 'typed before the update' && o.said, '«page outdated» (item 16): its own words; the card redrawn from ONE fresh read with the edit back in an open editor; nothing sent again', o);
  const cut = await outdated(anchored(SCRIPT, "if (c === 'changed-since-shown' || c === 'page-outdated') return loadO(", "if (c === 'changed-since-shown') return loadO(", 'the outdated road cut'));
  ok(cut.reads === 1, 'RED (the outdated road cut): no fresh read — the card is not redrawn', cut);
}
{
  const B = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'bad-state', state: 'withdrawn' } } : readO(PROP())) });
  await B.wait(); await B.click(B.button('Approve'));
  ok(/The agent withdrew this proposal — there is nothing to decide/.test(B.text()), 'bad-state (withdrawn): its own words');
  const H = await page({ hash: '#outbox/p-1', answers: () => readO(PROP()) });
  for (const f of H.win.on.hashchange || []) f({});
  ok(H.loc.reloads === 1, 'another card\'s link opened in the same tab (only the fragment changes): the page reloads itself, so THAT card is drawn (found by the heavy leg ⑤)');
  const R = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ kind: 'reaction', reaction: { op: 'add', key: 'thumbsup' } })) });
  ok(!R.button('Approve') && /This kind of item is answered in VibeSpace\./.test(R.text()) && R.links().some((l) => l.href === '/'), 'a reaction (a field the page does not draw): its words and the door — no Approve');
  let st = 'awaiting-approval';
  const J = await page({ hash: '#outbox/p-1', answers: (pth, o) => { if (o.method === 'POST') { st = 'rejected'; return { status: 200, body: { ok: true } }; } return readO(PROP({ state: st })); } });
  await J.wait(); await J.click(J.button('Reject…'));
  const reason = J.nodes().find((n) => n.tagName === 'TEXTAREA'); reason.value = 'not this week';
  await J.wait(); await J.click(J.button('Reject'));
  ok(J.posts()[0].path === '/api/channels/outbox/p-1/reject' && J.posts()[0].body.reason === 'not this week' && /Rejected/.test(J.text()), 'Reject… opens a reason box; Reject sends the reason (the agent reads it); drawn «Rejected» from a fresh read');
  const C = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? 'reject' : readO(PROP())) });
  await C.wait(); await C.click(C.button('Approve'));
  ok(/No connection — it may or may not have been sent\. Read it again before anything else\./.test(C.text()) && !C.button('Approve') && !!C.button('Read it again') && C.posts().length === 1, 'a press cut on the way (the shell\'s r6440 (1) on this card): one honest sentence, ONE fresh read, and only «Read it again» — no second Approve before a read, nothing sent again by itself');
  const S = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: { error: 'unauthorized' } } : readO(PROP())) });
  await S.wait(); await S.click(S.button('Approve'));
  ok(/Signed out/.test(S.text()) && S.links().some((l) => l.href === '/login#outbox/p-1'), 'a 401: «signed out» with a sign-in link back to THIS card');
  // r6474 THE LAW ABOUT WORDS, inherited by this card: «not sent» only where it KNOWS (its sites are rows of the census above)
  const OR = await page({ hash: '#outbox/p-1', answers: () => 'reject' });
  ok(/No connection — it could not be read\. Try again\./.test(OR.text()) && !NOT_SENT.test(OR.text()), 'r6474 2 on this card: a READ with no connection says its own word', OR.text());
  const unnamed = async (script, read) => { let mode = 'first'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 502, body: {} } : mode === 'first' ? readO(PROP()) : read) }); await P.wait(); mode = 'after'; await P.click(P.button('Approve')); return { text: P.text(), approve: !!P.button('Approve'), again: !!P.button('Read it again') }; };
  const u1 = await unnamed(SCRIPT, 'reject'), u2 = await unnamed(SCRIPT, readO(PROP()));
  ok([u1, u2].every((x) => /The server answered with an error \(502\) — it may or may not have been sent\./.test(x.text) && !NOT_SENT.test(x.text) && !x.approve && x.again), 'r6474 4 on this card: an unnamed server error whose read fails, or shows the draft awaiting as shown, holds — the honest sentence, «Read it again», no Approve', { u1, u2 });
  const ur = await unnamed(anchored(SCRIPT, 'const knownO = stood(r0);', 'const knownO = !r0.net;', 'an unnamed error taken as named, on this card'), 'reject');
  ok(NOT_SENT.test(ur.text), 'RED (an unnamed server error taken as named, on this card): «Not sent — press again»');
  const rejectOut = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP())) }); await P.wait(); await P.click(P.button('Reject…')); await P.type('not this week, and why'); await P.wait(); await P.click(P.button('Reject')); return { text: P.text(), box: P.box() && P.box().value, buttons: P.buttons().length }; };
  const rj = await rejectOut(SCRIPT);
  ok(/Signed out — what you typed is still here\./.test(rj.text) && rj.text.includes('not this week, and why') && !rj.box && !rj.buttons, 'a Reject refused as signed out keeps its reason ON SCREEN (nothing typed is lost) and says so once — the sign-in door alone (r6552 (3)): no box, no button', rj);
  const rjr = await rejectOut(anchored(SCRIPT, "if (String(reason).trim()) parts.push(el('p', 'note', w('o_keptReason'))", "if (false) parts.push(el('p', 'note', w('o_keptReason'))", 'the reason left off the signed-out draw'));
  ok(!rjr.text.includes('not this week, and why'), 'RED (the reason left off the signed-out draw): the reason is lost');
  const inFlight = async (script) => { let state = 'awaiting-approval', P = null; P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method !== 'POST') return readO(PROP(state === 'sent' ? { state, text: 'my edit' } : {})); P.type('my edit, and more in flight'); state = 'sent'; return { status: 200, body: { ok: true, proposal: { state: 'sent' } } }; } }); await P.wait(); await P.click(P.button('Edit…')); await P.type('my edit'); await P.wait(); await P.click(P.button('Approve edited')); return P.text(); };
  const fl = await inFlight(SCRIPT);
  ok(/Sent/.test(fl) && fl.includes('What you typed here (not sent):') && fl.includes('my edit, and more in flight'), 'r6474 6 on this card: words typed while the Approve was in flight stay — the closed draft shows them as not sent, beside the text it sent', fl.slice(-200));
  const flr = await inFlight(anchored(SCRIPT, ', editing !== null && editing !== text ? editing : null); }', '); }', 'the edit dropped at an ok approve'));
  ok(!flr.includes('more in flight'), 'RED (the edit dropped at an ok approve): the words typed in flight are lost');
  // ── r6481 (U1b's full round): each a leg with a red able to fail ──
  // MUST 1: a lost vendor answer (502 «unknown»: the send LEFT) followed by a cut read — the hold, never «not sent», no Approve
  const lost = async (script) => { let mode = 'first'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 502, body: { code: 'unknown', error: 'unknown' } } : mode === 'first' ? readO(PROP()) : 'reject') }); await P.wait(); mode = 'after'; await P.click(P.button('Approve')); return { text: P.text(), approve: !!P.button('Approve'), again: !!P.button('Read it again') }; };
  const l1 = await lost(SCRIPT);
  ok(!NOT_SENT.test(l1.text) && /may or may not have been sent/.test(l1.text) && /The send left but its answer was lost/.test(l1.text) && !l1.approve && l1.again, 'r6481 MUST 1: a 502 «unknown» (the send LEFT, its answer lost) whose re-read is cut — the hub\'s own words, then the hold: no «not sent», no Approve', l1);
  const l1r = await lost(anchored(SCRIPT, 'const knownO = stood(r0);', 'const knownO = !r0.net && !!r0.d.code;', 'any code taken as knowledge'));
  ok(NOT_SENT.test(l1r.text) && l1r.approve, 'RED (any code taken as knowledge, the tip): «Not sent — press again» with Approve armed, about a message that may have gone out');
  const offList = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'brand-new-code', error: 'something new' } } : readO(PROP())) });
  await offList.wait(); await offList.click(offList.button('Approve'));
  ok(!NOT_SENT.test(offList.text()) && !!offList.button('Read it again') && !offList.button('Approve'), 'r6481 MUST 1: a code the closed list lacks (a 409 «brand-new-code») is a fate the page cannot know: the hold', offList.text().slice(-160));
  // MUST 2: nothing typed is lost — the REAL code for a draft decided elsewhere (409 bad-state, state rejected), and for a draft gone
  const decided = async (script, answer) => { let st = 'awaiting-approval'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method === 'POST') { st = answer.status === 404 ? 'gone' : 'rejected'; return answer; } return st === 'gone' ? { status: 404, body: { code: 'not-found' } } : readO(PROP({ state: st })); } }); await P.wait(); await P.click(P.button('Edit…')); await P.type('an edit typed on the bus'); await P.wait(); await P.click(P.button('Approve edited')); return P.text(); };
  const m2a = await decided(SCRIPT, { status: 409, body: { code: 'bad-state', state: 'rejected', error: 'proposal is rejected' } });
  const m2b = await decided(SCRIPT, { status: 404, body: { code: 'not-found', error: 'no such proposal' } });
  ok(m2a.includes('What you typed here (not sent):') && m2a.includes('an edit typed on the bus') && m2b.includes('an edit typed on the bus') && (m2a.match(/not sent/gi) || []).length === 1, 'r6481 MUST 2: Approve meets a draft decided elsewhere (the real 409 bad-state) or gone (404): the edit stays on screen — on the closed card under «What you typed here (not sent)», the ONE «not sent» the page knows (r6474 (i), r6552 (2))', { m2a: m2a.slice(-160), m2b: m2b.slice(-160) });
  const m2r = await decided(anchored(SCRIPT, "return loadO(w(r.d.state === 'withdrawn' ? 'o_withdrawn' : 'o_noLonger'), editing);", "return loadO(w(r.d.state === 'withdrawn' ? 'o_withdrawn' : 'o_noLonger'));", 'the re-read called without the edit'), { status: 409, body: { code: 'bad-state', state: 'rejected' } });
  ok(!m2r.includes('an edit typed on the bus'), 'RED (the re-read without the edit, the tip): the rewritten text disappears without a word');
  const rjd = async (script) => { let st = 'awaiting-approval'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method === 'POST') { st = 'sent'; return { status: 409, body: { code: 'bad-state', state: 'sent' } }; } return readO(PROP({ state: st })); } }); await P.wait(); await P.click(P.button('Reject…')); await P.type('not this week, and here is why'); await P.wait(); await P.click(P.button('Reject')); return P.text(); };
  const r2 = await rjd(SCRIPT);
  ok(r2.includes('What you typed:') && r2.includes('not this week, and here is why'), 'r6481 MUST 2: a Reject whose draft was decided elsewhere — its reason stays on screen', r2.slice(-160));
  const r2r = await rjd(anchored(SCRIPT, "      if (String(reason).trim()) parts.push(el('p', 'note', w('typedHead')), el('p', 'detail kept', String(reason)));", '', 'the reason not drawn on the closed card'));
  ok(!r2r.includes('here is why'), 'RED (the reason kept in memory, not drawn): the reason is gone from the screen');
  // r6502 THE MUST: the identity warning DRAWN as the app's card draws it — a line while deciding, the buttons stay — on a view shaped as
  // the REAL engine makes it for each adapter kind (channel-caps identityWarning over each adapter's own declared marking)
  const CC = require(path.join(REPO, 'src/channel-caps.js'));
  const kinds = ['lark', 'slack', 'gmail', 'agents', 'webhook'].map((k) => ({ k, caps: capsOrNull(k) })).map((x) => ({ ...x, warn: x.caps ? CC.identityWarning(x.caps) : null }));   // r6552 (7): the engine's own registry (channels-engine create), never an adapter's source
  ok(kinds.every((x) => x.caps && x.warn), 'r6552 (7): every kind the leg names is a kind the REAL engine registers (a kind it lacks is a red, never a quiet «unknown»)', kinds.filter((x) => !x.caps).map((x) => x.k));
  const idSeen = [];
  for (const { k, warn } of kinds.filter((x) => x.warn)) { const P = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ adapterId: k, identityWarning: warn })) }); idSeen.push({ k, level: warn.level, approve: !!P.button('Approve'), line: warn.level === 'warn' ? P.text().includes(CC.identityWarningText(warn, { t: (x) => x })) : true }); }
  ok(idSeen.length === 5 && idSeen.every((x) => x.approve && x.line) && idSeen.some((x) => x.level === 'warn'), 'r6502 THE MUST: Lark, Slack, Gmail, agents and webhook drafts (the identity warning channel-caps makes of the ENGINE\'s own registry rows: each warns) — the app\'s line drawn, Approve offered', idSeen);
  const tipDoor = anchored(SCRIPT, '    const idw = p.identityWarning;', "    if (p.identityWarning) { parts.push(el('p', 'note', w('o_idMarked')), door()); return draw(...parts); }\n    const idw = p.identityWarning;", 'the tip: door-only on any identity warning');
  const idR = await page({ hash: '#outbox/p-1', script: tipDoor, answers: () => readO(PROP({ identityWarning: kinds[0].warn })) });
  ok(!idR.button('Approve'), 'RED (the tip: door-only on the identity warning): no real draft can be approved on a phone');
  // r6502: the hidden characters MARKED as the app's card marks them — the page's twin of src/hidden-chars.js, held equal to it
  const HCsrc = read('src/hidden-chars.js'), HCm = require(path.join(REPO, 'src/hidden-chars.js')), CPm = require(path.join(REPO, 'src/channel-policy.js'));
  const reTwin = (SCRIPT.match(/const HIDDEN_RE = (\/[^\n]+\/gu);/) || [])[1], reMod = (HCsrc.match(/const HIDDEN_RE = (\/[^\n]+\/gu);/) || [])[1];
  ok(!!reTwin && reTwin === reMod && /const ALLOWED = \['\\r', '\\u200c', '\\u200d'\];/.test(SCRIPT) && /const JOINERS = new Set\(\['\\u200c', '\\u200d'\]\);/.test(HCsrc) && /allowJoiners: true, allowCR: true/.test(read('src/channel-policy.js')), 'r6502: the page\'s marks are a twin of src/hidden-chars.js — its HIDDEN_RE literal equal, the joiners and CR allowed as channel-policy revealSegments asks', { reTwin, reMod });
  const cases = ['pay to \u202Eevil', 'x\u200by', 'soft\u00adhyphen', '👩\u200d💻 at work', 'flag 🏳️\u200d🌈', 'line\r\nend', 'tag\u{E0041}', 'plain'];
  const marksOf = async (str) => { const P = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ text: str })) }); return P.nodes().filter((n) => n.className === 'mark').map((n) => n.textContent); };
  const diffs = [];
  for (const c0 of cases) { const app = CPm.revealSegments(c0).filter((x) => x.hidden).map((x) => x.hidden), pg = await marksOf(c0); if (JSON.stringify(app) !== JSON.stringify(pg)) diffs.push({ c0: JSON.stringify(c0), app, pg }); }
  ok(!diffs.length, `r6502: over ${cases.length} texts (a reversing control, a zero-width space, a soft hyphen, emoji joined by U+200D, CR, a tag character) the page marks EXACTLY what the app\'s card marks — the joiners inside emoji are not marked`, diffs);
  const HM = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ text: 'pay to \u202Eevil' })) });
  ok(!!HM.button('Approve') && HM.nodes().some((n) => n.className === 'mark' && n.textContent === 'U+202E') && /The text carries invisible characters that change how it reads \(U\+202E\)/.test(HM.text()), 'r6502: a draft with a reversing character in its text is drawn with the mark and the app\'s warning line — and can be approved', HM.text().slice(-200));
  const QM = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ replyAnchor: { vendorId: 'm1', author: { name: 'Dana' }, excerpt: 'see you\u200b tomorrow' } })) });
  ok(!!QM.button('Approve') && QM.nodes().some((n) => n.className === 'mark' && n.textContent === 'U+200B') && !/The text carries invisible characters/.test(QM.text()), 'r6502: a zero-width space in somebody else\'s quoted line is marked there and changes nothing of the draft\'s buttons (no warning about the draft\'s own text)');
  const plainMarks = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "const body = el('p', 'detail body'), hm = revealInto(body, p.text || '');", "const body = el('p', 'detail body', p.text || ''), hm = [];", 'the body drawn unmarked'), answers: () => readO(PROP({ text: 'pay to \u202Eevil' })) });
  ok(!plainMarks.nodes().some((n) => n.className === 'mark'), 'RED (the body drawn unmarked): the reversing character hides in the text');
  const seen = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ audience: { kind: 'external', title: 'Partners', orgs: ['Acme', 'Globex'] } })) }), seenDm = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ audience: { kind: 'dm' } })) });
  ok(/Seen by: Partners · everyone in it — includes people from Globex/.test(seen.text()) && /Seen by: only the person in this direct message/.test(seenDm.text()), 'r6481 (a): «Seen by» drawn as the app\'s card says it (a shared conversation names the other organization; a direct message its one person)', seen.text().slice(-200));
  const seenR = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "if (au && au.kind) {", 'if (false) {', 'the audience line cut'), answers: () => readO(PROP({ audience: { kind: 'dm' } })) });
  ok(!/Seen by/.test(seenR.text()), 'RED (the audience line cut): who will see it is not said');
  // (b) a HELD send is approved and held — never «Not sent», and a later read never says «Sent»; (c) the closed draw says WHICH end
  const until = Date.UTC(2026, 10, 30, 18, 5);
  const heldP = PROP({ state: 'sending', outcome: { kind: 'held', vendor: 'Slack', until } });
  let heldPosted = false;
  const H1 = await page({ hash: '#outbox/p-1', answers: (pth, o) => { if (o.method === 'POST') { heldPosted = true; return { status: 200, body: { ok: true, proposal: heldP } }; } return readO(heldPosted ? heldP : PROP()); } });
  await H1.wait(); await H1.click(H1.button('Approve'));
  const saysSent = (P) => P.nodes().some((n) => n.tagName === 'P' && n.textContent === 'Sent');   // a node of its own: the text joins nodes with no space
  ok(/Approved — Slack asked to slow down: it goes out by itself on \w+/.test(H1.text()) && !/Not sent/.test(H1.text()) && !saysSent(H1), 'r6481 (b): an Approve the hub took and HOLDS for the vendor: «Slack asked to slow down — sends at …», never «Not sent», never «Sent»', H1.text().slice(-200));
  const H1r = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "const isO = heldO ? heldO : p.state === 'sending' ? w('o_sendingNow') : p.state === 'sent' ? w('o_sent') : ", "const isO = p.state === 'sending' || p.state === 'sent' ? w('o_sent') : ", 'a sending one read as sent'), answers: () => readO(heldP) });
  ok(saysSent(H1r), 'RED (sending read as sent, the tip): a held send called «Sent»');
  const ends = {};
  for (const st of ['failed', 'unknown', 'expired']) ends[st] = (await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ state: st })) })).text();
  ok(/Not sent: The channel refused the send/.test(ends.failed) && /The send left but its answer was lost/.test(ends.unknown) && /Expired: not approved within 24 h\./.test(ends.expired), 'r6481 (c): the closed draw says which end it met — failed, unknown (it may have gone out), expired', ends);
  const endR = (await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "p.state === 'unknown' ? lostWords(oc) : null", 'null', 'the unknown end not said'), answers: () => readO(PROP({ state: 'unknown' })) })).text();
  ok(!/answer was lost/.test(endR), 'RED (the unknown end not said): a send that may have gone out reads like any other end');
  // (f) after «the send is not available» the card is read again: the closed state, not the stale awaiting card
  let sna = 'awaiting-approval';
  const F = await page({ hash: '#outbox/p-1', answers: (pth, o) => { if (o.method === 'POST') { sna = 'failed'; return { status: 409, body: { code: 'send-not-available', error: 'cannot send now: x' } }; } return readO(PROP({ state: sna })); } });
  await F.wait(); await F.click(F.button('Approve'));
  ok(!F.button('Approve') && F.calls.filter((c) => c.method === 'GET').length === 2, 'r6481 (f): after «the send is not available» the draft is read again — no stale Approve armed', F.text().slice(-160));
  const FR = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "    if (c === 'send-not-available') return loadO(named(r), editing);", '', 'no re-read after send-not-available'), answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'send-not-available', error: 'x' } } : readO(PROP())) });
  await FR.wait(); await FR.click(FR.button('Approve'));
  ok(!!FR.button('Approve') && FR.calls.filter((c) => c.method === 'GET').length === 1, 'RED (no re-read): the stale awaiting card stays with Approve armed');
  // (h) the edit and a Reject's reason ride the sign-in by the mirror — its own kind in the name, its own gate
  const KO = 'vs-card-reply:outbox:p-1';
  const ride = async (script) => { const session = new Map(); let state = 'awaiting-approval'; const P = await page({ hash: '#outbox/p-1', script, session, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP({ state }))) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('my edit before the cookie ran out'); await P.wait(); await P.click(P.button('Approve edited')); const kept = session.get(KO); const B = await page({ hash: '#outbox/p-1', script, session, answers: () => readO(PROP({ state })) }); const back = B.box() && B.box().value; state = 'sent'; await page({ hash: '#outbox/p-1', script, session, answers: () => readO(PROP({ state })) }); return { kept, back, after: session.has(KO), fy: [...session.keys()].some((k) => k.startsWith('vs-card-reply:foryou:')) }; };
  const h = await ride(SCRIPT);
  ok(!!h.kept && JSON.parse(h.kept).edit === 'my edit before the cookie ran out' && h.back === 'my edit before the cookie ran out' && !h.after && !h.fy, 'r6481 (h): the edit rides the sign-in under the outbox kind\'s own name, comes back into the editor, and is removed once the draft closes — the For-you gate untouched', h);
  const hR = await ride(anchored(SCRIPT, "    if (m[1] === 'outbox') {", "    if (false) {", 'the outbox branch of the mirror cut'));
  ok(!hR.kept && !hR.back, 'RED (the outbox branch cut): the edit is lost at the sign-in');
  // ── r6508 (the pictures of the outbox card): each a leg, the musts with a red able to fail ──
  // MUST B: a closed draft says ITS OWN END first, whatever note the press handed in — a sent reaction, and a second Approve refused while the
  // draft was sent elsewhere with an edit typed: «Sent», what went out (the ORIGINAL text), then what was typed
  const crEnd = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ kind: 'reaction', reaction: { op: 'add', key: 'thumbsup' }, state: 'sent' })) })).text();
  const cr1 = await crEnd(SCRIPT);
  ok(/Sent/.test(cr1) && !/This kind of item is answered in VibeSpace/.test(cr1), 'r6508 MUST B: a SENT reaction says «Sent» — its end, not «decide it in VibeSpace»', cr1.slice(-160));
  const cr1r = await crEnd(anchored(SCRIPT, '    if (!open) {   // r6508 MUST B', '    if (false) {   // r6508 MUST B', 'the end judged after the doors (the tip)'));
  ok(/This kind of item is answered in VibeSpace/.test(cr1r), 'RED (the end judged after the doors, the tip): a sent reaction told to decide in VibeSpace');
  const sentElse2 = async (script) => { let st = 'awaiting-approval'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method === 'POST') { st = 'sent'; return { status: 409, body: { code: 'bad-state', state: 'sent', error: 'proposal is sent' } }; } return readO(PROP({ state: st })); } }); await P.wait(); await P.click(P.button('Edit…')); await P.type('my edit, never sent'); await P.wait(); await P.click(P.button('Approve edited')); return P; };
  const s2 = await sentElse2(SCRIPT), t2 = s2.text(), order = s2.nodes().filter((n) => n.tagName === 'P').map((n) => n.textContent);
  ok(order.indexOf('Sent') >= 0 && order.indexOf('Sent') < order.indexOf('What went out:') && t2.includes('Thanks <b>all</b>') && order.indexOf('What went out:') < order.indexOf('What you typed here (not sent):') && t2.includes('my edit, never sent') && !/can no longer be decided/.test(t2), 'r6508 MUST B: a second Approve refused (409 bad-state) while the draft was SENT elsewhere — «Sent» first, «What went out:» the ORIGINAL text, then «What you typed:» the edit', order);
  const s2r = await sentElse2(anchored(SCRIPT, "{ sent: 'o_wentOut', sending:", "{ sent: null, sending:", 'what went out unsaid'));
  ok(!s2r.text().includes('What went out:'), 'RED (what went out unsaid): the person cannot tell the original text went to people');
  // (1) who drafted it; (5) a closed card has no «will send as»; (7) the message and the files told apart; (8) editing shows the draft's own text and a way back
  const drBy = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ draftedBy: { kind: 'agent', id: 'a-1', name: 'Builder' }, attachments: [{ name: 'deck.pdf', bytes: 2048 }] })) });
  ok(/Drafted by Builder/.test(drBy.text()) && drBy.text().includes('The message:') && drBy.text().includes('Files:') && drBy.nodes().some((n) => /\bbody\b/.test(n.className) && n.textContent === 'Thanks <b>all</b>'), 'r6508 (1)(7): who drafted it said; «The message:» and «Files:» set the text apart (a box of its own) from the envelope and the files');
  ok(!/Will send as/.test((await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ state: 'rejected' })) })).text()), 'r6508 (5): a closed card says no «will send as» beside its end');
  const edBack = await page({ hash: '#outbox/p-1', answers: () => readO(PROP()) });
  await edBack.wait(); await edBack.click(edBack.button('Edit…')); await edBack.type('an edit');
  const editingShown = edBack.text().includes("The draft's own text:") && !!edBack.button("Back to the draft's text");
  await edBack.wait(); await edBack.click(edBack.button("Back to the draft's text"));
  ok(editingShown && !edBack.box() && !!edBack.button('Approve') && !edBack.button('Approve edited'), 'r6508 (8): editing shows the draft\'s own text and a way back to it — pressed, the editor closes and Approve sends the draft as it was');
  // (2) one accent when signed out; (4) the Reject step's accent is Reject
  const soOut = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP())) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('x'); await P.wait(); await P.click(P.button('Approve edited')); return P.nodes().filter((n) => String(n.className).split(' ').includes('main')).map((n) => n.textContent); };
  const m1 = await soOut(SCRIPT);
  ok(JSON.stringify(m1) === JSON.stringify(['Sign in']), 'r6508 (2): signed out, the ONE accent action is «Sign in» (Approve plain)', m1);
  const m1r = await soOut(anchored(anchored(SCRIPT, '    if (out) { if (editing', '    if (false) { if (editing', 'the tip\'s signed-out draw'), "out || rejecting ? null : 'main'", "'main'", 'Approve always accent (the tip)'));
  ok(m1r.length === 2, 'RED (Approve always accent, the tip): two accent actions on the signed-out card', m1r);
  const rjStep = await page({ hash: '#outbox/p-1', answers: () => readO(PROP()) });
  await rjStep.wait(); await rjStep.click(rjStep.button('Reject…'));
  ok(rjStep.button('Reject').className === 'main' && !rjStep.button('Approve') && !!rjStep.button('Back'), 'r6508 (4) + r6552 (4): in the Reject step the accent action is «Reject» — Approve is not above the reason box at all');
  const rjStepR = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "acts.append(btn(w('o_rejectGo'), (ev) => rejectO(ev, inp.value), 'main')", "acts.append(btn(w('o_rejectGo'), (ev) => rejectO(ev, inp.value))", 'Reject a quiet button'), answers: () => readO(PROP()) });
  await rjStepR.wait(); await rjStepR.click(rjStepR.button('Reject…'));
  ok(rjStepR.button('Reject').className !== 'main', 'RED (r6508 (4), Reject a quiet button): no accent action in the Reject step');
  // (3) «Read it again» meeting no connection keeps the card and the sentence that its fate is unknown
  const raCut = async (script) => { let mode = 'first'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? 'reject' : mode === 'first' ? readO(PROP()) : 'reject') }); await P.wait(); mode = 'cut'; await P.click(P.button('Approve')); await P.wait(); await P.click(P.button('Read it again')); return { text: P.text(), again: !!P.button('Read it again') }; };
  const r3 = await raCut(SCRIPT);
  ok(r3.again && r3.text.includes('Thanks <b>all</b>') && /may or may not have been sent/.test(r3.text) && /could not be read/.test(r3.text), 'r6508 (3): «Read it again» with no connection keeps the card, the sentence that its fate is unknown, and «Read it again»', r3.text.slice(-200));
  const r3r = await raCut(anchored(SCRIPT, "    if (!r.ok && cur && cur.proposal) return renderO([lastHold || note", "    if (false) return renderO([lastHold || note", 'the card dropped at a failed read (the tip)'));
  ok(!r3r.text.includes('Thanks <b>all</b>'), 'RED (the card dropped, the tip): one line and Retry — the draft\'s text and its unknown fate gone');
  // r6502 (a): the edit that rode the sign-in comes back WHATEVER the draft's state — here it was sent elsewhere meanwhile
  const rideSent = async (script) => { const session = new Map(); const P = await page({ hash: '#outbox/p-1', script, session, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP())) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('my edit, then it was sent elsewhere'); await P.wait(); await P.click(P.button('Approve edited')); const B = await page({ hash: '#outbox/p-1', script, session, answers: () => readO(PROP({ state: 'sent' })) }); return B.text(); };
  const rs = await rideSent(SCRIPT);
  ok(rs.includes('What you typed here (not sent):') && rs.includes('my edit, then it was sent elsewhere'), 'r6502 (a): the ridden edit is shown after the return even though the draft was sent elsewhere meanwhile', rs.slice(-200));
  const rsR = await rideSent(anchored(anchored(SCRIPT, '    if (keptO) { if (keptO.edit && editing === null)', "    if (keptO && p0.state === 'awaiting-approval') { if (keptO.edit && editing === null)", 'restored only while it awaits (the tip)'), 'loadO(null, keptO && keptO.edit ? keptO.edit : null)', 'loadO()', 'the first read without the ridden edit (the tip)'));
  ok(!rsR.includes('my edit, then it was sent elsewhere'), 'RED (restored only while the draft awaits, the tip): the edit is dropped without a word');
  // r6502 (b): an ok Approve whose send is HELD, then a read that fails: the approval's own outcome first
  const heldThenCut = async (script) => { let after = false; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method === 'POST') { after = true; return { status: 200, body: { ok: true, proposal: PROP({ state: 'sending', outcome: { kind: 'held', vendor: 'Slack', until: Date.UTC(2026, 10, 30, 18, 5) } }) } }; } return after ? 'reject' : readO(PROP()); } }); await P.wait(); await P.click(P.button('Approve')); return P.text(); };
  const hc = await heldThenCut(SCRIPT);
  ok(/Approved — Slack asked to slow down: it goes out by itself on/.test(hc) && hc.indexOf('Slack asked') < hc.indexOf('No connection — it could not be read.'), 'r6502 (b): an Approve the hub took and holds, then a read that fails — the approval\'s own outcome FIRST, then the read\'s word', hc.slice(0, 200));
  const hcR = await heldThenCut(anchored(SCRIPT, "q.state === 'sending' ? (q.outcome && q.outcome.kind === 'held' ? heldWordsOf(q.outcome) : w('o_sendingNow')) :", "q.state === 'sending' ? null :", 'no outcome for a held send (the tip)'));
  ok(!/Slack asked/.test(hcR), 'RED (no outcome said for a held send, the tip): the read\'s failure alone, the approval unsaid');
  // r6502 (c): a press refused by a listed code with a server status while the draft was sent elsewhere — the closed draw says «Sent»
  const sentElse = async (script) => { let st = 'awaiting-approval'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method === 'POST') { st = 'sent'; return { status: 503, body: { code: 'unavailable', error: 'Channels are not available on this instance' } }; } return readO(PROP({ state: st })); } }); await P.wait(); await P.click(P.button('Approve')); return P; };
  const se = await sentElse(SCRIPT);
  ok(se.nodes().some((n) => n.tagName === 'P' && n.textContent === 'Sent') && !/not available on this instance/.test(se.text()), 'r6502 (c): a listed code with a server status while the draft was sent elsewhere: the closed draw says «Sent», not the refusal\'s words', se.text().slice(-160));
  const seR = await sentElse(anchored(SCRIPT, "    if (p.state !== 'awaiting-approval') return renderO();", "    if (p.state !== 'awaiting-approval') return renderO(said);", 'the refusal\'s words on the closed draw (the tip)'));
  ok(/not available on this instance/.test(seR.text()), 'RED (the refusal\'s words on the closed draw, the tip)');
  // r6502 (d): the hold after a Reject shows the held reason
  const rjHold = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? 'reject' : readO(PROP())) }); await P.wait(); await P.click(P.button('Reject…')); await P.type('the reason, held through the hold'); await P.wait(); await P.click(P.button('Reject')); return { text: P.text(), again: !!P.button('Read it again') }; };
  const rh = await rjHold(SCRIPT);
  ok(rh.again && rh.text.includes('What you typed:') && rh.text.includes('the reason, held through the hold'), 'r6502 (d): a Reject cut on the way — the hold shows the held reason under «What you typed:»', rh);
  const rhR = await rjHold(anchored(SCRIPT, "const hh = [editing !== null && editing !== p.text ? editing : null, reason]", "const hh = [editing !== null && editing !== p.text ? editing : null]", 'the reason left out of the hold'));
  ok(!rhR.text.includes('the reason, held through the hold'), 'RED (the reason left out of the hold, the tip)');
}

{
  // ── r6552 (the round and the second pictures of the outbox card at 4bf73b4b5): each a leg, each with a red able to fail ──
  const firstP = (P) => P.nodes().filter((n) => n.tagName === 'P' && !/\bwho\b/.test(n.className))[0] || { textContent: '', className: '' };
  // M1: Approve toward a conversation the hub cannot reach — 502 `failed` with the hub's reason and the failed view (the engine's own answer)
  const REASON = 'transport: no live inbox for this conversation on any reachable machine';
  const failP = PROP({ state: 'failed', reason: REASON, outcome: { kind: 'refused', code: 'transport', detail: 'no live inbox for this conversation on any reachable machine' } });
  const failed = async (script, readAfter = true) => { let pressed = false; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method === 'POST') { pressed = true; return { status: 502, body: { ok: false, code: 'failed', error: REASON, proposal: failP } }; } return pressed && !readAfter ? 'reject' : readO(pressed ? failP : PROP()); } }); await P.wait(); await P.click(P.button('Approve')); return P; };
  const f1 = await failed(SCRIPT), f1t = f1.text();
  ok(firstP(f1).textContent === 'Not sent: transport failure' && f1t.includes(REASON) && /\bend\b/.test(firstP(f1).className) && f1t.includes('What was not sent:') && f1t.includes('Thanks <b>all</b>') && !f1.button('Approve') && !/The channel refused the send/.test(f1t), 'r6552 M1: a send the hub could not make — its end first and loudest: «Not sent» and the hub\'s own reason; then what was not sent, the text kept', f1t.slice(0, 280));
  const f1r = await failed(anchored(SCRIPT, "      if (p.state === 'failed' && (p.reason || oc.detail)) parts.push(", "      if (false) parts.push(", 'the hub\'s own sentence dropped'));
  ok(!f1r.text().includes(REASON), 'RED (the hub\'s own sentence dropped): its reason is gone');
  const f2 = await failed(SCRIPT, false), f2t = f2.text();
  ok(f2t.includes('Not sent: transport failure') && f2t.includes(REASON) && f2t.includes('could not be read') && !/may or may not/.test(f2t), 'r6552 M1: the press\'s OWN outcome stands when the read after it meets no connection (r6481) — never the unknown hold', f2t.slice(0, 280));
  const f2r = await failed(anchored(SCRIPT, "if ((c === 'failed' || c === 'unknown') && q0", "if (false && q0", 'the press\'s own outcome dropped (the tip)'), false);
  ok(/may or may not have been sent/.test(f2r.text()) && !f2r.text().includes(REASON), 'RED (the press\'s own outcome dropped, the tip): a send the hub refused reads as one whose fate is unknown');
  // M1: a LOST send says what the app's card says — its kind of unknown, never tried again by itself, look at the conversation — with the text
  const lostP = PROP({ state: 'unknown', outcome: { kind: 'lost', code: 'timeout', detail: 'socket hang up' } });
  const lost = async (script, lang = null) => (await page({ hash: '#outbox/p-1', script, lang, answers: () => readO(lostP) })).text();
  const l1 = await lost(SCRIPT), l1zh = await lost(SCRIPT, 'zh');
  ok(l1.includes('Outcome unknown: the request left and the answer was lost (socket hang up).') && l1.includes('This send is never retried automatically. Check the conversation on the platform before proposing it again.') && l1.includes('What may have gone out:Thanks <b>all</b>') && l1zh.includes('结果未知：请求已发出但回应丢失（socket hang up）。') && l1zh.includes('这次发送不会被自动重试'), 'r6552 M1: a LOST send — the app card\'s own sentences (its kind of unknown; never retried by itself; look at the conversation), en and zh, then what may have gone out', l1.slice(0, 320));
  const l1r = await lost(anchored(SCRIPT, "      if (p.state === 'unknown') parts.push(el('p', 'note', w('This send is never retried", "      if (false) parts.push(el('p', 'note', w('This send is never retried", 'the never-retried line cut'));
  ok(!/never retried/.test(l1r), 'RED (the never-retried line cut): a lost send no longer says it is not tried again by itself');
  // M2: a HELD send — «What will go out», never «What went out»
  const heldR = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ state: 'sending', outcome: { kind: 'held', vendor: 'Slack', until: Date.UTC(2026, 11, 1, 19, 47) } })) })).text();
  const h1 = await heldR(SCRIPT);
  ok(/it goes out by itself on/.test(h1) && h1.includes('What will go out:Thanks <b>all</b>') && !h1.includes('What went out:'), 'r6552 M2: a held send says what WILL go out — nothing went out yet', h1.slice(0, 240));
  ok((await heldR(anchored(SCRIPT, "sending: 'o_willGo'", "sending: 'o_wentOut'", 'the tip\'s heading'))).includes('What went out:'), 'RED (the tip): «What went out» over a send that is still held');
  // M3: a reaction's card names its mark and the message it answers (the author and the excerpt, marked), open and closed
  const reactP = (o = {}) => PROP({ kind: 'reaction', text: '', draftedBy: { kind: 'agent', id: 'a-1', name: 'Builder' }, reaction: { op: 'add', key: 'thumbsup', glyph: '👍', msg: 'm7', quote: { author: 'Dana', text: 'ship it‮ today' } }, ...o });
  const react = async (script, o) => page({ hash: '#outbox/p-1', script, answers: () => readO(reactP(o)) });
  const ra = await react(SCRIPT), rs2 = await react(SCRIPT, { state: 'sent' });
  ok(ra.text().includes('Builder wants to react 👍 to Dana: "ship it') && ra.nodes().some((n) => n.className === 'mark' && n.textContent === 'U+202E') && !ra.nodes().some((n) => n.tagName === 'P' && n.textContent === '') && /answered in VibeSpace/.test(ra.text()), 'r6552 M3: an open reaction says which mark, on which message — the app\'s sentence, its quote marked — then the door; no empty line', ra.text().slice(0, 240));
  ok(firstP(rs2).textContent === 'Sent' && rs2.text().includes('Builder reacted 👍 to Dana'), 'r6552 M3: a sent reaction — «Sent» first, then what was sent', rs2.text().slice(0, 200));
  const rr = await react(anchored(SCRIPT, "const words = p.kind === 'reaction' && x ?", "const words = false && x ?", 'the reaction\'s sentence cut (the tip)'));
  ok(!rr.text().includes('wants to react'), 'RED (the tip): the reaction\'s card says nothing of the reaction');
  const rc0 = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ kind: 'recall', text: '', state: 'sent', draftedBy: { kind: 'agent', name: 'Builder' }, recall: { msg: 'm8', quote: { text: 'the old figure' } } })) });
  ok(rc0.text().includes('Builder took back your message: "the old figure"'), 'r6552 M3: a recall says which message it takes back, as the app\'s card does');
  // (1) a rejected card: the end, the reason given, what was rejected
  const rejP = PROP({ state: 'rejected', reason: 'not this week', outcome: { kind: 'rejected', userReason: 'not this week' } });
  const rj = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => readO(rejP) })).text();
  const rj1 = await rj(SCRIPT);
  ok(rj1.indexOf('Rejected') === rj1.indexOf('Mail · Quarterly') + 'Mail · Quarterly'.length && rj1.includes('The reason given:not this week') && rj1.includes('What was rejected:Thanks <b>all</b>'), 'r6552 (1): a rejected card — «Rejected» first, the reason given, then what was rejected', rj1);
  ok(!(await rj(anchored(SCRIPT, "      if (p.state === 'rejected' && oc.userReason) parts.push(", "      if (false) parts.push(", 'the reason not drawn'))).includes('not this week'), 'RED (the reason not drawn): why the draft was rejected is gone');
  // (2) the end is the loudest line — a class of its own, drawn by the style
  ok(/\.note\.end\{[^}]*font-weight:600/.test(STYLE), 'r6552 (2): the style draws the end (`.note.end`) larger and bold, in the ink colour');
  const endQuiet = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "parts.push(marked('note end', isO));", "parts.push(marked('note', isO));", 'the end as quiet as the rest'), answers: () => readO(PROP({ state: 'sent' })) });
  ok(!/\bend\b/.test(firstP(endQuiet).className), 'RED (the end as quiet as the rest): no line stands out');
  // (3) signed out: the sign-in door ALONE, what was typed shown and said kept
  const soAlone = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP())) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('kept across the sign-in'); await P.wait(); await P.click(P.button('Approve edited')); return P; };
  const so = await soAlone(SCRIPT);
  ok(!so.buttons().length && JSON.stringify(so.links().map((l) => l.text)) === JSON.stringify(['Sign in']) && so.text().includes('Signed out — what you typed is still here.') && so.text().includes('kept across the sign-in') && !so.box(), 'r6552 (3): signed out — the sign-in door alone (no Reject, no Approve, no editor), what was typed shown and said kept', so.buttons().map((b) => b.textContent));
  const soR = await soAlone(anchored(SCRIPT, '    if (out) { if (editing', '    if (false) { if (editing', 'the tip\'s signed-out draw'));
  ok(soR.buttons().length >= 2, 'RED (the tip): live buttons above «Sign in» on the signed-out card', soR.buttons().map((b) => b.textContent));
  // (4) + (7): one step at a time — the Reject step puts the edit away (kept), «Reject» and «Back» only; the wake line on every open draw
  const oneStep = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ wakes: 1 })) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('an edit kept'); await P.wait(); await P.click(P.button('Reject…')); const inStep = { boxes: P.nodes().filter((n) => n.tagName === 'TEXTAREA').length, buttons: P.buttons().map((b) => b.textContent), wake: P.text().includes('Approving wakes Quarterly now: a billed turn') }; await P.wait(); if (P.button('Back')) await P.click(P.button('Back')); return { inStep, back: (P.box() || {}).value, wakeBack: P.text().includes('Approving wakes Quarterly now: a billed turn'), approve: !!P.button('Approve edited') }; };
  const st = await oneStep(SCRIPT);
  ok(st.inStep.boxes === 1 && JSON.stringify(st.inStep.buttons) === JSON.stringify(['Reject', 'Back']) && !st.inStep.wake && st.back === 'an edit kept' && st.approve && st.wakeBack, 'r6552 (4)(7) + r6597 S6: the Reject step alone — one box (the reason), «Reject» and «Back», no wake line (no Approve there); Back brings the edit back whole with «Approve edited» and the wake line', st);
  const stR = await oneStep(anchored(SCRIPT, 'const step = hold || out || rejecting;', 'const step = hold || out;', 'the edit and the reason open together (the tip)'));
  ok(stR.inStep.boxes === 2, 'RED (the tip): the edit box and the reason box open together', stR.inStep);
  const roundTrip = async (script) => { const session = new Map(); const P = await page({ hash: '#outbox/p-1', script, session, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP({ wakes: 1 }))) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('an edit across the sign-in'); await P.wait(); await P.click(P.button('Approve edited')); return page({ hash: '#outbox/p-1', script, session, answers: () => readO(PROP({ wakes: 1 })) }); };
  const rt = await roundTrip(SCRIPT);
  ok((rt.box() || {}).value === 'an edit across the sign-in' && rt.text().includes('Approving wakes Quarterly now: a billed turn') && !!rt.button('Approve edited'), 'r6552 (7): back from the sign-in with the edit — the wake line stands on the edited draw');
  const rtR = await roundTrip(anchored(SCRIPT, '    if (p.wakes && !step && ', '    if (p.wakes && editing === null && !step && ', 'the wake line moved under the unedited draw'));
  ok(!rtR.text().includes('Approving wakes'), 'RED (the wake line moved under the unedited draw): an edited draft approved with no word of the billed turn');
  // (5): every adapter the ENGINE registers — its own identity sentence a row of the app's dictionaries and of the page's table (equal), drawn in the page's language
  const CC6 = require(path.join(REPO, 'src/channel-caps.js'));
  const T6 = new Function(`return ${(SCRIPT.match(/const W = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)();
  const dict6 = (f) => { const out = {}; for (const m of read(f).matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*"),?\s*$/gm)) { try { out[JSON.parse(m[1])] = JSON.parse(m[2]); } catch { } } return out; };
  const ZH6 = dict6('src/lib/i18n-zh.js'), JA6 = dict6('src/lib/i18n-ja.js');
  const sentences = REG.list().filter((m) => m.caps && m.caps.identityMarkingText).map((m) => ({ kind: m.kind, text: String(m.caps.identityMarkingText) }));
  const unrowed6 = (list) => list.filter((x) => !ZH6[x.text] || !JA6[x.text] || !T6[x.text] || T6[x.text].zh !== ZH6[x.text] || T6[x.text].ja !== JA6[x.text]).map((x) => x.kind);
  ok(sentences.length >= 3 && sentences.some((x) => x.kind === 'agents') && !unrowed6(sentences).length, `r6552 (5): the ${sentences.length} adapters' own identity sentences (${sentences.map((x) => x.kind).join(', ')}) — each a row of the app's zh and ja dictionaries and of the page's table, equal`, unrowed6(sentences));
  ok(unrowed6([...sentences, { kind: 'planted', text: 'A planted sentence no table holds.' }]).join() === 'planted', 'RED (an adapter\'s sentence no row holds): named');
  const agentsWarn = CC6.identityWarning(REG.capsOf('agents'));
  const idZh = async (script) => (await page({ hash: '#outbox/p-1', lang: 'zh', script, answers: () => readO(PROP({ adapterId: 'agents', adapterLabel: 'Agents', identityWarning: agentsWarn })) })).text();
  const iz = await idZh(SCRIPT);
  ok(iz.includes(ZH6[agentsWarn.verbatim]) && !iz.includes(agentsWarn.verbatim) && iz.includes('批准'), 'r6552 (5): on a Chinese card the Agents account\'s identity sentence is Chinese — the page\'s row, the app\'s dictionary row', iz.slice(0, 240));
  ok((await idZh(anchored(SCRIPT, 'const inLang = (s) => (W[s] ? w(s) : String(s));', 'const inLang = (s) => String(s);', 'the sentence drawn as stored (the tip)'))).includes(agentsWarn.verbatim), 'RED (the tip): the one English paragraph on a Chinese card');
  ok(read('src/channel-caps.js').includes('  if (w.verbatim) return t(String(w.verbatim));') && CC6.identityWarningText(agentsWarn, { t: (x) => ZH6[x] || x }) === ZH6[agentsWarn.verbatim], 'r6552 (5): the app\'s card draws the same sentence through its word function (channel-caps identityWarningText)');
  // (7) MUST C's fast half: a view the REAL engine made — channels-engine's proposalView over its own registry (the fake account declares its marking unknown)
  const pe = await EW.eng.propose(AGENT, FA, FC, { text: 'from the real engine' });
  const ev = ((EW.eng.outboxView({ id: pe.proposal && pe.proposal.id }) || {}).proposals || [])[0] || {};
  const EP = await page({ hash: '#outbox/p-1', answers: () => readO(ev) });
  ok(!!pe.ok && ev.state === 'awaiting-approval' && !!ev.identityWarning && ev.identityWarning.level === 'warn' && EP.text().includes(CC6.identityWarningText(ev.identityWarning)) && !!EP.button('Approve') && EP.text().includes('from the real engine'), 'r6508 MUST C + r6552 (7): the page draws a view the REAL engine made (its proposalView, its own registry) — the identity line as the app\'s card says it, Approve offered', ev.identityWarning);
  const noneW = { level: 'none', marking: 'none', verbatim: '' };
  const none = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ identityWarning: noneW })) });
  ok(!!none.button('Approve') && !/recipient sees|not verified|on your behalf/.test(none.text()), 'r6552 (7): an identity warning at level none draws no line and keeps Approve');
  const noneR = await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, "    if (idw && idw.level === 'warn') parts.push(", "    if (idw) parts.push(", 'every level drawn as a warning'), answers: () => readO(PROP({ identityWarning: noneW })) });
  ok(/not verified/.test(noneR.text()), 'RED (every level drawn as a warning): a channel that marks nothing warned about');
  // (6) the hold draws no editor and no way back; its sentence is said ONCE however often «Read it again» fails
  const holdEd = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? 'reject' : readO(PROP())) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('edit in flight'); await P.wait(); await P.click(P.button('Approve edited')); return P; };
  const inHold = await holdEd(SCRIPT);
  ok(!inHold.box() && !inHold.button("Back to the draft's text") && !!inHold.button('Read it again') && inHold.text().includes('edit in flight') && !inHold.button('Approve'), 'r6552 (6): the hold draws no editor and no way back to the draft (both led to a live Approve without a read) — the edit shown, only «Read it again»');
  ok(!!(await holdEd(anchored(SCRIPT, 'const step = hold || out || rejecting;', 'const step = out || rejecting;', 'the editor in the hold (the tip)'))).button("Back to the draft's text"), 'RED (the tip): the hold offers the way back — a live Approve one press away');
  const twice = async (script) => { let mode = 'first'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? 'reject' : mode === 'first' ? readO(PROP()) : 'reject') }); await P.wait(); mode = 'cut'; await P.click(P.button('Approve')); for (let k = 0; k < 3; k++) { await P.wait(); await P.click(P.button('Read it again')); } return P.text(); };
  const tw = await twice(SCRIPT), count = (t, re) => (t.match(re) || []).length;
  ok(count(tw, /may or may not have been sent/g) === 1 && count(tw, /could not be read/g) === 1, 'r6552 (6): three failed «Read it again» — the hold\'s sentence once, the read\'s word once', tw.slice(-260));
  const twR = await twice(anchored(SCRIPT, "const hrow = el('div', 'row act'); if (note) hrow.append(", "const hrow = el('div', 'row act'); lastHold = note || lastHold; if (note) hrow.append(", 'the hold keeps its joined sentence (the tip)'));
  ok(count(twR, /could not be read/g) > 1, 'RED (the tip): each failed read adds its sentence again', count(twR, /could not be read/g));
  // (6) a conversation with no name is «this conversation» in the wake line; the head marked; the warning while editing; a gone draft's own sentence
  const noName = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ title: 'c-1af3', convId: 'c-1af3', wakes: 1 })) })).text();
  const nn = await noName(SCRIPT);
  ok(nn.includes('Approving wakes this conversation now: a billed turn') && !nn.includes('wakes c-1af3'), 'r6552 (6): a conversation with no name is «this conversation» in the wake line, never its raw id', nn.slice(0, 200));
  ok((await noName(anchored(SCRIPT, "name: p.title && p.title !== p.convId ? p.title : w('o_thisConv')", 'name: p.title || p.convId', 'the raw id named (the tip)'))).includes('wakes c-1af3'), 'RED (the tip): the raw id in the wake line');
  const headM = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ title: 'Quar‮terly' })) })).nodes().filter((n) => n.className === 'mark' && n.textContent === 'U+202E').length;
  ok(await headM(SCRIPT) >= 1, 'r6552 (6): the head\'s title is marked like every other string');
  ok(await headM(anchored(SCRIPT, "parts.push(marked('who', (p.adapterLabel", "parts.push(el('p', 'who', (p.adapterLabel", 'the head unmarked (the tip)')) === 0, 'RED (the tip): a reversing character in a conversation\'s name reads clean');
  const warnEd = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ text: 'pay to ‮evil' })) }); await P.wait(); await P.click(P.button('Edit…')); return { box: !!P.box(), warn: /The text carries invisible characters that change how it reads \(U\+202E\)/.test(P.text()) }; };
  const we = await warnEd(SCRIPT);
  ok(we.box && we.warn, 'r6552 (6): the hidden-character warning stands while editing too', we);
  ok(!(await warnEd(anchored(SCRIPT, "own0); if (hm0.length) parts.push(", "own0); if (false) parts.push(", 'no warning while editing (the tip)'))).warn, 'RED (the tip): the warning gone while the draft is edited');
  const gone = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => ({ status: 404, body: { code: 'not-found', error: 'no such proposal' } }) })).text();
  ok(/This draft is gone/.test(await gone(SCRIPT)), 'r6552 (6): a draft that is gone says a draft\'s sentence, not the For-you item\'s');
  ok(/This item is gone/.test(await gone(anchored(SCRIPT, "el('p', 'note', w('o_gone'))", "el('p', 'note', w('gone'))", 'the For-you sentence (the tip)'))), 'RED (the tip): a gone draft called a For-you item');
  // (7): the smalls of r6508 that had no red — who drafted it, no «will send as» on a closed card, the two heads, the way back from an edit
  const smalls = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ draftedBy: { kind: 'agent', id: 'a-1', name: 'Builder' }, attachments: [{ name: 'deck.pdf', bytes: 2048 }] })) }); const t0 = P.text(); await P.wait(); await P.click(P.button('Edit…')); return { by: /Drafted by Builder/.test(t0), msg: t0.includes('The message:'), files: t0.includes('Files:'), back: !!P.button("Back to the draft's text") }; };
  const sm = await smalls(SCRIPT);
  ok(sm.by && sm.msg && sm.files && sm.back, 'r6508 (1)(7)(8) once more, now beside their reds', sm);
  ok(!(await smalls(anchored(SCRIPT, 'if (dby) parts.push(', 'if (false) parts.push(', 'who drafted it unsaid'))).by, 'RED (r6508 (1), who drafted it unsaid)');
  ok(!(await smalls(anchored(SCRIPT, "parts.push(el('p', 'note', w('o_msgHead')), body);", 'parts.push(body);', 'the message head cut'))).msg, 'RED (r6508 (7), the message head cut)');
  ok(!(await smalls(anchored(SCRIPT, "if (Array.isArray(p.attachments) && p.attachments.length) parts.push(el('p', 'note', w('o_filesHead')));", '', 'the files head cut'))).files, 'RED (r6508 (7), the files head cut)');
  ok(!(await smalls(anchored(SCRIPT, "parts.push(box, btn(w('o_editBack'), () => { editing = null; renderO(); })); }", 'parts.push(box); }', 'no way back from an edit'))).back, 'RED (r6508 (8), no way back from an edit)');
  ok(/Will send as/.test((await page({ hash: '#outbox/p-1', script: anchored(SCRIPT, '    if (!open) {   // r6508 MUST B', '    if (false) {   // r6508 MUST B', 'the closed card drawn as an open one'), answers: () => readO(PROP({ state: 'rejected' })) })).text()), 'RED (r6508 (5), the closed card drawn as an open one): «Will send as» beside its end');
  // (7) a recipient that hides a character never reads clean
  const rcpt = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ replyEnvelope: { to: 'boss‮@x.example' } })) })).nodes().filter((n) => n.className === 'mark' && n.textContent === 'U+202E').length;
  ok(await rcpt(SCRIPT) === 1, 'r6552 (7): a recipient row that hides a character is marked');
  ok(await rcpt(anchored(SCRIPT, "const kv = (k, v) => { const row = el('p', 'detail', w(k) + ': '); revealInto(row, v); return row; };", "const kv = (k, v) => el('p', 'detail', w(k) + ': ' + v);", 'the rows unmarked')) === 0, 'RED (the rows unmarked): the recipient reads clean');
  // (8) the app's reply box: a reply whose fate is unknown keeps the app's own sentence under the box — never «Could not reply»
  const IR = require(path.join(REPO, 'src/inbox-reply.js'));
  const nb = IR.replyBoxView({ show: true, enabled: true, code: null }, { code: 'may_have_sent', why: 'x' }), nbSend = IR.replyBoxView({ show: true, enabled: true, code: null }, { code: 'send_failed', why: 'EPIPE' });
  ok(nb.note && nb.note.key === 'It may have been sent — look at the conversation before sending again.' && nbSend.note.key === 'Could not reply: {why}', 'r6552 (8): the box\'s note for a reply that may have been sent is the app\'s own sentence (a named failure keeps «Could not reply»)', { nb: nb.note, nbSend: nbSend.note });
}

{
  // ── r6597: THE SMALLS UNDER U2 (主开发's third pictures and the cure round): each a leg, each with a red able to fail ──
  const firstP7 = (P) => P.nodes().filter((n) => n.tagName === 'P' && !/\bwho\b/.test(n.className))[0] || { textContent: '', className: '' };
  const dict7 = (f) => { const out = {}; for (const m of read(f).matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*"),?\s*$/gm)) { try { out[JSON.parse(m[1])] = JSON.parse(m[2]); } catch { } } return out; };
  const ZH7 = dict7('src/lib/i18n-zh.js'), CC7 = require(path.join(REPO, 'src/channel-caps.js'));
  // S1: a failed send's bold line in the person's language (the app card's word for its code); the hub's own sentence small under it
  const REASON7 = 'transport: no live inbox for this conversation on any reachable machine';
  const failP7 = PROP({ state: 'failed', reason: REASON7, outcome: { kind: 'refused', code: 'transport', detail: 'no live inbox for this conversation on any reachable machine' } });
  const failed7 = async (script, lang = null) => page({ hash: '#outbox/p-1', script, lang, answers: () => readO(failP7) });
  const s1 = await failed7(SCRIPT), s1zh = await failed7(SCRIPT, 'zh');
  const small = (P) => P.nodes().filter((n) => n.tagName === 'P' && n.className === 'note' && n.textContent === REASON7).length;
  ok(firstP7(s1).textContent === 'Not sent: transport failure' && small(s1) === 1 && firstP7(s1zh).textContent === '未发送：' + ZH7['transport failure'] && small(s1zh) === 1, 'r6597 S1: a failed send\'s bold line is the app card\'s word for its code, in the person\'s language (zh with the full-width colon); the hub\'s own sentence the small line under it', { en: firstP7(s1).textContent, zh: firstP7(s1zh).textContent });
  const s1r = await failed7(anchored(SCRIPT, "w('o_notSent', { why: CODE_WORDS[oc.code] ? w(CODE_WORDS[oc.code]) : w('failed') })", "w('o_notSent', { why: p.reason })", 'the hub\'s raw sentence in the bold line (the tip)'), 'zh');
  ok(firstP7(s1r).textContent.includes(REASON7), 'RED (the tip): an English engineer\'s sentence in a Chinese card\'s boldest line');
  // S2: signed out with two kept texts — each under its own head
  const twoKept = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP())) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('the edit, kept'); await P.wait(); await P.click(P.button('Reject…')); await P.type('the reason, kept'); await P.wait(); await P.click(P.button('Reject')); return P.text(); };
  const s2 = await twoKept(SCRIPT);
  ok(s2.includes('Your edit:the edit, kept') && s2.includes('Your reason for rejecting:the reason, kept') && s2.indexOf('Your edit:') < s2.indexOf('Your reason for rejecting:'), 'r6597 S2: signed out with two kept texts — each under its own head (the edit; the reason for rejecting)', s2.slice(-200));
  ok(!(await twoKept(anchored(SCRIPT, "parts.push(el('p', 'note', w('o_keptEdit')), el('p', 'detail kept', String(editing)));", "parts.push(el('p', 'detail kept', String(editing)));", 'the edit\'s head cut'))).includes('Your edit:'), 'RED (the edit\'s head cut): two texts with no word telling which is which');
  // S3: the Reject step opened from an edit says the edit is kept and Back returns to it
  const fromEdit = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP()) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('an edit in waiting'); await P.wait(); await P.click(P.button('Reject…')); return P.text(); };
  ok((await fromEdit(SCRIPT)).includes('Your edit is kept — Back returns to it.'), 'r6597 S3: the Reject step opened from an edit says in one line that the edit is kept and Back returns to it');
  ok(!(await fromEdit(anchored(SCRIPT, "if (rejecting && editing !== null && editing !== p.text && String(editing).trim()) parts.push(", "if (false) parts.push(", 'the line cut'))).includes('Your edit is kept'), 'RED (the line cut): a person may take the edit for lost');
  // S4: a closed card's sentence in the tense of its end
  const react7 = (st) => readO(PROP({ kind: 'reaction', text: '', state: st, draftedBy: { kind: 'agent', id: 'a-1', name: 'Builder' }, reaction: { op: 'add', key: 'thumbsup', glyph: '👍', msg: 'm7', quote: { author: 'Ada', text: 'heads up' } } }));
  const tense = async (script, st) => (await page({ hash: '#outbox/p-1', script, answers: () => react7(st) })).text();
  const tSent = await tense(SCRIPT, 'sent'), tRej = await tense(SCRIPT, 'rejected'), tOpen = await tense(SCRIPT, 'awaiting-approval');
  ok(tSent.includes('Builder reacted 👍 to Ada: "heads up"') && !tSent.includes('wants to') && tRej.includes('Builder wanted to react 👍 to Ada') && tOpen.includes('Builder wants to react 👍 to Ada'), 'r6597 S4: a closed card\'s sentence is in the tense of its end — sent «reacted», rejected «wanted to», open «wants to»', { tSent: tSent.slice(-90), tRej: tRej.slice(-90) });
  ok((await tense(anchored(SCRIPT, "const tense = p.state === 'sent' ? 1 :", "const tense = 0, tenseAsEnded = p.state === 'sent' ? 1 :", 'the open card\'s tense on every card (the tip)'), 'sent')).includes('wants to'), 'RED (the tip): a sent reaction still «wants to»');
  // S5: the Chinese rows — full-width colon, comma and brackets; no space around «你»
  const T7 = new Function(`return ${(SCRIPT.match(/const W = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)();
  const HALF = /[一-鿿。]\s*[,:(]|[,:]\s*[一-鿿]|\)\s*[一-鿿]|\(\s*[一-鿿]|\s你\s/;   // «你» itself spaced is red; a name in {who} keeps its spaces (the identity line, whose {who} is always «你», is held by the draw below)
  const LITERAL = (k) => /Received: header|from: \{name: /.test(k);   // two adapters' identity sentences hold a header's and a code's own literal form
  const halfRows = (tbl) => Object.keys(tbl).filter((k) => !LITERAL(k) && HALF.test(tbl[k].zh || '')).map((k) => k.slice(0, 40));
  ok(!halfRows(T7).length, 'r6597 S5: every Chinese row of the page uses the full-width colon, comma and brackets, and never spaces «你» (the two literal identity forms aside)', halfRows(T7));
  ok(halfRows({ ...T7, planted: { en: 'x', zh: '将以 你 的身份发送, 好(吗)' } }).join() === 'planted', 'RED (a planted row with half-width marks): named');
  const sendAsZh = await page({ hash: '#outbox/p-1', lang: 'zh', answers: () => readO(PROP()) });
  ok(sendAsZh.text().includes('将以你的身份发送'), 'r6597 S5: «将以你的身份发送» drawn with no space around «你»');
  // S6: the wake line only where Approve is offered — not in the Reject step, not signed out, not in the hold
  const wakeWhere = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP({ wakes: 1 }))) }); const W8 = 'Approving wakes Quarterly now: a billed turn'; const open = P.text().includes(W8); await P.wait(); await P.click(P.button('Reject…')); const inStep = P.text().includes(W8); await P.type('why'); await P.wait(); await P.click(P.button('Reject')); return { open, inStep, out: P.text().includes(W8) }; };
  const wk = await wakeWhere(SCRIPT);
  ok(wk.open && !wk.inStep && !wk.out, 'r6597 S6: the wake line is drawn only where Approve is offered — the open card; not the Reject step, not the signed-out card', wk);
  const wkR = await wakeWhere(anchored(SCRIPT, "if (p.wakes && !step && ", "if (p.wakes && ", 'the wake line everywhere (the tip)'));
  ok(wkR.inStep && wkR.out, 'RED (the tip): an instruction about a press that is not on the card', wkR);
  // S7: a press's note is said beside a failed read once, never kept as the hold's sentence
  const noteOnce = async (script) => { let mode = 'first'; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 200, body: { ok: true, proposal: { state: 'sent' } } } : mode === 'first' ? readO(PROP()) : 'reject') }); await P.wait(); mode = 'cut'; await P.click(P.button('Approve')); const first = P.nodes().some((n) => n.tagName === 'P' && n.textContent.startsWith('Sent ')); await P.wait(); await P.click(P.button('Read it again')); return { first, again: P.nodes().some((n) => n.tagName === 'P' && n.textContent.startsWith('Sent ')) }; };
  const no = await noteOnce(SCRIPT);
  ok(no.first && !no.again, 'r6597 S7: «Sent» said beside the failed read after the press, not repeated as a hold\'s sentence by «Read it again»', no);
  ok((await noteOnce(anchored(SCRIPT, "return renderO([lastHold || note,", "return renderO([(lastHold = lastHold || note),", 'the tip\'s keep of any note'))).again, 'RED (the tip): a press\'s note becomes the hold\'s sentence');
  // S7: a kept reason re-opens the Reject step only on the return from a sign-in — not after Back and a later read, not at a later fresh open
  const afterBack = async (script) => { let code = null; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'changed-since-shown', error: 'changed' } } : readO(PROP())) }); await P.wait(); await P.click(P.button('Reject…')); await P.type('a reason, then Back'); await P.click(P.button('Back')); await P.wait(); await P.click(P.button('Approve')); return { boxes: P.nodes().filter((n) => n.tagName === 'TEXTAREA').length, approve: !!P.button('Approve') }; };
  const ab = await afterBack(SCRIPT);
  ok(ab.boxes === 0 && ab.approve, 'r6597 S7: Back from the Reject step, then a read (changed since shown): the step does not come back unasked', ab);
  ok((await afterBack(anchored(SCRIPT, "rejecting = p0.state === 'awaiting-approval' && (rejecting || back);", "rejecting = p0.state === 'awaiting-approval' && !!String(reason).trim();", 'the tip\'s reopen by any kept reason'))).boxes === 1, 'RED (the tip): the Reject step comes back after any read');
  const signRound = async (script) => { const session = new Map(); const P = await page({ hash: '#outbox/p-1', script, session, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP())) }); await P.wait(); await P.click(P.button('Reject…')); await P.type('kept across the sign-in'); await P.wait(); await P.click(P.button('Reject')); const back = await page({ hash: '#outbox/p-1', script, session, answers: () => readO(PROP()) }); const later = await page({ hash: '#outbox/p-1', script, session, answers: () => readO(PROP()) }); return { back: (back.box() || {}).value || '', later: later.nodes().filter((n) => n.tagName === 'TEXTAREA').length }; };
  const sr = await signRound(SCRIPT);
  ok(sr.back === 'kept across the sign-in' && sr.later === 0, 'r6597 S7: the return from the sign-in opens the Reject step with the reason in its box; a later fresh open does not', sr);
  ok((await signRound(anchored(SCRIPT, "...(outDraw && rejecting ? { step: 'reject' } : {})", '', 'the sign-in mark cut'))).back === '', 'RED (the sign-in mark cut): the reason is back but the step is not');
  // S7 (the round): a held send that has since gone — read again, «Sent» and what went out
  const heldGone = async (script) => { let posted = false; const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => { if (o.method === 'POST') { posted = true; return { status: 200, body: { ok: true, held: true, proposal: PROP({ state: 'sending', outcome: { kind: 'held', vendor: 'Slack', until: Date.UTC(2026, 11, 1, 19, 47) } }) } }; } return readO(posted ? PROP({ state: 'sent' }) : PROP()); } }); await P.wait(); await P.click(P.button('Approve')); return P; };
  const hg = await heldGone(SCRIPT), hgt = hg.text();
  ok(firstP7(hg).textContent === 'Sent' && hgt.includes('What went out:Thanks <b>all</b>') && !hgt.includes('What will go out:'), 'r6597 S7: a send the press left held and the read finds gone — «Sent» first, what went out, never «will go out» (the press\'s own held sentence stays a small line under the end, r6481)', hgt.slice(0, 200));
  ok((await heldGone(anchored(SCRIPT, "{ sent: 'o_wentOut', sending:", "{ sent: 'o_willGo', sending:", 'a sent one headed as held'))).text().includes('What will go out:'), 'RED (a sent one headed as held): «What will go out» over a send that went');
  // the round: MUST C's fast leg (a view the REAL engine made) with a red of its own
  const pe7 = await EW.eng.propose(AGENT, FA, FC, { text: 'the engine, once more' });
  const ev7 = ((EW.eng.outboxView({ id: pe7.proposal && pe7.proposal.id }) || {}).proposals || [])[0] || {};
  const idLine = async (script) => (await page({ hash: '#outbox/p-1', script, answers: () => readO(ev7) })).text().includes(CC7.identityWarningText(ev7.identityWarning));
  ok(await idLine(SCRIPT), 'r6597 (the round): the engine\'s own view draws its identity line …');
  ok(!(await idLine(anchored(SCRIPT, "    if (idw && idw.level === 'warn') parts.push(", "    if (false) parts.push(", 'the identity line cut'))), 'RED (the identity line cut): the engine\'s view drawn with no word of who the recipient sees');
}

{
  // ── r6635 S8: THE DRAFT CARD's ANSWER LINE AND ACTION ROW ALWAYS IN VIEW — the vault form's own sticky row (`row act`), never two things
  // stuck at once, a field that takes the focus never under the row (the real height is the heavy leg's) ──
  const acts8 = (P) => P.nodes().filter((n) => /\bact\b/.test(n.className));
  const stuckDoors = (P) => P.root.children.filter((n) => n.tagName === 'A' && /\bdoor\b/.test(n.className));
  const open8 = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP({ wakes: 1 })) }); await P.click(P.button('Approve')); return P; };
  const o8 = await open8(SCRIPT), r8 = acts8(o8);
  ok(r8.length === 1 && r8[0].all().some((n) => n.tagName === 'BUTTON' && n.textContent === 'Approve') && r8[0].all().some((n) => /armnote/.test(n.className)) && !stuckDoors(o8).length,
    'r6635 S8: the open draft — ONE sticky row (the vault form\'s `row act`) holds its buttons, and a press\'s word stands inside it; nothing else stuck', r8.map((n) => n.className));
  ok(!acts8(await open8(anchored(SCRIPT, "const acts = el('div', 'row act'), noFile", "const acts = el('div', 'row'), noFile", 'the plain row (the tip)'))).length, 'RED (the tip\'s plain row): the draft card\'s actions scroll away on a tall card');
  const step8 = await page({ hash: '#outbox/p-1', answers: () => readO(PROP()) });
  await step8.wait(); await step8.click(step8.button('Reject…'));
  const sr8 = acts8(step8), box8 = step8.box();
  ok(sr8.length === 1 && !!box8 && !sr8[0].all().includes(box8) && /html\{scroll-padding-bottom:/.test(STYLE), 'r6635 S8: in the Reject step the reason box stands above the sticky row, never inside it — and a focused box scrolls clear of the row (the form\'s own html scroll-padding-bottom, no rule of S8\'s own)');
  const closed8 = await page({ hash: '#outbox/p-1', answers: () => readO(PROP({ state: 'sent' })) });
  ok(!acts8(closed8).length && stuckDoors(closed8).length === 1, 'r6635 S8: a closed draft has no action row — its lone door is the one thing stuck (main>.door)');
  const out8 = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readO(PROP())) }); await P.wait(); await P.click(P.button('Edit…')); await P.type('kept'); await P.wait(); await P.click(P.button('Approve edited')); return P; };
  const so8 = await out8(SCRIPT), sor8 = acts8(so8);
  ok(sor8.length === 1 && sor8[0].all().some((n) => n.tagName === 'A' && n.textContent === 'Sign in') && /Signed out/.test(sor8[0].all().map((n) => n.textContent).join(' ')) && !stuckDoors(so8).length, 'r6635 S8: signed out — the sentence and «Sign in» are ONE sticky row under what was kept (never the row and a door stuck apart)');
  const hold8 = await page({ hash: '#outbox/p-1', answers: (pth, o) => (o.method === 'POST' ? 'reject' : readO(PROP())) });
  await hold8.wait(); await hold8.click(hold8.button('Approve'));
  const hr8 = acts8(hold8);
  ok(hr8.length === 1 && hr8[0].all().some((n) => n.tagName === 'BUTTON' && n.textContent === 'Read it again') && /may or may not have been sent/.test(hr8[0].all().map((n) => n.textContent).join(' ')), 'r6635 S8: the hold — its sentence and «Read it again» are ONE sticky row');
  // r6663 (3): a box a press opens comes into view (the vault card's own way: scrollIntoView nearest; the form's scroll padding keeps it above the row)
  const look3 = async (script) => { const P = await page({ hash: '#outbox/p-1', script, answers: () => readO(PROP()) }); await P.wait(); await P.click(P.button('Edit…')); const ed = (P.doc.looked || []).slice(-1)[0]; const edOk = !!ed && ed === P.box(); await P.wait(); await P.click(P.button('Reject…')); const rj = (P.doc.looked || []).slice(-1)[0]; return { edOk, rjOk: !!rj && rj === P.box() && rj !== ed }; };
  const l3 = await look3(SCRIPT);
  ok(l3.edOk && l3.rjOk, 'r6663 (3): «Edit…» and «Reject…» bring the box they open into view at once (above the sticky row)', l3);
  const l3r = await look3(anchored(SCRIPT, "  const lookAt = () => { const b = root.querySelector('textarea');", "  const lookAt = () => { const b = null;", 'nothing brought into view (the tip)'));
  ok(!l3r.edOk && !l3r.rjOk, 'RED (the tip): the opened box stays far below the screen and nothing moves', l3r);
}

console.log('③c U2: THE REACH AND WAKE REQUEST CARDS (r6400 item 18, r6483): the record\'s fixed facts, the item\'s own lines, the app\'s press');
const REACH = (o = {}) => ({ kind: 'reach', id: 'rq-1', status: 'open', principal: { kind: 'agent', id: 'agent-A', name: 'Alpha' }, why: 'to answer the customer', at: 1, where: { adapterId: 'slack-x', adapterLabel: 'Slack', convId: 'C1', key: 'slack-x/C1', title: '#support' }, ...o });
const WAKE = (o = {}) => ({ kind: 'watch', id: 'wr-1', status: 'open', principal: { kind: 'agent', id: 'agent-A', name: 'Alpha' }, why: 'deploys', at: 1, expiresAt: 9e12, where: { adapterId: 'slack-x', adapterLabel: 'Slack', convId: 'C2', key: 'slack-x/C2', title: '#ops' },
  lines: { text: { key: '{agent} asks to be woken by {where}', params: { agent: 'Alpha', where: '#ops' } }, detail: [
    { key: 'Approve writes: wake {agent} now (a billed turn) on every new message in {where}, at most {cap} wakes a day.', params: { agent: 'Alpha', where: '#ops', cap: 20 } },
    { key: 'Reason: {reason}', params: { reason: 'deploys' } },
    { key: 'Deny changes nothing. Without it, the agent can still ask for the news on its next turn (free).' },
    { key: 'Unanswered, it expires in {n} days — the agent can ask again.', params: { n: 7 } }] }, ...o });
const readR = (q) => ({ status: 200, body: { request: q } });
{
  // the REACH card: the record's own facts — who, which conversation (its label, and the id the grant binds), why; it starts no turn
  const R1 = await page({ hash: '#request/rq-1', answers: () => readR(REACH()) });
  const t1 = R1.text();
  ok(t1.includes('Alpha requests access to #support') && t1.includes('Slack · #support') && !t1.includes('agent-A') && t1.includes('Reason: to answer the customer') && t1.includes('The grant binds this one conversation: slack-x/C1.') && /It starts no turn\./.test(t1) && !!R1.button('Deny') && R1.button('Approve').className === 'main' && R1.calls[0].path === '/api/channels/reach-requests/rq-1',
    'U2 the REACH card: who asks, which conversation — its label AND the id the grant binds —, the reason, what Approve grants and that it starts no turn; Deny / «Approve» (r6663 (8): the card\'s lines already say «this one conversation»)', t1.slice(0, 300));
  // the WAKE card: the item's own lines (one item per request), worded from the page's table — the billed turn said BEFORE the press
  const W1 = await page({ hash: '#request/wr-1', answers: () => readR(WAKE()) });
  const t2 = W1.text();
  ok(t2.includes('Alpha asks to be woken by #ops') && t2.includes('Approve writes: wake Alpha now (a billed turn) on every new message in #ops, at most 20 wakes a day.') && t2.includes('Deny changes nothing.') && t2.includes('it expires in 7 days') && !!W1.button('Approve') && !!W1.button('Deny'),
    'U2 the WAKE card: every line the app\'s card draws for it — who is woken, on which messages, where, at most N a day, each a BILLED turn (said before the press), the reason, what Deny does, when it expires', t2.slice(0, 300));
  const Wz = await page({ hash: '#request/wr-1', lang: 'zh', answers: () => readR(WAKE()) });
  ok(!/asks to be woken/.test(Wz.text()) && Wz.text().includes('Alpha') && Wz.text().includes('#ops') && Wz.buttons().length === 2, 'U2 on a Chinese page the wake card is worded from the page\'s own table (the app\'s zh rows)', Wz.text().slice(0, 160));
  const Wx = await page({ hash: '#request/wr-1', answers: () => readR(WAKE({ lines: { text: { key: '{agent} asks to be woken by {where}', params: {} }, detail: [{ key: 'A sentence this page does not hold' }] } })) });
  ok(!Wx.button('Approve') && /This request is decided in VibeSpace\./.test(Wx.text()) && Wx.links().some((l) => l.href === '/'), 'U2 a wake line whose key the page\'s table lacks: door-only (the build word\'s item 6), never a card with a line missing');
  const H = await page({ hash: '#request/wr-9', answers: () => readR({ kind: 'held', id: 'wr-9' }) }), M = await page({ hash: '#foryou/ut-m', answers: (pth) => (pth.startsWith('/api/user-todos/') ? readOf(ITEM({ id: 'ut-m', action: { type: 'open-channel', adapterId: 'slack-x', convId: 'C1', key: 'slack-x/C1' } }), { page: AS.askPageView(ITEM({ id: 'ut-m', via: 'channels', action: { type: 'open-channel', adapterId: 'slack-x', convId: 'C1', key: 'slack-x/C1' } })).page, chips: [] }) : readR({ kind: 'many', todoId: 'ut-m' })) });
  ok(!H.button('Approve') && /held digest/.test(H.text()) && !M.button('Approve') && /More than one request waits on this item/.test(M.text()), 'U2 a held digest (its Deliver starts a billed turn) and an item two open requests share: door-only, each said (r6483 (6))');
  // THE PRESS: the app's own route and body; the arming; the ends
  let st = 'open';
  const P = await page({ hash: '#request/rq-1', answers: (pth, o) => { if (o.method === 'POST') { st = 'approved'; return { status: 200, body: { ok: true } }; } return readR(REACH({ status: st })); } });
  await P.click(P.button('Approve'));
  const held = !P.posts().length && /Just appeared/.test(P.text());
  await P.wait(); await P.click(P.button('Approve'));
  ok(held && P.posts().length === 1 && P.posts()[0].path === '/api/channels/reach-requests/rq-1/approve' && JSON.stringify(P.posts()[0].body) === '{}' && /Approved/.test(P.text()) && !P.button('Deny'), 'U2 Approve: held inside the arming window, then ONE POST to the app\'s own decide route with the app\'s body ({}); read again: «Approved», no button', P.posts());
  let st2 = 'open';
  const D = await page({ hash: '#request/wr-1', answers: (pth, o) => { if (o.method === 'POST') { st2 = 'denied'; return { status: 200, body: { ok: true } }; } return readR(WAKE({ status: st2 })); } });
  await D.wait(); await D.click(D.button('Deny'));
  ok(D.posts()[0].path === '/api/channels/reach-requests/wr-1/deny' && /Denied — nothing changed/.test(D.text()), 'U2 Deny: the decide route\'s deny, then «Denied — nothing changed»');
  const ends = {};
  for (const x of ['expired', 'withdrawn']) ends[x] = (await page({ hash: '#request/wr-1', answers: () => readR(WAKE({ status: x })) })).text();
  ok(/It expired unanswered\./.test(ends.expired) && /The agent took its ask back\./.test(ends.withdrawn), 'U2 a closed request says which end it met (expired, withdrawn)', ends);
  const closedOrder = async (script) => { const P = await page({ hash: '#request/rq-1', script, answers: () => readR(REACH({ status: 'denied' })) }); return P.nodes().filter((n) => n.tagName === 'P' || n.tagName === 'H1').map((n) => n.textContent); };
  const P_H1 = (co) => co.some((t) => t.includes('Alpha requests access to'));
  const co = await closedOrder(SCRIPT);
  ok(co[0] === 'Denied — nothing changed' && P_H1(co), 'r6532 on the request card: a closed request says ITS END first, then the facts', co.slice(0, 3));
  const coR = await closedOrder(anchored(SCRIPT, '    if (!open && q.status) {   // r6532', '    if (false) {   // r6532', 'the end said after the facts (the tip)'));
  ok(coR[0] !== 'Denied — nothing changed', 'RED (the end after the facts, the tip): the closed request opens with its facts', coR.slice(0, 2));
  // row B-5418: ONE OF A TEAM ASKS: the third button, what the press says of the place that was drawn, and a place that has moved
  const LEADS = { team: 'T-1', title: 'Harbour works', lead: true, place: 'T-1:lead' }, ofTeam = async (label, { team = LEADS, script = SCRIPT, reply = null, then = team } = {}) => {
    let end = 'open', now = team; const Q = await page({ hash: '#request/rq-1', script, answers: (pth, o) => { if (o.method !== 'POST') return readR(REACH({ status: end, team: now })); if (reply) { now = then; return reply; } end = 'approved'; return { status: 200, body: { ok: true } }; } });
    const labels = Q.buttons().map((b) => b.textContent), text = Q.text(); await Q.wait(); await Q.click(Q.button(label)); return { labels, text, sent: Q.posts().map((c) => c.body), after: Q.text(), left: Q.buttons().map((b) => b.textContent) };
  }, S = JSON.stringify;
  const whole = await ofTeam('Allow'), only = await ofTeam('Only the lead'), member = await ofTeam('Only this one', { team: { ...LEADS, lead: false, place: 'T-1:member' } });
  ok(S(whole.labels) === S(['Deny', 'Only the lead', 'Allow']) && /the lead can give it to its members and does not ask you again/.test(whole.text) && S(whole.sent) === S([{ place: 'T-1:lead' }]) && /Approved/.test(whole.after) && S(only.sent) === S([{ place: 'T-1:lead', alone: true }]) && S(member.labels) === S(['Deny', 'Only this one', 'Allow']) && S(member.sent) === S([{ place: 'T-1:member', alone: true }]),
    'row B-5418 a team\'s request: «Allow» and «Only the lead» (of a member, «Only this one»), each press with the place that the card drew', { whole, only, member });
  const onlyR = await ofTeam('Only the lead', { script: anchored(SCRIPT, "{ place: curR.team.place, ...(alone ? { alone: true } : {}) }", '{ place: curR.team.place }', 'which button it was is not said') });
  ok(S(onlyR.sent) === S(whole.sent), 'RED (which button it was is not said): «Only the lead» gives what «Allow» gives', onlyR.sent);
  const moved = await ofTeam('Allow', { reply: { status: 409, body: { code: 'place_moved', error: 'moved' } }, then: { ...LEADS, lead: false, place: 'T-1:member' } }), unread = await ofTeam('Allow', { reply: { status: 503, body: { code: 'place_unread', error: 'unread' } } });
  ok(/Nothing was given: who leads that team/.test(moved.after) && moved.left.includes('Only this one') && !moved.left.includes('Only the lead') && /cannot read right now who leads that team/.test(unread.after) && unread.left.includes('Allow'), 'row B-5418 another leads by then, or nobody can say who does: nothing was given, by name, and the card as it stands now, to be answered again', { moved, unread });
  // the refusals: signed out; decided elsewhere (a code on the closed list) read again; a code off the list: the hold
  const O = await page({ hash: '#request/rq-1', answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readR(REACH())) });
  await O.wait(); await O.click(O.button('Deny'));
  ok(/Signed out\./.test(O.text()) && O.links().some((l) => l.text === 'Sign in' && l.href === '/login#request/rq-1'), 'U2 a press refused as signed out: «Signed out.» and «Sign in» back to THIS card');
  let st3 = 'open';
  const B = await page({ hash: '#request/rq-1', answers: (pth, o) => { if (o.method === 'POST') { st3 = 'denied'; return { status: 409, body: { code: 'bad-state', error: 'request already denied' } }; } return readR(REACH({ status: st3 })); } });
  await B.wait(); await B.click(B.button('Approve'));
  ok(/Denied — nothing changed/.test(B.text()) && !B.button('Approve'), 'U2 decided elsewhere (409 bad-state, on the closed list): the request read again — it says which end it met');
  const unk = async (script) => { const Q = await page({ hash: '#request/rq-1', script, answers: (pth, o) => (o.method === 'POST' ? { status: 409, body: { code: 'brand-new-code', error: 'something new' } } : readR(REACH())) }); await Q.wait(); await Q.click(Q.button('Approve')); return { again: !!Q.button('Read it again'), approve: !!Q.button('Approve'), text: Q.text() }; };
  const u1 = await unk(SCRIPT);
  ok(u1.again && !u1.approve && /may or may not have been done/.test(u1.text), 'U2 a code the closed list lacks: the hold («it may or may not have been done», only «Read it again»)', u1);
  const u1r = await unk(anchored(SCRIPT, 'if (stood(r) && r.status < 500) return loadR(named(r));', 'if (r.status < 500) return loadR(named(r));', 'any code taken as a refusal, on the request card'));
  ok(!u1r.again && u1r.approve, 'RED (any code taken as a refusal): the card stays open with Approve armed after a fate the page cannot know');
  // the For-you item of a request is drawn as its request card (read by the item's id); an item no request answers keeps the door
  const F1 = await page({ hash: '#foryou/ut-w', answers: (pth) => (pth.startsWith('/api/user-todos/') ? readOf(ITEM({ id: 'ut-w', action: { type: 'channel-watch-request', id: 'wr-1' } }), { page: AS.askPageView(ITEM({ id: 'ut-w', via: 'channels', action: { type: 'channel-watch-request', id: 'wr-1' } })).page, chips: [] }) : readR(WAKE())) });
  ok(F1.calls.map((c) => c.path).join() === '/api/user-todos/ut-w,/api/channels/reach-requests/ut-w' && F1.text().includes('Alpha asks to be woken by #ops') && !!F1.button('Approve'), 'U2 a For-you wake item: the page reads its request BY THE ITEM\'s id and draws the wake card', F1.calls.map((c) => c.path));
  const F2 = await page({ hash: '#foryou/ut-o', answers: (pth) => (pth.startsWith('/api/user-todos/') ? readOf(ITEM({ id: 'ut-o', text: 'An outbox pointer', action: { type: 'open-channel', adapterId: 'x', convId: 'y', key: 'x/y' } }), { page: AS.askPageView(ITEM({ id: 'ut-o', via: 'channels', action: { type: 'open-channel', adapterId: 'x', convId: 'y', key: 'x/y' } })).page, chips: [] }) : { status: 404, body: { code: 'not-found' } }) });
  ok(!F2.text().includes('An outbox pointer') && /This kind of item is answered in VibeSpace\./.test(F2.text()) && F2.links().some((l) => l.href === '/') && !F2.button('Approve'), 'U2 + r6704 S2: an open-channel item no request answers (the Outbox pointer shares the type) and carries no word keys: the door and why — never the hub\'s English words');
}
{
  // THE COPIED WORDS (r6483 (3), item 6): every row keyed by the app's own English sentence carries the app's zh and ja rows exactly
  const T = new Function(`return ${(SCRIPT.match(/const W = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)();
  const dict = (f) => { const out = {}; for (const m of read(f).matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*"),?\s*$/gm)) { try { out[JSON.parse(m[1])] = JSON.parse(m[2]); } catch { } } return out; };
  const ZH = dict('src/lib/i18n-zh.js'), JA = dict('src/lib/i18n-ja.js');
  const copied = (tbl) => Object.keys(tbl).filter((k) => tbl[k].en === k && k.length > 6);
  const parted = (tbl) => copied(tbl).filter((k) => ZH[k] !== tbl[k].zh || JA[k] !== tbl[k].ja);
  const c = copied(T);
  ok(c.length >= 15 && !parted(T).length, `U2 the request cards' ${c.length} sentences copied from the app's dictionaries are equal to its zh and ja rows (a row that parts is red)`, parted(T));
  const planted = { ...T, 'Denied — nothing changed': { ...T['Denied — nothing changed'], zh: '已拒绝' } };
  ok(parted(planted).join() === 'Denied — nothing changed', 'RED (a copied row whose zh parted from the app\'s): named', parted(planted));
}
{
  // ── r6663 THE LAW: a For-you item is drawn by the card of ITS OWN KIND, NAMED by the hub's read (the real askPageView over the real rows) —
  // never by a shared mark; a field that takes a secret only for the vault's own kinds; every kind marked as having a card, drawn and read ──
  const FA7 = require(path.join(REPO, 'src/foryou-actions.js'));
  const kindItem = { 'secret-request': { type: 'secret-request', requestId: 'sr-1', kind: 'password', name: 'db-password' }, 'channel-watch-request': { type: 'channel-watch-request', id: 'wr-1' }, 'open-channel': { type: 'open-channel', adapterId: 'slack-x', convId: 'C1', key: 'slack-x/C1' }, 'channel-access-request': { type: 'channel-access-request', id: 'rq-1', adapterId: 'slack-x', convId: 'C1', key: 'slack-x/C1' } /* 主开发 r8831: an access request answered on its item — the same request card */ };
  const drawnAs = async (view, type) => {
    const item = ITEM({ id: 'ut-k', via: 'channels', action: kindItem[type] }), v = view(item);
    const P = await page({ hash: '#foryou/ut-k', answers: (pth) => (pth.startsWith('/api/user-todos/') ? { status: 200, body: { item, ...v } } : readR(type === 'channel-watch-request' ? WAKE() : REACH())) });
    return { page: v.page, vault: !!P.button('Save to vault') || P.nodes().some((n) => n.tagName === 'INPUT'), request: P.calls.some((c) => c.path.startsWith('/api/channels/reach-requests/')) && !!P.button('Approve') };
  };
  const seen = [];
  for (const t of FA7.PAGE_TYPES) seen.push({ t, card: FA7.pageCardOf(t), formed: !!kindItem[t], ...(kindItem[t] ? await drawnAs(AS.askPageView, t) : {}) });
  ok(seen.length >= 3 && seen.every((x) => x.formed && x.page === x.card && (x.card === 'vault' ? x.vault && !x.request : x.request && !x.vault)), 'r6663 THE LAW: an item of EVERY kind that has a page card is drawn by ITS OWN named card — the vault\'s paste request as the vault form, a reach request\'s and a wake request\'s item and the Outbox pointer as the request card (read by the item\'s id); no secret field on a request', seen);
  const MFA = mutantCopies('one-card-shared-mark', REPO).load('src/foryou-actions.js', anchored(read('src/foryou-actions.js'), "  if (pageCardOf(a.type) !== 'vault' ||", "  if (!PAGE_TYPES.includes(a.type) ||", 'the shared mark (the trial 6171660a3)'));
  const viaShared = (item) => { const v = AS.askPageView(item), c = MFA.vaultCardOf(item); return c ? { ...v, page: 'vault', vault: { id: String((item.action || {}).requestId || ''), ...c } } : v; };
  const red = await drawnAs(viaShared, 'channel-watch-request');
  ok(red.vault && !red.request, 'RED (the shared mark, as at the trial): a wake request\'s item drawn as the vault\'s paste form — a secret field, «Save to vault», no Approve', red);
}
{
  // ── r6663 smalls (4)–(8) on the request cards ──
  const pOf = (P) => P.nodes().filter((n) => n.tagName === 'P' || n.tagName === 'H1');
  // (4) a closed request's end is its loudest line
  const end4 = async (script) => { const P = await page({ hash: '#request/rq-1', script, answers: () => readR(REACH({ status: 'denied' })) }); return (pOf(P)[0] || {}).className; };
  ok(await end4(SCRIPT) === 'note end', 'r6663 (4): a closed request says its end as the card\'s loudest line (`.note.end`, as the draft card and the plain ask)');
  ok(await end4(anchored(SCRIPT, "      parts.push(el('p', 'note end', end));   // r6663 (4)", "      parts.push(el('p', 'note', end));   // r6663 (4)", 'the end in the smallest grey')) === 'note', 'RED (the end in the smallest grey type, the tip)');
  // (5) a closed request draws no line that no longer applies
  const lines5 = async (script) => { const r = (await page({ hash: '#request/rq-1', script, answers: () => readR(REACH({ status: 'approved' })) })).text(), wk = (await page({ hash: '#request/wr-1', script, answers: () => readR(WAKE({ status: 'denied' })) })).text(); return { r, wk }; };
  const l5 = await lines5(SCRIPT), open5 = (await page({ hash: '#request/rq-1', answers: () => readR(REACH()) })).text();
  ok(!/The grant binds|It starts no turn|Approving grants/.test(l5.r) && !/Deny changes nothing|it expires in/.test(l5.wk) && /The grant binds/.test(open5), 'r6663 (5): a closed reach card drops «the grant binds…» and what Approve grants; a closed wake card drops what Deny does and when it expires — an open card keeps them', l5);
  const l5r = await lines5(anchored(anchored(SCRIPT, "      if (open) parts.push(el('p', 'note', w('r_bound',", "      if (true) parts.push(el('p', 'note', w('r_bound',", 'the reach lines kept'), ".filter((l) => open || (!R_OPEN_ONLY.includes(l.key) && (q.status === 'approved' || !R_APPROVED_ONLY.includes(l.key))))", ".filter((l) => true)", 'the wake lines kept'));
  ok(/The grant binds/.test(l5r.r) && /Deny changes nothing/.test(l5r.wk), 'RED (the tip): a closed card still tells how to decide it');
  // (6) decided elsewhere: the page's own words under the end, never the hub's raw sentence
  const else6 = async (script) => { let st = 'open'; const P = await page({ hash: '#request/rq-1', script, answers: (pth, o) => { if (o.method === 'POST') { st = 'denied'; return { status: 409, body: { code: 'bad-state', error: 'request already denied' } }; } return readR(REACH({ status: st })); } }); await P.wait(); await P.click(P.button('Approve')); return P.text(); };
  const e6 = await else6(SCRIPT), e6zh = await (async () => { let st = 'open'; const P = await page({ hash: '#request/wr-1', lang: 'zh', answers: (pth, o) => { if (o.method === 'POST') { st = 'approved'; return { status: 409, body: { code: 'bad-state', error: 'request already approved' } }; } return readR(WAKE({ status: st })); } }); await P.wait(); await P.click(P.buttons().find((b) => b.className === 'main')); return P.text(); })();
  ok(e6.includes('It had already been denied — nothing more was done here.') && !/Refused|already denied$/.test(e6) && e6zh.includes('它已经被批准了——这里没有再做任何事。') && !/request already/.test(e6zh), 'r6663 (6): decided elsewhere — under the end, the page\'s own words for «already denied» / «already approved», in the page\'s language', { e6: e6.slice(0, 160), e6zh: e6zh.slice(0, 120) });
  ok(/Refused/.test(await else6(anchored(SCRIPT, "    if (r.d.code === 'bad-state') { elsewhereR = true; return loadR(null); }", '', 'the hub\'s raw sentence (the tip)'))), 'RED (the tip): «Refused: request already denied» under the end');
  // (7) the card's main line names the asker by name; no id a person cannot read
  const main7 = async (script) => { const R = await page({ hash: '#request/rq-1', script, answers: () => readR(REACH()) }), Wk = await page({ hash: '#request/wr-1', script, answers: () => readR(WAKE()) }); const h = (P) => (P.nodes().find((n) => n.tagName === 'H1') || {}).textContent; return { r: h(R), w: h(Wk), id: R.text().includes('agent-A') }; };
  const m7 = await main7(SCRIPT);
  ok(m7.r === 'Alpha requests access to #support' && m7.w === 'Alpha asks to be woken by #ops' && !m7.id, 'r6663 (7): the card\'s main line names the asker by its name (the reach card and the wake card); the conversation\'s long id is nowhere', m7);
  ok(!(await main7(anchored(SCRIPT, "      const h1 = el('h1'); revealInto(h1,", "      const h1 = el('p', 'who'); revealInto(h1,", 'the asker in the small grey line (the tip)'))).r, 'RED (the tip): the asker in the small grey line');
  // (8) the words: one word for the asker in Chinese; the whole account worded by the page; the counts without a plural slip; the reach buttons in one row
  const acct = WAKE({ where: { adapterId: 'slack-x', adapterLabel: 'Slack', convId: null, key: null, title: null }, lines: { text: { key: '{agent} asks to be woken by {where}', params: { agent: 'Alpha', where: 'the whole account Slack' } }, detail: [
    { key: 'Approve writes: wake {agent} now (a billed turn) on every new message in {where}, at most {cap} wakes a day.', params: { agent: 'Alpha', where: 'the whole account Slack', cap: 40 } },
    { key: 'Unanswered, it expires in {n} days — the agent can ask again.', params: { n: 7 } },
    { key: 'It already has {n} notifications of its own and {m} wake asks waiting.', params: { n: 1, m: 0 } }] } });
  const words8 = async (script) => { const zh = (await page({ hash: '#request/wr-1', lang: 'zh', script, answers: () => readR(acct) })).text(), en = (await page({ hash: '#request/wr-1', script, answers: () => readR(acct) })).text(), R = await page({ hash: '#request/rq-1', script, answers: () => readR(REACH()) }); return { zh, en, buttons: R.buttons().map((b) => b.textContent) }; };
  const w8 = await words8(SCRIPT);
  ok(!w8.zh.includes('助手') && w8.zh.includes(zhSays('Unanswered, it expires in {n} days — the agent can ask again.').split('——')[1]) && w8.zh.includes(cardZh('r_wholeAccount').replace('{account}', 'Slack')) && !w8.zh.includes('the whole account') && w8.en.includes('Its own notifications already: 1 · wake asks waiting: 0.') && !/1 notifications/.test(w8.en) && JSON.stringify(w8.buttons) === JSON.stringify(['Deny', 'Approve']), 'r6663 (8): one word for the asker on the Chinese card; «the whole account» said by the page in its language; the counts with no plural slip; the reach card\'s two buttons «Deny» · «Approve» in one row', { buttons: w8.buttons, zh: w8.zh.slice(0, 200) });
  const w8r = await words8(anchored(SCRIPT, "  const wordedR = (l, q) => {", "  const wordedR = (l, q) => l, wordedR0 = (l, q) => {", 'the hub\'s English place and plural (the tip)'));
  ok(w8r.zh.includes('the whole account') && /1 notifications/.test(w8r.en), 'RED (the tip): «the whole account Slack» inside a Chinese line, «1 notifications»');
}

{
  // ── r6704 (take 10's «Still wrong» 5–8): the request cards' and the plain ask's part ──
  // S1: signed out on a (tall) plain ask, the sticky row that says «Signed out» carries «Sign in» (its place on a tall card is the heavy suite's)
  const s1 = async (script) => { const P = await page({ script, answers: (pth, o) => (o.method === 'POST' ? { status: 401, body: {} } : readOf(ITEM())) }); await P.wait(); await P.type('a reply'); await P.click(P.button('Send')); const row = P.nodes().find((n) => /\bact\b/.test(n.className)); return { inRow: !!row && row.all().some((n) => n.tagName === 'A' && n.textContent === 'Sign in') && /Signed out/.test(row.textContent), outside: P.root.children.some((n) => n.tagName === 'A' && n.textContent === 'Sign in') }; };
  const v1 = await s1(SCRIPT);
  ok(v1.inRow && !v1.outside, 'r6704 S1: signed out at Send, «Sign in» stands IN the sticky row with «Signed out» — never the card\'s last line out of view', v1);
  ok(!(await s1(anchored(SCRIPT, "    if (extra) { if (out) row.append(extra); else parts.push(extra); }", "    if (extra) parts.push(extra);", 'the sign-in after the card (the tip)'))).inRow, 'RED (the tip): «Sign in» the card\'s last line');
  // S2: the Outbox pointer — its own lines in the page's language, no English item words, never the engine's bookkeeping
  const BOOK = 'Approve, edit or reject in the conversation window (this item opens it) or in the Outbox. This item is retracted by the channels engine when the last proposal leaves awaiting-approval.';
  const ptr = ITEM({ id: 'ut-p', text: 'Proposals awaiting approval in Ledger', detail: 'English detail', action: { type: 'open-channel', adapterId: 'agents', convId: 'c-9', key: 'agents/c-9' }, i18n: { text: { key: 'Proposals awaiting approval in {title}', params: { title: 'Ledger' } }, detail: [
    { key: '{n} proposal(s) awaiting your approval in {adapter} · {title}.', params: { n: 2, adapter: 'Agents', title: 'Ledger' } }, { key: 'Latest ({who}): "{text}"', params: { who: 'Builder', text: 'ship it' } }, { key: BOOK }] } });
  const s2 = async (script, lang = null) => (await page({ hash: '#foryou/ut-p', lang, script, answers: (pth) => (pth.startsWith('/api/user-todos/') ? readOf(ptr, { page: AS.askPageView(ptr).page, chips: [] }) : { status: 404, body: { code: 'not-found' } }) })).text();
  const p2en = await s2(SCRIPT), p2zh = await s2(SCRIPT, 'zh');
  ok(p2zh.includes('Ledger 有提案等你审批') && !/Proposals awaiting|awaiting your approval|Latest \(/.test(p2zh) && !/retracted|channels engine/.test(p2en + p2zh) && p2en.includes('Proposals awaiting approval in Ledger') && p2en.includes('2 proposal(s) awaiting your approval in Agents · Ledger.'), 'r6704 S2: the Outbox pointer draws its own lines in the page\'s language (no English item words on a Chinese page) and never the engine\'s bookkeeping sentence — then the door', { zh: p2zh.slice(0, 160) });
  ok(/English detail/.test(await s2(anchored(SCRIPT, "return fromItem && cur ? draw(...ownLinesR(cur.item || {}),", "return fromItem && cur ? draw(...headOf(cur.item || {}),", 'the item\'s head as the hub wrote it (the tip)'), 'zh')), 'RED (the tip): the hub\'s English item words on a Chinese card');
  // S3: a denied or withdrawn wake card keeps no «Approve writes…»; an approved one keeps what was written
  const s3 = async (script) => ({ denied: (await page({ hash: '#request/wr-1', script, answers: () => readR(WAKE({ status: 'denied' })) })).text(), withdrawn: (await page({ hash: '#request/wr-1', script, answers: () => readR(WAKE({ status: 'withdrawn' })) })).text(), approved: (await page({ hash: '#request/wr-1', script, answers: () => readR(WAKE({ status: 'approved' })) })).text() });
  const v3 = await s3(SCRIPT);
  ok(!/Approve writes/.test(v3.denied) && !/Approve writes/.test(v3.withdrawn) && /Approve writes: wake Alpha now/.test(v3.approved), 'r6704 S3: a denied or withdrawn wake card draws no line worded for a press that is gone; an approved one keeps what was written');
  ok(/Approve writes/.test((await s3(anchored(SCRIPT, "(!R_OPEN_ONLY.includes(l.key) && (q.status === 'approved' || !R_APPROVED_ONLY.includes(l.key))))", "(!R_OPEN_ONLY.includes(l.key)))", 'kept on every end (the tip)'))).denied), 'RED (the tip): «Approve writes: wake … now (a billed turn)» under «Denied — nothing changed»');
  // S4: one word for each thing on the Chinese reach card
  const s4 = async (script) => (await page({ hash: '#request/rq-1', lang: 'zh', script, answers: () => readR(REACH()) })).text();
  const v4 = await s4(SCRIPT), ASKS = cardZh('r_grants').split('；')[0], CONV = ASKS.split('看到')[1], TWICE = `批准只让${CONV}看到${CONV}`;
  ok(v4.includes(ASKS) && !v4.includes(`${CONV}看到${CONV}`), 'r6704 S4: the Chinese reach card names the asker and the conversation it reaches with their own words');
  ok((await s4(anchored(SCRIPT, `zh: '${ASKS}；`, `zh: '${TWICE}；`, 'one word for two things (the tip)'))).includes(TWICE), 'RED (the tip): «批准只让这一个会话看到这一个会话»');
  // r6714 (U2's full round, the MUST): a REFUSED or failed read never leaves a person without the door into the app
  const refused = async (script) => { const P = await page({ hash: '#request/rq-1', script, answers: () => ({ status: 403, body: { code: 'cross_site', error: 'refused' } }) }); return { door: P.links().some((l) => l.href === '/'), retry: !!P.button('Try again') }; };
  const rf = await refused(SCRIPT);
  ok(rf.door && rf.retry, 'r6714: a refused read draws its sentence, «Try again» AND the door into the app', rf);
  ok(!(await refused(anchored(SCRIPT, "btn(w('retry'), () => loadR(note)), door());", "btn(w('retry'), () => loadR(note)));", 'the door cut (the tip)'))).door, 'RED (the tip): a refused read leaves only a Retry that fails every time');
}

console.log('④ the digest and the chips on the real routes (items 9, 10, 11)');
{
  const UT = require(path.join(REPO, 'src/user-todos.js'));
  const R = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
  fs.mkdirSync(path.join(TMP, 'todos'), { recursive: true });   // the store's own folder (its writes land: a reply's answer is then written, never «not on disk»)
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
  // r6423 MUST 2: ONE REPLY TO AN ITEM AT A TIME — the conversation stopped, so the reply reopens it (held here by a placed gate);
  // the phone's request is cut while the hub goes on; the second press passes the digest (the item is still open) and is refused
  const inFlight = async (Routes) => {
    const sdir = path.join(TMP, 'todos-' + Math.random().toString(16).slice(2)); fs.mkdirSync(sdir, { recursive: true });
    const st = new UT.UserTodoManager({ dataDir: sdir, onChange: () => { } });
    const it = st.add('claude:stopped', { text: 'Go ahead?', detail: 'd', by: 'agent', origin: 'agent', via: 'ask' });
    const sends = []; let release = null; const gate = new Promise((r) => { release = r; });
    const a2 = express(); a2.use(express.json());
    Routes.registerItemReadRoute(a2, { userTodos: st });
    Routes.registerUserTodoReplyRoutes(a2, { userTodos: st, activeSessions: new Map(), sessionStatusKey: (x, id) => 'claude:' + id, reopen: () => gate.then(() => ({ ok: true, sessionId: 's-re' })), sendUserInput: (id, frame) => { sends.push(frame); return { ok: true, msgId: 'm' + sends.length }; } });
    const s2 = await new Promise((r) => { const x = a2.listen(0, '127.0.0.1', () => r(x)); });
    const port = s2.address().port;
    const ask = (pth, body, { cut = false } = {}) => new Promise((resolve) => { const b = body ? JSON.stringify(body) : null; const rq = http.request({ host: '127.0.0.1', port, path: pth, method: b ? 'POST' : 'GET', headers: b ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } : {} }, (x) => { let d = ''; x.on('data', (c) => d += c); x.on('end', () => resolve({ status: x.statusCode, json: JSON.parse(d || '{}') })); }); rq.on('error', () => resolve({ status: 0, cut: true })); rq.end(b || undefined); if (cut) setTimeout(() => { rq.destroy(); }, 60); });
    const shown = (await ask('/api/user-todos/' + it.id)).json.shown;
    const first = ask(`/api/user-todos/${it.id}/reply`, { text: 'yes, go', shown }, { cut: true });
    await new Promise((r) => setTimeout(r, 150));
    const secondP = ask(`/api/user-todos/${it.id}/reply`, { text: 'yes, go', shown });
    await new Promise((r) => setTimeout(r, 150));
    release(); const second = await secondP; await first; await new Promise((r) => setTimeout(r, 200));
    s2.closeAllConnections?.(); s2.close();
    return { second, sends: sends.length, status: st.get(it.id).status };
  };
  const g = await inFlight(R);
  ok(g.second.status === 409 && g.second.json.code === 'reply_in_flight' && g.sends === 1 && g.status !== 'open', 'MUST 2 on the real route: the first reply held in its reopen, its request CUT; the second press (same digest) refused reply_in_flight; ONE reply reaches the conversation, the item resolved by it', g);
  const tipRoute = mutantCopies('one-card-reply', REPO).load('src/routes/user-todos-reply.js', anchored(read('src/routes/user-todos-reply.js'), 'if (replying.has(item.id)) return fail(', 'if (false) return fail(', 'the in-flight guard cut (the tip)'), 'noguard');
  const gr = await inFlight(tipRoute);
  ok(gr.sends === 2, 'RED (the tip\'s route, no guard): the same two presses type the reply TWICE into the conversation', gr);
  // r6479 (b) on the real route: a failure AFTER the reply is in the conversation answers with NO code of its own — a named code tells
  // the page «nothing was sent». The live road and the reopen road, each with the store throwing right after the send
  const afterSend = async (Routes, live, throwIn = false) => {
    const sdir = path.join(TMP, 'todos-' + Math.random().toString(16).slice(2)); fs.mkdirSync(sdir, { recursive: true });
    const st = new UT.UserTodoManager({ dataDir: sdir, onChange: () => { } });
    const it = st.add(live ? 'claude:s9' : 'claude:stopped', { text: 'Go?', detail: 'd', by: 'agent', origin: 'agent', via: 'ask' });
    st.resolveByReply = () => { throw new Error('the store broke after the send'); };
    const sends = [];
    const a3 = express(); a3.use(express.json());
    Routes.registerItemReadRoute(a3, { userTodos: st });
    Routes.registerUserTodoReplyRoutes(a3, { userTodos: st, activeSessions: live ? new Map([['s9', { pty: {}, mode: 'chat', name: 'nine' }]]) : new Map(), sessionStatusKey: (x, id) => 'claude:' + id, reopen: async () => ({ ok: true, sessionId: 's-re' }), sendUserInput: (id, frame) => { sends.push(frame); if (throwIn) throw new Error('the bookkeeping after the write broke'); return { ok: true, msgId: 'm' + sends.length }; } });
    const s3 = await new Promise((r) => { const x = a3.listen(0, '127.0.0.1', () => r(x)); });
    const ask = (pth, body) => new Promise((resolve, reject) => { const b = body ? JSON.stringify(body) : null; const rq = http.request({ host: '127.0.0.1', port: s3.address().port, path: pth, method: b ? 'POST' : 'GET', headers: b ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } : {} }, (x) => { let d = ''; x.on('data', (c) => { d += c; }); x.on('end', () => { let j = null; try { j = JSON.parse(d); } catch { } resolve({ status: x.statusCode, json: j || {} }); }); }); rq.on('error', reject); if (b) rq.write(b); rq.end(); });
    const shown = (await ask('/api/user-todos/' + it.id)).json.shown;
    const r = await ask(`/api/user-todos/${it.id}/reply`, { text: 'go', shown });
    s3.close();
    return { status: r.status, code: r.json.code || null, error: r.json.error || '', flag: r.json.mayHaveSent === true, sends: sends.length };
  };
  const live = await afterSend(R, true), viaReopen = await afterSend(R, false);
  ok(live.sends === 1 && live.status === 500 && live.code === null && /may have been sent/.test(live.error) && viaReopen.sends === 1 && viaReopen.status === 500 && viaReopen.code === null && /may have been sent/.test(viaReopen.error), 'r6479 (b) on the real route: the store throwing AFTER the reply was typed into the conversation (live, and through the reopen) answers 500 with NO code — never send_failed / resume_failed — so the page re-reads, never «not sent»', { live, viaReopen });
  const oldCatch = mutantCopies('one-card-reply-catch', REPO).load('src/routes/user-todos-reply.js', anchored(anchored(read('src/routes/user-todos-reply.js'), "res.status(500).json(sent.done ? { error: 'the reply may have been sent, then: ' + e.message, mayHaveSent: true } : { error: e.message, code: 'send_failed' });", "res.status(500).json({ error: e.message, code: 'send_failed' });", 'the live catch names send_failed always'), "if (sent.done) res.status(500).json({ error: 'the reply may have been sent to the reopened conversation, then: ' + e.message, reopened: true, mayHaveSent: true }); else fail(", 'fail(', 'the reopen catch names resume_failed always'), 'oldcatch');
  const liveR = await afterSend(oldCatch, true), reopenR = await afterSend(oldCatch, false);
  // r6502 (g): THE APP's OWN CARD reads the plain flag in its own words — look at the conversation before sending again, never «Could not reply»
  const UA = read('src/lib/user-todos-actions.js'), KEYW = 'It may have been sent — look at the conversation before sending again.';
  ok(UA.includes("if (r && r.mayHaveSent) { const may = t('It may have been sent — look at the conversation before sending again.'); replyFailures.set(id, { code: 'may_have_sent', why: may }); showToast(failWords ? failWords(may, { mayHaveSent: true }) : may, { type: 'warn', duration: 12000 }); return false; }") && UA.includes("failWords: (why, o) => (o && o.mayHaveSent ?") && read('src/lib/i18n-zh.js').includes('"{label}: changed to {value} — the agent may have been told: look at the conversation before telling it again.":') && UA.indexOf('if (r && r.mayHaveSent)') < UA.indexOf("t('Could not reply: {why}'") && read('src/lib/i18n-zh.js').includes(JSON.stringify(KEYW) + ':') && read('src/lib/i18n-ja.js').includes(JSON.stringify(KEYW) + ':'), 'r6502 (g): the app\'s card meets the reply route\'s «may have been sent» flag with its own words (en, zh, ja) before any «Could not reply»');
  ok(liveR.code === 'send_failed' && reopenR.code === 'resume_failed', 'RED (the catches as they were): a reply already in the conversation answered «send_failed» / «resume_failed» — named codes the page reads as «nothing was sent»', { liveR, reopenR });
  // r6481: the send itself THROWS after the frame went in (the bookkeeping after the write) — the catch cannot know: no code
  const inSend = await afterSend(R, true, true);
  ok(inSend.sends === 1 && inSend.status === 500 && inSend.code === null && inSend.flag && live.flag && viaReopen.flag && /may have been sent/.test(inSend.error), 'r6481: the send throwing AFTER its write (live road) answers 500 with NO code — the mark is set before the send is called', inSend);
  const lateMark = mutantCopies('one-card-reply-mark', REPO).load('src/routes/user-todos-reply.js', anchored(read('src/routes/user-todos-reply.js'), "      sent.done = true;   // r6481: a throw from here on may come after the frame was typed in — answered with no code (a returned refusal stays named)\n", '', 'the mark set only after the send returned'), 'latemark');
  const inSendR = await afterSend(lateMark, true, true);
  ok(inSendR.code === 'send_failed', 'RED (the mark only after the send returned): a reply already typed in answered «send_failed» — «nothing was sent» on the page', inSendR);
  const one = store.add('claude:s1', { text: 'Status?', detail: 'x', by: 'agent', origin: 'agent', via: 'ask' });
  let threw = null; try { store.setStatus(one.id, 'done', 'user', { shown: 'q1:0:0' }); } catch (e) { threw = e; }
  const before = store.get(one.id).status;
  store.setStatus(one.id, 'done', 'user', { shown: AS.askShownDigest(store.get(one.id)) });
  ok(!!threw && threw.code === 'changed_since_shown' && before === 'open' && store.get(one.id).status === 'done', 'the store\'s setStatus: a stale `shown` throws changed_since_shown and changes nothing; the fresh one marks it');
  const SRV = read('server.js');
  ok(/userTodos\.setStatus\(req\.params\.id, req\.body\?\.status, 'user', \{ pressed: press, shown: req\.body\?\.shown \}\)/.test(SRV) && /e\.code === 'decision_final' \|\| e\.code === 'changed_since_shown' \|\| e\.code === 'ask_saving'\)/.test(SRV), 'server.js\'s status route hands the press\'s `shown` down and answers the refusal 409 by its code (two lines edited, none added)');
  const base = { id: 'ut-1', text: 't', detail: 'd', options: ['a'], status: 'open', createdAt: 1 };
  const moves = ['id', 'text', 'detail', 'options', 'status', 'createdAt'].filter((k) => AS.askShownDigest({ ...base, [k]: k === 'options' ? ['b'] : k === 'createdAt' ? 2 : 'z' }) === AS.askShownDigest(base));
  ok(!moves.length && AS.askShownDigest(base) === AS.askShownDigest({ ...base, urgency: 'high', reply: null }), 'askShownDigest moves with each shown field (id, text, detail, options, status, createdAt) and with nothing else', moves);
  const kinds = [[{ via: 'ask' }, true], [{ via: 'ask', action: { type: 'x' } }, false], [{ via: 'ask', i18n: { text: { key: 'k' } } }, false], [{ via: 'ask', jobId: 'j' }, false], [{ via: 'ask', card: {} }, false], [{ via: 'ask', kind: 'notice' }, false], [{ origin: 'agent' }, false], [{ via: 'ask', open: { kind: 'x' } }, false], [{ via: 'ask', facts: { a: 1 } }, false], [{ via: 'ask', clearedAt: 5 }, false]];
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
  ok(c.status === 200 && c.h['content-security-policy'] === "frame-ancestors 'none'" && c.h['referrer-policy'] === 'no-referrer' && c.h['cache-control'] === 'no-store' && c.h['cross-origin-opener-policy'] === 'same-origin', '/card.html: frame-ancestors none, no Referer, no-store, and its own browsing context group (Cross-Origin-Opener-Policy same-origin — B-3dc8 P2 U2b)', c.h);
  ok(s.status === 200 && !s.h['content-security-policy'] && !s.h['referrer-policy'] && s.h['cache-control'] !== 'no-store' && n.status === 200 && !n.h['content-security-policy'], 'another public file — and a file of the same name in a sub-folder — gets none of them');
  srv.close();
}

console.log('⑥ the sign-in return (item 8): back to the card only for a card\'s fragment');
{
  const LP = require(path.join(REPO, 'src/login-page.js'));
  const page = LP.loginHtml({ passwordEnabled: true, nonce: 'n', lang: 'en' });
  const homeSrc = (page.match(/const HOME = [^\n]+\n\s*const home = [^\n]+/) || [''])[0];
  const homeOf = (hash) => new Function('location', `${homeSrc}\nreturn home();`)({ hash });
  const rows = [['#foryou/ut-1', '/card.html#foryou/ut-1'], ['', '/'], ['#outbox/p-1', '/card.html#outbox/p-1'], ['#request/rq-1', '/card.html#request/rq-1'], ['#vault/x', '/'], ['#foryou/a/../../x', '/'], ['#//evil.example', '/'], ['#foryou/ut-1#x', '/'], ['#foryou/' + 'b'.repeat(81), '/']];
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
  ok(/const cardBase = \(\) => \{ const pp = getPublishedPages\(\); return pp && typeof pp\.publicBase === 'function' \? pp\.publicBase\(\) : ''; \};/.test(AR) && (AR.match(/getPublishedPages\(\); return pp/g) || []).length === 1 && /if \(app\.locals\) app\.locals\.cardBase = cardBase;/.test(AR) && /serverSetting, cardBase \}\);/.test(AR) && /const publicBase = \(\) => String\(publicUrl\(\) \|\| ''\)/.test(PP),
    'cardBase is the published pages\' own publicUrl — the instance\'s address record (server.js hands it instanceUrl.url()), no Host anywhere on the road — ONE function, handed to this door and to the vault\'s paste request (app.locals; B-3dc8 r6520 7)');
  // r6423 (d): THE DOOR RUN — the real filing route (src/agent-routes/status.js register) over the real store, a stand-in
  // conversation; one base set, one empty; a hostile Host header on the request never enters the address
  const regPath = require.resolve(path.join(REPO, 'src/server/artifact-registry.js'));
  require.cache[regPath] = { id: regPath, filename: regPath, loaded: true, exports: { presentAsk() { } } };   // the conversation's Artifacts list: not this leg's
  const STR = require(path.join(REPO, 'src/agent-routes/status.js'));
  const fileWith = async (base) => {
    const dir = path.join(TMP, 'door-' + Math.random().toString(16).slice(2)); fs.mkdirSync(dir, { recursive: true });   // the store's own folder, as the hub's data/ is
    const st = new (require(path.join(REPO, 'src/user-todos.js')).UserTodoManager)({ dataDir: dir, onChange: () => { } });
    const a3 = express(); a3.use(express.json());
    STR.register(a3, { activeSessions: new Map(), sessionStatus: { snapshot: () => ({}) }, userTodos: st, sessionStatusKey: (x, id) => 'claude:' + id, clearAsAgent: () => { }, agentSession: () => [{ name: 'Builder' }, 'sid-door'], toolOn: () => true, toolDisabled: () => { }, bookkept: () => { }, handoverItems: () => [], serverSetting: () => undefined, cardBase: () => base });
    const s3 = await new Promise((r) => { const x = a3.listen(0, '127.0.0.1', () => r(x)); });
    const b = JSON.stringify({ add: { text: 'Ship it?' } });
    const out = await new Promise((resolve) => { const rq = http.request({ host: '127.0.0.1', port: s3.address().port, path: '/api/agent/user-todo', method: 'POST', headers: { host: 'evil.example:9', 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } }, (x) => { let d = ''; x.on('data', (c) => d += c); x.on('end', () => resolve({ status: x.statusCode, json: JSON.parse(d || '{}') })); }); rq.end(b); });
    s3.close(); return out;
  };
  const withBase = await fileWith('https://hub.example'), noBase = await fileWith('');
  const idA = withBase.json.item && withBase.json.item.id, idB = noBase.json.item && noBase.json.item.id;
  ok(withBase.status === 200 && !!idA && JSON.stringify(withBase.json.card) === JSON.stringify({ url: `https://hub.example/card.html#foryou/${idA}`, relative: false }) && noBase.status === 200 && JSON.stringify(noBase.json.card) === JSON.stringify({ url: `/card.html#foryou/${idB}`, relative: true }) && !JSON.stringify([withBase.json, noBase.json]).includes('evil.example'),
    'THE DOOR RUN (r6423 (d)): the real filing route answers card — the instance\'s own address + the path, or the relative path, said — and the request\'s Host (evil.example) is nowhere in it', { a: withBase.json.card, b: noBase.json.card, status: [withBase.status, noBase.status] });
  delete require.cache[regPath];
  // U1b: THE OUTBOX DOOR — an awaiting draft's answer (reply, compose, each compose row) carries its card; vibespace-channels prints it
  const CHN = read('data/bin/vibespace-channels');
  ok(/const outboxCard = \(r\) => \{\n  if \(!r \|\| !r\.ok \|\| !r\.proposal \|\| r\.proposal\.state !== 'awaiting-approval'\) return;\n  try \{[^\n]*\n    const pp = getPublishedPages\(\);\n    const card = require\('\.\/card-address\.js'\)\.cardUrlOf\(pp && typeof pp\.publicBase === 'function' \? pp\.publicBase\(\) : '', 'outbox', r\.proposal\.id\);\n    if \(card\) r\.card = card;\n  \} catch \{ \}\n\};/.test(AR) && (AR.match(/\boutboxCard\((r|x)\);/g) || []).length === 3 && !/outboxCard[^\n]*req\./.test(AR),
    'U1b: an awaiting outbox draft\'s answer (reply, compose, each compose row) carries its card from the instance\'s own record — no request on that road');
  // r12616 (the owner's word; 主开发 r12616 / r12617): THE CARD's OWN ADDRESS IS NEVER SHOWN TO AN AGENT UNASKED — the three filing
  // tools print it only with --card-address, ONE line the same on all three (the hub's answer still carries its card field: above)
  const VLT = read('data/bin/vibespace-vault');
  const lineOf = (src, re, what) => { const m = src.match(re); if (!m) throw new Error(`ANCHOR GONE ${what} — the card line moved (move this leg with it)`); return m[0]; };
  const CHN_FLAG = lineOf(CHN, /let CARD_ADDRESS = !!\(SCAN && SCAN\.flags\.some\(\(f\) => f\.name === '--card-address' && f\.bare\)\);[^\n]*/, 'vibespace-channels CARD_ADDRESS, the scan\'s fact (r12702)');
  const CHN_LINE = lineOf(CHN, /const cardLine = \(a\) => \{[^\n]+/, 'vibespace-channels cardLine');
  const ASK_LINE = lineOf(ASK, / {2}if \(CARD_ADDRESS && answer\.card && answer\.card\.url\)[^\n]+/, 'vibespace-ask card line');
  const VLT_LINE = lineOf(VLT, / {2}if \(out\['--card-address'\] && d\.card && d\.card\.url\)[^\n]+/, 'vibespace-vault card line');
  const saidBy = (run) => { const out = []; run({ log: (x) => out.push(String(x)) }); return out; };
  const askOut = (card, flag, line = ASK_LINE) => saidBy((con) => new Function('answer', 'console', 'CARD_ADDRESS', line)({ card }, con, flag));
  const chnOut = (card, flag) => saidBy((con) => new Function('a', 'console', 'SCAN', `${CHN_FLAG}\n${CHN_LINE}\ncardLine(a);`)({ card }, con, { words: [], flags: flag ? [{ name: '--card-address', at: 0, bare: true }] : [{ name: '--why', at: 0, value: '--card-address' }] }));
  const vltOut = (card, flag) => saidBy((con) => new Function('d', 'console', 'out', VLT_LINE)({ card }, con, flag ? { '--card-address': true } : {}));
  const ABS = { url: 'https://hub.example/card.html#outbox/p-1', relative: false }, REL = { url: '/card.html#outbox/p-1', relative: true };
  const TOOLS = [askOut, chnOut, vltOut];
  const none = TOOLS.flatMap((f) => [...f(ABS, false), ...f(REL, false), ...f(undefined, true)]);
  const withA = TOOLS.map((f) => f(ABS, true)), withR = TOOLS.map((f) => f(REL, true));
  const CARD_HEAD = '  card address, ONLY for a message you send the user OUTSIDE VibeSpace (a Lark message, a mail) — NEVER in your chat reply (this conversation already shows the card; link a file by its absolute path): ';
  ok(!none.length && withA.every((o) => o.length === 1 && o[0] === CARD_HEAD + ABS.url) && withR.every((o) => o.length === 1 && o[0].startsWith(CARD_HEAD + REL.url + '  (a path on this hub: the instance has no public address set'))
    && !/hand it to the user/.test(ASK + CHN + VLT) && (CHN.match(/cardLine\((r|j|x)\); \}/g) || []).length === 5,
    'r12616: the three filing tools print NO card address without --card-address; with it each prints THE SAME one line (for a message sent outside VibeSpace, never the chat reply; the relative form keeps its tail) — «hand it to the user» is gone', { none, withA, withR });
  const ungated = anchored(ASK_LINE, 'CARD_ADDRESS && ', '', 'the flag gate');
  ok(askOut(ABS, false, ungated).length === 1 && askOut(ABS, false, ungated)[0].endsWith(ABS.url), 'RED (the old default put back: the line with no flag gate): vibespace-ask prints the card address unasked — the leg above can fail', askOut(ABS, false, ungated));
  const MANUALS = ['docs/agent/ask-manual.md', 'docs/agent/channels-manual.md', 'docs/agent/vault-manual.md'].map(read);
  ok([ASK, CHN, VLT].every((s) => /--card-address = also print/.test(s) || /\[--card-address\] = also print/.test(s) || /--card-address \([a-z, -]+\) = also print/.test(s)) && MANUALS.every((m) => /--card-address/.test(m) && /OUTSIDE VibeSpace/.test(m) && /NEVER/.test(m)),
    'r12616: the flag is named in the help only — each tool\'s usage (one line) and its manual page (one line) say what the address is for');
  const REMIND = lineOf(ASK, /console\.log\('REMINDER: [^\n]+/, 'vibespace-ask REMINDER');
  ok(/CHAT REPLY/.test(REMIND) && !/card\.html|card address|on a phone|one-card/i.test(REMIND) && CARD_HEAD.includes('NEVER in your chat reply (this conversation already shows the card') && !/question|recommendation/i.test(CARD_HEAD),
    'r12616: the REMINDER (the full question goes in the chat reply) and the card line (the address never does) do not contradict — the REMINDER names no card address, the line names no question', REMIND.slice(0, 160));
  // A'' THE CENSUS: no text that reaches an agent without its asking holds a card address or names the one-card page — the tools'
  // output after a filing with no flag (above; driven in test-cli-one-text), the hook's injected tool lines and reminders, the
  // registry's standing rules, the manual's index page. RED: the old default (the ungated line) is caught by the same judge.
  const REG = require(path.join(REPO, 'src/agent-cli-registry.js'));
  const ALL = new Proxy({}, { get: (o, k) => (k === 'channels' ? 'send' : k === 'channelsExpired' ? null : true) });
  const injected = [REG.renderSessionStartTools(ALL, {}).join('\n'), REG.renderSessionStartTools(ALL, { gid: '--group <id> ', multi: true }).join('\n'), REG.renderReminderLine(ALL, {}),
    REG.renderReminderLine(ALL, { multi: true, manager: true }), String(REG.renderIndex()), JSON.stringify([REG.STANDING_RULES, REG.CHANNELS_REMINDER_SEG, REG.CHANNELS_SECTION_LINES]), read('docs/agent/index-manual.md')];
  const holdsCard = (s) => /card\.html|one-card|on a phone:/i.test(String(s));
  ok(injected.every((s) => typeof s === 'string' && s.length > 40) && !injected.some(holdsCard) && !none.some(holdsCard) && holdsCard(askOut(ABS, false, ungated)[0] || ''),
    'A\'\' (r12616): nothing that reaches an agent unasked holds a card address — the tools with no flag, the injected tool lines and reminders (every gate open, one group and many), the standing rules, the manual\'s index page; the old default is caught by the same judge', injected.map((s) => String(s).length));
  // r12613 B: THE ONE PURE VERDICT beside the card's address — this hub's own card (the page's origin, the instance's public address
  // with its path, the path alone) or an outside link; and what a press on it does, by kind (主开发 r12617 (b): a frontend's stays the page)
  const CA = require(path.join(REPO, 'src/card-address.js'));
  const OWN = { origin: 'https://hub.example', base: 'https://Pub.Example:443/vs/' };
  const own = (h, o = OWN) => JSON.stringify(CA.ownCardOf(h, o));
  const verdicts = {
    origin: own('https://hub.example/card.html#foryou/ut-1'), path: own('/card.html#outbox/p-1'), base: own('https://pub.example/vs/card.html#request/rq-1'), cased: own('HTTPS://HUB.EXAMPLE:443/card.html#frontend/fr-1'),
    scheme: own('http://hub.example/card.html#foryou/ut-1'), other: own('https://other.example/card.html#foryou/ut-1'), baseNoPath: own('https://pub.example/card.html#foryou/ut-1'),
    kind: own('https://hub.example/card.html#vault/x'), noId: own('/card.html#foryou/'), query: own('/card.html?x=1#foryou/ut-1'), noHash: own('https://hub.example/card.html'),
    signIn: own('https://u@hub.example/card.html#foryou/ut-1'), pathAlone: own('/card.html#foryou/ut-1', {}), noOrigin: own('https://hub.example/card.html#foryou/ut-1', {}),
  };
  ok(verdicts.origin === '{"kind":"foryou","id":"ut-1"}' && verdicts.path === '{"kind":"outbox","id":"p-1"}' && verdicts.base === '{"kind":"request","id":"rq-1"}' && verdicts.cased === '{"kind":"frontend","id":"fr-1"}'
    && ['scheme', 'other', 'baseNoPath', 'kind', 'noId', 'query', 'noHash', 'signIn', 'noOrigin'].every((k) => verdicts[k] === 'null') && verdicts.pathAlone === '{"kind":"foryou","id":"ut-1"}',
    'r12613 B: ownCardOf — the page\'s own origin, the instance\'s public address (its path, any case, a default port dropped) and the path alone are this hub\'s card; another instance, another scheme, the address without its path, an unknown kind, a malformed fragment, a query, a sign-in part are outside links', verdicts);
  const FORMS = {   // r12652 small (2): every one an OUTSIDE link (the verdict takes none)
    dotPart: '/./card.html#foryou/ut-1', dotDot: 'https://hub.example/x/../card.html#foryou/ut-1', encSlash: 'https://hub.example%2Fcard.html#foryou/ut-1', encHash: '/card.html%23foryou/ut-1',
    trailingDot: 'https://hub.example./card.html#foryou/ut-1', startsWithOurs: 'https://hub.example.evil/card.html#foryou/ut-1', backslash: 'https://hub.example\\card.html#foryou/ut-1',
    backslashScheme: 'https:\\\\hub.example/card.html#foryou/ut-1', protocolRelative: '//hub.example/card.html#foryou/ut-1', script: 'javascript:alert(1)//#foryou/ut-1',
    data: 'data:text/html,x#foryou/ut-1', overlongId: '/card.html#foryou/' + 'a'.repeat(81), secondFragment: '/card.html#foryou/ut-1#x', userBeforeOurs: 'https://evil.example@hub.example/card.html#foryou/ut-1',
  };
  const formsSaid = Object.fromEntries(Object.entries(FORMS).map(([k, h]) => [k, own(h)]));
  ok(Object.values(formsSaid).every((v) => v === 'null') && own('/card.html#foryou/' + 'a'.repeat(80)) !== 'null',
    'r12652 (2): the forms no leg reached are outside links — dot parts, an encoded slash or hash, a trailing dot, a host that only starts with ours, the backslash forms, protocol-relative, a script or data address, an overlong id (81; 80 still ours), a second fragment, a user part before our host', formsSaid);
  ok(['foryou', 'request', 'outbox', 'frontend', 'vault'].map((k) => `${CA.cardPressPlan(k, true)}/${CA.cardPressPlan(k, false)}`).join() === 'foryou/page,foryou/page,outbox/page,page/page,page/page',
    'r12613 B / r12617 (b): a For-you item and a request open the For-you window, an outbox draft the Outbox, each while the page holds it; an id not held and EVERY frontend pairing request open the one-card page as before');
}

// B-3dc8 P2 U2b's follow (主开发 r8944): the frontend card — «It states the origin …» (5), and (4) a pin answered «not written» draws
// «Pinned here, not yet saved», never a plain «Pinned»; RED: a copy without the «saving» branch draws a refusal over a pin
{
  const REQ = (state) => ({ status: 200, body: { ok: true, request: { id: 'fr-0123456789ab', name: 'Notes', origin: 'https://notes.example', at: 1, endsAt: 1000000 + 300000, keyWords: 'PCMK-G7N7-JP60', state, frontendId: state === 'pending' ? null : 'fe-0a1b2c3d4e5f', limitProposed: 60, limitMax: 600, nameTaken: false } } });
  const pinScene = async (script) => {
    let st = 'pending';
    const P = await page({ script, hash: '#frontend/fr-0123456789ab', answers: (pth, o) => { if (o.method === 'POST' && !pth.endsWith('/read')) { st = 'saving'; return { status: 503, body: { ok: false, code: 'not_written', error: 'pinned here, not yet saved: VibeSpace writes it again by itself' } }; } return REQ(st); } });
    const before = { text: P.text(), boxes: P.nodes().filter((n) => n.tagName === 'INPUT' && n.type === 'checkbox').length };
    await P.wait(); await P.click(P.button('Pin this key'));
    return { before, after: P.text(), posts: P.posts().map((c) => c.path).filter((x) => !x.endsWith('/read')), reads: P.calls.filter((c) => c.path.endsWith('/read') && c.method === 'POST').length };
  };
  const a = await pinScene(SCRIPT);
  ok(a.before.text.includes('It states the origin https://notes.example') && a.before.boxes === 0 && a.reads >= 2 && a.posts.join() === '/api/frontends/requests/fr-0123456789ab/pin'
    && a.after.includes('Pinned here, not yet saved: VibeSpace writes it again by itself.') && !a.after.includes('Refused'),
    'P2 U2b follow (r8944 (4)(5)): the card says what the request STATES (no checkbox); a pin answered «not written» reads back «saving» and draws «Pinned here, not yet saved» — never a plain «Pinned» over an unsaved row', a);
  const r = await pinScene(anchored(SCRIPT, " : q.state === 'saving' ? w('f_notSaved')", '', 'the saving branch cut'));
  ok(r.after.includes('Refused') && !r.after.includes('not yet saved'), 'RED (the «saving» branch cut): the card draws a refusal over a pin the hub kept — the leg above can fail', r.after.slice(-160));
}

report();
