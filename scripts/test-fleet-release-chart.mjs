#!/usr/bin/env node
// ROW B-079b K3 (lane bl-jobs; 主开发 r6838 / r6844): THE RELEASE ROAD's CHART — the every-gate half (the render suite,
// scripts/test-helm-render.mjs §K, is the integrator's box row with helm). PURE TEXT over deploy/helm/vibespace-user: each law a
// function of the templates' text, with its RED — an anchored mutant of the text judged by the same law. The laws (memo-3, K3):
//   ZERO RBAC text and no ServiceAccount in the pod chart; the pod-level automount false kept; the road's key read ONCE and rendered
//   only inside this release's override fleet key (never an env, never the Deployment, never the notes); the hold only on an
//   UPGRADE; the generation validated and its three renders behind one guard; the staged mark and the road's field under the
//   volume form only (and the notes' sentence for the other); ONE egress entry with both selectors in one to-entry; every new key
//   by the guard shape; no credential as a literal env value; the default branch's lines as today. K3's CURE (主开发 r6932 / r6955):
//   the generation IS the target's id (the model's ID_RE), the address an ORIGIN as strict as a pattern can be (the plan's ORIGIN_RE,
//   character for character) and MEASURED against the pod's own rule, the peer refused unless whole, the notes' hold and judge
//   ROW B-7f0b: THE ENTRY POLICY's WRITTEN STEPS (deploy/README.md): the owner turns the policy on by them, so they name every key the
//   template reads, and the neighbour check stands before the switch AND after it (a network plugin that ignores the policy says nothing)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DIR = path.join(ROOT, 'deploy/helm/vibespace-user');
const MAIN = fs.readFileSync(path.join(DIR, 'templates/main.yaml'), 'utf8');
const NOTES = fs.readFileSync(path.join(DIR, 'templates/NOTES.txt'), 'utf8');
const OTHERS = fs.readdirSync(path.join(DIR, 'templates')).filter((f) => f !== 'main.yaml' && f !== 'NOTES.txt').map((f) => fs.readFileSync(path.join(DIR, 'templates', f), 'utf8')).join('\n');
const VALUES = fs.readFileSync(path.join(DIR, 'values.yaml'), 'utf8');
// the two env names whose literal value is PUBLIC by design (a publishable key; a key's sha256) — named, with their reason
const PUBLIC_VALUE_NAMES = new Set(['VIBESPACE_CLERK_PUBLISHABLE_KEY', 'VIBESPACE_MAINTAINER_KEY_SHA']);

