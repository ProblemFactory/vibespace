#!/usr/bin/env node
// B-55ac (主开发 r16499, lane bl-tests-a): A START THAT ENDS IN ITS FIRST SECONDS. A changed setting ended the program that ran, the new start
// ended at once, nothing came back and nothing was said: the card read «stopped» with its switch on, and the reason stood in the log alone.
//   ① two ordinary roads to it, after a changed setting: sudo gave no answer to the question and then refuses the start; sudo says yes and the
//      program ends at once (a container that has the device and may not use the network). The row says so by name with the last line of the
//      log, and the form that ran before is started again, once; also where no start was made at all: sudo gives its answer only then, the
//      program cannot be executed, the plugin's folder cannot be written
//   ② none before it: a person's Start, the hub's own; what was asked meanwhile (an Off, another setting) has the last word
//   ③ an end that is no failed start: one this hub ordered, one somebody asked for, one after the first seconds; and one that is, though a Stop was
//      refused before it
// Every «while» below is held open by a flag the leg itself takes away, never by a time; where nothing is to happen, a Stop stands behind the line of
// orders and is answered.
// What a Stop ends and what it says: test-tailscale-stop; two orders at once: test-tailscale-orders; who wished it on: test-tailscale-wish; a
// setting this machine cannot meet: test-tailscale-lacks; what sudo answers: test-tailscale-sudo. The box, its stand-ins and its limit by name:
// scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-first-seconds.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // §113's order: the first import after node's own
import { endId } from './lib/ends-by-identity.mjs';
import { tailscaleBox, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, tmp, TSDIR, NOT_OURS, modeKey, OPTS, linesOf, daemons, flag, box, noAnswer, onPath, copy, manager: made, change, settled, exits, recOf, said, journal, notInForce, leg, started, tally, born, running } = tailscaleBox({ name: 'tailscale-first-seconds', ok });
const manager = (def, o) => made(def, { firstMs: null, ...o });   // the plugin's own first seconds: every leg here ends with a Stop, so that nothing comes back into the next one

const PROXY = '--tun=userspace-networking', WORDS = 'the tunnel could not be made: operation not permitted';
const terms = () => linesOf('terms.log').length;
const rowOf = (pm) => (pm.status('tailscale') || {}).notInForce || null;
const ended = () => journal.filter((l) => l.includes('ended again after')), noStart = () => journal.filter((l) => l.includes('tailscaled could not be started')).length;
/** `n` programs were started, and the one that runs has written its birth (one that ended before that is waited for by nobody) */
const up = (n) => until(() => { const t = tally(); return t.starts >= n && daemons().some((b) => t.run.includes(b.pid)); });
/** a Stop behind the line of orders, answered: whatever was still to be started has been, and is counted */
const closed = async (pm) => { await said(() => pm.stop('tailscale')); return tally().starts; };
/** what stands once the start has ended: `back` = the form before is to come back, and the leg waits for that; else for the row's words, or (a copy
 *  that says nothing) for the end alone */
const after = async (pm, n, { back = true, says = true } = {}) => {
  await until(() => exits.length >= n && (!says || !!(rowOf(pm) || {}).said));
  if (back) { await until(() => (rowOf(pm) || {}).back === true); await up(n + 1); }
  const met = { ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp, setting: OPTS.get(pm).S[modeKey], told: notInForce().length, ended: ended(), terms: terms(), card: await running(pm) }, all = await closed(pm);
  return { ...met, all, full: !tally().last.includes(PROXY) };
};

/** a proxy runs, the hub is not root and this user may open the tunnel device; Kernel is chosen. `refused` = sudo gives no answer to the
 *  question, and then refuses the start; `ends` = sudo says yes, and the program ends at once */
const kernelLeg = (def, how, o) => leg('①', async () => {
  box(1000); const pm = manager(def); await started(pm);
  if (how === 'refused') { noAnswer('look'); flag('sudo-refuses', true); } else flag('ends-full', true);
  change(pm, 'kernel'); await settled(pm); return after(pm, 2, o);
});
/** sudo gives no answer to the question; the proxy is ended for that start, which asks once more and is told no: no start is made */
const answeredLeg = (def) => leg('①', async () => {
  box(1000, () => { if (terms()) { noAnswer(null); flag('sudo-asks', true); } }); const pm = manager(def); await started(pm); noAnswer('look');
  change(pm, 'kernel'); await settled(pm); if (tally().starts > 1) await born(2);
  const met = { ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp, told: notInForce().length, card: await running(pm) }; return { ...met, all: await closed(pm) };
});
/** a proxy runs, and once it is ended for the full tunnel nothing can be started, the form before neither: `exec` = the program may not be executed
 *  (the system refuses the start itself), `log` = its log cannot be written (the start is not reached). Then that is over, and a mode is chosen */
