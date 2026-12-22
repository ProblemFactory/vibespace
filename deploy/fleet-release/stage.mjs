#!/usr/bin/env node
// THE OWNER's STAGE COMMAND (row B-079b K5's runners, part R1; lane bl-jobs; 主开发 r7245 / r7254; the design memo of round 3,
// «ownerStepsEachUpdate» (a)–(d) and «howTheRoadArrives» (2)). A THIN runner: it reads the fleet's FACTS with the owner's own
// rights, hands them to the PURE plan (src/fleet-stage-plan.js) and runs ONLY the plan's argument arrays, through the one child
// seam (./runner.mjs). It writes nothing until the owner's SECOND word: the plan is printed first, and a writing act runs only
// with --yes on the same line. The closing block — what stands, read again — is printed at EVERY exit, a failure's and an
// interruption's too (which act was in flight, said). Every act on a cluster is the owner's own hand: no lane, gate or suite
// runs this against one (scripts/test-fleet-stage.mjs runs it against fake programs).
// R2 brings the open (the record, the access rule, the proofs, the service, the target), close and the by-hand verbs.
// THE CURE ROUND (主开发 r7313): the seed's folder goes on EVERY exit (the process's own exit event too, an uncaught error and a
// closed output included); a tick and a stop check before every write that follows reads; the adopt judges every release's facts
// (an unread one refuses), dry run and difference BEFORE its first write, and reads its outcome from the LIVE workload.
// THE TARGET BUILDER (主开发 r7760 (1c)): a stage takes the target's words — the days to the deadline, the minutes, a reason file —
// builds the target the pod's own reader takes (src/fleet-open-plan.js targetFrom), prints it in the plan and WRITES its file once
// the staging is done; the open takes that file as written. A file that already stands is kept when its words are the same (a
// re-run: its deadline stays), else refused before anything is read: a target file is never overwritten, nobody writes it by hand.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { childEnv, makeRun, makeScratch, leftovers, waitUntilAsync, tick, planDigest, PLAN_SHA_RE, lastWords } from './runner.mjs';
import { P, M, O, readFleet, readFacts, readPods, podWords, readStanding } from './facts.mjs';

const USAGE = `usage: stage.mjs --id <target id> --chart <path> [--set key=value …] --prove <release>[,<release>…]
                --deadline-days <n> --reason-file <reason.json> [--minutes <n>] [--contact <words>] [--app-floor <x.y.z>]
                [--target-out <file>] [--side-objects-reviewed] [--yes]
       stage.mjs --adopt --chart <path> --url <the release service's origin> [--yes]
  --namespace <ns>          the users' namespace (default fleet-users)
  --pass-env <NAME>         pass one more environment NAME to helm and kubectl (names only; they run with a SHORT list)
  --pod-wait-minutes <n>    how long a proving pod may take to come back (default 10)
  --timeout-seconds <n>     each helm or kubectl call's own limit (default 120)
  --yes                     the second word: run the WRITE acts the printed plan lists (without it nothing is written)
THE TARGET the open takes is WRITTEN by the stage once its staging is done (default target-<id>.json in this folder; printed in
the plan first): the deadline --deadline-days whole days from now, the reason file JSON { "en": …, "zh": …, "ja": … } («en»
required), --minutes the outage the page names. A file that already stands is kept when its words are the same, else refused.
The seed of --adopt is written only into a private folder (the user's runtime folder, else the temp folder; mode 0700, the file
0600), handed to helm by -f and removed at every exit; a folder of this command's prefix left by a hard stop is NAMED at the next
start, never removed by this command.`;

