#!/usr/bin/env node
// src/lib/stray-workers.js (PURE over a stand-in of navigator.serviceWorker): of the workers a browser has for this address, the page sends away those that were
// installed from a mounted service and answer for more than its mount, and no other. RED: the rule by reach alone, which takes a published page's own worker too;
// and no rule, which leaves them.
import './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { isStray, sendStrayWorkersAway } from '../src/lib/stray-workers.js';
const { ok, report } = checker({ whole: true }), B = 'https://here.example';
const reg = (script, scope, state = 'active') => ({ scope: B + scope, [state]: { scriptURL: B + script }, gone: false, async unregister() { this.gone = true; return true; } });
const WORLD = () => ({ stray: [reg('/svc/home/static/worker.js', '/'), reg('/svc/home/worker.js', '/svc/'), reg('/svc/home/worker.js', '/svc/other/'), reg('/svc/home/worker.js', '/svc/home2/'), reg('/svc/home/worker.js?v=2', '/', 'waiting'), reg('/svc/home/worker.js', '/p/', 'installing')],
  stays: [reg('/svc/home/static/worker.js', '/svc/home/'), reg('/svc/home/worker.js', '/svc/home/app/'), reg('/p/sw.js', '/p/'), reg('/svc.js', '/'), { scope: `${B}/` }] });
const run = async (fn) => { const w = WORLD(), n = await fn(() => ({ getRegistrations: async () => [...w.stays, ...w.stray] })); return { n, left: w.stray.filter((r) => !r.gone).map((r) => r.scope), taken: w.stays.filter((r) => r.gone).map((r) => r.scope) }; };
const r = await run(sendStrayWorkersAway);
ok(r.n === 6 && r.left.length === 0, 'each of the six that answer beyond their mount is sent away: the whole address, all mounts, another mount, one whose name begins the same, one that waits, one that is being installed', [JSON.stringify(r)]);
ok(r.taken.length === 0, "and none that stands in its place: a service's own, one deeper in its mount, a published page's, one of no mount, one with no script", r.taken);
const closed = () => { throw new Error("SecurityError: Failed to read the 'serviceWorker' property"); }, tries = [() => undefined, () => ({}), () => ({ getRegistrations: async () => { throw new Error('SecurityError'); } }), closed];
ok((await Promise.all(tries.map((f) => sendStrayWorkersAway(f).catch((e) => e)))).every((n) => n === 0), 'a browser that has none, one that will not say, and a closed frame where the reading alone throws: nothing of the page stops');
ok(/sendStrayWorkersAway\(\(\) => navigator\.serviceWorker\)/.test(fs.readFileSync(new URL('../src/client.js', import.meta.url), 'utf8')), 'the page hands it over unread');
const byReach = await run(async (of) => { for (const x of await of().getRegistrations()) if (!/^\/svc\/[^/]+\//.test(new URL(x.scope).pathname) && x.unregister) await x.unregister(); return 0; });
ok(byReach.taken.includes(`${B}/p/`) && byReach.left.includes(`${B}/svc/other/`), "RED (the rule by reach alone): a published page's own worker is taken, and one that answers for another mount is left", [JSON.stringify(byReach)]);
ok(isStray({ scope: `${B}/`, active: { scriptURL: 'not an address' } }) === false && isStray(null) === false, 'what cannot be read is left alone');
report();
