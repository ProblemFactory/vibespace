// Row B-8656: A CLAUDE TERMINAL ON A PAIRED MACHINE THAT SHOWS NO CONVERSATION, AND WHY NOBODY ASKS ANY MORE (src/server/claude-there.js ENDS → the live list's `idThere`): Session Properties says it under its ID, once, in a
// person's words, with what does not happen because of it and what helps. PURE (imports nothing; `t` handed in).

/** the word → its sentence, or null: it has its conversation, or is still being asked */
export function idThereWords(why, t) {
  if (why === 'not-held') return t('Not known: the connection to its machine was interrupted, or VibeSpace was started again on one of the two. What was ticked for it at its start is not given, and its settings are not saved for a later Resume. A new terminal there shows its conversation again.');
  if (why === 'no-procfs') return t('Not known: on this kind of machine (a Mac, for example) VibeSpace cannot tell which conversation a terminal runs. What was ticked for it at its start is not given, and its settings are not saved for a later Resume. A chat there always shows its conversation.');
  if (why === 'agent-older') return t('Not known: the VibeSpace agent on its machine is older than this version. What was ticked for it at its start is not given, and its settings are not saved for a later Resume. Reconnect the machine to upgrade it: a new terminal there then shows its conversation.');
  return null;
}
