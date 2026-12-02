#!/usr/bin/env node
// ROW B-079b K5's RUNNERS, part R2 (lane bl-jobs; 主开发 r7254 / r7422): THE OPEN, THE CLOSE AND THE BY-HAND VERBS
// (src/fleet-open-plan.js) — PURE over planted facts and answers (made-up names): nothing here calls a cluster, helm or kubectl.
// Each law with its RED (an anchored mutant copy of the module, loaded the same way):
//   §1 the record's rows: only the releases staged and held for the target with a key's public half; every other one named
//   §2 the record, the access rule and its binding from K4's ONE renderer; the service's code is exactly its three files
//   §3 the proofs: P6 first; each answer judged by its OWN words — an impersonation refusal is never the fence's refusal, an
//      owner's own refusal is never the access rule refusing the service; P6's list holds exactly one rule
//   §4 the target: the pod's own reader, for this id; set as ONE field of the presets, every other field and key kept; the key it
//      writes is the key the CHART projects to the pods' fleet.json (and the README makes) — read from them, never re-typed
//   §5 the agreed flag: hostile input, a closed word; its one fixed read
//   §6 the record changed in one thing; the printed plans name what they write and what a failed proof removes, by exact name
import path from 'node:path';
import crypto from 'node:crypto';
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
const REL = 'src/fleet-open-plan.js';
const O = require(path.join(ROOT, REL)), W = require(path.join(ROOT, 'src/pod-release-wire.js'));
const SRC = fs.readFileSync(path.join(ROOT, REL), 'utf8');
const MC = mutantCopies('fleet-open-plan', ROOT);
const mutant = (from, to, name) => MC.load(REL, anchored(SRC, from, to, name), name.replace(/\W+/g, '-').slice(0, 40));
const threw = (fn) => { try { fn(); return null; } catch (e) { return String(e.message); } };
const ID = '2026-12-a', SVC = 'rollout-system', NS = 'fleet-users';
const pub = () => W.publicOfSeed(crypto.randomBytes(32).toString('base64'), crypto);   // made at run time
const fact = (release, o = {}) => ({ release, deployment: `vibespace-${release.slice(2)}`, who: release.slice(2), revisionStatus: 'deployed', paused: true, pendingTemplate: true, builtFor: ID, hasKey: true, pub: pub(), ...o });

console.log('§1 the record\'s rows');
{
  const { rows, left } = O.rowsOf([fact('u-ada'), fact('u-bo'), fact('u-cy', { paused: false }), fact('u-di', { builtFor: '2026-11-a' }), fact('u-ed', { hasKey: false, pub: null }), fact('u-fa', { revisionStatus: 'failed' })], ID);
  ok(rows.map((r) => r.release).join() === 'u-ada,u-bo' && rows.every((r) => W.KEY_RE.test(r.pub) && r.who && r.deployment), 'only the releases STAGED AND HELD for the target with their key\'s public half become rows', rows.map((r) => r.release));
  ok(JSON.stringify(left.map((l) => `${l.release}: ${l.why}`)) === JSON.stringify(['u-cy: already released on this target', 'u-di: not staged and held for this target', 'u-ed: no key read (adopt it, or rekey it)', 'u-fa: its newest revision is not deployed']), 'every other release NAMED with why it stays out', left);
  ok(!JSON.stringify(rows).match(/seed/i) && rows.every((r) => Object.keys(r).join() === 'who,deployment,pub,release'), 'a row carries the public half only — never a seed');
}

