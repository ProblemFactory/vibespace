#!/usr/bin/env node
// test-team-opening — THE PERSON'S LIMITS OF A TEAM, ASKED AT EACH OPENING AND EACH CHANGE (row B-5418, 主开发 r18278 / r18279, lane bl-design; src/team-opening.js).
//   ① which model a name means: a family's word, a full id, an alias whose id is known, two models by one name, a name nobody can place
//   ② all but these, or only these: each list by its own rule, a model nobody can place refused in both, an allow list with nothing in it opens nobody and says so
//   ③ nothing named: a model that is not known has to be named where a list stands; an effort that is bound runs at the bound
//   ④ the effort: the bound, a level the model's own name carries, a program that takes none
//   ⑤ whose account: the settings' own, subscriptions alone, any
//   ⑥ how many, whether the program may be used at all, limits that cannot be read; each refusal says what is allowed
//   ⑧ which of the team's settings said no: its address, a press for the person
//   ⑦ a member that ended: whom only the person brings back; and the codes by which one is not started, each with words for the person
// Run: node scripts/test-team-opening.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const OPENING = 'src/team-opening.js', T = require('../' + OPENING), R = require('../src/team-record.js'), DW = require('../src/delivery-wake.js');
const MK = mutantCopies('team-opening', REPO), without = (anchor, to, name) => MK.load(OPENING, anchored(text(OPENING), anchor, to, name), name);

/** what the menus read of two programs */
const CLAUDE = [{ id: 'opus', resolves: 'claude-opus-5-6' }, { id: 'sonnet' }, { id: 'haiku', resolves: 'claude-haiku-5-5' }, { id: 'claude-opus-5-5' }, { id: 'opusplan' }], CODEX = [{ id: 'gpt-5.6' }, { id: 'gpt-5.6-mini' }];
const limits = (agent, row, more = {}) => R.limitsOf({ agents: { [agent]: row }, ...more });
const code = (M, o) => { const r = M.opening({ rows: o.agent === 'codex' ? CODEX : CLAUDE, ...o }); return r.ok ? 'ok' : r.code; };

// ── ① which model ─────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const at = (m, rows = CLAUDE) => { const p = T.placeOf(m, rows); return p ? `${p.families.join('+') || '-'}${p.one ? ' one' : ''}` : null; };
  ok(same(['opus', 'claude-opus-5-5', 'claude-opus-5-6[1m]', 'sonnet', 'opusplan', 'claude-quill-1', ''].map((m) => at(m)), ['opus one', 'opus one', 'opus one', 'sonnet', 'opus+sonnet', null, null]), '① Claude: an alias whose id is known is that one model, one whose id is not is its family, a name for two is both, and a name nobody knows is nothing', ['opus', 'claude-opus-5-5', 'claude-opus-5-6[1m]', 'sonnet', 'opusplan', 'claude-quill-1', ''].map((m) => at(m)));
  ok(at('gpt-5.6', CODEX) === '- one' && at('gpt-5.6-2026-11-02', CODEX) === null && at('gpt-5.6', null) === null, '① Codex has no families: an id of its own list is a model, another one is nothing, and so is every one while the list was not read');
}

