#!/usr/bin/env node
// B-55ac (lane bl-tests-a): A TAILSCALE THAT ENDS AFTER THE WAIT FOR ITS END WAS GIVEN UP. It needed longer, or a person ended it by hand, as the
// row says: none ran then, it was still wished on, and the row said nothing. What its end was asked for is done now.
//   ① a changed setting is started; what ran before comes back where that start ends at once, or cannot be made
//   ② what a person pressed: an Off is done; after «Keep it on» one runs again, except where nothing had been signalled
// Every «meanwhile» is held open by a flag the leg itself takes away. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs; another
// VibeSpace of this home, or a Tailscale of the system, meanwhile: test-tailscale-others; what stands right behind an end: test-tailscale-behind.
// Run: node scripts/test-tailscale-late.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import './scratch.mjs';   // §113's order: the first import after node's own
import { tailscaleBox, sleep, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, PROXY, OPTS, runs, flag, exits, box, copy, change, settled, recOf, rowOf, said, leg, times, tally, up, closed, running, word, refused } = tailscaleBox({ name: 'tailscale-late', ok });

/** the program's end is refused, then it is over. `then` = one press more while it still runs, `ahead` and `presses` = the ones made before that end was refused; `silent` = the hub
 *  is to do nothing of it, or is a copy that does not */
const lateLeg = (def, { then = null, silent = false, ...o } = {}) => leg(o.by || then ? '②' : '①', async () => {
  const { pm, s, code, pressed, over } = await refused(def, o), press = then ? await said(() => pm[then]('tailscale')) : pressed;
  const before = { starts: tally().starts, up: runs(s.daemon), card: await running(pm) };   // the card's reading: behind it none is on its way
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

const GIVEN_UP = 'tunnel_still_running', AGAIN = 'one is started again';
console.log('① a changed setting is started');
{
  const NO_LOOK = copy('no-look', ['{ watchEnd(id, over, false); throw ', '{ throw '], ['{ watchEnd(id, over, true); throw ', '{ throw ']);
  const s = await lateLeg(REAL);
  ok('its Stop was given up, the program ends later: one is started, in the new setting', s.code === GIVEN_UP && s.before.up === true && s.before.starts === 1 && s.word === AGAIN && s.starts === 2 && s.beside === 0 && s.run.length === 1 && s.number === s.run[0] && !s.last.includes(PROXY) && s.wanted === true && s.row === null && s.card === true && s.all === 2, s);
  const cs = await lateLeg(NO_LOOK, { silent: true });
  ok('RED CONTROL: a copy that looks no more leaves none running, still wished on, and its row says nothing', cs.code === GIVEN_UP && cs.word === '' && cs.starts === 1 && cs.run.length === 0 && cs.wanted === true && cs.row === null && cs.card === false, cs);
  const h = await lateLeg(REAL, { hand: true });
  ok('… the same where the system did not let the hub end it, and a person ended it by hand, as the row says', h.code === 'tunnel_not_allowed' && h.before.up === true && h.word === AGAIN && h.starts === 2 && h.beside === 0 && h.run.length === 1 && !h.last.includes(PROXY) && h.wanted === true && h.card === true, h);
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
  const OFF_UNASKED = copy('off-unasked', ['if (off || (its && run.off)) {', 'if (false) {'], ['return !off && !!rec.desiredUp && rec.enabled !== false && left(); };', 'return !!rec.desiredUp && rec.enabled !== false && left(); };']);
  const o = await lateLeg(REAL, { by: 'off' });
  ok('an Off was given up, the program ends later: it is off, its record gone, and a setting changed after it starts nothing', o.code === GIVEN_UP && o.before.up === true && o.word === 'it is off' && o.wanted === false && o.kept === false && o.number === 0 && o.run.length === 0 && o.card === false && o.all === 1, o);
  const co = await lateLeg(OFF_UNASKED, { by: 'off' });
  ok('RED CONTROL: a copy that does not ask for the Off starts one over it', co.starts === 2 && co.wanted === true, co);
  const l = await lateLeg(REAL, { then: 'stop' });
  ok('an Off pressed behind a changed setting, given up as well: the last press has the last word, nothing is started (the same line, the same copy)', !!l.press && l.press.code === GIVEN_UP && l.word === 'it is off' && l.wanted === false && l.kept === false && l.run.length === 0 && l.all === 1, l);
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

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
