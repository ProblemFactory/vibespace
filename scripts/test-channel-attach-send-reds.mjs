#!/usr/bin/env node
// test-channel-attach-send-reds — THE RED COPIES of test-channel-attach-send (B-574d, 主开发 r17828: the suite stood over ten seconds on a loaded test machine): each rule of an agent's
// attached files removed in a copy of the product turns the leg red that stands for it. The legs are scripts/channel-attach-world.mjs, the same ones that suite runs over the product.
// The controls that build no copy stay there, beside what they judge (⑧ and ⑩'s V10).
// Run: node scripts/test-channel-attach-send-reds.mjs
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';   // lane dc-channels-seams: the engine + its three family files as one text
import { verdictOf } from './lib/check.mjs';
import { require, REPO, pass, ok, STORE, SRC, ROOT, quiet, PNG, pureLegs, clock, now, sendWorld, rig, engineLegs, retentionLegs, awayLegs, goes, routeLegs, gmailLegs, r1PureLegs, r1EngineLegs, r1CliLeg, lupRig, lupLegs, judged, fail } from './channel-attach-world.mjs';

const M = mutantCopies('chan-attach-send', REPO);
// ═══ ⑨ patched-copy controls ═══════════════════════════════════════════════
console.log('⑨ controls: each rule removed in a copy turns its leg red');
const POL = SRC('src/channel-policy.js');
function polCopy(tag, from, to) { if (!POL.includes(from)) throw new Error(`control ${tag}: anchor missing`); return M.load('src/channel-policy.js', POL.replace(from, to), tag); }
const legRed = (rows, rx) => rows.filter(([n]) => rx.test(n)).some(([, p]) => !p);
ok(verdictOf(legRed(pureLegs(polCopy('no-count', 'if (v.length > ATTACH_MAX_COUNT)', 'if (false)'), 'C '), /eleven files/)), 'control: without the count bound eleven files pass');
ok(verdictOf(legRed(pureLegs(polCopy('no-sep', "if (/[/\\\\]/.test(name) || name === '.' || name === '..')", 'if (false)'), 'C '), /a path ⇒/)), 'control: without the separator rule `../x` is a name');
ok(verdictOf(legRed(pureLegs(polCopy('no-hidden', 'const hid = hiddenCharsOf(name, { joiners: true });', 'const hid = [];'), 'C '), /RTL override/)), 'control: without the hidden-character rule an RTL override passes');
ok(verdictOf(legRed(pureLegs(polCopy('no-digest', '...(storedAttachments(q).length ? [storedAttachments(q).map', '...(false ? [storedAttachments(q).map'), 'C '), /THE DIGEST/)), 'control: a digest without the files approves other bytes');
const ENGSRC = engineSource(REPO);
function engCopy(tag, from, to) {   // `from`: a piece of the engine's text, or a list of [from, to] where a red takes more than one
  let text = ENGSRC;
  for (const [a, b] of Array.isArray(from) ? from : [[from, to]]) { if (!text.includes(a)) throw new Error(`control ${tag}: anchor missing`); text = text.replace(a, b); }
  return M.load('src/server/channels-engine.js', text, tag);
}
{
  const Rv = await rig('ctl-noverify', { engineMod: engCopy('no-verify', 'const fv = !targetWhy && stored.length ? await OF.verify(store.dir, p.id, stored) : null;', 'const fv = null;') });
  const legs = (await engineLegs(Rv, 'C ')).legs;
  ok(verdictOf(legRed(legs, /V1:/)), 'control: an engine that does not re-hash at the send sends a rewritten file (V1 red)');
  ok(verdictOf(legRed(legs, /T1 \(B-574d\)/)), 'control (B-574d): an engine that does not re-hash at the send sends a TORN file\'s partial bytes (T1 red)');
  Rv.server.close();
  const Rr = await rig('ctl-noremove', { engineMod: engCopy('no-remove', 'if (verdict.ok && OF.UNSENT_ENDS.includes(to) && !(await OF.remove(store.dir, id)))', 'if (false)') });
  const E = await engineLegs(Rr, 'C ');
  ok(verdictOf(legRed(await retentionLegs(Rr, E.ids), /reject ⇒/)), 'control: an engine whose transitions keep the files leaves a rejected proposal\'s folder');
  Rr.server.close();
  const Rs = await rig('ctl-stage-refused', { engineMod: engCopy('stage-refused', "    if (!att.ok) return att.answer;\n", "    if (!att.ok) { await OF.stage(store.dir, OF.prepare(v.proposal.attachments)); return att.answer; }\n") });
  const Es = (await engineLegs(Rs, 'C ')).legs;
  ok(verdictOf(legRed(Es, /NOTHING on disk/)), 'control: an engine that writes the files of a REFUSED proposal is caught by the refusal leg (nothing on disk)');
  Rs.server.close();
}
{
  const RSRC = SRC('src/routes/channels.js');
  const from = "    const raster = INLINE_IMAGE.has(mime);\n    const inline = raster && String(req.query.inline || '') === '1';\n    const name = String(r.meta.name";
  if (!RSRC.includes(from)) throw new Error('route control anchor');
  const rp = M.write('src/routes/channels.js', RSRC.replace(from, "    const raster = true;\n    const inline = raster && String(req.query.inline || '') === '1';\n    const name = String(r.meta.name"), 'inline-all');
  const Rx = await rig('ctl-inline', { routesPath: rp });
  ok(verdictOf(legRed(await routeLegs(Rx), /V4:/)), 'control: a route that trusts any type draws an HTML page named .png inline');
  Rx.server.close();
}
{
  const GSRC = SRC('src/channels/gmail.js');
  const from = ".replace(/\\p{Cc}+/gu, ' ')";
  if (!GSRC.includes(from)) throw new Error('gmail control anchor');
  const G2 = M.load('src/channels/gmail.js', GSRC.replace(from, '').replace("/^[a-z0-9][a-z0-9.+-]*\\/[a-z0-9][a-z0-9.+-]*$/.test(String(f.mime || ''))", 'true'), 'crlf');
  ok(verdictOf(legRed(gmailLegs(G2.buildMime), /V3:/)), 'control: a MIME builder that keeps CR/LF in a name or a type lets a Bcc header through');
  const CSRC = SRC('src/channels/index.js');
  const cf = 'if (Array.isArray(o.attachments) && o.attachments.length && !caps.sendAttachments) throw';
  if (!CSRC.includes(cf)) throw new Error('registry control anchor');
  const CH2 = M.load('src/channels/index.js', CSRC.replace(cf, 'if (false) throw'), 'no-row-check');
  const reg = CH2.createChannelRegistry();
  reg.register(sendWorld('bare2', { row: null }).mod);
  let threw = false;
  try { await reg.create('bare2', { id: 'bare2', kind: 'bare2' }, { now }).send('c', { text: 'x', attachments: [{ name: 'a', data: PNG }] }); } catch { threw = true; }
  ok(!threw, 'control: a registry without the row check hands an undeclared adapter the files');
}
// ═══ ③ retention ═══════════════════════════════════════════════════════════
{
  // RED CONTROL: a store whose prune forgets the folder keeps it past the same look
  const S0 = SRC('src/channel-store.js'), DROP = 'delete ob.proposals[p.id]; dropOutboxFiles(p.id);';
  if (S0.split(DROP).length !== 2) throw new Error('control prune-keeps-the-folder: anchor missing');
  const S2 = M.load('src/channel-store.js', S0.replace(DROP, 'delete ob.proposals[p.id];'), 'prune-keeps-the-folder'), s2 = S2.createChannelStore({ dir: path.join(ROOT, 'prune-red'), now: () => clock, log: quiet }), first = s2.outbox.nextId();
  fs.mkdirSync(path.join(s2.dir, 'outbox-files', first), { recursive: true });
  await s2.outbox.update((ob) => { ob.proposals[first] = { id: first, state: 'withdrawn', at: 0, updatedAt: 0, attachments: [] }; for (let i = 1; i <= STORE.OUTBOX_KEEP; i++) { const x = s2.outbox.nextId(); ob.proposals[x] = { id: x, state: 'withdrawn', at: i, updatedAt: i, attachments: [] }; } });
  ok(!s2.outbox.snapshot().proposals[first] && !(await goes(path.join(s2.dir, 'outbox-files', first), 400)), 'control: a prune that forgets the folder leaves it standing (the leg of ③ would be red)');
  s2.close();
}
// ═══ ⑩ verify r1 ═══════════════════════════════════════════════════════════
// controls: each r1 rule removed in a copy turns its leg red
let pathCli = null;
ok(verdictOf(legRed(r1PureLegs(polCopy('no-surrogate', "  if (/\\p{Cs}/u.test(name)) return no(", '  if (false) return no('), 'C '), /C10:/)), 'control: without the surrogate rule a lone surrogate is a name');
ok(verdictOf(legRed(r1PureLegs(polCopy('no-held', '  if (held + adding <= ATTACH_HELD_MAX) return { ok: true, held };', '  return { ok: true, held };'), 'C '), /C4:/)), 'control: without the held bound a drafter holds any amount');
{
  const R2 = await rig('ctl-r1-edit', { engineMod: engCopy('r1-edit', '      const v = P.validateProposal({ ...p0, text, attachments: undefined });', '      const v = P.validateProposal({ ...p0, text });') });
  ok(verdictOf(legRed(await r1EngineLegs(R2, 'C ', { held: false }), /C1:/)), 'control: an approve that re-validates the STORED files refuses the owner\'s edit (C1 red)');
  R2.server.close();
  const R3 = await rig('ctl-r1-card', { engineMod: engCopy('r1-card', '    const v = await OF.verify(store.dir, p.id, [m]);\n', "    const v = { ok: true, files: [{ data: require('fs').readFileSync(file) }] };\n") });
  ok(verdictOf(legRed(await r1EngineLegs(R3, 'C ', { held: false }), /C2:/)), 'control: a card route that serves the file without re-hashing it draws a rewritten file (C2 red)');
  R3.server.close();
  const RSRC2 = SRC('src/routes/channels.js');
  const bf = "    if (isAgentBearer(req)) return res.status(403).json({ error: 'the user\\'s view — not an agent route', code: 'agent_forbidden' });\n    forHost(req);\n    const r = await engine().outboxAttachment(";
  if (!RSRC2.includes(bf)) throw new Error('r1 bearer control anchor');
  const R4 = await rig('ctl-r1-bearer', { routesPath: M.write('src/routes/channels.js', RSRC2.replace(bf, '    forHost(req);\n    const r = await engine().outboxAttachment('), 'r1-bearer') });
  ok(verdictOf(legRed(await r1EngineLegs(R4, 'C ', { held: false }), /C3:/)), 'control: a file route without the bearer refusal serves an agent token (C3 red)');
  R4.server.close();
  const CLISRC = SRC('data/bin/vibespace-channels');
  const cf = '    const data = Buffer.alloc(size);\n    let got = 0;\n    while (got < size) { const n = fs.readSync(fd, data, got, size - got, got); if (!n) break; got += n; }\n';
  if (!CLISRC.includes(cf)) throw new Error('r1 CLI control anchor');
  pathCli = r1CliLeg(M.write('data/bin/vibespace-channels', CLISRC.replace(cf, '    const data = fs.readFileSync(p);\n    const got = data.length;\n'), 'r1-cli-path'), 'C ');   // (it hangs, as it must, till its two seconds are over: the parts below run meanwhile, and it is judged behind them)
}
// ═══ ⑪ lane lark-upload-preflight ═══════════════════════════════════════════
{
  // controls: each rule removed in a patched copy turns its leg red
  const C1 = await lupRig('lup-c1', engCopy('lup-propose', "    if (fb) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: 'attachments-not-sendable'", "    if (false) return { ok: false, answer: { ok: false, code: 'bad-proposal', why: 'attachments-not-sendable'"));
  ok(verdictOf(legRed(await lupLegs(C1), /propose refused by name/)), 'control: an engine whose propose does not refuse the file is red (propose not refused)');
  const C2 = await lupRig('lup-c2', engCopy('lup-card', '        if (fb) return { filesBlocked: fb };', '        if (false) return { filesBlocked: fb };'));
  ok(verdictOf(legRed(await lupLegs(C2), /approve card: the files row turned/)), 'control: an approve card without the warning is red');
  const C3 = await lupRig('lup-c3', engCopy('lup-foryou', "    if (to === 'sent') await speakPartial(p1);\n", ''));
  ok(verdictOf(legRed(await lupLegs(C3), /ONE For-you item/)), 'control: a partial send without the For-you item is red');
}
// ═══ ⑫ B-574d: the files are written off the loop ═══════════════════════════
{
  /** a copy with ONE line changed: every leg `rx` names is red, and by what it judges: the write it holds was held (but O1's, whose red is that there was none) */
  const redIn = async (tag, from, to, rx, what) => { const legs = await judged(`ctl-${tag}`, { engineMod: engCopy(tag, from, to), audience: /A\d/.test(rx.source) }, rx); ok(verdictOf(legs.length > 0 && legs.every(([n, p, , held]) => !p && (held || /^O1:/.test(n)))), what, JSON.stringify(legs.map(([n, p, d]) => [n.slice(0, 4), p, d.slice(0, 160)]))); };
  const FIRST = '    { const no = asItStands(); if (no) return no; }\n', LAST = '      const no = asItStands();\n      if (no) return no;\n    }\n';
  await redIn('off-sync', '    staged.dir = await OF.stage(store.dir, att.files);\n' + FIRST, "    { const fs1 = require('fs'), root1 = store.dir + '/outbox-files'; if (att.files.length) { fs1.mkdirSync(root1, { recursive: true }); staged.dir = fs1.mkdtempSync(root1 + '/.stage-'); for (const f of att.files) fs1.writeFileSync(staged.dir + '/' + f.n, f.data, { mode: 0o600 }); } }\n" + FIRST, /^O1:/, 'control: an engine that writes the files on the hub\'s loop is red (O1: no write was ever handed over)');
  await redIn('off-before', [['    staged.dir = await OF.stage(store.dir, att.files);\n' + FIRST, FIRST + '    staged.dir = await OF.stage(store.dir, att.files);\n'], [LAST, '    }\n']], null, /^O(2|3|4|9|10|11):/, 'control: an engine that asks who may send and then writes: every change during the write is missed (O2, O3, O4, O9, O10, O11 red)');
  await redIn('off-ahead', '    staged.dir = await OF.stage(store.dir, att.files);\n' + FIRST, FIRST + '    staged.dir = await OF.stage(store.dir, att.files);\n', /^O14:/, 'control: an engine that asks behind the write only what it is about to send files a card for an agent whose access is gone (O14 red)');
  await redIn('off-thread', 'const no = unsendable() || ((newer || shut) && intoThread ? threadRefused() : null);', 'const no = unsendable();', /^O15:/, 'control: an engine that does not ask the thread again sends into a group known by then to take no such reply (O15 red)');
  await redIn('off-thread-told', 'shut = noThreads(enBy.convCaps);', 'shut = false;', /^O20:/, 'control: …and one that asks only where somebody read it anew sends into a group that has just refused such a reply (O20 red)');
  const REC = 'draftedBy: drafter, ...drafterGroupsOf(by), authority, at: ', WAS = 'draftedBy: drafter, ...drafterGroupsOf(ctx), authority, at: ';
  await redIn('off-record', REC + 'Number(guards', WAS + 'Number(guards', /^O16:/, 'control: an engine that writes down the groups the request came with (O16 red)');
  await redIn('off-record-new', REC + 'cameAt', WAS + 'cameAt', /^O16:/, 'control: …and one that does so for a new message alone (O16 red)');
  await redIn('off-removed', 'const { en: enBy, rec: recBy } = convFor(adapterId, convId);', 'const enBy = convFor(adapterId, convId).en, recBy = rec;', /^O17:/, 'control: an engine that judges by the account as it stood before the write (O17 red)');
  await redIn('off-removed-new', 'recBy = adapterRecords().adapters.find((r) => r.id === adapterId) || null;\n    if (!recBy', 'recBy = rec;\n    if (!recBy', /^O17:/, 'control: …and for a new message alone (O17 red)');
  const OF_WAS = "const OF = require('../channel-outbox-files.js');", half = M.write('src/channel-outbox-files.js', anchored(SRC('src/channel-outbox-files.js'), '  catch (err) { await discard(dir); throw err; }\n', '  catch (err) { throw err; }\n', 'half-kept'), 'half-kept');
  await redIn('off-half', OF_WAS, `const OF = require(${JSON.stringify(half)});`, /^O18:/, 'control: a writer that stops half way and leaves what it had written (O18 red)');
  await redIn('off-hour', 'proposal: { ...v.proposal, authority }, now: now() });   // D2', 'proposal: { ...v.proposal, authority }, now: t });   // D2', /^O19:/, 'control: an engine that judges the hour the request came sends after the working hours (O19 red)');
  await redIn('off-hour-new', 'proposal: { ...v.proposal, authority }, now: now() });\n    const drafter', 'proposal: { ...v.proposal, authority }, now: t });\n    const drafter', /^O19:/, 'control: …and for a new message alone (O19 red)');
  await redIn('off-groups', "if (!ctx || typeof ctx.groupsNow !== 'function') return ctx;", 'return ctx;', /^O1[13]:/, 'control: an engine that keeps the Task Groups the request came with sends for an agent that was taken out (O11, O13 red)');
  await redIn('off-groups-new', 'const by = callerNow(ctx), recBy = adapterRecords()', 'const by = ctx, recBy = adapterRecords()', /^O13:/, 'control: …and one that keeps them for a new message alone (O13 red)');
  await redIn('off-look', LAST, '    }\n', /^O12:/, 'control: an engine that does not ask behind the look at the message answered sends under a policy that is no longer there (O12 red)');
  await redIn('off-room', '    const full = attachNoRoom(ctx, att.files);\n    if (full) return full;\n    // r3:', '    // r3:', /^O5:/, 'control: an engine that does not ask the room again lets an agent hold more than its 100 MB (O5 red)');
  await redIn('off-room-new', '    const full = attachNoRoom(ctx, att.files);\n    if (full) return full;\n    let created = null;\n    await store', '    let created = null;\n    await store', /^O5:/, 'control: …and so does one that forgets it for a new message (O5 red)');
  await redIn('off-left', 'return await proposeStaged(ctx, adapterId, convId, input, guards, staged); } finally { await OF.discard(staged.dir); }', 'return await proposeStaged(ctx, adapterId, convId, input, guards, staged); } finally { }', /^O(2|5|6):/, 'control: an engine that leaves a refused reply\'s files where they were written (O2, O5, O6 red)');
  await redIn('off-left-new', 'return await composeStaged(ctx, adapterId, input, guards, staged); } finally { await OF.discard(staged.dir); }', 'return await composeStaged(ctx, adapterId, input, guards, staged); } finally { }', /^O(5|6|7):/, 'control: …or a refused new message\'s (O5, O6, O7 red)');
  await redIn('off-new', '(agent && !stillSees(by, adapterId, null))) return', 'false) return', /^O7:/, 'control: an engine that does not ask behind a new message\'s write drafts for an agent whose access is gone (O7 red)');
  await redIn('off-first', '    if (!stillSees(callerNow(ctx), adapterId, convId)) return ACL.notFound();   // …and before it', '    // …and before it', /^O8:/, 'control: an engine that writes before it asks writes the files of an agent whose access had ended (O8 red)');
  await redIn('off-first-new', '    if (agent && !stillSees(callerNow(ctx), adapterId, null)) return', '    if (false) return', /^O8:/, 'control: …a new message\'s too (O8 red)');
  await redIn('off-kept', 'const newer = readAt(enBy.convCaps) > seenAt;', 'const newer = false;', /^A1:/, 'control: an engine that keeps its own older reading sends into a conversation known by then to be shared (A1 red)');
  await redIn('off-forgot', '!readAnew && !audienceRead', '!newer && !audienceRead', /^A3:/, 'control: an engine whose second asking forgets the reading that the first one took (A3 red)');
  await redIn('off-any-row', 'const newer = readAt(enBy.convCaps) > seenAt;', 'const newer = JSON.stringify(enBy.convCaps) !== JSON.stringify(enNow.convCaps);', /^A4:/, 'control: an engine that takes any change of the row for a reading sends on an audience that nobody read (A4 red)');
  await redIn('off-seen', 'if (heard) seenAt = readAt(fresh);', 'if (heard) seenAt = readAt(convFor(adapterId, convId).en.convCaps);', /^A5:/, 'control: an engine that takes what lies there for what it heard sends on the older of two readings (A5 red)');
  await redIn('off-unread', '!readAnew && !audienceRead && readWanted(recBy, enBy, by);', 'false;', /^A2:/, 'control: an engine that takes the kept audience for a policy that became direct meanwhile sends on it (A2 red)');
}
// ⑬ row B-e5ba: the drive with the data folder is away
{
  const OF_WAS = "const OF = require('../channel-outbox-files.js');", OFSRC = SRC('src/channel-outbox-files.js'), files = (tag, from, to) => engCopy(tag, OF_WAS, `const OF = require(${JSON.stringify(M.write('src/channel-outbox-files.js', anchored(OFSRC, from, to, tag), tag))});`);
  const away = async (tag, engineMod) => Object.fromEntries((await awayLegs(await rig('away-' + tag, { engineMod, bare: true }))).map(([n, p, d]) => [n.slice(5, 6), { p, d: JSON.parse(d) }]));
  const loop = await away('loop', files('away-loop', 'names = await fs.promises.readdir(filesRoot(root));', 'names = fs.readdirSync(filesRoot(root));'));
  ok(!loop[1].p && loop[1].d.stood[0] === 'readdirSync' && loop[1].d.asks === 0, 'control: the listing as the release makes it stands on the loop, and every page of the hub with it', JSON.stringify(loop[1]));   // (at how many of the three minutes is the disk's word: what the first one took away may still be on its way at the next)
  const each = await away('each', engCopy('away-each', '    if (sweepOut) return [];\n', ''));
  ok(!each[1].p && each[1].d.asks === 3, 'control: a sweep that does not ask whether one is out: a listing a minute waits for that drive', JSON.stringify(each[1]));
  const then = await away('then', engCopy('away-then', 'records: sweptRecords,', 'records: ((was) => () => was)(sweptRecords()),'));
  ok(then[1].p && !then[2].p && then[2].d.stays === false && !then[3].p, 'control: a sweep that judges by the proposals as they stood when it asked takes the files of the message drafted meanwhile, and every folder of an outbox that could not be read', JSON.stringify([then[2], then[3]]));
  const unsaid = await away('unsaid', files('away-unsaid', 'gone = due.length ? await ends(due) : []', 'gone = due'));
  ok(!unsaid[2].p && unsaid[2].d.said === false, 'control: files that go before their record says so', JSON.stringify(unsaid[2]));
  const stage = await away('stage', files('away-stage', ' && !staging.has(full)', ''));
  ok(!stage[4].p && stage[4].d.done !== true, 'control: a sweep that knows no stage of its own process takes the files of a message that is still being written', JSON.stringify(stage[4]));
}
ok(verdictOf(legRed(await pathCli, /D4:/)), 'control: a CLI that reads the PATH after looking hangs on a FIFO swapped in (D4 red)');
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
