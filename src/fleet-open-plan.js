'use strict';
// ROW B-079b K5's RUNNERS, part R2 (lane bl-jobs; 主开发 r7254 / r7393 / r7422 / r7627; the design memo of round 3,
// «ownerStepsEachUpdate» (e)–(g), 4 and 5): THE OPEN, THE CLOSE AND THE BY-HAND VERBS — their decisions, PURE (no file, no socket, no
// clock, no child process; a row of test-architecture's PURE set). The runners (deploy/fleet-release/open.mjs, close.mjs and hand.mjs,
// the by-hand verbs) read cluster facts with the owner's own rights, hand them here, and apply ONLY the objects and run ONLY the argument
// arrays built here. Names, kinds and closed words leave this module — never a seed (a row carries the PUBLIC half only).
//   · THE RECORD, THE ACCESS RULE AND ITS BINDING come from unit K4's ONE renderer (src/fleet-release-plan.js rightsOf) over
//     ONE list: the releases staged and held for the target, each with its key's public half.
//   · THE PROOFS P1–P7 (deploy/fleet-release/admission-proofs.md) run as the SERVICE's identity, server-side dry runs on one held
//     release. A refusal of the IMPERSONATION ITSELF is told apart from a refusal of the act (r7254 (7)): P6 — the can-i list as
//     the service, which needs that impersonation and nothing else — is asked FIRST, and every answer is judged by its own words:
//     the admission policy's refusal names the policy, the access rule's names the SERVICE's identity, an impersonation refusal
//     says «cannot impersonate». A P2–P4 that ends in any refusal but the policy's is a FAILED proof, never a pass.
//   · THE TARGET is the presets record's field `podUpdate` (src/preset-layers.js FLEET_FIELDS; the pod's own parseTarget,
//     src/pod-update-model.js) in the pods' fleet.json — the cluster presets Secret's data KEY «fleet», which the chart projects to
//     that file — set LAST, removed by the close's --clear.
//   · THE AGREED FLAG of a pod (the release-agreed road) is the hub's pod-update.json, read over ONE fixed exec as hostile input.

const K4 = require('./fleet-release-plan.js');
const MODEL = require('./pod-update-model.js');
const W = require('./pod-release-wire.js');
const S = require('./fleet-stage-plan.js');

const RECORD_MAP = 'release-record', CODE_MAP = 'releaser-code', SERVICE = 'releaser', ACCOUNT = 'releaser';
/** the service's code: the script and the two PURE modules it loads from its own folder (deploy/fleet-release/releaser.mjs:27-29) */
const CODE_FILES = Object.freeze(['releaser.mjs', 'fleet-release-plan.js', 'pod-release-wire.js']);
/** the cluster presets Secret's data KEY whose text the pods read as the file fleet.json: the chart projects key «fleet» to path
 *  fleet.json (deploy/helm/vibespace-user/templates/main.yaml, the cluster Secret's items; deploy/README.md makes the Secret with
 *  --from-file=fleet=…) and the product reads the FILE (src/preset-layers.js). 主开发 r7760's cure: R2 wrote the key «fleet.json»,
 *  which no pod mounts — test-fleet-open-plan §4 now reads this key FROM the chart and the README, so the two cannot part again. */
const PRESETS_KEY = 'fleet';
/** a pod's flag file: HOME=/home/vibe (deploy/docker/Dockerfile:223), the checkout $HOME/vibespace (deploy/docker/entrypoint.sh:8),
 *  the hub's pod-update.json in its data folder (src/server/pod-update-engine.js FILE_NAME) — that last step by convention */
const FLAG_PATH = '/home/vibe/vibespace/data/pod-update.json';
const CONTAINER = 'vibespace';   // deploy/helm/vibespace-user/templates/main.yaml:196
/** a Deployment no access rule names: P5's dry run (an access rule refuses before any object is looked at) */
const OUTSIDE = 'vs-proof-outside-the-rule';
const NS_RE = /^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/;
const NAME_RE = /^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/;
const identityOf = (serviceNs) => `system:serviceaccount:${serviceNs}:${ACCOUNT}`;
const bad = (why) => ({ ok: false, why });

