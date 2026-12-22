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
const M = require('./fleet-manifest.js');

const RECORD_MAP = 'release-record', CODE_MAP = 'releaser-code', SERVICE = 'releaser', ACCOUNT = 'releaser';
/** the service's pods, as every network rule selects them: releaser.yaml's pod template (pinned in test-fleet-open-plan §8) */
const POD_LABEL = Object.freeze({ 'app.kubernetes.io/name': SERVICE });
/** the service's code: the script and the two PURE modules it loads from its own folder (deploy/fleet-release/releaser.mjs:27-29) */
const CODE_FILES = Object.freeze(['releaser.mjs', 'fleet-release-plan.js', 'pod-release-wire.js']);
/** the cluster presets Secret's data KEY whose text the pods read as the file fleet.json: the chart projects key «fleet» to path
 *  fleet.json (deploy/helm/vibespace-user/templates/main.yaml, the cluster Secret's items; deploy/README.md makes the Secret with
 *  --from-file=fleet=…) and the product reads the FILE (src/preset-layers.js). 主开发 r7760's cure: R2 wrote the key «fleet.json»,
 *  which no pod mounts — test-fleet-open-plan §4 now reads this key FROM the chart and the README, so the two cannot part again. */
const PRESETS_KEY = 'fleet';
/** a pod's flag file: HOME=/home/vibe (deploy/docker/Dockerfile, its ENV HOME), the checkout $HOME/vibespace (deploy/docker/entrypoint.sh, APP),
 *  the hub's pod-update.json in its data folder (src/server/pod-update-engine.js FILE_NAME) — that last step by convention */
const FLAG_PATH = '/home/vibe/vibespace/data/pod-update.json';
const CONTAINER = 'vibespace';   // deploy/helm/vibespace-user/templates/main.yaml:196
/** a Deployment no access rule names: P5's dry run (an access rule refuses before any object is looked at) */
const OUTSIDE = 'vs-proof-outside-the-rule';
/** THE DEFAULT NAMES the owner's commands take (each a flag) and the fence's name (主开发 r7771: pinned in test-fleet-open-plan §8 —
 *  the service's namespace to deploy/fleet-release/namespace.yaml and releaser.yaml, the presets Secret to the chart's default, the
 *  fence to admission.yaml; the users' namespace has NO counterpart in the tree: it is on KIT_READS_FIRST) */
const USERS_NS = 'fleet-users', SERVICE_NS = 'rollout-system', PRESETS_NAME = 'vibespace-cluster-presets', POLICY = 'fleet-release-only';
/** THE NAMES AND WORDS WITH NO COUNTERPART IN THE TREE (主开发 r7771): only a real server, or the real tools, settle them. THE
 *  READER IS THE ACCEPTANCE KIT, unit K7 (deploy/fleet-release/accept.mjs, its own commit after this one): its «read» step reads
 *  EVERY row FIRST, read-only, before any write, and prints each «as the tree says» or «differs», word for word. Until K7 stands in
 *  the tree no command reads this list (r7935 (6): a comment never claims a check nobody runs). The one row a read cannot reach before the access rule stands (the fence's own refusal) is read by the open's proofs,
 *  which take the rule back on a wrong word, and says so. */
const KIT_READS_FIRST = Object.freeze([
  { name: 'the users\' namespace', assumed: `${USERS_NS} by default, or the owner's --namespace`, read: 'that it exists and holds the releases the list names', when: 'before any write' },
  { name: 'the access rule\'s refusal', assumed: `User "${'<the service>'}" cannot patch resource "deployments"`, read: 'an impersonated server-side dry run on a Deployment while no rule names it', when: 'before any write' },
  { name: 'the impersonation refusal', assumed: '«cannot impersonate» when your rights may not act as the service', read: 'the can-i list as the service: answered, or refused with these words', when: 'before any write' },
  { name: 'the can-i table', assumed: 'its header «Resources  Non-Resource URLs  Resource Names  Verbs» and the platform\'s default rows only', read: 'the can-i list as the service before any rule', when: 'before any write' },
  { name: 'an absent object', assumed: '«(NotFound)», the server\'s own word, in a get\'s refusal', read: `a get of ConfigMap ${RECORD_MAP} before the open`, when: 'before any write' },
  { name: 'a changed object', assumed: '«conflict» or «has been modified» when a replace carries an older resourceVersion', read: 'a server-side dry-run replace of the presets with an older resourceVersion', when: 'before any write' },
  { name: 'the release tool\'s list', assumed: 'the six status flags, --max and --offset; JSON rows with name and status', read: 'the tool\'s own list help, and one list as JSON', when: 'before any write' },
  { name: 'the log read', assumed: 'logs deployment/<name> with -c, --tail and --limit-bytes', read: 'the command-line tool\'s own logs help', when: 'before any write' },
  { name: 'the fence\'s refusal', assumed: `ValidatingAdmissionPolicy '${POLICY}' named in the refusal`, read: 'the proofs P2–P4 as the service', when: 'inside the open\'s own proofs (the access rule must stand; a wrong word takes it back)' },
]);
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
      : f.noUser === true ? S.NO_USER
      : f.noDeployment === true ? 'no Deployment stands'
      : typeof f.paused !== 'boolean' ? 'its Deployment was not read'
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
function recordObjects({ id, ns, rows, paused = false, serviceNs, rate = null, actUntil = null }) {
  const r = K4.rightsOf({ id, ns, rows: (rows || []).map(({ who, deployment, pub }) => ({ who, deployment, pub })), paused, ...(rate ? { rate } : {}), ...(actUntil ? { actUntil } : {}) }, { serviceNs, account: ACCOUNT });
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

/** ONE DRY PATCH AS THE SERVICE (主开发 r15290 (3)) → { argv, input }. The object goes in on standard input, a stub of four fields, never by its name
 *  among the arguments: the client GETS an object it is given by name before it patches it (kubectl pkg/cmd/patch/patch.go RunPatch; cli-runtime
 *  pkg/resource/builder.go Do, visitor.go RetrieveLazy). The access rule grants patch alone, so that answer is «cannot get resource», and proves
 *  nothing. An object that came from input is never asked for: its patch alone goes out, as the service's own call does (releaser.mjs) */
function patchAs({ dep, ns, serviceNs, ops }) {
  return { argv: ['patch', '-f', '-', '-n', ns, '--type', 'json', '-p', JSON.stringify(ops), '--dry-run=server', `--as=${identityOf(serviceNs)}`, '-o', 'name'],
    input: JSON.stringify({ apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: dep, namespace: ns } }) };
}
/** THE PROOFS, in the order they are asked (P6 FIRST: the impersonation itself) → [{ name, what, argv, input?, expect, informing? }] */
function proofsOf({ id, ns, serviceNs, held }) {
  if (!NS_RE.test(String(ns)) || !NS_RE.test(String(serviceNs)) || !NAME_RE.test(String(held))) throw new Error('a proof needs the namespaces and one held Deployment by name');
  const flip = S.releasePatch(id), patch = (dep, ops) => patchAs({ dep, ns, serviceNs, ops });
  return [
    { name: 'P6', what: 'the can-i list as the service: one rule beyond the platform\'s own', argv: ['auth', 'can-i', '--list', `--as=${identityOf(serviceNs)}`, '-n', ns], expect: 'one rule' },
    { name: 'P1', what: 'the pure three-operation flip', ...patch(held, flip), expect: 'admitted' },
    { name: 'P2', what: 'the flip plus one changed template byte', ...patch(held, [...flip, { op: 'add', path: '/spec/template/metadata/annotations/vs-proof', value: '1' }]), expect: 'policy' },
    { name: 'P3', what: 'the flip plus one added Deployment annotation', ...patch(held, [...flip, { op: 'add', path: '/metadata/annotations/vs-proof', value: '1' }]), expect: 'policy' },
    { name: 'P4', what: 'the flip plus two replicas', ...patch(held, [...flip, { op: 'replace', path: '/spec/replicas', value: 2 }]), expect: 'policy' },
    { name: 'P5', what: 'the flip on a Deployment outside the access rule\'s names', ...patch(OUTSIDE, flip), expect: 'rule' },
    { name: 'P7', what: 'a patch with no operation on a held Deployment (informing)', ...patch(held, []), expect: 'policy', informing: true },
  ];
}
/** what a failed call SAID, a warning apart: a policy that only warns prints its whole message above whatever became of the call */
const errText = (r) => String((r && r.stderr) || '').split('\n').filter((l) => !/^Warning: /.test(l)).join('\n');
/** ONE answer's kind, by its own words: admitted · impersonation (the owner may not act as the service) · policy (the fence's
 *  own refusal) · rule (the access rule refused the SERVICE — its identity named) · other */
function answerOf(r, serviceNs) {
  const t = errText(r);
  if (r && r.ok) return 'admitted';
  if (/cannot impersonate/i.test(t)) return 'impersonation';
  if (/ValidatingAdmissionPolicy '?fleet-release-only'?/.test(t)) return 'policy';
  if (t.includes(`User "${identityOf(serviceNs)}" cannot patch resource "deployments"`)) return 'rule';
  return 'other';
}
/** P6's list as the service: the platform's own self-reviews and read-only discovery URLs aside, EXACTLY one rule — patch on
 *  apps/deployments with the record's names (`names` null: not known, any named one may be the rule; what stands beside it is still judged). The client breaks
 *  a rule down before it prints it: ONE ROW FOR EACH NAME, so the names of the rows are taken together → { ok, extra: [line], kinds: [words], missing: [name], found }.
 *  A rule that names nothing is a right over EVERY one: never the rule. `kinds`: each surplus line without the names of the objects it is for (how many alone) */
