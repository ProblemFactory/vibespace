#!/usr/bin/env node
// test-drive-gate-reads — «NOT ASKED» IS NOT «NOT THERE» (row B-e5ba, 主开发 r19394 / r19569, lane hub-loop-stalls). A call that a drive never took comes back as that drive's fault
// (src/server/drive-gate.js), and so does one that it did not answer. Whoever takes it for «there is none» writes over what stands there, removes it, or tells a person that it is gone.
//   ① the census of every read beside the loop whose error nobody looks at, in a function that also writes or removes: each one read, and in the table by why it does no harm there
//   ② the share's door, for a mounted client: a move that must not overwrite, a file whose folder gives no answer, a file that gives none, a link that leads to itself. RED: the door as it stood
//   ③ its listing: a storage inside the shared folder that is gone takes none of its neighbours along; it stands there by its name and says 503 when it is opened; a plain file without an
//     answer is never left out. RED: any fault ends the whole listing
//   ④ a secret's file is gone only where the disk says so; old attachments that could not be listed are moved another time. RED: any fault is «gone», and «nothing to move»
// Out of test-drive-gate since 2026-12-30: it parses the hub's code, some ten megabytes of it.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), J = JSON.stringify;
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('drive-gate-reads');
const G = require(path.join(REPO, 'src/server/drive-gate.js')), MC = mutantCopies('drive-gate-reads', REPO), text = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

