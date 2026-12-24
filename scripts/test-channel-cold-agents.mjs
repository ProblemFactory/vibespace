#!/usr/bin/env node
// test-channel-cold-agents — B-f37d C4d (lane hub-loop-stalls, 主开发 r9216 / r9231): THE AGENTS' LIST AND SEARCH REACH OLDER MAIL.
// FAST, in-process: the real channels engine over its poll fake (VIBESPACE_CHANNELS_FAKE), the real cold store and its reader thread
// started by the suite (C2 starts it in the product). Made-up threads only; the archive is LANDED by the store's own land() and the hot
// rows are born by the index's own entry(); every reach is set by the product's own doors (setGrain, setAgentDirectory). An agent's
// ctx is the route's principal shape ({kind: 'agent', id, name, groups, msgLevelFor}).
//   ① DARK (r9231, ten lines (f)): no archive — listColdFor answers listFor byte for byte in five forms and the search carries no
//      older key; an archive the agent can know nothing of — the same, and NOT ONE cold read (r9231 (2)); the account's directory
//      on (its default) and a plain list — no cold read either (the list's own hot rule: the directory counts only with --all).
//      RED: a copy that always adds the archive key
//   ② THE PAGES (ten lines (a)): an agent holding the account, 30 hot threads among 300 older ones — its pages walked to the end
//      equal the pages of the same 330 threads ALL HOT (the same keys, order and rows; an older row marked); `more` counts only
//      rows this request read (never the archive's count). RED: the list that stays hot — its walk ends at the 30 hot rows
//   ③ ONE ORDER (FO.pageOrder): a run of equal times across a page's edge, hot and older — every thread once, in order. RED: the
//      hot page's tie in the index's own order — threads lost behind the cursor
//   ④ A RULE THAT FITS ONLY OLDER THREADS (r9231 (2) (5) (1) (4)): page one's older lines all withheld — no row, NOT the end (a
//      place, «nothing of this stretch»), nothing of a withheld thread in it; page two the ten threads; the search finds them by
//      title, the rest a hidden yes, never counted. REDS: a copy deciding from the hot rows (nothing found); a reach check
//      skipped (withheld threads listed); a withheld stretch that ends the list; a `more` from the archive's kept count
//   ⑤ THE CUT (C4a's r8638): hot threads the rule shows, older than every older line — page one never passes the older lines it
//      did not read. RED: a merge with no cut — the ten older threads lost
//   ⑥ MAIL (ten lines (c), r8898 (1)): the single-chat class, singles off — an older hit the agent may not see is existence only
//      (no title, no id, no count); singles on — list --all names the older threads as requestable, titles through the belt.
//      RED: a copy whose judge lets every match through (both its checks)
//   ⑦ A PERSON's ASK IS NEVER HELD BY AGENTS (r9231 (3)): the agents' share full (2 running, 8 waiting), the 11th agent told busy
//      by its closed code; a person's ask STARTS at once; the whole line full, a person is queued and the newest waiting agent ask
//      is told busy instead. RED: one shared line — the person waits behind the agents
//   ⑧ search --full over an archived account says «older mail was searched by title only» (r9231 (6)). RED: a copy without it
//   ⑨ THE WORDS AND THE MAKER: the CLI's busy line carries the code and «ask again», the place and the stretch words; the route
//      answers a place no longer in the generation 410; ONE row maker (agentRowOf) for hot and older rows (r9231 (7))
//   (the measure of C4d's line — an agent page over ten segments and the agents' title scan — was read once at 2d1d08b61 and stands in
//      C4d's line; the leg left the fast suite with the follow, 主开发 r9321 (3): no fast row over ten seconds)
//   C4d's REQUIRED FOLLOW (主开发 r9321, round wf_a619762a-f82), each leg with its red as today's code in a copy:
//   ⑪ (F1) every hot hit judged again after the older wait: a grant taken away while the agents' scan waits gives nothing
//      (r11563: its scene — the scan held at its gate — waited on that condition, bounded in time; NOT FORMED is said, formed once more)
//   ⑫ (F2 F3 F4) not read is said as not read: a torn segment in the middle of a walk is passed; a stretch's place inside a torn
//      segment passes; a read that FAILED behind a place or a shown row answers «cannot be read now» (archive-unreadable); the 410 words
//   ⑬ (F4) the store NEVER started, through both doors: the release's answers
//   ⑭ (F4) a shown row's grant taken away between two pages, a forged place outside the agent's reach: the uniform not-found
//   ⑮ (F4) a person goes ahead, each rule its own red: a released agent slot to the waiting person; a person's slot never to an agent
//      past its share
//   ⑯ (F5) one conversation holds at most two of the agents' eight waiting places
//   ⑰ (F5) an older row's send words equal the promoted thread's (no red: a fact of two makers that agree, said)
// Run: node scripts/test-channel-cold-agents.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

process.env.VIBESPACE_CHANNELS_FAKE_SEARCH = '1';   // the fake vendor's own search (⑧), read when its module loads
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-agents', REPO);
const ROOT = scratchDir('channel-cold-agents');
const CD = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
const FAKE = require(path.join(REPO, 'src/channels/fake.js'));
const ENG_REL = 'src/server/channels-engine.js', ACC_REL = 'src/server/channels-access.js';
const ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8'), ACC_SRC = fs.readFileSync(path.join(REPO, ACC_REL), 'utf8');
const ACLmod = require(path.join(REPO, 'src/channel-acl.js'));   // ⑬: the uniform not-found a place answers in the dark
const quiet = { log() {}, warn() {}, error() {}, info() {} };
const A = 'fake-poll', T0 = 1700000000000, DAY = 86400e3, OWN_ID = { email: 'userl@example.invalid' };
const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' }, SPEC = { kind: 'agent', id: 'agent-1', name: 'Worker' };
const stores = [];

