#!/usr/bin/env node
// B-55ac (lane bl-tests-a): A TAILSCALE ENDS LATE, AND THE HUB IS NOT ALONE. What an end was asked for is done once it is over (test-tailscale-late); a program that
// another VibeSpace of this home has started since, a Stop pressed there and a Tailscale of the system are left as they are.
//   ① another VibeSpace of this home (both share one folder and one program): it has started one meanwhile, or its Stop ended this one; an Off
//     pressed here on the one it started (both given up, a changed setting here and an Off there: test-tailscale-late)
//   ② a Tailscale of the system: one that came since is not joined by ours, one that ran beside ours all along hinders nothing; what the machine's
//     listing names is one only while it runs, or where that cannot be read
// Every «meanwhile» is held open by a flag, or by what the leg itself says of a program's entry. The box, its stand-ins and its limit by name: scripts/lib/tailscale-box.mjs.
// Run: node scripts/test-tailscale-others.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import './scratch.mjs';   // §113's order: the first import after node's own
import { PI } from './lib/ends-by-identity.mjs';
import { tailscaleBox, until } from './lib/tailscale-box.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const { REAL, LONG, PROXY, PIDFILE, OPTS, journal, rowOf, linesOf, runs, flag, pidNow, PLANTED, STATS, asDead, exits, box, copy, manager, waits, change, settled, recOf, said, leg, times, started, tally, stranger, up, closed, running, word, listing, refused, startWas } = tailscaleBox({ name: 'tailscale-others', ok });

/** the program is over, and for this hub it still runs until the leg says otherwise → what says it: `at` is called at the hub's first look that finds it over */
const heldEntry = async (s, at = () => { }) => {
  let line = null, looked = 0; STATS.set(s.daemon.pid, (is) => { if (is && !/\) Z /.test(is)) line = is; return line; });
  await until(() => line !== null); flag('holds', false); await until(() => exits.length > 0);
  return { goes: () => STATS.set(s.daemon.pid, () => { if (!looked++) at(); return null; }), looked: () => looked > 0 };
};
/** the Off was refused, its program ends, and another VibeSpace of this home has started one before this hub looks; then a setting is changed here */
const othersLeg = (def) => leg('①', async () => {
  const { pm, s, code } = await refused(def, { by: 'off' }); waits(pm, LONG); const entry = await heldEntry(s);
  const other = await started(manager(def)), terms = linesOf('terms.log').length;
  entry.goes(); await until(() => word() !== '');
  const met = { code, looked: entry.looked(), word: word(), other: !!(other.out && other.out.starting) && runs(other.daemon), asked: linesOf('terms.log').length - terms, number: pidNow() === other.daemon.pid, wanted: recOf(pm).desiredUp };
  change(pm, 'kernel'); await settled(pm); if (tally().starts > 2) await up(3);
  return { ...met, ...tally() };
});
/** a changed setting was refused here; then Stop is pressed in another VibeSpace of this home, and that one ends the program */
const stoppedThereLeg = (def) => leg('①', async () => {
  const { pm, s, code } = await refused(def, { lateMs: 300 }); waits(pm, LONG);
  const there = said(() => manager(def).stop('tailscale')); await until(() => linesOf('terms.log').length > 1); flag('holds', false);
  const stop = await there; await until(() => word() !== '');
  return { code, stop, over: !runs(s.daemon), word: word(), ...tally(), card: await running(pm) };
});
/** that Stop is slower than this hub's look: the number file is taken away only behind the first look that finds the program over (`red` = behind the start that a copy
 *  makes of that look). The second look stands 300 ms behind it, and one process keeps the order of its own times */
const slowThereLeg = (def, { red = false } = {}) => leg('①', async () => {
  const { pm, s, code } = await refused(def); waits(pm, LONG);
  const taken = () => fs.rmSync(PIDFILE, { force: true }), entry = await heldEntry(s, () => { OPTS.get(pm).own.opts.tunnelLateMs = 300; if (!red) setTimeout(taken, 150); }); entry.goes();   // both times are set in the turn of that look
  if (red) { await until(() => tally().starts > 1); taken(); } await until(() => word() !== '');
  return { code, word: word(), starts: tally().starts };
});
/** a changed setting was refused here, its program is over, and another VibeSpace of this home has started one: Off is pressed on that one here, and is refused as well. What was to be done
 *  behind the first one's end stands in the line behind that Off; then a setting is changed. `unread` = that one's start cannot be read at the press: it is refused at once, and no record names it */
