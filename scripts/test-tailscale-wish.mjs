#!/usr/bin/env node
// B-55ac (主开发 r16446 / r16499, lane bl-tests-a): WHO WISHED TAILSCALE ON. An Off that was refused was forgotten: a networking setting changed
// after it ended the program and started it again. The hub's own start at its boot read the wish before two looks and never after: an Off
// asked meanwhile was undone. And a Start pressed behind a changed setting, beside a foreign Tailscale, was refused after ours had been
// ended.
//   ① a person's Off has the last word: refused, then a setting is changed (the row says that it stands, until a Start takes it back); asked
//      while the hub's own start still looks for its program
//   ② a Start pressed while a changed setting ends ours beside a foreign one: ours comes back in the new setting, and the Start says so; a Start that is refused
//     beside a foreign one is no wish
//   ③ an end that is no failed start (test-tailscale-first-seconds): one this hub ordered, one somebody asked for, one after the first seconds; and one
//      that is, though a Stop was refused before it
// Every «while» below is held open by a flag the leg itself takes away, never by a time.
// What a Stop ends and what it says: test-tailscale-stop; two orders at once: test-tailscale-orders; a setting this machine cannot meet:
// test-tailscale-lacks. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-wish.mjs   (in-process: a scratch HOME, stand-in programs, no network)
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
const { REPO, REAL, LOG, LONG, linesOf, daemons, runs, flag, NOT_OURS, box, onPath, copy, manager, waits, change, settled, exits, recOf, said, journal, notInForce, leg, times, started, tally, born, stranger, WORDS, rowOf, ended, after, listing } = tailscaleBox({ name: 'tailscale-wish', ok });

const terms = () => linesOf('terms.log').length;
const BRIEF = 80;   // how long an Off waits here that is to be refused: the program is held for as long as its leg says, so the shortest bound judges the same

/** Off meets its short bound while the program takes its time; then the networking setting is changed, and the program ends. `on` = a Start is
 *  pressed between the two; `again` = this one starts it anew */
const refusedOffLeg = (def, { on = false, again = on } = {}) => leg('①', async () => {
  flag('holds', true); box(0); const pm = manager(def, { endMs: BRIEF }), s = await started(pm);
  const row = () => (pm.status('tailscale') || {}).notEnded || null, off = await said(() => pm.stop('tailscale')), kept = recOf(pm).desiredUp, rowOff = row(); await until(() => terms() > 0);
  if (on) await said(() => pm.start('tailscale'));   // … and the person changes their mind (the row's «Keep it on»): answered while it still runs
  const rowOn = row();
  waits(pm, LONG); change(pm, 'kernel'); await until(() => terms() > 1); flag('holds', false);
  if (again) await born(2); else await until(() => !recOf(pm).run);   // the record is forgotten and the wish written in one step
  const wanted = recOf(pm).desiredUp, then = tally().run.length, after = await said(() => pm.stop('tailscale'));   // it stands behind the setting's order: answered, that one is done
  return { off, kept, rowOff, rowOn, terms: terms(), over: !runs(s.daemon), wanted, then, after, starts: tally().starts, last: tally().last, told: notInForce().length };
});
/** an Off met its bound, and so did the Stop of a setting changed after it (`first` = before it); the program runs on, and «Keep it on» is pressed */
const keptOverSettingLeg = (def, first = false) => leg('①', async () => {
  flag('holds', true); box(0); const pm = manager(def, { endMs: BRIEF }), s = await started(pm), row = () => (pm.status('tailscale') || {}).notEnded || null;
  if (first) { change(pm, 'kernel'); await settled(pm); } const off = await said(() => pm.stop('tailscale')); if (!first) { change(pm, 'kernel'); await settled(pm); } const before = row(), press = await said(() => pm.start('tailscale'));
  return { off, before, press, after: row(), pid: s.daemon.pid, wanted: recOf(pm).desiredUp, told: notInForce().length, ...tally() };
});
/** the card's switch is turned off and its Stop meets the bound; the hub is started again over the same record, and a setting is changed there. Before
 *  that, `then`: 'start' = the person turns it on again; 'other' = the program ends after all, and another VibeSpace of this home starts one */
