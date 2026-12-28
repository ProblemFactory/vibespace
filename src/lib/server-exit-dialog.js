// «This server's exit» (row B-1c15; the owner 2026-12-28 «D», 主开发 r18630): the time zone and the country that browsers without a proxy show. VibeSpace finds them once by itself (src/server/server-exit.js); here a person
// checks again, types them, takes them from this computer, clears them, or hands them back to VibeSpace. NOTHING IS KEPT until Keep is pressed, and what a person keeps or clears is never overwritten by itself.
import { t, deviceLocale } from './i18n.js';
import { fetchJson, showToast, createModalShell, pressSays } from './utils.js';
import { needDoorButton, settingsDoor } from './need-line.js';
import { btn, el, noteLine, noteText } from './channel-chrome.js';
import { serverExitLine, serverExitSay, serviceName, keepOf, offersOwnAsk } from './server-exit-words.js';

const URL0 = '/api/browser/server-exit';
const post = (url, body) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
export const readServerExit = () => fetchJson(URL0);

/** `onDone()`: something was kept, cleared or handed back (every open page hears it as well: `browser-server-exit`). */
export function openServerExitDialog(app, { onDone = null } = {}) {
  let first = { timezone: '', country: '' }, busy = false, read = null, how = 'typed', view = null, asks = 0;
  const onMsg = (m) => { if (m && m.type === 'browser-server-exit') look(); };   // (kept, cleared or found meanwhile, on another page or by itself: the line follows, and both fields while nothing is typed in them)
  const now = () => ({ timezone: zoneIn.value.trim(), country: countryIn.value.trim() });
  const dirty = () => { const n = now(); return n.timezone !== first.timezone || n.country !== first.country; };
  // one subject: this server's exit, one row for the whole server
  const shell = createModalShell({ id: 'server-exit-dialog', opener: 'person', title: t('This server\'s exit'), dialogClass: 'bwho-dialog bexit-dialog sexit-dialog', unsaved: { isDirty: () => dirty(), save: () => doKeep() }, onClose: () => app?.ws?.offGlobal?.(onMsg), kind: 'form' });
  if (shell.raised) return shell;
  const body = shell.body;
  body.appendChild(el('div', 'bnew-hint', t('An agent\'s browser without a proxy shows sites this time zone, and the language of this country. A conversation\'s browser takes it at its next start, its language when the conversation starts again.')));
  const line = el('div', 'bnew-hint sexit-now', ''); body.appendChild(line);
  const mk = (cls, head, ph) => { const row = el('label', 'bnew-field'), i = document.createElement('input'); row.appendChild(el('span', 'bnew-field-head', head)); i.type = 'text'; i.className = cls; i.placeholder = ph; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', head); i.addEventListener('input', () => { if (how !== 'page' || i === zoneIn) how = 'typed'; }); row.appendChild(i);   /* (a country given to this computer's zone leaves it this computer's) */ body.appendChild(row); return i; };
  const zoneIn = mk('sexit-tz', t('Time zone'), 'Asia/Tokyo'), countryIn = mk('sexit-country', t('Country (two letters)'), 'JP');
  const refusal = noteLine('bwho-refusal bnew-refusal', '', { warn: true }); refusal.style.display = 'none';
  const said = el('div', 'bnew-hint sexit-said', ''); said.style.display = 'none';
  const who = settingsDoor(app, 'browser.serverExitService', { label: t('Choose who is asked…'), kind: 'secondary' }), whoDoor = who ? needDoorButton(who) : null;   // beside a refusal of the service's
  const notes = el('div', 'bwho-notes'); notes.append(refusal, ...(whoDoor ? [whoDoor] : []), said);
  const warn = (text, code = '') => { noteText(refusal, text || ''); refusal.style.display = text ? '' : 'none'; if (whoDoor) whoDoor.style.display = text && /^exit_(url|check|proxy|answer)_/.test(code) ? '' : 'none'; if (text) tell(''); };
  const tell = (text) => { said.textContent = text || ''; said.style.display = text ? '' : 'none'; if (text) warn(''); };
  const words = (r) => serverExitSay(r && r.code, t, { kind: r && r.kind, status: r && r.status, detail: r && r.detail });
  const fill = (v) => { zoneIn.value = v.timezone || ''; countryIn.value = v.country || ''; };
  const footer = el('div', 'dialog-footer bwho-footer');
  const clear = btn(t('Clear'), () => done({ clear: true }, t('Cleared: browsers show this server\'s own clock')), 'sexit-clear');
  const again = btn(t('Let VibeSpace find it'), () => done({ auto: true }, t('VibeSpace asks once, after the next browser without a proxy has started')), 'sexit-auto');
  const same = btn(t('Same as this computer'), () => { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { z = ''; } read = null; zoneIn.value = z; countryIn.value = ''; how = 'page'; tell(t('This computer\'s time zone. Give its country too if browsers should take its language, then press Keep.')); countryIn.focus(); }, 'sexit-page');
  const check = btn(t('Check'), () => doCheck(), 'sexit-check');
  const keep = btn(t('Keep'), () => doKeep(), 'mounts-btn-primary sexit-keep');
  footer.append(btn(t('Cancel'), () => shell.close(), 'bnew-cancel'), clear, again, same, check, keep);
  shell.dialog.append(notes, footer); warn('');
  const says = [clear, again, same, check, keep].map((b) => pressSays(b, () => (busy ? t('One moment: an answer is on its way.') : '')));

  function draw(v) {
    view = v && v.ok ? v.exit : null; line.textContent = serverExitLine(view, t, { lang: deviceLocale() }).text;
    const k = view && view.kept, value = k && !k.none ? k : {};
    const typed = dirty(); first = { timezone: value.timezone || '', country: value.country || '' }; if (!typed) { fill(first); how = 'typed'; }
    clear.style.display = k && k.none ? 'none' : ''; again.style.display = offersOwnAsk(view) ? '' : 'none';
    check.title = view && view.service ? t('One request to {service} now. Nothing is kept until you press Keep.', { service: serviceName(view.service.id, t) }) : '';
  }
  async function doCheck() {
    if (busy) return; hold(true); tell(t('Asking {service}…', { service: serviceName(view && view.service ? view.service.id : 'geojs', t) }));
    try {
      const r = await post(`${URL0}/check`);
      if (!r || !r.ok) { warn(words(r), String((r && r.code) || '')); return; }
      read = { ...r.read, service: r.service }; fill(read); how = 'service'; tell(t('Read. Look at both fields, then press Keep.'));
    } finally { hold(false); }
  }
  /** while something is on its way: a second press says so (pressSays, above), and nothing is typed that its answer would write over */
  function hold(on) { busy = on; for (const i of [zoneIn, countryIn]) i.readOnly = on; if (!on) for (const s of says) s.refresh(); }
  async function doKeep() {
    if (busy) return;
    const what = keepOf({ now: now(), kept: view && view.kept, read, how });
    if (!what) { shell.close(); return; }
    await done(what, t('Kept: browsers without a proxy follow it from their next start'));
  }
  async function done(what, text) {
    if (busy) return; hold(true);
    try {
      const r = await post(`${URL0}/keep`, what);
      if (!r || !r.ok) { warn(words(r)); if (r && r.code === 'exit_timezone_invalid') zoneIn.focus(); if (r && r.code === 'exit_country_code_invalid') countryIn.focus(); return; }
      first = now(); showToast(text, { duration: 6000 }); shell.close(); try { onDone?.(); } catch { /* the row hears the broadcast as well */ }
    } finally { hold(false); }
  }
  const look = () => { const mine = ++asks; return readServerExit().then((v) => { if (mine === asks && (line.isConnected || line.parentNode)) draw(v); }); };
  line.textContent = t('checking…'); clear.style.display = again.style.display = 'none'; look();
  shell.ready.then((s) => { if (s) app?.ws?.onGlobal?.(onMsg); });
  shell.ready.then((s) => { if (s) setTimeout(() => { try { zoneIn.focus(); } catch { /* none */ } }, 0); });
  return shell;
}
