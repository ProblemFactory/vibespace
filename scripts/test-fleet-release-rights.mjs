#!/usr/bin/env node
// test-fleet-release-rights — row B-079b, unit K4 (主开发 r6839 / r6845): THE RIGHTS RATCHET of the fleet's release service.
// FAST, text and objects only. The standing files (deploy/fleet-release/*.yaml) are written in YAML's JSON form ON PURPOSE
// (r6845 (4)): read here with the runtime's own JSON parser, no reader written. Clause by clause, every widening RED:
// §1 THE ONE RULE (the renderer's Role, over many lists): one rule, one verb (patch), apps/deployments, never an empty or absent
//    name list, no read verb, nothing on secrets / configmaps / pods / replicasets / claims / events / a subresource, no RBAC
//    object, nothing cluster-scoped; the binding's one subject.
// §2 THE STANDING FILES: only the kinds named; no Role, binding, Secret or anything cluster-wide but the service's namespace
//    and the two admission objects.
// §3 THE SERVICE's BODY: replicas 0, no automounted token, the hand-declared projected token (600 s) and the CA, non-root,
//    read-only root, no privilege escalation, every capability dropped, one port, no host anything, no Secret, no health route.
// §4 THE NETWORK: default-deny; ingress in ONE from-entry (the users' namespace AND the chart's label) on the one port; no
//    standing egress (the owner's open renders it from the cluster's own addresses: egressOf).
// §5 THE FENCE (admission): Fail; UPDATE of apps/deployments; the username arm never dropped; the four validations through
//    has(); never metadata compared whole; the binding Denies in the users' namespace.
// §6 THE SCRIPT's TEXT: no child process, no helm, no kubectl, TLS verification on with the mounted CA, no redirect followed,
//    the answer's body never read; ONE route.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113: the scratch import first (after node's own); r6930 F6: no unused binding
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 400) : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const P = require(path.join(REPO, 'src/fleet-release-plan.js'));
const W = require(path.join(REPO, 'src/pod-release-wire.js'));
const DIR = path.join(REPO, 'deploy/fleet-release');
const itemsOf = (f) => { const o = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); return o.kind === 'List' ? o.items : [o]; };

/** THE RULE's JUDGE — a Role (or anything with rules) → the list of what widens it ([] = the one rule) */
function widenings(obj) {
  const out = [];
  if (!obj || obj.kind !== 'Role') out.push(`kind ${obj && obj.kind} (a Role only: nothing cluster-scoped)`);
  const rules = (obj && obj.rules) || [];
  if (rules.length !== 1) out.push(`${rules.length} rules (exactly one)`);
  for (const r of rules) {
    if (!same(r.apiGroups, ['apps'])) out.push(`apiGroups ${JSON.stringify(r.apiGroups)}`);
    if (!same(r.resources, ['deployments'])) out.push(`resources ${JSON.stringify(r.resources)}`);
    if (!same(r.verbs, ['patch'])) out.push(`verbs ${JSON.stringify(r.verbs)}`);
    if (!Array.isArray(r.resourceNames) || r.resourceNames.length === 0) out.push('no resourceNames (an empty or absent list grants every Deployment)');
    else if (r.resourceNames.some((n) => typeof n !== 'string' || !P.LABEL_RE.test(n))) out.push('a name off its pattern');
    if (r.nonResourceURLs) out.push('nonResourceURLs');
    for (const k of Object.keys(r)) if (!['apiGroups', 'resources', 'verbs', 'resourceNames'].includes(k)) out.push(`a field ${k}`);
  }
  return out;
}

