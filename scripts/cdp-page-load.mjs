// THE ONE PAGE LOAD (B-1217 member 13, lane lg-leak-census, 2026-11-20). A heavy chrome suite that navigates its tab to the app
// waits for the NEW document's app to boot. Ten suites carried one copy of a load helper that did it wrong: `Page.navigate`, then a
// poll for `!!(window.app && app.ready)` that swallows its own timeout and is never checked, then a bare
// `Runtime.evaluate('app.ready.then(…)')`. The poll could be answered by the OLD document (it still has its app) before the
// navigation committed, or run out unseen; the bare evaluate then landed in a new document whose boot had not run — «page threw:
// ReferenceError: app is not defined» (hosted run 44786427248, test-foryou-honest-chrome, red then green; placed by the
// coordinator's readers). No page code reads the bare name: only a harness evaluates in that gap.
//
// THE LAW: a page load does not end until the NEW document has booted. `loadPage` ties its wait to the navigation it started —
// the loader `Page.navigate` returned must be the frame's committed loader (`Page.getFrameTree`) — and, as a belt, the old document
// is MARKED before the navigate (a property only it carries), so no answer from it ever counts. A wait that runs out is a NAMED
// red — «the app never booted in N s …», with what the last ask saw — never a later ReferenceError and never a longer timeout. A
// failed navigation (`errorText`) is a named red at once.
//
//   loadPage(call, url, { boot, settle, bootMs = 30000, everyMs = 150, fatal, who, sleep, now }) → { ms, asks, loaderId }
//   afterNavigation(call, act, { …the same, what }) → the same, for a navigation the PAGE makes (act starts it; the mark ties the wait)
//     call(method, params) → the CDP RESULT object (it throws on a protocol error) — the suite's own sender (one whose sender
//       answers the whole message passes a two-line adapter); boot = the boot test (APP_BOOTED); settle = what it awaits once the
//       boot test holds (APP_READY, awaitPromise); fatal(e) → true for an error that must end the wait at once (a dead page);
//       sleep / now injectable (the fast legs drive a fake page with no wall time).
//
// test-ci-gate §2m pins it: the old shape (an unchecked wait for window.app followed by a bare read of app) is found by the tree
// (oldAppWaits over acorn) and is red by name outside its named debt rows; the helper's legs run a fake page over node:vm (the old
// document answering first, a commit that never comes, a failed navigation, a same-document navigation) with the old helper's own
// shape as the RED CONTROL (it throws the hosted ReferenceError on the same fake).
//
// THE SETTLED OPTION (主开发 r14973, lane bl-tests-chrome — a NAMED option, never a default): loadPage(call, url, { settled: {
// ceilingMs, where?, log? } }) loads exactly as below, then awaits THE BOOT'S SETTLED FACTS — scripts/joint-step.mjs bootSettled, the
// one copy: the restore ended, the phone's back-guard sentinel and first screen, the sidebar and the main wrapper still, the history the
// same twice a turn of the page apart — bounded by the ceiling THE CALLER names (the fixed sleep it stands for; none named is a named
// error before anything navigates). A ceiling reached is ONE line by name («· after a boot (where): its facts did not settle within
// the N ms ceiling — …»), never silent, and the load goes on; the answer carries `settled: true | false`. A caller that passes no
// `settled` runs the very lines it ran before (the option is one added branch at loadPage's head). No suite takes it in the unit
// that adds it: each suite moves in its own cut, its old sleep its ceiling (17 suites write such a sleep after the loading screen).
import { bootSettled } from './joint-step.mjs';

export const APP_BOOTED = '!!(window.app && app.ready)';
export const APP_READY = 'app.ready.then(() => true)';
export const LOAD_MARK = '__vsOldDocument';

const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));
const short = (x) => (x ? String(x).slice(0, 8) : 'none');
const thrown = (r) => { const d = r && r.exceptionDetails; return d ? String((d.exception && d.exception.description) || d.text || 'an exception').split('\n')[0].slice(0, 160) : ''; };
const named = (msg) => Object.assign(new Error(msg), { loadPageNamed: true });
let marks = 0;