const refusedBeforeLeg = (def, then = '') => leg('①', async () => {
  flag('holds', true); box(0); const one = manager(REAL, { endMs: BRIEF }), s = await started(one);
  one.setEnabled('tailscale', false); const off = await said(() => one.stop('tailscale')); await until(() => terms() > 0);
  if (then === 'start') { one.setEnabled('tailscale', true); await said(() => one.start('tailscale')); }
  const kept = recOf(one); if (then === 'other') { flag('holds', false); await until(() => !runs(s.daemon)); await started(manager(REAL)); }
  const before = tally().starts, two = manager(def, { rec: kept }); change(two, 'kernel'); if (then !== 'other') { await until(() => terms() > 1); flag('holds', false); }
  await settled(two); if (tally().starts > before) await born(before + 1);
  return { off, kept, over: !runs(s.daemon), before, ...tally(), wanted: recOf(two).desiredUp, told: notInForce().length };
});
/** the program of a refused Off has ended since, the switch still on (a Stop asked by the API alone): the hub is started again */
const refusedThenBootLeg = (def, off) => leg('①', async () => {
  const pm = manager(def, { rec: { enabled: true, desiredUp: true, mode: 'userspace', run: { pid: 1, start: 'of one that is over', bootId: 'b', sudo: false, at: 1, ...(off ? { off: true } : {}) } } });
  await pm._verb('tailscale', 'bootReplay')(); const n = tally().starts; if (n) await born(n); return tally();
});
/** the hub's own start still looks for its program when the person turns the card off: the switch alone, or the switch and the Stop behind it.
 *  Its own verb is run here and below: it is awaited, and no reading of the card asks for the program and the device beside it */
const offInBootLeg = (def, stops) => leg('①', async () => {
  onPath(true); flag('which-holds', true); const pm = manager(def, { rec: { enabled: true, desiredUp: true, mode: 'userspace' } });
  const boot = pm._verb('tailscale', 'bootReplay')(); await until(() => linesOf('which.log').includes('tailscaled'));
  pm.setEnabled('tailscale', false); const off = stops ? await said(() => pm.stop('tailscale')) : null, before = tally().starts;
  flag('which-holds', false); await boot; const n = tally().starts; if (n) await born(n);
  return { off, before, ...tally(), wanted: recOf(pm).desiredUp, enabled: recOf(pm).enabled, lines: journal.filter((l) => l.includes('boot replay')) };
});
/** … and when its last look, the tunnel device, is under way: its turn has come, the program is found. `stop` = the Stop alone, the switch
 *  untouched: it stands behind that start, and the wish it will drop is still written down */
const offAtLastLookLeg = (def, stop = false) => leg('①', async () => {
  let looks = 0, off = null; const pm = manager(def, { mode: 'auto', rec: { enabled: true, desiredUp: true, mode: 'userspace' } });
  box(0, () => { if (looks++) return; if (stop) off = said(() => pm.stop('tailscale')); else pm.setEnabled('tailscale', false); });
  await pm._verb('tailscale', 'bootReplay')(); const n = tally().starts; if (n && !stop) await born(n); off = await off;
  return { looks, off, ...tally(), enabled: recOf(pm).enabled, wanted: recOf(pm).desiredUp, lines: journal.filter((l) => l.includes('boot replay')) };
});
/** a refused Off, carried out by a changed setting; another VibeSpace of this home then starts the program both share, and a setting is changed
 *  here. `stays` = that one starts nothing: a Stop stands behind it, and is answered */