console.log('§2 the record, the access rule, the code');
{
  const rows = O.rowsOf([fact('u-ada'), fact('u-bo')], ID).rows;
  const r = O.recordObjects({ id: ID, ns: NS, rows, serviceNs: SVC });
  const rec = JSON.parse(r.record.data['record.json']);
  ok(r.ok && r.record.kind === 'ConfigMap' && r.record.metadata.name === 'release-record' && r.record.metadata.namespace === SVC && rec.id === ID && rec.rows.length === 2 && rec.paused === false, 'the record: ConfigMap release-record in the service\'s namespace, its one key record.json (K4\'s text)', r.record.metadata);
  ok(r.role.metadata.name === 'fleet-release' && r.role.metadata.namespace === NS && JSON.stringify(r.role.rules[0].resourceNames) === JSON.stringify(['vibespace-ada', 'vibespace-bo']) && JSON.stringify(r.role.rules[0].verbs) === '["patch"]' && r.binding.subjects[0].name === 'releaser' && r.binding.subjects[0].namespace === SVC, 'the access rule and its binding from K4\'s ONE renderer over the SAME rows: patch on the named Deployments, the service\'s account its one subject', r.role.rules);
  ok(O.recordObjects({ id: ID, ns: NS, rows: [], serviceNs: SVC }).ok === false, 'zero rows: refused (an empty name list would grant every Deployment)');
  const files = { 'releaser.mjs': 'a', 'fleet-release-plan.js': 'b', 'pod-release-wire.js': 'c' };
  ok(O.codeObject({ serviceNs: SVC, files }).ok && O.codeObject({ serviceNs: SVC, files }).object.metadata.name === 'releaser-code' && !O.codeObject({ serviceNs: SVC, files: { ...files, 'extra.js': 'd' } }).ok && !O.codeObject({ serviceNs: SVC, files: { 'releaser.mjs': 'a' } }).ok, 'the service\'s code: exactly its three files (the script and the two PURE modules it loads)');
  ok(JSON.parse(O.listText([r.record, r.role])).items.length === 2, 'the objects travel as one List (kubectl apply -f - reads it on standard input)');
}