console.log('§1 THE ONE RULE — the renderer\'s Role over many lists');
{
  const names = { serviceNs: 'rollout-system', account: 'releaser' };
  const pub = () => W.publicOfSeed(crypto.randomBytes(32).toString('base64'), crypto);
  const lists = [1, 2, 7, 40].map((n) => Array.from({ length: n }, (_, i) => ({ who: `u${i}`, deployment: `vibespace-u${i}`, pub: pub() })));
  const rendered = lists.map((rows) => P.rightsOf({ id: '2026-12-a', ns: 'fleet-users', rows }, names));
  const bad = rendered.map((r, i) => ({ n: lists[i].length, ok: r.ok, w: r.ok ? widenings(r.role) : ['not rendered'] })).filter((x) => !x.ok || x.w.length);
  ok(bad.length === 0, 'for 1, 2, 7 and 40 staged rows: ONE Role, ONE rule — apps / deployments / patch / the staged names — nothing else', bad);
  ok(rendered.every((r, i) => r.role.rules[0].resourceNames.length === lists[i].length && r.binding.subjects.length === 1 && r.binding.subjects[0].kind === 'ServiceAccount' && r.binding.subjects[0].namespace === 'rollout-system' && r.binding.kind === 'RoleBinding' && r.role.metadata.namespace === 'fleet-users' && r.binding.metadata.namespace === 'fleet-users'),
    'every name staged is named, and only those; ONE subject (the service\'s account, its namespace written out); both objects in the users\' namespace');
  ok(!P.rightsOf({ id: '2026-12-a', ns: 'fleet-users', rows: [] }, names).ok, 'zero names: no Role at all');
  // reds: each planted widening is named by the judge
  const base = rendered[1].role;
  const planted = [   // r6930 F5: each caught for ITS OWN reason, by name
    ['a read verb', { ...base, rules: [{ ...base.rules[0], verbs: ['patch', 'get'] }] }, /^verbs \["patch","get"\]/],
    ['a list verb', { ...base, rules: [{ ...base.rules[0], verbs: ['list'] }] }, /^verbs \["list"\]/],
    ['an empty name list', { ...base, rules: [{ ...base.rules[0], resourceNames: [] }] }, /^no resourceNames/],
    ['no name list', { ...base, rules: [{ apiGroups: ['apps'], resources: ['deployments'], verbs: ['patch'] }] }, /^no resourceNames/],
    ['secrets', { ...base, rules: [{ ...base.rules[0], resources: ['secrets'] }] }, /^resources \["secrets"\]/],
    ['a subresource', { ...base, rules: [{ ...base.rules[0], resources: ['deployments/scale'] }] }, /^resources \["deployments\/scale"\]/],
    ['a second rule', { ...base, rules: [base.rules[0], { apiGroups: [''], resources: ['configmaps'], verbs: ['patch'], resourceNames: ['x'] }] }, /^2 rules/],
    ['a ClusterRole', { ...base, kind: 'ClusterRole' }, /^kind ClusterRole/],
  ];
  const missed = planted.filter(([, o, re]) => !widenings(o).some((w) => re.test(w))).map(([n, o]) => `${n}: ${widenings(o).join(' | ') || 'nothing named'}`);
  ok(missed.length === 0, `RED: each of ${planted.length} planted widenings is named by the judge for ITS OWN reason (a read verb, a list verb, an empty or absent name list, secrets, a subresource, a second rule, a ClusterRole)`, missed);
}

console.log('§2 THE STANDING FILES — only the kinds named, in the JSON form');
const FILES = ['namespace.yaml', 'releaser.yaml', 'networkpolicy.yaml', 'admission.yaml'];
const ALL = FILES.flatMap((f) => itemsOf(f).map((o) => ({ f, o })));
{
  ok(FILES.every((f) => { try { JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); return true; } catch { return false; } }), 'r6845 (4): every standing file is YAML\'s JSON form — the runtime\'s own parser reads it (no reader written)');
  const kinds = ALL.map(({ o }) => o.kind).sort();
  ok(same(kinds, ['Deployment', 'Namespace', 'NetworkPolicy', 'NetworkPolicy', 'Service', 'ServiceAccount', 'ValidatingAdmissionPolicy', 'ValidatingAdmissionPolicyBinding']), 'the kinds, exactly: the namespace, the account, the Deployment, the headless Service, two network rules, the admission policy and its binding', kinds);
  const forbidden = ALL.filter(({ o }) => /^(Cluster)?Role(Binding)?$|^Secret$|^Pod$|^Job$|^CronJob$|^DaemonSet$|^StatefulSet$/.test(o.kind)).map(({ f, o }) => `${f}: ${o.kind}`);
  ok(forbidden.length === 0, 'no Role, no binding, no Secret, no other workload among the standing files: the Role exists only from open to close, rendered by the owner\'s command', forbidden);
  const clusterScoped = ALL.filter(({ o }) => !o.metadata.namespace).map(({ o }) => o.kind).sort();
  ok(same(clusterScoped, ['Namespace', 'ValidatingAdmissionPolicy', 'ValidatingAdmissionPolicyBinding']), 'nothing cluster-wide but the service\'s own namespace and the two admission objects', clusterScoped);
  const sns = new Set(ALL.filter(({ o }) => o.metadata.namespace).map(({ o }) => o.metadata.namespace));
  ok(same([...sns], ['rollout-system']) && JSON.stringify(ALL).match(/rollout-system|fleet-users/g).length > 0 && !/vibespace\.example|\.corp|\.internal\b/.test(JSON.stringify(ALL)), 'every namespaced object in the service\'s own namespace; made-up names only', [...sns]);
}

