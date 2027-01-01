#!/usr/bin/env node
// THE POSITIONAL-READ CENSUS (主开发 r7700 / r7712, lane card-door-in-chat — THE SHORT-READ LAW's form): a read by position
// answers HOW MANY bytes it read, and a buffer is zeros past that count. EVERY positional read under src/ (a FileHandle's
// `read(buf, off, len, pos)`, `fs.readSync(fd, buf, off, len, pos)`, `fs.read(fd, buf, off, len, pos, cb)`, or their option-object
// forms with a `position`) either goes through ONE of the two counted readers (src/read-exact.js readExactSync / readExact; the
// device agent's own `readAt` in src/agentd/attach-roads.js), or is a STREAM KEPT by name with its reason (KEPT), or is a row of the
// NAMED DEBT (DEBT) — whose count is this census's bound: a new site, or a longer list, is red BY NAME. THE DEBT HAS NO FOLLOW
// UNIT (r7712): it falls when a lane touches a file that holds a row for another reason — that lane moves the file's reads onto
// the reader IN THE SAME UNIT and removes the rows — and by a unit of its own only where a row is shown to harm a person.
//   ① the census over today's tree: every site classified, no dead row, the debt within DEBT_MAX; `--table` prints every site
//   ② RED CONTROLS (planted sources through the same classifier): a hand loop ⇒ red by name; a single read taken for the whole
//      ⇒ red by name; the same reads through the reader ⇒ no site; a KEPT row whose function went ⇒ a dead row by name
// No millisecond bound: the census's own time is printed (lane mirror-flake-hardening's rule).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const acorn = require('acorn');
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 3000) : '')); } return c; };
const PARSE_OPTS = { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, locations: true };
const RED_WORDS = 'a positional read not through the counted reader — move it onto src/read-exact.js (readExactSync / readExact) in THIS unit, judging the count it answers with the site\'s own words for «not read whole»; or, if it is a stream (each chunk used as it comes), keep it by name in KEPT with its reason. THE DEBT RULE (主开发 r7712): a lane that touches a file holding a DEBT row moves that file\'s reads onto the reader in the same unit and removes the rows';

