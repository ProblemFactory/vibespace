#!/usr/bin/env node
// THE OWNER's OPEN (row B-079b K5's runners, part R2; lane bl-jobs; 主开发 r7254 / r7393 / r7422; the design memo of round 3,
// «ownerStepsEachUpdate» (e)–(g)). The service still at 0: write the record and the service's code, the access rule and its
// binding from ONE list (the releases staged and held for the target, K4's renderer), run the proofs P1–P7 as the SERVICE's
// identity on one held release — any of P1–P6 wrong: the binding and the access rule are taken back by exact name, nothing more
// happens, and the command says the staged releases are released by hand — then, where a network rule closes the service's own
// calls, the ONE rule that lets it reach the cluster's API (主开发 r15152), the service to 1 and THE TARGET LAST. The plan
// is printed first; a writing act runs only with --yes; the closing block is read again at every exit. Every act on a cluster is
// the owner's own hand: no lane, gate or suite runs this against one (scripts/test-fleet-stage.mjs §8–§10 runs it against fake programs).
// The real server's way with impersonated dry runs is the owner's acceptance step (admission-proofs.md, «once, at acceptance»).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { childEnv, makeRun, waitUntilAsync, tick, PLAN_SHA_RE, lastWords } from './runner.mjs';
import { P, O, A, readFleet, readStanding, readHolders, readWayOut, targetPresence } from './facts.mjs';
import { frame } from './command.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), NO_ANSWER = 'no answer of the server';
const USAGE = `usage: open.mjs --id <target id> --target-file <the target, JSON> [--prove-on <release>] [--yes [--plan-sha <the digest its plan printed>]]
  --namespace <ns>            the users' namespace (default fleet-users)
  --service-namespace <ns>    the service's namespace (default rollout-system)
  --presets-secret <name>     the cluster presets Secret the pods mount (default vibespace-cluster-presets)
  --pass-env <NAME>           pass one more environment NAME to kubectl (names only)
  --timeout-seconds <n>       each kubectl call's own limit (default 120)
  --service-wait-minutes <n>  how long the service may take to come up (default 3)
  --ceiling <n>/<minutes>|none  REQUIRED: at most n releases in so many minutes, or the word none
  --end-days <n>|none           REQUIRED: the service releases nothing past the target's deadline + n days, or the word none
  (an open never starts without its limits; the first update, the owner's decision of 2026-12-02: --ceiling 5/5 --end-days 7)
  --yes                       the second word: run the WRITE acts the printed plan lists
The target file is read by the pod's OWN reader (its fields: id, reason { en … }, deadline, paused; optional image, appFloor,
minutes, contact, callerKey). The proofs run AS THE SERVICE's ACCOUNT (impersonation): your own rights must allow acting as it
— a refusal of that is said as such and proves nothing.`;

function parse(argv) {
  const o = { namespace: O.USERS_NS, serviceNs: O.SERVICE_NS, presetsName: O.PRESETS_NAME, pass: [], timeoutSeconds: 120, serviceWaitMinutes: 3, yes: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--id') o.id = val(); else if (a === '--target-file') o.targetFile = val(); else if (a === '--prove-on') o.proveOn = val();
    else if (a === '--namespace') o.namespace = val(); else if (a === '--service-namespace') o.serviceNs = val(); else if (a === '--presets-secret') o.presetsName = val();
    else if (a === '--pass-env') o.pass.push(val()); else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val());
    else if (a === '--service-wait-minutes') o.serviceWaitMinutes = Number(val()); else if (a === '--yes') o.yes = true;
    else if (a === '--plan-sha') { o.planSha = val(); if (!PLAN_SHA_RE.test(o.planSha)) throw new Error('--plan-sha: the 16-hex digest a plan-only run printed'); }
    else if (a === '--ceiling') o.ceiling = val(); else if (a === '--end-days') o.endDays = val();   // r7935 (5): the raw word, parsed strictly by limitsOf
    else if (a === '--help' || a === '-h') o.help = true; else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  if (o.help) return o;
  if (!P.ID_RE.test(String(o.id || ''))) throw new Error('--id: the target\'s id (the model\'s own form)');
  if (!o.targetFile) throw new Error('--target-file: the target, JSON');
  // r7935 (4): A FORGOTTEN FLAG NEVER OPENS WITHOUT LIMITS — refused before anything is read (the owner's numbers for the first update:
  // --ceiling 5/5 --end-days 7, the owner's decision of 2026-12-02)
  if (o.ceiling === undefined || o.endDays === undefined) throw new Error('--ceiling and --end-days: an open never starts without its limits — give each its numbers or the word none (the first update: --ceiling 5/5 --end-days 7)');
  for (const n of [o.namespace, o.serviceNs]) if (!/^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(String(n))) throw new Error(`${P.shown(n)}: not a name`);   // a namespace holds no dot
  if (!/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(o.presetsName))) throw new Error(`${P.shown(o.presetsName)}: not a name`);
  if (!(o.timeoutSeconds > 0 && o.timeoutSeconds <= 1800) || !(o.serviceWaitMinutes > 0 && o.serviceWaitMinutes <= 60)) throw new Error('a wait or a timeout out of its range');
  return o;
}
const json = (r) => { if (!r.ok) return null; try { return JSON.parse(r.stdout); } catch { return null; } };

