#!/usr/bin/env node
// THE OWNER's CLOSE (row B-079b K5's runners, part R2; lane bl-jobs; 主开发 r7254 (4); the design memo of round 3,
// «ownerStepsEachUpdate» 5): the service to 0, the binding and the access rule deleted BY EXACT NAME (a «not found» is a pass,
// said), and with --clear the target's one field removed from the presets (the Secret's resourceVersion kept: a change meanwhile
// refuses). The plan is printed first; a writing act runs only with --yes; the closing block is read again at every exit. Pods
// still behind keep their notice with the by-hand words. The last word says what the close FOUND: «CLOSED» only when something stood
// (and asks after the name of a half that found nothing; exit 0), else «NOTHING STOOD», and that ends 1: nothing was closed. Every act on a
// cluster is the owner's own hand.
import { childEnv, makeRun, tick, waitUntilAsync, PLAN_SHA_RE, lastWords } from './runner.mjs';
import { P, O, readService, targetPresence } from './facts.mjs';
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
  const planLines = O.closePlanLines({ ns: o.namespace, serviceNs: o.serviceNs, clear: o.clear, presetsName: o.presetsName });
  for (const l of planLines) F.out(l);
  F.planGate(o, planLines);
  if (!o.yes) F.finish(0, 'NOTHING WRITTEN: add --yes to run the WRITE acts above');
  // THE SERVICE TO 0 first (no press is answered from here), read back from its Deployment
  await F.beforeWrite();
  const sc = run('kubectl', ['scale', 'deployment', O.SERVICE, '-n', o.serviceNs, '--replicas=0'], { act: 'scale the service to 0' });
  F.stoppedBy(sc);
  // a scale that failed: whether the service stands is READ, from its own Deployment alone, never taken from the scale's words (a client says «no objects passed to scale» of one that does not)
  if (!sc.ok && readService(run, o.serviceNs).service !== false) F.finish(1, `STOPPED at the service's scale${sc.words ? ` — ${sc.words}` : ''}: nothing after it was run`);
  if (sc.ok) {
    const down = await waitUntilAsync(() => { const s = readService(run, o.serviceNs); return { done: s.serviceReplicas === 0, s }; }, { deadlineMs: 60000, everyMs: 3000 });
    if (!down.ok) F.finish(1, 'STOPPED: the service did not read back at zero — nothing after it was run');
  }
  F.out(`  ${sc.ok ? 'the service at zero' : 'the service not found — a pass'}`);
  const found = { service: sc.ok };   // what stood, for the last word: a close of another cluster finds nothing, one with a namespace mistyped finds half
  let noSecret = false;
  // THE BINDING, THEN THE ACCESS RULE, by exact name
  for (const kind of ['rolebinding', 'role']) {
    await F.beforeWrite();
    const d = run('kubectl', ['delete', kind, O.ROLE, '-n', o.namespace], { act: `delete the ${kind}` });
    F.stoppedBy(d);
    if (!d.ok && !O.notFound(d, O.ROLE)) F.finish(1, `STOPPED at the ${kind} ${O.ROLE}${d.words ? ` — ${d.words}` : ''}: nothing after it was run`);
    F.out(`  ${kind} ${O.ROLE}: ${d.ok ? 'deleted' : 'not found — a pass'}`);
    found[kind] = d.ok;
  }
  // --clear: THE TARGET's one field removed
  if (o.clear) {
    await tick();
    const sr = run('kubectl', ['get', 'secret', o.presetsName, '-n', o.namespace, '-o', 'json'], { act: 'read the presets' }), none = O.notFound(sr, o.presetsName);
    const pw = none ? { ok: true, had: false } : O.presetsWith(json(sr), null);
    if (!pw.ok) F.finish(1, `STOPPED before the target: ${pw.why}`);
    found.target = pw.had; noSecret = none;
    if (!pw.had) F.out(`  the target: none stood${none ? ` (no presets Secret ${P.shown(o.presetsName)} in ${P.shown(o.namespace)})` : ''} — a pass`);
    else {
      await F.beforeWrite();
      const rp = run('kubectl', ['replace', '-f', '-', '-o', 'name'], { input: JSON.stringify(pw.object), act: 'remove the target' });
      F.stoppedBy(rp);
      if (!rp.ok) F.finish(1, `STOPPED at the target${/conflict|has been modified/i.test(rp.stderr) ? ' — the presets Secret changed since it was read: run the close again' : rp.words ? ` — ${rp.words}` : ''}`);
      const back = targetPresence(run, o.namespace, o.presetsName);
      if (back !== false) F.finish(1, `STOPPED: the target read back ${back === true ? 'still standing' : 'not read'}`);
      F.out('  the target removed (read back)');
    }
  }
  F.finish(O.stood(found) ? 0 : 1, O.closedWords(found, { ns: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName, noSecret }));
}
main().catch((e) => { lastWords(`STOPPED: ${String(e && e.message).slice(0, 200)}\n`); process.exit(1); });   // the output's reader may be gone: the error stream takes it then
