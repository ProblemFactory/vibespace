#!/usr/bin/env node
// THE OWNER's ACCEPTANCE KIT (row B-079b K7; lane bl-jobs; 主开发 r7760 (2), r7771; the design memo of round 3, «ownerOneTimeSteps» 6).
// ONE command a step, in this order — read · stage · open · proofs · token-proofs · watch · close · report — against the owner's TEST
// namespace (two test workspaces of the ordinary chart: the first proves, the second waits for THE press), with the owner's own rights.
//   · every read-only confirmation is RUN AND JUDGED here (src/fleet-accept-plan.js) and printed as one short table — «as expected»,
//     «as the tree says», or what differed, word for word; the read-first list (O.KIT_READS_FIRST) comes FIRST, before any write;
//   · every WRITE step prints the wrapped command's plan whole and waits for a typed «yes»; the writes then run on EXACTLY that plan
//     (--plan-sha: a plan that changed meanwhile writes nothing). The kit's OWN two writes stand in the stage's plan, and their removal
//     in the close's: the fence's binding and the network rule for the test namespace (主开发 r8664, r15122);
//   · the three measures are taken by the kit's own read-only watch (the target reaching the pod — in «open», right after the target
//     is set; the press to the stop and the rebuild — in «watch», while the owner does the one press);
//   · ONE report file, which the owner hands back: each step appends its section and its attention counts.
// No lane, gate or suite runs this against a cluster: scripts/test-fleet-stage.mjs §11 runs it whole against the stand-in programs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { childEnv, makeRun, makeScratch, tick, waitUntilAsync, lastWords } from './runner.mjs';
import { P, M, O, A, readFleet, readPods, readStanding, readHolders, readWayOut, targetPresence, LIST_STATUS_FLAGS } from './facts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const USAGE = `usage: accept.mjs <step> --report <file> --namespace <the TEST namespace> [--service-namespace <ns>] [--id <test id>]
  the steps, one command each, in this order: ${A.STEPS.join(' · ')}
  --report <file>           the ONE report file: «read» begins it, every later step appends its section; hand it back whole
  --namespace <ns>          the TEST namespace: two test workspaces of the ordinary chart (the first proves, the second waits for the press)
  --service-namespace <ns>  the service's namespace (default ${O.SERVICE_NS})
  --id <id>                 the harmless test target (default k7-<today, UTC>): stage, open, proofs, watch
  --chart <path>            the chart you deploy with (stage)
  --watch-minutes <n>       how long the watch waits for the press and the return (default 40)
  --pass-env <NAME>         one more environment NAME for kubectl and helm; --timeout-seconds <n> each call's own limit
Every WRITE step prints its plan whole and waits for you to type «yes» — anything else writes nothing — and the writes then run on
exactly that plan. Nothing a release holds, no seed and no token is ever written into the report.`;

function parse(argv) {
  const o = { step: argv[0], namespace: null, serviceNs: O.SERVICE_NS, pass: [], timeoutSeconds: 60, watchMinutes: 40 };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--report') o.report = val(); else if (a === '--namespace') o.namespace = val(); else if (a === '--service-namespace') o.serviceNs = val();
    else if (a === '--id') o.id = val(); else if (a === '--chart') o.chart = val(); else if (a === '--watch-minutes') o.watchMinutes = Number(val());
    else if (a === '--pass-env') o.pass.push(val()); else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val());
    else throw new Error(`${P.shown(a)}: not a flag of this kit`);
  }
  if (!A.STEPS.includes(o.step)) throw new Error(`${P.shown(o.step || '(none)')}: not a step (${A.STEPS.join(' · ')})`);
  if (!o.report) throw new Error('--report: the ONE report file');
  if (o.step !== 'report') for (const n of [o.namespace, o.serviceNs]) if (!/^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(String(n))) throw new Error(`--namespace and --service-namespace: names (${P.shown(n)})`);
  o.id = o.id || `k7-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  if (!P.ID_RE.test(o.id)) throw new Error('--id: the model\'s own form');
  if (!(o.timeoutSeconds > 0 && o.timeoutSeconds <= 600) || !(o.watchMinutes > 0 && o.watchMinutes <= 240)) throw new Error('a limit out of its range');
  return o;
}

