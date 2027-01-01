#!/usr/bin/env node
// lane bl-design (row B-6631): A THIRD PARTY'S KEY CARRIES THE PERSON'S NOTE, AND WHICH AGENTS MAY USE IT. In one process: the real provider store over a real vault, the real routes, the real accounts store and the real create with a stub pty (lib/key-world.mjs).
//   ① THE RECORD: a note is one line of 120 characters, an empty one takes it away; the agents are a closed list, `null` until somebody chose; a record from before has neither and nothing of it changes; both live through a restart
//   ② THE DOORS: PATCH keeps both and answers with them, an agent that the key cannot serve is refused and nothing is written; an agent's own token is no person's; the wizard's add takes them; every page hears of it
//   ③ WHERE IT COUNTS: an agent that may not use a key has no row of it in any list a conversation's account is picked from, no pool of it may list it or fall onto it, and a start on it is REFUSED BY NAME, a restart too, with nothing started on another account
//   ④ THE CONVERSATION THAT IS SAVED WITH IT is told what is so, never that the account was removed
// Each with the copy that would lose it (RED).
// Run: node scripts/test-agents-of-a-key.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { keyWorld, serve, require, REPO, KEY } from './lib/key-world.mjs';

const { ok, report } = checker(), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('agents-of-a-key', REPO);
const W = await keyWorld('kfa'), { store, am, MP } = W, open = { preset: 'openrouter', key: KEY, label: 'Router' };
const both = { preset: 'other', key: KEY, baseUrl: 'http://127.0.0.1:9/v1', model: 'coder-1', label: 'Lab', wire: 'openai-responses' };

console.log('① the record');
{
  const p = (await store.add({ preset: 'deepseek', key: KEY })).provider; ok(p.note === null && p.programs === null, 'a new key: no note, and nobody chose its agents', [p.note, p.programs]);
  const long = 'ask  finance\n first · ' + 'x'.repeat(200), a = await store.patch(p.id, { note: long }), b = await store.patch(p.id, { note: '   ' });
  ok(a.ok && a.provider.note.length === 120 && a.provider.note.startsWith('ask finance first · x') && b.ok && b.provider.note === null, 'one line, at most 120 characters; an empty one takes it away', [a.provider && a.provider.note, b.provider && b.provider.note]);
  ok(J(MP.normalizeProvider({ ...p, programs: ['codex', 'claude', 'claude', 'nobody'] }).programs) === J(['claude', 'codex']) && MP.normalizeProvider({ ...p, programs: 'claude' }).programs === null && J(MP.normalizeProvider({ ...p, programs: [] }).programs) === '[]', 'the agents: each once, only those that are known; «none of them» is a choice, and another shape is none');
  await store.patch(p.id, { note: 'monthly limit', programs: ['claude'] }); const again = require(path.join(REPO, 'src/server/provider-store.js')).create({ dataDir: W.DATA, vault: () => W.vault, log: () => { } }).get(p.id);
  ok(again.note === 'monthly limit' && J(again.programs) === J(['claude']) && again.defaultModel === p.defaultModel && again.tail === p.tail, 'both are there again when the hub starts anew, and nothing else of the record moved', again);
  const raw = JSON.parse(fs.readFileSync(path.join(W.DATA, 'providers.json'), 'utf8')), older = { ...raw.providers[0] }; delete older.note; delete older.programs;
  const o = MP.normalizeProvider(older); ok(MP.validateProvider(older).length === 0 && o.note === null && o.programs === null && MP.servesHarness(o, 'claude'), 'a record from before has neither: every agent it fits may use it', o);
  await store.remove(p.id);
}

