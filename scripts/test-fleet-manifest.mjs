#!/usr/bin/env node
// ROW B-079b K5's RUNNERS, part R1 (lane bl-jobs; 主开发 r7254): THE MANIFEST READER (src/fleet-manifest.js) — PURE over planted
// helm and kubectl answers (made-up names): nothing here calls a cluster, helm or kubectl. Each law with its RED (an anchored
// mutant copy of the module, loaded the same way):
//   §1 a helm stream cut into its objects by the text helm writes: kinds, names, a Secret's KEY NAMES with its data left out of the
//      digest, a Deployment's digest with and without its pod template, the Secret keys its template names (flow and block form);
//      a document with no kind or name is COUNTED unread, never guessed
//   §2 the facts of one release: every fact the plan reads, typed; a Deployment that could not be read leaves its facts UNREAD; the
//      seed's PRESENCE only — its bytes never in the facts
//   §3 the status words: a fact unread, no road, the loud pending template NOT held, staged and held, at the target, releasing
//   §4 the cure round (主开发 r7313): the claims a workload's template names (M2), the reader's hazards — CRLF, no last newline,
//      a kind line inside a data block, a quoted kind and name, «---» inside a block scalar, a flow key whose value holds a colon,
//      two objects of one kind and name counted unread (S7) — a presence never read is null (M1), a newest revision not deployed
//      is a loud status (S5); each with its RED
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
const REL = 'src/fleet-manifest.js';
const M = require(path.join(ROOT, REL)), P = require(path.join(ROOT, 'src/fleet-stage-plan.js'));
const SRC = fs.readFileSync(path.join(ROOT, REL), 'utf8');
const MC = mutantCopies('fleet-manifest', ROOT);
const mutant = (from, to, name) => MC.load(REL, anchored(SRC, from, to, name), name.replace(/\W+/g, '-').slice(0, 40));

const STREAM = (o = {}) => [
  '---', '# Source: vibespace-user/templates/main.yaml', 'apiVersion: v1', 'kind: Secret', 'metadata:', '  name: vibespace-ada', '  labels: { app: vibespace }', 'type: Opaque',
  'data:', `  password: ${o.pw || 'cHc='}`, '  token: dG9r', ...(o.extraKey ? ['  extra: eA=='] : []),
  '---', 'apiVersion: v1', 'kind: Secret', 'metadata:', '  name: vibespace-ada-preset-override', 'stringData: { settings.json: "{}" }',
  '---', 'apiVersion: apps/v1', 'kind: Deployment', 'metadata:', '  name: vibespace-ada', 'spec:', `  replicas: ${o.replicas || 1}`, '  paused: true', '  strategy: { type: Recreate }',
  '  template:', '    metadata:', '      annotations:', `        vibespace-built-for: "${o.id || '2026-12-a'}"`, '    spec:', '      containers:', '        - name: vibespace',
  '          env:', '            - name: VIBESPACE_PASSWORD', '              valueFrom: { secretKeyRef: { name: vibespace-ada, key: password } }',
  '            - name: TOKEN', '              valueFrom:', '                secretKeyRef:', '                  name: vibespace-ada', '                  key: token',
  '          ports:', '          - containerPort: 3456', `        - name: ${o.second || 'second'}`,
  '      volumes:', '        - name: home', `          persistentVolumeClaim: { claimName: ${o.claim || 'vibespace-ada'} }`, '        - name: scratch', '          persistentVolumeClaim:', `            claimName: "${o.claim2 || 'scratch-ada'}"`, '            readOnly: true',
  '---', 'apiVersion: v1', 'kind: PersistentVolumeClaim', 'metadata:', '  name: vibespace-ada', 'spec: { accessModes: [ReadWriteOnce] }',
  '---', '# Source: an empty document', '---', 'apiVersion: v1', 'kind: ConfigMap', 'data: { a: b }', ''].join('\n');
const by = (objs, kind, name) => objs.find((x) => x.kind === kind && x.name === name);

