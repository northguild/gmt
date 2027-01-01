# Slice 4: check on CI

Read [index.md](index.md) first. **Each step below needs the owner's word: a push, then a workflow run.** The implementing
agent prepares slices 1 and 2, says the branch is ready, and stops.

## Steps

1. The owner commits and pushes the branch, or tells the agent to.
2. With his word, dispatch the workflow on the branch, with every `force_*` input at its default:

   ```sh
   gh workflow run temporal-oracle.yml --ref chore/696-canary-findings-temporal-oracle
   ```

   A run on a branch files nothing: issues are written only from `main` (the workflow's header comment). #696 stays as it
   is, and the job summary lists what the run would have filed.
3. Read the `webkit-macos`, `webkit` and `firefox` legs, both passes.

## What must be true

| Leg | Expected |
| --- | --- |
| `webkit-macos`, native pass | `boundedChildIsolation.test.ts` passes. Both #696 rows pass in milliseconds. No untagged and no stale row |
| `webkit-macos`, native pass | The three § AJ rows still fail and are sorted to their tag |
| `webkit` (Linux) | The same. This is the first check of the new page on Linux WebKit |
| `firefox`, both passes | Every file that uses `runInBoundedChild` gives the result it gave in the last run on `main` |
| `chromium`, `node`, `node-next`, `bun` | No change |
| Each browser shard | Within the 18-minute pass limit, and not clearly slower than the last run on `main` |

One run is enough. The regression test causes the stall on purpose, so a pass does not depend on file order.

## If something fails

- **The isolation test stalls on a WebKit leg.** Closing the page did not end the worker there. Stop and report it with the
  leg's Playwright build. Do not raise the 5 s bound or tag the test.
- **A Firefox bounded file fails.** Compare its message with the draft's assumptions: the page is on the dev server's
  origin, and an error in the worker reaches `onerror`. Fix the harness; do not exclude the file.
- **Another Temporal test stalls, and the isolation test passes.** That is a second cause. It stays an untagged finding on
  the rolling issue, with the names of the files that ran before it.
