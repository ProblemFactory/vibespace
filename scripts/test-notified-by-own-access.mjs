#!/usr/bin/env node
// test-notified-by-own-access — A NOTIFICATION THAT ONCE CAME THROUGH A TASK GROUP, AND WHOSE CONVERSATION HAS ACCESS OF ITS OWN SINCE (row B-88d0; 主开发
// r16779; lane bl-fleet). The notification keeps the group it came by. Every wake asked whether the conversation is still of that group, and nothing else:
// once it had left, it was not woken, while the list went on showing it as notified. Now the group is asked only where the group decides; one that stands by
// a row of its own, or by All agents' while it runs and is not left out of them, is woken as if its notification had been saved today. THE CHANGE LETS NOBODY
// IN WHOM THAT SAVE WOULD REFUSE. One nothing here covers any more is listed with that word.
// (A write above that would wake such a one again asks the person first: test-asleep-wake-held.)
// What the change bills: those it reaches get again what their notification says (a turn a message, a turn a digest, or the next turn's words).
// FAST, in-process: the PURE judge over every case, then the channels' real engine over a room of two conversations (scripts/lib/own-access-world.mjs).
// Run: node scripts/test-notified-by-own-access.mjs
import './scratch.mjs';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { FEED, ROOM, OTHER, g, everyone } from './lib/reading-wakes-world.mjs';
import { ownAccessWorld, OTHERS, ABOVE, ME, MINE, NOT_ME, may, HERE, ACCOUNT, RULE, OPS } from './lib/own-access-world.mjs';

const { ok, report } = checker({ whole: true });
const { text, GM, M8, ENGINE, CREW, HALF, FREE, MEMBER, until, room, part, JUDGE, NOW, HUB, hubJudging, hubWith, waitsIn, came, OWN, ALL, ofBoth, ofOthers } = ownAccessWorld({ name: 'own-access', ok }), J = JSON.stringify;
// the judge as it was: every notification that came by a group is asked about that group; and the hub with it in all its four files
const ALL_ASKED = 'if (s && (allAgentsVerdict([', ASKED = anchored(anchored(text(JUDGE), 'fired = watchers.map((w) => (!w.via ? w : keys.has(principalKey(w.principal)) ? { ...w, via: null } : byAll.length ? { ...w, byAll } : w));', 'fired = watchers;', 'the group is asked always'), ALL_ASKED, `if (false && ${ALL_ASKED.slice(4)}`, 'nor are All agents asked');
// the judge that takes All agents for everybody, whom they leave out and all
const EVERYBODY = anchored(text(JUDGE), "to: [{ kind: 'everyone' }], except: viaExceptOf(exOf(r)) }));", "to: [{ kind: 'everyone' }], except: [] }));", 'All agents leave nobody out');
const WAS = M8.load(JUDGE, ASKED, 'asked-always-alone'), OLD = hubJudging(ASKED, 'asked-always'), LEFT_IN = hubJudging(EVERYBODY, 'everybody');

await part('the judge, over every case', () => {
  // the notification stands on the room or on the account; its conversation has a row of its own, or All agents has one, in the room or on the account, or has one
  // and leaves it out by its name; the group it came by has a row, has none, or the grain leaves out a group it is of; another group has a row, there or on both, or not; it is of
  // the one, of the other, of both, of none, or does not run
  const ALL = { kind: 'everyone', id: '*' }, CASES = [];
  for (const at of ['room', 'account']) for (const own of ['', 'itself room', 'itself account', 'all room', 'all account', 'all room but it', 'all account but it']) for (const group of ['there', 'gone', 'leaves it out']) for (const other of at === 'room' ? ['', at, 'room account'] : ['', at]) for (const of of [[CREW], [OTHERS], [CREW, OTHERS], [], null]) CASES.push({ at, own, group, other, of });
  const judge = (F, c) => {
    const outAt = (at) => [...(at === c.at && c.group === 'leaves it out' ? [g(ABOVE)] : []), ...(c.own === `all ${at} but it` ? [NOT_ME] : [])], out = outAt(c.at), rowsAt = (at) => [...(at === c.at && c.group !== 'gone' ? [g(CREW)] : []), ...(c.other.includes(at) ? [g(OTHERS)] : []), ...(c.own === `itself ${at}` ? [ME] : []), ...([`all ${at}`, `all ${at} but it`].includes(c.own) ? [ALL] : [])].map((principal) => ({ principal, authority: 'draft', except: principal === ME ? [] : outAt(at) }));   // (a row of its own is under nobody's Except)
    const stored = { principal: ME, notify: 'wake', mode: 'all', via: CREW }, grain = (at) => ({ access: rowsAt(at), watchers: at === c.at ? [stored] : [] }), members = c.of ? [{ cid: ME.id, groups: [...c.of, ...(c.group === 'leaves it out' ? [ABOVE] : [])], inherited: [] }] : [];
    const e = F.effectiveGrants({ conversation: grain('room'), patterns: [], account: grain('account') }, {}), it = e && e.watchers.find((x) => F.principalKey(x.watcher.principal) === MINE), above = rowsAt('account').map((r) => ({ principal: r.principal, via: 'account', except: r.except }));
    const save = F.validateWatchers([{ ...stored, via: undefined }], rowsAt(c.at), { inherited: c.at === 'room' ? above : [], members, except: out });
    return { listed: !!it, woken: !!it && F.memberStill(it.watcher, members, { rows: [...e.access, ...above], repickRows: F.repickRowsOf(it, e.access, above) }), save: save.ok, said: !!it && NOW.watchStands(stored, rowsAt(c.at), { inherited: c.at === 'room' ? above : [], members, except: out }) === 'gone',
      reads: [...rowsAt(c.at), ...(c.at === 'room' ? rowsAt('account') : [])].some((r) => members.some((m) => NOW.rowNames(r, { kind: 'agent', id: m.cid, groups: m.groups, inheritedGroups: [] }))) };
  };
  const now = CASES.map((c) => ({ c, ...judge(NOW, c) })), was = CASES.map((c) => ({ c, ...judge(WAS, c) }));
  // («woken» here = the judge's step alone; may it still read the conversation, asked right after, stands in the hub's own legs below)
  const letIn = now.filter((x) => x.woken && !x.save), silent = (list) => list.filter((x) => x.listed && x.save && !x.woken), byThem = (x) => x.c.own.startsWith('all'), left = (x) => byThem(x) && (/but it$/.test(x.c.own) || (x.c.own === `all ${x.c.at}` && x.c.group === 'leaves it out')), rests = (x) => byThem(x) && (!x.c.of || left(x)), changed = now.filter((x, i) => x.woken !== was[i].woken);
  ok(CASES.length === 525 && now.filter((x) => x.woken).length > 0 && letIn.length === 0, `NOBODY IS LET IN WHOM A SAVE OF TODAY WOULD REFUSE, over ${CASES.length} cases (${now.filter((x) => x.woken).length} of them pass)`, letIn.slice(0, 4));
  ok(silent(now).length > 0 && silent(now).every(rests) && silent(was).some((x) => !rests(x)), 'one that is listed, and that a save of today would take, passes, but for one alone: All agents have access, and it does not run or is left out of them, which is not counted, as before; RED (the group is asked always): others did not pass', { silent: silent(now).filter((x) => !rests(x)).slice(0, 4), was: silent(was).filter((x) => !rests(x)).length });
  ok(changed.length > 0 && changed.every((x) => x.woken && x.c.own !== '' && !left(x)), 'what changed is one more that passes, each with access of its own, or by All agents who do not leave it out; nobody who passed is stopped', changed.filter((x) => !x.woken || !x.c.own || left(x)).slice(0, 4));
  // one still of the group it came by, whose row is gone, passes the judge by that alone; where nothing lets it read there it is refused right after (16, below), and that is what is said
  const said = now.filter((x) => x.listed && x.c.of), words = said.filter((x) => x.said === (x.woken && x.reads)), away = now.filter((x) => !x.c.of && x.said);
  ok(words.length === 0 && away.length === 0 && now.some((x) => x.said) && said.some((x) => x.woken && !x.reads), '«no wake reaches it» is said of each one listed that is not woken, and of no other; of one that does not run nothing is known, and nothing is said', { words: words.slice(0, 4), away: away.slice(0, 4) });
  // a Save that names one not running says so, for running may let it in; not of one the group's row leaves out by its name: it has no access, running or not
  const asks = (F, out) => F.validateWatchers([{ principal: ME, notify: 'wake', mode: 'all' }], may(g(CREW)), { members: [], except: out }).why || 'no access', DEAF = M8.load(JUDGE, anchored(text(JUDGE), 'return !byGroup.length || byGroup.some((r) => ', 'return true || byGroup.some((r) => ', 'whom the group leaves out is not asked'), 'left-out-unasked');
  ok(asks(NOW, []) === 'not-running' && asks(NOW, [g(OTHERS)]) === 'not-running' && asks(NOW, [NOT_ME]) === 'no access' && asks(DEAF, [NOT_ME]) === 'not-running', 'a Save of one that does not run is refused by that word where a group may let it in, and as one without access where the group leaves it out by its name; RED (not asked): told to come back when it runs, for nothing', [asks(NOW, []), asks(NOW, [NOT_ME]), asks(DEAF, [NOT_ME])]);
});