const notMadeLeg = (def, how) => leg('①', async () => {
  const exe = path.join(TSDIR, 'bin', 'tailscaled'), log = path.join(TSDIR, 'tailscaled.log'); let shut = how === 'log';
  box(0, () => { if (shut && terms() && !fs.statSync(log).isDirectory()) { fs.rmSync(log); fs.mkdirSync(log); } }); const pm = manager(def); await started(pm);
  if (how === 'exec') fs.chmodSync(exe, 0o644);
  change(pm, 'kernel'); await settled(pm); if (how === 'exec') await until(() => noStart() >= (def === REAL ? 2 : 1));   // the system's refusal is heard a turn later; a copy tries once
  const met = { ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp, tried: noStart(), ended: ended().length };
  shut = false; if (how === 'exec') fs.chmodSync(exe, 0o755); else fs.rmSync(log, { recursive: true });
  change(pm, 'userspace'); await settled(pm); if (tally().starts > 1) await born(2); const then = { ...tally(), row: rowOf(pm) };
  return { met, then, all: await closed(pm) };
});
/** the other way round: the full tunnel runs, and the proxy ends at once (its port is another program's) */
const proxyLeg = (def, o) => leg('①', async () => {
  box(0); const pm = manager(def, { mode: 'kernel' }); await started(pm); flag('ends-proxy', true);
  change(pm, 'userspace'); await settled(pm); return after(pm, 2, o);
});
/** the form that ran before ends at once too */
const bothLeg = (def, loops = false) => leg('①', async () => {
  box(0); const pm = manager(def); await started(pm); flag('ends-full', true); flag('ends-proxy', true);
  change(pm, 'kernel'); await settled(pm); await until(() => exits.length >= 3); if (loops) await until(() => tally().starts > 3); else await until(() => !!(rowOf(pm) || {}).said && !rowOf(pm).back);
  const met = { ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp }; flag('ends-full', false); flag('ends-proxy', false);
  return { ...met, all: await closed(pm) };
});
/** the full tunnel was chosen and is still in its first seconds when another row is changed; the start of THAT one ends at once */
const youngLeg = (def, o) => leg('①', async () => {
  box(0); const pm = manager(def); await started(pm); change(pm, 'kernel'); await settled(pm); await born(2); flag('ends-full', true);
  change(pm, true, 'magicDns'); await settled(pm); await until(() => exits.length >= 3);
  if (o) { await until(() => exits.length >= 4); return { ...tally(), row: rowOf(pm), all: await closed(pm) }; }
  return after(pm, 3);
});

/** nothing runs, and a start with the full tunnel ends at once: a person's, or the hub's own at its boot; then a mode that stays up is chosen */
const aloneLeg = (def, { boot = false, says = true } = {}) => leg('②', async () => {
  box(0); flag('ends-full', true); const pm = manager(def, { mode: 'kernel', rec: { enabled: true, desiredUp: boot, mode: 'kernel' } });
  const start = boot ? await pm._verb('tailscale', 'bootReplay')() : await said(() => pm.start('tailscale'));
  await until(() => exits.length >= 1 && (!says || !!(rowOf(pm) || {}).said));
  const met = { ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp };
  change(pm, 'userspace'); await settled(pm); if (says) await born(2);
  const then = { ...tally(), row: rowOf(pm) }; return { start, met, then, all: await closed(pm) };
});
/** the log cannot be written when a person presses Start, or when the hub makes its own; then it can, and a mode is chosen */
const shutLeg = (def, boot) => leg('②', async () => {
  const log = path.join(TSDIR, 'tailscaled.log'); fs.rmSync(log, { force: true, recursive: true }); fs.mkdirSync(log);
  box(0); const pm = manager(def, { rec: { enabled: true, desiredUp: boot, mode: 'userspace' } });
  const start = boot ? await pm._verb('tailscale', 'bootReplay')() : await said(() => pm.start('tailscale')), met = { ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp }; fs.rmSync(log, { recursive: true });
  change(pm, 'kernel'); await settled(pm); if (tally().starts) await born(1); const then = { ...tally(), row: rowOf(pm) }; return { start, met, then, all: await closed(pm) };
});
/** a person's Start has ended at once, and another VibeSpace of this home then starts the program both share, and ends it. This one's card is read
 *  before that, while it runs, and after it; then a mode is chosen here */