// ── ② the two lists ───────────────────────────────────────────────────────────────────────────────────────────────────
{
  const not = (list, model, agent = 'claude', M = T) => code(M, { limits: limits(agent, { by: 'not', not: list }), agent, model }), only = (list, model, agent = 'claude', M = T) => code(M, { limits: limits(agent, { by: 'only', only: list }), agent, model });
  ok(same(['sonnet', 'opus', 'claude-opus-5-5', 'opusplan', 'claude-quill-1'].map((m) => not(['opus'], m)), ['ok', 'model_left_out', 'model_left_out', 'model_left_out', 'model_not_placed']), '② all but Opus: every name of it is left out, also the one that works on two models, and one that nobody can place');
  ok(same(['claude-opus-5-5', 'opus', 'claude-opus-5-6', 'sonnet'].map((m) => not(['claude-opus-5-5'], m)), ['model_left_out', 'ok', 'ok', 'ok']) && not(['claude-sonnet-5-6'], 'sonnet') === 'model_not_placed', '② all but one model of a family: the others go, and an alias that may be that very one does not');
  ok(same(['opus', 'opusplan', 'sonnet', 'claude-quill-1'].map((m) => only(['opus'], m)), ['ok', 'model_left_out', 'model_left_out', 'model_not_placed']) && only(['opus', 'sonnet'], 'opusplan') === 'ok' && only(['opusplan'], 'opusplan') === 'ok', '② only Opus: a name for two models is not Opus alone; it goes where both are allowed, or where it is named itself', ['opus', 'opusplan', 'sonnet', 'claude-quill-1'].map((m) => only(['opus'], m)));
  const half = without('place.families.every((f) =>', 'place.families.some((f) =>', 'one-of-two-is-enough'); ok(only(['opus'], 'opusplan', 'claude', half) === 'ok', '② red: a copy that asks for one of the two lets the other one work');
  ok(same(['gpt-5.6', 'gpt-5.6-mini', 'gpt-5.6-2026-11-02'].map((m) => not(['gpt-5.6'], m, 'codex')), ['model_left_out', 'ok', 'model_not_placed']) && same(['gpt-5.6', 'gpt-5.6-mini'].map((m) => only(['gpt-5.6'], m, 'codex')), ['ok', 'model_left_out']), '② Codex: by the id alone, and a dated copy of the one left out does not pass for another');
  const none = T.opening({ limits: limits('claude', { by: 'only', only: [] }), agent: 'claude', model: 'opus', rows: CLAUDE }); ok(none.code === 'no_model_allowed' && /has chosen none yet/.test(none.why) && not([], 'claude-quill-1') === 'ok' && not([], null) === 'ok', '② an allow list with nothing in it opens nobody and says so; where nothing is left out every name goes, one that nobody knows too');
  const both = { by: 'only', only: ['sonnet'], not: ['sonnet'] }; ok(code(T, { limits: limits('claude', both), agent: 'claude', model: 'sonnet' }) === 'ok' && code(T, { limits: limits('claude', { ...both, by: 'not' }), agent: 'claude', model: 'sonnet' }) === 'model_left_out', '② the list in force decides, the other one is kept and says nothing');
  const lax = without("return said.every((s) => s === false) ? { ok: true } : no('model_not_placed'", "return true ? { ok: true } : no('model_not_placed'", 'an-unknown-name-goes'); ok(not(['opus'], 'claude-quill-1', 'claude', lax) === 'ok' && not(['gpt-5.6'], 'gpt-5.6-2026-11-02', 'codex', lax) === 'ok', '② red: a copy that lets a name go which nobody can place opens the left-out model by another name');
}

// ── ③ what is not said ────────────────────────────────────────────────────────────────────────────────────────────────
{
  const L = limits('claude', { by: 'not', not: ['opus'] }), r = T.opening({ limits: L, agent: 'claude', model: null, rows: CLAUDE });
  ok(r.code === 'model_not_said' && /name one/.test(r.why) && /all but "opus"/.test(r.why), '③ no model named and none known, with a list in force: it has to be named, and what is allowed is said', r);
  const e = T.opening({ limits: limits('claude', { effort: 'medium' }), agent: 'claude', model: 'opus', takes: ['low', 'medium', 'high', 'max'] }); ok(e.ok && e.effort === 'medium' && e.effortPicked === true, '③ a bound effort that nobody named is named at the bound, and the answer says that it was picked', e);
  const mute = without("return most ? { ok: true, effort: most, picked: true }", "return most ? { ok: true, effort: null }", 'an-effort-left-to-the-program'); ok(mute.opening({ limits: limits('claude', { effort: 'medium' }), agent: 'claude', model: 'opus', takes: ['low', 'medium', 'high'] }).effort === null, '③ red: a copy that says nothing leaves it to the program, whose own level may lie above');
}

// ── ④ the effort ──────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const at = (top, effort, o = {}) => { const r = T.opening({ limits: limits('claude', top ? { effort: top } : {}), agent: 'claude', model: 'opus', effort, ...o }); return r.ok ? r.effort : r.code; };
  ok(same(['low', 'medium', 'high', 'xhigh', 'max', 'ultracode', 'someword'].map((e) => at('high', e)), ['low', 'medium', 'high', 'effort_too_high', 'effort_too_high', 'effort_too_high', 'effort_too_high']) && at('medium', 'high') === 'effort_too_high' && at(null, 'max') === 'max' && at(null, null) === null, '④ up to the bound it goes, a word nobody knows is above it, and without a bound all of them go');
  ok(at('medium', null, { takes: [] }) === null && at('medium', null, { takes: ['high', 'max'] }) === 'effort_too_high' && at('high', null, { takes: ['low', 'medium'] }) === 'medium' && at('high', null) === 'high', '④ a program that takes none has none to bound; where all of its levels lie above, nobody is opened; else the highest under the bound');
  ok(at('medium', null, { fixed: 'high' }) === 'effort_too_high' && at('high', null, { fixed: 'low' }) === null, '④ the level that a model carries in its name is held against the bound');
}

