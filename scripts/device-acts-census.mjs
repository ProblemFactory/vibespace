// THE `by` CENSUS (lane device-act-audit, design q-042 D4): a hub act on a device is never anonymous. Every call of a device
// client method that can send an act / code op (src/device-acts.js CLIENT_ACT_METHODS — test-device-acts proves that list
// against src/agentd/client.js) in the hub's sources (src/** but the browser's src/lib/**, plus server.js) passes a `by`
// AT THE CALL: an object argument with a `by` property (`{ timeoutMs, by }`, `{ by: 'system:writer-sweep' }`). A call
// without one is RED with its file:line — the ONE send point would refuse it at run time (`act_without_by`), this finds it
// before. `tcpForward` is an act only with a host argument (a loopback port is a read). Parsed with acorn (a string or a
// comment that names a method is never a call). Used by scripts/test-architecture.mjs (the census row) and
// scripts/test-device-acts.mjs (the census + a mutant that drops `by` from a hosts.js runCmd ⇒ RED).
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const acorn = require('acorn');

function walk(node, fn) {
  if (!node || typeof node.type !== 'string') return;
  fn(node);
  for (const k of Object.keys(node)) {
    if (k === 'loc' || k === 'start' || k === 'end') continue;
    const v = node[k];
    if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') walk(x, fn); }
    else if (v && typeof v.type === 'string') walk(v, fn);
  }
}
const hasBy = (args) => args.some((a) => a && a.type === 'ObjectExpression' && a.properties.some((p) => p.type === 'Property' && !p.computed && ((p.key.type === 'Identifier' && p.key.name === 'by') || (p.key.type === 'Literal' && p.key.value === 'by'))));

/** The hub's source files the census reads (repo-relative). */
export function censusFiles(root) {
  const all = execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', 'src', 'server.js'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  return all.filter((f) => f.endsWith('.js') && !f.startsWith('src/lib/') && f !== 'src/agentd/client.js' && fs.existsSync(path.join(root, f)));
}

/** → { calls: [{file, line, method, ok}], missing: [...the calls without a by] }. `override` = { file: text } (a mutant). */
export function censusActCalls({ root, files = null, override = {} } = {}) {
  const DA = require(path.join(root, 'src', 'device-acts.js'));
  const methods = new Set(DA.CLIENT_ACT_METHODS);
  const calls = [];
  for (const f of files || censusFiles(root)) {
    const text = Object.prototype.hasOwnProperty.call(override, f) ? override[f] : fs.readFileSync(path.join(root, f), 'utf8');
    if (!DA.CLIENT_ACT_METHODS.some((m) => text.includes('.' + m + '('))) continue;
    let ast;
    const opts = (sourceType) => ({ ecmaVersion: 'latest', sourceType, allowHashBang: true, locations: true, allowReturnOutsideFunction: sourceType === 'script', allowAwaitOutsideFunction: true });
    try { ast = acorn.parse(text, opts('script')); }
    catch { try { ast = acorn.parse(text, opts('module')); } catch (e) { calls.push({ file: f, line: (e.loc && e.loc.line) || 0, method: '(parse)', ok: false, why: 'unparseable: ' + e.message }); continue; } }
    walk(ast, (n) => {
      if (n.type !== 'CallExpression' || !n.callee || n.callee.type !== 'MemberExpression' || n.callee.computed) return;
      const m = n.callee.property && n.callee.property.name;
      if (!methods.has(m)) return;
      const hostArg = DA.HOST_ARG_METHODS[m];
      if (hostArg != null) { const a = n.arguments[hostArg]; if (!a || (a.type === 'Identifier' && a.name === 'undefined')) return; }
      calls.push({ file: f, line: n.loc.start.line, method: m, ok: hasBy(n.arguments) });
    });
  }
  return { calls, missing: calls.filter((c) => !c.ok) };
}

// ── WHO PRESSED (row B-0577) ─────────────────────────────────────────────────────────────────────────────────────────
// A person's press on another machine is judged as that person's act; one asked in the hub's own name (`system:…`) is judged by that
// machine's Hub automation list, though somebody pressed. censusHubNamed finds every place that asks in the hub's own name:
//   · the name written out (`'system:ctx-sync'`), a function's default aside;
//   · a call that hands no `by` to a function whose default is such a name (`hosts._hostShell(h, script, { timeoutMs })`), or to one of
//     FALL_BACK, whose own body falls back to it. Another function that does so inside its body belongs in FALL_BACK: nothing here finds it.
// HUB_NAMED holds each of them with its answer to one question — CAN A PERSON'S PRESS COME THIS WAY UNNAMED? — and why. A new place is red
// until it is answered here; so is one that went.