const offDoneLeg = (def, stays = false) => leg('①', async () => {
  flag('holds', true); box(0); const pm = manager(def, { endMs: BRIEF }); await started(pm); const off = await said(() => pm.stop('tailscale')); await until(() => terms() > 0);
  waits(pm, LONG); change(pm, 'kernel'); await until(() => terms() > 1); flag('holds', false); await until(() => !recOf(pm).run); const done = tally().run.length;
  const two = manager(REAL); await started(two); change(pm, 'userspace');
  if (stays) { await until(() => terms() > 2 && !recOf(pm).run); await said(() => pm.stop('tailscale')); } else await born(3);
  return { off, done, terms: terms(), ...tally() };
});
/** the same hub's start with nobody at the switch: it starts (the leg's own footing) */
const bootLeg = (def) => leg('①', async () => {
  onPath(true); const pm = manager(def, { rec: { enabled: true, desiredUp: true, mode: 'userspace' } }); pm.bootReplay(); await born(1);
  return { ...tally(), lines: journal.filter((l) => l.includes('boot replay')) };
});
/** a foreign one listed beside ours, both running; a setting is changed, and a Start is pressed while ours is ending */
const startBehindLeg = (def) => leg('②', async () => {
  flag('holds', true); box(0); const pm = manager(def), s = await started(pm), other = stranger('/var/lib/another');
  fs.writeFileSync(path.join(LOG, 'pgrep.out'), `${other.pid}\n${s.daemon.pid}\n`);
  change(pm, 'kernel'); await until(() => terms() > 0);
  const pressed = said(() => pm.start('tailscale')); flag('holds', false); const start = await pressed; if (start.out) await born(2);
  return { start, ...tally(), over: !runs(s.daemon), other: runs(other), wanted: recOf(pm).desiredUp, told: notInForce().length };
});

// ③ was the last part of test-tailscale-first-seconds: moved here word for word (B-7e49's ten seconds a suite)
const early = (def, o) => manager(def, { firstMs: null, ...o });   // the plugin's own first seconds: each leg of ③ ends with a Stop, so that nothing comes back into the next one
/** the full tunnel, chosen a moment ago, is ended by a soft signal that this hub did not send (`sudo kill`, as a refused Stop's own words name it) */
const killedLeg = (def, back = false) => leg('③', async () => {
  box(0); const pm = early(def); await started(pm); change(pm, 'kernel'); await settled(pm); await born(2); endId(daemons()[1], 'SIGTERM');
  return after(pm, 2, { back, says: false });   // it wrote nothing: there is no last line to wait for
});
/** a Stop in the first seconds of a start: its end is that Stop's */
const stoppedLeg = (def, line = 0) => leg('③', async () => {
  box(0); const pm = early(def); await started(pm); const stop = await said(() => pm.stop('tailscale'));
  await until(() => exits.length >= 1 && ended().length >= line); return { stop, ...tally(), ended: ended().length, row: rowOf(pm) };
});
/** sudo's rule names this program alone: the full tunnel is started by it, another row is changed, and the Stop for that is refused. The program then
 *  ends by itself, still in its first seconds */
const refusedStopLeg = (def, o) => leg('③', async () => {
  box(1000); const pm = early(def); await started(pm); flag('sudo-narrow', true); flag('ends-full', true); flag('ends-later', true);
  change(pm, 'kernel'); await settled(pm); await born(2); for (const b of tally().run) NOT_OURS.add(b); NOT_OURS.add(daemons()[1].pid);
  change(pm, true, 'magicDns'); await settled(pm); const stop = (pm.status('tailscale') || {}).notEnded || null; flag('ends-later', false);
  return { stop, ...await after(pm, 2, o) };
});
/** the first seconds are over (the leg gives them no length) when the start of a changed setting ends */
const lateLeg = (def, o) => leg('③', async () => {
  box(0); const pm = early(def, { firstMs: 0 }); await started(pm); flag('ends-full', true); change(pm, 'kernel'); await settled(pm); return after(pm, 2, o);
});

