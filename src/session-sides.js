'use strict';
// WHOSE FACT IS IT: THE WINDOW'S, OR THE CONVERSATION'S? (row B-0848, unit one: the table.)
// The live session object holds both. As long as a window shows one conversation all its life that costs nothing; a terminal's own program
// can go on with another one, and then every field has to be asked: does it stay, or was it the conversation's? This module is the ONE
// answer, a field at a time, for every row of src/session-schema.js, the plain names beside them, and the names the record on the disk
// uses. It decides nothing by itself and starts nothing: whoever changes the conversation of a window reads what to do here.
//
//   window         the window's own: its socket, its clients, its transport, what its start gave and still owes
//   run            the program's run: its account, its model, its mode, its flags. The program goes on, so they do
//   turn           the running turn's: over with it
//   conversation   the conversation's: the next one begins without it
//   history        a chat's drawn history and its feed: a terminal has none
//
// WHAT BECOMES OF IT when the window goes on with a new conversation OF ITS OWN (a clear or a branch made in it). A side says it for all its
// fields (SIDE_NEXT); a field that differs has a row in NEXT with the reason:
//   stays       untouched
//   empty       the next conversation begins with none of it
//   ended       ended by whoever owns it, as at a turn's or a goal's end; never only emptied
//   anew        written for the next conversation, as the row says
//   owed-again  what the window's start gave: owed to the next conversation as it was to the first
//   carried     the next conversation keeps it, and it is saved under the new id
//   released    given back to the conversation that was left, BEFORE the window goes on
//   chat        a chat's row decides it (CHAT_SIDE, CHAT below); a terminal has nothing here
// A CHAT WHOSE PROGRAM GOES ON (a clear, a plan accepted with a fresh start) is asked with `{ chat: true }`: it answers as a terminal does, but where one of those two says otherwise.
// AN OLDER CONVERSATION THAT THE WINDOW GOES ON WITH, brought back by the program's own command and written to (row B-0848, step two: src/older-in-place.js), is another matter: it has its own, by its id, and gets nothing of the one
// before it. OLDER says it, for each field that a conversation of the window's own would be given something in, and HOME_KEEPS names what is put by of the one before it for as long as there is a way back to that one:
//   read        its own value, read by its id
//   none        it begins with none
//   anew        written for it, as the row says
//   stays       untouched: the window's, whatever runs there
//
// scripts/test-session-sides.mjs holds this file to the code: a field, a plain name or a record's name in no list is red, one in two lists
// is red, and a record's name can stand on no other side than its live field, because its side IS that field's. PURE (no requires).

const words = (s) => s.trim().split(/\s+/);

