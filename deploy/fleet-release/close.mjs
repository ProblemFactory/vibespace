#!/usr/bin/env node
// THE OWNER's CLOSE (row B-079b K5's runners, part R2; lane bl-jobs; 主开发 r7254 (4); the design memo of round 3,
// «ownerStepsEachUpdate» 5): the service to 0, the binding and the access rule deleted BY EXACT NAME (a «not found» is a pass,
// said), the service's way out to the cluster's API when an open made it (主开发 r15152), and with --clear the target's one field removed from the presets (the Secret's resourceVersion kept: a change meanwhile
// refuses). The plan is printed first; a writing act runs only with --yes; the closing block is read again at every exit. Pods
// still behind keep their notice with the by-hand words. The last word says what the close FOUND: «CLOSED» only when something stood
// (and asks after the name of a half that found nothing; exit 0, but 1 where the way out still stands or was not read), else «NOTHING STOOD», and
// that ends 1: nothing was closed. Given another namespace than the one the access rule's binding names for the service, it refuses before anything
// is taken away. Every act on a cluster is the owner's own hand.
import { childEnv, makeRun, tick, waitUntilAsync, PLAN_SHA_RE, lastWords } from './runner.mjs';
import { P, O, A, readService, targetPresence } from './facts.mjs';
import { frame } from './command.mjs';

const USAGE = `usage: close.mjs [--clear] [--yes [--plan-sha <the digest its plan printed>]]
  --clear                     also remove the target (the field podUpdate of the presets' key «fleet», the pods' fleet.json)
  --namespace <ns> (default fleet-users) · --service-namespace <ns> (default rollout-system)
  --presets-secret <name> (default vibespace-cluster-presets) · --pass-env <NAME> · --timeout-seconds <n> (default 120)
  --yes                       the second word: run the WRITE acts the printed plan lists`;