// ── ⑤ whose account ───────────────────────────────────────────────────────────────────────────────────────────────────
{
  const at = (accounts, account) => code(T, { limits: limits('claude', { accounts }), agent: 'claude', model: 'opus', account }), A = [{ named: false, type: 'subscription' }, { named: false, type: 'billed' }, { named: true, type: 'subscription' }, { named: true, type: 'billed' }, { named: true, type: null }], no = 'account_not_allowed';
  ok(same(['default', 'subscription', 'billed'].map((a) => A.map((x) => at(a, x) === 'ok')), [[true, false, false, false, false], [true, false, true, false, false], [true, true, true, true, true]]), '⑤ the settings\' own account where it is a subscription, and no other; subscriptions alone, the settings\' own too only where it is one; any');
  const dark = { named: false, type: null }, why = (account, type) => T.accountFits(account, 'claude', type).why, lax = without("type === 'subscription' ? { ok: true } : no('account_not_allowed', `${type ?", "true ? { ok: true } : no('account_not_allowed', `${type ?", 'the-settings-account-as-it-is');
  ok(at('default', dark) === no && at('subscription', dark) === no && at('billed', dark) === 'ok' && /bills by use, and the person has not allowed/.test(why({ accounts: 'default' }, A[1])) && /is not known here/.test(why({ accounts: 'default' }, dark)) && lax.accountFits({ accounts: 'default' }, 'claude', A[1]).ok, '⑤ one that bills by use is used only once the person said so, the settings\' own as well, and so is one of which nobody can say: each in its words. Red: the settings\' own is taken as it is');
  const P = { type: 'billed', pool: true }; ok(/an account of the pool the settings give for claude bills by use/.test(why({ accounts: 'default' }, P)) && /and an account of the pool the settings give bills by use/.test(why({ accounts: 'subscription' }, P)) && /and an account of that pool bills by use/.test(why({ accounts: 'subscription' }, { ...P, named: true })), '⑤ of a pool it is said that one of its accounts bills, for the others may all be subscriptions');
  const by = why({ accounts: 'default' }, { type: 'beside' }); ok(['default', 'subscription', 'billed'].map((a) => at(a, { named: false, type: 'beside' })).join() === `${no},${no},ok` && /a key or a cloud in the person's own settings of claude/.test(by) && /takes it out there/.test(by) && !/sets another account/.test(by), '⑤ where a key or a cloud in the person\'s own settings pays, that is said, and not that another account would help', by);
  const none = { named: false, type: 'none' }, sent = T.accountFits({ accounts: 'default' }, 'claude', none), astray = without("if (type === 'none') return no(", 'if (false) return no(', 'no-account-is-one-that-bills').accountFits({ accounts: 'default' }, 'claude', none);
  ok(at('default', none) === no && at('subscription', none) === no && at('billed', none) === 'ok' && /the settings give no account for claude/.test(sent.why) && /sets one of the accounts as the default/.test(sent.why) && !/billed by use|bills by use/.test(sent.why) && /bills by use/.test(astray.why), '⑤ the settings give no account and no sign-in is seen: the lead hears that one has to be set, and nobody is sent to allow paid use. Red (told as one that bills)', { sent, astray });
  ok(at('default', A[2]) === no && at('subscription', A[1]) === no && at('subscription', A[4]) === no, '⑤ …refused by one name, and an account of which nobody knows how it bills is no subscription');
}

