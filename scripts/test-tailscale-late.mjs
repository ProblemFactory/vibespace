#!/usr/bin/env node
// B-55ac (lane bl-tests-a): A TAILSCALE THAT ENDS AFTER THE WAIT FOR ITS END WAS GIVEN UP. It needed longer, or a person ended it by hand, as the
// row says: none ran then, it was still wished on, and the row said nothing. What its end was asked for is done now.
//   ① a changed setting is started; what ran before comes back where that start ends at once, or cannot be made
//   ② what a person pressed: an Off is done, also one refused again with no number named; after «Keep it on» one runs again, except where nothing had been signalled
//   ③ two VibeSpaces of one home (they share the folder and the program), both given up: an Off there wins over a changed setting here
// Every «meanwhile» is held open by a flag the leg itself takes away. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs; another
// VibeSpace of this home, or a Tailscale of the system, meanwhile: test-tailscale-others; what stands right behind an end: test-tailscale-behind.
// Run: node scripts/test-tailscale-late.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import './scratch.mjs';   // §113's order: the first import after node's own
import { endId } from './lib/ends-by-identity.mjs';
import { tailscaleBox, sleep, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, PROXY, PIDFILE, SOCK, OPTS, runs, flag, exits, box, copy, change, settled, manager, NOT_OURS, journal, recOf, rowOf, said, leg, times, tally, up, closed, running, word, refused } = tailscaleBox({ name: 'tailscale-late', ok });

/** the program's end is refused, then it is over. `then` = one press more while it still runs (a verb, or what the leg does), `ahead` and `presses` = the ones made before that end was refused; `silent` = the hub
 *  is to do nothing of it, or is a copy that does not */
const lateLeg = (def, { then = null, silent = false, ...o } = {}) => leg(o.by || then ? '②' : '①', async () => {
  const { pm, s, code, pressed, over } = await refused(def, o), press = then ? await said(() => (typeof then === 'function' ? then(pm) : pm[then]('tailscale'))) : pressed;
  const before = { starts: tally().starts, up: runs(s.daemon), says: pm.status('tailscale').notEnded || null, card: await running(pm) };   // the card's reading: behind it none is on its way
  await over(); await (silent ? sleep(200) : until(() => word() !== '')); if (word() === AGAIN) await up(2);   // 200 ms: some looks long
  const met = { ...tally(), word: word(), wanted: recOf(pm).desiredUp, kept: !!recOf(pm).run, row: rowOf(pm), card: await running(pm) };
  if (met.wanted === false) { change(pm, o.by ? 'kernel' : 'userspace'); await settled(pm); }   // that Off is done, and stands
  return { code, press, before, ...met, all: await closed(pm), told: word() };   // `told`: behind a Stop that stands behind everything
});
/** the late start does not stay: it ends at once, or (`none`) this machine has no tunnel device any more and it is not made. Then a Start is pressed: it stands behind a
 *  come-back that waits in the line and does not hinder it, so it finds that one running, or makes one itself */
