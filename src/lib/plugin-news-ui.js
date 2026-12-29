// A PLUGIN SAYS THAT IT HAS A NEW VERSION, on the page (row B-44c1, 主开发 r18549 / r18553): what its row says, the head of the list with «Look now»,
// the dot that leads there, the For-you item's two presses. What is new is the hub's word (`news` of each row, src/server/plugin-news.js); nothing here
// judges a version. The words are the page's own; of the plugin only its name and its version are drawn.
import { fetchJson, showToast, heldWordsOf } from './utils.js';
import { t } from './i18n.js';
import { ago, stampAt } from './page-time.js';

const JSON_HDR = { 'Content-Type': 'application/json' };
/** why its source could not be read, in the reader's words, by the hub's code | '' (no word for it); `stored` = a saved credential goes with it, `again` = VibeSpace
 *  itself looks again when the vault opens (a row that its look has met; not while that is switched off, nor for a dialog) */
export function whyWords(code, stored = false, again = false) {
  switch (code) {
    case 'vault-locked': return again ? t('the vault is locked; VibeSpace looks again once it is open') : t('the vault is locked — For you names what waits on it; Unlock… there');
    case 'plugin_git_auth': return stored ? t('the host did not accept the saved credential') : t('the host lets nobody in without a credential');
    case 'plugin_git_credential': return t('the saved Plugin Git credential cannot be used');
    case 'plugin_git_hostkey': return t('the host showed another key than the saved one');
    case 'plugin_git_timeout': return t('the host did not answer in time');
    case 'plugin_git_ref_missing': return t('what it was installed from is not there any more');
    case 'plugin_gone': return t('this plugin is not installed any more');
    case 'plugin_too_large': return t('the package is larger than a plugin may be');
    case 'plugin_git_sent_on': return t('the host sent VibeSpace on to another one, and the saved credential is not given there; if the repository has moved, install the plugin from its new address');
    case 'updated_by_cluster': return t('the cluster updates this plugin');
    case 'no_update_here': return t('there is no source to update it from');
    case 'another_plugin': return t('its source holds another plugin now');
    case 'plugin_moved_on': return t('its source has changed since you looked');
    case 'plugin_file_missed': return t('its file could not be downloaded');
    case 'build_platform_unsupported': return t('the engine offers no kernel for this computer');
    case 'browser_engine_protocol': return t('its browser kernel is described in a form this VibeSpace does not know');
    default: return '';
  }
}
/** A HIGHER VERSION THAT CANNOT BE USED HERE (B-5e72: `over` of the hub's answer, {version, needs | code, why}): which one, and why not */
export const overWords = (o) => (o.needs ? t('Version {version} needs VibeSpace {needs} or later', { version: o.version, needs: o.needs })
  : t('Version {version} cannot be used here: {why}', { version: o.version, why: whyWords(o.code) || t('its package is no valid plugin') }));
/** …of a look that failed; one without a word: the general one, the hub's own sentence on hover */
const failWords = (p, look) => whyWords(p.news.code, !!(p.install && p.install.credential), !!(look && look.on)) || t('its source gave no usable answer');
/** the line under a plugin's name (`look` = the list's own: does it look by itself?) → {text, tone: 'new' | 'warn' | '', title} | null (nothing to say) */
export function newsLine(p, look = null) {
  const n = p && p.news; if (!n) return null;
  const at = n.version ? { version: n.version, have: p.version || '?', needs: n.needs || '' } : null;
  const over = n.over ? overWords(n.over) : '', title = (n.over && n.over.why) || '', and = (text) => (over ? `${text} · ${over}` : text);
  if (n.state === 'new') return { text: and(t('New version {version}, you have {have}', at)), tone: 'new', title };
  if (n.state === 'same') return { text: and(t('New content, still {version}', at)), tone: 'new', title };
  if (over && !n.state && n.code === n.over.code) return { text: over, tone: 'warn', title };   // (it was read, and nothing under it is above the installed one)
  if (n.code) return { text: t('Could not look for a new version: {why} ({when})', { why: failWords(p, look), when: stampAt(n.at, { words: true }) }), tone: 'warn', title: n.why || '' };
  if (n.state === 'needs') return { text: t('Version {version} needs VibeSpace {needs} or later', at), tone: '', title: '' };
  if (n.state === 'skipped') return { text: and(t('{version} is skipped; you will hear of a higher one', at)), tone: '', title };
  if (n.state === 'cluster') return { text: t('Updated by the cluster, not offered here'), tone: '', title: '' };
  return null;
}
/** «Update…» stands in the open on the row, and only then */
export const updateInTheOpen = (p) => !!(p && p.news && (p.news.state === 'new' || p.news.state === 'same'));

