// test-pool-auto-members — test-pool-auto's later sections, moved word for word, in their old order (B-7e49, 主开发 r11308; lane
// bl-tests-a, 2026-12-11), over the ONE world scripts/pool-auto-world.mjs: A LAPSED SUBSCRIPTION, THE PROVIDER (q-053 P0b), lane
// pool-silent-members ACCEPTANCE r2, B-4373 UNIT A (the member-bound pool) and UNIT B (the pool mark's one home), and AUTO-RESUME's
// ARMED CARD IN THE PAGE's LANGUAGE. THE CUT (a section-clock probe, never lined): each section is an awaited block of its own, and
// from test-pool-auto's head these read only what the world holds.
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this script runs on a temp home of its own before any of its code
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
import { mutantCopies } from './mutant-copy.mjs';   // B-ca30 (主开发 r13601 (2)): a red copy of the engine whose requires stay the tree's (the press module ONE)
import { anchored } from './scratch.mjs';
import { require, waitEverySave, decidePoolSwitch, poolBlockedNotice, pass, fail, ck, editAnchor, okAnchor, NOW, H, D, acct, members, run } from './pool-auto-world.mjs';   // THE ONE WORLD of the two suites (B-7e49, 主开发 r11308)
// ── A LAPSED SUBSCRIPTION (2026-10-08, lane pool-subscription-lapsed; owner: "UCI Max 订阅到期没续费，系统会自动排除它吗？
// 续费后不想重新添加"). Production: four conversations + the default were placed ONTO a canceled member whose cached
// readings looked best. The engine folds the member's persisted `serve` record into the readLogin info; these legs pin
// the PURE half: never a candidate, never ranked, a conversation on it escapes NOW, named apart from a login.
{
  const L = require(path.resolve('src/account-pool-auto.js'));
  const T0 = 1_791_000_000_000;
  const lapse = { state: 'lapsed', since: T0, why: 'has disabled Claude subscription access for Claude Code', lastFail: T0 + 5000 };
  const lapsedOf = (...ids) => (id) => (ids.includes(id) ? { state: 'live', serve: lapse } : { state: 'live' });
  // the lapsed member B carries the BEST cache (soonest deadline, most left) — exactly the shape that attracted the placements
  const caches = { a: acct(0.98, 12 * H), b: acct(0.0, 12 * H), c: acct(0.1, 6 * D) };
  const control = run(caches);
  const d1 = run(caches, { readLogin: lapsedOf('b') });
  ck('LAPSED: CONTROL — without the serve record the pool picks B (its stale cache is the best) — the leg below is not vacuous', control?.to === 'b');
  ck('LAPSED: a lapsed member is NEVER a candidate — the exhausted member escapes to C, not to the lapsed B', d1?.to === 'c' && d1?.reason === 'exhausted');
  const d2 = run(caches, { readLogin: lapsedOf('b', 'c'), explain: true });
  ck('LAPSED: every other member lapsed ⇒ its own reason `all-lapsed`, both NAMED in lapsedBlocked (never a silently short list)',
    gateOf(d2) && d2.to === null && d2.reason === 'all-lapsed' && JSON.stringify((d2.lapsedBlocked || []).map((m) => m.name)) === '["B","C"]' && d2.lapsedBlocked[0].since === T0 && !d2.loginBlocked);
  const n2 = poolBlockedNotice(d2, { poolName: '全部', currentName: 'A' });
  ck('LAPSED: the blocked notice SAYS it — the inactive subscriptions by name + the Re-check way back, never "out of quota" or "re-login"',
    gateOf(/no member can take it — the other members' subscriptions are inactive \(B, C\)/.test(n2)) && gateOf(/Re-check it in Manage Agents/.test(n2)) && !/out of quota|re-login/i.test(n2));
  const d2b = run({ a: acct(0.98, 12 * H), b: acct(0.0, 12 * H), c: acct(0.99, 6 * D) }, { readLogin: lapsedOf('b'), explain: true });
  ck('LAPSED: a quota-emptied list stays a quota sentence and names the lapsed member BESIDE it (no-members + lapsedBlocked)',
    gateOf(d2b) && d2b.reason === 'no-members' && (d2b.lapsedBlocked || []).length === 1 && verdictOf(/Skipped because their subscription is inactive: B\./.test(poolBlockedNotice(d2b, { poolName: 'P', currentName: 'A' }))));
  // a conversation currently ON the lapsed member
  const onA = (cA, opts = {}) => run({ a: cA, b: acct(0.6, 3 * D), c: acct(0.5, 6 * D) }, { readLogin: lapsedOf('a'), ...opts });
  const e1 = onA(acct(0.1, 3 * D));
  ck('LAPSED: a conversation ON a lapsed member (its cache says 90 % left) ESCAPES now — reason subscription-lapsed, band hard',
    e1?.to === 'b' && e1?.reason === 'subscription-lapsed' && e1?.band === 'hard');
  ck('LAPSED: …past the no-data hold (a lapse is a fact, not ignorance) and past the gain floor (its 90 % is no reason to stay)',
    onA(null)?.reason === 'subscription-lapsed' && onA(acct(0.0, 3 * D))?.to === 'b');
  ck('LAPSED: CONTROL — the same member WITHOUT the serve record stays put (healthy), so the escape is the record\'s doing', run({ a: acct(0.1, 3 * D), b: acct(0.6, 3 * D) }) === null);
  ck('LAPSED: a lapse is named apart from a login — a dead login still says login-expired', run({ a: acct(0.1, 3 * D), b: acct(0.6, 3 * D) }, { readLogin: (id) => (id === 'a' ? { state: 'expired' } : { state: 'live' }) })?.reason === 'login-expired');
  const e3 = decidePoolSwitch({ currentId: 'a', members: members.slice(0, 2), readCache: (id) => ({ a: acct(0.1, 3 * D), b: acct(0.99, 3 * D) })[id] ?? null, nowSec: NOW, readLogin: lapsedOf('a'), explain: true });
  ck('LAPSED: on it with nowhere to go ⇒ the notice names the CURRENT member\'s inactive subscription (fromLapsed), not a quota bucket',
    gateOf(e3) && e3.to === null && gateOf(e3.fromLapsed) && e3.fromLapsed.since === T0 && verdictOf(/A's subscription is inactive — no member can take over\./.test(poolBlockedNotice(e3, { poolName: 'P', currentName: 'A' }))));
  // ranking (the auth-failure eviction's target list) and the manual pin
  const rk = L.rankPoolMembers({ members, readCache: (id) => caches[id], nowSec: NOW, readLogin: lapsedOf('b') }).map((r) => r.id);
  ck('LAPSED: rankPoolMembers never ranks a lapsed member (its stale cache would win)', !rk.includes('b') && gateOf(rk.includes('c')) && verdictOf(L.rankPoolMembers({ members, readCache: (id) => caches[id], nowSec: NOW }).map((r) => r.id).includes('b')));
  const pinOpts = { members, readCache: (id) => ({ a: acct(0.5, 3 * D), b: acct(0.1, 3 * D), c: acct(0.5, 6 * D) })[id], nowSec: NOW };
  const p1 = L.decidePinnedPlacement({ ...pinOpts, pin: 'b', currentId: 'a', readLogin: lapsedOf('b') });
  ck('LAPSED: a conversation PINNED to a lapsed member is not moved onto it — pinWhy pin-lapsed, the automatic rules keep it', gateOf(p1) && p1.to !== 'b' && p1.pinWhy === 'pin-lapsed');
  const p2 = L.decidePinnedPlacement({ ...pinOpts, pin: 'b', currentId: 'a', readLogin: lapsedOf('a') });
  ck('LAPSED: a pinned conversation running on a lapsed member returns to its pin as an ESCAPE (band hard, escape subscription-lapsed)', gateOf(p2) && p2.to === 'b' && p2.reason === 'pin-return' && p2.band === 'hard' && p2.escape === 'subscription-lapsed');
  // the evidence rule and the episode rule
  // THE EVIDENCE (verify r1 ②⑦): a reading PRODUCED after the failure — never a write time
  const pre = { fiveHour: { utilization: 0.4, resetsAt: 1791000 }, sevenDay: { utilization: 0.6, resetsAt: 1791500 }, scopedWeekly: [{ name: 'Fable', utilization: 0.3, resetsAt: 1791500 }] };
  const FP = L.readingFingerprint(pre), lapseFp = { ...lapse, fp: FP };
  const moved = L.readingFingerprint({ ...pre, fiveHour: { utilization: 0.01, resetsAt: 1795000 } });
  ck('LAPSED: readingFingerprint — the numbers only (a re-stamp with a new fetchedAt/source keeps it; a moved bucket changes it; no buckets ⇒ "")',
    gateOf(FP) && L.readingFingerprint({ ...pre, fetchedAt: 9, source: 'passive' }) === FP && moved !== FP && L.readingFingerprint({ fetchedAt: 5 }) === '' && L.readingFingerprint(null) === '');
  ck('LAPSED: a statusline RE-STAMP of the pre-lapse numbers after the failure is NOT evidence (verify r1 ②⑦ — the repro)', L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'passive', fp: FP }) === false);
  ck('LAPSED: evidence = numbers that MOVED / a rate_limit_event / a verified panel — each only AFTER the last failure',
    L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'passive', fp: moved }) === true && L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'rate-limit-event', fp: FP }) === true
    && L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'on-demand', fp: FP, verified: true }) === true
    && L.lapseCleared(lapseFp, { at: T0 + 5000, source: 'rate-limit-event', fp: moved, verified: true }) === false && L.lapseCleared(lapseFp, { at: NaN, verified: true }) === false && L.lapseCleared(null, { at: T0 + 9e9, verified: true }) === false);
  ck('LAPSED: no numbers recorded at the failure ⇒ only a rate_limit_event or a verified panel clears it (a first reading is not "moved")',
    L.lapseCleared({ ...lapse, fp: '' }, { at: T0 + 9e6, source: 'passive', fp: FP }) === false && L.lapseCleared({ ...lapse, fp: '' }, { at: T0 + 9e6, source: 'rate-limit-event', fp: FP }) === true);
  const s1 = L.serveAfterFailure(null, { why: 'w', now: T0, fp: FP }), s2 = L.serveAfterFailure(s1.serve, { why: 'w2', now: T0 + 3600e3, fp: moved });
  ck('LAPSED: serveAfterFailure — the first failure opens an EPISODE (since = lastFail = now, fp recorded); a repeat only moves lastFail + fp (since + why kept)',
    s1.episode === true && s1.serve.since === T0 && s1.serve.lastFail === T0 && s1.serve.fp === FP && s2.episode === false && s2.serve.since === T0 && s2.serve.lastFail === T0 + 3600e3 && s2.serve.why === 'w' && s2.serve.fp === moved);
  // THE DEFAULT'S FALLBACK (verify r1 ④): removing the default must never park the pool on a lapsed member
  const fbCaches = { a: acct(0.0, 3 * D), b: acct(0.99, 3 * D), c: acct(0.5, 6 * D) };
  ck('LAPSED: soonestUsableMember NEVER picks a lapsed member (verify r2 ①): another listed member is picked; every candidate lapsed ⇒ null (the signed-out twin)',
    L.soonestUsableMember({ members, readCache: (id) => fbCaches[id], nowSec: NOW, readLogin: lapsedOf('a') }) === 'c' && L.soonestUsableMember({ members: members.slice(0, 1), readCache: (id) => fbCaches[id], nowSec: NOW, readLogin: lapsedOf('a') }) === null
    && L.soonestUsableMember({ members, readCache: (id) => fbCaches[id], nowSec: NOW, readLogin: lapsedOf('a', 'b', 'c') }) === null);
  ck('LAPSED: CONTROL — without readLogin the same call picks the lapsed member (its cache is the soonest usable)', L.soonestUsableMember({ members, readCache: (id) => fbCaches[id], nowSec: NOW }) === 'a');
  ck('LAPSED: memberLapsed reads only `serve.state` — a login state can never imply a lapse', L.memberLapsed({ state: 'expired' }) === false && L.memberLapsed({ state: 'live', serve: lapse }) === true && L.memberLapsed(null) === false);
}

// ── THE PROVIDER (q-053 P0b, lane pool-provider-aware; owner 2026-10-20 「号池的部分要重新设计一下，区分不同 provider，切换账号
// 本身也会影响 provider」 + decision ①: a move to ANOTHER provider never happens by itself by default — the card asks first).
// THE TABLE: same provider / other provider × never / allow × the conversation's model servable or not × the member's
// readings present or absent (absent on another provider = a third-party API row: fallbackOnly) — every cell a row.
// Then: a one-provider pool decides EXACTLY as before (a sweep), the PURE pieces, two RED mutants, the real engine.
{
  const fsx = require('node:fs');
  const L = require(path.resolve('src/account-pool-auto.js'));
  const J = (x) => JSON.stringify(x).slice(0, 400);
  const P = { id: 'pv-anthropic-subscription', kind: 'anthropic-subscription', label: 'Anthropic subscription' };
  const Q = { id: 'pv-deepseek', kind: 'openai-chat', label: 'DeepSeek', models: [{ id: 'deepseek-chat' }, { id: 'deepseek-reasoner' }], aliases: { sonnet: 'deepseek-chat', opus: 'deepseek-reasoner' } };
  const QFB = { ...Q, id: 'pv-deepseek-api', label: 'DeepSeek API', fallbackOnly: true };
  const liveC = { fetchedAt: (NOW - 60) * 1000, fiveHour: { utilization: 0.1, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.3, resetsAt: NOW + 3 * D } };
  const spentC = { fetchedAt: (NOW - 60) * 1000, fiveHour: { utilization: 1, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.5, resetsAt: NOW + 3 * D } };
  const softC = { fetchedAt: (NOW - 60) * 1000, fiveHour: { utilization: 0.93, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.5, resetsAt: NOW + 3 * D } };
  const mem = [{ id: 'c', name: 'Cur' }, { id: 'm', name: 'Mem' }];
  const cellOpts = (c) => {
    const mp = c.prov === 'same' ? P : (c.readings ? Q : QFB);
    return { currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? spentC : (c.readings ? liveC : null)), nowSec: NOW, hot: true, explain: true,
      providerOf: (id) => (id === 'c' ? P : mp), conversationModel: c.servable ? 'sonnet' : 'gemini-3-pro-preview', crossProvider: c.mode };
  };
  const expectCell = (c, d) => (c.prov === 'same' ? !!d && d.to === 'm' && !d.cross && !d.crossOffer
    : !c.servable ? !!d && d.to === null && !d.crossOffer && !d.cross && (d.modelBlocked || []).some((x) => x.id === 'm' && x.model === 'gemini-3-pro-preview')
    : c.mode === 'never' ? !!d && d.to === null && !d.cross && d.crossOffer && d.crossOffer.id === 'm' && d.crossOffer.toModel === 'deepseek-chat' && d.crossOffer.to === (c.readings ? 'DeepSeek' : 'DeepSeek API')
    : !!d && d.to === 'm' && d.switchMode === 'cold' && d.cross && d.cross.toModel === 'deepseek-chat' && d.cross.from === 'Anthropic subscription' && d.cross.to === (c.readings ? 'DeepSeek' : 'DeepSeek API') && d.band === 'hard');
  const CELLS = [];
  for (const prov of ['same', 'other']) for (const mode of ['never', 'allow']) for (const servable of [true, false]) for (const readings of [true, false]) CELLS.push({ prov, mode, servable, readings });
  const cellName = (c) => `${c.prov} provider × ${c.mode} × model ${c.servable ? 'servable' : 'NOT servable'} × readings ${c.readings ? 'present' : 'absent'}`;
  const cellWant = (c) => (c.prov === 'same' ? 'moves to it (own provider: serves by construction), no cross'
    : !c.servable ? 'nothing moves, it is named in modelBlocked' : c.mode === 'never' ? 'nothing moves — the OFFER (crossOffer, the model re-resolved: deepseek-chat)' : 'the COLD move (switchMode cold, cross.toModel deepseek-chat)');
  for (const c of CELLS) { const d = L.decidePoolSwitch(cellOpts(c)); ck(`PROVIDER table: ${cellName(c)} ⇒ ${cellWant(c)}`, verdictOf(expectCell(c, d)), J(d)); }

  // A ONE-PROVIDER POOL DECIDES EXACTLY AS BEFORE (the sweep): every shape below, with and without the provider inputs
  const caches = { dead: spentC, soft: softC, live: liveC, none: null, late: { ...liveC, sevenDay: { utilization: 0.3, resetsAt: NOW + 1 * D } } };
  const kinds = Object.keys(caches);
  let same = 0, diff = [];
  for (const kc of kinds) for (const kb of kinds) for (const hot of [true, false]) for (const proactive of [false, true]) for (const placing of [false, true]) {
    const base = { currentId: 'a', members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'k', name: 'K' }], readCache: (id) => (id === 'a' ? caches[kc] : id === 'b' ? caches[kb] : caches.late), nowSec: NOW, hot, proactive, placing, explain: true };
    const was = J(L.decidePoolSwitch(base));
    for (const mode of ['never', 'allow']) {
      const now = J(L.decidePoolSwitch({ ...base, providerOf: () => P, conversationModel: 'opus', crossProvider: mode }));
      if (now === was) same++; else diff.push(`${kc}/${kb}/${hot}/${proactive}/${placing}/${mode}`);
    }
  }
  ck(`PROVIDER: a ONE-provider pool decides byte-identically with the provider inputs (${same} verdicts, both settings)`, diff.length === 0, diff.slice(0, 6).join(' '));
  const rk = (o) => J(L.rankPoolMembers({ members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], readCache: (id) => (id === 'a' ? liveC : caches.late), nowSec: NOW, ...o }));
  ck('PROVIDER: …rankPoolMembers too (one provider ⇒ the same snapshot)', rk({}) === rk({ providerOf: () => P, fromProvider: P }));

  const noOffer = L.decidePoolSwitch({ ...cellOpts({ prov: 'other', mode: 'never', servable: true, readings: true }), offer: false });
  ck('PROVIDER: offer:false (the pool DEFAULT — no conversation to ask about) ⇒ the same blocked verdict, no crossOffer', noOffer.to === null && !noOffer.crossOffer && noOffer.reason === 'no-members', J(noOffer));
  // THE PURE PIECES
  const R = (p, m) => L.resolveModel(p, m);
  ck('resolveModel: the id itself / without its [1m] suffix / an alias to a LISTED id / a dated id by its undated prefix',
    R(Q, 'deepseek-chat') === 'deepseek-chat' && R(Q, 'deepseek-chat[1m]') === 'deepseek-chat' && R(Q, 'sonnet') === 'deepseek-chat' && R(Q, 'opus[1m]') === 'deepseek-reasoner'
    && R({ models: [{ id: 'claude-sonnet-4-5-20250929' }] }, 'claude-sonnet-4-5') === 'claude-sonnet-4-5-20250929');
  ck('resolveModel: no list / modelsSource none / an alias to an UNLISTED id / an unknown id / a non-dated prefix ⇒ null (it cannot serve it)',
    R(P, 'opus') === null && R({ ...Q, modelsSource: 'none' }, 'deepseek-chat') === null && R({ ...Q, aliases: { haiku: 'deepseek-v9' } }, 'haiku') === null
    && R(Q, 'gpt-5') === null && R({ models: [{ id: 'gpt-4-turbo' }] }, 'gpt-4') === null && R(null, 'x') === null);
  const QO = { ...Q, offered: ['claude-made-7', 'quartz[1m]'] };   // what its menu offers beside the list (src/model-providers.js withListed)
  ck('resolveModel: a model the provider\'s menu offers beside its list is served, as it stands; anything else is still no model of it', R(QO, 'claude-made-7') === 'claude-made-7' && R(QO, 'quartz[1m]') === 'quartz[1m]' && R(Q, 'claude-made-7') === null && R(QO, 'claude-made-8') === null && R({ ...QO, modelsSource: 'none' }, 'claude-made-7') === null && R({ ...QO, offered: 'x' }, 'claude-made-7') === null);
  ck('resolveModel: no model asked ⇒ the provider\'s LISTED defaultModel, else null', R({ ...Q, defaultModel: 'deepseek-chat' }, '') === 'deepseek-chat' && R({ ...Q, defaultModel: 'nope' }, null) === null && R(Q, '') === null);
  ck('hotSwitchFor: one provider ⇒ the pool\'s own rule; another ⇒ cold', L.hotSwitchFor(P, { ...P }, 'verified') === 'verified' && L.hotSwitchFor(P, Q, 'verified') === 'cold');
  ck('crossProviderMode: only "allow" allows (absent / junk ⇒ never)', L.crossProviderMode('allow') === 'allow' && L.crossProviderMode(undefined) === 'never' && L.crossProviderMode('yes') === 'never');
  // own provider first, always
  const three = [{ id: 'c', name: 'Cur' }, { id: 's', name: 'Same' }, { id: 'm', name: 'Mem' }];
  const pv3 = (id) => (id === 'm' ? Q : P);
  const own = L.decidePoolSwitch({ currentId: 'c', members: three, readCache: (id) => (id === 'c' ? spentC : liveC), nowSec: NOW, hot: true, explain: true, providerOf: pv3, conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: a member of the OWN provider takes it even under allow — another provider only when none can', own.to === 's' && !own.cross, J(own));
  const order2 = L.decidePoolSwitch({ currentId: 'c', members: [{ id: 'c', name: 'Cur' }, { id: 'f', name: 'Fb' }, { id: 'm', name: 'Mem' }], readCache: (id) => (id === 'c' ? spentC : id === 'm' ? { ...liveC, sevenDay: { utilization: 0.9, resetsAt: NOW + 3 * D } } : null), nowSec: NOW, hot: true, explain: true, providerOf: (id) => (id === 'c' ? P : id === 'f' ? QFB : Q), conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: under allow a member WITH readings goes before a fallback-only one (whatever its remaining)', order2.to === 'm' && gateOf(order2.cross) && !order2.cross.fallbackOnly, J(order2));
  const soft = L.decidePoolSwitch({ currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? softC : liveC), nowSec: NOW, hot: true, explain: true, providerOf: (id) => (id === 'c' ? P : Q), conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: the SOFT band (still usable) never moves to another provider, even under allow — nor offers it', soft.to === null && !soft.crossOffer, J(soft));
  const edf = L.decidePoolSwitch({ currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? liveC : caches.late), nowSec: NOW, hot: true, proactive: true, explain: true, providerOf: (id) => (id === 'c' ? P : Q), conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: a PROACTIVE move (EDF: a sooner deadline elsewhere) never crosses providers', edf.to === null && !edf.cross, J(edf));
  const plc = L.decidePoolSwitch({ ...cellOpts({ prov: 'other', mode: 'allow', servable: true, readings: true }), placing: true });
  ck('PROVIDER: a SPAWN (placing) never starts on another provider, and files no offer', plc.to === null && !plc.cross && !plc.crossOffer, J(plc));
  // the hot snapshot, the parking pick, the pin
  const snap = L.rankPoolMembers({ members: [{ id: 'a', name: 'A' }, { id: 'm', name: 'M' }, { id: 'f', name: 'F' }], readCache: () => liveC, nowSec: NOW, providerOf: (id) => (id === 'm' ? Q : id === 'f' ? { ...P, fallbackOnly: true } : P), fromProvider: P });
  ck('rankPoolMembers: the device\'s HOT snapshot never holds another provider or a fallback-only member', snap.map((r) => r.id).join() === 'a', J(snap));
  const park = (mode, model = 'sonnet') => L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }, { id: 's', name: 'S' }], readCache: (id) => (id === 's' ? spentC : liveC), nowSec: NOW, providerOf: (id) => (id === 'm' ? Q : P), fromProvider: P, conversationModel: model, crossProvider: mode });
  ck('soonestUsableMember: never ⇒ only its own provider (even spent); allow ⇒ another provider that SERVES the model, after its own', park('never') === 's' && park('allow') === 's'
    && L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }], readCache: () => liveC, nowSec: NOW, providerOf: () => Q, fromProvider: P, conversationModel: 'sonnet', crossProvider: 'allow' }) === 'm'
    && L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }], readCache: () => liveC, nowSec: NOW, providerOf: () => Q, fromProvider: P, conversationModel: 'gpt-5', crossProvider: 'allow' }) === null
    && L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }], readCache: () => liveC, nowSec: NOW, providerOf: () => Q, fromProvider: P, conversationModel: 'sonnet', crossProvider: 'never' }) === null);
  const pinA = (model, explicit = true) => L.decidePinnedPlacement({ pin: 'm', currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? liveC : liveC), nowSec: NOW, hot: true, explicit, providerOf: (id) => (id === 'c' ? P : Q), conversationModel: model });
  const pinNo = pinA('gpt-5'), pinYes = pinA('opus');
  ck('pin: a pin of another provider that has NO model for this conversation ⇒ refused by name (pin-model-not-served), the automatic rules keep it', pinNo.pinWhy === 'pin-model-not-served' && pinNo.reason === 'pin-exhausted', J(pinNo));
  ck('pin: …one that serves it ⇒ the owner\'s move, COLD, the model re-resolved (opus → deepseek-reasoner)', pinYes.to === 'm' && pinYes.reason === 'pin' && pinYes.switchMode === 'cold' && gateOf(pinYes.cross) && pinYes.cross.toModel === 'deepseek-reasoner', J(pinYes));
  // the words
  const offerD = L.decidePoolSwitch(cellOpts({ prov: 'other', mode: 'never', servable: true, readings: true }));
  const words = L.poolBlockedNotice(offerD, { poolName: 'P', currentName: 'Cur' });
  ck('poolBlockedNotice: the OFFER is said — who, which provider, as which model, that it restarts and waits for the owner in For you',
    verdictOf(words.includes('Mem (DeepSeek) can take it as deepseek-chat — a move to another provider restarts the conversation and waits for your OK in For you.')), words);
  const mbD = L.decidePoolSwitch(cellOpts({ prov: 'other', mode: 'never', servable: false, readings: true }));
  const mbWords = L.poolBlockedNotice(mbD, { poolName: 'P', currentName: 'Cur' });
  ck('poolBlockedNotice: a member that cannot serve the model is NAMED with its provider (never a silently short list)', verdictOf(mbWords.includes('Cannot serve gemini-3-pro-preview: Mem (DeepSeek) — their provider has no such model.')), mbWords);

  // RED MUTANTS (patched copies in a scratch dir — never the tree): each rule is what makes its cells pass
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const MP = mutantCopies('pool-provider', path.resolve('.'));
  const src = fsx.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const A1 = "if (provOf && hardDead && !placing && xMode === 'allow' && crossRows.length) {";
  const A2 = 'if (other && toModel == null) { modelBlocked.push(';
  ck('mutant ①: the anchor (the allow gate of the cold move) hits once', src.split(A1).length === 2);
  ck('mutant ②: the anchor (the model gate) hits once', src.split(A2).length === 2);
  if (src.split(A1).length === 2) {
    const m1 = MP.load('src/account-pool-auto.js', editAnchor(src, A1, "if (provOf && hardDead && !placing && crossRows.length) { // PATCHED: never ignored", "src/account-pool-auto.js"), 'never-ignored');
    const bad = CELLS.filter((c) => c.prov === 'other' && c.mode === 'never' && c.servable).map((c) => m1.decidePoolSwitch(cellOpts(c)));
    ck('mutant ① RED: a member of ANOTHER provider chosen under never ⇒ the never-cells fail (the copy moves the conversation)', bad.length === 2 && verdictOf(bad.every((d) => d.to === 'm' && !expectCell({ prov: 'other', mode: 'never', servable: true, readings: true }, d))), J(bad));
  }
  if (src.split(A2).length === 2) {
    const m2 = MP.load('src/account-pool-auto.js', editAnchor(src, A2, 'if (false && other && toModel == null) { modelBlocked.push(', "src/account-pool-auto.js"), 'model-ignored');
    const bad = CELLS.filter((c) => c.prov === 'other' && !c.servable).map((c) => [c, m2.decidePoolSwitch(cellOpts(c))]);
    ck('mutant ② RED: a member that CANNOT serve the model enters the candidates ⇒ every not-servable cell fails (moved or offered, model null)', bad.length === 4 && verdictOf(bad.every(([c, d]) => !expectCell(c, d) && (d.to === 'm' || (d.crossOffer && d.crossOffer.id === 'm')))), J(bad.map((x) => x[1])));
  }
  for (const r of copiesCensus(MP.files, MP.dir, path.resolve('.'), { minCopies: 2, label: 'provider mutants: ' })) ck(r.name, verdictOf(r.pass));

  // THE REAL ENGINE: a pool of A (its Claude subscription) + B (a DeepSeek row), the conversation on A, A spent
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('poolprov'); fsx.rmSync(scr, { recursive: true, force: true }); fsx.mkdirSync(scr, { recursive: true });
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const pworld = ({ cross = null, engMod = null, road = null } = {}) => {   // road: B-87fd r6083 (f) — a restart road for the hub (else none, as before)
    const root = fsx.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const A = am.createSubscription({ name: 'Member A' }).id, B = am.createSubscription({ name: 'Member B' }).id;
    for (const x of [A, B]) fsx.writeFileSync(path.join(am.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
    am.setProviderLookup((acct) => (acct.id === B ? Q : null)); // the provider store's answer per ACCOUNT (P0a: providers.forAccount)
    const Pl = am.createPool({ name: 'Pool' }).id;
    am.setPoolTarget(Pl, A); am.updatePool(Pl, { auto: true, hot: true, ...(cross ? { crossProvider: cross } : {}) });
    const cacheDir = path.join(dataDir, 'usage-cache'); fsx.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000), wk = nowS + 3 * 86400;
    fsx.writeFileSync(path.join(cacheDir, A + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.5, resetsAt: wk } }));
    fsx.writeFileSync(path.join(cacheDir, B + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: wk } }));
    const sessions = new Map(), notices = [], sent = [], items = [];
    const clients = new Set();
    const todos = {
      add(key, it) { const id = 'ut-' + (items.length + 1); items.push({ ...it, id, key, status: 'open' }); return { id }; },
      setStatus(id, status, by) { const it = items.find((x) => x.id === id); if (it) { it.status = status; it.by = by; } return it; },
      openItems() { return items.filter((x) => x.status === 'open'); }, onStatus() { },
    };
    const eng = (engMod || require(path.resolve('src/server/usage-pool-engine.js'))).create({   // (`engMod`: a red control's engine copy)
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ t, o }), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null, getUserTodos: () => todos, ...(road ? { getRestartRoad: () => road, restartExitWaitMs: 300, restartSettleMs: 0 } : {}),
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
    const mk = (sid, cid = 'cid-' + sid) => {
      const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: cid, _accountId: Pl, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: 'sonnet', _pickedModel: 'sonnet', _pickedModelAt: Date.now(), _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle' };
      sessions.set(sid, s); am.ensureSessionPoolLink(Pl, sid, A, { why: 'spawn' });
      return s;
    };
    const on = (sid) => (am.poolCurrentFor(Pl, sid) === A ? 'A' : am.poolCurrentFor(Pl, sid) === B ? 'B' : String(am.poolCurrentFor(Pl, sid)));
    const pass = () => { const o = console.log, w2 = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { eng._poolAutoLast.clear(); eng._poolSwitchAt.clear(); eng.maybePoolAutoSwitchForPool(Pl, { force: true }); } finally { console.log = o; console.warn = w2; } return lines; };
    const client = () => clients.add({ readyState: 1, send: (p) => sent.push(JSON.parse(p)) });
    return { am, eng, A, B, Pl, cacheDir, sessions, notices, sent, items, mk, on, pass, client, quiet: (f) => { const o = console.log; console.log = () => { }; try { return f(); } finally { console.log = o; } } };
  };
  // B-87fd (主开发 r6083 (f)): A PENDING MOVE SAYS PENDING — no page connected, the hub's restart road built and its line held by another
  // start: the pin of a member of ANOTHER provider and an «Allow once» answer each only take a place in the line; neither says placed or moved
  { const RL = require(path.resolve('src/server/resume-line.js'));
    const heldRoad = () => { const line = RL.createResumeLine({ start: (e) => e.payload.run(e), maxStarts: 1, perAskerMax: 20, log: () => { } });
      line.submit({ target: 'claude:held-ahead', by: 'test', payload: { run: () => new Promise(() => { }) } });   // the one start running, never ending
      return { line, end: async () => ({ ok: true }), reopen: async () => ({ ok: true }) }; };
    const wp = pworld({ cross: 'allow', road: heldRoad() });
    if (wp) {
      wp.mk('sp1');
      const pin = wp.quiet(() => wp.eng.setConversationPin('sp1', wp.B));
      ck('(r6083 (f)) a PIN onto another provider whose restart only took its place in the hub\'s line says so: not placed, pending, its notice «… it moves there at its next restart»',
        !!pin && pin.placed === false && pin.pending === true && verdictOf(wp.notices.some((n) => /pinned to .* — it moves there at its next restart\./.test(n.t))), J({ pin, notices: wp.notices.map((n) => n.t) }));
    }
    const wa = pworld({ road: heldRoad() });
    if (wa) {
      wa.mk('sa1'); wa.pass();
      const card = wa.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
      const ans = card ? wa.quiet(() => wa.eng.answerCrossProviderAsk(card.action.askId, { answer: 'once' })) : null;
      ck('(r6083 (f)) an «Allow once» whose restart only took its place in the line answers pending — never moved', !!ans && ans.ok === true && ans.moved === false && ans.pending === true, J(ans));
    // r6166 M2: WHERE THE PERSON READS IT — the For-you card's own toast (src/lib/user-todos-actions.js, its pool-cross-provider branch) run
    // over that very answer: «in line», never «Nothing moved»; RED: the release's expression (no pending branch) says «Nothing moved»
    { const src = fsx.readFileSync(path.resolve('src/lib/user-todos-actions.js'), 'utf8');
      const HEAD = "showToast(r.state === 'denied' ? t('denied') : r.pending ? (";
      const a = src.indexOf(HEAD); if (a < 0) throw new Error('ANCHOR GONE: the cross-provider card toast');
      const line = src.slice(a, src.indexOf('\n', a));
      let expr = line.slice('showToast('.length, line.lastIndexOf(');'));
      const c0 = expr.indexOf('/*'), c1 = expr.indexOf('*/'); if (c0 >= 0 && c1 > c0) expr = expr.slice(0, c0) + expr.slice(c1 + 2);   // its comment out
      const toast = (e, r) => new Function('t', 'r', 'return ' + e)((x) => x, r);
      const said = ans ? toast(expr, ans) : null;
      const p0 = expr.indexOf('r.pending ? '), p1 = expr.indexOf('r.moved ?');
      const old = p0 > 0 && p1 > p0 ? expr.slice(0, p0) + expr.slice(p1) : expr;   // the card without its pending branch (the release's)
      ck('(r6166 M2) the For-you card says the move is IN LINE, never «Nothing moved»: ' + said, !!said && said.indexOf('turn in line comes') > 0 && said.indexOf('Nothing moved') < 0);
      const oldSaid = ans ? toast(old, ans) : '';
      ck('(r6166 M2) RED: the card without its pending branch tells the person «Nothing moved» while the move goes on: ' + oldSaid, old !== expr && oldSaid.indexOf('Nothing moved') === 0);
    }
    }
  }
  // B-ca30 (the owner's A, «你自己按的都不算», 主开发 r13566): A PERSON's CROSS PIN and «Allow once» ON THE CROSS CARD take the door's press —
  // the restart each starts NOW asks the ATTENDED row and is handed to the PRESSING page (no page has it open: never the hub's line); a
  // PROGRAM's pin (no press) of the same at the cap is refused by the ceiling (the counted row)
  { const WO = require(path.resolve('src/write-origin.js'));
    const mint = () => WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
    const asks = (w) => { const a = []; const g = w.eng.spendGuard, oa = g.authorize; g.authorize = (q) => { const v = oa.call(g, q); if (q && q.session) a.push({ reason: q.reason, key: q.identity && q.identity.key, ok: !!(v && v.ok), why: (v && v.why) || null }); return v; }; return a; };
    const wp = pworld({ cross: 'allow' });
    if (wp) {
      wp.mk('pc1'); const a = asks(wp); const got = [];
      const pin = wp.quiet(() => wp.eng.setConversationPin('pc1', wp.B, { by: 'user', pressed: mint(), toPage: (m) => got.push(m) }));
      const msg = (() => { try { return JSON.parse(got[0]); } catch { return null; } })();
      const key = (a.find((x) => x.reason === 'pool-restart-press') || {}).key || null;
      ck('B-ca30 (r13566 (1), (8)) a person\'s CROSS PIN takes its press: its restart asks the ATTENDED row once and is handed to the pressing page (no page had it open) — placed; its row says the person moved it (r15131)',
        !!pin && pin.placed === true && a.length === 1 && a[0].reason === 'pool-restart-press' && a[0].ok === true && got.length === 1 && !!msg && msg.type === 'pool-auto-switched' && msg.affected[0].serverId === 'pc1' && msg.affected[0].own === true, J({ pin, a, got: got.length }));
      // RED (r13566 (6)): a PROGRAM's pin — no press — at the cap: a page has it open, the counted row is asked and refused by name
      wp.mk('pc3'); wp.client();
      if (key) for (let i = 0; i < 400; i++) { const v = wp.eng.spendGuard.authorize({ reason: 'pool-restart', session: null, identity: { key, name: 'x' }, hold: false }); if (v && v.counts && v.counts.hour >= 30) break; wp.eng.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key, name: 'x' }, hold: null }); }
      const n0 = a.length;
      const pinR = wp.quiet(() => wp.eng.setConversationPin('pc3', wp.B, { by: 'automation:k1' }));
      const red = a.slice(n0);
      ck('B-ca30 RED (r13566 (6)) a PROGRAM\'s cross pin (no press) at the cap is refused by the ceiling: not placed, the counted row refused hour-cap — the attended row never asked',
        !!key && !!pinR && pinR.placed === false && red.some((x) => x.reason === 'pool-restart' && x.ok === false && x.why === 'hour-cap') && !red.some((x) => x.reason === 'pool-restart-press'), J({ key, pinR, red }));
    }
    // (主开发 r13588 small 1) AT THE CAP: the guard filled for the member the restart lands on at the moment it is asked — a person's
    // cross pin and «Allow once» still go, the attended row asked, the hour count unmoved
    const atCap = (w) => { const g = w.eng.spendGuard, oa = g.authorize, log = [], filled = new Map();
      const hour = (identity) => { const v = oa.call(g, { reason: 'pool-restart', session: null, identity, hold: false }); return v && v.counts ? v.counts.hour : -1; };
      g.authorize = (q) => { if (q && q.session && q.identity && q.identity.key && !filled.has(q.identity.key)) { for (let i = 0; i < 400 && hour(q.identity) < 30; i++) g.note({ reason: 'pool-restart', session: null, identity: q.identity, hold: null }); filled.set(q.identity.key, q.identity); }
        const v = oa.call(g, q); if (q && q.session) log.push({ reason: q.reason, ok: !!(v && v.ok), why: (v && v.why) || null }); return v; };
      log.hourNow = () => [...filled.values()].map((id) => hour(id)); return log; };
    const wpc = pworld({ cross: 'allow' });
    if (wpc) {
      wpc.mk('pcap'); const lg = atCap(wpc); const gotC = [];
      const pinC = wpc.quiet(() => wpc.eng.setConversationPin('pcap', wpc.B, { by: 'user', pressed: mint(), toPage: (m) => gotC.push(m) }));
      ck('B-ca30 (r13588 small 1) AT THE CAP a person\'s CROSS PIN goes: placed, the attended row asked, its restart handed to the pressing page, the hour count unmoved',
        !!pinC && pinC.placed === true && lg.length === 1 && lg[0].reason === 'pool-restart-press' && lg[0].ok === true && gotC.length === 1 && lg.hourNow().every((n) => n === 30), J({ pinC, lg, hour: lg.hourNow() }));
    }
    const wac = pworld();
    if (wac) {
      wac.mk('pacap'); wac.pass();
      const cardC = wac.items.find((x) => x.action && x.action.type === 'pool-cross-provider' && x.status === 'open');
      const lg = atCap(wac); const gotC = [];
      const ansC = cardC ? wac.quiet(() => wac.eng.answerCrossProviderAsk(cardC.action.askId, { answer: 'once', pressed: mint(), toPage: (m) => gotC.push(m) })) : null;
      ck('B-ca30 (r13588 small 1) AT THE CAP a person\'s «Allow once» on the cross card goes: moved, the attended row asked, its restart handed to the pressing page, the hour count unmoved',
        !!cardC && !!ansC && ansC.ok === true && ansC.moved === true && lg.length === 1 && lg[0].reason === 'pool-restart-press' && lg[0].ok === true && gotC.length === 1 && JSON.parse(gotC[0]).affected[0].own === true && lg.hourNow().every((n) => n === 30), J({ ansC, lg, hour: lg.hourNow() }));
    }
    // (主开发 r13601 (2)) THE TWO REDS AT THE CAP: an engine copy whose ONE site ignores the press — the same person's cross pin and «Allow
    // once» at the cap ask the counted row and are refused (not placed, not moved)
    { const SITE = "  const paid = isPress(pressed) ? { spendReason: 'pool-restart-press' } : { spendReason: 'pool-restart' };";
      const engRed = mutantCopies('ca30-site-red', path.resolve('.')).load('src/server/usage-pool-engine.js', anchored(fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8'), SITE, "  const paid = { spendReason: 'pool-restart' };   /* RED: the site that ignores the press */", 'the one site, the press ignored'), 'site-red');
      const wpr = pworld({ cross: 'allow', engMod: engRed });
      if (wpr) { wpr.mk('pcred'); const lg = atCap(wpr);
        const pinR2 = wpr.quiet(() => wpr.eng.setConversationPin('pcred', wpr.B, { by: 'user', pressed: mint(), toPage: () => { } }));
        ck('B-ca30 RED (r13601 (2)) the site that ignores the press: the same person\'s cross pin at the cap is refused — not placed, the counted row refused hour-cap',
          !!pinR2 && pinR2.placed === false && lg.some((x) => x.reason === 'pool-restart' && !x.ok && x.why === 'hour-cap'), J({ pinR2, lg })); }
      const war = pworld({ engMod: engRed });
      if (war) { war.mk('pared'); war.pass();
        const cardR = war.items.find((x) => x.action && x.action.type === 'pool-cross-provider' && x.status === 'open'); const lg = atCap(war);
        const ansR = cardR ? war.quiet(() => war.eng.answerCrossProviderAsk(cardR.action.askId, { answer: 'once', pressed: mint(), toPage: () => { } })) : null;
        ck('B-ca30 RED (r13601 (2)) the site that ignores the press: the same person\'s «Allow once» at the cap is refused — not moved, the counted row refused hour-cap',
          !!cardR && !!ansR && ansR.moved === false && lg.some((x) => x.reason === 'pool-restart' && !x.ok && x.why === 'hour-cap'), J({ ansR, lg })); } }
    const wa = pworld();
    if (wa) {
      wa.mk('pa1'); wa.pass();
      const card = wa.items.find((x) => x.action && x.action.type === 'pool-cross-provider' && x.status === 'open');
      const a = asks(wa); const got = [];
      const ans = card ? wa.quiet(() => wa.eng.answerCrossProviderAsk(card.action.askId, { answer: 'once', pressed: mint(), toPage: (m) => got.push(m) })) : null;
      ck('B-ca30 (r13566 (7)) a person\'s «Allow once» on the cross card: the restart it starts NOW asks the ATTENDED row and is handed to the pressing page — moved',
        !!card && !!ans && ans.ok === true && ans.moved === true && a.length === 1 && a[0].reason === 'pool-restart-press' && a[0].ok === true && got.length === 1, J({ ans, a, got: got.length }));
    }
  }
  const wn = pworld();
  if (!wn) ck('PROVIDER engine SKIP — pools unsupported on this platform', true);
  else {
    const mA = wn.am.poolMembers(wn.Pl);
    ck('engine: poolMembers names each member\'s provider ({id, kind, label}) — A the first-party Claude subscription, B the DeepSeek row',
      mA.find((m) => m.id === wn.A)?.provider?.label === 'Claude subscription' && mA.find((m) => m.id === wn.B)?.provider?.id === 'pv-deepseek', J(mA));
    wn.mk('s1');
    const pcf = wn.am.poolCurrentFor(wn.Pl, 's1', { withProvider: true });
    ck('engine: poolCurrentFor answers the provider ({memberId, provider}); the plain answer is still the id', gateOf(pcf) && pcf.memberId === wn.A && pcf.provider.label === 'Claude subscription' && wn.am.poolCurrentFor(wn.Pl, 's1') === wn.A, J(pcf));
    const l1 = wn.pass();
    ck('engine, never (the default): A spent and only DeepSeek could take it ⇒ NOTHING moves (no silent cross-provider move)', wn.on('s1') === 'A' && !wn.sent.length, wn.on('s1') + ' ' + l1.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 300));
    const card = wn.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
    ck('engine, never: ONE For-you card asks — «Moving "s1" to Member B (DeepSeek) needs your OK — it restarts the conversation and its model becomes deepseek-chat»',
      wn.items.length === 1 && gateOf(card) && card.text === 'Moving "s1" to Member B (DeepSeek) needs your OK — it restarts the conversation and its model becomes deepseek-chat' && card.kind === 'action' && card.action.memberId === wn.B && gateOf(card.i18n) && card.i18n.text.params.model === 'deepseek-chat', J(wn.items));
    wn.pass();
    ck('engine, never: the next pass files no second card (one per conversation and member)', wn.items.length === 1, J(wn.items.map((x) => x.id)));
    const none = wn.eng.answerCrossProviderAsk(card.action.askId, { answer: 'once' });
    ck('engine: Allow once with NO open page to restart it ⇒ nothing moves (a re-point alone would switch provider silently) — said: no-client', gateOf(none.ok) && none.moved === false && none.why === 'no-client' && wn.on('s1') === 'A', J(none));
    wn.client(); wn.pass();
    const card2 = wn.items.filter((x) => x.action && x.action.type === 'pool-cross-provider' && x.status === 'open');
    ck('engine: …the card is asked again on the next pass', card2.length === 1, J(wn.items));
    const ok1 = wn.quiet(() => wn.eng.answerCrossProviderAsk(card2[0].action.askId, { answer: 'once' }));
    ck('engine: Allow once ⇒ the COLD move: the link → B, ONE restart request naming the re-resolved model (deepseek-chat), the item resolved',
      gateOf(ok1.ok) && ok1.moved === true && wn.on('s1') === 'B' && wn.sent.length === 1 && wn.sent[0].type === 'pool-auto-switched' && wn.sent[0].affected[0].model === 'deepseek-chat' && card2[0].status === 'done', J({ ok1, sent: wn.sent }));
    ck('engine: …the toast says who, both providers and both models', verdictOf(wn.notices.some((n) => n.t === 'Pool "Pool": conversation "s1" — switched from Member A (Claude subscription) to Member B (DeepSeek), model sonnet → deepseek-chat.'))   /* B-87fd r5810: the restart is the door's to say */, J(wn.notices.map((n) => n.t)));
    ck('engine: …the pool setting is untouched by Allow once (still never)', wn.am.get(wn.Pl).crossProvider === undefined);
    ck('engine: …ONE line is owed to the RESUMED conversation (the restart rebuilds the chat)', wn.eng._crossLinesOwed.get('cid-s1')?.text === 'Switched from Member A (Claude subscription) to Member B (DeepSeek) — model sonnet → deepseek-chat', J([...wn.eng._crossLinesOwed]));
    // THE COLD MOVE LANDS (row B-d578, the pool's fallback unit (a), ruling r1516 — was faked here by a link set by hand): the
    // RESUMED process is placed by the REAL chooser through the store's own spawn road — resolveForSpawn's per-session link with
    // ws-create's chooseMember (the restart's model, `resumeOf` = the backend id it resumes)
    // ws-create's OWN chooser line, evaluated verbatim (the r3 legs' road, B-d578 (a) follow (1)): the leg goes red if the
    // resume clause leaves that line — no copy of the call here
    const arrowA = (/chooseMember: (\([^)]*\) => poolChooser\?\.\(.*\)),$/m.exec(fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8')) || [])[1] || null;
    let seenOpts = [];
    const chooseVia = (data) => new Function('poolChooser', 'data', 'accounts', 'return ' + arrowA)((pid, o) => { seenOpts.push(o); return wn.eng.poolChooserForModel(pid, o); }, data, wn.am);
    const spawnVia = (key, data) => { seenOpts = []; return wn.quiet(() => wn.am.resolveForSpawn(wn.Pl, 'claude', { sessionKey: key, chooseMember: chooseVia(data) })); };
    ck('engine: …ws-create\'s OWN chooser line is read and names the resume (the leg drives that line, not a copy of it)', !!arrowA && verdictOf(/resumeOf: String\(data\.resumeId\)/.test(arrowA)), arrowA);
    ck('engine: …the carry names B for this pool under the backend id (cid-s1), from the server id it left (s1)', verdictOf((() => { const c = wn.eng._crossPlacementOwed.get('cid-s1'); return !!c && c.poolId === wn.Pl && c.to === wn.B && c.fromSid === 's1'; })()), J([...wn.eng._crossPlacementOwed]));
    wn.sessions.delete('s1'); const rs = wn.mk('s1b', 'cid-s1');
    const ctl = spawnVia('s1c', { model: 'deepseek-chat' });
    ck('engine: CONTROL — a create naming no resume (the release\'s road) is placed back on Member A by the rules under never: the move would not land', gateOf(ctl) && ctl.poolTarget === wn.A && verdictOf(seenOpts.every((o) => !('resumeOf' in o))), J(ctl && ctl.poolTarget));
    const fk = spawnVia('s1f', { model: 'deepseek-chat', resumeId: 'cid-s1', fork: true });
    ck('engine: …a FORK of it (ws-create\'s line with data.fork) hands the chooser no resumeOf and starts by the rules (Member A)', gateOf(fk) && fk.poolTarget === wn.A && seenOpts.length > 0 && verdictOf(seenOpts.every((o) => !('resumeOf' in o))), J({ target: fk && fk.poolTarget, opts: seenOpts }));
    const sp = spawnVia('s1b', { model: 'deepseek-chat', resumeId: 'cid-s1' });
    ck('engine: …the RESUME (a new server id, s1b, same backend id) starts on Member B — ws-create\'s line names it, the real chooser places it, the spawn\'s own link', gateOf(sp) && sp.poolTarget === wn.B && sp.sessionLink === true && wn.on('s1b') === 'B' && verdictOf(seenOpts.some((o) => o.resumeOf === 'cid-s1')), J({ target: sp && sp.poolTarget, on: wn.on('s1b') }));
    ck('engine: …the POOL\'s default (forDefault) is never placed by the carry', wn.eng.poolChooserForModel(wn.Pl, { model: 'deepseek-chat', forDefault: true, resumeOf: 'cid-s1' }) !== wn.B);
    ck('engine: …another pool never reads this pool\'s carry', wn.eng.crossCarryFor('pool-other', 'cid-s1') === null && wn.eng.crossCarryFor(wn.Pl, 'cid-s1') === wn.B);
    wn.pass();
    ck('engine: …and it is fed once into the resumed conversation (same backend id, a new server id)', !wn.eng._crossLinesOwed.has('cid-s1') && !!rs, J([...wn.eng._crossLinesOwed]));
    // (4) the carry ends on a process that STARTED: s1b registered but has printed nothing since the move (its last output is the
    // world's 20 minutes ago) — the carry stays, so a retry after it died lands on B too
    ck('engine: …a resumed process that has not printed since the move LEAVES the carry — its retry lands on B, not back on A', gateOf(wn.eng._crossPlacementOwed.has('cid-s1')) && (spawnVia('s1d', { model: 'deepseek-chat', resumeId: 'cid-s1' }) || {}).poolTarget === wn.B, J([...wn.eng._crossPlacementOwed]));
    rs._lastPtyDataAt = Date.now(); wn.pass();
    ck('engine: …once it has printed (its CLI started) the carry ends; the pass keeps it on B', !wn.eng._crossPlacementOwed.has('cid-s1') && wn.on('s1b') === 'B', J({ carry: [...wn.eng._crossPlacementOwed], on: wn.on('s1b') }));
    // (5) the half hour, the member no longer listed — each ends the carry: the resume is placed by the rules (A)
    {
      const at = Date.now();
      wn.eng._crossPlacementOwed.set('cid-old', { poolId: wn.Pl, to: wn.B, at: at - 31 * 60e3, fromSid: 'x' });
      ck('engine: …a carry past its half hour is dropped at its read (the rules place the resume)', wn.eng.crossCarryFor(wn.Pl, 'cid-old') === null && !wn.eng._crossPlacementOwed.has('cid-old') && wn.eng.poolChooserForModel(wn.Pl, { model: 'deepseek-chat', resumeOf: 'cid-old' }) === wn.A);
      wn.eng._crossPlacementOwed.set('cid-gone', { poolId: wn.Pl, to: 'acct-not-listed', at, fromSid: 'x' });
      ck('engine: …a carry whose member the pool no longer lists is dropped at its read', wn.eng.crossCarryFor(wn.Pl, 'cid-gone') === null && !wn.eng._crossPlacementOwed.has('cid-gone'));
      wn.eng._crossPlacementOwed.set('cid-pool', { poolId: 'pool-other', to: wn.B, at, fromSid: 'x' });
      ck('engine: …a carry of ANOTHER pool is not this pool\'s resume (the rules place it), and it is left for its own pool', wn.eng.poolChooserForModel(wn.Pl, { model: 'deepseek-chat', resumeOf: 'cid-pool' }) === wn.A && verdictOf(wn.eng._crossPlacementOwed.has('cid-pool')));
      wn.eng._crossPlacementOwed.delete('cid-pool');
    }
    // (2) THE PERSON's LATER PIN WINS, and (3) THE MEMBER MUST STILL SERVE — each in a world of its own, after Allow once
    const movedWorld = (sid, engMod = null) => { const w = pworld({ engMod }); w.client(); w.mk(sid); w.pass(); const cd = w.items.find((x) => x.action && x.action.type === 'pool-cross-provider' && x.status === 'open'); const r = cd ? w.quiet(() => w.eng.answerCrossProviderAsk(cd.action.askId, { answer: 'once' })) : null; return { w, moved: !!(r && r.moved) }; };
    {
      const { w, moved } = movedWorld('s5');
      const cleared = w.quiet(() => w.eng.setConversationPin('s5', null));
      const keptOnClear = w.eng._crossPlacementOwed.has('cid-s5');
      const pinned = w.quiet(() => w.eng.setConversationPin('s5', w.A));
      ck('engine: THE LATER PIN WINS — after the move, pinning the conversation to another member ends the carry AND its owed line (clearing a pin does not)', gateOf(moved) && gateOf(cleared.ok) && gateOf(keptOnClear) && gateOf(pinned.ok) && !w.eng._crossPlacementOwed.has('cid-s5') && !w.eng._crossLinesOwed.has('cid-s5') && w.eng.poolChooserForModel(w.Pl, { model: 'deepseek-chat', resumeOf: 'cid-s5' }) !== w.B, J({ moved, keptOnClear, carry: [...w.eng._crossPlacementOwed] }));
    }
    {
      const { w, moved } = movedWorld('s6');
      const nowS = Math.floor(Date.now() / 1000);
      const cacheB = path.join(w.cacheDir, w.B + '.json');
      fsx.writeFileSync(cacheB, JSON.stringify({ fetchedAt: Date.now() - 1000, source: 'on-demand', fiveHour: { utilization: 1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 1, resetsAt: nowS + 3 * 86400 } }));
      const lines = []; const o = console.log; console.log = (...a) => lines.push(a.join(' '));
      let r6; try { r6 = w.eng.poolChooserForModel(w.Pl, { model: 'deepseek-chat', resumeOf: 'cid-s6' }); w.eng.poolChooserForModel(w.Pl, { model: 'deepseek-chat', resumeOf: 'cid-s6' }); } finally { console.log = o; }
      ck('engine: THE MEMBER MUST STILL SERVE — B at its wall when the resume comes: the carry is dropped (and the line it owed), said ONCE (a second ask says nothing), the rules place the resume', gateOf(moved) && r6 !== w.B && !w.eng._crossPlacementOwed.has('cid-s6') && !w.eng._crossLinesOwed.has('cid-s6') && lines.filter((l) => /does not land on .* — it cannot serve now/.test(l)).length === 1, J({ moved, r6, lines: lines.filter((l) => /\[pool\]/.test(l)).slice(0, 3) }));
    }
    // THE FAMILY (round wk9ee639n's must): the resume judges the moved-to member under the CONVERSATION's family — a spent scoped
    // cap of ANOTHER family (B's Fable week, the conversation on Sonnet) is no «cannot serve»: the carry stands, the resume lands on B.
    // RED: the check as it stood (no family) — an engine copy with the family argument cut reads every bucket and puts it back.
    {
      const famLeg = (engMod, hinted = false) => {
        const { w, moved } = movedWorld('s8', engMod);
        const nowS = Math.floor(Date.now() / 1000);
        fsx.writeFileSync(path.join(w.cacheDir, w.B + '.json'), JSON.stringify({ fetchedAt: Date.now() - 1000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: nowS + 3 * 86400 }] }));
        return { moved, r: w.quiet(() => w.eng.poolChooserForModel(w.Pl, { model: 'claude-sonnet-5', hinted, resumeOf: 'cid-s8' })), w };
      };
      const f1 = famLeg(null);
      ck('engine: THE FAMILY — the moved-to member\'s Fable week spent while the conversation runs Sonnet: it still serves, the carry stands and the resume lands on B', gateOf(f1.moved) && f1.r === f1.w.B && verdictOf(f1.w.eng._crossPlacementOwed.has('cid-s8')), J({ moved: f1.moved, r: f1.r }));
      const { mutantCopies: mcF } = await import('./mutant-copy.mjs');
      const fsrc = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      const { anchored: anchoredF } = await import('./scratch.mjs');
      const famCopy = anchoredF(fsrc, 'if (memberCanServe(poolId, to, null, null, Date.now(), hinted ? null : fam)) return to;', 'if (memberCanServe(poolId, to)) return to; /* PATCHED: no family */', 'the carry check without the family');
      const f2 = famLeg(mcF('carry-family', path.resolve('.')).load('src/server/usage-pool-engine.js', famCopy, 'no-family'));
      ck('engine: CONTROL — the check with no family (as it stood) reads the other family\'s spent week as «cannot serve»: the resume goes back by the rules (red)', !!f2 && gateOf(f2.moved) && f2.r !== f2.w.B, J(f2 && { moved: f2.moved, r: f2.r }));
      // (r2238) a HINTED family (a resume naming no model — the instance default stands in) is no fact about the conversation:
      // the carry is judged under EVERY bucket then — the other family's spent week stops it, the rules place the resume
      const fh = famLeg(null, true);
      ck('engine: …the same scene with the family only HINTED (a resume naming no model): judged under every bucket, the carry is dropped and the rules place it', gateOf(fh.moved) && fh.r !== fh.w.B && !fh.w.eng._crossPlacementOwed.has('cid-s8'), J({ moved: fh.moved, r: fh.r }));
    }
    // POOL UNIT (b) (row B-d578, ruling r1516 — before any provider id reaches a decision): a THIRD-PARTY PROVIDER's record as a
    // member names ITS OWN provider (accounts.memberProviderOf → providerRecordOf), and one the store does not hold names an
    // «unknown» provider of its own that serves no model — never null, which the pool reads as its OWN first-party provider.
    // RED: the release's accounts (a `pv-` id is no account ⇒ null) — the pool's reader then calls it the pool's own provider.
    {
      const { sameProvider, resolveModel } = require(path.resolve('src/account-pool-auto.js'));
      const R = { id: 'pv-fixture-router', kind: 'openai-chat', label: 'Router', models: [{ id: 'router-1' }], modelsSource: 'manual' };
      const look = (w) => (acct) => (acct.id === R.id ? R : acct.id === w.B ? Q : null);
      const w = pworld(); w.am.setProviderLookup(look(w));
      const own = w.eng.memberProvider(w.A), pr = w.eng.memberProvider(R.id), gone = w.eng.memberProvider('pv-fixture-gone');
      ck('engine: POOL UNIT (b) — a provider\'s record as a member names ITS provider (the store\'s own record), never the pool\'s', !!pr && pr.id === R.id && !sameProvider(own, pr), J({ own: own && own.id, pr: pr && pr.id }));
      ck('engine: …one the store does not hold names an «unknown» provider of ITS OWN that serves no model — not the pool\'s, not «agrees with any»', !!gone && gone.id === 'pv-fixture-gone' && gone.known === false && !sameProvider(own, gone) && resolveModel(gone, 'claude-sonnet-5') === null, J(gone));
      ck('engine: …an ACCOUNT member is read as before (the first-party subscription, the DeepSeek row)', !!own && own.firstParty === true && w.eng.memberProvider(w.B)?.id === Q.id, J({ own, B: w.eng.memberProvider(w.B) }));
      const { mutantCopies: mcB } = await import('./mutant-copy.mjs');
      const { anchored: anchoredB } = await import('./scratch.mjs');
      const asrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
      const { AccountManager: AM0 } = mcB('pool-b-accounts', path.resolve('.')).load('src/accounts.js', anchoredB(asrc, '    if (!x) return this._providerMemberOf(id);', '    if (!x) return null;', 'the release: a provider id is no account'), 'release-member-provider');   // stale-pins: kept (the copy WRITES the release's line)
      const am0 = new AM0({ dataDir: fsx.mkdtempSync(path.join(scr, 'pool-b-')) }); am0.setProviderLookup(look(w));
      const p0 = am0.memberProviderOf(R.id);
      ck('engine: CONTROL — the release\'s accounts answer null for the provider\'s id, and the pool\'s reader agrees it with ITS OWN provider (a hot, unasked move): red', p0 === null && verdictOf(sameProvider(p0, own)), J({ p0 }));
    }
    // POOL UNIT (c) (row B-d578, ruling r1516): a conversation held by a PROVIDER member bills THAT provider — its usage is
    // attributed to the provider's id (priced as the provider's: its own row, or «unknown»), never the credential link's member.
    // ws-create stamps a pooled spawn that landed on a provider (its process HOLDS it: the key rides the env, no link); usage
    // attribution asks accounts.poolMemberOfSession, which honours that stamp before the link on any harness.
    // RED: the release's accounts read the link first on a hot-switch harness — the provider's rows go to Member A.
    // B-87fd (3), the cost stage's cure (主开发 r6511), restated by its words: the attribution writer takes THE PROCESS's HOLD FIRST
    // (a provider whatever the harness), then the record — so its red is a writer that asks the record first, beside the accounts' own.
    {
      const R = { id: 'pv-fixture-router', kind: 'openai-chat', label: 'Router', models: [{ id: 'router-1' }], modelsSource: 'manual' };
      const w = pworld(); const look = (acct) => (acct.id === R.id ? R : acct.id === w.B ? Q : null); w.am.setProviderLookup(look);
      const s9 = w.mk('s9'); s9._heldPoolMember = R.id;   // linked to Member A as every spawn of this world; stamped as ws-create stamps a provider spawn
      w.mk('s10');                                            // a conversation with no provider stamp
      const recs = [];
      const attr = (am, cid) => { recs.length = 0; require(path.resolve('src/server/usage-attribution.js')).create({ activeSessions: w.sessions, accounts: am, usageHistory: { recordAttribution: (r) => recs.push(r) } }).recordUsageAttribution({ claudeSessionId: cid, accountId: w.Pl }); return recs[0] || null; };
      const held = w.am.poolMemberOfSession(w.Pl, s9, 's9'), r9 = attr(w.am, 'cid-s9'), r10 = attr(w.am, 'cid-s10');
      ck('engine: POOL UNIT (c) — a conversation held by a provider member IS that member (origin «provider»), and its usage is attributed to the provider, the pool kept as its tag', held.id === R.id && held.origin === 'provider' && !!r9 && r9.acct === R.id && r9.pool === w.Pl, J({ held, r9 }));
      ck('engine: …a conversation with no provider stamp is attributed as before (its link: Member A)', !!r10 && r10.acct === w.A && r10.pool === w.Pl, J(r10));
      ck('engine: …the spawn stamps it: ws-create holds a pooled spawn that landed on a provider (its poolTarget), whatever the hot switch', verdictOf(/if \(pa && pa\.type === 'pooled' && spawnAccount\.kind === 'provider' && spawnAccount\.poolTarget\) heldPoolMember = spawnAccount\.poolTarget;/.test(fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8'))));
      const { mutantCopies: mcC } = await import('./mutant-copy.mjs');
      const { anchored: anchoredC } = await import('./scratch.mjs');
      const csrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
      const { AccountManager: AMc } = mcC('pool-c-accounts', path.resolve('.')).load('src/accounts.js', anchoredC(csrc, "    if (stamp && this._providerMemberOf(stamp)) return { id: stamp, held: true, origin: 'provider' };\n", '', 'the release: the link first'), 'release-attribution');
      const amc = new AMc({ dataDir: w.am.dataDir }); amc.setProviderLookup(look);
      const heldC = amc.poolMemberOfSession(w.Pl, s9, 's9');
      ck('engine: CONTROL — the release\'s accounts read the LINK first on a hot-switch harness: the provider-held conversation is read as Member A (red)', !!heldC && heldC.id === w.A, J(heldC));
      const uasrc = fsx.readFileSync(path.resolve('src/server/usage-attribution.js'), 'utf8');
      const UAr = mcC('pool-c-attribution', path.resolve('.')).load('src/server/usage-attribution.js', anchoredC(uasrc, '      const hold = holdOf(acct, stamp);', '      const hold = null;', 'the record first: the hold not asked'), 'record-first');
      const rr = []; UAr.create({ activeSessions: w.sessions, accounts: w.am, usageHistory: { recordAttribution: (r) => rr.push(r) } }).recordUsageAttribution({ claudeSessionId: 'cid-s9', accountId: w.Pl });
      ck('engine: CONTROL — a writer that asks the record first (the hold not asked) attributes the provider\'s usage to Member A (red)', !!rr[0] && rr[0].acct === w.A, J(rr[0] || null));
    }
    // Deny: nothing moves, not asked again
    const wd = pworld(); wd.client(); wd.mk('s2'); wd.pass();
    const c3 = wd.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
    const dn = wd.eng.answerCrossProviderAsk(c3.action.askId, { answer: 'deny' });
    wd.pass(); wd.pass();
    ck('engine: Deny ⇒ nothing moves, the item resolved, no new card on the next passes (quiet 6 h)', gateOf(dn.ok) && dn.state === 'denied' && wd.on('s2') === 'A' && wd.items.length === 1 && c3.status === 'done' && !wd.sent.length, J(wd.items));
    ck('engine: an answer to a request that is gone ⇒ ask_unknown; a bad answer ⇒ bad_args', wd.eng.answerCrossProviderAsk('nope', { answer: 'once' }).code === 'ask_unknown');
    // Always ⇒ the pool's setting, and later walls move by themselves
    const wa = pworld(); wa.client(); wa.mk('s3'); wa.pass();
    const c4 = wa.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
    const al = wa.quiet(() => wa.eng.answerCrossProviderAsk(c4.action.askId, { answer: 'always' }));
    ck('engine: Always for this pool ⇒ the pool\'s crossProvider = allow AND this conversation moves (cold, deepseek-chat)', gateOf(al.ok) && al.state === 'always' && gateOf(al.moved) && wa.am.get(wa.Pl).crossProvider === 'allow' && wa.on('s3') === 'B' && wa.sent[0].affected[0].model === 'deepseek-chat', J(al));
    // allow from the start: the pass itself makes the cold move, no card
    const wl = pworld({ cross: 'allow' }); wl.client(); wl.mk('s4'); wl.quiet(() => wl.pass());
    ck('engine, allow: the pass makes the COLD move itself — no card; the restart names deepseek-chat; the line is owed', wl.on('s4') === 'B' && !wl.items.length && wl.sent.length === 1 && !('own' in wl.sent[0].affected[0]) && wl.sent[0].affected[0].model === 'deepseek-chat' && verdictOf(wl.eng._crossLinesOwed.has('cid-s4')), J({ on: wl.on('s4'), items: wl.items, sent: wl.sent }));
    ck('engine: list() names the setting and the current member\'s provider', verdictOf((() => { const row = wl.am.list().accounts.find((x) => x.id === wl.Pl); return row && row.crossProvider === 'allow' && row.currentProvider && row.currentProvider.label === 'Claude subscription'; })()));
    // a model the other provider cannot serve: refused by name, no card
    const wm = pworld({ cross: 'allow' }); wm.client(); const sm = wm.mk('s5'); sm._pickedModel = 'gemini-3-pro-preview'; sm._spawnModel = 'gemini-3-pro-preview';
    wm.quiet(() => wm.pass());
    ck('engine, allow: a conversation whose model DeepSeek cannot serve stays (nothing moves, no card)', wm.on('s5') === 'A' && !wm.items.length && !wm.sent.length, J({ on: wm.on('s5'), items: wm.items }));
    // THE DOORS THAT RE-POINT A LINK HOT never cross providers (a cross move is the cold one, its line, its restart)
    const wr = pworld({ cross: 'allow' }); wr.client(); wr.mk('s6'); const s7 = wr.mk('s7'); s7._poolPin = { memberId: wr.B, at: Date.now(), by: 'user' };
    ck('engine: a REMOVAL\'s verdict (it re-points links hot) never names another provider — even under allow (the pass\'s cold move does that)', wr.eng.removalTargetFor(wr.Pl, wr.A, 's6') === null, String(wr.eng.removalTargetFor(wr.Pl, wr.A, 's6')));
    ck('engine: …nor follows a PIN onto another provider (the pin is the owner\'s, its move the cold one)', wr.eng.removalTargetFor(wr.Pl, wr.A, 's7') === null, String(wr.eng.removalTargetFor(wr.Pl, wr.A, 's7')));
    const gp = wr.eng.gatherPlan(wr.Pl, wr.B);
    ck('engine: "Move every conversation here" onto a member of another provider moves NONE of them (they stay: other-provider; the pinned one: pinned)', gp.move.length === 0 && gateOf(gp.skip.some((x) => x.sid === 's6' && x.why === 'other-provider')) && verdictOf(gp.skip.some((x) => x.sid === 's7' && x.why === 'pinned')), J(gp));
    // a member the store no longer knows answers the pool's own provider — never "unknown" (which agrees with any)
    wr.am._state.accounts = wr.am._state.accounts.filter((x) => x.id !== wr.A);
    ck('engine: a DELETED member\'s conversations are judged as the pool\'s own provider: its verdict never names DeepSeek through the unknown door', wr.eng.removalTargetFor(wr.Pl, wr.A, 's6') === null, String(wr.eng.removalTargetFor(wr.Pl, wr.A, 's6')));
    let threw = null; try { wm.am.updatePool(wm.Pl, { crossProvider: 'sometimes' }); } catch (e) { threw = e.message; }
    ck('engine: the setting refuses anything but never / allow, by name', threw === "crossProvider must be 'never' or 'allow'", threw);
  }

  // ── q-055 (lane pool-provider-latents, design q-055-pool-provider-verify M1 + M2): the two LATENT cross-provider moves
  // the verify found in P0b, closed before the provider store's lookup is wired (today every pool is one provider).
  // M1 — THE DEVICE'S SEALED ORDERS: the order names each path's provider and each conversation's; the device's LOCAL
  //   fallback moves a link only onto a member of the provider it points at NOW (src/sealed-orders.js — the daemon obeys
  //   the same file), under never and allow alike; an older hub's order walks as before; an older daemon only ever sees
  //   the links of the ranked list's provider.
  // M2 — ACCOUNT DELETION: the store's heal re-points a deleted member's conversations and the default only onto ITS
  //   provider; nobody of it left ⇒ UNPLACED (never the default of another provider), and the engine decides it from the
  //   deleted member: its own provider, the pool's 'allow', or the owner's card 「账号已删，<对话> 需要你选一个 <provider> 账号」.
  {
    const SO = require(path.resolve('src/sealed-orders.js'));
    const PK = 'pv-claude-subscription', QK = 'pv-deepseek';
    const ranked = [{ id: 'a', dir: '/s/a', creds: '/s/a/c', provider: PK }, { id: 'c', dir: '/s/c', creds: '/s/c/c', provider: PK }];
    const order = { poolId: 'p', linkPath: '/s/p', ranked, currentId: 'a', provider: PK, linkPaths: ['/l/p/s1'], links: [{ path: '/l/p/s1', provider: PK }, { path: '/l/p/s2', provider: QK }], members: { a: PK, b: QK, c: PK } };
    const pickIn = (S, o, link, cur) => S.deviceFallback({ orders: o, link, currentDir: cur ? '/s/' + cur : null, currentId: cur });
    const pick = (o, link, cur) => pickIn(SO, o, link, cur);
    const legacy = { poolId: 'p', linkPath: '/s/p', ranked: [{ id: 'a', dir: '/s/a' }, { id: 'b', dir: '/s/b' }], linkPaths: ['/l/p/s2'] };
    ck('M1 device: an order from an OLDER hub (no provider field) walks exactly as before — the first ranked member it is not on', pick(legacy, '/l/p/s2', 'a').next?.id === 'b' && pick(legacy, '/s/p', 'b').next?.id === 'a' && pick({ ...legacy, ranked: [{ id: 'a', dir: '/s/a' }] }, '/s/p', 'a').why === 'no-fallback');
    const q2 = pick(order, '/l/p/s2', 'b');
    ck('M1 device: a TWO-PROVIDER order under never — the DeepSeek conversation\'s link is NEVER moved onto a Claude member (no-same-provider, named)', q2.next === null && q2.why === 'no-same-provider' && q2.provider === QK, J(q2));
    ck('M1 device: …under allow the same (the device\'s move is HOT: another provider is the hub\'s cold move or the owner\'s card) — the rule reads no setting', pick({ ...order, crossProvider: 'allow' }, '/l/p/s2', 'b').next === null);
    ck('M1 device: a conversation of the ranked list\'s provider still falls back — onto its own provider\'s next member', pick(order, '/l/p/s1', 'a').next?.id === 'c' && pick(order, '/s/p', 'a').next?.id === 'c');
    const ms = pick(order, '/l/p/s1', 'b');
    ck('M1 device: a link that points NOW at another provider\'s member than the order recorded (moved after the push) ⇒ nothing (moved-since): only the hub decides', ms.next === null && ms.why === 'moved-since', J(ms));
    ck('M1 device: a provider the order cannot name (a link it never listed, a member it does not know) ⇒ nothing (provider-unknown) — never a guess', pick(order, '/l/p/s9', 'zz').why === 'provider-unknown' && pick(order, '/l/p/s9', 'zz').next === null);
    ck('M1 device: a ranked row WITHOUT a provider in an order that has them never matches (a missing field never widens)', pick({ ...order, ranked: [{ id: 'x', dir: '/s/x' }] }, '/l/p/s1', 'a').next === null);
    const pf = SO.orderProviderFields({ ranked: [{ id: 'a', dir: '/s/a' }], links: [{ path: '/l/1', member: 'a' }, { path: '/l/2', member: 'b' }, { path: '/l/3', member: null }], memberIds: ['a', 'b'], defaultMember: 'a', providerKeyOf: (id) => (id === 'b' ? QK : PK) });
    ck('M1 hub: orderProviderFields — every ranked path and every link names its provider, the members table covers each link\'s target, and linkPaths (all an OLDER daemon reads) holds only the ranked provider\'s links',
      pf.provider === PK && pf.ranked[0].provider === PK && J(pf.links) === J([{ path: '/l/1', provider: PK }, { path: '/l/2', provider: QK }, { path: '/l/3', provider: PK }]) && pf.members.b === QK && J(pf.linkPaths) === J(['/l/1', '/l/3']), J(pf));
    // RED MUTANT: the device rule without its provider filter (the old ranked[0] walk on a provider-aware order)
    const ML = MP; // the provider section's scratch copies (one exit hook per suite section)
    const soSrc = fsx.readFileSync(path.resolve('src/sealed-orders.js'), 'utf8');
    const SOA = "const next = ranked.find((m) => m.provider != null && String(m.provider) === provider) || null;";
    ck('M1 mutant: the anchor (the device\'s provider filter) hits once', soSrc.split(SOA).length === 2);
    if (soSrc.split(SOA).length === 2) {
      const SOm = ML.load('src/sealed-orders.js', editAnchor(soSrc, SOA, 'const next = ranked[0] || null; // PATCHED: the provider filter dropped', "src/sealed-orders.js"), 'filter-dropped');
      const bad = pickIn(SOm, order, '/l/p/s2', 'b');
      ck('M1 mutant RED: the filter dropped ⇒ the device moves the DeepSeek conversation onto the Claude member (the cross-provider reflex the order forbids)', gateOf(bad.next) && bad.next.id === 'a' && q2.next === null, J(bad));
    }

    // THE REAL ENGINE + STORE: a world of members with their providers (the provider store's lookup per ACCOUNT)
    const R = { id: 'pv-openrouter', kind: 'openrouter', label: 'OpenRouter', models: [{ id: 'deepseek-chat' }] };
    const live = (fetched = Date.now() - 60000) => { const nowS = Math.floor(Date.now() / 1000); return { fetchedAt: fetched, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } }; };
    const lworld = ({ members, def = 0, cross = null, AM = AccountManager, E = null }) => {   // E: an engine module (a red's copy)
      const root = fsx.mkdtempSync(path.join(scr, 'l-'));
      const dataDir = path.join(root, 'data');
      const am = new AM({ dataDir });
      if (!am.poolSupported()) return null;
      const ids = members.map(([name]) => am.createSubscription({ name }).id);
      for (const x of ids) fsx.writeFileSync(path.join(am.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
      const provs = new Map(ids.map((id, i) => [id, members[i][1]]));
      am.setProviderLookup((acct) => provs.get(acct.id) || null);
      const Pl = am.createPool({ name: 'Pool' }).id;
      am.setPoolTarget(Pl, ids[def]); am.updatePool(Pl, { auto: true, hot: true, ...(cross ? { crossProvider: cross } : {}) });
      const cacheDir = path.join(dataDir, 'usage-cache'); fsx.mkdirSync(cacheDir, { recursive: true });
      for (const x of ids) fsx.writeFileSync(path.join(cacheDir, x + '.json'), JSON.stringify(live()));
      const sessions = new Map(), notices = [], sent = [], items = [], orders = [];
      const clients = new Set();
      const todos = {
        add(key, it) { const id = 'ut-' + (items.length + 1); items.push({ ...it, id, key, status: 'open' }); return { id }; },
        setStatus(id, status, by) { const it = items.find((x) => x.id === id); if (it) { it.status = status; it.by = by; } return it; },
        openItems() { return items.filter((x) => x.status === 'open'); }, onStatus() { },
      };
      const eng = (E || require(path.resolve('src/server/usage-pool-engine.js'))).create({
        app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
        wss: { clients }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ t, o }), serverSetting: () => undefined, getAccounts: () => am,
        getHosts: () => ({ device: async () => ({ poolOrders: async (o) => { orders.push(JSON.parse(JSON.stringify(o))); }, ackPoolOrdersLog() { } }) }),
        getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
        getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
        getQuotaProbe: () => null, getSessionMetaStore: () => null, getUserTodos: () => todos,
      });
      eng.usageEstimator.burnFor = () => ({});
      eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
      const mk = (sid, member, model = 'sonnet') => {
        const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: Pl, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
          _spawnModel: model, _pickedModel: model, _pickedModelAt: Date.now(), _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle' };
        sessions.set(sid, s); am.ensureSessionPoolLink(Pl, sid, member, { why: 'spawn' });
        return s;
      };
      const name = (id) => (id == null ? 'none' : (ids.indexOf(id) >= 0 ? 'ABCDEFG'[ids.indexOf(id)] : String(id)));
      const on = (sid) => name(am.poolCurrentFor(Pl, sid));
      // THE DELETE ROUTE's own wiring (account-usage-routes: the engine decides, then the unplaced pools are decided at once)
      const del = (id) => { am.remove(id, { chooseDefault: (p, f) => eng.decideDefaultTarget(p, f) || eng.fallbackDefaultTarget(p, f), chooseLink: (p, f, sid) => eng.removalTargetFor(p, f, sid) }); };
      const quietly = (f) => { const o = console.log, w2 = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { f(); } finally { console.log = o; console.warn = w2; } return lines; };
      const pass = () => quietly(() => { eng._poolAutoLast.clear(); eng._poolSwitchAt.clear(); eng.maybePoolAutoSwitchForPool(Pl, { force: true }); });
      const client = () => clients.add({ readyState: 1, send: (p) => sent.push(JSON.parse(p)) });
      return { am, eng, ids, Pl, sessions, notices, sent, items, orders, mk, on, name, del, pass, client, quietly, cacheDir, dataDir };
    };
    const tick = () => new Promise((r) => setImmediate(r));
    const w1 = lworld({ members: [['Member A', null], ['Member B', Q], ['Member C', null]] });
    if (!w1) ck('M1/M2 engine SKIP — pools unsupported on this platform', true);
    else {
      // M1 — the hub's order: s on A (Claude), t on B (DeepSeek — a conversation the owner allowed onto it)
      const [A1, B1, C1] = w1.ids;
      w1.mk('s', A1); w1.mk('t', B1);
      await w1.eng.pushSealedOrders(w1.Pl); await tick();
      const o1 = w1.orders[w1.orders.length - 1] || {};
      const lt = w1.am.sessionPoolLinkPath(w1.Pl, 't'), ls = w1.am.sessionPoolLinkPath(w1.Pl, 's');
      ck('M1 hub: the pushed order names its providers — ranked = the default\'s provider only (A, C), each path tagged; the members table names B DeepSeek',
        (o1.ranked || []).length === 2 && gateOf(o1.ranked.every((r) => r.provider === 'pv-claude-subscription')) && gateOf(o1.members) && o1.members[B1] === 'pv-deepseek' && o1.provider === 'pv-claude-subscription', J(o1));
      ck('M1 hub: …every link with its conversation\'s provider, and linkPaths (an OLDER daemon\'s only field) WITHOUT the DeepSeek conversation\'s link — an older daemon can never match it',
        gateOf((o1.links || []).some((l) => l.path === lt && l.provider === 'pv-deepseek')) && gateOf((o1.links || []).some((l) => l.path === ls && l.provider === 'pv-claude-subscription')) && gateOf(o1.linkPaths.includes(ls)) && !o1.linkPaths.includes(lt), J({ links: o1.links, linkPaths: o1.linkPaths }));
      const dv = SO.deviceFallback({ orders: o1, link: lt, currentDir: w1.am.subDir(B1), currentId: B1 });
      const ds2 = SO.deviceFallback({ orders: o1, link: ls, currentDir: w1.am.subDir(A1), currentId: A1 });
      ck('M1 hub → device: the pushed order, judged by the device\'s rule — the DeepSeek conversation stays (no-same-provider), the Claude one falls back to C', dv.next === null && dv.why === 'no-same-provider' && gateOf(ds2.next) && ds2.next.id === C1, J({ dv, ds2 }));
      // the one-provider pool's order: linkPaths = every link, as before
      const w0 = lworld({ members: [['Member A', null], ['Member B', null]] });
      w0.mk('s', w0.ids[0]); w0.mk('t', w0.ids[1]);
      await w0.eng.pushSealedOrders(w0.Pl); await tick();
      const o0 = w0.orders[w0.orders.length - 1] || {};
      ck('M1 hub: a ONE-provider pool\'s order keeps every link in linkPaths (as before) and the old ranked rows (+ the provider tag)', gateOf(o0.linkPaths) && o0.linkPaths.length === 2 && o0.ranked.length === 2 && verdictOf(o0.ranked.every((r) => r.id && r.dir && r.creds && r.provider === 'pv-claude-subscription')), J(o0));
      // the cold cross move pushes the order at once (the moved link leaves linkPaths before a server-down window opens)
      const wx = lworld({ members: [['Member A', null], ['Member B', Q]], cross: 'allow' });
      fsx.writeFileSync(path.join(wx.cacheDir, wx.ids[0] + '.json'), JSON.stringify({ ...live(), fiveHour: { utilization: 1, resetsAt: Math.floor(Date.now() / 1000) + 7200 } }));
      wx.client(); wx.mk('x', wx.ids[0]); wx.pass(); await tick(); await tick();
      const lx = wx.am.sessionPoolLinkPath(wx.Pl, 'x'), ox = wx.orders[wx.orders.length - 1] || {};
      ck('M1 hub: a COLD cross move (allow) re-pushes the order at once — its link now named DeepSeek and gone from linkPaths', wx.on('x') === 'B' && wx.orders.length >= 2 && gateOf((ox.links || []).some((l) => l.path === lx && l.provider === 'pv-deepseek')) && !(ox.linkPaths || []).includes(lx), J({ on: wx.on('x'), n: wx.orders.length, ox }));

      // M2 — deletion. A = DeepSeek (the deleted one), B = OpenRouter (serves deepseek-chat), C = Claude (the default)
      const w2 = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2 });
      const [A2, B2, C2] = w2.ids;
      w2.mk('t', A2, 'deepseek-chat'); w2.mk('u', C2, 'sonnet');
      w2.quietly(() => w2.del(A2));
      ck('M2 store: the deleted DeepSeek member\'s conversation is UNPLACED — its link gone, it bills NOBODY (never the Claude default, never OpenRouter)',
        w2.on('t') === 'none' && !fsx.existsSync(w2.am.sessionPoolLinkPath(w2.Pl, 't')) && w2.am.unplacedOf(w2.Pl, 't')?.member === A2 && w2.am.unplacedOf(w2.Pl, 't')?.provider?.label === 'DeepSeek', J({ on: w2.on('t'), mark: w2.am.unplacedOf(w2.Pl, 't') }));
      ck('M2 store: …the other conversation and the default untouched', w2.on('u') === 'C' && w2.am.poolCurrent(w2.Pl) === C2);
      ck('M2 engine: a deleted member answers the provider it SERVED (goneProviderOf): the removal verdict for its conversation names nobody (no DeepSeek left), never C', w2.eng.removalTargetFor(w2.Pl, A2, 't') === null && w2.am.goneProviderOf(A2)?.label === 'DeepSeek', String(w2.eng.removalTargetFor(w2.Pl, A2, 't')));
      const l2 = w2.pass();
      const card = w2.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
      ck('M2 engine, never: the pass moves NOTHING and ONE For-you card asks — «Account deleted — "t" needs you to pick a DeepSeek account» (the exhausted case\'s card: Allow once / Always / Deny, offering OpenRouter as deepseek-chat)',
        w2.on('t') === 'none' && w2.items.length === 1 && gateOf(card) && card.text === 'Account deleted — "t" needs you to pick a DeepSeek account' && card.kind === 'action' && card.urgency === 'high' && card.action.memberId === B2 && card.i18n.text.key === 'Account deleted — "{title}" needs you to pick a {provider} account' && verdictOf(/Allow once moves it to Member B \(OpenRouter\) — it restarts and its model becomes deepseek-chat/.test(card.detail)), J({ items: w2.items, log: l2.filter((l) => /unplaced|pool/.test(l)).slice(0, 4) }));
      w2.pass();
      ck('M2 engine: the next pass files no second card', w2.items.length === 1, J(w2.items.map((x) => x.id)));
      w2.client();
      const yes = w2.quietly(() => { w2._ans = w2.eng.answerCrossProviderAsk(card.action.askId, { answer: 'once' }); });
      const ans = w2._ans;
      ck('M2 engine: Allow once ⇒ the COLD move onto OpenRouter (link → B, ONE restart request naming deepseek-chat), the mark cleared, the line owed naming the deleted member and both providers',
        gateOf(ans) && ans.moved === true && w2.on('t') === 'B' && w2.sent.length === 1 && w2.sent[0].affected[0].model === 'deepseek-chat' && !w2.am.unplacedOf(w2.Pl, 't') && w2.eng._crossLinesOwed.get('cid-t')?.text === 'Switched from Member A (DeepSeek) to Member B (OpenRouter) — model deepseek-chat → deepseek-chat', J({ ans, sent: w2.sent, owed: [...w2.eng._crossLinesOwed], yes: yes.slice(0, 3) }));
      // B-87fd (3) (A) × the restart form (主开发 r6708 / r6716): THE MEETING — the pool's restart HANDS the guard the member it lands on (the
      // move's target), and the guard reads that member before its «no member» reply; the restart form's order stands (the guard, the hold,
      // the go, the page, the count). K1: the guard asked ONCE for the restart's turn, under the member that bills it. RED (the meeting
      // itself): the guard that answers «no member» first refuses the restart, and the conversation stays on the deleted member
      {
        const { mutantCopies: mcM } = await import('./mutant-copy.mjs');
        const { anchored: anchoredM } = await import('./scratch.mjs');
        const MM = mcM('pool-meeting', path.resolve('.'));
        const gsrc = fsx.readFileSync(path.resolve('src/server/spend-guard.js'), 'utf8'), esrc = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
        const Gred = MM.write('src/server/spend-guard.js', anchoredM(gsrc, "      noMember: (reason === 'pool-restart' || reason === 'pool-restart-press') && identityHint && identityHint.key ? null : noMemberFact(session),", '      noMember: noMemberFact(session),', 'the guard\'s «no member» first, for every reason'), 'guard-no-member-first');   // stale-pins: kept (the red's own text: the guard's «no member» first)
        const Ered = MM.load('src/server/usage-pool-engine.js', anchoredM(esrc, "const spendGuard = require('./spend-guard.js').create({", `const spendGuard = require(${JSON.stringify(Gred)}).create({`, 'the engine on the red guard'), 'engine-on-the-red-guard');
        const scene = (E) => { const w = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2, E }); const [Ax, Bx] = w.ids;
          w.mk('t', Ax, 'deepseek-chat'); w.quietly(() => w.del(Ax)); w.quietly(() => w.pass());
          const c = w.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
          const asks = [], notes = []; const g = w.eng.spendGuard, orig = g.authorize, origNote = g.note;
          g.authorize = (q) => { const v = orig.call(g, q); if (q && q.reason === 'pool-restart') asks.push({ key: q.identity && q.identity.key, ok: !!(v && v.ok), why: v && v.why }); return v; };
          g.note = (q) => { if (q && q.reason === 'pool-restart') notes.push((q.identity && q.identity.key) || null); return origNote.call(g, q); };   // r6721 (4): the count too
          w.client(); let ans = null; w.quietly(() => { ans = c ? w.eng.answerCrossProviderAsk(c.action.askId, { answer: 'once' }) : null; });
          return { card: !!c, moved: !!(ans && ans.moved), on: w.on('t'), sent: w.sent.length, unplaced: !!w.am.unplacedOf(w.Pl, 't'), asks, notes, B: Bx }; };
        const now = scene(null);
        ck('M2 r6716 K1: the restart of the conversation the person allowed is judged ONCE and counted ONCE, both under the member it lands on (B, handed by the restart), and ONE restart is sent', gateOf(now.card) && gateOf(now.moved) && now.on === 'B' && !now.unplaced && now.sent === 1 && now.asks.length === 1 && now.asks[0].ok === true && now.asks[0].key === now.B && now.notes.length === 1 && now.notes[0] === now.B, J(now));
        const red = scene(Ered);
        ck('M2 RED (the meeting itself): the guard that answers «no member» first refuses the restart, and the conversation stays on the deleted member, nothing sent', red.on === 'none' && gateOf(red.unplaced) && red.sent === 0 && red.asks.length >= 1 && verdictOf(red.asks.every((a) => a.ok === false && a.why === 'no-member')), J(red));
      }
      // no other provider serves its model: the card says so, without answers — ONCE (the mark keeps it across a restart)
      const w3 = lworld({ members: [['Member A', Q], ['Member B', { ...R, models: [{ id: 'other/model' }] }], ['Member C', null]], def: 2 });
      const [A3] = w3.ids;
      w3.mk('t', A3, 'deepseek-chat');
      w3.quietly(() => w3.del(A3)); w3.pass(); w3.pass();
      const c3 = w3.items[0];
      ck('M2 engine: nobody can serve its model ⇒ ONE card with the words alone (no answer to move it), asked ONCE — the mark remembers it',
        w3.items.length === 1 && gateOf(c3) && !c3.action && c3.kind === 'action' && c3.text === 'Account deleted — "t" needs you to pick a DeepSeek account' && gateOf(/no other provider in the pool serves its model/.test(c3.detail)) && w3.on('t') === 'none' && !!w3.am.unplacedOf(w3.Pl, 't')?.asked, J(w3.items));
      const reread = new AccountManager({ dataDir: w3.dataDir });
      ck('M2 store: the mark is PERSISTED (a restart keeps the conversation unplaced, its provider and that it was asked)', reread.unplacedOf(w3.Pl, 't')?.provider?.label === 'DeepSeek' && !!reread.unplacedOf(w3.Pl, 't')?.asked && reread.goneProviderOf(A3)?.label === 'DeepSeek' && reread.goneNameOf(A3) === 'Member A');
      // a member of ITS provider appears ⇒ the pass places it there (a same-provider move), the mark cleared
      const D3 = w3.am.createSubscription({ name: 'Member D' }).id; fsx.writeFileSync(path.join(w3.am.subDir(D3), '.credentials.json'), CREDS(D3), { mode: 0o600 }); fsx.writeFileSync(path.join(w3.cacheDir, D3 + '.json'), JSON.stringify(live()));
      w3.am.setProviderLookup((acct) => (acct.id === D3 ? Q : acct.name === 'Member B' ? { ...R, models: [{ id: 'other/model' }] } : null));
      w3.pass();
      ck('M2 engine: a DeepSeek account signed in later ⇒ the pass places the conversation on it (its own provider), the mark cleared, the removal\'s words', w3.am.poolCurrentFor(w3.Pl, 't') === D3 && !w3.am.unplacedOf(w3.Pl, 't') && verdictOf(w3.notices.some((n) => /Member A was removed from the pool — conversation "t" moved to Member D/.test(n.t))), J({ on: w3.am.poolCurrentFor(w3.Pl, 't'), n: w3.notices.map((n) => n.t) }));
      // the pool's allow: the cold move itself, no card
      const w4 = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2, cross: 'allow' });
      w4.client(); w4.mk('t', w4.ids[0], 'deepseek-chat');
      w4.quietly(() => w4.del(w4.ids[0])); w4.pass();
      ck('M2 engine, allow: the pass makes the COLD move onto OpenRouter itself (deepseek-chat, its line) — no card', w4.on('t') === 'B' && !w4.items.length && w4.sent.length === 1 && w4.sent[0].affected[0].model === 'deepseek-chat' && verdictOf(w4.eng._crossLinesOwed.has('cid-t')), J({ on: w4.on('t'), items: w4.items }));
      // THE DEFAULT on the deleted DeepSeek member: UNPLACED too, never re-pointed onto Claude; the pool keeps deciding
      const w5 = lworld({ members: [['Member A', Q], ['Member C', null]], def: 0 });
      const [A5, C5] = w5.ids;
      w5.mk('u', C5);
      w5.quietly(() => w5.del(A5));
      ck('M2 store: the DEFAULT on the deleted DeepSeek member is UNPLACED — unlinked, marked, never re-pointed onto the Claude member', w5.am.poolCurrent(w5.Pl) === null && w5.am.unplacedOf(w5.Pl, null)?.member === A5, J({ cur: w5.am.poolCurrent(w5.Pl), mark: w5.am.unplacedOf(w5.Pl, null) }));
      fsx.writeFileSync(path.join(w5.cacheDir, C5 + '.json'), JSON.stringify({ ...live(), fiveHour: { utilization: 1, resetsAt: Math.floor(Date.now() / 1000) + 7200 } }));
      const n5 = w5.orders.length; const l5 = w5.pass(); await tick(); await tick();
      const o5 = w5.orders[w5.orders.length - 1] || {};
      ck('M2 engine: …the pool tick still runs (it decides the default FROM the deleted member — its own provider only) and leaves the default unplaced', w5.am.poolCurrent(w5.Pl) === null && !!w5.am.unplacedOf(w5.Pl, null) && w5.orders.length > n5, J({ n5, n: w5.orders.length, l5: l5.slice(0, 4) }));
      const d5 = SO.deviceFallback({ orders: o5, link: o5.linkPath, currentDir: null, currentId: null });
      ck('M1 × M2: the device\'s order names the UNPLACED default\'s own provider (DeepSeek) — the reflex never re-creates the default on the Claude member', o5.provider === 'pv-deepseek' && !(o5.ranked || []).length && d5.next === null && !(o5.linkPaths || []).includes(w5.am.sessionPoolLinkPath(w5.Pl, 'u')), J({ o5, d5 }));
      let nr = null; try { w5.quietly(() => { nr = w5.am.resolveForSpawn(w5.Pl, 'claude', { sessionKey: 'n1' }); }); } catch (e) { nr = { err: e.message }; }
      ck('M2 store: a NEW conversation still starts (its own link) while the default stays unplaced — the self-heal never sets it onto another provider', gateOf(nr) && gateOf(nr.sessionLink) && nr.poolTarget === C5 && w5.am.poolCurrent(w5.Pl) === null && !!w5.am.unplacedOf(w5.Pl, null), J(nr));
      let nd = null; try { w5.am.resolveForSpawn(w5.Pl, 'claude', {}); } catch (e) { nd = e; }
      ck('M2 store: …a spawn that would READ the default is refused by name (default_unplaced) — never a silent move onto Claude', gateOf(nd) && nd.code === 'default_unplaced' && verdictOf(/was deleted/.test(nd.message)), nd && nd.message);
      // RED MUTANT: the store's heal without the provider filter (the old re-point: the engine's pick / the default, ANY provider)
      const amSrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
      const AMA = "const sameProv = (mid) => goneKey == null || this._providerKeyOf(this.memberProviderOf(mid)) === goneKey;";
      ck('M2 mutant: the anchor (the heal\'s provider filter) hits once', amSrc.split(AMA).length === 2);
      if (amSrc.split(AMA).length === 2) {
        const { AccountManager: Old } = ML.load('src/accounts.js', editAnchor(amSrc, AMA, 'const sameProv = () => true; // PATCHED: the old re-point (any provider)', "src/accounts.js"), 'old-repoint');
        const wm = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2, AM: Old });
        wm.mk('t', wm.ids[0], 'deepseek-chat');
        wm.quietly(() => wm.del(wm.ids[0]));
        ck('M2 mutant RED: the old re-point lands the deleted DeepSeek member\'s conversation on the CLAUDE default — hot, no card (the silent cross-provider move)', wm.on('t') === 'C' && !wm.am.unplacedOf(wm.Pl, 't'), J({ on: wm.on('t') }));
      }
      for (const r of copiesCensus(ML.files, ML.dir, path.resolve('.'), { minCopies: 4, label: 'latents mutants: ' })) ck(r.name, verdictOf(r.pass));
    }
  }
}

// ── lane pool-silent-members ACCEPTANCE r2: THE EVALUATION'S ONE ROSTER, and the engine's own marks in it ──
// accounts.poolRoster reads every member's credential files synchronously on the main thread; 9d53db09 handed each
// conversation's decision `() => accounts.poolRoster(poolId)`, so a blocked evaluation read it once per conversation
// (61 rosters for 60 — the prod-stall-202 class). And a member the engine's switchCandidates dropped for a VENDOR refusal
// (401×2 / 403 / ban: the 10-min mark) was named «not signed in — re-login» — its login was fine.
console.log('── pool-silent-members r2: the roster is read ONCE per evaluation; a vendor-refused member is its own bucket ──');
{
  const fs = require('node:fs');
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('pool-roster-r2'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  // B-7e49 (lane lg-remote-hardening): the patched ENGINE loaded beside the original by the mutant-copy road (its requires resolve
  // to the tree's own files, as this suite's other engine mutants already do) — no copy of the whole src/ tree a mutant
  const { mutantCopies: mutantCopiesE } = await import('./mutant-copy.mjs');
  const ME = mutantCopiesE('pool-engine-' + path.basename(scr), path.resolve('.'));
  const mutEngine = (tag, from, to) => {
    const rel = 'src/server/usage-pool-engine.js';
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    if (!okAnchor(src.split(from).length - 1, tag, rel, from)) return { hit: false };
    return { hit: true, mod: ME.load(rel, editAnchor(src, from, to, "src/server/usage-pool-engine.js"), tag) };
  };
  const live = (am, id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
  const wiped = (am, id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: Date.now() - 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
  const OATX = ['sk', '-ant-oat01-'].join('') + 'POOLr2fake_';
  // THE INCIDENT'S ROSTER SHAPE (14): 6 live logins every one spent, 6 living on a long-lived token on an UNMEASURED CLI
  // (no file), 2 wiped — every conversation's decision is blocked
  const { UserTodoManager } = require(path.resolve('src/user-todos.js'));
  const world = async (engMod, { sessions = 1, names = null, withTodos = false } = {}) => {
    const root = fs.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const ids = [];
    const list = names || Array.from({ length: 14 }, (_, i) => 'acct-' + (i + 1));
    list.forEach((n, i) => { const id = am.createSubscription({ name: n }).id; ids.push(id); if (names || i < 6) live(am, id); else if (i < 12) am.setOat(id, OATX + String.fromCharCode(97 + i).repeat(40)); else wiped(am, id); });
    if (!names) am.noteCliVersion('2.1.399 (Claude Code)');
    await am.oatFileSettled();
    const P = am.createPool({ name: 'Pool' }).id;
    am.setPoolTarget(P, ids[0]); am.updatePool(P, { auto: true, hot: true });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000);
    for (const id of ids) fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.99, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } }));
    const sess = new Map(), notices = [];
    const todos = withTodos ? new UserTodoManager({ dataDir, onChange: () => { } }) : null; // (r3 ⑦) the For-you store the engine files into
    const mkEng = (mod, t) => mod.create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sess,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => { notices.push(t); return 1; }, serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null, ...(t ? { getUserTodos: () => t } : {}),
    });
    const eng = mkEng(engMod, todos);
    const convs = [];
    for (let i = 0; i < sessions; i++) {
      const sid = 'r2-sess-' + i;
      const s2 = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle' };
      sess.set(sid, s2); am.ensureSessionPoolLink(P, sid, ids[0], { why: 'spawn' }); convs.push({ sid, s2 });
    }
    // ONE evaluation, counted: the roster calls and the synchronous file reads made INSIDE them; the journal kept
    const evaluate = () => {
      let calls = 0, reads = 0, depth = 0;
      const realRoster = am.poolRoster.bind(am), realRead = fs.readFileSync;
      am.poolRoster = (id) => { calls++; depth++; try { return realRoster(id); } finally { depth--; } };
      fs.readFileSync = function (...a) { if (depth) reads++; return realRead.apply(this, a); };
      const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' '));
      try { eng.maybePoolAutoSwitchForPool(P, { force: true }); } finally { console.log = o; console.warn = w; fs.readFileSync = realRead; am.poolRoster = realRoster; }
      return { calls, reads, lines };
    };
    // B-5e0d: A RESTART — this run's engine and its For-you store end (the store flushed to disk), a new pair is made over the
    // SAME data (the accounts, the caches, data/user-todos.json): what the engine kept in memory is gone, what the item says is not
    let curTodos = todos;
    const restart = (mod = engMod) => {
      if (curTodos) curTodos.stop();
      curTodos = withTodos ? new UserTodoManager({ dataDir, onChange: () => { } }) : null;
      const e2 = mkEng(mod, curTodos);
      const evaluate2 = () => { const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { }; try { e2.maybePoolAutoSwitchForPool(P, { force: true }); } finally { console.log = o; console.warn = ww; } };
      return { eng: e2, todos: curTodos, evaluate: evaluate2, stop: () => { if (curTodos) curTodos.stop(); } };
    };
    return { eng, am, P, ids, convs, notices, evaluate, todos, restart };
  };
  const engMod = require(path.resolve('src/server/usage-pool-engine.js'));
  // B-403e: the run's memo (src/run-reads.js) answers a file asked twice in ONE synchronous run from its first ask — a count of
  // the reads inside one run would measure the memo, not the code (the probe below counted 0: it shared the run of the roster
  // call before it). These pins count the CODE's reads — every routed ask goes to the mount, as at the release (a copy of the
  // helper whose ask is the call itself, swapped in for the count) — so they stay EXACT; the memo's own law is
  // test-pool-pass-reads'.
  const RRm = require(path.resolve('src/run-reads.js'));
  const RR_OFF = (() => { const src = fs.readFileSync(path.resolve('src/run-reads.js'), 'utf8'); const needle = 'function ask(kind, p, fn) {\n'; if (src.split(needle).length !== 2) throw new Error('the run-reads ask needle moved'); const f = path.join(scr, 'run-reads-off.cjs'); fs.writeFileSync(f, editAnchor(src, needle, needle + '  return fn();\n', "src/run-reads.js")); return require(f); })();
  const memoOff = (fn) => { const saved = {}; for (const k of ['readText', 'readlink', 'entryExists', 'readdir', 'facts', 'stat', 'signature']) { saved[k] = RRm[k]; RRm[k] = RR_OFF[k]; } try { return fn(); } finally { Object.assign(RRm, saved); } };
  const probe = await world(engMod);
  if (!probe) ck('r2 roster SKIP — pools unsupported on this platform', true);
  else {
    const one = probe.am.poolRoster(probe.P).length, perRoster = memoOff(() => { let n = 0; const r = fs.readFileSync; fs.readFileSync = function (...a) { n++; return r.apply(this, a); }; try { probe.am.poolRoster(probe.P); } finally { fs.readFileSync = r; } return n; });
    const runs = [];
    for (const n of [1, 20, 60]) { const w = await world(engMod, { sessions: n }); const e = memoOff(() => w.evaluate()); runs.push({ n, calls: e.calls, reads: e.reads, notices: w.notices.length }); }
    console.log('    one roster = ' + one + ' members, ' + perRoster + ' readFileSync; per evaluation: ' + runs.map((r) => `${r.n} conv → ${r.calls} roster / ${r.reads} reads`).join(' · '));
    ck(`r2 ③ ONE ROSTER PER EVALUATION: a blocked evaluation over 1 / 20 / 60 conversations reads the roster ${runs.map((r) => r.calls).join(' / ')} time(s) — never once per conversation (9d53db09: 2 / 21 / 61)`, verdictOf(runs.every((r) => r.calls === 1)));
    // (acceptance r3 F5: the bound AS MEASURED, never one world's number — a roster reads each member's .credentials.json and
    // .claude.json, + the CLI fixture once: 29 for 14 signed-in members, 81 for 40 — repro/r3/roster-paths.cjs)
    ck(`r2 ③ …its synchronous reads per evaluation are ONE roster's (${runs.map((r) => r.reads).join(' / ')} for 1 / 20 / 60 conversations, ≤ 2 × the 14 members + 1 — never × conversations)`, gateOf(runs.every((r) => r.reads === runs[0].reads)) && runs[0].reads <= 2 * 14 + 1 && runs[0].reads === perRoster);
    ck('r2 ③ …and the blocked notice still names the roster (the per-session decisions and the default share that one read)', verdictOf(runs.every((r) => r.notices >= 1)));
    const m0 = mutEngine('roster-per-conv', 'const roster = evaluationRoster(poolId, rosters);', 'const roster = () => accounts.poolRoster(poolId);');
    ck('RED CONTROL (③) the patch (9d53db09: a fresh roster thunk per decision) hits', verdictOf(m0.hit));
    if (m0.hit) { const w = await world(m0.mod, { sessions: 20 }); const e = memoOff(() => w.evaluate()); ck(`RED CONTROL (③): with a roster thunk per decision the SAME evaluation over 20 conversations reads it ${e.calls} times (${e.reads} reads) — the memo is what bounds it`, e.calls >= 20 && perRoster > 0 && e.reads >= 20 * perRoster); }
    // ⑤ THE VENDOR REFUSAL IS ITS OWN WALL: B's turn is refused 403 (its login file is fine): switchCandidates drops it for
    // 10 min, and the roster the evaluation reads carries the engine's mark
    const authWorld = async (mod) => {
      const w = await world(mod, { sessions: 2, names: ['acct-A', 'acct-B', 'acct-C'] });
      const [A, B] = w.ids;
      const nowS = Math.floor(Date.now() / 1000);
      fs.writeFileSync(path.join(w.am.subDir(A), '..', '..', 'usage-cache', B + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.2, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } }));
      const c1 = w.convs[1]; w.am.ensureSessionPoolLink(w.P, c1.sid, B, { why: 'spawn' });
      const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { };
      try { w.eng.notePoolAuthFailure(c1.s2, c1.sid, { status: 403, message: 'API Error: 403 {"type":"error","error":{"type":"permission_error"}}' }); } finally { console.log = o; console.warn = ww; }
      w.notices.length = 0;
      const e = w.evaluate();
      return { w, e, n: w.notices.find((t) => /acct-B/.test(t)) || '' };
    };
    const au = await authWorld(engMod);
    ck('r2 ⑤ a member the vendor refused (403, its login fine) is named in its OWN bucket — «Refused by the vendor: acct-B (0 min ago — retried after 10 min)» — never «not signed in — re-login»', gateOf(/Refused by the vendor: acct-B \(\d+ min ago — retried after 10 min\)\./.test(au.n)) && !/acct-B: not signed in/.test(au.n) && !/acct-B[^.;]*re-login/.test(au.n));
    ck('r2 ⑤ …and the notice\'s full roster is journaled beside it, ONE line per member (the toast is bounded; the journal is not) — the pool and each member by its id (B-ae8c)', au.e.lines.filter((l) => l.startsWith(`[pool] ${au.w.P} · `)).length === 3 && gateOf(au.e.lines.some((l) => new RegExp(`^\\[pool\\] ${au.w.P} · ${au.w.ids[1]}: refused by the vendor \\d+ min ago — retried after 10 min$`).test(l))) && verdictOf(au.e.lines.some((l) => l.startsWith(`[pool] ${au.w.P} · ${au.w.ids[0]} (current): `))) && !au.e.lines.some((l) => / · acct-[ABC]\b/.test(l)));
    const m1 = mutEngine('no-auth-mark', "if (m && memberAuthFailed(r.id)) return { ...r, why: { code: 'auth-failed', at: m.at } };", '');
    ck('RED CONTROL (⑤) the patch (the roster without the engine\'s auth mark) hits', verdictOf(m1.hit));
    if (m1.hit) { const am1 = await authWorld(m1.mod); ck('RED CONTROL (⑤): without the engine\'s mark the same member is NOT named as refused by the vendor (only «left out of this decision») — the mark is what names the true wall', !/Refused by the vendor/.test(am1.n) && verdictOf(/acct-B: signed in, but left out of this decision/.test(am1.n))); }
    // ── acceptance r3 ──
    // ⑥ ONE CANDIDATE PREDICATE: the verdict the pre-fire gate spends on excludes the member the switch excludes (the
    // vendor's 10-min refusal mark) — b552c972 answered «usable via acct-B» while no switch could move there
    { const v = au.w.eng.quotaVerdictFor(au.w.P, {}); ck(`r3 ⑥ ONE CANDIDATE PREDICATE: acct-B refused by the vendor (its cache 80 % left) is no member the pool's verdict can be usable through — usable=${v && v.usable}, via ${(v && v.via) || '-'}`, gateOf(v) && v.usable === false && verdictOf(/acct-B: refused by the vendor \d+ min ago — retried after 10 min/.test(v.reason || '')), v && v.reason); }
    // ⑦ THE OWNER'S DOOR FOR THE DETAIL: the blocked pool files ONE For-you notice carrying every member's line (current first)
    { const w = await world(engMod, { sessions: 1, withTodos: true }); const e = w.evaluate(); e && w.evaluate();
      const items = w.todos.idsWhere((i) => i.sessionKey === 'pool:blocked:' + w.P).map((id) => w.todos.get(id));
      const d = items[0] ? String(items[0].detail || '').split('\n') : [];
      ck(`r3 ⑦ THE DETAIL WHERE THE OWNER LOOKS: a blocked evaluation (twice) files ONE For-you notice — «${items[0] ? items[0].text.slice(0, 60) : '-'}…» — whose detail is poolBlockedDetail, ${d.length} lines, the current member first`, items.length === 1 && items[0].status === 'open' && items[0].kind === 'notice' && items[0].origin === 'pool' && d.length === 14 && gateOf(/^acct-1 \(current\): /.test(d[0])) && verdictOf(d.some((l) => /^acct-13: /.test(l))), d.slice(0, 3));
      // the pool can serve again (acct-2 renewed): the episode's item is closed by the agent
      fs.writeFileSync(path.join(w.am.subDir(w.ids[1]), '..', '..', 'usage-cache', w.ids[1] + '.json'), JSON.stringify({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: Math.floor(Date.now() / 1000) + 7200 }, sevenDay: { utilization: 0.1, resetsAt: Math.floor(Date.now() / 1000) + 3 * 86400 } }));
      w.evaluate();
      ck('r3 ⑦ …and when a member can serve again the episode\'s item is over — done by the agent, nothing new filed', gateOf(items[0]) && w.todos.get(items[0].id).status === 'done' && w.todos.get(items[0].id).resolvedBy === 'agent' && w.todos.idsWhere((i) => i.sessionKey === 'pool:blocked:' + w.P).length === 1); }
    // ⑦b B-5e0d: THE EPISODE RIDES THE ITEM ACROSS A RESTART (the episode memory was this run's alone: a restart re-opened an
    // item the owner dismissed, and never closed an open one once the pool recovered). (A) an item the owner dismissed stays
    // dismissed when the hub restarts with the pool still blocked; the pool's recovery ENDS the episode ON the item, so after
    // another restart the next block is a NEW item. (B) an item an earlier run left open is closed by the first evaluation of a
    // run that finds the pool serving (the boot's tick settles it). A restart = this run's engine and For-you store end (the
    // store flushed), a new pair over the same data.
    {
      const { anchored } = await import('./scratch.mjs');
      const ENG_SRC = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      // ONE copy of the tree for every control below; each control's engine is the anchored() output written as it is (never
      // through String.replace: its $-patterns) as a SIBLING file of the engine, so its relative requires resolve the same
      let mutRoot = null;
      const engOf = (tag, patched) => {
        if (!mutRoot) {
          mutRoot = path.join(scr, 'mut-b5e0d');
          fs.cpSync(path.resolve('src'), path.join(mutRoot, 'src'), { recursive: true });
          fs.copyFileSync(path.resolve('package.json'), path.join(mutRoot, 'package.json'));
          try { fs.symlinkSync(path.resolve('node_modules'), path.join(mutRoot, 'node_modules')); } catch { }
        }
        const fp = path.join(mutRoot, 'src/server', `usage-pool-engine.${tag}.js`);
        fs.writeFileSync(fp, patched);
        return require(fp);
      };
      const cacheOf = (w, i) => path.join(w.am.subDir(w.ids[i]), '..', '..', 'usage-cache', w.ids[i] + '.json');
      const nowS = () => Math.floor(Date.now() / 1000);
      const put = (w, u5) => fs.writeFileSync(cacheOf(w, 1), JSON.stringify({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: u5, resetsAt: nowS() + 7200 }, sevenDay: { utilization: u5 > 0.5 ? 0.3 : 0.1, resetsAt: nowS() + 3 * 86400 } }));
      const itemsOf = (w, t) => t.idsWhere((i) => i.sessionKey === 'pool:blocked:' + w.P).map((id) => t.get(id));
      const dismissedRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();   // blocked: the episode's ONE item
        const first = itemsOf(w, w.todos)[0] || null;
        if (first) w.todos.setStatus(first.id, 'dismissed', 'user');   // the owner sets it aside
        const r1 = w.restart(mod); r1.evaluate();   // a restart, the pool still blocked
        const afterRestart = itemsOf(w, r1.todos).map((i) => i.status);
        put(w, 0.1); r1.evaluate();   // acct-2 renewed: the pool serves again — the episode is over
        const ended = itemsOf(w, r1.todos).map((i) => !!(i.resolvedFact && i.resolvedFact.endedAt));
        const r2 = w.restart(mod); put(w, 0.99); r2.evaluate();   // a restart, then a NEW block: the store RE-FILES the same item (reopened, a new createdAt)
        const end = itemsOf(w, r2.todos).map((i) => i.status);
        const again = itemsOf(w, r2.todos).slice(-1)[0];
        if (again && again.status === 'open') r2.todos.setStatus(again.id, 'dismissed', 'user');   // the owner sets the NEW episode's item aside too
        const r3 = w.restart(mod); r3.evaluate();   // a restart, the pool still blocked: the old end (older than this filing) is not this episode's
        const second = itemsOf(w, r3.todos).map((i) => i.status);
        r3.stop();
        return { first: !!first, afterRestart, ended, end, second };
      };
      const leftOpenRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();   // blocked: the item, open
        put(w, 0.1);   // the pool recovers while the hub is down
        const r1 = w.restart(mod); r1.evaluate();   // the new run's first evaluation finds it serving
        const st = itemsOf(w, r1.todos).map((i) => ({ status: i.status, by: i.resolvedBy, ended: !!(i.resolvedFact && i.resolvedFact.endedAt) }));
        r1.stop();
        return st;
      };
      // (D) THE NEWEST FILING is the episode's, by createdAt — never the list's last: add() re-files the FIRST same-words match in
      // place (a new createdAt, its place kept), so an older item of the key can sit AFTER it (the engine patches an open item's
      // words in place, so two items of one key happen): X, the newest filing, the owner dismissed; Y, older, later in the list,
      // closed by the agent with its end ⇒ after a restart X stays dismissed
      const twoRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();
        const X = itemsOf(w, w.todos)[0] || null;
        if (X) {
          w.todos.setStatus(X.id, 'dismissed', 'user');
          const t0 = Number(X.createdAt) - 60000;   // Y: an older filing of the key, placed after X (the file as the store holds it)
          w.todos._state.items.push({ ...JSON.parse(JSON.stringify(w.todos.get(X.id))), id: X.id + '-older', text: 'Pool "Pool": an older roster\'s words', status: 'done', resolvedBy: 'agent', resolvedAt: t0 + 30000, createdAt: t0, resolvedFact: { endedAt: t0 + 30000, endedBy: 'pool-serves', endedFor: t0 } });
        }
        const r1 = w.restart(mod); r1.evaluate();   // a restart, the pool still blocked
        const x = X ? r1.todos.get(X.id) : null;
        r1.stop();
        return { x: x ? x.status : null, n: itemsOf(w, r1.todos).length };
      };
      // (C) the read's finds: an item its EXPIRY closed (the hub down past the item's expiry, 1 to 2 h ahead — the store's boot sweep closes it before the
      // first tick) and an item the AGENT closed with no end on it (the parent's recovery close) are no live episode — the block
      // after the restart files again (the parent did), never a silent episode
      const closedRun = async (mod, how) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();
        const it = itemsOf(w, w.todos)[0] || null;
        if (it && how === 'expired') w.todos.reshapeItems((x) => { if (x.id !== it.id) return false; x.expiresAt = Date.now() - 1000; return true; });
        if (it && how === 'agent') w.todos.setStatus(it.id, 'done', 'agent');
        const r1 = w.restart(mod);
        const atBoot = itemsOf(w, r1.todos).map((i) => `${i.status}:${i.resolvedBy || '-'}`);
        r1.evaluate();   // the pool still blocked
        const after = itemsOf(w, r1.todos).map((i) => i.status);
        r1.stop();
        return { atBoot, after };
      };
      const dA = await dismissedRun(engMod), oB = await leftOpenRun(engMod), cE = await closedRun(engMod, 'expired'), cG = await closedRun(engMod, 'agent'), tD = await twoRun(engMod);
      ck(`r3 ⑦b B-5e0d (A): an item the owner DISMISSED stays dismissed across a restart while the pool is still blocked (${JSON.stringify(dA.afterRestart)}); the recovery ENDS the episode on the item (${JSON.stringify(dA.ended)}), so after another restart the next block is filed again — the store re-files the same item, open (${JSON.stringify(dA.end)}); and that NEW episode's item, dismissed, stays dismissed across the next restart (${JSON.stringify(dA.second)}: the old end is older than its filing)`,
        gateOf(dA.first) && JSON.stringify(dA.afterRestart) === '["dismissed"]' && JSON.stringify(dA.ended) === '[true]' && JSON.stringify(dA.end) === '["open"]' && JSON.stringify(dA.second) === '["dismissed"]');
      ck(`r3 ⑦b B-5e0d (B): an item an EARLIER run left open is closed by the first evaluation of a run that finds the pool serving — done by the agent, the episode's end on it (${JSON.stringify(oB)})`,
        oB.length === 1 && oB[0].status === 'done' && oB[0].by === 'agent' && oB[0].ended === true);
      ck(`r3 ⑦b B-5e0d (C): an item its EXPIRY closed while the hub was down (${JSON.stringify(cE.atBoot)} at boot) and one the AGENT closed with no end on it (${JSON.stringify(cG.atBoot)}) are no live episode — the block after the restart files again (${JSON.stringify(cE.after)} · ${JSON.stringify(cG.after)})`,
        JSON.stringify(cE.atBoot) === '["done:expired"]' && JSON.stringify(cE.after) === '["open"]' && JSON.stringify(cG.atBoot) === '["done:agent"]' && JSON.stringify(cG.after) === '["open"]');
      ck(`r3 ⑦b B-5e0d (D): two items of the key — the NEWEST filing (by createdAt) the owner dismissed, an older one AFTER it in the list closed by the agent with its end — after a restart the newest stays dismissed (${tD.x}, ${tD.n} items)`,
        tD.x === 'dismissed' && tD.n === 2);
      // B-44f3 (its read's should): A RECOVERY WHILE FOR YOU IS HELD is deferred, never dropped — the pool serves while For you
      // cannot be read (its list reads empty), and the episode's end is written AT THE READ, on the recovery's clock (a block again
      // before any serving pass after the read would otherwise read the old item as live)
      const heldRecoveryRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();   // blocked: the item, open
        const f = w.todos._file;
        const r0 = w.restart(mod); r0.stop();   // the store ends: its file on disk
        fs.renameSync(f, f + '.aside'); fs.mkdirSync(f);   // For you cannot be read at the next start (EISDIR): HELD
        const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { };
        let r1 = null; try { r1 = w.restart(mod); } finally { console.log = o; console.warn = ww; }
        const held = r1.todos.isHeldUnread();
        put(w, 0.1); r1.evaluate();   // the pool serves again while For you is held
        const recoveredBy = Date.now(); await new Promise((res) => setTimeout(res, 25));   // the read comes later: the end must carry the RECOVERY's clock
        fs.rmdirSync(f); fs.renameSync(f + '.aside', f);
        { const o2 = console.log, w2 = console.warn; console.log = () => { }; console.warn = () => { }; try { await r1.todos.readAgain(); } finally { console.log = o2; console.warn = w2; } }   // the read
        const st = itemsOf(w, r1.todos).map((i) => ({ status: i.status, by: i.resolvedBy, ended: !!(i.resolvedFact && i.resolvedFact.endedAt), onRecovery: !!(i.resolvedFact && i.resolvedFact.endedAt <= recoveredBy) }));
        r1.stop();
        return { held, st };
      };
      const hR = await heldRecoveryRun(engMod);
      ck(`r3 ⑦b B-44f3: a recovery while For you is HELD (${hR.held}) ends the episode AT THE READ — the item done by the agent, its end on it (${JSON.stringify(hR.st)})`,
        hR.held === true && hR.st.length === 1 && hR.st[0].status === 'done' && hR.st[0].by === 'agent' && hR.st[0].ended === true && hR.st[0].onRecovery === true);
      const noEndDefer = engOf('b44f3-no-end-defer', anchored(ENG_SRC, "  if (typeof todos.isHeldUnread === 'function' && todos.isHeldUnread() && typeof todos.whenRead === 'function') {\n    if (!_poolEndAtRead.has(poolId))", "  if (false) {\n    if (!_poolEndAtRead.has(poolId))", 'B-44f3: the held recovery not deferred'));
      const lateClock = engOf('b44f3-end-late-clock', anchored(ENG_SRC, "todos.whenRead(() => { _poolEndAtRead.delete(poolId); poolBlockedTodoEnd(poolId, now); }", "todos.whenRead(() => { _poolEndAtRead.delete(poolId); poolBlockedTodoEnd(poolId); }", 'B-44f3: the held recovery ended on the read\'s clock'));
      { const x = await heldRecoveryRun(lateClock); ck(`RED CONTROL (B-44f3): a held recovery ended on the READ's clock is caught — its end later than the recovery (${JSON.stringify(x.st)})`, x.st.length === 1 && x.st[0].ended === true && x.st[0].onRecovery === false); }
      { const x = await heldRecoveryRun(noEndDefer); ck(`RED CONTROL (B-44f3): with the held recovery not deferred the item stays OPEN after the read (${JSON.stringify(x.st)})`, x.st.length === 1 && x.st[0].status === 'open'); }
      const noReadBack = engOf('b5e0d-noreadback', anchored(ENG_SRC, "  if (!_poolBlockedTodo.has(poolId) && !_poolBlockedLooked.has(poolId)) {", "  if (false) {", 'B-5e0d: the episode not read back after a restart'));
      {
        const rA = await dismissedRun(noReadBack), rB = await leftOpenRun(noReadBack);
        ck(`RED CONTROL (⑦b): the episode kept in this run's memory alone (the parent) — the restart re-files the dismissed item, reopening it (${JSON.stringify(rA.afterRestart)}), and leaves the earlier run's open item open (${JSON.stringify(rB.map((x) => x.status))})`,
          JSON.stringify(rA.afterRestart) !== '["dismissed"]' && !(rB.length === 1 && rB[0].status === 'done'));
      }
      const noEnd = engOf('b5e0d-noend', anchored(ENG_SRC, "      x.resolvedFact = { ...(x.resolvedFact && typeof x.resolvedFact === 'object' ? x.resolvedFact : {}), endedAt: now, endedBy: 'pool-serves', endedFor: Number(x.createdAt || 0) };\n      return true;\n", "      return false;\n", 'B-5e0d: the episode\'s end not written on its item'));
      {
        const rE = await dismissedRun(noEnd);
        ck(`RED CONTROL (⑦b): without the episode's end on its item, a block after the recovery and a restart is read as the dismissed episode — nothing is filed (${JSON.stringify(rE.end)})`, JSON.stringify(rE.end) === '["dismissed"]');
      }
      const anyEnd = engOf('b5e0d-anyend', anchored(ENG_SRC, " && Number(x.resolvedFact.endedFor) === Number(x.createdAt || 0);", ";", 'B-5e0d: any end counts, whichever filing it ended'));
      {
        const rN = await dismissedRun(anyEnd);
        ck(`RED CONTROL (⑦b): an end that counts whichever filing it ended — the re-filed item's earlier end — reopens the NEW episode's dismissed item at the next restart (${JSON.stringify(rN.second)})`, JSON.stringify(rN.second) !== '["dismissed"]');
      }
      const anyClose = engOf('b5e0d-anyclose', anchored(ENG_SRC, "    const byPerson = (x) => x.resolvedBy === 'user' || x.resolvedBy === 'reply' || x.resolvedBy === 'hidden';\n", "    const byPerson = (x) => true;\n", 'B-5e0d: any close read as the owner\'s word'));
      {
        const rX = await closedRun(anyClose, 'expired'), rG = await closedRun(anyClose, 'agent');
        ck(`RED CONTROL (⑦b): any close read as the owner's word — an item its expiry closed leaves the blocked pool with no item after a long downtime (${JSON.stringify(rX.after)}), one the agent closed with no end files nothing (${JSON.stringify(rG.after)})`, JSON.stringify(rX.after) === '["done"]' && JSON.stringify(rG.after) === '["done"]');
      }
      const listLast = engOf('b5e0d-listlast', anchored(ENG_SRC, "    const last = items.reduce((a, x) => (!a || Number(x.createdAt || 0) >= Number(a.createdAt || 0) ? x : a), null);\n", "    const last = items[items.length - 1] || null;\n", 'B-5e0d: the list\'s last, not the newest filing'));
      {
        const rL = await twoRun(listLast);
        ck(`RED CONTROL (⑦b): the list's LAST item taken for the episode (10ab66486) — the older, agent-closed one — re-files and reopens the newest filing the owner dismissed (${rL.x})`, rL.x === 'open');
      }
    }
    // ⑧ ONE ROSTER PER TICK: the stale-link sweep decides every conversation on a narrowed-out member through
    // removalVerdict — b552c972 read a roster per conversation (20 for 20) before the evaluation read its own
    { const w = await world(engMod, { sessions: 20 });
      w.am.updatePool(w.P, { members: w.ids.slice(1) }); // acct-1, every conversation's link, narrowed out
      let calls = 0; const realRoster = w.am.poolRoster.bind(w.am); w.am.poolRoster = (id) => { calls++; return realRoster(id); };
      const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { };
      let swept = null;
      try { const rosters = new Map(); swept = w.eng.sweepNonMemberLinks({ rosters }); w.eng.maybePoolAutoSwitchForPool(w.P, { force: true, rosters }); } finally { console.log = o; console.warn = ww; w.am.poolRoster = realRoster; }
      const held = ((swept && swept[0] && swept[0].held) || []).length;
      ck(`r3 ⑧ ONE ROSTER PER TICK: the sweep over 20 conversations on a narrowed-out member (${held} held) and the evaluation after it read the roster ${calls} time(s) — the tick's one memo (b552c972: 20 in the sweep alone)`, calls === 1 && held === 20); }
  }
}

// ── B-4373 UNIT A: THE MEMBER-BOUND POOL (the coordinator's memo, its units 1 and 2 — r6755 / r6758) ─────────────────────────
// (1) the two PURE decisions decideBoundStart / decideBoundMove by the memo's laws, each law with a RED copy; (2) «member-bound» DERIVED
// (caps.pool AND accountBound), never hand-set; (3) the CLASS HUNT: a fixture harness that is pool AND account-bound, every store verb
// (create, update, member removed, member signed out, spawn) and one engine tick — no path named pool-* ever exists under its subs
// folder, the one link writer refuses, the pool's «current» answers nobody, the spawn's account is a real account with the pool as a
// mark, no engine pass decides anything for it. RED: a store copy whose create makes the link — the hunt sees it.
{
  console.log('— B-4373 unit A: the member-bound pool');
  const fsx = require('node:fs'), os = require('node:os');
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('bound-pool'); fsx.rmSync(scr, { recursive: true, force: true }); fsx.mkdirSync(scr, { recursive: true });
  const APA = require(path.resolve('src/account-pool-auto.js'));
  const QM = require(path.resolve('src/quota-model.js'));
  const NOW = 1800000000;                    // s — the caller's clock
  const AT = (NOW - 3 * 3600) * 1000;        // ms — a reading three hours old
  const G = 'G models', Cg = 'C models';
  const lim = (id, wins) => QM.makeLimit({ limitId: id, name: id, scope: 'model', source: 'cli-usage', fetchedAt: AT,
    windows: wins.map(([kind, used, reset, at]) => QM.makeWindow({ kind, usedPct: used, resetsAt: reset, measuredAt: at == null ? AT : at })) });
  const m = (id, ...limits) => ({ id, limits });
  const S = (o) => APA.decideBoundStart({ nowSec: NOW, ...o });
  const M = (o) => APA.decideBoundMove({ nowSec: NOW, ...o });
  const wk = NOW + 3 * 86400, h5 = NOW + 2 * 3600;
  // most room for the group, the age said; a tie keeps the members' order
  const two = [m('A', lim(G, [['5h', 40, h5], ['7d', 30, wk]])), m('B', lim(G, [['5h', 10, h5], ['7d', 5, wk]]))];
  let r = S({ members: two, limitId: G });
  ck('unit A ① the most room for the group: B (90 % left), basis read, the reading\'s age named (readAt), the account that pays named', r.member === 'B' && r.basis === 'read' && r.pct === 90 && r.readAt === AT && r.liftsAt === null);
  r = S({ members: [m('A', lim(G, [['7d', 20, wk]])), m('B', lim(G, [['7d', 20, wk]]))], limitId: G });
  ck('unit A ② a tie keeps the members\' order (A before B)', r.member === 'A');
  // a spent group never counts against the other group's conversation; an unknown limit is judged by the tightest
  const groups = [m('A', lim(G, [['7d', 20, wk]]), lim(Cg, [['7d', 100, wk]])), m('B', lim(G, [['7d', 50, wk]]), lim(Cg, [['7d', 10, wk]]))];
  r = S({ members: groups, limitId: G });
  ck('unit A ③ A\'s spent C group does not count against a G conversation: A (80 %) is picked', r.member === 'A' && r.pct === 80 && r.basis === 'read');
  r = S({ members: groups, limitId: null });
  ck('unit A ④ the limit unknown: judged by the TIGHTEST limit — A is at its C limit, B answers with basis tightest (50 %)', r.member === 'B' && r.basis === 'tightest' && r.pct === 50);
  // the classes: room, then unread, at-limit never while another has room or is unread
  const mix = [m('U'), m('B', lim(G, [['7d', 95, wk]]))];
  r = S({ members: mix, limitId: G });
  ck('unit A ⑤ ROOM before UNREAD: B (5 % left) before U (no reading)', r.member === 'B' && r.basis === 'read');
  r = S({ members: [m('U'), m('B', lim(G, [['7d', 100, wk]]))], limitId: G });
  ck('unit A ⑥ an account AT ITS LIMIT is never answered while another is unread: U, basis unread, no reading age', r.member === 'U' && r.basis === 'unread' && r.readAt === null && r.pct === null);
  // every account at its limit: the one whose limit lifts first, its lift named
  r = S({ members: [m('A', lim(G, [['7d', 100, wk]])), m('B', lim(G, [['5h', 100, h5], ['7d', 60, wk]]))], limitId: G });
  ck('unit A ⑦ EVERY account at its limit: the one whose limit lifts FIRST (B, at its 5-hour reset), basis all-at-limit, liftsAt named', r.member === 'B' && r.basis === 'all-at-limit' && r.liftsAt === h5);
  // a standing wall keeps its account at-limit for the group until its reset — for THAT group only
  r = S({ members: two.slice().reverse(), limitId: G, walls: [{ account: 'B', limitId: G, until: NOW + 600 }] });
  ck('unit A ⑧ a STANDING WALL of B for G keeps B at its limit (its reading says 90 % left): A is picked', r.member === 'A');
  r = S({ members: two, limitId: G, walls: [{ account: 'B', limitId: Cg, until: NOW + 600 }] });
  ck('unit A ⑧b …a wall of the OTHER group does not: B stays the pick', r.member === 'B');
  r = S({ members: two, limitId: G, walls: [{ account: 'B', limitId: G, until: NOW - 1 }] });
  ck('unit A ⑧c …a wall whose reset has passed stands no more: B', r.member === 'B');
  // an account the conversation LEFT at a wall is no candidate for it until that wall's reset, whatever a later reading says
  r = S({ members: two, limitId: G, left: [{ account: 'B', until: NOW + 600 }] });
  ck('unit A ⑨ an account the conversation LEFT at a wall is no candidate until that wall\'s reset (its reading says 90 %): A', r.member === 'A');
  r = S({ members: [two[1]], limitId: G, left: [{ account: 'B', until: NOW + 600 }] });
  ck('unit A ⑨b …not even as the last one: nobody left to answer (no-member)', r.member === null && r.basis === 'no-member');
  ck('unit A ⑩ a PINNED conversation gets no answer (start and move)', S({ members: two, limitId: G, pinned: true }) === null && M({ members: two, limitId: G, pinned: true, from: 'A' }) === null);
  // a window whose stated reset has PASSED with no reading since answers lifted-unread, never «read»
  r = S({ members: [m('A', lim(G, [['7d', 100, NOW - 60]]))], limitId: G });
  ck('unit A ⑪ a window whose stated reset PASSED with no reading since: basis lifted-unread (never «read»), counted full by the clock', r.member === 'A' && r.basis === 'lifted-unread' && r.pct === 100);
  r = S({ members: [m('A', lim(G, [['5h', 10, h5, AT + 3600e3], ['7d', 20, wk, AT]]))], limitId: G });
  ck('unit A ⑫ the age named is the OLDEST instant the pick rests on (the weekly window read before the 5-hour one)', r.readAt === AT);
  ck('unit A ⑬ no member: basis no-member, nobody named', S({ members: [], limitId: G }).member === null);
  let threw = null; try { APA.decideBoundStart({ members: two, limitId: G }); } catch (e) { threw = e; }
  ck('unit A ⑭ the decision reads NO clock of its own: without the caller\'s nowSec it refuses (a TypeError), never Date.now()', threw instanceof TypeError);
  // the move: never from, never at-limit, the first to lift named when nobody has room
  r = M({ members: two, limitId: G, from: 'B' });
  ck('unit A ⑮ the MOVE: the best OTHER account (A — never B, the one it is on)', r.member === 'A' && r.basis === 'read');
  r = M({ members: [m('A', lim(G, [['7d', 100, wk]])), m('B', lim(G, [['5h', 100, h5]]))], limitId: G, from: 'C' });
  ck('unit A ⑯ the MOVE when no other account has room: nobody, and the first to lift named (B at its 5-hour reset) — never an account at its limit', r.member === null && r.basis === 'none' && gateOf(r.firstLift) && r.firstLift.member === 'B' && r.firstLift.liftsAt === h5);
  r = M({ members: two, limitId: G, from: 'A', left: [{ account: 'B', until: NOW + 600 }] });
  ck('unit A ⑰ the MOVE never offers an account the conversation left at a wall before its reset', r.member === null);
  // THE PICK READS ONLY WHAT IT IS HANDED: no file, no clock, no harness name, no vendor word
  const apaSrc = fsx.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const body = apaSrc.slice(apaSrc.indexOf('const secOf = (v)'), apaSrc.indexOf('module.exports = {\n  decideBoundStart'));
  // (no harness named: the registry's own ids and programs are asked at run time — a list keyed by harness here would be a fence)
  const HR = require(path.resolve('src/harnesses'));
  const harnessWords = HR.ids().flatMap((id) => [id, HR.get(id)?.exe?.command]).filter((x) => typeof x === 'string' && x);
  const namesHarness = harnessWords.some((w) => new RegExp('\\b' + w.replace(/[^\w-]/g, '') + '\\b', 'i').test(body));
  ck('unit A ⑱ the decisions\' text names no file call, no clock, no harness and no vendor word', body.length > 500 && harnessWords.length >= 3 && !namesHarness && !/\bfs\.|readFile|Date\.now|nowSecOf\(|Gemini|Google/.test(body));
  // REDS — each law's own copy
  {
    const { mutantCopies: mc } = await import('./mutant-copy.mjs');
    const { anchored: an } = await import('./scratch.mjs');
    const MU = mc('bound-pick', path.resolve('.'));
    const red = (anchor, to, name) => MU.load('src/account-pool-auto.js', an(apaSrc, anchor, to, name), name);
    const R1 = red("    if (fam && w.limitId && w.limitId !== fam) continue;   // a spent group never counts against the other group's conversation\n", '', 'a wall of any group counts');
    ck('unit A RED ⑧b: a copy where a wall of ANY group counts — B\'s C wall takes B out of a G pick', R1.decideBoundStart({ nowSec: NOW, members: two, limitId: G, walls: [{ account: 'B', limitId: Cg, until: NOW + 600 }] }).member === 'A');
    const R2 = red("    if (!m || typeof m.id !== 'string' || !m.id || m.id === except || gone.has(m.id)) return;", "    if (!m || typeof m.id !== 'string' || !m.id || m.id === except) return;", 'the left accounts ignored');
    ck('unit A RED ⑨: a copy that forgets the accounts a conversation left — B is answered again before its wall\'s reset', R2.decideBoundStart({ nowSec: NOW, members: two, limitId: G, left: [{ account: 'B', until: NOW + 600 }] }).member === 'B');
    const R3 = red("basis: x.lifted ? 'lifted-unread' : (limitId ? 'read' : 'tightest')", "basis: limitId ? 'read' : 'tightest'", 'a lifted window read as read');
    ck('unit A RED ⑪: a copy that calls a lifted window «read»', R3.decideBoundStart({ nowSec: NOW, members: [m('A', lim(G, [['7d', 100, NOW - 60]]))], limitId: G }).basis === 'read');
    const R4 = red("  if (unread.length) return boundAnswer(unread[0], lid);\n  if (atLimit.length) {", "  if (atLimit.length) {", 'unread never a candidate');
    ck('unit A RED ⑥: a copy where an unread account is no candidate answers an account AT ITS LIMIT while one is unread', R4.decideBoundStart({ nowSec: NOW, members: [m('U'), m('B', lim(G, [['7d', 100, wk]]))], limitId: G }).member === 'B');
  }
  // «MEMBER-BOUND» IS DERIVED, NEVER HAND-SET
  const BC = require(path.resolve('src/backend-caps.js'));
  ck('unit A ⑲ member-bound is DERIVED (pool AND accountBound) for every shipped row — Antigravity\'s pool IS (B-4373 unit C\'s flip: its pool AND its store\'s accountBound); Codex\'s and Claude\'s are not',
    gateOf(Object.keys(BC.BACKEND_CAPS).every((id) => BC.capsOf(id).memberBound === BC.deriveMemberBound(BC.capsOf(id)))) && BC.capsOf('antigravity').memberBound === true && BC.capsOf('codex').memberBound === false && BC.capsOf('claude').memberBound === false);
  BC.contributeCaps('mb-handset', { pool: false, accountBound: true, memberBound: true });
  ck('unit A ⑲b a row that HAND-SETS member-bound against its own pool row is derived over (false)', BC.capsOf('mb-handset').memberBound === false);
  BC.contributeCaps('mb-handset', null);

  // ── THE CLASS HUNT: a fixture harness that is pool AND account-bound ──
  const H = require(path.resolve('src/harnesses'));
  const { NULL_QUOTA } = require(path.resolve('src/harnesses/null-quota.js'));
  const { BackendAdapter } = require(path.resolve('src/adapters/base.js'));
  class MbAdapter extends BackendAdapter { buildSessionArgs() { return { cmd: 'mb-cli', args: [], env: {}, mode: 'terminal' }; } }
  const SIGN = '.mb-signed-in', MBID = 'mbx-fixture';
  const MB_HOLDERS = new Map();   // 主开发 r7105 (B3): the fixture store's holders by a conversation's own files (unset: it answers none)
  // fork: true (主开发 r13426, lane lg-providers): a fork the fixture's harness states its adapter makes — so unit B cure ⑮'s FORK below meets
  // the pool's own refusal (pool_fork_member); a harness that states no fork is refused before it, by fork-not-here (test-fork-flag ④)
  if (!H.has(MBID)) H.register({
    id: MBID, label: 'Member-bound fixture', kind: 'terminal', caps: { pool: true, accountBound: true, hotSwitch: 'unverified', fork: true },
    Adapter: MbAdapter, adapterConfig: () => ({}), wrapper: null, Normalizer: null, store: { accountBound: true, holders: async (id) => { const v = MB_HOLDERS.get(id); return typeof v === 'function' ? v(id) : (MB_HOLDERS.has(id) ? v : null); } }, resume: null,
    quota: { ...NULL_QUOTA, predict: { none: 'a fixture harness' }, limitIdOf: (x) => (/^g-/.test(String(x)) ? G : /^c-/.test(String(x)) ? Cg : null) },
    creds: { subsDirName: 'mbx-subs', idPrefix: 'mbx', spawnForm: 'isolated-home', loginLabel: 'Fixture', defaultIdField: 'defaultMbxAccountId', localOnly: true, files: [], authFile: SIGN,
      bumpFile: null, longLivedToken: false, supportsApiKeys: false, remoteSymlinks: {}, ensureTargets: [], probe: null, keychainSensitive: false, hostFactsKey: 'mbx', ledgerType: 'mbx-subscription', keyEnvVars: [],
      sharedHome: () => os.tmpdir(), seedDir() { }, spawnEnv: (dir) => ({ HOME: dir }), loginCommand: (dir) => 'true ' + dir,
      parseAuth: (dir) => ({ loggedIn: fsx.existsSync(path.join(dir, SIGN)) }), parseAuthFile: (f) => ({ loggedIn: fsx.existsSync(f) }),
      displayFiles: (dir) => [{ path: path.join(dir, SIGN), stat: true }], machineStatus: () => ({ installed: false, loggedIn: null }) },
  });
  ck('unit A ⑳ the fixture harness is member-bound by DERIVATION (pool AND account-bound; it declares no member-bound row)', BC.capsOf(MBID).memberBound === true);
  // 主开发 r6904 — A SUITE's READING NEVER DEPENDS ON THE DAY IT RUNS: the engine legs below go through the chooser, which reads the REAL
  // clock (memberBoundPick asks no clock of the leg), so the hunt's readings hang on THE RUN's own clock — read three hours before the
  // run, their windows resetting three days after it; never on a fixed instant (1800000000 is a day in January 2027: past it every
  // fixture window has lifted and the members tie)
  const RUN = Math.floor(Date.now() / 1000), RAT = (RUN - 3 * 3600) * 1000, rwk = RUN + 3 * 86400;
  const rlim = (id, wins) => QM.makeLimit({ limitId: id, name: id, scope: 'model', source: 'cli-usage', fetchedAt: RAT,
    windows: wins.map(([kind, used, reset]) => QM.makeWindow({ kind, usedPct: used, resetsAt: reset, measuredAt: RAT })) });
  {
    const fixedForm = [m('Work', lim(G, [['7d', 70, wk]]), lim(Cg, [['7d', 10, wk]])), m('Home', lim(G, [['7d', 20, wk]]), lim(Cg, [['7d', 100, wk]]))];
    const runForm = [m('Work', rlim(G, [['7d', 70, rwk]]), rlim(Cg, [['7d', 10, rwk]])), m('Home', rlim(G, [['7d', 20, rwk]]), rlim(Cg, [['7d', 100, rwk]]))];
    const at = (members, nowSec) => APA.decideBoundStart({ members, limitId: G, nowSec });
    ck('unit A RED (r6904, a PLANTED clock past the fixed reset): readings hung on a FIXED instant flip the pick on a day past it — Home (80 % of G left) before, Work after (every window lifted, a tie kept by the members\' order)',
      at(fixedForm, wk - 60).member === 'Home' && at(fixedForm, wk + 60).member === 'Work' && at(fixedForm, wk + 60).basis === 'lifted-unread');
    ck('unit A r6904: the hunt\'s readings hang on the run\'s own clock — Home on the run\'s day and three hours later alike (the engine legs read the real clock)',
      at(runForm, RUN).member === 'Home' && at(runForm, RUN + 3 * 3600).member === 'Home' && at(runForm, RUN).basis === 'read');
  }
  const { ledgerHold, endLedgerOf } = await import('./lib/ledger-hold.mjs');
  const endWorld = (W) => { endLedgerOf(W.dataDir); fsx.rmSync(W.root, { recursive: true, force: true }); };   // its ledger's owed write first (B-574d): it would fail, in a later scene's wait
  const mbWorld = (AM = AccountManager, E = null, todos = null) => {   // E: an engine module (a red's copy); todos: B-4373 step 2's For-you stub (r13915)
    const root = fsx.mkdtempSync(path.join(scr, 'mb-')), dataDir = path.join(root, 'data');
    const am = new AM({ dataDir });
    const ids = ['Work', 'Home', 'Spare'].map((name) => am.createHomeSubscription(MBID, { name }).id);
    for (const id of ids.slice(0, 2)) fsx.writeFileSync(path.join(dataDir, 'mbx-subs', id, SIGN), '1');
    const cacheDir = path.join(dataDir, 'usage-cache'); fsx.mkdirSync(cacheDir, { recursive: true });
    const W = require(path.resolve('src/usage-cache-write.js'));
    const reading = (id, limits) => W.writeCacheObject({ cacheDir, key: id, obj: { backend: MBID, source: 'cli-usage' }, set: QM.makeLimitSet({ identity: id, fetchedAt: RAT, source: 'cli-usage', limits }), measuredAt: RAT, source: 'cli-usage', backend: MBID });
    const sessions = new Map(), orders = [], notices = [], wss = { clients: new Set() };   // wss: B-4373 step 2 R10 — a leg adds pages to it
    const inFlight = new Set();   // B-4373 r14190 (A): the resume road's stand-in — «backend:conversation» a leg marks as a resume in flight
    const eng = (E || require(path.resolve('src/server/usage-pool-engine.js'))).create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => notices.push(t), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async (o) => { orders.push(o); }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null, getUserTodos: () => todos || ({ add: () => ({ id: 'x' }), setStatus() { }, openItems: () => [], onStatus() { } }),
      conversationHolders: () => require(path.resolve('src/server/conversation-holders.js')).shared(),   // B-4373 the move a stop cut: the holder record, as the hub hands it
      resumeInFlight: (backend, id) => inFlight.has(`${backend}:${id}`),   // …and the resume road (r14190 (A): a leg answers true through inFlight)
      conversationMove: () => require(path.resolve('src/server/conversation-move.js')).shared(),   // B-4373 step 2: the hub's lazy mover dep (a leg stands one in through CM.shared)
    });
    const poolPaths = () => { const out = []; for (const d of ['mbx-subs', 'pool-links']) { let l = []; try { l = fsx.readdirSync(path.join(dataDir, d)); } catch { l = []; } for (const n of l) if (/^pool-/.test(n)) out.push(d + '/' + n); } return out; };
    return { root, dataDir, am, ids, eng, reading, poolPaths, orders, sessions, wss, inFlight };
  };
  const quietly = (f) => { const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return f(); } finally { console.log = o; console.warn = w; } };
  const w = mbWorld();
  const [Wk, Hm, Sp] = w.ids;
  w.reading(Wk, [rlim(G, [['7d', 70, rwk]]), rlim(Cg, [['7d', 10, rwk]])]);   // r6904: on the run's own clock
  w.reading(Hm, [rlim(G, [['7d', 20, rwk]]), rlim(Cg, [['7d', 100, rwk]])]);
  const P = quietly(() => w.am.createPool({ name: 'Team', backend: MBID })).id;
  const hunt = (verb) => { const p = w.poolPaths(); ck(`unit A HUNT after ${verb}: no path named pool-* under the subs folder (nor a per-conversation link folder)`, p.length === 0); if (p.length) console.log('     found: ' + p.join(', ')); };
  hunt('create');
  ck('unit A ㉑ its «current» answers nobody, and its list row names no current member (member-bound, members kept)', w.am.poolCurrent(P) === null && verdictOf((() => { const row = (w.am.list().accounts || []).find((a) => a.id === P); return !!row && row.memberBound === true && row.current === null && row.currentName === null && row.loggedIn === true; })()));
  let e1 = null; try { w.am.setPoolTarget(P, Wk); } catch (e) { e1 = e; }
  ck('unit A ㉒ THE ONE LINK WRITER refuses a member-bound pool BY NAME (code member_bound, the pool named)', !!e1 && e1.code === 'member_bound' && verdictOf(/Team/.test(e1.message)));
  hunt('the link writer');
  quietly(() => w.am.updatePool(P, { members: [Wk, Hm] })); hunt('update (members)');
  quietly(() => w.am.updatePool(P, { members: [Hm, Wk, Sp] })); hunt('update (a signed-out member added)');
  // the spawn: a real account, the pool a mark, never a pool id; the pick read from the held readings by the descriptor's limit
  const spawn = (model) => quietly(() => w.am.resolveForSpawn(P, MBID, { chooseMember: (pid) => w.eng.poolChooserForModel(pid, { model, hinted: !model }) }));
  let sp = spawn('g-pro');
  ck('unit A ㉓ the SPAWN answers a REAL account (Home: 80 % of G left) with the pool as a mark — never the pool\'s id; its HOME is that account\'s own folder',
    gateOf(sp) && sp.id === Hm && sp.kind === MBID + '-subscription' && gateOf(sp.pool) && sp.pool.id === P && gateOf(sp.pool.pick) && sp.pool.pick.basis === 'read' && sp.localEnv.HOME === path.join(w.dataDir, 'mbx-subs', Hm));
  sp = spawn('c-max');
  ck('unit A ㉔ …a C model is placed by the C group\'s room (Work: Home\'s C group is spent)', gateOf(sp) && sp.id === Wk && sp.pool.pick.pct === 90);
  sp = spawn(null);
  ck('unit A ㉕ …a model nobody named is judged by the TIGHTEST limit (Work: 30 % against Home\'s 0 %), basis tightest', gateOf(sp) && sp.id === Wk && sp.pool.pick.basis === 'tightest');
  hunt('spawn');
  let e2 = null; try { quietly(() => w.am.resolveForSpawn(P, MBID, { resume: true, chooseMember: (pid) => w.eng.poolChooserForModel(pid, { model: 'g-pro' }) })); } catch (e) { e2 = e; }
  let e3 = null; try { quietly(() => w.am.resolveForSpawn(P, MBID, { chooseMember: (pid) => w.eng.poolChooserForModel(pid, { model: 'g-pro', resumeOf: '00000000-0000-4000-8000-000000000000' }) })); } catch (e) { e3 = e; }
  ck('unit A ㉖ a RESUME never picks: refused by name at the store and at the chooser (pool_resume_member)', !!e2 && e2.code === 'pool_resume_member' && !!e3 && e3.code === 'pool_resume_member');
  // one engine tick: no pass decides anything for it
  quietly(() => w.eng.maybePoolAutoSwitchForPool(P, { force: true }));
  try { await w.eng.pushSealedOrders(P); } catch { }
  const mr = quietly(() => w.eng.memberRemoved(P, [Wk]));
  ck('unit A ㉗ ONE ENGINE TICK decides nothing for it: no order to the device, the removed-member road moves nothing', w.orders.length === 0 && gateOf(mr) && !mr.defaultMoved && !mr.moved.length && !mr.restarted.length);
  hunt('one engine tick');
  // the store's member verbs: a member signed out, a member removed
  fsx.unlinkSync(path.join(w.dataDir, 'mbx-subs', Hm, SIGN));
  sp = spawn('g-pro');
  ck('unit A ㉘ a member SIGNED OUT is never picked (Work starts, though Home read more room)', gateOf(sp) && sp.id === Wk);
  hunt('member signed out');
  quietly(() => w.am.remove(Wk, { chooseDefault: (p, f) => w.eng.decideDefaultTarget(p, f), chooseLink: (p, f, s) => w.eng.removalTargetFor(p, f, s) }));
  hunt('member removed');
  let e4 = null; try { spawn('g-pro'); } catch (e) { e4 = e; }
  ck('unit A ㉙ nobody signed in: the start is REFUSED BY NAME before anything spawns (the pool named)', !!e4 && e4.code === 'pool_no_member' && verdictOf(/Team/.test(e4.message)));
  hunt('a refused start');
  // RED: a store copy whose create makes the link — the hunt sees it
  {
    const { mutantCopies: mc } = await import('./mutant-copy.mjs');
    const { anchored: an } = await import('./scratch.mjs');
    const MU = mc('bound-store', path.resolve('.'));
    const asrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
    const Mod = MU.load('src/accounts.js', an(an(asrc, "    if (this.memberBoundPool(a)) { this._notify(); return { id, current: null }; }   // B-4373 unit A: a member-bound pool makes NO link\n", '', 'create makes the link'),
      "    if (this.memberBoundPool(a)) throw Object.assign(new Error(`pool \"${a.name}\" starts each conversation on one of its own accounts — it has no current account to point at`), { code: 'member_bound' });", '', 'the link writer writes'), 'store-makes-link');
    waitEverySave(Mod.AccountManager);
    const wr = mbWorld(Mod.AccountManager);
    quietly(() => wr.am.createPool({ name: 'Team', backend: MBID }));
    ck('unit A RED (the hunt can fail): a store whose create makes the link leaves a pool-* path the hunt names', wr.poolPaths().length === 1);
    endWorld(wr);
  }
  // ── B-4373 UNIT B: THE CREATE AND THE RESUME SEAMS (the memo's unit 3; the mark's home 主开发 r6902) — through the REAL ws-create ──
  {
    const WS = require(path.resolve('src/ws-create.js'));
    const { createAdapterRegistry } = require(path.resolve('src/adapters/index.js'));
    const PMk = require(path.resolve('src/server/pool-marks.js'));
    const SESS = require(path.resolve('src/routes/sessions.js'));
    const quietlyA = async (f) => { const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { }; try { return await f(); } finally { console.log = o; console.warn = ww; } };
    const sw0 = mbWorld();
    const [sW, sH] = sw0.ids;
    sw0.reading(sW, [rlim(G, [['7d', 70, rwk]])]); sw0.reading(sH, [rlim(G, [['7d', 20, rwk]])]);
    const SP = quietly(() => sw0.am.createPool({ name: 'Team', backend: MBID })).id;
    const CV = '00000000-0000-4000-8000-0000000000cc';
    const homeOf = (id, w2 = sw0) => path.join(w2.dataDir, 'mbx-subs', id);
    const run = async (frame, WSmod = WS, sw = sw0, counted = { value: 0 }) => {
      const registry = createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: '/w/chat-wrapper.js', codexChatWrapper: '/w/codex-chat-wrapper.js', acpWrapper: '/w/acp-wrapper.js', acpCommands: {}, ptyWrapper: '/w/pty-wrapper.js', buffersDir: '/b' });
      const sent = [], spawned = [], active = new Map(), noop = () => undefined;
      const base = fsx.mkdtempSync(path.join(scr, 'ws-')), SOCK = path.join(base, 'sock'), BUF = path.join(base, 'buf'), CWD = path.join(base, 'cwd');
      for (const d of [SOCK, BUF, CWD]) fsx.mkdirSync(d, { recursive: true });
      const ctx = new Proxy({
        activeSessions: active, WS_OPEN: 1, sessionCounterRef: counted, adapterRegistry: registry, hosts: null, accounts: sw.am, fs: fsx, path,
        execFileSync: require('child_process').execFileSync, ensureDir: (d) => fsx.mkdirSync(d, { recursive: true }), SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: '/w/pty-wrapper.js', CHAT_WRAPPER: '/w/chat-wrapper.js',
        NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
        cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '', serverSetting: () => undefined, harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
        integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, writeSessionMeta: noop, serverNotice: () => 1,
        poolChooser: (pid, o) => sw.eng.poolChooserForModel(pid, o),
        pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
        setupSessionPty: (s2, id, pp) => { s2.pty = pp; },
      }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
      const handler = WSmod.createWsCreateHandler({ ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: process.env.HOME }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() }, execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null, getSessionKey: (s2) => `${s2.backend}:${s2.backendSessionId}`, normalizeComparablePath: (q) => q });
      await quietlyA(() => handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode: 'terminal', backend: MBID, cwd: CWD, reqId: 'r1', ...frame }, new Set()));
      return { err: sent.find((f) => f && f.type === 'error') || null, created: sent.find((f) => f && f.type === 'created') || null, spawned, live: [...active.values()], keys: [...active.keys()] };
    };
    const homes = (dir, text = null) => { fsx.rmSync(dir, { recursive: true, force: true }); fsx.mkdirSync(dir, { recursive: true }); if (text != null) fsx.writeFileSync(path.join(dir, 'pool-marks.json'), text); try { PMk.shared()?.stop(); } catch { } return PMk.configure({ dataDir: dir, writer: null, log: { log() { }, warn() { } } }); };   // r7105 (should): the last home's hold stopped first (no re-read ladder left running)
    // (c) a NEW start on the pool: the real account its pick names, the pool a mark, its HOME that account's own folder
    homes(path.join(scr, 'marks-ok'));
    const c1 = await run({ accountId: SP, model: 'g-pro' });
    const b1 = c1.created && c1.created.billing;
    ck('unit B ⑧ a NEW start on the pool: created.billing names the pool, the picked REAL account (Home: the most room for G) and the pick\'s basis; the live row is bound to Home with the pool as its mirror; its HOME is Home\'s own folder',
      !!b1 && b1.pool && b1.pool.id === SP && b1.pool.name === 'Team' && b1.accountId === sH && b1.pick && b1.pick.basis === 'read' && c1.live.length === 1 && c1.live[0]._accountId === sH && c1.live[0]._poolMark && c1.live[0]._poolMark.pool === SP
      && c1.spawned.length === 1 && c1.spawned[0].env.HOME === homeOf(sH), { err: c1.err, billing: b1, spawned: c1.spawned.length, home: c1.spawned[0] && c1.spawned[0].env.HOME });
    // (b) a resume that STATES the pool lands on the account that HOLDS the conversation; its mark is read from the home by its id
    PMk.shared().setMark(MBID, CV, SP, { by: 'start' });
    SESS._noteSweptRows([{ status: 'stopped', backend: MBID, backendSessionId: CV, sessionId: CV, accountId: sW }]);
    const c2 = await run({ resume: true, resumeId: CV, accountId: SP });
    ck('unit B ⑨ a resume that states the pool lands on the account that HOLDS it (Work — never a pick: Home has more room), its mark read from the home by the conversation\'s id',
      !c2.err && c2.live.length === 1 && c2.live[0]._accountId === sW && c2.live[0]._poolMark && c2.live[0]._poolMark.pool === SP && c2.spawned.length === 1 && c2.spawned[0].env.HOME === homeOf(sW), { err: c2.err, acct: c2.live[0] && c2.live[0]._accountId });
    // (b2) THE KEY A WINDOW IS KEPT BY IS MINTED ONCE: the same conversation resumed again is a window of a new key, so a link of its own in a pool would have a
    // new name — what the end of the last window takes away, and is told of when it has landed (src/accounts.js dropSessionPoolLink), is never the next one's.
    // The names are asked of the accounts here: this pool's conversations sit in an account's home and hold no link
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const twice = async (WSmod) => { const n = { value: 0 }, ks = []; for (let i = 0; i < 2; i++) ks.push(...(await run({ resume: true, resumeId: CV, accountId: SP }, WSmod, sw0, n)).keys); return { ks, files: new Set(ks.map((k) => sw0.am.sessionPoolLinkPath(SP, k))).size }; };
      const t2 = await twice(WS), byConv = await twice(mc('ws-key-kept', path.resolve('.')).load('src/ws-create.js', an(fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8'), "const id = 'sess-' + seq + '-' + Date.now();", "const id = 'sess-' + (data.resumeId || seq);", 'a window kept by its conversation'), 'ws-key-kept'));
      ck('unit B ⑨b a conversation resumed twice: two keys, and two names a link of its own would have', t2.ks.length === 2 && t2.files === 2 && /^sess-1-\d+$/.test(t2.ks[0]) && /^sess-2-\d+$/.test(t2.ks[1]), t2);
      ck('unit B RED ⑨b: a copy that keeps a window by its conversation has one name for both', byConv.ks.length === 2 && byConv.files === 1, byConv);
    }
    // (a) law 4: a home that cannot be read — the resume is refused BY NAME, nothing spawns (never a default)
    homes(path.join(scr, 'marks-torn'), '{"v":1,"marks":{"x');
    const c3 = await run({ resume: true, resumeId: CV, accountId: sW });
    ck('unit B ⑩ (law 4) a home that cannot be read: the resume is refused BY NAME (store_unread), nothing spawns', !!c3.err && c3.err.code === 'store_unread' && c3.spawned.length === 0 && c3.live.length === 0, c3.err);
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const wsrc = fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8');
      const WSred = mc('ws-mark-held', path.resolve('.')).load('src/ws-create.js', an(wsrc, /            catch \(e\) \{ ws\.send\(JSON\.stringify\(\{ type: 'error', reqId: data\.reqId, code: \(e && e\.code\) \|\| 'store_unread'[^\n]*\n/, "            catch (e) { mk = null; }\n", 'a held home read as no mark'), 'ws-mark-held');
      const c3r = await run({ resume: true, resumeId: CV, accountId: sW }, WSred);
      ck('unit B RED ⑩: a seam that reads a held home as «no mark» resumes the conversation anyway — out of its pool', !c3r.err && c3r.spawned.length === 1 && c3r.live[0] && !c3r.live[0]._poolMark, { err: c3r.err && c3r.err.code });
    }
    // (d) every account at its limit: a start nobody pressed is refused by name with the pool and the first lift; a person's starts
    homes(path.join(scr, 'marks-ok2'));
    const sw2 = mbWorld();   // a world whose every account is at its limit for G (Work lifts first)
    const [dW, dH] = sw2.ids;
    sw2.reading(dW, [rlim(G, [['7d', 100, rwk]])]); sw2.reading(dH, [rlim(G, [['7d', 100, rwk + 3600]])]);
    const SP2 = quietly(() => sw2.am.createPool({ name: 'Team', backend: MBID })).id;
    const c4 = await run({ accountId: SP2, model: 'g-pro', unattended: true }, WS, sw2);
    const c5 = await run({ accountId: SP2, model: 'g-pro' }, WS, sw2);
    ck('unit B ⑪ every account at its limit: a start NOBODY PRESSED is refused by name (pool_all_at_limit, the pool and the first lift named), nothing spawns',
      !!c4.err && c4.err.code === 'pool_all_at_limit' && c4.err.pool === SP2 && c4.err.liftsAt === rwk && /Team/.test(c4.err.message) && c4.spawned.length === 0, c4.err);
    ck('unit B ⑪b …a PERSON\'s create starts on the account whose limit lifts first (Work), the pick\'s basis all-at-limit said in created.billing',
      !c5.err && c5.created && c5.created.billing.accountId === dW && c5.created.billing.pick.basis === 'all-at-limit' && c5.created.billing.pick.liftsAt === rwk, { err: c5.err, billing: c5.created && c5.created.billing });
    // ── 主开发 r7105 (B3): A BOUND RESUME LANDS ONLY ON THE ONE ACCOUNT TOLD TO HOLD IT — else REFUSED BY NAME, nothing spawns ──
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const wsrc = fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8');
      const MW = mc('ws-bound-resume', path.resolve('.'));
      homes(path.join(scr, 'marks-b3'));
      SESS._noteSweptRows([]);
      const CU = '00000000-0000-4000-8000-0000000000d1', C2 = '00000000-0000-4000-8000-0000000000d2', C1 = '00000000-0000-4000-8000-0000000000d3', C0 = '00000000-0000-4000-8000-0000000000d4';
      const u1 = await run({ resume: true, resumeId: CU, accountId: SP });
      ck('unit B cure ⑫ (主开发 r7105 B3) a resume that states the pool, its holder told by NOBODY (no swept row, no kept copy, no own file answered): REFUSED BY NAME (resume-holder-unknown), nothing spawns — never the machine\'s own login',
        !!u1.err && u1.err.code === 'resume-holder-unknown' && u1.err.pool === SP && u1.spawned.length === 0 && u1.live.length === 0, u1.err);
      PMk.shared().setMark(MBID, CU, SP, { by: 'start' });
      const u1m = await run({ resume: true, resumeId: CU });
      ck('unit B cure ⑫b …a resume that names NO account but CARRIES a mark: refused by name the same way', !!u1m.err && u1m.err.code === 'resume-holder-unknown' && u1m.spawned.length === 0, u1m.err);
      const redU = MW.load('src/ws-create.js', an(wsrc, /            \/\/ 主开发 r7105 \(B3\): a bound resume whose holder nobody can tell is REFUSED BY NAME[^\n]*\n            if \(boundResume && !data\.accountId\) \{[^\n]*\n/, '', 'no unknown-holder refusal'), 'ws-no-unknown');
      const u1r = await run({ resume: true, resumeId: CU, accountId: SP }, redU);
      ck('unit B cure RED ⑫: a seam without that refusal STARTS the conversation with no account (unit B as lined: «nothing said» read as «no account»)', !u1r.err && u1r.spawned.length === 1, { err: u1r.err && u1r.err.code, spawned: u1r.spawned.length });
      MB_HOLDERS.set(C2, [sW, sH]);
      SESS._noteSweptRows([{ status: 'stopped', backend: MBID, backendSessionId: C2, sessionId: C2, accountId: sW }]);
      const u2 = await run({ resume: true, resumeId: C2, accountId: SP });
      ck('unit B cure ⑬ (r7105 B3 (a)) TWO accounts each hold a copy (its own files in both stores): REFUSED BY NAME (resume-two-holders, both named), nothing spawns — though the sweep\'s one row names Work',
        !!u2.err && u2.err.code === 'resume-two-holders' && Array.isArray(u2.err.accounts) && u2.err.accounts.length === 2 && /Work/.test(u2.err.message) && /Home/.test(u2.err.message) && u2.spawned.length === 0, u2.err);
      const red2 = MW.load('src/ws-create.js', an(wsrc, /              if \(Array\.isArray\(hs\) && hs\.length > 1\) \{[^\n]*\n/, '', 'no two-holders refusal'), 'ws-no-two');
      const u2r = await run({ resume: true, resumeId: C2, accountId: SP }, red2);
      ck('unit B cure RED ⑬: without that refusal the resume lands on «the first that matches» (Work) — a stale copy resumed is two histories', !u2r.err && u2r.spawned.length === 1 && !!u2r.live[0] && u2r.live[0]._accountId === sW, { err: u2r.err && u2r.err.code, acct: u2r.live[0] && u2r.live[0]._accountId });
      MB_HOLDERS.set(C1, [sH]); MB_HOLDERS.set(C0, []);
      SESS._noteSweptRows([]);
      const u3 = await run({ resume: true, resumeId: C1, accountId: SP }), u4 = await run({ resume: true, resumeId: C0, accountId: SP });
      ck('unit B cure ⑭ its own files name ONE holder: the resume lands there (Home, its HOME Home\'s own folder) with no swept row; NO store holds it: refused by name',
        !u3.err && u3.spawned.length === 1 && u3.live[0]._accountId === sH && u3.spawned[0].env.HOME === homeOf(sH) && !!u4.err && u4.err.code === 'resume-holder-unknown' && u4.spawned.length === 0, { e3: u3.err, e4: u4.err });
      const u5 = await run({ fork: true, resume: true, resumeId: C1, accountId: SP });
      ck('unit B cure ⑮ (r7105 B3 (b)) a FORK that states the pool is REFUSED BY NAME (pool_fork_member, the pool named), nothing spawns', !!u5.err && u5.err.code === 'pool_fork_member' && u5.err.pool === SP && u5.spawned.length === 0, u5.err);
      const red5 = MW.load('src/ws-create.js', an(wsrc, /            if \(fp && accounts\.memberBoundPool\(fp\)\) \{[^\n]*\n/, '', 'no fork refusal'), 'ws-no-fork');
      const u5r = await run({ fork: true, resume: true, resumeId: C1, accountId: SP }, red5);
      ck('unit B cure RED ⑮: without it the fork is not refused by name (it goes on to the pool\'s pick)', !(u5r.err && u5r.err.code === 'pool_fork_member'), u5r.err);
      // 主开发 r7488 (required): WHAT COULD NOT BE READ IS «NOT READ», NEVER «NONE» — THE REAL LOOKUP (src/agy-discover.js holdersOf) over a
      // scratch data folder: root agy-aaaaaa holds the conversation's own file, root agy-bbbbbb's stat fails by a planted error (EIO); the
      // fixture's store maps those two roots onto Home and Work
      {
        const AGY = require(path.resolve('src/agy-discover.js'));
        const agySrc = fsx.readFileSync(path.resolve('src/agy-discover.js'), 'utf8');
        const Jx = JSON.stringify, dd = fsx.mkdtempSync(path.join(sw0.dataDir, 'holders-')), CR = '00000000-0000-4000-8000-0000000000d5';
        const put = (n, has) => { const d = path.join(dd, 'agy-subs', n, '.gemini', 'antigravity-cli', 'conversations'); fsx.mkdirSync(d, { recursive: true }); if (has) fsx.writeFileSync(path.join(d, CR + '.db'), ''); };
        put('agy-aaaaaa', true); put('agy-bbbbbb', false);
        const map = { 'agy-aaaaaa': sH, 'agy-bbbbbb': sW };
        const viaLookup = (look) => async (id) => { const r = await look(id, dd); return r && { ...r, holders: r.holders.map((h) => map[h] || h), unread: r.unread.map((h) => map[h] || h) }; };
        const realStat = fsx.promises.stat, BAD = `${path.sep}agy-bbbbbb${path.sep}`;
        fsx.promises.stat = async (p, ...a) => { if (String(p).includes(BAD)) throw Object.assign(new Error('EIO: planted — this store cannot be read'), { code: 'EIO' }); return realStat.call(fsx.promises, p, ...a); };
        try {
          const direct = await AGY.holdersOf(CR, dd);
          MB_HOLDERS.set(CR, viaLookup(AGY.holdersOf));
          const r1 = await run({ resume: true, resumeId: CR, accountId: SP });
          ck(`unit B small cure (主开发 r7488) THE REAL LOOKUP: a root whose stat fails by a planted error beside a root that holds a copy answers that root UNREAD (${Jx(direct)}), and the bound resume is REFUSED BY NAME (resume-holder-unknown, «cannot be told yet»), nothing spawns — never the other root's copy`,
            !!direct && Jx(direct.holders) === Jx(['agy-aaaaaa']) && Jx(direct.unread) === Jx(['agy-bbbbbb']) && !!r1.err && r1.err.code === 'resume-holder-unknown' && /cannot be told yet/.test(r1.err.message) && r1.spawned.length === 0, r1.err);
          const swallow = MW.load('src/agy-discover.js', an(agySrc, /      catch \(e\) \{ if \(!missing\(e\)\) unread\.push\(r\.accountId\); \}[^\n]*\n/, '      catch { }\n', 'stat swallowed'), 'agy-swallow');
          MB_HOLDERS.set(CR, viaLookup(swallow.holdersOf));
          const r1r = await run({ resume: true, resumeId: CR, accountId: SP });
          ck('unit B small cure RED (r7488): a lookup that swallows the failed stat as «no copy» lands the resume on the other root\'s copy (Home) — a stale history resumed and billed', !r1r.err && r1r.spawned.length === 1 && !!r1r.live[0] && r1r.live[0]._accountId === sH, { err: r1r.err && r1r.err.code });
          fsx.promises.stat = (p, ...a) => (String(p).includes(BAD) ? new Promise(() => { }) : realStat.call(fsx.promises, p, ...a));   // a home that never answers
          // 主开发 r7907: judged by its FACT, never a clock — a stat that never answers can be ended by the lookup's own bound alone, so its
          // answer «timedOut» with the unread root named IS the bound having ended it (a lookup with no bound never answers at all)
          const hung = await AGY.holdersOf(CR, dd, { boundMs: 80 });
          ck(`unit B small cure (r7488) the lookup is BOUNDED: a home that never answers ends at its bound, unread (${Jx(hung)}) — the create's reply is never held for ever`, !!hung && hung.timedOut === true && hung.unread.length >= 1);
        } finally { fsx.promises.stat = realStat; MB_HOLDERS.delete(CR); }
      }
      // B-4373 unit C (主开发 r7362 / r7488): UNIT B's REFUSALS SPEAK THE PAGE's LANGUAGE — every frame of the five codes carries its key
      // (and params), as ws-create's held refusals do; each key has its zh and ja rows (the page prefers msg.i18n: session-lifecycle)
      {
        const wsrc3 = fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8'), ZHs = fsx.readFileSync(path.resolve('src/lib/i18n-zh.js'), 'utf8'), JAs = fsx.readFileSync(path.resolve('src/lib/i18n-ja.js'), 'utf8');
        const CODES = ['pool_fork_member', 'resume-two-holders', 'resume-holder-unknown', 'pool_all_at_limit'];
        const frames = wsrc3.split('\n').filter((l) => CODES.some((c) => l.includes(`code: '${c}'`)) || /code: \(e && e\.code\) \|\| 'store_unread', resumeId/.test(l));
        const bare = frames.filter((l) => !/ i18n: /.test(l));
        const keys = frames.flatMap((l) => [...l.matchAll(/i18nKey\((".*?[^\\]")\)/g)].map((m) => JSON.parse(m[1])));
        const missing = keys.filter((k) => !(ZHs.includes(JSON.stringify(k) + ':') && JAs.includes(JSON.stringify(k) + ':')));
        ck(`unit C (r7362) unit B's refusals keyed: ${frames.length} frames of the five codes, each with its i18n key; ${keys.length} keys, each with its zh and ja rows`, frames.length >= 7 && bare.length === 0 && keys.length >= 9 && missing.length === 0, JSON.stringify({ bare: bare.map((l) => l.trim().slice(0, 80)), missing }));
        ck('unit C (r7362) …and a frame the seam refused carries its key: the two-holders refusal\'s own words and params', !!u2.err && !!u2.err.i18n && /accounts each hold a copy of this conversation/.test(u2.err.i18n.key) && u2.err.i18n.params && u2.err.i18n.params.n === 2, u2.err && u2.err.i18n);
      }
      MB_HOLDERS.clear(); SESS._noteSweptRows([]);
    }
    // ── 主开发 r7105 leg must (1): THE MARK's WRITE AT THE ID's ADOPTION — the REAL acp-events reader fed the CLI's first frame ──
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const evSrc = fsx.readFileSync(path.resolve('src/server/stdout/acp-events.js'), 'utf8');
      const feed = async (S, recs, mod = require(path.resolve('src/server/stdout/acp-events.js'))) => {
        let onData = null;
        quietly(() => mod.create({ engine: { noteTurnEnd() { } }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
          .attach(S, 'sx', { onData: (cb) => { onData = cb; } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } }));
        await quietlyA(async () => { onData(recs.map((r) => JSON.stringify(r)).join('\r\n') + '\r\n'); await new Promise((r) => setImmediate(r)); });
      };
      const CA = '00000000-0000-4000-8000-0000000000a1', CB = '00000000-0000-4000-8000-0000000000a2';
      homes(path.join(scr, 'marks-adopt'));
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-a', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CA }]);
      const a1 = PMk.shared().markOf(MBID, CA);
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-b', _poolMark: { pool: SP2 } }, [{ type: 'acp', kind: 'session', sessionId: CA }]);
      const a2 = PMk.shared().markOf(MBID, CA);
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-c' }, [{ type: 'acp', kind: 'session', sessionId: CB }]);
      const a3 = PMk.shared().markOf(MBID, CB);
      ck(`unit B cure (r7105 leg 1) the REAL stream reader, at the CLI's first frame naming the conversation's id, writes the live row's pool to its home under the harness and THAT id (${JSON.stringify(a1 && a1.pool === SP)}); a second start over a standing entry changes nothing (${JSON.stringify(a2 && a2.pool === SP)}); a row with no pool writes nothing (${JSON.stringify(a3)})`,
        !!a1 && a1.pool === SP && !!a2 && a2.pool === SP && a3 === null);
      const redA = mc('acp-adopt', path.resolve('.')).load('src/server/stdout/acp-events.js', an(evSrc, "              if (session._poolMark && session._poolMark.pool) {", "              if (false) {", 'no adoption write'), 'acp-no-adopt');
      homes(path.join(scr, 'marks-adopt-red'));
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-r', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CA }], redA);
      ck('unit B cure RED (leg 1): a reader without that line leaves the home empty — the next resume would read «no mark» and leave the pool', PMk.shared().markOf(MBID, CA) === null);
    }
    // ── B-4373 unit C (主开发 r7362 — left by unit B): A HOME THAT CANNOT BE WRITTEN AT THE CLI's FIRST FRAME IS SAID IN THE CONVERSATION — one notice
    // its page words in the reader's language (src/lib/notice-words.js poolMarkUnsavedWords; the hub's English text the same), never the journal alone
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const evSrc = fsx.readFileSync(path.resolve('src/server/stdout/acp-events.js'), 'utf8');
      const saidOf = async (S, recs, mod = require(path.resolve('src/server/stdout/acp-events.js'))) => {
        let onData = null; const fed = [];
        quietly(() => mod.create({ engine: { noteTurnEnd() { } }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
          .attach(S, 'sx', { onData: (cb) => { onData = cb; } }, { feedLive(sess, rec) { fed.push(rec); }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } }));
        await quietlyA(async () => { onData(recs.map((r) => JSON.stringify(r)).join('\r\n') + '\r\n'); await new Promise((r) => setImmediate(r)); });
        return fed.filter((r) => r && r.noticeKind === 'pool-mark-unsaved');
      };
      const CH = '00000000-0000-4000-8000-0000000000a3', CK = '00000000-0000-4000-8000-0000000000a4';
      homes(path.join(scr, 'marks-held-frame'), '{"v":1,"marks":');   // the home's file torn: it cannot be read — held
      const held = await saidOf({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-h', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CH }]);
      homes(path.join(scr, 'marks-ok-frame'));
      const fine = await saidOf({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-k', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CK }]);
      const NW = await import(path.resolve('src/lib/notice-words.js'));
      const zhD = (await import('../src/lib/i18n-zh.js')).default, jaD = (await import('../src/lib/i18n-ja.js')).default;
      const tOf = (d) => (k, p) => { let x = (d && Object.prototype.hasOwnProperty.call(d, k) && d[k]) || k; if (p) x = x.replace(/\{(\w+)\}/g, (m, q) => (p[q] !== undefined ? String(p[q]) : m)); return x; };
      const n = held[0] || {};
      ck(`unit C (r7362) a home that cannot be written at the CLI's first frame is SAID in the conversation: ONE notice (${held.length}), its why «${n.poolMark && n.poolMark.why}», a warning — a home that writes says nothing (${fine.length})`,
        held.length === 1 && n.level === 'warning' && !!n.poolMark && n.poolMark.why === 'store_unread' && fine.length === 0);
      const en = NW.poolMarkUnsavedWords(n.poolMark, tOf(null)), zh = NW.poolMarkUnsavedWords(n.poolMark, tOf(zhD)), ja = NW.poolMarkUnsavedWords(n.poolMark, tOf(jaD)), other = NW.poolMarkUnsavedWords({ why: 'EACCES' }, tOf(null));
      ck('unit C …the page\'s words in English ARE the hub\'s text, and Chinese and Japanese are the dictionaries\' own (no English left); another why is named in its own sentence',
        en === n.text && zh !== en && ja !== en && !/[A-Za-z]{6,}/.test(zh.replace(/Session properties|Billing|Pool/g, '')) && /\(EACCES\)/.test(other));
      const MA2 = fsx.readFileSync(path.resolve('src/acp-message-manager.js'), 'utf8'), CR2 = fsx.readFileSync(path.resolve('src/lib/chat-renderers.js'), 'utf8');
      ck('unit C …the message manager carries its fact to the page and the chat draws it in the reader\'s language (one branch)', MA2.includes('...(sandbox ? { sandbox } : {}), ...(afterError ? { afterError } : {}), ...(poolMark ? { poolMark } : {}), ...(jump ? { jump } : {}) }]')
        && CR2.includes("if (msg.noticeKind === 'pool-mark-unsaved' && msg.content?.[0]?.poolMark) {") && CR2.includes('escHtml(poolMarkUnsavedWords(msg.content[0].poolMark, t))'));
      const redS = mc('acp-unsaved', path.resolve('.')).load('src/server/stdout/acp-events.js', an(evSrc, " try { feedOwn(session, poolMarkUnsavedNotice((e && e.code) || (e && e.message) || 'refused')); } catch { }", '', 'the notice cut'), 'acp-no-notice');
      homes(path.join(scr, 'marks-held-frame-red'), '{"v":1,"marks":');
      const heldRed = await saidOf({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-hr', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CH }], redS);
      ck('unit C RED (r7362): a reader whose refused write is said in the journal alone tells the conversation nothing', heldRed.length === 0);
    }
    // ── 主开发 r7105 leg must (2): THE MARK's PERSON-ONLY ROAD — its route's gate (a pin) and the REAL engine's checks, each with a red ──
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const aur = fsx.readFileSync(path.resolve('src/server/account-usage-routes.js'), 'utf8');
      const ROUTE_GATE = /app\.post\('\/api\/accounts\/pool-mark', \(req, res\) => \{\s*try \{\s*const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\);\s*if \(!who\.ok\) return res\.status\(who\.status \|\| 403\)/;
      const GATE_TXT = "    const who = require('../routes/vault.js').personVerdict(req);\n    if (!who.ok) return res.status(who.status || 403)";
      ck('unit B cure (r7105 leg 2) the mark\'s route asks THE person verdict FIRST — every bearer (an agent\'s, a job\'s, an automation key) refused before anything is read or written', ROUTE_GATE.test(aur) && aur.split(GATE_TXT).length >= 2);
      ck('unit B cure RED (leg 2, the route): a route without it fails that pin', !ROUTE_GATE.test(aur.replace(/(app\.post\('\/api\/accounts\/pool-mark'[^\n]*\n  try \{\n)    const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\);/, '$1    const who = { ok: true };')));
      // B-4373 unit C (r7362): a person's mark redraws every open page — the route broadcasts on a mark that took (as the pin route does)
      const BCAST = /const r = engine\.setConversationPoolMark\(sid, b\.pool\);\n    if \(r\.ok\) \{ try \{ broadcastActiveSessions\(\); \} catch \{ \} \}/;
      ck('unit C (r7362) the mark route broadcasts the conversations on a mark that took — another open page redraws its chip and its Pool row', BCAST.test(aur));
      ck('unit C RED (r7362): a route that answers without the broadcast fails that pin (another page keeps the old chip)', !BCAST.test(aur.replace(/\n    if \(r\.ok\) \{ try \{ broadcastActiveSessions\(\); \} catch \{ \} \}[^\n]*/, '')));
      // 主开发 r7488 (the rest): THE ROUTE's SIGN-IN LEG BY ONE REAL REQUEST each — the route's own handler (its text, lifted) over the REAL
      // person gate (src/routes/vault.js personVerdict) and an engine that counts: an agent's bearer and a request from no page are
      // refused BY NAME before anything is asked or written; a person's press on the page reaches the engine once, and broadcasts
      {
        const HM = /app\.post\('\/api\/accounts\/pool-mark', (\(req, res\) => \{\n[\s\S]*?\n\})\);\n/.exec(aur);
        const reqAt = createRequire(path.resolve('src/server/account-usage-routes.js'));
        const mount = (text) => { const calls = [], bc = { n: 0 }; const eng = { setConversationPoolMark: (sid, pool) => { calls.push([sid, pool]); return { ok: true, sid, pool }; } };
          const h = new Function('require', 'engine', 'broadcastActiveSessions', 'return ' + text)(reqAt, eng, () => { bc.n++; });
          const ask = (headers) => { const out = {}; const res = { status(c) { out.code = c; return this; }, json(o) { out.body = o; return this; } }; h({ headers, body: { sessionId: 'w-mark-1', pool: 'pool-0a1b2c3d4e5f' }, socket: {} }, res); return { code: out.code, word: out.body && out.body.code, asked: calls.length, told: bc.n }; };
          return ask; };
        const AGENT = { authorization: 'Bearer vsst_planted', 'sec-fetch-site': 'same-origin' }, NOPAGE = {}, PERSON = { 'sec-fetch-site': 'same-origin' };
        const real = HM ? mount(HM[1]) : null;
        const ra = real ? real(AGENT) : {}, rn = real ? real(NOPAGE) : {}, rp = real ? real(PERSON) : {};
        const gateOk = !!real && ra.code === 403 && ra.word === 'human_only' && ra.asked === 0 && ra.told === 0 && rn.code === 403 && rn.word === 'cross_site' && rn.asked === 0 && rn.told === 0 && rp.code === 200 && rp.asked === 1 && rp.told === 1;
        ck('r7488 the mark route by ONE REAL REQUEST each: an agent\'s bearer ⇒ 403 human_only, a request from no page ⇒ 403 cross_site — nothing asked of the engine, nothing broadcast; a person\'s press reaches the engine once and broadcasts', gateOk);
        if (!gateOk) console.log('    ' + JSON.stringify({ found: !!HM, ra, rn, rp }));
        const open = HM ? mount(HM[1].replace("    const who = require('../routes/vault.js').personVerdict(req);\n", "    const who = { ok: true };\n")) : null;
        const oa = open ? open(AGENT) : {};
        ck('r7488 RED: the route without its gate takes an agent\'s bearer — the engine is asked and the pages are told (the leg above is red on it)', HM && HM[1].includes("    const who = require('../routes/vault.js').personVerdict(req);\n") && oa.code === 200 && oa.asked === 1 && oa.told === 1);
      }
      // 主开发 r7105 (the must 主开发 raised): the pool's removal reads the marks' home only for a MEMBER-BOUND pool, judged before the delete
      const DROP_GATE = /const _wasBoundPool = _wasPool && \(\(\) => \{ try \{ return accounts\.memberBoundPool\(accounts\.get\(req\.params\.id\)\) === true; \} catch \{ return false; \} \}\)\(\);[^\n]*\n[\s\S]{0,8000}?if \(_wasBoundPool\) \{ try \{ const n = require\('\.\/pool-marks\.js'\)\.shared\(\)\?\.dropPool\(req\.params\.id\);/;
      ck('unit B cure (r7105) the pool\'s removal drops marks ONLY for a member-bound pool (judged before the delete) — a hub with none never reads data/pool-marks.json', DROP_GATE.test(aur) && !/if \(_wasPool\) \{ try \{ const n = require\('\.\/pool-marks\.js'\)/.test(aur));   // stale-pins: kept — an ABSENCE check: the release's unguarded drop must not come back
      const markRun = (E) => {
        const v = mbWorld(AccountManager, E);
        const [vW, vH] = v.ids;
        const VP = quietly(() => v.am.createPool({ name: 'Team', backend: MBID })).id;
        const VQ = quietly(() => v.am.createPool({ name: 'HomeOnly', backend: MBID })).id;
        quietly(() => v.am.updatePool(VQ, { members: [vH] }));
        const CL = v.am.createSubscription({ name: 'Claude one' }).id;   // a Claude pool needs a signed-in Claude account of its own
        fsx.writeFileSync(path.join(v.am.subDir(CL), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-cl', refreshToken: 'r-cl', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
        const VC = quietly(() => v.am.createPool({ name: 'Claude pool' })).id;
        const s = { backend: MBID, mode: 'chat', host: null, _webuiId: 'sm', backendSessionId: '00000000-0000-4000-8000-0000000000e1', _accountId: vW, sockName: 'cw-sm' };
        v.sessions.set('sm', s);
        homes(path.join(scr, 'marks-route-' + (E ? 'red' : 'ok') + '-' + Math.random().toString(36).slice(2, 7)));
        const r1 = quietly(() => v.eng.setConversationPoolMark('sm', VP)), home1 = PMk.shared().markOf(MBID, s.backendSessionId), live1 = s._poolMark && s._poolMark.pool;
        const other = quietly(() => v.eng.setConversationPoolMark('sm', VC)), nonMember = quietly(() => v.eng.setConversationPoolMark('sm', VQ));
        homes(path.join(scr, 'marks-route-torn-' + Math.random().toString(36).slice(2, 7)), '{"v":1,"marks":{"x');
        const held = quietly(() => v.eng.setConversationPoolMark('sm', null)), live2 = s._poolMark && s._poolMark.pool;
        endWorld(v);
        return { ok: !!(r1 && r1.ok) && !!home1 && home1.pool === VP && live1 === VP, other: other && other.code, nonMember: nonMember && nonMember.code, held: held && held.code, mirrorKept: live2 === VP };
      };
      const r = markRun(null);
      ck(`unit B cure (r7105 leg 2) the REAL engine's setConversationPoolMark: a member pool — the home first, then the live mirror; a pool of ANOTHER harness refused (not_member_bound_pool); a pool that does not list the account refused (not_a_member); a held home answers store_unread with the live mirror UNCHANGED (${JSON.stringify(r)})`,
        r.ok && r.other === 'not_member_bound_pool' && r.nonMember === 'not_a_member' && r.held === 'store_unread' && r.mirrorKept);
      const ESRC = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      const ME = mc('mark-route-engine', path.resolve('.'));
      const eRed = (tag, from, to) => ME.load('src/server/usage-pool-engine.js', an(ESRC, from, to, tag), tag);
      const rH = markRun(eRed('no-harness-check', "    if (!memberBoundPool(pool) || (pool.backend || 'claude') !== be) return", "    if (false) return"));
      const rM = markRun(eRed('no-member-check', "    if (!(poolMembershipOf(pool.id) || []).includes(acct.id)) return", "    if (false) return"));
      const rF = markRun(eRed('mirror-first', "  try { PM.setMark(be, conv, pool ? pool.id : null, { by: 'person' }); }", "  s._poolMark = pool ? { pool: pool.id } : null; try { PM.setMark(be, conv, pool ? pool.id : null, { by: 'person' }); }"));
      ck(`unit B cure RED (leg 2, the engine): without the harness check another harness's pool is not refused by that name (${rH.other}); without the membership check a pool that does not list the account is taken (${rM.nonMember}); a mirror written before the home changes the live row though the home refused (${rF.mirrorKept ? 'kept' : 'changed'})`,
        rH.other !== 'not_member_bound_pool' && rM.nonMember !== 'not_a_member' && !rF.mirrorKept);
    }
    SESS._noteSweptRows([]);
    homes(path.join(scr, 'marks-end'));
    endWorld(sw0); endWorld(sw2);
  }
  // ── B-4373 STEP 2's LAST PIECE (主开发 r13912 / r13915 / r13916): THE MOVE AT A LIMIT ON A MEMBER-BOUND POOL ────────────────────
  // At a turn's end a member-bound pool's conversation that met its wall gets ONE decision over the readings already held (decideBoundMove):
  // by default a card (one a conversation; Allow once / Always for this pool / Deny — a Deny holds until the limit lifts), under the pool's
  // boundMove 'allow' the POOL's own move (the spend guard's hourly limit asked first, 'pool-restart'; then the existing mover, as the pool;
  // the page that has it open starts it there — road (a): nothing sent). Each law with its red (an engine copy).
  {
    console.log('— B-4373 step 2: the move at a limit on a member-bound pool (+ round 313, 主开发 r13962: R1–R11)');
    const { mutantCopies: mcB } = await import('./mutant-copy.mjs');
    const { anchored: anB } = await import('./scratch.mjs');
    const CM = require(path.resolve('src/server/conversation-move.js'));
    const realShared = CM.shared;
    const quietB = async (f) => { const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { }; try { return await f(); } finally { console.log = o; console.warn = ww; } };
    const TITLE = (pool, from, to) => `A conversation of Pool "${pool}" reached its limit on ${from}. Move it to ${to}?`;
    const LINE = (to, from) => `Moved to ${to} after reaching its limit on ${from}. It is ready there; nothing was sent.`;
    // the For-you stub: what is filed and settled, the listeners asked of it, the items it holds open (R2: an orphan of a past process)
    const mkTodos = () => ({ added: [], statuses: [], listeners: [], open: [], add(k, o) { this.added.push({ k, o }); return { id: 'it' + this.added.length }; }, setStatus(id, st, by) { this.statuses.push({ id, st, by }); }, openItems() { return this.open; }, onStatus(fn) { this.listeners.push(fn); } });
    // a member-bound world: Work (G 70 % used) and Home (G 20 % used) signed in, Spare not read; a conversation on Work, its pool marked
    const boundWorld = (E = null, AM = AccountManager) => {
      const todos = mkTodos();
      const wb = mbWorld(AM, E, todos);
      const [bWk, bHm, bSp] = wb.ids;
      fsx.writeFileSync(path.join(wb.dataDir, 'mbx-subs', bSp, SIGN), '1');   // Spare signed in too: a member the pool may offer (mbWorld signs Work and Home only — healthyPoolMembers skips a member signed out)
      wb.reading(bWk, [rlim(G, [['7d', 70, rwk]])]);
      wb.reading(bHm, [rlim(G, [['7d', 20, rwk]])]);
      const PB = quietly(() => wb.am.createPool({ name: 'Team', backend: MBID })).id;
      let n = 0;
      const conv = (over = {}) => {   // a live conversation of the pool, on Work, idle; its page open (a fake page that keeps what it is sent)
        n++;
        const page = { readyState: 1, sent: [], send(m) { this.sent.push(JSON.parse(m)); } };
        const s = { _webuiId: `sb-${n}`, backend: MBID, backendSessionId: `1111111${n}-2222-3333-4444-555555555555`, _accountId: bWk, _poolMark: { pool: PB }, name: `Bound ${n}`, _isStreaming: false, clients: new Map([[page, true]]), ...over };
        wb.sessions.set(s._webuiId, s);
        return { s, page };
      };
      const wall = { limitId: G, resetsAtMs: Date.now() + 3600e3 };
      return { wb, todos, PB, bWk, bHm, bSp, conv, wall };
    };
    // the turn's end as noteTurnEnd asks it: the wall noted while the turn streams, decided at its end. R9 (r13962): the decision hands back
    // its move's PROMISE (`done`) — a leg awaits that, never a turn of the loop
    const atEnd = (W, s, wall) => quietly(() => { s._isStreaming = true; W.wb.eng.noteBoundWall(s, wall); s._isStreaming = false; return W.wb.eng.boundAtTurnEnd(s); });
    const settle = async (d) => { if (d && d.done) await quietB(() => d.done); };
    // the mover and the spend guard, as each leg names them (restored after). R9: the guard's stand-in COUNTS each of its three verbs
    const moves = [];
    const fakeMover = (answer = null) => { CM.shared = () => ({ move: async (o) => { moves.push(o); return answer || { ok: true, code: 'moved', live: true, restartOn: o.to, from: 'w', to: o.to }; } }); };
    const guardOf = (eng, verdict) => { const SG = eng.spendGuard, was = { authorize: SG.authorize, note: SG.note, release: SG.release }, asked = [], noted = [], released = [];
      SG.authorize = (o) => { asked.push(o); return verdict; }; SG.note = (o) => { noted.push(o); }; SG.release = (o) => { released.push(o); };
      return { asked, noted, released, restore: () => Object.assign(SG, was) }; };
    // the account routes, mounted whole over a world (the route's own handlers, the REAL person verdict)
    const AURm = require(path.resolve('src/server/account-usage-routes.js'));
    const PERSON = { 'sec-fetch-site': 'same-origin' }, AGENT = { authorization: 'Bearer vsst_planted', 'sec-fetch-site': 'same-origin' };
    const mountR = (W, bc = []) => {
      const handlers = new Map();
      const app = { get: (p, h) => handlers.set('GET ' + p, h), post: (p, h) => handlers.set('POST ' + p, h), put: (p, h) => handlers.set('PUT ' + p, h), delete: (p, h) => handlers.set('DELETE ' + p, h), patch: (p, h) => handlers.set('PATCH ' + p, h), use: () => { }, locals: {} };
      const root = fsx.mkdtempSync(path.join(scr, 'mbr-')); fsx.mkdirSync(path.join(root, 'data'), { recursive: true });
      quietly(() => AURm.create({ app, rootDir: root, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/dev/null', activeSessions: W.wb.sessions, auth: { enabled: false }, engine: W.wb.eng,
        serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'true', getAccounts: () => W.wb.am, getHosts: () => null, getMounts: () => null,
        getTelemetry: () => ({ ingestRemote: () => 0, centralSummary: () => ({}) }), getUsageHistory: () => null, getLoginExpiryWatch: () => ({ sweep: () => ({ resolved: [] }) }), broadcastAll: (m) => bc.push(m) }));
      return async (key, params, body, headers) => { const h = handlers.get(key); if (!h) return { missing: key }; let out = null, code = 200; const res = { json: (o) => { out = o; return res; }, status: (c) => { code = c; return res; } }; await quietB(() => h({ params, body, headers, socket: {} }, res)); return { code, body: out }; };
    };
    const rowOf = (W) => (W.wb.am.list().accounts || []).find((a) => a.id === W.PB) || {};
    const opened = (W) => (rowOf(W).boundMove === 'allow' ? 'allow' : 'ask');   // the dialog opens on the row (manage-agents: fresh.boundMove)
    try {
      const B = boundWorld();
      // (1) THE CARD BY DEFAULT — at a wall the stream named after the turn's end (decided at once)
      const c1 = B.conv();
      quietly(() => B.wb.eng.noteBoundWall(c1.s, B.wall));
      const it1 = B.todos.added[0], a1 = it1 && it1.o && it1.o.action;
      ck('step 2 (1) a wall on a member-bound pool files ONE card «Move it to …?» — to the member with the most room (Home), words from the hub\'s own facts',
        B.todos.added.length === 1 && !!a1 && a1.type === 'pool-bound-move' && a1.poolId === B.PB && it1.o.text === TITLE('Team', 'Work', 'Home') && it1.o.i18n.text.key === 'A conversation of Pool "{pool}" reached its limit on {from}. Move it to {to}?', JSON.stringify(it1 && it1.o.text));
      ck('step 2 (1) the card\'s three sentences say the move, both ends of the Auto-continue switch and «nothing is sent until you type» — never «starts again» (r13916, r15169 (b), byte for byte)',
        !!it1 && it1.o.detail === 'Allow once moves it to Home now. With Auto-continue on, it goes on there by itself; otherwise nothing is sent until you type. Always lets this pool move a conversation by itself when it reaches a limit, each move counted in the pool\'s hourly limit. Deny keeps it on Work, and you are not asked again about it until its limit lifts.' && !/start(s)? again|continu/i.test(it1.o.detail.replace('Auto-continue', '')), it1 && it1.o.detail);
      // (2) ONE CARD A CONVERSATION
      quietly(() => B.wb.eng.noteBoundWall(c1.s, B.wall));
      ck('step 2 (2) a second wall of the same conversation while its card stands files nothing more', B.todos.added.length === 1);
      // (3) DENY
      fakeMover(); moves.length = 0;
      const d3 = quietly(() => B.wb.eng.answerBoundMoveAsk(a1.askId, { answer: 'deny' }));
      quietly(() => B.wb.eng.noteBoundWall(c1.s, B.wall));
      ck('bound card: Deny ⇒ nothing moves — the card settled «denied», and a new wall before the limit lifts asks nothing',
        !!d3 && d3.ok && d3.state === 'denied' && moves.length === 0 && B.todos.added.length === 1 && B.todos.statuses.some((x) => x.by === 'denied') && ((B.wb.eng._boundQuiet.get(`${MBID}:${c1.s.backendSessionId}`) || {}).until || 0) > Date.now());
      // the limit lifted (its Deny's hold over): the next wall asks again
      B.wb.eng._boundQuiet.clear();
      quietly(() => B.wb.eng.noteBoundWall(c1.s, B.wall));
      const a2 = B.todos.added[1] && B.todos.added[1].o.action;
      ck('step 2 (3) once its limit lifted, the next wall asks again (a new card)', B.todos.added.length === 2 && !!a2 && a2.askId !== a1.askId);
      // (4) ALLOW ONCE — the person's own move (the route makes it, as the press; the answer names what to move)
      const r4 = quietly(() => B.wb.eng.answerBoundMoveAsk(a2.askId, { answer: 'once' }));
      const landed = quietly(() => B.wb.eng.boundMoveAnswered(r4, { ok: true, code: 'moved', live: true, restartOn: B.bHm }));
      const ckey = String(c1.s.backendSessionId);
      ck('bound card: Allow once ⇒ a person moves it — the answer names the conversation, the member it offered (Home) and its page; once landed the card settles «moved»',
        !!r4 && r4.ok && r4.state === 'move' && r4.to === B.bHm && r4.from === B.bWk && r4.conv === ckey && r4.sid === c1.s._webuiId && r4.toName === 'Home' && r4.fromAccountName === 'Work' && landed === true && B.todos.statuses.some((x) => x.by === 'moved'), JSON.stringify(r4));
      const owed = B.wb.eng._boundLinesOwed.get(ckey), left = B.wb.eng._boundLeft.get(`${MBID}:${ckey}`) || [];
      ck('step 2 (4) the line it owes the restarted conversation says it is moved and READY, nothing sent (its template beside it); Work is remembered as left until its reset',
        !!owed && owed.text === LINE('Home', 'Work') && owed.i18n && owed.i18n.key === 'Moved to {to} after reaching its limit on {from}. It is ready there; nothing was sent.' && left.some((x) => x.account === B.bWk && x.until > Math.floor(Date.now() / 1000)), JSON.stringify(owed));
      // R11 (r13962): NO CLOCK — two hours later the line still waits for the conversation's next start (never to the process the move ended)
      owed.at -= 2 * 3600e3;
      B.wb.eng.feedOwedLine(c1.s);   // the process the move ended: not fed to it
      const keptForRestart = B.wb.eng._boundLinesOwed.has(ckey);
      B.wb.eng.feedOwedLine({ _webuiId: 'sb-restarted', backendSessionId: ckey });
      ck('step 2 (4) the line is fed ONCE, to the restarted conversation (never to the process the move ended) — R11: two hours after the move too (no clock)', keptForRestart && !B.wb.eng._boundLinesOwed.has(ckey));
      // R4 (r13962): the session a person's move took decides nothing at a later wall
      const n4 = B.todos.added.length;
      quietly(() => B.wb.eng.noteBoundWall(c1.s, B.wall));
      ck('step 2 R4 (r13962) a wall noted later on the session a person\'s move took decides nothing', B.todos.added.length === n4);
      // R4: a wall whose stated reset has passed is dropped
      const c4r = B.conv();
      quietly(() => B.wb.eng.noteBoundWall(c4r.s, { limitId: G, resetsAtMs: Date.now() - 60e3 }));
      ck('step 2 R4 (r13962) a wall whose stated reset has already passed is dropped (nothing asked)', B.todos.added.length === n4);
      // R11: a landing is recorded by the MOVE's own facts — a Deny that closed its card while the person's move was in flight leaves both
      const cL = B.conv();
      quietly(() => B.wb.eng.noteBoundWall(cL.s, B.wall));
      const aL = B.todos.added[B.todos.added.length - 1].o.action;
      const rL = quietly(() => B.wb.eng.answerBoundMoveAsk(aL.askId, { answer: 'once' }));
      quietly(() => B.wb.eng.answerBoundMoveAsk(aL.askId, { answer: 'deny' }));   // another page's Deny while the move runs
      quietly(() => B.wb.eng.boundMoveAnswered(rL, { ok: true, code: 'moved', live: true, restartOn: B.bHm }));
      const lkey = String(cL.s.backendSessionId);
      ck('step 2 R11 (r13962) a landing is recorded by the move\'s own facts: a Deny that closed the card while the move was in flight still leaves the account it left and the line',
        B.wb.eng._boundLinesOwed.has(lkey) && (B.wb.eng._boundLeft.get(`${MBID}:${lkey}`) || []).some((x) => x.account === B.bWk));
      // (5) ALWAYS FOR THIS POOL / THE SETTING 'allow' — the pool's own move: the guard first, then the mover as the pool, then ONE page
      quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'allow' }));
      fakeMover(); moves.length = 0;
      const G5 = guardOf(B.wb.eng, { ok: true, hold: 'h5' });
      const before5 = B.todos.added.length;
      const other = { readyState: 1, sent: [], send(m) { this.sent.push(JSON.parse(m)); } };   // R10: another page
      B.wb.wss.clients.add(other);
      const c5 = B.conv();
      const d5 = atEnd(B, c5.s, B.wall);
      await settle(d5);
      G5.restore();
      const homeKey = G5.asked[0] && G5.asked[0].identity && G5.asked[0].identity.key;
      const m5 = moves[0], p5 = c5.page.sent[0];
      ck('step 2 (5) under «Move without asking» the POOL moves it: the spend guard asked FIRST for «pool-restart» on the account it lands on (Home), counted after; the mover as the pool, to Home; no card',
        !!d5 && d5.by === 'pool' && d5.basis === 'read' && G5.asked.length === 1 && G5.asked[0].reason === 'pool-restart' && G5.asked[0].identity && G5.asked[0].identity.name === 'Home' && G5.noted.length === 1 && G5.noted[0].reason === 'pool-restart' && G5.released.length === 0
        && !!m5 && m5.by && m5.by.kind === 'pool' && m5.to === B.bHm && m5.id === c5.s.backendSessionId && B.todos.added.length === before5, JSON.stringify({ asked: G5.asked.length, noted: G5.noted.length, released: G5.released.length, m5 }));
      ck('step 2 (5) …and the page that has it open is told to start it there (road (a): a resume on Home, nothing sent)',
        !!p5 && p5.type === 'pool-bound-moved' && p5.moved === true && p5.restartOn === B.bHm && p5.backendSessionId === c5.s.backendSessionId && p5.webuiId === c5.s._webuiId, JSON.stringify(p5));
      ck('step 2 R10 (r13962) the pool\'s own move tells EVERY page the conversation\'s new account (conversation-moved, as the person\'s route does)',
        other.sent.some((m) => m.type === 'conversation-moved' && m.id === String(c5.s.backendSessionId).toLowerCase() && m.to === B.bHm), JSON.stringify(other.sent));
      const n5 = B.todos.added.length; moves.length = 0;
      const d5b = atEnd(B, c5.s, B.wall);
      ck('step 2 R4 (r13962) a wall noted later on the session the pool\'s move took decides nothing (no card, no move)', d5b === null && B.todos.added.length === n5 && moves.length === 0);
      // (6) the guard refuses ⇒ nothing moves; the card asks instead
      moves.length = 0;
      const G6 = guardOf(B.wb.eng, { ok: false, why: 'hour-cap' });
      const before6 = B.todos.added.length;
      const c6 = B.conv();
      await settle(atEnd(B, c6.s, B.wall));
      G6.restore();
      ck('step 2 (6) the hourly limit refuses the pool\'s own move ⇒ nothing moves, the owner is asked instead (one card)', moves.length === 0 && B.todos.added.length === before6 + 1 && c6.page.sent.length === 0 && G6.released.length === 0);
      // R9 (r13962): each failure road of the pool's own move RELEASES its hold once, never notes it; the owner is asked instead
      for (const [road, setMover] of [
        ['the mover absent', () => { CM.shared = () => null; }],
        ['the mover thrown', () => { CM.shared = () => ({ move: async () => { throw new Error('planted'); } }); }],
        ['the mover refused', () => { CM.shared = () => ({ move: async () => ({ ok: false, code: 'refused-planted', live: false, parts: [] }) }); }],
      ]) {
        setMover();
        const GF = guardOf(B.wb.eng, { ok: true, hold: 'hf' });
        const cf = B.conv(), nf = B.todos.added.length;
        await settle(atEnd(B, cf.s, B.wall));
        GF.restore();
        ck(`step 2 R9 (r13962) ${road}: the guard's hold is RELEASED once and never noted; the owner is asked instead (one card)`, GF.asked.length === 1 && GF.released.length === 1 && GF.noted.length === 0 && B.todos.added.length === nf + 1, JSON.stringify({ a: GF.asked.length, r: GF.released.length, n: GF.noted.length }));
      }
      // R3 (r13962): a move that ENDED the CLI and was TAKEN BACK — its page starts it again where it stays, with the mover's own words
      CM.shared = () => ({ move: async () => ({ ok: false, code: 'member-running', live: true, restartOn: B.bWk, from: B.bWk, to: B.bWk, row: 'back', parts: [{ key: 'planted words', params: {} }] }) });
      const G3 = guardOf(B.wb.eng, { ok: true, hold: 'h3' });
      const c3 = B.conv();
      await settle(atEnd(B, c3.s, B.wall));
      G3.restore();
      const p3 = c3.page.sent.find((m) => m && m.type === 'pool-bound-moved');
      ck('step 2 R3 (r13962) a move that ENDED the CLI and was taken back: its page is told to start it again where it STAYS (Work), with the mover\'s own words — never left stopped; the hold released, never counted',
        !!p3 && p3.moved === false && p3.restartOn === B.bWk && Array.isArray(p3.parts) && p3.parts.length === 1 && G3.released.length === 1 && G3.noted.length === 0, JSON.stringify(p3));
      // R8 (r13962): THE HOLD AND A LONG MOVE — the REAL guard: a mover that outlasts the hold's three minutes
      {
        let free = null; const gate = new Promise((r) => { free = r; });
        CM.shared = () => ({ move: async (o) => { await gate; return { ok: true, code: 'moved', live: true, restartOn: o.to, from: B.bWk, to: o.to }; } });
        const SG = B.wb.eng.spendGuard;
        const hourOf = (key) => { const v = SG.authorize({ reason: 'pool-restart', session: null, identity: { key, name: 'x' }, hold: false }); return v && v.counts ? v.counts.hour : -1; };
        const h0 = hourOf(homeKey), e0 = SG.snapshot().holdsExpired;
        const c8 = B.conv();
        const d8 = atEnd(B, c8.s, B.wall);
        quietly(() => SG.authorize({ reason: 'pool-restart', session: null, identity: { key: 'r8-other', name: 'x' }, hold: false, now: Date.now() + 4 * 60e3 }));   // four minutes on: the guard's sweep runs
        const e1 = SG.snapshot().holdsExpired;
        free(); await settle(d8);
        const h1 = hourOf(homeKey);
        ck('step 2 R8 (r13962) THE HOLD AND A LONG MOVE: a move that outlasts the hold\'s three minutes keeps its hold (the guard\'s keeper renews it: nothing expired, nothing «never said»), and is counted EXACTLY ONCE when it lands',
          !!homeKey && !!d8 && d8.by === 'pool' && e1 === e0 && h1 === h0 + 1, JSON.stringify({ homeKey, e0, e1, h0, h1 }));
      }
      // R7 (r13962): NOT READ IS NEVER ROOM, SILENTLY — Home at its limit, Spare not read: under «allow» the card offers Spare, said so
      B.wb.reading(B.bHm, [rlim(G, [['7d', 100, rwk]])]);
      fakeMover(); moves.length = 0;
      const G7 = guardOf(B.wb.eng, { ok: true, hold: 'h7' });
      const c7r = B.conv(), n7 = B.todos.added.length;
      const d7r = atEnd(B, c7r.s, B.wall);
      await settle(d7r);
      G7.restore();
      const it7 = B.todos.added[n7];
      ck('step 2 R7 (r13962) under «Move without asking» the pool moves only to a member whose HELD reading shows room: Spare (no reading) is offered by the CARD alone, and the card says in one clause that its usage has not been read yet',
        !!d7r && d7r.by === 'ask' && d7r.basis === 'unread' && moves.length === 0 && G7.asked.length === 0 && !!it7 && it7.o.text === TITLE('Team', 'Work', 'Spare') && it7.o.detail.startsWith('Spare\'s usage has not been read yet. Allow once moves it to Spare now.') && it7.o.i18n.detail[0].key === '{to}\'s usage has not been read yet.', JSON.stringify({ d7r, detail: it7 && it7.o.detail }));
      // R7 (r13970): …but on a reading whose stated reset has PASSED (lifted-unread: the vendor's own word for when it lifts) the pool may
      // move it by itself, through the guard, its basis said
      B.wb.reading(B.bSp, [rlim(G, [['7d', 100, RUN - 60]])]);
      fakeMover(); moves.length = 0;
      const G7b = guardOf(B.wb.eng, { ok: true, hold: 'h7b' });
      const c7l = B.conv();
      const d7l = atEnd(B, c7l.s, B.wall);
      await settle(d7l);
      G7b.restore();
      ck('step 2 R7 (r13970) …but on a reading whose stated reset has PASSED (lifted-unread) the pool moves it by itself, through the guard, its basis said',
        !!d7l && d7l.by === 'pool' && d7l.basis === 'lifted-unread' && moves.length === 1 && moves[0].to === B.bSp && G7b.asked.length === 1 && G7b.noted.length === 1, JSON.stringify(d7l));
      B.wb.reading(B.bSp, [rlim(G, [['7d', 90, rwk]])]);   // Spare read again, with less room than Home (the legs below name Home first)
      // R6 (r13960 (2), r13962): ALLOW ONCE JUDGES AGAIN AT THE PRESS
      quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'ask' }));
      B.wb.reading(B.bHm, [rlim(G, [['7d', 20, rwk]])]);
      const c6r = B.conv();
      quietly(() => B.wb.eng.noteBoundWall(c6r.s, B.wall));
      const q6 = B.todos.added[B.todos.added.length - 1].o.action;
      B.wb.reading(B.bHm, [rlim(G, [['7d', 100, rwk]])]);   // Home met its limit before the press
      fakeMover(); moves.length = 0;
      const n6 = B.todos.added.length;
      const r6 = quietly(() => B.wb.eng.answerBoundMoveAsk(q6.askId, { answer: 'once' }));
      const it6 = B.todos.added[n6];
      ck('step 2 R6 (r13962) ALLOW ONCE JUDGES AGAIN AT THE PRESS: the named account (Home) has no room by the readings held ⇒ nothing moved, said by name; its card closed; a NEW card names the member with room (Spare)',
        !!r6 && r6.ok === false && r6.state === 'not-moved' && r6.code === 'no_room' && r6.parts[0].key === '{to} has no room left for it now, so nothing moved.' && r6.parts[0].params.to === 'Home' && r6.next === 'Spare' && !!r6.parts[1] && r6.parts[1].key === 'A new card names {next}.'
        && moves.length === 0 && B.todos.statuses.some((x) => x.by === 'no-room') && !!it6 && it6.o.text === TITLE('Team', 'Work', 'Spare'), JSON.stringify(r6));
      const q6b = it6 && it6.o.action;
      quietly(() => B.wb.am.updatePool(B.PB, { members: [B.bWk, B.bHm] }));
      const r6b = q6b ? quietly(() => B.wb.eng.answerBoundMoveAsk(q6b.askId, { answer: 'once' })) : null;
      ck('step 2 R6 …and an account the pool no longer lists ⇒ nothing moved, said by name (no other member with room: no new card)',
        !!r6b && r6b.code === 'not_member' && r6b.parts[0].key === '{to} is no longer an account of this pool, so nothing moved.' && r6b.next === null && moves.length === 0, JSON.stringify(r6b));
      quietly(() => B.wb.am.updatePool(B.PB, { members: [B.bWk, B.bHm, B.bSp] }));
      // r13970 (a) + r13971 (2): ALWAYS pressed when its named account has no room — the setting written, then the POOL's own rule decides at
      // once; the press's reply WAITS for that move and says what HAPPENED (each outcome a leg)
      const fullPress = (guard, mover, todosFail = false) => {   // a card naming Home; Home full by the press; Spare (30 %) the pool's own target
        quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'ask' }));
        B.wb.reading(B.bHm, [rlim(G, [['7d', 20, rwk]])]); B.wb.reading(B.bSp, [rlim(G, [['7d', 30, rwk]])]);
        const cX = B.conv();
        quietly(() => B.wb.eng.noteBoundWall(cX.s, B.wall));
        const qX = B.todos.added[B.todos.added.length - 1].o.action;
        B.wb.reading(B.bHm, [rlim(G, [['7d', 100, rwk]])]);   // Home met its limit before the press
        mover(); moves.length = 0;
        const GX = guardOf(B.wb.eng, guard);
        const nX = B.todos.added.length, add0 = B.todos.add;
        if (todosFail) B.todos.add = () => { throw new Error('planted: the For-you store refuses'); };
        const a0 = quietly(() => B.wb.eng.answerBoundMoveAsk(qX.askId, { answer: 'always' }));
        return { cX, a0, GX, nX, add0 };
      };
      const finish = async (x) => { const fin = x.a0 && x.a0.done ? await quietB(() => x.a0.done) : x.a0; x.GX.restore(); B.todos.add = x.add0; return fin; };
      {
        const x = fullPress({ ok: true, hold: 'hA' }, () => fakeMover());
        const pending = !!x.a0 && x.a0.state === 'pool-moving' && !('parts' in x.a0);   // no words before the move settled
        const fin = await finish(x);
        ck('step 2 r13970 (a) + r13971 (2) ALWAYS at a full account (Home): the setting written «allow», then the POOL\'s own move — through the guard, counted, to Spare; the reply WAITS for it and says it in the past tense; no second card',
          pending && !!fin && fin.ok === true && fin.state === 'pool-moved' && fin.next === 'Spare' && !!fin.parts[1] && fin.parts[1].key === 'The pool moved it to {next} by itself.' && B.wb.am.get(B.PB).boundMove === 'allow'
          && x.GX.asked.length === 1 && x.GX.noted.length === 1 && moves.length === 1 && moves[0].to === B.bSp && moves[0].by && moves[0].by.kind === 'pool' && B.todos.added.length === x.nX, JSON.stringify({ a0: x.a0, fin }));
      }
      {
        const x = fullPress({ ok: false, why: 'hour-cap' }, () => fakeMover());
        const fin = await finish(x);
        ck('step 2 r13971 (2) …the guard REFUSES the pool\'s move: the reply says the card\'s own sentence («A new card names Spare.»), the card is filed, nothing moved',
          !!fin && fin.ok === false && fin.state === 'not-moved' && fin.next === 'Spare' && !!fin.parts[1] && fin.parts[1].key === 'A new card names {next}.' && moves.length === 0 && B.todos.added.length === x.nX + 1, JSON.stringify(fin));
      }
      {
        const x = fullPress({ ok: true, hold: 'hM' }, () => { CM.shared = () => ({ move: async (o) => { moves.push(o); return { ok: false, code: 'refused-planted', live: false, parts: [] }; } }); });
        const fin = await finish(x);
        ck('step 2 r13971 (2) …the MOVER refuses: the reply says the card\'s own sentence, the card is filed, the hold released',
          !!fin && fin.ok === false && fin.state === 'not-moved' && fin.next === 'Spare' && fin.parts[1].key === 'A new card names {next}.' && moves.length === 1 && x.GX.released.length === 1 && x.GX.noted.length === 0, JSON.stringify(fin));
      }
      {
        const x = fullPress({ ok: false, why: 'hour-cap' }, () => fakeMover(), true);
        const fin = await finish(x);
        ck('step 2 r13971 (2) …the guard refuses AND no card can be filed: the reply says only that nothing moved (no promise, no card named)',
          !!fin && fin.ok === false && fin.state === 'not-moved' && fin.next === null && fin.parts.length === 1 && fin.parts[0].key === '{to} has no room left for it now, so nothing moved.' && moves.length === 0, JSON.stringify(fin));
      }
      quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'ask' }));
      // r13972 S3: A SECOND PRESS WHILE THE FIRST MOVE IS IN FLIGHT — refused by name before any second call of the mover, the first's marks kept
      {
        B.wb.reading(B.bHm, [rlim(G, [['7d', 20, rwk]])]);
        const cS = B.conv();
        quietly(() => B.wb.eng.noteBoundWall(cS.s, B.wall));
        const qS = B.todos.added[B.todos.added.length - 1].o.action;
        const first = quietly(() => B.wb.eng.answerBoundMoveAsk(qS.askId, { answer: 'once' }));
        const second = quietly(() => B.wb.eng.answerBoundMoveAsk(qS.askId, { answer: 'once' }));
        const nS = B.todos.added.length;
        B.wb.eng._boundAsks.clear();
        quietly(() => B.wb.eng.noteBoundWall(cS.s, B.wall));   // the first move's mark still holds: this wall decides nothing
        ck('step 2 r13972 S3 a second press while the first move is in flight is refused BY NAME («A move of it is already in progress.»), never a second move; the first move\'s mark kept (a wall meanwhile decides nothing)',
          !!first && first.state === 'move' && !!second && second.ok === false && second.code === 'move_in_progress' && second.parts[0].key === 'A move of it is already in progress.' && B.todos.added.length === nS, JSON.stringify(second));
        quietly(() => B.wb.eng.boundMoveAnswered(first, { ok: true, code: 'moved', live: true, restartOn: B.bHm }));
      }
      // r13972 S1 (A MUST): A TRUE WALL IS NEVER DROPPED — a mover's refusal BEFORE the CLI's end (live, no account to restart on) leaves the
      // session running under the same id: its next true wall decides again, on both roads
      {
        quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'allow' }));
        B.wb.reading(B.bHm, [rlim(G, [['7d', 20, rwk]])]);
        CM.shared = () => ({ move: async (o) => { moves.push(o); return { ok: false, code: 'target-changed', live: true, restartOn: null, parts: [] }; } });
        const G1 = guardOf(B.wb.eng, { ok: true, hold: 'h1' });
        const c1p = B.conv();
        await settle(atEnd(B, c1p.s, B.wall));
        B.wb.eng._boundAsks.clear();   // the card the refusal filed, answered elsewhere
        const again = atEnd(B, c1p.s, B.wall);
        await settle(again);
        G1.restore();
        ck('step 2 r13972 S1 (the pool\'s road) a mover refusal before the CLI\'s end (live, no account to restart on): the session\'s next TRUE wall decides again', !!again, JSON.stringify(again));
        quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'ask' }));
        const c1h = B.conv();
        quietly(() => B.wb.eng.noteBoundWall(c1h.s, B.wall));
        const q1h = B.todos.added[B.todos.added.length - 1].o.action;
        const a1h = quietly(() => B.wb.eng.answerBoundMoveAsk(q1h.askId, { answer: 'once' }));
        quietly(() => B.wb.eng.boundMoveAnswered(a1h, { ok: false, code: 'target-changed', live: true, restartOn: null, parts: [] }));
        B.wb.eng._boundAsks.clear();
        const n1h = B.todos.added.length;
        quietly(() => B.wb.eng.noteBoundWall(c1h.s, B.wall));
        ck('step 2 r13972 S1 (the person\'s road) the same refusal on a person\'s move: the next true wall files its card', B.todos.added.length === n1h + 1);
      }
      // (7) no other member with room ⇒ nothing asked, nothing moved; a conversation with no pool mark ⇒ nothing
      B.wb.reading(B.bHm, [rlim(G, [['7d', 100, rwk]])]); B.wb.reading(B.bSp, [rlim(G, [['7d', 100, rwk]])]);   // every other member at its limit (Spare's reading too: the fixture's harness states no login lifetime, so it is a candidate)
      const before7 = B.todos.added.length;
      const c7 = B.conv(), c7b = B.conv({ _poolMark: null });
      quietly(() => { B.wb.eng.noteBoundWall(c7.s, B.wall); B.wb.eng.noteBoundWall(c7b.s, B.wall); });
      ck('step 2 (7) no other member has room ⇒ nothing is asked; a conversation the pool does not mark ⇒ nothing', B.todos.added.length === before7);
      // (8) THE STORE: the setting is a member-bound pool's, refused by name otherwise; a stale dialog refused by name
      let e8a = null, e8b = null;
      try { quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'sometimes' })); } catch (e) { e8a = e; }
      try { quietly(() => B.wb.am.updatePool(B.PB, { boundMove: 'allow', boundMoveOpened: 'allow' })); } catch (e) { e8b = e; }
      ck('step 2 (8) the store keeps boundMove as chosen; another value is refused by name; a stale dialog\'s edit is refused by name (field boundMove)',
        B.wb.am.get(B.PB).boundMove === 'ask' && !!e8a && /boundMove must be 'ask' or 'allow'/.test(e8a.message) && !!e8b && e8b.code === 'pool_changed_elsewhere' && e8b.field === 'boundMove');
      ck('step 2 (8) the pure mode: anything but «allow» reads as the default, «ask»', APA.boundMoveMode(undefined) === 'ask' && APA.boundMoveMode('allow') === 'allow' && APA.boundMoveMode('x') === 'ask');
      endWorld(B.wb);

      // R2 (r13962): A HUB WHOSE ONLY POOL IS MEMBER-BOUND — an orphan card of a past process closed at the pool's pass; the tray's close a Deny
      const R2w = boundWorld();
      { const rec2 = R2w.wb.am.get(R2w.PB); if (rec2) rec2.auto = false; }   // r13972 S4: the reconcile runs BEFORE the pool's «auto» test — a record without it closes the past card too
      R2w.todos.open.push({ id: 'old-1', status: 'open', action: { type: 'pool-bound-move', askId: 'a-past-process', poolId: R2w.PB } });
      quietly(() => R2w.wb.eng.maybePoolAutoSwitchForPool(R2w.PB));
      const orphanClosed = R2w.todos.statuses.some((x) => x.id === 'old-1' && x.by === 'ask-over');
      const c2r = R2w.conv();
      quietly(() => R2w.wb.eng.noteBoundWall(c2r.s, R2w.wall));
      const it2 = R2w.todos.added[0];
      for (const fn of R2w.todos.listeners) quietly(() => fn({ id: 'it1', action: it2.o.action }, { status: 'done' }));
      const k2 = `${MBID}:${c2r.s.backendSessionId}`;
      ck('step 2 R2 (r13962) + S4 (r13972) on a hub whose only pool is member-bound (its record saying no «auto»): the pool\'s pass closes a card a past process filed; a card closed in the tray is a Deny (no card stands, held until its limit lifts)',
        orphanClosed && R2w.todos.listeners.length >= 1 && !R2w.wb.eng._boundAsks.has(k2) && ((R2w.wb.eng._boundQuiet.get(k2) || {}).until || 0) > Date.now(), JSON.stringify({ orphanClosed, listeners: R2w.todos.listeners.length }));
      endWorld(R2w.wb);

      // R1 + R9 (r13962): THE ROUTES, by real requests over the real person verdict
      {
        const R1w = boundWorld(); const call = mountR(R1w);
        const set1 = await call('PATCH /api/accounts/pool/:id', { id: R1w.PB }, { boundMove: 'allow', boundMoveOpened: opened(R1w) }, PERSON);
        const row1 = rowOf(R1w).boundMove;
        const set2 = await call('PATCH /api/accounts/pool/:id', { id: R1w.PB }, { boundMove: 'ask', boundMoveOpened: opened(R1w) }, PERSON);
        const agent = await call('PATCH /api/accounts/pool/:id', { id: R1w.PB }, { boundMove: 'allow' }, { authorization: 'Bearer ' + ['demo', '-key-', '0001'].join(''), 'sec-fetch-site': 'same-origin' });   // any bearer that is no agent's (an agent's vsst_ is refused earlier, agent_forbidden): the person verdict itself
        ck('step 2 R1 (r13962) THE SETTING REACHES THE PAGE: the member-bound pool\'s list row carries boundMove — a person sets «Move without asking» through the route, the row says so, and the dialog opened on it sets it back',
          set1.code === 200 && row1 === 'allow' && set2.code === 200 && R1w.wb.am.get(R1w.PB).boundMove === 'ask' && rowOf(R1w).boundMove === 'ask', JSON.stringify({ s1: set1.code, row1, s2: set2.code, b2: set2.body && set2.body.code }));
        ck('step 2 R9 (r13962) the PATCH carrying it with an agent\'s bearer, on a MEMBER-BOUND pool, is refused by name (human_only) and changes nothing',
          agent.code === 403 && !!agent.body && agent.body.code === 'human_only' && R1w.wb.am.get(R1w.PB).boundMove === 'ask', JSON.stringify(agent));
        endWorld(R1w.wb);
      }
      {
        const RW = boundWorld(), bc = [], call = mountR(RW, bc);
        const ASK = 'POST /api/accounts/pool-bound/asks/:askId';
        const cR = RW.conv();
        quietly(() => RW.wb.eng.noteBoundWall(cR.s, RW.wall));
        const qR = RW.todos.added[0].o.action;
        fakeMover(); moves.length = 0;
        const ag = await call(ASK, { askId: qR.askId }, { answer: 'once' }, AGENT);
        const unk = await call(ASK, { askId: 'nope' }, { answer: 'once' }, PERSON);
        ck('step 2 R9 (r13962) THE ANSWER ROUTE by real requests: an agent\'s bearer on a member-bound pool\'s card ⇒ 403 human_only, nothing moved, the card stands; an unknown ask ⇒ 404 ask_unknown',
          ag.code === 403 && ag.body.code === 'human_only' && moves.length === 0 && RW.wb.eng._boundAsks.size === 1 && unk.code === 404 && unk.body.code === 'ask_unknown', JSON.stringify({ ag, unk }));
        CM.shared = () => ({ move: async (o) => { moves.push(o); return { ok: false, code: 'member-running', live: false, parts: [{ key: 'planted', params: {} }] }; } });
        const nm = await call(ASK, { askId: qR.askId }, { answer: 'once' }, PERSON);
        ck('step 2 R9 …the mover refused ⇒ 409 not-moved, the mover\'s own words; the card stands for another answer; no page told of a move',
          nm.code === 409 && nm.body.state === 'not-moved' && Array.isArray(nm.body.parts) && nm.body.parts.length === 1 && RW.wb.eng._boundAsks.size === 1 && bc.length === 0, JSON.stringify(nm));
        fakeMover(); moves.length = 0;
        const once = await call(ASK, { askId: qR.askId }, { answer: 'once' }, PERSON);
        ck('step 2 R9 …once ⇒ 200 moved: the mover asked as the PERSON\'s press, every page told (conversation-moved), the reply naming the conversation\'s live id',
          once.code === 200 && once.body.state === 'moved' && moves.length === 1 && moves[0].by && moves[0].by.kind === 'human' && moves[0].by.personPage === true && bc.some((m) => m.type === 'conversation-moved') && once.body.backendSessionId === cR.s.backendSessionId, JSON.stringify(once.body));
        const cA = RW.conv();
        quietly(() => RW.wb.eng.noteBoundWall(cA.s, RW.wall));
        const qA = RW.todos.added[RW.todos.added.length - 1].o.action;
        const al = await call(ASK, { askId: qA.askId }, { answer: 'always' }, PERSON);
        ck('step 2 R9 …always ⇒ the pool\'s setting written «allow», and this one moved', al.code === 200 && RW.wb.am.get(RW.PB).boundMove === 'allow' && moves.length === 2, JSON.stringify(al.body));
        quietly(() => RW.wb.am.updatePool(RW.PB, { boundMove: 'ask' }));
        const cD = RW.conv();
        quietly(() => RW.wb.eng.noteBoundWall(cD.s, RW.wall));
        const qD = RW.todos.added[RW.todos.added.length - 1].o.action;
        const dn = await call(ASK, { askId: qD.askId }, { answer: 'deny' }, PERSON);
        ck('step 2 R9 …deny ⇒ denied, nothing moved', dn.code === 200 && dn.body.state === 'denied' && moves.length === 2, JSON.stringify(dn.body));
        endWorld(RW.wb);
      }

      // ── THE REDS: an engine (or store) copy per law
      const MUb = mcB('bound-move-red', path.resolve('.'));
      const ESRC = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      const redEng = (edits, name) => MUb.load('src/server/usage-pool-engine.js', edits.reduce((t, [a, b]) => anB(t, a, b, name), ESRC), name);
      const ALLOW_IF = "  if (require('../account-pool-auto.js').boundMoveMode(b.a.boundMove) === 'allow') {\n";
      const AUTH = "  try { av = spendGuard.authorize({ reason: 'pool-restart', session, sessionId: sid, sessionName: session.name || null, identity }); } catch { av = { ok: false, why: 'guard-threw' }; }\n";
      const RELEASE = "    try { spendGuard.release({ hold: av.hold }); } catch { }\n    // r13972 S1:";
      const LATE = "  try { return !!msg && liveFactVerdict(session, msg).verdict === 'late'; } catch { return false; }\n";
      const allowWorld = (E) => { const R = boundWorld(E); quietly(() => R.wb.am.updatePool(R.PB, { boundMove: 'allow' })); return R; };
      // red (2): one card a conversation — both guards out ⇒ a second wall files a second card
      {
        const E = redEng([["  if (_boundAsks.has(key)) return null;   // r13915: one card a conversation — a second wall while it stands files nothing more\n", ''],
          ['  if (_boundAsks.has(key)) return _boundAsks.get(key).askId;\n', '']], 'bound-two-cards');
        const R = boundWorld(E), cr = R.conv();
        quietly(() => { R.wb.eng.noteBoundWall(cr.s, R.wall); R.wb.eng.noteBoundWall(cr.s, R.wall); });
        ck('step 2 RED (2) a copy without «one card a conversation»: a second wall files a SECOND card (the leg above can fail)', R.todos.added.length === 2);
        endWorld(R.wb);
      }
      // red (3): the Deny's hold out ⇒ a new wall asks again before the limit lifts
      {
        const E = redEng([["  if (boundQuietHolds(session.backend || 'claude', conv, key, b.from, limitId, now)) return null;\n", '']], 'bound-deny-hold');   // r14602: the Deny's hold is boundQuietHolds now
        const R = boundWorld(E), cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0] && R.todos.added[0].o.action;
        quietly(() => { R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'deny' }); R.wb.eng.noteBoundWall(cr.s, R.wall); });
        ck('step 2 RED (3) a copy whose Deny holds nothing: a new wall asks AGAIN before the limit lifts', R.todos.added.length === 2);
        endWorld(R.wb);
      }
      // B-574d (主开发 r15568 (1)): HELD ONLY FOR THE SPEND LEDGER's OWN WRITE, the pool's move waits for that landing and is judged again —
      // asked once more, never by a timer; while that write FAILS the owner is asked, as at every refusal. The ledger is a real guard whose
      // landing the leg places (scripts/lib/ledger-hold.mjs)
      {
        const sharedWas = CM.shared, movesWas = moves.length;
        const heldMove = async (E, end, meanwhile = null) => {   // meanwhile: what changed while the move waited
          const R = allowWorld(E), H = ledgerHold(fsx.mkdtempSync(path.join(scr, 'lh-'))), SG = R.wb.eng.spendGuard, asked = [], c = R.conv(), m0 = moves.length;
          SG.authorize = (o) => { asked.push(o.reason); return H.guard.authorize(o); }; SG.note = (o) => H.guard.note(o); SG.release = (o) => H.guard.release(o);
          fakeMover(); H.useUp();
          const d = atEnd(R, c.s, R.wall); await settle({ done: new Promise((r) => setTimeout(r, 0)) });
          const before = { asked: asked.length, moves: moves.length - m0, cards: R.todos.added.length };
          if (meanwhile) quietly(() => meanwhile(R));
          quietly(() => end(H)); await settle(d);
          const out = { before, asked: asked.length, moves: moves.length - m0, cards: R.todos.added.length };
          endWorld(R.wb);
          return out;
        };
        const landed = await heldMove(null, (H) => H.land()), failed = await heldMove(null, (H) => H.refuse('ENOSPC'));
        ck('step 2 (5) held only for the spend ledger\'s own write: nothing moves and no card is filed while it waits; the landing asks ONCE more and the pool moves it', landed.before.asked === 1 && landed.before.moves === 0 && landed.before.cards === 0 && landed.asked === 2 && landed.moves === 1 && landed.cards === 0, JSON.stringify(landed));
        ck('step 2 (5) …and while that write FAILS the owner is asked instead (one card), nothing moved, nothing asked again', failed.before.cards === 0 && failed.asked === 1 && failed.moves === 0 && failed.cards === 1, JSON.stringify(failed));
        const noWait = await heldMove(redEng([["const landed = await require('./spend-guard.js').whenLedgerLands(by - Date.now());", 'const landed = false;']], 'bound-no-landing'), (H) => H.land());
        ck('step 2 RED (5) a copy that waits for no landing: a write a few milliseconds away hands the pool\'s own move to the owner', noWait.before.cards === 1 && noWait.moves === 0, JSON.stringify(noWait));
        // (主开发 r16329) the choice itself is made again at the landing: the account it was going to met its own limit while it waited, or the
        // person switched «Move without asking» off
        const full = (R) => R.wb.reading(R.bHm, [rlim(G, [['7d', 100, rwk]])]), off = (R) => R.wb.am.updatePool(R.PB, { boundMove: 'ask' });
        const asksNow = (r) => r.before.asked === 1 && r.before.moves === 0 && r.asked === 1 && r.moves === 0 && r.cards === 1;
        const toFull = await heldMove(null, (H) => H.land(), full), toOff = await heldMove(null, (H) => H.land(), off);
        ck('step 2 (5) …while it waited the account it was going to met its own limit, or «Move without asking» was switched off: the landing decides anew — nothing moves, the owner is asked (one card)', asksNow(toFull) && asksNow(toOff), JSON.stringify({ toFull, toOff }));
        const old = redEng([["      const d = boundDecide(again, session, conv, w, at, { by, notAlso });\n      return d && d.by === 'pool' ? d.done : null;\n", '      return boundMoveByPool(b, session, conv, to, w, now, basis, { by });\n']], 'bound-choice-kept');
        const rFull = await heldMove(old, (H) => H.land(), full), rOff = await heldMove(old, (H) => H.land(), off);
        ck('step 2 RED (5) a copy that keeps the choice made before the wait: it moves to the account that has no room, and against the switch', rFull.moves === 1 && rOff.moves === 1, JSON.stringify({ rFull, rOff }));
        // (主开发 r16628) «ALWAYS» at a card whose account (Home) met its limit before the press, the pool's own move to another one held in its turn: the
        // choice made again at the landing never goes back to the account the press named, and the reply names the account it LANDED on
        const heldPress = async (E, meanwhile) => {
          const R = boundWorld(E), H = ledgerHold(fsx.mkdtempSync(path.join(scr, 'lh-'))), SG = R.wb.eng.spendGuard, asked = [], m0 = moves.length, c = R.conv(), pct = (id, n) => R.wb.reading(id, [rlim(G, [['7d', n, rwk]])]);
          const fourth = quietly(() => R.wb.am.createHomeSubscription(MBID, { name: 'Fourth' }).id); fsx.writeFileSync(path.join(R.wb.dataDir, 'mbx-subs', fourth, SIGN), '1');
          SG.authorize = (o) => { asked.push(o.reason); return H.guard.authorize(o); }; SG.note = (o) => H.guard.note(o); SG.release = (o) => H.guard.release(o);
          pct(R.bSp, 30); pct(fourth, 60);
          quietly(() => R.wb.eng.noteBoundWall(c.s, R.wall)); const q = R.todos.added[0].o.action; pct(R.bHm, 100);
          fakeMover(); H.useUp();
          const a = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'always' })); await settle({ done: new Promise((r) => setTimeout(r, 0)) });
          const before = { state: a && a.state, asked: asked.length, moves: moves.length - m0 };
          meanwhile({ Home: (n) => pct(R.bHm, n), Spare: (n) => pct(R.bSp, n) }); quietly(() => H.land());
          const fin = a && a.done ? await quietB(() => a.done) : null, nameOfId = { [R.bHm]: 'Home', [R.bSp]: 'Spare', [fourth]: 'Fourth' };
          const out = { before, asked: asked.length, to: moves.slice(m0).map((m) => nameOfId[m.to] || '?').join(), state: fin && fin.state, next: fin && fin.next, cards: R.todos.added.length };
          endWorld(R.wb);
          return out;
        };
        const homeBack = (set) => set.Home(5), spareFull = (set) => set.Spare(100);
        const waited = (r) => r.before.state === 'pool-moving' && r.before.asked === 1 && r.before.moves === 0 && r.asked === 2 && r.state === 'pool-moved' && r.cards === 1;
        const pBack = await heldPress(null, homeBack), pFull = await heldPress(null, spareFull);
        ck('step 2 (5) «Always» at a full account, the pool\'s move held for the ledger\'s write: the account the press named reads empty again meanwhile and is still not picked (Spare); Spare fills meanwhile and the move lands on the Fourth — the reply names the account it landed on', waited(pBack) && pBack.to === 'Spare' && pBack.next === 'Spare' && waited(pFull) && pFull.to === 'Fourth' && pFull.next === 'Fourth', JSON.stringify({ pBack, pFull }));
        const xBack = await heldPress(redEng([['...(notAlso ? [{ account: notAlso, until: null }] : [])', '']], 'bound-press-named-again'), homeBack), xFull = await heldPress(redEng([['const moved = r && r.to ? nameOf(r.to) : nm;', 'const moved = nm;']], 'bound-reply-first-choice'), spareFull);
        ck('step 2 RED (5) a copy that forgets the account the press named moves back to it; one that answers with its first choice names an account the conversation is not on', xBack.to === 'Home' && xFull.to === 'Fourth' && xFull.next === 'Spare', JSON.stringify({ xBack, xFull }));
        // a world that ENDED leaves no write behind it: tried after its folder is gone, that write fails and ends the wait of the scene that
        // stands then (seen on a loaded machine: the copy above asked the owner, for no fault of its own)
        const waitBeside = async (over) => {
          const R = allowWorld(null), dir = R.wb.dataDir, SW = require(path.resolve('src/store-writer.js')).storeWriter(), v = { early: null, end: null };
          R.wb.eng.spendGuard.notePress({ reason: 'owner', press: 'made-up' });   // its own guard owes the ledger a write
          over(R.wb);
          const H = ledgerHold(fsx.mkdtempSync(path.join(scr, 'lh-'))); H.useUp();
          const w = require(path.resolve('src/server/spend-guard.js')).whenLedgerLands().then((x) => { v.end = x; });
          await quietB(async () => { SW.flushSync([path.join(dir, 'spend-budget.json')], { waitedBy: 'a leg' }); await settle({ done: new Promise((r) => setTimeout(r, 0)) }); });   // the shared writer's try, placed in the wait
          v.early = v.end; quietly(() => H.land()); await w; endLedgerOf(dir);
          return v;
        };
        const ended = await waitBeside(endWorld), left = await waitBeside((W) => fsx.rmSync(W.root, { recursive: true, force: true }));
        ck('step 2 (5) a world that ended owes the ledger nothing: the next scene\'s wait stands until its own landing', ended.early === null && ended.end === true, JSON.stringify(ended));
        ck('step 2 CONTROL (5) …its folder removed alone: the write it still owed fails and ends that wait', left.early === false && left.end === false, JSON.stringify(left));
        CM.shared = sharedWas; moves.length = movesWas;
      }
      // red (5a): the setting ignored ⇒ under «allow» a card is filed and nothing moves
      {
        const R = allowWorld(redEng([[ALLOW_IF, '  if (false) {\n']], 'bound-mode-ignored'));
        fakeMover(); moves.length = 0;
        const cr = R.conv();
        await settle(atEnd(R, cr.s, R.wall));
        ck('step 2 RED (5a) a copy that ignores the pool\'s setting: under «Move without asking» it still asks and nothing moves', R.todos.added.length === 1 && moves.length === 0);
        endWorld(R.wb);
      }
      // red (5b): the pool's own move without the spend guard ⇒ the guard is never asked (the leg's «asked first» reads it)
      {
        const R = allowWorld(redEng([[AUTH, '  av = { ok: true, hold: null };\n']], 'bound-no-guard'));
        fakeMover(); moves.length = 0;
        const GR = guardOf(R.wb.eng, { ok: true, hold: 'hr' });
        const cr = R.conv();
        await settle(atEnd(R, cr.s, R.wall));
        GR.restore();
        ck('step 2 RED (5b) a copy whose pool move asks no spend guard: it moves with the guard never asked (the hourly limit would count nothing)', moves.length === 1 && GR.asked.length === 0);
        endWorld(R.wb);
      }
      // red R9: the failure road without its release ⇒ the hold is never given back (the counting stand-in reads it)
      {
        const R = allowWorld(redEng([[RELEASE, '    // r13972 S1:']], 'bound-no-release'));
        CM.shared = () => ({ move: async () => ({ ok: false, code: 'refused-planted', live: false, parts: [] }) });
        const GR = guardOf(R.wb.eng, { ok: true, hold: 'hr' });
        const cr = R.conv();
        await settle(atEnd(R, cr.s, R.wall));
        GR.restore();
        ck('step 2 RED R9 a copy whose refused move releases nothing: the hold is never given back (the failure-road legs above can fail)', GR.asked.length === 1 && GR.released.length === 0);
        endWorld(R.wb);
      }
      // red R3: the taken-back move tells no page ⇒ the conversation is left stopped
      {
        const R = allowWorld(redEng([['    if (page) tell(false);\n', '    if (false) tell(false);\n']], 'bound-back-untold'));
        CM.shared = () => ({ move: async () => ({ ok: false, code: 'member-running', live: true, restartOn: R.bWk, from: R.bWk, to: R.bWk, row: 'back', parts: [] }) });
        const GR = guardOf(R.wb.eng, { ok: true, hold: 'hr' });
        const cr = R.conv();
        await settle(atEnd(R, cr.s, R.wall));
        GR.restore();
        ck('step 2 RED R3 a copy that tells no page of a move taken back: its page is never asked to start it again (left stopped)', !cr.page.sent.some((m) => m && m.type === 'pool-bound-moved'));
        endWorld(R.wb);
      }
      // red R10: the pool's own move broadcasts nothing ⇒ another page waits for its poll
      {
        const R = allowWorld(redEng([['  boundBroadcastMoved(backend, conv, r);\n', '']], 'bound-no-broadcast'));
        fakeMover();
        const GR = guardOf(R.wb.eng, { ok: true, hold: 'hr' });
        const pg = { readyState: 1, sent: [], send(m) { this.sent.push(JSON.parse(m)); } };
        R.wb.wss.clients.add(pg);
        const cr = R.conv();
        await settle(atEnd(R, cr.s, R.wall));
        GR.restore();
        ck('step 2 RED R10 a copy whose pool move broadcasts nothing: another page learns nothing of it', !pg.sent.some((m) => m && m.type === 'conversation-moved'));
        endWorld(R.wb);
      }
      // red R7: «shown» forced ⇒ the pool moves by itself to an account no reading shows
      {
        const R = allowWorld(redEng([["  const shown = boundShown(d.basis);\n", '  const shown = true;\n']], 'bound-unread-moves'));
        R.wb.reading(R.bHm, [rlim(G, [['7d', 100, rwk]])]);
        fakeMover(); moves.length = 0;
        const GR = guardOf(R.wb.eng, { ok: true, hold: 'hr' });
        const cr = R.conv();
        await settle(atEnd(R, cr.s, R.wall));
        GR.restore();
        ck('step 2 RED R7 a copy that takes «not read» for room: the pool moves it by itself to Spare, which no reading shows', moves.length === 1 && moves[0].to === R.bSp);
        endWorld(R.wb);
      }
      // red R6: the press judged no more ⇒ the move goes to the account at its limit
      {
        const R = boundWorld(redEng([['  const v = boundRoomAt(q, now);\n', '  const v = { ok: true };\n']], 'bound-press-unjudged'));
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0].o.action;
        R.wb.reading(R.bHm, [rlim(G, [['7d', 100, rwk]])]);
        const rr = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'once' }));
        ck('step 2 RED R6 a copy whose press judges nothing again: it answers «move» to Home, at its limit', !!rr && rr.ok === true && rr.state === 'move' && rr.to === R.bHm);
        endWorld(R.wb);
      }
      // red r13971 (2): a reply that does not wait for the pool's move ⇒ the guard refuses and the reply still says «moved»
      {
        const R = boundWorld(redEng([["          if (r && r.ok) return { ok: true, state: 'pool-moved'", "          if (true) return { ok: true, state: 'pool-moved'"]], 'bound-reply-before-move'));
        R.wb.reading(R.bSp, [rlim(G, [['7d', 30, rwk]])]);
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0].o.action;
        R.wb.reading(R.bHm, [rlim(G, [['7d', 100, rwk]])]);
        fakeMover(); moves.length = 0;
        const GR = guardOf(R.wb.eng, { ok: false, why: 'hour-cap' });
        const a0 = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'always' }));
        const fin = a0 && a0.done ? await quietB(() => a0.done) : a0;
        GR.restore();
        ck('step 2 RED r13971 (2) a copy whose reply does not follow the move\'s outcome: the guard refused, nothing moved, and the reply still says «The pool moved it to Spare by itself.»', !!fin && fin.state === 'pool-moved' && moves.length === 0);
        endWorld(R.wb);
      }
      // red r13972 S3: no in-flight mark ⇒ a second press answers «move» again (a second call of the mover)
      {
        const R = boundWorld(redEng([["  if (q.inFlight) return { ok: false, status: 409, code: 'move_in_progress',", "  if (false) return { ok: false, status: 409, code: 'move_in_progress',"]], 'bound-second-press'));
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0].o.action;
        quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'once' }));
        const second = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'once' }));
        ck('step 2 RED r13972 S3 a copy without the in-flight mark: a second press while the first move runs answers «move» again (a second call of the mover)', !!second && second.state === 'move');
        endWorld(R.wb);
      }
      // red r13972 S1 (both roads): the mark cleared only on a reply that is not live ⇒ a refusal before the CLI's end drops every later true wall
      {
        const R = allowWorld(redEng([['    if (!(r && r.restartOn)) _boundEnded.delete(String(sid));\n', '    if (!(r && r.live === true)) _boundEnded.delete(String(sid));\n']], 'bound-mark-kept-pool'));
        CM.shared = () => ({ move: async () => ({ ok: false, code: 'target-changed', live: true, restartOn: null, parts: [] }) });
        const GR = guardOf(R.wb.eng, { ok: true, hold: 'hr' });
        const cr = R.conv();
        await settle(atEnd(R, cr.s, R.wall));
        R.wb.eng._boundAsks.clear();
        const again = atEnd(R, cr.s, R.wall);
        await settle(again);
        GR.restore();
        ck('step 2 RED r13972 S1 (the pool\'s road) a copy that keeps the mark on a live refusal: the session\'s next true wall decides NOTHING', again === null);
        endWorld(R.wb);
      }
      {
        const R = boundWorld(redEng([['  if (!r || !r.ok) { if (!(r && r.restartOn)) _boundEnded.delete(String(a.sid)); return false; }', '  if (!r || !r.ok) { if (!(r && r.live === true)) _boundEnded.delete(String(a.sid)); return false; }']], 'bound-mark-kept-person'));
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0].o.action;
        const a = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'once' }));
        quietly(() => R.wb.eng.boundMoveAnswered(a, { ok: false, code: 'target-changed', live: true, restartOn: null, parts: [] }));
        R.wb.eng._boundAsks.clear();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        ck('step 2 RED r13972 S1 (the person\'s road) a copy that keeps the mark on a live refusal: the next true wall files no card', R.todos.added.length === 1);
        endWorld(R.wb);
      }
      // red r13972 S4: the member-bound reconcile after the pool's «auto» test ⇒ a pool whose record says no «auto» never closes a past card
      {
        const R = boundWorld(redEng([["    if (a && a.type === 'pooled' && memberBoundPool(a)) { reconcileBoundAsks(); return; }", "    if (a && a.type === 'pooled' && memberBoundPool(a) && a.auto) { reconcileBoundAsks(); return; }"]], 'bound-reconcile-after-auto'));
        const rec = R.wb.am.get(R.PB); if (rec) rec.auto = false;
        R.todos.open.push({ id: 'old-2', status: 'open', action: { type: 'pool-bound-move', askId: 'a-past-process', poolId: R.PB } });
        quietly(() => R.wb.eng.maybePoolAutoSwitchForPool(R.PB));
        ck('step 2 RED r13972 S4 a copy whose bound reconcile waits on the pool\'s «auto»: a pool whose record says no «auto» never closes a past process\'s card', !!rec && rec.auto === false && !R.todos.statuses.some((x) => x.id === 'old-2'));
        endWorld(R.wb);
      }
      // red r13970 (a): «Always» at a press whose account has no room answered by a second card ⇒ the pool does not act
      {
        const R = boundWorld(redEng([["      if (nx && nx.member && answer === 'always' && boundShown(nx.basis)) {\n", '      if (false) {\n']], 'bound-always-carded'));
        R.wb.reading(R.bSp, [rlim(G, [['7d', 30, rwk]])]);
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0].o.action;
        R.wb.reading(R.bHm, [rlim(G, [['7d', 100, rwk]])]);
        fakeMover(); moves.length = 0;
        const rr = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'always' }));
        ck('step 2 RED r13970 (a) a copy that answers «always» at a full account with a second card: the person is asked again and the pool does not act', !!rr && rr.state === 'not-moved' && R.todos.added.length === 2 && moves.length === 0);
        endWorld(R.wb);
      }
      // red R4: a wall whose stated reset has passed, kept ⇒ a card for a limit already lifted
      {
        const R = boundWorld(redEng([['  if (Number.isFinite(resetsAt) && resetsAt > 0 && resetsAt <= now) return;\n', '']], 'bound-past-reset'));
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, { limitId: G, resetsAtMs: Date.now() - 60e3 }));
        ck('step 2 RED R4 a copy that keeps a wall whose reset has passed: it asks about a limit already lifted', R.todos.added.length === 1);
        endWorld(R.wb);
      }
      // R4: a LATE record decides nothing (an engine whose lateness verdict says «late» for every record), its red the lateness line removed
      {
        const R = boundWorld(redEng([[LATE, '  return !!msg;\n']], 'bound-all-late'));
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall, { type: 'notice' }));
        const ok4 = R.todos.added.length === 0 && !cr.s._boundWall;
        endWorld(R.wb);
        const RR = boundWorld(redEng([[LATE, '  return !!msg;\n'], ['  try { if (rec && recordIsLate(session, rec)) return; } catch { }\n', '']], 'bound-late-taken'));
        const cr2 = RR.conv();
        quietly(() => RR.wb.eng.noteBoundWall(cr2.s, RR.wall, { type: 'notice' }));
        ck('step 2 R4 (r13962) a wall carried by a LATE record (a replay at a re-attach, a backlog) decides nothing — as the turn end asks it', ok4);
        ck('step 2 RED R4 a copy that does not ask the record\'s lateness: the replayed wall files a card', RR.todos.added.length === 1);
        endWorld(RR.wb);
      }
      // r13972 S6: the ACP consumer hands the wall's note the record WITH ITS OWN STAMP (the wrapper's ts), as it hands the turn's start and
      // end — the lateness test reads `timestamp`; a bare ACP record has none and is always judged «live, no stamp»
      {
        const ACPX = fsx.readFileSync(path.resolve('src/server/stdout/acp-events.js'), 'utf8');
        const STAMPED = /noteBoundWall\?\.\(session, w\.wall, msg\.timestamp \? msg : \{ \.\.\.msg, timestamp: msg\.ts \}\)/;
        ck('step 2 r13972 S6 the wall\'s note gets the record with its own stamp (as the turn\'s start and end do), so a replayed wall is judged late', STAMPED.test(ACPX));
        ck('step 2 RED r13972 S6 the bare record (no stamp: never judged late) fails that pin', !STAMPED.test(ACPX.replace('msg.timestamp ? msg : { ...msg, timestamp: msg.ts })', 'msg)')));
      }
      // R4: the late branch of noteTurnEnd drops the wall (the line is pinned: a late turn end runs the record-clock machinery a leg cannot fake)
      {
        const LB = /    session\._turnLastError = null; \/\/ lane auto-resume-bulk: …and a backlog's error is not why the session stopped NOW\n    session\._boundWall = null;[^\n]*\n    return;\n/;
        ck('step 2 R4 (r13962) noteTurnEnd\'s LATE branch drops a noted wall before it returns — never decided at a later, unwalled turn end', LB.test(ESRC));
        ck('step 2 RED R4 the late branch without that line fails the pin', !LB.test(ESRC.replace(/\n    session\._boundWall = null; \/\/ B-4373 step 2 R4[^\n]*/, '')));
      }
      // red R11: the owed line on a clock ⇒ two hours later it is gone before the conversation starts again
      {
        const R = boundWorld(redEng([['  if (!owed) return;\n  if (session._webuiId === owed.fromSid) return;', '  if (!owed) return;\n  if (Date.now() - owed.at > 30 * 60e3) { _boundLinesOwed.delete(bsid); return; }\n  if (session._webuiId === owed.fromSid) return;']], 'bound-line-clock'));   // the pair: «if (!owed) return;» alone stands twice
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0].o.action;
        const rr = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'once' }));
        quietly(() => R.wb.eng.boundMoveAnswered(rr, { ok: true, code: 'moved', live: true, restartOn: R.bHm }));
        const k = String(cr.s.backendSessionId);
        R.wb.eng._boundLinesOwed.get(k).at -= 2 * 3600e3;
        R.wb.eng.feedOwedLine(cr.s);
        ck('step 2 RED R11 a copy whose owed line keeps a 30-minute clock: two hours later it is gone before the conversation starts again', !R.wb.eng._boundLinesOwed.has(k));
        endWorld(R.wb);
      }
      // red R11: the landing read off the card ⇒ a Deny meanwhile loses the account it left and the line
      {
        const R = boundWorld(redEng([["  if (!a || a.state !== 'move') return false;\n", "  if (!a || a.state !== 'move' || !_boundAskById.has(String(a.askId))) return false;\n"]], 'bound-landing-by-card'));
        const cr = R.conv();
        quietly(() => R.wb.eng.noteBoundWall(cr.s, R.wall));
        const q = R.todos.added[0].o.action;
        const rr = quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'once' }));
        quietly(() => R.wb.eng.answerBoundMoveAsk(q.askId, { answer: 'deny' }));
        quietly(() => R.wb.eng.boundMoveAnswered(rr, { ok: true, code: 'moved', live: true, restartOn: R.bHm }));
        ck('step 2 RED R11 a copy that records a landing only through its card: a Deny while the move ran loses the line and the account it left', !R.wb.eng._boundLinesOwed.has(String(cr.s.backendSessionId)));
        endWorld(R.wb);
      }
      // red R2: the member-bound pool's pass without the bound reconcile ⇒ the orphan card of a past process stays open
      {
        const R = boundWorld(redEng([["    if (a && a.type === 'pooled' && memberBoundPool(a)) { reconcileBoundAsks(); return; }", "    if (a && a.type === 'pooled' && memberBoundPool(a)) { return; }"]], 'bound-no-reconcile'));
        R.todos.open.push({ id: 'old-1', status: 'open', action: { type: 'pool-bound-move', askId: 'a-past-process', poolId: R.PB } });
        quietly(() => R.wb.eng.maybePoolAutoSwitchForPool(R.PB));
        ck('step 2 RED R2 a copy whose member-bound pass runs no bound reconcile: a past process\'s card is never closed', !R.todos.statuses.some((x) => x.id === 'old-1'));
        endWorld(R.wb);
      }
      // red R8: no keeper ⇒ the long move's hold expires (counted «never said what happened»)
      {
        const R = allowWorld(redEng([['  boundKeeper();\n', '']], 'bound-no-keeper'));
        let free = null; const gate = new Promise((r) => { free = r; });
        CM.shared = () => ({ move: async (o) => { await gate; return { ok: true, code: 'moved', live: true, restartOn: o.to, from: R.bWk, to: o.to }; } });
        const SG = R.wb.eng.spendGuard, e0 = SG.snapshot().holdsExpired;
        const cr = R.conv();
        const d = atEnd(R, cr.s, R.wall);
        quietly(() => SG.authorize({ reason: 'pool-restart', session: null, identity: { key: 'r8-other', name: 'x' }, hold: false, now: Date.now() + 4 * 60e3 }));
        const e1 = SG.snapshot().holdsExpired;
        free(); await settle(d);
        ck('step 2 RED R8 a copy with no keeper: the long move\'s hold EXPIRES mid-move (the guard logs «never said what happened»; the leg above can fail)', e1 === e0 + 1, JSON.stringify({ e0, e1 }));
        endWorld(R.wb);
      }
      // red R1: the member-bound row without boundMove ⇒ the dialog opens on «Ask me first» and cannot set «allow» back
      {
        const ACC = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
        const MUa = mcB('bound-row-red', path.resolve('.'));
        const AMr = MUa.load('src/accounts.js', anB(ACC, "hot: false, boundMove: a.boundMove === 'allow' ? 'allow' : 'ask' };", 'hot: false };', 'the row without boundMove'), 'bound-no-row').AccountManager;
        const R = boundWorld(null, AMr), call = mountR(R);
        await call('PATCH /api/accounts/pool/:id', { id: R.PB }, { boundMove: 'allow', boundMoveOpened: opened(R) }, PERSON);
        const back = await call('PATCH /api/accounts/pool/:id', { id: R.PB }, { boundMove: 'ask', boundMoveOpened: opened(R) }, PERSON);
        ck('step 2 RED R1 a store copy whose row carries no boundMove: the dialog opens on «Ask me first» and its save back is refused as changed elsewhere — «Move without asking» cannot be turned off',
          back.code !== 200 && R.wb.am.get(R.PB).boundMove === 'allow', JSON.stringify({ code: back.code, body: back.body && back.body.code }));
        endWorld(R.wb);
      }
      // B-4373 THE MOVE A HUB STOP CUT (主开发 r14074 (B) / r14145): the pool's own move writes ONE field on its holder row; a hub stop that
      // cut the move leaves it; the hub's start finishes it (usage-pool-engine.js resumeCutMoves) after the mover's recover(). The rows are
      // written through the REAL holder record (a fresh one of this leg), each scene's writes and its start in ONE chain of the loop, the
      // clock PLACED (resumeCutMoves(now))
      {
        const CHm = require(path.resolve('src/server/conversation-holders.js'));
        const R = boundWorld(), E = R.wb.eng;
        const HDIR = fsx.mkdtempSync(path.join(R.wb.root, 'holders-'));   // r14607 (2): the record's folder (a NEW store over its file reads the disk)
        const CH = CHm.configure({ dataDir: HDIR, writer: null });
        const G = guardOf(E, { ok: true, hold: 'h-cut' });
        const T0 = Date.now(), MIN = 60e3, LINE = 'Moved to {to} after reaching its limit on {from}. It is ready there; nothing was sent.', BACK = 'The pool\'s move to {to} was cut, so it stays on {from}.';
        const idOf = (c) => c.s.backendSessionId, rowOf = (c) => CH.rowOf(MBID, idOf(c));
        const cut = async (c, { end = 'land', noted = false, at = T0, until = null } = {}) => {   // the row a stop left: landed on Home, back on Work, or still moving
          await CH.beginMove(MBID, idOf(c), { from: R.bWk, to: R.bHm, now: at, pool: { restartOn: R.bHm, sid: c.s._webuiId, pid: R.PB, until, hold: 'h7-of-the-stopped-hub' } });
          if (noted) await CH.markPoolNoted(MBID, idOf(c));
          if (end === 'land') await CH.land(MBID, idOf(c), {}); else if (end === 'back') await CH.back(MBID, idOf(c), { said: 'cut' });
        };
        const toldOf = (c) => c.page.sent.filter((m) => m.type === 'pool-bound-moved');
        const lineOf = (c) => E._boundLinesOwed.get(idOf(c)) || null;
        // each scene's conversation a TRUE uuid (the holder record keys a row by «harness:uuid»; boundWorld's own ids stop being one at
        // its tenth conversation — gate 2 at be40cb6ff read this block red there)
        let uidN = 0;
        const uidC = () => ({ backendSessionId: `${(0xc0de0000 + (++uidN)).toString(16)}-2222-3333-4444-555555555555` });
        try {
          // (1) CUT B, fresh, its page holding it: the note once, the line owed, the restart by the page's road, the field cleared
          const c1 = R.conv(uidC()); await cut(c1);
          const n1 = G.noted.length; const o1 = await quietB(() => E.resumeCutMoves(T0 + MIN));
          const t1 = toldOf(c1);
          ck('cut-move (1) a stop after the landing (cut B, the field FRESH, its page holding it): the start notes the move ONCE (pool-restart, the target\'s identity, by the hold the stopped hub let it go under: B-574d), owes its line, tells THAT page to restart it on the target (the uncut move\'s own road), and clears the field',
            G.noted.length === n1 + 1 && G.noted[n1].reason === 'pool-restart' && G.noted[n1].hold === 'h7-of-the-stopped-hub' && t1.length === 1 && t1[0].moved === true && t1[0].restartOn === R.bHm && t1[0].webuiId === c1.s._webuiId && !!lineOf(c1) && lineOf(c1).i18n.key === LINE && rowOf(c1).pool === null && rowOf(c1).holder === R.bHm,
            JSON.stringify({ noted: G.noted.length - n1, told: t1, line: lineOf(c1) && lineOf(c1).i18n.key, out: o1 }));
          // (2) THE NOTE's ORDER, CHOSEN (r14145 (a)): a stop BETWEEN the guard's note and the «noted» mark — two notes, never none
          const c2 = R.conv(uidC()); await cut(c2);
          const n2 = G.noted.length; E.spendGuard.note({ reason: 'pool-restart', identity: { key: 'the-uncut-road', name: 'Home' } });   // the move's own note, the mark never written (the stop)
          await quietB(() => E.resumeCutMoves(T0 + MIN));
          ck('cut-move (2) THE NOTE\'s ORDER, CHOSEN: a stop between the guard\'s note and the row\'s «noted» mark — the start notes it AGAIN: two notes, never none (a restart the pool made is never counted less than it happened)', G.noted.length === n2 + 2, JSON.stringify({ notes: G.noted.length - n2 }));
          // …and a stop BEFORE the note: the start's note is its only one
          const c2b = R.conv(uidC()); await cut(c2b);
          const n2b = G.noted.length; await quietB(() => E.resumeCutMoves(T0 + MIN));
          ck('cut-move (2) …a stop BEFORE the note: the start\'s note is its one note (never none)', G.noted.length === n2b + 1, JSON.stringify({ notes: G.noted.length - n2b }));
          // RED: a start that reads no field (the release: no road after recover()) — the same cut leaves the move uncounted and unsaid
          const c2r = R.conv(uidC()); await cut(c2r);
          const n2r = G.noted.length, realPooled = CH.pooled; CH.pooled = () => [];
          try { await quietB(() => E.resumeCutMoves(T0 + MIN)); } finally { CH.pooled = realPooled; }
          ck('cut-move RED (2) a start that reads no field (the release): the same cut is never noted, its line never owed, nothing restarted', G.noted.length === n2r && !lineOf(c2r) && toldOf(c2r).length === 0, JSON.stringify({ notes: G.noted.length - n2r }));
          await CH.clearPool(MBID, idOf(c2r));
          // (1') a field already marked noted: no second note
          const c3n = R.conv(uidC()); await cut(c3n, { noted: true });
          const n3n = G.noted.length; await quietB(() => E.resumeCutMoves(T0 + MIN));
          ck('cut-move (2) a field the move already marked noted: the start notes nothing more (its line and its restart still land)', G.noted.length === n3n && toldOf(c3n).length === 1 && !!lineOf(c3n), JSON.stringify({ notes: G.noted.length - n3n }));
          // (3) AN OLD FIELD RESTARTS NOTHING (r14145 (b)): older than MEMBER_READING_FRESH_MS, the pool's own bound for acting on what it read
          const c4 = R.conv(uidC()); await cut(c4, { at: T0 - 11 * MIN });
          const n4 = G.noted.length; await quietB(() => E.resumeCutMoves(T0));
          ck('cut-move (3) AN OLD FIELD (its move began 11 min before the start — past MEMBER_READING_FRESH_MS, 10 min): its note and its line land, NO restart (the person\'s press), the field cleared',
            E.MEMBER_READING_FRESH_MS === 10 * MIN && G.noted.length === n4 + 1 && toldOf(c4).length === 0 && !!lineOf(c4) && rowOf(c4).pool === null, JSON.stringify({ told: toldOf(c4), notes: G.noted.length - n4 }));
          const c4f = R.conv(uidC()); await cut(c4f, { at: T0 - 9 * MIN });
          await quietB(() => E.resumeCutMoves(T0));
          ck('cut-move (3) …its control: the same scene 9 min old (inside the bound) restarts by the page\'s road', toldOf(c4f).length === 1, JSON.stringify(toldOf(c4f)));
          // (4) NEVER BESIDE A PERSON's RESUME: a session of the conversation already running (the person resumed it) — no restart
          const c5 = R.conv(uidC()); await cut(c5);
          R.wb.sessions.set('sb-resumed', { _webuiId: 'sb-resumed', backend: MBID, backendSessionId: idOf(c5), _accountId: R.bHm, clients: new Map() });
          const n5 = G.noted.length; await quietB(() => E.resumeCutMoves(T0 + MIN));
          R.wb.sessions.delete('sb-resumed');
          ck('cut-move (4) NEVER BESIDE A PERSON\'s RESUME: the conversation already running under another session — no restart told; its note and its line still land', toldOf(c5).length === 0 && G.noted.length === n5 + 1 && !!lineOf(c5) && rowOf(c5).pool === null, JSON.stringify({ told: toldOf(c5) }));
          // (5) HELD BACK ON THE SOURCE: the move did not happen — one line, its true words, no note, no restart
          const c6 = R.conv(uidC()); await cut(c6, { end: 'back' });
          const n6 = G.noted.length; await quietB(() => E.resumeCutMoves(T0 + MIN));
          const l6 = lineOf(c6);
          ck('cut-move (5) a move the stop left HELD BACK on the source: its line «The pool\'s move to {to} was cut, so it stays on {from}.» (the names filled), no note, no restart, the field cleared',
            !!l6 && l6.i18n.key === BACK && l6.text === `The pool's move to ${l6.i18n.params.to} was cut, so it stays on ${l6.i18n.params.from}.` && G.noted.length === n6 && toldOf(c6).length === 0 && rowOf(c6).pool === null && rowOf(c6).holder === R.bWk, JSON.stringify({ line: l6 }));
          // (6) STILL MOVING (recover() could not settle it): nothing — the field stays, MOVING_NOW with it
          const c7 = R.conv(uidC()); await cut(c7, { end: null });
          const n7 = G.noted.length; await quietB(() => E.resumeCutMoves(T0 + MIN));
          ck('cut-move (6) a row recover() left «moving»: the start does nothing (no note, no line, no restart) and the field stays', G.noted.length === n7 && !lineOf(c7) && toldOf(c7).length === 0 && !!rowOf(c7).pool && rowOf(c7).state === 'moving', JSON.stringify(rowOf(c7)));
          // (7) A PERSON's PRESS WRITES NO FIELD: the record's own verb without one, and the mover's two calls through poolFieldOf (null but for the pool)
          const c8 = R.conv(uidC()); await CH.beginMove(MBID, idOf(c8), { from: R.bWk, to: R.bHm });
          const MSRC = fsx.readFileSync(path.resolve('src/server/conversation-move.js'), 'utf8');
          ck('cut-move (7) a person\'s press carries NO field: the record\'s beginMove without one keeps none, and the mover passes poolFieldOf(by, target) at both of its row writes — null unless its actor is the pool',
            rowOf(c8).pool === null && (MSRC.match(/pool: poolFieldOf\(by, target\) \}\);/g) || []).length === 2 && /const poolFieldOf = \(by, target\) => \(by && by\.kind === 'pool' \? \{ restartOn: target, sid: by\.sid \|\| null, pid: by\.pid \|\| null, until: by\.until \|\| null, hold: by\.hold \|\| null \} : null\);/.test(MSRC), JSON.stringify(rowOf(c8)));
          // (8) THE UNCUT ROAD clears its own field: the pool's own move, its row written by the mover (a stand-in that writes the real row), noted, then cleared
          quietly(() => R.wb.am.updatePool(R.PB, { boundMove: 'allow' }));
          const c9 = R.conv(uidC());
          CM.shared = () => ({ move: async (o) => { moves.push(o); await CH.beginMove(MBID, o.id, { from: R.bWk, to: o.to, pool: o.by && o.by.kind === 'pool' ? { restartOn: o.to, sid: o.by.sid, pid: o.by.pid, until: o.by.until } : null }); await CH.land(MBID, o.id, {}); return { ok: true, code: 'moved', live: true, restartOn: o.to, from: R.bWk, to: o.to }; } });
          const d9 = atEnd(R, c9.s, R.wall); await settle(d9);
          const m9 = moves[moves.length - 1];
          ck('cut-move (8) THE UNCUT MOVE writes its field through the mover (its actor names the session, the pool, the wall\'s reset it leaves — r14190 (B) 1 — and the hold it was let go under) and CLEARS it once noted, its line kept and its tell sent — no field stands after it',
            !!m9 && m9.by && m9.by.kind === 'pool' && m9.by.sid === c9.s._webuiId && m9.by.pid === R.PB && m9.by.until === R.wall.resetsAtMs && m9.by.hold === 'h-cut' && !!rowOf(c9) && rowOf(c9).pool === null && toldOf(c9).length === 1, JSON.stringify({ by: m9 && m9.by, row: rowOf(c9) }));
          const ESRC2 = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
          const iNote = ESRC2.indexOf("  try { spendGuard.note({ reason: 'pool-restart', session, identity, hold: av.hold }); notedOk = true; }"), iMark = ESRC2.indexOf('if (notedOk) { try { const CH = holdersStore(); if (CH) await CH.markPoolNoted(backend, conv); } catch { } }', iNote);
          ck('cut-move (8) …the order in the uncut road: the guard\'s note FIRST, the row\'s «noted» mark after it and only after a note that RETURNED (the chosen side, named beside it)', iNote > 0 && iMark > iNote && iMark - iNote < 1200 && /THE NOTE's ORDER, CHOSEN/.test(ESRC2.slice(iNote, iMark)), JSON.stringify({ iNote, iMark }));
          // (9) r14152 (1): THE MARK NEVER FOLLOWS A NOTE THAT FAILED — the START's guard throws once: the field stands as it was (no mark,
          // no line, no restart); the next start notes it ONCE and finishes it
          const c10 = R.conv(uidC()); await cut(c10);
          const SG = E.spendGuard, noteWas = SG.note; let throws = 1;
          SG.note = (o) => { if (throws-- > 0) throw new Error('the guard is down'); return noteWas.call(SG, o); };
          const n10 = G.noted.length;
          try {
            await quietB(() => E.resumeCutMoves(T0 + MIN));
            const stood = rowOf(c10).pool, line10 = lineOf(c10), told10 = toldOf(c10).length;
            await quietB(() => E.resumeCutMoves(T0 + 2 * MIN));
            ck('cut-move (9) THE MARK NEVER FOLLOWS A NOTE THAT FAILED: the start\'s note throws once — the field STANDS unmarked (no line, no restart); the next start notes it ONCE and finishes it (its line, its restart, the field cleared)',
              !!stood && stood.noted === false && !line10 && told10 === 0 && G.noted.length === n10 + 1 && rowOf(c10).pool === null && toldOf(c10).length === 1 && !!lineOf(c10), JSON.stringify({ stood, notes: G.noted.length - n10 }));
          } finally { SG.note = noteWas; }
          // …and the UNCUT road's note throws: its field stands unmarked (never cleared), and the start notes it once
          const c11 = R.conv(uidC()); let throws11 = 1;
          SG.note = (o) => { if (throws11-- > 0) throw new Error('the guard is down'); return noteWas.call(SG, o); };
          try {
            const d11 = atEnd(R, c11.s, R.wall); await settle(d11);
            const stood11 = rowOf(c11) && rowOf(c11).pool, n11 = G.noted.length, told11 = toldOf(c11).length;
            // r14190 (B) 6: THE RESTARTS TOLD, read — the uncut road told its page once; that page's resume runs the conversation under
            // ANOTHER session (as _poolBoundRestart's resumeSession does, excludeWebuiId), so the start tells NO second restart
            c11.page.sent.length = 0;
            R.wb.sessions.set('sb-restarted-11', { _webuiId: 'sb-restarted-11', backend: MBID, backendSessionId: idOf(c11), _accountId: R.bHm, clients: new Map() });
            try { await quietB(() => E.resumeCutMoves(Date.now())); } finally { R.wb.sessions.delete('sb-restarted-11'); }
            ck('cut-move (9) …the UNCUT road\'s note throws: the field stands unmarked (not cleared), and the next start notes the move once — the restarts told READ: the uncut road\'s one, and NONE from the start (the conversation already runs again under the session its page resumed)',
              !!stood11 && stood11.noted === false && told11 === 1 && toldOf(c11).length === 0 && G.noted.length === n11 + 1 && rowOf(c11).pool === null, JSON.stringify({ stood11, told11, toldAtStart: toldOf(c11).length, notes: G.noted.length - n11 }));
          } finally { SG.note = noteWas; }
          // (4b) r14190 (A): A RESUME IN FLIGHT (the resume road answers true; nothing runs yet) — no restart told; the note and the line still land
          const c12 = R.conv(uidC()); await cut(c12);
          R.wb.inFlight.add(`${MBID}:${idOf(c12)}`);
          const n12 = G.noted.length;
          try { await quietB(() => E.resumeCutMoves(T0 + MIN)); } finally { R.wb.inFlight.delete(`${MBID}:${idOf(c12)}`); }
          ck('cut-move (4b) A RESUME IN FLIGHT (the resume road the hub hands the engine answers true, no session runs it yet): no restart told; its note and its line still land, the field cleared',
            toldOf(c12).length === 0 && G.noted.length === n12 + 1 && !!lineOf(c12) && lineOf(c12).i18n.key === LINE && rowOf(c12).pool === null, JSON.stringify({ told: toldOf(c12), notes: G.noted.length - n12 }));
          // (10) r14190 (B) 1: THE START REMEMBERS THE ACCOUNT IT LEFT — a landed cut move: Work is never offered again before the wall's
          // reset the field carries (as the uncut landing's boundLanded); a move held BACK leaves nothing
          const c13 = R.conv(uidC()), until13 = T0 + 3 * 3600e3; await cut(c13, { until: until13 });
          await quietB(() => E.resumeCutMoves(T0 + MIN));
          const left13 = E._boundLeft.get(`${MBID}:${idOf(c13)}`) || [];
          const c13b = R.conv(uidC()); await cut(c13b, { end: 'back', until: until13 });
          await quietB(() => E.resumeCutMoves(T0 + MIN));
          ck('cut-move (10) THE START REMEMBERS THE ACCOUNT IT LEFT (r14190 (B) 1): a landed cut move — Work is never offered again before the reset its field carries (the uncut landing\'s own memory); a move held back on Work leaves none',
            left13.length === 1 && left13[0].account === R.bWk && left13[0].until === Math.floor(until13 / 1000) && !(E._boundLeft.get(`${MBID}:${idOf(c13b)}`) || []).length, JSON.stringify({ left13 }));
          // (11) r14190 (B) 2: AN EARLIER MOVE's NOTE STILL OWED (it landed, its note threw: the field stands unmarked) is NOTED before the pool's
          // next own move of the conversation writes its row over that field — once, on the account it landed on, by the hold its field kept (B-574d); then the move's own
          const c14 = R.conv(uidC()); await cut(c14);
          const n14 = G.noted.length, mv14 = moves.length;
          const d14 = atEnd(R, c14.s, R.wall); await settle(d14);
          ck('cut-move (11) AN EARLIER MOVE\'s NOTE STILL OWED is noted BEFORE the pool\'s next move writes over its field (law 2: never counted less): two notes — the earlier move\'s (the hold its field kept), then this move\'s own (its hold); the move made',
            moves.length === mv14 + 1 && G.noted.length === n14 + 2 && G.noted[n14].reason === 'pool-restart' && G.noted[n14].hold === 'h7-of-the-stopped-hub' && G.noted[n14 + 1].hold === 'h-cut' && rowOf(c14).pool === null, JSON.stringify({ notes: G.noted.slice(n14).map((q) => q.hold), moved: moves.length - mv14 }));
          // …its note throws AGAIN: that field stands as it was (unmarked), this move waits (no mover call) and the owner is asked instead
          const c15 = R.conv(uidC()); await cut(c15);
          const mv15 = moves.length, k15 = R.todos.added.length; let throws15 = 1;
          SG.note = (o) => { if (throws15-- > 0) throw new Error('the guard is down'); return noteWas.call(SG, o); };
          try { const d15 = atEnd(R, c15.s, R.wall); await settle(d15); } finally { SG.note = noteWas; }
          const stood15 = rowOf(c15) && rowOf(c15).pool;
          ck('cut-move (11) …the earlier move\'s note throws AGAIN: its field stands unmarked, this move WAITS (the mover never called) and the owner is asked instead (one card)',
            moves.length === mv15 && !!stood15 && stood15.noted === false && stood15.restartOn === R.bHm && R.todos.added.length === k15 + 1, JSON.stringify({ stood15, moved: moves.length - mv15, cards: R.todos.added.length - k15 }));
          // (12) r14190 (A): THE START's OWN CALL, pinned — the start's timer chains resumeCutMoves AFTER the mover's recover(), and the hub
          // hands the engine its two lazy deps (the holder record, the resume road): removing either leaves every leg above green
          const AUR = fsx.readFileSync(path.resolve('src/server/account-usage-routes.js'), 'utf8'), SRV = fsx.readFileSync(path.resolve('server.js'), 'utf8');
          const tStart = AUR.indexOf("{ const t = setTimeout(() => { try { const J = require('./conversation-move.js').shared(); if (J) J.recover()"), tEnd = tStart >= 0 ? AUR.indexOf('}, 5000); if (t && t.unref) t.unref(); }', tStart) : -1;
          const timer = tStart >= 0 && tEnd > tStart ? AUR.slice(tStart, tEnd) : '';
          const iRec = timer.indexOf('J.recover()'), iCut = timer.indexOf(".then(() => (engine && typeof engine.resumeCutMoves === 'function' ? engine.resumeCutMoves() : null))");
          ck('cut-move (12) THE START\'s OWN CALL: inside the start\'s own timer (5 s, unref), resumeCutMoves is chained AFTER the mover\'s recover() — never before it, never outside the timer',
            !!timer && iRec > 0 && iCut > iRec, JSON.stringify({ tStart, tEnd, iRec, iCut }));
          ck('cut-move (12) …the hub HANDS THE ENGINE its two lazy deps: the holder record (conversation-holders.js shared()) and the resume road (ws-create.js resumeInFlight)',
            SRV.includes("conversationHolders: () => require('./src/server/conversation-holders.js').shared(),") && SRV.includes("resumeInFlight: (backend, id) => require('./src/ws-create.js').resumeInFlight(backend, id),"), '');
          // ── r14373 (B-4373, 主开发 r14379 GO): THE POOL's MOVE LINE SURVIVES A HUB STOP AND IS SAID ONCE — the line a move owes rides its
          // holder row (which sentence by code word, the pool's id, the move's own instant, the session it ended); a hub stop empties
          // the engine's memory and the row is what stays. A restarted conversation is a session stand-in whose normalizer keeps the
          // cards fed to it (the feed's own door, feedPeerCard)
          const LINE_OF = (to, from) => LINE.replace('{to}', to).replace('{from}', from);
          const restarted = (c, wid, cards) => ({ _webuiId: wid, backend: MBID, backendSessionId: idOf(c), _historyLoaded: true, _normalizer: { injectPeerCard(card) { cards.push(card); return {}; } } });
          const rowWhen = async (c, pred) => { for (let i = 0; i < 400; i++) { const r = rowOf(c); if (pred(r)) return r; await new Promise((res) => setImmediate(res)); } return rowOf(c); };
          const stop = (c) => E._boundLinesOwed.delete(idOf(c));   // a hub stop: the engine's memory empty, the holder record as it stands on disk
          // (13) THE LINE SURVIVES A STOP: the pool's own move, the memory emptied — the next start says it ONCE from the row
          const c16 = R.conv(uidC());
          await settle(atEnd(R, c16.s, R.wall));
          const row16 = rowOf(c16);
          stop(c16);
          const cards16 = []; E.feedOwedLine(restarted(c16, 'sb-r16', cards16));
          const after16 = await rowWhen(c16, (r) => !!(r && r.fed));
          const cards16b = []; E.feedOwedLine(restarted(c16, 'sb-r16b', cards16b));
          ck('cut-move (13) THE MOVE LINE SURVIVES A HUB STOP (r14373): the pool\'s own move owes its line on the holder row too — which sentence, the pool, the move (the row\'s own instant); with the memory emptied as a stop empties it, the next start says it ONCE from the row (its names read then) and the row is marked fed; a later start says nothing',
            !!row16 && !!row16.owed && row16.owed.line === 'moved' && row16.owed.pid === R.PB && row16.owed.move === row16.at && cards16.length === 1 && cards16[0].text === LINE_OF('Home', 'Work') && !!after16 && after16.owed === null && after16.fed === row16.at && cards16b.length === 0,
            JSON.stringify({ owed: row16 && row16.owed, cards: cards16.map((x) => x.text), fed: after16 && after16.fed, again: cards16b.length }));
          // …RED: a record that keeps no line on its row (the release keeps the memory only) — the same stop, nothing said at the next start
          const c16r = R.conv(uidC()), oweWas = CH.oweLine;
          CH.oweLine = undefined;
          try { await settle(atEnd(R, c16r.s, R.wall)); } finally { CH.oweLine = oweWas; }
          stop(c16r);
          const cards16r = []; E.feedOwedLine(restarted(c16r, 'sb-r16r', cards16r));
          ck('cut-move RED (13) a record that keeps no line on its row (the release: the memory only) — the same move and stop: NOTHING is said at the next start', cards16r.length === 0 && !(rowOf(c16r) && rowOf(c16r).owed), JSON.stringify({ said: cards16r.length }));
          // (14) THE ORDER, CHOSEN: said first, marked after — a stop between (the mark never landed) says it twice, never none
          const c17 = R.conv(uidC());
          await settle(atEnd(R, c17.s, R.wall));
          const lfWas = CH.lineFed, cards17 = []; let marks = 0;
          CH.lineFed = async (...x) => { if (marks++ === 0) return false; return lfWas.apply(CH, x); };   // the first mark never lands: a stop between
          try {
            stop(c17); E.feedOwedLine(restarted(c17, 'sb-r17a', cards17));
            for (let i = 0; i < 20; i++) await new Promise((res) => setImmediate(res));
            stop(c17); E.feedOwedLine(restarted(c17, 'sb-r17b', cards17));
            await rowWhen(c17, (r) => !!(r && r.fed));
            stop(c17); E.feedOwedLine(restarted(c17, 'sb-r17c', cards17));
          } finally { CH.lineFed = lfWas; }
          ck('cut-move (14) THE ORDER, CHOSEN (allowed by r14379): the line said FIRST, its row marked after — a stop between the two (the mark never landed) says it again at the next start: TWICE, never none; once marked, a later start says nothing',
            cards17.length === 2 && rowOf(c17).fed === rowOf(c17).at && rowOf(c17).owed === null, JSON.stringify({ said: cards17.length, row: rowOf(c17) }));
          // (15) SAID ONCE ACROSS THE CUT ROAD: the uncut road's note throws — its line said at the restart and marked; the next start notes
          // the move once and owes the line NO second time (r14154's limit)
          const c18 = R.conv(uidC()); let throws18 = 1;
          SG.note = (o) => { if (throws18-- > 0) throw new Error('the guard is down'); return noteWas.call(SG, o); };
          try { await settle(atEnd(R, c18.s, R.wall)); } finally { SG.note = noteWas; }
          const cards18 = []; E.feedOwedLine(restarted(c18, 'sb-r18', cards18));
          await rowWhen(c18, (r) => !!(r && r.fed));
          stop(c18);
          const n18 = G.noted.length;
          await quietB(() => E.resumeCutMoves(Date.now()));
          const cards18b = []; E.feedOwedLine(restarted(c18, 'sb-r18b', cards18b));
          ck('cut-move (15) SAID ONCE ACROSS THE CUT ROAD (r14154\'s limit, cured): the uncut road\'s note threw — its line said at the restart and its row marked; the next start notes the move ONCE and owes its line no second time',
            cards18.length === 1 && G.noted.length >= n18 + 1 && !lineOf(c18) && cards18b.length === 0 && !!rowOf(c18) && rowOf(c18).pool === null, JSON.stringify({ first: cards18.length, again: cards18b.length, notes: G.noted.length - n18 }));
          // (16) A NEW MOVE BETWEEN THE SAYING AND THE MARK (r14379): the mark carries the instant of the move it fed — the new move's row is
          // not marked and its own line stays owed
          const c19 = R.conv(uidC());
          await settle(atEnd(R, c19.s, R.wall));
          const move19 = rowOf(c19).at, lfWas2 = CH.lineFed, cards19 = [];
          let freeMark = null; const markGate = new Promise((res) => { freeMark = res; });
          CH.lineFed = async (...x) => { await markGate; return lfWas2.apply(CH, x); };
          try {
            stop(c19); E.feedOwedLine(restarted(c19, 'sb-r19', cards19));   // said; its mark waits
            await CH.beginMove(MBID, idOf(c19), { from: R.bHm, to: R.bWk, now: move19 + 1000 }); await CH.land(MBID, idOf(c19), {});   // a NEW move lands meanwhile
            await CH.oweLine(MBID, idOf(c19), { line: 'moved', pid: R.PB, fromSid: 'sb-r19' });   // …and owes its own line
            freeMark(); for (let i = 0; i < 40; i++) await new Promise((res) => setImmediate(res));
          } finally { CH.lineFed = lfWas2; }
          const r19 = rowOf(c19);
          ck('cut-move (16) A NEW MOVE BETWEEN THE SAYING AND THE MARK (r14379): the mark carries the instant of the move it fed — the NEW move\'s row is not marked, its own line stays owed',
            cards19.length === 1 && r19.at === move19 + 1000 && !!r19.owed && r19.owed.move === move19 + 1000 && r19.fed === null, JSON.stringify({ r19 }));
          // (17) ONE LINE, THE NEWEST MOVE's: a person's press over a line still unsaid builds a new row — the earlier line goes with it
          const c20 = R.conv(uidC());
          await settle(atEnd(R, c20.s, R.wall));
          const owed20 = rowOf(c20).owed;
          await CH.beginMove(MBID, idOf(c20), { from: R.bHm, to: R.bWk, now: rowOf(c20).at + 1000 });
          const moving20 = rowOf(c20);
          await CH.land(MBID, idOf(c20), {});
          ck('cut-move (17) ONE LINE, THE NEWEST MOVE\'s: a person\'s press over a line still unsaid builds a new row — the earlier move\'s line is not carried (its own road owes its own)',
            !!owed20 && owed20.line === 'moved' && moving20.owed === null && rowOf(c20).owed === null, JSON.stringify({ owed20, moving: moving20 && moving20.owed }));
          // (18) r14387: A MEMBER OF ANOTHER CONVERSATION — ONE ANSWER: an id only in a parent row's set has no row of its own; oweLine writes
          // nothing for it, rowOf answers the parent's row marked memberOf (its owed none), and the feed says nothing to it
          const pId = uidC().backendSessionId, mId = uidC().backendSessionId;
          await CH.beginMove(MBID, pId, { from: R.bWk, to: R.bHm, now: T0 }); await CH.land(MBID, pId, { set: [mId] });
          const owedM = await CH.oweLine(MBID, mId, { line: 'moved', pid: R.PB, fromSid: 'sb-m' });
          const viaM = CH.rowOf(MBID, mId), cardsM = [];
          E.feedOwedLine({ _webuiId: 'sb-m2', backend: MBID, backendSessionId: mId, _historyLoaded: true, _normalizer: { injectPeerCard(card) { cardsM.push(card); return {}; } } });
          ck('cut-move (18) A MEMBER OF ANOTHER CONVERSATION, ONE ANSWER (r14387): oweLine writes nothing for an id that has no row of its own (false), rowOf answers its parent\'s row marked memberOf with no owed line, and the feed says nothing to it',
            owedM === false && !!viaM && viaM.memberOf === pId && viaM.owed === null && CH.rowOf(MBID, pId).owed === null && cardsM.length === 0, JSON.stringify({ owedM, viaM }));
          // (19) ROUND 345's MUST (r14400): AN OLDER LINE AFTER A NEWER MOVE, with no stop of the hub — the pool's move leaves its line in the
          // memory map (its move) and on the row; the person then moves the conversation by their own press (a new row, its own instant, no
          // line; that road never touches the map); the next start says NOTHING: the map's entry of a move the row no longer stands for
          // is dropped unsaid and the row owes none
          const c21 = R.conv(uidC());
          await settle(atEnd(R, c21.s, R.wall));
          const m21 = E._boundLinesOwed.get(idOf(c21)), at21 = rowOf(c21).at;
          await CH.beginMove(MBID, idOf(c21), { from: R.bHm, to: R.bSp, now: at21 + 1000 }); await CH.land(MBID, idOf(c21), {});
          const cards21 = []; E.feedOwedLine(restarted(c21, 'sb-r21', cards21));
          ck('cut-move (19) AN OLDER LINE AFTER A NEWER MOVE, no stop (round 345\'s must): the pool\'s line stood in the memory map with its move; a person\'s press built a new row; the next start says NOTHING (the map\'s entry dropped unsaid, the row owes none)',
            !!m21 && m21.move === at21 && cards21.length === 0 && !E._boundLinesOwed.has(idOf(c21)) && rowOf(c21).owed === null, JSON.stringify({ m21: m21 && m21.move, at21, said: cards21.map((x) => x.text) }));
          // (20) round 345 (b): A MARK THAT DID NOT LAND is said ONCE in the journal by its code word (a line said again later has a trace)
          const c23 = R.conv(uidC());
          await settle(atEnd(R, c23.s, R.wall));
          const lfWas3 = CH.lineFed, said23 = [], logWas = console.log, cards23 = [];
          CH.lineFed = async () => false;   // the mark never lands
          console.log = (...a) => said23.push(a.join(' '));
          try {
            stop(c23); E.feedOwedLine(restarted(c23, 'sb-r23a', cards23));
            for (let i = 0; i < 20; i++) await new Promise((res) => setImmediate(res));
            stop(c23); E.feedOwedLine(restarted(c23, 'sb-r23b', cards23));
            for (let i = 0; i < 20; i++) await new Promise((res) => setImmediate(res));
          } finally { console.log = logWas; CH.lineFed = lfWas3; }
          const unl = said23.filter((l) => /\(line-mark-unlanded\)/.test(l) && l.includes(idOf(c23)));
          ck('cut-move (20) A MARK THAT DID NOT LAND IS SAID ONCE (round 345 (b)): the line said twice (the chosen side), the journal says «line-mark-unlanded» for that move ONCE',
            cards23.length === 2 && unl.length === 1, JSON.stringify({ said: cards23.length, journal: unl }));
          // (21) round 345 (c): THE RECORD's OWN LAW — oweLine refuses a row whose fed mark is already that move's
          const c24 = R.conv(uidC());
          await settle(atEnd(R, c24.s, R.wall));
          stop(c24); E.feedOwedLine(restarted(c24, 'sb-r24', []));
          await rowWhen(c24, (r) => !!(r && r.fed));
          const again24 = await CH.oweLine(MBID, idOf(c24), { line: 'moved', pid: R.PB, fromSid: c24.s._webuiId });
          ck('cut-move (21) SAID ONCE IS THE RECORD\'s LAW (round 345 (c)): oweLine refuses a row whose fed mark is already that move\'s — nothing owed again',
            again24 === false && rowOf(c24).owed === null && rowOf(c24).fed === rowOf(c24).at, JSON.stringify({ again24, row: rowOf(c24) }));
          // ── r14602 THE DENY HOLDS ACROSS A HUB STOP (主开发 r14602 (a)–(e)): a person's Deny of the pool's move card is kept for that
          // conversation, that account and that wall's scope, with the memory form's until, on the holder record's quiet table; a hub stop
          // empties the engine's memory and the table is what stays. Each scene a wall (its card, the pool «Ask me first»), the Deny (its
          // record write awaited, as the route awaits it), the memory emptied, the next wall — and each law's red copy over the same scene
          const denyIn = async (W, c) => {
            const n = W.todos.added.length;
            quietly(() => W.wb.eng.noteBoundWall(c.s, W.wall));
            const card = W.todos.added[n] && W.todos.added[n].o.action;
            const d = card ? quietly(() => W.wb.eng.answerBoundMoveAsk(card.askId, { answer: 'deny' })) : null;
            if (d && d.done) await d.done;
            return { card, d };
          };
          const cardsAt = (W, c) => { const n = W.todos.added.length; quietly(() => W.wb.eng.noteBoundWall(c.s, W.wall)); return W.todos.added.length - n; };   // the cards the next wall files
          const quietWhen = async (id, pred) => { for (let i = 0; i < 400; i++) { const q = CH.keptQuiet(MBID, id); if (pred(q)) return q; await new Promise((res) => setImmediate(res)); } return CH.keptQuiet(MBID, id); };
          // r14607: a record of its own over its own folder (its landing's answer placed: land.ok), and the record the engine is handed for
          // one scene (as the hub hands it: the module's shared()); a holder-record copy per red (its requires the tree's)
          const ownStore = (mod = CHm, opts = {}) => { const dir = fsx.mkdtempSync(path.join(R.wb.root, 'holders-own-')), land = { ok: true }; return { dir, land, S: mod.create({ dataDir: dir, writer: null, durable: () => land.ok, ...opts }) }; };
          const asShared = async (S, f) => { const was = CHm.shared; CHm.shared = () => S; try { return await f(); } finally { CHm.shared = was; } };
          const HSRCq = fsx.readFileSync(path.resolve('src/server/conversation-holders.js'), 'utf8');
          const redHolders = (edits, name) => MUb.load('src/server/conversation-holders.js', edits.reduce((t, [a, b]) => anB(t, a, b, name), HSRCq), name);
          quietly(() => R.wb.am.updatePool(R.PB, { boundMove: 'ask' }));   // the card's road (the block ran «allow» since leg (8))
          // (22) a Deny, the memory emptied as a stop empties it, the record READ FROM ITS FILE by a NEW store (r14607 (2)) — the next wall
          // asks NOTHING until the until; its order before the write landed (the landing answers no: the record takes it back)
          const c25 = R.conv(uidC());
          const { card: card25, d: den25 } = await denyIn(R, c25);
          const disk25 = CHm.create({ dataDir: HDIR, writer: null });
          const kept25 = disk25.keptQuiet(MBID, idOf(c25));
          E._boundQuiet.clear();
          const again25 = await asShared(disk25, async () => cardsAt(R, c25));
          disk25.stop();
          ck('cut-move (22) THE DENY HOLDS ACROSS A HUB STOP (r14602, r14607 (2)): a NEW store over the record\'s file answers the kept entry — THAT conversation, the account it sat on (Work, its code word), that wall\'s scope and the memory form\'s until (the wall\'s stated reset); with the memory emptied as a stop empties it, the next wall files NO card',
            !!card25 && !!den25 && den25.state === 'denied' && !!kept25 && kept25.account === R.bWk && kept25.scope === R.wall.limitId && kept25.until === R.wall.resetsAtMs && again25 === 0, JSON.stringify({ kept25, again25 }));
          const o25 = ownStore(), c25b = R.conv(uidC());
          o25.land.ok = false;   // the stop BEFORE the Deny's write landed: the landing answers no (the record takes it back)
          const { d: den25b } = await asShared(o25.S, () => denyIn(R, c25b));
          o25.land.ok = true;
          E._boundQuiet.clear();
          const disk25b = CHm.create({ dataDir: o25.dir, writer: null });
          const again25b = await asShared(disk25b, async () => cardsAt(R, c25b));
          ck('cut-move (22) …its order BEFORE the Deny\'s write landed (the landing answered no): the record took it back — nothing in its memory, nothing on its file — and after the stop the next wall asks again (as today; the press still said «denied»)',
            !!den25b && den25b.state === 'denied' && o25.S.keptQuiet(MBID, idOf(c25b)) === null && disk25b.keptQuiet(MBID, idOf(c25b)) === null && again25b === 1, JSON.stringify({ again25b }));
          // (23) the until passed — asked again, the kept quiet ended
          const c26 = R.conv(uidC());
          await denyIn(R, c26);
          E._boundQuiet.clear();
          c26.s._boundWall = { at: Date.now(), until: null, limitId: R.wall.limitId };
          const nb26 = R.todos.added.length; quietly(() => E.boundAtTurnEnd(c26.s, R.wall.resetsAtMs + 1000));
          const q26 = await quietWhen(idOf(c26), (q) => q === null);
          ck('cut-move (23) THE UNTIL PASSED: the next wall after the wall\'s reset asks again, and the kept quiet is ended on the record', R.todos.added.length === nb26 + 1 && q26 === null, JSON.stringify({ cards: R.todos.added.length - nb26, q26 }));
          // (24) r14607 (1): the pool set to «Always» ELSEWHERE after the Deny does NOT end it — the wall still silent until the until
          const c27 = R.conv(uidC());
          await denyIn(R, c27);
          E._boundQuiet.clear();
          quietly(() => R.wb.am.updatePool(R.PB, { boundMove: 'allow' }));
          const mv27 = moves.length, nb27 = R.todos.added.length;
          let d27 = 'unset'; try { d27 = atEnd(R, c27.s, R.wall); await settle(d27); } finally { quietly(() => R.wb.am.updatePool(R.PB, { boundMove: 'ask' })); }
          const q27 = CH.keptQuiet(MBID, idOf(c27));
          ck('cut-move (24) THE POOL\'s SETTING CHANGED ELSEWHERE DOES NOT END IT (r14607 (1)): the pool set to «Move without asking» after the Deny — the next wall is still silent (nothing moved, no card), the kept quiet stands until its until',
            d27 === null && moves.length === mv27 && R.todos.added.length === nb27 && !!q27 && q27.account === R.bWk, JSON.stringify({ d27, moved: moves.length - mv27, cards: R.todos.added.length - nb27, q27 }));
          // (25) another account's wall asks (a person moved it meanwhile: the conversation sits on Home)
          const c28 = R.conv(uidC());
          await denyIn(R, c28);
          E._boundQuiet.clear();
          c28.s._accountId = R.bHm;
          const again28 = cardsAt(R, c28);
          ck('cut-move (25) ANOTHER ACCOUNT\'s WALL ASKS: the quiet was kept for Work; the conversation now on Home meets a wall there — a card is filed (the quiet does not meet it, and is ended)', again28 === 1, JSON.stringify({ again28 }));
          // (26) a malformed until asks — the record refuses to keep one, and one read back that cannot be read is NO quiet
          const refused26 = await CH.keepQuiet(MBID, uidC().backendSessionId, { account: R.bWk, scope: R.wall.limitId, until: 'later' });
          const c29 = R.conv(uidC()), kq29 = CH.keptQuiet;
          CH.keptQuiet = (h, id) => (id === idOf(c29) ? { account: R.bWk, scope: R.wall.limitId, until: 'later' } : kq29.call(CH, h, id));
          let again29 = -1; try { again29 = cardsAt(R, c29); } finally { CH.keptQuiet = kq29; }
          ck('cut-move (26) A MALFORMED UNTIL ASKS: the record refuses to keep a quiet whose until is not a positive number, and a kept quiet read back with an until that cannot be read holds nothing — the card is asked, never silently held for good',
            refused26 === false && again29 === 1, JSON.stringify({ refused26, again29 }));
          // (27) the person's own move ends it: moved to Home and back to Work after the Deny (two landings on the record) — the next wall on Work asks
          const c30 = R.conv(uidC());
          await denyIn(R, c30);
          E._boundQuiet.clear();
          await CH.beginMove(MBID, idOf(c30), { from: R.bWk, to: R.bHm }); await CH.land(MBID, idOf(c30), {});
          await CH.beginMove(MBID, idOf(c30), { from: R.bHm, to: R.bWk }); await CH.land(MBID, idOf(c30), {});
          const again30 = cardsAt(R, c30);
          const q30 = await quietWhen(idOf(c30), (q) => q === null);
          ck('cut-move (27) THE PERSON\'s OWN MOVE ENDS IT: moved to Home and back to Work after the Deny — the next wall on Work asks again, the kept quiet ended', again30 === 1 && q30 === null, JSON.stringify({ again30, q30 }));
          // (28) a wall of ANOTHER scope asks (the quiet is its wall's scope alone, and stays), and a later Allow pressed on that card ends the kept Deny
          const c31 = R.conv(uidC());
          await denyIn(R, c31);
          E._boundQuiet.clear();
          const n31 = R.todos.added.length;
          quietly(() => E.noteBoundWall(c31.s, { limitId: 'another-scope', resetsAtMs: R.wall.resetsAtMs }));
          const card31 = R.todos.added[n31] && R.todos.added[n31].o.action;
          const keptB31 = CH.keptQuiet(MBID, idOf(c31));
          const p31 = card31 ? quietly(() => E.answerBoundMoveAsk(card31.askId, { answer: 'once' })) : null;
          const q31 = CH.keptQuiet(MBID, idOf(c31));
          await settle(await Promise.resolve(p31));
          ck('cut-move (28) ANOTHER SCOPE ASKS, A LATER ALLOW ENDS IT: a wall of another limit after the Deny files its card (the kept quiet stays, its scope alone), and «Allow once» pressed on it ends the kept Deny',
            !!card31 && !!keptB31 && keptB31.scope === R.wall.limitId && q31 === null, JSON.stringify({ card31: !!card31, keptB31, q31 }));
          // (29) r14607 (3): THE ROW WRITES CARRY THE TABLE — a Deny of X, then a move of an unrelated Y begun and taken back (its landing
          // answered no) — X's entry stands in memory and on the file, and X's next wall files no card
          const rowScene = async (mod) => {
            const o = ownStore(mod), cX = R.conv(uidC()), idY = uidC().backendSessionId;
            return asShared(o.S, async () => {
              await denyIn(R, cX);
              o.land.ok = false; const begun = await o.S.beginMove(MBID, idY, { from: R.bWk, to: R.bHm }); o.land.ok = true;
              const disk = CHm.create({ dataDir: o.dir, writer: null });
              E._boundQuiet.clear();
              return { begun: begun && begun.code, rowY: o.S.rowOf(MBID, idY), mem: !!o.S.keptQuiet(MBID, idOf(cX)), file: !!disk.keptQuiet(MBID, idOf(cX)), cards: cardsAt(R, cX) };
            });
          };
          const s29 = await rowScene(CHm);
          ck('cut-move (29) THE ROW WRITES CARRY THE TABLE (r14607 (3)): after a Deny of X, an unrelated move of Y begun and taken back (its landing answered no) leaves X\'s kept entry in memory AND on the file — X\'s next wall files no card',
            s29.begun === 'not_durable' && s29.rowY === null && s29.mem && s29.file && s29.cards === 0, JSON.stringify(s29));
          // (30) r14607 (4): A HELD RECORD — the memory emptied, the record's file unreadable: the wall ASKS, nothing is written over the
          // file, and after the lift (the file reads again: the hold's own read again) the entry stands
          const h30 = ownStore(), c30h = R.conv(uidC());
          await asShared(h30.S, () => denyIn(R, c30h));
          const file30 = path.join(h30.dir, 'conversation-holders.json'), bytes30 = fsx.readFileSync(file30, 'utf8'), BAD30 = '{ not the record';
          fsx.writeFileSync(file30, BAD30);
          const S30 = CHm.create({ dataDir: h30.dir, writer: null });
          E._boundQuiet.clear();
          const asked30 = await asShared(S30, async () => cardsAt(R, c30h));
          const still30 = fsx.readFileSync(file30, 'utf8');
          fsx.writeFileSync(file30, bytes30);   // the lift: the file reads again
          let lifted30 = null; for (let i = 0; i < 100 && !lifted30; i++) { await new Promise((res) => setTimeout(res, 50)); try { lifted30 = S30.keptQuiet(MBID, idOf(c30h)); } catch { lifted30 = null; } }
          S30.stop();
          ck('cut-move (30) A HELD RECORD (r14607 (4)): the memory emptied and the record\'s file unreadable — the wall ASKS (never silent on a record it cannot read), nothing is written over the file, and after the lift the kept entry stands',
            asked30 === 1 && still30 === BAD30 && !!lifted30 && lifted30.account === R.bWk && lifted30.scope === R.wall.limitId, JSON.stringify({ asked30, written: still30 !== BAD30, lifted30 }));
          // (31) r14607 (5) + (7): THE BOUND AND THE TAKE-BACK — a record bounded at three: over it, an entry whose until has passed goes
          // first (never the oldest one standing), then the oldest; a keep whose landing answers no puts back this entry as it stood AND
          // what the same call dropped; an end whose landing answers no leaves the entry
          const boundScene = async (mod) => {
            const o = ownStore(mod, { quietMax: 3 }), T = Date.now(), ids = Array.from({ length: 5 }, () => uidC().backendSessionId);
            const keep = (i, at, until) => o.S.keepQuiet(MBID, ids[i], { account: R.bWk, scope: R.wall.limitId, until, at });
            const has = (S) => ids.map((id) => !!S.keptQuiet(MBID, id));
            await keep(0, T + 1, T + 3600e3); await keep(1, T + 2, T + 3600e3); await keep(2, T + 3, T - 1000);   // the newest of the three, its until passed
            const k3 = await keep(3, T + 4, T + 3600e3), after3 = has(o.S);
            o.land.ok = false;
            const k4 = await keep(4, T + 5, T + 3600e3), after4 = has(o.S);   // over the bound again, its landing answered no
            const e1 = await o.S.endQuiet(MBID, ids[1]), after1 = has(o.S);
            o.land.ok = true;
            return { k3, after3, k4, after4, e1, after1, file: has(CHm.create({ dataDir: o.dir, writer: null })) };
          };
          const s31 = await boundScene(CHm), STOOD = JSON.stringify([true, true, false, true, false]);
          ck('cut-move (31) THE BOUND AND THE TAKE-BACK (r14607 (5), (7)): over the bound the entry whose until has passed goes first (the oldest standing kept); a keep whose landing answers no is taken back WITH the oldest entry that same call dropped; an end whose landing answers no leaves the entry — memory and file alike',
            s31.k3 === true && JSON.stringify(s31.after3) === STOOD && s31.k4 === false && JSON.stringify(s31.after4) === STOOD && s31.e1 === false && JSON.stringify(s31.after1) === STOOD && JSON.stringify(s31.file) === STOOD, JSON.stringify(s31));
          // (32) r14607 (6): AN ALLOW THE POOL REFUSES, OR THAT FINDS NO ROOM, does not erase the kept Deny (the end sits after the refusals)
          const allowScene = async (W, c) => {
            await denyIn(W, c); W.wb.eng._boundQuiet.clear();
            const n = W.todos.added.length;
            quietly(() => W.wb.eng.noteBoundWall(c.s, { limitId: 'scope-x', resetsAtMs: W.wall.resetsAtMs }));
            const cd = W.todos.added[n] && W.todos.added[n].o.action; if (!cd) return { card: false };
            const upWas = W.wb.am.updatePool;
            W.wb.am.updatePool = () => { throw Object.assign(new Error('the pool refused the setting'), { code: 'pool_refused' }); };
            let a = null; try { a = quietly(() => W.wb.eng.answerBoundMoveAsk(cd.askId, { answer: 'always' })); } finally { W.wb.am.updatePool = upWas; }
            const afterRefused = !!CH.keptQuiet(MBID, c.s.backendSessionId);
            W.wb.reading(W.bHm, [rlim(W.wall.limitId, [['7d', 20, rwk]]), rlim('scope-x', [['7d', 100, rwk]])]); W.wb.reading(W.bSp, [rlim('scope-x', [['7d', 100, rwk]])]);
            let o = null; try { o = quietly(() => W.wb.eng.answerBoundMoveAsk(cd.askId, { answer: 'once' })); } finally { W.wb.reading(W.bHm, [rlim(W.wall.limitId, [['7d', 20, rwk]])]); }
            return { card: true, refused: a && a.code, afterRefused, noRoom: o && o.code, afterNoRoom: !!CH.keptQuiet(MBID, c.s.backendSessionId) };
          };
          const s32 = await allowScene(R, R.conv(uidC()));
          ck('cut-move (32) AN ALLOW REFUSED KEEPS THE DENY (r14607 (6)): on a card of another scope, «Always» the pool refuses and then «Allow once» with no room left — nothing moved, and the kept Deny stands after each',
            s32.card && s32.refused === 'pool_refused' && s32.afterRefused && s32.noRoom === 'no_room' && s32.afterNoRoom, JSON.stringify(s32));
          // ── r14602's REDS: each law's copy over its own scene (a world of its own, the shared record)
          const quietRed = async (name, edits, scene) => { const W = boundWorld(redEng(edits, name)); const G2 = guardOf(W.wb.eng, { ok: true, hold: 'h-' + name }); try { return await scene(W); } finally { G2.restore(); try { endWorld(W.wb); } catch { } } };
          const KEEP_LINE = "  try { return Promise.resolve(CH.keepQuiet(q.backend || 'claude', q.conv, quiet)).catch(() => false); } catch { return null; }\n";
          const END_LINE = "  if (q.until <= now || q.account !== from) { endDenyQuiet(backend, conv, key); return false; }\n";
          const r22 = await quietRed('deny-memory-only', [[KEEP_LINE, '  return null;\n']], async (W) => { const c = W.conv(uidC()); await denyIn(W, c); W.wb.eng._boundQuiet.clear(); return cardsAt(W, c); });
          ck('cut-move RED (22) a copy that keeps the Deny in memory only (the release): after the stop the next wall asks AGAIN', r22 === 1, JSON.stringify({ r22 }));
          // r14607 (2)'s red: a holder-record copy whose quiet write writes the ROWS ALONE (its memory keeps the entry, its file does not) —
          // a new store over the file answers nothing, and the next wall asks
          const QWRITE = '      write({ ...d, v: 1, quiet: table });\n';
          // (the block's own world and engine, the record copy handed as the hub hands it — the engine needs no copy of its own: gate 1 at
          // b1ed98cbe read an unpatched engine copy refused by the copies' own guard, «CONTROL BUILT NOTHING»)
          const r22d = await (async () => {
            const o = ownStore(redHolders([[QWRITE, "      hold.owe({ v: 1, rows: d.rows }, { name: 'conversation-holders.write', bytes: (v) => JSON.stringify(v) }); cache = { ...d, v: 1, quiet: table };\n"]], 'deny-rows-alone-h'));
            return asShared(o.S, async () => {
              const c = R.conv(uidC()); await denyIn(R, c);
              const mem = !!o.S.keptQuiet(MBID, idOf(c)), disk = CHm.create({ dataDir: o.dir, writer: null });
              E._boundQuiet.clear();
              return { mem, file: !!disk.keptQuiet(MBID, idOf(c)), cards: await asShared(disk, async () => cardsAt(R, c)) };
            });
          })();
          ck('cut-move RED (22) r14607 (2): a record copy whose quiet write writes the rows alone — its memory keeps the entry, a new store over its file answers NOTHING and the next wall asks AGAIN',
            r22d.mem === true && r22d.file === false && r22d.cards === 1, JSON.stringify(r22d));
          const r23 = await quietRed('deny-no-until', [[END_LINE, "  if (q.account !== from) { endDenyQuiet(backend, conv, key); return false; }\n"]], async (W) => {
            const c = W.conv(uidC()); await denyIn(W, c); W.wb.eng._boundQuiet.clear(); c.s._boundWall = { at: Date.now(), until: null, limitId: W.wall.limitId };
            const n = W.todos.added.length; quietly(() => W.wb.eng.boundAtTurnEnd(c.s, W.wall.resetsAtMs + 1000)); return W.todos.added.length - n; });
          ck('cut-move RED (23) a copy whose quiet ignores its until: past the wall\'s reset the next wall asks NOTHING (held for good)', r23 === 0, JSON.stringify({ r23 }));
          const HOLDS_LINE = "  if (boundQuietHolds(session.backend || 'claude', conv, key, b.from, limitId, now)) return null;\n";
          const r24 = await quietRed('deny-ends-at-always', [[HOLDS_LINE, "  if (require('../account-pool-auto.js').boundMoveMode(b.a.boundMove) === 'allow') endDenyQuiet(session.backend || 'claude', conv, key);\n" + HOLDS_LINE]], async (W) => {
            const c = W.conv(uidC()); await denyIn(W, c); W.wb.eng._boundQuiet.clear(); quietly(() => W.wb.am.updatePool(W.PB, { boundMove: 'allow' }));
            const mv = moves.length; await settle(atEnd(W, c.s, W.wall)); return moves.length - mv; });
          ck('cut-move RED (24) r14607 (1): a copy that ends the kept Deny when the pool\'s setting is «Always» — the conversation the person said to keep is MOVED', r24 === 1, JSON.stringify({ r24 }));
          const r25 = await quietRed('deny-no-account', [[END_LINE, "  if (q.until <= now) { endDenyQuiet(backend, conv, key); return false; }\n"]], async (W) => {
            const c = W.conv(uidC()); await denyIn(W, c); W.wb.eng._boundQuiet.clear(); c.s._accountId = W.bHm; return cardsAt(W, c); });
          ck('cut-move RED (25) a copy whose quiet ignores the account: the conversation on Home meets a wall and NOTHING is asked', r25 === 0, JSON.stringify({ r25 }));
          const r25s = await quietRed('deny-no-scope', [["  if ((q.scope || null) !== (scope || null)) return false;\n", '']], async (W) => {
            const c = W.conv(uidC()); await denyIn(W, c); W.wb.eng._boundQuiet.clear(); const n = W.todos.added.length;
            quietly(() => W.wb.eng.noteBoundWall(c.s, { limitId: 'another-scope', resetsAtMs: W.wall.resetsAtMs })); return W.todos.added.length - n; });
          ck('cut-move RED (28) r14607 (7): a copy whose quiet ignores the scope — a wall of ANOTHER limit after the Deny asks NOTHING', r25s === 0, JSON.stringify({ r25s }));
          const r26 = await quietRed('deny-no-until-read', [['  if (!q || !(Number(q.until) > 0)) return false;\n', '  if (!q) return false;\n']], async (W) => {
            const c = W.conv(uidC()), kq = CH.keptQuiet;
            CH.keptQuiet = (h, id) => (id === c.s.backendSessionId ? { account: W.bWk, scope: W.wall.limitId, until: 'later' } : kq.call(CH, h, id));
            try { return cardsAt(W, c); } finally { CH.keptQuiet = kq; } });
          ck('cut-move RED (26) a copy that holds a quiet whose until cannot be read: the wall asks NOTHING (silently held for good)', r26 === 0, JSON.stringify({ r26 }));
          const r27 = await quietRed('deny-no-move-end', [["  if (movedSince(backend, conv, q.at)) { endDenyQuiet(backend, conv, key); return false; }   // the person's own move (or an Allow's) after it\n", '']], async (W) => {
            const c = W.conv(uidC()); await denyIn(W, c); W.wb.eng._boundQuiet.clear(); const id = c.s.backendSessionId;
            await CH.beginMove(MBID, id, { from: W.bWk, to: W.bHm }); await CH.land(MBID, id, {}); await CH.beginMove(MBID, id, { from: W.bHm, to: W.bWk }); await CH.land(MBID, id, {});
            return cardsAt(W, c); });
          ck('cut-move RED (27) a copy whose quiet ignores a move landed after it: moved to Home and back, the next wall on Work asks NOTHING', r27 === 0, JSON.stringify({ r27 }));
          const ALLOW_END = "  endDenyQuiet(q.backend || 'claude', q.conv, q.key);   // r14607 (6): an Allow on THIS conversation's card ends its kept Deny — after the refusals (the pool's, no room)\n";
          const r28 = await quietRed('deny-no-allow-end', [[ALLOW_END, '']], async (W) => {
            const c = W.conv(uidC()); await denyIn(W, c); W.wb.eng._boundQuiet.clear(); const n = W.todos.added.length;
            quietly(() => W.wb.eng.noteBoundWall(c.s, { limitId: 'another-scope', resetsAtMs: W.wall.resetsAtMs }));
            const cd = W.todos.added[n] && W.todos.added[n].o.action; if (!cd) return 'no-card';
            const p = quietly(() => W.wb.eng.answerBoundMoveAsk(cd.askId, { answer: 'once' })); const kept = CH.keptQuiet(MBID, c.s.backendSessionId);
            await settle(await Promise.resolve(p)); return kept; });
          ck('cut-move RED (28) a copy whose Allow press leaves the kept Deny: after «Allow once» the quiet is STILL kept', !!r28 && typeof r28 === 'object' && !!r28.account, JSON.stringify({ r28 }));
          const r29 = await rowScene(redHolders([['  function put(k, row) { const d = doc(), rows = { ...d.rows, [k]: row }; write({ ...d, v: 1, rows }); }\n', '  function put(k, row) { const d = doc(), rows = { ...d.rows, [k]: row }; write({ v: 1, rows }); }\n']], 'deny-put-no-table'));
          ck('cut-move RED (29) r14607 (3): a record copy whose row write carries no table — the unrelated move of Y (begun, taken back) wipes X\'s kept entry and X\'s next wall ASKS', r29.mem === false && r29.file === false && r29.cards === 1, JSON.stringify(r29));
          const SORT_PART = '.sort(quietGoesFirst(now))';
          const r31o = await boundScene(redHolders([[SORT_PART, '.sort(([, a], [, b]) => (Number(a && a.at) || 0) - (Number(b && b.at) || 0))']], 'deny-bound-oldest'));
          ck('cut-move RED (31) r14607 (5): a record copy whose bound drops the oldest alone — the oldest entry still standing is dropped and the one whose until has passed stays', r31o.after3[0] === false && r31o.after3[2] === true, JSON.stringify(r31o));
          const r31d = await boundScene(redHolders([['        for (const [old, e] of dropped) if (!(old in back)) back[old] = e;\n', '']], 'deny-takeback-drops'));
          ck('cut-move RED (31) r14607 (5): a record copy whose take-back leaves what the same call dropped — after a keep whose landing answered no, the oldest entry is GONE', r31d.after4[0] === false, JSON.stringify(r31d));
          const r31k = await boundScene(redHolders([['        if (was !== undefined) back[k] = was; else delete back[k];\n', '']], 'deny-takeback-own'));
          ck('cut-move RED (31) r14607 (7): a record copy whose take-back keeps its own entry — after a keep whose landing answered no, the entry stands though its landing answered no', r31k.after4[4] === true, JSON.stringify(r31k));
          const r32 = await quietRed('deny-end-before-refusals', [[ALLOW_END, ''], ["  if (q.inFlight) return { ok: false, status: 409, code: 'move_in_progress'", "  endDenyQuiet(q.backend || 'claude', q.conv, q.key);\n  if (q.inFlight) return { ok: false, status: 409, code: 'move_in_progress'"]], async (W) => allowScene(W, W.conv(uidC())));
          ck('cut-move RED (32) r14607 (6): a copy that ends the kept Deny at the press, before the refusals — «Always» refused by the pool ERASES it', r32.card === true && r32.refused === 'pool_refused' && r32.afterRefused === false, JSON.stringify(r32));
          // ── round 345 (a): THE REDS of (14), (16), (18) — each a copy of one law, run over its own scene
          // RED (16): a record copy whose lineFed marks whatever row stands (no instant check) — a NEWER move's row is marked by an older
          // line's saying
          const HSRC = fsx.readFileSync(path.resolve('src/server/conversation-holders.js'), 'utf8'), MUh = mcB('owed-line-red', path.resolve('.'));
          {
            const CHx = MUh.load('src/server/conversation-holders.js', anB(HSRC, '      if (!e || !(Number(move) > 0) || Number(e.at) !== Number(move)) return false;\n', '      if (!e || !(Number(move) > 0)) return false;\n', 'lineFed-no-instant'), 'lineFed-no-instant').configure({ dataDir: fsx.mkdtempSync(path.join(R.wb.root, 'holders-red16-')), writer: null });
            const xId = uidC().backendSessionId;
            await CHx.beginMove(MBID, xId, { from: R.bWk, to: R.bHm, now: T0 }); await CHx.land(MBID, xId, {}); await CHx.oweLine(MBID, xId, { line: 'moved' });
            await CHx.beginMove(MBID, xId, { from: R.bHm, to: R.bWk, now: T0 + 1000 }); await CHx.land(MBID, xId, {}); await CHx.oweLine(MBID, xId, { line: 'moved' });
            await CHx.lineFed(MBID, xId, T0);   // the OLDER move's line said
            const rx = CHx.rowOf(MBID, xId);
            ck('cut-move RED (16) a record copy whose lineFed marks whatever row stands: the NEWER move\'s row is marked by the older line\'s saying (its fed names a move it never said)',
              !!rx && rx.at === T0 + 1000 && rx.fed === T0, JSON.stringify(rx));
          }
          // RED (18): a record copy whose oweLine falls back to the parent row of a member — a member gets a row of its own (its parent's,
          // with a line), and stops being answered as a member
          {
            const CHy = MUh.load('src/server/conversation-holders.js', anB(HSRC, "rowOf's readers give it too (moveAtOf, the feed: a row marked memberOf is none)\n      const k = keyOf(harness, conv); const e = k && doc().rows[k];", "rowOf's readers give it too (moveAtOf, the feed: a row marked memberOf is none)\n      const k = keyOf(harness, conv); const e = k && (doc().rows[k] || doc().rows[memberKeyOf(doc(), k)]);", 'owe-member-parent'), 'owe-member-parent').configure({ dataDir: fsx.mkdtempSync(path.join(R.wb.root, 'holders-red18-')), writer: null });
            const pY = uidC().backendSessionId, mY = uidC().backendSessionId;
            await CHy.beginMove(MBID, pY, { from: R.bWk, to: R.bHm, now: T0 }); await CHy.land(MBID, pY, { set: [mY] });
            const wroteY = await CHy.oweLine(MBID, mY, { line: 'moved' }), viaY = CHy.rowOf(MBID, mY);
            ck('cut-move RED (18) a record copy whose oweLine falls back to a member\'s parent row: it WRITES a line for the member (a row of its own), which is then no longer answered as a member',
              wroteY === true && !!viaY && !viaY.memberOf && !!viaY.owed, JSON.stringify({ wroteY, viaY }));
          }
          // RED (14): an engine copy that MARKS FIRST and says after — a stop between the mark and the saying (the saying never comes)
          // leaves the line NEVER said: the next start finds the row marked
          {
            const RR14 = allowWorld(redEng([
              ["  try { feedPeerCard(session, { fromName: 'VibeSpace', kind: 'notification', text: owed.text, i18n: owed.i18n }); } catch { }\n  // r14373 THE ORDER, CHOSEN", "  if (owed.move) { const CH0 = holdersStore(); try { if (CH0 && typeof CH0.lineFed === 'function') CH0.lineFed(backend, bsid, owed.move).catch(() => { }); } catch { } }\n  try { feedPeerCard(session, { fromName: 'VibeSpace', kind: 'notification', text: owed.text, i18n: owed.i18n }); } catch { }\n  // r14373 THE ORDER, CHOSEN"],
              ['  if (owed.move) { const CH = holdersStore(); try {', '  if (false) { const CH = holdersStore(); try {'],
            ], 'owed-mark-first'));
            const G14 = guardOf(RR14.wb.eng, { ok: true, hold: 'h-r14' }), cards14 = [];
            try {
              const c14r = RR14.conv(uidC());
              await settle(atEnd(RR14, c14r.s, RR14.wall));
              let stopNow = 1;
              const rs14 = (wid) => ({ _webuiId: wid, backend: MBID, backendSessionId: c14r.s.backendSessionId, _historyLoaded: true, _normalizer: { injectPeerCard(card) { if (stopNow-- > 0) throw new Error('the hub stopped before the saying'); cards14.push(card); return {}; } } });
              RR14.wb.eng._boundLinesOwed.delete(c14r.s.backendSessionId);
              RR14.wb.eng.feedOwedLine(rs14('sb-r14a'));   // the mark lands, the saying never comes (the stop)
              for (let i = 0; i < 400 && !((CH.rowOf(MBID, c14r.s.backendSessionId) || {}).fed); i++) await new Promise((res) => setImmediate(res));
              RR14.wb.eng._boundLinesOwed.delete(c14r.s.backendSessionId);
              RR14.wb.eng.feedOwedLine(rs14('sb-r14b'));   // the next start
              ck('cut-move RED (14) an engine copy that marks FIRST and says after: a stop between the mark and the saying leaves the line NEVER said (the next start finds the row marked)', cards14.length === 0, JSON.stringify({ said: cards14.length }));
            } finally { G14.restore(); try { endWorld(RR14.wb); } catch { } }
          }
          // RED (19): an engine copy without round 345's compare — the same scene says the OLDER line into a conversation on a third account
          {
            const RR19 = allowWorld(redEng([['  { const m = _boundLinesOwed.get(bsid); if (m && m.move && row && Number(row.at) > 0 && Number(row.at) !== Number(m.move)) _boundLinesOwed.delete(bsid); }\n', '']], 'owed-older-line'));
            const G19 = guardOf(RR19.wb.eng, { ok: true, hold: 'h-r19' }), cards19r = [];
            try {
              const c19r = RR19.conv(uidC());
              await settle(atEnd(RR19, c19r.s, RR19.wall));
              const at19r = CH.rowOf(MBID, c19r.s.backendSessionId).at;
              await CH.beginMove(MBID, c19r.s.backendSessionId, { from: R.bHm, to: R.bSp, now: at19r + 1000 }); await CH.land(MBID, c19r.s.backendSessionId, {});
              RR19.wb.eng.feedOwedLine({ _webuiId: 'sb-r19r', backend: MBID, backendSessionId: c19r.s.backendSessionId, _historyLoaded: true, _normalizer: { injectPeerCard(card) { cards19r.push(card); return {}; } } });
              ck('cut-move RED (19) an engine copy without the compare: the same scene says the OLDER move\'s line into a conversation a person moved since', cards19r.length === 1, JSON.stringify({ said: cards19r.length }));
            } finally { G19.restore(); try { endWorld(RR19.wb); } catch { } }
          }
          // RED (15), run last (its start reads every row still carrying a field): a copy whose start owes the line again whatever the row
          // says (today's re-owing) — the same scene says it TWICE
          {
            const RR = allowWorld(redEng([['const lineSaidOrOwed = (row) => !!row && Number(row.at) > 0 && (row.fed === row.at || !!(row.owed && row.owed.move === row.at));', 'const lineSaidOrOwed = (row) => false;']], 'owed-line-twice'));
            const GR = guardOf(RR.wb.eng, { ok: true, hold: 'h-red' }), SGR = RR.wb.eng.spendGuard, noteR = SGR.note, cardsR = [];
            try {
              const cr = RR.conv(uidC()); let tr = 1;
              SGR.note = (o) => { if (tr-- > 0) throw new Error('the guard is down'); return noteR.call(SGR, o); };
              try { await settle(atEnd(RR, cr.s, RR.wall)); } finally { SGR.note = noteR; }
              const rsR = (wid) => ({ _webuiId: wid, backend: MBID, backendSessionId: cr.s.backendSessionId, _historyLoaded: true, _normalizer: { injectPeerCard(card) { cardsR.push(card); return {}; } } });
              RR.wb.eng.feedOwedLine(rsR('sb-rr1'));
              for (let i = 0; i < 400 && !((CH.rowOf(MBID, cr.s.backendSessionId) || {}).fed); i++) await new Promise((res) => setImmediate(res));
              RR.wb.eng._boundLinesOwed.delete(cr.s.backendSessionId);
              await quietB(() => RR.wb.eng.resumeCutMoves(Date.now()));
              RR.wb.eng.feedOwedLine(rsR('sb-rr2'));
              ck('cut-move RED (15) a copy whose start owes the line again whatever the row says (today\'s re-owing): the same scene says it TWICE', cardsR.length === 2, JSON.stringify({ said: cardsR.length }));
            } finally { GR.restore(); try { endWorld(RR.wb); } catch { } }
          }
        } finally { G.restore(); try { endWorld(R.wb); } catch { } }
      }
    } finally { CM.shared = realShared; }
  }
  endWorld(w);
  H.unregister(MBID);
}

// ── B-4373 UNIT B: THE POOL MARK's ONE HOME (主开发 r6902 — the memo's unit 3, its home ruled over the memo's) ─────────────────────
// src/server/pool-marks.js by its four laws: (2) a start never writes over a standing entry, an entry leaves only by the pool's own
// removal or the person's route; (3) a pool by its own id, never a display name; (4) a store that cannot be read HOLDS — refused by
// name, never «no mark». RED: a copy whose start writes over a standing entry
{
  console.log('— B-4373 unit B: the pool mark\'s home');
  const fsx = require('node:fs');
  const { scratch } = await import('./scratch.mjs');
  const dir = scratch('pool-marks'); fsx.rmSync(dir, { recursive: true, force: true }); fsx.mkdirSync(dir, { recursive: true });
  const PMk = require(path.resolve('src/server/pool-marks.js'));
  const quiet = { log() { }, warn() { } };
  const P1 = 'pool-0a1b2c3d4e5f', P2 = 'pool-ffeeddccbbaa', CV = '00000000-0000-4000-8000-0000000000aa', CV2 = '00000000-0000-4000-8000-0000000000bb';
  const pm = PMk.create({ dataDir: dir, writer: null, log: quiet });
  ck('unit B ① no file: no mark (the file is born by the first mark)', pm.markOf('antigravity', CV) === null && !fsx.existsSync(pm.file));
  ck('unit B ② a start writes its mark, read back by the conversation\'s own id; the file names the pool by its own id',
    pm.setMark('antigravity', CV, P1, { by: 'start', now: 1000 }) === true && pm.markOf('antigravity', CV).pool === P1 && JSON.parse(fsx.readFileSync(pm.file, 'utf8')).marks['antigravity:' + CV].pool === P1);
  ck('unit B ③ (law 2) a start NEVER writes over a standing entry', pm.setMark('antigravity', CV, P2, { by: 'start' }) === false && pm.markOf('antigravity', CV).pool === P1);
  ck('unit B ④ the person\'s route moves it to another pool and clears it («stay on this account»)',
    pm.setMark('antigravity', CV, P2, { by: 'person' }) === true && pm.markOf('antigravity', CV).pool === P2 && pm.markOf('antigravity', CV).by === 'person'
    && pm.setMark('antigravity', CV, null, { by: 'person' }) === true && pm.markOf('antigravity', CV) === null);
  let e3 = null; try { pm.setMark('antigravity', CV, 'Team', { by: 'person' }); } catch (e) { e3 = e; }
  ck('unit B ⑤ (law 3) an entry names a pool by its own id — a display name is refused by name', !!e3 && e3.code === 'not_a_pool');
  pm.setMark('antigravity', CV, P1, { by: 'start' }); pm.setMark('antigravity', CV2, P2, { by: 'start' }); pm.setMark('codex', CV, P1, { by: 'start' });
  ck('unit B ⑥ (law 2) a pool\'s OWN removal drops exactly its entries (two), the other pool\'s stays',
    pm.dropPool(P1) === 2 && pm.markOf('antigravity', CV) === null && pm.markOf('codex', CV) === null && pm.markOf('antigravity', CV2).pool === P2);
  const TORN = '{"v":1,"marks":{"antigravity:x';
  fsx.writeFileSync(path.join(dir, 'pool-marks.json'), TORN, 'utf8');
  const torn = PMk.create({ dataDir: dir, writer: null, log: quiet });
  let e4 = null; try { torn.markOf('antigravity', CV2); } catch (e) { e4 = e; }
  let e5 = null; try { torn.setMark('antigravity', CV2, P1, { by: 'person' }); } catch (e) { e5 = e; }
  const still = (() => { try { return fsx.readFileSync(path.join(dir, 'pool-marks.json'), 'utf8') === TORN; } catch { return false; } })();
  torn.stop();
  ck('unit B ⑦ (law 4) a torn home HOLDS: its read is refused by name (store_unread), never «no mark»; a change is refused, nothing written over it',
    !!e4 && e4.code === 'store_unread' && !!e5 && e5.code === 'store_unread' && still, { read: e4 && e4.code, change: e5 && e5.code, still });   // r7105 (should): the change's refusal by its NAME
  {
    const { mutantCopies: mc } = await import('./mutant-copy.mjs');
    const { anchored: an } = await import('./scratch.mjs');
    const src = fsx.readFileSync(path.resolve('src/server/pool-marks.js'), 'utf8');
    const R = mc('pool-marks-red', path.resolve('.')).load('src/server/pool-marks.js', an(src, "      if (by !== 'person' && was) return false;   // law 2: a start never writes over a standing entry\n", '', 'a start writes over'), 'start-over');
    const d2 = scratch('pool-marks-red'); fsx.rmSync(d2, { recursive: true, force: true }); fsx.mkdirSync(d2, { recursive: true });
    const r = R.create({ dataDir: d2, writer: null, log: quiet });
    r.setMark('antigravity', CV, P1, { by: 'person' }); r.setMark('antigravity', CV, P2, { by: 'start' });
    ck('unit B RED ③: a store whose start writes over a standing entry loses the person\'s pool', r.markOf('antigravity', CV).pool === P2);
  }
}

// THE POOL's NOTICES IN THE PAGE's LANGUAGE (主开发 r8329 / r8373): MOVED VERBATIM to the fast twin test-pool-auto-writers (主开发 r9033,
// the tier rule — the block's two dictionaries' load put this file over the fast bound: 9400 → 10046 ms alone, records 3197's pick form)

// ── AUTO-RESUME's ARMED CARD IN THE PAGE's LANGUAGE (主开发 r8373): its stored words stay the Chinese every release wrote; its template
// and params ride beside them (`peerI18n`); the zh row of each template IS that Chinese — the two held equal here, variant by variant
console.log('— the armed card in the page\'s language (r8373)');
{
  const { pathToFileURL } = require('node:url');
  const AR = require(path.resolve('src/server/auto-resume.js'));
  const APA2 = require(path.resolve('src/account-pool-auto.js'));
  const NW2 = await import(pathToFileURL(path.resolve('src/lib/notice-words.js')).href);
  const ZH2 = (await import(pathToFileURL(path.resolve('src/lib/i18n-zh.js')).href)).default, JA2 = (await import(pathToFileURL(path.resolve('src/lib/i18n-ja.js')).href)).default;
  const fill2 = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
  const tOf2 = (dict) => (k, p) => fill2(dict && dict[k] != null ? dict[k] : k, p);
  const keys = Object.values(AR.ARM_CARD_KEYS);
  ck(`r8373 the armed card: every one of its ${keys.length} templates has its zh and ja row`, keys.every((k) => ZH2[k] != null && JA2[k] != null));
  const now = Date.now(), R = now + 3 * 3600e3, R2 = now + 2 * 86400e3;
  const CASES = [
    ['switched to a usable account (Member B)', R, now, null],
    ['usage limit', R, now, { checking: { cli: '2.1.4', typicalMin: 5, boundMin: 20, n: 2, startedAt: 1 } }],
    ['usage limit', R, now, { kind: 'removed-member', member: { name: 'Member W' }, holdTo: { name: 'Member P' } }],
    ['usage limit', R, now, { kind: 'removed-member' }],
    ['usage limit', R, now, { kind: 'pool-waits', member: { name: 'Member W' }, holdTo: { name: 'Member P' } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'w', name: 'Member W', bucket: { label: '5h', resetsAt: R } }, rejector: { id: 'w', name: 'Member W', ownWall: { unknownWindow: true } } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'w', name: 'Member W', bucket: { label: '5h', resetsAt: R } }, rejector: { id: 'w', name: 'Member W', ownWall: { label: 'opus', resetsAt: R } } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'w', name: 'Member W' }, rejector: { id: 'w', name: 'Member W' } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'p', name: 'Member P', bucket: { label: '7d', resetsAt: R } }, rejector: { id: 'w', name: 'Member W', ownWall: { label: '5h', resetsAt: R }, floor: [{ label: '7d', remaining: 2.4, line: 5, resetsAt: R2 }] } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'p', name: 'Member P' } }],
    ['usage limit', R, now, { scope: 'account', until: { label: '5h', resetsAt: R } }],
    ['usage limit', R, now, null],
  ];
  const zhWhen = (ms) => new Date(ms).toLocaleString();   // the card's own instant words (armNoticeFor's fmt)
  const was = global.__vsCliCheckingNow; global.__vsCliCheckingNow = () => ({ cli: '2.1.4', startedAt: 1 });   // the check is running (liveCause keeps the checking variant)
  const drift = CASES.filter(([a, r, n, c]) => NW2.noticeWords({ text: '', i18n: APA2.i18nOfSaid(AR.armNoticeSaid(a, r, n, c)) }, tOf2(ZH2), { when: zhWhen }) !== AR.armNoticeFor(a, r, n, c));
  global.__vsCliCheckingNow = was;
  ck(`r8373 THE DRIFT GUARD: for each of ${CASES.length} variants the zh row filled from the card's tree IS the Chinese the card stores${drift.length ? ' — differs: ' + JSON.stringify(drift[0][3]) : ''}`, drift.length === 0);
  const enOne = NW2.noticeWords({ text: '', i18n: APA2.i18nOfSaid(AR.armNoticeSaid(...CASES[8])) }, tOf2(null), { when: zhWhen });
  ck('r8373 …and an English page says the card in English (no Chinese left): ' + enOne.slice(0, 120), !/[一-鿿]/.test(enOne) && /^Member W's 5h resets at .*, but its 7d has only 2% left \(under the 5% floor, counted as spent, resets .*\)\. The earliest usable member is Member P \(7d resets /.test(enOne));
  const { MessageManager } = require(path.resolve('src/message-manager.js'));
  const mm = new MessageManager('s-card');
  const i18n = APA2.i18nOfSaid(AR.armNoticeSaid(...CASES[0]));
  const msg = mm.injectPeerCard({ fromName: 'VibeSpace', kind: 'notification', text: AR.armNoticeFor(...CASES[0]), i18n });
  ck('r8373 the card keeps its Chinese words and carries its template beside them (`peerI18n`) through the conversation\'s view', !!msg && msg.content[0].text === AR.armNoticeFor(...CASES[0]) && !!msg.peerI18n && msg.peerI18n.key === AR.ARM_CARD_KEYS.switched && msg.peerI18n.params.name === 'Member B');
  const msg2 = mm.injectPeerCard({ fromName: 'VibeSpace', kind: 'notification', text: 'plain words' });
  ck('r8373 …a card with no template carries none (it draws its words, as before)', !!msg2 && msg2.peerI18n === undefined);
}

console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
