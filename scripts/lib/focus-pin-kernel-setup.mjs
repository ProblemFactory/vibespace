// THE REAL-KERNEL ROW's SETUP, SHARED WITH ITS FAST TWIN (主开发 r7403 (2): a suite that needs the real thing runs rarely and its
// premises are witnessed late — beside it a fast leg walks the SAME setup against the stand-in and reads the same fields). One place for
// what scripts/test-vault-focus-pin-kernel.mjs (the integrator's box row) and scripts/test-vault-focus-pin.mjs §10 (fast) both use:
// the page's counts read, the fields and ids it reads them by, the pin's seam over a browser-level send, the seam that answers ok without
// asking the kernel (each page act's red control), the page's own act at the guard right before the insert, and the fill's options.
// PURE of the browser: every function is handed its `send` (method, params, sessionId) and its verdicts module.

/** the page's own counters (scripts/fixtures/vault-focus-pin-fixture.html window.__ev) the row reads, and the ids its legs act on */
export const PAGE_FIELDS = Object.freeze(['domMutations', 'iframeMutations', 'untrustedCount', 'inputTypes']);
export const PAGE_IDS = Object.freeze(['pw1', 'i1', 'embedFrame']);
/** the page's counts, read in its own world (r7356: each leg judges what a fill ADDS to them) */
export const COUNTS = '({ dom: window.__ev.domMutations, frame: window.__ev.iframeMutations, untrusted: window.__ev.untrustedCount, inputs: window.__ev.inputTypes.length, value: document.getElementById("pw1").value })';
/** the page's bytes → what the row's counts and legs read that the page does not hold ({ fields, ids }: both empty when the premises hold) */
export function pagePremises(pageText) {
  const block = (String(pageText).match(/window\.__ev = \{([\s\S]*?)\};/) || [])[1] || '';
  const declared = new Set([...block.matchAll(/^\s*(\w+):/gm)].map((m) => m[1]));
  const read = [...new Set([...COUNTS.matchAll(/window\.__ev\.(\w+)/g)].map((m) => m[1]).concat(PAGE_FIELDS))];
  const ids = [...new Set([...COUNTS.matchAll(/getElementById\("(\w+)"\)/g)].map((m) => m[1]).concat(PAGE_IDS))];
  return { read, fields: read.filter((f) => !declared.has(f)), ids: ids.filter((id) => !String(pageText).includes(`id="${id}"`)) };
}
/** the pin's seam as src/server/browser-dialogs.js builds it: the kernel's command on the browser-level session, each answer judged */
export const seamOver = (send, ENG, said) => ({
  take: async (q) => ENG.vaultFocusPinAnswer(await send(ENG.VAULT_FOCUS_PIN_COMMAND, q)),
  release: async (leaseId) => ENG.vaultFocusPinReleaseAnswer(await send(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: false, leaseId })),
  journalCode: (code) => said.push(code),
});
/** r7375 (4): a seam that answers ok WITHOUT asking the kernel — the pinned arming (no writes) with no pin: each page act's red control */
export const noPinSeam = (said) => ({ take: async () => ({ ok: true, leaseId: 'not-asked', ttlMs: 3000 }), release: async () => ({ ok: true }), journalCode: (code) => said.push(code) });
/** the page's own act at the guard right before the insert, on the page's own session (ordered before the insert the fill sends there) */
export const actAt = (send, sid, expression) => (info) => { if (info && info.stage === 'before-insert') send('Runtime.evaluate', { expression }, sid); return { ok: true }; };
/** the fill's options on the page's field #pw1 (the REAL fillVaultElement takes them) */
export const fillOptions = ({ send, sid, targetId, origin, value, seam = null, guard = null }) => ({
  call: (m, p) => send(m, p, sid), browserCall: (m, p) => send(m, p), targetId, trackedUrl: origin + '/', origin, target: '#pw1',
  slot: 'current', value, secret: true, focusPin: seam || null, ...(guard ? { guardBeforeInsert: guard } : {}),
});
