'use strict';
/**
 * A PRESS THAT IS THE PERSON'S (the refactor, line C), for the doors that ask it, DOORS in scripts/test-own-press.mjs, and some rows of Settings (ROWS, below):
 * a plugin put in, updated or started, our own programs, a machine paired, a port, a folder or this VibeSpace put where others open it, a file of settings
 * and a long-lived token brought in. WHAT IT IS FOR: a slip, a mistaken caller, another site's page. It does not hold a script that has the sign-in: that
 * can start a job, and a job runs any command.
 * ONE question, src/write-origin.js ownerPageWhy (no token of any kind, and a request that the browser says is this page's), asked before anything is
 * done, so a refused one has changed nothing and started nothing. Taking such a thing back (an address no longer public, a token withdrawn, a pairing
 * taken apart, a plugin switched off or removed) is not asked: it only closes.
 * scripts/test-own-press.mjs runs the handler of each door that asks here, with the question and without it.
 */
const { ownerPageWhy } = require('../write-origin.js');

/** → true where a person on this page presses it; else it has answered 403. `what` = the act, as the words of a refusal begin */
function ownPress(req, res, what) {
  const why = ownerPageWhy(req); if (!why) return true;
  res.status(403).json({ error: `${what} is pressed by the person, on this VibeSpace's own page${why === 'bearer' ? ': no token presses it' : ''}. Nothing was done`, code: 'human_only', why });
  return false;
}
/** ROWS OF SETTINGS THAT ARE THE SAME ACTS UNDER ANOTHER NAME: by the address and the switch of the first two this VibeSpace installs its programs on every machine that
 *  it reaches by ssh, and has them dial that address; the third copies a sign-in to other machines; the last two send its records elsewhere. → is a row opened by this
 *  change: another address or token is given, or the switch goes on. Blank, off and the same again are not asked, but of the relay */
const text = (v) => String(v ?? '').trim(), given = (was, is) => text(is) !== '' && text(is) !== text(was), goesOn = (on) => (was, is) => on(is) && !on(was), moved = (was, is) => text(is === 0 ? '' : is) !== text(was === 0 ? '' : was);
const ROWS = Object.freeze({
  'agentd.publicUrl': given, 'telemetry.forwardUrl': given, 'telemetry.forwardToken': given,
  // THE RELAY, through which this VibeSpace and every port that is public are: changed, they all go another way, and machines dial the address it gives. Blank is a change too: it
  // goes back to the relay that the installation names, or to none
  'plugin.frp.serverAddr': moved, 'plugin.frp.serverPort': moved, 'plugin.frp.subDomainHost': moved,
  'agentd.autoGraduate': goesOn((v) => v !== false),   // on where nothing is stored, as its reader takes it (server.js)
  'accounts.shipSubscriptionToRemote': goesOn((v) => !!v),
});
const rowsOpened = (was, is) => Object.keys(ROWS).filter((k) => ROWS[k]((was || {})[k], (is || {})[k]));
/** …asked of a change of the settings as a whole: `was` what is stored, `is` what the write would leave */
function ownPressRows(req, res, was, is) { const rows = rowsOpened(was, is); return !rows.length || ownPress(req, res, `Setting ${rows.join(', ')}`); }
/** …and of a plugin's settings by the plugin's own door, which takes the same rows by their short names. A secret of its is no row of Settings: asked each time it is sent, blank too */
const SECRETS = Object.freeze({ 'plugin.frp.token': "Setting the relay's token" });
function ownPressPlugin(req, res, id, sent, was) {
  const rows = Object.fromEntries(Object.entries(sent).map(([k, v]) => [`plugin.${id}.${k}`, v])), secret = Object.keys(rows).find((k) => Object.hasOwn(SECRETS, k));
  return ownPressRows(req, res, was, { ...was, ...rows }) && (!secret || ownPress(req, res, SECRETS[secret]));
}
module.exports = { ownPress, ownPressRows, ownPressPlugin, rowsOpened, ROWS };
