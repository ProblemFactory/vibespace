'use strict';
// ROW B-079b K5 (lane bl-jobs; 主开发 r6838 / r6851): THE STAGE PLAN — the decisions of the owner's commands, PURE (no file, no
// socket, no clock, no child process; a row of test-architecture's PURE set). The runners in deploy/fleet-release/ read cluster FACTS
// with the owner's own rights, hand them here, and run ONLY the argument arrays built here. Names, kinds, counts and closed words
// leave this module — never a value of a release, a Secret's bytes or a seed.
// BUILT NOW: the preflight, the classes of pod template, the diff (T / S and the Secret-key rule), the stage acts and their argument
// arrays, the read-back, the owner's own release patch, the printed plan and the closing block.
// THE SEED (part 2): the mint decision, the values text the runner writes into its private folder, the record's row through the
// WIRE's own publicOfSeed (src/pod-release-wire.js — one truth for the key's form), the adopt act and its accept-list.
// WAITING FOR ITS LINE: the open (the record, the access rule and its proofs — unit K4's ONE renderer, imported when it stands).

const W = require('./pod-release-wire.js');
const MODEL = require('./pod-update-model.js');   // the pod's own model: its parseRoad (unit K2) judges the road where the tree carries it

/** the pod-template annotation the chart renders (unit K3) — the release service's plan takes the SAME string */
const BUILT_FOR = 'vibespace-built-for';
const ID_RE = MODEL.ID_RE;                                          // a target's id: THE MODEL's own (one source; the wire's copy and the chart's pattern are held equal to it)
const RELEASE_RE = /^[a-z0-9](?:[-a-z0-9]{0,51}[a-z0-9])?$/;      // a Helm release name
const NAME_RE = /^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/;       // an object's name
const NS_RE = /^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/;            // a namespace
const SET_KEY_RE = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)*$/;
/** the road's own keys: set by the plan alone (the hold, the generation) or by a file (the seed) — never by an owner's --set */
const SET_RESERVED = ['rollout', 'podUpdate', 'podRelease'];
/** never on any argument array of this plan (memo-3 K5 laws; the platform read's rows H5–H7) */
const FORBIDDEN_FLAGS = Object.freeze(['--atomic', '--force', '--install', '--wait', '--wait-for-jobs', '--recreate-pods', '--reset-values', '--cleanup-on-fail', '--rollback-on-failure']);
/** an act that WRITES to a cluster: the runners run none of these unless the owner's second, explicit word is on the line (r6851 (1)) */
const WRITING = Object.freeze(new Set(['stage', 'release']));

const named = (re, x) => typeof x === 'string' && re.test(x);
/** a name or a word FROM THE FACTS, as printed to the owner's terminal: a closed form — no line break, no escape (r7201 (d)) */
const shown = (x, max = 64) => String(x).replace(/[^A-Za-z0-9._:/=|,+-]/g, '?').slice(0, max);
/** WORDS made of several names, or a fault's message, as printed there: the spaces stay (`shown` is for ONE name, and makes each a «?»); no line break, no
 *  escape, no mark that turns the reading */
const phrase = (x, max = 200) => String(x).replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '?').slice(0, max);
/** the workload objects and the person's volume: a change to them is REFUSED by name, never reviewed through (r7201 (1)) */
const WORKLOAD = new Set(['Deployment', 'StatefulSet', 'DaemonSet', 'ReplicaSet', 'Pod']);
/** THE FACTS the runner hands in, each judged by its read type — an unread one REFUSES by its name (r7201 (2)) */
const FACT_TYPES = Object.freeze({ adopted: 'boolean', hasKey: 'boolean', paused: 'boolean', pendingTemplate: 'boolean', overrideFile: 'boolean', generation: 'count', observedGeneration: 'count', replicas: 'count', updatedReplicas: 'count', revisionStatus: 'word', templateClass: 'word', kind: 'word', builtFor: 'id-or-none' });
const readAs = (t, v) => (t === 'boolean' ? typeof v === 'boolean' : t === 'count' ? Number.isInteger(v) && v >= 0 : t === 'word' ? typeof v === 'string' && v.length > 0 : v === null || typeof v === 'string');
const refusal = (why) => { const e = new Error(why); e.refusal = true; return e; };
/** a release of another chart: its stored values were read and name no user, so no Deployment of this chart was asked for. That is no read that failed */
const NO_USER = 'not a workspace of this chart (its stored values name no user)';
/** …and where it stops every other release too, the stage and the adopt, WHAT ENDS IT (主开发 r15688 (3): never passed over on a guess). A person's
 *  workspace whose user stands in no stored value reads the same, and its home's claim is named by the user: the look and the warning stand first,
 *  and how its user is stored stands in the guide, for a wrong name there takes the home away */