console.log('§3 the proofs');
{
  const ps = O.proofsOf({ id: ID, ns: NS, serviceNs: SVC, held: 'vibespace-ada' });
  ok(ps.map((p) => p.name).join() === 'P6,P1,P2,P3,P4,P5,P7' && ps.every((p) => p.argv.includes(`--as=system:serviceaccount:${SVC}:releaser`)) && ps.filter((p) => p.argv[0] === 'patch').every((p) => p.argv.includes('--dry-run=server')), 'P6 FIRST (it needs the impersonation and nothing else), then P1–P5 and P7 — every one as the service, every patch a server-side dry run', ps.map((p) => p.name));
  ok(ps.find((p) => p.name === 'P5').argv[2] === O.OUTSIDE && JSON.parse(ps.find((p) => p.name === 'P7').argv[ps.find((p) => p.name === 'P7').argv.indexOf('-p') + 1]).length === 0 && JSON.parse(ps.find((p) => p.name === 'P1').argv[ps.find((p) => p.name === 'P1').argv.indexOf('-p') + 1]).length === 3, 'P1 the pure three-operation flip; P5 on a Deployment no rule names; P7 an empty patch');
  const id = `system:serviceaccount:${SVC}:releaser`;
  const A = { ok: true, stderr: '' }, IMP = { ok: false, stderr: 'Error from server (Forbidden): serviceaccounts "releaser" is forbidden: User "made-up-owner" cannot impersonate resource "serviceaccounts"' };
  const POL = { ok: false, stderr: 'deployments.apps "vibespace-ada" is forbidden: ValidatingAdmissionPolicy \'fleet-release-only\' with binding \'fleet-release-only\' denied request' };
  const RULE = { ok: false, stderr: `deployments.apps "x" is forbidden: User "${id}" cannot patch resource "deployments" in API group "apps"` }, OWNER = { ok: false, stderr: 'deployments.apps "x" is forbidden: User "made-up-owner" cannot patch resource "deployments" in API group "apps"' };
  ok([A, IMP, POL, RULE, OWNER].map((r) => O.answerOf(r, SVC)).join() === 'admitted,impersonation,policy,rule,other', 'each answer judged by its OWN words: admitted · the impersonation itself · the fence (the policy named) · the access rule refusing THE SERVICE (its identity named) · anything else', [A, IMP, POL, RULE, OWNER].map((r) => O.answerOf(r, SVC)));
  const naive = mutant("  if (/cannot impersonate/i.test(t)) return 'impersonation';\n  if (/ValidatingAdmissionPolicy '?fleet-release-only'?/.test(t)) return 'policy';\n", "  if (/forbidden/i.test(t)) return 'policy';\n", 'any refusal taken for the fence');
  ok(naive.answerOf(IMP, SVC) === 'policy', 'RED (r7254 (7)): a judge that takes any refusal for the fence\'s would pass P2–P4 because the OWNER could not impersonate (the law above bites)');
  const anyRule = mutant('  if (t.includes(`User "${identityOf(serviceNs)}" cannot patch resource "deployments"`)) return \'rule\';', "  if (/cannot patch resource \"deployments\"/.test(t)) return 'rule';", 'any patch refusal taken for the rule');
  ok(anyRule.answerOf(OWNER, SVC) === 'rule', 'RED: a judge that does not read WHOSE refusal it is passes P5 on the owner\'s own (the law above bites)');
  const table = (extra = []) => ['Resources   Non-Resource URLs   Resource Names   Verbs', 'selfsubjectreviews.authentication.k8s.io   []   []   [create]', '   [/api/*]   []   [get]', 'deployments.apps   []   [vibespace-ada vibespace-bo]   [patch]', ...extra].join('\n');
  ok(O.oneRuleOf(table(), ['vibespace-bo', 'vibespace-ada']).ok && !O.oneRuleOf(table(['secrets   []   []   [get]']), ['vibespace-ada', 'vibespace-bo']).ok && !O.oneRuleOf(table(), ['vibespace-ada']).ok, 'P6: beyond the platform\'s own, EXACTLY one rule — patch on apps/deployments with the record\'s names (an extra rule, or other names, fails)');
  const lax = mutant('  return { ok: found === 1 && extra.length === 0, extra, found };', '  return { ok: found === 1, extra, found };', 'an extra rule let through');
  ok(lax.oneRuleOf(table(['secrets   []   []   [get]']), ['vibespace-ada', 'vibespace-bo']).ok === true, 'RED: a P6 that looks only for its own rule lets a SURPLUS right pass (the law above bites)');
  const good = [{ ok: true, stdout: table(), stderr: '' }, A, POL, POL, POL, RULE, POL], names = ['vibespace-ada', 'vibespace-bo'];
  const v = O.proofVerdict(ps, good, { names, serviceNs: SVC }), p2 = O.proofVerdict(ps, [good[0], A, A, POL, POL, RULE, POL], { names, serviceNs: SVC }), imp = O.proofVerdict(ps, [IMP], { names, serviceNs: SVC });
  ok(v.ok && !p2.ok && JSON.stringify(p2.wrong) === JSON.stringify([{ name: 'P2', expect: 'policy', got: 'admitted' }]) && !imp.ok && imp.impersonation && imp.asked === 1, 'the verdict: all as expected passes; a P2 admitted FAILS by name; an impersonation refusal at P6 ends it, said as such (nothing proved)', { p2: p2.wrong, imp });
  ok(O.proofVerdict(ps, [...good.slice(0, 6), A], { names, serviceNs: SVC }).ok && O.proofVerdict(ps, [...good.slice(0, 6), A], { names, serviceNs: SVC }).informed[0].got === 'admitted', 'P7 informs and never decides (an admitted empty patch is said)');
}