// ── the output, counted (every line printed is a line the owner reads) ──────────────────────────────────────────────────────────────
const counts = { commands: 1, secondWords: 0, lines: 0, questions: 0, presses: 0 };
let outGone = false;   // the output's reader went away: what is still said goes to the error stream, the piece that met it too
const put = (t) => { if (outGone) process.stderr.write(t); else process.stdout.write(t, (e) => { if (e) process.stderr.write(t); }); };
const say = (...ls) => { for (const l of ls) for (const x of String(l).split('\n')) { put(x + '\n'); counts.lines++; } };
let scratch = null, reasonFile = null;   // reasonFile: the stage's own, beside the report
process.on('exit', () => { if (scratch) scratch.remove(); if (reasonFile) fs.rmSync(reasonFile, { force: true }); });   // every end, a stop's too (主开发 r15163 (d))
let childLive = null, stopSent = null, stopSays = null;   // stopSays: what a stop, or a fault, must say from the kit's own first write until the step's section is in the report
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { if (childLive) return stopChild(sig); if (scratch) scratch.remove(); if (stopSays) lastWords(`\nINTERRUPTED: ${stopSays}\n`, outGone); process.exit(130); });
/** a stop while a wrapped command runs is ITS stop: handed on (a terminal's reached it already, one sent to the kit alone did not), so it ends through its closing block; the step ends after it */
function stopChild(sig) { stopSent = sig; childLive.kill(sig); }
// an output closed under the kit (`| tee` or a pager gone) ends the step, as it ends each command it wraps
process.stdout.on('error', () => { if (outGone) return; outGone = true; if (childLive) return stopChild('SIGTERM'); lastWords(`the output closed under the kit (its reader went away): the step ends here${stopSays ? `; ${stopSays}` : ''}\n`, true); process.exit(1); });
/** ONE typed line from the owner (bounded in time); null when none came */
function askLine(prompt, ms = 600000) {
  return new Promise((resolve) => {
    put(`${prompt} `);
    const rl = readline.createInterface({ input: process.stdin, terminal: false });
    let done = false; const end = (v) => { if (done) return; done = true; clearTimeout(t); rl.close(); resolve(v); };
    const t = setTimeout(() => end(null), ms);
    rl.once('line', (l) => end(String(l).trim().slice(0, 40)));
    rl.once('close', () => end(null));
  });
}
/** THE SECOND WORD: the plan was printed whole above; anything but «yes» writes nothing */
async function secondWord() { counts.secondWords++; return (await askLine('type yes to run exactly these writes (anything else writes nothing):')) === A.YES; }
/** a wrapped command of this folder, its output shown AS IT COMES and kept → { code, out } */
function command(script, args) {
  return new Promise((resolve) => {
    let out = '';
    const ch = spawn(process.execPath, [path.join(HERE, script), ...args], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    childLive = ch;
    const take = (d) => { const t = String(d); out += t; put(t); counts.lines += (t.match(/\n/g) || []).length; };
    ch.stdout.on('data', take); ch.stderr.on('data', take);
    ch.on('close', (code, signal) => { childLive = null; resolve({ code: code === null ? 130 : code, signal, out }); });
  });
}

const WRITE_STEPS = Object.freeze(['stage', 'open', 'token-proofs']);   // the steps that write: each goes only after a read judged with no STOP — never the close (r8664: a cleanup always has a road)
// ── the report ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function reportBegun(file) { try { return fs.readFileSync(file, 'utf8').startsWith(A.REPORT_HEAD); } catch { return false; } }
let written = { commands: 0, secondWords: 0, lines: 0, questions: 0, presses: 0 };
function append(o, rows) {
  const since = Object.fromEntries(Object.keys(counts).map((k) => [k, counts[k] - written[k]]));   // a step may append twice (r8642: the open's writes before its long wait): each section counts what came since the last
  const lines = A.sectionLines(o.step, rows, since, Date.now());
  fs.appendFileSync(o.report, lines.join('\n') + '\n');
  say(...lines.filter((l) => !l.startsWith('<!--')));
  written = { ...counts }; stopSays = null;   // the section says it now, and «report» reads it there
}
/** the test namespace's two test workspaces, in name order: the first proves, the second waits for the press — only in a TEST namespace
 *  of exactly those two (主开发 r8642 (4)) → { prover, held } | { why } */
const testPair = (fleet, ns) => A.pairOf(fleet.ok ? fleet.facts : null, ns);
const noPair = (o, pair) => { append(o, [{ name: 'the test pair', verdict: pair.unread ? A.NOT_READ : A.DIFFERS, words: pair.why }]); return 1; };
/** the names the access rule may carry → the list | null: a Deployment was not read, so its release may be one of them */
const recordNames = (facts, id) => (facts.some((f) => f.noDeployment !== true && typeof f.paused !== 'boolean') ? null : O.rowsOf(facts, id).rows.map((r) => r.deployment));

// ── the steps ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function stepRead(o, run) {
  const fleet = readFleet(run, o.namespace), facts = fleet.ok ? fleet.facts : null, tp = testPair(fleet, o.namespace), pair = tp.why ? null : tp;
  const argv = A.readFirstArgv({ ns: o.namespace, serviceNs: o.serviceNs, held: pair ? pair.held.deployment : 'none' });
  const ask = (prog, k, extra = {}) => run(prog, argv[k], { act: `read first: ${k}`, ...extra });
  const a = { namespace: ask('kubectl', 'namespace'), rule: pair ? ask('kubectl', 'rule', { input: argv.ruleInput }) : null, canI: ask('kubectl', 'canI'), absent: ask('kubectl', 'absent'), helmHelp: ask('helm', 'helmHelp'), logsHelp: ask('kubectl', 'logsHelp') };
  const pr = a.presets = ask('kubectl', 'presets'); let sec = null; try { sec = pr.ok ? JSON.parse(pr.stdout) : null; } catch { sec = null; }
  const stale = A.staleCopy(sec);
  a.changed = stale ? run('kubectl', argv.changed, { input: JSON.stringify(stale), act: 'read first: a dry run with an older resourceVersion' }) : null;
  const rows = A.readFirstRows(a, { ns: o.namespace, serviceNs: o.serviceNs, releases: facts, listFlags: LIST_STATUS_FLAGS });
  if (pair) rows.unshift(A.pairRow(pair));
  rows.push(A.testBindingRow(run('kubectl', A.testBindingArgv(o.namespace).get, { act: 'read first: the fence\'s binding in the test namespace' }), testBinding(o), o.namespace));   // 主开发 r8664 (3)
  const rules = ruleNow(o, run, 'read first: the network rules of the service\'s namespace'), way = readWayOut(run, { serviceNs: o.serviceNs, id: o.id, rules: rules.answer, timeoutMs: o.timeoutSeconds * 1000 });
  rows.push(A.ruleRow('read', rules), A.wayOutRow('read', way, o.serviceNs));   // 主开发 r15122 (3); r15152: who may call the service, and whether it may call out, from ONE list; what the open will do about it
  // WHO ELSE HOLDS THE RIGHTS (主开发 r15049): the names on this terminal, counts and kinds alone in the report that is handed back
  const holders = readHolders(run, { namespace: o.namespace, serviceNs: o.serviceNs, timeoutMs: o.timeoutSeconds * 1000 });
  await tick();   // a stop that came during a read ends the step here: no section, no verdict on lists nobody finished reading
  if (holders.interrupted) { say(`INTERRUPTED (${holders.interrupted}): the read was not finished, no section is written — begin again on a new report`); return 130; }
  say(...O.holdersLines(holders));
  rows.push(A.holdersRow(holders));
  append(o, rows);
  for (const r of rows.filter((x) => x.stop)) say(`STOP: ${r.stop} — ${r.words}`);
  return rows.every((r) => A.passed(r.verdict)) ? 0 : 1;   // r8642 (1): a row that did not pass ends the step 1 — a STOP, one that differs, a list not read
}
async function stepStage(o, run) {
  if (!o.chart) { say('--chart: the chart you deploy with'); return 2; }
  const pair = testPair(readFleet(run, o.namespace), o.namespace);
  if (pair.why) return noPair(o, pair);
  // the reason file beside the report (no secret; removed at the exit, whatever ended the step) — never in a private folder of the stage's own prefix,
  // which the stage would rightly name as a leftover of an earlier run
  const reason = reasonFile = `${o.report}.reason-${o.id}-${crypto.randomBytes(4).toString('hex')}.json`;   // this run's own: two at once never take each other's away
  fs.writeFileSync(reason, JSON.stringify({ en: 'An acceptance test of the update road, on a test workspace.', zh: '在测试工作区上验收更新的通道。', ja: 'テスト用のワークスペースで、更新の経路を受け入れ試験します。' }));
  const args = ['--namespace', o.namespace, '--id', o.id, '--chart', o.chart, '--prove', pair.prover.release, '--deadline-days', '1', '--minutes', '5', '--reason-file', reason, '--target-out', `${o.report}.target-${o.id}.json`, ...o.pass.flatMap((n) => ['--pass-env', n])];
  const bind = testBinding(o), bn = A.testBindingName(o.namespace);
  if (!bind) { append(o, [{ name: 'the fence\'s binding in the test namespace', verdict: A.DIFFERS, words: 'the tree\'s admission.yaml holds no binding of the policy: nothing to bind' }]); return 1; }
  // 主开发 r15122: the network rule for the test namespace, read BEFORE the plan: one that stands and is not this run's, or a list not read,
  // ends the stage here, before any write
  const rule = ruleNow(o, run, 'read the network rules at the stage'), adds = rule.state === 'absent' && rule.closed;
  if (!adds && !A.passed(A.ruleRow('stage', rule).verdict)) { append(o, [A.ruleRow('stage', rule)]); return 1; }
  const own = {   // 主开发 r8664 (2): the kit's OWN writes, in the printed plan, behind the same second word, BEFORE anything is staged or opened
    first: true, stands: A.ownStands(o.namespace, adds || rule.state === 'mine' ? rule : null),
    plan: [`  WRITE bind the fence to the test namespace: ValidatingAdmissionPolicyBinding ${bn} (the policy ${O.POLICY}; selected by the namespace's own name label ${A.NAME_LABEL}=${o.namespace}; the people's binding untouched)`, ...(adds ? A.ruleAddPlan(rule) : [])],
    act: () => {
      // 主开发 r8680 (2): what stands under that name, read at the stage's OWN moment — other content (one that came after a clean read)
      // is refused before any apply, never merged over
      const at = A.testBindingRow(run('kubectl', A.testBindingArgv(o.namespace).get, { act: 'read the test binding at the stage' }), bind, o.namespace);
      if (!A.passed(at.verdict)) return [{ name: 'the fence bound to the test namespace', verdict: at.verdict, words: `REFUSED before any apply: ${at.words}` }];
      const r = run('kubectl', A.testBindingArgv(o.namespace).apply, { input: JSON.stringify(bind), act: 'bind the fence to the test namespace' });
      const back = A.testBindingRow(run('kubectl', A.testBindingArgv(o.namespace).get, { act: 'read the test binding back' }), bind, o.namespace);
      const fenced = A.testBindingMade(r, back);
      return !A.passed(fenced.verdict) ? [fenced] : [fenced, addRule(o, run, rule, adds)];
    },
  };
  return await wrapped(o, run, 'stage.mjs', args, () => {
    const after = readFleet(run, o.namespace), rowOf = (f, name, good) => {
      const is = A.ofRelease(after, f.release, good), x = (after.facts || []).find((y) => y.release === f.release);
      return { name, verdict: A.stands(true, is), words: is === null ? `not read (${x ? 'its Deployment' : 'the releases'})` : !x ? 'no such release is listed' : x.noDeployment ? 'no Deployment stands' : `paused ${x.paused}, a pending template ${x.pendingTemplate}, for ${x.builtFor}` };
    };
    return [
      rowOf(pair.prover, `the prover ${pair.prover.release}`, (f) => f.paused === false && f.builtFor === o.id),
      rowOf(pair.held, `the held ${pair.held.release}`, (f) => f.paused === true && f.pendingTemplate === true && f.builtFor === o.id),
    ];
  }, own);
}
/** a fact in a row's words, and the service's count: none where no service stands, null where it was not read */
const said = (x) => (x === null || x === undefined ? 'not read' : x), replicas = (st) => (st.service === false ? false : st.serviceReplicas);
async function stepOpen(o, run) {
  const tf = `${o.report}.target-${o.id}.json`, pair = testPair(readFleet(run, o.namespace), o.namespace);
  if (pair.why) return noPair(o, pair);
  if (!fs.existsSync(tf)) { append(o, [{ name: 'the stage before it', verdict: A.DIFFERS, words: 'the target file the stage writes is not there: run the «stage» step first' }]); return 1; }
  const args = ['--namespace', o.namespace, '--service-namespace', o.serviceNs, '--id', o.id, '--target-file', tf, '--prove-on', pair.held.release, '--ceiling', '5/5', '--end-days', '1', ...o.pass.flatMap((n) => ['--pass-env', n])];
  let setAt = null;
  const code = await wrapped(o, run, 'open.mjs', args, async () => {
    setAt = Date.now();   // the open sets the target LAST and ends: the kit's own clock, a moment after the write
    const st = readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs, presetsName: O.PRESETS_NAME });
    const rows = [
      { name: 'the record and the code', verdict: A.stands(true, st.record, st.code), words: `the record ${said(st.record)}, the code ${said(st.code)}` },
      { name: 'the access rule and its binding', verdict: A.stands(true, st.role, st.binding), words: `the rule ${said(st.role)}, its binding ${said(st.binding)}` },
      { name: 'the service up', verdict: A.stands(1, replicas(st)), words: st.service === false ? `no service stands in ${o.serviceNs}` : `${said(st.serviceReplicas)} replica(s), ${said(st.serviceReady)} ready` },
      { name: 'the target, as the pods read it', verdict: A.stands(true, st.target), words: `the presets' key ${O.PRESETS_KEY} carries a target the pod's reader takes: ${said(st.target)}` },
      A.wayOutRow('open', readWayOut(run, { serviceNs: o.serviceNs, id: o.id, timeoutMs: o.timeoutSeconds * 1000 }), o.serviceNs),   // 主开发 r15152, step two: what the open made, read by the open's own judge
    ];
    return rows;
  });
  if (setAt === null) return code;   // nothing written: the plan, or the second word, stopped it
  // MEASURE (a) — AFTER the writes' section is in the report (r8642's should: an interrupt in this long wait leaves the open SAID): the
  // target reaching the POD, read where the pod reads it (its mounted fleet file), one fixed exec every 10 s. Whether any read of it
  // SUCCEEDED is kept with its words (r8642 (3)): never read is «not read», never «the pod never showed the id»
  let readOk = false, readWhy = 'no pod of the held workspace was listed', seenAt = null, refused = false;
  const user = pair.held.who;
  await waitUntilAsync(() => {
    const pick = A.openPodOf(readPods(run, o.namespace, user)), pod = pick.pod;   // B-0a39 (D): the RUNNING pod; r10489 (3): a list not read said as not read
    if (!pod) readWhy = pick.why;   // none listed · only ended pods (N) · every live pod stopping (N) · the list not read
    const r = pod ? run('kubectl', A.presetsReadArgv({ pod: pod.metadata.name, ns: o.namespace, mountPath: A.PRESETS_MOUNT }), { act: 'read the pod\'s fleet file' }) : null;
    if (r && r.ok) readOk = true; else if (pod) readWhy = A.podFileWhy(r);
    if (r && r.ok && A.seenIdOf(r.stdout) === o.id) seenAt = Date.now();
    refused = !readOk && !!r && !r.ok && /\bforbidden\b/i.test(String(r.stderr || ''));   // a refusal of your rights does not change in the wait: said at once
    return { done: seenAt !== null || refused };
  }, { deadlineMs: 15 * 60000, everyMs: 10000 });
  const m = A.measureRows({ targetSetAt: setAt, targetSeenAt: seenAt, pollMs: 10000, targetRead: readOk, targetReadWords: readWhy })[0];
  append(o, [m]);
  return code || (A.passed(m.verdict) ? 0 : 1);   // «not seen» or «not read»: the open ends non-zero
}
async function stepProofs(o, run) {
  const fleet = readFleet(run, o.namespace), facts = fleet.facts || [], pair = testPair(fleet, o.namespace);
  if (pair.why) return noPair(o, pair);
  const names = recordNames(facts, o.id), proofs = O.proofsOf({ id: o.id, ns: o.namespace, serviceNs: o.serviceNs, held: pair.held.deployment });
  const answers = proofs.map((p) => run('kubectl', p.argv, { input: p.input, act: `proof ${p.name}` }));
  const br = run('kubectl', A.testBindingArgv(o.namespace).get, { act: 'read the fence\'s binding in the test namespace' }), bound = A.testBindingStands(br, o.namespace);   // 主开发 r8664 (3): asked before the stage bound it, a fence proof is «not yet»; a read that failed (null) says neither
  const rows = A.notYetRows(A.proofRows(proofs, answers, { names, serviceNs: o.serviceNs, policyMessages: policyMessages() }), bound, o.namespace);
  const fence = rows.filter((r) => ['P2', 'P3', 'P4'].includes(r.name));
  rows.push({ name: 'the fence\'s refusal (the read-first list\'s last row)', verdict: bound === false ? A.NOT_YET : fence.some((r) => r.verdict === A.DIFFERS) ? A.DIFFERS : bound === null || fence.some((r) => r.got !== 'policy') ? A.NOT_READ : A.AS_TREE, words: `${bound === null ? `its binding in ${o.namespace} was not read · ` : ''}${fence.map((r) => `${r.name}: ${r.got}`).join(' · ')}` });
  append(o, rows);
  return rows.some((r) => r.verdict === A.DIFFERS || r.verdict === A.NOT_READ) ? 1 : 0;   // «not yet» ends it 0: the stage binds the fence first
}
/** the tree's admission.yaml (its JSON form) → object | null */
function admissionDoc() { try { return JSON.parse(fs.readFileSync(path.join(HERE, 'admission.yaml'), 'utf8')); } catch { return null; } }
/** 主开发 r8664: the test namespace's own binding of the fence, rendered from the tree's people's binding → object | null */
const testBinding = (o) => A.testBindingOf(admissionDoc(), o.namespace);
/** the tree's networkpolicy.yaml (its JSON form) → object | null */
function networkDoc() { try { return JSON.parse(fs.readFileSync(path.join(HERE, 'networkpolicy.yaml'), 'utf8')); } catch { return null; } }
/** 主开发 r15122: what stands of the test namespace's network rule NOW — the report's own mark says whether this run made it */
const markOf = (o) => A.runIn(fs.readFileSync(o.report, 'utf8'));
function ruleNow(o, run, act) {
  const mark = markOf(o), ask = { ns: o.namespace, serviceNs: o.serviceNs, mark }, answer = run('kubectl', A.ruleArgv({ at: mark ? mark.at : o.serviceNs }).list, { act });
  return { ...A.ruleStateOf(answer, networkDoc(), ask), answer };
}
/** the stage's one more write. WHAT STANDS IS READ AGAIN right before it (主开发 r15163 (a)), and also when the plan has no
 *  such write: the plan waited for a typed word. A rule that is no longer absent, calls no longer turned away, or turned away only now,
 *  is said as it stands now — a first rule made then would itself turn the people's pods away. Then the mark into the report FIRST, then a CREATE (never an apply: an object that came meanwhile is refused by
 *  the cluster, never merged over), then what stands is read */
