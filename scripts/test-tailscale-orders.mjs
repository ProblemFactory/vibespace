#!/usr/bin/env node
// B-55ac (主开发 r16251, lane bl-tests-a): THE TAILSCALE CARD UNDER TWO ORDERS AT ONCE. A changed networking setting stops Tailscale and starts it
// again. Two of them during one Stop started two programs, one beside the other; a Start pressed meanwhile said «running» of the one
// that was ending; a person's Off was undone by the setting's own start. And the question put to this folder's socket took every
// failure for «nobody».
//   ① ONE program whatever is asked at once: two changed settings, a Start during a Stop, a Stop during a Start, a setting changed under a Start
//   ② a person's Off while a changed setting is stopping it: it stays off
//   ③ what the socket answers: only «no such file» and «refused» mean nobody
//   ④ a changed setting that a refusal meets, and one that lands
// What a Stop ends and what it says: test-tailscale-stop. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-orders.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import net from 'node:net';
import { EventEmitter } from 'node:events';
import './scratch.mjs';   // §113's order: the first import after node's own
import { verdictOf } from './lib/check.mjs';
import { tailscaleBox, sleep, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, tmp, SOCK, LONG, SHORT, modeKey, OPTS, linesOf, runs, flag, box, onPath, copy, manager, waits, change, recOf, said, journal, notInForce, leg, started, tally, born, running, connectWas, uidWas } = tailscaleBox({ name: 'tailscale-orders', ok });

/** the program is slow to end and stands on PATH alone; two changed settings fifty milliseconds apart */
const twoChangesLeg = (def) => leg('①', async () => {
  onPath(true); flag('slow', true); flag('slow-which', true); box(0); const pm = manager(def, { mode: 'auto' }), s = await started(pm), first = tally();
  change(pm, 'kernel'); await sleep(50); change(pm, 'userspace');
  await born(2); await sleep(400);
  return { first, terms: linesOf('terms.log').length, ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp };
});
/** a Start pressed while a Stop waits for the end */
const startInStopLeg = (def) => leg('①', async () => {
  flag('slow', true); const pm = manager(def), s = await started(pm);
  const stopping = said(() => pm.stop('tailscale')); await sleep(50);
  const start = await said(() => pm.start('tailscale')), stop = await stopping; if (start.out && start.out.starting) await born(2);
  return { start, stop, ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp };
});
/** a Stop pressed while a Start is still looking for its program */
const stopInStartLeg = (def) => leg('①', async () => {
  onPath(true); flag('slow-which', true); const pm = manager(def);
  const starting = said(() => pm.start('tailscale')); await sleep(50);
  const stop = await said(() => pm.stop('tailscale')), start = await starting;
  return { start, stop, ...tally(), wanted: recOf(pm).desiredUp };
});
/** the mode changed while a Start asks for the tunnel device: the start that goes out takes the new one */
const newestLeg = (def) => leg('①', async () => {
  const pm = manager(def, { mode: 'kernel' }); let asks = 0; box(0, () => { if (!asks++) OPTS.get(pm).S[modeKey] = 'userspace'; });
  const s = await started(pm);
  return { asks, mode: s.out && s.out.mode, ...tally() };
});
const offInChangeLeg = (def) => leg('②', async () => {
  flag('slow', true); box(0); const pm = manager(def), s = await started(pm);
  change(pm, 'kernel'); await until(() => linesOf('terms.log').length > 0);
  const stop = await said(() => pm.stop('tailscale')); await until(() => tally().starts > 1, 500);
  return { stop, ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp, card: await running(pm) };
});
/** the socket answers `code` (null = it opens; 'silent' = nothing at all), no process of ours is found: what Stop says of it */
const answersLeg = (def, codes) => leg('③', async () => {
  const out = {};
  for (const code of codes) {
    net.connect = (at, ...r) => {
      if (at !== SOCK) return connectWas.call(net, at, ...r);
      const s = new EventEmitter(); s.destroy = () => { };
      if (code !== 'silent') setImmediate(() => (code === null ? s.emit('connect') : s.emit('error', Object.assign(new Error('connect'), code ? { code } : {}))));
      return s;
    };
    const stop = await said(() => manager(def).stop('tailscale')); out[String(code)] = stop.out ? 'nobody' : stop.code;
  }
  return out;
});
/** a real socket of this folder's own that this user may not open */
const closedLeg = (def) => leg('③', async () => {
  const srv = net.createServer((c) => c.end()); await new Promise((res) => srv.listen(SOCK, res)); fs.chmodSync(SOCK, 0);
  const code = await new Promise((res) => { const s = connectWas.call(net, SOCK); s.once('connect', () => { s.destroy(); res('opened'); }); s.once('error', (e) => res(e.code)); });
  const pm = manager(def), card = await running(pm), start = await said(() => pm.start('tailscale')), stop = await said(() => pm.stop('tailscale'));
  await new Promise((res) => srv.close(res));
  return { code, card, start, stop, starts: linesOf('daemon.log').length };
});