const sharedLeg = (def) => leg('②', async () => {
  box(0); flag('ends-full', true); const pm = manager(def, { mode: 'kernel' }); await said(() => pm.start('tailscale'));
  await until(() => exits.length >= 1 && !!(rowOf(pm) || {}).said); await running(pm); const before = rowOf(pm), two = manager(REAL); await started(two);
  const met = { before, row: rowOf(pm), run: tally().run.length }; await running(pm); const all = await closed(two), later = rowOf(pm);
  change(pm, 'userspace'); await settled(pm); return { ...met, all, later, then: await closed(pm) };
});
/** the form before has come back and is over its own first seconds; another VibeSpace of this home ends it, this one's card is read, and a mode is chosen here */
const endedThereLeg = (def) => leg('②', async () => {
  box(0); const pm = manager(def); await started(pm); flag('ends-full', true); flag('ends-later', true); change(pm, 'kernel'); await settled(pm); await born(2);
  OPTS.get(pm).own.opts.tunnelFirstMs = 0; flag('ends-later', false); await until(() => (rowOf(pm) || {}).back === true); await up(3); await running(pm);
  const before = rowOf(pm), all = await closed(manager(REAL)); await running(pm); const row = rowOf(pm);
  change(pm, 'userspace'); await settled(pm); return { before, all, row, then: await closed(pm) };
});
/** the start of a changed setting has ended, and the form before is on its way: its program is being looked for. Meanwhile `off` = a person's Off is
 *  pressed; else the mode that ran before is chosen again, by name */
const meanwhileLeg = (def, off, n) => leg('②', async () => {
  onPath(true); box(0); const pm = manager(def); await started(pm); flag('ends-full', true); flag('ends-later', true);
  change(pm, 'kernel'); await settled(pm); await born(2); await running(pm); const looks = () => linesOf('which.log').filter((w) => w === 'tailscaled').length, was = looks(); flag('which-holds', true); flag('ends-later', false);
  await until(() => exits.length >= 2 && looks() > was);
  const pressed = off ? said(() => pm.stop('tailscale')) : null; if (!off) change(pm, 'userspace'); flag('which-holds', false);
  const stop = await pressed; if (!off) { await settled(pm); await up(n); }
  const met = { stop, ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp }; return { ...met, all: off ? tally().starts : await closed(pm) };
});

/** the full tunnel, chosen a moment ago, is ended by a soft signal that this hub did not send (`sudo kill`, as a refused Stop's own words name it) */
const killedLeg = (def, back = false) => leg('③', async () => {
  box(0); const pm = manager(def); await started(pm); change(pm, 'kernel'); await settled(pm); await born(2); endId(daemons()[1], 'SIGTERM');
  return after(pm, 2, { back, says: false });   // it wrote nothing: there is no last line to wait for
});
/** a Stop in the first seconds of a start: its end is that Stop's */
const stoppedLeg = (def, line = 0) => leg('③', async () => {
  box(0); const pm = manager(def); await started(pm); const stop = await said(() => pm.stop('tailscale'));
  await until(() => exits.length >= 1 && ended().length >= line); return { stop, ...tally(), ended: ended().length, row: rowOf(pm) };
});
/** sudo's rule names this program alone: the full tunnel is started by it, another row is changed, and the Stop for that is refused. The program then
 *  ends by itself, still in its first seconds */
const refusedStopLeg = (def, o) => leg('③', async () => {
  box(1000); const pm = manager(def); await started(pm); flag('sudo-narrow', true); flag('ends-full', true); flag('ends-later', true);
  change(pm, 'kernel'); await settled(pm); await born(2); for (const b of tally().run) NOT_OURS.add(b); NOT_OURS.add(daemons()[1].pid);
  change(pm, true, 'magicDns'); await settled(pm); const stop = (pm.status('tailscale') || {}).notEnded || null; flag('ends-later', false);
  return { stop, ...await after(pm, 2, o) };
});
/** the first seconds are over (the leg gives them no length) when the start of a changed setting ends */
const lateLeg = (def, o) => leg('③', async () => {
  box(0); const pm = manager(def, { firstMs: 0 }); await started(pm); flag('ends-full', true); change(pm, 'kernel'); await settled(pm); return after(pm, 2, o);
});

