#!/usr/bin/env node
// test-foreign-heads-census — EVERY PLACE WHERE THE HUB WRITES A MESSAGE'S HEAD, AND WHOSE WORDS STAND IN IT (主开发 r16086 4, lane bl-tests-chrome).
// Node's writer throws at a head it refuses (a promise of trailers on a message that is not chunked, a status below 100, a letter no line may
// hold), and thrown inside a request's or an answer's own event nobody hears it: the hub ends. So a head that carries ANOTHER PARTY'S lines (a
// request passed on, an answer handed back) goes through ONE PAIR, headOf and headFits of src/server/proxy-pass.js, or its row says why another
// party's words cannot reach Node's writer there. What the pair does at each door is run in test-door-heads and test-proxy-site-faults.
//   ① every place is counted, EXACT, a file a row: `heads` (writeHead, writeEarlyHints, writeInformation, addTrailers), `raws` (a head written as
//     text: its first line stands in the code), `asks` (a request made by Node's own client, http or https, under any name the file gives them).
//     A new place is red until somebody has read it and moved its row. A module asked for by require and one asked for by import() are one
//   ② a row that says PAIR names the lines that hold it, and each stands once in its file
//   ③ no dead row; no head's maker under a name this cannot follow (a destructured request, an http module named by a computed word)
//   ④ RED: planted places, each kind, and a row struck out
// THE SCOPE: server.js and src/, but the page's own code (src/lib) and the device agent's process (src/agentd but the files the hub loads): its
// writers' words are its own (a folder's listing, a file's length), read 2026-12-23.
// NOT JUDGED HERE, and why: an Express answer's own setters (res.set, setHeader, statusCode) throw inside the route's own call, which Express
// answers; fetch says a line it refuses as a rejection, and the hub lives through one; the ws package writes a handshake's head from the hub's
// own words. AND WHAT THIS CANNOT SEE, so its green says nothing of it: a setter on a server that is not Express, or inside an event of a route
// (after it returned, in a stream's 'open'), where nobody hears it (read 2026-12-23: src/server/agent-listener.js, src/server/loop-holds.js and
// src/remote-fs.js hold such places, their words the hub's own); a NUMBER handed to a dial, a port among them, at which Node throws too; and Node's
// client taken by an import() with no `await` on the same line before it (a .then, or the await on the line above)
// Run: node scripts/test-foreign-heads-census.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { trackedFiles } from './tracked-files.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), { ok, report } = checker();
const AGENT = ['agentd.js', 'attach-cli.js', 'stream-screen.js', 'stream-mac.js', 'stream-window-source.js'].map((f) => 'src/agentd/' + f);

