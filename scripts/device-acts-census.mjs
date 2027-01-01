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

const LISTED = new Map();
/** The hub's source files the census reads (repo-relative); listed once a process. */
export function censusFiles(root) {
  if (LISTED.has(root)) return LISTED.get(root);
  const all = execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', 'src', 'server.js'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  LISTED.set(root, all.filter((f) => f.endsWith('.js') && !f.startsWith('src/lib/') && f !== 'src/agentd/client.js' && fs.existsSync(path.join(root, f))));
  return LISTED.get(root);
}

// ONE READING OF A FILE, KEPT (r17425): the hub's sources are read once a process, and a file is parsed only if its text holds what a census asks
// for; the scenes of a suite that change one file (`override`) read that one anew, over the kept rest. A tree is taken to stand still under a suite.
const KEPT = new Map();
const own = (override, f) => Object.prototype.hasOwnProperty.call(override, f);
/** a file as the censuses read it: `facts()` (its one parse), `holds(re)` (is the text worth that parse; asked once for each pattern) */
function sheet(text) {
  let facts = null; const held = new Map();
  return { facts: () => (facts = facts || factsOf(text)), holds: (re) => { if (!held.has(re)) held.set(re, re.test(text)); return held.get(re); } };
}
const sheetOf = (root, f, override) => {
  if (own(override, f)) return sheet(override[f]);
  const k = path.join(root, f); if (!KEPT.has(k)) KEPT.set(k, sheet(fs.readFileSync(k, 'utf8')));
  return KEPT.get(k);
};
/** line of a place in a text, as the parser counts them (its own count doubles the time of a parse) */
const linesOf = (text) => { const at = [0]; for (const m of text.matchAll(/\r\n?|[\n\u2028\u2029]/g)) at.push(m.index + m[0].length); return (pos) => { let a = 0, b = at.length; while (b - a > 1) { const m = (a + b) >> 1; if (at[m] <= pos) a = m; else b = m; } return a + 1; }; };
/** → { error } or { named, marks }: `named` = the functions whose `by` has a name of the hub for its default; `marks`, in the text's order = each
 *  `system:…` written out ({ what, start }) and each call ({ call, member, receiver, argc, by, none }) */
function factsOf(text) {
  const opts = (sourceType) => ({ ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: sourceType === 'script', allowAwaitOutsideFunction: true });
  let ast; try { ast = acorn.parse(text, opts('script')); } catch { try { ast = acorn.parse(text, opts('module')); } catch (error) { return { error, named: [], marks: [] }; } }
  const line = linesOf(text), named = [], marks = [];
  walk(ast, (n) => {
    const fn = /Function/.test(n.type) ? n : (n.type === 'MethodDefinition' || n.type === 'Property') && n.value && /Function/.test(n.value.type) ? n.value : null;
    const of = fn && (n === fn ? fn.id && fn.id.name : !n.computed && n.key.name), by = of && paramsOf(fn);
    if (by && by.value.type === 'Literal' && HUB_NAME.test(String(by.value.value))) named.push({ name: of, at: by.at, start: by.value.start });
    if (n.type === 'Literal' && typeof n.value === 'string' && n.value.startsWith('system:')) marks.push({ what: n.value, start: n.start, line: line(n.start) });
    if (n.type === 'TemplateElement' && String(n.value.cooked).startsWith('system:')) marks.push({ what: String(n.value.cooked), start: -1, line: line(n.start) });
    if (n.type !== 'CallExpression' || !n.callee) return;
    const c = n.callee, member = c.type === 'MemberExpression' && !c.computed, name = member ? c.property.name : c.name;
    if (name) marks.push({ call: name, member, receiver: member && Object.prototype.hasOwnProperty.call(RECEIVER, name) ? text.slice(c.object.start, c.object.end) : '', argc: n.arguments.length, by: hasBy(n.arguments), none: n.arguments.map((a) => a.type === 'Identifier' && a.name === 'undefined'), line: line(n.start) });
  });
  const defaults = new Set(named.map((d) => d.start));
  return { named, marks: marks.filter((m) => m.call || !defaults.has(m.start)) };
}

