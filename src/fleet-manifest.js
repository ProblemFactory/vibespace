'use strict';
// ROW B-079b K5's RUNNERS, part R1 (lane bl-jobs; 主开发 r7254): THE MANIFEST READER — PURE (no file, no socket, no clock, no child;
// a row of test-architecture's PURE set). Helm hands the owner's stage command two YAML streams — a release's STORED manifest
// (`helm get manifest`) and the new render of a server dry run, its Secrets INCLUDED (no --hide-secret: the add-only key rule
// reads the render's key names; their data is cut out here, never kept) — and the tree carries no YAML parser. This
// reader cuts each stream into its objects by the TEXT helm writes (documents split on «---», keys at a fixed indent) and keeps,
// per object, only what the plan's diff compares: the kind, the name, DIGESTS, a Secret's key NAMES, a Deployment's digest with
// and without its pod template, the Secret keys and the volume CLAIMS its template names. Values never leave it: a digest is
// FNV-1a over the text.
// Nothing here is printed; the stage plan (src/fleet-stage-plan.js diffOf) prints kinds and names only. factsOf turns the owner's
// reads of a release into the plan's typed facts (an unread one stays unread — a presence never read is NULL, never «absent»
// (主开发 r7313 M1): the plan refuses it by name).
const MODEL = require('./pod-update-model.js');
const { NO_USER } = require('./fleet-stage-plan.js');

const OFFSET = 0xcbf29ce484222325n, PRIME = 0x100000001b3n, MASK = 0xffffffffffffffffn;
/** FNV-1a 64 of a text — change detection only, never a secret's hash for anyone to read */
/** THE CHART's NAMES this reader relies on (主开发 r7771: each pinned to the chart's OWN text by test-fleet-open-plan §8 — a
 *  stand-in that takes its shapes from this module proves nothing about the chart) */
const DEPLOYMENT_PREFIX = 'vibespace-';             // the chart's vs.name: vibespace-<user> (templates/_helpers.tpl)
const INSTANCE_LABEL = 'app.kubernetes.io/instance'; // the chart's pod label whose value is the release's user (templates/main.yaml)
const BUILT_FOR = 'vibespace-built-for';             // the chart's pod-template annotation: the target the template was built for

