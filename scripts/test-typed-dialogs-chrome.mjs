#!/usr/bin/env node
// test-typed-dialogs-chrome — WHAT A PERSON TYPED STANDS WHILE THE PAGE DRAWS AGAIN, and goes only by their own press: seven smaller dialogs (row B-b4ff,
// 主开发 r18796 / r18797; the ones before them are ㉝ of test-dialog-yield-chrome). Heavy, chrome: a scratch hub, its page, real presses and typing. Beside
// each scene its RED: the same presses on a copy of that file with the old fault put back.
//   ① Paired frontends: a name half typed over «last seen» moving; a box nobody typed in follows; an older read that answers late draws nothing.
//   ② The way out of a browser: a country typed by hand while Check is on its way; the rest is filled in, and the line says what was read there.
//   ③ A webhook's callers: an open Delivery… over that caller's next call, and over another caller above it.
//   ④ Ports: a port half typed over a program that begins to listen there, and over a Stop on another row; the box stands there once.
//   ⑤ A Task Group's export path (the hub's own files): typed, Tab, a line of the group meanwhile, Export ⇒ the file that was TYPED is written.
//   ⑥ A new channel account: another app picked while a running sign-in is looked up: the pick stands; nobody picked ⇒ the sign-in is shown.
//   ⑦ A plugin's hidden value in Settings: over the late list of accounts, a search that leaves its section out, the advanced switch; in its box and nowhere else.
//   ⑧ The three that drop an older answer (①, ③, ④), opened while asks come faster than the answers: the list is there all the same.
// Run: node scripts/test-typed-dialogs-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';
import { typedPage, NO_TYPE } from './lib/typed-page.mjs';

const { ok, end, J, sleep, GROUPS, evalJs, until, run, shot, press, type, key, val, text, inUse, over, sent, sends, scene, all, holds, group, line, missed } = await typedPage('typed-dialogs', { synced: true, copies: { before: {
  'frontends-dialog.js': [['if (old && old.state === f.state) old.draw(f); else made.set(', 'made.set('], ['if (!live || mine < drawn) return;', 'if (!live) return;']],
  'browser-exit-dialog.js': [['follow(ipInput, read.publicIp); follow(countryInput, read.country); follow(zoneInput, read.timezone);', "ipInput.value = read.publicIp || ''; countryInput.value = read.country || ''; zoneInput.value = read.timezone || '';"]],
  'channel-webhook.js': [['if (row && row.revoked === v.revoked) row.draw(v); else rows.set(', 'rows.set('], ['if (mine < drawn) return;', '']],
  'sidebar-mounts.js': [['old = (newest) => !live() || mine < newest', 'old = () => !live()'], ['        layRows(body, [...parts, manual, listWrap]);\n        try {', "        inp.value = ''; body.replaceChildren(...parts, manual, listWrap);\n        try {"]],
  'task-detail.js': [NO_TYPE, ['if (!exportRow || (exportRow.suggested !== suggested && exportRow.input.value === exportRow.suggested)) {', '{'], ['    else exportRow.pf.refresh();', '    '], ["':scope > .empty-hint:only-child'", "'.empty-hint:only-child'"], ['if (viewer) viewer.render(); else sayHeld();', 'sayHeld();']],
  'channel-account-dialogs.js': [["if (key !== now && (now !== drawn || held('cid') || held('csec'))) return null;", '']],
  'settings-ui.js': [NO_TYPE, ['if (typed.has(own)) return typed.get(own);', ''], ["if (inp.value === sent) inp.value = '';", "inp.value = '';"]],
}, newest: {   // round 972: an answer drawn only while no newer one is asked for
  'frontends-dialog.js': [['if (!live || mine < drawn) return;', 'if (!live || mine !== asked) return;']],
  'channel-webhook.js': [['if (mine < drawn) return;', 'if (mine !== asked) return;']],
  'sidebar-mounts.js': [['old = (newest) => !live() || mine < newest', 'old = () => !live() || mine !== drawing']],
} }, probe: `export { initStateSync } from './src/lib/utils.js';
export { openExitDialog as exitNow } from './src/lib/browser-exit-dialog.js'; export { openExitDialog as exitBefore } from './src/lib/browser-exit-dialog-before.js';
export { showCallersDialog as callersNow } from './src/lib/channel-webhook.js'; export { showCallersDialog as callersBefore } from './src/lib/channel-webhook-before.js';
export { openFrontendsDialog as frontendsBefore } from './src/lib/frontends-dialog-before.js'; export { installSidebarMounts as mountsBefore } from './src/lib/sidebar-mounts-before.js';
export { openTaskDetail as detailBefore } from './src/lib/task-detail-before.js';
export { showConnectAccountDialog as connectBefore } from './src/lib/channel-account-dialogs-before.js'; export { SettingsUI as SettingsBefore } from './src/lib/settings-ui-before.js';
export { showCallersDialog as callersNewest } from './src/lib/channel-webhook-newest.js'; export { openFrontendsDialog as frontendsNewest } from './src/lib/frontends-dialog-newest.js'; export { installSidebarMounts as mountsNewest } from './src/lib/sidebar-mounts-newest.js';` });

