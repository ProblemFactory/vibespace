'use strict';
/**
 * THE FLEET RELEASE PLAN — PURE (row B-079b, unit K4; 主开发 r6839 / r6845; the design memo of round 3: «theForm» 5–8,
 * «fromThePressToThePodStanding» 4–5, «rightsExactly», «theSecondFence»). The decisions of the fleet's release service: the
 * ONE holder of the design's only standing right on a cluster (patch, on the staged Deployments' names, from open to close).
 * It requires only the wire (src/pod-release-wire.js, PURE): the service's script loads both from its mounted code. No file,
 * no socket, no clock and no crypto of its own: the script hands `now`, the record's text and the platform's answer.
 *
 *   THE RECORD     recordOf: the owner's `release-record` (one JSON key), strict — { v, ns, id, paused, rate?, actUntil?,
 *                  rows: [{ who, deployment, pub }] }; a refusal names its rule; a record that does not parse releases nothing
 *   THE DECISION   decide: for ONE request the wire already proved (its row, t, id), in the memo's order (e)–(i): the time
 *                  window and «newer than the last accepted», the target's id, paused (and the end date: «closed»), already
 *                  released for this id, the ceiling — or the ONE act
 *   THE ACT        actOf: PATCH apps/v1 deployments/<the row's Deployment> in <the record's namespace>, a JSON Patch of three
 *                  operations built from constants and the owner's record ONLY: nothing a pod said stands in the path or body
 *   THE ANSWER     afterAnswer: the platform's status → the closed reply, and the memory marked (released; «sent, unknown»)
 *   THE RIGHTS     rightsOf: the Role, its binding and the record from ONE list — refusing zero names (an empty resourceNames
 *                  means every Deployment of the namespace); egressOf: the network rule toward the cluster's API, both forms,
 *                  from the addresses handed in (the open reads them on the cluster; never in the tree)
 *
 * WHAT THE ACCESS RULES DO NOT BOUND, said where the right is rendered: a rule matches verb, group, resource and name, never a
 * field — by RBAC alone the holder may rewrite each named Deployment whole; the admission policy `fleet-release-only` (the
 * standing files, deploy/fleet-release/admission.yaml) narrows that to «let a prepared rebuild go», and the owner's open
 * proves it at every target. A patch answers the whole object: the holder reads each Deployment it releases.
 */
const W = require('./pod-release-wire.js');

/** THE BUILT-FOR MARK's NAME — lane bl-jobs's chart (K3) line, its exact string: the pod template's annotation that names the
 *  target the template was built for (no prefix: the chart has none). A JSON Pointer escapes it in the act's second test. */
const BUILT_FOR = 'vibespace-built-for';
const ROLE = 'fleet-release';            // the Role and its RoleBinding (one name: the owner's open writes both, close deletes both)
const RECORD_KEY = 'record.json';        // the one key of the `release-record` ConfigMap
const RECORD_KEYS = Object.freeze(['v', 'ns', 'id', 'paused', 'rate', 'actUntil', 'rows']);
const ROW_KEYS = Object.freeze(['who', 'deployment', 'pub']);
const LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;   // a namespace or a Deployment's name: a DNS label (63)
const ROWS_MAX = 5000;
const RATE_N_MAX = 1000, RATE_MINUTES_MAX = 1440;
/** THE SERVICE's OWN LOG WORDS — closed: a line for an ACT only (its outcome), the service's own states, and a COUNT a minute
 *  of the callers refused before any act (r6845 (d): a flood never fills a disk or buries the acts) */
const LOG_WORDS = Object.freeze(['released', 'maybe', 'not-staged', 'closed', 'gone', 'held',
  'started', 'record unreadable', 'past the end: close me', 'no platform address', 'credential unreadable', 'refused a minute', 'released again', 'not sent']);

const bad = (why) => Object.freeze({ ok: false, why });
const isPlain = (o) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype;
const onlyKeys = (o, keys) => Object.keys(o).every((k) => keys.includes(k));

