#!/usr/bin/env node
// test-folder-copy-merge-ends — test-folder-copy-merge's sections ㉘ to ⑲, moved word for word in their old order (B-7e49, 主开发
// r11429; lane bl-tests-a, 2026-12-12): a link at a file's name removed only when it names a folder, the made folders' modes put back
// deepest first, every name said by printf, a landing whose file system's sync failed, the source's read failing after the merge, a
// Cancel during this machine's merge, a signal in the other machine's merge, THE DOOR, a refused file copy closing its reader, the
// Cancels' summaries and words, a transfer that writes only into the file it made (㊷b), the source ending badly after a whole archive,
// a link inside the standing folder, a landing past its deadline, an earlier stage at the copy's top, a Cancel while the check is held,
// whose failure in any language, law (B) — a move never removes a source its own destination stands in — and the page's one sentence
// before the press. They read the head (the stand-in machine, the route's and the worker's copies, the transfer harness) from the one
// world scripts/folder-copy-merge-world.mjs. Each leg keeps its RED, or says it is a witness.
// Run: node scripts/test-folder-copy-merge-ends.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { anchored } from './scratch.mjs';
import { REPO, require, ok, report, MC, ROOT, GNU_TAR, ROOTED, FILES_REL, FILES, load, LIVE, SFW, worker, W_LIVE, redOf, transfer, release, tree, read, stages, modeOf, unlock, turn, held, sceneOf } from './folder-copy-merge-world.mjs';   // THE ONE WORLD of the suite and its fast twin (B-7e49, 主开发 r11429)

