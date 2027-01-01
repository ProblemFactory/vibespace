#!/usr/bin/env node
// i18n dictionary lint, run as part of `npm run build` (2.212.0, user ask:
// stop the accumulating esbuild duplicate-key warnings).
//
// HARD FAIL on duplicate keys: in a JS object literal the LAST entry silently
// wins, so a duplicate is never harmless — a conflicting re-add OVERRIDES the
// original translation everywhere it was used (real case: "Vendor" 服务商 →
// 供应商 and "Machine" 远程主机 → 机器 shipped as silent overrides for weeks).
// Same-spelling-different-meaning needs tc(ctx, str), not a re-add (§16).
//
// WARN (non-fatal) on: zh/ja key parity gaps, and translations that lose a
// {param} or an HTML tag present in their key.
//
// HARD FAIL on a MISSING For-you NOTICE translation (vault-agent-own round 18/19;
// lane job-notify-user r4 widens it to the jobs engine): a userTodos notice
// carries `i18n: { text: { key: '…' }, detail: [{ key: '…' }] }` in SERVER
// source — NOT a t() call, so the dict-only lint above never sees it (the jobs
// engine's eight For-you keys shipped with no zh / ja and every gate green).
// THE ROAD (exported) scans each listed surface's literal `key:` AND `detail:`
// notice keys (single/double/backtick-quoted, a ${…} template skipped) — and
// the jobs engine's template TABLE (src/job-model.js FOR_YOU_WORDS, a table of
// keys, not `key:` literals) — and REQUIRES each as a REAL dict ENTRY in BOTH
// dicts (a quoted key then `:`, outside a full-line comment — so a prose/comment
// mention never falsely passes).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { dictEntries } from './i18n-extract.mjs';

