// THE MEASUREMENT SUITE's PREMISE (row B-98ea commit 2's cure, 主开发 r7358) — what scripts/test-browser-peer-driver.mjs reads before its
// first REAL driver command, as ONE function that its fast twin (scripts/test-browser-peer-driver-premise.mjs) reads over a FAKE driver.
// Box row 2033 fell in 1.4 s on a field of the keeper's record that does not exist (envPairs): a premise no run had witnessed.
// The pairs come the keeper's OWN way: src/browser-profiles.js attachedEnvFor over the record's cdpUrl (and its socketDir on the attach
// road only) — the keeper's lease answer (src/server/browser-keeper.js, `env: B.attachedEnvFor({ … })`), as test-browser-live ⑨ takes them.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const B = require('../../src/browser-profiles.js');
const S = require('../../src/browser-stream.js');

/** The keeper `kk` starts `profileId` → { v, rec, pairs, penv, why }: `why` is null when the premise stands, else what failed (words). */
export async function keeperLaunch({ kk, profileId, browserKey }) {
  let v = null;
  try { v = await kk.start(profileId, { why: 'heavy' }); } catch (e) { return { v: null, rec: null, pairs: null, penv: null, why: `the launch threw: ${String((e && e.message) || e).slice(0, 200)}` }; }
  if (!v || v.state !== 'ready') return { v, rec: null, pairs: null, penv: null, why: `the launch answered ${JSON.stringify(v).slice(0, 200)}` };
  const rec = ((kk._reg() || {}).browsers || {})[profileId] || null;
  if (!rec) return { v, rec: null, pairs: null, penv: null, why: 'the keeper keeps no record for the profile it launched' };
  const pairs = B.attachedEnvFor({ browserKey, profileId, cdpUrl: rec.cdpUrl, socketDir: rec.launch === 'attach' ? rec.socketDir : null });
  if (!Array.isArray(pairs) || !pairs.length) return { v, rec, pairs: null, penv: null, why: `the keeper's road hands no pairs (the record's cdpUrl ${JSON.stringify(rec.cdpUrl)}; its fields ${Object.keys(rec).join(', ')})` };
  const penv = { ...S.pairsToEnv(pairs), AGENT_BROWSER_CONFIG: kk.configFileFor({ ephemeral: false }), AGENT_BROWSER_JSON: '1' };
  return { v, rec, pairs, penv, why: null };
}
