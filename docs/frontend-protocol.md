# A paired frontend's protocol (row B-3dc8, the decoupled frontend's second part)

This page is for whoever writes a frontend of their own for VibeSpace: a web page on another origin, a desktop or phone app, a
command-line tool. The hub's rules live in `src/frontend-key.js` (PURE); its gate is `scripts/test-frontend-key.mjs`; the vectors a
frontend runs its own code against are `scripts/fixtures/frontend-key-vectors.json`. The doors themselves (the pair door and the
read verbs) arrive in later units, each after its own review: until then nothing below answers on a hub.

## Pairing, as the person sees it
1. On the hub: Settings ▸ Paired frontends ▸ «Add a frontend» shows a ONE-TIME WORD (10 symbols in two groups of five, ten
   minutes, single use) and the hub's address.
2. The frontend makes its OWN Ed25519 key (a web page: a non-extractable WebCrypto key), shows its KEY WORDS, and sends the word,
   its public key (raw 32 bytes, base64url) and its name, signed (label `pair`).
3. The person compares the key words on the frontend's screen with the hub's card page and presses «Pin this key» there. Nothing
   is trusted before that press. The hub then hands the frontend its id (`fe-` and 12 hex): the hub's own mint, not the key's.

## Every request
- POST only, to `/api/frontend/pair` or `/api/frontend/v1/<verb>`; no query, no escapes, no trailing slash.
- The header `X-VibeSpace-Frontend: v1.<id, or - when pairing>.<time>.<nonce>.<sig>` — at most 400 characters; `time` whole
  seconds within ±60 s of the hub's clock; `nonce` 16 random bytes, base64url, never reused; `sig` 64 bytes, base64url.
- Never `Authorization`; never a cookie (a web page fetches with `credentials: 'omit'`).
- THE SIGNED TEXT is seven lines, each ended by a newline (UTF-8, no other whitespace):
  ```
  vibespace-frontend/v1
  pair | verb
  <id, or - on the pair road>
  <the verb's name, or pair>
  <time>
  <nonce>
  <sha256 hex of the exact body bytes sent>
  ```
- THE KEY WORDS: the first 60 bits of sha256(`vibespace-frontend-key/v1\n` + the raw 32-byte public key), written as 12 symbols of
  Crockford's base-32 (`0123456789ABCDEFGHJKMNPQRSTVWXYZ`) in three groups of four. Show them whole.
- A word is read back with case, spaces and dashes ignored, O as 0, I and L as 1.

## What a frontend can know
Only the hub's own JSON answer (a version and a code) says the door exists. A web page that gets no answer it may read cannot tell
an older VibeSpace from another address or an offline hub, and should say so in those words; it never drops its pairing on a failed
fetch.
