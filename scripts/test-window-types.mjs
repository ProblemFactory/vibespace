#!/usr/bin/env node
// WINDOW-TYPE REGISTRY gate (Plugin Ph1 — docs/design-harness-plugins.md §3.2
// `windows[]`: "TYPE_ICONS + replayOpenSpec: switch → 注册表, 加 default 响亮").
//
// Two halves:
//   FUNCTIONAL — src/lib/window-types.js imported in plain node (it must be
//   DOM-free at import): register a fake kind, assert replay dispatch + the
//   opts pass-through, the LOUD unknown-action path (console.warn + return
//   null; the switch it replaced had no default and dropped the spec
//   silently), duplicate/malformed registrations throw, TYPE_ICONS is a live
//   view over the registry.
//   PINS — the registry is only a registry if core actually registers through
//   it: the exact set of 15 window kinds and 17 openSpec actions that the
//   former switch/TYPE_ICONS literal carried (listed by reading the pre-Ph1
//   source, pinned verbatim), each registered exactly once in its owning
//   module; every `createWindow({ type: '…' })` literal is a registered kind;
//   every openSpec literal's action is a registered action; the switch,
//   the TYPE_ICONS literal and layout.js's TRANSIENT_WINDOW_TYPES set are
//   gone (a kind added to one of them again would be invisible to the
//   registry — the 2.355.0 UNSTAGED-WIRING class); ci.mjs carries this suite.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + extra : '')); } };
const read = (f) => fs.readFileSync(path.join(repo, f), 'utf-8');
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// The registry imports telemetry-client → build-version.js, which `npm run
// build` GENERATES (gitignored). Same prerequisite test-resume-all-desktops
// has through layout.js; ci.mjs builds before any suite runs.
if (!fs.existsSync(path.join(repo, 'src/lib/build-version.js'))) {
  console.error('src/lib/build-version.js is missing — run `npm run build` first (it is a generated file)');
  process.exit(1);
}

// ── THE PINNED CORE SETS (from the pre-Ph1 source: tab-group.js TYPE_ICONS
//    keys + every `type:` literal handed to wm.createWindow; the 17 `case`
//    strings of session-lifecycle's replayOpenSpec switch) ──
// The 15 pre-Ph1 kinds, plus every kind registered since — each named with
// the feature that owns it, so an UNREGISTERED new kind (which `replayOpenSpec`
// would drop silently on every other client) is still what this pin catches.
//   browser-live — the agent browser's live view (docs/design-agent-browser-v2.md §4.4, P2)
//   channel — ONE external conversation (docs/design-communication-panel.zh.md §10.1)
//   desktop-app — one local desktop application on its own display (docs/design-desktop-apps §2, 2026-09-13)
//   integrations — ⚙ → Integrations & keys, one card per registry row (docs/design-communication-panel.zh.md §14.5, P0b)
//   channel-outbox — THE approval outbox, a singleton (docs/design-communication-panel.zh.md §9.2 / §10.1, P3)
//   channels / system / ports — the rail-panel WINDOW FALLBACKS (docs/design-mobile-gaps.md #2/#9, 2026-09-20): the very same panel
//     renderer in a singleton window wherever the rail is not built (a phone, sidebar.activityRail off)
//   inbox — THE For-you window, a singleton (docs/design-user-inbox-reply.md §9, 2026-09-27): the inbox as a mail client
//   browser-replay — a conversation's (or a profile's) browser SESSIONS and their replay, one window per target (2026-09-27)
//   design — the Design window: a conversation's designs/<slug>/ artboards live on a canvas, one window per (host, dir) (lane design-window, 2026-10-02)
//   doc — the Doc window: a markdown file read, edited and commented in one rendered view, one window per (host, path) (lane doc-window, 2026-10-05)
//   team — a team's own page: its members, its lead and its limits, one window per team (row B-5418)
//   team-talk — where the person talks with a team: its rooms and the one that is open, one window per team (row B-5418)
const CORE_TYPES = ['artifacts', 'browser', 'browser-live', 'browser-profiles', 'browser-replay', 'channel', 'channel-outbox', 'channels', 'chat', 'design', 'desktop', 'doc', 'desktop-app', 'editor', 'files', 'hex-viewer', 'inbox', 'integrations', 'job-interact', 'jobs',
  'machine-app', 'machine-desktop', 'ports', 'search', 'settings', 'stage-placeholder', 'system', 'task', 'terminal', 'usage', 'vault', 'viewer', 'workflow', 'form', 'team', 'team-talk']; // + search (lane global-search); + vault (lane vault-contents-window); + form (lane dialog-yield: createModalShell's kind 'form' — a small window that yields)
const CORE_ACTIONS = ['attachSession', 'openFileExplorer', 'openFile', 'openEditor', 'openBrowser', 'openBrowserLive', 'openBrowserProfiles', 'openDesktop', 'openDesktopApp',
  'openTaskDetail', 'openTaskLog', 'openJobs', 'openJobInteract', 'openUsage', 'openSettings', 'openSessionProps',
  'openWorkflowDetail', 'attachTmuxSession', 'viewSession', 'viewSubagent', 'openChannel', 'openChannelOutbox', 'openIntegrations', 'openChannels', 'openSystem', 'openPorts', 'openInbox', 'openBrowserReplay', 'openDesign', 'openDoc', 'openSearch', 'openArtifacts', 'openMachineDesktop', 'openVault', 'openDiagram', 'openTeam', 'openTeamTalk']; // + lane desktop-display-modes: a machine's desktop window is restored by its openSpec (mode + display)
// layout.js's former `TRANSIENT_WINDOW_TYPES = new Set(['chat', 'terminal', 'stage-placeholder'])`
const CORE_TRANSIENT = ['chat', 'terminal', 'stage-placeholder', 'machine-app', 'vault', 'form']; // + lane dialog-yield: a FORM is this client's own (no openSpec; captureWin never records it) // + lane machine-app-crop: one app of a machine is never re-opened by a reload (it asks the sign-in); lane desktop-display-modes: a machine's whole desktop now IS (its openSpec — the mode + display are the window's): a replay streams, never asks the sign-in by itself; + lane vault-contents-window: the Vault window is never restored by a reload nor synced to another client (showing a value is one page's act behind the second password)
// kinds whose opener focuses an existing window of the kind instead of opening a second
const CORE_SINGLETONS = ['browser-profiles', 'channel-outbox', 'channels', 'desktop', 'inbox', 'integrations', 'jobs', 'ports', 'search', 'settings', 'system', 'usage', 'vault'];

console.log('window-type registry — functional (node, DOM-free)');
ok(typeof document === 'undefined' && typeof window === 'undefined', 'harness has no DOM (the import below must not need one)');
const wt = await import('../src/lib/window-types.js');
ok(typeof wt.registerWindowType === 'function' && typeof wt.registerOpenAction === 'function'
  && typeof wt.getWindowType === 'function' && typeof wt.windowTypeIcon === 'function'
  && typeof wt.replayOpenSpec === 'function' && typeof wt.isTransientWindowType === 'function'
  && gateOf(wt.TYPE_ICONS) && typeof wt.TYPE_ICONS === 'object', 'module exports the registry API + the TYPE_ICONS view');
ok(wt.listWindowTypes().length === 0 && wt.listOpenActions().length === 0, 'a bare import registers nothing (core kinds register in their owning modules, not here)');

// register a fake kind + dispatch
const calls = [];
const fakeWin = { id: 'win-fake' };
const rec = wt.registerWindowType({
  type: 'fake-kind', icon: '<svg data-fake="1"/>', label: 'Fake kind',
  action: 'openFakeKind', replay: (app, spec, opts) => { calls.push({ app, spec, opts }); return fakeWin; },
});
ok(gateOf(rec) && rec.type === 'fake-kind' && rec.icon === '<svg data-fake="1"/>' && rec.label === 'Fake kind'
  && rec.persist === true && rec.singleton === false && verdictOf(same(rec.actions, ['openFakeKind'])),
  'registerWindowType returns the record (persist defaults true, singleton false, actions derived)');
ok(wt.windowTypeIcon('fake-kind') === '<svg data-fake="1"/>' && wt.TYPE_ICONS['fake-kind'] === '<svg data-fake="1"/>',
  'windowTypeIcon + TYPE_ICONS view both read the registered icon');
ok(wt.windowTypeIcon('never-registered') === '' && (wt.TYPE_ICONS['never-registered'] || '') === '',
  "unregistered kind → '' from both readers (the value the old `TYPE_ICONS[type] || \\'\\'` produced)");
ok(wt.TYPE_ICONS['constructor'] === undefined, 'TYPE_ICONS is null-prototype (no Object.prototype member leaks as an icon)');
const app = { name: 'fake-app' };
const spec = { action: 'openFakeKind', path: '/x' };
const r = wt.replayOpenSpec(app, spec, { syncId: 'win-sync-1' });
ok(r === fakeWin, 'replayOpenSpec returns the replay\'s result (winInfo)');
ok(calls.length === 1 && calls[0].app === app && calls[0].spec === spec && calls[0].opts.syncId === 'win-sync-1',
  'replay received (app, spec, { syncId }) — the same spec object, not a copy');
ok(wt.getOpenAction('openFakeKind')?.type === 'fake-kind', 'getOpenAction resolves action → owning kind');

// undefined-returning replay → null (never `undefined`, so callers can `?? `/`===null` uniformly)
wt.registerWindowType({ type: 'fake-void', icon: '', action: 'openFakeVoid', replay: () => {} });
ok(wt.replayOpenSpec(app, { action: 'openFakeVoid' }) === null, 'a replay returning undefined → null');
ok(wt.windowTypeIcon('fake-void') === '' && verdictOf(Object.keys(wt.TYPE_ICONS).includes('fake-void')), "icon '' is a legal registration (usage/jobs kinds have no icon today) and still keys the view");

// a second module adds an action onto a kind it does not own (task-log/session-props → 'task')
wt.registerOpenAction({ action: 'openFakeSecond', type: 'fake-kind', replay: () => ({ id: 'w2' }) });
ok(verdictOf(same(wt.getWindowType('fake-kind').actions, ['openFakeKind', 'openFakeSecond'])), 'registerOpenAction attaches a further action to an existing kind');
ok(wt.replayOpenSpec(app, { action: 'openFakeSecond' })?.id === 'w2', 'dispatch reaches the standalone action');