const DEFAULT_RESOURCES = /^(selfsubject(access|rules)reviews\.authorization\.k8s\.io|selfsubjectreviews\.authentication\.k8s\.io)$/;
function oneRuleOf(text, names) {
  const want = names && new Set(names), seen = new Set(), extra = [], kinds = [];
  const beyond = (line, cols) => {
    const n = cols.length === 4 ? cols[2].replace(/^\[|\]$/g, '').split(' ').filter(Boolean).length : 0;
    extra.push(S.shown(line.trim(), 120)); kinds.push(`${S.shown(cols[0], 80)}: ${cols[cols.length - 1].replace(/[^a-z* ]/gi, '').slice(0, 120)}${n ? `, for ${n} name(s)` : ''}`);
  };
  for (const line of String(text || '').split('\n').slice(1)) {
    const cols = line.trim().split(/\s{2,}/);
    if (!cols[0]) continue;
    if (cols[0].startsWith('[')) { if (cols[cols.length - 1] !== '[get]') beyond(line, cols); continue; }   // a non-resource URL: read-only discovery
    if (DEFAULT_RESOURCES.test(cols[0]) && cols[cols.length - 1] === '[create]') continue;
    const own = cols[0] === 'deployments.apps' && cols[3] === '[patch]' ? cols[2].replace(/^\[|\]$/g, '').split(' ').filter(Boolean) : [];
    if (own.length > 0 && own.every((n) => !want || want.has(n))) { for (const n of own) seen.add(n); continue; }
    beyond(line, cols);
  }
  const missing = want ? [...want].filter((n) => !seen.has(n)).sort() : [];
  return { ok: seen.size > 0 && missing.length === 0 && extra.length === 0, extra, kinds, missing, found: seen.size };
}
/** the can-i table's header, as the client prints it, and a table's own first line cut into its columns (two spaces or more apart). The first line is
 *  dropped before the rows are read: where it is no header it is a right nobody looked at */
const CANI_HEADER = Object.freeze(['Resources', 'Non-Resource URLs', 'Resource Names', 'Verbs']);
const headerOf = (text) => String(text || '').split('\n')[0].trim().split(/\s{2,}/);
const headed = (text) => JSON.stringify(headerOf(text)) === JSON.stringify(CANI_HEADER);
/** what such a table holds instead of the one rule, by kind: something beside it, or not the whole of it */
const ruleKind = (one) => (one.ok ? 'one rule' : one.extra.length ? 'more than one rule' : 'not the whole rule');
/** what is wrong with the table, in words: each surplus line, and the access rule that is not listed or leaves a name out */
const besideOf = (one) => [...one.extra, ...(!one.found ? ['the access rule not listed'] : one.missing.length ? [`the access rule does not name ${one.missing.join(' ')}`] : [])].join('; ');
/** the proofs' verdict from their answers (in proofsOf's order) → { ok, asked, impersonation, wrong: [{ name, expect, got }],
 *  informed: [{ name, got }] } — P1–P6 decide; P7 informs */
