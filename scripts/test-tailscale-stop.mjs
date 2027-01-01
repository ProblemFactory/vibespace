#!/usr/bin/env node
// B-55ac (主开发 r16035 / r16088, lane bl-tests-a): STOP ON THE TAILSCALE CARD ENDS THIS FOLDER'S OWN tailscaled, AND SAYS SO ONLY WHEN IT ENDED.
// The plugin's file held a number alone, and any living process under it whose words held «tailscaled» was taken for the program: Stop
// ended a stranger that had been given the number. Where the program was started through sudo the hub may not signal it, the question
// «does it live» was refused the same way and read as «not running»: the card said off, Stop did nothing, forgot the file and
// answered «stopped» while the tunnel stood, and the next start put a second one beside it.
//   ① another process under the old number, its words holding the name: untouched, and it is not «running»
//   ② started through sudo: reads as running; Stop asks the highest rights once, with a number and its start, and both are over
//   ③ sudo refuses: not «stopped», nothing forgotten; a program NOT started through sudo: sudo is never asked at all; sudo gives no answer
//     in its own bound: nobody refused, the end is waited for, and one that stays is said by its own word (r16446)
//   ④ a program an older build started (a number alone): ended by its own socket, taken into the record once
//   ⑤ its file lost: found by the listing, no second one started beside it, and the boot's line names the socket only where it answered
//   ⑥ one that does not end: one soft signal, said, nothing forgotten; the next press ends it
//   ⑦ the number handed on between the hub's proof and the act with the highest rights, or a system where that act can read no start:
//     nothing is signalled, and Stop says so at once
//   ⑧ a machine that hides root's processes: not found is no «ended» — this folder's own socket is asked; a copy that does not ask says stopped.
//     A restart of the hub there starts no second one beside it, and a changed setting says on the row that it is not in force
//   ⑨ its start could not be read just then: nothing is signalled, said by its own word
//   ⑩ ours behind another's in the listing; what is ours by its arguments, and what is not; a damaged number file
//   ⑪ the route's answer; ⑫ the page's words
// Two orders at once, what this folder's socket may answer: test-tailscale-orders; who wished it on: test-tailscale-wish; what the machine
// lacks, a changed setting that a refusal meets: test-tailscale-lacks; what sudo answers: test-tailscale-sudo.
// THE REAL sudo, tailscale, tailscaled AND pgrep ARE NEVER RUN: stand-ins stand first on the suite's own PATH (scripts/lib/tailscale-box.mjs), and ⓪ shows it.
// Run: node scripts/test-tailscale-stop.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import './scratch.mjs';   // §113's order: the first import after node's own
import { verdictOf, gateOf } from './lib/check.mjs';
import { endId, idOf, PI } from './lib/ends-by-identity.mjs';
import { tailscaleBox, sleep, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REPO, REAL, tmp, TSDIR, PIDFILE, SOCK, LOG, FAKEBIN, LONG, SHORT, linesOf, daemons, runs, acts, flag, pidNow, NOT_OURS, HIDDEN, PLANTED, asked, seen, box, noAnswer, onPath, copy, manager, waits, change, recOf, said, journal, notInForce, leg, times, started, stranger, running, signalWas, startWas } = tailscaleBox({ name: 'tailscale-stop', ok });

// ── the legs, each over the plugin it is handed (a control hands a copy) ──
const strangerLeg = (def) => leg('①', async () => {
  const pm = manager(def), s = await started(pm);
  endId(s.daemon, 'SIGKILL'); await until(() => !runs(s.daemon));   // the program ended by itself; its file and its record stay
  const id = stranger(path.join(TSDIR, 'tailscaled.log'));   // a pager on its log, say
  fs.writeFileSync(PIDFILE, String(id.pid)); { const r = pm._rec('tailscale'); if (r.run) r.run.pid = id.pid; }   // its number was handed on
  const reads = pm.tunnelReach().up, card = await running(pm), stop = await said(() => pm.stop('tailscale'));
  await sleep(120);
  return { untouched: runs(id), reads, card, stop, acts: acts().length };
});
const sudoLeg = (def, { refuses = false, handedOn = false, elsewhere = false, silent = null, endMs = LONG } = {}) => leg('②', async () => {
  box(1000); const pm = manager(def, { mode: 'kernel', endMs }), s = await started(pm);
  if (s.sudo) NOT_OURS.add(s.sudo.pid); NOT_OURS.add(s.daemon.pid);
  const card = await running(pm); flag('sudo-refuses', refuses); flag('handed-on', handedOn); flag('planted', true); noAnswer(silent);
  const stop = await said(() => pm.stop('tailscale')); flag('planted', false); noAnswer(null);
  if (!refuses && !handedOn && !elsewhere && (!silent || silent === 'done')) await until(() => !runs(s.daemon));
  const r = { mode: s.out && s.out.mode, wrapper: !!s.sudo, card, stop, over: !runs(s.daemon) && !(s.sudo && runs(s.sudo)), acts: acts(), plain: asked.slice(), planted: linesOf('foreign.log').length, terms: linesOf('terms.log').length, number: s.sudo && s.sudo.pid, start: s.sudo && 'l' + s.sudo.starttime,
    file: pidNow(), wanted: recOf(pm).desiredUp, cardAfter: await running(pm) };
  if (refuses || (silent && !r.over)) { flag('sudo-refuses', false); r.row = (pm.status('tailscale') || {}).notEnded || null; waits(pm, LONG); r.again = await said(() => pm.stop('tailscale')); r.overThen = !runs(s.daemon); }
  return r;
});
const notSudoLeg = (def) => leg('③', async () => {
  const pm = manager(def), s = await started(pm);
  NOT_OURS.add(s.daemon.pid);   // the system refuses, though this plugin started it plainly
  const stop = await said(() => pm.stop('tailscale'));
  return { stop, acts: acts().length, lives: runs(s.daemon), file: pidNow() === s.daemon.pid, wanted: recOf(pm).desiredUp };
});

