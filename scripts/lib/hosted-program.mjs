// A PROGRAM THE HOSTED RUN OWES A LEG (主开发 r15128, lane bl-ci). In hosted run 50957914090 the suite step's wrapper had lost the runner's
// environment: the one real turn (test-chat-e2e) held its sign-in, found no claude and SKIPPED in 118 ms, in a green job. Nothing of the
// chat pipe was measured, and nobody was told. So on the hosted runner a leg that was HANDED what it needs to start — the CI sign-in for
// the one real turn; the heavy job's sanction by name for test-claude-steer-chrome §A and test-claude-wrapper-queue §A — is owed its
// program: a program that is not there is a RED by name (as r1682 made it for the record oracle's pin), never a skip in a green job.
// Everywhere else the leg keeps the verdict it came with: a skip said by name. PURE; driven by test-home-verdict.
/** The hosted runner, by its own mark. */
export const onHostedRunner = (env) => String((env && env.GITHUB_ACTIONS) || '') === 'true';
/** `verdict` = { act: 'run' | 'skip' | 'red', why } of a leg that looked for its program; `owed` = what the run handed the leg, in words
 *  ('' = nothing). Only a skip of an owed leg on the hosted runner changes: it is red, and says both what was handed and what was not found. */
export function owedVerdict(verdict, { env = {}, owed = '' } = {}) {
  if (!verdict || verdict.act !== 'skip' || !owed || !onHostedRunner(env)) return verdict;
  return { act: 'red', why: `the hosted run handed this leg ${owed}, and its program is not there: ${verdict.why}` };
}
/** A leg that only READS the installed Claude (its bytes, never a start): each hosted job that runs suites installs the tree's pinned build
 *  before the first of them, and a failed install ends the job. So there the program is owed always; `found` = it is there. In that same run
 *  test-init-frame and test-stdout-registry lost 5 and 6 checks this way, in green jobs. */
export const pinnedBuildVerdict = (found, why, env) => owedVerdict({ act: found ? 'run' : 'skip', why }, { env, owed: "the tree's pinned Claude build, which its job installs" });