const NO_USER_ENDS = `${NO_USER}. While it stands in this namespace the stage and the adopt write nothing for any release. Look before you act, in «helm get manifest»: a Deployment vibespace-<user> there means a person's workspace; never uninstall it, the home goes with it (deploy/README.md, «A release that names no user»). None there: another chart's release, which belongs in a namespace of its own`;

/** THE CLASS of a pod template (a parsed pod spec, JSON): what a template's proof must cover — the capabilities added, the device
 *  resources, the kinds of volumes, the security settings that decide where a pod can start. Values never enter it: names only. */
function classOf(podSpec) {
  const spec = podSpec || {}, cs = [...(spec.containers || []), ...(spec.initContainers || [])];
  const caps = new Set(), dev = new Set(), vol = new Set(), sec = new Set();
  for (const c of cs) {
    const sc = c.securityContext || {};
    for (const k of ((sc.capabilities || {}).add || [])) caps.add(String(k));
    if (sc.privileged === true) sec.add('privileged');
    if (sc.procMount) sec.add('procMount:' + sc.procMount);
    if (sc.appArmorProfile && sc.appArmorProfile.type) sec.add('appArmor:' + sc.appArmorProfile.type);
    for (const k of Object.keys(((c.resources || {}).limits) || {})) if (!/^(cpu|memory|ephemeral-storage)$/.test(k)) dev.add(k);
  }
  for (const v of (spec.volumes || [])) for (const k of Object.keys(v)) if (k !== 'name') vol.add(k);
  if (spec.hostUsers === false) sec.add('hostUsers:false');
  const list = (s) => [...s].sort().join(',');
  return `caps=${list(caps)}|dev=${list(dev)}|vol=${list(vol)}|sec=${list(sec)}`;
}

/** r7262 (4): the release tool STORES a revision before it applies it, and a refused or cut act leaves that revision behind — a
 *  release whose newest revision is not deployed is NAMED with what the owner does next, never skipped, never «not found». ONE
 *  set of words for the stage, the adopt and the status command (r7313 S3 / S5); null when the newest revision is deployed. */
function revisionWords(status) {
  if (status === 'deployed') return null;
  const st = /^[a-z-]{1,30}$/.test(String(status)) ? status : 'unknown';
  return st === 'failed' ? 'its last revision failed and is left behind (the release is not untouched): roll it back to its last deployed revision (helm rollback), read the live Deployment, then run again'
    : /^pending-/.test(st) ? `its last revision is ${st} — stored, maybe never applied: when no command runs on it, roll it back (helm rollback), read the live Deployment, then run again`
      : st === 'uninstalled' ? 'uninstalled with its history kept (no workload of it stands): look whether its volume claim still stands, then remove its history by hand (helm uninstall without --keep-history) and run again'
        : `its last revision is ${st}: settle it first, read the live Deployment, then run again`;
}

/** THE PREFLIGHT over every release's facts (read-only, the owner's rights; booleans, counts, names and status words only):
 *  { release, namespace, deployment, kind, revisionStatus, adopted, paused, pendingTemplate, generation, observedGeneration,
 *    replicas, updatedReplicas, overrideFile, builtFor (an id, or null when the template carries none), templateClass }
 *  — every fact judged by its read type: a fact the runner could not read REFUSES by its name, never passes (r7201 (2)); a
 *  workload not of the chart's kind refuses (r7201 (c)); a release already HELD for ANOTHER target refuses — release it or roll
 *  it back first, never a silent replacement (r7201 (b)); every name from the facts printed in a closed form (r7201 (d)).
 *  → { ok, refused: [{ release, why }], byHand: [release], classes: { class: [release] }, unproved: [class], proving: [release] } */
