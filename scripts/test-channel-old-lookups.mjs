#!/usr/bin/env node
// test-channel-old-lookups — row B-5ab4 chain follow (lane lg-rewind, 主开发 r6748 (4)): A MESSAGE THAT IS STORED IS FINDABLE. The
// synchronous findRecord is bounded to a log's newest 64 MiB (unit 2a), and a log can pass that even at the release's bounds (a record
// may hold 64 Ki characters of text, its blocks, 8 KiB of raw); so every caller whose miss is a loss a person meets — a picture that
// «does not exist», a reply's parent not found, a reaction or a recall refused, a message's details not found — AWAITS the store's
// findRecordAsync (a send's road: its lookUpRecord, the same walk with «could not be read» as an answer of its own). FAST, a source census over the engine and its family (no hub, no vendor): each moved caller awaits the awaiting
// lookup and reads no synchronous one; the synchronous lookups LEFT are named, each with why its miss is not such a loss; a planted
// revert of one caller is red by name.
// Run: node scripts/test-channel-old-lookups.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
// a function's body by its header (two-space indent: the engine family's own functions), to its closing line
const bodyOf = (text, name) => {
  const m = new RegExp(`\\n  (?:async )?function ${name}\\(`).exec(text);
  if (!m) return null;
  const end = text.indexOf('\n  }\n', m.index + 1);
  return end < 0 ? null : text.slice(m.index, end);
};
const SYNC = /\bstore\.findRecord\s*\(/;
// THE MOVED CALLERS: file → function → the awaited lookup it must hold
const MOVED = {
  'src/server/channels-engine.js': { onPushEvent: /await findStored\(/, ownerRecordOf: /await findStored\(/, agentAttachmentAnswer: /await findStored\(/, attachment: /await findStored\(/, storedOf: /await findStored\(/, react: /await savedMessage\(/, unreact: /await savedMessage\(/, recallMessage: /await savedMessage\(/, adapterFor: /findRecord: async \(convId, vendorId\) => \{ const r = await savedMessage\(/ },
  'src/server/channels-access.js': { readAroundFor: /await store\.findRecordAsync\(/ },
  'src/server/channels-outbound.js': { storedRecord: /await road\(\(\) => store\.lookUpRecord\(/, replyTargetFor: /await storedRecord\(/, replyRecheck: /await storedRecord\(/, topicOfAnswered: /await storedRecord\(/, propose: /await replyTargetFor\(/, proposeReaction: /await storedRecord\(/, proposeRecall: /await storedRecord\(/ },
};
// THE SYNCHRONOUS LOOKUPS LEFT, each with why a miss past the bound is not a loss a person meets
const LEFT = {
  'src/server/channels-engine.js': {
    msgHeld: 'its two callers: the pass\'s «already stored?» for records NEWER than the newest stored — always inside the newest 64 MiB; and fetchMissing\'s judge of a feed hit — a miss past the bound costs one paced, metered messageById read (deduped on store), no loss to a person (r7024)',
    storedHit: "a vendor search hit's «already stored?»: past the bound it shows once, as the vendor's addition (the local search, the same 64 MiB budget, did not show it either)",
    vendorSearch: "the `storedAt` hint the adapter calls synchronously per item: past the bound it costs that hit one metadata read, nothing lost (awaiting would walk the log once per hit)",
  },
  'src/server/channels-access.js': { readAroundFor: 'the fallback for a store with no awaiting form only' },
};
function census(texts) {
  const missing = [], stale = [], unnamed = [];
  for (const [rel, fns] of Object.entries(MOVED)) {
    const t = texts[rel];
    for (const [fn, re] of Object.entries(fns)) {
      const b = bodyOf(t, fn);
      if (!b) { stale.push(`${rel} ${fn}`); continue; }
      if (!re.test(b)) missing.push(`${rel} ${fn}`);
      if (SYNC.test(b) && !(LEFT[rel] && LEFT[rel][fn])) missing.push(`${rel} ${fn} (a synchronous lookup)`);
    }
  }
  for (const [rel, t] of Object.entries(texts)) {
    const lines = t.split('\n');
    lines.forEach((l, i) => {
      if (/^\s*(\/\/|\*)/.test(l) || !SYNC.test(l)) return;
      let k = i; while (k >= 0 && !/^  (?:async )?function \w+\(/.test(lines[k])) k--;
      const fn = k >= 0 ? /function (\w+)\(/.exec(lines[k])[1] : '(top)';
      if (!(LEFT[rel] && LEFT[rel][fn])) unnamed.push(`${rel}:${i + 1} ${fn}`);
    });
  }
  return { missing, stale, unnamed };
}
const FILES = ['src/server/channels-engine.js', 'src/server/channels-access.js', 'src/server/channels-outbound.js'];
const texts = Object.fromEntries(FILES.map((f) => [f, read(f)]));
const c = census(texts);
ok(!c.missing.length && !c.stale.length, `every caller whose miss is a loss a person meets AWAITS the lookup that finds a stored message at any depth (${Object.values(MOVED).reduce((n, o) => n + Object.keys(o).length, 0)} functions)`, c);
ok(!c.unnamed.length, `the synchronous lookups left are the named ones, each with why its miss past the bound is not such a loss (${Object.values(LEFT).reduce((n, o) => n + Object.keys(o).length, 0)})`, c.unnamed);
const wb = read('src/channels/webhook.js');
ok((wb.match(/await findRecord\(convId, /g) || []).length === 2, "the webhook adapter awaits the engine's lookup for a reply's anchor (two sites) — a reply to an old message is not refused");
const ge = read('src/server/groups-engine.js'), oo = bodyOf(ge, 'originalsOf');
ok(!!oo && /store\.findRecordsBounded\(/.test(oo) && /if \(c\.partial\) return \{ keep: true \};/.test(ge), "groups' originalsOf stays bounded: a set it leaves partial withholds the stashed wake and asks one refill (unit 2c's C1 / C2)");
// RED: the two callers that hold one and the same line, reverted to the synchronous lookup, are both named
const red = { ...texts, 'src/server/channels-engine.js': anchored(texts['src/server/channels-engine.js'], "    const at = id ? await savedMessage(adapterId, convId, id) : { record: null };", "    const at = id ? { record: store.findRecord(adapterId, convId, id) } : { record: null };", 'react and unreact on the synchronous lookup', { count: 2 }) };
const rc = census(red);
ok(['react', 'unreact'].every((f) => rc.missing.some((x) => x.includes(` ${f} (`)) && rc.unnamed.some((x) => x.endsWith(` ${f}`))), 'RED CONTROL: a react and an unreact reverted to the bounded synchronous lookup are named by the census — the legs above are red on it', rc);
report();