/** an engine over its own folder; `archive`: threads landed `per` a segment and read; `hot`: rows born by the index */
async function world(tag, { cold = true, archive = [], hot = [], eng = null, per = 50 } = {}) {
  const ENG = eng || require(path.join(REPO, ENG_REL));
  const dataDir = path.join(ROOT, tag);
  const e = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quiet, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
  stores.push(e);
  const rec = () => e.adapterRecords().adapters.find((r) => r.id === A);
  await e.store.adapters.update(() => { const r = rec(); r.identity = { ...OWN_ID }; r.linkedAt = T0; });
  if (cold) e.store.cold.start();
  if (archive.length) {
    await e.store.cold.ready(A, { owner: CD.ownerOf(rec()), linkedAt: T0 });
    for (let i = 0; i < archive.length; i += per) { await e.store.cold.land(A, archive.slice(i, i + per)); await e.store.cold.settled(A); }
    await e.store.adapters.update(() => { rec().archive = { next: Math.ceil(archive.length / per), rows: archive.length }; });
    await e.coldDoors.coldReady(rec());
  }
  if (hot.length) await e.store.index.update(() => { for (const h of hot) Object.assign(e.store.index.entry(A, h.id), { vendorId: h.id, kind: 'thread', title: h.title, participants: 'userL, userW', named: true, listedAt: T0 - 1, lastAt: h.lastAt }); });
  return { e, rec };
}
const th = (id, title, lastAt) => ({ id, title, participants: 'userL, userW', lastAt });
const grantAccount = (w) => w.e.setGrain(A, { kind: 'account' }, { access: [{ principal: SPEC, authority: 'draft' }] });
const agentN = (k) => ({ ...AG, id: `agent-${k}`, name: `Worker${k}` });
const grantMany = (w, n) => w.e.setGrain(A, { kind: 'account' }, { access: Array.from({ length: n }, (_, k) => ({ principal: { kind: 'agent', id: `agent-${k}`, name: `Worker${k}` }, authority: 'draft' })) });
const grantRule = (w, value) => w.e.setGrain(A, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value }] }, access: [{ principal: SPEC, authority: 'draft' }] });
const keysOf = (pages) => pages.flatMap((r) => r.conversations.filter((c) => c.level !== 'requestable').map((c) => c.key));
/** an agent's list walked to its end through listColdFor → {pages, keys, failed?, unended?} */
async function awalk(e, o = {}, max = 40) {
  const pages = [];
  let before = null;
  for (let p = 0; p < max; p++) {
    const r = await e.listColdFor(AG, { ...o, ...(before ? { before } : {}) });
    if (!r || !r.ok) return { failed: r, pages, keys: keysOf(pages) };
    pages.push(r);
    if (!r.next) return { pages, keys: keysOf(pages) };
    before = r.next;
  }
  return { pages, keys: keysOf(pages), unended: true };
}
/** the release's walk (listFor, a hot key the boundary) */
function hwalk(e, max = 40) {
  const pages = [];
  let before = null;
  for (let p = 0; p < max; p++) {
    const r = e.listFor(AG, before ? { before } : {});
    if (!r || !r.ok) return { failed: r, pages, keys: keysOf(pages) };
    pages.push(r);
    if (!r.next) return { pages, keys: keysOf(pages) };
    before = r.next;
  }
  return { pages, keys: keysOf(pages), unended: true };
}
const pageOrder = (a, b) => (b.lastAt - a.lastAt) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
const turns = async (n) => { for (let i = 0; i < n; i++) await new Promise((z) => setImmediate(z)); };
/** every cold read an ask could make, counted (the store's own api object — what the access family calls) */
function countReads(cold) {
  const n = { calls: 0, names: [] };
  for (const k of ['candidates', 'linesAt', 'scanSteps', 'scanPlan', 'placeOf', 'atPlace']) { const f = cold[k]; cold[k] = (...x) => { n.calls++; n.names.push(k); return f(...x); }; }
  return n;
}
/** an engine whose access family is a COPY (edits by anchor) — the engine itself unchanged */
function accessCopy(tag, edits, engEdits = []) {
  let src = ACC_SRC;
  for (const [from, to, what] of edits) src = anchored(src, from, to, what);
  const p = MC.write(ACC_REL, src, tag);
  let eng = anchored(ENG_SRC, "const ChannelsAccess = require('./channels-access.js');", `const ChannelsAccess = require(${JSON.stringify(p)});`, 'the access copy');
  for (const [from, to, what] of engEdits) eng = anchored(eng, from, to, what);
  return MC.load(ENG_REL, eng, tag);
}
const STAYS_HOT = ['    if (!K.length) return release();\n    const cc = await coldCursorOf(', '    return release();\n    const cc = await coldCursorOf(', 'the list that stays hot'];
const FROM_HOT = ['  function knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all = true, ownOf = null } = {}) {\n', "  function knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all = true, ownOf = null } = {}) {\n    return Object.values(store.index.live()).some((en) => en && en.adapterId === rec.id && reachOf(rec, en).level !== 'hidden');\n", 'knowing decided from the hot rows'];