await part('who is woken, by the hub', async () => {
  // the table of the page (r16779): what conv-far stands by, what it is of now, what the wake said before and says after; `read` = before, the message was kept until that folder is read
  const ROWS = [
    ['1 · a row of its own, and still of the group', async (r) => { await r.put(HERE, OWN); }, '1,0', '1,0'],
    ['2 · a row of its own, and it left the group', async (r) => { await r.put(HERE, OWN); await r.left(); }, '0,0', '1,0'],
    ['2 · …and the group has no row any more', async (r) => { await r.put(HERE, { access: may(ME) }); await r.left(); }, '0,0', '1,0'],
    ['3 · a row of its own, still of the group, whose row leaves it out', async (r) => { await r.landed('conv-far', ofBoth); await r.put(HERE, { ...OWN, except: [g(OTHERS)] }); }, '0,0', '1,0'],
    ['4 · a row of its own, and the group\'s folder is still being read', async (r) => { await r.put(HERE, OWN); await r.landed('conv-far', HALF); }, '0,0', '1,0', HERE, 'read'],
    ['3 · …the same by All agents, who have the account', async (r) => { await r.landed('conv-far', ofBoth); await r.put(ACCOUNT, { access: may(everyone) }); await r.put(HERE, { access: may(g(CREW)), except: [g(OTHERS)] }); }, '0,0', '1,0'],
    ['4 · …the same by All agents', async (r) => { await r.put(HERE, ALL); await r.landed('conv-far', HALF); }, '0,0', '1,0', HERE, 'read'],
    ['6 · All agents, and still of the group', async (r) => { await r.put(HERE, ALL); }, '1,0', '1,0'],
    ['7 · All agents, given after it left the group', async (r) => { await r.left(); await r.put(HERE, ALL); }, '0,0', '1,0'],
    ['8 · the group\'s row alone, and it left the group', async (r) => { await r.left(); }, '0,0', '0,0'],
    ['9 · the group\'s row alone; it left that one and is of another that has access', async (r) => { await r.put(HERE, { access: may(g(CREW), g(OTHERS)) }); await r.landed('conv-far', ofOthers); }, '1,0', '1,0'],
    ['10 · nobody has access any more', async (r) => { await r.put(HERE, { access: [] }); await r.left(); }, '0,0', '0,0'],
    ['11 · the account\'s notification, a row of its own in one room alone, and it left the group', async (r) => { await r.put(HERE, { access: may(ME) }); await r.left(); }, '0,0', '0,0', ACCOUNT],
    ['12 · a rule\'s notification, a row of its own on the rule and one in the room, and it left the group', async (r) => { await r.put(r.there, OWN); await r.put(HERE, { access: may(ME) }); await r.left(); }, '0,0', '1,0', RULE],
    ['13 · the account\'s notification, whose row of the group leaves it out; the room has a row of that group that does not', async (r) => { await r.landed('conv-far', ofBoth); await r.put(ACCOUNT, { access: may(g(CREW)), except: [g(OTHERS)] }); await r.put(HERE, { access: may(g(CREW)) }); }, '1,0', '1,0', ACCOUNT],
    ['14 · All agents, who leave it out by its name, and it left the group', async (r) => { await r.put(HERE, { ...ALL, except: [NOT_ME] }); await r.left(); }, '0,0', '0,0'],
    ['15 · the account\'s notification, All agents have the account and leave it out by its name, it left the group; one room gives it a row of its own', async (r) => { await r.put(ACCOUNT, { ...ALL, except: [NOT_ME] }); await r.put(HERE, { access: may(ME) }); await r.left(); }, '0,0', '0,0', ACCOUNT],
    ['16 · All agents, who leave it out by its name; the group it is still of has no row any more', async (r) => { await r.put(HERE, { access: may(everyone), except: [NOT_ME] }); }, '0,0', '0,0'],
    ['17 · the account\'s notification, the same on the account; one room gives it a row of its own', async (r) => { await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); await r.put(HERE, { access: may(ME) }); }, '1,0', '1,0', ACCOUNT],
    ['18 · All agents and another group it is of, the room leaving it out by its name; the group it came by and is still of has no row; the account has that other group', async (r) => { await r.landed('conv-far', ofBoth); await r.put(ACCOUNT, { access: may(g(OTHERS)) }); await r.put(HERE, { access: may(everyone, g(OTHERS)), except: [NOT_ME] }); }, '1,0', '1,0'],
  ];
  for (const [name, how, before, after, at, read = ''] of ROWS) {
    const go = (ENG) => came(async (r) => { await how(r); const one = await r.told(r.last[0]); return { one, twice: await r.told(r.last[0]), kept: r.kept('wake') }; }, { ENG, at });
    const now = await go(), was = await go(OLD);
    ok(now.one === after && now.twice === after && now.kept === 0 && was.one === before && (was.kept > 0) === (read !== ''), `${name}: ${after === '1,0' ? 'woken, once' : 'not woken'}${before === after ? ', as before' : read ? '; RED (the group is asked always): the message waited for that folder' : '; RED (the group is asked always): not woken'}`, { now, was });
  }
  // 15 is All agents' Except alone: the room lets it read, so nothing asked after the judge would stop that wake
  const last = ROWS.find((x) => x[0].startsWith('15 ')), EVEN = await came(async (r) => { await last[1](r); return r.told(r.last[0]); }, { ENG: LEFT_IN, at: ACCOUNT });
  ok(EVEN === '1,0', 'RED of 15 (All agents are taken for everybody): woken in that room by the account\'s notification, which no save of today would take there without the group', EVEN);
  // 5 · it does not run: it is held as for any notification that stands by its own row, one saved after the row was given
  const stopped = (ENG, anew) => came(async (r) => { await r.put(HERE, { ...OWN, ...(anew ? { watchers: [{ principal: ME, notify: 'digest' }] } : {}) }); const by = r.stored(); await r.landed('conv-far', null); await r.told(r.last[0]); const away = r.waits(); await r.left(); return { by, away, back: r.waits(), woken: r.counts() }; }, { ENG, notify: 'digest' });
  const held = await stopped(), plain = await stopped(undefined, true), LOST = await stopped(OLD);
  ok(held.by === CREW && plain.by === 'by itself' && held.away === 1 && J({ ...held, by: 0 }) === J({ ...plain, by: 0 }) && LOST.away === 0, '5 · a row of its own, and it does not run: the message waits for it, as for a notification saved today; RED: it was not counted, and the message never waited', { held, plain, LOST });
  // …and by All agents, not running: not counted, as before
  const waitsFor = (how, ENG) => came(async (r) => { await how(r); await r.landed('conv-far', null); await r.told(r.last[0]); return `${r.waits()} ${r.stored()}`; }, { ENG, notify: 'digest' });
  const byAll = (r) => r.put(HERE, ALL), RESTS = await waitsFor(byAll, hubJudging(anchored(text(JUDGE), ALL_ASKED, `if (!s && row.byAll) return true;\n  ${ALL_ASKED}`, 'one that does not run is counted'), 'rests')), rests = await waitsFor(byAll);
  ok(rests === `0 ${CREW}` && RESTS === `1 ${CREW}`, '5 · All agents, and it does not run: nothing waits for it, as before; RED (not asked whether it runs): a message waits, to be billed', { rests, RESTS });
  // the last word of the table: its own row taken away again, the group decides again, for the notification still knows the group it came by
  const again = (ENG) => came(async (r) => { await r.put(HERE, OWN); await r.left(); const own = await r.told(r.last[0]); await r.put(HERE, { access: may(g(CREW)) }); const none = await r.told(r.last[1]), by = r.stored(); await r.landed('conv-far', MEMBER); return { own, none, by, back: await r.told(r.early[0]) }; }, { ENG });
  const goes = await again(), FORGETS = await again(hubWith('watchers = cur.watchers.filter((w) => F.eligibleFor(keep, w.principal, w));', 'watchers = rd.fired.filter((w) => F.eligibleFor(keep, w.principal, w));', 'a save writes down what a wake asks'));
  ok(goes.own === '1,0' && goes.none === '1,0' && goes.by === CREW && goes.back === '2,0', 'its own row is taken away again: it goes back to what the group says, not woken while it is not of it, woken once it is', goes);
  ok(FORGETS.own === '1,0' && FORGETS.back !== '2,0', 'RED (a save writes down what a wake asks): the group it came by is forgotten, and it is not woken when it is of the group again', FORGETS);
});