/** → { calls: [{file, line, method, ok}], missing: [...the calls without a by] }. `override` = { file: text } (a mutant). */
export function censusActCalls({ root, files = null, override = {} } = {}) {
  const DA = require(path.join(root, 'src', 'device-acts.js'));
  const methods = new Set(DA.CLIENT_ACT_METHODS), asked = patternOf('acts', DA.CLIENT_ACT_METHODS, () => `\\.(?:${DA.CLIENT_ACT_METHODS.join('|')})\\(`);
  const calls = [];
  for (const f of files || censusFiles(root)) {
    const at = sheetOf(root, f, override); if (!at.holds(asked)) continue;
    const { error: e, marks } = at.facts();
    if (e) { calls.push({ file: f, line: (e.loc && e.loc.line) || 0, method: '(parse)', ok: false, why: 'unparseable: ' + e.message }); continue; }
    for (const m of marks) {
      if (!m.call || !m.member || !methods.has(m.call)) continue;
      const hostArg = DA.HOST_ARG_METHODS[m.call];
      if (hostArg != null && (m.argc <= hostArg || m.none[hostArg])) continue;
      calls.push({ file: f, line: m.line, method: m.call, ok: m.by });
    }
  }
  return { calls, missing: calls.filter((c) => !c.ok) };
}
/** one RegExp for one list of names, so that a kept file is asked each pattern once */
const PATTERNS = new Map();
function patternOf(tag, names, source) { const k = `${tag} ${[...names].join()}`; if (!PATTERNS.has(k)) PATTERNS.set(k, new RegExp(source())); return PATTERNS.get(k); }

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
const FALL_BACK = { sweepWriters: null, findKeeperFor: null, setTweaks: null, mountPush: null, mountPull: null, unmount: /\bmachineMounts$/, remount: /\bmachineMounts$/, onMachineUnpaired: /\bmachineMounts$/, deviceFolderMount: null,
  // row B-1bcc: the looks and changes on a machine that hand their asker on
  accountsStatus: null, renameHostSubDir: null, cliPrimaryKey: /\bhosts$/, backendStatus: null, agentToolsStatus: null, fetchWorkflowState: null, readRemoteOAuth: null, readRemoteSubOAuth: null, readRemotePassiveUsage: null,
  fetchTranscript: null, fetchSessionJsonl: null, fetchCodexJsonl: null, fetchAgentJsonl: null, remoteSysinfo: null, remoteProcs: null, captureRemote: null };
/** Names other code uses too: which receiver makes the call one of these functions. */
const RECEIVER = { call: /(?:\bacc\(\)|\baccess)$/, find: /\bholds$/, holderOf: /\bholds$/, test: /\bhosts$/, pin: /\bma$/, homeDir: /\bhosts(?:\(\))?$/, detect: /(?:\bportForwards|^this)$/, ...Object.fromEntries(Object.entries(FALL_BACK).filter(([, at]) => at)) };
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

