#!/usr/bin/env node
// THE OWNER's BY-HAND VERBS (row B-079b K5's runners, part R2; lane bl-jobs; 主开发 r7254 (6); the design memo of round 3,
// «ownerStepsEachUpdate» 4, «the way back», «a key that changed»). Each reads the facts with the owner's own rights, PRINTS its
// plan, and writes only with --yes; every outcome is read back from the LIVE object (r7262); the closing block at every exit.
//   --pause / --resume --id <id>   soft: the record's paused flag AND the target's (the lag of a mounted file)
//   --release <release> --id <id>  the owner's own three-operation patch on one release staged and held for the target
//   --release-agreed --id <id>     ONE fixed read inside each staged release's pod (its flag file, hostile input: a closed word of
//                                  bounded bytes, else «unread» and that release is left alone and named); the agreed released
//   --back <release> --id <id> --chart <c> [--set k=v …]   the two-act way back: the corrected template staged HELD, read back,
//                                  then released by the owner's hand (Recreate stops the broken pod, starts the corrected one)
//   --rekey <release> --chart <c> --url <origin>   a new seed for one release (a private file, by -f, held, nothing restarts);
//                                  the record's row follows with the new public half when the record stands
import crypto from 'node:crypto';
import { childEnv, makeRun, makeScratch, waitUntilAsync, tick, lastWords } from './runner.mjs';
import { P, M, O, W, readFleet, readFacts, readPods, podWords } from './facts.mjs';
import { frame } from './command.mjs';

const USAGE = `usage: hand.mjs --pause|--resume --id <id> | --release <release> --id <id> | --release-agreed --id <id>
       hand.mjs --back <release> --id <id> --chart <path> [--set key=value …] | --rekey <release> --chart <path> --url <origin>
  --namespace <ns> (default fleet-users) · --service-namespace <ns> (default rollout-system) · --presets-secret <name>
  --pass-env <NAME> · --timeout-seconds <n> (default 120) · --pod-wait-minutes <n> (default 10) · --yes (the second word)`;
function parse(argv) {
  const o = { namespace: O.USERS_NS, serviceNs: O.SERVICE_NS, presetsName: O.PRESETS_NAME, sets: [], pass: [], timeoutSeconds: 120, podWaitMinutes: 10, yes: false };
  const verb = (v, r = null) => { if (o.verb) throw new Error('one verb at a time'); o.verb = v; o.release = r; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--pause') verb('pause'); else if (a === '--resume') verb('resume'); else if (a === '--release-agreed') verb('release-agreed');
    else if (a === '--release') verb('release', val()); else if (a === '--back') verb('back', val()); else if (a === '--rekey') verb('rekey', val());
    else if (a === '--id') o.id = val(); else if (a === '--chart') o.chart = val(); else if (a === '--set') o.sets.push(val()); else if (a === '--url') o.url = val();
    else if (a === '--namespace') o.namespace = val(); else if (a === '--service-namespace') o.serviceNs = val(); else if (a === '--presets-secret') o.presetsName = val();
    else if (a === '--pass-env') o.pass.push(val()); else if (a === '--timeout-seconds') o.timeoutSeconds = Number(val()); else if (a === '--pod-wait-minutes') o.podWaitMinutes = Number(val());
    else if (a === '--yes') o.yes = true; else if (a === '--help' || a === '-h') o.help = true; else throw new Error(`${P.shown(a)}: not a flag of this command`);
  }
  if (o.help) return o;
  if (!o.verb) throw new Error('a verb: --pause, --resume, --release, --release-agreed, --back or --rekey');
  if (o.verb !== 'rekey' && !P.ID_RE.test(String(o.id || ''))) throw new Error('--id: the target\'s id (the model\'s own form)');
  if ((o.verb === 'back' || o.verb === 'rekey') && !o.chart) throw new Error('--chart: the chart to stage with');
  if (o.verb === 'rekey' && !P.urlOk(o.url)) throw new Error('--url: the release service\'s ORIGIN');
  for (const n of [o.namespace, o.serviceNs, o.presetsName]) if (!/^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(String(n))) throw new Error(`${P.shown(n)}: not a name`);
  if (!(o.timeoutSeconds > 0 && o.timeoutSeconds <= 1800) || !(o.podWaitMinutes > 0 && o.podWaitMinutes <= 120)) throw new Error('a wait or a timeout out of its range');
  return o;
}
const json = (r) => { if (!r.ok) return null; try { return JSON.parse(r.stdout); } catch { return null; } };
const heldFor = (f, id) => f && f.revisionStatus === 'deployed' && f.paused === true && f.pendingTemplate === true && f.builtFor === id;