function digestOf(text) {
  let h = OFFSET;
  for (const ch of Buffer.from(String(text), 'utf8')) { h ^= BigInt(ch); h = (h * PRIME) & MASK; }
  return h.toString(16).padStart(16, '0');
}
/** a document's lines without helm's «# Source:» comment and trailing spaces; a blank document is none */
function cleanLines(doc) {
  return String(doc).split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l !== '' && !/^#/.test(l));
}
/** the documents of a stream (a CRLF stream read as LF: helm writes LF, a copy through another tool may not) */
function docsOf(text) { return String(text == null ? '' : text).replace(/\r\n?/g, '\n').split(/^---[ \t]*$/m).map(cleanLines).filter((ls) => ls.length > 0); }
const indentOf = (l) => l.length - l.trimStart().length;
/** the lines of the block under `key:` that starts at `at` (the key's own line excluded): every following line indented deeper */
function blockAt(lines, at) {
  const base = indentOf(lines[at]), out = [];
  for (let i = at + 1; i < lines.length; i++) {
    const d = indentOf(lines[i]);
    if (d < base || (d === base && !/^\s*- /.test(lines[i]))) break;   // a «- » item at the key's OWN indent is its compact list; a shallower line ends it
    out.push(lines[i]);
  }
  return out;
}
/** the index of `key:` at exactly `indent` spaces among lines (a key line, a block or a flow value after it), or -1 */
function keyIndex(lines, key, indent) {
  const re = new RegExp(`^ {${indent}}${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:(?:\\s|$)`);
  return lines.findIndex((l) => re.test(l));
}
/** a scalar of `key:` at `indent` in lines (quotes taken off), or null */
function scalarAt(lines, key, indent) {
  const i = keyIndex(lines, key, indent);
  if (i < 0) return null;
  const v = lines[i].slice(indent + key.length + 1).trim();
  return v === '' ? null : v.replace(/^(["'])(.*)\1$/, '$2');
}
/** the KEYS of a flow mapping `{ a: x, "b.c": "y: z" }` — each entry's key only: a colon or a comma inside a quoted value is text,
 *  and an unquoted value's own colon (a URL's) follows a key, never starts an entry */
function flowKeys(flow) {
  const qs = [], t = flow.replace(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'/g, (m) => `\u0000${qs.push(m) - 1}\u0000`);
  const unq = (k) => { const m = /^\u0000(\d+)\u0000$/.exec(k); if (!m) return k; const q = qs[Number(m[1])]; return q[0] === "'" ? q.slice(1, -1).replace(/''/g, "'") : q.slice(1, -1).replace(/\\(.)/g, '$1'); };
  return [...t.matchAll(/[{,]\s*([A-Za-z0-9._-]+|\u0000\d+\u0000)\s*:/g)].map((m) => unq(m[1]));
}
/** the key NAMES of a Secret's data and stringData blocks (block form `name: …`, or flow form `{ a: …, b: … }`) */
function secretKeysOf(lines) {
  const keys = new Set();
  for (const k of ['data', 'stringData']) {
    const i = keyIndex(lines, k, 0);
    if (i < 0) continue;
    const flow = lines[i].slice(k.length + 1).trim();
    if (flow.startsWith('{')) { for (const k of flowKeys(flow)) keys.add(k); continue; }
    for (const l of blockAt(lines, i)) { const m = /^ {2}([A-Za-z0-9._-]+):/.exec(l); if (m) keys.add(m[1]); }
  }
  return [...keys].sort();
}
/** every { secret, key } a pod template names through secretKeyRef (flow `{ name: x, key: y }` or block form) */
function secretRefsOf(lines) {
  const refs = [], text = lines.join('\n');
  for (const m of text.matchAll(/secretKeyRef:\s*\{\s*name:\s*["']?([^,"'}\s]+)["']?\s*,\s*key:\s*["']?([^,"'}\s]+)["']?\s*\}/g)) refs.push({ secret: m[1], key: m[2] });
  for (const m of text.matchAll(/secretKeyRef:\n(\s+)name:\s*["']?([^"'\s]+)["']?\n\1key:\s*["']?([^"'\s]+)["']?/g)) refs.push({ secret: m[2], key: m[3] });
  return refs;
}
/** the CLAIM names a pod template's volumes name — `persistentVolumeClaim: { claimName: x }` (the chart's flow form) or the block
 *  form (主开发 r7313 M2: the home a workload mounts is a fact of the diff, never only «the pod template changes»). Each claim key
 *  is COUNTED against the names read (r7393 (4)): a claim entry whose name the reader cannot read is «not read», never «no
 *  claims». → { names, unread } */
function claimsOf(lines) {
  const text = lines.join('\n'), out = new Set();
  const read = [...text.matchAll(/(?:^|[\s{,])claimName:\s*["']?([^,"'}\s]+)["']?/gm)];
  for (const m of read) out.add(m[1]);
  const keys = (text.match(/(?:^|[\s{,-])persistentVolumeClaim:/gm) || []).length;
  return { names: [...out].sort(), unread: Math.max(0, keys - read.length) };
}
/** ONE object of a document → { kind, name, digest, keys?, specDigest?, templateDigest?, secretRefs?, claims? } or null (no kind / name) */
function objectOf(lines) {
  const kind = scalarAt(lines, 'kind', 0), mi = keyIndex(lines, 'metadata', 0);
  const name = mi < 0 ? null : scalarAt(blockAt(lines, mi), 'name', 2);
  if (!kind || !name) return null;
  if (kind === 'Secret') {
    const keep = [], drop = new Set();
    for (const k of ['data', 'stringData']) { const i = keyIndex(lines, k, 0); if (i >= 0) { drop.add(i); blockAt(lines, i).forEach((_, j) => drop.add(i + 1 + j)); } }
    lines.forEach((l, i) => { if (!drop.has(i)) keep.push(l); });
    return { kind, name, digest: digestOf(keep.join('\n')), keys: secretKeysOf(lines) };
  }
  if (kind === 'Deployment') {
    const si = keyIndex(lines, 'spec', 0), spec = si < 0 ? [] : blockAt(lines, si);
    const ti = keyIndex(spec, 'template', 2), tpl = ti < 0 ? [] : blockAt(spec, ti);
    const rest = ti < 0 ? spec : [...spec.slice(0, ti), ...spec.slice(ti + 1 + tpl.length)];
    const cl = claimsOf(tpl);
    return { kind, name, digest: digestOf(lines.join('\n')), specDigest: digestOf(rest.join('\n')), templateDigest: digestOf(tpl.join('\n')), secretRefs: secretRefsOf(tpl), claims: cl.names, claimsUnread: cl.unread };
  }
  return { kind, name, digest: digestOf(lines.join('\n')) };
}
/** a stream's objects (a document with no kind or name is left out and COUNTED, never guessed; so is a SECOND object of one kind
 *  and name — the reader never chooses between two — and a workload with a claim entry whose name could not be read, r7393 (4))
 *  → { objects, unread } */
function manifestObjects(text) {
  const objects = [], seen = new Set(); let unread = 0;
  for (const d of docsOf(text)) {
    const o = objectOf(d);
    if (!o || seen.has(`${o.kind}/${o.name}`) || o.claimsUnread) { unread++; continue; }
    seen.add(`${o.kind}/${o.name}`); objects.push(o);
  }
  return { objects, unread };
}
/** the Secret keys the STORED Deployment's template names — the diff's add-only rule reads them */
function storedSecretRefs(objects) { return (objects || []).filter((o) => o.kind === 'Deployment').flatMap((o) => o.secretRefs || []); }

/** THE FACTS of one release, for the stage plan's preflight (src/fleet-stage-plan.js FACT_TYPES), from what the owner's own reads
 *  answered: `helm list`'s row ({ name, status }), `helm get values -o json` (the stored values), `kubectl get deployment -o json`
 *  (null when it could not be read: every Deployment fact then stays UNREAD and the plan refuses the release by those names). The
 *  seed's PRESENCE only (`hasKey`, a boolean) — its bytes never leave this function. `classOf` is the plan's own. */
function factsOf({ row, namespace, values, deployment }, classOf, pubOf = null) {
  const read = !!values && typeof values === 'object' && !Array.isArray(values);   // r7313 M1: the stored values ANSWERED
  const v = read ? values : {}, d = deployment && typeof deployment === 'object' ? deployment : null;
  const user = typeof v.user === 'string' ? v.user : null, ro = v.rollout || {}, pr = v.podRelease || {}, presets = v.presets || {};
  const spec = (d && d.spec) || {}, status = (d && d.status) || {}, meta = (d && d.metadata) || {};
  const tpl = spec.template || {}, ann = ((tpl.metadata || {}).annotations) || {};
  const f = {
    release: row && row.name, namespace, deployment: user ? `${DEPLOYMENT_PREFIX}${user}` : null,
    revisionStatus: row && typeof row.status === 'string' ? row.status : undefined,
    // r7313 M1: a presence that was NOT read is null — never «not adopted», «an override file», «no key»: the plan refuses it by name
    adopted: read ? ro.hold === true : null,
    overrideFile: read ? String(presets.volume) !== 'false' : null,
    hasKey: read ? typeof pr.key === 'string' && pr.key.length > 0 : null,
    // R2: the record's row — the release's user, and its key's PUBLIC half derived in memory by the caller's pubOf (the wire's
    // publicOfSeed); the seed itself never leaves this function
    who: user,
    pub: read && typeof pr.key === 'string' && typeof pubOf === 'function' ? (() => { try { return pubOf(pr.key); } catch { return null; } })() : null,
  };
  if (d) {
    const replicas = Number.isInteger(spec.replicas) ? spec.replicas : 1;                     // the platform's own default
    const updated = Number.isInteger(status.updatedReplicas) ? status.updatedReplicas : 0;    // an absent count is zero (the API omits it)
    Object.assign(f, {
      kind: d.kind, paused: spec.paused === true, generation: meta.generation, observedGeneration: status.observedGeneration,
      replicas, updatedReplicas: updated, pendingTemplate: spec.paused === true && updated < replicas,
      builtFor: typeof ann[BUILT_FOR] === 'string' ? ann[BUILT_FOR] : null,
      templateClass: tpl.spec ? classOf(tpl.spec) : undefined,
    });
  }
  return f;
}

/** THE STATUS WORD of one release for the owner's status command (closed words; the target's id given): a newest revision not
 *  deployed first (loud, with the owner's next step — r7313 S5, r7393 (5)), then no Deployment at all, a fact unread, no road, the loud «pending template, NOT held»,
 *  staged and held, at the target, releasing, not staged. The facts that are unread and the revision's words come from the
 *  plan's own judgement (`unread`, `revision`, handed in). A release of another chart is named as that, before its facts are looked for.
 *  → { word, loud, unread?: true where a fact of it was not read } */
function statusOf(f, id, { unread = () => [], revision = (st) => (st === 'deployed' ? null : `its newest revision is ${st}`) } = {}) {
  // r7393 (5): the revision's words FIRST, as the stage and the adopt say them — a pending install or an uninstalled release has no
  // workload to read, and its true words are the revision's
  const rw = typeof f.revisionStatus === 'string' && f.revisionStatus ? revision(f.revisionStatus) : null, told = f.noUser === true || f.noDeployment === true;   // told: the cluster answered, and there is nothing more to read
  if (rw) return { word: rw, loud: true, ...(!told && unread(f).length ? { unread: true } : {}) };   // the words stay the revision's; that a read of it failed is said beside them
  if (f.noUser === true) return { word: NO_USER, loud: false };   // its values answered: nothing of it was left unread, and nothing of it is the road's
  if (f.noDeployment === true) return { word: 'no Deployment stands', loud: true };   // the cluster answered that none is there: no read that failed
  const u = unread(f);
  if (u.length) return { word: `a fact unread: ${u.join(', ')}`, loud: true, unread: true };
  if (!f.overrideFile || !f.hasKey) return { word: 'no road (by hand)', loud: false };
  if (f.pendingTemplate && !f.paused) return { word: 'pending template, NOT held', loud: true };
  if (f.paused && f.pendingTemplate && f.builtFor === id) return { word: 'staged and held', loud: false };
  if (f.paused && f.pendingTemplate) return { word: 'held for another target', loud: true };
  if (!f.paused && f.builtFor === id && f.updatedReplicas === f.replicas) return { word: 'at the target', loud: false };
  if (!f.paused && f.updatedReplicas < f.replicas) return { word: 'releasing', loud: false };
  return { word: 'not staged', loud: false };
}

/** B-0a39 (主开发 r10351 (D)): A POD THAT HAS ENDED IS NOT THE INSTANCE's. A pod its cluster evicted (phase Failed, reason Evicted — the
 *  cluster's own record of the end) or one that ran to its end (Succeeded) stands on beside its replacement until the owner removes it, and
 *  carries no deletionTimestamp. Read by the closed word status.phase: every road that picks an instance's pod reads through this (the kit's
 *  read of the pod's fleet file and of the press in its watch, the hand's flag read and its wait for a pod back, the stage's wait, the
 *  releasing word) → the pods that have not ended, in their order */
const ENDED_PHASES = Object.freeze(['Failed', 'Succeeded']);
function livePods(pods) { return (Array.isArray(pods) ? pods : []).filter((p) => !ENDED_PHASES.includes(String(((p && p.status) || {}).phase || ''))); }
/** 主开发 r10489 (3) NOT READ IS NEVER EMPTY — THE WAITS' ONE READER (hand.mjs --release's and stage.mjs's wait for a pod back): ONE read
 *  of an instance's pod list (null = the read failed) → { done, reason, unread, listed }; done and the kubelet's reason word come from
 *  the LIVE pods only (r10412: an ended record's waiting word is not the instance's) */
function podWaitRead(read, id, wordsOf) {
  if (!Array.isArray(read)) return { done: false, reason: null, unread: true, listed: 0 };
  const words = livePods(read).map(wordsOf);
  return { done: words.some((x) => x.ready && x.builtFor === id), reason: (words.find((x) => x.reason) || {}).reason || null, unread: false, listed: read.length };
}
/** what a wait could not see, in words: its pod lists never read, read in part, or (r10489 (5)) listing no pod at all through the whole
 *  wait → '' when every read answered and listed a pod */
function podWaitWords({ reads = 0, unread = 0, listedAny = false } = {}) {
  if (reads > 0 && unread === reads) return `its pods were never read (${reads} ${reads === 1 ? 'try' : 'tries'})`;
  return [unread > 0 ? `its pods not read in ${unread} of ${reads} tries` : '', reads > unread && !listedAny ? 'no pod listed at any read' : ''].filter(Boolean).join('; ');
}
/** a wait's tally over podWaitRead: read(list, id, wordsOf) each pass; never() — not one list read; words(); why(last) — the parenthesis
 *  after «NOT back» / «did not come back»: the kubelet's word and what was not seen */
function podWaitTally() {
  const t = { reads: 0, unread: 0, listedAny: false };
  return {
    read(read, id, wordsOf) { const r = podWaitRead(read, id, wordsOf); t.reads++; if (r.unread) t.unread++; if (r.listed > 0) t.listedAny = true; return r; },
    never: () => t.reads > 0 && t.unread === t.reads,
    words: () => podWaitWords(t),
    why(last) { const w = [last && last.reason ? `the kubelet says ${last.reason}` : '', podWaitWords(t)].filter(Boolean).join('; '); return w ? ` (${w})` : ''; },
  };
}

/** 主开发 r7760 (1a): A RELEASING RELEASE's WORD from its pods — the facts the status already reads for it. A pod whose stop was
 *  asked and that still stands comes FIRST, «still stopping» (memo-3 «failureAndWayBack»: an old pod stuck terminating on a lost
 *  node — no replacement is made while its object exists; a force delete is the owner's own decision and never a command's);
 *  else a pod not ready, «not back», with the minutes since the oldest of them was made and the kubelet's own reason word; else
 *  «releasing». `wordsOf` is the runner's reading of one pod ({ ready, reason }); pods null = their read failed, said. → string
 *  主开发 r10489 (1): the word is the LIVE pods' (liveWordOf), and an ENDED record whose stop was asked and that stands past its grace
 *  is said after it as only what was read (endedStopWords) — never «no new pod starts while it stands» */
function releasingWord(pods, now, wordsOf) {
  if (!Array.isArray(pods)) return 'releasing (its pods not read)';
  return liveWordOf(pods, now, wordsOf) + endedStopWords(pods, now);
}
function liveWordOf(pods, now, wordsOf) {
  // B-0a39 (D): an ENDED pod is not the instance's — its record standing on reads no «not back». r10412: what the filter sets aside is
  // COUNTED (with no live pod the word is never the calm one: «not back (no live pod, N ended)»). r10489 (1): ONLY A LIVE POD HOLDS THE
  // ROLLOUT — the deployment controller's own source counts no pod in a terminal phase (recreate.go oldPodsRunning: «Don't count pods
  // in terminal state.»), so the stopping words read the LIVE pods (an old pod on a lost node is Running or Unknown: live, counted)
  const all = pods, live = livePods(all), endedN = all.length - live.length;
  const minutes = (stamps) => {
    const t = stamps.map((x) => Date.parse(x)).filter(Number.isFinite).sort((a, b) => a - b)[0];
    return Number.isFinite(t) ? `${Math.max(0, Math.round((now - t) / 60000))} min` : '? min';
  };
  const meta = (p) => (p && p.metadata) || {};
  const stopping = live.filter((p) => typeof meta(p).deletionTimestamp === 'string');
  // r7935 (3): a pod's deletionTimestamp is the moment its own GRACE ends (the stop asked + its deletionGracePeriodSeconds). Before it
  // the pod is «stopping», as every ordinary release's old pod is; only past it is it «still stopping», and only then is the owner
  // pointed at a force delete
  const graceEnd = stopping.map((p) => Date.parse(meta(p).deletionTimestamp)).filter(Number.isFinite).sort((a, b) => a - b)[0];
  if (stopping.length && Number.isFinite(graceEnd) && now > graceEnd) return `still stopping (${Math.max(0, Math.round((now - graceEnd) / 60000))} min past its grace: no new pod starts while it stands — a force delete is your own decision)`;
  if (stopping.length) return `stopping${Number.isFinite(graceEnd) ? ` (its grace ends in ${Math.max(0, Math.ceil((graceEnd - now) / 1000))} s)` : ''}`;
  if (!live.length && endedN) return `not back (no live pod, ${endedN} ended)`;
  const notReady = live.filter((p) => !wordsOf(p).ready);
  if (!notReady.length) return 'releasing';
  const reason = (notReady.map(wordsOf).find((x) => x.reason) || {}).reason;
  return `not back (${minutes(notReady.map((p) => meta(p).creationTimestamp))}${reason ? `, the kubelet says ${reason}` : ''})`;
}
/** r10489 (1): ENDED records whose stop was asked and that stand past their grace (a finalizer, a lost node) — what was read and no
 *  more: the rollout does not wait for them, and the live pods have said the word → '' | « — an ended record still listed, N min past
 *  its grace» */
function endedStopWords(pods, now) {
  const meta = (p) => (p && p.metadata) || {}, live = livePods(pods);
  const past = pods.filter((p) => !live.includes(p) && typeof meta(p).deletionTimestamp === 'string' && now > Date.parse(meta(p).deletionTimestamp));
  if (!past.length) return '';
  const end = Math.min(...past.map((p) => Date.parse(meta(p).deletionTimestamp)));
  return ` — ${past.length === 1 ? 'an ended record' : `${past.length} ended records`} still listed, ${Math.max(0, Math.round((now - end) / 60000))} min past ${past.length === 1 ? 'its' : 'their'} grace`;
}

/** 主开发 r7873: A HELD RELEASE's WORD AGAINST THE WINDOW. «staged and held» is said apart by what the pod is told: no target open —
 *  «not asked»; the target open and its deadline passed — «overdue, never quiet» (no press, and never quiet long enough for the
 *  quiet road: a pod never quiet is never forced); past the window's END too — the window has ended, the rest is the owner's hand.
 *  `open` true / false / null (unread: the word stays as it is, never a guess). → { word, loud } */
function windowWord(s, { now, open, deadline = null, end = null }) {
  if (!s || s.word !== 'staged and held') return s;
  if (open === false) return { word: 'staged and held — not asked (no target open)', loud: false };
  if (open !== true || !Number.isFinite(deadline) || now <= deadline) return s;
  if (Number.isFinite(end) && now > end) return { word: 'overdue, never quiet — the window has ended: your hand (hand.mjs --release)', loud: true };
  return { word: 'overdue, never quiet (past the deadline, still held: no press, and never quiet long enough for the quiet road)', loud: false };
}
const isoOf = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
/** THE PAGE's OWN END beside the window's (主开发 r15049): a quiet pod's page promises a restart by itself until its deadline + the pod
 *  model's own days (src/pod-update-model.js SERVICE_END_MS), and the pod is told no other end — it learns of an earlier one by the
 *  service's refusal of a call it made, and says so from then on. Where the window's differs, what the pod does and when the service
 *  stops, in one sentence; '' where they are the same, or the deadline was not read */
function pageEndWords({ deadline, end }) {
  if (!Number.isFinite(deadline)) return '';   // not read: null would count from 1970
  const own = deadline + MODEL.SERVICE_END_MS;
  if (end === undefined || end === own) return '';
  return Number.isFinite(end) && end < own
    ? `a quiet pod's page says it restarts by itself until ${isoOf(own)}, and the pod is told no other end: from ${isoOf(end)} the service refuses it, and its page says so only after its first refused call`
    : `a quiet pod restarts by itself until ${isoOf(own)} only, its page's own end: after it the service releases a person's press alone, until ${Number.isFinite(end) ? isoOf(end) : 'you close it'}`;
}
/** the status's line of THE WINDOW — the deadline and the end by their dates */
function windowLine({ open, deadline = null, end }) {   // no default for `end`: undefined (the record not read) is said apart from null (none set)
  if (open === null) return 'THE WINDOW: not read (the presets were not read)';
  if (open === false) return 'THE WINDOW: no target open — no pod is asked';
  const d = Number.isFinite(deadline) ? isoOf(deadline) : 'not read';
  const e = end === undefined ? 'not read (the record does not read)' : Number.isFinite(end) ? `${isoOf(end)} — the service releases nothing after it, the quiet road included; the rest is your hand` : 'none set — the service acts until you close it', own = pageEndWords({ deadline, end });
  return `THE WINDOW: the deadline ${d} — from it a quiet pod updates by itself through the same release, a pod never quiet is never forced · the end ${e}${own ? ` · ${own}` : ''}`;
}

module.exports = { digestOf, docsOf, objectOf, manifestObjects, storedSecretRefs, secretKeysOf, secretRefsOf, factsOf, statusOf, releasingWord, livePods, ENDED_PHASES, podWaitRead, podWaitWords, podWaitTally, windowWord, windowLine, pageEndWords,
  DEPLOYMENT_PREFIX, INSTANCE_LABEL, BUILT_FOR };