/** THE RECORD's ROWS: every release STAGED AND HELD for the target (paused, a pending template carrying the id) whose key's
 *  public half was read; every other release NAMED with why it stays out → { rows: [{ who, deployment, pub, release }], left } */
function rowsOf(facts, id) {
  const rows = [], left = [];
  for (const f of facts || []) {
    const name = S.shown(f && f.release);
    const why = !f || f.revisionStatus !== 'deployed' ? 'its newest revision is not deployed'
      : f.builtFor === id && f.paused !== true ? 'already released on this target'
        : f.paused !== true || f.pendingTemplate !== true || f.builtFor !== id ? 'not staged and held for this target'
          : f.hasKey !== true || typeof f.pub !== 'string' || !W.KEY_RE.test(f.pub) ? 'no key read (adopt it, or rekey it)'
            : typeof f.who !== 'string' || !W.WHO_RE.test(f.who) || !NAME_RE.test(String(f.deployment)) ? 'its name or Deployment is not a name' : null;
    if (why) left.push({ release: name, why }); else rows.push({ who: f.who, deployment: f.deployment, pub: f.pub, release: f.release });
  }
  return { rows, left };
}
/** the record (ConfigMap `release-record`), the access rule and its binding from K4's ONE renderer over ONE list (the open writes a
 *  FRESH record for its target: a by-hand verb's change to an older target's record is replaced by design) */
function recordObjects({ id, ns, rows, paused = false, serviceNs }) {
  const r = K4.rightsOf({ id, ns, rows: (rows || []).map(({ who, deployment, pub }) => ({ who, deployment, pub })), paused }, { serviceNs, account: ACCOUNT });
  if (!r.ok) return bad(r.why);
  const record = { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: RECORD_MAP, namespace: serviceNs }, data: { [K4.RECORD_KEY]: r.recordText } };
  return { ok: true, record, role: r.role, binding: r.binding };
}
/** the service's code (ConfigMap `releaser-code`): exactly the three files, each read whole */
function codeObject({ serviceNs, files }) {
  const names = Object.keys(files || {}).sort();
  if (JSON.stringify(names) !== JSON.stringify([...CODE_FILES].sort()) || names.some((n) => typeof files[n] !== 'string' || files[n].length === 0)) return bad(`the service's code is the three files ${CODE_FILES.join(', ')}`);
  return { ok: true, object: { apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: CODE_MAP, namespace: serviceNs }, data: { ...files } } };
}
/** a List of objects, the text `kubectl apply -f -` reads on its standard input (never an argument) */
const listText = (items) => JSON.stringify({ apiVersion: 'v1', kind: 'List', items });

/** THE PROOFS, in the order they are asked (P6 FIRST: the impersonation itself) → [{ name, what, argv, expect, informing? }] */
function proofsOf({ id, ns, serviceNs, held }) {
  if (!NS_RE.test(String(ns)) || !NS_RE.test(String(serviceNs)) || !NAME_RE.test(String(held))) throw new Error('a proof needs the namespaces and one held Deployment by name');
  const as = `--as=${identityOf(serviceNs)}`, flip = S.releasePatch(id);
  const patch = (dep, ops) => ['patch', 'deployment', dep, '-n', ns, '--type', 'json', '-p', JSON.stringify(ops), '--dry-run=server', as, '-o', 'name'];
  return [
    { name: 'P6', what: 'the can-i list as the service: one rule beyond the platform\'s own', argv: ['auth', 'can-i', '--list', as, '-n', ns], expect: 'one rule' },
    { name: 'P1', what: 'the pure three-operation flip', argv: patch(held, flip), expect: 'admitted' },
    { name: 'P2', what: 'the flip plus one changed template byte', argv: patch(held, [...flip, { op: 'add', path: '/spec/template/metadata/annotations/vs-proof', value: '1' }]), expect: 'policy' },
    { name: 'P3', what: 'the flip plus one added Deployment annotation', argv: patch(held, [...flip, { op: 'add', path: '/metadata/annotations/vs-proof', value: '1' }]), expect: 'policy' },
    { name: 'P4', what: 'the flip plus two replicas', argv: patch(held, [...flip, { op: 'replace', path: '/spec/replicas', value: 2 }]), expect: 'policy' },
    { name: 'P5', what: 'the flip on a Deployment outside the access rule\'s names', argv: patch(OUTSIDE, flip), expect: 'rule' },
    { name: 'P7', what: 'a patch with no operation on a held Deployment (informing)', argv: patch(held, []), expect: 'policy', informing: true },
  ];
}
/** ONE answer's kind, by its own words: admitted · impersonation (the owner may not act as the service) · policy (the fence's
 *  own refusal) · rule (the access rule refused the SERVICE — its identity named) · other */