async function untilBooted(call, { mark, loaderId, boot, settle, bootMs, everyMs, fatal, sleep, now, who, what }) {
  const fresh = `(window.${LOAD_MARK} !== ${JSON.stringify(mark)})`;
  const t0 = now();
  let seen = 'nothing answered yet', asks = 0;
  for (;;) {
    asks++;
    try {
      const cur = loaderId ? (((await call('Page.getFrameTree', {})) || {}).frameTree || {}).frame?.loaderId || null : null;
      if (loaderId && cur !== loaderId) seen = `the old document still answers (the frame's loader ${short(cur)}, the navigation's ${short(loaderId)}: not committed)`;
      else {
        const r = await call('Runtime.evaluate', { expression: `${fresh} && (${boot})`, returnByValue: true });
        if (r && r.exceptionDetails) seen = `the boot test threw (${thrown(r)})`;
        else if (r && r.result && r.result.value === true) {
          const s = await call('Runtime.evaluate', { expression: `${fresh} && (${settle})`, awaitPromise: true, returnByValue: true });
          if (s && s.exceptionDetails) throw named(`${who}: the new document's app booted ${what}, then its ready step threw: ${thrown(s)}`);
          if (s && s.result && s.result.value === true) return { ms: now() - t0, asks, loaderId: loaderId || null };
          seen = 'the document changed again under the ready step';
        } else seen = loaderId ? 'the new document has committed; its app has not booted yet' : 'no new document has booted yet (the old one carries the mark)';
      }
    } catch (e) {
      if (e && e.loadPageNamed) throw e;
      if (fatal(e)) throw e;
      seen = `an ask failed: ${String((e && e.message) || e).split('\n')[0].slice(0, 160)}`;
    }
    if (now() - t0 >= bootMs) throw named(`${who}: the app never booted in ${Math.round(bootMs / 1000)} s ${what} — last seen: ${seen} (${asks} ask(s))`);
    await sleep(everyMs);
  }
}

const DEFAULTS = { boot: APP_BOOTED, settle: APP_READY, bootMs: 30000, everyMs: 150, fatal: () => false, sleep: realSleep, now: Date.now };
/** Mark the document that answers now: a property only it carries, so no answer from it ever counts as the new one's.
 *  → { mark, failed } — `failed` = why the mark could not be set (null when it was): loadPage still has the loader to tie its
 *  wait to, afterNavigation has nothing else (the round wes858b0x's should: there it is a named red, never swallowed). */
async function markOld(call, o) {
  const mark = `vs-load-${process.pid}-${++marks}-${o.now().toString(36)}`;
  let failed = null;
  try {
    const r = await call('Runtime.evaluate', { expression: `(() => { window.${LOAD_MARK} = ${JSON.stringify(mark)}; return true; })()`, returnByValue: true });
    if (r && r.exceptionDetails) failed = `the mark threw (${thrown(r)})`;
  } catch (e) { if (o.fatal(e)) throw e; failed = `the mark's ask failed: ${String((e && e.message) || e).split('\n')[0].slice(0, 160)}`; }
  return { mark, failed };
}
/** The caller's options over the defaults — a key passed as undefined keeps its default (the round's should). */
const optsOf = (who, opts) => ({ ...DEFAULTS, who, ...Object.fromEntries(Object.entries(opts || {}).filter(([, v]) => v !== undefined)) });

/** THE SETTLED OPTION (see the head): the load below with the option taken out, then the boot's settled facts, bounded by the
 *  caller's own ceiling — a ceiling not named is a named error before anything navigates. → the load's answer + `settled`. */
async function loadPageSettled(call, url, opts) {
  const { settled, ...rest } = opts;
  const ceiling = settled && typeof settled === 'object' ? Number(settled.ceilingMs) : NaN;
  if (!(ceiling > 0)) throw named(`loadPage: the settled option needs the caller's own ceiling — settled.ceilingMs, the fixed sleep it stands for (got ${JSON.stringify(settled)}); nothing was navigated`);
  const booted = await loadPage(call, url, rest);   // the very road a caller with no option runs
  const o = optsOf('loadPage', rest);
  const evalJs = async (expression) => { const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r && r.exceptionDetails) throw new Error(`page threw: ${thrown(r)}`); return r && r.result ? r.result.value : undefined; };
  const ok = await bootSettled({ evalJs, sleep: o.sleep, now: o.now, ceiling, where: settled.where || `${o.who} ${url}`, log: settled.log || console.log });
  return { ...booted, settled: ok };
}