try {
  console.log('① DARK: no archive, or one the agent can know nothing of — the release\'s answers, no cold read');
  {
    const HOT3 = [th('hot_0', 'Made-up hot thread 0', T0 - 5000), th('hot_1', 'Made-up hot thread 1', T0 - 6000), th('hot_2', 'Made-up hot thread 2', T0 - 7000)];
    const forms = [{}, { all: true }, { before: `${A}/hot_0` }, { beforeAt: String(T0 - 5500) }, { before: `${A}/nobody` }];
    const dark = async (tag, eng) => {
      const w = await world(tag, { hot: HOT3, eng });
      await grantAccount(w);
      const bad = [];
      for (const f of forms) { const a = JSON.stringify(await w.e.listColdFor(AG, f)), b = JSON.stringify(w.e.listFor(AG, f)); if (a !== b || /"archive"/.test(a)) bad.push({ f, a: a.slice(0, 160), b: b.slice(0, 160) }); }
      const s = await w.e.searchFor(AG, 'made-up');
      return { bad, s };
    };
    const d = await dark('dark');
    ok(!d.bad.length && d.s.ok && !('older' in d.s), `no archive: listColdFor answers listFor byte for byte in ${forms.length} forms, no archive key; the search carries no older key`, d.bad);
    const ARCH = Array.from({ length: 20 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const w1 = await world('dark-noreach', { archive: ARCH, hot: HOT3 });
    await w1.e.setAgentDirectory(A, { groups: false, singles: false });
    const n1 = countReads(w1.e.store.cold);
    const l1 = await w1.e.listColdFor(AG, {}), la1 = await w1.e.listColdFor(AG, { all: true }), s1 = await w1.e.searchFor(AG, 'made-up');
    ok(JSON.stringify(l1) === JSON.stringify(w1.e.listFor(AG, {})) && JSON.stringify(la1) === JSON.stringify(w1.e.listFor(AG, { all: true })) && !('archive' in l1) && !('older' in s1) && n1.calls === 0,
      `an archive the agent can know nothing of (no grant, no rule, the directory off): the release's list (${l1.conversations.length} rows, no archive key) and search (no older key), ${n1.calls} cold reads (r9231 (2))`, n1.names);
    const w2 = await world('dir-default', { archive: ARCH, hot: HOT3 });
    const n2 = countReads(w2.e.store.cold);
    const l2 = await w2.e.listColdFor(AG, {});
    const plainReads = n2.calls;
    const la2 = await w2.e.listColdFor(AG, { all: true });
    const req = la2.conversations.filter((c) => c.level === 'requestable');
    ok(JSON.stringify(l2) === JSON.stringify(w2.e.listFor(AG, {})) && plainReads === 0 && req.length === 23 && req.filter((c) => c.older).length === 20 && req.every((c) => c.directory === true && !('unread' in c)),
      `the directory on (its default): a plain list reads nothing (${plainReads} cold reads — the list's own hot rule: the directory counts only with --all); list --all names the ${req.filter((c) => c.older).length} older group threads as requestable beside the 3 hot ones, as the release names hot ones`);
    const dr = await dark('dark-red', accessCopy('always-archive', [['    if (!K.length) return release();\n', '    if (!K.length) return { ...release(), archive: { listed: true } };\n', 'a copy that always adds the archive key']]));
    ok(dr.bad.length === forms.length, `RED (a copy that always adds the archive key): ${dr.bad.length} of ${forms.length} forms differ from the release`, dr.bad.map((x) => x.f));
  }

  console.log('② THE PAGES: 30 hot threads among 300 older ones — the walk equals the same 330 threads all hot');
  {
    const ARCH = Array.from({ length: 300 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 10000));
    const HOT = Array.from({ length: 30 }, (_, j) => th(`hot_${j}`, `Made-up hot thread ${j}`, T0 - DAY - j * 100000 - 5000));   // interleaved, no tie
    const w = await world('pages', { archive: ARCH, hot: HOT });
    const wh = await world('pages-hot', { cold: false, hot: [...HOT, ...ARCH] });
    await grantAccount(w); await grantAccount(wh);
    const m = await awalk(w.e), h = hwalk(wh.e);
    const proj = (c) => JSON.stringify({ key: c.key, title: c.title, kind: c.kind, level: c.level, lastAt: c.lastAt, access: c.access });
    const samePages = m.pages.length === h.pages.length && m.pages.every((p, i) => JSON.stringify(p.conversations.map(proj)) === JSON.stringify(h.pages[i].conversations.map(proj)));
    const olderKeys = new Set(ARCH.map((x) => `${A}/${x.id}`));
    const marked = m.pages.flatMap((p) => p.conversations).every((c) => !!c.older === olderKeys.has(c.key));
    const all = [...HOT, ...ARCH].map((x) => ({ key: `${A}/${x.id}`, lastAt: x.lastAt })).sort(pageOrder).map((x) => x.key);
    const p1 = m.pages[0] || {};
    ok(!m.failed && !m.unended && samePages && marked && JSON.stringify(m.keys) === JSON.stringify(all) && !m.pages[m.pages.length - 1].next,
      `${m.pages.length} pages, ${m.keys.length} rows: every page's rows equal the all-hot page's (key, title, kind, level, time, access), ${[...olderKeys].length} older rows marked older, none twice, the walk ends`, { m: m.keys.length, h: h.keys.length, pages: [m.pages.length, h.pages.length] });
    ok(p1.more === 30 && p1.moreOlder === true && h.pages[0].more === 130 && JSON.stringify(p1.archive) === JSON.stringify({ listed: true, more: true }),
      `page one's more: ${p1.more} — the rows this request read and did not show, plus a mark for what it did not read (the all-hot list says ${h.pages[0].more}; the archive's kept count is never a number here, r9231 (4))`);
    const r = await awalk((await world('pages-red', { archive: ARCH, hot: HOT, eng: accessCopy('stays-hot', [STAYS_HOT]) }).then(async (x) => { await grantAccount(x); return x; })).e);
    ok(r.keys.length === 30, `RED (the list that stays hot): the walk ends at its ${r.keys.length} hot rows`);
  }

  console.log('③ ONE ORDER: a run of equal times across a page\'s edge, hot and older — every thread once, in order');
  {
    const TT = T0 - 500000;
    const HOT = [...Array.from({ length: 196 }, (_, k) => th(`hot_d${String(k).padStart(3, '0')}`, `Made-up hot thread d${k}`, T0 - 1000 - k * 1000)),
      ...[7, 6, 5, 4, 3, 2, 1, 0].map((k) => th(`hot_t${k}`, `Made-up hot thread t${k}`, TT))];   // born in the reverse of their keys' order
    const ARCH = [...[0, 1, 2, 3].map((k) => th(`old_t${k}`, `Made-up archived thread t${k}`, TT)), ...Array.from({ length: 10 }, (_, k) => th(`old_x${k}`, `Made-up archived thread x${k}`, TT - (k + 1) * 1000))];
    const leg = async (tag, eng) => { const w = await world(tag, { archive: ARCH, hot: HOT, eng }); await grantAccount(w); return awalk(w.e); };
    const want = [...HOT, ...ARCH].map((x) => ({ key: `${A}/${x.id}`, lastAt: x.lastAt })).sort(pageOrder).map((x) => x.key);
    const r = await leg('ties');
    ok(!r.failed && JSON.stringify(r.keys) === JSON.stringify(want) && r.pages.length === 2, `${r.keys.length} threads over ${r.pages.length} pages: every one once, in the person's list's order (newest first, a tie by key) — a tie run of 12 across the edge`, r.keys.filter((k) => /_t\d/.test(k)));
    const rr = await leg('ties-red', accessCopy('index-tie', [["    const tie = order === 'page' ? keyBefore : null;\n", '    const tie = null;\n', 'the hot tie in the index\'s own order']]));
    const lost = want.filter((k) => !rr.keys.includes(k));
    ok(lost.length > 0, `RED (the hot page's tie in the index's own order): ${lost.length} threads never listed (${lost.join(', ')})`);
  }

  console.log('④ A RULE THAT FITS ONLY OLDER THREADS: never decided from the hot rows; a withheld stretch is never the end; no count');
  {
    const ARCH = [...Array.from({ length: 240 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000)),
      ...Array.from({ length: 10 }, (_, k) => th(`ops_${k}`, `Ops archived thread ${k}`, T0 - DAY - (240 + k) * 1000))];
    const HOT = [th('hot_0', 'Made-up hot thread 0', T0 - 1000), th('hot_1', 'Made-up hot thread 1', T0 - 2000), th('hot_2', 'Made-up hot thread 2', T0 - 3000)];
    const leg = async (tag, eng) => {
      const w = await world(tag, { archive: ARCH, hot: HOT, eng });
      await w.e.setAgentDirectory(A, { groups: false, singles: false });
      const g = await grantRule(w, 'Ops');
      const walk = await awalk(w.e);
      const s = await w.e.searchFor(AG, 'archived');
      return { g, walk, s };
    };
    const r = await leg('rule-older');
    const [p1, p2] = r.walk.pages;
    const t1 = JSON.stringify(p1 || {});
    const opsKeys = Array.from({ length: 10 }, (_, k) => `${A}/ops_${k}`);
    ok(!!(r.g && r.g.ok) && p1 && p1.conversations.length === 0 && p1.stretchWithheld === true && /^older~fake-poll~\d+~\d+$/.test(String(p1.next)) && !/arch_|Made-up archived/.test(t1) && p1.more === 0 && p1.moreRequestable === 0,
      `page one: no row, NOT the end — «${p1 && p1.next}» (a place: no id, title or time of a withheld thread), stretchWithheld, more ${p1 && p1.more} (r9231 (5) (1))`, t1.slice(0, 400));
    ok(r.walk.pages.length === 2 && JSON.stringify(r.walk.keys) === JSON.stringify(opsKeys) && p2.conversations.every((c) => c.older === true && /^Ops archived thread \d$/.test(c.title)) && !p2.next && JSON.stringify(p2.archive) === JSON.stringify({ listed: true }),
      `page two: the ${r.walk.keys.length} older threads the rule fits, marked older, and the true end (r9231 (2): the rule knows the account though no hot row fits it)`);
    const st = JSON.stringify(r.s);
    ok(r.s.ok && r.s.results.length === 10 && r.s.results.every((x) => x.older && x.match === 'title' && x.text === '') && r.s.hiddenMatch === true && r.s.older && r.s.older.state === 'done' && !/arch_|Made-up archived/.test(st) && !/24\d|250/.test(st.replace(/"at":\d+/g, '')),
      `the search «archived»: the ${r.s.results.length} threads by title, the 240 withheld ones a hidden yes and nothing more — no title, no key, no count (r9231 (1)); older mail «${r.s.older && r.s.older.state}»`, st.slice(0, 300));
    const rh = await leg('rule-older-red-hot', accessCopy('from-hot', [FROM_HOT]));
    ok(rh.walk.keys.length === 0 && !rh.s.results.length, `RED (a copy deciding from the hot rows): ${rh.walk.keys.length} of the 10 listed, ${rh.s.results.length} found`);
    // C5 unit C's follow (r9765 (g)): the reach is judged twice — in the slices, and once more after the last one — the copy skips both
    const rs = await leg('rule-older-red-reach', accessCopy('no-reach', [['        if (ACL.canSee(reach.level)) vis.push({ rec: x.rec, en, reach });\n', '        if (true) vis.push({ rec: x.rec, en, reach });\n', 'a reach check skipped'],
      ['if (ACL.canSee(reach.level)) v2.push({ ...c, rec, reach });', 'if (true) v2.push({ ...c, rec, reach });', 'the second judging\'s reach check skipped']]));
    const leaked = rs.walk.pages.flatMap((p) => p.conversations).filter((c) => /arch_/.test(c.key));   // listed in any row (a hidden reach builds a directory row)
    ok(leaked.length > 0, `RED (a reach check skipped): ${leaked.length} withheld threads listed`);
    const re = await leg('rule-older-red-end', accessCopy('stretch-ends', [['    else if (!lastVis && moreOlder) {\n', '    else if (false) {\n', 'a withheld stretch that ends the list']]));
    ok(re.walk.keys.length === 0 && re.walk.pages.length === 1, `RED (a withheld stretch that ends the list): the walk ends on page one, ${re.walk.keys.length} of the 10 listed`);
    const rk = await leg('rule-older-red-count', accessCopy('kept-count', [['    const more = (Number(hot.more) || 0) + pv.left.length,', '    const more = (Number(hot.more) || 0) + pv.left.length + K.reduce((s, x) => s + ((store.cold.counts(x.id) || {}).live || 0), 0),', 'more from the archive\'s kept count']]));
    ok(rk.walk.pages[0] && rk.walk.pages[0].more === 250, `RED (more from the archive's kept count): page one says ${rk.walk.pages[0] && rk.walk.pages[0].more} more — a number over threads the agent may never see`);
  }

  console.log('⑤ THE CUT: hot threads the rule shows, older than every older line — the page never passes lines it did not read');
  {
    const ARCH = [...Array.from({ length: 240 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000)),
      ...Array.from({ length: 10 }, (_, k) => th(`ops_${k}`, `Ops archived thread ${k}`, T0 - DAY - (240 + k) * 1000))];
    const HOT = Array.from({ length: 5 }, (_, k) => th(`opshot_${k}`, `Ops hot thread ${k}`, T0 - 2 * DAY - k * 1000));
    const want = [...Array.from({ length: 10 }, (_, k) => `${A}/ops_${k}`), ...Array.from({ length: 5 }, (_, k) => `${A}/opshot_${k}`)];
    const leg = async (tag, eng) => { const w = await world(tag, { archive: ARCH, hot: HOT, eng }); await w.e.setAgentDirectory(A, { groups: false, singles: false }); await grantRule(w, 'Ops'); return awalk(w.e); };
    const r = await leg('cut');
    ok(!r.failed && JSON.stringify(r.keys) === JSON.stringify(want) && r.pages[0].conversations.length === 0 && r.pages[0].stretchWithheld === true && r.pages[0].more === 5,
      `page one holds back the 5 hot threads below the lines it did not read (more ${r.pages[0].more}, a place onward); the walk: ${r.keys.length} threads in order`, r.keys);
    const rr = await leg('cut-red', accessCopy('no-cut', [['(keep.length < LIST_FOR_MAX && x.lastAt > cut && kk(x) ? keep : left)', '(keep.length < LIST_FOR_MAX ? keep : left)', 'a merge with no cut']]));
    ok(rr.keys.length === 5, `RED (a merge with no cut): the walk lists the ${rr.keys.length} hot threads and ends past the ten older ones`, rr.keys);
  }

  console.log('⑥ MAIL: singles off — an older hit it may not see is existence only; singles on — list --all names older threads');
  {
    const was = FAKE.fakePoll.caps.directoryClass;
    FAKE.fakePoll.caps.directoryClass = 'single';   // the mail kind's directory class (gmail.js declares 'single'; a stand-in, this leg only)
    try {
      const ARCH = [th('ops_0', 'Ops archived mail 0', T0 - DAY), ...Array.from({ length: 20 }, (_, i) => th(`mail_${i}`, `Made-up archived mail ${i}`, T0 - DAY - (i + 1) * 1000))];
      const HOT = [th('hot_0', 'Made-up hot mail 0', T0 - 1000)];
      const leg = async (tag, eng) => {
        const w = await world(tag, { archive: ARCH, hot: HOT, eng });
        await grantRule(w, 'Ops');
        const off = { s: await w.e.searchFor(AG, 'archived'), all: await w.e.listColdFor(AG, { all: true }) };
        await w.e.setAgentDirectory(A, { groups: false, singles: true });
        const on = { all: await w.e.listColdFor(AG, { all: true }), plain: await w.e.listColdFor(AG, {}) };
        return { off, on };
      };
      const r = await leg('mail');
      const so = JSON.stringify(r.off.s);
      ok(r.off.s.results.length === 1 && r.off.s.results[0].key === `${A}/ops_0` && r.off.s.hiddenMatch === true && !/mail_|Made-up archived mail/.test(so) && r.off.all.conversations.length === 1,
        `singles off: the search shows the one thread the rule fits; the 20 others a hidden yes — no title, no id, no count; list --all lists ${r.off.all.conversations.length} (no older subject named)`, so.slice(0, 300));
      const req = r.on.all.conversations.filter((c) => c.level === 'requestable');
      ok(req.length === 21 && req.filter((c) => c.older).length === 20 && req.every((c) => c.directory === true && /^Made-up (archived|hot) mail \d+$/.test(c.title)) && r.on.plain.conversations.length === 1,
        `singles on: list --all names the ${req.filter((c) => c.older).length} older threads (and the hot one) as requestable, titles through the belt; the plain list still ${r.on.plain.conversations.length}`);
      const rr = await leg('mail-red', accessCopy('every-match', [
        ['seen: (rec, en) => ACL.canSee(reachOf(rec, en).level) });', 'seen: () => true });', 'the judge lets every match through'],
        ['        if (!ACL.canSee(reachFor(ctx, rec, en).level)) { hidden.match = true; continue; }\n        results.push({ key: agentId(en.key)', '        if (false) { hidden.match = true; continue; }\n        results.push({ key: agentId(en.key)', 'the reach after the await skipped'],
      ]));
      ok(rr.off.s.results.length === 21, `RED (a copy whose judge lets every match through, both its checks): ${rr.off.s.results.length} titles returned, the withheld subjects among them`);
    } finally { FAKE.fakePoll.caps.directoryClass = was; }
  }

  console.log('⑦ A PERSON\'s ASK IS NEVER HELD BY AGENTS: the agents\' share full — a person starts at once; the line full — an agent gives way');
  {
    const ARCH = Array.from({ length: 21 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const leg7 = async (tag, eng) => {
      const w = await world(tag, { archive: ARCH, per: 7, eng });
      await grantMany(w, 11);   // r9321 F5: one conversation holds two waiting places — ten agents, ten conversations
      let open; const gate = new Promise((z) => { open = z; }); const real = w.e.store.cold.scanSteps; w.e.store.cold.scanSteps = async (...x) => { await gate; return real(...x); };
      const st = () => w.e.searchStats();
      const person = (who) => { const a = { view: 'all', q: 'made-up', who, older: 'wait', limit: 200 }; return w.e.rowsCold(a, w.e.rows(a)); };
      const out = {};
      try {
        const agents = Array.from({ length: 10 }, (_, k) => w.e.searchFor(agentN(k), `made-up ${k}`));
        for (let i = 0; i < 2000 && st().agentsRunning + st().agentsWaiting < 10; i++) await turns(1);
        out.share = { running: st().agentsRunning, waiting: st().agentsWaiting };
        const p11 = w.e.searchFor(agentN(10), 'made-up eleven');
        out.eleventh = await Promise.race([p11, turns(200).then(() => null)]);
        const c1 = person('p1');
        out.personStarted = !!(c1.search && c1.search.started);
        out.runningAfter = st().running;
        const persons = [c1, person('p2')];   // four running: two agents, two persons
        for (let k = 3; k <= 10; k++) persons.push(person(`p${k}`));   // eight persons wait — ahead of the eight agents
        out.full = { running: st().running, waiting: st().waiting };
        const c11 = person('p11');   // the line full: the newest waiting agent ask gives way
        persons.push(c11);
        out.lastPerson = c11.search ? (c11.search.ended ? 'ended' : 'queued') : (c11.answer && c11.answer.archive && c11.answer.archive.state);
        out.agentsWaitingAfter = st().agentsWaiting;
        open();
        const ag = await Promise.all(agents);
        out.agentStates = ag.map((x) => x.older && x.older.state);
        await Promise.all(persons.map((c) => (c.search ? w.e.rowsMerged(c) : null)));
        await p11;
      } finally { open(); }
      return out;
    };
    const r = await leg7('share');
    ok(r.share.running === 2 && r.share.waiting === 8 && r.eleventh && r.eleventh.older && r.eleventh.older.state === 'busy' && r.eleventh.older.code === 'older-search-busy',
      `the agents' share full: ${r.share.running} running, ${r.share.waiting} waiting; the 11th agent told «${r.eleventh && r.eleventh.older && r.eleventh.older.state}» by its closed code [${r.eleventh && r.eleventh.older && r.eleventh.older.code}]`, r.share);
    ok(r.personStarted === true && r.runningAfter === 3, `a person's ask STARTS at once beside them (${r.runningAfter} running) — never behind the agents' asks (r9231 (3))`);
    ok(r.full.running === 4 && r.full.waiting === 16 && r.lastPerson === 'queued' && r.agentsWaitingAfter === 7 && r.agentStates.filter((s) => s === 'busy').length === 1 && r.agentStates.filter((s) => s === 'done').length === 9,
      `the whole line full (${r.full.running} running, ${r.full.waiting} waiting): the next person is ${r.lastPerson}, the newest waiting agent ask is told busy (${r.agentsWaitingAfter} agents wait; the ten agents' answers: ${r.agentStates.filter((s) => s === 'busy').length} busy, ${r.agentStates.filter((s) => s === 'done').length} done)`, r.agentStates);
    const ONE = [['  const AGENT_SCANS_MAX = 2;\n', '  const AGENT_SCANS_MAX = 4;\n', 'one shared line (running)'], ['  const AGENT_WAIT_MAX = 8;\n', '  const AGENT_WAIT_MAX = 16;\n', 'one shared line (waiting)'],
      ['    if (S.agent) scanQueue.push(S);\n    else { const i = scanQueue.findIndex((x) => x.agent); if (i < 0) scanQueue.push(S); else scanQueue.splice(i, 0, S); }\n', '    scanQueue.push(S);\n', 'no place ahead for a person']];
    let src = ENG_SRC;
    for (const [f, t, n] of ONE) src = anchored(src, f, t, n);
    const rr = await leg7('share-red', MC.load(ENG_REL, src, 'one-line'));
    ok(rr.personStarted === false, `RED (one shared line): the person's ask waits behind the agents' scans (started: ${rr.personStarted}, ${rr.runningAfter} running)`, rr.share);
  }

  console.log('⑧ search --full over an archived account says older mail was searched by title only');
  {
    const ARCH = Array.from({ length: 7 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const HOT = [th('hot_0', 'Made-up hot thread 0', T0 - 1000)];
    const leg = async (tag, o, eng) => { const w = await world(tag, { ...o, eng }); await grantAccount(w); return w.e.searchFor(AG, 'made-up', { full: true, adapterId: A }); };
    const r = await leg('full', { archive: ARCH, hot: HOT });
    const r0 = await leg('full-none', { hot: HOT });
    ok(r.ok && r.older && r.older.searched === 'title-only' && r0.ok && !('older' in r0), `--full over an archived account: older ${JSON.stringify(r.older)}; over one with no archive: no older key (r9231 (6))`, { r: r.code || r.note, r0: r0.code || r0.note });
    const rr = await leg('full-red', { archive: ARCH, hot: HOT }, accessCopy('full-silent', [["...(olderTitleOnly ? { older: { searched: 'title-only' } } : {})", '', 'a --full silent on older mail']]));
    ok(rr.ok && !('older' in rr), 'RED (a copy without the words): --full silent on older mail');
  }

  console.log('⑨ THE WORDS AND THE MAKER');
  {
    const CLI = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf8'), RT = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
    ok(CLI.includes("[${o.code || 'older-search-busy'}] — ask again in a moment)") && CLI.includes('nothing of this stretch of older mail is yours to see — the list goes on: ${nx}') && CLI.includes('older mail is searched by title only'),
      'the CLI says the busy code with «ask again», the withheld stretch with its next page, --full\'s title-only road');
    ok(/code === 'cold-gone' \|\| code === 'older-place-moved' \? 410/.test(RT), 'the route answers a place no longer in the generation 410 (named, gone as a removal is — never a retry-able code, never a bare failure)');
    const body = (name) => { const i = ACC_SRC.indexOf(`function ${name}(`); return i < 0 ? '' : ACC_SRC.slice(i, ACC_SRC.indexOf('\n  }\n', i)); };
    const makers = (ACC_SRC.match(/level: 'requestable', directory: true/g) || []).length;
    ok(makers === 1 && /out\.push\(agentRowOf\(ctx, rec, en, reach, t\)\)/.test(body('listFor')) && /agentRowOf\(ctx, x\.c\.rec, x\.c\.en, x\.c\.reach, t0, \{ older: true, kept \}\)/.test(body('listColdFor')),
      `ONE row maker: the requestable row is built in ${makers} place; listFor and listColdFor both build through agentRowOf (r9231 (7))`);
  }

  console.log('⑪ (r9321 F1) REACH ANEW FOR THE HOT HITS AFTER THE OLDER WAIT: a grant taken away while the agents\' scan waits gives nothing');
  {
    const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
    const ARCH = Array.from({ length: 21 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    // r11563 (主开发, lane bl-tests-chrome by a named exception): THE SCENE is the agents' scan RUNNING and HELD at its gate when the
    // grant is taken away. Its wait stands on that condition — the scan reaching its gate: the store's scanSteps, called only from the
    // engine's runScan after its running count rose — bounded in TIME (SCENE_MS), never a count of loop turns: on a gate run at load 6
    // the 2000 turns ran out before the scan began (0 running) and the product's right answer read as its red. A scene not formed in
    // the bound is said NOT FORMED by name and formed ONCE more on a world of its own; a second miss is a red of the SCENE, never of the
    // product (whose answer is then not judged). `formWithin` is the bound (its control below plants a gate that is never reached).
    const SCENE_MS = 10000;
    const leg = async (tag, eng, { formWithin = SCENE_MS, gateReached = true } = {}) => {
      const w = await world(tag, { archive: ARCH, per: 7, hot: [th('hot_0', 'Made-up hot thread 0', T0 - 1000)], eng });
      await grantAccount(w);
      await w.e.store.appendRecords(A, 'hot_0', [makeRecord({ adapterId: A, convId: 'hot_0', vendorId: 'hot_0-m', at: T0 - 1000, author: { id: 'u1', name: 'userW' }, text: 'a needle in a made-up thread', mentions: [], attachments: [] })]);
      const base = await w.e.searchFor(AG, 'needle');
      let open, reached; const gate = new Promise((z) => { open = z; }), atGate = new Promise((z) => { reached = z; }); const real = w.e.store.cold.scanSteps;
      w.e.store.cold.scanSteps = async (...x) => { if (gateReached) reached(); await gate; return real(...x); };
      let after = null, running = 0, revoked = null, formedMs = null, why = null, bound = null;
      try {
        const t0 = Date.now(), p = w.e.searchFor(AG, 'needle');
        const at = await Promise.race([atGate.then(() => 'gate'), new Promise((z) => { bound = setTimeout(z, formWithin, 'bound'); })]);
        clearTimeout(bound);
        running = w.e.searchStats().agentsRunning;
        if (at !== 'gate' || running < 1) {
          why = `the agents' scan had not reached its gate ${Date.now() - t0} ms after the ask (its bound ${formWithin} ms; ${running} running)`;
          open(); await p;   // the scan let go: nothing judged on a scene that did not form
          return { formed: false, why };
        }
        formedMs = Date.now() - t0;
        revoked = await w.e.setGrain(A, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: 'agent-9', name: 'Other' }, authority: 'draft' }] });   // the person hands the account to another agent while the older scan waits
        open();
        after = await p;
      } finally { clearTimeout(bound); open(); }
      const hot = (r) => (r && r.results ? r.results.filter((x) => x.key === `${A}/hot_0`) : []);
      return { formed: true, formedMs, base: hot(base), after: hot(after), afterText: JSON.stringify(after), running, revoked };
    };
    /** the scene formed, or said NOT FORMED by name and formed once more (each try its own world) → the try that formed, or the second miss */
    const formed = async (tag, eng, o) => { const a = await leg(tag, eng, o); if (a.formed) return a; if (!o || !o.quiet) console.log(`  · NOT FORMED (⑪ ${tag}): ${a.why} — formed once more`); const b = await leg(`${tag}-again`, eng, o); return b.formed ? b : { ...b, first: a.why }; };
    const sceneRed = (tag, x) => ok(false, `NOT FORMED, twice — the scene, never the product (⑪ ${tag}: its answer is not judged): ${x.first}; again: ${x.why}`);
    const r = await formed('hot-reach');
    if (!r.formed) sceneRed('hot-reach', r);
    else ok(r.base.length === 1 && r.running === 1 && !!(r.revoked && r.revoked.ok) && r.after.length === 0 && !/needle/.test(r.afterText),
      `the hot hit before (${r.base.length}); the grant taken away while the agents' scan waited (${r.running} running, at its gate ${r.formedMs} ms after the ask): the answer after the wait holds ${r.after.length} hot hits and none of the thread's text`, r.afterText.slice(0, 300));
    const rr = await formed('hot-reach-red', accessCopy('hot-not-again', [['        if (!still.get(k)) results.splice(i, 1);\n', '', 'the hot hits not judged again']]));
    if (!rr.formed) sceneRed('hot-reach-red', rr);
    else ok(rr.after.length === 1 && /needle/.test(rr.afterText), `RED (today's code: the hot hits judged once, before the wait): the thread's text handed after the grant was taken away (${rr.after.length} hit)`);
    // r11563 THE SCENE'S OWN ROAD, its control: a scan whose gate is never reached (planted) is said NOT FORMED at its bound and formed
    // once more; the second miss answers the scene's words — the product's answer never judged (no grant taken, no answer read)
    const nf = await formed('hot-reach-unformed', null, { formWithin: 200, gateReached: false, quiet: true });
    ok(nf.formed === false && /^the agents' scan had not reached its gate \d+ ms after the ask \(its bound 200 ms; \d+ running\)$/.test(nf.first || '') && /its bound 200 ms/.test(nf.why || '') && nf.after === undefined,
      'THE SCENE\'S ROAD (r11563): a scene that does not form in its bound is said NOT FORMED and formed once more; a second miss is the scene\'s, and no answer of the product is judged', { first: nf.first, why: nf.why });
  }

  /** the segment file of number n under a world's folder (the suite's own scratch folder) */
  const segFile = (tag, n) => { const name = `seg-${String(n).padStart(6, '0')}.vsc`; for (const rel of fs.readdirSync(path.join(ROOT, tag), { recursive: true })) if (path.basename(String(rel)) === name) return path.join(ROOT, tag, String(rel)); return null; };
  /** the store's line read failing ONCE (EIO: a disk's own error, never a verdict on the bytes) */
  const failOnce = (cold) => { const real = cold.linesAt; let left = 1; cold.linesAt = (...x) => { if (left-- > 0) return Promise.reject(Object.assign(new Error('a read failed'), { code: 'EIO' })); return real(...x); }; };
  console.log('⑫ (r9321 F2 F3 F4) NOT READ IS SAID AS NOT READ — a torn segment mid-walk is passed; a read that failed is «cannot be read now»');
  {
    const ARCH = Array.from({ length: 450 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const w = await world('torn-walk', { archive: ARCH, per: 50 });
    await grantAccount(w);
    const p1 = await w.e.listColdFor(AG, {});
    fs.rmSync(segFile('torn-walk', 4));   // the segment of arch_200 … arch_249, its file gone after page one (damage made by hand)
    const rest = [];
    let before = p1.next, p2 = null, pages = 1;
    for (let k = 0; k < 10 && before; k++) { const r = await w.e.listColdFor(AG, { before }); if (!r.ok) { rest.push(r); break; } if (!p2) p2 = r; rest.push(...r.conversations.map((c) => c.key)); before = r.next; pages++; }
    const want = ARCH.filter((_, i) => i < 200 || i >= 250).map((x) => `${A}/${x.id}`);
    const got = [...p1.conversations.map((c) => c.key), ...rest];
    ok(JSON.stringify(got) === JSON.stringify(want) && pages === 3 && p2 && p2.archive && p2.archive.unread === true,
      `a segment torn in the MIDDLE of the walk: ${pages} pages, ${got.length} threads (the torn segment's 50 out), each once, the walk ends; the page over it says some older threads could not be read`, got.length);
    // a stretch's PLACE inside a segment found torn (the rule scene of ④), and a read that FAILED behind a place and behind a shown row
    const RULE = [...Array.from({ length: 240 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000)), ...Array.from({ length: 10 }, (_, k) => th(`ops_${k}`, `Ops archived thread ${k}`, T0 - DAY - (240 + k) * 1000))];
    const place = async (tag, eng, harm) => {
      const x = await world(tag, { archive: RULE, per: 50, eng });
      await x.e.setAgentDirectory(A, { groups: false, singles: false });
      await grantRule(x, 'Ops');
      const q1 = await x.e.listColdFor(AG, {});
      harm(x, tag);
      const q2 = await x.e.listColdFor(AG, { before: q1.next });
      const q3 = q2.ok ? null : await x.e.listColdFor(AG, { before: q1.next });   // asked again
      return { place: q1.next, q2, q3 };
    };
    const torn = await place('torn-place', null, (x, tag) => fs.rmSync(segFile(tag, 3)));
    ok(/^older~fake-poll~3~\d+$/.test(String(torn.place)) && torn.q2.ok && torn.q2.conversations.length === 10 && torn.q2.conversations.every((c) => /^Ops archived/.test(c.title)),
      `a stretch's place «${torn.place}» inside a segment found torn since: the walk passes it — the next page lists the 10 threads (never 410, never a loop)`, torn.q2 && torn.q2.code);
    const failed = await place('failed-place', null, (x) => failOnce(x.e.store.cold));
    ok(!failed.q2.ok && failed.q2.code === 'archive-unreadable' && /cannot be read now/.test(failed.q2.error) && failed.q3 && failed.q3.ok && failed.q3.conversations.length === 10,
      `a read that FAILED behind a place: «${failed.q2.code}» (${failed.q2.error}) — asked again, the page`, failed.q2);
    const TODAY = [['          if (store.cold.tornSeg(rec.id, Number(m[2]))) {\n            // C5\'s follow (主开发 r9483 required 7): INSIDE A LONG RUN «every key at that time» would jump the rest of the run — the place keeps\n            // its spot by the order the reader keeps for the run (its key, never handed out); that order gone: the place moved, said so\n            if (store.cold.runAt(rec.id, at.lastAt)) {\n              const k = await store.cold.runKeyOf(rec.id, at.gen, at.lastAt, at.ord).catch(() => null);\n              if (k) return { cur: { lastAt: Number(at.lastAt) || 0, key: k } };\n              // r9640 (2): no live line is left at that run\'s time (its segments torn) — nothing of it is skipped by passing it whole\n              return store.cold.runGone(rec.id, at.lastAt) ? { cur: { lastAt: Number(at.lastAt) || 0, key: \'\\uffff\' } } : { refusal: PLACE_MOVED };\n            }\n            return { cur: { lastAt: Number(at.lastAt) || 0, key: \'\\uffff\' } };\n          }\n          return { refusal: NOT_READ };\n', '          return { refusal: PLACE_MOVED };\n', "today's place: every unread line «packed again»"]];
    const tr = await place('torn-place-red', accessCopy('place-today', TODAY), (x, tag) => fs.rmSync(segFile(tag, 3)));
    const fr = await place('failed-place-red', accessCopy('place-today-2', TODAY), (x) => failOnce(x.e.store.cold));
    ok(!tr.q2.ok && tr.q2.code === 'older-place-moved' && !fr.q2.ok && fr.q2.code === 'older-place-moved', `RED (today's code): a torn segment behind a place answers «${tr.q2.code}» and a failed read «${fr.q2.code}» — the wrong door both`);
    const shown = async (tag, eng) => {
      const x = await world(tag, { archive: ARCH.slice(0, 300), per: 50, eng });
      await grantAccount(x);
      const s1 = await x.e.listColdFor(AG, {});
      failOnce(x.e.store.cold);
      return { next: s1.next, s2: await x.e.listColdFor(AG, { before: s1.next }) };
    };
    const sh = await shown('failed-shown');
    ok(sh.next === `${A}/arch_199` && !sh.s2.ok && sh.s2.code === 'archive-unreadable', `a read that FAILED behind a shown older row's key (${sh.next}): «${sh.s2.code}», never the uniform not-found`);
    const shr = await shown('failed-shown-red', accessCopy('shown-today', [["      if (!row) return store.cold.tornSeg(rec.id, p.seg) ? { cur: { lastAt: Number(at.lastAt) || 0, key: bk } } : { refusal: NOT_READ };   // r9321 F2: not read is said\n      if (String(row.key) !== bk) return { refusal: ACL.notFound() };\n", "      if (!row || String(row.key) !== bk) return { refusal: ACL.notFound() };\n", "today's shown row: a failed read the uniform not-found"]]));
    ok(!shr.s2.ok && shr.s2.code === 'not-found', `RED (today's code): the failed read behind a shown row answers «${shr.s2.code}»`);
    const PSRC = fs.readFileSync(path.join(REPO, ACC_REL), 'utf8');
    ok(PSRC.includes("error: 'the older mail at that place can no longer be read: list again from the start'"), 'the 410 words (r9321 F3): «the older mail at that place can no longer be read: list again from the start»');
  }

  console.log('⑬ (r9321 F4) DARK, the store NEVER started: both doors answer the release\'s');
  {
    const HOT3 = [th('hot_0', 'Made-up hot thread 0', T0 - 5000), th('hot_1', 'Made-up hot thread 1', T0 - 6000), th('hot_2', 'Made-up hot thread 2', T0 - 7000)];
    const forms = [{}, { all: true }, { before: `${A}/hot_0` }, { beforeAt: String(T0 - 5500) }, { before: 'older~fake-poll~0~0' }];
    const dark = async (tag, eng) => {
      const w = await world(tag, { cold: false, hot: HOT3, eng });
      await grantAccount(w);
      const bad = [];
      for (const f of forms) { const a = JSON.stringify(await w.e.listColdFor(AG, f)), b = JSON.stringify(f.before && String(f.before).startsWith('older~') ? ACLmod.notFound() : w.e.listFor(AG, f)); if (a !== b || /"archive"|"older"/.test(a)) bad.push({ f, a: a.slice(0, 120), b: b.slice(0, 120) }); }
      const s = await w.e.searchFor(AG, 'made-up');
      return { bad, s };
    };
    const d = await dark('never-started');
    ok(!d.bad.length && d.s.ok && !('older' in d.s), `the store never started: listColdFor answers listFor byte for byte in ${forms.length} forms (a place the uniform not-found), the search no older key`, d.bad);
    const dr = await dark('never-started-red', accessCopy('always-archive-2', [['    if (!K.length) return release();\n', '    if (!K.length) return { ...release(), archive: { listed: true } };\n', 'a copy that always adds the archive key']]));
    ok(dr.bad.length === forms.length, `RED (a copy that always adds the archive key): ${dr.bad.length} of ${forms.length} forms differ`);
  }

  console.log('⑭ (r9321 F4) A ROW\'s GRANT TAKEN AWAY BETWEEN TWO PAGES, and a FORGED place outside the agent\'s reach: the uniform not-found');
  {
    const ARCH = Array.from({ length: 300 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const leg = async (tag, eng) => {
      const w = await world(tag, { archive: ARCH, per: 50, hot: [th('hot_0', 'Made-up hot thread 0', T0 - 1000)], eng });
      await w.e.setAgentDirectory(A, { groups: false, singles: false });
      const r1 = await grantRule(w, 'archived'), r2 = await grantRule(w, 'hot');
      const p1 = await w.e.listColdFor(AG, {});
      const rm = await w.e.removePattern(A, r1.grain.id);   // the rule that showed the older rows taken away; the other keeps the account known
      const p2 = await w.e.listColdFor(AG, { before: p1.next });
      const forged = await w.e.listColdFor(AG, { before: 'older~fake-push~0~0' });
      return { ok1: !!(r1 && r1.ok && r2 && r2.ok && rm && rm.ok !== false), next: p1.next, p2, forged };
    };
    const r = await leg('revoked');
    ok(r.ok1 && r.next === `${A}/arch_198` && !r.p2.ok && r.p2.code === 'not-found', `a shown older row (${r.next}) whose rule was taken away before the next page: «${r.p2.code}» — reach read anew at every page`, r.p2);
    ok(!r.forged.ok && r.forged.code === 'not-found', `a forged place naming an account outside the agent's reach: «${r.forged.code}»`);
    const rr = await leg('revoked-red', accessCopy('cursor-no-reach', [
      ["      if (!ACL.canSee(reachOf(rec, en).level) && !(all && directoryLists(rec, en))) return { refusal: ACL.notFound() };\n", '', 'the cursor row\'s reach skipped'],
      ['        const rec = K.find((r) => r.id === m[1]);\n', '        const rec = adapterRecords().adapters.find((r) => r.id === m[1]);\n', 'a place\'s account outside the known ones'],
    ]));
    ok(rr.p2.ok && rr.forged.code !== 'not-found', `RED (a copy that skips both checks): the next page answers (${rr.p2.ok ? `${rr.p2.conversations.length} rows` : rr.p2.code}) and the forged place «${rr.forged.code}»`);
  }

  console.log('⑮ (r9321 F4) A PERSON GOES AHEAD — each rule its own red: a released agent slot goes to the waiting person; a person\'s slot never to an agent past its share');
  {
    const ARCH = Array.from({ length: 21 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const leg = async (tag, eng, release) => {
      const w = await world(tag, { archive: ARCH, per: 7, eng });
      await grantMany(w, 10);
      const held = [], startedQ = [];
      let draining = false;
      const real = w.e.store.cold.scanSteps;
      // each scan HELD in the reader's hands until the leg lets it go; go() answers once the real scan has ended
      w.e.store.cold.scanSteps = (which, q, o) => {
        startedQ.push(String(q));
        if (draining) return real(which, q, o);
        return new Promise((z, no) => { held.push({ q: String(q), go: () => real(which, q, o).then((r) => { z(r); return r; }, (e) => { no(e); }) }); });
      };
      const st = () => w.e.searchStats();
      const person = (who) => { const a = { view: 'all', q: `made-up ${who}`, who, older: 'wait', limit: 200 }; return w.e.rowsCold(a, w.e.rows(a)); };
      const agents = Array.from({ length: 10 }, (_, k) => w.e.searchFor(agentN(k), `made-up a${k}`));
      for (let i = 0; i < 2000 && st().agentsRunning + st().agentsWaiting < 10; i++) await turns(1);
      const persons = [person('p1'), person('p2')];   // four running: two agents, two persons
      for (let i = 0; i < 2000 && held.length < 4; i++) await turns(1);   // the four running scans are in the reader's hands (held)
      if (release === 'agent') persons.push(person('p3'));   // a person waits — ahead of the eight agents
      await turns(5);
      const n0 = startedQ.length, heldNow = held.length;
      const one = held.find((h) => (release === 'agent' ? / a\d$/ : / p\d$/).test(h.q));
      if (one) { held.splice(held.indexOf(one), 1); await one.go(); }   // its scan ENDS (the reader read it); then the line gives its slot
      await turns(20);
      const next = startedQ.slice(n0), agentsRunning = st().agentsRunning;
      draining = true;
      for (const h of held.splice(0)) h.go();   // every held scan let go; new ones pass straight through
      await Promise.all(agents);
      await Promise.all(persons.map((c) => (c.search ? w.e.rowsMerged(c) : null)));
      return { next, agentsRunning, heldNow };
    };
    const a = await leg('ahead', null, 'agent');
    ok(a.heldNow === 4 && a.next.length === 1 && / p3$/.test(a.next[0]), `an agent's running scan ends while a person and eight agents wait: the next scan to start is the person's («${a.next[0]}»)`, a);
    const b = await leg('share', null, 'person');
    ok(b.heldNow === 4 && b.next.length === 0 && b.agentsRunning === 2, `a person's scan ends while only agents wait and the agents' share is full: no agent starts (${b.next.length} started, ${b.agentsRunning} agents running)`, b);
    const PUSH = anchored(ENG_SRC, '    if (S.agent) scanQueue.push(S);\n    else { const i = scanQueue.findIndex((x) => x.agent); if (i < 0) scanQueue.push(S); else scanQueue.splice(i, 0, S); }\n', '    scanQueue.push(S);\n', 'a person with no place ahead');
    const ar = await leg('ahead-red', MC.load(ENG_REL, PUSH, 'no-place-ahead'), 'agent');
    ok(ar.next.length === 1 && / a\d$/.test(ar.next[0]), `RED (a person with no place ahead, the share kept): the next scan is an agent's («${ar.next[0]}»)`, ar);
    const SHIFT = anchored(ENG_SRC, '      const i = scanQueue.findIndex((x) => !x.agent || agentScansRunning < AGENT_SCANS_MAX);\n      if (i < 0) break;\n      const S = scanQueue.splice(i, 1)[0];\n', '      const S = scanQueue.shift();\n', 'the next scan a plain shift');
    const br = await leg('share-red', MC.load(ENG_REL, SHIFT, 'plain-shift'), 'person');
    ok(br.agentsRunning === 3, `RED (the next scan a plain shift): an agent starts past its share (${br.agentsRunning} agents running)`, br);
  }

  console.log('⑯ (r9321 F5) ONE CONVERSATION HOLDS AT MOST TWO of the agents\' eight waiting places');
  {
    const ARCH = Array.from({ length: 21 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const leg = async (tag, eng) => {
      const w = await world(tag, { archive: ARCH, per: 7, eng });
      await grantMany(w, 4);
      let open; const gate = new Promise((z) => { open = z; }); const real = w.e.store.cold.scanSteps;
      w.e.store.cold.scanSteps = async (...x) => { await gate; return real(...x); };
      const st = () => w.e.searchStats();
      const out = {};
      try {
        const run2 = [w.e.searchFor(agentN(2), 'made-up r0'), w.e.searchFor(agentN(2), 'made-up r1')];   // the agents' running share, held
        for (let i = 0; i < 2000 && st().agentsRunning < 2; i++) await turns(1);
        const mine = [w.e.searchFor(agentN(1), 'made-up m0'), w.e.searchFor(agentN(1), 'made-up m1')];
        for (let i = 0; i < 2000 && st().agentsWaiting < 2; i++) await turns(1);
        const other = w.e.searchFor(agentN(3), 'made-up o0');   // another conversation waits — before the third ask
        for (let i = 0; i < 2000 && st().agentsWaiting < 3; i++) await turns(1);
        const third = w.e.searchFor(agentN(1), 'made-up m2');
        out.third = await Promise.race([third, turns(200).then(() => null)]);
        for (let i = 0; i < 2000 && st().agentsWaiting < 4; i++) await turns(1);
        out.waiting = st().agentsWaiting;
        open();
        await Promise.all([...run2, ...mine, other, third]);
      } finally { open(); }
      return out;
    };
    const r = await leg('one-conv');
    ok(r.third && r.third.older && r.third.older.state === 'busy' && r.third.older.code === 'older-search-busy' && r.waiting === 3,
      `one conversation's third waiting ask: «${r.third && r.third.older && r.third.older.state}» [${r.third && r.third.older && r.third.older.code}]; the other conversation's ask still waits (${r.waiting} agents waiting)`);
    const rr = await leg('one-conv-red', MC.load(ENG_REL, anchored(ENG_SRC, "      if (!runs && scanQueue.filter((x) => x.agent && x.who === `agent:${who}`).length >= AGENT_WAIT_ONE) return { busy: true };   // r9321 F5\n", '', 'no cap a conversation'), 'no-cap-one'));
    ok(!rr.third && rr.waiting === 4, `RED (today's code: no cap a conversation): the third ask waits too (${rr.waiting} agents waiting — one conversation can fill the eight)`);
  }

  console.log('⑰ (r9321 F5) AN OLDER ROW\'s SEND WORDS are the promoted thread\'s (a reply to an older thread passes the agents\' cold resolver, which promotes it first)');
  {
    const ARCH = Array.from({ length: 7 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const w = await world('send-words', { archive: ARCH, per: 7 });
    await grantAccount(w);
    const words = (c) => JSON.stringify(c && { canSend: c.canSend, sendWhy: c.sendWhy, sendAs: c.sendAs, identityMarking: c.identityMarking, policy: c.policy, policySource: c.policySource, access: c.access });
    const older = (await w.e.listColdFor(AG, {})).conversations.find((c) => c.key === `${A}/arch_0`);
    const pr = await w.e.coldDoors.promote(w.rec(), 'arch_0');
    const hotRow = (await w.e.listColdFor(AG, {})).conversations.find((c) => c.key === `${A}/arch_0`);
    ok(older && older.older === true && pr && pr.ok && hotRow && !hotRow.older && words(older) === words(hotRow),
      `the older row's send words equal the same thread's once promoted: ${words(older)} (the reply road promotes before it sends — its words never promise what the promoted row would not)`);
  }

} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map(async (e) => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } }));
}
report();