const FIELDS = {
  window: words(`
    _webuiId _opencodePtyId _olderPageEpoch _bulkRead _loadedAt _searchIx _artifactsTimer _taskRecordsTimer _csiAccepted _startSubagentWatcher _retireCompaction _settleTurnLane
    _interruptTimer _exitAsked _wrapperFrameFile _userInputAt _personTypedAt _machineInputAt _prompted _markUnheard _stdinAckReceived _lastPtyDataAt _leftBehind _leftBehindLines _killAnswered _killAsk _holderId _ending
    _endSettle _endState _killPresses _stopAskedAt _ptyOpenedAt _restoreBuf _attachFailed _attachPending _bridgeHeldInputs _attachProbeHeals _bridgeHeals _bridgeCatchUp _bridgeEmptyHeals
    _interactiveKept _pendingEditor _inputAt _holdTold _holdSettled _holdLook _reattachAttempts _ladder _droppedLines _cwdRecreated _resumeSwept _resumeWarning _remoteState _metaUnread _vaultWait _remotePort _noticeThere _agentdSession
    _agentdCfgFile _agentPressAt _dialDeviceId _dialReversePort _bridgePort _bareRemote _sizeOwnerWs _childPid _childIdentity _restoreAgentTasks _sbSeen _codexThreadBaseline _captureReservedThreadId
    _codexPicking _codexCaptureEnded _ownWrapper _codexWitness _codexRests _codexOpen _frontThere _idThere _startAskedAt _openedThere _copyOwn _letGoThreads _letGoOlder _letGoAt _home _fronts _begunId _begunNot _birthBind _ticked _ticksHere _initialGroupId _initialGroupIds
    _browserWent _nobody _startGave _nextWaits _startAs _outOwed _outDone _startedByKey _pressedBy _purpose _picks _resumeSpawn _sawFirstId _recordClock _usageHeard _lateBurst _heldLate _peekStamp _streamingLabel _streamingKind _hintsSeen
  `),
  run: words(`
    _interactive _accountId _authAtSpawn _billingHow _oatRoad _oatGen _oatFileGen _heldPoolMember _heldPoolOrigin _heldRestartAskedAt _heldLinkSaid _poolPick _poolFallback _poolFallbackDwell _apiKeySource _markProofStart
    _permissionMode _effort _effortOrigin _spawnModel _modelLeft _modelOrigin _spawnContext _pickedModel _pickedModelAt _modelLocked _lockedModel _lockedContext _settingsFileGoverns _outputStyle
    _fileCheckpoints _fileCheckpointsFacts _cpuNice _autoAllowed _worktree _worktreePath _modeSaid _cmdYes _argsLeftOut _planAllowed _planWho _modeAccepted _modeOwed _beforePlan _typedModel _picksSent _pendingModeReqs _secondStepSaid
    _modelSeq _askSeq _servedSeq _servedFactModel _servedRecIds _askRefused _askReport _reportSeq _echoModel _echoSeq _cliModel _servedQuiet _quietParse _fallbackStopFired _servedModel
    _servedModelAt _servedViaFallback _codexResetTriedAt _resetCreditEvent _resetCreditOrigin _resetCreditUnwrittenFor _resetCreditKey _resetCreditStale _resetCreditAsked _resetCreditsSeen
    _turnWallSigs _turnReadingSlot _turnLaneDefer _turnBannerLane _turnWallRefuted _turnLedgerHeld _fiveHourSeen _turnWallRefile _lastReadingFp _readingShadowEndedAt _turnWorkAfterSig
    _wallProbeTimer _readsOffWall _gateDeferred _codexLastResetsAt _codexLastLane _codexLimitsWaiters _turnAsks _cliConfirmed _resumeLoad _undeliveredActs
    _valuesNotKnown _browserEnv _browserVariant _toolPick _browserKey _browserProfileId _browserPinOrigin _browserPinOwed _browserHelpers _browserProfileActive _browserCap
  `),
  turn: words(`
    _isStreaming _turnState _turnStateSeen _turnTold _turnUnread _lastSendLocal _inProgressTools _turnLastError _turnPersonStop _turnJumpStop _turnOpenedAt _turnOpenLate _turnOpenSaidAt _promptStopReason _turnBy
    _turnByBackground _turnOpenerFaults _turnOpen _turnLive _turnStartedAt _groupHandover _arFiring _carry _pendingTaskCreates
  `),
  conversation: words(`
    _nameExplicit _ownName _calledBefore _namesGiven _msgReachability _autoResume _channelTouches _groupCards _artifacts _helperArtifacts _helperAskedAt _helperAskedAtKey _taskRecords _taskList
    _stoppedBy _stopContinuedAt _goOnKey _boundWall _wfRuns _wfToolIds _lastContext _convFacts _nowKept _takenSends
    _jobsEventsSeenTs _preambleSeen _toolsIntroSeen _mgrIntroSeen _teamTold _groupSeenAt _ctxSig _groupSnap _sigStale _listCuts _compactionHeard _marksRestored _seenMarksKey
    _lastRequestAt _lastRequestMember _cacheFact _compactedAt _stampOnRecord _compactedBy _lastRequestOutAt _bornHere _unsaid _forkSourceId _forkRequested _forkAdopted _cliSaidId _lockSaidId _wentOn _transcriptModel
    _goal _goalStatus _goalElapsed _goalTokensUsed _prevGoal _lastGoalStatusUuid _goalJsonlFetchAt _vcs _prLinks _cliTitle _nameAsk _todoSig _todos _resumedBy _moveHold _draftEditAt _lastStopNudge _bookkeptAt
    _savedAtStart _openedMode _poolPin _poolMark _browserKeyOwed
  `),
  history: words(`
    _historyFloor _floorWordless _normalizer _acpLate _normEpoch _opRing _subNormalizers _helperRearm _historyLoaded _historyNotLoaded _ringChars _ringAt _headKeep _headChain _headCuts _headAt _headPend _headHoles
    _headHoleGap _headIdent _headFresh _headFailed _headHeld _headHeldCut _headPassed _headEnded _ringHeadKept _cutsWhileRead _wholeReads _historyNotLoadedInfo _heldPeerCards _residentStart
    _rebuildQueue _rebuildPromise _rewindOut _rebuildProgress _keptLoad _keptFiles _copyStood _copyPaged _copyLet _copyMark _fileRoad _putbackSeen _putbackBelt _waitedBack _waitedBefore _noticeCards _shown _unseenAt _lastKinds _agyCards _agySeen
  `),
};

