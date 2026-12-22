'use strict';
// ROW B-079b K7 — THE OWNER's ACCEPTANCE KIT (lane bl-jobs; 主开发 r7760 (2), r7771; the design memo of round 3, «ownerOneTimeSteps» 6,
// «factsStillToConfirm», «ownerMustReadOnTheCluster»): its judgments, PURE (no file, no socket, no clock, no child process; a row of
// test-architecture's PURE set). deploy/fleet-release/accept.mjs runs ONE command a step against the owner's TEST namespace, with the
// owner's own rights, and hands the answers here; every row comes back «as expected» (or «as the tree says») or what differed, WORD
// FOR WORD — bounded, printable, a token never among them. No lane, gate or suite runs the kit against a cluster: scripts/test-fleet-stage
// §11 runs it whole against the stand-in programs, and its report's ATTENTION section is what the owner's minutes are measured by.
const O = require('./fleet-open-plan.js');
const S = require('./fleet-stage-plan.js');
const MODEL = require('./pod-update-model.js');
const M = require('./fleet-manifest.js');

/** the chart's mount of the presets in the pod (`presets.mountPath`, its default) — pinned to the chart by test-fleet-open-plan §8 */
const PRESETS_MOUNT = '/etc/vibespace/presets';

const KIT_VERSION = 'k7-1';
/** the steps, in the owner's order: one command each */
const STEPS = Object.freeze(['read', 'stage', 'open', 'proofs', 'token-proofs', 'watch', 'close', 'report']);
const AS_EXPECTED = 'as expected', AS_TREE = 'as the tree says', DIFFERS = 'differs';
// 主开发 r8642 (1), A SKIP IS NOT A PASS: the verdicts that PASS. Every other one («not given», «not seen», «not answered», «not read»,
// «differs») is named in the summary, and its step ends non-zero
const READ_BY_PROOFS = 'read by the open\'s proofs', NOT_READ = 'not read';
const PASSING = Object.freeze([AS_EXPECTED, AS_TREE, 'equal', 'measured', READ_BY_PROOFS]);
const passed = (verdict) => PASSING.includes(verdict) || /^informing \(/.test(String(verdict || ''));
const WORDS_MAX = 400;
const CONTROL_RE = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g;
const TOKEN_RE = /eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}/g;   // a signed token's shape: never in a word kept
/** what a server or a tool answered → ONE printable line, bounded; a token's shape is replaced, never kept; a table's pipe is cut */
const wordsOf = (t, max = WORDS_MAX) => String(t == null ? '' : t).replace(TOKEN_RE, '«a token»').replace(CONTROL_RE, ' ').replace(/\|/g, '/').replace(/\s+/g, ' ').trim().slice(0, max);
const row = (name, verdict, words, extra = {}) => ({ name, verdict, words: wordsOf(words), ...extra });

// ── STEP read: THE READ-FIRST LIST (O.KIT_READS_FIRST), read-only, before any write ─────────────────────────────────────────────────
const CANI_HEADER = Object.freeze(['Resources', 'Non-Resource URLs', 'Resource Names', 'Verbs']);
/** a can-i table's header cut into its columns (two spaces or more apart) */
const headerOf = (text) => String(text || '').split('\n')[0].trim().split(/\s{2,}/);
/** the read argv the kit asks first — ONE fixed array each, read-only (a dry run sends nothing that stays) */
function readFirstArgv({ ns, serviceNs, held }) {
  if (![ns, serviceNs].every((n) => /^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(String(n))) || !/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(held))) throw new Error('a read needs the namespaces and one test Deployment by name');
  const as = `--as=${O.identityOf(serviceNs)}`;
  return {
    namespace: ['get', 'namespace', ns, '-o', 'name'],
    rule: ['patch', 'deployment', held, '-n', ns, '--type', 'json', '-p', JSON.stringify(S.releasePatch('k7-read-first')), '--dry-run=server', as, '-o', 'name'],
    canI: ['auth', 'can-i', '--list', as, '-n', ns],
    absent: ['get', 'configmap', O.RECORD_MAP, '-n', serviceNs, '-o', 'name'],
    presets: ['get', 'secret', O.PRESETS_NAME, '-n', ns, '-o', 'json'],
    changed: ['replace', '--dry-run=server', '-f', '-', '-o', 'name'],
    helmHelp: ['list', '--help'],
    logsHelp: ['logs', '--help'],
  };
}
/** the presets Secret with an OLDER resourceVersion (one less, or 1) — handed to a SERVER DRY RUN replace: the conflict's words are
 *  read, nothing is written → object | null */
function staleCopy(secret) {
  const m = secret && secret.metadata;
  if (!secret || secret.kind !== 'Secret' || !m || typeof m.resourceVersion !== 'string' || !/^[0-9]{1,20}$/.test(m.resourceVersion)) return null;
  const rv = BigInt(m.resourceVersion), stale = rv > 1n ? String(rv - 1n) : String(rv + 1n);
  const meta = { name: m.name, namespace: m.namespace, resourceVersion: stale };
  return { apiVersion: 'v1', kind: 'Secret', metadata: meta, ...(secret.type ? { type: secret.type } : {}), data: {} };   // r8642 (a should): no value of the Secret rides the probe — the stale resourceVersion alone draws the conflict
}
/** 主开发 r8642 (4), THE TEST NAMESPACE IS ONE: the kit runs only where there are EXACTLY its two test workspaces (both with the override
 *  file), and never in the chart's own namespace for people's workspaces — a mistyped --namespace must never stage and open every real
 *  workspace in it → the reason in words, or null */
function notTestWhy(releases, ns) {
  const all = releases || [], withFile = all.filter((f) => f && f.overrideFile === true);
  if (ns === O.USERS_NS) return `${ns}: the chart's own namespace for people's workspaces — the kit runs only in a TEST namespace`;
  if (all.length > 2) return `${ns}: ${all.length} release(s) — the kit runs only where there are exactly its TWO test workspaces`;
  if (all.length < 2 || withFile.length !== 2) return `${ns}: ${all.length} release(s), ${withFile.length} with the override file — the test needs TWO (one proves, one waits for the press)`;
  return null;
}
/** the test pair, in name order: the first proves, the second waits for the press → { prover, held } | { why } */
function pairOf(releases, ns) {
  const why = notTestWhy(releases, ns);
  if (why) return { why };
  const two = releases.filter((f) => f.overrideFile === true).sort((a, b) => (a.release < b.release ? -1 : 1));
  if (!two.every((f) => typeof f.who === 'string')) return { why: `${ns}: a test workspace whose user was not read` };
  return { prover: two[0], held: two[1] };
}
/** the read-first rows, in KIT_READS_FIRST's order, from the answers ({ ok, stdout, stderr } each; a missing one = not read) and the
 *  facts the kit read → [{ name, assumed, verdict, words, stop? }] — `stop` names a row the kit cannot go past */
