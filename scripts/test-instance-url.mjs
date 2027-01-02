#!/usr/bin/env node
// This instance's own public address (2.367.0, owner: "端口映射的地方加入一个把
// 整个vibespace映射一个frp url的地方吧, 映射之后所有需要'本机url'的地方就默认使用
// 那个url, 但不要覆盖原来的设置, incase取消了映射直接回归原来的设置").
//
// The whole feature is a PRECEDENCE question, so that is what this suite is:
//   frp mapping (explicit) > agentd.publicUrl > VIBESPACE_PUBLIC_URL > null
// and unmapping must land EXACTLY back on the setting — which is only possible
// because publishing never writes it. An `auto` publish (a side effect of a
// remote agent install) is recorded but must NOT outrank the setting.
// Plus: one publisher of the frp proxy, a refusal when auth is off, and a
// republish on boot for a mapping the user asked for.
// §7–§8 (lane fleet-instance-publish, a fleet canary red 2026-10-20): THE RELAY READ — the relay's status through the
// manager's door, and THE CENSUS of the object server.js hands this module (every member it reads is on it — from
// 2.369.214 a `providerId` it never carried made every read throw, read as «not configured»; this suite's fake answered
// status() whatever the id, so it passed); a failed read NAMED; the lock's refusal; THE UNLOCK'S RE-TRY (one cycle).
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const { create } = require(path.join(REPO, 'src/server/instance-url.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// a fake frp plugin: records calls, mints a URL from the subdomain
function fakePlugins({ configured = true, fail: failPublish = false, vaultLocked = false, readThrows = null } = {}) {
  const calls = { publish: [], unpublish: [], selfDial: [] };
  const st = { fail: failPublish };   // flipped by a leg (the relay comes back)
  return {
    calls, st,
    // the manager's relay door (src/plugins.js relayStatus — whichever plugin declares 'relay'); it takes no id
    relayStatus: () => { if (readThrows) throw new Error(readThrows); return { configured, missing: configured || vaultLocked ? [] : ['serverAddr', 'token'], vaultLocked, subDomainHost: 'relay.example', selfDialSub: 'remembered' }; },
    frpPublish: async (name, port, opts) => {
      calls.publish.push({ name, port, opts });
      if (vaultLocked) throw Object.assign(new Error('the vault is locked — the relay token opens after the owner unlocks it with the second password (the relay does not start until then)'), { code: 'vault_locked' });
      if (st.fail) throw new Error('relay down');
      const sub = opts.preferSub || 'assigned';
      return { name, subdomain: sub, proto: 'http', url: `https://${sub}.relay.example/` };
    },
    frpUnpublish: async (name) => { calls.unpublish.push(name); },
    setSelfDialSub: (s) => { calls.selfDial.push(s); },
  };
}
const mk = (opts = {}) => {
  const dir = opts.dir || fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-'));
  const settings = opts.settings || {};
  const events = [];
  const iu = create({
    dataDir: dir, port: 3456, plugins: opts.plugins || fakePlugins(),
    serverSetting: (k) => settings[k],
    authEnabled: () => opts.auth !== false,
    broadcast: (m) => events.push(m),
    ...(opts.httpsUrl ? { httpsUrl: opts.httpsUrl } : {}),
  });
  return { iu, dir, settings, events };
};

// ── 1. precedence + the fallback that must survive ──
{
  const { iu, settings } = mk();
  process.env.VIBESPACE_PUBLIC_URL = '';
  ok('nothing configured ⇒ no URL (callers fall back to the asking browser)', iu.url() === null && iu.effective().source === null);
  process.env.VIBESPACE_PUBLIC_URL = 'http://from-env:3456/';
  ok('env is used when nothing else is set', iu.url() === 'http://from-env:3456' && iu.effective().source === 'env');
  settings['agentd.publicUrl'] = 'https://configured.example/';
  ok('the setting outranks env', iu.url() === 'https://configured.example' && iu.effective().source === 'setting');
  const r = await iu.publish({ sub: 'mybox' });
  ok('publish returns the relay URL', r.url === 'https://mybox.relay.example/', JSON.stringify(r));
  ok('THE POINT: the mapping outranks the setting', iu.url() === 'https://mybox.relay.example' && iu.effective().source === 'frp');
  ok('THE OTHER POINT: the setting was NOT overwritten', settings['agentd.publicUrl'] === 'https://configured.example/');
  await iu.unpublish();
  ok('unmapping lands exactly back on the setting', iu.url() === 'https://configured.example' && iu.effective().source === 'setting');
  delete settings['agentd.publicUrl'];
  ok('and with no setting, back to env', iu.url() === 'http://from-env:3456');
  process.env.VIBESPACE_PUBLIC_URL = '';
}

// ── 2. auto (side-effect) publishes are visible but do NOT repoint anything ──
{
  const { iu, settings } = mk();
  settings['agentd.publicUrl'] = 'https://configured.example';
  const u = await iu.ensurePublished();
  ok('ensurePublished mints a URL for the caller that needs a dial-back address', verdictOf(/^https:\/\/remembered\.relay\.example/.test(u)), u);
  ok('an AUTO publish does NOT outrank the setting (a side effect must not repoint share links)', iu.url() === 'https://configured.example' && iu.effective().source === 'setting');
  ok('but it IS recorded + shown', iu.status().published === true && iu.status().auto === true);
  const st = iu.status();
  ok('status names both addresses so the UI can explain itself', gateOf(st.url) && st.settingUrl === 'https://configured.example' && st.effectiveUrl === 'https://configured.example');
  // with NO setting at all, a live auto URL is still better than nothing
  delete settings['agentd.publicUrl'];
  ok('with nothing configured, the auto URL is used (source says so)', iu.url() === 'https://remembered.relay.example' && iu.effective().source === 'frp-auto');
}

// ── 2b. THE OPERATOR'S ADDRESS (B-f55a): what auto-graduation dials machines back to — the effective address only when the
// operator declared it (an explicit Publish, the setting, the env); never the hub's own https address nor an automatic relay
// publish (frp-auto). RED: the guard before B-f55a (an address, and not https) let the automatic relay address through.
{
  const oldGuard = (iu) => !!iu.url() && iu.effective().source !== 'https';
  process.env.VIBESPACE_PUBLIC_URL = '';
  const a = mk();
  ok('2b: nothing declared ⇒ no operator address', a.iu.operatorUrl() === null);
  await a.iu.ensurePublished();
  ok('2b: an AUTOMATIC relay publish alone is NOT the operator\'s address (frp-auto ⇒ null), though url() names it', a.iu.effective().source === 'frp-auto' && a.iu.url() === 'https://remembered.relay.example' && a.iu.operatorUrl() === null);
  ok('2b RED CONTROL: the guard before B-f55a passed that automatic relay address (the row\'s harm)', oldGuard(a.iu) === true);
  a.settings['agentd.publicUrl'] = 'https://configured.example/';
  ok('2b: the setting is the operator\'s address, over an auto publish', a.iu.operatorUrl() === 'https://configured.example');
  delete a.settings['agentd.publicUrl'];
  process.env.VIBESPACE_PUBLIC_URL = 'http://from-env:3456/';
  ok('2b: the env is the operator\'s address', a.iu.operatorUrl() === 'http://from-env:3456');
  process.env.VIBESPACE_PUBLIC_URL = '';
  await a.iu.publish({ sub: 'mybox' });
  ok('2b: an EXPLICIT Publish is the operator\'s address', a.iu.effective().source === 'frp' && a.iu.operatorUrl() === 'https://mybox.relay.example');
  const h = mk({ httpsUrl: () => 'https://hub.tail.example:3456/' });
  ok('2b: the hub\'s own https address is NOT the operator\'s address (and the old guard refused it too)', h.iu.effective().source === 'https' && h.iu.operatorUrl() === null && oldGuard(h.iu) === false);
}

// ── 3. one publisher, stable subdomain, second call is free ──
{
  const { iu } = mk();
  const p = iu.status();
  ok('the remembered self-dial subdomain is offered as the default', p.sub === 'remembered');
  await iu.publish({ sub: 'stable' });
  const before = iu.status().sub;
  await iu.unpublish();
  ok('unmapping KEEPS the subdomain so a remap lands on the same URL', iu.status().sub === before && before === 'stable');
  await iu.publish({});
  ok('remap reuses it', iu.url() === 'https://stable.relay.example');
}
{
  const pl = fakePlugins();
  const { iu } = mk({ plugins: pl });
  await iu.ensurePublished();
  await iu.ensurePublished();
  ok('a second ensurePublished does not re-publish (one relay proxy, one owner)', pl.calls.publish.length === 1);
  ok('it publishes THIS instance\'s own port under the shared proxy name', pl.calls.publish[0].port === 3456 && pl.calls.publish[0].name === 'vibespace-instance');
  ok('the subdomain is handed back to the plugin so other callers reuse it', verdictOf(pl.calls.selfDial.includes('remembered')));
}

// ── 4. refusals are loud and name the fix ──
{
  const { iu } = mk({ auth: false });
  let err = null;
  try { await iu.publish({}); } catch (e) { err = e.message; }
  ok('publishing with auth OFF is refused (it would be an open instance on the internet)', verdictOf(/password or single sign-on/i.test(err || '')), err);
  ok('and nothing was published', iu.status().published === false);
}
{
  const { iu } = mk({ plugins: fakePlugins({ configured: false }) });
  let err = null;
  try { await iu.publish({}); } catch (e) { err = e.message; }
  ok('no relay ⇒ refused, naming WHICH fields are missing', gateOf(/not configured/.test(err || '')) && verdictOf(/serverAddr/.test(err || '')), err);
}
{
  const { iu } = mk();
  let err = null;
  try { await iu.publish({ sub: 'Bad_Sub!' }); } catch (e) { err = e.message; }
  ok('a malformed subdomain is refused', verdictOf(/lowercase/.test(err || '')), err);
}

// ── 4b. NO SIGN-IN, NO PUBLIC ADDRESS (主开发 r19339): Publish always asked for a sign-in; a machine's pairing through the relay did not, and a start published again what a hub without a password still had ──
{
  const { anchored } = await import('./scratch.mjs'), { mutantCopies } = await import('./mutant-copy.mjs'), { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js')), { PortForwardManager } = require(path.join(REPO, 'src/port-forward.js'));
  const F = 'src/server/instance-url.js', IUS = fs.readFileSync(path.join(REPO, F), 'utf8'), M = mutantCopies('iurl-open', REPO), J = JSON.stringify, tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));
  const ASK = '    if (!authEnabled()) throw noSignIn();\n    if (!plugins)', HAND = '    if (!authEnabled()) throw noSignIn();   // r19339: nor is one that stands handed out\n', START = "    if (!authEnabled()) { if (!waitSaid) log('[instance-url] not published again: no sign-in is on'); waitSaid = waitsSignIn = true; return; }", sees = (t) => t.split(ASK).length === 2 && t.split(HAND).length === 2 && t.split(START).length === 2;
  ok('4b the anchors of its red copies stand once each', sees(IUS));
  const before = M.load(F, anchored(anchored(anchored(IUS, ASK, '    if (!plugins)', 'no question where all meet'), HAND, '', 'one that stands is handed out'), START, '', 'the start asks nothing'), 'nobody-is-asked').create;
  /** a hub over one data folder: its sign-in on or off by `on`, its real For-you list, a relay that counts */
  const hub = (make, state, { on = false, plugins = fakePlugins(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-open-')), todos = null } = {}) => {
    if (state) fs.writeFileSync(path.join(dir, 'instance-url.json'), J(state));
    const h = { on, plugins, dir, todos: todos || new UserTodoManager({ dataDir: dir, expirySweepMs: 0 }), said: [] };
    h.iu = make({ dataDir: dir, port: 3456, plugins, serverSetting: () => null, authEnabled: () => h.on, todos: () => h.todos, broadcast: () => { }, log: (m) => h.said.push(m) });
    h.items = (st) => h.todos.idsWhere((i) => i.sessionKey === 'instance-url' && (!st || i.status === st)); h.asked = () => [plugins.calls.publish.length, plugins.calls.unpublish.length]; return h;
  };
  const refusal = async (p) => { try { return { url: await p() }; } catch (e) { return { code: e.code, status: e.status, words: e.message }; } }, UP = { desired: true, sub: 'box', url: 'https://box.relay.example/' }, AUTO = { desired: false, auto: true, sub: 'box', url: 'https://box.relay.example/' };
  // a pairing through the relay
  const p0 = hub(create, null), p1 = hub(create, AUTO), pr = [await refusal(() => p0.iu.ensurePublished()), await refusal(() => p1.iu.ensurePublished())], q0 = hub(before, null), q1 = hub(before, AUTO), qr = [await refusal(() => q0.iu.ensurePublished()), await refusal(() => q1.iu.ensurePublished())];
  ok('4b a pairing through the relay while no sign-in is on is refused by name, the relay is asked nothing, and an address that stands is not handed out either', pr.every((r) => r.code === 'publish_no_sign_in' && r.status === 409) && J([p0.asked(), p1.asked()]) === '[[0,0],[0,0]]', J([pr, p0.asked()]));
  ok('4b RED (nobody is asked, as it was): the whole VibeSpace is at a public address, open', qr.every((r) => /^https:/.test(r.url || '')) && q0.asked()[0] === 1, J([qr, q0.asked()]));
  // a start that finds itself published, and no sign-in
  const s = hub(create, UP); s.iu.restore({ retries: 1, delayMs: 5, firstMs: 1 }); await tick(); const s1 = { asked: s.asked(), st: s.iu.status(), open: s.items('open').length };
  const r = hub(before, UP); r.iu.restore({ retries: 1, delayMs: 5, firstMs: 1 }); await tick();
  ok('4b a start without a sign-in publishes nothing again and takes nothing down; its row and one For-you item say that the address is open', J(s1.asked) === '[0,0]' && s1.st.open === true && s1.st.published === true && s1.open === 1 && s.said.filter((l) => /not published again/.test(l)).length === 1 && !s.said.join().includes('relay.example'), J([s1.asked, s1.st.open, s1.open, s.said]));
  ok('4b RED (the start asks nothing, as it was): it is published again', r.asked()[0] === 1, J(r.asked()));
  const again = hub(create, null, { dir: s.dir, todos: s.todos }); again.iu.restore({ firstMs: 1 }); const twice = s.items().length; s.todos.setStatus(s.items('open')[0], 'done', 'user'); const third = hub(create, null, { dir: s.dir, todos: s.todos }); third.iu.restore({ firstMs: 1 }); third.iu.signInMoved();
  ok('4b the next start says it no second time, and one that the person closed is not said again while it lasts', twice === 1 && s.items().length === 1 && s.items('open').length === 0, J([twice, s.items().length]));
  // the ways out: a sign-in, or the person's own unmapping
  const w = hub(create, UP); w.iu.restore({ retries: 1, delayMs: 5, firstMs: 1 }); const w0 = w.items('open').length; w.on = true; w.iu.signInMoved(); await tick();
  const u = hub(create, AUTO); u.iu.restore({ firstMs: 1 }); const u0 = [u.items('open').length, u.iu.status().open]; await u.iu.unpublish();
  ok('4b a sign-in that goes on closes the item, and what the start had not published is published then; the person\'s unmapping closes it too, and only that takes the address down', w0 === 1 && w.items('open').length === 0 && J(w.asked()) === '[1,0]' && w.iu.status().open === false && J(u0) === '[1,true]' && u.items('open').length === 0 && J(u.asked()) === '[0,1]' && u.iu.standing() === false, J([w0, w.asked(), u0, u.asked()]));
  // is it at a public address: asked by whoever takes the sign-in away (src/auth.js)
  let go; const slow = fakePlugins(), slowP = slow.frpPublish; slow.frpPublish = (...a) => new Promise((done) => { go = () => done(slowP(...a)); }); const o = hub(create, null, { on: true, plugins: slow }), was = o.iu.standing(), out = o.iu.publish({}); await tick(5); const during = o.iu.standing(); go(); await out; const down = hub(create, null, { on: true, plugins: fakePlugins({ fail: true }) }); await refusal(() => down.iu.publish({}));
  ok('4b whether it has a public address: no; yes from the instant a publish is out; no again where the relay refused', was === false && during === true && o.iu.standing() === true && down.iu.standing() === false, J([was, during, down.iu.standing()]));
  // a start that does not know yet whether a sign-in is on (a home folder on the network is still asked): closed until then
  const late = async (make, then) => { const h = hub(make, UP, { on: true }); h.unread = true; const iu = make({ dataDir: h.dir, port: 3456, plugins: h.plugins, serverSetting: () => null, authEnabled: () => h.unread || h.on, signInUnread: () => h.unread, todos: () => h.todos, broadcast: () => { }, log: () => { } }); iu.restore({ retries: 2, delayMs: 5, firstMs: 1 }); await tick(); const early = [h.asked()[0], h.items().length]; h.unread = false; h.on = then; iu.signInMoved(); await tick(); const r1 = [h.asked()[0], h.items('open').length, iu.status().error]; h.on = true; iu.signInMoved(); await tick(); return { early, r1, last: [h.asked()[0], h.items('open').length] }; };
  const lOff = await late(create, false), lOn = await late(create, true), lRed = await late(M.load(F, anchored(IUS, "    if (signInUnread()) { waitsSignIn = true; return; }", '', 'a start that does not know publishes'), 'not-known-is-on').create, false);
  ok('4b a start that does not know yet whether a sign-in is on publishes nothing, files nothing; when it knows, it publishes, or says that the address is open and waits for a sign-in', J(lOff) === J({ early: [0, 0], r1: [0, 1, null], last: [1, 0] }) && J(lOn) === J({ early: [0, 0], r1: [1, 0, null], last: [1, 0] }), J([lOff, lOn]));
  ok('4b RED (not known is taken for on): it is published before anybody knows', lRed.early[0] === 1, J(lRed));
  const row = hub(create, null), rowIu = create({ dataDir: row.dir, port: 3456, plugins: row.plugins, serverSetting: () => null, authEnabled: () => row.on, portAtRelay: () => row.port, todos: () => row.todos, broadcast: () => { }, log: () => { } }), rowSays = []; for (const at of [true, null, false]) { row.port = at; rowIu.noteOpen(); rowSays.push([row.items('open').length, rowIu.standing()]); }
  ok('4b VibeSpace\'s own port at a public address counts too: the notice is filed, stands while nobody can say, and closes when it is down', J(rowSays) === '[[1,true],[1,null],[0,false]]', J(rowSays));
  // the relay client's own start brings every file of its folder up again (src/plugins/frp.js leaveOut asks this): what stays out, and how it comes back
  const auto = async (make) => { const h = hub(make, AUTO), had = h.iu.leaveOut(), kept = JSON.parse(fs.readFileSync(path.join(h.dir, 'instance-url.json'), 'utf8')).waits; h.on = true; h.iu.signInMoved(); await tick(); const st = h.iu.status(); return { had, kept, asked: h.asked()[0], auto: st.auto, desired: st.desired, on: h.iu.leaveOut(), owes: JSON.parse(fs.readFileSync(path.join(h.dir, 'instance-url.json'), 'utf8')).waits }; };
  const aNow = await auto(create), aRed = await auto(M.load(F, anchored(IUS, 'if (state.url && !state.unpublishOwed && !state.waits) { state.waits = true; save(); emit(); }', '', 'left out and forgotten'), 'left-out-forgotten').create);
  ok('4b a relay client that starts while no sign-in is on is told to leave VibeSpace\'s own port out; the address that a pairing had asked for is published again when a sign-in is on, and stays a pairing\'s', J(aNow) === J({ had: { port: 3456, names: ['vibespace-instance'] }, kept: true, asked: 1, auto: true, desired: false, on: null }), J(aNow));
  ok('4b RED (left out and forgotten): the paired machines\' address never comes back', aRed.asked === 0, J(aRed));
  // r19363: what the client's start left out is down. It is nobody's effective address, and the pairing dialogs offer the publish again (the wiring's own line), whose press hears why
  const WL = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8').split('\n').filter((l) => l.includes('relayPublishable = !!(')), dialog = (iu, l = WL[0]) => new Function('instanceUrl', `let relay = null, relayPublishable = false, relayLeftOut = null; ${l}\n return [relay, relayPublishable, relayLeftOut];`)(iu);
  const left = async (make, state, l) => { const h = hub(make, state), told = [], was = h.iu.status(), d0 = dialog(h.iu, l); h.iu.onChange((s) => told.push(s.leftOut)); h.iu.leaveOut(); const st = h.iu.status(), out = [st.effectiveUrl, st.leftOut, st.published, st.open, h.iu.operatorUrl(), [...told], dialog(h.iu, l)]; h.on = true; h.iu.signInMoved(); await tick(); const b = h.iu.status(); return { was: [was.effectiveUrl, was.leftOut, d0], out, back: [b.effectiveUrl, b.leftOut] }; };
  const BOX = 'https://box.relay.example', AS = J({ was: [BOX, false, [BOX, false, null]], out: [null, true, true, true, null, [true], [null, true, BOX + '/']], back: [BOX, false] }), l1 = [J(await left(create, AUTO)), J(await left(create, UP))];
  ok('4b an address that the relay client was started without is down: nobody is given it, the pairing dialogs offer the publish again, the row hears of it, and it is still the person\'s to unmap; with a sign-in on it is back', WL.length === 1 && l1.every((x) => x === AS), J(l1));
  const l1r = [await left(M.load(F, anchored(IUS, 'const up = !!state.url && !leftOutNow();', 'const up = !!state.url;', 'handed out though left out'), 'left-out-handed-out').create, AUTO), await left(create, AUTO, WL[0].replace('(!st.published || st.leftOut)', '!st.published'))];
  ok('4b RED (it is handed out all the same, as it was): the dialogs offer a dead address and no publish; RED (the dialogs count it as published): they offer neither', J(l1r[0].out[6].slice(0, 2)) === J([BOX, false]) && J(l1r[1].out[6].slice(0, 2)) === '[null,false]', J(l1r.map((x) => x.out)));
  const setTo = hub(create, AUTO), withSet = create({ dataDir: setTo.dir, port: 3456, plugins: setTo.plugins, serverSetting: () => 'https://mine.example', authEnabled: () => false, broadcast: () => { }, log: () => { } }); withSet.leaveOut();
  ok('4b …and where Settings has an address, that one stands', withSet.effective().url === 'https://mine.example' && withSet.status().leftOut === true, J(withSet.effective()));
  const ROW = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-rail.js'), 'utf8'); ok('4b its row in Ports says that it is down now, not that whoever knows it gets in', ROW.split("st.leftOut ? tr('This address is down now:").length === 2 && ROW.split('&& !st.leftOut) {').length === 3);
  const owes = hub(create, { ...UP, desired: false, unpublishOwed: { code: 'relay_unanswered', since: 1 } }, { on: true }), bed = hub(create, null, { on: true }); fs.writeFileSync(path.join(bed.dir, 'instance-url.json'), '{"desired": tr'); const torn = hub(create, null, { on: true, dir: bed.dir });
  ok('4b a removal that the relay has not confirmed is said as owed, and a damaged file as unknown: never as «no address»', owes.iu.standing() === 'owed' && torn.iu.standing() === null, J([owes.iu.standing(), torn.iu.standing(), torn.iu.status().torn]));
  // an address the person took down, whose removal the relay had not confirmed when its client started anew: it never comes back
  const gone = async (make) => { const h = hub(make, { ...UP, desired: false, unpublishOwed: { code: 'relay_unanswered', since: 1 } }); h.iu.leaveOut(); h.iu.restore({ firstMs: 1 }); await tick(); h.on = true; h.iu.signInMoved(); await tick(); return [...h.asked(), h.iu.standing()]; };
  const goneNow = await gone(create), goneRed = await gone(M.load(F, anchored(anchored(IUS, 'if (state.url && !state.unpublishOwed && !state.waits) {', 'if (state.url && !state.waits) {', 'a removal owed is not asked'), 'delete state.unpublishOwed; delete state.waits; lost = false;', 'delete state.unpublishOwed;', 'a confirmed removal forgets nothing'), 'taken-down-comes-back').create);
  ok('4b an address that the person took down does not come back with the sign-in', J(goneNow) === '[0,1,false]' && goneRed[0] === 1, J([goneNow, goneRed]));
  // left out while the file could not be read: judged when it reads
  const late2 = async (make) => { const h = hub(make, null), f = path.join(h.dir, 'instance-url.json'), rf = fs.readFileSync, ra = fs.promises.readFile, no = () => Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); fs.writeFileSync(f, J(AUTO)); fs.readFileSync = function (q, ...a) { if (String(q) === f) throw no(); return rf.call(this, q, ...a); }; fs.promises.readFile = function (q, ...a) { return String(q) === f ? Promise.reject(no()) : ra.call(this, q, ...a); }; let iu, was; try { iu = make({ dataDir: h.dir, port: 3456, plugins: h.plugins, serverSetting: () => null, authEnabled: () => h.on, todos: () => h.todos, broadcast: () => { }, log: () => { } }); was = [iu.standing(), !!iu.leaveOut()]; } finally { fs.readFileSync = rf; fs.promises.readFile = ra; } await iu._hold.again(); h.on = true; iu.signInMoved(); await tick(); iu._hold.stop?.(); return J([was, h.asked()[0], iu.status().auto]); };
  const l2 = await late2(create), l2r = await late2(M.load(F, anchored(IUS, 'if (leftUnread && state.url && !state.unpublishOwed) { state.waits = true; save(); }', '', 'left out while unread, forgotten'), 'left-out-unread').create);
  ok('4b an address left out while its file could not be read comes back too, when the file reads and a sign-in is on', l2 === '[[null,true],1,true]' && l2r === '[[null,true],0,true]', J([l2, l2r]));
  // a damaged file: unknown where a relay is set up, until the relay has answered once; without a relay there is no address
  const noRelay = fakePlugins(); noRelay.relayStatus = () => ({ configured: false, missing: ['serverAddr'] }); const bare = hub(create, null, { on: true, dir: bed.dir, plugins: noRelay }); for (let i = 0; i < 200 && !(torn.iu.status().torn && bare.iu.status().torn); i++) await tick(25); const tornIs = [torn.iu.standing(), bare.iu.standing()]; await torn.iu.publish({}); tornIs.push(torn.iu.standing()); await torn.iu.unpublish(); tornIs.push(torn.iu.standing());
  ok('4b a damaged file: nobody can say while a relay is set up, until it has answered a publish or a removal; no address where there is no relay', J(tornIs) === '[null,false,true,false]', J(tornIs));
  const noRow = (plugins) => create({ dataDir: hub(create, null).dir, port: 3456, plugins, serverSetting: () => null, authEnabled: () => true, portAtRelay: () => null, broadcast: () => { }, log: () => { } }).standing();
  ok('4b …nor where the list of Ports was damaged: unknown while a relay is set up, no address where there is none (the password goes), but unknown again while a relay client still runs', noRow(fakePlugins()) === null && noRow(noRelay) === false && noRow({ ...noRelay, relayStatus: () => ({ configured: false, running: true }) }) === null, J([noRow(fakePlugins()), noRow(noRelay)]));
  const seen = hub(create, UP); seen.iu.restore({ firstMs: 1 }); seen.todos.setStatus(seen.items('open')[0], 'done', 'user'); seen.on = true; seen.iu.signInMoved(); await tick(); const mine = seen.items('done').length; seen.on = false; seen.iu.signInMoved();
  ok('4b a new episode is said again, though the person had closed the last one', mine === 1 && seen.items('open').length === 1, J([mine, seen.items('open').length]));
  // the hub hands all of it to one another: read as text, for no suite starts the whole hub over a relay
  const HANDS = [['server.js', ['auth.published = () => instanceUrl.standing()', 'auth.onSignInMoved = () => { instanceUrl.signInMoved(); portForwards.signInMoved(); }', 'signInUnread: () => auth.signInUnread', 'portAtRelay: () => portForwards.publishesHub()', 'portNames: () => portForwards.hubNames()', 'authEnabled: () => auth.enabled && !auth.signInUnread']], ['src/server/mounts-plugins-wiring.js', ['ownAddressOff: () => (instanceUrl && instanceUrl.leaveOut ? instanceUrl.leaveOut() : null)']]], missing = (cut = '') => HANDS.flatMap(([f, l]) => { const t = fs.readFileSync(path.join(REPO, f), 'utf8').split(cut || '\0').join(''); return l.filter((x) => t.split(x).length !== 2); });
  ok('4b the hub hands each question to who answers it, once each', missing().length === 0 && missing('auth.published = ').length === 1, J(missing()));
  // the port's own row in the Ports panel
  const PF = 'src/port-forward.js', PFS = fs.readFileSync(path.join(REPO, PF), 'utf8'), ports = async (Klass, on, rec = {}) => { const calls = []; const pf = new Klass({ hosts: { list: () => [], get: () => null }, dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-pf-')), broadcast: () => { }, log: () => { }, authEnabled: () => on, hubPort: 3456, plugins: { frpPublish: async (...a) => { calls.push(a); return { url: 'https://p.relay.example/', subdomain: 'p', proto: 'http' }; }, frpUnpublish: async () => { } } });
    const f = { id: 'pf-x', hostId: '__local__', remotePort: 3456, ...rec }; pf._state.forwards.push(f); pf._live.set(f.id, { server: null, sockets: new Set(), rec: { ...f, localPort: f.remotePort } }); pf._decideProto = async () => ({ proto: 'http', why: 'said' }); const said = await refusal(() => pf.publish(f.id, {})); const hubAt = pf.publishesHub(); f.publicUrl = 'https://p.relay.example/'; const back = await pf._republish(f); return { code: said.code || 'published', back, n: calls.length, hubAt }; };
  const own = await ports(PortForwardManager, false), lan = await ports(PortForwardManager, false, { targetHost: os.hostname() + '.local' }), other = await ports(PortForwardManager, false, { remotePort: 8080 }), signed = await ports(PortForwardManager, true), openPf = await ports(M.load(PF, anchored(PFS, '_hubOpen(rec) { return this._isHub(rec) && !this._authEnabled(); }', '_hubOpen(rec) { return false; }', 'a port row asks nothing'), 'a-port-row').PortForwardManager, false);
  ok('4b VibeSpace\'s own port as a row of Ports: refused too while no sign-in is on, by either address of this machine, and not published again by the hub; another port, and one with a sign-in on, as before', [own, lan].every((x) => x.code === 'publish_no_sign_in' && x.back === false && x.n === 0) && other.code === 'published' && other.hubAt === false && signed.code === 'published' && signed.back === true && signed.hubAt === true, J([own, lan, other, signed]));
  ok('4b RED (that row asks nothing): it is published', openPf.code === 'published' && openPf.n === 2, J(openPf));
  // that row's address while no sign-in is on: its protocol is not changed (that takes it down), and it comes back when one is on
  const rowBack = async (Klass) => { let on = false; const calls = [], pf = new Klass({ hosts: { list: () => [], get: () => null }, dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-pf-')), broadcast: () => { }, log: () => { }, authEnabled: () => on, hubPort: 3456, plugins: { frpPublish: async () => { calls.push('up'); return { url: 'https://p.relay.example/', subdomain: 'p', proto: 'http' }; }, frpUnpublish: async () => { calls.push('down'); } } }), f = { id: 'pf-x', hostId: '__local__', remotePort: 3456, publicUrl: 'https://p.relay.example/', publicProto: 'http' }; pf._state.forwards.push(f); pf._live.set(f.id, { server: null, sockets: new Set(), rec: { ...f, localPort: 3456 } }); pf._decideProto = async () => ({ proto: 'http', why: 'said' }); pf._replayed = true; const said = await refusal(() => pf.setProtoOverride(f.id, 'tcp')); const down = [said.code || null, calls.join(), f.publicUrl ? 'kept' : 'lost', f.protoOverride || null]; await pf._healSweep(); const why = /no sign-in is on/.test(f.error || ''); await pf.signInMoved(); const still = calls.filter((c) => c === 'up').length; on = true; await pf.signInMoved(); return J([down, why, still, calls.filter((c) => c === 'up').length, f.error || null]); };
  const rb = await rowBack(PortForwardManager), rbRed = await rowBack(M.load(PF, anchored(anchored(PFS, "    if (rec.publicUrl && this.plugins && this._hubOpen(rec)) throw this._noSignIn();   // r19339", '    // r19339', 'the protocol is changed'), 'for (const r of wait) this._healRetryAt.delete(r.id);', '', 'it waits for its sweep'), 'row-lost').PortForwardManager);
  ok('4b that row while no sign-in is on: its protocol is refused, for the change would take the address down; it comes back at once with the sign-in, and its words go', rb === J([['publish_no_sign_in', '', 'kept', null], true, 0, 1, null]), rb);
  ok('4b RED (neither is asked): the address is taken down, and nothing brings it back', /"lost"/.test(rbRed) && !rbRed.includes('publish_no_sign_in"'), rbRed);
  // a port row's publish still on its way: the sign-in must not go meanwhile
  const onWay = async (Klass) => { let go; const pf = new Klass({ hosts: { list: () => [], get: () => null }, dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-pf-')), broadcast: () => { }, log: () => { }, authEnabled: () => true, hubPort: 3456, plugins: { frpPublish: () => new Promise((r) => { go = () => r({ url: 'https://p.relay.example/', subdomain: 'p', proto: 'http' }); }), frpUnpublish: async () => { } } }); const f = { id: 'pf-x', hostId: '__local__', remotePort: 3456 }; pf._state.forwards.push(f); pf._live.set(f.id, { server: null, sockets: new Set(), rec: { ...f, localPort: 3456 } }); pf._decideProto = async () => ({ proto: 'http', why: 'said' }); const said = [pf.publishesHub()], p = pf.publish(f.id, {}); said.push(pf.publishesHub()); await tick(5); said.push(pf.publishesHub()); go(); await p; said.push(pf.publishesHub()); f.unpublishOwed = { code: 'x', since: 1 }; said.push(pf.publishesHub()); pf._state.forwards = [{ id: 'pf-orphan-x', hostId: null, orphan: true, publicName: 'pf-__local__-3456', unpublishOwed: { code: 'relay_orphan', since: 1 } }]; said.push(pf.publishesHub()); pf._state.forwards = []; said.push(pf.publishesHub()); pf._tornCopy = 'x'; said.push(pf.publishesHub()); return J(said); };
  const way = await onWay(PortForwardManager), wayRed = await onWay(M.load(PF, anchored(PFS, 'if (hub) this._hubOut = (this._hubOut || 0) + 1;', '', 'a publish on its way is not counted'), 'a-publish-out').PortForwardManager);
  ok('4b that row\'s publish counts from its first instant; a removal not confirmed is owed, a relay file whose row is gone too, and a damaged list is unknown', way === '[false,true,true,true,"owed","owed",false,null]', way);
  ok('4b RED (a publish on its way is not counted): no address is told of while it is being made', wayRed.startsWith('[false,false,false,true'), wayRed);
}

// ── 5. persistence + boot republish (a mapping the user asked for comes back) ──
{
  const { iu, dir } = mk();
  await iu.publish({ sub: 'persisted' });
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'instance-url.json'), 'utf-8'));
  ok('state persists (desired + subdomain + url)', raw.desired === true && raw.sub === 'persisted' && !!raw.url, JSON.stringify(raw));
  const pl = fakePlugins();
  const second = create({ dataDir: dir, port: 3456, plugins: pl, serverSetting: () => null, authEnabled: () => true, broadcast: () => { } });
  ok('a fresh process still knows it is mapped (frpc is its own process — the mapping usually outlives a restart)', second.status().desired === true && second.status().url === 'https://persisted.relay.example/');
  // a relay that is down must not lose the intent
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl2-'));
  fs.writeFileSync(path.join(dir2, 'instance-url.json'), JSON.stringify({ desired: true, sub: 'x', url: 'https://x.relay.example/' }));
  const third = create({ dataDir: dir2, port: 3456, plugins: fakePlugins({ fail: true }), serverSetting: () => null, authEnabled: () => true, broadcast: () => { } });
  // BOTH boots restore at once (lane fast-tier-ratchet): restore's first attempt is its own fixed 3 s boot delay, and the
  // two processes share nothing — waited one after another they slept 6.6 s of the suite's 6.6
  second.restore({ retries: 1, delayMs: 5 });
  third.restore({ retries: 1, delayMs: 5 });
  await sleep(3300);
  second.stop();
  third.stop();
  ok('restore republishes on boot, on the SAME subdomain', second.url() === 'https://persisted.relay.example', second.url());
  ok('a failed republish keeps the intent and SAYS why (no silent disappearance)', third.status().desired === true && verdictOf(/relay down/.test(third.status().error || '')), JSON.stringify(third.status()));
  ok('a failed republish does not erase the last known URL either (it may still be live)', third.status().url === 'https://x.relay.example/');
  fs.rmSync(dir2, { recursive: true, force: true });
}

// ── 6. wiring pins (the unstaged-wiring class) ──
{
  const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const sv = read('server.js');
  ok('server.js creates the resolver + registers its routes + restores on boot', gateOf(sv.includes("instance-url.js').create")) && gateOf(sv.includes('instanceUrl.registerRoutes(app)')) && verdictOf(sv.includes('instanceUrl.restore()')));
  ok('EVERY "this instance\'s URL" consumer goes through it', (sv.match(/instanceUrl\.url\(\)/g) || []).length >= 3, String((sv.match(/instanceUrl\.url\(\)/g) || []).length));
  ok('NEGATIVE: no consumer reads agentd.publicUrl inline any more', !/serverSetting\('agentd\.publicUrl'\)/.test(sv), 'server.js still has an inline read');
  const w = read('src/server/mounts-plugins-wiring.js');
  ok('the agent-install path no longer publishes the instance behind our back', !w.includes("frpPublish('vibespace-instance'") && (w.match(/instanceUrl\.ensurePublished\(\)/g) || []).length === 2);
  ok('and it resolves its base URL through the same resolver', gateOf(w.includes('instanceUrl?.url()')) && !/serverSetting\('agentd\.publicUrl'\)/.test(w));
  const rail = read('src/lib/sidebar-rail.js');
  ok('the Ports panel has the "This VibeSpace" row', gateOf(rail.includes('_renderInstanceUrlRow')) && verdictOf(rail.includes("tr('This VibeSpace')")));
  // lane ui-controls-and-bugs pick 1: the panel builds off-DOM through latestRender (the Ports panel was drawn twice) — the row goes into `out`
  ok('the row is rendered by the panel', verdictOf(rail.includes('await this._renderInstanceUrlRow(out, api, render)')));
  ok('the row hits the instance-url API both ways', gateOf(rail.includes("'/api/instance-url/publish', { method: 'DELETE' }")) && verdictOf(rail.includes("'/api/instance-url/publish', { method: 'POST'")));
  ok('the row SAYS what happens to the configured address', verdictOf(rail.includes('is kept and restored when you unmap')));
  for (const f of ['src/lib/i18n-zh.js', 'src/lib/i18n-ja.js']) ok(`${path.basename(f)} carries the new keys`, gateOf(read(f).includes("'This VibeSpace'")) && verdictOf(read(f).includes("'Mapped: {url}'")));
}

// ── 7. THE RELAY READ (lane fleet-instance-publish — a fleet canary red, 2026-10-20) ──
// A pod's boot restore refused «the frp relay is not configured on this instance» while frpc ran: every read was
// plugins.status(plugins.providerId?.('relay')) over the object server.js hands this module, which never carried
// providerId ⇒ status(undefined) threw «unknown plugin: undefined» and the catch said «not configured» — on every instance,
// from 2.369.214 (the publish button too). THE CENSUS: every member instance-url.js reads on `plugins` is a key of that
// object, and every key is a PluginManager method.
{
  const acorn = require('acorn');
  const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const parse = (src) => acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true });
  const walk = (n, fn) => { if (!n || typeof n.type !== 'string') return; fn(n); for (const v of Object.values(n)) { if (Array.isArray(v)) for (const c of v) walk(c, fn); else if (v && typeof v.type === 'string') walk(v, fn); } };
  /** the members instance-url.js reads on `plugins` (a call, an optional call, a bare read) */
  const readsOf = (src) => { const out = new Set(); walk(parse(src), (n) => { if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === 'plugins') out.add(n.property.name); }); return [...out].sort(); };
  /** the keys of the object server.js hands `require('./src/server/instance-url.js').create({ plugins })` — null: no such object */
  const handedOf = (src) => {
    let keys = null;
    walk(parse(src), (n) => {
      if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.property.name !== 'create') return;
      const o = n.callee.object;
      if (!(o.type === 'CallExpression' && o.callee.type === 'Identifier' && o.callee.name === 'require' && /instance-url\.js$/.test(String((o.arguments[0] || {}).value || '')))) return;
      const p = ((n.arguments[0] || {}).properties || []).find((q) => q.key && q.key.name === 'plugins');
      if (p && p.value.type === 'ObjectExpression') keys = p.value.properties.map((q) => q.key.name).sort();
    });
    return keys;
  };
  const judge = (iuSrc, svSrc) => { const handed = handedOf(svSrc) || []; return readsOf(iuSrc).filter((m) => !handed.includes(m)); };
  const IU = read('src/server/instance-url.js'), SV = read('server.js');
  const reads = readsOf(IU), handed = handedOf(SV);
  ok(`the census sees what it judges: instance-url reads ${reads.join(' · ')} on plugins; server.js hands ${handed ? handed.join(' · ') : 'NOTHING'}`, gateOf(reads.includes('relayStatus')) && gateOf(reads.includes('frpPublish')) && gateOf(Array.isArray(handed)) && handed.length >= 4, JSON.stringify({ reads, handed }));
  const missing = judge(IU, SV);
  ok('THE CENSUS: every member instance-url.js reads on `plugins` is on the object server.js hands it', missing.length === 0, missing.join(', '));
  const { PluginManager } = require(path.join(REPO, 'src/plugins.js'));
  const notPM = (handed || []).filter((k) => typeof PluginManager.prototype[k] !== 'function');
  ok('…and every key of that object is a PluginManager method (relayStatus = the relay\'s status, beside frpPublish / frpUnpublish / setSelfDialSub)', !!handed && notPM.length === 0, notPM.join(', '));
  // RED CONTROLS — the two lines 2.369.214–.330 shipped
  const iuBase = IU.replace(/  const frp = \(\) => \{[^\n]*\n/, "  const frp = () => { try { return plugins ? plugins.status(plugins.providerId?.('relay')) : null; } catch { return null; } };\n");
  const svBase = SV.replace('plugins: { relayStatus: () => plugins.relayStatus(), frpPublish:', 'plugins: { status: (id) => plugins.status(id), frpPublish:');
  const m1 = iuBase !== IU && svBase !== SV ? judge(iuBase, svBase) : null;
  ok('RED CONTROL the base (instance-url\'s providerId read over server.js\'s object of .214–.330) ⇒ the census names `providerId`', !!m1 && verdictOf(m1.includes('providerId')), m1 ? m1.join(', ') : 'the control did not apply');
  const m2 = svBase !== SV ? judge(IU, svBase) : null;
  ok('RED CONTROL the fixed read over the OLD object ⇒ the census names `relayStatus`', !!m2 && verdictOf(m2.includes('relayStatus')), m2 ? m2.join(', ') : 'the control did not apply');
}
{
  // a relay read that FAILED is named — never «not configured» (that swallow hid the red above for 15 days)
  const { iu } = mk({ plugins: fakePlugins({ readThrows: 'unknown plugin: undefined' }) });
  let err = null; try { await iu.publish({}); } catch (e) { err = e.message; }
  ok('a relay read that THROWS is refused BY NAME (what the read said), never «not configured»', gateOf(/could not be read \(unknown plugin: undefined\)/.test(err || '')) && !/not configured/.test(err || ''), err);
  ok('…and the panel\'s status carries it (frpReadError), frpConfigured false', iu.status().frpReadError === 'unknown plugin: undefined' && iu.status().frpConfigured === false, JSON.stringify(iu.status()));
}
{
  // the relay's only key SEALED in a LOCKED vault: the publish reaches the plugin, whose refusal names the lock
  const pl = fakePlugins({ configured: false, vaultLocked: true });
  const { iu } = mk({ plugins: pl });
  let err = null; try { await iu.publish({}); } catch (e) { err = e.message; }
  ok('the vault LOCKED holding the relay\'s only key: the plugin\'s own refusal (it names the lock), not «not configured»', gateOf(/vault is locked/.test(err || '')) && pl.calls.publish.length === 1, err);
}

// ── 8. THE UNLOCK'S RE-TRY (lane fleet-instance-publish, the second half) — the vault's unlock calls restore({ ifFailed }):
// a cycle waiting on its timer has its next try pulled forward; none running ⇒ ONE new cycle; nothing failed ⇒ nothing ──
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl3-'));
  fs.writeFileSync(path.join(dir, 'instance-url.json'), JSON.stringify({ desired: true, sub: 'podx' }));
  const pl = fakePlugins({ fail: true });
  const iu = create({ dataDir: dir, port: 3456, plugins: pl, serverSetting: () => null, authEnabled: () => true, broadcast: () => { } });
  iu.restore({ ifFailed: true, firstMs: 5 });
  await sleep(40);
  ok('restore({ ifFailed }) with no failure on record tries nothing (a mapping that came back is left alone)', pl.calls.publish.length === 0);
  iu.restore({ retries: 2, delayMs: 60000, firstMs: 5 });
  await sleep(40);
  ok('the boot\'s cycle: its first try failed and SAYS why; the next waits (60 s here)', pl.calls.publish.length === 1 && verdictOf(/relay down/.test(iu.status().error || '')), String(pl.calls.publish.length));
  iu.restore({ ifFailed: true, firstMs: 5 });   // an unlock, the relay still down
  await sleep(60);
  ok('an unlock PULLS the waiting try forward (now, not in 60 s) — the cycle\'s own budget: its last try spent, no timer left (bounded)', pl.calls.publish.length === 2, String(pl.calls.publish.length));
  pl.st.fail = false;
  await sleep(40);
  ok('…and nothing tries again by itself', pl.calls.publish.length === 2);
  iu.restore({ ifFailed: true, firstMs: 5 });   // the next unlock, the relay back
  await sleep(60);
  ok('the next unlock (no cycle running) starts ONE new cycle — republished, the error cleared', pl.calls.publish.length === 3 && iu.url() === 'https://podx.relay.example' && !iu.status().error, JSON.stringify(iu.status()));
  iu.stop();
  const w = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok('the vault\'s unlock calls it (mounts-plugins-wiring.js, beside mounts\' own restore after the unlock)', verdictOf(/^vault\.onUnlock\(\(\) => \{ try \{ instanceUrl\?\.restore\?\.\(\{ ifFailed: true \}\); \}/m.test(w)));
  fs.rmSync(dir, { recursive: true, force: true });
}
// ── r3009 (B-f276 family, lane bl-machines-a): THE STORE-READ LAW for instance-url.json. A read that FAILS (a PLACED refusal of the
// read call: EIO, a made-up address) is never «not published»: an agent install's ensurePublished — the store's ordinary next write —
// writes NOTHING over the file and mints no new address; a person's Publish / Unpublish is refused BY NAME; the status says why ──
{
  const sdir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-hold-')), sfile = path.join(sdir, 'instance-url.json');
  fs.writeFileSync(sfile, JSON.stringify({ desired: true, auto: false, sub: 'kept-box', url: 'https://kept-box.relay.example.test/', proto: 'https' }, null, 2));
  const pl0 = fakePlugins(); let relayAsks = 0; const pl = { ...pl0, frpPublish: async (...a) => { relayAsks++; return pl0.frpPublish(...a); } };   // r3174: the relay stand-in counts what it is asked
  const before = fs.readFileSync(sfile, 'utf8'), realRead = fs.readFileSync;
  fs.readFileSync = function (q, ...a) { if (String(q) === sfile) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return realRead.call(this, q, ...a); };
  let held = null; try { held = create({ dataDir: sdir, port: 3456, plugins: pl, serverSetting: () => null, authEnabled: () => true, broadcast: () => { } }); } finally { fs.readFileSync = realRead; }
  if (held._hold && held._hold.stop) held._hold.stop();   // the hold's own re-read ladder stays out of this scene (its law is the helper's)
  let ensured = null, ensureErr = null; try { ensured = await held.ensurePublished(); } catch (e) { ensureErr = e; }
  let pubErr = null; try { await held.publish({ sub: 'another' }); } catch (e) { pubErr = e; }
  let unpubErr = null; try { await held.unpublish(); } catch (e) { unpubErr = e; }
  const after = fs.readFileSync(sfile, 'utf8'), st = held.status();
  ok('r3009: instance-url.json read FAILED (a placed EIO) — an agent install\'s ensurePublished, a Publish and an Unpublish write NOTHING over it: the person\'s address survives', after === before, after.slice(0, 240));
  ok('r3009 / r3174: …a Publish, an Unpublish AND ensurePublished are refused BY NAME (503 instance_url_unread) — the relay is asked for nothing — and the status says why', !!pubErr && pubErr.status === 503 && pubErr.code === 'instance_url_unread' && !!unpubErr && unpubErr.code === 'instance_url_unread' && ensured === null && !!ensureErr && ensureErr.code === 'instance_url_unread' && ensureErr.status === 503 && relayAsks === 0 && verdictOf(/could not be read/.test(String(st.held || ''))), JSON.stringify({ pub: pubErr && pubErr.message, unpub: unpubErr && unpubErr.code, ensured, ensureErr: ensureErr && ensureErr.message, held: st.held }));
  fs.rmSync(sdir, { recursive: true, force: true });
}
// r3104: TORN instance-url.json — its bytes kept aside once (the helper), it starts as not published, and the status NAMES the copy
// for the Ports panel («the publish setting was damaged; its damaged bytes are kept beside it as <name>» — never «restore it»)
{
  const tdir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-torn-')), TORN = '{"desired": true, "sub": "kept-bo';
  fs.writeFileSync(path.join(tdir, 'instance-url.json'), TORN);
  const tt = create({ dataDir: tdir, port: 3456, plugins: fakePlugins(), serverSetting: () => null, authEnabled: () => true, broadcast: () => { } });
  const t0 = Date.now(); while (!tt.status().torn && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 25));
  const st = tt.status(), copy = st.torn;
  const copyOk = !!copy && fs.existsSync(path.join(tdir, copy)) && fs.readFileSync(path.join(tdir, copy), 'utf8') === TORN;
  ok('r3104: torn instance-url.json — its bytes kept aside once, it starts as not published, and the status names the copy for the panel', gateOf(copyOk) && gateOf(/^instance-url\.json\.corrupt-/.test(copy)) && st.published === false && !st.held, JSON.stringify({ copy, published: st.published, held: st.held }));
  if (tt._hold && tt._hold.stop) tt._hold.stop();
  fs.rmSync(tdir, { recursive: true, force: true });
}
// ── r3174 (round wgr2jhoz9): (1) THE PAIRING ROAD (src/server/mounts-plugins-wiring.js, a pairing through the relay) — its own
// try / catch lifted and driven: the setting held ⇒ refused by name (503 instance_url_unread, the hold's words), NOTHING minted (no
// base); RED: the release's catch (the wrong advice «is the frp plugin installed», 400). (2) the STRONGER restore ask is kept: a start's
// ask, then the vault unlock's «only if it failed», then the lift — the relay IS asked; RED: the old line (the later ask replaced it) ──
{
  const W8 = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const i0 = W8.indexOf("      try {\n        relayUrl = String(await instanceUrl.ensurePublished())"), i1 = i0 >= 0 ? W8.indexOf('\n    } else {', i0) : -1;
  const block = i0 >= 0 && i1 > i0 ? W8.slice(i0, i1) : '';
  const pairing = (body, iu) => new Promise((resolve) => {
    const res = { status(c) { this.c = c; return this; }, json(b) { resolve({ c: this.c, b, base: null }); } };
    new Function('instanceUrl', 'res', `return (async () => { let relayUrl = null, base = null; ${body}\n return { base }; })();`)(iu, res).then((r) => { if (r) resolve({ c: null, b: null, base: r.base }); }, (e) => resolve({ threw: String(e && e.message) }));
  });
  const refusal = Object.assign(new Error('publishing this VibeSpace for a machine: instance-url.json in VibeSpace\'s data folder could not be read (EIO)'), { code: 'instance_url_unread', status: 503 });
  const heldIu = { ensurePublished: async () => { throw refusal; } };
  const pNow = block ? await pairing(block, heldIu) : { missing: true };
  const LINE = "        if (e && e.code === 'instance_url_unread') return res.status(503).json({ error: e.message, code: e.code });   // r3174: the publish setting is held — refused by name, nothing minted\n";
  const { anchored: anch8 } = await import('./scratch.mjs');
  const pRed = block && block.split(LINE).length === 2 ? await pairing(anch8(block, LINE, '', 'release-catch'), heldIu) : null;
  ok('r3174: the pairing road while the publish setting is held — refused by name (503 instance_url_unread, the hold\'s words), nothing minted', !!block && pNow.c === 503 && gateOf(pNow.b) && pNow.b.code === 'instance_url_unread' && gateOf(/could not be read/.test(String(pNow.b.error))) && !pNow.base, JSON.stringify(pNow));
  ok('RED CONTROL r3174: the release\'s catch (in a lifted copy) answers 400 with the wrong advice («is the frp plugin installed»)', !!pRed && pRed.c === 400 && verdictOf(/frp plugin/.test(String(pRed.b && pRed.b.error))), JSON.stringify(pRed));
  // r19339: …and refused by name where no sign-in is on, nothing minted; RED: without its line the pairing dialog is told to look at the plugin
  const NOSIGN = Object.assign(new Error('publishing the whole instance would expose it to the internet with NO login'), { code: 'publish_no_sign_in', status: 409 }), SIGNLINE = "        if (e && e.code === 'publish_no_sign_in') return res.status(409).json({ error: e.message, code: e.code });   // r19339: no sign-in is on — refused by name, nothing minted\n", noIu = { ensurePublished: async () => { throw NOSIGN; } };
  const sNow = block ? await pairing(block, noIu) : { missing: true }, sRed = block && block.split(SIGNLINE).length === 2 ? await pairing(anch8(block, SIGNLINE, '', 'not-named'), noIu) : null;
  ok('r19339: the pairing road while no sign-in is on answers 409 publish_no_sign_in, nothing minted', sNow.c === 409 && !!sNow.b && sNow.b.code === 'publish_no_sign_in' && !sNow.base, JSON.stringify(sNow));
  ok('RED r19339 (its line cut, in a lifted copy): 400, and the advice is about the plugin', !!sRed && sRed.c === 400 && !!sRed.b && sRed.b.code === 'relay_unpublished', JSON.stringify(sRed));
  // (2) the stronger restore ask
  const runAsk = async (createFn) => {
    const dir9 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-iurl-ask-')), f9 = path.join(dir9, 'instance-url.json');
    fs.writeFileSync(f9, JSON.stringify({ desired: true, sub: 'kept-box', url: 'https://kept-box.relay.example.test/' }));
    const p0 = fakePlugins(); let asks = 0; const pl9 = { ...p0, frpPublish: async (...a) => { asks++; return p0.frpPublish(...a); } };
    const realRead = fs.readFileSync;
    fs.readFileSync = function (q, ...a) { if (String(q) === f9) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return realRead.call(this, q, ...a); };
    let iu9 = null; try { iu9 = createFn({ dataDir: dir9, port: 3456, plugins: pl9, serverSetting: () => null, authEnabled: () => true, broadcast: () => { } }); } finally { fs.readFileSync = realRead; }
    iu9.restore({ retries: 1, delayMs: 5, firstMs: 5 });   // the start's ask
    iu9.restore({ ifFailed: true, retries: 1, delayMs: 5, firstMs: 5 });   // the vault unlock's, while still held
    if (iu9._hold && iu9._hold.again) await iu9._hold.again().catch(() => false);   // the LIFT
    await new Promise((r) => setTimeout(r, 300));
    try { iu9.stop && iu9.stop(); } catch { }
    fs.rmSync(dir9, { recursive: true, force: true });
    return asks;
  };
  const askNow = await runAsk(create);
  const IU = fs.readFileSync(path.join(REPO, 'src/server/instance-url.js'), 'utf8');
  const STRONG = 'restoreAsked = restoreAsked && !restoreAsked.ifFailed ? restoreAsked : { retries, delayMs, firstMs, ifFailed };';
  let askRed = null;
  if (IU.split(STRONG).length === 2) { const { mutantCopies } = await import('./mutant-copy.mjs'); const M9 = mutantCopies('iurl-ask', REPO); askRed = await runAsk(M9.load('src/server/instance-url.js', anch8(IU, STRONG, 'restoreAsked = { retries, delayMs, firstMs, ifFailed };', 'ask-replaced'), 'ask-replaced').create); }
  ok(`r3174: a restore asked at the start while held, then the vault unlock's «only if it failed», then the lift — the stronger ask is kept: the relay is asked (${askNow})`, askNow >= 1, `relay asks ${askNow}`);
  ok(`RED CONTROL r3174: the later ask replacing the first (in a copy) — at the lift nothing is asserted again (${askRed} relay asks)`, askRed === 0, `relay asks ${askRed}`);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