// ── ⑥ how many, which program ─────────────────────────────────────────────────────────────────────────────────────────
{
  const L = R.limitsOf({ most: 2, agents: { codex: { on: false } } }), full = T.opening({ limits: L, agent: 'claude', model: 'opus', members: 2, rows: CLAUDE });
  ok(full.code === 'team_full' && full.most === 2 && /stopped still counts/.test(full.why) && T.opening({ limits: L, agent: 'claude', model: 'opus', members: 1, rows: CLAUDE }).ok && T.opening({ limits: L, agent: 'claude', model: 'opus', rows: CLAUDE }).ok, '⑥ one more than the most is refused; a change of one that is there asks for no place', full);
  ok(code(T, { limits: L, agent: 'codex', model: 'gpt-5.6' }) === 'agent_off' && code(T, { limits: R.limitsOf('torn'), agent: 'claude', model: 'opus', members: 0 }) === 'team_full' && code(T, { limits: R.limitsOf({ agents: { claude: 7 } }), agent: 'claude', model: 'opus' }) === 'agent_off', '⑥ a program the person switched off, limits that cannot be read, a row that cannot be read: nobody is opened');
  const said = T.limitsSaid(R.limitsOf({ most: 4, agents: { claude: { not: ['opus'], effort: 'high' }, codex: { on: false } } }), ['claude', 'codex', 'another']);
  ok(same(said, ['at most 4 members', 'claude: models all but "opus"; effort at most high; account: the one the settings give, where that is a subscription', 'codex: not allowed', 'another: models all; account: the one the settings give, where that is a subscription']), '⑥ the limits as an agent is told them: one line a program, one without a row too', said);
}
// ── ⑦ a member that ended ─────────────────────────────────────────────────────────────────────────────────────────────
{
  const AT = 1_790_000_000_000, how = (m, o = {}, M = T) => { const v = M.broughtBack(DW.endedHow(m && { stoppedAt: AT, ...m }), o); return v ? v.code : 'may'; }, person = { stopReason: DW.ENDED_REASON, endedBy: { kind: 'person' } }, member = { stopReason: DW.ENDED_REASON, endedBy: { kind: 'agent', name: 'the lead' } }, itself = (code) => ({ stopReason: DW.BY_ITSELF_REASON, byItself: { code } });
  ok(how(member) === 'may' && how({ stopReason: null }) === 'may' && how(itself(1), { mode: 'terminal', code: 1 }) === 'may' && how(itself(0), { mode: 'chat', code: 0 }) === 'may', '⑦ whom somebody of the team ended, whom a restart of the hub ended and whose program fell over may be brought back by the team', [member, { stopReason: null }, itself(1)].map((m) => DW.endedHow({ stoppedAt: AT, ...m })));
  ok(how(person) === 'ended_by_person' && how(null) === 'ended_by_person' && how({ stopReason: null, deadFacts: 'unread' }) === 'ended_by_person' && how({ stopReason: DW.ENDED_REASON }) === 'ended_by_person' && how(itself(0), { mode: 'terminal', code: 0 }) === 'ended_by_person', '⑦ whom the person ended comes back by the person alone, and so does one of which nobody can tell: no record, one that was not read, one that does not say who, a terminal whose program was left without a fault', DW.endedHow({ stoppedAt: AT, ...person }));
  const said = T.broughtBack(DW.endedHow({ stoppedAt: AT, ...person })), unsure = T.broughtBack(null); ok(/^the person ended that member/.test(said.why) && /is not known, so it may have been the person/.test(unsure.why) && [said, unsure].every((x) => /Open another one/.test(x.why)), '⑦ the two are told apart in words, and each says what may be done instead', [said.why, unsure.why]);
  const lax = without("const unknown = !how || how.kind === 'unknown' ||", 'const unknown = !how ||', 'no-record-is-no-reason'); ok(how(null, {}, lax) === 'may', '⑦ red: a copy that takes «no record» for «nobody ended it» brings back whom the person may have ended');
  const { TEAM_SAYS } = require('../src/server/inbox-reopen.js'), ZH = text('src/lib/i18n-zh.js'), JA = text('src/lib/i18n-ja.js'); ok(TEAM_SAYS && same(Object.keys(TEAM_SAYS).sort(), [...T.START_CODES].sort()) && Object.values(TEAM_SAYS).every((w) => ZH.includes(w) && JA.includes(w)), '⑦ each reason why a member is not started has its own words for the person, in all three languages', TEAM_SAYS && Object.keys(TEAM_SAYS));
  ok(T.elsewhere(null, 'a machine') === null && T.elsewhere({ _lineHere: false }, 'a machine') === null && T.elsewhere({ _lineHere: true }, 'a machine').code === 'team_here_only', '⑦ a start that was judged for this machine does not go to another one; every other start may');
}
// ── ⑧ where the person changes it ─────────────────────────────────────────────────────────────────────────────────────
{
  const L = require('../src/internal-link.js'), refused = (c, agent = 'codex') => T.withDoor({ ok: false, code: c, why: 'no' }, 'T-1', agent), doors = Object.keys(T.SETTING_OF).map((c) => refused(c).door);
  ok(refused('team_full').door === 'vibespace://team/T-1:settings.most' && refused('agent_off').door === 'vibespace://team/T-1:settings.codex' && refused('agent_off').why.endsWith(': vibespace://team/T-1:settings.codex') && doors.every((d) => L.linkHits(d, null).length === 1), 'a refusal whose cause is one of the team\'s settings ends with the address of that very one, which is a press for the person', doors);
  const r = { ok: false, code: 'account_unread', why: 'x' }; ok(T.withDoor(r, 'T-1', 'codex') === r && T.withDoor({ ok: true }, 'T-1', 'codex').door === undefined && T.withDoor(refused('team_full'), null, 'x').code === 'team_full', 'one that no setting caused has none');
  const codes = [...text(OPENING).matchAll(/no\((?:place \? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap((m) => [m[1], m[2]]).filter(Boolean), OTHER = ['account_unread', 'ended_by_person', 'beyond' /* what its label lets one have: whoever leads says it, and no setting of the person's (src/team-values.js) */]; ok(codes.length > 6 && codes.every((c) => OTHER.includes(c) || Object.hasOwn(T.SETTING_OF, c)), 'each refusal of these limits is one of the two', codes.filter((c) => !OTHER.includes(c) && !Object.hasOwn(T.SETTING_OF, c)));
}

report();
