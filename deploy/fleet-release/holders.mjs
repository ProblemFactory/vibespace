#!/usr/bin/env node
// WHO ELSE HOLDS THE RIGHTS THE ROAD RESTS ON (row B-079b step two, unit 1; lane bl-fleet; 主开发 r15049; the design memo of round 3,
// ownerMustReadOnTheCluster rows 3, 4 and 7). READ-ONLY, the owner's own rights, through the one child seam: the cluster's access-rule
// objects are read whole into memory (./facts.mjs readHolders) and judged by the one PURE judge (src/fleet-open-plan.js holdersOf) —
// who else may undo the fence, act as the service, change what it runs, give itself one of these, or read the pods' keys. It stands
// beside check-rights.sh, which asks what the SERVICE may do: run both BEFORE any stage. Names go to this terminal only; nothing is
// written. A list that could not be read is NOT READ by its name, and this command then ends 1: the number is not known. Every act on
// a cluster is the owner's own hand: scripts/test-fleet-stage.mjs §6 runs this against fake programs.
import { childEnv, makeRun, tick } from './runner.mjs';
import { P, O, readHolders } from './facts.mjs';

const USAGE = `usage: holders.mjs [--namespace <the workspaces' ns>] [--service-namespace <ns>] [--presets-secret <name>] [--pass-env <NAME>] [--timeout-seconds <n>]   (read-only)`;
function parse(argv) {
  const o = { namespace: O.USERS_NS, serviceNs: O.SERVICE_NS, presetsName: O.PRESETS_NAME, pass: [], timeoutSeconds: 30 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--namespace') o.namespace = val(); else if (a === '--service-namespace') o.serviceNs = val(); else if (a === '--presets-secret') o.presetsName = val();
    else if (a === '--pass-env') o.pass.push(val()); else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val());
    else if (a === '--help' || a === '-h') o.help = true; else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  for (const n of [o.namespace, o.serviceNs]) if (!/^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(String(n))) throw new Error(`${P.shown(n)}: not a name`);
  if (!/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(o.presetsName))) throw new Error(`${P.shown(o.presetsName)}: not a name`);
  if (!(o.timeoutSeconds > 0 && o.timeoutSeconds <= 600)) throw new Error('--timeout-seconds out of its range');
  return o;
}
const out = (l) => process.stdout.write(l + '\n');
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { out(`INTERRUPTED (${sig}): the holders were not read`); process.exit(130); });
let o;
try { o = parse(process.argv.slice(2)); } catch (e) { out(String(e.message)); out(USAGE); process.exit(2); }
if (o.help) { out(USAGE); process.exit(0); }
const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000 });
const h = readHolders(run, { namespace: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName, timeoutMs: o.timeoutSeconds * 1000 });
await tick();   // a stop that came during a read ends the run here
if (h.interrupted) { out(`INTERRUPTED (${h.interrupted}): the holders were not read`); process.exit(130); }
out(`${P.shown(o.namespace)}, the service's namespace ${P.shown(o.serviceNs)}:`);
for (const l of O.holdersLines(h)) out(l);
for (const n of run.notes) out(n);
process.exit(h.unread.length ? 1 : 0);