console.log('§3 THE SERVICE\'s BODY');
{
  const sa = ALL.find(({ o }) => o.kind === 'ServiceAccount').o, dep = ALL.find(({ o }) => o.kind === 'Deployment').o, svc = ALL.find(({ o }) => o.kind === 'Service').o;
  const pod = dep.spec.template.spec, c = pod.containers;
  ok(sa.automountServiceAccountToken === false && pod.automountServiceAccountToken === false && dep.spec.replicas === 0 && pod.serviceAccountName === sa.metadata.name, 'the account and the pod: no automounted token; the Deployment at replicas 0 at rest');
  const sc = c[0] && c[0].securityContext || {};
  ok(c.length === 1 && !pod.initContainers && pod.securityContext.runAsNonRoot === true && sc.readOnlyRootFilesystem === true && sc.allowPrivilegeEscalation === false && sc.privileged === false && same(sc.capabilities, { drop: ['ALL'] }) && pod.securityContext.seccompProfile.type === 'RuntimeDefault',
    'ONE container: non-root, read-only root, no privilege escalation, not privileged, every capability dropped, the runtime\'s default seccomp');
  ok(!pod.hostNetwork && !pod.hostPID && !pod.hostIPC && c[0].ports.length === 1 && c[0].ports[0].protocol === 'TCP' && !c[0].envFrom && !(c[0].env || []).some((e) => e.valueFrom), 'no host anything; ONE TCP port; no environment from a Secret or anywhere else', c[0].env);
  const vols = pod.volumes;
  const kindsOf = vols.map((v) => Object.keys(v).filter((k) => k !== 'name')[0]).sort();
  const proj = vols.find((v) => v.projected).projected.sources;
  ok(same(kindsOf, ['configMap', 'configMap', 'projected']) && same(vols.filter((v) => v.configMap).map((v) => v.configMap.name).sort(), ['release-record', 'releaser-code']) && proj.length === 2 && proj[0].serviceAccountToken && proj[0].serviceAccountToken.expirationSeconds === 600 && !proj[0].serviceAccountToken.audience && proj[1].configMap && proj[1].configMap.name === 'kube-root-ca.crt',
    'the volumes: the record and the code (ConfigMaps) and ONE hand-declared projected token (the API\'s default audience, 600 s) with the cluster\'s CA — no Secret, no host path', vols);
  ok(c[0].volumeMounts.every((m) => m.readOnly === true) && !c[0].livenessProbe && !c[0].readinessProbe && !c[0].startupProbe && /connection check on the port/.test(dep.metadata.annotations['vibespace-probe']), 'every mount read-only; r6845 (c): NO health route and no HTTP probe — the file says a probe would be the platform\'s own connection check on the port');
  ok(/^[A-Z-]+$/.test(c[0].image) && same(c[0].command, ['node', '/opt/releaser/releaser.mjs']), 'r6845 (3): the image is a placeholder the owner\'s command fills (never a tag in the tree); the command runs the mounted script only', c[0].image);
  ok(svc.spec.clusterIP === 'None' && svc.spec.ports.length === 1 && same(svc.spec.selector, dep.spec.selector.matchLabels), 'a HEADLESS Service, one port, selecting the service\'s pods (a pod-selecting rule meets pod addresses)');
}

console.log('§4 THE NETWORK');
{
  const pols = ALL.filter(({ o }) => o.kind === 'NetworkPolicy').map(({ o }) => o);
  const deny = pols.find((p) => same(p.spec.podSelector, {})), ing = pols.find((p) => !same(p.spec.podSelector, {}));
  ok(!!deny && same(deny.spec.policyTypes, ['Ingress', 'Egress']) && !deny.spec.ingress && !deny.spec.egress, 'a default-deny of the service\'s namespace, both ways');
  /** THE ONE-ENTRY JUDGE: the ingress admits ONE from-entry holding BOTH selectors (two entries would be an OR) on one port */
  const oneEntry = (p) => { const f = p && p.spec && p.spec.ingress; return !!f && same(p.spec.policyTypes, ['Ingress']) && f.length === 1 && f[0].from.length === 1 && !!f[0].from[0].namespaceSelector && !!f[0].from[0].podSelector
    && same(f[0].from[0].namespaceSelector.matchLabels, { 'kubernetes.io/metadata.name': 'fleet-users' }) && same(f[0].from[0].podSelector.matchLabels, { 'app.kubernetes.io/name': 'vibespace' }) && f[0].ports.length === 1; };
  ok(oneEntry(ing), 'ingress from ONE from-entry holding BOTH the users\' namespace AND the chart\'s label, on the one port', ing && ing.spec);
  ok(!pols.some((p) => p.spec.egress), 'no standing egress: the rule toward the cluster\'s API is rendered by the owner\'s open from the cluster\'s own addresses (egressOf), never in the tree');
  const f0 = ing.spec.ingress[0].from[0];
  const asOr = { ...ing, spec: { ...ing.spec, ingress: [{ ...ing.spec.ingress[0], from: [{ namespaceSelector: f0.namespaceSelector }, { podSelector: f0.podSelector }] }] } };
  ok(!oneEntry(asOr) && !oneEntry({ ...ing, spec: { ...ing.spec, ingress: [{ ...ing.spec.ingress[0], from: [{ namespaceSelector: f0.namespaceSelector }] }] } }), 'RED: the same two selectors as TWO entries (any pod of the users\' namespace OR any pod with the label anywhere), and the namespace alone, fail the judge');
}

