#!/usr/bin/env node
// THE OWNER's STATUS COMMAND (row B-079b K5's runners, part R1; lane bl-jobs; memo-3 «ownerStepsEachUpdate» 3). READ-ONLY, the
// owner's own rights, through the one child seam: one line a release in closed words (src/fleet-manifest.js statusOf), the LOUD
// lines first («pending template, NOT held», a fact unread, a newest revision pending or failed, held for another target), a release coming back with the minutes and
// the kubelet's own reason word, and the fence's policy and binding and the grant (the access rule and its binding) each printed
// present, absent or not read. Nothing is written; no value of a release is printed.
import { childEnv, makeRun } from './runner.mjs';
import { P, M, readFleet, readPods, podWords, readStanding } from './facts.mjs';

const USAGE = `usage: status.mjs --id <target id> [--namespace <ns>] [--pass-env <NAME>] [--timeout-seconds <n>]   (read-only)`;
function parse(argv) {
  const o = { namespace: 'fleet-users', pass: [], timeoutSeconds: 60 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--id') o.id = val(); else if (a === '--namespace') o.namespace = val(); else if (a === '--pass-env') o.pass.push(val());
    else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val()); else if (a === '--help' || a === '-h') o.help = true;
    else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  if (!P.ID_RE.test(String(o.id || ''))) throw new Error('--id: the target\'s id (the model\'s own form)');
  if (!(o.timeoutSeconds > 0 && o.timeoutSeconds <= 600)) throw new Error('--timeout-seconds out of its range');
  return o;
}
const out = (l) => process.stdout.write(l + '\n');
let o;
try { o = parse(process.argv.slice(2)); } catch (e) { out(String(e.message)); out(USAGE); process.exit(2); }
if (o.help) { out(USAGE); process.exit(0); }
const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000 });
const fleet = readFleet(run, o.namespace);
if (!fleet.ok) { out(`the releases could not be read${fleet.words ? ` — ${fleet.words}` : ''}`); for (const n of run.notes) out(n); process.exit(1); }
const now = Date.now(), lines = fleet.facts.map((f) => {
  const s = M.statusOf(f, o.id, { unread: P.unreadOf, revision: P.revisionWords });   // r7313 S5: a pending or failed newest revision is LOUD, with the next step
  let word = s.word;
  if (word === 'releasing' && f.deployment) {
    const pods = readPods(run, o.namespace, f.deployment.replace(/^vibespace-/, '')) || [];
    const notReady = pods.filter((p) => !podWords(p).ready), oldest = notReady.map((p) => Date.parse((p.metadata || {}).creationTimestamp)).filter(Number.isFinite).sort()[0];
    if (notReady.length) word = `not back (${Number.isFinite(oldest) ? Math.max(0, Math.round((now - oldest) / 60000)) : '?'} min${(notReady.map(podWords).find((x) => x.reason) || {}).reason ? `, the kubelet says ${(notReady.map(podWords).find((x) => x.reason)).reason}` : ''})`;
  }
  return { loud: s.loud, text: `  ${P.shown(f.release)}: ${word}` };
});
out(`target ${P.shown(o.id, 40)}: ${fleet.facts.length} release(s) in ${P.shown(o.namespace)}`);
for (const l of [...lines.filter((x) => x.loud), ...lines.filter((x) => !x.loud)]) out(l.text);
const st = readStanding(run, { namespace: o.namespace }), w = (b) => (b === true ? 'present' : b === false ? 'absent' : 'not read');
out(`THE FENCE: its policy ${w(st.policy)} · its binding ${w(st.policyBinding)}`);
out(`THE GRANT: the access rule ${w(st.role)} · its binding ${w(st.binding)} · the service ${Number.isInteger(st.serviceReplicas) ? (st.serviceReplicas > 0 ? 'running' : 'at zero') : 'not read'}`);
for (const n of run.notes) out(n);
