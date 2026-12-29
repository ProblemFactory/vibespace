#!/usr/bin/env node
// «ALLOW FOR 1 HOUR» — SOURCE PINS (fast, text only — lane lg-text-legs-2, B-94d3 part two). MOVED from the heavy
// scripts/test-vault-hour-grant.mjs, where each was the SOURCE HALF of a leg whose behaviour half stays there (its behaviour legs and every
// control stay there): Ⓥb the refusal's words (src/lib/vault-use-row.js + zh), Ⓦa the Save route's road (src/routes/vault.js),
// Ⓩb the zh/ja words of the preview and the stale-grant refusal (src/lib/vault-use-row.js, src/lib/i18n-zh.js, src/lib/i18n-ja.js),
// Ⓨb / ⓒa the zh (and ja) words of the stale-grant refusal and the half-saved dialog.
// ⓛ (主开发 r11396, lane bl-vault): the vault-use door's leave-out sentence — its three values, both conditions (the page's model
// src/lib/principal-picker-model.js exceptHoldsConversation), and that no other page draws it.
// Each block reads the file it pins BY NAME, so ci.mjs's affected rule selects this suite on a change of that file.
// Run: node scripts/test-vault-hour-grant-pins.mjs
import './scratch.mjs';   // FIRST (B-ba47): a suite that reads a home or loads a module that does takes the re-home before any of its code (§113 THE ROW: a NEW one takes the import)
import fs from 'node:fs';
import path from 'node:path';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ZH = (await import(new URL('../src/lib/i18n-zh.js', import.meta.url).href)).default;
const JA = (await import(new URL('../src/lib/i18n-ja.js', import.meta.url).href)).default;
let pass = 0, fail = 0;
const TAG = '';
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError('ok(): the leg name is not a string — a swapped call (scripts/lib/check.mjs)'); if (c) { pass++; console.log('  ✓ ' + n + TAG); } else { fail++; console.error('  ✗ ' + n + TAG + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };

console.log('Ⓥb the refusal names the member (source half)');
{
  const src = fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf8');
  const KEY = 'Name the hosts {name} may use it for — a host name or address each (never «any host»)';
  ok(!!(/if \(plan\.refused\) return \{ error: t\('Name the hosts \{name\} may use it for/.test(src) && /^请写明 \{name\} 可用于哪些主机/.test(String(ZH[KEY]))), 'Ⓥb a member with nothing to send and no window is still refused — and the refusal NAMES it («请写明 {name} 可用于哪些主机…», the hub\'s `principal` too)', { zh: ZH[KEY] });
}

console.log('Ⓦa the Save route goes through the door (source half)');
{
  const route = fs.readFileSync(path.join(REPO, 'src/routes/vault.js'), 'utf8');
  ok(!!(/run\.saveRow\(String\(b\.id/.test(route)), 'Ⓦa the owner\'s Save that leaves out the member holding a LIVE window (the Save route → the door\'s saveRow)');
}

console.log('Ⓩb the words (source half)');
{
  const KEYS = ['{name} will no longer be excluded', 'This grant changed while the dialog was open — close it and open it again'];
  const src = fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf8');
  ok(!!(KEYS.every((k) => ZH[k] && JA[k]) && ZH[KEYS[0]] === '{name} 将不再被排除' && /t\('\{name\} will no longer be excluded'/.test(src)), 'Ⓩb the words: the preview names an exception the Save takes away («{name} 将不再被排除»); an exception the dialog never drew (except_unnamed) says «这个授权在对话框打开期间变了…»', { zh: KEYS.map((k) => ZH[k]) });
}


console.log('Ⓨb the stale-grant refusal\'s words (dictionary half)');
{
  const KEY = 'This grant changed while the dialog was open — close it and open it again';
  ok(!!(String(ZH[KEY] || '') === '这个授权在对话框打开期间变了 — 关掉再打开一次'), 'Ⓨb a refusal that remains never says «Name the hosts Narrator may use it for»: «这个授权在对话框打开期间变了 — 关掉再打开一次»', { zh: ZH[KEY] });
}

console.log('ⓒa the half-saved words (dictionary half)');
{
  const NOT = 'The members were saved; the policy was not';
  ok(!!(String(ZH[NOT] || '') === '成员已保存；策略没有保存' && JA[NOT]), 'ⓒa the dialog SAYS «The members were saved; the policy was not» (成员已保存；策略没有保存), in zh and ja', { zh: ZH[NOT], ja: JA[NOT] });
}

console.log('ⓛ the leave-out sentence (主开发 r11396, lane bl-vault): three languages, drawn only while the list holds a conversation, this door only');
{
  const KEY = 'Except holds for a conversation as it is now: if its agent resumes it as a copy, the copy gets a new id and is no longer left out. To keep one out for good, allow the others by name.';
  const ZH_W = '“除了”只对这个对话现在的样子有效：如果它的智能体以副本方式恢复，副本会得到新的编号，不再被排除。想长期排除它，请改为逐个允许其他对话。';
  const JA_W = '「除外」は、この会話の今の姿にだけ効きます。エージェントがそれをコピーとして再開すると、コピーは新しいIDになり、除外されなくなります。ずっと除外したいときは、ほかの会話を名前で一つずつ許可してください。';
  const src = fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf8');
  ok(!!(src.includes(`el('div', 'vw-ak-hint vw-use-leave-out-note', t('${KEY}'))`) && String(ZH[KEY] || '') === ZH_W && String(JA[KEY] || '') === JA_W), 'ⓛa the three values: the en words are the page\'s own t() line, the zh and ja words are the dictionaries\' (plain text, one sentence each)', { zh: ZH[KEY], ja: JA[KEY] });
  const PM = await import(new URL('../src/lib/principal-picker-model.js', import.meta.url).href);
  const C = { kind: 'conversation', key: 'c-1' }, G = { kind: 'group', id: 'g-1' };
  const shown = [[C], [G, C]].map((x) => PM.exceptHoldsConversation(x)), hidden = [[], [G], null, [{ kind: 'everyone' }]].map((x) => PM.exceptHoldsConversation(x));
  ok(!!(shown.every((v) => v === true) && hidden.every((v) => v === false)), 'ⓛb both conditions: a leave-out list holding a conversation (alone, or beside a Task Group) draws it; an empty list, a Task Group only, none, never', { shown, hidden });
  ok(!!(/leaveNote\.hidden = true;\n  body\.append\(leaveNote, \(teams = teamPlaces\(\[\{ door: 'vault-use', resource: row\.id \}\], \{ live: stands \}\)\)\.node\);/.test(src) && /leaveNote\.hidden = !exceptHoldsConversation\(pickToRow\(picker\.knownRows\(\), picker\.selected\(\), exNow, \{ held: exNow \}\)\.except\)/.test(src)), 'ⓛc the page draws it hidden, and drawPreview (the open, every pick, every landing) shows it only while the list the Save would write holds a conversation');
  const lib = path.join(REPO, 'src/lib');
  const others = fs.readdirSync(lib).filter((f) => /\.js$/.test(f) && !['vault-use-row.js', 'principal-picker-model.js', 'i18n-zh.js', 'i18n-ja.js'].includes(f)).filter((f) => { const x = fs.readFileSync(path.join(lib, f), 'utf8'); return x.includes(KEY) || x.includes('exceptHoldsConversation'); });
  ok(others.length === 0, 'ⓛd this door only: no other page draws the sentence or asks the model (the same picker on every other door moves the grant with its conversation, row B-9bf6)', others);
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