const UNWATCHED = copy('unwatched', ["child.once('exit', (code, signal) => ended(signal ? !/^SIG(TERM|INT|HUP)$/.test(signal) : code !== 0));", '']);
const back3 = (r, last) => r.starts === 3 && r.run.length === 1 && r.full === last && !!r.row && r.row.code === 'tunnel_start_ended' && r.row.back === true && r.wanted === true && r.card === true && r.told === 0 && r.all === 3;

console.log('① a changed setting whose start ends at once');
{
  for (const [how, words, last] of [['refused', 'sudo gave no answer in time to the question, and then refuses the start', 'sudo: a password is required'], ['ends', 'sudo says yes, and the program ends at once', WORDS]]) {
    const r = await kernelLeg(REAL, how), c = await kernelLeg(UNWATCHED, how, { back: false, says: false });
    ok(`Kernel, ${words}: the proxy that ran before is started again, once, and it runs`, back3(r, false) && r.terms === 1 && r.setting === 'kernel', r);
    ok('… the row says it by name, with the last line of the log, plain; the journal says one line and names no path', !!r.row && r.row.said === last && r.ended.length === 1 && !JSON.stringify([r.row, r.ended]).includes(tmp), r);
    ok('RED CONTROL: a copy that does not watch its start leaves nothing running, and the row silent', c.starts === 2 && c.run.length === 0 && c.row === null && c.ended.length === 0 && c.card === false && c.all === 2 && c.wanted === true, c);
  }
  const cb = await kernelLeg(copy('not-back', ['await act.start({ beside: ran, back: form });', 'await act.start({ beside: ran });']), 'ends', { back: false });
  ok('RED CONTROL: a copy that only says it brings nothing back', cb.run.length === 0 && !!cb.row && cb.row.code === 'tunnel_start_ended' && !cb.row.back && cb.all === 2, cb);
  const LEFT = copy('left-ended', ['if (newest === was && form && unmet) await act.back(', 'if (false) await act.back(']), an = await answeredLeg(REAL), ca = await answeredLeg(LEFT);
  ok('Kernel, sudo gave no answer to the question and says no when the start asks again: no start is made, and the proxy ended for it is started again; the row says what is lacking', an.starts === 2 && an.run.length === 1 && an.last.includes(PROXY) && !!an.row && an.row.code === 'tunnel_no_rights' && an.row.back === true && an.wanted === true && an.card === true && an.told === 1 && an.all === 2, an);
  ok('RED CONTROL: a copy that brings the form before back only for a start that was made leaves nothing running', ca.starts === 1 && ca.run.length === 0 && ca.card === false && ca.all === 1, ca);
  for (const [how, words, why, copied] of [['exec', 'the program may not be executed', 'EACCES', copy('unheard', ["if (!child.pid) ended(true, String((e && e.code) || ''));", ''])], ['log', 'its log cannot be written', 'EISDIR', copy('unsaid-setting', ["unmet = { code: 'tunnel_not_started', why: String(e.code) };", ''])]]) {
    const r = await notMadeLeg(REAL, how), c = await notMadeLeg(copied, how);
    ok(`${words}: the start for the setting is not made, nor the form before it; the row says so with the system's own word, never that it ended again`, r.met.starts === 1 && r.met.run.length === 0 && !!r.met.row && r.met.row.code === 'tunnel_not_started' && r.met.row.why === why && r.met.row.said === undefined && !r.met.row.back && r.met.wanted === true && r.met.ended === 0 && r.met.tried === (how === 'exec' ? 2 : 0), r);
    ok('… and a mode chosen once that is over starts it, and the row is clear', r.then.starts === 2 && r.then.run.length === 1 && r.then.row === null && r.all === 2, r);
    ok('RED CONTROL: a copy that does not say it leaves the row silent, and the mode chosen next starts nothing', c.met.row === null && c.met.run.length === 0 && c.all === 1, c);
  }
  const p = await proxyLeg(REAL), cp = await proxyLeg(copy('any-form', ['{ kernel: runsFull(), only:', '{ kernel: false, only:']), { back: false });
  ok('the other way round, the full tunnel ran and the proxy ends at once: the full tunnel is started again', back3(p, true) && p.setting === 'userspace', p);
  ok('RED CONTROL: a copy that takes the proxy for the form before starts what has just ended', cp.all === 3 && !cp.full, cp);
  const b = await bothLeg(REAL), cl = await bothLeg(copy('for-ever', ['act.start({ beside: form.beside, wished, form })', 'act.start({ beside: form.beside, wished, form, back: form })']), true);
  ok('the form before ends at once too: that is said, never that it came back, and nothing more is started', b.starts === 3 && b.run.length === 0 && !!b.row && b.row.code === 'tunnel_start_ended' && !b.row.back && b.row.said === WORDS && b.wanted === true && b.all === 3, b);
  ok('RED CONTROL: a copy that brings the form before back each time starts it for ever', cl.starts > 3, cl);
  const y = await youngLeg(REAL), cy = await youngLeg(copy('young-kept', ['const young = newest && newest.form &&', 'const young = null && newest.form &&']), true);
  ok('another row is changed while the new form is still in its first seconds, and that start ends: the form that had stayed comes back, not the one that never did', y.starts === 4 && y.run.length === 1 && y.full === false && !!y.row && y.row.back === true && y.all === 4, y);
  ok('RED CONTROL: a copy that takes whatever runs for the form before ends with nothing', cy.starts === 4 && cy.run.length === 0 && cy.all === 4, cy);
}