const lib = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lib');
const DICTS = ['i18n-zh.js', 'i18n-ja.js'].map((f) => path.join(lib, f));
// the server surfaces whose literal notice keys are FOR the owner (widen as other surfaces adopt the i18n-notice shape)
const NOTICE_SRC = ['src/server/vault-run-door.js', 'src/server/jobs-wiring.js', 'src/jobs.js', 'src/server/browser-dialogs.js', 'src/server/browser-logins.js', 'src/browser-login.js', 'src/server/setting-holds.js' /* lane setting-doors pick 2: the hold store's notices and its return toast */].map((p) => path.join(path.dirname(fileURLToPath(import.meta.url)), '..', p));
// …and the server's key TABLES (each value a key the client words with t()): the jobs engine's For-you templates
export const noticeKeyTables = () => {
  const req = createRequire(import.meta.url), RT = req('../src/relay-token.js'), BL = req('../src/browser-login.js');
  return [
    { name: 'src/job-model.js FOR_YOU_WORDS', keys: Object.values(req('../src/job-model.js').FOR_YOU_WORDS) },
    // 主开发 r8170 (3) (lane nl-mounts): the «refused-storage» copy in the words of its own cause
    { name: 'src/job-model.js REFUSED_STORAGE_WORDS', keys: Object.values(req('../src/job-model.js').REFUSED_STORAGE_WORDS) },
    // lane frp-token-proof: the frp plugin's For-you words (the dropped login, the retirement) are constants in src/relay-token.js
    { name: 'src/relay-token.js DROPPED_TEXT / DROPPED_DETAIL / RETIRED_TEXT / RETIRED_DETAIL', keys: [RT.DROPPED_TEXT, ...Object.values(RT.DROPPED_DETAIL), RT.RETIRED_TEXT, RT.RETIRED_DETAIL] },
    // lane engine-spi-egress L1b r2: the For-you words of a refused OWNER's program (and its why) are constants in src/browser-builds.js
    { name: 'src/browser-builds.js PROGRAM_NOTICE_WORDS / PROGRAM_WHY_WORDS', keys: [...Object.values(req('../src/browser-builds.js').PROGRAM_NOTICE_WORDS), ...Object.values(req('../src/browser-builds.js').PROGRAM_WHY_WORDS)] },
    // row B-e523: the For-you words of a conversation's own browser that cannot start
    { name: 'src/browser-builds.js OLDER_NOTICE_WORDS', keys: Object.values(req('../src/browser-builds.js').OLDER_NOTICE_WORDS) },
    { name: 'src/browser-builds.js NEWER_STAYS_WORDS', keys: Object.values(req('../src/browser-builds.js').NEWER_STAYS_WORDS) },
    { name: 'src/browser-builds.js OWN_NOTICE_WORDS', keys: Object.values(req('../src/browser-builds.js').OWN_NOTICE_WORDS) },
    // B-cf42: the one For-you notice of an engine whose running kernel answers otherwise than its probe
    { name: 'src/browser-builds.js LIVE_KERNEL_WORDS', keys: Object.values(req('../src/browser-builds.js').LIVE_KERNEL_WORDS) },
    // B-0645 cure: the For-you notice of a download folder not confirmed put back (src/browser-mediation.js FOLDER_LOST_WORDS)
    { name: 'src/browser-mediation.js FOLDER_LOST_WORDS', keys: Object.values(req('../src/browser-mediation.js').FOLDER_LOST_WORDS) },
    // lane engine-spi-egress L3: the one notice of the 2026-11-cloak-to-plugin migration (and a running record's words)
    { name: 'src/server/migrations.js CLOAK_PLUGIN_WORDS', keys: Object.values(req('../src/server/migrations.js').CLOAK_PLUGIN_WORDS) },
    // lane hub-loop-stalls round 3: why a profile stopped / why samples were not taken — ONE table the journal line and ⚙ Diagnostics both say
    { name: 'src/loop-hold.js PROFILE_STOPPED / PROFILE_UNSAMPLED', keys: (() => { const LH = req('../src/loop-hold.js'); return [...Object.values(LH.PROFILE_STOPPED), LH.PROFILE_STOPPED_ANY, ...Object.values(LH.PROFILE_UNSAMPLED), LH.PROFILE_UNSAMPLED_ANY, ...Object.values(LH.PROFILE_REFUSED), LH.PROFILE_REFUSED_ANY]; })() },
    // B-8dcf item two: what a person's own settings file met at a claude start — the hub's notices, worded by t() on the page
    { name: 'src/settings-file-words.js SETTINGS_FILE_WORDS', keys: Object.values(req('../src/settings-file-words.js').SETTINGS_FILE_WORDS) },
    { name: 'src/settings-file-words.js PROVIDER_BILLING_WORDS', keys: Object.values(req('../src/settings-file-words.js').PROVIDER_BILLING_WORDS) },   // lane lg-providers: a provider start's two billing kinds
    { name: 'src/managed-claude-settings.js MANAGED_HELPER_WORDS', keys: Object.values(req('../src/managed-claude-settings.js').MANAGED_HELPER_WORDS) },   // lane lg-providers: a provider start refused under a managed key helper
    // B-1bdf (unit 1, 2a, U3a; r9522): the sign-in notice's card and Seen sentences — the ssh kind's, the other stores', each worded by t() on the page
    { name: 'src/server/sign-in-notice.js cardText / STORE_CARD / SEEN*', keys: (() => { const S = req('../src/server/sign-in-notice.js'); return [S.cardText('read'), S.cardText('name'), S.cardText('read', true), S.cardText('name', true), ...Object.values(S.STORE_CARD), S.SEEN, S.SEEN_PAIRED, S.SEEN_STORE, S.SEEN_KUBE, S.SEEN_PRINT, S.SEEN_SELF]; })() },
    // B-6c55: a locked conversation's resume that cannot keep its 1M ask — the hub's notice, worded by t() on the page
    { name: 'src/lock-context.js NO_LONG_CONTEXT', keys: [req('../src/lock-context.js').NO_LONG_CONTEXT] },
    { name: 'src/resume-continuity.js PUT_OFF', keys: [req('../src/resume-continuity.js').PUT_OFF, req('../src/resume-continuity.js').PUT_OFF_GONE, req('../src/resume-continuity.js').RAN_GONE, req('../src/resume-continuity.js').RAN_GONE_ON, req('../src/resume-continuity.js').WAITS_FOR_PAYER, req('../src/resume-continuity.js').WAITS_PAYER_UNKNOWN, req('../src/resume-continuity.js').WAITS_SIGNED_OUT] },   // r15159: a restart that could not go to the account picked for the conversation, a start whose last account was removed — the hub's notice, worded by t() on the page
    // 主开发 r15029: a resume whose saved model the provider does not serve started on the provider's own — the hub's notice, worded by t() on the page
    { name: 'src/stated-picks.js NOT_SERVED', keys: [req('../src/stated-picks.js').NOT_SERVED] },
    { name: 'src/stated-picks.js LEFT_BY_FORK, LEFT_UNKNOWN, LEFT_GONE, LEFT_HERE', keys: [req('../src/stated-picks.js').LEFT_BY_FORK, req('../src/stated-picks.js').LEFT_UNKNOWN, req('../src/stated-picks.js').LEFT_GONE, req('../src/stated-picks.js').LEFT_HERE] },   // row B-a545: a fork whose account does not take its source's model
    // B-c9ed: THE picture rule's refusal words — a table of keys, worded by t() at the picture door (src/lib/image-attach.js)
    { name: 'src/image-attach-rule.js REFUSAL_WORDS', keys: Object.values(req('../src/image-attach-rule.js').REFUSAL_WORDS) },
    // batch 20 cure: the reopen road's frame the just-started conversation cannot take yet — the route hands the key, the page words it
    { name: 'src/image-attach-rule.js REPLY_WORDS', keys: Object.values(req('../src/image-attach-rule.js').REPLY_WORDS) },
    // unit «billing pick alive»: a subscription pick set the machine's key helper aside — the hub's notice, worded by t() on the page
    { name: 'src/billing-pick.js HELPER_SET_ASIDE', keys: Object.values(req('../src/billing-pick.js').HELPER_SET_ASIDE) },
    // lane browser-login r23 (M2): every For-you notice template in src/browser-login.js NOTICE
    { name: 'src/browser-login.js NOTICE', keys: Object.values(BL.NOTICE || {}).flatMap((v) => [v.text, v.detail]) },
  ];
};