async function main() {
  const F = frame();
  let o;
  try { o = parse(process.argv.slice(2)); } catch (e) { F.out(String(e.message)); F.out(USAGE); process.exit(2); }
  if (o.help) { F.out(USAGE); process.exit(0); }
  const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000, onAct: F.onAct });
  F.setCtx({ run, namespace: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName });
  const refused = [];
  let targetText = null; try { targetText = fs.readFileSync(o.targetFile, 'utf8'); } catch { refused.push('the target file could not be read'); }
  const t = targetText === null ? null : O.targetOf(targetText, o.id);
  if (t && !t.ok) refused.push(`the target file: ${t.why}`);
  // the ceiling and the end (r7760 (3)): the owner's two decisions, written into the record; neither given is SAID in the plan
  const lim = O.limitsOf({ ceiling: o.ceiling, endDays: o.endDays, deadline: t && t.ok ? t.target.deadline : null });
  if (!lim.ok) refused.push(lim.why);
  // the service's code: O.CODE_FILES (pinned to releaser.yaml's command and releaser.mjs's own loads) — the script beside this file, the modules in src/
  const files = {}; for (const name of O.CODE_FILES) { const p = name.endsWith('.mjs') ? path.join(HERE, name) : path.join(HERE, '..', '..', 'src', name); try { files[name] = fs.readFileSync(p, 'utf8'); } catch { /* named by codeObject */ } }
  const code = O.codeObject({ serviceNs: o.serviceNs, files });
  if (!code.ok) refused.push(code.why);
  const fleet = readFleet(run, o.namespace);
  await tick(); F.stoppedBy(fleet);
  if (!fleet.ok) F.finish(1, `the releases could not be read${fleet.words ? ` — ${fleet.words}` : ''}`);
  const st = readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName });
  const word = (b) => (b === false ? 'absent' : 'not read');
  if (st.policy !== true || st.policyBinding !== true) refused.push(`the fence is ${st.policy !== true ? word(st.policy) : word(st.policyBinding)} (ValidatingAdmissionPolicy and its binding ${O.POLICY}): apply deploy/fleet-release/admission.yaml by hand first`);
  if (st.service !== true) refused.push(`the service (Deployment ${O.SERVICE}) is ${word(st.service)}: apply deploy/fleet-release/releaser.yaml by hand first`);
  else if (st.serviceReplicas !== 0) refused.push(`the service is not at zero (${Number.isInteger(st.serviceReplicas) ? `${st.serviceReplicas} replica(s)` : 'not read'}): an open starts from a closed service — run close.mjs first`);
  if (st.target === null) refused.push(`the presets Secret ${P.shown(o.presetsName)} could not be read (its target is set LAST)`);
  else {
    // r7627 (3): an ABSENT presets Secret refuses UP FRONT as an unread one does — the target would have nowhere to go, and nothing
    // is written first (no record, no rule, no proof, no service)
    const pr = run('kubectl', ['get', 'secret', o.presetsName, '-n', o.namespace, '-o', 'name'], { act: 'read the presets', timeoutMs: 30000 });
    if (!pr.ok) refused.push(`the presets Secret ${P.shown(o.presetsName)} is ${O.notFound(pr, o.presetsName) ? `ABSENT in ${P.shown(o.namespace)}: the target has nowhere to go — create the cluster presets first (the chart's presets.clusterSecret)` : `not read in ${P.shown(o.namespace)}: run it again, with rights that may read it (its target is set LAST)`}`);
  }
  // WHO ELSE HOLDS THE RIGHTS (主开发 r15049): it informs and the open goes on — a list not read stands in the plan as NOT READ, by its name,
  // and the second word is given on that (the plan's digest holds these lines)
  const holders = readHolders(run, { namespace: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName, timeoutMs: o.timeoutSeconds * 1000 });
  await tick(); F.stoppedBy(holders);
  // THE SERVICE's WAY OUT (主开发 r15152, step two): closed by a network rule, the open writes the one that leads to the cluster's API and nowhere
  // else; a reading that is not clear refuses here, before anything is written, with the rule for the owner's own hand
  const wayNow = () => readWayOut(run, { serviceNs: o.serviceNs, id: o.id, timeoutMs: o.timeoutSeconds * 1000 }), way = wayNow();
  await tick(); F.stoppedBy(way);
  if (way.refusal) refused.push(way.refusal);
  const { rows, left } = O.rowsOf(fleet.facts, o.id);
  const held = o.proveOn ? rows.find((r) => r.release === o.proveOn) : rows[0];
  if (!rows.length) refused.push('zero releases staged and held for this target: an access rule with zero names is refused');
  else if (!held) refused.push(`${P.shown(o.proveOn)}: not a release in the record (the proofs run on one release staged and held)`);
  const objs = rows.length ? O.recordObjects({ id: o.id, ns: o.namespace, rows, serviceNs: o.serviceNs, rate: lim.ok ? lim.rate : null, actUntil: lim.ok ? lim.actUntil : null }) : null;
  if (objs && !objs.ok) refused.push(`the record: ${objs.why}`);
  const planLines = [...O.openPlanLines({ id: o.id, ns: o.namespace, serviceNs: o.serviceNs, rows, left, held: held ? held.deployment : '-', presetsName: o.presetsName, wayOut: O.wayOutLines(way, o.serviceNs) }), ...(lim.ok ? lim.lines : []), ...O.holdersLines(holders).map((l) => `  ${l}`), ...refused.flatMap((r) => [`  REFUSED ${r}`, ...(r === way.refusal ? way.byHand : [])])];   // the rule by hand stands under the refusal that names it
  for (const l of planLines) F.out(l);
  F.planGate(o, planLines);
  if (refused.length) F.finish(1, 'NOTHING WRITTEN: the plan above has a refusal');
  if (!o.yes) F.finish(0, 'NOTHING WRITTEN: add --yes to run the WRITE acts above');

  const apply = async (items, act) => {
    await F.beforeWrite();
    const r = run('kubectl', ['apply', '-f', '-', '-o', 'name'], { input: O.listText(items), act });   // the objects over stdin, never an argument
    F.stoppedBy(r);
    if (!r.ok) F.finish(1, `STOPPED at «${act}»${r.words ? ` — ${r.words}` : ''}: nothing after it was run${act.includes('access rule') ? ' (the access rule may stand half-applied: close.mjs takes it away by name)' : ''}`);
    F.out(`  ran ${act} (the tool's exit)`);
  };
  await apply([objs.record, code.object], 'apply the record and the service\'s code');
  // r7935 (2): the ceiling and the end AS THEY STAND in the record, read back from the live object
  F.out(O.limitsBack(json(run('kubectl', ['get', 'configmap', O.RECORD_MAP, '-n', o.serviceNs, '-o', 'json'], { act: 'read the record back' })), lim));
  await apply([objs.role, objs.binding], 'apply the access rule and its binding');

  // THE PROOFS, as the service's identity — P6 first: a refusal of the impersonation itself proves NOTHING and is said so
  const proofs = O.proofsOf({ id: o.id, ns: o.namespace, serviceNs: o.serviceNs, held: held.deployment }), answers = [], silent = new Set();   // silent: the proofs the server did not answer
  for (const p of proofs) {
    await tick();
    const r = run('kubectl', p.argv, { input: p.input, act: `proof ${p.name}` });
    F.stoppedBy(r); answers.push(r);
    const kind = O.answerOf(r, o.serviceNs);
    if (kind === 'other' && !A.answered(r)) silent.add(p.name);
    F.out(`  proof ${p.name} (${p.what}): ${kind === 'impersonation' ? 'the impersonation itself refused' : silent.has(p.name) ? NO_ANSWER : kind}${p.informing ? ' — informing' : ''}`);
    if (!r.ok && kind !== p.expect && kind !== 'impersonation') F.out(`    what came: ${A.wordsOf(A.reasonOf(r))}`);   // «cannot get resource», a sign-in helper, a timeout: only its own words tell them apart
    if (kind === 'impersonation') break;
  }
  const v = O.proofVerdict(proofs, answers, { names: rows.map((r) => r.deployment), serviceNs: o.serviceNs });
  for (const i of v.informed) if (i.got === 'admitted') F.out(`  ${i.name} informs: an empty patch is admitted — the service's identity can read each named Deployment`);
  if (!v.ok) {
    F.out(v.impersonation ? `THE PROOFS COULD NOT BE ASKED AS THE SERVICE: your rights may not impersonate ${O.identityOf(o.serviceNs)} — nothing is proved` : `${v.wrong.every((w) => silent.has(w.name)) ? 'A PROOF GOT NO ANSWER, so nothing is proved' : 'A PROOF FAILED'}: ${v.wrong.map((w) => `${w.name} expected «${w.expect}», got «${silent.has(w.name) ? NO_ANSWER : w.got}»`).join('; ')}`);
    // r7254 (4): what a failed proof removes is ONLY what the printed plan named, by exact name; «not found» is a pass, said
    for (const kind of ['rolebinding', 'role']) {
      await F.beforeWrite();
      const d = run('kubectl', ['delete', kind, O.ROLE, '-n', o.namespace], { act: `take back the ${kind}` });
      F.stoppedBy(d);
      F.out(d.ok ? `  took back ${kind} ${O.ROLE}` : O.notFound(d, O.ROLE) ? `  ${kind} ${O.ROLE}: not found — a pass` : `  ${kind} ${O.ROLE}: NOT taken back${d.words ? ` — ${d.words}` : ''} (close.mjs takes it away by name)`);
    }
    // r7627 (1): the last line comes from the rule's and the binding's presence READ BACK after the take-back — never «taken back»
    // from the deletes' exits alone
    const back = readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs }), word = (b) => (b === true ? 'STILL STANDS' : b === false ? 'gone' : 'not read');
    if (back.role === false && back.binding === false) F.finish(1, 'STOPPED: the access rule and its binding taken back (read back: both gone); the service stays at 0; the target is not set — the staged releases are released by hand (hand.mjs --release-agreed, or --release <release>)');
    F.finish(1, `STOPPED: the access rule ${word(back.role)}, its binding ${word(back.binding)} (read back) — NOT taken back: close.mjs takes them away by name; the service stays at 0; the target is not set — the staged releases are released by hand (hand.mjs --release-agreed, or --release <release>)`);
  }

  // THE SERVICE's WAY OUT, before it starts. What stands is read AGAIN right before the write (主开发 r15163 (a), the kit's law): the plan waited for a
  // typed word and for the proofs. Made by a CREATE (an object of that name that came meanwhile is refused by the cluster, never merged
  // over), then judged by what is READ, never by the create's own answer
  const CLOSE_ALL = 'close.mjs takes away the access rule, and the way out when an open made it';
  await F.beforeWrite();
  const still = wayNow(); F.stoppedBy(still);
  if (!O.sameWay(way, still)) F.finish(1, `STOPPED before the service's way out: ${O.wayOutUnread(still) ? 'it could not be read again right before the write' : 'it is no longer what the plan showed'}${still.why ? ` — ${still.why}` : ''}. The service stays at 0, the target is not set: ${CLOSE_ALL}; then open again`);
  if (way.act === 'write') {
    await F.beforeWrite();
    const made = run('kubectl', ['create', '-f', '-', '-o', 'name'], { input: JSON.stringify(way.object), act: 'let the service call the cluster\'s API' }), mayStand = made.ok || !A.answered(made);   // a create the cluster refused made nothing: what stands there is another hand's
    // until what it made is read back with the open's mark, every end of this command says how to take away one that lost it
    if (mayStand) F.setHint(O.wayOutUnmarked(o.serviceNs, false));
    F.stoppedBy(made);
    const back = run('kubectl', O.wayOutReads(o.serviceNs).rules, { act: 'read the service\'s way out back' }); F.stoppedBy(back);
    const as = O.wayOutBack(back, way.object), found = O.wayOutFound(back);
    if (mayStand && found !== 'not read') F.setHint(found === 'another hand\'s' ? O.wayOutUnmarked(o.serviceNs) : null);
    if (as !== 'as made' && !made.ok) F.out(`    what came: ${A.wordsOf(A.reasonOf(made))}`);
    if (as !== 'as made') F.finish(1, `STOPPED at the service's way out (NetworkPolicy ${O.EGRESS_NAME}, read back: ${as})${made.ok ? '' : ` — ${A.answered(made) ? 'the cluster refused the write' : made.words || 'nobody answered the write'}`}: the service stays at 0, the target is not set. ${CLOSE_ALL}`);
    F.out(`  the service's way to the cluster's API is open (NetworkPolicy ${O.EGRESS_NAME}, read back as made: it leads there and nowhere else)`);
  }

  // THE SERVICE TO 1, read back with a deadline
  await F.beforeWrite();
  const sc = run('kubectl', ['scale', 'deployment', O.SERVICE, '-n', o.serviceNs, '--replicas=1'], { act: 'scale the service to 1' });
  F.stoppedBy(sc);
  if (!sc.ok) F.finish(1, `STOPPED at the service's scale${sc.words ? ` — ${sc.words}` : ''}: the target is NOT set (${CLOSE_ALL})`);
  F.out('  ran scale the service to 1 (the tool\'s exit — its readiness is read next)');
  const up = await waitUntilAsync(() => { const s = readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs }); return { done: s.serviceReplicas === 1 && s.serviceReady >= 1, s }; }, { deadlineMs: o.serviceWaitMinutes * 60000, everyMs: 3000 });
  if (!up.ok) F.finish(1, `STOPPED: the service did not come up in ${o.serviceWaitMinutes} min — the target is NOT set (${CLOSE_ALL})`);
  F.out('  the service is up (read from its Deployment)');

  // THE TARGET LAST: one field of the presets Secret, its resourceVersion kept (a change meanwhile refuses), read back
  await F.beforeWrite();
  const sec = json(run('kubectl', ['get', 'secret', o.presetsName, '-n', o.namespace, '-o', 'json'], { act: 'read the presets' }));
  const pw = O.presetsWith(sec, t.target);
  if (!pw.ok) F.finish(1, `STOPPED before the target: ${pw.why} — the service runs with the record; the pods see no target yet`);
  await F.beforeWrite();
  const rp = run('kubectl', ['replace', '-f', '-', '-o', 'name'], { input: JSON.stringify(pw.object), act: 'set the target' });
  F.stoppedBy(rp);
  if (!rp.ok) F.finish(1, `STOPPED at the target${/conflict|has been modified/i.test(rp.stderr) ? ' — the presets Secret changed since it was read: run close.mjs, then the open again (the open starts from a closed service)' : rp.words ? ` — ${rp.words}` : ''}`);
  const back = targetPresence(run, o.namespace, o.presetsName);
  if (back !== true) F.finish(1, `STOPPED: the target read back ${back === false ? 'absent' : 'not read'}`);
  F.finish(0, `OPEN for ${P.shown(o.id, 40)}: ${rows.length} release(s) in the record, the proofs passed, the service up, the target set — every press starts its own rebuild${O.wayOutDoubt(still, o.serviceNs)}`);
}
main().catch((e) => { lastWords(`STOPPED: ${String(e && e.message).slice(0, 200)}\n`); process.exit(1); });   // the output's reader may be gone: the error stream takes it then
