// THE OWNER's COMMANDS' SHARED FRAME (row B-079b K5's runners, part R2; lane bl-jobs; 主开发 r7254 / r7313 / r7393): the laws R1
// gave stage.mjs, said ONCE for open.mjs, close.mjs and hand.mjs — the output (closed under the command: the rest, the closing
// block included, on the error stream), the closing block read again at EVERY exit, a signal handled in the command's next turn
// (the last act begun said), the scratch folder removed on every exit path (the process's own exit event included), and the turn
// before a write (a signal sent to the command alone during the reads before it ends the run there: no act starts after a stop).
import { tick, planDigest, lastWords } from './runner.mjs';
import { P, readFleet, readStanding } from './facts.mjs';

export function frame() {
  let outGone = false, ending = false, inFlight = null, scratch = null, ctx = null, hint = null, also = () => [];
  const out = (...ls) => { for (const l of ls) { if (ending) lastWords(l + '\n', outGone); else (outGone ? process.stderr : process.stdout).write(l + '\n'); } };
  function closing(why) {
    if (why) out(why);
    if (!ctx) return;
    const fleet = readFleet(ctx.run, ctx.namespace), st = readStanding(ctx.run, { namespace: ctx.namespace, serviceNs: ctx.serviceNs, presetsName: ctx.presetsName });
    for (const l of P.closingBlock({ releases: fleet.facts.map((f) => ({ release: f.release, paused: f.paused, builtFor: f.builtFor, noDeployment: f.noDeployment, noUser: f.noUser })), ...st })) out(l);
    if (hint && st.wayOut !== false) out(hint);
  }
  function finish(code, why) {
    ending = true;
    try { closing([why, ...also()].filter(Boolean).reduce((all, x) => (all ? `${all}${/[.?]$/.test(all) ? '' : '.'} ${x}` : x), '')); if (ctx) for (const n of ctx.run.notes) out(n); } finally { if (scratch) scratch.remove(); }
    process.exit(code);
  }
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => finish(130, `INTERRUPTED (${sig}) — the last act begun: ${inFlight || 'no act'}; the closing block is read again below`));
  process.on('exit', () => { if (scratch) scratch.remove(); });
  process.stdout.on('error', () => { if (outGone) return; outGone = true; finish(1, `the output closed under the command (its reader went away) — the last act begun: ${inFlight || 'no act'}; the closing block follows on the error stream`); });
  /** a child the owner's own interrupt stopped: the run ends here, said */
  const stoppedBy = (r) => { if (r && r.interrupted) finish(130, `INTERRUPTED (${r.interrupted}) during: ${inFlight || 'no act'} — the closing block is read again below`); };
  return {
    out, finish, stoppedBy,
    /** the turn before a write: a signal that came during the reads is handled here and its handler ends the run */
    beforeWrite: () => tick(),
    onAct: (a) => { inFlight = a; },
    /** THE SECOND WORD ON EXACTLY THE PLAN READ (K7): a plan-only run prints its plan's digest; a --yes run handed --plan-sha ends
     *  at once when its own plan digests otherwise — nothing is written on a plan nobody read */
    planGate: (o, lines) => {
      const d = planDigest(lines);
      if (!o.yes) { out(`the plan's digest: ${d} (--yes --plan-sha ${d} runs exactly this plan)`); return; }
      if (o.planSha && o.planSha !== d) finish(1, `NOTHING WRITTEN: the plan changed since it was read (its digest now ${d}, not ${o.planSha}) — read it again`);
    },
    setCtx: (c) => { ctx = c; },
    /** one line more under the closing block's last one, the service's way out: none where that reads as absent */
    setHint: (l) => { hint = l; },
    /** what EVERY end from here on says after its own words, a stop's and a closed output's too: fn() → sentences, the empty ones left out */
    setAlso: (fn) => { also = fn; },
    setScratch: (s) => { scratch = s; },
  };
}