console.log('§1 a helm stream, cut into objects');
{
  const m = M.manifestObjects(STREAM());
  ok(m.objects.length === 4 && m.unread === 1 && m.objects.map((x) => `${x.kind}/${x.name}`).join() === 'Secret/vibespace-ada,Secret/vibespace-ada-preset-override,Deployment/vibespace-ada,PersistentVolumeClaim/vibespace-ada', 'four objects by kind and name; the ConfigMap with no name is COUNTED unread, never guessed', m.objects.map((x) => `${x.kind}/${x.name}`));
  const sec = by(m.objects, 'Secret', 'vibespace-ada'), ov = by(m.objects, 'Secret', 'vibespace-ada-preset-override'), dep = by(m.objects, 'Deployment', 'vibespace-ada');
  ok(JSON.stringify(sec.keys) === '["password","token"]' && JSON.stringify(ov.keys) === '["settings.json"]' && !JSON.stringify(m.objects).includes('cHc='), 'a Secret\'s key NAMES (block and flow form) — no value of it anywhere in the objects');
  ok(JSON.stringify(dep.secretRefs) === JSON.stringify([{ secret: 'vibespace-ada', key: 'password' }, { secret: 'vibespace-ada', key: 'token' }]) && JSON.stringify(M.storedSecretRefs(m.objects)) === JSON.stringify(dep.secretRefs), 'the Secret keys the pod template names (the flow and the block form)', dep.secretRefs);
  const pw = by(M.manifestObjects(STREAM({ pw: 'b3RoZXI=' })).objects, 'Secret', 'vibespace-ada'), added = by(M.manifestObjects(STREAM({ extraKey: true })).objects, 'Secret', 'vibespace-ada');
  ok(pw.digest === sec.digest && added.digest === sec.digest && JSON.stringify(added.keys) === '["extra","password","token"]', 'a Secret\'s digest leaves its data out (a changed value moves nothing); an added key shows in its keys');
  const leaky = mutant("    for (const k of ['data', 'stringData']) { const i = keyIndex(lines, k, 0); if (i >= 0) { drop.add(i); blockAt(lines, i).forEach((_, j) => drop.add(i + 1 + j)); } }\n", '', 'the data kept in the digest');
  ok(by(leaky.manifestObjects(STREAM({ pw: 'b3RoZXI=' })).objects, 'Secret', 'vibespace-ada').digest !== by(leaky.manifestObjects(STREAM()).objects, 'Secret', 'vibespace-ada').digest, 'RED: a copy that keeps the data in the digest sees a changed value as a changed Secret (the law above bites)');
  const t2 = by(M.manifestObjects(STREAM({ id: '2026-12-b' })).objects, 'Deployment', 'vibespace-ada'), r2 = by(M.manifestObjects(STREAM({ replicas: 2 })).objects, 'Deployment', 'vibespace-ada'), c2 = by(M.manifestObjects(STREAM({ second: 'third' })).objects, 'Deployment', 'vibespace-ada');
  ok(t2.templateDigest !== dep.templateDigest && t2.specDigest === dep.specDigest && r2.specDigest !== dep.specDigest && r2.templateDigest === dep.templateDigest && c2.templateDigest !== dep.templateDigest, 'the pod template apart from the rest of the spec: a changed template annotation or a later container moves the template only; replicas move the spec only');
  const whole = mutant('templateDigest: digestOf(tpl.join(\'\\n\'))', 'templateDigest: digestOf(lines.join(\'\\n\'))', 'the template not cut out');
  const wd = by(whole.manifestObjects(STREAM({ replicas: 2 })).objects, 'Deployment', 'vibespace-ada'), wd0 = by(whole.manifestObjects(STREAM()).objects, 'Deployment', 'vibespace-ada');
  ok(wd.templateDigest !== wd0.templateDigest, 'RED: a copy that digests the whole document as «the template» reads a replicas change as a template change (the law above bites)');
  const guess = mutant('  if (!kind || !name) return null;', "  if (!kind) return null;", 'a nameless object guessed');
  ok(guess.manifestObjects(STREAM()).unread === 0, 'RED: a copy that keeps a nameless document hides an unread one (the law above bites)');
}

console.log('§2 the facts of one release');
{
  const seed = ['QUJD', 'REVG'].join('').repeat(5) + 'QUJDREVGQUI=';   // made up, built at run time
  const values = { user: 'ada', rollout: { hold: true }, presets: { volume: true }, podRelease: { url: 'http://releaser.rollout-system.svc:8080', key: seed } };
  const dep = { kind: 'Deployment', metadata: { name: 'vibespace-ada', generation: 5 }, spec: { replicas: 1, paused: true, template: { metadata: { annotations: { 'vibespace-built-for': '2026-12-a' } }, spec: { containers: [{ name: 'vibespace' }] } } }, status: { observedGeneration: 5, updatedReplicas: 0 } };
  const f = M.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values, deployment: dep }, P.classOf);
  ok(P.unreadOf(f).length === 0 && f.deployment === 'vibespace-ada' && f.adopted && f.overrideFile && f.hasKey === true && f.pendingTemplate && f.builtFor === '2026-12-a' && f.replicas === 1 && f.updatedReplicas === 0, 'every fact the plan reads is read and typed (a held template pending, its built-for id, the seed\'s PRESENCE)', f);
  ok(!JSON.stringify(f).includes(seed), 'the seed\'s bytes are in no fact');
  const leaky = mutant('    hasKey: read ? typeof pr.key === \'string\' && pr.key.length > 0 : null,', '    hasKey: pr.key,', 'the seed copied into the facts');
  ok(JSON.stringify(leaky.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values, deployment: dep }, P.classOf)).includes(seed), 'RED: a copy that copies the key into the facts carries the seed (the law above bites)');
  const none = M.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values, deployment: null }, P.classOf);
  ok(JSON.stringify(P.unreadOf(none)) === JSON.stringify(['paused', 'pendingTemplate', 'generation', 'observedGeneration', 'replicas', 'updatedReplicas', 'templateClass', 'kind', 'builtFor']), 'a Deployment that could not be read leaves every Deployment fact UNREAD (the plan then refuses it by those names)', P.unreadOf(none));
  const bare = M.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values: { user: 'ada' }, deployment: { ...dep, spec: { ...dep.spec, replicas: undefined }, status: { observedGeneration: 5 } } }, P.classOf);
  ok(bare.replicas === 1 && bare.updatedReplicas === 0 && !bare.adopted && !bare.hasKey && P.unreadOf(bare).length === 0, 'the API\'s omitted counts read as the platform\'s own (replicas 1, updated 0); a release never adopted and with no key reads so');
}