const offThereLeg = (def, { unread = false } = {}) => leg('①', async () => {
  let given = false, inTime = null; const { pm, s, code } = await refused(def), entry = await heldEntry(s, () => { inTime = !given; }); flag('holds', true);
  const other = await started(manager(def)), terms = () => linesOf('terms.log').length, was = terms(); waits(pm, 150); if (unread) PI.startTokenOf = (pid) => (pid === other.daemon.pid ? { token: '', unread: true } : startWas(pid));
  const off = said(() => pm.stop('tailscale')).then((r) => { given = true; return r; }); if (unread) { await off; PI.startTokenOf = startWas; }
  entry.goes();   // in the turn of that press: the look at the first one is due before that Off's wait is over, and one process keeps the order of its own times
  const press = await off; await until(() => word() !== ''); OPTS.get(pm).own.opts.tunnelLateMs = 0; if (!unread) await until(() => terms() > was);
  const met = { code, inTime, press, other: other.daemon.pid, word: word(), row: pm.status('tailscale').notEnded || null }, before = terms();
  waits(pm, LONG); change(pm, 'userspace'); await until(() => terms() > before); flag('holds', false); await settled(pm); if (tally().starts > 2) await up(3);
  return { ...met, ...tally(), wanted: recOf(pm).desiredUp };
});
/** how often the hub tried to bring back what ran before, and could not */
const notBack = () => journal.filter((l) => l.includes('it is not started again as it ran before')).length;
/** what the listing names from then on: 'since' = one of the system that came after this hub's last look at it, 'before' = one that ran beside ours all along. `lacks` =
 *  meanwhile the tunnel device went away, and a changed setting was refused for that; at the end the one of the system is gone, and a setting that can be met is chosen */
const systemLeg = (def, list, { lacks = false } = {}) => leg('②', async () => {
  const other = stranger('/var/lib/another'), { pm, s, code, over } = await refused(def);
  if (lacks) { change(pm, 'userspace'); await settled(pm); box(0, () => false); change(pm, 'kernel'); await settled(pm); }
  const lack = (pm.status('tailscale').notInForce || {}).code || null; if (list === 'before') listing(other.pid, s.daemon.pid);
  OPTS.get(pm).own.notify = () => { }; await running(pm);   // the last look at the listing: a start has the card read again a second and a half behind it, and no such reading comes between
  if (list === 'since') listing(other.pid); await over(); await until(() => word() !== ''); if (word() === AGAIN) await up(2);
  const met = { code, lack, word: word(), row: (rowOf(pm) || {}).code || null, ...tally(), tried: notBack(), card: await running(pm) };
  if (lacks) { flag('pgrep.out', false); box(0); change(pm, 'userspace'); await settled(pm); }
  return { ...met, all: await closed(pm) };
});
/** the late start is made and ends in its first seconds; one of the system came between the two. Then Start is pressed: it stands behind a come-back that waits in the line */
const betweenLeg = (def) => leg('②', async () => {
  const other = stranger('/var/lib/another'), { pm, code, over } = await refused(def, { firstMs: null }); flag('ends-full', true); flag('ends-later', true);
  await over(); await until(() => word() !== ''); await up(2); listing(other.pid); flag('ends-later', false); await until(() => exits.length > 1 && !!(rowOf(pm) || {}).said);
  const press = await said(() => pm.start('tailscale')); if (tally().starts > 2) await up(3); return { code, word: word(), press, ...tally(), row: rowOf(pm), tried: notBack() };
});
/** Start is pressed while the listing names a number whose arguments read as nothing: 'gone' = over since, 'dead' = dead and collected by nobody, 'unread' = its entry cannot be read */
const listedLeg = (def, how) => leg('②', async () => {
  const other = stranger('/var/lib/another'), pm = manager(def); PLANTED.set(other.pid, []); listing(other.pid);
  STATS.set(other.pid, (is) => { if (how === 'unread') throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return how === 'gone' ? null : asDead(is); });
  const press = await said(() => pm.start('tailscale')); if (press.out) await up(1); return { press, starts: tally().starts, card: await running(pm) };
});