function readFirstRows(a, { ns, serviceNs, releases = [], listFlags = [] }) {
  const ans = (k) => a[k] || null, err = (r) => (r ? r.stderr || r.stdout || '' : 'not read');
  const out = [];
  for (const k of O.KIT_READS_FIRST) {
    const base = { assumed: k.assumed, when: k.when };
    if (k.name === 'the users\' namespace') {
      const r = ans('namespace'), withFile = releases.filter((f) => f.overrideFile === true), why = notTestWhy(releases, ns), users = ns === O.USERS_NS;   // 主开发 r8642 (4)
      const ok = r && r.ok && !why;
      out.push({ ...row(k.name, ok ? AS_TREE : DIFFERS, ok ? `${ns}: ${releases.length} release(s), ${withFile.length} with the override file` : users ? why : !r || !r.ok ? `${ns}: ${err(r)}` : why), ...base, ...(ok ? {} : { stop: 'the test namespace and its two test workspaces' }) });
    } else if (k.name === 'the access rule\'s refusal') {
      const r = ans('rule'), kind = r ? O.answerOf(r, serviceNs) : 'not read';
      out.push({ ...row(k.name, kind === 'rule' ? AS_TREE : DIFFERS, err(r)), ...base, ...(kind === 'impersonation' ? { stop: 'your rights may not act as the service' } : {}) });
    } else if (k.name === 'the impersonation refusal') {
      const r = ans('canI'), imp = r && !r.ok && /cannot impersonate/i.test(err(r));
      out.push({ ...row(k.name, r && (r.ok || imp) ? AS_TREE : DIFFERS, r && r.ok ? 'answered: your rights may act as the service' : err(r)), ...base, ...(imp ? { stop: 'your rights may not act as the service: no proof can be asked' } : {}) });
    } else if (k.name === 'the can-i table') {
      const r = ans('canI'), head = r && r.ok ? headerOf(r.stdout) : [], extra = r && r.ok ? O.oneRuleOf(r.stdout, []).extra : [];
      const ok = r && r.ok && JSON.stringify(head) === JSON.stringify(CANI_HEADER) && extra.length === 0;
      out.push({ ...row(k.name, ok ? AS_TREE : DIFFERS, !r || !r.ok ? err(r) : JSON.stringify(head) !== JSON.stringify(CANI_HEADER) ? `its header: ${head.join(' · ')}` : extra.length ? `SURPLUS beyond the platform's defaults: ${extra.join('; ')}` : 'the platform\'s default rows only'), ...base, ...(extra.length ? { stop: 'a right beyond the platform\'s defaults: settle it first' } : {}) });
    } else if (k.name === 'an absent object') {
      const r = ans('absent'), ok = r && !r.ok && /not ?found/i.test(err(r));
      out.push({ ...row(k.name, ok ? AS_TREE : DIFFERS, r && r.ok ? `the record stands (${wordsOf(r.stdout, 80)}): an open stands, or a close left it — run close.mjs first` : err(r)), ...base, ...(r && r.ok ? { stop: 'a record stands' } : {}) });
    } else if (k.name === 'a changed object') {
      const r = ans('changed'), ok = r && !r.ok && /conflict|has been modified/i.test(err(r));
      out.push({ ...row(k.name, ok ? AS_TREE : DIFFERS, r ? (r.ok ? 'the dry run was ADMITTED with an older resourceVersion' : err(r)) : 'not read (the presets Secret was not read)'), ...base });
    } else if (k.name === 'the release tool\'s list') {
      const r = ans('helmHelp'), text = r && r.ok ? r.stdout : '', missing = [...listFlags, '--max', '--offset', '--output'].filter((f) => !text.includes(f));
      out.push({ ...row(k.name, r && r.ok && !missing.length ? AS_TREE : DIFFERS, !r || !r.ok ? err(r) : missing.length ? `its help names no ${missing.join(', ')}` : 'its help names every flag the list asks'), ...base });
    } else if (k.name === 'the log read') {
      const r = ans('logsHelp'), text = r && r.ok ? r.stdout : '', missing = ['--tail', '--limit-bytes', '--container'].filter((f) => !text.includes(f));
      out.push({ ...row(k.name, r && r.ok && !missing.length ? AS_TREE : DIFFERS, !r || !r.ok ? err(r) : missing.length ? `its help names no ${missing.join(', ')}` : 'its help names --tail, --limit-bytes and --container'), ...base });
    } else {
      out.push({ ...row(k.name, 'read by the open\'s proofs', 'the access rule must stand for it: the open\'s proofs read it, and the kit\'s «proofs» step keeps its words'), ...base });
    }
  }
  return out;
}

/** WHO ELSE HOLDS THE RIGHTS (主开发 r15049; O.holdersOf's answer) → the read's row: it INFORMS, never a STOP — who ought to hold them is a
 *  person's judgment. COUNTS AND KINDS ONLY: the report is handed back, the names stay on the owner's terminal. A list not read is
 *  «not read» by its name, which does not pass: the true number is not known */
function holdersRow(h) {
  const not = O.holdersUnread(h);
  return { ...row('who else holds the rights the road rests on', not ? NOT_READ : `informing (${h.holders.length} holder(s))`, ''),
    words: wordsOf(not ? `${h.unread.length} list(s) not read, at least ${h.holders.length} holder(s): ${not}` : O.holdersCount(h), HOLDERS_WORDS_MAX), max: HOLDERS_WORDS_MAX };
}
const HOLDERS_WORDS_MAX = 1000;   // eight lists by their names, each with a namespace of 63 characters and its closed word, fit whole
/** A WRAPPED PLAN's OWN REFUSALS, for the report: the lines the plan writes at its left edge (none, or its two spaces). A holder stands
 *  deeper in, so no name of one goes into the report, whatever words it is made of */
const refusalsOf = (text) => String(text || '').split('\n').filter((l) => /^(?: {2})?REFUSED |^NOTHING /.test(l)).map((l) => l.trim()).join(' · ');

// ── 主开发 r8664: THE FENCE IN THE TEST NAMESPACE — a SECOND binding of the same policy, the test namespace's alone ─────────────────
/** the label the cluster sets on every namespace itself, its own name — nobody can take it off (a label somebody PUTS ON a namespace
 *  can be removed, and the fence with it) */
const NAME_LABEL = 'kubernetes.io/metadata.name';
/** the test binding's object name, derived from the test namespace's name (the people's binding is never touched) */
const testBindingName = O.testBindingName;
/** the people's binding of the tree's admission.yaml (its JSON form), rendered for the test namespace: the same policy and actions,
 *  selected by the namespace's OWN NAME label → object | null (no binding of the policy in the tree) */
