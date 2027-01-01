'use strict';
// THE CONVERSATION'S DISPLAY NAME LADDER (lane session-title-record, B-fbef) — ONE pure function every surface asks
// (the sidebar card, the window title, the taskbar), over the merged sidebar row:
//   ① customName — the user's rename (the sidebar's rename / a ws rename-session → user-state customNames)
//   ② a GIVEN live name (`nameExplicit`: at creation / by a rename — lane peer-card-sender: a given live name outranks)
//   ③ `cliTitle` — the harness's own title (claude 2.1.288 `session_title_changed`; the newest: the live fact, else the
//      transcript's — discovery-facts titleFromText). The CLI's stamps never name a session (nameFromUserRecord) —
//      this record IS a title, the exception by declaration (backend-caps `titleRecord`). A harness that declares
//      `titleRecord: null` (codex, acp) never carries the fact, so the rung is simply absent — never an id branch.
//   ④ the first-user-message rule (discovery-facts nameFromUserRecord → `name`), then the live name, the folder, the id.
/** Rungs ①–③ only — a name somebody GAVE the conversation (the user, its creator, the harness), '' when none: a
 *  surface with its own fallbacks (a window title) asks this, then falls back as it always did. */
function sessionGivenName(s, customName) {
  if (customName) return customName;
  if (!s) return '';
  if (s.nameExplicit && s.webuiName) return s.webuiName;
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
module.exports = { sessionDisplayName, sessionGivenName, calledOf, nameOfConv };
