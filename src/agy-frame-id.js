'use strict';
// B-f3d9 W2 (主开发 r10251): ONE ID for a peer's or a notification's frame the agy wrapper takes — on its «user» record, its queue item
// and its «written» / «not_written» — so its card can wait with its row as a person's line does. THE PREFIX IS THIS ONE CONSTANT: the
// wrapper mints ids with it (data/bin/agy-wrapper.js); whatever tells a frame from a person's message reads it from here, never a
// pattern typed twice (today the wrapper's tests; no page reads it yet — the page's words are lane bl-chat-c's).
const PEER_FRAME_ID_PREFIX = 'peer-frame-';
/** is `id` a frame id the wrapper minted (never a person's message id) */
const isPeerFrameId = (id) => typeof id === 'string' && id.startsWith(PEER_FRAME_ID_PREFIX) && id.length > PEER_FRAME_ID_PREFIX.length;
module.exports = { PEER_FRAME_ID_PREFIX, isPeerFrameId };