const backLeg = (def, { none = false } = {}) => leg('①', async () => {
  const { pm, code, over } = await refused(def, none ? {} : { firstMs: null }); if (none) box(0, () => false); else flag('ends-full', true);
  await over(); await until(() => word() !== '' && (none || !!(rowOf(pm) || {}).said)); flag('ends-full', false); if (none) box(0);
  const press = (await said(() => pm.start('tailscale'))).out || {}; await up(none ? 2 : 3);
  return { code, word: word(), press, ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp, card: await running(pm), all: await closed(pm) };
});
/** the late start is on its way, it looks for the tunnel device, and Off is pressed at that moment */
const offMeanwhileLeg = (def) => leg('②', async () => {
  const { pm, code, over } = await refused(def); let off = null; OPTS.get(pm).own.notify = () => { }; await running(pm);   // the card's reading asks for the device too: none comes from here on
  box(0, () => { if (!off && exits.length > 0) off = said(() => pm.stop('tailscale')); }); await over(); await until(() => word() !== ''); const stop = await off;
  return { code, word: word(), stop, ...tally(), wanted: recOf(pm).desiredUp };
});
/** an Off was refused, and is pressed again while nothing names the program (its number file is not there, no listing shows it) and the folder's own socket still answers; then it ends */
const namelessLeg = (def) => leg('②', async () => {
  flag('serves', true); const { pm, s, code } = await refused(def, { by: 'off' }), aside = `${PIDFILE}.aside`; await until(() => fs.existsSync(SOCK));
  fs.renameSync(PIDFILE, aside); const again = await said(() => pm.stop('tailscale')); fs.renameSync(aside, PIDFILE);
  flag('holds', false); await until(() => word() !== '');
  return { code, again: again.code, word: word(), over: !runs(s.daemon), ...tally(), kept: !!recOf(pm).run, wanted: recOf(pm).desiredUp, row: pm.status('tailscale').notEnded || null };
});
/** a changed setting is refused here, then an Off in another VibeSpace of this home, and the program is ended by hand: this process stands still until its last thread is over, so the first look
 *  finds it over. Both look in one step, this one first each time; the other one's second look, where it makes one, stands far behind */
const bothLeg = (def) => leg('③', async () => {
  const { pm, s, code } = await refused(def, { hand: true, lateMs: 200 }), there = manager(def, { lateMs: 200 }), off = await said(() => there.stop('tailscale'));
  const threads = () => { try { return fs.readdirSync(`/proc/${s.daemon.pid}/task`).length; } catch { return 0; } };
  OPTS.get(there).own.opts.tunnelLateMs = 5000; NOT_OURS.clear(); endId(s.daemon, 'SIGKILL'); for (let i = 0; (runs(s.daemon) || threads() > 1) && i < 2500; i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2);
  const words = () => journal.filter((l) => l.includes('is over now')).map((l) => l.split('): ')[1]); await until(() => words().includes(AGAIN) || words().length > 1); if (words().includes(AGAIN)) await up(2);
  return { code, off, words: words(), ...tally(), cards: [await running(pm), await running(there)], wanted: recOf(there).desiredUp };
});

