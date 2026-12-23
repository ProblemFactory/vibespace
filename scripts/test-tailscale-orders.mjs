#!/usr/bin/env node
// B-55ac (主开发 r16251, lane bl-tests-a): THE TAILSCALE CARD UNDER TWO ORDERS AT ONCE. A changed networking setting stops Tailscale and starts it
// again. Two of them during one Stop started two programs, one beside the other; a Start pressed meanwhile said «running» of the one
// that was ending; a person's Off was undone by the setting's own start. And the question put to this folder's socket took every
// failure for «nobody».
//   ① ONE program whatever is asked at once: two changed settings, a Start during a Stop, a Stop during a Start, a setting changed under a Start
//   ② the last press has the last word: a person's Off while a changed setting is stopping it; Stop, Start, Stop and Start, Stop, Start
//   ③ what the socket answers: only «no such file» and «refused» mean nobody
//   ④ a changed setting that a refusal meets, and one that lands; a foreign Tailscale beside ours refuses only a new start
// Every «while» below is held open by a flag the leg itself takes away, never by a time.
// What a Stop ends and what it says: test-tailscale-stop; who wished it on: test-tailscale-wish; what the machine lacks: test-tailscale-lacks
// and test-tailscale-sudo. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-orders.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import './scratch.mjs';   // §113's order: the first import after node's own
import { verdictOf } from './lib/check.mjs';
import { tailscaleBox, sleep, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, tmp, SOCK, LOG, LONG, SHORT, modeKey, OPTS, linesOf, runs, flag, box, onPath, copy, manager, waits, change, recOf, said, notInForce, leg, started, tally, born, stranger, running, connectWas, uidWas } = tailscaleBox({ name: 'tailscale-orders', ok });

const ending = () => until(() => linesOf('terms.log').length > 0), looking = () => until(() => linesOf('which.log').includes('tailscaled'));
/** a press while another is held open, then the hold taken away: → its answer, and how many programs had been started by then (`starts`). A copy
 *  that waits for nobody (`red`) answers before that; ours waits, whatever the moment */
const pressIn = async (pm, verb, hold, red) => { let told = false; const p = said(() => pm[verb]('tailscale')).then((r) => { told = true; return { ...r, starts: tally().starts }; }); if (red) await until(() => told); else await sleep(50); flag(hold, false); return p; };
/** the program stands on PATH alone; a second setting is changed while the first one's Stop waits for the end. `n` = the starts this one makes;
 *  `both` = this one's second order waits for nobody: the hold is taken away once its own Stop waits for the same end */
