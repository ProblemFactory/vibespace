#!/usr/bin/env node
// B-55ac (主开发 r16499 (g) and r16706's sibling, lane bl-tests-a): WHAT STANDS RIGHT BEHIND on the Tailscale card.
//   ① a START RIGHT BEHIND AN END: a killed program is dead by its entry as soon as its first thread is. Its others hold this folder's socket a moment
//     longer, and a changed setting's start found it taken and started nothing; one that died just before the signal was refused; and a Start or a Stop
//     pressed while another's kill is still ending it took that socket for a living program: nothing was started, or the Stop said one is hidden
//   ② a DNS WORD (`tailscale set --accept-dns=…`) BEHIND AN OLDER ONE that is still on its way: it took that one's answer, so MagicDNS changed in the first
//     moments of a start never reached the program
// Every «meanwhile» is held open by a flag the leg itself takes away. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs; an end
// that comes after its wait: test-tailscale-late; the words themselves: test-tailscale-dns.
// Run: node scripts/test-tailscale-behind.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import net from 'node:net';
import './scratch.mjs';   // §113's order: the first import after node's own
import { endId } from './lib/ends-by-identity.mjs';
import { tailscaleBox, sleep, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, SOCK, PROXY, linesOf, runs, flag, pidNow, PLANTED, OPTS, STATS, asDead, sets, exits, box, copy, manager, change, settled, recOf, said, leg, times, started, tally, up, running, connectWas } = tailscaleBox({ name: 'tailscale-behind', ok });

/** this folder's socket is taken by somebody, asked by the leg itself */
const taken = () => new Promise((res) => { const c = connectWas.call(net, SOCK); c.once('connect', () => { c.destroy(); res(true); }); c.once('error', () => res(false)); });
/** the program serves its socket */
const serves = async () => { const end = Date.now() + 5000; let is = false; while (!(is = await taken()) && Date.now() < end) await sleep(10); return is; };
/** the program is ended, and this process stands still until it is: its first thread is dead by its own entry then, so nobody saw the entry a leg had planted while it closed its files (the
 *  system closes them before a thread is off the list: «dead and no other thread» is never said over an open socket) */
const kill = (id) => { STATS.clear(); PLANTED.clear(); endId(id, 'SIGKILL'); for (let i = 0; runs(id) && i < 2500; i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2); };
/** a changed setting ends a program whose entry reads dead while its other threads still hold the socket. `first` = it died between the hub's look at it and the signal: nothing is
 *  signalled then, and it ends by itself. `red` = a copy that does not wait for the last thread */
const threadLeg = (def, { first = false, red = false } = {}) => leg('①', async () => {
  flag('serves', true); flag('holds', true); box(0); const pm = manager(def), s = await started(pm);
  const served = await serves(), dead = () => STATS.set(s.daemon.pid, asDead);
  if (first) dead();
  change(pm, 'kernel'); const turn = settled(pm); if (!first) { await until(() => linesOf('terms.log').length > 0); dead(); }
  await (red ? turn : sleep(250)); const still = await taken(), mid = tally().starts, terms = linesOf('terms.log').length;   // 250 ms: more than two looks of the wait
  if (first) kill(s.daemon); else { STATS.clear(); flag('holds', false); }   // its entry is its own again: what it says from here on is so
  await turn; await until(() => exits.length > 0); if (!red) await up(2);
  return { served, still, mid, terms, ...tally(), wanted: recOf(pm).desiredUp, card: await running(pm), row: (pm.status('tailscale').notEnded || {}).code || null };
});
/** somebody else killed the program: its first thread is dead and its arguments read as nothing, its other threads still hold the socket. Then Start or Stop is
 *  pressed, or the card is read (`what`; 'given-up' = a reading that is given up in the middle of that wait); `lastMs` = how long those threads are waited for; `red` = it is answered while they still run: a copy that does not wait for the last one,
 *  or a bound that ran out (two seconds is no answer) */
