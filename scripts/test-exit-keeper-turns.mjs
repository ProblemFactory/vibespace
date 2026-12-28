#!/usr/bin/env node
// A BROWSER THAT GOES OUT BY A PAIRED COMPUTER, WHERE THINGS TURN (row B-1c15): the real keeper over the real lending, as in test-exit-keeper (scripts/lib/exit-keeper-world.mjs), where something cannot be read, ends by itself, comes back late or is refused.
//   ① the machines cannot be read, or the computer is not paired any more   ② a server that goes back to the release before   ③ a browser that ended by itself, a start that failed, and another way after it   ④ the computer comes back after this server did
//   ⑤ what an agent's list names   ⑥ a save that is refused, a person's pick that is refused   ⑦ a time zone that a person set   ⑧ what the browser may open by itself   ⑨ the roads that lead here
// REDS: one guard taken out of a copy by string-exact edits, judged on what its own leg reads.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { comes, goesAt, hub, machine } from './lib/exit-world.mjs';
import { J, NAMES, ONE, REPO, TWO, code, free, keepersOf, listed, same } from './lib/exit-keeper-world.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker(), { K, KEEPER, keeper, fake, AB, cut, cutOf, ends: worldEnds } = await keepersOf('exit-keeper-turns');
const B = require('../src/browser-profiles.js'), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), VIA = { host: 'mac', reach: 'public' }, T = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`));
const ends = async (k, h, ...ids) => { for (const id of ids) await k.stop(id, { why: 'user' }).catch(() => { }); await k.over(); await h.ends(); };

console.log('— ① the machines cannot be read, or the computer is not paired any more');
{
  /** ONE drives such a browser; the list of machines is held → who drives it behind a re-judge that nobody asked for, what its command hears, and what a save meanwhile does to it */
  const held = async (mod) => {
    const m = machine('mac', 'MacBook', listed('c-1')), h = hub([m]), k = keeper(h, { mod }), p = k.shop(); await k.takes(p.id, ONE); h.held = true; h.ex.rejudgeAll('sessions'); const r = { after: k.drives(p.id), told: [...k.ended] };
    const c = await k.takes(p.id, ONE); r.code = c.code; r.says = c.says; r.still = k.drives(p.id); r.row = k.row(p.id).exitLive.state; r.leaves = (await code(() => k.exitLeavesOut({ host: 'mac', profileId: p.id, conversations: [{ name: 'One', browserKey: ONE, conversationKeys: ['c-1'], taskIds: [] }] }))).code;
    r.saved = await code(() => k.updateProfile(p.id, { exitVia: { host: 'mac', reach: 'network' } })); r.kept = k.drives(p.id); h.held = false; h.ex.rejudgeAll('sessions'); r.then = await k.takes(p.id, ONE); r.goes = await goesAt(k.port(p.id)); await ends(k, h, p.id); return r;
  };
  const a = await held(K); ok(same([a.after, a.told, a.code, a.still, a.row, a.leaves, a.saved, a.kept, a.then, a.goes], [[ONE], [], 'exit_unread', [ONE], 'exit_unread', 'exit_unread', 'done', [ONE], 'done', 'site:ahoy']) && a.says.startsWith('"Shop": ') && a.says.includes('cannot read its list of paired computers'),
    'nobody loses the browser and nobody is told that it was taken; a command hears that the list cannot be read, the row says it, and whom the computer leaves out is not answered with «nobody»; read again, all goes on', a);
  const b = await held(cutOf('    if (VIA_KEEPS.includes(v.code)) {', '    if (false) {', 'unread-is-no')); ok(b.after.length === 0 && same(b.told, [ONE]) && b.code === 'exit_not_allowed', 'RED (a list that cannot be read is «not on the list»): the browser is taken from whoever drives it, who is told that the user did it', b);
  const c = await held(cutOf("      if (VIA_KEEPS.includes(may.code)) { if (may.code === 'exit_unread') out.undecided.push(l.browserKey); continue; }", '', 'a-save-takes-it')); ok(same(c.after, [ONE]) && c.kept.length === 0, 'RED (a save meanwhile judges it as refused): the browser is taken by a save that had nothing to do with it', c);
  // this server starts again while the machines cannot be read; then they read, and nobody asks for a page
  { const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(); await k.start(p.id, { why: 'user' }); const port = k.port(p.id); await k.over(); for (const id of [...h.ex._lent.keys()]) h.ex.endProfile(id); await comes(() => m.doors.size === 0); await free(port);
    const h2 = hub([m]), k2 = keeper(h2, { dir: k.dir }), says = () => (k2.row(p.id).exitLive || {}).state; h2.held = true; await k2.adoptAll(); await comes(() => says() === 'exit_unread', 600); const dark = says(); h2.held = false; h2.ex.rejudgeAll('sessions'); await comes(() => says() === 'open', 1500); const lit = [says(), await goesAt(port)];
    ok(dark === 'exit_unread' && same(lit, ['open', 'site:ahoy']), 'the server started while they could not be read: the card says that, and no longer than it is so', { dark, lit }); await ends(k2, h2, p.id); await h.ends(); }
  // a list of a shape that is not known here, and a computer that is gone
  const m = machine('mac', 'MacBook', listed('c-1')), h = hub([m]), k = keeper(h), p = k.shop(); await k.takes(p.id, ONE); const lists = h.ex.access.bind(h.ex); h.ex.access = () => ({ mode: 'unknown', lastRun: null }); h.ex.rejudgeAll('grants'); const odd = await k.takes(p.id, ONE), oddly = k.drives(p.id); h.ex.access = lists; const ex = h.ex; h.ex = null; const listing = (k.admitsFor({ browserKey: ONE, conversationKeys: ['c-1'] }).find((x) => x.resource === p.id) || {}).code, none = k.drives(p.id); h.ex = ex;
  ok(odd.code === 'exit_unread' && odd.says.includes('until the user saves it again') && same(oddly, [ONE]) && listing === 'exit_unread' && same(none, [ONE]), 'a list of a newer shape: refused by the same name, its own words, and nothing is taken away; Session Properties lists the profile as unknown, also where this server lends nothing at all', { odd, oddly, listing });
  h.machines.splice(0, 1); h.ex.onMachineUnpaired('mac'); const gone = await k.takes(p.id, ONE), left = k.drives(p.id); k.updateProfile(p.id, { exitVia: null }); const moved = await k.takes(p.id, ONE); await k.stop(p.id, { why: 'user' }); const then = await k.takes(p.id, ONE);
  ok(gone.code === 'exit_unpaired' && gone.says.includes('no longer paired') && same(left, [ONE]) && moved.code === 'exit_unpaired' && moved.says.includes('running browser') && then === 'done', 'a computer that is not paired any more: said so, never «the user decides who may» of a machine that has no row; the profile sent another way, its running browser says that it has to be stopped first', { gone, left, moved, then }); await ends(k, h, p.id); m.drop();
}

console.log('— ② a server that goes back to the release before');
{
  const PROFILES = 'src/browser-profiles.js', OLD = cut(PROFILES, [['  if (p && p.exitVia !== undefined && p.exitVia !== null) return exitViaVerdict(p, via);   // row B-1c15: it goes out by a paired computer\n', ''], ['.map((p) => fromDisk(p)),', ',']], 'as-463-has-it');
  /** the file as this keeper left it, read by the rule of before → [what that start answers, what that page shows] */
  const back = (k, id) => { const doc = JSON.parse(fs.readFileSync(path.join(k.dir, 'browser-profiles.json'), 'utf8')), p = OLD.normalizeRegistry(doc).profiles.find((x) => x.id === id), v = OLD.proxyLaunchVerdict(p); return [v.ok ? v.proxy : v.code, OLD.proxyPublicView(p.proxy)]; };
  const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(), q = k.createProfile({ label: 'Plain' }); k.updateProfile(p.id, { notes: 'a' }); const one = back(k, p.id), plain = back(k, q.id), seen = [k.row(p.id).proxy, k.row(p.id).exitVia, J(k.list()).includes(B.EXIT_VIA_WORD)];
  ok(one[0] === 'proxy_unusable' && one[1] === B.EXIT_VIA_WORD && same(plain, [null, null]) && same(seen, [null, VIA, false]), 'that release refuses to start it, by a name that it has, and its page shows why; here nobody sees the word, and a profile that names no computer is as it was', { one, plain, seen });
  await k.over(); const k2 = keeper(h, { dir: k.dir }), on = await code(() => k2.start(p.id, { why: 'user' })), went = await goesAt(k2.port(p.id)); await k2.stop(p.id, { why: 'user' }); k2.updateProfile(p.id, { exitVia: null }); const home = back(k2, p.id);
  ok(on === 'done' && went === 'site:ahoy' && same(home, [null, null]), 'read again here, it is no second way out: the browser starts and goes; sent back to this server, the word is gone', { on, went, home }); await ends(k2, h);
  // …and a proxy that a person gave it there
  const doc = JSON.parse(fs.readFileSync(path.join(k.dir, 'browser-profiles.json'), 'utf8')), rec = doc.profiles.find((x) => x.id === p.id), dir = `${k.dir}-both`; rec.exitVia = VIA; rec.proxy = 'http://proxy.example.test:3128'; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'browser-profiles.json'), J(doc)); const h3 = hub([machine('mac', 'MacBook')]), k3 = keeper(h3, { dir }), both = await code(() => k3.start(p.id, { why: 'user' })); ok(both.code === 'exit_unusable', 'a proxy that it was given there meanwhile stands beside the computer: neither is chosen for the person', both); await ends(k3, h3);
  const h4 = hub([machine('mac', 'MacBook')]), k4 = keeper(h4, { mod: cutOf('const { grantUse: _u, ...rest } = x; return B.forDisk(rest);', 'const { grantUse: _u, ...rest } = x; return rest;', 'no-word-left') }), p4 = k4.shop(); k4.updateProfile(p4.id, { notes: 'a' }); const red = back(k4, p4.id); ok(red[0] === null, 'RED (no word is left): that release starts it straight from this server', red); await ends(k4, h4);
}

console.log('— ③ a browser that ended by itself, a start that failed, and another way after it');
{
  const dies = async (k, id) => { fake.reap(); /* (the stand-in's own end, by identity: no Stop of the keeper's) */ for (let i = 0; i < 300 && B.isLiveBrowser(k._reg().browsers[id]); i++) { await k.tick(); await new Promise((r) => setTimeout(r, 10)); } };
  /** `how`: a person's browser by the computer ends by itself, or a start brings none; then the profile goes out by this server, and one that the computer leaves out takes it */
  const after = async (how, mod) => {
    const m = machine('mac', 'MacBook', listed('c-1')), h = hub([m]), k = keeper(h, { mod }), p = k.shop(), r = {};
    if (how === 'dies') { await k.start(p.id, { why: 'user' }); r.lent = h.ex.profilesBy('mac').length; await dies(k, p.id); r.state = k._reg().browsers[p.id].state; }
    else { fs.writeFileSync(path.join(AB, 'fail-plain'), '1'); r.state = (await code(() => k.start(p.id, { why: 'user' }))) === 'done' ? 'done' : 'stopped'; fs.rmSync(path.join(AB, 'fail-plain')); }
    await comes(() => m.doors.size === 0, 500); r.back = h.ex.profilesBy('mac').length + m.doors.size; k.updateProfile(p.id, { exitVia: null }); r.two = await k.takes(p.id, TWO); r.out = k.goesOutBy(p.id); r.lentNow = h.ex.profilesBy('mac').length; await ends(k, h, p.id); return r;
  };
  const d = await after('dies', K), f = await after('fails', K);
  ok(d.lent === 1 && d.state === 'stopped' && d.back === 0 && d.two === 'done' && d.out === false && d.lentNow === 0, 'it ended by itself: the computer has its network back at once; sent back to this server, whoever may use the profile drives it, and nothing is lent for it', d);
  ok(f.state === 'stopped' && f.back === 0 && f.two === 'done' && f.out === false && f.lentNow === 0, 'a start that failed: the same', f);
  const WAS = [['if (rec.egress && rec.egress.via) { viaOver(rec.profileId); delete rec.egress; }', ''], ['!B.isLiveBrowser(reg.browsers[profileId])) viaOver(profileId); /*', '!B.isLiveBrowser(reg.browsers[profileId])) exitsOf()?.endProfile?.(profileId); /*'], ['    viaOver(p.id);   // (it went', '    exitsOf()?.endProfile?.(p.id);   // (it went'], ['e = starting.has(id) ? egressProxies.get(id) : null, v = (B.isLiveBrowser(rec) && rec.egress && rec.egress.via) || (e && e.of && e.of.via) || null;', 'e = egressProxies.get(id), v = (e && e.of && e.of.via) || (rec && rec.egress && rec.egress.via) || null;']], RED = cut(KEEPER, WAS, 'the-way-of-before');
  const rd = await after('dies', RED), rf = await after('fails', RED); ok(rd.back > 0 && rd.two.code === 'exit_not_allowed' && rf.two.code === 'exit_not_allowed', 'RED (the forwarder of before is asked): the network stays lent to a browser that ended, and a browser that goes out by this server is refused by the computer\'s name', { rd, rf });
  // the way of one run is asked for again, and its door is slow to open: by then that browser is stopped, and the next one goes out by another computer
  const slow = async (mod) => {
    const m = machine('mac', 'MacBook'), n = machine('pi', 'Pi'), h = hub([m, n]), k = keeper(h, { mod }), p = k.shop(); await k.start(p.id, { why: 'user' }); h.ex.endProfile(p.id); await comes(() => m.doors.size === 0); let go = null; m.gate = new Promise((y) => { go = y; }); const asked = m.told.length; await goesAt(k.port(p.id)); await comes(() => m.told.length > asked);
    await k.stop(p.id, { why: 'user' }); k.updateProfile(p.id, { exitVia: { host: 'pi', reach: 'public' } }); await k.start(p.id, { why: 'user' }); const first = await goesAt(k.port(p.id)); go(); m.gate = null; await comes(() => h.ex.profilesBy('mac').length > 0, 300); const r = { first, mac: h.ex.profilesBy('mac').length, pi: h.ex.profilesBy('pi').length, then: await goesAt(k.port(p.id)) }; await ends(k, h, p.id); return r;
  };
  const s = await slow(K), rs = await slow(cutOf('stands: () => viaRunOf(profileId) === run && viaStands(', 'stands: () => viaStands(', 'of-any-run')); ok(same(s, { first: 'site:ahoy', mac: 0, pi: 1, then: 'site:ahoy' }) && rs.mac === 1 && rs.pi === 0, 'an ask of the browser before is no way for this one (RED, taken for one: it takes the new way down, and the browser goes out by the computer of before while its card names the other)', { s, rs });
}

console.log('— ④ the computer comes back after this server did');
{
  const late = async (mod, wakes = (m) => m.wake()) => {
    const m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(); await k.start(p.id, { why: 'user' }); const port = k.port(p.id), pid = k._reg().browsers[p.id].pid; await k.over(); for (const id of [...h.ex._lent.keys()]) h.ex.endProfile(id); await comes(() => m.doors.size === 0); await free(port);
    m.sleep(); const h2 = hub([m]), k2 = keeper(h2, { dir: k.dir, mod }); await k2.adoptAll(); const r = { kept: k2._reg().browsers[p.id].pid === pid, state: () => (k2.row(p.id).exitLive || {}).state }; r.asleep = r.state(); await comes(() => false, 30);
    wakes(m); const n = k2.heard.length; k2.exitMoved('mac'); r.told = await comes(() => k2.heard.length > n + 1, 600); r.row = r.state(); r.first = await goesAt(port); delete r.state; await ends(k2, h2, p.id); await h.ends(); return r;
  };
  const a = await late(K); ok(a.kept && a.asleep === 'exit_asleep' && a.told && a.row === 'open' && a.first === 'site:ahoy', 'its way is asked for as it dials in: the pages hear it as it opens, the card says no «could not be opened» over a browser that goes, and the first page loads', a);
  const b = await late(cutOf('viaShut(x.profileUpstream(String(p.id)))) viaAskAgain(String(p.id), via);', 'false) viaAskAgain(String(p.id), via);', 'nobody-asks')); ok(b.row !== 'open' && b.first !== 'site:ahoy', 'RED (only the pages are told that it moved): the card says that the way is not open, and the first page fails', b);
  const c = await late(K, (m) => { m.fails = 'op-not-allowed'; m.wake(); }); ok(c.told && c.row === 'exit_forbidden' && c.first === 'exit_forbidden', 'somebody at that computer forbade it meanwhile: the pages hear that, by its own name', c);
}

console.log('— ⑤ what an agent\'s list names');
{
  const m = machine('mac', 'MacBook', listed('c-1')), h = hub([m]), k = keeper(h), p = k.shop(), mine = k.shop({ label: 'Kept' }); k._reg().profiles.find((x) => x.id === mine.id).grantUse = B.useOfRows([{ door: 'browser-profile', resource: mine.id, to: [{ kind: 'conversation', key: 'c-1' }], except: [] }]);
  const sees = (key, id, lib = B) => { const f = { browserKey: key, conversationKeys: [NAMES[key]], taskIds: [], exitNo: (x) => k.exitRefuses(x, { browserKey: key, conversationKeys: [NAMES[key]] }) }, v = lib.agentProfileView(k.profile(id), f); return [v.exitVia || null, v.use.you === true, v.use.computer === true, J(v).includes('"mac"')]; };
  const a = [sees(ONE, p.id), sees(TWO, p.id), sees(ONE, mine.id), sees(TWO, mine.id)]; h.held = true; const unread = sees(ONE, p.id); h.held = false;
  ok(same(a, [[VIA, true, false, true], [null, false, true, false], [VIA, true, false, true], [null, false, false, false]]) && same(unread, [null, true, false, false]), 'which computer a profile goes out by is told to whom may go out by it, and to nobody else: not where the computer leaves it out, not where the profile does, and not while it cannot be said', { a, unread });
  const r = sees(TWO, mine.id, cut('src/browser-profiles.js', [['  if (!out.use.you || no) delete out.exitVia;', '  ']], 'told-to-all')); ok(r[3] === true, 'RED (told to all): one that may use neither reads the machine\'s id', r); await ends(k, h);
}

console.log('— ⑥ a save that is refused, a pick that is refused');
{
  const tries = async (mod) => {
    const h = hub([machine('mac', 'MacBook', listed('c-1'))]), k = keeper(h, { mod }), p = k.shop(), was = J(k.profile(p.id)), LOGIN = 'proxy-login:http://other.example.test:3128#u', codes = [];
    for (const b of [{ proxy: 'socks4://h.example.test:1080' }, { exitVia: null, proxy: 'nothing like it' }, { label: 'New name', proxy: 'http://p.example.test:3128', proxyCredential: LOGIN }, { label: 'New name', exitVia: { host: 'mac', reach: 'all' } }, { exitVia: null, sharing: 'nothing like it' }]) codes.push((await code(() => k.updateProfile(p.id, b))).code !== undefined);
    const r = { codes, same: J(k.profile(p.id)) === was, via: k.profile(p.id).exitVia || null }; await ends(k, h); return r;
  };
  const a = await tries(K); ok(same(a.codes, [true, true, true, true, true]) && a.same && same(a.via, VIA), 'five saves, each refused in one of its parts: the profile is as it was, its computer, its name and all', a);
  const b = await tries(cutOf('    const way = waySaved(p, patch, keys), share =', '    if (patch.proxy) delete p.exitVia; const way = waySaved(p, patch, keys), share =', 'moved-first')); ok(b.via === null, 'RED (the computer is taken away before the proxy is judged): the next start goes out by this server', b);
  // a person picks the profile for a conversation: its list names others, and so does the computer's
  const picks = async (mod) => { const h = hub([machine('mac', 'MacBook', listed('c-1'))]), k = keeper(h, { mod }), p = k.shop(), rec = k._reg().profiles.find((x) => x.id === p.id); rec.grantUse = B.useOfRows([{ door: 'browser-profile', resource: p.id, to: [{ kind: 'conversation', key: 'c-9' }], except: [] }]); const was = J(rec.grantUse), n = fake.launches().length, no = await k.takes(p.id, TWO, { by: 'user' }), r = { no: no.code, says: no.says, list: J(rec.grantUse) === was, begun: fake.launches().length - n, asked: (k.exitRefusal(p.id, { browserKey: TWO }) || {}).code, may: k.exitRefusal(p.id, { browserKey: ONE }) }; await ends(k, h, p.id); return r; };
  const c = await picks(K); ok(c.no === 'exit_not_allowed' && c.says.includes('"MacBook"') && c.list && c.begun === 0 && c.asked === 'exit_not_allowed' && c.may === null, 'a pick for one that the computer leaves out: refused by that name, nothing starts, and nobody is written into the profile\'s own list', c);
}

console.log('— ⑦ a time zone that a person set');
{
  const W = await import('../src/lib/browser-way-words.js'), EF = await import('../src/lib/browser-environment-form.js'), m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h), p = k.shop(); m.place = { timezone: 'Europe/Paris', language: 'fr-FR' }; k.setEnvironment(p.id, { environment: { timezone: { mode: 'value', value: 'America/Lima' }, language: { mode: 'auto' } } });
  await k.start(p.id, { why: 'user' }); const row = k.row(p.id), chip = W.viaChip(row, T), auto = EF.autoSaidOf(row); await k.stop(p.id, { why: 'user' }); k.setEnvironment(p.id, { environment: { timezone: { mode: 'auto' }, language: { mode: 'auto' } } }); await k.start(p.id, { why: 'user' }); const its = k.row(p.id), chip2 = W.viaChip(its, T), auto2 = EF.autoSaidOf(its);
  ok(same(row.exitLive.from, { timezone: 'value', language: 'exit' }) && chip.text.endsWith('America/Lima') && chip.title.includes('set by you') && !chip.title.includes('that computer said') && auto.timezone.value === null && !auto.timezone.silent && auto.language.value === 'fr-FR', 'the card says that it is the person\'s own, and «Automatic» in the form does not show it as the computer\'s word', { from: row.exitLive.from, chip, auto });
  ok(chip2.text.endsWith('Europe/Paris') && chip2.title.includes('as that computer said') && auto2.timezone.value === 'Europe/Paris', 'and what the computer said is said as that', { chip2, auto2 });
  await k.stop(p.id, { why: 'user' }); m.place = null; await k.start(p.id, { why: 'user' }); const mute = k.row(p.id), says = (from, language = null) => { const a = EF.autoSaidOf({ exitVia: VIA, exitName: 'MacBook', exitLive: { host: 'mac', timezone: null, language, from: { timezone: 'exit', language: from } } }).language; return [a.value, a.silent === true]; };
  ok(same(mute.exitLive.from, { timezone: 'unsaid', language: 'unsaid' }) && EF.autoSaidOf(mute).timezone.silent === true && same([says('exit', 'fr-FR'), says('unsaid'), says('machine', 'en-US'), says('value', 'de-DE')], [['fr-FR', false], [null, true], [null, false], [null, false]]), 'a computer that says nothing is said to be silent; this server\'s own language, said again to a browser that was told another once, is not that computer\'s word', { from: mute.exitLive.from, m: says('machine', 'en-US') }); await ends(k, h, p.id);
}

console.log('— ⑧ what the browser may open by itself');
{
  // the tailnet's address file would go before the forwarder: the door is told that this profile names its way; this server's own addresses are refused at the forwarder
  const asked = [], tail = { launch: async (o) => { asked.push(o.explicit); return { on: false, why: 'x' }; }, missFor: () => null }, m = machine('mac', 'MacBook'), h = hub([m]), k = keeper(h, { tailnet: tail }), p = k.shop(), q = k.createProfile({ label: 'Plain' }); await k.start(p.id, { why: 'user' }); await k.start(q.id, { why: 'user' });
  const says = (host) => new Promise((yes) => { let got = ''; const c = net.connect(k.port(p.id), '127.0.0.1', () => c.write(`CONNECT ${host}:80 HTTP/1.1\r\nHost: ${host}:80\r\n\r\n`)); c.on('data', (b) => { got += b; }); c.on('close', () => yes(got)); c.on('error', () => yes(got)); setTimeout(() => c.destroy(), 1500).unref(); }), own = [await says('127.0.0.1'), await says('localhost'), await says('[::1]')];
  ok(same(asked, [true, false]) && own.every((s) => /^HTTP\/1\.1 (403|502)/.test(s) && !s.includes('site:')) && m.asked === 0 && k.direct.length === 0, 'the tailnet\'s address file is not offered to it, and this server\'s own addresses are refused, asked of nobody', { asked, own, m: m.asked }); await ends(k, h, p.id, q.id);
  ok(/if \(rec\.proxyRoad && rec\.proxyRoad\.arg && rec\.proxyRoad\.whole\) engineArgs\.push\(ENG\.PROXY_WHOLE_ARG\);/.test(read(KEEPER)), 'a browser that this server starts itself (the attach road) is given the same switch for them');
}

console.log('— ⑨ the roads that lead here');
{
  const S = read('server.js'), M = read('src/server/mounts-plugins-wiring.js'), D = read('src/server/dial-pairing.js'), R = read('src/routes/browser.js'), RT = read('src/routes/browser-trace.js'), P = read('src/server/browser-peer-door.js');
  ok(S.includes('exitProxy.onRejudged = () => { k()?.exitsRejudged?.(); }') && S.includes('hosts.onLinkMoved = exitProxy.onReached = (id) => { k()?.exitMoved?.(id); }') && /event === 'accepted' \|\| event === 'disconnected'[^\n]*hosts\.onLinkMoved\?\.\(h\.id\)/.test(D) && /\n {6}tellEnded: \(list\) => require\('\.\/task-groups-wiring\.js'\)\.tellBrowserEnded\(list,/.test(M) && /\n {6}exits: \(\) => \{[^\n]*\.exitProxy \|\| null;/.test(M),
    'the server hands the keeper the machines\' exits and hears each change of a list, a link and a try; whoever loses such a browser is told');
  const at = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); return i >= 0 && j > i; };
  ok(at(R, 'if (input.exitVia != null && refuseAgentBearer(req, res, EXIT_VIA_IS_USERS)) return;', 'k.createProfile(') && at(RT, "if (patch.exitVia !== undefined && isAgentBearer(req)) return res.status(403)", 'k.updateProfile(') && at(R, "if (p && by === 'user' && typeof k.exitRefusal === 'function')", 'k.setPin(f.browserKey') && at(R, 'const no = k.exitRefusal(named.id, f); if (no && no.code === \'exit_not_allowed\')', 'k.blocked('),
    'an agent\'s token names no computer, neither as it makes a profile nor on one that is there; a pick is judged before it is written, and a claim before it is taken');
  const body = /const admitted = \(k, profileId, link, key\) => (.*?); \};\n/.exec(P), adm = new Function('B', `return (k, profileId, link, key) => ${body[1]}; };`)(B), rec = { id: 'bp-0000000a', label: 'Shop', grantUse: B.useOfRows([{ door: 'browser-profile', resource: 'bp-0000000a', to: [{ kind: 'everyone' }, { kind: 'peer', peer: 'pl-1a2b3c4d', of: 'everyone' }], except: [] }]) };
  const link = (p, out = false) => adm({ profile: () => p, goesOutBy: () => out }, rec.id, 'pl-1a2b3c4d', 'conv-b-0001'); ok(same([link(rec), link({ ...rec, exitVia: VIA }), link(rec, true)], [true, false, false]), 'a linked VibeSpace is shown no profile that goes out by a computer here, nor one whose running browser still does', [link(rec), link({ ...rec, exitVia: VIA }), link(rec, true)]);
  const own = R.slice(R.indexOf("router.get('/api/browser/profiles', (req, res) => {"), R.indexOf("router.get('/api/browser/admits'")), mk = (bearer) => { let door = null; new Function('router', 'refuseHost', 'keeperOr503', 'isAgentBearer', 'pressBearer', 'notThePerson', 'browserFor', 'fail', own)({ get: (_, f) => { door = f; } }, () => false, () => ({ list: () => ({ profiles: [{ id: 'bp-0000000a', exitVia: VIA, exitName: 'MacBook', exitLive: { host: 'mac' } }], browsers: {} }) }), () => bearer, () => null, () => bearer, (_, b) => b, (_, e) => { throw e; }); let out = null; door({ headers: {} }, { json: (x) => { out = x; } }); return Object.keys(out.profiles[0]); };
  const cut1 = R.slice(R.indexOf('function browserFor(req, b) {'), R.indexOf('/** verify r1 (F5): a browser record in an AGENT')), bf = (person, b) => new Function('notThePerson', 'require', `${cut1}; return browserFor;`)(() => !person, () => ({ withoutOtherComputer: (v) => v }))({}, b), ROAD = { origin: 'exit:mac:public', whole: true }, gone = [J(bf(false, { proxyRoad: ROAD })), J(bf(false, { egress: { port: 1, via: VIA }, proxyRoad: ROAD })), J(bf(false, { proxyRoad: { origin: 'http://p.example.test:3128' } })), J(bf(true, { proxyRoad: ROAD }))];
  ok(!gone[0].includes('mac') && !gone[1].includes('mac') && gone[2].includes('p.example.test') && gone[3].includes('exit:mac'), '…nor in the record of a browser, one that was stopped too', gone);
  ok(same([mk(false), mk(true)], [['id', 'exitVia', 'exitName', 'exitLive'], ['id']]), 'on the person\'s own list an agent\'s token reads no computer, on a server that asks nobody to sign in too', [mk(false), mk(true)]);
}
worldEnds();
report();
