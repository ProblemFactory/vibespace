// scripts/lib/browser-handed.mjs — A BROWSER NAMED FROM OUTSIDE, FOR A SUITE WHOSE AGENT'S BROWSER LIVES IN A HOME OF THE SUITE'S OWN (主开发 r19255).
// VS_AGENT_BROWSER_BROWSERS names a folder of installed browsers (the driver's layout, chrome-<version>/chrome): a build of the browser kernel, say, that is
// to be read before it goes out. scripts/scratch.mjs puts its builds, the names rule over each, into the home the suite itself RUNS in (placeBrowsers). The
// driver looks in the home it is HANDED (a keeper's, a paired machine's), found none there and took the google-chrome of the PATH. So that home gets the
// folder as well, by a link, as test-browser-live-input gives it to its hub's.
// NOT HANDED: `handedBrowser()` is null, and with it nothing below makes a file, prints a word or counts a leg. The suite runs to the letter as before.
// WHO REALLY ANSWERED: a run that was handed a browser says at its end which one its pages ran on, by the file that each browser process it holds RUNS
// (/proc/<pid>/exe: the harness's program execs the build, so the pid is the browser's), never by what a browser says of itself. Another one among them is
// red, and so is none at all: a row never reads Chrome while it believes that it reads the kernel.
// Its own legs, without a browser: test-home-verdict.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { REHOMED, DRIVER_LEFT_ALONE, DRIVER, DRIVER_CACHE, BROWSERS_STAMP, driverCachedChrome } from '../scratch.mjs';

const placedHere = () => (DRIVER_LEFT_ALONE && DRIVER_LEFT_ALONE.browsers) || (REHOMED && REHOMED.browsers) || null;
const real = (f) => { try { return fs.realpathSync(f); } catch { return f; } };

/** the browser this run was handed → null | { at: the folder of builds in the suite's own home, program: the one of them the driver takes, build: its name, runs: the file it runs }.
 *  Named, and none of it here: thrown by name, for a run that goes on would read another browser */
export function handedBrowser({ placed = placedHere(), home = os.homedir() } = {}) {
  if (!placed) return null;
  const at = placed.at || (placed.same ? path.join(home, ...DRIVER_CACHE.rel) : null), program = at && driverCachedChrome(at);
  let named = null; try { named = JSON.parse(fs.readFileSync(path.join(at, BROWSERS_STAMP), 'utf8')).named; } catch { }
  const file = named && driverCachedChrome(named);   // the driver's own rule over the named folder: the same build
  if (!program || !file) throw new Error(`${DRIVER.browsersEnv} names a browser, and this run has none of it (${placed.why || 'no build stands in its home'}): nothing is read with another one`);
  return Object.freeze({ at, program, build: path.basename(path.dirname(program)), runs: real(file) });
}

/** a home the suite hands on (a keeper's homeDir, a device's HOME) finds it where the driver looks → the home */
export function handOn(home, handed) {
  if (!handed) return home;
  const to = path.join(home, ...DRIVER_CACHE.rel);
  fs.mkdirSync(path.dirname(to), { recursive: true, mode: 0o700 }); fs.symlinkSync(handed.at, to);
  return home;
}

/** …and for a road that takes the google-chrome of a PATH (the attach road: src/server/browser-attach-launch.js chromeExecutable) a folder of the suite's own with that name in it → what goes in front of that PATH, '' where none is named */
export function asChrome(dir, handed) {
  if (!handed) return '';
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fs.symlinkSync(handed.program, path.join(dir, 'google-chrome'));
  return dir + path.delimiter;
}

const BROWSER_FILES = ['chrome', 'chromium', 'chromium-browser', 'headless_shell', 'chrome-headless-shell'];
/** → { look(held), say(ok) }: `look` reads what the run holds NOW (keeper-record-ends.mjs createHeld), so it is called while its browsers live (`but`: the kinds that are no agent's browser, a viewer the suite opens VibeSpace's page in); `say` is the one leg */
export function whoAnswered(handed, { exeOf = (pid) => fs.readlinkSync(`/proc/${pid}/exe`) } = {}) {
  const seen = new Map(), files = new Set([...BROWSER_FILES, ...(handed ? [path.basename(handed.runs)] : [])]);
  return {
    look(held, { but = null } = {}) {
      if (!handed) return;
      for (const id of held.standing()) { if (but && but.test(id.kind)) continue; let f = ''; try { f = exeOf(id.pid).replace(/ \(deleted\)$/, ''); } catch { continue; } if (files.has(path.basename(f))) seen.set(`${id.pid} ${id.starttime}`, f); }
    },
    say(ok) {
      if (!handed) return;
      const others = [...new Set(seen.values())].filter((f) => f !== handed.runs);
      ok(seen.size > 0 && others.length === 0, `THE BROWSER THAT ANSWERED is the one named from outside: ${handed.build} (${handed.runs}), by the file that each of the ${seen.size} browser processes this run held was running`, { others, seen: seen.size });
    },
  };
}
