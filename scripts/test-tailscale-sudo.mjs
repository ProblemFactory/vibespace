#!/usr/bin/env node
// B-55ac (主开发 r16446 / r16471 / r16499, lane bl-tests-a): WHAT SUDO ANSWERS ABOUT A START WITH THE FULL TUNNEL. A hub that is not root starts it through
// sudo, whatever this user may open itself: the usual Linux lets every user open the tunnel device, the start was taken for possible, the
// running program was ended for it, and nothing came back.
//   sudo would ask for a password; its rule names this program alone, or this program with these very arguments; it gives no answer in time.
//   «Kernel» is a person's own choice: a rule for this program is enough (asked in the form that lists and runs nothing), and silence is no
//   refusal; the row then says from the start on what that rule does not allow. «Auto» takes the full tunnel only where sudo says yes to anything
//   a full tunnel that runs where sudo now refuses: what is said is that it could not be ended; a proxy another VibeSpace of this home started
// What a Stop ends and what it says: test-tailscale-stop; two orders at once: test-tailscale-orders; who wished it on: test-tailscale-wish;
// no device, no program: test-tailscale-lacks; a start that sudo then refuses: test-tailscale-first-seconds. The box, its stand-ins and its limit
// by name: scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-sudo.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import './scratch.mjs';   // §113's order: the first import after node's own
import { tailscaleBox, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, linesOf, flag, box, copy, manager, change, settled, recOf, said, notInForce, runs, leg, times, started, tally, born, running, NOT_OURS, noAnswer } = tailscaleBox({ name: 'tailscale-sudo', ok });

const terms = () => linesOf('terms.log').length;
const rowOf = (pm) => (pm.status('tailscale') || {}).notInForce || null;

/** a proxy runs, the hub is not root, this user may open the device itself, and a `mode` is chosen where sudo gives no clear yes: it would ask for
 *  a password (`asks`), its rule names this program alone (`narrow`) or with these very arguments (`fixed`), it gives no answer in time
 *  (`late`), or that and the device is not this user's to open (`closed`) */
const maySudoLeg = (def, how, mode = 'kernel') => leg('sudo', async () => {
  let there = true; box(1000, () => there); const pm = manager(def), s = await started(pm);
  if (['asks', 'narrow', 'fixed'].includes(how)) flag(`sudo-${how}`, true); else if (how !== 'all') noAnswer('look'); if (how === 'closed') there = 'closed';
  change(pm, mode); await settled(pm); if (how !== 'asks' && tally().starts > 1) await born(2);
  const ran = linesOf('sudo.log').map((l) => JSON.parse(l));
  return { ...tally(), pid: s.daemon.pid, terms: terms(), wanted: recOf(pm).desiredUp, told: notInForce(), row: rowOf(pm), only: (pm.status('tailscale') || {}).startOnly || null,
    asked: ran.filter((a) => a[1] === '-l').map((a) => a.slice(2).join('\n')), went: ran.filter((a) => /\/tailscaled$/.test(a[1])).map((a) => a.slice(1).join('\n')) };
});
/** the full tunnel runs, started through sudo; sudo would now ask for a password, and another networking row is changed */
const fullLeg = (def) => leg('sudo', async () => {
  box(1000); const pm = manager(def, { mode: 'kernel' }), s = await started(pm); NOT_OURS.add(s.sudo.pid); NOT_OURS.add(s.daemon.pid); flag('sudo-asks', true);
  change(pm, true, 'magicDns'); await until(() => notInForce().length > 0); await running(pm);
  return { pid: s.sudo.pid, ...tally(), told: notInForce(), row: rowOf(pm), notEnded: (pm.status('tailscale') || {}).notEnded || null };
});
/** the full tunnel was this hub's last mode; another VibeSpace of this home then starts the program both share as a proxy, sudo would now ask
 *  for a password, and a row is changed here */
const proxyOfAnotherLeg = (def) => leg('sudo', async () => {
  box(1000); const pm = manager(def, { mode: 'kernel' }); await started(pm); await said(() => pm.stop('tailscale'));
  const two = await started(manager(REAL)); flag('sudo-asks', true); change(pm, true, 'magicDns'); await settled(pm);
  return { ...tally(), over: !runs(two.daemon), row: rowOf(pm), told: notInForce().length };
});