/** The live object's names with no underscore (they stand in no row of the schema). */
const PLAIN = {
  window: words('mode backend createdAt agentToken taskId pty clients buffer sockName socketPath host hostName keeperSid agentdSession agentdPipe tmuxTarget isTmuxView form interactive'),
  run: ['cwd'],
  turn: [],
  conversation: words('backendSessionId claudeSessionId name forkedFrom copiedFrom sourceKind agentKind agentRole agentNickname parentThreadId'),
  history: words('subagentBuffers subagentEmittedUuids subagentWatchers'),
};

/** What becomes of a side's fields at an own next conversation. */
const SIDE_NEXT = { window: 'stays', run: 'stays', turn: 'ended', conversation: 'empty', history: 'chat' };

/** The fields that differ from their side, each with its reason. */
const NEXT = {
  // the window's: what its start gave is owed again, what is known of whose conversation it shows is written anew
  _picks: ['owed-again', 'the name the start stated, kept in `_startGave`, is owed to the conversation the window goes on with, as it was to the first; an account, a model, an effort or a mode is the run\'s and goes on with it'],
  _nobody: ['anew', 'null: the window is a conversation again'],
  _nextWaits: ['anew', 'yes until somebody speaks to it: what the start gives is settled at that first prompt'],
  _birthBind: ['owed-again', "the groups the window was opened into (task-membership birthBindOwed)"],
  _ticked: ['owed-again', 'what a person ticked at the start, kept in `_ticksHere`, less what was taken back since (src/start-ticks.js nextOf)'],
  _begunId: ['anew', 'the new id: proven begun here. ONE writer assigns it (src/server/conversation-ops.js)'],
  _begunNot: ['empty', 'it was said of the conversation that was left'],
  _nameAsk: ['anew', 'its program is asked once for a name of the next one too (src/server/name-ask.js anew)'],
  _openedThere: ['empty', 'it was said of the conversation that was left'],
  _copyOwn: ['empty', 'it was said of the conversation that was left'],
  _letGoThreads: ['anew', 'the id that was left, the newest last'],
  _letGoAt: ['anew', 'the moment it was left'],
  _letGoOlder: ['anew', 'whether the one that was left was older than the window'],
  _home: ['anew', 'null: the way back to the one before an older conversation was gone on with ends as the next one begins here (or the window is that one\'s again)'],
  _browserWent: ['anew', "one step more, where a browser stands in the window: it goes along with the conversation begun here, from the first word to that one on (row B-8656, src/browser-goes-on.js). The browser's own fields are the run's, and stay"],
  // the turn's
  _carry: ['released', 'deliveries staged for the conversation that was left: put back to its queue, or its confirmation would mark them read and its key would follow the window'],
  // the conversation's: ended by name, never left running on the next one
  _stoppedBy: ['ended', 'why the one that was left stood still'],
  _stopContinuedAt: ['ended', 'the continue it had'],
  _goOnKey: ['ended', 'the one automatic continue it was owed'],
  _boundWall: ['ended', 'the limit it met'],
  _goal: ['ended', 'its goal'], _goalStatus: ['ended', 'its goal'], _goalElapsed: ['ended', 'its goal'], _goalTokensUsed: ['ended', 'its goal'], _prevGoal: ['ended', 'its goal'],
  _lastGoalStatusUuid: ['ended', 'its goal'], _goalJsonlFetchAt: ['ended', 'its goal'],
  // the conversation's: known of the next one by what proved it
  _bornHere: ['anew', 'yes for a clear (nothing before its first record), no for a branch'],
  _forkSourceId: ['anew', 'the parent for a branch, none for a clear'],
  _savedAtStart: ['anew', 'nothing is saved with the next one yet: its id with every value blank, never «not known»'],
  // the conversation's, that a person chose for the window's work and the next one keeps
  _poolPin: ['carried', "a person's pin goes on with the work in the window; its record is kept by the socket's name (data/pool-pins), and it is saved with the new id's settings"],
  _openedMode: ['carried', 'the next one was opened by this very run, so it was opened as the run was'],
  _autoResume: ['carried', "a person's word on going on by itself, a yes or a no: a no that a clear lifted would be a turn nobody asked for. It is among the saved settings the next one takes too"],
  // the plain names
  backendSessionId: ['anew', 'the new id'], claudeSessionId: ['anew', 'the new id'],
  forkedFrom: ['anew', "a branch's parent alone: the list left standing would hang what the one before it sent on the next (src/server/sent-record.js)"],
  name: ['anew', "none was given to it: the window's plain name, unless one is among what the start still owes"],
};

