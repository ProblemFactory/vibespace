#!/usr/bin/env node
// THE STREAM OPS against REAL daemons (design q-041 r2 §2/§3 P1 + P1b, lane stream-p1a-transport) — the THREE-TOUCH rule,
// test-sysinfo-op's shape: the handlers in src/agentd/agentd.js (src/agentd/stream-host.js — werift; src/input-inject.js —
// THE injector), the capabilities in the hello-ack, the client's gated methods + its push branch (src/agentd/client.js).
// A werift peer in THIS process stands in for the browser (the page in Chrome is test-desktop-webrtc-chrome).
//   §1 the real bundle on this box: the offer is ICE-LITE with host candidates only (no STUN / TURN server is ever asked);
//      its candidates reach the watcher as `stream-ice` pushes (null = the last); the stand-in answers and the pictures that
//      arrive are THE fixture's access units, byte for byte, in order from its first key frame
//   §2 input: the data channel's events reach THE injector (the Linux stub's record) — a key, a press, the clipboard;
//      garbage refused by name; the `input-events` op feeds the SAME injector
//   §3 stream-stats: the reply (fps, frames) and the once-a-second push
//   §4 RE-ARM: the link dies — the media keeps flowing (it never rode the link) — the reconnect re-arms the session and its
//      pushes resume on the new link; stream-stop ends it (an `ended` push)
//   §5 THE WINDOWS SHAPE: a bundle copy whose hello and injector say win32 + a fixture powershell.exe on its PATH: the data
//      channel's key reaches THE resident script's stdin as its scan-code line; an elevated window in front ⇒ uipi_blocked
//      reaches the page's numbers by name
//   §6 THE RELAY: the hub's half (src/server/desktop-webrtc.js, relay-only) over the Windows-shaped daemon: the stand-in
//      connects through the hub's UDP port and the daemon's shims (the relay's counters move, the pictures arrive)
//   §7 THE CAPABILITY GATE: a copy without stream-offer / input-events is never asked (host_needs_daemon, NO request) —
//      CONTROL: asked past the gate it answers nothing (the request times out)
//   §8 THE SCREEN SOURCE (lane stream-p1b-screen): a Windows-shaped daemon whose ffmpeg.exe and PowerShell facts are fakes
//      (scripts/fixtures/stream/screen-fakes.mjs): stream-facts; the HDR primary's MAPPED road plays THE fixture byte for
//      byte; THE COLOUR GATE through the real daemon (the owner's FP16 calibration frame → the worker's mapping → the NV12
//      the encoder got: every patch ±1); the ffmpegs ran the plan's argvs; a PLI answered by the next key; capture /
//      encoder death and an unplugged display end the session BY NAME; an SDR primary = the direct road; x264 only = said;
//      no ffmpeg = no_ffmpeg naming where it looked; lane desktop-display-modes: the offer names the display streamed + the
//      machine's displays (their own names — the switcher's rows on Windows too), a display picked = that display's offer, and
//      THE PER-MACHINE CAP: two displays ⇒ three live streams (one per display + one), the fourth refused too_many_streams with
//      its count (live 3, cap 3, displays 2); a capture that dies at START (8007000e) is asked again twice before the session ends;
//      commit 2: an HDR display offered with `share: 2` (②) is mapped at every 2nd pixel (the encoder gets half the size, `scaled`);
//      lane stream-hdr-passthrough — THE NEGOTIATION: `hdr: true` to the HDR display with av1_nvenc ⇒ the offer lists AV1 FIRST then
//      H.264; a browser that takes AV1 ⇒ the agent runs THE HDR ROAD (P010 → av1_nvenc → IVF — the plan's argvs), the P010 its
//      encoder got IS p010FromHalf of the owner's calibration frame (the worker's mapping = the function, sample for sample), the
//      AV1 fixture's temporal units reach the browser OBU for OBU (IVF → aggregated-TU RTP → depacketized), the codec is AV1, its
//      agent + both ffmpegs opted out of Windows power throttling in ONE script; a browser WITHOUT AV1 ⇒ the same offer answered
//      H.264 ⇒ today's mapped road, byte for byte the H.264 fixture, no opt-out; hdr not asked ⇒ the offer is H.264 alone; a
//      browser's mDNS candidate sent BEFORE its answer leaves the answer quick (RED CONTROL: werift handed it first waits 10 s);
//      GONE MEANS GONE (lane stream-fallback-never-silent): a capture that dies mid-stream with its display still in the facts is
//      captured again IN PLACE (the same session plays on), a failed facts read is no proof, display_gone only after two reads
//      ≥ 1 s apart lack it; dying on, twice a minute — then capture_interrupted
//   §9 THE RATE on the screen road (lane stream-mac-rate — every road's rule, src/stream-plan.js rateFollower): an echo restarts
//      nothing; a shortfall that HOLDS 2 s restarts ONLY the encoder, once, at the display's floor (never under it; its first
//      picture a key frame); a quiet 20 s climbs +25 % (the same module in-process, an injected clock, the fake ffmpeg)
//   §2b THE HAND-OVER'S OPS (lane desktop-handover): `desktop-input` with the records the data channel just sent ⇒ THE injector
//      records the SAME command lines (one sink); refused records by index + name; `desktop-grab` ⇒ the fake source's still (a
//      PNG, its IHDR size); an unknown session ⇒ not_found; §7's old copy without desktop-grab / desktop-input is NEVER asked
//   §10 THE UDP LEG (lane stream-relay-udp): a daemon that DIALS this hub (Transport B) through a link stand-in that carries
//      2 Mbps (the owner's link delivered 1.3); a padded fixture at 30 fps / 8 Mbps; relay-only. The daemon's own UDP leg
//      carries every picture for 10 s with 0 RTP gaps and no growing lag; a forged PING and a stray DATA mid-run are dropped
//      and counted, the leg's address unchanged; its PINGs are answered (the keepalive) — RED CONTROL: the device-link path
//      alone (udpLeg: false) through the same link drops below 10 fps (the ratio pinned). A hub that never answers the leg ⇒
//      the device link from the first picture, the leg DOWN (no_echo) ≤ 2 s after the offer; answered again ⇒ the leg comes
//      back UP and carries it; silenced mid-run ⇒ the device link takes over after THREE unanswered PINGs (≤ 2 s + 3 × 2 s —
//      lane stream-leg-flap: one lost PONG is a lossy leg, not a dead one), the hub follows once the leg is silent its 6 s,
//      and the pictures keep coming
//      B-2c87 THE MEASURE (主开发 r9541 — the device link road's old 5 fps / 1.3 Mbps, 2026-10-18 at .295): the same link stand-in
//      with the cap LIFTED and a delay PLACED on each chunk (RTT/2 each way, in order — a stall placed in the window, never load),
//      the device link alone, the 8 Mbps fixture, at RTT 1 ms, 30 ms and the 400 ms CONTROL (the window's ceiling: 256 KiB a
//      round trip ≈ 5.2 Mbps < 8). Each run PRINTS the stand-in's fps / whole frames / kbps / RTP gaps / lag, the agent's sent fps
//      and kbps, the hub relay's up / down / dropped / stalled and the machine's own drops; at every RTT every RTP gap the stand-in
//      saw is a datagram the road COUNTED (a loose bound: gaps in the window, counts over the session); the control shows the ceiling
//      and its drops counted — the CONTROL is the red (a release agent has no drops row, and its full count could not be > 0)
//   §11 THE LEG THAT CARRIES NOTHING, end to end (lane stream-udp-leg-fallback — the owner's Mac 2026-10-26: «leg up» at the
//      offer, 45 s black, `connect_timeout`): §10's dialled daemon, its leg pointed at a MIDDLEBOX (the hub's `legSpec` seam);
//      only the 34-byte control datagrams cross ⇒ the hub never takes the leg (its probe never came back — r2: the largest leg
//      DATA's size, and the biggest DATA the real daemon sends is never larger) and the
//      stand-in's first picture arrives over the device link at once, the record says dead · probe_lost; the probe crosses
//      but no DATA does ⇒ taken, then «the leg carried nothing for 7 s», LEAVE, and the first picture inside the page's 15 s
//      — RED CONTROL: the .358 hub (its election, the daemon's claim) in the incident's shape — no picture in 20 s
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, scratchHome, endDaemonsOf, anchored } from './scratch.mjs';
import { writeFakeFfmpeg, factsLine, calibrationFrame, rgbAt } from './fixtures/stream/screen-fakes.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 500) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(50); } return false; };
const SM = require(path.join(REPO, 'src/stream-model.js'));
const H = require(path.join(REPO, 'src/stream-h264.js'));
const AV1 = require(path.join(REPO, 'src/stream-av1.js')); // lane stream-hdr-passthrough
const SP = require(path.join(REPO, 'src/stream-plan.js'));
const ACC = require(path.join(REPO, 'src/server/desktop-access.js'));
const DW = require(path.join(REPO, 'src/server/desktop-webrtc.js'));
const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
const w = require(path.join(REPO, 'node_modules/werift'));
const BUNDLE = path.join(REPO, 'data/bin/vibespace-agentd.js');
const FIXTURE = path.join(REPO, 'scripts/fixtures/stream/fake-desk-720p.h264');
const AUS = H.accessUnits(H.splitNalus(fs.readFileSync(FIXTURE)));
const homes = [scratchHome('sop-home', fs, ['.vibespace']), scratchHome('sop-win', fs, ['.vibespace', '.local/bin']), scratchHome('sop-old', fs, ['.vibespace'])];
const [home, homeWin, homeOld] = homes;
const copyDir = scratch('sop-bundle'); fs.mkdirSync(copyDir, { recursive: true });
const rootOf = (h) => path.join(h, 'agentd-root');
const devices = [], peers = [];
const cleanup = () => { for (const p of peers) { try { p.close(); } catch { } } for (const d of devices) { try { d.stop(); } catch { } } for (const h of homes) endDaemonsOf(rootOf(h)); for (const d of [...homes, copyDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));   // B-a2fc slice C (主开发 r11858 (2)): the end on all three signals — each exits, the exit hook above ends the agent(s)
function deviceOn(h, bundlePath = BUNDLE, env = {}) {
  process.env.HOME = h; process.env.VIBESPACE_AGENTD_ROOT = rootOf(h);
  for (const [k, v] of Object.entries(env)) process.env[k] = v;
  const dataDir = path.join(h, 'hub-data'); fs.mkdirSync(dataDir, { recursive: true });
  const dm = new DeviceManager({ dataDir, bundlePath, version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
  devices.push(dm);
  return dm;
}
/** The browser's stand-in: a FULL ICE agent (the daemon is lite). Its STUN server is a dead loopback port — never a public one. */
function standIn(codecs = [SM.STREAM_CODEC]) { // lane stream-hdr-passthrough: a browser that takes AV1 too = [SM.STREAM_CODEC_AV1, SM.STREAM_CODEC]
  const pc = new w.RTCPeerConnection({ iceServers: [{ urls: 'stun:127.0.0.1:9' }], iceStunGatherTimeout: 0.2, iceUseIpv6: false, codecs: { video: codecs.map((C) => new w.RTCRtpCodecParameters({ mimeType: C.mimeType, clockRate: C.clockRate, rtcpFeedback: C.rtcpFeedback.map((f) => ({ ...f })), parameters: C.fmtp })) } });
  peers.push(pc);
  const got = { rtp: [], dc: null };
  pc.onTrack.subscribe((t) => t.onReceiveRtp.subscribe((r) => { got.ssrc = r.header.ssrc; got.rtp.push({ ts: r.header.timestamp, marker: r.header.marker, payload: Buffer.from(r.payload), at: Date.now() }); }));
  pc.onDataChannel.subscribe((ch) => { got.dc = ch; });
  return { pc, got };
}
/** Received RTP → whole pictures (a marker closes one), depacketized. */
function pictures(rtp) {
  const out = []; let cur = [];
  for (const p of rtp) { cur.push(p.payload); if (p.marker) { out.push(H.depacketize(cur)); cur = []; } }
  return out;
}
const bundleText = fs.readFileSync(BUNDLE, 'utf8');
const CAP_LIST = /capabilities: \[([^\]]*)\]/;
const capsOf = (txt) => { const m = CAP_LIST.exec(txt); return m ? m[1].split(',').map((x) => x.trim()).filter(Boolean) : null; };
ok(gateOf(capsOf(bundleText).includes('"stream-offer"')) && gateOf(capsOf(bundleText).includes('"input-events"')) && gateOf(/stream-offer-result/.test(bundleText)) && gateOf(/function createStreamHost\(/.test(bundleText)) && gateOf(/function createInjector\(/.test(bundleText)) && verdictOf(/RTCPeerConnection = class extends/.test(bundleText)), 'data/bin/vibespace-agentd.js names both capabilities, answers stream-offer-result and bundles the stream host, THE injector and werift (run `npm run build:agentd` after a change)');

console.log('§1 the real daemon streams THE fixture');
const stub = path.join(home, 'input-stub.jsonl');
const dm = deviceOn(home, BUNDLE, { VIBESPACE_INPUT_STUB_FILE: stub });
const conn = await dm.connect();
delete process.env.VIBESPACE_INPUT_STUB_FILE;
ok(gateOf(conn.info.capabilities.includes('stream-offer')) && verdictOf(conn.info.capabilities.includes('input-events')), 'the hello-ack names stream-offer and input-events');
const pushes = [];
const b1 = standIn();
const off = await dm.streamOffer({ sourceKind: 'fake', sourceId: FIXTURE }, { onPush: (m) => { pushes.push(m); if (m.op === 'stream-ice' && m.candidate) b1.pc.addIceCandidate(m.candidate).catch(() => { }); } });
const sdp = (off.offer && off.offer.sdp) || '';
const candLines = sdp.split(/\r?\n/).filter((l) => l.startsWith('a=candidate:'));
ok(gateOf(off.ok) && gateOf(/^s[a-z0-9]+$/.test(off.sid)) && off.source.kind === 'fake' && gateOf(/a=ice-lite/.test(sdp)) && candLines.length > 0 && gateOf(candLines.every((l) => / typ host /.test(l))) && gateOf(/a=group:BUNDLE 0 1/.test(sdp)) && gateOf(/profile-level-id=42e01f/.test(sdp)) && verdictOf(/packetization-mode=1/.test(sdp)), `the offer: ICE-lite, BUNDLE, H.264 42e01f mode 1, ${candLines.length} host candidates and NOTHING server-reflexive (no STUN server asked)`, { code: off.code, cands: candLines.slice(0, 3) });
await b1.pc.setRemoteDescription(off.offer);
await b1.pc.setLocalDescription(await b1.pc.createAnswer());
const ans = await dm.streamAnswer(off.sid, { answer: { type: 'answer', sdp: b1.pc.localDescription.sdp } });
const t0 = Date.now();
const flowing = await until(() => pictures(b1.got.rtp).length >= 45, 10000);
const pics = pictures(b1.got.rtp);
const firstMs = b1.got.rtp.length ? b1.got.rtp[0].at - t0 : null;
const matches = pics.slice(0, 45).filter((p, i) => p.length === AUS[i].nalus.length && p.every((n, k) => Buffer.compare(n, AUS[i].nalus[k]) === 0)).length;
ok(gateOf(ans.ok) && gateOf(flowing) && matches === 45, `the answer applied; the first packet ${firstMs} ms later; the first 45 pictures are THE fixture's access units 0–44 byte for byte (key frame first)`, { ans, n: pics.length, matches });
const ice = pushes.filter((m) => m.op === 'stream-ice');
ok(ice.length >= 2 && ice[ice.length - 1].candidate === null && verdictOf(ice.slice(0, -1).every((m) => / typ host /.test(m.candidate.candidate))), `the candidates reached the watcher as ${ice.length} stream-ice pushes, the last null (the client's push branch)`, ice.map((m) => m.candidate && m.candidate.candidate).slice(0, 4));

console.log('§2 input through the data channel and the op');
{
  await until(() => b1.got.dc && b1.got.dc.readyState === 'open', 5000);
  const dc = b1.got.dc;
  for (const e of [{ t: 'kd', c: 'KeyA' }, { t: 'ku', c: 'KeyA' }, { t: 'md', x: 640, y: 360, b: 0 }, { t: 'mu', x: 640, y: 360, b: 0 }, { t: 'clip', text: 'hé' }, { t: 'wh', x: 1, y: 2, dx: 0, dy: -120 }]) dc.send(JSON.stringify(e));
  dc.send('not json');
  dc.send(JSON.stringify({ t: 'kd', c: 'Pause' }));
  const cmds = () => (fs.existsSync(stub) ? fs.readFileSync(stub, 'utf8').trim().split('\n').map((l) => JSON.parse(l).cmd) : []);
  await until(() => cmds().length >= 8, 5000);
  ok(JSON.stringify(cmds().slice(0, 8)) === JSON.stringify(['K 30 0 0', 'K 30 0 1', 'M 640 360', 'D 0', 'M 640 360', 'U 0', 'C aADpAA==', 'M 1 2']), 'the data channel\'s key, press and clipboard reached THE injector in order (the Linux stub\'s record: scan codes, absolute moves, base64 UTF-16LE text)', cmds());
  const st = await dm.streamStats(off.sid);
  ok(gateOf(st.ok) && st.stats.input.n >= 6 && gateOf(st.stats.input.refused) && st.stats.input.refused.code === 'unmapped_key', 'the session counts the events and names the last refusal (unmapped_key — the garbage before it was not_json)', st.stats.input);
  const op = await dm.inputEvents([{ t: 'kd', c: 'KeyB' }, { t: 'zz' }, { t: 'mv', x: 99999, y: 0 }], { by: 'system:test' });
  ok(op.kind === 'stub' && op.n === 1 && JSON.stringify(op.refused.map((r) => [r.i, r.code])) === '[[1,"unknown_kind"],[2,"bad_x"]]' && verdictOf(cmds().includes('K 48 0 0')), 'the input-events op feeds the SAME injector (KeyB 0x30 recorded) and refuses the rest by index + name', op);
}

console.log('§2b the hand-over\'s ops: desktop-input into the SAME sink, desktop-grab');
{
  const cmds = () => (fs.existsSync(stub) ? fs.readFileSync(stub, 'utf8').trim().split('\n').map((l) => JSON.parse(l).cmd) : []);
  ok(gateOf(conn.info.capabilities.includes('desktop-grab')) && verdictOf(conn.info.capabilities.includes('desktop-input')), 'the hello-ack names desktop-grab and desktop-input');
  const before = cmds().length;
  const recs = [{ t: 'kd', c: 'KeyA' }, { t: 'ku', c: 'KeyA' }, { t: 'md', x: 640, y: 360, b: 0 }, { t: 'mu', x: 640, y: 360, b: 0 }, { t: 'clip', text: 'hé' }, { t: 'wh', x: 1, y: 2, dx: 0, dy: -120 }];
  const r = await dm.desktopInput(off.sid, recs, { by: 'system:test' });
  await until(() => cmds().length >= before + 8, 5000);
  ok(gateOf(r.ok) && r.n === 6 && JSON.stringify(cmds().slice(before, before + 8)) === JSON.stringify(cmds().slice(0, 8)), 'desktop-input with the records §2\'s data channel sent ⇒ THE injector recorded the SAME 8 command lines (one sink: the session\'s onInput)', { r, op: cmds().slice(before, before + 8) });
  const bad = await dm.desktopInput(off.sid, [{ t: 'ack', f: 1 }, { t: 'kd', c: 'Pause' }, { t: 'kd', c: 'KeyC' }], { by: 'system:test' });
  ok(!bad.ok && JSON.stringify(bad.refused) === JSON.stringify([{ i: 0, code: 'not_an_act' }, { i: 1, code: 'unmapped_key' }]) && bad.n === 1, 'refused records by index + name (an ack is the page\'s; a key the table lacks), the rest lands', bad);
  const g = await dm.desktopGrab(off.sid, { by: 'system:test' });
  const png = Buffer.from(g.png64 || '', 'base64');
  ok(gateOf(g.ok) && g.w === 1280 && g.h === 720 && png.slice(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 1280 && png.readUInt32BE(20) === 720 && g.road === 'fake', 'desktop-grab ⇒ the session\'s still: a 1280×720 PNG (its IHDR) over the device link', { ok: g.ok, w: g.w, h: g.h, bytes: png.length });
  ok((await dm.desktopGrab('snope', { by: 'system:test' })).code === 'not_found' && (await dm.desktopInput('snope', [], { by: 'system:test' })).code === 'not_found', 'an unknown session ⇒ not_found');
}

console.log('§3 the numbers');
{
  const st = await dm.streamStats(off.sid);
  const before = pushes.filter((m) => m.op === 'stream-stats').length;
  await sleep(2300);
  const after = pushes.filter((m) => m.op === 'stream-stats');
  ok(gateOf(st.ok) && st.state === 'connected' && st.stats.frames > 30 && st.stats.source === 'fake' && st.stats.encodeMs === null, 'stream-stats answers: connected, the frames sent, the source; encode ms null (a pre-encoded source spends none — part B reports it)', st);
  ok(after.length - before >= 2 && after[after.length - 1].stats.fps >= 20 && after[after.length - 1].stats.kbps > 0, `the once-a-second push: ${after.length - before} in 2.3 s, ${after[after.length - 1].stats.fps} fps, ${after[after.length - 1].stats.kbps} kbps`);
}

console.log('§4 a link blip: the media keeps flowing, the session is re-armed');
{
  const rtpAt = b1.got.rtp.length;
  dm._conn.mux.destroy();
  await sleep(400);
  const during = b1.got.rtp.length - rtpAt;
  ok(!dm._conn && during > 20, `the link is down (no connection) and the picture kept flowing over UDP: ${during} packets in 400 ms`);
  const n0 = pushes.length;
  await dm.connect();
  const rearmed = await until(() => pushes.slice(n0).some((m) => m.rearmed), 5000);
  const resumed = await until(() => pushes.slice(n0).filter((m) => m.op === 'stream-stats' && !m.rearmed).length >= 1, 3000);
  ok(gateOf(rearmed) && verdictOf(resumed), 'the reconnect re-armed it (stream-stats watch → this link owns its pushes) and the once-a-second pushes resumed', pushes.slice(n0).map((m) => m.op + (m.rearmed ? ':rearmed' : '')));
  const stop = await dm.streamStop(off.sid);
  const again = await dm.streamStats(off.sid);
  ok(gateOf(stop.stopped) && again.ok === false && again.code === 'not_found', 'stream-stop ends it; the session is gone (not_found)');
  b1.pc.close();
  dm.stop(); endDaemonsOf(rootOf(home));
}

console.log('§5 the Windows shape: THE resident script\'s protocol');
const HELLO = /(op: "hello-ack",[\s\S]{0,200}?)platform: process\.platform,/;
const INJ = /(createInjector\(\{\s*)platform: process\.platform,/;
const winText = bundleText.replace(HELLO, '$1platform: "win32",').replace(INJ, '$1platform: "win32",');
ok(winText !== bundleText && (winText.match(/platform: "win32"/g) || []).length === 2, 'the copy says win32 twice: the hello-ack and THE injector (found by content)');
const winBundle = path.join(copyDir, 'win', 'vibespace-agentd.js'); fs.mkdirSync(path.dirname(winBundle), { recursive: true }); fs.writeFileSync(winBundle, winText);
const psLog = path.join(homeWin, 'ps-lines.txt'), psArgs = path.join(homeWin, 'ps-args.txt'), elevated = path.join(homeWin, 'elevated');
fs.writeFileSync(path.join(homeWin, '.local/bin/powershell.exe'), `#!${process.execPath}
const fs = require('fs'); fs.writeFileSync(${JSON.stringify(psArgs)}, JSON.stringify(process.argv.slice(2)));
process.stdout.write('ready\\r\\n');
let buf = ''; process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); fs.appendFileSync(${JSON.stringify(psLog)}, l + '\\n'); process.stdout.write(((l[0] === 'D' || (l[0] === 'K' && l.endsWith(' 0'))) && fs.existsSync(${JSON.stringify(elevated)}) ? 'uipi' : 'ok') + '\\r\\n'); } });
`, { mode: 0o755 });
const dmw = deviceOn(homeWin, winBundle);
const cw = await dmw.connect();
const pushW = [];
const b2 = standIn();
const offW = await dmw.streamOffer({ sourceKind: 'fake', sourceId: FIXTURE }, { onPush: (m) => { pushW.push(m); if (m.op === 'stream-ice' && m.candidate) b2.pc.addIceCandidate(m.candidate).catch(() => { }); } });
await b2.pc.setRemoteDescription(offW.offer);
await b2.pc.setLocalDescription(await b2.pc.createAnswer());
await dmw.streamAnswer(offW.sid, { answer: { type: 'answer', sdp: b2.pc.localDescription.sdp } });
{
  await until(() => b2.got.dc && b2.got.dc.readyState === 'open', 8000);
  b2.got.dc.send(JSON.stringify({ t: 'kd', c: 'ArrowUp' }));
  b2.got.dc.send(JSON.stringify({ t: 'mv', x: 5, y: 6 }));
  const lines = () => (fs.existsSync(psLog) ? fs.readFileSync(psLog, 'utf8').trim().split('\n') : []);
  await until(() => lines().length >= 2, 15000);
  const args = fs.existsSync(psArgs) ? JSON.parse(fs.readFileSync(psArgs, 'utf8')) : [];
  const I = require(path.join(REPO, 'src/input-inject.js'));
  ok(cw.info.platform === 'win32' && JSON.stringify(lines().slice(0, 2)) === JSON.stringify(['K 72 1 0', 'M 5 6']) && Buffer.from(args[args.length - 1] || '', 'base64').toString('utf16le') === I.INPUT_PS, 'the key reached THE resident script\'s stdin as its scan-code line (ArrowUp = 0x48, extended), then the move — the script it runs is INPUT_PS verbatim', { lines: lines(), argc: args.length });
  ok(gateOf(cw.info) && cw.info.elevated === false, 'the hello-ack carries the daemon\'s OWN token elevation (false here — this is not an elevated Windows daemon); an old daemon omits the field and the hub reads it as not-elevated (never asked to type into an admin window)', { elevated: cw.info && cw.info.elevated });
  fs.writeFileSync(elevated, '1');
  b2.got.dc.send(JSON.stringify({ t: 'md', x: 5, y: 6, b: 0 }));
  const named = await until(() => pushW.some((m) => m.op === 'stream-stats' && m.stats && m.stats.input && m.stats.input.refused && m.stats.input.refused.code === 'uipi_blocked'), 5000);
  ok(gateOf(named) && verdictOf(lines().includes('D 0')), 'an elevated window in front: the script answers `uipi` ⇒ uipi_blocked reaches the session\'s pushed numbers at once (the page names it)');
  fs.rmSync(elevated);
  await dmw.streamStop(offW.sid);
  b2.pc.close();
}

console.log('§6 the relay: the hub\'s UDP port ⇄ the device link ⇄ the daemon\'s shims');
{
  const hosts = { get: (h) => (h === 'win-a' ? { id: h, name: 'WIN' } : null), isLocal: (h) => !h || h === 'local', deviceBounded: async (h) => (h === 'win-a' ? dmw : null), connectedDevice: (h) => (h === 'win-a' ? dmw : null) };
  const access = ACC.create({ hosts, install: false, env: () => ({ VIBESPACE_STREAM_FAKE_SOURCE: FIXTURE }), log: { log() { }, warn() { } } });
  const wr = DW.create({ access, direct: false, udpLeg: false, ips: () => ['127.0.0.1'], log: { log() { }, warn() { } } }); // the device link's half (§10 is the UDP leg)
  const s = await wr.start('win-a');
  const b3 = standIn();
  b3.pc.onIceCandidate.subscribe((c) => { if (c) wr.candidate(s.key, c.toJSON()).catch(() => { }); });
  await b3.pc.setRemoteDescription(s.offer);
  await b3.pc.setLocalDescription(await b3.pc.createAnswer());
  await wr.answer(s.key, b3.pc.localDescription.sdp);
  const up = await until(() => pictures(b3.got.rtp).length >= 20, 10000);
  const p = await wr.poll(s.key, 0, -1, 0);
  ok(gateOf(s.take) && !/ typ host /.test(s.offer.sdp) && gateOf(up) && gateOf(p.relay) && p.relay.up > 0 && p.relay.down > 20 && p.relay.dropped === 0, `relay-only: the offer holds only the hub's candidate; 20 pictures arrived through it (${p.relay && p.relay.up} datagrams up, ${p.relay && p.relay.down} down, none dropped)`, { take: s.take, code: s.code, relay: p.relay });
  await wr.stop(s.key);
  wr.shutdown();
  b3.pc.close();
  dmw.stop(); endDaemonsOf(rootOf(homeWin));
}

console.log('§7 the capability gate');
{
  const OLD_OUT = ['"stream-offer"', '"input-events"', '"desktop-grab"', '"desktop-input"']; // + lane desktop-handover's two ops
  const oldText = bundleText.replace(CAP_LIST, (all, inner) => `capabilities: [${inner.split(',').map((x) => x.trim()).filter((x) => x && !OLD_OUT.includes(x)).join(', ')}]`).replace('if (msg.op === "stream-offer") {', 'if (false) {');
  ok(capsOf(oldText).length === capsOf(bundleText).length - 4 && verdictOf(oldText.includes('if (false) {')), 'the old copy lacks the four capabilities (by content) and its handler');
  const oldBundle = path.join(copyDir, 'old', 'vibespace-agentd.js'); fs.mkdirSync(path.dirname(oldBundle), { recursive: true }); fs.writeFileSync(oldBundle, oldText);
  const dmo = deviceOn(homeOld, oldBundle);
  const co = await dmo.connect();
  const sent = [];
  const send0 = dmo._request.bind(dmo);
  dmo._request = (msg) => { sent.push(msg && msg.op); return send0(msg); };
  const e1 = await dmo.streamOffer({ sourceKind: 'fake', sourceId: FIXTURE }).then(() => null, (x) => x);
  const e2 = await dmo.inputEvents([{ t: 'kd', c: 'KeyA' }], { by: 'system:test' }).then(() => null, (x) => x);
  const e3 = await dmo.desktopGrab('s1', { by: 'system:test' }).then(() => null, (x) => x);
  const e4 = await dmo.desktopInput('s1', [{ t: 'kd', c: 'KeyA' }], { by: 'system:test' }).then(() => null, (x) => x);
  ok(gateOf(e1) && e1.code === 'host_needs_daemon' && e1.daemonVersion === co.info.daemonVersion && gateOf(e2) && e2.code === 'host_needs_daemon' && gateOf(e3) && e3.code === 'host_needs_daemon' && gateOf(e4) && e4.code === 'host_needs_daemon' && sent.length === 0, 'an older agent is refused by the capability (host_needs_daemon + its version) — stream-offer, input-events, desktop-grab, desktop-input — and NO request went to it');
  const raw = await send0({ op: 'stream-offer', sid: 'sraw', sourceKind: 'fake', sourceId: FIXTURE, timeoutMs: 1500 }).then((r) => ({ answered: r }), (x) => ({ error: String(x && x.message) }));
  ok(!raw.answered && verdictOf(/time(?:d)? ?out/i.test(raw.error || '')), 'CONTROL: asked past the gate, the old agent answers NOTHING — the request ends on its own timeout (the 2.300.0 rule)', raw);
  dmo.stop(); endDaemonsOf(rootOf(homeOld));
}

console.log('§8 THE SCREEN SOURCE: a Windows-shaped daemon whose ffmpeg and PowerShell facts are fakes');
const homeScr = scratchHome('sop-scr', fs, ['.vibespace', '.local/bin']); homes.push(homeScr);
const binS = path.join(homeScr, '.local/bin');
const SCR = /(createScreen\(\{\s*)platform: process\.platform,/;
const scrText = winText.replace(SCR, '$1platform: "win32",');
ok(scrText !== winText && (scrText.match(/platform: "win32"/g) || []).length === 3 && gateOf(/mapperServant\(wt\.parentPort\)/.test(scrText)) && verdictOf(/stream-facts-result/.test(scrText)), 'the copy says win32 three times: the hello-ack, THE injector, THE screen source (found by content); the bundle carries the mapper\'s worker branch and the facts op');
const scrBundle = path.join(copyDir, 'scr', 'vibespace-agentd.js'); fs.mkdirSync(path.dirname(scrBundle), { recursive: true }); fs.writeFileSync(scrBundle, scrText);
const D1 = { id: '\\\\.\\DISPLAY1', x: 0, y: 0, w: 1280, h: 720, primary: true, hdr: true, white: SP.CALIBRATION.white, adapter: 0, output: 0 };
const D2 = { id: '\\\\.\\DISPLAY2', x: 1280, y: 0, w: 1280, h: 720, primary: false, hdr: false, white: 1000, adapter: 0, output: 1 };
const factsFile = path.join(homeScr, 'facts.json'), psArgsS = path.join(homeScr, 'ps-args.json'), psRunsS = path.join(homeScr, 'ps-runs.txt'), psFailS = path.join(homeScr, 'ps-fail.txt');
const setDisplays = (list) => fs.writeFileSync(factsFile, factsLine(list));
setDisplays([D1, D2]);
const qosLog = path.join(homeScr, 'qos.log'); // lane stream-hdr-passthrough: each power-throttling opt-out script's pids, one line a run
// lane stream-sdr-ecoqos: … as `off <pids>` or `restore <pids>` (the give-back: ControlMask 0), each mode's last script kept verbatim;
// every script the agent runs → psAll (facts / qos / other, + ` display` if it holds a display-setting call — never expected)
const qosLast = path.join(homeScr, 'qos-last-'), psAll = path.join(homeScr, 'ps-all.log');
const DISPLAY_SET = /ChangeDisplaySettings|SetDisplayConfig|DisplayConfigSetDeviceInfo|SetDeviceGammaRamp/;
fs.writeFileSync(path.join(binS, 'powershell.exe'), `#!${process.execPath}
const fs = require('fs'); const a = process.argv.slice(2); const script = Buffer.from(a[a.length - 1] || '', 'base64').toString('utf16le');
fs.appendFileSync(${JSON.stringify(psAll)}, (/'stream-facts'/.test(script) ? 'facts' : /VsQos/.test(script) ? 'qos' : 'other') + (${DISPLAY_SET}.test(script) ? ' display' : '') + '\\n');
if (/'stream-facts'/.test(script)) { fs.appendFileSync(${JSON.stringify(psRunsS)}, 'x'); try { const n = Number(fs.readFileSync(${JSON.stringify(psFailS)}, 'utf8')) || 0; if (n > 0) { fs.writeFileSync(${JSON.stringify(psFailS)}, String(n - 1)); process.stderr.write('DisplayConfig: a transient failure\\r\\n'); process.exit(1); } } catch { /* none asked */ } fs.writeFileSync(${JSON.stringify(psArgsS)}, JSON.stringify(a)); process.stdout.write(fs.readFileSync(${JSON.stringify(factsFile)}, 'utf8') + '\\r\\n'); process.exit(0); }
if (/VsQos/.test(script)) { const ids = ((/foreach \\(\\$id in @\\(([\\d,]+)\\)\\)/.exec(script) || [])[1] || '').split(',').map(Number); const mode = /ControlMask = 0,/.test(script) ? 'restore' : 'off'; fs.writeFileSync(${JSON.stringify(qosLast)} + mode, script); fs.appendFileSync(${JSON.stringify(qosLog)}, mode + ' ' + ids.join(',') + '\\n'); process.stdout.write(JSON.stringify({ t: 'unthrottle', rows: ids.map((pid) => ({ pid, ok: true, err: 0 })) }) + '\\r\\n'); process.exit(0); }
process.stdout.write('ready\\r\\n'); process.stdin.on('data', () => process.stdout.write('ok\\r\\n'));
`, { mode: 0o755 });
const cal = calibrationFrame(1280, 720, SP.CALIBRATION.rows);
const rawFile = path.join(homeScr, 'cal.f16'), ffLog = path.join(homeScr, 'ffmpeg.log'), nv12File = path.join(homeScr, 'first.nv12'), dieCap = path.join(homeScr, 'die-capture'), dieEnc = path.join(homeScr, 'die-encoder'), dieN = path.join(homeScr, 'die-capture-times');
fs.writeFileSync(rawFile, cal.buf);
const FF = writeFakeFfmpeg(binS, { log: ffLog, fixture: FIXTURE, raw: rawFile, nv12: nv12File, dieCapture: dieCap, dieEncoder: dieEnc, dieCaptureTimes: dieN, version: '7.1', encoders: ['h264_nvenc', 'libx264'] });
const psRuns = () => (fs.existsSync(psRunsS) ? fs.readFileSync(psRunsS, 'utf8').length : 0);
// lane stream-sdr-ecoqos: the opt-out log as rows { mode: 'off' | 'restore', pids }; the daemon's own pid (its pid file)
const qosRows = () => (fs.existsSync(qosLog) ? fs.readFileSync(qosLog, 'utf8').trim().split('\n').filter(Boolean) : []).map((l) => { const [mode, ids = ''] = l.split(' '); return { mode, pids: ids.split(',').map(Number).filter((x) => x > 0) }; });
const agentPidS = () => { try { return Number(fs.readFileSync(path.join(rootOf(homeScr), 'state', 'agentd.pid'), 'utf8').trim()) || null; } catch { return null; } };
const ffRuns = () => (fs.existsSync(ffLog) ? fs.readFileSync(ffLog, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const dms = deviceOn(homeScr, scrBundle);
const cs = await dms.connect();
ok(cs.info.platform === 'win32' && JSON.stringify(cs.info.capabilities.slice(-12)) === JSON.stringify(['stream-offer', 'input-events', 'stream-facts', 'stream-screen', 'stream-mac', 'stream-window', 'stream-windows', 'settings-open', 'desktop-grab', 'desktop-input', 'stream-mic', 'stream-audio']), 'the hello-ack names stream-facts and stream-screen (after stream-offer / input-events; then lane stream-p3m-build\'s stream-mac / stream-window, then lane stream-p2w-build\'s stream-windows — the picker op\'s own word, int304; then lane stream-mac-stall\'s settings-open; then lane desktop-handover\'s desktop-grab / desktop-input; then lane stream-mic-road\'s stream-mic)');
/** One screen session with a fresh stand-in: offer → answer. */
async function screenSession(pushArr) {
  const b = standIn();
  const off = await dms.streamOffer({ sourceKind: 'screen' }, { onPush: (m) => { pushArr.push(m); if (m.op === 'stream-ice' && m.candidate) b.pc.addIceCandidate(m.candidate).catch(() => { }); } });
  if (off.ok) { await b.pc.setRemoteDescription(off.offer); await b.pc.setLocalDescription(await b.pc.createAnswer()); await dms.streamAnswer(off.sid, { answer: { type: 'answer', sdp: b.pc.localDescription.sdp } }); }
  return { off, b };
}
const endedOf = (arr) => { const m = arr.find((x) => x.op === 'stream-stats' && x.ended); return m ? m.ended : null; };
{
  const f = await dms.streamFacts();
  const psA = fs.existsSync(psArgsS) ? JSON.parse(fs.readFileSync(psArgsS, 'utf8')) : [];
  ok(gateOf(f.ok) && f.platform === 'win32' && gateOf(f.ffmpeg) && f.ffmpeg.where === 'PATH' && f.ffmpeg.major === 7 && gateOf(f.ffmpeg.ddagrab) && JSON.stringify(f.ffmpeg.encoders) === '["h264_nvenc","libx264"]' && f.displays.length === 2 && f.displays[0].white === 2500 && f.displays[1].output === 1, 'stream-facts: the ffmpeg found on PATH (7.1, ddagrab, NVENC + x264) and both displays (HDR + SDR white 2500; DXGI output 1)', f);
  ok(gateOf(f.primary) && f.primary.mode === 'mapped' && f.primary.encoder === 'NVENC' && f.primary.white === 2500 && Buffer.from(psA[psA.length - 1] || '', 'base64').toString('utf16le') === SP.STREAM_FACTS_PS, 'the primary\'s plan rides the facts (mapped, NVENC, white 2500); the script the agent ran is STREAM_FACTS_PS verbatim', f.primary);
}
{
  const pushS = [];
  const { off, b } = await screenSession(pushS);
  ok(gateOf(off.ok) && off.source.kind === 'screen' && off.source.encoder === 'NVENC' && off.source.mode === 'mapped' && JSON.stringify(off.source.origin) === '{"x":0,"y":0}' && off.source.fps === 30, 'a screen offer: the source is the HDR primary on the mapped road, NVENC, its origin', off.source || off);
  const flowing = await until(() => pictures(b.got.rtp).length >= 40, 12000);
  const pics = pictures(b.got.rtp);
  const k0 = AUS.findIndex((a) => a.key);
  const matches = pics.slice(0, 40).filter((p, i) => { const a = AUS[k0 + i]; return p.length === a.nalus.length && p.every((n, k) => Buffer.compare(n, a.nalus[k]) === 0); }).length;
  ok(gateOf(flowing) && matches === 40, 'the encoder\'s pictures reach the browser byte for byte: THE fixture\'s access units from its first key frame (FLV → access units → RTP, SPS/PPS before the key)', { n: pics.length, matches });
  const nv = fs.existsSync(nv12File) ? fs.readFileSync(nv12File) : null;
  const bad = nv ? cal.patches.map((p) => ({ label: p.label, want: p.srgb, got: rgbAt(nv, 1280, 720, p.x, p.y) })).filter((r) => r.got.some((v, i) => Math.abs(v - r.want[i]) > 1)) : ['no frame'];
  ok(gateOf(nv) && nv.length === 1280 * 720 * 1.5 && bad.length === 0, 'THE COLOUR GATE through the real daemon: the owner\'s FP16 calibration frame → the agent\'s worker mapping → the NV12 its encoder got: all 17 patches within ±1 of what the window drew, the 10× white patch white', bad);
  const runs = ffRuns(), capRun = runs.find((a) => a.some((x) => /^ddagrab=/.test(x))), encRun = runs.find((a) => a.includes('pipe:0'));
  const plan = SP.planScreen({ platform: 'win32', ffmpeg: { path: 'x', major: 7, ddagrab: true, encoders: ['h264_nvenc'] }, displays: [D1] });
  ok(JSON.stringify(capRun) === JSON.stringify(SP.captureArgv(plan)) && JSON.stringify(encRun) === JSON.stringify(SP.encodeArgv(plan)), 'the two ffmpegs ran EXACTLY the plan\'s argvs (FP16 capture → raw bits; NV12 → NVENC → FLV)', { capRun, encRun });
  const st = await dms.streamStats(off.sid);
  const sc = st.stats && st.stats.screen;
  ok(gateOf(st.ok) && gateOf(sc) && sc.mode === 'mapped' && sc.encoder === 'NVENC' && sc.mapper === 'worker' && sc.white === 2500 && typeof sc.encodeMs === 'number' && sc.encodeMs >= 0 && st.stats.encodeMs === sc.encodeMs && sc.captured >= 40 && typeof sc.mapMs === 'number' && sc.keyWaitMs != null, `the numbers: mapped by the worker in ${sc && sc.mapMs} ms, encodeMs ${sc && sc.encodeMs} (capture → access unit), the first key ${sc && sc.keyWaitMs} ms after the ask`, sc);
  // a keyframe request (the browser's PLI) is answered by the next key frame — the GOP bounds it (ffmpeg's CLI cannot force one)
  const before = st.stats.keyRequests, answered = sc.keysAnswered;
  await b.pc.getTransceivers()[0].receiver.sendRtcpPLI(b.got.ssrc);
  const asked = await until(async () => { const s2 = await dms.streamStats(off.sid); return s2.stats.keyRequests > before && s2.stats.screen.keysAnswered > answered; }, 4000);
  const s3 = await dms.streamStats(off.sid);
  ok(answered === 1 && gateOf(asked) && s3.stats.screen.keyWaitMs <= 2500, `a PLI from the browser: counted, and answered by the next key frame ${s3.stats.screen.keyWaitMs} ms later (≤ the 2 s GOP — ffmpeg's CLI cannot force one)`, s3.stats.screen);
  // GONE MEANS GONE (lane stream-fallback-never-silent): the capture dies ONCE mid-stream, its display still listed ⇒ the same
  // session captures again in place and plays on
  const ff0 = ffRuns().length;
  fs.writeFileSync(dieN, '1');
  const once = await until(async () => ((await dms.streamStats(off.sid)).stats || {}).screen?.captureRestarts === 1, 6000);
  const atOnce = pictures(b.got.rtp).length;
  const goesOn = await until(() => pictures(b.got.rtp).length >= atOnce + 10, 6000);
  const so = (await dms.streamStats(off.sid)).stats.screen;
  ok(gateOf(once) && gateOf(goesOn) && !endedOf(pushS) && fs.readFileSync(dieN, 'utf8') === '0' && ffRuns().slice(ff0).filter((x) => x.some((a) => /^ddagrab=/.test(a))).length === 1 && so.captureRestarts === 1, 'GONE MEANS GONE: the capture ffmpeg dies once mid-stream (DXGI_ERROR_ACCESS_LOST) while the facts still list its display ⇒ ONE new capture in the SAME session (the encoder and the mapper stay) — the pictures go on, nothing ends', { once, goesOn, ended: endedOf(pushS), restarts: so.captureRestarts });
  // … a failed facts read is no proof: the capture dies, the forced read fails ⇒ never display_gone (in place again)
  const ps0 = psRuns();
  fs.writeFileSync(psFailS, '1'); fs.writeFileSync(dieN, '1');
  const twice = await until(async () => ((await dms.streamStats(off.sid)).stats || {}).screen?.captureRestarts === 2, 6000);
  const atTwice = pictures(b.got.rtp).length;
  ok(gateOf(twice) && (gateOf(await until(() => pictures(b.got.rtp).length >= atTwice + 10, 6000))) && !endedOf(pushS) && fs.readFileSync(psFailS, 'utf8') === '0' && psRuns() - ps0 === 1, 'a facts read that FAILED is no proof: the capture dies, the forced read fails (no displays listed) ⇒ never display_gone — captured again in place, the pictures go on', { twice, ended: endedOf(pushS), psRuns: psRuns() - ps0 });
  // ffmpeg keeps dying ⇒ after two restarts within a minute the session ends BY NAME: capture_interrupted (the page: retry, then the person's choice)
  fs.writeFileSync(dieCap, '1');
  const ended = await until(() => endedOf(pushS), 6000);
  fs.rmSync(dieCap);
  ok(gateOf(ended) && endedOf(pushS) === 'capture_interrupted' && (await dms.streamStats(off.sid)).code === 'not_found', 'the capture ffmpeg keeps dying (DXGI_ERROR_ACCESS_LOST) with its display still listed ⇒ twice a minute in place, then the session ends as capture_interrupted, pushed to the watcher; the session is gone', endedOf(pushS));
  b.pc.close();
}
{
  const pushS = [];
  const { off, b } = await screenSession(pushS);
  await until(() => pictures(b.got.rtp).length >= 5, 8000);
  fs.writeFileSync(dieEnc, '1');
  await until(() => endedOf(pushS), 6000);
  fs.rmSync(dieEnc);
  ok(gateOf(off.ok) && endedOf(pushS) === 'encoder_exited', 'the encoder ffmpeg dies ⇒ encoder_exited', endedOf(pushS));
  b.pc.close();
}
{
  const pushS = [];
  const { off, b } = await screenSession(pushS);
  await until(() => pictures(b.got.rtp).length >= 5, 8000);
  setDisplays([{ ...D2, primary: true }]); // the HDR display is unplugged …
  const ps0 = psRuns(), t0 = Date.now();
  fs.writeFileSync(dieCap, '1'); // … and its capture fails
  await until(() => endedOf(pushS), 8000);
  const took = Date.now() - t0;
  fs.rmSync(dieCap);
  ok(gateOf(off.ok) && endedOf(pushS) === 'display_gone' && psRuns() - ps0 === 2 && took >= 1000, `the display is unplugged under the capture ⇒ the facts are read again — TWICE, ≥ 1 s apart (${took} ms) — and both say so: display_gone`, { ended: endedOf(pushS), reads: psRuns() - ps0, took });
  b.pc.close();
}
{
  // the SDR display is now the primary: the DIRECT road (one ffmpeg; DDA's 8-bit picture is exact)
  const n0 = ffRuns().length;
  const pushS = [];
  const { off, b } = await screenSession(pushS);
  const up = await until(() => pictures(b.got.rtp).length >= 20, 10000);
  const st = await dms.streamStats(off.sid);
  const runs = ffRuns().slice(n0).filter((a) => a.some((x) => /^ddagrab=/.test(x) || x === 'pipe:0'));
  ok(gateOf(off.ok) && off.source.mode === 'direct' && gateOf(up) && st.stats.screen.mode === 'direct' && st.stats.screen.timing === 'in-ffmpeg' && st.stats.screen.encodeMs === null && runs.length === 1 && gateOf(runs[0].includes('ddagrab=output_idx=1:draw_mouse=0:framerate=30')) && !runs[0].join(' ').includes('16bit'), 'an SDR primary: the direct road — ONE ffmpeg (8-bit DDA of output 1, no pointer painted — lane stream-cursor → NVENC), the pictures play, encodeMs null (timed inside ffmpeg)', { src: off.source, runs: runs.map((r) => r.join(' ')) });
  await dms.streamStop(off.sid);
  b.pc.close();
}
{
  // refused by name before anything starts
  setDisplays([D1, D2]);
  FF.set({ encoders: ['libx264'] });
  await dms.streamFacts({ force: true });
  const pushS = [];
  const { off, b } = await screenSession(pushS);
  ok(gateOf(off.ok) && off.source.encoder === 'x264' && (await dms.streamStats(off.sid)).stats.screen.note === 'no_hw_encoder', 'only x264 in the ffmpeg: the software rung is taken and SAID (no_hw_encoder)', off.source);
  await dms.streamStop(off.sid); b.pc.close();
  fs.renameSync(FF.exe, FF.exe + '.away');
  await dms.streamFacts({ force: true });
  const r = await dms.streamOffer({ sourceKind: 'screen' });
  fs.renameSync(FF.exe + '.away', FF.exe);
  ok(r.ok === false && r.code === 'no_ffmpeg' && gateOf(/PATH/.test(r.error)) && gateOf(/LOCALAPPDATA/.test(r.error)) && verdictOf(/vs-probe/.test(r.error)), 'no ffmpeg on the machine ⇒ the offer is refused as no_ffmpeg, naming where it looked (the page shows the VNC picture)', r);
}
{
  // lane desktop-display-modes: THE SWITCHER's rows on Windows + THE PER-MACHINE CAP (two displays ⇒ a stream each + one = 3)
  FF.set({ encoders: ['h264_nvenc', 'libx264'] });
  setDisplays([{ ...D1, name: 'Desk 27' }, { ...D2, name: 'Side 32' }]);
  await dms.streamFacts({ force: true });
  const a = await dms.streamOffer({ sourceKind: 'screen' }), b2 = await dms.streamOffer({ sourceKind: 'screen', sourceId: D2.id });
  const rowsOf = (o) => (o.source && o.source.displays ? o.source.displays.map((d) => [d.id, d.name, d.primary, d.hdr, d.x, d.w, d.capturable]) : null);
  const want = [[D1.id, 'Desk 27', true, true, 0, 1280, true], [D2.id, 'Side 32', false, false, 1280, 1280, true]];
  ok(gateOf(a.ok) && a.source.display === D1.id && JSON.stringify(rowsOf(a)) === JSON.stringify(want), 'a Windows screen offer names the display streamed (the primary) and the machine\'s displays — their own names, primary, HDR, geometry, capturable (the strip\'s switcher on Windows too)', a.source || a);
  ok(gateOf(b2.ok) && b2.source.display === D2.id && b2.source.mode === 'direct' && JSON.stringify(rowsOf(b2)) === JSON.stringify(want), 'a display picked = THAT display\'s offer (the SDR one: the direct road), the same rows', b2.source || b2);
  const c3 = await dms.streamOffer({ sourceKind: 'screen' }), d4 = await dms.streamOffer({ sourceKind: 'screen', sourceId: D2.id });
  ok(gateOf(c3.ok) && d4.ok === false && d4.code === 'too_many_streams' && d4.live === 3 && d4.cap === 3 && d4.displays === 2 && verdictOf(/at most 3 — a stream per display \+ one, for its 2 displays/.test(d4.error)), 'THE PER-MACHINE CAP: two displays ⇒ three live streams (a window per display + a phone); the fourth is refused too_many_streams, its count named (live 3 · cap 3 · 2 displays)', { c3: c3.ok, d4 });
  for (const o of [a, b2, c3]) if (o.ok) await dms.streamStop(o.sid);
  const again = await dms.streamOffer({ sourceKind: 'screen' });
  ok(verdictOf(again.ok), 'a stream stopped frees its place: the next start is taken', again.code || again.ok);
  if (again.ok) await dms.streamStop(again.sid);
}
{
  // lane desktop-display-modes: a capture that dies at START — the owner box's second display: ddagrab «Failed to create Direct3D
  // device (8007000e)» while the first streamed — is asked again (400 ms, 1.5 s) before the session ends by name
  const FAIL = path.join(homeScr, 'fail-capture');
  FF.set({ failCapture: FAIL });
  fs.writeFileSync(FAIL, '1');
  const pushA = [];
  const a = await screenSession(pushA);
  const plays = await until(() => pictures(a.b.got.rtp).length >= 10, 15000);
  const sa = a.off.ok ? await dms.streamStats(a.off.sid) : {};
  ok(gateOf(a.off.ok) && gateOf(plays) && gateOf(sa.stats) && sa.stats.screen.captureRetries === 1 && fs.readFileSync(FAIL, 'utf8') === '0' && !endedOf(pushA), 'a capture that could not start (8007000e) is asked again once and the stream plays (captureRetries 1)', sa.stats && sa.stats.screen);
  if (a.off.ok) await dms.streamStop(a.off.sid);
  a.b.pc.close();
  fs.writeFileSync(FAIL, '3');
  const pushB = [];
  const r = await screenSession(pushB);
  const ended = await until(() => endedOf(pushB), 12000);
  ok(gateOf(r.off.ok) && gateOf(ended) && endedOf(pushB) === 'capture_exited' && fs.readFileSync(FAIL, 'utf8') === '0', 'one that never starts: asked again twice, then the session ends capture_exited by name (the page shows why)', { ended: endedOf(pushB), left: fs.readFileSync(FAIL, 'utf8') });
  r.b.pc.close();
  FF.set({ failCapture: null });
}
{
  // lane desktop-display-modes commit 2 — ② ON THE HDR ROAD: a 2560×1440 HDR display offered with `share: 2` (two displays in one
  // window) is captured whole and mapped at every 2nd pixel: the encoder gets 1280×720, the offer says `scaled`; alone it is whole
  const D3 = { id: '\\\\.\\DISPLAY3', x: 0, y: 0, w: 2560, h: 1440, primary: true, hdr: true, white: SP.CALIBRATION.white, adapter: 0, output: 0, name: 'Wide 27' };
  const RAW2 = path.join(homeScr, 'wide.f16'); fs.writeFileSync(RAW2, Buffer.alloc(D3.w * D3.h * 8, 0x3c)); // FP16 frames of the wide display
  FF.set({ raw: RAW2 }); setDisplays([D3]); await dms.streamFacts({ force: true });
  const n0 = ffRuns().length;
  const b = standIn();
  const off = await dms.streamOffer({ sourceKind: 'screen', share: 2 }, { onPush: (m) => { if (m.op === 'stream-ice' && m.candidate) b.pc.addIceCandidate(m.candidate).catch(() => { }); } });
  if (off.ok) { await b.pc.setRemoteDescription(off.offer); await b.pc.setLocalDescription(await b.pc.createAnswer()); await dms.streamAnswer(off.sid, { answer: { type: 'answer', sdp: b.pc.localDescription.sdp } }); }
  const flows = await until(() => pictures(b.got.rtp).length >= 10, 15000);
  const st = off.ok ? await dms.streamStats(off.sid) : {};
  const runs = ffRuns().slice(n0), enc = runs.find((a) => a.includes('pipe:0')) || [], cap = runs.find((a) => a.some((x) => /^ddagrab=/.test(x))) || [];
  ok(gateOf(off.ok) && JSON.stringify(off.source.scaled) === JSON.stringify({ share: 2, step: 2, w: 1280, h: 720, from: { w: 2560, h: 1440 } }) && gateOf(flows) && enc[enc.indexOf('-video_size') + 1] === '1280x720' && gateOf(cap.includes('hwdownload,format=rgbaf16le')) && gateOf(st.stats) && st.stats.screen.step === 2 && st.stats.screen.w === 1280, 'shared by 2: the whole FP16 frame captured, mapped at every 2nd pixel — the encoder gets 1280×720, the offer says scaled {share 2, step 2, 1280×720 of 2560×1440}, the pictures flow', { scaled: off.source && off.source.scaled, video: enc[enc.indexOf('-video_size') + 1], step: st.stats && st.stats.screen.step });
  if (off.ok) await dms.streamStop(off.sid);
  b.pc.close();
  const whole = await dms.streamOffer({ sourceKind: 'screen' });
  ok(gateOf(whole.ok) && !whole.source.scaled, 'alone (no share): the whole picture, no `scaled`', whole.source || whole);
  if (whole.ok) await dms.streamStop(whole.sid);
  FF.set({ raw: rawFile }); setDisplays([D1, D2]); // the later sections read the same facts file
}
{
  // lane stream-hdr-passthrough — THE NEGOTIATION through the real daemon (the fake ffmpeg's P010 → IVF role answers with THE AV1 fixture)
  const AV1_FIX = path.join(REPO, 'scripts/fixtures/stream/fake-desk-av1-10.ivf'), p010File = path.join(homeScr, 'first.p010');
  const TUS = AV1.ivfReader().push(fs.readFileSync(AV1_FIX)).filter((e) => e.type === 'tu');
  FF.set({ encoders: ['h264_nvenc', 'av1_nvenc', 'libx264'], av1: AV1_FIX, p010: p010File }); setDisplays([D1, D2]);
  const fsAll = await dms.streamFacts({ force: true });
  ok(gateOf(fsAll.ok) && JSON.stringify(fsAll.ffmpeg.encoders) === '["h264_nvenc","av1_nvenc","libx264"]', 'stream-facts keep av1_nvenc (the HDR rung) in the machine\'s encoders', fsAll.ffmpeg);
  const rtpmaps = (sdp) => [...String(sdp).matchAll(/a=rtpmap:\d+ ([A-Za-z0-9]+)\/90000/g)].map((m) => m[1]);
  // hdr NOT asked: the offer as before — H.264 alone
  const plain = await dms.streamOffer({ sourceKind: 'screen' });
  ok(gateOf(plain.ok) && JSON.stringify(rtpmaps(plain.offer.sdp)) === '["H264"]' && plain.source.mode === 'mapped' && JSON.stringify(plain.source.hdr) === '{"can":true,"on":false,"why":null}' && !plain.codecs, 'hdr not asked: the offer lists H.264 alone (the SDR road\'s offer unchanged); the source says the machine CAN (the page may show 「HDR 直通」)', { maps: rtpmaps(plain.offer.sdp), hdr: plain.source.hdr });
  if (plain.ok) await dms.streamStop(plain.sid);
  const hdrSession = async (codecs) => {
    const b = standIn(codecs), push = [];
    const off = await dms.streamOffer({ sourceKind: 'screen', hdr: true }, { onPush: (m) => { push.push(m); if (m.op === 'stream-ice' && m.candidate) b.pc.addIceCandidate(m.candidate).catch(() => { }); } });
    if (off.ok) { await b.pc.setRemoteDescription(off.offer); await b.pc.setLocalDescription(await b.pc.createAnswer()); await dms.streamAnswer(off.sid, { answer: { type: 'answer', sdp: b.pc.localDescription.sdp } }); }
    return { off, b, push };
  };
  const units = (rtp) => { const out = []; let cur = []; for (const p of rtp) { cur.push(p.payload); if (p.marker) { out.push(AV1.depacketize(cur)); cur = []; } } return out; };
  // A: a browser that takes AV1 (its answer lists it first)
  const n0 = ffRuns().length, q0 = qosRows().length;
  const A = await hdrSession([SM.STREAM_CODEC_AV1, SM.STREAM_CODEC]);
  ok(gateOf(A.off.ok) && JSON.stringify(rtpmaps(A.off.offer.sdp)) === '["AV1","H264"]' && gateOf(/a=fmtp:\d+ level-idx=5;profile=0;tier=0/.test(A.off.offer.sdp)) && A.off.source.mode === 'hdr' && A.off.source.encoder === 'NVENC AV1' && JSON.stringify(A.off.source.hdr) === '{"can":true,"on":true,"why":null}' && JSON.stringify(A.off.codecs) === '["video/AV1","video/H264"]',
    'hdr asked of the HDR display with av1_nvenc: the offer lists AV1 FIRST (profile 0, the probe\'s fmtp) then H.264; the source says hdr, NVENC AV1', { maps: A.off.ok && rtpmaps(A.off.offer.sdp), src: A.off.source });
  const flowsA = await until(() => units(A.b.got.rtp).length >= 40, 15000);
  const gotA = units(A.b.got.rtp), k0 = TUS.findIndex((t) => t.key);
  const same40 = gotA.slice(0, 40).filter((obus, i) => { const want = AV1.obusOf(TUS[(k0 + i) % TUS.length].tu).filter((o) => o.type !== AV1.OBU.td); return obus && obus.length === want.length && obus.every((o, j) => o.type === want[j].type && Buffer.compare(Buffer.from(o.body), Buffer.from(want[j].body)) === 0); }).length;
  ok(gateOf(flowsA) && same40 === 40, 'the browser that took AV1 gets THE AV1 fixture\'s temporal units from its first key frame, OBU for OBU (IVF → the aggregated-TU RTP payloads → depacketized)', { n: gotA.length, same40 });
  const runsA = ffRuns().slice(n0), capA = runsA.find((a) => a.some((x) => /^ddagrab=/.test(x))), encA = runsA.find((a) => a.includes('pipe:0'));
  const planA = SP.planScreen({ platform: 'win32', ffmpeg: { path: 'x', major: 7, ddagrab: true, encoders: ['h264_nvenc', 'av1_nvenc'] }, displays: [D1] }, { hdr: true });
  ok(JSON.stringify(capA) === JSON.stringify(SP.captureArgv(planA)) && JSON.stringify(encA) === JSON.stringify(SP.hdrEncodeArgv(planA)), 'the two ffmpegs ran EXACTLY the hdr plan\'s argvs (the FP16 capture; P010 → av1_nvenc → IVF, the frames tagged bt2020 / PQ)', { capA, encA });
  const p010 = fs.existsSync(p010File) ? fs.readFileSync(p010File) : null;
  const wantP = new Uint16Array(SP.p010Bytes(1280, 720) / 2); SP.p010FromHalf(new Uint16Array(cal.buf.buffer, cal.buf.byteOffset, cal.buf.length / 2), 1280, 720, SP.buildPqTables(), wantP);
  ok(gateOf(p010) && p010.length === 1280 * 720 * 3 && Buffer.compare(p010, Buffer.from(wantP.buffer)) === 0, 'THE PQ GATE through the real daemon: the P010 its encoder got IS p010FromHalf of the owner\'s FP16 calibration frame, sample for sample (the worker\'s own tables = the function)', p010 && p010.length);
  const stA = A.off.ok ? await dms.streamStats(A.off.sid) : {};
  const qos = await until(() => qosRows().length > q0, 4000);
  const qLines = qosRows().slice(q0), qPids = qLines[0] ? qLines[0].pids : [];
  const stA2 = A.off.ok ? await dms.streamStats(A.off.sid) : {};
  ok(gateOf(stA.ok) && stA.stats.codec === 'AV1' && stA.stats.screen.mode === 'hdr' && JSON.stringify(stA.stats.screen.hdr) === '{"codec":"AV1","bits":10,"transfer":"pq","primaries":"bt2020"}' && stA.stats.screen.mapper === 'worker' && stA.stats.screen.captured >= 40,
    'the numbers: the codec sent is AV1, the road hdr (PQ 10-bit BT.2020 — the details\' 「HDR」 row), mapped by the worker', stA.stats && { codec: stA.stats.codec, screen: stA.stats.screen });
  ok(gateOf(qos) && qLines.length === 1 && qLines[0].mode === 'off' && qPids.length === 3 && gateOf(qPids.every((p) => Number.isInteger(p) && p > 0)) && new Set(qPids).size === 3 && gateOf(qPids.includes(agentPidS())) && gateOf(stA2.stats.screen.unthrottle) && stA2.stats.screen.unthrottle.asked === 3 && stA2.stats.screen.unthrottle.ok === 3,
    'Windows POWER THROTTLING: ONE opt-out script for the agent and its two ffmpegs (three pids — the start batched, the agent\'s own among them), all three ok in the numbers', { qLines, agent: agentPidS(), un: stA2.stats && stA2.stats.screen.unthrottle });
  if (A.off.ok) await dms.streamStop(A.off.sid);
  A.b.pc.close();
  const backA = await until(() => qosRows().length > q0 + 1, 4000);
  ok(gateOf(backA) && JSON.stringify(qosRows().slice(q0 + 1)) === JSON.stringify([{ mode: 'restore', pids: [agentPidS()] }]), 'stopped ⇒ the agent\'s opt-out is given back (lane stream-sdr-ecoqos: the HDR road\'s too — it used to stay opted out until the agent restarted)', qosRows().slice(q0));
  // B: a browser WITHOUT AV1 — the same hdr offer, answered H.264 ⇒ the mapped road (today's picture), no opt-out
  const n1 = ffRuns().length, q1 = qosRows().length;
  const B = await hdrSession([SM.STREAM_CODEC]);
  const flowsB = await until(() => pictures(B.b.got.rtp).length >= 20, 12000);
  const picsB = pictures(B.b.got.rtp), kh = AUS.findIndex((a) => a.key);
  const sameB = picsB.slice(0, 20).filter((p, i) => { const a = AUS[kh + i]; return p.length === a.nalus.length && p.every((n, k) => Buffer.compare(n, a.nalus[k]) === 0); }).length;
  const stB = B.off.ok ? await dms.streamStats(B.off.sid) : {};
  const runsB = ffRuns().slice(n1), encB = runsB.find((a) => a.includes('pipe:0'));
  const planB = SP.planScreen({ platform: 'win32', ffmpeg: { path: 'x', major: 7, ddagrab: true, encoders: ['h264_nvenc', 'av1_nvenc'] }, displays: [D1] });
  ok(gateOf(B.off.ok) && JSON.stringify(rtpmaps(B.off.offer.sdp)) === '["AV1","H264"]' && gateOf(flowsB) && sameB === 20 && stB.stats.codec === 'H264' && stB.stats.screen.mode === 'mapped' && stB.stats.screen.hdr === null && JSON.stringify(encB) === JSON.stringify(SP.encodeArgv(planB)),
    'a browser WITHOUT AV1 answers the same offer with H.264 ⇒ the agent runs today\'s mapped road (NV12 → NVENC H.264, the plan\'s argv byte for byte) and the H.264 fixture plays byte for byte', { sameB, codec: stB.stats && stB.stats.codec, mode: stB.stats && stB.stats.screen.mode, encB });
  await sleep(600);
  const qB = qosRows().slice(q1), unB = ((await dms.streamStats(B.off.sid)).stats || {}).screen;
  ok(qB.length === 1 && qB[0].mode === 'off' && qB[0].pids.length === 3 && gateOf(qB[0].pids.includes(agentPidS())) && gateOf(unB) && gateOf(unB.unthrottle) && unB.unthrottle.ok === 3 && unB.ecoqos === 'off', 'lane stream-sdr-ecoqos: the SDR (mapped) road this browser got opts the agent and both ffmpegs out too — ONE script, ecoqos off (before: nothing opted out)', { qB, un: unB && unB.unthrottle, ecoqos: unB && unB.ecoqos });
  if (B.off.ok) await dms.streamStop(B.off.sid);
  B.b.pc.close();
  FF.set({ av1: null, p010: null, encoders: ['h264_nvenc', 'libx264'] }); await dms.streamFacts({ force: true });
}
{
  // lane stream-hdr-passthrough (the real leg: 2 of 3 HDR switches waited 10 s): a browser's mDNS host candidate that reaches the agent
  // BEFORE its answer — werift resolves `<uuid>.local` by multicast with a 10 s timeout, flushed INSIDE setRemoteDescription
  const MDNS = { candidate: 'candidate:2984 1 udp 2122260223 3f6a1c2e-0d51-4c7e-9a3b-6d2f1e0c9b8a.local 54400 typ host generation 0', sdpMid: '0', sdpMLineIndex: 0 };
  // THE MECHANISM'S CONSTANT (the mirror rule — a wall-clock bound = the mechanism's own constant × a stated slack): werift's mDNS
  // lookup gives up after MDNS_TIMEOUT_MS (node_modules/werift/lib/ice/src/dns/lookup.js MdnsLookup.lookup — its `setTimeout(…, 10000)`,
  // read below so a werift that changes it fails HERE, not silently); the RED CONTROL measured 10 002 ms of it. The fixed answer must
  // take under a fifth of it (no lookup at all — measured 4 ms), the control at least 0.9 of it (the lookup itself, waited out)
  const MDNS_TIMEOUT_MS = 10000;
  const lookupSrc = fs.readFileSync(path.join(REPO, 'node_modules/werift/lib/ice/src/dns/lookup.js'), 'utf8');
  const lookupMs = Number((/No mDNS response"\)\);\s*\},\s*(\d+)\)/.exec(lookupSrc) || [])[1]);
  ok(lookupMs === MDNS_TIMEOUT_MS, `the pinned constant IS werift's: its MdnsLookup gives up after ${lookupMs} ms`, lookupMs);
  const trickled = (sdp) => sdp.split('\r\n').filter((l) => l !== 'a=end-of-candidates').join('\r\n'); // Chrome's answer: its candidates trickle (werift's stand-in says end-of-candidates — werift then takes no more)
  const b = standIn();
  const off = await dms.streamOffer({ sourceKind: 'screen' }, { onPush: (m) => { if (m.op === 'stream-ice' && m.candidate) b.pc.addIceCandidate(m.candidate).catch(() => { }); } });
  await b.pc.setRemoteDescription(off.offer); await b.pc.setLocalDescription(await b.pc.createAnswer());
  const c = await dms.streamAnswer(off.sid, { candidate: MDNS });
  const t0 = Date.now();
  const a = await dms.streamAnswer(off.sid, { answer: { type: 'answer', sdp: trickled(b.pc.localDescription.sdp) } });
  const answerMs = Date.now() - t0;
  const plays = await until(() => pictures(b.got.rtp).length >= 5, 8000);
  ok(gateOf(off.ok) && gateOf(c.ok) && gateOf(a.ok) && answerMs < MDNS_TIMEOUT_MS / 5 && verdictOf(plays), `a browser's mDNS candidate (<uuid>.local) BEFORE its answer: the agent never hands it to werift — the answer took ${answerMs} ms and the picture plays`, { c, a, answerMs });
  if (off.ok) await dms.streamStop(off.sid);
  b.pc.close();
  // RED CONTROL: werift as the agent uses it (ICE-lite, the offerer), handed the same candidate before the answer
  const lite = new w.RTCPeerConnection({ iceLite: true, iceServers: [], bundlePolicy: 'max-bundle', iceUseIpv6: false, codecs: { video: [new w.RTCRtpCodecParameters({ mimeType: SM.STREAM_CODEC.mimeType, clockRate: SM.STREAM_CODEC.clockRate, rtcpFeedback: [], parameters: SM.STREAM_CODEC.fmtp })] } });
  peers.push(lite);
  lite.addTransceiver(new w.MediaStreamTrack({ kind: 'video' }), { direction: 'sendonly' });
  await lite.setLocalDescription(await lite.createOffer());
  const peer = standIn(); await peer.pc.setRemoteDescription(lite.localDescription); await peer.pc.setLocalDescription(await peer.pc.createAnswer());
  lite.addIceCandidate(MDNS).catch(() => { });
  const t1 = Date.now();
  await lite.setRemoteDescription({ type: 'answer', sdp: trickled(peer.pc.localDescription.sdp) });
  const ctlMs = Date.now() - t1;
  ok(ctlMs >= MDNS_TIMEOUT_MS * 0.9, `RED CONTROL: werift itself, handed that candidate before the answer, waited ${ctlMs} ms in setRemoteDescription (its multicast lookup's 10 s timeout — the page sat at 「连接中」)`, ctlMs);
  lite.close(); peer.pc.close();
}
{
  // lane stream-sdr-ecoqos (B-0485, the owner 2026-10-20 「SDR 路也关」) — THE OPT-OUT'S LIFETIME on the SDR roads, through the real
  // daemon: the agent + each ffmpeg opted out ONCE at the start (one script — the HDR lane's unthrottlePs, byte for byte) and the
  // numbers say ecoqos off; given back at the stop and after an ffmpeg's crash (the agent's pid alone — its ffmpegs ended with the
  // stream); two streams share the agent's (the first opts it out, the last gives it back); no script touches a display setting
  setDisplays([D1, D2]); FF.set({ encoders: ['h264_nvenc', 'libx264'] }); await dms.streamFacts({ force: true });
  const me = agentPidS(), psAt = () => (fs.existsSync(psAll) ? fs.readFileSync(psAll, 'utf8').trim().split('\n').filter(Boolean) : []);
  const ps0 = psAt().length;
  const settle = () => sleep(600); // a stray script would land within it (the keeper batches for 100 ms)
  const rowsFrom = async (q, n) => { await until(() => qosRows().length >= q + n, 6000); await settle(); return qosRows().slice(q); };
  const session = async (sourceId = null) => {
    const b = standIn(), push = [];
    const off = await dms.streamOffer({ sourceKind: 'screen', ...(sourceId ? { sourceId } : {}) }, { onPush: (m) => { push.push(m); if (m.op === 'stream-ice' && m.candidate) b.pc.addIceCandidate(m.candidate).catch(() => { }); } });
    if (off.ok) { await b.pc.setRemoteDescription(off.offer); await b.pc.setLocalDescription(await b.pc.createAnswer()); await dms.streamAnswer(off.sid, { answer: { type: 'answer', sdp: b.pc.localDescription.sdp } }); }
    await until(() => pictures(b.got.rtp).length >= 5, 10000);
    return { off, b, push };
  };
  const screenOf = async (sid) => ((await dms.streamStats(sid)).stats || {}).screen || null;
  const offOnce = (rows, n, agent = true) => rows.length === 1 && rows[0].mode === 'off' && rows[0].pids.length === n && new Set(rows[0].pids).size === n && rows[0].pids.includes(me) === agent;
  const GIVE_BACK = JSON.stringify([{ mode: 'restore', pids: [me] }]);
  // ① the MAPPED road (the HDR primary, H.264): the agent + the capture + the encoder
  let q = qosRows().length;
  const M = await session();
  const offM = await rowsFrom(q, 1);
  await until(async () => (await screenOf(M.off.sid))?.ecoqos === 'off', 4000);
  const stM = await screenOf(M.off.sid);
  ok(gateOf(M.off.ok) && M.off.source.mode === 'mapped' && me > 0 && gateOf(offOnce(offM, 3)) && fs.readFileSync(qosLast + 'off', 'utf8') === SP.unthrottlePs(offM[0].pids) && gateOf(stM) && stM.ecoqos === 'off' && gateOf(stM.unthrottle) && stM.unthrottle.ok === 3,
    'the SDR MAPPED road (an HDR display, H.264): the agent and both ffmpegs opted out ONCE at the start, in one script (the HDR lane\'s unthrottlePs byte for byte), the agent\'s own pid among the three; the numbers say ecoqos off', { offM, me, ecoqos: stM && stM.ecoqos, un: stM && stM.unthrottle });
  q = qosRows().length;
  await dms.streamStop(M.off.sid); M.b.pc.close();
  const backM = await rowsFrom(q, 1);
  ok(JSON.stringify(backM) === GIVE_BACK && fs.readFileSync(qosLast + 'restore', 'utf8') === SP.unthrottlePs([me], { restore: true }), 'stopped ⇒ ONE give-back script, the agent\'s pid alone (its ffmpegs ended with the stream) — the same helper with ControlMask 0: the system manages it again', backM);
  // ② the DIRECT road (the SDR display): the agent + its one ffmpeg
  q = qosRows().length;
  const Dr = await session(D2.id);
  const offD = await rowsFrom(q, 1);
  const stD = await screenOf(Dr.off.sid);
  q = qosRows().length;
  await dms.streamStop(Dr.off.sid); Dr.b.pc.close();
  const backD = await rowsFrom(q, 1);
  ok(gateOf(Dr.off.ok) && Dr.off.source.mode === 'direct' && gateOf(offOnce(offD, 2)) && gateOf(stD) && stD.ecoqos === 'off' && JSON.stringify(backD) === GIVE_BACK, 'the SDR DIRECT road (the SDR display): the agent and its one ffmpeg opted out once at the start (ecoqos off); stopped ⇒ the agent given back', { offD, ecoqos: stD && stD.ecoqos, backD });
  // ③ an ffmpeg CRASHES: the encoder dies ⇒ the session ends encoder_exited — and the agent is given back with no stop asked
  q = qosRows().length;
  const C = await session();
  const offC = await rowsFrom(q, 1);
  q = qosRows().length;
  fs.writeFileSync(dieEnc, '1');
  await until(() => endedOf(C.push), 6000);
  fs.rmSync(dieEnc, { force: true });
  const backC = await rowsFrom(q, 1);
  ok(gateOf(offOnce(offC, 3)) && endedOf(C.push) === 'encoder_exited' && JSON.stringify(backC) === GIVE_BACK, 'an ffmpeg CRASH (the encoder dies ⇒ encoder_exited, nobody asked a stop): the agent is given back in the end\'s finally — never left opted out', { offC, ended: endedOf(C.push), backC });
  C.b.pc.close();
  // ④ TWO streams at once share the agent's: the first opts it out, the second only its own ffmpeg; the first stopped gives nothing
  // back (the second still runs at full speed), the last one does
  q = qosRows().length;
  const X = await session();
  const offX = await rowsFrom(q, 1);
  q = qosRows().length;
  const Y = await session(D2.id);
  const offY = await rowsFrom(q, 1);
  const stY = await screenOf(Y.off.sid);
  q = qosRows().length;
  await dms.streamStop(X.off.sid); X.b.pc.close();
  await settle();
  const afterFirst = qosRows().slice(q), stY2 = await screenOf(Y.off.sid);
  await dms.streamStop(Y.off.sid); Y.b.pc.close();
  const afterLast = await rowsFrom(q, 1);
  ok(gateOf(offOnce(offX, 3)) && gateOf(offOnce(offY, 1, false)) && gateOf(stY) && stY.ecoqos === 'off' && afterFirst.length === 0 && gateOf(stY2) && stY2.ecoqos === 'off' && JSON.stringify(afterLast) === GIVE_BACK,
    'TWO streams at once: the agent opted out ONCE (the second start asks only its own ffmpeg); the first stopped gives nothing back (the other still says ecoqos off); the last one stopped gives the agent back', { offX, offY, afterFirst, afterLast, ecoqos: [stY && stY.ecoqos, stY2 && stY2.ecoqos] });
  // ⑤ display settings are never touched: every script the agent ran in these streams is the facts read or the opt-out
  const kinds = psAt().slice(ps0);
  ok(kinds.length > 0 && gateOf(kinds.every((k) => k === 'facts' || k === 'qos')) && !kinds.some((k) => /display/.test(k)) && !DISPLAY_SET.test(SP.unthrottlePs([1])) && !DISPLAY_SET.test(SP.unthrottlePs([1], { restore: true })) && !DISPLAY_SET.test(SP.STREAM_FACTS_PS),
    'NEVER A DISPLAY SETTING: every PowerShell the agent ran around these streams was the facts read or the opt-out / give-back — none calls ChangeDisplaySettings / SetDisplayConfig / DisplayConfigSetDeviceInfo / SetDeviceGammaRamp', { kinds: [...new Set(kinds)], n: kinds.length });
}
dms.stop(); endDaemonsOf(rootOf(homeScr));

console.log('§9 THE RATE on the screen road (lane stream-mac-rate): only a HELD shortfall restarts the encoder, never under the display\'s floor (in-process, the fake ffmpeg)');
{
  const SS = require(path.join(REPO, 'src/agentd/stream-screen.js'));
  FF.set({ encoders: ['h264_nvenc', 'libx264'] });
  const { spawn: sp, execFile: ef } = require('child_process');
  let clock = 1e9;
  const n0 = ffRuns().length;
  const scr = SS.createScreen({ platform: 'win32', spawn: sp, execFile: ef, env: { PATH: binS }, lookupEnv: { PATH: binS }, fs, makeWorker: null, now: () => clock });
  const src = await scr.source({}, { maxKbps: 8000 });
  const aus = [];
  src.start((au) => aus.push(au), () => { });
  await until(() => aus.length >= 5, 8000);
  const encs = () => ffRuns().slice(n0).filter((a) => a.includes('pipe:0')), rateOf = (a) => a[a.indexOf('-b:v') + 1];
  const est = (k) => { for (let i = 0; i < 5; i++) src.setTargetKbps(k); }; // 5 = the rule's minSamples
  const more = async (n = 3) => { const k = aus.length; await until(() => aus.length >= k + n, 8000); }; // pictures sent by the injected clock's new time
  est(1); // within 2 s of the start
  const early = { n: encs().length, why: src.stats().rate.why };
  clock += 2100; await more(); est(99999);
  const echo = { n: encs().length, why: src.stats().rate.why };
  clock += 2100; await more(); est(1);
  const held = { n: encs().length, why: src.stats().rate.why };
  clock += 2100; await more(); est(1);
  const k = aus.length;
  await until(() => aus.length >= k + 5, 8000);
  const st1 = src.stats(), runs1 = encs(), afterKey = aus.slice(k).findIndex((a) => a.key);
  ok(early.n === 1 && early.why === 'wait' && echo.n === 1 && echo.why === 'echo' && held.n === 1 && held.why === 'hold', 'within 2 s of the start the estimate waits; an echo (above what was sent) restarts nothing; a shortfall starts a hold — no restart yet', { early, echo, held });
  ok(runs1.length === 2 && rateOf(runs1[1]) === '2500k' && st1.kbps === 2500 && st1.floor === 2500 && st1.restarts === 1 && st1.mapper === 'inline' && afterKey === 0, 'held 2 s ⇒ ONE restart of the encoder alone, at the display\'s FLOOR (1280×720 @ 30 ⇒ 2500k — never the estimate\'s 1), its first picture a key frame', { encs: runs1.length, rate: rateOf(runs1[1] || []), st1: { kbps: st1.kbps, floor: st1.floor, restarts: st1.restarts, rate: st1.rate }, afterKey });
  clock += 6000; await more(); est(1);
  ok(encs().length === 2 && src.stats().kbps === 2500, 'more shortfall: nothing under the floor', { encs: encs().length });
  clock += 21000; await more(); est(99999);
  await until(() => encs().length >= 3, 5000); // the restarted encoder logs its argv as it starts
  const runs2 = encs();
  ok(runs2.length === 3 && rateOf(runs2[2]) === '3100k' && src.stats().kbps === 3100 && src.stats().rate.why === 'recover', 'a quiet 20 s (no shortfall) ⇒ +25 % toward the cap: the encoder restarts at 3100k', { encs: runs2.length, rate: rateOf(runs2[2] || []), st: src.stats().rate });
  src.stop();
  await sleep(200);
}

console.log('§9b THE OPT-OUT\'S LIFETIME in-process (lane stream-sdr-ecoqos): never on another platform; MUTANTS that forget the give-back are RED');
{
  const SS = require(path.join(REPO, 'src/agentd/stream-screen.js'));
  const { spawn: sp, execFile: ef } = require('child_process');
  setDisplays([D1, D2]); FF.set({ encoders: ['h264_nvenc', 'libx264'] });
  // every child a screen runs, read back: an opt-out script as { mode: 'off' | 'restore', pids }, anything else as { mode: 'other', file }
  const recorder = () => {
    const seen = [];
    const exec = (file, args, opts, cb) => {
      const sc = /powershell/i.test(file) ? Buffer.from(String(args[args.length - 1] || ''), 'base64').toString('utf16le') : '';
      seen.push(/VsQos/.test(sc) ? { mode: /ControlMask = 0,/.test(sc) ? 'restore' : 'off', pids: ((/foreach \(\$id in @\(([\d,]+)\)\)/.exec(sc) || [])[1] || '').split(',').map(Number) } : { mode: 'other', file: path.basename(file) });
      return ef(file, args, opts, cb);
    };
    return { seen, exec };
  };
  // NOT WINDOWS: the screen refuses before it runs anything — no PowerShell, so never an opt-out (a Mac's numbers say n/a: test-stream-mac)
  const lin = recorder();
  const rl = await SS.createScreen({ platform: 'linux', spawn: sp, execFile: lin.exec, env: { PATH: binS }, lookupEnv: { PATH: binS }, fs, makeWorker: null }).source({}, { maxKbps: 8000 });
  ok(rl.ok === false && rl.code === 'not_windows' && lin.seen.length === 0, 'NOT WINDOWS: the screen refuses (not_windows) and runs nothing — no PowerShell, never an opt-out', { rl, seen: lin.seen });
  /** A module's lifetime: a mapped stream started then STOPPED, then one whose encoder CRASHES → { stop, crash } each { off, eco, ended, after, back } */
  async function lifetime(mod) {
    const r = recorder();
    const scr = mod.createScreen({ platform: 'win32', spawn: sp, execFile: r.exec, env: { PATH: binS }, lookupEnv: { PATH: binS }, fs, makeWorker: null });
    const qosOf = () => r.seen.filter((x) => x.mode !== 'other');
    const one = async (crash) => {
      const src = await scr.source({}, { maxKbps: 8000 });
      if (!src.ok) return { src };
      const aus = []; let ended = null;
      const n = qosOf().length;
      src.start((au) => aus.push(au), (code) => { ended = code; });
      await until(() => aus.length >= 3 && qosOf().length > n, 8000);
      const eco = (await until(() => src.stats().ecoqos === 'off', 3000)) ? 'off' : src.stats().ecoqos;
      const off = qosOf().slice(n);
      if (crash) { fs.writeFileSync(dieEnc, '1'); await until(() => ended, 6000); fs.rmSync(dieEnc, { force: true }); } else src.stop();
      await until(() => qosOf().length > n + 1, 3000); await sleep(400);
      const after = qosOf().slice(n + 1);
      return { off, eco, ended, after, back: after.length === 1 && after[0].mode === 'restore' && JSON.stringify(after[0].pids) === JSON.stringify([process.pid]) };
    };
    const stop = await one(false), crash = await one(true);
    return { stop, crash };
  }
  const offOk = (x) => x.off && x.off.length === 1 && x.off[0].mode === 'off' && x.off[0].pids.length === 3 && x.off[0].pids.includes(process.pid) && x.eco === 'off';
  const real = await lifetime(SS);
  ok(gateOf(offOk(real.stop)) && gateOf(real.stop.back) && gateOf(offOk(real.crash)) && real.crash.ended === 'encoder_exited' && verdictOf(real.crash.back), 'THE MODULE: one opt-out at each start (this process + both ffmpegs, ecoqos off); given back at the stop AND after the encoder crashed (encoder_exited, no stop asked)', real);
  // MUTANTS: a copy of the module with one line changed, required from the scratch dir. EVERY relative require of the copy is
  // resolved by ONE rule against the module's own folder (src/agentd), never a list of names, so the next sibling the module
  // requires cannot break the copy (主开发 r593: B-3d06's `../agent-env.js` was not on the old list of four ⇒ the copy could not
  // load, the suite crashed, and §9b's mutant rows and everything from §10 on never ran on the candidate). A copy that still
  // cannot load is a NAMED red row of its mutant, never a crash that hides the rows behind it.
  const ssText = fs.readFileSync(path.join(REPO, 'src/agentd/stream-screen.js'), 'utf8');
  const SS_DIR = path.join(REPO, 'src/agentd');
  const relReqs = (t) => [...t.matchAll(/require\((['"])(\.\.?\/[^'"]+)\1\)/g)].map((m) => m[2]);
  const pointAtTree = (t) => t.replace(/require\((['"])(\.\.?\/[^'"]+)\1\)/g, (m, q, rel) => `require(${JSON.stringify(path.resolve(SS_DIR, rel))})`);
  // the release's chain (four names), kept only as the RED control below
  const byNames = (t) => t.replace("require('../stream-plan.js')", 'require("/t/stream-plan.js")').replace("require('../stream-av1.js')", 'require("/t/stream-av1.js")')
    .replace("require('../ffmpeg-install.js')", 'require("/t/ffmpeg-install.js")').replace("require('./stream-mac.js')", 'require("/t/stream-mac.js")');
  const relsHere = relReqs(ssText);
  const plantedSib = ssText.replace("const path = require('path');\n", "const path = require('path');\nconst SIB = require('./watch-guard.js');\n");
  ok(relsHere.length >= 5 && relReqs(pointAtTree(ssText)).length === 0 && gateOf(relsHere.every((r) => fs.existsSync(path.resolve(SS_DIR, r))))
    && plantedSib !== ssText && relReqs(pointAtTree(plantedSib)).length === 0 && verdictOf(relReqs(byNames(plantedSib)).includes('./watch-guard.js')),
    `the mutant copy's requires: all ${relsHere.length} relative ones resolved against src/agentd by ONE rule (each a file of the tree), none left; RED control: a NEW sibling require planted in the text is resolved by the rule, while the release's name list leaves it (${JSON.stringify(relReqs(byNames(plantedSib)))})`, { relsHere });
  // a mutant that is not made is a NAMED red row of its own leg (why() below), never a crash: (B-0d3e) a moved or doubled anchor
  // THROWS with the anchor it wanted and the file (as does a copy that cannot be written), and a copy that cannot load says so
  const notMade = {};
  const mutant = (name, from, to) => {
    const f = path.join(copyDir, `mut-${name}`, 'stream-screen.js');
    try {
      const n = ssText.split(from).length - 1;
      if (n !== 1) throw new Error(`its anchor moved: ${JSON.stringify(from).slice(0, 100)} found ${n} times in src/agentd/stream-screen.js, one meant — no mutant made`);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, pointAtTree(anchored(ssText, from, to, `test-stream-op ${name}`)));   // the door that fails by name (its count above says which)
    } catch (e) { notMade[name] = String((e && e.message) || e).split('\n')[0]; return null; }
    try { return require(f); } catch (e) { notMade[name] = `THE COPY DID NOT LOAD: ${String((e && e.message) || e).split('\n')[0]}`; return null; }
  };
  const why = (name, m) => (m ? '' : ` — ${notMade[name]}`);
  const m1 = mutant('no-give-back', '    qosScript([process.pid], true);\n', '\n');
  const r1 = m1 && await lifetime(m1);
  ok(gateOf(r1) && gateOf(offOk(r1.stop)) && !r1.stop.back && !r1.crash.back, 'MUTANT — the keeper forgets the give-back: this process stays opted out after the stop and after the crash ⇒ both lifetime rows are RED' + why('no-give-back', m1), r1 && { stop: r1.stop.after, crash: r1.crash.after });
  const m2 = mutant('crash-keeps-it', '      stopped = true;\n      close(false);\n', '      stopped = true;\n      for (const c of procs) end(c); teardownMapper();\n');
  const r2 = m2 && await lifetime(m2);
  ok(gateOf(r2) && gateOf(r2.stop.back) && r2.crash.ended === 'encoder_exited' && !r2.crash.back, 'MUTANT — an ending by name skips the give-back (only a stop gives it back): the crash row is RED — an encoder crash would leave the agent opted out for ever' + why('crash-keeps-it', m2), r2 && { stop: r2.stop.after, crash: r2.crash.after });
}

console.log('§10 THE UDP LEG: the daemon\'s own datagrams to the hub relay — the picture past a slow device link');
{
  const http = await import('node:http'); const net = await import('node:net'); const crypto = await import('node:crypto'); const dgram = await import('node:dgram');
  const { spawn } = await import('node:child_process');
  const { WebSocketServer } = require(path.join(REPO, 'node_modules/ws'));
  const homeLeg = scratchHome('sop-leg', fs, ['.vibespace']); homes.push(homeLeg);
  const rootL = rootOf(homeLeg);
  // the padded fixture: THE fixture's first 200 access units, each grown to 8 Mbps / 30 fps by one filler NAL (type 12 — a decoder skips it)
  const PER = Math.round((8000 * 1000) / 8 / 30), SC = Buffer.from([0, 0, 0, 1]), parts = [];
  for (const au of AUS.slice(0, 200)) {
    const have = au.nalus.reduce((a, n) => a + n.length + 4, 0);
    parts.push(Buffer.from([0, 0, 0, 1, 0x09, 0xf0])); for (const n of au.nalus) parts.push(SC, n);
    const f = Buffer.alloc(Math.max(2, PER - have - 10), 0xff); f[0] = 0x0c; f[f.length - 1] = 0x80; parts.push(SC, f);
  }
  const padded = path.join(homeLeg, 'padded-8mbps.h264'); fs.writeFileSync(padded, Buffer.concat(parts));
  // the daemon DIALS this hub (the server.js Transport B adapter) through a link stand-in carrying CAP kbps daemon → hub
  // (a token bucket; TCP backpressure past 128 KB queued — the link a real network gives the device link)
  const CAP = 2000;
  const version = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8')).version;
  const inst = path.join(rootL, version); fs.mkdirSync(inst, { recursive: true });
  fs.writeFileSync(path.join(inst, 'agentd.js'), bundleText.replace(HELLO, '$1platform: "win32",'));
  fs.symlinkSync(inst, path.join(rootL, 'current'));
  const stateL = path.join(rootL, 'state'); fs.mkdirSync(stateL, { recursive: true, mode: 0o700 });
  const HT = 'vsht_leg' + crypto.randomBytes(6).toString('hex'), DT = 'vsdt_' + crypto.randomBytes(8).toString('hex');
  fs.writeFileSync(path.join(stateL, 'token'), HT, { mode: 0o600 });
  const wss = new WebSocketServer({ noServer: true }); let linkStream = null;
  const hubHttp = http.createServer((q, r) => { r.writeHead(404); r.end(); });
  hubHttp.on('upgrade', (req, socket, head) => { if (req.headers['x-vibespace-dial-token'] !== DT) { socket.destroy(); return; } wss.handleUpgrade(req, socket, head, (ws) => {
    const Lst = { data: [], close: [], error: [] };
    ws.on('message', (d) => Lst.data.forEach((f) => f(Buffer.isBuffer(d) ? d : Buffer.from(d)))); ws.on('close', () => Lst.close.forEach((f) => f())); ws.on('error', () => Lst.error.forEach((f) => f()));
    linkStream = { write: (d) => { try { ws.send(d); return true; } catch { return false; } }, on: (ev, fn) => { Lst[ev]?.push(fn); }, destroy: () => { try { ws.close(); } catch { } } };
  }); });
  await new Promise((r) => hubHttp.listen(0, '127.0.0.1', r));
  const wsPort = hubHttp.address().port;
  // B-2c87 (主开发 r9541): THE MEASURE's LINK — the same stand-in, a delay PLACED on each chunk instead of the cap: LINK_RTT > 0 holds
  // every chunk RTT/2 each way, IN ORDER (each its due time; a timer at it, the 2 ms tick behind), and lifts the cap and its pause.
  // 0 = the token bucket alone — every run before and after the measure. Order holds across a switch: no chunk passes one still held
  let LINK_RTT = 0;
  const capped = net.createServer((c) => {
    const u = net.connect(wsPort, '127.0.0.1'); c.setNoDelay(true); u.setNoDelay(true);
    const q = []; let qb = 0, tokens = 0, last = Date.now();
    const back = []; // hub → daemon chunks still held (LINK_RTT > 0), in order
    const pump = () => {
      const t1 = Date.now(); tokens = LINK_RTT ? Infinity : Math.min(tokens + ((t1 - last) * CAP) / 8, 16384); last = t1;
      while (q.length && tokens > 0 && q[0].due <= t1) { const e = q[0]; let d = e.d; if (d.length > tokens) { const n = Math.max(1, Math.floor(tokens)); e.d = d.subarray(n); d = d.subarray(0, n); } else q.shift(); tokens -= d.length; qb -= d.length; u.write(d); }
      while (back.length && back[0].due <= t1) c.write(back.shift().d);
      if (qb < 32768 && c.isPaused()) c.resume();
    };
    const t = setInterval(pump, 2);
    c.on('data', (d) => { q.push({ d, due: Date.now() + LINK_RTT / 2 }); qb += d.length; if (LINK_RTT) setTimeout(pump, LINK_RTT / 2); else if (qb > 131072) c.pause(); });
    u.on('data', (d) => { if (!LINK_RTT && !back.length) { c.write(d); return; } back.push({ d, due: Date.now() + LINK_RTT / 2 }); setTimeout(pump, LINK_RTT / 2); });
    c.on('close', () => { clearInterval(t); u.destroy(); }); u.on('close', () => c.destroy()); c.on('error', () => { }); u.on('error', () => { });
  });
  await new Promise((r) => capped.listen(0, '127.0.0.1', r));
  const daemonL = spawn(process.execPath, [path.join(rootL, 'current', 'agentd.js'), '--dial', `ws://127.0.0.1:${capped.address().port}/api/agentd-dial?device=leg`, '--dial-token', DT], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: homeLeg, VIBESPACE_AGENTD_ROOT: rootL } });
  daemonL.unref();
  await until(() => linkStream, 10000);
  const dmL = new DeviceManager({ dataDir: path.join(homeLeg, 'hub-data'), bundlePath: BUNDLE, version, nodeModules: path.join(REPO, 'node_modules'), log: () => { }, transport: { kind: 'stream', hostToken: HT, getStream: () => linkStream } });
  devices.push(dmL);
  const cl = await dmL.connect();
  ok(cl.info.platform === 'win32' && verdictOf(cl.info.capabilities.includes('stream-offer')), `a real daemon DIALED this hub through a ${CAP} kbps link stand-in (Windows-shaped hello)`);
  const hostsL = { get: (h) => ({ id: h, name: 'WIN' }), isLocal: () => false, deviceBounded: async () => dmL, connectedDevice: () => dmL };
  const accessOf = (src) => ACC.create({ hosts: hostsL, install: false, env: () => ({ VIBESPACE_STREAM_FAKE_SOURCE: src }), log: { log() { }, warn() { } } });
  /** One relayed session: relay-only hub, a stand-in browser; the pictures, RTP gaps and the picture's lag over `secs`. */
  async function relayedRun(opts, { src = padded, secs = 10, mid = null } = {}) {
    const wr = DW.create({ access: accessOf(src), direct: false, ips: () => ['127.0.0.1'], log: { log() { }, warn() { } }, ...opts });
    const t0 = Date.now();
    const s = await wr.start('win-l', { maxKbps: 20000 });
    const b = standIn();
    const seqs = [], marks = [];
    b.pc.onTrack.subscribe((tr) => tr.onReceiveRtp.subscribe((r) => { const at = Date.now(); seqs.push([at, r.header.sequenceNumber, r.payload ? r.payload.length : 0, r.header.marker ? 1 : 0]); if (r.header.marker) marks.push([at, r.header.timestamp]); }));
    b.pc.onIceCandidate.subscribe((c) => { if (c) wr.candidate(s.key, c.toJSON()).catch(() => { }); });
    await b.pc.setRemoteDescription(s.offer); await b.pc.setLocalDescription(await b.pc.createAnswer());
    const tAns = Date.now();
    await wr.answer(s.key, b.pc.localDescription.sdp);
    await until(() => marks.length >= 10, 15000);
    const firstMs = marks.length ? marks[0][0] - tAns : null;
    if (!secs) return { wr, s, b, t0, seqs, marks, firstMs };
    await sleep(1500);
    const a = Date.now();
    if (mid) setTimeout(() => mid(wr, s).catch(() => { }), (secs * 1000) / 2);
    await sleep(secs * 1000);
    const z = Date.now();
    const win = seqs.filter(([at]) => at >= a && at <= z), mw = marks.filter(([at]) => at >= a && at <= z);
    let gaps = 0; for (let i = 1; i < win.length; i++) { const d = (win[i][1] - win[i - 1][1] + 65536) % 65536; if (d !== 1) gaps += d - 1; }
    // B-2c87: what the stand-in GOT — its kbps (RTP payload bytes) and the frames whose every packet since the last marker arrived
    const bytes = win.reduce((n, x) => n + x[2], 0); let whole = 0, broken = true;
    for (let i = 0; i < win.length; i++) { if (i && (win[i][1] - win[i - 1][1] + 65536) % 65536 !== 1) broken = true; if (win[i][3]) { if (!broken) whole++; broken = false; } }
    const lag = mw.length > 1 ? Math.round((mw[mw.length - 1][0] - mw[0][0]) - ((mw[mw.length - 1][1] - mw[0][1] + 4294967296) % 4294967296) / 90) : null;
    const relay = (await wr.poll(s.key, 0, -1, 0)).relay;
    const agent = (await dmL.streamStats(s.sid)).stats;
    await wr.stop(s.key); wr.shutdown(); b.pc.close();
    return { fps: Math.round((mw.length * 10000) / (z - a)) / 10, gaps, lag, relay, agent, firstMs, kbps: Math.round((bytes * 8) / (z - a)), whole: Math.round((whole * 10000) / (z - a)) / 10 };
  }
  // RUN A: THE UDP LEG, past the 2 Mbps link — a forged PING and a stray DATA land mid-run
  let addrBefore = null;
  const A = await relayedRun({}, { mid: async (wr, s) => {
    const r0 = (await wr.poll(s.key, 0, -1, 0)).relay; addrBefore = r0.leg.addr;
    const x = dgram.createSocket('udp4'); await new Promise((r) => x.bind(0, '127.0.0.1', r));
    const fmac = (bb) => crypto.createHmac('sha256', crypto.randomBytes(32)).update(bb).digest().subarray(0, 16);
    x.send(Buffer.from(SM.legControl(SM.LEG.PING, { flags: SM.LEG.UP, counter: 99999, nonce: crypto.randomBytes(8), mac: fmac })), r0.port, '127.0.0.1');
    x.send(Buffer.from(SM.legData('127.0.0.1', 9, new Uint8Array([1, 2, 3]))), r0.port, '127.0.0.1');
    await sleep(100); x.close();
  } });
  ok(A.fps >= 29 && A.gaps === 0 && A.lag !== null && A.lag < 300, `THE UDP LEG: 30 fps of the 8 Mbps fixture for 10 s past a ${CAP} kbps device link — ${A.fps} fps, ${A.gaps} RTP gaps, the picture's lag moved ${A.lag} ms`, { fps: A.fps, gaps: A.gaps, lag: A.lag });
  ok(A.relay.via === 'udp' && A.relay.leg.down >= 0.99 * A.relay.down && A.agent.relay.via === 'udp' && A.agent.relay.leg.state === 'up', `the record: the hub forwards via the daemon's udp leg (${A.relay.leg.down} of ${A.relay.down} datagrams to the browser came over it), the daemon says via udp, its leg up`, { relay: A.relay, agentRelay: A.agent.relay });
  ok(A.relay.leg.forged >= 1 && A.relay.leg.stray >= 1 && gateOf(addrBefore) && A.relay.leg.addr === addrBefore && A.gaps === 0, 'a forged PING (another key) and a stray DATA mid-run: dropped and counted; the leg\'s address unchanged, not one RTP gap', A.relay.leg);
  ok(A.agent.relay.leg.pings >= 5 && A.agent.relay.leg.pongs >= A.agent.relay.leg.pings - 1, `the keepalive: the daemon PINGed ${A.agent.relay.leg.pings}× in the session (every 2 s while it carries the picture), ${A.agent.relay.leg.pongs} answered`, A.agent.relay.leg);
  // RUN B: RED CONTROL — the device-link path alone through the same link
  const Bc = await relayedRun({ udpLeg: false });
  ok(Bc.fps < 10 && Bc.relay.via === 'link' && Bc.relay.leg === null && A.fps / Math.max(0.1, Bc.fps) >= 3, `RED CONTROL: the device-link path alone through the same ${CAP} kbps link — ${Bc.fps} fps (lag +${Bc.lag} ms in 10 s); the leg carries ${(A.fps / Math.max(0.1, Bc.fps)).toFixed(1)}× the pictures`, { fps: Bc.fps, lag: Bc.lag, via: Bc.relay.via });
  // B-2c87 (主开发 r9541): THE MEASURE — the device link alone (udpLeg: false), the 8 Mbps fixture, the cap lifted and a delay PLACED on
  // each chunk: 1 ms (Node's timers: each way ≥ 1 ms), 30 ms, and the 400 ms CONTROL — the window's ceiling (256 KiB a round trip ≈
  // 5.2 Mbps under the 8 the source sends), run 20 s so the excess outgrows the loopback's buffers and the machine's gate drops
  const WIN_KBPS = (rtt) => Math.round((262144 * 8) / rtt); // the mux window (src/agentd/mux.js INITIAL_WINDOW) a round trip, in kbps
  const MEASURE = {};
  for (const [rtt, secs] of [[1, 10], [30, 10], [400, 20]]) { LINK_RTT = rtt; MEASURE[rtt] = await relayedRun({ udpLeg: false }, { secs }); }
  LINK_RTT = 0; await sleep(1000); // the chunks still held land (in order) before the cap's runs go on
  const counted = (m) => { const d = SM.relayDropsOf(m.agent && m.agent.relay, m.relay); return { machine: d && d.toViewer ? d.toViewer.n : 0, full: d && d.toViewer ? d.toViewer.full : 0, fromViewer: d && d.fromViewer ? d.fromViewer.n : 0, hub: d && d.hub ? d.hub.stalled : 0, rows: !!(m.agent && m.agent.relay && m.agent.relay.drops) && typeof m.relay.stalled === 'number' }; };
  for (const rtt of [1, 30, 400]) {
    const m = MEASURE[rtt], d = counted(m), ag = m.agent || {};
    console.log(`  MEASURE · placed RTT ${rtt} ms (the window allows ${WIN_KBPS(rtt)} kbps) · the device link alone · the 8 Mbps fixture: the stand-in got ${m.fps} fps (${m.whole} whole) at ${m.kbps} kbps, ${m.gaps} RTP gaps, its lag ${m.lag > 0 ? '+' : ''}${m.lag} ms · the agent sent ${ag.fps} fps at ${ag.kbps} kbps · the hub relay up ${m.relay.up} down ${m.relay.down} dropped ${m.relay.dropped} (stalled ${m.relay.stalled}, ${m.relay.stalls} stalls) · the machine dropped ${d.machine} of its packets to the viewer (full ${d.full}) and ${d.fromViewer} of the viewer\'s`);
  }
  for (const rtt of [1, 30]) {
    const m = MEASURE[rtt], d = counted(m);
    ok(m.relay.via === 'link' && m.relay.leg === null && Number.isFinite(m.fps) && Number.isFinite(m.kbps) && gateOf(d.rows) && m.gaps <= d.machine, `THE MEASURE at a placed RTT of ${rtt} ms: read whole (the stand-in's and the agent's numbers, the hub relay's, the machine's drops) and every RTP gap the stand-in saw (${m.gaps}) is a datagram the road counted (${d.machine})`, { fps: m.fps, whole: m.whole, kbps: m.kbps, gaps: m.gaps, lag: m.lag, agent: m.agent && { fps: m.agent.fps, kbps: m.agent.kbps, relay: m.agent.relay }, relay: m.relay });
  }
  const M4 = MEASURE[400], d4 = counted(M4);
  // 主开发 r14367 (3) (the 2.369.451 release run's first try, green on its retry): THE CONTROL judged «RTP gaps > 0» — the stand-in's gaps
  // are counted in its 20 s WINDOW, the machine's drops over the whole SESSION («a loose bound», this file's head), and on that run the
  // 6021 drops all fell outside the window (the lag grew +4641 ms through it: the backlog still filling). The rate held its bound. THE
  // CONTROL now judges the facts the window states: the agent SENT more than the window allows (the runner's own measure — so the
  // ceiling, not a slow source, is what the stand-in got), the stand-in got no more than the ceiling, and the machine COUNTED its drops
  // at its full backlog (the release agent has no drops row: the red stands); every gap seen is a counted datagram; a gap count of 0 is
  // said, never judged
  const sent4 = Number(M4.agent && M4.agent.kbps);
  ok(M4.relay.via === 'link' && gateOf(d4.rows) && gateOf(sent4 > WIN_KBPS(400)) && M4.kbps < 0.8 * 8000 && M4.kbps <= WIN_KBPS(400) * 1.1 && d4.full > 0 && M4.gaps <= d4.machine, `THE CONTROL at a placed RTT of 400 ms: the window's ceiling holds — the agent sent ${sent4} kbps, over what the window allows (${WIN_KBPS(400)}); the stand-in got ${M4.kbps} kbps of the 8000 the source sends; the machine counted its drops at its full backlog (${d4.full} of ${d4.machine}); the stand-in's ${M4.gaps} RTP gaps in its window are every one a counted datagram (the gaps in the window, the drops over the session)`, { kbps: M4.kbps, sent: sent4, fps: M4.fps, whole: M4.whole, gaps: M4.gaps, lag: M4.lag, counted: d4, agent: M4.agent && M4.agent.relay, relay: M4.relay });
  // RUN C: a hub that never answers the leg ⇒ the device link from the first picture; answered ⇒ UP; silenced mid-run ⇒ the link again
  let mute = true;
  const C = await relayedRun({ legMute: () => mute }, { src: FIXTURE, secs: 0 });
  await sleep(2600);
  const stC = (await dmL.streamStats(C.s.sid)).stats;
  const pC = (await C.wr.poll(C.s.key, 0, -1, 0)).relay;
  ok(C.firstMs !== null && C.firstMs < 1500 && stC.relay.leg.state === 'down' && stC.relay.leg.why === 'no_echo' && stC.relay.leg.since - C.t0 <= 2600 && stC.relay.via === 'link' && pC.via === 'link' && pC.leg.addr === null && pC.leg.pings === 0, `a hub that never answers the leg: the first picture ${C.firstMs} ms after the answer (the device link carried it from the start); the leg DOWN (no_echo) ${stC.relay.leg.since - C.t0} ms after the offer`, { leg: stC.relay.leg, hub: pC });
  mute = false;
  const back = await until(async () => (await C.wr.poll(C.s.key, 0, -1, 0)).relay.via === 'udp', 7000);
  const nBack = C.marks.length; await sleep(1000);
  const stUp = (await dmL.streamStats(C.s.sid)).stats;
  ok(gateOf(back) && stUp.relay.leg.state === 'up' && C.marks.length - nBack >= 25, `answered again: the next re-ask (≤ 5 s) brings the leg UP and it carries the picture (${C.marks.length - nBack} pictures in the next second)`, stUp.relay.leg);
  mute = true;
  const tMute = Date.now();
  const fell = await until(async () => (await dmL.streamStats(C.s.sid)).stats.relay.via === 'link', 11000);
  const fellMs = Date.now() - tMute, tFell = Date.now();
  const hubFell = await until(async () => (await C.wr.poll(C.s.key, 0, -1, 0)).relay.via === 'link', 9000);
  const hubMs = Date.now() - tFell;
  const nFell = C.marks.length; await sleep(1500);
  ok(gateOf(fell) && fellMs <= 9000 && gateOf(hubFell) && hubMs <= SM.STREAM_LIMITS.legDeadMs + 1500 && C.marks.length - nFell >= 40, `silenced mid-run: three PINGs in a row unanswered — the daemon takes the device link ${fellMs} ms after (≤ 2 s + 3 × 2 s), the hub ${hubMs} ms later (its 6 s silence bound), and the pictures keep coming (${C.marks.length - nFell} in 1.5 s)`);
  await C.wr.stop(C.s.key); C.wr.shutdown(); C.b.pc.close();

  console.log('§11 THE LEG THAT CARRIES NOTHING, end to end (lane stream-udp-leg-fallback): the leg through a middlebox that drops by rule');
  // THE .358 ELECTION (copied — src/stream-model.js legElect at 2.369.358): taken at a PING flagged UP, left only when silent
  const BASE_ELECT = (el, ev) => {
    const via = el && el.via === 'udp' ? 'udp' : 'link', aliveAt = Number(el && el.aliveAt) || 0, dataAt = Number(el && el.dataAt) || 0, at = ev.at;
    if (ev.type === 'up' || ev.type === 'data') return { via: 'udp', aliveAt: at, dataAt: ev.type === 'data' ? at : dataAt, changed: via !== 'udp', why: via !== 'udp' ? 'leg up' : null };
    if (ev.type === 'judge' && via === 'udp' && at - aliveAt >= (dataAt && aliveAt - dataAt < SM.STREAM_LIMITS.legKeepaliveMs ? SM.STREAM_LIMITS.legDeadMs : SM.STREAM_LIMITS.legStaleMs)) return { via: 'link', aliveAt, dataAt, changed: true, why: 'the leg was silent' };
    return { via, aliveAt, dataAt, changed: false, why: null };
  };
  const controlOnly = (b) => b.length <= SM.LEG.headBytes + SM.LEG.macBytes, dataDead = (b) => b[4] !== SM.LEG.DATA;
  /** One relayed session whose leg rides the middlebox; → the first picture's ms after the answer, the hub's lines, its record. */
  async function legRun(pass, opts = {}, { waitMs = 15000, holdMs = 0, till = null } = {}) {
    const mbA = dgram.createSocket('udp4'), mbB = dgram.createSocket('udp4');
    await Promise.all([new Promise((r) => mbA.bind(0, '127.0.0.1', r)), new Promise((r) => mbB.bind(0, '127.0.0.1', r))]);
    let target = 0, daemonAt = null, maxData = 0; const lines = [];
    mbA.on('message', (b, from) => { daemonAt = from; if (b[4] === SM.LEG.DATA) maxData = Math.max(maxData, b.length); if (target && pass(b)) mbB.send(b, target, '127.0.0.1'); }); // r2: the largest DATA the real daemon put on the leg
    mbB.on('message', (b) => { if (daemonAt && pass(b)) mbA.send(b, daemonAt.port, daemonAt.address); });
    const wr = DW.create({ access: accessOf(FIXTURE), direct: false, ips: () => ['127.0.0.1'], log: { log: (m) => { if (/ relay via | udp leg dead /.test(m)) lines.push([Date.now(), m.replace(/^\[stream\] \S+ session (?:\(being offered\)|\S+) /, '')]); }, warn() { } },
      legSpec: (spec) => { target = spec.port; return { ...spec, port: mbA.address().port, hosts: ['127.0.0.1'] }; }, ...opts });
    const s = await wr.start('win-l', { maxKbps: 1500 });
    const b = standIn(); const marks = [];
    b.pc.onTrack.subscribe((tr) => tr.onReceiveRtp.subscribe((r) => { if (r.header.marker) marks.push(Date.now()); }));
    b.pc.onIceCandidate.subscribe((c) => { if (c) wr.candidate(s.key, c.toJSON()).catch(() => { }); });
    await b.pc.setRemoteDescription(s.offer); await b.pc.setLocalDescription(await b.pc.createAnswer());
    const tAns = Date.now();
    await wr.answer(s.key, b.pc.localDescription.sdp);
    // the page's restart (src/stream-model.js streamStep: ICE `failed` while connecting ⇒ an ICE-restart offer, budget 2): werift
    // gives a pair up within seconds, as a browser does — what the page does next is what the hub's fall must meet
    let restarts = 0; const states = [];
    b.pc.connectionStateChange.subscribe((st) => states.push(`${Date.now() - tAns} ms pc ${st}`));
    b.pc.iceConnectionStateChange.subscribe(async (st) => {
      states.push(`${Date.now() - tAns} ms ice ${st}`);
      if (st !== 'failed' || restarts >= SM.STREAM_LIMITS.restartBudget) return;
      restarts++;
      try { const rs = await wr.restart(s.key); await b.pc.setRemoteDescription(rs.offer); await b.pc.setLocalDescription(await b.pc.createAnswer()); await wr.answer(s.key, b.pc.localDescription.sdp); } catch { /* the next failure asks again */ }
    });
    // …and the page's long poll (src/stream-model.js legFallStep): a fall the hub records while it still connects ⇒ the restart now
    let fallsSeen = 0, polling = true;
    const asks = (async () => { while (polling) { const p = await wr.poll(s.key, 0, -1, 0).catch(() => null); const lf = SM.legFallStep(fallsSeen, p && p.relay, marks.length ? 'playing' : 'connecting'); fallsSeen = lf.seen;
      if (lf.restart && restarts < SM.STREAM_LIMITS.restartBudget) { restarts++; states.push(`${Date.now() - tAns} ms restart (the hub's fall)`); try { const rs = await wr.restart(s.key); await b.pc.setRemoteDescription(rs.offer); await b.pc.setLocalDescription(await b.pc.createAnswer()); await wr.answer(s.key, b.pc.localDescription.sdp); } catch { /* the next fall */ } }
      await sleep(250); } })();
    await until(() => marks.length >= 10, waitMs);
    polling = false; await asks;
    if (till) await until(async () => till((await wr.poll(s.key, 0, -1, 0)).relay), 40000);   // …until the hub has said its word: nine seconds were short of it on a crowded machine (row B-802b)
    if (holdMs) await sleep(Math.max(0, holdMs - (Date.now() - tAns)));
    const relay = (await wr.poll(s.key, 0, -1, 0)).relay;
    await wr.stop(s.key); wr.shutdown(); b.pc.close(); mbA.close(); mbB.close();
    return { firstMs: marks.length ? marks[0] - tAns : null, n: marks.length, marks: marks.map((at) => at - tAns), relay, restarts, states, maxData, lines: lines.map(([at, m]) => `${at - tAns} ms ${m}`) };
  }
  const R2 = await legRun(controlOnly, {}, { holdMs: 9000, till: (r) => !!(r && r.leg && r.leg.verdict && r.leg.verdict.code === 'probe_lost') });
  ok(R2.firstMs !== null && R2.firstMs < 3000 && !R2.lines.some((l) => /udp leg/.test(l) && /relay via/.test(l)) && R2.relay.via === 'link' && R2.relay.leg.verdict.code === 'probe_lost' && R2.relay.leg.echoes === 0 && R2.lines.filter((l) => new RegExp(`udp leg dead \\(probe_lost ${SM.legProbeBytes()} B\\)`).test(l)).length === 1,
    `only the control datagrams cross: never taken — the first picture ${R2.firstMs} ms after the answer, over the device link; ONE line names it (probe_lost)`, { firstMs: R2.firstMs, lines: R2.lines, verdict: R2.relay.leg && R2.relay.leg.verdict });
  const R1 = await legRun(dataDead, {}, { holdMs: 10000 });
  const fellAt = (R1.lines.find((l) => /carried nothing for 7 s/.test(l)) || '').match(/^(-?\d+) ms/), fallMs = fellAt ? Number(fellAt[1]) : null;
  const after = fallMs === null ? 0 : R1.marks.filter((t) => t > fallMs).length;
  ok(R1.firstMs !== null && R1.firstMs < 3000 && fallMs !== null && fallMs >= SM.STREAM_LIMITS.legFirstMs - 1000 && after >= 10 && R1.restarts === 0 && verdictOf(new RegExp(`leg up — the hub's ${SM.legProbeBytes()}-byte probe made the round trip`).test(R1.lines[0] || '')),
    `the probe crosses, no DATA does: taken ON TRIAL — the first picture ${R1.firstMs} ms after the answer over the device link (make before break), «the leg carried nothing for 7 s» at ${fallMs} ms, and the picture never stopped (${after} pictures after the fall, no restart)`, { firstMs: R1.firstMs, lines: R1.lines, restarts: R1.restarts, states: R1.states, after });
  ok(R1.maxData > 0 && R1.maxData <= SM.legProbeBytes(), `r2: the largest DATA the REAL daemon put on the leg (its DTLS flights, SCTP and sealed RTP — this fixture's pictures never fill a payload; test-desktop-webrtc §14e seals a full one) is ${R1.maxData} bytes — the hub's probe is ${SM.legProbeBytes()}: never smaller than what the leg carried`, { maxData: R1.maxData });
  const RB = await legRun(controlOnly, { legProbe: false, elect: BASE_ELECT }, { waitMs: 20000 });
  ok(RB.n === 0 && RB.relay.via === 'udp' && RB.lines.length === 1 && verdictOf(/\(leg up\)$/.test(RB.lines[0])), `RED CONTROL — the .358 hub in the incident's shape: «(leg up)» and not one picture in 20 s, still on the leg (the owner's black pane)`, { n: RB.n, via: RB.relay.via, lines: RB.lines });
  dmL.stop(); endDaemonsOf(rootL); capped.close(); hubHttp.close();
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