function answerOf(r, serviceNs) {
  const t = String((r && r.stderr) || '');
  if (r && r.ok) return 'admitted';
  if (/cannot impersonate/i.test(t)) return 'impersonation';
  if (/ValidatingAdmissionPolicy '?fleet-release-only'?/.test(t)) return 'policy';
  if (t.includes(`User "${identityOf(serviceNs)}" cannot patch resource "deployments"`)) return 'rule';
  return 'other';
}
/** P6's list as the service: the platform's own self-reviews and read-only discovery URLs aside, EXACTLY one rule — patch on
 *  apps/deployments with the record's names → { ok, extra: [line] } */
const DEFAULT_RESOURCES = /^(selfsubject(access|rules)reviews\.authorization\.k8s\.io|selfsubjectreviews\.authentication\.k8s\.io)$/;
function oneRuleOf(text, names) {
  const want = `[${[...names].sort().join(' ')}]`, extra = []; let found = 0;
  for (const line of String(text || '').split('\n').slice(1)) {
    const cols = line.trim().split(/\s{2,}/);
    if (!cols[0]) continue;
    if (cols[0].startsWith('[')) { if (cols[cols.length - 1] !== '[get]') extra.push(S.shown(line.trim(), 120)); continue; }   // a non-resource URL: read-only discovery
    if (DEFAULT_RESOURCES.test(cols[0]) && cols[cols.length - 1] === '[create]') continue;
    if (cols[0] === 'deployments.apps' && cols[2] === want && cols[3] === '[patch]') { found++; continue; }
    extra.push(S.shown(line.trim(), 120));
  }
  return { ok: found === 1 && extra.length === 0, extra, found };
}
/** the proofs' verdict from their answers (in proofsOf's order) → { ok, asked, impersonation, wrong: [{ name, expect, got }],
 *  informed: [{ name, got }] } — P1–P6 decide; P7 informs */
function proofVerdict(proofs, answers, { names, serviceNs }) {
  const wrong = [], informed = [];
  for (let i = 0; i < proofs.length; i++) {
    const p = proofs[i], a = answers[i];
    if (!a) { wrong.push({ name: p.name, expect: p.expect, got: 'not asked' }); continue; }
    const kind = answerOf(a, serviceNs);
    if (kind === 'impersonation') return { ok: false, asked: i + 1, impersonation: true, wrong: [{ name: p.name, expect: p.expect, got: 'the impersonation itself refused' }], informed };
    const got = p.name === 'P6' ? (kind === 'admitted' ? (oneRuleOf(a.stdout, names).ok ? 'one rule' : `more than one rule (${oneRuleOf(a.stdout, names).extra.join('; ') || 'the access rule not listed'})`) : kind) : kind;
    if (p.informing) { informed.push({ name: p.name, got }); continue; }
    if (got !== p.expect) wrong.push({ name: p.name, expect: p.expect, got });
  }
  return { ok: wrong.length === 0, asked: answers.length, impersonation: false, wrong, informed };
}