const docOf = (t, head) => { const a = t.indexOf(head); if (a < 0) return ''; const b = t.indexOf('\n---', a); return t.slice(a, b < 0 ? undefined : b); };
const deploymentOf = (t) => docOf(t, 'kind: Deployment\n');
const egressOf = (t) => docOf(t, '# Agent-container egress lockdown');
/** THE LAWS of (main, notes, the other templates) → the names of the laws they break */
function lawsOf(main, notes = NOTES, others = OTHERS) {
  const bad = [], all = main + '\n' + notes + '\n' + others, dep = deploymentOf(main), eg = egressOf(main);
  if (!dep) return ['the workload stands'];
  if (/^\s*kind:\s*(Role|ClusterRole|RoleBinding|ClusterRoleBinding|ServiceAccount)\b/m.test(all) || /serviceAccountName|rbac\.authorization\.k8s\.io/.test(all)) bad.push('zero RBAC text and no ServiceAccount');
  if ((all.match(/automountServiceAccountToken: false/g) || []).length !== 1 || !/^ {6}automountServiceAccountToken: false$/m.test(dep)) bad.push('the pod-level automount false kept');
  const keyUses = (main.match(/\$prKey\b/g) || []).length;
  if (!main.includes('{{- $prKey := toString ($pr.key | default "") -}}') || /\$pr\.key\b/.test(main.replace('{{- $prKey := toString ($pr.key | default "") -}}', '')) || keyUses !== 6
    || !main.includes('{{- if and $vol $prUrl }}{{- $_ := set $fleet "podRelease" (dict "url" $prUrl "key" $prKey) -}}{{- end -}}')
    || /podRelease|\$prKey|\$pr\.key/.test(dep) || /\.key\b/.test(notes.replace(/\.Values\.\w+\.key\b/g, '')) || /\bkey\b[^\n]*\$pr|\$pr\.key/.test(notes)) bad.push('the road\'s key only in the override fleet key');
  if ((all.match(/paused: true/g) || []).length !== 1 || !/\n {2}\{\{- if and \$ro\.hold \.Release\.IsUpgrade \}\}\n {2}paused: true\b/.test(dep)) bad.push('the hold on an upgrade only');
  if (!main.includes('{{- if and $gen (not (regexMatch "^[a-z0-9](?:[a-z0-9.-]{0,38}[a-z0-9])?$" $gen)) }}{{ fail')) bad.push('the generation validated');
  if (!/\{\{- if \$gen \}\}\n {12}- name: VIBESPACE_POD_GENERATION[^\n]*\n {14}value: \{\{ \$gen \| quote \}\}\n {12}\{\{- end \}\}/.test(dep) || !/\{\{- if \$gen \}\}\n {8}vibespace-built-for: \{\{ \$gen \| quote \}\}[^\n]*\n {8}\{\{- end \}\}/.test(dep) || (main.match(/\$gen\b/g) || []).length !== 10) bad.push('the generation\'s three renders behind one guard');
  if (!main.includes('{{- if and $vol $gen }}{{- $_ := set $fleet "podStaged" $gen -}}{{- end -}}') || !/set \$fleet "podRelease"/.test(main) || /\{\{- if \$gen \}\}\{\{- \$_ := set \$fleet/.test(main) || !/\{\{- if and \(not \$vol\) \(or \$pu\.generation \$pr\.url\) \}\}\nNOTE: presets\.volume=false — this release has no override file, so its pod cannot ask the release service and stays on the\nby-hand road/.test(notes)) bad.push('the mark and the field under the volume form only');
  const entry = /\{\{- if and \$peer\.namespace \$peer\.port \$peer\.podLabels \}\}\n {4}- to:[^\n]*\n {8}- namespaceSelector:\n {12}matchLabels: \{ kubernetes\.io\/metadata\.name: \{\{ \$peer\.namespace \| quote \}\} \}\n {10}podSelector:\n {12}matchLabels: \{\{- toYaml \$peer\.podLabels \| nindent 14 \}\}\n {6}ports:\n {8}- \{ protocol: TCP, port: \{\{ \$peer\.port \}\} \}\n {4}\{\{- end \}\}/;
  if (!eg || !entry.test(eg) || (main.match(/\$peer\b/g) || []).length !== 7) bad.push('one egress entry, both selectors in one to-entry');
  if (/\.Values\.(rollout|podUpdate|podRelease)\.\w/.test(main + notes) || !main.includes('{{- $ro := .Values.rollout | default dict -}}') || !main.includes('{{- $pu := .Values.podUpdate | default dict -}}') || !main.includes('{{- $pr := .Values.podRelease | default dict -}}')) bad.push('every new key by the guard shape');
  const lit = [...dep.matchAll(/- name: (VIBESPACE_[A-Z0-9_]+)[^\n]*\n\s+value:/g)].map((m) => m[1]).filter((n) => /KEY|TOKEN|SECRET|PASSWORD|SEED|CRED/.test(n) && !PUBLIC_VALUE_NAMES.has(n));
  if (lit.length) bad.push('no credential as a literal env value');
  if (!main.includes('{{- $origin := "^https?://(?:(?:[a-z0-9_-]+\\\\.)*(?:[a-z_-][a-z0-9_-]*|[1-9][0-9]*[a-z_-][a-z0-9_-]*|0[a-wyz_-][a-z0-9_-]*|0[0-9]+[a-z_-][a-z0-9_-]*)\\\\.?|(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])(?:\\\\.(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])){3})(?::(?:6553[0-5]|655[0-2][0-9]|65[0-4][0-9][0-9]|6[0-4][0-9][0-9][0-9]|[1-5][0-9][0-9][0-9][0-9]|[1-9][0-9]{0,3}|0))?/?$" -}}') || !main.includes('{{- if and $prUrl (or (gt (len $prUrl) 200) (not (regexMatch $origin $prUrl)) (regexMatch "^http://[^/]*:80/?$" $prUrl) (regexMatch "^https://[^/]*:443/?$" $prUrl) (contains "xn--" $prUrl)) }}{{ fail')) bad.push('the address an origin, as strict as a pattern can be');
  if (!main.includes('{{- $peerV := $pr.peer | default dict -}}') || !main.includes('{{- if and $peerV (not (and $peerV.namespace (kindIs "map" $peerV.podLabels) $peerV.podLabels (regexMatch "^[1-9][0-9]{0,4}$" (toString $peerV.port)) (le (int64 $peerV.port) 65535))) }}{{ fail')) bad.push('the peer refused at render unless whole');
  if (!/\{\{- if and \$ro\.hold \.Release\.IsUpgrade \}\}\nNOTE: this release is HELD \(rollout\.hold, row B-079b\)[^\n]*Never\n`kubectl rollout restart` \(refused on a held Deployment\) nor `kubectl rollout status`/.test(notes) || !/\{\{- if and \$vol \$pr\.url \}\}\nNOTE: the release road's address is judged by the pod itself/.test(notes)) bad.push('the notes say the hold and that the pod judges the address');
  const declared = [...main.matchAll(/\{\{-?\s*(\$\w+)\s*:=/g)].map((m) => m[1]).filter((n) => n !== '$_');
  if (declared.some((n, i) => declared.indexOf(n) !== i)) bad.push('every variable of the template declared once');   // row 1926: the probes' second «$pr :=» shadowed the release road's for the rest of the template — the egress peer entry never rendered
  if (!/^kind: Deployment$/m.test(dep) || (dep.match(/^\s*replicas:.*$/gm) || []).join() !== '  replicas: 1' || !dep.includes('\n  strategy: { type: Recreate }   # single RWO PVC — never two pods at once\n')) bad.push('the default branch as today');
  return bad;
}

console.log('§1 the chart keeps every law');
{
  const L = lawsOf(MAIN);
  ok(L.length === 0, 'the templates keep every law of the release road (K3)', L);
  ok(/^rollout:\n(?:\s*#.*\n)*\s+hold: false\n/m.test(VALUES) && /^podUpdate:\n(?:\s*#.*\n)*\s+generation: ""\n/m.test(VALUES) && /^podRelease:\n(?:\s*#.*\n)*\s+url: ""\n\s+key: ""\n(?:\s*#.*\n)*\s+peer: \{\}\n/m.test(VALUES), 'values.yaml: every new key OFF — no hold, no generation, no road, no peer');
}

console.log('§1b the seed\'s form is the wire\'s — one truth');
{
  const WIRE = createRequire(import.meta.url)(path.join(ROOT, 'src/pod-release-wire.js'));
  const m = /regexMatch "([^"]+)" \$prKey/.exec(MAIN);
  ok(!!m && m[1] === WIRE.KEY_RE.source, `the chart's seed pattern IS the wire's KEY_RE (src/pod-release-wire.js): ${m && m[1]}`, { chart: m && m[1], wire: WIRE.KEY_RE.source });
  const red = anchored(MAIN, `regexMatch "${WIRE.KEY_RE.source}" $prKey`, 'regexMatch "^[A-Za-z0-9+/]{43}=$" $prKey', 'a looser seed pattern');
  const rm = /regexMatch "([^"]+)" \$prKey/.exec(red);
  ok(!!rm && rm[1] !== WIRE.KEY_RE.source, 'RED: a looser pattern in the chart reads as another truth (the law above bites)');
}

console.log('§1c the generation IS the target\'s id; the address IS the stage command\'s, and the pod judges it');
{
  const req = createRequire(import.meta.url);
  const MODEL = req(path.join(ROOT, 'src/pod-update-model.js')), PLAN = req(path.join(ROOT, 'src/fleet-stage-plan.js'));
  const g = /regexMatch "([^"]+)" \$gen/.exec(MAIN);
  ok(!!g && g[1] === MODEL.ID_RE.source, `the chart's generation pattern IS the model's ID_RE (src/pod-update-model.js; the wire's copy equal): ${g && g[1]}`, { chart: g && g[1], model: MODEL.ID_RE.source });
  const gr = /regexMatch "([^"]+)" \$gen/.exec(anchored(MAIN, `regexMatch "${MODEL.ID_RE.source}" $gen`, 'regexMatch "^[a-z0-9][a-z0-9.-]{0,39}$" $gen', 'the release pattern back'));
  ok(!!gr && gr[1] !== MODEL.ID_RE.source && new RegExp(gr[1]).test('2026-12-') && !MODEL.ID_RE.test('2026-12-'), 'RED: the released pattern takes «2026-12-», which the model reads as no id (the law above bites)');
  const o = /\{\{- \$origin := "((?:[^"\\]|\\.)*)" -\}\}/.exec(MAIN), chartRe = o ? JSON.parse('"' + o[1] + '"') : null;
  ok(chartRe === PLAN.ORIGIN_SRC && new RegExp(chartRe).source === PLAN.ORIGIN_RE.source, 'the chart\'s address pattern IS the stage command\'s ORIGIN_SRC (src/fleet-stage-plan.js), character for character', { chart: chartRe, plan: PLAN.ORIGIN_SRC });
  // THE POD's RULE, word for word (lane card-door-in-chat's unit K2 at 8d9ce2a4d, src/pod-update-model.js parseRoad, lines 202-207 —
  // not in this tree yet; with K2 the plan asks the model's own): the string as written equals its parsed origin (or that and «/»)
  const pod = (u) => { if (typeof u !== 'string' || u.length > 200) return false; let x; try { x = new URL(u); } catch { return false; } if ((x.protocol !== 'http:' && x.protocol !== 'https:') || x.username || x.password || x.search || x.hash || x.pathname !== '/') return false; return u === x.origin || u === x.origin + '/'; };
  const chart = (u) => PLAN.urlOk(u);   // the plan's check = the chart's: the pattern, the two default ports, xn--, 200
  const BOTH = ['http://releaser.rollout-system.svc:8080', 'http://releaser.rollout-system.svc:8080/', 'https://r.example', 'http://10.0.0.7:8080', 'http://255.255.255.255', 'http://a_b.svc', 'http://host.', 'http://h:0', 'https://h:80', 'http://h:65535', 'http://1password.svc', 'http://00x1.svc', 'http://0abc'];
  const NEITHER = ['http://releaser.rollout-system.svc:8080/v1/release', 'http://h/?x=1', 'http://h/#y', 'http://h:80', 'https://h:443', 'HTTP://h', 'http://Host', 'http://u@h', 'http://h:080', 'http://h:65536', 'http://010.1.1.1', 'http://1.2.3', 'http://0x7f.1', 'http://h:', 'ftp://h', 'http://h//', 'http://' + 'a'.repeat(200), ' http://h', 'http://h/ ', 'http://1.2.3.4.', 'http://[0:0::1]'];
  const wrong = [...BOTH.filter((u) => !(chart(u) && pod(u))).map((u) => `BOTH ${u}: chart ${chart(u)} pod ${pod(u)}`), ...NEITHER.filter((u) => chart(u) || pod(u)).map((u) => `NEITHER ${u}: chart ${chart(u)} pod ${pod(u)}`)];
  ok(wrong.length === 0, `MEASURED against the pod's own rule (this runtime's URL): ${BOTH.length} origins both take, ${NEITHER.length} forms both refuse — a path, a query, a fragment, a default port written out, an upper-case host, a user part, a leading zero, a port past 65535, a short or octal or hex address, a trailing dot on an address, an IPv6 the platform writes back otherwise`, wrong);
  const HERE = ['http://[fd00::7]:8080',   // a PRIVATE IPv6 literal (never a loopback one: §81 of test-architecture)
                 'http://xn--zz.svc', 'http://a.0x1f'];   // refused at render though the pod might take one: by name, never a dead road
  ok(HERE.every((u) => !chart(u)), 'an IPv6 literal, an internationalized name and a hex-looking last label are refused at render (the platform writes them back in its own form)', HERE.filter(chart));
  const deadRoads = [...BOTH, ...NEITHER, ...HERE, 'http://[::ffff:1.2.3.4]'].filter((u) => chart(u) && !pod(u));
  ok(deadRoads.length === 0, 'NO SILENT DEAD ROAD: every address the chart takes, the pod takes (a form only the chart refuses is refused by name, never the other way)', deadRoads);
  const loose = new RegExp('^https?://[^/@\\s]+(/[^\\s]*)?$');
  ok(loose.test(BOTH[0] + '/v1/release') && !pod(BOTH[0] + '/v1/release'), 'RED: the released pattern took the render sample with the wire\'s path — an address the pod reads as no road (the law above bites)');
}

