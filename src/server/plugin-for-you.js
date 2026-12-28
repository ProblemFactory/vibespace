'use strict';
/**
 * A PLUGIN'S NEW VERSION IN «FOR YOU» (row B-44c1, 主开发 r18549 / r18553) — ORCH: ONE item a plugin, said ONCE a version (src/server/plugin-news.js
 * says when), with its two presses: «See what changed…» opens the Update dialog, «Skip this version» (src/foryou-actions.js `plugin-news`). It goes by
 * itself when the plugin is updated, skipped or removed. Its words hold the plugin's name and two version numbers, never a word of the notes: those
 * are another person's text and are drawn by the dialog alone.
 */
const i18nKey = (s) => s;   // a DECLARED human-visible string (scripts/i18n-extract.mjs)
const ITEM_KEY = 'plugins', TYPE = 'plugin-news';
const TEXT = i18nKey('The plugin “{name}” has a new version: {version}');
const DETAIL = i18nKey('You have {have}. Nothing is installed by itself. This item goes away once you update, skip or remove the plugin.');
const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => String(p[k]));

function create({ getUserTodos, count = () => 0, log = () => { } }) {
  const todos = () => { try { return getUserTodos() || null; } catch { return null; } };
  const openOf = (t, id) => (t.forSession([ITEM_KEY]) || []).filter((i) => i && i.status === 'open' && i.action && i.action.type === TYPE && i.action.pluginId === id);
  /** file it, or the open one again with the newer version → true when it stands there (false: the tray cannot be read or is full, the next look says it) */
  function tell(id, { name, version, have, key }) {
    const t = todos(); if (!t || (typeof t.isHeldUnread === 'function' && t.isHeldUnread())) return false;
    const params = { name: String(name || id).slice(0, 60), version: String(version) }, was = { have: String(have || '') };
    try {
      const r = t.add(ITEM_KEY, { origin: 'server', kind: 'action', urgency: 'low', by: 'agent', sessionName: 'Plugins', text: fill(TEXT, params), detail: fill(DETAIL, was),
        i18n: { text: { key: TEXT, params }, detail: [{ key: DETAIL, params: was }] }, action: { type: 'plugin-news', pluginId: id, key: String(key || '') }, itemKey: `plugin-news:${id}`, openCap: Math.max(20, Number(count()) || 0) });
      return !!(r && (r.id || (r.item && r.item.id)));
    } catch (e) { log(`[plugins] ${id}: its new version was not filed in For you (${(e && e.code) || 'error'})`); return false; }
  }
  /** the item that still stands, brought to what is there now: its presses name that. Closed by the person: nothing */
  function retell(id, what) {
    const t = todos(); if (!t || (typeof t.isHeldUnread === 'function' && t.isHeldUnread())) return;
    if (openOf(t, id).some((i) => i.action.key !== String(what.key || ''))) tell(id, what);
  }
  /** what it said is over: updated, skipped, removed */
  function end(id) {
    const t = todos(); if (!t) return;
    if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (typeof t.whenRead === 'function') t.whenRead(() => end(id), `the new version of ${id}`); return; }
    for (const i of openOf(t, id)) { try { t.setStatus(i.id, 'done', 'plugins'); } catch (e) { log(`[plugins] ${id}: its For-you item ${i.id} was not resolved (${(e && e.code) || 'error'})`); } }
  }
  return { tell, retell, end };
}
module.exports = { create, ITEM_KEY, TYPE };