// THE READERS (their own reads are the reader's, not a site)
const READERS = new Set(['src/read-exact.js readExactSync', 'src/read-exact.js readExact', 'src/agentd/attach-roads.js readAt']);   // the agent's reader lives in attach-roads.js (agentd.js binds it)
// STREAMS KEPT by name: `file function` → [the number of sites, why] (each chunk used as it comes; no length is asked). 主开发 r8661 (4):
// a kept row COUNTS its sites as a debt row does — a second read inside a kept function goes red by name
const KEPT = {
  'src/app-serve.js readHashed': [1, 'a stream: an app image hashed piece by piece (sequential), each piece used as it comes — seen since r8661 (4)'],
  'src/node-runtime.js hashFileSync': [1, 'a stream: the node runtime file hashed piece by piece (sequential), each piece used as it comes — seen since r8661 (4)'],
  'src/server/hub-port.js readStartSync': [1, 'a stream: the start pipe read as it comes (sequential), a read fault said with its code — seen since r8661 (4)'],
  'src/server/published-pages.js landNow': [1, 'a stream: a published file copied piece by piece (sequential), its size bounded as it comes — seen since r8661 (4)'],
  'src/server/trail-worker.js grow': [1, 'a stream: the book of decisions gone through by slices, each used as it comes; a line whose end is not there yet is read again with what follows it'],
  'src/usage-origin-backfill.js _eachLine': [1, 'a stream: the lines of a usage ledger (sequential), each piece used as it comes — seen since r8661 (4)'],
  'src/transcript-folds.js scan': [1, 'a stream: each chunk used as it comes, no length asked — a session transcript\'s line index, the cursor moved by the count (a nought read below the size: «not read»; on the train since the base)'],
  'src/cli-level-scan.js scanLevel': [1, 'a stream: each chunk used as it comes, no length asked — a Claude Code CLI binary'],
  'src/server/cli-model-catalog.js eachStart': [1, 'a stream: each chunk used as it comes, no length asked — a Claude Code CLI binary, the starts of the model ids and names it holds (namedIn)'],
  'src/codex-fork-ledger-purge.js _forkInstant': [1, 'a stream: each chunk used as it comes, no length asked — a Codex rollout\'s first line (session_meta)'],
  'src/harnesses/claude-home.js firstCwdOf': [1, 'a stream: each chunk used as it comes, no length asked — a Claude Code transcript, first cwd record'],
  'src/incident.js sha256Head': [1, 'a stream: each chunk used as it comes, no length asked — a session transcript hashed for an incident bundle'],
  'src/ndjson-lines.js eachLine': [1, 'a stream: each chunk used as it comes, no length asked — the OTel usage stash or ledger ndjson'],
  'src/ndjson-lines.js eachLineSync': [1, 'a stream: each chunk used as it comes, no length asked — the OTel usage stash or ledger ndjson'],
  'src/server/auto-resume-workflow.js journalHeads': [1, 'a stream: each chunk used as it comes, no length asked — a workflow run\'s journal.jsonl, line heads'],
  'src/transcript-rescue-worker.js rewrite': [1, 'a stream: the transcript read piece by piece (sequential) into the one line carry (src/line-bound.js), each piece consumed as it comes, to its end (a nought read); the bytes it carried are then compared with the size the rescue began with (r7308: RESCUE_SHORT_READ, nothing replaced) — 主开发 r10792 P1: the rewrite moved here from the hub\'s own stream'],
  'src/transcript-rescue-worker.js backup': [1, 'a stream: the transcript copied piece by piece (sequential) to its staged backup, each piece written as it comes, to its end (a nought read); the swap reads its size again before the name moves (r10125)'],
  'src/transcript-picture.js extend': [1, 'a stream: each chunk used as it comes, no length asked — a session transcript, picture index'],
  'src/own-thread-fs.js file': [1, 'a pass-through: FileHandle.read as node words it, done by the thread that asks — the count goes back to the caller, whose own site is judged here'],
  'src/usage-cold-walk.js readLineAt': [1, 'a stream: each chunk used as it comes, no length asked — a usage ledger shard line'],
  'src/usage-cold-walk.js readLineAtSync': [1, 'a stream: each chunk used as it comes, no length asked — a usage ledger shard line'],
  'src/usage-cold-walk.js readLinesAt': [1, 'a stream: each chunk used as it comes, no length asked — a usage ledger shard, rows at places'],
  'src/usage-history.js _nextNewline': [1, 'a stream: each chunk used as it comes, no length asked — a usage ledger shard'],
  'src/usage-ledger-dedup.js eachLineAsync': [1, 'a stream: each chunk used as it comes, no length asked — a usage ledger file'],
};
// THE NAMED DEBT: `file function` → [the number of sites, 'single' | 'loop', checks the count before its bytes are used?]
const DEBT = {
  // THE MONEY LEDGERS FIRST (主开发 r8661): the debt's nearest sites to the law on the spend of a person — the first a lane moves when it touches them
  'src/usage-history.js _consumeRange': [1, 'single', 'no'],   // a usage ledger shard's new bytes
  'src/usage-estimator.js at': [1, 'loop', 'subarray'],   // the usage anchor file's windows and tail
  // THE THREE AUDIT TAILS, at the top (r7717): a whole backward window taken as read, its count never asked
  'src/device-audit.js tail': [1, 'loop', 'window'],   // the device audit log, backward windows (whole window)
  'src/exit-proxy.js auditTail': [1, 'loop', 'window'],   // the exit proxy's audit log, backward windows (whole window)
  'src/server/channel-api.js tailRows': [1, 'loop', 'window'],   // a channel-API credential's audit ring, backward windows (whole window)
  // NO: the count is not checked before the bytes are used
  'src/app-serve.js appImageInfo': [1, 'single', 'no'],   // an AppImage's 64-byte ELF head
  'src/app-serve.js fetchInstaller': [1, 'single', 'no'],   // a staged app installer's 64-byte head
  'src/app-serve.js runOf': [1, 'single', 'no'],   // the package slot's install log tail
  'src/claude-oat-probe.js resolveClaude': [1, 'single', 'no'],   // a fake claude script's 2-byte shebang
  'src/ledger-slot-backfill.js _appendLines': [1, 'single', 'no'],   // a usage ledger file's last byte
  'src/server/browser-installs.js installProgress': [1, 'single', 'no'],   // a browser install's log tail
  'src/server/browser-keeper.js ledgerTailOf': [1, 'single', 'no'],   // the browser lineage ledger's last byte
  'src/server/ops-routes.js create': [2, 'single', 'no'],   // the self-update log tail
  'src/usage-history.js readBytesSync': [1, 'single', 'no'],   // a usage ledger shard's proof span
  // SUBARRAY (r7717: not checking — only what came is used, a short read taken for the whole); none holds a person's data
  'src/x-display-leftovers.js readLock': [1, 'single', 'subarray'],   // an X display\'s lock file, its 64-byte head (on the train since the base)
  'src/browser-facts.js isShimFile': [1, 'single', 'subarray'],   // a browser executable or shim's first 512 bytes
  'src/cli-identity.js lookAtNamed': [1, 'loop', 'subarray'],   // the /proc cmdline of each process of one short name (B-6bb9)
  'src/image-stamp.js readImageStamp': [1, 'loop', 'subarray'],   // the image's version stamp file
  'src/installed-apps.js readPlist': [1, 'single', 'subarray'],   // an installed macOS app's Info.plist
  'src/interface/main.js readBounded': [1, 'single', 'subarray'],   // /etc/group or /etc/passwd
  'src/plugins/frp.js proxyFiles': [1, 'loop', 'subarray'],   // each frp proxy .toml's first 200 bytes
  'src/plugins/frp.js runScan': [1, 'loop', 'subarray'],   // frpc.log new bytes
  'src/plugins/tailscale.js readHead': [1, 'single', 'subarray'],   // /etc/resolv.conf or its backup
  'src/server/browser-engines.js userFactOf': [1, 'single', 'subarray'],   // the owner's browser program's 4-byte magic
  'src/server/cli-model-catalog.js readBinary': [2, 'loop', 'subarray'],   // the Claude Code CLI binary
  'src/store-exit-keeper.js speak': [1, 'single', 'subarray'],   // its own /proc/self/mem
  'src/sysinfo.js cmdlineHead': [1, 'single', 'subarray'],   // a process's /proc cmdline
  // YES: the count is checked before the bytes are used (the form only: these read through no counted reader yet)
  'src/routes/files.js zeroHasBytes': [1, 'single', 'yes'],   // one byte of a file that states its size 0 (sequential), its count checked — seen since r8661 (4)
  'src/transcript-folds.js readFully': [1, 'loop', 'yes'],   // a session transcript\'s head, a hand reader answering its count (a person\'s data; on the train since the base)
  'src/app-squashfs.js rd': [1, 'single', 'yes'],   // an AppImage's SquashFS image
  'src/host-keys.js knownKeysOf': [1, 'loop', 'yes'],   // the hub's ssh known_hosts file
  'src/incident.js copyCapped': [1, 'loop', 'yes'],   // a session transcript's tail, frozen for an incident (a person's data)
  'src/incident.js copyJsonWhole': [1, 'loop', 'yes'],   // a session or wrapper meta JSON's tail
  'src/incident.js copyTail': [1, 'loop', 'yes'],   // a terminal session's raw output buffer tail (a person's data)
  'src/plugins/frp.js loginState': [1, 'loop', 'yes'],   // frpc.log since this start
  'src/server/automation-engine.js takesOf': [1, 'loop', 'yes'],   // the automation keys' audit log tail
  'src/server/channel-api.js pictureOf': [1, 'single', 'yes'],   // a picture part of an API proposal's body file (a person's data)
  'src/server/decision-engine.js journalRead': [1, 'loop', 'yes'],   // the decision engine's spend journal tail
  'src/server/decision-engine.js journalTailOffLoop': [1, 'loop', 'yes'],   // the decision engine's spend journal tail
  'src/server/usage-pool-engine.js catchUpResetCreditFromBuffer': [1, 'loop', 'yes'],   // a session's output buffer tail (a person's data)
  'src/store-writer-worker.js copy': [1, 'loop', 'yes'],   // an append store being rewritten
  'src/transcript-picture.js find': [1, 'loop', 'yes'],   // a picture record in a session transcript (a person's data)
  'src/usage-estimator.js _metaTail': [2, 'loop', 'yes'],   // an identity's usage anchor file, proof windows
  'src/usage-estimator.js lines': [2, 'loop', 'yes'],   // an identity's usage anchor file, proof windows
  'src/usage-estimator.js read': [1, 'single', 'yes'],   // the usage anchor file (pass-through)
  'src/usage-history.js _walkAndAppend': [1, 'loop', 'yes'],   // a usage ledger shard's tail
  'src/usage-history.js _unlandedRids': [1, 'loop', 'yes'],   // a usage ledger shard's bytes after a stopped commit's mark (lane hub-loop-stalls r10634 (9))
  'src/usage-history.js probeHolds': [1, 'single', 'yes'],   // a usage ledger shard's append-proof bytes
  'src/weekly-lanes-unfold.js tailLines': [1, 'loop', 'yes'],   // a session's output buffer tail (a person's data)
};
const DEBT_MAX = Object.values(DEBT).reduce((a, [n]) => a + n, 0);