function parse(argv) {
  const o = { namespace: O.USERS_NS, sets: [], prove: [], pass: [], podWaitMinutes: 10, timeoutSeconds: 120, yes: false, adopt: false, reviewed: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--id') o.id = val(); else if (a === '--chart') o.chart = val(); else if (a === '--namespace') o.namespace = val();
    else if (a === '--set') o.sets.push(val()); else if (a === '--prove') o.prove.push(...val().split(',').filter(Boolean));
    else if (a === '--pass-env') o.pass.push(val()); else if (a === '--url') o.url = val();
    else if (a === '--pod-wait-minutes') o.podWaitMinutes = Number(val()); else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val());
    else if (a === '--side-objects-reviewed') o.reviewed = true; else if (a === '--adopt') o.adopt = true; else if (a === '--yes') o.yes = true;
    else if (a === '--deadline-days') o.days = Number(val()); else if (a === '--minutes') o.minutes = Number(val()); else if (a === '--reason-file') o.reasonFile = val();
    else if (a === '--contact') o.contact = val(); else if (a === '--app-floor') o.appFloor = val(); else if (a === '--target-out') o.targetOut = val();
    else if (a === '--plan-sha') { o.planSha = val(); if (!PLAN_SHA_RE.test(o.planSha)) throw new Error('--plan-sha: the 16-hex digest a plan-only run printed'); }
    else if (a === '--help' || a === '-h') o.help = true; else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  if (!(o.podWaitMinutes > 0 && o.podWaitMinutes <= 120) || !(o.timeoutSeconds > 0 && o.timeoutSeconds <= 1800)) throw new Error('a wait or a timeout out of its range');
  if (!o.adopt && !o.help && (o.days === undefined || !o.reasonFile)) throw new Error('--deadline-days and --reason-file: the stage writes the target the open takes (nobody writes it by hand)');
  return o;
}
/** r7935 (7): a path as the shell takes it whole (single quotes; a quote inside closed and reopened) */
const shq = (p) => `'${String(p).replace(/'/g, "'\\''")}'`;
/** a file's first `max` bytes + 1 (a file over its bound is said so, never read whole) → text, or null when it cannot be read */
function readBounded(file, max) {
  let fd = null;
  try { fd = fs.openSync(file, 'r'); const b = Buffer.alloc(max + 1), n = fs.readSync(fd, b, 0, max + 1, 0); return b.subarray(0, n).toString('utf8'); } catch { return null; } finally { if (fd !== null) fs.closeSync(fd); }
}
/** THE TARGET (r7760 (1c)), built BEFORE anything is read from the cluster: { text, file, kept } — or the run ends here, said */
function targetOf(o) {
  const reasonText = readBounded(o.reasonFile, O.REASON_FILE_MAX);
  if (reasonText === null) return { why: `the reason file ${P.shown(o.reasonFile, 120)} could not be read` };
  if (Buffer.byteLength(reasonText) > O.REASON_FILE_MAX) return { why: `the reason file is over ${O.REASON_FILE_MAX} bytes` };
  const b = O.targetFrom({ id: o.id, days: o.days, minutes: o.minutes, reasonText, contact: o.contact, appFloor: o.appFloor, now: Date.now() });
  if (!b.ok) return { why: b.why };
  const file = path.resolve(o.targetOut || `target-${o.id}.json`);
  if (!fs.existsSync(file)) return { text: b.text, file, kept: false };
  const k = O.targetKept(readBounded(file, O.TARGET_FILE_MAX), b.target);
  // a KEPT file is printed as the pod's own reader reads it (its judged fields: no control character reaches the screen)
  return k.ok ? { text: JSON.stringify(k.target, null, 2) + '\n', file, kept: true } : { why: `the target file ${P.shown(file, 160)}: ${k.why} — read it, then remove it or name another with --target-out (it is never overwritten)` };
}