/** the owner's record (the ConfigMap key's text) → { ok: true, record } (frozen) | { ok: false, why } */
function recordOf(text) {
  if (typeof text !== 'string' || !text.trim()) return bad('empty');
  let r;
  try { r = JSON.parse(text); } catch { return bad('not JSON'); }
  if (!isPlain(r)) return bad('not an object');
  if (!onlyKeys(r, RECORD_KEYS)) return bad('an unknown key');
  if (r.v !== 1) return bad('v is not 1');
  if (typeof r.ns !== 'string' || !LABEL_RE.test(r.ns)) return bad('no namespace');
  if (typeof r.id !== 'string' || !W.ID_RE.test(r.id)) return bad('the id is not a target id');
  if (typeof r.paused !== 'boolean') return bad('paused is not true or false');
  let rate = null;
  if (r.rate !== undefined) {
    if (!isPlain(r.rate) || !onlyKeys(r.rate, ['n', 'minutes'])) return bad('the ceiling is not { n, minutes }');
    if (!Number.isSafeInteger(r.rate.n) || r.rate.n < 1 || r.rate.n > RATE_N_MAX) return bad('the ceiling\'s n is not 1 to 1000');
    if (!Number.isSafeInteger(r.rate.minutes) || r.rate.minutes < 1 || r.rate.minutes > RATE_MINUTES_MAX) return bad('the ceiling\'s minutes are not 1 to 1440');
    rate = Object.freeze({ n: r.rate.n, minutes: r.rate.minutes });
  }
  let actUntil = null;
  if (r.actUntil !== undefined) {
    if (!Number.isSafeInteger(r.actUntil) || r.actUntil <= 0) return bad('the end date is not a time in milliseconds');
    actUntil = r.actUntil;
  }
  if (!Array.isArray(r.rows) || r.rows.length === 0) return bad('no rows');
  if (r.rows.length > ROWS_MAX) return bad('too many rows');
  const whos = new Set(), deps = new Set(), rows = [];
  for (const x of r.rows) {
    if (!isPlain(x) || !onlyKeys(x, ROW_KEYS)) return bad('a row is not { who, deployment, pub }');
    if (typeof x.who !== 'string' || !W.WHO_RE.test(x.who)) return bad('a row\'s name is not an instance name');
    if (typeof x.deployment !== 'string' || !LABEL_RE.test(x.deployment)) return bad('a row\'s Deployment is not a name');
    if (typeof x.pub !== 'string' || !W.KEY_RE.test(x.pub)) return bad('a row\'s key is not the base64 of 32 bytes');
    if (whos.has(x.who)) return bad('a name twice');
    if (deps.has(x.deployment)) return bad('a Deployment twice');
    whos.add(x.who); deps.add(x.deployment);
    rows.push(Object.freeze({ who: x.who, deployment: x.deployment, pub: x.pub }));
  }
  return Object.freeze({ ok: true, record: Object.freeze({ v: 1, ns: r.ns, id: r.id, paused: r.paused, rate, actUntil, rows: Object.freeze(rows) }) });
}
/** the record's row for a name (the wire's pubOf reads its key through this) → the row | null */
function rowOf(record, who) { return (record && record.rows.find((x) => x.who === who)) || null; }

/** THE SERVICE's MEMORY — for ONE target id: the rows released, the rows «sent, outcome unknown», the last time accepted per
 *  row, and the acts ON THE WIRE for the ceiling (r6930 F2: each send counts from the moment it is sent — in flight, answered
 *  200 or of an unknown outcome — and leaves the count only when the platform's answer says it did NOT land). A new id (the
 *  owner's next target) starts it empty; so does a restart of the service (it keeps no file). */
function memoryOf() { return { id: null, epoch: 0, released: new Set(), unknown: new Set(), last: new Map(), acts: [] }; }
/** a new target id empties the memory and opens a new EPOCH (r7018's should: A → B → A — an act out under the FIRST A never marks
 *  into the re-opened A) */
function forTarget(memory, record) {
  if (memory.id !== record.id) { memory.id = record.id; memory.epoch += 1; memory.released.clear(); memory.unknown.clear(); memory.last.clear(); memory.acts.length = 0; }
  return memory;
}
/** the reply's TEXT, from the wire's ONE builder (its closed lists; no word typed here) */
const refused = (code) => Object.freeze({ reply: W.buildReply({ state: 'refused', code }) });
const say = (state) => Object.freeze({ reply: W.buildReply({ state }) });

/** THE DECISION for ONE request the wire proved ({ who, id, t } — its signature held under the row's key) → { act: row } | { reply }.
 *  The memo's order, (e) to (i): the time, the id, paused / the end date, released already, the ceiling. */