function preflight(releases, { proving = [], id = null } = {}) {
  if (!named(ID_RE, id)) throw refusal('the preflight needs the target\'s id (so a release held for another target is never staged over)');   // r7245 (b): required, never skipped by leaving it out
  const refused = [], byHand = [], classes = {}, seen = new Set();
  for (const r of releases || []) {
    const name = r && r.release;
    if (!named(RELEASE_RE, name) || seen.has(name)) { refused.push({ release: shown(name), why: 'not a release name, or named twice' }); continue; }
    seen.add(name);
    // r7262 (4): a newest revision not deployed is NAMED with the next step FIRST — the list read it; a pending install or an
    // uninstalled one has no workload to read, and its true words are the revision's, never «a fact unread»
    const rev = typeof r.revisionStatus === 'string' && r.revisionStatus ? revisionWords(r.revisionStatus) : null;
    if (rev) { refused.push({ release: name, why: rev }); continue; }
    if (r.noUser === true) { refused.push({ release: name, why: NO_USER_ENDS }); continue; }
    if (r.noDeployment === true) { refused.push({ release: name, why: 'no Deployment stands' }); continue; }   // the cluster answered that none is there: no read that failed
    const unread = Object.keys(FACT_TYPES).filter((f) => !readAs(FACT_TYPES[f], r[f]));   // then: an unread values read leaves no Deployment name either (r7313 M1)
    if (unread.length) { refused.push({ release: name, why: `a fact unread: ${unread.join(', ')}` }); continue; }
    if (!named(NS_RE, r.namespace) || !named(NAME_RE, r.deployment)) { refused.push({ release: name, why: 'its namespace or Deployment name is not a name' }); continue; }
    if (r.kind !== 'Deployment') { refused.push({ release: name, why: `a workload not of the chart's kind (${shown(r.kind, 20)})` }); continue; }
    if (r.adopted !== true) { refused.push({ release: name, why: 'not adopted yet: --adopt first' }); continue; }
    if (r.pendingTemplate === true && r.paused !== true) { refused.push({ release: name, why: 'a pending template, NOT held' }); continue; }
    if (r.paused === true && r.pendingTemplate === true && r.builtFor !== id) { refused.push({ release: name, why: `already held for another target (${r.builtFor === null ? 'no id' : shown(r.builtFor, 40)}): release it or roll it back first` }); continue; }
    if (r.paused !== true && (r.observedGeneration !== r.generation || r.updatedReplicas !== r.replicas)) { refused.push({ release: name, why: 'mid-rollout' }); continue; }
    if (r.overrideFile !== true) { byHand.push(name); continue; }   // named: its pod cannot ask the release service (no override file)
    const k = r.templateClass;
    (classes[k] = classes[k] || []).push(name);
  }
  const ok_ = new Set(Object.values(classes).flat());
  const prov = (proving || []).filter((p) => ok_.has(p));
  for (const p of proving || []) if (!ok_.has(p)) refused.push({ release: shown(p), why: 'named to prove, but not a release this plan stages' });
  const unproved = Object.keys(classes).filter((k) => !classes[k].some((n) => prov.includes(n))).sort();
  return { ok: refused.length === 0 && unproved.length === 0, refused, byHand: byHand.sort(), classes, unproved, proving: prov };
}

/** THE DIFF of one release, in memory: the stored manifest's objects against the new render's, each { kind, name, digest } (a
 *  digest of the object with every Secret's data left out), the Deployment with { specDigest (the spec minus its pod template),
 *  templateDigest, claims (the volume claims its template names) }, each Secret with { keys } and the stored Deployment's
 *  template with { secretRefs: [{ secret, key }] }.
 *  → { template: bool, side: [{ kind, name, change }], removedKeys: [{ secret, key }], refusedObjects, outside: [secret], ok,
 *      needsSideReview } */