/** a text that writes a name of the hub out, or its beginning (a quote, or a value inside a template, stands right before it) */
const WRITES_ONE = /['"`}]system:/;
/** a text that may call one of `names` (its parse decides): by its name, or, for a name that other code uses too, behind the receiver that makes it
 *  ours. A comment written between a name and its bracket, or a receiver and its dot, is not seen. */
const callsOne = (names) => patternOf('calls', names, () => {
  const plain = names.filter((n) => !Object.prototype.hasOwnProperty.call(RECEIVER, n)), CALL = '[\\s)]*(?:\\?\\.\\s*)?\\(', esc = (n) => n.replace(/\$/g, '\\$&');
  return [`(?:${plain.map(esc).join('|')})${CALL}`, ...names.filter((n) => !plain.includes(n)).map((n) => `(?:${RECEIVER[n].source.replace(/\^/g, '\\b').replace(/\$$/, '')})[\\s)]*\\??\\.\\s*${esc(n)}${CALL}`)].join('|');
});

/** → [{ file, what, n, lines }]: `what` = the name written out, or `<function>()` for a call that names nobody. `override` = { file: text } (a copy). */
export function censusHubNamed({ root, override = {} } = {}) {
  const files = [...new Set([...censusFiles(root), OWN_LINK, ...Object.keys(override)])].filter((f) => !NOT_ASKERS.includes(f)).map((f) => ({ f, at: sheetOf(root, f, override) }));
  const facts = ({ at }) => { const r = at.facts(); if (r.error) throw r.error; return r; };
  const defaults = new Map(Object.keys(FALL_BACK).map((name) => [name, {}])), found = new Map();
  for (const x of files) if (x.at.holds(WRITES_ONE)) for (const d of facts(x).named) defaults.set(d.name, d);
  const asked = callsOne([...defaults.keys(), 'bySystem'].sort());
  const add = (f, what, line) => { const k = `${f}\n${what}`, r = found.get(k) || { file: f, what, n: 0, lines: [] }; r.n++; r.lines.push(line); found.set(k, r); };
  for (const x of files) if (x.at.holds(WRITES_ONE) || x.at.holds(asked)) for (const m of facts(x).marks) {
    if (!m.call) { add(x.f, m.what, m.line); continue; }
    if (m.call === 'bySystem') add(x.f, 'bySystem()', m.line);
    const d = Object.prototype.hasOwnProperty.call(RECEIVER, m.call) && !(m.member && RECEIVER[m.call].test(m.receiver)) ? null : defaults.get(m.call);
    if (d && !(d.at != null ? m.argc > d.at : m.by)) add(x.f, `${m.call}()`, m.line);
  }
  return [...found.values()];
}

/** [file, what, how many, CAN A PERSON'S PRESS COME THIS WAY UNNAMED?, why] */
export const HUB_NAMED = [
  ['server.js', 'system:graduate', 2, 'no', 'a machine moved over by the hub itself, by ssh: that machine\'s list is asked first, then the act; a pressed move is its person\'s'],
  ['src/agentd/client.js', 'system:device-upgrade', 1, 'no', 'an update by itself; a pressed «Update now» is its person\'s'],
  ['src/agentd/client.js', 'system:unit-cure', 1, 'no', 'a pressed update carries its consent'],
  ['src/agentd/client.js', 'system:window-track', 1, 'no', 'a window watched again after a break: whoever pinned it first'],
  ['src/conversation-spec.js', 'system:automation-', 1, 'no', 'an automation key\'s own name'],
  ['src/ctx-sync.js', 'system:ctx-sync', 1, 'no', 'a timer, and an agent\'s next turn'],
  ['src/device-mount.js', 'system:device-mount', 1, 'no', 'the presser first'],
  ['server.js', 'harvestUsage()', 1, 'no', 'a timer; the Usage window\'s own request names its person'],
  ['src/hosts.js', 'fetchTranscript()', 2, 'no', 'hand on what their caller gave: the next line\'s'],
  ['src/hosts.js', 'system:device-upgrade', 2, 'no', 'the name stands in a notice'],
  ['src/hosts.js', 'system:hosts', 1, 'no', 'an account\'s folder renamed on a machine reached by ssh: whoever its caller names first (no caller does: the next file\'s fold)'],
  ['src/hosts.js', 'system:transcript-fetch', 1, 'no', 'the opener first, one who meets the hub\'s own fetch too'],
  ['src/hub-act-policy.js', 'system:ctx-sync', 1, 'no', 'the name read, for a notice\'s words'],
  ['src/hub-act-policy.js', 'system:device-upgrade', 1, 'no', 'the agent of a machine reached by ssh laid, started or updated by itself; a press goes by its person\'s own name or its consent'],
  ['src/hub-act-policy.js', 'system:graduate', 1, 'no', 'the name read, for a notice\'s words'],
  ['src/hub-act-policy.js', 'system:terminal-end', 1, 'no', 'the end nobody asked for, by its definition'],
  ['src/hub-act-policy.js', 'system:usage-harvest', 1, 'no', 'the name read, for a notice\'s words'],
  ['src/machine-mounts.js', 'system:machine-mounts', 3, 'no', 'the presser first; the other two are the timer\'s look at each mount'],
  ['src/port-forward.js', 'detect()', 1, 'no', 'a timer looks for new ports; the Ports panel\'s look names its person'],
  ['src/port-forward.js', 'system:port-forward', 1, 'no', 'a forward somebody made keeps their name for its connections; one made before names were kept has none, and the looks at a start, a link or a heal are the hub\'s'],
  ['src/remote-fs.js', 'system:remote-fs', 1, 'no', 'the files\' doors, the model menu and a design\'s reads and knobs name their person (`as`); without one: an agent\'s own routes, a published page\'s ticket, what a page does by itself'],
  ['src/server/apps-engine.js', 'call()', 9, 'no', 'the plans, the lists, the staged files; an agent\'s own app is asked in that agent\'s name'],
  ['src/server/apps-engine.js', 'system:apps', 3, 'no', 'the presser first; the third puts a rebuilt machine\'s apps back at a start'],
  ['src/server/browser-keeper.js', 'system:browser', 1, 'no', 'row B-1c15: the network of a paired computer that a browser goes out by, and its time zone: whoever pressed the start first (`act`); an agent\'s start, a restart of the hub and a way lent anew are nobody\'s press'],
  ['src/server/browser-keeper.js', 'call()', 1, 'no', 'a start and a removal hand on their presser (`act`); an agent\'s first command there is no press'],
  ['src/server/conversation-deliver.js', 'bySystem()', 1, 'no', 'a message a person sent is that person\'s, an agent\'s names it; the rest are the hub\'s own'],
  ['src/server/delivery-wake.js', 'system:deliveries', 1, 'no', 'an owed message wakes its conversation: nobody presses then'],
  ['src/server/account-usage-routes.js', 'renameHostSubDir()', 1, 'no', 'the hub\'s own fold of two records of one account: whoever looks at that machine\'s accounts asked for the look, never for a folder there to be moved'],
  ['src/server/design-engine.js', 'onMachine()', 1, 'no', 'the tokens of a design system, read for an agent\'s order: nobody presses then; a design\'s reads and knobs hand on whoever asked'],
  ['src/server/desktop-access.js', 'installPackage()', 1, 'no', 'hands on what its caller gave, the person too'],
  ['src/server/desktop-access.js', 'system:desktop-access', 2, 'no', 'the presser first; the other is a look at the microphone, a read'],
  ['src/server/desktop-app-keeper.js', 'call()', 11, 'no', 'windows opened, closed, listed: never asked about'],
  ['src/server/desktop-webrtc.js', 'pushMacHelper()', 1, 'no', 'a signed helper in place of one that runs: nobody asked; the one a picture cannot start without is its opener\'s'],
  ['src/server/device-alerts.js', 'system:device-upgrade', 1, 'no', 'the name stands in a notice'],
  ['src/server/device-upgrade-watch.js', 'system:device-upgrade', 1, 'no', 'the name stands in a notice'],
  ['src/server/goal-sync.js', 'fetchSessionJsonl()', 1, 'no', 'a goal\'s look behind a turn: nobody presses then'],
  ['src/server/remote-cli.js', '_hostShell()', 1, 'no', 'hands on what its caller gave: the next line\'s'],
  ['src/server/remote-cli.js', 'system:cli-where', 1, 'no', 'a look where a program stands, a read, sent with consent whoever starts'],
  ['src/server/stdout/claude-stream-json.js', 'harvestUsage()', 1, 'no', 'after a turn there: nobody presses then'],
  ['src/server/task-groups-wiring.js', 'system:ctx-sync', 2, 'no', 'the shared folder\'s sync: a timer, and an agent\'s next turn'],
  ['src/server/terminal-cards.js', 'system:transcript-fetch', 1, 'no', 'the name asked about in the hub\'s memory: may a look that nobody pressed go there; a page a person opened hands on its opener'],
  ['src/server/usage-pool-engine.js', 'system:usage-pool', 2, 'no', 'this computer\'s own agent, asked about nowhere'],
  ['src/spawn/dial.js', 'system:session-end', 1, 'no', 'a start that failed clears up after itself'],
  ['src/spawn/local.js', 'sweepWriters()', 1, 'no', 'this computer\'s own programs, asked about nowhere'],
  ['src/spawn/line.js', 'system:spawn', 1, 'no', 'whoever is behind the socket first; the hub\'s where nobody is, or where the page says that it asks by itself'],
  ['src/spawn/ssh.js', 'system:writer-sweep', 1, 'no', 'the presser first; a start nobody pressed looks in the sweep\'s own name, as over an agent\'s link'],
  ['src/writer-sweep.js', 'system:writer-sweep', 1, 'no', 'the presser first'],
  ['src/ws-handler.js', 'system:session-end', 1, 'no', 'the presser first'],
  ['server.js', 'agentdMintDialPair()', 1, 'no', 'hands on what its caller gave; the name stands in a notice'],
  ['src/routes/apps.js', 'system:apps', 2, 'no', 'an install or a card\'s approval asked for with a credential: no person\'s press'],
  ['src/routes/desktop-apps.js', 'call()', 1, 'no', 'facts read again, never asked about'],
  ['src/routes/desktop-apps.js', 'system:apps', 1, 'no', 'the presser first; what a desktop\'s window does by itself (a retry\'s clock, a layout that opens it again)'],
  ['src/routes/files.js', 'dirComplete()', 1, 'no', 'the files\' door is bound to its person'],
  ['src/routes/files.js', 'dirSlice()', 1, 'no', 'the files\' door is bound to its person'],
  ['src/routes/opencode.js', 'call()', 1, 'no', 'another function of that name: this computer\'s'],
];

// ── WHAT A PAGE ASKS WITH NOBODY PRESSING (row B-0577) ───────────────────────────────────────────────────────────────────
// A door of the hub that reads whose press a request is (pressOfReq, a socket frame's pressedBy) takes the page's word for it: a request
// the page makes BY ITSELF says so (`byItself` in fetchJson / api / askInit — src/lib/utils.js; `byItself: true` in a frame). censusPageAsks
// finds, in the page's own sources, every ask of such a door, whether it carries that word, and whether something of the page's own runs it:
//   · a CLOCK — a timer, a broadcast, a socket that came back, the page seen again, the watch of a page that froze;
//   · a REPLAY — the function a window type names for laying its window again (`replay:`).
// An ask one of them runs without the word is RED, unless OPEN_BEFORE names it: a surface the person opened that is still in front of them, or
// their own act, asked for a moment later.
// The road is followed inside ONE file: a call by name, a callback that runs at once, a name kept on the object (`this._x = fn`). An ask that
// another file's clock runs (a method called through `app`, a hook handed over) is not seen here: whose it is, its own window's word says.

const PRESS_READERS = ['pressOfReq', 'mountBy', 'actByOfReq'], READS_A_PRESS = new Set([...PRESS_READERS, 'pressedBy']);
const CLOCKS = new Set(['setTimeout', 'setInterval', 'requestIdleCallback', 'onGlobal', 'onStateChange', 'onFileChanged', 'onHeldLists', 'onRendererFreeze']);
const SEEN_AGAIN = new Set(['visibilitychange', 'online', 'pageshow', 'focus']);
const RUNS_AT_ONCE = new Set(['then', 'catch', 'finally', 'forEach', 'map', 'flatMap', 'filter', 'some', 'every', 'find', 'reduce', 'Promise', 'race', 'all', 'allSettled', 'requestAnimationFrame', 'queueMicrotask']);
/** Functions that lay the word on whatever they are handed (each holds an askInit or a word of its own: the suite reads that). One handed a word
 *  beside it is judged by that word: it takes none, and a second opinion there would be read by nobody. Nothing at all beside it (`null`, `{}`, the one
 *  or the other: how quietly it is asked) is no word. */
export const LAYS_THE_WORD = { _gapFetch: ['src/lib/chat-view.js', '_gapFetch'], askedAgain: ['src/lib/chat-view.js', 'askedAgain'], itselfWord: ['src/lib/late-focus.js', 'itselfWord'] };
/** A frame a function hands back to be sent later is no ask yet: whoever sends it lays the word (the suite reads each of those). */
export const RECIPES = { _viewSpecOfIds: 'src/lib/chat-view.js' };
const HOLE = '\u0001';

const parseEither = (text) => {
  const opts = (sourceType) => ({ ecmaVersion: 'latest', sourceType, allowHashBang: true, locations: true, allowReturnOutsideFunction: sourceType === 'script', allowAwaitOutsideFunction: true });
  try { return acorn.parse(text, opts('module')); } catch { return acorn.parse(text, opts('script')); }
};
const isFn = (n) => !!n && /Function/.test(n.type);
const nameOfCall = (c) => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null);
/** The text of a path as it is written, a hole where a value stands. */
const textOf = (n) => (n.type === 'Literal' && typeof n.value === 'string' ? n.value
  : n.type === 'TemplateLiteral' ? n.quasis.map((q, i) => (q.value.cooked || '') + (i < n.expressions.length ? HOLE : '')).join('')
  : n.type === 'BinaryExpression' && n.operator === '+' ? textOf(n.left) + textOf(n.right) : HOLE);