async function main() {
  const F = frame();
  let o;
  try { o = parse(process.argv.slice(2)); } catch (e) { F.out(String(e.message)); F.out(USAGE); process.exit(2); }
  if (o.help) { F.out(USAGE); process.exit(0); }
  const run = makeRun({ env: childEnv(process.env, o.pass), defaultTimeoutMs: o.timeoutSeconds * 1000, onAct: F.onAct });
  F.setCtx({ run, namespace: o.namespace, serviceNs: o.serviceNs, presetsName: o.presetsName });
  const fleet = readFleet(run, o.namespace);
  await tick(); F.stoppedBy(fleet);
  if (!fleet.ok) F.finish(1, `the releases could not be read${fleet.words ? ` — ${fleet.words}` : ''}`);
  const byName = new Map(fleet.facts.map((f) => [f.release, f]));
  const one = o.release === null ? null : byName.get(o.release);
  if (o.release !== null && !one) F.finish(2, `${P.shown(o.release)}: not a release of ${P.shown(o.namespace)}`);
  const user = (f) => String(f.who || '');   // the release's user, read from its values (the chart names its pods by it)
  const second = (unread = 0) => { if (!o.yes) F.finish(unread ? 1 : 0, `NOTHING WRITTEN: add --yes to run the WRITE acts above${unread ? ` — ${unread} NOT READ` : ''}`); };   // the plan alone, too, ends 1 on what was not read
  /** what keeps a verb off one release before the verb's own question, in its own words: its revision, another chart, no Deployment, a fact nobody read → words | null */
  const keptOff = (f) => P.revisionWords(f.revisionStatus) || (f.noUser === true ? P.NO_USER : f.noDeployment === true ? 'no Deployment stands' : P.unreadOf(f).length ? `a fact unread: ${P.unreadOf(f).join(', ')}` : null);
  /** the owner's own release of one Deployment, read back from the live object; with a pod wait when asked */
  const releaseOne = async (f, { waitPod }) => {
    await F.beforeWrite();
    const r = run('kubectl', P.releaseArgv({ deployment: f.deployment, namespace: o.namespace, id: o.id }), { act: `release ${f.release}` });
    F.stoppedBy(r);
    if (!r.ok) return `NOT released${r.words ? ` — ${r.words}` : ''} (its hold or its id no longer what was read: read the status)`;
    const b = await waitUntilAsync(() => { const x = readFacts(run, o.namespace, { name: f.release, status: 'deployed' }); return { done: x.paused === false && x.observedGeneration === x.generation, x }; }, { deadlineMs: 30000, everyMs: 2000 });
    if (!b.ok) return 'the patch ran, but the live object does not read released yet (read the status)';
    if (!waitPod) return 'released (read from the live object; its pod restarts on its own)';
    const tally = M.podWaitTally();   // r10489 (3): each read counted — the live pods' word (r10412), a list not read said, never an empty one
    const w = await waitUntilAsync(() => tally.read(readPods(run, o.namespace, user(f)), o.id, podWords), { deadlineMs: o.podWaitMinutes * 60000, everyMs: 5000 });
    return w.ok ? `released and BACK on ${P.shown(o.id, 40)}` : tally.never() ? `released — whether its pod is back is NOT READ in ${o.podWaitMinutes} min: ${tally.words()}` : `released — its pod NOT back in ${o.podWaitMinutes} min${tally.why(w.last)}`;
  };

  if (o.verb === 'pause' || o.verb === 'resume') {
    const paused = o.verb === 'pause';
    const recR = run('kubectl', ['get', 'configmap', O.RECORD_MAP, '-n', o.serviceNs, '-o', 'json'], { act: 'read the record' }), rec = json(recR);
    const sec = json(run('kubectl', ['get', 'secret', o.presetsName, '-n', o.namespace, '-o', 'json'], { act: 'read the presets' }));
    const now = sec ? O.targetIn(sec) : null, raw = sec ? O.targetRawIn(sec) : null;   // r7627 (6): rewritten AS WRITTEN, only paused changed
    const rc = rec ? O.recordChanged(((rec.data || {})[O.RECORD_KEY]) || '', { id: o.id, paused }) : { ok: false, why: O.notFound(recR, O.RECORD_MAP) ? 'no record stands (no open)' : 'the record could not be read' };
    const tw = now && raw && now.id === o.id ? O.presetsWith(sec, { ...raw, paused }) : { ok: false, why: now ? 'the target standing is another id' : 'no target stands, or the presets could not be read' };
    F.out(`${o.verb} target ${P.shown(o.id, 40)} (soft: it reaches the pods and the service with the lag of a mounted file)`);
    F.out(`  ${O.inFlightOf(fleet.facts, o.id).line}`);   // r7627: what is in flight, from the facts already read
    F.out(`  WRITE the record's paused flag → ${paused}${rc.ok ? '' : `  — REFUSED: ${rc.why}`}`);
    F.out(`  WRITE the target's paused field → ${paused}${tw.ok ? '' : `  — REFUSED: ${tw.why}`}`);
    if (!rc.ok || !tw.ok) F.finish(1, 'NOTHING WRITTEN: the plan above has a refusal');
    second();
    const order = paused ? ['target', 'record'] : ['record', 'target'];   // pause: the pods stop offering first; resume: the service answers first
    for (const what of order) {
      await F.beforeWrite();
      // r7627: the record's write is CONDITIONAL on the version read (as the target's): a change meanwhile refuses, never overwritten
      const r = what === 'record' ? run('kubectl', ['replace', '-f', '-', '-o', 'name'], { input: JSON.stringify(O.recordMap({ serviceNs: o.serviceNs, text: rc.text, resourceVersion: (rec.metadata || {}).resourceVersion })), act: `the record's paused → ${paused}` })
        : run('kubectl', ['replace', '-f', '-', '-o', 'name'], { input: JSON.stringify(tw.object), act: `the target's paused → ${paused}` });
      F.stoppedBy(r);
      if (!r.ok) F.finish(1, `STOPPED at the ${what}${/conflict|has been modified/i.test(r.stderr) ? ' — it changed since it was read: run again' : r.words ? ` — ${r.words}` : ''}`);
      F.out(`  ran the ${what}'s paused → ${paused}`);
    }
    // r7627 (2): BOTH read back and judged — the record as the target is; «read back» only for what was read back
    const r2 = json(run('kubectl', ['get', 'configmap', O.RECORD_MAP, '-n', o.serviceNs, '-o', 'json'], { act: 'read the record back' })), p2 = r2 ? O.recordPausedIn(r2) : null;
    const s2 = json(run('kubectl', ['get', 'secret', o.presetsName, '-n', o.namespace, '-o', 'json'], { act: 'read the presets back' })), t2 = s2 ? O.targetIn(s2) : null;
    const bad = [...(p2 !== paused ? [`the record read back ${p2 === null ? 'not read' : `paused ${p2}`}`] : []), ...(!t2 || t2.paused !== paused ? [`the target read back ${t2 ? `paused ${t2.paused}` : 'not read'}`] : [])];
    if (bad.length) F.finish(1, `STOPPED: ${bad.join('; ')}`);
    F.finish(0, `${paused ? 'PAUSED' : 'RESUMED'}: the record and the target say paused ${paused} (both read back)`);
  }

  if (o.verb === 'release') {
    if (!heldFor(one, o.id)) F.finish(1, `REFUSED ${P.shown(one.release)}: ${keptOff(one) || `not staged and held for ${P.shown(o.id, 40)}`} — NOTHING WRITTEN`);
    F.out(`release ${P.shown(one.release)} on ${P.shown(o.id, 40)}`, `  WRITE release ${P.shown(one.release)} (the owner's own three-operation patch: test the hold, test the id, lift the hold)`, `  read  wait for its pod (${o.podWaitMinutes} min at most)`);
    second();
    const w = await releaseOne(one, { waitPod: true });
    F.out(`  ${P.shown(one.release)}: ${w}`);
    F.finish(/BACK on/.test(w) ? 0 : 1, /BACK on/.test(w) ? `RELEASED ${P.shown(one.release)}` : `STOPPED: ${P.shown(one.release)} ${w}`);
  }

  if (o.verb === 'release-agreed') {
    const staged = fleet.facts.filter((f) => heldFor(f, o.id)), words = fleet.facts.filter((f) => typeof f.paused !== 'boolean').map((f) => ({ f, word: f.noUser === true ? P.NO_USER : f.noDeployment === true ? 'no Deployment stands' : 'its Deployment not read' }));
    F.out(`release-agreed on ${P.shown(o.id, 40)}: ${staged.length} release(s) staged and held — ONE fixed read inside each one's pod (its flag file, ${O.FLAG_PATH}), its reply a closed word`);
    for (const { f, word } of words) F.out(`  leave   ${P.shown(f.release)}: ${word} — left alone`);
    for (const f of staged) {
      await tick();
      const read = readPods(run, o.namespace, user(f)), pods = M.livePods(read || []), pod = pods.map((p) => (p.metadata || {}).name).find((n) => typeof n === 'string' && /^[a-z0-9](?:[-a-z0-9.]{0,251}[a-z0-9])?$/.test(n));
      let word = read === null ? 'its pods not read' : 'unread';   // r10489 (3): a pod list not read is said as such
      if (pod) { const r = run('kubectl', O.flagReadArgv({ pod, ns: o.namespace }), { act: `read the flag of ${f.release}` }); F.stoppedBy(r); word = r.ok ? O.agreedOf(r.stdout, o.id) : O.noFlag(r) ? 'no flag' : 'unread'; }
      words.push({ f, word });
      F.out(`  ${word === 'agreed' ? 'WRITE release' : 'leave  '} ${P.shown(f.release)}: ${word}${word === 'unread' || word === 'its pods not read' ? ' — left alone' : ''}`);
    }
    const agreed = words.filter((x) => x.word === 'agreed');
    // a flag nobody read is no answer: the verb says how many it did not read and ends non-zero, whatever the others agreed
    const dark = words.filter((x) => /^unread$|not read$/.test(x.word)).length, bare = words.filter((x) => x.word === 'no Deployment stands').length, other = words.filter((x) => x.word === P.NO_USER).length;
    if (!agreed.length) F.finish(dark ? 1 : 0, `${dark ? 'NOTHING RELEASED' : 'NOTHING TO RELEASE'}: no flag agreed (${words.length - dark - bare - other} read${bare ? `, ${bare} with no Deployment` : ''}${other ? `, ${other} not of this chart` : ''}${dark ? `, ${dark} NOT READ` : ''})`);
    second(dark);
    const done = [];
    for (const { f } of agreed) { const w = await releaseOne(f, { waitPod: false }); F.out(`  ${P.shown(f.release)}: ${w}`); if (/^released/.test(w)) done.push(f.release); }
    F.finish(done.length === agreed.length && !dark ? 0 : 1, `RELEASED ${done.length} of ${agreed.length} agreed${dark ? `, ${dark} NOT READ` : ''}: ${done.map((n) => P.shown(n)).join(', ') || 'none'}; left alone: ${words.filter((x) => x.word !== 'agreed').map((x) => `${P.shown(x.f.release)} (${x.word})`).join(', ') || 'none'}`);
  }

  if (o.verb === 'back') {
    const off = keptOff(one);
    if (off) F.finish(1, `REFUSED ${P.shown(one.release)}: ${off} — NOTHING WRITTEN`);
    if (one.adopted !== true) F.finish(1, `REFUSED ${P.shown(one.release)}: not adopted — NOTHING WRITTEN`);
    let argv; try { argv = P.stageArgv({ release: one.release, namespace: o.namespace, chart: o.chart, id: o.id, sets: o.sets }); } catch (e) { F.finish(2, String(e.message)); }
    F.out(`back ${P.shown(one.release)} on ${P.shown(o.id, 40)} — two acts`, `  WRITE stage ${P.shown(one.release)} HELD with the corrected chart (restarts nothing; a broken pod stays broken)`, '  read  read back: staged and held, the corrected template pending', `  WRITE release ${P.shown(one.release)} by the owner's hand (Recreate stops the broken pod, starts the corrected one)`, `  read  wait for its pod (${o.podWaitMinutes} min at most)`);
    second();
    await F.beforeWrite();
    const u = run('helm', argv, { act: `stage ${one.release} (back)` });
    F.stoppedBy(u);
    if (!u.ok) F.finish(1, `STOPPED at the staging of ${P.shown(one.release)}${u.words ? ` — ${u.words}` : ''}: nothing after it was run`);
    const b = await waitUntilAsync(() => { const x = P.readBack(readFacts(run, o.namespace, { name: one.release, status: 'deployed' }), o.id); return { done: x.why !== 'not observed yet', x }; }, { deadlineMs: 30000, everyMs: 2000 });
    if (!b.last.x.ok) F.finish(1, `STOPPED at the read-back of ${P.shown(one.release)}: ${b.last.x.why}${b.last.x.why === 'a pod of the new template stands while held' ? ' (the corrected staging did not change the template: nothing new to take it back to)' : ''}`);
    F.out(`  read back ${P.shown(one.release)}: staged and held`);
    const w = await releaseOne(one, { waitPod: true });
    F.out(`  ${P.shown(one.release)}: ${w}`);
    F.finish(/BACK on/.test(w) ? 0 : 1, /BACK on/.test(w) ? `BACK: ${P.shown(one.release)} on its corrected template` : `STOPPED: ${P.shown(one.release)} ${w}`);
  }

  if (o.verb === 'rekey') {
    const off = keptOff(one);
    if (off) F.finish(1, `REFUSED ${P.shown(one.release)}: ${off} — NOTHING WRITTEN`);
    if (one.adopted !== true || one.hasKey !== true) F.finish(1, `REFUSED ${P.shown(one.release)}: not adopted with a key — adopt it first — NOTHING WRITTEN`);
    const recR = run('kubectl', ['get', 'configmap', O.RECORD_MAP, '-n', o.serviceNs, '-o', 'json'], { act: 'read the record' }), rec = json(recR);
    const inRecord = rec ? O.recordChanged((rec.data || {})[O.RECORD_KEY] || '', {}).ok && JSON.parse((rec.data || {})[O.RECORD_KEY]).rows.some((r) => r.deployment === one.deployment) : false;
    if (!rec && !O.notFound(recR, O.RECORD_MAP)) F.finish(1, `REFUSED: the record could not be read — NOTHING WRITTEN`);
    F.out(`rekey ${P.shown(one.release)}`, `  WRITE a new seed into ${P.shown(one.release)}'s road (a private values file, HELD; nothing restarts)`, ...(inRecord ? [`  WRITE the record's row of ${P.shown(one.deployment)}: the new public half`] : ['  (not in a standing record: no row to follow)']), '  a pod keeps answering «not known» until its mounted file refreshes; it asks again at its next press');
    second();
    const scratch = makeScratch(); F.setScratch(scratch);
    const seed = crypto.randomBytes(32).toString('base64');
    let argv; try { argv = O.rekeyArgv({ release: one.release, namespace: o.namespace, chart: o.chart, valuesFile: scratch.file(`${one.release}.json`, P.seedValuesText({ url: o.url, key: seed })) }); } catch (e) { F.finish(2, String(e.message)); }
    await tick();
    const dry = run('helm', [...argv, '--dry-run=server', '-o', 'json'], { act: `the dry run of ${one.release}` }), stored = run('helm', ['get', 'manifest', one.release, '-n', o.namespace], { act: `read ${one.release}'s stored manifest` });
    F.stoppedBy(dry); F.stoppedBy(stored);
    let man = null; try { man = JSON.parse(dry.stdout).manifest; } catch { /* unread */ }
    const s = stored.ok ? M.manifestObjects(stored.stdout) : null, r = typeof man === 'string' ? M.manifestObjects(man) : null;
    if (!s || !r || s.unread || r.unread) F.finish(1, `REFUSED ${P.shown(one.release)}: its stored manifest or its dry run could not be read — NOTHING WRITTEN`);
    const ok = P.adoptDiffOk(P.diffOf({ stored: s.objects, rendered: r.objects, secretRefs: M.storedSecretRefs(s.objects) }, { sideReviewed: true }), { deployment: one.deployment });
    if (!ok.ok) F.finish(1, `REFUSED ${P.shown(one.release)}: its rekey would change more than the road's field (${ok.template ? 'the pod template' : ok.extra.map((e) => P.shown(e, 80)).join(', ')}) — NOTHING WRITTEN`);
    await F.beforeWrite();
    const u = run('helm', argv, { act: `rekey ${one.release}` });
    F.stoppedBy(u);
    if (!u.ok) F.finish(1, `STOPPED at the rekey of ${P.shown(one.release)}${u.words ? ` — ${u.words}` : ''}: the record is unchanged`);
    const b = await waitUntilAsync(() => { const x = O.keyReadBack(one, readFacts(run, o.namespace, { name: one.release, status: 'deployed' })); return { done: x.why !== 'not observed yet', x }; }, { deadlineMs: 30000, everyMs: 2000 });
    if (!b.last.x.ok) F.finish(1, `STOPPED: ${P.shown(one.release)} read back ${b.last.x.why} — the record is unchanged`);
    F.out(`  rekeyed ${P.shown(one.release)}: ${b.last.x.why} (read from the live workload)`);
    if (inRecord) {
      const rc = O.recordChanged(rec.data[O.RECORD_KEY], { row: { deployment: one.deployment, pub: W.publicOfSeed(seed, crypto) } });
      if (!rc.ok) F.finish(1, `STOPPED: the record's row could not follow (${rc.why}) — that pod's presses answer «not known» until the record is re-applied by the open`);
      await F.beforeWrite();
      const ap = run('kubectl', ['replace', '-f', '-', '-o', 'name'], { input: JSON.stringify(O.recordMap({ serviceNs: o.serviceNs, text: rc.text, resourceVersion: (rec.metadata || {}).resourceVersion })), act: 'the record\'s row' });   // r7627: conditional on the version read
      F.stoppedBy(ap);
      if (!ap.ok) F.finish(1, `STOPPED at the record's row${/conflict|has been modified/i.test(ap.stderr) ? ' — the record changed since it was read (another by-hand verb ran meanwhile)' : ap.words ? ` — ${ap.words}` : ''}: that pod's presses answer «not known» until the record carries its new key — close.mjs, then the open again (the open renders the record from the stored keys)`);
      F.out(`  the record's row of ${P.shown(one.deployment)}: the new public half`);
    }
    F.finish(0, `REKEYED ${P.shown(one.release)}${inRecord ? ', its record row following' : ''}`);
  }
}
main().catch((e) => { lastWords(`STOPPED: ${String(e && e.message).slice(0, 200)}\n`); process.exit(1); });   // the output's reader may be gone: the error stream takes it then