const HUB_NAME = /^system:[a-z][a-z-]*$/;
/** Functions that take `by` and act in the hub's own name without one, by a line of their body: the sweep and the look before a start, the mounts, a knob. */
const FALL_BACK = { sweepWriters: null, findKeeperFor: null, setTweaks: null, mountPush: null, mountPull: null, unmount: /\bmachineMounts$/, remount: /\bmachineMounts$/, onMachineUnpaired: /\bmachineMounts$/, deviceFolderMount: null };
/** Names other code uses too: which receiver makes the call one of these functions. */
const RECEIVER = { call: /(?:\bacc\(\)|\baccess)$/, find: /\bholds$/, holderOf: /\bholds$/, test: /\bhosts$/, pin: /\bma$/, homeDir: /\bhosts(?:\(\))?$/, ...Object.fromEntries(Object.entries(FALL_BACK).filter(([, at]) => at)) };
/** The cluster's own names for groups and accounts: nobody who asks. */
const NOT_ASKERS = ['src/fleet-open-plan.js'];
const OWN_LINK = 'src/agentd/client.js';

const paramsOf = (fn) => fn.params.map((p, i) => {
  if (p.type === 'AssignmentPattern' && p.left.type === 'Identifier' && p.left.name === 'by') return { at: i, value: p.right };
  const o = p.type === 'AssignmentPattern' ? p.left : p;
  if (o.type !== 'ObjectPattern') return null;
  const own = o.properties.find((x) => x.type === 'Property' && x.value.type === 'AssignmentPattern' && x.value.left.name === 'by');
  return own ? { value: own.value.right } : null;
}).find(Boolean) || null;

/** → [{ file, what, n, lines }]: `what` = the name written out, or `<function>()` for a call that names nobody. `override` = { file: text } (a copy). */
export function censusHubNamed({ root, override = {} } = {}) {
  const parsed = [], defaults = new Map(Object.keys(FALL_BACK).map((name) => [name, {}])), hubDefault = new Set(), found = new Map();
  for (const f of [...new Set([...censusFiles(root), OWN_LINK, ...Object.keys(override)])]) {
    if (NOT_ASKERS.includes(f)) continue;
    const text = Object.prototype.hasOwnProperty.call(override, f) ? override[f] : fs.readFileSync(path.join(root, f), 'utf8');
    const opts = (sourceType) => ({ ecmaVersion: 'latest', sourceType, allowHashBang: true, locations: true, allowReturnOutsideFunction: sourceType === 'script', allowAwaitOutsideFunction: true });
    let ast; try { ast = acorn.parse(text, opts('script')); } catch { ast = acorn.parse(text, opts('module')); }
    parsed.push({ f, text, ast });
    walk(ast, (n) => {
      const fn = /Function/.test(n.type) ? n : (n.type === 'MethodDefinition' || n.type === 'Property') && n.value && /Function/.test(n.value.type) ? n.value : null;
      const name = fn && (n === fn ? fn.id && fn.id.name : !n.computed && n.key.name), by = name && paramsOf(fn);
      if (by && by.value.type === 'Literal' && HUB_NAME.test(String(by.value.value))) { defaults.set(name, by); hubDefault.add(`${f}:${by.value.start}`); }
    });
  }
  const add = (f, what, line) => { const k = `${f}\n${what}`, r = found.get(k) || { file: f, what, n: 0, lines: [] }; r.n++; r.lines.push(line); found.set(k, r); };
  for (const { f, text, ast } of parsed) walk(ast, (n) => {
    if (n.type === 'Literal' && typeof n.value === 'string' && n.value.startsWith('system:') && !hubDefault.has(`${f}:${n.start}`)) add(f, n.value, n.loc.start.line);
    if (n.type === 'TemplateElement' && String(n.value.cooked).startsWith('system:')) add(f, String(n.value.cooked), n.loc.start.line);
    if (n.type !== 'CallExpression') return;
    const c = n.callee, member = c.type === 'MemberExpression' && !c.computed, name = member ? c.property.name : c.name;
    if (name === 'bySystem') add(f, 'bySystem()', n.loc.start.line);
    const d = Object.prototype.hasOwnProperty.call(RECEIVER, name) && !(member && RECEIVER[name].test(text.slice(c.object.start, c.object.end))) ? null : defaults.get(name);
    if (d && !(d.at != null ? n.arguments[d.at] : hasBy(n.arguments))) add(f, `${name}()`, n.loc.start.line);
  });
  return [...found.values()];
}

