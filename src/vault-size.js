'use strict';
// THE VAULT's LENGTH CLASS — PURE, no require (lane hub-loop-stalls, 主开发 r11719 M4). The Vault window's size words
// (src/vault-inventory.js rowOf) and the app logins' kept rows (src/app-secrets.js) read the same class; it lives apart so
// a device's bundle, which carries src/app-secrets.js through the desktop display, carries no inventory.
const SIZE_CLASSES = Object.freeze(['short', 'medium', 'long', 'very long', 'unknown']);
/** Bytes → the length class (the only fact of a value a row carries). */
function sizeClassOf(n) {
  const b = Number(n);
  if (!Number.isFinite(b) || b < 0) return 'unknown';
  return b <= 16 ? 'short' : b <= 64 ? 'medium' : b <= 512 ? 'long' : 'very long';
}
module.exports = { SIZE_CLASSES, sizeClassOf };