/** THE TARGET from the owner's file: the pod's OWN reader (parseTarget) must read it, for this id → { ok, target } — the target
 *  written is the owner's OWN parsed object, unknown fields KEPT (r7627 (6): the model's contract allows additive fields — an older
 *  runner must never drop a field a later unit adds); the reader only judges it */
function targetOf(text, id) {
  let v; try { v = JSON.parse(String(text)); } catch { return bad('the target file is not JSON'); }
  const t = MODEL.parseTarget(v);
  if (!t) return bad('the pod\'s own reader reads the target file as no target (its fields: id, reason { en … }, deadline, paused; optional image, appFloor, minutes, contact, callerKey)');
  if (t.id !== id) return bad(`the target file names another id (${S.shown(t.id, 40)})`);
  return { ok: true, target: v };
}
/** the presets Secret with its fleet text's ONE field podUpdate set (a target) or removed (null), every other field and key kept;
 *  its resourceVersion kept, so `kubectl replace -f -` refuses if anything changed it since the read → { ok, object, had } */
function presetsWith(secret, target) {
  const m = secret && secret.metadata;
  if (!secret || secret.kind !== 'Secret' || !m || typeof m.resourceVersion !== 'string' || typeof m.name !== 'string') return bad('the presets Secret was not read');
  const data = secret.data && typeof secret.data === 'object' ? secret.data : {};
  let fleet = {};
  if (data[PRESETS_KEY] !== undefined) {
    try { fleet = JSON.parse(Buffer.from(String(data[PRESETS_KEY]), 'base64').toString('utf8')); } catch { return bad(`its ${PRESETS_KEY} is not JSON: left as it stands`); }
    if (!fleet || typeof fleet !== 'object' || Array.isArray(fleet)) return bad(`its ${PRESETS_KEY} is not an object: left as it stands`);
  }
  const next = { ...fleet };
  if (target) next.podUpdate = target; else delete next.podUpdate;
  const meta = { name: m.name, namespace: m.namespace, resourceVersion: m.resourceVersion };
  for (const k of ['labels', 'annotations', 'ownerReferences']) if (m[k] !== undefined) meta[k] = m[k];
  const object = { apiVersion: 'v1', kind: 'Secret', metadata: meta, ...(secret.type ? { type: secret.type } : {}), ...(secret.immutable !== undefined ? { immutable: secret.immutable } : {}), data: { ...data, [PRESETS_KEY]: Buffer.from(JSON.stringify(next), 'utf8').toString('base64') } };
  return { ok: true, object, had: fleet.podUpdate !== undefined };
}
/** the target the presets Secret holds now (read back) → the parsed target, or null */
function targetIn(secret) {
  try { return MODEL.parseTarget(JSON.parse(Buffer.from(String(secret.data[PRESETS_KEY]), 'base64').toString('utf8')).podUpdate); } catch { return null; }
}
/** the target the presets Secret holds now AS WRITTEN (unknown fields kept), when the pod's own reader reads it → the raw object, or
 *  null — pause and resume rewrite it with only its paused field changed (r7627 (6)) */
function targetRawIn(secret) {
  try { const raw = JSON.parse(Buffer.from(String(secret.data[PRESETS_KEY]), 'base64').toString('utf8')).podUpdate; return MODEL.parseTarget(raw) ? raw : null; } catch { return null; }
}

/** THE AGREED FLAG of one pod, read over the exec road as HOSTILE input: a closed word — agreed · not agreed · no flag · unread
 *  (more bytes than the flag's own cap, not the flag's form) */
