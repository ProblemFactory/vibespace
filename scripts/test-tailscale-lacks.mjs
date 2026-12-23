#!/usr/bin/env node
// B-55ac (主开发 r16446, lane bl-tests-a): WHAT THIS MACHINE LACKS FOR A NETWORKING SETTING. A setting it cannot put in force ended the
// program first and found out then.
//   no tunnel device, no program: the program runs on as it was, the row says why, and the next setting that can be met clears it; a device
//   that goes away after the look: what ran before is started again, and the row says why; nothing runs: a Start says the same
//   and a changed setting that a refusal meets, and one that lands; a foreign Tailscale beside ours refuses only a new start
// Every «while» below is held open by a flag the leg itself takes away, never by a time.
// What a Stop ends and what it says: test-tailscale-stop; two orders at once: test-tailscale-orders; who wished it on: test-tailscale-wish;
// what sudo answers about a start with the full tunnel: test-tailscale-sudo; a start that ends at once: test-tailscale-first-seconds. The box,
// its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-lacks.mjs   (in-process: a scratch HOME, stand-in programs, no network)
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
const { REAL, tmp, LOG, LONG, SHORT, linesOf, runs, flag, box, onPath, copy, manager, waits, change, settled, recOf, said, notInForce, leg, times, started, tally, born, stranger, running } = tailscaleBox({ name: 'tailscale-lacks', ok });

const terms = () => linesOf('terms.log').length;
const rowOf = (pm) => (pm.status('tailscale') || {}).notInForce || null;

/** the full tunnel is chosen where the machine has no tunnel device, or where the program is not found any more */
const lacksLeg = (def, what) => leg('a lack', async () => {
  let there = true; box(0, () => there); const pm = manager(def), s = await started(pm);
  if (what === 'device') there = false; else { onPath(true); flag('which-none', true); }
  change(pm, 'kernel'); await settled(pm); await running(pm); if (tally().starts > 1) await born(2);
  const met = { ...tally(), pid: s.daemon.pid, terms: terms(), told: notInForce(), row: rowOf(pm), notEnded: (pm.status('tailscale') || {}).notEnded || null, wanted: recOf(pm).desiredUp, card: await running(pm) };
  if (met.starts > 1 || !met.run.length) return { met };
  there = true; onPath(false); flag('which-none', false); change(pm, what === 'program' ? 'auto' : 'userspace'); await born(2); await running(pm);
  return { met, then: tally(), row: rowOf(pm), told: notInForce().length };
});
/** a setting that could not be met; then an Off that is refused, or (`switched`) the switch alone; the program ends by itself, and a mode is chosen */
const offAfterLackLeg = (def, { switched = false } = {}) => leg('a lack', async () => {
  let there = false; box(0, () => there); const pm = manager(def, { endMs: SHORT }), s = await started(pm);
  change(pm, 'kernel'); await until(() => notInForce().length > 0); flag('deaf', true); const off = switched ? pm.setEnabled('tailscale', false) : await said(() => pm.stop('tailscale')), before = rowOf(pm);
  endId(s.daemon, 'SIGKILL'); await until(() => !runs(s.daemon)); change(pm, 'userspace'); await settled(pm);
  return { off, before, row: rowOf(pm), wanted: recOf(pm).desiredUp, ...tally() };
});
/** the device goes away between the look and the start: once the program was asked to end */
const deviceGoneLeg = (def) => leg('a lack', async () => {
  box(0, () => terms() === 0); const pm = manager(def), s = await started(pm);
  change(pm, 'kernel'); await settled(pm); if (tally().starts > 1) await born(2);
  return { ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp, row: rowOf(pm), told: notInForce(), card: await running(pm) };
});
/** the program itself is not found any more between the look and the start, so that neither the setting nor the form before can start. Then a Start
 *  is pressed, the program is there again, and a mode is chosen. `off` = the switch was turned off before that; `foreign` = another Tailscale came up
 *  meanwhile. That mode's own turn is waited for, and no press stands behind it: a Stop pressed there would keep every copy from starting anything */