function addRule(o, run, rule, adds) {
  const now = ruleNow(o, run, 'read the network rules right before the write');
  if (!adds || now.state !== 'absent' || !now.closed) return A.ruleRow('stage', now);
  const mark = markOf(o) || { run: crypto.randomBytes(8).toString('hex'), rule: rule.name, at: rule.at };
  fs.appendFileSync(o.report, `${A.runLine(mark)}\n`);   // one mark a report, its line before EVERY write (a second stage, after a close, too)
  const made = run('kubectl', A.ruleArgv(rule).create, { input: JSON.stringify(A.markedRule(rule, mark)), act: 'let the test namespace reach the service' });
  return A.ruleAddedRow(ruleNow(o, run, 'read the network rule back'), made);
}
/** the close's: only the rule this run made, by its exact name; gone is READ */
function removeRule(o, run) {
  const before = ruleNow(o, run, 'read the network rule at the close');
  if (before.state !== 'mine' && before.state !== 'changed') return A.ruleGoneRow(before, null);
  const d = run('kubectl', A.ruleArgv(before).del, { act: 'remove the network rule of the test namespace' });
  return A.ruleGoneRow(before, ruleNow(o, run, 'read the network rule after its removal'), d.ok ? '' : A.reasonOf(d), A.refused(d));
}
/** the fence's own messages, read from the tree's admission.yaml (its JSON form) */
function policyMessages() {
  try { const d = JSON.parse(fs.readFileSync(path.join(HERE, 'admission.yaml'), 'utf8')); return (d.items || [d]).filter((x) => x.kind === 'ValidatingAdmissionPolicy').flatMap((x) => ((x.spec || {}).validations || []).map((v) => v.message)).filter((m) => typeof m === 'string' && m.length > 8); } catch { return []; }
}
async function stepTokenProofs(o, run) {
  const fleet = readFleet(run, o.namespace), facts = fleet.facts || [], pair = testPair(fleet, o.namespace);
  if (pair.why) return noPair(o, pair);
  say(`token-proofs for ${o.id}:`, `  WRITE create a token of the service's account ${o.serviceNs}/${O.ACCOUNT}, 10 minutes (a TokenRequest: no object stays; the token is read in memory, written only into a private file this step removes, never printed)`,
    '  read  the proofs P6, P1–P5 and P7 AS that token (no impersonation), then impersonated again — compared row by row');
  if (!(await secondWord())) { append(o, [{ name: 'the second word', verdict: 'not given', words: 'nothing written' }]); return 3; }   // r8642 (1): a declined word is no pass
  scratch = makeScratch();
  const view = run('kubectl', ['config', 'view', '--minify', '--raw', '-o', 'json'], { act: 'read the current context\'s cluster' });
  const tok = run('kubectl', A.tokenArgv(o.serviceNs), { act: 'create the service\'s short-lived token' });
  const cfg = A.tokenConfigOf(view, tok);
  if (!cfg.ok) { append(o, [{ name: 'the token', verdict: cfg.verdict, words: cfg.why }]); return 1; }
  const file = scratch.file('k7-kubeconfig.json', cfg.text);
  const names = recordNames(facts, o.id), proofs = O.proofsOf({ id: o.id, ns: o.namespace, serviceNs: o.serviceNs, held: pair.held.deployment });
  const asToken = A.proofRows(proofs, proofs.map((p) => run('kubectl', A.asTokenArgv(p.argv, file), { input: p.input, act: `proof ${p.name} as the token` })), { names, serviceNs: o.serviceNs, policyMessages: policyMessages() });
  const impersonated = A.proofRows(proofs, proofs.map((p) => run('kubectl', p.argv, { input: p.input, act: `proof ${p.name} impersonated` })), { names, serviceNs: o.serviceNs, policyMessages: policyMessages() });
  scratch.remove(); scratch = null;
  const rows = A.sameViewRows(impersonated, asToken);
  append(o, rows);
  return rows.some((r) => r.verdict !== 'equal') ? 1 : 0;
}
async function stepWatch(o, run) {
  const fleet = readFleet(run, o.namespace), facts = fleet.facts || [], pair = testPair(fleet, o.namespace);
  if (pair.why) return noPair(o, pair);
  const user = pair.held.who, who = pair.held.who;
  let pressAt = null, releasedAt = null, stopAt = null, backAt = null;
  const podReads = { reads: 0, unread: 0 };   // r10489 (3): a pod list not read is counted and said, never an empty one
  const rule = A.ruleRow('watch', ruleNow(o, run, 'read the network rule before the press'));
  append(o, [rule]);   // 主开发 r15122 (3): said before the press — without it a press may meet nobody
  counts.presses++;
  say(`PRESS NOW: open the page of the workspace ${pair.held.release} and press «Update». The kit watches, read-only, for up to ${o.watchMinutes} min.`);
  await waitUntilAsync(() => {
    const read = readPods(run, o.namespace, user), pods = read || [], t = A.podTimesOf(pods, { id: o.id });
    podReads.reads++; if (read === null) podReads.unread++;
    if (stopAt === null) stopAt = t.stopAt;
    if (backAt === null && t.backAt !== null) backAt = t.backAt;
    if (pressAt === null) {
      const pod = M.livePods(pods).find((x) => x && x.metadata) || null;   // B-0a39 (D) follow (r10412): the watch's read of the press too — never an ended pod's
      const f = pod ? run('kubectl', O.flagReadArgv({ pod: pod.metadata.name, ns: o.namespace }), { act: 'read the pod\'s flag' }) : null;
      if (f && f.ok) pressAt = A.pressAtOf(f.stdout, o.id);
    }
    if (releasedAt === null) {   // the service's own line, read every pass until it is seen (bounded: its last 200 lines)
      const lg = run('kubectl', O.logArgv(o.serviceNs), { act: 'read the service\'s log' });
      const line = lg.ok ? O.serviceLogOf(lg.stdout).lines.find((l) => l.endsWith(` released ${who} ${o.id}`)) : null;
      if (line) releasedAt = Date.parse(line.slice(0, 24));
    }
    return { done: backAt !== null && pressAt !== null };
  }, { deadlineMs: o.watchMinutes * 60000, everyMs: 2000 });
  counts.questions++;
  const page = await askLine('did the page say it was restarting BEFORE it stopped? type yes or no:');
  const rows = A.measureRows({ pressAt, releasedAt, stopAt, backAt, pageSaid: page === 'yes' || page === 'no' ? page : null, podReads }).slice(1);
  append(o, rows);
  return [rule, ...rows].every((r) => A.passed(r.verdict)) ? 0 : 1;   // r8642 (1): «not seen», «not answered» — no pass
}
async function stepClose(o, run) {
  const bn = A.testBindingName(o.namespace);
  const own = {   // 主开发 r8664 (2): the test binding REMOVED by its exact name, in the close's printed plan — after the close whatever it did, and
    // offered even when the close's own plan has a refusal: a half-done or failed run still has a road to remove it
    first: false, always: true,
    plan: [`  WRITE remove the fence's binding in the test namespace: ValidatingAdmissionPolicyBinding ${bn} (by its exact name; the people's binding untouched)`, A.ruleGonePlan(markOf(o))],
    act: () => {
      const d = run('kubectl', A.testBindingArgv(o.namespace).del, { act: 'remove the fence\'s test binding' });
      const back = run('kubectl', A.testBindingArgv(o.namespace).get, { act: 'read the test binding back' });
      return [A.testBindingGone(d, back, o.namespace), removeRule(o, run)];   // 主开发 r15122 (4): the network rule too, whatever the binding's removal said
    },
  };
  return wrapped(o, run, 'close.mjs', ['--namespace', o.namespace, '--service-namespace', o.serviceNs, '--clear', ...o.pass.flatMap((n) => ['--pass-env', n])], () => {
    const st = readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs }), t = targetPresence(run, o.namespace, O.PRESETS_NAME);
    return [
      { name: 'the service at zero', verdict: A.stands(0, replicas(st)), words: st.service === false ? `no service stands in ${o.serviceNs}` : st.serviceReplicas === null ? 'not read' : `${st.serviceReplicas} replica(s)` },
      { name: 'the access rule and its binding gone', verdict: A.stands(false, st.role, st.binding), words: `the rule ${said(st.role)}, its binding ${said(st.binding)}` },
      { name: 'the target gone, as the pods read it', verdict: A.stands(false, t), words: `a target in the presets' key ${O.PRESETS_KEY}: ${said(t)}` },
      A.wayOutGoneRow(O.wayOutFound(run('kubectl', O.wayOutReads(o.serviceNs).rules, { act: 'read the service\'s way out after the close' })), o.serviceNs),   // 主开发 r15152, step two
    ];
  }, own);
}
async function stepReport(o) {
  const text = fs.readFileSync(o.report, 'utf8'), lines = A.summaryLines(text, counts);   // this step's own command counted too
  say(...lines);
  fs.appendFileSync(o.report, ['## summary', '', ...lines.map((l) => `- ${l}`), ''].join('\n') + '\n');
  return lines[0] === A.ALL_PASSED ? 0 : 1;   // r8670 (a should): «report» ends 0 only when its first line says all passed
}
/** A WRITE STEP: the wrapped command's plan (no --yes) printed whole, the typed second word, then --yes --plan-sha on EXACTLY that
 *  plan; what stands after it judged by `judge` (read from the live objects) */
