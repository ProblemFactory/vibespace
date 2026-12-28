// THE FIELD «GOES OUT BY» of a browser profile (row B-1c15; 主开发 r18555) — the New profile dialog's and the card's: this server · a proxy (src/lib/browser-proxy-field.js, as it was) · a paired computer, and how far into that computer's own
// network. One of the three; what is refused is said by its code (src/lib/browser-way-words.js), the server judges again.
import { t } from './i18n.js';
import { btn, el } from './channel-chrome.js';
import { mountProxyField } from './browser-proxy-field.js';
import { computerLine, computerWho, leftOutWords } from './browser-way-words.js';
import { agentUpdateDoor, openMachinesTab } from './agent-update-door.js';
import { openExitAccessDialog } from './exit-access-dialog.js';

let fields = 0;   // each field's radios are a group of their own
/** `who()`: whose profile it is, for the line that names whom a computer leaves out → { profileId }, or { use } with the list that a new one is about to get, or null (nobody chosen yet) · → { el, read(): Promise<{ ok, proxy, proxyCredential, exitVia } | { ok: false, code, … }>, whoChanged(),
 *  focus(), isDirty() } */
export function mountWayField(container, { app = null, proxy = '', credential = '', exitVia = null, who = () => null, fetchJson } = {}) {
  const group = `bway-${++fields}`, first = { way: exitVia ? 'computer' : proxy ? 'proxy' : 'here', host: exitVia ? String(exitVia.host || '') : '', wide: !!exitVia && exitVia.reach === 'network' };
  let way = first.way, host = first.host, wide = first.wide, rows = null, failed = false;
  const wrap = el('div', 'bnew-section bway-field'); wrap.appendChild(el('div', 'bnew-section-head', t('Goes out by')));
  const list = el('div', 'bwho-answers bway-ways'); list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', t('Goes out by')); wrap.appendChild(list);
  const radio = (name, value, head, sub, on) => {
    const row = el('label', 'bwho-answer'), input = document.createElement('input'), text = el('span', 'bwho-answer-text'); input.type = 'radio'; input.name = name; input.value = value; input.className = 'bwho-radio'; input.onchange = () => { if (input.checked) on(value); };
    text.appendChild(el('span', 'bwho-answer-head', head)); if (sub) text.appendChild(el('span', 'bwho-answer-sub', sub)); row.append(input, text); return { row, input, text };
  };
  const pick = (w) => { way = w; draw(); }, ways = {
    here: radio(group, 'here', t('This server'), '', pick),
    proxy: radio(group, 'proxy', t('A proxy'), '', pick),
    computer: radio(group, 'computer', t('A paired computer'), t('Sites see that computer\'s address, as if you were sitting there. The browser itself stays on this server.'), pick),
  };
  const proxyBox = el('div', 'bway-more bway-proxy'), proxyField = mountProxyField(proxyBox, { proxy, credential, fetchJson }), box = el('div', 'bway-more bway-computers');
  list.append(ways.here.row, ways.proxy.row, proxyBox, ways.computer.row, box); container.appendChild(wrap);

  /** (drawn anew under the person's hand: the keyboard stays on what was chosen) */
  function drawComputers() { const held = box.contains(document.activeElement); drawRows(); if (held) box.querySelector('input:checked')?.focus(); }
  function drawRows() {
    box.replaceChildren();
    if (!rows) { box.appendChild(el('div', 'bnew-hint', failed ? t('Your paired computers could not be read.') : t('Loading…'))); return; }
    const gone = host && !rows.some((r) => r.id === host);
    if (gone) box.appendChild(el('div', 'bnew-hint', t('The computer that this browser went out by is not paired any more. Choose another way out for this profile.')));
    if (!rows.length) { box.append(el('div', 'bnew-hint', t('No computer is paired with this VibeSpace yet.')), btn(t('Pair a computer…'), () => openMachinesTab({ app: app || globalThis.app }), 'bway-pair')); return; }
    const l = el('div', 'bwho-answers bway-machines'); l.setAttribute('role', 'radiogroup'); l.setAttribute('aria-label', t('A paired computer')); box.appendChild(l);
    for (const r of rows) {
      const line = computerLine(r, t), x = radio(`${group}-pc`, r.id, r.name, line.text, (v) => { host = v; draw(); }); x.row.dataset.machine = r.id; x.input.checked = r.id === host; x.row.classList.toggle('is-off', !line.pick);
      l.appendChild(x.row); if (line.old) l.appendChild(agentUpdateDoor(r.id, { cls: 'bway-update agent-update-door', app: app || globalThis.app }));
    }
    const mine = rows.find((r) => r.id === host); if (!mine) return;
    const tick = el('label', 'bwho-answer bway-wide'), box2 = document.createElement('input'), text = el('span', 'bwho-answer-text'); box2.type = 'checkbox'; box2.checked = wide; box2.onchange = () => { wide = box2.checked; };
    text.append(el('span', 'bwho-answer-head', t('Its own network too')), el('span', 'bwho-answer-sub', t('Pages and agents in this browser can then also reach the printers, the router and any company network of that computer. Without it, only public sites open. Tick it as well if a VPN or proxy program on that computer gives sites addresses of its own: no site would open otherwise.'))); tick.append(box2, text);
    out = el('div', 'bnew-hint bway-left-out', leftOut.host === host ? leftOut.text : ''); sayLeftOut();
    box.append(tick, el('div', 'bnew-hint bway-who', computerWho(mine, t)), out, btn(t('Who can use its network…'), () => openExitAccessDialog(app || globalThis.app, { hostId: mine.id, name: mine.name }), 'bway-list'));
  }
  /** whom the chosen computer leaves out: asked as it is chosen, and again as its list, or the profile's in the same form, changes */
  let out = null, leftOut = { host: '', text: '' }, turn = 0;
  const unknown = () => t('Which conversations this computer leaves out is not known right now.');   // (never an empty line, which reads as nobody)
  const showLeftOut = () => { if (out) { out.textContent = leftOut.host === host ? leftOut.text : ''; out.style.display = out.textContent ? '' : 'none'; } };
  function sayLeftOut() {
    const w = who(), mine = (rows || []).find((r) => r.id === host), my = ++turn; showLeftOut(); if (!mine || !w) { leftOut = { host, text: '' }; showLeftOut(); return; }
    Promise.resolve(fetchJson('/api/browser/exit-computers/left-out', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host: mine.id, ...w }), byItself: true })).then((r) => { if (my !== turn) return; leftOut = { host: mine.id, text: r && r.ok ? leftOutWords(r, mine.name, t) : unknown() }; showLeftOut(); }, () => { if (my === turn) { leftOut = { host: mine.id, text: unknown() }; showLeftOut(); } });
  }
  function draw() {
    for (const [k, w] of Object.entries(ways)) w.input.checked = k === way;
    proxyBox.style.display = way === 'proxy' ? '' : 'none'; box.style.display = way === 'computer' ? '' : 'none';
    if (way === 'computer') { drawComputers(); if (!rows && !failed) load(); }
  }
  let asked = null;
  /** the computers, asked once the third way is chosen, and again as a machine or its list changes */
  function load(itself = false) { if (asked) return asked; asked = Promise.resolve(fetchJson('/api/browser/exit-computers', { byItself: itself })).then((r) => { asked = null; if (r && r.ok && Array.isArray(r.computers)) { rows = r.computers; failed = false; } else if (!rows) failed = true; if (way === 'computer') drawComputers(); }, () => { asked = null; failed = !rows; if (way === 'computer') drawComputers(); }); return asked; }
  draw();
  const ws = (app || globalThis.app || {}).ws, heard = (m) => { if (m && m.type === 'hosts-updated' && way === 'computer') load(true); }; try { ws?.onGlobal?.(heard); } catch { /* it stays as it was read */ }   // (a computer paired, back, or lent to somebody else, while this stands open)
  const NONE = { proxy: null, proxyCredential: null, exitVia: null };
  async function read() {
    if (way === 'here') return { ok: true, ...NONE };
    if (way === 'computer' && (rows || []).some((r) => r.id === host && !computerLine(r, t).pick)) return { ok: false, code: 'exit_old_agent' };
    if (way === 'computer') return host ? { ok: true, ...NONE, exitVia: { host, reach: wide ? 'network' : 'public' } } : { ok: false, code: 'exit_unchosen', focus: box.querySelector('input') };
    const v = await proxyField.read(); if (!v.ok) return v;
    return v.proxy ? { ...v, exitVia: null } : { ok: false, code: 'bad_proxy', focus: proxyBox.querySelector('input') };
  }
  return { el: wrap, read, whoChanged: () => { if (way === 'computer' && host && rows) sayLeftOut(); }, stop: () => { try { ws?.offGlobal?.(heard); } catch { /* none */ } }, focus: () => (way === 'proxy' ? proxyField.focus() : ways[way].input.focus()), isDirty: () => way !== first.way || (way === 'proxy' && proxyField.isDirty()) || (way === 'computer' && (host !== first.host || wide !== first.wide)) };
}