const OWN = 'own words';   // the status, the names and the values are the hub's own, or read by a rule that lets nothing else through
// [file, heads, raws, asks, how, why]
const ROWS = [
  ['server.js', 2, 1, 0, OWN, 'the metrics door; the refusal of a socket: a 401, written whole'],
  ['src/agentd/ws-min.js', 0, 0, 1, OWN, 'a handshake of the agent\'s own dial: its names are written here, its values are the pairing\'s'],
  ['src/app-serve.js', 0, 0, 2, OWN, 'an app\'s files fetched from the address of its catalogue: two lines, written here'],
  ['src/auth.js', 1, 0, 0, OWN, 'the answer to a name that a website could use (src/stranger-page.js): a status and lines written there; the name it was asked by stands in the page, escaped, and in no line of the head'],
  ['src/claude-oat-probe.js', 15, 3, 0, OWN, 'the loopback mock a new Claude Code is checked against: a process of its own, every answer written here'],
  ['src/cli-call.js', 1, 0, 1, OWN, 'the agent\'s tools calling the hub, a process each; the early hint\'s step is written inside a try'],
  ['src/desktop-display.js', 0, 0, 1, OWN, 'a look at the hub\'s own display server: one line'],
  ['src/device-mount.js', 0, 0, 1, OWN, 'a look through the hub\'s own bridge: one line'],
  ['src/egress-fence.js', 0, 0, 1, 'caught', 'a caller\'s own lines on a request made inside a promise: Node refuses them as it is made, and that is the caller\'s answer; its body is written by length'],
  ['src/gmail-sync.js', 2, 0, 0, OWN, 'the sign-in\'s landing page on the loopback'],
  ['src/interface/front.js', 0, 1, 0, OWN, 'a refusal by its status, a word of Node\'s own table'],
  ['src/interface/index.js', 1, 0, 0, OWN, 'one 500, written here'],
  ['src/interface/relay.js', 6, 2, 1, 'caught', 'the interface\'s own process, between a page and the hub: every head it hands on is written inside a try that answers by name, and a promise of trailers with no chunks is dropped (requestLines)'],
  ['src/interface/signin.js', 1, 0, 0, OWN, 'the sign-in pages: the hub\'s own cookies and words, framed by their length'],
  ['src/jobs.js', 0, 0, 1, OWN, 'a look at a service\'s own page: one line'],
  ['src/mounts.js', 0, 0, 1, OWN, 'a look at a mount program\'s own socket: one line'],
  ['src/oauth-loopback.js', 7, 0, 0, OWN, 'a sign-in\'s landing pages on the loopback'],
  ['src/plugins.js', 0, 1, 0, OWN, 'a probe of a port: a request written whole'],
  ['src/safe-fetch.js', 0, 0, 1, 'caught', 'a request made inside a promise: a line Node refuses is thrown as it is made, and rejects it'],
  ['src/server/agent-tool-generators.js', 0, 0, 1, OWN, 'the hook\'s word to the hub that its answer was written: a process of its own, lines written here'],
  ['src/server/browser-exit-check.js', 0, 1, 1, OWN, 'the check of a profile\'s exit: the owner\'s address, lines written here'],
  ['src/server/browser-keeper.js', 0, 0, 1, OWN, 'a browser asked for its version: no line'],
  ['src/server/browser-stream.js', 0, 3, 0, OWN, 'the refusals of a socket, written whole'],
  ['src/server/browser-viewport.js', 0, 0, 1, OWN, 'a browser asked for its pages: no line'],
  ['src/server/cdp-mediator.js', 1, 1, 1, OWN, 'its answers are JSON of its own under a status of its own; the browser behind it is asked with no line'],
  ['src/server/cli-env.js', 0, 0, 1, OWN, 'the vendor\'s list of models: lines written here'],
  ['src/server/desktop-stream.js', 0, 1, 0, OWN, 'a refusal by a status of its own'],
  ['src/server/dial-pairing.js', 0, 3, 0, OWN, 'the answers to a machine that dials in: a closed code, a proof of 64 hex digits or none, a body by its length'],
  ['src/server/egress-proxy.js', 7, 9, 1, 'pair', 'THE HUB\'S FORWARDER: a page\'s request passed on, a site\'s answer handed back; every other head of it is its own', ['const headers = headOf(req.headers);', 'const h = headOf({ ...ur.headers, connection: \'close\' });', 'if (!headFits(ur.statusCode, h)) { ur.destroy(); return upFailed(', 'res.writeHead(ur.statusCode, h);']],
  ['src/server/path-mounts.js', 1, 4, 1, 'pair', 'A MOUNTED SERVICE: a caller\'s request passed on, the service\'s answer handed back. A socket\'s head goes on as text: Node\'s writer has no part in it, and a line Node\'s reader gave holds no line\'s end', ['const headers = headOf(req.headers);', 'const h = headOf(ur.headers);', 'if (!headFits(ur.statusCode, h)) { ur.destroy(); return failed(', 'res.writeHead(ur.statusCode, h);']],
  ['src/server/pod-update-engine.js', 0, 0, 2, OWN, 'the update\'s look at the cluster\'s own door: lines written here, inside a try'],
  ['src/server/proxy-pass.js', 6, 1, 0, 'pair', 'THE WEB VIEW: a site\'s answer handed back; a page\'s request passed on by the package, its head put right first; every other head of it is its own', ['data.headers = headOf(data.headers); }, ...(own.requestMiddleware || [])];', 'data.headers = headOf(data.headers);\n  } catch (err)', 'if (!headFits(site.statusCode, data.headers)) { refuse(\'head\'); return api; }', 'res.writeHead(site.statusCode, data.headers);']],
  ['src/server/tailnet-door.js', 3, 1, 0, OWN, 'its own pages under a status of its own; a CONNECT to a host and a port read from an address'],
  ['src/signin-table.js', 0, 1, 0, OWN, 'the refusal of a socket while the sign-ins are held, written whole'],
  ['src/usage-routes.js', 0, 0, 2, OWN, 'the vendor\'s usage doors: lines written here'],
  ['src/webdav.js', 0, 2, 0, OWN, 'no head: the status words inside a listing\'s XML'],
];