const mod = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__fms = folderMergeScript; module.exports.__ST = SYNC_TREE;   // the suite\'s own handles (this copy only)\n', tag));
const BIG = Buffer.alloc(2 * 1024 * 1024, 120);   // over a pipe's buffer: a writer that refused at once meets it as EPIPE
const PART = /\.vs-partial(?:-[0-9]+-[a-z0-9]+-[a-z0-9]*)?$/;   // a FILE's partial: its call's own tag (主开发 r6846), or 2.369.427's bare name (the REDs' copies)
// B-7e49 (主开发 r8972 / r9218, lane bl-ci): AN ABSENCE ENDS ON THE ROAD's OWN TERMINAL FACT, then this quiet window — never a ceiling
// of turns waited out for an effect a red copy never makes (㊲'s red: the refusal's answer; ㊷'s bound red: the partial's close)
const FACT_QUIET_MS = 300;
try {
  console.log('㉘ another machine, r6340 (1): a link at a file\'s name is removed only when it names a FOLDER — a link to a file stays when its mv fails');
  {
    const plant = (sc) => { const site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n', 'target.txt': 'the person\'s target\n' }); fs.symlinkSync('target.txt', path.join(site, 'x.txt')); return site; };
    const a = sceneOf({ MV_FAIL_ON: 'x.txt' }), site = plant(a);
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site });
    const ALL = anchored(FILES, 'if [ -L "$q" ] && [ -d "$q" ]; then rm -f -- "$q"', 'if [ -L "$q" ]; then rm -f -- "$q"', 'only a link to a folder removed');   // stale-pins: kept (the RED: round 2's line)
    const b = sceneOf({ MV_FAIL_ON: 'x.txt' }), site0 = plant(b);
    await transfer(load(ALL, 'rm-every-link'), b.s, { src: b.src, dest: site0 });
    ok(res.code === 400 && fs.lstatSync(path.join(site, 'x.txt')).isSymbolicLink() && read(path.join(site, 'target.txt')) === 'the person\'s target\n' && !fs.existsSync(path.join(site0, 'x.txt')),
      `the mv refused («${res.body && res.body.error}»): the link to a file STAYS; RED (every link removed first, in a copy): the link LOST`, res.body);
  }
  console.log('㉙ r6340 (2): the made folders\' modes put back DEEPEST FIRST — a folder closed to its owner (no enter bit) leaves its children their own modes');
  if (ROOTED || !GNU_TAR) console.log(`    · ㉙ SKIP — ${ROOTED ? 'run as root, a closed folder closes nothing' : 'no GNU tar --mode to form the archive'}`);
  else {
    const run = async (cht, tag, local, order = '') => {
      const sc = sceneOf({ TAR_C_MODE: 'u-x', ...(order ? { FIND_ORDER: order } : {}) }), site = path.join(sc.P, 'site'); tree(sc.src, { 'a/b/z.txt': 'z\n' }); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(cht, sc.s, { src: sc.src, dest: site, local, penv: local ? { TAR_C_MODE: 'u-x' } : {} });
      const a = path.join(site, 'a'), ma = modeOf(a); if (fs.existsSync(a)) fs.chmodSync(a, 0o700);
      return { res, ma, mb: modeOf(path.join(a, 'b')) };
    };
    // r6805 (the hosted proof's red): round 2's line is red only when made/a lists its record BEFORE the folder b (a closed first, a/b out of
    // reach) — a listing order the disk chooses; the hosted runner's listed b first. Both orders are PLACED now (FIND_ORDER, above)
    const live = await run(LIVE, 'deep', false, 'parent'), liveC = await run(LIVE, 'deep-child', false, 'child'), here = await run(LIVE, 'deep-here', true);
    const PRE = anchored(FILES, /    `if \[ -d "\$K\/made" \]; then d=\$\(find [^\n]*\n/, "    `if [ -d \"$K/made\" ]; then find \"$K/made\" -type f -name '.vs-mode-*' -exec sh -c '${MODES}' sh \"$T\" \"$K\" {} +; fi`,\n", 'the modes in find\'s own order (round 2; B-3972 (ii-b): its «!» an if, the builder\'s alphabet)');   // stale-pins: kept (the RED: round 2's line)
    const red = await run(load(PRE, 'pre-order'), 'pre', false, 'parent'), redC = await run(load(PRE, 'pre-order'), 'pre-child', false, 'child');
    ok(live.res.code === 200 && (live.ma & 0o100) === 0 && (live.mb & 0o100) === 0 && liveC.res.code === 200 && (liveC.ma & 0o100) === 0 && (liveC.mb & 0o100) === 0 && here.res.code === 200 && (here.mb & 0o100) === 0
      && red.res.code === 200 && (red.mb & 0o100) !== 0 && redC.res.code === 200 && (redC.mb & 0o100) === 0,
      `another machine, find's order placed: a 0${live.ma.toString(8)}, a/b 0${live.mb.toString(8)} (a record before its children) and a 0${liveC.ma.toString(8)}, a/b 0${liveC.mb.toString(8)} (after) — both closed as the copy's; this machine: a/b 0${here.mb.toString(8)} (a witness: its finally runs in reverse); RED (find's order, round 2's line): a record first — a/b kept 0${red.mb.toString(8)}, its chmod could not reach it; children first (the hosted runner's order) — 0${redC.mb.toString(8)}, the line happened to close it`, { live: live.res.body, red: red.res.body });
  }
  console.log('㉚ r6340 (3): every sentence with a name is printf\'s — a destination holding a backslash sequence is said whole (dash\'s echo reads it)');
  {
    const plant = (sc) => { const t = path.join(sc.P, 'site\\cX'); fs.writeFileSync(t, 'a file the person keeps\n'); return t; };
    const a = sceneOf(), t = plant(a), res = await transfer(LIVE, a.s, { src: a.src, dest: t });
    const ECHO = anchored(FILES, `'say() { printf "%s\\\\n" "$*"; }; said() { printf "%s\\\\n" "$*" >&2; }',`, `'say() { echo "$*"; }; said() { echo "$*" >&2; }',`, 'the words through printf');
    const b = sceneOf(), t0 = plant(b), red = await transfer(load(ECHO, 'echo-words'), b.s, { src: b.src, dest: t0 });
    ok(res.code === 400 && String(res.body && res.body.error).endsWith('site\\cX: a folder is not copied over it') && red.code === 400 && !String(red.body && red.body.error).endsWith(': a folder is not copied over it'),
      `«${res.body && res.body.error}»; RED (echo, in a copy — /bin/sh is dash here): «${red.body && red.body.error}» — the sentence CUT at \\c`, { res: res.body, red: red.body });
  }
  console.log('㉛ another machine: every file landed but its file system\'s sync failed — said so (exit 6), never «extract failed»');
  {
    const a = sceneOf({ SYNC_FAIL_END: '/into' }), site = path.join(a.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    const res = await transfer(LIVE, a.s, { src: a.src, dest: site, move: true });
    const NO6 = anchored(FILES, 'sync_tree "$P" && ${ownFs} || { say "VS-MERGE $n $m"; exit 6; }; ', 'sync_tree "$P" && ${ownFs} || exit 1; ', 'the exit 6 road');
    const b = sceneOf({ SYNC_FAIL_END: '/into' }), site0 = path.join(b.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
    const red = await transfer(load(NO6, 'no-6'), b.s, { src: b.src, dest: site0, move: true });
    ok(res.code === 400 && /^the copy landed in .*site but its file system could not be synced there: .*Input\/output error/.test(String(res.body && res.body.error)) && read(path.join(site, 'x.txt')) === 'new x\n' && fs.existsSync(a.src)
      && red.code === 400 && /^extract failed/.test(String(red.body && red.body.error)),
      `«${res.body && res.body.error}», the move kept its source; RED (exit 6 cut, in a copy): «${red.body && red.body.error}»`, { res: res.body, red: red.body });
  }
  console.log('㉜ r6340 (4)(a): the source\'s read failing AFTER the other machine merged what came — what landed and where, beside the failure; the move keeps its source');
  if (ROOTED) console.log('    · ㉜ SKIP — run as root, a file its owner may not read is read all the same');
  else {
    const run = async (cht, tag) => { const sc = sceneOf(), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); const bad = path.join(sc.src, 'sub', 'y.txt'); fs.chmodSync(bad, 0o000); const res = await transfer(cht, sc.s, { src: sc.src, dest: site, move: true }); fs.chmodSync(bad, 0o644); return { res, site, src: sc.src }; };
    const live = await run(LIVE, 'src-fail');
    const BARE = anchored(FILES, "throw new Error(there ? `${srcWords} — landed ${there[1]} of ${there[2]} in ${destPath}${kept}` : named ?", "throw new Error(false ? '' : named ?", 'what landed said beside the failure');
    const red = await run(load(BARE, 'src-fail-bare'), 'src-fail-bare');
    ok(live.res.code === 400 && /^source read failed: .* — landed 1 of 1 in .*site; the move kept its source$/.test(String(live.res.body && live.res.body.error)) && read(path.join(live.site, 'x.txt')) === 'new x\n' && fs.existsSync(live.src)
      && red.res.code === 400 && !/landed/.test(String(red.res.body && red.res.body.error)),
      `«${live.res.body && live.res.body.error}», the source kept; RED (the count cut, in a copy): «${red.res.body && red.res.body.error}» — what landed unsaid`, { live: live.res.body });
  }
  console.log('㉝ r6340 (4)(b): a Cancel during THIS machine\'s merge stops it at the next file, its count said, the move keeps its source; one that finished whole is never «cancelled»');
  {
    // law (A): this machine's merge is the worker's — a Cancel reaches it by the MARK the route writes (asked before the merge began here)
    const a = sceneOf(), site = path.join(a.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
    // the Cancel arrives while the copy runs — after the archive opened in the stage, before the merge (a plant: a Cancel already asked when the
    // road began ends it before anything is sent, r6470 (1), leg ㊼)
    const MID = anchored(FILES, "        if (op && op.cancelAsked) await fs.promises.writeFile(cancelMark, '').catch(() => { });   // a Cancel asked before the merge began", "        if (op) { op.cancelAsked = true; await fs.promises.writeFile(cancelMark, '').catch(() => { }); }   // a Cancel arriving while the copy runs (a plant)", 'a Cancel arriving while the copy runs (a plant)');
    const res = await transfer(load(MID, 'cancel-mid'), a.s, { src: a.src, dest: site, move: true, local: true, op: { done: 0, total: 0 } });
    const after = anchored(FILES, "stageLocal = null; }   // counted; a Cancel stops it at the next file (r6340 (4)(b))", "stageLocal = null; if (op) op.cancelAsked = true; }   // a Cancel arriving after the merge finished whole (a plant)", 'a Cancel arriving after the merge finished whole (a plant)');
    const b = sceneOf(), site1 = path.join(b.P, 'site'); tree(site1, { 'keep.txt': 'k\n' });
    const whole = await transfer(load(after, 'cancel-after'), b.s, { src: b.src, dest: site1, move: true, local: true, op: { done: 0, total: 0 } });
    const deaf = anchored(SFW, "      if (o.cancel && fs.existsSync(o.cancel)) throw (o.plain ? plainStop : stopped)(", "      if (false) throw (o.plain ? plainStop : stopped)(", 'the worker\'s merge deaf to the Cancel mark');
    const c = sceneOf(), site0 = path.join(c.P, 'site'); tree(site0, { 'keep.txt': 'k\n' });
    const red = await transfer(load(MID, 'cancel-mid-deaf'), c.s, { src: c.src, dest: site0, move: true, local: true, op: { done: 0, total: 0 }, W: worker(deaf, 'w-cancel-deaf') });
    ok(res.code === 400 && res.body.cancelled === true && /^landed 0 of 2 in .*site: .*: cancelled$/.test(String(res.body.error)) && fs.existsSync(a.src) && read(path.join(site, 'keep.txt')) === 'k\n'
      && whole.code === 200 && !whole.body.cancelled && !fs.existsSync(b.src) && read(path.join(site1, 'sub/y.txt')) === 'new y\n'
      && red.code === 200 && !fs.existsSync(c.src),
      `mid-merge: «${res.body && res.body.error}» (cancelled), the source kept; after it finished whole: done, the source gone; RED (the worker deaf to the mark, in a copy): it went on and the move REMOVED its source though the Cancel was asked`, { res: res.body, whole: whole.body, red: red.body, redSourceLeft: fs.existsSync(c.src), sourceKept: fs.existsSync(a.src) });
  }
  console.log('㉞ r6340 (4)(c): a signal in the middle of the other machine\'s merge — its trap says the count before it ends (exit 7)');
  {
    const trapRun = async (text, tag) => {
      const M = mod(text, tag), sc = sceneOf(), H = path.join(ROOT, `trap-${tag}`), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
      const script = `${M.__ST}\n${M.__fms({ rnd: 'abcdef012345', parent: sc.P, dest: site, base: 'tree', shq: (x) => `'${String(x).replace(/'/g, `'\\''`)}'`, ownFs: 'true' })}`;
      const child = cp.spawn('sh', ['-c', script], { env: { ...sc.s.e, TAR_HOLD: H } }); let out = '';
      child.stdout.on('data', (d) => { out += d; });
      cp.spawn('sh', ['-c', `tar -cf - -C '${path.dirname(sc.src)}' tree`], { env: sc.s.e }).stdout.pipe(child.stdin);
      let i = 0; while (!fs.existsSync(H + '.held') && i < 400) { await turn(); i++; }
      child.kill('SIGTERM'); fs.writeFileSync(H + '.go', '');
      const code = await new Promise((r) => child.on('close', r));
      return { code, out, held: fs.existsSync(H + '.held'), left: stages(site).length };
    };
    const live = await trapRun(FILES, 'trap-live');
    const MUTE = anchored(FILES, "trap 'count; rmstage; exit 7' HUP INT TERM;", "trap 'rmstage; exit 1' HUP INT TERM;", 'the trap\'s count');
    const red = await trapRun(MUTE, 'trap-mute');
    // r6399 (c): the signal came during the extract, before the merge had its total — what is known is said: nothing landed (never «landed 0 of 0»)
    const ZERO = anchored(anchored(FILES, "if [ -z \"$m\" ]; then say VS-MERGE-EARLY; return; fi; ", '', 'the count before the total says what is known'), "say \"VS-MERGE ${n:-0} $m\"; }", "say \"VS-MERGE ${n:-0} ${m:-0}\"; }", 'the follow\'s count (m read as 0)');
    const red0 = await trapRun(ZERO, 'trap-zero');
    const MW = require(MC.write(FILES_REL, FILES + '\nmodule.exports.__mw = mergeWordsOf;   // the suite\'s own handle (this copy only)\n', 'mw')).__mw;
    const said = MW(7, '', live.out, '/x/site', (t) => t);
    ok(live.held && live.code === 7 && /^VS-MERGE-EARLY$/m.test(live.out) && !/VS-MERGE \d+ \d+/.test(live.out) && !live.left && said === 'the copy was stopped on that machine before its merge began: nothing landed in /x/site'
      && red.held && red.code === 1 && !/VS-MERGE/.test(red.out) && red0.code === 7 && /VS-MERGE 0 0/.test(red0.out),
      `the trap said «VS-MERGE-EARLY» and ended 7, the stage gone — the hub's words «${said}»; RED (the trap's count cut, in a copy): ended ${red.code}, no count; RED (the follow's count): «${(red0.out.match(/VS-MERGE \d+ \d*/) || [''])[0]}» — a false «landed 0 of 0»`, { live, red, red0 });
  }
  console.log('㉟ r6340 (7): THE DOOR — a source or destination neither absolute nor at the home (~) refused by name before anything is sent to any machine');
  {
    const a = sceneOf(), res = await transfer(LIVE, a.s, { src: 'from/tree', dest: path.join(a.P, 'site') }), res2 = await transfer(LIVE, a.s, { src: a.src, dest: 'into/site' });
    const OPEN = anchored(FILES, /  for \(const \[what, p\] of \[\['source', src\], \['destination', dest\]\]\) if [^\n]*\n/, '', 'the door');
    const b = sceneOf(), red = await transfer(load(OPEN, 'no-door'), b.s, { src: b.src, dest: 'into/site' });
    ok(res.code === 400 && res.body.code === 'path_not_rooted' && /the source «from\/tree» is neither absolute nor at the home/.test(res.body.error) && res2.code === 400 && res2.body.code === 'path_not_rooted' && !a.s.log().length && !(a.s.kids || []).length
      && (red.code !== 400 || red.body.code !== 'path_not_rooted') && (b.s.kids || []).length > 0,
      `«${res2.body && res2.body.error}», nothing started; RED (the door cut, in a copy): the relative path SENT to that machine`, { res: res.body, res2: res2.body });
  }
  console.log('㊲ r6340 (9): a file copy the other machine refuses closes its reader — the source machine\'s cat ends, never left blocked');
  {
    // B-7e49 (主开发 r8972 / r9218, lane bl-ci): the refusal's road ends at its ANSWER — its catch destroys the reader and signals its
    // child BEFORE it answers (nothing of the road is queued after it): the red's wait ends on that answer, then FACT_QUIET_MS quiet
    // (the reaping of a child the road did signal), never 40 turns; the green keeps its ceiling of turns (it ends at once)
    const run = async (text, tag, ceiling) => {
      const sc = sceneOf(), site = path.join(sc.P, 'site'), src = path.join(sc.s.d, 'from', 'big.bin'); fs.writeFileSync(src, BIG); fs.mkdirSync(site);
      const res = await transfer(load(text, tag), sc.s, { src, dest: site });
      const reader = (sc.s.kids || []).find((c) => c.spawnargs.join(' ').includes('cat '));
      const standing = () => !!reader && reader.exitCode === null && reader.signalCode === null;
      const t1 = Date.now(); let i = 0;
      if (ceiling === 'quiet') while (standing() && Date.now() - t1 < FACT_QUIET_MS) await turn();   // a WAIT's deadline (scripts/wall-clock-census.mjs): the quiet window
      else while (standing() && i < ceiling) { await turn(); i++; }
      const ended = !reader || reader.exitCode !== null || reader.signalCode !== null; if (!ended) reader.kill('SIGKILL');   // the suite's own child
      return { res, ended, reader: !!reader };
    };
    const live = await run(FILES, 'reader-live', 200);   // a ceiling, never the judge: it ends at once
    const KEEP = anchored(FILES, /    try \{ reader\.destroy\(\); \} catch \{\}   \/\/ B-e0df \(S-3\)[^\n]*\n(?:    \/\/[^\n]*\n)*    for \(const c of \[readerChild, writerChild\]\)[^\n]*\n/, '', 'the refused copy\'s reader closed and ended');   // stale-pins: kept — the RED keeps the reader open
    const red = await run(KEEP, 'reader-kept', 'quiet');   // still blocked after the answer and the quiet window: kept open
    ok(live.res.code === 400 && live.reader && live.ended && red.reader && !red.ended,
      `refused («${live.res.body && live.res.body.error}»), the source's cat ended; RED (the reader kept open, in a copy): the cat still BLOCKED — its wait ended on the road's ANSWER (the refusal's catch ends the reader and its child before it answers), then ${FACT_QUIET_MS} ms quiet (ended by the suite)`, live.res.body);
  }
  console.log('㊶ r6399 M2: a Cancel that stopped a merge — the page\'s summary says how many files already stand and where («landed N of M in …»); a plain Cancel stays quiet');
  {
    const OPS = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8');
    // round 3's second follow (r7340 / r7516): a Cancel is counted APART — the branch that says its count is read from the page's text
    const condOf = (text) => { const m = /else if \(out\.cancelled\) \{ cancelled\+\+; stoppedAt = clip\.paths\.indexOf\(src\); if \(([^\n]*?)\) cancelSaid\.push\(out\.error\);/.exec(text); return m ? m[1] : null; };
    const says = (cond, out) => { try { return !!new Function('out', `return (${cond});`)(out); } catch { return null; } };   // the page's own condition, read from its text
    const stopped = { ok: false, error: 'landed 3 of 9 in /x/site: cancelled', cancelled: true }, plain = { ok: false, error: 'cancelled', cancelled: true };
    const cond = condOf(OPS), WAS = condOf(anchored(OPS, "if (out.error && (out.counted || /^landed \\d+ of \\d+ in /.test(out.error))) cancelSaid.push(out.error);", "if (false) cancelSaid.push(out.error);", 'the count of a stopped merge said'));
    ok(!!cond && says(cond, stopped) === true && says(cond, plain) === false && says(cond, { ok: false, error: 'exists' }) === false && says(WAS, stopped) === false,
      `the summary takes «${stopped.error}» (a plain «cancelled» stays out); RED (the follow's page): the count dropped — the row said «Cancelled» only`, { cond, WAS });
  }
  console.log('㊷ r6399 M3: a Cancel of a FILE copy between machines says «Cancelled» at once, as at the base — only the folder road holds its own cancel');
  {
    // r6805 (the hosted proof's red, its first try): the Cancel landed BEFORE the partial's write stream had opened its file — the open is
    // HELD here (fs.open of the partial waits for the Cancel), so that order is formed at will
    const run = async (text, tag, { holdOpen = false } = {}) => {
      const H = path.join(ROOT, `cat-${tag}`), sc = sceneOf({ CAT_HOLD: H }), src = path.join(sc.s.d, 'from', 'big.bin'); fs.writeFileSync(src, BIG);
      const dest = path.join(sc.P, 'big.bin'), op = { done: 0, total: 0, status: 'running' };
      const open0 = fs.open; let release = () => { }, landed = () => { }; const opened = new Promise((z) => { release = z; }), openLanded = new Promise((z) => { landed = z; });
      // the held open's own callback is a fact the scene awaits (the partial MADE), never a count of turns
      let partFd = null, closedFact = false;
      if (holdOpen) fs.open = function heldOpen(p, ...a) { if (PART.test(String(p))) { const cb = a[a.length - 1]; a[a.length - 1] = (...r) => { if (!r[0]) partFd = r[1]; try { cb(...r); } finally { landed(); } }; opened.then(() => open0.call(fs, p, ...a)); return; } return open0.call(fs, p, ...a); };
      // B-7e49 (主开发 r8972 / r9218, lane bl-ci): the late close's road ends at the partial's own CLOSE (the stream's close — its 'close'
      // handler asks the removal at once): the close of the partial's fd is a fact the scene reads, then FACT_QUIET_MS quiet, never 40 turns
      const close0 = fs.close;
      if (holdOpen === 'past-answer') fs.close = function factClose(fd, ...a) { if (partFd !== null && fd === partFd && typeof a[a.length - 1] === 'function') { const cb = a[a.length - 1]; a[a.length - 1] = (...r) => { closedFact = true; return cb(...r); }; } return close0.call(fs, fd, ...a); };
      let res;
      // r6810: with the open held past the answer nothing of the scene keeps the loop alive (the product's bound timer is unref'd by
      // design: it never holds a process): the scene's own ref'd ticker does, until the answer
      const alive = holdOpen === 'past-answer' ? setInterval(() => { }, 25) : null;
      try {
        const pending = transfer(load(text, tag), sc.s, { src, dest, overwrite: false, hosts: { srcHost: 'h-from', destHost: '' }, op });
        let i = 0; while (!op.cancel && i < 400) { await turn(); i++; }
        op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; try { op.cancel && op.cancel(); } catch { }   // the DELETE route's own three steps
        if (holdOpen === true) { await turn(); release(); }   // the partial's open lands only AFTER the Cancel
        fs.writeFileSync(H, '');   // the held read goes on into its closed pipe
        res = await pending;
        if (holdOpen === true) await openLanded;   // the held open's landing is a FACT read before what is left (on a loaded machine it lands after the answer)
        if (holdOpen === 'past-answer') {   // r6810: the open held past the ANSWER (the bound reached): released now — its late close removes the partial
          const leftNow = () => fs.existsSync(dest) || fs.readdirSync(sc.P).some((n) => n.includes('.vs-partial'));
          release(); await openLanded;
          for (let k = 0; k < 40 && !closedFact && leftNow(); k++) await turn();   // the partial's CLOSE (the fact) or its removal seen, a ceiling of turns
          for (const t1 = Date.now(); leftNow() && Date.now() - t1 < FACT_QUIET_MS;) await turn();   // then the quiet window, where the road's removal lands
        }
      } finally { fs.open = open0; fs.close = close0; if (alive) clearInterval(alive); }
      const seen = op.status === 'cancelled' ? 'cancelled' : (res.body && res.body.cancelled) ? 'cancelled' : (res.body && res.body.error) ? 'error' : 'done';   // opSink's own verdict
      return { seen, body: res.body, closed: closedFact, left: fs.existsSync(dest) || fs.readdirSync(sc.P).some((n) => n.includes('.vs-partial')) };
    };
    const live = await run(FILES, 'file-cancel');
    const TOP = anchored(FILES, "'cancelled before anything was sent', cancelled: true }); op.holdsCancel = false; }", "'cancelled before anything was sent', cancelled: true }); }", 'the file road keeps the release\'s Cancel (the hold set down)');   // RED: the hold kept over the file road (the follow's form)
    const red = await run(TOP, 'file-cancel-top');
    const held = await run(FILES, 'file-cancel-held', { holdOpen: true });
    const TAKEN = anchored(FILES, /        \/\/ r6805 \(the hosted proof of 2\.369\.427\)[^\n]*\n(?:        \/\/[^\n]*\n)*        if \(w && !w\.closed\)[^\n]*\n/, '', 'the stream closed before the partial goes');   // stale-pins: kept — the RED restores the catch as the chain took it
    const heldRed = await run(TAKEN, 'file-cancel-held-taken', { holdOpen: true });
    // r6810: THE BOUND (PARTIAL_CLOSE_MS): an open that never answers holds no answer — read in a copy at 50 ms, the open held past the answer,
    // then released: its late close removes the partial too; RED: the late removal cut (the partial left once the open lands)
    const B50 = anchored(FILES, 'const PARTIAL_CLOSE_MS = 2000;', 'const PARTIAL_CLOSE_MS = 50;', 'the bound at 50 ms');
    const bound = await run(B50, 'file-cancel-bound', { holdOpen: 'past-answer' });
    const boundRed = await run(anchored(B50, " if (!closed) ws.once('close', () => { if (made) fs.promises.rm(part, { force: true }).catch(() => { }); });", '', 'the late removal'), 'file-cancel-bound-red', { holdOpen: 'past-answer' });
    ok(live.seen === 'cancelled' && !live.left && red.seen === 'error' && held.seen === 'cancelled' && !held.left && heldRed.left === true && bound.seen === 'cancelled' && !bound.left && boundRed.left === true && boundRed.closed === true,
      `the row says «Cancelled», nothing left — and with the partial's open HELD until after the Cancel (the hosted runner's order) nothing left either; RED (the follow's hold over the whole road, in a copy): «${red.seen}» («${red.body && red.body.error}»); RED (the catch as the chain took it, the open held): the empty partial LEFT in the person's folder; THE BOUND (50 ms in a copy, the open held past the answer): answered, and the late close removed the partial; RED (the late removal cut): left — its wait ended on the partial's own CLOSE, then ${FACT_QUIET_MS} ms quiet`, { live, red, held, heldRed, bound, boundRed });
  }
  console.log('㊷b 主开发 r6846 (the follow of the 2.369.427 cure), THIS machine: A TRANSFER WRITES ONLY INTO THE FILE IT MADE AND REMOVES ONLY THAT — a person\'s own `<name>.vs-partial` is never written nor removed; two copies of one name at once never take each other\'s partial');
  {
    const SRC = 'the copy\'s bytes\n'.repeat(64), MINE = 'the person\'s own file, named so\n', THEIRS = 'a file that stood at the call\'s own partial name\n', hosts = { srcHost: 'h-from', destHost: '' };
    // the REDs, in copies: 2.369.427's partial (ONE bare name for every call, opened as it stands, removed whether this call made it or
    // not); the exclusive open cut; the «made» gate cut
    const RELEASE_PART = (text) => anchored(anchored(anchored(text, 'const part = `${dPath}${PARTIAL_SUFFIX}-${partTag()}`;', 'const part = dPath + PARTIAL_SUFFIX;', 'this machine\'s partial bare'),   // stale-pins: kept — the RED restores 2.369.427's bare partial
      "fs.createWriteStream(part, { flags: 'wx' })", 'fs.createWriteStream(part)', 'its open as the file stands'), 'let w = null, made = false;', 'let w = null, made = true;', 'removed whether made or not');   // stale-pins: kept — the RED restores 2.369.427's bare partial
    const BARE = load(RELEASE_PART(FILES), 'ptag-bare');
    const NO_WX = load(anchored(FILES, "fs.createWriteStream(part, { flags: 'wx' })", 'fs.createWriteStream(part)', 'the exclusive open'), 'ptag-no-wx');   // stale-pins: kept — the RED restores the open as the file stands
    const NO_MADE = load(anchored(FILES, 'let w = null, made = false;', 'let w = null, made = true;', 'the made gate'), 'ptag-no-made');
    const fileScene = (env = {}) => { const sc = sceneOf(env), src = path.join(sc.s.d, 'from', 'f.txt'), dest = path.join(sc.P, 'f.txt'); fs.writeFileSync(src, SRC); return { ...sc, src, dest }; };
    const ownParts = (P) => fs.readdirSync(P).filter((n) => /\.vs-partial-/.test(n));
    // (1) a person's own `f.txt.vs-partial` beside the copy: after a landing copy, and after a failed one (its read fails after 3 bytes)
    const mine = async (cht, env = {}) => {
      const f = fileScene(env); fs.writeFileSync(f.dest + '.vs-partial', MINE);
      const res = await transfer(cht, f.s, { src: f.src, dest: f.dest, overwrite: false, hosts });
      return { code: res.code, error: (res.body && res.body.error) || '', dest: read(f.dest), mine: read(f.dest + '.vs-partial'), parts: ownParts(f.P) };
    };
    const m1 = await mine(LIVE), m2 = await mine(LIVE, { CAT_FAIL: '1' }), r1 = await mine(BARE), r2 = await mine(BARE, { CAT_FAIL: '1' });
    ok(m1.code === 200 && m1.dest === SRC && m1.mine === MINE && !m1.parts.length && m2.code === 400 && /could not be read: cat: made up: Input\/output error$/.test(m2.error) && m2.dest === null && m2.mine === MINE && !m2.parts.length
      && r1.code === 200 && r1.mine === null && r2.code === 400 && r2.mine === null,
      `a person's own f.txt.vs-partial beside the copy: byte for byte after a landing copy and after a failed one («${m2.error}»), nothing of the copy's left; RED (2.369.427's partial, in a copy): the landing copy TOOK it (written over, renamed to f.txt), the failed one REMOVED it`, { m1, m2, r1, r2 });
    // (2) two copies of ONE name at once: A cancelled with its partial's open HELD past the bound (50 ms in a copy); B — the person's
    // retry — in flight with its read held; A's open lands, its late close removes what A made; then B's read goes on and B lands
    const B50 = anchored(FILES, 'const PARTIAL_CLOSE_MS = 2000;', 'const PARTIAL_CLOSE_MS = 50;', 'the bound at 50 ms');
    const two = async (cht, tag) => {
      const f = fileScene(), H1 = path.join(ROOT, `two-a-${tag}`), H2 = path.join(ROOT, `two-b-${tag}`);
      const sA = { ...f.s, e: { ...f.s.e, CAT_HOLD: H1 } }, sB = { ...f.s, e: { ...f.s.e, CAT_HOLD: H2 } };
      const open0 = fs.open; let n = 0, aPath = null, goA = () => { }, aLanded = () => { }, bLanded = () => { };
      const aGo = new Promise((z) => { goA = z; }), aOpen = new Promise((z) => { aLanded = z; }), bOpen = new Promise((z) => { bLanded = z; });
      // the FIRST partial's open (A's) is held until the scene lets it go; the second (B's) runs at once — each one's own callback a fact
      fs.open = function heldFirst(p, ...a) { if (PART.test(String(p))) { const first = n++ === 0, cb = a[a.length - 1]; a[a.length - 1] = (...r) => { try { cb(...r); } finally { (first ? aLanded : bLanded)(); } }; if (first) { aPath = String(p); aGo.then(() => open0.call(fs, p, ...a)); return; } } return open0.call(fs, p, ...a); };
      const alive = setInterval(() => { }, 25);   // r6810: the product's bound timer is unref'd by design — the scene's own ticker keeps the loop
      const opA = { done: 0, total: 0, status: 'running' }, opB = { done: 0, total: 0, status: 'running' };
      let A = null, B = null, bMade = false, aGone = false;
      try {
        const pA = transfer(cht, sA, { src: f.src, dest: f.dest, overwrite: false, hosts, op: opA });
        let i = 0; while (!opA.cancel && i < 400) { await turn(); i++; }
        opA.cancelAsked = true; if (!opA.holdsCancel) opA.status = 'cancelled'; try { opA.cancel && opA.cancel(); } catch { }   // the DELETE route's own three steps
        fs.writeFileSync(H1, '');   // A's held read goes on into its closed pipe
        A = await pA;   // answered past the bound, its partial's open still held
        const pB = transfer(cht, sB, { src: f.src, dest: f.dest, overwrite: false, hosts, op: opB });   // the person's retry, under the same name
        bMade = await Promise.race([bOpen.then(() => true), pB.then(() => false)]);   // B's partial made (its open answered), its read held
        goA(); await aOpen;   // A's open lands now: its late close removes the file A made
        for (let k = 0; k < 40 && fs.existsSync(aPath); k++) await turn();   // the fact awaited (A's own partial gone), a ceiling of turns
        aGone = !fs.existsSync(aPath);
        fs.writeFileSync(H2, '');   // B's read goes on
        B = await pB;
      } finally { fs.open = open0; clearInterval(alive); goA(); for (const h of [H1, H2]) { try { fs.writeFileSync(h, ''); } catch { } } }
      const seen = opA.status === 'cancelled' || (A && A.body && A.body.cancelled) ? 'cancelled' : 'other';
      return { seen, bMade, aGone, code: B && B.code, error: (B && B.body && B.body.error) || '', dest: read(f.dest), left: fs.readdirSync(f.P).filter((x) => x.includes('.vs-partial')) };
    };
    const t1 = await two(load(B50, 'ptag-two'), 'live'), t0 = await two(load(RELEASE_PART(B50), 'ptag-two-bare'), 'bare');
    ok(t1.seen === 'cancelled' && t1.bMade && t1.aGone && t1.code === 200 && t1.dest === SRC && !t1.left.length && t0.seen === 'cancelled' && t0.bMade && t0.code === 400 && t0.dest === null,
      `two copies of one name at once: the cancelled one's late close removed only its own partial, the retry LANDED whole, nothing left; RED (2.369.427's partial, in a copy): that late close removed the retry's partial — the retry FAILED («${t0.error}»)`, { t1, t0 });
    // (3) THE LAW WITHOUT THE TAG's LUCK: a file placed at the call's own partial name the moment before its open is never written nor
    // removed — the copy refused (EEXIST), nothing under the name; RED: the exclusive open cut (written over, taken), the made gate cut (removed)
    const planted = async (cht) => {
      const f = fileScene(), open0 = fs.open; let at = null;
      fs.open = function plantedFirst(p, ...a) { if (!at && PART.test(String(p))) { at = String(p); fs.writeFileSync(at, THEIRS); } return open0.call(fs, p, ...a); };
      let res; try { res = await transfer(cht, f.s, { src: f.src, dest: f.dest, overwrite: false, hosts }); } finally { fs.open = open0; }
      return { code: res.code, error: (res.body && res.body.error) || '', theirs: at && read(at), dest: read(f.dest) };
    };
    const p1 = await planted(LIVE), pw = await planted(NO_WX), pm = await planted(NO_MADE);
    ok(p1.code === 400 && /^EEXIST/.test(p1.error) && p1.theirs === THEIRS && p1.dest === null && pw.theirs === null && pw.dest === SRC && pm.code === 400 && pm.theirs === null,
      `a file placed at the call's own partial name: byte for byte, the copy refused («${p1.error.slice(0, 40)}…»), nothing under the name; RED (the exclusive open cut, in a copy): written over and TAKEN under the name; RED (the made gate cut): REMOVED by a copy that never made it`, { p1, pw, pm });
  }
  console.log('㊸ r6399 (a): the source ends badly AFTER a whole archive on a rename-in road of the other machine — the folder now stands at its name, said; the move keeps its source');
  {
    const run = async (text, tag, overwrite) => {
      const sc = sceneOf({ TAR_C_EXIT: '1' }), dest = path.join(sc.P, 'fresh');
      const res = await transfer(load(text, tag), sc.s, { src: sc.src, dest, overwrite, move: true });
      return { code: res.code, error: (res.body && res.body.error) || '', stands: read(path.join(dest, 'x.txt')) === 'new x\n', kept: read(path.join(sc.src, 'x.txt')) === 'new x\n' };
    };
    const staged = await run(FILES, 'named-staged', false), merged = await run(FILES, 'named-new', true);
    const WAS = anchored(FILES, "named ? `${srcWords} — the folder now stands at ${destPath} with what was read${kept}` : ", '', 'the folder at its name said');
    const red = await run(WAS, 'named-unsaid', false);
    const SAID = /^source read failed: .+ — the folder now stands at \S*\/fresh with what was read; the move kept its source$/;
    ok(staged.code === 400 && SAID.test(staged.error) && staged.stands && staged.kept && merged.code === 400 && SAID.test(merged.error) && merged.stands && merged.kept && red.code === 400 && !/now stands/.test(red.error) && red.stands,
      `«${staged.error}» (the staged road and the merge's rename-in alike), the folder there, the source kept; RED (the follow's words, in a copy): «${red.error}» — the folder stood there unsaid`, { staged, merged, red });
  }
  console.log('㊹ r6399 (b): a LINK inside the standing folder where the copy has a folder is said as a link — on both machines (this machine\'s word: the worker\'s, law (A))');
  {
    const run = async (cht, W, tag, local) => {
      const sc = sceneOf(), site = path.join(sc.P, 'site'), there = path.join(sc.s.d, 'elsewhere'); tree(site, { 'keep.txt': 'k\n' }); fs.mkdirSync(there); fs.symlinkSync(there, path.join(site, 'sub'));
      const res = await transfer(cht, sc.s, { src: sc.src, dest: site, local, W });
      return { code: res.code, error: (res.body && res.body.error) || '', inThere: fs.readdirSync(there).length };
    };
    const W_WAS = anchored(SFW, "new Error(`a ${dl.isSymbolicLink() ? 'link' : 'file'} stands there where the copy has a folder`)", "new Error('a file stands there where the copy has a folder')", 'this machine\'s link word (the worker\'s landing)');
    const F_WAS = anchored(anchored(FILES, 'w=file; if [ -L "$q" ]; then w=link; fi; ', '', 'the other machine\'s link word'), '"$r: a $w stands there where the copy has a folder"', '"$r: a file stands there where the copy has a folder"', 'the other machine\'s sentence');
    const res = [];
    for (const local of [false, true]) { const r = redOf(local, W_WAS, F_WAS, `link-in-was-${local}`); res.push({ local, live: await run(LIVE, W_LIVE, `link-in-${local}`, local), red: await run(r.cht, r.W, `link-in-was-${local}`, local) }); }
    ok(res.every((x) => x.live.code === 400 && /sub: a link stands there where the copy has a folder/.test(x.live.error) && !x.live.inThere && /sub: a file stands there/.test(x.red.error)),
      `«${res[0].live.error}» / «${res[1].live.error}», nothing written through the link; RED (the follow's words, in a copy): «a file stands there»`, res);
  }
  console.log('㊺ fresh read 3 (M2): a landing on THIS machine that outruns its deadline (its worker ended) — the stop said as a stop, its stage removed here, the move\'s source kept; a landing has the size deadline, and its paths are never remembered as dead');
  {
    const SF = require(path.join(REPO, 'src/safe-fs.js')), SFT = fs.readFileSync(path.join(REPO, 'src/safe-fs.js'), 'utf8');
    const dies = { call: async (op, x) => { if (op === 'landStage') throw Object.assign(new Error('Storage not responding (operation timed out).'), { status: 503, safeFsTimeout: true, deadline: true }); return W_LIVE.runOp(op, x).result; } };
    const run = async (text, tag) => { const sc = sceneOf(), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' }); const res = await transfer(load(text, tag), sc.s, { src: sc.src, dest: site, move: true, local: true, P: dies }); return { res: res.body, left: stages(site).length, kept: fs.existsSync(sc.src) }; };
    const live = await run(FILES, 'land-deadline');
    const DROP = anchored(FILES, "          if (le && le.deadline) throw new Error(", "          if (false) throw new Error(", 'the stage kept for the hub on a deadline');
    const red = await run(DROP, 'land-deadline-drop');
    ok(/^the merge into \S*\/site did not end within 10 minutes and was stopped: the files it had landed stay there, the rest of the copy was removed; the move kept its source$/.test(String(live.res && live.res.error)) && !live.left && live.kept
      && SF.SIZE_OPS.has('landStage') && SF.SIZE_OPS.has('removeStage') && /\n  landStage: 600000, removeStage: 120000,/.test(SFT) && FILES.includes('const LAND_MS = 600000;')
      && red.left > 0 && /Storage not responding/.test(String(red.res && red.res.error)),
      `«${live.res && live.res.error}», no stage left; the pool: landStage / removeStage size ops, 600 s / 120 s (the hub's words read the same 600 s); RED (the follow-on catch, in a copy): the stage LEFT in the person's folder (${red.left}), «Storage not responding»`, { live, red });
  }
  console.log('㊻ fresh read 3 (S5): a copy holding an earlier stage at its top with a READ-ONLY folder — the landing lands every file and says the stage skipped; the stage goes whole (never a raw EACCES after every file landed)');
  if (ROOTED) console.log('    · ㊻ SKIP — run as root, a read-only folder is written all the same');
  else {
    const run = async (W, tag) => {
      const sc = sceneOf(), ro = path.join(sc.src, '.vs-partial-old', 'ro'); tree(ro, { 'f.txt': 'f\n' }); fs.chmodSync(ro, 0o500);
      const site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'k\n' });
      const res = await transfer(LIVE, sc.s, { src: sc.src, dest: site, local: true, W }); fs.chmodSync(ro, 0o755);
      return { code: res.code, body: res.body, landed: read(path.join(site, 'x.txt')) === 'new x\n' && read(path.join(site, 'sub/y.txt')) === 'new y\n', left: stages(site).filter((n) => n !== '.vs-partial-old').length };
    };
    const live = await run(W_LIVE, 'skip-ro');
    const RM = anchored(anchored(SFW, ", refusal: landingRefusal(shown), keepSource: true });", ", refusal: landingRefusal(shown) });", 'the landing keeps its source for the stage\'s own removal'),
      "  if (!o.keepSource) { const drop = ", "  if (!o.keepSource) { fs.rmSync(src, { recursive: true, force: true }); } if (false) { const drop = ", 'the source removed whole (the round-3 form)');
    const red = await run(worker(RM, 'w-skip-ro'), 'skip-ro-rm');
    ok(live.code === 200 && live.landed && !live.left && Array.isArray(live.body.notes) && live.body.notes.some((n) => n.code === 'stage_skipped' && n.name === '.vs-partial-old')
      && red.code === 400 && /EACCES|permission denied/i.test(String(red.body && red.body.error)) && red.landed,
      `every file landed, «.vs-partial-old» said skipped, no stage left; RED (the source removed by the merge, in a copy): «${red.body && red.body.error}» after every file landed`, { live: live.body, red: red.body });
  }
  console.log('㊼ r6470 (1): a Cancel pressed while the road still checks over the link (the destination\'s probe held) — the road ends as cancelled, NOTHING started, the source stands; the page\'s «Cancelled» is true');
  {
    const run = async (text, tag) => {
      const H = path.join(ROOT, `probe-${tag}`), sc = sceneOf({ PROBE_HOLD: H }), dest = path.join(sc.P, 'fresh'), op = { done: 0, total: 0, status: 'running' };
      const pending = transfer(load(text, tag), sc.s, { src: sc.src, dest, move: true, overwrite: false, op });
      let i = 0; while (!fs.existsSync(H + '.held') && i < 1200) { await turn(); i++; }
      op.cancelAsked = true; if (!op.holdsCancel) op.status = 'cancelled'; try { op.cancel && op.cancel(); } catch { }   // the DELETE route's own three steps
      fs.writeFileSync(H + '.go', '');
      const res = await pending;
      const seen = op.status === 'cancelled' ? 'cancelled' : (res.body && res.body.cancelled) ? 'cancelled' : (res.body && res.body.error) ? 'error' : 'done';   // opSink's own verdict
      return { seen, body: res.body, kids: (sc.s.kids || []).length, src: read(path.join(sc.src, 'x.txt')) === 'new x\n', dest: fs.existsSync(dest) };
    };
    const live = await run(FILES, 'early-cancel');
    const LATE = anchored(anchored(anchored(anchored(anchored(FILES, "  if (op) op.holdsCancel = true;   // r6470 (1): held from the road's start", "  if (false) op.holdsCancel = true;   // r6470 (1): held from the road's start", 'the hold from the road\'s start'),
      "    if (op && op.cancelAsked) return res.status(400).json({ error: 'cancelled before anything was sent', cancelled: true });\n", "    if (op) op.holdsCancel = true;\n", 'the hold after the checks (the cure\'s tip)'),
      "      if (op && op.cancelAsked) throw new Error('cancelled before anything was sent');   // a Cancel asked during the road's first checks (fresh read 2, M2): nothing started, the source kept\n", '', 'a Cancel asked during the road\'s first checks refused'),
      /      if \(op && op\.cancelAsked\) throw new Error\('cancelled before anything was sent'\);   \/\/ a Cancel asked while THIS machine set up the destination[^\n]*\n/, '', 'the second check before the starts'),
      '    if (move && op && op.cancelAsked) return res.status(400).json({ error: \'cancelled before anything was sent\', cancelled: true });   // r13685 (2): a Cancel pressed while the move\'s count ran: nothing started, the source stands\n', '', 'the Cancel asked after a move\'s count (r13685 (2))');   // RED: the hold after the checks and both checks' own refusals cut (the second guards every road before its starts) — round 3's late apply of that Cancel is gone (the refusal is in the same run as the starts: nothing to apply late)
    const red = await run(LATE, 'early-cancel-late');
    ok(live.seen === 'cancelled' && live.body && live.body.cancelled === true && !live.kids && live.src && !live.dest
      && red.seen === 'cancelled' && !red.src && red.dest,
      `«${live.body && live.body.error}»: nothing started (${live.kids} children), the source stands, nothing at the destination; RED (the hold after the checks, in a copy): the page said «Cancelled» while the MOVE ran on — the source gone, the folder at the destination`, { live, red });
  }
  console.log('㊽ r6470 (2): WHOSE FAILURE, by what the hub knows, in any language — a source that had said nothing when the hub cut its pipe ended by the cut (its broken pipe in French never said); one that had said its own failure before the cut is said, the broken pipe after it not');
  {
    const run = async (text, tag, fake) => {
      const m = path.join(ROOT, `said-${tag}`), sc = sceneOf(fake === 'own' ? { TAR_C_FAKE: fake, TAR_C_SAID: m, SSH_AFTER: m } : { TAR_C_FAKE: fake }), site = path.join(sc.P, 'site'); fs.writeFileSync(site, 'a file the person keeps\n');
      const res = await transfer(load(text, tag), sc.s, { src: sc.src, dest: site });
      return { code: res.code, error: (res.body && res.body.error) || '' };
    };
    const fr = await run(FILES, 'whose-fr', 'fr'), own = await run(FILES, 'whose-own', 'own');
    const WORDS = anchored(anchored(FILES, "        const ownWords = cut ? String(srcErr).slice(0, saidAtCut) : String(srcErr);\n", "        const ownWords = String(srcErr);\n", 'the words before the cut'),
      "        const cutsOwn = cut && !srcStartFailed && !ownWords.trim();\n", "        const cutsOwn = cut && !srcStartFailed && (!String(srcErr).trim() || /Broken pipe|EPIPE|Connection reset|Cannot write/i.test(String(srcErr)));\n", 'the cure\'s English list');   // stale-pins: kept — the RED restores the cure's English list
    const rfr = await run(WORDS, 'whose-fr-words', 'fr'), rown = await run(WORDS, 'whose-own-words', 'own');
    const REFUSAL = /^a file stands at \S*\/site: a folder is not copied over it$/;
    ok(fr.code === 400 && REFUSAL.test(fr.error) && own.code === 400 && /^source read failed: tar: \.\/tree\/secret\.txt: Cannot open: Permission denied · a file stands at \S*\/site: a folder is not copied over it$/.test(own.error)
      && /^source read failed: .*Tube cassé/.test(rfr.error) && REFUSAL.test(rown.error),
      `the cut in French: «${fr.error}» (the refusal alone); its own failure: «${own.error}»; RED (the cure's English list, in a copy): «${rfr.error}» — the French broken pipe said as the source's failure; «${rown.error}» — its own failure unsaid`, { fr, own, rfr, rown });
  }
  // law (B) (主开发 r6341): A MOVE NEVER REMOVES A SOURCE ITS OWN DESTINATION STANDS IN — the stand-in's two machines are this one under two
  // names; FAKE_IDS gives each its own identity (one folder seen from two machines: shared storage)
  let oc = 0; const ordered = (env = {}) => { const m = path.join(ROOT, `c-done-${++oc}`); return sceneOf({ ...env, SSH_AFTER: m, TAR_C_DONE: m }); };
  const intoWords = (r, verb) => !!r.body && r.code === 400 && r.body.code === 'into_itself' && new RegExp(`is the folder being ${verb}, or stands inside it: nothing was ${verb}$`).test(r.body.error || '');
  const whole = (src) => read(path.join(src, 'x.txt')) === 'new x\n' && read(path.join(src, 'sub/y.txt')) === 'new y\n' && !stages(src).length;
  const kept = (r) => !/[0-9a-f]{64}|\bID\b/.test(JSON.stringify(r.body));   // no identity, no digest, in the answer
  console.log('㊳ law (B): ONE MACHINE UNDER TWO NAMES — a move with Replace onto itself, or onto a folder inside itself, refused by name before any byte (each identity salted, compared in memory; the source among the destination\'s folders); a copy the same; THIS machine to itself under a name');
  {
    const NO_B = anchored(FILES, /  \/\/ law \(B\): [^\n]*\n(?:  \/\/ [^\n]*\n)*  if \(move \|\| dir \|\| \(overwrite && stands\)\) \{ let no = null;[^\n]*\n/, '', 'law (B) asked before any byte');
    const NO_ID = anchored(FILES, '  if ((a.id === b.id) && a.di[0] && b.di.includes(a.di[0])) return words;', '', 'the same machine (or neither can say), the source in the chain');
    const a = sceneOf(), onto = await transfer(LIVE, a.s, { src: a.src, dest: a.src, move: true });
    const b = sceneOf(), inner = path.join(b.src, 'inner'); tree(inner, { 'z.txt': 'inner z\n' }); const into = await transfer(LIVE, b.s, { src: b.src, dest: inner, move: true });
    const c = sceneOf(), copy = await transfer(LIVE, c.s, { src: c.src, dest: c.src });
    const m = sceneOf(), minner = path.join(m.src, 'inner'); tree(minner, { 'z.txt': 'inner z\n' }); const mixed = await transfer(LIVE, m.s, { src: m.src, dest: minner, move: true, hosts: { srcHost: '', destHost: 'h-to' } });
    const ra = ordered(), redOnto = await transfer(load(NO_B, 'no-law-b'), ra.s, { src: ra.src, dest: ra.src, move: true });
    const rb = ordered(), rinner = path.join(rb.src, 'inner'); tree(rinner, { 'z.txt': 'inner z\n' }); const redInto = await transfer(load(NO_ID, 'no-identity'), rb.s, { src: rb.src, dest: rinner, move: true });
    // fresh read 3 (M3): a FRESH name inside the source (no Replace, nothing stands there) — asked too; (S9) a FILE onto itself said as a file
    const f = sceneOf(), fresh = path.join(f.src, 'sub', 'tree'), fresh0 = await transfer(LIVE, f.s, { src: f.src, dest: fresh, move: true, overwrite: false });
    const GATE = anchored(FILES, "  if (move || dir || (overwrite && stands)) { let no = null;", "  if (overwrite && stands) { let no = null;", 'law (B) asked of every move (the commit\'s first gate: Replace onto a standing name only)');
    const rf = ordered(), rfresh = path.join(rf.src, 'sub', 'tree'), redFresh = await transfer(load(GATE, 'gate-standing'), rf.s, { src: rf.src, dest: rfresh, move: true, overwrite: false });
    const fl = sceneOf(), one = path.join(fl.s.d, 'from', 'note.txt'); fs.writeFileSync(one, 'a note\n'); const fileSelf = await transfer(LIVE, fl.s, { src: one, dest: one, move: true });
    ok(intoWords(fresh0, 'moved') && whole(f.src) && !fs.existsSync(fresh) && !fs.existsSync(path.join(rf.src, 'x.txt')) && redFresh.code === 200
      && fileSelf.code === 400 && fileSelf.body.code === 'into_itself' && /is the file being moved: nothing was moved$/.test(String(fileSelf.body.error)) && read(one) === 'a note\n'
      && intoWords(onto, 'moved') && whole(a.src) && !(a.s.kids || []).length && intoWords(into, 'moved') && whole(b.src) && read(path.join(inner, 'z.txt')) === 'inner z\n' && !stages(inner).length
      && intoWords(copy, 'copied') && whole(c.src) && !(c.s.kids || []).length && intoWords(mixed, 'moved') && whole(m.src) && !stages(minner).length && [onto, into, copy, mixed].every(kept)
      && !fs.existsSync(path.join(ra.src, 'x.txt')) && !fs.existsSync(path.join(rb.src, 'x.txt')) && !fs.existsSync(path.join(rinner, 'z.txt')),
      `«${onto.body && onto.body.error}» — onto itself, into a folder inside it, a copy, and from THIS machine to itself under a name: nothing read, no identity in the answer; RED (law (B) cut, in a copy): the move merged the folder into itself and REMOVED it (${redOnto.code}); RED (the identity test cut): into itself, the folder and its inner folder gone (${redInto.code})`, { onto: onto.body, into: into.body, copy: copy.body, mixed: mixed.body, redOnto: redOnto.body, redInto: redInto.body });
  }
  console.log('㊴ law (B): ONE FOLDER SEEN FROM TWO MACHINES (shared storage, each machine its own identity) — a move with Replace onto it refused by the mark: an empty folder of the stage\'s form made inside the destination, seen directly inside the source, removed by its exact name');
  {
    const NO_MARK = anchored(FILES, '  if (!destIsDir && fileOf(src).name !== fileOf(destPath).name) return null;\n', '  return null;\n', 'the shared-storage mark');   // r7147: the mark for a folder and a file alike
    const IDS = { FAKE_IDS: 'h-from=1111 h-to=2222' };
    const a = sceneOf(IDS), res = await transfer(LIVE, a.s, { src: a.src, dest: a.src, move: true });
    const r = ordered(IDS), red = await transfer(load(NO_MARK, 'no-mark'), r.s, { src: r.src, dest: r.src, move: true });
    ok(intoWords(res, 'moved') && whole(a.src) && !(a.s.kids || []).length && kept(res) && !fs.existsSync(path.join(r.src, 'x.txt')),
      `«${res.body && res.body.error}», nothing read, the mark gone; RED (the mark cut, in a copy): two identities, the move merged the shared folder into itself and REMOVED it (${red.code})`, { res: res.body, red: red.body });
  }
  console.log('㊴b 主开发 r7248: a FILE moved between machines onto ITSELF (shared storage, each machine its own identity) — the file\'s mark beside it refuses; the file whole');
  {
    const NO_FILE = anchored(FILES, '  if (!destIsDir && fileOf(src).name !== fileOf(destPath).name) return null;\n', '  if (!destIsDir) return null;\n', 'the file\'s mark');   // stale-pins: kept — the RED restores the text before r7147
    const IDS = { FAKE_IDS: 'h-from=1111 h-to=2222' };
    const a = sceneOf(IDS), f = path.join(a.src, 'x.txt'), res = await transfer(LIVE, a.s, { src: f, dest: f, move: true });
    const r = sceneOf(IDS), rf = path.join(r.src, 'x.txt'), red = await transfer(load(NO_FILE, 'no-file-mark'), r.s, { src: rf, dest: rf, move: true });
    ok(res.code === 400 && res.body.code === 'into_itself' && /is the file being moved/.test(res.body.error || '') && read(f) === 'new x\n' && !stages(a.src).length && kept(res) && read(rf) !== 'new x\n',
      `«${res.body && res.body.error}», the file whole, the mark gone; RED (no mark for a file, in a copy): ${red.code} «${red.body && (red.body.error || 'success')}» — the file ${read(rf) === null ? 'GONE' : 'changed'}`, { res: res.body, red: red.body });
  }
  console.log('㊵ law (B): two different folders with EQUAL device:inode numbers on machines of different identities — NOT refused (merged, the source removed after); one that can say and one that cannot are two machines; neither can say: refused only on that match');
  {
    const at = (env) => { const sc = sceneOf({ STAT_SAME: '1', ...env }), site = path.join(sc.P, 'site'); tree(site, { 'keep.txt': 'kept\n' }); return { ...sc, site }; };
    const two = at({ FAKE_IDS: 'h-from=1111 h-to=2222' }), res = await transfer(LIVE, two.s, { src: two.src, dest: two.site, move: true });
    const one = at({ FAKE_IDS: 'h-from=1111' }), res1 = await transfer(LIVE, one.s, { src: one.src, dest: one.site, move: true });
    const none = at({ FAKE_IDS: 'none' }), res0 = await transfer(LIVE, none.s, { src: none.src, dest: none.site, move: true });
    const merged = (x, r) => r.code === 200 && read(path.join(x.site, 'x.txt')) === 'new x\n' && read(path.join(x.site, 'sub/y.txt')) === 'new y\n' && read(path.join(x.site, 'keep.txt')) === 'kept\n' && !fs.existsSync(x.src) && !stages(x.site).length;
    ok(merged(two, res) && merged(one, res1) && intoWords(res0, 'moved') && whole(none.src) && read(path.join(none.site, 'keep.txt')) === 'kept\n' && !stages(none.site).length,
      `two identities and one that cannot say: merged, the source removed after; the control (neither can say, the same numbers): «${res0.body && res0.body.error}»`, { res: res.body, res1: res1.body, res0: res0.body });
  }
  console.log('⑲ the page says ONE thing before the press (B-e0df round 3: every road that asks merges — round 2\'s per-road choice retired with its pure module) — en / zh / ja; the notes worded');
  {
    // restated by the B-1db4 form's follow (主开发 r6992 (c), law 9): the road's own sentence stands ALONE now, after the ONE shared half of
    // every «Overwrite?» (src/lib/upload-ask.js standsWords), and only when the pasted item is a folder
    const MERGE_W = 'A folder is merged: files with the same name are replaced; every other file in it stays.';
    const LEFT_W = 'another copy\'s unfinished stage stands in «{dest}»: {name} — not part of this copy (a copy still running, or one that stopped)', SKIP_W = 'not copied: {name} — an earlier copy\'s unfinished stage inside the copied folder', KEPT_W = 'the move kept its source «{name}»: it holds what was not copied';
    const OPS = fs.readFileSync(path.join(REPO, 'src/lib/file-explorer-ops.js'), 'utf8'), zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const keyed = (d, w) => d.includes(`${JSON.stringify(w)}: "`);
    ok(OPS.includes(`message: standsWords([dest.split('/').pop()]) + (folder ? (/^(zh|ja)/.test(resolveLang()) ? '' : ' ') + t('${MERGE_W}') : '')`) && !OPS.includes('overwriteSays') && !fs.existsSync(path.join(REPO, 'src/lib/paste-question.js')) && OPS.includes('fsNoteText(worded[0])') && [MERGE_W, LEFT_W, SKIP_W, KEPT_W].every((w) => keyed(zh, w) && keyed(ja, w)),   // stale-pins: kept — an absence check: the retired module, its words
      'one «Overwrite?» on every road that asks — the shared half (standsWords), the merge sentence alone after it for a folder (the replace words and the choice module retired: test-same-host-merge ⑨); the toast words a note; zh and ja hold all four');
  }
} finally { unlock(ROOT); fs.rmSync(ROOT, { recursive: true, force: true }); }
report();