console.log('§4 the target');
{
  const T = { id: ID, reason: { en: 'a made-up reason' }, deadline: '2026-12-31T00:00:00Z', paused: false };
  ok(O.targetOf(JSON.stringify(T), ID).ok && O.targetOf(JSON.stringify(T), ID).target.id === ID, 'a target file the pod\'s OWN reader reads, for this id');
  const later = { ...T, aLaterField: { made: 'up' } }, lt = O.targetOf(JSON.stringify(later), ID);
  ok(lt.ok && lt.target.aLaterField && lt.target.aLaterField.made === 'up', 'r7627 (6): the target written is the owner\'s OWN parsed object — a field a later unit adds is KEPT (the reader only judges it)', lt.target);
  const normal = mutant('  return { ok: true, target: v };', '  return { ok: true, target: JSON.parse(JSON.stringify(t)) };', 'the normalised form written');
  ok(normal.targetOf(JSON.stringify(later), ID).target.aLaterField === undefined, 'RED: writing the reader\'s normalised form drops that field (the law above bites)');
  ok(/another id/.test(O.targetOf(JSON.stringify(T), '2026-12-b').why) && /no target/.test(O.targetOf(JSON.stringify({ ...T, deadline: 'soon' }), ID).why) && /not JSON/.test(O.targetOf('{', ID).why), 'another id, a field of the wrong form, or no JSON: refused by name');
  const fleetText = JSON.stringify({ relayUrl: 'https://relay.made-up.example/', browserEngine: { made: 'up' } });
  const sec = { kind: 'Secret', metadata: { name: 'vibespace-cluster-presets', namespace: NS, resourceVersion: '7', labels: { a: 'b' }, managedFields: [{}] }, type: 'Opaque', data: { [O.PRESETS_KEY]: Buffer.from(fleetText).toString('base64'), 'gdriveClients': 'Zw==' } };
  const w = O.presetsWith(sec, O.targetOf(JSON.stringify(T), ID).target), now = JSON.parse(Buffer.from(w.object.data[O.PRESETS_KEY], 'base64').toString());
  ok(w.ok && now.relayUrl === 'https://relay.made-up.example/' && now.browserEngine.made === 'up' && now.podUpdate.id === ID && w.object.data.gdriveClients === 'Zw==' && w.object.metadata.resourceVersion === '7' && w.object.metadata.labels.a === 'b' && !w.object.metadata.managedFields && !w.had, 'the target is ONE field of the presets\' fleet.json: every other field and key kept, the resourceVersion kept (a change meanwhile refuses), the labels kept', now);
  const off = O.presetsWith({ ...sec, data: w.object.data }, null), offNow = JSON.parse(Buffer.from(off.object.data[O.PRESETS_KEY], 'base64').toString());
  ok(off.ok && off.had && offNow.podUpdate === undefined && offNow.relayUrl && O.targetIn(w.object).id === ID && O.targetIn(off.object) === null, 'the close\'s --clear removes that one field only; the target read back by the pod\'s own reader');
  const lw = O.presetsWith(sec, later);
  ok(O.targetRawIn(lw.object).aLaterField.made === 'up' && O.targetIn(lw.object).aLaterField === undefined && O.targetRawIn(off.object) === null, 'the standing target read AS WRITTEN (pause and resume rewrite it, its later field kept) — the reader\'s form beside it');
  ok(/not JSON: left as it stands/.test(O.presetsWith({ ...sec, data: { [O.PRESETS_KEY]: Buffer.from('{').toString('base64') } }, null).why) && /was not read/.test(O.presetsWith(null, null).why), 'a fleet.json that does not read is left as it stands, refused by name');
  // 主开发 r7760's cure: the key is READ from the chart (the cluster Secret's projected item whose path is fleet.json) and from the
  // README's --from-file line — R2 wrote «fleet.json», a key no pod mounts, and the stand-in agreed with the module, not the chart
  const chart = fs.readFileSync(path.join(ROOT, 'deploy/helm/vibespace-user/templates/main.yaml'), 'utf8'), readme = fs.readFileSync(path.join(ROOT, 'deploy/README.md'), 'utf8');
  const clusterSrc = chart.slice(chart.indexOf('name: {{ $presets.clusterSecret'), chart.indexOf('-preset-override', chart.indexOf('name: {{ $presets.clusterSecret')));
  const chartKeys = [...clusterSrc.matchAll(/\{ key: ([A-Za-z0-9._-]+), path: fleet\.json \}/g)].map((m) => m[1]), readmeKeys = [...new Set([...readme.matchAll(/--from-file=([A-Za-z0-9._-]+)=fleet\.json/g)].map((m) => m[1]))];
  const keyOk = (mod) => chartKeys.length === 1 && readmeKeys.length === 1 && mod.PRESETS_KEY === chartKeys[0] && mod.PRESETS_KEY === readmeKeys[0];
  ok(keyOk(O) && O.PRESETS_KEY === 'fleet', 'the target goes into the key the CHART projects to the pods\' fleet.json and the README makes (read from both, one key each)', { chartKeys, readmeKeys, key: O.PRESETS_KEY });
  const oldKey = mutant("const PRESETS_KEY = 'fleet';\n", `const PRESETS_KEY = '${['fleet', 'json'].join('.')}';\n`, 'the key no pod mounts');   // built: no quoted file name in this suite (test-integration-registry's file census)
  ok(!keyOk(oldKey), 'RED: R2\'s key «fleet.json» is a key no pod mounts — the census above refuses it (the law above bites)');
  const wipe = mutant('  const next = { ...fleet };', '  const next = {};', 'the other fields dropped');
  ok(JSON.parse(Buffer.from(wipe.presetsWith(sec, T).object.data[O.PRESETS_KEY], 'base64').toString()).relayUrl === undefined, 'RED: a writer that rebuilds fleet.json drops the relay and the engine fields of every pod (the law above bites)');
}