console.log('§3 the status words');
{
  const base = { release: 'u-ada', revisionStatus: 'deployed', overrideFile: true, hasKey: true, paused: true, pendingTemplate: true, builtFor: '2026-12-a', replicas: 1, updatedReplicas: 0 };
  const w = (o) => M.statusOf({ ...base, ...o }, '2026-12-a', { unread: () => [] }).word;
  ok(w({}) === 'staged and held' && w({ paused: false, pendingTemplate: false, updatedReplicas: 1 }) === 'at the target' && w({ paused: false, pendingTemplate: true }) === 'pending template, NOT held' && w({ builtFor: '2026-11-a' }) === 'held for another target' && w({ paused: false, pendingTemplate: false, builtFor: '2026-11-a', updatedReplicas: 0 }) === 'releasing' && w({ hasKey: false }) === 'no road (by hand)' && w({ paused: false, pendingTemplate: false, builtFor: '2026-11-a', updatedReplicas: 1 }) === 'not staged', 'each status word from the facts and the target\'s id');
  ok(M.statusOf(base, '2026-12-a', { unread: () => ['paused'] }).word === 'a fact unread: paused' && M.statusOf({ ...base, paused: false, pendingTemplate: true }, '2026-12-a').loud === true, 'a fact unread comes first and is loud; so is a pending template NOT held');
  const bare = (mod, over = {}) => mod.statusOf({ release: 'u-ada', revisionStatus: 'deployed', overrideFile: true, hasKey: true, noDeployment: true, ...over }, '2026-12-a', { unread: () => ['paused'] }), unasked = mutant("  if (f.noDeployment === true) return { word: 'no Deployment stands', loud: true };", '  ', 'no Deployment said as a fact unread');
  ok(bare(M).word === 'no Deployment stands' && bare(M).loud === true && /pending-install/.test(bare(M, { revisionStatus: 'pending-install' }).word) && bare(unasked).word === 'a fact unread: paused', 'a release with no Deployment at all is said as that, loud, after its newest revision\'s own words; RED: a copy that does not ask names a fact nobody could have read', { tree: bare(M), red: bare(unasked) });
  // 主开发 r15290: a release of another chart was read (its values name no user); the word of a fact unread carries that it was not, for the command's end
  const alien = (mod, over = {}) => mod.statusOf({ release: 'other-chart', revisionStatus: 'deployed', noUser: true, ...over }, '2026-12-a', { unread: () => ['paused'] }), taken = mutant("  if (f.noUser === true) return { word: NO_USER, loud: false };", '  ', 'another chart said as a fact unread');
  ok(/^not a workspace of this chart /.test(alien(M).word) && alien(M).loud === false && !alien(M).unread && /pending-install/.test(alien(M, { revisionStatus: 'pending-install' }).word) && alien(taken).unread === true && !bare(M).unread && !M.statusOf(base, '2026-12-a').unread, 'a release of another chart is said as that, quietly, after its newest revision\'s own words, and is no fact unread; RED: a copy that does not ask names a fact nobody asked for', { tree: alien(M), red: alien(taken) });
  // the revision's words come first, and hide no read that failed: the status ends 1 on it. One the cluster answered about (another chart, no Deployment) was read
  const midway = (mod, over = {}) => mod.statusOf({ release: 'u-ada', revisionStatus: 'pending-upgrade', ...over }, '2026-12-a', { unread: () => ['paused'] }), hushed = mutant('...(!told && unread(f).length ? { unread: true } : {})', '', 'a read that failed hidden by the revision');
  ok(/pending-upgrade/.test(midway(M).word) && midway(M).unread === true && [{ noUser: true }, { noDeployment: true }].every((o) => /pending-upgrade/.test(midway(M, o).word) && !midway(M, o).unread) && /pending-upgrade/.test(midway(hushed).word) && !midway(hushed).unread, 'a release whose newest revision is not at its end is said by that, and a fact of it that was not read is told beside it; RED: a copy that says the revision alone hides the read that failed (the law above bites)', { tree: midway(M), red: midway(hushed) });
}