// multi-action form + persist/singleton flags
wt.registerWindowType({ type: 'fake-multi', icon: '', persist: false, singleton: true,
  actions: { openFakeA: () => 'A', openFakeB: () => 'B' } });
ok(wt.replayOpenSpec(app, { action: 'openFakeA' }) === 'A' && wt.replayOpenSpec(app, { action: 'openFakeB' }) === 'B', 'multi-action form dispatches each action');
ok(wt.isTransientWindowType('fake-multi') === true && wt.isTransientWindowType('fake-kind') === false && wt.isTransientWindowType('nope') === false,
  'isTransientWindowType = persist:false only (unregistered kinds are NOT transient — the breadcrumb still fires for them)');
ok(wt.getWindowType('fake-multi').singleton === true, 'singleton flag is recorded');
ok(wt.getWindowType('nope') === null && wt.getOpenAction('nope') === null, 'lookups of unknown kind/action return null');

// TYPE_ICONS keys == registry keys (live view)
ok(verdictOf(same(Object.keys(wt.TYPE_ICONS), wt.listWindowTypes())), 'TYPE_ICONS keys == registered kinds (live view, not a snapshot)');

// LOUD unknown action: console.warn + return null (no throw — a poisoned
// layout record must not abort the whole restore loop)
const warns = [];
const origWarn = console.warn;
console.warn = (...a) => warns.push(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
let unknownResult, threw = false;
try { unknownResult = wt.replayOpenSpec(app, { action: 'openSomethingNobodyRegistered', x: 1 }, { syncId: 'w9' }); } catch { threw = true; }
const nullResult = wt.replayOpenSpec(app, null);
const noActionResult = wt.replayOpenSpec(app, { path: '/x' });
console.warn = origWarn;
ok(!threw && unknownResult === null, 'unknown action → null, no throw');
ok(warns.length === 3, `every unregistered/missing action warns (${warns.length}/3)`);
ok(gateOf(/openSomethingNobodyRegistered/.test(warns[0])) && gateOf(/window not replayed/.test(warns[0])) && verdictOf(/openFakeKind/.test(warns[0])),
  'the warning names the action, says the window was not replayed, and lists what IS registered');
ok(nullResult === null && noActionResult === null && gateOf(/\(missing\)/.test(warns[1])) && verdictOf(/\(missing\)/.test(warns[2])), 'null spec / spec without action → null + "(missing)" warning');

// duplicates + malformed registrations throw at registration time (module load), never later
const throws = (fn) => { try { fn(); return false; } catch (e) { return String(e.message || e); } };
ok(verdictOf(/duplicate window type 'fake-kind'/.test(throws(() => wt.registerWindowType({ type: 'fake-kind', icon: '' })))), 'duplicate kind throws');
ok(verdictOf(/duplicate openSpec action 'openFakeKind'/.test(throws(() => wt.registerOpenAction({ action: 'openFakeKind', type: 'fake-kind', replay: () => {} })))), 'duplicate action throws');
ok(verdictOf(/type/.test(throws(() => wt.registerWindowType({ icon: '' })))), 'missing type throws');
ok(verdictOf(/icon/.test(throws(() => wt.registerWindowType({ type: 'fake-bad-icon', icon: 42 })))), 'non-string icon throws');
ok(verdictOf(/replay/.test(throws(() => wt.registerWindowType({ type: 'fake-bad-replay', action: 'openBad' })))), 'action without replay throws');
ok(verdictOf(/action/.test(throws(() => wt.registerWindowType({ type: 'fake-bad-action', replay: () => {} })))), 'replay without action throws');
ok(!wt.listWindowTypes().includes('fake-bad-replay') && !wt.listWindowTypes().includes('fake-bad-action'), 'a rejected registration leaves no half-registered kind');
ok(verdictOf(/replay/.test(throws(() => wt.registerOpenAction({ action: 'openBad2', type: 'fake-kind', replay: 'nope' })))), 'registerOpenAction with a non-function replay throws');
{
  const before = wt.listWindowTypes().length;
  const msg = throws(() => wt.registerWindowType({ type: 'fake-atomic', icon: '', actions: { openFakeKind: () => {} } }));
  ok(gateOf(/duplicate openSpec action/.test(msg)) && wt.listWindowTypes().length === before && !wt.getWindowType('fake-atomic'),
    'a kind whose action list collides is rolled back atomically (no kind, no partial action)');
}

// ── PINS ──
console.log('window-type registry — wiring pins');
const lib = 'src/lib';
const libFiles = fs.readdirSync(path.join(repo, lib)).filter((f) => f.endsWith('.js') && f !== 'build-version.js');
const src = Object.fromEntries(libFiles.map((f) => [f, read(path.join(lib, f))]));

// scan an object literal starting at src[i] === '{' → index of its matching '}' (string-aware)
function matchBrace(s, i) {
  let depth = 0, q = null;
  for (let j = i; j < s.length; j++) {
    const ch = s[j];
    if (q) { if (ch === '\\') { j++; continue; } if (ch === q) q = null; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { q = ch; continue; }
    if (ch === '{' || ch === '(' || ch === '[') depth++;
    else if (ch === '}' || ch === ')' || ch === ']') { depth--; if (depth === 0) return j; }
  }
  return -1;
}
// every registerWindowType({...}) / registerOpenAction({...}) call in src/lib, parsed
const regs = [];
for (const [file, s] of Object.entries(src)) {
  if (file === 'window-types.js') continue; // the registry's own internal calls
  const re = /\b(registerWindowType|registerOpenAction)\(\{/g;
  let m;
  while ((m = re.exec(s))) {
    const open = m.index + m[0].length - 1;
    const close = matchBrace(s, open);
    const body = s.slice(open, close + 1);
    const type = body.match(/\btype:\s*'([a-z-]+)'/)?.[1];
    if (!type && !/\btype:\s*'/.test(body)) continue; // DYNAMIC registration (plugin-contributed kinds, src/lib/plugin-client.js) — not a core kind
    const actions = [];
    const single = body.match(/\baction:\s*'([A-Za-z]+)'/)?.[1];
    if (single) actions.push(single);
    const multi = body.match(/\bactions:\s*\{([^}]*)\}/)?.[1];
    if (multi) for (const k of multi.matchAll(/\b([A-Za-z]+)\s*:/g)) actions.push(k[1]);
    const replay = body.match(/\breplay:\s*\([^)]*\)\s*=>\s*([^\n]*)/)?.[1] || '';
    const label = body.match(/\blabel:\s*'([^']*)'/)?.[1] ?? null;
    const iconExpr = body.match(/\bicon:\s*([^\n,]+(?:\([^\n]*\))?)/)?.[1] || '';
    regs.push({ file, fn: m[1], type, actions, persistFalse: /\bpersist:\s*false\b/.test(body), singleton: /\bsingleton:\s*true\b/.test(body), replay, label, iconExpr });
  }
}
const typeRegs = regs.filter((r) => r.fn === 'registerWindowType');
const regTypes = typeRegs.map((r) => r.type);
const regActions = regs.flatMap((r) => r.actions);
ok(verdictOf(same(regTypes, CORE_TYPES)), `core registers exactly the declared window kinds (${regTypes.length}: ${regTypes.sort().join(' ')})`,
  'missing: ' + CORE_TYPES.filter((t) => !regTypes.includes(t)).join(',') + ' extra: ' + regTypes.filter((t) => !CORE_TYPES.includes(t)).join(','));
ok(new Set(regTypes).size === regTypes.length, 'each kind is registered exactly once');
ok(verdictOf(same(regActions, CORE_ACTIONS)), `core registers exactly the declared openSpec actions (${regActions.length})`,
  'missing: ' + CORE_ACTIONS.filter((a) => !regActions.includes(a)).join(',') + ' extra: ' + regActions.filter((a) => !CORE_ACTIONS.includes(a)).join(','));
ok(new Set(regActions).size === regActions.length, 'each action is registered exactly once');
ok(verdictOf(regs.every((r) => r.type && regTypes.includes(r.type))), 'every action registration names a registered kind (registerOpenAction type ∈ kinds)');
ok(verdictOf(same(typeRegs.filter((r) => r.persistFalse).map((r) => r.type), CORE_TRANSIENT)), "persist:false set == layout.js's former TRANSIENT_WINDOW_TYPES {chat, terminal, stage-placeholder} + machine-app (lane machine-app-crop) — machine-desktop restored by its openSpec since lane desktop-display-modes");
ok(verdictOf(same(typeRegs.filter((r) => r.singleton).map((r) => r.type), CORE_SINGLETONS)), 'singleton set == the kinds whose opener focuses an existing window {desktop, integrations, jobs, settings, usage}');

// A REPLAY MUST PRODUCE THE WINDOW IT NAMES (2.369.125 r2, verifier finding on
// docs/design-mobile-gaps.md #2/#9): four openers run a rail-first ladder for
// the human ⚙ click (rail panel where the rail exists, else a window). A
// layout-sync replay carries a syncId = a WINDOW another client holds; routed
// through the ladder without `forceWindow` it opened the desktop's rail panel
// instead (its sidebar opened by itself), no window with that id existed, and
// the desktop's next save closed the phone's window. Census: every replay
// closure that calls a ladder opener passes forceWindow: true.
const RAIL_LADDER_OPENERS = ['openRailPanel(', 'app.openChannels(', 'app.openJobs(', 'app.openJobInteract('];
const replaysViaLadder = (r) => RAIL_LADDER_OPENERS.some((o) => r.replay.includes(o));
const replayForcesWindow = (r) => /\bforceWindow:\s*true\b/.test(r.replay);
const ladderReplays = typeRegs.filter(replaysViaLadder);
ok(verdictOf(same(ladderReplays.map((r) => r.type), ['channels', 'job-interact', 'jobs', 'ports', 'system'])), `the rail-ladder replays are exactly {channels, job-interact, jobs, ports, system} (${ladderReplays.map((r) => r.type).sort().join(' ')})`);
ok(verdictOf(ladderReplays.every(replayForcesWindow)), 'every replay that routes through a rail-first ladder passes forceWindow: true (a replay produces the window it names)',
  ladderReplays.filter((r) => !replayForcesWindow(r)).map((r) => `${r.type}: ${r.replay}`).join('; '));
ok(verdictOf(ladderReplays.every((r) => r.replay.trim().length > 0)), 'the replay text was actually captured (an empty capture would pass the predicate vacuously)');
// negative control: the r1 closure text (no forceWindow) fails the same predicate
ok(!replayForcesWindow({ replay: "openRailPanel(app, 'system', { syncId }) });" }) && verdictOf(replayForcesWindow({ replay: "openRailPanel(app, 'system', { syncId, forceWindow: true }) });" })), 'negative control: the pre-fix closure text fails the predicate, the fixed one passes');

// THE THREE BROWSER FACES (docs/design-browser-faces.zh.md direction B, owner
// 2026-09-24 "那就选B吧"): the window kinds keep their ids (layout replay reads
// ids) and carry the names that say WHO drives each one — the web view is the
// user's iframe, the agent browser is the agent's. The globe belongs to the web
// view alone; the agent's two kinds wear the window-with-a-dot glyph defined
// ONCE in icons.js (UI_ICONS.browserLive).
{
  const lab = Object.fromEntries(typeRegs.map((r) => [r.type, r.label]));
  ok(lab.browser === 'Web view' && lab['browser-live'] === 'Agent browser (live)' && lab['browser-profiles'] === 'Agent browser',
    `the browser faces' kind labels: browser → 'Web view', browser-live → 'Agent browser (live)', browser-profiles → 'Agent browser' (${JSON.stringify([lab.browser, lab['browser-live'], lab['browser-profiles']])})`);
  const ic = Object.fromEntries(typeRegs.map((r) => [r.type, r.iconExpr]));
  ok(verdictOf(/^UI_ICONS\.browserLive\b/.test(ic['browser-live'] || '')), `the live view's kind icon IS UI_ICONS.browserLive, not a local copy of the path (${ic['browser-live']})`);
  ok(verdictOf(/svgIcon16\('<circle cx="8" cy="8" r="6"\/>/.test(ic.browser || '')), 'the web view keeps the globe (the one meaning the globe has left)');
  ok(verdictOf(/import \{[^}]*\bUI_ICONS\b[^}]*\} from '\.\/icons\.js'/.test(src['browser-live-window.js'])), 'browser-live-window.js imports UI_ICONS (the icon comes from the one definition)');
  ok(lab['browser-replay'] === 'Browser replay' && verdictOf(/^UI_ICONS\.browserReplay\b/.test(ic['browser-replay'] || '')), `the replay window's kind: labelled 'Browser replay', its icon UI_ICONS.browserReplay from icons.js (${ic['browser-replay']})`);
}

// ownership: each kind registered in the module that opens it
const owner = Object.fromEntries(typeRegs.map((r) => [r.type, r.file]));
const EXPECTED_OWNER = { chat: 'session-lifecycle.js', terminal: 'session-lifecycle.js', files: 'app.js', editor: 'app.js',
  viewer: 'file-viewer.js', 'hex-viewer': 'file-viewer.js', browser: 'browser-window.js', 'browser-live': 'browser-live-window.js', 'browser-profiles': 'browser-trace-view.js', desktop: 'desktop-window.js', 'desktop-app': 'desktop-app-window.js',
  'machine-desktop': 'machine-desktop.js', // design 014 D1
  'machine-app': 'machine-app.js', // lane machine-app-crop
  vault: 'vault-window.js', // lane vault-contents-window
  task: 'task-detail.js', jobs: 'jobs-panel.js', 'job-interact': 'jobs-panel.js', usage: 'usage-window.js',
  settings: 'settings-ui.js', workflow: 'workflow-detail.js', 'stage-placeholder': 'stage-manager.js', integrations: 'integrations-window.js',
  channels: 'channels-panel.js', system: 'sidebar-rail.js', ports: 'sidebar-rail.js', inbox: 'inbox-window.js', 'browser-replay': 'browser-replay-window.js', design: 'design-window.js', doc: 'doc-window.js', artifacts: 'artifacts-window.js' };
ok(verdictOf(Object.entries(EXPECTED_OWNER).every(([t, f]) => owner[t] === f)), 'each kind registers in its owning module',
  Object.entries(EXPECTED_OWNER).filter(([t, f]) => owner[t] !== f).map(([t, f]) => `${t}: ${owner[t]} (expected ${f})`).join('; '));
ok(gateOf(regs.some((r) => r.file === 'task-log.js' && r.fn === 'registerOpenAction' && r.actions.includes('openTaskLog') && r.type === 'task'))
  && verdictOf(regs.some((r) => r.file === 'session-props.js' && r.fn === 'registerOpenAction' && r.actions.includes('openSessionProps') && r.type === 'task')),
  "task-log / session-props attach their actions to the shared 'task' kind via registerOpenAction");
ok(verdictOf([...new Set(regs.map((r) => r.file))].every((f) => /from '\.\/window-types\.js'/.test(src[f]))), 'every registering module imports window-types.js (a bare call is the 2.330.1 free-variable class)');

// THE DESIGN WINDOW WITH NO FOLDER IS THE HOME (lane design-systems-home, design 003 §2 S6): the same kind and the
// same action — no new window kind — so layout restore, cross-client sync and the phone replay a home like any
// Design window; the replay passes `dir` through as is ('' = the home).
{
  const dw = src['design-window.js'], dh = src['design-home.js'] || '';
  const HOME_PIN = /if \(!d\) return openDesignHome\(app, \{ syncId \}\);/;
  ok(gateOf(HOME_PIN.test(dw)) && !/No design folder was named/.test(dw), 'openDesign with no folder opens the home (the old "no folder" refusal toast is gone)');
  ok(verdictOf(/import \{ openDesignHome \} from '\.\/design-home\.js'/.test(dw)), 'design-window.js takes the home from its own module (design-home.js)');
  const reg = typeRegs.find((r) => r.type === 'design');
  ok(!!reg && verdictOf(/dir: spec\.dir\b/.test(reg.replay)), `the design replay passes spec.dir through as is ('' = the home): ${reg && reg.replay}`);
  ok(gateOf(/createWindow\(\{[^}]*type: 'design'[^}]*openSpec[^}]*\}\)/.test(dh)) && verdictOf(/const openSpec = \{ action: 'openDesign', host: '', dir: '', sessionId: '' \};/.test(dh)), "the home is a 'design' window whose openSpec is openDesign with dir '' (no new kind, no new action)");
  ok(gateOf(/w\._designHome\)/.test(dh)) && verdictOf(/revealWindow\(existing\.id, \{ replay: !!syncId \}\)/.test(dh)), 'one home per client: an open one is revealed (a replay only raises)');
  ok(!HOME_PIN.test("  if (!d) { showToast(t('No design folder was named'), { type: 'error' }); return null; }"), 'negative control: the pre-lane no-folder line fails the home pin');
}

