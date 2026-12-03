// B-e0c3 (主开发 r8015 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD SURVIVES A BREAK AND GOES ON FROM WHERE IT STOPPED — the
// page's half. A file of one piece or more (RESUME_FROM) goes up through the hub's resume routes (src/routes/files.js, the store
// src/server/upload-resume.js): its start asked when its turn comes (r8019 (2): a batch holds ONE unfinished upload of its own at a
// time), pieces of at most PIECE bytes each reporting its bytes, the finish that places it by the upload's own road. A request that
// gets no answer of the hub's PAUSES the upload («paused: no connection»): it goes on by itself when the network comes back
// (`online`), when the page is shown again (`visibilitychange`), or at a back-off (1, 2, 4, 8, 16, 30 s, then every 30 s; at most
// TRIES tries), each try asking first what the hub holds, then sending from there («going on from 62%»). The same file picked again
// after a reload goes on from what the hub holds. The hub's answers are read by their codes; nothing here holds a path.
import { showConfirmDialog } from './utils.js';
import { t } from './i18n.js';
import { span } from './page-time.js';

export const PIECE = 8 * 1024 * 1024;
export const RESUME_FROM = PIECE;   // r8019 (6): a file of one piece or more goes this road; smaller ones in batches of at most PIECE
export const BACKOFF_MS = Object.freeze([1000, 2000, 4000, 8000, 16000, 30000]);
export const TRIES = 20;
export const backoffOf = (n) => BACKOFF_MS[Math.min(Math.max(1, n), BACKOFF_MS.length) - 1];
const NO_ANSWER = 'the connection ended before the hub answered — the file may not have arrived; upload it again';   // src/lib/utils.js UPLOAD_NO_ANSWER's words

const aborted = () => Object.assign(new Error('cancelled'), { name: 'AbortError' });
const coded = (d, status) => Object.assign(new Error((d && d.error) || `HTTP ${status}`), d && d.code ? { code: d.code, params: d.params || {} } : {}, { answered: true, status });

/** ONE file up the resume road → the finish's answer (/api/upload's own: {success, files, …}) or a throw: a refusal by its code; a
 *  pause past its tries `upload_resume_paused` {held, size} (its Retry goes on: the same file again); a finish whose answer was lost
 *  and the upload gone `there` (most likely placed); a Cancel an AbortError (the upload's staging removed).
 *  deps.call(method, url, { json, body, onBytes, signal }) → { ok, status, json() } — rejects `upload_no_answer` when no answer came
 *  deps.wait(n, signal) → resolves at the network's return, the page shown again, or the n-th back-off
 *  o.ask.bound(params) → true: remove the oldest and go on (r8019 (1)); o.ask.stands(name) → true: replace it (r8019 (3)) */
