// WHAT THE PAGE KNOWS OF A TEAM'S TASKS, held once a team for its window (row B-5418). What is made of it is ./team-tasks-model.js's; ./team-tasks.js draws it, and ./team-members.js and ./team-panel.js say of each what it is at.
// THE HUB (src/routes/teams.js): GET /api/teams/:id/tasks (what is open, how many passed the check a day), …?day= / ?q= / ?who= / ?label= (the finished ones, only as they are looked at), …/tasks/:task (its page). The days are cut in the zone that the page prints in (`tz`).
// A press: POST …/tasks/:task { to } | { label } | { add } | { off } | { take: one line } | { back: a word } | { later: till when } | { again } | { drop }; POST …/tasks { text, to } puts one down. What the hub refuses is said in the words of this page (./team-words.js), and the list is read again behind every press.
import { fetchJson, showToast } from './utils.js';
import { t } from './i18n.js';
import { pageZone } from './page-time.js';
import { teamNo } from './team-words.js';
import { touches } from '../task-delta.js';

const SOON_MS = 250, AGAIN_MS = 5000;   // a burst of news is one look · a list that the hub cannot read yet is asked for again after so long

/** → { now(): the hub's list | null, at(): how often it was read, no(): why there is none, in words, read(), on(fn, signal), day(day), find({ q, who, label }), one(id), makes(text, key, label), act(id, what), drop() } */
export function tasksFeed(app, teamId) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/tasks`, zone = () => `tz=${encodeURIComponent(pageZone() || '')}`, heard = new Set(); let data = null, no = null, turn = 0, at = 0, timer = null, shut = false;
  const tell = () => { for (const fn of [...heard]) fn(); }, later = (ms) => { if (!timer && !shut) timer = setTimeout(() => { timer = null; read(); }, ms); };
  async function read() {
    const mine = ++turn, r = await fetchJson(`${url}?${zone()}`); if (mine !== turn || shut) return; if (r && r.ok) { data = r; no = null; at++; } else { no = teamNo(r); if (!r || r.code === 'not_ready') later(AGAIN_MS); } tell();
  }
  const heardOf = (msg) => { if (msg.type === 'tasks-updated' && touches(msg, teamId)) later(SOON_MS); }, up = (is) => { if (is) read(); };
  app.ws?.onGlobal?.(heardOf); app.ws?.onStateChange?.(up); read();
  const ask = async (tail) => { const r = await fetchJson(url + tail); return r && r.ok ? r : null; }, send = async (tail, body) => { const r = await fetchJson(url + tail, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), ok = !!(r && r.ok); if (!ok) showToast(teamNo(r), { type: 'error' }); else if (r.notOnDisk) showToast(t('The change is made, but it is not saved to disk yet: the storage is slow or failing. It is written when the storage can; a restart before then loses it.'), { type: 'warn' }); await read(); return ok ? r : null; };
  return { now: () => data, at: () => at, no: () => no, read, on(fn, signal = null) { heard.add(fn); signal?.addEventListener('abort', () => heard.delete(fn)); },
    day: (day) => ask(`?day=${encodeURIComponent(day)}&${zone()}`), find: ({ q = '', who = '', label = '' }) => ask(`?${label ? `label=${encodeURIComponent(label)}` : who ? `who=${encodeURIComponent(who)}` : `q=${encodeURIComponent(q)}`}&${zone()}`), one: (id) => ask(`/${encodeURIComponent(id)}`),
    /** the person puts one down: for that one, for a label, whose own lead gives it out, or (neither) for whoever leads to give out → what the hub answered, null: it is not there */
    makes: (text, key, label = null) => send('', { text, to: key || null, ...(label ? { label } : {}) }), act: (id, what) => send(`/${encodeURIComponent(id)}`, what),
    drop() { shut = true; clearTimeout(timer); app.ws?.offGlobal?.(heardOf); app.ws?.offStateChange?.(up); heard.clear(); } };
}
