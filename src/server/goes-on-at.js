'use strict';
/**
 * WHEN A CONVERSATION THAT RESTS GOES ON BY AN APPOINTMENT OF ITS OWN (主开发 r19946: «休息 · 今晚十点接着做»; of five people who read a sample, three saw «at rest» right under «I do it at ten tonight» and feared that it had forgotten). Read from the jobs alone, never out of what was said: one that it set for one hour, once, and that will run.
 * One that runs again and again is no appointment: a look every five minutes would stand there as a promise. Nor is one of which the conversation will not hear: a script that ran well is told to nobody, unless it was asked to (`--notify-ok`), and with the notices off nothing wakes it at that hour.
 */
const { spawnTaskOf } = require('../job-model.js');
const HOLD = require('./groups-hold.js');
const KEEPS_MS = 1000;   // all conversations are asked about in one telling: the jobs are gone through once for them

/** does its run reach the conversation that set it? `jm`: the engine, which knows whether the notices of that job are on */
const comes = (jm, j) => ((j.action && j.action.type === 'notify') || j.notifyOk === true || spawnTaskOf(j).notifyOk === true) && (typeof jm.notifyPreview !== 'function' || (jm.notifyPreview(j) || {}).enabled === true);
/** `getJobs()`: the jobs engine, null while it is not up → (conversation id) → ms | null */
function over({ getJobs = () => null, now = () => Date.now() } = {}) {
  let read = -Infinity, at = new Map();
  return (cid) => {
    const t = now(); if (!(t - read >= 0 && t - read < KEEPS_MS)) { read = t; at = new Map(); const jm = getJobs(), list = jm && jm.ready && jm.jobs ? [...jm.jobs.values()].filter((j) => j && j.kind === 'cron' && j.desiredUp === true && j.schedule && j.schedule.at && Number(j.nextFireAt) > t && comes(jm, j)) : [], whose = list.length ? HOLD.ownersOf(list) : []; for (const [i, j] of list.entries()) if (whose[i] && !(at.get(whose[i]) <= j.nextFireAt)) at.set(whose[i], Number(j.nextFireAt)); }
    const next = at.get(cid); return next > t ? next : null;
  };
}
module.exports = { over, KEEPS_MS };