function testBindingOf(admission, ns) {
  const items = admission && (Array.isArray(admission.items) ? admission.items : [admission]);
  const b = (items || []).find((x) => x && x.kind === 'ValidatingAdmissionPolicyBinding' && x.spec && x.spec.policyName === O.POLICY);
  if (!b) return null;
  return { apiVersion: b.apiVersion, kind: b.kind, metadata: { name: testBindingName(ns) }, spec: { ...b.spec, matchResources: { namespaceSelector: { matchLabels: { [NAME_LABEL]: ns } } } } };
}
/** what a binding DOES — THE WHOLE of it (主开发 r8680 (1)): its policy, its parameter reference, its actions, and everything it matches
 *  (namespace and object selectors, resource rules and exclusions, the match policy, any other key), each field's API default filled on
 *  both sides (matchPolicy Equivalent; an absent selector or rule list empty), keys in one order — a binding that does LESS, or more,
 *  is never equal */
const canon = (x) => (Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x);
const selectorOf = (x) => ({ matchLabels: (x && x.matchLabels) || {}, matchExpressions: (x && x.matchExpressions) || [], ...Object.fromEntries(Object.entries(x || {}).filter(([k]) => k !== 'matchLabels' && k !== 'matchExpressions')) });
function bindingSpecOf(b) {
  const sp = (b && b.spec) || {}, mr = sp.matchResources || {};
  const known = ['namespaceSelector', 'objectSelector', 'resourceRules', 'excludeResourceRules', 'matchPolicy'];
  return JSON.stringify(canon({
    ...Object.fromEntries(Object.entries(sp).filter(([k]) => !['policyName', 'paramRef', 'validationActions', 'matchResources'].includes(k))),
    policyName: sp.policyName || null, paramRef: sp.paramRef || null, validationActions: [...(sp.validationActions || [])].sort(),
    matchResources: { ...Object.fromEntries(Object.entries(mr).filter(([k]) => !known.includes(k))), namespaceSelector: selectorOf(mr.namespaceSelector), objectSelector: selectorOf(mr.objectSelector), resourceRules: mr.resourceRules || [], excludeResourceRules: mr.excludeResourceRules || [], matchPolicy: mr.matchPolicy || 'Equivalent' },
  }));
}
/** THE READ's row for the test binding (a get -o json answer): absent — not bound yet, the stage binds it (expected, no STOP); present and
 *  equal to what the tree renders — as the tree says; present with other content — a STOP */
function testBindingRow(answer, rendered, ns) {
  const name = 'the fence\'s binding in the test namespace', err = answer ? answer.stderr || answer.stdout || '' : 'not read';
  if (!rendered) return row(name, DIFFERS, 'the tree\'s admission.yaml holds no binding of the policy: nothing to render');
  if (!answer || !answer.ok) return /not ?found/i.test(err) ? row(name, AS_EXPECTED, `not bound yet: the stage binds it (${testBindingName(ns)}, selected by the namespace's own name label)`) : row(name, DIFFERS, err);
  let live = null; try { live = JSON.parse(answer.stdout); } catch { live = null; }
  return live && bindingSpecOf(live) === bindingSpecOf(rendered) ? row(name, AS_TREE, `${testBindingName(ns)} stands as the tree renders it`) : { ...row(name, DIFFERS, `${testBindingName(ns)} stands with other content: ${bindingSpecOf(live)}`), stop: 'the test namespace\'s fence binding stands with other content' };
}
const testBindingArgv = (ns) => ({ get: ['get', 'validatingadmissionpolicybinding', testBindingName(ns), '-o', 'json'], apply: ['apply', '-f', '-', '-o', 'name'], del: ['delete', 'validatingadmissionpolicybinding', testBindingName(ns), '--ignore-not-found'] });
// ── 主开发 r15122: THE TEST NAMESPACE's WAY TO THE SERVICE — a SECOND ingress rule, the test namespace's alone ─────────────────────────
// The tree's network rules (networkpolicy.yaml) let the pods of ONE namespace call the service: the people's, where the kit never runs. A
// cluster that enforces them would answer the kit's one press with nothing. So the stage adds a rule of its own, in its printed plan, and
// the close removes it. The people's rule and its file are never written.
const NETPOL = 'networkpolicies.networking.k8s.io';   // the full name: another network plug-in may own a kind of the same short name
/** THE RUN's MARK: made once a report, written into the report BEFORE the rule is made (an answer that never came leaves it said), and on
 *  the rule itself. An object of that name without THIS report's mark is not this run's: never used, never removed */
const RUN_KEY = 'vibespace-acceptance-run', RUN_ID_RE = /^[0-9a-f]{16}$/, OBJECT_RE = /^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/;
const RUN_RE = /^<!-- run (\{[^\n]{2,700}\}) -->$/gm;
const runLine = ({ run, rule, at }) => `<!-- run ${JSON.stringify({ run, rule, at })} -->`;
/** a report's text → { run, rule, at } (its last mark of the kit's own form) | null */
function runIn(text) {
  let last = null;
  for (const m of String(text || '').matchAll(RUN_RE)) { try { const x = JSON.parse(m[1]); if (RUN_ID_RE.test(x.run) && OBJECT_RE.test(x.rule) && OBJECT_RE.test(x.at)) last = { run: x.run, rule: x.rule, at: x.at }; } catch { /* not the kit's */ } }
  return last;
}
/** the tree's rules → the ONE rule that opens the service, or null: it selects pods by a label, and has one entry from one namespace with
 *  one pod label, to ports each named or numbered. Anything wider is not copied */
function treeRuleOf(doc) {
  const items = (doc ? (Array.isArray(doc.items) ? doc.items : [doc]) : []).filter((x) => x && x.kind === 'NetworkPolicy' && x.metadata && x.spec);
  const opens = items.filter((x) => Array.isArray(x.spec.ingress) && x.spec.ingress.length), p = opens.length === 1 ? opens[0] : null;
  const entry = p && p.spec.ingress.length === 1 ? p.spec.ingress[0] : {}, from = Array.isArray(entry.from) && entry.from.length === 1 ? entry.from[0] : {};
  const has = (x) => !!x && Object.keys(x.matchLabels || {}).length > 0;
  const portsWhole = Array.isArray(entry.ports) && entry.ports.length > 0 && entry.ports.every((x) => x && x.port !== undefined && x.port !== null && x.endPort === undefined);
  return has(from.namespaceSelector) && has(from.podSelector) && p && has(p.spec.podSelector) && portsWhole ? p : null;
}
/** does a standing rule turn calls to the service's pods away when no other rule lets them in → true | false | null (it selects pods by
 *  what the tree does not tell). Judged by what it SAYS, never by its name: the owner's own deny may carry any, and one named
 *  «default-deny» may be about other pods, or about calls going out alone */