console.log('what sudo answers about a start with the full tunnel');
{
  const NO_LOOK = copy('no-look', ["if (mode.lacks && !full && mode.pref === wanted()) throw lacking(mode.lacks);", '']);
  const asks = await maySudoLeg(REAL, 'asks'), closed = await maySudoLeg(REAL, 'closed');
  for (const [r, words] of [[asks, 'the device open to every user, and a sudo that would ask for a password'], [closed, 'a device this user may not open, and a sudo that gives no answer in time']]) {
    ok(`Kernel, ${words}: nothing is signalled, the proxy runs on, still wished on, and the row says why`, r.terms === 0 && r.starts === 1 && r.run.length === 1 && r.number === r.pid && r.wanted === true && !!r.row && r.row.code === 'tunnel_no_rights' && r.told.length === 1 && r.told[0].includes('tunnel_no_rights'), r);
  }
  const cl = await maySudoLeg(NO_LOOK, 'asks'), cs = await maySudoLeg(copy('sudo-unasked', ['if (process.getuid?.() === 0) return { yes: true };', 'if (d.open) return { yes: true };']), 'asks'), cx = await maySudoLeg(copy('closed-open', ["pref === 'kernel' && d.open : yes", "pref === 'kernel' : yes"]), 'closed');
  ok('RED CONTROL: a copy that does not look before its Stop ends the program for a start it cannot make, and has to start it again', cl.terms === 1 && cl.starts === 2 && cl.told.length === 1, cl);
  ok('RED CONTROL: a copy that takes a device this user may open for one the start may use ends the proxy for a start that sudo refuses', cs.terms === 1 && cs.starts > 1, cs);
  ok('RED CONTROL: a copy that takes silence for a yes whatever this user may open ends the proxy for a start nobody allowed', cx.terms === 1 && cx.starts === 2, cx);
  const all = await maySudoLeg(REAL, 'all'), nr = await maySudoLeg(REAL, 'narrow'), cn = await maySudoLeg(copy('rule-unasked', ["if (yes === false && pref === 'kernel') yes = only = await may('-l', daemon, ...argsOf(true));", '']), 'narrow'), cr = await maySudoLeg(copy('rule-unsaid', [', ...(mode.only ? { only: true } : {})', '']), 'narrow');
  const word = (r) => r.asked.length > 0 && r.went.length === 1 && r.asked.every((a) => a === r.went[0]);   // asked word for word as it then went out, once; the question itself ran nothing
  ok('Kernel, and sudo\'s rule names this program alone: the very start is asked for in the form that runs nothing, and the full tunnel is started', nr.starts === 2 && nr.run.length === 1 && !nr.last.includes('--tun=userspace-networking') && nr.told.length === 0 && nr.row === null && word(nr), nr);
  ok('… and the row says from then on that this hub can do nothing more to it, by its number; where sudo allows all, or refuses, it does not', !!nr.only && nr.only.pid === nr.run[0] && asks.only === null && all.only === null && all.starts === 2, { nr, all });
  ok('RED CONTROL: a copy that does not write that down says nothing of it', cr.starts === 2 && cr.only === null, cr);
  ok('RED CONTROL: a copy that asks sudo for anything alone refuses a start that could go out', cn.starts === 1 && !!cn.row && cn.row.code === 'tunnel_no_rights', cn);
  const fx = await maySudoLeg(REAL, 'fixed'), cf = await maySudoLeg(copy('other-words', ["may('-l', daemon, ...argsOf(true))", "may(daemon, '--version')"]), 'fixed');
  ok('… and a rule that names it with these very arguments is enough too', fx.starts === 2 && fx.run.length === 1 && !fx.last.includes('--tun=userspace-networking') && fx.row === null && word(fx), fx);
  ok('RED CONTROL: a copy that asks for the program with other words is told no', cf.starts === 1 && !!cf.row && cf.row.code === 'tunnel_no_rights', cf);
  const lt = await maySudoLeg(REAL, 'late'), ct = await maySudoLeg(copy('late-refused', ["yes: yes === null ? pref === 'kernel' && d.open : yes,", 'yes: yes === true,']), 'late');
  ok('Kernel, and sudo gives no answer in time: nobody refused, this user may open the device, the start goes out', lt.starts === 2 && lt.run.length === 1 && !lt.last.includes('--tun=userspace-networking') && lt.told.length === 0 && lt.row === null, lt);
  ok('RED CONTROL: a copy that reads silence as a refusal keeps it in the old mode', ct.starts === 1 && !!ct.row && ct.row.code === 'tunnel_no_rights', ct);
  for (const [how, copied] of [['late', copy('auto-silent', ["pref === 'kernel' && d.open : yes", 'd.open : yes'])], ['narrow', copy('auto-narrow', ["yes === false && pref === 'kernel'", 'yes === false'])]]) {
    const a = await maySudoLeg(REAL, how, 'auto'), ca = await maySudoLeg(copied, how, 'auto');
    ok(`Auto, and ${how === 'late' ? 'the same silence' : 'the same rule, by which no Stop could end it'}: no clear yes, so the proxy is started`, a.starts === 2 && a.run.length === 1 && a.last.includes('--tun=userspace-networking') && a.told.length === 0 && a.row === null, a);
    ok('RED CONTROL: a copy that takes it for a yes starts the full tunnel', ca.starts === 2 && !ca.last.includes('--tun=userspace-networking'), ca);
  }
  const fu = await fullLeg(REAL), cu = await fullLeg(copy('full-unread', ['full = ran && mode.there && runsFull();', 'full = false;']));
  ok('the full tunnel runs and sudo now asks for a password: another row is changed, and what is said is that it could not be ended, never that the full tunnel is not in force', fu.starts === 1 && fu.run.length === 1 && fu.row === null && !!fu.notEnded && fu.notEnded.code === 'tunnel_not_allowed' && fu.notEnded.pid === fu.pid && fu.told.length === 1 && fu.told[0].includes('tunnel_not_allowed'), fu);
  ok('RED CONTROL: a copy that asks only what a start lacks says so of a tunnel that is there', cu.run.length === 1 && !!cu.row && cu.row.code === 'tunnel_no_rights' && cu.notEnded === null, cu);
  const pa = await proxyOfAnotherLeg(REAL), cp = await proxyOfAnotherLeg(copy('last-mode', ["return pid ? !pidArgv(pid).includes('--tun=userspace-networking') : h.peek().mode === 'kernel';", "return h.peek().mode === 'kernel';"]));
  ok('a proxy that another VibeSpace of this home started, where this one ran the full tunnel last: it runs on, and the row says what the setting lacks', pa.starts === 2 && pa.run.length === 1 && pa.over === false && !!pa.row && pa.row.code === 'tunnel_no_rights' && pa.told === 1, pa);
  ok('RED CONTROL: a copy that goes by its own last mode ends it, and starts a full tunnel that sudo refuses for the form before', cp.over === true && cp.starts === 3, cp);
}

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