// THE OUTPUT (r7313 M3): an output closed under the command (a pager quit, `| head`) is no crash past the closing — the rest, the
// closing block included, goes to the error stream, and the run ends through the closing like any stop
let outGone = false, ending = false;
const out = (l) => { if (ending) lastWords(l + '\n', outGone); else (outGone ? process.stderr : process.stdout).write(l + '\n'); };
let inFlight = null, scratch = null, ctx = null;
function closing(why) {
  if (why) out(why);
  if (!ctx) return;
  const fleet = readFleet(ctx.run, ctx.o.namespace), st = readStanding(ctx.run, { namespace: ctx.o.namespace });
  for (const l of P.closingBlock({ releases: fleet.facts.map((f) => ({ release: f.release, paused: f.paused, builtFor: f.builtFor, noDeployment: f.noDeployment, noUser: f.noUser })), ...st, target: null })) out(l);
}
function finish(code, why) {
  ending = true;
  try { closing(why); if (ctx) for (const n of ctx.run.notes) out(n); } finally { if (scratch) scratch.remove(); }
  process.exit(code);
}
// a signal is handled at the command's next turn (between two acts, or in a wait): the act it came during cannot be known then —
// the last act BEGUN is said (a child the terminal's own interrupt stopped is said by stoppedBy, with its act)
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => finish(130, `INTERRUPTED (${sig}) — the last act begun: ${inFlight || 'no act'}; the closing block is read again below`));
// THE SEED's FOLDER GOES ON EVERY EXIT (r7313 M3): the process's own exit event fires on process.exit AND on an uncaught error; the
// removal is synchronous and idempotent — no exit path keeps the folder, a thrown one included
process.on('exit', () => { if (scratch) scratch.remove(); });
process.stdout.on('error', () => { if (outGone) return; outGone = true; finish(1, `the output closed under the command (its reader went away) — the last act begun: ${inFlight || 'no act'}; the closing block follows on the error stream`); });
/** r7313 S1: THE TURN BEFORE A WRITE — a signal that came during the reads before it (sent to this command alone, its child
 *  untouched) is handled in this turn, and its handler ENDS the run there (finish exits): no act starts after a stop. (r7393 (7):
 *  a «stop pending» check after it could never be reached, so there is none.) */
async function beforeWrite() { await tick(); }

async function main() {
  let o;
  try { o = parse(process.argv.slice(2)); } catch (e) { out(String(e.message)); out(USAGE); process.exit(2); }
  if (o.help) { out(USAGE); process.exit(0); }
  for (const d of leftovers()) out(`a private folder of an earlier run, left by a hard stop: ${d} (not removed by this command — look, then remove it by hand)`);
  if (!o.adopt) { o.target = targetOf(o); if (o.target.why) { out(`the target: ${o.target.why}`); out('NOTHING READ, NOTHING WRITTEN'); process.exit(2); } }
  const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000, onAct: (a) => { inFlight = a; } });
  ctx = { run, o };
  const fleet = readFleet(run, o.namespace);
  await tick();   // r7313 S1: the terminal's interrupt during the reads ends the run HERE, said as INTERRUPTED — never as a refusal of what it cut
  stoppedBy(fleet);
  if (!fleet.ok) finish(1, `the releases could not be read${fleet.words ? ` — ${fleet.words}` : ''}`);
  return o.adopt ? adopt(o, run, fleet) : stage(o, run, fleet);
}
/** a child the owner's own interrupt stopped: the run ends here, said (which act was in flight) */
const stoppedBy = (r) => { if (r && r.interrupted) finish(130, `INTERRUPTED (${r.interrupted}) during: ${inFlight || 'no act'} — the closing block is read again below`); };

/** a server dry run's manifest → its objects, or a refusal. NOT --hide-secret: it leaves the Secrets out of the manifest, and the
 *  plan's add-only rule for Secret keys needs the render's keys. The dry run's text — like the stored manifest, which carries the
 *  same Secrets — stays in this process's memory: cut into kinds, names, key names and digests, never printed, never written. */
function dryObjects(run, argv, release) {
  const r = run('helm', [...argv, '--dry-run=server', '-o', 'json'], { act: `the dry run of ${release}` });
  let man = null; try { man = JSON.parse(r.stdout).manifest; } catch { /* unread */ }
  if (!r.ok || typeof man !== 'string') return { why: `its dry run could not be read${r.words ? ` — ${r.words}` : ''}`, interrupted: r.interrupted };
  const m = M.manifestObjects(man);
  return m.unread ? { why: `${m.unread} document(s) of its dry run not read (no kind or name, an object named twice, or a claim it mounts whose name could not be read)` } : { objects: m.objects };
}
function storedObjects(run, namespace, release) {
  const r = run('helm', ['get', 'manifest', release, '-n', namespace], { act: `read ${release}'s stored manifest` });
  if (!r.ok) return { why: `its stored manifest could not be read${r.words ? ` — ${r.words}` : ''}`, interrupted: r.interrupted };
  const m = M.manifestObjects(r.stdout);
  return m.unread ? { why: `${m.unread} document(s) of its stored manifest not read (no kind or name, an object named twice, or a claim it mounts whose name could not be read)` } : { objects: m.objects };
}
const diffWords = (name, d) => [
  `  diff ${P.shown(name)}: ${d.template ? 'the pod template changes (held: nothing running moves)' : 'no template change'}${d.side.length ? `; ${d.side.length} side object(s): ${d.side.map((x) => `${x.kind}/${P.shown(x.name)} ${x.change}`).join(', ')}` : ''}`,
  ...d.refusedObjects.map((x) => `  REFUSED ${P.shown(name)}: ${x.kind}/${P.shown(x.name)} ${x.change} — a person's volume or the workload's kind is never staged`),
  ...d.removedKeys.map((x) => `  REFUSED ${P.shown(name)}: the Secret key ${P.shown(x.key)} of ${P.shown(x.secret)} is gone from the render while the running template names it (staging only adds keys)`),
  ...(d.outside || []).map((x) => `  ${P.shown(name)}: the Secret ${P.shown(x)} is OUTSIDE the release — its running template names it, neither stream renders it (minted by hand): the stage neither renders nor removes it`),
];
/** r7313: a read-back right after an upgrade with no wait may meet a controller that has not yet observed the new generation —
 *  that one answer is read again, bounded (30 s, every 2 s); every other answer stands at once */
