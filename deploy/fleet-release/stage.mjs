#!/usr/bin/env node
// THE OWNER's STAGE COMMAND (row B-079b K5's runners, part R1; lane bl-jobs; 主开发 r7245 / r7254; the design memo of round 3,
// «ownerStepsEachUpdate» (a)–(d) and «howTheRoadArrives» (2)). A THIN runner: it reads the fleet's FACTS with the owner's own
// rights, hands them to the PURE plan (src/fleet-stage-plan.js) and runs ONLY the plan's argument arrays, through the one child
// seam (./runner.mjs). It writes nothing until the owner's SECOND word: the plan is printed first, and a writing act runs only
// with --yes on the same line. The closing block — what stands, read again — is printed at EVERY exit, a failure's and an
// interruption's too (which act was in flight, said). Every act on a cluster is the owner's own hand: no lane, gate or suite
// runs this against one (scripts/test-fleet-stage.mjs runs it against fake programs).
// R2 brings the open (the record, the access rule, the proofs, the service, the target), close and the by-hand verbs.
import crypto from 'node:crypto';
import { childEnv, makeRun, makeScratch, leftovers, waitUntilAsync, tick } from './runner.mjs';
import { P, M, readFleet, readFacts, readPods, podWords, readStanding } from './facts.mjs';

const USAGE = `usage: stage.mjs --id <target id> --chart <path> [--set key=value …] --prove <release>[,<release>…] [--side-objects-reviewed] [--yes]
       stage.mjs --adopt --chart <path> --url <the release service's origin> [--yes]
  --namespace <ns>          the users' namespace (default fleet-users)
  --pass-env <NAME>         pass one more environment NAME to helm and kubectl (names only; they run with a SHORT list)
  --pod-wait-minutes <n>    how long a proving pod may take to come back (default 10)
  --timeout-seconds <n>     each helm or kubectl call's own limit (default 120)
  --yes                     the second word: run the WRITE acts the printed plan lists (without it nothing is written)
The seed of --adopt is written only into a private folder (the user's runtime folder, else the temp folder; mode 0700, the file
0600), handed to helm by -f and removed at every exit; a folder of this command's prefix left by a hard stop is NAMED at the next
start, never removed by this command.`;

function parse(argv) {
  const o = { namespace: 'fleet-users', sets: [], prove: [], pass: [], podWaitMinutes: 10, timeoutSeconds: 120, yes: false, adopt: false, reviewed: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--id') o.id = val(); else if (a === '--chart') o.chart = val(); else if (a === '--namespace') o.namespace = val();
    else if (a === '--set') o.sets.push(val()); else if (a === '--prove') o.prove.push(...val().split(',').filter(Boolean));
    else if (a === '--pass-env') o.pass.push(val()); else if (a === '--url') o.url = val();
    else if (a === '--pod-wait-minutes') o.podWaitMinutes = Number(val()); else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val());
    else if (a === '--side-objects-reviewed') o.reviewed = true; else if (a === '--adopt') o.adopt = true; else if (a === '--yes') o.yes = true;
    else if (a === '--help' || a === '-h') o.help = true; else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  if (!(o.podWaitMinutes > 0 && o.podWaitMinutes <= 120) || !(o.timeoutSeconds > 0 && o.timeoutSeconds <= 1800)) throw new Error('a wait or a timeout out of its range');
  return o;
}

const out = (l) => process.stdout.write(l + '\n');
let inFlight = null, scratch = null, ctx = null;
function closing(why) {
  if (why) out(why);
  if (!ctx) return;
  const fleet = readFleet(ctx.run, ctx.o.namespace), st = readStanding(ctx.run, { namespace: ctx.o.namespace });
  for (const l of P.closingBlock({ releases: fleet.facts.map((f) => ({ release: f.release, paused: f.paused, builtFor: f.builtFor })), ...st, target: null })) out(l);
}
function finish(code, why) {
  try { closing(why); if (ctx) for (const n of ctx.run.notes) out(n); } finally { if (scratch) scratch.remove(); }
  process.exit(code);
}
// a signal is handled at the command's next turn (between two acts, or in a wait): the act it came during cannot be known then —
// the last act BEGUN is said (a child the terminal's own interrupt stopped is said by stoppedBy, with its act)
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => finish(130, `INTERRUPTED (${sig}) — the last act begun: ${inFlight || 'no act'}; the closing block is read again below`));