const GIVEN_UP = 'tunnel_still_running', AGAIN = 'one is started again';
console.log('① a changed setting is started');
{
  const NO_LOOK = copy('no-look', ['{ watchEnd(id, over, false); throw ', '{ throw '], ['{ watchEnd(id, over, true); throw ', '{ throw ']);
  const s = await lateLeg(REAL);
  ok('its Stop was given up, the program ends later: one is started, in the new setting', s.code === GIVEN_UP && s.before.up === true && s.before.starts === 1 && s.word === AGAIN && s.starts === 2 && s.beside === 0 && s.run.length === 1 && s.number === s.run[0] && !s.last.includes(PROXY) && s.wanted === true && s.row === null && s.card === true && s.all === 2, s);
  const cs = await lateLeg(NO_LOOK, { silent: true });
  ok('RED CONTROL: a copy that looks no more leaves none running, still wished on, and its row says nothing', cs.code === GIVEN_UP && cs.word === '' && cs.starts === 1 && cs.run.length === 0 && cs.wanted === true && cs.row === null && cs.card === false, cs);
  const itself = (r) => !!r.before.says && r.before.says.code === r.code && r.before.says.anew === true && !r.before.says.off;
  ok('… and while it still ran, the row said that this happens by itself', itself(s), s.before);
  const cw = await lateLeg(copy('row-silent', ['...(anew() ? { anew: true } : {})', '']));
  ok('RED CONTROL: a copy whose row does not say so does the same, and asks for a press in its old words', cw.starts === 2 && !!cw.before.says && !itself(cw), cw.before);
  const h = await lateLeg(REAL, { hand: true });
  ok('… the same where the system did not let the hub end it, and a person ended it by hand, as the row says', h.code === 'tunnel_not_allowed' && h.before.up === true && h.word === AGAIN && h.starts === 2 && h.beside === 0 && h.run.length === 1 && !h.last.includes(PROXY) && h.wanted === true && h.card === true && itself(h), h);
  const ch = await lateLeg(NO_LOOK, { hand: true, silent: true });
  ok('RED CONTROL: the copy that looks no more: none runs, wished on, not a word', ch.code === 'tunnel_not_allowed' && ch.word === '' && ch.starts === 1 && ch.run.length === 0 && ch.wanted === true && ch.row === null, ch);

  const r = await backLeg(REAL);
  ok('that late start ends at once: what ran before it comes back, as behind any changed setting', r.code === GIVEN_UP && r.word === AGAIN && r.press.running === true && r.starts === 3 && r.run.length === 1 && r.last.includes(PROXY) && !!r.row && r.row.code === 'tunnel_start_ended' && r.row.back === true && r.wanted === true && r.card === true, r);
  const cr = await backLeg(copy('form-lost', ['if (later) later.form = form;', '']));
  ok('RED CONTROL: a copy that does not keep what ran before brings nothing back: a Start pressed behind it finds none', cr.word === AGAIN && cr.press.starting === true && cr.starts === 3 && !cr.last.includes(PROXY), cr);
  const g = await backLeg(REAL, { none: true });
  ok('… and where it cannot be made any more, the row says why, and the journal that what ran before is started again', g.code === GIVEN_UP && g.word === 'the start behind it was refused (tunnel_no_device), and what ran before is started again' && g.press.running === true && g.starts === 2 && g.run.length === 1 && g.last.includes(PROXY) && !!g.row && g.row.code === 'tunnel_no_device' && g.row.back === true && g.wanted === true, g);
  const cg = await backLeg(copy('not-made', ['          if (form && own && newest === was) await act.back(was, own, form).catch(notBack);   // no start was made: the form before comes back, as in `again`\n', '']), { none: true });
  ok('RED CONTROL: a copy that leaves it at the refusal brings nothing back', cg.word === 'the start behind it was refused: tunnel_no_device' && cg.press.starting === true && cg.starts === 2 && !cg.last.includes(PROXY), cg);
}

