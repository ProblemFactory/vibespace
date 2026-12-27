// scripts/lib/own-access-world.mjs — THE ONE WORLD of test-notified-by-own-access, test-asleep-wake-held (row B-88d0), test-not-woken-names (row B-ea06; lane bl-fleet) and test-notify-save-stands (row B-88b4): one conversation the
// room, the account or a rule notifies, let in by its Task Group alone, over the channels' real engine (reading-wakes-world.mjs); the saves the hub takes, who has
// been woken, and a patched copy of the judge, or of the hub with it, for each red control. In-process: no port, no program, no vendor.
import { anchored } from '../scratch.mjs';
import { engineSource } from '../channels-engine-src.mjs';
import { readingWorld, sectionOf, FEED, ROOM, g, everyone, REPO } from './reading-wakes-world.mjs';

const J = JSON.stringify;
export const OTHERS = 'T-261222-others', ABOVE = 'T-261222-above', ME = { kind: 'agent', id: 'conv-far', name: 'far' }, MINE = 'agent:conv-far', NOT_ME = { kind: 'conversation', key: 'conv-far' };
export const may = (...who) => who.map((p) => ({ principal: p, authority: 'draft' }));
export const HERE = { kind: 'conversation', convId: ROOM }, ACCOUNT = { kind: 'account' }, RULE = { kind: 'pattern' }, OPS = { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] } };

export function ownAccessWorld({ name, ok }) {
  const world = readingWorld({ name, ok }), { src, text, M8, ENGINE, CREW, FREE, MEMBER, room } = world, part = sectionOf(ok);
  const JUDGE = 'src/channel-filter.js', NOW = src('channel-filter.js'), HUB = engineSource(REPO);
  const hubJudging = (judge, tag, hub = HUB) => M8.load(ENGINE, anchored(hub, "const F = require('../channel-filter.js');", `const F = require(${J(M8.write(JUDGE, judge, tag))});`, 'the hub with that judge', { count: 'any' }), `hub-${tag}`);
  const hubWith = (from, to, why) => M8.load(ENGINE, anchored(HUB, from, to, why), why.replace(/[^a-z]+/gi, '-'));
  /** the room, the account or a rule notifies conv-far, let in by its group alone; then `run`. `put` = a save the hub takes, `told(m)` = a message comes: who has been woken since the start, `waits()` = how many messages wait for conv-far, `stored()` = the group its notification came by, as kept */
  const waitsIn = (r) => ((r.eng.store.index.peek(`${FEED}/${ROOM}`) || {}).pending || []).filter((p) => p && p.for === MINE && !p.aside).length;
  const came = (run, { ENG, at = HERE, notify = 'wake', delivery = null, more = {} } = {}) => room({ 'conv-far': MEMBER, 'conv-near': FREE }, async (r) => {
    const put = async (where, lists) => { const s = await r.eng.setGrain(FEED, where, lists); if (!s || !s.ok) throw new Error(`NOT FORMED: a save the hub takes (${J(s).slice(0, 300)})`); return s; };
    if (at !== HERE) await put(HERE, { access: [], watchers: [] });
    const s = await put(at, { ...(at === RULE ? OPS : {}), access: may(g(CREW)), watchers: [{ principal: ME, notify, ...(delivery ? { delivery } : {}) }] }), there = at === RULE ? { kind: 'pattern', id: s.grain.id } : at, stored = () => ((r.eng.grainReadAt(FEED, r.there || there) || {}).stored || []).map((w) => w.via || 'by itself').join();
    if (stored() !== CREW) throw new Error(`NOT FORMED: its notification comes by its group (${stored()})`);
    return run(Object.assign(r, { put, there, stored, waits: () => waitsIn(r), left: () => r.landed('conv-far', FREE), told: async (m) => { await r.fresh([m]); return r.counts(); } }));
  }, { ENG, to: g(CREW), watchers: false, more });
  const OWN = { access: may(g(CREW), ME) }, ALL = { access: may(g(CREW), everyone) }, ofBoth = { groups: [CREW, OTHERS], inherited: [] }, ofOthers = { groups: [OTHERS], inherited: [] };
  return { ...world, part, JUDGE, NOW, HUB, hubJudging, hubWith, waitsIn, came, OWN, ALL, ofBoth, ofOthers };
}