const goneLeg = (def, { off = false, foreign = false } = {}) => leg('a lack', async () => {
  onPath(true); flag('holds', true); box(0); const pm = manager(def), s = await started(pm);
  change(pm, 'kernel'); await until(() => terms() > 0); flag('which-none', true); flag('holds', false); await settled(pm);   // the look is over once the program is asked to end
  const met = { ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp, row: rowOf(pm), told: notInForce(), card: await running(pm) };
  const press = await said(() => pm.start('tailscale')); await running(pm);   // the card's question behind that press looks for the program too: a mode chosen meanwhile would join that look
  flag('which-none', false); if (off) pm.setEnabled('tailscale', false); if (foreign) fs.writeFileSync(path.join(LOG, 'pgrep.out'), `${stranger('/var/lib/another').pid}\n`);
  change(pm, 'userspace'); await settled(pm); await born(tally().starts);
  return { met, press, ...tally(), row: rowOf(pm), told: notInForce().length };
});
/** nothing runs, the full tunnel is set and the machine has no device: a person's Start (or the hub's own, at its boot), then a mode that needs none */
const firstStartLeg = (def, { boot = false } = {}) => leg('a lack', async () => {
  box(0, () => false); const pm = manager(def, { mode: 'kernel', rec: { enabled: true, desiredUp: boot, mode: 'userspace' } });
  const start = boot ? await pm._verb('tailscale', 'bootReplay')() : await said(() => pm.start('tailscale'));
  const met = { row: rowOf(pm), wanted: recOf(pm).desiredUp, starts: tally().starts };
  change(pm, 'userspace'); await settled(pm); await born(tally().starts);
  return { start, met, ...tally(), row: rowOf(pm) };
});
/** the full tunnel cannot be met; a mode that can is then chosen, and the program does not end within the bound */
const staysLeg = (def) => leg('a lack', async () => {
  let there = false; box(0, () => there); const pm = manager(def, { endMs: SHORT }), s = await started(pm);
  change(pm, 'kernel'); await until(() => notInForce().length > 0); const before = rowOf(pm); flag('deaf', true);
  change(pm, 'auto'); await until(() => notInForce().length > 1); await running(pm);
  return { before, row: rowOf(pm), notEnded: (pm.status('tailscale') || {}).notEnded || null, pid: s.daemon.pid, ...tally() };
});

// the second part was the last one of test-tailscale-orders: moved here word for word (B-7e49's ten seconds a suite)
/** a foreign one listed before ours, both running: a person's Start, then a changed setting */
const besideForeignLeg = (def) => leg('a refusal', async () => {
  box(0); const pm = manager(def), s = await started(pm), other = stranger('/var/lib/another');
  fs.writeFileSync(path.join(LOG, 'pgrep.out'), `${other.pid}\n${s.daemon.pid}\n`);
  const start = await said(() => pm.start('tailscale'));
  change(pm, 'kernel'); await until(() => tally().starts > 1 || notInForce().length > 0); if (tally().starts > 1) await born(2);
  return { start, ...tally(), over: !runs(s.daemon), other: runs(other), wanted: recOf(pm).desiredUp, told: notInForce().length };
});