/** [file, what, how many, CAN A PERSON'S PRESS COME THIS WAY UNNAMED?, why] */
export const HUB_NAMED = [
  ['server.js', 'system:graduate', 1, 'no', 'a machine moved over by the hub itself, by ssh: the name stands in a notice'],
  ['src/agentd/client.js', 'system:device-upgrade', 1, 'yes', '«Update now» goes by the list, as an update by itself does; its answer stands beside the button'],
  ['src/agentd/client.js', 'system:unit-cure', 1, 'no', 'a pressed update carries its consent'],
  ['src/agentd/client.js', 'system:window-track', 1, 'no', 'a window watched again after a break: whoever pinned it first'],
  ['src/conversation-spec.js', 'system:automation-', 1, 'no', 'an automation key\'s own name'],
  ['src/ctx-sync.js', 'system:ctx-sync', 1, 'no', 'a timer, and an agent\'s next turn'],
  ['src/device-mount.js', 'system:device-mount', 1, 'no', 'the presser first'],
  ['src/hosts.js', '_hostShell()', 9, 'yes', 'the agent tools, the accounts and their usage on that machine, a key brought over, a workflow\'s view'],
  ['src/hosts.js', 'system:device-upgrade', 2, 'no', 'the name stands in a notice'],
  ['src/hosts.js', 'system:transcript-fetch', 1, 'yes', 'a conversation of that machine opened'],
  ['src/hosts.js', 'system:usage-harvest', 3, 'yes', 'a timer; the Usage window waits for it too'],
  ['src/hub-act-policy.js', 'system:terminal-end', 1, 'no', 'the end nobody asked for, by its definition'],
  ['src/hub-act-policy.js', 'system:usage-harvest', 1, 'no', 'the name read, for a notice\'s words'],
  ['src/incident.js', '_hostShell()', 1, 'yes', 'a report\'s part from that machine'],
  ['src/machine-mounts.js', 'system:machine-mounts', 3, 'no', 'the presser first; the other two are the timer\'s look at each mount'],
  ['src/port-forward.js', 'system:port-forward', 4, 'yes', 'the ports looked up, and a forward to another address of that machine\'s network'],
  ['src/remote-fs.js', 'system:remote-fs', 1, 'yes', 'the files\' doors name their person; the model menu does not'],
  ['src/server/apps-engine.js', 'call()', 14, 'yes', 'an app removed by its owner; the plans and lists ask nothing of the list'],
  ['src/server/apps-engine.js', 'installPackage()', 3, 'yes', 'an app installed or moved'],
  ['src/server/apps-engine.js', 'system:apps', 2, 'no', 'the presser first'],
  ['src/server/browser-keeper.js', 'call()', 1, 'yes', 'a profile\'s browser started there, its folder removed'],
  ['src/server/conversation-deliver.js', 'bySystem()', 1, 'yes', 'a message to a conversation of that machine, where the door it came by names nobody'],
  ['src/server/delivery-wake.js', 'system:deliveries', 1, 'no', 'an owed message wakes its conversation: nobody presses then'],
  ['src/server/design-engine.js', 'onMachine()', 3, 'no', 'reads alone, never asked about; a knob\'s write names its person'],
  ['src/server/desktop-access.js', 'installPackage()', 1, 'no', 'hands on what its caller gave, the person too'],
  ['src/server/desktop-access.js', 'system:desktop-access', 2, 'no', 'the presser first; the other is a look at the microphone, a read'],
  ['src/server/desktop-app-keeper.js', 'call()', 11, 'no', 'windows opened, closed, listed: never asked about'],
  ['src/server/desktop-webrtc.js', 'system:desktop-webrtc', 2, 'yes', 'a Mac\'s screen opened: its helper is sent there first'],
  ['src/server/device-alerts.js', 'system:device-upgrade', 1, 'no', 'the name stands in a notice'],
  ['src/server/device-upgrade-watch.js', 'system:device-upgrade', 1, 'no', 'the name stands in a notice'],
  ['src/server/remote-cli.js', '_hostShell()', 1, 'no', 'hands on what its caller gave: the next line\'s'],
  ['src/server/remote-cli.js', 'system:cli-where', 1, 'no', 'a look where a program stands, a read, sent with consent whoever starts'],
  ['src/server/stdout/claude-stream-json.js', '_hostShell()', 1, 'yes', 'a chat\'s first look whether its folder is a worktree'],
  ['src/server/sysinfo-wiring.js', '_hostShell()', 2, 'yes', 'the Resources panel of a machine whose agent is older'],
  ['src/server/task-groups-wiring.js', 'homeDir()', 2, 'no', 'the shared folder\'s sync: a timer, and an agent\'s next turn'],
  ['src/server/usage-pool-engine.js', 'system:usage-pool', 2, 'no', 'this computer\'s own agent, asked about nowhere'],
  ['src/spawn/dial.js', 'system:session-end', 1, 'no', 'a start that failed clears up after itself'],
  ['src/spawn/local.js', 'sweepWriters()', 1, 'no', 'this computer\'s own programs, asked about nowhere'],
  ['src/spawn/dial.js', 'system:spawn', 3, 'no', 'the presser first'],
  ['src/writer-sweep.js', 'system:writer-sweep', 1, 'no', 'the presser first'],
  ['src/ws-create.js', 'system:spawn', 2, 'no', 'the presser first'],
  ['src/ws-handler.js', 'system:session-end', 1, 'no', 'the presser first'],
  ['server.js', 'agentdMintDialPair()', 1, 'no', 'hands on what its caller gave; the name stands in a notice'],
  ['src/routes/desktop-apps.js', 'call()', 1, 'no', 'facts read again, never asked about'],
  ['src/routes/files.js', 'dirComplete()', 1, 'no', 'the files\' door is bound to its person'],
  ['src/routes/files.js', 'dirSlice()', 1, 'no', 'the files\' door is bound to its person'],
  ['src/routes/opencode.js', 'call()', 1, 'no', 'another function of that name: this computer\'s'],
];
