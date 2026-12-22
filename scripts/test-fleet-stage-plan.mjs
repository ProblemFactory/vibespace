#!/usr/bin/env node
// ROW B-079b K5 (lane bl-jobs; 主开发 r6838 / r6851): THE STAGE PLAN (src/fleet-stage-plan.js) — PURE over planted facts: nothing
// here calls a cluster, Helm or kubectl. Each law with its RED (an anchored mutant copy of the module, loaded the same way):
//   §1 the preflight: a pending or failed revision, a release not adopted, a pending template NOT held, a release mid-rollout —
//      each refused BY NAME; a release without the override file named «by hand»; a class with no proving release refused
//   §2 the classes: from names only (capabilities, devices, volume kinds, security), never a value
//   §3 the diff: T (the pod template), S (anything else: added, removed, changed — needs the review flag), and a Secret key the
//      running template names, gone from the render: REFUSED outright
//   §4 the argument arrays: the stage HELD with the generation, today's --reuse-values, never a forbidden flag; an owner's --set
//      never touches the road's keys; the release patch from constants and the id only
//   §5 the acts: proving releases first (stage, read back, release, ready, read the pod's id), then the rest; a re-run skips what
//      already carries the id; the read-back; the printed plan marks every writing act; the closing block says what stands
//   §7 the cure round (主开发 r7313): the home a workload mounts (M2), a Secret outside the release (M4), the adopt's choice and
//      read-back from facts read whole and the LIVE workload (M1 / S3), the closing block's «not read», the revision first
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const REL = 'src/fleet-stage-plan.js';
const P = require(path.join(ROOT, REL));
const SRC = fs.readFileSync(path.join(ROOT, REL), 'utf8');
const MC = mutantCopies('fleet-stage-plan', ROOT);
const mutant = (from, to, name) => MC.load(REL, anchored(SRC, from, to, name), name.replace(/\W+/g, '-').slice(0, 40));
const threw = (fn) => { try { fn(); return null; } catch (e) { return String(e.message); } };

// a planted fleet (made-up names): two classes, one release by hand
const base = (over = {}) => ({ release: 'u-ada', namespace: 'fleet-users', deployment: 'vibespace-ada', kind: 'Deployment', revisionStatus: 'deployed', adopted: true, hasKey: true, paused: true, pendingTemplate: false, generation: 4, observedGeneration: 4, replicas: 1, updatedReplicas: 0, overrideFile: true, builtFor: '2026-11-a', templateClass: 'caps=|dev=|vol=persistentVolumeClaim|sec=', ...over });
const FLEET = [base(), base({ release: 'u-bo', deployment: 'vibespace-bo' }), base({ release: 'u-cy', deployment: 'vibespace-cy', templateClass: 'caps=SYS_ADMIN|dev=|vol=persistentVolumeClaim|sec=appArmor:Unconfined' }), base({ release: 'u-di', deployment: 'vibespace-di', overrideFile: false })];