/** A CHAT THAT GOES ON (row B-8656). Its program says it in the middle of its own stream, and what that stream holds is still so: the running turn goes on (a plan accepted with a fresh start is in the middle of one), and what is
 *  drawn stays as it is until the window is drawn anew. What still runs, or waits for a person, is the program's and not the conversation's */
const CHAT_SIDE = { turn: 'stays', history: 'stays' };
/** …and the fields that differ in a chat from what the lists above say, each with its reason */
const CHAT = {
  _taskRecords: ['running', 'the helpers and tasks that still run stay with the window, for they run on and their cards go on changing; those that ended are the one\'s that was left'],
  _noticeCards: ['running', "VibeSpace's own notices: one that still waits for a press stays, for the act is the person's; the others were said in the one that was left"],
  _helperArtifacts: ['stays', 'the helpers\' runs by the call that started each: one that still runs ends in this window'],
  _helperAskedAt: ['stays', 'a question that is open can still be answered, for the program waits for it'], _helperAskedAtKey: ['stays', 'the same map, as it was last written'],
  _convFacts: ['stays', 'what the program keeps in the background: it goes on with it'],
  _nowKept: ['stays', 'a question that waits, a helper at work: of the program, which goes on'],
  _takenSends: ['stays', "the page's own sends that the window's door took: a page that asks after one asks this window"],
  _draftEditAt: ['stays', "when a person last typed in the window's box"], _moveHold: ['stays', 'a press that holds the doors takes that off by itself, on every way it ends'],
  _vcs: ['stays', 'the branch of the folder the program works in'],
  // the places in the file of the one that was left
  _residentStart: ['empty', 'where in the file of the one that was left the drawn list begins'], _historyFloor: ['empty', 'the same place, as a floor'], _floorWordless: ['empty', 'it was said of that floor'],
  _rewindOut: ['ended', 'a rewind that was asked for goes back to a message of the one that was left'],
  // the copy of a paired machine's file: the next one has a file of its own
  _copyStood: ['empty', "it was said of the other one's copy"], _copyPaged: ['empty', "it was said of the other one's copy"], _copyLet: ['empty', "it was said of the other one's copy"], _copyMark: ['empty', "it was said of the other one's copy"],
  _heldPeerCards: ['empty', 'cards that wait for the first drawing of the one that was left'],
  _historyNotLoaded: ['empty', "why the older part of the other one's file is not drawn: the next one has none"], _historyNotLoadedInfo: ['empty', "the same cause, told in full"],
};
/** …and of the record's names with no live field (`costKept`: what the process had run up is taken off it, src/cost-segments.js costBegins) */
const CHAT_RECORD = { mainAskedAt: 'stays', costKept: 'anew' };