const saysNothing = (n) => (n.type === 'Literal' && n.value === null) || (n.type === 'ObjectExpression' && !n.properties.length) || (n.type === 'ConditionalExpression' && saysNothing(n.consequent) && saysNothing(n.alternate));
const isText = (n) => n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string') || (n.type === 'BinaryExpression' && n.operator === '+');
/** walk with the ancestors, the nearest first */
function walkIn(node, fn, up = []) {
  fn(node, up);
  for (const k of Object.keys(node)) {
    if (k === 'loc') continue;
    const v = node[k];
    for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x.type === 'string') walkIn(x, fn, [node, ...up]);
  }
}
/** a frame kept under a name, `const spec = {…}`: is it sent only beside the word (`{ ...spec, ...itselfWord(true) }`), never bare? */
function saidWhereSent(up, word) {
  const at = up[0] && up[0].type === 'VariableDeclarator' && up[0].id.type === 'Identifier' ? up[0].id.name : null, fn = at && up.find(isFn); if (!fn) return false;
  let said = false, bare = false;
  walk(fn.body, (n) => {
    if (n.type === 'ObjectExpression' && n.properties.some((p) => p.type === 'SpreadElement' && p.argument.name === at) && word(n)) said = true;
    if (n.type === 'CallExpression' && /^(?:send|request)$/.test(nameOfCall(n.callee) || '')) for (const a of n.arguments) if (a.name === at || (a.type === 'ObjectExpression' && a.properties.some((p) => p.type === 'SpreadElement' && p.argument.name === at) && !word(a))) bare = true;
  });
  return said && !bare;
}
const recipeOf = (f, up) => up[0] && up[0].type === 'ReturnStatement' && up.some((n, i) => isFn(n) && !up.slice(0, i).some(isFn) && up[i + 1] && up[i + 1].type === 'MethodDefinition' && RECIPES[up[i + 1].key.name] === f);
/** is one of `names` called in it — by its name; a reader of the press also as a member (`require('./vault.js').pressOfReq(req)`) */
const calls = (node, names) => { let yes = false; walk(node, (n) => { if (n.type !== 'CallExpression') return; const name = nameOfCall(n.callee); if (names.has(name) && (n.callee.type === 'Identifier' || READS_A_PRESS.has(name))) yes = true; }); return yes; };

