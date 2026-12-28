'use strict';
/**
 * WHERE A MACHINE SAYS IT IS: ITS TIME ZONE AND ITS LANGUAGE, NOW — DEVICE (node builtins; row B-1c15, 主开发 r18555). A browser whose exit
 * is a paired machine shows that machine's clock and language, by its own word, so no service is asked where an address stands. Its agent
 * answers it (`locale-facts`, src/agentd/agentd.js).
 *   · THE ZONE is asked of a program STARTED NOW (this runtime once more, for one line). A process keeps the zone it began with, and an
 *     agent runs for weeks: a laptop that travelled since would say the zone it left. The runtime's own rule finds it on every system
 *     (the link behind /etc/localtime, the registry on Windows).
 *   · THE LANGUAGE is the machine's setting: on a Mac the first of its languages (a program started without a login's variables is told
 *     none), on Windows the runtime's own answer, elsewhere the system's file, and where that names none the variables this agent was started
 *     with: those may be another machine's (an agent that a hub started over ssh has the hub's). «C» and «POSIX» are no language.
 * What is not known is null, never a guess: UTC because nothing was found is not said apart from UTC that is set, for a container has both.
 * The hub judges both again before a browser is told either (src/browser-environment.js).
 */
const fs = require('fs');
const { execFile } = require('child_process');

const ASK_MS = 8000;
const ASK = 'const o=Intl.DateTimeFormat().resolvedOptions();process.stdout.write(JSON.stringify({z:o.timeZone,l:o.locale}))';
const FILES = Object.freeze(['/etc/locale.conf', '/etc/default/locale']);
const TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,3}$/;

/** one language tag of what a system writes (ja_JP.UTF-8, zh_Hant_TW, de_DE@euro, en-US) → 'ja-JP', or null */
function tagOf(v) {
  const s = String(v == null ? '' : v).trim().replace(/^["']|["']$/g, '').split(/[.@]/)[0].replace(/_/g, '-');
  if (!TAG.test(s) || /^posix$/i.test(s) || /-posix$/i.test(s)) return null;
  try { return Intl.getCanonicalLocales(s)[0] || null; } catch { return null; }
}
/** the LANG of a system's file */
const fileTag = (text) => { const m = /^\s*(?:export\s+)?LANG=(.*)$/m.exec(String(text || '')); return m ? tagOf(m[1]) : null; };
/** the first of a Mac's languages, as `defaults` prints the list */
const macTag = (text) => { const m = /"?([A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*)"?/.exec(String(text || '').replace(/^\s*\(/, '')); return m ? tagOf(m[1]) : null; };

const start = (bin, args, { env, timeout }) => new Promise((resolve) => { execFile(bin, args, { env, timeout, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 }, (err, stdout) => resolve(err ? '' : String(stdout || ''))); });

/** → { timezone, language }, each a string or null. `env` = the environment a program is started with here; the rest a suite's stand-ins */
async function localeNow({ env = {}, platform = process.platform, node = process.execPath, run = start, read = (f) => fs.promises.readFile(f, 'utf8') } = {}) {
  let said = {}; try { said = JSON.parse(await run(node, ['-e', ASK], { env, timeout: ASK_MS })) || {}; } catch { said = {}; }
  const timezone = typeof said.z === 'string' && said.z && said.z.length <= 64 ? said.z : null;
  if (platform === 'win32') return { timezone, language: tagOf(said.l) };
  if (platform === 'darwin') return { timezone, language: macTag(await run('/usr/bin/defaults', ['read', '-g', 'AppleLanguages'], { env, timeout: ASK_MS })) };
  let language = null;
  for (const f of FILES) { if (language) break; try { language = fileTag(await read(f)); } catch { /* not this system's file */ } }
  return { timezone, language: language || tagOf(env.LC_ALL || env.LC_MESSAGES || env.LANG) };
}

module.exports = { localeNow, tagOf, fileTag, macTag };
