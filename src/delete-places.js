'use strict';
/**
 * delete-places.js — WHERE THE WORDS OF ONE CONVERSATION STAND, AND WHAT BECOMES OF THEM WHEN IT IS DELETED (row B-333c; 主开发 r19476, r19478, r19514; lane lg-vault-file) ⇒ kb-file-structure «A CONVERSATION IS DELETED». PURE: the table alone.
 *
 * A person deletes a conversation. Then no word of it, no title, no picture and no name of a file it made may stand in anything VibeSpace itself writes for it, and everything that stays is said before the press. So each place has a row, and each store
 * the hub writes (src/timed-sync.js STORES) has its word here: scripts/test-conversation-delete.mjs holds the two together, so a new store that nobody thought of here is a red.
 *   goes      this conversation's part is removed (`verb`: src/server/conversation-delete.js)
 *   stays     words of it may stand there, and do: said in the dialog (`said`: which of its sentences)
 *   ids       its id, a time or a count alone: nothing anybody could read; it ages out
 *   nothing   the store holds nothing of any conversation
 */
const goes = (stores, words) => Object.freeze({ does: 'goes', stores: Object.freeze(stores), words });
const stays = (said, stores, words) => Object.freeze({ does: 'stays', said, stores: Object.freeze(stores), words });