console.log('§5 the agreed flag');
{
  const flag = (o = {}) => JSON.stringify({ v: 1, targetId: ID, firstShownAt: 1700000000000, wish: { by: 'person', at: 1700000100000 }, ...o });
  ok(O.agreedOf(flag(), ID) === 'agreed' && O.agreedOf(flag({ wish: null }), ID) === 'not agreed' && O.agreedOf(flag({ targetId: '2026-11-a' }), ID) === 'not agreed' && O.agreedOf(null, ID) === 'no flag' && O.agreedOf('not json', ID) === 'unread' && O.agreedOf(flag({ extra: 1 }), ID) === 'unread' && O.agreedOf(' '.repeat(1025), ID) === 'unread', 'the flag read as HOSTILE input: agreed only for THIS target with a wish; another target, no wish, no file, a foreign key, too many bytes — each its own closed word');
  const old = mutant('  return f.targetId === id && f.wish && f.wish.by === \'person\' ? \'agreed\' : \'not agreed\';', '  return f.wish && f.wish.by === \'person\' ? \'agreed\' : \'not agreed\';', 'an old target\'s wish counted');
  ok(old.agreedOf(flag({ targetId: '2026-11-a' }), ID) === 'agreed', 'RED: without the target\'s id an OLD target\'s wish would release a pod for the new one (the law above bites)');
  ok(O.agreedOf(flag({ wish: { by: 'quiet', at: 1700000100000 } }), ID) === 'not agreed', 'r7627 (5): a QUIET wish (the pod\'s own rule) is not an agreement — only a PERSON\'s wish is');
  const quiet = mutant('  return f.targetId === id && f.wish && f.wish.by === \'person\' ? \'agreed\' : \'not agreed\';', '  return f.targetId === id && f.wish ? \'agreed\' : \'not agreed\';', 'a quiet wish counted');
  ok(quiet.agreedOf(flag({ wish: { by: 'quiet', at: 1700000100000 } }), ID) === 'agreed', 'RED: a copy that counts any wish releases a pod on a quiet wish alone (the law above bites)');
  const a = O.flagReadArgv({ pod: 'vibespace-ada-p', ns: NS });
  ok(JSON.stringify(a) === JSON.stringify(['exec', 'vibespace-ada-p', '-n', NS, '-c', 'vibespace', '--', 'head', '-c', '1025', O.FLAG_PATH]) && /not a name/.test(threw(() => O.flagReadArgv({ pod: '-x', ns: NS })) || '') && /not a name/.test(threw(() => O.flagReadArgv({ pod: 'a;b', ns: NS })) || ''), 'ONE fixed argument array (no shell text built from a name), bounded to one byte more than the flag\'s cap', a);
}

