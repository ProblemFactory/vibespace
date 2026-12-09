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
//   §8 (主开发 r7771) THE NAMES CENSUS: every name and key the runners use in a cluster, pinned to its counterpart's OWN text (the
//      service's manifests, the chart, the README, the Dockerfile, the entrypoint, the product's readers); the names no tree text
//      settles are on KIT_READS_FIRST; no runner spells a pinned name itself
//   §9 (主开发 r7760 (2)) THE ACCEPTANCE KIT's judgments (src/fleet-accept-plan.js; the kit whole is test-fleet-stage §11): the
//      read-first rows, the proofs with their words, the token's one-cluster config, the measures, the attention, the report
//   §7 (主开发 r7760) the target builder: the owner's days, minutes and reason file make the target the pod's own reader takes; a
//      file that stands is kept only with the same words; the service's log judged against its own closed words, other lines counted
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
console.log('§7 the target builder (主开发 r7760 (1c)); the service\'s log in its own words (r7760 (1b))');
{
  const MODEL = require(path.join(ROOT, 'src/pod-update-model.js'));
  const NOW = Date.UTC(2026, 11, 2, 17, 0, 30, 500);
  const R = JSON.stringify({ en: 'A made-up reason.', zh: '一个虚构的原因。', ja: '架空の理由。' });
  const b = O.targetFrom({ id: ID, days: 7, minutes: 4, reasonText: R, now: NOW }), back = b.ok ? MODEL.parseTarget(JSON.parse(b.text)) : null;
  ok(b.ok && back && back.id === ID && back.deadline === '2026-12-09T17:00:30Z' && back.minutes === 4 && back.paused === false && back.reason.zh === '一个虚构的原因。' && back.reason.ja === '架空の理由。' && b.text.endsWith('\n') && JSON.stringify(JSON.parse(b.text)) === JSON.stringify(back), 'the builder: the days, the minutes and the reason file make the target the pod\'s OWN reader takes — the deadline 7 whole days on, to the second; paused false; the file is what the pod reads');
  const why = (o) => O.targetFrom({ id: ID, days: 7, reasonText: R, now: NOW, ...o }).why || '';
  ok(/the reason file names jp: not a language of the page \(en, zh, ja\)/.test(why({ reasonText: JSON.stringify({ en: 'x', jp: 'y' }) })) && /no «en»/.test(why({ reasonText: JSON.stringify({ zh: 'x' }) })) && /not JSON/.test(why({ reasonText: '{' })) && /not an object/.test(why({ reasonText: '["x"]' })), 'the reason file: a key that is not a language of the page is REFUSED by name, «en» is required, JSON of an object only');
  ok([0, 61, 1.5, NaN].every((days) => /--deadline-days: a whole number of days, 1 to 60/.test(why({ days }))) && [0, 121, 2.5].every((minutes) => /--minutes: a whole number of minutes, 1 to 120/.test(why({ minutes }))) && /--id/.test(why({ id: 'Not An Id' })), 'the days and the minutes: whole numbers in their bounds; the id the model\'s own form');
  ok(/the reason's «en»: words of at most 300 characters/.test(why({ reasonText: JSON.stringify({ en: 'x'.repeat(301) }) })) && /the reason's «zh»/.test(why({ reasonText: JSON.stringify({ en: 'x', zh: 'a\u0007b' }) })) && /--contact: words of at most 120/.test(why({ contact: 'c'.repeat(121) })) && /--app-floor/.test(why({ appFloor: 'latest' })) && O.targetFrom({ id: ID, days: 7, reasonText: R, now: NOW, contact: 'the made-up desk', appFloor: '2.369.0' }).target.appFloor === '2.369.0', 'a field the pod\'s reader refuses is NAMED with its bound; the contact and the floor carried when given');
  const loose = mutant("  if (extra.length) return bad(`the reason file names ${extra.map((k) => S.shown(k, 20)).join(', ')}: not a language of the page (${MODEL.LANGS.join(', ')})`);\n", '', 'an unknown language dropped in silence');
  const lb = loose.targetFrom({ id: ID, days: 7, reasonText: JSON.stringify({ en: 'x', jp: 'y' }), now: NOW });
  ok(lb.ok === true && !lb.text.includes('jp'), 'RED: a builder that drops an unknown language in silence writes a target with no Japanese words and says nothing (the law above bites)');
  const older = O.targetFrom({ id: ID, days: 7, minutes: 4, reasonText: R, now: NOW - 3600000 });
  const k = O.targetKept(older.text, b.target);
  ok(k.ok && k.target.deadline === '2026-12-09T16:00:30Z' && k.text === older.text, 'a file that stands with the SAME words is kept as it stands — its deadline stays the first run\'s');
  ok(/other words/.test(O.targetKept(O.targetFrom({ id: ID, days: 7, minutes: 5, reasonText: R, now: NOW }).text, b.target).why) && /another target \(2026-11-a\)/.test(O.targetKept(O.targetFrom({ id: '2026-11-a', days: 7, minutes: 4, reasonText: R, now: NOW }).text, b.target).why) && /not a target the pod reads/.test(O.targetKept('{"id":"x"}', b.target).why) && /not a target the pod reads/.test(O.targetKept(null, b.target).why), 'a file with other words, of another target, or not a target at all: REFUSED by name (never overwritten)');
  const blind = mutant('  if (words(v) !== words(built)) return bad(', '  if (false) return bad(', 'a standing file kept whatever its words');
  ok(blind.targetKept(O.targetFrom({ id: ID, days: 7, minutes: 5, reasonText: R, now: NOW }).text, b.target).ok === true, 'RED: a re-run that keeps any file of the id opens with the OLD words while the owner typed new ones (the law above bites)');
  const LOG = ['2026-12-02T10:00:00.000Z started', '2026-12-02T10:01:00.000Z released ada 2026-12-a', '2026-12-02T10:02:00.000Z refused a minute 3', '2026-12-02T10:03:00.000Z released again 1', '2026-12-02T10:04:00.000Z past the end: close me 2',
    'a pod said \u001b[31m hello', '2026-12-02T10:05:00.000Z released ada 2026-12-a and more', '2026-12-02T10:06:00.000Z delivered ada 2026-12-a', '2026-12-02T10:07:00.000Z released Ada 2026-12-a'].join('\n') + '\n';
  const v = O.serviceLogOf(LOG);
  ok(v.lines.length === 5 && v.other === 4 && v.counts.started === 1 && v.counts.released === 1 && v.counts['refused a minute'] === 3 && v.counts['released again'] === 1 && v.counts['past the end: close me'] === 2 && !/hello|\u001b|delivered|more|Ada/.test(v.lines.join('\n')), 'the service\'s log: every line judged against its OWN closed words (an act, a count, a state) — «released again 1» is the counted word, never a row named «again»; a line in other words is COUNTED, never printed');
  ok(O.serviceLogOf(Array.from({ length: 25 }, (_, i) => `2026-12-02T10:${String(i).padStart(2, '0')}:00.000Z held ada ${ID}`).join('\n')).lines.length === 20 && O.serviceLogOf('').lines.length === 0 && O.serviceLogOf(null).other === 0, 'the last 20 lines printed; an empty or unread text says nothing');
  const raw = mutant('    if (!word) { other++; continue; }\n', '    if (!word) { lines.push(raw); continue; }\n', 'a foreign line printed');
  ok(/hello/.test(raw.serviceLogOf(LOG).lines.join('\n')), 'RED: a reader that prints a line in other words hands a pod\'s text to the owner\'s screen (the law above bites)');
  // r7935 (1): A CUT LINE IS NEVER JUDGED — a newest line without its newline (the byte bound cut it) is dropped and counted
  const CUT = '2026-12-02T10:00:00.000Z started\n2026-12-02T10:01:00.000Z released ada 2026-12';
  const cv = O.serviceLogOf(CUT);
  ok(cv.lines.length === 1 && cv.counts.released === undefined && cv.other === 1 && O.serviceLogOf(CUT + '-a\n').counts.released === 1, 'r7935: a line the byte bound cut (no final newline) is never judged — dropped and counted in other words; the same line whole is read');
  const cutTaken = mutant("  const tail = all.pop();\n  if (tail !== undefined && tail !== '') other++;\n", "  if (all.length && all[all.length - 1] === '') all.pop();\n", 'a cut line judged');
  ok(cutTaken.serviceLogOf(CUT).counts.released === 1, 'RED: a reader that judges the cut line counts «released ada 2026-12» — a shorter id passed as a true act (the law above bites)');
  // r7935 (2): THE CEILING AND THE END AS THEY STAND IN THE RECORD, read back
  const K4b = require(path.join(ROOT, 'src/fleet-release-plan.js')), rb = (rate, actUntil) => ({ data: { [K4b.RECORD_KEY]: O.recordObjects({ id: ID, ns: NS, rows: O.rowsOf([fact('u-ada')], ID).rows, serviceNs: SVC, rate, actUntil }).record.data[K4b.RECORD_KEY] } });
  const P55 = { rate: { n: 5, minutes: 5 }, actUntil: Date.parse('2026-12-16T17:00:30Z') };
  ok(O.limitsBack(rb(P55.rate, P55.actUntil), P55) === '  read back from the record: the ceiling 5/5 · the end 2026-12-16T17:00:30Z — as the plan said' && /NOT AS THE PLAN SAID \(the ceiling 5\/5 · the end 2026-12-16T17:00:30Z\)$/.test(O.limitsBack(rb(null, null), P55)) && /NOT READ/.test(O.limitsBack(null, P55)) && /the ceiling none · the end none — as the plan said$/.test(O.limitsBack(rb(null, null), { rate: null, actUntil: null })), 'r7935: the open says the ceiling and the end AS THEY STAND in the record read back — «as the plan said», NOT AS THE PLAN SAID with the plan beside it, or NOT READ');
  const echo = mutant('  const now = say(r.record.rate, r.record.actUntil)', '  const now = say(planned && planned.rate, planned && planned.actUntil)', 'the plan echoed as the record');
  ok(/as the plan said$/.test(echo.limitsBack(rb(null, null), P55)), 'RED: a read back that echoes the plan says «as the plan said» of a record written with no ceiling and no end (the law above bites)');
  // r7935 (7): the service read, only its replica count not
  const SP = require(path.join(ROOT, 'src/fleet-stage-plan.js'));
  ok(SP.serviceWords({ service: true, serviceReplicas: null }) === 'present, its replica count not read' && SP.serviceWords({ service: null, serviceReplicas: null }) === 'not read' && SP.serviceWords({ service: false }) === 'absent' && SP.serviceWords({ service: true, serviceReplicas: 0 }) === 'at zero', 'r7935: a service read whose replica count alone was not says so — never «not read» of the whole');
  ok(JSON.stringify(O.logArgv(SVC)) === JSON.stringify(['logs', 'deployment/releaser', '-n', SVC, '-c', 'releaser', '--tail=200', '--limit-bytes=65536']) && /not a name/.test(threw(() => O.logArgv('-x')) || ''), 'the read is ONE fixed argument array: the service\'s container, the last 200 lines, at most 64 KiB');
  // the ceiling and the end (found writing the step-one decisions): the open writes the owner's two choices into the record
  const none = O.limitsOf({ ceiling: 'none', endDays: 'none' }), DL = '2026-12-09T17:00:30Z', lim = O.limitsOf({ ceiling: '5/5', endDays: '7', deadline: DL });
  // r7935 (4)/(5): a forgotten flag never opens without limits — each is given, its numbers or none; the days parsed strictly
  ok(/^--ceiling: give <releases>\/<minutes>, or none/.test(O.limitsOf({ endDays: 'none' }).why || '') && /^--end-days: give whole days after the deadline, or none/.test(O.limitsOf({ ceiling: 'none' }).why || '') && /^--ceiling: give/.test(O.limitsOf({}).why || '') && ['', '7x', '07', ' 7', '-1', '61', '1.5'].every((d) => /--end-days: whole days after the deadline, 0 to 60 \(or none\)/.test(O.limitsOf({ ceiling: 'none', endDays: d, deadline: DL }).why || '')) && O.limitsOf({ ceiling: 'none', endDays: '0', deadline: DL }).actUntil === Date.parse(DL), 'r7935: neither the ceiling nor the end may be forgotten (each its numbers or none); the end\'s days strictly a whole number — an empty value refused, never nought');
  const loose5 = mutant('days = /^(0|[1-9][0-9]?)$/.test(String(endDays)) ? Number(endDays) : NaN;', 'days = Number(endDays);', 'an empty end taken for nought');
  ok(loose5.limitsOf({ ceiling: 'none', endDays: '', deadline: DL }).actUntil === Date.parse(DL), 'RED: a parse by Number() takes an empty --end-days for nought — the service would stop at the deadline itself (the law above bites)');
  const forgot = mutant("  if (ceiling === undefined) return bad('--ceiling: give <releases>/<minutes>, or none — an open never starts without its limits');\n  if (endDays === undefined) return bad('--end-days: give whole days after the deadline, or none — an open never starts without its limits');\n", "  if (ceiling === undefined) ceiling = 'none';\n  if (endDays === undefined) endDays = 'none';\n", 'a forgotten flag taken for none');
  ok(forgot.limitsOf({}).ok === true && forgot.limitsOf({}).rate === null, 'RED: without the rule a forgotten flag opens with no ceiling and no end (the law above bites)');
  ok(none.ok && none.rate === null && none.actUntil === null && /the ceiling: NONE \(as given\) — every press goes at once/.test(none.lines[0]) && /the end: NONE \(as given\) — the service acts until you close it; the quiet road runs as long$/.test(none.lines[1]) && none.lines.length === 2, 'neither given: no ceiling and no end, both SAID in the plan');
  ok(lim.ok && JSON.stringify(lim.rate) === '{"n":5,"minutes":5}' && lim.actUntil === Date.parse(DL) + 7 * 86400000 && /at most 5 release\(s\) in 5 minute\(s\)/.test(lim.lines[0]) && /the end: 2026-12-16T17:00:30Z \(the deadline \+ 7 day\(s\)\)/.test(lim.lines[1]), 'the ceiling n/minutes and the end whole days after the deadline, said in the plan');
  ok(['0/5', '5/0', '1001/5', '5/1441', '5', 'x/y', ' 5/5'].every((c) => /--ceiling: <releases>\/<minutes>/.test(O.limitsOf({ ceiling: c, endDays: 'none' }).why || '')) && ['-1', '61', '1.5', 'x'].every((d) => /--end-days: whole days after the deadline, 0 to 60/.test(O.limitsOf({ ceiling: 'none', endDays: d, deadline: DL }).why || '')) && /no deadline to count from/.test(O.limitsOf({ ceiling: 'none', endDays: '7', deadline: null }).why || ''), 'out of their bounds, or an end with no deadline: refused by name');
  // r7873: the deadline by its date in the plan — a quiet pod updates by itself from it; a pod never quiet is never forced
  ok(lim.lines.length === 3 && /^  the deadline: 2026-12-09T17:00:30Z — from it \(or 48 hours after a pod first showed the notice, whichever is later\) a pod that stays quiet by its own rule updates by itself through the same release; a pod never quiet is never forced: the status says «overdue, never quiet»$/.test(lim.lines[2]) && /the window in which the service releases, the quiet road included; past it .* the rest is your hand/.test(lim.lines[1]), 'r7873: the plan says the deadline by its date and what follows it (the quiet road; never a forced restart), and the end as the window\'s');
  const K4 = require(path.join(ROOT, 'src/fleet-release-plan.js')), lr = O.rowsOf([fact('u-ada')], ID).rows;
  const withLim = K4.recordOf(O.recordObjects({ id: ID, ns: NS, rows: lr, serviceNs: SVC, rate: lim.rate, actUntil: lim.actUntil }).record.data['record.json']);
  ok(O.recordEndIn(O.recordObjects({ id: ID, ns: NS, rows: lr, serviceNs: SVC, actUntil: lim.actUntil }).record) === lim.actUntil && O.recordEndIn(O.recordObjects({ id: ID, ns: NS, rows: lr, serviceNs: SVC }).record) === null && O.recordEndIn({ data: { [O.RECORD_KEY]: '{' } }) === undefined, 'r7873: the record\'s end read back for the status (none: null; a record that does not read: undefined)');
  ok(withLim.ok && JSON.stringify(withLim.record.rate) === '{"n":5,"minutes":5}' && withLim.record.actUntil === lim.actUntil && K4.recordOf(O.recordObjects({ id: ID, ns: NS, rows: lr, serviceNs: SVC }).record.data['record.json']).record.rate === null, 'the record the SERVICE reads carries the ceiling and the end when given, neither when not');
  const dropped = mutant(', ...(rate ? { rate } : {}), ...(actUntil ? { actUntil } : {}) }, { serviceNs, account: ACCOUNT });', ' }, { serviceNs, account: ACCOUNT });', 'the ceiling and the end not written');
  ok(K4.recordOf(dropped.recordObjects({ id: ID, ns: NS, rows: lr, serviceNs: SVC, rate: lim.rate, actUntil: lim.actUntil }).record.data['record.json']).record.rate === null, 'RED: an open that does not hand them on writes a record with no ceiling while the plan said one (the law above bites)');
}