const dyingLeg = (def, what, { red = false, lastMs = 0 } = {}) => leg('①', async () => {
  flag('serves', true); box(0); const pm = manager(def, { lastMs }), s = await started(pm), pid = s.daemon.pid, served = await serves(), asks = () => linesOf('sudo.log').length;
  OPTS.get(pm).own.notify = () => { }; await running(pm); const asked = asks();   // no other reading is on its way: the next line there is this leg's own
  const up1 = new AbortController(), givenUp = what === 'given-up', reading = () => (givenUp ? pm._verb('tailscale', 'statusAsync')({ signal: up1.signal }) : running(pm)); let looks = 0;
  PLANTED.set(pid, []); STATS.set(pid, (is) => { looks++; return asDead(is); }); let answered = false; const press = said(() => (givenUp || what === 'card' ? reading() : pm[what]('tailscale'))).then((r) => { answered = true; return r; });
  if (givenUp || what === 'card') await until(() => asks() > asked);   // what a reading asks of sudo stands before what it asks of the socket
  if (givenUp) { const from = looks; await until(() => looks > from + 4); up1.abort(); }   // it is in that wait: nothing else reads the entry again and again
  await (red ? Promise.race([press, sleep(2000)]) : sleep(250)); const still = await taken(), early = answered;
  kill(s.daemon);
  const r = await press; await until(() => exits.length > 0); if (tally().starts > 1) await up(2);
  return { served, still, early, press: r, ...tally(), wanted: recOf(pm).desiredUp };
});
/** the DNS word of a start is on its way; meanwhile MagicDNS is turned on (`changed`), or Start is pressed once more and nothing is another. `fails` = the program does
 *  not take the first word, and the plugin was to tell it once */
const wordLeg = (def, { changed = true, fails = false } = {}) => leg('②', async () => {
  flag('set-holds', true); flag('set-fails', fails); box(0); const pm = manager(def, { mode: 'kernel', tries: fails ? 1 : 0 }); await started(pm); await until(() => sets.length > 0);
  if (changed) { change(pm, true, 'magicDns'); await settled(pm); await up(2); } else await said(() => pm.start('tailscale'));
  const meanwhile = sets.length; flag('set-holds', false); await until(() => sets.length > 0 && sets[0].over);   // what follows a word that was taken is told in that same turn
  if (fails) { flag('set-fails', false); await sleep(700); }   // the plugin tells it again half a second later
  await until(() => sets.every((x) => x.over));
  return { meanwhile, words: sets.map((x) => x.words), now: sets[sets.length - 1].to === pidNow(), starts: tally().starts };
});