function isolates(rule, labels) {
  const sp = (rule && rule.spec) || {}, sel = sp.podSelector || {}, want = Object.entries(sel.matchLabels || {});
  if (Array.isArray(sp.policyTypes) && sp.policyTypes.length && !sp.policyTypes.includes('Ingress')) return false;
  if (want.some(([k, v]) => labels[k] !== undefined && labels[k] !== v)) return false;
  return (sel.matchExpressions || []).length || want.some(([k]) => labels[k] === undefined) ? null : true;
}
/** the rule for the test namespace: the people's rule with ONE thing changed, the namespace (by its OWN name label) → object | null */
function testRuleOf(doc, { ns, serviceNs, run }) {
  const p = treeRuleOf(doc);
  if (!p) return null;
  const { from: [from], ports } = p.spec.ingress[0], named = { [NAME_LABEL]: ns };
  return { apiVersion: p.apiVersion, kind: p.kind, metadata: { name: `${p.metadata.name}-${ns}`, namespace: serviceNs, annotations: { [RUN_KEY]: run } },
    spec: { podSelector: p.spec.podSelector, policyTypes: ['Ingress'], ingress: [{ from: [{ namespaceSelector: { matchLabels: named }, podSelector: from.podSelector }], ports }] } };
}
/** WHAT STANDS NOW, from one list of the service's namespace → { state, closed, unjudged, name, at, ns, marked, want, ports, byKit?, why? }. The
 *  states: «no rule» (calls may be turned away and the tree holds no rule to copy) · «not read» · «absent» · «mine» (this report's mark, the
 *  content as rendered) · «changed» (this report's mark, other content) · «not mine». `closed`: some rule there turns calls to the
 *  service away; `unjudged`: how many select pods by labels the tree does not tell. `want`: the rule as rendered NOW — what the plan
 *  shows is what the write makes (markedRule) */
function ruleStateOf(answer, doc, { ns, serviceNs, mark = null }) {
  const at = mark ? mark.at : serviceNs, want = testRuleOf(doc, { ns, serviceNs: at, run: mark ? mark.run : '' });
  const name = mark ? mark.rule : want ? want.metadata.name : null, base = { name, at, ns, marked: !!mark, want, unjudged: 0, ports: want ? want.spec.ingress[0].ports.map((x) => `${x.protocol || 'TCP'} ${x.port}`).join(', ') : '' };
  let list = null; try { list = answer && answer.ok ? JSON.parse(answer.stdout) : null; } catch { list = null; }
  if (!list || !Array.isArray(list.items) || (list.metadata && list.metadata.continue)) return { ...base, state: 'not read', closed: null, why: wordsOf(answer && !answer.ok ? answer.stderr || answer.stdout || answer.words || 'no answer' : answer ? 'the answer is no whole list' : 'not asked', 200) };
  const nameOf = (x) => (x && x.metadata && x.metadata.name) || null, live = name ? list.items.find((x) => nameOf(x) === name) : null;
  const said = list.items.filter((x) => x !== live).map((x) => isolates(x, want ? want.spec.podSelector.matchLabels : {})), closed = said.includes(true), unjudged = said.filter((x) => x === null).length;
  if (!live && !want && (closed || unjudged)) return { ...base, state: 'no rule', closed, unjudged };
  if (!live) return { ...base, state: 'absent', closed, unjudged };
  const by = (live.metadata.annotations || {})[RUN_KEY];
  if (!mark || by !== mark.run) return { ...base, state: 'not mine', closed, byKit: RUN_ID_RE.test(String(by || '')) };
  return { ...base, state: want && JSON.stringify(canon(live.spec)) === JSON.stringify(canon(want.spec)) ? 'mine' : 'changed', closed };
}
/** the rule as the plan showed it, under the mark's own name and with the mark on it: the object the stage makes */
const markedRule = (d, mark) => ({ ...d.want, metadata: { name: mark.rule, namespace: mark.at, annotations: { [RUN_KEY]: mark.run } } });
const RULE_ROW = 'the network rule for the test namespace', RULE_ADDED = `${RULE_ROW} added`, RULE_GONE = `${RULE_ROW} removed`, RULE_WORDS_MAX = 900;
const NOT_THIS_RUN = 'and this run did not make it';
const removeByHand = (name, at) => `kubectl delete ${NETPOL} ${name} -n ${at}`;
const ruleSaid = (name, verdict, words, extra = {}) => ({ name, verdict, words: wordsOf(words, RULE_WORDS_MAX), max: RULE_WORDS_MAX, ...extra });
/** THE RULE's STATE AS A ROW, before (the read), during (the stage, the watch) and after (the close, ruleGoneRow) */
function ruleRow(step, d) {
  const say = (verdict, words, extra) => ruleSaid(RULE_ROW, verdict, words, extra);
  if (d.state === 'no rule') return say(DIFFERS, `a network rule in ${d.at} may turn calls to the service away, and the tree's networkpolicy.yaml holds no ONE rule to copy (one namespace, one pod label, its ports named or numbered)`);
  if (d.state === 'not read') return say(NOT_READ, `the network rules of ${d.at} were not read: ${d.why}`);
  if (d.state === 'not mine') return say(DIFFERS, `${d.name} stands in ${d.at} ${NOT_THIS_RUN}: it is never used and never removed here. ${d.byKit ? `An earlier run of this kit made it: the «close» of THAT run's report removes it, or by hand: ${removeByHand(d.name, d.at)}` : `Look at it first: kubectl get ${NETPOL} ${d.name} -n ${d.at} -o yaml`}`, { stop: 'a network rule of the kit\'s own name stands, and this run did not make it' });
  if (d.state === 'changed') return say(DIFFERS, `${d.name} in ${d.at} was made by this run and stands with other content now: «close» removes it`);
  if (d.state === 'mine') return say(AS_EXPECTED, `${d.name} stands in ${d.at}, made by this run: the workspaces of ${d.ns} may call the service until «close» removes it`);
  if (!d.closed) return say(AS_EXPECTED, d.unjudged ? `none added: no network rule in ${d.at} that this run can judge turns calls to the service away. ${d.unjudged} rule(s) there select pods by labels it cannot judge: read them when the press meets no answer` : `none needed: no network rule in ${d.at} turns calls to the service away; the kit adds none`);
  return step === 'read' ? say(AS_EXPECTED, `not there yet: the stage adds ${d.name} in ${d.at}, for ${d.ns} alone, and «close» removes it`)
    : say(DIFFERS, `${d.name} does not stand in ${d.at}: where the cluster enforces network policies, the service does not answer a press from ${d.ns}`);
}
/** THE LINES OF THE PLAN the owner reads before the second word: what it opens, for how long, what takes it away */
const ruleAddPlan = (d) => [`  WRITE let the test namespace reach the service: NetworkPolicy ${d.name} in ${d.at} (a new object; the people's rule and its file untouched)`,
  `        it lets the workspaces of ${d.ns}, and of no other namespace, call the update service on ${d.ports}; it does not end by itself: it stands until this kit's «close» removes it by that name`];