console.log('§1 the preflight');
{
  const g = P.preflight(FLEET, { id: '2026-12-a', proving: ['u-ada', 'u-cy'] });
  ok(g.ok && g.refused.length === 0 && JSON.stringify(g.byHand) === '["u-di"]' && Object.keys(g.classes).length === 2 && g.unproved.length === 0, 'a clean fleet: two classes, each proved; the release without the override file named BY HAND, not refused', g);
  const CASES = [
    ['a pending revision', { revisionStatus: 'pending-upgrade' }, /pending-upgrade/],
    ['a failed revision', { revisionStatus: 'failed' }, /failed/],
    ['not adopted', { adopted: false }, /--adopt first/],
    ['a pending template NOT held', { paused: false, pendingTemplate: true }, /a pending template, NOT held/],
    ['mid-rollout', { paused: false, observedGeneration: 3 }, /mid-rollout/],
    ['a name that is no name', { release: 'U Ada' }, /not a release name/],
  ];
  for (const [what, over, re] of CASES) { const r = P.preflight([base(over), base({ release: 'u-bo', deployment: 'vibespace-bo' })], { id: '2026-12-a', proving: ['u-bo'] }); ok(!r.ok && r.refused.length === 1 && re.test(r.refused[0].why), `${what}: refused BY NAME`, r.refused); }
  const u = P.preflight(FLEET, { id: '2026-12-a', proving: ['u-ada'] });
  ok(!u.ok && JSON.stringify(u.unproved) === JSON.stringify(['caps=SYS_ADMIN|dev=|vol=persistentVolumeClaim|sec=appArmor:Unconfined']), 'a class with no proving release named: refused (the run does not start)', u.unproved);
  ok(!P.preflight(FLEET, { id: '2026-12-a', proving: ['u-ada', 'u-cy', 'u-di'] }).ok, 'a proving release that is not staged (by hand) is refused by name');
  // r7201 (2) UNREAD REFUSES: each fact dropped in turn is refused BY ITS NAME
  const dropped = Object.keys(P.FACT_TYPES).map((f) => { const r = base(); delete r[f]; const g2 = P.preflight([r, base({ release: 'u-bo', deployment: 'vibespace-bo' })], { id: '2026-12-a', proving: ['u-bo'] }); return [f, !g2.ok && g2.refused.length === 1 && g2.refused[0].why === `a fact unread: ${f}`]; });
  ok(dropped.length === 13 && dropped.every(([, x]) => x), `A FACT NEVER READ REFUSES BY ITS NAME, never passes as clean — each of the ${dropped.length} dropped in turn (${dropped.map(([f]) => f).join(', ')})`, dropped.filter(([, x]) => !x));
  ok(/a fact unread: paused, generation/.test((P.preflight([base({ paused: 'true', generation: 4.5 })], { id: '2026-12-a', proving: ['u-ada'] }).refused[0] || {}).why || ''), 'a fact of the wrong type is unread too (a string for a boolean, a fraction for a count), every one named');
  const blind = mutant("    if (unread.length) { refused.push({ release: name, why: `a fact unread: ${unread.join(', ')}` }); continue; }\n", '', 'the unread check dropped');
  const BARE = { noDeployment: true, kind: undefined, paused: undefined, generation: undefined }, whyBare = (mod, over = {}) => [(mod.preflight([base({ ...BARE, ...over })], { id: '2026-12-a', proving: ['u-ada'] }).refused[0] || {}).why, mod.adoptChoice(base({ ...BARE, adopted: false, hasKey: false, ...over })).refused];
  const unsaidP = mutant("    if (r.noDeployment === true) { refused.push({ release: name, why: 'no Deployment stands' }); continue; }", '    ', 'no Deployment said unread by the preflight'), unsaidA = mutant("  if (r.noDeployment === true) return { refused: 'no Deployment stands' };\n", '', 'no Deployment said unread by the adopt');
  ok(whyBare(P).join() === 'no Deployment stands,no Deployment stands' && whyBare(P, { revisionStatus: 'pending-install' }).every((w) => /^its last revision is pending-install/.test(w || '')) && /^a fact unread: paused, /.test(whyBare(unsaidP)[0] || '') && /^a fact unread: paused, /.test(whyBare(unsaidA)[1] || ''), 'a release with no Deployment at all is refused as THAT by the stage and the adopt, its newest revision\'s own words still first; RED: a copy that does not ask names facts nobody could have read', { tree: whyBare(P), stage: whyBare(unsaidP)[0], adopt: whyBare(unsaidA)[1] });
  // 主开发 r15290: a release of another chart (its values answered and name no user) is refused as THAT, for no Deployment of it was ever asked for
  const alienP = mutant('    if (r.noUser === true) { refused.push({ release: name, why: NO_USER_ENDS }); continue; }\n', '', 'another chart said unread by the preflight'), alienA = mutant('  if (r.noUser === true) return { refused: NO_USER_ENDS };\n', '', 'another chart said unread by the adopt'), OTHER = { noDeployment: undefined, noUser: true };
  ok(whyBare(P, OTHER).every((w) => w === P.NO_USER_ENDS) && whyBare(P, { ...OTHER, revisionStatus: 'pending-install' }).every((w) => /^its last revision is pending-install/.test(w || '')) && /^a fact unread: paused, /.test(whyBare(alienP, OTHER)[0] || '') && /^a fact unread: paused, /.test(whyBare(alienA, OTHER)[1] || ''), 'a release of another chart is refused as THAT by the stage and the adopt; RED: a copy that does not ask names facts nobody asked for', { tree: whyBare(P, OTHER), stage: whyBare(alienP, OTHER)[0], adopt: whyBare(alienA, OTHER)[1] });
  // 主开发 r15688 (3): it stops every other release too, so both refusals say what ends it — the look and the warning FIRST, for a person's workspace whose
  // user stands in no stored value reads the same, and a report's row may cut the sentence at 400 characters; the guide's own section by its name
  const ends = (l) => l.every((w) => String(w).startsWith(`${P.NO_USER}. `) && /While it stands in this namespace the stage and the adopt write nothing for any release\. Look before you act, /.test(w) && w.slice(0, 340).includes('a person\'s workspace; never uninstall it, the home goes with it') && w.indexOf('never uninstall it') < w.indexOf('another chart\'s release, which belongs in a namespace of its own') && guide.includes(`- **${(/deploy\/README\.md, «([^»]+)»/.exec(w) || [])[1]}.**`)), guide = fs.readFileSync(path.join(ROOT, 'deploy/README.md'), 'utf8'), bareWords = mutant('const NO_USER_ENDS = `${NO_USER}. ', 'const NO_USER_ENDS = NO_USER; const UNSAID = `${NO_USER}. ', 'what ends it not said');
  const saidOf = (mod) => mod.planLines({ id: '2026-12-a', pre: mod.preflight([base({ ...BARE, ...OTHER, release: 'other-chart' }), base()], { id: '2026-12-a', proving: ['u-ada'] }), acts: [] }).filter((l) => /REFUSED/.test(l));
  ok(ends(whyBare(P, OTHER)) && saidOf(P).join('|') === `  REFUSED other-chart: ${P.NO_USER_ENDS}` && !ends(whyBare(bareWords, OTHER)) && whyBare(bareWords, OTHER).every((w) => w === P.NO_USER), 'the refusal of another chart\'s release, by its name in the plan, says what ends it, the warning before anybody uninstalls a person\'s workspace, and names the guide\'s section, which stands; RED: a copy that says what it is alone leaves the reader with a stop and no way out', { tree: whyBare(P, OTHER), plan: saidOf(P), red: whyBare(bareWords, OTHER) });
  const empty = base(); for (const f of ['paused', 'pendingTemplate', 'generation', 'observedGeneration', 'replicas', 'updatedReplicas']) delete empty[f];
  ok(blind.preflight([empty], { id: '2026-12-a', proving: ['u-ada'] }).ok === true, 'RED: without the check a runner\'s empty Deployment read stages the release as if it were whole (the law above bites)');
  ok(/a workload not of the chart's kind \(StatefulSet\)/.test((P.preflight([base({ kind: 'StatefulSet' })], { id: '2026-12-a', proving: ['u-ada'] }).refused[0] || {}).why || ''), 'r7201 (c): a workload not of the chart\'s kind refuses by name (the runner hands the kind in)');
  const other = P.preflight([base({ pendingTemplate: true, builtFor: '2026-11-a' })], { id: '2026-12-a', proving: ['u-ada'] });
  ok(!other.ok && /already held for another target \(2026-11-a\): release it or roll it back first/.test((other.refused[0] || {}).why || '') && P.preflight([base({ pendingTemplate: true, builtFor: '2026-12-a' })], { id: '2026-12-a', proving: ['u-ada'] }).ok, 'r7201 (b): a release already HELD for ANOTHER target refuses by name — never a silent replacement; held for this target it passes', other.refused);
  const evil = P.preflight([base({ release: 'u-ada\n\u001b[2Jroot' }), base({ release: 'u-bo', deployment: 'vibespace-bo' })], { id: '2026-12-a', proving: ['u-bo', 'x\ny'] });
  const printed = P.planLines({ id: '2026-12-a', pre: evil, acts: [] }).join('\n');
  ok(!/\u001b/.test(printed) && evil.refused.every((r) => !/[\r\n\u001b]/.test(r.release)) && printed.split('\n').every((l) => !/^root|^y /.test(l)), 'r7201 (d): a refused name from the facts or the owner is printed in a closed form — no line break and no terminal escape reaches the plan', evil.refused);
  ok(/the preflight needs the target's id/.test(threw(() => P.preflight(FLEET, { proving: ['u-ada'] })) || ''), 'r7245 (b): the target\'s id is REQUIRED — a caller without it is refused, so «held for another target» is never skipped by leaving it out');
  const red = mutant("    if (r.pendingTemplate === true && r.paused !== true) { refused.push({ release: name, why: 'a pending template, NOT held' }); continue; }\n", '', 'the pending-template check dropped');
  ok(red.preflight([base({ paused: false, pendingTemplate: true, observedGeneration: 4, updatedReplicas: 1 })], { id: '2026-12-a', proving: ['u-ada'] }).ok === true, 'RED: without that check a pending template NOT held passes the preflight (the law above bites)');
}

