'use strict';
// THE PAGE THAT ASKS FOR THE CODE (row B-bc56; the rule: src/first-open.js): served before any login, by both holders of the sign-in table, so its words live in src/login-words.js, whole in each language, and its one script carries the answer's nonce.
//   AN ADDRESS WITH THE CODE behind its «#» goes straight in: the script takes the code out of the address FIRST (a history kept by the browser never holds it), sends it in the body of one request, and moves to the clean address.
//   A CODE TYPED goes in by way of one more question: a password, or not now. «Not now» is kept in this browser (`vs-protect-asked`), so the first steps do not ask it again (src/day-one.js).
// PURE but for the words module.
const { LOGIN_WORDS, loginWords } = require('./login-words.js');
const { CARD_HASH_RE, CARD_PAGE } = require('./card-address.js');   // a page of one card, asked for before the code: the visitor goes on to it (as src/login-page.js)

const HOWS = Object.freeze(['terminal', 'service', 'container', 'folder']);
/** what the browser is asked for, as a pattern of what a person types: eight signs, with or without the dash, in either case */
const CODE_HASH = '^#([0-9A-Za-z]{4})-?([0-9A-Za-z]{4})$';
const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>';

function codePageHtml({ nonce = '', lang = 'en', how = 'service', cmd = '' } = {}) {
  const W = loginWords(lang), where = `first-where-${HOWS.includes(how) ? how : 'service'}`;
  const e = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const words = Object.fromEntries(Object.entries(LOGIN_WORDS).filter(([k]) => k.startsWith('first-') || k === 'network' || k === 'too-many' || k === 'loginFailed'));
  return `<!DOCTYPE html>
<html lang="${e(lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja' : 'en')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(W['first-title'])}</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing:border-box; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:16px;
         background:#0f1115; color:#e2e5ea; font-family:-apple-system,'Segoe UI',Roboto,sans-serif; }
  .card { width:100%; max-width:440px; background:#161a21; border:1px solid #262c37; border-radius:12px; padding:36px 40px; box-shadow:0 12px 40px rgba(0,0,0,.5); }
  h1 { margin:0 0 6px; font-size:20px; letter-spacing:.3px; }
  p  { margin:0 0 20px; font-size:14px; line-height:1.6; color:#b4bbc8; }
  input { width:100%; padding:11px 12px; font-size:16px; border-radius:8px; border:1px solid #2b3341; background:#0d1015; color:#e2e5ea; outline:none; }
  input:focus { border-color:#2dd4bf; }
  #code { font-size:22px; letter-spacing:3px; text-transform:uppercase; font-family:ui-monospace,'SF Mono','DejaVu Sans Mono',monospace; }
  #code::placeholder { color:#4f5868; }
  button { width:100%; margin-top:14px; padding:11px; font-size:14px; font-weight:600; border:none; border-radius:8px; background:#2dd4bf; color:#042f2a; cursor:pointer; }
  button:hover { background:#5eead4; }
  button:disabled { opacity:.6; cursor:default; }
  button.later { margin-top:6px; background:none; color:#b4bbc8; font-weight:400; }
  button.later:hover { color:#e2e5ea; }
  .err { min-height:18px; margin-top:10px; font-size:13px; line-height:1.5; color:#f87171; }
  .where { margin-top:14px; padding-top:18px; border-top:1px solid #262c37; font-size:13px; line-height:1.6; color:#b4bbc8; }
  .where b { color:#e2e5ea; font-weight:600; }
  .cmd { display:flex; align-items:center; gap:8px; margin-top:10px; padding:6px 6px 6px 12px; background:#0d1015; border:1px solid #2b3341; border-radius:8px; }
  .cmd code { flex:1; min-width:0; word-break:normal; overflow-wrap:break-word; font-size:13px; color:#e2e5ea; font-family:ui-monospace,'SF Mono','DejaVu Sans Mono',monospace; }
  .cmd button { flex:none; width:auto; margin:0; padding:6px; display:flex; align-items:center; gap:6px; background:none; color:#8a93a3; font-weight:400; font-size:12px; }
  .cmd button:hover { color:#e2e5ea; }
  .else { margin:12px 0 0; font-size:13px; }
  /* a finger: the line is typed on another computer, there is nothing to paste it into here */
  @media (pointer:coarse) { .cmd button { display:none; } .cmd { padding:9px 12px; } }
  [hidden] { display:none !important; }
  @media (max-width:480px) { .card { padding:28px 22px; } }
</style></head>
<body>
<form class="card" id="ask" autocomplete="off">
  <h1>VibeSpace</h1>
  <p data-w="first-ask">${e(W['first-ask'])}</p>
  <input id="code" placeholder="XXXX-XXXX" aria-label="${e(W['first-title'])}" data-w-label="first-title" maxlength="20" autocapitalize="characters" autocorrect="off" spellcheck="false" autofocus>
  <button type="submit" id="go" data-w="first-enter">${e(W['first-enter'])}</button>
  <div class="err" id="err" role="alert"></div>
  <div class="where"><b data-w="first-where">${e(W['first-where'])}</b> <span data-w="${where}">${e(W[where])}</span>
    <div class="cmd"><code id="cmd">${e(cmd).replace(/\//g, '/<wbr>')}</code><button type="button" id="copy" title="${e(W['first-copy'])}" data-w-title="first-copy">${ICON}<span id="copied"></span></button></div>
    <p class="else" data-w="first-else">${e(W['first-else'])}</p></div>
</form>
<form class="card" id="pass" hidden>
  <h1 data-w="first-done-title">${e(W['first-done-title'])}</h1>
  <p data-w="first-done">${e(W['first-done'])}</p>
  <p data-w="first-pass-ask">${e(W['first-pass-ask'])}</p>
  <input type="password" id="pw" placeholder="${e(W['first-pass-new'])}" data-w-ph="first-pass-new" autocomplete="new-password">
  <button type="submit" data-w="first-pass-set">${e(W['first-pass-set'])}</button>
  <button type="button" class="later" id="later" data-w="first-pass-later">${e(W['first-pass-later'])}</button>
  <div class="err" id="perr" role="alert"></div>
</form>
<script nonce="${nonce}">
  // the code leaves the address before anything else is done with it
  const HASH = location.hash, IN = new RegExp(${JSON.stringify(CODE_HASH)}).exec(HASH);
  if (IN) history.replaceState(null, '', location.pathname);
  const ALL = ${JSON.stringify(words).replace(/</g, '\\u003c')};
  const LANG = (() => { let p = null; try { p = localStorage.getItem('vibespace.lang'); } catch {} const n = (navigator.language || '').toLowerCase();
    return p && p !== 'auto' && ['en', 'zh', 'ja'].includes(p) ? p : n.startsWith('zh') ? 'zh' : n.startsWith('ja') ? 'ja' : 'en'; })();
  const w = (k) => (ALL[k] && (ALL[k][LANG] || ALL[k].en)) || k, $ = (id) => document.getElementById(id);
  if (LANG !== ${JSON.stringify(lang)}) {
    document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG; document.title = w('first-title');
    for (const el of document.querySelectorAll('[data-w]')) el.textContent = w(el.dataset.w);
    for (const el of document.querySelectorAll('[data-w-ph]')) el.placeholder = w(el.dataset.wPh);
    for (const el of document.querySelectorAll('[data-w-title]')) el.title = w(el.dataset.wTitle);
    for (const el of document.querySelectorAll('[data-w-label]')) el.setAttribute('aria-label', w(el.dataset.wLabel));
  }
  const CARD = ${JSON.stringify(CARD_HASH_RE.source)}, home = () => location.replace(new RegExp(CARD).test(HASH) ? ${JSON.stringify(CARD_PAGE)} + HASH : '/');
  const post = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }), () => ({ ok: false, d: { code: 'network' } }));
  const why = (d) => (d.code && ALL[d.code] ? w(d.code) : d.error || w('loginFailed'));
  async function enter(code, typed) {
    const go = $('go'), field = $('code'); $('err').textContent = '';
    go.disabled = field.disabled = true; go.textContent = w('first-going');
    const r = await post('/api/first-open', { code });
    if (r.ok) { if (!typed) return home(); $('ask').hidden = true; $('pass').hidden = false; $('pw').focus(); return; }
    if (r.d.code === 'first-over') return location.replace('/login');   // a password is asked here by now
    go.disabled = field.disabled = false; go.textContent = w('first-enter');
    $('err').textContent = !typed && r.d.code === 'first-wrong' ? w('first-old') : why(r.d);
    field.focus(); field.select();
  }
  $('ask').addEventListener('submit', (e) => { e.preventDefault(); const c = $('code').value.trim(); if (c) enter(c, true); else $('code').focus(); });
  $('copy').addEventListener('click', async () => {
    const t = $('cmd').textContent; let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch { const r = document.createRange(); r.selectNodeContents($('cmd')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch { } }
    if (ok) { $('copied').textContent = w('first-copied'); setTimeout(() => { $('copied').textContent = ''; }, 1500); }
  });
  $('pass').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = $('pw').value; $('perr').textContent = '';
    if (pw.length < 4) { $('perr').textContent = w('first-pass-short'); return; }
    const r = await post('/api/auth/set-password', { newPassword: pw });
    if (r.ok) home(); else $('perr').textContent = why(r.d);
  });
  $('later').addEventListener('click', () => { try { localStorage.setItem('vs-protect-asked', '1'); } catch { } home(); });
  if (IN) enter(IN[1] + IN[2], false);
</script></body></html>`;
}

module.exports = { codePageHtml, HOWS, CODE_HASH };
