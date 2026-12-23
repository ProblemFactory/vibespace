#!/usr/bin/env node
// B-55ac (主开发 r16446, lane bl-tests-a): WHO WISHED TAILSCALE ON. An Off that was refused was forgotten: a networking setting changed
// after it ended the program and started it again. The hub's own start at its boot read the wish before two looks and never after: an Off
// asked meanwhile was undone. And a Start pressed behind a changed setting, beside a foreign Tailscale, was refused after ours had been
// ended.
//   ① a person's Off has the last word: refused, then a setting is changed; asked while the hub's own start still looks for its program
//   ② a Start pressed while a changed setting ends ours beside a foreign one: ours comes back in the new setting, and the Start says so
// Every «while» below is held open by a flag the leg itself takes away, never by a time.
// What a Stop ends and what it says: test-tailscale-stop; two orders at once: test-tailscale-orders; a setting this machine cannot meet:
// test-tailscale-lacks. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-wish.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // §113's order: the first import after node's own
import { tailscaleBox, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REPO, REAL, tmp, LOG, LONG, SHORT, linesOf, runs, flag, box, onPath, copy, manager, waits, change, recOf, said, journal, notInForce, leg, started, tally, born, stranger } = tailscaleBox({ name: 'tailscale-wish', ok });

const terms = () => linesOf('terms.log').length;

/** Off meets its short bound while the program takes its time; then the networking setting is changed, and the program ends. `on` = a Start is
 *  pressed between the two; `again` = this one starts it anew */
const refusedOffLeg = (def, { on = false, again = on } = {}) => leg('①', async () => {
  flag('holds', true); box(0); const pm = manager(def, { endMs: SHORT }), s = await started(pm);
  const off = await said(() => pm.stop('tailscale')), kept = recOf(pm).desiredUp; await until(() => terms() > 0);
  if (on) await said(() => pm.start('tailscale'));   // … and the person changes their mind: on again, answered while it still runs
  waits(pm, LONG); change(pm, 'kernel'); await until(() => terms() > 1); flag('holds', false);
  if (again) await born(2); else await until(() => !recOf(pm).run);   // the record is forgotten and the wish written in one step
  const wanted = recOf(pm).desiredUp, then = tally().run.length, after = await said(() => pm.stop('tailscale'));   // it stands behind the setting's order: answered, that one is done
  return { off, kept, terms: terms(), over: !runs(s.daemon), wanted, then, after, starts: tally().starts, last: tally().last, told: notInForce().length };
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
  flag('holds', true); box(0); const pm = manager(def, { endMs: SHORT }); await started(pm); const off = await said(() => pm.stop('tailscale')); await until(() => terms() > 0);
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

console.log('① a person\'s Off has the last word');
{
  const r = await refusedOffLeg(REAL);
  ok('Off met its bound: refused, the program and the wish left as they were (the leg\'s own footing)', !r.off.out && r.off.code === 'tunnel_still_running' && r.kept === true, r);
  ok('… then a changed setting: the program is ended and NOTHING is started, off is what is kept', r.terms === 2 && r.over === true && r.starts === 1 && r.wanted === false && !!r.after.out && r.after.out.stopped === true && r.told === 0, r);
  const on = await refusedOffLeg(REAL, { on: true });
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
  const al = await offAtLastLookLeg(REAL, true), cl = await offAtLastLookLeg(copy('press-unread', ['rec.desiredUp && !off); }; return wished()', 'rec.desiredUp); }; return wished()']), true);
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
}

console.log('② a Start behind a changed setting, beside a foreign one');
{
  const r = await startBehindLeg(REAL);
  ok('ours comes back once, in the new setting, and the Start says that it runs; the foreign one runs on', !!r.start && !!r.start.out && r.start.out.running === true && r.starts === 2 && r.over === true && r.beside === 0 && r.run.length === 1 && !r.last.includes('--tun=userspace-networking') && r.wanted === true && r.other === true && r.told === 0, r);
  const c = await startBehindLeg(copy('later-press', ['if (off) off = 0; else await act.start({', 'if (off) off = 0; else if (asks <= n) await act.start({']));
  ok('RED CONTROL: a copy that leaves the start to any later press has it refused by the foreign one, and nothing runs', !!c.start && !c.start.out && c.starts === 1 && c.run.length === 0 && c.over === true, c);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
