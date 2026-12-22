// THE OWNER's READ OF THE FLEET (row B-079b K5's runners, part R1; lane bl-jobs): the one read the stage and status commands share,
// with the owner's own rights, through the one child seam (./runner.mjs). It hands the PURE plan TYPED FACTS (src/fleet-manifest.js
// factsOf) and nothing else: a release's stored values carry its seed, so they are read into memory, judged and dropped — only the
// seed's PRESENCE leaves (hasKey). A read that failed leaves its facts UNREAD — a presence too (null, never «absent»; r7313 M1):
// the plan refuses that release by those names.
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
export const P = require(path.join(HERE, '..', '..', 'src', 'fleet-stage-plan.js'));
export const M = require(path.join(HERE, '..', '..', 'src', 'fleet-manifest.js'));
export const W = require(path.join(HERE, '..', '..', 'src', 'pod-release-wire.js'));
export const O = require(path.join(HERE, '..', '..', 'src', 'fleet-open-plan.js'));
export const A = require(path.join(HERE, '..', '..', 'src', 'fleet-accept-plan.js'));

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
/** ONE paged list (the given status flags) → { ok, rows, words, interrupted }. r7393 (1): a name that comes TWICE across the
 *  pages (the fleet changed during the read) refuses the read BY NAME — never two writes, never a raw error downstream */
function pagedList(run, namespace, flags, page, what) {
  const rows = [], seen = new Set();
  for (let p = 0; p < LIST_PAGES_MAX; p++) {
    const r = run('helm', ['list', '-n', namespace, ...flags, '--max', String(page), '--offset', String(p * page), '-o', 'json'], { act: `read the releases (helm list, ${what})` });
    const got = json(r);
    if (!Array.isArray(got)) return { ok: false, rows: [], words: r.words, interrupted: r.interrupted };
    for (const x of got.filter((y) => y && typeof y.name === 'string')) {
      if (seen.has(x.name)) return { ok: false, rows: [], words: `the list named ${P.shown(x.name)} twice across its pages (the fleet changed during the read) — read again` };
      seen.add(x.name); rows.push({ name: x.name, status: x.status });
    }
    if (got.length < page) return { ok: true, rows, words: r.words };
  }
  return { ok: false, rows: [], words: `the list did not end in ${LIST_PAGES_MAX} pages of ${page}` };
}
/** every release of the users' namespace → { ok, rows: [{ name, status }], words, interrupted }: every status asked BY NAME, then
 *  the tool's OWN default list once more (r7393 (1)) — helm 4 lists every status by default, so a release whose status answers
 *  to none of the six flags (helm's «unknown») is NAMED (its status refuses it downstream), never left out in silence; helm 3's
 *  default (deployed or failed) adds nothing, and NO helm 3 list shows an «unknown» release: its --all set leaves it out
 *  (pkg/action/list.go at v3.17.0, «const ListAll = ListDeployed | … | ListFailed», ListUnknown not among them) */
