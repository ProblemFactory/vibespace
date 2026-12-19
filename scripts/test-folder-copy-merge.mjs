#!/usr/bin/env node
// test-folder-copy-merge — B-e0df (lane bl-scratch, 主开发 r5902 / r5906 / r6076 / r6159): A COPY UNDER A NAME LANDS UNDER THAT NAME OR NOT
// AT ALL, and «REPLACE» IS ONE MERGE ON EVERY MACHINE. FAST: the files route's folder copy (src/routes/files.js crossHostTransfer, the real
// function through a handle on a copy of the module) — to another machine through a stand-in `ssh` running its REAL command under sh from
// that machine's home on a sandbox PATH (stand-in sync / mv / uname log every call, a stand-in tar can hold after its extract), its probe the
// real RemoteFs.standsAt; and on this machine. THE STAGE (r6076 (1)): inside the standing folder, exclusive under a random name, removed on
// every road (a signal too), an older one said and never taken as content, a folder that may not be written refused by name; the first
// fresh reads' musts (a linked copy root, a read-only or unreadable folder in the copy, the made folders' modes, a file onto a folder, a
// zsh login, a closed link, a link planted mid-copy, a move that skipped, across file systems, each file synced); the probe's `~` and its
// failure (r6159). Each leg has its RED — the release's command or line run the same way, or the merge with one guard cut (a copy) — or
// says it is a witness (no guard to cut).
// Run: node scripts/test-folder-copy-merge.mjs
// B-7e49 (主开发 r11429): the sections from ㉘ (r6340 (1), a link at a file's name) to ⑲ (the page's one sentence) — the made folders'
// modes, printf's names, a failed sync, the source's late failure, the Cancels and the signal, the door, a refused file copy and its
// reader, the partials, a link inside, the deadline, an earlier stage, the held check, whose failure, law (B) — run in the fast twin
// test-folder-copy-merge-ends, moved word for word; both read the head from the one world scripts/folder-copy-merge-world.mjs.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import net from 'node:net';
const RC_ = () => require(path.join(REPO, 'src', 'remote-command.js'));
import { anchored } from './scratch.mjs';
import { REPO, require, MC, FILES_REL, ok, report, ROOT, GNU_TAR, ZSH, ROOTED, scene, FILES, load, LIVE, SFW, worker, W_LIVE, redOf, transfer, release, tree, read, stages, modeOf, unlock, turn, held, sceneOf } from './folder-copy-merge-world.mjs';   // THE ONE WORLD of the suite and its fast twin (B-7e49, 主开发 r11429)

