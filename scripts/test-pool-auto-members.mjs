// test-pool-auto-members — test-pool-auto's later sections, moved word for word, in their old order (B-7e49, 主开发 r11308; lane
// bl-tests-a, 2026-12-11), over the ONE world scripts/pool-auto-world.mjs: A LAPSED SUBSCRIPTION, THE PROVIDER (q-053 P0b), lane
// pool-silent-members ACCEPTANCE r2, B-4373 UNIT B (the pool mark's one home; its UNIT A, the member-bound pool: test-pool-auto-bound), and AUTO-RESUME's
// ARMED CARD IN THE PAGE's LANGUAGE. THE CUT (a section-clock probe, never lined): each section is an awaited block of its own, and
// from test-pool-auto's head these read only what the world holds.
import path from 'node:path';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this script runs on a temp home of its own before any of its code
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // B-ca30 (主开发 r13601 (2)): a red copy of the engine whose requires stay the tree's (the press module ONE)
import { anchored } from './scratch.mjs';
import { require, waitEverySave, decidePoolSwitch, poolBlockedNotice, pass, fail, ck, editAnchor, okAnchor, NOW, H, D, acct, members, run } from './pool-auto-world.mjs';   // THE ONE WORLD of the pool's suites (B-7e49, 主开发 r11308)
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
  const pworld = ({ cross = null, engMod = null, road = null, AM = AccountManager } = {}) => {   // road: B-87fd r6083 (f) — a restart road for the hub (else none, as before)
    const root = fsx.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AM({ dataDir });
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
    // THE POOL'S OWN PROVIDER IS ITS MEMBERS' (kb-bugfix-invariants «TWO NAMES FOR ONE SUBSCRIPTION»), with the REAL provider store, wired as the
    // hub wires it: a default that names nobody is decided from the pool's own provider, and two names for it made every member another
    // provider's, so the engine placed nobody and the store set the default onto the first on its list. A is at its limit, B has room.
    {
      const PST = require(path.resolve('src/server/provider-store.js')), AF = 'src/accounts.js', asrc = fsx.readFileSync(path.resolve(AF), 'utf8');
      const { mutantCopies: mcO } = await import('./mutant-copy.mjs'), { anchored: anchoredO } = await import('./scratch.mjs');
      const place = (AM) => {
        const w = pworld(AM ? { AM } : {}), ps = PST.create({ dataDir: path.dirname(w.cacheDir), vault: () => null, log: () => { }, catalogOf: (h) => (h === 'claude' ? [{ id: 'sonnet' }] : null) });
        w.am.setProviderLookup((acct) => ps.forAccount(acct), { clean: () => ps.readClean(), unread: () => ps.unread() });
        fsx.rmSync(w.am._poolLinkDir(w.am.get(w.Pl)), { recursive: true, force: true });
        const of = w.eng.providerIn(w.am.get(w.Pl)).providerOf, r = w.quiet(() => { const w2 = console.warn; console.warn = () => { }; try { return w.am.resolveForSpawn(w.Pl, 'claude', { chooseMember: (id, how) => w.eng.poolChooserForModel(id, { model: 'sonnet', ...how }) }); } finally { console.warn = w2; } });
        return { own: of(null).id, gone: of('sub-nobody-knows').id, members: [of(w.A).id, of(w.B).id], on: r.poolTarget === w.B ? 'B' : r.poolTarget === w.A ? 'A' : String(r.poolTarget) };
      };
      const now = place(null), red = place(waitEverySave(mcO('pool-own-name', path.resolve('.')).load(AF, anchoredO(anchoredO(asrc, 'const own = { backend: be }, p = this._providerRead(own); if (p) return p;', '', 'the road of its members'), "id: accountProviderId(own) || 'pv-'", "id: 'pv-'", 'the table of accounts'), 'a-name-of-its-own').AccountManager));
      ck('engine: with the real provider store the pool\'s own provider is its members\' — of nobody, and of a member nobody knows — and a default that names nobody is set onto the one with room', now.members.every((x) => x === now.own) && now.gone === now.own && now.on === 'B', J(now));
      ck('engine: RED — the program\'s own subscription by a name of its own (2.369.467): each member is another provider\'s, and the new conversation starts on the one at its limit', red.members.every((x) => x !== red.own) && red.on === 'A', J(red));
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
    const PK = 'pv-anthropic-subscription', QK = 'pv-deepseek';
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
        (o1.ranked || []).length === 2 && gateOf(o1.ranked.every((r) => r.provider === 'pv-anthropic-subscription')) && gateOf(o1.members) && o1.members[B1] === 'pv-deepseek' && o1.provider === 'pv-anthropic-subscription', J(o1));
      ck('M1 hub: …every link with its conversation\'s provider, and linkPaths (an OLDER daemon\'s only field) WITHOUT the DeepSeek conversation\'s link — an older daemon can never match it',
        gateOf((o1.links || []).some((l) => l.path === lt && l.provider === 'pv-deepseek')) && gateOf((o1.links || []).some((l) => l.path === ls && l.provider === 'pv-anthropic-subscription')) && gateOf(o1.linkPaths.includes(ls)) && !o1.linkPaths.includes(lt), J({ links: o1.links, linkPaths: o1.linkPaths }));
      const dv = SO.deviceFallback({ orders: o1, link: lt, currentDir: w1.am.subDir(B1), currentId: B1 });
      const ds2 = SO.deviceFallback({ orders: o1, link: ls, currentDir: w1.am.subDir(A1), currentId: A1 });
      ck('M1 hub → device: the pushed order, judged by the device\'s rule — the DeepSeek conversation stays (no-same-provider), the Claude one falls back to C', dv.next === null && dv.why === 'no-same-provider' && gateOf(ds2.next) && ds2.next.id === C1, J({ dv, ds2 }));
      // the one-provider pool's order: linkPaths = every link, as before
      const w0 = lworld({ members: [['Member A', null], ['Member B', null]] });
      w0.mk('s', w0.ids[0]); w0.mk('t', w0.ids[1]);
      await w0.eng.pushSealedOrders(w0.Pl); await tick();
      const o0 = w0.orders[w0.orders.length - 1] || {};
      ck('M1 hub: a ONE-provider pool\'s order keeps every link in linkPaths (as before) and the old ranked rows (+ the provider tag)', gateOf(o0.linkPaths) && o0.linkPaths.length === 2 && o0.ranked.length === 2 && verdictOf(o0.ranked.every((r) => r.id && r.dir && r.creds && r.provider === 'pv-anthropic-subscription')), J(o0));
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
          const atAsk = notes.length, asked = w.sent.map((x) => (typeof x === 'string' ? JSON.parse(x) : x)).filter((x) => x && x.type === 'pool-auto-switched').flatMap((x) => x.affected || []);   // B-4b27: counted when its page makes it, never at the ask
          w.quietly(() => { for (const t of asked) w.eng.takeRestartAsk(t.serverId, t.asked); });
          return { atAsk, card: !!c, moved: !!(ans && ans.moved), on: w.on('t'), sent: w.sent.length, unplaced: !!w.am.unplacedOf(w.Pl, 't'), asks, notes, B: Bx }; };
        const now = scene(null);
        ck('M2 r6716 K1: the restart of the conversation the person allowed is judged ONCE and counted ONCE, both under the member it lands on (B, handed by the restart), and ONE restart is sent', gateOf(now.card) && gateOf(now.moved) && now.on === 'B' && !now.unplaced && now.sent === 1 && now.asks.length === 1 && now.asks[0].ok === true && now.asks[0].key === now.B && now.atAsk === 0 && now.notes.length === 1 && now.notes[0] === now.B, J(now));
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
  const RR_OFF = (() => { const src = fs.readFileSync(path.resolve('src/run-reads.js'), 'utf8'); const needle = 'function ask(kind, p, fn) {\n'; if (src.split(needle).length !== 2) throw new Error('the run-reads ask needle moved'); const f = path.join(scr, 'run-reads-off.cjs'); fs.writeFileSync(f, editAnchor(editAnchor(src, needle, needle + '  return fn();\n', "src/run-reads.js"), "require('./kept-age.js')", `require(${JSON.stringify(path.resolve('src/kept-age.js'))})`, "src/run-reads.js")); return require(f); })();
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