const twoChangesLeg = (def, n = 2, both = false) => leg('①', async () => {
  onPath(true); flag('holds', true); flag('slow-which', true); box(0); const pm = manager(def, { mode: 'auto' }), s = await started(pm), first = tally();
  change(pm, 'kernel'); await ending(); change(pm, 'userspace'); await (both ? until(() => linesOf('terms.log').length > 1) : sleep(50)); flag('holds', false);
  await (n === 2 ? born(2) : until(() => tally().starts >= n)); const after = await said(() => pm.start('tailscale'));   // it stands behind both: answered, they are done
  return { first, terms: linesOf('terms.log').length, ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp, after };
});
/** a Start pressed while a Stop waits for the end */
const startInStopLeg = (def, red = false) => leg('①', async () => {
  flag('holds', true); const pm = manager(def), s = await started(pm);
  const stopping = said(() => pm.stop('tailscale')); await ending();
  const start = await pressIn(pm, 'start', 'holds', red), stop = await stopping; if (start.out && start.out.starting) await born(2);
  return { start, stop, ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp };
});
/** a Stop pressed while a Start is still looking for its program */
const stopInStartLeg = (def, red = false) => leg('①', async () => {
  onPath(true); flag('which-holds', true); const pm = manager(def);
  const starting = said(() => pm.start('tailscale')); await looking();
  const stop = await pressIn(pm, 'stop', 'which-holds', red), start = await starting;
  return { start, stop, ...tally(), wanted: recOf(pm).desiredUp };
});
/** three presses while the first one is held open: the program ends late (a Stop first), or is looked for (a Start first) */
const threeLeg = (def, kinds) => leg('②', async () => {
  const off = kinds[0] === 'stop', hold = off ? 'holds' : 'which-holds'; if (!off) onPath(true);
  const pm = manager(def); if (off) { flag(hold, true); await started(pm); } else flag(hold, true);
  const press = (k) => said(() => pm[k]('tailscale')), a = press(kinds[0]); await (off ? ending() : looking());
  const b = press(kinds[1]), c = press(kinds[2]); flag(hold, false);
  const answers = (await Promise.all([a, b, c])).map((x) => x.code || Object.keys(x.out)[0]);
  return { answers, ...tally(), wanted: recOf(pm).desiredUp, card: await running(pm) };
});
/** the mode changed while a Start asks for the tunnel device: the start that goes out takes the new one */
const newestLeg = (def) => leg('①', async () => {
  const pm = manager(def, { mode: 'kernel' }); let asks = 0; box(0, () => { if (!asks++) OPTS.get(pm).S[modeKey] = 'userspace'; });
  const s = await started(pm);
  return { asks, mode: s.out && s.out.mode, ...tally() };
});
const offInChangeLeg = (def) => leg('②', async () => {
  flag('holds', true); box(0); const pm = manager(def), s = await started(pm);
  change(pm, 'kernel'); await ending();
  const pressed = said(() => pm.stop('tailscale')); flag('holds', false); const stop = await pressed;
  return { stop, ...tally(), over: !runs(s.daemon), wanted: recOf(pm).desiredUp, card: await running(pm) };
});
/** a foreign one listed before ours, both running: a person's Start, then a changed setting */
const besideForeignLeg = (def) => leg('④', async () => {
  box(0); const pm = manager(def), s = await started(pm), other = stranger('/var/lib/another');
  fs.writeFileSync(path.join(LOG, 'pgrep.out'), `${other.pid}\n${s.daemon.pid}\n`);
  const start = await said(() => pm.start('tailscale'));
  change(pm, 'kernel'); await until(() => tally().starts > 1 || notInForce().length > 0); if (tally().starts > 1) await born(2);
  return { start, ...tally(), over: !runs(s.daemon), other: runs(other), wanted: recOf(pm).desiredUp, told: notInForce().length };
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
  ok('two changed settings during one Stop: one soft signal, EXACTLY ONE new start, after the first was over', r.terms === 1 && !!r.after && !!r.after.out && r.after.out.running === true && r.starts === 2 && r.beside === 0 && r.over === true && r.run.length === 1 && r.number === r.run[0], r);
  ok('… in the newest setting, and still wished on', !r.first.last.includes('--tun=userspace-networking') && r.last.includes('--tun=userspace-networking') && r.wanted === true, r);
  const NO_LINE = copy('no-line', ['if (before) await before.catch(() => { }); ', '']);   // no order waits for the one before it
  const c = await twoChangesLeg(NO_LINE, 3, true);
  ok('RED CONTROL: a copy whose orders wait for nobody starts two, one beside the other', c.starts === 3 && c.run.length === 2, c);
  const ct = await twoChangesLeg(copy('changed-twice', ['if (spawnedAt >= n) return;', '']), 3);
  ok('RED CONTROL: a copy that does not know that the running one already has the newest setting ends it and starts a third', ct.starts === 3 && ct.beside === 0, ct);

  const s = await startInStopLeg(REAL);
  ok('a Start pressed while a Stop waits: the Stop is answered, then ONE new one runs and stays', !!s.stop.out && s.stop.out.stopped === true && !!s.start.out && s.start.out.starting === true && s.over === true && s.starts === 2 && s.beside === 0 && s.run.length === 1 && s.wanted === true, s);
  const cs = await startInStopLeg(NO_LINE, true);
  ok('RED CONTROL: a copy whose Start does not wait says «running» of one that is ending, and nothing runs', cs.run.length === 0, cs);

  const p = await stopInStartLeg(REAL);
  ok('a Stop pressed while a Start is on its way: the start is ended, nothing runs, off', !!p.start.out && !!p.stop.out && p.stop.out.stopped === true && p.run.length === 0 && p.number === 0 && p.wanted === false, p);
  // the scene is that copy's Stop answered while the Start still looks for its program. That look is the plugin's own and has its bound (five
  // seconds): on a machine under load it can end first, the Stop then meets a running program and ends it. Such a scene is made again, twice at most
  let cp; for (let i = 0; i < 3 && !(cp && cp.stop.starts === 0); i++) cp = await stopInStartLeg(NO_LINE, true);
  ok('RED CONTROL: a copy whose Stop does not wait says stopped, and the program starts', cp.stop.starts === 0 && !!cp.stop.out && cp.run.length === 1, cp);

  const n = await newestLeg(REAL);
  ok('the mode changed while a Start asks for the tunnel device: it goes out in the new one', n.asks > 0 && n.mode === 'userspace' && n.starts === 1 && n.last.includes('--tun=userspace-networking'), n);
  const cn = await newestLeg(copy('mode-read-once', ['while (mode.pref !== wanted());', 'while (false);']));
  ok('RED CONTROL: a copy that reads the mode once goes out in the old one', cn.mode === 'kernel', cn);
}

console.log('② the last press has the last word');
{
  const r = await offInChangeLeg(REAL);
  ok('a person\'s Off while a changed setting is stopping it: answered, and the setting starts nothing over it', !!r.stop.out && r.stop.out.stopped === true && r.over === true && r.starts === 1 && r.run.length === 0 && r.wanted === false && r.card === false, r);
  const c = await offInChangeLeg(copy('off-forgotten', ['if (off) off = 0; else await act.start(', 'await act.start(']));
  ok('RED CONTROL: a copy that does not look for the person\'s Stop starts it once more', c.starts > 1, c);

  const OFF = ['stop', 'start', 'stop'], ON = ['start', 'stop', 'start'];
  const off = await threeLeg(REAL, OFF), on = await threeLeg(REAL, ON);
  ok('Stop, Start, Stop while the first still waits: each is done in its turn, and it is OFF', JSON.stringify(off.answers) === '["stopped","starting","stopped"]' && off.run.length === 0 && off.number === 0 && off.wanted === false && off.card === false, off);
  ok('Start, Stop, Start while the first still looks for its program: one runs, ON', JSON.stringify(on.answers) === '["starting","stopped","starting"]' && on.run.length === 1 && on.number === on.run[0] && on.wanted === true && on.card === true, on);
  const JOINS = copy('joins-any', ['let last = null, asks', 'const fly = {}; let last = null, asks'], ['if (last && last.kind === kind) return last.run;', 'if (fly[kind]) return fly[kind];'],
    ['last = { kind, run };', 'last = { kind, run }; fly[kind] = run; run.catch(() => { }).then(() => { delete fly[kind]; });']);
  const cOff = await threeLeg(JOINS, OFF), cOn = await threeLeg(JOINS, ON);
  ok('RED CONTROL: a copy whose press takes the answer of any one of its kind ends ON after an Off, and OFF after a Start', cOff.run.length === 1 && cOff.answers[2] === 'stopped' && cOn.run.length === 0 && cOn.answers[2] === 'starting', { cOff, cOn });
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

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