console.log('① EVERY READ WHOSE ERROR NOBODY LOOKS AT');
{
  const acorn = require('acorn'), READS = new Set(['readFile', 'readdir', 'stat', 'lstat', 'access', 'realpath', 'readlink', 'opendir', 'open']), OF = new Set(['fs.promises', 'fsp', 'fsP', 'fsPromises', "require('fs').promises"]);
  const WRITES = /\b(?:writeFile|writeFileSync|rename|renameSync|renameSynced|renameSyncedAsync|writeJsonAtomic|writeDurable|unlink|unlinkSync|rm|rmSync|rmdir|appendFile|copyFile|moveDir)\(|\.dirty\(/, LOOKS = /\bcode\b|ENOENT|errno|\bthrow\b|isFault|\b(?:reject|rej|no|past|missed|gone|fsErrorBody)\(/;
  /** the reads of one file whose error is taken for an answer, in a function that writes → [the function's name]. The hub's code is some ten megabytes: where such a read may stand is told by the text first, a file with none is not parsed, and
   *  in the others only the branches that hold one are walked; what it is, the tree says */
  const MAY = /(?:\bfs\.promises|\bfsp|\bfsP|\bfsPromises|\brequire\('fs'\)\.promises)\s*\??\.\s*(?:readFile|readdir|stat|lstat|access|realpath|readlink|opendir|open)\b/g;
  function blind(src) {
    const may = [...src.matchAll(MAY)].map((m) => m.index); if (!may.length) return [];
    const out = [], ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, allowAwaitOutsideFunction: true }), text = (n) => src.slice(n.start, n.end);
    const isFn = (n) => /Function/.test(n.type), nameOf = (chain, i) => { const n = chain[i], up = chain[i - 1] || {}; return (n.id && n.id.name) || (up.type === 'VariableDeclarator' && up.id.name) || ((up.type === 'Property' || up.type === 'MethodDefinition' || up.type === 'PropertyDefinition') && text(up.key)) || (up.type === 'AssignmentExpression' && text(up.left)) || null; };
    const visit = (n, chain) => {
      if (!n || typeof n.type !== 'string' || !may.some((i) => i >= n.start && i < n.end)) return;
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && READS.has(n.callee.property.name) && OF.has(text(n.callee.object))) {
        let i = chain.length - 1, at = n, handler = null;
        while (i >= 1 && chain[i].type === 'MemberExpression' && chain[i].object === at && chain[i - 1].type === 'CallExpression') { const c = chain[i - 1], m = chain[i].property.name; if (m === 'catch') { handler = c.arguments[0]; break; } if (m === 'then' && c.arguments[1]) { handler = c.arguments[1]; break; } at = c; i -= 2; }
        for (let k = chain.length - 1, child = n; !handler && k >= 0 && !isFn(chain[k]); child = chain[k], k--) if (chain[k].type === 'TryStatement' && chain[k].block === child && chain[k].handler) handler = chain[k].handler;
        if (handler && !LOOKS.test(text(handler))) { let k = chain.length - 1; while (k >= 0 && !(isFn(chain[k]) && nameOf(chain, k))) k--; if (k >= 0 && WRITES.test(text(chain[k]))) out.push(nameOf(chain, k)); }
      }
      const next = [...chain, n]; for (const key of Object.keys(n)) { const v = n[key]; if (Array.isArray(v)) v.forEach((x) => visit(x, next)); else if (v && typeof v.type === 'string') visit(v, next); }
    };
    visit(ast, []); return out;
  }
  const files = [], walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const rel = `${d}/${e.name}`; if (e.isDirectory()) { if (rel !== 'src/lib' && rel !== 'src/plugins') walk(rel); } else if (e.name.endsWith('.js')) files.push(rel); } }; walk('src'); files.push('server.js');
  const began = performance.now(), found = {}; for (const f of files) { const src = fs.readFileSync(path.join(REPO, f), 'utf8'); if (!/\b(?:fs\.promises|fsp|fsP|fsPromises)\.|\('fs'\)\.promises/.test(src)) continue; for (const name of blind(src)) { const k = `${f} ${name}`; found[k] = (found[k] || 0) + 1; } }
  console.log(`  (the hub's code read in ${Math.round(performance.now() - began)} ms, ${Math.round(began)} ms behind the suite's start)`);
  const TABLE9 = {
    'what it could not look at it leaves as it is, and looks again at its next round: a clean-up, a ring of copies, a roll': {
      'src/agentd/agentd.js orphanRunStream': 2, 'src/app-serve.js removeHome': 1, 'src/app-serve.js stage': 1, 'src/app-serve.js unstage': 1, 'src/archive-roll.js rollIfOver': 1,
      'src/channel-files.js dropApiFolders': 1, 'src/hosts.js sweepJsonlCache': 4, 'src/jobs.js _wordSweep': 1,
      'src/machine-probes.js sweepMergedSettings': 2, 'src/mounts.js _installRcloneWork': 2, 'src/node-runtime.js prune': 1, 'src/old-mail-files.js oldMailDrop': 1,
      'src/routes/persistence.js pruneHistory': 1, 'src/server/agent-tool-generators.js sweepToolTemps': 1, 'src/server/boot-restore.js keepOrphanMarks': 3,
      'src/server/browser-builds-keeper.js finishCutRemovals': 3, 'src/server/browser-env.js sweep': 3, 'src/server/browser-kept-note.js reapTemps': 2,
      'src/server/browser-kept-note.js takeBackOwn': 1, 'src/server/browser-trace.js sweepNow': 2, 'src/server/channel-api.js moveBodies': 1, 'src/server/child-starter.js openStartLog': 1, 'src/ctx-sync.js walk': 3,
      'src/server/cli-self-measure.js sweepScratch': 3, 'src/server/draft-pictures.js sweep': 1, 'src/server/handed-sweep.js sweep': 2, 'src/server/incident-wiring.js create': 1,
      'src/server/local-index.js sweep': 1, 'src/server/plugin-install.js create': 4, 'src/server/session-stdout.js sweepTombs': 1, 'src/server/sync-fs-witness-worker.js finishCapture': 1,
      'src/server/usage-pool-engine.js retireSplitNames': 1, 'src/server/vault-files.js shredPath': 1, 'src/server/vault-files.js sweepDecrypt': 1,
      'src/server/window-stream-engine.js clean': 1, 'src/server/wrapper-files.js sweepAgedFiles': 2, 'src/server/wrapper-files.js sweepAgedWrapperFiles': 1, 'src/zst-plain.js prune': 2,
    },
    'it writes its own bytes again, or a file of its own: nothing that stood there is lost by it': {
      'src/agentd/agentd.js noteAct': 1, 'src/app-system-serve.js syncShims': 1, 'src/design-fs.js writeUser': 1, 'src/desktop-serve.js seedChromiumFrame': 1,
      'src/host-keys.js landPinFile': 1, 'src/mounts.js _fastBin': 2, 'src/secret-file.js replaceShreddingAsync': 2, 'src/secret-file.js shredFile': 1, 'src/server/agent-tool-generators.js landTool': 2,
      'src/server/local-index.js installPersonCli': 1, 'src/server/vault-run-door.js keepTornAside': 4,
    },
    'it fails, refuses or goes on without, and what it was about to write is not written; or its answer is for show alone, and the write is another one': {
      'src/copy-end.js landEnd': 2, 'src/ctx-sync.js syncGroupCtxOverDevice': 3, 'src/ctx-sync.js landHere': 1, 'src/ctx-sync.js overIt': 1, 'src/server/signin-again.js land': 1, 'src/gmail-sync.js _writeMessage': 1, 'src/hosts.js hopKeyScan': 1, 'src/hosts.js hostKeyScan': 1,
      'src/jobs.js _noteDone': 1, 'src/jobs.js _notifsRetry': 1, 'src/routes/files.js crossHostTransfer': 3, 'src/server/auto-cli-loop.js readAgain': 1,
      'src/server/browser-keeper.js create': 3, 'src/server/browser-kept.js create': 1, 'src/server/engine-distribution.js runInstall': 1, 'src/server/job-secrets-door.js move': 1,
      'src/server/published-pages.js landNow': 2, 'src/server/vault-files.js write': 1, 'src/server/writes-lost.js writeAtomicAsync': 1, 'src/task-groups.js exportToFile': 1,
      'src/user-todos.js readAgain': 1, 'src/webdav.js _saveMark': 1, 'src/webdav.js landUpload': 2, 'src/webdav.js registerWebdav': 4,
    },
  };
  const now = Object.keys(found).sort(), want = Object.assign({}, ...Object.values(TABLE9)), off = now.filter((k) => found[k] > (want[k] || 0)), less = Object.keys(want).filter((k) => want[k] > (found[k] || 0));
  if (less.length) console.log(`  (rows with more than stands there now, a cure or a unit that is not laid yet: ${less.join(', ')})`);
  ok(off.length === 0, `every read beside the loop whose error is taken for an answer, in a function that writes, is one that was read (${now.length} functions)`, off.map((k) => `${k}: ${found[k] || 0}, in the table ${want[k] || 0}`));
  const own = blind("const fsp = require('fs').promises; async function keeps(f) { let old = []; try { old = JSON.parse(await fsp.readFile(f)); } catch { } old.push(1); await fsp.writeFile(f, JSON.stringify(old)); }\nasync function looks(f) { try { return await fsp.readFile(f); } catch (e) { if (e.code !== 'ENOENT') throw e; } await fsp.writeFile(f, ''); }\nconst asks = async (f) => { const st = await fsp.stat(f).catch(() => null); if (!st) await fsp.rm(f); };\nasync function shows(f) { return fsp.stat(f).then(() => 1, () => 0); }");
  ok(J(own) === J(['keeps', 'asks']), 'the census sees both forms (a try, a promise\'s own handler), and passes over one that looks at the error and one that writes nothing', own);

  console.log('② THE SHARE\'S DOOR');
  // the share's door (a mounted client's MOVE with «Overwrite: F»): the place it goes to gives no answer; and one whose own folder gives none is told so, never that it may not
  const move = async (Mod, silent = 'access', of = 'b.txt', method = 'MOVE', at = '/a.txt') => {
    const root = fs.mkdtempSync(path.join(ROOT, 'share-')); fs.writeFileSync(path.join(root, 'a.txt'), 'the one that moves'); fs.writeFileSync(path.join(root, 'b.txt'), 'the one that stands'); fs.symlinkSync('round', path.join(root, 'round')); let door = null; Mod.registerWebdav({ use: (at, fn) => { if (at === '/dav') door = fn; } }, { tokens: { resolve: () => ({ root, mode: 'rw' }) } });
    const was = fs.promises[silent]; fs.promises[silent] = async function (p, ...a) { if (String(p).endsWith(of)) throw Object.assign(new Error('not asked'), { code: G.LINE_CODE }); return was.call(this, p, ...a); };
    let code = 200; const res = { headersSent: false, set() { return res; }, type() { return res; }, once() { }, status(n) { code = n; return res; }, end() { return res; }, json() { return res; }, send() { return res; } };
    try { await door({ method, path: at, headers: { destination: 'http://x/dav/b.txt', overwrite: 'F', authorization: 'Bearer x' }, query: {} }, res); } finally { fs.promises[silent] = was; } return `${code}, ${fs.readFileSync(path.join(root, 'b.txt'), 'utf8')}`;
  };
  const DAV = fs.readFileSync(path.join(REPO, 'src/webdav.js'), 'utf8'), m = await move(require(path.join(REPO, 'src/webdav.js'))), mRed = await move(MC.load('src/webdav.js', anchored(DAV, '(e) => { if (none(e)) return false; throw e; });', '() => false);', 'no answer is no file'), 'no-answer-is-no'));
  ok(m === '500, the one that stands', 'a move that must not overwrite, to a place that gave no answer: it fails, and the file there stands', m); ok(mRed === '201, the one that moves', 'RED CONTROL: no answer taken for «nothing there»: the file is gone', mRed);
  const dark = await move(require(path.join(REPO, 'src/webdav.js')), 'realpath', 'a.txt'), darkRed = await move(MC.load('src/webdav.js', anchored(DAV, 'if (!answered(e)) return null; const up', 'if (!answered(e)) return false; const up', 'no answer is not allowed'), 'no-answer-is-forbidden'), 'realpath', 'a.txt');
  ok(dark === '503, the one that stands' && darkRed === '403, the one that stands', 'a file whose folder gives no answer: the client is told that the storage does not answer (503). RED: that it may not (403), and it gives up', { dark, darkRed });
  const read = await move(require(path.join(REPO, 'src/webdav.js')), 'stat', 'a.txt', 'GET'), readRed = await move(MC.load('src/webdav.js', anchored(DAV, "if (!answered(e)) throw e; return res.status(404).end(); }\n          if (st.isDirectory()) return res.status(403)", "return res.status(404).end(); }\n          if (st.isDirectory()) return res.status(403)", 'no answer is no such file'), 'no-answer-is-404'), 'stat', 'a.txt', 'GET');
  ok(read.startsWith('500,') && readRed.startsWith('404,'), 'a file that gives no answer is never «no such file» to a mounted client. RED: it is, and the client takes it for deleted', { read, readRed });
  const round = await move(require(path.join(REPO, 'src/webdav.js')), 'access', 'nothing', 'GET', '/round'), roundRed = await move(MC.load('src/webdav.js', anchored(DAV, 'const answered = (e) => none(e) || (', 'const answered = (e) => none(e) || (false && ', 'an answer taken for silence'), 'a-round-link-is-silence'), 'access', 'nothing', 'GET', '/round');
  ok(round.startsWith('404,') && roundRed.startsWith('503,'), 'a link that leads to itself: the disk did answer, and there is no such file. RED: «the storage does not answer», and the client asks for ever', { round, roundRed });

  console.log('③ ITS LISTING');
  const listed = async (Mod, of, { code = 'ENOTCONN', at = '/', kinds = true } = {}) => {
    const root = fs.mkdtempSync(path.join(ROOT, 'listed-')); for (const n of ['a.txt', 'b.txt']) fs.writeFileSync(path.join(root, n), n); fs.mkdirSync(path.join(root, 'nas')); fs.symlinkSync('nas', path.join(root, 'to-nas'));
    let door = null; Mod.registerWebdav({ use: (p, fn) => { if (p === '/dav') door = fn; } }, { tokens: { resolve: () => ({ root, mode: 'rw' }) } });
    const was = { stat: fs.promises.stat, realpath: fs.promises.realpath, readdir: fs.promises.readdir }, fault = () => Object.assign(new Error('no answer'), { code });
    for (const k of ['stat', 'realpath']) fs.promises[k] = async function (p, ...a) { if (String(p).endsWith(of)) throw fault(); return was[k].call(this, p, ...a); };
    if (!kinds) fs.promises.readdir = async function (p, o) { if (o && o.withFileTypes) throw fault(); return was.readdir.call(this, p, o); };
    let said = 200, body = ''; const res = { headersSent: false, set() { return res; }, type() { return res; }, once() { }, status(n) { said = n; return res; }, end(b) { body = String(b || ''); return res; }, json() { return res; }, send() { return res; } };
    try { await door({ method: 'PROPFIND', path: at, headers: { depth: '1', authorization: 'Bearer x' }, query: {} }, res); } finally { Object.assign(fs.promises, was); }
    return [said, ...body.split('<D:response>').slice(2).map((r) => `${/<D:displayname>([^<]*)/.exec(r)[1]}${r.includes('<D:collection/>') ? '/' : ''}${r.includes('getcontentlength') ? ' size' : ''}${r.includes('getlastmodified') ? ' time' : ''}`).sort()].join(', ');
  };
  const door = require(path.join(REPO, 'src/webdav.js')), old = MC.load('src/webdav.js', anchored(DAV, 'if (answered(e)) continue;\n', 'if (!answered(e)) throw e; continue;\n', 'any fault ends the listing'), 'any-fault-ends-it');
  const gone = await listed(door, '/nas'), goneRed = await listed(old, '/nas'), ALL = '207, a.txt size time, b.txt size time';
  ok(gone === `${ALL}, nas/, to-nas/ time`, 'a storage inside the shared folder is gone: its neighbours are listed as ever, and it stands there by its name alone, as a folder', gone); ok(goneRed === '500', 'RED CONTROL: one storage that is gone, and the client is shown nothing at all of the folder around it', goneRed);
  const opened = await listed(door, '/nas', { at: '/nas' }), asleep = await listed(door, '/nas', { code: 'EHOSTDOWN' }), bare = await listed(door, '/nas', { kinds: false });
  ok(opened === '503' && asleep === gone && bare === gone, 'opened, it says that its storage does not answer (503); so for a drive whose machine is off; and where the disk tells no kinds of its entries', { opened, asleep, bare });
  const link = await listed(door, '/to-nas'), file = await listed(door, '/b.txt', { code: 'EIO' });
  ok(link === `${ALL}, nas/ time`, 'a link to a storage that is gone is left out, as one that leads nowhere is', link); ok(file === '500', 'a plain file that gives no answer ends the listing: left out, the client takes it for deleted', file);
}

