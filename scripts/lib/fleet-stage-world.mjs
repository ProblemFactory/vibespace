// scripts/lib/fleet-stage-world.mjs — THE ONE WORLD of the owner's fleet commands' two suites (row B-079b, 主开发 r15541 / r15584: the split of a row
// near half its budget): test-fleet-stage (§1 to §10: the stage, the adopt, the status, the rights, the open, the close, the by-hand verbs) and
// test-fleet-accept (§11: the owner's acceptance kit). Every line below is the old suite's own, moved as it stood: the names read from the TREE, a
// made-up fleet in a scratch folder under FAKE helm and kubectl (scripts/fixtures/fleet-stage/fake-cluster.cjs), a command as the owner types it, and
// the readers of the fakes' log. NO CLUSTER: each command's PATH is the fakes' folder and node's own. Changed: the imports, and ROOT climbs one more folder
// (this file stands in scripts/lib). Each suite's process makes its own scratch root at its load and removes it at its exit.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, removeOwnTree } from '../scratch.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const S = fs.realpathSync(scratchDir('fleet-stage'));
process.on('exit', () => { try { removeOwnTree(S); } catch { } });
// 主开发 r7771, THE CLASS: the stand-in took its shapes from the module it tests, so it agreed with the module and never with the
// chart (R2 wrote the presets under a key no pod mounts, and this suite was green). Its names now come from the TREE — the chart, the
// service's manifests — read here and planted in every world: a runner that names another object than the tree meets «not found».
const TREE = (() => {
  const rd = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8'), chart = rd('deploy/helm/vibespace-user/templates/main.yaml'), helpers = rd('deploy/helm/vibespace-user/templates/_helpers.tpl');
  const items = (rel) => { const d = JSON.parse(rd(rel)); return d.items || [d]; }, adm = items('deploy/fleet-release/admission.yaml'), svc = items('deploy/fleet-release/releaser.yaml').find((x) => x.kind === 'Deployment');
  const at = chart.indexOf('name: {{ $presets.clusterSecret'), src = chart.slice(at, chart.indexOf('-preset-override', at)), labels = helpers.slice(helpers.indexOf('define "vs.labels"'));
  return {
    prefix: (/define "vs\.name" -\}\}([a-z0-9-]*)\{\{ \.Values\.user \}\}/.exec(helpers) || [])[1],
    label: (/\n([a-z0-9./-]+): \{\{ \.Values\.user \}\}/.exec(labels) || [])[1],
    builtFor: (/\n\s+([a-z0-9-]+): \{\{ \$gen \| quote \}\}/.exec(chart) || [])[1],
    presetsSecret: (/name: \{\{ \$presets\.clusterSecret \| default "([a-z0-9-]+)" \}\}/.exec(chart) || [])[1],
    fleetKey: (/\{ key: ([A-Za-z0-9._-]+), path: fleet\.json \}/.exec(src) || [])[1],
    serviceNs: items('deploy/fleet-release/namespace.yaml').find((x) => x.kind === 'Namespace').metadata.name,   // B-079b step two: the one other namespace that is there
    service: svc.metadata.name, serviceLabels: svc.spec.template.metadata.labels, serviceContainer: svc.spec.template.spec.containers[0].name,
    policy: adm.find((x) => x.kind === 'ValidatingAdmissionPolicy').metadata.name, policyBinding: adm.find((x) => x.kind === 'ValidatingAdmissionPolicyBinding').metadata.name,
    // 主开发 r8664: the people's binding's own namespace (its selector's name label): the stand-in's fence answers there, and in a namespace another binding selects
    peopleNs: adm.find((x) => x.kind === 'ValidatingAdmissionPolicyBinding').spec.matchResources.namespaceSelector.matchLabels['kubernetes.io/metadata.name'],
    // K7: the presets' mount in the pod (the chart's default) and the fence's own messages (admission.yaml's validations)
    presetsMount: (/mountPath: \{\{ \$presets\.mountPath \| default "([^"]+)" \}\}/.exec(chart) || [])[1],
    policyMessages: adm.find((x) => x.kind === 'ValidatingAdmissionPolicy').spec.validations.map((v) => v.message),
  };
})();
if (Object.values(TREE).some((v) => !(typeof v === 'string' ? v : v && (Array.isArray(v) ? v : Object.keys(v)).length))) throw new Error(`the tree's names could not be read: ${JSON.stringify(TREE)}`);
const FORBIDDEN = ['--atomic', '--force', '--install', '--wait', '--wait-for-jobs', '--recreate-pods', '--reset-values', '--cleanup-on-fail', '--rollback-on-failure'];
const ALLOW = new Set(['PATH', 'HOME', 'KUBECONFIG', 'USER', 'LOGNAME', 'TZ', 'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'no_proxy', 'all_proxy', 'LANG', 'LANGUAGE', 'LC_ALL']);
const ORIGIN = 'http://releaser.rollout-system.svc:8080';   // made up
const seed = () => crypto.randomBytes(32).toString('base64');
const REL = (user, o = {}) => ({ status: 'deployed', revision: 3, stuck: !!o.stuck,
  values: { user, presets: { volume: !o.byHand }, podUpdate: { generation: '2026-11-a' }, ...(o.claim ? { storage: { existingClaim: o.claim } } : {}), ...(o.opslog ? { opslog: { enabled: true } } : {}), ...(o.adopted === false ? {} : { rollout: { hold: true }, podRelease: { url: ORIGIN, key: seed() } }) },
  deployment: { kind: 'Deployment', metadata: { name: `${TREE.prefix}${user}`, generation: 3 }, spec: { replicas: 1, paused: !(o.adopted === false || o.midRollout), template: { metadata: { annotations: { [TREE.builtFor]: '2026-11-a' } }, spec: { containers: [{ name: 'vibespace' }] } } }, status: { observedGeneration: o.midRollout ? 2 : 3, updatedReplicas: 1 } } });
let n = 0;
// B-0a39 (主开发 r10351 (D)): an EVICTED pod's record — phase Failed, reason Evicted, the cluster's own message — standing on beside the
// running replacement (no deletionTimestamp), and the running pod itself
const EVICTED = (user) => ({ metadata: { name: `vibespace-${user}-gone`, creationTimestamp: new Date(Date.now() - 2 * 86400000).toISOString() }, status: { phase: 'Failed', reason: 'Evicted', message: 'Pod ephemeral local storage usage exceeds the total limit of containers 20Gi.', containerStatuses: [{ ready: false, state: { terminated: { exitCode: 137 } } }] } });
const RUNNING = (user, id) => ({ metadata: { name: `vibespace-${user}-p`, creationTimestamp: new Date(Date.now() - 3600000).toISOString(), annotations: { [TREE.builtFor]: id } }, status: { phase: 'Running', containerStatuses: [{ ready: true, state: { running: {} } }] } });
/** a fresh world: a copy of the runner tree (a mutant when asked), the fakes, the fleet, a runtime folder of the user's own */
function world(releases, { mutate = null, extra = {} } = {}) {
  const w = path.join(S, `w${++n}`), W = { w, tree: path.join(w, 't'), fake: path.join(w, 'fake'), run: path.join(w, 'run'), home: path.join(w, 'home'), tmp: path.join(w, 'tmp') };
  for (const d of [path.join(W.tree, 'deploy/fleet-release'), path.join(W.tree, 'src'), path.join(W.fake, 'bin'), W.run, W.home, W.tmp]) fs.mkdirSync(d, { recursive: true });
  fs.chmodSync(W.run, 0o700);
  for (const f of ['runner.mjs', 'child-bound.cjs', 'facts.mjs', 'stage.mjs', 'status.mjs', 'check-rights.sh', 'command.mjs', 'open.mjs', 'close.mjs', 'hand.mjs', 'releaser.mjs', 'accept.mjs', 'holders.mjs', 'admission.yaml', 'networkpolicy.yaml']) fs.copyFileSync(path.join(ROOT, 'deploy/fleet-release', f), path.join(W.tree, 'deploy/fleet-release', f));
  for (const f of ['fleet-stage-plan.js', 'fleet-manifest.js', 'pod-release-wire.js', 'pod-update-model.js', 'fleet-open-plan.js', 'fleet-release-plan.js', 'fleet-accept-plan.js']) fs.copyFileSync(path.join(ROOT, 'src', f), path.join(W.tree, 'src', f));
  for (const [rel, from, to] of mutate ? (Array.isArray(mutate[0]) ? mutate : [mutate]) : []) { const p = path.join(W.tree, rel), t = fs.readFileSync(p, 'utf8'); if (t.split(from).length !== 2) throw new Error(`a mutant's anchor is not in ${rel} once: ${from.slice(0, 60)}`); fs.writeFileSync(p, t.replace(from, to)); }
  fs.copyFileSync(path.join(ROOT, 'scripts/fixtures/fleet-stage/fake-cluster.cjs'), path.join(W.fake, 'fake-cluster.cjs'));
  for (const p of ['helm', 'kubectl']) fs.writeFileSync(path.join(W.fake, 'bin', p), `#!${process.execPath}\nrequire('../fake-cluster.cjs')(${JSON.stringify(p)}, process.argv.slice(2));\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(W.fake, 'state.json'), JSON.stringify({ releases, pods: {}, names: TREE, ...extra }));
  return W;
}
// the world's OWN temp folder (the cure's scenes: without it the command looked in the machine's real one and named this suite's
// own scratch root — the same prefix — as a leftover of an earlier run)
const envOf = (W, extra = {}) => ({ PATH: `${path.join(W.fake, 'bin')}:${path.dirname(process.execPath)}`, HOME: W.home, XDG_RUNTIME_DIR: W.run, TMPDIR: W.tmp, KUBECONFIG: path.join(W.home, 'made-up-kubeconfig'), LANG: 'C.UTF-8', ...extra });
/** a command as the owner types it, in the world's own folder (r7760 (1c): the stage writes its target file there by default) */
function cmd(W, script, args, { extra = {}, timeoutMs = 120000 } = {}) {
  const prog = script.endsWith('.sh') ? '/bin/bash' : process.execPath, t0 = Date.now();
  const r = spawnSync(prog, [path.join(W.tree, 'deploy/fleet-release', script), ...args], { cwd: W.w, env: envOf(W, extra), encoding: 'utf8', timeout: timeoutMs });
  return { code: r.status, out: String(r.stdout || '') + String(r.stderr || ''), ms: Date.now() - t0 };
}
const acts = (W) => { try { return fs.readFileSync(path.join(W.fake, 'acts.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const stateOf = (W) => JSON.parse(fs.readFileSync(path.join(W.fake, 'state.json'), 'utf8'));
const writes = (as) => as.filter((a) => (a.prog === 'helm' && a.argv[0] === 'upgrade' && !a.argv.includes('--dry-run=server')) || (a.prog === 'kubectl' && a.argv[0] === 'patch'));
const holdLaw = (as) => as.filter((a) => a.prog === 'helm' && a.argv[0] === 'upgrade').every((a) => a.argv.some((x, i) => x === 'rollout.hold=true' && a.argv[i - 1] === '--set'));
const cleanLaw = (as) => as.every((a) => !a.argv.some((x) => FORBIDDEN.includes(x)) && !(a.prog === 'kubectl' && a.argv[0] === 'rollout'));
/** what the server was asked AS THE SERVICE (impersonated, or with its token), request by request */
const askedAs = (W, who = `system:serviceaccount:${TREE.serviceNs}:releaser`) => { try { return fs.readFileSync(path.join(W.fake, 'asked.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.as === who).map((x) => `${x.verb} ${x.name || x.resource}`); } catch { return []; } };
const leftIn = (W) => fs.readdirSync(W.run).filter((x) => x.startsWith('vs-fleet-stage-'));
/** every seed the stand-in was handed by a values file (r7393 (6): the «in no output» check over ANY text, a refusal's too) */
const seenKeys = (W) => { try { return [...new Set(fs.readFileSync(path.join(W.fake, 'seen-keys.txt'), 'utf8').split('\n').filter(Boolean))]; } catch { return []; } };
const scene = (title, r) => console.log(`\n----- SCENE: ${title} (exit ${r.code}) -----\n${r.out.trimEnd()}\n----- END OF SCENE -----\n`);
// r7760 (1c): a stage takes the target's words — the days, the minutes, a reason file (made up) — and writes the target the open takes
const REASON = path.join(S, 'reason.json');
fs.writeFileSync(REASON, JSON.stringify({ en: 'A made-up reason for a made-up update.', zh: '虚构更新的虚构原因。', ja: '架空の更新の架空の理由。' }));
const MODEL = (await import(pathToFileURL(path.join(ROOT, 'src/pod-update-model.js')).href)).default;   // the pod's OWN reader of a target
const A_ = (await import(pathToFileURL(path.join(ROOT, 'src/fleet-accept-plan.js')).href)).default;   // K7: the kit's verdict words
const STAGE = ['--id', '2026-12-a', '--chart', './made-up-chart.tgz', '--prove', 'u-ada', '--deadline-days', '7', '--minutes', '4', '--reason-file', REASON];
const ADOPT = ['--adopt', '--chart', './made-up-chart.tgz', '--url', ORIGIN];

// the part of the open, the close and the by-hand verbs (R2), and of the acceptance kit
const T_ID = '2026-12-a';
const OP = (await import(pathToFileURL(path.join(ROOT, 'src/fleet-open-plan.js')).href)).default;
const WIRE = (await import(pathToFileURL(path.join(ROOT, 'src/pod-release-wire.js')).href)).default;   // r7873: a record row's public half, made at run time   // the presets key and the flag's path from the module itself (no suite names them)
/** a release STAGED AND HELD for the target (the pending template carries the id, nothing rebuilt) */
const STAGED = (user, o = {}) => { const r = REL(user, o); r.values.podUpdate = { generation: T_ID }; r.deployment.spec.paused = true; r.deployment.spec.template.metadata.annotations[TREE.builtFor] = T_ID; r.deployment.status.updatedReplicas = 0; return r; };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');
const STANDING = (o = {}) => ({ standing: { policy: true, policyBinding: true, service: { replicas: 0 }, configmaps: {}, roles: {}, bindings: {}, secrets: { [`fleet-users/${TREE.presetsSecret}`]: { rv: 1, data: { [TREE.fleetKey]: b64({ relayUrl: 'https://relay.made-up.example/' }), gdriveClients: 'Zw==' } } }, ...o } });
const TARGET = { id: T_ID, reason: { en: 'a made-up update' }, deadline: '2026-12-31T00:00:00Z', paused: false, aLaterField: 'a field a later unit adds' };   // r7627 (6): kept as written
const openWorld = (releases, extra = {}, mutate = null) => { const W2 = world(releases, { extra: { ...STANDING(), ...extra }, mutate }); fs.writeFileSync(path.join(W2.w, 'target.json'), JSON.stringify(TARGET)); return W2; };
// r7935 (4): the open takes its limits always — the suite's own default is the explicit word none (a leg names its numbers after it)
const OPEN = (W2) => ['--id', T_ID, '--target-file', path.join(W2.w, 'target.json'), '--ceiling', 'none', '--end-days', 'none'];
// the presets as the PODS read them: the chart's projected key (r7771: the law of the read back — never the key the runner wrote)
// 主开发 r15152: THE TREE's NETWORK RULES, and what the service's pods may CALL under the rules that stand, as a cluster that enforces them judges it:
// anywhere while no rule for calls going out selects them, else only the addresses and ports some rule names
const byKey = (items) => Object.fromEntries(items.map((x) => [`${x.metadata.namespace}/${x.metadata.name}`, x])), TREE_NETS = byKey(JSON.parse(fs.readFileSync(path.join(ROOT, 'deploy/fleet-release/networkpolicy.yaml'), 'utf8')).items);
const SVC_LABELS = JSON.parse(fs.readFileSync(path.join(ROOT, 'deploy/fleet-release/releaser.yaml'), 'utf8')).items.find((x) => x.kind === 'Deployment').spec.template.metadata.labels, fits = (sel, labels) => Object.entries((sel || {}).matchLabels || {}).every(([k, v]) => labels[k] === v);
const callsOut = (W2) => {
  const rules = Object.values(stateOf(W2).standing.netpols || {}).filter((r) => r.metadata.namespace === TREE.serviceNs && r.spec.policyTypes.includes('Egress') && fits(r.spec.podSelector, SVC_LABELS));
  return !rules.length ? 'anywhere' : rules.flatMap((r) => (r.spec.egress || []).flatMap((e) => (e.to || [{}]).flatMap((t) => (e.ports || [{}]).map((q) => `${t.ipBlock ? t.ipBlock.cidr : '*'} ${q.protocol || '*'} ${q.port || '*'}${q.endPort ? '+' : ''}`)))).sort().join(' · ') || 'nowhere';
};
/** the rule an open makes in the stand-in's cluster */
const OPEN_RULE = OP.wayOutPlan({ pod: { ok: true, stdout: JSON.stringify({ spec: { template: { metadata: { labels: TREE.serviceLabels } } } }) }, rules: { ok: true, stdout: JSON.stringify({ items: Object.values(TREE_NETS) }) }, service: { ok: true, stdout: JSON.stringify({ spec: { clusterIP: '192.0.2.1', ports: [{ name: 'https', port: 443, protocol: 'TCP' }] } }) }, slices: { ok: true, stdout: JSON.stringify({ items: [{ metadata: { name: 'kubernetes' }, addressType: 'IPv4', ports: [{ name: 'https', port: 6443, protocol: 'TCP' }], endpoints: [{ addresses: ['192.0.2.9'] }] }] }) } }, { serviceNs: TREE.serviceNs, id: T_ID }).object;
const presetsOf = (W2) => JSON.parse(Buffer.from(stateOf(W2).standing.secrets[`fleet-users/${TREE.presetsSecret}`].data[TREE.fleetKey] || 'e30=', 'base64').toString());
const seedsOf = (W2) => Object.values(stateOf(W2).releases).map((x) => (x.values.podRelease || {}).key).filter(Boolean);
const kubeWrites = (as) => as.filter((a) => a.prog === 'kubectl' && (['apply', 'replace', 'scale', 'delete', 'patch'].includes(a.argv[0]) || (a.argv[0] === 'create' && a.argv[1] === '-f')) && !a.argv.includes('--dry-run=server'));

export { ROOT, TREE, ALLOW, ORIGIN, seed, REL, EVICTED, RUNNING, world, envOf, cmd, acts, stateOf, writes, holdLaw, cleanLaw, askedAs, leftIn, seenKeys,
  scene, MODEL, A_, STAGE, ADOPT, T_ID, OP, WIRE, STAGED, b64, STANDING, TARGET, openWorld, OPEN, TREE_NETS, SVC_LABELS, fits, callsOut, OPEN_RULE,
  presetsOf, seedsOf, kubeWrites };