/** what this folder's own socket says to whoever asks it: 'taken', or the refusal's code */
const askSocket = () => new Promise((res) => { const s = net.connect(SOCK); s.once('connect', () => { s.destroy(); res('taken'); }); s.once('error', (e) => res(e.code)); });
/** … asked until it is refused for want of a holder (a queue that is full is held). A program is over by its number once its FIRST thread is (a zombie): on a loaded machine its others may still hold what it
 *  had opened, and a connect is taken until the last of them is gone (red once at load 41, r16706; Stop said the truth of that moment) */
const unheld = async () => { let is = ''; for (const end = Date.now() + 5000; !['ECONNREFUSED', 'ENOENT'].includes(is = await askSocket()) && Date.now() < end;) await sleep(5); return is; };
const hiddenLeg = (def) => leg('⑧', async () => {
  flag('serves', true); box(1000); const pm = manager(def, { mode: 'kernel' }), s = await started(pm);
  const serves = await until(() => fs.existsSync(SOCK)), ids = [s.sudo, s.daemon].filter((x) => x && x.pid);
  for (const id of ids) { NOT_OURS.add(id.pid); HIDDEN.add(id.pid); }
  const card = await running(pm), stop = await said(() => pm.stop('tailscale')), after = await running(pm), file = pidNow(), wanted = recOf(pm).desiredUp;
  const row = (pm.status('tailscale') || {}).notEnded || null;
  // the hub starts again there: its boot's replay, then a person's Start, then a changed setting
  let boot = null;
  if (wanted) {
    const pm2 = manager(def, { mode: 'kernel', rec: { ...recOf(pm), enabled: true } });
    await pm2._verb('tailscale', 'bootReplay')(); if (!journal.some((l) => l.includes('tailscale already runs'))) await until(() => daemons().length > 1);   // its own run is awaited (⑤ too); a second program only where it did not say that one runs
    const start = await said(() => pm2.start('tailscale')), up = recOf(pm2).desiredUp, n = notInForce().length;
    if (daemons().length === 1) { change(pm2, 'userspace'); await until(() => notInForce().length > n); await running(pm2); }
    boot = { start, up, said: journal.some((l) => l.includes('already runs') && l.includes('socket answers')), starts: daemons().length, file: pidNow() === (s.sudo && s.sudo.pid), record: JSON.stringify(recOf(pm2).run) === JSON.stringify(recOf(pm).run), told: notInForce().slice(n), row: (pm2.status('tailscale') || {}).notEnded || null };
  }
  const signals = asked.length + acts().length;
  seen(); const lived = runs(s.daemon), held = [await askSocket()];
  for (const id of ids) endId(id, 'SIGKILL');   // the person ended it on the machine; its socket's file stays
  const over = await until(() => !ids.some(runs)); held.push(daemons().some(runs) ? 'another holds it' : await unheld()); const stale = fs.existsSync(SOCK), then = await said(() => pm.stop('tailscale'));
  return { serves, two: ids.length, card, stop, after, kept: !!s.sudo && file === s.sudo.pid && wanted === true, row, boot, signals, lived, held, over, stale, then, thenOff: !(await running(pm)) };
});

/** its start is not readable just then: before the signal is asked for, or at the signal itself */
const unreadLeg = (def, atSignal) => leg('⑨', async () => {
  box(1000); const pm = manager(def, { mode: 'kernel' }), s = await started(pm); if (s.sudo) NOT_OURS.add(s.sudo.pid);
  if (atSignal) PI.signalIdentity = () => ({ ok: false, why: 'unknown' }); else PI.startTokenOf = () => ({ token: '', unread: true });
  const stop = await said(() => pm.stop('tailscale')); PI.signalIdentity = signalWas; PI.startTokenOf = startWas;
  const r = { stop, pid: s.sudo && s.sudo.pid, lives: runs(s.daemon), quiet: linesOf('terms.log').length + asked.length + acts().length === 0, file: pidNow(), wanted: recOf(pm).desiredUp, row: (pm.status('tailscale') || {}).notEnded || null };
  return { ...r, then: await said(() => pm.stop('tailscale')), over: !runs(s.daemon) };
});
const behindLeg = (def) => leg('⑩', async () => {
  const pm = manager(def), s = await started(pm), other = stranger('/var/lib/another'); fs.rmSync(PIDFILE);
  fs.writeFileSync(path.join(LOG, 'pgrep.out'), `${other.pid}\n${s.daemon.pid}\n`);
  const stop = await said(() => pm.stop('tailscale'));
  return { stop, over: !runs(s.daemon), other: runs(other) };
});

/** its file is lost, and the listing shows it only after the boot's own look: it is the Start that finds it. The boot's own run is awaited, as long as this machine
 *  needs for it: its line is said before it is over (five seconds for that line were too few once, at load 60: r18113) */
const lateLeg = (def) => leg('⑤', async () => {
  onPath(true); const s = await started(manager(def)); fs.rmSync(PIDFILE); flag('which-holds', true); flag('which.log', false);
  const pm = manager(def, { rec: { enabled: true, desiredUp: true, mode: 'userspace' } }), boot = pm._verb('tailscale', 'bootReplay')(); await until(() => linesOf('which.log').includes('tailscaled'), 20000);
  fs.writeFileSync(path.join(LOG, 'pgrep.out'), s.daemon.pid + '\n'); flag('which-holds', false); await boot;
  return { lines: journal.filter((l) => l.includes('boot replay')), starts: daemons().length, found: pidNow() === s.daemon.pid };
});