/** THE RECORD'S NAMES (data/session-meta), each with the live field it keeps. Its side and what becomes of it are THAT FIELD'S: one fact, one side. */
const RECORD = {
  name: 'name', form: 'form', interactive: '_interactiveKept', nameExplicit: '_nameExplicit', ownName: '_ownName', calledBefore: '_calledBefore', namesGiven: '_namesGiven', purpose: '_purpose', cwd: 'cwd', spawnModel: '_spawnModel', modelLeft: '_modelLeft', cpuNice: '_cpuNice', autoResume: '_autoResume', agentdPipe: 'agentdPipe', host: 'host',
  hostName: 'hostName', keeperSid: 'keeperSid', dialDeviceId: '_dialDeviceId', bridgePort: '_bridgePort', dialReversePort: '_dialReversePort', agentdSession: '_agentdSession',
  cwdRecreated: '_cwdRecreated', forkRequested: '_forkRequested', forkSourceId: '_forkSourceId', browserPinOwed: '_browserPinOwed', resumeSpawn: '_resumeSpawn', sawFirstId: '_sawFirstId',
  remotePort: '_remotePort', backend: 'backend', backendSessionId: 'backendSessionId', claudeSessionId: 'claudeSessionId', sourceKind: 'sourceKind', agentKind: 'agentKind', agentRole: 'agentRole',
  agentNickname: 'agentNickname', parentThreadId: 'parentThreadId', permissionMode: '_permissionMode', modeAsked: '_pendingModeReqs', modeSaid: '_modeSaid', modeOwed: '_modeOwed', argsLeftOut: '_argsLeftOut', openedMode: '_openedMode', effort: '_effort', modelOrigin: '_modelOrigin',
  effortOrigin: '_effortOrigin', valuesNotKnown: '_valuesNotKnown', startedByKey: '_startedByKey', savedAtStart: '_savedAtStart', beforePlan: '_beforePlan', picks: '_picks', outputStyle: '_outputStyle', fileCheckpoints: '_fileCheckpointsFacts',
  browserWent: '_browserWent', browserKey: '_browserKey', browserKeyOwed: '_browserKeyOwed', browserVariant: '_browserVariant', browserProfileId: '_browserProfileId', browserPinOrigin: '_browserPinOrigin', browserEnv: '_browserEnv', browserCap: '_browserCap',
  browserProfileActive: '_browserProfileActive', worktree: '_worktree', worktreePath: '_worktreePath', modelLocked: '_modelLocked', lockedModel: '_lockedModel', lockedContext: '_lockedContext',
  spawnContext: '_spawnContext', settingsFileGoverns: '_settingsFileGoverns', agentToken: 'agentToken', taskId: '_initialGroupId', taskIds: '_initialGroupIds', startOwes: '_birthBind', ticked: '_ticked', ticksHere: '_ticksHere',
  begunNot: '_begunNot', begunId: '_begunId', unsaid: '_unsaid', openedThere: '_openedThere', frontThere: '_frontThere', copyOwn: '_copyOwn', toolPick: '_toolPick', accountId: '_accountId', billingHow: '_billingHow', oatRoad: '_oatRoad', oatGen: '_oatGen',
  poolMark: '_poolMark', heldPoolMember: '_heldPoolMember', heldPoolOrigin: '_heldPoolOrigin', poolFallback: '_poolFallback', poolFallbackDwell: '_poolFallbackDwell', poolPin: '_poolPin',
  authAtSpawn: '_authAtSpawn', createdAt: 'createdAt', webuiSessionId: '_webuiId', mode: 'mode', letGoThreads: '_letGoThreads', letGoAt: '_letGoAt', letGoOlder: '_letGoOlder', home: '_home', fronts: '_fronts', hintsSeen: '_hintsSeen',
  nobody: '_nobody', startGave: '_startGave', nextWaits: '_nextWaits', startAs: '_startAs', outOwed: '_outOwed', outDone: '_outDone', msgReachability: '_msgReachability', pendingEditor: '_pendingEditor', artifacts: '_artifacts', channelTouches: '_channelTouches', groupCards: '_groupCards', taskRecords: '_taskRecords',
  helperAskedAt: '_helperAskedAt', apiKeySource: '_apiKeySource', pickedModel: '_pickedModel', pickedModelAt: '_pickedModelAt', modelSeq: '_modelSeq', servedViaFallback: '_servedViaFallback',
  prevGoal: '_prevGoal', stoppedBy: '_stoppedBy', vcs: '_vcs', prLinks: '_prLinks', cliTitle: '_cliTitle', nameAsk: '_nameAsk', cacheFact: '_cacheFact', compactedAt: '_compactedAt', lastRequestAt: '_lastRequestAt',
  lastRequestMember: '_lastRequestMember', waitedBack: '_waitedBefore', wentOn: '_wentOn', forkedFrom: 'forkedFrom', copiedFrom: 'copiedFrom', askSeq: '_askSeq', askRefused: '_askRefused', askReport: '_askReport', reportSeq: '_reportSeq',
  echoModel: '_echoModel', echoSeq: '_echoSeq', cliModel: '_cliModel', factServedSeq: '_servedSeq', factServedModel: '_servedFactModel',
};