const ruleGonePlan = (mark) => (mark ? `  WRITE remove the network rule of the test namespace: NetworkPolicy ${mark.rule} in ${mark.at} (by its exact name, only the one this run made; the people's rule untouched)` : '  read  whether a network rule of the kit\'s name stands (this run made none: none is removed)');
/** the stage's row: judged by what stands AFTER the write, never by the write's own answer (it can be lost on its way) */
function ruleAddedRow(back, answer) {
  const said = (verdict, words) => ruleSaid(RULE_ADDED, verdict, words);
  if (back.state === 'mine') return said(AS_EXPECTED, ruleRow('stage', back).words);
  if (back.state === 'not read') return said(NOT_READ, `not read back (${back.why}): ${back.name} may stand in ${back.at}; «close» removes it, or by hand: ${removeByHand(back.name, back.at)}`);
  if (back.state !== 'absent') return said(DIFFERS, ruleRow('stage', back).words);
  const err = String((answer && !answer.ok && answer.stderr) || '');   // «not made» only on the server's own refusal: a write nobody answered may still come
  return said(DIFFERS, REFUSED_RE.test(err) ? `not made: ${wordsOf(err, 300)}`
    : `not seen after the write (${answer && answer.ok ? 'the cluster took it, and it does not stand' : `not answered: ${wordsOf(err || (answer && answer.words) || 'no word came', 200)}`}): it may still come. «close» removes it, or by hand: ${removeByHand(back.name, back.at)}`);
}
const REFUSED_RE = /\((?:AlreadyExists|Forbidden|Unauthorized|Invalid|BadRequest|NotFound|MethodNotAllowed)\)|" is invalid:|denied the request/;
/** the close's row: gone is READ, never taken from the delete's answer; anything else is said as STILL STANDING, with the one command */
function ruleGoneRow(before, back, why = '') {
  const said = (verdict, words) => ruleSaid(RULE_GONE, verdict, words);
  const none = (d) => !!d && (d.state === 'absent' || d.state === 'no rule');   // «no rule»: nothing of that name stands either, and the tree's file has changed since
  if (none(before)) return said(AS_EXPECTED, before.name ? `${before.name} does not stand in ${before.at}` : 'this run made none');
  if (before.state === 'not mine') return said(DIFFERS, ruleRow('close', before).words);
  if (!before.marked) return said(NOT_READ, `this run made none; whether one stands in ${before.at} was not read: ${before.why}`);
  if (none(back)) return said(AS_EXPECTED, `${before.name} gone from ${before.at}`);
  const left = back || before;
  return said(DIFFERS, `STILL STANDING as far as this run knows: ${before.name} in ${before.at}. Remove it by hand: ${removeByHand(before.name, before.at)} (${left.state === 'not read' ? `not read: ${left.why}` : why ? wordsOf(why, 200) : 'the cluster said it was deleted, and it stands'})`);
}
const ruleArgv = (d) => ({ list: ['get', NETPOL, '-n', d.at, '-o', 'json'], create: ['create', '-f', '-', '-o', 'name'], del: ['delete', NETPOL, d.name, '-n', d.at, '--ignore-not-found'] });
/** the summary's line for a rule this run made, or MAY have (its mark is written before the write) → the line, or null. Only three things
 *  take the line away, each a row written after the last mark: the removal read as gone, «not made», another hand's object */
function ruleLeftIn(text, rows) {
  const t = String(text || ''), mark = runIn(t), last = rows.filter((r) => r[0] === RULE_ADDED || r[0] === RULE_GONE).pop();
  const rowAt = Math.max(...[RULE_ADDED, RULE_GONE].map((n) => t.lastIndexOf(`\n| ${n} | `))), judged = !!last && rowAt > t.lastIndexOf('\n<!-- run {');
  const clear = judged && (last[2].includes(NOT_THIS_RUN) || (last[0] === RULE_GONE ? last[1] === AS_EXPECTED : /^not made: /.test(last[2])));
  return mark && !clear ? `STILL STANDING as far as this report knows: the network rule ${mark.rule} in ${mark.at}. «close» removes it, or by hand: ${removeByHand(mark.rule, mark.at)}` : null;
}
/** a fence proof asked before the test binding stands is «not yet», never «differs» (the refusal proofs run AFTER the stage) */
const NOT_YET = 'not yet', FENCE_PROOFS = Object.freeze(['P2', 'P3', 'P4']);
const notYetRows = (rows, bound, ns) => (bound ? rows : rows.map((r) => (FENCE_PROOFS.includes(r.name) ? { ...r, verdict: NOT_YET, words: `the fence is not bound to ${ns} yet: the stage binds it — ${r.words}` } : r)));

// ── STEP proofs (and token-proofs): the proofs P1–P7 with their WORDS ────────────────────────────────────────────────────────────────
/** each proof's expected kind beside the kind and the WORDS that came (the fence's refusal must name the policy AND carry one of its
 *  own messages, read from admission.yaml by the runner); P6's table shape judged (its header, exactly one rule) → rows */
function proofRows(proofs, answers, { names, serviceNs, policyMessages = [] }) {
  return proofs.map((p, i) => {
    const r = answers[i];
    if (!r) return { ...row(p.name, DIFFERS, 'not asked'), what: p.what, expect: p.expect, got: 'not asked' };
    let got = O.answerOf(r, serviceNs), words = r.ok ? wordsOf(r.stdout, 160) : wordsOf(r.stderr);
    if (p.name === 'P6' && got === 'admitted') {
      const head = headerOf(r.stdout), one = O.oneRuleOf(r.stdout, names);
      got = JSON.stringify(head) !== JSON.stringify(CANI_HEADER) ? 'its header differs' : one.ok ? 'one rule' : 'more than one rule';
      words = JSON.stringify(head) !== JSON.stringify(CANI_HEADER) ? `its header: ${head.join(' · ')}` : one.ok ? `the one rule: patch deployments.apps [${[...names].sort().join(' ')}]` : `beyond it: ${one.extra.join('; ') || 'the access rule not listed'}`;
    }
    if (got === 'policy' && policyMessages.length && !policyMessages.some((m) => String(r.stderr || '').includes(m))) got = 'policy, without its own message';
    const verdict = p.informing ? `informing (${got})` : got === p.expect ? AS_EXPECTED : DIFFERS;
    return { ...row(p.name, verdict, words), what: p.what, expect: p.expect, got };
  });
}
/** the token's view beside the impersonated one (the memo: «the impersonated view and the real one are shown equal») → rows */
function sameViewRows(impersonated, token) {
  return impersonated.map((a) => {
    const b = token.find((x) => x.name === a.name);
    return { ...row(a.name, b && b.got === a.got ? 'equal' : DIFFERS, b ? `impersonated: ${a.got} · the real token: ${b.got}${b.got === a.got ? '' : ` — ${b.words}`}` : 'not asked with the token'), got: b ? b.got : 'not asked' };
  });
}
/** the token proofs' argv: the same proofs, as the TOKEN (its kubeconfig), never --as */
const asTokenArgv = (argv, kubeconfig) => [...argv.filter((x) => !String(x).startsWith('--as=')), `--kubeconfig=${kubeconfig}`];
/** the token's own request → ONE fixed argv (10 minutes, the service's account; the token comes back on stdout, read in memory) */
const tokenArgv = (serviceNs) => ['create', 'token', O.ACCOUNT, '-n', serviceNs, '--duration=600s'];
const TOKEN_OK = /^[A-Za-z0-9._-]{20,8192}$/;
/** a kubeconfig of ONE cluster entry — the owner's current context's server and its CA, read in memory from the minified raw view —
 *  and the service's short-lived token; the owner's own user is NEVER copied → { ok, text } | { ok: false, why } (the why never
 *  names the token) */