console.log('⓪ the stand-ins stand first');
{
  const at = (n) => execFileSync('/bin/sh', ['-c', `command -v ${n}`], { encoding: 'utf8' }).trim();
  ok('sudo and pgrep on this suite\'s PATH are its own stand-ins; tailscale and tailscaled are the scratch HOME\'s', at('sudo') === path.join(FAKEBIN, 'sudo') && at('pgrep') === path.join(FAKEBIN, 'pgrep') && gateOf(fs.existsSync(path.join(TSDIR, 'bin', 'tailscaled'))));
}

console.log('① another process under the old number');
{
  const r = await strangerLeg(REAL);
  ok('the program ended and its number now names another process whose words hold the name: Stop leaves that process alone', r.untouched === true, r);
  ok('… and it is never «running»: not to a browser\'s question, not on the card', r.reads === false && r.card === false, r);
  ok('… Stop answers stopped (nothing of this folder runs), sudo not asked', !!r.stop && !!r.stop.out && r.stop.out.stopped === true && r.acts === 0, r);
  const c = await strangerLeg(copy('by-its-words', ["argv.includes(`--socket=${tsSock()}`); };", "true; };"], ["i > 0 && path.basename(argv[i - 1]) === 'tailscaled'", "argv.join(' ').includes('tailscaled')"]));
  ok('RED CONTROL: a copy that knows it by a word among its arguments ends that process', c.untouched === false, c);
}

console.log('② started through sudo: the hub may not signal it');
{
  const r = await sudoLeg(REAL);
  ok('the start went through sudo, in kernel mode (the leg\'s own footing)', r.mode === 'kernel' && r.wrapper === true, r);
  ok('it reads as RUNNING (a refused signal is no «gone»)', r.card === true, r);
  ok('Stop ended it: sudo and the program under it are over, answered stopped, the file forgotten', r.over === true && !!r.stop.out && r.stop.out.stopped === true && r.file === 0 && r.wanted === false && r.cardAfter === false, r);
  ok('… the plain soft signal first, refused; then ONE act with the highest rights, asking nobody (-n)', r.plain.length === 1 && r.plain[0][0] === r.number && r.plain[0][1] === 'SIGTERM' && r.acts.length === 1 && r.acts[0][0] === '-n', r);
  const a = (r.acts && r.acts[0]) || [];
  ok('… whose only two changing words are a number and its start', a.length >= 4 && a[a.length - 2] === String(r.number) && a[a.length - 1] === r.start && !a.slice(1).some((w) => w.includes(tmp)), a.slice(-2));
  ok('… and which takes none of its programs from the hub\'s own PATH: one planted there is not run', r.planted === 0, r.planted);
  const c = await sudoLeg(copy('hub-path', ['PATH=/usr/sbin:/usr/bin:/sbin:/bin; export PATH\\n', '']));
  ok('RED CONTROL: a copy whose act names no path of its own runs the planted one with the highest rights', c.planted > 0 && c.acts.length === 1, c);
}

console.log('③ the highest rights refused, or never this start\'s');
{
  const r = await sudoLeg(REAL, { refuses: true });
  ok('sudo refuses: Stop does not say stopped, it refuses by name', !r.stop.out && r.stop.code === 'tunnel_not_allowed', r.stop);
  ok('… nothing is forgotten: the file, the wish to have it on, the card still running', r.file === r.number && r.wanted === true && r.cardAfter === true && r.over === false, r);
  ok('… and the next press, allowed, ends it', !!r.again && !!r.again.out && r.overThen === true, r.again);
  const n = await notSudoLeg(REAL);
  ok('a program this plugin did NOT start through sudo: sudo is never asked, whatever the system refused', n.acts === 0 && n.lives === true, n);
  ok('… said by name, nothing forgotten', !n.stop.out && n.stop.code === 'tunnel_not_allowed' && n.file === true && n.wanted === true, n);
  const c = await notSudoLeg(copy('sudo-for-all', [" && rec.sudo && Number", " && Number"]));
  ok('RED CONTROL: a copy that does not look at how it was started asks sudo for it', c.acts === 1, c);

  const d = await sudoLeg(REAL, { silent: 'done' });
  ok('sudo did it and gave no answer in its own bound: the end is waited for, Stop says stopped', d.over === true && !!d.stop.out && d.stop.out.stopped === true && d.file === 0 && d.wanted === false && d.acts.length === 1, d);
  for (const [silent, when] of [['not-done', 'its bound ran out before it did anything'], ['lost', 'the hub\'s starter was lost']]) {
    const q = await sudoLeg(REAL, { silent, endMs: SHORT });
    ok(`${when}: refused by its own word (never «this machine did not let VibeSpace end it»), nothing forgotten, on the row`, !q.stop.out && q.stop.code === 'tunnel_end_unanswered' && q.terms === 0 && q.file === q.number && q.wanted === true && q.cardAfter === true && !!q.row && q.row.code === 'tunnel_end_unanswered' && q.row.pid === q.number, q);
    ok('… and the next press, answered, ends it', !!q.again && !!q.again.out && q.overThen === true, q.again);
  }
  const cq = await sudoLeg(copy('late-unread', ['late = r.late;', 'late = false;']), { silent: 'not-done', endMs: SHORT });
  ok('RED CONTROL: a copy that takes no answer for a «no» blames the machine\'s rights', cq.stop.code === 'tunnel_not_allowed', cq.stop);
}

