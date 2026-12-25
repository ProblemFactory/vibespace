#!/usr/bin/env node
// test-one-card-vault-chrome — THE ONE-CARD PAGE's VAULT CARD IN A REAL BROWSER (heavy, chrome — row B-3dc8 U3, 主开发 r6489 6: «the heavy
// leg presses over the real routes and counts the requests»). A worktree hub (scripts/hub-boot.mjs) with a sign-in password and TWO paste
// requests seeded in its For-you store (each built by the real src/vault-paste.js cardOf, so the paste door indexes them at its start);
// a fresh headless Chrome through the door (cdp-page-target startChrome):
//   ① THE CARD in a real page: every detail line (the 8-hour grant sentence among them), the box's marks as a REAL browser reads them
//     (the ATTRIBUTES the page sets, as the app's one list does — r6520 5: autocomplete, autocapitalize, autocorrect, the three ignore
//     marks, the form type; the app's enter hint)
//   ② THE VAULT LOCKED AT THE START (set up before the hub starts — a lock ACT would withdraw the requests), KNOWN when the card opens
//     (r6531 D): the vault's own form from the start (the hidden read-only account field, current-password) as a real page has it; a
//     wrong second word said by name above the buttons, in view (E); then ONE press unlocks and saves — the requests counted
//   ③ A SAVE over the real routes, the vault unlocked: exactly the page, the item read, the answer and the fresh read — the value typed by
//     real Input events, in no address; then the first card opened again from its link: CLOSED, it says the end its record met (Saved)
//     with its own lines, never «paste it below» (主开发 r6520, THE MUST)
//   ④ EVERY AGENT CREDENTIAL REFUSED at the card's read and at its press, on the real routes
//   ⑤ 主开发 r7913 — a user name is never masked: a request for a USER NAME draws its box SHOWN (its note said), every other kind's
//     hidden as before; RED: the page as it was (card-was.html, its own script hash); its pictures (shots): a user name and a password side
//     by side, zh at a phone's width and en at a desktop's (r7923)
// Run: node scripts/test-one-card-vault-chrome.mjs   (SKIPs without chrome)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, realClicker, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): the starts' own temp folder
// B-1279 second slice (主开发 r10926, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-one-card-vault-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('one-card-vault-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home');
for (const d of [HOME, PROFILE, chromeHome]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIGN_IN = 'one-card-vault-sign-in-4';
const VPW = ['vault-', 'second-', String(process.pid)].join('');   // made up, built at runtime
const VALUE = ['tok', '-', String(Date.now() % 100003)].join('');
const P = require(path.join(repo, 'src/vault-paste.js'));
const item = (id, rid, label, kind = 'password') => { const c = P.cardOf({ who: 'Builder', words: kind === 'user-name' ? 'the deploy user name' : 'the deploy token', purpose: 'ship the release', target: { kind: 'entry', entryKind: kind, label, hosts: ['api.example.com'] }, grant: { hosts: ['api.example.com'] } });
  return { id, sessionKey: 'claude:vault-asker', origin: 'vault', kind: 'action', urgency: 'high', by: 'agent', sessionName: 'Builder', text: c.text, detail: c.detail, i18n: c.i18n, status: 'open', createdAt: Date.now(),
    action: { type: 'secret-request', requestId: rid, into: P.intoOf({ kind: 'entry', entryKind: kind, label }), kind, conv: 'vault-asker', scope: 'vault-asker', grant: true } }; };
const ID1 = 'ut-0d0d0d0d01', RID1 = 'sr-0a0b0c0d0e01', ID2 = 'ut-0d0d0d0d02', RID2 = 'sr-0a0b0c0d0e02';
const ID3 = 'ut-0d0d0d0d03', RID3 = 'sr-0a0b0c0d0e03', ID4 = 'ut-0d0d0d0d04', RID4 = 'sr-0a0b0c0d0e04';   // ⑤ (r7913): a user name asked, and a password beside it

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
{ // ⑤'s RED (主开发 r7913): the page AS IT WAS — a user name's box hidden like every other — with its own script hash, so it runs
  const pg = fs.readFileSync(path.join(wt, 'public', 'card.html'), 'utf8');
  const from = "if (unAsk()) { vbox.type = 'text'; vbox.placeholder = w('va_userName'); } else { vbox.type = 'password'; vbox.placeholder = w('va_value'); }";
  if (pg.split(from).length !== 2) throw new Error('ANCHOR GONE: the was-page control in public/card.html (move it with the product line)');
  let was = pg.replace(from, "vbox.type = 'password'; vbox.placeholder = w('va_value');");
  const sc = (was.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || '';
  was = was.replace(/script-src 'sha256-[A-Za-z0-9+/=]+'/, `script-src 'sha256-${crypto.createHash('sha256').update(sc, 'utf8').digest('base64')}'`);
  fs.writeFileSync(path.join(wt, 'public', 'card-was.html'), was);
}
fs.writeFileSync(path.join(wt, 'data', 'user-todos.json'), JSON.stringify({ items: [item(ID1, RID1, 'deploy token'), item(ID2, RID2, 'build token'), item(ID3, RID3, 'deploy login name', 'user-name'), item(ID4, RID4, 'release token')] }));
{ const v = require(path.join(wt, 'src/server/vault-engine.js')).create({ dataDir: path.join(wt, 'data'), log: { log() { }, warn() { } }, idleTimer: false, register: false }); await v.setup(VPW); }   // set up BEFORE the start: the hub comes up LOCKED (no auto-unlock), the requests open — a lock act would withdraw them
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: SIGN_IN } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--window-size=420,860', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-one-card-vault-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });
if (!target) { ok(false, 'boot: a chrome page target'); report(); }

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map(), reqs = [];
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Network.requestWillBeSent') { const u = new URL(m.params.request.url, 'http://x'); reqs.push({ method: m.params.request.method, path: u.protocol.startsWith('http') ? u.pathname : u.protocol, full: m.params.request.url, body: m.params.request.postData || '' }); }
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const realClick = realClicker({ evalJs, cdp });
const press = (label) => realClick(`([...document.querySelectorAll('button')].find((b) => b.textContent === ${JSON.stringify(label)}) || null)`);
const typeInto = async (sel, text) => { await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.focus(); return !!e; })()`); await cdp('Input.insertText', { text }); };
const armedNow = () => until(`!document.getElementById('c').classList.contains('arming')`, { timeout: 5000 });
const bodyText = () => evalJs('document.body.innerText');
const post = (p, body, auth = null) => evalJs(`fetch(${JSON.stringify(p)}, { method: 'POST', headers: { 'Content-Type': 'application/json'${auth ? `, Authorization: ${JSON.stringify(auth)}` : ''} }, body: ${JSON.stringify(JSON.stringify(body))} }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }))`);
const URL_ = hub.url();

try {
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  ok(await hub.ready() === true, 'the hub is up (a sign-in password; two paste requests in For you)');
  await cdp('Page.navigate', { url: `${URL_}/card.html#foryou/${ID1}` });
  await until(`location.pathname === '/login' && !!document.getElementById('pw')`, { timeout: 15000 });
  await evalJs(`(() => { document.getElementById('pw').value = ${JSON.stringify(SIGN_IN)}; document.getElementById('f').requestSubmit(); return true; })()`);
  ok(await until(`location.pathname === '/card.html' && !!document.querySelector('h1')`, { timeout: 15000 }) === true, 'signed in, back on the paste card');
  console.log('① the card in a real page');
  const loadAt = reqs.map((r) => r.path).lastIndexOf('/card.html');
  await until(`!!document.querySelector('input.secret')`, { timeout: 15000 });
  const drawn = await evalJs(`(() => { const i = document.querySelector('input.secret'); const a = (k) => i.getAttribute(k); return { text: document.body.innerText, type: i.type, attrs: { autocomplete: a('autocomplete'), autocapitalize: a('autocapitalize'), autocorrect: a('autocorrect'), lp: a('data-lpignore'), op: a('data-1p-ignore'), bw: a('data-bwignore'), form: a('data-form-type'), hint: a('enterkeyhint') }, act: (() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === 'Unlock and save to vault'); const r = b ? b.getBoundingClientRect() : null; return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, tall: document.documentElement.scrollHeight } : null; })(), spell: i.spellcheck, buttons: [...document.querySelectorAll('button')].map((b) => b.textContent) }; })()`);
  ok(/asks you for a secret: the deploy token/.test(drawn.text) && /8 hours/.test(drawn.text) && drawn.text.includes('What to store') && drawn.text.includes('Wrong name or kind? Refuse') && JSON.stringify(drawn.buttons) === JSON.stringify(['Unlock and save to vault', 'Refuse']) && drawn.text.includes('Paste it below, type the second password and press Unlock and save to vault') && !drawn.text.includes('Paste it below and press Save to vault'),
    'the paste card drawn: its title, every detail line (the 8-hour grant sentence; the instruction naming the button the LOCKED card has, r6578 1), the app\'s label and note; the vault locked at the start — known at the read: Unlock and save to vault / Refuse (r6531 D)', drawn.text.slice(0, 400));
  ok(!!drawn.act && drawn.act.top >= 0 && drawn.act.bottom <= drawn.act.vh, `r6578 (2): the ONE action in view as the card opens — the action row sticks to the screen's lower edge (the card ${drawn.act && drawn.act.tall} px tall on a ${drawn.act && drawn.act.vh} px screen)`, drawn.act);
  ok(drawn.type === 'password' && drawn.spell === false && JSON.stringify(drawn.attrs) === JSON.stringify({ autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', lp: 'true', op: 'true', bw: 'true', form: 'other', hint: 'done' }),
    'A REAL BROWSER reads the box\'s marks as the ATTRIBUTES the page set (r6520 5): autocomplete, autocapitalize and autocorrect off; the three ignore marks; data-form-type other; the app\'s enter hint', drawn.attrs);

  console.log('② the vault locked at the start, known when the card opens: ONE press unlocks and saves (r6531 D, E)');
  const form = await evalJs(`(() => { const f = document.querySelector('form.vault-secret-form'); if (!f) return null; const [who, pw] = f.querySelectorAll('input'); return { who: { type: who.type, name: who.name, ac: who.getAttribute('autocomplete'), cls: who.className, ah: who.getAttribute('aria-hidden'), value: who.value, hidden: who.hidden, ro: who.readOnly, tab: who.tabIndex, shown: who.offsetParent !== null }, pw: { type: pw.type, ac: pw.getAttribute('autocomplete') } }; })()`);
  ok(!!form && form.who.type === 'text' && form.who.name === 'username' && form.who.ac === 'username' && form.who.value === 'VibeSpace vault' && form.who.hidden && form.who.ro && form.who.tab === -1 && !form.who.shown && form.who.cls === 'vault-secret-account' && form.who.ah === 'true' && form.pw.type === 'password' && form.pw.ac === 'current-password',
    'the vault LOCKED when the card opens: the vault\'s own form from the start, as a real page has it — the hidden read-only account field not shown (the app\'s class, aria-hidden an attribute), current-password', form);
  const WRONG = ['wr', 'ong-', 'w0rd-', String(process.pid)].join('');   // made up
  await armedNow();
  await typeInto('input.secret', VALUE);
  await typeInto('form.vault-secret-form input[type=password]', WRONG);
  ok(await press('Unlock and save to vault') === true, 'a person\'s press on Unlock and save to vault (a wrong second word)', realClick.lastMiss);
  const said = await until(`(() => { const a = document.querySelector('p.answer'); if (!a || !a.textContent.includes('That is not the second password')) return null; const r = a.getBoundingClientRect(), b = document.querySelector('.row button').getBoundingClientRect(); return { inView: r.top >= 0 && r.bottom <= innerHeight, above: r.bottom <= b.top + 1, color: getComputedStyle(a).color, size: getComputedStyle(a).fontSize, hint: getComputedStyle(document.querySelector('p.note')).fontSize, kept: document.querySelector('input.secret').value === ${JSON.stringify(VALUE)}, pw: document.querySelector('form.vault-secret-form input[type=password]').value }; })()`, { timeout: 15000 });
  ok(!!said && said.inView && said.above && said.color === 'rgb(248, 113, 113)' && said.size !== said.hint && said.kept && said.pw === '',
    'r6531 E: the answer to the press — «That is not the second password», by name — stands directly above the buttons, IN VIEW after the press, in the card\'s type (not the hint\'s), in the error colour; the value still in its field, the word\'s field emptied', said);
  await armedNow();
  await typeInto('form.vault-secret-form input[type=password]', VPW);
  ok(await press('Unlock and save to vault') === true, 'the right second word: ONE press', realClick.lastMiss);
  const saved1 = await until(`document.body.innerText.includes('Saved to the vault — the agent is told it is there, never the value') && !document.querySelector('input.secret')`, { timeout: 15000 });
  const seen1 = reqs.slice(loadAt).filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`);
  const want1 = ['GET /card.html', `GET /api/user-todos/${ID1}`, 'POST /api/vault/unlock', 'POST /api/vault/unlock', `POST /api/vault/secret-requests/${RID1}/answer`, `GET /api/user-todos/${ID1}`];
  ok(saved1 === true && JSON.stringify(seen1) === JSON.stringify(want1) && !/press Save to vault again/.test(await bodyText()), `ONE press unlocked, then saved — «press Save again» said nowhere; the requests from the card's load: the page, the read, the refused unlock, the unlock, the answer, the fresh read (${seen1.length})`, seen1);
  ok(reqs.every((r) => !r.full.includes(VALUE) && !r.full.includes(VPW)) && reqs.filter((r) => r.body.includes(VALUE)).length === 1 && reqs.filter((r) => r.body.includes(VPW)).length === 1, 'the value rode its one answer\'s body — nothing of it before the unlock worked — and the second password the unlock\'s alone; in no address');

  console.log('③ the vault unlocked: a save over the real routes, the requests counted');
  await cdp('Page.navigate', { url: 'about:blank' }); await sleep(100);   // a hash-only change would not load the page again
  await cdp('Page.navigate', { url: `${URL_}/card.html#foryou/${ID2}` });
  await until(`!!document.querySelector('input.secret')`, { timeout: 15000 });
  const loadAt2 = reqs.map((r) => r.path).lastIndexOf('/card.html');
  await armedNow();
  await typeInto('input.secret', VALUE);
  ok(await press('Save to vault') === true, 'a person\'s press on Save to vault', realClick.lastMiss);
  const saved2 = await until(`document.body.innerText.includes('Saved to the vault — the agent is told it is there, never the value') && !document.querySelector('input.secret')`, { timeout: 15000 });
  const seen2 = reqs.slice(loadAt2).filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`);
  const want2 = ['GET /card.html', `GET /api/user-todos/${ID2}`, `POST /api/vault/secret-requests/${RID2}/answer`, `GET /api/user-todos/${ID2}`];
  ok(saved2 === true && JSON.stringify(seen2) === JSON.stringify(want2), `saved; from the card's load exactly the page, the read, the answer and the fresh read (${seen2.length})`, seen2);
  // 主开发 r6520 THE MUST: a card opened from its link after it closed says the END its record met — the first card, saved in ②
  await cdp('Page.navigate', { url: 'about:blank' }); await sleep(100);
  await cdp('Page.navigate', { url: `${URL_}/card.html#foryou/${ID1}` });
  const closed1 = await until(`document.body.innerText.includes('Saved to the vault — the agent is told it is there, never the value') && !!document.querySelector('a.door')`, { timeout: 15000 });
  const t1 = await bodyText();
  ok(closed1 === true && /What: the deploy token/.test(t1) && !/Paste it below/.test(t1) && !/8 hours/.test(t1) && !/If you paste it/.test(t1) && !/This kind of item is answered in VibeSpace/.test(t1) && !(await evalJs(`!!document.querySelector('input.secret') || document.querySelectorAll('button').length > 0`)),
    'THE MUST (r6520): the first card opened again from its link, CLOSED as stored — it says Saved (its record\'s end), its own lines without «paste it below», no word of a permission (the conversation that asked runs nowhere, and the save gave it to nobody: row B-0b2c; what a given one says is test-one-card-vault), no box, no answer, the door', t1.slice(0, 500));

  console.log('④ every agent credential refused at the read and the press');
  const creds = [['vs', 'st_'], ['jb', 't_'], ['vs', 'ak_']].map(([a, b]) => 'Bearer ' + a + b + 'q'.repeat(28));
  const reads = []; for (const c of creds) reads.push(await evalJs(`fetch('/api/user-todos/${ID2}', { headers: { Authorization: ${JSON.stringify(c)} } }).then((r) => r.status)`));
  const presses = []; for (const c of creds) presses.push(await post(`/api/vault/secret-requests/${RID2}/answer`, { answer: 'deny' }, c));
  ok(reads.every((s) => s === 403 || s === 401) && presses.every((r) => r.status >= 400 && r.body.ok !== true && (r.body.code === 'human_only' || r.status === 401)), 'a conversation\'s, a job\'s and an automation key\'s credential: refused at the card\'s read and at its press', { reads, presses: presses.map((r) => [r.status, r.body.code]) });

  console.log('⑤ 主开发 r7913 — a user name is never masked: its box SHOWN on this page, every other kind\'s hidden as before');
  const boxOf = async (page, id) => { await cdp('Page.navigate', { url: 'about:blank' }); await sleep(100); await cdp('Page.navigate', { url: `${URL_}/${page}#foryou/${id}` });
    return until(`(() => { const b = document.querySelector('input.secret:not(.pw)'); if (!b) return null; const n = [...document.querySelectorAll('p.note')].map((p) => p.textContent); const at = (k) => b.getAttribute(k); return { type: b.type, placeholder: b.placeholder, note: n.includes('A user name — it is shown, not hidden'), notes: n.length, keep: [at('autocomplete'), at('autocapitalize'), at('autocorrect'), at('data-lpignore'), at('data-1p-ignore'), at('data-bwignore'), at('data-form-type'), at('enterkeyhint')].join('|') }; })()`, { timeout: 15000 }); };
  const un = await boxOf('card.html', ID3), pw = await boxOf('card.html', ID4), was = await boxOf('card-was.html', ID3);
  ok(!!un && un.type === 'text' && un.placeholder === 'Type the user name here' && un.note === true && !!pw && pw.type === 'password' && pw.note === false,
    '⑤ a request for a USER NAME draws its box SHOWN («Type the user name here», its note «A user name — it is shown, not hidden»); a password\'s box stays hidden text, with no such note', { un, pw });
  ok(!!un && !!pw && un.keep === pw.keep && /^off\|off\|off\|true\|true\|true\|other\|done$/.test(un.keep), '⑤ the SHOWN box asks the browser what the hidden one asks — nothing kept or suggested (autocomplete, autocapitalize, autocorrect off; the three password managers\' ignore marks; the form type «other»; the enter hint)', { un: un && un.keep, pw: pw && pw.keep });
  ok(!!was && was.type === 'password', 'RED (the page as it was — card-was.html, its own script hash): the user name\'s box is hidden text — the leg above reads the field\'s type', was);
  if (process.env.VS_UI_SHOTS_DIR) {   // r7913 / r7923: its pictures — a user name asked and a password beside it, in zh at a phone's width and in en at a desktop's
    const PICS = path.join(process.env.VS_UI_SHOTS_DIR, 'test-one-card-vault-chrome'); fs.mkdirSync(PICS, { recursive: true });
    const VIEWS = [['zh', 'phone', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }], ['en', 'desktop', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }]];
    for (const [lang, where, metrics] of VIEWS) {
      await cdp('Emulation.setDeviceMetricsOverride', metrics);
      await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`);
      for (const [kind, id, want] of [['user-name', ID3, 'text'], ['password', ID4, 'password']]) {
        const b = await boxOf('card.html', id);
        await sleep(300);
        let shot = false; try { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PICS, `one-card-${kind}-${lang}-${where}.png`), Buffer.from(r.data, 'base64')); shot = true; } catch { shot = false; }
        ok(!!b && b.type === want && shot, `⑤ picture — the one-card page, ${kind === 'user-name' ? 'a user name asked: its box shown' : 'a password asked beside it: its box hidden'} (${lang}, a ${where}'s width)`, b);
      }
    }
    await cdp('Emulation.clearDeviceMetricsOverride');
    await evalJs(`localStorage.removeItem('vibespace.lang'); true`);
  }
} catch (e) {
  ok(false, 'the run threw', String((e && e.stack) || e));
}
report();
