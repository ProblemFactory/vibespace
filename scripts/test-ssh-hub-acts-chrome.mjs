#!/usr/bin/env node
// test-ssh-hub-acts-chrome — WHAT A PERSON SEES where VibeSpace does nothing by itself on a machine reached by SSH (heavy, chrome; the fast
// twin is test-ssh-hub-acts, which judges the acts). A throwaway hub (scripts/pairing-ui-harness.mjs) with one machine reached by SSH and one paired
// machine; `ssh` is a program of this suite, first on the hub's PATH: it answers the look at the agent with «none there», everything else
// with nothing, and writes each call down. The page's own polls make the hub go to the machine: nothing is planted in the store of asks.
//   ① the machine at «Ask me each time»: one notice in For you, the machine's row says what is held back; nothing was laid there
//   ② its window «Who can use it»: the sentence on what still goes on over SSH stands at Never and Ask, goes at Always, comes back, all
//      before Save; the paired machine's window has no such sentence at any of the three
//   ③ on the phone the same three: the window, the row, the notice — inside the screen, nothing cut; the window's bar of buttons reaches its lower edge, so that nothing shows under it
//   ④ an older agent whose update that list holds back: the row says it with «Update it now» beside it; its refusal is said there and stands over a redraw, a second press starts the update
//      (the page's reads of the machines are answered with that word, the two presses by the door's own two answers: the door itself is test-agentd-update-press's)
//   ⑤ a conversation whose agent that list holds back: its card and its chip say so in words of their own, never a dead link's; a press on the chip says the whole of it, and a message is taken. Its
//      program is the harness's stand-in, which hands on the line a real way in says there; the word is the hub's own
//   ⑥ two rows of one account which that list kept the hub from joining there: each names the other, on a line of its own that is not cut (that machine's answer is given to the page)
//   ⑦ Always, saved: the row's line and the notice are gone, and the agent is laid at the hub's next look
// English and Chinese at desk width, Chinese on the phone; a picture each (VS_UI_SHOTS_DIR).
// Requires google-chrome (SKIP without). Run: node scripts/test-ssh-hub-acts-chrome.mjs
import { scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { bootWorld, CHROME, REPO, sleep, rectCensusJs } from './pairing-ui-harness.mjs';
import { checker } from './lib/check.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const TMP = scratchDir('ssh-hub-acts-ui'), BIN = path.join(TMP, 'bin'), LOG = path.join(TMP, 'log'), J = JSON.stringify;
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-ssh-hub-acts-chrome') : path.join(TMP, 'shots');
fs.mkdirSync(BIN); fs.mkdirSync(SHOTS, { recursive: true });
// the last word of an ssh start is the command there; its input is read only where that command reads one
fs.writeFileSync(path.join(BIN, 'ssh'), `#!/bin/sh\nfor l; do :; done\ncase $l in *'cat >'*|*'tar '*) cat > /dev/null;; esac\nprintf '%s' "$l" | tr '\\n' ' ' >> '${LOG}'; echo >> '${LOG}'\ncase $l in *AGENT:runs*) echo AGENT:none;; esac\nexit 0\n`, { mode: 0o755 });
const calls = () => { try { return fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
/** what lays or starts the agent there: any command that names its folder and is not the look */
const laid = () => calls().filter((l) => l.includes('.vibespace/agentd') && !l.includes('AGENT:runs')), looks = () => calls().filter((l) => l.includes('AGENT:runs'));

const W = await bootWorld('sshhubacts', { env: { PATH: `${BIN}:${process.env.PATH}` } });
const WORDS = {
  en: { held: 'VibeSpace’s agent is not at work there: this machine’s Hub automation holds back installing and starting it. A chat you start there does it.', notice: 'The device agent on gbox waits to be installed, started or updated — its Hub automation asks first',
    still: 'This machine is reached by SSH: the shared folders of your Task Groups are still kept in step with it, and conversations there are still read.' },
  zh: { held: zhSays('VibeSpace’s agent is not at work there: this machine’s Hub automation holds back installing and starting it. A chat you start there does it.'), notice: zhSays('The device agent on {machine} waits to be installed, started or updated — its Hub automation asks first', { machine: 'gbox' }), still: '仍在同步' },
};
const settled = (P) => P.waitFor(`document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming?.().iterations === Infinity)`, 3000);
const shot = async (P, name) => { await settled(P); const r = await P.cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.data, 'base64')); console.log(`    (picture ${name}.png)`); };
/** an element is SEEN: laid out, inside the screen, itself or a piece of it at its own middle; asked until it is, for a phone's list slides in */
const seen = (P, expr) => P.waitFor(`(() => { const e = ${expr}; if (!e || !e.checkVisibility()) return false; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y); return r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 && !!at && (e === at || e.contains(at) || at.contains(e)); })()`, 5000).then((v) => v === true);
const rowOf = (id) => `([...document.querySelectorAll('.mounts-row')].find((r) => r._hostId === ${J(id)}) || null)`;
const openRemote = async (P) => { await P.evalJs(`(() => { const s = app.sidebar; s.toggle?.(true); if (s._railEl) { if (s._activeTab !== 'mounts') s._railGo('mounts'); else s._render(); } else { s._activeTab = 'mounts'; s._updateTabs?.(); s._render(); } return true; })()`); return P.waitFor(`!!document.querySelector('.mounts-panel')?.offsetParent`, 15000); };
/** the panel read and drawn anew, as at any news of the machines: a panel that stands is else kept as it is (src/lib/sidebar.js _render) */
const drawAgain = (P) => P.evalJs(`app.sidebar._renderMounts().then(() => true)`);
const door = (id) => `(${rowOf(id)}?.querySelector('button.mounts-exit-door') || null)`, HUB = '#exit-access-dialog .exit-access-sec[data-grant="hub"]', STILL = `${HUB} .exit-access-hub-ssh`;
const heldLine = (id) => `(${rowOf(id)}?.querySelector('.mounts-agent-stuck') || null)`;
const pick = (P, m) => P.realClick(`${HUB} input[value="${m}"]`);
const still = (P) => P.evalJs(`(() => { const e = document.querySelector(${J(STILL)}); return e ? (e.checkVisibility() ? e.textContent : '') : null; })()`);
/** Cancel: what was picked is dropped, and nothing asks */
const closeDialog = async (P) => { await P.realClick('#exit-access-dialog .exit-access-actions > .btn-cancel:not(.exit-access-runs)'); return P.waitFor(`!document.querySelector('#exit-access-dialog')`, 5000); };
const ITEM = (words) => `([...document.querySelectorAll('.ut-item')].find((r) => r.checkVisibility() && r.textContent.includes(${J(words)})) || null)`;
const openTray = async (P, id) => { await P.evalJs(`document.getElementById(${J(id)}).click(); true`); await sleep(400); };
/** the notices stand under one line that a press opens, in the tray and on the phone's first page */
const openNotices = async (P) => { const head = `([...document.querySelectorAll('.ut-notice-head')].find((e) => e.checkVisibility()) || null)`; return await P.waitFor(`!!${head}`, 8000) === true && (await P.evalJs(`${head}.getAttribute('aria-expanded') === 'true'`) === true || await P.realClick(head) === true); };

try {
  const paired = await W.pairDevice('exmac');
  ok(!!paired.root && await (async () => { for (let i = 0; i < 80; i++) { const r = await W.hostRow('exmac'); if (r && r.online !== false) return true; await sleep(250); } return false; })(), 'a paired machine');
  const EX = (await W.hostRow('exmac')).id, add = await W.api('POST', '/api/hosts', { name: 'gbox', user: 'u', host: 'gbox.invalid' }), id = add.j.id;
  ok(add.status === 200 && typeof id === 'string', 'a machine reached by SSH', add);
  const ask = await W.api('PATCH', `/api/hosts/${id}/exit-access`, { base: (await W.api('GET', `/api/hosts/${id}/exit-access`)).j.base, hub: { mode: 'ask' } }), before = calls().length;
  ok(ask.status === 200, 'its Hub automation: Ask me each time', ask);
  const row = async () => (await W.api('GET', '/api/hosts')).j.hosts.find((h) => h.id === id), notices = async () => ((await W.api('GET', '/api/user-todos')).j.todos.open || []).filter((i) => i.action && String(i.action.type).startsWith('hub-act'));

  for (const lang of ['en', 'zh']) {
    const T = WORDS[lang], P = await W.openPage({ width: 1280, height: 860, lang, first: lang === 'en' });
    console.log(`— ${lang}, desk width: ① the row and the notice —`);
    ok(await openRemote(P) === true, 'the Remote panel');
    // the page's own polls send the hub to the machine; asked once more by name, so that the leg waits for the act and not for a clock
    await W.api('GET', `/api/hosts/${id}/sessions?fresh=1`);
    ok(await P.waitFor(`(${heldLine(id)}?.textContent || '').includes(${J(T.held)})`, 20000) === true && await seen(P, heldLine(id)), 'the machine\'s row says what is held back there, and by what', await P.evalJs(`${rowOf(id)}?.textContent || null`));
    await shot(P, `row-desk-${lang}`);
    const n = await notices();
    ok(n.length === 1 && n[0].action.type === 'hub-act-standing' && ((await row()).hubHeld || []).includes('agent'), 'one notice for the machine, whatever asks', n.map((i) => i.text));
    await openTray(P, 'taskbar-user-todos');
    ok(await openNotices(P) === true && await P.waitFor(`!!${ITEM(T.notice)}`, 8000) === true && await seen(P, ITEM(T.notice)), 'the notice stands in For you', await P.evalJs(`[...document.querySelectorAll('.ut-item')].map((r) => r.textContent.slice(0, 160))`));
    await shot(P, `card-desk-${lang}`);
    await openTray(P, 'taskbar-user-todos');
    console.log(`— ${lang}, desk width: ② the window —`);
    ok(await P.realClick(door(id)) === true && await P.waitFor(`!!document.querySelector(${J(HUB)})`, 8000) === true, 'a press on the row opens «Who can use it»');
    const atAsk = await still(P), sAsk = await seen(P, `document.querySelector(${J(STILL)})`);
    ok(typeof atAsk === 'string' && atAsk.includes(T.still) && sAsk, 'at Ask the sentence on what still goes on over SSH stands', atAsk);
    await shot(P, `window-ask-desk-${lang}`);
    ok(await pick(P, 'everyone') === true && await still(P) === '', 'at Always it goes, before Save');
    ok(await pick(P, 'nobody') === true && await still(P) === atAsk, 'at Never it is back, before Save');
    ok(await closeDialog(P) === true && ((await row()).exit.hub || {}).mode === 'ask', 'closed by Cancel: nothing is stored');
    ok(await P.realClick(door(EX)) === true && await P.waitFor(`!!document.querySelector(${J(HUB)})`, 8000) === true, 'the paired machine\'s window');
    const dial = []; for (const m of ['nobody', 'ask', 'everyone']) { await pick(P, m); dial.push(await still(P)); }
    ok(dial.length === 3 && dial.every((x) => x === null), 'CONTROL: a paired machine has no such sentence, at none of the three', dial);
    await closeDialog(P);
    ok(P.errors.length === 0, 'no page exception', P.errors.slice(0, 2));
  }
  ok(looks().length >= 1 && calls().length > before && laid().length === 0, 'nothing was laid and nothing started there: the look alone went out', { looks: looks().length, laid: laid().slice(0, 2) });

  console.log('— ③ the phone —');
  {
    const T = WORDS.zh, P = await W.openPage({ width: 390, height: 844, lang: 'zh', mobile: true });
    ok(await openRemote(P) === true && await P.waitFor(`!!${heldLine(id)}`, 20000) === true && await seen(P, heldLine(id)), 'the row\'s line is on the screen');
    const cut = await P.evalJs(`(() => { const e = ${heldLine(id)}; return e.scrollWidth - e.clientWidth; })()`);
    ok(cut <= 1, 'and is not cut', cut);
    await shot(P, 'row-phone-zh');
    ok(await P.realClick(door(id)) === true && await P.waitFor(`!!document.querySelector(${J(HUB)})`, 8000) === true, 'the window');
    ok(await seen(P, `document.querySelector(${J(STILL)})`) && String(await still(P)).includes(T.still), 'the sentence is on the screen');
    const fit = await P.evalJs(rectCensusJs('#exit-access-dialog', '.exit-access-hub .exit-access-mode', 40));
    ok(!!fit && fit.ok === true, 'the window fits the phone, its three answers a finger high', fit);
    await shot(P, 'window-ask-phone-zh');
    const bar = await P.evalJs(`(() => { const d = document.querySelector('#exit-access-dialog'), body = d.querySelector('.dialog-body'), acts = d.querySelector('.exit-access-actions'); body.scrollTop = Math.floor((body.scrollHeight - body.clientHeight) / 2); const b = body.getBoundingClientRect(), r = acts.getBoundingClientRect(), at = [0.1, 0.5, 0.9].map((f) => document.elementFromPoint(b.left + b.width * f, b.bottom - 3)); return { more: body.scrollHeight - body.clientHeight, gap: Math.round(b.bottom - r.bottom), covers: at.every((e) => !!e && acts.contains(e)) }; })()`);
    ok(bar.more > 20 && Math.abs(bar.gap) <= 1 && bar.covers === true, 'scrolled half way, its bar of buttons reaches the lower edge: nothing shows under it', bar);
    await shot(P, 'window-half-way-phone-zh');
    await closeDialog(P);
    ok(await P.realClick('#drawer-foryou') === true && await openNotices(P) === true && await P.waitFor(`!!${ITEM(T.notice)}`, 8000) === true && await seen(P, ITEM(T.notice)), 'the notice stands in For you', await P.evalJs(`[...document.querySelectorAll('.ut-item')].map((r) => r.textContent.slice(0, 160))`));
    await shot(P, 'card-phone-zh');
    ok(P.errors.length === 0, 'no page exception', P.errors.slice(0, 2));
  }

  console.log('— ④ an older agent, and the press beside it —');
  for (const [lang, size, T] of [['en', { width: 1280, height: 860 }, { old: 'VibeSpace’s agent there stays at an older version: this machine’s Hub automation holds its update back.', no: 'In use — try again once the machine is free', yes: 'Its update is on the way.' }], ['zh', { width: 390, height: 844, mobile: true }, { old: zhSays('VibeSpace’s agent there stays at an older version: this machine’s Hub automation holds its update back.'), no: null, yes: '正在更新。' }]]) {
    const P = await W.openPage({ lang, ...size }), at = size.mobile ? 'phone' : 'desk', now = `(${rowOf(id)}?.querySelector('.agent-update-now') || null)`, press = `(${now}?.querySelector('button') || null)`, said = () => P.evalJs(`${now}?.querySelector('[role="status"]')?.textContent ?? null`);
    await P.evalJs(`(() => { const f = window.fetch.bind(window); window.__presses = []; const J = (j, status) => new Response(JSON.stringify(j), { status, headers: { 'Content-Type': 'application/json' } });
      window.fetch = async (u, o) => { const s = String((u && u.url) || u); if (s.endsWith('/agent-update')) { window.__presses.push([s, (o && o.method) || '']); return window.__presses.length === 1 ? J({ ok: false, code: 'in-use' }, 409) : J({ ok: true, code: 'started' }, 202); }
        const r = await f(u, o); if (!s.endsWith('/api/hosts') || (o && o.method && o.method !== 'GET')) return r; const j = await r.json(); for (const h of j.hosts || []) if (h.id === ${J(id)}) h.hubHeld = ['agent-old']; return J(j, r.status); }; return true; })()`);
    ok(await openRemote(P) === true && await drawAgain(P) === true && await P.waitFor(`(${heldLine(id)}?.textContent || '').includes(${J(T.old)}) && !!${press}`, 20000) === true && await seen(P, press), `${at}, ${lang}: the row says that the agent there stays older, with the press beside it`, await P.evalJs(`${rowOf(id)}?.textContent || null`));
    await shot(P, `row-older-${at}-${lang}`);
    ok(await P.realClick(press) === true && await P.waitFor(`!!${now}?.querySelector('[role="status"]')?.textContent`, 8000) === true, 'pressed once');
    const first = await said(), free = await P.evalJs(`${press}.disabled === false`); ok(typeof first === 'string' && first.length > 4 && (T.no === null || first === T.no) && first !== T.yes && free === true, 'the refusal is said beside it, and it can be pressed again', { first, free });
    await P.evalJs(`${now}.dataset.was = '1'; true`); await drawAgain(P); ok(await P.waitFor(`!!${now} && !${now}.dataset.was`, 8000) === true && await said() === first, 'drawn again, the row still says it', await said());
    ok(await P.realClick(press) === true && await P.waitFor(`${now}?.querySelector('[role="status"]')?.textContent === ${J(T.yes)}`, 8000) === true, 'pressed again, its update is on the way', await said());
    ok(await P.realClick(press) === true && await P.waitFor(`!!${now}?.querySelector('[role="status"].press-says-again')`, 8000) === true && await said() === T.yes && await P.evalJs(`${press}.disabled === false`) === true, 'pressed while it is under way, the button is no grey one and says that again; nothing more is asked', await said());
    const went = await P.evalJs('window.__presses'); ok(Array.isArray(went) && went.length === 2 && went.every(([u, m]) => u === `/api/hosts/${id}/agent-update` && m === 'POST'), 'two presses, two requests for that machine', went);
    await shot(P, `row-older-pressed-${at}-${lang}`);
    ok(P.errors.length === 0, 'no page exception', P.errors.slice(0, 2));
  }

  console.log('— ⑤ a conversation whose agent is held back —');
  {
    const said = (/log\('(no device agent runs there now, [^']*(?:\\'[^']*)*)'\)/.exec(fs.readFileSync(path.join(REPO, 'src/agentd/attach-cli.js'), 'utf8')) || [])[1], stub = path.join(W.stubDir, 'claude'), was = fs.readFileSync(stub, 'utf8'), HEAD = 'let n = 0, buf = \'\';';
    ok(typeof said === 'string' && was.split(HEAD).length === 2, 'the line a way in says where no agent runs, and the stand-in\'s place for it');
    fs.writeFileSync(stub, was.replace(HEAD, `if (process.cwd().endsWith('-far')) { const say = () => out(${J({ type: '_remote_state', state: 'reconnecting', attempts: 3, lastError: '[agentd-attach] ' + String(said).replace(/\\'/g, "'") })}); setTimeout(say, 300); }\n${HEAD}`));
    const cwd = path.join(W.home, 'talk-far'), s = await W.createStubSession(cwd, { name: 'Far talk' }); ok(typeof s.sid === 'string', 'a conversation', s.sid);
    const SAYS = { en: { chip: 'not reached · Hub automation', whole: 'A message you send in this conversation starts it.' }, zh: { chip: zhSays('not reached · Hub automation'), whole: '在这个对话里发一条消息' } };
    for (const [lang, at, size] of [['en', 'desk', { width: 1280, height: 860 }], ['zh', 'phone', { width: 390, height: 844, mobile: true }]]) {
      const T = SAYS[lang], P = await W.openPage({ lang, ...size }), VIEW = `([...app.sessions.values()].find((v) => v && v._messageList && v.sessionId === ${J(s.sid)}) || null)`, CARD = `([...document.querySelectorAll('.session-item-card')].find((c) => c._webuiId === ${J(s.sid)} && c.offsetParent) || null)`, CHIP = `(${VIEW}?._container.closest('.window, .chat-window, body').querySelector('.chat-status-agent-held') || null)`;
      if (at === 'desk') {
        await P.evalJs(`(() => { const b = app.sidebar; b.toggle?.(true); if (b._railEl) b._railGo('folders'); return true; })()`);
        ok(await P.waitFor(`(${CARD}?.querySelector('.sess-remote-chip')?.textContent || '').includes(${J(T.chip)})`, 20000) === true && await seen(P, `${CARD}.querySelector('.sess-remote-chip')`), 'its card says that it is not reached, and by what', await P.evalJs(`${CARD}?.textContent || null`));
        await shot(P, `talk-card-${at}-${lang}`);
      }
      await P.evalJs(`app.attachSession(${J(s.sid)}, 'Far talk', ${J(cwd)}, { mode: 'chat', backend: 'claude' }); true`);
      ok(await P.waitFor(`(${CHIP}?.textContent || '').includes(${J(T.chip)})`, 20000) === true && await seen(P, CHIP), `${at}, ${lang}: the conversation's chip says it`, await P.evalJs(`${VIEW}?._container.querySelector('.chat-status-remote')?.textContent || null`));
      ok(await P.realClick(CHIP) === true && await P.waitFor(`[...document.querySelectorAll('#global-toasts .global-toast-body')].some((b) => b.checkVisibility() && b.textContent.includes(${J(T.whole)}))`, 5000) === true, 'a press on it says the whole of it, with what starts the agent', await P.evalJs(`${CHIP}?.title || null`));
      const whole = await P.evalJs(`(() => { const c = ${CHIP}, w = c && c.querySelector('.chat-status-words'), r = c && c.getBoundingClientRect(), q = w && w.getBoundingClientRect(); return w ? { text: w.textContent, cut: Math.max(c.scrollWidth - c.clientWidth, w.scrollWidth - w.clientWidth), inside: q.left >= r.left - 1 && q.right <= r.right + 1 && r.left >= 0 && r.right <= innerWidth } : null; })()`);
      ok(!!whole && whole.text === T.chip && whole.cut <= 1 && whole.inside === true, 'its words stand there whole, nothing of them cut', whole);
      await shot(P, `talk-chip-${at}-${lang}`);
      if (at === 'phone') {   // its word grows old: the chip goes by itself then, and at «connected» at once
        const hears = (rs) => P.evalJs(`(() => { ${VIEW}._hearLink(${J(rs)}); return !!${CHIP}; })()`), was = await hears({ state: 'agent-held', left: 700 }), went = await P.waitFor(`!${CHIP}`, 5000), again = await hears({ state: 'agent-held', left: 60000 }), up = await hears({ state: 'connected' });
        ok(was === true && went === true && again === true && up === false, 'an old word takes its chip along by itself, «connected» at once', { was, went, again, up });
      }
      const takes = await P.evalJs(`(() => { const x = ${VIEW}._container.querySelector('textarea.chat-input'); return !!x && !x.disabled && !x.readOnly; })()`); ok(takes === true, 'and the box takes a message', takes);
      ok(P.errors.length === 0, 'no page exception', P.errors.slice(0, 2));
    }
  }

  console.log('— ⑥ two rows of one account, not joined there —');
  {
    const ids = []; for (const n of ['one', 'two']) { const r = await W.api('POST', '/api/accounts', { name: `Plan ${n}`, key: ['sk-ant', 'api03', 'made', 'up', n].join('-') }); ids.push(r.j.account && r.j.account.id); }
    ok(ids.every((x) => typeof x === 'string'), 'two accounts', ids);
    for (const [lang, at, size] of [['en', 'desk', { width: 1280, height: 860 }], ['zh', 'phone', { width: 390, height: 844, mobile: true }]]) {
      const P = await W.openPage({ lang, ...size }), line = (i) => `([...document.querySelectorAll('.acct-key-row[data-id=${J(ids[i])}] .acct-flag[data-f="alert"]')].find((e) => e.checkVisibility() && e.closest('.acct-key-row').querySelector('.acct-words .acct-same-held')) || null)`, words = (i) => (lang === 'en' ? `The same account as Plan ${i ? 'one' : 'two'}, in two rows: gbox’s Hub automation did not let VibeSpace join them` : zhSays('The same account as {names}, in two rows: {host}’s Hub automation did not let VibeSpace join them', { names: `Plan ${i ? 'one' : 'two'}`, host: 'gbox' }));
      await P.evalJs(`(() => { const f = window.fetch.bind(window); window.fetch = async (u, o) => { const s = String((u && u.url) || u); if (!s.includes('/api/hosts/${id}/accounts-status')) return f(u, o); return new Response(JSON.stringify({ hostSubs: ${J(ids)}, verdicts: Object.fromEntries(${J(ids)}.map((i) => [i, { usable: true, how: 'key' }])), foldHeld: [${J(ids)}] }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; app._showAgentsFor(${J(id)}); return true; })()`);
      ok(await P.waitFor(`!!${line(0)} && !!${line(1)}`, 20000) === true, `${at}, ${lang}: both rows wear a sign`, await P.evalJs(`[...document.querySelectorAll('.acct-key-row')].map((r) => r.textContent.replace(/\\s+/g, ' ').slice(0, 160))`));
      for (const i of [0, 1]) {   // (row B-6631: a sign on the row, its words in the tooltip and, by a press, beside it, whole)
        const tip = await P.evalJs(`${line(i)}?.title || null`), pressed = await seen(P, line(i)) && await P.realClick(line(i)), MENU = `([...document.querySelectorAll('.context-menu')].at(-1) || null)`; await P.waitFor(`!!${MENU}`, 5000);
        const said = await P.evalJs(`(() => { const m = ${MENU}, c = m && m.querySelector('.context-menu-caption'); if (!c) return null; const q = c.getBoundingClientRect(); return { text: c.textContent.trim(), cut: c.scrollWidth - c.clientWidth, inside: q.left >= 0 && q.right <= innerWidth }; })()`); await P.evalJs(`document.querySelectorAll('.context-menu').forEach((x) => x.remove()); true`);
        ok(tip === words(i) && pressed === true && !!said && said.text === words(i) && said.cut <= 1 && said.inside === true, '…each names the other and the machine whose list held it, whole', { tip, pressed, said });
      }
      await shot(P, `accounts-two-rows-${at}-${lang}`);
      ok(P.errors.length === 0, 'no page exception', P.errors.slice(0, 2));
    }
  }

  console.log('— ⑦ Always, saved —');
  {
    const P = await W.openPage({ width: 1280, height: 860, lang: 'zh' });
    await openRemote(P); await P.waitFor(`!!${door(id)}`, 15000);
    ok(await P.realClick(door(id)) === true && await P.waitFor(`!!document.querySelector(${J(HUB)})`, 8000) === true && await pick(P, 'everyone') === true, 'the window, at Always');
    ok(await P.realClick('#exit-access-dialog .exit-access-save') === true && await P.waitFor(`!document.querySelector('#exit-access-dialog')`, 8000) === true, 'saved');
    ok(await P.waitFor(`!!${rowOf(id)} && !(${heldLine(id)}?.textContent || '').includes(${J(WORDS.zh.held)})`, 15000) === true && (await notices()).length === 0 && !(await row()).hubHeld, 'the row\'s line and the notice are gone', { row: await P.evalJs(`${rowOf(id)}?.textContent || null`), notices: (await notices()).length });
    await W.api('GET', `/api/hosts/${id}/sessions?fresh=1`);
    ok(laid().length >= 1, 'and the hub\'s next look at the machine lays the agent there, as ever', calls().slice(-3).map((l) => l.slice(0, 120)));
    await shot(P, 'row-always-desk-zh');
  }
} catch (e) { ok(false, 'threw', String((e && e.stack) || e).slice(0, 600)); }
report();