console.log('④ a program an older build started: a number alone');
{
  const r = await leg('④', async () => {
    const s = await started(manager(REAL));
    const pm = manager(REAL, { rec: { enabled: true, desiredUp: true, mode: 'userspace' } });   // the same folder, a record that holds no run
    pm.bootReplay(); await until(() => !!recOf(pm).run, 1500);
    const took = recOf(pm).run || null; pm.bootReplay(); await running(pm);
    const told = journal.filter((l) => l.includes(String(s.daemon.pid)));
    const stop = await said(() => pm.stop('tailscale'));
    return { took, start: 'l' + s.daemon.starttime, told, stop, over: !runs(s.daemon), starts: linesOf('daemon.log').length };
  });
  ok('it is taken into the record at the hub\'s start, number and start, by its own socket; not started again', !!r.took && r.took.start === r.start && r.starts === 1, r);
  ok('… said ONCE in the journal, by its number and no path', r.told.length === 1 && !r.told[0].includes(tmp), r.told);
  ok('… and Stop ends it', !!r.stop.out && r.over === true, r.stop);
  const k = await leg('④', async () => {
    box(1000); const s = await started(manager(REAL, { mode: 'kernel' })), ids = [s.sudo, s.daemon].filter(Boolean); for (const id of ids) NOT_OURS.add(id.pid);
    const pm = manager(REAL, { mode: 'kernel', rec: { enabled: true, desiredUp: true, mode: 'kernel' } });
    pm.bootReplay(); await until(() => !!recOf(pm).run);
    const took = recOf(pm).run || {}, stop = await said(() => pm.stop('tailscale')); await until(() => !ids.some(runs));
    return { two: ids.length, sudo: took.sudo, number: took.pid === (s.sudo && s.sudo.pid), stop, acts: acts().length, over: !ids.some(runs), starts: daemons().length };
  });
  ok('one an older build started in kernel mode, through sudo: known as such by the mode of the last start; Stop is one act, and both are over', k.two === 2 && k.sudo === true && k.number === true && !!k.stop.out && k.acts === 1 && k.over === true && k.starts === 1, k);
}

console.log('⑤ its file was lost while it ran');
{
  const r = await leg('⑤', async () => {
    const s = await started(manager(REAL)); fs.rmSync(PIDFILE); fs.writeFileSync(path.join(LOG, 'pgrep.out'), s.daemon.pid + '\n');
    const pm = manager(REAL), again = await said(() => pm.start('tailscale'));
    await sleep(150); const starts = linesOf('daemon.log').length, file = pidNow();
    const stop = await said(() => pm.stop('tailscale'));
    return { again, starts, found: file === s.daemon.pid, stop, over: !runs(s.daemon) };
  });
  ok('Start finds it by the listing and starts NO second one beside it', r.starts === 1 && r.found === true && !!r.again.out && r.again.out.running === true, r);
  ok('… and Stop ends it', !!r.stop.out && r.over === true, r);
  const k = await leg('⑤', async () => {
    box(1000); const s = await started(manager(REAL, { mode: 'kernel' })), ids = [s.sudo, s.daemon].filter(Boolean); for (const id of ids) NOT_OURS.add(id.pid);
    fs.rmSync(PIDFILE); fs.writeFileSync(path.join(LOG, 'pgrep.out'), s.daemon.pid + '\n');   // the listing names the program, never the sudo above it
    const pm = manager(REAL, { mode: 'kernel', rec: { enabled: true, desiredUp: true, mode: 'kernel' } }), stop = await said(() => pm.stop('tailscale')); await until(() => !ids.some(runs));
    return { two: ids.length, stop, acts: acts().map((a) => a[a.length - 2]), daemon: String(s.daemon.pid), over: !ids.some(runs) };
  });
  ok('… one started through sudo too: found by the listing, ended by one act on the program itself, and the sudo above it is over', k.two === 2 && !!k.stop.out && k.acts.length === 1 && k.acts[0] === k.daemon && k.over === true, k);
  const l = await lateLeg(REAL), one = (x) => !!x.lines && x.lines.length === 1 && x.starts === 1 && x.found === true;
  ok('listed only after the boot\'s own look: the Start finds it, no second one, and the boot\'s line says that it runs, not that a socket answered', one(l) && l.lines[0].includes('already runs') && !l.lines[0].includes('socket'), l);
  const c = await lateLeg(copy('socket-always', ["r.unread ? \"tailscale already runs: this", "true ? \"tailscale already runs: this"]));
  ok('RED CONTROL: a copy that says it of every one that runs names a socket nobody serves', one(c) && c.lines[0].includes('socket answers'), c);
}

console.log('⑥ one that does not end');
{
  const r = await leg('⑥', async () => {
    const pm = manager(REAL, { endMs: SHORT }), s = await started(pm); flag('deaf', true);
    const [a, b] = await Promise.all([said(() => pm.stop('tailscale')), said(() => pm.stop('tailscale'))]);
    const first = { a, b, terms: linesOf('terms.log').length, lives: runs(s.daemon), file: pidNow() === s.daemon.pid, wanted: recOf(pm).desiredUp, card: await running(pm) };
    flag('deaf', false); flag('slower', true); waits(pm, LONG); const stop = await said(() => pm.stop('tailscale'));
    return { ...first, stop, over: !runs(s.daemon) };
  });
  ok('not «stopped»: refused by name after its bound, the card still running, nothing forgotten', !r.a.out && r.a.code === 'tunnel_still_running' && r.lives === true && r.file === true && r.wanted === true && r.card === true, r);
  ok('… ONE soft signal, two presses at once, never a harder one', r.terms === 1 && !r.b.out && r.b.code === 'tunnel_still_running', r);
  ok('… and the next press ends it, though it takes longer than the short bound (the long one reached the plugin)', !!r.stop.out && r.over === true, r.stop);
}