await part('what leaves it out is asked', async () => {
  // All agents gives the access, in the room, by a rule, on the account; one that is left out there by its name, by a group it is of, by the group above. It is
  // asked twice: by the judge, and right after (may it still read the conversation), as of everybody named
  const NO_EXCEPT = hubJudging(EVERYBODY, 'everybody-unasked', anchored(HUB, 'if (anyExcept) e = { ...e, watchers:', 'if (false) e = { ...e, watchers:', 'what leaves it out is not asked'));
  const WHERE = [
    ['in the room, by its name', HERE, {}, [NOT_ME], FREE, []],
    ['by a rule, by a group it is of', RULE, OPS, [g(OTHERS)], ofOthers, [g(ABOVE)]],
    ['on the account, by a group above its own', ACCOUNT, {}, [g(ABOVE)], { groups: [OTHERS], inherited: [ABOVE] }, [g(CREW)]],
    ['by a rule that notifies it itself, by its name', RULE, {}, [NOT_ME], FREE, [], RULE],
    ['on the account that notifies it itself, by a group it is of', ACCOUNT, {}, [g(OTHERS)], ofOthers, [g(ABOVE)], ACCOUNT],
  ];
  for (const [name, at, rule, out, as, not, from = HERE] of WHERE) {
    const go = (except, ENG) => came(async (r) => { await r.put(from === at ? r.there : at, { ...rule, access: may(...(from === at ? [g(CREW)] : []), everyone), except }); await r.landed('conv-far', as); return { told: await r.told(r.last[0]), by: r.stored() }; }, { ENG, at: from });
    const left = await go(out), let_in = await go(not), RED = await go(out, NO_EXCEPT);
    ok(left.told === '0,0' && left.by === CREW && let_in.told === '1,0' && RED.told === '1,0', `All agents may read ${name}, it is left out: not woken; one that leaves out nobody it is of: woken; RED (not asked): woken, and billed, though it is left out`, { left, let_in, RED });
  }
  // …while the folder that decides it is still being read: kept for that read, then judged
  const reading = (as, ENG) => came(async (r) => { await r.put(HERE, { access: may(everyone), except: [g(CREW)] }); await r.landed('conv-far', HALF); const then = await r.told(r.last[0]), kept = r.kept('wake'); await r.landed('conv-far', as); return { then, kept, after: r.counts() }; }, { ENG });
  const out = await reading(MEMBER), free = await reading(FREE), SOON = await reading(MEMBER, NO_EXCEPT);
  ok(out.then === '0,0' && out.kept === 1 && out.after === '0,0' && free.kept === 1 && free.after === '1,0' && SOON.then === '1,0', '…All agents may read the room, the group being read is left out: kept until the folder is read, then not woken where it is of that group, woken where it is not; RED: woken at once', { out, free, SOON });
  // …and while its whole list is unread (a read that failed) nobody knows that it is not of that group
  const unread = (ENG) => came(async (r) => { await r.put(HERE, { access: may(everyone), except: [g(CREW)] }); await r.landed('conv-far', { groups: [], inherited: [], groupsUnread: true }); return r.told(r.last[0]); }, { ENG });
  const blind = await unread(), BLIND = await unread(hubJudging(anchored(text(JUDGE), 'groupsUnreadable: s.inherited === null || s.groupsUnread === true }) : null;', 'groupsUnreadable: s.inherited === null }) : null;', 'an unread list is taken for none'), 'unread-is-none'));
  ok(blind === '0,0' && BLIND === '1,0', '…its whole list unread: not woken; RED (taken for one that is of no group): woken, though it may be left out', { blind, BLIND });
  // one that has a row of its own is not stopped by an Except on All agents: that leaves out who comes by All agents
  const both = await came(async (r) => { await r.put(HERE, { access: may(ME) }); await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); await r.left(); return r.told(r.last[0]); });
  ok(both === '1,0', 'a row of its own in the room, left out of All agents on the account: woken by its own row', both);
});

