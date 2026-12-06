# A paired frontend's protocol (row B-3dc8, the decoupled frontend's second part)

This page is for whoever writes a frontend of their own for VibeSpace: a web page on another origin, a desktop or phone app, a
command-line tool. The hub's rules live in `src/frontend-key.js` (PURE); its gate is `scripts/test-frontend-key.mjs`; the vectors a
frontend runs its own code against are `scripts/fixtures/frontend-key-vectors.json`. The doors themselves (the pair door and the
read verbs) arrive unit by unit, each after its own review: the PAIR DOOR answers from row B-3dc8's U2b, the READ VERBS from its U3.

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

## The pair door (`POST /api/frontend/pair`)
- The body is JSON, at most 2 KB: `{"op":"pair","word":"<the word>","pub":"<your key>","name":"<your name>"}` to ask, then `{"op":"status","pub":"<your key>"}` to read your own request (signed the same way, a fresh nonce each time; at most 60 a minute).
- The answer is `{"v":1,"state":"pending","keyWords":…}` (show those key words: the person compares them with the hub's card page), `{"v":1,"state":"pinned","id":"fe-…"}` (keep the id: every later request carries it), or `{"v":1,"state":"gone"}` (refused, ended or revoked: ask the person for a new word). While the person's pin is still being saved you hear `pending`; `pinned` comes once it is on disk. A refusal is `{"v":1,"code":…}`; `clock` carries the hub's `hubTime`.
- A web page: send `Content-Type: application/json` and `X-VibeSpace-Frontend` with `credentials: 'omit'`; the hub answers the preflight for exactly those two headers. A page in a sandboxed frame (`Origin: null`) cannot pair.
- The hub answers only while a word or a request is live; otherwise every request gets the same `pairing_closed`.

## The read verbs (`POST /api/frontend/v1/<verb>`)
- Only a PINNED frontend: the header carries the id the pin handed you, and the signed text's second line is `verb`, its fourth the verb's name (`hello`, `foryou.list`, `foryou.read`).
- The body is JSON of the verb's arguments, at most 4 KB, or empty for none. An argument the verb does not name is refused (`bad_args`, with why).
- THE VERBS (every one READS; none writes, wakes, decides or bills):
  - `hello` `{}` → `{v: 1, version, verbs: [{verb, args}], id, name, limitPerMinute, scopes}` — the hub's version, this table, and your own row.
  - `foryou.list` `{mark?, page?}` → `{v: 1, items, page, pages, total, mark}` — the OPEN For-you items, 50 a page from page 0, in For you's own order. An item that exists only because the vault is locked (the vault's own unlock item, a use the lock refused) is never listed. ONE THING DOES MOVE WITH A LOCK, on purpose: a request waiting for the person's approval in the vault (a job's secret, a paste, a run) is listed — it is what you are for — and the person's lock withdraws it and the unlock files a new one. So while such a request waits, you can see that a lock came and went; an approval given never brings its card back.
  - `foryou.read` `{id, mark?}` → `{v: 1, item, mark}` — one OPEN item; `404 not_found` when it is gone, no longer open, or one of the vault's own lock items.
- AN ITEM is what the hub's one-card page draws, in a closed list of fields:
  - a PLAIN ASK whole: `{id, kind: 'ask', who, text, detail, createdAt, status, chips, shown}`;
  - every other item as its door: `{id, kind: 'door' | 'request' | 'vault', title, titleKey?, createdAt, status, card}`. `card` is the item's card page on the hub (the person answers there); a vault item adds `onHub: true` and says nothing of the vault.
  - YOU READ THE TITLE OF EVERY OPEN ITEM, and a title can name a conversation or an account. That is what the card page draws and what the person agreed to at the pin.
- THE MARK: For you keeps no revision, so every answer carries `mark`, the sha256 of what it carried. Send it back: an equal mark answers `{v: 1, unchanged: true, mark}`. Poll within your limit; there is no socket.
- YOUR SCOPES: `hello` always; the two For-you verbs while your row holds them (a pin grants both). Otherwise `403 not_granted`.
- REFUSALS `{v: 1, code}`, in the door's order, before any answer:
  - `429 rate` (the address's stranger gate), `400 request_line`, `401 bad_header`, `503 try_again` (the hub cannot read its table right now), `401 unknown_frontend` (no such id), `403 frontend_revoked` (also when a revoke lands while your request is answered: no body then);
  - `401 clock` (with `hubTime`; with `why: "before_start"` when your stamp is older than the hub's own start: sign again with a fresh stamp. It is not charged to your address — after a backward step of the hub's own clock a good frontend meets it too. A stamp up to a minute AHEAD of the hub's clock can still be answered after a restart; the verbs only read), `415 encoding`, `413 too_large`, `401 bad_signature`, `401 replayed` (looked up before your limit: a replay spends none of it), `429 frontend_limit` (with `freesAt`) or `429 limit_unset`, `503 busy`;
  - then `404 unknown_verb`, `403 not_granted`, `400 bad_body`, `400 bad_args`, and the verb's own (`404 not_found`, `503 try_again`).
  - The stranger gate is charged for every refusal up to and including the rate, but not for a replay, and not for what is the hub's own state, never yours: `503 try_again` while the hub cannot read its table, `401 clock` before_start, and `503 busy` while nonces admitted under a limit the person has just LOWERED are still live.
  - YOUR OWN LIMIT AND YOUR ADDRESS: a request over your own limit (`429 frontend_limit`) is charged to your ADDRESS, as every refusal up to the rate is. Thirty in a minute shut that address out of both doors for the minute: pairing too, for every frontend and person behind a shared address (a home or office NAT). Keep within your limit; a raised limit takes effect at once.
- A web page: the hub answers the preflight with the allow lines ONLY for the origin your frontend stated when it was pinned; any other origin gets none (and is counted against its address). The answer echoes your own stated origin, never another.
- AFTER THE PERSON's LOCK you keep reading (For you only; nothing of the vault was ever yours to read). Whether it is locked is not told to you, but a vault request waiting for approval leaves at a lock and comes back new at the unlock (above). The person's Lock toast says how many paired frontends keep working, with the list where each is revoked (on a hub with a sign-in, once the person signs in again).
