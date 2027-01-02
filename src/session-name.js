'use strict';
// THE CONVERSATION'S DISPLAY NAME LADDER (lane session-title-record, B-fbef) — ONE pure function every surface asks
// (the sidebar card, the window title, the taskbar), over the merged sidebar row:
//   ① customName — the user's rename (the sidebar's rename / a ws rename-session → user-state customNames)
//   ② a GIVEN live name (`nameExplicit`: at creation / by a rename — lane peer-card-sender: a given live name outranks)
//   ③ `cliTitle` — the harness's own title (claude 2.1.288 `session_title_changed`; the newest: the live fact, else the
//      transcript's — discovery-facts titleFromText). The CLI's stamps never name a session (nameFromUserRecord) —
//      this record IS a title, the exception by declaration (backend-caps `titleRecord`). Since 2027-01 (主开发 r20078, the person's word) what the program itself shows its conversation as: Claude's custom-title and ai-title, and Codex's
//      own file of names, beside it. A harness that has neither never carries the fact, so the rung is simply absent — never an id branch.
//   ④ the first-user-message rule (discovery-facts nameFromUserRecord → `name`), then the live name, the folder, the id.
/** A NAME THAT VIBESPACE MADE AND NOBODY GAVE: its own «Session 3», the name of the folder (`folder`: the conversation's), or the first words (`first`, as the naming rules of src/discovery-facts.js have them), which a card was called by for want of a better one and which then went along with a resume as if a person had typed them;
 *  «(forked)» behind it changes nothing. Told from the beginning alone: a name that only stands somewhere in those words is a name */
const FIRST_MAX = 80, oneLine = (v) => String(v || '').replace(/\s+/g, ' ').trim(), lastOf = (dir) => oneLine(dir).replace(/[\\/]+$/, '').split(/[\\/]/).pop();
function nobodysName(name, first = '', folder = '') {
  const a = oneLine(name).replace(/ \(forked(?: \d+)?\)$/, ''), b = oneLine(first); if (!a || /^Session \d+$/.test(a) || (folder && a === lastOf(folder))) return true;
  return !!b && (a === b || (b.length >= FIRST_MAX - 1 && a.startsWith(b)) || (a.length >= FIRST_MAX / 2 && b.startsWith(a)));
}
/** …of a row of the list */
const madeUp = (name, s) => nobodysName(name, s.firstWords === undefined ? s.name : s.firstWords, s.cwd);
/** A ROW AS THE PAGE HOLDS IT: where its program calls it something, that is its `name`, for whoever asks no ladder; what it began with stays beside it (`firstWords`) */
const namedRow = (s) => (s && s.cliTitle && s.name !== s.cliTitle ? { ...s, firstWords: s.name || '', name: s.cliTitle } : s);
/** WHAT ITS PROGRAM CALLS A CONVERSATION, of the two that say it: the one that runs (`live`, the newest) and its row of the list. A name that the person gave it in VibeSpace once (`namesGiven`) is no title of its program's, though Claude Code, started with it, writes it down as one: the title that the program made itself stands in its place (`ownTitle`). Of one that does not run its record's end knows them */
const rowTitle = (s, live = null) => (live && live.cliTitle && !nobodysName(live.cliTitle, s.name, s.cwd) ? live.cliTitle : ((live || s).namesGiven || []).includes(s.cliTitle) ? s.ownTitle : s.cliTitle) || null;
/** WHAT A RECORD OF THE HUB's, a live conversation's or an ended one's, says that it is called by itself: the person's own name is read where that is kept, and may be another by now, or none → { name, explicit: did somebody give it at its opening } */
const ownIn = (m) => { const o = m && m.ownName, w = (v) => (typeof v === 'string' ? v.trim() : ''); return o && typeof o === 'object' ? { name: w(o.name), explicit: o.explicit === true } : { name: w(m && m.name), explicit: !!m && m.nameExplicit === true }; };
/** DID ANYBODY GIVE THE NAME THAT GOES ALONG WITH A START? Not where it is only what its row is called by (`s`), its program's own title or its first words */
const wasGiven = (name, s, customName) => !!oneLine(name) && (oneLine(name) === oneLine(customName) || !s || !(oneLine(name) === oneLine(s.cliTitle) || madeUp(name, s)));
/** WHAT A START HANDS TO ITS PROGRAM AS A NAME → the name, or undefined (主开发 r20078, r20080; the person's word). A name that nobody gave goes to none: Claude wrote «Session 3» down as the person's own name for it, and Codex took it into its list. `data`: the start as it was asked; of its name the page says that
 *  nobody gave it (`nameGiven`), the form that the folder's stands for a blank row (`untouched`); `kept`, `carried`: whether the one that the conversation's record held, or that the run a restart goes on from had, was given */
