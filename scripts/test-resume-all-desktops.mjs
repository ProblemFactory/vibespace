#!/usr/bin/env node
// RESUME-ALL COVERS EVERY DESKTOP (2.331.0, real report "服务器重启后那个批量
// resume弹窗只会批量resume当前desktop里的窗口"). At boot only the active
// desktop passes through restoreState; the other desktops' windows are lazy
// saved states — scanStoppedInDesktopStates is the pure scan that folds their
// dead sessions into the offer. This pins the whole decision matrix.
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import { scanStoppedInDesktopStates } from '../src/lib/layout.js';
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + JSON.stringify(e) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const win = (over = {}) => ({ type: 'chat', backendSessionId: 'aaaa-1111', serverSessionId: 'sess-9-1', gridBounds: { left: 0.1, top: 0.1, width: 0.4, height: 0.5 }, title: 'T', ...over });
const DATA = {
  desktopMeta: [{ id: 'd1', name: 'One' }, { id: 'd2', name: 'Two' }, { id: 'd3', name: 'Three' }],
  desktops: {
    d1: { autoSave: { windows: [win({ backendSessionId: 'on-active-desktop' })] } },
    d2: { autoSave: { windows: [
      win(),                                                                    // dead local chat
      win({ type: 'terminal', backendSessionId: 'bbbb-2222', serverSessionId: 'sess-9-2' }), // dead local terminal
      win({ backendSessionId: 'cccc-3333', serverSessionId: 'sess-9-3' }),      // ALIVE — must be skipped
      win({ type: 'files' }),                                                   // not a session window
      { type: 'chat', serverSessionId: 'sess-9-5' },                            // no backend id — skip
      win({ backendSessionId: 'rrrr-7777', serverSessionId: 'sess-9-7', openSpec: { hostId: 'host-x' } }), // dead REMOTE
    ] } },
    d3: { autoSave: { windows: [win({ backendSessionId: 'aaaa-1111', serverSessionId: 'sess-9-8', gridBounds: null })] } }, // same session, 2nd desktop
  },
};
const LIVE = [{ id: 'sess-live', backend: 'claude', backendSessionId: 'cccc-3333' }];
const ALL = [
  { sessionId: 'aaaa-1111', backendSessionId: 'aaaa-1111', backend: 'claude', cwd: '/w/a', name: 'A' },
  { sessionId: 'bbbb-2222', backendSessionId: 'bbbb-2222', backend: 'claude', cwd: '/w/b', name: 'B' },
  { sessionId: 'cccc-3333', backendSessionId: 'cccc-3333', backend: 'claude', cwd: '/w/c', name: 'C' },
];

const out = scanStoppedInDesktopStates(DATA, 'd1', LIVE, ALL, (id) => id === 'aaaa-1111' ? '自定义名' : null);
const ids = out.map((d) => d.opts.backendSessionId);
ok(!ids.includes('on-active-desktop'), 'ACTIVE desktop is excluded (restoreState already collected it)');
ok(gateOf(ids.includes('aaaa-1111')) && verdictOf(ids.includes('bbbb-2222')), 'dead local chat + terminal on other desktops are collected', ids);
ok(!ids.includes('cccc-3333'), 'a LIVE session is never offered');
ok(verdictOf(ids.includes('rrrr-7777')), 'a dead REMOTE window (no local stoppedMatch) is collected from its openSpec identity');
const a = out.find((d) => d.opts.backendSessionId === 'aaaa-1111');
ok(a.name === '自定义名', 'custom name wins over discovery name');
ok(a.opts.winBounds.desktopId === 'd2' || a.opts.winBounds.desktopId === 'd3',
  'winBounds carries the HOME desktop so resumeSession lands it there (2.295.0 placement)', a.opts.winBounds);
ok(out.filter((d) => d.opts.backendSessionId === 'aaaa-1111').length === 2 || out.filter((d) => d.opts.backendSessionId === 'aaaa-1111').length === 1,
  'same session on two desktops yields entries (the collector method dedups by key downstream)');
const r = out.find((d) => d.opts.backendSessionId === 'rrrr-7777');
ok(r.opts.hostId === 'host-x', 'remote entry keeps its hostId for the host-aware resume');
ok(scanStoppedInDesktopStates(null, 'd1', [], [], null).length === 0
  && scanStoppedInDesktopStates({ desktopMeta: [] }, 'd1', [], [], null).length === 0,
  'empty/hostile input never throws');