// THE DOC WINDOW (lane doc-window): app.openFile routes a markdown file to it (a `:line` link, hex and a derived temp file
// keep the editor's door); the replay carries host + path + from; one window per (host, path) — an open one is revealed.
{
  const dd = src['doc-window.js'] || '', ap = src['app.js'] || '';
  const ROUTE = /if \(\/\\\.\(md\|markdown\)\$\/i\.test\(fileName \|\| filePath\) && !opts\.line && !opts\.hex && !opts\._tempFile && !opts\.via\) \{/;
  ok(gateOf(ROUTE.test(ap)) && verdictOf(/return this\.openDoc\(\{ host: opts\.host \|\| '', path: filePath, from:/.test(ap)), 'openFile routes .md / .markdown to the Doc window (a :line link / hex / a temp file keep the editor)');
  const reg = typeRegs.find((r) => r.type === 'doc');
  ok(!!reg && gateOf(/path: spec\.path\b/.test(reg.replay)) && gateOf(/from: spec\.from/.test(reg.replay)) && verdictOf(/host: spec\.host/.test(reg.replay)), `the doc replay carries host, path and from: ${reg && reg.replay}`);
  ok(gateOf(/const openSpec = \{ action: 'openDoc', host: h, path: p, from: from \|\| '' \};/.test(dd)) && gateOf(/w\._filePath !== p \|\| \(w\._docHost \|\| ''\) !== h/.test(dd)) && verdictOf(/app\.wm\.revealWindow\(w\.id, \{ replay: !!syncId \}\)/.test(dd)), 'one Doc window per (host, path): an open one is revealed (a replay only raises)');
  ok(gateOf(/import\(new URL\('\/doc-editor\.js', location\.origin\)\.href\)/.test(dd)) && !/from 'prosemirror/.test(dd), 'the editor is the LAZY public/doc-editor.js — the door imports no prosemirror module');
  ok(!ROUTE.test("    if (/\\.(md|markdown)$/i.test(fileName || filePath)) {"), 'negative control: a route without the :line / hex / temp-file exits fails the pin');
}

// census: every `createWindow({ ... type: '<lit>' })` literal in src/lib is a registered kind
const censusTypes = new Set();
for (const [file, s] of Object.entries(src)) {
  const re = /createWindow\(\{/g;
  let m;
  while ((m = re.exec(s))) {
    const open = m.index + m[0].length - 1;
    const body = s.slice(open, matchBrace(s, open) + 1);
    const lit = body.match(/\btype:\s*'([a-z-]+)'/)?.[1];
    if (lit) censusTypes.add(lit);
    const cond = body.match(/\btype:\s*[^,]*?\?\s*'([a-z-]+)'\s*:\s*'([a-z-]+)'/);
    if (cond) { censusTypes.add(cond[1]); censusTypes.add(cond[2]); }
    void file;
  }
}
ok(verdictOf([...censusTypes].every((t) => regTypes.includes(t))), `every createWindow type literal is a registered kind (${[...censusTypes].sort().join(' ')})`,
  'unregistered: ' + [...censusTypes].filter((t) => !regTypes.includes(t)).join(','));
// lane ui-plain-words M2b — THE KIND'S WORDS: a window kind is named to a person by its registered label through t()
// (window-types.js windowKindWords / windowWords), never by its raw `type` («machine-app» under a remote app's title,
// «stage-placeholder» under the Stage, «browser» under a title-less web view were all on screen in the UI walk)
{
  const zhD = (await import('../src/lib/i18n-zh.js')).default, jaD = (await import('../src/lib/i18n-ja.js')).default;
  const wordsOf = (r) => {
    if (r.label != null) return r.label;
    return src[r.file].match(new RegExp(`registerWindowType\\(\\{\\s*type:\\s*'${r.type}',\\s*label:\\s*t\\(\\s*'([^']+)'\\s*\\)`))?.[1] ?? null;
  };
  const words = typeRegs.map((r) => ({ type: r.type, words: wordsOf(r) }));
  const bare = words.filter((w) => !w.words);
  ok(!bare.length, `every core window kind registers its words — a label literal or t('…') (${words.length} kinds)`, 'no label: ' + bare.map((w) => w.type).join(','));
  const unrowed = words.filter((w) => w.words && (typeof zhD[w.words] !== 'string' || typeof jaD[w.words] !== 'string'));
  ok(!unrowed.length, `every kind's words have their zh AND ja row (${words.length - bare.length} labels)`, 'missing: ' + unrowed.map((w) => `${w.type} «${w.words}»`).join(', '));
  // no naming fallback onto the raw kind or id: «title || type», «title || id», «parts[1] || type», a literal 'Window'
  // closure F13: an optional chain and a bare `|| id` / `|| type` escape no more; nor a label set straight from a raw `.title`
  const FALLBACK = [/\b(?:win|w|frame|winInfo)\??\.title\b[^;\n]{0,12}\|\|\s*(?:[A-Za-z_$][\w$]*\??\.(?:type|id)\b|'Window')/g, /\bparts\[1\]\s*\|\|\s*[A-Za-z_$][\w$]*\.type\b/g, /String\(\s*(?:w|win)\s*&&\s*(?:w|win)\.id\s*\)/g,
    /\.get\(\s*id\s*\)\?\.title\s*\|\|\s*id\b/g, /\??\.title\s*\|\|\s*(?:id|type)\s*\)/g];
  const READERS = ['taskbar.js', 'window.js', 'mobile-nav.js', 'tab-group.js'];
  const raw = READERS.flatMap((f) => [...(src[f] || '').matchAll(/(?:label|title)\.textContent\s*=\s*[^;\n]*\b(?:win|w|activeTab\.win)\??\.title\b(?!\.split)/g)].map((m) => `${f}: ${m[0].slice(0, 80)}`));
  ok(!raw.length, 'no window list / bar sets its label from a raw title (a title-less window is named by its kind\'s words)', raw.join(' | '));
  const leaks = [];
  for (const [file, s] of Object.entries(src)) {
    if (file === 'window-types.js') continue;
    for (const re of FALLBACK) for (const m of s.matchAll(re)) leaks.push(`${file}:${s.slice(0, m.index).split('\n').length} ${m[0]}`);
  }
  ok(!leaks.length, 'no window is named by its raw kind or id — every reader goes through windowWords (taskbar title / second line / lists, the «is on» toast, the phone list)', leaks.join(' | '));
  const tb = src['taskbar.js'], wj = src['window.js'], mn = src['mobile-nav.js'];
  // closure 2: a LIST shows the full title («name — folder», two same-named conversations read apart, as the release did) through
  // windowTitle; the taskbar's title line and the tile keep the first part (windowWords); only a title-less window takes the kind's words
  ok(gateOf(/title\.textContent = starPrefix \+ windowWords\(win\)/.test(tb)) && gateOf(/subtitle\.textContent = parts\[1\] \|\| \(kindWords !== windowWords\(win\) \? kindWords : ''\)/.test(tb)) && gateOf(/label: windowTitle\(w\)/.test(tb)) && gateOf(/const nameOfWin = \(w\) => windowWords\(w\)/.test(tb))
    && gateOf(/\{ window: windowTitle\(win\), desktop: desk \}/.test(wj)) && gateOf(/label\.textContent = windowTitle\(win\)/.test(mn)) && gateOf(/label\.textContent = windowTitle\(w\)/.test(wj)) && verdictOf(/const nameOf = \(id\) => windowTitle\(this\.windows\.get\(id\)\)/.test(src['tab-group.js'])),
    'the readers: the title line by windowWords; every list, the «is on» toast, the phone list and the split toasts by windowTitle (the folder kept)');
  // closure 2 (主开发's re-run: the leg named five of nine sites): the SITES are grep-derived — every file of src/ that imports from
  // window-types.js, every call of windowWords( / windowTitle( in it, counted per file. A site swapped to the short name changes two
  // counts; a tenth reader changes one — either is red until it is classified here (the title line = windowWords; a list, a toast,
  // the phone list and compact bar, a split toast = windowTitle).
  // mobile-nav: the phone bar is phone-six's painter (2.369.408) — its compact line keeps the whole title as it is (主开发 2026-11-17: closure F13's compact change dropped); windowWords names the regular bar's hover title, windowTitle the phone list
  // B-6cf9: taskbar.js's strip painter writes an open group chooser's row title in place — a LIST row, so windowTitle (title 4 → 5)
  const SITES = { 'src/lib/taskbar.js': { words: 4, title: 5 }, 'src/lib/mobile-nav.js': { words: 1, title: 1 }, 'src/lib/tab-group.js': { words: 0, title: 2 }, 'src/lib/window.js': { words: 0, title: 2 },
    'src/lib/layout.js': { words: 1, title: 0 } };   // row B-b8f0: a frame laid for a row that carries no title is called by its kind's words
  const sitesNow = {};
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
  for (const abs of walk(path.join(repo, 'src'))) {
    const rel = path.relative(repo, abs).split(path.sep).join('/'); if (rel === 'src/lib/window-types.js') continue;
    const s = fs.readFileSync(abs, 'utf8'); if (!/from '\.\/window-types\.js'|from '\.\.\/lib\/window-types\.js'|from '\.\/lib\/window-types\.js'/.test(s)) continue;
    const body = s.split('\n').filter((l) => !/^\s*import\b/.test(l)).join('\n');
    const words = (body.match(/\bwindowWords\(/g) || []).length, title = (body.match(/\bwindowTitle\(/g) || []).length;
    if (words || title) sitesNow[rel] = { words, title };
  }
  const sortK = (o) => JSON.stringify(Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])));
  ok(sortK(sitesNow) === sortK(SITES), `the window-name sites, grep-derived: ${Object.entries(sitesNow).map(([f, c]) => `${f.replace('src/lib/', '')} ${c.words}+${c.title}`).join(' · ')} — five title-line readers by windowWords, ten list / toast / phone readers by windowTitle; a new or swapped site is red until classified`, sortK(sitesNow));
  // FUNCTIONAL (en, no DOM ⇒ t() is the identity): the words, the fallbacks, and the RED control on the old expression
  const wt2 = await import('../src/lib/window-types.js');
  wt2.registerWindowType({ type: 'fake-kind-words', label: 'Machine app' });
  const placeholder = { title: 'Stage', type: 'stage-placeholder' }, app = { title: '', type: 'fake-kind-words' }, odd = { title: '', type: 'no-such-kind' };
  const two = [{ title: 'Fix the build — /work/a', type: 'chat' }, { title: 'Fix the build — /work/b', type: 'chat' }];
  ok(typeof wt2.windowTitle === 'function' && wt2.windowTitle(two[0]) !== wt2.windowTitle(two[1]) && wt2.windowTitle(two[0]) === 'Fix the build — /work/a' && wt2.windowTitle({ title: '', type: 'fake-kind-words' }) === 'Machine app'
    && wt2.windowWords(two[0]) === wt2.windowWords(two[1]), 'windowTitle keeps the folder (two same-named conversations read apart); a title-less window is its kind — RED control: windowWords reads them the same');
  ok(wt2.windowWords({ title: 'Report — /tmp/x', type: 'viewer' }) === 'Report' && wt2.windowWords(app) === 'Machine app' && wt2.windowWords(odd) === 'Window' && wt2.windowKindWords('fake-kind-words') === 'Machine app',
    'windowWords: the title\'s first part, else the kind\'s words, else «Window» (never the type)', [wt2.windowWords(app), wt2.windowWords(odd)]);
  const oldSub = (w) => w.title.split(' — ')[1] || w.type;
  ok(oldSub(placeholder) === 'stage-placeholder' && oldSub(app) === 'fake-kind-words', 'RED control: the old second line (`parts[1] || win.type`) prints the raw kind under the Stage and under a title-less window');
}
// census: every openSpec literal's action is a registered action
const specActions = new Set();
for (const s of Object.values(src)) for (const m of s.matchAll(/\{\s*action:\s*'([A-Za-z]+)'/g)) specActions.add(m[1]);
ok(specActions.size >= 15 && verdictOf([...specActions].every((a) => regActions.includes(a))), `every openSpec literal's action is registered (${specActions.size} literals)`,
  'unregistered: ' + [...specActions].filter((a) => !regActions.includes(a)).join(','));

// the three former literal homes are gone; the readers go through the registry
const sl = src['session-lifecycle.js'];
ok(!/switch\s*\(\s*spec\.action\s*\)/.test(sl), 'session-lifecycle: no `switch (spec.action)` left');
ok(!CORE_ACTIONS.some((a) => new RegExp(`case '${a}'`).test(sl)), 'session-lifecycle: no former `case` string survives');
ok(verdictOf(/replayOpenSpec\(spec, syncId, \{ pressed = false \} = \{\}\) \{\s[^}]*?try \{ return replayOpenSpecViaRegistry\(this, spec, \{ syncId \}\); \}/.test(sl)), 'app.replayOpenSpec delegates to the registry (callers keep their entry point)');
const tg = src['tab-group.js'];
ok(!/export const TYPE_ICONS\s*=/.test(tg) && verdictOf(/export \{ TYPE_ICONS \} from '\.\/window-types\.js'/.test(tg)), 'tab-group: TYPE_ICONS literal gone, re-exported as the registry view');
ok(!/TYPE_ICONS\[/.test(src['window.js']) && (src['window.js'].match(/windowTypeIcon\(type\)/g) || []).length === 2, 'window.js reads icons through windowTypeIcon() (title-bar span + _typeIcon)');
const lay = src['layout.js'];
ok(!/TRANSIENT_WINDOW_TYPES/.test(lay.replace(/\/\/[^\n]*/g, '')) && verdictOf(/!isTransientWindowType\(win\.type\)/.test(lay)), 'layout.js: TRANSIENT_WINDOW_TYPES set gone, breadcrumb exemption reads the registry');
const wtSrc = src['window-types.js'];
ok(gateOf(/track\('event', 'openspec-unknown', what\)/.test(wtSrc)) && verdictOf(/console\.warn\(/.test(wtSrc)), "unknown action is LOUD: console.warn + telemetry 'openspec-unknown'");
const wtImports = [...wtSrc.matchAll(/^import\s[^;]*?from\s+'([^']+)'/gm)].map((m) => m[1]);
ok(verdictOf(same(wtImports, ['./telemetry-client.js', './i18n.js'])), `window-types.js imports only telemetry-client and i18n (both DOM-free at import; i18n for the kind's words, lane ui-plain-words) — got ${wtImports.join(',')}`);
ok(verdictOf(/'test-window-types'/.test(read('scripts/ci.mjs'))), 'ci.mjs SUITES carries this suite');

// ── THE MANAGER OWNS TITLES (channels r3) ──
// `winInfo` is a plain literal (window.js) with NO `setTitle` member, so
// `winInfo.setTitle?.(…)` is a PERMANENT no-op — every channel window read
// "Channel" and two open conversations were indistinguishable; jobs-panel had
// the identical call. The silent-optional-call shape `off?.()` on `onGlobal`'s
// undefined return was the r2 instance. A census, comments blanked, so the
// idiom cannot come back under a new window type.
{
  const w = src['window.js'];
  const literal = /const winInfo = \{[\s\S]*?_listenerCtl: new AbortController\(\) \};/.exec(w)?.[0] || '';
  ok(gateOf(literal) && !/\bsetTitle\b/.test(literal) && !/winInfo\.setTitle\s*=/.test(w) && verdictOf(/^\s*setTitle\(id, t\) \{/m.test(w)),
    'window.js: the winInfo literal has no setTitle member and none is ever assigned — titles belong to WindowManager.setTitle(id, t)');
  const NOOP = /\bwinInfo\.setTitle\s*\??\.?\(/;
  const blank = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const strays = Object.entries(src).filter(([, s]) => NOOP.test(blank(s))).map(([f]) => f);
  ok(!strays.length, 'no module in src/lib calls the no-op `winInfo.setTitle?.(…)` — a title set that way is never drawn', strays.join(', '));
  ok(gateOf(NOOP.test("    winInfo.setTitle?.(c.title || convId);")) && verdictOf(NOOP.test("winInfo.setTitle(x)")), 'POSITIVE CONTROL: the census matches the retired spelling (both forms)');
  ok(!NOOP.test("    app.wm.setTitle(winInfo.id, c.title || convId);"), 'NEGATIVE CONTROL: …and not the manager call that replaced it');
  ok(gateOf(/app\.wm\.setTitle\(winInfo\.id, /.test(src['channel-window.js'])) && verdictOf(/app\.wm\.setTitle\(winInfo\.id, /.test(src['jobs-panel.js'])),
    'channel-window.js and jobs-panel.js set their titles through the manager');
}

// ── THE HARNESS MARK IN EVERY PICK LIST (lane phone-take-photo, the owner 2026-11-09, phone: «手机上对话列表的图标也match一下harness»)
// Every list a person picks a window from draws its row's mark through ONE call — agent-meta windowListMark, the call the
// title bar's slot makes — so an agent conversation wears its harness's mark there; the type glyph is drawn raw only where a
// window has no harness mark (the taskbar tile's and the tab's fallbacks behind `backendIconSlot?.children.length`).
console.log('the harness mark in every pick list (lane phone-take-photo)');
{
  const bodyOf = (s, head) => { const i = s.indexOf(head); if (i < 0) return ''; const j = s.indexOf('\n}\n', i); const k = s.indexOf('\n  }\n', i); return s.slice(i, head.startsWith('  ') ? k : j); };
  const judgeMarks = (S) => {
    const am = S['agent-meta.js'], wj = S['window.js'], tb = S['taskbar.js'], mn = S['mobile-nav.js'], wc = S['warmth-chrome.js'];
    const lm = bodyOf(am, 'export function windowListMark(');
    const overlap = (() => { const i = wj.indexOf("pop.className = 'overlap-switcher';"); return i < 0 ? '' : wj.slice(i, wj.indexOf('document.body.appendChild(pop);', i)); })();
    const lists = {
      'mobile-nav.js _buildWindowItem (the phone list)': bodyOf(mn, '  _buildWindowItem(win, wm, close, rerender) {'),
      'taskbar.js showHiddenTiles (the «+N» list)': bodyOf(tb, 'function showHiddenTiles(app, chip) {'),
      'taskbar.js showWindowList (the ⧉ list)': bodyOf(tb, 'export function showWindowList(app, anchor, opts = {}) {'),
      'taskbar.js renderEveryDesktop (the warmth list)': bodyOf(tb, 'function renderEveryDesktop(app, pop, place) {'),
      'window.js overlap switcher': overlap,
    };
    // ONE builder per listed site (the acceptance): windowListMark, and no second builder call beside it
    const listed = Object.fromEntries(Object.entries(lists).map(([k, b]) => [k, !!b && /windowListMark\(/.test(b) && !/_typeIcon|\.icon\b/.test(b) && !/create(?:Mode)?BackendIcon(?:Html)?\(/.test(b)]));
    const raw = Object.entries(S).flatMap(([f, s]) => [...s.matchAll(/innerHTML = (\w+)\._typeIcon/g)].map((m) => ({ f, at: m.index, guarded: /backendIconSlot\?\.children\.length/.test(s.slice(Math.max(0, m.index - 420), m.index)) })));
    return {
      builder: /if \(backend\) el = type === 'chat' \|\| type === 'terminal' \? createModeBackendIcon\(backend, type, \{ className \}\) : createBackendIcon\(backend, \{ className \}\);/.test(lm)
        && /el\.innerHTML = \(win && win\._typeIcon\) \|\| '';/.test(lm) && /el\.dataset\.listMark = String\(win\.id\)/.test(lm),
      titleBar: /win\.backendIconSlot\.appendChild\(windowListMark\(win, \{ className: 'window-backend-icon', listed: false \}\)\);/.test(wj) && !/createModeBackendIcon\(|createBackendIcon\(/.test(wj),
      follows: /followListMarks\(win\);/.test(bodyOf(wj, '  _applyTitleMeta(win) {')) && /old\.replaceWith\(windowListMark\(win, /.test(bodyOf(am, 'export function followListMarks(')),
      warmth: /mark: \{ id: win\.id, type: win\.type, titleMeta: \{ backend:/.test(wc) && /mark: \{ type: h\.type, titleMeta: \{ backend: h\.backend \|\| null \}/.test(wc)
        // …and a HELD row's harness is its record's (heldOf captures it), by OWN key of the record
        && /type: ws\.type, backend: ws\.backend \|\| \(ws\.openSpec && ws\.openSpec\.backend\) \|\| null \}\);/.test(wc),
      ownKey: /Object\.prototype\.hasOwnProperty\.call\(BACKEND_META, raw\)/.test(lm) && /: 'unknown';/.test(lm),
      listed, raw,
    };
  };
  const jm = judgeMarks(src);
  ok(verdictOf(jm.builder), 'agent-meta windowListMark: a chat / terminal = the mode mark, another window with a harness = the plain one, else the type glyph; a listed mark carries its window id');
  ok(verdictOf(jm.titleBar), "window.js: the title bar's slot is drawn by the SAME call (listed: false) — no second builder call in window.js");
  ok(verdictOf(jm.follows), '_applyTitleMeta → followListMarks: an open list re-draws a mark whose harness became known');
  for (const [k, v] of Object.entries(jm.listed)) ok(verdictOf(v), `${k} draws its rows' marks through windowListMark (no raw type glyph)`);
  ok(verdictOf(jm.warmth), 'the warmth rows carry what their mark is drawn from — a built row its window\'s facts, a held row its record\'s harness');
  ok(jm.raw.length === 3 && verdictOf(jm.raw.every((r) => r.guarded)), `a raw type glyph is drawn only behind a harness check (the tile, the tab stack, the tab bar): ${jm.raw.map((r) => r.f + (r.guarded ? '' : ' UNGUARDED')).join(', ')}`);
  // RED controls (planted copies): each list site and each half of the law, reverted alone
  const plant = (f, from, to) => { const c = { ...src }; if (!c[f].includes(from)) return null; c[f] = c[f].replace(from, to); return judgeMarks(c); };
  const pPhone = plant('mobile-nav.js', 'icon.appendChild(windowListMark(win));', "icon.innerHTML = win._typeIcon || '';");
  ok(gateOf(pPhone) && !pPhone.listed['mobile-nav.js _buildWindowItem (the phone list)'] && !(pPhone.raw.length === 3 && pPhone.raw.every((r) => r.guarded)), 'RED: the phone list back on the type glyph');
  const pList = plant('taskbar.js', "export function showWindowList(app, anchor, opts = {}) {", "export function showWindowList(app, anchor, opts = {}) { const _r = (w) => w._typeIcon;");
  ok(gateOf(pList) && !pList.listed['taskbar.js showWindowList (the ⧉ list)'], 'RED: the ⧉ list reading the type glyph');
  const pFollow = plant('window.js', '    followListMarks(win); // a list open', '    // a list open');
  ok(gateOf(pFollow) && !pFollow.follows, 'RED: a late harness not followed in an open list');
  const pTitle = plant('window.js', "windowListMark(win, { className: 'window-backend-icon', listed: false })", "createModeBackendIcon(backend, win.type, { className: 'window-backend-icon' })");
  ok(gateOf(pTitle) && !pTitle.titleBar, 'RED: the title bar drawing its own mark (a second builder call)');
  const pSecond = plant('mobile-nav.js', 'icon.appendChild(windowListMark(win));', "icon.appendChild(windowListMark(win)); icon.appendChild(createBackendIcon('claude'));");
  ok(gateOf(pSecond) && !pSecond.listed['mobile-nav.js _buildWindowItem (the phone list)'], 'RED: a listed site calling a SECOND builder beside windowListMark (the acceptance)');
  const pHeld = plant('warmth-chrome.js', "type: ws.type, backend: ws.backend || (ws.openSpec && ws.openSpec.backend) || null });", 'type: ws.type });');
  ok(gateOf(pHeld) && !pHeld.warmth, 'RED: a held warmth row that forgets its record\'s harness');
  ok(verdictOf(jm.ownKey), 'windowListMark looks the harness up by OWN key; anything else draws the generic mark (the acceptance)');
  // BEHAVIOUR over the ids that broke the old lookup: the real module in Node over a minimal DOM (createElement only)
  {
    const fakeEl = () => { const e = { className: '', dataset: {}, title: '', textContent: '', innerHTML: '', children: [], attrs: {}, style: { setProperty() {} },
      setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); return c; } };
      e.classList = { add: (...c) => { e.className = (e.className + ' ' + c.join(' ')).trim(); } }; return e; };
    const had = { document: globalThis.document, raf: globalThis.requestAnimationFrame };
    globalThis.document = { createElement: fakeEl }; globalThis.requestAnimationFrame = () => 0;
    try {
      const AM = await import(new URL('../src/lib/agent-meta.js', import.meta.url).href);
      const odd = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 5, { x: 1 }, ['claude'], true];
      const drawn = odd.map((id) => { try { const el = AM.windowListMark({ id: 'w-odd', type: 'chat', titleMeta: { backend: id } }); return { id: String(id), cls: el.className, text: el.textContent, kids: el.children.length }; } catch (e) { return { id: String(id), threw: e.message }; } });
      ok(verdictOf(drawn.every((d) => !d.threw && /\bbackend-icon-generic\b/.test(d.cls) && !/undefined/.test(d.cls) && (d.text || d.kids))), `an inherited name or a non-string harness id draws the GENERIC mark — no throw, no empty box (${drawn.map((d) => d.id + ':' + (d.threw ? 'THREW' : d.cls.includes('generic') ? 'generic' : d.cls)).join(' ')})`, JSON.stringify(drawn));
      const real = AM.windowListMark({ id: 'w-c', type: 'chat', titleMeta: { backend: 'claude' } }), plain = AM.windowListMark({ id: 'w-m', type: 'chat', titleMeta: { backend: 'mystery-cli' } });
      ok(gateOf(/\bbackend-icon-claude\b/.test(real.className)) && gateOf(/\bmode-backend-icon\b/.test(real.className)) && gateOf(/\bbackend-icon-generic\b/.test(plain.className)) && plain.title === 'mystery-cli Chat', 'a registered harness keeps its own mark; a plain unknown name keeps its label on the generic mark', [real.className, plain.className, plain.title]);
      // RED control: the unguarded road (getBackendMeta straight) on the same ids — an empty box and a throw
      let threw = false; try { AM.getBackendMeta(5); } catch { threw = true; }
      ok(AM.getBackendMeta('constructor').iconClass === undefined && verdictOf(threw), 'RED control: getBackendMeta straight draws «backend-icon undefined» for an inherited name and THROWS on a number — what the own-key lookup keeps out of every list');
    } finally { globalThis.document = had.document; globalThis.requestAnimationFrame = had.raf; }
  }
}

// ── B-cfe6 (window-restore-hook): a kind's layout CAPTURE and RESTORE are rows of its registration ─────────────────────────
console.log('the layout rows of a window kind (B-cfe6)');
{
  const stood = [];
  wt.registerWindowType({ type: 'cfe6-stand-in', label: 'Stand-in', icon: '',
    capture: (win) => (win._thing ? { thing: win._thing } : null),
    restore: (app, ws) => (ws.thing ? app.open(ws.thing, { syncId: ws.winId }) || true : false) });
  const cap = wt.windowTypeCapture({ type: 'cfe6-stand-in', _thing: 'x1' }), none = wt.windowTypeCapture({ type: 'cfe6-stand-in' });
  const unknown = wt.windowTypeCapture({ type: 'no-such-kind', _thing: 'x' }), noRow = wt.windowTypeRestore('no-such-kind');
  const app = { open: (thing, { syncId }) => { stood.push([thing, syncId]); } }, R = wt.windowTypeRestore('cfe6-stand-in');
  const handled = R(app, { type: 'cfe6-stand-in', winId: 'w-7', thing: 'x1' }, {}), declined = R(app, { type: 'cfe6-stand-in', winId: 'w-8' }, {});
  ok(JSON.stringify(cap) === '{"thing":"x1"}' && none === null && unknown === null && noRow === null && handled === true && declined === false && JSON.stringify(stood) === '[["x1","w-7"]]',
    'a stand-in kind\'s capture row saves its own fields, its restore row reopens it under the row\'s id (its place goes in with the making: layout.js layRow), and a state that is not its own is declined (the generic replay tries it)', JSON.stringify({ cap, none, unknown, handled, declined, stood }));
  let threw = ''; try { wt.registerWindowType({ type: 'cfe6-bad', capture: 'nope' }); } catch (e) { threw = String(e.message); }
  ok(verdictOf(/capture.*must be a function/.test(threw)), 'a capture row that is not a function is refused at registration', threw);
  const L = read('src/lib/layout.js');
  ok(gateOf(/Object\.assign\(winState, windowTypeCapture\(win, \{ session: termSession, sessions: this\.app\.sidebar\?\._allSessions \|\| \[\], legacyIdFor \}\) \|\| \{\}\);/.test(L)) && gateOf(/windowTypeRestore\(ws\.type\)\?\.\(this\.app, ws, ctx\) \|\| \(ws\.openSpec\?\.action \? this\.app\.replayOpenSpec\(/.test(L))
    && !/if \(win\.type === 'terminal' && termSession\) \{/.test(L) && !/if \(win\.type === 'chat' && termSession\) \{/.test(L) && !/\(win\.type === 'chat' \|\| win\.type === 'terminal'\) && !winState\.backendSessionId/.test(L)   // stale-pins: kept (absence checks: slice 2's capture branches gone)
    && !/\} else if \(ws\.type === 'chat'\) \{\n\s*const backend = ws\.backend \|\| ws\.openSpec\?\.backend \|\| 'claude';\n\s*const bsid0/.test(L)   // stale-pins: kept (absence checks: slice 2's chat / terminal capture and restore branches gone)
    && !/if \(win\.type === 'browser' && win\._browserUrl\) \{\n\s*winState\.browserUrl/.test(L) && !/\} else if \(ws\.type === 'files'\) \{\n\s*const winInfo = this\.app\.openFileExplorer/.test(L),   // stale-pins: kept (absence checks: the literal branches gone)
    'layout.js captures a kind\'s own fields and restores a saved window through the rows — the literal explorer / editor / viewer / web-view branches of captureState and restoreState are gone, and (slice 2) the chat\'s and the terminal\'s too, each handed the page\'s facts as a context');
  const rows = { 'src/lib/app.js': ['files', 'editor'], 'src/lib/file-viewer.js': ['viewer', 'hex-viewer'], 'src/lib/browser-window.js': ['browser'], 'src/lib/session-lifecycle.js': ['terminal', 'chat'] };
  const missing = [];
  for (const [f, kinds] of Object.entries(rows)) { const t = read(f); for (const k of kinds) { const i = t.indexOf(`type: '${k}', label:`); const j = i < 0 ? -1 : t.indexOf('\n});', i); const blk = i < 0 ? '' : t.slice(i, j); const spread = /^[a-z]+$/.test(k) ? `...LAYOUT_ROWS.${k},` : `...LAYOUT_ROWS['${k}'],`; if (!blk.includes(spread) || !/from '\.\/window-layout-rows\.js'/.test(t)) missing.push(`${f}:${k}`); } }
  ok(!missing.length, 'the seven core kinds (explorer, editor, viewer, hex viewer, web view; slice 2: terminal, chat) each spread their layout row from the one rows module into their own registration', missing.join(', '));
  // the rows themselves (src/lib/window-layout-rows.js, pure): each reopens on its saved state, under the row's id (its place goes in as it is made: row B-b8f0, test-window-born-in-place); a state not its own is declined
  const { LAYOUT_ROWS } = await import('../src/lib/window-layout-rows.js');
  const opened = [];
  const app2 = { openFileExplorer: (p, o) => (opened.push(['files', p, o.host, o.syncId]), { id: 'fx' }), openEditor: (p, n, o) => (opened.push(['editor', p, n, !!o.view, o.syncId]), { id: 'ed' }), openBrowser: (u, o) => (opened.push(['browser', u, o.proxy, o.syncId]), { id: 'br' }) };
  const R2 = [LAYOUT_ROWS.files.restore(app2, { explorerPath: '/a', explorerHost: 'h1', winId: 'r1' }), LAYOUT_ROWS.editor.restore(app2, { filePath: '/b/c.md', openSpec: { action: 'openFile' }, winId: 'r2' }),
    LAYOUT_ROWS.browser.restore(app2, { browserUrl: 'https://x.test/', openSpec: { proxy: 'p' }, winId: 'r3' }), LAYOUT_ROWS.editor.restore(app2, {}), LAYOUT_ROWS.browser.restore(app2, {}), LAYOUT_ROWS.viewer.restore(app2, {})];
  ok(Object.keys(LAYOUT_ROWS).sort().join() === 'browser,chat,editor,files,hex-viewer,terminal,viewer' && gateOf(Object.values(LAYOUT_ROWS).every((r) => typeof r.capture === 'function' && typeof r.restore === 'function'))
    && JSON.stringify(R2) === '[{"id":"fx"},{"id":"ed"},{"id":"br"},false,false,false]' && JSON.stringify(opened) === '[["files","/a","h1","r1"],["editor","/b/c.md","c.md",true,"r2"],["browser","https://x.test/","p","r3"]]',
    'the rows module holds the seven kinds\' rows: the explorer, the editor (a view-door window as one) and the web view reopen on their saved state under the row\'s id; an editor, a web view or a viewer with no file / page declines (the generic replay tries it)', JSON.stringify({ R2, opened }));
  // the viewer's and the hex viewer's open answers late: it names the row, whose frame stands meanwhile (row B-b8f0; B-b35b: so it takes no phone's screen)
  const vOpen = [], vWins = new Map(), vApp = { wm: { windows: vWins }, openFile: (p0, n0, o0) => { vOpen.push([p0, n0, o0]); vWins.set('v' + vOpen.length, { id: 'v' + vOpen.length, type: o0.hex ? 'hex-viewer' : 'viewer' }); } };
  const v1 = LAYOUT_ROWS.viewer.restore(vApp, { type: 'viewer', filePath: '/d/e.txt', winId: 'r7' }), v2 = LAYOUT_ROWS['hex-viewer'].restore(vApp, { type: 'hex-viewer', filePath: '/d/f.bin', fileName: 'f.bin', winId: 'r8' });
  ok(v1 === true && v2 === true && vOpen.length === 2 && vOpen[0][1] === 'e.txt' && vOpen[0][2].syncId === 'r7' && vOpen[0][2].hex === false && vOpen[1][2].hex === true && vOpen[1][2].syncId === 'r8',
    'the viewer and hex viewer rows reopen through openFile under the row\'s id', JSON.stringify(vOpen.map((x) => [x[0], x[1], x[2]])));
  { // row B-7d58: a text opened as bytes is laid again as bytes by its recipe alone (a desktop's first visit): the recipe that the viewer writes, through the replay it registers, both as they ship
    const FV = read('src/lib/file-viewer.js'), lit = /\n    const openSpec = (\{ action: 'openFile', path: filePath, .*\});/.exec(FV)?.[1] || 'null', rep = /\n  action: 'openFile', replay: (\(app, spec.*\)),\n/.exec(FV)?.[1] || 'null';
    const again = (L, R, opts) => { const spec = new Function('filePath', 'fileName', 'host', 'opts', `return (${L});`)('/d/notes.txt', 'notes.txt', '', opts), out = []; new Function(`return (${R});`)()({ openFile: (p, n, o) => out.push([p, n, !!o.hex, o.syncId]) }, spec, { syncId: 'w-1' }); return JSON.stringify(out); };
    const cut = (x) => x.replace(/, \.\.\.\((?:opts|spec)\.hex \? \{ hex: true \} : \{\}\)/, ''), hex = again(lit, rep, { hex: true }), text = again(lit, rep, {}), red = [again(cut(lit), rep, { hex: true }), again(lit, cut(rep), { hex: true })];
    ok(hex === '[["/d/notes.txt","notes.txt",true,"w-1"]]' && text === '[["/d/notes.txt","notes.txt",false,"w-1"]]' && red.every((r) => r === text), 'a file opened as bytes comes back as bytes, one opened as a text as a text; RED (either half left out): it comes back as a text', JSON.stringify({ hex, text, red }));
  }
  // r6396 (1): A LEG A KIND — each capture row against the release's own saved shape (the keys, their order, a missing name dropped)
  const RELEASE_SHAPE = [
    ['files', { _explorerPath: '/x/a', _explorerHost: 'h1' }, '{"explorerPath":"/x/a","explorerHost":"h1"}'], ['files', { _explorerPath: '/x/a' }, '{"explorerPath":"/x/a"}'], ['files', {}, 'null'],
    ['editor', { _filePath: '/p/a.md', _fileName: 'a.md' }, '{"filePath":"/p/a.md","fileName":"a.md"}'], ['editor', { _filePath: '/p/a.md' }, '{"filePath":"/p/a.md"}'], ['editor', {}, 'null'],
    ['viewer', { _filePath: '/p/b.txt', _fileName: 'b.txt' }, '{"filePath":"/p/b.txt","fileName":"b.txt"}'], ['viewer', { _filePath: '/p/b.txt' }, '{"filePath":"/p/b.txt"}'], ['viewer', {}, 'null'],
    ['hex-viewer', { _filePath: '/p/c.bin', _fileName: 'c.bin' }, '{"filePath":"/p/c.bin","fileName":"c.bin"}'], ['hex-viewer', { _filePath: '/p/c.bin' }, '{"filePath":"/p/c.bin"}'], ['hex-viewer', {}, 'null'],
    ['browser', { _browserUrl: 'https://x.test/' }, '{"browserUrl":"https://x.test/"}'], ['browser', {}, 'null'],
  ];
  const shapeOff = (rows, pre) => { for (const k of Object.keys(rows)) if (!wt.getWindowType(pre + k)) wt.registerWindowType({ type: pre + k, label: 'x', ...rows[k] });
    return RELEASE_SHAPE.filter(([k, w, want]) => JSON.stringify(wt.windowTypeCapture({ type: pre + k, ...w })) !== want).map(([k, w]) => `${k} ${JSON.stringify(w)} ⇒ ${JSON.stringify(wt.windowTypeCapture({ type: pre + k, ...w }))}`); };
  const offNow = shapeOff(LAYOUT_ROWS, 'cfe6-cap-');
  ok(!offNow.length, 'each kind\'s capture row saves the release\'s own shape — the explorer, the editor, the viewer, the hex viewer, the web view: the keys, their order, a missing name dropped', offNow.join(' · '));
  // RED: the same compare over a copy of the rows module with the web view's key renamed and the editor's name dropped
  const RSRC = read('src/lib/window-layout-rows.js'), RED_EDITOR = "  editor: Object.freeze({\n    capture: (win) => (win._filePath ? { filePath: win._filePath, fileName: win._fileName } : null),";
  const redSrc = RSRC.includes(RED_EDITOR) && RSRC.split('{ browserUrl: win._browserUrl }').length === 2 ? RSRC.replace('{ browserUrl: win._browserUrl }', '{ browserURL: win._browserUrl }').replace(RED_EDITOR, "  editor: Object.freeze({\n    capture: (win) => (win._filePath ? { filePath: win._filePath } : null),") : null;
  const RED_ROWS = redSrc ? (await import('data:text/javascript;base64,' + Buffer.from(redSrc).toString('base64'))).LAYOUT_ROWS : null;
  const offRed = RED_ROWS ? shapeOff(RED_ROWS, 'cfe6-red-') : null;
  ok(!!offRed && gateOf(offRed.some((x) => x.startsWith('browser '))) && verdictOf(offRed.some((x) => x.startsWith('editor {"_filePath":"/p/a.md","_fileName"'))), 'RED CONTROL: a copy of the rows with the web view\'s key renamed (browserURL) and the editor\'s name dropped fails the same compare, by kind', offRed ? offRed.join(' · ') : 'the anchors are not in the rows module once');
  // r6396 (2): NO SILENT LOSS — a capture row that throws saves the window without its fields and SAYS so, once a kind
  wt.registerWindowType({ type: 'cfe6-throws', label: 'x', capture: () => { throw new Error('a row that throws'); } });
  const warned = [], ow = console.warn; console.warn = (...a0) => warned.push(a0.join(' '));
  let t1, t2; try { t1 = wt.windowTypeCapture({ type: 'cfe6-throws' }); t2 = wt.windowTypeCapture({ type: 'cfe6-throws' }); } finally { console.warn = ow; }
  ok(t1 === null && t2 === null && warned.length === 1 && gateOf(/the cfe6-throws window's capture row threw/.test(warned[0])) && verdictOf(/a row that throws/.test(warned[0])), 'a capture row that throws: the window is saved without its own fields, and ONE warning names the kind (never a silent loss)', JSON.stringify({ t1, t2, warned }));
  wt.registerWindowType({ type: 'cfe6-files', label: 'x', ...LAYOUT_ROWS.files });
  const c1 = wt.windowTypeCapture({ type: 'cfe6-files', _explorerPath: '/a' }), c2 = wt.windowTypeCapture({ type: 'cfe6-files', _explorerPath: '/a', _explorerHost: 'h1' }), c0 = wt.windowTypeCapture({ type: 'cfe6-files' });
  ok(JSON.stringify(c1) === '{"explorerPath":"/a"}' && JSON.stringify(c2) === '{"explorerPath":"/a","explorerHost":"h1"}' && c0 === null && !Object.prototype.hasOwnProperty.call(c1, 'explorerHost'),
    'an explorer\'s saved state keeps its host only when it has one — a field a row leaves undefined is not saved (the release\'s fields, byte for byte)', JSON.stringify({ c1, c2, c0 }));
  // ── B-cfe6 SLICE 2 (主开发 r6504): THE CHAT AND THE TERMINAL — saved and restored by their session's identity, through their rows ──
  // CAPTURE, a leg a kind against the release's saved shape (the release's own literal branches of captureState, their keys in order)
  const legacy = (b, id) => (b === 'claude' ? id : null), sess = [{ webuiId: 'w1', backend: 'claude', backendSessionId: 'b1', cwd: '/c' }, { webuiId: 'w2', sessionId: 'w2', cwd: '/c2' }];
  const CONV_SHAPE = [
    ['terminal', { _editorState: { filePath: '/e' } }, { session: { sessionId: 'w1', overrides: { x: 1 } } }, '{"serverSessionId":"w1","backend":"claude","backendSessionId":"b1","claudeSessionId":"b1","cwd":"/c","terminalOverrides":{"x":1},"editorState":{"filePath":"/e"}}'],
    ['chat', { _editorState: { filePath: '/e' } }, { session: { sessionId: 'w1', overrides: { x: 1 } } }, '{"serverSessionId":"w1","backend":"claude","backendSessionId":"b1","claudeSessionId":"b1","cwd":"/c"}'],
    ['chat', { _openSpec: { backend: 'codex', backendSessionId: 'o1', cwd: '/o' } }, { session: { sessionId: 'w2' } }, '{"serverSessionId":"w2","backend":"codex","backendSessionId":"o1","claudeSessionId":null,"cwd":"/c2"}'],
    ['terminal', { _conversation: { backend: 'claude', backendSessionId: 'k1', cwd: '/k', hostId: 'h1' } }, {}, '{"backend":"claude","backendSessionId":"k1","claudeSessionId":"k1","cwd":"/k","hostId":"h1"}'],
    ['chat', { _openSpec: { action: 'attachSession' }, _conversation: { backendSessionId: 'k2', hostId: 'h2' } }, {}, '{"backend":"claude","backendSessionId":"k2","claudeSessionId":"k2","cwd":""}'],
    ['terminal', {}, {}, '{}'],
  ];
  const convOff = (rows, pre) => { for (const k of ['terminal', 'chat']) if (!wt.getWindowType(pre + k)) wt.registerWindowType({ type: pre + k, label: 'x', ...rows[k] });
    return CONV_SHAPE.filter(([k, w, c, want]) => JSON.stringify(wt.windowTypeCapture({ type: pre + k, ...w }, { sessions: sess, legacyIdFor: legacy, ...c })) !== want).map(([k, w, c]) => `${k} ${JSON.stringify(w)} ⇒ ${JSON.stringify(wt.windowTypeCapture({ type: pre + k, ...w }, { sessions: sess, legacyIdFor: legacy, ...c }))}`); };
  const convNow = convOff(LAYOUT_ROWS, 'cfe6-conv-');
  ok(!convNow.length, 'the terminal\'s and the chat\'s capture rows save the release\'s own shape — the session\'s ids and folder, a terminal\'s overrides and split editor (never a chat\'s), the openSpec and the resume\'s identity fallbacks, the host only with no recipe', convNow.join(' · '));
  // RED: a copy of the rows module whose resume fallback is gone and whose terminal keeps no split editor fails the same compare, by kind
  const RF = "    if (!o.backendSessionId && win._conversation?.backendSessionId) {", RE = "        if (win._editorState) o.editorState = win._editorState;\n";
  const redConv = RSRC.includes(RF) && RSRC.includes(RE) ? RSRC.replace(RF, "    if (false && win._conversation?.backendSessionId) {").replace(RE, '') : null;
  const RED_CONV = redConv ? (await import('data:text/javascript;base64,' + Buffer.from(redConv).toString('base64'))).LAYOUT_ROWS : null;
  const convRed = RED_CONV ? convOff(RED_CONV, 'cfe6-conv-red-') : null;
  ok(!!convRed && gateOf(convRed.some((x) => x.startsWith('terminal {"_editorState"'))) && verdictOf(convRed.some((x) => x.startsWith('terminal {"_conversation"'))), 'RED CONTROL: a copy of the rows with the resume fallback gone and the terminal\'s split editor not kept fails the same compare, by kind', convRed ? convRed.join(' · ') : 'the anchors were not found');
  // RESTORE: every road of the release's two branches — attached when alive, view-only when stopped here or remote, a placeholder otherwise
  const roads = (rowsOf, kind) => {
    const calls = [], app3 = { sidebar: { getCustomName: (id) => (id === 'b1' ? 'Named' : null) }, attachSession: (...a) => (calls.push(['attach', ...a]), { id: 'a-' + a[0] }), viewSession: (...a) => (calls.push(['view', ...a]), { id: 'v-' + a[0] }), wm: { focusWindow() { } }, _openExternalEditor() { } };
    // r6667 (1): the list holds a stopped row for w9 too, so the sixth case tells the kinds apart: a terminal opens its view, a chat
    // (its saved id IS its server id: never taken for its conversation) stays a placeholder
    const live = [{ id: 'srv1', name: 'Live', cwd: '/l', backend: 'claude', backendSessionId: 'b1', mode: 'terminal' }], all = [{ sessionId: 'st2', backendSessionId: 'b2', backend: 'claude', cwd: '/s', name: 'Stopped' }, { sessionId: 'st9', backendSessionId: 'w9', backend: 'claude', cwd: '/w', name: 'W9' }];
    const ctx = { activeSessions: live, allSessions: all, liveSessionOf: (ws, a) => a.find((x) => x.backendSessionId === (ws.backendSessionId || ws.openSpec?.backendSessionId)) || null, letItGo: () => false, hostOf: (ws) => ws.hostId || ws.openSpec?.host || null,
      savedWindowName: (ws) => ws.name || null, collectStopped: (...a) => calls.push(['collect', ...a]), placeholder: (ws) => calls.push(['placeholder', ws.left]) };
    const R0 = rowsOf(kind);
    const got = R0 ? [{ backendSessionId: 'b1', left: 1 }, { backendSessionId: 'b2', left: 2 }, { backendSessionId: 'b3', hostId: 'h9', cwd: '/r', left: 3 }, { backendSessionId: 'b4', left: 4 }, { left: 5 }, { backendSessionId: 'w9', serverSessionId: 'w9', left: 6 }]
      .map((ws) => R0(app3, { type: kind, winId: 'r' + ws.left, ...ws }, ctx)) : [];
    return { got, calls };
  };
  const want = (kind) => JSON.stringify([['attach', 'srv1', 'Named', '/l', kind === 'chat' ? { syncId: 'r1', mode: 'chat', backend: 'claude', machine: true, backendSessionId: 'b1' } : { syncId: 'r1', backend: 'claude', mode: 'terminal', machine: true, backendSessionId: 'b1' }],
    ['view', 'st2', '/s', 'Stopped', { backend: 'claude', backendSessionId: 'b2', syncId: 'r2' }], ['collect', 'st2', '/s', 'Stopped', { backend: 'claude', backendSessionId: 'b2' }],
    ['view', 'b3', '/r', 'Session', { backend: 'claude', backendSessionId: 'b3', hostId: 'h9', syncId: 'r3' }], ['collect', 'b3', '/r', 'Session', { backend: 'claude', backendSessionId: 'b3', hostId: 'h9' }],
    ['placeholder', 4], ['placeholder', 5], ...(kind === 'chat' ? [['placeholder', 6]] : [['view', 'st9', '/w', 'W9', { backend: 'claude', backendSessionId: 'w9', syncId: 'r6' }], ['collect', 'st9', '/w', 'W9', { backend: 'claude', backendSessionId: 'w9' }]])]);
  // r6667 (2): THE RED, a copy of the rows module with ONE road cut (the remote session's view-only restore): its third case becomes a
  // placeholder — the same recorded compare fails, by kind
  const REMOTE = "      } else if (ctx.hostOf(ws)) {\n";
  const cutSrc = RSRC.split(REMOTE).length === 2 ? RSRC.replace(REMOTE, "      } else if (false && ctx.hostOf(ws)) {   // the plant: the remote road cut\n") : null;
  const CUT_ROWS = cutSrc ? (await import('data:text/javascript;base64,' + Buffer.from(cutSrc).toString('base64'))).LAYOUT_ROWS : null;
  for (const kind of ['terminal', 'chat']) {
    wt.registerWindowType({ type: 'cfe6-road-' + kind, label: 'x', ...LAYOUT_ROWS[kind] });
    const r = roads((k) => wt.windowTypeRestore('cfe6-road-' + k), kind);
    const red = CUT_ROWS ? roads((k) => CUT_ROWS[k].restore, kind) : null;
    const redOk = !!red && JSON.stringify(red.calls) !== want(kind) && red.calls.some((c) => c[0] === 'placeholder' && c[1] === 3) && !red.calls.some((c) => c[0] === 'view' && c[1] === 'b3');
    ok(gateOf(r.got.every((x) => x === true)) && r.got.length === 6 && JSON.stringify(r.calls) === want(kind) && verdictOf(redOk),
      `the ${kind} row restores every road of the release's branch — alive: attached (its mode, its conversation id carried); stopped here: viewed and collected, both under the row\'s id; remote: viewed by its host; nothing to build: a placeholder (UNBUILT IS NOT DROPPED)${kind === 'chat' ? '; a chat\'s server id never taken for its conversation' : ''} || RED CONTROL, a copy of the rows with the remote road cut: its remote case held as a placeholder, the compare fails`, JSON.stringify({ got: r.got, calls: r.calls, red: red && red.calls }));
  }
  // r6667 (3): A TERMINAL's OWN TWO: its split-pane editor (Ctrl+G) reopened on its window half a second after the attach, and its mode
  // carried from the live session or, with none, 'terminal' — RED: a copy of the rows with the editor's reopen cut opens no editor
  const termRoad = async (rows) => {
    const ev = [], app4 = { sidebar: { getCustomName: () => null }, attachSession: (...a) => (ev.push(['attach', a[3].mode]), { id: 'a-' + a[0] }), viewSession: () => null, sessions: new Map([['a-srvA', { sessionId: 'srvA' }]]), wm: { focusWindow: (id) => ev.push(['focus', id]) }, _openExternalEditor: (f, sp, sid) => ev.push(['editor', f, sp, sid]) };
    const ctx4 = { activeSessions: [{ id: 'srvA', name: 'A', cwd: '/a', backendSessionId: 'kA' }, { id: 'srvB', name: 'B', cwd: '/b', backendSessionId: 'kB', mode: 'raw' }], allSessions: [], liveSessionOf: (ws, a) => a.find((x) => x.backendSessionId === ws.backendSessionId) || null,
      letItGo: () => false, hostOf: () => null, savedWindowName: () => null, collectStopped() { }, placeholder() { } };
    rows.terminal.restore(app4, { type: 'terminal', backendSessionId: 'kA', editorState: { filePath: '/e.md', signalPath: '/sig' } }, ctx4);
    rows.terminal.restore(app4, { type: 'terminal', backendSessionId: 'kB' }, ctx4);
    await new Promise((res) => setTimeout(res, 600));
    return ev;
  };
  const EDITOR = "if (s) app._openExternalEditor(ws.editorState.filePath, ws.editorState.signalPath, s.sessionId);";
  const noEdSrc = RSRC.split(EDITOR).length === 2 ? RSRC.replace(EDITOR, "/* the plant: the editor's reopen cut */") : null;
  const NOED_ROWS = noEdSrc ? (await import('data:text/javascript;base64,' + Buffer.from(noEdSrc).toString('base64'))).LAYOUT_ROWS : null;
  const te = await termRoad(LAYOUT_ROWS), teRed = NOED_ROWS ? await termRoad(NOED_ROWS) : null;
  ok(JSON.stringify(te) === JSON.stringify([['attach', 'terminal'], ['attach', 'raw'], ['editor', '/e.md', '/sig', 'srvA']]) && !!teRed && !teRed.some((x) => x[0] === 'editor'),
    'a terminal\'s restore: its mode carried from the live session (raw) or, with none, \'terminal\'; its split-pane editor reopened on its own window after the attach, named by its session, the window not brought to the front || RED CONTROL, a copy with the editor\'s reopen cut opens no editor', JSON.stringify({ te, teRed }));
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
// telemetry-client armed a 15s flush timer on the unknown-action event — exit explicitly
process.exit(fail ? 1 : 0);