function tokenKubeconfig(minified, token) {
  if (typeof token !== 'string' || !TOKEN_OK.test(token.trim())) return { ok: false, why: 'the token did not come back in its form' };
  const c = minified && Array.isArray(minified.clusters) && minified.clusters[0] && minified.clusters[0].cluster;
  if (!c || typeof c.server !== 'string' || !/^https:\/\/[^\s/]+/.test(c.server)) return { ok: false, why: 'the current context names no https server' };
  const cluster = { server: c.server };
  for (const k of ['certificate-authority-data', 'certificate-authority', 'tls-server-name', 'proxy-url']) if (typeof c[k] === 'string') cluster[k] = c[k];
  const cfg = { apiVersion: 'v1', kind: 'Config', clusters: [{ name: 'k7', cluster }], users: [{ name: 'k7-releaser', user: { token: token.trim() } }], contexts: [{ name: 'k7', context: { cluster: 'k7', user: 'k7-releaser' } }], 'current-context': 'k7' };
  return { ok: true, text: JSON.stringify(cfg) + '\n' };
}

// ── STEP open and watch: THE THREE MEASURES, from the kit's own read-only watch ──────────────────────────────────────────────────────
const PRESETS_READ_MAX = 65536;
/** the fleet file the POD reads (one bounded exec read of the mounted file) → the target's id it shows, or null */
function seenIdOf(text) {
  if (typeof text !== 'string' || text.length > PRESETS_READ_MAX) return null;
  try { const t = MODEL.parseTarget(JSON.parse(text).podUpdate); return t ? t.id : null; } catch { return null; }
}
/** the exec read of the pod's mounted fleet file → ONE fixed argv (the chart's mount path, pinned by test-fleet-open-plan §8) */
function presetsReadArgv({ pod, ns, mountPath }) {
  if (!/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(pod)) || !/^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(String(ns)) || !/^\/[A-Za-z0-9/._-]{1,200}$/.test(String(mountPath))) throw new Error('the presets read needs a pod, a namespace and the mount path');
  return ['exec', pod, '-n', ns, '-c', O.CONTAINER, '--', 'head', '-c', String(PRESETS_READ_MAX), `${mountPath.replace(/\/+$/, '')}/fleet.json`];
}
/** the person's press from the pod's flag (hostile input, the model's own reader): the wish's time for THIS target, by a person → ms | null */
function pressAtOf(flagText, id) {
  const f = MODEL.parseFlag(String(flagText || ''));
  return f && f.targetId === id && f.wish && f.wish.by === 'person' && Number.isSafeInteger(f.wish.at) ? f.wish.at : null;
}
/** the release's pods → the old pod's stop (its deletionTimestamp, the earliest) and the new pod's return (Ready, built for the id) */
function podTimesOf(pods, { id }) {
  const list = Array.isArray(pods) ? pods : [];
  // r7935 (3): a pod's deletionTimestamp is the END of its grace — the stop was ASKED its deletionGracePeriodSeconds before it
  // 主开发 r10489 (2): THE STOP IS THE RELEASE's — taken only from a pod NOT ENDED when its stop is seen (the watch keeps the first stop it
  // sees): an evicted record a person removes during the watch is never the release's stop; an old pod stopping is still live
  const stops = M.livePods(list).map((p) => { const m = (p || {}).metadata || {}, d = Date.parse(m.deletionTimestamp), g = Number(m.deletionGracePeriodSeconds); return Number.isFinite(d) ? d - (Number.isFinite(g) && g >= 0 ? g * 1000 : 0) : NaN; }).filter(Number.isFinite);
  const back = list.filter((p) => { const ann = (((p || {}).metadata || {}).annotations) || {}; return ann[M.BUILT_FOR] === id && !(p.metadata || {}).deletionTimestamp; })
    .map((p) => ((((p || {}).status || {}).conditions) || []).find((c) => c && c.type === 'Ready' && c.status === 'True'))
    .map((c) => Date.parse(c && c.lastTransitionTime)).filter(Number.isFinite);
  return { stopAt: stops.length ? Math.min(...stops) : null, backAt: back.length ? Math.min(...back) : null };
}
/** B-0a39 (D) + 主开发 r10489 (3): THE OPEN's POD — one read of the held workspace's pod list (null = the read failed) → { pod, why }: the
 *  first LIVE pod with no stop asked, else why there is none; a list NOT READ is said as not read, never «no pod listed» */