console.log('§5 THE FENCE');
{
  const pol = ALL.find(({ o }) => o.kind === 'ValidatingAdmissionPolicy').o, bnd = ALL.find(({ o }) => o.kind === 'ValidatingAdmissionPolicyBinding').o;
  const rr = pol.spec.matchConstraints.resourceRules;
  ok(pol.spec.failurePolicy === 'Fail' && rr.length === 1 && same(rr[0].apiGroups, ['apps']) && same(rr[0].operations, ['UPDATE']) && same(rr[0].resources, ['deployments']), 'failurePolicy Fail; the UPDATE of apps/deployments (a PATCH is seen as an UPDATE)');
  const mc = pol.spec.matchConditions.map((m) => m.expression).join(' ');
  ok(mc.includes("request.userInfo.username == 'system:serviceaccount:rollout-system:releaser'") && mc.includes("'system:serviceaccounts:rollout-system' in request.userInfo.groups"), 'the match: the service\'s username (a quoted fact: never dropped) OR its namespace\'s account group (a renamed account stays inside)', mc);
  const v = pol.spec.validations.map((x) => x.expression);
  ok(v.some((e) => e === 'has(oldObject.spec.paused) && oldObject.spec.paused == true') && v.some((e) => e === '!has(object.spec.paused) || object.spec.paused == false') && v.some((e) => e.startsWith('object.spec.all(k, k == \'paused\'')) && ['annotations', 'labels', 'ownerReferences', 'finalizers'].every((k) => v.some((e) => e.includes(`has(object.metadata.${k})`) && e.includes(`has(oldObject.metadata.${k})`))),
    'the validations: held before, un-paused after, nothing of the spec but paused moves (the map form), annotations / labels / owners / finalizers frozen — each optional field through has()');
  ok(!v.some((e) => /object\.metadata\s*==|oldObject\.metadata\s*==/.test(e)), 'never metadata compared whole (generation and managedFields move on every update)');
  ok(same(bnd.spec.validationActions, ['Deny']) && bnd.spec.policyName === pol.metadata.name && same(bnd.spec.matchResources.namespaceSelector.matchLabels, { 'kubernetes.io/metadata.name': 'fleet-users' }), 'the binding: Deny, in the users\' namespace');
  const proofs = fs.readFileSync(path.join(DIR, 'admission-proofs.md'), 'utf8');
  ok(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'].every((p) => proofs.includes(`**${p}**`)), 'the proofs P1 to P7 are written beside the fence (admission-proofs.md)');
}

console.log('§6 THE SCRIPT\'s TEXT');
{
  const S = fs.readFileSync(path.join(DIR, 'releaser.mjs'), 'utf8');
  const code = S.replace(/^\s*\/\/[^\n]*/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/child_process|\bspawn\(|\bexec(File)?(Sync)?\(|\bkubectl\b|\bhelm\b/.test(code), 'no child process, no helm, no kubectl in the script\'s code');
  ok(/rejectUnauthorized: true/.test(code) && /\bca\b/.test(code) && /res\.resume\(\)/.test(code) && !/follow-?redirects|location/i.test(code), 'TLS verification ON with the mounted CA; the answer\'s body discarded unread; no redirect followed');
  ok((code.match(/req\.url !== W\.PATH/g) || []).length === 1 && !/\/health|\/ready|\/live|\/metrics/.test(code), 'r6845 (c): ONE route — no health, readiness or metrics route');
  ok(!/readFileSync|writeFile|appendFile|mkdir/.test(code), 'no file written and no synchronous read on the request road');
  const maxC = /maxConnections: (\d+),/.exec(code), perS = /perSourceSockets: (\d+),/.exec(code);
  ok(/server\.maxConnections = o\.maxConnections;/.test(code) && !!maxC && Number(maxC[1]) >= 1 && Number(maxC[1]) <= 256 && !!perS && Number(perS[1]) >= 1 && Number(perS[1]) <= 16, 'r6930 F3: the server\'s own bound on open connections, a small stated number, and a few at once a remote address', { maxConnections: maxC && maxC[1], perSourceSockets: perS && perS[1] });
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