/** Navigate to `url` and wait for THAT navigation's document to boot (see the head). */
export async function loadPage(call, url, opts = {}) {
  if (opts && opts.settled !== undefined) return loadPageSettled(call, url, opts);   // r14973: THE NAMED OPTION — the one added branch; no `settled`, the lines below as before
  const o = optsOf('loadPage', opts);
  const { mark } = await markOld(call, o);   // a failed mark leaves the loader to tie the wait (no document yet: nothing old can answer)
  const nav = (await call('Page.navigate', { url })) || {};
  if (nav.errorText) throw named(`${o.who}: the navigation to ${url} failed (${nav.errorText}) — the app never booted`);
  return untilBooted(call, { ...o, mark, loaderId: nav.loaderId || null, what: `after the navigation to ${url}` });
}

/** A navigation the PAGE makes (unit 2, 2026-11-20): `act()` starts it — a `location.href =` evaluate, `Page.reload`, a
 *  `location.reload()`, a history step — and the wait is for the NEW document it makes: the old one is marked BEFORE the act,
 *  so no answer from it counts (no loader is known: the mark alone ties the wait). A wait that runs out is the same named red;
 *  an act that makes no new document (a hash, pushState, a cache restore of the same document) keeps the marked one and is
 *  named at its bound — such a site keeps its own wait, and the census's debt says why. */
export async function afterNavigation(call, act, opts = {}) {
  const o = optsOf('afterNavigation', { what: 'after the page\'s own navigation', ...opts });
  const { mark, failed } = await markOld(call, o);
  if (failed) throw named(`${o.who}: the old document could not be marked ${o.what} — ${failed}; nothing else ties the wait to the new document, so the navigation is not started`);
  await act();
  return untilBooted(call, { ...o, mark, loaderId: null });
}

/** test-ci-gate §2m: every OLD LOAD SHAPE in `src` — a statement `await <wait>(<text naming window.app>, …)` whose result is
 *  dropped, followed in the same statement list by `await <evaluate>(<text starting with app.>)`: a wait that swallows its
 *  timeout, then a bare read of the app in whatever document answers. `<wait>` is any call whose name begins `waitFor`;
 *  `<evaluate>` any call; a text is a string or a template with no `${…}`. `acorn` is the caller's. → [{ line }] (an
 *  unparsable source answers [{ line: 0, error }]; a source that never names window.app is not parsed) */
export function oldAppWaits(src, acorn) {
  if (!/window\.app/.test(src)) return [];
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true, locations: true }); } catch (e) { return [{ line: 0, error: e.message }]; }
  const text = (n) => (n && n.type === 'Literal' && typeof n.value === 'string' ? n.value : n && n.type === 'TemplateLiteral' && n.expressions.length === 0 ? n.quasis[0].value.cooked : null);
  const awaitedCall = (st) => (st && st.type === 'ExpressionStatement' && st.expression.type === 'AwaitExpression' && st.expression.argument.type === 'CallExpression' ? st.expression.argument : null);
  const nameOf = (c) => (c.callee.type === 'Identifier' ? c.callee.name : c.callee.type === 'MemberExpression' && c.callee.property.type === 'Identifier' ? c.callee.property.name : '');
  const isWait = (st) => { const c = awaitedCall(st); const t = c && text(c.arguments[0]); return !!c && /^waitFor/.test(nameOf(c)) && t !== null && /window\.app\b/.test(t); };
  const isBare = (st) => { const c = awaitedCall(st); const t = c && text(c.arguments[0]); return t !== null && /^\s*app\./.test(t); };
  const hits = [];
  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return;
    for (const list of [node.body, node.consequent].filter(Array.isArray)) for (let i = 0; i < list.length - 1; i++) if (isWait(list[i]) && isBare(list[i + 1])) hits.push({ line: list[i].loc.start.line });
    for (const k of Object.keys(node)) { if (k === 'loc') continue; const v = node[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') visit(x); } else if (v && typeof v.type === 'string') visit(v); }
  };
  visit(ast);
  return hits;
}