async function readBackLive(run, namespace, release, judge) {
  const w = await waitUntilAsync(() => { const b = judge(readFacts(run, namespace, { name: release, status: 'deployed' })); return { done: b.why !== 'not observed yet', b }; }, { deadlineMs: 30000, everyMs: 2000 });
  return w.last.b;
}

async function stage(o, run, fleet) {
  let pre, acts;
  try { pre = P.preflight(fleet.facts, { id: o.id, proving: o.prove }); } catch (e) { finish(2, String(e.message)); }
  const staged = new Set(Object.values(pre.classes).flat()), lines = [], diffRefused = [];
  for (const f of fleet.facts.filter((x) => staged.has(x.release))) {
    await tick();   // r7313 S1: a stop during the reads ends the run here (INTERRUPTED), before the next release is read
    let argv; try { argv = P.stageArgv({ release: f.release, namespace: o.namespace, chart: o.chart, id: o.id, sets: o.sets }); } catch (e) { finish(2, String(e.message)); }
    const s = storedObjects(run, o.namespace, f.release), r = s.why ? s : dryObjects(run, argv, f.release);
    stoppedBy(s); stoppedBy(r);
    if (s.why || r.why) { diffRefused.push(f.release); lines.push(`  REFUSED ${P.shown(f.release)}: ${s.why || r.why}`); continue; }
    const d = P.diffOf({ stored: s.objects, rendered: r.objects, secretRefs: M.storedSecretRefs(s.objects) }, { sideReviewed: o.reviewed });
    lines.push(...diffWords(f.release, d));
    if (!d.ok) { diffRefused.push(f.release); if (d.needsSideReview && !o.reviewed) lines.push(`  ${P.shown(f.release)}: its side objects go live AT ONCE under the running pod — read them, then add --side-objects-reviewed`); }
  }
  try { acts = P.stageActs({ id: o.id, releases: fleet.facts.filter((x) => staged.has(x.release) && !diffRefused.includes(x.release)), proving: pre.proving.filter((p) => !diffRefused.includes(p)), chart: o.chart, sets: o.sets }); } catch (e) { finish(2, String(e.message)); }
  const planLines = [...P.planLines({ id: o.id, pre, acts }), ...lines];
  for (const l of planLines) out(l);
  out(`THE TARGET the open takes — read it: ${o.target.file} (${o.target.kept ? 'KEPT as it stands: a re-run, its deadline stays' : 'WRITTEN once the staging is done'})`);
  for (const l of o.target.text.trimEnd().split('\n')) out(`    ${l}`);
  await tick();
  // K7: THE SECOND WORD ON EXACTLY THE PLAN READ — the digest of the plan's lines (the target's block aside: its deadline counts from
  // the run's own moment and it is no act); a --yes run handed --plan-sha of another plan ends here, nothing written
  const digest = planDigest(planLines);
  if (!o.yes) out(`the plan's digest: ${digest} (--yes --plan-sha ${digest} runs exactly this plan)`);
  else if (o.planSha && o.planSha !== digest) finish(1, `NOTHING WRITTEN: the plan changed since it was read (its digest now ${digest}, not ${o.planSha}) — read it again`);
  if (!pre.ok || diffRefused.length) finish(1, 'NOTHING WRITTEN: the plan above has a refusal');
  if (!o.yes) finish(0, 'NOTHING WRITTEN: add --yes to run the WRITE acts above');
  const byName = new Map(fleet.facts.map((f) => [f.release, f]));
  for (const a of acts) {
    await beforeWrite();   // a signal that came during the last act (or the reads before the first) is handled before the next act
    const f = byName.get(a.release), user = f.who;   // the release's user (its values): the chart names its pods by it
    if (a.act === 'skip') { out(`  skip ${P.shown(a.release)} (${a.why})`); continue; }
    if (a.act === 'stage' || a.act === 'release') {
      const prog = a.act === 'stage' ? 'helm' : 'kubectl', r = run(prog, a.argv, { act: `${a.act} ${a.release}` });
      stoppedBy(r);
      if (!r.ok) finish(1, `STOPPED at ${a.act} ${P.shown(a.release)}${r.words ? ` — ${r.words}` : ''}: nothing after it was run`);
      out(`  ran ${a.act} ${P.shown(a.release)} (the tool's exit — what stands is read from the live object next)`); continue;   // r7262 (1): an outcome is said only from the LIVE object
    }
    if (a.act === 'readBack') {
      const b = await readBackLive(run, o.namespace, a.release, (x) => P.readBack(x, o.id));
      if (!b.ok) finish(1, `STOPPED at the read-back of ${P.shown(a.release)}: ${b.why}`);
      out(`  read back ${P.shown(a.release)}: ${b.why}`); continue;
    }
    if (a.act === 'awaitReady' || a.act === 'readPodBuiltFor') {
      const tally = M.podWaitTally();   // r10412: the live pods' word; r10489 (3): each read counted — a list not read said, never an empty one
      const w = await waitUntilAsync(() => tally.read(readPods(run, o.namespace, user), o.id, podWords), { deadlineMs: o.podWaitMinutes * 60000, everyMs: 5000 });
      if (!w.ok) finish(1, tally.never() ? `STOPPED: whether the proving pod of ${P.shown(a.release)} came back is NOT READ in ${o.podWaitMinutes} min: ${tally.words()} — no other release was touched`
        : `STOPPED: the proving pod of ${P.shown(a.release)} did not come back on ${P.shown(o.id, 40)} in ${o.podWaitMinutes} min${tally.why(w.last)} — no other release was touched`);
      out(`  ${a.act === 'awaitReady' ? 'back' : 'built for'} ${P.shown(a.release)}: ${P.shown(o.id, 40)}`);
    }
  }
  // r7313 S5: the closing word is TRUE for the proving releases — released and rebuilt on the target, not held
  const proved = pre.proving.filter((p) => !diffRefused.includes(p));
  // THE TARGET's FILE, written once the staging is done (r7760 (1c)) — exclusive: a file that came meanwhile is never overwritten
  let wrote = 'kept as it stood';
  if (!o.target.kept) {
    try { fs.writeFileSync(o.target.file, o.target.text, { flag: 'wx', mode: 0o644 }); wrote = 'written'; } catch (e) { finish(1, `STAGED for ${P.shown(o.id, 40)}, but the target file ${o.target.file} was NOT written (${P.shown(e && e.code, 20)}) — run the stage again: the staged releases are skipped`); }
  }
  finish(0, `STAGED for ${P.shown(o.id, 40)}: ${proved.length ? `the proving release(s) ${proved.map((p) => P.shown(p)).join(', ')} released and rebuilt on it; ` : ''}every other listed release HELD; nothing opened yet. The target ${wrote}: ${o.target.file} — the open is the next command: open.mjs --id ${P.shown(o.id, 40)} --target-file ${shq(o.target.file)} --ceiling <n>/<minutes>|none --end-days <n>|none`);
}