function diffOf({ stored = [], rendered = [], secretRefs = [] } = {}, { sideReviewed = false } = {}) {
  const key = (o) => `${o.kind}/${o.name}`, S = new Map(stored.map((o) => [key(o), o])), R = new Map(rendered.map((o) => [key(o), o]));
  // A PERSON's VOLUME AND THE WORKLOAD's KIND ARE REFUSED, NEVER REVIEWED (r7201 (1)): a volume claim removed or changed
  // (its digest covers its metadata, so a change of its keeping is a change), and a workload object added or removed (a change of
  // kind is one of each) — whatever the review flag says: a reviewed list must never delete a person's home
  const side = [], refusedObjects = []; let template = false;
  // r7245 (d): an ADDED claim loses nothing of a person — it rides the review flag; a removed, replaced or changed one stays refused
  const sideOr = (o, change) => (((o.kind === 'PersistentVolumeClaim' && change !== 'added') || WORKLOAD.has(o.kind)) ? refusedObjects : side).push({ kind: o.kind, name: o.name, change });
  for (const [k, o] of R) {
    const s = S.get(k);
    if (!s) { sideOr(o, 'added'); continue; }
    if (o.kind === 'Deployment') {
      if (o.templateDigest !== s.templateDigest) template = true;
      if (o.specDigest !== s.specDigest) side.push({ kind: o.kind, name: o.name, change: 'changed outside its pod template' });
      // r7313 M2: THE HOME A WORKLOAD MOUNTS — a claim the stored template names, gone from the render (another existingClaim by a
      // set, a home volume dropped or renamed by a new chart), is REFUSED whatever the review flag says; a newly named one rides it
      const was = s.claims || [], now = o.claims || [];
      for (const c of was) if (!now.includes(c)) refusedObjects.push({ kind: 'PersistentVolumeClaim', name: c, change: `no longer mounted by ${o.name}` });
      for (const c of now) if (!was.includes(c)) side.push({ kind: 'PersistentVolumeClaim', name: c, change: `newly mounted by ${o.name}` });
      continue;
    }
    if (o.digest !== s.digest || (o.kind === 'Secret' && JSON.stringify([...(o.keys || [])].sort()) !== JSON.stringify([...(s.keys || [])].sort()))) sideOr(o, 'changed');
  }
  for (const [k, s] of S) if (!R.has(k)) sideOr(s, 'removed');
  // STAGING ONLY ADDS KEYS: a Secret key the RUNNING (old) template names, gone from the render, would stop that pod's next
  // container start (platform read B6) — refused outright, never reviewed through
  const removedKeys = [], outside = new Set();
  for (const ref of secretRefs || []) {
    const now = R.get(`Secret/${ref.secret}`);
    // r7313 M4: a Secret NEITHER stream renders is minted outside the release (the chart's operations-log Secret): the stage neither
    // renders nor removes it — NAMED «outside the release», never counted as a removed key
    if (!now && !S.has(`Secret/${ref.secret}`)) { outside.add(ref.secret); continue; }
    if (!now || !(now.keys || []).includes(ref.key)) removedKeys.push({ secret: ref.secret, key: ref.key });
  }
  side.sort((a, b) => key(a).localeCompare(key(b))); refusedObjects.sort((a, b) => key(a).localeCompare(key(b)));
  return { template, side, removedKeys, refusedObjects, outside: [...outside].sort(), needsSideReview: side.length > 0, ok: removedKeys.length === 0 && refusedObjects.length === 0 && (side.length === 0 || sideReviewed === true) };
}

/** one owner's `--set key=value`, checked: a key path of plain names, never the road's own keys, a value of one line (≤ 200) */
function checkedSet(s) {
  const t = String(s), i = t.indexOf('=');
  if (i <= 0) throw refusal('a --set is key=value');
  const k = t.slice(0, i), v = t.slice(i + 1);
  if (!SET_KEY_RE.test(k)) throw refusal(`--set ${JSON.stringify(k.slice(0, 60))}: the key is not a path of plain names`);
  if (SET_RESERVED.includes(k.split('.')[0])) throw refusal(`--set ${k}: the road's own keys are set by the plan, never by --set`);
  if (/[\r\n]/.test(v) || v.length > 200) throw refusal(`--set ${k}: one line of at most 200 characters`);
  // HELM SPLITS ONE --set ON ITS COMMAS (and reads a backslash as an escape): «image.tag=2.4,rollout.hold=false» would reach the
  // road's own keys after the plan's hold (r7201 (3)) — one key per --set, refused by name
  if (/[,\\]/.test(v)) throw refusal(`--set ${k}: one key per --set — a value with a comma or a backslash is refused (helm would split it); a list goes in a values file (-f)`);
  return `${k}=${v}`;
}
/** THE STAGE's argument array (helm): today's upgrade, HELD, the generation, the owner's checked --set list, a description — never
 *  a forbidden flag, never a value of the seed (the seed rides a values FILE, unit K1's form, wired later) */
function stageArgv({ release, namespace, chart, id, sets = [], valuesFile = null }) {
  if (!named(RELEASE_RE, release) || !named(NS_RE, namespace)) throw refusal('the release or its namespace is not a name');
  if (typeof chart !== 'string' || !chart || chart.startsWith('-') || /[\r\n]/.test(chart)) throw refusal('the chart is a path');
  if (!named(ID_RE, id)) throw refusal('the target id is not an id');
  const argv = ['upgrade', release, chart, '-n', namespace, '--reuse-values', '--set', 'rollout.hold=true', '--set', `podUpdate.generation=${id}`];
  for (const s of sets) argv.push('--set', checkedSet(s));
  if (valuesFile !== null) { if (!fileOk(valuesFile)) throw refusal('the values file is an absolute path'); argv.push('-f', valuesFile); }   // a release's freshly minted seed
  argv.push('--description', `pod-update ${id}`);
  return argv;
}
/** THE OWNER's OWN RELEASE of one staged Deployment: three operations from constants and the id ONLY — the patch lands whole or
 *  not at all (test the hold, test the template's id, then lift the hold). The release service's patch is the same three. */