export async function sendResumable(file, o, deps) {
  const { destDir, host = '', sessionId = '', uploadDirSet = false, preservePaths = false, name, base = 0, onBytes = () => { }, onState = () => { }, signal = null, ask = {} } = o;
  let overwrite = !!o.overwrite, id = null, tries = 0, placeTries = 0, finishing = false, recMark = o.mark || '';
  const size = file.size;
  const read = async (r) => { try { return await r.json(); } catch { return {}; } };
  const stop = () => { if (signal && signal.aborted) throw aborted(); };
  const noAnswer = (e) => !!(e && e.code === 'upload_no_answer');
  const pausedAt = async (held) => {   // a break: said, waited out, at most TRIES times
    if (++tries > TRIES) throw Object.assign(new Error('paused: no connection — Retry goes on'), { code: 'upload_resume_paused', params: { held, size }, answered: false });
    onState({ kind: 'paused', held, size });
    await deps.wait(tries, signal);
    stop();
  };
  // 主开发 r8361 MUST 2: «busy» at the finish is «still being placed» — the page WAITS and asks again (the line keeps «sent, being
  // written…»: nothing is paused), at most TRIES times; then its answer, or «there» once the placing has ended
  const placingWait = async () => {
    // r8391 (3): past its tries it says the truth — the file is still being placed on the hub — and its Retry asks THIS finish again
    // (the batch hands the id back as `finishId`), never a re-send of a byte
    if (++placeTries > TRIES) throw Object.assign(new Error('still being written: its result has not come back — Retry asks for it'), { code: 'upload_resume_placing', params: { id, name, size }, answered: false });
    await deps.wait(placeTries, signal);
    stop();
  };
  try {
    if (o.finishId) { id = String(o.finishId); }   // r8391 (3): a Retry of a finish still being placed — nothing is sent again
    else {
    // START — asked when this file's turn comes
    let st = null;
    for (;;) {
      stop();
      let r;
      try { r = await deps.call('POST', `/api/upload/resume/start${host ? `?host=${encodeURIComponent(host)}` : ''}`, { json: { destDir, name, size, mtime: Number(file.lastModified) || 0, sessionId, uploadDirSet, preservePaths, overwrite, mark: o.mark || '' }, signal }); }
      catch (e) { if (noAnswer(e)) { await pausedAt(0); continue; } throw e; }
      const d = await read(r);
      if (r.ok) { st = d; break; }
      if (d.code === 'upload_resume_bound' && d.params && d.params.oldest && ask.bound && await ask.bound(d.params)) {
        // the person's press «remove it and go on»: their own Cancel route on the oldest, then this start again
        try { await deps.call('DELETE', `/api/upload/resume?id=${encodeURIComponent(d.params.oldest.id)}`, { signal }); } catch (e) { if (!noAnswer(e)) throw e; }
        continue;
      }
      throw coded(d, r.status);
    }
    id = st.id; tries = 0; if (st.mark) recMark = String(st.mark);   // r8361 (d): a resumed upload's own mark — what its earlier page placed is found under it
    let held = Number(st.held) || 0;
    if (held > 0) { onBytes(base + held, 'from', { reload: !!st.resumed }); onState({ kind: 'going-on', held, size, reload: !!st.resumed }); }
    // the PIECES — each sent from the length the hub holds
    while (held < size) {
      stop();
      const at = held, n = Math.min(PIECE, size - at);
      try {
        const r = await deps.call('PUT', `/api/upload/resume/piece?id=${id}&offset=${at}`, { body: file.slice(at, at + n), onBytes: (l, t) => { if (t > 0) onBytes(base + at + n * Math.min(1, l / t)); }, signal });
        const d = await read(r);
        if (r.ok) { held = Number(d.held); tries = 0; continue; }
        if (d.code === 'upload_resume_busy') { if (Number.isSafeInteger(d.params && d.params.held)) held = d.params.held; await deps.wait(1, signal); stop(); continue; }   // r8361 (i): another page is writing a piece — a moment, then on from the hub's own length
        if (d.params && Number.isSafeInteger(d.params.held) && ['upload_resume_offset', 'upload_piece_cut'].includes(d.code)) { held = d.params.held; continue; }   // on from the hub's own length
        throw coded(d, r.status);
      } catch (e) {
        if (!noAnswer(e)) throw e;
        await pausedAt(held);
        // what the hub holds now — then on from there
        try {
          const r = await deps.call('GET', `/api/upload/resume/status?id=${id}`, { signal }), d = await read(r);
          if (!r.ok) throw coded(d, r.status);
          held = Number(d.held); onBytes(base + held, 'from'); onState({ kind: 'going-on', held, size });
        } catch (e2) { if (!noAnswer(e2)) throw e2; }
      }
    }
    }
    // the FINISH — the whole placed once, by the upload's own road
    let lost = false;
    finishing = true;
    for (;;) {
      stop();
      let r;
      try { r = await deps.call('POST', `/api/upload/resume/finish?id=${id}`, { json: overwrite ? { overwrite: '1' } : {}, signal }); }
      catch (e) { if (noAnswer(e)) { lost = true; await pausedAt(size); continue; } throw e; }
      const d = await read(r);
      if (r.ok && d.success !== false) { id = null; return d; }
      if (d.code === 'upload_resume_busy') { lost = true; onBytes(base + size, 'from'); await placingWait(); continue; }   // MUST 2: still being placed — never a failure; the hub answered, so the line leaves «paused» for «sent, being written…» (r8424 (3))
      if (d.code === 'upload_resume_placed') {   // r8391 (5): placed a moment ago (another page's finish, or this one's lost answer): «there», where
        id = null; const f0 = ((d.params && d.params.files) || [])[0];
        throw Object.assign(new Error('it was placed a moment ago'), { code: 'upload_resume_placed', there: true, answered: true, mark: recMark, ...(f0 && f0.path ? { path: f0.path } : {}) });
      }
      if (lost && d.code === 'upload_resume_unknown') { id = null; throw Object.assign(new Error('the hub may have placed it — its answer was lost'), { code: 'upload_resume_unknown', there: true, answered: false, mark: recMark }); }
      if (d.code === 'upload_target_stands' && !overwrite && ask.stands && await ask.stands(name)) { overwrite = true; continue; }   // asked then; the reply finishes it
      if (d.code === 'upload_target_stands') { const was = id; id = null; deps.call('DELETE', `/api/upload/resume?id=${was}`, {}).catch(() => null); }   // the person kept the name: the staged whole goes
      throw coded(d, r.status);
    }
  } catch (e) {
    // r8361 (c): a Cancel while the whole is being PLACED is told the truth — the hub waits for that end: placed ⇒ the file stands
    // (its answer, as an upload that landed); not placed ⇒ the staging goes, as for any Cancel
    if (e && e.name === 'AbortError' && id && finishing) {
      let d = null; try { const r = await deps.call('DELETE', `/api/upload/resume?id=${id}`, {}); d = await read(r); } catch { d = null; }
      if (d && d.placed && d.answer && d.answer.success) return { ...d.answer, cancelLate: true };
      throw e;
    }
    if (e && e.name === 'AbortError' && id) deps.call('DELETE', `/api/upload/resume?id=${id}`, {}).catch(() => null);   // the person's Cancel: the staging goes at once
    throw e;
  }
}

