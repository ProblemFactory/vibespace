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

const KIT_VERSION = 'k7-2';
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
/** NO ADDRESS OF THE OWNER's CLUSTER in a word kept (the report is handed back): a client that does not reach a server prints it. The host of a link, of a name's
 *  lookup, of «the connection to the server» and of a certificate; a dotted address, also spelt with dashes in a host's name; one of the longer form */
const ADDRESS = '«an address»', HEX = '[0-9a-f]{1,4}', V6 = `(?:(?:${HEX}:){3,7}${HEX}|(?:${HEX}(?::${HEX})*)?::(?:${HEX}(?::${HEX})*)?)(?:%\\w+)?`;
const HOSTS = [[/\b(https?:\/\/)[^\s/"'«]+/gi, `$1${ADDRESS}`], [/(certificate is valid for ).*?(, not )(?:«an address»|[^\s"']+)/g, `$1${ADDRESS}$2${ADDRESS}`],
  [/(certificate is (?:not valid for any names, but wanted to match|valid for \d+ (?:names|IP SANs), but none matched) )(?:«an address»|[^\s"']+)/g, `$1${ADDRESS}`],
  [/(?<![\d.])\d{1,3}(?:\.\d{1,3}){3}(?![\d]|\.\d)/g, ADDRESS], [/\b[a-z][a-z0-9]*-\d{1,3}(?:-\d{1,3}){3}(?!\d)[\w.-]*/gi, ADDRESS],
  [new RegExp(`\\[${V6}\\]|(?<![\\w:])${V6}(?!\\w|:\\w)`, 'gi'), ADDRESS], [/((?:^|: )lookup |connection to the server )[^\s:"«]+/gi, `$1${ADDRESS}`]];
const noAddress = (t) => HOSTS.reduce((s, [re, to]) => s.replace(re, to), t);
/** what a server or a tool answered → ONE printable line, bounded; a token's shape and an address are replaced, never kept; a table's pipe is cut */
const wordsOf = (t, max = WORDS_MAX) => noAddress(String(t == null ? '' : t).replace(TOKEN_RE, '«a token»')).replace(CONTROL_RE, ' ').replace(/\|/g, '/').replace(/\s+/g, ' ').trim().slice(0, max);
const row = (name, verdict, words, extra = {}) => ({ name, verdict, words: wordsOf(words), ...extra });
/** THE SERVER's OWN NO, by the line that says it. A client that never reached the server has asked nothing; and a server that says it had no
 *  time, no room or a fault inside (Timeout, ServiceUnavailable, TooManyRequests, InternalError) has judged nothing: neither is a no. Nor is
 *  «doesn't have a resource type»: the client says it too when it could not read which kinds the server has */
const REFUSED_RE = /^Error from server \((?:AlreadyExists|BadRequest|Conflict|Forbidden|Invalid|MethodNotAllowed|NotFound|Unauthorized)\)|^Error from server\b.*\bdenied (?:the )?request\b|^The (?:\S+ "[^"]*"|request) is invalid\b|^error: You must be logged in to the server\b/m;
const refused = (r) => !!r && !r.ok && REFUSED_RE.test(String(r.stderr || ''));
/** did the server answer the call, with its yes or its own no? If not it is «not read», never «differs» */
const answered = (r) => !!r && (!!r.ok || refused(r));
/** a call's row: as the tree says · the server said otherwise · it said nothing */
const judged = (ok, says) => (ok ? AS_TREE : says ? DIFFERS : NOT_READ);
/** facts read one by one (true, false or a count; null: not read) beside the one value wanted → every one so · one read as something else · one not read */
const stands = (want, ...facts) => (facts.every((f) => f === want) ? AS_EXPECTED : facts.some((f) => f !== want && f !== null && f !== undefined) ? DIFFERS : NOT_READ);
/** a fact of ONE release from the fleet's read → true | false | null (its list, or its Deployment, was not read) */
const ofRelease = (fleet, release, good) => {
  const f = ((fleet && fleet.facts) || []).find((x) => x && x.release === release);
  return !f ? (fleet && fleet.ok ? false : null) : f.noDeployment !== true && typeof f.paused !== 'boolean' ? null : good(f);
};

// ── STEP read: THE READ-FIRST LIST (O.KIT_READS_FIRST), read-only, before any write ─────────────────────────────────────────────────
const { CANI_HEADER, headerOf } = O;
/** the read argv the kit asks first — ONE fixed array each, read-only (a dry run sends nothing that stays). `ruleInput`: what «rule» reads on its
 *  standard input (O.patchAs: the object is handed over, never named, or the client would read it first, which the service may not) */
function readFirstArgv({ ns, serviceNs, held }) {
  if (![ns, serviceNs].every((n) => /^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(String(n))) || !/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(held))) throw new Error('a read needs the namespaces and one test Deployment by name');
  const as = `--as=${O.identityOf(serviceNs)}`, rule = O.patchAs({ dep: held, ns, serviceNs, ops: S.releasePatch('k7-read-first') });
  return {
    namespace: ['get', 'namespace', ns, '-o', 'name'],
    rule: rule.argv, ruleInput: rule.input,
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
  const all = releases || [], withFile = all.filter((f) => f && f.overrideFile === true), dark = all.filter((f) => f && f.overrideFile === null).length;
  if (ns === O.USERS_NS) return `${ns}: the chart's own namespace for people's workspaces — the kit runs only in a TEST namespace`;
  const other = all.filter((f) => f && f.noUser === true).length;   // read, and no workspace: whatever else its values hold
  if (other) return `${ns}: ${all.length} release(s), ${other} of them not of this chart (the stored values name no user) — the test needs TWO workspaces of it (one proves, one waits for the press)`;
  if (all.length > 2) return `${ns}: ${all.length} release(s) — the kit runs only where there are exactly its TWO test workspaces`;
  if (all.length < 2 || withFile.length !== 2) return `${ns}: ${all.length} release(s), ${withFile.length} with the override file${dark ? `, the stored values of ${dark} not read` : ''} — the test needs TWO (one proves, one waits for the press)`;
  return null;
}
/** …and where the releases (`null`: their list was not read), or the stored values of one, were not read that is said, never «0 release(s)» */
function testWhy(releases, ns) {
  const dark = ns === O.USERS_NS ? null : !Array.isArray(releases) ? 'its releases were not read' : releases.length === 2 && releases.some((f) => f && f.overrideFile === null) && !releases.some((f) => f && (f.overrideFile === false || f.noUser === true)) ? 'the stored values of a test workspace were not read' : null;
  return { why: dark ? `${ns}: ${dark}` : notTestWhy(releases, ns), unread: !!dark };
}
/** the test pair, in name order: the first proves, the second waits for the press → { prover, held } | { why, unread } */
function pairOf(releases, ns) {
  const no = testWhy(releases, ns);
  if (no.why) return no;
  const two = releases.filter((f) => f.overrideFile === true).sort((a, b) => (a.release < b.release ? -1 : 1));
  if (!two.every((f) => typeof f.who === 'string')) return { why: `${ns}: a test workspace whose user was not read`, unread: false };
  return { prover: two[0], held: two[1] };
}
/** the read's row for the pair: which proves, which waits, and whether the Deployment of each stands. The stage's plan refuses one that does not; the read says it first */
function pairRow({ prover, held }) {
  const two = [prover, held], gone = two.filter((f) => f.noDeployment === true), dark = two.filter((f) => f.noDeployment !== true && typeof f.paused !== 'boolean'), named = (l) => l.map((f) => S.shown(f.release)).join(', ');
  return row('the test pair', stands(true, ...two.map((f) => (f.noDeployment === true ? false : typeof f.paused === 'boolean' ? true : null))), gone.length ? `no Deployment stands: ${named(gone)}` : dark.length ? `the Deployment was not read: ${named(dark)}` : `${prover.release} proves (released at the stage); ${held.release} waits for THE press`);
}
/** a rights table's first line where it is not the header, for the report: a right (it closes with its verbs in brackets) by its kind, its verbs and how many names it is for, as every other one; any other line in its own words */
const firstLineWords = (text) => { const l = String(text || '').split('\n')[0].trimEnd(); return l.endsWith(']') ? `no header: its first line is a right — ${O.oneRuleOf(`\n${l}`, []).kinds.join('; ') || 'one of the platform\'s own'}` : `its header: ${headerOf(text).join(' · ')}`; };
/** the read-first rows, in KIT_READS_FIRST's order, from the answers ({ ok, stdout, stderr } each; a missing one = not read) and the
 *  facts the kit read → [{ name, assumed, verdict, words, stop? }] — `stop` names a row the kit cannot go past */
function readFirstRows(a, { ns, serviceNs, releases = [], listFlags = [] }) {
  const all = releases || [], ans = (k) => a[k] || null, err = (r) => (r ? reasonOf(r, '') : 'not read');
  const out = [];
  for (const k of O.KIT_READS_FIRST) {
    const base = { assumed: k.assumed, when: k.when };
    if (k.name === 'the users\' namespace') {
      const r = ans('namespace'), withFile = all.filter((f) => f.overrideFile === true), { why, unread } = testWhy(releases, ns), users = ns === O.USERS_NS;   // 主开发 r8642 (4)
      const ok = r && r.ok && !why;
      out.push({ ...row(k.name, judged(ok, users || (r && r.ok ? !unread : refused(r))), ok ? `${ns}: ${all.length} release(s), ${withFile.length} with the override file` : users ? why : !r || !r.ok ? `${ns}: ${err(r)}` : why), ...base, ...(ok ? {} : { stop: 'the test namespace and its two test workspaces' }) });
    } else if (k.name === 'the access rule\'s refusal') {
      const r = ans('rule'), kind = r ? O.answerOf(r, serviceNs) : 'not read';
      out.push({ ...row(k.name, judged(kind === 'rule', answered(r) || !['other', 'not read'].includes(kind)), err(r)), ...base, ...(kind === 'impersonation' ? { stop: 'your rights may not act as the service' } : {}) });
    } else if (k.name === 'the impersonation refusal') {
      const r = ans('canI'), imp = r && !r.ok && /cannot impersonate/i.test(err(r));
      out.push({ ...row(k.name, judged(r && (r.ok || imp), answered(r)), r && r.ok ? 'answered: your rights may act as the service' : err(r)), ...base, ...(imp ? { stop: 'your rights may not act as the service: no proof can be asked' } : {}) });
    } else if (k.name === 'the can-i table') {
      const r = ans('canI'), head = r && r.ok ? headerOf(r.stdout) : [], extra = r && r.ok ? O.oneRuleOf(r.stdout, []).kinds : [];   // the report is handed back: kinds and verbs, never the names of the owner's objects
      const ok = r && r.ok && JSON.stringify(head) === JSON.stringify(CANI_HEADER) && extra.length === 0;
      out.push({ ...row(k.name, judged(ok, answered(r)), !r || !r.ok ? err(r) : JSON.stringify(head) !== JSON.stringify(CANI_HEADER) ? firstLineWords(r.stdout) : extra.length ? `SURPLUS beyond the platform's defaults: ${extra.join('; ')}` : 'the platform\'s default rows only'), ...base, ...(extra.length ? { stop: 'a right beyond the platform\'s defaults: settle it first' } : {}) });
    } else if (k.name === 'an absent object') {
      const r = ans('absent'), ok = O.notFound(r, O.RECORD_MAP);
      out.push({ ...row(k.name, judged(ok, answered(r)), r && r.ok ? `the record stands (${wordsOf(r.stdout, 80)}): an open stands, or a close left it — run close.mjs first` : err(r)), ...base, ...(r && r.ok ? { stop: 'a record stands' } : {}) });
    } else if (k.name === 'a changed object') {
      const r = ans('changed'), pr = ans('presets'), ok = r && !r.ok && /conflict|has been modified/i.test(err(r));   // the probe rides the presets Secret: where that was not read, ITS answer is the row's
      const noProbe = pr && pr.ok ? 'the presets Secret came back with no resourceVersion to ask with' : `the presets Secret was not read${pr ? `: ${quietly(pr, '')}` : ''}`;
      out.push({ ...row(k.name, judged(ok, answered(r || pr)), r ? (r.ok ? 'the dry run was ADMITTED with an older resourceVersion' : err(r)) : noProbe), ...base });
    } else if (k.name === 'the release tool\'s list') {
      const r = ans('helmHelp'), text = r && r.ok ? r.stdout : '', missing = [...listFlags, '--max', '--offset', '--output'].filter((f) => !text.includes(f));
      out.push({ ...row(k.name, judged(r && r.ok && !missing.length, r && r.ok), !r || !r.ok ? err(r) : missing.length ? `its help names no ${missing.join(', ')}` : 'its help names every flag the list asks'), ...base });
    } else if (k.name === 'the log read') {
      const r = ans('logsHelp'), text = r && r.ok ? r.stdout : '', missing = ['--tail', '--limit-bytes', '--container'].filter((f) => !text.includes(f));
      out.push({ ...row(k.name, judged(r && r.ok && !missing.length, r && r.ok), !r || !r.ok ? err(r) : missing.length ? `its help names no ${missing.join(', ')}` : 'its help names --tail, --limit-bytes and --container'), ...base });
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
const refusalsOf = (text) => String(text || '').split('\n').filter((l) => /^(?: {2})?REFUSED |^NOTHING |^the releases could not be read/.test(l)).map((l) => l.trim()).join(' · ');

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
/** the one object a get printed as JSON → object | null: an answer cut short, a list, a bare word is nothing that was read */
function objectOf(r) {
  let v = null; try { v = r && r.ok ? JSON.parse(r.stdout) : null; } catch { v = null; }
  return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
}
/** THE READ's row for the test binding (a get -o json answer): absent — not bound yet, the stage binds it (expected, no STOP); present and
 *  equal to what the tree renders — as the tree says; present with other content — a STOP */
function testBindingRow(answer, rendered, ns) {
  const name = 'the fence\'s binding in the test namespace', err = answer ? reasonOf(answer, '') : 'not read';
  if (!rendered) return row(name, DIFFERS, 'the tree\'s admission.yaml holds no binding of the policy: nothing to render');
  if (!answer || !answer.ok) return O.notFound(answer, testBindingName(ns)) ? row(name, AS_EXPECTED, `not bound yet: the stage binds it (${testBindingName(ns)}, selected by the namespace's own name label)`) : row(name, answered(answer) ? DIFFERS : NOT_READ, err);
  const live = objectOf(answer);
  if (!live) return row(name, NOT_READ, 'its answer was no object');
  return bindingSpecOf(live) === bindingSpecOf(rendered) ? row(name, AS_TREE, `${testBindingName(ns)} stands as the tree renders it`) : { ...row(name, DIFFERS, `${testBindingName(ns)} stands with other content: ${bindingSpecOf(live)}`), stop: 'the test namespace\'s fence binding stands with other content' };
}
/** the stage's row for the binding it made: judged by what is READ BACK (`back`, the row above), never by the write's own answer, but for the server's own no */
function testBindingMade(r, back) {
  const said = (verdict, words) => ruleSaid('the fence bound to the test namespace', verdict, words), why = r.ok ? 'the cluster took the write' : wordsOf(reasonOf(r), 200);
  if (refused(r)) return said(DIFFERS, why);
  if (back.verdict === AS_TREE) return said(AS_EXPECTED, back.words);
  if (back.verdict === AS_EXPECTED) return said(DIFFERS, `it does not stand after the write (${why})${r.ok ? '' : ': it may still come. «close» removes it'}`);   // the row's «not bound yet»
  const wrote = r.ok ? why : `the write was not answered (${why})`;
  if (back.stop) return said(back.verdict, `${wrote}; ${back.words}`);   // read, and it holds other content
  return said(back.verdict, `${wrote}, and what stands was not read: ${wordsOf(back.words, 200)}. It may stand: «close» removes it`);
}
/** the close's row for the binding it removed: gone is READ, never taken from the removal's answer (which can be lost on its way); one that stands
 *  is said so, with the one command */
function testBindingGone(d, back, ns) {
  const bn = testBindingName(ns), said = (verdict, words) => ruleSaid('the fence\'s binding in the test namespace removed', verdict, words);
  const took = d.ok ? 'the cluster took its removal' : wordsOf(reasonOf(d), 200), byHand = `by hand: kubectl delete validatingadmissionpolicybinding ${bn}`;
  if (O.notFound(back, bn)) return said(AS_EXPECTED, `${bn} gone`);
  if (objectOf(back)) return said(DIFFERS, `${bn} STILL STANDING (${took}); ${byHand}`);
  return said(refused(d) || refused(back) ? DIFFERS : NOT_READ, `${bn} was not read after its removal (${took}; the read: ${back && back.ok ? 'its answer was no object' : wordsOf(reasonOf(back), 200)}); when it stands, ${byHand}`);
}
/** does the test binding stand, for a proof that rests on it → true | false (the server says so) | null (not read) */
const testBindingStands = (r, ns) => (objectOf(r) ? true : O.notFound(r, testBindingName(ns)) ? false : null);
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
/** does a standing rule turn calls to the service's pods away (`Ingress`), or the pods' own calls (`Egress`), when no other rule lets them
 *  through → true | false | null (it selects pods by what the tree does not tell). Judged by what it SAYS, never by its name: the owner's own
 *  deny may carry any, and one named «default-deny» may be about other pods, or about one direction alone. A rule that names no direction is
 *  about calls coming in, and about calls going out only when it lists some (the platform's own reading) */
function isolates(rule, labels, way = 'Ingress') {
  const sp = (rule && rule.spec) || {};
  const ways = Array.isArray(sp.policyTypes) && sp.policyTypes.length ? sp.policyTypes : ['Ingress', ...(Array.isArray(sp.egress) && sp.egress.length ? ['Egress'] : [])];
  return ways.includes(way) ? takes(sp.podSelector || {}, labels) : false;
}
/** does a selector take a pod with these labels → true | false | null (it asks for a label the tree does not tell) */
function takes(sel, labels) {
  const asks = [...Object.entries(sel.matchLabels || {}).map(([key, v]) => ({ key, operator: 'In', values: [v] })), ...(sel.matchExpressions || [])].map((x) => {
    const has = labels[x.key], among = (x.values || []).includes(has);
    if (has === undefined) return null;
    return x.operator === 'In' ? among : x.operator === 'NotIn' ? !among : x.operator === 'Exists' ? true : x.operator === 'DoesNotExist' ? false : null;
  });
  return asks.includes(false) ? false : asks.includes(null) ? null : true;
}
/** THE SERVICE's OWN CALLS (主开发 r15152), from the same one list → { shut, unjudged, opens }. The service lifts a hold by a call to the
 *  cluster's API; the tree's default-deny closes calls out, and the tree cannot hold the rule that opens them (its addresses are the
 *  cluster's). `opens`: the rules that let the service's pods call an ADDRESS over TCP at a port that is no name lookup's (53, 5353, a port
 *  named dns…): a rule toward pods alone, or for UDP, leads to no API. WHERE the address leads is not judged */
function wayOutOf(items, labels) {
  const said = items.map((x) => [x, isolates(x, labels, 'Egress')]), some = (x) => Array.isArray(x) && x.length > 0;
  const lookup = (p) => p.endPort === undefined && (p.port === 53 || p.port === 5353 || /^dns/.test(String(p.port)));
  const toAddress = (e) => !some(e.to) || e.to.some((t) => !!t && !!t.ipBlock), onTcp = (e) => !some(e.ports) || e.ports.some((p) => !!p && (p.protocol === undefined || p.protocol === 'TCP') && !lookup(p));
  const beyond = (x) => some(x.spec.egress) && x.spec.egress.some((e) => !!e && toAddress(e) && onTcp(e));
  return { shut: said.some(([, s]) => s === true), unjudged: said.filter(([, s]) => s === null).length, opens: said.filter(([x, s]) => s === true && beyond(x)).map(([x]) => (x.metadata && x.metadata.name) || '(no name)') };
}
/** the rule for the test namespace: the people's rule with ONE thing changed, the namespace (by its OWN name label) → object | null. A port
 *  whose protocol the tree leaves out is TCP, as the cluster keeps it: else the rule read back would never be the one made */
function testRuleOf(doc, { ns, serviceNs, run }) {
  const p = treeRuleOf(doc);
  if (!p) return null;
  const { from: [from], ports } = p.spec.ingress[0], named = { [NAME_LABEL]: ns };
  return { apiVersion: p.apiVersion, kind: p.kind, metadata: { name: `${p.metadata.name}-${ns}`, namespace: serviceNs, annotations: { [RUN_KEY]: run } },
    spec: { podSelector: p.spec.podSelector, policyTypes: ['Ingress'], ingress: [{ from: [{ namespaceSelector: { matchLabels: named }, podSelector: from.podSelector }], ports: ports.map((x) => ({ protocol: 'TCP', ...x })) }] } };
}
/** WHY A CALL FAILED, the reason first: a client prints its warnings and its tries ABOVE the line that says the error, and a row keeps the
 *  first words. The error's own line on, that no answer came in time, then what stood above it and is no warning (a sign-in helper says there what
 *  to do); with no such line, that no answer came in time, or the client's own words, and the other of the two after it. When its tries are all
 *  the client printed, the last of them is its own words: it holds the reason */
const ERROR_LINE_RE = /^(?:Error from server|error: |Error: |Unable to connect|The connection to the server|The (?:\S+ "[^"]*"|request) is invalid)/, CHATTER_RE = /^(?:Warning: |[IWE]\d{4} )/;
function reasonOf(a, none = 'no answer') {
  const lines = String((a && (a.stderr || a.stdout)) || '').split('\n').map((l) => l.trim()).filter(Boolean), at = lines.findIndex((l) => ERROR_LINE_RE.test(l));
  const own = lines.filter((l, i) => !CHATTER_RE.test(l) && (at < 0 || i < at)).join(' ') || (at < 0 && lines.filter((l) => !/^Warning: /.test(l)).pop()) || '', words = (a && a.words) || '';
  const late = a && a.timedOut ? words : '', parts = at >= 0 ? [lines.slice(at).join(' '), late, own] : late ? [late, own] : [own, words];
  return parts.filter(Boolean).join(' · ') || lines.join(' ') || none;
}
/** …of a call whose output is never quoted (a Secret, a credential, a token): a stop half way through may leave a piece of it on its way out */
const quietly = (a, none) => reasonOf(a && { ...a, stdout: '' }, none);
/** why a pod's fleet file (a key of the presets Secret) was not read, from its exec's answer */
const podFileWhy = (r) => (r ? wordsOf(quietly(r), 200) : 'not read');
/** WHAT STANDS NOW, from one list of the service's namespace → { state, closed, unjudged, name, at, ns, marked, want, ports, out, byKit?, why? }. The
 *  states: «no rule» (calls may be turned away and the tree holds no rule to copy) · «not read» · «absent» · «mine» (this report's mark, the
 *  content as rendered) · «changed» (this report's mark, other content) · «not mine». `closed`: some rule there turns calls to the
 *  service away; `unjudged`: how many select pods by labels the tree does not tell. `want`: the rule as rendered NOW — what the plan
 *  shows is what the write makes (markedRule). `out`: the service's own calls (wayOutOf); null when the list was not read */
function ruleStateOf(answer, doc, { ns, serviceNs, mark = null }) {
  const at = mark ? mark.at : serviceNs, want = testRuleOf(doc, { ns, serviceNs: at, run: mark ? mark.run : '' });
  const name = mark ? mark.rule : want ? want.metadata.name : null, base = { name, at, ns, marked: !!mark, want, unjudged: 0, out: null, ports: want ? want.spec.ingress[0].ports.map((x) => `${x.protocol || 'TCP'} ${x.port}`).join(', ') : '' };
  let list = null; try { list = answer && answer.ok ? JSON.parse(answer.stdout) : null; } catch { list = null; }
  if (!list || !Array.isArray(list.items) || (list.metadata && list.metadata.continue)) return { ...base, state: 'not read', closed: null, why: wordsOf(answer && !answer.ok ? reasonOf(answer) : answer ? 'the answer is no whole list' : 'not asked', 200) };
  const nameOf = (x) => (x && x.metadata && x.metadata.name) || null, live = name ? list.items.find((x) => nameOf(x) === name) : null;
  const labels = want ? want.spec.podSelector.matchLabels : {}; base.out = wayOutOf(list.items, O.POD_LABEL);   // what the service may call has nothing to do with the rule to copy
  const said = list.items.filter((x) => x !== live).map((x) => isolates(x, labels)), closed = said.includes(true), unjudged = said.filter((x) => x === null).length;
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
  if (d.state === 'no rule') return say(DIFFERS, `a NetworkPolicy in ${d.at} may turn calls to the service away, and the tree's networkpolicy.yaml holds no ONE rule to copy (for pods chosen by a label, from one namespace and one pod label, each port named or numbered, no range of ports)`);
  if (d.state === 'not read') return say(NOT_READ, `the network rules of ${d.at} were not read: ${d.why}`);
  if (d.state === 'not mine') return say(DIFFERS, `${d.name} stands in ${d.at} ${NOT_THIS_RUN}: it is never used and never removed here. ${d.byKit ? `Another run of this kit made it: the «close» of THAT run's report removes it, or by hand when that report is lost: ${removeByHand(d.name, d.at)}` : `Look at it first: kubectl get ${NETPOL} ${d.name} -n ${d.at} -o yaml`}`, { stop: 'a network rule of the kit\'s own name stands, and this run did not make it' });
  if (d.state === 'changed') return say(DIFFERS, `${d.name} in ${d.at} was made by this run and stands with other content now: «close» removes it`);
  if (d.state === 'mine') return say(AS_EXPECTED, `${d.name} stands in ${d.at}, made by this run: the workspaces of ${d.ns} may call the service until «close» removes it`);
  if (!d.closed) return say(AS_EXPECTED, d.unjudged ? `none added: no NetworkPolicy in ${d.at} that this run can judge turns calls to the service away. ${d.unjudged} rule(s) there select pods by labels it cannot judge: read them when the press meets no answer` : `none needed: no NetworkPolicy in ${d.at} turns calls to the service away; the kit adds none`);
  return step === 'read' ? say(AS_EXPECTED, `not there yet: the stage adds ${d.name} in ${d.at}, for ${d.ns} alone, and «close» removes it`)
    : say(DIFFERS, `${d.name} does not stand in ${d.at}: where the cluster enforces network policies, the service does not answer a press from ${d.ns}`);
}
/** THE SERVICE's WAY OUT AS A ROW of the read (主开发 r15152): closed with nothing that opens it DIFFERS and is no STOP, for a cluster may hold
 *  NetworkPolicy objects and enforce none. No rule is made here: the owner's own hand adds it, and a NEW report reads it (nothing after the
 *  read judges it again). `there`: a get of the service itself — a list of a namespace that does not stand is empty, and would read as open */
const WAY_OUT_ROW = 'the service\'s way out to the cluster\'s API';
function wayOutRow(d, there) {
  const say = (verdict, words) => ruleSaid(WAY_OUT_ROW, verdict, words), o = d.out;
  if (!o) return say(NOT_READ, `not judged, for the network rules of ${d.at} were not read: ${d.why}`);
  if (!there || !there.ok) return O.notFound(there, O.SERVICE) ? say(DIFFERS, `not judged: the service does not stand in ${d.at}. Name its namespace with --service-namespace, or apply deploy/fleet-release/releaser.yaml first; then ${NEW_REPORT}`) : say(NOT_READ, `not judged, for the service in ${d.at} was not read: ${there ? wordsOf(reasonOf(there), 200) : 'not asked'}`);
  const more = o.unjudged ? `. ${o.unjudged} rule(s) there select pods by labels it cannot judge: read them when a press lifts no hold` : '', judged = o.unjudged ? ' that this run can judge' : '';
  if (!o.shut) return say(AS_EXPECTED, `no NetworkPolicy in ${d.at}${judged} turns the service's own calls away${more}`);
  if (o.opens.length) return say(AS_EXPECTED, `${o.opens.length} rule(s) in ${d.at} let the service's own calls out; whether they lead to the cluster's API is not read here${more}`);   // how many, never their names: the rules are the owner's, and the report is handed back
  const pods = Object.entries(O.POD_LABEL).map(([k, v]) => `${k}=${v}`).join(',');
  return say(DIFFERS, `closed: a NetworkPolicy in ${d.at} turns the service's own calls away, and none${judged} lets them out to an address, the name lookup apart. Where the cluster enforces them the service does not reach the cluster's API, and a press lifts no hold. Add a rule in ${d.at} for the pods ${pods} that lets them call the address and port of the service «kubernetes» in the namespace «default», and those of its endpoints; then ${NEW_REPORT}${more}`);
}
const NEW_REPORT = 'begin a new report with «read» («close» first, when the stage has run)';
/** THE STAGE's OWN OBJECTS by name, each with the command that removes it by hand: what a stop, or a fault, says while they may stand and no
 *  section of the report names them (`rule`: null where this run has none) */
const ownStands = (ns, rule) => [`ValidatingAdmissionPolicyBinding ${testBindingName(ns)} (by hand: kubectl delete validatingadmissionpolicybinding ${testBindingName(ns)})`,
  ...(rule ? [`NetworkPolicy ${rule.name} in ${rule.at} (by hand: ${removeByHand(rule.name, rule.at)})`] : [])].join(' · ');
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
  const err = answer && !answer.ok ? reasonOf(answer, '') : '';   // «not made» only on the server's own refusal: a write nobody answered may still come
  return said(DIFFERS, refused(answer) ? `not made: ${wordsOf(err, 300)}`
    : `not seen after the write (${answer && answer.ok ? 'the cluster took it, and it does not stand' : `not answered: ${wordsOf(err || 'no word came', 200)}`}): it may still come. «close» removes it, or by hand: ${removeByHand(back.name, back.at)}`);
}
/** the close's row: gone is READ, never taken from the delete's answer; anything else is said as STILL STANDING, with the one command. Where nobody
 *  read what stands it is «not read», unless the server itself refused the removal (`no`). `back` null: no removal was asked */
function ruleGoneRow(before, back, why = '', no = false) {
  const said = (verdict, words) => ruleSaid(RULE_GONE, verdict, words);
  const none = (d) => !!d && (d.state === 'absent' || d.state === 'no rule');   // «no rule»: nothing of that name stands either, and the tree's file has changed since
  if (none(before)) return said(AS_EXPECTED, before.name ? `${before.name} does not stand in ${before.at}` : 'this run made none');
  const foreign = [back, before].find((d) => d && d.state === 'not mine');   // another hand's, at the first look or after the removal
  if (foreign) return said(DIFFERS, ruleRow('close', foreign).words);
  if (!before.marked) return said(NOT_READ, `this run made none; whether one stands in ${before.at} was not read: ${before.why}`);
  if (none(back)) return said(AS_EXPECTED, `${before.name} gone from ${before.at}`);
  const left = back || before, dark = left.state === 'not read';
  return said(dark && !no ? NOT_READ : DIFFERS, `STILL STANDING as far as this run knows: ${before.name} in ${before.at}. Remove it by hand: ${removeByHand(before.name, before.at)} (${dark ? `not read: ${left.why}${why ? `; its removal: ${wordsOf(why, 200)}` : back ? '; the cluster took its removal' : ''}` : why ? wordsOf(why, 200) : 'the cluster said it was deleted, and it stands'})`);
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
/** a fence proof asked before the test binding stands is «not yet», never «differs» (the refusal proofs run AFTER the stage); one the server
 *  did not answer stays «not read» */
const NOT_YET = 'not yet', FENCE_PROOFS = Object.freeze(['P2', 'P3', 'P4']);
const notYetRows = (rows, bound, ns) => (bound !== false ? rows : rows.map((r) => (FENCE_PROOFS.includes(r.name) && r.verdict !== NOT_READ ? { ...r, verdict: NOT_YET, words: `the fence is not bound to ${ns} yet: the stage binds it — ${r.words}` } : r)));

// ── STEP proofs (and token-proofs): the proofs P1–P7 with their WORDS ────────────────────────────────────────────────────────────────
/** P6's word where the names its rule may carry are not known (a release's Deployment was not read) */
const UNJUDGED = 'not judged';
/** each proof's expected kind beside the kind and the WORDS that came (the fence's refusal must name the policy AND carry one of its
 *  own messages, read from admission.yaml by the runner); P6's table shape judged (its header, exactly one rule with `names`; null: they
 *  were not read) → rows */
function proofRows(proofs, answers, { names, serviceNs, policyMessages = [] }) {
  return proofs.map((p, i) => {
    const r = answers[i];
    if (!r) return { ...row(p.name, DIFFERS, 'not asked'), what: p.what, expect: p.expect, got: 'not asked' };
    let got = O.answerOf(r, serviceNs), words = r.ok ? wordsOf(r.stdout, 160) : wordsOf(reasonOf(r));
    if (p.name === 'P6' && got === 'admitted') {
      const head = headerOf(r.stdout), one = O.oneRuleOf(r.stdout, names);   // a right beside the one rule is the server's own answer, whatever names that rule may carry
      got = JSON.stringify(head) !== JSON.stringify(CANI_HEADER) ? 'its header differs' : !one.ok ? O.ruleKind(one) : !names ? UNJUDGED : O.ruleKind(one);
      words = JSON.stringify(head) !== JSON.stringify(CANI_HEADER) ? firstLineWords(r.stdout) : !one.ok ? `${one.extra.length ? 'beyond it: ' : ''}${O.besideOf({ ...one, extra: one.kinds })}` : !names ? `the table holds the access rule, for ${one.found} name(s); the Deployment of a test workspace was not read, so the names it may carry are not known` : `the one rule: patch deployments.apps [${[...names].sort().join(' ')}]`;
    }
    if (got === 'policy' && policyMessages.length && !policyMessages.some((m) => O.errText(r).includes(m))) got = 'policy, without its own message';
    const spoke = got !== 'other' || answered(r);   // a call the server did not answer proves nothing, the informing one too: «not read», never «differs»
    const verdict = !spoke || got === UNJUDGED ? NOT_READ : p.informing ? `informing (${got})` : got === p.expect ? AS_EXPECTED : DIFFERS;
    return { ...row(p.name, verdict, words), what: p.what, expect: p.expect, got, spoke };
  });
}
/** the token's view beside the impersonated one (the memo: «the impersonated view and the real one are shown equal») → rows */
function sameViewRows(impersonated, token) {
  return impersonated.map((a) => {
    const b = token.find((x) => x.name === a.name), both = (say) => say.map(([who, x]) => `${who}: ${x.words}`).join(' · ');
    if (!b) return { ...row(a.name, DIFFERS, 'not asked with the token'), got: 'not asked' };
    // a call the server did not answer (a cluster not reached) is no view, in the informing proof too: neither the equal of another silence nor a difference
    const views = [['impersonated', a], ['the real token', b]], mute = views.filter(([, x]) => !x.spoke);
    if (mute.length) return { ...row(a.name, NOT_READ, `the server did not answer — ${both(mute)}`), got: b.got };
    if ([a, b].every((x) => x.got === UNJUDGED)) return { ...row(a.name, NOT_READ, both(views)), got: b.got };
    // two answers with a word no proof knows are not shown to be the same answer; the informing proof, which expects none, keeps its word
    if (a.got === 'other' && b.got === 'other' && !/^informing/.test(a.verdict)) return { ...row(a.name, NOT_READ, `both answered, with a word no proof knows — ${both(views)}`), got: b.got };
    return { ...row(a.name, b.got === a.got ? 'equal' : DIFFERS, `impersonated: ${a.got} · the real token: ${b.got}${b.got === a.got ? '' : ` — ${b.words}`}`), got: b.got };
  });
}
/** THE TOKEN'S CONFIG from the two calls' answers → { ok, text } | { ok: false, verdict, why }: the server's own no to the token is said first, whatever
 *  became of the other call; a call nobody answered is «not read»; a context of another form differs. The words never quote what either printed: one holds the owner's credentials, the other a token */
function tokenConfigOf(view, tok) {
  if (!view.ok && !refused(tok)) return { ok: false, verdict: NOT_READ, why: `the current context was not read — ${wordsOf(quietly(view), 200)}` };
  if (!tok.ok) return { ok: false, verdict: refused(tok) ? DIFFERS : NOT_READ, why: `no token came — ${wordsOf(quietly(tok), 200)}` };
  let minified = null; try { minified = JSON.parse(view.stdout); } catch { minified = null; }
  return { verdict: DIFFERS, ...tokenKubeconfig(minified, tok.stdout) };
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

module.exports = { KIT_VERSION, PRESETS_MOUNT, STEPS, AS_EXPECTED, AS_TREE, DIFFERS, NOT_READ, PASSING, passed, stands, ofRelease, notTestWhy, refused, answered, pairOf, pairRow, readGateOf, EXPECTED_ROWS, ALL_PASSED, NAME_LABEL, testBindingName, testBindingOf, testBindingRow, testBindingMade, testBindingGone, testBindingStands, testBindingArgv, NETPOL, RUN_KEY, RUN_ID_RE, runLine, runIn, testRuleOf, markedRule, ruleStateOf, reasonOf, WAY_OUT_ROW, wayOutRow, RULE_ROW, RULE_ADDED, RULE_GONE, removeByHand, ruleRow, ownStands, ruleAddPlan, ruleGonePlan, ruleAddedRow, ruleGoneRow, ruleArgv, NOT_YET, notYetRows, CANI_HEADER, wordsOf, headerOf, readFirstArgv, staleCopy, readFirstRows,
  proofRows, sameViewRows, asTokenArgv, tokenArgv, tokenKubeconfig, tokenConfigOf, PRESETS_READ_MAX, seenIdOf, presetsReadArgv, podFileWhy, pressAtOf, podTimesOf, openPodOf,
  measureRows, DIGEST_RE, digestOf, YES, RATES, NOT_OFF, NOT_SHOWN, holdersRow, refusalsOf, attentionOf, REPORT_HEAD, reportHead, sectionLines, countsIn, summaryLines };