await part('the first start after the update', async () => {
  // the run before is the release's: a message waits from while it was of the group; it leaves; one that comes then is written down for nobody
  const across = async (hours, ENG, every = 30) => {
    const before = await came(async (r) => {
      await r.put(HERE, { access: may(g(CREW)), watchers: [{ principal: ME, notify: 'digest', digestMinutes: every }] }); await r.put(HERE, OWN); await r.fresh([r.last[0]]); const one = r.waits(); await r.left(); await r.fresh([r.last[1]]);
      if (one !== 1 || r.waits() !== 1 || r.counts() !== '0,0' || r.stored() !== CREW) throw new Error(`NOT FORMED: one message waits, the next one is written down for nobody (${one}, ${r.waits()}, ${r.counts()}, ${r.stored()})`);
      if (hours) await r.eng.store.index.update(() => { for (const p of r.eng.store.index.entry(FEED, ROOM, { create: false }).pending) p.at -= hours * 36e5; }, { durable: true });
      return { dir: r.dir, grants: r.grants };
    }, { ENG: OLD, notify: 'digest' });
    return room({ 'conv-far': FREE, 'conv-near': FREE }, async (r) => { await until(() => r.owed().includes(MINE) || r.cards() > 0, ENG ? 200 : 2e3); const waits = waitsIn(r); await r.boot(); return { waits, woken: r.counts(), turns: r.words.length, cards: r.cards(), left: waitsIn(r) }; }, { ENG, again: before });
  };
  const young = await across(0), old = await across(13), slow = await across(13, undefined, 240), SAME = await across(0, OLD);
  ok(young.waits === 1 && young.woken === '1,0' && young.turns === 1 && young.cards === 0 && young.left === 0, 'what waits since before it left is delivered in one turn; what came while it was not counted does not come back', young);
  ok(old.woken === '0,0' && old.turns === 0 && old.cards === 1 && slow.woken === '1,0' && slow.turns === 1 && slow.cards === 0, 'what is older than 24 of its notification\'s own windows is not delivered by itself, the person is asked by a card: thirteen hours are too old for a digest every 30 minutes, not for one every four hours', { old, slow });
  ok(SAME.woken === '0,0' && SAME.cards === 0 && SAME.left === 1, 'RED (the release started again): it waits on, and nobody is told', SAME);
});