function proofVerdict(proofs, answers, { names, serviceNs }) {
  const wrong = [], informed = [];
  for (let i = 0; i < proofs.length; i++) {
    const p = proofs[i], a = answers[i];
    if (!a) { wrong.push({ name: p.name, expect: p.expect, got: 'not asked' }); continue; }
    const kind = answerOf(a, serviceNs);
    if (kind === 'impersonation') return { ok: false, asked: i + 1, impersonation: true, wrong: [{ name: p.name, expect: p.expect, got: 'the impersonation itself refused' }], informed };
    const one = p.name === 'P6' && kind === 'admitted' ? oneRuleOf(a.stdout, names) : null;
    const got = !one ? kind : !headed(a.stdout) ? `its header differs (${S.shown(headerOf(a.stdout).join(' · '), 120)})` : one.ok ? ruleKind(one) : `${ruleKind(one)} (${besideOf(one)})`;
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
/** that read failed because the pod holds NO such file, by the reader's own word (`head`, in the pod). A client says «no such file» of its OWN files */
const noFlag = (r) => !!r && !r.ok && /^head: .*no such file or directory\s*$/im.test(String(r.stderr || ''));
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
/** 主开发 r7873: the record's END (actUntil, ms) — the end of the window in which the service releases (the quiet road included);
 *  null when none is set; undefined when the record does not read */
function recordEndIn(configMap) {
  try { const r = K4.recordOf(String(configMap.data[K4.RECORD_KEY])); return r.ok ? r.record.actUntil : undefined; } catch { return undefined; }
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
function openPlanLines({ id, ns, serviceNs, rows, left, held, presetsName, wayOut = [] }) {
  const out = [`open target ${S.shown(id, 40)}: ${rows.length} release(s) in the record (${rows.map((r) => S.shown(r.release)).join(', ') || 'none'}); ${left.length} left out`];
  for (const l of left) out.push(`  left out ${l.release}: ${l.why}`);
  out.push(`  WRITE apply ConfigMap ${RECORD_MAP} and ConfigMap ${CODE_MAP} in ${S.shown(serviceNs)}`,
    `  WRITE apply Role ${K4.ROLE} and RoleBinding ${K4.ROLE} in ${S.shown(ns)} (patch on the ${rows.length} named Deployment(s), the service's account its one subject)`,
    `  read  the proofs P6, P1–P5 and P7 as ${identityOf(serviceNs)} (server-side dry runs on ${S.shown(held)})`,
    `  if a proof fails: WRITE delete RoleBinding ${K4.ROLE}, then Role ${K4.ROLE} in ${S.shown(ns)} (by exact name; «not found» is a pass); the service stays at 0, the target is not set`,
    ...wayOut,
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
    `  WRITE delete NetworkPolicy ${K4.EGRESS_NAME} in ${S.shown(serviceNs)} (the service's way out to the cluster's API; by exact name, only one an open made; «not found» is a pass)`,
    ...(clear ? [`  WRITE remove the field podUpdate of its key ${PRESETS_KEY} (the pods' fleet.json) in Secret ${S.shown(presetsName)} (${S.shown(ns)})`] : []),
    'afterwards: no press reaches the service; a pod still behind keeps its notice with the by-hand words'];
}
/** the close's LAST WORD, from what it FOUND ({ service, rolebinding, role, wayOut?, target? } — true: it stood and is taken away; false: the server named it
 *  absent; `wayOut`: 'gone' | 'stood', an open's rule that was there; `noSecret`: the presets Secret itself does not stand). «CLOSED» only when something stood: a close of another cluster
 *  finds nothing and says so (and `stood` ends that close 1). One namespace mistyped finds HALF: the word CLOSED then asks after the name of the half
 *  that found nothing — whether it is the namespace of the OPEN, for the kit closes a test namespace, never the people's */
const stood = (found) => Object.values(found).some(Boolean);
function closedWords(found, { ns, serviceNs, presetsName = PRESETS_NAME, noSecret = false }) {
  const users = S.shown(ns), svc = S.shown(serviceNs), presets = S.shown(presetsName), both = found.role && found.rolebinding;
  const right = both ? 'the access rule and its binding gone' : !found.role && !found.rolebinding ? `no access rule and no binding stood in ${users}` : found.role ? `the access rule gone, no binding stood in ${users}` : `the binding gone, no access rule stood in ${users}`;
  const target = found.target === undefined ? 'the target not looked at (--clear removes it)' : found.target ? 'the target removed' : noSecret ? `no presets Secret ${presets} stood in ${users}` : `no target stood in the presets Secret ${presets}`;
  const words = [found.service ? 'the service at zero' : `no service stood in ${svc}`, right, ...(found.wayOut === 'gone' ? ['the service\'s way out gone'] : []), target].join(', ');
  const ask = [...(found.service || found.wayOut ? [] : [`is ${svc} the service's namespace?`]), ...(found.role || found.rolebinding || found.target ? [] : [`is ${users} the namespace of the open?`]), ...(noSecret ? [`is ${presets} the presets Secret?`] : [])];
  return stood(found) ? `CLOSED: ${words}${ask.length ? ` — check: ${ask.join(' ')}` : ''}` : `NOTHING STOOD: ${words} — is this the cluster, and are these the namespaces, of the open?`;
}

// ── THE TARGET BUILDER (主开发 r7760 (1c)): the owner types the days, the minutes and a reason file; the stage WRITES the target file
// and prints it for the owner to read; the open takes that file as written. Nobody writes the target by hand.
const DAYS_MAX = 60;
/** the reason file's bound in bytes (three languages of REASON_MAX code points each, JSON-escaped, fit with room) */
const REASON_FILE_MAX = 8192;
/** a target file read back at a re-run: its bound in bytes */
const TARGET_FILE_MAX = 65536;
/** the owner's words → the target the pod's OWN reader takes (src/pod-update-model.js parseTarget) → { ok: true, target, text } |
 *  { ok: false, why }. The deadline is `days` whole days from `now` (UTC, to the second); paused false. The reason file is JSON
 *  { "en": …, "zh": …, "ja": … } with «en» required — a key that is not a language of the page is REFUSED by name (a «jp» dropped
 *  in silence would leave a page without its words). A field the pod's reader refuses is named with its bound. */
function targetFrom({ id, days, minutes, reasonText, contact, appFloor, now }) {
  if (typeof id !== 'string' || !MODEL.ID_RE.test(id)) return bad('--id: the target\'s id (the model\'s own form)');
  if (!Number.isInteger(days) || days < 1 || days > DAYS_MAX) return bad(`--deadline-days: a whole number of days, 1 to ${DAYS_MAX}`);
  if (minutes !== undefined && (!Number.isInteger(minutes) || minutes < 1 || minutes > MODEL.MINUTES_MAX)) return bad(`--minutes: a whole number of minutes, 1 to ${MODEL.MINUTES_MAX}`);
  if (typeof reasonText !== 'string' || reasonText.length > REASON_FILE_MAX) return bad(`the reason file: unread, or over ${REASON_FILE_MAX} bytes`);
  let reason = null;
  try { reason = JSON.parse(reasonText); } catch { return bad('the reason file is not JSON (it is { "en": "…", "zh": "…", "ja": "…" })'); }
  if (!reason || typeof reason !== 'object' || Array.isArray(reason)) return bad('the reason file is not an object of languages ({ "en": "…", "zh": "…", "ja": "…" })');
  const extra = Object.keys(reason).filter((k) => !MODEL.LANGS.includes(k));
  if (extra.length) return bad(`the reason file names ${extra.map((k) => S.shown(k, 20)).join(', ')}: not a language of the page (${MODEL.LANGS.join(', ')})`);
  if (reason.en === undefined) return bad('the reason file has no «en»: the English words are required');
  if (!Number.isFinite(now)) return bad('no clock');
  const deadline = new Date(Math.floor(now / 1000) * 1000 + days * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const base = { id, reason: { en: 'x' }, deadline, paused: false };
  const t = { id, reason: {}, deadline, paused: false };
  for (const l of MODEL.LANGS) if (reason[l] !== undefined) t.reason[l] = reason[l];
  if (minutes !== undefined) t.minutes = minutes;
  if (contact !== undefined) t.contact = contact;
  if (appFloor !== undefined) t.appFloor = appFloor;
  const v = MODEL.parseTarget(t);
  if (!v) {
    for (const l of MODEL.LANGS) if (reason[l] !== undefined && !MODEL.parseTarget({ ...base, reason: { en: 'x', [l]: reason[l] } })) return bad(`the reason's «${l}»: words of at most ${MODEL.REASON_MAX} characters, no control character`);
    if (contact !== undefined && !MODEL.parseTarget({ ...base, contact })) return bad(`--contact: words of at most ${MODEL.CONTACT_MAX} characters, no control character`);
    if (appFloor !== undefined && !MODEL.parseTarget({ ...base, appFloor })) return bad('--app-floor: an application version (major.minor.patch)');
    return bad('the pod\'s own reader refuses the target');
  }
  return { ok: true, target: v, text: JSON.stringify(v, null, 2) + '\n' };
}
/** A TARGET FILE THAT ALREADY STANDS (a re-run of the stage) → KEPT as it stands when the pod's reader takes it for this id with the
 *  same words (the reason in every language, the minutes, the contact, the floor, the image, the pause) — its deadline stays the
 *  first run's — else REFUSED by name: a target file is never overwritten. → { ok: true, target, text } | { ok: false, why } */
function targetKept(existingText, built) {
  let v = null;
  try { v = typeof existingText === 'string' && existingText.length <= TARGET_FILE_MAX ? MODEL.parseTarget(JSON.parse(existingText)) : null; } catch { v = null; }
  if (!v) return bad('it stands and is not a target the pod reads');
  if (v.id !== built.id) return bad(`it stands for another target (${S.shown(v.id, 40)})`);
  const words = (x) => JSON.stringify([MODEL.LANGS.map((l) => (x.reason[l] === undefined ? null : x.reason[l])), x.minutes, x.contact, x.appFloor, x.image, x.paused].map((y) => (y === undefined ? null : y)));
  if (words(v) !== words(built)) return bad('it stands with other words for this target (the reason, the minutes, the contact, the floor, the image or the pause)');
  return { ok: true, target: v, text: existingText };
}

// ── THE CEILING AND THE END (found writing the step-one decisions, r7760 (3)): K4's record and the service take both (`rate`,
// `actUntil`); the open wrote neither, so two of the owner's seven decisions could not be carried out. The open's two flags:
const END_DAYS_MAX = 60;
/** `--ceiling <n>/<minutes>` and `--end-days <n>` (whole days after the target's deadline) → { ok, rate, actUntil, lines } | { ok:
 *  false, why }. Neither given: no ceiling and no end — both SAID in the plan, never silent. */
function limitsOf({ ceiling, endDays, deadline }) {
  let rate = null, actUntil = null;
  // r7935 (4): A FORGOTTEN FLAG NEVER OPENS WITHOUT LIMITS — each is given, its numbers or the word none; (5) parsed strictly
  if (ceiling === undefined) return bad('--ceiling: give <releases>/<minutes>, or none — an open never starts without its limits');
  if (endDays === undefined) return bad('--end-days: give whole days after the deadline, or none — an open never starts without its limits');
  if (String(ceiling) !== 'none') {
    const m = /^([0-9]{1,4})\/([0-9]{1,4})$/.exec(String(ceiling)), n = m ? Number(m[1]) : 0, minutes = m ? Number(m[2]) : 0;
    if (!m || n < 1 || n > 1000 || minutes < 1 || minutes > 1440) return bad('--ceiling: <releases>/<minutes> — 1 to 1000 releases in 1 to 1440 minutes');
    rate = { n, minutes };
  }
  if (String(endDays) !== 'none') {
    const at = Date.parse(String(deadline)), days = /^(0|[1-9][0-9]?)$/.test(String(endDays)) ? Number(endDays) : NaN;   // an empty value is refused, never nought
    if (!Number.isInteger(days) || days > END_DAYS_MAX) return bad(`--end-days: whole days after the deadline, 0 to ${END_DAYS_MAX} (or none)`);
    if (!MODEL.deadlineOk(deadline) || !Number.isFinite(at)) return bad('--end-days: the target has no deadline to count from');
    actUntil = at + days * 86400000;
  }
  const own = MODEL.deadlineOk(deadline) ? M.pageEndWords({ deadline: Date.parse(deadline), end: actUntil }) : '', past = !!own && actUntil > Date.parse(deadline) + MODEL.SERVICE_END_MS;   // past the page's own end only a person's press is released
  const lines = [
    rate ? `  the ceiling: at most ${rate.n} release(s) in ${rate.minutes} minute(s) — a press over it is told «held» and asks again` : '  the ceiling: NONE (as given) — every press goes at once',
    actUntil ? `  the end: ${new Date(actUntil).toISOString().replace(/\.\d{3}Z$/, 'Z')} (the deadline + ${Number(endDays)} day(s)) — the window in which the service releases${past ? '' : ', the quiet road included'}; past it the service releases nothing and logs «past the end: close me», the rest is your hand; the right itself ends only at close` : '  the end: NONE (as given) — the service acts until you close it',
    // 主开发 r7873 (the owner's own words, 2026-11-30): past the deadline a QUIET pod updates by itself, through the same release —
    // the pod's quiet rule (unit U7); a pod never quiet is never forced, and the status names it
    ...(MODEL.deadlineOk(deadline) ? [`  the deadline: ${deadline} — from it (or 48 hours after a pod first showed the notice, whichever is later) a pod that stays quiet by its own rule updates by itself through the same release; a pod never quiet is never forced: the status says «overdue, never quiet»`] : []),
    // 主开发 r15049: no other end reaches the pod, so an end that is not the page's own is said here, before the second word
    ...(own ? [`  NOT THE PAGE's OWN END: ${own}`] : []),
  ];
  return { ok: true, rate, actUntil, lines };
}

/** r7935 (2): THE CEILING AND THE END AS THEY STAND IN THE RECORD, read back after its apply (the law of the read back: said from
 *  the live object, never from what was written) → one line, «not read» when the record does not read */
function limitsBack(configMap, planned) {
  let r = null; try { r = K4.recordOf(String(configMap.data[K4.RECORD_KEY])); } catch { r = null; }
  if (!r || !r.ok) return '  read back from the record: NOT READ — its ceiling and end are not known to stand';
  const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z'), say = (rate, end) => `the ceiling ${rate ? `${rate.n}/${rate.minutes}` : 'none'} · the end ${end ? iso(end) : 'none'}`;
  const now = say(r.record.rate, r.record.actUntil), plan = say(planned && planned.rate, planned && planned.actUntil);
  return `  read back from the record: ${now}${now === plan ? ' — as the plan said' : ` — NOT AS THE PLAN SAID (${plan})`}`;
}

// ── THE SERVICE's LOG IN THE STATUS (主开发 r7760 (1b); memo-3 «ownerStepsEachUpdate» 3: «Plus the service's log of closed words»)
/** the bounded read: the last LOG_TAIL lines, at most LOG_BYTES bytes (a line of the service's own is under 200 bytes, so the bound
 *  never cuts the service's own lines — it bounds a log that is not the service's); LOG_SHOWN of them printed */
const LOG_TAIL = 200, LOG_BYTES = 65536, LOG_SHOWN = 20;
const logArgv = (serviceNs) => {
  if (!NS_RE.test(String(serviceNs))) throw new Error(`${S.shown(serviceNs)}: not a name`);
  return ['logs', `deployment/${SERVICE}`, '-n', serviceNs, '-c', SERVICE, `--tail=${LOG_TAIL}`, `--limit-bytes=${LOG_BYTES}`];
};
const LOG_LINE_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z) (.+)$/;
const LOG_WORDS_LONGEST = [...K4.LOG_WORDS].sort((a, b) => b.length - a.length);
/** the service's log text → { lines: [the last LOG_SHOWN lines in its own closed words], counts: { word: n }, other: n }
 *  (the runner says whether the read reached its bound) — every line is judged against the service's OWN words (K4's LOG_WORDS; `<time> <word>`, `<time> <word> <count>` for a word
 *  counted a minute, `<time> <word> <row> <target>` for an act). A line in any other words is COUNTED and never printed: nothing
 *  but the service's closed words reaches the owner's screen through this read. A printed line is rebuilt from its judged parts. */
function serviceLogOf(text, { shown = LOG_SHOWN } = {}) {
  const lines = [], counts = {};
  let other = 0;
  const all = typeof text === 'string' ? text.split('\n') : [];
  // r7935 (1): A CUT LINE IS NEVER JUDGED — the text's last piece is whole only when the text ends in a newline; a newest line the
  // byte bound cut (or any text without its final newline) is dropped and counted in other words: a cut «released …» could otherwise
  // pass as a true one with a shorter date or number
  const tail = all.pop();
  if (tail !== undefined && tail !== '') other++;
  for (const raw of all) {
    const m = LOG_LINE_RE.exec(raw);
    const word = m ? LOG_WORDS_LONGEST.find((w) => m[2] === w || m[2].startsWith(`${w} `)) : undefined;
    if (!word) { other++; continue; }
    const rest = m[2].slice(word.length).trim(), parts = rest ? rest.split(' ') : [];
    let n = 1, tail = '';
    if (parts.length === 0) tail = '';
    else if (parts.length === 1 && /^[0-9]{1,9}$/.test(parts[0])) { n = Number(parts[0]); tail = ` ${n}`; }
    else if (parts.length === 2 && W.WHO_RE.test(parts[0]) && MODEL.ID_RE.test(parts[1])) tail = ` ${parts[0]} ${parts[1]}`;
    else { other++; continue; }
    counts[word] = (counts[word] || 0) + n;
    lines.push(`${m[1]} ${word}${tail}`);
  }
  return { lines: lines.slice(-shown), counts, other };
}

// ── WHO ELSE HOLDS THE RIGHTS THIS ROAD RESTS ON (B-079b step two, unit 1, lane bl-fleet; 主开发 r15049; the design memo of round 3,
// ownerMustReadOnTheCluster, rows 3, 4 and 7) ─────────────────────────────────────────────────────────────────────────────────────────
// The fence, the service's one right and the pods' keys hold only while nobody else can edit the fence, act as the service or read the
// keys. P1–P7 ask what the SERVICE may do; this asks who ELSE may. ONE reader (deploy/fleet-release/facts.mjs readHolders: the cluster's
// access-rule objects, read-only, in memory) and this ONE judge, for three doors: holders.mjs, the kit's «read», the open's plan. It
// INFORMS and never stops: who OUGHT to hold these is a person's judgment.
//   · A RULE ALLOWS AS THE PLATFORM SAYS (https://kubernetes.io/docs/reference/access-authn-authz/rbac/): «*» is every verb, group or
//     resource, never every NAME; «You cannot restrict deletecollection or top-level create requests by resource name» — a rule with
//     names allows neither, but for the EMPTY name, which is what a request that names no object carries; a rule bound by a RoleBinding
//     counts in that namespace alone, so never for a cluster-scoped object (the fence).
//   · A LIST NOT READ IS «NOT READ», by its name — refused, no answer, not found, cut short — and never zero holders.
//   · THE PLATFORM's OWN is an account bound by its OWN role, and only for that role: any name may start «system:», so a name alone is
//     never enough. It is counted apart with the groups of roads it holds; what another binding adds to it makes it a holder.
//   · DIRECT ROADS ONLY: HOLDERS_NOT_SEEN says what this read cannot see.
const RBAC = 'rbac.authorization.k8s.io', ADMISSION = 'admissionregistration.k8s.io', AUTHN = 'authentication.k8s.io';
/** the fence's binding for ONE namespace that is not the people's (the acceptance kit's own; src/fleet-accept-plan.js names it from here) */
const testBindingName = (ns) => `${POLICY}-${ns}`;
/** a release's own override Secret is its Deployment's name and this (the chart; pinned by test-fleet-open-plan §8): the pod's key, its staged mark */
const OVERRIDE_SUFFIX = S.OVERRIDE_SUFFIX;
/** the upgrade tool's stored records, each with the release's values in it (helm pkg/storage/storage.go at v3.17.0: HelmStorageType
 *  «is used as a prefix for the Kubernetes storage object name»; makeKey `<type>.<release>.v<version>`) */
const STORED_PREFIX = 'sh.helm.release.v1.';
/** a write on an object that STANDS (a create is refused while its name stands) */
const STANDING_WRITES = Object.freeze(['update', 'patch', 'delete', 'deletecollection']);
/** the platform's administrators: no rule bounds a member of this group, however it got there */
const MASTERS = 'system:masters';
/** the kinds that run a pod: https://kubernetes.io/docs/concepts/security/rbac-good-practices/ «Permission to create workloads … in a
 *  namespace implicitly grants access to many other resources in that namespace, such as Secrets», and any account of it. A standing
 *  job's pod template cannot change, so a job counts by its create alone */
const WORKLOADS = Object.freeze([['', 'pods'], ['', 'replicationcontrollers'], ['apps', 'deployments'], ['apps', 'replicasets'], ['apps', 'statefulsets'], ['apps', 'daemonsets'], ['batch', 'jobs', ['create']], ['batch', 'cronjobs']]);
/** the ways into a running pod: «get» on exec and attach opened a websocket exec before Kubernetes 1.35 (enhancement 4006) */
const POD_DOORS = Object.freeze([['create', 'pods/exec'], ['get', 'pods/exec'], ['create', 'pods/attach'], ['get', 'pods/attach'], ['update', 'pods/ephemeralcontainers'], ['patch', 'pods/ephemeralcontainers']]);

/** ONE rule against ONE question, as the platform's authorizer matches it; `name` judges a rule's resourceNames */
function ruleAllows(rule, { verb, group, resource, name }) {
  const has = (list, x) => Array.isArray(list) && (list.includes('*') || list.includes(x));
  if (!rule || !has(rule.verbs, verb) || !has(rule.apiGroups, group)) return false;
  const sub = resource.includes('/') ? resource.slice(resource.indexOf('/') + 1) : null;
  if (!has(rule.resources, resource) && !(sub && Array.isArray(rule.resources) && rule.resources.includes(['*', sub].join('/')))) return false;
  const names = Array.isArray(rule.resourceNames) ? rule.resourceNames : [], act = verb.slice(verb.lastIndexOf(':') + 1);   // «impersonate-on:<mode>:create» names an object no more than a create does
  const nameless = act === 'deletecollection' || (act === 'create' && !sub);
  if (!names.length) return true;
  if (names.includes('') && (nameless || act === 'list' || act === 'watch')) return true;   // a request that names no object carries the empty name
  if (nameless) return false;   // no other name rides these two
  return names.some((n) => n !== '' && name(n));
}
const anyName = () => true, noName = () => false, named = (...xs) => (n) => xs.includes(n);
/** a subject's grants ({ rule, ns }: ns null = bound cluster-wide) → can(verb, group, resource, ns, name): ns null asks for a
 *  cluster-scoped object, which only a cluster-wide grant reaches */
const canOf = (grants) => (verb, group, resource, ns, name = anyName) => grants.some((g) => (g.ns === null || g.ns === ns) && ruleAllows(g.rule, { verb, group, resource, name }));
const anyVerb = (verbs, ask) => verbs.some((v) => ask(v));
const intoPod = (can, ns, name) => POD_DOORS.some(([v, r]) => can(v, '', r, ns, name));
/** starting a workload there, or changing one's pod template (a running pod's own image too: `podName` says whose pod counts) */
const runsThere = (can, ns, podName) => WORKLOADS.some(([g, r, verbs = ['create', 'update', 'patch']]) => anyVerb(verbs, (v) => can(v, g, r, ns, r === 'pods' ? podName : anyName)));
/** a node's own door runs a command in every pod on it («allows for command execution on every pod on the node(s)», the page above) */
const throughNode = (can) => anyVerb(['get', 'create'], (v) => can(v, '', 'nodes/proxy', null));
/** a role changed: written over, or taken away and made again under its name */
const rewrites = (can, r, ns) => anyVerb(['update', 'patch'], (v) => can(v, RBAC, r, ns)) || (can('create', RBAC, r, ns) && can('delete', RBAC, r, ns));
/** CONSTRAINED IMPERSONATION (asked first since Kubernetes 1.36; https://kubernetes.io/docs/reference/access-authn-authz/user-impersonation/)
 *  is two permissions: whom, and `impersonate-on:<mode>:<verb>` on what. What one may do AS ANY PERSON: each verb by its second
 *  permission; `escalate` and `bind` are the person's own, never asked of the one behind */
const asAnyone = (can) => (verb, ...q) => verb === 'escalate' || verb === 'bind' || can(`impersonate-on:user-info:${verb}`, ...q);
const anyone = (can, verb, group) => can(verb, group, 'users', null, noName) || can(verb, group, 'groups', null, named(MASTERS));   // unnamed, or the administrators' group: a named one is not followed
/** whom one becomes may be a holder of any road here; constrained, one road must also be allowed as that person */
const becomesAnyone = (can, c) => anyone(can, 'impersonate', '') || (anyone(can, 'impersonate:user-info', AUTHN) && HOLDER_ROADS.some((r) => r.holds !== becomesAnyone && r.holds(asAnyone(can), c)));
/** one of the service's pods by its name (a Deployment's pod is named from it) */
const itsPod = (n) => n.startsWith(`${SERVICE}-`);
/** THE FIVE GROUPS: A the memo's row 3, B, C and D its row 4 (r15049: B and D reach further than the row, which stands), E its row 7 */
const HOLDER_GROUPS = Object.freeze({ A: 'may undo the fence', B: 'may act as the service', C: 'may change what the service runs or may do', D: 'may give itself one of these', E: 'may read the pods\' keys or write the presets' });
/** THE ROADS, one row each: the group, its words, and the question (c: { ns, serviceNs, presetsName }) */
const HOLDER_ROADS = Object.freeze([
  { group: 'A', what: 'edit or delete the fence', holds: (can, c) => anyVerb(STANDING_WRITES, (v) => can(v, ADMISSION, 'validatingadmissionpolicies', null, named(POLICY)) || can(v, ADMISSION, 'validatingadmissionpolicybindings', null, named(POLICY, testBindingName(c.ns)))) },
  // a service account is asked for as `serviceaccounts`, never as a user; constrained, with the service's one right as the second permission
  { group: 'B', what: 'impersonate it', holds: (can, c) => can('impersonate', '', 'serviceaccounts', c.serviceNs, named(ACCOUNT)) || (can('impersonate:serviceaccount', AUTHN, 'serviceaccounts', c.serviceNs, named(ACCOUNT)) && can('impersonate-on:serviceaccount:patch', 'apps', 'deployments', c.ns)) },
  { group: 'B', what: 'make a token of its account', holds: (can, c) => can('create', '', 'serviceaccounts/token', c.serviceNs, named(ACCOUNT)) },
  { group: 'B', what: 'run a workload in its namespace', holds: (can, c) => runsThere(can, c.serviceNs, itsPod) },
  { group: 'B', what: 'run a command in its pod', holds: (can, c) => intoPod(can, c.serviceNs, itsPod) },
  { group: 'B', what: 'reach any pod through its node', holds: throughNode },
  { group: 'B', what: 'make a token Secret in its namespace and read it', holds: (can, c) => can('create', '', 'secrets', c.serviceNs) && anyVerb(['get', 'list', 'watch'], (v) => can(v, '', 'secrets', c.serviceNs)) },
  { group: 'C', what: 'change its Deployment', holds: (can, c) => anyVerb(STANDING_WRITES, (v) => can(v, 'apps', 'deployments', c.serviceNs, named(SERVICE))) || anyVerb(['update', 'patch'], (v) => can(v, 'apps', 'deployments/scale', c.serviceNs, named(SERVICE))) },
  { group: 'C', what: 'change its record or its code', holds: (can, c) => anyVerb(STANDING_WRITES, (v) => can(v, '', 'configmaps', c.serviceNs, named(RECORD_MAP, CODE_MAP))) },
  { group: 'C', what: 'change its access rule', holds: (can, c) => anyVerb(STANDING_WRITES, (v) => ['roles', 'rolebindings'].some((r) => can(v, RBAC, r, c.ns, named(K4.ROLE)))) },
  // «You can only create/update a role if … You already have all the permissions contained in the role» or hold `escalate`; a binding the
  // same, or `bind` on the role. Named or not: whether a named role carries one of these roads is not followed, so it counts. A role
  // only made new is bound to nobody (the binding's own road), and a cluster-wide binding takes a cluster role alone
  { group: 'D', what: 'widen a role (escalate)', holds: (can, c) => [[null, 'clusterroles'], [c.serviceNs, 'roles'], [c.ns, 'roles']].some(([ns, r]) => can('escalate', RBAC, r, ns) && rewrites(can, r, ns)) },
  { group: 'D', what: 'bind a role it does not hold (bind)', holds: (can, c) => [null, c.serviceNs, c.ns].some((ns) => (ns === null ? ['clusterroles'] : ['clusterroles', 'roles']).some((r) => can('bind', RBAC, r, ns)) && anyVerb(['create', 'update', 'patch'], (v) => can(v, RBAC, ns === null ? 'clusterrolebindings' : 'rolebindings', ns))) },
  { group: 'D', what: 'impersonate any person or the administrators\' group', holds: becomesAnyone },
  { group: 'E', what: 'read the Secrets that hold the pods\' keys', holds: (can, c) => anyVerb(['get', 'list', 'watch'], (v) => can(v, '', 'secrets', c.ns, (n) => n.endsWith(OVERRIDE_SUFFIX) || n.startsWith(STORED_PREFIX))) },
  { group: 'E', what: 'reach them through a workload or a pod there', holds: (can, c) => runsThere(can, c.ns, anyName) || intoPod(can, c.ns, anyName) },
  { group: 'E', what: 'reach them through their node', holds: throughNode },
  { group: 'E', what: 'write the presets Secrets', holds: (can, c) => anyVerb(STANDING_WRITES, (v) => can(v, '', 'secrets', c.ns, (n) => n === c.presetsName || n.endsWith(OVERRIDE_SUFFIX))) },
]);
/** WHAT THIS READ CANNOT SEE — printed with every answer */
const HOLDERS_NOT_SEEN = 'not seen by this read: another authorizer than these access rules; who is in a group, and how many (a member of the group system:masters, however it got there, is bound by no rule); a right held half by a person and half by a group of that person; who can become one of the holders by another account, or by a right in a namespace not read; a hand on a node, or a volume of a node\'s own path; who approves certificates, writes or runs an admission webhook, or writes an object some controller turns into a pod; release records kept as ConfigMaps';

/** THE READS, one fixed argument array each, read-only → [{ key, list, argv }]: the four kinds of access-rule objects (the cluster's, and
 *  those of the two namespaces) and that each namespace is there (a mistyped one would list nothing, which reads as nobody). EVERY
 *  BINDING BEFORE ANY ROLE: a role made and bound between two reads would else be a binding of a role nobody saw, which grants nothing */
function holderReads({ ns, serviceNs }) {
  if (![ns, serviceNs].every((n) => NS_RE.test(String(n)))) throw new Error('the holders\' read needs the two namespaces');
  const whole = (what, words) => ({ key: what, list: words, argv: ['get', `${what}.${RBAC}`, '-o', 'json'] }), each = (f) => [...new Set([serviceNs, ns])].map(f);
  return [...each((n) => ({ key: `namespace ${n}`, list: `the namespace ${n}`, argv: ['get', 'namespace', n, '-o', 'name'] })),
    whole('clusterrolebindings', 'the cluster role bindings'), ...each((n) => ({ key: `rolebindings ${n}`, list: `the role bindings of ${n}`, argv: ['get', `rolebindings.${RBAC}`, '-n', n, '-o', 'json'] })),
    whole('clusterroles', 'the cluster roles'), ...each((n) => ({ key: `roles ${n}`, list: `the roles of ${n}`, argv: ['get', `roles.${RBAC}`, '-n', n, '-o', 'json'] }))];
}
/** an item in its form: a binding names its role; a role's rules are a list, or none at all (an aggregated role's not yet filled in) */
const formOf = (key) => { const list = (x) => x === undefined || x === null || Array.isArray(x), bound = /^(?:cluster)?rolebindings\b/.test(key); return (x) => !!x && !!x.metadata && typeof x.metadata.name === 'string' && (bound ? !!x.roleRef && typeof x.roleRef.name === 'string' && x.roleRef.name !== '' && list(x.subjects) : list(x.rules)); };
/** AN OBJECT THAT DOES NOT STAND, by the SERVER's own word, which names THE OBJECT ASKED FOR. A client that never reached the cluster says «not
 *  found» too (its sign-in helper is not on this shell's PATH), a server that knows no such kind answers «(NotFound)» with no name, and one that
 *  misses something else on the way (a namespace, what an admission rule looks up) names that: such a call has read nothing of the object and
 *  taken nothing away, so it is a failed one, never «absent» and never a pass */
const ABSENT_RE = /^Error from server \(NotFound\): \S+ "([^"]+)" not found\s*$/gm;
const absentIn = (text) => [...String(text || '').matchAll(ABSENT_RE)].map((m) => m[1]);
const notFound = (r, name) => !!r && !r.ok && absentIn(r.stderr).includes(name);
/** one read's answer → { ok: true, items } | { ok: false, why } — `why` a closed word (a server's own words can name a person) */
function holderAnswer(read, r) {
  const err = String((r && r.stderr) || '');
  if (!r) return { ok: false, why: 'not asked' };
  if (r.interrupted) return { ok: false, why: 'stopped' };
  if (r.timedOut) return { ok: false, why: 'no answer in time' };
  if (!r.ok) return { ok: false, why: /forbidden|unauthorized/i.test(err) ? 'refused' : /\(NotFound\)|doesn't have a resource type/.test(err) ? 'not found' : 'failed' };
  if (/^namespace /.test(read.key)) return { ok: true, items: [] };
  let doc = null; try { doc = JSON.parse(r.stdout); } catch { doc = null; }
  if (!doc || !Array.isArray(doc.items) || !doc.items.every(formOf(read.key))) return { ok: false, why: 'not in its form' };
  if (doc.metadata && doc.metadata.continue) return { ok: false, why: 'cut short' };
  return { ok: true, items: doc.items };
}
/** a group (or the unsigned user) whose name starts as the platform's own do and which means EVERYBODY, or every service account */
const EVERYBODY_RE = /^system:(?:authenticated|unauthenticated|anonymous|serviceaccounts(?::.*)?)$/;
const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** a binding's subject → { kind, name, sa } (a User spelled as a service account IS that account) */
function subjectOf(s) {
  const kind = String((s && s.kind) || 'other'), name = String((s && s.name) || ''), m = kind === 'User' ? /^system:serviceaccount:([^:]+):([^:]+)$/.exec(name) : null;
  const sa = kind === 'ServiceAccount' ? { ns: String(s.namespace || ''), name } : m ? { ns: m[1], name: m[2] } : null;
  return sa ? { kind: 'ServiceAccount', name: `${sa.ns}/${sa.name}`, sa } : { kind, name, sa: null };
}
/** THE PLATFORM's OWN binding: a controller of kube-system bound by its own role, the administrators' group by the administrators'
 *  role, a «system:» name by the role of that very name. Any other name that starts alike — the nodes, a joining machine's groups, a
 *  provider's word for everybody, a made-up one — is a holder like any other */
function ownBinding(w, role) {
  if (w.sa) return w.sa.ns === 'kube-system' && role === `system:controller:${w.sa.name}`;
  if (EVERYBODY_RE.test(w.name)) return false;
  return w.name === MASTERS ? w.kind === 'Group' && role === 'cluster-admin' : w.name.startsWith('system:') && role === w.name;
}
/** the groups every member of a subject is in as well: what THEY may do, the subject may, and it is said once, at the group */
function groupsOf(w) {
  if (w.sa) return ['system:authenticated', 'system:serviceaccounts', `system:serviceaccounts:${w.sa.ns}`];
  if (w.kind === 'User' && w.name === 'system:anonymous') return ['system:unauthenticated'];
  if (w.kind === 'Group' && /^system:serviceaccounts:/.test(w.name)) return ['system:authenticated', 'system:serviceaccounts'];
  return w.kind === 'Group' && EVERYBODY_RE.test(w.name) && w.name !== 'system:serviceaccounts' ? [] : ['system:authenticated'];
}
/** the answers ({ key: answer }, holderReads' keys) → { unread: [{ list, why }], holders, platform: [{ kind, name, roads: [index in
 *  HOLDER_ROADS] }] }, each in a fixed order whatever order the cluster listed (the plan's digest rests on it) */
function holdersOf(answers, { ns, serviceNs, presetsName = PRESETS_NAME }) {
  const got = holderReads({ ns, serviceNs }).map((q) => ({ ...q, a: holderAnswer(q, (answers || {})[q.key]) }));
  const items = (key) => { const q = got.find((x) => x.key === key); return q && q.a.ok ? q.a.items : []; };
  const rulesIn = (key) => new Map(items(key).map((x) => [x.metadata.name, Array.isArray(x.rules) ? x.rules : []])), clusterRoles = rulesIn('clusterroles');
  const people = new Map();   // a subject's key → { w (subjectOf), grants: [{ rule, ns, own }] }
  const bind = (b, at, roles) => {
    const ref = b.roleRef || {}, rules = (ref.kind === 'Role' ? roles : clusterRoles).get(ref.name) || [];
    for (const s of Array.isArray(b.subjects) ? b.subjects : []) {
      const w = subjectOf(s), key = `${w.kind} ${w.name}`;
      if (w.sa && w.sa.ns === serviceNs && w.sa.name === ACCOUNT) continue;   // the service itself: its rights are check-rights.sh's and P6's
      const own = ref.kind !== 'Role' && ownBinding(w, ref.name);
      if (!people.has(key)) people.set(key, { w, grants: [] });
      people.get(key).grants.push(...rules.map((rule) => ({ rule, ns: at, own })));
    }
  };
  for (const b of items('clusterrolebindings')) bind(b, null, new Map());
  for (const n of new Set([serviceNs, ns])) { const roles = rulesIn(`roles ${n}`); for (const b of items(`rolebindings ${n}`)) bind(b, n, roles); }
  const c = { ns, serviceNs, presetsName }, holders = [], platform = [];
  for (const [key, { w, grants }] of people) {
    const shared = groupsOf(w).filter((g) => `Group ${g}` !== key).flatMap((g) => (people.get(`Group ${g}`) || { grants: [] }).grants);
    // what `more` opens that `base` does not: a group's own is said at the group, the platform's own apart
    const adds = (more, base) => { const all = canOf([...base, ...more]), before = canOf(base); return HOLDER_ROADS.flatMap((r, i) => (r.holds(all, c) && !r.holds(before, c) ? [i] : [])); };
    const own = grants.filter((g) => g.own), roads = adds(grants.filter((g) => !g.own), [...shared, ...own]), ownRoads = adds(own, shared);
    if (roads.length) holders.push({ kind: w.kind, name: w.name, roads });
    if (ownRoads.length) platform.push({ kind: w.kind, name: w.name, roads: ownRoads });
  }
  const inOrder = (xs) => xs.sort((a, b) => byCode(`${a.kind} ${a.name}`, `${b.kind} ${b.name}`));
  return { unread: got.filter((q) => !q.a.ok).map((q) => ({ list: q.list, why: q.a.why })), holders: inOrder(holders), platform: inOrder(platform) };
}
const PLAIN_RE = /^[A-Za-z0-9][A-Za-z0-9:._@/+=-]*$/, NAME_MAX = 200;
/** a name as the cluster holds it (it is any text at all) → one printable word, NO TWO NAMES THE SAME WORD: a plain one bare; any other
 *  in quotes, the letters and digits of every script kept, each other character, and each one that is not drawn, by its number; one too
 *  long is cut with its length and its digest (change detection: a name made to digest alike is not told apart) */
function nameWord(x) {
  const t = String(x), cut = t.length > NAME_MAX, s = cut ? t.slice(0, NAME_MAX) : t;
  const word = PLAIN_RE.test(s) ? s : `"${[...s].map((ch) => (ch === '"' || ch === '\\' ? `\\${ch}` : /^[\x20-\x7e\p{L}\p{M}\p{N}]$/u.test(ch) && !/\p{Default_Ignorable_Code_Point}/u.test(ch) ? ch : `\\u{${ch.codePointAt(0).toString(16)}}`)).join('')}"`;
  return cut ? `${word}… (${t.length} characters, digest ${M.digestOf(JSON.stringify(t))})` : word;
}
/** the letters of the groups a holder's roads are in: «A», «BE» */
const lettersOf = (x) => Object.keys(HOLDER_GROUPS).filter((g) => x.roads.some((i) => HOLDER_ROADS[i].group === g)).join('');
/** COUNTS AND KINDS, NO NAME: what the kit's report carries; with a list not read every number is «at least» */
function holdersCount(h) {
  const by = (xs) => Object.entries(xs.reduce((m, x) => ({ ...m, [x]: (m[x] || 0) + 1 }), {})).sort(([a], [b]) => byCode(a, b)).map(([k, n]) => `${n} ${k}`).join(', ');
  const groups = Object.entries(HOLDER_GROUPS).map(([g, words]) => `${g} ${words}: ${h.holders.filter((x) => lettersOf(x).includes(g)).length}`);
  return `${h.unread.length ? 'at least: ' : ''}${groups.join(' · ')}${h.holders.length ? ` · by kind: ${by(h.holders.map((x) => (/^(User|Group|ServiceAccount)$/.test(x.kind) ? x.kind : 'other')))}` : ''} · the platform's own, counted apart: ${h.platform.length}`;
}
/** the lists not read, by name, or null */
const holdersUnread = (h) => (h.unread.length ? h.unread.map((u) => `${u.list} (${u.why})`).join(', ') : null);
/** THE TERMINAL's LINES (names too — the owner's own screen, never the report) */
function holdersLines(h) {
  const not = holdersUnread(h), roads = (x) => (x.roads.length === HOLDER_ROADS.length ? 'every one of them, A to E' : Object.keys(HOLDER_GROUPS).map((g) => [g, x.roads.filter((i) => HOLDER_ROADS[i].group === g)]).filter(([, r]) => r.length).map(([g, r]) => `${g} ${r.map((i) => HOLDER_ROADS[i].what).join(', ')}`).join(' · '));
  return [`who else holds the rights this road rests on, by the cluster's access rules (it informs, a person judges): ${not ? `NOT READ — at least ${h.holders.length}` : h.holders.length} holder(s)`,
    ...(not ? [`  NOT READ: ${not} — the true number is not known; a person who may read them runs holders.mjs`] : []),
    `  ${holdersCount(h)}`,
    ...h.holders.map((x) => `  ${nameWord(x.kind)} ${nameWord(x.name)}: ${roads(x)}`),
    ...(h.platform.length ? [`  counted apart, the platform's own, each bound by its own role: ${h.platform.map((x) => `${nameWord(x.kind)} ${nameWord(x.name)} (${lettersOf(x)})`).join(', ')}`] : []),
    `  ${HOLDERS_NOT_SEEN}`];
}

// ── 主开发 r15152, STEP TWO: THE SERVICE's WAY OUT TO THE CLUSTER's API ─────────────────────────────────────────────────────────────────
// networkpolicy.yaml closes the service's own calls, and the tree cannot hold the rule that opens them: its addresses are the cluster's. So
// the OPEN reads the API's address and what stands behind it, and writes the ONE rule K4 renders from them (EGRESS_NAME, its own mark on
// it) in its printed plan, after the proofs and before the service starts; the CLOSE takes away the one an open made, never another hand's.
// No wider than the addresses read. A reading that is not clear is no address: the open refuses by name and prints the rule for the owner's
// own hand. Where no rule closes calls out none is written: a first one would itself be the rule that closes them.
const NETPOL = 'networkpolicies.networking.k8s.io';   // the full name: another network plug-in may own a kind of the same short name
/** where every cluster says its own API stands: this service, and the list of the addresses behind it */
const API = Object.freeze({ ns: 'default', service: 'kubernetes', slices: 'endpointslices.discovery.k8s.io', label: 'kubernetes.io/service-name' });
const OUT_MARK = 'vibespace-release-open', API_ENDS_MAX = 32;
const wayOutReads = (serviceNs) => ({
  rules: ['get', NETPOL, '-n', serviceNs, '-o', 'json'],
  pod: ['get', 'deployment', SERVICE, '-n', serviceNs, '-o', 'json'],   // the labels its pods carry
  service: ['get', 'service', API.service, '-n', API.ns, '-o', 'json'],
  slices: ['get', API.slices, '-n', API.ns, '-l', `${API.label}=${API.service}`, '-o', 'json'],
});
const outDelArgv = (serviceNs) => ['delete', NETPOL, K4.EGRESS_NAME, '-n', serviceNs];
const canon = (x) => (Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x);
const sameSpec = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b)), bodyIn = (a) => { try { return a && a.ok ? JSON.parse(a.stdout) : null; } catch { return null; } };
/** a get's list → its items, or null: a list cut short is no whole list */
const itemsIn = (a) => { const x = bodyIn(a); return x && Array.isArray(x.items) && !(x.metadata && x.metadata.continue) ? x.items.filter((i) => i && i.metadata) : null; };
/** does a standing rule turn calls to the service's pods away (`Ingress`), or the pods' own calls (`Egress`), when no other rule lets them
 *  through → true | false | null (it selects pods by what the tree does not tell). Judged by what it SAYS, never by its name: the owner's own
 *  deny may carry any, and one named «default-deny» may be about other pods, or about one direction alone. A rule that names no direction is
 *  about calls coming in, and about calls going out only when it lists some (the platform's own reading) */