console.log('§4 the cure round (主开发 r7313)');
{
  const dep = by(M.manifestObjects(STREAM()).objects, 'Deployment', 'vibespace-ada'), moved = by(M.manifestObjects(STREAM({ claim: 'home-bo' })).objects, 'Deployment', 'vibespace-ada');
  ok(JSON.stringify(dep.claims) === '["scratch-ada","vibespace-ada"]' && JSON.stringify(moved.claims) === '["home-bo","scratch-ada"]', 'M2: the claims a workload\'s template names — the chart\'s flow form and the block form, quotes off — kept apart from «the template changes»', { dep: dep.claims, moved: moved.claims });
  const blindClaims = mutant(', claims: cl.names, claimsUnread: cl.unread };', ' };', 'the claims not kept');
  ok(by(blindClaims.manifestObjects(STREAM({ claim: 'home-bo' })).objects, 'Deployment', 'vibespace-ada').claims === undefined, 'RED: a reader that keeps no claim starves the plan\'s refusal of its fact (the law above bites)');
  const names = (t) => { const m = M.manifestObjects(t); return JSON.stringify([m.unread, m.objects.map((x) => `${x.kind}/${x.name}:${x.digest}:${(x.keys || []).join('+')}`)]); };
  const crlf = STREAM().replace(/\n/g, '\r\n'), crOnly = STREAM().replace(/\n/g, '\r'), noLast = STREAM().replace(/\n$/, '');
  ok(names(crlf) === names(STREAM()) && names(crOnly) === names(STREAM()) && names(noLast) === names(STREAM()), 'S7: a CRLF stream, a CR-only stream and a stream with no last newline read as the same objects, digests and keys', [names(crlf), names(crOnly)]);
  const noCrlf = mutant(".replace(/\\r\\n?/g, '\\n')", '', 'the CR not read as LF');
  const kn = (mod, t) => mod.manifestObjects(t).objects.map((x) => `${x.kind}/${x.name}`).join();
  ok(kn(noCrlf, crlf) === kn(M, STREAM()) && noCrlf.manifestObjects(crOnly).objects.length === 0, 'RED: a reader that cuts lines on LF only reads a CR-only stream as nothing at all (the law above bites); CRLF needs no cure — the multiline «$» takes CR as a line end and the line cleaner strips it');
  const tricky = ['apiVersion: v1', 'kind: ConfigMap', 'metadata:', '  name: cm-ada', 'data:', '  kind: Secret', '  name: not-this', '  script: |', '    ---', '    kind: Deployment',
    '---', 'apiVersion: v1', 'kind: "Secret"', 'metadata:', "  name: 'q-ada'", 'stringData: { "a.b": "http://made-up.svc:8080", c: \'y, z: w\', d: plain }', ''].join('\n');
  const t = M.manifestObjects(tricky);
  ok(t.unread === 0 && t.objects.map((x) => `${x.kind}/${x.name}`).join() === 'ConfigMap/cm-ada,Secret/q-ada' && JSON.stringify(by(t.objects, 'Secret', 'q-ada').keys) === '["a.b","c","d"]', 'S7: a kind line inside a data block, «---» inside a block scalar, a quoted kind and name, a flow mapping whose values hold a colon and a comma — each read as written (no key from a value)', t.objects);
  const oldFlow = mutant('    if (flow.startsWith(\'{\')) { for (const k of flowKeys(flow)) keys.add(k); continue; }', '    if (flow.startsWith(\'{\')) { for (const m of flow.matchAll(/([A-Za-z0-9._-]+)\\s*:/g)) keys.add(m[1]); continue; }', 'a key taken from a value');
  ok(by(oldFlow.manifestObjects(tricky).objects, 'Secret', 'q-ada').keys.includes('http'), 'RED: a reader that takes every «word:» as a key reads a URL value as a key (the law above bites)');
  const twice = STREAM() + ['---', 'apiVersion: v1', 'kind: Secret', 'metadata:', '  name: vibespace-ada', 'data:', '  other: eA==', ''].join('\n');
  ok(M.manifestObjects(twice).unread === 2 && M.manifestObjects(twice).objects.length === 4, 'S7: a SECOND object of one kind and name is counted unread (the stage refuses it), never silently kept over the first');
  const oneWins = mutant('    if (!o || seen.has(`${o.kind}/${o.name}`) || o.claimsUnread) { unread++; continue; }', '    if (!o || o.claimsUnread) { unread++; continue; }', 'two of one name kept');
  ok(oneWins.manifestObjects(twice).unread === 1, 'RED: a reader that keeps both hides the second from the unread count (the law above bites)');
  // r7393 (4): a claim entry whose name cannot be read leaves the workload unread
  const third = STREAM().replace('            readOnly: true\n', '            readOnly: true\n        - name: third\n          persistentVolumeClaim: { readOnly: true }\n'), tm = M.manifestObjects(third);
  ok(tm.unread === 2 && !by(tm.objects, 'Deployment', 'vibespace-ada'), 'r7393 (4): a claim entry whose name the reader cannot read leaves the workload «not read» (counted unread: the stage refuses it) — never «no claims»', { unread: tm.unread, kinds: tm.objects.map((x) => x.kind) });
  const countBlind = mutant('    if (!o || seen.has(`${o.kind}/${o.name}`) || o.claimsUnread) { unread++; continue; }', '    if (!o || seen.has(`${o.kind}/${o.name}`)) { unread++; continue; }', 'an unread claim read as none');
  ok(countBlind.manifestObjects(third).unread === 1, 'RED: a reader that does not count the claim keys reads that workload as mounting fewer claims (the law above bites)');
  const dp = { kind: 'Deployment', metadata: { name: 'vibespace-ada', generation: 5 }, spec: { replicas: 1, paused: true, template: { metadata: { annotations: {} }, spec: { containers: [{ name: 'vibespace' }] } } }, status: { observedGeneration: 5, updatedReplicas: 1 } };
  const lost = M.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values: null, deployment: dp }, P.classOf);
  ok(lost.adopted === null && lost.overrideFile === null && lost.hasKey === null && JSON.stringify(P.unreadOf(lost)) === '["adopted","hasKey","overrideFile"]', 'M1: stored values that were NOT read leave the presences NULL — never «not adopted», «an override file», «no key» — and the plan names them unread', P.unreadOf(lost));
  const tipForm = mutant(`    adopted: read ? ro.hold === true : null,
    overrideFile: read ? String(presets.volume) !== 'false' : null,
    hasKey: read ? typeof pr.key === 'string' && pr.key.length > 0 : null,`, `    adopted: ro.hold === true,
    overrideFile: String(presets.volume) !== 'false',
    hasKey: typeof pr.key === 'string' && pr.key.length > 0,`, 'unread taken for absent');
  const tf = tipForm.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values: null, deployment: dp }, P.classOf);
  ok(P.unreadOf(tf).length === 0 && tf.hasKey === false && tf.overrideFile === true, 'RED: the form of the round\'s tip reads an unread values read as «not adopted, an override file, no key» — clean facts (the law above bites)', tf);
  const st = { release: 'u-ada', revisionStatus: 'failed', overrideFile: true, hasKey: true, paused: false, pendingTemplate: false, builtFor: '2026-12-a', replicas: 1, updatedReplicas: 1 };
  const loud = M.statusOf(st, '2026-12-a', { unread: () => [], revision: P.revisionWords });   // the revision's own words (a whole release's unread facts are §3's)
  const pi = M.statusOf({ release: 'u-ada', revisionStatus: 'pending-install' }, '2026-12-a', { unread: P.unreadOf, revision: P.revisionWords });
  ok(pi.loud && /pending-install — stored, maybe never applied/.test(pi.word), 'r7393 (5): the status says the revision\'s words FIRST, as the stage and the adopt do — a pending install has no workload to read, never «a fact unread»', pi);
  const unreadFirst = mutant('  if (rw) return { word: rw, loud: true, ...(!told && unread(f).length ? { unread: true } : {}) };', '', 'the revision said after the unread facts');
  ok(/^a fact unread/.test(unreadFirst.statusOf({ release: 'u-ada', revisionStatus: 'pending-install' }, '2026-12-a', { unread: P.unreadOf, revision: P.revisionWords }).word), 'RED: a status that judges the unread facts first says «a fact unread» where the stage says the revision (the law above bites)');
  ok(loud.loud && /failed and is left behind .*roll it back/.test(loud.word) && M.statusOf({ ...st, revisionStatus: 'pending-upgrade' }, '2026-12-a', { revision: P.revisionWords }).loud && M.statusOf({ ...st, revisionStatus: 'deployed' }, '2026-12-a', { revision: P.revisionWords }).word === 'at the target', 'S5: a newest revision pending or failed is a LOUD status line with the owner\'s next step — never «at the target» over a revision left behind', loud);
}
console.log('§5 a releasing release\'s word from its pods (主开发 r7760 (1a))');
{
  const NOW = Date.UTC(2026, 11, 2, 17, 0, 0), at = (min) => new Date(NOW - min * 60000).toISOString();
  const words = (p) => ({ ready: p.ready === true, reason: p.reason || null });
  const pod = (o) => ({ metadata: { creationTimestamp: at(o.made || 0), ...(o.stop !== undefined ? { deletionTimestamp: at(o.stop) } : {}) }, ready: o.ready, reason: o.reason });
  const stuck = M.releasingWord([pod({ ready: true, made: 900, stop: 12 }), pod({ ready: false, made: 1 })], NOW, words);
  ok(/^still stopping \(12 min past its grace: no new pod starts while it stands — a force delete is your own decision\)$/.test(stuck) && M.releasingWord([pod({ ready: true, made: 900, stop: -20 / 60 })], NOW, words) === 'stopping (its grace ends in 20 s)', 'an old pod past its own grace that still stands (a lost node) says «still stopping» with its minutes — FIRST, whatever its containers last said; inside its grace, «stopping»');
  ok(M.releasingWord([pod({ ready: false, made: 3, reason: 'ImagePullBackOff' })], NOW, words) === 'not back (3 min, the kubelet says ImagePullBackOff)' && M.releasingWord([pod({ ready: false, made: 9 }), pod({ ready: false, made: 2 })], NOW, words) === 'not back (9 min)' && M.releasingWord([pod({ ready: true })], NOW, words) === 'releasing' && M.releasingWord([], NOW, words) === 'releasing' && M.releasingWord(null, NOW, words) === 'releasing (its pods not read)', 'else a pod not ready is «not back» (the oldest one\'s minutes, the kubelet\'s word); a release whose pods were not read says so');
  // r7935 (3): a pod's deletionTimestamp is the END of its own grace — before it «stopping», past it «still stopping» and the force delete
  const graceless = mutant('  if (stopping.length && Number.isFinite(graceEnd) && now > graceEnd) return `still stopping (', '  if (stopping.length) return `still stopping (', 'the grace not waited for');
  ok(/^still stopping/.test(graceless.releasingWord([pod({ ready: true, made: 900, stop: -20 / 60 })], NOW, words)), 'RED: a word that does not wait for the pod\'s own grace points the owner at a force delete at minute nought of an ordinary stop (the law above bites)');
  const blind = mutant('  if (stopping.length && Number.isFinite(graceEnd) && now > graceEnd) return `still stopping (', '  if (false) return `still stopping (', 'a stuck pod not said');
  // B-0a39 (主开发 r10351 (D)): AN ENDED POD IS NOT THE INSTANCE's — an evicted pod's record (phase Failed, reason Evicted) stands on beside
  // its running replacement with no deletionTimestamp: the word is the running pod's. RED: a copy that takes every pod as the instance's
  const ended = (o) => ({ ...pod(o), status: { phase: o.phase, reason: o.why || null } });
  const live = M.livePods([ended({ ready: false, made: 60, phase: 'Failed', why: 'Evicted' }), ended({ ready: false, made: 50, phase: 'Succeeded' }), pod({ ready: true, made: 5 }), ended({ ready: true, made: 4, phase: 'Running' }), ended({ ready: false, made: 1, phase: 'Pending' })]);
  ok(live.length === 3 && M.ENDED_PHASES.join() === 'Failed,Succeeded' && M.livePods(null).length === 0, 'B-0a39 (D): an ended pod (phase Failed — its cluster\'s eviction — or Succeeded) is not the instance\'s; a running one, a pending one and one whose phase was not read are', live.map((p) => (p.status || {}).phase || 'unread'));
  const evicted = [ended({ ready: false, made: 60, phase: 'Failed', why: 'Evicted' }), pod({ ready: true, made: 5 })];
  ok(M.releasingWord(evicted, NOW, words) === 'releasing', `B-0a39 (D): an evicted pod's record beside its running replacement — the word is the running pod's («${M.releasingWord(evicted, NOW, words)}»), never «not back»`);
  const allPods = mutant('  const all = pods, live = livePods(all), endedN = all.length - live.length;\n', '  const all = pods, live = all, endedN = 0;\n', 'every pod the instance\'s');
  ok(/^not back \(60 min\)$/.test(allPods.releasingWord(evicted, NOW, words)), `RED (every pod taken as the instance's, in a copy): «${allPods.releasingWord(evicted, NOW, words)}» while its replacement runs (the law above bites)`);
  // B-0a39 (D) follow (主开发 r10412 (2)): WHEN EVERY POD HAS ENDED THE WORD IS NOT THE CALM ONE — what the filter set aside is counted and
  // said; and a pod whose stop was asked stays for the stopping words, ended or not. RED: a copy without the count says «releasing»
  const onlyEnded = [ended({ ready: false, made: 60, phase: 'Failed', why: 'Evicted' })];
  ok(M.releasingWord(onlyEnded, NOW, words) === 'not back (no live pod, 1 ended)' && M.releasingWord([], NOW, words) === 'releasing', `B-0a39 (D): only ended records — «${M.releasingWord(onlyEnded, NOW, words)}», never «releasing»; an empty list keeps its word`);
  const endedStopping = [{ ...ended({ ready: false, made: 900, phase: 'Failed', why: 'Evicted' }), metadata: { creationTimestamp: at(900), deletionTimestamp: at(12) } }];
  // 主开发 r10489 (1): ONLY A LIVE POD HOLDS THE ROLLOUT (the deployment controller counts no pod in a terminal phase) — an ENDED record
  // stuck past its grace is said as only what was read, after the word the LIVE pods decide; never «no new pod starts while it stands»
  ok(M.releasingWord(endedStopping, NOW, words) === 'not back (no live pod, 1 ended) — an ended record still listed, 12 min past its grace', 'r10489 (1): an ended record stuck past its grace, alone — the live pods\' word (none live) and what was read of it, no force delete', M.releasingWord(endedStopping, NOW, words));
  const besideReady = [endedStopping[0], pod({ ready: true, made: 5 })], twoEnded = [endedStopping[0], { ...endedStopping[0], metadata: { creationTimestamp: at(800), deletionTimestamp: at(30) } }, pod({ ready: true, made: 5 })];
  ok(M.releasingWord(besideReady, NOW, words) === 'releasing — an ended record still listed, 12 min past its grace' && M.releasingWord(twoEnded, NOW, words) === 'releasing — 2 ended records still listed, 30 min past their grace' && M.releasingWord([{ ...endedStopping[0], metadata: { creationTimestamp: at(900), deletionTimestamp: at(-1) } }, pod({ ready: true, made: 5 })], NOW, words) === 'releasing', `r10489 (1): an ended record stuck past its grace beside a Ready replacement — «${M.releasingWord(besideReady, NOW, words)}»: the living pod is not hidden; one inside its grace says nothing`);
  const everyPod = mutant('  const stopping = live.filter((p) => typeof meta(p).deletionTimestamp === \'string\');\n', '  const stopping = all.filter((p) => typeof meta(p).deletionTimestamp === \'string\');\n', 'the stopping words over every pod');
  ok(/^still stopping \(12 min past its grace: no new pod starts while it stands/.test(everyPod.releasingWord(besideReady, NOW, words)), `RED (the stopping words over every pod, in a copy): «${everyPod.releasingWord(besideReady, NOW, words)}» — a dead record said to hold a rollout it does not hold, the Ready pod hidden (the law above bites)`);
  const calm = mutant("  if (!live.length && endedN) return `not back (no live pod, ${endedN} ended)`;\n", '', 'the ended not counted');
  ok(calm.releasingWord(onlyEnded, NOW, words) === 'releasing', `RED (what the filter set aside not counted, in a copy): only ended records read «${calm.releasingWord(onlyEnded, NOW, words)}» — the calm word with nothing living (the law above bites)`);
  ok(/^stopping/.test(blind.releasingWord([pod({ ready: true, made: 900, stop: 12 })], NOW, words)), 'RED: without the word, a pod stuck past its grace on a lost node reads only «stopping» (the law above bites)');
  // 主开发 r10489 (3), (4): THE WAITS' ONE READER — the reason word from the LIVE pods only (an ended record listed first whose container
  // still waits «ContainerCreating» is not the instance's); a list NOT READ is counted and said, never an empty one. REDs below
  const ww = (p) => ({ ready: p.ready === true, builtFor: p.builtFor || null, reason: p.reason || null });
  const endedWaiting = { ...ended({ ready: false, made: 60, phase: 'Failed', why: 'Evicted' }), reason: 'ContainerCreating' }, liveStuck = pod({ ready: false, made: 1, reason: 'ImagePullBackOff' });
  const r1 = M.podWaitRead([endedWaiting, liveStuck], 'id-a', ww), r2 = M.podWaitRead([endedWaiting, { ...pod({ ready: true, made: 1 }), builtFor: 'id-a' }], 'id-a', ww), r3 = M.podWaitRead(null, 'id-a', ww);
  ok(r1.reason === 'ImagePullBackOff' && r1.done === false && r1.listed === 2 && r2.done === true && r3.unread === true && r3.done === false, `r10489 (4): the waits' reason from the live pods only — «${r1.reason}», never the ended record's «ContainerCreating»; a list not read is unread, never done`, [r1, r2, r3]);
  const anyPod = mutant('  const words = livePods(read).map(wordsOf);\n', '  const words = read.map(wordsOf);\n', 'the waits read every pod');
  ok(anyPod.podWaitRead([endedWaiting, liveStuck], 'id-a', ww).reason === 'ContainerCreating', 'RED (the waits\' reader over every pod, in a copy): the ended record\'s «ContainerCreating» is said as the instance\'s (the law above bites)');
  const tallyOf = (MM, reads) => { const ty = MM.podWaitTally(); let last = null; for (const r of reads) last = ty.read(r, 'id-a', ww); return { never: ty.never(), words: ty.words(), why: ty.why(last) }; };
  const never = tallyOf(M, [null, null, null]), part = tallyOf(M, [null, [liveStuck]]), none = tallyOf(M, [[], []]), fine = tallyOf(M, [[liveStuck]]);
  ok(never.never && never.words === 'its pods were never read (3 tries)' && !part.never && part.why === ' (the kubelet says ImagePullBackOff; its pods not read in 1 of 2 tries)' && none.why === ' (no pod listed at any read)' && fine.why === ' (the kubelet says ImagePullBackOff)', 'r10489 (3), (5): a wait says what it could not see — never read, read in part, no pod listed at any read; a wait that saw all says the kubelet\'s word alone', [never, part, none, fine]);
  const emptied = mutant('  if (!Array.isArray(read)) return { done: false, reason: null, unread: true, listed: 0 };\n', '  if (!Array.isArray(read)) read = [];\n', 'a list not read taken as empty');
  const redNever = tallyOf(emptied, [null, null, null]);
  ok(!redNever.never && redNever.why === ' (no pod listed at any read)', `RED (a list not read taken as an empty one, in a copy): three failed reads say «${redNever.why.trim()}» — a failed read told as an empty list (the law above bites)`);
}

console.log('§6 the window (主开发 r7873): a held release said apart by what its pod is told');
{
  const H = { word: 'staged and held', loud: false }, D = Date.UTC(2026, 11, 9), E = D + 7 * 86400000;
  const w = (now, o) => M.windowWord(H, { now, ...o });
  ok(w(D - 1, { open: true, deadline: D, end: E }) === H && /^overdue, never quiet \(past the deadline, still held: no press, and never quiet long enough for the quiet road\)$/.test(w(D + 1, { open: true, deadline: D, end: E }).word) && w(E + 1, { open: true, deadline: D, end: E }).word === 'overdue, never quiet — the window has ended: your hand (hand.mjs --release)' && w(E + 1, { open: true, deadline: D, end: E }).loud === true && w(E + 1, { open: true, deadline: D, end: null }).word.startsWith('overdue, never quiet (past') && w(D + 1, { open: false }).word === 'staged and held — not asked (no target open)' && w(D + 1, { open: null, deadline: D }) === H && M.windowWord({ word: 'releasing', loud: false }, { now: D + 1, open: true, deadline: D }).word === 'releasing', 'a held release: before the deadline «staged and held» (asked); past it «overdue, never quiet» (a pod never quiet is never forced); past the END too, the owner\'s hand (loud); no target open, «not asked»; an unread window changes no word');
  ok(M.windowLine({ open: null }) === 'THE WINDOW: not read (the presets were not read)' && M.windowLine({ open: false }) === 'THE WINDOW: no target open — no pod is asked' && /^THE WINDOW: the deadline 2026-12-09T00:00:00Z — from it a quiet pod updates by itself through the same release, a pod never quiet is never forced · the end 2026-12-16T00:00:00Z — the service releases nothing after it, the quiet road included; the rest is your hand$/.test(M.windowLine({ open: true, deadline: D, end: E })) && /the end none set — the service acts until you close it · a quiet pod restarts by itself until 2026-12-16T00:00:00Z only, its page's own end: after it the service releases a person's press alone, until you close it$/.test(M.windowLine({ open: true, deadline: D, end: null })) && /the end not read \(the record does not read\)$/.test(M.windowLine({ open: true, deadline: D, end: undefined })), 'the status\'s line of THE WINDOW: the deadline and the end by their dates, each «not read» or «none» said so');
  // 主开发 r15049: an end that is not the page's own is said — the pod is told no other
  const early = (mod) => mod.windowLine({ open: true, deadline: D, end: D + 86400000 });
  ok(/ · a quiet pod's page says it restarts by itself until 2026-12-16T00:00:00Z, and the pod is told no other end: from 2026-12-10T00:00:00Z the service refuses it, and its page says so only after its first refused call$/.test(early(M)), 'the status says an end earlier than the page\'s own: what the page tells a quiet pod, and when the service stops', early(M));
  const mute = mutant("  if (end === undefined || end === own) return '';\n", "  return '';\n", 'an end the pod is not told, unsaid');
  ok(/the rest is your hand$/.test(early(mute)), 'RED: without it the status gives the end alone, and the page\'s other promise stands unsaid (the law above bites)');
  const noDate = (mod) => [E, null].map((end) => mod.windowLine({ open: true, deadline: null, end }));
  ok(noDate(M).every((l) => /^THE WINDOW: the deadline not read /.test(l) && !/1970|a quiet pod's page|its page's own end/.test(l)), 'a deadline not read: nothing is said of the page\'s own end, which counts from it', noDate(M));
  const from1970 = mutant("  if (!Number.isFinite(deadline)) return '';   // not read: null would count from 1970\n", '', 'a deadline not read counted from');
  ok(noDate(from1970).every((l) => /1970-01-08/.test(l)), 'RED: without that rule the status says a quiet pod restarts by itself until January 1970 (the law above bites)', noDate(from1970));
  const blind = mutant("  if (Number.isFinite(end) && now > end) return { word: 'overdue, never quiet — the window has ended: your hand (hand.mjs --release)', loud: true };\n  return { word: 'overdue, never quiet (past the deadline, still held: no press, and never quiet long enough for the quiet road)', loud: false };\n", '  return s;\n', 'an overdue pod not said');
  ok(blind.windowWord(H, { now: E + 1, open: true, deadline: D, end: E }).word === 'staged and held', 'RED: without the window a pod past the deadline and the end reads «staged and held» as if it were still asked (the law above bites)');
}

report();
