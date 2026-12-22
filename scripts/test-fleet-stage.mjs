#!/usr/bin/env node
// ROW B-079b K5's RUNNERS, part R1 (lane bl-jobs; 主开发 r7245 / r7254): THE OWNER's COMMANDS (deploy/fleet-release/stage.mjs,
// status.mjs, check-rights.sh) RUN AGAINST FAKE helm AND kubectl — HEAVY by the tier rule (real child processes). NO CLUSTER: every
// act on a cluster is the owner's own hand; here each command runs in its own process with PATH = the fakes' folder and node's
// folder ONLY, and the fakes (scripts/fixtures/fleet-stage/fake-cluster.cjs) keep a made-up fleet in a state file and log every
// call (the program, its argument array, its environment's NAMES). Each scene's whole output is printed (the owner's view: the
// lane's scenes file is cut from it). The laws, each judged over the fakes' log, four with a RED on a mutated copy of the runners:
//   the hold on every upgrade (RED) · never a forbidden flag, never `rollout status` / `rollout restart` · nothing written without
//   --yes · the proving release first, then the rest · a re-run writes nothing · a proving pod that does not come back stops all ·
//   a refusal writes nothing · the seed in no argument, no output (RED) · its private folder 0700 / file 0600 and GONE after (RED) ·
//   an interrupted run prints the closing block and leaves no folder · a leftover folder NAMED, never removed · the child's
//   environment an allowlist plus --pass-env (RED) · a child that fails before the server is told so with the flag · a child's
//   timeout · the status lines · the rights read, read-only
// THE CURE ROUND (主开发 r7313), each law over the fakes' log with its RED: an adopt whose values read failed writes nothing (M1;
//   RED: the round's tip) · a home claim changed by a set is refused (M2) · a closed output leaves no seed folder (M3; RED: the
//   tip) · a Secret outside the release is named, never a removed key (M4) · a stop sent to the command alone during a dry run
//   starts no write (S1; RED) · every dry run judged before the first write (S2) · the adopt read back from the live workload
//   (S3) · the list asks every status by name, past the row cap, on helm 3 and helm 4 (S4; REDs) · a pending revision a loud
//   status line, the closing word true (S5) · the rights read bounded, one plain line on a refusal (S6) · a child that ignores
//   the first end ended hard (S8; RED)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { scratchDir, removeOwnTree } from './scratch.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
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

console.log('§1 the stage: the plan first, the second word, the proving release first, a re-run, the laws');
const A = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') });
{
  const TF = path.join(A.w, 'target-2026-12-a.json');
  const r = cmd(A, 'stage.mjs', STAGE), tfAfterPlan = fs.existsSync(TF);
  scene('the printed plan, nothing written (no --yes)', r);
  ok(r.code === 0 && /NOTHING WRITTEN: add --yes/.test(r.out) && /WRITE stage u-ada/.test(r.out) && /WRITE release u-ada/.test(r.out) && /WHAT STANDS NOW:/.test(r.out) && writes(acts(A)).length === 0, 'without the second word the plan is printed and NOTHING is written (only reads and server dry runs)', r.out);
  ok(!/a private folder of an earlier run/.test(r.out) && /the service absent/.test(r.out), 'the follow: a world with its own temp folder names no leftover that is not one; the release service the cluster answered «not found» is ABSENT in the closing block, never «not read»', r.out.split('\n').filter((l) => /private folder|the service/.test(l)));
  const before = acts(A).length, s = cmd(A, 'stage.mjs', [...STAGE, '--yes']);
  scene('a clean stage', s);
  const w = writes(acts(A).slice(before)), st = stateOf(A);
  ok(s.code === 0 && /STAGED for 2026-12-a: the proving release\(s\) u-ada released and rebuilt on it; every other listed release HELD/.test(s.out) && w.map((a) => `${a.prog} ${a.argv[0]} ${a.argv[1] === 'deployment' ? a.argv[2] : a.argv[1]}`).join() === 'helm upgrade u-ada,kubectl patch vibespace-ada,helm upgrade u-bo', 'with --yes: the proving release staged, released by the owner\'s own patch and back first; then the rest staged HELD', w.map((a) => a.argv.slice(0, 3).join(' ')));
  ok(st.releases['u-ada'].deployment.spec.paused === false && st.pods.ada[0].metadata.annotations[TREE.builtFor] === '2026-12-a' && st.releases['u-bo'].deployment.spec.paused === true && st.releases['u-bo'].deployment.status.updatedReplicas === 0 && /u-bo: held; template for 2026-12-a/.test(s.out), 'what stands: the proving pod rebuilt on the target, the rest HELD with the target pending (the closing block reads it again)');
  ok(holdLaw(acts(A)) && cleanLaw(acts(A)) && acts(A).filter((a) => a.argv[0] === 'upgrade').every((a) => a.argv.includes('--reuse-values')), 'every upgrade carries the hold and --reuse-values; never --atomic, --force, --install, --wait; never rollout status or restart');
  const b2 = acts(A).length, again = cmd(A, 'stage.mjs', [...STAGE, '--yes']);
  ok(again.code === 0 && writes(acts(A).slice(b2)).length === 0 && /skip u-ada \(already released on this id: never held again\)/.test(again.out) && /skip u-bo \(already staged for this id\)/.test(again.out), 'a re-run writes NOTHING: the released proving release is never held again, the staged one is skipped', again.out);
  // r7760 (1c): THE TARGET the open takes is WRITTEN by the stage once its staging is done, printed in the plan first — never by hand
  const tf = fs.existsSync(TF) ? fs.readFileSync(TF, 'utf8') : '', tv = (() => { try { return MODEL.parseTarget(JSON.parse(tf)); } catch { return null; } })();
  const days = tv ? (Date.parse(tv.deadline) - Date.now()) / 86400000 : 0;
  ok(!tfAfterPlan && /THE TARGET the open takes — read it: \S*target-2026-12-a\.json \(WRITTEN once the staging is done\)/.test(r.out) && /^ {6}"minutes": 4,?$/m.test(r.out) && /^ {6}"deadline": "/m.test(r.out), 'r7760 (1c): the plan PRINTS the target for the owner to read and writes no file without the second word', r.out.split('\n').filter((l) => /TARGET|^ {4}/.test(l)));
  ok(tv && tv.id === '2026-12-a' && tv.minutes === 4 && tv.paused === false && /made-up reason/.test(tv.reason.en) && tv.reason.zh === '虚构更新的虚构原因。' && days > 6.99 && days <= 7 && s.out.includes(`The target written: ${TF} — the open is the next command: open.mjs --id 2026-12-a --target-file '${TF}' --ceiling <n>/<minutes>|none --end-days <n>|none`), 'r7760 (1c): with --yes the staging done WRITES the target file — the pod\'s own reader takes it (the id, 7 days on, the minutes, the reason in its languages, not paused) — and names the open\'s command', { tf, tail: s.out.split('\n').slice(-3) });
  ok(/KEPT as it stands: a re-run, its deadline stays/.test(again.out) && /The target kept as it stood/.test(again.out) && fs.readFileSync(TF, 'utf8') === tf, 'r7760 (1c): a re-run with the same words KEEPS the file byte for byte (its deadline stays the first run\'s)', again.out.split('\n').filter((l) => /TARGET|target/.test(l)));
  const TW = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }), twf = path.join(TW.w, 'target-2026-12-a.json'), other = JSON.stringify({ id: '2026-12-a', reason: { en: 'older words' }, deadline: '2026-12-31T00:00:00Z', paused: false, minutes: 5 });
  fs.writeFileSync(twf, other);
  const tw = cmd(TW, 'stage.mjs', [...STAGE, '--yes']);
  scene('a target file that stands with other words', tw);
  ok(tw.code === 2 && /^the target: the target file \S+target-2026-12-a\.json: it stands with other words for this target .* \(it is never overwritten\)$/m.test(tw.out) && /NOTHING READ, NOTHING WRITTEN/.test(tw.out) && acts(TW).length === 0 && fs.readFileSync(twf, 'utf8') === other, 'r7760 (1c): a target file that stands with OTHER words is refused BEFORE anything is read — never overwritten', tw.out);
  const TWM = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { mutate: ['deploy/fleet-release/stage.mjs', '  if (!fs.existsSync(file)) return { text: b.text, file, kept: false };', '  if (true) return { text: b.text, file, kept: false };'] });
  fs.writeFileSync(path.join(TWM.w, 'target-2026-12-a.json'), other);
  const twm = cmd(TWM, 'stage.mjs', [...STAGE, '--yes']);
  ok(twm.code !== 2 && writes(acts(TWM)).length > 0, 'RED: a stage that does not look at a standing file stages the fleet and only then meets the old words (the law above bites)', twm.out.split('\n').slice(-4));
  const BADR = path.join(TW.w, 'reason-jp.json'); fs.writeFileSync(BADR, JSON.stringify({ en: 'x', jp: 'y' }));
  const jp = cmd(TW, 'stage.mjs', ['--id', '2026-12-a', '--chart', './made-up-chart.tgz', '--prove', 'u-ada', '--deadline-days', '7', '--reason-file', BADR, '--target-out', path.join(TW.w, 'jp.json'), '--yes']);
  const nr = cmd(TW, 'stage.mjs', ['--id', '2026-12-a', '--chart', './made-up-chart.tgz', '--prove', 'u-ada', '--yes']);
  ok(jp.code === 2 && /the reason file names jp: not a language of the page \(en, zh, ja\)/.test(jp.out) && !fs.existsSync(path.join(TW.w, 'jp.json')) && nr.code === 2 && /--deadline-days and --reason-file: the stage writes the target the open takes \(nobody writes it by hand\)/.test(nr.out) && acts(TW).length === 0, 'r7760 (1c): a reason file in a language the page does not have, or a stage without the target\'s words: refused by name, nothing read, no file', { jp: jp.out.split('\n')[0], nr: nr.out.split('\n')[0] });
  const M = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { mutate: ['src/fleet-stage-plan.js', "'--set', 'rollout.hold=true', '--set', `podUpdate.generation=${id}`", "'--set', `podUpdate.generation=${id}`"] });
  cmd(M, 'stage.mjs', [...STAGE, '--yes']);
  ok(writes(acts(M)).length > 0 && !holdLaw(acts(M)), 'RED: a copy whose stage drops the hold stages unheld — the hold law over the fakes\' log bites');
}

console.log('§2 a proving pod that does not come back; a refusal');
{
  const B = world({ 'u-ada': REL('ada', { stuck: true }), 'u-bo': REL('bo') });
  const r = cmd(B, 'stage.mjs', [...STAGE, '--yes', '--pod-wait-minutes', '0.05']);
  scene('a proving pod that does not come back', r);
  ok(r.code === 1 && /STOPPED: the proving pod of u-ada did not come back on 2026-12-a in 0.05 min \(the kubelet says ImagePullBackOff\) — no other release was touched/.test(r.out) && !writes(acts(B)).some((a) => a.argv[1] === 'u-bo') && /WHAT STANDS NOW:/.test(r.out), 'it STOPS at the deadline with the kubelet\'s own word; no other release was touched', r.out);
  // 主开发 r10489 (4): the stage's wait takes its reason from the LIVE pods — an evicted record listed FIRST, its container still waiting
  // «ContainerCreating» (the stand-in's endedFirst), is not the proving pod. RED: a copy whose waits' reader reads every pod
  const WAITRED = ['src/fleet-manifest.js', '  const words = livePods(read).map(wordsOf);\n', '  const words = read.map(wordsOf);\n'];
  const sw = (mutate) => cmd(world({ 'u-ada': REL('ada', { stuck: true }), 'u-bo': REL('bo') }, { extra: { endedFirst: ['ada'] }, mutate }), 'stage.mjs', [...STAGE, '--yes', '--pod-wait-minutes', '0.05']);
  const sw0 = sw(null), sw1 = sw(WAITRED), stopLine = (r) => r.out.split('\n').filter((l) => /STOPPED/.test(l));
  ok(sw0.code === 1 && /STOPPED: the proving pod of u-ada did not come back on 2026-12-a in 0\.05 min \(the kubelet says ImagePullBackOff\) — no other release was touched/.test(sw0.out), 'r10489 (4): the stage\'s wait says the RUNNING pod\'s word — an evicted record listed first, waiting «ContainerCreating», is not the instance\'s', stopLine(sw0));
  ok(/did not come back on 2026-12-a in 0\.05 min \(the kubelet says ContainerCreating\)/.test(sw1.out), 'RED (the waits\' reader over every pod, in a copy): the stage says the ended record\'s «ContainerCreating» (the law above bites)', stopLine(sw1));
  // r10489 (3): the stage's wait with its pod list NOT READ says so, never «did not come back». RED: a copy that takes a failed read as an
  // empty list says «no pod listed at any read»
  const EMPTYRED = ['src/fleet-manifest.js', '  if (!Array.isArray(read)) return { done: false, reason: null, unread: true, listed: 0 };\n', '  if (!Array.isArray(read)) read = [];\n'];
  const su = (mutate) => cmd(world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { extra: { failPods: ['ada'] }, mutate }), 'stage.mjs', [...STAGE, '--yes', '--pod-wait-minutes', '0.05']);
  const su0 = su(null), su1 = su(EMPTYRED);
  ok(su0.code === 1 && /STOPPED: whether the proving pod of u-ada came back is NOT READ in 0\.05 min: its pods were never read \(\d+ tr(?:y|ies)\) — no other release was touched/.test(su0.out), 'r10489 (3): the stage\'s wait with its pod list not read says NOT READ and why — never a pod «not back» it could not see', stopLine(su0));
  ok(/did not come back on 2026-12-a in 0\.05 min \(no pod listed at any read\)/.test(su1.out), 'RED (a failed list read taken as an empty one, in a copy): the stage says no pod was listed when the read failed (the law above bites)', stopLine(su1));
  const C = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo', { midRollout: true }) });
  const c = cmd(C, 'stage.mjs', [...STAGE, '--yes']);
  scene('a refusal: a release mid-rollout', c);
  ok(c.code === 1 && /REFUSED u-bo: mid-rollout/.test(c.out) && /NOTHING WRITTEN: the plan above has a refusal/.test(c.out) && writes(acts(C)).length === 0, 'a refusal by name writes NOTHING, even with --yes', c.out);
}

console.log('§3 the adopt and the seed');
{
  const D = world({ 'u-ada': REL('ada', { adopted: false }), 'u-bo': REL('bo', { adopted: false }) });
  const r = cmd(D, 'stage.mjs', [...ADOPT, '--yes']);
  scene('the adopt', r);
  const st = stateOf(D), seeds = Object.values(st.releases).map((x) => x.values.podRelease && x.values.podRelease.key).filter(Boolean);
  const files = fs.readFileSync(path.join(D.fake, 'files.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  ok(r.code === 0 && /ADOPTED 2 release\(s\), each held with its road: u-ada, u-bo/.test(r.out) && seeds.length === 2 && Object.values(st.releases).every((x) => x.deployment.spec.paused === true && x.deployment.status.updatedReplicas === 1 && x.values.rollout.hold === true), 'each release adopted: HELD, its road\'s field in place, nothing restarted', r.out);
  ok(files.length >= 2 && files.every((f) => f.mode === '600' && f.dirMode === '700' && f.file.startsWith(D.run + path.sep)), 'the seed rides a values FILE only: 0600, in a 0700 folder of the user\'s runtime folder', files);
  const seen = JSON.stringify(acts(D)) + r.out;
  ok(seeds.every((k) => !seen.includes(k)) && leftIn(D).length === 0, 'THE SEED IN NO ARGUMENT AND NO OUTPUT; its private folder is GONE after the run');
  const L = world({ 'u-ada': REL('ada', { adopted: false }) }, { mutate: ['deploy/fleet-release/runner.mjs', "      fs.writeFileSync(p, text, { mode: 0o600, flag: 'wx' });", "      fs.writeFileSync(p, text, { mode: 0o600, flag: 'wx' }); process.stdout.write(text);"] });
  const lr = cmd(L, 'stage.mjs', [...ADOPT, '--yes']), lk = (stateOf(L).releases['u-ada'].values.podRelease || {}).key;
  ok(!!lk && lr.out.includes(lk), 'RED: a copy that prints the values file puts the seed in the output — the leg above bites');
  const K = world({ 'u-ada': REL('ada', { adopted: false }) }, { mutate: [['deploy/fleet-release/stage.mjs', '  try { closing(why); if (ctx) for (const n of ctx.run.notes) out(n); } finally { if (scratch) scratch.remove(); }', '  try { closing(why); if (ctx) for (const n of ctx.run.notes) out(n); } finally { }'], ['deploy/fleet-release/stage.mjs', "process.on('exit', () => { if (scratch) scratch.remove(); });\n", '']] });
  cmd(K, 'stage.mjs', [...ADOPT, '--yes']);
  ok(leftIn(K).length === 1, 'RED: a copy that skips the removal leaves the private folder (and its seed) behind — the leg above bites');
  // r7313 M1: a values read that FAILED for an adopted release — never «not adopted, no key»: refused by name, nothing written
  const keyOf = (W, r) => ((stateOf(W).releases[r].values || {}).podRelease || {}).key;
  const V = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo', { adopted: false }) }, { extra: { failValues: 'u-ada' } }), before = keyOf(V, 'u-ada');
  const v = cmd(V, 'stage.mjs', [...ADOPT, '--yes']);
  ok(v.code === 1 && /REFUSED u-ada: a fact unread: adopted, hasKey, /.test(v.out) && /NOTHING WRITTEN: the plan above has a refusal/.test(v.out) && writes(acts(V)).length === 0 && keyOf(V, 'u-ada') === before, 'M1: an adopt whose read of a release\'s stored values FAILED refuses that release by name and writes NOTHING — its standing seed untouched', v.out);
  const VR = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo', { adopted: false }) }, { extra: { failValues: 'u-ada' }, mutate: [
    ['src/fleet-manifest.js', "    adopted: read ? ro.hold === true : null,\n    overrideFile: read ? String(presets.volume) !== 'false' : null,\n    hasKey: read ? typeof pr.key === 'string' && pr.key.length > 0 : null,", "    adopted: ro.hold === true,\n    overrideFile: String(presets.volume) !== 'false',\n    hasKey: typeof pr.key === 'string' && pr.key.length > 0,"],
    ['deploy/fleet-release/stage.mjs', '    const c = P.adoptChoice(f);', "    const c = f.revisionStatus !== 'deployed' ? { refused: 'not deployed' } : f.adopted ? { skip: 'already adopted' } : !f.overrideFile ? { skip: 'no override file' } : f.hasKey ? { refused: 'a key stands' } : { act: 'adopt' };"]] });
  const vb = keyOf(VR, 'u-ada'), vr = cmd(VR, 'stage.mjs', [...ADOPT, '--yes']);
  ok(writes(acts(VR)).some((a) => a.argv[1] === 'u-ada') && keyOf(VR, 'u-ada') !== vb, 'RED: the form of the round\'s tip takes «not read» for «absent» and gives the adopted pod a NEW seed (the leg above bites)', vr.out);
  // r7313 S2: every release's dry run and difference judged BEFORE the first write — a later refusal leaves nothing half done
  const H2 = world({ 'u-ada': REL('ada', { adopted: false }), 'u-bo': REL('bo', { adopted: false }) }, { extra: { failManifest: 'u-bo' } });
  const h2 = cmd(H2, 'stage.mjs', [...ADOPT, '--yes']);
  ok(h2.code === 1 && /REFUSED u-bo: its stored manifest could not be read.* — NOTHING WRITTEN/.test(h2.out) && writes(acts(H2)).length === 0 && leftIn(H2).length === 0 && seenKeys(H2).length > 0 && seenKeys(H2).every((k) => !h2.out.includes(k) && !JSON.stringify(acts(H2)).includes(k)), 'S2: the adopt judges EVERY release\'s dry run and difference before its first write — a refusal of the second release leaves the first unwritten', h2.out);
  // r7313 S3: the adopt's outcome from the LIVE workload — a tool that exits 0 while the live object never moved is said so
  const D2 = world({ 'u-ada': REL('ada', { adopted: false }) }, { extra: { silentDrop: 'u-ada' } });
  const d2 = cmd(D2, 'stage.mjs', [...ADOPT, '--yes']);
  // r7393 (2): the adopt's closing word names what it did — «NOTHING ADOPTED» when every release was skipped
  const NA = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo', { adopted: false, byHand: true }) });
  const na = cmd(NA, 'stage.mjs', [...ADOPT, '--yes']);
  ok(na.code === 0 && /NOTHING ADOPTED; skipped \(already adopted\): u-ada; by hand \(no override file\): u-bo/.test(na.out) && writes(acts(NA)).length === 0 && leftIn(NA).length === 0, 'r7393 (2): an adopt that adopts nothing says so, naming the skipped and the by-hand releases — never «every listed release held»', na.out);
  const NR = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo', { adopted: false, byHand: true }) }, { mutate: [['deploy/fleet-release/stage.mjs', '  if (!plan.some((y) => !y.skip)) finish(0, words([]));\n', ''], ['deploy/fleet-release/stage.mjs', '  finish(0, words(todo.map((x) => x.f.release)));', "  finish(0, 'ADOPTED: every listed release held with its road');"]] });
  const nr = cmd(NR, 'stage.mjs', [...ADOPT, '--yes']);
  ok(/ADOPTED: every listed release held with its road/.test(nr.out) && writes(acts(NR)).length === 0, 'RED: the cure\'s closing word claims an adoption that never happened (the leg above bites)', nr.out);
  ok(d2.code === 1 && /STOPPED: u-ada read back not held/.test(d2.out) && !/adopted u-ada:/.test(d2.out), 'S3: an adopt the tool took while the live workload never moved is read back from the LIVE object and STOPS — never «adopted» from the tool\'s exit', d2.out);
}

