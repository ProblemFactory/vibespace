#!/usr/bin/env node
// test-channel-api-describer — A LINE's WORDS THROUGH THE REGISTRY's CONTRACT (主开发 r5730 / r5731, the owner's yes r5735; lane
// bl-proposals): a call's words come from the kind's OWN describer (its declared raw-API row's `describe(call)`, src/channels/
// index.js), else the shared words table (src/api-call-words.js), else its method and path — ONE order (describeCall), the card's
// one road; nothing branches on a kind, never on an adapter's id.
//   ① THE CONTRACT: the raw-API row takes `describe` (a function), and refuses any other value by name
//   ② THE ORDER: a describer's words; one that throws, or answers another shape: the table; a kind with NO describer still reads
//      right — the table's own row, the vendors' generated catalogue (a mail send through a mail account: the mock's second
//      scene), else «call the <vendor> API (<METHOD> <last segment>)»
//   ③ THE REGISTRY: describeApiCall(kind, call) asks the registered kind's describer; an unknown kind reads the table
//   ④ THE CARD: a call carrying the words the hub filed through the contract draws THEM; without, the table — the same road
//   ⑤ RED CONTROLS (patched copies): the describer's step cut (its words lost); the card's filed words cut (ignored)
import { anchored } from './scratch.mjs';   // §113: the first import after node's own
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const W = require(path.join(ROOT, 'src/api-call-words.js'));
const C = require(path.join(ROOT, 'src/channel-api-card.js'));
const CH = require(path.join(ROOT, 'src/channels/index.js'));
const Lark = require(path.join(ROOT, 'src/channels/lark.js'));
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof name !== 'string' || !name) throw new TypeError('ok(condition, name): the name is a string — a swapped call'); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}`); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 600)); } };

const FALLBACK = 'call the {vendor} API ({call})';
const said = { key: 'send the report {name} to {to}', params: { name: 'Q3', to: 'the team' }, text: { en: 'send the report {name} to {to}', zh: '把报告 {name} 发给 {to}', ja: 'レポート {name} を {to} に送信' }, object: { kind: 'doc', id: 'doc-1' } };
const describe = (call) => (call.method === 'POST' && /\/reports$/.test(call.path) ? said : null);
const reportCall = { method: 'POST', host: 'reports.example.org', path: '/v1/reports', query: [], body: '{"name":"Q3"}', bodyBytes: 13, credLabel: 'Reports' };
const mailCall = { method: 'POST', host: 'gmail.googleapis.com', path: '/gmail/v1/users/me/messages/send', query: [], body: '{"raw":"fixture"}', bodyBytes: 3000, credLabel: 'Shared mailbox' };
const oddMail = { method: 'POST', host: 'mail.example.org', path: '/api/v2/send', query: [], body: 'x', bodyBytes: 2048, credLabel: 'Shared mailbox' };

console.log('① the contract');
{
  const reg = CH.createChannelRegistry();
  let fine = true; try { reg.validateApi('k', { ...Lark.api, describe }); } catch { fine = false; }
  let refused = ''; try { reg.validateApi('k', { ...Lark.api, describe: 'words' }); } catch (e) { refused = e.message; }
  ok(fine && /api\.describe must be a function/.test(refused), '① the raw-API row takes `describe` as a function, and refuses any other value by name', refused);
}

console.log('② the order');
{
  const d = W.describeCall({ describe }, reportCall);
  ok(d.row === W.DESCRIBED_ROW && d.key === said.key && d.params.name === 'Q3' && d.text.zh === said.text.zh && d.object.id === 'doc-1', '② the kind\'s own describer: its words, its zh and ja, its object', d);
  const thrower = W.describeCall({ describe: () => { throw new Error('boom'); } }, reportCall), junk = W.describeCall({ describe: () => ({ key: 42 }) }, reportCall);
  ok(thrower.key === FALLBACK && junk.key === FALLBACK, '② a describer that throws, or answers another shape, is the table (here its fallback)', { thrower, junk });
  const mail = W.describeCall(null, mailCall);
  ok(mail.key !== FALLBACK && mail.row !== W.DESCRIBED_ROW && (mail.text || mail.key), '② a kind with NO describer still reads right: a mail send through a mail account reads the vendors\' catalogue', mail);
  const odd = W.describeCall({}, oddMail);
  ok(odd.key === FALLBACK && odd.params.vendor === 'Shared mailbox' && odd.params.call === 'POST send', '② …and with nothing known: «call the Shared mailbox API (POST send)» — its method and last segment, never the raw path', odd);
}

console.log('③ the registry');
{
  const CS = require(path.join(ROOT, 'src/channel-settings.js'));
  const reg = CH.createChannelRegistry({ channelSettings: { ...CS.CHANNEL_SETTINGS, 'lark-described': CS.CHANNEL_SETTINGS.lark } });   // the clone's kind: lark's own declared rows
  let err = null; try { reg.register({ ...Lark, kind: 'lark-described', api: { ...Lark.api, describe } }, { vendor: false }); } catch (e) { err = e.message; }
  const r = err ? null : reg.describeApiCall('lark-described', reportCall);
  ok(!err && r && r.key === said.key, '③ describeApiCall asks the registered kind\'s own describer', err || r);
  ok(reg.describeApiCall('no-such-kind', oddMail).key === FALLBACK, '③ a kind the registry does not hold reads the table');
}

console.log('④ the card');
{
  const base = { id: 'api-000000000001', status: 'pending', cred: 'rep-1', credLabel: 'Reports', conv: 'conv-1', at: Date.UTC(2026, 10, 28), principal: { kind: 'agent', id: 'conv-1', name: 'Report helper' },
    method: 'POST', host: 'reports.example.org', path: '/v1/reports', query: [], headers: {}, body: '{"name":"Q3"}', bodyBytes: 13, digest: 'd'.repeat(64) };
  const filed = C.rowModel({ ...base, words: W.describeCall({ describe }, reportCall) }), bare = C.rowModel(base);
  ok(filed.what.key === said.key && bare.what.key !== said.key, '④ the card draws the words the hub filed through the contract; without them, the table', { filed: filed.what, bare: bare.what });
  ok(C.rowModel({ ...base, words: { ...said, row: 'lark-im-send' } }).what.key !== said.key, '④ only a describer\'s own answer is taken from the record (a table answer is never filed as one)');
}

console.log('⑥ the hub files a describer\'s words with the proposal (never the agent\'s)');
{
  const { landingWriter, scratchDir } = await import('./scratch.mjs');
  const ORCH = require(path.join(ROOT, 'src/server/channel-api.js')), ACL = require(path.join(ROOT, 'src/channel-acl.js'));
  const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] };
  const hub = async (api) => {
    const e = { rows: [] };
    e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
    e.apiGrants = () => e.rows;
    e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
    e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
    e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-D', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
    const o = ORCH.create({ dataDir: scratchDir('api-describer-hub'), engine: e, fetchFn: async () => new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }), broadcast: () => {}, writer: landingWriter(), log: { log() {}, info() {}, warn() {}, error() {} } });
    await o.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }], { by: 'user' });
    return o;
  };
  const filed = await hub({ ...Lark.api, describe: (call) => (call.method === 'POST' ? said : null) });
  const r = await filed.call(A, { cred: 'lark-1', method: 'POST', path: '/open-apis/im/v1/messages', headers: { 'content-type': 'application/json' }, body: Buffer.from('{"receive_id":"oc_1","msg_type":"text"}'), words: { row: 'described', key: 'the agent\'s own words', params: {} } });
  const v = filed.ownerView().proposals.find((p) => p.id === r.proposal.id);
  ok(!!(v && v.words && v.words.row === W.DESCRIBED_ROW && v.words.key === said.key), '⑥ the hub files the kind\'s describer\'s words with the proposal, and the record view carries them — never the agent\'s own «words»', v && v.words);
  const none = await hub(Lark.api);
  const r2 = await none.call(A, { cred: 'lark-1', method: 'POST', path: '/open-apis/im/v1/messages', headers: { 'content-type': 'application/json' }, body: Buffer.from('{"receive_id":"oc_1","msg_type":"text"}') });
  const v2 = none.ownerView().proposals.find((p) => p.id === r2.proposal.id);
  ok(!!(v2 && v2.words === undefined), '⑥ a kind with no describer files no words (the card reads the table at its draw)', v2 && v2.words);
}

console.log('⑤ red controls (patched copies)');
{
  const WSRC = fs.readFileSync(path.join(ROOT, 'src/api-call-words.js'), 'utf8'), CSRC = fs.readFileSync(path.join(ROOT, 'src/channel-api-card.js'), 'utf8'), M = mutantCopies('channel-api-describer', ROOT);
  const NoDescriber = M.load('src/api-call-words.js', anchored(WSRC, "  if (api && typeof api.describe === 'function') {\n    let w = null;", "  if (false) {\n    let w = null;", 'the describer\'s step cut'), 'no-describer');
  ok(NoDescriber.describeCall({ describe }, reportCall).key === FALLBACK, 'RED ② the describer\'s step cut: the kind\'s own words are lost (the table\'s fallback)');
  const NoFiled = M.load('src/channel-api-card.js', anchored(CSRC, "const wordsOfCall = (p) => { const d = p && p.words && p.words.row === W.DESCRIBED_ROW ? W.describedOk(p.words) : null; return d || W.wordsOf(p); };", 'const wordsOfCall = (p) => W.wordsOf(p);', 'the card\'s filed words cut'), 'no-filed');
  const base = { id: 'api-000000000002', status: 'pending', cred: 'rep-1', credLabel: 'Reports', conv: 'conv-1', at: Date.UTC(2026, 10, 28), principal: { kind: 'agent', id: 'conv-1', name: 'Report helper' }, method: 'POST', host: 'reports.example.org', path: '/v1/reports', query: [], headers: {}, body: '{}', bodyBytes: 2, digest: 'd'.repeat(64) };
  ok(NoFiled.rowModel({ ...base, words: W.describeCall({ describe }, reportCall) }).what.key !== said.key, 'RED ④ the card\'s filed words cut: the describer\'s words are ignored on the card');
}

console.log(fail ? `FAILED: ${fail} of ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