await part('what the lists say', async () => {
  const SILENT = hubWith("return (w) => stands(w) === 'gone' && !(", 'return (w) => false && !(', 'the lists say nothing');
  const drawn = (r) => { const rec = r.eng.adapterRecords().adapters.find((x) => x.id === FEED), v = r.eng.adapterView(rec), of = (list) => (list || []).map((w) => `${w.principal.id}${w.viaGone === true ? ' no wake reaches it' : ''}`).join(); return r.there.kind === 'conversation' ? of(r.eng.conversationView(FEED, ROOM).own.watchers) : r.there.kind === 'account' ? of((v.accountGrain || {}).watchers) : of(((v.patterns || []).find((p) => p.id === r.there.id) || {}).watchers); };
  for (const [name, at] of [['the room\'s', HERE], ['the account\'s', ACCOUNT], ['a rule\'s', RULE]]) {
    const go = (ENG) => came(async (r) => { const one = async (as) => { await r.landed('conv-far', as); return drawn(r); }, of = drawn(r), left = await one(FREE), reading = await one(HALF), away = await one(null); await r.put(r.there, OWN); return { of, left, reading, away, own: await one(FREE) }; }, { ENG, at });
    const now = await go(), MUTE = await go(SILENT);
    ok(now.left === 'conv-far no wake reaches it' && now.of === 'conv-far' && now.reading === 'conv-far' && now.away === 'conv-far' && now.own === 'conv-far' && MUTE.left === 'conv-far', `${name} list says of one that left the group it came by that no wake reaches it; not while it is of the group, nor while its folder is being read, nor while it does not run, nor once it has a row of its own; RED: it is shown as notified`, { now, MUTE });
  }
  // the account's row of the group leaves it out, a room has a row of that group that does not: a wake reaches it there, and nothing is said. Once no room has: it is said
  const finer = (ENG) => came(async (r) => { await r.landed('conv-far', ofBoth); await r.put(ACCOUNT, { access: may(g(CREW)), except: [g(OTHERS)] }); await r.put(HERE, { access: may(g(CREW)) }); const there = drawn(r); await r.put(HERE, { access: [] }); return { there, gone: drawn(r) }; }, { ENG, at: ACCOUNT });
  const below = await finer(), NOT_ASKED = hubWith(" && !(site.kind !== 'conversation' && finerRowOf(site, g, w, roster, finer || (finer = finerRows(site, g, below))))", '', 'the rooms are not asked'), COARSE = await finer(NOT_ASKED);
  ok(below.there === 'conv-far' && below.gone === 'conv-far no wake reaches it' && COARSE.there === 'conv-far no wake reaches it', 'the account\'s row of its group leaves it out: nothing is said while a room has a row of that group, for a wake reaches it there; it is said once no room has; RED (the rooms are not asked): said of one that is woken', { below, COARSE });
  // a newer rule's notification, whose row of the group leaves it out, and an older rule of the same rooms with a row of that group that does not: woken there, and nothing is said
  const older = (ENG) => came(async (r) => {
    await r.put(r.there, { watchers: [] }); const s = await r.put(RULE, { ...OPS, access: may(g(CREW)), watchers: [{ principal: ME, notify: 'wake' }] }); r.there = { kind: 'pattern', id: s.grain.id }; await r.landed('conv-far', ofBoth); await r.put(r.there, { access: may(g(CREW)), except: [g(OTHERS)] });
    return { said: drawn(r), told: await r.told(r.last[0]) };
  }, { ENG, at: RULE }), rules = await older(), ALONE = await older(NOT_ASKED);
  ok(rules.said === 'conv-far' && rules.told === '1,0' && ALONE.said === 'conv-far no wake reaches it', '…and so for a rule\'s, where an older rule of those rooms has a row of the group: woken there, and nothing is said; RED (the others are not asked): said of one that is woken', { rules, ALONE });
  // the group it is still of has no row any more, and All agents leave it out: a wake reaches it where a room below lets it read (17, above), and nothing is said then
  const ROOMS = 'finer.rooms.some((r) => r.stands(w, finer.rule, x) !== \'gone\')', roomsBy = (how, why) => hubWith(ROOMS, how, why), BY_NAME = roomsBy('finer.rooms.some((r) => !!F.letsRead(r.rows.filter((q) => F.groupOfRow(q) === id), x))', 'a room is asked for a row of that group alone');
  const bare = (where, ENG) => came(async (r) => { await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); const gone = drawn(r); await r.put(where, { ...(where === RULE ? OPS : {}), access: may(ME) }); return { gone, there: drawn(r), told: await r.told(r.last[0]) }; }, { ENG, at: ACCOUNT }), still = await bare(HERE), ruled = await bare(RULE), NAMED = await bare(HERE, BY_NAME), LISTED = await bare(RULE, hubWith('F.memberStill(w, [x], { rows: [...rows, ...finer.site], repickRows: finer.site }) && !!F.letsRead([...rows, ...finer.site], x)', '!!F.letsRead(rows.filter((q) => F.groupOfRow(q) === id), x)', 'a row of that group alone is looked for'));
  ok([still, ruled].every((x) => x.gone === 'conv-far no wake reaches it' && x.there === 'conv-far' && x.told === '1,0') && [NAMED, LISTED].every((x) => x.there === 'conv-far no wake reaches it' && x.told === '1,0'), 'the group it is of has no row any more and All agents leave it out: no wake reaches it, and that is said, until a room or a rule gives it a row of its own; RED (only a row of that group is looked for, in the room, in the rule): said of one that is woken', { still, ruled, NAMED, LISTED });
  // …a rule that gives another group access notifies one that is of that one alone by now. No wake reaches it by the rule itself; but in the rooms of a second rule, whose row of the group it came by
  // does not cover it, a wake looks for another group among the first rule's rows, and finds its own
  const second = (ENG) => came(async (r) => {
    await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); await r.put(r.there, { access: may(g(OTHERS)) }); await r.landed('conv-far', ofOthers); const alone = `${drawn(r)} ${await r.told(r.last[0])}`;
    await r.put(RULE, { ...OPS, access: may(g(CREW)) }); return { alone, there: drawn(r), told: await r.told(r.last[1]) };
  }, { ENG, at: RULE }), paired = await second(), UNPAIRED = await second(hubWith('F.memberStill(w, [x], { rows: [...rows, ...finer.site], repickRows: finer.site })', "F.letsRead(rows.filter((q) => F.groupOfRow(q) === id), x)", 'the other rule is asked for its row alone'));
  ok(paired.alone === 'conv-far no wake reaches it 0,0' && paired.there === 'conv-far' && paired.told === '1,0' && UNPAIRED.there === 'conv-far no wake reaches it', 'a rule gives another group access, and one of that group alone came by the first: no wake reaches it, and that is said, until a second rule of its rooms has a row of the group it came by: it is woken there, and nothing is said; RED (the second rule is asked for its row alone): said of one that is woken', { paired, UNPAIRED });
  // …not where that room leaves it out too; and in a room that leaves it out while the account lets it read by another group: woken (18, above), and nothing is said
  const both = (ENG) => came(async (r) => { await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); await r.put(HERE, { access: may(everyone), except: [NOT_ME] }); return drawn(r); }, { ENG, at: ACCOUNT }), out = await both(), BLIND = await both(hubWith(' || !F.letsRead(rows, x)) return \'gone\';', ') return \'gone\';', 'whom the room leaves out is not asked'));
  const TOO_MANY = await both(hubWith('ROOMS_ASKED_MAX = 60,', 'ROOMS_ASKED_MAX = 0,', 'more rooms than are asked'));
  ok(TOO_MANY === 'conv-far', '…the account has more rooms with a row of their own than a drawn list asks: nothing is said of it, for it is not known', TOO_MANY);
  // …but what a person's write did to a wake is answered as a fact, so the rooms are asked as a wake asks them, past that many too: a third one given such a room wakes nobody again, and the
  // account given to it does
  const wakesOf = (s) => ((s.wakes || {}).reactivated || []).length, answers = (ENG) => came(async (r) => { await r.left(); const third = wakesOf(await r.put(HERE, { access: may({ kind: 'agent', id: 'conv-near', name: 'near' }) })); return `${third} ${wakesOf(await r.put(ACCOUNT, { access: may(g(CREW), ME) }))}`; }, { ENG, at: ACCOUNT });
  const NO_ROOM = ['ROOMS_ASKED_MAX = 60,', 'ROOMS_ASKED_MAX = 0,', 'more rooms than are asked, for an answer'], fact = await answers(hubWith(...NO_ROOM)), BY_LIST = ['const woken = wokenFrom({ kind, holder: g.holder, rec: { id: adapterId } }, g, roster, rooms, every);', 'const drawn = goneFrom({ kind, holder: g.holder, rec: { id: adapterId } }, g, roster, undefined, { rooms }), woken = (w) => !drawn(w);', 'an answer asks as a drawn list does'], CAPPED = await answers(M8.load(ENGINE, anchored(anchored(HUB, ...NO_ROOM), ...BY_LIST), 'an-answer-capped'));
  ok(fact === '0 1' && CAPPED === '1 0', 'past that many rooms the answer of a person\'s write is true still: giving a third one a room makes no wake live again, giving it the account does; RED (asked as a drawn list asks): said the wrong way round, both', { fact, CAPPED });
  // …a rule's list by itself is no such fact. The older rule leaves out the one it notifies; a newer rule of the same rooms, or one that shares no room with it, gives its group access: a wake
  // asks the older one's row first, nobody is woken, and nothing is called live again. That exception taken away: it is woken, and that is said
  const APART = { pattern: { match: 'any', rules: [{ kind: 'title', value: 'no room is called this' }] } }, ruleAdded = (which, ENG) => came(async (r) => {
    await r.put(r.there, { access: may(g(CREW)), except: [NOT_ME] }); const s = await r.put(RULE, { ...which, access: may(g(CREW)) }), added = `${wakesOf(s)} ${await r.told(r.last[0])}`;
    return `${added} | ${wakesOf(await r.put(r.there, { except: [], removeExcept: ['conversation:conv-far'] }))} ${await r.told(r.last[1])}`;
  }, { ENG, at: RULE }), LISTED_ = hubWith(...BY_LIST), adds = [await ruleAdded(OPS), await ruleAdded(APART)], GUESSED = [await ruleAdded(OPS, LISTED_), await ruleAdded(APART, LISTED_)];
  ok(adds.every((x) => x === '0 0,0 | 1 1,0') && GUESSED.every((x) => x.startsWith('1 0,0 | ')), 'a rule that notifies one it leaves out, and a second rule that gives its group access, of the same rooms or of none of them: nobody is woken and nothing is called live again; the exception goes: woken, and said; RED (asked as a drawn list asks): a wake is called live again that no message brings', { adds, GUESSED });
  // …woken in one room of the account all along, where the account's own row leaves it out: the account given to it makes no wake live again. More rooms than are asked: not known, nothing said
  const all_along = (ENG) => came(async (r) => { await r.landed('conv-far', ofBoth); await r.put(ACCOUNT, { access: may(g(CREW)), except: [g(OTHERS)] }); await r.put(HERE, { access: may(g(CREW)) }); return `${await r.told(r.last[0])} ${wakesOf(await r.put(ACCOUNT, { access: may(g(CREW), ME) }))}`; }, { ENG, at: ACCOUNT });
  const FULL = ['ROOMS_HELD_MAX = 400;', 'ROOMS_HELD_MAX = 0;', 'more rooms than an answer asks'], along = await all_along(), CROWD = await all_along(hubWith(...FULL)), TAKEN = await all_along(M8.load(ENGINE, anchored(anchored(HUB, ...FULL), 'if (its.length > ROOMS_HELD_MAX) return null;', 'if (its.length > ROOMS_HELD_MAX) return false;', 'not known is taken for no'), 'not-known-as-no')), UNHEARD = await all_along(hubWith('return wakes.length && wakes.every((y) => y === wakes[0]) ? wakes[0] : null;', 'return false;', 'the rooms are not asked for the answer'));
  ok(along === '1,0 0' && CROWD === '1,0 0' && TAKEN === '1,0 1' && UNHEARD === '1,0 1', 'the account leaves it out and one room lets it in, so it is woken there; given the account itself: nothing is called live again, nor where the account has more such rooms than are asked; RED (the rooms are not asked; not known is taken for no): called live again though it was woken before', { along, CROWD, TAKEN, UNHEARD });
  // …and it is told of nobody that is not known to be woken: whether it is of its group is being read, and by that alone the room wakes it; or its agent does not run, and is left out by its name. Of such
  // a one it is told that nothing covers it any more
  const halfRead = (groups, ENG, but = null) => came(async (r) => { await r.landed('conv-far', { groups, inherited: [], groupsReading: groups.some((id) => id !== CREW && id !== OTHERS) }); await r.put(ACCOUNT, { access: may(g(CREW)), except: [g(OTHERS)] }); return wakesOf(await r.put(HERE, { access: may(g(CREW)), ...(but ? { except: [g(but)] } : {}) })); }, { ENG, at: ACCOUNT });
  const MAY = hubWith('return wakes.length && wakes.every((y) => y === wakes[0]) ? wakes[0] : null;', 'return wakes.includes(true);', 'what may be is told as what is'), half = [await halfRead([OTHERS, CREW]), await halfRead([OTHERS, GM.markReading(CREW)]), await halfRead([OTHERS, GM.markReading(CREW)], MAY)];
  ok(J(half) === '[1,0,1]', 'a room gives its group access, and whether it is of that group is still being read: nothing is called live again; CONTROL (read, and it is): it is; RED (what may be is told as what is): called live again', half);
  // …the same where that read may only leave it out: the room gives its group access and leaves another one out. RED: the ends a thing that waits is asked by, which take a group nobody leaves out as let in, and one that lets nobody in as none
  const THIRD = 'T-261222-third', ONE_WAY = hubWith('ends = F.endsOf(m, decide, decide) || [];', 'ends = F.endsOf(m, [String(w.via), ...rows.map(F.groupOfRow).filter(Boolean)], rows.flatMap(F.outsOfRow), readsHere.lives) || [];', 'the ends of a thing that waits');
  const but = [await halfRead([OTHERS, CREW], undefined, THIRD), await halfRead([OTHERS, CREW, GM.markReading(THIRD)], undefined, THIRD), await halfRead([OTHERS, CREW, GM.markReading(THIRD)], ONE_WAY, THIRD), await halfRead([OTHERS, GM.markReading(CREW)], ONE_WAY)];
  ok(J(but) === '[1,0,1,1]', '…the room gives its group access and leaves another one out, and whether it is of that other one is still being read: nothing is called live again; CONTROL (read, and it is not): it is; RED (asked as a thing that waits for the read), here and above: called live again', but);
  const offDuty = (ENG) => came(async (r) => { await r.put(ACCOUNT, { access: may(g(CREW)) }); await r.put(r.there, { access: [] }); await r.landed('conv-far', null); const off = ((await r.put(ACCOUNT, { access: [] })).wakes || {}).madeInert || []; return `${off.length} ${wakesOf(await r.put(ACCOUNT, { access: may(g(CREW)), except: [NOT_ME] }))}`; }, { ENG, at: RULE });
  const duty = [await offDuty(), await offDuty(hubWith("return how !== 'unknown' ? true : m ? null : 'away';", 'return true;', 'one that does not run is counted')), await offDuty(hubWith(" && (b.live === true || b.live === 'away')", ' && b.live === true', 'one that does not run is never told of'))];
  ok(J(duty) === J(['1 0', '1 1', '0 0']), 'its agent does not run: the last access that covers it goes, and it is told as inert now; the access comes back and leaves it out by its name: nothing is called live again; RED (counted as woken): called live again; RED (never told of): silent of both', duty);
  const union = (ENG) => came(async (r) => { await r.landed('conv-far', ofBoth); await r.put(ACCOUNT, { access: may(g(OTHERS)) }); await r.put(HERE, { access: may(everyone, g(OTHERS)), except: [NOT_ME] }); return drawn(r); }, { ENG }), reads_ = await union(), NEAR = await union(hubJudging(anchored(text(JUDGE), '({ principal: row.principal, except })), ...above], lets =', '({ principal: row.principal, except }))], lets =', 'the rows above are not asked'), 'above-unasked'));
  ok(out === 'conv-far no wake reaches it' && BLIND === 'conv-far' && reads_ === 'conv-far' && NEAR === 'conv-far no wake reaches it', '…said on where that room leaves it out too; not said where any row, the room\'s or the account\'s, lets it read; RED (whom the room leaves out is not asked): not said of one that is never woken; RED (the rows above are not asked): said of one that is woken', { out, BLIND, reads_, NEAR });
  // …its groups are still being read, one of them or the whole list: not known is not said as no, wherever that read may end so that it is woken in a room
  const unsure = (ENG) => came(async (r) => {
    const as = async (groups, more = { groupsReading: true }) => { await r.landed('conv-far', { groups, inherited: [], ...more }); return drawn(r) === 'conv-far' ? 'nothing' : 'no wake'; }, still_ = GM.markReading;
    await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); await r.put(HERE, { access: may(ME) }); const its = [await as([still_(CREW)]), await as([], { groupsUnread: true }), await as([OTHERS], {})];
    await r.put(HERE, { access: may(g(ABOVE)) }); const by = [await as([CREW, still_(ABOVE)]), await as([CREW], {})];
    await r.put(ACCOUNT, { access: may(g(CREW)), except: [g(OTHERS)], removeExcept: ['conversation:conv-far'] }); await r.put(HERE, { access: may(g(CREW)) }); return J([its, by, [await as([OTHERS, still_(CREW)]), await as([OTHERS], {})]]);
  }, { ENG, at: ACCOUNT }), open_ = await unsure(), SURE = await unsure(hubWith('return !ends || ends.some((x) =>', 'return [m].some((x) =>', 'how the read may end is not asked of the rooms'));
  ok(open_ === J([['nothing', 'nothing', 'no wake'], ['nothing', 'no wake'], ['nothing', 'no wake']]) && SURE === J([['no wake', 'no wake', 'no wake'], ['no wake', 'no wake'], ['no wake', 'no wake']]), '…while a group is still being read that would have it woken in a room (the one it came by, or the one the room gives access to), or its whole list is unread: nothing is said; it is said once it is known to be of none; RED (how that read may end is not asked): said of one of whom nothing is known', { open_, SURE });
  // …a room counts where the notification reaches it, and by its row of that group where it has one
  const under = (ENG) => came(async (r) => { await r.landed('conv-far', ofBoth); await r.put(r.there, { access: may(g(CREW)), except: [g(OTHERS)] }); await r.put({ kind: 'conversation', convId: OTHER }, { access: may(g(CREW)) }); const beside = drawn(r); await r.put(HERE, { access: may(g(CREW)) }); return { beside, under: drawn(r) }; }, { ENG, at: RULE }), rooms = await under(), ANY = await under(roomsBy('roomsWithRows(site.rec.id, null).some((key) => !!F.letsRead(visibleRowsOf(CG.conversationGrants(key)).filter((q) => F.groupOfRow(q) === id), x))', 'which rooms the rule matches is not asked'));
  ok(rooms.beside === 'conv-far no wake reaches it' && rooms.under === 'conv-far' && ANY.beside === 'conv-far', 'a rule\'s notification, whose row of the group leaves it out: a room the rule does not match has a row of that group: said all the same; a room it matches has one: nothing is said; RED (which rooms it matches is not asked): silent of one that is never woken', { rooms, ANY });
  // …a row of its group that the person wrote there by hand stands behind the rule's own, which leaves it out: no wake reaches it, and a person's write is not answered «live again»
  const beneath = (ENG) => came(async (r) => { await r.landed('conv-far', ofBoth); await r.put(r.there, { access: may(g(CREW)), except: [g(OTHERS)] }); const s = await r.eng.setReach(FEED, ROOM, { principal: g(CREW), level: 'visible' }); if (!s || !s.ok) throw new Error(`NOT FORMED: the person lets its group read the room (${J(s).slice(0, 200)})`); return { said: drawn(r), wakes: s.wakes ? 1 : 0, told: await r.told(r.last[0]) }; }, { ENG, at: RULE }), behind_ = await beneath(), ANY_ROW = await beneath(BY_NAME);
  ok(behind_.said === 'conv-far no wake reaches it' && behind_.wakes === 0 && behind_.told === '0,0' && ANY_ROW.said === 'conv-far' && ANY_ROW.told === '0,0', 'a rule\'s row of its group leaves it out, and the person writes a row of that group by hand in one of its rooms: a wake asks the rule\'s first, it is not woken, that is said, and nothing is called live again; RED (any row of that group counts): silent of one that is not woken', { behind_, ANY_ROW });
  // …and a room lets it read by what the person wrote there by hand, too: a rule gives All agents the access and leaves it out, its group has no row
  const byHand = (ENG) => came(async (r) => { await r.put(r.there, { access: may(everyone), except: [NOT_ME] }); const none = drawn(r), s = await r.eng.setReach(FEED, ROOM, { principal: ME, level: 'visible' }); if (!s || !s.ok) throw new Error(`NOT FORMED: the person lets it read the room (${J(s).slice(0, 200)})`); return { none, there: drawn(r), told: await r.told(r.last[0]) }; }, { ENG, at: RULE }), hand = await byHand(), CUT = await byHand(hubWith(".replace(/#(?:user|request)$/, '')", '', 'a row written by hand is no room\'s'));
  ok(hand.none === 'conv-far no wake reaches it' && hand.there === 'conv-far' && hand.told === '1,0' && CUT.there === 'conv-far no wake reaches it', 'a rule\'s notification that no wake reaches, until the person lets it read one of the rule\'s rooms: woken there, and nothing is said; RED (what is written by hand is no room\'s): said of one that is woken', { hand, CUT });
  const first = (ENG) => came(async (r) => { await r.landed('conv-far', ofBoth); await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); await r.put(HERE, { access: may(g(CREW), ME), except: [g(OTHERS)] }); return { said: drawn(r), told: await r.told(r.last[0]) }; }, { ENG, at: ACCOUNT }), leaves = await first(), PAST = await first(roomsBy('finer.rooms.some((r) => !!F.letsRead(r.rows, x))', 'a room is asked who may read there'));
  ok(leaves.said === 'conv-far no wake reaches it' && leaves.told === '0,0' && PAST.said === 'conv-far', 'the account\'s notification, a room with a row of its group that leaves it out and a row of its own beside it: a wake asks the row of the group, it is not woken there, and that is said; RED (the room is asked who may read there, not whom it wakes): silent of it', { leaves, PAST });
  // All agents have access: nothing is said while they do not leave it out, and it is said once they do
  const byThem = (ENG) => came(async (r) => { await r.left(); await r.put(r.there, ALL); const may_ = drawn(r); await r.put(r.there, { ...ALL, except: [NOT_ME] }); return { may: may_, out: drawn(r), told: await r.told(r.last[0]) }; }, { ENG, at: ACCOUNT }), them = await byThem(), DEAF = await byThem(LEFT_IN);
  ok(them.may === 'conv-far' && them.out === 'conv-far no wake reaches it' && them.told === '0,0' && DEAF.out === 'conv-far', 'All agents have access: nothing is said of it; they leave it out by its name: no wake reaches it, and that is said; RED (All agents are taken for everybody): it is shown as notified', { them, DEAF });
  // what the conversation itself reads back
  const reads = (r, ref) => { const mine = r.rows['conv-far'] || FREE, v = r.eng.agentWatchesFor({ kind: 'agent', id: ME.id, name: ME.name, groups: mine.groups, inheritedGroups: mine.inherited, msgLevelFor: () => 'none' }, ref), list = ref ? v.rows : v.watches; return !list ? `refused ${v.code}` : list.map((w) => `${w.grain || 'here'} ${w.via || 'by itself'}${w.inert ? ' inert' : ''}`).join(); };
  const back = (ENG) => came(async (r) => { const by = reads(r, `${FEED}/${ROOM}`); await r.put(HERE, OWN); const own = reads(r, `${FEED}/${ROOM}`); await r.left(); return { by, own, after: reads(r, `${FEED}/${ROOM}`), all: reads(r) }; }, { ENG }), mine = await back(), STORED = hubWith('view(on && w.via ? { ...w, via: stands(w, F.watchVia) } : w)', 'view(w)', 'the group is read back as stored'), WASNT = await back(STORED);
  ok(mine.by === `here ${CREW}` && mine.own === 'here by itself' && mine.after === 'here by itself' && mine.all === 'conversation by itself' && WASNT.own === `here ${CREW}`, 'what it reads back about its own notification names the group only where the group decides; RED: the group is named beside a row of its own', { mine, WASNT });
  const other = (ENG) => came(async (r) => { await r.put(HERE, { access: may(g(OTHERS), g(CREW)) }); await r.landed('conv-far', ofBoth); const of = reads(r, `${FEED}/${ROOM}`); await r.landed('conv-far', ofOthers); return { of, moved: reads(r, `${FEED}/${ROOM}`) }; }, { ENG }), moved = await other(), KEPT = await other(STORED);
  ok(moved.of === `here ${CREW}` && moved.moved === `here ${OTHERS}` && KEPT.moved === `here ${CREW}`, '…the group it came by while that one covers it, and the other one that covers it once it left; RED (as stored): the group it is no longer of', { moved, KEPT });
  const whole = (ENG) => came(async (r) => { const by = reads(r); await r.left(); return { by, after: reads(r) }; }, { ENG, at: ACCOUNT }), acct = await whole(), TELLS = await whole(SILENT);
  ok(acct.by === `account ${CREW}` && acct.after === '' && TELLS.after === `account ${CREW}`, '…and its notification on an account is listed to it while that one can reach it, and no longer; RED (the lists say nothing): listed on, as a live one', { acct, TELLS });
});

report();