const lit = (n) => n && n.type === 'Literal';
const isNullish = (n) => !n || (lit(n) && n.value == null) || (n.type === 'Identifier' && n.name === 'undefined') || (n.type === 'UnaryExpression' && n.operator === '-' && lit(n.argument));
const hasPosition = (o) => o && o.type === 'ObjectExpression' && o.properties.some((p) => p.key && (p.key.name === 'position' || p.key.value === 'position'));
function positional(call) {
  const c = call.callee, a = call.arguments;
  // 主开发 r8661 (4): a DESTRUCTURED bare readSync(...) (const { readSync } = require('fs')) is a read like any other
  if (c && c.type === 'Identifier' && c.name === 'readSync') return (a.length >= 5 && !isNullish(a[4])) || (a.length >= 3 && hasPosition(a[2])) ? 'readSync' : a.length >= 2 ? 'readSync(seq)' : null;
  if (!c || c.type !== 'MemberExpression' || c.computed || !c.property) return null;
  const name = c.property.name;
  const objName = c.object && c.object.type === 'Identifier' ? c.object.name : (c.object && c.object.type === 'MemberExpression' && c.object.property ? c.object.property.name : '');
  if (name === 'readSync') {
    if (a.length >= 5 && !isNullish(a[4])) return 'readSync';
    if (a.length >= 3 && hasPosition(a[2])) return 'readSync';
    if (a.length >= 2) return 'readSync(seq)';   // r8661 (4): the SEQUENTIAL form (the descriptor's own position) — a short count is as silent there
    return null;
  }
  if (name === 'read') {
    if (/^(fs|fsSync|nodeFs|FS)$/.test(objName)) {
      if (a.length >= 5 && !isNullish(a[4])) return 'fs.read';
      if (a.length >= 2 && hasPosition(a[1])) return 'fs.read';   // r8661 (4): the options form, fs.read(fd, {buffer, position}, cb)
      if (a.length >= 3) return 'fs.read(seq)';   // the sequential form
      return null;
    }
    if (a.length >= 4 && !isNullish(a[3])) return 'FileHandle.read';
    if (a.length >= 4 && a[3] && a[3].type === 'Literal' && a[3].value === null) return 'FileHandle.read(seq)';   // fh.read(buf, off, len, null)
    if (a.length === 1 && hasPosition(a[0])) return 'FileHandle.read';
    if (a.length === 2 && hasPosition(a[1])) return 'FileHandle.read';
  }
  return null;
}
const LOOPS = new Set(['WhileStatement', 'DoWhileStatement', 'ForStatement', 'ForOfStatement', 'ForInStatement']);
const FN = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
function fnName(node, parent) {
  if (node.id && node.id.name) return node.id.name;
  if (parent && parent.type === 'VariableDeclarator' && parent.id && parent.id.name) return parent.id.name;
  if (parent && (parent.type === 'Property' || parent.type === 'MethodDefinition' || parent.type === 'PropertyDefinition') && parent.key) return parent.key.name || String(parent.key.value);
  if (parent && parent.type === 'AssignmentExpression' && parent.left) return parent.left.type === 'MemberExpression' && parent.left.property ? parent.left.property.name : (parent.left.name || '');
  return '';
}
/** every positional read of one source: [{fn, line, kind, how}] — fn = the nearest NAMED enclosing function ('<top>' at none) */
export function sitesOf(src) {
  let ast;
  try { ast = acorn.parse(src, PARSE_OPTS); } catch { ast = acorn.parse(src, { ...PARSE_OPTS, sourceType: 'script' }); }
  const out = [];
  const walk = (node, parent, fns, inLoop) => {
    if (!node || typeof node.type !== 'string') return;
    let f = fns, l = inLoop;
    if (FN.has(node.type)) { const nm = fnName(node, parent); f = nm ? [...fns, nm] : fns; l = false; }
    if (LOOPS.has(node.type)) l = true;
    if (node.type === 'CallExpression') { const how = positional(node); if (how) out.push({ fn: f[f.length - 1] || '<top>', line: node.loc.start.line, kind: l ? 'loop' : 'single', how }); }
    for (const k of Object.keys(node)) {
      if (k === 'type' || k === 'loc' || k === 'start' || k === 'end') continue;
      const v = node[k];
      if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') walk(x, node, f, l); }
      else if (v && typeof v.type === 'string') walk(v, node, f, l);
    }
  };
  walk(ast, null, [], false);
  return out;
}
/** classify the sites of named files against the tables → { rows, red, dead, debtCount } */
export function census(files, { kept = KEPT, debt = DEBT, readers = READERS } = {}) {
  const rows = [], red = [], seen = new Map();
  for (const { name, src } of files) {
    for (const s of sitesOf(src)) {
      const key = `${name} ${s.fn}`;
      seen.set(key, (seen.get(key) || 0) + 1);
      const verdict = readers.has(key) ? 'READER' : kept[key] ? 'KEPT' : debt[key] ? 'DEBT' : 'RED';
      const row = { key, line: s.line, kind: s.kind, how: s.how, verdict };
      rows.push(row);
      if (verdict === 'RED') red.push(row);
    }
  }
  const dead = [];
  // r8661 (4): a KEPT row counts its sites as a DEBT row does — over its count is red by name, under it the row falls
  for (const [label, table] of [['KEPT', kept], ['DEBT', debt]]) {
    for (const [k, v] of Object.entries(table)) {
      const n = Array.isArray(v) ? v[0] : 1, got = seen.get(k) || 0;
      if (got === 0) dead.push(`${label} ${k}`);
      else if (got > n) red.push({ key: k, verdict: 'RED', line: 0, kind: label.toLowerCase(), how: `${got} sites, the row says ${n}` });
      else if (got < n) dead.push(`${label} ${k} (${got} of ${n}: the row falls)`);
    }
  }
  const debtCount = rows.filter((r) => r.verdict === 'DEBT').length;
  return { rows, red, dead, debtCount };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const t0 = process.hrtime.bigint();
  const list = execFileSync('git', ['-C', REPO, 'ls-files', 'src', 'server.js'], { encoding: 'utf8' }).split('\n').filter((f) => /\.(c?m?js)$/.test(f));
  // only a file whose text holds a read call is parsed (a parse of every file of src/ took 4.6 s alone; the text test is linear)
  const files = list.map((name) => ({ name, src: fs.readFileSync(path.join(REPO, name), 'utf8') })).filter((f) => /\.(readSync|read)\s*\(|\breadSync\s*\(/.test(f.src));   // r8661 (4): a bare readSync( too
  const r = census(files);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(`① the census over today's tree: ${list.length} files (${files.length} hold a read call, parsed), ${r.rows.length} positional reads (${r.rows.filter((x) => x.verdict === 'READER').length} the readers', ${r.rows.filter((x) => x.verdict === 'KEPT').length} KEPT, ${r.debtCount} DEBT, ${r.red.length} red) — ${ms.toFixed(0)} ms alone`);
  if (process.argv.includes('--table') || r.red.length) for (const x of r.rows) console.log(`SITE\t${x.verdict}\t${x.kind}\t${x.how}\t${x.key}\t${x.line}`);
  ok(r.red.length === 0, `every positional read under src/ is the reader's, KEPT or a DEBT row (${r.rows.length} sites)`, r.red.map((x) => `${x.key}:${x.line} (${x.kind}, ${x.how}) — ${RED_WORDS}`).join('\n'));
  ok(r.dead.length === 0, 'no dead row: a KEPT or DEBT row whose site is gone is removed (the debt only falls)', r.dead);
  ok(r.debtCount <= DEBT_MAX, `the debt within its bound (${r.debtCount} of ${DEBT_MAX})`);

  console.log('② red controls (planted sources, the same classifier)');
  const PL = (src, tables = {}) => census([{ name: 'src/planted.js', src }], { kept: { 'src/planted.js keptStream': [1, 'a planted stream'] }, debt: {}, ...tables });
  const loopR = PL("function tailOf(fd, buf, len) { let got = 0; while (got < len) { const n = fs.readSync(fd, buf, got, len - got, got); if (!n) break; got += n; } return got; }");
  ok(loopR.red.length === 1 && loopR.red[0].kind === 'loop' && loopR.red[0].key === 'src/planted.js tailOf', 'RED CONTROL: a planted hand loop is red by name (src/planted.js tailOf)', loopR.red);
  const oneR = PL("async function headOf(fh) { const b = Buffer.alloc(64); await fh.read(b, 0, 64, 0); return b; }");
  ok(oneR.red.length === 1 && oneR.red[0].kind === 'single' && oneR.red[0].key === 'src/planted.js headOf', 'RED CONTROL: a planted single read taken for the whole is red by name (src/planted.js headOf)', oneR.red);
  const viaR = PL("const { readExactSync } = require('./read-exact.js'); function tailOf(fd, buf, len) { return readExactSync(fd, buf, 0, len, 0); }");
  ok(viaR.rows.length === 0 && viaR.red.length === 0, 'the same read through the reader is no site at all', viaR.rows);
  const goneR = PL("function other(fd, buf) { return 0; }");
  ok(goneR.dead.length === 1 && /KEPT src\/planted\.js keptStream/.test(goneR.dead[0]), 'RED CONTROL: a KEPT row whose function went is a dead row by name', goneR.dead);
  // r8661 (4): the forms the first census could not see, and the counts of the kept and the debt rows
  const seqR = PL("function seqOf(fd, buf) { return fs.readSync(fd, buf, 0, buf.length, null); }");
  ok(seqR.red.length === 1 && seqR.red[0].how === 'readSync(seq)' && seqR.red[0].key === 'src/planted.js seqOf', 'RED CONTROL: a planted SEQUENTIAL read (no position) is red by name', seqR.red);
  const bareR = PL("const { readSync } = require('fs'); function bareOf(fd, b) { return readSync(fd, b, 0, b.length, 0); }");
  ok(bareR.red.length === 1 && bareR.red[0].key === 'src/planted.js bareOf', 'RED CONTROL: a planted DESTRUCTURED bare readSync is red by name', bareR.red);
  const optR = PL("function optOf(fd, b, cb) { fs.read(fd, { buffer: b, position: 0 }, cb); }");
  ok(optR.red.length === 1 && optR.red[0].how === 'fs.read' && optR.red[0].key === 'src/planted.js optOf', 'RED CONTROL: a planted fs.read in its options form is red by name', optR.red);
  const fhSeqR = PL("async function fhSeqOf(fh, b) { return fh.read(b, 0, b.length, null); }");
  ok(fhSeqR.red.length === 1 && fhSeqR.red[0].how === 'FileHandle.read(seq)', 'RED CONTROL: a planted sequential FileHandle read is red by name', fhSeqR.red);
  const keptOver = PL("function keptStream(fd, b) { fs.readSync(fd, b, 0, 1, 0); fs.readSync(fd, b, 0, 1, 1); }");
  ok(keptOver.red.length === 1 && keptOver.red[0].kind === 'kept' && /2 sites, the row says 1/.test(keptOver.red[0].how), 'RED CONTROL: a second read inside a KEPT function is red by name (the row says one)', keptOver.red);
  const debtOver = PL("function debtOf(fd, b) { fs.readSync(fd, b, 0, 1, 0); fs.readSync(fd, b, 0, 1, 1); }", { kept: {}, debt: { 'src/planted.js debtOf': [1, 'single', 'no'] } });
  ok(debtOver.red.length === 1 && debtOver.red[0].kind === 'debt' && /2 sites, the row says 1/.test(debtOver.red[0].how), 'RED CONTROL: a DEBT row over its count is red by name (got > n)', debtOver.red);
  console.log(fail ? `\nFAIL (${fail} failed, ${pass} passed)` : `\nALL PASS (${pass})`);
  process.exit(fail ? 1 : 0);
}
