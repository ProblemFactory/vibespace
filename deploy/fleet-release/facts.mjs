// THE OWNER's READ OF THE FLEET (row B-079b K5's runners, part R1; lane bl-jobs): the one read the stage and status commands share,
// with the owner's own rights, through the one child seam (./runner.mjs). It hands the PURE plan TYPED FACTS (src/fleet-manifest.js
// factsOf) and nothing else: a release's stored values carry its seed, so they are read into memory, judged and dropped — only the
// seed's PRESENCE leaves (hasKey). A read that failed leaves its facts UNREAD — a presence too (null, never «absent»; r7313 M1):
// the plan refuses that release by those names.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
export const P = require(path.join(HERE, '..', '..', 'src', 'fleet-stage-plan.js'));
export const M = require(path.join(HERE, '..', '..', 'src', 'fleet-manifest.js'));
export const W = require(path.join(HERE, '..', '..', 'src', 'pod-release-wire.js'));

const json = (r) => { if (!r.ok) return null; try { return JSON.parse(r.stdout); } catch { return null; } };
/** THE LIST ASKS EVERY STATUS BY NAME (主开发 r7313 S4): a pending or failed release is refused by name, never skipped. helm 3
 *  (cmd/helm/list.go at v3.17.0) says «By default, it lists only releases that are deployed or failed.» and «Flags like
 *  '--uninstalled' and '--all' will alter this behavior.»; helm 4 (its list page at 4.3.1) has NO --all and «By default, it lists
 *  all releases in any status.» — both versions take these six flags, the set helm 3's --all stands for (no readme of the chart
 *  names a version). */
export const LIST_STATUS_FLAGS = Object.freeze(['--deployed', '--failed', '--pending', '--superseded', '--uninstalling', '--uninstalled']);
/** THE LIST's PAGE: both versions' help says «By default, up to 256 items may be returned.», «Setting '--max' to 0 will not return
 *  all results.» and «Pairing the '--max' flag with the '--offset' flag allows you to page through results.» — so the read pages,
 *  until a page comes back short, at most LIST_PAGES_MAX pages (a list that does not end is refused, never cut) */
export const LIST_PAGE = 256, LIST_PAGES_MAX = 64;
/** every release of the users' namespace → { ok, rows: [{ name, status }], words, interrupted } */
export function readReleases(run, namespace, { page = LIST_PAGE } = {}) {
  const rows = [];
  for (let p = 0; p < LIST_PAGES_MAX; p++) {
    const r = run('helm', ['list', '-n', namespace, ...LIST_STATUS_FLAGS, '--max', String(page), '--offset', String(p * page), '-o', 'json'], { act: 'read the releases (helm list)' });
    const got = json(r);
    if (!Array.isArray(got)) return { ok: false, rows: [], words: r.words, interrupted: r.interrupted };
    rows.push(...got.filter((x) => x && typeof x.name === 'string').map((x) => ({ name: x.name, status: x.status })));
    if (got.length < page) return { ok: true, rows, words: r.words };
  }
  return { ok: false, rows: [], words: `the list did not end in ${LIST_PAGES_MAX} pages of ${page}` };
}
/** ONE release's facts: its stored values (in memory only) and its Deployment */
export function readFacts(run, namespace, row) {
  const values = json(run('helm', ['get', 'values', row.name, '-n', namespace, '-o', 'json'], { act: `read ${row.name}'s stored values` }));
  const user = values && typeof values.user === 'string' && /^[a-z0-9][a-z0-9-]{0,50}$/.test(values.user) ? values.user : null;
  const deployment = user ? json(run('kubectl', ['get', 'deployment', `vibespace-${user}`, '-n', namespace, '-o', 'json'], { act: `read ${row.name}'s Deployment` })) : null;
  return M.factsOf({ row, namespace, values, deployment }, P.classOf);
}
/** the whole fleet → { ok, facts: [...], words } */
export function readFleet(run, namespace) {
  const rel = readReleases(run, namespace);
  return { ok: rel.ok, facts: rel.rows.map((row) => readFacts(run, namespace, row)), words: rel.words, interrupted: rel.interrupted };
}
/** the pods of one release (by the chart's own instance label — a READ; nothing is ever removed by a label) */
export function readPods(run, namespace, user) {
  const list = json(run('kubectl', ['get', 'pods', '-n', namespace, '-l', `app.kubernetes.io/instance=${user}`, '-o', 'json'], { act: `read ${user}'s pods` }));
  return list && Array.isArray(list.items) ? list.items : null;
}
/** a pod's own words: ready, its built-for id (a word judged by the model's form), the kubelet's waiting reason (a closed word) */
export function podWords(pod) {
  const ann = ((pod && pod.metadata) || {}).annotations || {}, st = (pod && pod.status) || {};
  const cs = Array.isArray(st.containerStatuses) ? st.containerStatuses : [];
  const ready = cs.length > 0 && cs.every((c) => c && c.ready === true);
  const waiting = cs.map((c) => c && c.state && c.state.waiting && c.state.waiting.reason).find((x) => typeof x === 'string');
  const builtFor = typeof ann['vibespace-built-for'] === 'string' && P.ID_RE.test(ann['vibespace-built-for']) ? ann['vibespace-built-for'] : null;
  return { ready, builtFor, reason: waiting && /^[A-Za-z]{1,40}$/.test(waiting) ? waiting : null };
}
/** what stands outside the releases, PRESENCE only (R2's objects: read, never written here) — true / false / null (unread) */
export function readStanding(run, { namespace, serviceNs = 'rollout-system' }) {
  const has = (args, act) => { const r = run('kubectl', [...args, '-o', 'name'], { act, timeoutMs: 30000 }); if (r.ok) return true; return /not ?found/i.test(r.stderr) ? false : null; };
  const svc = json(run('kubectl', ['get', 'deployment', 'releaser', '-n', serviceNs, '-o', 'json'], { act: 'read the service', timeoutMs: 30000 }));
  return {
    record: has(['get', 'configmap', 'release-record', '-n', serviceNs], 'read the record'),
    code: has(['get', 'configmap', 'releaser-code', '-n', serviceNs], 'read the code'),
    role: has(['get', 'role', 'fleet-release', '-n', namespace], 'read the access rule'),
    binding: has(['get', 'rolebinding', 'fleet-release', '-n', namespace], 'read its binding'),
    policy: has(['get', 'validatingadmissionpolicy', 'fleet-release-only'], 'read the fence'),
    policyBinding: has(['get', 'validatingadmissionpolicybinding', 'fleet-release-only'], 'read the fence\'s binding'),
    serviceReplicas: svc && svc.spec && Number.isInteger(svc.spec.replicas) ? svc.spec.replicas : null,
  };
}