async function wrapped(o, run, script, args, judge, own = null) {   // own (主开发 r8664, r15122): the kit's OWN writes — { plan: [lines], act: () => rows, first: before the wrapped writes (else after them), always: offered even when the wrapped plan has a refusal }
  const plan = await command(script, args), digest = A.digestOf(plan.out), planOk = plan.code === 0 && !!digest, pre = [];
  if (stopSent || plan.signal || plan.code === 130) { say(`INTERRUPTED: the ${script} plan was not finished: nothing is written, and no section goes into the report`); return 130; }
  if (!planOk) {
    pre.push({ name: `the ${script} plan`, verdict: A.DIFFERS, words: plan.code !== 0 ? `its plan has a refusal (exit ${plan.code}): ${A.wordsOf(A.refusalsOf(plan.out))}` : 'its plan printed no digest' });
    if (!(own && own.always)) { append(o, pre); return 1; }
    say(`the ${script} plan has a refusal: only the kit's own writes below are offered`);
  }
  if (own) say(...own.plan);
  if (!(await secondWord())) { append(o, [...pre, { name: 'the second word', verdict: 'not given', words: 'nothing written' }]); return 3; }   // r8642 (1): a declined word is no pass
  if (own && own.first) stopSays = `what the kit's own lines of the plan above write may stand — run «close» with this report (${o.report}): it removes them. Where that report is lost, by hand: ${own.stands}`;
  const ownBefore = own && own.first ? own.act() : [];
  if (ownBefore.length) await tick();   // a stop that came during the kit's own writes ends the step here, whatever their rows say and before the wrapped ones (the report holds the rule's mark: «report» names it, «close» removes it)
  if (!planOk || ownBefore.some((r) => !A.passed(r.verdict))) { const rows = [...pre, ...ownBefore, ...(own && !own.first ? own.act() : [])]; append(o, rows); return 1; }   // one of the kit's own writes failed: nothing of the wrapped command runs
  const act = await command(script, [...args, '--yes', '--plan-sha', digest]);
  const rows = [...ownBefore, { name: `the ${script} writes`, verdict: act.code === 0 ? A.AS_EXPECTED : A.DIFFERS, words: A.wordsOf((act.out.trim().split('\n').reverse().find((l) => /^(STAGED|OPEN|CLOSED|STOPPED|NOTHING WRITTEN|NOTHING STOOD|INTERRUPTED)/.test(l)) || `exit ${act.code}`), A.ROW_LONG), max: A.ROW_LONG }];
  if (stopSent && !act.signal && act.code !== 130) say(`INTERRUPTED (${stopSent}): the ${script} writes had ended when the stop came; what stands after them was not read`);
  if (stopSent || act.signal || act.code === 130) { if (own && !own.first) rows.push(...own.act()); append(o, rows); return 130; }
  if (!stopSays) stopSays = `the ${script} writes ended (exit ${act.code}), but what stands after them was not judged and no section of it is in the report — run «close» with this report (${o.report}): it takes away what may stand`;
  if (act.code === 0 || (own && own.always)) rows.push(...(await judge()));   // the close: what stands is read however its command ended (1 where nothing stood, or the way out still does), a stop apart
  if (own && !own.first) rows.push(...own.act());   // after the wrapped writes, whatever they did (the close's two removals: a half-done run still removes what the kit made)
  append(o, rows);
  return act.code === 0 && rows.every((r) => A.passed(r.verdict)) ? 0 : 1;
}

