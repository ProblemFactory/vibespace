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
  const leaky = mutant('    hasKey: typeof pr.key === \'string\' && pr.key.length > 0,', '    hasKey: pr.key,', 'the seed copied into the facts');
  ok(JSON.stringify(leaky.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values, deployment: dep }, P.classOf)).includes(seed), 'RED: a copy that copies the key into the facts carries the seed (the law above bites)');
  const none = M.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values, deployment: null }, P.classOf);
  ok(JSON.stringify(P.unreadOf(none)) === JSON.stringify(['paused', 'pendingTemplate', 'generation', 'observedGeneration', 'replicas', 'updatedReplicas', 'templateClass', 'kind', 'builtFor']), 'a Deployment that could not be read leaves every Deployment fact UNREAD (the plan then refuses it by those names)', P.unreadOf(none));
  const bare = M.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: 'fleet-users', values: { user: 'ada' }, deployment: { ...dep, spec: { ...dep.spec, replicas: undefined }, status: { observedGeneration: 5 } } }, P.classOf);
  ok(bare.replicas === 1 && bare.updatedReplicas === 0 && !bare.adopted && !bare.hasKey && P.unreadOf(bare).length === 0, 'the API\'s omitted counts read as the platform\'s own (replicas 1, updated 0); a release never adopted and with no key reads so');
}

console.log('§3 the status words');
{
  const base = { release: 'u-ada', overrideFile: true, hasKey: true, paused: true, pendingTemplate: true, builtFor: '2026-12-a', replicas: 1, updatedReplicas: 0 };
  const w = (o) => M.statusOf({ ...base, ...o }, '2026-12-a', { unread: () => [] }).word;
  ok(w({}) === 'staged and held' && w({ paused: false, pendingTemplate: false, updatedReplicas: 1 }) === 'at the target' && w({ paused: false, pendingTemplate: true }) === 'pending template, NOT held' && w({ builtFor: '2026-11-a' }) === 'held for another target' && w({ paused: false, pendingTemplate: false, builtFor: '2026-11-a', updatedReplicas: 0 }) === 'releasing' && w({ hasKey: false }) === 'no road (by hand)' && w({ paused: false, pendingTemplate: false, builtFor: '2026-11-a', updatedReplicas: 1 }) === 'not staged', 'each status word from the facts and the target\'s id');
  ok(M.statusOf(base, '2026-12-a', { unread: () => ['paused'] }).word === 'a fact unread: paused' && M.statusOf({ ...base, paused: false, pendingTemplate: true }, '2026-12-a').loud === true, 'a fact unread comes first and is loud; so is a pending template NOT held');
}
report();