const handedName = (data, { kept = null, carried = null } = {}) => { const untouched = (data.spawnOriginHint || {}).untouched; return data.nameGiven === false || kept === false || carried === false || (Array.isArray(untouched) && untouched.includes('name')) || nobodysName(data.sessionName, '', data.cwd) ? undefined : data.sessionName; };
/** A RESTART GOES ON UNDER THE NAME THAT ITS RUN HAD, and where somebody gave it that name it stays a given one, whatever the asker's row was called by (`asked`: a hub that restarts by itself knows the first words alone); not where the name is only the beginning of those words: an older release wrote that down as given */
const goesOnGiven = (name, { given = false, asked = '', folder = '' } = {}) => given === true && !nobodysName(name, asked, folder);
/** Rungs ①–③ only — a name somebody GAVE the conversation (the user, its creator, the harness), '' when none: a
 *  surface with its own fallbacks (a window title) asks this, then falls back as it always did. */
function sessionGivenName(s, customName) {
  if (customName) return customName;
  if (!s) return '';
  if (s.nameExplicit && s.webuiName && !(s.cliTitle && madeUp(s.webuiName, s))) return s.webuiName;
  return s.cliTitle || '';
}
/** @param s the merged sidebar row (or an active-sessions row) @param customName the user's rename ('' / null = none) */
function sessionDisplayName(s, customName) {
  const given = sessionGivenName(s, customName);
  if (given || !s) return given;
  const cwdFolder = s.cwd ? String(s.cwd).replace(/\/+$/, '').split('/').pop() : '';
  return s.name || s.webuiName || cwdFolder || (s.sessionId ? String(s.sessionId).substring(0, 12) + '...' : '');
}
/** WHAT ONE OF A TEAM IS CALLED (the person's words of 2026-12-31): by the name it was given or gave itself, else the one it had (`said`: what the hub calls it), else what it is here for. NEVER BY ITS FOLDER, which it has in common with the others: a card that is
 *  called like the project tells nobody whose question stands on it. `s`: its row on this page's list, or null; `custom`: the person's own name for it → '' where nothing of it is known: the caller says «Member» and the beginning of its id */
function calledOf({ s = null, custom = '', said = '', key = '', for: what = '' } = {}) {
  const own = sessionGivenName(s, custom) || (s && (s.name || s.webuiName)) || ''; if (own) return own;
  const id = String(key).slice(String(key).indexOf(':') + 1), folder = s && s.cwd ? String(s.cwd).replace(/\/+$/, '').split('/').pop() : '', name = String(said || '').trim(), none = !name || name === key || name === folder || (!!id && id.startsWith(name.replace(/(?:\.\.\.|…)$/, '')));
  return none ? String(what || '').trim() : name;
}
/** WHAT A ROW OF THE LIST IS CALLED WHEREVER ITS NAME STANDS (For you, a toast, a search, the tasks, a window of its browser): in a team as the team calls it, else by the ladder above; '' where it has no name, and the caller says what it says
 *  then. `own`: the name that goes along with a START (a resume, a window opened anew) and is written down there as one that was given: never what its team calls it, which may be only what it is here for. Each place had a reading of its own, and one whose name was given was called by the first words of its chat there: after a compaction by «This session is being continued…» */
function nameOfConv(sidebar, s, { own = false } = {}) {
  if (!s) return ''; let team = '', custom = '';
  try { team = (!own && sidebar && sidebar._nameInTeam && sidebar._nameInTeam(s)) || ''; custom = (!team && sidebar && sidebar.getCustomName && sidebar.getCustomName(s)) || ''; } catch { /* a list that is not up yet: the row's own names */ }
  return team || sessionGivenName(s, custom) || s.name || s.webuiName || '';
}
module.exports = { nobodysName, namedRow, rowTitle, wasGiven, handedName, goesOnGiven, sessionDisplayName, sessionGivenName, calledOf, nameOfConv, ownIn };