console.log('§2 the classes');
{
  const spec = { hostUsers: false, volumes: [{ name: 'home', persistentVolumeClaim: { claimName: 'vibespace-ada' } }, { name: 'p', projected: { sources: [] } }], containers: [{ name: 'vibespace', env: [{ name: 'VIBESPACE_PASSWORD', value: 'pw-xyz' }], securityContext: { capabilities: { add: ['SYS_ADMIN', 'NET_ADMIN'] }, appArmorProfile: { type: 'Unconfined' } }, resources: { limits: { memory: '4Gi', 'squat.ai/tun': 1 } } }] };
  const k = P.classOf(spec);
  ok(k === 'caps=NET_ADMIN,SYS_ADMIN|dev=squat.ai/tun|vol=persistentVolumeClaim,projected|sec=appArmor:Unconfined,hostUsers:false', 'a class is the capabilities, the device resources, the volume kinds and the security words', k);
  ok(!k.includes('pw-xyz') && !k.includes('vibespace-ada') && P.classOf({}) === 'caps=|dev=|vol=|sec=', 'no value and no name of an object enters it; an empty spec has its own class');
}

console.log('§3 the diff');
{
  const dep = (t, s = 'spec-1') => ({ kind: 'Deployment', name: 'vibespace-ada', specDigest: s, templateDigest: t });
  const sec = (keys) => ({ kind: 'Secret', name: 'vibespace-ada', digest: 'd', keys });
  const T = P.diffOf({ stored: [dep('t1'), sec(['password'])], rendered: [dep('t2'), sec(['password'])] });
  ok(T.template && T.side.length === 0 && T.ok && !T.needsSideReview, 'the pod template only: T, no review needed');
  const S = P.diffOf({ stored: [dep('t1'), sec(['password']), { kind: 'NetworkPolicy', name: 'np', digest: 'a' }], rendered: [dep('t2', 'spec-2'), sec(['password', 'newKey']), { kind: 'NetworkPolicy', name: 'np', digest: 'b' }, { kind: 'Service', name: 'extra', digest: 'c' }] });
  ok(!S.ok && S.needsSideReview && S.side.length === 4 && S.side.some((x) => x.change === 'added') && S.side.some((x) => /outside its pod template/.test(x.change)), 'anything outside the template — a policy, an added key, an added object, the Deployment\'s own spec — is S: refused unless reviewed', S.side);
  ok(P.diffOf({ stored: S.side.length ? [dep('t1')] : [], rendered: [dep('t1'), { kind: 'Service', name: 'extra', digest: 'c' }] }, { sideReviewed: true }).ok, 'S with the review flag passes');
  const K = P.diffOf({ stored: [dep('t1'), sec(['password', 'oldKey'])], rendered: [dep('t2'), sec(['password'])], secretRefs: [{ secret: 'vibespace-ada', key: 'oldKey' }] }, { sideReviewed: true });
  ok(!K.ok && JSON.stringify(K.removedKeys) === JSON.stringify([{ secret: 'vibespace-ada', key: 'oldKey' }]), 'a Secret key the running template names, gone from the render: REFUSED even when reviewed (staging only adds keys)', K);
  const red = mutant('ok: removedKeys.length === 0 && refusedObjects.length === 0 && (side.length === 0 || sideReviewed === true)', 'ok: refusedObjects.length === 0 && (side.length === 0 || sideReviewed === true)', 'the removed key reviewed through');
  const pvc = (d) => ({ kind: 'PersistentVolumeClaim', name: 'vibespace-ada', digest: d });
  const gone = P.diffOf({ stored: [dep('t1'), pvc('p')], rendered: [dep('t1')] }, { sideReviewed: true }), kept = P.diffOf({ stored: [dep('t1'), pvc('p')], rendered: [dep('t1'), pvc('p-keep-changed')] }, { sideReviewed: true });
  const kind = P.diffOf({ stored: [dep('t1')], rendered: [{ kind: 'StatefulSet', name: 'vibespace-ada', digest: 's' }] }, { sideReviewed: true });
  ok(!gone.ok && JSON.stringify(gone.refusedObjects) === JSON.stringify([{ kind: 'PersistentVolumeClaim', name: 'vibespace-ada', change: 'removed' }]) && !kept.ok && kept.refusedObjects[0].change === 'changed' && !kind.ok && kind.refusedObjects.map((x) => `${x.kind} ${x.change}`).join() === 'Deployment removed,StatefulSet added' && gone.side.length === 0, 'r7201 (1): A PERSON\'s VOLUME IS REFUSED, NOT REVIEWED — a claim removed, a claim changed (its keeping among its digest), the workload\'s kind changed: each refused by name WITH the review flag on', { gone: gone.refusedObjects, kept: kept.refusedObjects, kind: kind.refusedObjects });
  const added = P.diffOf({ stored: [dep('t1')], rendered: [dep('t1'), pvc('p2')] }), addedOk = P.diffOf({ stored: [dep('t1')], rendered: [dep('t1'), pvc('p2')] }, { sideReviewed: true });
  ok(!added.ok && added.needsSideReview && added.refusedObjects.length === 0 && addedOk.ok && addedOk.side.some((x) => x.kind === 'PersistentVolumeClaim' && x.change === 'added'), 'r7245 (d): an ADDED volume claim loses nothing of a person — it rides the review flag (refused without it, passed with it); a removed or changed one stays refused', { added, addedOk });
  const reviewsHome = mutant("ok: removedKeys.length === 0 && refusedObjects.length === 0 && (side.length === 0", "ok: removedKeys.length === 0 && (side.length === 0", 'the claim reviewed through');
  ok(reviewsHome.diffOf({ stored: [dep('t1'), pvc('p')], rendered: [dep('t1')] }, { sideReviewed: true }).ok === true, 'RED: a copy that lets a reviewed list carry the claim\'s removal would delete a person\'s home (the law above bites)');
  ok(red.diffOf({ stored: [dep('t1'), sec(['password', 'oldKey'])], rendered: [dep('t2'), sec(['password'])], secretRefs: [{ secret: 'vibespace-ada', key: 'oldKey' }] }, { sideReviewed: true }).ok === true, 'RED: with the removed key under the review flag the plan would stage it (the law above bites)');
}

