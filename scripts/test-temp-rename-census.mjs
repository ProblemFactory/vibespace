#!/usr/bin/env node
// test-temp-rename-census — B-9275 unit 2 (lane lg-store-writes, the coordinator's r1153 / r1200; round wl2wglpsq's cure, r1346).
// FAST, PURE (acorn over the tracked src/ files and server.js that name a rename). THE LAW: A STORE'S NEW BYTES ARE ON DISK
// BEFORE ITS NAME POINTS AT THEM. WHAT IT READS: every MEMBER call `X.rename(` / `X.renameSync(` of tracked src/ and server.js
// on a file-system object (FS_OBJ), and every call through a BARE name `rename(` / `renameSync(` (red as unknown unless judged
// by file). THE TWO REGIONS, JUDGED (row B-bcb8's first unit, lane bl-scratch, 主开发 r5170; counted by file before it):
// (1) every rename under data/bin (the wrappers' records the hub reads, the tools' own files) is a ROW like src/'s, its class READ
// the same way (BIN_ROWS); (2) a `mv` inside a command string a child runs (src/: an install step, a device's state over ssh, a
// person's copy on another machine) is a ROW by its scope and its own words (SHELL_ROWS), its SYNC READ by text position (a `sync`
// before it in its command) and the rest of its class judged by reading. Their owed sites are REGION_OWED_MAX, beside OWED_MAX.
// Every judged rename is a ROW: its file, its CLASS (read here), its FAMILY (judged), one scope per site —
//   synced    a file written, SYNCED, then renamed over its name (a sync before the rename in the same scope)
//   unsynced  a file written in its scope, then renamed with no sync between
//   move      no file written before it in its scope: an existing file or folder moved
// (the scope read = the enclosing functions out to the one the site's scope names, never another function's text; a write is a
// writeFile / createWriteStream / an open for writing / a copy INTO the source; an open to append — its flag a literal, or a const of its function — is a log's rotation, not a
// write). Each FAMILY goes through the store writer, or is named with its reason, or is A CURE OWED with its row (FAMILIES).
// A NEW site without a row is red by name, a rowed site that is gone is red, a class its family does not admit is red, a family
// with no row is red; OWED_MAX (the sites of the owed families) is an EQUALITY here — the unit that cures a site lowers it, and
// a rise above OWED_BASELINE is red by name unless RISES names it. The CLASS is read by TEXT POSITION in the scope, not by data
// flow: any sync call after the source's last write reads «synced» (a sync of another descriptor, or one whose failure is
// swallowed, too — the families say which: «self-synced-best-effort»).
//
// WHAT A SYNC COSTS ON A NETWORK SHARE (the owner's hub keeps its data folder on one today) — from the filesystem's own words,
// not a run: nfs(5) «The sync mount option»: the NFS client delays an application's writes and sends them to the server when
// «an application flushes file data explicitly with sync(2), msync(2), or fsync(3)» or when «an application closes a file with
// close(2)»; «Close-to-open cache consistency»: «When the application closes the file, the NFS client writes back any pending
// changes to the file». So the writer's close already wrote the temp back; the sync placed BEFORE the close (B-9275 unit 1) takes
// that same write-back ahead of it, and the close then has nothing pending: no second write of the bytes. On a share mounted
// `nocto` the close does not write back, and there the sync is what puts the bytes on the server before the rename.
// Run: node scripts/test-temp-rename-census.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { walk, scopeOf } from './sync-fs-census.mjs';
import { trackedFiles } from './tracked-files.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();