export function readReleases(run, namespace, { page = LIST_PAGE } = {}) {
  const asked = pagedList(run, namespace, LIST_STATUS_FLAGS, page, 'every status by name');
  if (!asked.ok) return asked;
  const own = pagedList(run, namespace, [], page, 'its own default');
  if (!own.ok) return own;
  const have = new Set(asked.rows.map((x) => x.name));
  return { ok: true, rows: [...asked.rows, ...own.rows.filter((x) => !have.has(x.name))], words: asked.words };
}
/** ONE release's facts: its stored values (in memory only) and its Deployment */
export function readFacts(run, namespace, row) {
  const vr = run('helm', ['get', 'values', row.name, '-n', namespace, '-o', 'json'], { act: `read ${row.name}'s stored values` }), values = json(vr);
  const user = values && typeof values.user === 'string' && /^[a-z0-9][a-z0-9-]{0,50}$/.test(values.user) ? values.user : null;
  const name = `${M.DEPLOYMENT_PREFIX}${user}`, dr = user ? run('kubectl', ['get', 'deployment', name, '-n', namespace, '-o', 'json'], { act: `read ${row.name}'s Deployment` }) : null;
  const facts = M.factsOf({ row, namespace, values, deployment: dr ? json(dr) : null }, P.classOf, (seed) => W.publicOfSeed(seed, crypto));   // the PUBLIC half only leaves (R2's record rows)
  // another chart's release: its values answered and name no user (the tool prints `null` for a release that was given none; a map or a list is no name), so no
  // Deployment was asked for. A word or a number the road takes for no name stays unread: a workspace of this chart may carry it
  if (vr.ok && (String(vr.stdout).trim() === 'null' || (!!values && typeof values === 'object' && (values.user === undefined || typeof values.user === 'object')))) return { ...facts, noUser: true };
  return O.notFound(dr, name) ? { ...facts, noDeployment: true } : facts;   // no workload at all: the open's plan and the agreed verb say so, and call it no read that failed
}
/** the whole fleet → { ok, facts: [...], words } */
export function readFleet(run, namespace) {
  const rel = readReleases(run, namespace);
  return { ok: rel.ok, facts: rel.rows.map((row) => readFacts(run, namespace, row)), words: rel.words, interrupted: rel.interrupted };
}
/** the pods of one release (by the chart's own instance label — a READ; nothing is ever removed by a label) */
export function readPods(run, namespace, user) {
  const list = json(run('kubectl', ['get', 'pods', '-n', namespace, '-l', `${M.INSTANCE_LABEL}=${user}`, '-o', 'json'], { act: `read ${user}'s pods` }));
  return list && Array.isArray(list.items) ? list.items : null;
}
/** a pod's own words: ready, its built-for id (a word judged by the model's form), the kubelet's waiting reason (a closed word) */
export function podWords(pod) {
  const ann = ((pod && pod.metadata) || {}).annotations || {}, st = (pod && pod.status) || {};
  const cs = Array.isArray(st.containerStatuses) ? st.containerStatuses : [];
  const ready = cs.length > 0 && cs.every((c) => c && c.ready === true);
  const waiting = cs.map((c) => c && c.state && c.state.waiting && c.state.waiting.reason).find((x) => typeof x === 'string');
  const builtFor = typeof ann[M.BUILT_FOR] === 'string' && P.ID_RE.test(ann[M.BUILT_FOR]) ? ann[M.BUILT_FOR] : null;
  return { ready, builtFor, reason: waiting && /^[A-Za-z]{1,40}$/.test(waiting) ? waiting : null };
}
/** R2: THE TARGET's PRESENCE — the field podUpdate in the presets Secret's key «fleet», the pods' fleet.json (its data stays in memory, never printed):
 *  true (a target the pod's own reader reads) / false (none, or the Secret not found) / null (the read failed) */
export function targetPresence(run, namespace, presetsName) {
  const r = run('kubectl', ['get', 'secret', presetsName, '-n', namespace, '-o', 'json'], { act: 'read the presets', timeoutMs: 30000 });
  if (!r.ok) return O.notFound(r, presetsName) ? false : null;
  const sec = json(r);
  return sec ? O.targetIn(sec) !== null : null;
}
/** 主开发 r7873: THE WINDOW the pods are asked in — the target's deadline (the presets the pods read, by the chart's key) and the
 *  record's end → { open: true / false / null (unread), deadline: ms | null, end: ms | null (none) | undefined (unread) } */