// an error no listener heard (an EPIPE on a writer's stdin): caught here for the leg alone, the process's own listeners put back after
const uncaught = async (fn, tail = 2) => { const seen = [], keep = process.listeners('uncaughtException'); process.removeAllListeners('uncaughtException'); const h = (e) => seen.push(String((e && e.code) || (e && e.message) || e)); process.on('uncaughtException', h); try { await fn(); for (let i = 0; i < tail; i++) await turn(); } finally { process.removeListener('uncaughtException', h); for (const l of keep) process.on('uncaughtException', l); } return seen; };   // a late EPIPE (a write already queued) still heard here, never by the process
try {
  for (const local of [false, true]) {
    const where = local ? 'THIS machine' : 'another machine';
    console.log(`① (${where}) a copy RENAMED onto a standing folder: merged INTO it, never nested; every other file there stays`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'the person\'s own\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const r0s = sceneOf(), site0 = path.join(r0s.P, 'site'); tree(site0, { 'x.txt': 'old x\n', 'keep.txt': 'the person\'s own\n' });
      let red = null;
      if (local) { fs.cpSync(r0s.src, path.join(r0s.P, '.stage', 'tree'), { recursive: true }); try { fs.renameSync(path.join(r0s.P, '.stage', 'tree'), site0); red = 'renamed'; } catch (e) { red = e.code; } }   // the release's local road: a rename onto a folder that is not empty
      else release(r0s.s, r0s.src, site0);
      ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n' && read(path.join(site, 'keep.txt')) === 'the person\'s own\n' && !fs.existsSync(path.join(site, 'tree')) && !stages(P).length
        && (local ? red === 'ENOTEMPTY' || red === 'EEXIST' : fs.existsSync(path.join(site0, 'tree', 'x.txt')) && read(path.join(site0, 'x.txt')) === 'old x\n'),
        `merged: x.txt replaced, sub/y.txt added, keep.txt stands, no «tree» inside, no stage left (${JSON.stringify(res.body)}); RED (the release${local ? `'s local rename): REFUSED (${red})` : '\'s command): the copy NESTED inside the standing folder as site/tree'}`, { res: res.body, red });
    }
    console.log(`② (${where}) a sibling that bears the source's name: untouched`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'), sib = path.join(P, 'tree'); tree(site, { 'keep.txt': 'k\n' }); tree(sib, { 'mine.txt': 'a sibling the person keeps\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const r0 = sceneOf(), sib0 = path.join(r0.P, 'tree'); tree(path.join(r0.P, 'site'), { 'keep.txt': 'k\n' }); tree(sib0, { 'mine.txt': 'a sibling the person keeps\n' });
      if (!local) release(r0.s, r0.src, path.join(r0.P, 'site'));
      ok(res.code === 200 && read(path.join(sib, 'mine.txt')) === 'a sibling the person keeps\n' && !fs.existsSync(path.join(sib, 'x.txt')) && read(path.join(site, 'x.txt')) === 'new x\n'
        && (local || (!fs.existsSync(sib0) && fs.existsSync(path.join(r0.P, 'site', 'tree', 'mine.txt')))),
        `the sibling «tree» untouched, the copy in «site»${local ? '' : '; RED (the release\'s command): the sibling merged into and CARRIED OFF into site/tree'}`, res.body);
    }
    console.log(`③ (${where}) a merge that stops part way (a folder stands where the copy has a file): «landed N of M», a MOVE keeps its source`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); fs.mkdirSync(path.join(site, 'x.txt'), { recursive: true }); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, move: true, local });
      const err = String(res.body && res.body.error);
      let red3 = true; if (!local) { const r = sceneOf(), s0 = path.join(r.P, 'site'); fs.mkdirSync(path.join(s0, 'x.txt'), { recursive: true }); const rr = release(r.s, r.src, s0); red3 = rr.status === 0 && read(path.join(s0, 'tree', 'x.txt')) === 'new x\n'; }
      ok(red3 && res.code === 400 && /^landed \d+ of 2 in /.test(err) && /x\.txt: a folder stands there where the copy has a file/.test(err) && !/cannot open|\.vs-landed/.test(err) && fs.existsSync(path.join(src, 'x.txt')) && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(P).length,
        `refused by name and count, no shell noise («${err}»), the source KEPT (a move removes it only after every file landed), the standing folder as it was but what landed, no stage left${local ? '' : '; RED (the release\'s command): «done», the copy NESTED as site/tree'}`, res.body);
    }
    console.log(`④ (${where}) a file standing at the destination: refused by name, nothing landed`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); fs.writeFileSync(site, 'a file the person keeps\n');
      const res = await transfer(LIVE, s, { src, dest: site, local });
      let red4 = true; if (!local) { const r = sceneOf(), s0 = path.join(r.P, 'site'); fs.writeFileSync(s0, 'a file the person keeps\n'); release(r.s, r.src, s0); red4 = fs.existsSync(path.join(r.P, 'tree', 'x.txt')); }
      ok(red4 && res.code === 400 && /a file stands at .*site: a folder is not copied over it/.test(String(res.body && res.body.error)) && read(site) === 'a file the person keeps\n' && !stages(P).length && !fs.existsSync(path.join(P, 'tree')),
        `refused before anything lands («${res.body && res.body.error}»), the file intact, no stage left${local ? '' : '; RED (the release\'s command): the archive LEFT as a folder «tree» among the person\'s folders'}`, res.body);
    }
    console.log(`⑤ (${where}) a LINK at a file's name (to a folder elsewhere): replaced by the file, never written through; a link where the copy has a folder: refused`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'), away = path.join(s.d, 'away'); fs.mkdirSync(away); fs.mkdirSync(site); fs.symlinkSync(away, path.join(site, 'x.txt'));
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const t = sceneOf(), site2 = path.join(t.P, 'site'), away2 = path.join(t.s.d, 'away'); fs.mkdirSync(away2); fs.mkdirSync(site2); fs.symlinkSync(away2, path.join(site2, 'sub'));
      const res2 = await transfer(LIVE, t.s, { src: t.src, dest: site2, local });
      let red = 'n/a';
      if (!local) { const NO_UNLINK = anchored(FILES, 'if [ -L "$q" ] && [ -d "$q" ]; then rm -f -- "$q" || { : > "$K/stop"; exit 1; }; fi; ', '', 'the merge\'s removal of a link to a folder');
        const r = sceneOf(), site3 = path.join(r.P, 'site'), away3 = path.join(r.s.d, 'away'); fs.mkdirSync(away3); fs.mkdirSync(site3); fs.symlinkSync(away3, path.join(site3, 'x.txt'));
        await transfer(load(NO_UNLINK, 'no-unlink'), r.s, { src: r.src, dest: site3 }); red = fs.existsSync(path.join(away3, 'x.txt')) ? 'written through' : 'not'; }
      ok(res.code === 200 && !fs.lstatSync(path.join(site, 'x.txt')).isSymbolicLink() && read(path.join(site, 'x.txt')) === 'new x\n' && !fs.readdirSync(away).length
        && res2.code === 400 && /sub: a link stands there where the copy has a folder/.test(String(res2.body && res2.body.error)) && !fs.readdirSync(away2).length && (local || red === 'written through'),
        `the link replaced by the file, the folder it named untouched; a link where the copy has a folder refused by name, untouched${local ? '' : '; RED (the link removal cut, in a copy): the file moved INTO the linked folder (written through)'}`, { r1: res.body, r2: res2.body, red });
    }
    console.log(`⑥ (${where}) names with a space, a quote, a newline: each merged under its own name, counted`);
    {
      const s = scene(), src = path.join(s.d, 'from', 'tree'), P = path.join(s.d, 'into'), site = path.join(P, 'site'); const odd = ['a b.txt', 'it\'s.txt', 'new\nline.txt'];
      tree(src, Object.fromEntries(odd.map((n) => [n, n + '\n']))); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      ok(res.code === 200 && odd.every((n) => read(path.join(site, n)) === n + '\n') && read(path.join(site, 'keep.txt')) === 'k\n', 'each odd name merged under its own name (a witness: the names ride find -exec … {} + and the walk\'s own names — no guard to cut)', res.body);
    }
    console.log(`⑦ (${where}) r6076 (1): THE STAGE INSIDE the standing folder — a parent that may not be written does not refuse a Replace the release made`);
    if (ROOTED) console.log('    · ⑦ SKIP — run as root, a folder that may not be written refuses nothing');
    else {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); fs.chmodSync(P, 0o555);
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const BESIDE = local ? anchored(FILES, "path.join(ds ? dp : dParent, PARTIAL_SUFFIX + '-')", "path.join(dParent, PARTIAL_SUFFIX + '-')", 'this machine\'s stage inside')
        : anchored(FILES, "'  st=$T/.vs-partial-$R',", "'  st=$P/.vs-partial-$R',", 'the remote stage inside');
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); fs.chmodSync(r.P, 0o555);
      const red = await transfer(load(BESIDE, `beside-${local}`), r.s, { src: r.src, dest: site0, local });
      ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(site).length && !stages(P).length && red.code === 400 && read(path.join(site0, 'x.txt')) === 'old x\n',
        `merged with its parent read-only (the stage made inside «site», gone after); RED (the stage beside, in a copy): REFUSED («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
    }
    console.log(`⑧ (${where}) r6076 (1)(b): the page's Cancel after the archive landed in the stage (another machine: the link closes as sshd closes it, no signal reaches that shell) — the stage removed, a read-only folder in it too (M-3)`);
    {
      const RO = (src) => { tree(src, { 'ro/z.txt': 'z\n' }); if (!ROOTED) fs.chmodSync(path.join(src, 'ro'), 0o555); };
      const cancelled = async (cht, tag, W = W_LIVE) => {
        const H = path.join(ROOT, `hold-${tag}`), { s, src, P } = sceneOf(local ? {} : { TAR_HOLD: H, SSH_RELAY: '1' }), site = path.join(P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); RO(src);
        const op = { done: 0, total: 0 };
        const h = await held(() => transfer(cht, s, { src, dest: site, local, op, penv: local ? { TAR_HOLD: H } : {}, W }), H);
        const mid = stages(site).length; if (typeof op.cancel === 'function') op.cancel(); fs.writeFileSync(H + '.go', '');
        let t = null; const res = await Promise.race([h.pending, new Promise((_, no) => { t = setTimeout(() => no(new Error(`⑧ ${tag}: the hub never answered the Cancel within 60 s`)), 60000); })]).finally(() => clearTimeout(t));   // a ceiling, never the judge: a hub that never answers is said by its tag
        let i = 0; if (!local) while (!fs.existsSync(s.e.LOG + '.done') && i < 400) { await turn(); i++; }   // the other machine's command runs on to its next word
        return { res, held: h.held, mid, site, P, ended: local || fs.existsSync(s.e.LOG + '.done') };
      };
      const live = await cancelled(LIVE, `live-${local}`);
      const NO_TRAP = local ? anchored(FILES, /      if \(stageLocal\) await sfs\(req\)\.call\('removeStage', \{ stage: stageLocal \}\)\.catch\(\(\) => \{ \}\);   \/\/ r6076 \(1\)\(b\)[^\n]*\n/, '', 'this machine\'s stage removed on a failure')
        : anchored(FILES, "; trap 'rmstage; exit 1' PIPE`", '`', 'the remote stage removed when the link closed (M-8: PIPE)');
      const red = await cancelled(load(NO_TRAP, `no-trap-${local}`), `red-${local}`);
      const NO_OPEN = local && !ROOTED ? anchored(SFW, 'try { fs.chmodSync(p, (l.mode & 0o7777) | 0o700); } catch { } let xs = [];', 'let xs = [];', 'this machine\'s stage opened before its removal (M-3, the worker\'s)') : null;
      const red3 = NO_OPEN ? await cancelled(LIVE, 'red3', worker(NO_OPEN, 'no-open')) : null;
      ok(live.held && live.mid === 1 && live.ended && live.res.code === 400 && !stages(live.site).length && !stages(live.P).length && read(path.join(live.site, 'keep.txt')) === 'k\n'
        && red.held && red.ended && stages(red.site).length === 1 && (!red3 || stages(red3.site).length === 1),
        `held with its stage inside «site» (${live.mid}), cancelled: «${live.res.body && live.res.body.error}», the stage gone (its read-only folder too), keep.txt as it was; RED (${local ? 'the failure road\'s remove' : 'PIPE left out of the traps'} cut, in a copy): the stage LEFT (${stages(red.site).length})${red3 ? `; RED (the opening of read-only folders cut): LEFT (${stages(red3.site).length})` : ''}`, { res: live.res.body, red: stages(red.site) });
    }
    console.log(`⑨ (${where}) r6076 (1)(c): an earlier copy's stage in the folder is SAID and left; one inside the copy is never content — skipped, said`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n', '.vs-partial-old1/f.txt': 'an earlier copy\'s\n' }); tree(src, { '.vs-partial-x/g.txt': 'not content\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const SKIP_CUT = redOf(local, local && anchored(SFW, '      if (skip(s, n)) continue;\n', '', 'this machine\'s merge skips a stage (the worker\'s)'), !local && anchored(FILES, "-path './.vs-partial-*' -prune -o ", '', 'the remote passes prune a stage', { count: 3 }), `skip-cut-${local}`);
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); tree(r.src, { '.vs-partial-x/g.txt': 'not content\n' });
      await transfer(SKIP_CUT.cht, r.s, { src: r.src, dest: site0, local, W: SKIP_CUT.W });
      const want = [{ code: 'stage_left', name: '.vs-partial-old1', dest: site }, { code: 'stage_skipped', name: '.vs-partial-x', dest: site }];
      ok(res.code === 200 && JSON.stringify(res.body.notes) === JSON.stringify(want) && read(path.join(site, '.vs-partial-old1/f.txt')) === 'an earlier copy\'s\n' && !fs.existsSync(path.join(site, '.vs-partial-x'))
        && read(path.join(site, 'x.txt')) === 'new x\n' && JSON.stringify(stages(site)) === '[".vs-partial-old1"]' && read(path.join(site0, '.vs-partial-x/g.txt')) === 'not content\n',
        `the answer's notes ${JSON.stringify(res.body && res.body.notes)}; the earlier stage stands untouched, the copy's own not copied; RED (the skip cut, in a copy): the copy's stage CARRIED IN as content`, res.body);
    }
    console.log(`⑩ (${where}) r6076 (1)(e): a standing folder the person may not write — refused by name before anything lands`);
    if (ROOTED) console.log('    · ⑩ SKIP — run as root, a folder that may not be written refuses nothing');
    else {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' }); fs.chmodSync(site, 0o555);
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const NO_W = local ? anchored(FILES, "            try { await fs.promises.access(dp, fs.constants.W_OK | fs.constants.X_OK); } catch { throw new Error(`the folder ${destPath} may not be written here: nothing was copied`); }   // r6076 (1)(e)\n", '', 'this machine\'s write check')
        : anchored(FILES, 'if [ -w "$T" ] && [ -x "$T" ]; then :; else said "the folder $D may not be written here: nothing was copied"; exit 5; fi; ', '', 'the remote write check');
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); fs.chmodSync(site0, 0o555);
      const red = await transfer(load(NO_W, `no-w-${local}`), r.s, { src: r.src, dest: site0, local });
      ok(res.code === 400 && /the folder .*site may not be written here: nothing was copied/.test(String(res.body && res.body.error)) && !fs.existsSync(path.join(site, 'x.txt')) && !stages(site).length && !stages(P).length
        && red.code === 400 && !/may not be written/.test(String(red.body && red.body.error)),
        `«${res.body && res.body.error}»; RED (the check cut, in a copy): refused only by a tool's own words («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
    }
    console.log(`⑪ (${where}) M1: a copy whose folder is a LINK — refused into a standing folder, never walked through on the destination`);
    {
      const s = scene(), from = path.join(s.d, 'from'), realDir = path.join(from, 'real'), src = path.join(from, 'tree'), P = path.join(s.d, 'into'), site = path.join(P, 'site');
      tree(realDir, { 'x.txt': 'new x\n' }); fs.symlinkSync(realDir, src); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      // 主开发 r13935 (A) FORM H: a linked root goes the LINK ROAD before any pack (the pack's own belt refuses a link, the stage's root is a
      // folder the hub made), so the guard that holds here is that road's refusal of a standing name — the RED cuts it (its folder and its
      // file refusals): the link is then MADE INSIDE the standing folder
      const NO_M1 = local ? FILES : anchored(FILES, 'if [ -d "$t" ]; then said "the copy of $B is a link or a file: it is not merged into the folder $D"; exit 3; fi; if [ -e "$t" ]; then said "a file stands at $D: a folder is not copied over it"; exit 3; fi; ', '', 'the link road\'s standing-name refusals');   // stale-pins: kept — the RED
      const r = scene(), rFrom = path.join(r.d, 'from'), rReal = path.join(rFrom, 'real'), rSrc = path.join(rFrom, 'tree'), rSite = path.join(r.d, 'into', 'site');
      const lk11 = (p) => { try { return fs.lstatSync(p).isSymbolicLink() ? fs.readlinkSync(p) : null; } catch { return null; } };
      tree(rReal, { 'x.txt': 'new x\n' }); fs.symlinkSync(rReal, rSrc); tree(rSite, { 'keep.txt': 'k\n' });
      if (!local) await transfer(load(NO_M1, 'no-m1-false'), r, { src: rSrc, dest: rSite, local });   // this machine: a witness — the worker reads the copy's root by lstat (a link is never walked), no one guard to cut
      ok(res.code === 400 && /the copy of tree is a link or a file: it is not merged into the folder /.test(String(res.body && res.body.error)) && read(path.join(realDir, 'x.txt')) === 'new x\n' && !fs.existsSync(path.join(site, 'x.txt')) && !stages(site).length && !stages(P).length
        && (local || (lk11(path.join(rSite, 'real')) === rReal && read(path.join(rReal, 'x.txt')) === 'new x\n')),
        `«${res.body && res.body.error}», the folder the link names untouched; ${local ? 'this machine a witness (the worker reads the root by lstat: no one guard to cut)' : `RED (the link road's standing-name refusals cut, in a copy): the link MADE INSIDE the standing folder (${lk11(path.join(rSite, 'real')) === rReal ? 'site/real, its target as written' : 'NOT made'})`}`, res.body);
    }
    console.log(`⑫ (${where}) M2 + M3: a read-only folder inside the copy lands (writable in the stage only); the folders the merge makes keep the copy's modes`);
    if (ROOTED) console.log('    · ⑫ SKIP — run as root, a read-only folder refuses nothing');
    else {
      const plant = (src) => { tree(src, { 'ro/z.txt': 'z\n', 'priv/w.txt': 'w\n' }); fs.chmodSync(path.join(src, 'ro'), 0o555); fs.chmodSync(path.join(src, 'priv'), 0o710); };
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); plant(src); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const NO_M2 = redOf(local, local && anchored(SFW, '  if (o.open) for (const st = [src]; st.length;)', '  if (false) for (const st = [src]; st.length;)', 'this machine\'s stage folders opened (the worker\'s)'), !local && anchored(FILES, /    `find \. -type d -perm -700 -o -type d -exec sh -c '\$\{UNLOCK\}'[^\n]*\n/, '', 'the remote stage folders opened'), `no-m2-${local}`);
      const NO_M3 = redOf(local, local && anchored(SFW, '  try { walk(src, dest); } finally { for (const [q, m] of made.reverse()) { try { fs.chmodSync(q, m); } catch { } } }', '  walk(src, dest);', 'this machine\'s made folders\' modes (the worker\'s)'), !local && anchored(FILES, /    `if \[ -d "\$K\/made" \]; then d=\$\(find [^\n]*\n/, '', 'the remote made folders\' modes'), `no-m3-${local}`);
      const r2 = sceneOf(), site2 = path.join(r2.P, 'site'); plant(r2.src); tree(site2, { 'keep.txt': 'k\n' });
      const red2 = await transfer(NO_M2.cht, r2.s, { src: r2.src, dest: site2, local, W: NO_M2.W });
      const r3 = sceneOf(), site3 = path.join(r3.P, 'site'); plant(r3.src); tree(site3, { 'keep.txt': 'k\n' });
      const red3 = await transfer(NO_M3.cht, r3.s, { src: r3.src, dest: site3, local, W: NO_M3.W });
      ok(res.code === 200 && read(path.join(site, 'ro/z.txt')) === 'z\n' && read(path.join(site, 'priv/w.txt')) === 'w\n' && modeOf(path.join(site, 'ro')) === 0o555 && modeOf(path.join(site, 'priv')) === 0o710 && !stages(site).length
        && red2.code === 400 && /ro\/z\.txt/.test(String(red2.body && red2.body.error)) && red3.code === 200 && modeOf(path.join(site3, 'priv')) !== 0o710,
        `landed, ro 0${modeOf(path.join(site, 'ro')).toString(8)} and priv 0${modeOf(path.join(site, 'priv')).toString(8)} as the copy's, no stage left; RED (M2 cut, in a copy): «${red2.body && red2.body.error}»; RED (M3 cut): priv 0${modeOf(path.join(site3, 'priv')).toString(8)}`, { res: res.body, red2: red2.body });
    }
    console.log(`⑬ (${where}) M8: a FILE copied onto a standing FOLDER — refused by name, the folder untouched`);
    {
      const s = scene(), src = path.join(s.d, 'from', 'f.txt'), P = path.join(s.d, 'into'), site = path.join(P, 'site'); tree(path.dirname(src), { 'f.txt': 'a file\n' }); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local });
      const NO_M8 = local ? anchored(FILES, /      \{ let dst = null; try \{ dst = await fs\.promises\.lstat\(dPath\); \} [^\n]*\n/, '', 'this machine\'s folder at a file\'s name')
        : anchored(FILES, "if [ -d \"$t\" ]; then if [ -L \"$t\" ]; then :; else printf '%s\\\\n' \"$w\" >&2; exit 3; fi; fi; mkdir -p", 'mkdir -p', 'the remote folder at a file\'s name');
      const r = scene(), rSrc = path.join(r.d, 'from', 'f.txt'), rSite = path.join(r.d, 'into', 'site'); tree(path.dirname(rSrc), { 'f.txt': 'a file\n' }); tree(rSite, { 'keep.txt': 'k\n' });
      const red = await transfer(load(NO_M8, `no-m8-${local}`), r, { src: rSrc, dest: rSite, local });
      ok(res.code === 400 && /a folder stands at .*site: a file is not copied over it/.test(String(res.body && res.body.error)) && JSON.stringify(fs.readdirSync(site)) === '["keep.txt"]' && JSON.stringify(fs.readdirSync(P)) === '["site"]'
        && (local ? red.code === 400 && !/a folder stands at/.test(String(red.body && red.body.error)) : red.code === 200 && fs.readdirSync(rSite).some((n) => /^site\.vs-partial-/.test(n))),
        `«${res.body && res.body.error}»; RED (the check cut, in a copy): ${local ? `refused only by a tool's words («${red.body && red.body.error}»)` : 'the file moved INTO the folder as site/site.vs-partial-<tag>, answered as a success'}`, { res: res.body, red: red.body });
    }
    console.log(`㉑ (${where}) M-5: a MOVE whose copy held an earlier stage's name at its top keeps its source, said — never a sweep of what it did not copy`);
    {
      const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' }); tree(src, { '.vs-partial-x/g.txt': 'not content\n' });
      const res = await transfer(LIVE, s, { src, dest: site, move: true, local });
      const SWEEP = anchored(FILES, "      if (move && notes.some((n) => n.code === 'stage_skipped')) notes.push({ code: 'source_kept', name: base, dest: destPath });\n      else if (move && !sockets) notes.push({ code: 'source_unchecked', name: base, dest: destPath });   // r13685 (3): a count NOT KNOWN keeps the source, said as it is\n      else if (move)", '      if (move)', 'a move that skipped keeps its source');
      const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); tree(r.src, { '.vs-partial-x/g.txt': 'not content\n' });
      await transfer(load(SWEEP, `sweep-${local}`), r.s, { src: r.src, dest: site0, move: true, local });
      const kept = res.body && Array.isArray(res.body.notes) && res.body.notes.find((n) => n.code === 'source_kept');
      ok(res.code === 200 && kept && kept.name === 'tree' && read(path.join(src, '.vs-partial-x/g.txt')) === 'not content\n' && read(path.join(site, 'x.txt')) === 'new x\n' && !fs.existsSync(path.join(site, '.vs-partial-x'))
        && !fs.existsSync(r.src),
        `merged, the source KEPT with what it did not copy (${JSON.stringify(kept)}); RED (the keep cut, in a copy): the move removed its source — the skipped entry LOST`, res.body);
    }
    console.log(`㉒ (${where}) M-7: a copy whose folders their owner may not read (an archive read by a more privileged user) — opened in the stage, read whole, landed, its modes kept`);
    if (ROOTED || !GNU_TAR) console.log(`    · ㉒ SKIP — ${ROOTED ? 'run as root, a folder its owner may not read is read all the same' : 'this machine\'s tar is not GNU tar (no --mode to form the archive)'}`);
    else {
      const sz = (p) => (fs.existsSync(p) ? fs.statSync(p).size : -1);
      const { s, src, P } = sceneOf({ TAR_C_MODE: 'u-r' }), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, s, { src, dest: site, local, penv: local ? { TAR_C_MODE: 'u-r' } : {} });
      const OLD = local ? null : anchored(anchored(FILES, /    `find \. -type d -perm -700 -o -type d -exec sh -c '\$\{UNLOCK\}'[^\n]*\n/, '', 'the remote stage folders opened'), /    'if \[ -s "\$K\/err" \]; then [^\n]*\n/, '', 'the copy read whole');
      const r = sceneOf({ TAR_C_MODE: 'u-r' }), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
      const red = await transfer(local ? LIVE : load(OLD, `unreadable-${local}`), r.s, { src: r.src, dest: site0, move: true, local, penv: local ? { TAR_C_MODE: 'u-r' } : {}, W: local ? worker(anchored(SFW, '  if (o.open) for (const st = [src]; st.length;)', '  if (false) for (const st = [src]; st.length;)', 'this machine\'s stage folders opened (the worker\'s)'), 'w-unreadable') : W_LIVE });
      ok(res.code === 200 && sz(path.join(site, 'x.txt')) === 6 && sz(path.join(site, 'sub/y.txt')) === 6 && (modeOf(path.join(site, 'sub')) & 0o400) === 0 && !stages(site).length
        && (local ? red.code === 400 && fs.existsSync(r.src) : red.code === 200 && !fs.existsSync(r.src) && sz(path.join(site0, 'sub/y.txt')) === -1),
        `landed whole (x.txt, sub/y.txt), sub's mode as the copy's (0${modeOf(path.join(site, 'sub')).toString(8)}), no stage left; RED (${local ? 'the opening cut, in a copy: refused by the read' : 'the opening and the read-whole check cut, in a copy: the merge counted NOTHING it could not read, said done, and the MOVE removed its source — sub/y.txt LOST'}) (${JSON.stringify(red.body)})`, { res: res.body, red: red.body });
    }
    // 主开发 r13480 / r13679 / r13683: THE PACKED ROAD AND A SOCKET (law (C) on every road). GNU tar leaves a socket out with one line and exits
    // nought (measured: the kit's run b343c2210-20261218011703-both), so the source counts its sockets BEFORE the pack. The folder's name holds a
    // quote, a backslash, a space and a leading dash (the count's ./name through the road's one quoting); its socket two levels down.
    // (a) a MOVE is REFUSED before anything is sent — the chain's own refusal, the socket named — the source whole, nothing at the
    // destination; RED (the count's refusal cut, a copy): the move ran and removed its source, the socket with it. (b) a COPY lands what it can
    // and says the count by the chain's note; RED (the note cut, a copy): it says nothing. (c) a count NOT KNOWN (a find that fails, first on
    // the sandbox PATH): a move keeps its source, said as it is (r13685 (3)); RED (that keep cut, a copy): the move removed its source. (d) THE READING IS STRICT: a
    // find naming a socket outside ./<name>/ makes the count NOT KNOWN — the move keeps its source; RED (the two prefix checks cut, a copy):
    // the move refused naming a path outside the folder
    console.log(`㉜ (${where}) 主开发 r13683: a folder holding a socket — a move refused before the pack, a copy says the count, a count not known keeps a move's source`);
    {
      const NAME = "-it's a\\b c", WHY = 'it is a socket, a pipe or a device, which cannot be copied', SOCKREL = path.join('in', 'deep', 's.sock');
      const NAME_PACK = "-it's a c";   // the legs that need the PACK to run: GNU tar unquotes a backslash in a name on its command line («\\b» read as a backspace) and cannot stat it — the road's own, before this unit (FOUND, named in the line); the count's quoting is read with NAME (a tip refused before the pack, (e), (g))
      const sockScene = (env = {}, name = NAME) => { const s = scene(env), src = path.join(s.d, 'from', name); tree(src, { 'x.txt': 'new x\n' }); fs.mkdirSync(path.join(src, 'in', 'deep'), { recursive: true }); fs.mkdirSync(path.join(s.d, 'into'), { recursive: true });
        const srv = net.createServer(); return new Promise((res, rej) => { srv.once('error', rej); srv.listen(path.join(src, SOCKREL), () => res({ s, src, srv })); }); };
      const isSock = (p) => { try { return fs.lstatSync(p).isSocket(); } catch { return false; } };
      const run = async (cht, env, dest, move, name = NAME) => { const S = await sockScene(env, name), d = path.join(S.s.d, 'into', dest);
        try { const r = await transfer(cht, S.s, { src: S.src, dest: d, move, overwrite: false, local });
          return { code: r.code, body: r.body, srcX: fs.existsSync(path.join(S.src, 'x.txt')), srcSock: isSock(path.join(S.src, SOCKREL)), destX: fs.existsSync(path.join(d, 'x.txt')), destSock: isSock(path.join(d, SOCKREL)), destThere: fs.existsSync(d) }; }
        finally { await new Promise((r) => S.srv.close(() => r())); } };
      const binWith = (script) => { const b = scene(), bin = path.join(b.d, 'bin'); fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'find'), `#!/bin/sh\n${script}\n`, { mode: 0o755 }); return { PATH: `${bin}:${b.e.PATH}` }; };
      const noteOf = (b, code) => (b && Array.isArray(b.notes) ? b.notes.find((n) => n && n.code === code) : null);
      // (a)
      const a = await run(LIVE, {}, 'moved', true), ar = await run(load(anchored(FILES, '    if (move && sockets && sockets.n > 0) return res.status(400).json(especialStop(destPath, sockets.rel));\n', '', 'the count\'s refusal'), `nocount-${local}`), {}, 'moved', true, NAME_PACK);   // stale-pins: kept — the RED
      const ap = (a.body && a.body.params) || {};
      const ONE_KEY = FILES.includes(`const SPECIAL_WHY = '${WHY}';`) && SFW.includes(`ESPECIAL: '${WHY}'`);   // the route's key is the worker's own WHY.ESPECIAL (the page's MERGE_WHY key): no new sentence
      ok(ONE_KEY && a.code === 400 && a.body.code === 'merge_stopped' && ap.landed === 0 && ap.file === SOCKREL && ap.why === WHY && a.srcX && a.srcSock && !a.destThere && ar.code === 200 && !ar.srcX && !ar.srcSock && ar.destX && !ar.destSock,
        `(a) a MOVE of «${NAME}» holding ${SOCKREL} is refused before the pack — «${a.body && a.body.error}», the source whole, nothing at the destination — RED (the count's refusal cut, a copy): the move ran, its source removed (x.txt ${ar.srcX ? 'stands' : 'gone'}, the socket ${ar.srcSock ? 'stands' : 'gone'}), the socket nowhere`, { a: a.body, ar: ar.body });
      // (b)
      const b = await run(LIVE, {}, 'copied', false, NAME_PACK), br = await run(load(anchored(FILES, "      if (!move && counted && counted.n > 0) { console.warn(`[files] ESPECIAL: a copy between machines left out ${counted.n} socket(s) of the folder`); notes.push(leftOutNote(path.posix.basename(destPath), counted.n)); }   // r13683: the chain's note, its count (the journal: the count alone)\n", '', 'the copy\'s note'), `nonote-${local}`), {}, 'copied', false, NAME_PACK);   // stale-pins: kept — the RED
      const bn = noteOf(b.body, 'left_out');
      ok(b.code === 200 && !!bn && bn.name === 'copied' && bn.count === 1 && b.destX && !b.destSock && b.srcX && b.srcSock && br.code === 200 && !noteOf(br.body, 'left_out'),
        `(b) a COPY lands x.txt, the socket left out and said by the chain's note (${JSON.stringify(bn)}), the source whole — RED (the note cut, a copy): ${JSON.stringify(br.body)}`, { b: b.body, br: br.body });
      // (c)
      const FAIL = binWith('exit 3');
      const c = await run(LIVE, FAIL, 'moved', true, NAME_PACK), cr = await run(load(anchored(FILES, "      else if (move && !sockets) notes.push({ code: 'source_unchecked', name: base, dest: destPath });   // r13685 (3): a count NOT KNOWN keeps the source, said as it is\n", '', 'the keep of a count not known'), `nokeep-${local}`), FAIL, 'moved', true, NAME_PACK);   // stale-pins: kept — the RED
      const ck = noteOf(c.body, 'source_unchecked');
      ok(c.code === 200 && !!ck && ck.name === NAME_PACK && !noteOf(c.body, 'source_kept') && c.srcX && c.srcSock && c.destX && cr.code === 200 && !noteOf(cr.body, 'source_unchecked') && !cr.srcX,
        `(c) a count NOT KNOWN (a find that fails): the move copied what it could and KEPT its source, said as it is — not checked (${JSON.stringify(ck)}) — RED (that keep cut, a copy): the source removed`, { c: c.body, cr: cr.body });
      // (d)
      const ELSE = binWith(`case "$*" in *-exec*) printf x ;; *-print0*) printf '/elsewhere/s.sock\\0' ;; *) echo /elsewhere/s.sock ;; esac`);
      const STRICT_CUT = anchored(anchored(FILES, '!p.startsWith(top) || ', '', 'the remote prefix check'), "!all[0].startsWith(sp + '/') || ", '', 'this machine\'s prefix check');   // stale-pins: kept — the RED
      const dd = await run(LIVE, ELSE, 'moved', true, NAME_PACK), dr = await run(load(STRICT_CUT, `nostrict-${local}`), ELSE, 'moved', true, NAME_PACK);
      ok(dd.code === 200 && !!noteOf(dd.body, 'source_unchecked') && dd.srcX && dd.srcSock && dr.code === 400 && !/^in\//.test(String(dr.body && dr.body.params && dr.body.params.file)),
        `(d) a find naming a socket OUTSIDE ./<name>/ makes the count NOT KNOWN: the move kept its source (${JSON.stringify(noteOf(dd.body, 'source_unchecked'))}) — RED (the two prefix checks cut, a copy): refused naming «${dr.body && dr.body.params && dr.body.params.file}»`, { dd: dd.body, dr: dr.body });
      // 主开发 r13689 (round 305): (e) A CANCEL PRESSED WHILE A MOVE's COUNT RUNS (the count held by a find that waits) ends the road there —
      // nothing started, the source whole, «cancelled» — RED (that check cut, a copy): the move is answered by the socket's refusal instead.
      // (g) THE COUNT SCRIPT AS BUILT, under a real sh over the scene (another machine's pass): its lines read a count of 1 and the socket's
      // path — RED (the one-backslash form, round 305's must): find has no terminator, the script leaves with no count: NOT KNOWN.
      // (h) THE READING IS STRICT: a count line that is not digits alone, or a first count line that is not, reads NOT KNOWN (a move then
      // keeps its source, (c)) — RED (the digits' end cut, a copy): «VS-SOCKETS 1x» read as one
      {
        const realFind = String(cp.execFileSync('sh', ['-c', 'command -v find'], { encoding: 'utf8' })).trim();
        const hb = scene(), H = path.join(hb.d, 'count'), bin = path.join(hb.d, 'bin'); fs.mkdirSync(bin);
        fs.writeFileSync(path.join(bin, 'find'), `#!/bin/sh\n: > '${H}.held'; i=0; while [ ! -e '${H}.go' ] && [ $i -lt 1200 ]; do sleep 0.025; i=$((i+1)); done; exec '${realFind}' "$@"\n`, { mode: 0o755 });
        const HOLD = { PATH: `${bin}:${hb.e.PATH}` };
        const pressed = async (cht, tag) => { try { fs.rmSync(H + '.held', { force: true }); fs.rmSync(H + '.go', { force: true }); } catch { }
          const S = await sockScene(HOLD), d = path.join(S.s.d, 'into', 'moved'), op = { done: 0, total: 0, status: 'running', error: null, cancel: null, cancelAsked: false };
          try { const h = await held(() => transfer(cht, S.s, { src: S.src, dest: d, move: true, overwrite: false, local, op }), H); op.cancelAsked = true; fs.writeFileSync(H + '.go', ''); const r = await h.pending;
            return { held: h.held, code: r.code, body: r.body, srcX: fs.existsSync(path.join(S.src, 'x.txt')), srcSock: isSock(path.join(S.src, SOCKREL)), destThere: fs.existsSync(d), tag }; }
          finally { await new Promise((r) => S.srv.close(() => r())); } };
        const e = await pressed(LIVE, 'tip'), er = await pressed(load(anchored(FILES, "    if (move && op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was sent', cancelled: true });", '', 'the Cancel asked after the count'), `nocancel-${local}`), 'red');   // stale-pins: kept — the RED
        if (!e.held || !er.held) console.log(`    · ㉜ (e) SKIP — NOT FORMED (${local ? 'this machine' : 'another machine'}): the waiting find was never reached, so the Cancel could not be pressed inside the count`);
        else ok(e.code === 400 && e.body && e.body.cancelled === true && e.srcX && e.srcSock && !e.destThere && er.code === 400 && er.body && er.body.code === 'merge_stopped' && !er.body.cancelled,
          `(e) a Cancel pressed while the move's count ran ends the road there: «${e.body && e.body.error}», nothing started, the source whole — RED (that check cut, a copy): answered as the socket's refusal («${er.body && er.body.error}»)`, { e: e.body, er: er.body });
        const SK = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__sockets = { SOCKETS_REMOTE, socketsOf };   // the suite\'s own handle (this copy only)\n', tag)).__sockets;
        const SK_LIVE = SK(FILES, `sockets-${local}`);
        if (!local) {
          const g = await sockScene(), parent = path.dirname(g.src);
          const asBuilt = (k) => { try { return k.socketsOf(cp.execFileSync('sh', ['-c', RC_().remoteCommand(k.SOCKETS_REMOTE, [parent, NAME])], { env: g.s.e, encoding: 'utf8' }), NAME); } catch (x) { return { failed: (x && x.status) || String(x) }; } };
          const ONE = SK(anchored(FILES, '-exec printf x \\\\;) || exit 3;', '-exec printf x \\;) || exit 3;', 'the one-backslash form'), 'sockets-onebs');   // stale-pins: kept — the RED (round 305's must)
          const gb = asBuilt(SK_LIVE), gr = asBuilt(ONE); await new Promise((r) => g.srv.close(() => r()));
          ok(!!gb && gb.n === 1 && gb.rel === SOCKREL && !!gr && gr.failed === 3,
            `(g) the count script AS BUILT under a real sh over «${NAME}»: ${JSON.stringify(gb)} — RED (the one-backslash form): ${JSON.stringify(gr)} (find with no terminator: the script leaves by its exit 3, no count: NOT KNOWN)`, { gb, gr });
        }
        const LAX = SK(anchored(FILES, '/^VS-SOCKETS (\\d{1,9})$/', '/^VS-SOCKETS (\\d{1,9})/', 'the digits\' end'), `sockets-lax-${local}`);   // stale-pins: kept — the RED
        const reads = (k) => [k.socketsOf('VS-SOCKETS 1x\nVS-SOCKET-AT ./' + NAME + '/a.sock', NAME), k.socketsOf('VS-SOCKETS one\nVS-SOCKETS 1\nVS-SOCKET-AT ./' + NAME + '/a.sock', NAME), k.socketsOf(' VS-SOCKETS 1\nVS-SOCKET-AT ./' + NAME + '/a.sock', NAME), k.socketsOf('VS-SOCKETS 1\nVS-SOCKET-AT ./' + NAME + '/a.sock', NAME), k.socketsOf('VS-SOCKETS 0', NAME)];
        const h = reads(SK_LIVE), hr = reads(LAX);
        ok(h[0] === null && h[1] === null && h[2] === null && JSON.stringify(h[3]) === '{"n":1,"rel":"a.sock"}' && JSON.stringify(h[4]) === '{"n":0}' && hr[0] !== null,
          `(h) the reading is strict: «VS-SOCKETS 1x» ${JSON.stringify(h[0])}, a first count line that is not digits ${JSON.stringify(h[1])}, a line not at its start ${JSON.stringify(h[2])} — NOT KNOWN; the true form ${JSON.stringify(h[3])}, nought ${JSON.stringify(h[4])} — RED (the digits' end cut, a copy): «VS-SOCKETS 1x» read as ${JSON.stringify(hr[0])}`, { h, hr });
      }
    }
    // 主开发 r13934 / r13935: FORM H — THE NAME NEVER REACHES tar (the measure of 12-19, scripts/test-tar-names-probe.mjs, never lined: GNU tar
    // unquotes a backslash in any name it is handed, -C's too; busybox knows none of GNU's switches). (h1) four names — a backslash, a
    // leading minus, a line break, a backslash before n — each pasted under its own name to a name that stands nowhere (the plain road and
    // Replace's rename-in): it lands whole, its root's mode (0750) with it, no stage left; RED (the release's pack, the name on tar's command
    // line, a copy): the backslash names refused. (h2) a destination whose PATH holds a backslash: it lands; RED (the extract handed -C, a
    // copy): refused. (A) a root that is a LINK: carried as a link, its target as written — never followed, never refused where the release
    // copied it; onto a standing folder with Replace refused in the release's words, the folder untouched; a move removes its source link
    // after; RED (its road cut, a copy): not carried as the link. (C) another machine's rename-in: a name made at the destination in the
    // instant of the move (a stand-in mv makes it first) — refused by name, nothing of the stage in the person's folder; RED (the
    // file-number check cut, a copy): the copy NESTED inside it. (D) a folder its owner may not enter: refused by name, nothing landed.
    // (B) one FILE whose name holds a backslash rides the file road (cat, never tar): it lands whole
    console.log(`㉝ (${where}) 主开发 r13934 / r13935: FORM H — the name never reaches tar`);
    {
      const NAMES_H = [['a backslash', 'a\\b c'], ['a leading minus', '-lead'], ['a line break', 'nl\nname'], ['a backslash before n', 'x\\ny']];
      const paste = async (cht, name, { overwrite = false, destParent = 'into', env = {} } = {}) => {
        const s = scene(env), src = path.join(s.d, 'from', name); tree(src, { 'x.txt': 'new x\n', 'sub/y.txt': 'new y\n' }); fs.chmodSync(src, 0o750);
        const P = path.join(s.d, destParent); fs.mkdirSync(P, { recursive: true }); const dest = path.join(P, name);
        const r = await transfer(cht, s, { src, dest, overwrite, local });
        return { code: r.code, error: r.body && r.body.error, whole: read(path.join(dest, 'x.txt')) === 'new x\n' && read(path.join(dest, 'sub/y.txt')) === 'new y\n', mode: modeOf(dest), left: stages(P).length, P, dest, src };
      };
      const RED_PACK = load(anchored(anchored(FILES, "${dec('b', 2)}; ${PACK_INSIDE}`, [srcParent, base]));", "${dec('b', 2)}; cd \"$d\" && tar -cf - \"./$b\"`, [srcParent, base]));", 'the release pack there'), "srcChild = spawn('tar', ['-cf', '-', '.'], { cwd: sp });", "srcChild = spawn('tar', ['-cf', '-', './' + path.basename(sp)], { cwd: path.dirname(sp) });", 'the release pack here'), `h-relpack-${local}`);   // stale-pins: kept — the RED: the release's pack
      const h1 = []; for (const [what, n] of NAMES_H) for (const overwrite of [false, true]) h1.push({ what, overwrite, ...(await paste(LIVE, n, { overwrite })) });
      const h1r = []; for (const [what, n] of NAMES_H.filter(([, n]) => n.includes('\\'))) h1r.push({ what, ...(await paste(RED_PACK, n)) });
      ok(h1.every((x) => x.code === 200 && x.whole && x.mode === 0o750 && x.left === 0) && h1r.every((x) => !(x.code === 200 && x.whole)),
        `(h1) ${h1.map((x) => `${x.what}${x.overwrite ? ' (Replace)' : ''}: ${x.code === 200 && x.whole ? 'landed whole' : `NOT LANDED «${x.error}»`}, its root 0${x.mode.toString(8)}, ${x.left} stage(s) left`).join(' · ')} — RED (the release's pack, a copy): ${h1r.map((x) => `${x.what}: «${x.error}»`).join(' · ')}`, { h1, h1r });
      const RED_C = load(local ? anchored(FILES, "destChild = spawn('tar', ['-xf', '-'], { cwd: path.join(stageLocal, base) });", "destChild = spawn('tar', ['-xf', '-', '-C', path.join(stageLocal, base)]);", 'the extract handed -C here') : anchored(FILES, "( cd -- \"$g/$b\" && exec tar -xf - )", 'tar -xf - -C "$g/$b"', 'the extract handed -C there'), `h-minus-c-${local}`);   // stale-pins: kept — the RED: -C
      const h2 = await paste(LIVE, 'tree', { destParent: 'in\\to' }), h2r = await paste(RED_C, 'tree', { destParent: 'in\\to' });
      ok(h2.code === 200 && h2.whole && h2.left === 0 && !(h2r.code === 200 && h2r.whole),
        `(h2) a destination whose path holds a backslash: ${h2.code === 200 && h2.whole ? 'landed whole' : `NOT LANDED «${h2.error}»`} — RED (the extract handed -C, a copy): «${h2r.error}»`, { h2, h2r });
      // (A)
      const linkIs = (p) => { try { return fs.lstatSync(p).isSymbolicLink() ? fs.readlinkSync(p) : null; } catch { return null; } };
      const la = async (cht, { overwrite = false, stand = false, move = false } = {}) => { const s = scene(), from = path.join(s.d, 'from'); tree(path.join(from, 'target-dir'), { 't.txt': 't\n' }); fs.symlinkSync('target-dir', path.join(from, 'lnk'));
        const P = path.join(s.d, 'into'), dest = path.join(P, 'lnk'); fs.mkdirSync(P, { recursive: true }); if (stand) tree(dest, { 'keep.txt': 'k\n' });
        const r = await transfer(cht, s, { src: path.join(from, 'lnk'), dest, overwrite, move, local });
        return { code: r.code, error: r.body && r.body.error, link: linkIs(dest), srcLink: linkIs(path.join(from, 'lnk')), target: read(path.join(from, 'target-dir', 't.txt')), keep: read(path.join(dest, 'keep.txt')), inside: fs.existsSync(path.join(dest, 't.txt')) && !linkIs(dest) }; };
      const a1 = await la(LIVE), a2 = await la(LIVE, { overwrite: true }), a3 = await la(LIVE, { overwrite: true, stand: true }), a4 = await la(LIVE, { move: true });
      const ar = await la(load(anchored(FILES, "    if (linkTo != null) return carryLinkRoot(res, { inst, srcHost, src, destHost, destPath, base, linkTo, move, stands });\n", '', 'the linked root\'s road'), `h-nolink-${local}`));   // stale-pins: kept — the RED: the road cut
      ok(a1.code === 200 && a1.link === 'target-dir' && a1.srcLink === 'target-dir' && a2.code === 200 && a2.link === 'target-dir'
        && a3.code === 400 && /the copy of lnk is a link or a file: it is not merged into the folder/.test(String(a3.error)) && a3.keep === 'k\n' && a4.code === 200 && a4.link === 'target-dir' && a4.srcLink === null && a4.target === 't\n'
        && ar.link !== 'target-dir',
        `(A) a root that is a link: copied ${a1.link === 'target-dir' ? 'AS THE LINK, its target as written' : `NOT as the link (${JSON.stringify(a1)})`}; with Replace to no name ${a2.link === 'target-dir' ? 'the link' : 'NOT the link'}; with Replace onto a standing folder «${a3.error}», the folder ${a3.keep === 'k\n' ? 'untouched' : 'CHANGED'}; a move: the link there, the source link ${a4.srcLink === null ? 'removed' : 'KEPT'}, its target folder ${a4.target === 't\n' ? 'untouched' : 'CHANGED'} — RED (its road cut, a copy): ${ar.code === 200 ? (ar.inside ? 'the link FOLLOWED: the target\'s files landed as a folder' : 'landed otherwise') : `refused «${ar.error}»`}`, { a1, a2, a3, a4, ar });
      // 主开发 r13936 (THE MUST): a LINK to a folder MOVED between two machines, its source named with a TRAILING SLASH, the far removal run AS
      // BUILT (rm -rf through the builder, under a real sh): the link lands, its target as written, the source LINK is gone, and THE FOLDER IT
      // POINTED TO STANDS WHOLE — RED (the door's strip cut, a copy: the release's form): the far «rm -rf lnk/» EMPTIES that folder
      if (local) console.log('    · ㉝ (A) the trailing slash: THIS machine\'s link road removes the link by its own stripped name (unlink) — the far removal is the one the release reached');
      else {
        const ms = async (cht) => { const s = scene({ REAL_REMOVE: '1' }), from = path.join(s.d, 'from'); tree(path.join(from, 'target-dir'), { 't.txt': 't\n', 'u.txt': 'u\n' }); fs.symlinkSync('target-dir', path.join(from, 'lnk'));
          const P = path.join(s.d, 'into'), dest = path.join(P, 'lnk'); fs.mkdirSync(P, { recursive: true });
          const r = await transfer(cht, s, { src: path.join(from, 'lnk') + '/', dest, overwrite: false, move: true, local });
          return { code: r.code, error: r.body && r.body.error, link: linkIs(dest), srcLink: linkIs(path.join(from, 'lnk')), folder: fs.existsSync(path.join(from, 'target-dir')) ? fs.readdirSync(path.join(from, 'target-dir')).sort() : null }; };
        const a5 = await ms(LIVE), a5r = await ms(load(anchored(FILES, "const srcAtDoor = (req) => { const b = req && req.body; if (b && typeof b.src === 'string') b.src = slashesOffAtDoor(b.src); };", 'const srcAtDoor = () => { };', 'the door\'s strip'), 'h-nodoor'));   // stale-pins: kept — the RED: the release's form
        ok(a5.code === 200 && a5.link === 'target-dir' && a5.srcLink === null && JSON.stringify(a5.folder) === '["t.txt","u.txt"]' && JSON.stringify(a5r.folder) !== '["t.txt","u.txt"]',
          `(A) r13936: a link moved between machines named «lnk/»: the link there (${a5.link}), the source link ${a5.srcLink === null ? 'gone' : 'STANDS'}, the folder it pointed to ${JSON.stringify(a5.folder)} — RED (the door's strip cut, a copy: the release's form): that folder ${JSON.stringify(a5r.folder)} (the far rm -rf of «lnk/»)`, { a5, a5r });
      }
      // (C) the far rename-in's window
      if (local) console.log('    · ㉝ (C) THIS machine renames by fs.rename, which never nests (a folder standing there answers ENOTEMPTY or is replaced empty): the window is the far mv\'s');
      else {
        const base0 = scene(), BIN0 = base0.e.PATH.split(':')[0], race = path.join(base0.d, 'race'); fs.mkdirSync(race);
        fs.writeFileSync(path.join(race, 'mv'), '#!/bin/sh\nfor last; do :; done\ncase "$last" in *"/$MV_RACE_ON") [ -e "$last" ] || mkdir -p -- "$last" ;; esac\nexec "$NEXT_MV" "$@"\n', { mode: 0o755 });
        const env = { PATH: `${race}:${base0.e.PATH}`, NEXT_MV: path.join(BIN0, 'mv'), MV_RACE_ON: 'tree' };
        const RED_W = load(anchored(anchored(FILES, "if [ \"$(inode_of \"$t\")\" = \"$ci\" ]; then :; else cn=$t/$b; [ \"$(inode_of \"$cn\")\" = \"$ci\" ] && rm -rf -- \"$cn\"; rm -rf -- \"$g\"; printf \"%s\\\\n\" \"a name was made at $D meanwhile: nothing was copied\" >&2; exit 3; fi; ", '', 'the far window check'), "if [ \"$(inode_of \"$T\")\" = \"$ci\" ]; then :; else cn=$T/$B; [ \"$(inode_of \"$cn\")\" = \"$ci\" ] && rm -rf -- \"$cn\"; said \"a name was made at $D meanwhile: nothing was copied\"; exit 3; fi; ", '', 'the merge window check'), 'h-nowindow');   // stale-pins: kept — the RED
        const c = [];
        for (const overwrite of [false, true]) { const t = await paste(LIVE, 'tree', { overwrite, env }), r = await paste(RED_W, 'tree', { overwrite, env });
          c.push({ overwrite, code: t.code, error: t.error, made: fs.existsSync(t.dest) ? fs.readdirSync(t.dest) : null, left: t.left, nested: fs.existsSync(path.join(r.dest, 'tree', 'x.txt')), rcode: r.code }); }
        ok(c.every((x) => x.code === 400 && /a name was made at .* meanwhile: nothing was copied/.test(String(x.error)) && Array.isArray(x.made) && x.made.length === 0 && x.left === 0 && x.nested),
          `(C) a name made in the instant of the far rename-in — ${c.map((x) => `${x.overwrite ? 'Replace' : 'the plain road'}: «${x.error}», the name made there holds ${JSON.stringify(x.made)}, ${x.left} stage(s) left`).join(' · ')} — RED (the file-number check cut, a copy): the copy NESTED inside it (${c.map((x) => x.nested).join(' / ')})`, c);
      }
      // 主开发 r13936 (1): THE ONE CORNER NOT HELD BY CONSTRUCTION — the landing makes the copy's root before the extract, so an archiver that
      // took an EMPTY stream for an archive would land an EMPTY folder where the release landed nothing. MEASURED on both archivers here: a
      // pack that fails before its first byte (a folder its owner may not enter) lands NOTHING at the destination — the far landing (no
      // Replace) and the merge (Replace) — with GNU tar extracting, and busybox tar where it stands (its tar applet as the far tar)
      if (local || ROOTED) console.log(`    · ㉝ (E) SKIP — ${ROOTED ? 'run as root, a folder its owner may not enter is entered all the same' : 'THIS machine extracts with its own GNU tar: (D) holds it'}`);
      else {
        const bbList = cp.spawnSync('busybox', ['--list'], { encoding: 'utf8' }), BB = bbList.status === 0 && String(bbList.stdout).split('\n').includes('tar');
        const xs = [['GNU tar', null], ...(BB ? [['busybox tar', 'busybox']] : [])];
        if (!BB) console.log('    · ㉝ (E) busybox tar: NOT FORMED here — no busybox with its tar applet on this machine (read on the machine that holds one)');
        const e = [];
        for (const [who, bb] of xs) for (const overwrite of [false, true]) {
          const base0 = scene(), bin = path.join(base0.d, 'xbin'); fs.mkdirSync(bin);
          if (bb) fs.writeFileSync(path.join(bin, 'tar'), '#!/bin/sh\nexec busybox tar "$@"\n', { mode: 0o755 });
          const s = scene({ PATH: `${bin}:${base0.e.PATH}` }), src = path.join(s.d, 'from', 'shut'); tree(src, { 'x.txt': 'x\n' }); fs.chmodSync(src, 0o000);
          const P = path.join(s.d, 'into'); fs.mkdirSync(P, { recursive: true });
          const r = await transfer(LIVE, s, { src, dest: path.join(P, 'shut'), overwrite, local }); fs.chmodSync(src, 0o755);
          e.push({ who, overwrite, code: r.code, there: fs.existsSync(path.join(P, 'shut')), left: stages(P).length, error: r.body && r.body.error });
        }
        ok(e.every((x) => x.code === 400 && !x.there && x.left === 0),
          `(E) a pack that fails before its first byte lands NOTHING — ${e.map((x) => `${x.who}, ${x.overwrite ? 'the merge' : 'the far landing'}: ${x.there ? 'A FOLDER STANDS' : 'nothing there'}, ${x.left} stage(s) left («${x.error}»)`).join(' · ')}`, e);
      }
      // (D)
      if (ROOTED) console.log('    · ㉝ (D) SKIP — run as root, a folder its owner may not enter is entered all the same');
      else {
        const s = scene(), src = path.join(s.d, 'from', 'shut'); tree(src, { 'x.txt': 'x\n' }); fs.chmodSync(src, 0o000);
        const P = path.join(s.d, 'into'); fs.mkdirSync(P, { recursive: true });
        const r = await transfer(LIVE, s, { src, dest: path.join(P, 'shut'), overwrite: false, local }); fs.chmodSync(src, 0o755);
        ok(r.code === 400 && !fs.existsSync(path.join(P, 'shut')) && stages(P).length === 0 && (local ? /could not be started|EACCES|permission/i.test(String(r.body && r.body.error)) : /may not be entered there: nothing was copied/.test(String(r.body && r.body.error))),
          `(D) a folder its owner may not enter: refused «${r.body && r.body.error}», nothing landed, no stage left`, r.body);
      }
      // (B)
      { const s = scene(), name = 'a\\b c', src = path.join(s.d, 'from', name); tree(path.dirname(src), { [name]: 'one file\n' }); const P = path.join(s.d, 'into'); fs.mkdirSync(P, { recursive: true });
        const r = await transfer(LIVE, s, { src, dest: path.join(P, name), overwrite: false, local });
        ok(r.code === 200 && read(path.join(P, name)) === 'one file\n', `(B) one FILE named «a\\b c» rides the file road (cat, never tar): ${r.code === 200 ? 'landed whole' : `«${r.body && r.body.error}»`}`, r.body); }
    }
  }
  console.log('⑭ another machine: a file that cannot be moved in (a full disk): «landed N of M», the stage removed, what landed stays');
  {
    const { s, src, P } = sceneOf({ MV_FAIL_ON: 'y.txt' }), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, s, { src, dest: site, move: true });
    const NO_COUNT = anchored(FILES, "    'if [ -e \"$K/stop\" ] || [ \"$n\" -ne \"$m\" ]; then say \"VS-MERGE $n $m\"; exit 4; fi',\n", '', 'the merge\'s count');
    const r = sceneOf({ MV_FAIL_ON: 'y.txt' }), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
    const red = await transfer(load(NO_COUNT, 'no-count'), r.s, { src: r.src, dest: site0, move: true });
    ok(res.code === 400 && /^landed \d of 2 in .*sub\/y\.txt: could not be moved into place/.test(String(res.body && res.body.error)) && fs.existsSync(src) && !stages(site).length && !stages(P).length
      && red.code === 200 && !fs.existsSync(r.src) && !fs.existsSync(path.join(site0, 'sub', 'y.txt')),
      `«${res.body && res.body.error}», the source kept; RED (the count's check cut, in a copy): «done», and the MOVE removed its source — sub/y.txt LOST`, { res: res.body, red: red.body });
  }
  console.log('⑮ the merge synced as slice 1 syncs: the stage (inside the folder) before any name, then the parent (and a standing mount point\'s own); RED: the syncs cut');
  {
    const { s, src, P } = sceneOf(), site = path.join(P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, s, { src, dest: site });
    const syncs = s.log().filter((l) => l.startsWith('sync'));
    const NO_SYNC = anchored(anchored(FILES, '\'{ ( cd -- "$S/$B" && exec tar -xf - ) && sync_tree "$S"; } || exit 1\',', '\'{ ( cd -- "$S/$B" && exec tar -xf - ); } || exit 1\',', 'the stage\'s sync'), 'sync_tree "$P" && ${ownFs} || { say "VS-MERGE $n $m"; exit 6; }; ', '', 'the merge\'s sync');
    const r = sceneOf(), site0 = path.join(r.P, 'site'); tree(site0, { 'keep.txt': 'k\n' }); await transfer(load(NO_SYNC, 'no-sync'), r.s, { src: r.src, dest: site0 });
    ok(res.code === 200 && syncs.join(' · ') === 'sync -f -- D/into/site/.vs-partial-S · sync -f -- D/into' && !r.s.log().some((l) => l.startsWith('sync')), `synced: ${syncs.join(' · ')}; RED (both cut, in a copy): no sync at all`, s.log());
  }
  console.log('⑯ another machine, r6076 (1)(a): a LINK planted at the stage\'s own name — the stage is made exclusively: refused, nothing written through it');
  {
    const FIXED = anchored(FILES, "rnd: require('crypto').randomBytes(6).toString('hex')", "rnd: 'abcdef012345'", 'the hub\'s random stage name (fixed in this copy, to plant at it)');
    const plant = (sc) => { const site = path.join(sc.P, 'site'), away = path.join(sc.s.d, 'away'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' }); fs.mkdirSync(away); fs.symlinkSync(away, path.join(site, '.vs-partial-abcdef012345')); return { site, away }; };
    const a = sceneOf(), { site, away } = plant(a);
    const res = await transfer(load(FIXED, 'fixed-name'), a.s, { src: a.src, dest: site });
    const b = sceneOf(), { site: site0, away: away0 } = plant(b);
    await transfer(load(anchored(FIXED, 'mkdir -- "$st" || exit 1; S=$st; ', 'mkdir -p -- "$st" || exit 1; S=$st; ', 'the stage made exclusively'), 'fixed-name-p'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 400 && !fs.readdirSync(away).length && fs.lstatSync(path.join(site, '.vs-partial-abcdef012345')).isSymbolicLink() && read(path.join(site, 'x.txt')) === 'old x\n' && fs.existsSync(path.join(away0, 'tree')),
      `refused («${res.body && res.body.error}»), the folder the link names empty, the link standing, x.txt as it was; RED (mkdir -p, in a copy): the archive opened THROUGH the link, in the folder it names`, res.body);
  }
  console.log('⑰ another machine, r6159: a destination under `~` — the probe and every command name that machine\'s home, never a literal ./~');
  {
    const s = scene(), src = path.join(s.d, 'from', 'tree'), site = path.join(s.d, 'into', 'site'); tree(src, { 'x.txt': 'new x\n', 'sub/y.txt': 'new y\n' }); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const asked = await transfer(LIVE, s, { src, dest: '~/into/site', overwrite: false });   // no Replace: the probe's answer is the page's question
    const askedOld = await (async () => { const q = scene(), qs = path.join(q.d, 'into', 'site'); tree(path.join(q.d, 'from', 'tree'), { 'x.txt': 'new x\n' }); tree(qs, { 'keep.txt': 'k\n' });
      const OLDP = anchored(FILES, "  const exists = async (host, p) => (host ? inst.standsAt(host, p) : fs.promises.lstat(safePath(p)).then(() => true, (e) => { if (e && e.code === 'ENOENT') return false; throw e; }));",
        "  const exists = async (host, p) => host ? await inst._run(host, `[ -e ${require('../remote-fs').shq(p)} ]`, { unbuilt: true }).then(() => true, () => false) : fs.existsSync(safePath(p));", 'the release\'s probe');   // stale-pins: kept (the RED: the release's line)
      return { r: await transfer(load(OLDP, 'old-probe-home'), q, { src: path.join(q.d, 'from', 'tree'), dest: '~/into/site', overwrite: false }), nested: fs.existsSync(path.join(qs, 'tree')) }; })();
    const res = await transfer(LIVE, s, { src, dest: '~/into/site' });
    const SHQ = anchored(FILES, "${dec('xB', 1)}; ${dec('xP', 2)}; ${atHome('xP')}; ${dec('xT', 3)}; ${atHome('xT')};", "${dec('xB', 1)}; ${dec('xP', 2)}; ${dec('xT', 3)};", 'the paths read as written, no home resolved (B-3972 (ii-b): the builder\'s form resolves it inside the script)');
    const r = scene(), rSrc = path.join(r.d, 'from', 'tree'), rSite = path.join(r.d, 'into', 'site'); tree(rSrc, { 'x.txt': 'new x\n' }); tree(rSite, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const red = await transfer(load(SHQ, 'shq-paths'), r, { src: rSrc, dest: '~/into/site' });
    // 主开发 r13934 FORM H: the far landing now judges the name itself (a name that stands is refused by name), so the release's probe no
    // longer NESTS the copy — it asks no question and the copy goes on, refused only by the landing's own check (the release: nested)
    const LANDED_NOT = /a name was made at .* meanwhile: nothing was copied/;
    ok(asked.code === 409 && asked.body && asked.body.error === 'exists' && askedOld.r.code === 400 && LANDED_NOT.test(String(askedOld.r.body && askedOld.r.body.error)) && !askedOld.nested
      && res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n' && read(path.join(site, 'keep.txt')) === 'k\n' && !fs.existsSync(path.join(s.d, '~')) && !stages(site).length
      && red.code === 200 && read(path.join(rSite, 'x.txt')) === 'old x\n' && read(path.join(r.d, '~', 'into', 'site', 'x.txt')) === 'new x\n',
      `without Replace the probe found that machine's ~/into/site: the page's question (409); with it, merged there, no ./~ made; RED (the release's probe, in a copy): no question — the copy went on, refused only by the landing's own check («${askedOld.r.body && askedOld.r.body.error}»; the release NESTED it as site/tree); RED (the release's quoting of the paths, in a copy): the copy LANDED in a literal ./~/into/site`, { res: res.body, red: red.body, askedOld: askedOld.r.body });
  }
  console.log('⑱ another machine, r6159: a probe that cannot run is SAID — never read as «nothing stands there»');
  {
    const s = scene({ PROBE_FAIL: '1' }), src = path.join(s.d, 'from', 'tree'), site = path.join(s.d, 'into', 'site'); tree(src, { 'x.txt': 'new x\n' }); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, s, { src, dest: site, overwrite: false });
    const OLD_PROBE = anchored(FILES, "  const exists = async (host, p) => (host ? inst.standsAt(host, p) : fs.promises.lstat(safePath(p)).then(() => true, (e) => { if (e && e.code === 'ENOENT') return false; throw e; }));",
      "  const exists = async (host, p) => host ? await inst._run(host, `[ -e ${require('../remote-fs').shq(p)} ]`, { unbuilt: true }).then(() => true, () => false) : fs.existsSync(safePath(p));", 'the release\'s probe');   // stale-pins: kept (the RED: the release's line)
    const r = scene({ PROBE_FAIL: '1' }), rSrc = path.join(r.d, 'from', 'tree'), rSite = path.join(r.d, 'into', 'site'); tree(rSrc, { 'x.txt': 'new x\n' }); tree(rSite, { 'keep.txt': 'k\n' });
    const red = await transfer(load(OLD_PROBE, 'old-probe'), r, { src: rSrc, dest: rSite, overwrite: false });
    ok(res.code === 400 && /Connection refused/.test(String(res.body && res.body.error)) && JSON.stringify(fs.readdirSync(site)) === '["keep.txt"]'
      && red.code === 400 && /a name was made at .* meanwhile: nothing was copied/.test(String(red.body && red.body.error)) && !fs.existsSync(path.join(rSite, 'tree')),
      `said: «${res.body && res.body.error}», the folder untouched; RED (the release's probe, in a copy): a failure read as «absent» — no question asked, the copy went on and only the landing's own check (FORM H) refused it («${red.body && red.body.error}»; the release NESTED it as site/tree)`, { res: res.body, red: red.body });
  }
  console.log('㉓ another machine, M-3: an extract that fails (its stage\'s sync) with a read-only folder in the copy — the stage removed whole');
  if (ROOTED) console.log('    · ㉓ SKIP — run as root, a read-only folder refuses nothing');
  else {
    const plant = (sc) => { const site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); tree(sc.src, { 'ro/z.txt': 'z\n' }); fs.chmodSync(path.join(sc.src, 'ro'), 0o555); return site; };
    const a = sceneOf({ SYNC_FAIL_ON: '.vs-partial' }), site = plant(a);
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site });
    const NO_OPEN = anchored(FILES, 'chmod -R u+rwx -- "$S" 2>/dev/null; ', '', 'the remote stage opened before its removal');
    const b = sceneOf({ SYNC_FAIL_ON: '.vs-partial' }), site0 = plant(b);
    await transfer(load(NO_OPEN, 'no-open-remote'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 400 && /Input\/output error/.test(String(res.body && res.body.error)) && !stages(site).length && JSON.stringify(fs.readdirSync(site)) === '["keep.txt"]' && stages(site0).length === 1,
      `«${res.body && res.body.error}», the stage gone with its read-only folder; RED (the opening cut, in a copy): the stage LEFT in the person's folder`, res.body);
  }
  console.log('㉔ M-4: a LINK planted at the destination while the archive opens — another machine refuses it by name (the front check again), nothing written through; this machine\'s rename never follows it');
  for (const local of [false, true]) {
    const run = async (cht, tag) => {
      const H = path.join(ROOT, `hold-m4-${tag}`), { s, src, P } = sceneOf(local ? {} : { TAR_HOLD: H }), site = path.join(P, 'site'), away = path.join(s.d, 'away'); fs.mkdirSync(away);
      const h = await held(() => transfer(cht, s, { src, dest: site, local, penv: local ? { TAR_HOLD: H } : {} }), H);
      fs.symlinkSync(away, site); fs.writeFileSync(H + '.go', '');
      return { res: await h.pending, away, held: h.held, P };
    };
    const live = await run(LIVE, `live-${local}`);
    const AGAIN = local ? null : anchored(FILES, "    'tcheck',\n    // M1:", '    // M1:', 'the front check again after the extract');
    const red = AGAIN ? await run(load(AGAIN, 'no-again'), 'red') : null;
    ok(live.held && live.res.code === 400 && !fs.readdirSync(live.away).length && !stages(live.P).length && (local ? /ENOTDIR|not a directory/i.test(String(live.res.body && live.res.body.error)) : /a link stands at .*site: a folder is not copied over it/.test(String(live.res.body && live.res.body.error)))
      && (!red || fs.readdirSync(red.away).length > 0),
      `${local ? 'THIS machine' : 'another machine'}: «${live.res.body && live.res.body.error}», the folder the link names untouched${red ? '; RED (the check again cut, in a copy): merged THROUGH the link into the folder it names' : ' (rename(2) replaces no folder through a link: a witness, no guard to cut)'}`, { res: live.res.body, red: red && red.res.body });
  }
  console.log('㉕ another machine, M-2: a login shell that is zsh (a Mac\'s) — the merge runs under sh, a glob that matches nothing never ends it');
  if (!ZSH) console.log('    · ㉕ SKIP — no zsh on this machine to stand in for a Mac\'s login');
  else {
    const a = sceneOf({ SSH_LOGIN: ZSH }), site = path.join(a.P, 'site'); tree(site, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site });
    const BARE = anchored(FILES, "'--', RC.remoteCommand(`${dec('xB', 1)};", "'--', ((sc, a) => `set -- ${a.map(require('../remote-fs').shq).join(' ')}; ${sc}`)(`${dec('xB', 1)};", 'the merge under sh (B-3972 (ii-b): the builder\'s form; the red hands the login shell the script bare)');
    const b = sceneOf({ SSH_LOGIN: ZSH }), site0 = path.join(b.P, 'site'); tree(site0, { 'x.txt': 'old x\n', 'keep.txt': 'k\n' });
    const red = await transfer(load(BARE, 'bare-login'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(site).length && red.code === 400 && read(path.join(site0, 'x.txt')) === 'old x\n',
      `merged under a zsh login; RED (the command handed to the login shell bare, in a copy): REFUSED («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
  }
  console.log('㉖ THIS machine, M-6 (r6076 (1)(d)): across file systems (every rename made to answer EXDEV, in a copy) — copied beside its name, synced, renamed over it; a link lands as a link');
  {
    const EXDEV = anchored(SFW, "        if (same) { try { fs.renameSync(sp, dp); moved = true; } catch (e) { if (e.code !== 'EXDEV') throw e; } }", "        if (same) { try { throw Object.assign(new Error('EXDEV: cross-device link not permitted'), { code: 'EXDEV' }); } catch (e) { if (e.code !== 'EXDEV') throw e; } }", 'every rename across file systems (a plant, the worker\'s)');
    const plant = (sc) => { const site = path.join(sc.P, 'site'); tree(site, { 'x.txt': 'old x\n', 'ln.txt': 'a file the person keeps\n', 'keep.txt': 'k\n' }); fs.symlinkSync('x.txt', path.join(sc.src, 'ln.txt')); return site; };
    const a = sceneOf(), site = plant(a);
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site, local: true, W: worker(EXDEV, 'w-exdev') });
    const OLD_CP = anchored(EXDEV, /          if \(sl\.isFile\(\)\) \{ const part = stagePart\(sp, dp, t\);[\s\S]*?else throw kindNotCopied\(sp, sl\);[^\n]*\n/, '          fs.cpSync(sp, dp, { force: true, verbatimSymlinks: true });\n', 'the earlier cross-device road (cp over the name)');
    const b = sceneOf(), site0 = plant(b);
    const red = await transfer(LIVE, b.s, { src: b.src, dest: site0, local: true, W: worker(OLD_CP, 'w-exdev-cp') });
    ok(res.code === 200 && read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n' && fs.lstatSync(path.join(site, 'ln.txt')).isSymbolicLink() && read(path.join(site, 'keep.txt')) === 'k\n' && !stages(site).length
      && red.code === 400,
      `landed across file systems, the link as a link, nothing left beside a name; RED (cp over the name, in a copy): a link onto a standing file REFUSED («${red.body && red.body.error}»)`, { res: res.body, red: red.body });
  }
  console.log('㉗ THIS machine: each file synced before its rename — a sync that fails stops the merge by name; a file system that does not do a sync lands, said once');
  {
    const DOOR = "try { fs.fsyncSync(fd); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a folder merged from another machine'";
    const failing = (code) => anchored(SFW, DOOR, `try { throw Object.assign(new Error('${code}: made up, fsync'), { code: '${code}' }); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a folder merged from another machine'`, `a sync that answers ${code} (a plant)`);
    const EIO = failing('EIO'), EINVAL = failing('EINVAL');
    // a ceiling, never the judge: a copy that never answers is said by its tag (an unsettled wait would end the suite with no word)
    const ceiling = (p, tag) => { let t = null; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`㉗ ${tag}: no answer within 60 s`)), 60000); })]).finally(() => clearTimeout(t)); };
    const go = async (text, tag) => { const sc = sceneOf(), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); const heard = [], w0 = console.warn; console.warn = (...x) => heard.push(x.join(' ')); try { return { res: await ceiling(transfer(LIVE, sc.s, { src: sc.src, dest: site, local: true, W: worker(text, `w-${tag}`) }), tag), site, heard }; } finally { console.warn = w0; } };
    const eio = await go(EIO, 'sync-eio'), eio0 = await go(anchored(EIO, '        if (o.syncFirst && sl.isFile()) synced(sp);\n', '', 'the sync before the rename'), 'sync-eio-cut');
    const inv = await go(EINVAL, 'sync-einval'), inv0 = await go(anchored(EINVAL, "'a folder merged from another machine', (l) => console.warn(`[safe-fs] ${l}`))) fault = se;", "'a folder merged from another machine', (l) => console.warn(`[safe-fs] ${l}`)) || true) fault = se;", 'the door: a sync not done lands'), 'sync-einval-cut');
    ok(eio.res.code === 400 && /^landed 0 of 2 in .*: (x\.txt|sub\/y\.txt): EIO: made up, fsync/.test(String(eio.res.body && eio.res.body.error)) && eio0.res.code === 200
      && inv.res.code === 200 && read(path.join(inv.site, 'x.txt')) === 'new x\n' && inv.heard.filter((l) => l.includes('a folder merged from another machine: its file system does not do a sync (EINVAL)')).length === 1 && inv0.res.code === 400,
      `EIO: «${eio.res.body && eio.res.body.error}»; RED (the sync cut, in a copy): landed unsynced; EINVAL: landed, said once («${inv.heard[0] || ''}»); RED (the door's landing cut, in a copy): refused`, { eio: [eio.res.code, eio.res.body], eio0: [eio0.res.code, eio0.res.body], inv: [inv.res.code, inv.res.body, read(path.join(inv.site, 'x.txt'))], heard: inv.heard, inv0: [inv0.res.code, inv0.res.body] });
  }
} finally { unlock(ROOT); fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