console.log('① a start right behind an end');
{
  const t = await threadLeg(REAL);
  ok('the first thread is dead, the socket is still held: the last one is waited for, then one is started in the new setting', t.served && t.still && t.terms === 1 && t.mid === 1 && t.starts === 2 && t.beside === 0 && t.run.length === 1 && !t.last.includes(PROXY) && t.wanted === true && t.card === true, t);
  const c = await threadLeg(copy('first-thread', ["(verdict === 'zombie' && threadsOf(id.pid) <= 1)", "verdict === 'zombie'"]), { red: true });
  ok('RED CONTROL: a copy that goes by the first thread finds the socket taken and starts nothing: none runs, still wished on', c.served && c.still && c.terms === 1 && c.mid === 1 && c.starts === 1 && c.run.length === 0 && c.wanted === true && c.card === false, c);
  const d = await threadLeg(REAL, { first: true });
  ok('… the same where it died between the hub\'s look at it and the signal: nothing is signalled, its end is waited for', d.served && d.still && d.terms === 0 && d.mid === 1 && d.starts === 2 && d.run.length === 1 && !d.last.includes(PROXY) && d.row === null, d);
  const cd = await threadLeg(copy('dying-refused', ["if (!sent.ok && sent.why !== 'gone' && !over()) {", 'if (!sent.ok && !over()) {']), { first: true, red: true });
  ok('RED CONTROL: a copy that takes that for a refusal starts nothing', cd.served && cd.still && cd.starts === 1 && cd.run.length === 0 && cd.wanted === true, cd);
  const NO_WAIT = copy('no-wait', ['while (dying() && !gone()', 'while (false && !gone()']);
  const p = await dyingLeg(REAL, 'start');
  ok('somebody else killed it and its last threads are still ending: a Start pressed then is answered behind that end, and one is started', p.served && p.still && !p.early && !!p.press.out && p.press.out.starting === true && p.starts === 2 && p.beside === 0 && p.run.length === 1 && p.wanted === true, p);
  const cp = await dyingLeg(NO_WAIT, 'start', { red: true });
  ok('RED CONTROL: a copy that does not wait says it runs, and none does', cp.served && cp.still && !!cp.press.out && cp.press.out.running === true && cp.starts === 1 && cp.run.length === 0, cp);
  const q = await dyingLeg(REAL, 'stop');
  ok('… a Stop pressed then is done', q.served && q.still && !q.early && !!q.press.out && q.press.out.stopped === true && q.number === 0 && q.run.length === 0 && q.wanted === false, q);
  const cq = await dyingLeg(NO_WAIT, 'stop', { red: true });
  ok('RED CONTROL: the copy that does not wait says that this machine hides one', cq.served && cq.still && cq.press.code === 'tunnel_hidden', cq);
  const b = await dyingLeg(REAL, 'stop', { lastMs: 100, red: true });
  ok('… but not for ever: threads that stay are somebody, and the Stop says so', b.served && b.still && b.early && b.press.code === 'tunnel_hidden', b);
  const cb = await dyingLeg(copy('for-ever', ['while (dying() && !gone() && Date.now() < until)', 'while (dying() && !gone())']), 'stop', { lastMs: 100 });
  ok('RED CONTROL: a copy with no bound is not answered while they run', cb.served && cb.still && !cb.early && !!cb.press.out, cb);
  const r = await dyingLeg(REAL, 'card'), cr = await dyingLeg(NO_WAIT, 'card', { red: true });
  ok('… the card read then says off, behind that end', r.served && r.still && !r.early && r.press.out === false, r);
  ok('RED CONTROL: the copy that does not wait shows it on', cr.served && cr.still && cr.press.out === true, cr);
  const g = await dyingLeg(REAL, 'given-up'), cg = await dyingLeg(copy('waits-on', ['while (dying() && !gone() && Date.now() < until)', 'while (dying() && Date.now() < until)']), 'given-up');
  ok('… a reading that is given up meanwhile waits no more, and answers nothing', g.served && g.still && g.early && !g.press.out && g.starts === 1, g);
  ok('RED CONTROL: a copy that does not ask whether it was given up waits on', cg.served && cg.still && !cg.early, cg);
}

console.log('② a DNS word behind an older one');
{
  const NO = '--accept-dns=false', YES = '--accept-dns=true', JOINED = copy('joined', ['      dnsAsks++;\n', '']);
  const w = await wordLeg(REAL);
  ok('MagicDNS turned on in the first moments of a start: the program that runs then is told so, behind the older word', w.starts === 2 && w.meanwhile === 1 && JSON.stringify(w.words) === JSON.stringify([NO, YES]) && w.now === true, w);
  const c = await wordLeg(JOINED);
  ok('RED CONTROL: a copy whose ask only takes the older one\'s answer never tells it', c.starts === 2 && JSON.stringify(c.words) === JSON.stringify([NO]), c);
  const f = await wordLeg(REAL, { fails: true });
  ok('… also where the older word was not taken, and was told for the last time', f.starts === 2 && f.meanwhile === 1 && JSON.stringify(f.words) === JSON.stringify([NO, YES]) && f.now === true, f);
  const cf = await wordLeg(copy('last-try', ['if ((left > 1 || seen !== dnsAsks) && tsOurDaemonPid())', 'if (left > 1 && tsOurDaemonPid())']), { fails: true });
  ok('RED CONTROL: a copy that goes by its count of tries alone never tells it', cf.starts === 2 && JSON.stringify(cf.words) === JSON.stringify([NO]), cf);
  const one = await wordLeg(REAL, { changed: false });
  ok('a Start pressed meanwhile, and nothing is another: the one word stays the only one', one.starts === 1 && JSON.stringify(one.words) === JSON.stringify([NO]), one);
  const ca = await wordLeg(copy('always', ['if (String(run) !== was) return attempt(tries);', 'return attempt(tries);']), { changed: false });
  ok('RED CONTROL: a copy that does not compare says it twice', JSON.stringify(ca.words) === JSON.stringify([NO, NO]), ca);
}

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