console.log('① a person\'s Off has the last word');
{
  const r = await refusedOffLeg(REAL);
  ok('Off met its bound: refused, the program and the wish left as they were (the leg\'s own footing)', !r.off.out && r.off.code === 'tunnel_still_running' && r.kept === true, r);
  ok('… then a changed setting: the program is ended and NOTHING is started, off is what is kept', r.terms === 2 && r.over === true && r.starts === 1 && r.wanted === false && !!r.after.out && r.after.out.stopped === true && r.told === 0, r);
  const on = await refusedOffLeg(REAL, { on: true });
  ok('… the row says that this Off still stands, until a Start takes it back: then it says nothing of it', !!r.rowOff && r.rowOff.code === 'tunnel_still_running' && r.rowOff.off === true && !!r.rowOn && r.rowOn.off === true && !!on.rowOff && on.rowOff.off === true && on.rowOn === null, { r, on });
  const cs = await refusedOffLeg(copy('off-unsaid', ['...(off ? { off: true } : {}), ', ''], ['if (taken && r.running && notEnded)', 'if (false)']), { on: true });
  ok('RED CONTROL: a copy that says neither leaves the refusal standing, and not whose it is', !!cs.rowOff && cs.rowOff.off === undefined && !!cs.rowOn, cs);
  for (const first of [false, true]) {
    const ks = await keptOverSettingLeg(REAL, first), ck = await keptOverSettingLeg(copy(`any-cleared-${first}`, ['if (notEnded.pid !== heldSetting) notEnded = null;', 'notEnded = null;']), first);
    ok(`… a setting changed ${first ? 'before' : 'after'} that Off met the same refusal: that Start takes the Off back, and the row still says that Tailscale was not ended for the setting`, !!ks.before && ks.before.off === true && !!ks.press.out && ks.press.out.running === true && !!ks.after && ks.after.code === 'tunnel_still_running' && ks.after.pid === ks.pid && ks.after.off === undefined && ks.starts === 1 && ks.run.length === 1 && ks.wanted === true && ks.told === 1, ks);
    ok('RED CONTROL: a copy that clears it with any Start says nothing of a setting that is not in force', !!ck.before && ck.after === null && ck.starts === 1, ck);
  }
  const BY_RECORD = 'if (id && take(id).off) off = n;', rb = await refusedBeforeLeg(REAL), crb = await refusedBeforeLeg(copy('record-unread', [BY_RECORD, '']));
  ok('… the Off was refused and the hub is then started again: the record of that program holds it, a changed setting ends the program and starts nothing (r16551)', !!rb.off && rb.off.code === 'tunnel_still_running' && !!rb.kept.run && rb.kept.run.off === true && rb.kept.desiredUp === true && rb.over === true && rb.starts === 1 && rb.run.length === 0 && rb.wanted === false && rb.told === 0, rb);
  ok('RED CONTROL: a copy that goes by its own memory alone starts it over that Off', crb.starts === 2 && crb.run.length === 1, crb);
  const rs = await refusedBeforeLeg(REAL, 'start'), crs = await refusedBeforeLeg(copy('by-the-wish', ['if (off === null && (h.peek().run || {}).off) {', 'if (off === null) {'], [BY_RECORD, 'if (id && h.peek().desiredUp) off = n;']), 'start');
  ok('… and where a Start took that Off back before the restart, it starts it anew', !!rs.kept.run && rs.kept.run.off === undefined && rs.over === true && rs.starts === 2 && rs.run.length === 1 && rs.wanted === true, rs);
  ok('RED CONTROL: a copy that takes any program still wished on for one turned off ends it and starts nothing', crs.starts === 1 && crs.run.length === 0, crs);
  const bo = await refusedThenBootLeg(REAL, true), bn = await refusedThenBootLeg(REAL, false), cbo = await refusedThenBootLeg(copy('boot-unread', [' && !(rec.run && rec.run.off)', '']), true);
  ok('… and where that program ended before the restart, the hub\'s own start leaves it off; with no such Off in the record it starts one', bo.starts === 0 && bn.starts === 1 && bn.run.length === 1, { bo, bn });
  ok('RED CONTROL: a copy whose own start does not read it starts one over that Off', cbo.starts === 1, cbo);
  const rt = await refusedBeforeLeg(REAL, 'other'), crt = await refusedBeforeLeg(copy('by-the-switch', [BY_RECORD, 'const rec = h.peek(); if (rec.enabled === false && rec.desiredUp) off = n;']), 'other');
  ok('… and where the program of that Off is over and another VibeSpace of this home has started one, that one is not taken for it: it is started anew in the setting', !!rt.kept.run && rt.kept.run.off === true && rt.over === true && rt.before === 2 && rt.starts === 3 && rt.run.length === 1 && rt.wanted === true, rt);
  ok('RED CONTROL: a copy that goes by the switch and the wish ends the other one\'s and starts nothing', crt.starts === 2 && crt.run.length === 0, crt);
  ok('… and where the person pressed Start after that Off, the setting starts it anew: the last press, not the Off', on.starts === 2 && on.then === 1 && on.over === true && on.wanted === true && !on.last.includes('--tun=userspace-networking'), on);
  const c = await refusedOffLeg(copy('off-forgotten', ['if (off) off = 0; else await act.start(', 'await act.start(']), { again: true });
  const d = await offDoneLeg(REAL), cd = await offDoneLeg(copy('off-kept', ['if (off) off = 0; else await', 'if (!off) await']), true);
  ok('… that Off is then done: a Tailscale that another VibeSpace of this home starts later is started anew by a changed setting here', !!d.off && d.off.code === 'tunnel_still_running' && d.done === 0 && d.terms === 3 && d.starts === 3 && d.run.length === 1, d);
  ok('RED CONTROL: a copy that keeps the carried-out Off ends it and starts nothing', cd.done === 0 && cd.terms === 3 && cd.starts === 2 && cd.run.length === 0, cd);
  ok('RED CONTROL: a copy that forgets the refused Off starts it once more', !!c.off && c.off.code === 'tunnel_still_running' && c.starts === 2 && c.then === 1, c);

  const b = await bootLeg(REAL);
  ok('the hub\'s own start with nobody at the switch: one program, said once in the journal (the leg\'s own footing)', b.starts === 1 && b.run.length === 1 && b.lines.length === 1 && b.lines[0].includes('starting tailscale'), b);
  const sw = await offInBootLeg(REAL, false), st = await offInBootLeg(REAL, true);
  ok('turned off while that start still looks for its program: the switch alone is enough, nothing is started, nothing is said', sw.before === 0 && sw.starts === 0 && sw.enabled === false && sw.lines.length === 0, sw);
  ok('… and with the Stop behind it: stopped, and it stays so', !!st.off && !!st.off.out && st.off.out.stopped === true && st.starts === 0 && st.wanted === false && st.lines.length === 0, st);
  const cb = await offInBootLeg(copy('boot-unread', ['return wished() ? act.start({ wished }) : { off: true };', 'return act.start();']), true);
  ok('RED CONTROL: a copy whose own start does not read the wish again starts it over the Off', !!cb.off.out && cb.before === 0 && cb.starts === 1 && cb.run.length === 1, cb);
  const at = await offAtLastLookLeg(REAL);
  ok('turned off during that start\'s last look: the wish is read once more just before the spawn, nothing is started', at.looks > 0 && at.starts === 0 && at.enabled === false && at.lines.length === 0, at);
  const ca = await offAtLastLookLeg(copy('boot-once', ['act.start({ wished })', 'act.start()']));
  ok('RED CONTROL: a copy that reads the wish in its turn alone starts it over that Off', ca.looks > 0 && ca.starts === 1 && ca.run.length === 1, ca);
  const al = await offAtLastLookLeg(REAL, true), cl = await offAtLastLookLeg(copy('press-unread', ['rec.desiredUp && !off && !(rec.run', 'rec.desiredUp && !(rec.run']), true);
  ok('… the Stop alone, pressed during that look: it stands behind the start, and the start is not made', al.looks > 0 && !!al.off && !!al.off.out && al.off.out.stopped === true && al.starts === 0 && al.enabled === true && al.wanted === false && al.lines.length === 0, al);
  ok('RED CONTROL: a copy whose start reads the written wish alone starts it, to be ended at once', !!cl.off && !!cl.off.out && cl.starts === 1 && cl.run.length === 0, cl);

  // the card's switch, its own statements run over a stand-in of its asks: what an Off asks for, by what the row says
  const UI = fs.readFileSync(path.join(REPO, 'src/lib/plugins-ui.js'), 'utf8'), from = "await api('enabled', { body: JSON.stringify({ enabled: false }) }); if (running", i = UI.indexOf(from), end = UI.indexOf("await api('stop');", i);
  ok('the switch\'s Off stands once on the page (this leg\'s own footing)', UI.split(from).length === 2 && end > i && end - i < 160, { i, end });
  const press = async (text, running, isTunnel) => { const asks = []; await new Function('api', 'running', 'isTunnel', `return (async () => { ${text} })();`)(async (verb) => { asks.push(verb); }, running, isTunnel); return asks.join(); };
  const OFF = UI.slice(i, end + "await api('stop');".length), table = async (text) => [await press(text, true, true), await press(text, false, true), await press(text, true, false), await press(text, false, false)];
  const t = await table(OFF), ct = await table(OFF.replace('running || isTunnel', 'running'));
  ok('Off on Tailscale\'s card asks for the Stop also where the row does not say «running» yet: a start on its way is ended behind it; another card as before', JSON.stringify(t) === '["enabled,stop","enabled,stop","enabled,stop","enabled"]', t);
  ok('RED CONTROL: a page that asks only where the row says «running» leaves that start to run', ct[1] === 'enabled', ct);
  const onFrom = "await api('enabled', { body: JSON.stringify({ enabled: true }) }); if (!running", j = UI.indexOf(onFrom), jEnd = UI.indexOf("await api('start');", j), ON = UI.slice(j, jEnd + "await api('start');".length);
  const o = UI.split(onFrom).length === 2 && jEnd > j && jEnd - j < 160 ? await table(ON) : [], co = await table(ON.replace('!running || isTunnel', '!running'));
  ok('On on Tailscale\'s card asks for the Start also where the row says «running»: a refused Off is taken back by it; another card as before (r16499)', JSON.stringify(o) === '["enabled,start","enabled,start","enabled","enabled,start"]', o);
  ok('RED CONTROL: a page that asks only where nothing runs leaves that Off standing', co[0] === 'enabled', co);
}