console.log('a setting the machine lacks something for');
{
  const NO_LOOK = copy('no-look', ["; if (!daemon) throw lacking('tunnel_no_program');\n", ';\n'], ["if (mode.lacks && !full && mode.pref === wanted()) throw lacking(mode.lacks);", '']);
  for (const [what, code, words] of [['device', 'tunnel_no_device', 'no tunnel device'], ['program', 'tunnel_no_program', 'the program not found']]) {
    const r = await lacksLeg(REAL, what), m = r.met || { told: [], run: [] };
    ok(`${words}: nothing is signalled, the program runs on as it was, still wished on`, m.terms === 0 && m.starts === 1 && m.run.length === 1 && m.number === m.pid && m.wanted === true && m.card === true && m.last.includes('--tun=userspace-networking'), r);
    ok('… why is on the row, by its code, and one line in the journal names no path', !!m.row && m.row.code === code && m.notEnded === null && m.told.length === 1 && m.told[0].includes(code) && !m.told[0].includes(tmp), m);
    ok('… and the next setting that can be met is put in force and clears it', !!r.then && r.then.starts === 2 && r.then.run.length === 1 && r.then.beside === 0 && r.row === null && r.told === 1, r);
    const c = (await lacksLeg(NO_LOOK, what)).met || { run: [] };
    ok(`RED CONTROL: a copy that does not look before its Stop ends the program for ${what === 'device' ? 'a start it cannot make, and has to start it again' : 'nothing, and none can be started'}`, c.terms === 1 && (what === 'device' ? c.starts === 2 : c.starts === 1 && c.run.length === 0), c);
  }
  const al = await offAfterLackLeg(REAL), cb = await offAfterLackLeg(copy('off-behind', ['if (!ran && !off && !waiting())', 'if (!ran && !waiting())']));
  ok('an Off that was refused, and the program then ends by itself: a mode chosen after it starts nothing, that Off is done, and the row no more says what an older one lacked', !!al.off && al.off.code === 'tunnel_still_running' && !!al.before && al.starts === 1 && al.run.length === 0 && al.row === null && al.wanted === false, al);
  ok('RED CONTROL: a copy that leaves that Off undone keeps it wished on', cb.wanted === true && cb.starts === 1, cb);
  const sw = await offAfterLackLeg(REAL, { switched: true }), cv = await offAfterLackLeg(copy('lack-stands', ['{ if (unmet) { unmet = null; h.notify(); } return; }', 'return;']), { switched: true });
  ok('… the switch alone, and the same end: nothing is started, and the row is clear', !!sw.before && sw.starts === 1 && sw.run.length === 0 && sw.row === null, sw);
  ok('RED CONTROL: a copy that returns there says the older lack for good', !!cv.row && cv.row.code === 'tunnel_no_device' && cv.starts === 1, cv);
  const late = await staysLeg(REAL);
  ok('a setting that can be met, and a program that does not end: the row says that alone, no more the older setting\'s lack', !!late.before && late.before.code === 'tunnel_no_device' && late.row === null && !!late.notEnded && late.notEnded.code === 'tunnel_still_running' && late.notEnded.pid === late.pid && late.starts === 1 && late.run.length === 1, late);
  const cl = await staysLeg(copy('lack-kept', ['        unmet = null;   // this one can be met', '        // this one can be met']));
  ok('RED CONTROL: a copy that keeps the older lack through that Stop says both', !!cl.row && cl.row.code === 'tunnel_no_device' && !!cl.notEnded, cl);
  for (const boot of [false, true]) {
    const f = await firstStartLeg(REAL, { boot }), fm = f.met || {};
    ok(`${boot ? 'the hub\'s own start' : 'a person\'s Start'} with nothing running and no device: ${boot ? '' : 'refused by its code, '}the row says why, still wished on`, fm.starts === 0 && fm.wanted === true && !!fm.row && fm.row.code === 'tunnel_no_device' && (boot || (!!f.start && f.start.code === 'tunnel_no_device')), f);
    ok('… and the mode the row names, once chosen, starts it', f.starts === 1 && f.run.length === 1 && f.row === null && f.last.includes('--tun=userspace-networking'), f);
  }
  const cf = await firstStartLeg(copy('wish-refused', ['h.rec().desiredUp = true; h.save(); h.notify(); } throw e;', '} throw e;']));
  ok('RED CONTROL: a copy whose refused Start is no wish starts nothing for the mode its own words name', !!cf.met && cf.met.wanted === false && cf.starts === 0, cf);
  const dg = await deviceGoneLeg(REAL), dc = await deviceGoneLeg(copy('left-ended', ['if (newest === was && form && unmet) await act.back(', 'if (false) await act.back(']));
  ok('the device goes away after that look: the program was ended for a start that is not made, so the proxy that ran before is started again; the row says why, still wished on (r16499)', dg.starts === 2 && dg.over === true && dg.run.length === 1 && dg.beside === 0 && dg.last.includes('--tun=userspace-networking') && dg.card === true && dg.wanted === true && !!dg.row && dg.row.code === 'tunnel_no_device' && dg.row.back === true && dg.told.length === 1, dg);
  ok('RED CONTROL: a copy that brings nothing back for a start that was not made leaves none running', dc.starts === 1 && dc.run.length === 0 && dc.card === false && !!dc.row && !dc.row.back, dc);
  const g = await goneLeg(REAL), m = g.met || { run: [], told: [] };
  ok('the program itself is not found any more after that look: none runs, still wished on, and the row says why', m.starts === 1 && m.run.length === 0 && m.over === true && m.card === false && m.wanted === true && !!m.row && m.row.code === 'tunnel_no_program' && !m.row.back && m.told.length === 1, g);
  ok('… a Start says the same by its code; the program is there again and a mode is chosen: Tailscale comes back in it, and the row is clear', !!g.press && !g.press.out && g.press.code === 'tunnel_no_program' && g.starts === 2 && g.run.length === 1 && g.last.includes('--tun=userspace-networking') && g.row === null, g);
  const go = await goneLeg(REAL, { off: true }), cw = await goneLeg(copy('not-tried', ['if (!ran && !off && !waiting())', 'if (!ran)']));
  const gs = await goneLeg(copy('switch-unread', ['unmet && !off && rec.desiredUp && rec.enabled !== false', 'unmet && !off && rec.desiredUp']), { off: true });
  ok('… never over the switch that was turned off meanwhile', go.starts === 1 && go.run.length === 0, go);
  ok('RED CONTROL: a copy that does not read the switch starts it over that', gs.starts === 2, gs);
  ok('RED CONTROL: a copy that does nothing where none runs leaves it off', !!cw.met && cw.met.over === true && cw.starts === 1, cw);
  const gf = await goneLeg(REAL, { foreign: true }), cf2 = await goneLeg(copy('beside-any', ['act.start({ beside: ran, back: form })', 'act.start({ beside: true, back: form })']), { foreign: true });
  ok('… nor beside another Tailscale that came up meanwhile: ours did not run beside it, so that start is a new one', gf.starts === 1 && gf.run.length === 0 && gf.told === 2, gf);
  ok('RED CONTROL: a copy that takes every changed setting for one that ran beside it starts a second', cf2.starts === 2, cf2);
  const cg = (await goneLeg(copy('wish-lost', ['await act.stop({ anew: true });', 'await act.stop();']))).met || {};
  ok('RED CONTROL: a copy whose setting ends it as a person\'s Off does forgets the wish', cg.wanted === false && cg.over === true, cg);
}