const GIVEN_UP = 'tunnel_still_running', AGAIN = 'one is started again';
console.log('① another VibeSpace of this home');
{
  const x = await othersLeg(REAL);
  ok('it has started one meanwhile: the Off is done here, that one is asked nothing', x.code === GIVEN_UP && x.looked && x.word === 'it is off here, and another one runs' && x.other && x.asked === 0 && x.number && x.wanted === false, x);
  ok('… and it is no Off of that one: a setting changed here starts it anew', x.starts === 3 && x.run.length === 1 && !x.last.includes(PROXY), x);
  const cx = await othersLeg(copy('by-a-stop', ['rec.desiredUp = false; h.save();\n          if (left())', 'await act.stop();\n          if (left())']));
  ok('RED CONTROL: a copy that does the Off by a Stop asks the other one\'s to end', cx.looked && cx.asked === 1 && cx.other === false, cx);
  const cy = await othersLeg(copy('off-stays', ['if (off < n) off = 0;', '']));
  ok('RED CONTROL: a copy that keeps the carried-out Off ends it at the next changed setting, and starts nothing', cy.asked === 0 && cy.starts === 2 && cy.run.length === 0, cy);

  const t = await stoppedThereLeg(REAL);
  ok('a Stop pressed there ends it: that press stands, nothing is started here', t.code === GIVEN_UP && !!t.stop.out && t.stop.out.stopped === true && t.over === true && t.word === 'none is started' && t.starts === 1 && t.run.length === 0 && t.card === false, t);
  const ct = await stoppedThereLeg(copy('file-unread', ['rec.enabled !== false && left(); };', 'rec.enabled !== false; };']));
  ok('RED CONTROL: a copy that does not read the number file starts one over that Stop', !!ct.stop.out && ct.starts === 2, ct);
  const w = await slowThereLeg(REAL);
  ok('… also where that Stop takes the number file away only behind this hub\'s first look: a second one is waited for', w.code === GIVEN_UP && w.word === 'none is started' && w.starts === 1, w);
  const cw = await slowThereLeg(copy('one-look', ['if (!dead && !offStands()) { dead = true; return look(); }', '']), { red: true });
  ok('RED CONTROL: a copy that goes by one look starts one over that Stop', cw.word === AGAIN && cw.starts === 2, cw);

  const refusedThere = (q, unread = false) => q.code === GIVEN_UP && q.inTime === !unread && !!q.press && q.press.code === (unread ? 'tunnel_birth_unknown' : GIVEN_UP), stays = (q) => q.word === 'another one runs already' && !!q.row && q.row.pid === q.other && q.row.off === true && !q.row.anew && q.starts === 2 && q.run.length === 0 && q.wanted === false;
  const lost = (q) => q.word === 'it is off here, and another one runs' && !!q.row && !q.row.off && q.starts === 3 && q.run.length === 1, RULE = 'if (!elsewhere && (off || (its && run.off))) {', ANY = 'if (off || (its && run.off)) {';
  const e = await offThereLeg(REAL), ce = await offThereLeg(copy('any-off', [RULE, ANY]));
  ok('it has started one meanwhile, and an Off pressed on that one here was refused: the first one\'s end leaves that Off alone, the row still says it, and a setting changed after it ends that one and starts nothing', refusedThere(e) && stays(e), e);
  ok('RED CONTROL: a copy that takes any Off for the first one\'s throws it away, and the next changed setting starts one over it', refusedThere(ce) && lost(ce), ce);
  const f = await offThereLeg(REAL, { unread: true }), cf = await offThereLeg(copy('off-by-record', ['elsewhere = !!notEnded && notEnded.pid !== mine.pid && (!!notEnded.pid || one);', 'elsewhere = !!run && !its && !!run.off;']), { unread: true });
  ok('… the same where that one\'s start could not be read at the press, and no record names it', refusedThere(f, true) && stays(f), f);
  ok('RED CONTROL: a copy that goes by the record throws that Off away', refusedThere(cf, true) && lost(cf), cf);
}