function openPodOf(read) {
  if (!Array.isArray(read)) return { pod: null, why: 'the pods of the held workspace could not be listed (the list was not read)' };
  const live = M.livePods(read), pod = live.find((x) => !((x && x.metadata) || {}).deletionTimestamp) || null;
  if (pod) return { pod, why: null };
  return { pod: null, why: !read.length ? 'no pod of the held workspace was listed' : !live.length ? `only ended pods are listed (${read.length})` : `every live pod listed is stopping (${live.length})` };
}
const minutes = (ms) => Math.round(ms / 6000) / 10, seconds = (ms) => Math.round(ms / 100) / 10;
/** the three measures → rows («measured» or «not seen», each with its own clocks named) */
function measureRows({ targetSetAt = null, targetSeenAt = null, pollMs = 10000, pressAt = null, releasedAt = null, stopAt = null, backAt = null, pageSaid = null, targetRead = null, targetReadWords = '', podReads = null }) {
  const out = [];
  // 主开发 r8642 (3): a pod read that NEVER SUCCEEDED is «not read», with its own words — never «the pod never showed the id»
  if (targetSetAt !== null && targetSeenAt === null && targetRead === false) out.push(row('(a) a changed target reaching the pod', NOT_READ, `the pod's fleet file was never read — ${targetReadWords || 'no answer'}`));
  else out.push(row('(a) a changed target reaching the pod', targetSetAt !== null && targetSeenAt !== null ? 'measured' : 'not seen', targetSetAt !== null && targetSeenAt !== null ? `${minutes(Math.max(0, targetSeenAt - targetSetAt))} min (from the open's end — it writes the target last — to the first read in the pod that showed the id, both by the kit's clock; one read every ${pollMs / 1000} s)` : `${targetSetAt === null ? 'the open did not end' : 'the pod never showed the id within the watch'}`));
  out.push(row('(b) a press to the stop', pressAt !== null && stopAt !== null ? 'measured' : 'not seen', pressAt !== null && stopAt !== null ? `${seconds(stopAt - pressAt)} s (the press: the pod's flag, the pod's clock; the stop: the old pod's delete asked — its deletionTimestamp less its grace — the server's clock)${releasedAt !== null ? `; the service's «released» line ${seconds(releasedAt - pressAt)} s after the press` : ''}` : `${pressAt === null ? 'no press of a person was read from the flag' : 'the old pod was never seen stopping'}`));
  out.push(row('(c) a rebuild', stopAt !== null && backAt !== null ? 'measured' : 'not seen', stopAt !== null && backAt !== null ? `${minutes(backAt - stopAt)} min (the old pod's delete to the new pod Ready, built for the target; the server's clock)` : 'the new pod was never seen Ready within the watch'));
  out.push(row('the page said it was restarting BEFORE it stopped (a person\'s eyes)', pageSaid === 'yes' ? AS_EXPECTED : pageSaid === 'no' ? DIFFERS : 'not answered', pageSaid === null ? 'no answer' : `the owner answered «${pageSaid}»`));
  // 主开发 r10489 (3): NOT READ IS NEVER EMPTY — the watch's pod lists that could not be read are said on the rows they could not
  // measure: none read at all ⇒ «not read»; some ⇒ how many
  const pr = podReads && podReads.reads > 0 && podReads.unread > 0 ? podReads : null;
  if (pr) for (const r of out) {
    if ((r.name !== '(b) a press to the stop' && r.name !== '(c) a rebuild') || r.verdict !== 'not seen') continue;
    if (pr.unread === pr.reads) { r.verdict = NOT_READ; r.words = wordsOf(`its pods were never read (${pr.reads} tries) — ${r.words}`); } else r.words = wordsOf(`${r.words} — its pods not read in ${pr.unread} of ${pr.reads} tries`);
  }
  return out;
}

// ── STEPS stage, open, close: THE SECOND WORD on exactly the plan read ──────────────────────────────────────────────────────────────
/** the plan's digest line a command prints on its plan-only run (the hex comes from the runner, which hashes S.actLinesOf) */
const DIGEST_RE = /^the plan's digest: ([0-9a-f]{16}) /m;
const digestOf = (out) => { const m = DIGEST_RE.exec(String(out || '')); return m ? m[1] : null; };
const YES = 'yes';

// ── THE REPORT and THE ATTENTION ────────────────────────────────────────────────────────────────────────────────────────────────────
/** the stated rates the attention is counted at (a person's reading is never stopwatched: counts × these rates, both said) */
const RATES = Object.freeze({ commandMin: 0.5, linesPerMin: 30, secondWordMin: 0.25, questionMin: 0.5, pressMin: 2 });
/** what cannot be taken off the owner — said in the report as it is in the line */
const NOT_OFF = Object.freeze(['the second word before each write (the law)', 'the one press and the page\'s words before the stop (a person\'s eyes)', 'saying who holds the rights the read lists (a person\'s judgment)', 'making the two test workspaces, the owner\'s usual way']);
/** each step's counts → the totals and the minutes at the stated rates */
function attentionOf(steps) {
  const t = { commands: 0, secondWords: 0, lines: 0, questions: 0, presses: 0 };
  for (const s of steps || []) for (const k of Object.keys(t)) t[k] += Number.isSafeInteger(s[k]) ? s[k] : 0;
  const min = t.commands * RATES.commandMin + t.lines / RATES.linesPerMin + t.secondWords * RATES.secondWordMin + t.questions * RATES.questionMin + t.presses * RATES.pressMin;
  return { ...t, minutes: Math.round(min * 10) / 10 };
}
const REPORT_HEAD = '# The update road\'s acceptance report';
const ATT_RE = /^<!-- attention (\{[^\n]{2,400}\}) -->$/gm;
const reportHead = ({ ns, serviceNs, at }) => [REPORT_HEAD, '', `Kit ${KIT_VERSION} · the test namespace ${S.shown(ns)} · the service's namespace ${S.shown(serviceNs)} · begun ${new Date(at).toISOString()}`, '', 'Hand this file back whole. It holds no secret: every word in it was cut to one printable line, and a token\'s shape is replaced.', ''];
/** one step's section: its table, and its attention counts as a machine-read comment (the «report» step sums them) */
function sectionLines(step, rows, counts, at) {
  const out = [`## ${step} — ${new Date(at).toISOString()}`, '', '| row | verdict | words |', '|---|---|---|'];
  for (const r of rows) out.push(`| ${wordsOf(r.name, 120)} | ${wordsOf(r.verdict, 60)} | ${wordsOf(r.words, r.max)} |`);   // a row's own bound (`max`): the lists not read, a command to type
  const stops = rows.filter((r) => r.stop).map((r) => wordsOf(r.stop, 120));
  if (stops.length) out.push('', `<!-- stops ${JSON.stringify({ step, stops })} -->`);   // 主开发 r8642 (2): read by every write step after it
  out.push('', `<!-- attention ${JSON.stringify({ step, commands: counts.commands | 0, secondWords: counts.secondWords | 0, lines: counts.lines | 0, questions: counts.questions | 0, presses: counts.presses | 0 })} -->`, '');
  return out;
}
/** a report's text → its steps' attention counts (only lines of the kit's own comment form) */
function countsIn(text) {
  const out = [];
  for (const m of String(text || '').matchAll(ATT_RE)) { try { const o = JSON.parse(m[1]); if (STEPS.includes(o.step)) out.push(o); } catch { /* not the kit's */ } }
  return out;
}
/** 主开发 r8642 (2), A STOP FROM THE READ STOPS WHAT FOLLOWS: a write step goes only when the report holds the read's section and that
 *  read named no STOP → { ok } | { ok: false, why } */
const STOPS_RE = /^<!-- stops (\{[^\n]{2,2000}\}) -->$/gm;
const HEAD_NS_RE = /^Kit \S+ · the test namespace (\S+) · the service's namespace (\S+) · /m;
function readGateOf(text, ns = null, serviceNs = null) {
  const m = HEAD_NS_RE.exec(String(text || ''));   // r8670 (a should): a write step never runs on a report begun for another namespace
  if (ns !== null && (!m || m[1] !== S.shown(ns))) return { ok: false, why: `the report was begun for the test namespace ${m ? m[1] : '(none named)'}, not ${S.shown(ns)} — begin a new report for this one` };
  if (serviceNs !== null && (!m || m[2] !== S.shown(serviceNs))) return { ok: false, why: `the report was begun for the service's namespace ${m ? m[2] : '(none named)'}, not ${S.shown(serviceNs)} — name it with --service-namespace` };   // r15122: the stage writes there now
  if (!countsIn(text).some((c) => c.step === 'read')) return { ok: false, why: 'the report holds no «read» section (the read was interrupted, or never judged) — begin a new report with «read»' };
  const stops = [];
  for (const m of String(text || '').matchAll(STOPS_RE)) { try { const x = JSON.parse(m[1]); if (x.step === 'read' && Array.isArray(x.stops)) stops.push(...x.stops); } catch { /* not the kit's */ } }
  return stops.length ? { ok: false, why: `the read named STOP: ${stops.join('; ')} — settle it and begin a new report (what a half-done run left, «close» removes: it always runs)` } : { ok: true };
}
/** the summary the «report» step prints and appends: FIRST whether the run is complete (r8642 (1): every step with no section and every
 *  row that did not pass, by name), then every row's verdict counted, the measures, the attention */
/** the rows a step's section must hold (主开发 r8670): each measure and the page's ask — an interrupted step that wrote its section but
 *  not these is named, never read as passed */
const EXPECTED_ROWS = Object.freeze([['open', '(a) a changed target reaching the pod'], ['watch', '(b) a press to the stop'], ['watch', '(c) a rebuild'], ['watch', 'the page said it was restarting BEFORE it stopped (a person\'s eyes)']]);
const ALL_PASSED = 'every step has its section and every row passed';
/** what NO run of this kit shows, whatever its rows say: its target's deadline is one day off and its end one day more (accept.mjs), and a
 *  pod's quiet road opens 48 hours after its first notice at the earliest (src/pod-update-model.js ROAD_FLOOR_MS). No step of
 *  the kit does the acts of the other two lines (主开发 r15111): the owner's acceptance day, by hand */
const NOT_SHOWN = Object.freeze([
  'not shown by this run: an update by itself at a quiet time (its two days end before a pod\'s quiet road opens)',
  'not shown by this run: a hold put back while the platform is already replacing a pod (what becomes of the pod that is stopping)',
  'not shown by this run: a held pod deleted and made again (it must come back on the OLD template); under a network policy, the service reached from a user\'s pod and refused to a pod elsewhere; an act tried as the service\'s own account after the close (the close only reads the rule and its binding gone)',
]);
function summaryLines(text, own = null) {
  const rows = String(text || '').split('\n').filter((l) => /^\| (?!row \|)(?!---)/.test(l)).map((l) => l.split(' | ').map((x) => x.replace(/^\| |\s\|$/g, '')));
  const by = (v) => rows.filter((r) => r[1] === v).length, att = attentionOf([...countsIn(text), ...(own ? [{ commands: 1 }] : [])]);   // the «report» command itself
  const present = new Set(countsIn(text).map((c) => c.step)), missing = STEPS.filter((st) => st !== 'report' && !present.has(st));
  const notPassed = rows.filter((r) => !passed(r[1])), absent = EXPECTED_ROWS.filter(([st, name]) => present.has(st) && !rows.some((r) => r[0] === name));
  const left = ruleLeftIn(text, rows);   // a rule of this run that stands, or may: the run is not at its end
  const head = missing.length || absent.length || left || notPassed.some((r) => r[1] !== DIFFERS) ? `INCOMPLETE — ${missing.length} step(s) with no section${missing.length ? ` (${missing.join(', ')})` : ''} · ${absent.length} row(s) never written · ${notPassed.length} row(s) that did not pass${left ? ' · its network rule not read as gone' : ''}` : notPassed.length ? `NOT ACCEPTED — ${notPassed.length} row(s) differ` : ALL_PASSED;
  const named = [...missing.map((st) => `  NO SECTION · ${st}: never run, or interrupted before its section`), ...absent.map(([st, name]) => `  NO ROW · ${name}: its «${st}» section holds none (interrupted before it was written)`), ...notPassed.map((r) => `  ${String(r[1]).toUpperCase()} · ${r[0]}: ${r[2]}`)];
  return [head, ...named, ...(left ? [left] : []), `rows: ${rows.length} — ${by(AS_EXPECTED) + by(AS_TREE) + by('equal')} as expected or as the tree says · ${by(DIFFERS)} differ · ${by('measured')} measured`,
    `the owner's ATTENTION: ${att.commands} command(s), ${att.secondWords} second word(s), ${att.lines} line(s) to read, ${att.questions} question(s), ${att.presses} press(es) — ${att.minutes} min at the stated rates (a command ${RATES.commandMin} min, ${RATES.linesPerMin} lines a minute, a second word ${RATES.secondWordMin} min, a question ${RATES.questionMin} min, the press and the page ${RATES.pressMin} min)`,
    ...NOT_SHOWN, `what cannot be taken off the owner: ${NOT_OFF.join('; ')}`];
}

module.exports = { KIT_VERSION, PRESETS_MOUNT, STEPS, AS_EXPECTED, AS_TREE, DIFFERS, NOT_READ, PASSING, passed, notTestWhy, pairOf, readGateOf, EXPECTED_ROWS, ALL_PASSED, NAME_LABEL, testBindingName, testBindingOf, testBindingRow, testBindingArgv, NETPOL, RUN_KEY, RUN_ID_RE, runLine, runIn, testRuleOf, markedRule, ruleStateOf, RULE_ROW, RULE_ADDED, RULE_GONE, removeByHand, ruleRow, ruleAddPlan, ruleGonePlan, ruleAddedRow, ruleGoneRow, ruleArgv, NOT_YET, notYetRows, CANI_HEADER, wordsOf, headerOf, readFirstArgv, staleCopy, readFirstRows,
  proofRows, sameViewRows, asTokenArgv, tokenArgv, tokenKubeconfig, PRESETS_READ_MAX, seenIdOf, presetsReadArgv, pressAtOf, podTimesOf, openPodOf,
  measureRows, DIGEST_RE, digestOf, YES, RATES, NOT_OFF, NOT_SHOWN, holdersRow, refusalsOf, attentionOf, REPORT_HEAD, reportHead, sectionLines, countsIn, summaryLines };