async function main() {
  let o;
  try { o = parse(process.argv.slice(2)); } catch (e) { out(String(e.message)); out(USAGE); process.exit(2); }
  if (o.help) { out(USAGE); process.exit(0); }
  for (const d of leftovers()) out(`a private folder of an earlier run, left by a hard stop: ${d} (not removed by this command — look, then remove it by hand)`);
  const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000, onAct: (a) => { inFlight = a; } });
  ctx = { run, o };
  const fleet = readFleet(run, o.namespace);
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
  if (!r.ok || typeof man !== 'string') return { why: `its dry run could not be read${r.words ? ` — ${r.words}` : ''}` };
  const m = M.manifestObjects(man);
  return m.unread ? { why: `${m.unread} document(s) of its dry run had no kind or name` } : { objects: m.objects };
}
function storedObjects(run, namespace, release) {
  const r = run('helm', ['get', 'manifest', release, '-n', namespace], { act: `read ${release}'s stored manifest` });
  if (!r.ok) return { why: `its stored manifest could not be read${r.words ? ` — ${r.words}` : ''}` };
  const m = M.manifestObjects(r.stdout);
  return m.unread ? { why: `${m.unread} document(s) of its stored manifest had no kind or name` } : { objects: m.objects };
}
const diffWords = (name, d) => [
  `  diff ${P.shown(name)}: ${d.template ? 'the pod template changes (held: nothing running moves)' : 'no template change'}${d.side.length ? `; ${d.side.length} side object(s): ${d.side.map((x) => `${x.kind}/${P.shown(x.name)} ${x.change}`).join(', ')}` : ''}`,
  ...d.refusedObjects.map((x) => `  REFUSED ${P.shown(name)}: ${x.kind}/${P.shown(x.name)} ${x.change} — a person's volume or the workload's kind is never staged`),
  ...d.removedKeys.map((x) => `  REFUSED ${P.shown(name)}: the Secret key ${P.shown(x.key)} of ${P.shown(x.secret)} is gone from the render while the running template names it (staging only adds keys)`),
];

async function stage(o, run, fleet) {
  let pre, acts;
  try { pre = P.preflight(fleet.facts, { id: o.id, proving: o.prove }); } catch (e) { finish(2, String(e.message)); }
  const staged = new Set(Object.values(pre.classes).flat()), lines = [], diffRefused = [];
  for (const f of fleet.facts.filter((x) => staged.has(x.release))) {
    let argv; try { argv = P.stageArgv({ release: f.release, namespace: o.namespace, chart: o.chart, id: o.id, sets: o.sets }); } catch (e) { finish(2, String(e.message)); }
    const s = storedObjects(run, o.namespace, f.release), r = s.why ? s : dryObjects(run, argv, f.release);
    if (s.why || r.why) { diffRefused.push(f.release); lines.push(`  REFUSED ${P.shown(f.release)}: ${s.why || r.why}`); continue; }
    const d = P.diffOf({ stored: s.objects, rendered: r.objects, secretRefs: M.storedSecretRefs(s.objects) }, { sideReviewed: o.reviewed });
    lines.push(...diffWords(f.release, d));
    if (!d.ok) { diffRefused.push(f.release); if (d.needsSideReview && !o.reviewed) lines.push(`  ${P.shown(f.release)}: its side objects go live AT ONCE under the running pod — read them, then add --side-objects-reviewed`); }
  }
  try { acts = P.stageActs({ id: o.id, releases: fleet.facts.filter((x) => staged.has(x.release) && !diffRefused.includes(x.release)), proving: pre.proving.filter((p) => !diffRefused.includes(p)), chart: o.chart, sets: o.sets }); } catch (e) { finish(2, String(e.message)); }
  for (const l of [...P.planLines({ id: o.id, pre, acts }), ...lines]) out(l);
  if (!pre.ok || diffRefused.length) finish(1, 'NOTHING WRITTEN: the plan above has a refusal');
  if (!o.yes) finish(0, 'NOTHING WRITTEN: add --yes to run the WRITE acts above');
  const byName = new Map(fleet.facts.map((f) => [f.release, f]));
  for (const a of acts) {
    await tick();   // a signal that came during the last act is handled before the next
    const f = byName.get(a.release), user = f.deployment.replace(/^vibespace-/, '');
    if (a.act === 'skip') { out(`  skip ${P.shown(a.release)} (${a.why})`); continue; }
    if (a.act === 'stage' || a.act === 'release') {
      const prog = a.act === 'stage' ? 'helm' : 'kubectl', r = run(prog, a.argv, { act: `${a.act} ${a.release}` });
      stoppedBy(r);
      if (!r.ok) finish(1, `STOPPED at ${a.act} ${P.shown(a.release)}${r.words ? ` — ${r.words}` : ''}: nothing after it was run`);
      out(`  ran ${a.act} ${P.shown(a.release)} (the tool's exit — what stands is read from the live object next)`); continue;   // r7262 (1): an outcome is said only from the LIVE object
    }
    if (a.act === 'readBack') {
      const b = P.readBack(readFacts(run, o.namespace, { name: a.release, status: 'deployed' }), o.id);
      if (!b.ok) finish(1, `STOPPED at the read-back of ${P.shown(a.release)}: ${b.why}`);
      out(`  read back ${P.shown(a.release)}: ${b.why}`); continue;
    }
    if (a.act === 'awaitReady' || a.act === 'readPodBuiltFor') {
      const w = await waitUntilAsync(() => {
        const pods = readPods(run, o.namespace, user) || [], words = pods.map(podWords);
        return { done: words.some((x) => x.ready && x.builtFor === o.id), reason: (words.find((x) => x.reason) || {}).reason || null };
      }, { deadlineMs: o.podWaitMinutes * 60000, everyMs: 5000 });
      if (!w.ok) finish(1, `STOPPED: the proving pod of ${P.shown(a.release)} did not come back on ${P.shown(o.id, 40)} in ${o.podWaitMinutes} min${w.last && w.last.reason ? ` (the kubelet says ${w.last.reason})` : ''} — no other release was touched`);
      out(`  ${a.act === 'awaitReady' ? 'back' : 'built for'} ${P.shown(a.release)}: ${P.shown(o.id, 40)}`);
    }
  }
  finish(0, `STAGED: every listed release held for ${P.shown(o.id, 40)}; nothing opened yet (the open is the next command)`);
}