function releasePatch(id) {
  if (!named(ID_RE, id)) throw refusal('the target id is not an id');
  return [
    { op: 'test', path: '/spec/paused', value: true },
    { op: 'test', path: `/spec/template/metadata/annotations/${BUILT_FOR.replace(/~/g, '~0').replace(/\//g, '~1')}`, value: id },
    { op: 'replace', path: '/spec/paused', value: false },
  ];
}
/** the kubectl argument array of that release (the owner's rights; one object, one name) */
function releaseArgv({ deployment, namespace, id }) {
  if (!named(NAME_RE, deployment) || !named(NS_RE, namespace)) throw refusal('the Deployment or its namespace is not a name');
  return ['patch', 'deployment', deployment, '-n', namespace, '--type', 'json', '-p', JSON.stringify(releasePatch(id))];
}

/** THE ADDRESS of the release service: an ORIGIN, as strict as a pattern can be — the chart's own pattern, character for character
 *  (deploy/helm/vibespace-user/templates/main.yaml $origin; scripts/test-fleet-release-chart.mjs holds the two equal): a lower-case
 *  scheme and host (its last label not a number) or four decimal parts with no leading zero, a port only when not the scheme's own,
 *  one optional «/»; no IPv6 literal and no internationalized name (the platform writes them back in its own form); at most 200. THE POD IS THE JUDGE (unit K2's
 *  parseRoad: the string as written equals its parsed origin) — seedValuesText asks it too where the tree carries it. */
const ORIGIN_SRC = '^https?://(?:(?:[a-z0-9_-]+\\.)*(?:[a-z_-][a-z0-9_-]*|[1-9][0-9]*[a-z_-][a-z0-9_-]*|0[a-wyz_-][a-z0-9_-]*|0[0-9]+[a-z_-][a-z0-9_-]*)\\.?|(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])(?:\\.(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])){3})(?::(?:6553[0-5]|655[0-2][0-9]|65[0-4][0-9][0-9]|6[0-4][0-9][0-9][0-9]|[1-5][0-9][0-9][0-9][0-9]|[1-9][0-9]{0,3}|0))?/?$';
const ORIGIN_RE = new RegExp(ORIGIN_SRC);
const urlOk = (u) => typeof u === 'string' && u.length <= 200 && ORIGIN_RE.test(u) && !/^http:\/\/[^/]*:80\/?$/.test(u) && !/^https:\/\/[^/]*:443\/?$/.test(u) && !u.includes('xn--');
/** a release needs a seed minted when its stored values carry none (`hasKey`, a boolean the runner reads; never the value) */
const keyNeeded = (f) => !(f && f.hasKey === true);
/** THE VALUES TEXT the runner writes (mode 0600) into its own private folder and hands Helm by `-f` — the ONLY way the seed travels:
 *  never an argument, never printed. JSON (a values file may be JSON). The seed's form is the wire's (KEY_RE). «The pod is the
 *  judge» (the model's parseRoad, unit K2) is NOT in this tree yet: until the runners' unit brings it, that check does nothing and
 *  the origin pattern alone stands (r7201 (f)). */
function seedValuesText({ url, key }, { parseRoad = MODEL.parseRoad } = {}) {
  if (!urlOk(url)) throw refusal('the release service\'s address is not an http or https ORIGIN of at most 200 characters, written as the pod reads it (a lower-case scheme and host, a port only when not the scheme\'s own, at most one trailing slash; no user part, path, query or fragment)');
  if (typeof key !== 'string' || !W.KEY_RE.test(key) || !MODEL.KEY_RE.test(key)) throw refusal('the seed is not the 44-character base64 of 32 bytes (its value is not shown)');
  if (typeof parseRoad === 'function' && !parseRoad({ url, key })) throw refusal('the pod\'s own model reads this address and seed as no road (its value is not shown)');
  return JSON.stringify({ podRelease: { url, key } }) + '\n';
}
/** THE RECORD's ROW of one release (unit K4's record shape: { who, deployment, pub }): `who` is the chart's VIBESPACE_INSTANCE_NAME
 *  (the release's user), the public half through the wire's own publicOfSeed — the seed itself never enters the record */
