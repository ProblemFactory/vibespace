#!/usr/bin/env node
// THE OWNER's STATUS COMMAND (row B-079b K5's runners, part R1; lane bl-jobs; memo-3 «ownerStepsEachUpdate» 3). READ-ONLY, the
// owner's own rights, through the one child seam: one line a release in closed words (src/fleet-manifest.js statusOf), the LOUD
// lines first («pending template, NOT held», a fact unread, a newest revision pending or failed, held for another target), a release coming back with the minutes and
// the kubelet's own reason word, and the fence's policy and binding and the grant (the access rule and its binding) each printed
// present, absent or not read. Nothing is written; no value of a release is printed.
// 主开发 r7760 (1a)/(1b): a release whose old pod still stands after its stop was asked says «still stopping» (src/fleet-manifest.js
// releasingWord), and the SERVICE's LOG is read once, bounded (the last lines, a byte cap), and judged against its own closed words
// (src/fleet-open-plan.js serviceLogOf): a line in other words is counted, never printed.
// 主开发 r15290: a release, the window or a presence that was NOT READ is named once more at the end, and the command then ends 1: a script that
// asks only for the exit never takes «not read» for well. (The log's own «not read» is said in its line alone: a service just started has none.)
import { childEnv, makeRun } from './runner.mjs';
import { P, M, O, readFleet, readPods, podWords, readStanding, readWindow } from './facts.mjs';

const USAGE = `usage: status.mjs --id <target id> [--namespace <ns>] [--service-namespace <ns>] [--presets-secret <name>] [--pass-env <NAME>] [--timeout-seconds <n>]   (read-only)`;
function parse(argv) {
  const o = { namespace: O.USERS_NS, serviceNs: O.SERVICE_NS, presetsName: O.PRESETS_NAME, pass: [], timeoutSeconds: 60 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--id') o.id = val(); else if (a === '--namespace') o.namespace = val(); else if (a === '--pass-env') o.pass.push(val());
    else if (a === '--service-namespace') o.serviceNs = val(); else if (a === '--presets-secret') o.presetsName = val();
    else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val()); else if (a === '--help' || a === '-h') o.help = true;
    else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  if (!P.ID_RE.test(String(o.id || ''))) throw new Error('--id: the target\'s id (the model\'s own form)');
  if (!(o.timeoutSeconds > 0 && o.timeoutSeconds <= 600)) throw new Error('--timeout-seconds out of its range');
  for (const n of [o.namespace, o.serviceNs]) if (!/^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(String(n))) throw new Error(`${P.shown(n)}: not a name`);
  if (!/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(o.presetsName))) throw new Error(`${P.shown(o.presetsName)}: not a name`);
  return o;
}
const out = (l) => process.stdout.write(l + '\n');
let o;
try { o = parse(process.argv.slice(2)); } catch (e) { out(String(e.message)); out(USAGE); process.exit(2); }
if (o.help) { out(USAGE); process.exit(0); }
const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000 });
const fleet = readFleet(run, o.namespace);
if (!fleet.ok) { out(`the releases could not be read${fleet.words ? ` — ${fleet.words}` : ''}`); for (const n of run.notes) out(n); process.exit(1); }
// r7873: THE WINDOW — a held release is said apart by what its pod is told (no target: «not asked»; past the deadline: «overdue,
// never quiet»; past the end too: the owner's hand)
const win = readWindow(run, { namespace: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName });
const dark = [];   // what was asked for and not read, by name
const now = Date.now(), lines = fleet.facts.map((f) => {
  const s = M.windowWord(M.statusOf(f, o.id, { unread: P.unreadOf, revision: P.revisionWords }), { now, ...win });   // r7313 S5: a pending or failed newest revision is LOUD, with the next step
  // a releasing release: its pods say whether an old pod still stands after its stop (FIRST), or a new one is not back (r7760 (1a))
  const pods = s.word === 'releasing' && f.deployment ? readPods(run, o.namespace, f.who) : undefined, word = pods === undefined ? s.word : M.releasingWord(pods, now, podWords);
  if (s.unread || pods === null) dark.push(P.shown(f.release));
  return { loud: s.loud, text: `  ${P.shown(f.release)}: ${word}` };
});
out(`target ${P.shown(o.id, 40)}: ${fleet.facts.length} release(s) in ${P.shown(o.namespace)}`);
for (const l of [...lines.filter((x) => x.loud), ...lines.filter((x) => !x.loud)]) out(l.text);
const st = readStanding(run, { namespace: o.namespace, serviceNs: o.serviceNs }), w = (b) => (b === true ? 'present' : b === false ? 'absent' : 'not read');
out(M.windowLine(win));
out(`THE FENCE: its policy ${w(st.policy)} · its binding ${w(st.policyBinding)}`);
out(`THE GRANT: the access rule ${w(st.role)} · its binding ${w(st.binding)} · the service ${P.serviceWords(st)}`);
out(`THE WAY OUT: a NetworkPolicy ${O.EGRESS_NAME} in ${P.shown(o.serviceNs)}, whoever made it: ${w(st.wayOut)}`);   // 主开发 r15541 (e)
// THE SERVICE's LOG (r7760 (1b)): one bounded read, judged against the service's own closed words; at 0 there is no running pod
if (st.service === false) out('THE SERVICE\'s LOG: the service is absent — no log');
else if (st.serviceReplicas === 0) out('THE SERVICE\'s LOG: the service is at 0 — no running pod, no log to read');
else if (st.serviceReplicas === null) out('THE SERVICE\'s LOG: not read (the service itself was not read)');
else {
  const lg = run('kubectl', O.logArgv(o.serviceNs), { act: 'read the service\'s log', timeoutMs: 30000 });
  if (!lg.ok) out(`THE SERVICE's LOG: not read${lg.words ? ` — ${lg.words}` : ''}`);
  else {
    const v = O.serviceLogOf(lg.stdout), cut = Buffer.byteLength(lg.stdout) >= O.LOG_BYTES, words = Object.entries(v.counts).map(([k, n]) => `${k} ${n}`).join(' · ');
    out(`THE SERVICE's LOG (its last ${O.LOG_TAIL} lines read, at most ${O.LOG_BYTES} bytes${cut ? ' — the read reached its bound' : ''}): ${v.lines.length ? words : 'no line in its words yet'}`);
    for (const l of v.lines) out(`    ${l}`);
    if (v.other) out(`  ${v.other} line(s) in other words — not the service's own, not shown`);
  }
}
if (win.open === null || win.end === undefined) dark.push(win.open === null ? 'the window' : 'the window\'s end');
for (const [name, is] of [['the record', st.record], ['the service\'s code', st.code], ['the fence\'s policy', st.policy], ['the fence\'s binding', st.policyBinding], ['the access rule', st.role], ['the access rule\'s binding', st.binding], ['the service\'s way out', st.wayOut], ['the service', st.service === false ? false : st.serviceReplicas]]) if (is === null) dark.push(name);
for (const n of run.notes) out(n);
if (dark.length) { out(`NOT READ: ${dark.join(', ')} — run it again, with rights that may read them`); process.exitCode = 1; }