/** The record's names with no live field of their own: [side, what becomes of it, why]. */
const RECORD_ONLY = {
  seenMarks: ['conversation', 'empty', 'what it was told, nine live fields in one (src/seen-marks.js): the next one is told its own, whole, once'],
  costKept: ['conversation', 'empty', "the sum it cost, a chat's alone"],
  mainAskedAt: ['conversation', 'empty', "since when its main program's questions wait (src/server/main-asks.js)"],
  browserKeyFor: ['conversation', 'anew', "FOR WHICH conversation the browser key was decided: the next one, where the browser goes along with it and somebody has spoken to it; else left as it is, the fence that keeps the next one from being bound to that browser (src/server/browser-bindings.js)"],
  browserPinAtStart: ['run', 'stays', "what the start's ladder picked for a run with no browser key yet"],
  orphanedAt: ['window', 'stays', 'when its socket was found with no window'], endedThere: ['window', 'stays', 'when its machine said that this run has ended'], readoptedAt: ['window', 'stays', 'when a window took it again'],
  stopReason: ['window', 'stays', "why the program ended, read off the ended window's record"], afterError: ['window', 'stays', "the end's own word"], deadFacts: ['window', 'stays', "the end's own facts"],
  lastRan: ['window', 'stays', "when its own run ended, on a record that a typed start's end was written on (row B-eccc)"],
  bufferOwner: ['window', 'stays', 'whose buffer file it is'], unwritten: ['window', 'stays', 'the store: a change that has not landed'],
};

/** WHAT AN OLDER CONVERSATION HAS IN EACH OF THEM as the window goes on with it (src/server/window-standing.js takesOlder: every row is carried out from here). A field in no row here is as at the let-go of the one before it: emptied,
 *  or the run's, which goes on. scripts/test-session-sides.mjs: whatever NEXT gives a conversation of the window's own has a row */