console.log('⑦ the number handed on between the hub\'s proof and the act with the highest rights');
{
  const r = await sudoLeg(REAL, { handedOn: true });
  ok('the act reads the start again on the line of its signal: another start, nothing signalled', r.acts.length === 1 && r.terms === 0 && r.over === false, r);
  ok('… and Stop says neither «stopped» nor «was asked to end»: nothing was signalled, by its own word', !r.stop.out && r.stop.code === 'tunnel_birth_unknown' && r.file === r.number && r.wanted === true, r.stop);
  const c = await sudoLeg(copy('start-unread', ['if vs_same_proc "$1" "$2"; then kill -TERM "$1"; else exit ${WITHHELD}; fi', 'kill -TERM "$1"']), { handedOn: true });
  ok('RED CONTROL: a copy whose act does not read the start again ends whatever holds the number', c.terms > 0, c);

  const NOWHERE = ['PATH=/usr/sbin:/usr/bin:/sbin:/bin; export PATH', 'PATH=/nowhere; export PATH'];   // a system whose small programs lie elsewhere: the act can read no start
  const e = await sudoLeg(copy('elsewhere', NOWHERE), { elsewhere: true });
  ok('a system where the act finds none of its small programs: asked once, nothing signalled, the same word, nothing forgotten', e.acts.length === 1 && e.terms === 0 && e.over === false && !e.stop.out && e.stop.code === 'tunnel_birth_unknown' && e.file === e.number && e.wanted === true, e);
  const ce = await sudoLeg(copy('says-sent', NOWHERE, ['; else exit ${WITHHELD}; fi', '; fi']), { elsewhere: true, endMs: SHORT });
  ok('RED CONTROL: a copy whose act ends with nought there waits out the bound and says that it was asked to end', ce.terms === 0 && ce.stop.code === 'tunnel_still_running', ce);
}

console.log('⑧ a machine that hides root\'s processes');
{
  const r = await hiddenLeg(REAL);
  ok('the program serves this folder\'s socket, started through sudo, and no process of it can be read (the leg\'s own footing)', r.serves === true && r.two === 2 && r.lived === true, r);
  ok('the card reads as RUNNING by the socket', r.card === true && r.after === true, r);
  ok('Stop does not say stopped: refused by name, nothing signalled, nothing forgotten, the refusal on the row', !r.stop.out && r.stop.code === 'tunnel_hidden' && r.signals === 0 && r.kept === true && !!r.row && r.row.code === 'tunnel_hidden', r);
  ok('… and once it ended on the machine its left socket file answers nobody: Stop says stopped, the card off', r.over === true && r.stale === true && r.held.join() === 'taken,ECONNREFUSED' && !!r.then.out && r.then.out.stopped === true && r.thenOff === true, r);
  const b = r.boot || {};
  ok('the hub starts again there: its boot\'s replay and a person\'s Start put NO second one beside it, «running» is the answer, the wish to have it on is kept', b.starts === 1 && !!b.start && !!b.start.out && b.start.out.running === true && b.up === true && b.said === true, b);
  ok('… the file and the record name the same process as before', b.file === true && b.record === true, b);
  ok('… and a changed networking setting is not in force there: said on the row, and once in the journal by its code', !!b.row && b.row.code === 'tunnel_hidden' && !!b.told && b.told.length === 1 && b.told[0].includes('tunnel_hidden') && !b.told[0].includes(tmp), b);
  const c = await hiddenLeg(copy('unasked', ['await stillAnswers()', 'false', 5], ['await stillAnswers(signal)', 'false']));   // Start, a changed setting, Stop, an end that comes late, the card's reading, the sign-in
  ok('RED CONTROL: a copy that does not ask the socket shows it off and says stopped while it runs', c.card === false && !!c.stop.out && c.stop.out.stopped === true && c.lived === true, c);
  const d = (await hiddenLeg(copy('start-unasked', ['if (ours || await stillAnswers()) {', 'if (ours) {']))).boot || {};
  ok('RED CONTROL: a copy whose Start does not ask puts a second one beside it at the hub\'s start, over the kept number', d.starts > 1 && d.file === false, d);
}

console.log('⑨ its start could not be read just then');
{
  for (const [atSignal, when] of [[false, 'before the signal'], [true, 'at the signal']]) {
    const r = await unreadLeg(REAL, atSignal);
    ok(`${when}: nothing signalled, no act, its own word (never «this machine did not let VibeSpace end it»), nothing forgotten`, !r.stop.out && r.stop.code === 'tunnel_birth_unknown' && r.quiet === true && r.lives === true && r.file === r.pid && r.wanted === true && !!r.row && r.row.code === 'tunnel_birth_unknown' && r.row.pid === r.pid, r);
    ok('… and the next press, once it reads, ends it', !!r.then.out && r.over === true, r.then);
  }
  const c = await unreadLeg(copy('old-word', ["? 'tunnel_not_allowed' : 'tunnel_birth_unknown'", "? 'tunnel_not_allowed' : 'tunnel_not_allowed'"]), true);
  ok('RED CONTROL: a copy with the old word blames the machine\'s rights', c.stop.code === 'tunnel_not_allowed', c.stop);
}