/** what `read` finds in one file, kept a process (as KEPT above); a file that a scene changes is read anew */
const onceIn = (kept, root, f, override, read) => {
  if (own(override, f)) return read(override[f]);
  const k = path.join(root, f); if (!kept.has(k)) kept.set(k, read(fs.readFileSync(k, 'utf8')));
  return kept.get(k);
};
const DOORS_IN = new Map(), ASKS_IN = new Map(), PAGE = new Map();

/** one file's part of the hub's doors → { http: [[path, method]…], frames: [a frame's type…] } */
function doorsIn(text) {
  const http = [], frames = [];
  if (!/\b(?:pressOfReq|mountBy|actByOfReq|pressedBy)\(/.test(text)) return { http, frames };
  const ast = parseEither(text), names = new Set(PRESS_READERS), fns = [];
  walk(ast, (n) => { if (n.type === 'FunctionDeclaration' && n.id) fns.push([n.id.name, n]); if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isFn(n.init)) fns.push([n.id.name, n.init]); });
  for (let grew = true; grew;) { grew = false; for (const [name, fn] of fns) if (!names.has(name) && calls(fn, names)) { names.add(name); grew = true; } }
  walk(ast, (n) => {
    if (n.type === 'SwitchCase' && n.test && typeof n.test.value === 'string' && calls({ type: 'BlockStatement', body: n.consequent }, new Set(['pressedBy']))) frames.push(n.test.value);
    if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.computed || !/^(?:get|post|put|patch|delete)$/.test(n.callee.property.name) || !n.arguments.length) return;
    const at = n.arguments[0], paths = (at.type === 'ArrayExpression' ? at.elements : [at]).filter((x) => x && typeof x.value === 'string' && x.value.startsWith('/api/'));
    if (!paths.length || !n.arguments.slice(1).some((a) => calls(a, names))) return;
    for (const p of paths) http.push([p.value.replace(/:\w+/g, ':'), n.callee.property.name.toUpperCase()]);
  });
  return { http, frames };
}
/** The hub's doors that read the press → { http: Map(path → methods), frames: [a frame's type] } */
export function pressDoors({ root, override = {} } = {}) {
  const http = new Map(), frames = new Set();
  for (const f of [...new Set([...censusFiles(root), ...Object.keys(override).filter((x) => !x.startsWith('src/lib/'))])]) {
    const part = onceIn(DOORS_IN, root, f, override, doorsIn);
    for (const t of part.frames) frames.add(t);
    for (const [k, method] of part.http) http.set(k, new Set([...(http.get(k) || []), method]));
  }
  return { http, frames: [...frames, 'create'].sort() };   // `create` is a function of its own (src/ws-create.js), no case of the switch
}