function parse(argv) {
  const o = { namespace: O.USERS_NS, serviceNs: O.SERVICE_NS, presetsName: O.PRESETS_NAME, pass: [], timeoutSeconds: 120, clear: false, yes: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--clear') o.clear = true; else if (a === '--yes') o.yes = true;
    else if (a === '--plan-sha') { o.planSha = val(); if (!PLAN_SHA_RE.test(o.planSha)) throw new Error('--plan-sha: the 16-hex digest a plan-only run printed'); }
    else if (a === '--namespace') o.namespace = val(); else if (a === '--service-namespace') o.serviceNs = val(); else if (a === '--presets-secret') o.presetsName = val();
    else if (a === '--pass-env') o.pass.push(val()); else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val());
    else if (a === '--help' || a === '-h') o.help = true; else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  for (const n of [o.namespace, o.serviceNs, o.presetsName]) if (!/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(n))) throw new Error(`${P.shown(n)}: not a name`);
  if (!(o.timeoutSeconds > 0 && o.timeoutSeconds <= 1800)) throw new Error('--timeout-seconds out of its range');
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
  // THE BINDING NAMES THE SERVICE's NAMESPACE: with another one given, this close would stop the wrong service, take the right one's access away and
  // leave it running, its way out standing, under the word CLOSED — and the next close could no longer tell. An absent binding refuses nothing; nor does one
  // that was not read, which is said. A binding somebody changed can name a namespace the service never ran in: the refusal says how to stop it by hand, and
  // that a second close, when no binding stands any more, takes away the way out an open left there
  const bound = run('kubectl', ['get', 'rolebinding', O.ROLE, '-n', o.namespace, '-o', 'json'], { act: 'read whom the access rule is bound to' });
  await tick(); F.stoppedBy(bound);
  const elsewhere = O.boundElsewhere(bound, o.serviceNs);
  const planLines = [...O.closePlanLines({ ns: o.namespace, serviceNs: o.serviceNs, clear: o.clear, presetsName: o.presetsName }),
    ...(elsewhere ? [`  REFUSED the access rule in ${P.shown(o.namespace)} is bound to the service in ${P.shown(elsewhere)}, not in ${P.shown(o.serviceNs)}: run the close with --service-namespace ${P.shown(elsewhere)}. If the service runs in ${P.shown(o.serviceNs)} all the same, stop it first: kubectl scale deployment ${O.SERVICE} -n ${P.shown(o.serviceNs)} --replicas=0 — and after that close run one more with --service-namespace ${P.shown(o.serviceNs)}: it takes away the way out an open made there`] : []),
    ...(O.bindingUnread(bound) ? [`  NOT READ the binding of the access rule in ${P.shown(o.namespace)}, which names the service's namespace: nothing here tells that ${P.shown(o.serviceNs)} is the right one`] : [])];
  for (const l of planLines) F.out(l);
  F.planGate(o, planLines);
  if (elsewhere) F.finish(1, 'NOTHING WRITTEN: the plan above has a refusal');
  if (!o.yes) F.finish(0, 'NOTHING WRITTEN: add --yes to run the WRITE acts above');
  // EVERY END FROM HERE, one by a signal too, repeats that the binding was not read and carries what is left of the service's way out (the frame's `setAlso`)
  let left = null;
  const unbound = O.bindingUnread(bound) ? `The binding was not read: nothing told that ${P.shown(o.serviceNs)} is the service's namespace` : '';
  F.setAlso(() => [unbound, left && `BUT the service's way out ${left}: ${O.outByHand(o.serviceNs)} — only when an open made it (its annotation ${O.OUT_MARK})`]);
  const end = (code, words) => F.finish(left ? 1 : code, words);
  // THE SERVICE TO 0 first (no press is answered from here), read back from its Deployment
  await F.beforeWrite();
  const sc = run('kubectl', ['scale', 'deployment', O.SERVICE, '-n', o.serviceNs, '--replicas=0'], { act: 'scale the service to 0' });
  F.stoppedBy(sc);
  // a scale that failed: whether the service stands is READ, from its own Deployment alone, never taken from the scale's words (a client says «no objects passed to scale» of one that does not)
  if (!sc.ok && readService(run, o.serviceNs).service !== false) end(1, `STOPPED at the service's scale${sc.words ? ` — ${sc.words}` : ''}: nothing after it was run`);
  if (sc.ok) {
    const down = await waitUntilAsync(() => { const s = readService(run, o.serviceNs); return { done: s.serviceReplicas === 0, s }; }, { deadlineMs: 60000, everyMs: 3000 });
    if (!down.ok) end(1, 'STOPPED: the service did not read back at zero — nothing after it was run');
  }
  F.out(`  ${sc.ok ? 'the service at zero' : 'the service not found — a pass'}`);
  const found = { service: sc.ok };   // what stood, for the last word: a close of another cluster finds nothing, one with a namespace mistyped finds half
  let noSecret = false;
  // THE BINDING, THEN THE ACCESS RULE, by exact name
  for (const kind of ['rolebinding', 'role']) {
    await F.beforeWrite();
    const d = run('kubectl', ['delete', kind, O.ROLE, '-n', o.namespace], { act: `delete the ${kind}` });
    F.stoppedBy(d);
    if (!d.ok && !O.notFound(d, O.ROLE)) end(1, `STOPPED at the ${kind} ${O.ROLE}${d.words ? ` — ${d.words}` : ''}: nothing after it was run`);
    F.out(`  ${kind} ${O.ROLE}: ${d.ok ? 'deleted' : 'not found — a pass'}`);
    found[kind] = d.ok;
  }
  // THE SERVICE's WAY OUT (主开发 r15152, step two): the rule an OPEN made, by its exact name, never another hand's. What stands is READ, before and after.
  // Nothing after it leans on it (the service is at zero), so a removal that failed holds up no other act: it is said at the end, with the
  // one command, and the close ends 1
  const rulesNow = (act) => { const r = run('kubectl', O.wayOutReads(o.serviceNs).rules, { act }); F.stoppedBy(r); return r; };
  await tick();
  const stood = rulesNow('read the service\'s way out'), way = O.wayOutFound(stood), named = `NetworkPolicy ${O.EGRESS_NAME} in ${P.shown(o.serviceNs)}`;
  let why = '';
  if (way === 'not read') left = 'was not read';
  if (way === 'an open\'s') {
    left = 'was found, and its removal was not read back';   // what a stop says from here until it was
    await F.beforeWrite();
    const d = run('kubectl', O.outDelArgv(o.serviceNs), { act: 'delete the service\'s way out' });
    F.stoppedBy(d);
    const after = O.wayOutFound(rulesNow('read the service\'s way out after its removal'));
    found.wayOut = after !== 'an open\'s' && after !== 'not read' ? 'gone' : 'stood'; left = null;
    if (found.wayOut === 'stood') { left = after === 'not read' ? 'was not read after its removal' : 'is STILL STANDING'; why = d.ok ? '' : ` (${A.answered(d) ? 'the cluster refused its removal' : 'nobody answered its removal'}: ${A.wordsOf(A.reasonOf(d), 200)})`; }
  }
  F.out(`  the service's way out to the cluster's API: ${left ? `${named} ${left}${why}` : way === 'an open\'s' ? `${named} deleted (read back: gone)${O.wayOutEdited(stood) ? '; it had been changed since the open made it: what was added to it is gone too, a rule of your own needs a name of its own' : ''}` : way === 'absent' ? 'none stood — a pass' : `${named} ${O.wayOutLeft(o.serviceNs)}`}`);
  await tick();   // a stop that came during that removal is a stop, never a clean close (主开发 r15541 (f))
  // --clear: THE TARGET's one field removed
  if (o.clear) {
    const sr = run('kubectl', ['get', 'secret', o.presetsName, '-n', o.namespace, '-o', 'json'], { act: 'read the presets' }), none = O.notFound(sr, o.presetsName);
    const pw = none ? { ok: true, had: false } : O.presetsWith(json(sr), null);
    if (!pw.ok) end(1, `STOPPED before the target: ${pw.why}`);
    found.target = pw.had; noSecret = none;
    if (!pw.had) F.out(`  the target: none stood${none ? ` (no presets Secret ${P.shown(o.presetsName)} in ${P.shown(o.namespace)})` : ''} — a pass`);
    else {
      await F.beforeWrite();
      const rp = run('kubectl', ['replace', '-f', '-', '-o', 'name'], { input: JSON.stringify(pw.object), act: 'remove the target' });
      F.stoppedBy(rp);
      if (!rp.ok) end(1, `STOPPED at the target${/conflict|has been modified/i.test(rp.stderr) ? ' — the presets Secret changed since it was read: run the close again' : rp.words ? ` — ${rp.words}` : ''}`);
      const back = targetPresence(run, o.namespace, o.presetsName);
      if (back !== false) end(1, `STOPPED: the target read back ${back === true ? 'still standing' : 'not read'}`);
      F.out('  the target removed (read back)');
    }
  }
  end(O.stood(found) ? 0 : 1, O.closedWords(found, { ns: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName, noSecret }));
}
main().catch((e) => { lastWords(`STOPPED: ${String(e && e.message).slice(0, 200)}\n`); process.exit(1); });   // the output's reader may be gone: the error stream takes it then
