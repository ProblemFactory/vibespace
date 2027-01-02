#!/usr/bin/env node
// THE POOL'S PLACEMENT, SEEN (DOM-free, 2026-09-28): the Members… dialog's rows under
// Manual priority (src/lib/pool-priority-model.js) — place numbers, a member's state in
// WORDS (never a greyed row), a ⋯ menu with only what applies, the #1 row's "Move every
// conversation here now" that is there even when #1 already is the default (addendum 4),
// the Placement switch's seed (nothing moves by the switch itself) and clear — and the
// placement note the title chip / Session Properties print. Rendered in en / zh / ja from
// the real dictionaries. In-process, no DOM, no server.
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhSays, zhClause } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const M = await import('../src/lib/pool-priority-model.js');
const { decidePoolSwitch } = require(path.resolve('src/account-pool-auto.js'));
const zh = (await import('../src/lib/i18n-zh.js')).default;
const ja = (await import('../src/lib/i18n-ja.js')).default;
const mkT = (dict) => (k, p) => { let s = (dict && dict[k]) || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)); return s; };
const tEn = mkT(null), tZh = mkT(zh), tJa = mkT(ja);
const NOW = 1800000000;

console.log('§1 a member\'s state, in words');
{
  const st = (o) => M.memberState({ nowSec: NOW, ...o });
  const spent = { fiveHour: { utilization: 0.99, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.3, resetsAt: NOW + 86400 } };
  const fine = { fiveHour: { utilization: 0.1, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.3, resetsAt: NOW + 86400 } };
  ok(st({ loggedIn: false, usage: fine }).code === 'signed-out', 'not signed in beats every reading');
  ok(st({ loginState: { state: 'expired' }, usage: fine }).code === 'login-expired' && st({ loginState: { state: 'logged-out' } }).code === 'login-expired', 'a dead login says "login expired" (its quota reading is beside the point)');
  ok(st({ loginState: { state: 'oat-only' }, usage: fine }).code === 'login-expired' && st({ loginState: { state: 'oat-only', oatFile: true }, usage: fine }).code === 'usable', 'a token only in accounts.json is "login expired" to the pool; the token IN its folder (lane pool-oat-materialize) is a member like any other');
  const out = st({ usage: spent });
  ok(out.code === 'out' && out.key === 'out of quota until {time}' && out.params.atMs === (NOW + 3600) * 1000, 'a spent member says until WHEN (the pool\'s own hard bars decide "spent")', out);
  ok(st({ usage: fine }).code === 'usable' && st({}).code === 'unknown', 'usable / no reading yet');
  // row B-8764: one whose sign-in the vendor refused, in the words of its own row
  const no = st({ usage: fine, refused: true, serve: { state: 'lapsed' } }), src = (f) => require('node:fs').readFileSync(path.resolve(f), 'utf8');
  ok(no.code === 'signin-refused' && tEn(no.key) === 'its sign-in was refused — sign in again' && tZh(no.key) === '登录被拒绝——请重新登录' && tJa(no.key) !== no.key && st({ refused: true, loginState: { state: 'expired' } }).code === 'login-expired' && st({ usage: fine, refused: false }).code === 'usable', 'a member whose sign-in was refused says so, though its quota would read «usable» (en / zh / ja)', [no, tJa(no.key)]);
  ok(['src/lib/manage-agents.js', 'src/lib/session-lifecycle.js'].every((f) => { const at = [...src(f).matchAll(/emberState\)?\(\{ serve: x\.serve \|\| null, ([\w]+): /g)]; return at.length === 1 && at[0][1] === 'refused'; }), '…and both places that draw a member hand it what the account\'s row holds');
  ok(tZh(out.key, { time: '周二 14:00' }) === '额度用完，周二 14:00 恢复' && tJa(out.key, { time: 'X' }) === 'X まで上限到達', 'zh / ja words', [tZh(out.key, { time: '周二 14:00' }), tJa(out.key, { time: 'X' })]);
}

console.log('§1b a MEMBER-BOUND pool\'s member (B-4373 unit C, 主开发 r7362)');
{
  // its readings are per model group (the roster draws them): «Members & placement…» says signed in or not, never one quota verdict
  const spent = { fiveHour: { utilization: 0.99, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.3, resetsAt: NOW + 86400 } };
  const b = (o) => M.boundMemberState({ nowSec: NOW, ...o });
  ok(b({ usage: spent }).code === 'signed-in' && b({}).code === 'signed-in' && tEn(b({}).key) === 'logged in' && tZh(b({}).key) === '已登录' && tJa(b({}).key) === 'ログイン済み',
    'a signed-in member says «logged in» (en / zh / ja) — never «no reading yet», never a Claude-shaped quota verdict', [b({ usage: spent }), b({})]);
  ok(b({ loggedIn: false }).code === 'signed-out' && b({ loginState: { state: 'expired' } }).code === 'login-expired' && b({ serve: { state: 'lapsed' } }).code === 'lapsed',
    '…a signed-out, expired or lapsed member says so, as any pool\'s member does');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MCb = mutantCopies('bound-member-state', path.resolve('.'));
  const SRCb = require('node:fs').readFileSync(path.resolve('src/lib/pool-priority-model.js'), 'utf8');
  const RED = await import(MCb.write('src/lib/pool-priority-model.js', editAnchor(SRCb, '  const s = memberState({ ...o, usage: null });\n', '  const s = memberState(o);\n', 'src/lib/pool-priority-model.js'), 'bound-verdict'));
  ok(RED.boundMemberState({ nowSec: NOW, usage: spent }).code === 'out', 'RED: the state with the Claude-shaped verdict kept says «out of quota» for a member-bound pool\'s member ⇒ the leg above is red');
}

console.log('§2 the order: seed, moves, rows');
{
  const members = [{ id: 'm', name: 'Martin Max' }, { id: 'u', name: 'UCI Max' }, { id: 'f', name: 'Fish Max', email: 'f@example.test' }];
  const seed = M.seedPriority({ current: 'u', memberIds: ['m', 'u', 'f'] });
  ok(JSON.stringify(seed) === '["u","m","f"]', 'turning Manual priority ON seeds the member the pool SITS ON at the top, then the list order', seed);
  // "nothing moves by the switch itself": the seeded order with the pool on its #1 is not a return
  const caches = { m: { fiveHour: { utilization: 0.1, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.2, resetsAt: NOW + 2 * 86400 } }, u: { fiveHour: { utilization: 0.1, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.3, resetsAt: NOW + 5 * 86400 } }, f: { fiveHour: { utilization: 0.1, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.4, resetsAt: NOW + 3 * 86400 } } };
  const d = decidePoolSwitch({ currentId: 'u', members, readCache: (id) => caches[id], nowSec: NOW, proactive: true, hot: true, explain: true, priority: seed });
  ok(d.to === null, '…and the pool\'s verdict on the seeded order moves NOTHING (automatic EDF would have left UCI for Martin)', d);
  ok(decidePoolSwitch({ currentId: 'u', members, readCache: (id) => caches[id], nowSec: NOW, proactive: true, hot: true, explain: true }).to === 'm', 'control: automatic on the same caches does move (so the seed is what keeps it put)');
  ok(JSON.stringify(M.movePriority(seed, 'f', 'top')) === '["f","u","m"]' && JSON.stringify(M.movePriority(seed, 'm', 'up')) === '["m","u","f"]' && JSON.stringify(M.movePriority(seed, 'm', 'down')) === '["u","f","m"]', 'Move to top / up / down');
  ok(JSON.stringify(M.movePriority(seed, 'u', 'up')) === JSON.stringify(seed) && JSON.stringify(M.movePriority(seed, 'f', 'down')) === JSON.stringify(seed) && JSON.stringify(M.movePriority(seed, 'x', 'top')) === JSON.stringify(seed), 'a move off the end (or of a stranger) is a no-op');
  const stateOf = (id) => (id === 'm' ? { code: 'out', key: 'out of quota until {time}', params: { atMs: (NOW + 3600) * 1000 } } : { code: 'usable', key: 'usable', params: {} });
  const rows = M.priorityRows({ members, checked: ['m', 'u'], order: ['u', 'm'], mode: 'priority', current: 'u', stateOf });
  ok(rows.map((r) => r.id + ':' + (r.place || '-')).join(',') === 'u:1,m:2,f:-', 'rows: the order first (#1, #2), an unchecked member after without a place', rows.map((r) => r.id + ':' + r.place));
  ok(verdictOf(rows.every((r) => r.actions.every((a) => !('disabled' in a)))), 'no action is ever DISABLED (a greyed control is refused by the house rules)');
  ok(JSON.stringify(rows[0].actions.map((a) => a.act)) === '["down","gather","pin-all"]' && JSON.stringify(rows[1].actions.map((a) => a.act)) === '["top","up","pin-all"]' && rows[2].actions.length === 0, 'only what applies: #1 has no Move up/top (absent), the last no Move down; a member of the pool has the one press (B-2083 unit B), one outside it none', rows.map((r) => r.actions.map((a) => a.act)));
  ok(gateOf(rows[0].isDefault) && verdictOf(rows[0].actions.some((a) => a.act === 'gather')), 'addendum 4: "Move every conversation here now" is on #1 EVEN WHEN #1 already is the default — never unreachable');
  ok(rows.find((r) => r.id === 'm').state.code === 'out' && verdictOf(rows.find((r) => r.id === 'm').checked), 'an exhausted member is a normal, checked row that SAYS it is out of quota');
  const w = M.rowWords(rows[0], tEn);
  ok(w.place === '#1' && w.name === 'UCI Max' && w.state === 'usable' && w.note === 'new conversations start here', 'row words (en)', w);
  const wz = M.rowWords(rows[1], tZh, { fmtTime: () => '周二 14:00' });
  ok(wz.place === '#2' && wz.state === '额度用完，周二 14:00 恢复', 'row words (zh)', wz);
  const wj = M.rowWords(rows[0], tJa);
  ok(wj.state === '利用可' && wj.note === '新しい会話はここで始まります', 'row words (ja)', wj);
  const auto = M.priorityRows({ members, checked: null, order: ['u'], mode: 'automatic', current: 'u', stateOf });
  ok(gateOf(auto.every((r) => r.place === null && JSON.stringify(r.actions.map((a) => a.act)) === '["pin-all"]')) && auto.map((r) => r.id).join() === 'm,u,f', 'Automatic: no places, no order menu — the list order (turning Manual priority OFF clears the list); the row\'s action place holds only the one press (B-2083 unit B)');
  ok(M.placementWords('priority', tZh) === '分配方式：手动优先级' && M.placementWords('automatic', tEn) === 'Placement: Automatic', 'the placement caption');
}

console.log('B-2083 unit B — THE MEMBER ROW\'s ONE PRESS «Move every conversation of this pool here now»: its place, its clear, its plain words');
{
  const members = [{ id: 'm', name: 'Member M' }, { id: 'u', name: 'Member U' }];   // this section's own rows (the §2 block's are out of its scope)
  const stateOf = () => ({ code: 'usable', key: 'usable', params: {} });
  const pinned = { m: 3 };
  const rows = M.priorityRows({ members, checked: null, order: [], mode: 'automatic', current: 'u', stateOf, pinnedHere: (id) => pinned[id] || 0 });
  const m = rows.find((r) => r.id === 'm'), u = rows.find((r) => r.id === 'u');
  ok(JSON.stringify(m.actions.map((a) => a.act)) === '["pin-all","pin-clear"]' && m.actions[1].params.n === 3 && JSON.stringify(u.actions.map((a) => a.act)) === '["pin-all"]',
    '«Back to automatic» only on the row a conversation is pinned to, with how many', rows.map((r) => [r.id, r.actions.map((a) => a.act)]));
  ok(tEn(m.actions[1].key, m.actions[1].params) === 'Back to automatic (3 pinned here)' && tZh(m.actions[1].key, m.actions[1].params) === '恢复自动（3 个固定在这里）' && tEn(m.actions[0].key) === 'Move every conversation of this pool here now' && tZh(m.actions[0].key) === '把这个池的所有对话立刻移到这里',
    'the press and its clear in en and zh');
  const plan = { ok: true, now: 2, restart: 1, waits: { 'pin-exhausted': 1, 'pin-login-dead': 1 }, here: 1, provider: 1, remote: 0, elsewhere: 2, refused: {} };
  const c = M.pinAllConfirmWords(plan, tEn, { poolName: 'Team', memberName: 'Member U' });
  ok(c.ask === true && c.title === 'Move every conversation of “Team” to “Member U”?' && c.confirmText === 'Move them' && gateOf(c.message.endsWith('From then on they stay with it; another account steps in only while it is used up.')) && gateOf(c.message.includes('2 move there now.')) && gateOf(c.message.includes('1 move at their next restart')) && gateOf(c.message.includes('1 wait until it can serve them: out of quota.')) && gateOf(c.message.includes('1 wait until it can serve them: cannot sign in.'))
    && gateOf(c.message.includes('2 of them were pinned to another member')) && gateOf(c.message.includes('1 already pinned here.')) && gateOf(c.message.includes('1 stay: they run on another provider')) && !/pin-|_unread|code/.test(c.message),
    'THE CONFIRM SAYS FIRST, in plain words: now · at the next restart · waiting and why · pinned elsewhere (the clear will not bring it back) · here · stays — no verdict code name', c);
  const cz = M.pinAllConfirmWords(plan, tZh, { poolName: 'Team', memberName: 'Member U' });
  ok(cz.title === zhSays('Move every conversation of “{pool}” to “{name}”?', { pool: 'Team', name: 'Member U' }) && gateOf(cz.message.endsWith('以后也一直用它，用完了才临时换别的。')) && gateOf(cz.message.includes('2 个现在就移过去。')) && gateOf(cz.message.includes('个等到它能服务时再移')) && verdictOf(cz.message.includes(zhClause('{n} of them were pinned to another member — «Back to automatic» will not bring that pin back.', 1))), 'the confirm in zh (every part a dictionary row)', cz);
  const none = M.pinAllConfirmWords({ ok: true, now: 0, restart: 0, waits: {}, here: 2, provider: 0, remote: 1, elsewhere: 0 }, tEn, { poolName: 'Team', memberName: 'Member U' });
  ok(none.ask === false && verdictOf(/^No conversation of “Team” to move to “Member U”\. 2 already pinned here\. 1 stay: they run on another machine\.$/.test(none.text)), 'nothing to pin: no confirm, the sentence says why', none);
  const done = M.pinAllWords({ ok: true, now: 3, restart: 0, waits: { 'pin-recovering': 1 }, here: 0, provider: 0, remote: 0, elsewhere: 1, refused: { pin_not_saved: 1 } }, tEn, { poolName: 'Team', memberName: 'Member U' });
  ok(done.type === 'error' && gateOf(done.text.startsWith('4 conversation(s) of “Team” pinned to Member U.')) && gateOf(done.text.includes('1 wait until it can serve them: its quota is not back yet.')) && gateOf(done.text.includes('1 could not be pinned: its record could not be saved — try again.')) && !/pin_not_saved/.test(done.text),
    'the answer in the same plain counts; one that could not be pinned is said with its plain why, never its code (r5294 should)', done);
  ok(M.pinAllWords({ ok: true, now: 6, restart: 0, waits: {}, elsewhere: 0, refused: {} }, tEn, { poolName: 'Team', memberName: 'Member U' }).text === '6 conversation(s) of “Team” moved to “Member U”.'
    && M.pinAllWords({ ok: true, now: 6, refused: {} }, tZh, { poolName: 'Team', memberName: 'Member U' }).text === zhSays('{n} conversation(s) of “{pool}” moved to “{name}”.', { pool: 'Team', n: 6, name: 'Member U' }), 'every one of them is there: one sentence, in the word of the menu (en, zh)');
  ok(M.pinClearWords({ ok: true, cleared: 3, refused: {} }, tEn, { poolName: 'Team', memberName: 'Member U' }).text === '3 conversation(s) of “Team” are placed automatically again.'
    && M.pinClearWords({ ok: true, cleared: 0, refused: {} }, tZh, { poolName: 'Team', memberName: 'Member U' }).text === zhSays('No conversation of “{pool}” was pinned to {name}.', { pool: 'Team', name: 'Member U' }), 'the clear\'s answer (en, zh)');

  // r5294 MUST 1 — THE MONEY, ONE PLAIN SENTENCE BEFORE THE ACT: the plan's `pays` (the target's paying facts) said first, in en / zh / ja
  const P0 = { ok: true, now: 44, restart: 0, waits: {}, here: 0, provider: 0, remote: 0, unread: 0, elsewhere: 0, refused: {} };
  const SAY = {
    overage: ['Member U is billing paid overage now — these conversations will be billed there.', 'Member U 现在正在按量计费超额用量——这些对话将在那里计费。', 'Member U は現在、有料の超過利用で課金中です — これらの会話はそこで課金されます。'],
    credits: ['Member U can bill usage credits past its quota — these conversations will be billed there once its quota is spent.', 'Member U 超出额度后会用额外用量（usage credits）按量计费——额度用完后，这些对话将在那里计费。', 'Member U はクォータを超えると追加利用(usage credits)で従量課金されます — クォータを使い切ると、これらの会話はそこで課金されます。'],
    unknown: ['It is not known yet whether Member U bills past its quota — these conversations may be billed there.', '还不知道 Member U 超出额度后是否计费——这些对话可能会在那里计费。', 'Member U がクォータを超えて課金されるかはまだ分かりません — これらの会話はそこで課金される可能性があります。'],
  };
  const sayOf = (mod, pays, t) => mod.pinAllConfirmWords({ ...P0, pays }, t, { poolName: 'Team', memberName: 'Member U' }).message;
  for (const [pays, [en, zhs, jas]] of Object.entries(SAY)) {
    ok(gateOf(sayOf(M, pays, tEn).startsWith(en + ' 44 move there now.')) && gateOf(sayOf(M, pays, tZh).startsWith(zhs)) && verdictOf(sayOf(M, pays, tJa).startsWith(jas)),
      `«${pays}»: the confirm says the money FIRST, in one plain sentence, in en / zh / ja — then the counts`, [sayOf(M, pays, tEn), sayOf(M, pays, tZh), sayOf(M, pays, tJa)]);
  }
  ok(sayOf(M, null, tEn) === '44 move there now. From then on they stay with it; another account steps in only while it is used up.', 'a member that bills nothing past its quota: no money sentence', sayOf(M, null, tEn));
  ok(verdictOf(M.pinAllConfirmWords({ ...P0, now: 1, unread: 2 }, tEn, { poolName: 'Team', memberName: 'Member U' }).message.includes('2 stay: their member could not be read — pin each by itself.')), 'a conversation whose member cannot be read is said apart (r5294 should)');
  const endedSaid = M.pinAllWords({ ok: true, now: 4, restart: 0, waits: {}, ended: 1, refused: {} }, tEn, { poolName: 'Team', memberName: 'Member U' });
  ok(endedSaid.type === undefined && gateOf(endedSaid.text.includes('1 ended or left the pool meanwhile — nothing was changed for them.')) && !/try again/.test(endedSaid.text)
    && verdictOf(M.pinClearWords({ ok: true, cleared: 2, ended: 1, refused: {} }, tZh, { poolName: 'Team', memberName: 'Member U' }).text.includes('1 个在此期间已结束或离开了这个池——没有对它们做任何更改。')),
    'a conversation that ended (or left the pool) while the press ran is said apart — no «try again», not an error (r5333 should)', endedSaid);
  // r5539: A NOTICE IN THIS DEVICE's WORDS, and THE PAGE's OWN PRESS said by its reply alone (src/lib/notice-words.js)
  {
    const NW = await import('../src/lib/notice-words.js');
    const fs2 = require('node:fs');
    const frame = { type: 'server-notice', key: 'pool-pin-all-pamark1', text: 'Pool "Team": 5 conversation(s) pinned to Member B by one press. 5 move there now.', level: 1,
      i18n: { key: 'Pool "{pool}": {n} conversation(s) pinned to {member} by one press.', params: { pool: 'Team', n: 6, member: 'Member B' },
        then: [{ key: '{n} move there now.', params: { n: 5 } }, { key: '{n} wait until it can serve them: {why}.', params: { n: 1, why: { key: 'out of quota' } } }] } };
    ok(NW.noticeWords(frame, tEn) === 'Pool "Team": 6 conversation(s) pinned to Member B by one press. 5 move there now. 1 wait until it can serve them: out of quota.'
      && NW.noticeWords(frame, tZh) === `${zhSays('Pool "{pool}": {n} conversation(s) pinned to {member} by one press.', { pool: 'Team', n: 6, member: 'Member B' })}${zhSays('{n} move there now.', { n: 5 })}${zhSays('{n} wait until it can serve them: {why}.', { n: 1, why: '额度用完' })}`,   // r8329: no space after 。
      'the pool press\'s notice in the page\'s words: the head, then ONLY its parts (a list of `then` sentences, a why said as words) — en, zh', [NW.noticeWords(frame, tEn), NW.noticeWords(frame, tZh)]);
    ok(NW.noticeWords({ text: 'plain English', i18n: null }, tZh) === 'plain English' && NW.noticeWords({ text: 'x', i18n: { key: 'it was refused', then: { key: 'Move them' } } }, tEn) === 'it was refused Move them',
      'a notice with no key says its English; a single `then` object (the older form) is still one sentence after the head');
    ok(NW.markOwnNotice('pool-pin-all-pamark1') === true && NW.takeOwnNotice('pool-pin-all-pamark1') === true && NW.takeOwnNotice('pool-pin-all-pamark1') === false && NW.takeOwnNotice('pool-pin-all-other') === false,
      'THE PRESS\'s OWN MARK: marked before the press, taken ONCE when its notice arrives (that page says the press by its reply); another key is never taken');
    for (let i = 0; i < 70; i++) NW.markOwnNotice('k' + i);
    ok(NW.takeOwnNotice('k0') === false && NW.takeOwnNotice('k69') === true && verdictOf(/^pa[a-z0-9]{8,}$/.test(NW.newPressMark('pa'))), 'at most 64 marks are kept (the oldest goes); a fresh mark is letters and digits after its prefix');
    const APP = fs2.readFileSync(path.resolve('src/lib/app.js'), 'utf8'), MAS = fs2.readFileSync(path.resolve('src/lib/manage-agents.js'), 'utf8');
    ok(gateOf(APP.includes("if (!takeOwnNotice(msg.key)) showToast(noticeWords(msg, t, { when: (ms, form) => when(ms, form === 'iso' ? { full: true } : undefined), dur: (ms) => durationMark(ms) }), { type: msg.level >= 2 ? 'error' : undefined });")) && !APP.includes('const said = (ps) =>'),   // stale-pins: kept — an ABSENCE check: the old inline words left app.js for notice-words.js
      'the hub page\'s one notice door words every notice through noticeWords and skips the notice of its own press (its mark taken)');
    const pa = MAS.indexOf("const press = newPressMark('pa'); markOwnNotice('pool-pin-all-' + press);"), pf = MAS.indexOf("body: JSON.stringify({ memberId, press })");
    const ca = MAS.indexOf("const press = newPressMark('pc'); markOwnNotice('pool-pin-clear-' + press);"), cf = MAS.indexOf("body: JSON.stringify({ memberId, clear: true, press })");
    ok(pa > 0 && pf > pa && ca > 0 && cf > ca, 'the press and «Back to automatic» mark their notice BEFORE they are sent (a notice can arrive before the reply)', { pa, pf, ca, cf });
    // the engine's plain whys are the page's own (one table in two files, the same keys)
    const ENG = fs2.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8'), MOD = fs2.readFileSync(path.resolve('src/lib/pool-priority-model.js'), 'utf8');
    const eng = Object.fromEntries([...ENG.slice(ENG.indexOf('const PIN_WAIT_WHY_KEYS = {'), ENG.indexOf('const pinWaitWhyKey')).matchAll(/'(pin-[a-z-]+)': i18nKey\('([^']+)'\)/g)].map((m) => [m[1], m[2]]));
    const mod = Object.fromEntries([...MOD.slice(MOD.indexOf('const pinWaitWhy = '), MOD.indexOf('const pinCountParts')).matchAll(/why === '(pin-[a-z-]+)' \? t\(i18nKey\('([^']+)'\)\)/g)].map((m) => [m[1], m[2]]));
    ok(Object.keys(eng).length === 6 && JSON.stringify(eng) === JSON.stringify(mod), 'the notice\'s plain whys (the engine) and the reply\'s (the page) are ONE table: the same six keys and words', { eng, mod });
    { const said = M.pinAllWords({ ok: true, now: 1, moving: 2 }, tEn, { poolName: 'P', memberName: 'A' }).text, key = '{n} are still on their way there.', part = ENG.includes(`moving: i18nKey('${key}')`);
      ok(/^3 conversation/.test(said) && said.includes('1 move there now. 2 are still on their way there.') && part && M.pinAllWords({ ok: true, moving: 2 }, tZh, { poolName: 'P', memberName: 'A' }).text.includes('2 个还在切换途中。'), 'the ones the press saw no landing of are counted among the pinned, with a sentence of their own (B-f8f8), the same in the notice and the reply', { said, part }); }
  }
  ok(M.pinAllWords({ ok: false, code: 'press_running', error: 'x' }, tEn).text === 'A press on this pool is still running — its answer comes when every conversation is done.'
    && M.pinClearWords({ ok: false, code: 'press_running', error: 'x' }, tZh).text === '这个池的一次操作仍在进行——所有对话处理完后会给出结果。', 'a second press while one runs: refused in the page\'s words (en, zh)');
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MCp = mutantCopies('pin-all-words', path.resolve('.'));
    const SRCm = require('node:fs').readFileSync(path.resolve('src/lib/pool-priority-model.js'), 'utf8');
    const RED = await import(MCp.write('src/lib/pool-priority-model.js', editAnchor(SRCm, '  const money = pinPaysWords(p.pays, t, memberName);   // FIRST: what it may cost is said before the counts\n', '  const money = null;\n', 'src/lib/pool-priority-model.js'), 'money-silent', { esm: true }));
    ok(sayOf(RED, 'credits', tEn) === '44 move there now. From then on they stay with it; another account steps in only while it is used up.', 'RED: a confirm with the money sentence cut reads «44 move there now.» alone onto a member that bills', sayOf(RED, 'credits', tEn));
  }
}

console.log('§3 the chip / Session Properties note');
{
  ok(M.placementNote({ source: 'pooled', placement: 'priority', priorityRank: 1 }, tEn) === 'priority #1', '"priority #1"');
  ok(M.placementNote({ source: 'pooled', placement: 'priority', priorityRank: null }, tEn) === 'outside the priority order', 'a conversation on a member outside the order says so');
  ok(M.placementNote({ source: 'pooled', placement: 'automatic' }, tZh) === '自动', '"automatic" (zh)');
  ok(M.placementNote({ source: 'pooled', placement: 'priority', priorityRank: 1, pinned: true }, tEn) === 'pinned', 'a pin outranks the order in the words too');
  ok(M.placementNote({ source: 'subscription' }, tEn) === '' && M.placementNote(null, tEn) === '', 'a non-pool chip says nothing');
  // verify r1 (identity, words): the note stands beside the member the conversation RUNS ON — "pinned" alone is true
  // only when that member is the pin (it read "全部 → UCI Max (pinned)" for a conversation pinned to Fish Max)
  const onPin = { source: 'pooled', name: '全部', poolTarget: 'Fish Max', poolTargetId: 'f', placement: 'pinned', pinned: 'Fish Max', pinnedId: 'f' };
  const offPin = { ...onPin, poolTarget: 'UCI Max', poolTargetId: 'u' };
  ok(M.placementNote(onPin, tEn) === 'pinned', 'on its pin: "pinned"');
  ok(M.placementNote(offPin, tEn) === 'pinned to Fish Max, running here for now', 'the pin cannot serve (or applies at the next restart) and it runs elsewhere: the note NAMES the pin — never "pinned" beside another member', M.placementNote(offPin, tEn));
  ok(M.placementNote(offPin, tZh) === '固定到 Fish Max，目前先在这里运行' && M.placementNote(offPin, tJa) === 'Fish Max に固定、今はここで実行中', '…zh / ja', [M.placementNote(offPin, tZh), M.placementNote(offPin, tJa)]);
  ok(M.placementNote({ source: 'pooled', pinned: 'Cx B', pinnedId: 'B', poolTarget: 'Cx A', poolTargetId: 'A', placement: 'pinned' }, tEn) === 'pinned to Cx B, running here for now', 'a process that HOLDS its member (codex: the pin applies at the next restart) says the same');
}

console.log('§4 the billing switcher\'s pool SUBMENU (the pin) — addendum 3: the chip and the menu name ONE member');
{
  const pool = { id: 'p', name: '全部', current: 'u', currentName: 'UCI Max', memberOptions: [{ id: 'm', name: 'Martin Max' }, { id: 'u', name: 'UCI Max' }, { id: 'f', name: 'Fish Max' }] };
  // the owner's screenshot: the chip said "全部 → Martin Max" (the conversation's OWN link), the menu said "→ UCI Max" (the default)
  const auth = { source: 'pooled', name: '全部', poolTarget: 'Martin Max', poolTargetId: 'm', placement: 'automatic', poolDefault: 'UCI Max' };
  const spent = { code: 'out', key: 'out of quota until {time}', params: { atMs: (NOW + 3600) * 1000 } };
  const stateOf = (id) => (id === 'f' ? spent : { code: 'usable', key: 'usable', params: {} });
  const m = M.poolSubmenuModel({ pool, auth, pinId: null, live: true, applies: 'now', stateOf });
  ok(m.parent.member === auth.poolTarget && m.parent.memberId === 'm', 'the pool row names THIS conversation\'s member — the same fact the chip prints (Martin Max), never the default (UCI Max)', m.parent);
  ok(gateOf(m.parent.title) && m.parent.title.params.member === 'Martin Max' && m.parent.title.params.default === 'UCI Max' && tEn(m.parent.title.key, m.parent.title.params) === 'This conversation runs on Martin Max; new conversations start on UCI Max.', 'the default is named SEPARATELY, in words, in one sentence (the tooltip)', tEn(m.parent.title.key, m.parent.title.params));
  ok(tZh(m.parent.title.key, m.parent.title.params) === '这个对话在用 Martin Max；新对话从 UCI Max 开始。', '…in zh too');
  const same = M.poolSubmenuModel({ pool, auth: { ...auth, poolTarget: 'UCI Max', poolTargetId: 'u' }, stateOf });
  ok(tEn(same.parent.title.key, same.parent.title.params) === 'This conversation runs on UCI Max.', 'when the conversation IS on the default, one clause says it');
  ok(m.rows[0].act === 'auto' && m.rows[0].checked === true && M.submenuNoteWords(m.rows[0], tZh) === '新对话默认: UCI Max', 'first row: Automatic, ✓ when nothing is pinned, its hint names the default ("新对话默认: UCI Max")', M.submenuNoteWords(m.rows[0], tZh));
  const rowOf = (mm, id) => mm.rows.find((r) => r.id === id);
  ok(gateOf(rowOf(m, 'm').checked) && !rowOf(m, 'u').checked && !rowOf(m, 'f').checked, 'the ✓ inside the submenu sits on the conversation\'s member (Martin), not the default');
  ok(verdictOf(m.rows.every((r) => !('disabled' in r))), 'no row is disabled');
  ok(M.submenuNoteWords(rowOf(m, 'f'), tEn, { fmtTime: () => 'Tue 14:00' }) === 'out of quota until Tue 14:00 · pins now, switches when it can', 'an exhausted member is offered, in words: "out of quota … · pins now, switches when it can"', M.submenuNoteWords(rowOf(m, 'f'), tEn, { fmtTime: () => 'Tue 14:00' }));
  const p = M.poolSubmenuModel({ pool, auth: { ...auth, pinned: 'Fish Max', pinnedId: 'f' }, pinId: 'f', live: true, applies: 'now', stateOf });
  ok(!p.rows[0].checked && gateOf(rowOf(p, 'f').pinned) && verdictOf(/^pinned · out of quota until/.test(M.submenuNoteWords(rowOf(p, 'f'), tEn))), 'pinned: Automatic loses its ✓, the pinned member says "pinned" in words (and still its state)', M.submenuNoteWords(rowOf(p, 'f'), tEn));
  ok(verdictOf(rowOf(p, 'm').checked), '…while the ✓ stays on where it RUNS (the pin waits for Fish)');
  const cold = M.poolSubmenuModel({ pool, auth, pinId: null, live: true, applies: 'restart', stateOf });
  ok(M.submenuNoteWords(rowOf(cold, 'u'), tEn) === 'applies at the next restart' && M.submenuNoteWords(rowOf(cold, 'm'), tEn) === '', 'a pool that cannot re-point a running conversation says "applies at the next restart" on the rows that would move it', M.submenuNoteWords(rowOf(cold, 'u'), tEn));
  const stopped = M.poolSubmenuModel({ pool, auth: null, pinId: null, live: false, stateOf });
  ok(M.submenuNoteWords(rowOf(stopped, 'u'), tJa) === '会話を再開したときに適用' && stopped.parent.member === null, 'a stopped conversation: "applies when it resumes" (ja), no member claimed');
  const gone = M.poolSubmenuModel({ pool, auth, pinId: 'x-removed', live: true, stateOf: () => null });
  ok(gateOf(rowOf(gone, 'x-removed')) && verdictOf(rowOf(gone, 'x-removed').pinned), 'a pinned member the pool no longer offers still shows (so it can be un-pinned)');
  // B-87fd (3), 主开发 r9268 (ii): A PIN THAT IS A CROSS MOVE SAYS THE RESTART BEFORE THE PRESS — a conversation served by a provider's
  // member (the chip's poolTargetProvider) pinned onto a subscription member is restarted there: its row says so, in the page's words
  {
    const ANTH = { id: 'anthropic', kind: 'anthropic', label: 'Anthropic' }, RTR = { id: 'pv-router', kind: 'openai-chat', label: 'Router' };
    const poolX = { ...pool, memberOptions: pool.memberOptions.map((x) => ({ ...x, provider: ANTH })) };
    const authX = { ...auth, poolTarget: null, poolTargetId: 'pv-router-1', poolTargetProvider: RTR };
    const x = M.poolSubmenuModel({ pool: poolX, auth: authX, pinId: null, live: true, applies: 'now', stateOf });
    const words = (t) => M.submenuNoteWords(rowOf(x, 'u'), t);
    ok(words(tEn) === 'moves to Anthropic — the conversation restarts' && words(tZh) === '移到 Anthropic——对话会重启' && words(tJa) === 'Anthropic へ移す — 会話は再起動します', 'r9268 (ii): a provider-served conversation\'s row onto a subscription member says the restart BEFORE the press — en, zh, ja', [words(tEn), words(tZh), words(tJa)]);
    const sameP = M.poolSubmenuModel({ pool: poolX, auth: { ...auth, poolTargetProvider: ANTH }, pinId: null, live: true, applies: 'now', stateOf });
    ok(M.submenuNoteWords(rowOf(sameP, 'u'), tEn) === '', 'r9268 (ii): a member of the provider it runs on is a hot re-point — no restart said', M.submenuNoteWords(rowOf(sameP, 'u'), tEn));
    const coldX = M.poolSubmenuModel({ pool: poolX, auth: authX, pinId: null, live: true, applies: 'restart', stateOf });
    ok(M.submenuNoteWords(rowOf(coldX, 'u'), tEn) === 'applies at the next restart', 'r9268 (ii): a pool that is not hot keeps its own «applies at the next restart» (a pin there moves nothing now)', M.submenuNoteWords(rowOf(coldX, 'u'), tEn));
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MCx = mutantCopies('pin-cross-restart', path.resolve('.'));
    const SRCx = require('node:fs').readFileSync(path.resolve('src/lib/pool-priority-model.js'), 'utf8');
    const REDX = await import(MCx.write('src/lib/pool-priority-model.js', editAnchor(SRCx, "    if (cross) notes.push({ key: i18nKey('moves to {provider} — the conversation restarts'), params: { provider: (m.provider && (m.provider.label || m.provider.id)) || '?' }, restart: true });\n", '', 'src/lib/pool-priority-model.js'), 'cross-silent', { esm: true }));
    const xr = REDX.poolSubmenuModel({ pool: poolX, auth: authX, pinId: null, live: true, applies: 'now', stateOf });
    ok(REDX.submenuNoteWords(xr.rows.find((r) => r.id === 'u'), tEn) === '', 'RED (r9268 (ii)): the release\'s row says nothing — the press restarts the conversation unsaid', REDX.submenuNoteWords(xr.rows.find((r) => r.id === 'u'), tEn));
    // 主开发 r9360: A FOLLOWER of the default (the chip's poolOwnLink false) on a hot pool: no pin re-points it now — its rows say «applies at
    // the next restart», never «restarts»; RED: the tip's model (the cross note on applies alone) promises the restart
    const follower = M.poolSubmenuModel({ pool: poolX, auth: { ...authX, poolOwnLink: false }, pinId: null, live: true, applies: 'now', stateOf });
    ok(M.submenuNoteWords(rowOf(follower, 'u'), tEn) === 'applies at the next restart', 'r9360: a follower of the default is told what the press does — «applies at the next restart», never «restarts»', M.submenuNoteWords(rowOf(follower, 'u'), tEn));
    const MCf = mutantCopies('pin-follower-words', path.resolve('.'));
    const REDF = await import(MCf.write('src/lib/pool-priority-model.js', editAnchor(SRCx, "  const appliesNow = applies === 'now' && !(auth && auth.poolOwnLink === false);\n", "  const appliesNow = applies === 'now';\n", 'src/lib/pool-priority-model.js'), 'follower-restarts', { esm: true }));
    const fr = REDF.poolSubmenuModel({ pool: poolX, auth: { ...authX, poolOwnLink: false }, pinId: null, live: true, applies: 'now', stateOf });
    ok(REDF.submenuNoteWords(fr.rows.find((x) => x.id === 'u'), tEn) === 'moves to Anthropic — the conversation restarts', 'RED (r9360): the tip\'s row promises a restart the press does not make', REDF.submenuNoteWords(fr.rows.find((x) => x.id === 'u'), tEn));
  }
}

// §r1g (verify r1, authority — words): "MOVE EVERY CONVERSATION HERE NOW" SAYS WHAT IT DID. The toast read
// "Every conversation of 全部 now uses Fish Max" while a pinned conversation stayed on its pin, and the
// confirm a pool that restarts to move shows named no count.
console.log('§r1g the gather act, in words');
{
  const live = [
    { id: 's-1', accountId: 'p', host: null, poolPin: null }, { id: 's-2', accountId: 'p', host: null },
    { id: 's-3', accountId: 'p', host: null, poolPin: { memberId: 'u', name: 'UCI Max' } },
    { id: 's-r', accountId: 'p', host: 'h1' }, { id: 's-o', accountId: 'other', host: null },
  ];
  const n = M.gatherCount(live, 'p');
  ok(n.move === 2 && n.pinned === 1, 'the count: this pool\'s LOCAL conversations, a pinned one apart (a remote one and another account\'s never)', n);
  const c = M.gatherConfirmWords(n, tEn, { memberName: 'Fish Max' });
  ok(c.title === 'Move 2 conversation(s) to “Fish Max”?' && c.message === 'This pool cannot switch a running conversation in place, so each one restarts and continues via resume. 1 pinned conversation(s) stay on their pin.' && c.confirmText === 'Move & restart', 'ONE confirm that names the count (and the pinned ones it leaves)', c);
  ok(M.gatherConfirmWords(n, tZh, { memberName: 'Fish Max' }).title === '把 2 个对话切到“Fish Max”？' && verdictOf(/^2 件の会話を/.test(M.gatherConfirmWords(n, tJa, { memberName: 'Fish Max' }).title)), '…zh / ja');
  ok(M.gatherConfirmWords({ move: 0, pinned: 3 }, tEn, { memberName: 'X' }) === null, 'nothing would restart ⇒ no confirm');
  const said = (r, t = tEn) => M.gatherWords(r, t, { poolName: '全部', memberName: 'Fish Max', fmtTime: () => 'Tue 14:00' });
  ok(said({ success: true, moved: 3, skipped: { pinned: 0, cannotServe: [] }, affected: [] }).text === 'Every conversation of “全部” now uses Fish Max', 'all of them moved ⇒ "Every conversation…"');
  const part = said({ success: true, moved: 2, skipped: { pinned: 1, cannotServe: [{ sid: 's-9', name: 'conv 9', why: 'pin-exhausted' }] }, affected: [{}, {}] });
  ok(part.type === undefined && part.text === '2 conversation(s) of “全部” now use Fish Max — 1 pinned conversation(s) stay on their pin — 1 stay where they are (Fish Max cannot serve them) — restarting 2 conversation(s)…', 'some stayed ⇒ the count that moved, the pinned ones, the ones it cannot serve, the restarts — never "every"', part.text);
  ok(!/Every|所有对话/.test(said({ success: true, moved: 2, skipped: { pinned: 1, cannotServe: [] }, affected: [] }, tZh).text) && verdictOf(/1 个已固定的对话留在各自固定的账号上/.test(said({ success: true, moved: 2, skipped: { pinned: 1, cannotServe: [] }, affected: [] }, tZh).text)), '…zh', said({ success: true, moved: 2, skipped: { pinned: 1, cannotServe: [] }, affected: [] }, tZh).text);
  const no = said({ code: 'target_cannot_serve', why: 'pin-exhausted', until: 1800000000000, member: 'Fish Max', error: 'Fish Max is out of quota — nothing was moved.' });
  ok(no.type === 'error' && no.text === 'Fish Max: out of quota until Tue 14:00 — nothing was moved. The pool brings its conversations back to it when it can serve again.', 'a refusal by its CODE, in the device\'s words, with the time', no.text);
  ok(said({ code: 'target_cannot_serve', why: 'pin-login-dead', member: 'Fish Max' }, tZh).text === 'Fish Max：无法登录 — 没有移动任何对话。等它能用时，池会把对话带回来。', '…a login that cannot serve (zh)', said({ code: 'target_cannot_serve', why: 'pin-login-dead', member: 'Fish Max' }, tZh).text);
  ok(said({ error: 'not a signed-in member of this pool', code: 'not_member' }).text === 'not a signed-in member of this pool' && said(null).type === 'error', 'any other refusal: the server\'s sentence; no answer at all: an error');
  const fs2 = require('node:fs');
  const ma = fs2.readFileSync(path.resolve('src/lib/manage-agents.js'), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  ok(gateOf(/const words = gatherConfirmWords\(gatherCount\(this\.sidebar\?\._webuiSessions \|\| \[\], poolId\), t, \{ memberName \}\);/.test(ma)) && gateOf(/const said = gatherWords\(r, t, \{ poolName, memberName, fmtTime \}\);/.test(ma)) && !/Every conversation of/.test(ma), 'WIRING PIN: the dialog asks the model for the confirm and for the answer\'s words (no sentence of its own)');
}

// §r1e (verify r1, authority — words): A MEMBER LEFT THE POOL. The act said "Excluded X from pool" and nothing
// else while X kept serving (no other member could take its conversations); the Exclude row's tooltip still
// described the behaviour from before the removed-member wall.
console.log('§r1e a removed member, in the act\'s own words');
{
  // the owner's 全B (2026-09-28): nothing keeps running on the member you removed — a conversation nobody can take stops
  // after its current turn and waits (`held`); `stayed` is only one that could not be parked (nobody signed in)
  ok(M.evictedWords({ removed: ['m'], moved: 0, restarted: 0, stayed: 0, held: 2 }, tEn) === '2 conversation(s) stop after their current turn and wait — no other member can take them right now. They continue when one can.', 'conversations nobody can take: the act says they STOP AND WAIT (全B) — never "keep running"', M.evictedWords({ held: 2 }, tEn));
  ok(M.evictedWords({ removed: ['m'], stayed: 1, held: 0 }, tEn) === '1 conversation(s) could not be parked — no member of the pool is signed in.', '…and one that could not be parked at all says why', M.evictedWords({ stayed: 1 }, tEn));
  ok(M.evictedWords({ removed: ['m'], moved: 3, restarted: 0, stayed: 0 }, tEn) === '' && M.evictedWords(null, tEn) === '', 'everything moved (each conversation is told by the pool) / nothing removed ⇒ nothing to add');
  ok(gateOf(/^2 个对话会在当前回合结束后停下等待/.test(M.evictedWords({ held: 2 }, tZh))) && verdictOf(/^2 件の会話は現在のターンの後に停止して待機します/.test(M.evictedWords({ held: 2 }, tJa))), '…zh / ja');
  const fs3 = require('node:fs');
  const ma = fs3.readFileSync(path.resolve('src/lib/manage-agents.js'), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  ok((ma.match(/const kept = evictedWords\(r\?\.evicted, t\); if \(kept\) showToast\(kept, \{ type: 'error', duration: 10000 \}\);/g) || []).length === 2, 'WIRING PIN: BOTH ways a member leaves a pool (Members… Save, the member\'s own Exclude) say it');
  const tip = 'Removes “{name}” from the pool’s member list. The pool’s conversations running on it move to another member at once — or, when no other member can take them, stop after their current turn and wait; conversations that picked it directly keep running on it.';
  ok(gateOf(ma.includes(`t('${tip}', { name: a.name }),`) && ma.includes("title: p.memberBound ? t('Removes “{name}” from the pool’s member list: new conversations of the pool no longer start on it; conversations already on it stay there.', { name: a.name })")) && !/member list; conversations that picked it directly keep running on it\./.test(ma) && gateOf(zh[tip]) && verdictOf(ja[tip]), 'the Exclude row says BEFORE the click that the pool\'s conversations on it move at once (en / zh / ja)');
}

// §r1 (verify r1, authority): THE PIN'S RESUME CARRIER. The billing submenu saves the pin into the
// conversation's config (sidebar.setSessionConfig) and resumeSession carries `savedCfg.poolPin` — but
// setSessionConfig keeps only the keys it lists, and the pin was not one of them: a stopped
// conversation's pin was never saved (the toast said it was) and a live one lost its pin at its next
// resume. The REAL setSessionConfig, DOM-free (its three imports stubbed in a scratch copy).
console.log('§r1 the pin\'s resume carrier (the real setSessionConfig)');
{
  const fs = require('node:fs');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const REPO = path.resolve('.');
  const MC = mutantCopies('poolpin-cfg', REPO);
  globalThis.vsSavedMode = require('../src/saved-mode.js');
  const domFree = (s) => s
    .replace("import { getSessionKey, nameKeyOf } from './agent-meta.js';", 'const getSessionKey = (s) => (s && s.sessionKey) || null, nameKeyOf = getSessionKey;')
    .replace("import { showToast, showInputDialog } from './utils.js';", 'const showToast = () => {}, showInputDialog = async () => null;')
    .replace("import { t as tr } from './i18n.js';", 'const tr = (s) => s;')
    .replace(/^import \{ reportOwnerPage \} from '\.\/owner-facts\.js';.*$/m, 'const reportOwnerPage = () => null;')   // lane agent-context-owner-facts: the page's report (never used by the store)
    // lane attention-predicate-shared: the rank's PURE attention functions (never used by setSessionConfig) — stubbed like the rest
    .replace(/^import \{ sessionRowOf, placeOf, settingsPolicy \} from '\.\.\/attention-model\.js';.*$/m, 'const sessionRowOf = () => null, placeOf = () => 0, settingsPolicy = () => null;')
    .replace(/^import (\{[^}]*\}) from '\.\.\/saved-mode\.js';.*$/m, (_, names) => `const ${names} = globalThis.vsSavedMode;`)   // row B-4e07: the mode and the plan beside it (PURE), the real one
    .replace(/^import \{ carrierPatches \} from '\.\/pool-pin-carrier\.js';.*$/m, 'const carrierPatches = () => ({ patches: [], seen: new Map(), lifted: [] });')   // B-2083's carrier follow: the live pins' rule (PURE, never used by setSessionConfig)
    .replace(/^import \{[^}]*\} from '\.\.\/user-state-ops\.js';.*$/m, 'const diffOps = () => [], viewOf = (v) => v, createSync = () => ({}), createTabStore = () => ({});')   // lane sidebar-echo-order: the user-state engine (never used by setSessionConfig — _pushUserState is stubbed);
  const src = fs.readFileSync(path.resolve('src/lib/sidebar-state.js'), 'utf8');
  ok(!/^import /m.test(domFree(src)), 'the scratch copy is DOM-free (every import of sidebar-state.js is stubbed)');
  const load = async (text, tag) => {
    const { installSidebarState } = await import(MC.write('src/lib/sidebar-state.js', domFree(text), tag, { esm: true }));
    class Sb { constructor() { this._sessionConfigs = {}; this._sessionModes = {}; this.pushed = 0; } }
    installSidebarState(Sb);
    Sb.prototype._pushUserState = async function () { this.pushed++; };
    return new Sb();
  };
  const key = 'claude:11111111-2222-4333-8444-555555555555';
  const pin = { memberId: 'sub-abc123', at: 1790000000000 };
  const sb = await load(src, 'real');
  sb.setSessionConfig(key, { model: 'fable', poolPin: pin }); // exactly what session-lifecycle's saveCfg writes
  ok(JSON.stringify(sb.getSessionConfig(key)) === JSON.stringify({ model: 'fable', poolPin: pin }), 'a pin saved beside another pick is KEPT (the resume then carries savedCfg.poolPin)', sb.getSessionConfig(key));
  sb.setSessionConfig(key, { poolPin: { ...pin, poolId: 'pool-1', junk: 1 } });
  ok(JSON.stringify(sb.getSessionConfig(key)) === JSON.stringify({ poolPin: { ...pin, poolId: 'pool-1' } }), '…with the pool it was made on (and nothing else a caller hands in)', sb.getSessionConfig(key));
  sb.setSessionConfig(key, { poolPin: pin });
  ok(JSON.stringify(sb.getSessionConfig(key)) === JSON.stringify({ poolPin: pin }), 'a pin is a config of its own (a conversation with no other pick keeps it)', sb.getSessionConfig(key));
  sb.setSessionConfig(key, { ...sb.getSessionConfig(key), worktree: true });
  ok(sb.getSessionConfig(key)?.poolPin?.memberId === pin.memberId, 'another writer\'s spread keeps it (Session Properties, the status bar)');
  { const next = { ...sb.getSessionConfig(key) }; delete next.poolPin; sb.setSessionConfig(key, next); }
  ok(!sb.getSessionConfig(key)?.poolPin && sb.getSessionConfig(key)?.worktree === true, '"Automatic" removes it and nothing else');
  for (const bad of [{}, { memberId: '' }, { memberId: 7 }, 'sub-abc123', true, []]) sb.setSessionConfig(key + ':bad', { poolPin: bad });
  ok(sb.getSessionConfig(key + ':bad') == null, 'a pin without a member id is no pin (kept by shape, never by truthiness)', sb.getSessionConfig(key + ':bad'));
  ok(sb.pushed >= 4, 'every write is pushed to the synced user state (another device\'s resume carries it too)');
  // control: the list as it was (the pin's clause removed) drops the pin — the two assertions above fail on it
  const pre = editAnchor(src, /    if \(config\?\.poolPin && typeof config\.poolPin === 'object'[\s\S]*?\n    \}\n/, '', "src/lib/sidebar-state.js");
  ok(pre !== src, 'control: the patch (the pin\'s clause removed) hits');
  const old = await load(pre, 'prefix');
  old.setSessionConfig(key, { model: 'fable', poolPin: pin });
  ok(JSON.stringify(old.getSessionConfig(key)) === JSON.stringify({ model: 'fable' }), 'control: the pre-fix list DROPS the pin silently (what verify r1 reproduced)', old.getSessionConfig(key));
  old.setSessionConfig(key, { poolPin: pin });
  ok(old.getSessionConfig(key) == null, 'control: …and a pin-only config vanishes whole');
  // the stopped card's popover edits four keys — it must carry the rest along
  const card = fs.readFileSync(path.resolve('src/lib/session-card.js'), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  ok(gateOf(/state\.setSessionConfig\?\.\(s, \{ \.\.\.\(state\.getSessionConfig\?\.\(s\) \|\| \{\}\), \.\.\.\(names \? overrides : rest\) \}, \{ names \}\);/.test(card)) && !/state\.setSessionConfig\?\.\(s, (overrides|rest)[,)]/.test(card), 'WIRING PIN: the session card\'s popover writes its four keys OVER the saved config (a model pick on a stopped conversation keeps its pin)');
  // …and every other writer spreads what is saved (census: a fresh object anywhere drops the pin)
  const writers = [];
  for (const f of fs.readdirSync(path.resolve('src/lib')).filter((x) => x.endsWith('.js'))) {
    const text = fs.readFileSync(path.resolve('src/lib', f), 'utf8').split('\n');
    text.forEach((l, i) => { const c = l.replace(/(^|\s)\/\/.*$/, ''); if (/setSessionConfig\??\.?\(/.test(c) && !/proto\.setSessionConfig/.test(c)) writers.push({ f, n: i + 1, l: c.trim(), prev: (text[i - 1] || '') + (text[i - 2] || '') + (text[i - 3] || '') }); });
  }
  const carries = (w) => /\{ \.\.\.\(?[\w.?]*(getSessionConfig|cfg|cur)\b/.test(w.l);   // (r5500: pinTo's saveCfg spreads the config as it stands when it writes — `{ ...(this.sidebar?.getSessionConfig?.(cfgKey) || {}) }`; the old `{ ...cfg }` form is gone)
  ok(writers.length >= 8 && verdictOf(writers.every(carries)), `CENSUS: every setSessionConfig writer in src/lib (${writers.length}) writes OVER the saved config`, writers.filter((w) => !carries(w)).map((w) => `${w.f}:${w.n} ${w.l}`));
}

console.log('§P THE PROVIDER: the owner\'s card for a move to ANOTHER provider (q-053 P0b, decision ①)');
{
  const L = await import('../src/lib/inbox-window-layout.js');
  const card = { id: 'ut-x', text: 'Moving "Fix the build" to DeepSeek row (DeepSeek) needs your OK — it restarts the conversation and its model becomes deepseek-chat', detail: 'd', status: 'open', kind: 'action', urgency: 'high',
    action: { type: 'pool-cross-provider', askId: 'q1', poolId: 'pool-1', memberId: 'acct-b' } };
  const v = L.itemView(card, { t: tEn });
  ok(JSON.stringify(v.actions.slice(0, 3)) === '["hub-once","pool-always","hub-deny"]' && gateOf(v.hubAsk) && v.hubAsk.type === 'pool-cross-provider' && v.hubAsk.askId === 'q1',
    'the card answers the three held-ask ways, FIRST: Allow once · Always for this pool · Deny (never a typed reply)', v.actions);
  ok(!L.itemView({ ...card, status: 'done' }, { t: tEn }).actions.includes('hub-once'), 'a resolved card has no answer buttons');
  // B-4373 step 2 (主开发 r13915): the member-bound pool's at-limit card answers the same three ways — its Always sets the POOL's
  // «Move without asking» (its own button: the press answers 'always' on ITS door, never the cross card's)
  const bound = L.itemView({ ...card, id: 'ut-b', action: { type: 'pool-bound-move', askId: 'b1', poolId: 'pool-1' } }, { t: tEn });
  ok(JSON.stringify(bound.actions.slice(0, 3)) === '["hub-once","pool-bound-always","hub-deny"]' && gateOf(bound.hubAsk) && bound.hubAsk.type === 'pool-bound-move' && bound.hubAsk.askId === 'b1',
    'B-4373: the bound pool\'s at-limit card answers Allow once · Always for this pool · Deny, FIRST — its Always its own button', bound.actions);
  const TEXT = 'Moving "{title}" to {member} ({provider}) needs your OK — it restarts the conversation and its model becomes {model}';
  const LINE = 'Switched from {from} ({fromProvider}) to {to} ({toProvider}) — model {model} → {toModel}';
  const p = { title: 'Fix the build', member: 'DeepSeek row', provider: 'DeepSeek', model: 'deepseek-chat' };
  ok(tZh(TEXT, p) === zhSays('Moving "{title}" to {member} ({provider}) needs your OK — it restarts the conversation and its model becomes {model}', { title: 'Fix the build', member: 'DeepSeek row', provider: 'DeepSeek', model: 'deepseek-chat' }) && gateOf(tJa(TEXT, p).includes('deepseek-chat')) && tJa(TEXT, p) !== TEXT, 'the card\'s words in zh / ja (names, provider and the new model kept)', [tZh(TEXT, p), tJa(TEXT, p)]);
  const lp = { from: 'Member A', fromProvider: 'Anthropic subscription', to: 'Member B', toProvider: 'DeepSeek', model: 'sonnet', toModel: 'deepseek-chat' };
  ok(tZh(LINE, lp) === '已从 Member A（Anthropic subscription）切到 Member B（DeepSeek）——模型 sonnet → deepseek-chat' && tJa(LINE, lp) !== LINE, 'the line in the conversation, zh / ja', [tZh(LINE, lp), tJa(LINE, lp)]);
  ok(tZh('Always for this pool') === '一直（这个池）' && tJa('Always for this pool') === '常に（このプール）', 'the Always word names the POOL (the setting it writes), zh / ja');
}

console.log('§U A DELETED ACCOUNT\'s conversation, UNPLACED (lane pool-provider-latents, q-055 M2): the owner\'s card');
{
  const L = await import('../src/lib/inbox-window-layout.js');
  const TEXT = 'Account deleted — "{title}" needs you to pick a {provider} account';
  const OFFER = '{member} ({provider}) was deleted and no other {provider} account in pool "{pool}" can take this conversation, so nothing moved it.', OFFER_ANSWERS = 'Allow once moves it to {offer} ({offerProvider}) — it restarts and its model becomes {model}. Always for this pool lets the pool move a conversation to another provider by itself from now on, with a line in the conversation each time. Deny leaves it where it is — add or sign in a {provider} account and it moves there.';   // r6706 (lane bl-vault, law 9): the offer is TWO lines — each under the For-you store's bound
  const NONE = '{member} ({provider}) was deleted and no other {provider} account in pool "{pool}" can take this conversation, so nothing moved it — and no other provider in the pool serves its model. Add or sign in a {provider} account and it moves there.';
  const p = { title: 'Fix the build', provider: 'DeepSeek', member: 'DS key 1', pool: 'Main', offer: 'Router', offerProvider: 'OpenRouter', model: 'deepseek-chat' };
  ok(tZh(TEXT, p) === zhSays('Account deleted — "{title}" needs you to pick a {provider} account', { title: 'Fix the build', provider: 'DeepSeek' }), 'the card\'s line in zh is the owner\'s own sentence 「账号已删，<对话> 需要你选一个 <provider> 账号」', tZh(TEXT, p));
  ok(tJa(TEXT, p) !== TEXT && gateOf(tJa(TEXT, p).includes('Fix the build')) && gateOf(tJa(TEXT, p).includes('DeepSeek')) && tEn(TEXT, p) === 'Account deleted — "Fix the build" needs you to pick a DeepSeek account', 'the line in ja / en (the conversation and its provider kept)', [tJa(TEXT, p), tEn(TEXT, p)]);
  for (const [k, n, names] of [[OFFER, 'with a move to offer', ['DS key 1', 'DeepSeek', 'Main']], [OFFER_ANSWERS, 'with a move to offer, its answers', ['Router', 'OpenRouter', 'deepseek-chat', 'DeepSeek']], [NONE, 'with none', ['DS key 1', 'DeepSeek', 'Main']]]) {
    const z = tZh(k, p), j = tJa(k, p);
    ok(z !== k && j !== k && verdictOf(names.every((x) => z.includes(x) && j.includes(x))), `the detail ${n}: zh / ja name ${names.join(', ')}`, [z, j]);
  }
  const offerCard = { id: 'ut-u', text: tEn(TEXT, p), detail: [OFFER, OFFER_ANSWERS].map((k) => tEn(k, p)).join('\n'), status: 'open', kind: 'action', urgency: 'high', action: { type: 'pool-cross-provider', askId: 'q9', poolId: 'pool-1', memberId: 'acct-r' } };
  const v = L.itemView(offerCard, { t: tEn });
  ok(JSON.stringify(v.actions.slice(0, 3)) === '["hub-once","pool-always","hub-deny"]' && gateOf(v.hubAsk) && v.hubAsk.askId === 'q9', 'with a move to offer it is the EXHAUSTED CASE\'S card: Allow once · Always for this pool · Deny, first', v.actions);
  const v2 = L.itemView({ ...offerCard, id: 'ut-v', detail: tEn(NONE, p), action: null }, { t: tEn });
  ok(!v2.actions.includes('hub-once') && !v2.actions.includes('pool-always') && !v2.hubAsk, 'with none it carries no answer that could move it (the words alone)', v2.actions);
}

console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