const OLDER = {
  // its own, by its id
  name: ['read', 'the name that a person gave it (the custom names of the user state), else what its last window called it'], _nameExplicit: ['read', 'did a person give it: the custom names of the user state'],
  _ownName: ['anew', 'null: what it is called by itself is heard of its program from here on, or is what its last window called it'], _calledBefore: ['anew', 'null: a name of the one before it finds that one no more'], _namesGiven: ['anew', 'none: which names a person gave it once is not known here'],
  _autoResume: ['read', "a person's word for it on going on by itself: the per-conversation settings of the user state; none there, the instance's"],
  _savedAtStart: ['read', 'what is saved with it now, by the per-conversation settings of the user state: its Restart compares with that'],
  _openedMode: ['read', 'the kept record of its last window, before a live window that shows it takes that record away; none there, not known'],
  // written for it
  backendSessionId: ['anew', 'its id'], claudeSessionId: ['anew', 'its id'], _nobody: ['anew', 'null: the window is a conversation again'], _fronts: ['stays', 'which conversation was in front from when on: written beside this, for what each of them left running (src/older-in-place.js ⑤)'], _home: ['anew', 'what was put by of the one before it, or as it stands where that was done already'],
  _begunNot: ['anew', 'it was there before this window'], _permissionMode: ['anew', 'the mode that its first message names: the program is in that one, and a Restart is no wider'],
  _argsLeftOut: ['anew', "yes: a Restart names that mode, and the instance's arguments lay no other one over it"], _toolPick: ['anew', "the run's, and beside it what it refuses though this conversation may use it: a Restart goes on without those"],
  // none of the one before it, nor of what the window's start gave
  _poolPin: ['none', "the account stays the one this terminal runs on; a pool member that a person pinned THIS conversation to stands in its saved settings, and its next Resume goes by it"],
  _poolMark: ['none', 'no conversation of Claude has one: only a program whose conversations stay on one account does'],
  _msgReachability: ['none', 'kept in the record of the window that widened it alone, so it begins at «inherit»'],
  _picks: ['anew', 'nothing is owed: what it has is saved'], _birthBind: ['none', "its groups are its own: this window's start owes it none"], _initialGroupId: ['none', "the groups the window was opened into are not its own, nor its next one's"],
  _initialGroupIds: ['none', "the groups the window was opened into are not its own, nor its next one's"], _startGave: ['none', 'the name stated for the start was for another one'], _ticked: ['none', 'what a person ticked at the start was for another one'],
  _ticksHere: ['none', 'what a person ticked at the start was for another one'], _begunId: ['none', 'it did not begin here'], _bornHere: ['none', 'it did not begin here'], _forkSourceId: ['none', 'whose branch it is says its own file'], forkedFrom: ['none', 'whose branch it is says its own file'],
  _nextWaits: ['none', 'somebody has spoken to it'], _nameAsk: ['none', 'an older one is asked for no name'], _beforePlan: ['none', 'what the run was in before a plan of the one before it'],
  // the window's
  _letGoThreads: ['stays', 'as the let-go of the one before it left them, less this one itself'], _letGoAt: ['stays', 'the moment that one was left: what is made under the window\'s name from then on is this one\'s'], _letGoOlder: ['stays', 'was that one older than the window'],
  _browserWent: ['stays', 'no browser goes along with it: its own is found at its first use, by its id'], _startAs: ['stays', 'how the window was opened: what a Restart of a window that is nobody begins anew'],
};
/** …AND WHAT IS PUT BY OF THE ONE BEFORE IT, in the record too (`home`), and laid back when the program returns to that one: the record's names of what its let-go leaves in place, for a clear would give it on, and of the run's what the
 *  first message of the older one changed */
const HOME_KEEPS = Object.freeze(['taskId', 'taskIds', 'startOwes', 'startGave', 'picks', 'ticked', 'ticksHere', 'poolPin', 'autoResume', 'openedMode', 'savedAtStart', 'permissionMode', 'beforePlan', 'argsLeftOut', 'toolPick']);

const SIDES = Object.keys(FIELDS);
const SIDE_OF = new Map();
for (const side of SIDES) for (const f of [...FIELDS[side], ...PLAIN[side]]) if (!SIDE_OF.has(f)) SIDE_OF.set(f, side);

/** The side of a live field (or a plain name) → one of SIDES, or null: it is in no list. */
const sideOf = (field) => SIDE_OF.get(field) || null;
/** What becomes of a live field at an own next conversation → a word of the head, or null. `chat`: of a chat's window (…'running': what still runs stays, the rest is emptied). */
const nextOf = (field, { chat = false } = {}) => (chat && Object.hasOwn(CHAT, field) ? CHAT[field][0] : Object.hasOwn(NEXT, field) ? NEXT[field][0] : (chat && CHAT_SIDE[sideOf(field)]) || SIDE_NEXT[sideOf(field)] || null);
/** The record's name → {side, next, field}: its live field's own answer, or its row in RECORD_ONLY; null = in no list. */
function recordOf(name, { chat = false } = {}) {
  if (Object.hasOwn(RECORD, name)) { const field = RECORD[name]; return { side: sideOf(field), next: nextOf(field, { chat }), field }; }
  if (Object.hasOwn(RECORD_ONLY, name)) { const [side, next] = RECORD_ONLY[name]; return { side, next: (chat && Object.hasOwn(CHAT_RECORD, name) && CHAT_RECORD[name]) || next, field: null }; }
  return null;
}

module.exports = { SIDES, FIELDS, PLAIN, SIDE_NEXT, NEXT, CHAT_SIDE, CHAT, CHAT_RECORD, RECORD, RECORD_ONLY, OLDER, HOME_KEEPS, sideOf, nextOf, recordOf };