console.log('§8 the names census (主开发 r7771): every name and key the runners use in a cluster, pinned to its counterpart\'s OWN text');
{
  // THE CLASS: the stand-in took its shapes from the module it tests, so the suite agreed with the module, never with the chart.
  // Here every name and key the runners read or write in a cluster is set beside its COUNTERPART's own text in the tree.
  const M = require(path.join(ROOT, 'src/fleet-manifest.js')), S = require(path.join(ROOT, 'src/fleet-stage-plan.js')), K4 = require(path.join(ROOT, 'src/fleet-release-plan.js')), AK = require(path.join(ROOT, 'src/fleet-accept-plan.js'));
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const m1 = (re, t) => { const m = re.exec(t); return m ? m[1] : null; };
  const itemsOf = (rel) => { const d = JSON.parse(read(rel)); return d.items || [d]; }, kindOf = (rel, k) => itemsOf(rel).filter((x) => x.kind === k);
  const RY = 'deploy/fleet-release/releaser.yaml', AY = 'deploy/fleet-release/admission.yaml';
  const dep = kindOf(RY, 'Deployment')[0], pod = dep.spec.template.spec, ctr = pod.containers[0];
  const vol = (n) => (pod.volumes || []).find((v) => v.name === n) || {}, mnt = (n) => (ctr.volumeMounts || []).find((x) => x.name === n) || {};
  const vap = kindOf(AY, 'ValidatingAdmissionPolicy')[0], vapb = kindOf(AY, 'ValidatingAdmissionPolicyBinding')[0], adm = read(AY);
  const chart = read('deploy/helm/vibespace-user/templates/main.yaml'), helpers = read('deploy/helm/vibespace-user/templates/_helpers.tpl'), readme = read('deploy/README.md');
  const rights = read('deploy/fleet-release/check-rights.sh'), relMjs = read('deploy/fleet-release/releaser.mjs');
  const docker = read('deploy/docker/Dockerfile'), entry = read('deploy/docker/entrypoint.sh'), server = read('server.js'), engine = read('src/server/pod-update-engine.js'), layers = read('src/preset-layers.js');
  const rightsDefault = (k) => m1(new RegExp(`(?:^|\\s)${k}=([a-z0-9-]+)`, 'm'), rights);
  const labels = helpers.slice(helpers.indexOf('define "vs.labels"'), helpers.indexOf('{{- end', helpers.indexOf('define "vs.labels"')));
  const clusterSrc = chart.slice(chart.indexOf('name: {{ $presets.clusterSecret'), chart.indexOf('-preset-override', chart.indexOf('name: {{ $presets.clusterSecret')));
  const SEED = crypto.randomBytes(32).toString('base64'), ROAD = 'http://made-up.example:8080';
  const fleetFields = (m1(/const FLEET_FIELDS = Object\.freeze\(\[([^\]]*)\]\)/, layers) || '').split(',').map((x) => x.trim().replace(/^'|'$/g, ''));
  /** the census over the modules handed in (a mutant copy is handed in for the reds): [name, ours, [counterparts' own values], where] */
  const census = (O2, M2) => {
    const facts = (values) => M2.factsOf({ row: { name: 'u-ada', status: 'deployed' }, namespace: NS, values, deployment: null }, S.classOf, () => null);
    const setKeys = S.stageArgv({ release: 'u-ada', namespace: NS, chart: './c.tgz', id: ID, sets: [] }).filter((x, i, a) => a[i - 1] === '--set').map((x) => x.split('=')[0]);
    const la = O2.logArgv(O2.SERVICE_NS), sec = { kind: 'Secret', metadata: { name: O2.PRESETS_NAME, resourceVersion: '1' }, data: { [O2.PRESETS_KEY]: Buffer.from('{}').toString('base64') } };
    const written = (() => { try { return Object.keys(JSON.parse(Buffer.from(O2.presetsWith(sec, { id: ID, reason: { en: 'x' }, deadline: '2026-12-31T00:00:00Z', paused: false }).object.data[O2.PRESETS_KEY], 'base64').toString())); } catch { return []; } })();
    const prChart = [...new Set([...chart.matchAll(/\$pr\.([a-z]+) \| default/g)].map((x) => x[1]))];
    return [
      ['the service\'s namespace', O2.SERVICE_NS, [kindOf('deploy/fleet-release/namespace.yaml', 'Namespace')[0].metadata.name, ...new Set(itemsOf(RY).map((x) => x.metadata.namespace)), m1(/system:serviceaccounts:([a-z0-9-]+)/, adm), rightsDefault('SVC_NS')], 'namespace.yaml, releaser.yaml, admission.yaml (the match), check-rights.sh'],
      ['the service\'s Deployment', O2.SERVICE, [dep.metadata.name], 'releaser.yaml'],
      ['the service\'s account', O2.ACCOUNT, [kindOf(RY, 'ServiceAccount')[0].metadata.name, pod.serviceAccountName, rightsDefault('ACCOUNT')], 'releaser.yaml (the account, the pod\'s serviceAccountName), check-rights.sh'],
      ['the service\'s identity (the proofs\' --as)', O2.identityOf(O2.SERVICE_NS), [m1(/(system:serviceaccount:[a-z0-9-]+:[a-z0-9-]+)/, adm)], 'admission.yaml (the match\'s username)'],
      ['the service\'s container (the log read)', la[la.indexOf('-c') + 1], [ctr.name], 'releaser.yaml'],
      ['the record ConfigMap', O2.RECORD_MAP, [vol('record').configMap && vol('record').configMap.name], 'releaser.yaml (its volume)'],
      ['the record\'s file (mounted whole: the key is the file)', `${mnt('record').mountPath}/${K4.RECORD_KEY}`, [`${m1(/record: `([^`$]+)\$\{P\.RECORD_KEY\}`/, relMjs) || '?/'}${(vol('record').configMap || {}).items ? '(items: not whole)' : K4.RECORD_KEY}`.replace(/\/\//, '/')], 'releaser.yaml (the mount) and releaser.mjs (the path it reads)'],
      ['the code ConfigMap', O2.CODE_MAP, [vol('code').configMap && vol('code').configMap.name], 'releaser.yaml (its volume)'],
      ['the code\'s files', [...O2.CODE_FILES].sort().join(','), [[path.basename(ctr.command[1]), ...[...relMjs.matchAll(/load\('([a-z0-9.-]+\.js)'\)/g)].map((x) => x[1])].sort().join(',')], 'releaser.yaml (the command) and releaser.mjs (its own loads)'],
      ['the code\'s folder', mnt('code').mountPath, [path.dirname(ctr.command[1])], 'releaser.yaml (the mount and the command)'],
      ['the fence', O2.POLICY, [vap.metadata.name, vapb.metadata.name, vapb.spec.policyName], 'admission.yaml (the policy, its binding, the binding\'s policyName)'],
      ['the fence\'s refusal judged by the tree\'s name', 'policy', [O2.answerOf({ ok: false, stderr: `admission webhook: ValidatingAdmissionPolicy '${vap.metadata.name}' with binding '${vapb.metadata.name}' denied request: made-up` }, O2.SERVICE_NS)], 'admission.yaml\'s names fed to the judge'],
      ['a user\'s Deployment', `${M2.DEPLOYMENT_PREFIX}{{ .Values.user }}`, [m1(/define "vs\.name" -\}\}(.*?)\{\{- end/, helpers)], 'the chart\'s vs.name (templates/_helpers.tpl)'],
      ['the values key of the user', facts({ user: 'ada' }).who === 'ada' ? 'user' : 'not read', [m1(/\.Values\.(user) \}\}\{\{- end/, helpers)], 'the chart\'s vs.name'],
      ['the pods\' label of a release', M2.INSTANCE_LABEL, [m1(/\n([a-z0-9./-]+): \{\{ \.Values\.user \}\}/, labels)], 'the chart\'s vs.labels'],
      ['the pod template takes those labels', 'vs.labels', [m1(/\n {6}labels: \{\{- include "([a-z.]+)" \. \| nindent 8 \}\}/, chart)], 'templates/main.yaml'],
      ['the built-for annotation', M2.BUILT_FOR, [S.BUILT_FOR, K4.BUILT_FOR, m1(/\n\s+([a-z0-9-]+): \{\{ \$gen \| quote \}\}/, chart)], 'the stage plan, the service\'s plan, templates/main.yaml'],
      ['the values key of the staged id', setKeys.find((k) => /generation/.test(k)) || 'none', [`${m1(/\$pu := \.Values\.([a-zA-Z]+) /, chart)}.${m1(/\$gen := toString \(\$pu\.([a-zA-Z]+) /, chart)}`], 'templates/main.yaml'],
      ['the values key of the hold', facts({ user: 'ada', rollout: { hold: true } }).adopted === true ? setKeys.find((k) => /hold/.test(k)) || 'none' : 'not read', [`${m1(/\$ro := \.Values\.([a-zA-Z]+) /, chart)}.${m1(/\$ro\.([a-zA-Z]+) \.Release\.IsUpgrade/, chart)}`], 'templates/main.yaml'],
      ['the values keys of the road', facts({ user: 'ada', podRelease: { key: SEED } }).hasKey === true ? `podRelease:${Object.keys(JSON.parse(S.seedValuesText({ url: ROAD, key: SEED })).podRelease).sort().join(',')}` : 'not read', [`${m1(/\$pr := \.Values\.([a-zA-Z]+) /, chart)}:${['key', 'url'].filter((k) => prChart.includes(k)).join(',')}`], 'templates/main.yaml'],
      ['the values key of the override file', facts({ user: 'ada', presets: { volume: false } }).overrideFile === false ? 'presets.volume' : 'not read', [`${m1(/\$presets := \.Values\.([a-zA-Z]+) /, chart)}.${m1(/index \$presets "([a-zA-Z]+)"/, chart)}`], 'templates/main.yaml'],
      ['the pod\'s container (the flag\'s read)', O2.CONTAINER, [m1(/\n {6}containers:\s*\n {8}- name: ([a-z0-9-]+)/, chart)], 'templates/main.yaml'],
      ['the cluster presets Secret', O2.PRESETS_NAME, [m1(/name: \{\{ \$presets\.clusterSecret \| default "([a-z0-9-]+)" \}\}/, chart), ...new Set([...readme.matchAll(/create secret generic ([a-z0-9-]+) \\\s*\n\s*--from-file=gdriveClients/g)].map((x) => x[1]))], 'templates/main.yaml (its default), deploy/README.md'],
      ['the presets key of fleet.json', O2.PRESETS_KEY, [...clusterSrc.matchAll(/\{ key: ([A-Za-z0-9._-]+), path: fleet\.json \}/g)].map((x) => x[1]).concat([...new Set([...readme.matchAll(/--from-file=([A-Za-z0-9._-]+)=fleet\.json/g)].map((x) => x[1]))]), 'templates/main.yaml (the projection), deploy/README.md'],
      ['the target\'s field', written.join(','), [fleetFields.includes(written[0]) ? written[0] : `not among ${fleetFields.join(',')}`], 'src/preset-layers.js FLEET_FIELDS (the product\'s reader)'],
      ['the flag file', O2.FLAG_PATH, [`${m1(/ENV HOME=(\S+)/, docker)}/${m1(/^APP="\$HOME\/([a-z0-9._-]+)"/m, entry)}/${m1(/integrations-wiring\.js'\)\.create\(\{\s*app, dataDir: path\.join\(__dirname, '([a-z]+)'\)/, server)}/${m1(/const FILE_NAME = '([a-z0-9.-]+)'/, engine)}`], 'the Dockerfile\'s HOME, the entrypoint\'s APP, server.js\'s data folder, the engine\'s FILE_NAME'],
      ['the users\' namespace (a default; its truth is on KIT_READS_FIRST)', O2.USERS_NS, [rightsDefault('NS')], 'check-rights.sh (the one other spelling)'],
      ['the presets\' mount in the pod (the acceptance kit\'s read)', AK.PRESETS_MOUNT, [m1(/mountPath: \{\{ \$presets\.mountPath \| default "([^"]+)" \}\}/, chart)], 'templates/main.yaml (the presets volume\'s mount, its default)'],
    ];
  };
  const rows = census(O, M), wrong = rows.filter(([, ours, theirs]) => !theirs.length || theirs.some((t) => t !== ours));
  for (const [name, ours, , where] of rows) console.log(`  pinned · ${name}: ${ours}  ⇐ ${where}`);
  ok(rows.length === 28 && wrong.length === 0, `the census: ${rows.length} names and keys, each equal to its counterpart's own text`, wrong.map(([n, o, t]) => `${n}: ours ${o}, the tree ${t.join(' | ')}`));
  const mNs = mutant("const USERS_NS = 'fleet-users', SERVICE_NS = 'rollout-system', ", "const USERS_NS = 'fleet-users', SERVICE_NS = 'release-system', ", 'a service namespace no manifest names');
  const mKey = mutant("const PRESETS_KEY = 'fleet';\n", `const PRESETS_KEY = '${['fleet', 'json'].join('.')}';\n`, 'the key no pod mounts (census)');
  const badNs = census(mNs, M).filter(([, o, t]) => t.some((x) => x !== o)).map(([n]) => n), badKey = census(mKey, M).filter(([, o, t]) => t.some((x) => x !== o)).map(([n]) => n);
  ok(badNs.includes('the service\'s namespace') && badNs.includes('the service\'s identity (the proofs\' --as)') && JSON.stringify(badKey) === JSON.stringify(['the presets key of fleet.json']), 'RED: a copy whose service namespace no manifest names, or whose presets key no pod mounts, is named by the census row that owns it (the law above bites)', { badNs, badKey });
  // NO RUNNER SPELLS A PINNED NAME ITSELF: in code (comments aside), each pinned name is quoted at its ONE definition only
  const RUNNERS = [...fs.readdirSync(path.join(ROOT, 'deploy/fleet-release')).filter((f) => f.endsWith('.mjs')).map((f) => `deploy/fleet-release/${f}`), 'src/fleet-stage-plan.js', 'src/fleet-manifest.js', 'src/fleet-open-plan.js', 'src/fleet-release-plan.js', 'src/fleet-accept-plan.js'];
  const codeOf = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
  const spellings = (texts) => {
    const out = {};
    for (const v of [O.SERVICE_NS, O.USERS_NS, O.PRESETS_NAME, O.SERVICE, O.RECORD_MAP, O.CODE_MAP, O.POLICY, O.ROLE, M.BUILT_FOR, M.INSTANCE_LABEL, M.DEPLOYMENT_PREFIX, O.CONTAINER, O.PRESETS_KEY, K4.RECORD_KEY, O.FLAG_PATH]) {
      out[v] = Object.entries(texts).flatMap(([f, t]) => [...codeOf(t).matchAll(new RegExp(`(['"\`])${v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}\\1`, 'g'))].map(() => path.basename(f))).sort().join(',');
    }
    return out;
  };
  const texts = Object.fromEntries(RUNNERS.map((f) => [f, read(f)])), sp = spellings(texts);
  const ONE = { 'rollout-system': 'fleet-open-plan.js', 'fleet-users': 'fleet-open-plan.js', 'vibespace-cluster-presets': 'fleet-open-plan.js', releaser: 'fleet-open-plan.js,fleet-open-plan.js', 'release-record': 'fleet-open-plan.js', 'releaser-code': 'fleet-open-plan.js', 'fleet-release-only': 'fleet-open-plan.js', 'fleet-release': 'fleet-release-plan.js', 'vibespace-built-for': 'fleet-manifest.js,fleet-release-plan.js,fleet-stage-plan.js', 'app.kubernetes.io/instance': 'fleet-manifest.js', 'vibespace-': 'fleet-manifest.js', vibespace: 'fleet-open-plan.js', fleet: 'fleet-open-plan.js', 'record.json': 'fleet-release-plan.js', [O.FLAG_PATH]: 'fleet-open-plan.js' };
  ok(JSON.stringify(sp) === JSON.stringify(ONE), 'no runner spells a pinned name itself: each is quoted at its one definition (the service\'s own plan and the stage plan keep their own built-for, each pinned above)', Object.entries(sp).filter(([k, v]) => ONE[k] !== v));
  const stray = spellings({ ...texts, 'deploy/fleet-release/facts.mjs': texts['deploy/fleet-release/facts.mjs'].replace("['get', 'configmap', O.RECORD_MAP,", "['get', 'configmap', 'release-record',") });
  ok(stray['release-record'] === 'facts.mjs,fleet-open-plan.js', 'RED: a runner that spells the record\'s name itself again is seen (the law above bites)', stray['release-record']);
  // THE NAMES NO TREE TEXT SETTLES: on the list the acceptance kit reads FIRST, read-only
  ok(O.KIT_READS_FIRST.length === 9 && O.KIT_READS_FIRST.every((r) => r.name && r.assumed && r.read && r.when) && O.KIT_READS_FIRST.filter((r) => r.when !== 'before any write').map((r) => r.name).join() === 'the fence\'s refusal' && O.KIT_READS_FIRST.some((r) => r.assumed.includes(O.USERS_NS)), 'the names and words no tree text settles (9) are on the kit\'s read-first list, each with what is assumed and how it is read; only the fence\'s own refusal waits for the open\'s proofs');
  console.log(`  COUNTS: ${rows.length} pinned to a counterpart in the tree · ${O.KIT_READS_FIRST.length} on the kit's read-first list · 2 the runners' own (${O.ROLE}, ${O.OUTSIDE}: written and read by the runners alone)`);
}

console.log('§9 the acceptance kit\'s judgments (主开发 r7760 (2)): words kept word for word, never a token; every read judged; the attention counted');
{
  const AR = 'src/fleet-accept-plan.js', AK = require(path.join(ROOT, AR)), ASRC = fs.readFileSync(path.join(ROOT, AR), 'utf8'), MODEL = require(path.join(ROOT, 'src/pod-update-model.js'));
  const MC2 = mutantCopies('fleet-accept-plan', ROOT), amut = (from, to, name) => MC2.load(AR, anchored(ASRC, from, to, name), name.replace(/\W+/g, '-').slice(0, 40));
  const TOKEN = ['ey', 'J', crypto.randomBytes(16).toString('base64url'), '.', crypto.randomBytes(24).toString('base64url'), '.', crypto.randomBytes(16).toString('base64url')].join('');   // built at run time
  ok(AK.wordsOf(`a\u001b[31m b | c\n d ${TOKEN} e`) === 'a [31m b / c d «a token» e' && AK.wordsOf('x'.repeat(900)).length === 400 && AK.wordsOf(null) === '', 'the words kept: one printable line, a table\'s pipe cut, bounded, and a TOKEN\'s shape replaced — never kept');
  const leaky = amut(".replace(TOKEN_RE, '«a token»')", '', 'a token kept in the words');
  ok(leaky.wordsOf(`said ${TOKEN}`).includes(TOKEN), 'RED: words that keep a token\'s shape would carry it into the report (the law above bites)');
  // the read-first rows
  const ok1 = { ok: true, stdout: '', stderr: '' }, no = (stderr) => ({ ok: false, stdout: '', stderr });
  const TABLE = 'Resources                                       Non-Resource URLs   Resource Names   Verbs\nselfsubjectreviews.authentication.k8s.io        []                  []               [create]\n                                                [/api/*]            []               [get]\n';
  const HELM = ['--deployed', '--failed', '--pending', '--superseded', '--uninstalling', '--uninstalled', '--max', '--offset', '--output'].join(' ');
  const good = { namespace: ok1, rule: no(`deployments.apps "vibespace-bo" is forbidden: User "${O.identityOf(SVC)}" cannot patch resource "deployments" in API group "apps"`), canI: { ok: true, stdout: TABLE, stderr: '' }, absent: no('Error from server (NotFound): configmaps "release-record" not found'), changed: no('Error from server (Conflict): the object has been modified'), helmHelp: { ok: true, stdout: HELM, stderr: '' }, logsHelp: { ok: true, stdout: '--tail --limit-bytes --container', stderr: '' } };
  const rel2 = [{ release: 'u-ada', overrideFile: true }, { release: 'u-bo', overrideFile: true }], FLAGS = ['--deployed', '--failed', '--pending', '--superseded', '--uninstalling', '--uninstalled'];
  const KNS = 'fleet-test';   // 主开发 r8642 (4): the kit runs in a TEST namespace — never the chart's own for people's workspaces
  const rows = AK.readFirstRows(good, { ns: KNS, serviceNs: SVC, releases: rel2, listFlags: FLAGS });
  ok(rows.length === O.KIT_READS_FIRST.length && rows.slice(0, -1).every((r) => r.verdict === AK.AS_TREE) && rows[rows.length - 1].verdict === 'read by the open\'s proofs' && !rows.some((r) => r.stop), 'the read-first list, every row from its own read and judged «as the tree says» (the fence\'s own refusal waits for the open\'s proofs)', rows.map((r) => `${r.name}: ${r.verdict}`));
  const bad = AK.readFirstRows({ ...good, canI: { ok: true, stdout: TABLE + 'secrets                                         []                  []               [get]\n', stderr: '' }, changed: ok1, helmHelp: { ok: true, stdout: HELM.replace('--offset', ''), stderr: '' }, absent: { ok: true, stdout: 'configmap/release-record', stderr: '' }, rule: no('Error from server (Forbidden): something else') }, { ns: KNS, serviceNs: SVC, releases: rel2.slice(0, 1), listFlags: FLAGS });
  const by = (n) => bad.find((r) => r.name === n);
  ok(by('the users\' namespace').stop && by('the can-i table').verdict === AK.DIFFERS && /SURPLUS beyond the platform's defaults: secrets/.test(by('the can-i table').words) && by('the can-i table').stop && by('a changed object').verdict === AK.DIFFERS && /ADMITTED with an older resourceVersion/.test(by('a changed object').words) && /its help names no --offset/.test(by('the release tool\'s list').words) && by('an absent object').stop && by('the access rule\'s refusal').verdict === AK.DIFFERS, 'where the server or a tool answers otherwise the row DIFFERS with its own words; a surplus right, a standing record, one test workspace are STOPS', bad.map((r) => `${r.name}: ${r.verdict}${r.stop ? ' STOP' : ''}`));
  const blind = amut("const ok = r && r.ok && JSON.stringify(head) === JSON.stringify(CANI_HEADER) && extra.length === 0;", "const ok = r && r.ok && JSON.stringify(head) === JSON.stringify(CANI_HEADER);", 'a surplus right let through');
  ok(blind.readFirstRows({ ...good, canI: { ok: true, stdout: TABLE + 'secrets                                         []                  []               [get]\n', stderr: '' } }, { ns: KNS, serviceNs: SVC, releases: rel2, listFlags: FLAGS }).find((r) => r.name === 'the can-i table').verdict === AK.AS_TREE, 'RED: a read that ignores the rows beyond the defaults says «as the tree says» over a surplus right (the law above bites)');
  // 主开发 r8642 (4), THE TEST NAMESPACE IS ONE: exactly its two test workspaces, never the chart's own namespace for people's workspaces —
  // the read STOPS, and every step's pair refuses by name
  const rel3 = [...rel2, { release: 'u-cy', overrideFile: true }], relW = rel2.map((f, i) => ({ ...f, who: ['ada', 'bo'][i] }));
  const three = AK.readFirstRows(good, { ns: KNS, serviceNs: SVC, releases: rel3, listFlags: FLAGS }).find((r) => r.name === 'the users\' namespace');
  const users = AK.readFirstRows(good, { ns: O.USERS_NS, serviceNs: SVC, releases: rel2, listFlags: FLAGS }).find((r) => r.name === 'the users\' namespace');
  const pp = AK.pairOf(relW, KNS);
  ok(three.verdict === AK.DIFFERS && !!three.stop && /3 release\(s\) — the kit runs only where there are exactly its TWO test workspaces/.test(three.words) && users.verdict === AK.DIFFERS && !!users.stop && /the chart's own namespace for people's workspaces/.test(users.words) && AK.notTestWhy(rel2, KNS) === null && !!pp.prover && pp.prover.release === 'u-ada' && pp.held.release === 'u-bo' && /exactly its TWO/.test(AK.pairOf([...relW, { release: 'u-cy', overrideFile: true, who: 'cy' }], KNS).why) && /people's workspaces/.test(AK.pairOf(relW, O.USERS_NS).why), 'r8642 (4): a namespace of THREE, or the chart\'s own for people\'s workspaces, is no test namespace — the read STOPS with the count or the name, and the pair refuses by name', { three: three.words, users: users.words });
  const anyCount = amut("  if (all.length > 2) return `${ns}: ${all.length} release(s) — the kit runs only where there are exactly its TWO test workspaces`;\n  if (all.length < 2 || withFile.length !== 2) return", '  if (all.length < 2 || withFile.length < 2) return', 'a namespace of any count');   // the release's own rule: two OR MORE with the override file
  ok(!anyCount.pairOf([...relW, { release: 'u-cy', overrideFile: true, who: 'cy' }], KNS).why, 'RED: a pair taken from a namespace of any number — a mistyped namespace would stage and open every workspace in it (the law above bites)');
  // 主开发 r8642 (2), A STOP FROM THE READ STOPS WHAT FOLLOWS: a write step goes only after a read section with no STOP
  const head = AK.reportHead({ ns: KNS, serviceNs: SVC, at: 1 });
  const readStop = AK.sectionLines('read', [{ name: 'an absent object', verdict: AK.DIFFERS, words: 'the record stands', stop: 'a record stands' }], { commands: 1 }, 1), readOk = AK.sectionLines('read', rows, { commands: 1 }, 1);
  const g0 = AK.readGateOf(head.join('\n')), g1 = AK.readGateOf([...head, ...readStop].join('\n')), g2 = AK.readGateOf([...head, ...readOk].join('\n'));
  ok(!g0.ok && /holds no «read» section/.test(g0.why) && !g1.ok && /the read named STOP: a record stands — settle it and begin a new report/.test(g1.why) && g2.ok === true, 'r8642 (2): the read\'s gate — a report with no read section, or one whose read named a STOP, lets no write step go; a clean read does', { g0, g1, g2 });
  const noGate = amut("  return stops.length ? { ok: false, why: `the read named STOP: ${stops.join('; ')} — settle it and begin a new report (what a half-done run left, «close» removes: it always runs)` } : { ok: true };", '  return { ok: true };', 'the read\'s stops not read');
  ok(noGate.readGateOf([...head, ...readStop].join('\n')).ok === true, 'RED: a gate that reads no STOP lets the stage go after a read that named one (the law above bites)');
  // 主开发 r8642 (3): a pod read that NEVER SUCCEEDED is «not read» with its own words — never «the pod never showed the id»
  const nr = AK.measureRows({ targetSetAt: 1, targetSeenAt: null, targetRead: false, targetReadWords: 'Error from server (Forbidden): pods/exec' })[0], ns2 = AK.measureRows({ targetSetAt: 1, targetSeenAt: null, targetRead: true })[0];
  ok(nr.verdict === AK.NOT_READ && /^the pod's fleet file was never read — Error from server \(Forbidden\)/.test(nr.words) && ns2.verdict === 'not seen' && !AK.passed(nr.verdict) && !AK.passed('not given') && AK.passed('informing (admitted)') && AK.PASSING.includes('measured'), 'r8642 (3): never read is «not read», with the refusal\'s words; read but never showing the id is «not seen» — neither passes', { nr, ns2 });
  const asSeen = amut("  if (targetSetAt !== null && targetSeenAt === null && targetRead === false) out.push(row('(a) a changed target reaching the pod', NOT_READ, `the pod's fleet file was never read — ${targetReadWords || 'no answer'}`));\n  else ", '  ', 'never read said as not seen');
  ok(asSeen.measureRows({ targetSetAt: 1, targetSeenAt: null, targetRead: false, targetReadWords: 'x' })[0].verdict === 'not seen', 'RED: a read that never succeeded said as a fact («never showed the id») (the law above bites)');
  // 主开发 r8670: a report begun for ANOTHER namespace lets no write step go (a should); the STOP's refusal names the close as the road
  const gx = AK.readGateOf([...head, ...readOk].join('\n'), 'fleet-other');
  ok(!gx.ok && /the report was begun for the test namespace fleet-test, not fleet-other/.test(gx.why) && AK.readGateOf([...head, ...readOk].join('\n'), KNS).ok === true && /«close» removes: it always runs/.test(g1.why), 'r8670: a write step on a report begun for another namespace is refused by name; the STOP\'s refusal names its road (the close always runs)', gx);
  // 主开发 r8664 (1)(5): THE TEST NAMESPACE's FENCE — a second binding of the tree's own policy, pinned to the people's binding of
  // admission.yaml: the same policy and actions, named from the namespace, selected by the namespace's OWN name label
  const ADMD = JSON.parse(fs.readFileSync(path.join(ROOT, 'deploy/fleet-release/admission.yaml'), 'utf8')), ADMI = ADMD.items || [ADMD];
  const PB = ADMI.find((x) => x.kind === 'ValidatingAdmissionPolicyBinding'), TBd = AK.testBindingOf(ADMD, KNS);
  ok(!!TBd && TBd.metadata.name === `${O.POLICY}-${KNS}` && TBd.kind === PB.kind && TBd.apiVersion === PB.apiVersion && TBd.spec.policyName === PB.spec.policyName && PB.spec.policyName === O.POLICY && ADMI.some((x) => x.kind === 'ValidatingAdmissionPolicy' && x.metadata.name === O.POLICY) && JSON.stringify(TBd.spec.validationActions) === JSON.stringify(PB.spec.validationActions) && JSON.stringify(TBd.spec.matchResources) === JSON.stringify({ namespaceSelector: { matchLabels: { 'kubernetes.io/metadata.name': KNS } } }) && AK.NAME_LABEL === 'kubernetes.io/metadata.name' && !JSON.stringify(TBd).includes(O.USERS_NS), 'r8664 (1)(5): the test binding — the tree\'s policy and actions, named from the namespace, selected by the namespace\'s OWN name label (the cluster sets it; nobody takes it off); the people\'s binding is not its source of a namespace', TBd);
  const putOn = amut('matchLabels: { [NAME_LABEL]: ns }', "matchLabels: { 'fleet.example/test-fence': 'on' }", 'a binding by a put-on label');
  ok(JSON.stringify(putOn.testBindingOf(ADMD, KNS).spec.matchResources) !== JSON.stringify({ namespaceSelector: { matchLabels: { 'kubernetes.io/metadata.name': KNS } } }), 'RED: a binding selected by a label PUT ON the namespace fails the pin (the law above bites)');
  const tbAbsent = AK.testBindingRow(no('Error from server (NotFound): validatingadmissionpolicybindings "x" not found'), TBd, KNS), tbSame = AK.testBindingRow({ ok: true, stdout: JSON.stringify(TBd), stderr: '' }, TBd, KNS), tbOther = AK.testBindingRow({ ok: true, stdout: JSON.stringify({ ...TBd, spec: { ...TBd.spec, validationActions: ['Warn'] } }), stderr: '' }, TBd, KNS);
  ok(tbAbsent.verdict === AK.AS_EXPECTED && /^not bound yet: the stage binds it/.test(tbAbsent.words) && !tbAbsent.stop && tbSame.verdict === AK.AS_TREE && !tbSame.stop && tbOther.verdict === AK.DIFFERS && !!tbOther.stop, 'r8664 (3): the read\'s row — absent «not bound yet» (expected, no STOP); standing as the tree renders it, as the tree says; standing with other content, a STOP', { tbAbsent, tbOther });
  // 主开发 r8680 (1): the comparison covers THE WHOLE binding — one that does LESS (an object selector, an exclusion of resources, a
  // parameter reference) is never «as the tree says»; one carrying only the API's own defaults is
  const withX = (sp) => ({ ok: true, stdout: JSON.stringify({ ...TBd, spec: { ...TBd.spec, ...sp } }), stderr: '' });
  const narrowed = [{ matchResources: { ...TBd.spec.matchResources, objectSelector: { matchLabels: { app: 'made-up' } } } }, { matchResources: { ...TBd.spec.matchResources, excludeResourceRules: [{ apiGroups: ['apps'], apiVersions: ['v1'], operations: ['UPDATE'], resources: ['deployments'] }] } }, { paramRef: { name: 'made-up', parameterNotFoundAction: 'Allow' } }].map((sp) => AK.testBindingRow(withX(sp), TBd, KNS));
  const defaulted = AK.testBindingRow(withX({ matchResources: { ...TBd.spec.matchResources, matchPolicy: 'Equivalent', objectSelector: {} } }), TBd, KNS);
  ok(narrowed.every((r) => r.verdict === AK.DIFFERS && !!r.stop) && defaulted.verdict === AK.AS_TREE, 'r8680 (1): a standing binding that does less — an object selector, an exclusion, a parameter reference — is a STOP; one that carries only the API\'s defaults (matchPolicy Equivalent, an empty object selector) is as the tree renders it', { narrowed: narrowed.map((r) => r.verdict), defaulted: defaulted.verdict });
  const threeFields = amut('function bindingSpecOf(b) {\n  const sp = (b && b.spec) || {}, mr = sp.matchResources || {};\n', "function bindingSpecOf(b) {\n  const sp = (b && b.spec) || {}; return JSON.stringify({ policyName: sp.policyName, actions: [...(sp.validationActions || [])].sort(), selector: ((sp.matchResources || {}).namespaceSelector) || null });   /* RED: three fields */\n  const mr = sp.matchResources || {};\n", 'the comparison of three fields');
  ok(threeFields.testBindingRow(withX({ matchResources: { ...TBd.spec.matchResources, objectSelector: { matchLabels: { app: 'made-up' } } } }), TBd, KNS).verdict === AK.AS_TREE, 'RED (the comparison of three fields): a binding narrowed by an object selector reads «as the tree says» (the law above bites)');
  // 主开发 r8664 (3): a fence proof asked before the binding stands is «not yet», never «differs» — and «not yet» is no pass
  const ny = AK.notYetRows([{ name: 'P2', verdict: AK.DIFFERS, words: 'admitted' }, { name: 'P5', verdict: AK.AS_EXPECTED, words: 'x' }], false, KNS);
  ok(ny[0].verdict === AK.NOT_YET && /the fence is not bound to fleet-test yet/.test(ny[0].words) && ny[1].verdict === AK.AS_EXPECTED && AK.notYetRows(ny, true, KNS) === ny && !AK.passed(AK.NOT_YET), 'r8664 (3): before the stage binds it, the fence\'s proofs are «not yet» (and not a pass); the others as they came', ny);
  // 主开发 r8670's MUST: an open interrupted in its long wait wrote its writes' section but no measure — the summary names it, never «passed»
  const allSec = (rowsOpen) => [...head, ...readOk, ...AK.sectionLines('stage', [{ name: 'the stage.mjs writes', verdict: AK.AS_EXPECTED, words: 'x' }], { commands: 1 }, 1), ...AK.sectionLines('open', rowsOpen, { commands: 1 }, 1), ...AK.sectionLines('proofs', [{ name: 'P1', verdict: AK.AS_EXPECTED, words: 'x' }], { commands: 1 }, 1), ...AK.sectionLines('token-proofs', [{ name: 'P1', verdict: 'equal', words: 'x' }], { commands: 1 }, 1), ...AK.sectionLines('watch', AK.measureRows({ pressAt: 1, stopAt: 2, backAt: 3, pageSaid: 'yes' }).slice(1), { commands: 1 }, 1), ...AK.sectionLines('close', [{ name: 'the close.mjs writes', verdict: AK.AS_EXPECTED, words: 'x' }], { commands: 1 }, 1)].join('\n');
  const cut = AK.summaryLines(allSec([{ name: 'the open.mjs writes', verdict: AK.AS_EXPECTED, words: 'x' }])), whole = AK.summaryLines(allSec([{ name: 'the open.mjs writes', verdict: AK.AS_EXPECTED, words: 'x' }, AK.measureRows({ targetSetAt: 1, targetSeenAt: 60001 })[0]]));
  ok(/^INCOMPLETE — 0 step\(s\) with no section · 1 row\(s\) never written/.test(cut[0]) && cut.includes('  NO ROW · (a) a changed target reaching the pod: its «open» section holds none (interrupted before it was written)') && whole[0] === AK.ALL_PASSED && AK.EXPECTED_ROWS.map(([st]) => st).join() === 'open,watch,watch,watch', 'r8670: a step whose section holds no measure (or no page\'s ask) is named «NO ROW» and the summary says INCOMPLETE; the whole run says every step and row passed', { cut: cut.slice(0, 3), whole: whole[0] });
  const noRows = amut('absent = EXPECTED_ROWS.filter(([st, name]) => present.has(st) && !rows.some((r) => r[0] === name))', 'absent = []', 'today\'s summary: no expected rows');
  ok(noRows.summaryLines(allSec([{ name: 'the open.mjs writes', verdict: AK.AS_EXPECTED, words: 'x' }]))[0] === AK.ALL_PASSED, 'RED (today\'s summary): the interrupted open reads «every step has its section and every row passed» (the law above bites)');
  const st2 = AK.staleCopy({ kind: 'Secret', metadata: { name: 'p', namespace: NS, resourceVersion: '17', managedFields: [{}] }, type: 'Opaque', data: { k: 'dg==' } });
  ok(st2.metadata.resourceVersion === '16' && JSON.stringify(st2.data) === '{}' && !st2.metadata.managedFields && AK.staleCopy({ kind: 'Secret', metadata: { name: 'p', resourceVersion: '1' } }).metadata.resourceVersion === '2' && AK.staleCopy({ kind: 'Secret', metadata: { name: 'p', resourceVersion: 'x' } }) === null && JSON.stringify(AK.readFirstArgv({ ns: NS, serviceNs: SVC, held: 'vibespace-bo' }).changed) === '["replace","--dry-run=server","-f","-","-o","name"]', 'the changed object\'s read: the presets with an OLDER resourceVersion, handed to a SERVER DRY RUN (nothing kept)');
  // the proofs with their words; the fence's OWN message
  const proofs = O.proofsOf({ id: ID, ns: NS, serviceNs: SVC, held: 'vibespace-bo' }), MSG = 'the annotations stay';
  const P6T = `${TABLE}deployments.apps                                []                  [vibespace-bo]   [patch]\n`, pol = (m) => no(`ValidatingAdmissionPolicy 'fleet-release-only' with binding 'fleet-release-only' denied request: ${m}`);
  const answers = [{ ok: true, stdout: P6T, stderr: '' }, { ok: true, stdout: 'deployment.apps/vibespace-bo', stderr: '' }, pol(MSG), pol(MSG), pol(MSG), no(`User "${O.identityOf(SVC)}" cannot patch resource "deployments"`), pol(MSG)];
  const pr = AK.proofRows(proofs, answers, { names: ['vibespace-bo'], serviceNs: SVC, policyMessages: [MSG] });
  ok(pr.filter((r) => r.name !== 'P7').every((r) => r.verdict === AK.AS_EXPECTED) && /^informing/.test(pr.find((r) => r.name === 'P7').verdict) && pr.find((r) => r.name === 'P3').words.includes(`denied request: ${MSG}`), 'the proofs: each expected kind beside the WORDS that came; the fence must name itself AND one of its own messages', pr.map((r) => `${r.name}: ${r.verdict}`));
  const noMsg = AK.proofRows(proofs, answers.map((x, i) => (i >= 2 && i <= 4 ? pol('a webhook said no') : x)), { names: ['vibespace-bo'], serviceNs: SVC, policyMessages: [MSG] });
  ok(['P2', 'P3', 'P4'].every((n) => noMsg.find((r) => r.name === n).verdict === AK.DIFFERS && noMsg.find((r) => r.name === n).got === 'policy, without its own message'), 'a refusal that names the fence without one of its own messages DIFFERS (another rule of that name)');
  const anyMsg = amut("    if (got === 'policy' && policyMessages.length && !policyMessages.some((m) => String(r.stderr || '').includes(m))) got = 'policy, without its own message';\n", '', 'the fence\'s message not read');
  ok(anyMsg.proofRows(proofs, answers.map((x, i) => (i === 2 ? pol('a webhook said no') : x)), { names: ['vibespace-bo'], serviceNs: SVC, policyMessages: [MSG] }).find((r) => r.name === 'P2').verdict === AK.AS_EXPECTED, 'RED: proofs that read only the fence\'s name pass a refusal with none of its messages (the law above bites)');
  const head2 = AK.proofRows(proofs, [{ ok: true, stdout: P6T.replace('Non-Resource URLs', 'URLs'), stderr: '' }, ...answers.slice(1)], { names: ['vibespace-bo'], serviceNs: SVC, policyMessages: [MSG] });
  ok(head2[0].got === 'its header differs' && head2[0].verdict === AK.DIFFERS && AK.sameViewRows(pr, pr).every((r) => r.verdict === 'equal') && AK.sameViewRows(pr, pr.map((r) => (r.name === 'P5' ? { ...r, got: 'admitted', words: 'x' } : r))).find((r) => r.name === 'P5').verdict === AK.DIFFERS, 'P6\'s table shape judged (its header); the token\'s view beside the impersonated one, row by row');
  // the token's one-cluster config: the owner's own user NEVER copied
  const OWNER = ['the', 'owner', 's', 'own', 'made', 'up'].join('-');   // built at run time: no credential-shaped literal
  const MIN = { clusters: [{ name: 'c', cluster: { server: 'https://made-up.example:6443', 'certificate-authority-data': 'Q0E=', 'insecure-skip-tls-verify': false } }], users: [{ name: 'owner', user: { token: OWNER } }] };
  const kc = AK.tokenKubeconfig(MIN, `${TOKEN}\n`), kcj = kc.ok ? JSON.parse(kc.text) : {};
  ok(kc.ok && kcj.users.length === 1 && kcj.users[0].user.token === TOKEN && !kc.text.includes(OWNER) && JSON.stringify(Object.keys(kcj.clusters[0].cluster)) === '["server","certificate-authority-data"]' && /the token did not come back/.test(AK.tokenKubeconfig(MIN, 'short').why) && !/short/.test(AK.tokenKubeconfig(MIN, 'short').why) && /no https server/.test(AK.tokenKubeconfig({ clusters: [{ cluster: { server: 'http://x' } }] }, TOKEN).why), 'the token\'s config: ONE cluster entry (its server and CA), the token as its only user — the owner\'s own user never copied; a refusal never names the token');
  const copier = amut("users: [{ name: 'k7-releaser', user: { token: token.trim() } }]", "users: [...(minified.users || []), { name: 'k7-releaser', user: { token: token.trim() } }]", 'the owner\'s user copied');
  ok(copier.tokenKubeconfig(MIN, TOKEN).text.includes(OWNER), 'RED: a config that copies the minified view\'s users carries the owner\'s own credential (the law above bites)');
  ok(JSON.stringify(AK.tokenArgv(SVC)) === JSON.stringify(['create', 'token', 'releaser', '-n', SVC, '--duration=600s']) && JSON.stringify(AK.asTokenArgv(['auth', 'can-i', '--list', `--as=${O.identityOf(SVC)}`, '-n', NS], '/k/c.json')) === JSON.stringify(['auth', 'can-i', '--list', '-n', NS, '--kubeconfig=/k/c.json']), 'the token: ONE fixed request, ten minutes; the proofs as the token carry no impersonation');
  // the measures' facts
  const FLAG = (o) => MODEL.flagBytes({ v: 1, targetId: ID, firstShownAt: 1700000000000, wish: { by: 'person', at: 1700000100000 }, ...o });
  ok(AK.pressAtOf(FLAG(), ID) === 1700000100000 && AK.pressAtOf(FLAG({ wish: { by: 'quiet', at: 1700000100000 } }), ID) === null && AK.pressAtOf(FLAG({ targetId: '2026-11-a' }), ID) === null && AK.pressAtOf('{', ID) === null, 'the press: a PERSON\'s wish for this target, read by the model\'s own reader (hostile input) — a quiet wish or another target\'s is no press');
  const T0 = Date.UTC(2026, 11, 2, 18, 0, 0), iso = (ms) => new Date(T0 + ms).toISOString(), BF = require(path.join(ROOT, 'src/fleet-manifest.js')).BUILT_FOR;
  const pods = [{ metadata: { annotations: { [BF]: '2026-11-a' }, deletionTimestamp: iso(5000) } }, { metadata: { annotations: { [BF]: ID } }, status: { conditions: [{ type: 'Ready', status: 'True', lastTransitionTime: iso(95000) }] } }, { metadata: { annotations: { [BF]: ID }, deletionTimestamp: iso(1000) }, status: { conditions: [{ type: 'Ready', status: 'True', lastTransitionTime: iso(2000) }] } }];
  const pt = AK.podTimesOf(pods, { id: ID });
  const graced = AK.podTimesOf([{ metadata: { annotations: { [BF]: '2026-11-a' }, deletionTimestamp: iso(31000), deletionGracePeriodSeconds: 30 } }], { id: ID });
  ok(pt.stopAt === T0 + 1000 && pt.backAt === T0 + 95000 && AK.podTimesOf([], { id: ID }).backAt === null && graced.stopAt === T0 + 1000, 'the stop: the earliest delete ASKED (r7935: its deletionTimestamp less its grace — the timestamp is the grace\'s end); the return: a pod built for the target, Ready, not itself stopping');
  ok(AK.seenIdOf(JSON.stringify({ relayUrl: 'x', podUpdate: { id: ID, reason: { en: 'x' }, deadline: '2026-12-31T00:00:00Z', paused: false } })) === ID && AK.seenIdOf('{"podUpdate":{"id":"x"}}') === null && AK.seenIdOf('{') === null && JSON.stringify(AK.presetsReadArgv({ pod: 'vibespace-bo-p', ns: NS, mountPath: AK.PRESETS_MOUNT })).endsWith(`"head","-c","65536","${AK.PRESETS_MOUNT}/fleet.json"]`) && /needs a pod/.test(threw(() => AK.presetsReadArgv({ pod: '-x', ns: NS, mountPath: AK.PRESETS_MOUNT })) || ''), 'the pod\'s view: its mounted fleet file read by ONE fixed exec, the id judged by the pod\'s own reader');
  // 主开发 r10489 (2): THE WATCH's STOP IS THE RELEASE's — an ENDED record whose delete a person asked during the watch gives no stop;
  // an old pod stopping (live) does. RED: a copy whose stops read every pod takes the dead record's removal for the release's stop
  const deadRemoved = [{ metadata: { annotations: { [BF]: '2026-11-a' }, deletionTimestamp: iso(500) }, status: { phase: 'Failed', reason: 'Evicted' } }, { metadata: { annotations: { [BF]: '2026-11-a' }, deletionTimestamp: iso(9000) }, status: { phase: 'Running' } }];
  ok(AK.podTimesOf(deadRemoved, { id: ID }).stopAt === T0 + 9000 && AK.podTimesOf([deadRemoved[0]], { id: ID }).stopAt === null, 'r10489 (2): the stop is taken from a LIVE pod only — the evicted record removed during the watch gives none; the old pod\'s own stop is the release\'s');
  const anyStop = amut('  const stops = M.livePods(list).map((p) => {', '  const stops = list.map((p) => {', 'the stop from every pod');
  ok(anyStop.podTimesOf(deadRemoved, { id: ID }).stopAt === T0 + 500, 'RED (the stops over every pod, in a copy): the dead record\'s removal is read as the release\'s stop (the law above bites)');
  // 主开发 r10489 (3), (4): THE OPEN's POD in its words — the list not read is said apart from an empty one; only ended pods; every
  // live pod stopping; the running pod picked past an evicted record listed first. RED: a copy that takes a failed read as an empty list
  const EV = { metadata: { name: 'vibespace-bo-gone' }, status: { phase: 'Failed', reason: 'Evicted' } }, RUN = { metadata: { name: 'vibespace-bo-p' }, status: { phase: 'Running' } }, STOPPING = { metadata: { name: 'vibespace-bo-q', deletionTimestamp: iso(1000) }, status: { phase: 'Running' } };
  const picks = [null, [], [EV], [EV, STOPPING], [EV, RUN]].map((r) => AK.openPodOf(r));
  ok(picks[0].why === 'the pods of the held workspace could not be listed (the list was not read)' && picks[1].why === 'no pod of the held workspace was listed' && picks[2].why === 'only ended pods are listed (1)' && picks[3].why === 'every live pod listed is stopping (1)' && picks[4].pod === RUN && picks.slice(0, 4).every((x) => x.pod === null), 'r10489 (3), (4): the open\'s pick says why there is no pod — the list not read, none listed, only ended pods (N), every live pod stopping (N); the running pod past an evicted record listed first', picks.map((x) => x.why || x.pod.metadata.name));
  const emptyRead = amut("  if (!Array.isArray(read)) return { pod: null, why: 'the pods of the held workspace could not be listed (the list was not read)' };\n", '  if (!Array.isArray(read)) read = [];\n', 'a failed list read taken as empty');
  ok(emptyRead.openPodOf(null).why === 'no pod of the held workspace was listed', 'RED (a failed list read taken as an empty one, in a copy): the open says no pod was listed when the read failed (the law above bites)');
  const endedUnsaid = amut("!live.length ? `only ended pods are listed (${read.length})` : ", '', 'only ended pods not said');
  ok(endedUnsaid.openPodOf([EV]).why === 'every live pod listed is stopping (0)', 'RED (the only-ended words taken out, in a copy): an instance with only an evicted record listed is said to have its live pods stopping (the law above bites)');
  // r10489 (3): the watch's rows for the lists it could not read — none read ⇒ «not read»; some ⇒ how many; all read ⇒ the words as they were
  const allUnread = AK.measureRows({ podReads: { reads: 4, unread: 4 } }), someUnread = AK.measureRows({ podReads: { reads: 4, unread: 1 } }), noneUnread = AK.measureRows({ podReads: { reads: 4, unread: 0 } });
  ok(allUnread[1].verdict === 'not read' && allUnread[2].verdict === 'not read' && /^its pods were never read \(4 tries\) — /.test(allUnread[1].words) && someUnread[1].verdict === 'not seen' && / — its pods not read in 1 of 4 tries$/.test(someUnread[2].words) && noneUnread[1].words === AK.measureRows({})[1].words && !AK.passed(allUnread[1].verdict), 'r10489 (3): the watch\'s (b) and (c) say a pod list never read as «not read» (no pass), a list read in part by how many, and nothing more when every list was read', [allUnread[1], someUnread[2]].map((r) => `${r.verdict}: ${r.words}`));
  const mr = AK.measureRows({ targetSetAt: T0, targetSeenAt: T0 + 72000, pressAt: T0, releasedAt: T0 + 400, stopAt: T0 + 1500, backAt: T0 + 91500, pageSaid: 'yes' });
  ok(mr.map((r) => r.verdict).join() === 'measured,measured,measured,as expected' && /^1\.2 min /.test(mr[0].words) && /^1\.5 s .*«released» line 0\.4 s after the press/.test(mr[1].words) && /^1\.5 min /.test(mr[2].words) && AK.measureRows({}).slice(0, 3).every((r) => r.verdict === 'not seen'), 'the three measures with their clocks named; «not seen» when a fact never came');
  // the report and the attention
  const sec = AK.sectionLines('read', [{ name: 'a | b', verdict: AK.DIFFERS, words: 'c | d' }], { commands: 1, secondWords: 0, lines: 30, questions: 0, presses: 0 }, T0);
  const text = [...AK.reportHead({ ns: NS, serviceNs: SVC, at: T0 }), ...sec, ...AK.sectionLines('watch', mr, { commands: 1, secondWords: 0, lines: 12, questions: 1, presses: 1 }, T0), '<!-- attention {"step":"nope","commands":99} -->'].join('\n');
  const sum = AK.summaryLines(text, { commands: 1 });
  const line = (re) => sum.find((l) => re.test(l)) || '';
  ok(sec.includes('| a / b | differs | c / d |') && AK.countsIn(text).length === 2 && /^INCOMPLETE — 5 step\(s\) with no section \(stage, open, proofs, token-proofs, close\)/.test(sum[0]) && sum.includes('  NO SECTION · close: never run, or interrupted before its section') && !!line(/^rows: 5 — 1 as expected or as the tree says · 1 differ · 3 measured$/) && !!line(/DIFFERS · a \/ b: c \/ d/) && !!line(/3 command\(s\), 0 second word\(s\), 42 line\(s\) to read, 1 question\(s\), 1 press\(es\) — 5.4 min at the stated rates/) && !!line(/what cannot be taken off the owner: /), 'the report: a table a step (a pipe in the words cut), its attention counts read back by the kit\'s own comment only; the summary counts the rows, names each that differs, and the attention at the STATED rates');
  ok(AK.digestOf('…\nthe plan\'s digest: 0123456789abcdef (--yes …)\n') === '0123456789abcdef' && AK.digestOf('no digest') === null, 'the second word\'s digest read from the wrapped command\'s own line');
}

report();