export function readWindow(run, { namespace, serviceNs = O.SERVICE_NS, presetsName = O.PRESETS_NAME }) {
  const sr = run('kubectl', ['get', 'secret', presetsName, '-n', namespace, '-o', 'json'], { act: 'read the presets', timeoutMs: 30000 }), sec = json(sr), t = sec ? O.targetIn(sec) : null;
  const open = sec ? t !== null : O.notFound(sr, presetsName) ? false : null;
  if (open !== true) return { open, deadline: null, end: null };
  const cr = run('kubectl', ['get', 'configmap', O.RECORD_MAP, '-n', serviceNs, '-o', 'json'], { act: 'read the record', timeoutMs: 30000 }), cm = json(cr);
  return { open, deadline: Date.parse(t.deadline), end: cm ? O.recordEndIn(cm) : O.notFound(cr, O.RECORD_MAP) ? null : undefined };
}
/** THE SERVICE's OWN DEPLOYMENT, one read → { service: true / false / null (not read), serviceReplicas, serviceReady } */
export function readService(run, serviceNs = O.SERVICE_NS) {
  const r = run('kubectl', ['get', 'deployment', O.SERVICE, '-n', serviceNs, '-o', 'json'], { act: 'read the service', timeoutMs: 30000 }), svc = json(r);
  return {
    service: svc ? true : O.notFound(r, O.SERVICE) ? false : null,   // told apart as every other presence (the R1 cure's scenes): «not found» is absent, a failed read is unread
    serviceReplicas: svc && svc.spec && Number.isInteger(svc.spec.replicas) ? svc.spec.replicas : null,
    serviceReady: svc ? (svc.status && Number.isInteger(svc.status.readyReplicas) ? svc.status.readyReplicas : 0) : null,   // R2: the open waits for it
  };
}
/** what stands outside the releases, PRESENCE only (R2's objects: read, never written here) — true / false / null (unread) */
export function readStanding(run, { namespace, serviceNs = O.SERVICE_NS, presetsName = null }) {
  const has = (args, act) => { const r = run('kubectl', [...args, '-o', 'name'], { act, timeoutMs: 30000 }); if (r.ok) return true; return O.notFound(r, args[2]) ? false : null; };   // args[2]: the name asked for
  const service = readService(run, serviceNs);
  return {
    record: has(['get', 'configmap', O.RECORD_MAP, '-n', serviceNs], 'read the record'),
    code: has(['get', 'configmap', O.CODE_MAP, '-n', serviceNs], 'read the code'),
    role: has(['get', 'role', O.ROLE, '-n', namespace], 'read the access rule'),
    binding: has(['get', 'rolebinding', O.ROLE, '-n', namespace], 'read its binding'),
    policy: has(['get', 'validatingadmissionpolicy', O.POLICY], 'read the fence'),
    policyBinding: has(['get', 'validatingadmissionpolicybinding', O.POLICY], 'read the fence\'s binding'),
    wayOut: has(['get', O.NETPOL, O.EGRESS_NAME, '-n', serviceNs], 'read the service\'s way out'),   // the rule an open makes (主开发 r15152, step two), whoever made this one
    ...service,
    ...(presetsName ? { target: targetPresence(run, namespace, presetsName) } : {}),
  };
}
/** THE SERVICE's WAY OUT TO THE CLUSTER's API (主开发 r15152, step two): the rules of its namespace, the labels its pods carry, the API's own service and the
 *  addresses behind it, read-only → the open's decision (O.wayOutPlan) and `interrupted`. The ONE reader of the open's plan, of its second look right before the
 *  write, and of the kit's rows (`rules`: a list of the rules the caller has just read) */
export function readWayOut(run, { serviceNs = O.SERVICE_NS, id = null, rules = null, timeoutMs = 30000 }) {
  const asks = O.wayOutReads(serviceNs), seen = { rules, pod: null, service: null, slices: null };
  let interrupted = null;
  for (const k of Object.keys(seen)) {
    if (!seen[k]) seen[k] = run('kubectl', asks[k], { act: `read the service's way out (${k})`, timeoutMs });
    if (seen[k].interrupted) { interrupted = seen[k].interrupted; break; }
  }
  return { ...O.wayOutPlan(seen, { serviceNs, id }), interrupted };
}
/** WHO ELSE HOLDS THE RIGHTS THE ROAD RESTS ON (B-079b step two, unit 1; 主开发 r15049): the cluster's access-rule objects, read whole and
 *  read-only, in memory — the ONE reader of holders.mjs, the kit's «read» and the open's plan; the ONE judge is O.holdersOf. Each list is
 *  asked, one's refusal never the others' → { unread, holders, platform, interrupted } */
export function readHolders(run, { namespace, serviceNs = O.SERVICE_NS, presetsName = O.PRESETS_NAME, timeoutMs = 30000 }) {
  const who = { ns: namespace, serviceNs, presetsName }, answers = {};
  let interrupted = null;
  for (const q of O.holderReads(who)) {
    const r = answers[q.key] = run('kubectl', q.argv, { act: `read ${q.list}`, timeoutMs });
    if (r.interrupted) { interrupted = r.interrupted; break; }
  }
  return { ...O.holdersOf(answers, who), interrupted };
}