console.log('② none before it, and what is asked meanwhile');
{
  for (const boot of [false, true]) {
    const r = await aloneLeg(REAL, { boot });
    ok(`${boot ? 'the hub\'s own start' : 'a person\'s Start'} ends at once: the row says why, nothing is started again, still wished on`, (boot || (!!r.start && !!r.start.out && r.start.out.starting === true)) && r.met.starts === 1 && r.met.run.length === 0 && !!r.met.row && r.met.row.code === 'tunnel_start_ended' && r.met.row.said === WORDS && !r.met.row.back && r.met.wanted === true, r);
    ok('… and a mode that stays up, once chosen, starts it and clears the row', r.then.starts === 2 && r.then.run.length === 1 && r.then.row === null && r.all === 2, r);
  }
  const UNSAID = copy('unsaid', ["unmet = { code: 'tunnel_not_started', why: String(e.code) };", '']);
  for (const boot of [false, true]) {
    const r = await shutLeg(REAL, boot), c = await shutLeg(UNSAID, boot);
    ok(`${boot ? 'the hub\'s own start' : 'a person\'s Start'} where the log cannot be written: ${boot ? '' : 'refused, '}the row says why with the system's own word, still wished on, and a mode chosen once it can be written starts it`, (boot || (!!r.start && r.start.code === 'tunnel_not_started')) && r.met.starts === 0 && !!r.met.row && r.met.row.code === 'tunnel_not_started' && r.met.row.why === 'EISDIR' && r.met.wanted === true && r.then.starts === 1 && r.then.run.length === 1 && r.then.row === null && r.all === 1, r);
    ok('RED CONTROL: a copy that says a lack alone leaves the row silent, and that mode starts nothing', c.met.row === null && c.all === 0, c);
    if (boot) continue;
    const o = await shutLeg(copy('own-error', ['throw Object.assign(new Error(`tailscaled could not be started (${e.code})`), unmet);', 'throw e;']), boot);
    ok('… that press is answered with the row\'s own code and the system\'s word, and no path of this machine (r16551)', r.start.words.includes('EISDIR') && !r.start.words.includes(tmp), r.start);
    ok('RED CONTROL: a copy that hands on what the system said answers with its code and the path', o.start.code === 'EISDIR' && o.start.words.includes(tmp), o.start);
  }
  const ca = await aloneLeg(UNWATCHED, { says: false });
  ok('RED CONTROL: a copy that does not watch its start says nothing, and the mode chosen next starts nothing', ca.met.row === null && ca.then.starts === 1 && ca.all === 1, ca);
  const sh = await sharedLeg(REAL), csh = await sharedLeg(copy('row-stands', ['return up && !back && !LACKS[lack.code] ? {} :', 'return']));
  const chid = await sharedLeg(copy('row-hidden', ['(tsOurDaemonPid() || out.unread ? !word.back : word.back && !last)', '(!tsOurDaemonPid() && !out.unread && word.back && !last)']));
  ok('… and so does one that another VibeSpace of this home starts: the row says no more that it ended, nor once that one is stopped there, and a mode chosen here then starts nothing', !!sh.before && sh.before.code === 'tunnel_start_ended' && sh.run === 1 && sh.row === null && sh.all === 2 && sh.later === null && sh.then === 2, sh);
  ok('RED CONTROL: a copy that hides the word and keeps it says it again after that Stop, and starts Tailscale over it', chid.row === null && !!chid.later && chid.later.code === 'tunnel_start_ended' && chid.then === 3, chid);
  ok('RED CONTROL: a copy that asks for no running one says it of a program that runs', csh.run === 1 && !!csh.row && csh.row.code === 'tunnel_start_ended', csh);
  const et = await endedThereLeg(REAL), cet = await endedThereLeg(copy('back-stands', ['(tsOurDaemonPid() || out.unread ? !word.back : word.back && !last)', '((tsOurDaemonPid() || out.unread) && !word.back)']));
  ok('the form before had come back, and another VibeSpace of this home ends it: the row says no more of the start that failed, and a mode chosen here starts nothing over that Stop', !!et.before && et.before.back === true && et.all === 3 && et.row === null && et.then === 3, et);
  ok('RED CONTROL: a copy that ends the word only where one runs says it again, and starts Tailscale over that Stop', !!cet.row && cet.row.code === 'tunnel_start_ended' && cet.then === 4, cet);
  const o = await meanwhileLeg(REAL, true), co = await meanwhileLeg(copy('back-unread', ['act.start({ beside: form.beside, wished, form })', 'act.start({ beside: form.beside, form })']), true);
  ok('an Off pressed while the form before is on its way: it is not started, off is what is kept, and the row is clear', !!o.stop && !!o.stop.out && o.stop.out.stopped === true && o.starts === 2 && o.run.length === 0 && o.wanted === false && o.row === null, o);
  ok('RED CONTROL: a copy that does not read the wish again starts it over that Off', co.starts === 3, co);
  const m = await meanwhileLeg(REAL, false, 4), cm = await meanwhileLeg(copy('setting-taken', ['if (!form) { spawnedAt = asks; unmet = null; }', 'spawnedAt = asks; if (!form) unmet = null;']), false, 3);
  ok('another setting chosen while the form before is on its way is put in force behind it, and the row is clear', m.starts === 4 && m.run.length === 1 && m.row === null && m.all === 4, m);
  ok('RED CONTROL: a copy that takes the form before for the newest setting leaves the row saying «not in force»', cm.starts === 3 && !!cm.row && cm.row.code === 'tunnel_start_ended' && cm.all === 3, cm);
}

