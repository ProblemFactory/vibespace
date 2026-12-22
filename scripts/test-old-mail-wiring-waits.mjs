#!/usr/bin/env node
// test-old-mail-wiring's WAITS AND THE OPENED ONE (heavy — slow for the fast tier; row B-f37d, 主开发 r15490, lane hub-loop-stalls):
// scripts/test-old-mail-wiring.mjs with OLD_MAIL_WAITS=1 — the whole file, and the block its two marks name: what the older mails' run says on an
// account's page while it waits (a storage limit, the disk, the storage, a turn), who holds the hub's one place, and a conversation the person opened.
// The fast row runs every other leg.
import './scratch.mjs';
process.env.OLD_MAIL_WAITS = '1';
await import('./test-old-mail-wiring.mjs');