console.log('① two orders at once');
{
  const r = await twoChangesLeg(REAL);
  ok('two changed settings fifty milliseconds apart, during one Stop: one soft signal, EXACTLY ONE new start, after the first was over', r.terms === 1 && r.starts === 2 && r.beside === 0 && r.over === true && r.run.length === 1 && r.number === r.run[0], r);
  ok('… in the newest setting, and still wished on', !r.first.last.includes('--tun=userspace-networking') && r.last.includes('--tun=userspace-networking') && r.wanted === true, r);
  const c = await twoChangesLeg(copy('two-starts', ['if (!startRun) startRun = (async', 'startRun = (async']));
  ok('RED CONTROL: a copy with no single Start starts two, one beside the other', c.starts === 3 && c.run.length === 2, c);

  const s = await startInStopLeg(REAL);
  ok('a Start pressed while a Stop waits: the Stop is answered, then ONE new one runs and stays', !!s.stop.out && s.stop.out.stopped === true && !!s.start.out && s.start.out.starting === true && s.over === true && s.starts === 2 && s.beside === 0 && s.run.length === 1 && s.wanted === true, s);
  const cs = await startInStopLeg(copy('start-waits-not', ['})(stopRun).finally(', '})(null).finally(']));
  ok('RED CONTROL: a copy whose Start does not wait says «running» of one that is ending, and nothing runs', cs.run.length === 0, cs);

  const p = await stopInStartLeg(REAL);
  ok('a Stop pressed while a Start is on its way: the start is ended, nothing runs, off', !!p.start.out && !!p.stop.out && p.stop.out.stopped === true && p.run.length === 0 && p.number === 0 && p.wanted === false, p);
  const cp = await stopInStartLeg(copy('stop-waits-not', ['})(startRun).finally(', '})(null).finally(']));
  ok('RED CONTROL: a copy whose Stop does not wait says stopped, and the program starts', !!cp.stop.out && cp.run.length === 1, cp);

  const n = await newestLeg(REAL);
  ok('the mode changed while a Start asks for the tunnel device: it goes out in the new one', n.asks > 0 && n.mode === 'userspace' && n.starts === 1 && n.last.includes('--tun=userspace-networking'), n);
  const cn = await newestLeg(copy('mode-read-once', ['while (pref !== wanted());', 'while (false);']));
  ok('RED CONTROL: a copy that reads the mode once goes out in the old one', cn.mode === 'kernel', cn);
}

console.log('② a person\'s Off while a changed setting is stopping it');
{
  const r = await offInChangeLeg(REAL);
  ok('the person\'s Stop is answered, and the changed setting starts nothing over it', !!r.stop.out && r.stop.out.stopped === true && r.over === true && r.starts === 1 && r.run.length === 0 && r.wanted === false && r.card === false, r);
  const c = await offInChangeLeg(copy('off-forgotten', ['if (!run.person) await verbs.start();', 'await verbs.start();']));
  ok('RED CONTROL: a copy that does not look for the person\'s Stop turns it on again', c.starts > 1, c);
}

console.log('③ what this folder\'s socket answers');
{
  const NOBODY = ['ENOENT', 'ECONNREFUSED'], SOMEBODY = [null, 'EACCES', 'EPERM', 'EAGAIN', 'EMFILE', '', 'silent'];
  const r = await answersLeg(REAL, [...NOBODY, ...SOMEBODY]);
  ok('no such file, and refused: nobody, Stop says stopped', NOBODY.every((c) => r[c] === 'nobody'), r);
  ok('opened, not allowed, any other failure, and no answer at all: somebody may be there, Stop does not say stopped', SOMEBODY.every((c) => r[String(c)] === 'tunnel_hidden'), r);
  const old = ["end(!(e && (e.code === 'ENOENT' || e.code === 'ECONNREFUSED')))", 'end(false)'], c = await answersLeg(copy('any-error', old), ['EACCES']);
  ok('RED CONTROL: a copy that takes any failed ask for «nobody» says stopped', c.EACCES === 'nobody', c);
  const s = await closedLeg(REAL);
  if (s.code === 'opened') ok('a real socket nobody may open: NOT READ here, this suite\'s user may open every file (the table above holds the case)', verdictOf(uidWas.call(process) === 0), s);
  else ok(`a real socket this user may not open (${s.code}): it reads as running, Start puts nothing beside it, Stop does not say stopped`, s.card === true && s.starts === 0 && !!s.start.out && s.start.out.running === true && s.stop.code === 'tunnel_hidden', s);
}

console.log('④ a changed setting that a refusal meets, and one that lands');
{
  const r = await leg('④', async () => {
    box(0); const pm = manager(REAL, { endMs: SHORT }), s = await started(pm); flag('deaf', true);
    change(pm, 'kernel'); await until(() => notInForce().length > 0); await running(pm);
    const met = { ...tally(), told: notInForce(), row: (pm.status('tailscale') || {}).notEnded || null, wanted: recOf(pm).desiredUp, pid: s.daemon.pid };
    flag('deaf', false); waits(pm, LONG); change(pm, 'userspace'); await born(2); await sleep(150); await running(pm);
    return { met, then: tally(), over: !runs(s.daemon), row: (pm.status('tailscale') || {}).notEnded || null, wanted: recOf(pm).desiredUp, told: notInForce().length };
  });
  const m = r.met || { told: [], run: [] };
  ok('refused: the program runs on as it was, no second one, the refusal on the row', m.starts === 1 && m.run.length === 1 && m.number === m.pid && m.wanted === true && !!m.row && m.row.code === 'tunnel_still_running' && m.row.pid === m.pid, r);
  ok('… and one line in the journal, by its code and no path', m.told.length === 1 && m.told[0].includes('tunnel_still_running') && !m.told[0].includes(tmp), m.told);
  ok('the next one lands: exactly one new start, born after the first was over, nothing left on the row', !!r.then && r.then.starts === 2 && r.then.beside === 0 && r.then.run.length === 1 && r.over === true && r.row === null && r.wanted === true && r.told === 1, r);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