async function adopt(o, run, fleet) {
  const plan = [], refused = [];
  for (const f of fleet.facts) {
    if (f.revisionStatus !== 'deployed') { refused.push(`${P.shown(f.release)}: its last revision is not deployed`); continue; }
    if (f.adopted) { plan.push({ f, skip: 'already adopted' }); continue; }
    if (!f.overrideFile) { plan.push({ f, skip: 'no override file: it stays on the by-hand road' }); continue; }
    if (f.hasKey) { refused.push(`${P.shown(f.release)}: a key stands but the release is not adopted — rekey it (R2) or adopt it by hand`); continue; }
    plan.push({ f });
  }
  out(`adopt: ${plan.filter((x) => !x.skip).length} release(s) to adopt, ${plan.filter((x) => x.skip).length} skipped, ${refused.length} refused`);
  for (const x of plan) out(x.skip ? `  skip ${P.shown(x.f.release)} (${x.skip})` : `  WRITE adopt ${P.shown(x.f.release)} (the new chart, HELD, its road's field from a private values file; nothing restarts)`);
  for (const r of refused) out(`  REFUSED ${r}`);
  if (refused.length) finish(1, 'NOTHING WRITTEN: the plan above has a refusal');
  scratch = makeScratch();
  for (const x of plan.filter((y) => !y.skip)) {
    await tick();
    let file, argv;
    try {
      file = scratch.file(`${x.f.release}.json`, P.seedValuesText({ url: o.url, key: crypto.randomBytes(32).toString('base64') }));
      argv = P.adoptArgv({ release: x.f.release, namespace: o.namespace, chart: o.chart, valuesFile: file });
    } catch (e) { finish(2, String(e.message)); }
    const s = storedObjects(run, o.namespace, x.f.release), r = s.why ? s : dryObjects(run, argv, x.f.release);
    if (s.why || r.why) finish(1, `REFUSED ${P.shown(x.f.release)}: ${s.why || r.why}`);
    const ok = P.adoptDiffOk(P.diffOf({ stored: s.objects, rendered: r.objects, secretRefs: M.storedSecretRefs(s.objects) }, { sideReviewed: true }), { deployment: x.f.deployment });
    if (!ok.ok) finish(1, `REFUSED ${P.shown(x.f.release)}: its adopt would change more than the hold, the road's field and the egress entry (${ok.template ? 'the pod template' : ok.extra.map((e) => P.shown(e, 80)).join(', ')})`);
    if (!o.yes) continue;
    const u = run('helm', argv, { act: `adopt ${x.f.release}` });
    stoppedBy(u);
    if (!u.ok) finish(1, `STOPPED at adopt ${P.shown(x.f.release)}${u.words ? ` — ${u.words}` : ''}`);
    const b = readFacts(run, o.namespace, { name: x.f.release, status: 'deployed' });
    if (b.paused !== true || b.updatedReplicas !== b.replicas) finish(1, `STOPPED: ${P.shown(x.f.release)} read back ${b.paused !== true ? 'not held' : 'with a pod restarting'}`);
    out(`  adopted ${P.shown(x.f.release)}: held, nothing restarted`);
  }
  finish(0, o.yes ? 'ADOPTED: every listed release held with its road' : 'NOTHING WRITTEN: add --yes to run the WRITE acts above (each dry run was accepted)');
}

main().catch((e) => finish(1, `STOPPED: ${P.shown(String(e && e.message), 200)}`));