console.log('② a Start behind a changed setting, beside a foreign one');
{
  const r = await startBehindLeg(REAL);
  ok('ours comes back once, in the new setting, and the Start says that it runs; the foreign one runs on', !!r.start && !!r.start.out && r.start.out.running === true && r.starts === 2 && r.over === true && r.beside === 0 && r.run.length === 1 && !r.last.includes('--tun=userspace-networking') && r.wanted === true && r.other === true && r.told === 0, r);
  const c = await startBehindLeg(copy('later-press', ['if (off) off = 0; else await act.start({', 'if (off) off = 0; else if (asks <= n) await act.start({']));
  ok('RED CONTROL: a copy that leaves the start to any later press has it refused by the foreign one, and nothing runs', !!c.start && !c.start.out && c.starts === 1 && c.run.length === 0 && c.over === true, c);
}

{
  /** off here; another VibeSpace of this home runs one, and a setting is chosen that this machine cannot meet. That one stops it, one of the system comes, and Start is pressed */
  const noWishLeg = (def) => leg('②', async () => {
    box(0, () => false); const there = manager(def), pm = manager(def); await started(there); change(pm, 'kernel'); await settled(pm); const lack = (rowOf(pm) || {}).code || null;
    await said(() => there.stop('tailscale')); listing(stranger('/var/lib/another').pid); return { lack, press: await said(() => pm.start('tailscale')), wanted: recOf(pm).desiredUp === true, ...tally() };
  });
  const w = await noWishLeg(REAL), cw = await noWishLeg(copy('any-refusal', [' && e.code !== OF_THE_SYSTEM && unmet)', ' && unmet)'])), refusedThere = (r) => r.lack === 'tunnel_no_device' && r.press.code === 'system_tailscale_runs' && r.starts === 1 && r.run.length === 0;
  ok('a Start refused beside a Tailscale of the system is no wish to have ours on, also where the row says what an older setting lacked', refusedThere(w) && w.wanted === false, w);
  ok('RED CONTROL: a copy that takes every refusal for a lack writes the wish', refusedThere(cw) && cw.wanted === true, cw);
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

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
