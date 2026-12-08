'use strict';
// B-f3d9 W1 / W2 (主开发 r9903; r10283): THE CLOSED LIST of a «not_written» record's why — ONE place: the agy wrapper makes its records
// from it (data/bin/agy-wrapper.js); whatever reads those records reads the list from here, never a list typed twice (today the
// wrapper's tests; no page reads it yet — the page's words are lane bl-chat-c's).
// MADE: the seven whys this wrapper writes. READ: eight — the seven and «ended-before-written», AN OLDER RECORD's. A wrapper before W2
// wrote it when a result ended a prompt still in its waits; under the order a result ends none, and the exit says its own. Records
// with it stand in conversations written before, and a wrapper started before the update may still write one: every reader (the
// hub's, the page's) keeps its words for it, as an older record's.
const NOT_WRITTEN_MADE = Object.freeze(['removed', 'stop', 'exit', 'exit-while-sending', 'steered-over', 'not-signed-in', 'not-running']);
const NOT_WRITTEN_OLDER = Object.freeze(['ended-before-written']);
const NOT_WRITTEN_READ = Object.freeze([...NOT_WRITTEN_MADE, ...NOT_WRITTEN_OLDER]);
/** a «not_written» why as a reader takes it: 'made' (this wrapper writes it), 'older' (an older wrapper's record), null (in neither) */
const notWrittenWhyOf = (why) => (NOT_WRITTEN_MADE.includes(why) ? 'made' : NOT_WRITTEN_OLDER.includes(why) ? 'older' : null);
module.exports = { NOT_WRITTEN_MADE, NOT_WRITTEN_OLDER, NOT_WRITTEN_READ, notWrittenWhyOf };
