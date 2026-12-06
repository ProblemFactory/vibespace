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
//      answers a place packed again 410; ONE row maker (agentRowOf) for hot and older rows (r9231 (7))
//   ⑩ THE MEASURE (printed, never judged — a shared machine): an agent page over ten segments and the agents' title scan, each
//      call's wall time and the loop's longest turn
// Run: node scripts/test-channel-cold-agents.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { monitorEventLoopDelay } from 'node:perf_hooks';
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
const FROM_HOT = ['  function knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all = true } = {}) {\n', "  function knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all = true } = {}) {\n    return Object.values(store.index.live()).some((en) => en && en.adapterId === rec.id && reachOf(rec, en).level !== 'hidden');\n", 'knowing decided from the hot rows'];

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
    const rs = await leg('rule-older-red-reach', accessCopy('no-reach', [['        if (ACL.canSee(reach.level)) vis.push({ rec: x.rec, en, reach });\n', '        if (true) vis.push({ rec: x.rec, en, reach });\n', 'a reach check skipped']]));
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
    const rr = await leg('cut-red', accessCopy('no-cut', [['(keep.length < LIST_FOR_MAX && x.lastAt > cut ? keep : left)', '(keep.length < LIST_FOR_MAX ? keep : left)', 'a merge with no cut']]));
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
      await grantAccount(w);
      let open; const gate = new Promise((z) => { open = z; }); const real = w.e.store.cold.scanSteps; w.e.store.cold.scanSteps = async (...x) => { await gate; return real(...x); };
      const st = () => w.e.searchStats();
      const person = (who) => { const a = { view: 'all', q: 'made-up', who, older: 'wait', limit: 200 }; return w.e.rowsCold(a, w.e.rows(a)); };
      const out = {};
      try {
        const agents = Array.from({ length: 10 }, (_, k) => w.e.searchFor(AG, `made-up ${k}`));
        for (let i = 0; i < 2000 && st().agentsRunning + st().agentsWaiting < 10; i++) await turns(1);
        out.share = { running: st().agentsRunning, waiting: st().agentsWaiting };
        const p11 = w.e.searchFor(AG, 'made-up eleven');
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
    ok(/code === 'cold-gone' \|\| code === 'older-place-moved' \? 410/.test(RT), 'the route answers a place packed again 410 (named, gone as a removal is — never a retry-able code, never a bare failure)');
    const body = (name) => { const i = ACC_SRC.indexOf(`function ${name}(`); return i < 0 ? '' : ACC_SRC.slice(i, ACC_SRC.indexOf('\n  }\n', i)); };
    const makers = (ACC_SRC.match(/level: 'requestable', directory: true/g) || []).length;
    ok(makers === 1 && /out\.push\(agentRowOf\(ctx, rec, en, reach, t\)\)/.test(body('listFor')) && /agentRowOf\(ctx, x\.c\.rec, x\.c\.en, x\.c\.reach, t0, \{ older: true \}\)/.test(body('listColdFor')),
      `ONE row maker: the requestable row is built in ${makers} place; listFor and listColdFor both build through agentRowOf (r9231 (7))`);
  }

  console.log('⑩ THE MEASURE (printed, never judged): an agent page over ten segments, the agents\' title scan');
  {
    const ARCH = Array.from({ length: 2000 }, (_, i) => th(`arch_${i}`, `Made-up archived thread ${i}`, T0 - DAY - i * 1000));
    const HOT = Array.from({ length: 200 }, (_, j) => th(`hot_${j}`, `Made-up hot thread ${j}`, T0 - DAY - j * 10000 - 500));
    const w = await world('measure', { archive: ARCH, hot: HOT, per: 200 });
    await grantAccount(w);
    const h = monitorEventLoopDelay({ resolution: 1 });
    const time = async (f) => { h.reset(); h.enable(); const t = process.hrtime.bigint(); const r = await f(); const ms = Number(process.hrtime.bigint() - t) / 1e6; h.disable(); return { r, ms: Math.round(ms), turn: Math.round(h.max / 1e6) }; };
    const pg = await time(() => w.e.listColdFor(AG, {}));
    const sc = await time(() => w.e.searchFor(AG, 'nothing-like-this'));
    console.log(`  ⏱ an agent page over ${w.e.store.cold.counts(A).live} older threads in 10 segments + 200 hot: ${pg.r.conversations.length} rows, ${pg.ms} ms, the loop's longest turn ${pg.turn} ms`);
    console.log(`  ⏱ the agents' title scan of 10 segments (no match): «${sc.r.older && sc.r.older.state}», ${sc.ms} ms, the loop's longest turn ${sc.turn} ms`);
    ok(pg.r.ok && pg.r.conversations.length === 200 && sc.r.older && sc.r.older.state === 'done', 'the measure ran to its answers (its numbers are printed for the line, never judged here)');
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map(async (e) => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } }));
}
report();