console.log('② a Tailscale of the system');
{
  const f = await systemLeg(REAL, 'since');
  ok('it came since: ours is not started beside it, the journal says why by its code, and the card shows that one', f.code === GIVEN_UP && f.word === 'the start behind it was refused: system_tailscale_runs' && f.row === null && f.starts === 1 && f.run.length === 0 && f.card === true, f);
  const cf = await systemLeg(copy('beside-any', ['await act.start({ beside, wished, back: form });', 'await act.start({ beside: true, wished, back: form });']), 'since');
  ok('RED CONTROL: a copy that asks for none starts ours beside it', cf.word === AGAIN && cf.starts === 2 && cf.run.length === 1, cf);
  const b = await systemLeg(REAL, 'before');
  ok('one that ran beside ours all along refuses nothing: ours is started anew beside it', b.code === GIVEN_UP && b.word === AGAIN && b.starts === 2 && b.run.length === 1, b);
  const cb = await systemLeg(copy('beside-none', ['await act.start({ beside, wished, back: form });', 'await act.start({ beside: false, wished, back: form });']), 'before');
  ok('RED CONTROL: a copy that does not know it starts none', cb.starts === 1 && cb.run.length === 0, cb);
  const l = await systemLeg(REAL, 'since', { lacks: true });
  ok('it came since, and an older setting could not be met on this machine: that is no word of this start, and nothing is to come back for it', l.code === GIVEN_UP && l.lack === 'tunnel_no_device' && l.word === 'the start behind it was refused: system_tailscale_runs' && l.row === l.lack && l.starts === 1 && l.run.length === 0 && l.tried === 0, l);
  ok('… and once that one is gone, the next setting that can be met starts ours', l.all === 2, l);
  const cl = await systemLeg(copy('old-lack', ['const own = unmet !== lack && unmet;', 'const own = unmet;']), 'since', { lacks: true });
  ok('RED CONTROL: a copy that takes the older lack for this start\'s own tries to bring one back', cl.lack === 'tunnel_no_device' && cl.starts === 1 && cl.tried === 1, cl);
  const cm = await systemLeg(copy('lack-lost', ['const was = newest, lack = unmet, beside', 'const was = newest, lack = (unmet = null), beside']), 'since', { lacks: true });
  ok('RED CONTROL: a copy that forgets the older lack starts none for that setting', cm.lack === 'tunnel_no_device' && cm.all === 1, cm);
  const m = await betweenLeg(REAL);
  ok('it came between the late start and that one\'s end in its first seconds: what ran before does not come back beside it', m.code === GIVEN_UP && m.word === AGAIN && m.starts === 2 && m.run.length === 0 && !m.press.out && !!m.row && m.row.code === 'tunnel_start_ended' && m.tried === 1, m);
  const cn = await betweenLeg(copy('old-beside', ['form = mine.form && { ...mine.form, beside };', 'form = mine.form;']));
  ok('RED CONTROL: a copy that goes by what stood when the end was asked for starts it beside that one', cn.word === AGAIN && cn.starts === 3 && cn.run.length === 1 && cn.last.includes(PROXY), cn);

  const SKIP = "if (st === null || (st && st[0] === 'Z')) continue;", free = (r) => !!r.press.out && r.press.out.starting === true && r.starts === 1, taken = (r) => String(r.press.words).startsWith('a system tailscaled is already running') && r.starts === 0;
  const g = await listedLeg(REAL, 'gone'), d = await listedLeg(REAL, 'dead'), u = await listedLeg(REAL, 'unread');
  ok('a number of the listing that is over since, or dead and collected by nobody, is no Tailscale of the system: a Start is made', free(g) && free(d), { g, d });
  ok('… one whose entry cannot be read counts as one: the Start is refused by its name, and the card shows it', taken(u) && u.press.code === 'system_tailscale_runs' && u.card === true, u);
  const cg = await listedLeg(copy('gone-counts', [SKIP, "if (st && st[0] === 'Z') continue;"]), 'gone'), cd = await listedLeg(copy('dead-counts', [SKIP, 'if (st === null) continue;']), 'dead');
  ok('RED CONTROL: copies that leave out the one or the other refuse that Start', taken(cg) && taken(cd), { cg, cd });
  const cu = await listedLeg(copy('unread-breaks', [SKIP, "if (st === null || st[0] === 'Z') continue;"]), 'unread');
  ok('RED CONTROL: a copy that takes the unread entry for one it has read breaks on it, and says neither', String(cu.press.words).startsWith('Cannot read properties of undefined'), cu);
}

console.log(times());
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