/** every `key:` / `detail:` sentence-shaped string literal in server source — single/double/backtick-quoted; a `${…}` template
 *  (a key built at run time) is skipped, a short identifier is skipped. Round 19: `detail:` and backtick quotes are now seen. */
export function noticeKeyLiterals(src) {
  const keys = new Set(); const re = /(?<![-'"`])\b(?:key|detail):\s*(['"`])((?:\\.|(?!\1)[^])*?)\1/g; let m;
  while ((m = re.exec(String(src)))) { if (m[1] === '`' && /\$\{/.test(m[2])) continue; const k = m[2].replace(/\\(.)/g, '$1'); if (/[{\s]/.test(k) && k.length > 8) keys.add(k); }
  return [...keys];
}
/** is `key` a REAL object-key entry in the dict text — a quoted key (any quote) followed by `:`, outside a full-line `//` comment?
 *  Round 19: a prose / comment mention of the key string (no trailing `:`, or a full-line comment) never passes (the r18 raw
 *  `includes` falsely passed a comment-only key). Full-line comments only (an inline `// note` after an entry keeps the entry; a
 *  value holding `https://…` is never a full-line comment, so it is never stripped). */
export function dictHasEntry(dictText, key) {
  const code = String(dictText).split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  const q = String(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('([\'"`])' + q + '\\1\\s*:').test(code);
}
/** the notice-key road: srcTexts × their literal notice keys (+ tables' keys, sentence-shaped as the literals are) × dicts →
 *  every (dict, key) whose translation is MISSING. */
export function noticeKeyFailures(srcTexts, dicts, tables = []) {
  const out = [];
  for (const src of srcTexts) for (const k of noticeKeyLiterals(src)) for (const d of dicts) if (!dictHasEntry(d.text, k)) out.push({ dict: d.name, key: k });
  for (const t of tables) for (const k of t.keys) if (typeof k === 'string' && /[{\s]/.test(k) && k.length > 8) for (const d of dicts) if (!dictHasEntry(d.text, k)) out.push({ dict: d.name, key: k, table: t.name });
  return out;
}

function runCli() {
  let dupFail = 0, missFail = 0, warns = 0;
  const keySets = new Map();
  for (const file of DICTS) {
    const name = path.basename(file);
    const seen = new Map(); // key -> { line, value }
    const entries = new Map();
    for (const { key: k, value: v, line } of dictEntries(fs.readFileSync(file, 'utf8'))) {
      if (seen.has(k)) {
        dupFail++;
        const prev = seen.get(k);
        const conflict = prev.value !== v;
        console.error(`✗ ${name}: duplicate key ${k.slice(0, 60)} @${prev.line} and @${line}${conflict ? ` — CONFLICTING translations (${prev.value.slice(0, 24)}… vs ${v.slice(0, 24)}…); the later silently overrides the earlier EVERYWHERE. Same word, different meaning? use tc(ctx, str)` : ' (identical — delete one)'}`);
      } else {
        seen.set(k, { line, value: v });
        entries.set(k, v);
      }
    }
    keySets.set(name, entries);
    // param/tag preservation: every {param} and <tag in the key must appear in
    // the translation (a lost param renders the raw placeholder to users)
    for (const [k, v] of entries) {
      for (const p of k.match(/\{[a-zA-Z0-9_]+\}/g) || []) {
        if (!v.includes(p)) { warns++; console.warn(`⚠ ${name}: ${k.slice(0, 50)} translation loses ${p}`); }
      }
      // real HTML tags only — keys also contain placeholder angle brackets
      // like <device>/<folder> that translations legitimately localize
      for (const tag of k.match(/<(?:b|i|em|strong|code|br|span|a|u|small)[ />]/g) || []) {
        if (!v.includes(tag)) { warns++; console.warn(`⚠ ${name}: ${k.slice(0, 50)} translation loses ${tag.trim()}`); }
      }
    }
  }

  // zh/ja parity — a key translated in one language but forgotten in the other
  const [zh, ja] = [keySets.get('i18n-zh.js'), keySets.get('i18n-ja.js')];
  for (const k of zh.keys()) if (!ja.has(k)) { warns++; console.warn(`⚠ parity: in zh but missing from ja: ${k.slice(0, 60)}`); }
  for (const k of ja.keys()) if (!zh.has(k)) { warns++; console.warn(`⚠ parity: in ja but missing from zh: ${k.slice(0, 60)}`); }

  // the For-you NOTICE-key road (exported above; pinned by test-vault-run-model's RED mutants and test-jobs-engine's planted-key controls)
  const srcTexts = NOTICE_SRC.map((f) => fs.readFileSync(f, 'utf8'));
  const dicts = DICTS.map((f) => ({ name: path.basename(f), text: fs.readFileSync(f, 'utf8') }));
  for (const { dict, key, table } of noticeKeyFailures(srcTexts, dicts, noticeKeyTables())) {
    missFail++;
    console.error(`✗ a For-you notice key is MISSING its translation in ${dict} — ${key.slice(0, 72)}… — ${table ? `a key in ${table}` : 'a key/detail literal in a server notice surface'} needs zh+ja like any chrome string (add it to src/lib/${dict})`);
  }

  if (dupFail || missFail) {
    const parts = [dupFail ? `${dupFail} duplicate key(s)` : null, missFail ? `${missFail} missing translation(s)` : null].filter(Boolean);
    console.error(`\ni18n check FAILED: ${parts.join(' + ')}. Fix before building.`);
    process.exit(1);
  }
  console.log(`i18n check ok (${zh.size} zh / ${ja.size} ja keys${warns ? `, ${warns} warning(s)` : ''})`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) runCli();