// the objects whose rename is the file system's (fs, fs.promises, an injected fs: agentd's `f`, engine-distribution's `io`…)
const FS_OBJ = /^(?:fs|fsp|fsx|fsImpl|io|f|P|promises|[A-Za-z_$][\w$]*\.promises|require\((['"])(?:node:)?fs(?:\/promises)?\1\)(?:\.promises)?)$/;
// renames that are not the file system's, judged once
const NOT_FS = new Map([
  ['accounts', 'the accounts store renames an account (its label)'],
  ['c.ge', 'the groups engine renames a group (its label)'],
  ['ge', 'the groups engine renames a group (its label)'],
  ['G', 'the group model renames a group (its label)'],
  ['D()', 'the conversation ops rename a conversation (its label)'],
  ['panes', 'the machine desktop renames a pane key (in memory)'],
  ['design', 'the design engine renames a canvas (its own record)'],
  ['R.fs', 'a PAIRED machine\'s file: the remote file road asks the device agent to move it (not a write of the hub)'],
]);
// bare-name rename calls judged BY THEIR SCOPE (r1365: a whole file is never excused — a real bare file-system rename added in
// another scope of that file is red), counted: [file, scope, n, why]
const BARE_NOT_FS = [
  ['src/routes/files.js', 'uploadPlace', 2, 'B-e0c3 (主开发 r8015): the upload\'s road named uploadPlace (the resume\'s finish places by it) — rename(name) makes a free file NAME (a string) for an upload: no file-system call'],
  ['src/lib/design-home.js', 'openDesignHome > menu > action', 1, 'the design home\'s menu calls its own rename(d): a dialog that asks the design engine (a client file): no file here'],
];
const bareKey = (file, scope) => `${file} | ${scope}`;
const BARE_JUDGED = new Map(BARE_NOT_FS.map((r) => [bareKey(r[0], r[1]), r]));
// a WRITE of a path (its argument index), a SYNC of a descriptor or a handle
const WRITE = new Map([['writeFileSync', 0], ['writeFile', 0], ['createWriteStream', 0], ['write', 0], ['openSync', 0], ['open', 0], ['copyFileSync', 1], ['copyFile', 1], ['cpSync', 1], ['cp', 1]]);
const SYNC = new Set(['fsyncSync', 'fsync', 'fdatasyncSync', 'fdatasync']);
const isFn = (n) => n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';
// a function the scope NAMES (scopeOf's): the search for the write stops there — never another function's text
const named = (fnNode, up) => (fnNode.type === 'FunctionDeclaration' && !!fnNode.id) || (!!up && ['MethodDefinition', 'Property', 'VariableDeclarator', 'AssignmentExpression', 'PropertyDefinition'].includes(up.type));

/** Every rename call of one file's source: { file, line, scope, obj, cls, from, to, why } (cls: synced | unsynced | move — read
 *  in the enclosing functions up to the one its scope names, or its top-level statement), plus the renames on other objects
 *  ({ skipped }) and on objects nobody judged ({ unknown }). */
export function renameSites(rel, src, AC) {
  const code = src.replace(/^#!.*/, '');
  const opts = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true, locations: true };
  let ast; try { ast = AC.parse(code, { ...opts, sourceType: 'script' }); } catch { ast = AC.parse(code, { ...opts, sourceType: 'module', allowReturnOutsideFunction: false }); }
  const text = (n) => code.slice(n.start, n.end).replace(/\s+/g, ' ').trim();
  const sites = [], skipped = [], unknown = [];
  walk(ast, (n, parents) => {
    if (n.type !== 'CallExpression') return;
    // a call through a BARE name (a destructured or aliased rename): unknown — red — unless its file is judged in BARE_NOT_FS
    if (n.callee.type === 'Identifier' && (n.callee.name === 'rename' || n.callee.name === 'renameSync')) {
      const scope = scopeOf(parents);
      if (BARE_JUDGED.has(bareKey(rel, scope))) skipped.push({ file: rel, line: n.loc.start.line, obj: '(a bare name)', scope });
      else unknown.push({ file: rel, line: n.loc.start.line, obj: `(a bare ${n.callee.name})`, scope });
      return;
    }
    if (n.callee.type !== 'MemberExpression' || n.callee.computed) return;
    const p = n.callee.property && n.callee.property.name;
    if (p !== 'rename' && p !== 'renameSync') return;
    const obj = text(n.callee.object), line = n.loc.start.line, scope = scopeOf(parents);
    if (NOT_FS.has(obj)) { skipped.push({ file: rel, line, obj }); return; }
    if (!FS_OBJ.test(obj)) { unknown.push({ file: rel, line, obj, scope }); return; }
    const from = n.arguments[0] ? text(n.arguments[0]) : '', to = n.arguments[1] ? text(n.arguments[1]) : '';
    // where to read: the enclosing functions out to the one the scope names (inclusive); at the top level, its statement
    const roots = [];
    for (let i = parents.length - 1; i >= 0; i--) { if (!isFn(parents[i])) continue; roots.push(parents[i]); if (named(parents[i], parents[i - 1])) break; }
    if (!roots.length) roots.push(parents[1] || ast);
    const root = roots[roots.length - 1];
    let wrote = null, synced = [];
    // an open's flags through a CONST of its function (line 349, B-f276 1c: writeJob's `fl` = 'ax' for an own-only store's first
    // append, then O_WRONLY | O_APPEND, else 'a'): an append when EVERY leaf of its value is one — a string that starts with 'a',
    // or an OR-chain of constants that holds O_APPEND (and no O_TRUNC); a flag bound by let / var, or bound twice, reads as a write
    const appendOf = (x) => !!x && ((x.type === 'Literal' && typeof x.value === 'string' && /^a/.test(x.value)) || (x.type === 'ConditionalExpression' && appendOf(x.consequent) && appendOf(x.alternate)) || (x.type === 'BinaryExpression' && x.operator === '|' && /\bO_APPEND\b/.test(text(x)) && !/\bO_TRUNC\b/.test(text(x))));
    const constAppend = (name) => { let init = null, seen = 0; walk(root, (d, ps) => { if (d.type === 'VariableDeclarator' && d.id.type === 'Identifier' && d.id.name === name) { seen++; const decl = ps[ps.length - 1]; init = decl && decl.kind === 'const' ? d.init : null; } }); return seen === 1 && appendOf(init); };
    walk(root, (c) => {
      if (c.type !== 'CallExpression' || c.start >= n.start || c.callee.type !== 'MemberExpression' || c.callee.computed) return;
      const q = c.callee.property && c.callee.property.name;
      if (SYNC.has(q) || ((q === 'sync' || q === 'datasync') && !c.arguments.length)) { synced.push(c.start); return; }
      if (!WRITE.has(q)) return;
      const a = c.arguments[WRITE.get(q)];
      if (!a || text(a) !== from) return;
      if (q === 'open' || q === 'openSync') { const fl = c.arguments[1]; if (!fl || (fl.type === 'Literal' && typeof fl.value === 'string' && /^[ra]/.test(fl.value)) || (fl.type === 'Identifier' && constAppend(fl.name))) return; }   // a read, or an append (a log's rotation)
      if (!wrote || c.start > wrote) wrote = c.start;
    });
    const cls = wrote != null ? (synced.some((x) => x > wrote) ? 'synced' : 'unsynced') : (synced.length ? 'synced' : 'move');
    sites.push({ file: rel, line, scope, obj, cls, from: from.slice(0, 70), to: to.slice(0, 50) });
  });
  return { sites, skipped, unknown };
}

// ── THE FAMILIES: each goes THROUGH THE WRITER, or is NAMED with its reason, or is A CURE OWED with its row ─────────────────────
const FAMILIES = {
  writer: { verdict: 'through the writer', classes: ['synced'], why: 'the store writer\'s thread (src/store-writer-worker.js writeJob): every store the writer holds — the temp synced before the rename since B-9275 unit 1' },
  'self-synced': { verdict: 'named', classes: ['synced'], why: 'its own writer syncs the temp before the rename, and a sync that fails fails the write (since B-ddf3 the person\'s files the hub cures one by one: a mail message\'s copy, a rescued transcript; a private credential file, the device identity, a sealed app secret, a webhook\'s store, the usage ledger\'s rewrite)' },
  'self-synced-best-effort': { verdict: 'named', classes: ['synced'], why: 'its own writer syncs the temp before the rename BEST EFFORT: a sync that FAILS (EIO, ENOSPC) is swallowed and the temp is still renamed — the vault\'s files, its TOTP and run-door stores (round wl2wglpsq: rare, said here as it is)' },
  secret: { verdict: 'cured', row: 'B-dc3f', classes: ['synced'], why: 'the secret-bearing replace (src/secret-file.js): CURED in the hotfix 2.369.415 by another lane (row B-dc3f: synced, renamed, its folder synced). The hotfix is under this tree, so the family admits SYNCED only: a regression of the cure is red' },
  'device-door': { verdict: 'named', classes: ['synced'], door: 'src/agentd/durable-file.js', why: 'THE DEVICE\'S ONE DOOR (B-93e7, 主开发 r4381 / r4387): a record the device agent writes for itself takes its name only after ONE sync of its temp; a refused sync is SAID in the agent\'s own log (once a file) and the record still lands — the record law, kept on BOTH sides by 主开发 r4834 for every module the device bundles (B-574d); a failed write, close or rename throws, the old file whole — and its bundle\'s landing (landBundle): the verdict, ONE sync, the name, `current`, where a sync that FAILS refuses the landing. It is a DEVICE INPUT (every change of it rides a signed agent release), so it is a door of its own: the hub\'s wrapper helper in src/fd-close.js (B-bcb8) changes with any hub release — the class\'s TWO doors, a third is red' },
  guarded: { verdict: 'named', classes: ['move', 'unsynced'], why: 'B-574d (主开发 r4939): bytes GUARDED by their own hash at their one reader — the send re-reads and re-hashes every staged file, and a torn one refuses the send BY NAME, so wrong bytes never leave; a sync, on the loop or off it, buys nothing the hash does not already give' },
  'synced-in-place': { verdict: 'named', classes: ['synced'], why: 'B-574d (主开发 r4761, the third shape): a write that already runs OFF the hub\'s loop (the promises road, or a worker thread) synced IN PLACE — its temp opened, written, synced, closed, then renamed on the road it already takes; the door\'s laws: a sync or a close that fails is a failed write (said by name, the old file whole, no temp left), and only a file system that does no sync at all lands it, said once a site' },
  derived: { verdict: 'named', classes: ['unsynced', 'move', 'synced'], why: 'bytes MADE AGAIN from a source that stays (a tool copied at every start, a download checked by its digest, an unpacked build, a generated wrapper or shim; a cache of a source still on disk — a torn cached copy may be served until it is pruned; B-574d, 主开发 r4761: a DIAGNOSTIC nobody reads back after a power loss — a torn copy is skipped or handed on as it is, nothing is held as damaged): no person\'s data and no source is lost' },
  'ruled-sync': { verdict: 'named', classes: ['unsynced'], why: 'kept SYNCHRONOUS ON THE LOOP BY THE COORDINATOR\'s RULING (r3455, B-574d unit 1): the vault\'s use marks, written behind the landing of the row they are for — a slice of their own (r17398); the grants themselves went onto the store writer by r17398 / r17625 (their reply rides the landing, what did not land is taken back)' },
  'not-production': { verdict: 'named', classes: ['unsynced'], why: 'a road the hub never takes (B-574d unit 1, 主开发 r3455 line 3): a suite\'s stand-in, or a fallback for a caller that hands no live store; the production road is named in the row' },
  cache: { verdict: 'named', classes: ['unsynced'], why: 'a CACHE (主开发 r5075 (A)): a usage reading, re-caught passively at the next status line; two writers share each file (the hub and the statusline tool, data/bin/vibespace-usage, in each terminal\'s own process) by a synchronous read-merge-write; no sync by rule — a cache asks none, and a sync at a cadence on the hub\'s loop is what the rate rule forbids' },
  aside: { verdict: 'named', classes: ['unsynced', 'move'], why: 'a file SET ASIDE, not new bytes put in place (a stale lock moved out of the way)' },
  move: { verdict: 'named', classes: ['move'], why: 'no bytes written before it in its scope: an existing file or folder moved (a rotation, an aside of a damaged copy, a folder swap, a symlink swap) — its bytes were written and closed long before' },
  sample: { verdict: 'named', classes: ['unsynced'], why: 'a READING of a live run, written again every 2 s while the job is over half its memory bound (data/bin/job-wrapper.js pressure.json; B-bcb8\'s first unit): read only to judge how a run that left no exit record ended (src/jobs.js _ctlJson reads a torn one as none) — after a power loss no sample is the environment\'s end, which the run\'s end then is' },
  refresh: { verdict: 'named', classes: ['unsynced'], why: 'a record REWRITTEN UNCHANGED only to move its file\'s time, a time a reader takes as a fact (the statusline\'s slot-state prune: the oldest by mtime go first): what it holds is synced when it changes (B-bcb8 unit D); a sync at every observation is never asked (主开发 r5214: the statusline runs in every conversation, and a data folder on a network file system pays each sync in full) — a torn refresh empties it as at the release' },
  'live-record': { verdict: 'named', classes: ['unsynced'], why: 'a record of a LIVE run only, read while it runs (the install slot\'s pid record: the launcher\'s 10 s wait, a follow and installState judge the run by it): after a power cut the run is gone, and an empty or torn record reads as no live run; a sync of it would sit inside that wait (a whole-system sync on uutils), so none is asked (B-bcb8 unit D)' },
  // «region» RETIRED (row B-bcb8, lane bl-scratch, 主开发 r6193): its last site is cured — B-bcb8's slices TOGETHER cured every file a
  // command string or a data/bin tool writes through its own temp + rename with no sync (each slice alone left one), so no file holds a
  // site of it and no row names it: it leaves this table (the regions' other owed sites stay counted in REGION_OWED_MAX). Its words
  // live on as REGION_RETIRED below, carried by section ④b's planted controls, so they still prove what they proved.
  // «anchor» RETIRED (row B-574d, lane lg-store-writes, 主开发 r15056): the memory of delivered hand-overs is the store writer's store, the last of
  // the delivery's three files; the order between them is kept by landings (kb-file-structure «B-574d U6»), so no file holds a site of it
  // «store» RETIRED (row B-574d, lane lg-store-writes, 主开发 r15038): every store and record of the hub it named is the store writer's
  // or a synced replace's; its LAST row, the usage tool's writeUsage, is the «cache» its twin src/usage-cache-write.js already is
  // (r5075 (A) names this tool). Its words live on as STORE_RETIRED below, for ①b's control: the row left there is an owed site.
};
// the retired family «region» (row B-bcb8, 主开发 r6193) — kept ONLY for section ④b's planted controls, which carry it themselves
const REGION_RETIRED = { verdict: 'owed', row: 'B-bcb8', classes: ['unsynced'], why: 'a file written by a command string the hub hands a child, or by a tool under data/bin, through its own temp + rename with no sync (judged in B-bcb8\'s first unit): after a power loss its name can point at an empty file, and each row says what that costs. Unit C of the row: the person\'s copies on another machine and the design file there (the command\'s own copy; the «person» family\'s cross-machine copy is the hub\'s local road), agy\'s conversation modes and the link beside its pictures' };
// the retired family «store» (row B-574d, 主开发 r15038) — kept ONLY for ①b's control, which carries it itself
const STORE_RETIRED = { verdict: 'owed', row: 'B-574d', classes: ['unsynced', 'move'], why: 'a store or a record of the HUB written by its own temp + rename with no sync: after a power loss its name can point at an empty file, read back as damaged. The cure: through the store writer (synced since B-9275 unit 1) or one shared synced replace' };

/** The census's verdict over its sites: rows matched by (file, class, scope), one scope per site. */
export function judge(sites, rows, families = FAMILIES, { stated = false } = {}) {   // stated: the class is the ROW's (a «mv» in a command string), its sync read
  const left = rows.map((r) => { const m = new Map(); for (const sc of r.slice(4)) m.set(sc, (m.get(sc) || 0) + 1); return m; });
  const noRow = [], extra = [], badFamily = [];
  let owed = 0;
  for (const s of sites) {
    const cands = rows.map((r, i) => i).filter((i) => rows[i][0] === s.file && (stated ? rows[i][1] === 'move' || (rows[i][1] === 'synced') === !!s.synced : rows[i][1] === s.cls) && left[i].has(s.scope));
    if (!cands.length) { noRow.push(s); continue; }
    const i = cands.find((k) => left[k].get(s.scope) > 0);
    if (i === undefined) { extra.push(s); continue; }
    left[i].set(s.scope, left[i].get(s.scope) - 1);
    const fam = families[rows[i][2]];
    const cls = stated ? rows[i][1] : s.cls;
    if (!fam || !fam.classes.includes(cls)) badFamily.push({ ...s, cls, family: rows[i][2] });
    else if (fam.verdict === 'owed') owed++;
  }
  const gone = []; rows.forEach((r, i) => { for (const [sc, n] of left[i]) if (n > 0) gone.push({ file: r[0], cls: r[1], family: r[2], scope: sc, missing: n }); });
  return { noRow, extra, gone, badFamily, owed };
}

// ── THE ROWS: [file, class, family, note, ...one scope per site] ─────────────────────────────────────────────────────────────
const ROWS = [
  ["src/account-material.js", "move", "move", "", "repointPoolSymlink", "repointPoolSymlinkAside", "moveAside", "swapSync", "archiveCredentialFile", "moveCredentialArchives"],   // r2697 (lane bl-loop-b): − linkInto — its no-hard-link fallback is an exclusive copy now, never a check-then-rename
  ["src/account-material.js", "synced", "self-synced", "", "writePrivateFile", "writePrivateFileAsync"],
  ["src/agy-aside.js", "move", "move", "row B-333c: an Antigravity account is removed: its conversations moved out of its folder before that is wiped", "into", "move"],
  ["src/accounts.js", "move", "move", "", "AccountManager._moveLogin", "AccountManager.merging", "AccountManager.landSignIn"],   // row B-8764: landSignIn, the vendor's own file moved over the old one (synced by its caller, off the loop)   // r2822 (lane bl-loop-b): the folded row's file set aside as an archive when the survivor's file stood   // B-87fd identity unit 3: the relogin's moves (out, held, back) through ONE method
  ["src/zst-plain.js", "unsynced", "derived", "a decompressed copy of a .zst transcript (made again from it) — B-574d (主开发 r15547): moved here out of src/adapters/codex.js plainJsonlPath, its calls awaited", "landPlain"],
  ["src/agentd/agentd.js", "move", "move", "", "rename", "move", "noteAct", "log"],
  ["src/agentd/agentd.js", "synced", "self-synced", "", "part-commit", "deviceIdentity", "writeDropped", "dropReportHead"],   // lg-remote-hardening (r1669): the pool report's dropped count and its head's drop, synced before the rename (a sync that fails fails the write)
  ["src/agentd/agentd.js", "synced", "device-door", "its signed bundle landed: the verdict FIRST, then ONE sync of the temp, its name, then `current` — a sync that FAILS refuses the landing (主开发 r4387: a bundle is not a record)", "landBundle"],
  ["src/agentd/agentd.js", "move", "move", "the ssh road's staged bundle moved to its temp (no bytes written in its scope: they are synced in landBundle before any name is taken)", "<module>"],
  ["src/agentd/client.js", "move", "move", "", "DeviceManager.installLocal"],
  ["src/agentd/durable-file.js", "synced", "device-door", "THE device's one door (B-93e7) — and, `strict`, a PERSON's file saved on the device (B-bcb8's save unit: the fs-op write's `save`, for a new or plain file only — regular, its own, one link, no mark; a failed sync a failed save; any other file written in place): every RECORD the device agent writes for itself — agentd.js 10 (its dial file twice, dial status, allow list, trust / floor / hub pins, orders, a secret file it is handed, its socket witness), self-retire 1, stream-mac 2: 13 records; and B-574d (r4806) four records of SHARED modules the device bundles — the migrations' ledger, the OpenCode serve's record, the kept default microphone, the apps' index; and B-93e7's last (r5680): the desktop apps' store on a paired machine; and (B-a89e) a pipe conversation's record, by the same order beside the agent's loop, strict", "writeDurable", "writeDurableBeside"],
  ["src/agentd/agentd.js", "unsynced", "derived", "a usage cursor: a CACHE of a source still on disk (主开发 r4671: an old, lost or torn cursor only walks again, and the hub drops every row it holds by its own id — it asks no sync on any road)", "serveConnection > onControl > st.commit"],
  ["src/agentd/reexec.js", "move", "move", "the `current` symlink swapped (metadata, no file bytes)", "repointCurrent", "repointCurrent"],
  ["src/agentd/stream-mac.js", "synced", "derived", "the helper binary built or pushed (made again) — synced before its name (B-93e7: the version file written after it vouches for whole bytes)", "createMacHelper > build", "createMacHelper > ensure"],
  ["src/app-secrets-seal.js", "synced", "self-synced", "", "<module>"],
  ["src/app-serve.js", "unsynced", "derived", "the apps' last scan (state.json) and the desktop's witness list, each made again by the next scan (B-574d: the index, manifest.json, is a record and goes through the device's door)", "writeJsonAtomic"],
  ["src/app-serve.js", "move", "move", "", "create > writeManifest"],
  ["src/app-serve.js", "move", "derived", "a downloaded installer / app image, checked and installed again", "create > fetchInstaller", "create > installAppImage", "create > installAppImage"],
  ["src/app-system-serve.js", "unsynced", "derived", "the shims, synced again at each start", "create > syncShims"],
  ["src/archive-roll.js", "move", "move", "the reading archive's roll (B-360d part 3 U2): the live append-only file renamed (fs.promises, after a landing — B-574d) to its day's shard — a rotation, a shard never written over", "rollIfOver"],
  ["src/browser-serve.js", "unsynced", "derived", "NOT the person's file (B-ddf3 unit 3, lane bl-vault, r4361): a PLANNED COPY of the person's ~/.agent-browser/config.json (read, never written) with the display plan applied, made again at every start and deleted when nothing changes; the profile's own Preferences is the keeper's, synced (src/server/browser-keeper.js)", "planLaunch"],
  ["src/browser-serve.js", "unsynced", "derived", "the build pointer, written again at each launch; row B-4112: and the process its WebMCP pair was laid on, after each launch (torn or lost ⇒ the later calls name no switch)", "writeView"],
  ["src/channel-files.js", "move", "guarded", "B-5ab4 step 3 part B unit 1 (lane nl-mounts, 主开发 r6654): a kept file's temp, ALREADY SYNCED (its FileHandle sync), takes its name by link(2); only a disk that makes no hard link (NO_HARD_LINK) falls back to a test then this rename — GUARDED: the test found no name, the temp's bytes synced before it", "createChannelFiles > landName"],
  ["src/channel-outbox-files.js", "move", "guarded", "an approved attachment's folder: its files staged moments before in the same request (stage(), no sync), then renamed into place (round wl2wglpsq's must) — GUARDED (B-574d, 主开发 r4939): the send re-reads and re-hashes every staged file and a torn one refuses the send by name, nothing partial leaves (test-channel-attach-send T1)", "commit"],
  ["src/channel-store.js", "move", "move", "the damaged door (B-f276 1b): a family's companion files set aside at «Start it empty», put back if the press cannot finish", "createChannelStore > startDamagedEmpty", "createChannelStore > startDamagedEmpty > back"],
  ["src/channel-store.js", "move", "move", "the audit log's roll at midnight (B-574d, lane bl-accounts): the live append-only file renamed to its day's shard while no shard of that day stands, else set aside beside it and joined to the shard that does — nothing is written before either rename", "createChannelStore > auditRoll", "createChannelStore > auditRoll"],
  // B-574d «webhook» (lane lg-store-writes, 主开发 r14464): src/channels/webhook.js's own synced writer gone — callers.json and pair-pending.json are the store writer's (its thread syncs the temp before the rename); a «self-synced» row, no owed family: OWED_MAX unchanged
  ["src/claude-oat-probe.js", "move", "derived", "the probe's own scratch (a symlink, a variant folder)", "measure > repoint", "measure > runVariant", "measure > runVariant"],
  ["src/copy-end.js", "synced", "self-synced", "row B-1309 step B (主开发 r18244): the new end of a paired machine's copy — made beside it, synced by its own handle, read back, then its name; what fails lands nothing, the old copy stands", "landEnd"],
  ["src/copy-pack.js", "synced", "self-synced", "row B-333c: a paired machine's copy that nobody opens, packed a folder down, laid out again, and its record: written beside its place, synced by its own handle, proven, then its name; the one it is made of goes behind that", "lay"],
  ["src/ctx-sync.js", "move", "move", "主开发 r19209: a file of a Task Group's folder that came from another machine: its temp landed synced by src/fd-close.js renameSyncedAsync just above, and takes its name only while the place is as it was asked", "landHere"],
  ["src/design-fs.js", "synced", "self-synced", "a design file of the person's (its tweak values): its handle synced before its close and rename, a failed sync a failed write said by name (B-ddf3 unit 3, lane bl-vault, r4361)", "writeUser"],
  ["src/desktop-display.js", "unsynced", "derived", "the X authority file, made at each display start", "writeXauthority"],
  ["src/desktop-serve.js", "unsynced", "derived", "a RemoteApp client's own log rewritten scrubbed at its session's end: a diagnostic, a power cut loses only log lines (B-574d)", "install > scrubRdpLogFile"],
  ["src/desktop-serve.js", "unsynced", "derived", "a seeded profile frame, made again when missing", "install > seedChromiumFrame"],
  ["src/desktop-serve.js", "move", "move", "", "install > stop"],
  ["src/exit-proxy.js", "synced", "self-synced", "", "ExitProxyManager._transferHeld"],
  ["src/fd-close.js", "synced", "self-synced", "row B-5ab4 unit 2a (lane lg-rewind, 主开发 r6567 (2)): the door's STREAMED form — the temp filled and synced off the loop, then one short synchronous step (the caller's last copy, a second sync) before the name; a failed sync or rename a failed write, the temp removed: a channel message log's rewrite (its trim, an older page's landing)", "renameSyncedStreamed"],
  ["src/fd-close.js", "synced", "self-synced", "B-574d «usage-readings» (lane lg-group-parents, 主开发 r5075 (C)): the door's ASYNCHRONOUS twin — the same law, every step on its caller's own queue: the usage hold road's set file (its compaction and its live set-aside); a built-in plugin's own small file (src/plugins/program-land.js putWhole: a published port's, frp)", "renameSyncedAsync"],
  ["src/fd-close.js", "synced", "self-synced", "the wrappers' records the hub reads (B-bcb8 unit B, 主开发 r4367: the job's pid / exit / bound records, the conversations' meta sidecar, buffer and handed records) and, since B-574d «hub-migrations» (lane nl-migrations), the hub's run-once migrations' stores and archives (src/server/migrations.js replaceSynced, src/server/home-rename.js rewriteStores) and, since «usage-ledger-repairs», the usage ledger's run-once repairs, the hourly sidecar repair's witness and the prices file and, since B-574d «mounts-and-forwards» (lane nl-mounts, 主开发 r4751 / r4796), three on the hub: plugins.json and instance-url.json (each written on a person's act or an event of its own bounded by a named constant — r4796) and machine-mounts.json's one-time ingest at the boot (its read-back right after it) and, since B-574d «doors-small-state» (lane nl-mounts, 主开发 r4867 / r4874), tailnet-door.json on the hub (written only when the door opens on a NEW port or token; a flap writes nothing): a sync that FAILS fails the write (r4474: thrown, the temp removed, the old record stands); only a sync the file system does not do (EINVAL, ENOTSUP, EOPNOTSUPP, ENOSYS) is said and lands; the two buffers ask none on any road (sync: false — r4563 + r4578: a buffer is not a durable record), their write and close judged — file and, since B-574d «registries» (lane lg-group-parents, 主开发 r4725), three hub registries written on a person's or an agent's act (app-proposals.json, plugin-registry.json, feedback.json — through each module's writeJsonAtomic):; since B-574d (lane nl-paired, 主开发 r4752) also the hub's own records of its paired machines, written rarely and read at once (the local upgrade proof, the ssh host-key pin files, this hub's key before the vault)", "renameSynced"],
  ["src/gmail-sync.js", "synced", "self-synced", "the person's local mail copy: the folder's file NAMES are the seen index (a torn copy would never be fetched again) — written, synced and renamed off the loop since B-ddf3 unit 1", "GmailSync._writeMessage"],
  ["src/harness-config.js", "synced", "self-synced", "a CLI's own settings file (the person's): the shipped helper syncs its temp before the rename (or the link), a failed sync fails the write, since B-ddf3 unit 2 line 2", "commitWrite", "commitCreate"],
  ["src/harnesses/antigravity.js", "synced", "synced-in-place", "r19884: the hooks file in an account's own home, which may hold the person's own entries: by a start alone, which makes that home off the loop (seedHomeBeside)", "replaceSynced"],
  ["src/harnesses/claude-home.js", "move", "move", "", "moveUser", "moveUser", "relinkLegacy"],
  ["src/hosts.js", "move", "move", "", "HostManager.migrateDialTokenFile > later", "HostManager.migrateDialTokenFile", "HostManager._migrateDialTokensAtRead > later"],
  ["src/job-logs-sweep-worker.js", "unsynced", "derived", "B-574d ruling (c) (r4811, lane bl-jobs): the remover CHILD's count of what it removed (B-323e) is a TALLY nobody needs after a power loss — its name over a half record or an empty file reads «unknown» (not a count) at the hub and «not counted — forgotten» at the next start, never «nothing removed» (test-job-logs-remover-start); the run folders it counted are gone either way; no sync asked (as the derived family's diagnostic clause, r4761)", "countWrite"],
  ["src/job-logs-sweep-worker.js", "move", "move", "", "stateOf"],
  ["src/job-logs-sweep.js", "unsynced", "derived", "a batch's request file (B-323e), handed to its child by name at once and swept by the next pass: a torn one is never read again", "createRemover > writeRequest"],
  ["src/jobs.js", "move", "move", "", "JobManager._tornAside", "JobManager._noteDone", "JobManager._logsHeldFile"],
  ["src/jobs.js", "unsynced", "live-record", "主开发 r12417 R2 (lane bl-jobs): the stop's WORD in this hub's MEMORY place (/dev/shm, its kind proven tmpfs/ramfs by statfs before the write) — a record of a LIVE run's stop only, read by its wrapper's listener at once; a power loss empties the memory place with the run", "JobManager._groupWithWord"],
  ["src/machine-mounts.js", "move", "move", "", "MachineMounts._migrateLegacy", "MachineMounts._migrateLegacy"],
  ["src/server/child-starter.js", "move", "move", "", "openStartLog"],
  ["src/server/vfs-cache-child.js", "move", "move", "lane bl-storage (主开发 r15248 B): the mount program's own cache folder takes the name its next start asks for (the records first, then the bytes; taken back when the second is refused), and a folder nothing waits in is moved aside before it is deleted: no byte written here", "carry", "carry", "away"],
  ["src/node-runtime.js", "unsynced", "derived", "a downloaded Node runtime (checked by its digest), fetched again", "fetchFile", "flip", "flip"],
  ["src/node-runtime.js", "move", "derived", "a downloaded Node runtime (checked by its digest), fetched again", "provision", "provision"],
  ["src/plugins/program-land.js", "synced", "synced-in-place", "a built-in plugin's downloaded programs (B-574d, 主开发 r15537: frpc; tailscale, tailscaled): unpacked in the install's own stage folder, each made executable and its bytes synced there, off the loop, then moved in by one rename; a sync that fails fails the install, the program that stands kept", "landPrograms"],
  ["src/pool-pin-record.js", "move", "move", "the person's pool pin record (B-526c unit 2): a symlink whose target text is the pin, renamed over its name — a symlink swap, no file bytes written", "write"],
  ["src/routes/files.js", "move", "move", "", "crossHostTransfer"],
  ["src/routes/files.js", "synced", "self-synced", "a file copied from another machine into the person's folder: its partial synced once at its end through the thread pool before the rename, a failed sync a failed copy said by name (B-ddf3 unit 3, lane bl-vault, r4361)", "crossHostTransfer"],
  ["src/routes/persistence.js", "synced", "synced-in-place", "the layouts' owed mark (data/layouts.owed.json, B-225b: an episode's mark) — its temp synced before the rename on its own chain, off the loop, since B-574d (主开发 r4761); the layouts and settings themselves are the store writer's since B-0248 step 2", "setup > writeMark"],
  ["src/safe-fs-worker.js", "move", "move", "", "rename", "move", "renameEntry", "renameEntry"],   // B-32f1 (r6518): a person's rename that never takes a name where another stands — the same entry's case change, or the test-then-rename road
  ["src/said-journal.js", "move", "move", "row B-333c: what an ACP or Antigravity wrapper's ring let go: its full append-only file moved to its older name, once a run, in the wrapper's own process", "createNumbers > keep"],
  ["src/safe-fs-worker.js", "move", "move", "the person's file staged ACROSS devices or over a file that stands (copy, move, copy with overwrite): its .vs-partial written AND every file of it synced by stagePart (its own scope, above), a failed sync a failed copy said by name; this rename only gives it its name (B-ddf3 unit 3; the overwrite road, lane bl-vault, 主开发 r5680)", "stageCopy"],
  ["src/safe-fs-worker.js", "move", "aside", "a move with overwrite onto a LINK that stands with a FOLDER coming (B-1db4 r6726 (1), 主开发 r7001): the link kept aside (its own folder, a rename) until the folder has landed, removed after, put back on a failure — the release removed it first (B-ddf3, the overwrite road, lane bl-vault, 主开发 r5680; B-e0df round 3: a folder onto a folder merges, nothing set aside)", "moveOver > swap"],
  ["src/safe-fs-worker.js", "move", "move", "a move with overwrite of a FILE onto a file, or of anything onto a LINK (主开发 r7001): renamed onto the name that stands (one rename replaces a file), or across devices its partial already synced by stagePart; and the link set aside put back when the rename failed — no bytes written here (B-ddf3, the overwrite road, lane bl-vault, 主开发 r5680)", "moveOver > swap", "moveOver > swap", "moveOver > swap"],
  ["src/safe-fs-worker.js", "move", "move", "B-e0df round 3 (lane bl-scratch, 主开发 r6076 (2) / r6340 law (A)): a move with Replace onto a folder that stands, and the landing of a folder copied from another machine, is ONE counted merge — a folder that stands nowhere renamed in whole, each file renamed into its name (a landing's staged file synced first: tar wrote it), across devices its partial synced by stagePart or a link made again beside its name, then renamed; no bytes written by these renames", "moveMerge > walk", "moveMerge > walk", "moveMerge > walk", "moveMerge > walk"],
  ["src/safe-fs-worker.js", "move", "move", "主开发 r12885 (lane bl-scratch): the merge with Replace's LINK — made beside its name (its .vs-partial) by copyLink, then ONE rename puts it at its name (a file or a link standing there replaced, never written through): a symlink swap, no file bytes written", "linkAtName"],
  ["src/secret-file.js", "synced", "secret", "the secret-bearing replace (synced since the hotfix 2.369.415): the sync one, and its async twin the interface's sign-in table writes through (the separation's B3b-1, line 306: the temp synced, then renamed, its folder synced)", "replaceShredding", "replaceShreddingAsync"],
  ["src/server/auto-cli-loop.js", "move", "move", "torn bytes of the /usage pacing state set aside ONCE under the hold's dated name at the end of the unknown wait (B-574d, 主开发 r4771)", "createAutoCliLoop > readAgain"],
  ["src/server/boot-restore.js", "move", "move", "", "create > retireDeadSocket"],
  ["src/server/boot-trace.js", "unsynced", "derived", "the boot's own trace (data/boot-trace.json): a DIAGNOSTIC nobody reads back — GET /api/boot-trace and Diagnostics answer from memory, no hub code reads the file, the next boot writes it again whole (B-574d, 主开发 r4761: no sync on any road; ④ shows its reader)", "start > close"],
  ["src/server/browser-builds-keeper.js", "move", "derived", "a browser build's folder landed or removed (downloaded again)", "create > landUnpacked", "create > removeChromeBuild"],
  ["src/server/browser-clone-run.js", "unsynced", "derived", "a profile copied for one run", "copyProfileDir"],
  ["src/server/browser-display-config.js", "unsynced", "derived", "a generated wrapper, made again when it differs", "create > engineWrapperFor"],
  // B-fc0d: an entry nobody names, renamed beside itself and deleted off the loop behind it (a folder in the turn that judged it; a file, row B-f36a, in its conversation's line); row B-f36a: a link made aside and put in its place. The generated configs, DERIVED
  // (B-574d «browser-stores» 7/8, 主开发 r5101 / r5128 (b): built again at each conversation's start, read back after each write), go through src/fd-close.js renameSyncedAsync with no sync since row B-f36a: their own temp and rename are gone
  ["src/server/browser-env.js", "move", "move", "", "create > sweep", "create > sweep > fileAside", "repointLink"],
  ["src/server/browser-kept-note.js", "synced", "self-synced", "r3786 (line 821's second form): a kept folder's NOTE, and a session's generated config without its kept folder before a start that is not kept — each temp written whole, synced and closed before its rename, awaited off the loop; a sync that fails fails the write (the start is then not kept, or refused by name)", "writeNote", "unkeepConfig"],
  ["src/server/browser-keeper.js", "unsynced", "derived", "B-574d «browser-stores» 8/8 (lane nl-migrations, 主开发 r5101): the keeper's DERIVED files only — the machine and display configs (written again whenever the keeper finds them unequal: own()) and cli-pin (written again at the first resolve of every start); the records are the store writer's", "writeJsonAtomic"],   // 6/8: the lineage ledger's trim on the store writer (its scope gone)
  ["src/server/browser-keeper.js", "synced", "self-synced", "B-574d «browser-stores» 8/8: a Chrome build's download witness — the temp written, its FileHandle synced, its close judged, then renamed; awaited before its folder's rename", "writeRecordSynced"],
  ["src/server/browser-keeper.js", "synced", "self-synced", "a browser profile's own Preferences and the person's kept geolocation values beside it (B-9584 U2c, r1897): each temp synced before its rename, awaited", "create > geoStoreAt > writeAtomic"],
  ["src/server/browser-keeper.js", "move", "move", "", "create > adoptScratch"],
  ["src/server/browser-kept.js", "move", "move", "", "create > moveAside"],   // the sweep's fail-closed law (lane bl-windows, 主开发 r3006): the load renames nothing (a store that could not be read stays where it is)
  // B-574d «browser-trace» (lane lg-store-writes, 主开发 r14078): src/server/browser-trace.js's two «store» sites gone — the ledger of the browsers set aside (its own writeJsonAtomic) and the index's sweep rewrite (create > rewriteIndexAsync) are the store writer's (its thread syncs the temp before the rename): OWED_MAX −2
  ["src/server/browser-trace.js", "move", "move", "", "create > forgetProfile > moveAside", "create > forgetOrphan > goAside"],
  // B-574d family 2's train form (lane card-door-in-chat, 主开发 r11498): src/server/channel-api.js «create > audit» (a move, no owed family — OWED_MAX unchanged) gone — the audit ring's roll is the store writer's thread's (src/device-audit.js journal)
  ["src/server/channel-api.js", "synced", "self-synced", "a raw-API proposal's body file (data/channels/api-bodies/<id>.body, 'wx' 0600): its handle written, SYNCED and closed before the rename, off the loop — a close or a sync that fails fails the keep, the temp removed (r5729, lane hub-loop-stalls)", "create > keepBody"],
  ["src/server/cli-update.js", "move", "move", "the person's own CLI link (主开发 r5805 / r5854): a new symlink to the chosen copy's own file, renamed over the link — a symlink swap, no file bytes written", "create > use"],
  ["src/server/conversation-deliver.js", "move", "move", "", "create", "create > applyRetryRead"],
  ["src/server/desktop-access.js", "move", "move", "", "create > setAsideMarks"],   // B-e16b's follow: a held (not read) marks file set aside BY NAME at a person's Forget
  ["src/server/desktop-app-keeper.js", "move", "move", "", "create > asideRemote"],
  ["src/server/dropline-oauth.js", "unsynced", "not-production", "tokenFile: the voice suites' tokens stand-in; the hub keeps the pair through src/server/sealed-json.js (the secret family's synced replace)", "tokenFile > write"],
  ["src/server/draft-pictures.js", "synced", "self-synced", "row B-1e68: a picture that came back into the box with a waiting message — written a slice at a time, its FileHandle synced, its close judged, then renamed to its content's hash; a sync or a close that fails is a picture that did not come back, told to the person", "create > write"],
  ["src/server/engine-distribution.js", "move", "derived", "an engine build's folders swapped (downloaded and unpacked again)", "create > rename", "create > landDir", "create > landDir", "create > landDir", "create > landDir", "create > stageNext", "create > stageNext", "create > stageNext > back", "create > healAside", "create > putBack"],
  ["src/server/engine-distribution.js", "synced", "self-synced", "B-574d «browser-stores» 3/8 (lane nl-migrations, 主开发 r5101): browser-engines.json — the temp written, its FileHandle synced (a file system with no sync said once), its close judged, then renamed; off the loop, serialized; a failed write leaves the old record and is said", "create > writeRecordSynced"],
  ["src/server/grants-migration.js", "unsynced", "not-production", "the hosts.json reshape with no live HostManager handed (a suite); the hub hands one: hosts.reshapeStore, on the store writer", "migrate"],
  ["src/server/home-rename.js", "synced", "self-synced", "B-574d (lane nl-migrations): the HOME move's tries beside its marker, and (follow 3, 主开发 r5068) the HOME marker itself — the temp written, synced (a sync or close that fails fails the write; a file system with no sync is said), then renamed, off the boot's synchronous road; the recorded-path rewrite goes through src/fd-close.js renameSynced (no rename here)", "replaceSyncedAsync"],
  ["src/server/integration-store.js", "move", "move", "", "create > load"],
  ["src/server/job-secrets-door.js", "move", "move", "", "create > setAside"],
  ["src/server/local-index.js", "unsynced", "derived", "the person CLI's index and copy, written again from the hub's state", "write", "write", "stop", "installPersonCli"],
  ["src/server/migrations.js", "move", "move", "", "create > run"],
  ["src/server/plugin-install.js", "move", "move", "", "moveDir"],
  ["src/server/published-pages.js", "synced", "self-synced", "a page's published content — an agent's, or since r5680 the person's own Publish (its file copied into the temp, never in place): written, synced and renamed through the thread pool (never the hub's loop), a failed copy or sync a failed publish said by name — ONE landing for both roads, the page's own temp and mode, bounded (B-ddf3 unit 3, lane bl-vault, r4361 / r5680 / r5760)", "create > landNow"],
  ["src/server/published-pages.js", "synced", "self-synced", "a page's content ADOPTED by the row of its source that appeared while it was written (a lift's new read of the list; both roads in one order since r5680): the file just written and SYNCED renamed onto that row's file — one source, one page (line 1044's cure, lane bl-vault, r4634)", "create > landNow"],
  ["src/server/queued-wakes.js", "move", "move", "", "create"],
  ["src/server/rewind-keep-worker.js", "synced", "self-synced", "the kept copy (row B-437e): its press's manifest, a person's file put back from its kept copy, and the conversation's kept lines (U3) — the temp synced before the rename; a sync that fails fails the act", "seal", "putOne", "writeLines"],
  ["src/signin-witness-worker.js", "synced", "self-synced", "B-dc3f (1) H1 (主开发 r3030 (a)): the network home's sign-in witness copy — a temp opened wx 0600, written, SYNCED, renamed over the copy; a sync that fails fails the write (the temp removed, the failure said once by the hub)", "netWrite"],
  ["src/server/spend-guard.js", "unsynced", "aside", "a stale lock set aside", "create > takeLock"],
  ["src/server/sync-fs-witness-worker.js", "unsynced", "derived", "a CPU capture (data/cpu-profiles/*.cpuprofile, the newest kept): a DIAGNOSTIC — the hub lists the folder by NAME only and hands a file's bytes to the owner's download as they are; a torn one is never parsed and nothing is held as damaged (B-574d, 主开发 r4761: no sync on any road; ④ shows its reader)", "finishCapture"],
  ["src/server/usage-pool-engine.js", "synced", "self-synced", "", "create > persistResetCreditTries"],   // r3154 (4): the reset-credit attempts' copy is written synced (flush) before the link or the rename
  ["src/server/usage-pool-engine.js", "move", "move", "", "create > applyResetCreditTriesRead"],
  ["src/server/usage-pool-engine.js", "move", "move", "", "create > asideTornTriesAsync"],
  ["src/server/usage-pool-engine.js", "move", "move", "", "create > retireSplitNames"],   // B-87fd identity unit 4: a split name's anchors file archived beside itself (r3022 (1))
  ["src/server/provider-spawn.js", "unsynced", "derived", "a spawn plan's file (B-d578 P1-a: OpenCode's one config under the provider's home), written again from its plan at every spawn", "writePlanFile"],
  ["src/server/vault-engine.js", "synced", "self-synced-best-effort", "", "writeAtomic"],
  ["src/server/vault-files.js", "synced", "self-synced-best-effort", "", "create > write"],   // lane lg-vault-file (B-0830): a sealed FILE written to a temp, fh.sync best effort, renamed in place
  ["src/server/vault-run-door.js", "synced", "self-synced-best-effort", "", "writeJsonAtomic"],
  ["src/server/vault-run-door.js", "synced", "self-synced", "the run store's torn bytes kept aside (主开发 r3040 (a), the family's way): written whole under a .part- name, synced (a sync that fails fails the keep — the store stays held), then named", "create > keepTornAside"],
  ["src/server/vault-totp.js", "synced", "self-synced-best-effort", "", "writeJsonAtomic"],
  ["src/server/vault-use-grants.js", "unsynced", "ruled-sync", "the use marks' generation, written only after the grants write landed: the anti-replay order across two files (主开发 r3455)", "writeJsonAtomic"],
  ["src/mounts.js", "synced", "self-synced", "the hub's own rclone at the pin (主开发 r10320): fetched into a fresh folder beside data/bin/rclone, its zip checked against the vendor's digest, unpacked there, ITS DATA synced (that file only), then moved in by one rename — a running daemon keeps its image, a start never meets a missing or half-written program; a failed fetch, check, unpack or sync moves nothing r10398: the install's work moved into _installRcloneWork (installRclone owns the row's line around it)", "MountManager._installRcloneWork"],
  ["src/mounts.js", "synced", "synced-in-place", "a wedged mount's evidence file (data/mount-logs/<id>.evidence, B-edbe): its own write OFF the loop on the promises road, the temp synced before the rename, mode 0600", "MountManager._evidenceWrite"],
  ["src/server/writes-lost.js", "synced", "synced-in-place", "the lost writes' record (data/writes-lost.json): its own write OFF the loop since B-574d (主开发 r4761) — its temp synced before the rename on the promises road; only the exit's write is synchronous, through the door (src/fd-close.js renameSynced), once a process", "writeAtomicAsync"],
  ["src/server/writes-lost.js", "move", "move", "", "create > load"],
  ["src/store-hold.js", "synced", "self-synced", "THE DIRECT WRITE DOOR of every store a hold keeps (主开发 r5179 / r5185): its temp SYNCED before the rename, a sync that fails a failed write (the hub's one set of «no sync on this file system» codes said once) — a store's first exclusive create, the ladder's retry and a start read's own rewrite (the settings' saves are the store writer's since B-574d, 主开发 r18248, and with them the one unsynced road of r5185, a machine caller's config call, is gone). A FAILURE EPISODE (S1): a hold with onUnsaved sends each NEXT change down this door while its ladder owes a refused write (layouts.json missing and its exclusive create refused) — each autosave then pays a sync, bounded to an episode where the storage already refuses (the release wrote there too)", "create > write", "create > write"],
  ["src/store-hold.js", "move", "move", "a DAMAGED copy set aside under its dated name, its bytes untouched: setAside, and its off-the-loop twin setAsideAsync (line 349, B-f276 1c — r1143 (3): the rename through fs.promises, a person's press)", "create > setAside", "create > setAsideAsync"],
  ["src/store-read-hold.js", "move", "move", "landFirst: the synchronous writers' first landing (lane lg-store-writes, the first landing, 主开发 r3616 line 3 / r3691): the caller's SYNCED temp put in place — by a hard link the first time after a «not there» start (a file that appeared is never written over: held «appeared»), else by rename; a temp that stays a second name of the file is removed, else set aside", "create > landFirst", "create > landFirst", "create > landFirst"],
  ["src/store-writer-worker.js", "move", "move", "a ring's rotation (the live log to .1; each append was synced)", "writeJob"],
  ["src/store-writer-worker.js", "synced", "writer", "the store writer's thread: every store the writer holds (a whole write in pieces too: pieceJob)", "writeJob", "pieceJob"],
  ["src/store-writer-worker.js", "synced", "writer", "the store writer's thread: the REWRITE of an append store from its own bytes (row B-360d — the OTel stash's trim), synced, then renamed over the file", "rewriteJob"],
  ["src/task-groups.js", "move", "move", "", "TaskGroupManager._mirrorIo > rename"],
  ["src/task-groups.js", "unsynced", "derived", "a Task Group's mirror file, written again from the group's state", "TaskGroupManager._runMirror"],
  ["src/task-groups.js", "synced", "self-synced", "an export the person asked for: written, synced and renamed through the thread pool (never the hub's loop), a failed sync a failed export said by name (B-ddf3 unit 3, lane bl-vault, r4361)", "TaskGroupManager.exportToFile"],
  ["src/transcript-rescue-worker.js", "synced", "self-synced", "a conversation transcript's backup before its rescue: copied to its staged name, synced, then its name (link, else this rename on a disk with no hard links) — on the rescue's own worker (r10125)", "backup"],
  ["src/transcript-rescue-worker.js", "synced", "self-synced", "a conversation transcript rescued in place: the rewritten transcript synced, then renamed over it, its backup synced before (B-ddf3 unit 1) — on the rescue's own worker (r10125)", "swap"],
  ["src/usage-cache-write.js", "unsynced", "cache", "a cache, re-caught passively; two writers; no sync by rule (主开发 r5075 (A))", "atomicWrite"],
  ["src/usage-cache-write.js", "move", "aside", "r3200: the person's set-aside of an account's reading file that cannot be read — the old file renamed beside itself, and put back if the new one cannot be put in place; r5075 (B): the stub that starts again, made and synced beside it through the device's door (src/agentd/durable-file.js writeDurable), moved into its place", "setAsideReading", "setAsideReading", "setAsideReading"],
  ["src/usage-hold-road.js", "move", "move", "", "UsageHoldRoad._setAsideFile"],
  ["src/usage-ledger-dedup.js", "move", "move", "", "appendFile"],
  ["src/usage-ledger-dedup.js", "synced", "self-synced", "", "dedupSteps"],
  ["src/user-todos.js", "move", "move", "", "UserTodoManager._setAside", "UserTodoManager._setAsideOff"],
  ["src/webdav.js", "synced", "self-synced", "a DAV upload (PUT): its temp synced once at its end through the thread pool before the rename, a failed sync a 500 whose body names it — its landing its own function, so the MOVE verb's rename stays a move (B-ddf3 unit 3, lane bl-vault, r4361)", "landUpload"],
  ["src/webdav.js", "synced", "self-synced", "the folder links' last-used mark (B-574d, lane lg-store-writes, 主开发 r6559): its own temp written and SYNCED off the loop through fs.promises, then renamed on the loop only if no save landed meanwhile", "MountTokens._saveMark"],
  ["src/webdav.js", "move", "move", "", "registerWebdav > route:USE /dav", "registerWebdav > route:USE /dav", "keepHere", "keepHere > back"]
];
const OWED_MAX = 0;   // B-574d «the spend ledger» (lane lg-store-writes, 主开发 r15568): −1 — data/spend-budget.json and its marker are the store writer's (its folder synced after the rename, its keeper named); the family «spend» (row B-ef83's own synchronous writer) retired with it.  // B-574d (lane lg-store-writes, 主开发 r15056): −1 — src/server/stash-handover.js's own unsynced temp + rename gone: the memory of delivered hand-overs through the store writer (family «anchor» retired with it).  // B-574d «browser-trace» (lane lg-store-writes, 主开发 r14078): −2 — src/server/browser-trace.js's ledger of the browsers set aside and its index's sweep rewrite through the store writer.  // B-574d unit two's train form (lane bl-jobs, 主开发 r10514 / r10678) meets unit one: writeJsonAtomic's body gone — its last caller (stop.json) moved to the store writer in unit one: −1 (its unsynced temp + rename).  主开发 r9287 (B-574d's jobs slice, unit 1, lane bl-jobs): −1 — the notices' spill's own unsynced temp + rename in a clear gone: its rewrite is the store writer's (read off the loop, handed whole). Lane lg-store-writes (B-574d U4, 主开发 r8948): −1 — msg-retry.json's own unsynced write gone: the park is the store writer's store (the order between the delivery files rides the writer's landing). Lane lg-store-writes (B-574d U3b, 主开发 r7856 / r7888): −2 — msg-stash.json's two in-place writes (the start's release, the list's own write) gone: the list is the store writer's on every road (its unsynced anchor row gone).  row B-f37d A1 (lane lg-providers, 主开发 r6677): −1 — the channels store's own writeJsonAtomic through the synced door (fd-close renameSynced).  lane lg-store-writes (B-574d, 主开发 r6872): −2 — the Task Group archive's two writes (a clear of an archived row, an import's months) by the synced replace in place (their unsynced store row gone).  lane lg-store-writes (B-574d, 主开发 r6516): −1 — a conversation's first record (src/server/session-stdout.js writeSessionMeta) by the synced replace (its unsynced store row gone).  lane lg-store-writes (B-574d, 主开发 r5680; moved onto 2.369.426 at r6516): −3 — mount-tokens.json, published-pages.json and tls/state.json by the synced replace (their unsynced store rows gone).  B-93e7's LAST site (lane bl-machines-b, 主开发 r5680): −1 — the desktop apps' store on a paired machine (src/desktop-serve.js writeJsonAtomic, by writeAtCall) through the device's one door; the family «device» (owed) gone with its one row.  B-574d (lane nl-journals, 主开发 r5680): −6 — src/channel-store.js's six replaces through the tree's synced doors (the message log's rewrite, retention trim and older-history prepend and the side log's trim: renameSynced, synchronous — the log's appends are synchronous, ONE road keeps its order; a picture's and an attachment's bytes and records: renameSyncedAsync, off the loop); writeJsonAtomic STAYS owed: the module's exported writer, eight other hub modules' stores written through it (each its own unit: syncing it here would put a sync on the loop for all of them, unjudged).  lane lg-store-writes (row B-9a24's record unit, 主开发 r4350 / r4784; B-574d): −1 — auto-resume.json onto the store writer (its unsynced store row gone).  B-574d auto-cli (lane lg-text-legs-3, 主开发 r4732): −1 — auto-cli-state.json is the store writer's, its spawn waiting on the stamp's landing.  B-574d «cli-catalogs» (lane lg-text-legs-3, 主开发 r4726): −3 — cli-model-catalog.json, cli-models.json, cli-registration.json are the store writer's (synced on its thread).  B-574d slice «paired-machines-hub-records» (lane nl-paired, 主开发 r4752) 4/4: 88 → 87 — the paired machines' last-known sessions (src/hosts.js _persistDiscovery, data/remote-sessions-cache.json) go through the store writer (synced on its thread; its unsynced row gone).  B-574d slice «paired-machines-hub-records» (lane nl-paired, 主开发 r4752) 3/4: 89 → 88 — this hub's own key before the vault (src/server/host-tokens.js writeIdentity) renews by the secret family's replace (src/secret-file.js replaceShredding) and its first mint's temp is synced before its link (its unsynced row gone).  B-574d slice «paired-machines-hub-records» (lane nl-paired, 主开发 r4752) 2/4: 90 → 89 — the ssh host-key pin files (src/host-keys.js writePinFile) are a synced replace through src/fd-close.js renameSynced (its unsynced row gone).  B-574d slice «paired-machines-hub-records» (lane nl-paired, 主开发 r4752) 1/4: 91 → 90 — the local upgrade proof (src/agentd/client.js _writeLocalProof) is a synced replace through src/fd-close.js renameSynced (its unsynced row gone).  B-574d «usage-readings» (lane lg-group-parents, 主开发 r5075 (B)): 107 → 106 — the person's set-aside of a reading (usage-cache-write setAsideReading) makes its stub through the device's door (writeDurable, synced): its owed row gone, the stub's move into place a third site of its aside row.  (picked for the read: 112 − 5 by f3bac60d3's own move) (picked for the read: 128 − 16 by d13063550's own move) B-93e7's ONE remaining site named OWED under the family «device» (lane bl-machines-b, 主开发 r5346 — the train 2.369.422's first candidate: lane hub-loop-stalls' row for src/desktop-serve.js writeJsonAtomic met lines 2209 / 2150's device family that admitted synced only): 58 STAYS — no cure is claimed, the ratchet neither rises nor falls.  B-574d «doors-small-state» (lane nl-mounts, 主开发 r4867 / r4874): −3 (52 → 49 on the train's first candidate 4d78a1334, with «mounts-and-forwards»; 132 → 129 at its first base) — three doors' small records: agent-door.json and vnc.json go through the store writer (synced, off the loop), tailnet-door.json takes a SYNCED replace through src/fd-close.js renameSynced: their three unsynced rows gone.  B-574d «mounts-and-forwards» (lane nl-mounts, 主开发 r4751 / r4796): −6 (58 → 52 on the train's first candidate 4d78a1334; 132 → 126 at its first base) — six sites of five hub stores: three go through the store writer (mounts.json, machine-mounts.json's save, port-forwards.json — saved at a cadence by no person, r4796), three take a SYNCED replace through src/fd-close.js renameSynced (machine-mounts.json's one-time ingest, plugins.json, instance-url.json): their five unsynced rows gone.  B-574d «channels-small-stores» (lane nl-journals, r4939): 121 → 120 — the outbox attachment folder named «guarded» (the send's hash).  B-574d «channels-small-stores» (lane nl-journals, r4939): 122 → 121 — the webhook poll queue (src/channels/webhook.js queueAppend) through the store writer.  B-574d «channels-small-stores» (lane nl-journals, r4939): 123 → 122 — the Gmail cursor (src/gmail-sync.js _saveState) through the store writer.  B-574d «channels-small-stores» (lane nl-journals, r4939): 124 → 123 — the API proposals (src/server/channel-api.js save) through the store writer.  B-574d «channels-small-stores» (lane nl-journals, r4939): 125 → 124 — the attention judge's labeled examples (src/server/channels-attention.js save) through the store writer.  B-574d slice «channels-small-stores» (lane nl-journals, 主开发 r4939): 126 → 125 — the API cards' state (src/server/channel-api-cards.js save) through the store writer.  B-574d «usage-readings» (lane lg-group-parents, 主开发 r5075 (A)): 129 → 128 — the readings' own write (usage-cache-write atomicWrite) is a CACHE by ruling (re-caught passively, two writers, no sync by rule): named, no longer owed.  B-574d «usage-readings» (lane lg-group-parents, 主开发 r5072 / r5075 (C)): 131 → 129 — the usage hold road's set file is a synced replace off the loop through the door's asynchronous twin (src/fd-close.js renameSyncedAsync): its two owed scopes, _setAsideLive and _dropCompact, gone.  B-574d «usage-readings» (lane lg-group-parents, 主开发 r5072): 132 → 131 — the slot ledger's trim goes through the door (src/fd-close.js renameSynced; its cut half synced in the archive first): its unsynced site gone.  B-0248 unit 2 (lane bl-loop-b, 主开发 r4232; formed again on 7f83d9203 by r4472): 133 → 132 — browser-kept.json is the store writer's (synced on its thread; its unsynced row gone).  lane lg-recovery (主开发 r3321): 141 → 140 — the synced stores' flush (src/sync-store.js SyncStore.flush, an unsynced temp + rename) goes through the store writer (synced, off the loop): its row dropped. lane lg-store-writes (B-574d unit 1 (a), 主开发 r3455 / r3486): 141 → 136 on the train (146 → 141 at its base) — accounts.json onto the store writer (its row gone), the grants store and the use marks named «ruled-sync» (r3455), the voice suites' token helper and the grants migration's no-manager road named «not-production» (4 rows restated). Before: B-0248 unit 5 (lane bl-loop-b, 主开发 r4147): 141 → 139 — login-expiry.json and sysinfo-history.json are the store writer's (synced on its thread; their unsynced rows gone).  B-0248 unit 3 (lane bl-loop-b, r3320 / r3651): 143 → 142 — desktop-apps-hosts.json is the store writer's (synced on its thread; the keeper's unsynced row gone).  B-ddf3 unit 2 line 2 (lane bl-scratch): 145 → 143 — a CLI's own settings file synced before its rename / link (the shipped helper's commitWrite, commitCreate). Before: lane lg-vault-env (r3002 (d)): the grant ends' set-aside rename is gone into the store-read hold (its row dropped) — a «move» row, not an owed family: the owed count is not moved by it. B-0248 (lane bl-loop-b, r3320): 146 → 145 — the For-you list's write is the store writer's (synced).  lane bl-windows (r3154 (4)): 146 → 145 — the reset-credit attempts' save syncs its copy before the rename (self-synced). r3200 (lane login-request-card): 146 → 147 — the reading file's set-aside puts its new file in place by its own temp + rename (the writer's own family, B-574d). B-0248's next part (lane lg-vault-env, r2417): 146 → 145 — the decision journal's trim through the store writer (its temp + rename on the loop gone). Before: B-360d part 3 U2 (lane lg-group-parents): 147 → 146 — data/usage-cache.json through the store writer (writeUsageCache's own temp + rename gone). Before: the live-tip census cure (lane lg-store-writes, r1790): 147 stays, each step by name — −1 the layouts and settings (src/routes/persistence.js writeJsonAtomic: the store writer's since B-0248 step 2), +1 the layouts' owed mark (setup > writeMark: new, unsynced, B-574d owes it); the remover's count is the old site renamed (orphaned → countWrite). Before: row B-360d (lane hub-loop-stalls, its move onto the .416 root): 148 → 147 — the OTel stash's trim rename (otel-ingest's replayEnd) is the store writer's REWRITE job now (src/store-writer-worker.js rewriteJob: fsync'd, renamed on the writer's thread). B-ddf3 unit 1 (lane bl-scratch): 150 → 148 — the Gmail copy and the rescued transcript synced. The sites of the OWED families (store B-574d, device B-93e7, person B-ddf3, b0248 B-0248, spend B-ef83): may only fall: an EQUALITY with the census — a cure lowers it in its own commit; a rise above OWED_BASELINE is red unless RISES names it (the train423 union, int361, 主开发 r5508 / r5521: the lg-group-parents chain's count by arithmetic — the train's 43 before it less its own 11 sites: 32)
// THE RATCHET (round wl2wglpsq): OWED_MAX is an EQUALITY with the census (a cure lowers it in the cure's own commit). A commit
// could raise it and stay green here, so a rise above the KEPT baseline is red by name unless RISES names it with its row
const OWED_BASELINE = 150;   // kept at the census's acceptance (round wl2wglpsq's cure: 148 + the Gmail copy + the outbox folder)
const RISES = [];            // [n, row, why] — a named rise of the owed count (none)

// ── THE TWO REGIONS, JUDGED (row B-bcb8's first unit, lane bl-scratch, 主开发 r5170; counted by file since round wl2wglpsq) ──────
// (1) data/bin — every member rename on a file-system object of its tracked JavaScript tools (a bare call or an unknown object:
// red by name): [file, class READ, family, note, ...one scope per site], judged as src/'s rows are
const BIN_ROWS = [
  ["data/bin/acp-wrapper.js", "synced", "self-synced", "the helper's one-line fallback (the same bytes as src/fd-close.js renameSynced, one spelling: test-fd-close-census ⑥), taken only when the helper cannot be loaded: synced, a failed sync a failed write", "<module>"],
  ["data/bin/acp-wrapper.js", "move", "move", "the wrapper's log, rotated at 5 MB (appended, never written whole)", "log"],
  ["data/bin/agy-handover.js", "move", "move", "B-4373 slice 1a: a stopped Antigravity conversation's brain/<id> folder (and each sub-agent's) moved to another account's store on the same file system — an existing folder renamed, no bytes written in its scope (the database moves by link + unlink, not a rename)", "moveFrom"],
  ["data/bin/agy-wrapper.js", "synced", "self-synced", "the helper's one-line fallback (the same bytes as src/fd-close.js renameSynced, one spelling: test-fd-close-census ⑥), taken only when the helper cannot be loaded: synced, a failed sync a failed write", "<module>"],
  ["data/bin/agy-wrapper.js", "synced", "self-synced", "the account's settings.json with an allow rule added (B-bcb8 unit A): synced, a failed sync a failed write, the file as it was", "addAllowRule"],
  ["data/bin/agy-wrapper.js", "move", "move", "the wrapper's log, rotated at 5 MB (appended, never written whole)", "log"],
  ["data/bin/chat-wrapper.js", "synced", "self-synced", "the helper's one-line fallback (the same bytes as src/fd-close.js renameSynced, one spelling: test-fd-close-census ⑥), taken only when the helper cannot be loaded: synced, a failed sync a failed write", "<module>"],
  ["data/bin/chat-wrapper.js", "move", "move", "the wrapper's log, rotated at 5 MB (appended, never written whole)", "log"],
  ["data/bin/codex-chat-wrapper.js", "synced", "self-synced", "the helper's one-line fallback (the same bytes as src/fd-close.js renameSynced, one spelling: test-fd-close-census ⑥), taken only when the helper cannot be loaded: synced, a failed sync a failed write", "<module>"],
  ["data/bin/codex-chat-wrapper.js", "move", "move", "the wrapper's log, rotated at 5 MB (appended, never written whole)", "log"],
  ["data/bin/interactive-wrapper.js", "move", "move", "the wrapper's log, rotated at 5 MB (appended, never written whole)", "log"],
  ["data/bin/job-wrapper.js", "synced", "self-synced", "the helper's one-line fallback (the same bytes as src/fd-close.js renameSynced, one spelling: test-fd-close-census ⑥), taken only when the helper cannot be loaded: synced, a failed sync a failed write", "<module>"],
  ["data/bin/job-wrapper.js", "move", "move", "the job's log, rotated at its cap (one generation kept, its descriptor closed first)", "writeLog"],
  ["data/bin/job-wrapper.js", "unsynced", "sample", "pressure.json: the job's memory pressure, written again every sample while it is over half its bound", "startSampler"],
  ["data/bin/job-wrapper.js", "unsynced", "live-record", "主开发 r12417 R8 (lane bl-jobs): the wrapper's own STOPPING word in the engine's MEMORY place (handed in its spec) — a record of a LIVE run only, read by the engine's act at its bound; a power loss empties the memory place with the run", "stoppingInMemory"],
  ["data/bin/pty-wrapper.js", "move", "move", "the wrapper's log, rotated at 5 MB (appended, never written whole)", "log"],
  ["data/bin/vibespace-browser", "unsynced", "derived", "the sanctioned browser configuration, named by the digest of its bytes, written again whenever the file under that name differs", "composeConfig"],
  ["data/bin/vibespace-channels", "synced", "self-synced", "an attachment fetched (its declared size checked) into the attachment cache, or with --out to a path the agent names: its handle synced once before its close (B-bcb8 unit D), a failed sync a failed fetch — nothing kept; B-3774 (b), lane lg-providers: + the api verb's --stream, a kept api file fetched the same way (its declared size checked, a .part beside --out, synced once before its close, renamed)", "<module>", "<module>"],
  ["data/bin/vibespace-claude-subscription-login.mjs", "synced", "self-synced", "the isolated OAuth credential file of a subscription login: synced, a failed write said by name (credential-write), its temp removed", "atomicWritePrivate"],
  ["data/bin/vibespace-design", "synced", "self-synced", "a file of the person's design folder: its exclusive temp ('wx', never through a link) synced before its close and rename (B-bcb8 unit D), a failed sync a failed write, the file as it was", "writeInside"],
  ["data/bin/vibespace-hook-register.mjs", "synced", "self-synced", "a CLI's own settings file with VibeSpace's hooks (B-ddf3): synced, a failed sync a failed write said by name", "commitWrite", "commitCreate"],
  ["data/bin/vibespace-opencode-op", "synced", "self-synced", "the door's one-line fallback (src/fd-close.js renameSynced's words, in lane nl-journals' door spelling), taken when no copy of the helper is beside the tool: synced, a failed sync a failed write — the serve's record (~/.vibespace/opencode-serve.json) goes through the door (B-bcb8 unit D)", "<module>"],
  ["data/bin/vibespace-usage", "unsynced", "cache", "the account's usage reading (data/usage-cache/<key>.json, its windows with what it carries forward: other producers' limits, spend, the tombstones): the same file src/usage-cache-write.js writes — the second of the cache's two writers, no sync by rule (主开发 r5075 (A), re-classed r15038); a torn one is held unread by the hub, the account's automatic turns wait and the person is told (on a paired machine the same tool writes that machine's own cache)", "writeUsage"],
  ["data/bin/vibespace-usage", "synced", "self-synced", "the door's one-line fallback (src/fd-close.js renameSynced's words, in lane nl-journals' door spelling), taken when no copy of the helper is beside the tool: synced, a failed sync a failed write — the slot state's CHANGES go through the door (B-bcb8 unit D)", "renameSyncedInline"],
  ["data/bin/vibespace-usage", "unsynced", "refresh", "the statusline's slot state REFRESHED unchanged (its key, its percents and its counting windows as they were; a not-started window's sliding reset is no change): only its time moves, the prune's last-seen", "writeSlotState"],
  ["data/bin/vibespace-usage", "unsynced", "cache", "B-168d: when each window a conversation shows was HEARD (.heard-<conversation>, its last four figures): written at a new figure and else at most once in eight seconds, so no sync; a torn or lost one reads as none: the next render is a first sight, a reading only where the program says when it last asked", "keepHeard"],
  ["data/bin/vibespace-usage", "unsynced", "derived", "the model ids the statusline has seen (at most 50, for the model menu): a torn list starts again, each id learned again when it is used", "learnModel"],
  ["data/bin/vibespace-usage-scan", "unsynced", "derived", "the usage scan's cursor on a machine, written after its events are flushed: a torn one reads as none, and the next harvest sends from the start again, which the hub's dedup by event id absorbs", "<module>"],
];
// (2) shell — every `mv` a src/ file hands a child: [file, class, family, note, ...one «scope | its words» per site] (its words:
// the command from the `mv` on — a template's ${…} as written, a program's argv by its source — white space folded, its first
// MV_WORDS characters). ITS SYNC IS READ BY TEXT POSITION, as src/'s classifier reads a sync call: a `sync` command word anywhere
// BEFORE it in its command — its own string, the pieces before it in a + chain, the ONE step before it in an array of steps (a
// module const by its text), the command a template named by a const is interpolated into — reads «synced». A «synced» row takes
// only a synced site, an «unsynced» row only an unsynced one, a «move» row either (no bytes are written before a move). So a sync
// put in front of an unchanged `mv` — one sync for several too — is red on ITS row, and so is a sync taken away. ITS LIMITS, said:
// the word is not tied to the file (a sync of another file, or the word in an echo, reads too); a sync in a helper the command
// calls, or two steps before it in an array, is not seen; a sync put in front of the first of several unsynced `mv` reads for the
// later ones too — red on their rows, never silent: their curing unit judges them
const SHELL_ROWS = [
  ["src/routes/files.js", "move", "move", "row B-420a follow (主开发 r9366 (2)): a MOVE on ONE ssh machine whose source and the name's folder are ON ONE DISK (the release's ssh move of a file, one mv -f / mv -n under the bound, is gone) — one rename, as the release's: a new name by mv -n, a Replace of a file by mv -f after its folder look; no bytes written", "stagedCopyScript | mv -f -- \"$F\" \"$T\" || exit 1", "stagedCopyScript | mv -n -- \"$F\" \"$T\"; then :; else { [ -e "],
  ["src/routes/files.js", "move", "move", "row B-420a (lane bl-scratch, 主开发 r9362 (b) / r9363): a copy to a NEW name on ONE ssh machine (stagedCopyScript) — its stage's DATA synced there in a step before (sync_file of a file, sync_tree of a folder), then the stage takes its name by ONE rename where none stands (a folder; a file by ln first, this mv only where the disk makes no hard link; a link at the top, made under the partial name, by this one rename); no bytes written by it", "stagedCopyScript | mv -- \"$S\" \"$T\" || exit 1; b=${S##*/}", "stagedCopyScript | mv -- \"$S\" \"$T\" || exit 1", "stagedCopyScript | mv -- \"$S\" \"$T\" || exit 1; b=${S##*/}"],
  ["src/routes/files.js", "move", "move", "row B-420a: a folder made at the name in the last instant took the stage INSIDE it (ln and mv put a file into a folder): the paste's own stage moved back out to its partial name, then removed by its trap; no bytes written", "stagedCopyScript | mv -- \"$T/$b\" \"$S\" 2>/dev/null || rm -rf", "stagedCopyScript | mv -- \"$T/$b\" \"$S\" 2>/dev/null || rm -f ", "stagedCopyScript | mv -- \"$T/$b\" \"$S\" 2>/dev/null || rm -f ", "stagedCopyScript | mv -- \"$T/$b\" \"$S\" 2>/dev/null || rm -f "],
  ["src/routes/files.js", "move", "move", "row B-420a (主开发 r9366 (1)): a REPLACE of ONE FILE on ONE ssh machine (stagedCopyScript's Replace form; the release's cp -p into a partial and its rename are gone) — its stage's DATA synced there in a step before (sync_file), then one mv -f onto the name (a folder there refused first; only a link naming a folder removed); no bytes written by it", "stagedCopyScript | mv -f -- \"$S\" \"$T\" || exit 1", "stagedCopyScript | mv -f -- \"$S\" \"$T\" || exit 1; b=${S##*/}"],
  ["src/routes/files.js", "move", "move", "B-e0df: the folder merge's file pass moves the stage's files into the standing folder — their bytes were landed by tar and synced (sync_tree of the stage) in the main command before the pass runs; no bytes are written in the pass", "folderMergeScript | mv -f -- \"$p\" \"$q\" || { printf \"%s\\n\" \"$"],
  ["src/app-manifest.js", "synced", "self-synced", "the app system's own records — the package list at a run's end, the base's dpkg status, an app's entries (.list, .desktop, .pin) — and a .deb renamed to its canonical name: each its FILE's DATA synced (sync_file: `sync -d`, never a sync of the machine) before its rename; a failed sync a failed write, said (the record from before stands; the .deb KEPT, indexed at a later run); a machine whose sync has no data-only form makes none, said once — B-bcb8 unit D", "<module> | mv -f \"$V/last-dpkg.list.tmp\" \"${LAST_LI", "<module> | mv -f \"$R/base/status.tmp\" \"$R/base/stat", "<module> | mv -f \"$R/entries/$ID.list.tmp\" \"$R/entr", "<module> | mv -f \"$R/entries/$ID.desktop.tmp\" \"$R/e", "<module> | mv -f \"$R/entries/$ID.pin.tmp\" \"$R/entri", "<module> | mv -f \"$f\" \"$D/$n\"; f=$D/$n; fi"],
  ["src/app-manifest.js", "synced", "self-synced", "a .deb's stanza: its OWN bytes synced (sync_file: that file's data) before its rename, a failed sync a failed write (the stanza from before stands) — B-bcb8 unit D", "<module> | mv -f \"$s.tmp\" \"$s\""],
  ["src/app-manifest.js", "unsynced", "derived", "the local repository's Packages, made again at every index", "<module> | mv -f \"$D/Packages.tmp\" \"$D/Packages\""],
  ["src/app-system.js", "synced", "self-synced", "a new root filesystem moved into place (create's rootfs.new; a rebase's rootfs.next): its FILE SYSTEM synced (sync_tree: `sync -f`) before the move, a failed sync refused by name (not-synced); a machine whose sync has no file-system form makes none, said — B-bcb8 unit D", "<module> | mv \"$S/rootfs.new\" \"$R\"", "<module> | mv \"$NX\" \"$R\"; say rebased \"$bad\"; say o"],
  ["src/app-system.js", "synced", "self-synced", "put(), the helper and the sudoers file: each installed beside its name, its FILE's DATA synced (sync_file: `sync -d`, never a sync of the machine — B-bcb8 unit D, 主开发 r5364), then moved; a failed sync refuses and removes the temp; one its file system does not do lands, said", "<module> | mv -fT \"./.$3.vs\" \"./$3\" ) || { r=$?; [ ", "<module> | mv -f \"$H.new\" \"$H\" || { rm -f \"$H.new\";", "<module> | mv -f \"$SD.new\" \"$SD\" || { rm -f \"$SD.ne"],
  ["src/app-system.js", "move", "move", "a whole app system swapped as a folder (a rebase's old one set aside, the rollback's three moves), and the rollback's words shown to the person", "<module> | mv \"$R\" \"$P\"; mv \"$NX\" \"$R\"; say rebased", "<module> | mv \"$R\" \"$S/rootfs.swap\"; fi", "<module> | mv \"$P\" \"$R\"; if [ -e \"$S/rootfs.swap\" ]", "<module> | mv \"$S/rootfs.swap\" \"$P\"; fi", "sysCommands | mv ~/.vibespace/sysroot/rootfs ~/.vibesp"],
  ["src/desktop-apps.js", "synced", "self-synced", "the xpra repository key: fetched, checked against its pin, its DATA synced by the step before it (XPRA_KEY_SYNC, B-bcb8 unit A; through sync_file since unit D, 主开发 r5364 — never a sync of the machine), then moved; a failed sync exits 3 and nothing changes; one its file system does not do lands, said", "xpraRepoSteps | mv -f /usr/share/keyrings/xpra.asc.new /"],
  ["src/codex-lock-home.js", "move", "move", "row B-449d: a Codex home's own folder of locks set aside, and put back under its name where a program holds a file in it (its files are empty; no bytes written)", "lockHomeFns | mv \"$vs_la\" \"$vs_ln\" 2>/dev/null; fi don", "lockHomeFns | mv \"$vs_ln\" \"$vs_la\" 2>/dev/null || { ec", "lockHomeFns | mv \"$vs_la\" \"$vs_ln\" 2>/dev/null; then [", "lockHomeFns | mv \"$vs_la\" \"$vs_ln\" 2>/dev/null; echo L"],
  ["src/hosts.js", "synced", "self-synced", "the device agent's install over ssh, the hub's own script: its sign-in value and its agentd.js, unpacked by tar, each take their names only after THAT FILE's data is synced there (sync_file: `sync -d`, never a sync of the machine); a failed sync moves nothing and is said by name (the sign-in value from before stands); a machine whose sync has no data-only form makes none, said — B-bcb8 slice 2 (主开发 r5972)", "installAgentdScript | mv -f \"$S/token\" \"$D/state/token\" && chm", "installAgentdScript | mv -f \"$S/agentd.js\" \"$D/$V/agentd.js\" &", "installAgentdScript | mv -f \"$S/agentd.js\" \"$D/$V/agentd.js\" &"],
  ["src/hosts.js", "move", "move", "a subscription's folder renamed on a machine (its files written before)", "HostManager.renameHostSubDir | mv \"$HOME/.vibespace/subs/${fromAcct}\" \""],
  ["src/device-unit-cure.js", "synced", "self-synced", "B-43ba road (i): a paired machine's systemd unit file, cured by the hub through the agent's command door — the cured text written beside with the old file's mode (cp -p), its DATA synced (sync_file: `sync -d`, never a sync of the machine), then renamed onto the name; a failed write or sync removes the temp, the file as it was", "cureLine | mv -f \"$T\" \"$F\"; then echo '${MARK} WRIT"],
  ["src/install-slot.js", "synced", "self-synced", "the install runner's exit record: its data synced (sync_file) before its rename, a failed sync leaves none (it reads as unrecorded) — B-bcb8 unit D", "<module> | mv -f \"$X.tmp\" \"$X\"; [ -z \"$w\" ] || rm -"],
  ["src/install-slot.js", "unsynced", "live-record", "the install runner's pid record: NOT synced (B-bcb8 unit D, the lane's second fresh read) — a failed write or move refuses the run by name", "<module> | mv -f \"$P.tmp\" \"$P\" || { rm -f \"$P.tmp\";"],
  ["src/mounts.js", "synced", "self-synced", "the rclone binary copied to a local cache under a NEW name: its data synced (sync_file: that file's data, never the machine's) before it takes the name every later start uses; a failed copy, sync or move moves nothing and removes its half-made file (the network path stands, tried again as a failed copy is); its three paths are the shell's positional words, never its text — B-bcb8 slice 2 (主开发 r5972, r6064)", "fastBinCopyScript | mv -- \"$2\" \"$3\" || { rm -f -- \"$2\"; exit"],
  ["src/mounts.js", "move", "move", "a mount point's folder moved aside (by mv, then by sudo mv)", "MountManager._ensureMountpointDir | mv mp dest", "MountManager._ensureMountpointDir | mv mp dest"],
  ["src/push-place.js", "unsynced", "live-record", "row B-b8a3 (lane bl-storage): a push mount's pass on its machine, read by the mount program while it runs; NOT synced: after a power cut the program is gone, and every mounting again writes a fresh pass there first", "<module> | mv -f \"$1/pass.new\" \"$1/pass\" && echo ke"],
  ["src/rclone-pin.js", "synced", "self-synced", "a paired machine's rclone at the pin (主开发 r10320): fetched into a fresh folder beside ~/.vibespace/bin/rclone, its digest checked, unpacked there (unzip, busybox or python3), its DATA synced (sync_file: that file's, never the machine's), then moved in by one rename; a mismatch exits 117 and moves nothing", "machineInstallScript | mv -f x/rclone \"${dst}\"; $B \"${dst}\" ver"],
  ["src/remote-fs.js", "synced", "self-synced", "B-3972 (ii-a)'s follow (r11787 F1): an ARCHIVE made of a selection on another machine — built as a TEMPORARY archive beside its destination (zip: the standing one copied in first, the names added in parts; tar: from a list the parts wrote, r11806 M1; on a tar that reads no list — busybox's — the names as tar's own arguments in ONE command, B-3972 r11915), its DATA synced there (sync_file, the ONE helper), then renamed onto the destination; a failed part removes the temporary file, the destination as it was", "RemoteFs.makeArchive | mv -f \"$t\" \"$d\"", "RemoteFs.makeArchive > oneCommand | mv -f \"$t\" \"$d\""],
  ["src/remote-fs.js", "move", "move", "a person's file renamed or moved on another machine (mv -n: no bytes written)", "RemoteFs.rename | mv -n \"$a\" \"$b\"", "RemoteFs.move | mv -n \"$a\" \"$b\""],   // B-3972 (ii-a): the names ride as the script's arguments
  ["src/remote-shell.js", "synced", "self-synced", "a person's file SAVED on another machine (the editor's save over ssh, saveScriptOf — the one builder's fixed script, its values encoded arguments since B-3972 unit 2 — the ONE save command, beside the prelude): the bytes into a CLOSED temp on that machine first, counted there; for a new or plain file (regular, ours, writable, one link, no mark, no xattr, never under a BusyBox ls) its DATA synced (sync_file), its mode put back, its group kept, the file checked unchanged, renamed; every other case copied INTO the file there from the counted temp (its inode, links, label and owner stand); a temp that cannot take the bytes, or a copy that runs out: the bytes sent ONCE more by the direct write; no temp at all: the release's direct write, its data synced where it can be read, said once a machine — B-bcb8's save unit (主开发 r5816 / r5824 / r5900)", "saveScriptOf | mv -f -- \"$t\" \"$f\"; then echo VS-SAVE-SA"],
  ["src/routes/files.js", "synced", "self-synced", "a person's file or folder copied to another machine: the file's partial its DATA synced on THAT machine (sync_file: `sync -d`), a tree its file system (sync_tree: `sync -f`), before its name — the ONE pair of src/install-slot.js, asked only where uname says Linux (a BSD sync ignores its arguments), elsewhere no sync, said; a failed sync is a failed copy (the old file kept, no partial left) — B-bcb8 slice 1 (unit C)", "folderMergeScript | mv -- \"$S/$B\" \"$T\" || exit 1; if [ \"$(in", "crossHostTransfer | mv -- \"$g/$b\" \"$t\" || { rm -rf -- \"$g\"; ", "crossHostTransfer | mv -f -- \"$p\" \"$t\"; } || { rm -f -- \"$p\""],
  ["src/server/design-engine.js", "synced", "self-synced", "a person's design file written on another machine: base64 into a temp, its DATA synced there (sync_file, the ONE helper; Linux only, else no sync, said), then mv; a failed sync is @@FAIL (the user.json from before stands) — B-bcb8 slice 1 (unit C)", "remoteUserWriteScript | mv -f -- \"$t\" ${M.USER_FILE}; then print"],
  ["src/spawn/dial-hold.js", "move", "move", "row B-fb3d: a held terminal's own mark folder on its paired machine taken away in ONE act (never half a mark: a program that starts looks for it), then removed; no bytes written", "<module> | mv \"$M\" \"$M.gone.$$\"; then rm -rf \"$M.go"],
  ["src/spawn/dial-hold.js", "unsynced", "live-record", "row B-fb3d: the held program's own number and birth, written by that program as it starts and read only while it runs or to tell that it is over: after a power cut the program is gone, its boot id is another one, and a torn or empty record proves nothing (nothing is signalled)", "<module> | mv \"$M/p.new\" \"$M/p\" ) 2>/dev/null [ -d "],
  ["src/spawn/dial-hold.js", "unsynced", "live-record", "row B-fb3d (主开发 r15737): a window's client on its paired machine, its number and birth, its shell's and its agent's — read only to end what a gone agent left: after a power cut every one of them is gone (another boot id), and a torn or empty record proves nothing (nothing is signalled)", "<module> | mv \"$M/new.$CP\" \"$WF\" ) 2>/dev/null [ -z"],
  ["src/spawn/ssh.js", "unsynced", "derived", "the editor's command-line tool moved out of the tool bundle just unpacked (the bundle is shipped again at every remote start)", "sshLadder > remoteAgentSetup | mv -f \"$HOME/.vibespace/bin/code\" \"$HOME"],
];
// THE REGIONS' OWED SITES: an EQUALITY like OWED_MAX and kept beside it (a src/ cure lowers OWED_MAX, a region's cure this one);
// a rise above the kept baseline is red by name unless REGION_RISES names it with its row
const REGION_OWED_MAX = 0;   // B-574d (lane lg-store-writes, 主开发 r15038): 1 → 0 — the usage tool's writeUsage judged «cache», as its twin (r5075 (A)); the family «store» retired with it.  Before: B-bcb8 slice 1 (lane bl-scratch, 主开发 r5680): 11 → 7 — a person's copies on other machines are synced there: the files route's three (a file, a staged folder, a folder over one that stands) and a design's user.json. Before: B-bcb8 slice 3 (lane bl-scratch, 主开发 r5680): 11 → 9 — the agy wrapper's conversation mode and its pictures' link through the wrapper's door (renameSynced), as its meta sidecar (5 with slice 1's line beside it: 11 − 4 − 2, the integrator's arithmetic at the union). Before: B-bcb8 slice 2 (lane lg-remote-hardening, 主开发 r5972): 11 → 7 — the device agent's install over ssh (its sign-in value and its program, three moves) and the mount program's cached copy (one) are synced, each through sync_file.  B-bcb8 unit D, group one (lane bl-scratch, 主开发 r5214): 25 → 21 — the channels, design and OpenCode tools' writes and the statusline's slot state are synced (the slot state when what it holds changes); B-bcb8 unit D, group two (lane bl-scratch, 主开发 r5214): 25 → 15 — the app manifest's six, the app system's two trees and the install slot's two records are synced in their own strings — the union (int361, 主开发 r5521): 25 − 4 − 10 = 11
const REGION_OWED_BASELINE = 25;   // kept at the regions' judging (B-bcb8's first unit)
const REGION_RISES = [];           // [n, row, why] — a named rise of the regions' owed count (none)

const AC = require(path.join(REPO, 'node_modules/acorn'));
const NAMES = /\brename(?:Sync)?\s*\(/;
const sitesOfTree = (repo) => {
  const all = { sites: [], skipped: [], unknown: [] };
  for (const rel of trackedFiles(repo, 'src', 'server.js').filter((f) => /\.(?:c|m)?js$/.test(f))) {
    const src = fs.readFileSync(path.join(repo, rel), 'utf8');
    if (!NAMES.test(src)) continue;
    const r = renameSites(rel, src, AC);
    for (const k of Object.keys(all)) all[k].push(...r[k]);
  }
  return all;
};
const all = sitesOfTree(REPO);
const say = (s) => `${s.file}:${s.line} ${s.scope} (${s.cls}) ${s.from} → ${s.to}`;
console.log(`① every file-system rename of src/ and server.js: ${all.sites.length} sites in ${new Set(all.sites.map((s) => s.file)).size} files (${['synced', 'unsynced', 'move'].map((c) => `${all.sites.filter((s) => s.cls === c).length} ${c}`).join(', ')}); ${all.skipped.length} renames of other objects`);
ok(all.unknown.length === 0, 'every rename is on a judged object (the file system, NOT_FS by name, or a bare call judged by its scope)', all.unknown);
{
  const seenBare = new Map(); for (const x of all.skipped.filter((k) => k.obj === '(a bare name)')) seenBare.set(bareKey(x.file, x.scope), (seenBare.get(bareKey(x.file, x.scope)) || 0) + 1);
  const offBare = BARE_NOT_FS.filter((r) => (seenBare.get(bareKey(r[0], r[1])) || 0) !== r[2]);
  ok(offBare.length === 0, `every judged bare call's scope holds its stated count (${BARE_NOT_FS.map((r) => `${r[0]} ${r[1]} ×${r[2]}`).join(' · ')})`, offBare.map((r) => ({ row: r, seen: seenBare.get(bareKey(r[0], r[1])) || 0 })));
}
const J = judge(all.sites, ROWS);
for (const s of J.noRow) console.error(`  ✗ NO ROW (a new rename: give it its family): ${say(s)}`);
for (const s of J.extra) console.error(`  ✗ ONE MORE SITE than its row says: ${say(s)}`);
for (const g of J.gone) console.error(`  ✗ GONE (drop it from its row; a cure lowers OWED_MAX): ${g.file} ${g.scope} (${g.cls}, ${g.family}) ×${g.missing}`);
for (const s of J.badFamily) console.error(`  ✗ ITS FAMILY «${s.family}» DOES NOT ADMIT ${s.cls}: ${say(s)}`);
ok(J.noRow.length === 0 && J.extra.length === 0 && J.gone.length === 0, `every rename site has its row, and every row its sites (${J.noRow.length} new, ${J.extra.length} more, ${J.gone.length} gone)`);
ok(J.badFamily.length === 0, 'every site\'s class is one its family admits (the writer\'s and a self-synced family\'s: synced only)');
ok([...ROWS, ...BIN_ROWS, ...SHELL_ROWS].every((r) => !!FAMILIES[r[2]]) && Object.values(FAMILIES).every((f) => ['through the writer', 'named', 'cured', 'owed'].includes(f.verdict) && ((f.verdict !== 'owed' && f.verdict !== 'cured') || /^B-[0-9a-f]{4}$/.test(f.row))), 'every row names a family, and every family goes through the writer, is named, or is a cure (owed or done elsewhere) WITH its row');
ok(J.owed === OWED_MAX, `OWED_MAX: ${J.owed} sites of the owed families (stated ${OWED_MAX}) — ${J.owed < OWED_MAX ? `LOWER OWED_MAX to ${J.owed} (a cure: the ratchet falls)` : J.owed > OWED_MAX ? 'a NEW owed site: the ratchet only falls (cure it, or name its family with its reason)' : 'held'}`);
ok(Object.keys(FAMILIES).every((k) => [...ROWS, ...BIN_ROWS, ...SHELL_ROWS].some((r) => r[2] === k)), `every family has its rows (${Object.keys(FAMILIES).filter((k) => ![...ROWS, ...BIN_ROWS, ...SHELL_ROWS].some((r) => r[2] === k)).join(', ') || 'none empty'})`);
// THE CLASS's TWO DOORS (主开发 r4387): a door is a family that holds a writer for OTHERS (the `door` field names its file). The
// device's (src/agentd/durable-file.js, a device input) and the hub's wrappers' (src/fd-close.js, row B-bcb8 — its family joins
// here when it lands) stay TWO: one shared file would make every wrapper change a device release. A third door is red, and a
// door's rows sit only in its own file or at a landing it names
const DOOR_FILES = Object.freeze(['src/agentd/durable-file.js', 'src/fd-close.js']);
function doorsVerdict(families, rows) {
  const doors = Object.entries(families).filter(([, f]) => f.door);
  const bad = doors.filter(([, f]) => !DOOR_FILES.includes(f.door));
  const strays = rows.filter((r) => families[r[2]] && families[r[2]].door && r[0] !== families[r[2]].door && !(r[0] === 'src/agentd/agentd.js' && r[4] === 'landBundle'));
  return { ok: doors.length >= 1 && doors.length <= 2 && bad.length === 0 && strays.length === 0, doors: doors.map(([k, f]) => `${k}: ${f.door}`), bad: bad.map(([k]) => k), strays };
}
{
  const v = doorsVerdict(FAMILIES, ROWS);
  ok(v.ok, `the class has at most TWO doors, each in its own file (${v.doors.join(' · ')}) — a third door, or a door's row outside its file, is red`, v);
  const third = doorsVerdict({ ...FAMILIES, 'third-door': { verdict: 'named', classes: ['synced'], door: 'src/agentd/another-door.js', why: 'a planted third door' } }, [...ROWS, ['src/agentd/another-door.js', 'synced', 'third-door', '', 'write']]);
  const stray = doorsVerdict(FAMILIES, [...ROWS, ['src/agentd/agentd.js', 'synced', 'device-door', '', 'someOtherWriter']]);
  ok(!third.ok && !stray.ok, 'RED CONTROLS (planted): a THIRD door is red; a row of the device\'s door outside its file (but the landing) is red', { third: third.bad, stray: stray.strays.length });
}
// THE TWO DOORS BY MODULE (主开发 r4814 (1) / r4834 M1, B-574d): a module the device agent BUNDLES takes the device's door wherever it
// runs (the hub runs some of them too); a module only the hub loads takes the hub's (src/fd-close.js); src/fd-close.js is never an
// input of the bundle. The device door's takers are NAMED here (a new one is red until named); the hub door's takers are judged by
// module (each named in the leg: hub slices add them). The bundle's inputs are esbuild's own (build:agentd's flags, nothing
// written); a SECOND build with the hub's helper planted into a bundled module shows the leg can see it carried.
const DEVICE_DOOR = 'src/agentd/durable-file.js', HUB_DOOR = 'src/fd-close.js';
const DEVICE_DOOR_TAKERS = Object.freeze(['src/agentd/agentd.js', 'src/agentd/session-record.js' /* row B-a89e: a pipe conversation's record */, 'src/agentd/self-retire.js', 'src/agentd/stream-mac.js', 'src/app-serve.js', 'src/browser-serve.js' /* row B-456e: whose a browser profile's folder is */, 'src/desktop-mic.js', 'src/desktop-serve.js', 'src/migration-runner.js', 'src/opencode-serve.js', 'src/usage-cache-write.js']);   // + desktop-serve (B-93e7's last site, lane bl-machines-b, r5680): the desktop apps' store on a paired machine;   // + usage-cache-write (B-574d «usage-readings», 主开发 r5075 (B)): the person's set-aside's stub
async function bundleInputs(plant = null) {
  const script = (JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8')).scripts || {})['build:agentd'] || '';
  const m = /esbuild src\/agentd\/agentd\.js ([^&]*?)--outfile=/.exec(script), flags = m ? m[1] : '';
  const plugins = plant ? [{ name: 'plant', setup(b) { b.onLoad({ filter: plant.filter }, (args) => ({ contents: fs.readFileSync(args.path, 'utf8') + plant.add, loader: 'js' })); } }] : [];
  const r = await require('esbuild').build({ entryPoints: ['src/agentd/agentd.js'], absWorkingDir: REPO, bundle: true, platform: 'node', external: [...flags.matchAll(/--external:(\S+)/g)].map((x) => x[1]), preserveSymlinks: /--preserve-symlinks/.test(flags), write: false, metafile: true, logLevel: 'silent', plugins });
  return new Set(Object.keys(r.metafile.inputs).filter((f) => !f.startsWith('node_modules/')));
}
const DOOR_REQ = /(?:^|[^\w$.])require\(\s*(['"])(\.{1,2}\/[^'"]+)\1\s*\)/g;
/** [file, 'device' | 'hub'] for every file whose CODE requires one of the two doors (a comment line never counts) */
function doorTakers(texts) {
  const out = [];
  for (const [rel, text] of texts) {
    for (const line of text.split('\n')) {
      if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) continue;
      for (const m of line.matchAll(DOOR_REQ)) {
        let p = path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[2]));
        if (!p.endsWith('.js')) p += '.js';
        if (p === DEVICE_DOOR && rel !== DEVICE_DOOR) out.push([rel, 'device']);
        if (p === HUB_DOOR && rel !== HUB_DOOR) out.push([rel, 'hub']);
      }
    }
  }
  return out;
}
function doorsByModule(inputs, takers, named = DEVICE_DOOR_TAKERS) {
  const bad = [];
  for (const [f, d] of takers) {
    if (d === 'device' && !inputs.has(f)) bad.push(`${f}: a module only the hub loads takes the device's door`);
    if (d === 'device' && !named.includes(f)) bad.push(`${f}: takes the device's door and is not named in DEVICE_DOOR_TAKERS`);
    if (d === 'hub' && inputs.has(f)) bad.push(`${f}: a module the device bundles takes the hub's door`);
  }
  for (const f of named) if (!takers.some((x) => x[0] === f && x[1] === 'device')) bad.push(`${f}: named a taker of the device's door and takes it no more (drop its name)`);
  if (inputs.has(HUB_DOOR)) bad.push(`${HUB_DOOR} is an input of the device bundle`);
  return { ok: bad.length === 0, bad, hub: takers.filter((x) => x[1] === 'hub').map((x) => x[0]) };
}
{
  const inputs = await bundleInputs();
  const texts = trackedFiles(REPO, 'src', 'server.js').filter((f) => /\.(?:c|m)?js$/.test(f)).map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]);
  const takers = doorTakers(texts), v = doorsByModule(inputs, takers);
  ok(v.ok && inputs.has(DEVICE_DOOR), `the two doors BY MODULE (r4834 M1): the device's door is taken by the ${DEVICE_DOOR_TAKERS.length} modules named, each a device bundle input; the hub's door by ${v.hub.length} modules only the hub loads (${v.hub.join(', ')}); src/fd-close.js is no input of the bundle (${inputs.size} inputs)`, v.bad);
  const hubOnly = texts.map(([f]) => f).find((f) => f.startsWith('src/server/') && !inputs.has(f));
  const bundled = 'src/desktop-serve.js';
  const planted = await bundleInputs({ filter: /[\\/]src[\\/]desktop-serve\.js$/, add: "\nrequire('./fd-close.js');\n" });
  const p1 = doorsByModule(inputs, [...takers, [hubOnly, 'device']]), p2 = doorsByModule(planted, [...takers, [bundled, 'hub']]), p3 = doorsByModule(inputs, takers.filter((x) => x[0] !== 'src/desktop-mic.js'));
  ok(!!hubOnly && inputs.has(bundled) && planted.has(HUB_DOOR) && !inputs.has(HUB_DOOR) && !p1.ok && !p2.ok && !p3.ok,
    `RED CONTROLS: a module only the hub loads taking the device's door (${hubOnly}, planted); a SECOND BUILD with the hub's helper planted into a bundled module (${bundled}) carries src/fd-close.js — red; a named taker that takes it no more — red`, { p1: p1.bad, p2: p2.bad, p3: p3.bad, plantedCarries: planted.has(HUB_DOOR) });
  const seen = doorTakers([['src/server/x.js', "const D = require('../agentd/durable-file.js');\n// const H = require('../fd-close.js');\nconst H2 = require('../fd-close');\n"]]);
  ok(seen.length === 2 && seen[0][1] === 'device' && seen[1][1] === 'hub', 'CONTROL: a door required in code is read (with or without «.js»), one in a comment is not', seen);
}
ok(OWED_MAX <= OWED_BASELINE + RISES.reduce((a, r) => a + r[0], 0) && RISES.every((r) => Number.isInteger(r[0]) && r[0] > 0 && /^B-[0-9a-f]{4}$/.test(r[1]) && !!r[2]), `the owed count rises only BY NAME: ${OWED_MAX} against the kept baseline ${OWED_BASELINE}${RISES.length ? ` + ${RISES.map((r) => `${r[0]} (${r[1]})`).join(' + ')}` : ''}`, { OWED_MAX, OWED_BASELINE, RISES });

/** the `mv` a src/ file hands a child: in a string or a template piece, with its operands or at a piece's END before ${…} (the
 *  round's B-bcb8 read: «&& mv ${a} ${b}»), and 'mv' alone AS A PROGRAM — a call's first argument followed by its argv array
 *  (execFile('mv', [a, b])), or an argv element after flags only (['-n', 'mv', a, b]); never 'mv' as a word (a pointer event's
 *  type, a command-word table, an allow list). Each SITE is { file, line, scope: «its scope | its words» } (SHELL_ROWS). */
const MV = /(?:^|[\s;&|(])mv(?=\s|$)/g;
const MV_WORDS = 40;
const SYNC_WORD = /(?:^|[\s;&|({])(?:sync|sync_file|sync_tree)(?=[\s;&|)]|$)/;   // the `sync` command or the root scripts' own helpers (sync_file: a file's data; sync_tree: a tree's file system — B-bcb8 unit D), never srcsync / fsync / rsync / a const's NAME
export function mvSites(rel, src) {
  const code = src.replace(/^#!.*/, ''), opts = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true, locations: true };
  let ast; try { ast = AC.parse(code, { ...opts, sourceType: 'script' }); } catch { ast = AC.parse(code, { ...opts, sourceType: 'module', allowReturnOutsideFunction: false }); }
  const out = [], words = (t) => t.replace(/\s+/g, ' ').trim().slice(0, MV_WORDS);
  // a template's text, its ${…} as written; a module const's text by its name (a step handed as a name: XPRA_KEY_SYNC)
  const shapeOf = (tl) => tl.quasis.map((q, k) => String(q.value.cooked ?? q.value.raw) + (k < tl.expressions.length ? '${' + code.slice(tl.expressions[k].start, tl.expressions[k].end) + '}' : '')).join('');
  const consts = new Map();
  for (const st of ast.body) if (st.type === 'VariableDeclaration' && st.kind === 'const') for (const d of st.declarations) if (d.id.type === 'Identifier' && d.init && ((d.init.type === 'Literal' && typeof d.init.value === 'string') || d.init.type === 'TemplateLiteral')) consts.set(d.id.name, d.init.type === 'Literal' ? d.init.value : shapeOf(d.init));
  const textOf = (n) => (!n ? '' : n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' ? shapeOf(n) : n.type === 'Identifier' ? consts.get(n.name) || '' : n.type === 'BinaryExpression' && n.operator === '+' ? textOf(n.left) + textOf(n.right) : '');
  // what runs BEFORE a piece in its command: the pieces before it in a + chain, else the step before it in an array of steps
  const before = (node, parents) => {
    let k = parents.length - 1, cur = node;
    while (k >= 0 && parents[k].type === 'BinaryExpression' && parents[k].operator === '+') { cur = parents[k]; k--; }
    if (cur !== node) { const leaves = []; const flat = (n) => (n.type === 'BinaryExpression' && n.operator === '+' ? (flat(n.left), flat(n.right)) : leaves.push(n)); flat(cur); const i = leaves.indexOf(node); return leaves.slice(0, i).map(textOf).join(''); }
    const up = parents[parents.length - 1];
    if (up && up.type === 'ArrayExpression') { const i = up.elements.indexOf(node); return i > 0 ? textOf(up.elements[i - 1]) : ''; }
    // a piece held by a const (through ?: / ||): the command a template of its function interpolates it into, up to ${name}
    let j = parents.length - 1, held = node;
    while (j >= 0 && (parents[j].type === 'ConditionalExpression' || parents[j].type === 'LogicalExpression')) { held = parents[j]; j--; }
    const decl = parents[j];
    if (decl && decl.type === 'VariableDeclarator' && decl.init === held && decl.id.type === 'Identifier') {
      const name = decl.id.name, fnNode = parents.slice(0, j).reverse().find(isFn) || ast;
      let into = '';
      walk(fnNode, (t) => { if (into || t.type !== 'TemplateLiteral') return; const k = t.expressions.findIndex((e) => e.type === 'Identifier' && e.name === name); if (k >= 0) into = shapeOf({ quasis: t.quasis.slice(0, k + 1), expressions: t.expressions.slice(0, k) }); });
      return into;
    }
    return '';
  };
  // a sync READ: a `sync` command word anywhere before this `mv` in its command (by text position)
  const syncedAt = (head) => SYNC_WORD.test(head);
  const site = (x, parents, w, head) => out.push({ file: rel, line: x.loc.start.line, scope: `${scopeOf(parents)} | ${words(w)}`, synced: syncedAt(head) });
  // 'mv' AS A PROGRAM: the argv after it, or null
  const argvAfter = (x, parents) => {
    const up = parents[parents.length - 1], up2 = parents[parents.length - 2];
    if (up && up.type === 'CallExpression' && up.arguments[0] === x) return up.arguments[1] && up.arguments[1].type === 'ArrayExpression' ? up.arguments[1].elements : null;
    if (up && up.type === 'ArrayExpression' && up2 && up2.type === 'CallExpression' && up2.arguments.includes(up)) { const i = up.elements.indexOf(x); return up.elements.slice(0, i).every((e) => e && e.type === 'Literal' && typeof e.value === 'string' && e.value.startsWith('-')) ? up.elements.slice(i + 1) : null; }
    return null;
  };
  walk(ast, (x, parents) => {
    if (x.type === 'Literal' && typeof x.value === 'string') {
      if (x.value === 'mv') { const argv = argvAfter(x, parents); if (argv) site(x, parents, ['mv', ...argv.map((e) => (e ? code.slice(e.start, e.end) : ''))].join(' '), ''); return; }
      const pre = before(x, parents);
      for (const m of x.value.matchAll(MV)) { const at = m.index + m[0].length - 2; site(x, parents, x.value.slice(at), pre + '\n' + x.value.slice(0, at)); }
    } else if (x.type === 'TemplateElement') {
      const tl = parents[parents.length - 1], i = tl.quasis.indexOf(x), shape = shapeOf(tl);
      let at0 = 0; for (let k = 0; k < i; k++) at0 += String(tl.quasis[k].value.cooked ?? tl.quasis[k].value.raw).length + '${'.length + (tl.expressions[k].end - tl.expressions[k].start) + 1;
      const pre = before(tl, parents.slice(0, -1));
      for (const m of String(x.value.cooked ?? x.value.raw).matchAll(MV)) { const at = at0 + m.index + m[0].length - 2; site(x, parents, shape.slice(at), pre + '\n' + shape.slice(0, at)); }
    }
  });
  return out;
}
const mvCount = (src) => mvSites('src/zz-plant.js', src).length;
/** a data/bin file's renames: null when it is no JavaScript tool (a shell script has none of these calls) or names no rename */
export function binSitesOf(rel, src) {
  if (!/^#!.*\bnode\b/.test(src) && !/\.(?:c|m)?js$/.test(rel)) return null;
  if (!NAMES.test(src)) return null;
  return renameSites(rel, src, AC);
}
const regionSites = () => {
  const bin = { sites: [], unknown: [], unparsed: [] }, shell = [];
  for (const rel of trackedFiles(REPO, 'data/bin')) {
    let src = ''; try { src = fs.readFileSync(path.join(REPO, rel), 'utf8'); } catch { continue; }
    let r; try { r = binSitesOf(rel, src); } catch (e) { bin.unparsed.push(`${rel}: ${e.message}`.slice(0, 160)); continue; }
    if (r) { bin.sites.push(...r.sites); bin.unknown.push(...r.unknown); }
  }
  for (const rel of trackedFiles(REPO, 'src', 'server.js').filter((f) => /\.(?:c|m)?js$/.test(f))) {
    const src = fs.readFileSync(path.join(REPO, rel), 'utf8');
    if (/\bmv\b/.test(src)) shell.push(...mvSites(rel, src));
  }
  return { bin, shell };
};
const REG = regionSites();
const JB = judge(REG.bin.sites, BIN_ROWS), JS = judge(REG.shell, SHELL_ROWS, FAMILIES, { stated: true });
{
  const files = (xs) => new Set(xs.map((x) => x.file)).size, sayMv = (x) => `${x.file}:${x.line} ${JSON.stringify(x.scope)} (${x.synced ? 'reads synced' : 'no sync before it'})`;
  console.log(`①b the two regions, judged (row B-bcb8): data/bin ${REG.bin.sites.length} renames in ${files(REG.bin.sites)} tools (${['synced', 'unsynced', 'move'].map((c) => `${REG.bin.sites.filter((x) => x.cls === c).length} ${c}`).join(', ')}); ${REG.shell.length} «mv» in command strings of ${files(REG.shell)} src/ files (${REG.shell.filter((x) => x.synced).length} read synced)`);
  ok(REG.bin.unparsed.length === 0 && REG.bin.unknown.length === 0, 'every data/bin tool parses, and each of its renames is on the file system (an unknown object or a bare call is red by name)', REG.bin);
  for (const x of JB.noRow) console.error(`  ✗ NO ROW (a rename under data/bin: give it its family): ${say(x)}`);
  for (const x of JB.extra) console.error(`  ✗ ONE MORE SITE than its row says (data/bin): ${say(x)}`);
  for (const x of JS.noRow) console.error(`  ✗ NO ROW (a «mv» in a command string: give it its class by reading and its family): ${sayMv(x)}`);
  for (const x of JS.extra) console.error(`  ✗ ONE MORE SITE than its row says (a «mv»): ${sayMv(x)}`);
  for (const g of [...JB.gone, ...JS.gone]) console.error(`  ✗ GONE (drop it from its row; an owed site's cure lowers REGION_OWED_MAX): ${g.file} ${JSON.stringify(g.scope)} (${g.cls}, ${g.family}) ×${g.missing}`);
  for (const x of [...JB.badFamily, ...JS.badFamily]) console.error(`  ✗ ITS FAMILY «${x.family}» DOES NOT ADMIT ${x.cls}: ${x.file}:${x.line} ${x.scope}`);
  const off = [JB, JS].reduce((n, j) => n + j.noRow.length + j.extra.length + j.gone.length, 0);
  ok(off === 0, `every region site has its row, and every row its sites (data/bin: ${JB.noRow.length} new, ${JB.extra.length} more, ${JB.gone.length} gone; shell: ${JS.noRow.length} new, ${JS.extra.length} more, ${JS.gone.length} gone)`);
  ok(JB.badFamily.length === 0 && JS.badFamily.length === 0, 'every region site\'s class (read under data/bin, judged by reading in a command string) is one its family admits');
  ok(JB.owed + JS.owed === REGION_OWED_MAX, `REGION_OWED_MAX: ${JB.owed + JS.owed} sites of the owed families in the two regions (stated ${REGION_OWED_MAX}) — ${JB.owed + JS.owed < REGION_OWED_MAX ? `LOWER REGION_OWED_MAX to ${JB.owed + JS.owed} (a cure: the ratchet falls)` : JB.owed + JS.owed > REGION_OWED_MAX ? 'a NEW owed site: the ratchet only falls (cure it, or name its family with its reason)' : 'held'}`);
  ok(REGION_OWED_MAX <= REGION_OWED_BASELINE + REGION_RISES.reduce((a, r) => a + r[0], 0) && REGION_RISES.every((r) => Number.isInteger(r[0]) && r[0] > 0 && /^B-[0-9a-f]{4}$/.test(r[1]) && !!r[2]), `the regions' owed count rises only BY NAME: ${REGION_OWED_MAX} against the kept baseline ${REGION_OWED_BASELINE}`, { REGION_OWED_MAX, REGION_OWED_BASELINE, REGION_RISES });
  // B-574d (主开发 r15038) — the usage reading's TWO writers are ONE family, and «store» is retired. RED: the tool's row left in it
  const UT = ['data/bin/vibespace-usage', 'writeUsage'], twin = ROWS.find((r) => r[0] === 'src/usage-cache-write.js' && r[4] === 'atomicWrite'), tool = BIN_ROWS.find((r) => r[0] === UT[0] && r.includes(UT[1], 4));
  ok(!!twin && !!tool && twin[2] === 'cache' && tool[2] === 'cache' && !('store' in FAMILIES), 'B-574d the usage reading\'s two writers (the hub\'s atomicWrite, the statusline tool\'s writeUsage) are one family, «cache»; no family «store» is left', { twin: twin && twin[2], tool: tool && tool[2] });
  const back = BIN_ROWS.map((r) => (r === tool ? [r[0], r[1], 'store', ...r.slice(3)] : r)), JR = judge(REG.bin.sites, back, { ...FAMILIES, store: STORE_RETIRED }), JN = judge(REG.bin.sites, back);
  ok(JR.badFamily.length === 0 && JR.owed + JS.owed === 1 && JR.owed + JS.owed !== REGION_OWED_MAX, `RED (the row left as «store»): ${JR.owed + JS.owed} owed site against REGION_OWED_MAX ${REGION_OWED_MAX}`, { owed: JR.owed });
  ok(JN.badFamily.length === 1 && JN.badFamily[0].family === 'store' && JN.badFamily[0].scope === UT[1], 'RED (a row naming the retired family with no words of its own): no family admits it — red by name', JN.badFamily);
}
console.log('② the families:');
for (const [k, f] of Object.entries(FAMILIES)) {
  const rs = [...ROWS, ...BIN_ROWS, ...SHELL_ROWS].filter((r) => r[2] === k), n = rs.reduce((a, r) => a + r.length - 4, 0);
  console.log(`  · ${k} — ${f.verdict}${f.row ? ' ' + f.row : ''} — ${n} site${n === 1 ? '' : 's'} in ${new Set(rs.map((r) => r[0])).size} file${new Set(rs.map((r) => r[0])).size === 1 ? '' : 's'}: ${f.why}`);
}

// ── ③ THE CLASSIFIER, planted (PURE) ─────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the classifier on planted sources');
{
  const one = (src) => renameSites('src/zz-plant.js', src, AC);
  const cls = (src) => one(src).sites.map((s) => s.cls).join(',');
  ok(cls(`function save(f, d) { const tmp = f + '.tmp'; fs.writeFileSync(tmp, d); fs.renameSync(tmp, f); }`) === 'unsynced', 'a temp written then renamed: unsynced');
  ok(cls(`function save(f, d) { const tmp = f + '.t'; const fd = fs.openSync(tmp, 'w'); fs.writeSync(fd, d); fs.fsyncSync(fd); fs.closeSync(fd); fs.renameSync(tmp, f); }`) === 'synced', 'a temp written, fsynced, renamed: synced');
  ok(cls(`async function save(f, d) { const tmp = f + '.t'; const h = await fsp.open(tmp, 'w'); await h.writeFile(d); await h.sync(); await h.close(); await fsp.rename(tmp, f); }`) === 'synced', 'a handle\'s sync() before the rename: synced');
  ok(cls(`function save(f, d) { const tmp = f + '.t'; fs.writeFileSync(tmp, d); fs.renameSync(tmp, f); const fd = fs.openSync(f, 'r'); fs.fsyncSync(fd); }`) === 'unsynced', 'a sync AFTER the rename is no sync of the temp: unsynced');
  ok(cls(`function rot(f) { fs.renameSync(f, f + '.1'); }`) === 'move', 'a rename with no write before it: move');
  ok(cls(`function rot(f, b) { const fd = fs.openSync(f, 'a'); fs.writeSync(fd, b); fs.closeSync(fd); fs.renameSync(f, f + '.1'); }`) === 'move', 'an append log\'s rotation (opened \'a\'): move');
  ok(cls(`async function c(d) { const tmp = d + '.tmp'; await fs.promises.copyFile(path.join(a, 'b'), tmp); await fs.promises.rename(tmp, d); }`) === 'unsynced', 'a copy INTO the temp (its first argument a call): unsynced');
  ok(cls(`function a(t) { fs.writeFileSync(t, 'x'); }\nfunction b(t, f) { fs.renameSync(t, f); }`) === 'move', 'a write in ANOTHER named function is not this scope\'s: move');
  ok(cls(`function c(t, f) { fs.writeFileSync(t, 'x'); setImmediate(() => fs.renameSync(t, f)); }`) === 'unsynced', 'a callback reads the scope that names it: unsynced');
  const u = one(`function z() { thing.rename(1, 2); accounts.rename('a', 'b'); }`);
  ok(u.unknown.length === 1 && u.unknown[0].obj === 'thing' && u.skipped.length === 1 && u.sites.length === 0, 'an object nobody judged is red by name; a NOT_FS object is skipped by name', u);
  const mvs = [mvCount('const c = `mkdir -p ${d} && mv ${a} ${b}`;'), mvCount("execFile('mv', [a, b]); run('sudo', ['-n', 'mv', a, b]);"), mvCount("const c = 'cat > a.tmp && mv -f a.tmp a';"), mvCount("const t = 'a movie, a move'; const m = `remove ${x}`; const e = { t: 'mv' }; pointerMessage('mv', ev); const ok = Object.freeze(['ls', 'mv']); if (head === 'mv') { }")];
  ok(mvs.join() === '1,2,1,0', `the region's «mv» count: one at a template piece's end before \${…} (${mvs[0]}), «mv» as a program name (${mvs[1]}), one with its operands (${mvs[2]}), none in prose nor as a word (a pointer event's type, a command-word table, an allow list: ${mvs[3]})`, mvs);
  const words = mvSites('src/zz-plant.js', "function f(a, b, t, d) { run('sudo', ['-n', 'mv', a, b]); const c = `cp x ${t} && mv -f ${t} ${d}; sync`; const e = 'rm -f z; mv  -T  \"$q\"\\n \"$r\"'; }\nfunction g() { return 'cat > \"$R.t\" && mv \"$R.t\" \"$R\"; sync -f \"$R\"; mv \"$NX\" \"$R\"; srcsync x; mv \"$P\" \"$Q/a-folder-name-long-enough-to-be-cut\"'; }\nconst K_SYNC = 'sync -- \"$K\"';\nconst STEPS = ['curl -o \"$K\"', K_SYNC, 'mv -f \"$K\" \"$KEY\"', `mv ${a} b`];\nconst CHAIN = 'tar x; sync&&' + 'mv u w';\nfunction h(a, x) { const post = a ? ` && mv ${a} z` : ''; const tail = `a${x};mv b c`; return `sync -f y && tar x${post}`; }\n").map((x) => `${x.scope}${x.synced ? ' (synced)' : ''}`);
  ok(words.join(' · ') === "f | mv a b · f | mv -f ${t} ${d}; sync · f | mv -T \"$q\" \"$r\" · g | mv \"$R.t\" \"$R\"; sync -f \"$R\"; mv \"$NX\" \" · g | mv \"$NX\" \"$R\"; srcsync x; mv \"$P\" \"$Q/a- (synced) · g | mv \"$P\" \"$Q/a-folder-name-long-enough-to (synced) · <module> | mv -f \"$K\" \"$KEY\" (synced) · <module> | mv ${a} b · <module> | mv u w (synced) · h | mv ${a} z (synced) · h | mv b c", 'a «mv» is known by its scope and its words (a program by its argv, a template\'s ${…} as written, white space folded, cut at MV_WORDS, a template piece after ${…} at its own place), and a sync is READ only BEFORE it in its command: in its string (never after it, nor srcsync), in the step before it named by a const (not a template two steps on), in the pieces before it in a + chain (sync&&), in the command a const template is interpolated into', words);
  const helpers = ['a > t && sync_file t && mv t u', 'a > t && sync_tree t && mv t u', 'a > t && sync_filer t && mv t u', 'a > t && my_sync_file t && mv t u'].map((c) => mvSites('src/zz-plant.js', `const H = '${c}';`)[0].synced);
  ok(helpers.join() === 'true,true,false,false', `the root scripts' own helpers read as a sync (sync_file, sync_tree) — a near name never (sync_filer, my_sync_file): ${helpers.join()}`, helpers);
  const bare = renameSites('src/zz-plant.js', `function z(a, b) { const { renameSync } = require('fs'); renameSync(a, b); }`, AC), judgedBare = renameSites('src/zz-plant.js', `function n() { return rename('a.txt'); }`, AC);
  ok(bare.unknown.length === 1 && bare.unknown[0].obj === '(a bare renameSync)' && judgedBare.unknown.length === 1 && judgedBare.unknown[0].scope === 'n', 'a call through a BARE name (destructured, aliased) is red as unknown, with its scope — only a judged SCOPE is skipped, never a whole file', { bare, judgedBare });
  // an open's flags through a CONST of its function (line 349's `fl`): every leaf an append — the rotation after it reads «move»;
  // CONTROLS: one leaf that writes ('w'), and a flag bound by let, read as a write before the rename («unsynced»)
  const flagOf = (decl) => renameSites('src/zz-plant.js', `function z(f, g, c) { const fs = require('fs'); ${decl} const fd = fs.openSync(f, fl); fs.closeSync(fd); fs.renameSync(f, g); }`, AC).sites.map((s) => s.cls).join(',');
  const flags = { append: flagOf("const fl = c ? 'ax' : fs.constants.O_WRONLY | fs.constants.O_APPEND;"), write: flagOf("const fl = c ? 'w' : 'a';"), notConst: flagOf("let fl = 'a'; if (c) fl = 'w';") };
  ok(flags.append === 'move' && flags.write === 'unsynced' && flags.notConst === 'unsynced', `an open's flags read through a CONST of its function: every leaf an append — the rotation reads «move» (${flags.append}); CONTROLS: a leaf that writes (${flags.write}), a flag bound by let (${flags.notConst}) — read as a write`, flags);
}

// ── ④ THE WRITER'S LAW, and the census's own controls ───────────────────────────────────────────────────────────────────────
console.log('④ the store writer syncs (B-9275 unit 1) — RED: today\'s writeJob; a new site, a gone site, a fallen count');
{
  const { anchored } = await import('./scratch.mjs');
  const rel = 'src/store-writer-worker.js', real = fs.readFileSync(path.join(REPO, rel), 'utf8');
  const wj = (src) => renameSites(rel, src, AC).sites.filter((s) => s.scope === 'writeJob' && s.from === 'm.tmp').map((s) => s.cls).join(',');
  const today = anchored(real, 'try { writeAll(fs, fd, m.parts); try { fs.fsyncSync(fd); } catch (e) { noSync = unsynced(e); } } catch (e) { err = e; }', 'try { writeAll(fs, fd, m.parts); } catch (e) { err = e; }', 'today: a whole write renamed with no sync');   // stale-pins: kept (today's line, the RED copy)
  ok(wj(real) === 'synced', `the store writer's whole write reads synced (${wj(real)})`);
  const swapped = all.sites.filter((s) => s.file !== rel).concat(renameSites(rel, today, AC).sites);
  const Jt = judge(swapped, ROWS);
  ok(wj(today) === 'unsynced' && Jt.noRow.some((s) => s.file === rel && s.scope === 'writeJob' && s.cls === 'unsynced'), `RED (today's writeJob): it reads ${wj(today)}, and no row takes an unsynced write of the writer (its family admits synced only)`, Jt.noRow);
  // the owed row of these controls is PLANTED (its family the retired «store»): the table's own owed rows fall to none, and the controls stand
  const owed4 = { ...FAMILIES, 'owed-planted': STORE_RETIRED }, rows4 = ROWS.concat([['src/zz-owed.js', 'unsynced', 'owed-planted', 'a planted owed site', 'save']]);
  const pick = { ...all.sites.find((s) => s.cls === 'unsynced'), file: 'src/zz-owed.js', scope: 'save' }, sites4 = all.sites.concat([pick]);
  const J1 = judge(sites4.concat([{ ...pick, line: 0 }]), rows4, owed4);
  ok(J1.extra.length === 1, 'CONTROL: one more unsynced site in a rowed scope is red («one more site»)');
  const J2 = judge(sites4.concat([{ ...pick, file: 'src/zz-new.js' }]), rows4, owed4);
  ok(J2.noRow.length === 1, 'CONTROL: a rename in a file with no row is red («no row»)');
  const J0 = judge(sites4, rows4, owed4), J3 = judge(sites4.filter((s) => s !== pick), rows4, owed4);
  ok(J0.gone.length === 0 && J0.owed === OWED_MAX + 1 && J3.gone.length === 1 && J3.owed === J0.owed - 1, `CONTROL: a cured owed site is red until its row drops it and OWED_MAX falls (${J3.owed} of ${J0.owed})`);
}
// ── ④ THE TWO DIAGNOSTICS JUDGED «derived» (B-574d, lane nl-journals, 主开发 r4761): THEIR READERS, SHOWN — a torn file is read as none ─
// data/boot-trace.json: no hub code but its writer names it (the window's close writes it; GET /api/boot-trace and Diagnostics answer
// from memory) and its writer reads no file. data/cpu-profiles: the hub's ONE reader (src/server/loop-holds.js) lists the folder by
// NAME (readdir) and streams a file's bytes as they are to the owner's download — it never parses one; the watchdog thread that writes
// them reads none back. RED: a reader planted in a copy's text (never the tree) is named.
console.log('④ the two diagnostics judged «derived»: their readers — a torn file is read as none');
{
  const PARSE = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true };
  const astOf = (src) => { const code = src.replace(/^#!.*/, ''); try { return AC.parse(code, { ...PARSE, sourceType: 'script' }); } catch { return AC.parse(code, { ...PARSE, sourceType: 'module', allowReturnOutsideFunction: false }); } };
  const pieces = (src) => { const out = []; walk(astOf(src), (n) => { if (n.type === 'Literal' && typeof n.value === 'string') out.push(n.value); else if (n.type === 'TemplateElement') out.push(n.value.cooked || ''); }); return out; };
  const READS = new Set(['readFile', 'readFileSync', 'createReadStream', 'open', 'openSync', 'readSync', 'read']);
  /** the fs calls of a text whose arguments name `ident` → «callee» each */
  const fsCallsOn = (src, ident) => { const out = []; const code = src.replace(/^#!.*/, ''); walk(astOf(src), (n) => { if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression') return; const callee = code.slice(n.callee.start, n.callee.end); if (!/^(?:fs|fsp)\./.test(callee)) return; if (n.arguments.some((a) => new RegExp(`\\b${ident.replace('.', '\\.')}\\b`).test(code.slice(a.start, a.end)))) out.push(callee); }); return out; };
  const readsIn = (src) => { const out = []; walk(astOf(src), (n) => { if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && READS.has(n.callee.property.name)) out.push(n.callee.property.name); }); return out; };
  const texts = trackedFiles(REPO, 'src', 'server.js').filter((f) => /\.(?:c|m)?js$/.test(f)).map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]);
  const namers = (name, ts) => ts.filter(([, t]) => t.includes(name)).filter(([, t]) => pieces(t).some((p) => p.includes(name))).map(([f]) => f).sort();
  const BT = 'src/server/boot-trace.js', LH = 'src/server/loop-holds.js', WK = 'src/server/sync-fs-witness-worker.js';
  const textOf = (rel, ts = texts) => (ts.find(([f]) => f === rel) || [null, ''])[1];
  const bootFacts = (ts) => ({ namers: namers('boot-trace.json', ts), writerReads: readsIn(textOf(BT, ts)), fromMemory: textOf(BT, ts).includes("res.json(report({ cpu: !!(req.query && req.query.cpu === '1') }))") });
  const capFacts = (ts) => ({ reader: fsCallsOn(textOf(LH, ts), 'profileDir'), raw: textOf(LH, ts).includes('st.pipe(res)'), writerReads: [...fsCallsOn(textOf(WK, ts), 'c.dir'), ...fsCallsOn(textOf(WK, ts), 'tmp')].filter((c) => READS.has(c.split('.').pop())) });
  const b = bootFacts(texts), c = capFacts(texts);
  ok(b.namers.join() === BT && b.writerReads.length === 0 && b.fromMemory, '④ data/boot-trace.json: NO hub code but its writer names it, its writer reads no file, and GET /api/boot-trace answers from memory — a torn file there is read by nobody (the next boot writes it whole)', b);
  ok(c.reader.join() === 'fs.promises.readdir,fs.createReadStream' && c.raw && c.writerReads.length === 0, '④ data/cpu-profiles: the hub lists the folder by NAME (readdir) and streams a file\'s bytes AS THEY ARE to the owner\'s download — never parsed; the watchdog thread that writes them reads none back — a torn capture is read as none (nothing is held as damaged)', c);
  const CC = require(path.join(REPO, 'src/cpu-capture.js')), torn = CC.fileName(Date.parse('2026-11-26T00:00:00Z'), true);
  ok(CC.keptFiles([torn]).keep.map((f) => f.name).join() === torn, '④ …the kept list takes NAMES, never bytes: a torn capture is kept and dropped by its name like any other', { torn });
  const plantB = texts.map(([f, t]) => [f, f === 'server.js' ? t + "\nJSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'data', 'boot-trace.json'), 'utf8'));\n" : t]);
  const plantC = texts.map(([f, t]) => [f, f === LH ? t + "\nconst kept = JSON.parse(fs.readFileSync(path.join(profileDir, 'x.cpuprofile'), 'utf8'));\n" : t]);
  const plantW = texts.map(([f, t]) => [f, f === WK ? t + "\nconst back = fs.readFileSync(tmp, 'utf8');\n" : t]);
  const rb = bootFacts(plantB), rc = capFacts(plantC), rw = capFacts(plantW);
  ok(rb.namers.includes('server.js') && rc.reader.includes('fs.readFileSync') && rw.writerReads.includes('fs.readFileSync'), 'RED ④ a reader planted in a copy\'s text (server.js reads the boot trace back; loop-holds parses a kept capture; the watchdog reads its temp back) is named — the «derived» judgment would no longer hold', { boot: rb.namers, cap: rc.reader, writer: rw.writerReads });
}
console.log('④b the regions\' judging, controlled (PURE, planted texts through the census\'s own readers; each control names what it planted)');
  const P = 'src/zz-plant.js', plant = (body) => mvSites(P, `function k() { return '${body}'; }`);
  const rows = [[P, 'unsynced', 'region', 'planted', 'k | mv -f "$t" "$d"; mv "$a" "$b"'], [P, 'move', 'move', 'planted', 'k | mv "$a" "$b"']];
  const F4B = { ...FAMILIES, region: REGION_RETIRED };   // the controls carry the retired family themselves (r6193): the tree's table no longer holds it
  const torn = plant('cat > "$t" && mv -f "$t" "$d"; mv "$a" "$b"'), J0 = judge(torn, rows, F4B, { stated: true });
  const cured = plant('cat > "$t" && sync -- "$t" && mv -f "$t" "$d"; mv "$a" "$b"'), J1 = judge(cured, rows, F4B, { stated: true });
  const witness = cured.find((x) => x.scope === rows[0][4]);
  ok(J0.noRow.length + J0.extra.length + J0.gone.length === 0 && J0.owed === 1 && !!witness && witness.synced === true && J1.noRow.length === 1 && J1.noRow[0] === witness && J1.gone.length === 1 && J1.gone[0].family === 'region' && J1.owed === 0,
    'CONTROL (the natural cure): a sync put in front of an UNCHANGED «mv» — the same words, its sync read — is red on ITS row (no row takes a synced site, its unsynced row is gone), the «move» beside it untouched, the owed count 1 → 0', { J0, J1, witness });
  const two = [[P, 'unsynced', 'region', 'planted', 'k | mv -f "$S/a" "$D/a" && mv -f "$S/b" "$D/', 'k | mv -f "$S/b" "$D/b"']];
  const oneSync = plant('tar -x -C "$S" && sync -f "$S" && mv -f "$S/a" "$D/a" && mv -f "$S/b" "$D/b"'), J1b = judge(oneSync, two, F4B, { stated: true });
  ok(judge(plant('tar -x -C "$S" && mv -f "$S/a" "$D/a" && mv -f "$S/b" "$D/b"'), two, F4B, { stated: true }).owed === 2 && oneSync.length === 2 && oneSync.every((x) => x.synced) && J1b.noRow.length === 2 && J1b.gone.length === 2 && J1b.gone.every((g) => g.family === 'region' && g.missing === 1) && J1b.owed === 0,
    'CONTROL (one sync for several): a sync put once in front of two unchanged «mv» reads for both — both are red on their row, the owed count 2 → 0', { oneSync, J1b });
  const synced = [[P, 'synced', 'self-synced', 'planted', 'k | mv -f "$t" "$d"']];
  const kept = judge(plant('install x "$t" && sync -- "$t" && mv -f "$t" "$d"'), synced, F4B, { stated: true });
  const lost = plant('install x "$t" && mv -f "$t" "$d"'), J2 = judge(lost, synced, F4B, { stated: true });
  ok(kept.noRow.length + kept.gone.length === 0 && lost.length === 1 && lost[0].synced === false && J2.noRow.length === 1 && J2.noRow[0] === lost[0] && J2.gone.length === 1 && J2.gone[0].family === 'self-synced',
    'CONTROL (a sync taken away): a self-synced «mv» whose sync is gone reads unsynced and is red on its row', { kept, J2 });
  const J3 = judge(torn, [[P, 'unsynced', 'self-synced', 'planted', rows[0][4]], rows[1]], F4B, { stated: true });
  ok(J3.badFamily.length === 1 && J3.badFamily[0].scope === rows[0][4] && J3.badFamily[0].cls === 'unsynced', 'CONTROL: an unsynced «mv» put in a self-synced family is red (that family admits synced only)', J3.badFamily);
  const more = mvSites(P, `function k() { const n = 'cp y "$u" && mv "$u" "$v"'; return 'cat > "$t" && mv -f "$t" "$d"; mv "$a" "$b"'; }`), J4 = judge(more, rows, F4B, { stated: true });
  ok(J4.noRow.length === 1 && J4.noRow[0].scope === 'k | mv "$u" "$v"' && J4.gone.length === 0, 'CONTROL: a new «mv» in a judged scope, with its own words, has no row (the judged ones beside it keep theirs)', J4);
  // data/bin, planted through the census's own reader (binSitesOf): a node tool's unsynced rename has no row; a shell script's
  // text is no JavaScript tool (read as none)
  const tool = binSitesOf('data/bin/zz-new', "#!/usr/bin/env node\nconst fs = require('fs');\nfunction keep(f, d) { fs.writeFileSync(f + '.tmp', d); fs.renameSync(f + '.tmp', f); }\n");
  let sh; try { sh = binSitesOf('data/bin/zz-new.sh', '#!/bin/sh\nmv "$a.tmp" "$a"; node -e "fs.renameSync(a, b)"\n'); } catch (e) { sh = `threw: ${e.message}`; }
  const J5 = tool ? judge(tool.sites, BIN_ROWS) : null;
  ok(!!J5 && tool.sites.length === 1 && tool.sites[0].cls === 'unsynced' && tool.sites[0].scope === 'keep' && J5.noRow.length === 1 && J5.noRow[0] === tool.sites[0] && sh === null,
    'CONTROL: a data/bin tool planted through the census\'s reader — its unsynced rename (scope keep) has no row; a shell script\'s text is read as none', { tool, sh });
report();