// ── THE SCAN: code lines alone (a comment's line is no code)
const codeOf = (text) => text.split('\n').filter((l) => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join('\n'), count = (text, re) => (text.match(re) || []).length;
const WORD = "['\"](?:node:)?https?['\"]", NODE = `(?:require|await import)\\((?:${WORD}|[^()\\n]*\\?\\s*${WORD}\\s*:\\s*${WORD})\\)`;   // by its name, or the one of the two that an address asks for
const HEADS = /\.(?:writeHead|writeEarlyHints|writeInformation|addTrailers)\(/g, RAWS = /HTTP\/(?:1\.[01](?: (?:\d|\$\{)|\\r\\n|`)|\$\{)/g, DIRECT = new RegExp(NODE + '\\)?\\.(?:request|get)\\(', 'g');
const NAMED = new RegExp(`\\b(\\w+)\\s*=\\s*(?:${NODE}(?!\\s*\\.)|[^;\\n]*?\\?\\s*(?:https?|${NODE})\\s*:\\s*(?:https?\\b|${NODE}))`, 'g');
const TAKEN_APART = new RegExp(`\\{[^{}\\n]*\\b(?:request|get)\\b[^{}\\n]*\\}\\s*=\\s*${NODE}`, 'g'), COMPUTED = /(?:require|import)\((?!['"`])[^()\n]*\bhttps?\b/g;
function placesOf(text) {
  const code = codeOf(text), names = new Set(['http', 'https', ...[...code.matchAll(NAMED)].map((m) => m[1])]);
  return { heads: count(code, HEADS), raws: count(code, RAWS), asks: count(code, new RegExp(`(?<![\\w.$])(?:${[...names].join('|')})\\.(?:request|get)\\(`, 'g')) + count(code, DIRECT), lost: count(code, TAKEN_APART) + count(code.replace(new RegExp(NODE, 'g'), ''), COMPUTED) };
}
const holds = (p) => p.heads + p.raws + p.asks > 0;
/** what is wrong between the places read and the rows: a place with no row, a count that moved, a row with no place */
function judge(places, rows) {
  const by = new Map(rows.map((r) => [r[0], r])), wrong = [];
  for (const [f, p] of places) {
    const r = by.get(f);
    if (p.lost) wrong.push(`${f}: a maker of heads under a name this census cannot follow`);
    if (!r) { if (holds(p)) wrong.push(`${f}: no row for ${p.heads} heads, ${p.raws} raws, ${p.asks} asks`); continue; }
    if (r[1] !== p.heads || r[2] !== p.raws || r[3] !== p.asks) wrong.push(`${f}: its row says ${r.slice(1, 4)}, the file holds ${[p.heads, p.raws, p.asks]}`);
  }
  for (const r of rows) { const p = places.get(r[0]); if (!p || !holds(p)) wrong.push(`${r[0]}: a dead row`); }
  return wrong;
}

const files = ['server.js', ...trackedFiles(REPO, 'src/').filter((f) => /\.[cm]?js$/.test(f) && !f.startsWith('src/lib/') && !AGENT.includes(f))];
const text = new Map(files.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')])), places = new Map([...text].map(([f, t]) => [f, placesOf(t)]));

const wrong = judge(places, ROWS);
ok(files.length > 200 && wrong.length === 0, `①③ ${ROWS.length} files of the hub write a head, each with its row, its count exact (${files.length} files read): a new place is read by somebody before it passes`, wrong);
ok(ROWS.every((r) => typeof r[5] === 'string' && r[5].length > 10 && [OWN, 'caught', 'pair'].includes(r[4]) && (r[4] === 'pair') === Array.isArray(r[6])), '① every row says how another party\'s words are kept from Node\'s writer there, and why', ROWS.filter((r) => typeof r[5] !== 'string'));
const pairs = ROWS.filter((r) => r[4] === 'pair'), lines = pairs.flatMap(([f, , , , , , ls]) => ls.map((l) => [f, l, text.get(f).split(l).length - 1]));
ok(pairs.length === 3 && lines.length >= 12 && lines.every(([, , n]) => n === 1), '② the three doors that hand another party\'s head on go through the one pair, both ways: each line that holds it stands once', lines.filter(([, , n]) => n !== 1));
const proxy = text.get('src/server/proxy-pass.js');
const THEIRS = /^const \{ headOf, headFits, endBroken(?:, \w+)* \} = require\('\.\/proxy-pass\.js'\);/m, second = pairs.map((r) => r[0]).filter((f) => f !== 'src/server/proxy-pass.js' && (!THEIRS.test(text.get(f)) || /\b(?:function|const|let) (?:headOf|headFits)\b/.test(text.get(f))));   // asked of the doors that hand another party's head to Node's writer: elsewhere the name may mean something else
ok(proxy.split('function headOf(').length === 2 && proxy.split('function headFits(').length === 2 && second.length === 0, '② the pair is one: the two other doors take it from the Web view\'s, and have none of their own', second);

// ④ THE REDS
const PLANTED = [
  ['heads', 'res.writeHead(ur.statusCode, ur.headers);'], ['heads', 'res.writeEarlyHints(hints);'],
  ['raws', 'sock.write(`HTTP/1.1 ${status} ${words}\\r\\n${lines}\\r\\n`);'], ['raws', 'const lines = [`GET ${p} HTTP/1.1`];'],
  ['asks', 'const up = http.request({ headers }, take);'], ['asks', "const web = u.secure ? https : http;\nweb.request(u, { headers });"], ['asks', "require('http').get({ headers }, take);"], ['asks', "require(u.s ? 'node:https' : 'node:http').get(u);"], ['asks', "const H = require('node:https');\nH.get(u);"],
  ['asks', "const mod = await import(u.s ? 'node:https' : 'node:http');\nmod.request(u, { headers });"], ['asks', "(await import('node:http')).get({ headers }, take);"],
];
const seen = PLANTED.map(([kind, code]) => { const p = placesOf(`'use strict';\n${code}\n`), all = { heads: p.heads, raws: p.raws, asks: p.asks }; return [kind, code, all[kind] === 1 && holds(p) && Object.values(all).reduce((a, b) => a + b, 0) === 1 && judge(new Map([['src/new.js', p]]), []).length === 1]; });
ok(seen.every((s) => s[2]), `④ RED: ${PLANTED.length} planted places, every kind and name, each in a file with no row: each is red`, seen.filter((s) => !s[2]));
ok(judge(places, ROWS.filter((r) => r[0] !== 'src/server/path-mounts.js')).length === 1 && judge(new Map([...places, ['src/server/path-mounts.js', { ...places.get('src/server/path-mounts.js'), heads: 2 }]]), ROWS).length === 1, '④ RED: a row struck out, and one more head in a file that has its row');
ok(judge(places, [...ROWS, ['src/gone.js', 1, 0, 0, OWN, 'a file that is gone']]).length === 1 && placesOf("const { request } = require('https');").lost === 1 && placesOf("require(web + 'https').get(u);").lost === 1 && placesOf("const { get } = await import('node:https');").lost === 1 && placesOf("const m = await import(web + 'https');").lost === 1 && placesOf("require(u.s ? 'https' : 'http').get(u);").lost === 0 && placesOf("// res.writeHead(200);\n * http.request(x)").heads === 0, '③ a dead row and a maker under a name nobody can follow are red; a comment\'s line is no place');
report();