// ── ① Paired frontends ──
{
  const F = '.frontend-row[data-id="fe-1"] ', NAME = F + '.frontend-name-input', LIMIT = F + '.frontend-limit-input';
  const [N, O] = await scene('①', async (s, now) => {
    await run(`__ts.fe = { id: 'fe-1', name: 'Phone', origin: '', keyWords: 'amber river', state: 'pinned', pinnedAt: Date.now() - 86400000, lastSeen: Date.now() - 120000, limitPerMinute: 60 }; __ts.v = (__ts.v || 0) + 1000;
      __ts.on['GET /api/frontends'] = () => ({ frontends: [__ts.fe], pairing: [] });
      __ts.on['POST /api/frontends/fe-1/rename'] = () => { __ts.fe = { ...__ts.fe, name: __ts.sent.at(-1).body.name }; return { ok: true }; };
      ${now ? 'app._openFrontends()' : '__typedProbe.frontendsBefore()'}`);
    // the mirror's word: that frontend read once more
    const push = async (change = '') => { const was = await evalJs(`__ts.asked['GET /api/frontends'] || 0`); await run(`__ts.fe = { ...__ts.fe, lastSeen: __ts.fe.lastSeen + 60000 }; ${change}; __ts.say({ type: 'state-snapshot', store: 'frontends', version: ++__ts.v, data: { 'fe-1': { ...__ts.fe } } })`); const heard = await until(`(__ts.asked['GET /api/frontends'] || 0) > ${was}`, 4000); await sleep(250); return heard; };
    await until(`!!document.querySelector(${J(NAME)})`); await sleep(400);
    await over(NAME, 'My '); await run(`document.querySelector(${J(NAME)}).dataset.was = '1'`); const seenWas = await text(F + '.frontend-seen');
    s.heard = await push('__ts.fe.limitPerMinute = 90'); s.inUse = await inUse(NAME); await type('desk'); s.name = await val(NAME); s.limit = await val(LIMIT); s.seenMoved = await text(F + '.frontend-seen') !== seenWas;
    if (now) await shot('1-frontends');
    // an older read answers behind a newer one
    await run(`__ts.hold = 'GET /api/frontends'`); await push('__ts.fe.limitPerMinute = 100'); await run('__ts.hold = null'); await push('__ts.fe.limitPerMinute = 120'); await run('__ts.go()'); await sleep(300); s.late = await val(LIMIT);
    await sent(); await press(F + '.frontend-rename'); s.sent = (await sends('/api/frontends/'))[0]; await push(`__ts.fe.name = 'Kitchen'`); s.after = await val(NAME);   // what the hub took is the page's again
  });
  ok(holds(() => N.heard && N.inUse && N.name === 'My desk' && N.sent?.body.name === 'My desk'), '① a name half typed stands over the mirror\'s next word, still in use, and Rename sends it whole', N);
  ok(holds(() => O.heard && !O.inUse && O.name !== 'My desk'), '① RED: the row made anew takes the box from under the hand', O);
  ok(holds(() => N.seenMoved && N.limit === '90' && N.after === 'Kitchen'), '① …«last seen» moves beside it, the limit nobody typed in follows, and so does the name once the hub has taken it', N);
  ok(holds(() => N.late === '120' && O.late === '100'), '① a read that answers behind a newer one draws nothing; RED: the older limit is drawn', { now: N.late, before: O.late });
}
// ── ② The way out of a browser ──
{
  const [N, O] = await scene('②', async (s, now) => {
    await run(`__ts.on['POST /api/browser/profiles/p1/exit-check'] = { ok: true, read: { publicIp: '203.0.113.9', country: 'US', timezone: 'America/New_York' } }; __ts.on['POST /api/browser/profiles/p1/egress'] = { ok: true }; __ts.hold = 'POST /api/browser/profiles/p1/exit-check';
      __typedProbe.${now ? 'exitNow' : 'exitBefore'}(Object.create(app, { settings: { value: { serverValue: () => 'https://exit.example/' } } }), { id: 'p1', label: 'Work' })`);
    await until(`!!document.querySelector('.bexit-check')`); await sleep(400);
    await press('.bexit-check'); s.held = await until('__ts.held.length === 1', 4000); await press('.bexit-hand'); await press('.bexit-country'); await type('D'); await run('__ts.go()'); s.read = await until(`document.querySelector('.bexit-ip').value !== ''`, 4000); await type('E');
    s.boxes = [await val('.bexit-ip'), await val('.bexit-country'), await val('.bexit-tz')]; s.said = await text('.bnew-refusal'); if (now) await shot('2-exit');
    await sent(); await press('.bexit-keep'); s.kept = (await sends('/egress'))[0]?.body;
  });
  ok(holds(() => all([N, O], (s) => s.held && s.read)), '② premise, both: the answer was held until a country stood typed', [N, O]);
  ok(holds(() => J(N.boxes) === J(['203.0.113.9', 'DE', 'America/New_York']) && N.kept?.country === 'DE' && N.kept.source === 'typed'), '② a country typed while Check is on its way stands, the rest is filled in, and Keep keeps it as typed', N);
  ok(holds(() => !!N.said && N.said.includes('what you typed meanwhile stands; there it read US.')), '② …and the line says what was read there', N.said);
  ok(holds(() => O.boxes[1] !== 'DE'), '② RED: the answer writes over it', O.boxes);
}
// ── ③ A webhook's callers ──
{
  const C = '[data-wh-caller="c1"] ', URL_ = C + '.chan-wh-delivery input', C2 = '[data-wh-caller="c2"] ';
  const [N, O] = await scene('③', async (s, now) => {
    await run(`const c = (id, name, more) => ({ id, name, auth: 'hmac', registeredAt: Date.now() - 9e6, lastCallAt: Date.now() - 6e6, delivery: { mode: 'reply-url', replyUrl: 'https://' + id + '.example/in' }, ...more }); __ts.c = c; __ts.callers = [c('c1', 'CI'), c('c2', 'Shop'), c('c3', 'Quiet', { delivery: { mode: 'none' } })];
      __ts.on['GET /api/channels/webhook/paths'] = () => ({ ok: true, paths: [{ hookUrl: '/hook/deploys', callers: __ts.callers }] }); for (const id of ['c1', 'c2']) __ts.on['POST /api/channels/webhook/paths/deploys/callers/' + id + '/delivery'] = () => { const d = __ts.sent.at(-1).body.delivery; __ts.callers = __ts.callers.map((x) => (x.id === id ? { ...x, delivery: d } : x)); return { ok: true }; };
      __typedProbe.${now ? 'callersNow' : 'callersBefore'}(app, 'deploys', { title: 'Deploys' })`);
    const push = async (change) => { const was = await evalJs(`__ts.asked['GET /api/channels/webhook/paths'] || 0`); await run(`${change}; __ts.say({ type: 'channels-updated' })`); const heard = await until(`(__ts.asked['GET /api/channels/webhook/paths'] || 0) > ${was}`, 4000); await sleep(250); return heard; };
    await until(`!!document.querySelector('[data-wh-delivery="c1"]')`); await sleep(400);
    // an address typed, then put aside for «no replies»: a call of that caller leaves it in its box
    const MODE = '[data-wh-caller="c3"] .chan-wh-delivery select', way = async (k, vk, want) => { await run(`document.querySelector(${J(MODE)}).focus()`); for (let i = 0; i < 4 && await val(MODE) !== want; i++) await key(k, vk); return await val(MODE) === want; };
    if (now) { await press('[data-wh-delivery="c3"]'); s.aside = await way('ArrowDown', 40, 'reply-url'); await press('[data-wh-caller="c3"] .chan-wh-delivery input'); await type('https://aside.example/'); s.aside = await way('ArrowUp', 38, 'none') && s.aside; await push('__ts.callers[2].lastCallAt = Date.now() - 50000'); s.aside = await way('ArrowDown', 40, 'reply-url') && s.aside; s.asideUrl = await val('[data-wh-caller="c3"] .chan-wh-delivery input'); await way('ArrowUp', 38, 'none'); }
    await press('[data-wh-delivery="c2"]'); await press('[data-wh-delivery="c1"]'); await over(URL_, 'https://new.'); const was = await text(C + '.chan-wh-dim');
    s.heard = await push(`__ts.callers = [__ts.c('c0', 'First'), { ...__ts.callers[0], lastCallAt: Date.now() - 60000 }, { ...__ts.callers[1], delivery: { mode: 'reply-url', replyUrl: 'https://moved.example/in' } }, __ts.callers[2]]`);
    s.inUse = await inUse(URL_); await type('example/in'); s.url = await val(URL_); s.moved = await text(C + '.chan-wh-dim') !== was; s.order = await evalJs(`[...document.querySelectorAll('[data-wh-caller]')].map((x) => x.dataset.whCaller)`); s.other = await val(C2 + '.chan-wh-delivery input'); if (now) await shot('3-callers');
    await run(`document.querySelector(${J(C)} + '.chan-wh-delivery .mounts-btn-primary')?.setAttribute('data-save', '1')`); s.saved = await evalJs(`!!document.querySelector('[data-save]')`) && await press('[data-save]'); s.sent = (await sends('/delivery', s.saved ? 4000 : 10))[0]?.body.delivery; await sleep(400); s.gone = await evalJs(`!document.querySelector(${J(URL_)})`); s.line = await text(C + '.chan-wh-caller-line');
    // an older read answers behind a newer one
    const named = (n) => push(`__ts.callers = __ts.callers.map((x) => (x.id === 'c2' ? { ...x, name: '${n}' } : x))`); await run(`__ts.hold = 'GET /api/channels/webhook/paths'`); s.overlap = await named('Older'); await run('__ts.hold = null'); s.overlap = await named('Newer') && s.overlap && await evalJs('__ts.held.length') === 1; await run('__ts.go()'); await sleep(400); s.late = await text(C2 + '.chan-wh-caller-name');
  });
  ok(holds(() => all([N, O], (s) => s.heard && J(s.order) === J(['c0', 'c1', 'c2', 'c3']))), '③ premise, both: that caller called, and another one was registered above it', [N, O]);
  ok(holds(() => N.inUse && N.url === 'https://new.example/in' && N.moved && N.sent?.replyUrl === 'https://new.example/in'), '③ an open Delivery… stands over that caller\'s next call, still in use, its «last call» moves above it, and Save sends the address whole', N);
  ok(holds(() => N.gone && !!N.line && N.line.includes('https://new.example/in') && N.other === 'https://moved.example/in'), '③ …saved, it folds and the line says the new address; one nobody typed in shows what another device saved', N);
  ok(holds(() => N.aside && N.asideUrl === 'https://aside.example/'), '③ …and an address typed, then put aside for «no replies», is still in its box after a call', N.asideUrl);
  ok(holds(() => !O.inUse && O.url === null), '③ RED: the row made anew takes the editor with it', O);
  ok(holds(() => N.overlap && O.overlap && N.late === 'Newer' && O.late === 'Older'), '③ a read that answers behind a newer one draws nothing; RED: the older name is drawn', { now: N.late, before: O.late });
}
// ── ④ Ports ──
{
  const BOX = '#ports-dialog input[type=text]';
  const [N, O] = await scene('④', async (s, now) => {
    await run(`__ts.fw = [{ id: 'fw1', hostId: 'h1', remotePort: 3000, localPort: 3000, url: 'https://forwarded.example/', proto: 'http' }]; __ts.ports = [{ port: 3000, proc: 'node' }];
      __ts.on['GET /api/port-forwards'] = () => ({ forwards: __ts.fw }); __ts.on['GET /api/hosts/h1/ports'] = () => ({ ports: __ts.ports }); __ts.on['DELETE /api/port-forward/fw1'] = () => { __ts.fw = []; return { ok: true }; }; __ts.on['POST /api/hosts/h1/port-forward'] = { ok: true };
      let on = app.sidebar; ${now ? '' : "{ const C = { prototype: Object.create(app.sidebar) }; __typedProbe.mountsBefore(C); on = C.prototype; }"} __ts.sidebar = on; on._showPortsDialog({ id: 'h1', name: 'Lab' })`);
    await until(`!!document.querySelector(${J(BOX)}) && !document.querySelector('#ports-dialog')?.textContent.includes('scanning')`); await sleep(400);
    await press(BOX); await type('80'); const listed = (p) => until(`document.querySelector('#ports-dialog').textContent.includes(${J(p)})`, 5000);
    await run(`__ts.ports = [...__ts.ports, { port: 5173, proc: 'vite' }]; ${now ? "__ts.say({ type: 'machine-ports-new', hostId: 'h1', ports: [{ port: 5173, proc: 'vite' }] })" : "__ts.sidebar._portsDialogRefresh('h1')"}`); s.listed = await listed(':5173'); await sleep(200);
    s.inUse = await inUse(BOX); await type('80'); s.port = await val(BOX); if (now) await shot('4-ports');
    await run(`[...document.querySelectorAll('#ports-dialog .mounts-btn')].find((b) => b.textContent === 'Stop').dataset.stop = '1'`); await press('[data-stop]'); s.stopped = await until(`!document.querySelector('#ports-dialog [data-stop]')`, 5000); await sleep(200); s.port2 = await val(BOX); s.boxes = await evalJs(`document.querySelectorAll(${J(BOX)}).length`);
    await sent(); await press('#ports-dialog input[type=text] + .btn-create'); s.sent = (await sends('/port-forward', 2000))[0]?.body; await sleep(300); s.after = await val(BOX);
    // an older read answers behind a newer one
    const again = async (ports) => { const was = await evalJs(`__ts.asked['GET /api/hosts/h1/ports'] || 0`); await run(`__ts.ports = ${J(ports)}; __ts.sidebar._portsDialogRefresh('h1')`); return until(`(__ts.asked['GET /api/hosts/h1/ports'] || 0) > ${was}`, 4000); };
    await run(`__ts.hold = 'GET /api/hosts/h1/ports'`); s.overlap = await again([{ port: 6001, proc: 'older' }]); await run('__ts.hold = null'); s.overlap = await again([{ port: 6002, proc: 'newer' }]) && s.overlap && await listed(':6002') && await evalJs('__ts.held.length') === 1; await run('__ts.go()'); await sleep(400); s.late = await evalJs(`[6001, 6002].filter((p) => document.querySelector('#ports-dialog').textContent.includes(':' + p))`);
  });
  ok(holds(() => all([N, O], (s) => s.listed && s.stopped)), '④ premise, both: the new port came into the list, and the Stop on another row landed', [N, O]);
  ok(holds(() => N.inUse && N.port === '8080' && N.port2 === '8080' && N.boxes === 1 && N.sent?.port === 8080 && N.after === ''), '④ a port half typed stands over a program that begins to listen there and over a Stop on another row, once; Forward sends it, and the box is empty behind it', N);
  ok(holds(() => !O.inUse && O.port !== '8080'), '④ RED: the parts drawn anew take it', O);
  ok(holds(() => N.overlap && O.overlap && J(N.late) === J([6002]) && J(O.late) === J([6001])), '④ a list that answers behind a newer one draws nothing; RED: the older one is drawn', { now: N.late, before: O.late });
}
// ── ⑤ A Task Group's export path, over the hub's own groups and files ──
{
  const ROW = '[data-more-row="export"]', BOX = ROW + ' input', left = async () => { if (await evalJs(`!!document.querySelector('.pf-list:not([hidden])')`)) await key('Escape', 27); await key('Tab', 9); return !(await inUse(BOX)); };   // (Tab over the field's open list, which floats at the page's end, takes its first row)
  const GO = '[data-more-row="export"] .task-detail-acwrap > button';
  const [N, O] = await scene('⑤', async (s, now) => {
    const id = await group(now ? 'export-now' : 'export-before'), dir = path.join(GROUPS, now ? 'export-now' : 'export-before'), mine = path.join(dir, 'typed.md'), theirs = path.join(dir, `${id}.md`);
    fs.writeFileSync(mine, 'mine\n'); s.id = !!id;
    await run(`${now ? 'app.openTaskDetail' : '__typedProbe.detailBefore.bind(null, app)'}(${J(id)}, { tab: 'settings', full: true })`); await until(`!!document.querySelector('.task-detail-more')`); await run(`document.querySelector('.task-detail-more').open = true`); await sleep(300);
    s.suggested = await val(BOX) === theirs; await over(BOX, mine); await sleep(600);
    await line(id, 'said meanwhile', 'one'); s.told = await until(`(app.sidebar._taskById(${J(id)}).progress || []).some((p) => p.note === 'said meanwhile')`, 5000); await sleep(300);
    s.left = await left(); await sleep(400); s.path = path.basename(await val(BOX) || ''); s.focus = await evalJs(`!!document.activeElement?.closest('${ROW}')`); if (now) await shot('5-export');
    await press(GO); for (let i = 0; i < 40 && fs.readFileSync(mine, 'utf8') === 'mine\n' && !fs.existsSync(theirs); i++) await sleep(100);
    s.typedWritten = fs.readFileSync(mine, 'utf8') !== 'mine\n'; s.otherWritten = fs.existsSync(theirs);
    // the group's folder moves: a path nobody typed goes with it; a typed one stands
    const moved = path.join(GROUPS, now ? 'moved-now' : 'moved-before'); fs.mkdirSync(moved); await run(`await __ts.real('/api/tasks/${id}', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: ${J(J({ contextDir: moved }))} })`); await sleep(700); s.typedOverMove = path.basename(await val(BOX) || '');
    // a file that is not there yet: Import says so, and finds it once it has come and the window was drawn again
    if (now) { const late = path.join(dir, 'late.md'); await over(BOX, late); await sleep(500); await left(); await run(`document.querySelectorAll('[data-more-row="export"] .task-detail-acwrap > button')[1].dataset.imp = '1'`); await sent(); await press('[data-imp]'); await sleep(900); s.notThere = (await sent()).filter((x) => x.to === '/api/tasks/import').length; fs.copyFileSync(mine, late); await line(id, 'the file has come', 'one'); await sleep(500); await press('[data-imp]'); await until(`__ts.sent.some((x) => x.to === '/api/tasks/import')`, 5000); s.imported = (await sent()).filter((x) => x.to === '/api/tasks/import').map((x) => path.basename(x.body.path)); }
  });
  ok(holds(() => all([N, O], (s) => s.id && s.suggested && s.told && s.left)), '⑤ premise, both: the box opens on the suggested file, a line of the group came while the path was typed, and Tab left the box', [N, O]);
  ok(holds(() => N.path === 'typed.md' && N.typedWritten && !N.otherWritten), '⑤ typed, left by Tab, Export ⇒ the file that was typed is written, no other', N);
  ok(holds(() => N.focus && !O.focus && N.typedOverMove === 'typed.md'), '⑤ …the focus is where that Tab went (RED: nowhere), and the typed path stands as the group\'s own folder moves', N);
  ok(holds(() => N.notThere === 0 && J(N.imported) === J(['late.md'])), '⑤ …a file that was not there is asked for again once the window was drawn again: Import reads it', [N.notThere, N.imported]);
  ok(holds(() => O.path !== 'typed.md' && !O.typedWritten && O.otherWritten), '⑤ RED: the path goes back to the suggested one, and Export writes THAT file', O);
  const [G5] = await scene('⑤ nobody typed', async (s, now) => {
    const name = now ? 'untyped-now' : 'untyped-before', id = await group(name), moved = path.join(GROUPS, `${name}-moved`), file = (dir) => path.join(dir, `${id}.md`); fs.mkdirSync(moved);
    await run(`${now ? 'app.openTaskDetail' : '__typedProbe.detailBefore.bind(null, app)'}(${J(id)}, { tab: 'settings', full: true })`); await until(`!!document.querySelector('.task-detail-more')`); await run(`document.querySelector('.task-detail-more').open = true`); await sleep(300); s.first = await val(BOX) === file(path.join(GROUPS, name));
    await run(`await __ts.real('/api/tasks/${id}', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: ${J(J({ contextDir: moved }))} })`); s.follows = await until(`document.querySelector(${J(BOX)})?.value === ${J(file(moved))}`, 5000);
  });
  ok(holds(() => G5.first && G5.follows), '⑤ …a path nobody typed goes with the group\'s own folder', G5);
}
// ── ⑥ A new channel account ──
{
  const SEL = '.dialog-overlay select, .window select', APP = '[data-app]';
  const kind = { kind: 'gmail', label: 'Gmail', presets: [{ key: 'company', label: 'Company' }, { key: 'other', label: 'Other' }], clientFields: { id: { label: 'Client ID' }, secret: { label: 'Client secret' } }, optionsSchema: [] };
  const running = { flowId: 'f1', running: true, credentialKey: 'cluster:other', flow: { flowId: 'f1', consentUrl: 'https://sign-in.example/', mode: 'public' } };
  const open = (now, st = running) => run(`__ts.on['GET /api/channels/oauth/mount-clients'] = { clients: [] }; __ts.on['GET /api/channels/oauth/status'] = ${J(st)}; __ts.on['POST /api/channels/oauth/cancel'] = {}; __ts.on['GET /api/channels'] = { kinds: [${J(kind)}] }; __ts.hold = 'GET /api/channels/oauth/status';
    ${now ? `app.openChannelConnect('gmail')` : `__typedProbe.connectBefore(app, [${J(kind)}], { kind: 'gmail' })`}`);
  const drawn = async () => { const there = await until(`(() => { const x = [...document.querySelectorAll(${J(SEL)})].find((e) => [...e.options].some((o) => o.value === 'other')); if (x) x.dataset.app = '1'; return !!x && __ts.held.length > 0; })()`); await sleep(300); return there; };
  const shown = () => evalJs(`!!document.querySelector('.mounts-drive-connect[data-flow="f1"]')`);
  const [N, O] = await scene('⑥', async (s, now) => {
    await open(now); s.open = await drawn(); s.first = await val(APP);
    await run(`document.querySelector(${J(APP)}).focus()`); await key('ArrowDown', 40); await key('ArrowDown', 40); s.picked = await val(APP); await run('__ts.go()'); await sleep(600); s.stands = await val(APP); s.shown = await shown(); if (now) await shot('6-account');
  });
  ok(holds(() => all([N, O], (s) => s.open && s.first === 'company' && s.picked === 'custom')), '⑥ premise, both: another app was picked before the running sign-in\'s answer', [N, O]);
  ok(holds(() => N.stands === 'custom' && N.shown === false), '⑥ the picked app stands, and the other app\'s sign-in is not laid under it', N);
  ok(holds(() => O.stands === 'other' && O.shown === true), '⑥ RED: the running sign-in\'s app is set over it', O);
  // (the hub names a typed app's sign-in, and one under a storage mount's client, by one word)
  const [T, U] = await scene('⑥ typed app', async (s, now) => { await open(now, { ...running, credentialKey: 'custom' }); s.open = await drawn(); await run(`document.querySelector(${J(APP)}).focus()`); await key('ArrowDown', 40); s.picked = await val(APP); await run('__ts.go()'); await sleep(600); s.stands = await val(APP); s.shown = await shown(); });
  ok(holds(() => T.open && T.picked === 'other' && T.stands === 'other' && T.shown === false && U.shown === true), '⑥ …nor is a sign-in under a typed app laid under the company\'s one just picked; RED: it is', [T, U]);
  missed.clear(); await run('Object.assign(__ts, { on: {}, hold: null, held: [], sent: [], asked: {} })'); await open(true); await drawn(); await run('__ts.go()'); await sleep(600);
  const app0 = await val(APP), shown0 = await shown(); ok(app0 === 'other' && shown0 === true, '⑥ nobody picked: the running sign-in is shown, under its own app', [app0, shown0]);
  await run(`for (const w of [...app.wm.windows.values()]) { w.onCloseRequest = null; app.wm.closeWindow(w.id); }`);
}
// ── ⑦ A plugin's hidden value in Settings ──
{
  const ROW = '.settings-link-row[data-link="plugin-secret"] ', BOX = ROW + 'input', WORD = 'hid-' + 'den-9';
  const [N, O] = await scene('⑦', async (s, now) => {
    await run(`__ts.hold = 'GET /api/channels/adapters'; ${now ? '' : '__ts.settings = new __typedProbe.SettingsBefore(app);'} (${now ? 'app._settingsUI' : '__ts.settings'}).open({})`);
    s.open = await until(`!!document.querySelector(${J(BOX)}) && __ts.held.length > 0`); await run(`document.querySelector(${J(BOX)}).scrollIntoView({ block: 'center' })`); await sleep(300);
    await press(BOX); await type(WORD.slice(0, 4)); await run(`document.querySelector('.settings-content > *').dataset.was = '1'; __ts.go()`); s.drawn = await until(`!document.querySelector('.settings-content > [data-was]')`, 5000); await sleep(200);
    s.inUse = await inUse(BOX); await type(WORD.slice(4)); s.whole = await val(BOX) === WORD;
    await press('.settings-search'); await type('zzz-nothing'); await sleep(300); s.search = await val(BOX) === WORD; if (now) await shot('7-settings-search');
    await run(`document.querySelector('.settings-search').select()`); await key('Backspace', 8); await sleep(300); s.back = await val(BOX) === WORD; s.once = await evalJs(`document.querySelectorAll(${J(BOX)}).length`);
    await press('.settings-adv-switch'); await sleep(300); s.advanced = await val(BOX) === WORD; await press('.settings-adv-switch'); await sleep(300);
    s.elsewhere = await evalJs(`(() => { const w = ${J(WORD)}; return document.documentElement.outerHTML.includes(w) || JSON.stringify([{ ...localStorage }, { ...sessionStorage }]).includes(w) || JSON.stringify(app.settings.getAll ? app.settings.getAll() : {}).includes(w); })()`);
    if (now) { await run(`const b = document.querySelector(${J(ROW + 'button')}); b.dataset.save = '1'; const id = document.querySelector(${J(ROW)}).dataset.secretOf.split('/')[0]; __ts.on['POST /api/plugins/' + id + '/config'] = { ok: true }`); await sent(); await press('[data-save]'); s.sent = Object.values((await sends('/config'))[0]?.body || {})[0] === WORD; await sleep(200); s.after = await val(BOX); }
    // typed on while a Save is on its way
    await run(`const b = document.querySelector(${J(ROW + 'button')}); b.dataset.save = '1'; const at = 'POST /api/plugins/' + (document.querySelector(${J(ROW)}).dataset.secretOf || 'frp/token').split('/')[0] + '/config'; __ts.on[at] = { ok: true }; __ts.hold = at`); await over(BOX, 'first'); await press('[data-save]'); s.way = await until('__ts.held.length > 0', 4000); await press(BOX); await key('End', 35); await type('-more'); await run('__ts.go()'); await sleep(300); s.on = await val(BOX);
    // what a browser filled in is nobody's typing: a search that leaves the section out leaves it out
    if (now) { await run(`const b = document.querySelector(${J(BOX)}); b.value = 'a saved word'; b.dispatchEvent(new Event('input', { bubbles: true }))`); await press('.settings-search'); await type('zzz-nothing'); await sleep(300); s.filled = await evalJs(`!!document.querySelector(${J(BOX)})`); }
  });
  ok(holds(() => all([N, O], (s) => s.open && s.drawn)), '⑦ premise, both: the list of accounts answered while a hidden value was half typed, and the rows were drawn anew', [N, O]);
  ok(holds(() => N.inUse && N.whole && N.search && N.back && N.advanced && N.once === 1), '⑦ a plugin\'s hidden value half typed stands over the late answer, still in use, over a search that leaves its section out and over the advanced switch', N);
  ok(holds(() => N.elsewhere === false && N.sent === true && N.after === ''), '⑦ …it is in its box and nowhere else in the page, Save sends it, and the box is empty behind it', N);
  ok(holds(() => N.way && O.way && N.on === 'first-more' && O.on === ''), '⑦ typed on while Save is on its way: it stands; RED: «Saved» empties the box', [N.on, O.on]);
  ok(holds(() => N.filled === false), '⑦ …one that a browser filled in does not stand under a search that leaves its section out', N.filled);
  ok(holds(() => !O.inUse && !O.whole), '⑦ RED: the rows drawn anew lose it', O);
}
// ── ⑧ Asks that come faster than their answers ──
{
  // a word every 120 ms, each asking anew, each answer 900 ms late: is the list there before the words end?
  const steady = async (s, at, open, say, there) => { await run(`__ts.slow = { ${J(at)}: 900 }; __ts.beat = setInterval(() => { ${say}; }, 120); ${open}`); s.there = await until(there, 4000); s.asked = await evalJs(`(clearInterval(__ts.beat), __ts.asked[${J(at)}] || 0)`); };
  const walks = {
    'a webhook\'s callers': (now) => ['GET /api/channels/webhook/paths', `__ts.on['GET /api/channels/webhook/paths'] = { ok: true, paths: [{ hookUrl: '/hook/deploys', callers: [{ id: 'c1', name: 'CI', auth: 'hmac', registeredAt: Date.now() - 9e6, lastCallAt: Date.now(), delivery: { mode: 'none' } }] }] }; __typedProbe.${now ? 'callersNow' : 'callersNewest'}(app, 'deploys', { title: 'Deploys' })`, `__ts.say({ type: 'channels-updated' })`, `!!document.querySelector('[data-wh-caller="c1"]')`],
    'paired frontends': (now) => ['GET /api/frontends', `__ts.fe = { id: 'fe-1', name: 'Phone', origin: '', keyWords: 'amber river', state: 'pinned', pinnedAt: Date.now() - 86400000, lastSeen: Date.now() - 120000, limitPerMinute: 60 }; __ts.v = (__ts.v || 0) + 1000; __ts.on['GET /api/frontends'] = () => ({ frontends: [__ts.fe], pairing: [] }); ${now ? 'app._openFrontends()' : '__typedProbe.frontendsNewest()'}`, `__ts.fe = { ...__ts.fe, lastSeen: __ts.fe.lastSeen + 1000 }; __ts.say({ type: 'state-snapshot', store: 'frontends', version: ++__ts.v, data: { 'fe-1': { ...__ts.fe } } })`, `!!document.querySelector('.frontend-row[data-id="fe-1"]')`],
    'ports': (now) => ['GET /api/hosts/h1/ports', `__ts.on['GET /api/port-forwards'] = { forwards: [] }; __ts.on['GET /api/hosts/h1/ports'] = { ports: [{ port: 3000, proc: 'node' }] }; let on = app.sidebar; ${now ? '' : '{ const C = { prototype: Object.create(app.sidebar) }; __typedProbe.mountsNewest(C); on = C.prototype; }'} __ts.sidebar = on; on._showPortsDialog({ id: 'h1', name: 'Lab' })`, `__ts.sidebar && __ts.sidebar._portsDialogRefresh && __ts.sidebar._portsDialogRefresh('h1')`, `!!document.querySelector('#ports-dialog') && document.querySelector('#ports-dialog').textContent.includes(':3000')`],
  };
  for (const [what, walk] of Object.entries(walks)) {
    const [N, O] = await scene(`⑧ ${what}`, async (s, now) => { await run('__ts.sidebar = null'); await steady(s, ...walk(now)); }, 'newest');
    ok(holds(() => N.asked > 3 && O.asked > 3 && N.there === true && O.there === false), `⑧ ${what}, just opened while asks come faster than the answers: the list is there; RED, drawn only while no newer one is asked for: it stays empty`, [N, O]);
  }
}
end();
