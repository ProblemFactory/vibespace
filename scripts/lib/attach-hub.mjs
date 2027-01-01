// THE HUB's WINDOW DOOR OVER MADE-UP CONVERSATIONS (lane lg-vault-file; 主开发 r18345), in-process: the product's own src/ws-handler.js, or a red copy of it, over the conversations of ./floor-hub.mjs, its session store and its routes'
// readers. No server, no socket: a page is an object that keeps the frames it is sent. scripts/test-short-load.mjs (the attach) and scripts/test-rows-above-coming.mjs (a press) stand on it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { J, HOME, mod, SS, LIVE } from './floor-hub.mjs';

export const BUF = path.join(HOME, 'buffers');
/** what the wrapper of a conversation said of the messages handed to it: its file, in a folder made with the first one */
export const handed = (conv, frames) => { const d = path.join(BUF, mod('src/handed-records.js').DIRNAME); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `${conv}.json`), J({ frames })); };
export const until = async (f) => { for (let i = 0; i < 4000 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); return f(); };
/** a hub: `setting(key)` = what its settings say, `reader(session, id, opts)` = another harness's reader of a conversation → open(): a page of it, `person` = one a person sits at, by its handshake → { frames, say(frame) } */
export const hubOf = (WSH = mod('src/ws-handler.js'), { setting = () => undefined, reader = null } = {}) => {
  const createSessionMessages = reader || ((s, id, o = {}) => new SS.SessionMessages(s, id, { buffersDir: BUF, permissionModes: ['default'], ...o }));
  const ctx = new Proxy({ activeSessions: LIVE, WS_OPEN: 1, BUFFERS_DIR: BUF, SOCKETS_DIR: BUF, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { }, broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { },
    readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages, serverSetting: setting }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  WSH.registerWsHandler(wss, ctx);
  return ({ person = false } = {}) => {
    const h = {}, frames = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
    wss.clients.add(sock); on.connection(sock, person ? { headers: { 'sec-fetch-site': 'same-origin' } } : undefined);
    return { frames, say: (frame) => h.message(J(frame)) };
  };
};