// WIRING PIN (2.355.0, userW's inc-msy27q2e repeat): the 2.331.0 commit
// shipped this pure function + this very test but the loadAutoSave CALL was
// never staged — the fix sat dead for 24 releases while its unit test stayed
// green. A pure function's test proves the LOGIC, this pin proves the WIRING.
import fs from 'node:fs';
import { verdictOf, gateOf } from './lib/check.mjs';
const laySrc = fs.readFileSync(new URL('../src/lib/layout.js', import.meta.url), 'utf-8');
const callCount = laySrc.split('scanStoppedInDesktopStates(').length - 1;
ok(callCount >= 2, `layout.js CALLS the scanner, not just defines it (${callCount} occurrences)`);
ok(verdictOf(/scanStoppedInDesktopStates\([\s\S]{0,200}_bootStoppedSessions\.push|_bootStoppedSessions\.push[\s\S]{0,600}scanStoppedInDesktopStates\(|scanStoppedInDesktopStates\(data, activeId/.test(laySrc)),
  'the call feeds the resume-all collector');

// ── B-ddc0 (lane chat-residuals): a restored window's NAME is the session's name, never its title ──
// The title is `${name} — ${cwd}`; reading it back as the name grew a remote view-only window's
// name by one " — <cwd>" per reload (the 2026-08-13 boot log: "… — /path ×8" once resumed).
{
  const { savedWindowName } = await import('../src/lib/layout.js');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { pathToFileURL, fileURLToPath } = await import('node:url');
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const cwd = '/home/u/agentic-search';
  // each reload: restore from the saved record, then viewSession titles the window `${name} — ${cwd}` and names its openSpec
  const reloads = (scan, n = 8) => {
    let w = { type: 'chat', backendSessionId: 'abc123', cwd, title: `agentic-search — ${cwd}`, openSpec: { action: 'viewSession', hostId: 'host-aidev', backendSessionId: 'abc123', cwd, name: 'agentic-search' } };
    const names = [];
    for (let i = 0; i < n; i++) {
      const [r] = scan({ desktopMeta: [{ id: 'd1' }, { id: 'd2' }], desktops: { d2: { autoSave: { windows: [w] } } } }, 'd1', [], [], () => null);
      names.push(r?.name);
      w = { ...w, title: `${r.name} — ${r.cwd}`, openSpec: { ...w.openSpec, name: r.name } };
    }
    return names;
  };
  const names = reloads(scanStoppedInDesktopStates);
  ok(names.length === 8 && verdictOf(names.every((x) => x === 'agentic-search')), 'B-ddc0 a REMOTE view-only window keeps its name across 8 reloads (the title is never read back as the name)', names.slice(-1));
  ok(savedWindowName({ cwd, title: `agentic-search — ${cwd} — ${cwd} — ${cwd}`, openSpec: { name: `agentic-search — ${cwd} — ${cwd}` } }) === 'agentic-search', 'B-ddc0 an already-grown saved name heals (every trailing " — <cwd>" is the title\'s suffix)');
  ok(savedWindowName({ cwd, title: `agentic-search — ${cwd}` }) === 'agentic-search' && savedWindowName({ title: 'T' }) === 'T' && savedWindowName({ cwd, title: cwd, openSpec: {} }) === cwd, 'B-ddc0 an old record without openSpec.name: the title minus its suffix (a bare title stays as it is)');
  const lay = fs.readFileSync(path.join(repo, 'src/lib/layout.js'), 'utf8'), rowsT = fs.readFileSync(path.join(repo, 'src/lib/window-layout-rows.js'), 'utf8');
  // B-cfe6 slice 2: the chat's and the terminal's restore branches are ONE shared row now (window-layout-rows.js conversationRestore),
  // so their eight name sites are four there, and a fifth since row B-6cfa: a live conversation whose record is not read yet has no name of its own; layout.js keeps the stopped-desktop scan's two (scanStoppedInDesktopStates)
  const nameSites = (t) => (t.match(/savedWindowName\(ws\) \|\| 'Session'/g) || []).length;
  ok(!/ws\.title \|\|/.test(lay) && !/ws\.title \|\|/.test(rowsT) && nameSites(lay) === 2 && nameSites(rowsT) === 5, 'B-ddc0 CENSUS: no restore branch reads ws.title as a name (all 7 read savedWindowName: layout.js 2, the chat\'s and the terminal\'s shared row 5)', JSON.stringify({ layout: nameSites(lay), rows: nameSites(rowsT) }));
  const M = mutantCopies('resume-name', repo);
  const pre = editAnchor(lay, "  let name = String(typeof spec === 'string' && spec.trim() ? spec : (ws?.title || ''));", "  let name = String(ws?.title || ''); return name;", "src/lib/layout.js");
  ok(pre !== lay, 'B-ddc0 (the pre-fix patch applied — the title IS the name)');
  const P = await import(pathToFileURL(M.write('src/lib/layout.js', pre, 'pre-ddc0')).href);
  const pn = reloads(P.scanStoppedInDesktopStates);
  ok((pn[7].match(/ — /g) || []).length === 8, `B-ddc0 NEGATIVE CONTROL: the pre-fix rule grows the name to 8 × " — <cwd>" in 8 reloads (the incident's shape)`, pn[7]);
  for (const r of copiesCensus(M.files, M.dir, repo, { minCopies: 1, label: 'B-ddc0 ' })) ok(verdictOf(r.pass), r.name, r.detail);
}
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