console.log('§4 the argument arrays');
{
  const a = P.stageArgv({ release: 'u-ada', namespace: 'fleet-users', chart: './vibespace-user-0.2.0.tgz', id: '2026-12-a', sets: ['image.tag=9.9.9'] });
  ok(JSON.stringify(a) === JSON.stringify(['upgrade', 'u-ada', './vibespace-user-0.2.0.tgz', '-n', 'fleet-users', '--reuse-values', '--set', 'rollout.hold=true', '--set', 'podUpdate.generation=2026-12-a', '--set', 'image.tag=9.9.9', '--description', 'pod-update 2026-12-a']), 'the stage: today\'s upgrade with the stored values, HELD, the generation, the owner\'s --set, a description', a);
  ok(!a.some((x) => P.FORBIDDEN_FLAGS.includes(x)), 'no forbidden flag (--atomic, --force, --install, --wait, --recreate-pods …)');
  for (const [bad, re] of [['podRelease.key=AAAA', /the road's own keys/], ['rollout.hold=false', /the road's own keys/], ['podUpdate.generation=x', /the road's own keys/], ['image.tag=a\nb', /one line/], ['=x', /key=value/], ['a b=c', /plain names/]]) ok(re.test(threw(() => P.stageArgv({ release: 'u-ada', namespace: 'fleet-users', chart: 'c', id: '2026-12-a', sets: [bad] })) || ''), `an owner's --set ${JSON.stringify(bad)} is refused`);
  ok(/not an id/.test(threw(() => P.stageArgv({ release: 'u-ada', namespace: 'fleet-users', chart: 'c', id: 'Bad Id' })) || '') && /a path/.test(threw(() => P.stageArgv({ release: 'u-ada', namespace: 'fleet-users', chart: '--force', id: '2026-12-a' })) || ''), 'a bad id or a chart that looks like a flag is refused');
  for (const v of ['image.tag=2.4,rollout.hold=false', 'image.tag=2.4,podRelease.key=AAAA', 'image.tag=a\\,b']) ok(/one key per --set — a value with a comma or a backslash is refused \(helm would split it\); a list goes in a values file \(-f\)/.test(threw(() => P.checkedSet(v)) || ''), `r7201 (3): an owner's extra setting cannot reach the road's own keys through helm's comma split — refused by name: ${v}`);
  const splits = mutant("  if (/[,\\\\]/.test(v)) throw refusal(", "  if (false) throw refusal(", 'the comma passed');
  ok(splits.checkedSet('image.tag=2.4,rollout.hold=false') === 'image.tag=2.4,rollout.hold=false', 'RED: without the check «image.tag=2.4,rollout.hold=false» rides one --set after the plan\'s hold and the stage runs UNHELD (the law above bites)');
  const MODEL = require(path.join(ROOT, 'src/pod-update-model.js'));
  ok(P.ID_RE === MODEL.ID_RE && /not an id/.test(threw(() => P.stageArgv({ release: 'u-ada', namespace: 'fleet-users', chart: 'c', id: '2026-12-' })) || '') && /not an id/.test(threw(() => P.releasePatch('2026-12.')) || ''), 'r7201 (a): the plan\'s form of a target\'s id IS the model\'s (one source) — an id ending in a dash or a dot is refused');
  const dashed = [() => P.stageArgv({ release: '-n', namespace: 'fleet-users', chart: 'c', id: '2026-12-a' }), () => P.stageArgv({ release: 'u-ada', namespace: '-n', chart: 'c', id: '2026-12-a' }), () => P.stageArgv({ release: 'u-ada\n', namespace: 'fleet-users', chart: 'c', id: '2026-12-a' }), () => P.releaseArgv({ deployment: '-x', namespace: 'fleet-users', id: '2026-12-a' }), () => P.releaseArgv({ deployment: 'vibespace-ada\n', namespace: 'fleet-users', id: '2026-12-a' }), () => P.adoptArgv({ release: '--force', namespace: 'fleet-users', chart: 'c', valuesFile: '/tmp/x.json' })];
  ok(dashed.every((fn) => /not a name/.test(threw(fn) || '')), 'r7201 (e): a name that begins with a dash or ends in a line break never reaches an argument array (refused by name)');
  const p = P.releasePatch('2026-12-a'), r = P.releaseArgv({ deployment: 'vibespace-ada', namespace: 'fleet-users', id: '2026-12-a' });
  ok(JSON.stringify(p) === JSON.stringify([{ op: 'test', path: '/spec/paused', value: true }, { op: 'test', path: '/spec/template/metadata/annotations/vibespace-built-for', value: '2026-12-a' }, { op: 'replace', path: '/spec/paused', value: false }]) && r.join(' ').startsWith('patch deployment vibespace-ada -n fleet-users --type json -p '), 'the release: test the hold, test the template\'s id, lift the hold — from constants and the id only', r);
  const red = mutant("    { op: 'test', path: '/spec/paused', value: true },\n", '', 'the hold test dropped');
  ok(red.releasePatch('2026-12-a').length === 2, 'RED: without the hold test the patch could lift a release that was never held (the law above bites)');
  const redFlag = mutant("argv.push('--description', `pod-update ${id}`);", "argv.push('--wait', '--description', `pod-update ${id}`);", 'a wait added');
  ok(/forbidden flag/.test(threw(() => redFlag.stageActs({ id: '2026-12-a', releases: [base()], proving: [], chart: 'c' })) || ''), 'RED: a --wait slipped into the stage array is refused by the acts\' own check');
}

console.log('§5 the acts, the read-back, the printed plan, the closing block');
{
  const rel = FLEET.filter((r) => r.overrideFile);
  const acts = P.stageActs({ id: '2026-12-a', releases: rel, proving: ['u-cy'], chart: 'c' });
  ok(JSON.stringify(acts.map((x) => `${x.act} ${x.release}`)) === JSON.stringify(['stage u-cy', 'readBack u-cy', 'release u-cy', 'awaitReady u-cy', 'readPodBuiltFor u-cy', 'stage u-ada', 'readBack u-ada', 'stage u-bo', 'readBack u-bo']), 'the proving release first (stage, read back, the owner\'s release, ready, its pod\'s id), then the rest in name order', acts.map((x) => x.act + ' ' + x.release));
  const again = P.stageActs({ id: '2026-12-a', releases: rel.map((r) => ({ ...r, builtFor: '2026-12-a' })), proving: ['u-cy'], chart: 'c' });
  ok(again.filter((x) => x.act === 'stage').length === 0 && again.filter((x) => x.act === 'skip').length === 3 && again.some((x) => x.act === 'release' && x.release === 'u-cy'), 'a re-run: what already carries the id and is held is not staged again; the held proving release is still released', again.map((x) => x.act + ' ' + x.release));
  const after = P.stageActs({ id: '2026-12-a', releases: rel.map((r) => ({ ...r, builtFor: '2026-12-a', paused: r.release !== 'u-cy' })), proving: ['u-cy'], chart: 'c' });
  ok(!after.some((x) => x.release === 'u-cy' && (x.act === 'stage' || x.act === 'release')) && after.some((x) => x.act === 'skip' && x.release === 'u-cy' && /already released on this id: never held again/.test(x.why)), 'r7201 (b): a second run after the proving release was RELEASED never holds that running workload again (skipped, said)', after.map((x) => `${x.act} ${x.release}`));
  ok(JSON.stringify(P.readBack({ paused: true }, '2026-12-a')) === JSON.stringify({ ok: false, why: 'a fact unread: generation, observedGeneration, updatedReplicas, builtFor' }), 'r7245 (a): the read-back judges its facts by their read type — an empty read after a stage is refused by name, never «staged and held»');
  const looseBack = mutant("  if (unread.length) return { ok: false, why: `a fact unread: ${unread.join(', ')}` };\n", '', 'the read-back reads an empty read as staged');
  ok(looseBack.readBack({ paused: true, updatedReplicas: 0, builtFor: '2026-12-a' }, '2026-12-a').ok === true, 'RED: without that check a held, unobserved stage reads back as staged (the law above bites)');
  const typed = threw(() => P.stageActs({ id: '2026-12-a', releases: rel, proving: ['u-x\n\u001b[2J'], chart: 'c' })) || '';
  const idLines = P.planLines({ id: '2026-12-a\n\u001b[2J', pre: P.preflight(FLEET, { id: '2026-12-a', proving: ['u-ada', 'u-cy'] }), acts: [] });
  ok(/not a release of this plan/.test(typed) && !/[\r\n\u001b]/.test(typed) && idLines.every((l) => !/[\r\n\u001b]/.test(l)), 'r7245 (c): the owner-typed proving name in its refusal and the id in the plan\'s first and last lines go through the closed form', { typed, first: idLines[0] });
  ok(P.readBack(base({ builtFor: '2026-12-a' }), '2026-12-a').ok && P.readBack(base({ paused: false, builtFor: '2026-12-a' }), '2026-12-a').why === 'not held' && P.readBack(base({ updatedReplicas: 1, builtFor: '2026-12-a' }), '2026-12-a').why === 'a pod of the new template stands while held' && P.readBack(base(), '2026-12-a').why === 'its pending template carries another id', 'the read-back: held, observed, nothing rebuilt, the pending template carrying the id');
  const pre = P.preflight(FLEET, { id: '2026-12-a', proving: ['u-ada', 'u-cy'] }), lines = P.planLines({ id: '2026-12-a', pre, acts });
  ok(lines.filter((l) => /^ {2}WRITE /.test(l)).length === acts.filter((x) => P.WRITING.has(x.act)).length && lines.some((l) => /1 by hand/.test(l)) && /^afterwards: /.test(lines[lines.length - 1]), 'the printed plan: the releases by class, each act marked WRITE or read, what stands afterwards (the owner reads it before the second word)', lines);
  const cb = P.closingBlock({ releases: [base({ builtFor: '2026-12-a' })], record: false, code: false, role: false, binding: false, serviceReplicas: 0, target: false });
  ok(cb[0] === 'WHAT STANDS NOW:' && /u-ada: held; template for 2026-12-a/.test(cb[1]) && /the access rule absent · its binding absent · the service at zero · the target absent/.test(cb[2]), 'the closing block: each release held or not, the records, the access rule, its binding, the service and the target', cb);
  const holds = (mod) => mod.closingBlock({ releases: [{ release: 'u-ada', paused: false, builtFor: '2026-12-a' }, { release: 'u-bo' }, { release: 'u-cy', noDeployment: true }, { release: 'other-chart', noUser: true }] }).slice(1, 5).map((l) => l.trim()), guessed = mutant("r.noDeployment === true ? 'no Deployment stands' : typeof r.paused !== 'boolean' ? 'its Deployment not read' : `", '`', 'a hold nobody read said as not held');
  ok(holds(P).join('|') === `u-ada: not held; template for 2026-12-a|u-bo: its Deployment not read|u-cy: no Deployment stands|other-chart: ${P.NO_USER}` && holds(guessed).slice(0, 3).join('|') === 'u-ada: not held; template for 2026-12-a|u-bo: not held; template for no id|u-cy: not held; template for no id', 'the closing block says «not held» only of a hold that was read; a Deployment not read, one that does not stand, and a release of another chart are said as that; RED: a copy that does not ask calls both «not held»', { tree: holds(P), red: holds(guessed) });
}

console.log('§6 the seed (the wire\'s form) and the adopt');
{
  const crypto = require('node:crypto');
  const W = require(path.join(ROOT, 'src/pod-release-wire.js'));
  const seed = crypto.randomBytes(32).toString('base64'), URL = 'http://releaser.rollout-system.svc:8080';   // made up (an ORIGIN: the wire's fixed path is the pod's); the seed made at run time
  const txt = P.seedValuesText({ url: URL, key: seed }), parsed = JSON.parse(txt);
  ok(parsed.podRelease.url === URL && parsed.podRelease.key === seed && Object.keys(parsed).length === 1 && Object.keys(parsed.podRelease).length === 2, 'the values text: exactly { podRelease: { url, key } } — the file the runner writes 0600 and hands Helm by -f');
  for (const [k, u, re] of [['not a seed', URL, /44-character base64/], [seed.slice(0, 43) + 'B=', URL, /44-character base64/], [seed, 'http://user@releaser/x', /no user part/], [seed, 'ftp://releaser/x', /http or https/], [seed, 'http://' + 'a'.repeat(200), /at most 200/]]) {
    const m = threw(() => P.seedValuesText({ url: u, key: k }));
    ok(re.test(m || '') && !(m || '').includes(seed), `a bad pair is refused, naming the field and never the seed (${re})`, m);
  }
  for (const u of [URL + '/v1/release', URL + '/?x=1', URL + '/#y', 'http://Releaser.rollout-system.svc:8080', 'http://releaser:80', 'https://releaser:443', 'http://releaser:08080', 'http://010.1.1.1', 'http://xn--zz.svc', 'http://releaser:65536']) {
    const m = threw(() => P.seedValuesText({ url: u, key: seed }));
    ok(/http or https ORIGIN/.test(m || '') && !(m || '').includes(seed), `an address the pod would read as no road is refused BEFORE anything is written: ${u}`, m);
  }
  ok(P.seedValuesText({ url: URL + '/', key: seed }, { parseRoad: () => ({}) }).includes(URL + '/') && P.seedValuesText({ url: 'http://10.0.0.7:8080', key: seed }, { parseRoad: null }).includes('10.0.0.7'), 'an origin with one trailing slash and a dotted address pass');
  const judged = []; const m2 = threw(() => P.seedValuesText({ url: URL, key: seed }, { parseRoad: (v) => { judged.push(v.url); return null; } }));
  ok(/own model reads this address and seed as no road/.test(m2 || '') && judged.join() === URL && !(m2 || '').includes(seed), 'THE POD IS THE JUDGE: where the pod\'s model carries its parser, a road it refuses is refused here too, before anything is written', m2);
  const outs = (M) => { const o = []; const t = (fn) => { try { o.push(JSON.stringify(fn())); } catch (e) { o.push(String(e.message)); } };
    t(() => M.seedValuesText({ url: URL + '/v1/release', key: seed })); t(() => M.seedValuesText({ url: URL, key: seed.slice(0, 43) + 'B=' })); t(() => M.seedValuesText({ url: URL, key: seed }, { parseRoad: () => null }));
    t(() => M.recordRow({ who: 'Bad Who', deployment: 'vibespace-ada', seed }, crypto)); t(() => M.recordRow({ who: 'ada', deployment: 'vibespace-ada', seed }, crypto));
    t(() => M.adoptArgv({ release: 'u-ada', namespace: 'fleet-users', chart: './c.tgz', valuesFile: '/tmp/vs-stage-x/u-ada.json' })); t(() => M.stageArgv({ release: 'u-ada', namespace: 'fleet-users', chart: 'c', id: '2026-12-a', valuesFile: '/tmp/vs-stage-x/u-ada.json' }));
    t(() => M.planLines({ id: '2026-12-a', pre: M.preflight(FLEET, { id: '2026-12-a', proving: ['u-ada', 'u-cy'] }), acts: [] })); t(() => M.closingBlock({ releases: [base({ builtFor: '2026-12-a' })] }));
    return o; };
  const every = outs(P);
  ok(every.length === 9 && every.every((x) => !x.includes(seed)), 'r7201 (e): THE SEED IN NO OUTPUT — every refusal (a bad address, a bad seed, the pod\'s own no), the record\'s row, both argument arrays, the printed plan and the closing block');
  const leaky = mutant("  if (!urlOk(url)) throw refusal('the release service\\'s address", "  if (!urlOk(url)) throw refusal(key + ' the release service\\'s address", 'the seed put in a refusal');
  ok(outs(leaky).some((x) => x.includes(seed)), 'RED: a copy that puts the seed into a refusal is caught by that leg (it really bites)');
  const row = P.recordRow({ who: 'ada', deployment: 'vibespace-ada', seed }, crypto);
  ok(row.pub === W.publicOfSeed(seed, crypto) && W.KEY_RE.test(row.pub) && Object.keys(row).join() === 'who,deployment,pub' && !JSON.stringify(row).includes(seed), 'the record\'s row: the name, the Deployment and the public half through the WIRE\'s own publicOfSeed — never the seed');
  ok(P.keyNeeded({ hasKey: false }) && P.keyNeeded({}) && !P.keyNeeded({ hasKey: true }), 'a seed is minted only where the stored values carry none');
  const ad = P.adoptArgv({ release: 'u-ada', namespace: 'fleet-users', chart: './c.tgz', valuesFile: '/tmp/vs-stage-x/u-ada.json' });
  ok(JSON.stringify(ad) === JSON.stringify(['upgrade', 'u-ada', './c.tgz', '-n', 'fleet-users', '--reuse-values', '--set', 'rollout.hold=true', '-f', '/tmp/vs-stage-x/u-ada.json', '--description', 'adopt the release road']) && !ad.join(' ').includes(seed), 'the adopt: the new chart, HELD, the road\'s field by the values FILE — the seed on no argument');
  ok(/absolute path/.test(threw(() => P.adoptArgv({ release: 'u-ada', namespace: 'fleet-users', chart: 'c', valuesFile: 'rel.json' })) || '') && P.stageArgv({ release: 'u-ada', namespace: 'fleet-users', chart: 'c', id: '2026-12-a', valuesFile: '/tmp/vs-stage-x/a.json' }).slice(-4).join(' ') === '-f /tmp/vs-stage-x/a.json --description pod-update 2026-12-a', 'a values file only by an absolute path; a stage may carry a freshly minted seed\'s file');
  const good = { template: false, side: [{ kind: 'Deployment', name: 'vibespace-ada', change: 'changed outside its pod template' }, { kind: 'Secret', name: 'vibespace-ada-preset-override', change: 'changed' }, { kind: 'NetworkPolicy', name: 'vibespace-ada', change: 'changed' }], removedKeys: [] };
  ok(P.adoptDiffOk(good, { deployment: 'vibespace-ada' }).ok, 'the adopt\'s diff accepted EXACTLY: the paused line, the override key, the egress entry');
  const bad = P.adoptDiffOk({ ...good, side: [...good.side, { kind: 'Service', name: 'vibespace-ada', change: 'changed' }] }, { deployment: 'vibespace-ada' }), tpl = P.adoptDiffOk({ ...good, template: true }, { deployment: 'vibespace-ada' });
  ok(!bad.ok && JSON.stringify(bad.extra) === '["Service/vibespace-ada/changed"]' && !tpl.ok, 'anything more — another object, a pod-template change (a restart) — refuses the adopt by name', { bad, tpl });
  const red = mutant('  return { ok: !d.template && extra.length === 0 &&', '  return { ok: extra.length === 0 &&', 'the template change let through');
  ok(red.adoptDiffOk({ ...good, template: true }, { deployment: 'vibespace-ada' }).ok === true, 'RED: an adopt that lets a pod-template change through would restart pods (the law above bites)');
  // WHAT MORE it would change, in words: each thing named (a key gone and an object never staged too), the spaces kept, no escape of a name on the terminal
  const MORE = { side: [...good.side, { kind: 'Deployment', name: 'other\u001b[2J', change: 'changed outside its pod template' }], removedKeys: [{ secret: 'made-up-keys', key: 'made-up' }], refusedObjects: [{ kind: 'PersistentVolumeClaim', name: 'home-ada', change: 'no longer mounted by vibespace-ada' }] };
  const moreOf = (PP, d) => PP.adoptDiffOk({ ...good, ...d }, { deployment: 'vibespace-ada' }).words;
  ok(moreOf(P, MORE) === 'Deployment/other?[2J/changed outside its pod template, the key made-up of made-up-keys removed, PersistentVolumeClaim/home-ada no longer mounted by vibespace-ada' && moreOf(P, { template: true }) === 'the pod template' && moreOf(P, {}) === '' && P.phrase('a b\nc\u202ed') === 'a b?c?d' && P.phrase('x'.repeat(300)).length === 200, 'what more an adopt or a rekey would change is said in words, each thing named, no escape and no line break in them', moreOf(P, MORE));
  const oneName = mutant('.map((x) => phrase(x, 160))', '.map((x) => shown(x, 80))', 'the words taken for one name'), changedOnly = mutant('[...extra, ...gone, ...never]', '[...extra]', 'the changed objects alone');
  ok(moreOf(oneName, MORE).includes('changed?outside?its?pod?template') && moreOf(changedOnly, { removedKeys: MORE.removedKeys }) === '' && moreOf(changedOnly, { refusedObjects: MORE.refusedObjects }) === '', 'RED: a copy that takes the words for one name says a «?» for each space; one that names the changed objects alone refuses with no reason (the law above bites)');
}

console.log('§7 the cure round (主开发 r7313)');
{
  const dep = (t, claims) => ({ kind: 'Deployment', name: 'vibespace-ada', specDigest: 'spec-1', templateDigest: t, claims });
  const moved = P.diffOf({ stored: [dep('t1', ['home-ada'])], rendered: [dep('t2', ['home-bo'])] }, { sideReviewed: true });
  const gone = P.diffOf({ stored: [dep('t1', ['home-ada'])], rendered: [dep('t2', [])] }, { sideReviewed: true });
  ok(!moved.ok && moved.refusedObjects.some((x) => x.kind === 'PersistentVolumeClaim' && x.name === 'home-ada' && x.change === 'no longer mounted by vibespace-ada') && moved.side.some((x) => x.name === 'home-bo' && x.change === 'newly mounted by vibespace-ada') && !gone.ok && gone.refusedObjects.length === 1, 'M2: THE HOME A WORKLOAD MOUNTS — a claim the stored template names, changed (another existingClaim) or gone (the home volume dropped), is REFUSED with the review flag on: never only «the pod template changes»', { moved, gone });
  const more = P.diffOf({ stored: [dep('t1', ['home-ada'])], rendered: [dep('t2', ['home-ada', 'scratch-ada'])] }), moreOk = P.diffOf({ stored: [dep('t1', ['home-ada'])], rendered: [dep('t2', ['home-ada', 'scratch-ada'])] }, { sideReviewed: true });
  ok(!more.ok && more.needsSideReview && more.refusedObjects.length === 0 && moreOk.ok, 'M2: a NEWLY named claim loses nothing of a person — it rides the review flag', { more, moreOk });
  const homeless = mutant("      for (const c of was) if (!now.includes(c)) refusedObjects.push({ kind: 'PersistentVolumeClaim', name: c, change: `no longer mounted by ${o.name}` });\n", '', 'the home claim not judged');
  ok(homeless.diffOf({ stored: [dep('t1', ['home-ada'])], rendered: [dep('t2', ['home-bo'])] }, { sideReviewed: true }).ok === true, 'RED: without the rule a reviewed stage remounts a person\'s pod on another claim (the law above bites)');
  const sec = (name, keys) => ({ kind: 'Secret', name, digest: 'd', keys });
  const refs = [{ secret: 'vibespace-ada', key: 'password' }, ...['mons', 'fsName', 'client', 'key', 'path'].map((key) => ({ secret: 'u-ada-opslog', key }))];
  const ext = P.diffOf({ stored: [dep('t1', []), sec('vibespace-ada', ['password'])], rendered: [dep('t2', []), sec('vibespace-ada', ['password'])], secretRefs: refs });
  const own = P.diffOf({ stored: [dep('t1', []), sec('vibespace-ada', ['password']), sec('own-ada', ['k'])], rendered: [dep('t1', []), sec('vibespace-ada', ['password'])], secretRefs: [{ secret: 'own-ada', key: 'k' }] }, { sideReviewed: true });
  ok(ext.ok && ext.removedKeys.length === 0 && JSON.stringify(ext.outside) === '["u-ada-opslog"]' && !own.ok && JSON.stringify(own.removedKeys) === JSON.stringify([{ secret: 'own-ada', key: 'k' }]), 'M4: a Secret NEITHER stream renders (the chart\'s operations-log Secret, minted by hand) is named OUTSIDE the release — never a removed key; a Secret the release rendered and drops still is one', { ext, own: own.removedKeys });
  const counted = mutant("    if (!now && !S.has(`Secret/${ref.secret}`)) { outside.add(ref.secret); continue; }\n", '', 'the outside Secret counted removed');
  ok(counted.diffOf({ stored: [dep('t1', []), sec('vibespace-ada', ['password'])], rendered: [dep('t2', []), sec('vibespace-ada', ['password'])], secretRefs: refs }).removedKeys.length === 5, 'RED: the form of the round\'s tip refuses every stage of such a release with false words (the law above bites)');
  const nr = P.closingBlock({ releases: [], record: null, code: null, role: null, binding: null, serviceReplicas: null, target: null, policy: null, policyBinding: null });
  ok(/the record not read · the code not read · the access rule not read · its binding not read · the service not read · the target not read/.test(nr[1]) && /the fence not read · its binding not read/.test(nr[2]), 'the closing block says «not read» for a presence never read — never «absent» (a get that timed out or was refused)', nr);
  const svcAbsent = P.closingBlock({ releases: [], service: false, serviceReplicas: null }), svcUnread = P.closingBlock({ releases: [], service: null, serviceReplicas: null }), svcZero = P.closingBlock({ releases: [], service: true, serviceReplicas: 0 });
  ok(/the service absent/.test(svcAbsent[1]) && /the service not read/.test(svcUnread[1]) && /the service at zero/.test(svcZero[1]), 'the follow (the scenes\' find): the release service ABSENT when its read answered «not found», «not read» only when the read failed — never one for the other', { svcAbsent: svcAbsent[1], svcUnread: svcUnread[1] });
  const svcBlind = mutant("const serviceWords = (x) => (x && x.service === false ? 'absent' : ", "const serviceWords = (x) => (", 'the service absent read as unread');
  ok(/the service not read/.test(svcBlind.closingBlock({ releases: [], service: false, serviceReplicas: null })[1]), 'RED: the form of the cure\'s tip says «not read» for a service the cluster answered absent (the leg above bites)');
  const absentForUnread = mutant("yes = (b) => (b === true ? 'present' : b === false ? 'absent' : 'not read')", "yes = (b) => (b ? 'present' : 'absent')", 'unread said absent');
  ok(/the record absent/.test(absentForUnread.closingBlock({ releases: [], record: null })[1]), 'RED: the present/absent form says «absent» for a presence never read (the law above bites)');
  const fa = (o = {}) => base({ adopted: false, hasKey: false, paused: false, pendingTemplate: false, updatedReplicas: 1, ...o });
  ok(JSON.stringify(P.adoptChoice(fa())) === '{"act":"adopt"}', 'the adopt\'s choice: a release read whole, deployed, settled, not adopted, no key — adopt it');
  const unr = P.adoptChoice(fa({ adopted: null, hasKey: null, overrideFile: null }));
  ok(unr.refused === 'a fact unread: adopted, hasKey, overrideFile', 'M1: stored values that were NOT read refuse the adopt BY NAME — never a new seed minted over a standing one', unr);
  const takes = mutant("  if (unread.length) return { refused: `a fact unread: ${unread.join(', ')}` };\n", '', 'the adopt reads unread as a choice');
  ok(!takes.adoptChoice(fa({ adopted: null, hasKey: null, overrideFile: null })).refused, 'RED: without the check an unread release gets a choice of its own (the law above bites)');
  const words = (o) => P.adoptChoice(fa(o));
  const said = { failed: words({ revisionStatus: 'failed' }), observed: words({ observedGeneration: 3 }), settling: words({ updatedReplicas: 0 }), adopted: words({ adopted: true, hasKey: true, paused: true, updatedReplicas: 0 }), adoptedMoving: words({ adopted: true, hasKey: true, observedGeneration: 3 }), byHandMoving: words({ overrideFile: false, observedGeneration: 3 }), pausedByHand: words({ paused: true, updatedReplicas: 0 }), key: words({ hasKey: true }), byHand: words({ overrideFile: false }), kind: words({ kind: 'StatefulSet' }) };
  ok(/roll it back to its last deployed revision \(helm rollback\)/.test(said.failed.refused || '') && /mid-rollout/.test(said.observed.refused || '') && /mid-rollout/.test(said.settling.refused || '') && /already adopted — its live workload held: nothing written to it/.test(said.adopted.skip || '') && /already adopted — its live workload mid-rollout/.test(said.adoptedMoving.skip || '') && said.adoptedMoving.as === 'adopted' && said.byHandMoving.as === 'byHand' && /^paused outside the road/.test(said.pausedByHand.refused || '') && /a key stands/.test(said.key.refused || '') && /by-hand road/.test(said.byHand.skip || '') && /not of the chart's kind/.test(said.kind.refused || ''), 'S3: a newest revision not deployed named with the next step (as the stage names it); the LIVE workload observed and settled; adopted skipped with the live state said — mid-rollout too (r7393 (8): the adopt writes nothing to it, so it never refuses the whole run); a workload paused by hand outside the road refused before any write (r7393 (3)); a standing key refused; no override file skipped', said);
  const handPaused = mutant("  if (r.paused === true) return { refused: 'paused outside the road (held by hand while its record holds no hold): release it by hand, or adopt it by hand' };\n", '', 'a hand-paused workload adopted');
  ok(handPaused.adoptChoice(fa({ paused: true, updatedReplicas: 0 })).act === 'adopt', 'RED: without the rule a workload paused by hand is written and then read back «with a pod restarting» (the law above bites)');
  ok(P.adoptClosing({ adopted: [], skipped: ['u-ada'], byHand: ['u-bo'] }) === 'NOTHING ADOPTED; skipped (already adopted): u-ada; by hand (no override file): u-bo' && P.adoptClosing({ adopted: ['u-cy', 'u-di'], skipped: [], byHand: [] }) === 'ADOPTED 2 release(s), each held with its road: u-cy, u-di', 'r7393 (2): the adopt\'s closing word names the adopted, the skipped and the by-hand releases — «NOTHING ADOPTED» when none was', P.adoptClosing({ adopted: [], skipped: ['u-ada'], byHand: ['u-bo'] }));
  const back = { paused: true, generation: 4, observedGeneration: 4, replicas: 1, updatedReplicas: 1, adopted: true, hasKey: true };
  ok(P.adoptReadBack(back).ok && P.adoptReadBack({ ...back, paused: undefined }).why === 'not read (paused)' && P.adoptReadBack({ ...back, paused: false }).why === 'not held' && P.adoptReadBack({ ...back, observedGeneration: 3 }).why === 'not observed yet' && P.adoptReadBack({ ...back, updatedReplicas: 0 }).why === 'with a pod restarting' && P.adoptReadBack({ ...back, hasKey: false }).why === 'its record does not carry the road', 'S3: the adopt\'s read-back from the LIVE workload — held, observed, nothing restarted, the record carrying the road; a fact not read is «not read», never «not held»');
  const notHeld = mutant("  if (unread.length) return { ok: false, why: `not read (${unread.join(', ')})` };\n", '', 'unread read back as not held');
  ok(notHeld.adoptReadBack({ ...back, paused: undefined }).why === 'not held', 'RED: without the check a Deployment never read back reads «not held» (the law above bites)');
  ok(/pending-install — stored, maybe never applied/.test((P.preflight([base({ revisionStatus: 'pending-install', paused: undefined, generation: undefined, kind: undefined })], { id: '2026-12-a', proving: ['u-ada'] }).refused[0] || {}).why || '') && /uninstalled with its history kept/.test((P.preflight([base({ revisionStatus: 'uninstalled', deployment: null })], { id: '2026-12-a', proving: ['u-ada'] }).refused[0] || {}).why || ''), 'a newest revision not deployed is named FIRST with its true words — a pending install or an uninstalled release has no workload to read, never «a fact unread»');
}
report();