function isolates(rule, labels, way = 'Ingress', whole = false) {
  const sp = (rule && rule.spec) || {};
  const ways = Array.isArray(sp.policyTypes) && sp.policyTypes.length ? sp.policyTypes : ['Ingress', ...(Array.isArray(sp.egress) && sp.egress.length ? ['Egress'] : [])];
  return ways.includes(way) ? takes(sp.podSelector || {}, labels, whole) : false;
}
/** does a selector take a pod with these labels → true | false | null (it cannot be told). `whole`: these are ALL the labels of its template. «Each pod
 *  WITHOUT the label» then takes a pod whose template has none (should the cluster add it after all, the rule written beside such a closing one does no
 *  harm); «each pod that HAS it» is not judged, for the cluster may add a label to a pod; nor is anything about the one it adds itself */
const ADDED_LABEL = 'pod-template-hash';
function takes(sel, labels, whole = false) {
  const asks = [...Object.entries(sel.matchLabels || {}).map(([key, v]) => ({ key, operator: 'In', values: [v] })), ...(sel.matchExpressions || [])].map((x) => {
    const on = Object.prototype.hasOwnProperty.call(labels, x.key), among = on && (x.values || []).includes(labels[x.key]);
    if (!on) return whole && x.key !== ADDED_LABEL && (x.operator === 'NotIn' || x.operator === 'DoesNotExist') ? true : null;
    return x.operator === 'In' ? among : x.operator === 'NotIn' ? !among : x.operator === 'Exists' ? true : x.operator === 'DoesNotExist' ? false : null;
  });
  return asks.includes(false) ? false : asks.includes(null) ? null : true;
}
/** THE SERVICE's OWN CALLS (主开发 r15152), from the same one list → { shut, unjudged, opens }. The service lifts a hold by a call to the
 *  cluster's API; the tree's default-deny closes calls out, and the tree cannot hold the rule that opens them (its addresses are the
 *  cluster's). `opens`: the rules (the objects) that let the service's pods call an ADDRESS over TCP at a port that is no name lookup's (53, 5353): a rule
 *  toward pods alone, for UDP, or at a port by its NAME (only a pod names its ports) leads to no API, and one that is being deleted will not
 *  stand. It opens by labels the pods' template SHOWS: one that takes them only for a label the template does not have is counted in `unjudged`, for
 *  the cluster may add that label. WHERE the address leads is not judged here (`reaches` below). A closing rule that is being deleted still counts as closing */