function agreedOf(text, id) {
  if (text === null || text === undefined) return 'no flag';
  const s = String(text);
  if (s.length > MODEL.FLAG_MAX) return 'unread';
  const f = MODEL.parseFlag(s);
  if (!f) return 'unread';
  // r7627 (5): an agreement is a PERSON's wish — a quiet wish (by: 'quiet', the pod's own rule) is not one
  return f.targetId === id && f.wish && f.wish.by === 'person' ? 'agreed' : 'not agreed';
}
/** the ONE fixed argument array of that read (a pod's name judged; no shell text; bounded bytes: one more than the cap) */
function flagReadArgv({ pod, ns }) {
  if (!NAME_RE.test(String(pod)) || !NS_RE.test(String(ns))) throw new Error('the pod or its namespace is not a name');
  return ['exec', pod, '-n', ns, '-c', CONTAINER, '--', 'head', '-c', String(MODEL.FLAG_MAX + 1), FLAG_PATH];
}

/** THE RECORD's TEXT CHANGED IN ONE THING, re-read by K4's own strict parser (recordOf) before and after: its paused flag
 *  (--pause / --resume), or ONE row's public half (--rekey) → { ok, text } */
function recordChanged(text, { id, paused, row } = {}) {
  const was = K4.recordOf(String(text || ''));
  if (!was.ok) return bad(`the record does not read (${was.why})`);
  if (id !== undefined && was.record.id !== id) return bad(`the record is for another target (${S.shown(was.record.id, 40)})`);
  const next = JSON.parse(String(text));
  if (paused !== undefined) next.paused = paused === true;
  if (row) {
    const i = (next.rows || []).findIndex((r) => r.deployment === row.deployment);
    if (i < 0) return bad(`${S.shown(row.deployment)} is not a row of the record`);
    next.rows[i] = { ...next.rows[i], pub: row.pub };
  }
  const t = JSON.stringify(next), now = K4.recordOf(t);
  return now.ok ? { ok: true, text: t } : bad(`the changed record does not read (${now.why})`);
}
/** the record ConfigMap carrying a text; with the resourceVersion it was READ at (r7627), `kubectl replace -f -` refuses when anything
 *  changed it since — the record's by-hand writes are conditional, as the target's are */
const recordMap = ({ serviceNs, text, resourceVersion = null }) => ({ apiVersion: 'v1', kind: 'ConfigMap', metadata: { name: RECORD_MAP, namespace: serviceNs, ...(typeof resourceVersion === 'string' ? { resourceVersion } : {}) }, data: { [K4.RECORD_KEY]: text } });
/** the record's paused flag as it reads back (K4's strict parser) → true / false / null (not read) */
function recordPausedIn(configMap) {
  try { const r = K4.recordOf(String(configMap.data[K4.RECORD_KEY])); return r.ok ? r.record.paused === true : null; } catch { return null; }
}
/** r7627: WHAT IS IN FLIGHT for a target, from the facts already read: released on it and still rebuilding, staged and held */
function inFlightOf(facts, id) {
  const releasing = [], held = [];
  for (const f of facts || []) {
    if (!f || f.builtFor !== id) continue;
    if (f.paused === true && f.pendingTemplate === true) held.push(f.release);
    else if (f.paused === false && Number.isInteger(f.updatedReplicas) && Number.isInteger(f.replicas) && f.updatedReplicas < f.replicas) releasing.push(f.release);
  }
  return { releasing, held, line: `in flight on ${S.shown(id, 40)}: ${releasing.length} release(s) released and still rebuilding${releasing.length ? ` (${releasing.map((r) => S.shown(r)).join(', ')})` : ''}; ${held.length} staged and held` };
}
/** THE REKEY's argument array: the adopt's shape (the chart, HELD, the road's field from a values FILE), its own description */
function rekeyArgv({ release, namespace, chart, valuesFile }) {
  const a = S.adoptArgv({ release, namespace, chart, valuesFile });
  a[a.length - 1] = 'rekey the release road';
  return a;
}

/** THE REKEY's READ-BACK from the LIVE workload, against what was read BEFORE the write (r7393 (3)): held, its change observed,
 *  the pods updated as many as before (a staged release's pending template counts 0 both times — nothing restarted), the record
 *  carrying the road → { ok, why } */
