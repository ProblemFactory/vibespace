#!/usr/bin/env node
// test-voice-model — Dropline voice input P0 (design q-029 §3 / §5 / §4.1): the PURE src/voice-model.js.
//   ① dictationContext: every field's clip rule (title 200, before = tail 1 000 sentence-aligned, after 500,
//      selected 2 000), the owner's `text` override (last ≤ 6 user + agent TEXT messages, agent head 400, user 300,
//      cwd name line, ≤ 20 identifiers line, whole ≤ 1 500) and the 4 KB whole (CJK = 3 bytes)
//   ② the NEVER-list: tool calls / tool results / thinking / system cards / hook frames / credentials / env / e-mail
//      never reach a context — and the same check is RED on a mutant that lets them through (the control)
//   ③ voiceWords: every code has words, an i18n key in zh AND ja, and the closed action set
//   ④ the vendor contract: multipart part ORDER request → context → audio, locale / language mapping, the answer shape
//   ⑦ proposalCandidates (lane voice-teach-candidates, userW 2026-10-13): the screenshot's Lark conversation proposes
//      ≤ 12 words a person says (RED control = the base's proposal source termsOf, ≥ 40 incl. six ids / field names),
//      the SHAPE_EXCLUSIONS census (each row's term + a copy without that row lets it through), the preselection rule;
//      lane voice-teach-ids-allowed (owner 2026-10-13: ids are what dictation gets wrong): identifier NAMES are candidates
//      again (RED = a copy with the old field-tail row), the census is four rows, a secret VALUE is never proposed
//   ⑧ THE EVIDENCE LEDGER (lane voice-dictionary-nag — a fleet user 2026-10-21: 20 suggestions in 8 days, «CLAUDE.md» 7×
//      re-offered from the same messages after their dismissals; the user: no «never again», no timers): a dismissal
//      CONSUMES the evidence (the occurrences shown so far never count again); a NEW dictation re-earns a word; 加入 ⇒ out of
//      the ledger; ≤ 2 000 words, oldest out; RULE 1 is ONE function (evidenceRule); the PACING clock (one open item ⇒
//      merge; a day after a dismissal; no clock ⇒ wait); THE MEASURED FIXTURE replayed — before 20 items / CLAUDE.md 7×,
//      after (no new dictation between) CLAUDE.md ONCE; MUTANT a copy that subtracts only `known` ⇒ RED
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// voice-model requires src/assistant-note.js (PURE → PURE), which requires two PURE siblings (lane minimap-person-rows: personRow) — a copied voice-model gets the whole closure
const AN_CLOSURE = ['assistant-note.js', 'notification-senders.js', 'inbox-reply-text.js'];
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : ''}`); }
};
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const VM = require(path.join(REPO, 'src/voice-model.js'));
const L = VM.VOICE_LIMITS;
const bytes = (o) => Buffer.byteLength(JSON.stringify(o));
const msg = (role, ...blocks) => ({ role, content: blocks });
const txt = (text) => ({ type: 'text', text });

console.log('① dictationContext — the clip rules');
{
  const c = VM.dictationContext({ title: 'T'.repeat(300), before: 'x', after: 'A'.repeat(900), selected: 'S'.repeat(2500) });
  ok('app is always VibeSpace; title ≤ 200; after = head 500; selected ≤ 2 000', c.app === 'VibeSpace' && c.title.length === 200 && c.after === 'A'.repeat(500) && c.selected.length === 2000, { t: c.title.length, a: c.after.length, s: c.selected.length });
  const before = 'old words. '.repeat(150) + 'Now the last sentence here';
  const b = VM.dictationContext({ before }).before;
  ok('before = the TAIL ≤ 1 000, cut forward to a sentence start when one is near', b.length <= 1000 && gateOf(b.endsWith('Now the last sentence here')) && verdictOf(/^old words\./.test(b)), b.slice(0, 40));
  ok('a short before is kept whole', VM.dictationContext({ before: 'hello' }).before === 'hello');
  ok('no url key is ever sent (§3: the hub address has no recognition value)', !('url' in VM.dictationContext({ title: 'x', before: 'y' })));
  const empty = VM.dictationContext({});
  ok('nothing known ⇒ just {app}', JSON.stringify(empty) === '{"app":"VibeSpace"}', empty);
}

console.log('① the owner\'s `text` override — last ≤ 6 user + agent TEXT messages');
{
  const msgs = [];
  for (let i = 1; i <= 9; i++) msgs.push(msg(i % 2 ? 'user' : 'assistant', txt(`message number ${i}`)));
  const t1 = VM.dictationContext({ messages: msgs, cwd: '/home/u/projects/vibespace' }).text.split('\n');
  ok('the LAST 6, in order, then the cwd name line', t1.slice(0, 6).join('|') === 'agent: message number 4|user: message number 5|agent: message number 6|user: message number 7|agent: message number 8|user: message number 9' && t1[6] === 'vibespace', t1);
  const long = VM.dictationContext({ messages: [msg('assistant', txt('a'.repeat(900))), msg('user', txt('u'.repeat(900)))] }).text.split('\n');
  ok('agent head-clipped to 400, user to 300', long[0] === 'agent: ' + 'a'.repeat(400) && long[1] === 'user: ' + 'u'.repeat(300), long.map((l) => l.length));
  const ids = VM.dictationContext({ messages: [msg('assistant', txt('Edit src/lib/chat-input.js and voice-model.js: dictationContext calls stripFrames, see VoiceWords and dropline_client'))], cwd: '/w/repo' }).text.split('\n');
  ok('③ the identifiers line: file names (no dirs), camelCase, PascalCase, snake_case', ids[2] === 'chat-input.js voice-model.js dictationContext stripFrames VoiceWords dropline_client' && ids[1] === 'repo', ids);
  const many = Array.from({ length: 40 }, (_, i) => `file${i}.js`).join(' ');
  const idl = VM.dictationContext({ messages: [msg('user', txt(many.slice(0, 290)))] }).text.split('\n').pop().split(' ');
  ok('≤ 20 identifiers', idl.length === 20, idl.length);
  const big = Array.from({ length: 6 }, (_, i) => msg('assistant', txt(`${i} `.repeat(300))));
  const tb = VM.dictationContext({ messages: big, cwd: '/x/proj' }).text;
  ok('the whole text ≤ 1 500 and the NEWEST message survives the budget', tb.length <= L.textChars && gateOf(tb.includes('agent: 5 5')) && verdictOf(tb.endsWith('proj')), tb.length);
}

console.log('① the 4 KB whole');
{
  const cjk = '汉'.repeat(1400);
  const c = VM.dictationContext({ title: cjk, before: cjk, after: cjk, selected: cjk + cjk, messages: [msg('assistant', txt(cjk)), msg('user', txt(cjk))] });
  ok('a CJK-heavy context is ≤ 4 096 bytes (UTF-8, JSON as sent)', bytes(c) <= L.contextBytes && VM.contextBytes(c) === bytes(c), bytes(c));
  ok('… and still carries every field (shrunk, not dropped)', verdictOf(['title', 'before', 'after', 'selected', 'text'].every((k) => c[k] && c[k].length > 10)), Object.keys(c));
  const hub = VM.contextFromClient(JSON.stringify({ title: 'x', before: 'b'.repeat(5000), text: 't'.repeat(9000), url: 'http://h:3456/', apiKey: 'dl_zzzzzzzzzzzz' }));
  ok('the hub re-cut: only §3 keys survive, each clipped again, ≤ 4 KB', !('url' in hub) && !('apiKey' in hub) && hub.text.length <= 1500 && hub.before.length <= 1000 && bytes(hub) <= 4096, Object.keys(hub));
  ok('the hub re-cut: an unparseable ctx is no context at all', JSON.stringify(VM.contextFromClient('{nope')) === '{"app":"VibeSpace"}');
}

console.log('② the never-list (and its RED control)');
const NEVER = [
  msg('assistant', { type: 'thinking', text: 'THINKING_2 private' }, { type: 'tool_use', name: 'Bash', input: { command: 'cat TOOLCALL_3' }, text: 'TOOLCALL_3' }),
  msg('user', { type: 'tool_result', content: 'TOOLRESULT_4 output', text: 'TOOLRESULT_4' }),
  msg('system', txt('SYSTEMCARD_5 permission card')),
  msg('assistant', txt('your key is dl_abcdefghijklmnop and ANTHROPIC_API_KEY=sk-ant-xyz123456789012 mail me at owner@example.com, token: hunter2secret')),
  msg('user', txt('<vibespace-task-context>FRAME_6 group state</vibespace-task-context>real words')),
  msg('user', txt('please read <system-reminder>SECRET_FRAME_1 hook text</system-reminder> the notes')),
];
const NEEDLES = ['SECRET_FRAME_1', 'THINKING_2', 'TOOLCALL_3', 'TOOLRESULT_4', 'SYSTEMCARD_5', 'dl_abcdefghijklmnop', 'sk-ant', 'owner@example.com', 'hunter2secret', 'FRAME_6', 'ANTHROPIC_API_KEY'];
const neverLeaks = (M) => { const c = M.dictationContext({ messages: NEVER, cwd: '/a/b', before: 'see owner@example.com', title: 'x' }); const s = JSON.stringify(c); return { leaked: NEEDLES.filter((n) => s.includes(n)), c }; };
{
  const r = neverLeaks(VM);
  ok('no tool call / tool result / thinking / system card / hook frame / key / env / e-mail reaches the context', r.leaked.length === 0, r.leaked);
  ok('… while the real words around them do', gateOf(/please read\s+the notes/.test(r.c.text)) && verdictOf(r.c.text.includes('real words')), r.c.text);
  // the RED control: a mutant that keeps every block (no text-only filter, no frame strip, no scrub) leaks — the check above can fail
  const src = fs.readFileSync(path.join(REPO, 'src/voice-model.js'), 'utf8');
  const cuts = [
    ["blocks.filter((b) => b && b.type === 'text' && typeof b.text === 'string')", 'blocks.filter((b) => b && typeof b.text === \'string\')'],
    ["if (!m || (m.role !== 'user' && m.role !== 'assistant' && m.role !== 'agent')) continue;", 'if (!m) continue;'],
    ['  for (const re of SECRET_RES) s = s.replace(re, \'\');\n', ''],
    ['  do { prev = s; s = s.replace(FRAME_RE, \'\'); } while (s !== prev);\n', '  prev = s;\n'],
  ];
  let mut = src; const applied = cuts.map(([a, b]) => { const n = mut.split(a).length - 1; mut = mut.replace(a, b); return n; });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-voice-model-'));
  for (const f of AN_CLOSURE) fs.copyFileSync(path.join(REPO, 'src', f), path.join(dir, f)); // voice-model requires it (PURE → PURE)
  try {
    fs.writeFileSync(path.join(dir, 'voice-model.js'), mut);
    const MM = require(path.join(dir, 'voice-model.js'));
    const m = neverLeaks(MM);
    ok('CONTROL: each never-list cut applies exactly once', verdictOf(applied.every((n) => n === 1)), applied);
    ok('CONTROL: the mutant (tool blocks kept, frames kept, nothing scrubbed) LEAKS every needle ⇒ the check is RED on it', verdictOf(NEEDLES.every((n) => m.leaked.includes(n))), m.leaked);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// voice-verify F1: a compaction SUMMARY is a user TEXT block the chat draws as a system card — the never-list drops it by
// THE chat's own rule (src/assistant-note.js isCompactSummaryText, re-exported by chat-renderers), never a copy
{
  const SUMMARY = 'This session is being continued from a previous conversation that ran out of context. Summary: 1. Primary Request: COMPACTSUMMARY_9 secretPlanName';
  const MSUM = [msg('user', txt(SUMMARY)), msg('assistant', txt('Picked up: `parseConfig` next.')), msg('user', txt('now fix the loader'))];
  const sumLeaks = (M) => {
    const d = JSON.stringify(M.dictationContext({ messages: MSUM, cwd: '/w/vs', title: 'x' })), t = M.teachContextOf({ title: 'x', messages: MSUM, cwd: '/w/vs' }).text, terms = M.termsOf({ messages: MSUM });
    return { d, t, terms, leaked: d.includes('COMPACTSUMMARY_9') || t.includes('COMPACTSUMMARY_9') || terms.includes('secretPlanName') };
  };
  const r = sumLeaks(VM);
  ok('a compaction SUMMARY never enters a dictation context, the teach context or the terms (voice-verify F1)', !r.leaked && gateOf(r.d.includes('now fix the loader')) && verdictOf(r.t.includes('parseConfig')), r);
  const AN = require(path.join(REPO, 'src/assistant-note.js'));
  const vmSrc = fs.readFileSync(path.join(REPO, 'src/voice-model.js'), 'utf8'), crSrc = fs.readFileSync(path.join(REPO, 'src/lib/chat-renderers.js'), 'utf8');
  ok('… by ONE rule: voice-model requires assistant-note\'s isCompactSummaryText, chat-renderers re-exports that same one, neither spells the summary\'s head', gateOf(AN.isCompactSummaryText(SUMMARY)) && gateOf(/require\('\.\/assistant-note\.js'\)/.test(vmSrc)) && gateOf(/export \{ isCompactSummaryText \} from '\.\.\/assistant-note\.js'/.test(crSrc)) && ![vmSrc, crSrc].some((s) => s.includes('continued from a previous conversation')));
  const anchor = "    if (m.role === 'user' && isCompactSummaryText(raw)) continue;\n";
  const src = fs.readFileSync(path.join(REPO, 'src/voice-model.js'), 'utf8');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-voice-model-'));
  try {
    for (const f of AN_CLOSURE) fs.copyFileSync(path.join(REPO, 'src', f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, 'vm-sum.js'), editAnchor(src, anchor, '', "src/voice-model.js"));
    ok('CONTROL: a copy without the summary skip lets the summary into all three ⇒ the check above is RED on it', src.split(anchor).length === 2 && verdictOf(sumLeaks(require(path.join(dir, 'vm-sum.js'))).leaked));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  // B-2057: what Codex adds of itself where a person's messages stand (a project's AGENTS.md): nobody's speech, in none of the three
  const noted = (M) => { const m = [{ ...msg('user', txt('Indent with tabs. NOTEWORD_7 `noteWordName`')), originKind: 'program-note', programNote: 'context' }, msg('user', txt('now fix the loader'))]; return [JSON.stringify(M.dictationContext({ messages: m, cwd: '/w/vs', title: 'x' })).includes('NOTEWORD_7'), M.teachContextOf({ title: 'x', messages: m, cwd: '/w/vs' }).text.includes('NOTEWORD_7'), M.termsOf({ messages: m }).includes('noteWordName')].join(); };
  const noteAnchor = "    if (m.originKind === 'program-note') continue;", noteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-voice-model-'));
  try {
    for (const f of AN_CLOSURE) fs.copyFileSync(path.join(REPO, 'src', f), path.join(noteDir, f));
    fs.writeFileSync(path.join(noteDir, 'vm-note.js'), editAnchor(src, noteAnchor, '', 'src/voice-model.js'));
    ok('a note of Codex\'s own never enters a dictation context, the teach context or the terms (B-2057); CONTROL: a copy that does not skip it lets it into all three', noted(VM) === 'false,false,false' && noted(require(path.join(noteDir, 'vm-note.js'))) === 'true,true,true', [noted(VM), noted(require(path.join(noteDir, 'vm-note.js')))]);
  } finally { fs.rmSync(noteDir, { recursive: true, force: true }); }
  // voice-verify F8 (low): a JWT and a fine-grained GitHub token are secret shapes too
  // the shapes are joined at run time so the repo's own secret scan never reads a token-shaped literal (int260)
  const JWT8 = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIxMjM0NTY3ODkwIn0', 'dozjgNryP4J3jVmNHl0w5N'].join('.'), PAT8 = ['github', 'pat', '11ABCDEFG0123456789', 'abcdefghijklmnop'].join('_');
  const s8 = JSON.stringify(VM.dictationContext({ messages: [msg('user', txt(`use ${JWT8} and ${PAT8} please`))] }));
  ok('a JWT and a github_pat_ token are scrubbed (voice-verify F8)', !/eyJhbGci|github_pat_11/.test(s8) && verdictOf(s8.includes('please')), s8);
}

console.log('③ voiceWords — every code');
{
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8');
  const ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const need = ['insecure', 'denied', 'not-connected', 'reconnect', 'rate-limited', 'too-long', 'audio-invalid', 'failed', 'raw-inserted', 'offline', 'inserted', 'listening'];
  ok('§5 rows all present (insecure, denied, not-connected / reconnect, 429, 413/170 s, 422, 5xx, rewrite skipped, offline) + the chip + the placeholder', verdictOf(need.every((c) => VM.VOICE_CODES.includes(c))), need.filter((c) => !VM.VOICE_CODES.includes(c)));
  for (const code of VM.VOICE_CODES) {
    const w = VM.voiceWords(code, { n: 7, url: 'http://localhost:<port>' });
    const key = '  ' + JSON.stringify(w.words) + ':';
    ok(`${code}: words + zh + ja + a known action`, w.code === code && w.words.length > 5 && gateOf(zh.includes(key)) && gateOf(ja.includes(key)) && verdictOf([null, 'copy-url', 'open-plugin', 'undo', 'resend', 'unlock'].includes(w.action)), { code, zh: zh.includes(key), ja: ja.includes(key) });
  }
  ok('insecure offers the localhost address to copy; rate-limited names {n}; the not-connected rows open the plugin card', VM.voiceWords('insecure').action === 'copy-url' && gateOf(VM.voiceWords('insecure').words.includes('{url}')) && gateOf(VM.voiceWords('rate-limited').words.includes('{n}')) && VM.voiceWords('not-connected').action === 'open-plugin' && VM.voiceWords('reconnect').action === 'open-plugin');
  ok('an unknown code says the generic failure (never silence)', VM.voiceWords('zzz').code === 'failed');
  ok('failureCodeOf: 401/403 ⇒ reconnect, 413 ⇒ too-long, 422 audio_invalid ⇒ audio-invalid, 429 ⇒ rate-limited, 5xx ⇒ failed', VM.failureCodeOf(401) === 'reconnect' && VM.failureCodeOf(403) === 'reconnect' && VM.failureCodeOf(413) === 'too-long' && VM.failureCodeOf(422, 'audio_invalid') === 'audio-invalid' && VM.failureCodeOf(422, 'bad_request') === 'failed' && VM.failureCodeOf(429) === 'rate-limited' && VM.failureCodeOf(503) === 'failed');
}

console.log('④ the vendor contract');
{
  ok('multipart parts in the documented order: request → context → audio', VM.DICTATE_PART_ORDER.join() === 'request,context,audio');
  ok('locale from the UI language (zh-CN / ja-JP / en-US)', VM.localeOf('zh') === 'zh-CN' && VM.localeOf('ja') === 'ja-JP' && VM.localeOf('en') === 'en-US' && VM.localeOf('') === 'en-US');
  ok('language from the plugin preference (auto | zh | en; anything else ⇒ auto)', VM.languageOf('zh') === 'zh' && VM.languageOf('en') === 'en' && VM.languageOf('ja') === 'auto' && VM.languageOf(undefined) === 'auto');
  const rq = VM.dictateRequestOf({ language: 'en', uiLang: 'ja' });
  ok('request = dictate, single_line:false (the chat box is multi-line), locale + language', JSON.stringify(rq) === '{"mode":"dictate","language":"en","locale":"ja-JP","single_line":false}', rq);
  const a = VM.dictateAnswerOf({ request_id: 'dct_1', final_text: 'Hello.', transcript: { text: 'hello', language: 'en' }, rewrite: { status: 'skipped', reason: 'x' }, timings_ms: { total: 9 } });
  ok('the answer = {text: final_text, rewrite, language: transcript.language, request_id}', a.text === 'Hello.' && a.rewrite.status === 'skipped' && a.language === 'en' && a.request_id === 'dct_1' && Object.keys(a).join() === 'text,rewrite,language,request_id', a);
  ok('the recorder numbers: opus webm 32 kbps, auto-stop 170 s < 180 s, 170 s ≈ 680 KB ≪ 8 MB', VM.RECORDER_MIME === 'audio/webm;codecs=opus' && L.bitsPerSecond === 32000 && L.autoStopSeconds === 170 && L.maxSeconds === 180 && (L.bitsPerSecond / 8) * L.autoStopSeconds < L.maxBytes / 10);
}

// ── P1 (lane voice-p1-oauth-teach): termsOf / termKind / teachContextOf + the never-list (RED control on a copy) ──
{
  const KIND = [['commentsBatches', 'ident'], ['DocWindowUi', 'ident'], ['dictation_context', 'ident'], ['doc-window-ui.js', 'file'], ['README.md', 'file'], ['github.com', 'name'], ['Zephyr Team', 'name'], ['kickoff', 'name']];
  const bad = KIND.filter(([w, k]) => VM.termKind(w) !== k);
  ok('termKind table: camel / Pascal / snake = ident, name.ext = file (a host name is not), the rest = name', !bad.length, bad);
  const MS = [
    { role: 'user', content: [{ type: 'text', text: 'open doc-window-ui.js, fix commentsBatches; key dl_abcdefghijklmnop1234 and API_TOKEN=s3cr3tValue, mail ana@example.test, see https://github.com/x?y=1 <system-reminder>hiddenCamelWord</system-reminder>' }] },
    { role: 'assistant', content: [{ type: 'text', text: 'Edited src/doc-model.js and dictation_context; VibeSpace keeps it.' }, { type: 'tool_use', name: 'Bash', input: { command: 'cat toolOnlyName.js' } }] },
    { role: 'system', content: [{ type: 'text', text: 'systemOnlyWord' }] },
  ];
  const terms = VM.termsOf({ messages: MS, files: ['/w/vs/src/lib/chat-input.js'], groupName: 'Voice Lane', known: ['vibespace', 'README.md'] });
  ok('termsOf: file names (given + named) + identifiers + the Task Group name, minus the dictionary (case-insensitive)', gateOf(['chat-input.js', 'doc-window-ui.js', 'commentsBatches', 'doc-model.js', 'dictation_context', 'Voice Lane'].every((t) => terms.includes(t))) && !terms.includes('VibeSpace'), terms);
  const leak = (xs) => xs.filter((t) => /dl_abc|s3cr3t|API_TOKEN|ana@|example\.test|github|hiddenCamelWord|toolOnlyName|systemOnlyWord/.test(t));
  ok('termsOf never-list: no key, env assignment, e-mail, URL host, harness frame, tool argument or system row', !leak(terms).length, leak(terms));
  ok('termsOf ≤ max, distinct', VM.termsOf({ messages: [{ role: 'user', text: Array.from({ length: 80 }, (_, i) => `wordName${i}`).join(' ') }], max: 50 }).length === 50);
  const c = VM.teachContextOf({ title: 'Doc comments', messages: MS, cwd: '/w/vibespace' });
  const LEAK_RE = /dl_abc|s3cr3t|ana@example|hiddenCamelWord|toolOnlyName|systemOnlyWord/;
  ok('teachContextOf: title, source VibeSpace, the person\'s + the agent\'s text, the working directory, Files: — ≤ 6 000', c.title === 'Doc comments' && c.source === 'VibeSpace' && gateOf(c.text.includes('commentsBatches')) && gateOf(c.text.includes('Working directory: vibespace')) && gateOf(/Files: .*doc-window-ui\.js/.test(c.text)) && c.text.length <= 6000, c);
  ok('teachContextOf never-list: no key, env value, e-mail, frame, tool row or system row', !LEAK_RE.test(c.text), c.text);
  ok('teachContextOf cuts at 6 000', VM.teachContextOf({ messages: [{ role: 'assistant', text: 'x'.repeat(9000) }, { role: 'user', text: 'y '.repeat(5000) }] }).text.length <= 6000);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-voice-model-'));
  for (const f of AN_CLOSURE) fs.copyFileSync(path.join(REPO, 'src', f), path.join(dir, f)); // voice-model requires it (PURE → PURE)
  try {
    const src = fs.readFileSync(path.join(REPO, 'src/voice-model.js'), 'utf8');
    const anchor = '  for (const re of SECRET_RES) s = s.replace(re, \'\');';
    fs.writeFileSync(path.join(dir, 'vm.js'), editAnchor(src, anchor, '  // (mutant: the never-list scrub removed)', "src/voice-model.js"));
    const MM = require(path.join(dir, 'vm.js'));
    ok('CONTROL: a copy with the never-list scrub removed leaks the key into the context AND the terms ⇒ the two checks above are RED on it', src.split(anchor).length === 2 && verdictOf(LEAK_RE.test(MM.teachContextOf({ title: 't', messages: MS }).text)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log('⑦ proposalCandidates — words a person SAYS (lane voice-teach-candidates)');
{
  const VM = require(path.join(REPO, 'src/voice-model.js'));
  const B = '`', F = '```';
  const user = (text) => ({ role: 'user', content: [{ type: 'text', text }] });
  const agent = (text) => ({ role: 'assistant', content: [{ type: 'text', text }, { type: 'tool_use', name: 'Bash', input: { command: 'python3 lark_tool.py --chat oc_xxx' } }] });
  // the screenshot's card (userW: ~70 ticked terms) — the same words, in the shapes a Lark tool-heavy conversation has them
  const LARK = [
    user('用 lark_tool.py 查一下 Lark 群里昨天的消息，LarkClient 那个类要不要改？'),
    agent(`I read lark_tool.py: it builds a LarkClient from load_config and asks for a tenant_access_token (or a user_access_token with offline_access). Messages come back with ${B}om_id${B}, ${B}chat_id${B}, ${B}open_id${B}, ${B}union_id${B} and ${B}sender_type${B}; P2P chats use ${B}receive_id_type${B}=open_id.`),
    agent(`The thread walk: thread_id → thread_replies → threads_found; sorting is ${B}ByActiveTimeDesc${B}. The doc side lives in lark_bot.py and lark_docx_media.py: docx_token, obj_type, sheetId, blockInfo, blockToken, base_app_token, table_id, get_node.\n${F}\npython3 lark_tool.py send --as user send_as_user ou_7565 message_id cli_aa97b369e938ded2\n${F}`),
    user('Lark 的图片上传也顺便看看，lark_tool.py 里 replace_image 那段'),
    agent('To sum up: a message is om_id + chat_id, the doc is its docx_token; replying as you needs the user_access_token, the bot uses the tenant_access_token; load_config reads both.'),
    agent('Uploads: image_key from upload_prepare → upload_part → upload_finish (upload_all wraps them); a docx_image needs parent_type + parent_node, block_type 27, then update_text_elements; replace_image / replace_file swap a docx_file; drive_route_token for the drive route. Placeholders in the doc: oc_xxx, ou_xxx, om_xxx. batch_get_id resolves ids. LarkClient keeps the token; cli_aa97b369e938ded2 is the app id.'),
  ];
  const BAD6 = ['cli_aa97b369e938ded2', 'user_access_token', 'tenant_access_token', 'ou_7565', 'oc_xxx', 'receive_id_type'];
  const c = VM.proposalCandidates({ messages: LARK, cwd: '/w/lark' });
  const terms = c.map((x) => x.term);
  console.log(`    proposed (${terms.length}): ${c.map((x) => `${x.term} [${x.why} ${x.seen}/${x.byPerson}${x.pick ? ' ✓' : ''}]`).join(', ')}`);
  const OUT = ['cli_aa97b369e938ded2', ['ou', '7565'].join('_'), 'oc_xxx', 'ou_xxx', 'om_xxx'];
  const top = terms.slice(0, 12);
  ok('the screenshot\'s conversation ⇒ the top-12 chips carry the names AND the identifiers (lark_tool.py, LarkClient, om_id, docx_token, user_access_token — a NAME, not a value)', verdictOf(['lark_tool.py', 'LarkClient', 'om_id', 'docx_token', 'user_access_token'].every((w) => top.includes(w))), top);
  ok('…none of the opaque ids / placeholders (cli_aa97…, ou_7565, oc_xxx, ou_xxx, om_xxx); lark_tool.py and LarkClient still rank in the top 3', !OUT.some((b) => terms.includes(b)) && gateOf(terms.slice(0, 3).includes('lark_tool.py')) && gateOf(terms.slice(0, 3).includes('LarkClient')) && verdictOf(terms.includes('Lark')), terms);
  const base = VM.termsOf({ messages: LARK, cwd: '/w/lark' });
  ok(`the per-project tier's input (termsOf) is untouched: ${base.length} terms incl. all six`, base.length >= 40 && verdictOf(BAD6.every((b) => base.includes(b))), base.length);
  // the census: every row with a term only it rejects; a copy of voice-model.js without that row lets the term through
  const SK = ['sk', 'ant', 'api03', 'Qh7Kd9mZ2pX4vB8nL1wR6yT3'].join('-');           // built at runtime (no literal key in the tree)
  const ROWS = { secret: SK, placeholder: 'oc_xxx', 'vendor-id': ['ou', '7565'].join('_'), 'url-email-digits': 'feishu.cn' };
  ok('census: one row per SHAPE_EXCLUSIONS entry (four: secret, placeholder, vendor-id, url-email-digits), no row without a term', VM.SHAPE_EXCLUSIONS.map(([r]) => r).join() === Object.keys(ROWS).join(), VM.SHAPE_EXCLUSIONS.map(([r]) => r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-voice-cands-'));
  try {
    for (const f of AN_CLOSURE) fs.copyFileSync(path.join(REPO, 'src', f), path.join(dir, f)); // voice-model requires it (PURE → PURE)
    const src = fs.readFileSync(path.join(REPO, 'src/voice-model.js'), 'utf8');
    const said = (w) => w === SK ? { messages: [], groupName: w } : { messages: [user(`look at ${w} please`), agent(`yes, ${w} it is`)] }; // prose scrubs a key: only a group name reaches the row
    for (const [row, w] of Object.entries(ROWS)) {
      const anchor = `['${row}', (w`;
      const f = path.join(dir, `m-${row}.js`);
      fs.writeFileSync(f, editAnchor(src, anchor, `['${row}', () => false, (w`, "src/voice-model.js"));
      const M = require(f);
      const has = (V) => V.proposalCandidates(said(w)).some((x) => x.term === w);
      ok(`census ${row}: rejects ${row === 'secret' ? 'an sk-ant-… key' : w} (first row to match) — RED on a copy without the row`, src.split(anchor).length === 2 && VM.exclusionOf(w) === row && !has(VM) && verdictOf(has(M)));
    }
    // ids allowed: the old field-tail row put back (a copy) drops every *_id / *_token NAME the owner wants proposed
    const f = path.join(dir, 'm-field-tail.js');
    fs.writeFileSync(f, editAnchor(src, "['secret', (w", "['field-tail', (w) => /_(?:id|token|key|secret|type|ts|at)$/i.test(w)],\n  ['secret', (w", "src/voice-model.js"));
    const old = require(f).proposalCandidates({ messages: LARK, cwd: '/w/lark' }).map((x) => x.term);
    ok('RED CONTROL: a copy with the old field-tail row proposes none of om_id / docx_token / user_access_token', !['om_id', 'docx_token', 'user_access_token'].some((w) => old.includes(w)) && old.length < terms.length, old);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  // a secret VALUE never reaches the card: an sk-ant-… key and a PEM block, twice each, in the person's own text and the group name
  const PEM = ['-----BEGIN', 'RSA', 'PRIVATE', 'KEY-----'].join(' ') + '\nMIIEowIBAAKCAQEAx9Zb4qLmNoPrStUvWxYz0123456789AbCdEf\n' + ['-----END', 'RSA', 'PRIVATE', 'KEY-----'].join(' ');
  const S = VM.proposalCandidates({ messages: [user(`my key is ${SK}, again ${SK}`), user(`${PEM}\n${PEM}`), agent(`never paste ${SK} here`)], groupName: SK }).map((x) => x.term);
  ok('a secret VALUE (an sk-ant-… key, a PEM block) is never proposed — not from the person\'s text, not as a group name', !S.some((t) => /sk-ant|MIIE|BEGIN|PRIVATE|Qh7Kd9/.test(t)), S);
  // preselection: the person's words, and files / PascalCase names seen twice; a Capitalized word only the agent used waits unticked
  const P = VM.proposalCandidates({ messages: [user('ask jane.doe about the plan'), agent('Open Settings → Plugins; then Settings again. TeachEngine reads voice-model.js and thread_id; voice-model.js, thread_id and TeachEngine stay.')] });
  const pk = Object.fromEntries(P.map((x) => [x.term, x.pick]));
  ok('preselection: byPerson (jane.doe) and seen ≥ 2 file / PascalCase / identifier (voice-model.js, TeachEngine, thread_id — ids included) start selected; an agent-only Capitalized word (Settings) does not', pk['jane.doe'] === true && pk['voice-model.js'] === true && pk.TeachEngine === true && pk.thread_id === true && pk.Settings === false, P);
  ok('…a word seen once and not by the person is no candidate at all (Plugins); the dictionary drops a known word', !('Plugins' in pk) && !VM.proposalCandidates({ messages: [user('ask jane.doe')], known: ['JANE.DOE'] }).length);
}

console.log('⑧ the evidence ledger (lane voice-dictionary-nag) — a dismissal consumes the evidence; only a NEW dictation re-earns a word');
{
  const D = 24 * 3600e3, MIN = 60e3, SL = VM.SUGGEST_LIMITS;
  const u = (text) => ({ role: 'user', content: [{ type: 'text', text }] });
  const a = (text) => ({ role: 'assistant', content: [{ type: 'text', text }] });
  const terms = (cs) => cs.map((c) => c.term);
  ok('the bounds are said: a new item waits 24 h after a dismissal, ≤ 2 000 words, ≤ 32 evidence / ≤ 64 consumed keys a word, ≤ 24 words an item — and NO quiet period or retire count exists',
    SL.afterDismissMs === D && SL.ledgerMax === 2000 && SL.evidenceMax === 32 && SL.consumedMax === 64 && SL.itemTerms === 24 && !('quietMs' in SL) && !('retireAfter' in SL) && !VM.retiredOf && !VM.ledgerRestore, SL);
  const k1 = VM.messageKey({ role: 'user', text: 'we use CLAUDE.md here' });
  ok('messageKey: the same message read again is the SAME evidence; another role or text is another', k1 === VM.messageKey({ role: 'user', text: 'we use CLAUDE.md here' }) && k1 !== VM.messageKey({ role: 'agent', text: 'we use CLAUDE.md here' }) && k1 !== VM.messageKey({ role: 'user', text: 'we use CLAUDE.md here.' }));
  const OLD = [u('we use CLAUDE.md here'), a('Sure — CLAUDE.md is read first.')];
  const c0 = VM.proposalCandidates({ messages: OLD });
  const cm = c0.find((c) => c.term === 'CLAUDE.md');
  ok('a candidate carries its occurrences (occ: the message keys, who said it) — the evidence', !!cm && cm.occ.length === 2 && gateOf(cm.occ.some((o) => o.byPerson)) && verdictOf(cm.occ.every((o) => typeof o.key === 'string')), cm);
  let L = VM.ledgerSuggested(null, c0, 1000);
  ok('shown ⇒ its occurrences become the word\'s evidence (evidenceOf = the count since the last dismissal)', VM.evidenceOf(L, 'claude.md') === 2);
  L = VM.ledgerDismissed(L, ['CLAUDE.md'], 2000);
  const again = VM.proposalCandidates({ messages: [...OLD, u('and Zorble twice: Zorble')], ledger: L });
  ok('a DISMISSAL consumes the evidence: the count is 0, and the SAME messages read again (no new dictation) never re-earn it — at any hour, a year later too', VM.evidenceOf(L, 'CLAUDE.md') === 0 && !terms(again).includes('CLAUDE.md') && gateOf(terms(again).includes('Zorble')) && !terms(VM.proposalCandidates({ messages: OLD, ledger: L })).length, terms(again));
  const fresh = VM.proposalCandidates({ messages: [...OLD, u('please open CLAUDE.md again')], ledger: L });
  const cf = fresh.find((c) => c.term === 'CLAUDE.md');
  ok('a NEW dictation that says it re-earns the word — counted from the new message ONLY (seen 1, byPerson 1), preselected', !!cf && cf.seen === 1 && cf.byPerson === 1 && gateOf(cf.pick) && cf.occ.length === 1, cf);
  ok('an agent\'s new mention alone (weight 1) does not re-earn it — the same ≥ 2 the first suggestion needed', !terms(VM.proposalCandidates({ messages: [...OLD, a('I touched CLAUDE.md.')], ledger: L })).includes('CLAUDE.md'));
  let L2 = VM.ledgerSuggested(L, fresh, 3000);
  L2 = VM.ledgerDismissed(L2, ['claude.MD'], 4000);
  ok('dismissed again ⇒ that new evidence is consumed too (case-insensitive) — never a blacklist: a third new mention re-earns it', !terms(VM.proposalCandidates({ messages: [...OLD, u('please open CLAUDE.md again')], ledger: L2 })).includes('CLAUDE.md') && verdictOf(terms(VM.proposalCandidates({ messages: [...OLD, u('CLAUDE.md, third time')], ledger: L2 })).includes('CLAUDE.md')));
  ok('加入 (ledgerAdded) takes the words out of the ledger — the vendor\'s dictionary (`known`) holds them from then on', !('claude.md' in VM.ledgerAdded(L2, ['CLAUDE.MD']).words));
  ok('RULE 1 is ONE function: evidenceRule(candidates, ledger) is what proposalCandidates applies — the same answer called directly', JSON.stringify(VM.evidenceRule(VM.proposalCandidates({ messages: [...OLD, u('and Zorble twice: Zorble')] }), L)) === JSON.stringify(again));
  ok('ledgerOf drops junk (a key that is not its term\'s lower case, a non-object, non-string keys, non-number stamps)', verdictOf((() => { const j = VM.ledgerOf({ words: { 'claude.md': { term: 'CLAUDE.md', evidence: ['m1', 7, 'm1'], consumed: null, suggestedAt: [1, 'x'] }, wrong: { term: 'Other' }, bad: 7 } }); return Object.keys(j.words).join() === 'claude.md' && j.words['claude.md'].evidence.join() === 'm1' && j.words['claude.md'].suggestedAt.join() === '1'; })()));
  let big = null;
  for (let i = 0; i < SL.ledgerMax + 5; i++) big = VM.ledgerSuggested(big, ['w' + i + 'x'], 1000 + i);
  ok('the bound: 2 005 words ⇒ 2 000 kept, the least recently touched out', Object.keys(big.words).length === SL.ledgerMax && !('w0x' in big.words) && !('w4x' in big.words) && 'w5x' in big.words && 'w2004x' in big.words);
  let many = null;
  for (let i = 0; i < 80; i++) { many = VM.ledgerSuggested(many, [{ term: 'Zed', occ: [{ key: 'k' + i, byPerson: true }] }], 10 + i); if (i % 10 === 9) many = VM.ledgerDismissed(many, ['Zed'], 20 + i); }
  ok('a word\'s lists are bounded: ≤ 32 evidence, ≤ 64 consumed keys (the oldest out), ≤ 8 stamps', many.words.zed.consumed.length === 64 && many.words.zed.consumed[63] === 'k79' && many.words.zed.suggestedAt.length === 8);
  // THE PACING (rule 2): one open item ⇒ update; a day after a dismissal ⇒ wait; never a clock read inside
  ok('pacing: a suggestion item OPEN ⇒ update (its words merge in place — never a second item)', VM.suggestionPace({ open: true, ledger: L, now: 10 }).act === 'update');
  const pw = VM.suggestionPace({ ledger: L, now: 2000 + D - 1 }), pf = VM.suggestionPace({ ledger: L, now: 2000 + D });
  ok('pacing: a dismissal on this instance less than 24 h ago ⇒ wait (until = that dismissal + 24 h); at 24 h ⇒ file; an empty ledger ⇒ file; no clock ⇒ wait',
    pw.act === 'wait' && pw.why === 'after-dismissal' && pw.until === 2000 + D && pf.act === 'file' && VM.suggestionPace({ now: 0 }).act === 'file' && VM.suggestionPace({ ledger: L }).act === 'wait', { pw, pf });
  ok('mergeTerms: the item\'s words first, deduped case-insensitively, ≤ 24', VM.mergeTerms(['Lark', 'Notion'], ['lark', 'Zed']).join() === 'Lark,Notion,Zed' && VM.mergeTerms(Array.from({ length: 30 }, (_, i) => 'a' + i), []).length === 24);
  const ledgerSrc = (() => { const t = fs.readFileSync(path.join(REPO, 'src/voice-model.js'), 'utf8'); return t.slice(t.indexOf('THE EVIDENCE LEDGER'), t.indexOf('function mergeTerms')); })();
  ok('the clock is injected: the ledger + pacing code reads no Date.now / new Date', ledgerSrc.length > 2000 && !/Date\.now|new Date/.test(ledgerSrc));

  // THE MEASURED FIXTURE (the fleet user's instance, 2.369.318, data/user-todos.json): 20 suggestions in 8 days — 10 on one
  // day, 4 on the last — «CLAUDE.md» 7×, «Claude» 5, «Lark» 4, «DocuSign» 3, «Confidential» / «Finance» / «Notion» / «GitHub» 2
  // (the brief's own 2× words, one swapped for a product name). The SAME words came back with NO new dictation of them: a
  // conversation's old messages were read again at each later dictation. Six conversations, each with its old message;
  // each row = one dictation [hour since day 0 09:00, conversation] that adds ONE new message with a new word.
  const CONVS = { A: 'we use CLAUDE.md here', B: 'ask Claude about it', C: 'post it in Lark first', D: 'the DocuSign flow, Confidential for Finance', E: 'DocuSign it, then GitHub and Notion', F: 'mirror GitHub into Notion' };
  const EV = [[0, 'A'], [3, 'B'], [25, 'A'], [26, 'C'], [27, 'B'], [28, 'A'], [29, 'D'], [30, 'C'], [31, 'B'], [32, 'A'], [33, 'D'], [34, 'C'],
    [50, 'B'], [75, 'A'], [122, 'E'], [146, 'C'], [170, 'A'], [172, 'B'], [174, 'A'], [176, 'F']];
  const NEW = ['Quillon', 'Brasko', 'Ferrand', 'Gattle', 'Hobson', 'Ivrey', 'Jasker', 'Kelvane', 'Lorrin', 'Mavrin', 'Nolton', 'Orsby', 'Pellam', 'Quorra', 'Rendle', 'Stavik', 'Tolvar', 'Ulmer', 'Varden', 'Wexley'];
  const H = 3600e3, T0 = Date.UTC(2026, 9, 13, 16);
  const windows = () => { const w = {}; for (const k of Object.keys(CONVS)) w[k] = [u(CONVS[k])]; return w; };
  const tally = (rows) => { const n = {}; for (const ws of rows) for (const x of ws) n[x] = (n[x] || 0) + 1; return n; };
  // BEFORE (the shipped engine: a card + a For-you item per conversation, the vendor's dictionary the only subtraction)
  const wb = windows();
  const before = EV.map(([, cv], i) => { wb[cv].push(u(`and ${NEW[i]} twice: ${NEW[i]}`)); return VM.proposalCandidates({ messages: wb[cv] }).filter((c) => c.pick).map((c) => c.term); });
  const nb = tally(before);
  ok('the measured fixture reproduces the incident on the shipped rule: 20 items in 8 days (10 on one day, 4 on the last), CLAUDE.md 7× · Claude 5 · Lark 4 · DocuSign 3 · Confidential / Finance / Notion / GitHub 2 — none of them dictated again',
    before.filter((x) => x.length).length === 20 && EV.filter(([h]) => h >= 24 && h < 48).length === 10 && EV.filter(([h]) => h >= 168).length === 4 && Math.floor(EV[EV.length - 1][0] / 24) + 1 === 8
    && nb['CLAUDE.md'] === 7 && nb.Claude === 5 && nb.Lark === 4 && nb.DocuSign === 3 && verdictOf(['Confidential', 'Finance', 'Notion', 'GitHub'].every((w) => nb[w] === 2)), nb);
  // AFTER: the same dictations through the ledger + the pacing; the person dismisses each item 20 minutes after it is filed
  const replay = (V) => {
    const w = windows();
    let led = V.ledgerOf(null), open = null, filed = 0, maxOpen = 0;
    const items = [];
    EV.forEach(([h, cv], i) => {
      const at = T0 + h * H;
      if (open && at >= open.answerAt) { led = V.ledgerDismissed(led, open.terms, open.answerAt); open = null; }
      w[cv].push(u(`and ${NEW[i]} twice: ${NEW[i]}`));
      const cands = V.proposalCandidates({ messages: w[cv], ledger: led });
      const pick = cands.filter((c) => c.pick);
      if (!pick.length) return;
      const pace = V.suggestionPace({ open: !!open, ledger: led, now: at });
      led = V.ledgerSuggested(led, pick, at);   // shown — on the sheet's card at least
      if (pace.act === 'wait') return;
      if (pace.act === 'update') open.terms = V.mergeTerms(open.terms, pick.map((c) => c.term));
      else { open = { terms: pick.map((c) => c.term), answerAt: at + 20 * MIN }; filed++; items.push(open); }
      maxOpen = Math.max(maxOpen, 1);
    });
    return { n: tally(items.map((x) => x.terms)), filed, maxOpen, led };
  };
  const after = replay(VM);
  const REPEATED = ['CLAUDE.md', 'Claude', 'Lark', 'DocuSign', 'Confidential', 'Finance', 'Notion', 'GitHub'];
  ok(`AFTER (the evidence ledger + the pacing, every item dismissed, no new dictation of the words): CLAUDE.md in ${after.n['CLAUDE.md']} item (ONCE); every repeated word at most once; ${after.filed} items in the 8 days (was 20), never two open`,
    after.n['CLAUDE.md'] === 1 && gateOf(REPEATED.every((x) => (after.n[x] || 0) <= 1)) && after.filed < 20 && after.maxOpen <= 1, after.n);
  const reEarn = VM.proposalCandidates({ messages: [u(CONVS.A), u('open CLAUDE.md again please')], ledger: after.led });
  ok('…and once the person DICTATES it again (a new message), CLAUDE.md is a candidate again — never a blacklist', verdictOf(terms(reEarn).includes('CLAUDE.md')), terms(reEarn));
  // THE MUTANT: a voice-model copy whose candidate rule subtracts only `known` (rule 1 dropped) ⇒ the same replay is RED
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-vm-ledger-'));
  try {
    for (const f of AN_CLOSURE) fs.copyFileSync(path.join(REPO, 'src', f), path.join(dir, f)); // voice-model requires it (PURE → PURE)
    const src = fs.readFileSync(path.join(REPO, 'src/voice-model.js'), 'utf8');
    const needle = '  return ledger ? evidenceRule(ranked, ledger) : ranked;';
    ok('the mutant\'s needle occurs exactly once', src.split(needle).length === 2);
    fs.writeFileSync(path.join(dir, 'vm.js'), editAnchor(src, needle, '  return ranked; // (mutant: only `known` is subtracted)', "src/voice-model.js"));
    const mut = replay(require(path.join(dir, 'vm.js')));
    ok(`CONTROL RED: the candidate rule that subtracts only \`known\` ⇒ CLAUDE.md in ${mut.n['CLAUDE.md']} items on the same fixture (> 1) — the check above fails on it`, mut.n['CLAUDE.md'] > 1, mut.n);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