function wayOutOf(items, labels, whole = false) {
  const said = items.map((x) => [x, isolates(x, labels, 'Egress', whole)]), some = (x) => Array.isArray(x) && x.length > 0;
  const lookup = (p) => p.endPort === undefined && (p.port === 53 || p.port === 5353), leaving = (x) => !!(x.metadata && x.metadata.deletionTimestamp);
  const toAddress = (e) => !some(e.to) || e.to.some((t) => !!t && !!t.ipBlock), onTcp = (e) => !some(e.ports) || e.ports.some((p) => !!p && (p.protocol === undefined || p.protocol === 'TCP') && typeof p.port !== 'string' && !lookup(p));
  const beyond = (x) => some(x.spec.egress) && x.spec.egress.some((e) => !!e && toAddress(e) && onTcp(e)), leads = (x) => beyond(x) && !leaving(x);
  const opens = items.filter((x) => isolates(x, labels, 'Egress') === true && leads(x));
  return { shut: said.some(([, s]) => s === true), unjudged: said.filter(([x, s]) => s === null || (s === true && leads(x) && !opens.includes(x))).length, opens };
}
/** an address as its bits, read as K4 reads one → { size, n } | null */
function bitsOf(ip) {
  const one = K4.hostCidr(ip), join = (xs, width) => xs.reduce((n, x) => (n << width) + x, 0n);
  if (!one) return null;
  if (one.endsWith('/32')) return { size: 32, n: join(ip.split('.').map((x) => BigInt(x)), 8n) };
  const [head, tail] = ip.split('::').map((t) => (t ? t.split(':') : []).map((x) => BigInt(`0x${x}`)));
  return { size: 128, n: join(tail ? [...head, ...Array(8 - head.length - tail.length).fill(0n), ...tail] : head, 16n) };
}
/** does an address block (`192.0.2.0/24`) hold an address → true | false | null (the block cannot be read). Its bits past the mask say nothing, as the platform reads it */
function blockHolds(block, ip) {
  const m = /^([^/]+)\/(\d{1,3})$/.exec(String(block)), base = m && bitsOf(m[1]), at = bitsOf(ip);
  if (!base || !at || Number(m[2]) > base.size) return null;
  const rest = BigInt(base.size - Number(m[2]));
  return base.size === at.size && (base.n >> rest) === (at.n >> rest);
}
/** DOES A RULE LET A CALL OUT TO THIS ADDRESS AT THIS PORT, by what it says → true | false (主开发 r15541 (a)): one of its entries holds the address (no
 *  address named is every one; a block it leaves out is not held; what cannot be read proves nothing) and the port over TCP by its NUMBER (none
 *  named is every one; a range holds what lies in it; a name is a pod's) */