async function adopt(o, run, fleet) {
  const plan = [], refused = [];
  for (const f of fleet.facts) {
    const c = P.adoptChoice(f);   // r7313 M1 / S3: every fact read first (an unread one refuses by name), the revision, the LIVE workload
    if (c.refused) refused.push(`${P.shown(f.release)}: ${c.refused}`); else plan.push({ f, skip: c.skip || null, as: c.as || null });
  }
  out(`adopt: ${plan.filter((x) => !x.skip).length} release(s) to adopt, ${plan.filter((x) => x.skip).length} skipped, ${refused.length} refused`);
  for (const x of plan) out(x.skip ? `  skip ${P.shown(x.f.release)} (${x.skip})` : `  WRITE adopt ${P.shown(x.f.release)} (the new chart, HELD, its road's field from a private values file; nothing restarts)`);
  for (const r of refused) out(`  REFUSED ${r}`);
  if (refused.length) finish(1, 'NOTHING WRITTEN: the plan above has a refusal');
  // r7393 (2): the closing word names the adopted, the skipped and the by-hand releases — never «every listed release»
  const words = (adopted) => P.adoptClosing({ adopted, skipped: plan.filter((y) => y.as === 'adopted').map((y) => y.f.release), byHand: plan.filter((y) => y.as === 'byHand').map((y) => y.f.release) });
  if (!plan.some((y) => !y.skip)) finish(0, words([]));
  scratch = makeScratch();
  // r7313 S2: EVERY release's dry run and difference is judged BEFORE the first write, as the stage does — never a half-done adopt
  // stopped by a later refusal; the seed file each dry run read is the one its write hands helm
  const todo = plan.filter((y) => !y.skip);
  for (const x of todo) {
    await tick();
    try {
      x.file = scratch.file(`${x.f.release}.json`, P.seedValuesText({ url: o.url, key: crypto.randomBytes(32).toString('base64') }));
      x.argv = P.adoptArgv({ release: x.f.release, namespace: o.namespace, chart: o.chart, valuesFile: x.file });
    } catch (e) { finish(2, String(e.message)); }
    const s = storedObjects(run, o.namespace, x.f.release), r = s.why ? s : dryObjects(run, x.argv, x.f.release);
    stoppedBy(s); stoppedBy(r);
    if (s.why || r.why) finish(1, `REFUSED ${P.shown(x.f.release)}: ${s.why || r.why} — NOTHING WRITTEN`);
    const d = P.diffOf({ stored: s.objects, rendered: r.objects, secretRefs: M.storedSecretRefs(s.objects) }, { sideReviewed: true });
    for (const sec of d.outside || []) out(`  ${P.shown(x.f.release)}: the Secret ${P.shown(sec)} is OUTSIDE the release (minted by hand): the adopt neither renders nor removes it`);
    const ok = P.adoptDiffOk(d, { deployment: x.f.deployment });
    if (!ok.ok) finish(1, `REFUSED ${P.shown(x.f.release)}: its adopt would change more than the hold, the road's field and the egress entry (${ok.template ? 'the pod template' : [...ok.extra, ...(d.removedKeys || []).map((k) => `the key ${k.key} of ${k.secret} removed`), ...(d.refusedObjects || []).map((k) => `${k.kind}/${k.name} ${k.change}`)].map((e) => P.shown(e, 80)).join(', ')}) — NOTHING WRITTEN`);
  }
  if (!o.yes) finish(0, 'NOTHING WRITTEN: add --yes to run the WRITE acts above (each dry run was accepted)');
  for (const x of todo) {
    await beforeWrite();   // r7313 S1: a stop sent during the dry runs (to this command alone) starts no write
    const u = run('helm', x.argv, { act: `adopt ${x.f.release}` });
    stoppedBy(u);
    if (!u.ok) finish(1, `STOPPED at adopt ${P.shown(x.f.release)}${u.words ? ` — ${u.words}` : ''}: nothing after it was run`);
    out(`  ran adopt ${P.shown(x.f.release)} (the tool's exit — what stands is read from the live workload next)`);
    const b = await readBackLive(run, o.namespace, x.f.release, P.adoptReadBack);   // r7313 S3: the LIVE workload, «not read» never «not held»
    if (!b.ok) finish(1, `STOPPED: ${P.shown(x.f.release)} read back ${b.why}`);
    out(`  adopted ${P.shown(x.f.release)}: ${b.why} (read from the live workload)`);
  }
  finish(0, words(todo.map((x) => x.f.release)));
}

main().catch((e) => finish(1, `STOPPED: ${String(e && e.message).slice(0, 200)}`));