console.log('③ an end that is no failed start');
{
  const k = await killedLeg(REAL), ck = await killedLeg(copy('any-end', ['if (form && failed) order(', 'if (form) order(']), true);
  ok('somebody ends it by a soft signal in its first seconds: said, and nothing is brought back', k.starts === 2 && k.run.length === 0 && !!k.row && k.row.code === 'tunnel_start_ended' && !k.row.back && k.all === 2, k);
  ok('RED CONTROL: a copy that takes every end for a failed start starts the form before over it', ck.all === 3 && !!ck.row && ck.row.back === true, ck);
  const s = await stoppedLeg(REAL), cs = await stoppedLeg(copy('stop-unmarked', ['mine.asked = true;', '']), 1);
  ok('a Stop in those seconds is no failed start: stopped, no word on the row or in the journal', !!s.stop.out && s.stop.out.stopped === true && s.run.length === 0 && s.ended === 0 && s.row === null, s);
  ok('RED CONTROL: a copy that does not mark its own Stop calls it one', cs.ended === 1, cs);
  const rs = await refusedStopLeg(REAL), crs = await refusedStopLeg(copy('mark-kept', ['if (!sent.ok && !over()) mine.asked = false;', '']), { back: false, says: false });
  ok('a Stop that was refused asked nothing of it: the end that comes by itself after that is a failed start, said, and the proxy comes back', !!rs.stop && rs.stop.code === 'tunnel_not_allowed' && rs.starts === 3 && rs.run.length === 1 && rs.full === false && !!rs.row && rs.row.code === 'tunnel_start_ended' && rs.row.said === WORDS && rs.row.back === true, rs);
  ok('RED CONTROL: a copy that leaves its mark there after the refusal says nothing, and nothing runs', !!crs.stop && crs.starts === 2 && crs.run.length === 0 && crs.row === null, crs);
  const l = await lateLeg(REAL, { back: false, says: false }), cl = await lateLeg(copy('no-bound', [' || Date.now() >= mine.until) return;', ') return;']), { back: false });
  ok('one that ends after its first seconds is no matter of this: nothing is said of a start, nothing is brought back', l.starts === 2 && l.run.length === 0 && l.row === null && l.ended.length === 0 && l.all === 2, l);
  ok('RED CONTROL: a copy without that bound says it of any end', !!cl.row && cl.row.code === 'tunnel_start_ended', cl);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