function reaches(rule, { ip, port }) {
  const some = (x) => Array.isArray(x) && x.length > 0;
  const toIt = (e) => !some(e.to) || e.to.some((t) => !!t && !!t.ipBlock && blockHolds(t.ipBlock.cidr, ip) === true && [].concat(t.ipBlock.except || []).every((x) => blockHolds(x, ip) === false));
  const atIt = (p) => !!p && (p.protocol === undefined || p.protocol === 'TCP') && (p.port === undefined || (typeof p.port === 'number' && (p.endPort === undefined ? p.port === port : p.port <= port && port <= p.endPort)));
  return [].concat((rule.spec || {}).egress || []).some((e) => !!e && toIt(e) && (!some(e.ports) || e.ports.some(atIt)));
}
/** WHERE THE API STANDS → { ok, service: { ip, port }, endpoints: [{ ip, port }] } | { ok: false, why, unclear } (`unclear`: which read): the service's one TCP port and its one
 *  address (the one the platform hands a pod), and every address behind it of the same family, at the port of the same name. The words
 *  name what was not clear, never an address */
function apiAddressOf({ service, slices }) {
  let of = 'service';
  const no = (why) => ({ ok: false, why, unclear: of }), svc = bodyIn(service), sp = (svc && svc.spec) || null, items = itemsIn(slices), called = `the service ${API.service} in ${API.ns}`;
  if (!sp) return no(`${called} was not read`);
  const tcp = (list) => (Array.isArray(list) ? list : []).filter((p) => p && (p.protocol === undefined || p.protocol === 'TCP')), ports = tcp(sp.ports);
  if (ports.length !== 1) return no(`${called} has ${ports.length} TCP ports, not one`);
  if (!K4.hostCidr(sp.clusterIP)) return no(`${called} has no address`);
  of = 'slices';
  if (!items) return no(`the addresses behind ${called} were not read`);
  const family = String(sp.clusterIP).includes(':') ? 'IPv6' : 'IPv4', ends = new Map();
  for (const s of items.filter((x) => x.addressType === family)) {
    const at = tcp(s.ports).filter((p) => (p.name || '') === (ports[0].name || ''));
    for (const ip of (Array.isArray(s.endpoints) ? s.endpoints : []).flatMap((e) => (e && Array.isArray(e.addresses) ? e.addresses : []))) {
      if (at.length !== 1 || !Number.isSafeInteger(at[0].port) || !K4.hostCidr(ip)) return no(`an address or a port behind ${called} is not one`);
      ends.set(`${ip} ${at[0].port}`, { ip, port: at[0].port });
    }
  }
  if (!ends.size) return no(`no address stands behind ${called}`);
  if (ends.size > API_ENDS_MAX) return no(`more than ${API_ENDS_MAX} addresses stand behind ${called}`);
  return { ok: true, service: { ip: sp.clusterIP, port: ports[0].port }, endpoints: [...ends.keys()].sort().map((k) => ends.get(k)) };
}
/** the rule an open made carries its mark; an object of that name without it is another hand's */
const byAnOpen = (rule) => typeof ((rule.metadata || {}).annotations || {})[OUT_MARK] === 'string';
/** the labels the service's pods carry, from its Deployment's template → the whole of them | null (not read, or a template that names none) */
const podLabelsIn = (a) => { const l = [bodyIn(a)].map((d) => (((d || {}).spec || {}).template || {}).metadata || {})[0].labels; return l && typeof l === 'object' && !Array.isArray(l) ? l : null; };
/** THE OPEN's DECISION, from its reads (wayOutReads) → { act, words, plain, to, beside, proved, why, unclear, refusal, byHand, object, answers }. act: «none» (nothing closes the calls, or
 *  the open leans on another hand's rule) · «kept» (an open's own, to the same addresses) · «write» · «refuse».
 *  ANOTHER HAND's RULE IS LEANED ON ONLY WHERE IT IS PROVED (主开发 r15541 (a)): the rules other hands made, taken together as the platform takes them, let the service out to EVERY address read, each at its
 *  port (`proved` true). Where the API's address is not clear nothing can prove it: the open goes on over a rule that lets calls out, `proved` is false, and the plan, the open's last word and the kit's row say so.
 *  `words`: what is so, no address among them; `plain`: the same for a report that is handed back, another hand's rules counted and never named; `to`: every address, for the plan alone; `unclear`: the read («rules», «pod», «service», «slices») that gave no clear answer
 *  though the decision leans on it; `refusal`: the plan's line, `why` alone for a line that prints no rule beside it; `answers`: the reads as they came */