console.log('§6 the record changed in one thing; the printed plans');
{
  const rows = O.rowsOf([fact('u-ada'), fact('u-bo')], ID).rows, text = JSON.parse(JSON.stringify(O.recordObjects({ id: ID, ns: NS, rows, serviceNs: SVC }).record.data['record.json']));
  const p = O.recordChanged(text, { id: ID, paused: true }), np = pub(), k = O.recordChanged(text, { row: { deployment: 'vibespace-bo', pub: np } });
  ok(p.ok && JSON.parse(p.text).paused === true && JSON.parse(p.text).rows.length === 2 && k.ok && JSON.parse(k.text).rows.find((r) => r.deployment === 'vibespace-bo').pub === np && JSON.parse(k.text).rows.find((r) => r.deployment === 'vibespace-ada').pub === rows[0].pub, 'the record changed in ONE thing — its paused flag, or one row\'s public half — and re-read by K4\'s strict parser');
  const cm = (t, rv) => ({ kind: 'ConfigMap', metadata: { name: 'release-record', resourceVersion: rv }, data: { 'record.json': t } });
  ok(O.recordPausedIn(cm(p.text)) === true && O.recordPausedIn(cm(text)) === false && O.recordPausedIn(cm('{')) === null && O.recordPausedIn(null) === null && O.recordMap({ serviceNs: SVC, text, resourceVersion: '9' }).metadata.resourceVersion === '9' && O.recordMap({ serviceNs: SVC, text }).metadata.resourceVersion === undefined, 'r7627 (2): the record\'s paused flag READ BACK by K4\'s parser (true · false · not read); its by-hand write carries the version it was read at');
  const flight = O.inFlightOf([fact('u-ada'), fact('u-bo', { paused: false, updatedReplicas: 0, replicas: 1 }), fact('u-cy', { paused: false, updatedReplicas: 1, replicas: 1 }), fact('u-di', { builtFor: '2026-11-a' })], ID);
  ok(JSON.stringify(flight.releasing) === '["u-bo"]' && JSON.stringify(flight.held) === '["u-ada"]' && flight.line === 'in flight on 2026-12-a: 1 release(s) released and still rebuilding (u-bo); 1 staged and held', 'r7627: what is in flight, from the facts already read — released and rebuilding, staged and held (one at the target already is neither)', flight);
  ok(/another target/.test(O.recordChanged(text, { id: '2026-12-b', paused: true }).why) && /not a row/.test(O.recordChanged(text, { row: { deployment: 'vibespace-zz', pub: np } }).why), 'a record of another target, a row that is not there: refused by name');
  ok(O.rekeyArgv({ release: 'u-ada', namespace: NS, chart: './c.tgz', valuesFile: '/tmp/x/u-ada.json' }).slice(-2).join(' ') === '--description rekey the release road', 'the rekey: the adopt\'s shape, its own description');
  const lines = O.openPlanLines({ id: ID, ns: NS, serviceNs: SVC, rows, left: [{ release: 'u-cy', why: 'already released on this target' }], held: 'vibespace-ada', presetsName: 'vibespace-cluster-presets' });
  ok(lines.some((l) => /if a proof fails: WRITE delete RoleBinding fleet-release, then Role fleet-release in fleet-users \(by exact name; «not found» is a pass\)/.test(l)) && /the target LAST/.test(lines.join('\n')) && lines.some((l) => /left out u-cy: already released/.test(l)), 'r7254 (4): the open\'s printed plan names what a failed proof removes BY EXACT NAME, and sets the target LAST', lines);
  ok(O.closePlanLines({ ns: NS, serviceNs: SVC, clear: true, presetsName: 'vibespace-cluster-presets' }).join('\n').includes('WRITE delete RoleBinding fleet-release, then Role fleet-release in fleet-users (by exact name'), 'the close names its deletions by exact name too');
}
report();
