// chat-needs-kit.mjs — what test-chat-needs-card-chrome and test-chat-needs-strip-chrome share beyond their boot harness
// (B-419b split the 161-leg suite at ⑫|⑬): the «round five» conversation helpers and the desktop page's load — ONE copy,
// imported by both, so the two halves never drift.
/** the round-five helpers over the suite's own hub socket, work dir, user-todos API and chat-window finder */
export function chatNeedsKit({ hubWs, WORK, api, sleep, CHAT }) {
  const J = (x) => JSON.stringify(x);
  const newConv = (tag) => new Promise((res) => { // (⑧'s \`frames\` shadows the hub's frame list here — the hub's answer heard directly)
    const on = (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { } if (m && m.type === 'created' && m.reqId === 'cn-' + tag) { hubWs.off('message', on); res(m.sessionId); } };
    hubWs.on('message', on); hubWs.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId: 'cn-' + tag })); setTimeout(() => { hubWs.off('message', on); res(null); }, 15000); });
  const sayTo = (sid, text) => hubWs.send(J({ type: 'chat-input', sessionId: sid, text }));
  const byText = async (re, n, ms = 20000) => { const t0 = Date.now(); let o = []; while (Date.now() - t0 < ms) { o = (await api()).open.filter((i) => re.test(i.text)); if (o.length >= n) break; await sleep(200); } return o.sort((a, b) => a.createdAt - b.createdAt); };
  const openOnly = (P, sid) => P.evalJs(`(() => { app.phoneHome?.hide?.(); for (const w of [...app.wm.windows.values()]) if (w.type === 'chat' && app.sessions.get(w.id)?.sessionId !== ${J(sid)}) app.wm.closeWindow(w.id); if (!${CHAT(sid)}) app.attachSession(${J(sid)}, 'round five', ${J(WORK)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
  const toConv = async (P, sid, ids, w, h, touch, max = !touch) => {
    await P.device(w, h, touch ? undefined : { mouse: true }); await P.load(); await openOnly(P, sid);
    if (max) { await P.waitFor(`!!${CHAT(sid)}`, 8000); await P.evalJs(`(() => { const w = ${CHAT(sid)}; if (!w) return false; if (${J(max)} === true) { if (!w.isMaximized) app.wm.toggleMaximize(w.id); } else { if (w.isMaximized) app.wm.toggleMaximize(w.id); app.wm.resizeWindowTo(w.id, ${J(max)}); } return true; })()`); }
    await P.waitFor(`${J(ids)}.every((id) => { const c = document.querySelector('.cn-card[data-item="' + id + '"]'); return !!c && c.getClientRects().length > 0; }) && !app.phoneHome?.shown?.()`, 15000); await sleep(900);
  };
  return { J, newConv, sayTo, byText, openOnly, toConv };
}
/** A PAGE CALL HAS A BOUND OF ITS OWN (主开发 r5959, lane bl-chat-a). Every CDP call of the two halves' pages answers within
 *  PAGE_CALL_BOUND_MS, or it is a NAMED red at its bound and the suite ends at its next page call: the second try of a heavy run (58d2f3522-20261128211129h-box,
 *  the card half on the release) stood six minutes in ⑩'s red-control page on a call that never answered, holding the first
 *  machine's one heavy lock with twenty asks behind it — the suite's own watchdog fires only at its ceiling (480 s). 20 s = 8 × the
 *  longest wait a page call of these suites awaits on purpose (2.5 s) and about 3 × the slowest boot measured (a mutant bundle,
 *  7.2 s, while a call waits for the page's main thread). */
export const PAGE_CALL_BOUND_MS = 20000;
/** the named red's words: the call, what it asked (an evaluate's first 140 characters), how long it stood, what else was pending */
export const pageCallStoodWords = (method, params, ms, pending = []) => `A PAGE CALL STOOD STILL (r5959): CDP ${method}${method === 'Runtime.evaluate' && params && params.expression ? ` «${String(params.expression).replace(/\s+/g, ' ').slice(0, 140)}»` : ''} did not answer in ${(ms / 1000).toFixed(1)} s — the page is stuck; the suite ends at its next page call (a red in seconds, never the first machine's one heavy lock held for minutes)${pending.length ? `; pending: ${pending.join(', ')}` : ''}`;
/** the desktop page both halves start their sections on: 1280×800 with a mouse, this tree's own bundle */
export const loadDesk = async (P) => { await P.device(1280, 800, { mouse: true }); await P.load(); };