function recordRow({ who, deployment, seed }, crypto) {
  if (!named(W.WHO_RE, who) || !named(NAME_RE, deployment)) throw refusal('the row\'s name or Deployment is not a name');
  if (typeof seed !== 'string' || !W.KEY_RE.test(seed)) throw refusal('the seed is not the 44-character base64 of 32 bytes (its value is not shown)');
  return { who, deployment, pub: W.publicOfSeed(seed, crypto) };
}
/** a values file's path: absolute, one line, never a flag */
const fileOk = (f) => typeof f === 'string' && f.startsWith('/') && !/[\r\n]/.test(f);
/** THE ADOPT act (memo-3 «howTheRoadArrives» (2)): the new chart, HELD, the road's field from the values FILE — restarting nothing */
function adoptArgv({ release, namespace, chart, valuesFile }) {
  if (!named(RELEASE_RE, release) || !named(NS_RE, namespace)) throw refusal('the release or its namespace is not a name');
  if (typeof chart !== 'string' || !chart || chart.startsWith('-') || /[\r\n]/.test(chart)) throw refusal('the chart is a path');
  if (!fileOk(valuesFile)) throw refusal('the values file is an absolute path');
  return ['upgrade', release, chart, '-n', namespace, '--reuse-values', '--set', 'rollout.hold=true', '-f', valuesFile, '--description', 'adopt the release road'];
}
/** a release's own override Secret is its Deployment's name and this (the chart; pinned by test-fleet-open-plan §8) */
const OVERRIDE_SUFFIX = '-preset-override';
/** the adopt's dry-run diff is accepted EXACTLY: the Deployment changed outside its template (the paused line), this release's
 *  override Secret (the road's field), its egress policy (the one entry) — nothing in the pod template, nothing added or removed. `words`: what more it
 *  would change, each thing named (a key gone and an object never staged too), for the adopt's and the rekey's refusal */
function adoptDiffOk(d, { deployment }) {
  const allowed = new Set([`Deployment/${deployment}/changed outside its pod template`, `Secret/${deployment}${OVERRIDE_SUFFIX}/changed`, `NetworkPolicy/${deployment}/changed`]);
  const extra = (d.side || []).map((x) => `${x.kind}/${x.name}/${x.change}`).filter((k) => !allowed.has(k));
  const gone = (d.removedKeys || []).map((k) => `the key ${k.key} of ${k.secret} removed`), never = (d.refusedObjects || []).map((k) => `${k.kind}/${k.name} ${k.change}`);
  const words = d.template ? 'the pod template' : [...extra, ...gone, ...never].map((x) => phrase(x, 160)).join(', ');
  return { ok: !d.template && extra.length === 0 && gone.length === 0 && never.length === 0, extra, template: !!d.template, words };
}
/** THE ADOPT's CHOICE for one release (主开发 r7313 M1 / S3), from the facts the runner read: every fact judged by its read type
 *  FIRST — a presence never read is null, never «absent», so a values read that failed or timed out REFUSES by name and never
 *  mints a new seed over a standing one; the newest revision deployed (else named with the next step); the chart's kind; the
 *  LIVE workload observed and settled; then adopted (skipped, the live state said), no override file (skipped: by hand), a key
 *  standing on a release not adopted (refused). → { act: 'adopt' } | { skip: words } | { refused: words } */
function adoptChoice(f) {
  const r = f || {}, rev = typeof r.revisionStatus === 'string' && r.revisionStatus ? revisionWords(r.revisionStatus) : null;
  if (rev) return { refused: rev };
  if (r.noUser === true) return { refused: NO_USER_ENDS };
  if (r.noDeployment === true) return { refused: 'no Deployment stands' };
  const unread = Object.keys(FACT_TYPES).filter((k) => !readAs(FACT_TYPES[k], r[k]));
  if (unread.length) return { refused: `a fact unread: ${unread.join(', ')}` };
  if (r.kind !== 'Deployment') return { refused: `a workload not of the chart's kind (${shown(r.kind, 20)})` };
  if (!named(NAME_RE, r.deployment)) return { refused: 'its Deployment name is not a name' };
  const moving = r.observedGeneration !== r.generation || (r.paused !== true && r.updatedReplicas !== r.replicas);
  // r7393 (8), the lane's choice: an ADOPTED release is never written by the adopt — it is SKIPPED with its live state said (a
  // person pressing «allow the restart» during the run leaves it mid-rollout), never a refusal of the whole run
  if (r.adopted === true) return { skip: `already adopted — its live workload ${moving ? 'mid-rollout (a change not yet observed, or pods updating)' : r.paused === true ? 'held' : 'running'}: nothing written to it`, as: 'adopted' };
  if (r.overrideFile !== true) return { skip: 'no override file: it stays on the by-hand road', as: 'byHand' };
  // r7393 (3): a workload PAUSED BY HAND outside the road (its record holds no hold) is refused BEFORE any write
  if (r.paused === true) return { refused: 'paused outside the road (held by hand while its record holds no hold): release it by hand, or adopt it by hand' };
  if (moving) return { refused: 'its live workload is mid-rollout (a change not yet observed, or pods not yet updated): run again when it settles' };
  if (r.hasKey === true) return { refused: 'a key stands but the release is not adopted — rekey it (R2) or adopt it by hand' };
  return { act: 'adopt' };
}
/** THE ADOPT's CLOSING WORD (r7393 (2)): the adopted, the skipped and the by-hand releases BY NAME — never «every listed
 *  release» when some were skipped or none was adopted */
