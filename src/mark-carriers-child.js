'use strict';
/** src/mark-carriers.js's child (row B-6bb9): the one process that reads other processes' environments for it, and it ends. argv: one JSON ask. */
if (require.main !== module) throw new Error('src/mark-carriers-child.js runs only as its own process (src/mark-carriers.js starts it)');
require('./mark-carriers.js').childMain(process.argv[2]);