function decide(memory, record, proven, now) {
  const row = rowOf(record, proven.who);
  if (!row) return refused('not-known');   // the wire proved it under a key the record no longer holds (a record changed between)
  forTarget(memory, record);
  // r6867: the last accepted time handed to the wire is a safe whole number (a proven `t`) or absent (null) — never anything else
  const last = memory.last.get(row.who);
  if (W.timeVerdict(proven.t, now, Number.isSafeInteger(last) ? last : null) !== 'ok') return refused('clock');
  memory.last.set(row.who, proven.t);
  if (proven.id !== record.id) return refused('not-the-target');
  if (record.paused) return refused('paused');
  if (record.actUntil !== null && now > record.actUntil) return refused('closed');   // r6845 (b): past the end nothing comes by waiting
  if (memory.released.has(row.who)) return say('released');
  if (record.rate) {
    const from = now - record.rate.minutes * 60000;
    while (memory.acts.length && memory.acts[0].at <= from) memory.acts.shift();
    if (memory.acts.length >= record.rate.n) return say('held');
  }
  memory.acts.push({ at: now, who: row.who });   // r6930 F2: counted while it is on the wire
  return Object.freeze({ act: row, sentAt: now, epoch: memory.epoch });
}
/** r7018's MUST: AN ACT IS COUNTED WHEN IT IS SENT — an act decided but NOT sent (the service answers it with nothing sent: the
 *  same pod's act still in flight, an address that is not one, a credential that cannot be read or carried) takes its own
 *  entry back, by the same exact match a «did not land» answer uses */
function unsent(memory, record, row, sentAt, epoch = null) {
  if (memory.id !== record.id || (epoch !== null && memory.epoch !== epoch)) return;
  const i = memory.acts.findIndex((x) => x.who === row.who && x.at === sentAt);
  if (i >= 0) memory.acts.splice(i, 1);
}

/** a JSON Pointer's reference token (RFC 6901): «~» → «~0», «/» → «~1» */
const pointerToken = (s) => String(s).replace(/~/g, '~0').replace(/\//g, '~1');
/** THE ONE ACT — from constants and the owner's record ONLY (the request's words never reach it) */
function actOf(record, row) {
  if (!LABEL_RE.test(record.ns) || !LABEL_RE.test(row.deployment)) throw new TypeError('not a namespace or a Deployment name');
  return Object.freeze({
    method: 'PATCH',
    path: `/apis/apps/v1/namespaces/${record.ns}/deployments/${row.deployment}`,
    contentType: 'application/json-patch+json',
    body: JSON.stringify([
      { op: 'test', path: '/spec/paused', value: true },
      { op: 'test', path: `/spec/template/metadata/annotations/${pointerToken(BUILT_FOR)}`, value: record.id },
      { op: 'replace', path: '/spec/paused', value: false },
    ]),
  });
}

/** THE PLATFORM's ANSWER → the closed reply and the log word, the memory marked. `status` is the HTTP status, or null for no
 *  answer (a timeout, a cut, a refused connection). Every status but 200 is «not released». */
function afterAnswer(memory, record, row, status, now, sentAt = null, epoch = null) {
  // r6930 F1: a reply is marked ONLY into the memory of ITS OWN target — an act in flight under the record read at its start
  // never moves the memory back to that old target (the new target's released set, last times and count stay whole)
  const own = memory.id === record.id && (epoch === null || memory.epoch === epoch);   // its own target AND its own opening of it
  const who = row.who;
  const notLanded = () => { if (own) unsent(memory, record, row, sentAt, epoch); };   // F2: it leaves the count
  if (status === 200) {
    if (own) { memory.released.add(who); memory.unknown.delete(who); }   // its send was counted when it left
    return Object.freeze({ ...say('released'), log: 'released' });
  }
  if (status === null || (Number.isInteger(status) && status >= 500)) {   // sent; it may have landed: the row's next ask sends it again
    if (own) memory.unknown.add(who);
    return Object.freeze({ ...say('maybe'), log: 'maybe' });
  }
  if (status === 422) {   // a test failed: not held, another id, or the fence said no — never retried by the service
    notLanded();
    if (own && memory.unknown.has(who)) return Object.freeze({ ...say('maybe'), log: 'maybe' });   // its earlier send may be the one that landed
    return Object.freeze({ ...refused('not-staged'), log: 'not-staged' });
  }
  notLanded();
  if (status === 404) return Object.freeze({ ...refused('gone'), log: 'gone' });
  if (status === 429) return Object.freeze({ ...say('held'), log: 'held' });   // the platform's own pacing: ask again
  return Object.freeze({ ...refused('closed'), log: 'closed' });   // 403 (the grant is off), 401 (the credential), any other: not released
}

/** THE ONE RENDERER: the Role, its RoleBinding and the record, from ONE list of staged rows. Refuses zero names (an empty
 *  resourceNames grants EVERY Deployment of the namespace), a name twice and a name off its pattern — by name, before any
 *  object exists. `serviceNs` / `account`: the service's own namespace and ServiceAccount (the owner's values). */
function rightsOf({ id, ns, rows, paused = false, rate, actUntil }, { serviceNs, account } = {}) {
  if (!Array.isArray(rows) || rows.length === 0) return bad('zero names: an empty name list grants every Deployment of the namespace');
  if (typeof serviceNs !== 'string' || !LABEL_RE.test(serviceNs)) return bad('no service namespace');
  if (typeof account !== 'string' || !LABEL_RE.test(account)) return bad('no service account');
  const text = JSON.stringify({ v: 1, ns, id, paused, ...(rate ? { rate } : {}), ...(actUntil ? { actUntil } : {}), rows: rows.map((x) => ({ who: x.who, deployment: x.deployment, pub: x.pub })) });
  const rec = recordOf(text);
  if (!rec.ok) return rec;
  const names = rec.record.rows.map((x) => x.deployment).sort();
  if (names.length === 0) return bad('zero names: an empty name list grants every Deployment of the namespace');
  const role = { apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'Role', metadata: { name: ROLE, namespace: rec.record.ns },
    rules: [{ apiGroups: ['apps'], resources: ['deployments'], verbs: ['patch'], resourceNames: names }] };
  const binding = { apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'RoleBinding', metadata: { name: ROLE, namespace: rec.record.ns },
    roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'Role', name: ROLE },
    subjects: [{ kind: 'ServiceAccount', name: account, namespace: serviceNs }] };
  return Object.freeze({ ok: true, role, binding, record: rec.record, recordText: text });
}