/** The head's readout and its press: «Looked for new versions 2 hours ago · Look now». `look` = {at, looking, on} of the list's answer */
export function newsHead(look) {
  const el = document.createElement('span'); el.className = 'plugin-cfg-hint plugin-news-head';
  if (!look) return el;
  const said = document.createElement('span');
  said.textContent = look.looking ? t('Looking for new versions…') : look.at ? t('Looked for new versions {ago}', { ago: ago(look.at) }) : t('Not looked for new versions yet');
  const press = document.createElement('button'); press.type = 'button'; press.className = 'plugin-news-check'; press.textContent = t('Look now');
  press.onclick = async () => { press.disabled = true; const r = await askLook(); if (!r || r.error) { press.disabled = false; showToast((r && (heldWordsOf(r) || r.error)) || t('VibeSpace did not answer. Try again in a moment.'), { type: 'error' }); } };   // (its end comes with the list's push)
  el.append(said); if (!look.looking) el.append(press);   // (nothing to press while it looks)
  return el;
}
/** ask the hub to look; `open` = the list opened: only when its last look is over an hour old */
export const askLook = (why = null) => fetchJson('/api/plugins/look', { method: 'POST', headers: JSON_HDR, body: JSON.stringify(why ? { why } : {}) });

/** the presses of its For-you item (src/foryou-actions.js `plugin-news`) → true when the item is over */
export async function answerPluginNews(app, action, answer) {
  const id = String((action && action.pluginId) || '');
  if (answer !== 'skip') { app.openPluginUpdate?.(id); return false; }   // it stays until the plugin is updated
  const r = await fetchJson(`/api/plugins/manifests/${encodeURIComponent(id)}/skip`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ key: String(action.key || '') }) });
  if (r?.ok) return true;
  showToast(heldWordsOf(r) || (r?.code === 'news_moved_on' ? t('Something else was found since. Look at the plugin’s row.') : r?.code === 'write_failed' ? t('The plugin list could not be saved on the server — nothing changed. Try again in a minute.') : r?.error || t('The answer was not taken')), { type: 'error' });
  return false;
}

/** THE DOT that leads to the list: the settings button, «Tools», «Plugins…» (src/lib/gear-menu.js asks `anyNew`). No count, no popup */
export const anyNew = (app) => (app?.pluginClient?.manifests || []).some((p) => p && p.news && p.news.state === 'new');
export function drawNewsDot(app) {
  if (typeof document === 'undefined') return;   // (the plugin client run without a page)
  const on = anyNew(app);
  for (const id of ['btn-global-settings', 'mobile-nav-gear']) {
    const b = document.getElementById(id); if (!b) continue;
    b.classList.toggle('plugin-news', on);
    if (on) b.setAttribute('aria-description', t('A plugin has a new version')); else b.removeAttribute('aria-description');
  }
}
/** the same dot on a row of the menu */
export function dotOnRow(el, app) {
  if (!anyNew(app)) return;
  const d = document.createElement('span'); d.className = 'plugin-news-dot'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', t('A plugin has a new version')); el.append(d);
}