console.log('② the doors');
const told = [], S = await serve((app) => require(path.join(REPO, 'src/routes/providers.js')).registerProviderRoutes(app, { providers: store, onChange: (c) => { told.push(c); } }));
const lab = (await S.call('POST', '/api/providers', { ...both, note: 'the box under the desk', programs: ['codex'] })).body.provider;
{
  ok(!!lab && lab.note === 'the box under the desk' && J(lab.programs) === J(['codex']), 'the wizard\'s add keeps what was ticked there, and a note', lab);
  const a = await S.call('PATCH', `/api/providers/${lab.id}`, { note: 'mine' }), b = await S.call('PATCH', `/api/providers/${lab.id}`, { programs: [] }), listed = (await S.call('POST', '/api/providers/list')).body.providers.find((p) => p.id === lab.id);
  ok(a.status === 200 && a.body.provider.note === 'mine' && b.status === 200 && J(b.body.provider.programs) === '[]' && listed.note === 'mine' && J(listed.programs) === '[]' && !J(listed).includes(KEY), 'a change of one leaves the other; the list says both, and no key', listed);
  const before = J(store.get(lab.id)), bad = await S.call('PATCH', `/api/providers/${lab.id}`, { programs: ['codex', 'claude'] }), odd = await S.call('PATCH', `/api/providers/${lab.id}`, { programs: 'codex' });
  ok(bad.status === 400 && bad.body.errors[0].code === 'program-unfit' && odd.status === 400 && J(store.get(lab.id)) === before && typeof MP.KEY_ERRORS['program-unfit'] === 'string', 'an agent whose interface this service does not speak is refused, and what is no list: nothing is written', [bad.body, odd.body]);
  const agent = await S.call('PATCH', `/api/providers/${lab.id}`, { note: 'x' }, { Authorization: ['Bearer vsst_', 'made-up'].join('') }); ok(agent.status === 403 && store.get(lab.id).note === 'mine', 'an agent\'s own token writes no note and ticks nothing', agent.body);
  ok(told.filter((c) => c.what === 'patch' && c.id === lab.id).length === 2, 'the pages hear of each change that was made, of no other', told);
  await S.call('PATCH', `/api/providers/${lab.id}`, { programs: null }); ok(store.get(lab.id).programs === null, '`null`: nobody chose any more');
  const Lost = M.load('src/server/provider-store.js', anchored(read('src/server/provider-store.js'), ", ...(c.programs === undefined ? {} : { programs: c.programs })", '', 'a change that forgets the agents'), 'lost'), W2 = await keyWorld('kfa-lost', { Mods: { providers: Lost } }), q = (await W2.store.add(both)).provider, r = await W2.store.patch(q.id, { programs: ['codex'] });
  ok(r.ok === true && r.provider.programs === null, 'RED (the release: the answer was yes and nothing was kept): the tick is lost in silence', r.provider);
}

console.log('③ where it counts');
const ds = (await store.add({ preset: 'deepseek', key: KEY })).provider;   // (it speaks what Claude Code needs, and what Codex does not)
const rowsOf = (list) => list.map((r) => `${r.name}:${r.backend}`).sort();
{
  await store.patch(ds.id, { programs: [] }); await store.patch(lab.id, { programs: ['codex'] }); const l = am.list();
  ok(J(rowsOf(l.providerRows)) === J(['Lab:codex']) && J(l.providersNotFor.map((r) => [r.id, r.backend, r.notFor])) === J([[ds.id, 'claude', true]]) && !l.accounts.some((a) => /^pv-/.test(a.id)), 'the lists every page picks from hold the agents that may; the others stand apart, each by its name', [rowsOf(l.providerRows), l.providersNotFor]);
  const no = await W.start({ accountId: ds.id }), re = await W.start({ accountId: ds.id, resume: true, resumeId: 'conv-made-up-1', ignoreNoConvo: true }), here = await W.start({ backend: 'codex', accountId: lab.id });
  ok(no.spawned.length === 0 && no.err && no.err.code === 'provider-not-for' && /DeepSeek.*Claude/.test(no.err.message) && no.err.i18n.params.key === 'DeepSeek' && !!no.err.i18n.params.program, 'a start on it is refused by its name and by the agent\'s, in words that the page can say in its language', no.err);
  ok(re.spawned.length === 0 && re.err && re.err.code === 'provider-not-for', 'a conversation that ran on it does not start again on it, nor on another account', re.err); ok(here.spawned.length === 1 && here.session._accountId === lab.id, 'the agent that may use a key starts on it', here.err);
  let threw = null; try { am.resolveForSpawn(ds.id, 'claude'); } catch (e) { threw = e; } ok(threw && threw.code === 'provider-not-for', 'the store\'s own road refuses it too: no caller goes round the create', threw && threw.message);
  const m = W.sub('Member'), pool = am.createPool({ name: 'Pool', members: [m] }).id; let refused = null; try { am.updatePool(pool, { fallbackProviders: [ds.id] }); } catch (e) { refused = e; }
  ok(refused && refused.code === 'provider-not-for' && !am.get(pool).fallbackProviders, 'a pool cannot list it as the key it goes on with', refused && refused.message);
  await store.patch(ds.id, { programs: ['claude'] }); am.updatePool(pool, { fallbackProviders: [ds.id] }); const had = am.poolFallbacksOf(pool); await store.patch(ds.id, { programs: [] }); am.providersChanged();
  ok(J(had) === J([ds.id]) && am.poolFallbacksOf(pool).length === 0 && am.fallbackListRowsOf(pool)[0].notFor === true && J(am.get(pool).fallbackProviders) === J([ds.id]), 'one that a pool lists already: the pool no longer falls onto it, and its dialog says why it stands there', am.fallbackListRowsOf(pool));
  const Fits = M.load('src/server/provider-spawn.js', anchored(read('src/server/provider-spawn.js'), "    if (!MP.mayUse(p, backend)) { const no", "    if (false) { const no", 'the road that asks the interface alone'), 'fits'), PSP = require(path.join(REPO, 'src/server/provider-spawn.js'));
  am.setProviderSpawn(Fits.create({ providers: store, dataDir: W.DATA }), () => null); const red = await W.start({ accountId: ds.id }); am.setProviderSpawn(PSP.create({ providers: store, dataDir: W.DATA }), (id, be, model) => PSP.modelFor(store, id, model, be));
  ok(red.spawned.length === 1, 'RED (a road that asks only whether the key could serve): the start goes on the key that was taken from this agent', red.err);
}