/** THE PLACES THAT GO, in the order in which they are asked: what could bring the others back goes first. `machine`: on a paired machine, asked of its agent */
const GOES = Object.freeze({
  'program-files': goes([], 'the program\'s own files: the transcript in each folder that has it, its helpers and long outputs, a rescue\'s backup beside it, a compressed one\'s plain copy'),
  'remote-own': goes([], 'what VibeSpace itself left on a paired machine for its windows: files dropped into it, the output of its program there'),
  'remote-copies': goes(['remote-jsonl.write', 'remote-jsonl-meta.write', 'remote-sessions-cache.write'], 'the copies of a paired machine\'s transcript, of its helpers\', and its row in that machine\'s last list'),
  windows: goes(['heard-marks.write', 'session-meta.write', 'journal-head.write', 'exit-tomb.write', 'kept-copy.write'], 'the files of every window it had: ring, side file, pictures, kept head, a typed message too long for the line, the last words of an end, its stopped record, how far each was heard'),
  'own-lines': goes([], 'what VibeSpace kept of it itself (data/own-lines; data/agy-kept, as its account was removed): behind the windows\' files, for it is made of them, and a page that shows the conversation asks for that'),
  records: goes([], 'the record that VibeSpace made of those lines, behind them for the same reason, beside data/ on the machine\'s own disk'),
  handed: goes([], 'messages handed to a running turn, and their pictures'),
  rewinds: goes(['file-checkpoint-chains.write'], 'the copies of the person\'s files from before a rewind, and the lines it took back'),
  attachments: goes(['chat-attachments-link.write'], 'files dropped into it whose folder is VibeSpace\'s own'),
  search: goes([], 'the search\'s messages, and the texts of the files it made'),
  waiting: goes(['msg-stash.write', 'msg-retry.write', 'stash-handover.write', 'jobs-notifs.write', 'jobs-spill.write'], 'messages and notices that wait for it, that are tried again, or that it was handed'),
  sent: goes([], 'what VibeSpace itself sent into it'),
  status: goes(['session-status.write', 'user-todos.write'], 'its status with its words, and what it asked of the person'),
  lines: goes(['cleared-lines.write'], 'its name in the line of a chat that was cleared; a write its program lost'),
  person: goes(['user-state.write', 'sync-store.write'], 'the name, the star, the settings and the folder a person gave it, and what was typed for it and not sent'),
  layouts: goes(['layouts.write', 'layout-points.write'], 'its windows\' names in the layouts and their rollback points'),
  owners: goes(['doc-owners.write', 'designs.write', 'conversation-index.write', 'browser-bindings.write', 'browser-kept.write', 'grants.write'], 'its name beside what it was given leave for; whose document, design or browser something is, and on which machine it lies'),
  teams: goes([], 'its name in what is kept of deleted Task Groups: as a member, in a stretch of time, as who led or opened one (`goneTeams`, in the file of the Task Groups, which stays by the word below)'),
  jobs: goes(['jobs.write', 'jobs-archive.write', 'jobs-spec.write', 'jobs-answers.write', 'jobs-stop.write'], 'the words of background work that it started and that is over'),
});
/** WHAT STAYS, by the sentence of the dialog that says so */
const STAYS = Object.freeze({
  others: stays('sent', ['channels-groups.write', 'channels-outbox.write', 'api-proposals.write', 'channel-api-cards.write', 'channel-api-audit.write', 'webhook-replies.write', 'feedback-outbox.write', 'task-groups.write', 'task-groups-archive.write', 'member-holds.write', 'team-tasks.write'], 'what it sent to other conversations, to a Task Group, to a channel or outside, with its name: said to somebody; and the tasks of its team, what it was given and what it handed in'),
  pages: stays('sent', [], 'a page it published: it has its own ✕'),
  usage: stays('usage', ['usage-shards.write', 'usage-attribution.write', 'turn-carry-outstanding.write', 'usage-turns.write'], 'how much it used, and who began each of its turns, by the name of that time: the bills must add up'),
  audits: stays('logs', ['window-audit.write', 'exit-audit.write', 'connection-audit.write', 'device-audit.write', 'browser-audit.write', 'browser-conv-audit.write', 'vault-audit.write', 'vault-run.write', 'automation-audit.write', 'decision-journal.write', 'decision-examples.write', 'channels-audit.write', 'trail.write'], 'the logs of what was done: who, when, by which name'),
  started: stays('logs', ['desktop-apps.write', 'desktop-apps-hosts.write'], 'which app it started, with its name, while that app is in the list'),
  incidents: stays('logs', [], 'the evidence of an incident, which has its own ✕, and the wrappers\' and the hub\'s own logs, which roll'),
  browser: stays('browser', ['browser-trace-index.write', 'browser-forgotten.write', 'browser-lineage-ledger.write', 'browser-profiles.write', 'browser-env-cwd.write', 'browser-keeper-records.write'], 'pictures and steps of a browser it used: they belong to the browser and have a Forget of their own'),
  folder: stays('folder', [], 'files it wrote into the person\'s own folders, and screenshots in the temporary one'),
});
/** its id, a time, a count: nothing to read */
const IDS = Object.freeze(['deleted-conversations.write', 'pool-pin.write', 'pool-marks.write', 'conversation-holders.write', 'interactive-counts.write', 'auto-resume.write', 'id-changes.write', 'vault-grant-ends.write', 'automation-keys.write', 'setting-holds.write', 'channels-dispatch.write', 'channels-wake-pace.write', 'channels-acts.write', 'connections.write', 'window-targets.write']);
/** nothing of a conversation: accounts, machines, settings, channels' own messages, usage by account, apps */
const NOTHING = Object.freeze(['reset-claims.write', 'usage-cache.write', 'usage-readings.write', 'door-reads.write', 'models.write', 'jobs-lock.write', 'jobs-unread-note.write', 'spend-budget.write', 'spend-budget-born.write', 'jobs-logs-sweep.write', 'codex-models-seen.write', 'peer-link-copies.write', 'providers.write', 'device-upgrades.write', 'dial-health.write', 'login-expiry.write', 'desktop-signin-marks.write',
  'desktop-machines.write', 'sysinfo-history.write', 'channels-index.write', 'webhook-callers.write', 'webhook-pair-pending.write', 'gmail-state.write', 'known-folders.write', 'frontends.write', 'peer-links.write', 'hosts.write', 'accounts.write', 'mounts.write', 'machine-mounts.write', 'port-forwards.write', 'agent-door.write', 'vnc.write', 'reading-archive.write', 'usage-probe-log.write', 'csp-reports.write', 'slot-transitions.write',
  'usage-anchors.write', 'channels-adapters.write', 'channels-aliases.write', 'channels-people.write', 'channels-cold-manifest.write', 'channels-cold-segment.write', 'channels-purge-pending.write', 'channels-search-memo.write', 'channels-old-mail.write', 'channels-old-mail-owner.write', 'channels-feed-miss.write', 'channels-lru.write', 'channels-stamps.write', 'channels-stamps-journal.write', 'decision-memo.write', 'decision-usage.write',
  'device-alerts.write', 'settings.write', 'bookmarks.write', 'custom-themes.write', 'job-secrets-leftover.write', 'usage-cursors.write', 'usage-rates.write', 'usage-host-cursors.write', 'auto-cli-state.write', 'cli-model-catalog.write', 'cli-models.write', 'cli-registration.write', 'otel-token.write', 'telemetry.write', 'telemetry-id.write', 'host-token.write', 'hub-run.write', 'otel-truth.write',
  'otel-truth.append', 'otel-truth-pending.write', 'agent-tools.write', 'agent-hooks-optout.write', 'machine-looks.write', 'providers-said.write']);
/** a store of src/timed-sync.js → { does, place } | null: nobody has said */
function wordOf(store) {
  for (const [place, r] of [...Object.entries(GOES), ...Object.entries(STAYS)]) if (r.stores.includes(store)) return { does: r.does, place };
  return IDS.includes(store) ? { does: 'ids', place: null } : NOTHING.includes(store) ? { does: 'nothing', place: null } : null;
}
module.exports = { GOES, STAYS, IDS, NOTHING, wordOf };