async function main() {
  let o;
  try { o = parse(process.argv.slice(2)); } catch (e) { say(String(e.message), USAGE); process.exit(2); }
  if (o.step === 'read') {
    if (fs.existsSync(o.report)) { say(`the report ${o.report} stands: name a new file (a report is never overwritten)`); process.exit(2); }
    fs.writeFileSync(o.report, A.reportHead({ ns: o.namespace, serviceNs: o.serviceNs, at: Date.now() }).join('\n') + '\n', { flag: 'wx', mode: 0o644 });
  } else if (!reportBegun(o.report)) { say(`the report ${o.report} was not begun by the «read» step: run «read» first`); process.exit(2); }
  else if (WRITE_STEPS.includes(o.step)) {   // 主开发 r8642 (2): a STOP from the read stops what follows — and so does a read never judged, or one of another namespace
    const g = A.readGateOf(fs.readFileSync(o.report, 'utf8'), o.namespace, o.serviceNs);
    if (!g.ok) { say(`REFUSED: ${g.why}`); process.exit(2); }
  } else if (o.step !== 'report') {   // r8670 (shoulds): the close never in the people's own namespace, nor on a report begun for another one — and never held by a STOP; the proofs and the watch the same (主开发 r15163 (b)): they read the service in the namespace named
    const g = o.namespace === O.USERS_NS ? { ok: false, why: `${o.namespace}: the chart's own namespace for people's workspaces — the kit never runs there` } : A.readGateOf(fs.readFileSync(o.report, 'utf8'), o.namespace, o.serviceNs);
    if (!g.ok && !/the read named STOP|holds no «read» section/.test(g.why)) { say(`REFUSED: ${g.why}`); process.exit(2); }
  }
  if (o.step === 'report') process.exit(await stepReport(o));
  const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000 });
  const steps = { read: stepRead, stage: stepStage, open: stepOpen, proofs: stepProofs, 'token-proofs': stepTokenProofs, watch: stepWatch, close: stepClose };
  const code = await steps[o.step](o, run);
  for (const n of run.notes) say(n);
  process.exit(code);
}
main().catch((e) => { lastWords(`\nSTOPPED: ${P.shown(String(e && e.message), 200)}\n${stopSays ? `STOPPED: ${stopSays}\n` : ''}`, outGone); if (scratch) scratch.remove(); process.exit(1); });   // its own line: a fault may come behind a prompt