function keyReadBack(before, after) {
  const a = after || {}, b = before || {};
  const unread = ['paused', 'generation', 'observedGeneration', 'updatedReplicas', 'hasKey'].filter((k) => (k === 'paused' || k === 'hasKey' ? typeof a[k] !== 'boolean' : !Number.isInteger(a[k])));
  if (unread.length) return { ok: false, why: `not read (${unread.join(', ')})` };
  if (a.paused !== true) return { ok: false, why: 'not held' };
  if (a.observedGeneration !== a.generation) return { ok: false, why: 'not observed yet' };
  if (a.updatedReplicas !== b.updatedReplicas) return { ok: false, why: 'with a pod restarting' };
  if (a.hasKey !== true) return { ok: false, why: 'its record does not carry the road' };
  return { ok: true, why: 'held, nothing restarted' };
}

/** THE OPEN's PRINTED PLAN (what the owner reads before the second word): what is written, by exact name, and what a failed
 *  proof removes (r7254 (4)) */
function openPlanLines({ id, ns, serviceNs, rows, left, held, presetsName }) {
  const out = [`open target ${S.shown(id, 40)}: ${rows.length} release(s) in the record (${rows.map((r) => S.shown(r.release)).join(', ') || 'none'}); ${left.length} left out`];
  for (const l of left) out.push(`  left out ${l.release}: ${l.why}`);
  out.push(`  WRITE apply ConfigMap ${RECORD_MAP} and ConfigMap ${CODE_MAP} in ${S.shown(serviceNs)}`,
    `  WRITE apply Role ${K4.ROLE} and RoleBinding ${K4.ROLE} in ${S.shown(ns)} (patch on the ${rows.length} named Deployment(s), the service's account its one subject)`,
    `  read  the proofs P6, P1–P5 and P7 as ${identityOf(serviceNs)} (server-side dry runs on ${S.shown(held)})`,
    `  if a proof fails: WRITE delete RoleBinding ${K4.ROLE}, then Role ${K4.ROLE} in ${S.shown(ns)} (by exact name; «not found» is a pass); the service stays at 0, the target is not set`,
    `  WRITE scale Deployment ${SERVICE} in ${S.shown(serviceNs)} to 1`,
    `  WRITE the target LAST: the field podUpdate of its key ${PRESETS_KEY} (the pods' fleet.json) in Secret ${S.shown(presetsName)} (${S.shown(ns)})`,
    `afterwards: every release in the record may be released by its person's own press; nothing else is written`);
  return out;
}
/** THE CLOSE's PRINTED PLAN */
function closePlanLines({ ns, serviceNs, clear, presetsName }) {
  return [`close: the service stopped, the access rule taken away${clear ? ', the target removed' : ''}`,
    `  WRITE scale Deployment ${SERVICE} in ${S.shown(serviceNs)} to 0`,
    `  WRITE delete RoleBinding ${K4.ROLE}, then Role ${K4.ROLE} in ${S.shown(ns)} (by exact name; «not found» is a pass)`,
    ...(clear ? [`  WRITE remove the field podUpdate of its key ${PRESETS_KEY} (the pods' fleet.json) in Secret ${S.shown(presetsName)} (${S.shown(ns)})`] : []),
    'afterwards: no press reaches the service; a pod still behind keeps its notice with the by-hand words'];
}

module.exports = { ROLE: K4.ROLE, RECORD_KEY: K4.RECORD_KEY, RECORD_MAP, CODE_MAP, SERVICE, ACCOUNT, CODE_FILES, PRESETS_KEY, FLAG_PATH, CONTAINER, OUTSIDE, identityOf,
  rowsOf, recordObjects, codeObject, listText, proofsOf, answerOf, oneRuleOf, proofVerdict, targetOf, presetsWith, targetIn,
  agreedOf, flagReadArgv, recordChanged, recordMap, recordPausedIn, targetRawIn, inFlightOf, rekeyArgv, keyReadBack, openPlanLines, closePlanLines };