function wayOutPlan(answers, { serviceNs, id = null }) {
  const { rules, pod = null, service, slices } = answers, ns = S.shown(serviceNs), name = K4.EGRESS_NAME, items = itemsIn(rules), labels = podLabelsIn(pod);
  const say = (act, words, extra = {}) => ({ act, words, plain: words, to: '', beside: '', proved: null, why: null, unclear: null, refusal: null, byHand: [], object: null, answers, ...extra });
  const refuse = (why, { then = null, ...extra } = {}) => say('refuse', '', { why, refusal: `the service's way out to the cluster's API: ${why}${then || (extra.byHand ? '. Add the rule this plan prints by hand, then run the open again' : '')}`, ...extra });
  if (!items) return refuse(`the NetworkPolicy objects of ${ns} were not read, so nobody knows whether its calls are closed (your rights must list them)`, { unclear: 'rules' });
  if (items.length && pod && !pod.ok && !notFound(pod, SERVICE)) return refuse(`the labels of the service's pods in ${ns} were not read, so nobody knows which of the rules there are about them (your rights must read its Deployment)`, { unclear: 'pod' });
  if (items.length && pod && pod.ok && !labels) return refuse(`the Deployment ${SERVICE} in ${ns} was read and shows no labels of its pods, so nobody knows which of the rules there are about them. Look at it first: kubectl get deployment ${SERVICE} -n ${ns} -o yaml`, { unclear: 'pod' });
  const live = items.find((x) => x.metadata.name === name) || null, theirs = !!live && !byAnOpen(live), out = wayOutOf(items, labels || POD_LABEL, !!labels), look = `kubectl get ${NETPOL} ${name} -n ${ns} -o yaml`;
  const judged = out.unjudged ? ' that this run can judge' : '', count = `${out.unjudged} rule(s) there select pods by labels it cannot judge: read them when a press lifts no hold`, more = out.unjudged ? `. ${count}` : '';
  const at = apiAddressOf({ service, slices }), read = at.ok ? K4.egressOf(at, { serviceNs, podLabel: POD_LABEL }) : at, unsure = read.ok ? null : at.ok ? 'slices' : at.unclear, ends = read.ok ? [at.service, ...at.endpoints] : [];
  const hands = out.opens.filter((x) => x !== live || theirs), titles = (xs) => xs.map((x) => S.shown(x.metadata.name || '(no name)')).join(', '), others = titles(hands.filter((x) => x !== live));   // beside another hand's rule under another name the open still writes its own
  const missed = ends.filter((e) => !hands.some((r) => reaches(r, e))), proved = ends.length > 0 && !missed.length, to = ends.map((e) => `${e.ip} TCP ${e.port}`).join(', ');
  // leaned on: the words by name for the plan, by count for the report
  const leans = (words, extra) => say('none', words(titles(hands), 'lets'), { plain: words(`${hands.length} rule(s)`, 'let'), ...extra });
  const unproved = () => leans((who, let_) => `${who} in ${ns} ${let_} them out, and whether that leads to the cluster's API is NOT PROVED. None is written beside it, for where the cluster's API stands is not clear: ${read.why}${more}`, { proved: false, why: read.why, unclear: unsure });
  if ((theirs || !live) && !out.shut) return say('none', `no NetworkPolicy in ${ns}${judged} turns them away: none is written${more}`);
  const closed = !hands.length ? 'it is closed' : `it is closed but for what ${hands.length} other rule(s) there let out, and ${!read.ok ? 'whether that leads to the cluster\'s API is not clear' : proved ? 'that leads to the cluster\'s API too' : 'that does not lead to every address where the cluster\'s API stands'}`;
  if (live && live.metadata.deletionTimestamp) return refuse(`${closed}, and ${name} in ${ns} is being taken away now: run the open again when it is gone. Look at it first: ${look}${more}`);
  // the rule chooses the service's pods by the tree's one label: where their template gives them another, no rule of the open's reaches them, and no rule of another hand's makes up for it
  const astray = !!labels && Object.entries(POD_LABEL).some(([k, v]) => labels[k] !== v), other = `the Deployment ${SERVICE} there gives its pods another label than ${Object.entries(POD_LABEL).map(([k, v]) => `${k}=${v}`).join(',')}, and the open's rule chooses them by that one. A Deployment's selector cannot be changed: while it is at zero, delete that one and make it again from your copy of deploy/fleet-release/releaser.yaml`;
  const inWay = theirs && !proved && (read.ok || !hands.includes(live)) ? `. ${name} in ${ns}, which no open made, is in the open's way too (it makes its own under that name): give that one another name. Look at it first: ${look}` : '';
  if (astray && (theirs || !live)) return refuse(`${closed}, and ${other}, then run the open again${inWay}${more}`);
  if (theirs && proved) return leans((who) => `the way to every address where the cluster's API stands as read now is open by ${who} in ${ns}, which no open made: left as it stands, at the close too${more}`, { proved, to });
  if (theirs && !hands.includes(live)) return refuse(`${closed}, and ${name} in ${ns}, which no open made, does not open it. The open makes its own under that name: give that one another name, then run the open again. Look at it first: ${look}${more}`);
  if (theirs && !read.ok) return unproved();
  const drawn = astray ? { ok: false, why: other } : read, made = live && !theirs && `${name} in ${ns}, made by ${live.metadata.annotations[OUT_MARK] === String(id) ? 'an open of this target' : 'an earlier open'},`;
  if (made && !drawn.ok) return refuse(`${made} stands, and whether it still leads to the cluster's API is not clear: ${drawn.why}. Run the open again once that is settled${more}`, { unclear: astray ? null : unsure });
  if (made) return sameSpec(live.spec, drawn.policy.spec) ? say('kept', `${made} leads to the addresses of the cluster's API as read now: it is kept${more}`, { to }) : refuse(`${made} is not the rule an open would make from the addresses of the cluster's API as read now (they moved, or somebody changed it): run close.mjs first, it takes it away${more}`);
  if (theirs) return refuse(`${name} in ${ns}, which no open made, lets them out, but not to ${missed.length} of the ${ends.length} address(es) and port(s) where the cluster's API stands as read now: a press may lift no hold${more}`,
    { then: `. Give that one another name (the open makes its own under this one), or add beside it the rule this plan prints by hand; then run the open again. Look at it first: ${look}`, byHand: byHandLines(serviceNs, read.policy, items) });
  if (!drawn.ok && others) return unproved();
  if (!drawn.ok) return refuse(`it is closed, and where to open it is not clear: ${drawn.why}${more}`, { unclear: unsure, byHand: byHandLines(serviceNs) });
  return say('write', '', { to, beside: [others && `${others} in ${ns} lets the service's calls out too, and stays as it is`, out.unjudged && count].filter(Boolean).join('. '), object: { ...drawn.policy, metadata: { ...drawn.policy.metadata, annotations: { [OUT_MARK]: String(id) } } } });
}
/** did a read the decision leans on fail (refused, or nobody's answer)? One that came and was not clear is none */
const wayOutUnread = (way) => !!way.unclear && !((way.answers || {})[way.unclear] || {}).ok;
/** the two reads that name each address and port of the API whole (a table cuts the list after three) */
const API_LOOKS = [`kubectl get service ${API.service} -n ${API.ns} -o yaml`, `kubectl get ${API.slices} -n ${API.ns} -l ${API.label}=${API.service} -o yaml`];
/** THE OPEN's LAST WORD where the way it leans on was not proved (主开发 r15541 (a)): that it was not, why, and where to look; else nothing. No address, and no name of another hand's rule: the kit's report keeps it */
const wayOutDoubt = (way, serviceNs) => (way.proved !== false ? '' : `. BUT the way to the cluster's API was NOT PROVED (${way.why}): when a press lifts no hold, look there first — what the rules let out: kubectl get ${NETPOL} -n ${S.shown(serviceNs)} -o yaml; where the API stands: ${API_LOOKS.join('; ')}`);
/** the rule for the owner's hand: K4's own form, the addresses and ports left to fill in; with `whole` (the rule for the addresses read) that one, under the first name of its own that is free among `items`
 *  (another hand's stands under the open's, and one made this way before the API moved may stand under the first) */