console.log('② what a person pressed');
{
  const OFF_UNASKED = copy('off-unasked', ['if (!elsewhere && (off || (its && run.off))) {', 'if (false) {'], ['return !off && !!rec.desiredUp && rec.enabled !== false && left(); };', 'return !!rec.desiredUp && rec.enabled !== false && left(); };']);
  const o = await lateLeg(REAL, { by: 'off' });
  ok('an Off was given up, the program ends later: it is off, its record gone, and a setting changed after it starts nothing', o.code === GIVEN_UP && o.before.up === true && o.word === 'it is off' && o.wanted === false && o.kept === false && o.number === 0 && o.run.length === 0 && o.card === false && o.all === 1 && !!o.before.says && o.before.says.off === true && !o.before.says.anew, o);
  const co = await lateLeg(OFF_UNASKED, { by: 'off' });
  ok('RED CONTROL: a copy that does not ask for the Off starts one over it', co.starts === 2 && co.wanted === true, co);
  const l = await lateLeg(REAL, { then: 'stop' });
  ok('an Off pressed behind a changed setting, given up as well: the last press has the last word, nothing is started (the same line, the same copy)', !!l.press && l.press.code === GIVEN_UP && l.word === 'it is off' && !!l.before.says && l.before.says.off === true && !l.before.says.anew && l.wanted === false && l.kept === false && l.run.length === 0 && l.all === 1, l);
  const SWITCH = (pm) => pm.setEnabled('tailscale', false), e = await lateLeg(REAL, { then: SWITCH });
  ok('the plugin is switched off behind a changed setting that was refused, and no Stop is pressed: the row says no more that one is started again, and none is', e.code === GIVEN_UP && e.word === 'none is started' && !!e.before.says && !e.before.says.anew && e.starts === 1 && e.run.length === 0, e);
  const ce = await lateLeg(copy('switch-unasked', ['return !off && !!rec.desiredUp && rec.enabled !== false && left(); };', 'return !off && !!rec.desiredUp && left(); };']), { then: SWITCH });
  ok('RED CONTROL: a copy that does not ask for the switch starts one', ce.word === AGAIN && ce.starts === 2, ce);
  const m = await offMeanwhileLeg(REAL);
  ok('an Off pressed while the late start is still looking for the tunnel device: none is started', m.code === GIVEN_UP && m.word === 'none is started' && !!m.stop && !!m.stop.out && m.stop.out.stopped === true && m.starts === 1 && m.wanted === false, m);
  const cm = await offMeanwhileLeg(copy('unwished', ['await act.start({ beside, wished, back: form }); return', 'await act.start({ beside, back: form }); return']));
  ok('RED CONTROL: a copy that asks for the wish only before those looks starts one over that Off', cm.word === AGAIN && cm.starts === 2, cm);

  const k = await lateLeg(REAL, { by: 'off', then: 'start' });
  ok('«Keep it on» after an Off that was given up, and the signal takes it all the same: one is started again', !!k.press && !!k.press.out && k.press.out.running === true && k.before.starts === 1 && k.word === AGAIN && k.starts === 2 && k.beside === 0 && k.run.length === 1 && k.last.includes(PROXY) && k.wanted === true && k.card === true, k);
  const START = (pm) => said(() => pm.start('tailscale')), nothing = (q) => q.code === 'tunnel_not_allowed' && !!q.press && !!q.press.out && q.press.out.running === true && q.word === '' && q.all === 1 && q.told === '';
  const LINE = ' if (r.running && later && !later.sent && later.pid !== heldSetting) later = null;';
  const q = await lateLeg(REAL, { by: 'off', hand: true, then: 'start', silent: true });
  ok('… but where the system had refused the signal, that Start leaves nothing to follow: one that ends later is no matter of that Off, and none is started', nothing(q), q);
  const b = await lateLeg(REAL, { by: 'off', hand: true, ahead: START, presses: START, silent: true });
  ok('… the same where that Start was pressed before the Off was refused', nothing(b), b);
  const cb = await lateLeg(copy('at-the-press', [LINE, ''], ["return order('start', () => act.start().then(", "if (later && !later.sent && later.pid !== heldSetting) later = null; return order('start', () => act.start().then("]), { by: 'off', hand: true, ahead: START, presses: START });
  ok('RED CONTROL: a copy that asks for it at the press alone goes on looking, and starts one', cb.word === AGAIN && cb.starts === 2, cb);
}
{
  const n = await namelessLeg(REAL), cn = await namelessLeg(copy('nameless', [' && (!!notEnded.pid || one);', ';'])), refusedTwice = (r) => r.code === GIVEN_UP && r.again === 'tunnel_hidden' && r.over && r.starts === 1 && r.run.length === 0;
  ok('an Off refused twice, the second time with no number named: the end does it all the same, and nothing of it is left', refusedTwice(n) && n.word === 'it is off' && n.wanted === false && !n.kept && n.number === 0 && !n.row, n);
  ok('RED CONTROL: a copy that takes every other refusal for another program\'s leaves the Off undone', refusedTwice(cn) && cn.word === 'none is started' && cn.wanted === true && cn.kept, cn);
}

console.log('③ two VibeSpaces of one home, both given up');
{
  const refusedBoth = (r) => r.code === 'tunnel_not_allowed' && !!r.off && r.off.code === 'tunnel_not_allowed', t = await bothLeg(REAL);
  ok('a changed setting refused here and an Off refused there, and a person ends the program: the hub that holds the Off acts first, and the Off wins', refusedBoth(t) && JSON.stringify(t.words) === JSON.stringify(['it is off', 'none is started']) && t.starts === 1 && t.run.length === 0 && t.number === 0 && JSON.stringify(t.cards) === '[false,false]' && t.wanted === false, t);
  const c = await bothLeg(copy('off-waits', ['if (!dead && !offStands()) {', 'if (!dead) {']));
  ok('RED CONTROL: a copy whose Off waits for a second look too has one started over it', refusedBoth(c) && c.words[0] === AGAIN && c.starts === 2 && c.run.length === 1, c);
}

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