/** What the page's own clocks and replays run, inside one file → Map(node → the line of what runs it) */
function ranByItself(ast) {
  const parentFn = new Map(), defs = [], kept = new Map();
  const keep = (name, v, scope) => { if (!kept.has(name)) kept.set(name, []); kept.get(name).push({ v, scope }); };
  (function scan(node, fn) {
    if (isFn(node)) { parentFn.set(node, fn); if (node.type === 'FunctionDeclaration' && node.id) defs.push({ name: node.id.name, fn: node, scope: fn }); fn = node; }
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && isFn(node.init)) defs.push({ name: node.id.name, fn: node.init, scope: fn });
    if ((node.type === 'MethodDefinition' || node.type === 'Property') && !node.computed && isFn(node.value)) keep(node.key.name || node.key.value, node.value, fn);
    if (node.type === 'AssignmentExpression' && node.left.type === 'MemberExpression' && !node.left.computed) keep(node.left.property.name, node.right, fn);
    for (const k of Object.keys(node)) { if (k === 'loc') continue; const v = node[k]; for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x.type === 'string') scan(x, fn); }
  })(ast, null);
  const named = (name, from) => { for (let s = from; ; s = parentFn.get(s) || null) { const d = defs.find((x) => x.name === name && x.scope === s); if (d) return d.fn; if (!s) return null; } };
  const ran = new Map(), done = new Set();
  const run = (what, from, line) => {
    if (!what) return;
    if (what.type === 'Identifier') return run(named(what.name, from), from, line);
    if (!isFn(what) || done.has(what)) return;
    done.add(what); go(what.body, what, line);
  };
  const go = (node, fn, line) => {
    ran.set(node, line);
    if (node.type === 'CallExpression' || node.type === 'NewExpression') {
      const c = node.callee, name = nameOfCall(c);
      if (c.type === 'Identifier') run(named(name, fn), fn, line);
      else if (isFn(c)) run(c, fn, line);
      else if (name && c.type === 'MemberExpression' && /^(?:this|self|app|view)$/.test(c.object.type === 'ThisExpression' ? 'this' : c.object.name || '')) { for (const k of kept.get(name) || []) run(k.v, k.scope, line); if (c.object.type !== 'ThisExpression') run(named(name, null), null, line); }
      if (RUNS_AT_ONCE.has(name)) for (const a of node.arguments) run(a, fn, line);
    }
    for (const k of Object.keys(node)) { if (k === 'loc') continue; const v = node[k]; for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x.type === 'string' && !isFn(x)) go(x, fn, line); }
  };
  (function seeds(node, fn) {
    if (isFn(node)) fn = node;
    const line = node.loc.start.line;
    if (node.type === 'CallExpression') {
      const name = nameOfCall(node.callee), first = node.arguments[0];
      if (CLOCKS.has(name) || (name === 'addEventListener' && first && SEEN_AGAIN.has(first.value))) for (const a of node.arguments) run(a, fn, line);
    }
    if (node.type === 'Property' && !node.computed && node.key.name === 'replay') run(node.value, fn, line);
    for (const k of Object.keys(node)) { if (k === 'loc') continue; const v = node[k]; for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x.type === 'string') seeds(x, fn); }
  })(ast, null);
  return ran;
}