console.log('§1d every variable of EVERY chart template is declared once (主开发 r7107)');
{
  const TPL = path.join(DIR, 'templates'), files = fs.readdirSync(TPL).sort();
  // a second «:=» of a name shadows the first for the rest of its template (row 1926: the probes' map shadowed the release road's)
  const dupsOf = (t) => { const d = [...t.matchAll(/\{\{-?\s*(\$\w+)\s*:=/g)].map((m) => m[1]).filter((n) => n !== '$_'); return [...new Set(d.filter((n, i) => d.indexOf(n) !== i))]; };
  const bad = files.map((f) => [f, dupsOf(fs.readFileSync(path.join(TPL, f), 'utf8'))]).filter(([, d]) => d.length);
  ok(files.length === 3 && bad.length === 0, `every variable of each of the chart's ${files.length} templates (${files.join(', ')}) is declared once («$_» aside)`, bad);
  ok(dupsOf(NOTES + '\n{{- $pr := dict }}\n').join() === '$pr' && dupsOf(NOTES).length === 0, 'RED: the same fault planted in ANOTHER template (the notes declaring $pr again) is caught — the law reads every file, not main.yaml alone');
}

console.log('§2 each law with its red');
{
  const M = (anchor, to, name) => anchored(MAIN, anchor, to, name);
  const MUT = [
    ['zero RBAC text and no ServiceAccount', M('      automountServiceAccountToken: false\n', '      automountServiceAccountToken: false\n      serviceAccountName: releaser\n', 'a service account')],
    ['the pod-level automount false kept', M('      automountServiceAccountToken: false\n', '      automountServiceAccountToken: true\n', 'automount on')],
    ['the road\'s key only in the override fleet key', M('            - name: VIBESPACE_POD_GENERATION', '            - name: VIBESPACE_POD_RELEASE_KEY\n              value: {{ $prKey | quote }}\n            - name: VIBESPACE_POD_GENERATION', 'the key as an env')],
    ['the hold on an upgrade only', M('  {{- if and $ro.hold .Release.IsUpgrade }}', '  {{- if $ro.hold }}', 'the hold on an install too')],
    ['the generation validated', M('{{- if and $gen (not (regexMatch "^[a-z0-9](?:[a-z0-9.-]{0,38}[a-z0-9])?$" $gen)) }}{{ fail', '{{- if and $gen false }}{{ fail', 'the check dropped')],
    ['the generation\'s three renders behind one guard', M('            - name: VIBESPACE_POD_GENERATION   #', '            - name: VIBESPACE_GENERATION   #', 'the env name changed')],
    ['the mark and the field under the volume form only', M('{{- if and $vol $gen }}{{- $_ := set $fleet "podStaged" $gen -}}{{- end -}}', '{{- if $gen }}{{- $_ := set $fleet "podStaged" $gen -}}{{- end -}}', 'the mark outside the volume form')],
    ['one egress entry, both selectors in one to-entry', M('          podSelector:\n            matchLabels: {{- toYaml $peer.podLabels | nindent 14 }}', '        - podSelector:\n            matchLabels: {{- toYaml $peer.podLabels | nindent 14 }}', 'two entries (an OR)')],
    ['every new key by the guard shape', M('{{- if and $ro.hold .Release.IsUpgrade }}', '{{- if and .Values.rollout.hold .Release.IsUpgrade }}', 'a bare read')],
    ['no credential as a literal env value', M('            - name: VIBESPACE_POD_GENERATION', '            - name: VIBESPACE_RELAY_TOKEN\n              value: {{ .Values.relayToken | quote }}\n            - name: VIBESPACE_POD_GENERATION', 'a token as a literal value')],
    ['the address an origin, as strict as a pattern can be', M('(not (regexMatch $origin $prUrl))', '(not (regexMatch "^https?://[^/@\\\\s]+(/[^\\\\s]*)?$" $prUrl))', 'the released pattern back')],
    ['the peer refused at render unless whole', M('{{- if and $peerV (not (and $peerV.namespace', '{{- if and false (not (and $peerV.namespace', 'the peer check dropped')],
    ['the generation\'s three renders behind one guard', M('            {{- if $gen }}\n            - name: VIBESPACE_POD_GENERATION', '            {{- if true }}\n            - name: VIBESPACE_POD_GENERATION', 'the env out of its guard')],
    ['the workload stands', M('kind: Deployment\n', 'kind: StatefulSet\n', 'the workload changed')],
    ['every variable of the template declared once', M('          {{- $probeSet := dict }}', '          {{- $pr := dict }}', 'the road\'s variable declared again')],
    ['the default branch as today', M('  strategy: { type: Recreate }   # single RWO PVC — never two pods at once\n', '  strategy: { type: RollingUpdate }\n', 'the strategy changed')],
  ];
  for (const [law, text] of MUT) { const L = lawsOf(text); ok(L.includes(law), `RED: «${law}» — a mutant of the template breaks it`, L); }
  const notesRed = anchored(NOTES, 'NOTE: presets.volume=false — this release has no override file', 'NOTE: presets.volume=false', 'the notes sentence cut');
  ok(lawsOf(MAIN, notesRed).includes('the mark and the field under the volume form only'), 'RED: «the notes say a release without the override file stays on the by-hand road» — a mutant of the notes breaks it');
  const holdRed = anchored(NOTES, 'Never\n`kubectl rollout restart`', 'Mind\n`kubectl rollout restart`', 'the hold sentence cut');
  ok(lawsOf(MAIN, holdRed).includes('the notes say the hold and that the pod judges the address'), 'RED: «the notes say the hold» — a notes mutant without its «Never» breaks it');
  const rbacRed = OTHERS + '\n---\napiVersion: rbac.authorization.k8s.io/v1\nkind: Role\n';
  ok(lawsOf(MAIN, NOTES, rbacRed).includes('zero RBAC text and no ServiceAccount'), 'RED: a Role in another template of the chart breaks «zero RBAC text»');
}

console.log('§ the entry policy\'s written steps (row B-7f0b): deploy/README.md against the template');
{
  const PAGE = fs.readFileSync(path.join(ROOT, 'deploy/README.md'), 'utf8');
  /** → what the page's section lacks: its steps in order, each key the template reads, what is cut beside the app port, the default */
  const stepsOf = (page, main = MAIN, values = VALUES) => {
    const a = page.indexOf('\n## The entry policy'), b = a < 0 ? -1 : page.indexOf('\n## ', a + 5), sec = a < 0 ? '' : page.slice(a, b < 0 ? undefined : b), bad = [];
    const keys = [...new Set([...main.matchAll(/\$ing\.([A-Za-z]+)/g)].map((m) => m[1]))];
    if (keys.length !== 4) bad.push(`the template reads ${keys.length} keys, not the four (${keys.join(', ')})`);
    for (const k of keys) if (!sec.includes(`networkPolicy.ingress.${k}`) && !sec.includes(`\`${k}\``)) bad.push(`the key ${k} is not named`);   // as a key: «enabled» alone is metrics.enabled too
    const at = ['**Before: the neighbour check.**', '**Read the server dry run**', '**The switch**', '**After: the same neighbour check.**', '**What must still work**', '**The way back**'].map((s) => sec.indexOf(s));
    if (at.some((x, i) => x < 0 || (i > 0 && x <= at[i - 1]))) bad.push(`the steps are not in their order (${at.join(', ')})`);
    const step = (i) => sec.slice(at[i], at[i + 1]);
    if (!step(0).includes('curl -sS -m 5 -o /dev/null -w \'%{http_code}\\n\' http://<pod address>:3456/login')) bad.push('the check before the switch has no command');
    // the second check asks the LIVE pod: an upgrade may have rebuilt it, and a dead address prints the very 000 the check waits for
    if (!/get pods -o wide/.test(step(3)) || !/wait until the pod is Ready/.test(step(3)) || !/While that page answers/.test(step(3)) || !/`curl` of step 1/.test(step(3)) || !step(3).includes('`000`')) bad.push('the check after the switch may ask a dead address');
    if (!sec.includes('**Any other port of the pod**')) bad.push('it does not say that every other port of the pod is cut');
    if (!/\n {2}ingress:\n {4}enabled: false\n/.test(values) || !sec.includes('`networkPolicy.ingress.enabled` (default `false`)')) bad.push('the default is not off in both');
    return bad;
  };
  const now = stepsOf(PAGE);
  ok(now.length === 0, 'the steps: the neighbour check with its command, the dry run, the switch, the SAME check again at the live pod\'s address while its page answers, what must still work, the way back; every key the template reads is named; every other port said cut; off by default', now);
  const swap = PAGE.split('**Before: the neighbour check.**').join('\u0000').split('**After: the same neighbour check.**').join('**Before: the neighbour check.**').split('\u0000').join('**After: the same neighbour check.**');
  const reds = [
    ['the steps are not in their order', stepsOf(swap), 'the check before the switch and the one after it swapped'],
    ['the key extraCidrs is not named', stepsOf(PAGE.split('extraCidrs').join('extraCidr')), 'a key misspelled'],
    ['the key enabled is not named', stepsOf(PAGE.split('networkPolicy.ingress.enabled').join('networkPolicy.ingress.on')), 'the switch itself unnamed while `metrics.enabled` stands beside it'],
    ['the key extraPods is not named', stepsOf(PAGE, anchored(MAIN, '{{- range $ing.extraCidrs }}', '{{- range $ing.extraPods }}{{- end }}{{- range $ing.extraCidrs }}', 'a fifth key')), 'a key the template gained and the page does not name'],
    ['the check after the switch may ask a dead address', stepsOf(anchored(PAGE, 'Read it again (`kubectl -n <namespace> get pods -o wide`), wait until the pod is Ready,\n   and open the owner\'s page. ', '', 'the address not read again')), 'the second check at the address read before the upgrade'],
    ['it does not say that every other port of the pod is cut', stepsOf(anchored(PAGE, '- **Any other port of the pod**, for one', '- For one', 'the other ports unsaid')), 'the closed ports left out'],
    ['the default is not off in both', stepsOf(PAGE, MAIN, anchored(VALUES, '\n  ingress:\n    enabled: false\n', '\n  ingress:\n    enabled: true\n', 'on by default')), 'the policy on by default'],
  ];
  for (const [want, got, what] of reds) ok(got.some((x) => x.startsWith(want)), `RED: ${what} — «${want}»`, got);
}
report();