/** an IPv4 or IPv6 address (no mask) → its one-address CIDR | null */
function hostCidr(ip) {
  const s = String(ip || '');
  if (/^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])$/.test(s)) return `${s}/32`;
  if (ipv6Ok(s)) return `${s.toLowerCase()}/128`;
  return null;
}
/** r6930 F7: an IPv6 address in its text form, judged whole — eight groups of 1–4 hex, or fewer around ONE «::» (no zone, no
 *  embedded IPv4): «::::», «1:2:3» or «12345::» are no address */
function ipv6Ok(s) {
  if (!/^[0-9a-f:]{2,39}$/i.test(s)) return false;
  const dbl = s.split('::');
  if (dbl.length > 2) return false;
  const grp = (t) => (t === '' ? [] : t.split(':'));
  const parts = dbl.length === 2 ? [...grp(dbl[0]), ...grp(dbl[1])] : grp(s);
  if (!parts.every((g) => /^[0-9a-f]{1,4}$/i.test(g))) return false;
  return dbl.length === 2 ? parts.length <= 7 : parts.length === 8;
}
const portOk = (p) => Number.isSafeInteger(p) && p >= 1 && p <= 65535;
/** its object's name, said once: the open makes it, the close takes it away */
const EGRESS_NAME = 'releaser-egress';
/** THE EGRESS TOWARD THE CLUSTER's API (r6845 (2): rendered by the owner's commands, both forms) — what the open read
 *  { service: { ip, port }, endpoints: [{ ip, port }] } → the NetworkPolicy of the service's namespace, egress only to those
 *  addresses and ports | { ok: false, why }. Its addresses are the cluster's, never in the tree. */
function egressOf({ service, endpoints } = {}, { serviceNs, podLabel } = {}) {
  if (typeof serviceNs !== 'string' || !LABEL_RE.test(serviceNs)) return bad('no service namespace');
  if (!isPlain(podLabel) || Object.keys(podLabel).length !== 1) return bad('no pod label');
  const ends = [service, ...(Array.isArray(endpoints) ? endpoints : [])];
  if (!service || !Array.isArray(endpoints) || endpoints.length === 0) return bad('both forms: the Service address and at least one endpoint');
  const to = [];
  for (const e of ends) {
    const cidr = e && hostCidr(e.ip);
    if (!cidr || !portOk(e.port)) return bad('an address or a port is not one');
    to.push({ to: [{ ipBlock: { cidr } }], ports: [{ protocol: 'TCP', port: e.port }] });
  }
  return Object.freeze({ ok: true, policy: { apiVersion: 'networking.k8s.io/v1', kind: 'NetworkPolicy', metadata: { name: EGRESS_NAME, namespace: serviceNs },
    spec: { podSelector: { matchLabels: { ...podLabel } }, policyTypes: ['Egress'], egress: to } } });
}

module.exports = {
  BUILT_FOR, ROLE, EGRESS_NAME, RECORD_KEY, RECORD_KEYS, ROW_KEYS, LABEL_RE, ROWS_MAX, LOG_WORDS,
  recordOf, rowOf, memoryOf, decide, unsent, actOf, afterAnswer, rightsOf, egressOf, pointerToken, hostCidr, ipv6Ok,
};