console.log('④ the conversation that is saved with it');
{
  const RA = require(path.join(REPO, 'src/resume-account.js')), l = am.list(), verdict = (accounts) => RA.resumeAccountVerdict({ pinned: { account: ds.id, backend: 'claude' }, accounts, defaults: { machineLogin: { loggedIn: true } } });
  const v = verdict([...l.accounts, ...l.providerRows, ...l.providersNotFor]), w = RA.resumeAccountWords(v), ways = v.doors.find((d) => d.kind === 'switch').to.map((c) => c.id);
  ok(v.ok === false && v.why === 'not-for-agent' && v.account.name === 'DeepSeek' && /DeepSeek.*is not for this agent/.test(w.sentence) && w.relogin === 'Open DeepSeek in Manage agents' && !ways.includes(ds.id) && ways.length > 0, 'the bar says what was chosen, leads to the place where it is changed, and offers the accounts that can', [w, ways]);
  const red = verdict([...l.accounts, ...l.providerRows]); ok(red.why === 'missing-account', 'RED (a page without those rows): it would say that the account was removed', red.why);
}
console.log('⑤ a hub that was taken back, and comes again');
{
  // release 467 writes each record anew at its first change (a rename is enough), with the fields it knows: neither of these two is one of them
  const file = path.join(W.DATA, 'providers.json'), said = path.join(W.DATA, 'providers-said.json'), writer = require(path.join(REPO, 'src/store-writer.js')).storeWriter(), PS = require(path.join(REPO, 'src/server/provider-store.js'));
  await store.patch(ds.id, { note: 'ask finance', programs: [] }); await writer.durable(file); await writer.durable(said);
  const older = () => { const v = JSON.parse(fs.readFileSync(file, 'utf8')); v.providers = v.providers.map(({ note, programs, ...r }) => ({ ...r, label: r.id === ds.id ? 'Renamed there' : r.label })); fs.writeFileSync(file, JSON.stringify(v)); }, open = () => PS.create({ dataDir: W.DATA, vault: () => W.vault, log: () => { } }).get(ds.id);
  const was = fs.readFileSync(file, 'utf8'); older(); const back = open(); ok(back.label === 'Renamed there' && back.note === 'ask finance' && J(back.programs) === '[]' && (fs.statSync(said).mode & 0o777) === 0o600, 'what the person said of the key stands in a file of its own as well, and comes back; what was changed there stays changed', back);
  fs.writeFileSync(file, was); await store.patch(ds.id, { note: '', programs: null }); await writer.durable(file); await writer.durable(said); const cleared = open(); ok(cleared.note === null && cleared.programs === null, 'a record that this hub wrote is what counts: a note taken away does not come back', cleared);
  await store.patch(ds.id, { note: 'ask finance', programs: [] }); await writer.durable(file); await writer.durable(said); older(); fs.writeFileSync(said, '{torn'); const lines = [], torn = PS.create({ dataDir: W.DATA, vault: () => W.vault, log: (l) => lines.push(l) }).get(ds.id); ok(torn.note === null && lines.some((l) => /providers-said\.json could not be read/.test(l)), 'a copy that cannot be read gives nothing back, and that is said', lines);
  // …and before the answer both files are asked for: taken back in that moment the key would be open again to an agent that was just taken off it
  { const waits = async (Mod) => { const asked = [], s = Mod.create({ dataDir: W.DATA, vault: () => W.vault, log: () => { }, writer: { dirty() { }, durable: async (f) => { asked.push(path.basename(f)); return true; } } }), one = async (what) => { asked.length = 0; const r = await s.patch(ds.id, what); return [r.ok, ...asked].join(); }; return [await one({ programs: ['claude'] }), await one({ label: 'Another name' })]; }, both = await waits(PS), M9 = mutantCopies('agents-of-a-key-said', REPO), Alone = M9.load('src/server/provider-store.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/provider-store.js'), 'utf8'), 'saidOwed ? W().durable(saidFile).catch(() => false) : true', 'true', 'the list alone'), 'list-alone'), alone = await waits(Alone);
    ok(J(both) === J(['true,providers.json,providers-said.json', 'true,providers.json']) && J(alone) === J(['true,providers.json', 'true,providers.json']), 'a change of what the person said waits for its copy as well, another one for the list alone. RED (the list alone): the answer comes before the copy is there', { both, alone }); }
  fs.rmSync(said); const red = open(); ok(red.note === null && red.programs === null, 'RED (no such file): the note is gone, and the key is open to every agent again', red);
}
await S.close();
report();