console.log('§4 an interruption; a leftover folder');
{
  const E = world({ 'u-ada': REL('ada', { adopted: false }), 'u-bo': REL('bo', { adopted: false }) }, { extra: { slow: 3 } });
  const child = spawn(process.execPath, [path.join(E.tree, 'deploy/fleet-release/stage.mjs'), ...ADOPT, '--yes'], { env: envOf(E) });
  let text = ''; child.stdout.on('data', (d) => { text += d; }); child.stderr.on('data', (d) => { text += d; });
  const closed = new Promise((res) => child.on('close', (code) => res(code)));
  const until = Date.now() + 30000;
  while (!fs.existsSync(path.join(E.fake, 'inflight')) && Date.now() < until) await new Promise((r) => setTimeout(r, 100));
  child.kill('SIGTERM');   // OUR OWN child, through the handle we hold
  const code = await closed;
  ok(code === 130 && /INTERRUPTED \(SIGTERM\) — the last act begun: /.test(text) && /WHAT STANDS NOW:/.test(text) && leftIn(E).length === 0 && !writes(acts(E)).some((a) => a.argv[1] === 'u-bo'), 'an interrupted run prints the closing block (read again), says the last act begun, leaves no private folder and starts no further act', text);
  // r7313 S1: a stop sent to the command ALONE (its child untouched, answering ok) during the adopt's dry run starts NO write
  const stopDuringDry = async (W) => {
    const ch = spawn(process.execPath, [path.join(W.tree, 'deploy/fleet-release/stage.mjs'), ...ADOPT, '--yes'], { env: envOf(W) });
    let t = ''; ch.stdout.on('data', (d) => { t += d; }); ch.stderr.on('data', (d) => { t += d; });
    const done = new Promise((res) => ch.on('close', (c) => res(c)));
    const until2 = Date.now() + 30000;
    while (!fs.existsSync(path.join(W.fake, 'inflight-dry')) && Date.now() < until2) await new Promise((r) => setTimeout(r, 100));
    ch.kill('SIGTERM');   // OUR OWN child, through the handle we hold
    return { code: await done, text: t };
  };
  const T = world({ 'u-ada': REL('ada', { adopted: false }) }, { extra: { slowDry: 3 } });
  const t1 = await stopDuringDry(T);
  ok(t1.code === 130 && /INTERRUPTED \(SIGTERM\)/.test(t1.text) && writes(acts(T)).length === 0 && leftIn(T).length === 0, 'S1: a stop sent to the command alone during the adopt\'s dry run starts NO write (the turn before every write handles it)', t1.text);
  const TR = world({ 'u-ada': REL('ada', { adopted: false }) }, { extra: { slowDry: 3 }, mutate: ['deploy/fleet-release/stage.mjs', '    await beforeWrite();   // r7313 S1: a stop sent during the dry runs (to this command alone) starts no write\n', ''] });
  const t2 = await stopDuringDry(TR);
  ok(writes(acts(TR)).length === 1, 'RED: a copy with no turn between the dry run and the write WRITES after the stop (the leg above bites)', t2.text);
  // r7313 M3: the command's output closed under it (a pager quit, `| head`): no folder of the seed left; the closing on the error stream
  const closeOut = async (W) => {
    const ch = spawn(process.execPath, [path.join(W.tree, 'deploy/fleet-release/stage.mjs'), ...ADOPT, '--yes'], { env: envOf(W), stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '', out = ''; ch.stderr.on('data', (d) => { err += d; }); ch.stdout.on('data', (d) => { out += d; });
    const done = new Promise((res) => ch.on('close', (c) => res(c)));
    const until2 = Date.now() + 30000;
    while (!fs.existsSync(path.join(W.fake, 'inflight')) && Date.now() < until2) await new Promise((r) => setTimeout(r, 100));
    ch.stdout.destroy();   // the reader goes away: OUR end of OUR child's output
    return { code: await done, err, out };
  };
  const Q = world({ 'u-ada': REL('ada', { adopted: false }), 'u-bo': REL('bo', { adopted: false }) }, { extra: { slow: 2 } });
  const q = await closeOut(Q);
  ok(q.code === 1 && leftIn(Q).length === 0 && /the output closed under the command/.test(q.err) && /WHAT STANDS NOW:/.test(q.err) && !writes(acts(Q)).some((a) => a.argv[1] === 'u-bo') && seenKeys(Q).length > 0 && seenKeys(Q).every((k) => !(q.err + q.out).includes(k)), 'M3: an output closed mid-run ends the run through the closing (said on the error stream), starts no further act and leaves NO folder of the seed', q.err);
  const QR = world({ 'u-ada': REL('ada', { adopted: false }), 'u-bo': REL('bo', { adopted: false }) }, { extra: { slow: 2 }, mutate: [['deploy/fleet-release/stage.mjs', "process.on('exit', () => { if (scratch) scratch.remove(); });\n", ''], ['deploy/fleet-release/stage.mjs', "process.stdout.on('error', ", "process.stdout.on('unheard-error', "]] });
  const qr = await closeOut(QR);
  ok(leftIn(QR).length === 1, 'RED: the form of the round\'s tip dies of the closed output past its closing and LEAVES the seed\'s folder (the leg above bites)', qr);
  // A STOP AT A TERMINAL ENDS THE READER OF `| tee` TOO: the closing block is said on the error stream then. RED: an ordinary write fails a moment later, when the process has ended
  const deafStop = async (W, script, args, formed) => {
    const ch = spawn(process.execPath, [path.join(W.tree, 'deploy/fleet-release', script), ...args], { cwd: W.w, env: envOf(W), stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; ch.stderr.on('data', (d) => { err += d; }); ch.stdout.on('data', () => {});
    const done = new Promise((res) => ch.on('close', (c) => res(c))), until2 = Date.now() + 60000;
    while (!formed(W) && Date.now() < until2) await new Promise((r) => setTimeout(r, 50));
    const held = formed(W); ch.stdout.destroy(); ch.kill('SIGTERM');   // OUR end of OUR child's output, and OUR child
    const code = await done;
    return { held, code, says: /INTERRUPTED \(SIGTERM\)/.test(err) && /WHAT STANDS NOW:/.test(err) };
  };
  const midAdopt = (mutate) => deafStop(world({ 'u-ada': REL('ada', { adopted: false }) }, { extra: { slow: 2 }, mutate }), 'stage.mjs', [...ADOPT, '--yes'], (W) => fs.existsSync(path.join(W.fake, 'inflight')));
  const midHand = (mutate) => deafStop(world({ 'u-ada': REL('ada') }, { extra: { slow: 2 }, mutate }), 'hand.mjs', ['--rekey', 'u-ada', '--chart', './made-up-chart.tgz', '--url', ORIGIN, '--yes'], (W) => fs.existsSync(path.join(W.fake, 'inflight')));
  const [da, dax, dh, dhx] = await Promise.all([midAdopt(null), midAdopt(['deploy/fleet-release/stage.mjs', 'if (ending) lastWords(', 'if (false) lastWords(']), midHand(null), midHand(['deploy/fleet-release/command.mjs', 'if (ending) lastWords(', 'if (false) lastWords('])]);
  ok([da, dh].every((x) => x.held && x.code === 130 && x.says) && [dax, dhx].every((x) => x.held && x.code === 130 && !x.says), 'a stop that takes the output\'s reader with it (`| tee` at a terminal) says the last act and the closing block on the error stream, the stage and the other commands; RED: a copy that writes them as before ends silent (the law above bites)', { stage: da, hand: dh, red: [dax, dhx] });
  // …and a fault of the command itself, its reader gone before it says a word (planted at its start), is said on the error stream. RED: the ordinary write, lost
  const deafFault = async (script, args, mutate = []) => {
    const at = `deploy/fleet-release/${script}`, W4 = world({ 'u-ada': REL('ada') }, { mutate: [[at, '  const F = frame();\n', "  const F = frame(); throw new Error('a made-up fault');\n"], ...mutate.map(([a, b]) => [at, a, b])] });
    const ch = spawn(process.execPath, [path.join(W4.tree, at), ...args], { cwd: W4.w, env: envOf(W4), stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; ch.stderr.on('data', (d) => { err += d; }); ch.stdout.destroy();   // OUR end of OUR child's output, before it runs
    return { code: await new Promise((res) => ch.on('close', (c) => res(c))), says: /^STOPPED: a made-up fault$/m.test(err) };
  };
  const FAULTS = ['open.mjs', 'close.mjs', 'hand.mjs'], df = await Promise.all(FAULTS.map((s) => deafFault(s, []))), dfx = await Promise.all(FAULTS.map((s) => deafFault(s, [], [['main().catch((e) => { lastWords(', 'main().catch((e) => { process.stdout.write(']])));
  ok(df.every((x) => x.code === 1 && x.says) && dfx.every((x) => !x.says), 'a fault of the open, the close or a by-hand verb whose output has no reader is said on the error stream; RED: written as before it is lost (the law above bites)', { tree: df, red: dfx });
  const F = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }), old = path.join(F.run, 'vs-fleet-stage-older');
  fs.mkdirSync(old, { mode: 0o700 });
  const r = cmd(F, 'stage.mjs', STAGE);
  ok(r.out.includes(`a private folder of an earlier run, left by a hard stop: ${old} (not removed by this command`) && fs.existsSync(old), 'a folder of the command\'s prefix left by a hard stop is NAMED at the start, never removed');
}

console.log('§5 the child\'s environment, a failure before the server, a child\'s timeout');
{
  const G = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') });
  const extra = { SECRET_NOT_PASSED: 'x', HELM_MADEUP_DEBUG: '1', XDG_DATA_HOME: G.home, EXTRA_NAME: 'y' };
  cmd(G, 'status.mjs', ['--id', '2026-12-a', '--pass-env', 'EXTRA_NAME'], { extra });
  const names = new Set(acts(G).flatMap((a) => a.env)), allowed = (k) => ALLOW.has(k) || /^(LC_|XDG_|HELM_)/.test(k) || k === 'EXTRA_NAME';
  ok(names.size > 0 && [...names].every(allowed) && names.has('HELM_MADEUP_DEBUG') && names.has('XDG_DATA_HOME') && names.has('EXTRA_NAME') && !names.has('SECRET_NOT_PASSED'), 'helm and kubectl get the allowlist (PATH, HOME, KUBECONFIG, proxies, locale, XDG_*, HELM_*) plus the NAMES passed — nothing else', [...names]);
  const H = world({ 'u-ada': REL('ada') }, { mutate: ['deploy/fleet-release/runner.mjs', "  for (const [k, v] of Object.entries(env || {})) if (", "  for (const [k, v] of Object.entries(env || {})) if (true || "] });
  cmd(H, 'status.mjs', ['--id', '2026-12-a'], { extra });
  ok(acts(H).some((a) => a.env.includes('SECRET_NOT_PASSED')), 'RED: a copy that hands the whole environment on passes a name outside the list — the leg above bites');
  const I = world({ 'u-ada': REL('ada') }, { extra: { beforeServer: true } });
  const b = cmd(I, 'status.mjs', ['--id', '2026-12-a']);
  ok(/a child failed before it reached the server — .*SHORT environment.*--pass-env NAME/.test(b.out), 'a child that failed before it reached the server is told so: the short environment and the flag named', b.out);
  ok(/THE GRANT: the access rule not read · its binding not read · the service not read/.test(b.out) && b.code === 1 && /^NOT READ: u-ada, the window, the record, the service's code, the fence's policy, the fence's binding, the access rule, the access rule's binding, the service's way out, the service — run it again, with rights that may read them$/m.test(b.out), '…and what it asked for is «not read», never «absent», though that child\'s own words say «not found»: each is named again at the end, and the command ends 1', b.out);
  const J = world({ 'u-ada': REL('ada') }, { extra: { hang: { helm: 'list' } } });
  const t = cmd(J, 'stage.mjs', [...STAGE, '--timeout-seconds', '1']);
  ok(t.code === 1 && /no answer in 1 s — stopped \(its own child only\)/.test(t.out) && t.ms < 20000, 'every child has a timeout: a hung read is stopped through its own handle and said', t.out);
  // r7313 S8: a child that IGNORES the first end is ended hard after the grace, through the same handle
  const IG = { ignoreTerm: { helm: 'list' }, ignoreTermSeconds: 12 };
  const U = world({ 'u-ada': REL('ada') }, { extra: IG });
  const u = cmd(U, 'status.mjs', ['--id', '2026-12-a', '--timeout-seconds', '1']);
  ok(u.code === 1 && /no answer in 1 s — stopped \(its own child only; it ignored the first end and was ended HARD after 5 s\)/.test(u.out) && !fs.existsSync(path.join(U.fake, 'ignored.done')) && u.ms < 11000, 'S8: a child that ignores the first end is ended HARD after the grace (the bound holds its handle) — the command never waits on it', u.out);
  const UR = world({ 'u-ada': REL('ada') }, { extra: IG, mutate: ['deploy/fleet-release/child-bound.cjs', "  hardTimer = setTimeout(() => { hard = true; child.kill('SIGKILL'); }, graceMs);\n", ''] });
  const ur = cmd(UR, 'status.mjs', ['--id', '2026-12-a', '--timeout-seconds', '1']);
  ok(fs.existsSync(path.join(UR.fake, 'ignored.done')) && ur.ms >= 11000, 'RED: a bound with no hard end waits on that child until it runs to its own end (the leg above bites)', { ms: ur.ms, out: ur.out });
}

console.log('§6 the status lines, the rights read, who else holds them');
{
  const s = cmd(A, 'status.mjs', ['--id', '2026-12-a']);
  scene('the status after the clean stage', s);
  ok(s.code === 0 && /u-ada: at the target/.test(s.out) && /u-bo: staged and held/.test(s.out) && /THE FENCE: its policy absent · its binding absent/.test(s.out) && /THE GRANT: the access rule absent · its binding absent · the service absent/.test(s.out), 'one line a release in closed words; the fence, the grant and the service present or absent', s.out);
  const c = cmd(A, 'check-rights.sh', []);
  ok(c.code === 0 && /what system:serviceaccount:rollout-system:releaser may do in fleet-users/.test(c.out) && acts(A).some((a) => a.prog === 'kubectl' && a.argv.join(' ') === 'auth can-i --list --as=system:serviceaccount:rollout-system:releaser -n fleet-users --request-timeout=30s'), 'the rights read as the service\'s account, read-only (a can-i list), each ask with its own time limit (r7313 S6)', c.out);
  ok(cmd(A, 'check-rights.sh', ['--namespace', 'A B']).code === 2, 'a name that is no name is refused before any read');
  const mv = cmd(A, 'check-rights.sh', ['--account']);
  ok(mv.code === 2 && /^--account needs a value$/m.test(mv.out), 'S6: a flag without its value is said BY NAME (never a silent exit)', { code: mv.code, lines: mv.out.trimEnd().split('\n') });
  // B-079b step two, unit 1 (主开发 r15049): WHO ELSE HOLDS THE RIGHTS, the owner's read before any stage — the names here, nothing written;
  // a list not read (refused, no answer in time, a namespace that is not there) is said by its name and ends 1, never «nobody»
  const NARROW = { rbac: { clusterroles: [{ metadata: { name: 'made-up-edit' }, rules: [{ apiGroups: ['apps'], resources: ['deployments'], verbs: ['get', 'patch'] }] }], rolebindings: [{ metadata: { name: 'made-up-oncall', namespace: 'rollout-system' }, roleRef: { kind: 'ClusterRole', name: 'made-up-edit' }, subjects: [{ kind: 'User', name: 'made-up-oncall' }] }] } };
  const HW = world({ 'u-ada': REL('ada') }, { extra: NARROW }), hw = cmd(HW, 'holders.mjs', []);
  scene('who else holds the rights the road rests on', hw);
  ok(hw.code === 0 && /: 1 holder\(s\)$/m.test(hw.out) && /^ {2}User made-up-oncall: B run a workload in its namespace · C change its Deployment$/m.test(hw.out) && /^ {2}counted apart, the platform's own, each bound by its own role: Group system:masters \(ABCDE\), /m.test(hw.out) && /not seen by this read: another authorizer/.test(hw.out) && acts(HW).length === 8 && acts(HW).every((a) => a.prog === 'kubectl' && a.argv[0] === 'get' && !a.argv.some((x) => /secret/i.test(x))), 'the holders by name with their roads, the platform\'s own apart, what the read cannot see — eight reads, every one a get, none of a Secret', { out: hw.out.split('\n').slice(0, 6), acts: acts(HW).map((a) => a.argv.join(' ')) });
  const unread = (extra, args = [], mutate = null) => cmd(world({ 'u-ada': REL('ada') }, { extra: { ...NARROW, ...extra }, mutate }), 'holders.mjs', args), notRead = (r) => (/^ {2}NOT READ: (.*) — the true number is not known/m.exec(r.out) || [])[1];
  const nr = { refused: unread({ forbid: ['clusterroles.rbac.authorization.k8s.io'] }), late: unread({ rbacAnswer: { clusterrolebindings: 'never' } }, ['--timeout-seconds', '8']), cut: unread({ rbacAnswer: { clusterroles: 'cut' } }), form: unread({ rbacAnswer: { clusterroles: 'not json' } }), gone: unread({}, ['--service-namespace', 'rollout-sytem']) };
  const why = Object.fromEntries(Object.entries(nr).map(([k, r]) => [k, `${r.code} ${notRead(r)}`]));
  ok(JSON.stringify(why) === JSON.stringify({ refused: '1 the cluster roles (refused)', late: '1 the cluster role bindings (no answer in time)', cut: '1 the cluster roles (cut short)', form: '1 the cluster roles (not in its form)', gone: '1 the namespace rollout-sytem (not found)' }) && !Object.values(nr).some((r) => r.out.includes('made-up-owner')), 'each list not read is NOT READ by its name with a closed word, the command ends 1 — a mistyped namespace too, whose empty lists would read as nobody', why);
  const NSRED = "...each((n) => ({ key: `namespace ${n}`, list: `the namespace ${n}`, argv: ['get', 'namespace', n, '-o', 'name'] })),\n    ", nsr = unread({}, ['--service-namespace', 'rollout-sytem'], ['src/fleet-open-plan.js', NSRED, '']);
  ok(nsr.code === 0 && /: 0 holder\(s\)$/m.test(nsr.out), 'RED: without the namespace\'s own read a mistyped name says «0 holder(s)» and ends 0 (the law above bites)', nsr.out.split('\n').slice(0, 3));
  ok(cmd(HW, 'holders.mjs', ['--namespace', 'A B']).code === 2 && acts(HW).length === 8, 'a name that is no name is refused before any read');
  const RI = world({ 'u-ada': REL('ada') }, { extra: { refuseImpersonate: true } }), ri = cmd(RI, 'check-rights.sh', []);
  const riLines = ri.out.trimEnd().split('\n');
  ok(ri.code === 1 && riLines.length === 2 && /^could not ask what system:serviceaccount:rollout-system:releaser may do in fleet-users: refused \(your rights may not impersonate that account\), no answer in 30 s, or no cluster — kubectl: Error from server \(Forbidden\)/.test(riLines[1]), 'S6: an ask the cluster refuses (the impersonation itself) ends in ONE plain line (bash\'s own words only: the PATH here holds no other tool)', { code: ri.code, lines: riLines });
  const emptyBin = path.join(A.w, 'empty-bin'); fs.mkdirSync(emptyBin, { recursive: true });
  const nk = cmd(A, 'check-rights.sh', [], { extra: { PATH: emptyBin } });
  ok(nk.code === 1 && nk.out.trimEnd() === 'kubectl is not on PATH: the rights could not be read (nothing was asked)', 'S6: kubectl absent ends in ONE plain line', { code: nk.code, lines: nk.out.trimEnd().split('\n') });
  const FB = world({ 'u-ada': REL('ada') }, { extra: { forbid: ['validatingadmissionpolicy'] } }), fb = cmd(FB, 'status.mjs', ['--id', '2026-12-a']);
  ok(/THE FENCE: its policy not read · its binding absent/.test(fb.out) && fb.code === 1 && /^NOT READ: the fence's policy — run it again/m.test(fb.out), 'a get the cluster REFUSES reads «not read» in the status — never «absent» — and ends it 1', fb.out);
  // r7760 (1a): an old pod stuck terminating on a lost node: its stop asked 7 min ago, its containers' last word «ready»
  const gone = REL('ada'); gone.deployment.spec.paused = false; gone.deployment.status.updatedReplicas = 0;
  const OLDPOD = { metadata: { name: 'vibespace-ada-old', creationTimestamp: new Date(Date.now() - 86400000).toISOString(), deletionTimestamp: new Date(Date.now() - 7 * 60000).toISOString() }, status: { containerStatuses: [{ ready: true, state: { running: {} } }] } };
  const SS = world({ 'u-ada': gone }, { extra: { pods: { ada: [OLDPOD] } } }), ss = cmd(SS, 'status.mjs', ['--id', '2026-12-a']);
  scene('the status: an old pod still stopping', ss);
  ok(ss.code === 0 && /^ {2}u-ada: still stopping \(7 min past its grace: no new pod starts while it stands — a force delete is your own decision\)$/m.test(ss.out) && acts(SS).some((a) => a.prog === 'kubectl' && a.argv.slice(0, 2).join(' ') === 'get pods'), 'r7760 (1a): a release whose old pod still stands after its stop says «still stopping» with its minutes, from the pods the status already reads', ss.out);
  const SSM = world({ 'u-ada': gone }, { extra: { pods: { ada: [OLDPOD] } }, mutate: ['src/fleet-manifest.js', '  if (stopping.length && Number.isFinite(graceEnd) && now > graceEnd) return `still stopping (', '  if (false) return `still stopping ('] }), ssm = cmd(SSM, 'status.mjs', ['--id', '2026-12-a']);
  ok(/^ {2}u-ada: stopping/m.test(ssm.out), 'RED: without the word the pod stuck past its grace reads only «stopping» (the law above bites)', ssm.out.split('\n').filter((l) => /u-ada/.test(l)));
  // B-0a39 (主开发 r10351 (D)): an evicted pod's record listed beside the running pod — the status's word is the running pod's. RED: the
  // manifest's copy that takes every pod as the instance's
  const evictedPods = { ada: [EVICTED('ada'), RUNNING('ada', '2026-12-a')] };
  const SE = world({ 'u-ada': gone }, { extra: { pods: evictedPods } }), se = cmd(SE, 'status.mjs', ['--id', '2026-12-a']);
  ok(se.code === 0 && /^ {2}u-ada: releasing\b/m.test(se.out) && !/not back/.test(se.out), 'B-0a39 (D): an evicted pod\'s record beside the running pod — the status says «releasing» from the running one, never «not back»', se.out.split('\n').filter((l) => /u-ada/.test(l)));
  const SER = world({ 'u-ada': gone }, { extra: { pods: evictedPods }, mutate: ['src/fleet-manifest.js', '  const all = pods, live = livePods(all), endedN = all.length - live.length;\n', '  const all = pods, live = all, endedN = 0;\n'] }), ser = cmd(SER, 'status.mjs', ['--id', '2026-12-a']);
  ok(/^ {2}u-ada: not back \(/m.test(ser.out), 'RED (every pod the instance\'s, in a copy): the dead record reads «not back» while its replacement runs (the law above bites)', ser.out.split('\n').filter((l) => /u-ada/.test(l)));
  // r7760 (1b): the service's log, read once and bounded, judged against its own closed words
  const LOGW = (extra) => world({ 'u-ada': REL('ada') }, { extra: { standing: { policy: true, policyBinding: true, service: { replicas: 1 }, configmaps: {}, roles: {}, bindings: {}, secrets: {} }, ...extra } });
  const LG = LOGW({ serviceLog: ['2026-12-02T10:00:00.000Z started', '2026-12-02T10:01:00.000Z released ada 2026-12-a', 'a pod said: hello from a made-up pod', '2026-12-02T10:02:00.000Z refused a minute 3'] }), lg = cmd(LG, 'status.mjs', ['--id', '2026-12-a']);
  scene('the status: the service\'s log in its own words', lg);
  const la = acts(LG).find((a) => a.argv[0] === 'logs');
  ok(lg.code === 0 && /^THE SERVICE's LOG \(its last 200 lines read, at most 65536 bytes\): started 1 · released 1 · refused a minute 3$/m.test(lg.out) && /^ {4}2026-12-02T10:01:00\.000Z released ada 2026-12-a$/m.test(lg.out) && /^ {2}1 line\(s\) in other words — not the service's own, not shown$/m.test(lg.out) && !/hello/.test(lg.out) && la && la.argv.join(' ') === 'logs deployment/releaser -n rollout-system -c releaser --tail=200 --limit-bytes=65536', 'r7760 (1b): the service\'s log read ONCE with its bounds, its closed lines printed with their counts; a line in other words counted, never printed', lg.out);
  const big = LOGW({ serviceLog: Array.from({ length: 300 }, (_, i) => `2026-12-02T1${Math.floor(i / 60)}:${String(i % 60).padStart(2, '0')}:00.000Z held ada 2026-12-a`) }), bg = cmd(big, 'status.mjs', ['--id', '2026-12-a']);
  ok(/: held 200$/m.test(bg.out) && bg.out.split('\n').filter((l) => /^ {4}2026-12-02T\S+ held ada 2026-12-a$/.test(l)).length === 20, 'the read is bounded by the tool (the last 200 lines) and the screen shows the last 20', bg.out.split('\n').filter((l) => /LOG/.test(l)));
  const z = LOGW({ standing: { policy: true, policyBinding: true, service: { replicas: 0 }, configmaps: {}, roles: {}, bindings: {}, secrets: {} } }), zr = cmd(z, 'status.mjs', ['--id', '2026-12-a']);
  ok(/^THE SERVICE's LOG: the service is at 0 — no running pod, no log to read$/m.test(zr.out) && !acts(z).some((a) => a.argv[0] === 'logs') && /^THE SERVICE's LOG: the service is absent — no log$/m.test(s.out), 'at 0 or absent the status says so and asks no log', zr.out.split('\n').filter((l) => /LOG/.test(l)));
  const LGM = world({ 'u-ada': REL('ada') }, { extra: { standing: { policy: true, policyBinding: true, service: { replicas: 1 }, configmaps: {}, roles: {}, bindings: {}, secrets: {} }, serviceLog: ['2026-12-02T10:00:00.000Z started', 'a pod said: hello from a made-up pod'] }, mutate: ['deploy/fleet-release/status.mjs', '    for (const l of v.lines) out(`    ${l}`);', "    for (const l of lg.stdout.split('\\n')) out(`    ${l}`);"] }), lgm = cmd(LGM, 'status.mjs', ['--id', '2026-12-a']);
  ok(/hello from a made-up pod/.test(lgm.out), 'RED: a status that prints the log as it came hands a pod\'s text to the owner\'s screen (the law above bites)', lgm.out.split('\n').filter((l) => /LOG|^ {4}/.test(l)));
}
console.log('§7 the record and the live object part (主开发 r7262): outcomes from the LIVE object; a cut or a refused act named');
{
  const N = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { extra: { silentDrop: 'u-ada' } });
  const d = cmd(N, 'stage.mjs', [...STAGE, '--yes']);
  ok(d.code === 1 && /STOPPED at the read-back of u-ada: (?!staged)/.test(d.out) && !/read back u-ada: staged and held/.test(d.out) && !writes(acts(N)).some((a) => a.argv[1] === 'u-bo'), 'a release tool that exits 0 while the live object never moved (a feature off drops the fields): the runner says what the LIVE object shows and stops — never «staged» from the tool\'s exit', d.out);
  const C = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { extra: { cutAfterStore: 'u-bo' } });
  const c1 = cmd(C, 'stage.mjs', [...STAGE, '--yes']);
  const st = stateOf(C); delete st.cutAfterStore; fs.writeFileSync(path.join(C.fake, 'state.json'), JSON.stringify(st));
  const b2 = acts(C).length, c2 = cmd(C, 'stage.mjs', [...STAGE, '--yes']);
  const cs = cmd(C, 'status.mjs', ['--id', '2026-12-a']), firstRel = cs.out.split('\n').find((l) => /^ {2}u-/.test(l)) || '';
  ok(/^ {2}u-bo: its last revision is pending-upgrade — stored, maybe never applied/.test(firstRel), 'S5: the status says a pending newest revision in a LOUD line, first, with the owner\'s next step', cs.out);
  ok(c1.code === 1 && /STOPPED at stage u-bo/.test(c1.out) && c2.code === 1 && /REFUSED u-bo: its last revision is pending-upgrade — stored, maybe never applied: when no command runs on it, roll it back \(helm rollback\), read the live Deployment, then run again/.test(c2.out) && writes(acts(C).slice(b2)).length === 0, 'a run CUT after the tool stored its revision: the second run never concludes «done» from the record — the pending revision is NAMED with the owner\'s next step, nothing written', c2.out);
  const F = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { extra: { refuseUpgrade: 'u-bo' } });
  cmd(F, 'stage.mjs', [...STAGE, '--yes']);
  const fs2 = stateOf(F); delete fs2.refuseUpgrade; fs.writeFileSync(path.join(F.fake, 'state.json'), JSON.stringify(fs2));
  const f2 = cmd(F, 'stage.mjs', [...STAGE, '--yes']);
  ok(f2.code === 1 && /REFUSED u-bo: its last revision failed and is left behind \(the release is not untouched\): roll it back/.test(f2.out), 'a REFUSED act leaves a failed revision behind: named with the owner\'s next step', f2.out);
  const lag = REL('bo'); lag.values.podUpdate = { generation: '2026-12-a' };   // the record says the target; the live object still carries the old id
  const E = world({ 'u-ada': REL('ada'), 'u-bo': lag });
  const e = cmd(E, 'stage.mjs', [...STAGE, '--yes']);
  ok(e.code === 0 && writes(acts(E)).some((a) => a.argv[0] === 'upgrade' && a.argv[1] === 'u-bo') && /read back u-bo: staged and held/.test(e.out), 'a record EQUAL to the target while the live object lags: the plan stages by the LIVE object (never skipped by the record) and reads it back', e.out);
  // r7313 S4: the list asks every status by name — the stand-in hides a pending release from a list that does not ask for it
  const CR = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { extra: { cutAfterStore: 'u-bo' }, mutate: ['deploy/fleet-release/facts.mjs', "'--failed', '--pending', ", "'--failed', "] });
  cmd(CR, 'stage.mjs', [...STAGE, '--yes']);
  const crs = stateOf(CR); delete crs.cutAfterStore; fs.writeFileSync(path.join(CR.fake, 'state.json'), JSON.stringify(crs));
  const cr2 = cmd(CR, 'stage.mjs', [...STAGE, '--yes']);
  ok(!/REFUSED u-bo: its last revision is pending-upgrade/.test(cr2.out), 'RED: a list that does not ask for pending releases never sees the cut one — the second run is blind to it (the leg above bites)', cr2.out);
  const two = { 'u-ada': REL('ada'), 'u-bo': REL('bo') };
  const capped = cmd(world(two, { extra: { listCap: 1 } }), 'status.mjs', ['--id', '2026-12-a']), h4 = cmd(world(two, { extra: { helm4: true } }), 'status.mjs', ['--id', '2026-12-a']);
  ok(/: 2 release\(s\) in fleet-users/.test(capped.out) && /: 2 release\(s\) in fleet-users/.test(h4.out), 'S4: every release is read past the tool\'s own row cap (asked by --max, paged by --offset), on helm 3 and on helm 4 (which has no --all)', { capped: capped.out, h4: h4.out });
  const capRed = cmd(world(two, { extra: { listCap: 1 }, mutate: ['deploy/fleet-release/facts.mjs', "'--max', String(page), ", ''] }), 'status.mjs', ['--id', '2026-12-a']);
  const allRed = cmd(world(two, { extra: { helm4: true }, mutate: ['deploy/fleet-release/facts.mjs', 'const asked = pagedList(run, namespace, LIST_STATUS_FLAGS, page', "const asked = pagedList(run, namespace, ['--all'], page"] }), 'status.mjs', ['--id', '2026-12-a']);
  ok(/: 1 release\(s\) in fleet-users/.test(capRed.out) && /the releases could not be read/.test(allRed.out), 'RED: a list without --max stops at the cap (one release of two), and the round\'s tip form (--all) cannot list at all on helm 4 (the legs above bite)', { capRed: capRed.out, allRed: allRed.out });
  const FM = await import(pathToFileURL(path.join(ROOT, 'deploy/fleet-release/facts.mjs')).href);
  const pageOf = (names, asked) => (prog, args) => { const max = Number(args[args.indexOf('--max') + 1]), off = Number(args[args.indexOf('--offset') + 1]); asked.push(off); return { ok: true, stdout: JSON.stringify(names.slice(off, off + max).map((name) => ({ name, status: 'deployed' }))), words: '' }; };
  const five = ['u-a', 'u-b', 'u-c', 'u-d', 'u-e'], a5 = [], a4 = [];
  const r5 = FM.readReleases(pageOf(five, a5), 'fleet-users', { page: 2 }), r4 = FM.readReleases(pageOf(five.slice(0, 4), a4), 'fleet-users', { page: 2 });
  ok(r5.ok && r5.rows.map((x) => x.name).join() === five.join() && a5.join() === '0,2,4,0,2,4' && r4.ok && r4.rows.length === 4 && a4.join() === '0,2,4,0,2,4', 'S4: each read pages until a page comes back short (5 rows in pages of 2: offsets 0, 2, 4; 4 rows: an empty third page ends it) — the six flags\' read, then the tool\'s own default', { a5, a4 });
  // r7393 (1): a release whose status answers to none of the six flags is NAMED (the tool's own default list, helm 4's every
  // status); a name twice across pages refuses the read BY NAME
  const byFlags = (args) => args.includes('--deployed');
  const listing = (flagged, plain, asked = []) => (prog, args) => { const max = Number(args[args.indexOf('--max') + 1]), off = Number(args[args.indexOf('--offset') + 1]); asked.push(off); const rows = byFlags(args) ? flagged : plain; return { ok: true, stdout: JSON.stringify(rows.slice(off, off + max)), words: '' }; };
  const dep = (name, status = 'deployed') => ({ name, status });
  const un = FM.readReleases(listing([dep('u-a'), dep('u-b')], [dep('u-a'), dep('u-b'), dep('u-x', 'unknown')]), 'fleet-users', { page: 2 });
  ok(un.ok && JSON.stringify(un.rows.find((x) => x.name === 'u-x')) === '{"name":"u-x","status":"unknown"}', 'r7393 (1): a release whose status no flag asks for (helm 4 lists it by default) is NAMED with its status — the plan refuses it by that word, never left out in silence', un.rows);
  const twice = FM.readReleases(listing([dep('u-a'), dep('u-b'), dep('u-b'), dep('u-c')], []), 'fleet-users', { page: 2 });
  ok(!twice.ok && /the list named u-b twice across its pages/.test(twice.words), 'r7393 (1): a name that comes TWICE across the pages refuses the read BY NAME (never two adopt writes, never a raw «file already exists»)', twice);
  const MR = world({}, { mutate: [['deploy/fleet-release/facts.mjs', "  const own = pagedList(run, namespace, [], page, 'its own default');", '  const own = { ok: true, rows: [] };'], ['deploy/fleet-release/facts.mjs', "      if (seen.has(x.name)) return { ok: false, rows: [], words: `the list named ${P.shown(x.name)} twice across its pages (the fleet changed during the read) — read again` };\n", '']] });
  const FR = await import(pathToFileURL(path.join(MR.tree, 'deploy/fleet-release/facts.mjs')).href);
  const unR = FR.readReleases(listing([dep('u-a'), dep('u-b')], [dep('u-a'), dep('u-b'), dep('u-x', 'unknown')]), 'fleet-users', { page: 2 }), twiceR = FR.readReleases(listing([dep('u-a'), dep('u-b'), dep('u-b'), dep('u-c')], []), 'fleet-users', { page: 2 });
  ok(!unR.rows.some((x) => x.name === 'u-x') && twiceR.ok && twiceR.rows.filter((x) => x.name === 'u-b').length === 2, 'RED: the cure\'s form leaves the unknown-status release out in silence and passes a name listed twice (the legs above bite)', { unR: unR.rows, twiceR: twiceR.rows });
  const UK = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo'), 'u-cy': { ...REL('cy'), status: 'unknown' } }, { extra: { helm4: true } });
  const uk = cmd(UK, 'stage.mjs', [...STAGE, '--yes']);
  ok(uk.code === 1 && /REFUSED u-cy: its last revision is unknown: settle it first/.test(uk.out) && writes(acts(UK)).length === 0, 'r7393 (1): on helm 4 a release in a status none of the six flags asks for is NAMED and refused by its status — nothing written', uk.out);
  // r7313 M2: a home claim changed by a set is REFUSED with the review flag on; M4: a Secret outside the release is NAMED, never a removed key
  const HC = world({ 'u-ada': REL('ada', { claim: 'home-ada' }), 'u-bo': REL('bo') });
  const hc = cmd(HC, 'stage.mjs', [...STAGE, '--set', 'storage.existingClaim=home-other', '--side-objects-reviewed', '--yes']);
  ok(hc.code === 1 && /REFUSED u-ada: PersistentVolumeClaim\/home-ada no longer mounted by vibespace-ada — a person's volume or the workload's kind is never staged/.test(hc.out) && writes(acts(HC)).length === 0, 'M2: a stage that changes the claim a workload mounts (by a set; no claim document in either stream) is REFUSED, the review flag on — nothing written', hc.out);
  const OL = world({ 'u-ada': REL('ada', { opslog: true }), 'u-bo': REL('bo') });
  const ol = cmd(OL, 'stage.mjs', [...STAGE, '--yes']);
  ok(ol.code === 0 && /u-ada: the Secret u-ada-opslog is OUTSIDE the release/.test(ol.out) && !/REFUSED/.test(ol.out), 'M4: a release whose template names a Secret minted outside it (the operations log) is staged — that Secret NAMED outside the release, never a removed key', ol.out);
  // 主开发 r15308 (3): THE STAGE's OWN CLOSING BLOCK carries what each release is (it has a copy of its own beside the shared frame's): no Deployment stands · not a workspace of this chart
  const stageCloses = (mutate = null) => cmd(world({ 'u-ada': REL('ada'), 'u-bo': REL('bo'), 'u-cy': { ...REL('cy'), values: null } }, { extra: { noDeployment: 'bo' }, mutate }), 'stage.mjs', STAGE).out.split('\nWHAT STANDS NOW:\n').pop().split('\n').filter((l) => /^ {2}u-(?:bo|cy): /.test(l)).join();
  const sc0 = stageCloses(), scx = stageCloses(['deploy/fleet-release/stage.mjs', ', noDeployment: f.noDeployment, noUser: f.noUser })', ' })']);
  ok(sc0 === '  u-bo: no Deployment stands,  u-cy: not a workspace of this chart (its stored values name no user)' && scx === '  u-bo: its Deployment not read,  u-cy: its Deployment not read', 'the stage\'s closing block says of a release that has no Deployment, or is another chart\'s, just that; RED: a copy that hands on neither fact calls both a read that failed', { sc0, scx });
}

// ===================== PART R2 (主开发 r7254 / r7422): THE OPEN, THE CLOSE, THE BY-HAND VERBS =====================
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

console.log('§8 the open: the record, the access rule, the proofs as the service, the service to 1, the target LAST');
{
  const OW = openWorld({ 'u-ada': STAGED('ada'), 'u-bo': STAGED('bo'), 'u-cy': REL('cy') });
  const p = cmd(OW, 'open.mjs', OPEN(OW));
  scene('the open\'s printed plan (no --yes)', p);
  ok(p.code === 0 && /NOTHING WRITTEN: add --yes/.test(p.out) && /if a proof fails: WRITE delete RoleBinding fleet-release, then Role fleet-release in fleet-users \(by exact name/.test(p.out) && /left out u-cy: not staged and held/.test(p.out) && kubeWrites(acts(OW)).length === 0, 'without the second word: the plan, by exact name (what a failed proof removes too), the releases left out named — NOTHING written', p.out);
  const b = acts(OW).length, r = cmd(OW, 'open.mjs', [...OPEN(OW), '--yes']);
  scene('a clean open', r);
  const st = stateOf(OW), rec = JSON.parse(st.standing.configmaps['rollout-system/release-record']['record.json']), wr = kubeWrites(acts(OW).slice(b)).map((a) => a.argv[0]);
  ok(r.code === 0 && /OPEN for 2026-12-a: 2 release\(s\) in the record, the proofs passed, the service up, the target set/.test(r.out) && rec.rows.map((x) => x.deployment).join() === 'vibespace-ada,vibespace-bo' && JSON.stringify(st.standing.roles['fleet-users/fleet-release'].rules[0].resourceNames) === '["vibespace-ada","vibespace-bo"]' && st.standing.service.replicas === 1 && presetsOf(OW).podUpdate.id === T_ID && presetsOf(OW).relayUrl === 'https://relay.made-up.example/', 'a clean open: the record and the access rule from ONE list (the two staged and held), the service up, the target set as ONE field of the presets (the relay field kept)', r.out);
  const after = acts(OW).slice(b), lastAs = after.map((a, i) => (a.argv.some((x) => x.startsWith('--as=')) ? i : -1)).reduce((m, i) => Math.max(m, i), -1), scaleAt = after.findIndex((a) => a.prog === 'kubectl' && a.argv[0] === 'scale');
  ok(JSON.stringify(wr) === JSON.stringify(['apply', 'apply', 'scale', 'replace']) && after.filter((a) => a.argv.includes('--dry-run=server')).length === 6 && after.filter((a) => a.argv.some((x) => x.startsWith('--as='))).length === 7 && lastAs >= 0 && scaleAt > lastAs, 'the order: record and code, the access rule, the seven proofs AS THE SERVICE (six dry runs and its can-i list) — the last of them BEFORE the scale (r7627 (7)) — the service to 1, and the target LAST', { wr, lastAs, scaleAt });
  ok(presetsOf(OW).podUpdate.aLaterField === 'a field a later unit adds', 'r7627 (6): the target written AS THE OWNER WROTE IT — a field a later unit adds is kept');
  ok(seedsOf(OW).every((k) => !(p.out + r.out + JSON.stringify(acts(OW))).includes(k)) && Object.keys(st.standing.configmaps['rollout-system/releaser-code']).sort().join() === 'fleet-release-plan.js,pod-release-wire.js,releaser.mjs', 'the seed in no argument and no output (the record carries public halves only); the service\'s code is its three files');
  // 主开发 r15290 (3): WHAT THE PROOFS ASK, AS THE SERVICE — its rights table and six patches, each patch alone: the access rule grants no read. RED: a proof
  // that names the Deployment among its arguments has the client READ it first, is refused there, and opens nothing; so is one handed over for another namespace
  const asServed = askedAs(OW), PATCHAS = "['patch', '-f', '-', '-n', ns,", named = openWorld({ 'u-ada': STAGED('ada') }, {}, ['src/fleet-open-plan.js', PATCHAS, "['patch', 'deployment', dep, '-n', ns,"]), nm = cmd(named, 'open.mjs', [...OPEN(named), '--yes']);
  const astray = openWorld({ 'u-ada': STAGED('ada') }, {}, ['src/fleet-open-plan.js', 'metadata: { name: dep, namespace: ns } }) };', "metadata: { name: dep, namespace: 'made-up-users' } }) };"]), as_ = cmd(astray, 'open.mjs', [...OPEN(astray), '--yes']);
  ok(asServed.join() === ['create selfsubjectrulesreviews', ...['ada', 'ada', 'ada', 'ada'].map((u) => `patch ${TREE.prefix}${u}`), `patch ${OP.OUTSIDE}`, `patch ${TREE.prefix}ada`].join(), 'the open\'s proofs ask the server, as the service, for its rights table and for six patches, and read no object', asServed);
  ok(nm.code === 1 && /A PROOF FAILED: P1 expected «admitted», got «other»/.test(nm.out) && /^ {4}what came: Error from server \(Forbidden\): .*cannot get resource "deployments"/m.test(nm.out) && askedAs(named)[1] === `get ${TREE.prefix}ada` && !askedAs(named).some((x) => /^patch /.test(x)) && Object.keys(stateOf(named).standing.roles).length === 0 && as_.code === 1 && /^A PROOF GOT NO ANSWER, so nothing is proved: P1 expected «admitted», got «no answer of the server»/m.test(as_.out) && /^ {4}what came: error: the namespace from the provided object /m.test(as_.out) && askedAs(astray).length === 1, 'RED: proofs that name the Deployment have it READ first, which the service may not: P1 fails, nothing is opened (the law above bites); a stub of another namespace never leaves the client', { named: askedAs(named), astray: askedAs(astray), out: nm.out.split('\n').filter((l) => /PROOF/.test(l)) });
  // …and WHY a proof failed is said, in the words that came: a server with no time has proved nothing, and that is no failed proof. RED: a copy that says the kind alone
  const OPENF = 'deploy/fleet-release/open.mjs', lateOpen = (mutate = null) => { const W4 = openWorld({ 'u-ada': STAGED('ada') }, { lateProofs: true }, mutate), r = cmd(W4, 'open.mjs', [...OPEN(W4), '--yes']); return { code: r.code, out: r.out, rights: Object.keys(stateOf(W4).standing.roles).length }; };
  const lo = lateOpen(), lox = lateOpen([[OPENF, "    if (kind === 'other' && !A.answered(r)) silent.add(p.name);\n", ''], [OPENF, "    if (!r.ok && kind !== p.expect && kind !== 'impersonation') F.out(", '    if (false) F.out(']]);
  ok(lo.code === 1 && lo.rights === 0 && /^ {2}proof P1 \(.*\): no answer of the server$/m.test(lo.out) && /^ {4}what came: Error from server \(Timeout\): /m.test(lo.out) && /^A PROOF GOT NO ANSWER, so nothing is proved: /m.test(lo.out) && !/A PROOF FAILED/.test(lo.out) && lox.code === 1 && /^A PROOF FAILED: .*P1 expected «admitted», got «other»/m.test(lox.out) && !/what came: /.test(lox.out), 'the open says of a proof nobody answered that it got no answer, with the words that came, and takes its rule back all the same; RED: a copy that says the kind alone calls it a failed proof and gives no reason (the law above bites)', { tree: lo.out.split('\n').filter((l) => /proof P|PROOF|what came/.test(l)).slice(0, 4), red: lox.out.split('\n').filter((l) => /PROOF/.test(l)) });
  OW.done = true;
  // r7771 RED, THE CLASS: R2's old key — the open says «set» from the key it wrote itself; the key the PODS read (the chart's) holds none
  const OK2 = openWorld({ 'u-ada': STAGED('ada') }, {}, ['src/fleet-open-plan.js', "const PRESETS_KEY = 'fleet';\n", `const PRESETS_KEY = '${['fleet', 'json'].join('.')}';\n`]);
  const ok2 = cmd(OK2, 'open.mjs', [...OPEN(OK2), '--yes']);
  ok(ok2.code === 0 && /OPEN for 2026-12-a/.test(ok2.out) && presetsOf(OK2).podUpdate === undefined, 'RED: with R2\'s old key the open says the target SET while the key the pods read holds none — the stand-in, its names from the chart, sees what an echo of the module could not (the law above bites)', ok2.out.split('\n').slice(-2));
  ok(/^ {2}the ceiling: NONE \(as given\) — every press goes at once/m.test(p.out) && /^ {2}the end: NONE \(as given\) — the service acts until you close it/m.test(p.out) && rec.rate === undefined && rec.actUntil === undefined && /^ {2}read back from the record: the ceiling none · the end none — as the plan said$/m.test(r.out), 'the ceiling and the end given as none: both SAID in the plan, neither in the record — and r7935 (2): said again AS THEY STAND in the record read back');
  const CE = openWorld({ 'u-ada': STAGED('ada') }), ce = cmd(CE, 'open.mjs', [...OPEN(CE), '--ceiling', '5/5', '--end-days', '7', '--yes']), crec = JSON.parse(stateOf(CE).standing.configmaps['rollout-system/release-record']['record.json']);
  ok(ce.code === 0 && /^ {2}the ceiling: at most 5 release\(s\) in 5 minute\(s\)/m.test(ce.out) && /^ {2}the end: 2027-01-07T00:00:00Z \(the deadline \+ 7 day\(s\)\)/m.test(ce.out) && JSON.stringify(crec.rate) === '{"n":5,"minutes":5}' && crec.actUntil === Date.parse('2027-01-07T00:00:00Z'), 'the ceiling and the end (the owner\'s decisions 3 and 6): printed in the plan and written into the record the service reads', ce.out.split('\n').filter((l) => /ceiling|the end/.test(l)));
  const cb = cmd(CE, 'open.mjs', [...OPEN(CE), '--ceiling', '5', '--yes']);
  ok(cb.code === 1 && /REFUSED --ceiling: <releases>\/<minutes>/.test(cb.out) && /NOTHING WRITTEN/.test(cb.out), 'a ceiling of no form is refused in the plan: nothing written', cb.out.split('\n').filter((l) => /REFUSED|NOTHING/.test(l)));
  ok(/^ {2}read back from the record: the ceiling 5\/5 · the end 2027-01-07T00:00:00Z — as the plan said$/m.test(ce.out), 'r7935 (2): the open says the ceiling and the end AS THEY STAND in the record, read back after its apply', ce.out.split('\n').filter((l) => /read back from the record/.test(l)));
  const CD = openWorld({ 'u-ada': STAGED('ada') }, {}, ['src/fleet-open-plan.js', ', ...(rate ? { rate } : {}), ...(actUntil ? { actUntil } : {}) }, { serviceNs, account: ACCOUNT });', ' }, { serviceNs, account: ACCOUNT });']), cd = cmd(CD, 'open.mjs', ['--id', T_ID, '--target-file', path.join(CD.w, 'target.json'), '--ceiling', '5/5', '--end-days', '7', '--yes']);
  ok(/^ {2}read back from the record: the ceiling none · the end none — NOT AS THE PLAN SAID \(the ceiling 5\/5 · the end 2027-01-07T00:00:00Z\)$/m.test(cd.out), 'RED shown: a copy that writes the record WITHOUT the ceiling and the end is told by the read back, never by the plan (the law of the read back bites)', cd.out.split('\n').filter((l) => /read back from the record/.test(l)));
  // r7935 (4): A FORGOTTEN FLAG NEVER OPENS WITHOUT LIMITS — refused before anything is read; (5) an empty end is refused, never nought
  const FG = openWorld({ 'u-ada': STAGED('ada') }), fg = cmd(FG, 'open.mjs', ['--id', T_ID, '--target-file', path.join(FG.w, 'target.json'), '--yes']), fgActs = acts(FG).length, fe = cmd(FG, 'open.mjs', ['--id', T_ID, '--target-file', path.join(FG.w, 'target.json'), '--ceiling', '5/5', '--end-days', '', '--yes']);
  ok(fg.code === 2 && /^--ceiling and --end-days: an open never starts without its limits — give each its numbers or the word none \(the first update: --ceiling 5\/5 --end-days 7\)$/m.test(fg.out) && fe.code === 1 && /REFUSED --end-days: whole days after the deadline, 0 to 60 \(or none\)/.test(fe.out) && fgActs === 0 && kubeWrites(acts(FG)).length === 0, 'r7935: an open without its ceiling and its end is refused before anything is read; an empty end is refused in the plan — nothing written', { fg: fg.out.split('\n')[0], fe: fe.out.split('\n').filter((l) => /REFUSED/.test(l)) });
  const FM = openWorld({ 'u-ada': STAGED('ada') }, {}, [['deploy/fleet-release/open.mjs', "  if (o.ceiling === undefined || o.endDays === undefined) throw new Error('--ceiling and --end-days: an open never starts without its limits — give each its numbers or the word none (the first update: --ceiling 5/5 --end-days 7)');\n", ''], ['src/fleet-open-plan.js', "  if (ceiling === undefined) return bad('--ceiling: give <releases>/<minutes>, or none — an open never starts without its limits');\n  if (endDays === undefined) return bad('--end-days: give whole days after the deadline, or none — an open never starts without its limits');\n", "  if (ceiling === undefined) ceiling = 'none';\n  if (endDays === undefined) endDays = 'none';\n"]]);
  const fm = cmd(FM, 'open.mjs', ['--id', T_ID, '--target-file', path.join(FM.w, 'target.json'), '--yes']);
  ok(fm.code === 0 && kubeWrites(acts(FM)).length > 0, 'RED: without the rule a forgotten flag OPENS with no ceiling and no end (the law above bites)', fm.out.split('\n').slice(-2));
  // B-079b step two, unit 1 (主开发 r15049): WHO ELSE HOLDS THE RIGHTS in the open's plan — it informs; the plan of an unchanged cluster
  // digests the same whatever order its lists come in; a list not read is said by its name and the second word is given on that
  const HOLD = [{ metadata: { name: 'made-up-admins' }, roleRef: { kind: 'ClusterRole', name: 'cluster-admin' }, subjects: [{ kind: 'Group', name: 'made-up-admins' }] }, { metadata: { name: 'made-up-second' }, roleRef: { kind: 'ClusterRole', name: 'cluster-admin' }, subjects: [{ kind: 'User', name: 'made-up-second' }] }];
  const digest = (r) => (/^the plan's digest: ([0-9a-f]{16}) /m.exec(r.out) || [])[1], HP = openWorld({ 'u-ada': STAGED('ada') }, { rbac: { clusterrolebindings: HOLD }, rbacTurns: {} });
  const h1 = cmd(HP, 'open.mjs', OPEN(HP)), h2 = cmd(HP, 'open.mjs', OPEN(HP)), h3 = cmd(HP, 'open.mjs', [...OPEN(HP), '--yes', '--plan-sha', digest(h1) || 'none']);
  scene('the open\'s plan with who else holds the rights', h1);
  ok(h1.code === 0 && /^ {2}who else holds the rights this road rests on.*: 2 holder\(s\)$/m.test(h1.out) && /^ {4}Group made-up-admins: every one of them, A to E$/m.test(h1.out) && /^ {4}counted apart, the platform's own, each bound by its own role: Group system:masters \(ABCDE\), ServiceAccount kube-system\/job-controller \(BE\), User system:kube-controller-manager \(B\)$/m.test(h1.out) && digest(h1) && digest(h1) === digest(h2) && h3.code === 0 && /OPEN for 2026-12-a/.test(h3.out), 'the plan names who else holds the rights, the platform\'s own apart; the lists turned round between two reads, the digest stays, and the second word runs that plan', { d1: digest(h1), d2: digest(h2), end: h3.out.trimEnd().split('\n').slice(-1) });
  const HX = openWorld({ 'u-ada': STAGED('ada') }, { rbac: { clusterrolebindings: HOLD }, rbacTurns: {} }, ['src/fleet-open-plan.js', 'holders: inOrder(holders)', 'holders']);
  const x1 = cmd(HX, 'open.mjs', OPEN(HX)), x2 = cmd(HX, 'open.mjs', OPEN(HX));
  ok(digest(x1) && digest(x2) && digest(x1) !== digest(x2), 'RED: the holders printed in the cluster\'s own order change the digest of an unchanged cluster (the law above bites)', { d1: digest(x1), d2: digest(x2) });
  const dotActs = acts(HP).length, dot = cmd(HP, 'open.mjs', [...OPEN(HP), '--namespace', 'fleet.users']);
  ok(dot.code === 2 && /^fleet\.users: not a name$/m.test(dot.out) && cmd(HP, 'open.mjs', [...OPEN(HP), '--service-namespace', 'a.b']).code === 2 && acts(HP).length === dotActs, 'a namespace holds no dot: such a word is refused before anything is read (the holders\' read takes no other form)', dot.out.split('\n')[0]);
  const HN = openWorld({ 'u-ada': STAGED('ada') }, { forbid: ['clusterrolebindings.rbac.authorization.k8s.io'] }), hn = cmd(HN, 'open.mjs', [...OPEN(HN), '--yes']);
  ok(hn.code === 0 && /^ {4}NOT READ: the cluster role bindings \(refused\) — the true number is not known/m.test(hn.out) && !/REFUSED/.test(hn.out) && /OPEN for 2026-12-a/.test(hn.out) && !hn.out.includes('made-up-owner'), 'a list the cluster refuses stands in the plan as NOT READ, by its name and never in the server\'s words (they name the person); it informs, so the open goes on', hn.out.split('\n').filter((l) => /NOT READ|OPEN for/.test(l)));
  // r7873: THE WINDOW in the status — a held release said apart by what its pod is told
  const isoAt = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z'), PUB = WIRE.publicOfSeed(seed(), crypto);
  const winWorld = (deadline, endMs) => {
    const W2 = openWorld({ 'u-ada': STAGED('ada') }), st = stateOf(W2);
    st.standing.secrets[`fleet-users/${TREE.presetsSecret}`].data[TREE.fleetKey] = Buffer.from(JSON.stringify({ relayUrl: 'https://relay.made-up.example/', podUpdate: { id: T_ID, reason: { en: 'a made-up update' }, deadline, paused: false } })).toString('base64');
    if (endMs !== undefined) st.standing.configmaps['rollout-system/release-record'] = OP.recordObjects({ id: T_ID, ns: 'fleet-users', rows: [{ who: 'ada', deployment: `${TREE.prefix}ada`, pub: PUB }], serviceNs: 'rollout-system', actUntil: endMs }).record.data;
    fs.writeFileSync(path.join(W2.fake, 'state.json'), JSON.stringify(st)); return W2;
  };
  const PAST = Math.floor(Date.now() / 1000) * 1000 - 9 * 86400000;   // to the second, as the target's deadline is: the end is that deadline and its days
  const ended = winWorld(isoAt(PAST), PAST + 7 * 86400000), en = cmd(ended, 'status.mjs', ['--id', T_ID]);
  scene('the status: overdue, the window ended', en);
  const inWin = cmd(winWorld(isoAt(Date.now() - 2 * 86400000), Date.now() + 5 * 86400000), 'status.mjs', ['--id', T_ID]), before = cmd(winWorld(isoAt(Date.now() + 3 * 86400000)), 'status.mjs', ['--id', T_ID]), shut = cmd(openWorld({ 'u-ada': STAGED('ada') }), 'status.mjs', ['--id', T_ID]);
  ok(/^ {2}u-ada: overdue, never quiet — the window has ended: your hand \(hand\.mjs --release\)$/m.test(en.out) && /^THE WINDOW: the deadline \S+Z — from it a quiet pod updates by itself through the same release, a pod never quiet is never forced · the end \S+Z — the service releases nothing after it, the quiet road included; the rest is your hand$/m.test(en.out) && /^ {2}u-ada: overdue, never quiet \(past the deadline/m.test(inWin.out) && /^ {2}u-ada: staged and held$/m.test(before.out) && /· the end none set/.test(before.out) && /^ {2}u-ada: staged and held — not asked \(no target open\)$/m.test(shut.out) && /^THE WINDOW: no target open — no pod is asked$/m.test(shut.out), 'r7873: the status says the window by its dates, and a held release apart by what its pod is told — «not asked», «staged and held», «overdue, never quiet», and past the end the owner\'s hand', [en, inWin, before, shut].map((r) => r.out.split('\n').filter((l) => /u-ada|WINDOW/.test(l))));
  const NW2 = winWorld(isoAt(Date.now() - 9 * 86400000), Date.now() - 2 * 86400000);
  fs.copyFileSync(path.join(ROOT, 'deploy/fleet-release/status.mjs'), path.join(NW2.tree, 'deploy/fleet-release/status.mjs'));
  { const p2 = path.join(NW2.tree, 'deploy/fleet-release/status.mjs'), t2 = fs.readFileSync(p2, 'utf8'), from = '  const s = M.windowWord(M.statusOf(f, o.id, { unread: P.unreadOf, revision: P.revisionWords }), { now, ...win });'; if (t2.split(from).length !== 2) throw new Error('the window red\'s anchor is not in status.mjs once'); fs.writeFileSync(p2, t2.replace(from, '  const s = M.statusOf(f, o.id, { unread: P.unreadOf, revision: P.revisionWords });')); }
  ok(/^ {2}u-ada: staged and held$/m.test(cmd(NW2, 'status.mjs', ['--id', T_ID]).out), 'RED: a status without the window says «staged and held» of a pod past the deadline AND the end (the law above bites)');
  // 主开发 r15290: WHAT WAS NOT READ ENDS THE STATUS 1, by its name — a release, its pods, the window, its end, a presence. A release of another chart
  // (its values answered and name no user) is no read that failed. RED: each source left out ends 0 on what nobody read
  const FOREIGN = (values = null) => ({ status: 'deployed', revision: 1, values }), RELEASING = STAGED('ada'); RELEASING.deployment.spec.paused = false; RELEASING.deployment.status.updatedReplicas = 0;
  const statusAt = (rels, extra = {}, mutate = null, target = false) => { const W2 = openWorld(rels, extra, mutate); if (target) { const st = stateOf(W2); st.standing.secrets[`fleet-users/${TREE.presetsSecret}`].data[TREE.fleetKey] = b64({ podUpdate: { ...TARGET } }); fs.writeFileSync(path.join(W2.fake, 'state.json'), JSON.stringify(st)); } const r = cmd(W2, 'status.mjs', ['--id', T_ID]); return { code: r.code, not: (/^NOT READ: (.*) — run it again/m.exec(r.out) || [])[1] || '', out: r.out }; };
  const ONE = { 'u-ada': STAGED('ada') }, STATUS = 'deploy/fleet-release/status.mjs', noPresets = { standing: { ...STANDING().standing, secrets: {} }, forbid: ['secret'] };
  const DARK = [['a release\'s Deployment', 'u-ada', [ONE, { lateDeployment: 'ada' }], [STATUS, 'if (s.unread || pods === null) dark.push', 'if (pods === null) dark.push']], ['its pods', 'u-ada', [{ 'u-ada': RELEASING }, { failPods: ['ada'] }], [STATUS, 'if (s.unread || pods === null) dark.push', 'if (s.unread) dark.push']],
    ['the window', 'the window', [ONE, noPresets], [STATUS, "if (win.open === null || win.end === undefined) dark.push", 'if (win.end === undefined) dark.push']], ['the window\'s end', 'the window\'s end, the record, the service\'s code', [ONE, { forbid: ['configmap'] }, null, true], [STATUS, "if (win.open === null || win.end === undefined) dark.push", 'if (win.open === null) dark.push']],
    ['three presences', 'the record, the fence\'s policy, the access rule', [ONE, { unanswered: [`get configmap/${OP.RECORD_MAP}`, 'get validatingadmissionpolicy', 'get role'] }], [STATUS, 'if (is === null) dark.push(name);', '']], ['the four others', 'the service\'s code, the fence\'s binding, the access rule\'s binding, the service', [ONE, { unanswered: [`get configmap/${OP.CODE_MAP}`, 'get validatingadmissionpolicybinding', 'get rolebinding', `get deployment/${TREE.service}`] }], [STATUS, 'if (is === null) dark.push(name);', '']],
    ['a release whose newest revision is not at its end', 'u-ada', [{ 'u-ada': { ...STAGED('ada'), status: 'pending-upgrade' } }, { failValues: 'u-ada' }], ['src/fleet-manifest.js', '...(!told && unread(f).length ? { unread: true } : {})', '']], ['the exit itself', 'the access rule', [ONE, { forbid: ['role'] }], [STATUS, ' process.exitCode = 1; }', ' }']]];
  const darkAt = DARK.map(([name, want, [rels, extra, , target], cut]) => { const at = (mutate) => statusAt(JSON.parse(JSON.stringify(rels)), extra, mutate, target), t = at(null), x = at(cut); return { name, tree: `${t.code} ${t.not}`, want: `1 ${want}`, red: x.code }; });
  const ALIENS = { 'other-chart': FOREIGN(), 'other-two': FOREIGN({ image: { tag: '1' } }), 'other-map': FOREIGN({ user: { name: 'made-up' } }) }, well = statusAt({ ...JSON.parse(JSON.stringify(ONE)), ...ALIENS }), wellx = statusAt({ ...JSON.parse(JSON.stringify(ONE)), ...ALIENS }, {}, ['deploy/fleet-release/facts.mjs', "typeof values.user === 'object')", 'values.user === null)']);
  ok(darkAt.every((x) => x.tree === x.want && x.red === 0), `the status ends 1 and names what it did not read (${DARK.map(([x]) => x).join(' · ')}); RED: a copy without each of them ends 0 there (the law above bites)`, darkAt);
  ok(well.code === 0 && well.not === '' && Object.keys(ALIENS).every((x) => well.out.includes(`\n  ${x}: not a workspace of this chart (its stored values name no user)\n`)) && wellx.code === 1 && wellx.not === 'other-map', 'a release of another chart, with no values, with none that names a user or with a map under that key, is named as that; it was read, and ends nothing 1; RED: a copy that takes the map for a name nobody read ends every status 1 (the law above bites)', { tree: well.out, red: wellx.not });
  // r7760 (1c): THE OPEN TAKES THE FILE THE STAGE WROTE (§1's), as written — nobody wrote it by hand
  const OS = openWorld({ 'u-ada': STAGED('ada'), 'u-bo': STAGED('bo') }), stf = path.join(A.w, 'target-2026-12-a.json'), os = cmd(OS, 'open.mjs', ['--id', T_ID, '--target-file', stf, '--ceiling', 'none', '--end-days', 'none', '--yes']);
  ok(os.code === 0 && /OPEN for 2026-12-a/.test(os.out) && JSON.stringify(presetsOf(OS).podUpdate) === JSON.stringify(JSON.parse(fs.readFileSync(stf, 'utf8'))), 'r7760 (1c): the open takes the target file the STAGE wrote and sets it as written', os.out.split('\n').slice(-2));
  // a FAILED PROOF: the fence skips (P2 admitted) — the rule and its binding taken back by exact name, the service at 0, no target
  const FP = openWorld({ 'u-ada': STAGED('ada'), 'u-bo': STAGED('bo') }, { policyOff: true });
  const f = cmd(FP, 'open.mjs', [...OPEN(FP), '--yes']);
  scene('a failed proof', f);
  const fs2 = stateOf(FP);
  ok(f.code === 1 && /A PROOF FAILED: P2 expected «policy», got «admitted»/.test(f.out) && /took back rolebinding fleet-release/.test(f.out) && /took back role fleet-release/.test(f.out) && Object.keys(fs2.standing.roles).length === 0 && Object.keys(fs2.standing.bindings).length === 0 && fs2.standing.service.replicas === 0 && presetsOf(FP).podUpdate === undefined && /released by hand/.test(f.out), 'a failed proof: the access rule and its binding taken back BY EXACT NAME, the service stays at 0, the target NOT set, the staged releases said released by hand', f.out);
  // the IMPERSONATION ITSELF refused: nothing proved, nothing more asked (r7254 (7))
  const IM = openWorld({ 'u-ada': STAGED('ada') }, { refuseImpersonate: true });
  const im = cmd(IM, 'open.mjs', [...OPEN(IM), '--yes']);
  ok(im.code === 1 && /THE PROOFS COULD NOT BE ASKED AS THE SERVICE: your rights may not impersonate system:serviceaccount:rollout-system:releaser — nothing is proved/.test(im.out) && acts(IM).filter((a) => a.argv.includes('--dry-run=server')).length === 0 && Object.keys(stateOf(IM).standing.roles).length === 0 && stateOf(IM).standing.service.replicas === 0, 'an owner who may not impersonate the service: said as THAT, no dry run asked after it, nothing proved — the rule taken back, the service at 0', im.out);
  const IR = openWorld({ 'u-ada': STAGED('ada') }, { refuseImpersonate: true }, ['deploy/fleet-release/open.mjs', "    if (kind === 'impersonation') break;\n", '']);
  cmd(IR, 'open.mjs', [...OPEN(IR), '--yes']);
  ok(acts(IR).filter((a) => a.argv.includes('--dry-run=server')).length === 6, 'RED: a copy that asks on after the impersonation refusal sends every dry run (the leg above bites)');
  const XR = openWorld({ 'u-ada': STAGED('ada') }, { extraRule: true });
  const xr = cmd(XR, 'open.mjs', [...OPEN(XR), '--yes']);
  ok(xr.code === 1 && /P6 expected «one rule», got «more than one rule \(secrets/.test(xr.out) && stateOf(XR).standing.service.replicas === 0, 'a SURPLUS right of the service (P6 lists more than the one rule): failed, taken back', xr.out);
  const NF = openWorld({ 'u-ada': STAGED('ada') }, { standing: { ...STANDING().standing, policy: false } }), nf = cmd(NF, 'open.mjs', [...OPEN(NF), '--yes']);
  const UP = openWorld({ 'u-ada': STAGED('ada') }, { standing: { ...STANDING().standing, service: { replicas: 1 } } }), up = cmd(UP, 'open.mjs', [...OPEN(UP), '--yes']);
  const ZR = openWorld({ 'u-ada': REL('ada') }), zr = cmd(ZR, 'open.mjs', [...OPEN(ZR), '--yes']);
  ok(/REFUSED the fence is absent/.test(nf.out) && /REFUSED the service is not at zero/.test(up.out) && /REFUSED zero releases staged and held/.test(zr.out) && [NF, UP, ZR].every((x) => kubeWrites(acts(x)).length === 0), 'the fence absent, the service running, zero releases staged: each REFUSED by name before any write', { nf: nf.out.split('\n').filter((l) => /REFUSED/.test(l)), up: up.out.split('\n').filter((l) => /REFUSED/.test(l)), zr: zr.out.split('\n').filter((l) => /REFUSED/.test(l)) });
  const BP = openWorld({ 'u-ada': STAGED('ada') }, { bumpPresets: true }), bp = cmd(BP, 'open.mjs', [...OPEN(BP), '--yes']);
  ok(bp.code === 1 && /STOPPED at the target — the presets Secret changed since it was read: run close\.mjs, then the open again/.test(bp.out) && presetsOf(BP).podUpdate === undefined, 'the presets changed since the read: the target is NOT written over them (the resourceVersion kept), said with the next step (close, then the open again — r7627 (4))', bp.out);
  // r7627 (3): an ABSENT presets Secret refuses UP FRONT — nothing written
  const AP = openWorld({ 'u-ada': STAGED('ada') }, { standing: { ...STANDING().standing, secrets: {} } }), ap = cmd(AP, 'open.mjs', [...OPEN(AP), '--yes']);
  ok(ap.code === 1 && /REFUSED the presets Secret vibespace-cluster-presets is ABSENT in fleet-users: the target has nowhere to go/.test(ap.out) && kubeWrites(acts(AP)).length === 0, 'r7627 (3): an ABSENT presets Secret refuses before anything is written (no record, no rule, no proof, no service)', ap.out.split('\n').filter((l) => /REFUSED|NOTHING/.test(l)));
  // 主开发 r15308 (3): …and one that was NOT READ refuses as that, never as an absent one: by the plan's own read of the target, and by the read of its name
  const unreadPresets = (ask, mutate = null) => { const W4 = openWorld({ 'u-ada': STAGED('ada') }, { unanswered: ask }, mutate), r = cmd(W4, 'open.mjs', [...OPEN(W4), '--yes']); return { code: r.code, says: r.out.split('\n').filter((l) => /^ {2}REFUSED /.test(l)).join(), wrote: kubeWrites(acts(W4)).length }; };
  const up1 = unreadPresets('get secret'), up2 = unreadPresets('get secret -o name'), upx = unreadPresets('get secret -o name', ['deploy/fleet-release/open.mjs', '    if (!pr.ok) refused.push(', '    if (O.notFound(pr, o.presetsName)) refused.push(']);
  ok(up1.code === 1 && up1.wrote === 0 && up1.says === '  REFUSED the presets Secret vibespace-cluster-presets could not be read (its target is set LAST)' && up2.code === 1 && up2.wrote === 0 && up2.says === '  REFUSED the presets Secret vibespace-cluster-presets is not read in fleet-users: run it again, with rights that may read it (its target is set LAST)', 'a presets Secret nobody could read refuses the open before anything is written, as «not read»', { up1, up2 });
  ok(upx.says === '' && upx.wrote > 0, 'RED: a copy that refuses an absent Secret alone writes the record, the rule and more on a read nobody answered (the law above bites)', upx);
  // r7627 (1) and (7): a take-back that FAILS — the last line read back, never «taken back»
  const TB = openWorld({ 'u-ada': STAGED('ada') }, { policyOff: true, failDelete: 'role' }), tb = cmd(TB, 'open.mjs', [...OPEN(TB), '--yes']);
  ok(tb.code === 1 && /STOPPED: the access rule STILL STANDS, its binding gone \(read back\) — NOT taken back: close\.mjs takes them away by name/.test(tb.out) && !/taken back \(read back: both gone\)/.test(tb.out), 'r7627 (1): a take-back whose delete fails ends with the TRUE last line, read back — the rule still stands, close.mjs named', tb.out.split('\n').filter((l) => /STOPPED|took back|NOT taken/.test(l)));
  const TR = openWorld({ 'u-ada': STAGED('ada') }, { policyOff: true, failDelete: 'role' }, ['deploy/fleet-release/open.mjs', '    if (back.role === false && back.binding === false) F.finish(', '    if (true) F.finish(']);
  ok(/taken back \(read back: both gone\)/.test(cmd(TR, 'open.mjs', [...OPEN(TR), '--yes']).out), 'RED: a copy that says «taken back» whatever the read says claims a removal that did not happen (the leg above bites)');
  // r7627 (7): the stand-in's stuck service and half-failed apply each get their leg
  const SS = openWorld({ 'u-ada': STAGED('ada') }, { serviceStuck: true }), ss = cmd(SS, 'open.mjs', [...OPEN(SS), '--service-wait-minutes', '0.05', '--yes']);
  ok(ss.code === 1 && /STOPPED: the service did not come up in 0\.05 min — the target is NOT set/.test(ss.out) && presetsOf(SS).podUpdate === undefined, 'a service that does not come up STOPS the open at its deadline — the target NOT set', ss.out.split('\n').filter((l) => /STOPPED/.test(l)));
  const HF = openWorld({ 'u-ada': STAGED('ada') }, { failApply: 'Role' }), hf = cmd(HF, 'open.mjs', [...OPEN(HF), '--yes']);
  ok(hf.code === 1 && /STOPPED at «apply the access rule and its binding».*nothing after it was run \(the access rule may stand half-applied: close\.mjs takes it away by name\)/.test(hf.out) && !acts(HF).some((a) => a.argv[0] === 'scale' || a.argv.includes('--dry-run=server')) && presetsOf(HF).podUpdate === undefined, 'an apply that fails half-way STOPS there: no proof, no scale, no target — the half-applied rule named for close.mjs', hf.out.split('\n').filter((l) => /STOPPED/.test(l)));

  console.log('§9 the close');
  const bc0 = acts(OW).length, c0 = cmd(OW, 'close.mjs', ['--clear']);
  ok(c0.code === 0 && /NOTHING WRITTEN: add --yes/.test(c0.out) && kubeWrites(acts(OW).slice(bc0)).length === 0, 'r7627 (7): the close WITHOUT the second word writes nothing', c0.out.split('\n').slice(0, 6));
  const c1 = cmd(OW, 'close.mjs', ['--clear', '--yes']);
  scene('the close (after the clean open)', c1);
  const cs = stateOf(OW);
  ok(c1.code === 0 && /CLOSED: the service at zero, the access rule and its binding gone, the target removed/.test(c1.out) && cs.standing.service.replicas === 0 && Object.keys(cs.standing.roles).length === 0 && Object.keys(cs.standing.bindings).length === 0 && presetsOf(OW).podUpdate === undefined && presetsOf(OW).relayUrl === 'https://relay.made-up.example/', 'the close: the service at zero, the binding and the rule deleted by exact name, the target\'s one field removed (the rest kept)', c1.out);
  const c2 = cmd(OW, 'close.mjs', ['--clear', '--yes']);
  ok(c2.code === 0 && /rolebinding fleet-release: not found — a pass/.test(c2.out) && /role fleet-release: not found — a pass/.test(c2.out) && /the target: none stood — a pass/.test(c2.out), 'a second close: each «not found» a pass, said', c2.out);
  // a close run from a shell that lacks the client's sign-in helper: every call ends «… not found in $PATH» before it reaches the cluster
  const CLOSEF = 'deploy/fleet-release/close.mjs';
  const lostClose = (mutate) => { const W2 = openWorld({ 'u-ada': STAGED('ada') }, {}, mutate); cmd(W2, 'open.mjs', [...OPEN(W2), '--yes']); const st = stateOf(W2); st.beforeServer = true; fs.writeFileSync(path.join(W2.fake, 'state.json'), JSON.stringify(st)); const r = cmd(W2, 'close.mjs', ['--yes']), at = stateOf(W2).standing; return { code: r.code, out: r.out, open: at.service.replicas === 1 && Object.keys(at.roles).length === 1 && Object.keys(at.bindings).length === 1 }; };
  const lc = lostClose(null), lcx = lostClose(['src/fleet-open-plan.js', 'absentIn(r.stderr).includes(name)', '/not ?found/i.test(r.stderr)']);
  ok(lc.open && lc.code === 1 && /STOPPED at the service's scale/.test(lc.out) && !/not found — a pass|CLOSED|NOTHING STOOD/.test(lc.out), 'a close whose client never reached the cluster STOPS at its first act: nothing is said closed', lc.out);
  ok(lcx.open && lcx.code === 1 && /NOTHING STOOD: no service stood in rollout-system, no access rule and no binding stood in fleet-users/.test(lcx.out), 'RED: judged by the loose word, that close says that nothing stood while the service runs and holds its right (the leg above bites)', lcx.out);
  // a service that does not stand: the client says «no objects passed to scale», never «(NotFound)» — the close READS whether it stands
  const noService = (mutate, more = {}) => { const W3 = openWorld({ 'u-ada': STAGED('ada') }, {}, mutate); cmd(W3, 'open.mjs', [...OPEN(W3), '--yes']); const st = stateOf(W3); st.standing.service = null; Object.assign(st, more.state || {}); if (more.standing) more.standing(st.standing); fs.writeFileSync(path.join(W3.fake, 'state.json'), JSON.stringify(st)); const r = cmd(W3, 'close.mjs', ['--clear', '--yes', ...(more.args || [])]), at = stateOf(W3).standing; const all = acts(W3), sAt = all.findLastIndex((a) => a.argv[0] === 'scale'); return { code: r.code, out: r.out, rights: Object.keys(at.roles).length + Object.keys(at.bindings).length, target: !!at.secrets[`fleet-users/${TREE.presetsSecret}`] && presetsOf(W3).podUpdate !== undefined, next: all.slice(sAt + 1, sAt + 3).map((a) => `${a.prog} ${a.argv.slice(0, 3).join(' ')}`) }; };
  const ns0 = noService(null), nsx = noService(['deploy/fleet-release/close.mjs', 'if (!sc.ok && readService(run, o.serviceNs).service !== false)', 'if (!sc.ok && !O.notFound(sc, O.SERVICE))']);
  ok(ns0.code === 0 && /the service not found — a pass/.test(ns0.out) && ns0.rights === 0 && !ns0.target && /CLOSED: no service stood in rollout-system, the access rule and its binding gone, the target removed/.test(ns0.out), 'a close where the service does not stand takes the access rule, its binding and the target away, and says that no service stood', ns0.out);
  ok(nsx.code === 1 && nsx.rights === 2 && nsx.target && /STOPPED at the service's scale/.test(nsx.out), 'RED: a close that judges the scale by its words stops there, and the right and the target stay (the law above bites)', nsx.out);
  // …a scale REFUSED while the service stands is no pass
  const REFUSED_SCALE = { state: { failScale: true }, standing: (sd) => { sd.service = { replicas: 1 }; } }, sr0 = noService(null, REFUSED_SCALE), srx = noService(['deploy/fleet-release/close.mjs', 'if (!sc.ok && readService(run, o.serviceNs).service !== false)', 'if (false)'], REFUSED_SCALE);
  ok(sr0.code === 1 && sr0.rights === 2 && sr0.target && /STOPPED at the service's scale/.test(sr0.out) && srx.code === 0 && /the service not found — a pass/.test(srx.out), 'a scale the cluster refuses while the service stands STOPS the close; RED: a copy that takes any failed scale for an absent service goes on and says it was not found', { out: sr0.out.split('\n').filter((l) => /STOPPED|service/.test(l)), red: srx.out.split('\n').filter((l) => /STOPPED|service/.test(l)) });
  // 主开发 r15290: after a failed scale the service's OWN Deployment is read, and nothing beside it: the close goes on, or stops, right after that one read
  const srw = noService([[CLOSEF, 'import { P, O, A, readService, targetPresence }', 'import { P, O, A, readStanding, targetPresence }'], [CLOSEF, 'readService(run, o.serviceNs).service !== false', 'readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs }).service !== false'], [CLOSEF, 'const s = readService(run, o.serviceNs);', 'const s = readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs });']], REFUSED_SCALE), OWNREAD = 'kubectl get deployment releaser';
  ok(ns0.next[0] === OWNREAD && ns0.next[1] === 'kubectl delete rolebinding fleet-release' && sr0.next[0] === OWNREAD && /^helm list/.test(sr0.next[1]) && srw.code === 1 && srw.next[0] === OWNREAD && /^kubectl get configmap/.test(srw.next[1]), 'after a scale that failed the close reads the service\'s own Deployment alone; RED: a copy that reads all that stands asks for six objects more, none of which decides', { absent: ns0.next, refused: sr0.next, red: srw.next });
  // --clear where the presets Secret does not stand: there is no target to remove, and the close ends
  const np = noService(null, { standing: (sd) => { sd.secrets = {}; } }), npx = noService(['deploy/fleet-release/close.mjs', "none = O.notFound(sr, o.presetsName);", 'none = false;'], { standing: (sd) => { sd.secrets = {}; } });
  ok(np.code === 0 && np.rights === 0 && /the target: none stood \(no presets Secret vibespace-cluster-presets in fleet-users\) — a pass/.test(np.out) && /CLOSED: no service stood in rollout-system, the access rule and its binding gone, no presets Secret vibespace-cluster-presets stood in fleet-users — check: is rollout-system the service's namespace\? is vibespace-cluster-presets the presets Secret\?$/m.test(np.out) && npx.code === 1 && /STOPPED before the target: the presets Secret was not read/.test(npx.out), 'a close with --clear where the presets Secret does not stand says that no target stood and ends; RED: a copy that takes it for one not read stops there at every run', { np: np.out.split('\n').slice(-6), red: npx.out.split('\n').slice(-6) });
  // ONE namespace mistyped. The binding of the access rule names the service's own: a close given another one refuses before it takes anything away
  const mistyped = (mutate, args, before = null) => { const W4 = openWorld({ 'u-ada': STAGED('ada') }, {}, mutate); cmd(W4, 'open.mjs', [...OPEN(W4), '--yes']); if (before) { const s0 = stateOf(W4); before(s0); fs.writeFileSync(path.join(W4.fake, 'state.json'), JSON.stringify(s0)); } const from = acts(W4).length, r = cmd(W4, 'close.mjs', ['--clear', '--yes', ...args]), at = stateOf(W4).standing; return { code: r.code, out: r.out, up: at.service.replicas, wrote: kubeWrites(acts(W4).slice(from)).length, rights: Object.keys(at.roles).length + Object.keys(at.bindings).length, last: r.out.split('\n').find((l) => /^(CLOSED|NOTHING STOOD|NOTHING WRITTEN)/.test(l)) || '' }; };
  const MADE_UP = ['--service-namespace', 'made-up-system'], GO_ON = ['deploy/fleet-release/close.mjs', "  if (elsewhere) F.finish(1, 'NOTHING WRITTEN: the plan above has a refusal');\n", ''];
  const el = mistyped(null, MADE_UP), elx = mistyped(GO_ON, MADE_UP);
  ok(el.code === 1 && el.wrote === 0 && el.up === 1 && el.rights === 2 && el.last === 'NOTHING WRITTEN: the plan above has a refusal' && /^ {2}REFUSED the access rule in fleet-users is bound to the service in rollout-system, not in made-up-system: run the close with --service-namespace rollout-system\. If the service runs in made-up-system all the same, stop it first: kubectl scale deployment releaser -n made-up-system --replicas=0 — and after that close run one more with --service-namespace made-up-system: it takes away the way out an open made there$/m.test(el.out), 'a close given another namespace than the one the access rule is bound to writes nothing, names the right one, says how to stop a service that runs in the one it was given, and what takes away the way out an open left there', { out: el.out.split('\n').filter((l) => /REFUSED|NOTHING|CLOSED/.test(l)) });
  ok(elx.up === 1 && elx.rights === 0 && /^CLOSED: no service stood in made-up-system, the access rule and its binding gone, /.test(elx.last), 'RED: a copy that goes on takes the right away and leaves the service running in its own namespace, under the word CLOSED (the law above bites)', elx.last);
  // …where nothing names it (the binding gone before), the last word names the half it did not find and asks after its name; so with the people's
  const UNBOUND = (s0) => { s0.standing.bindings = {}; }, UNREAD_ = (r) => /^ {2}NOT READ the binding of the access rule in fleet-users, which names the service's namespace: nothing here tells that made-up-system is the right one$/m.test(r.out);
  const bu = mistyped(null, MADE_UP, (s0) => { s0.forbid = ['rolebinding']; });
  ok(bu.code === 0 && UNREAD_(bu) && !UNREAD_(el) && bu.up === 1 && bu.rights === 0 && /— check: is made-up-system the service's namespace\?$/.test(bu.last), 'a binding the close was not let read tells nothing: the plan says so before a word is given, the close goes on, and its last word asks after the namespace', { last: bu.last });
  const hc = mistyped(null, MADE_UP, UNBOUND), hcx = mistyped(['src/fleet-open-plan.js', "${ask.length ? ` — check: ${ask.join(' ')}` : ''}", ''], MADE_UP, UNBOUND), hu = mistyped(null, ['--namespace', 'made-up-users']);
  ok(hc.code === 0 && hc.up === 1 && hc.rights === 0 && hc.last === "CLOSED: no service stood in made-up-system, the access rule gone, no binding stood in fleet-users, the target removed — check: is made-up-system the service's namespace?" && !UNREAD_(hc) && hu.code === 0 && hu.up === 0 && hu.rights === 2 && hu.last === "CLOSED: the service at zero, no access rule and no binding stood in made-up-users, no presets Secret vibespace-cluster-presets stood in made-up-users — check: is made-up-users the namespace of the open? is vibespace-cluster-presets the presets Secret?", 'a close with one namespace mistyped, and no binding to tell it, says which half it did not find and asks after that name: the service runs on, or the right stands', { service: hc.last, users: hu.last });
  ok(hcx.up === 1 && /^CLOSED: no service stood in made-up-system, .*, the target removed$/.test(hcx.last), 'RED: a copy that asks nothing ends on CLOSED while the service runs (the law above bites)', hcx.last);
  // another namespace, or another cluster: nothing is found and nothing is called closed
  const nw = noService(null, { args: ['--namespace', 'made-up-users'] }), nwx = noService([CLOSEF, 'end(O.stood(found) ? 0 : 1, ', 'end(0, '], { args: ['--namespace', 'made-up-users'] });
  ok(nw.code === 1 && nwx.code === 0 && /^NOTHING STOOD: /m.test(nwx.out) && nw.rights === 2 && nw.target && /NOTHING STOOD: no service stood in rollout-system, no access rule and no binding stood in made-up-users, no presets Secret vibespace-cluster-presets stood in made-up-users — is this the cluster, and are these the namespaces, of the open\?/.test(nw.out) && !/CLOSED/.test(nw.out), 'a close that finds nothing says NOTHING STOOD, asks whether this is the cluster of the open, never says CLOSED, and ends 1; RED: a copy that ends every close 0 gives a script that asks for the exit a closed road that stands open', nw.out);

  // 主开发 r15152, step two: THE SERVICE's WAY OUT. The tree's network rules close the service's own calls; the open writes the one rule that
  // leads to the cluster's API, the close takes it away. `callsOut` judges as a cluster that enforces the rules does
  console.log('§9b the service\'s way out to the cluster\'s API');
  {
    const EKEY = `${TREE.serviceNs}/${OP.EGRESS_NAME}`, BYHAND_ = `kubectl delete networkpolicies.networking.k8s.io releaser-egress -n ${TREE.serviceNs}`, TO_API = '192.0.2.1/32 TCP 443 · 192.0.2.9/32 TCP 6443';
    const netsAt = (W2) => stateOf(W2).standing.netpols || {}, others = (W2) => JSON.stringify(Object.fromEntries(Object.entries(netsAt(W2)).filter(([k]) => k !== EKEY))), asTree = (W2) => others(W2) === JSON.stringify(TREE_NETS);
    const edit = (W2, fn) => { const s0 = stateOf(W2); fn(s0); fs.writeFileSync(path.join(W2.fake, 'state.json'), JSON.stringify(s0)); return W2; };
    const wayWorld = (extra = {}, mutate = null, nets = {}) => openWorld({ 'u-ada': STAGED('ada') }, { ...STANDING({ netpols: { ...TREE_NETS, ...nets } }), ...extra }, mutate);
    const openIt = (W2, yes = ['--yes']) => { const from = acts(W2).length, r = cmd(W2, 'open.mjs', [...OPEN(W2), ...yes]), seen = acts(W2).slice(from), at = stateOf(W2).standing; return { code: r.code, out: r.out, seen, wrote: kubeWrites(seen).map((a) => a.argv[0]).join(), up: at.service.replicas, target: presetsOf(W2).podUpdate !== undefined, said: r.out.split('\n').filter((l) => /REFUSED|STOPPED|OPEN for|NOTHING/.test(l)) }; };
    // a world as a finished open leaves it (the open has its own legs): the service up, and the open's rule standing
    const MINE = OPEN_RULE;
    const HAND = { ...MINE, metadata: { name: MINE.metadata.name, namespace: MINE.metadata.namespace } };   // the same rule, made by another hand: no mark
    const leftUp = (state = {}, mutate = null, rule = MINE) => edit(wayWorld(state, mutate, { [EKEY]: rule }), (s0) => { s0.standing.service.replicas = 1; }), shutIt = (W2, args = []) => { const from = acts(W2).length, r = cmd(W2, 'close.mjs', [...args, '--yes']); return { code: r.code, out: r.out, wrote: kubeWrites(acts(W2).slice(from)).map((a) => a.argv.slice(0, 2).join(' ')).join(), up: stateOf(W2).standing.service.replicas, last: r.out.split('\n').find((l) => /^(CLOSED|NOTHING STOOD|STOPPED)/.test(l)) || '' }; };

    // THE PLAN, THE WRITE, WHAT IT OPENS
    const EO = wayWorld(), shut0 = callsOut(EO), ep = openIt(EO, []);
    scene('the open\'s printed plan where a network rule closes the service\'s own calls', ep);
    ok(shut0 === 'nowhere' && ep.code === 0 && ep.wrote === '' && /^ {2}WRITE let the service call the cluster's API: NetworkPolicy releaser-egress in rollout-system \(a new object, made after the proofs; to 192\.0\.2\.1 TCP 443, 192\.0\.2\.9 TCP 6443, and to nothing else\)$/m.test(ep.out) && callsOut(EO) === 'nowhere', 'r15152: the tree\'s rules let the service call nobody; the plan shows the one rule that opens the way to the cluster\'s API, with every address, and nothing is written without the second word', { before: shut0, wrote: ep.wrote, said: ep.said });
    const eo = openIt(EO), RULE_ = netsAt(EO)[EKEY], orderOf = (seen) => ({ lastAsk: seen.map((a, i) => (a.argv.some((x) => x.startsWith('--as=')) ? i : -1)).reduce((m, i) => Math.max(m, i), -1), madeAt: seen.findIndex((a) => a.argv[0] === 'create' && a.argv[1] === '-f'), scaledAt: seen.findIndex((a) => a.argv[0] === 'scale') }), between = ({ lastAsk, madeAt, scaledAt }) => lastAsk >= 0 && lastAsk < madeAt && madeAt < scaledAt;
    scene('an open that opens the service\'s way out', eo);
    ok(eo.code === 0 && eo.wrote === 'apply,apply,create,scale,replace' && between(orderOf(eo.seen)) && !!RULE_ && RULE_.metadata.annotations[OP.OUT_MARK] === T_ID && asTree(EO) && eo.up === 1 && eo.target, 'the open makes it after the last proof and before the service starts, as a new object with the open\'s own mark; the tree\'s rules stand as they stood', { wrote: eo.wrote, ...orderOf(eo.seen), rule: RULE_ && RULE_.metadata });
    const SF = wayWorld({}, ['deploy/fleet-release/open.mjs', "  if (way.act === 'write') {\n", "  run('kubectl', ['scale', 'deployment', O.SERVICE, '-n', o.serviceNs, '--replicas=1'], { act: 'made up' });\n  if (way.act === 'write') {\n"]), sf = openIt(SF);
    ok(sf.code === 0 && callsOut(SF) === TO_API && !between(orderOf(sf.seen)), 'RED: a copy that starts the service first ends on the same state, and the order is seen (the law above bites)', { wrote: sf.wrote, ...orderOf(sf.seen) });
    ok(callsOut(EO) === TO_API, 'after it the service may call the address of the cluster\'s API and what stands behind it, each at its own port, and nothing else', callsOut(EO));
    const ec = shutIt(EO), ec2 = shutIt(EO), WAY_LINE = (how) => new RegExp(`^ {2}the service's way out to the cluster's API \\(a NetworkPolicy of the name an open gives it, whoever made it\\) ${how}$`, 'm');   // the closing block, read again at each command's end
    scene('the close of that open', ec);
    ok(ec.code === 0 && ec.wrote === `scale deployment,delete rolebinding,delete role,delete ${OP.NETPOL}` && ec.up === 0 && !netsAt(EO)[EKEY] && asTree(EO) && callsOut(EO) === 'nowhere' && / NetworkPolicy releaser-egress in rollout-system deleted \(read back: gone\)$/m.test(ec.out) && /^CLOSED: the service at zero, the access rule and its binding gone, the service's way out gone, /.test(ec.last) && WAY_LINE('present').test(eo.out) && WAY_LINE('absent').test(ec.out) && ec2.code === 0 && /the service's way out to the cluster's API: none stood — a pass$/m.test(ec2.out), 'the close takes it away by its exact name, once the service is at zero, and says so; the closing block of each command says whether it stands; the service calls nobody again, and a second close passes', { wrote: ec.wrote, last: ec.last, calls: callsOut(EO) });
    const NW_ = wayWorld({}, ['deploy/fleet-release/open.mjs', "  if (way.act === 'write') {\n", '  if (false) {\n']), nw_ = openIt(NW_);
    ok(nw_.code === 0 && nw_.up === 1 && callsOut(NW_) === 'nowhere', 'RED: an open that does not write it says OPEN, and the service it started calls nobody: a press lifts no hold (the law above bites)', { said: nw_.said, calls: callsOut(NW_) });

    // WHAT STANDS IS READ AGAIN RIGHT BEFORE THE WRITE: the API moved while the plan waited for its word and for the proofs
    const MV = wayWorld({ apiThen: ['192.0.2.19'] }), mv = openIt(MV), MX = wayWorld({ apiThen: ['192.0.2.19'] }, ['deploy/fleet-release/open.mjs', '  if (!O.sameWay(way, still)) F.finish(', '  if (false) F.finish(']), mx = openIt(MX);
    ok(mv.code === 1 && /^STOPPED before the service's way out: it is no longer what the plan showed\. The service stays at 0, the target is not set: close\.mjs takes away /m.test(mv.out) && mv.wrote === 'apply,apply' && !netsAt(MV)[EKEY] && mv.up === 0 && !mv.target, 'r15163 (a): the API\'s address changed since the plan was printed — the open stops before the write, the service stays at zero and the target is not set', { said: mv.said, wrote: mv.wrote });
    ok(mx.code === 0 && mx.up === 1 && callsOut(MX) === TO_API && stateOf(MX).apiEnds.join() === '192.0.2.19', 'RED: a copy that goes by its first reading opens the way to an address where the API no longer stands (the law above bites)', { said: mx.said, calls: callsOut(MX) });

    // …and between the plan the owner read and the run that has its digest
    const between2 = (mutate) => { const W2 = wayWorld({}, mutate), p1 = openIt(W2, []), sha = (/--plan-sha ([0-9a-f]{16})/.exec(p1.out) || [])[1]; edit(W2, (s0) => { s0.apiEnds = ['192.0.2.19']; }); return { sha, r: openIt(W2, ['--yes', '--plan-sha', String(sha)]), calls: callsOut(W2) }; };
    const sg = between2(null), sgx = between2(['src/fleet-open-plan.js', 'to ${way.to}, and to nothing else)`,', 'to what was read, and to nothing else)`,']);
    ok(!!sg.sha && sg.r.code === 1 && sg.r.wrote === '' && /^NOTHING WRITTEN: the plan changed since it was read \(its digest now [0-9a-f]{16}, not [0-9a-f]{16}\) — read it again$/m.test(sg.r.out) && sg.calls === 'nowhere', 'the API moved between the plan the owner read and the run with that plan\'s digest: every address is in the plan, so the digest is another one and nothing is written', { said: sg.r.said });
    ok(!!sgx.sha && sgx.r.code === 0 && /192\.0\.2\.19\/32 TCP 6443/.test(sgx.calls), 'RED: a copy whose plan leaves the addresses out opens the way to one the owner never read (the law above bites)', { said: sgx.r.said, calls: sgx.calls });

    const LATE_ = { lateRead: { 'endpointslices.discovery.k8s.io': 1 } }, LR = wayWorld(LATE_), lr = openIt(LR), LRX = wayWorld(LATE_, ['deploy/fleet-release/open.mjs', "O.wayOutUnread(still) ? 'it could not be read again right before the write' : ", '']), lrx = openIt(LRX);
    ok(lr.code === 1 && lr.wrote === 'apply,apply' && !netsAt(LR)[EKEY] && lr.up === 0 && !lr.target && /^STOPPED before the service's way out: it could not be read again right before the write — it is closed, and where to open it is not clear: /m.test(lr.out), 'the second look unanswered: the open stops before the write and says that it could not be read again, never that something changed', lr.said);
    ok(lrx.code === 1 && /^STOPPED before the service's way out: it is no longer what the plan showed — /m.test(lrx.out), 'RED: a copy that knows no silence says of a server that gave no answer that the way out changed (the law above bites)', lrx.said);

    // MADE BY A CREATE, never merged over an object of that name that came meanwhile
    const RC = wayWorld({ netRace: true }), rc = openIt(RC), RX = wayWorld({ netRace: true }, ['deploy/fleet-release/open.mjs', "['create', '-f', '-', '-o', 'name']", "['apply', '-f', '-', '-o', 'name']"]), rx = openIt(RX), theirs = netsAt(RC)[EKEY];
    ok(rc.code === 1 && /^STOPPED at the service's way out \(NetworkPolicy releaser-egress, read back: other\) — the cluster refused the write: /m.test(rc.out) && /^ {4}what came: Error from server \(AlreadyExists\): /m.test(rc.out) && rc.up === 0 && !rc.target && !!theirs && theirs.metadata.annotations[OP.OUT_MARK] === undefined && Array.isArray(theirs.spec.ingress), 'another hand\'s object of that name that came right before the write is refused by the cluster: the open stops there, the object stands as it came, the service stays at zero', { said: rc.said, theirs: theirs && theirs.metadata });
    ok(rx.code === 0 && stateOf(RX).netMerged === true, 'RED: an apply goes over another hand\'s object and says as made (the law above bites)', { said: rx.said, merged: stateOf(RX).netMerged });

    // …a write that did not land says whether the cluster refused it or nobody answered, and what came
    const LOSTW = { unanswered: ['create -f'] }, NOW_ = wayWorld(LOSTW), nowr = openIt(NOW_), NOX = wayWorld(LOSTW, ['deploy/fleet-release/open.mjs', "A.answered(made) ? 'the cluster refused the write'", "true ? 'the cluster refused the write'"]), nox = openIt(NOX);
    ok(nowr.code === 1 && nowr.up === 0 && !nowr.target && !netsAt(NOW_)[EKEY] && /^ {4}what came: Error from server \(Timeout\): /m.test(nowr.out) && /^STOPPED at the service's way out \(NetworkPolicy releaser-egress, read back: absent\) — nobody answered the write: /m.test(nowr.out) && /— the cluster refused the write: /.test(nox.out), 'a write nobody answered, with nothing standing after it, stops the open and is said as that, with what came; RED: a copy that knows no silence says that the cluster refused it (the law above bites)', { said: nowr.said, red: nox.said });

    // JUDGED BY WHAT IS READ BACK, never by the create's own answer — both ways round
    const BY_ANSWER = ['deploy/fleet-release/open.mjs', "    if (as !== 'as made') F.finish(", '    if (!made.ok) F.finish('];
    const [DR, LO, DX, LX] = [[{ netDrop: true }, null], [{ netCreateLost: true }, null], [{ netDrop: true }, BY_ANSWER], [{ netCreateLost: true }, BY_ANSWER]].map(([st, m]) => { const W2 = wayWorld(st, m); return { W2, r: openIt(W2) }; });
    ok(DR.r.code === 1 && /read back: absent\): the service stays at 0, the target is not set/.test(DR.r.out) && DR.r.up === 0 && !DR.r.target && LO.r.code === 0 && LO.r.up === 1 && callsOut(LO.W2) === TO_API, 'a rule the cluster said it made and that is not there stops the open; one whose answer never came and that stands lets it go on', { drop: DR.r.said, lost: LO.r.said });
    ok(DX.r.code === 0 && DX.r.up === 1 && callsOut(DX.W2) === 'nowhere' && LX.r.code === 1 && callsOut(LX.W2) === TO_API, 'RED: a copy that goes by the answer starts a service that calls nobody, and stops at a rule that stands (the law above bites)', { drop: DX.r.said, lost: LX.r.said });

    // A READING THAT IS NOT CLEAR: refused before anything is written
    const DK = wayWorld({ forbid: ['endpointslices.discovery.k8s.io'] }), dk = openIt(DK), UN = wayWorld({ forbid: [OP.NETPOL] }), un = openIt(UN);
    scene('an open that cannot read where the API stands', dk);
    ok(dk.code === 1 && dk.wrote === '' && /^ {2}REFUSED the service's way out to the cluster's API: it is closed, and where to open it is not clear: the addresses behind the service kubernetes in default were not read\. Add the rule this plan prints by hand, then run the open again\n {2}by hand: kubectl create -f - with this object/m.test(dk.out) && un.code === 1 && un.wrote === '' && /^ {2}REFUSED the service's way out to the cluster's API: the NetworkPolicy objects of rollout-system were not read/m.test(un.out), 'where the API stands is not read, or the network rules are not: the open refuses by name before anything is written, and prints the rule for the owner\'s own hand', { api: dk.said, rules: un.said });

    const PO = wayWorld({ forbid: ['endpointslices.discovery.k8s.io'] }, ['deploy/fleet-release/open.mjs', '  if (way.refusal) refused.push(way.refusal);\n', '']), po = openIt(PO);
    ok(po.code === 0 && po.up === 1 && po.target && callsOut(PO) === 'nowhere', 'RED: a copy that passes the refusal over opens, and the service it started calls nobody (the law above bites)', { said: po.said, calls: callsOut(PO) });

    // THE PODS' LABELS come from the Deployment itself: one that gives them another label is told by name, before anything is written
    const OL = { serviceLabels: { ...TREE.serviceLabels, 'app.kubernetes.io/name': 'made-up' } }, LB = wayWorld(OL), lb = openIt(LB), LBX = wayWorld(OL, ['deploy/fleet-release/facts.mjs', 'O.wayOutPlan(seen, { serviceNs, id })', 'O.wayOutPlan({ ...seen, pod: null }, { serviceNs, id })']), lbx = openIt(LBX);
    ok(lb.code === 1 && lb.wrote === '' && !netsAt(LB)[EKEY] && /^ {2}REFUSED the service's way out to the cluster's API: it is closed, and the Deployment releaser there gives its pods another label than app\.kubernetes\.io\/name=releaser, /m.test(lb.out), 'pods that carry another label than the open\'s rule asks for: the open refuses by name and writes nothing', lb.said);
    ok(lbx.code === 0 && lbx.up === 1 && !!netsAt(LBX)[EKEY], 'RED: a copy whose reader never hands the pods\' labels over writes a rule that reaches no pod of the service, and says OPEN (the law above bites)', lbx.said);

    // AN EARLIER OPEN's RULE: an open that stopped after the write leaves it; the next one to the same addresses keeps it
    const KE = wayWorld({ failScale: true }), ke = openIt(KE), keStood = callsOut(KE); edit(KE, (s0) => { delete s0.failScale; });
    const ke2 = openIt(KE);
    ok(ke.code === 1 && /^STOPPED at the service's scale.*close\.mjs takes away the access rule, and the way out when an open made it/m.test(ke.out) && keStood === TO_API && ke2.code === 0 && /made by an open of this target, leads to the addresses of the cluster's API as read now: it is kept \(to 192\.0\.2\.1 TCP 443, 192\.0\.2\.9 TCP 6443\)$/m.test(ke2.out) && ke2.wrote === 'apply,apply,scale,replace' && callsOut(KE) === TO_API, 'an open that stops after the write says what the close takes away; the next open to the same addresses keeps that rule and makes none', { first: ke.said, second: ke2.said, wrote: ke2.wrote });

    // THE CLOSE: what stands is read before and after; a removal that failed holds up nothing else and is said last, with the one command
    const FD = leftUp({ failDelete: 'networkpolicy' }), fd = shutIt(FD), fdStood = !!netsAt(FD)[EKEY]; edit(FD, (s0) => { delete s0.failDelete; });
    const fd2 = shutIt(FD), fr_ = shutIt(leftUp({ refusedAsk: [`delete ${OP.NETPOL}`] }));
    scene('a close whose removal of the way out was not answered', fd);
    ok(fd.code === 1 && fdStood && fd.up === 0 && fd.last.includes(`? BUT the service's way out is STILL STANDING: ${BYHAND_} — only when an open made it`) && !/the service's way out gone/.test(fd.last) && /is STILL STANDING \(nobody answered its removal: Unable to connect to the server: /.test(fd.out) && fr_.code === 1 && /is STILL STANDING \(the cluster refused its removal: Error from server \(Forbidden\): /.test(fr_.out) && fd2.code === 0 && !netsAt(FD)[EKEY], 'a removal that was not answered, or refused, is said as that and last as STILL STANDING, with the one command, and the close ends 1; everything else is closed, and the next close takes it away', { last: fd.last, again: fd2.last });
    const TC = wayWorld(); openIt(TC); const tcHad = presetsOf(TC).podUpdate !== undefined; edit(TC, (s0) => { s0.failDelete = 'networkpolicy'; }); const tc = shutIt(TC, ['--clear']), FE = leftUp({ failDelete: 'networkpolicy' }, ['deploy/fleet-release/close.mjs', 'F.finish(left ? 1 : code, ', 'F.finish(code, ']), fe = shutIt(FE);
    ok(tcHad && tc.code === 1 && presetsOf(TC).podUpdate === undefined && !!netsAt(TC)[EKEY] && /the target removed/.test(tc.last) && tc.last.includes(`BUT the service's way out is STILL STANDING: ${BYHAND_}`) && fe.code === 0 && fe.last.includes('STILL STANDING'), 'a removal that failed holds up nothing after it: with --clear the target goes all the same, and the last word says both; RED: a copy that ends 0 there tells a script that everything is closed (the law above bites)', { last: tc.last, red: fe.code });
    const KP_ = leftUp({ netKeep: true }), kp_ = shutIt(KP_), KQ_ = leftUp({ netKeep: true }, ['deploy/fleet-release/close.mjs', "    const after = O.wayOutFound(rulesNow('read the service\\'s way out after its removal'));\n", "    const after = d.ok ? 'absent' : 'an open\\'s';\n"]), kq_ = shutIt(KQ_);
    ok(kp_.code === 1 && /BUT the service's way out is STILL STANDING/.test(kp_.last) && kq_.code === 0 && /the service's way out gone/.test(kq_.last) && !!netsAt(KQ_)[EKEY], 'a rule «deleted» that still stands is said as standing; RED: a close that goes by the delete\'s own word says it is gone (the law above bites)', { last: kp_.last, red: kq_.last });
    const UC = leftUp({ forbid: [OP.NETPOL] }), uc = shutIt(UC);
    ok(uc.code === 1 && uc.up === 0 && !/delete networkpolicies/.test(uc.wrote) && uc.last.includes(`? BUT the service's way out was not read: ${BYHAND_} — only when an open made it`), 'a close that cannot read the network rules takes none away: it says that it did not read them, with the one command, and ends 1', uc.last);
    // …a stop at the target, after it, carries what is left of it
    const stopAt = (mutate) => { const W2 = wayWorld({}, mutate); openIt(W2); edit(W2, (s0) => { s0.failDelete = 'networkpolicy'; s0.bumpPresets = true; }); return shutIt(W2, ['--clear']); }, st_ = stopAt(null), stx = stopAt(['deploy/fleet-release/close.mjs', '      if (!rp.ok) end(1, ', '      if (!rp.ok) F.finish(1, ']);
    ok(st_.code === 1 && st_.last.startsWith("STOPPED at the target — the presets Secret changed since it was read: run the close again. BUT the service's way out is STILL STANDING: " + BYHAND_) && stx.code === 1 && /^STOPPED at the target — .*run the close again$/.test(stx.last), 'a close that stops at the target says in the same last word that the way out still stands, with the one command; RED: a copy that stops there with the target\'s words alone leaves it unsaid (the law above bites)', { last: st_.last, red: stx.last });
    // a rule somebody changed since the open made it goes whole, and the close says so
    const CH = leftUp({}, null, { ...MINE, metadata: { ...MINE.metadata, generation: 2 } }), ch = shutIt(CH), CH1 = leftUp({}, null, { ...MINE, metadata: { ...MINE.metadata, generation: 1 } }), ch1 = shutIt(CH1);
    ok(ch.code === 0 && !netsAt(CH)[EKEY] && /deleted \(read back: gone\); it had been changed since the open made it: what was added to it is gone too, a rule of your own needs a name of its own$/m.test(ch.out) && ch1.code === 0 && /deleted \(read back: gone\)$/m.test(ch1.out), 'a rule that was changed since the open made it is taken away whole, and the close says that what was added is gone; one nobody changed gets no such words', { changed: ch.out.split('\n').filter((l) => /way out/.test(l)), asMade: ch1.out.split('\n').filter((l) => /way out/.test(l)) });
    // THE REFUSAL FOLLOWED TO THE LETTER: the binding names another namespace than the one where an open left its way out. The close there, then one more here
    const AWAY = 'made-up-system', AKEY = `${AWAY}/${OP.EGRESS_NAME}`, TW = edit(leftUp(), (s0) => { s0.standing.netpols = { ...s0.standing.netpols, [AKEY]: { ...MINE, metadata: { ...MINE.metadata, namespace: AWAY } } }; });
    const openRights = JSON.parse(JSON.stringify(stateOf(KE).standing)); edit(TW, (s0) => { s0.standing.roles = openRights.roles; s0.standing.bindings = openRights.bindings; });
    const tw1 = shutIt(TW, ['--service-namespace', AWAY]), tw2 = shutIt(TW), leftThere = !!netsAt(TW)[AKEY], tw3 = shutIt(TW, ['--service-namespace', AWAY]);
    ok(Object.keys(openRights.bindings).length === 1 && tw1.code === 1 && tw1.wrote === '' && tw1.out.includes(`after that close run one more with --service-namespace ${AWAY}: it takes away the way out an open made there`) && tw2.code === 0 && leftThere && tw3.code === 0 && !netsAt(TW)[AKEY] && /the service's way out gone/.test(tw3.last), 'a close refused for its namespace says what to do, and done to the letter it leaves nothing: the close where the binding points takes the right away, one more where it was first asked takes away the way out an open left there', { first: tw1.out.split('\n').filter((l) => /REFUSED/.test(l)), second: tw2.last, third: tw3.last });
    // ANOTHER HAND's RULE of that name is not the close's
    const OH = leftUp({}, null, HAND), oh = shutIt(OH), OHX = leftUp({}, ['src/fleet-open-plan.js', "const byAnOpen = (rule) => typeof ((rule.metadata || {}).annotations || {})[OUT_MARK] === 'string';", 'const byAnOpen = (rule) => !!rule;'], HAND), ohx = shutIt(OHX);
    ok(oh.code === 0 && !!netsAt(OH)[EKEY] && !/delete networkpolicies/.test(oh.wrote) && / was made by another hand: left as it is$/m.test(oh.out) && !/way out/.test(oh.last) && ohx.code === 0 && !netsAt(OHX)[EKEY], 'a rule of that name another hand made stays, and the close says so; RED: a copy that asks for no mark takes it away (the law above bites)', { last: oh.last, red: ohx.last });
  }

  console.log('§10 the by-hand verbs');
  const HW = openWorld({ 'u-ada': STAGED('ada'), 'u-bo': STAGED('bo'), 'u-cy': STAGED('cy'), 'u-di': STAGED('di') }, { flags: { ada: JSON.stringify({ v: 1, targetId: T_ID, firstShownAt: 1700000000000, wish: { by: 'person', at: 1700000100000 } }), bo: JSON.stringify({ v: 1, targetId: T_ID, firstShownAt: 1700000000000, wish: null }), cy: '{"v":1,"targetId":"' + T_ID + '","x":' + '9'.repeat(1100) + '}', di: JSON.stringify({ v: 1, targetId: T_ID, firstShownAt: 1700000000000, wish: { by: 'quiet', at: 1700000100000 } }) },
    pods: Object.fromEntries(['ada', 'bo', 'cy', 'di'].map((u) => [u, [{ metadata: { name: `vibespace-${u}-p`, annotations: { [TREE.builtFor]: '2026-11-a' } }, status: { containerStatuses: [{ ready: true, state: { running: {} } }] } }]])) });
  cmd(HW, 'open.mjs', [...OPEN(HW), '--yes']);
  const pa = cmd(HW, 'hand.mjs', ['--pause', '--id', T_ID, '--yes']), recP = JSON.parse(stateOf(HW).standing.configmaps['rollout-system/release-record']['record.json']);
  const re = cmd(HW, 'hand.mjs', ['--resume', '--id', T_ID, '--yes']), recR = JSON.parse(stateOf(HW).standing.configmaps['rollout-system/release-record']['record.json']);
  ok(pa.code === 0 && /PAUSED: the record and the target say paused true \(both read back\)/.test(pa.out) && /in flight on 2026-12-a: 0 release\(s\) released and still rebuilding; 4 staged and held/.test(pa.out) && recP.paused === true && re.code === 0 && /RESUMED/.test(re.out) && recR.paused === false && presetsOf(HW).podUpdate.paused === false && presetsOf(HW).podUpdate.aLaterField === 'a field a later unit adds', '--pause / --resume: the record\'s paused flag AND the target\'s, BOTH read back (r7627 (2)); the pause says what is in flight; the target rewritten as written (its later field kept)', { pa: pa.out.split('\n').slice(0, 5), re: re.out.split('\n').slice(-6) });
  const pc = cmd(HW, 'hand.mjs', ['--pause', '--id', T_ID, '--yes'], {}), _ = (() => { const st = stateOf(HW); st.bumpRecord = true; fs.writeFileSync(path.join(HW.fake, 'state.json'), JSON.stringify(st)); })(), pr = cmd(HW, 'hand.mjs', ['--resume', '--id', T_ID, '--yes']);
  ok(pc.code === 0 && pr.code === 1 && /STOPPED at the record — it changed since it was read: run again/.test(pr.out) && JSON.parse(stateOf(HW).standing.configmaps['rollout-system/release-record']['record.json']).paused === true, 'the record\'s by-hand write is CONDITIONAL on the version read (r7627): a change meanwhile refuses by name — never overwritten', pr.out.split('\n').filter((l) => /STOPPED|ran/.test(l)));
  cmd(HW, 'hand.mjs', ['--resume', '--id', T_ID, '--yes']);   // the state the legs below read: resumed
  const ag = cmd(HW, 'hand.mjs', ['--release-agreed', '--id', T_ID, '--yes']), hs = stateOf(HW);
  scene('release-agreed', ag);
  ok(ag.code === 1 && /^RELEASED 1 of 1 agreed, 1 NOT READ: u-ada; left alone: /m.test(ag.out) && /WRITE release u-ada: agreed/.test(ag.out) && /leave   u-bo: not agreed/.test(ag.out) && /leave   u-cy: unread — left alone/.test(ag.out) && /leave   u-di: not agreed/.test(ag.out) && stateOf(HW).releases['u-di'].deployment.spec.paused === true && hs.releases['u-ada'].deployment.spec.paused === false && hs.releases['u-bo'].deployment.spec.paused === true && hs.releases['u-cy'].deployment.spec.paused === true && acts(HW).filter((a) => a.argv[0] === 'exec').every((a) => a.argv.slice(2).join(' ') === `-n fleet-users -c vibespace -- head -c 1025 ${OP.FLAG_PATH}`), '--release-agreed: ONE fixed read inside each pod; only the agreed flag released — «not agreed» and an over-long (hostile) flag left alone and named, and that nobody read this one ends the verb 1', ag.out);
  // B-0a39 (主开发 r10351 (D)): the flag is read in the RUNNING pod — an evicted pod's record listed FIRST is not the instance's. RED: the
  // hand's copy that takes the first pod listed (the cluster refuses an exec into a completed pod, as the stand-in does)
  const AGREED = JSON.stringify({ v: 1, targetId: T_ID, firstShownAt: 1700000000000, wish: { by: 'person', at: 1700000100000 } });
  const DP = (mutate = null) => { const W3 = openWorld({ 'u-ada': STAGED('ada') }, { flags: { ada: AGREED }, pods: { ada: [EVICTED('ada'), RUNNING('ada', '2026-11-a')] } }, mutate); cmd(W3, 'open.mjs', [...OPEN(W3), '--yes']); return cmd(W3, 'hand.mjs', ['--release-agreed', '--id', T_ID, '--yes']); };
  const dp = DP(), dpr = DP(['deploy/fleet-release/hand.mjs', 'pods = M.livePods(read || []), pod', 'pods = read || [], pod']);
  ok(dp.code === 0 && /WRITE release u-ada: agreed/.test(dp.out), 'B-0a39 (D): the hand reads the flag in the RUNNING pod — an evicted pod\'s record listed first is not the instance\'s', dp.out.split('\n').filter((l) => /u-ada/.test(l)));
  ok(/leave {3}u-ada: unread — left alone/.test(dpr.out), 'RED (the first pod listed, in a copy): the flag is asked of the evicted pod — the cluster refuses the exec, the agreed release is left alone (the law above bites)', dpr.out.split('\n').filter((l) => /u-ada/.test(l)));
  // a flag nobody read is no answer: with none agreed, one read as «no flag» ends 0; a hostile one, and a release whose Deployment was not read, end 1 and are counted
  const agreedOver = (flags, extra = {}, mutate = null, more = {}, yes = ['--yes']) => { const W4 = openWorld({ 'u-ada': STAGED('ada'), 'u-bo': STAGED('bo'), ...more }, { flags, pods: { ada: [RUNNING('ada', '2026-11-a')], bo: [RUNNING('bo', '2026-11-a')] }, ...extra }, mutate); return cmd(W4, 'hand.mjs', ['--release-agreed', '--id', T_ID, ...yes]); };
  const HOSTILE = 'x'.repeat(1100), nf0 = agreedOver({}), nf1 = agreedOver({ bo: HOSTILE }), nf2 = agreedOver({}, { failValues: 'u-bo' }), nfx = agreedOver({ bo: HOSTILE }, {}, ['deploy/fleet-release/hand.mjs', 'F.finish(dark ? 1 : 0,', 'F.finish(0,']);
  ok(nf0.code === 0 && /NOTHING TO RELEASE: no flag agreed \(2 read\)/.test(nf0.out) && nf1.code === 1 && /NOTHING RELEASED: no flag agreed \(1 read, 1 NOT READ\)/.test(nf1.out) && nf2.code === 1 && /leave {3}u-bo: its Deployment not read — left alone/.test(nf2.out) && /NOTHING RELEASED: no flag agreed \(1 read, 1 NOT READ\)/.test(nf2.out) && nfx.code === 0, '--release-agreed with none agreed: a flag not read, and a release not read, are counted and end it 1; RED: a copy that ends 0 calls that a clean run', { none: nf0.out.split('\n').filter((l) => /NOTHING|leave/.test(l)), hostile: nf1.out.split('\n').filter((l) => /NOTHING|leave/.test(l)), unread: nf2.out.split('\n').filter((l) => /NOTHING|leave/.test(l)) });
  // …and so with one agreed beside it: what was not read is never the end of a clean run
  const halfDark = (mutate) => agreedOver({ ada: AGREED, bo: HOSTILE }, {}, mutate), hd = halfDark(null), hdx = halfDark(['deploy/fleet-release/hand.mjs', 'F.finish(done.length === agreed.length && !dark ? 0 : 1,', 'F.finish(done.length === agreed.length ? 0 : 1,']);
  ok(hd.code === 1 && /^RELEASED 1 of 1 agreed, 1 NOT READ: u-ada; left alone: u-bo \(unread\)$/m.test(hd.out) && hdx.code === 0, '--release-agreed with one agreed and one not read releases the first, counts the other and ends 1; RED: a copy that asks for the agreed alone ends 0 (the law above bites)', { tree: hd.out.split('\n').filter((l) => /RELEASED/.test(l)), red: hdx.code });
  // …and so the plan alone, before the second word (主开发 r15446 (b))
  const planDark = (flags, mutate = null) => agreedOver({ ada: AGREED, ...flags }, {}, mutate, {}, []), pd = planDark({ bo: HOSTILE }), pd0 = planDark({}), pdx = planDark({ bo: HOSTILE }, ['deploy/fleet-release/hand.mjs', 'second(dark);', 'second();']);
  ok(pd.code === 1 && /^NOTHING WRITTEN: add --yes to run the WRITE acts above — 1 NOT READ$/m.test(pd.out) && /WRITE release u-ada: agreed/.test(pd.out) && pd0.code === 0 && /^NOTHING WRITTEN: add --yes to run the WRITE acts above$/m.test(pd0.out) && pdx.code === 0, '--release-agreed without its second word, one agreed and one not read: the plan ends 1 with the count; all read, it ends 0; RED: a copy that ends every plan 0 calls that a clean one (the law above bites)', { tree: pd.out.split('\n').filter((l) => /NOTHING/.test(l)), red: pdx.code });
  // a release whose Deployment does not stand was READ: it is said as that, and is no read that failed
  const nf3 = agreedOver({}, { noDeployment: 'bo' }), nf3x = agreedOver({}, { noDeployment: 'bo' }, ['deploy/fleet-release/facts.mjs', 'return O.notFound(dr, name) ? { ...facts, noDeployment: true } : facts;', 'return facts;']);
  ok(nf3.code === 0 && /leave {3}u-bo: no Deployment stands — left alone/.test(nf3.out) && /^ {2}u-bo: no Deployment stands$/m.test(nf3.out) && /^ {2}u-bo: its Deployment not read$/m.test(nf2.out) && /NOTHING TO RELEASE: no flag agreed \(1 read, 1 with no Deployment\)/.test(nf3.out) && nf3x.code === 1 && /NOTHING RELEASED: no flag agreed \(1 read, 1 NOT READ\)/.test(nf3x.out), 'a release with no Deployment at all is named as that, and ends nothing 1; RED: a copy that does not ask counts it as one not read', { tree: nf3.out.split('\n').filter((l) => /NOTHING|leave/.test(l)), red: nf3x.out.split('\n').filter((l) => /NOTHING|leave/.test(l)) });
  // 主开发 r15290: a release of another chart in that namespace was READ (its values name no user): it is named as that, and is no flag that nobody read
  const others = { 'other-chart': { status: 'deployed', revision: 1, values: null }, 'other-two': { status: 'deployed', revision: 1, values: { image: { tag: '1' } } } }, NOUSER = 'not a workspace of this chart (its stored values name no user)';
  const nf4 = agreedOver({}, {}, null, others), nf4x = agreedOver({}, {}, ['deploy/fleet-release/facts.mjs', 'return { ...facts, noUser: true };', 'return facts;'], others);
  ok(nf4.code === 0 && /NOTHING TO RELEASE: no flag agreed \(2 read, 2 not of this chart\)/.test(nf4.out) && ['other-chart', 'other-two'].every((x) => nf4.out.includes(`  leave   ${x}: ${NOUSER} — left alone\n`) && nf4.out.includes(`\n  ${x}: ${NOUSER}\n`)) && nf4x.code === 1 && /NOTHING RELEASED: no flag agreed \(2 read, 2 NOT READ\)/.test(nf4x.out), '--release-agreed beside releases of another chart names them as that and ends 0, in its closing block too; RED: a copy that does not tell them apart counts them as not read and ends 1 at every run', { tree: nf4.out.split('\n').filter((l) => /NOTHING|leave|other-/.test(l)), red: nf4x.out.split('\n').filter((l) => /NOTHING/.test(l)) });
  const brl = acts(HW).length, rl0 = cmd(HW, 'hand.mjs', ['--release', 'u-bo', '--id', T_ID]);
  ok(rl0.code === 0 && /NOTHING WRITTEN: add --yes/.test(rl0.out) && kubeWrites(acts(HW).slice(brl)).length === 0, 'r7627 (7): a by-hand verb WITHOUT the second word writes nothing', rl0.out.split('\n').slice(-3));
  const nr = cmd(HW, 'hand.mjs', ['--release', 'u-ada', '--id', T_ID, '--yes']);
  ok(nr.code === 1 && /REFUSED u-ada: not staged and held for 2026-12-a — NOTHING WRITTEN/.test(nr.out), 'r7627 (7): --release of a release not staged and held is refused BY NAME', nr.out.split('\n').filter((l) => /REFUSED/.test(l)));
  // 主开发 r10489 (4): the hand's wait for a pod back (--release) takes its reason from the LIVE pods too. RED: the waits' reader over
  // every pod, in a copy
  const hw = (mutate) => { const W5 = openWorld({ 'u-ada': STAGED('ada', { stuck: true }) }, { endedFirst: ['ada'] }, mutate); cmd(W5, 'open.mjs', [...OPEN(W5), '--yes']); return cmd(W5, 'hand.mjs', ['--release', 'u-ada', '--id', T_ID, '--yes', '--pod-wait-minutes', '0.05']); };
  const hw0 = hw(null), hw1 = hw(['src/fleet-manifest.js', '  const words = livePods(read).map(wordsOf);\n', '  const words = read.map(wordsOf);\n']);
  ok(hw0.code === 1 && /u-ada: released — its pod NOT back in 0\.05 min \(the kubelet says ImagePullBackOff\)/.test(hw0.out), 'r10489 (4): the hand\'s wait says the RUNNING pod\'s word — the evicted record listed first, waiting «ContainerCreating», is not the instance\'s', hw0.out.split('\n').filter((l) => /released|STOPPED/.test(l)));
  ok(/released — its pod NOT back in 0\.05 min \(the kubelet says ContainerCreating\)/.test(hw1.out), 'RED (the waits\' reader over every pod, in a copy): the hand says the ended record\'s «ContainerCreating» (the law above bites)', hw1.out.split('\n').filter((l) => /released|STOPPED/.test(l)));
  const RU = world({ 'u-ada': REL('ada') }, { extra: { failValues: 'u-ada' } }), ru = cmd(RU, 'hand.mjs', ['--rekey', 'u-ada', '--chart', './made-up-chart.tgz', '--url', ORIGIN, '--yes']);
  ok(ru.code === 1 && /REFUSED u-ada: a fact unread: adopted, hasKey/.test(ru.out) && writes(acts(RU)).length === 0 && seenKeys(RU).length === 0, 'r7627 (7): a --rekey whose stored values were NOT read is refused by name — never a new seed over an unread one', ru.out.split('\n').filter((l) => /REFUSED/.test(l)));
  // …and a --rekey refuses it as THAT, as the stage and the adopt do (test-fleet-stage-plan §1); the status says it, loud
  const bareAt = (file, args, mutate = null) => { const W5 = world({ 'u-ada': REL('ada'), 'u-bo': REL('bo') }, { extra: { noDeployment: 'ada' }, mutate }), r = cmd(W5, file, args); return { code: r.code, out: r.out, wrote: writes(acts(W5)).length + seenKeys(W5).length }; };
  const REKEY = ['--rekey', 'u-ada', '--chart', './made-up-chart.tgz', '--url', ORIGIN, '--yes'], nd = bareAt('hand.mjs', REKEY), ndx = bareAt('hand.mjs', REKEY, ['deploy/fleet-release/hand.mjs', "f.noDeployment === true ? 'no Deployment stands' : P.unreadOf(f)", 'P.unreadOf(f)']), nds = bareAt('status.mjs', ['--id', T_ID]);
  ok(nd.code === 1 && nd.wrote === 0 && /REFUSED u-ada: no Deployment stands — NOTHING WRITTEN/.test(nd.out) && ndx.code === 1 && /REFUSED u-ada: a fact unread: /.test(ndx.out) && /u-ada: no Deployment stands/.test(nds.out), 'a --rekey of a release with no Deployment is refused as THAT, and the status says it; RED: a copy that does not ask names facts nobody could have read', { tree: nd.out.split('\n').filter((l) => /REFUSED/.test(l)), red: ndx.out.split('\n').filter((l) => /REFUSED/.test(l)), status: nds.out.split('\n').filter((l) => /u-ada/.test(l)) });
  // …and each verb names one release's own trouble before its own question: another chart, a fact nobody read. RED: a copy that asks its own question first
  const HANDF = 'deploy/fleet-release/hand.mjs', VERBS = { back: (x) => ['--back', x, '--id', T_ID, '--chart', './made-up-chart.tgz'], release: (x) => ['--release', x, '--id', T_ID], rekey: (x) => ['--rekey', x, '--chart', './made-up-chart.tgz', '--url', ORIGIN] };
  const refusedBy = (verb, rel, extra = {}, mutate = null) => { const W5 = world({ 'u-ada': REL('ada'), 'other-chart': { status: 'deployed', revision: 1, values: null } }, { extra, mutate }), r = cmd(W5, 'hand.mjs', [...VERBS[verb](rel), '--yes']); return { code: r.code, why: (/^REFUSED \S+: (.*) — NOTHING WRITTEN$/m.exec(r.out) || [])[1] || r.out, wrote: writes(acts(W5)).length + seenKeys(W5).length }; };
  const TROUBLE = [['rekey', 'other-chart', {}, new RegExp(`^${NOUSER.replace(/[()]/g, '\\$&')}$`)], ['back', 'other-chart', {}, /^not a workspace of this chart /], ['back', 'u-ada', { failValues: 'u-ada' }, /^a fact unread: adopted, /], ['release', 'u-ada', { lateDeployment: 'ada' }, /^a fact unread: paused, /], ['release', 'u-ada', { noDeployment: 'ada' }, /^no Deployment stands$/]], tr = TROUBLE.map(([v, x, extra]) => refusedBy(v, x, extra));
  const trx = [refusedBy('back', 'u-ada', { failValues: 'u-ada' }, [HANDF, "    if (off) F.finish(1, `REFUSED ${P.shown(one.release)}: ${off} — NOTHING WRITTEN`);\n    if (one.adopted !== true) F.finish(", '    if (one.adopted !== true) F.finish(']), refusedBy('release', 'u-ada', { lateDeployment: 'ada' }, [HANDF, '${keptOff(one) || `not staged', '${`not staged'])];
  ok(tr.every((x, i) => x.code === 1 && x.wrote === 0 && TROUBLE[i][3].test(x.why)) && trx[0].why === 'not adopted' && trx[1].why === `not staged and held for ${T_ID}`, '--release, --back and --rekey refuse a release of another chart, one with no Deployment and one not read by that word; RED: a copy that asks its own question first says «not adopted» and «not staged and held» of what nobody read (the law above bites)', { tree: tr.map((x) => x.why), red: trx.map((x) => x.why) });
  const rl = cmd(HW, 'hand.mjs', ['--release', 'u-bo', '--id', T_ID, '--yes']);
  ok(rl.code === 0 && /RELEASED u-bo/.test(rl.out) && /released and BACK on 2026-12-a/.test(rl.out) && stateOf(HW).releases['u-bo'].deployment.spec.paused === false, '--release <release>: the owner\'s own patch, read back from the live object, its pod back on the target', rl.out);
  const rk0 = seedsOf(HW), rk = cmd(HW, 'hand.mjs', ['--rekey', 'u-cy', '--chart', './made-up-chart.tgz', '--url', ORIGIN, '--yes']), rkRec = JSON.parse(stateOf(HW).standing.configmaps['rollout-system/release-record']['record.json']);
  const newKey = stateOf(HW).releases['u-cy'].values.podRelease.key;
  ok(rk.code === 0 && /REKEYED u-cy, its record row following/.test(rk.out) && !rk0.includes(newKey) && rkRec.rows.find((x) => x.deployment === 'vibespace-cy').pub === (await import(pathToFileURL(path.join(ROOT, 'src/pod-release-wire.js')).href)).default.publicOfSeed(newKey, crypto) && !(rk.out + JSON.stringify(acts(HW))).includes(newKey) && leftIn(HW).length === 0, '--rekey <release>: a new seed by a private file (in no argument, no output, its folder gone), held, read back; the record\'s row follows with the new public half', rk.out);
  const BK = world({ 'u-ada': (() => { const r = REL('ada', { stuck: true }); r.fixedBy = '1.0.1'; r.values.podUpdate = { generation: T_ID }; r.deployment.spec.paused = false; r.deployment.spec.template.metadata.annotations[TREE.builtFor] = T_ID; return r; })() });
  const bk = cmd(BK, 'hand.mjs', ['--back', 'u-ada', '--id', T_ID, '--chart', './made-up-chart.tgz', '--set', 'image.tag=1.0.1', '--yes']);
  ok(bk.code === 0 && /read back u-ada: staged and held/.test(bk.out) && /BACK: u-ada on its corrected template/.test(bk.out), '--back <release>: the corrected template staged HELD, read back, then released by the owner\'s hand — its pod back', bk.out);
}
// ===================== K7 (主开发 r7760 (2)): THE OWNER's ACCEPTANCE KIT, whole, over the stand-in — a scripted owner =====================
console.log('§11 the acceptance kit: one command a step, the read-first list, the second word on exactly the plan, the three measures, ONE report');
{
  const K_ID = 'k7-test';
  const pod = (user, id, o = {}) => ({ metadata: { name: `vibespace-${user}-p`, creationTimestamp: new Date(Date.now() - 3600000).toISOString(), annotations: { [TREE.builtFor]: id }, ...(o.stop ? { deletionTimestamp: o.stop } : {}) }, status: { conditions: [{ type: 'Ready', status: 'True', lastTransitionTime: o.readyAt || new Date(Date.now() - 3600000).toISOString() }], containerStatuses: [{ ready: true, state: { running: {} } }] } });
  const OWNER_TOKEN = ['made', 'up', 'owner', crypto.randomBytes(12).toString('hex')].join('-');   // built at run time; it must never leave config view
  // 主开发 r8642 (4): the kit runs in a TEST namespace of its own, never the chart's own namespace for people's workspaces — the world's
  // users' namespace is this one (the stand-in's `usersNs`), its presets Secret planted there
  const KNS = 'fleet-test', FROM = 'fleet-users/';
  // 主开发 r15122: THE CLUSTER ENFORCES THE TREE's NETWORK RULES. They stand in every world of the kit (networkpolicy.yaml, as the owner
  // applies it), and `turnedAway` judges a call as a cluster does: the service's pods, once a rule for incoming calls selects them, answer
  // only a pod some rule lets in — the pods' labels read from the service's own manifest, the chart's label beside them. What the service
  // may call is judged by `callsOut` (§8): the tree's rules close it, the open opens it, the close closes it again (主开发 r15152)
  const NETS = TREE_NETS, POD_LABELS = { 'app.kubernetes.io/name': 'vibespace' };
  const turnedAway = (x, from) => {
    const rules = Object.values(x.standing.netpols || {}).filter((r) => r.metadata.namespace === TREE.serviceNs && r.spec.policyTypes.includes('Ingress') && fits(r.spec.podSelector, SVC_LABELS));
    return rules.length > 0 && !rules.some((r) => (r.spec.ingress || []).some((e) => (e.ports || []).some((p) => p.port === 8080) && (e.from || []).some((f) => fits(f.namespaceSelector, { 'kubernetes.io/metadata.name': from }) && fits(f.podSelector, POD_LABELS))));
  };
  const RULE = `releaser-ingress-${KNS}`, RKEY = `${TREE.serviceNs}/${RULE}`, netsOf = (W2) => stateOf(W2).standing.netpols || {}, ruleIn = (W2) => netsOf(W2)[RKEY];
  const ruleHeld = (W2) => { try { return !!ruleIn(W2); } catch { return false; } };   // read while the stand-in writes its state
  const setState = (W2, fn) => { const st0 = stateOf(W2); fn(st0); fs.writeFileSync(path.join(W2.fake, 'state.json'), JSON.stringify(st0)); };
  const kitStanding = () => { const st = STANDING({ netpols: { ...NETS } }); st.standing.secrets = Object.fromEntries(Object.entries(st.standing.secrets).map(([k, v]) => [k.startsWith(FROM) ? `${KNS}/${k.slice(FROM.length)}` : k, v])); return st; };
  const NAMED = [{ metadata: { name: 'made-up-admins' }, roleRef: { kind: 'ClusterRole', name: 'cluster-admin' }, subjects: [{ kind: 'Group', name: 'made-up-admins' }] }], HOLDERS_ROW = 'who else holds the rights the road rests on';
  const kitWorld = (extra = {}, mutate = null, rels = { 'u-ada': REL('ada'), 'u-bo': REL('bo') }) => world(rels, { extra: { ...kitStanding(), usersNs: KNS, pods: { ada: [pod('ada', '2026-11-a')], bo: [pod('bo', '2026-11-a')], cy: [pod('cy', '2026-11-a')] }, propagateReads: 1, ownerToken: OWNER_TOKEN, ...extra }, mutate });
  const KIT = (W2, ns = KNS) => ['--report', path.join(W2.w, 'k7-report.md'), '--namespace', ns, '--id', K_ID, '--watch-minutes', '2'];
  const kit = (W2, step, { input = '', args = [], ns = KNS } = {}) => { const r = spawnSync(process.execPath, [path.join(W2.tree, 'deploy/fleet-release/accept.mjs'), step, ...KIT(W2, ns), ...args], { cwd: W2.w, env: envOf(W2), input, encoding: 'utf8', timeout: 240000 }); return { code: r.status, out: String(r.stdout || '') + String(r.stderr || '') }; };
  const reportOf = (W2) => { try { return fs.readFileSync(path.join(W2.w, 'k7-report.md'), 'utf8'); } catch { return ''; } };
  const section = (W2, step) => { const t = reportOf(W2), out = []; for (let i = t.indexOf(`## ${step} — `); i >= 0; i = t.indexOf(`## ${step} — `, i + 4)) { const j = t.indexOf('\n## ', i + 4); out.push(...t.slice(i, j < 0 ? undefined : j).split('\n').filter((l) => /^\| (?!row \|)(?!---)/.test(l)).map((l) => l.split(' | ').map((x) => x.replace(/^\| |\s\|$/g, '')))); } return out; };   // every section of the step: the open appends its writes, then its measure (r8642)
  const verdictOf = (rows, name) => (rows.find((r) => r[0] === name) || [])[1];
  // a world whose report holds a read with no STOP, written by the suite with the kit's own form (the read has its own legs): the write
  // steps go. `madeRule`: the rule stands as the stage makes it, the report's mark beside it (the stage has its own legs)
  const begun = (extra = {}, mutate = null) => { const W2 = kitWorld(extra, mutate); fs.writeFileSync(path.join(W2.w, 'k7-report.md'), [...A_.reportHead({ ns: KNS, serviceNs: TREE.serviceNs, at: Date.now() }), ...A_.sectionLines('read', [{ name: 'a read with no STOP', verdict: A_.AS_EXPECTED, words: 'written by the suite' }], { commands: 1 }, Date.now())].join('\n') + '\n'); return W2; };
  const madeRule = (W2) => { const mark = { run: 'feedfacefeedface', rule: RULE, at: TREE.serviceNs }; fs.appendFileSync(path.join(W2.w, 'k7-report.md'), `${A_.runLine(mark)}\n`); setState(W2, (x) => { x.standing.netpols[RKEY] = A_.testRuleOf({ items: Object.values(NETS) }, { ns: KNS, serviceNs: TREE.serviceNs, run: mark.run }); }); return W2; };
  const KW = kitWorld({ rbac: { clusterrolebindings: NAMED } });
  // read — the read-first list FIRST, read-only, before any write
  const b0 = acts(KW).length, rd = kit(KW, 'read');
  scene('the kit\'s «read»: the read-first list, judged', rd);
  const rr = section(KW, 'read');
  // what the read WROTE: every write verb, a server dry run apart. The read proves the access rule's refusal and a changed object's
  // conflict by two server dry runs (a patch and a replace); they write nothing (the heavy read at 314e7e979 counted the dry-run
  // patch as a write by `writes`, which knows no dry run)
  const realWrites = (as) => [...kubeWrites(as), ...writes(as)].filter((a) => !a.argv.includes('--dry-run=server'));
  const rdActs = acts(KW).slice(b0), rdDry = rdActs.filter((a) => a.prog === 'kubectl' && a.argv.includes('--dry-run=server')).map((a) => a.argv[0]);
  ok(rd.code === 0 && rr.length === 14 && verdictOf(rr, A_.RULE_ROW) === A_.AS_EXPECTED && verdictOf(rr, A_.WAY_OUT_ROW) === A_.AS_EXPECTED && /\| the network rule for the test namespace \| as expected \| not there yet: the stage adds releaser-ingress-fleet-test in rollout-system, for fleet-test alone, and «close» removes it \|/.test(reportOf(KW)) && verdictOf(rr, HOLDERS_ROW) === 'informing (1 holder(s))' && verdictOf(rr, 'the fence\'s binding in the test namespace') === A_.AS_EXPECTED && rr.every((r) => r[0] === HOLDERS_ROW || [A_.AS_EXPECTED, A_.AS_TREE, 'read by the open\'s proofs'].includes(r[1])) && realWrites(rdActs).length === 0 && rdDry.includes('patch') && rdDry.includes('replace'), `read: every row of the read-first list is read and judged «as the tree says» (the fence's own refusal waits for the open's proofs) — and nothing is written (its two probes are server dry runs: ${rdDry.join(', ')})`, { rows: rr.map((r) => `${r[0]}: ${r[1]}`), writes: realWrites(rdActs).map((a) => a.argv.slice(0, 3).join(' ')) });
  ok(/^\| the access rule's refusal \| as the tree says \| .*User "system:serviceaccount:rollout-system:releaser" cannot patch resource "deployments"/m.test(reportOf(KW)) && /^\| the can-i table \| as the tree says \| the platform's default rows only \|$/m.test(reportOf(KW)) && /Conflict/.test(verdictOf(rr, 'a changed object') === A_.AS_TREE ? reportOf(KW) : ''), 'the server\'s own WORDS are kept, word for word (the access rule\'s refusal naming the service; a changed object\'s conflict)');
  // 主开发 r15152: THE SERVICE's WAY OUT — the tree's rules close it, and the read says before the owner's day what the open will do: it opens
  // it, or, where the API stands is not clear, it will refuse. That row differs, the read ends 1 and names no STOP (a cluster may enforce
  // none of the rules), so the step after it is offered. One list answers both rows
  const wayAt = (W2) => (section(W2, 'read').find((r) => r[0] === A_.WAY_OUT_ROW) || []), listsAsked = (W2) => acts(W2).filter((a) => a.argv[0] === 'get' && a.argv[1] === A_.NETPOL).length, DARK_ = { forbid: ['endpointslices.discovery.k8s.io'] };
  const WO = kitWorld(DARK_), wo = kit(WO, 'read'), woLists = listsAsked(WO), wos = kit(WO, 'stage', { input: 'no\n', args: ['--chart', './made-up-chart.tgz'] });
  scene('the kit\'s «read» where the open would refuse the service\'s way out', wo);
  ok(/^closed by a NetworkPolicy in rollout-system, and the open opens it: releaser-egress, to the 2 address\(es\) and port\(s\) where this cluster says its API stands, and to nothing else\. «close» takes it away$/.test(wayAt(KW)[2]) && wo.code === 1 && wayAt(WO)[1] === A_.DIFFERS && /^it is closed, and where to open it is not clear: the addresses behind the service kubernetes in default were not read\. The open ends there and writes nothing; its plan prints the rule: add it by hand; then begin a new report /.test(wayAt(WO)[2]) && verdictOf(section(WO, 'read'), A_.RULE_ROW) === A_.AS_EXPECTED && !/^STOP/m.test(wo.out) && woLists === 1 && wos.code === 3 && !/^REFUSED/m.test(wos.out), 'r15152: the read says that the tree\'s network rules close the service\'s own calls and that the open opens them; where the open would refuse it says why, ends 1, names no STOP, and the step after it is offered', { code: wo.code, clear: wayAt(KW)[2], row: wayAt(WO), lists: woLists, stage: wos.code });
  const AW = kitWorld({ standing: { ...kitStanding().standing, service: null, netpols: {} } }); kit(AW, 'read');
  ok(wayAt(AW)[1] === A_.DIFFERS && /^not judged: the service does not stand in rollout-system\. Name its namespace with --service-namespace, /.test(wayAt(AW)[2]), 'a namespace that holds neither the service nor a rule is no way out: the read says that the service is not there', wayAt(AW));
  const WOX = kitWorld(DARK_, ['deploy/fleet-release/accept.mjs', ", A.wayOutRow('read', way, o.serviceNs));", ');']), wox = kit(WOX, 'read');
  ok(wox.code === 0 && wayAt(WOX).length === 0, 'RED: a read without that row passes over a service that can lift no hold (the law above bites)', wox.code);
  // a test workspace with no Deployment is said by the read, before the stage's plan refuses it
  const ND = kitWorld({ noDeployment: 'bo' }), nd5 = kit(ND, 'read'), NDX = kitWorld({ noDeployment: 'bo' }, ['deploy/fleet-release/accept.mjs', 'rows.unshift(A.pairRow(pair));', 'rows.unshift({ ...A.pairRow(pair), verdict: A.AS_EXPECTED });']), ndx5 = kit(NDX, 'read');
  ok(nd5.code === 1 && /^\| the test pair \| differs \| no Deployment stands: u-bo \|$/m.test(reportOf(ND)) && !/^STOP/m.test(nd5.out) && ndx5.code === 0, 'the read says of a test workspace with no Deployment that none stands, and ends 1; RED: a read that names the pair alone ends 0 on it (the law above bites)', { row: (reportOf(ND).match(/^\| the test pair .*$/m) || [''])[0], red: ndx5.code });
  // B-079b step two, unit 1 (主开发 r15049): WHO ELSE HOLDS THE RIGHTS — the names on the owner's terminal, counts and kinds in the report;
  // a list not read is «not read», which does not pass and ends the step 1, and is no STOP
  ok(/^ {2}Group made-up-admins: every one of them, A to E$/m.test(rd.out) && !/made-up-admins|system:masters/.test(reportOf(KW)) && /\| informing \(1 holder\(s\)\) \| A may undo the fence: 1 · .* · by kind: 1 Group · the platform's own, counted apart: 3 \|/.test(reportOf(KW)), 'the holders by name on the terminal; the report that is handed back carries the counts and the kinds, no name', (reportOf(KW).match(/^\| who else holds .*$/m) || [''])[0]);
  const NM = kitWorld({ rbac: { clusterrolebindings: NAMED } }, ['src/fleet-accept-plan.js', ': O.holdersCount(h), HOLDERS_WORDS_MAX)', ": h.holders.map((x) => x.name).join(', '), HOLDERS_WORDS_MAX)"]); kit(NM, 'read');
  ok(/made-up-admins/.test(reportOf(NM)), 'RED: a row that carries the names writes them into the report (the law above bites)');
  const LIST = 'rolebindings.rbac.authorization.k8s.io', UR = kitWorld({ forbid: [LIST] }), ur = kit(UR, 'read'), urs = kit(UR, 'stage', { input: 'no\n', args: ['--chart', './made-up-chart.tgz'] });
  scene('the kit\'s «read» with a list the cluster refuses', ur);
  ok(ur.code === 1 && verdictOf(section(UR, 'read'), HOLDERS_ROW) === A_.NOT_READ && /\| 2 list\(s\) not read, at least 0 holder\(s\): the role bindings of rollout-system \(refused\), the role bindings of fleet-test \(refused\) \|/.test(reportOf(UR)) && !/^STOP/m.test(ur.out) && urs.code === 3 && !/^REFUSED/m.test(urs.out), 'a list refused is «not read» by its name: the read ends 1 and names no STOP — the step after it is offered', { code: ur.code, stage: urs.code, row: (reportOf(UR).match(/^\| who else holds .*$/m) || [''])[0] });
  const UE = kitWorld({ forbid: [LIST] }, ['src/fleet-open-plan.js', "  if (!r.ok) return { ok: false, why: /forbidden|unauthorized/i.test(err) ? 'refused' : /\\(NotFound\\)|doesn't have a resource type/.test(err) ? 'not found' : 'failed' };", '  if (!r.ok) return { ok: true, items: [] };']), ue = kit(UE, 'read');
  const UZ = kitWorld({ forbid: [LIST] }, ['deploy/fleet-release/accept.mjs', '  return rows.every((r) => A.passed(r.verdict)) ? 0 : 1;   // r8642 (1): a row', '  return rows.some((r) => r.stop) ? 1 : 0;   // r8642 (1): a row']), uz = kit(UZ, 'read');
  ok(ue.code === 0 && verdictOf(section(UE, 'read'), HOLDERS_ROW) === 'informing (0 holder(s))' && uz.code === 0, 'RED: a copy that takes a refused list for an empty one says nobody holds them; one whose read ends 1 for a STOP alone passes over the list not read (the laws above bite)', { ue: ue.code, uz: uz.code });
  // a STOP during that read ends the step with 130 and NO section: lists nobody finished reading are no verdict. The terminal's stop takes
  // the program that reads (its own child); one sent to the kit alone is met in the turn after the reads
  const RB_ = 'clusterrolebindings.rbac.authorization.k8s.io', SR = kitWorld({ rbacAnswer: { clusterrolebindings: 'stopped' } }), sr0 = kit(SR, 'read');
  scene('the kit\'s «read» stopped at a list', sr0);
  ok(sr0.code === 130 && /^INTERRUPTED \(SIGINT\): the read was not finished, no section is written/m.test(sr0.out) && !/^## read — /m.test(reportOf(SR)) && kit(SR, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] }).code === 2, 'a read stopped at a list ends 130, writes no section, and the step after it is refused', { code: sr0.code, report: reportOf(SR).split('\n').length });
  const NOSTOP = "  if (holders.interrupted) { say(`INTERRUPTED (${holders.interrupted}): the read was not finished, no section is written — begin again on a new report`); return 130; }\n";
  const SRR = kitWorld({ rbacAnswer: { clusterrolebindings: 'stopped' } }, ['deploy/fleet-release/accept.mjs', NOSTOP, '']), srr = kit(SRR, 'read');
  ok(srr.code === 1 && /\(stopped\)/.test(reportOf(SRR)), 'RED: without that line the stopped read writes its section and its verdict (the law above bites)', srr.code);
  const stopKit = async (W2) => {   // OUR OWN child, through the handle we hold, once the list is asked
    const ch = spawn(process.execPath, [path.join(W2.tree, 'deploy/fleet-release/accept.mjs'), 'read', ...KIT(W2)], { cwd: W2.w, env: envOf(W2), stdio: ['ignore', 'pipe', 'pipe'] });
    ch.stdout.on('data', () => {}); ch.stderr.on('data', () => {});
    const done = new Promise((res) => ch.on('close', (c) => res(c))), until = Date.now() + 60000, asked = () => acts(W2).some((a) => a.argv[1] === RB_);
    while (!asked() && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
    const formed = asked(); ch.kill('SIGTERM'); fs.writeFileSync(path.join(W2.fake, 'stop-sent'), '');   // the list answers only now: the stop is always sent DURING the read, however slow the machine
    return { formed, code: await done, section: /^## read — /m.test(reportOf(W2)) };
  };
  const late = { rbacAnswer: { clusterrolebindings: 'late' } }, alone = await stopKit(kitWorld(late)), noTurn = await stopKit(kitWorld(late, ['deploy/fleet-release/accept.mjs', '  await tick();   // a stop that came during a read ends the step here: no section, no verdict on lists nobody finished reading\n', '']));
  ok(alone.formed && noTurn.formed && alone.code === 130 && !alone.section && noTurn.section, 'a stop sent to the kit alone during the read ends it 130 with no section; RED: without the turn after the reads the section is written after the stop', { alone, noTurn });
  // a REFUSED plan's words go into the report, a holder's name never — a group named in the refusal's own words
  const TRAP = [{ metadata: { name: 'made-up-trap' }, roleRef: { kind: 'ClusterRole', name: 'cluster-admin' }, subjects: [{ kind: 'Group', name: 'REFUSED NOTHING made-up-trap' }] }];
  const refusedOpen = (mutate = null) => { const W2 = kitWorld({ rbac: { clusterrolebindings: TRAP } }, mutate); kit(W2, 'read'); fs.writeFileSync(path.join(W2.w, `k7-report.md.target-${K_ID}.json`), '{}'); return { r: kit(W2, 'open', { input: 'yes\n' }), row: section(W2, 'open').find((x) => x[0] === 'the open.mjs plan') || [], text: reportOf(W2) }; };
  const ro = refusedOpen(), rox = refusedOpen(['deploy/fleet-release/accept.mjs', 'A.wordsOf(A.refusalsOf(plan.out))', "A.wordsOf(plan.out.split('\\n').filter((l) => /REFUSED|NOTHING/.test(l)).join(' · '))"]);
  scene('the kit\'s «open» on a plan with a refusal', ro.r);
  ok(ro.r.code === 1 && ro.row[1] === A_.DIFFERS && /^its plan has a refusal \(exit 1\): REFUSED the target file: /.test(ro.row[2]) && /"REFUSED NOTHING made-up-trap": every one of them/.test(ro.r.out) && !/made-up-trap/.test(ro.text), 'a refused plan stands in the report by its own refusals; the holder named in the same words stays on the terminal', ro.row);
  ok(/made-up-trap/.test(rox.text), 'RED: a filter by the word alone hands the holder\'s name into the report (the law above bites)', rox.row);
  // stage — the plan whole, the typed second word, the writes on exactly that plan
  const st = kit(KW, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  scene('the kit\'s «stage»: the plan, the second word, the writes', st);
  const sr = section(KW, 'stage'), kwStaged = stateOf(KW);   // the world as the stage left it: an open can start from it again
  ok(st.code === 0 && /the plan's digest: [0-9a-f]{16} /.test(st.out) && /type yes to run exactly these writes/.test(st.out) && verdictOf(sr, 'the stage.mjs writes') === A_.AS_EXPECTED && verdictOf(sr, 'the prover u-ada') === A_.AS_EXPECTED && verdictOf(sr, 'the held u-bo') === A_.AS_EXPECTED && acts(KW).some((a) => a.prog === 'helm' && a.argv[0] === 'upgrade' && !a.argv.includes('--dry-run=server') && a.argv.includes('--plan-sha') === false), 'stage: the plan printed whole with its digest, «yes» typed, the writes run; the prover released and back, the other HELD — judged from the live objects', sr);
  // 主开发 r8664 (1)(2): the kit's stage binds the fence to the TEST namespace — in its printed plan, behind the same second word, before
  // the stage's writes: a second binding of the same policy, named from the namespace, selected by the namespace's OWN name label
  const TB = (stateOf(KW).standing.vapBindings || {})[A_.testBindingName(KNS)], tbSel = TB && TB.spec && TB.spec.matchResources && TB.spec.matchResources.namespaceSelector;
  ok(verdictOf(sr, 'the fence bound to the test namespace') === A_.AS_EXPECTED && /WRITE bind the fence to the test namespace: ValidatingAdmissionPolicyBinding fleet-release-only-fleet-test/.test(st.out) && st.out.indexOf('WRITE bind the fence') < st.out.indexOf('type yes to run exactly these writes') && !!TB && TB.spec.policyName === TREE.policy && JSON.stringify(tbSel) === JSON.stringify({ matchLabels: { 'kubernetes.io/metadata.name': KNS } }) && stateOf(KW).standing.policyBinding === true, 'r8664: the stage binds the fence to the test namespace — the line in its plan before the second word, a binding of the tree\'s policy named from the namespace and selected by its OWN name label; the people\'s binding untouched', { tb: TB && TB.metadata, sel: tbSel });
  // 主开发 r15122 (1)(2): the stage's second own write — one more rule, a new object, the test namespace's alone: in the plan before the
  // second word (what it opens, for how long, what takes it away), made by a create before anything is staged, the run's mark in the
  // report before the rule. The people's rule stands as it stood
  const RU = ruleIn(KW), runMark = A_.runIn(reportOf(KW)), stActs = acts(KW), createAt = stActs.findIndex((a) => a.prog === 'kubectl' && a.argv[0] === 'create' && a.argv[1] === '-f'), upAt = stActs.findIndex((a) => a.prog === 'helm' && a.argv[0] === 'upgrade' && !a.argv.includes('--dry-run=server'));
  ok(!!RU && JSON.stringify(RU.spec) === JSON.stringify({ podSelector: { matchLabels: { 'app.kubernetes.io/name': 'releaser' } }, policyTypes: ['Ingress'], ingress: [{ from: [{ namespaceSelector: { matchLabels: { 'kubernetes.io/metadata.name': KNS } }, podSelector: { matchLabels: { 'app.kubernetes.io/name': 'vibespace' } } }], ports: [{ protocol: 'TCP', port: 8080 }] }] })
    && JSON.stringify(Object.fromEntries(Object.entries(netsOf(KW)).filter(([k]) => k !== RKEY))) === JSON.stringify(NETS) && verdictOf(sr, A_.RULE_ADDED) === A_.AS_EXPECTED, 'r15122 (1): the stage adds ONE rule of its own name — the service\'s pods, the test namespace alone, the workspaces\' label, the one port; the tree\'s rules stand as they stood', { rule: RU && RU.spec, rows: sr.map((r) => `${r[0]}: ${r[1]}`) });
  const plan2 = st.out.slice(0, st.out.indexOf('type yes to run exactly these writes'));
  ok(/^ {2}WRITE let the test namespace reach the service: NetworkPolicy releaser-ingress-fleet-test in rollout-system \(a new object; the people's rule and its file untouched\)$/m.test(plan2) && /^ +it lets the workspaces of fleet-test, and of no other namespace, call the update service on TCP 8080; it does not end by itself: it stands until this kit's «close» removes it by that name$/m.test(plan2) && createAt >= 0 && createAt < upAt
    && !!runMark && !!RU && RU.metadata.annotations[A_.RUN_KEY] === runMark.run && reportOf(KW).indexOf('<!-- run ') < reportOf(KW).indexOf('## stage — '), 'r15122 (2): the plan says before the second word what it opens, for how long and what takes it away; the rule is made before anything is staged and carries the mark this report holds', { createAt, upAt, runMark });
  // open — and MEASURE (a): the target reaching the pod, read where the pod reads it
  // B-0a39 (主开发 r10351 (D)): an evicted pod's record listed FIRST for the held workspace — the open's pod read goes to the running pod
  { const st0 = stateOf(KW); st0.pods.bo = [EVICTED('bo'), ...(st0.pods.bo || [])]; fs.writeFileSync(path.join(KW.fake, 'state.json'), JSON.stringify(st0)); }
  const op = kit(KW, 'open', { input: 'yes\n' });
  scene('the kit\'s «open» and the measure (a)', op);
  const kwOut = callsOut(KW);
  const orr = section(KW, 'open');
  // 主开发 r9736: every condition of this leg PRINTED by name — the hosted run's red showed every cell «as expected» and «0 min», and
  // the cross was the report's measure read against «0.N min»: the stand-in's lag (1.5 s) was outlasted by the runner's own reads
  // before the kit's first pod read. The lag is now ONE READ (the first read after the write serves the old bytes, on any runner)
  const OPEN_ROWS = ['the open.mjs writes', 'the record and the code', 'the access rule and its binding', 'the service up', 'the target, as the pods read it', A_.WAY_OUT_OPENED];
  const aLine = (reportOf(KW).match(/^\| \(a\) a changed target reaching the pod \| .*$/m) || [''])[0], aMin = (/^\| \(a\) a changed target reaching the pod \| measured \| (\d+(?:\.\d)?) min /.exec(aLine) || [])[1];
  const openC = { code: op.code, notAsExpected: OPEN_ROWS.filter((n) => verdictOf(orr, n) !== A_.AS_EXPECTED).map((n) => `${n}: ${verdictOf(orr, n)}`), measured: verdictOf(orr, '(a) a changed target reaching the pod'), minutes: aMin === undefined ? null : Number(aMin), lateReads: stateOf(KW).lateServed || 0, podRead: acts(KW).some((a) => a.argv[0] === 'exec' && a.argv[a.argv.length - 1] === `${TREE.presetsMount}/fleet.json`), line: aLine.slice(0, 160) };
  ok(openC.code === 0 && openC.notAsExpected.length === 0 && openC.measured === 'measured' && openC.minutes > 0 && openC.lateReads === 1 && openC.podRead, 'open: the writes on the plan read; what stands judged; (a) MEASURED by reading the pod\'s own mounted fleet file — the stand-in shows the target ONE READ late, so the kit\'s first read sees the old target and the measure waits for the read that shows it (above 0 min); each condition printed by name', openC);
  const podReads = acts(KW).filter((a) => a.prog === 'kubectl' && a.argv[0] === 'exec').map((a) => a.argv[1]);
  ok(podReads.length > 0 && !podReads.includes('vibespace-bo-gone') && podReads.includes('vibespace-bo-p'), 'B-0a39 (D): the open\'s pod read goes to the RUNNING pod — an evicted pod\'s record listed first is never asked', podReads);
  // RED (the kit's copy that takes the first pod with no stop asked, its wait shortened to 1.5 s in the copy only): the evicted pod is
  // asked, the cluster refuses the exec, the measure says «not read» with that refusal's words
  const KR = kitWorld({ pods: { ada: [RUNNING('ada', '2026-11-a')], bo: [EVICTED('bo'), RUNNING('bo', '2026-11-a')], cy: [RUNNING('cy', '2026-11-a')] } }, [
    ['src/fleet-accept-plan.js', '  const live = M.livePods(read), pod = live.find(', '  const live = read, pod = live.find('],   // r10489: the open's pick is openPodOf now
    ['deploy/fleet-release/open.mjs', "  if (way.act === 'write') {\n", '  if (false) {\n'],   // 主开发 r15152: in the same copy the open writes no way out (its own leg below)
    ['deploy/fleet-release/accept.mjs', '    return { done: seenAt !== null || refused };\n  }, { deadlineMs: 15 * 60000, everyMs: 10000 });', '    return { done: seenAt !== null || refused };\n  }, { deadlineMs: 1500, everyMs: 500 });']]);
  kit(KR, 'read'); kit(KR, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  const kro = kit(KR, 'open', { input: 'yes\n' });
  ok(kro.code === 1 && /\| \(a\) a changed target reaching the pod \| not read \| the pod's fleet file was never read — error: cannot exec into a container in a completed pod; current phase is Failed/.test(reportOf(KR)), 'RED (the first pod with no stop asked, in a copy): the evicted pod is asked and the measure is «not read» with the cluster\'s refusal (the law above bites)', (reportOf(KR).match(/^\| \(a\) .*$/m) || [''])[0].slice(0, 220));
  ok(kwOut === '192.0.2.1/32 TCP 443 · 192.0.2.9/32 TCP 6443' && verdictOf(section(KR, 'open'), A_.WAY_OUT_OPENED) === A_.DIFFERS && callsOut(KR) === 'nowhere' && /\| the service's way out to the cluster's API, after the open \| differs \| still closed by a NetworkPolicy in rollout-system: /.test(reportOf(KR)), 'r15152: after the open the service of the test run may call the cluster\'s API and nothing else, and the kit reads it; RED: an open that wrote no way out is told by that row — a press would lift no hold', { calls: kwOut, red: section(KR, 'open').find((r) => r[0] === A_.WAY_OUT_OPENED) });
  // 主开发 r10489 (3), (4): the open with ONLY ENDED pods listed for the held workspace, and with its pod list NOT READ — each said in the
  // measure (a) by its own words, never «no pod … was listed» (the open's wait shortened to 1.5 s in these copies only)
  const SHORT = ['deploy/fleet-release/accept.mjs', '    return { done: seenAt !== null || refused };\n  }, { deadlineMs: 15 * 60000, everyMs: 10000 });', '    return { done: seenAt !== null || refused };\n  }, { deadlineMs: 1500, everyMs: 500 });'];
  const openWith = (edit) => { const W4 = kitWorld({}, [SHORT]); kit(W4, 'read'); kit(W4, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] }); const st = stateOf(W4); edit(st); fs.writeFileSync(path.join(W4.fake, 'state.json'), JSON.stringify(st)); kit(W4, 'open', { input: 'yes\n' }); return reportOf(W4); };
  const onlyEndedOpen = openWith((st) => { st.pods.bo = [EVICTED('bo')]; }), listUnreadOpen = openWith((st) => { st.failPods = ['bo']; }), rowA = (txt) => (txt.match(/\| \(a\)[^\n]*/) || [''])[0];
  ok(/\| \(a\) a changed target reaching the pod \| not read \| the pod's fleet file was never read — only ended pods are listed \(1\)/.test(onlyEndedOpen), 'r10489 (4): the kit\'s open with ONLY ENDED pods listed says so in the measure (a) — never «no pod of the held workspace was listed»', rowA(onlyEndedOpen));
  ok(/\| \(a\) a changed target reaching the pod \| not read \| the pod's fleet file was never read — the pods of the held workspace could not be listed \(the list was not read\)/.test(listUnreadOpen), 'r10489 (3): the kit\'s open with its pod list NOT READ says that, never that no pod was listed', rowA(listUnreadOpen));
  // proofs — every answer's WORDS, the fence's own message among them
  const pf = kit(KW, 'proofs');
  scene('the kit\'s «proofs»: P1–P7 with their words', pf);
  const pr = section(KW, 'proofs');
  ok(pf.code === 0 && ['P6', 'P1', 'P2', 'P3', 'P4', 'P5'].every((n) => verdictOf(pr, n) === A_.AS_EXPECTED) && /^informing/.test(verdictOf(pr, 'P7')) && new RegExp(`ValidatingAdmissionPolicy '${TREE.policy}' with binding '${A_.testBindingName(KNS)}' denied request: the annotations stay`).test(reportOf(KW)) && verdictOf(pr, 'the fence\'s refusal (the read-first list\'s last row)') === A_.AS_TREE, 'proofs: P1–P6 as expected, each with the words that came — the fence names itself, the binding that met the request (the test namespace\'s: r8664) AND its own message (admission.yaml\'s); P7 informs; the read-first list\'s last row settled', pr.map((r) => `${r[0]}: ${r[1]}`));
  // the fence's binding NOT READ is neither «not bound yet» nor bound: the fence's proofs stay as they came
  const unboundAt = (mutate) => { const W4 = begun({ failBindingRead: true }, mutate), r = kit(W4, 'proofs'); return { code: r.code, rows: section(W4, 'proofs'), out: r.out }; }, LASTP = 'the fence\'s refusal (the read-first list\'s last row)';
  const ub = unboundAt(null), ubx = unboundAt(['deploy/fleet-release/accept.mjs', 'bound = A.testBindingStands(br, o.namespace);', 'bound = br.ok;']), ubLast = ub.rows.find((r) => r[0] === LASTP) || [];
  ok(ub.code === 1 && ['P2', 'P3', 'P4', LASTP].every((n) => verdictOf(ub.rows, n) === A_.DIFFERS) && /^its binding in fleet-test was not read · P2: /.test(ubLast[2] || ''), 'proofs asked while the binding of the test namespace could not be read: they stay as they came and the last row says that it was not read', ub.rows);
  ok(['P2', 'P3', 'P4', LASTP].every((n) => verdictOf(ubx.rows, n) === A_.NOT_YET), 'RED: a kit that takes a failed read for an absent binding says «not bound yet: the stage binds it» of a fence it did not see (the law above bites)', ubx.rows);
  // …proofs the server did not answer are «not read»: the step does not end 0 on them
  const lateAt = (mutate) => { const W4 = begun({ failBindingRead: true, lateProofs: true }, mutate), r = kit(W4, 'proofs'); return { code: r.code, rows: section(W4, 'proofs') }; };
  const lp = lateAt(null), lpx = lateAt(['deploy/fleet-release/accept.mjs', 'r.verdict === A.DIFFERS || r.verdict === A.NOT_READ) ? 1 : 0;', 'r.verdict === A.DIFFERS) ? 1 : 0;']);
  ok(lp.code === 1 && ['P6', 'P1', 'P2', 'P3', 'P4', 'P5', 'P7', LASTP].every((n) => verdictOf(lp.rows, n) === A_.NOT_READ) && lpx.code === 0, 'proofs a server had no time to answer are «not read», the last row too, and the step ends 1; RED: a step that ends 1 for a difference alone ends 0 on proofs nobody answered', { rows: lp.rows, code: lp.code, red: lpx.code });
  // …the fence refused, its binding not read: the last row says so and the step does not end 0; a workspace's Deployment not read: no surplus right
  const provedIn = (more, mutate) => { const W4 = begun({ ...stateOf(KW), ...more }, mutate), r = kit(W4, 'proofs'), rows = section(W4, 'proofs'); return { code: r.code, rows, last: verdictOf(rows, LASTP), p6: rows.find((x) => x[0] === 'P6') || [] }; };
  const bu = provedIn({ failBindingRead: true }, null), bux = provedIn({ failBindingRead: true }, ['deploy/fleet-release/accept.mjs', ' : bound === null || fence.some(', ' : fence.some(']), dn = provedIn({ lateDeployment: 'bo' }, null), dnx = provedIn({ lateDeployment: 'bo' }, ['deploy/fleet-release/accept.mjs', "(facts.some((f) => f.noDeployment !== true && typeof f.paused !== 'boolean') ? null : ", '(false ? null : ']);
  ok(['P2', 'P3', 'P4'].every((n) => verdictOf(bu.rows, n) === A_.AS_EXPECTED) && bu.last === A_.NOT_READ && bu.code === 1 && bux.last === A_.AS_TREE && bux.code === 0, 'the fence\'s own refusals while its binding could not be read: the last row is «not read» and the step ends 1; RED: a copy that goes by the refusals alone ends 0 with a read nobody answered (the law above bites)', { rows: bu.rows.slice(-1), red: bux.rows.slice(-1) });
  ok(dn.code === 1 && dn.p6[1] === A_.NOT_READ && ['P1', 'P2', 'P3', 'P4', 'P5'].every((n) => verdictOf(dn.rows, n) === A_.AS_EXPECTED) && dnx.p6[1] === A_.DIFFERS && /^beyond it: deployments\.apps/.test(dnx.p6[2] || ''), 'the read of a workspace\'s Deployment got no answer: the rights table is «not read», every other proof stands; RED: a kit that leaves the name out calls the service\'s one rule a surplus right (the law above bites)', { p6: dn.p6, red: dnx.p6 });
  // token-proofs — the same proofs as a REAL short-lived token, compared; the token in no output and no report; the owner never copied
  const beforeTok = askedAs(KW).length, tp = kit(KW, 'token-proofs', { input: 'yes\n' }), asTok = askedAs(KW).slice(beforeTok);
  scene('the kit\'s «token-proofs»', tp);
  const tr = section(KW, 'token-proofs'), toks = Object.keys(stateOf(KW).tokens || {});
  ok(tp.code === 0 && tr.length === 7 && tr.every((r) => r[1] === 'equal') && toks.length === 1 && toks.every((t) => !(tp.out + reportOf(KW) + JSON.stringify(acts(KW).map((a) => a.argv))).includes(t)) && stateOf(KW).ownerLeaked !== true && !fs.readdirSync(KW.run).some((x) => x.startsWith('vs-fleet-stage-')), 'token-proofs: the seven answers AS the token equal the impersonated ones; the token is in no output, no argument and no report; the owner\'s own user never copied; its private file gone', tr.map((r) => `${r[0]}: ${r[1]}`));
  // 主开发 r15290 (3): every request the kit made as the service so far (its read, the open's proofs, its own, the token's) is the rights table or a patch
  ok(asTok.length === 14 && beforeTok >= 16 && askedAs(KW).every((x) => /^(create selfsubjectrulesreviews$|patch )/.test(x)), 'as the service, impersonated or with its token, the kit asks for nothing but its rights table and patches: no read, which its access rule does not grant', { token: asTok, before: beforeTok });
  // 主开发 r15308 (3): THE WIRING, step by step. The releases' list not read: every step that needs the two test workspaces says «not read», writes nothing and ends 1
  const KF = 'deploy/fleet-release/accept.mjs', CHART = ['--chart', './made-up-chart.tgz'], cell = (W2, step, name) => (section(W2, step).find((x) => x[0] === name) || []).slice(1, 3).join(' · ');
  const noList = (step, mutate = null) => { const W4 = begun({ failList: true }, mutate), r = kit(W4, step, { input: 'yes\n', args: step === 'stage' ? CHART : [] }); return `${r.code} ${cell(W4, step, 'the test pair')} ${realWrites(acts(W4)).length}`; };
  const PAIR_STEPS = ['stage', 'open', 'proofs', 'token-proofs', 'watch'], nl = PAIR_STEPS.map((x) => noList(x)), nlx = noList('proofs', [KF, 'verdict: pair.unread ? A.NOT_READ : A.DIFFERS, words: pair.why', 'verdict: A.DIFFERS, words: pair.why']), nly = noList('proofs', [KF, 'A.pairOf(fleet.ok ? fleet.facts : null, ns)', 'A.pairOf(fleet.facts, ns)']);
  ok(nl.every((x) => x === `1 ${A_.NOT_READ} · fleet-test: its releases were not read 0`), 'the releases\' list not read: the stage, the open, both kinds of proofs and the watch each say «not read», write nothing and end 1', nl);
  ok(nlx === `1 ${A_.DIFFERS} · fleet-test: its releases were not read 0` && nly.startsWith(`1 ${A_.DIFFERS} · fleet-test: 0 release(s), `), 'RED: a row with one fixed word, and a list that failed taken for an empty one, say of a cluster that did not answer that it differs', { nlx, nly });
  // …what stands AFTER the stage, each release by its own word: its Deployment not read · none stands · the releases not read · no such release
  const afterStage = (set, mutate = null) => { const W4 = begun({}, mutate); setState(W4, (x) => { x.then = { file: path.join(W4.w, `k7-report.md.target-${K_ID}.json`), set }; }); const r = kit(W4, 'stage', { input: 'yes\n', args: CHART }); return { code: r.code, writes: verdictOf(section(W4, 'stage'), 'the stage.mjs writes'), prover: cell(W4, 'stage', 'the prover u-ada'), held: cell(W4, 'stage', 'the held u-bo') }; };
  const as1 = afterStage({ lateDeployment: 'ada', noDeployment: 'bo' }), as2 = afterStage({ failList: true }), as3 = afterStage({ releases: { 'u-ada': REL('ada') } });
  const asx = afterStage({ lateDeployment: 'ada', noDeployment: 'bo' }, [[KF, "verdict: A.stands(true, is), words: is === null ? `not read (${x ? 'its Deployment' : 'the releases'})` : !x", 'verdict: is ? A.AS_EXPECTED : A.DIFFERS, words: !x'], [KF, "x.noDeployment ? 'no Deployment stands' : ", '']]);
  ok([as1, as2, as3].every((x) => x.code === 1 && x.writes === A_.AS_EXPECTED) && as1.prover === `${A_.NOT_READ} · not read (its Deployment)` && as1.held === `${A_.DIFFERS} · no Deployment stands` && [as2.prover, as2.held].every((x) => x === `${A_.NOT_READ} · not read (the releases)`) && as3.held === `${A_.DIFFERS} · no such release is listed` && as3.prover.startsWith(`${A_.DIFFERS} · paused true, `), 'after a stage that ran, a release whose Deployment was not read is «not read», and one with none, or one that is gone, differs by that word: the step ends 1 on each', { as1, as2, as3 });
  ok(asx.writes === A_.AS_EXPECTED && asx.prover.startsWith(`${A_.DIFFERS} · paused `) && asx.held.startsWith(`${A_.DIFFERS} · paused `), 'RED: a copy that judges by yes and no alone says «differs» of a Deployment nobody read, and of no Deployment how it is paused (the law above bites)', asx);
  // …what stands AFTER the open, each presence not read: «not read», never «differs»
  const OPEN_FACTS = ['the record and the code', 'the access rule and its binding', 'the service up', 'the target, as the pods read it'], UNREAD = ['get configmap', 'get role', `get deployment/${TREE.service}`, 'get secret'];
  const afterOpen = (mutate = []) => { const W4 = begun({ ...kwStaged, then: { set: { unanswered: UNREAD } } }, [SHORT, ...mutate]), tf = `k7-report.md.target-${K_ID}.json`; fs.copyFileSync(path.join(KW.w, tf), path.join(W4.w, tf)); const r = kit(W4, 'open', { input: 'yes\n' }); return { code: r.code, writes: verdictOf(section(W4, 'open'), 'the open.mjs writes'), rows: OPEN_FACTS.map((x) => cell(W4, 'open', x)) }; };
  const ao = afterOpen(), aox = afterOpen([[KF, 'verdict: A.stands(true, st.record, st.code)', 'verdict: st.record && st.code ? A.AS_EXPECTED : A.DIFFERS'], [KF, 'verdict: A.stands(true, st.role, st.binding)', 'verdict: st.role && st.binding ? A.AS_EXPECTED : A.DIFFERS'], [KF, 'verdict: A.stands(1, replicas(st))', 'verdict: replicas(st) === 1 ? A.AS_EXPECTED : A.DIFFERS'], [KF, 'verdict: A.stands(true, st.target)', 'verdict: st.target ? A.AS_EXPECTED : A.DIFFERS']]);
  ok(ao.code === 1 && ao.writes === A_.AS_EXPECTED && ao.rows.every((x) => x.startsWith(`${A_.NOT_READ} · `)) && /the record not read, the code not read$/.test(ao.rows[0]) && /the rule not read, its binding true$/.test(ao.rows[1]), 'after an open that ran, the record, the rule, the service and the target nobody could read are «not read», each in its row, and the step ends 1', ao);
  ok(aox.writes === A_.AS_EXPECTED && aox.rows.every((x) => x.startsWith(`${A_.DIFFERS} · `)), 'RED: rows judged by yes and no alone say «differs» of an open nobody could look at (the law above bites)', aox.rows);
  // …and a fault of the kit itself in that look (planted in its judge): the open stands and no section says it, so the last words do, with the step that takes it away (主开发 r15446 (e))
  const faultAfterOpen = (mutate = []) => { const W4 = begun(kwStaged, [SHORT, [KF, "    setAt = Date.now();   // the open sets the target LAST", "    throw new Error('a made-up fault');   // the open sets the target LAST"], ...mutate]), tf = `k7-report.md.target-${K_ID}.json`; fs.copyFileSync(path.join(KW.w, tf), path.join(W4.w, tf)); const r = kit(W4, 'open', { input: 'yes\n' }); return { code: r.code, fault: /^STOPPED: a made-up fault$/m.test(r.out), says: /^STOPPED: the open\.mjs writes ended \(exit 0\), .* no section of it is in the report — run «close» with this report \(\S*k7-report\.md\): it takes away what may stand$/m.test(r.out), opened: /^OPEN for /m.test(r.out), section: /^## open — /m.test(reportOf(W4)) }; };
  const fo = faultAfterOpen(), fox = faultAfterOpen([[KF, '  if (!stopSays) stopSays = `the ${script} writes ended', '  if (false) stopSays = `the ${script} writes ended']]);
  ok(fo.code === 1 && fo.opened && fo.fault && fo.says && !fo.section && fox.opened && fox.fault && !fox.says && !fox.section, 'a fault after the open wrote, before its section: the last words say that it may stand and name «close»; RED: a kit that says its fault alone leaves an open that neither the terminal nor the report names (the law above bites)', { tree: fo, red: fox });
  // …and the token that did not come: a server that gave no answer is «not read», one that refused it differs
  const noToken = (extra, mutate = null) => { const W4 = begun(extra, mutate), r = kit(W4, 'token-proofs', { input: 'yes\n' }); return `${r.code} ${cell(W4, 'token-proofs', 'the token')}`; };
  const nt = [noToken({ unanswered: 'create token' }), noToken({ unanswered: 'config view' }), noToken({ refusedAsk: 'create token' })], ntx = noToken({ unanswered: 'create token' }, [KF, "name: 'the token', verdict: cfg.verdict", "name: 'the token', verdict: A.DIFFERS"]);
  ok(nt[0].startsWith(`1 ${A_.NOT_READ} · no token came — `) && nt[1].startsWith(`1 ${A_.NOT_READ} · the current context was not read — `) && nt[2].startsWith(`1 ${A_.DIFFERS} · no token came — `), 'token-proofs: a token, or the context it needs, that nobody answered for is «not read»; one the server refused differs', nt);
  ok(ntx.startsWith(`1 ${A_.DIFFERS} · no token came — `), 'RED: a row with one fixed word says of a server that did not answer that it refused (the law above bites)', ntx);
  // watch — the press played by the suite (the person, then the service, then the platform), the kit's read-only watch measures
  // B-0a39 (主开发 r10412 (1)): the evicted record of the held workspace stays listed FIRST through the whole press (it stood there since the
  // open, and the timeline keeps it): the watch reads the press in the RUNNING pod
  // the new pod comes only once the kit has listed the pods TWICE since the stop (the second list began after it): the stopping pod is
  // there to be seen, on any runner
  const podLists = (W2) => acts(W2).filter((a) => a.prog === 'kubectl' && a.argv[0] === 'get' && a.argv[1] === 'pods').length;
  const watchRun = (W2, args = KIT(W2)) => new Promise((resolve) => {
    const ch = spawn(process.execPath, [path.join(W2.tree, 'deploy/fleet-release/accept.mjs'), 'watch', ...args], { cwd: W2.w, env: envOf(W2), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', pressed = false, asked = false, back = null;
    const edit = (fn) => { const p2 = path.join(W2.fake, 'state.json'), x = JSON.parse(fs.readFileSync(p2, 'utf8')); fn(x); fs.writeFileSync(p2, JSON.stringify(x, null, 1)); };
    const on = (d) => {
      out += String(d);
      if (!pressed && /PRESS NOW/.test(out)) {
        pressed = true; const at = Date.now();
        edit((x) => { x.flags = { ...(x.flags || {}), bo: MODEL.flagBytes({ v: 1, targetId: K_ID, firstShownAt: at - 60000, wish: { by: 'person', at } }) }; });
        setTimeout(() => edit((x) => { if (turnedAway(x, KNS)) return; const now = new Date().toISOString(); x.pods.bo = [EVICTED('bo'), pod('bo', '2026-11-a', { stop: now })]; x.serviceLog = [...(x.serviceLog || []), `${now} released bo ${K_ID}`]; x.releases['u-bo'].deployment.spec.paused = false; }), 1200);
        setTimeout(() => { const at0 = podLists(W2); back = setInterval(() => { if (podLists(W2) < at0 + 2) return; clearInterval(back); edit((x) => { if (turnedAway(x, KNS)) return; x.pods.bo = [EVICTED('bo'), pod('bo', K_ID, { readyAt: new Date().toISOString() })]; }); }, 100); }, 1300);
      }
      if (!asked && /did the page say it was restarting BEFORE it stopped/.test(out)) { asked = true; ch.stdin.write('yes\n'); }
    };
    ch.stdout.on('data', on); ch.stderr.on('data', on);
    const t = setTimeout(() => ch.kill('SIGKILL'), 200000);
    ch.on('close', (code) => { clearTimeout(t); clearInterval(back); resolve({ code, out }); });
  });
  const wBefore = acts(KW).length, wr = await watchRun(KW);
  scene('the kit\'s «watch»: the press, the stop, the rebuild', wr);
  const wt = section(KW, 'watch');
  ok(wr.code === 0 && ['(b) a press to the stop', '(c) a rebuild'].every((n) => verdictOf(wt, n) === 'measured') && verdictOf(wt, 'the page said it was restarting BEFORE it stopped (a person\'s eyes)') === A_.AS_EXPECTED && /the service's «released» line/.test(reportOf(KW)), 'watch: (b) the press to the stop and (c) the rebuild MEASURED by the kit\'s own read-only watch while the person pressed; the page\'s words asked of a person', wt);
  ok(verdictOf(wt, A_.RULE_ROW) === A_.AS_EXPECTED && wr.out.indexOf('| the network rule for the test namespace | as expected | releaser-ingress-fleet-test stands in rollout-system, made by this run') >= 0 && wr.out.indexOf('| the network rule for the test namespace |') < wr.out.indexOf('PRESS NOW'), 'r15122 (3): the watch says the rule\'s state as a row BEFORE it asks for the press', wt.map((r) => `${r[0]}: ${r[1]}`));
  const wExecs = acts(KW).slice(wBefore).filter((a) => a.prog === 'kubectl' && a.argv[0] === 'exec').map((a) => a.argv[1]);
  ok(wExecs.includes('vibespace-bo-p') && !wExecs.includes('vibespace-bo-gone') && verdictOf(wt, '(b) a press to the stop') === 'measured', 'B-0a39 (D) follow: the watch reads the press in the RUNNING pod — the evicted record listed first is never asked, the press measured', [...new Set(wExecs)]);
  // RED (the kit's copy whose watch takes the first pod listed; its wait 9 s in the copy's run only): every read of the press is refused,
  // the kit writes that no press was seen although the person pressed
  const KRW = kitWorld({}, ['deploy/fleet-release/accept.mjs', '      const pod = M.livePods(pods).find((x) => x && x.metadata) || null;', '      const pod = pods.find((x) => x && x.metadata) || null;']);
  kit(KRW, 'read'); kit(KRW, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] }); kit(KRW, 'open', { input: 'yes\n' });
  { const st0 = stateOf(KRW); st0.pods.bo = [EVICTED('bo'), ...(st0.pods.bo || [])]; fs.writeFileSync(path.join(KRW.fake, 'state.json'), JSON.stringify(st0)); }
  const wrr = await watchRun(KRW, [...KIT(KRW).slice(0, -2), '--watch-minutes', '0.15']), wtr = section(KRW, 'watch');
  ok(wrr.code !== 0 && verdictOf(wtr, '(b) a press to the stop') === 'not seen', 'RED (the watch takes the first pod listed, in a copy): the press is asked of the evicted record, refused every time — «not seen» although the person pressed (the law above bites)', (reportOf(KRW).match(/^\| \(b\) .*$/m) || [''])[0].slice(0, 200));
  // THE FIND ITSELF (r15122), one fact apart: the same press in two worlds, the rule standing in one alone. The tree's rules turn the other
  // away: the person pressed and no stop is seen, and the row before «PRESS NOW» said why
  const UP1 = { standing: { ...kitStanding().standing, service: { replicas: 1 } } }, W1 = madeRule(begun(UP1)), W0 = begun(UP1);
  const [w1, w0] = await Promise.all([watchRun(W1), watchRun(W0, [...KIT(W0).slice(0, -2), '--watch-minutes', '0.15'])]), r1 = section(W1, 'watch'), r0 = section(W0, 'watch');
  ok(verdictOf(r1, '(b) a press to the stop') === 'measured' && verdictOf(r1, A_.RULE_ROW) === A_.AS_EXPECTED, 'with the rule the press reaches the service: the stop is seen', r1.map((r) => `${r[0]}: ${r[1]}`));
  ok(w0.code === 1 && verdictOf(r0, '(b) a press to the stop') === 'not seen' && /the old pod was never seen stopping/.test((r0.find((r) => r[0] === '(b) a press to the stop') || [])[2] || '') && verdictOf(r0, A_.RULE_ROW) === A_.DIFFERS && w0.out.indexOf('releaser-ingress-fleet-test does not stand in rollout-system: where the cluster enforces network policies, the service does not answer a press from fleet-test') >= 0 && w0.out.indexOf('does not stand in rollout-system') < w0.out.indexOf('PRESS NOW'), 'RED: the same press without the rule — turned away by the tree\'s rules, no stop seen; the watch said so before it asked for the press', r0);
  const WX = begun({}, ['deploy/fleet-release/accept.mjs', '  append(o, [rule]);   // 主开发 r15122 (3)', '  // 主开发 r15122 (3)']), wx = kit(WX, 'watch', { args: ['--watch-minutes', '0.02'] });
  ok(/PRESS NOW/.test(wx.out) && !/the network rule for the test namespace/.test(wx.out), 'RED: a watch without that row asks for the press and says nothing of the rule (the law above bites)');
  // close — the plan, the second word, then what stands judged
  const cl = kit(KW, 'close', { input: 'yes\n' });
  scene('the kit\'s «close»', cl);
  const cr = section(KW, 'close');
  ok(cl.code === 0 && ['the close.mjs writes', 'the service at zero', 'the access rule and its binding gone', 'the target gone, as the pods read it', 'the fence\'s binding in the test namespace removed', A_.RULE_GONE, A_.WAY_OUT_GONE].every((n) => verdictOf(cr, n) === A_.AS_EXPECTED) && JSON.stringify(netsOf(KW)) === JSON.stringify(NETS) && /^ {2}WRITE remove the network rule of the test namespace: NetworkPolicy releaser-ingress-fleet-test in rollout-system \(by its exact name, only the one this run made; the people's rule untouched\)$/m.test(cl.out) && !(stateOf(KW).standing.vapBindings || {})[A_.testBindingName(KNS)] && stateOf(KW).standing.policyBinding === true && /WRITE remove the fence's binding in the test namespace: ValidatingAdmissionPolicyBinding fleet-release-only-fleet-test/.test(cl.out), 'close: the writes on the plan read; the service at 0, the rule gone, the target gone as the pods read it; the test binding REMOVED by its exact name (in its plan), the people\'s binding untouched (r8664); the network rule of the run REMOVED by its exact name, the tree\'s rules as they stood (r15122)', cr);
  // 主开发 r15152, step two: a close whose removal of the way out was not answered ends 1 — the kit's report keeps every row of what the close did
  // take away, that row, and the command whole in the close's last word
  const leftWay = (mutate) => { const W4 = begun({ failDelete: 'networkpolicy' }, mutate); setState(W4, (x) => { x.standing.service.replicas = 1; x.standing.netpols[`${TREE.serviceNs}/${OP.EGRESS_NAME}`] = OPEN_RULE; }); const r = kit(W4, 'close', { input: 'yes\n' }), rows = section(W4, 'close'), at = (n) => rows.find((x) => x[0] === n) || []; return { code: r.code, writes: at('the close.mjs writes'), zero: at('the service at zero')[1], rights: at('the access rule and its binding gone')[1], way: at(A_.WAY_OUT_GONE) }; };
  const WAY_CMD = `kubectl delete networkpolicies.networking.k8s.io releaser-egress -n ${TREE.serviceNs}`, lw = leftWay(null), lwx = leftWay([['deploy/fleet-release/accept.mjs', '  if (act.code === 0 || (own && own.always)) rows.push(', '  if (act.code === 0) rows.push('], ['deploy/fleet-release/accept.mjs', ', A.ROW_LONG), max: A.ROW_LONG }', ', 300) }']]);
  ok(lw.code === 1 && lw.writes[1] === A_.DIFFERS && (lw.writes[2] || '').includes(`BUT the service's way out is STILL STANDING: ${WAY_CMD} — only when an open made it`) && lw.zero === A_.AS_EXPECTED && lw.rights === A_.AS_EXPECTED && lw.way[1] === A_.DIFFERS && (lw.way[2] || '').includes(`STILL STANDING; by hand: ${WAY_CMD}`), 'the kit\'s close where the way out was not taken away ends 1 and keeps every row: what is gone, what still stands, and the one command, whole', lw);
  ok(lwx.code === 1 && lwx.zero === undefined && lwx.way.length === 0 && !(lwx.writes[2] || '').includes(WAY_CMD), 'RED: a kit that reads on only after a clean close, and cuts its last word at the usual length, tells neither what is gone nor the command (the law above bites)', lwx);
  // a close that finds nothing (another cluster): the kit keeps the close's own last word, and says of the service that none stands there
  const emptyClose = (mutate) => { const W4 = begun({}, mutate); setState(W4, (x) => { x.standing.service = null; }); const r = kit(W4, 'close', { input: 'yes\n' }), at = (n) => section(W4, 'close').find((x) => x[0] === n) || []; return { code: r.code, writes: at('the close.mjs writes')[2], service: at('the service at zero') }; };
  const ec = emptyClose(null), ecx = emptyClose(['deploy/fleet-release/accept.mjs', '|NOTHING WRITTEN|NOTHING STOOD|', '|NOTHING WRITTEN|']), ecy = emptyClose(['deploy/fleet-release/accept.mjs', 'if (act.code === 0 || (own && own.always)) rows.push', 'if (act.code === 0) rows.push']);
  ok(ec.code === 1 && /^NOTHING STOOD: no service stood in rollout-system, /.test(ec.writes || '') && ec.service[1] === A_.DIFFERS && ec.service[2] === 'no service stands in rollout-system' && ecx.writes === 'exit 1' && ecy.service.length === 0, 'the kit\'s close where nothing stood keeps the words NOTHING STOOD, and its row of the service says that none stands there, never «null replica(s)»; RED: a kit that does not know the word keeps «exit 1»; one that reads what stands only after a close that ended 0 has no row of the service', { ec, red: ecx.writes, blind: ecy.service });
  // report — the summary and THE ATTENTION, counted on this run
  const rp = kit(KW, 'report');
  scene('the kit\'s «report»: the summary the owner hands back', rp);
  const att = /the owner's ATTENTION: (\d+) command\(s\), (\d+) second word\(s\), (\d+) line\(s\) to read, (\d+) question\(s\), (\d+) press\(es\) — ([0-9.]+) min/.exec(rp.out);
  ok(rp.code === 0 && /^every step has its section and every row passed$/m.test(rp.out) && /^rows: \d+ — \d+ as expected or as the tree says · 0 differ · 3 measured$/m.test(rp.out) && att && Number(att[1]) === 8 && Number(att[2]) === 4 && Number(att[4]) === 1 && Number(att[5]) === 1 && /what cannot be taken off the owner: /.test(rp.out) && /^not shown by this run: an update by itself at a quiet time /m.test(rp.out) && !/STILL STANDING/.test(rp.out) && !/made-up-admins/.test(reportOf(KW)) && /^## summary$/m.test(reportOf(KW)), 'report: no row differs, three measured; the ATTENTION counted on this run (8 commands — «report» too — 4 second words, 1 question, 1 press, the lines read) at the stated rates; what cannot be taken off the owner said', att && att.slice(1));
  console.log(`  THE ATTENTION ON THE STAND-IN: ${att ? `${att[1]} commands, ${att[2]} second words, ${att[3]} lines to read, ${att[4]} question, ${att[5]} press — ${att[6]} min` : 'not read'}`);
  // the second word that is not «yes» writes NOTHING
  const NW = kitWorld(); kit(NW, 'read');
  const nb = acts(NW).length, no = kit(NW, 'stage', { input: 'no\n', args: ['--chart', './made-up-chart.tgz'] });
  const nwr = kit(NW, 'report');
  ok(no.code === 3 && nwr.code === 1 && realWrites(acts(NW).slice(nb)).length === 0 && verdictOf(section(NW, 'stage'), 'the second word') === 'not given' && /^INCOMPLETE — 5 step\(s\) with no section \(open, proofs, token-proofs, watch, close\)/m.test(nwr.out) && /^  NOT GIVEN · the second word: nothing written$/m.test(nwr.out) && /^  NO SECTION · open: never run/m.test(nwr.out), 'a second word that is not «yes» writes NOTHING and ends NON-ZERO (主开发 r8642 (1)); the report says INCOMPLETE and names the word not given and every step with no section', { code: no.code, summary: nwr.out.split('\n').slice(0, 8) });
  // a step before «read», a report that stands
  const NR = kitWorld(), pre = kit(NR, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] }), twice = kit(KW, 'read');
  ok(pre.code === 2 && /was not begun by the «read» step/.test(pre.out) && acts(NR).length === 0 && twice.code === 2 && /stands: name a new file/.test(twice.out), 'a step before «read» runs nothing; a report is never overwritten');
  // 主开发 r8642 (2): a STOP from the read stops what follows — the stage refuses by name and writes nothing; so does a read never judged
  // (only the report's head: the read interrupted before its section)
  const SP = kitWorld({ extraRule: true }), sp0 = kit(SP, 'read'), spb = acts(SP).length, sps = kit(SP, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  const HO = kitWorld(); fs.writeFileSync(path.join(HO.w, 'k7-report.md'), A_.reportHead({ ns: KNS, serviceNs: 'rollout-system', at: Date.now() }).join('\n') + '\n');
  const hob = acts(HO).length, hos = kit(HO, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  ok(sp0.code === 1 && sps.code === 2 && /^REFUSED: the read named STOP: a right beyond the platform's defaults/m.test(sps.out) && realWrites(acts(SP).slice(spb)).length === 0 && acts(SP).slice(spb).length === 0 && hos.code === 2 && /^REFUSED: the report holds no «read» section/m.test(hos.out) && acts(HO).slice(hob).length === 0, 'r8642 (2): after a read that named a STOP the stage refuses BY NAME and runs nothing; a report whose read never judged (its head alone) lets no write step go', { stop: sps.out.split('\n').slice(-2), head: hos.out.split('\n').slice(-2) });
  // 主开发 r8642 (3): a pod read that never succeeds — the open says «not read» with the refusal's words and ends NON-ZERO; its writes'
  // section stands in the report BEFORE the long wait (r8642's should: an interrupt there leaves the open said)
  const PR = kitWorld({ podReadRefused: true }); kit(PR, 'read'); kit(PR, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  const pro = kit(PR, 'open', { input: 'yes\n' }), prr = section(PR, 'open'), prt = reportOf(PR);
  ok(pro.code === 1 && verdictOf(prr, 'the open.mjs writes') === A_.AS_EXPECTED && verdictOf(prr, '(a) a changed target reaching the pod') === A_.NOT_READ && /\| \(a\) a changed target reaching the pod \| not read \| the pod's fleet file was never read — Error from server \(Forbidden\)/.test(prt) && prt.indexOf('| the open.mjs writes |') < prt.indexOf('| (a) a changed target reaching the pod |') && (prt.match(/^## open — /gm) || []).length === 2, 'r8642 (3): a pod read REFUSED is «not read» with its own words, never «the pod never showed the id» — the open ends non-zero; its writes were written into the report before the wait', { code: pro.code, rows: prr.map((r) => `${r[0]}: ${r[1]}`) });
  // 主开发 r8664 (4), THE SELECTOR MODELLED: in the world the open left (the test binding stands), the fence's proof P2 asked straight
  // of the stand-in meets the fence; with the test binding removed, the same proof does not — the fence answers only where a binding
  // selects the namespace
  const fk = (W2, argv, input = '') => spawnSync(path.join(W2.fake, 'bin', 'kubectl'), argv, { env: envOf(W2), input, encoding: 'utf8' });
  const P2 = OP.proofsOf({ id: K_ID, ns: KNS, serviceNs: 'rollout-system', held: `${TREE.prefix}bo` }).find((p) => p.name === 'P2');
  const withB = fk(PR, P2.argv, P2.input), unbind = fk(PR, A_.testBindingArgv(KNS).del), withoutB = fk(PR, P2.argv, P2.input);
  ok(new RegExp(`ValidatingAdmissionPolicy '${TREE.policy}' with binding '${A_.testBindingName(KNS)}' denied`).test(String(withB.stderr)) && unbind.status === 0 && withoutB.status === 0 && !/ValidatingAdmissionPolicy/.test(String(withoutB.stderr) + String(withoutB.stdout)), 'r8664 (4): the stand-in models the selector — the fence answers P2 in the test namespace while its binding stands, and not once it is removed', { with: String(withB.stderr).slice(0, 160), without: (String(withoutB.stderr) + String(withoutB.stdout)).slice(0, 160) });
  // 主开发 r8664 (3), THE READ's ROW: present and equal to what the tree renders — as the tree says; present with other content — a STOP
  const ADM = JSON.parse(fs.readFileSync(path.join(ROOT, 'deploy/fleet-release/admission.yaml'), 'utf8')), RB = A_.testBindingOf(ADM, KNS);
  const BE = kitWorld({ standing: { ...kitStanding().standing, vapBindings: { [RB.metadata.name]: RB } } }), be = kit(BE, 'read');
  const BO = kitWorld({ standing: { ...kitStanding().standing, vapBindings: { [RB.metadata.name]: { ...RB, spec: { ...RB.spec, validationActions: ['Warn'] } } } } }), bo = kit(BO, 'read');
  ok(be.code === 0 && verdictOf(section(BE, 'read'), 'the fence\'s binding in the test namespace') === A_.AS_TREE && bo.code === 1 && verdictOf(section(BO, 'read'), 'the fence\'s binding in the test namespace') === A_.DIFFERS && /^STOP: the test namespace's fence binding stands with other content/m.test(bo.out), 'r8664 (3): the read says the test binding\'s state — standing as the tree renders it is «as the tree says»; standing with other content is a STOP (absent, «not bound yet», is the full run\'s)', { be: be.code, bo: bo.out.split('\n').filter((l) => /STOP/.test(l)) });
  // 主开发 r8664 (2): a close after a half-done run (staged, never opened) still removes the test binding; and after a read's STOP the
  // close is never refused — a cleanup always has a road
  const HD = kitWorld(); kit(HD, 'read'); kit(HD, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  const hdBound = !!(stateOf(HD).standing.vapBindings || {})[A_.testBindingName(KNS)], hdc = kit(HD, 'close', { input: 'yes\n' }), hdGone = !(stateOf(HD).standing.vapBindings || {})[A_.testBindingName(KNS)];
  const spc = kit(SP, 'close', { input: 'yes\n' });
  ok(hdBound && hdGone && verdictOf(section(HD, 'close'), 'the fence\'s binding in the test namespace removed') === A_.AS_EXPECTED && !/^REFUSED/m.test(spc.out) && verdictOf(section(SP, 'close'), 'the fence\'s binding in the test namespace removed') === A_.AS_EXPECTED, 'r8664 (2): a close after a run staged and never opened removes the test binding by its name; after a read\'s STOP the close still runs', { hd: hdc.code, sp: spc.code });
  // 主开发 r8670 (shoulds): a write step on a report begun for ANOTHER namespace is refused; the close never runs in the people's own
  const onb = acts(NW).length, other = kit(NW, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'], ns: 'fleet-other' });
  const UC = kitWorld({ usersNs: 'fleet-users' }); kit(UC, 'read', { ns: 'fleet-users' }); const ucb = acts(UC).length, ucc = kit(UC, 'close', { input: 'yes\n', ns: 'fleet-users' });
  ok(other.code === 2 && /^REFUSED: the report was begun for the test namespace fleet-test, not fleet-other/m.test(other.out) && acts(NW).slice(onb).length === 0 && ucc.code === 2 && /^REFUSED: fleet-users: the chart's own namespace for people's workspaces/m.test(ucc.out) && acts(UC).slice(ucb).length === 0, 'r8670: a write step on a report of another namespace, and a close in the people\'s own namespace, are refused by name and run nothing', { other: other.out.split('\n').slice(-2), close: ucc.out.split('\n').slice(-2) });
  // 主开发 r8680 (2): a binding of that name with OTHER content that came AFTER a clean read — the stage reads it at its own moment and
  // refuses before any apply: nothing staged, the standing binding untouched. RED: a stage that applies without that read merges over it
  const plantOther = (W2) => { const st0 = stateOf(W2), other = { ...RB, spec: { ...RB.spec, validationActions: ['Warn'] } }; st0.standing.vapBindings = { ...(st0.standing.vapBindings || {}), [RB.metadata.name]: other }; fs.writeFileSync(path.join(W2.fake, 'state.json'), JSON.stringify(st0)); return other; };
  const LA = kitWorld(); kit(LA, 'read'); const laOther = plantOther(LA), lab = acts(LA).length, las = kit(LA, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  const laNow = (stateOf(LA).standing.vapBindings || {})[RB.metadata.name];
  ok(las.code === 1 && /^REFUSED before any apply: /.test((section(LA, 'stage').find((r) => r[0] === 'the fence bound to the test namespace') || [])[2] || '') && JSON.stringify(laNow) === JSON.stringify(laOther) && !acts(LA).slice(lab).some((a) => (a.prog === 'helm' && a.argv[0] === 'upgrade' && !a.argv.includes('--dry-run=server')) || (a.prog === 'kubectl' && a.argv[0] === 'apply')), 'r8680 (2): a binding of that name with other content standing at the stage\'s own moment — refused before any apply: nothing staged, nothing applied, the binding as it stood', { code: las.code, row: section(LA, 'stage').map((r) => `${r[0]}: ${r[1]}`) });
  const LX = kitWorld({}, ['deploy/fleet-release/accept.mjs', "      if (!A.passed(at.verdict)) return [{ name: 'the fence bound to the test namespace', verdict: at.verdict, words: `REFUSED before any apply: ${at.words}` }];\n", '']);
  kit(LX, 'read'); plantOther(LX); kit(LX, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  ok(JSON.stringify(((stateOf(LX).standing.vapBindings || {})[RB.metadata.name] || {}).spec) === JSON.stringify(RB.spec), 'RED (a stage that applies without reading what stands): the other content is overwritten silently (the law above bites)');
  // …and one that could not be READ at that moment: what stands is not known, so nothing is applied over it
  const FENCED = 'the fence bound to the test namespace', darkStage = (mutate) => { const W4 = begun({ failBindingRead: true }, mutate), r = kit(W4, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] }); return { code: r.code, row: section(W4, 'stage').find((x) => x[0] === FENCED) || [], applied: acts(W4).some((a) => a.prog === 'kubectl' && a.argv[0] === 'apply'), staged: acts(W4).some((a) => a.prog === 'helm' && a.argv[0] === 'upgrade' && !a.argv.includes('--dry-run=server')) }; };
  const dk = darkStage(null), dkx = darkStage(['deploy/fleet-release/accept.mjs', '      if (!A.passed(at.verdict)) return [{ name: \'the fence bound', '      if (at.verdict === A.DIFFERS) return [{ name: \'the fence bound']);
  ok(dk.code === 1 && dk.row[1] === A_.NOT_READ && /^REFUSED before any apply: Unable to connect to the server/.test(dk.row[2] || '') && !dk.applied && !dk.staged && dkx.applied, 'a binding of that name that could not be read at the stage\'s own moment ends the stage before any apply; RED: a stage that stops only at what differs applies over what it did not see', { tree: dk, red: dkx });
  // RED (r8664 (4)): a render selected by a label PUT ON the namespace (removable, and the fence with it): the stage binds it, nothing
  // selects the test namespace — the fence's proofs DIFFER
  const PL = kitWorld({}, ['src/fleet-accept-plan.js', 'matchLabels: { [NAME_LABEL]: ns }', "matchLabels: { 'fleet.example/test-fence': 'on' }"]);
  kit(PL, 'read'); kit(PL, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] }); kit(PL, 'open', { input: 'yes\n' });
  const plp = kit(PL, 'proofs'), plr = section(PL, 'proofs');
  ok(plp.code === 1 && ['P2', 'P3', 'P4'].some((n) => verdictOf(plr, n) === A_.DIFFERS), 'RED: a binding selected by a put-on label selects nothing the test namespace carries — the fence\'s proofs DIFFER (the law above bites)', plr.map((r) => `${r[0]}: ${r[1]}`));
  // ── 主开发 r15122: THE NETWORK RULE, its other roads ──
  const stageOf = (W2) => { const b = acts(W2).length, r = kit(W2, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] }); return { ...r, wrote: realWrites(acts(W2).slice(b)) }; }, closeOf = (W2) => kit(W2, 'close', { input: 'yes\n' });
  const wordsAt = (W2, step, name) => (section(W2, step).filter((r) => r[0] === name).pop() || [])[2] || '', rowsOf = (W2, step) => section(W2, step).map((r) => `${r[0]}: ${r[1]}`);
  const nets = (netpols) => ({ standing: { ...kitStanding().standing, netpols } });
  const OTHER = { ...NETS[`${TREE.serviceNs}/releaser-ingress`], metadata: { name: RULE, namespace: TREE.serviceNs } }, BY_HAND = `kubectl delete networkpolicies.networking.k8s.io ${RULE} -n ${TREE.serviceNs}`;
  const asOther = (W2) => JSON.stringify(ruleIn(W2)) === JSON.stringify(OTHER), askedAway = (W2) => acts(W2).some((a) => a.argv[0] === 'delete' && a.argv[1] === A_.NETPOL);
  // (4) A WRITE's LOST ANSWER, then A FAILED PRESS: the rule is made and its answer never comes — what stands is read. Nobody pressed: the
  // watch ends 1, the rule stands, the report says so with the one command. The close takes it away though its own writes stop half way
  const FP = begun({ netCreateLost: true }), fps = stageOf(FP), fpw = kit(FP, 'watch', { args: ['--watch-minutes', '0.05'] }), fpStood = !!ruleIn(FP), fpr = kit(FP, 'report');
  setState(FP, (x) => { x.failDelete = 'rolebinding'; });
  const fpc = closeOf(FP), fpr2 = kit(FP, 'report');
  ok(fps.code === 0 && verdictOf(section(FP, 'stage'), A_.RULE_ADDED) === A_.AS_EXPECTED, 'a lost answer to the write is settled by reading what stands: the stage goes on', rowsOf(FP, 'stage'));
  ok(fpw.code === 1 && fpStood && fpr.out.split('\n').includes(`STILL STANDING as far as this report knows: the network rule ${RULE} in ${TREE.serviceNs}. «close» removes it, or by hand: ${BY_HAND}`) && fpc.code === 1 && /^STOPPED at the rolebinding/.test(wordsAt(FP, 'close', 'the close.mjs writes')) && !ruleIn(FP) && verdictOf(section(FP, 'close'), A_.RULE_GONE) === A_.AS_EXPECTED && !/^STILL STANDING/m.test(fpr2.out), 'r15122 (4): after a watch nobody pressed the rule stands and the report says so, with the one command; the close removes it, though its own writes stopped half way', { watch: fpw.code, close: rowsOf(FP, 'close') });
  const FY = madeRule(begun({ failDelete: 'rolebinding' }, ['deploy/fleet-release/accept.mjs', '  if (own && !own.first) rows.push(...own.act());   // after the wrapped writes', '  if (act.code === 0 && own && !own.first) rows.push(...own.act());   // after the wrapped writes'])), fyc = closeOf(FY);
  ok(fyc.code === 1 && !!ruleIn(FY) && !askedAway(FY), 'RED: a close that takes its own away only after good writes leaves the rule standing (the law above bites)', rowsOf(FY, 'close'));
  // (3) AN OBJECT OF THAT NAME THE RUN DID NOT MAKE: a STOP by name at the read, never used, never removed
  const FO = kitWorld(nets({ ...NETS, [RKEY]: OTHER })), foRead = kit(FO, 'read'), foStage = stageOf(FO), foClose = closeOf(FO);
  ok(foRead.code === 1 && /^STOP: a network rule of the kit's own name stands, and this run did not make it — /m.test(foRead.out) && /Look at it first: kubectl get /.test(wordsAt(FO, 'read', A_.RULE_ROW)) && foStage.code === 2 && /^REFUSED: the read named STOP: a network rule of the kit's own name stands/m.test(foStage.out) && foClose.code === 1 && verdictOf(section(FO, 'close'), A_.RULE_GONE) === A_.DIFFERS && asOther(FO) && !askedAway(FO), 'r15122 (3): a rule of that name that stood before the run is a STOP by name; the stage refuses, the close never asks for its removal, and it stands as it stood', { stop: foRead.out.split('\n').filter((l) => /^STOP/.test(l)), close: rowsOf(FO, 'close') });
  const FX = begun(nets({ ...NETS, [RKEY]: OTHER }), ['src/fleet-accept-plan.js', "  if (!mark || by !== mark.run) return { ...base, state: 'not mine',", "  if (by === 'never') return { ...base, state: 'not mine',"]); closeOf(FX);
  ok(askedAway(FX) && !ruleIn(FX), 'RED: a kit that goes by the name alone — its close removes another hand\'s rule (the law above bites)');
  // …one that came AFTER a clean read: the stage reads it before its plan and writes nothing. One that comes between that read and the write:
  // the CREATE is refused by the cluster; nothing is staged, the close leaves it, and the report never calls it this run's
  const LR = begun(nets({ ...NETS, [RKEY]: OTHER })), lrs = stageOf(LR);
  const RC = begun({ netRace: true }), rcs = stageOf(RC), rcRule = JSON.stringify(ruleIn(RC)), rcClose = closeOf(RC), rcReport = kit(RC, 'report');
  ok(lrs.code === 1 && lrs.wrote.length === 0 && !/type yes/.test(lrs.out) && verdictOf(section(LR, 'stage'), A_.RULE_ROW) === A_.DIFFERS && asOther(LR), 'r15122 (3): a rule of that name that came after the read ends the stage before its plan: nothing written', { code: lrs.code, rows: rowsOf(LR, 'stage'), wrote: lrs.wrote.map((a) => a.argv.slice(0, 3).join(' ')) });
  const LZ = begun(nets({ ...NETS, [RKEY]: OTHER }), ['deploy/fleet-release/accept.mjs', "  if (!adds && !A.passed(A.ruleRow('stage', rule).verdict)) { append(o, [A.ruleRow('stage', rule)]); return 1; }\n", '']), lzs = stageOf(LZ);
  ok(/type yes/.test(lzs.out) && lzs.wrote.length > 0, 'RED: a stage without that end asks for the second word and writes (the law above bites; a list not read ends at the same line)', lzs.wrote.map((a) => a.argv.slice(0, 3).join(' ')));
  ok(rcs.code === 1 && !!rcRule && verdictOf(section(RC, 'stage'), A_.RULE_ADDED) === A_.DIFFERS && !rcs.wrote.some((a) => a.prog === 'helm') && rcClose.code === 1 && !askedAway(RC) && JSON.stringify(ruleIn(RC)) === rcRule && rcReport.code === 1 && !/^STILL STANDING/m.test(rcReport.out), 'r15122 (3): one that comes in the moment before the write is refused by the cluster — nothing staged, never written over, never removed, and never called this run\'s', { stage: rowsOf(RC, 'stage'), close: rowsOf(RC, 'close') });
  const RX = begun({ netRace: true }, ['src/fleet-accept-plan.js', "create: ['create', '-f', '-', '-o', 'name']", "create: ['apply', '-f', '-', '-o', 'name']"]); stageOf(RX);
  ok(stateOf(RX).netMerged === true && verdictOf(section(RX, 'stage'), A_.RULE_ADDED) === A_.AS_EXPECTED, 'RED: a stage that applies goes over another hand\'s rule and calls it its own (the law above bites)');
  // 主开发 r15163 (a): THE RULES CHANGE WHILE THE PLAN WAITS FOR ITS WORD. The rules are read again right before the write. No rule turns
  // calls away any more: none is made, for a first one would turn the people's pods away; the stage goes on. Another hand's object of that
  // name stands now: nothing is asked of the cluster, no mark is written, the stage ends
  const askedMade = (W2) => acts(W2).some((a) => a.argv[0] === 'create' && a.argv[1] === '-f'), marked = (W2) => A_.runIn(reportOf(W2)) !== null;
  const OG = begun({ netThen: {} }), ogs = stageOf(OG), OT = begun({ netThen: { ...NETS, [RKEY]: OTHER } }), ots = stageOf(OT);
  ok(/WRITE let the test namespace reach the service/.test(ogs.out) && ogs.code === 0 && /^none needed: /.test(wordsAt(OG, 'stage', A_.RULE_ROW)) && !askedMade(OG) && !marked(OG) && !turnedAway(stateOf(OG), 'fleet-users') && ots.code === 1 && verdictOf(section(OT, 'stage'), A_.RULE_ROW) === A_.DIFFERS && !askedMade(OT) && !marked(OT) && asOther(OT) && !ots.wrote.some((a) => a.prog === 'helm'), 'r15163 (a): what stands is read again right before the write — a rule no longer needed is not made and the stage goes on; another hand\'s object that came meanwhile ends the stage before the write is asked', { gone: rowsOf(OG, 'stage'), came: rowsOf(OT, 'stage') });
  const OX = begun({ netThen: {} }, ['deploy/fleet-release/accept.mjs', "  if (!adds || now.state !== 'absent' || !now.closed) return A.ruleRow('stage', now);\n", '']); stageOf(OX);
  ok(askedMade(OX) && turnedAway(stateOf(OX), 'fleet-users'), 'RED: a stage that goes by the read before its plan makes the first rule there, and the people\'s own pods are turned away (the law above bites)', Object.keys(netsOf(OX)));
  // …and the other way round: the plan had no such write, and calls are turned away by the time the word is typed
  const OD = begun({ ...nets({}), netThen: { ...NETS } }), ods = stageOf(OD), ODX = begun({ ...nets({}), netThen: { ...NETS } }, ['deploy/fleet-release/accept.mjs', '[fenced, addRule(o, run, rule, adds)]', "[fenced, adds ? addRule(o, run, rule, adds) : A.ruleRow('stage', rule)]"]), odx = stageOf(ODX);
  ok(!/WRITE let the test namespace reach the service/.test(ods.out) && ods.code === 1 && verdictOf(section(OD, 'stage'), A_.RULE_ROW) === A_.DIFFERS && /^releaser-ingress-fleet-test does not stand in rollout-system: /.test(wordsAt(OD, 'stage', A_.RULE_ROW)) && !askedMade(OD) && !ods.wrote.some((a) => a.prog === 'helm') && turnedAway(stateOf(OD), KNS), 'r15163 (a): calls turned away only since the plan was read end the stage before anything is staged, and no rule nobody said yes to is made', rowsOf(OD, 'stage'));
  ok(odx.code === 0 && /^none needed: /.test(wordsAt(ODX, 'stage', A_.RULE_ROW)) && turnedAway(stateOf(ODX), KNS), 'RED: a stage that says what stood before the typed word calls it «none needed» while the press will meet nobody (the law above bites)', rowsOf(ODX, 'stage'));
  // (4) A REMOVAL THAT WAS NOT ANSWERED: said as STILL STANDING with the one command, by the close and by the report; the next close takes it
  // away. One «deleted» that still stands is said the same way. RED: a close that goes by the delete's own word
  const CL = madeRule(begun({ failDelete: 'networkpolicy' })), clc = closeOf(CL), clWords = wordsAt(CL, 'close', A_.RULE_GONE), clr = kit(CL, 'report'), clStood = !!ruleIn(CL);
  setState(CL, (x) => { delete x.failDelete; });
  const clc2 = closeOf(CL), clr2 = kit(CL, 'report');
  ok(clc.code === 1 && clStood && clWords.startsWith(`STILL STANDING as far as this run knows: ${RULE} in ${TREE.serviceNs}. Remove it by hand: ${BY_HAND} (`) && /TLS handshake timeout/.test(clWords) && /^STILL STANDING as far as this report knows/m.test(clr.out) && clc2.code === 0 && !ruleIn(CL) && !/^STILL STANDING/m.test(clr2.out), 'r15122 (4): a removal that was not answered is said as STILL STANDING with the one command that removes it by hand, by the close and by the report; the next close removes it', { code: clc.code, words: clWords, again: clc2.code });
  // 主开发 r15163 (d): the client prints its tries above the reason; the row's first words are the reason
  const RAW = [['deploy/fleet-release/accept.mjs', "d.ok ? '' : A.reasonOf(d), A.refused(d));", "d.ok ? '' : d.stderr, A.refused(d));"], ['src/fleet-accept-plan.js', "'the cluster took the write' : wordsOf(reasonOf(r), 200);", "'the cluster took the write' : wordsOf(r.stderr, 200);"], ['src/fleet-accept-plan.js', "'the cluster took its removal' : wordsOf(reasonOf(d), 200),", "'the cluster took its removal' : wordsOf(d.stderr, 200),"]];
  const CP = madeRule(begun({ failDelete: 'networkpolicy', chatty: true }, RAW)), cpc = closeOf(CP), CQ = madeRule(begun({ failDelete: 'networkpolicy', chatty: true })); closeOf(CQ);
  ok(wordsAt(CQ, 'close', A_.RULE_GONE) === clWords && / \(Unable to connect to the server: net\/http: TLS handshake timeout\)$/.test(clWords) && cpc.code === 1 && /^STILL STANDING as far as this run knows: /.test(wordsAt(CP, 'close', A_.RULE_GONE)) && !/TLS handshake timeout/.test(wordsAt(CP, 'close', A_.RULE_GONE)), 'r15163 (d): the first words of a failed removal\'s reason are the reason; RED: a close that keeps them as printed is cut before it (the law above bites)', { words: clWords, red: wordsAt(CP, 'close', A_.RULE_GONE) });
  const fenceRows = (mutate) => { const W2 = begun({ failApply: 'ValidatingAdmissionPolicyBinding', failDelete: 'the fence', chatty: true }, mutate); stageOf(W2); setState(W2, (x) => { x.standing.vapBindings = { [A_.testBindingName(KNS)]: {} }; }); closeOf(W2); return [wordsAt(W2, 'stage', 'the fence bound to the test namespace'), wordsAt(W2, 'close', 'the fence\'s binding in the test namespace removed')]; }, fr = fenceRows(null), frx = fenceRows(RAW);
  ok(/^Error from server \(Forbidden\): /.test(fr[0]) && / STILL STANDING \(Error from server \(Forbidden\): /.test(fr[1]) && frx.every((w) => w.length > 0 && !/Forbidden/.test(w)), 'r15163 (d): so do the rows of the fence\'s binding, made and removed; RED: kept as printed they are cut before the refusal (the law above bites)', { fr, frx });
  const KP = madeRule(begun({ netKeep: true })), kpc = closeOf(KP), KX = madeRule(begun({ netKeep: true }, ['deploy/fleet-release/accept.mjs', "  return A.ruleGoneRow(before, ruleNow(o, run, 'read the network rule after its removal'),", "  return A.ruleGoneRow(before, d.ok ? { state: 'absent' } : ruleNow(o, run, 'read the network rule after its removal'),"])), kxc = closeOf(KX);
  ok(kpc.code === 1 && /^STILL STANDING .*the cluster said it was deleted, and it stands\)$/.test(wordsAt(KP, 'close', A_.RULE_GONE)), 'a rule «deleted» that still stands is said as standing', wordsAt(KP, 'close', A_.RULE_GONE));
  ok(kxc.code === 0 && !!ruleIn(KX), 'RED: a close that goes by the delete\'s own word says it is gone (the law above bites)', kxc.code);
  // A STOP DURING THE KIT's OWN WRITES (sent to the kit alone while the rule's answer is held, so it waits there when the answer comes):
  // nothing is staged; the report holds the mark, names the rule, and the close removes it. RED: without the turn after those writes
  const stopStage = async (W2, deaf = false) => {   // OUR OWN child, through the handle we hold; `deaf`: our end of its output closed first
    const ch = spawn(process.execPath, [path.join(W2.tree, 'deploy/fleet-release/accept.mjs'), 'stage', ...KIT(W2), '--chart', './made-up-chart.tgz'], { cwd: W2.w, env: envOf(W2), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { if (deaf) out += d; }); ch.stdin.end('yes\n');
    const done = new Promise((res) => ch.on('close', (c) => res(c))), until = Date.now() + 60000;
    while (!ruleHeld(W2) && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
    const reasons = () => fs.readdirSync(W2.w).filter((f) => f.includes('.reason-')).length;
    const formed = ruleHeld(W2) && reasons() === 1, marked = A_.runIn(reportOf(W2)) !== null;   // read while the write's answer is held
    if (deaf) ch.stdout.destroy();
    ch.kill('SIGTERM'); fs.writeFileSync(path.join(W2.fake, 'go'), '');
    const code = await done;
    return { formed, marked, code, reasons: reasons(), plan: /WRITE let the test namespace reach the service/.test(out), says: /^INTERRUPTED: what the kit's own lines of the plan above write may stand — run «close» with this report/m.test(out), staged: acts(W2).some((a) => a.prog === 'helm' && a.argv[0] === 'upgrade' && !a.argv.includes('--dry-run=server')) };
  };
  // …the mark comes after the write; no word at the stop; no line in the plan; the reason file left (five cuts in two worlds, each fact of one cut alone)
  const KITF = 'deploy/fleet-release/accept.mjs', MARKED = '  fs.appendFileSync(o.report, `${A.runLine(mark)}\\n`);   // one mark a report, its line before EVERY write (a second stage, after a close, too)\n', MADE = "act: 'let the test namespace reach the service' });\n";
  const SW = begun({ netHold: true }), SWX = begun({ netHold: true }, [[KITF, '  if (ownBefore.length) await tick();', ''], [KITF, MARKED, ''], [KITF, MADE, `${MADE}${MARKED}`]]), SWY = begun({ netHold: true }, [[KITF, 'if (stopSays) lastWords(`\\nINTERRUPTED: ${stopSays}\\n`, outGone); ', ''], [KITF, '...(adds ? A.ruleAddPlan(rule) : [])', ''], [KITF, ' if (reasonFile) fs.rmSync(reasonFile, { force: true });', '']]);
  const [sw, swx, swy] = await Promise.all([stopStage(SW), stopStage(SWX), stopStage(SWY)]);
  // …and a stop in those writes when what they made does not stand: the stop is said, not the failed row alone. RED: without that turn
  const SD = begun({ netHold: true, netDrop: true }), SDX = begun({ netHold: true, netDrop: true }, [KITF, '  if (ownBefore.length) await tick();', '']), [sd, sdx] = await Promise.all([stopStage(SD), stopStage(SDX)]);
  ok(sd.formed && sd.code === 130 && sd.says && !sd.staged && sdx.formed && sdx.code === 1 && !sdx.says, 'a stop during the kit\'s own writes is said, with what to run, also when a row of theirs did not pass; RED: without that turn the stage ends by the row, silent on the stop (the law above bites)', { sd, sdx });
  const swStood = !!ruleIn(SW), swr = kit(SW, 'report'), swc = closeOf(SW);
  ok(sw.formed && sw.marked && sw.plan && sw.says && sw.code === 130 && !sw.staged && swStood && !/^## stage — /m.test(reportOf(SW)) && /^STILL STANDING as far as this report knows/m.test(swr.out) && swc.code === 0 && !ruleIn(SW), 'a stop sent to the kit alone while the rule is made ends the stage 130 with nothing staged and says what to run; the mark stood in the report while the write was held, the report names the rule by it, and the close removes it', { sw, close: swc.code });
  ok(swx.formed && swx.staged && !swx.marked, 'RED: without the turn after the kit\'s own writes the stage goes on after the stop; with the mark written after the rule, nothing names the rule while it is made (the laws above bite)', swx);
  ok(sw.reasons === 0 && fs.readdirSync(KW.w).every((f) => !f.includes('.reason-')) && swy.reasons === 1, 'r15163 (d): the stage\'s reason file is gone at the exit, a stop\'s too; RED: without that line a stop leaves it beside the report (the law above bites)', { stopped: sw.reasons, cut: swy.reasons });
  ok(swy.formed && swy.code === 130 && !swy.says && !swy.plan, 'RED: without its line a stop there is silent; without the plan\'s line the owner says yes to a write nobody named (the laws above bite)', swy);
  // …a stop that takes the output's reader with it (`| tee` at a terminal): what may stand is said on the error stream. RED: an ordinary write is lost
  const [sg, sgx] = await Promise.all([stopStage(begun({ netHold: true }), true), stopStage(begun({ netHold: true }, [KITF, 'lastWords(`\\nINTERRUPTED: ${stopSays}\\n`, outGone);', 'process.stdout.write(`\\nINTERRUPTED: ${stopSays}\\n`);']), true)]);
  ok(sg.formed && sg.code === 130 && sg.says && !sg.staged && sgx.formed && sgx.code === 130 && !sgx.says, 'a stop whose terminal ends the output\'s reader too says what may stand on the error stream; RED: a copy that writes it as before ends silent, and the owner reads nothing (the law above bites)', { sg, sgx });
  // WHILE A WRAPPED COMMAND RUNS: a stop sent to the kit alone is handed on, and an output that closes is a stop. The wrapped command ends through its closing block and the
  // kit's section is written; the second workspace is never staged. RED: a kit that lets the stop pass stages it and ends 0; one that hears no closed output dies with no section
  const midStage = async (mutate, act) => {
    const W2 = begun({ slow: 2 }, mutate), ch = spawn(process.execPath, [path.join(W2.tree, 'deploy/fleet-release/accept.mjs'), 'stage', ...KIT(W2), '--chart', './made-up-chart.tgz'], { cwd: W2.w, env: envOf(W2), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { out += d; }); ch.stdin.end('yes\n');
    const done = new Promise((res) => ch.on('close', (c) => res(c))), until = Date.now() + 60000, at = () => fs.existsSync(path.join(W2.fake, 'inflight'));
    while (!at() && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
    const formed = at(), before = out.length; act(ch);
    const code = await done;
    return { formed, code, block: /WHAT STANDS NOW:/.test(out.slice(before)), section: /^## stage — /m.test(reportOf(W2)), both: acts(W2).some((a) => a.prog === 'helm' && a.argv[0] === 'upgrade' && a.argv[1] === 'u-bo' && !a.argv.includes('--dry-run=server')) };
  };
  const alone5 = (ch) => ch.kill('SIGTERM'), closed5 = (ch) => ch.stdout.destroy();
  const [ms, msx, mo, mox] = await Promise.all([midStage(null, alone5), midStage([KITF, 'if (childLive) return stopChild(sig);', 'if (childLive) return;'], alone5), midStage(null, closed5), midStage([KITF, "process.stdout.on('error', ", "process.stdout.on('unheard-error', "], closed5)]);
  ok([ms, mo].every((x) => x.formed && x.code === 130 && x.block && x.section && !x.both), 'a stop sent to the kit alone while the stage writes, and an output closed under it, end the wrapped command through its closing block: the section is written, nothing more is staged, the step ends 130', { stop: ms, closed: mo });
  ok(msx.formed && msx.code === 0 && msx.both && mox.formed && mox.code !== 130 && !mox.section, 'RED: a kit that lets the stop pass stages the second workspace and ends 0; one that hears no closed output dies with no section (the laws above bite)', { stop: msx, closed: mox });
  // 主开发 r15290: A FAULT IN THE KIT ITSELF after its first write (here the report is taken away by another hand, right after the binding, or after the rule)
  // says what may stand, by name, with the commands that remove it. RED: a kit that says only its fault leaves them standing with no word
  const faultAt = (kind, mutate = null) => { const W4 = begun({}, mutate); setState(W4, (x) => { x.loses = { at: kind, file: path.join(W4.w, 'k7-report.md') }; }); const r = stageOf(W4); return { code: r.code, fault: /^STOPPED: ENOENT/m.test(r.out), says: (/^STOPPED: what the kit's own lines of the plan above write may stand — run «close» with this report .*\. Where that report is lost, by hand: .*$/m.exec(r.out) || [''])[0], bound: Object.keys(stateOf(W4).standing.vapBindings || {}).length, rule: !!ruleIn(W4), wrote: r.wrote.filter((a) => a.prog === 'helm').length }; };
  const fb1 = faultAt('ValidatingAdmissionPolicyBinding'), fb2 = faultAt('NetworkPolicy'), fbx = faultAt('NetworkPolicy', [KITF, "${stopSays ? `STOPPED: ${stopSays}\\n` : ''}", '']);
  const BOTHNAMED = `ValidatingAdmissionPolicyBinding ${A_.testBindingName(KNS)} (by hand: kubectl delete validatingadmissionpolicybinding ${A_.testBindingName(KNS)}) · NetworkPolicy ${RULE} in ${TREE.serviceNs} (by hand: ${BY_HAND})`;
  ok([fb1, fb2].every((x) => x.code === 1 && x.fault && x.says.endsWith(BOTHNAMED) && x.bound === 1 && x.wrote === 0) && !fb1.rule && fb2.rule && fbx.fault && fbx.says === '' && fbx.rule, 'a fault after the fence was bound, or after the rule was made, names both, with the command that removes each; nothing is staged; RED: a kit that says its fault alone leaves them standing with no word', { fb1, fb2, red: fbx });
  // NONE NEEDED: no rule turns calls away, so none is added (a first rule would itself turn everybody else away). A list not read: no stage
  const NN = kitWorld(nets({})), nnr = kit(NN, 'read'), nns = stageOf(NN), NX = begun(nets({}), [['deploy/fleet-release/accept.mjs', "adds = rule.state === 'absent' && rule.closed;", "adds = rule.state === 'absent';"], ['deploy/fleet-release/accept.mjs', "if (!adds || now.state !== 'absent' || !now.closed) return", "if (!adds || now.state !== 'absent') return"]]); stageOf(NX);
  ok(nnr.code === 0 && /^none needed: no NetworkPolicy in rollout-system turns calls to the service away; the kit adds none$/.test(wordsAt(NN, 'read', A_.RULE_ROW)) && nns.code === 0 && Object.keys(netsOf(NN)).length === 0 && !/let the test namespace reach the service/.test(nns.out) && !turnedAway(stateOf(NN), 'fleet-users'), 'where no network rule turns calls away the kit adds none, and says so', { words: wordsAt(NN, 'read', A_.RULE_ROW), stage: nns.code });
  ok(turnedAway(stateOf(NX), 'fleet-users') && !turnedAway(stateOf(NX), KNS), 'RED: a kit that adds it all the same turns the people\'s own pods away (the law above bites)', Object.keys(netsOf(NX)));
  // the stage and the close write in the service's namespace now: a step that names another one than the report's is refused by name
  // (the proofs and the watch too, 主开发 r15163 (b): they read the service there, and its silence would be judged)
  const elseNs = (W2, step) => kit(W2, step, { input: 'yes\n', args: ['--service-namespace', 'made-up-system', ...(step === 'stage' ? ['--chart', './made-up-chart.tgz'] : [])] });
  const NV = begun(), nvb = acts(NV).length, nvs = ['stage', 'open', 'proofs', 'token-proofs', 'watch', 'close'].map((step) => elseNs(NV, step)), nvt = ['proofs', 'watch', 'close'].flatMap((step) => ['made-up-test', 'fleet-users'].map((ns) => kit(NV, step, { ns, input: 'yes\n' })));
  ok(nvs.every((r) => r.code === 2 && /^REFUSED: the report was begun for the service's namespace rollout-system, not made-up-system/m.test(r.out)) && nvt.every((r) => r.code === 2 && /^REFUSED: /m.test(r.out)) && acts(NV).length === nvb, 'every step after the read that names another service\'s namespace than its report is refused by name and runs nothing; so are the proofs, the watch and the close in another test namespace, or in the people\'s own', nvs.map((r) => r.out.split('\n').slice(-2)));
  const NVX = begun({}, ['deploy/fleet-release/accept.mjs', "  } else if (o.step !== 'report') {", "  } else if (o.step === 'close') {"]), nvxb = acts(NVX).length, nvx = elseNs(NVX, 'proofs');
  ok(nvx.code !== 2 && acts(NVX).length > nvxb, 'RED: a kit that holds the write steps and the close alone asks its proofs of the other namespace (the law above bites)', nvx.code);
  const NU = kitWorld({ forbid: [A_.NETPOL] }), nur = kit(NU, 'read'), nus = stageOf(NU);
  ok(nur.code === 1 && verdictOf(section(NU, 'read'), A_.RULE_ROW) === A_.NOT_READ && !/^STOP/m.test(nur.out) && nus.code === 1 && nus.wrote.length === 0 && !/type yes/.test(nus.out) && verdictOf(section(NU, 'stage'), A_.RULE_ROW) === A_.NOT_READ, 'a list of network rules the cluster refuses is «not read»: the read ends 1, and the stage writes nothing before it is read', { read: nur.code, stage: nus.code });
  // 主开发 r8642 (4): a namespace of THREE workspaces, or the chart's own for people's: the read STOPS by name, and the stage after it refuses
  const TH = kitWorld({}, null, { 'u-ada': REL('ada'), 'u-bo': REL('bo'), 'u-cy': REL('cy') }), th = kit(TH, 'read'), thb = acts(TH).length, ths = kit(TH, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'] });
  const UN = kitWorld({ usersNs: 'fleet-users' }), un = kit(UN, 'read', { ns: 'fleet-users' }), unb = acts(UN).length, uns = kit(UN, 'stage', { input: 'yes\n', args: ['--chart', './made-up-chart.tgz'], ns: 'fleet-users' });
  ok(th.code === 1 && verdictOf(section(TH, 'read'), 'the users\' namespace') === A_.DIFFERS && /3 release\(s\) — the kit runs only where there are exactly its TWO test workspaces/.test(reportOf(TH)) && /^STOP: the test namespace and its two test workspaces/m.test(th.out) && ths.code === 2 && acts(TH).slice(thb).length === 0 && un.code === 1 && /the chart's own namespace for people's workspaces/.test(reportOf(UN)) && uns.code === 2 && acts(UN).slice(unb).length === 0, 'r8642 (4): a namespace of three workspaces, or the chart\'s own namespace for people\'s, is no test namespace — the read STOPS saying which, and the stage after it runs nothing', { three: th.out.split('\n').filter((l) => /STOP/.test(l)), users: un.out.split('\n').filter((l) => /STOP/.test(l)) });
  // the read-first list DIFFERS where the server or a tool does: a surplus right (a STOP), a server that takes an older version, a help without a flag
  const SX = kitWorld({ extraRule: true, conflictBlind: true, helpLacks: '--limit-bytes' }), sx = kit(SX, 'read'), sxr = section(SX, 'read');
  ok(sx.code === 1 && verdictOf(sxr, 'the can-i table') === A_.DIFFERS && /SURPLUS beyond the platform's defaults: secrets/.test(reportOf(SX)) && /^STOP: a right beyond the platform's defaults/m.test(sx.out) && verdictOf(sxr, 'a changed object') === A_.DIFFERS && /admitted with an older resourceVersion/i.test(reportOf(SX)) && verdictOf(sxr, 'the log read') === A_.DIFFERS && /its help names no --limit-bytes/.test(reportOf(SX)), 'read: where the server or a tool answers otherwise, the row DIFFERS with its words — a surplus right is a STOP', sxr.map((r) => `${r[0]}: ${r[1]}`));
  // THE PLAN's DIGEST at the command: --plan-sha of another plan writes nothing; RED: a frame without the comparison writes
  const PS = openWorld({ 'u-ada': STAGED('ada') }), ps = cmd(PS, 'open.mjs', [...OPEN(PS), '--yes', '--plan-sha', '0000000000000000']);
  ok(ps.code === 1 && /NOTHING WRITTEN: the plan changed since it was read \(its digest now [0-9a-f]{16}, not 0000000000000000\)/.test(ps.out) && kubeWrites(acts(PS)).length === 0, 'the second word acts on EXACTLY the plan read: --plan-sha of another plan writes nothing', ps.out.split('\n').filter((l) => /NOTHING/.test(l)));
  const PM = openWorld({ 'u-ada': STAGED('ada') }, {}, ['deploy/fleet-release/command.mjs', "      if (o.planSha && o.planSha !== d) finish(1, `NOTHING WRITTEN: the plan changed since it was read (its digest now ${d}, not ${o.planSha}) — read it again`);\n", '']), pm = cmd(PM, 'open.mjs', [...OPEN(PM), '--yes', '--plan-sha', '0000000000000000']);
  ok(kubeWrites(acts(PM)).length > 0, 'RED: a frame that does not compare the digest writes on a plan nobody read (the law above bites)');
  // RED: a kubeconfig that copied the owner's own user — the stand-in sees it
  const LK = kitWorld({}, ['src/fleet-accept-plan.js', "users: [{ name: 'k7-releaser', user: { token: token.trim() } }]", "users: [...(minified.users || []), { name: 'k7-releaser', user: { token: token.trim() } }]"]);
  kit(LK, 'read'); kit(LK, 'token-proofs', { input: 'yes\n' });
  ok(stateOf(LK).ownerLeaked === true, 'RED: a token file that copied the owner\'s own user is seen by the stand-in (the law above bites)');
  // RED: a read whose refusal probe is a REAL patch (its --dry-run=server cut): the read asks for a write. The access rule refuses it here; the stand-in's log holds the ask
  const RW = kitWorld({}, ['src/fleet-open-plan.js', "'--dry-run=server', `--as=${identityOf(serviceNs)}`, '-o', 'name'],", "`--as=${identityOf(serviceNs)}`, '-o', 'name'],"]);
  const rw0 = acts(RW).length; kit(RW, 'read');
  ok(realWrites(acts(RW).slice(rw0)).some((a) => a.argv[0] === 'patch'), 'RED: a read whose refusal probe is a real patch asks the cluster for a write, and the stand-in\'s log shows it (the «nothing is written» law above bites)');
}

report();