console.log('④ GONE ONLY WHERE THE DISK SAYS SO');
{
  const silently = async (name, is, code, run) => { const was = fs.promises[name]; fs.promises[name] = async function (p, ...a) { if (is(String(p))) throw Object.assign(new Error('no answer'), { code }); return was.call(this, p, ...a); }; try { return await run(); } finally { fs.promises[name] = was; } };
  const SF = 'src/secret-file.js', at = path.join(ROOT, 'handed-to-a-clone'), shred = async (Mod, silent) => { fs.writeFileSync(at, 'made-up words'); const said = await silently('lstat', (p) => silent && p === at, 'EIO', () => Mod.shredFile(at)); return `${said ? 'gone' : 'not known'}, ${fs.existsSync(at) ? 'it stands' : 'no file'}`; };
  const well = await shred(require(path.join(REPO, SF)), false), dark = await shred(require(path.join(REPO, SF)), true), darkRed = await shred(MC.load(SF, anchored(text(SF), "gone = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');", 'gone = () => true;', 'any fault is gone'), 'any-fault-is-gone'), true);
  ok(well === 'gone, no file' && dark === 'not known, it stands' && darkRed === 'gone, it stands', 'a file with a secret whose disk gives no answer is not told to be gone. RED: it is, and its words stand on the disk', { well, dark, darkRed });
  // the old cache's move, recorded as done where nothing failed: a folder that could not be listed is one that failed
  const CS = 'src/channel-store.js', quiet = { log() { }, warn() { }, error() { } }, writer = require(path.join(REPO, 'src/store-writer.js')).create({ log: quiet });
  const move = async (Mod, silent) => { const dir = fs.mkdtempSync(path.join(ROOT, 'channels-')); fs.mkdirSync(path.join(dir, 'attachments', 'mail-a', 'conv_1'), { recursive: true }); const st = Mod.createChannelStore({ dir, log: quiet, writer });
    return silently('readdir', (p) => p.endsWith(silent), 'EIO', () => st.moveOldAttachments({ accounts: [{ id: 'mail-a', kind: 'gmail' }, { id: 'mail-b', kind: 'gmail' }], convsOf: () => ['conv_1'] }).then(() => 'done', (e) => e.code)); };
  const CSRC = text(CS), LOOK = "catch (e) { if (!e || e.code !== 'ENOENT') out.failed++; continue; }", Red = MC.load(CS, anchored(CSRC, LOOK, 'catch { continue; }', 'not listed is empty', { count: 2 }), 'not-listed-is-empty');
  const Mod = require(path.join(REPO, CS)), got = { well: await move(Mod, '/none'), account: await move(Mod, '/mail-a'), conversation: await move(Mod, '/conv_1') }, red = { account: await move(Red, '/mail-a'), conversation: await move(Red, '/conv_1') };
  ok(J(got) === J({ well: 'done', account: 'move-partial', conversation: 'move-partial' }), 'old attachments whose folder could not be listed are moved another time; an account that has none is no fault', got); ok(J(red) === J({ account: 'done', conversation: 'done' }), 'RED CONTROL: the move is recorded as done, and they are never looked for again', red);
}
report();