function byHandLines(serviceNs, whole = null, items = []) {
  const first = `${K4.EGRESS_NAME}-by-hand`, on = items.map((x) => x.metadata.name), free = (n) => { const called = n > 1 ? `${first}-${n}` : first; return on.includes(called) ? free(n + 1) : called; };
  if (whole) return [`  by hand: kubectl create -f - with this object (each address and port where this cluster says its API stands, as read now; the close leaves it${on.includes(first) ? `; ${first} stands already and stays: look at it, and take it away by hand when nothing needs it` : ''}):`, `    ${JSON.stringify({ ...whole, metadata: { ...whole.metadata, name: free(1) } })}`];
  const { policy } = K4.egressOf({ service: { ip: '192.0.2.1', port: 443 }, endpoints: [{ ip: '192.0.2.1', port: 443 }] }, { serviceNs, podLabel: POD_LABEL });
  const entry = { to: [{ ipBlock: { cidr: '<an address>/<32, or 128 for an IPv6 one>' } }], ports: [{ protocol: 'TCP', port: '<its port>' }] };
  return ['  by hand: kubectl create -f - with this object, ONE entry for each address and port that the two reads name (a port is a number, no quotes about it):',
    ...API_LOOKS.map((l) => `    ${l}`),
    `    ${JSON.stringify({ ...policy, spec: { ...policy.spec, egress: [entry] } }).replace('"<its port>"', '<its port>')}`];
}
/** what no NetworkPolicy tells, in the plan too (主开发 r15541 (d)): under every way that is an address */
const NODES_SAID = '        some network plug-ins apply no address rule toward the cluster\'s own nodes: when a press lifts no hold, look there too';
/** the plan's lines, in the open's order: after the proofs, before the service starts (a refusal has its own line, at the plan's end, with the rule by hand under it) */
const wayOutLines = (way, serviceNs) => (way.act === 'write' ? [`  WRITE let the service call the cluster's API: NetworkPolicy ${K4.EGRESS_NAME} in ${S.shown(serviceNs)} (a new object, made after the proofs; to ${way.to}, and to nothing else)`,
  ...(way.beside ? [`        beside it: ${way.beside}`] : []), '        it stands until the close takes it away by that name; when the cluster\'s API moves to another address, close and open again', NODES_SAID]
  : way.act === 'refuse' ? [] : [`  read  the service's own calls: ${way.words}${way.to ? ` (to ${way.to})` : ''}`, ...(way.to ? [NODES_SAID] : [])]);
/** is the decision still the one the plan showed? (its act, every address, its words, what stands beside it, its refusal) */
const sameWay = (a, b) => ['act', 'to', 'words', 'beside', 'refusal'].every((k) => a[k] === b[k]);
/** WHAT STANDS AFTER THE WRITE, READ and never taken from the act's answer → «as made» · «other» · «absent» · «not read» */
function wayOutBack(rules, object) {
  const items = itemsIn(rules), live = items ? items.find((x) => x.metadata.name === K4.EGRESS_NAME) : null;
  return !items ? 'not read' : !live ? 'absent' : object && byAnOpen(live) && live.metadata.annotations[OUT_MARK] === object.metadata.annotations[OUT_MARK] && sameSpec(live.spec, object.spec) ? 'as made' : 'other';
}
/** WHAT THE CLOSE FINDS before it takes anything away → «absent» · «an open's» · «another hand's» · «not read» */
function wayOutFound(rules) {
  const items = itemsIn(rules), live = items ? items.find((x) => x.metadata.name === K4.EGRESS_NAME) : null;
  return !items ? 'not read' : !live ? 'absent' : byAnOpen(live) ? 'an open\'s' : 'another hand\'s';
}
/** …and whether that rule was changed since it was made: the cluster counts every change of an object's content, from 1 (and one more when its deletion is asked for: of such a rule nothing is said) */
const wayOutEdited = (rules) => { const live = (itemsIn(rules) || []).find((x) => x.metadata.name === K4.EGRESS_NAME); return !!live && !live.metadata.deletionTimestamp && Number.isSafeInteger(live.metadata.generation) && live.metadata.generation > 1; };
/** THE SERVICE's NAMESPACE AS THE ACCESS RULE's BINDING NAMES IT: another one than the close was given → that name, else null (not read, absent, or the same) */
function boundElsewhere(binding, serviceNs) {
  const b = bodyIn(binding), names = ((b && Array.isArray(b.subjects)) ? b.subjects : []).filter((x) => x && x.kind === 'ServiceAccount' && x.name === ACCOUNT && typeof x.namespace === 'string').map((x) => x.namespace);
  return names.length && !names.includes(serviceNs) ? names[0] : null;
}
/** …and was that binding not read at all (refused, nobody's answer, no object)? Then nothing tells that the namespace given is the service's, and the close says so */
const bindingUnread = (binding) => !bodyIn(binding) && !notFound(binding, K4.ROLE);
const outByHand = (serviceNs) => `kubectl delete ${NETPOL} ${K4.EGRESS_NAME} -n ${S.shown(serviceNs)}`, outLook = (serviceNs) => `look at it first: kubectl get ${NETPOL} ${K4.EGRESS_NAME} -n ${S.shown(serviceNs)} -o yaml`;
/** what the open's create may have made, and reads back with no mark of an open (a webhook took it off): the close will leave it, so the closing block carries the one command
 *  (主开发 r15541 (b)). `seen` false: a stop, or a read nobody answered, came before the mark was read, and the words say when that is so */
const wayOutUnmarked = (serviceNs, seen = true) => `    ${outLook(serviceNs)} — ${seen ? 'it carries no mark of an open, so the close leaves it as it is; when this open made it' : `the close takes it away by the mark of an open (its annotation ${OUT_MARK}); when it carries none and this open made it`}, take it away by hand: ${outByHand(serviceNs)}`;
/** a rule of that name with no mark, at the close and in the kit's row: nobody knows from it that no open made it, for a webhook may have taken the mark off */
const wayOutLeft = (serviceNs) => `carries no mark of an open: left as it is. When an open made it all the same, ${outLook(serviceNs)}; then take it away by hand: ${outByHand(serviceNs)}`;

module.exports = { ROLE: K4.ROLE, RECORD_KEY: K4.RECORD_KEY, RECORD_MAP, CODE_MAP, SERVICE, ACCOUNT, CODE_FILES, PRESETS_KEY, FLAG_PATH, CONTAINER, OUTSIDE, identityOf,
  rowsOf, recordObjects, codeObject, listText, patchAs, proofsOf, errText, answerOf, CANI_HEADER, headerOf, oneRuleOf, ruleKind, besideOf, proofVerdict, targetOf, presetsWith, targetIn,
  agreedOf, noFlag, flagReadArgv, recordChanged, recordMap, recordPausedIn, targetRawIn, inFlightOf, rekeyArgv, keyReadBack, recordEndIn, limitsBack, openPlanLines, closePlanLines, stood, closedWords,
  targetFrom, targetKept, DAYS_MAX, REASON_FILE_MAX, TARGET_FILE_MAX, serviceLogOf, logArgv, LOG_TAIL, LOG_BYTES, LOG_SHOWN, limitsOf, END_DAYS_MAX,
  USERS_NS, SERVICE_NS, PRESETS_NAME, POLICY, KIT_READS_FIRST,
  NETPOL, POD_LABEL, OUT_MARK, EGRESS_NAME: K4.EGRESS_NAME, isolates, wayOutOf, wayOutReads, apiAddressOf, wayOutPlan, wayOutLines, sameWay, wayOutUnread, wayOutBack, wayOutFound, wayOutEdited, boundElsewhere, bindingUnread, outDelArgv, outByHand, reaches, wayOutDoubt, wayOutUnmarked, wayOutLeft,
  testBindingName, OVERRIDE_SUFFIX, ruleAllows, HOLDER_GROUPS, HOLDER_ROADS, HOLDERS_NOT_SEEN, notFound, holderReads, holderAnswer, holdersOf, holdersCount, holdersUnread, holdersLines };
