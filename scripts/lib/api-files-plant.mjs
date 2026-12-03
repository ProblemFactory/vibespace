// THE AGENTS' FILES PLANT (row B-3774 (b), lane lg-providers, 主开发 r8092): ONE account's files on a hub's data folder, made BEFORE that
// hub boots by the PRODUCT's own doors in this process — never a file written by hand:
//   · the attachments kept for the account: the files door's own streamed `put` (the engine's writer), each body a stand-in;
//   · the files AGENTS fetched through the account's api door: the REAL raw-API door (src/server/channel-api.js) asked a streamed READ
//     per file, over a stand-in engine whose keep / read / existence ARE the real engine's, and a stand-in vendor body — NO CALL LEAVES
//     THE BOX (the stand-in `fetchFn` answers; nothing is sent anywhere). The door writes its own kept index; the files door the files.
// A PLANT, said as one: the pictures that stand on it are of a hub whose agents' files came this way (the conversations the agents
// asked from never existed on that hub — so every one is listed with the orphans).
// Its readers: scripts/test-channel-api-files-ui.mjs (heavy: a hub boots on it, the three surfaces are drawn) and its FAST TWIN,
// scripts/test-channel-api-stream.mjs ⑤ (the same plant on the stand-in adapter, the same fields read back in process — 主开发 r7403 (2)).
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const MB = 1048576;
/** What is planted, and the figures every reader expects of it. */
export const PLANT = Object.freeze({
  attachments: Object.freeze([
    Object.freeze({ conv: 'C0PLAN0001', msg: '1764720000.000100', att: 'F0PLAN0001', name: 'plan.pdf', mime: 'application/pdf', bytes: 3 * MB }),
    Object.freeze({ conv: 'C0PLAN0001', msg: '1764720060.000200', att: 'F0PLAN0002', name: 'budget.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', bytes: 2 * MB }),
  ]),
  agents: Object.freeze([
    Object.freeze({ agent: 'plant-agent-0001', sess: 'sess-9001-1764720000000', path: '/api/files.info', name: 'q3-report.pdf', mime: 'application/pdf', bytes: 2 * MB }),
    Object.freeze({ agent: 'plant-agent-0001', sess: 'sess-9001-1764720000000', path: '/api/files.info', name: 'roadmap.csv', mime: 'text/csv', bytes: 3 * MB }),
    Object.freeze({ agent: 'plant-agent-0002', sess: 'sess-9002-1764720000000', path: '/api/files.info', name: 'notes.txt', mime: 'text/plain', bytes: 1 * MB }),
  ]),
});
export const EXPECT = Object.freeze({
  kept: Object.freeze({ files: 2, bytes: 5 * MB }),
  agents: Object.freeze({ files: 3, bytes: 6 * MB }),
  orphans: Object.freeze({ conversations: 2, files: 3, bytes: 6 * MB }),
});
const quiet = { log() {}, info() {}, warn() {}, error() {} };
/** A stand-in body of `n` bytes, in 64 KiB chunks. */
const chunks = (n) => (async function* () { for (let left = n; left > 0; left -= 65536) yield Buffer.alloc(Math.min(65536, left), 7); })();
const stream = (n) => { let left = n; return new ReadableStream({ pull(ctl) { if (left <= 0) { ctl.close(); return; } const k = Math.min(65536, left); left -= k; ctl.enqueue(new Uint8Array(k).fill(7)); } }); };

/** Plant on `dataDir` with the code of `tree`. `eng`: a channels engine the caller made (it is not stopped here); else one is made on
 *  `dataDir` and stopped. `cred` = the account's id (its RECORD must exist on that engine — apiKeep keeps nothing for an account that
 *  is gone), `kind` = its folder kind, `row` = the raw-API row of the stand-in credential (Slack's by default). → { kept: [{id, name,
 *  mime, bytes}], attachments: n, root: the files door's root } — or it THROWS by name (a plant that did not form is never a picture). */
export async function plantAgentsFiles({ tree, dataDir, cred, kind, writer, eng = null, row = null, plant = PLANT, at = Date.now() }) {
  const ENG = require(path.join(tree, 'src/server/channels-engine.js'));
  const ORCH = require(path.join(tree, 'src/server/channel-api.js'));
  const ACL = require(path.join(tree, 'src/channel-acl.js'));
  const apiRow = row || require(path.join(tree, 'src/channels/slack.js')).API_ROW;
  const own = !eng;
  const e0 = eng || ENG.create({ dataDir, env: {}, broadcast: () => {}, log: quiet, liveSessions: () => [], serverSetting: () => undefined, autoSeams: { floorHold: async () => null } });
  try {
    let attachments = 0;
    for (const f of plant.attachments) {
      const r = await e0.store.files.put({ account: String(cred), kind, conv: f.conv, msg: f.msg, msgAt: at, att: f.att, name: f.name, mime: f.mime, stated: f.bytes, stream: chunks(f.bytes), bound: Infinity });
      if (!r || !r.landed) throw new Error(`the plant's attachment «${f.name}» did not land: ${JSON.stringify(r)}`);
      attachments++;
    }
    const st = { rows: [] };
    st.apiAccounts = () => [{ id: String(cred), kind, label: 'plant' }];
    st.apiGrants = () => st.rows;
    st.apiTierFor = (ctx, c) => ACL.effectiveApi(ctx, c, st.rows);
    st.setApiGrants = async (c, rows) => { st.rows = [...st.rows.filter((g) => g.scope.id !== c), ...rows]; return { ok: true, rows }; };
    st.apiCredential = (id) => (id === String(cred) ? { id, kind, api: apiRow, label: 'plant', source: 'channels', bearer: async () => 'plant-stand-in', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
    for (const k of ['apiStreamBound', 'apiKeep', 'apiFileOf', 'apiFileDrop', 'apiAccountKnown']) st[k] = (...a) => e0[k](...a);
    let next = null;
    const fetchFn = async () => next();   // the stand-in vendor: nothing is sent anywhere
    // no conversation lives in this process: each file is kept with its key and NO link — on the hub that boots on it, the one judge
    // (chat-attachments conversationVerdict) finds the key unlisted and unlinked: the plant's files are those of conversations that no longer exist
    const door = ORCH.create({ dataDir, engine: st, fetchFn, writer, log: quiet, conversations: { knownIds: async () => new Set(), linkOf: async () => null, located: async () => null } });
    try {
      const who = (id) => ({ kind: 'agent', id, name: id, groups: [] });
      await door.setTiers(String(cred), [...new Set(plant.agents.map((a) => a.agent))].map((id) => ({ principal: who(id), tier: 'read' })), { by: 'user' });
      const kept = [];
      for (const f of plant.agents) {
        next = () => new Response(stream(f.bytes), { status: 200, headers: { 'content-type': f.mime, 'content-disposition': `attachment; filename="${f.name}"` } });
        const r = await door.call(who(f.agent), { cred: String(cred), method: 'GET', path: f.path, query: [['file', 'F0PLANT']], stream: true, sess: f.sess });   // as the route asks: the hub's own session key (none of these lives on the booted hub)
        if (!r || !r.ok || !r.kept) throw new Error(`the plant's streamed read of «${f.name}» did not keep it: ${r && r.code} ${r && r.error}`);
        kept.push(r.kept);
      }
      return { kept, attachments, root: e0.store.files.root };
    } finally { try { door.close(); } catch { /* the plant's own door */ } }
  } finally { if (own) { try { e0.stop(); } catch { /* the plant's own engine */ } } }
}