function adoptClosing({ adopted = [], skipped = [], byHand = [] } = {}) {
  const names = (xs) => xs.map((n) => shown(n)).join(', ');
  return `${adopted.length ? `ADOPTED ${adopted.length} release(s), each held with its road: ${names(adopted)}` : 'NOTHING ADOPTED'}${skipped.length ? `; skipped (already adopted): ${names(skipped)}` : ''}${byHand.length ? `; by hand (no override file): ${names(byHand)}` : ''}`;
}
/** THE ADOPT's READ-BACK (r7313 S3), from the LIVE workload read again after the act: held, its generation observed, nothing
 *  restarted, the record carrying the road — a fact not read is «not read», never «not held». → { ok, why } */
function adoptReadBack(f) {
  const d = f || {}, unread = ['paused', 'generation', 'observedGeneration', 'replicas', 'updatedReplicas', 'adopted', 'hasKey'].filter((k) => !readAs(FACT_TYPES[k], d[k]));
  if (unread.length) return { ok: false, why: `not read (${unread.join(', ')})` };
  if (d.paused !== true) return { ok: false, why: 'not held' };
  if (d.observedGeneration !== d.generation) return { ok: false, why: 'not observed yet' };
  if (d.updatedReplicas !== d.replicas) return { ok: false, why: 'with a pod restarting' };
  if (d.adopted !== true || d.hasKey !== true) return { ok: false, why: 'its record does not carry the road' };
  return { ok: true, why: 'held, nothing restarted' };
}

/** THE READ-BACK of a staged release (the Deployment's own fields, platform read D1): held, observed, nothing rebuilt, the pending
 *  template carrying the id → { ok, why } */
function readBack(f, id) {
  const d = f || {};
  // r7245 (a): its facts judged by their read type, as the preflight's — an empty read after a stage never reads as «staged»
  const unread = ['paused', 'generation', 'observedGeneration', 'updatedReplicas', 'builtFor'].filter((k) => !readAs(FACT_TYPES[k], d[k]));
  if (unread.length) return { ok: false, why: `a fact unread: ${unread.join(', ')}` };
  if (d.paused !== true) return { ok: false, why: 'not held' };
  if (d.observedGeneration !== d.generation) return { ok: false, why: 'not observed yet' };
  if (d.updatedReplicas !== 0) return { ok: false, why: 'a pod of the new template stands while held' };
  if (d.builtFor !== id) return { ok: false, why: 'its pending template carries another id' };
  return { ok: true, why: 'staged and held' };
}

/** THE STAGE ACTS, in order (stop at the first failure — the runner's): every proving release first (stage, read back, the owner's
 *  own release, wait for its pod, read the pod's built-for id), then the rest (stage, read back); a release whose pending template
 *  already carries the id is not staged again (a re-run is safe); the open waits for its lines. */
function stageActs({ id, releases, proving = [], chart, sets = [] }) {
  if (!named(ID_RE, id)) throw refusal('the target id is not an id');
  const byName = new Map((releases || []).map((r) => [r.release, r])), acts = [];
  // a release whose template already carries the id is never staged again: held → it waits for its release; RELEASED (a proving
  // release on a second run) → it is never held again (r7201 (b))
  const stageOf = (r) => (r.builtFor === id ? [{ act: 'skip', release: r.release, why: r.paused === true ? 'already staged for this id' : 'already released on this id: never held again' }]
    : [{ act: 'stage', release: r.release, argv: stageArgv({ release: r.release, namespace: r.namespace, chart, id, sets }) }, { act: 'readBack', release: r.release }]);
  for (const p of proving) {
    const r = byName.get(p); if (!r) throw refusal(`${shown(p)}: not a release of this plan`);
    acts.push(...stageOf(r));
    if (!(r.builtFor === id && r.paused !== true)) acts.push({ act: 'release', release: p, argv: releaseArgv({ deployment: r.deployment, namespace: r.namespace, id }) });
    acts.push({ act: 'awaitReady', release: p }, { act: 'readPodBuiltFor', release: p });
  }
  for (const r of [...byName.values()].filter((x) => !proving.includes(x.release)).sort((a, b) => a.release.localeCompare(b.release))) acts.push(...stageOf(r));
  for (const a of acts) if (a.argv && a.argv.some((x) => FORBIDDEN_FLAGS.includes(x))) throw refusal(`${a.release}: a forbidden flag`);
  return acts;
}

