#!/usr/bin/env node
// A BROWSER THAT GOES OUT BY A PAIRED COMPUTER, THE WAY OF BEFORE (row B-1c15): section ③ of scripts/test-exit-keeper-turns.mjs in a process of its own (scripts/lib/exit-keeper-world.mjs), the real keeper over the real lending: a browser that ended by itself, a start that
// failed, and another way after it; an ask for the browser before that lands behind a stop and a new start.
// REDS: one guard taken out of a copy by string-exact edits, judged on what its own leg reads.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { comes, goesAt, hub, machine } from './lib/exit-world.mjs';
import { TWO, code, keepersOf, listed, same } from './lib/exit-keeper-world.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker(), { K, KEEPER, keeper, fake, AB, cut, cutOf, ends: worldEnds } = await keepersOf('exit-keeper-ends');
const B = require('../src/browser-profiles.js');
const ends = async (k, h, ...ids) => { for (const id of ids) await k.stop(id, { why: 'user' }).catch(() => { }); await k.over(); await h.ends(); };

console.log('— ③ a browser that ended by itself, a start that failed, and another way after it');
{
  const dies = async (k, id) => { fake.reap(); /* (the stand-in's own end, by identity: no Stop of the keeper's) */ for (let i = 0; i < 300 && B.isLiveBrowser(k._reg().browsers[id]); i++) { await k.tick(); await new Promise((r) => setTimeout(r, 10)); } };
  /** `how`: a person's browser by the computer ends by itself, or a start brings none; then the profile goes out by this server, and one that the computer leaves out takes it */
  let RED = null;
  const after = async (how, mod) => {
    const m = machine('mac', 'MacBook', listed('c-1')), h = hub([m]), k = keeper(h, { mod }), p = k.shop(), r = {};
    if (how === 'dies') { await k.start(p.id, { why: 'user' }); r.lent = h.ex.profilesBy('mac').length; await dies(k, p.id); r.state = k._reg().browsers[p.id].state; }
    else { fs.writeFileSync(path.join(AB, 'fail-plain'), '1'); r.state = (await code(() => k.start(p.id, { why: 'user' }))) === 'done' ? 'done' : 'stopped'; fs.rmSync(path.join(AB, 'fail-plain')); }
    await comes(() => m.doors.size === 0, mod === RED ? 300 : undefined); r.back = h.ex.profilesBy('mac').length + m.doors.size; k.updateProfile(p.id, { exitVia: null }); r.two = await k.takes(p.id, TWO); r.out = k.goesOutBy(p.id); r.lentNow = h.ex.profilesBy('mac').length; await ends(k, h, p.id); return r;
  };
  const d = await after('dies', K), f = await after('fails', K);
  ok(d.lent === 1 && d.state === 'stopped' && d.back === 0 && d.two === 'done' && d.out === false && d.lentNow === 0, 'it ended by itself: the computer has its network back at once; sent back to this server, whoever may use the profile drives it, and nothing is lent for it', d);
  ok(f.state === 'stopped' && f.back === 0 && f.two === 'done' && f.out === false && f.lentNow === 0, 'a start that failed: the same', f);
  const WAS = [['if (rec.egress && rec.egress.via) { viaOver(rec.profileId); delete rec.egress; }', ''], ['!B.isLiveBrowser(reg.browsers[profileId])) viaOver(profileId); /*', '!B.isLiveBrowser(reg.browsers[profileId])) exitsOf()?.endProfile?.(profileId); /*'], ['    viaOver(p.id);   // (it went', '    exitsOf()?.endProfile?.(p.id);   // (it went'], ['e = starting.has(id) ? egressProxies.get(id) : null, v = (B.isLiveBrowser(rec) && rec.egress && rec.egress.via) || (e && e.of && e.of.via) || null;', 'e = egressProxies.get(id), v = (e && e.of && e.of.via) || (rec && rec.egress && rec.egress.via) || null;']]; RED = cut(KEEPER, WAS, 'the-way-of-before');
  const rd = await after('dies', RED), rf = await after('fails', RED); ok(rd.back > 0 && rd.two.code === 'exit_not_allowed' && rf.two.code === 'exit_not_allowed', 'RED (the forwarder of before is asked): the network stays lent to a browser that ended, and a browser that goes out by this server is refused by the computer\'s name', { rd, rf });
  // the way of one run is asked for again, and its door is slow to open: by then that browser is stopped, and the next one goes out by another computer
  const slow = async (mod) => {
    const m = machine('mac', 'MacBook'), n = machine('pi', 'Pi'), h = hub([m, n]), k = keeper(h, { mod }), p = k.shop(); await k.start(p.id, { why: 'user' }); h.ex.endProfile(p.id); await comes(() => m.doors.size === 0); let go = null; m.gate = new Promise((y) => { go = y; }); const asked = m.told.length; await goesAt(k.port(p.id)); await comes(() => m.told.length > asked);
    await k.stop(p.id, { why: 'user' }); k.updateProfile(p.id, { exitVia: { host: 'pi', reach: 'public' } }); await k.start(p.id, { why: 'user' }); const first = await goesAt(k.port(p.id)); go(); m.gate = null; await comes(() => h.ex.profilesBy('mac').length > 0, 300); const r = { first, mac: h.ex.profilesBy('mac').length, pi: h.ex.profilesBy('pi').length, then: await goesAt(k.port(p.id)) }; await ends(k, h, p.id); return r;
  };
  const s = await slow(K), rs = await slow(cutOf('stands: () => viaRunOf(profileId) === run && viaStands(', 'stands: () => viaStands(', 'of-any-run')); ok(same(s, { first: 'site:ahoy', mac: 0, pi: 1, then: 'site:ahoy' }) && rs.mac === 1 && rs.pi === 0, 'an ask of the browser before is no way for this one (RED, taken for one: it takes the new way down, and the browser goes out by the computer of before while its card names the other)', { s, rs });
}
worldEnds();
report();
