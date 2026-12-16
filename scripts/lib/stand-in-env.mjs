// scripts/lib/stand-in-env.mjs — THE STAND-IN's ENVIRONMENT: WRITTEN WHOLE, AND TAKEN BY ITS CONVERSATION's OWN NAMES (主开发 r13186,
// lane bl-tests-chrome). The browser suites start the hub's chat conversations on a stand-in `claude`, a shell script of their own.
// The stand-in writes the environment the hub handed it to a file, one file per start, and the suite reads the conversation's names
// from that file:
//   · the API address (VIBESPACE_API);
//   · the conversation's own credential (VIBESPACE_SESSION_TOKEN);
//   · the agent browser's names, where the suite drives one.
// THE RED IT CURES (pick 4's box row 3300 at fab9b46e5, test-browser-live-fit): `env > "$F"` makes the file EMPTY before env fills
// it. The suite took the FIRST new file the moment it existed and read it at once (a look every 100 ms). An empty or half-written
// read left both names undefined, and `vibespace-browser` said they were missing. A stand-in writes a file for EVERY start of the CLI
// with an output format, so the first new file need not be the conversation's own either.
// THE LAW (主开发 r13186):
//   (1) the stand-in writes under a temporary name in the same folder, then renames, so a file that exists is whole (`envWriteLine`);
//   (2) the suite takes the file that holds the conversation's OWN names (`ownEnvLook`), never the first that exists. Those names are
//       its id as the hub hands it to every start (CLAUDE_WEBUI_SESSION_ID, src/ws-create.js) and every name the suite asks, each
//       non-empty. A file without them is SAID by name and not taken.
// Each suite waits on that look with its own wait, and says the look's words when it never takes a file. scripts/test-stand-in-env.mjs
// proves both halves, with the old read as its red control.
// WHAT IT STARTS: nothing (a read of a folder and its files; the stand-in's line runs in the suite's own stand-in).
import fs from 'node:fs';
import path from 'node:path';

/** The names every suite asks of its conversation's environment. */
export const OWN_NAMES = Object.freeze(['VIBESPACE_API', 'VIBESPACE_SESSION_TOKEN']);
/** The name the hub's every start carries the conversation's id in (src/ws-create.js r6Pairs). */
export const ID_NAME = 'CLAUDE_WEBUI_SESSION_ID';
/** The end of the temporary name the stand-in writes under; no take ever reads a file that wears it. */
export const PART = '.part';

/** The stand-in's shell line: its environment into `<dir>/<name>` (default `<its pid>.env`), WHOLE. It is written under
 *  `<name>.part` in the same folder and renamed, so the file exists only once env has written all of it. `dir` and `name` are
 *  shell words inside double quotes: a literal folder, or the stand-in's own variable (`$FAKE_AB_STATE`). */
export const envWriteLine = (dir, name = '$$.env') => `env > "${dir}/${name}${PART}" && mv -f "${dir}/${name}${PART}" "${dir}/${name}"`;

/** The names of one environment file's text: NAME=value lines, a value keeping any `=` of its own. */
export function envOf(text) {
  const env = {};
  for (const line of String(text).split('\n')) { const i = line.indexOf('='); if (i > 0) env[line.slice(0, i)] = line.slice(i + 1); }
  return env;
}

/** ONE look over `dir`: the first new environment file that holds the conversation's own names, and why each other new file is not
 *  taken. A new file is one `match` admits, not in `before`, and not under the temporary name.
 *  Options: `names` = the names asked, each non-empty; `also(env)` = the suite's own further word on a file of this conversation
 *  (null to take it, else the words why not).
 *  → { file, env, said }: `file` null while none holds them; `said` = one entry per new file not taken, its name and why
 *  (names only, never a value). */
export function ownEnvLook(dir, sessionId, { before = null, names = OWN_NAMES, match = (f) => f.endsWith('.env'), also = null } = {}) {
  const said = [];
  let list;
  try { list = fs.readdirSync(dir).filter((f) => !f.endsWith(PART) && match(f) && !(before && before.has(f))).sort(); } catch (e) { return { file: null, env: null, said: [`the folder ${path.basename(dir)} not read (${(e && e.code) || e})`] }; }
  for (const f of list) {
    let text;
    try { text = fs.readFileSync(path.join(dir, f), 'utf8'); } catch (e) { said.push(`${f}: not read (${(e && e.code) || e})`); continue; }
    if (!text) { said.push(`${f}: empty`); continue; }
    const env = envOf(text), id = env[ID_NAME];
    if (id !== sessionId) { said.push(`${f}: ${id ? `another conversation's (${ID_NAME} ${id})` : `names no conversation (no ${ID_NAME})`}`); continue; }
    const missing = names.filter((k) => !env[k]);
    if (missing.length) { said.push(`${f}: this conversation's, without ${missing.join(', ')}`); continue; }
    const not = also ? also(env) : null;
    if (not) { said.push(`${f}: this conversation's, ${not}`); continue; }
    return { file: f, env, said };
  }
  return { file: null, env: null, said };
}

/** The words of a look that took no file: what each new file was, or that there was none. */
export const lookWords = (look) => (look && look.said && look.said.length ? look.said.join('; ') : 'no new environment file');