/** THE PRINTED PLAN (r6851 (1): a typo never acts — this is what the owner reads before the second word): the releases by class,
 *  each act in closed words, what stands afterwards. Names and the id only. */
function planLines({ id, pre, acts }) {
  const out = [`target ${shown(id, 40)}: ${Object.values(pre.classes).flat().length} release(s) in ${Object.keys(pre.classes).length} class(es); ${pre.byHand.length} by hand (no override file)`];
  for (const k of Object.keys(pre.classes).sort()) out.push(`  class ${shown(k, 300)}: ${pre.classes[k].map((n) => shown(n)).join(', ')}${pre.classes[k].some((n) => pre.proving.includes(n)) ? '' : '  — NO PROVING RELEASE'}`);
  for (const r of pre.refused) out.push(`  REFUSED ${shown(r.release)}: ${r.why}`);
  for (const a of acts || []) out.push(`  ${WRITING.has(a.act) ? 'WRITE' : 'read '} ${a.act} ${shown(a.release)}${a.why ? ` (${a.why})` : ''}`);
  out.push(`afterwards: every listed release staged for ${shown(id, 40)} and HELD; each proving release rebuilt on it; nothing opened yet`);
  return out;
}
/** the release service in closed words: running · at zero · absent (its read answered «not found») · not read */
const serviceWords = (x) => (x && x.service === false ? 'absent' : x && Number.isInteger(x.serviceReplicas) ? (x.serviceReplicas > 0 ? 'running' : 'at zero') : x && x.service === true ? 'present, its replica count not read' : 'not read');   // r7935 (7): the service read, only its count not
/** a release's hold and the target of its template in closed words: a hold never read is never «not held» */
const holdWords = (r) => (r.noUser === true ? NO_USER : r.noDeployment === true ? 'no Deployment stands' : typeof r.paused !== 'boolean' ? 'its Deployment not read' : `${r.paused ? 'held' : 'not held'}; template for ${named(ID_RE, r.builtFor) ? r.builtFor : 'no id'}`);
/** THE CLOSING BLOCK (r6851 (3)): what stands, read back from the cluster at every exit — the runner hands the facts */
function closingBlock(f) {
  const x = f || {}, yes = (b) => (b === true ? 'present' : b === false ? 'absent' : 'not read'), out = ['WHAT STANDS NOW:'];   // a presence never read is said so, never «absent»
  for (const r of x.releases || []) out.push(`  ${shown(r.release)}: ${holdWords(r)}`);
  out.push(`  the record ${yes(x.record)} · the code ${yes(x.code)} · the access rule ${yes(x.role)} · its binding ${yes(x.binding)} · the service ${serviceWords(x)} · the target ${yes(x.target)}`);
  out.push(`  the fence ${yes(x.policy)} · its binding ${yes(x.policyBinding)}`, `  the service's way out to the cluster's API (a NetworkPolicy of the name an open gives it, whoever made it) ${yes(x.wayOut)}`);
  return out;
}

/** the names of a release's facts that are not of their read type (the preflight's own judgement, for the status command) */
const unreadOf = (r) => Object.keys(FACT_TYPES).filter((f) => !readAs(FACT_TYPES[f], (r || {})[f]));

module.exports = { BUILT_FOR, OVERRIDE_SUFFIX, ID_RE, FORBIDDEN_FLAGS, WRITING, SET_RESERVED, FACT_TYPES, NO_USER, NO_USER_ENDS, shown, phrase, unreadOf, revisionWords, serviceWords, classOf, preflight, diffOf, checkedSet, stageArgv, releasePatch, releaseArgv, readBack, stageActs, planLines, closingBlock,
  ORIGIN_SRC, ORIGIN_RE, urlOk, keyNeeded, seedValuesText, recordRow, adoptArgv, adoptDiffOk, adoptChoice, adoptReadBack, adoptClosing };
