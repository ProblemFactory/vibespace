#!/usr/bin/env node
// ROW B-079b K3 (lane bl-jobs; 主开发 r6838 / r6844): THE RELEASE ROAD's CHART — the every-gate half (the render suite,
// scripts/test-helm-render.mjs §K, is the integrator's box row with helm). PURE TEXT over deploy/helm/vibespace-user: each law a
// function of the templates' text, with its RED — an anchored mutant of the text judged by the same law. The laws (memo-3, K3):
//   ZERO RBAC text and no ServiceAccount in the pod chart; the pod-level automount false kept; the road's key read ONCE and rendered
//   only inside this release's override fleet key (never an env, never the Deployment, never the notes); the hold only on an
//   UPGRADE; the generation validated and its three renders behind one guard; the staged mark and the road's field under the
//   volume form only (and the notes' sentence for the other); ONE egress entry with both selectors in one to-entry; every new key
//   by the guard shape; no credential as a literal env value; the default branch's lines as today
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
  if (!main.includes('{{- if and $gen (not (regexMatch "^[a-z0-9][a-z0-9.-]{0,39}$" $gen)) }}{{ fail')) bad.push('the generation validated');
  if (!/VIBESPACE_POD_GENERATION[^\n]*\n\s+value: \{\{ \$gen \| quote \}\}/.test(dep) || !/vibespace-built-for: \{\{ \$gen \| quote \}\}/.test(dep) || (main.match(/\$gen\b/g) || []).length !== 10) bad.push('the generation\'s three renders behind one guard');
  if (!main.includes('{{- if and $vol $gen }}{{- $_ := set $fleet "podStaged" $gen -}}{{- end -}}') || !/set \$fleet "podRelease"/.test(main) || /\{\{- if \$gen \}\}\{\{- \$_ := set \$fleet/.test(main) || !/\{\{- if and \(not \$vol\) \(or \$pu\.generation \$pr\.url\) \}\}\nNOTE: presets\.volume=false — this release has no override file, so its pod cannot ask the release service and stays on the\nby-hand road/.test(notes)) bad.push('the mark and the field under the volume form only');
  const entry = /\{\{- if and \$peer\.namespace \$peer\.port \$peer\.podLabels \}\}\n {4}- to:[^\n]*\n {8}- namespaceSelector:\n {12}matchLabels: \{ kubernetes\.io\/metadata\.name: \{\{ \$peer\.namespace \| quote \}\} \}\n {10}podSelector:\n {12}matchLabels: \{\{- toYaml \$peer\.podLabels \| nindent 14 \}\}\n {6}ports:\n {8}- \{ protocol: TCP, port: \{\{ \$peer\.port \}\} \}\n {4}\{\{- end \}\}/;
  if (!eg || !entry.test(eg) || (main.match(/\$peer\b/g) || []).length !== 7) bad.push('one egress entry, both selectors in one to-entry');
  if (/\.Values\.(rollout|podUpdate|podRelease)\.\w/.test(main + notes) || !main.includes('{{- $ro := .Values.rollout | default dict -}}') || !main.includes('{{- $pu := .Values.podUpdate | default dict -}}') || !main.includes('{{- $pr := .Values.podRelease | default dict -}}')) bad.push('every new key by the guard shape');
  const lit = [...dep.matchAll(/- name: (VIBESPACE_[A-Z0-9_]+)[^\n]*\n\s+value:/g)].map((m) => m[1]).filter((n) => /KEY|TOKEN|SECRET|PASSWORD|SEED|CRED/.test(n) && !PUBLIC_VALUE_NAMES.has(n));
  if (lit.length) bad.push('no credential as a literal env value');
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

console.log('§2 each law with its red');
{
  const M = (anchor, to, name) => anchored(MAIN, anchor, to, name);
  const MUT = [
    ['zero RBAC text and no ServiceAccount', M('      automountServiceAccountToken: false\n', '      automountServiceAccountToken: false\n      serviceAccountName: releaser\n', 'a service account')],
    ['the pod-level automount false kept', M('      automountServiceAccountToken: false\n', '      automountServiceAccountToken: true\n', 'automount on')],
    ['the road\'s key only in the override fleet key', M('            - name: VIBESPACE_POD_GENERATION', '            - name: VIBESPACE_POD_RELEASE_KEY\n              value: {{ $prKey | quote }}\n            - name: VIBESPACE_POD_GENERATION', 'the key as an env')],
    ['the hold on an upgrade only', M('  {{- if and $ro.hold .Release.IsUpgrade }}', '  {{- if $ro.hold }}', 'the hold on an install too')],
    ['the generation validated', M('{{- if and $gen (not (regexMatch "^[a-z0-9][a-z0-9.-]{0,39}$" $gen)) }}{{ fail', '{{- if and $gen false }}{{ fail', 'the check dropped')],
    ['the generation\'s three renders behind one guard', M('            - name: VIBESPACE_POD_GENERATION   #', '            - name: VIBESPACE_GENERATION   #', 'the env name changed')],
    ['the mark and the field under the volume form only', M('{{- if and $vol $gen }}{{- $_ := set $fleet "podStaged" $gen -}}{{- end -}}', '{{- if $gen }}{{- $_ := set $fleet "podStaged" $gen -}}{{- end -}}', 'the mark outside the volume form')],
    ['one egress entry, both selectors in one to-entry', M('          podSelector:\n            matchLabels: {{- toYaml $peer.podLabels | nindent 14 }}', '        - podSelector:\n            matchLabels: {{- toYaml $peer.podLabels | nindent 14 }}', 'two entries (an OR)')],
    ['every new key by the guard shape', M('{{- if and $ro.hold .Release.IsUpgrade }}', '{{- if and .Values.rollout.hold .Release.IsUpgrade }}', 'a bare read')],
    ['no credential as a literal env value', M('            - name: VIBESPACE_POD_GENERATION', '            - name: VIBESPACE_RELAY_TOKEN\n              value: {{ .Values.relayToken | quote }}\n            - name: VIBESPACE_POD_GENERATION', 'a token as a literal value')],
    ['the default branch as today', M('  strategy: { type: Recreate }   # single RWO PVC — never two pods at once\n', '  strategy: { type: RollingUpdate }\n', 'the strategy changed')],
  ];
  for (const [law, text] of MUT) { const L = lawsOf(text); ok(L.includes(law), `RED: «${law}» — a mutant of the template breaks it`, L); }
  const notesRed = anchored(NOTES, 'NOTE: presets.volume=false — this release has no override file', 'NOTE: presets.volume=false', 'the notes sentence cut');
  ok(lawsOf(MAIN, notesRed).includes('the mark and the field under the volume form only'), 'RED: «the notes say a release without the override file stays on the by-hand road» — a mutant of the notes breaks it');
  const rbacRed = OTHERS + '\n---\napiVersion: rbac.authorization.k8s.io/v1\nkind: Role\n';
  ok(lawsOf(MAIN, NOTES, rbacRed).includes('zero RBAC text and no ServiceAccount'), 'RED: a Role in another template of the chart breaks «zero RBAC text»');
}
report();