/** → { doors, frames, asks: [{ file, line, door, says, runs }] }: `says` = it carries the word; `runs` = the line of the clock or the replay that
 *  runs it, or null. `override` = { file: text } (a copy). */
export function censusPageAsks({ root, override = {} } = {}) {
  const { http, frames } = pressDoors({ root, override }), asks = [];
  const doors = [...http].map(([p, methods]) => ({ door: p, methods, at: new RegExp('^' + p.split('/').map((s) => (s === ':' ? '[^/?]+' : s.replace(/[^\w-]/g, '\\$&'))).join('/') + `(?=$|[?${HOLE}])`) }));
  if (!PAGE.has(root)) PAGE.set(root, execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', 'src/lib', 'src/client.js'], { encoding: 'utf8' }).split('\n').filter((f) => f.endsWith('.js') && fs.existsSync(path.join(root, f))));
  const frameText = new RegExp(`\\btype:\\s*['"](?:${frames.join('|')})['"]`);
  // what a page file asks is kept for one list of doors: a scene that adds a door reads every file anew
  const list = JSON.stringify([doors.map((d) => [d.door, ...d.methods]), frames]); if (!ASKS_IN.has(list)) ASKS_IN.set(list, new Map());
  const asksIn = (f, text) => {
    const asks = [];
    if (!doors.some((d) => text.includes(d.door.split(':')[0])) && !frameText.test(text)) return asks;
    const ast = parseEither(text), ran = ranByItself(ast);
    const word = (o) => o.properties.some((p) => (p.type === 'Property' ? (p.key.name || p.key.value) === 'byItself' && p.value.value !== false : p.argument.type === 'CallExpression' && Object.prototype.hasOwnProperty.call(LAYS_THE_WORD, nameOfCall(p.argument.callee))));
    walkIn(ast, (n, up) => {
      const add = (door, says) => asks.push({ file: f, line: n.loc.start.line, door, says, runs: ran.get(n) || null });
      if (n.type === 'ObjectExpression') {
        const type = n.properties.find((p) => p.type === 'Property' && p.key.name === 'type');
        if (type && frames.includes(type.value.value) && n.properties.some((p) => p.type === 'Property' && /^(?:sessionId|backend)$/.test(p.key.name))) { if (!recipeOf(f, up)) add(`frame ${type.value.value}`, word(n) || saidWhereSent(up, word)); }
        return;
      }
      if (!isText(n) || (up[0] && up[0].type === 'BinaryExpression' && isText(up[0]))) return;
      const said = textOf(n), d = doors.find((x) => x.at.test(said));
      if (!d) return;
      const i = up.findIndex((x) => x.type === 'CallExpression' || isFn(x)), call = i >= 0 && up[i].type === 'CallExpression' ? up[i] : null;
      const lays = !!call && Object.prototype.hasOwnProperty.call(LAYS_THE_WORD, nameOfCall(call.callee));
      let method = null, says = lays && call.arguments.slice(1).every(saysNothing);
      if (call) for (const a of call.arguments) if (!isFn(a)) walk(a, (o) => { if (o.type !== 'ObjectExpression') return; if (word(o) && !lays) says = true; const m = o.properties.find((p) => p.type === 'Property' && p.key.name === 'method'); if (m && typeof m.value.value === 'string') method = m.value.value.toUpperCase(); });
      if (!method && call && /^(?:fetch|fetchJson|api)$/.test(nameOfCall(call.callee) || '')) method = 'GET';
      if (method && !d.methods.has(method)) return;
      add(d.door, says);
    });
    return asks;
  };
  for (const f of [...new Set([...PAGE.get(root), ...Object.keys(override).filter((x) => x.startsWith('src/lib/'))])]) asks.push(...onceIn(ASKS_IN.get(list), root, f, override, (text) => asksIn(f, text)));
  return { doors: doors.map((d) => d.door).sort(), frames, asks };
}

/** [file, door, what the person has in front of them] — an ask the page's own clock runs as the person's, without the word. */
export const OPEN_BEFORE = [
  ['src/lib/sidebar-rail.js', '/api/sysinfo', 'the System panel on the machine the person picked there: only while it is open and the page is in front'],
  ['src/lib/sidebar-rail.js', '/api/sysinfo/procs', 'the same panel\'s table of programs'],
  ['src/lib/manage-agents.js', '/api/hosts/:/accounts-status', 'the wait for the sign-in the person just started there: five minutes at most, then it says that it stopped'],
  ['src/lib/manage-agents.js', '/api/hosts/:/backend-status', 'the wait for the program that the person\'s press just put there, or its newer version: while its terminal stands, a quarter of an hour at most, then it says what stands (row B-6631)'],
  ['src/lib/chat-search.js', '/api/session-history-gap', 'the words the person typed into the search box, asked for a quarter of a second after the last key'],
  ['src/lib/design-tweaks.js', '/api/design/tweaks', 'the knob the person moved, written a moment after it stopped'],
  ['src/lib/setup-flows.js', 'frame attach', 'the sign-in\'s own terminal in the dialog the person opened, attached again when the connection came back'],
  ['src/lib/session-lifecycle.js', 'frame attach', 'the restart the person pressed, waiting for the old program\'s end, of a conversation whose own file is gone by then: its history opens instead. The frame is a recipe, kept for the window\'s next asks, and the send beside it lays the word'],
];