console.log('⑩ which program is ours');
{
  const r = await behindLeg(REAL);
  ok('its file lost, ours standing behind another\'s in the listing: Stop finds and ends ours, the other runs on', !!r.stop.out && r.over === true && r.other === true, r);
  const c = await behindLeg(copy('first-foreign', ['foreign = foreign || Number(pid);', 'return Number(pid);']));
  ok('RED CONTROL: a copy that leaves the listing at the first one that is not ours says stopped while ours runs', !!c.stop.out && c.over === false, c);

  const D = '/opt/x/tailscaled', ROWS = [
    ['the program with this folder\'s socket', [D, '--statedir=/s', `--socket=${SOCK}`], true],
    ['… handed to sudo', ['sudo', '-n', D, '--statedir=/s', `--socket=${SOCK}`], true],
    ['another folder\'s socket', [D, '--statedir=/s', '--socket=/another/plugins/tailscale/tailscaled.sock'], false],
    ['the command line on ours', ['/opt/x/tailscale', `--socket=${SOCK}`, 'status', '--json'], false],
    ['a socket that only begins like ours', [D, `--socket=${SOCK}.old`], false],
    ['no arguments at all', [], false],
  ];
  const NUMBERS = [['nought', '0'], ['one', '1'], ['a negative', (p) => `-${p}`], ['a fraction', (p) => `${p}.5`], ['text', 'tailscaled'], ['nothing', '']];
  const t = await leg('⑩', async () => {
    const id = stranger(), pm = manager(REAL), rows = []; for (const n of [0, 1, id.pid]) NOT_OURS.add(n);   // a signal to any of them is written down, never sent
    for (const [name, argv, ours] of ROWS) {
      PLANTED.set(id.pid, argv); fs.writeFileSync(PIDFILE, String(id.pid));
      rows.push([name, pm.tunnelReach().up === ours && (ours || !!(await said(() => pm.stop('tailscale'))).out)]);
    }
    for (const n of [0, 1, id.pid]) PLANTED.set(n, ROWS[0][1]);   // each would be ours by its arguments: only the file is damaged
    for (const [name, v] of NUMBERS) { fs.writeFileSync(PIDFILE, typeof v === 'function' ? v(id.pid) : v); rows.push([`a number file that holds ${name}`, pm.tunnelReach().up === false && !!(await said(() => pm.stop('tailscale'))).out]); }
    return { rows, signals: asked.slice(), acts: acts().length, lives: runs(id) };
  });
  ok(`what is ours is read from its arguments, and a damaged number file names nobody (${ROWS.length + NUMBERS.length} rows)`, verdictOf(Array.isArray(t.rows) && t.rows.length === ROWS.length + NUMBERS.length && t.rows.every((x) => x[1] === true)), t.rows ? t.rows.filter((x) => x[1] !== true) : t);
  const cn = await leg('⑩', async () => { const pm = manager(copy('any-number', ['pid > 1 && isOurArgv(', 'isOurArgv('])); return ['1', '0', ''].map((v) => { for (const n of [0, 1]) { NOT_OURS.add(n); PLANTED.set(n, ROWS[0][1]); } fs.writeFileSync(PIDFILE, v); return pm.tunnelReach().up; }); });   // read, never stopped
  ok('RED CONTROL: a copy that takes any whole number for a process reads number one as ours (nought, and nothing, is no yes to any reader: it is no number of a process)', JSON.stringify(cn) === '[true,false,false]', cn);
  ok('… and none of them brought a signal or an act', !!t.signals && t.signals.length === 0 && t.acts === 0 && t.lives === true, t);
}

console.log('⑪ the route');
{
  const W = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8'), headOf = (verb) => `app.post('/api/plugins/:id/${verb}', `, at = W.indexOf(headOf('stop')), end = W.indexOf('\n});', at);
  const door = (verb, act) => { const i = W.indexOf(headOf(verb)); return new Function('plugins', 'pluginRefusal', 'ownPress', `return ${W.slice(i + headOf(verb).length, W.indexOf('\n});', i) + 2)};`)({ [verb]: act }, () => { throw new Error('another door'); }, () => true); };   // (pressed by the person: scripts/test-own-press.mjs)
  const press = async (e, verb = 'stop') => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } }; await door(verb, async () => { throw e; })({ params: { id: 'tailscale' } }, res); return { code: res.code, body: res.body }; };
  const refusal = (code, pid) => Object.assign(new Error('it runs'), { code, pid });
  const a = at > 0 && end > at ? await press(refusal('tunnel_not_allowed', 4242)) : {}, b = at > 0 && end > at ? await press(refusal('tunnel_hidden', null)) : {};
  ok('a refused Stop answers 400 with its code and the number the words name; where no number is known, none', a.code === 400 && JSON.stringify(a.body) === JSON.stringify({ error: 'it runs', code: 'tunnel_not_allowed', pid: 4242 }) && b.code === 400 && JSON.stringify(b.body) === JSON.stringify({ error: 'it runs', code: 'tunnel_hidden' }), { a, b });
  const starts = W.includes(headOf('start')), s = starts ? await press(Object.assign(new Error('no start'), { code: 'tunnel_not_started', why: 'EACCES' }), 'start') : {}, o = starts ? await press(Object.assign(new Error('no start'), { code: 'relay_unread', why: 'more than a word' }), 'start') : {};
  ok('a Start that could not be made answers 400 with its code and the system\'s own word, which the page words (r16551); another refusal\'s why stays here', s.code === 400 && JSON.stringify(s.body) === JSON.stringify({ error: 'no start', code: 'tunnel_not_started', why: 'EACCES' }) && o.code === 400 && JSON.stringify(o.body) === JSON.stringify({ error: 'no start', code: 'relay_unread' }), { s, o });
}