/** the page's request for the resume road: an XMLHttpRequest (a piece reports its bytes), read as fetch's answer; no answer ⇒ the
 *  tree's coded sentence (`upload_no_answer`), a Cancel ⇒ AbortError */
export function xhrCall(method, url, { json = null, body = null, onBytes = null, signal = null } = {}) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) { reject(aborted()); return; }
    const x = new XMLHttpRequest();
    x.open(method, url);
    if (json) x.setRequestHeader('Content-Type', 'application/json');
    if (onBytes) x.upload.onprogress = (e) => { if (e.lengthComputable) { try { onBytes(e.loaded, e.total); } catch { } } };
    x.onload = () => resolve({ ok: x.status >= 200 && x.status < 300, status: x.status, json: async () => JSON.parse(x.responseText) });
    x.onerror = () => reject(Object.assign(new TypeError(NO_ANSWER), { code: 'upload_no_answer' }));
    x.onabort = () => reject(aborted());
    if (signal) signal.addEventListener('abort', () => x.abort(), { once: true });
    x.send(json ? JSON.stringify(json) : body);
  });
}

/** a break waited out: the network back, the page shown again, or the n-th back-off — whichever is first; every listener it set goes
 *  with it (and with the upload's Cancel) */
export function waitBack(n, signal, { win = globalThis.window, doc = globalThis.document, setTimeout: st = setTimeout, clearTimeout: ct = clearTimeout } = {}) {
  return new Promise((resolve) => {
    let h = null;
    const vis = () => { if (doc && doc.visibilityState === 'visible') done(); };
    function done() {
      ct(h);
      if (win) win.removeEventListener('online', done);
      if (doc) doc.removeEventListener('visibilitychange', vis);
      if (signal) signal.removeEventListener('abort', done);
      resolve();
    }
    h = st(done, backoffOf(n));
    if (win) win.addEventListener('online', done);
    if (doc) doc.addEventListener('visibilitychange', vis);
    if (signal) signal.addEventListener('abort', done);
  });
}

/** r8019 (1): THE BOUND's refusal carries ONE press — «remove it and go on» removes the oldest unfinished upload (the person's own
 *  Cancel route) and the start goes on; a person is never left to wait a day */
export async function askBound(params) {
  const o = (params && params.oldest) || {};
  const message = o.name
    ? t('This sign-in already holds {count} unfinished uploads. «{name}» has received nothing for {idle}. Remove it and go on?', { count: params.count, name: o.name, idle: span(o.idleMs) })   // r8424 (4): by its last piece, idle a minute at least
    : t('This sign-in already holds {count} unfinished uploads; the oldest could not be read. Remove it and go on?', { count: params.count });
  return !!(await showConfirmDialog({ title: t('Too many unfinished uploads'), message, confirmText: t('Remove it and go on'), danger: true, cancelDefault: true }));
}
/** r8019 (3): a name made while the file went up — asked THEN, in the paste's own words; the reply finishes it */
export async function askStands(name) {
  return !!(await showConfirmDialog({ title: t('Overwrite?'), message: t('{names} already exist here. Overwrite existing item(s)?', { names: name }), confirmText: t('Overwrite'), danger: true }));
}

/** B-e0c3 (r8078 (11)): this upload's MARK (128 bits, sent with its first try) and what the hub placed under it → Map(name → {path, size}) */
export const uploadMark = () => (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function' ? globalThis.crypto.randomUUID() : Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join(''));
export async function askLanded(mark, host = '') {
  const r = await xhrCall('POST', `/api/upload/landed${host ? `?host=${encodeURIComponent(host)}` : ''}`, { json: { uploadMark: mark } });
  let d = {}; try { d = await r.json(); } catch { d = {}; }
  return new Map((Array.isArray(d.landed) ? d.landed : []).map((f) => [f.name, f]));
}

/** the road the callers hand uploadFilesBatched (`resume`): its threshold, the piece (a batch's chunk bound), its sender */
export const resumeRoad = { from: RESUME_FROM, piece: PIECE, send: (file, o) => sendResumable(file, { ask: { bound: askBound, stands: askStands }, ...o }, { call: xhrCall, wait: waitBack }) };