console.log('a changed setting that a refusal meets, and one that lands');
{
  const r = await leg('a refusal', async () => {
    box(0); const pm = manager(REAL, { endMs: SHORT }), s = await started(pm); flag('deaf', true);
    change(pm, 'kernel'); await until(() => notInForce().length > 0); await running(pm);
    const met = { ...tally(), told: notInForce(), row: (pm.status('tailscale') || {}).notEnded || null, wanted: recOf(pm).desiredUp, pid: s.daemon.pid };
    flag('deaf', false); flag('slower', true); waits(pm, LONG); change(pm, 'userspace'); await born(2); await running(pm);   // it ends later than the short bound: the long one reached the plugin
    return { met, then: tally(), over: !runs(s.daemon), row: (pm.status('tailscale') || {}).notEnded || null, wanted: recOf(pm).desiredUp, told: notInForce().length };
  });
  const m = r.met || { told: [], run: [] };
  ok('refused: the program runs on as it was, no second one, the refusal on the row', m.starts === 1 && m.run.length === 1 && m.number === m.pid && m.wanted === true && !!m.row && m.row.code === 'tunnel_still_running' && m.row.pid === m.pid, r);
  ok('… and one line in the journal, by its code and no path', m.told.length === 1 && m.told[0].includes('tunnel_still_running') && !m.told[0].includes(tmp), m.told);
  ok('the next one lands: exactly one new start, born after the first was over, nothing left on the row', !!r.then && r.then.starts === 2 && r.then.beside === 0 && r.then.run.length === 1 && r.over === true && r.row === null && r.wanted === true && r.told === 1, r);

  const f = await besideForeignLeg(REAL);
  ok('a foreign one listed beside ours: a Start answers that ours runs', !!f.start && !!f.start.out && f.start.out.running === true, f.start);
  ok('… and a changed setting ends ours and starts it anew, in the new setting; the foreign one runs on', f.starts === 2 && f.over === true && f.beside === 0 && f.run.length === 1 && !f.last.includes('--tun=userspace-networking') && f.wanted === true && f.other === true && f.told === 0, f);
  const cf = await besideForeignLeg(copy('foreign-first', ['const foreign = await systemTailscaled();   // it finds', "const foreign = await systemTailscaled(); if (foreign) throw new Error('a foreign one'); // it finds"]));
  ok('RED CONTROL: a copy that meets the foreign one first refuses that Start, ends ours for the setting and starts nothing', !cf.start.out && cf.starts === 1 && cf.run.length === 0 && cf.over === true, cf);
}

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