console.log('⑫ the page\'s words');
{
  const ui = fs.readFileSync(path.join(REPO, 'src/lib/plugins-ui.js'), 'utf8');
  const dict = (lang) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${lang}.js`), 'utf8');
  const CODES = ['tunnel_not_allowed', 'tunnel_still_running', 'tunnel_birth_unknown', 'tunnel_hidden', 'tunnel_end_unanswered', 'tunnel_no_device', 'tunnel_no_program', 'tunnel_no_rights', 'tunnel_start_ended', 'tunnel_not_started'], P = fs.readFileSync(path.join(REPO, 'src/plugins/tailscale.js'), 'utf8');
  ok('every code this plugin refuses with is read here: the five of a Stop, the three of what the machine lacks, the two of a start that ended at once or could not be made', JSON.stringify([...new Set(P.match(/\btunnel_[a-z_]+/g))].sort()) === JSON.stringify([...CODES].sort()), P.match(/\btunnel_[a-z_]+/g));
  const keys = CODES.map((c) => { const m = new RegExp(`c === '${c}' \\? t\\('((?:[^'\\\\]|\\\\.)*)'`).exec(ui); return m ? m[1].replace(/\\'/g, "'") : null; });
  ok('… and worded by its code on the page', verdictOf(keys.every(Boolean)), keys);
  // the row's facts, their own statements run over a stand-in of the page: what a card draws for a refusal, for a lack, and for one that
  // VibeSpace may start and no more; each with what its button asks for when it is pressed
  const iA = ui.indexOf('if (isTunnel && p.notEnded) {'), iZ = ui.indexOf('// 主开发 r15540: the last install was refused', iA), draw = (p, isTunnel = true, text = ui.slice(iA, iZ)) => {
    const asks = [], buttons = [], going = [], el = (tag) => { const e = { dataset: {}, textContent: '', kids: [], append(...k) { this.kids.push(...k); } }; if (tag === 'button') buttons.push(e); return e; };
    const r = new Function('p', 'isTunnel', 'document', 'relayRefusalWords', 't', 'act', 'api', `let tone = '', fact = null; ${text}; return { tone, fact };`)(p, isTunnel, { createElement: el }, (x) => `words of ${x.code}`, (s, v) => s.replace('{pid}', v && v.pid), (go) => { going.push(go()); }, async (verb, o) => { asks.push(verb + (o ? ' ' + o.body : '')); });
    const words = (x) => (typeof x === 'string' ? x : x.textContent + x.kids.map(words).join('')), flat = (f) => (!f ? [] : Object.keys(f.dataset).length ? [[words(f), ...Object.entries(f.dataset).flat()]] : f.kids.flatMap(flat));
    return { tone: r.tone, says: flat(r.fact), asks, press: async () => { for (const b of buttons) b.onclick({ stopPropagation() { } }); await Promise.all(going); return asks; } };
  };
  const N = { notEnded: { code: 'a', pid: 7 } }, U = { notInForce: { code: 'b' } }, drawn = iA > 0 && iZ > iA ? [draw(N), draw(U), draw({ ...N, ...U }), draw({}), draw({ ...N, ...U, startOnly: { pid: 9 } }, false)].map(({ tone, says }) => ({ tone, says })) : [];
  ok('the row draws a refused Stop, a lack, and both, each in its words; nothing where there is none, and nothing on another card', JSON.stringify(drawn) === JSON.stringify([{ tone: 'warn', says: [['words of a', 'notEnded', 'a']] }, { tone: 'warn', says: [['words of b', 'notInForce', 'b']] }, { tone: 'warn', says: [['words of a', 'notEnded', 'a'], ['words of b', 'notInForce', 'b']] }, { tone: '', says: [] }, { tone: '', says: [] }]), drawn);
  const facts = ui.slice(iA, iZ), stands = draw({ notEnded: { code: 'a', pid: 7, off: true }, startOnly: { pid: 7 } }), only = draw({ startOnly: { pid: 9 } }), pressed = await stands.press(), none = await draw(N).press();
  ok('a person\'s Off that was refused and still stands: the row says what a changed setting will do, and its one press, «Keep it on», asks for the switch and then for a Start; a refusal that is no such Off has no press (r16499)', stands.says.length === 1 && stands.says[0][0].startsWith('words of a As long as this Off stands,') && stands.says[0][0].endsWith('Keep it on') && JSON.stringify(pressed) === '["enabled {\\"enabled\\":true}","start"]' && none.length === 0, { stands, pressed, none });
  const own = draw({ notEnded: { code: 'a', pid: 7, anew: true } }), old = draw({ notEnded: { code: 'a', pid: 7, anew: true } }, true, facts.replace('p.notEnded.anew', 'false')), itself = (d) => d.says.length === 1 && d.says[0][0].startsWith('The networking settings were changed, and Tailscale (pid 7) did not end for that: ') && d.says[0][0].includes('There is nothing to press: once it has ended, VibeSpace starts it again, once') && d.says[0][1] === 'notEnded' && d.says[0][2] === 'a';
  ok('a changed setting that was refused: the row says in words of its own what happens by itself, in place of the refusal\'s words, and has no press (r16997)', own.tone === 'warn' && itself(own) && (await own.press()).length === 0, own.says);
  ok('RED CONTROL: a page that does not ask for that case draws the refusal\'s words', facts.includes('p.notEnded.anew') && !itself(old) && JSON.stringify(old.says) === JSON.stringify([['words of a', 'notEnded', 'a']]), old.says);
  const half = await draw({ notEnded: { code: 'a', pid: 7, off: true } }, true, facts.replace("await api('start'); }", '}')).press();
  ok('RED CONTROL: a page whose press sets the switch alone takes no Off back', facts.includes("await api('start'); }") && half.length === 1, half);
  ok('one that VibeSpace may start and nothing more: said while it runs, with its number, and no warning; a refused Stop says it in its place', only.tone === '' && only.says.length === 1 && only.says[0][0].includes('sudo kill 9') && only.says[0][1] === 'startOnly' && !stands.says.some((x) => x.includes('startOnly')), { only, stands });
  // a start that ended at once, its own words: what ran before is back, or it is not; what the log said last, where it said anything
  const lineOf = (at) => { const i = ui.indexOf(at); return i < 0 ? '' : ui.slice(i + at.length, ui.indexOf('\n', i)); }, tail = lineOf('const afterStart = (x) => '), BROUGHT = lineOf('const broughtBack = (x) => '), ENDED = lineOf("c === 'tunnel_start_ended' ? "), NOT_MADE = lineOf("c === 'tunnel_not_started' ? ");
  const end3 = (x, T, line = ENDED) => (tail && BROUGHT && line ? new Function('x', 't', `const broughtBack = (x) => ${BROUGHT} const afterStart = (x) => ${tail} return ${line};`)(x, T) : ''), T = (s, v) => (v && (v.said || v.why) ? s.replace('{said}', v.said).replace('{why}', v.why) : s);
  const w = [end3({ back: true, said: 'no route' }, T), end3({ said: 'no route' }, T), end3({}, T)];
  ok('a start that ended at once: the row says so, whether the form before is back, and the last line of the log where there is one', w.every((x) => x.startsWith('Tailscale was started and ended again within seconds. ')) && w[0].includes('as it ran before: connections that were open dropped. Its settings') && !w[1].includes('as it ran before') && w[1].includes('turn it off and then on') && w[0].endsWith('no route') && w[1].endsWith('no route') && !w[2].includes('last line'), w);
  const nm = end3({ why: 'EACCES' }, T, NOT_MADE), nb = end3({ back: true, why: 'EACCES' }, T, NOT_MADE);
  ok('… and one that could not be made: that, the same way on, and the system\'s own word; never the log\'s', nm.startsWith('Tailscale could not be started. ') && nm.includes('turn it off and then on') && nm.endsWith('EACCES') && !nm.includes('last line') && nb.includes('as it ran before') && nb.endsWith('EACCES'), { nm, nb });
  const LACK = ['tunnel_no_device', 'tunnel_no_rights'].map((c) => lineOf(`c === '${c}' ? `).replace(/ {3}\/\/ .*$/, '')), lk = LACK.map((line) => [end3({ back: true }, T, line), end3({}, T, line)]);
  ok('a lack that was met only at the start, with the form before brought back: the row says that Tailscale was ended and started again, and that open connections dropped; where it ran on, neither (r16551)', lk.every(([b, n]) => n.endsWith('Choose Auto or Userspace in its settings.') && b === n + ' Tailscale had been ended for this and was started again as it ran before: connections that were open dropped.'), lk);
  const more = [...`${facts}${BROUGHT}${tail}${ENDED}${NOT_MADE}`.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));   // every sentence of these facts
  ok(`… each sentence of these facts in Chinese and in Japanese (${more.length})`, more.length === 11 && verdictOf(['zh', 'ja'].every((l) => { const d = dict(l); return more.every((k) => d.includes(JSON.stringify(k) + ':')); })), more);
  ok('… and each code\'s words too', verdictOf(['zh', 'ja'].every((l) => { const d = dict(l); return keys.every((k) => !!k && d.includes(JSON.stringify(k) + ':')); })));
  const said3 = [keys[3] || '', ...['zh', 'ja'].map((l) => ((dict(l).split('\n').find((x) => x.includes(JSON.stringify(keys[3]) + ':')) || '').split('": "')[1] || '').replace(/\\"/g, '"'))];
  ok('a hidden one\'s words name the listing that prints the arguments on Linux and on a Mac, and how to end the one it shows', verdictOf(said3.every((w) => w.includes('ps axww -o pid,args') && w.includes('sudo kill') && !w.includes('pgrep'))), said3);
  // the command as a person copies it, its search run over three lines of such a listing: ours, the system's own, and the search itself
  const LINES = [`4242 /opt/x/tailscaled --statedir=/s --socket=${SOCK} --tun=tailscale0`, '77 /usr/sbin/tailscaled --state=/var/lib/tailscale/tailscaled.state --socket=/run/tailscale/tailscaled.sock'];
  const shows = said3.map((w) => { const m = /grep "([^"]+)"/.exec(w); if (!m) return null; return [...LINES, `78 grep ${m[1]}`].map((l) => new RegExp(m[1]).test(l)); });
  ok('… its search shows the line of ours, and neither the system\'s own nor the search\'s own line (r16446)', JSON.stringify(shows) === JSON.stringify([[true, false, false], [true, false, false], [true, false, false]]), shows);
  ok('… and the way on only where the command ran and its list shows none (one that failed shows no list): the leftover file is to be deleted, in each language', verdictOf(said3.every((w, i) => w.split('tailscaled.sock').length === 3 && w.includes(['ran without an error and the list shows none', '没有报错、列表里也没有', 'エラーなく終わり、一覧に'][i]))), said3);
}

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
