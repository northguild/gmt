#!/usr/bin/env node
/**
 * CORE-81: files the canary issue. A thin shell around the pure decision in
 * `scripts/lib/canary-issues.mjs`: it reads the verdict files a canary wrote, applies the dry-run
 * force flags, asks the planner what to do and runs that through the GitHub CLI. One run files one
 * rolling issue per workflow: it opens, rewrites (with a comment) or closes it, and closes any
 * per-finding issue left open from the earlier shape.
 *
 *   node scripts/canary-report.mjs <temporal-oracle|leap-seconds|us-clock-watch|cldr-sweep>
 *        [--force-removable=<id>] [--force-mismatch] [--force-native-failure]
 *        [--force-swap-ready] [--force-leap-difference] [--force-us-clock-difference] [--force-cldr-miss] [--print]
 *        [--swap-skipped] [--node-next-skipped=<version>]
 *
 * Exit 0 when it reported (or had nothing to report), 1 when a `gh` call failed, 2 on a usage
 * error (nothing is filed), on `--force-removable` naming an id the check did not list (nothing is
 * filed), or on a force flag whose source did not run. A dry run never alters real behaviour, and a
 * canary that could not run is a finding: so that force is dropped, said so on stderr and in the
 * summary, and the real findings are filed as usual before the exit 2. `--print` writes the
 * summary and the planned actions to stdout and calls no `gh`.
 *
 * Issues are filed only from `main`. A run on another branch (`GITHUB_REF_NAME`) calls no `gh`
 * either: the job summary lists what it would have filed, so a branch or a dry-run dispatch can
 * be checked without touching the issues that the weekly runs comment on.
 *
 * `--node-next-skipped` names the Node version the `node` leg runs on, when the newest-Node job was
 * skipped for being that version. When the `node` leg ran on another version, the claim is wrong and
 * `node-next` is reported as could not run.
 *
 * Node built-ins only and no `Date`: the workflows run it with no install and no build. `gh`
 * authenticates from `GH_TOKEN`. The job summary goes to `$GITHUB_STEP_SUMMARY`, or to stdout when
 * that is unset.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { couldNotRunVerdict, VERDICT_FILES } from "./lib/canary-verdict.mjs";
import {
  CANARY_LABEL,
  COMPAT_LABEL,
  DRY_RUN_LABEL,
  ISSUE_TYPE,
  expectedSources,
  applyForce,
  foldedComment,
  planIssueActions,
} from "./lib/canary-issues.mjs";
import { summaryMarkdown } from "./lib/canary-summary.mjs";
import { execGh, messageOf } from "./lib/gh.mjs";
import { isVersion } from "./lib/release-order.mjs";

// fileURLToPath, not `.pathname`: see scripts/test-markers.mjs.
const ROOT = fileURLToPath(new URL("..", import.meta.url));

const USAGE =
  "Usage: node scripts/canary-report.mjs <temporal-oracle|leap-seconds|us-clock-watch|cldr-sweep> " +
  "[--force-removable=<id>] [--force-mismatch] [--force-native-failure] " +
  "[--force-swap-ready] [--swap-skipped] [--node-next-skipped=<version>] [--force-leap-difference] [--force-us-clock-difference] [--force-cldr-miss] [--print]";

/** Flags each workflow accepts besides `--print`. */
const FORCE_FLAGS = {
  "temporal-oracle": [
    "--force-removable=",
    "--force-mismatch",
    "--force-native-failure",
    "--force-swap-ready",
    "--swap-skipped",
    "--node-next-skipped=",
  ],
  "leap-seconds": ["--force-leap-difference"],
  "us-clock-watch": ["--force-us-clock-difference"],
  "cldr-sweep": ["--force-cldr-miss"],
};

/** What `gh label create` gets for each label the canaries use. Existing labels are never edited. */
const LABEL_SPECS = {
  [CANARY_LABEL]: {
    description: "Opened by a weekly canary workflow",
    color: "0e8a16",
  },
  [DRY_RUN_LABEL]: {
    description:
      "Opened by a forced dry run of a canary workflow; close once checked",
    color: "c5def5",
  },
  [COMPAT_LABEL]: {
    description:
      "GMT, a native Temporal engine and runtime data disagree; found by a canary",
    color: "5319e7",
  },
};

/**
 * @typedef {import("./lib/canary-issues.mjs").Force} Force
 * @typedef {import("./lib/canary-issues.mjs").Action} Action
 * @typedef {(args: string[], input?: string) => string} Gh  runs `gh` with args, returns stdout
 * @typedef {{ action: Action, ok: boolean, issue?: number, error?: string }} ActionResult
 */

/**
 * @param {string[]} argv  the arguments after `node scripts/canary-report.mjs`
 * @returns {{ ok: true, workflow: "temporal-oracle" | "leap-seconds" | "us-clock-watch" | "cldr-sweep", force: Force, print: boolean, swapSkipped?: true, nodeNextSkipped?: string }
 *   | { ok: false, error: string }}
 */
export function parseArgs(argv) {
  const args = argv.filter((a) => a !== "--");
  const fail = (/** @type {string} */ detail) => ({
    ok: /** @type {const} */ (false),
    error: `canary-report: ${detail}\n${USAGE}`,
  });
  const [workflow, ...flags] = args;
  if (
    workflow !== "temporal-oracle" &&
    workflow !== "leap-seconds" &&
    workflow !== "us-clock-watch" &&
    workflow !== "cldr-sweep"
  ) {
    return fail(
      workflow === undefined
        ? "no workflow given"
        : `unknown workflow: ${workflow}`,
    );
  }
  /** @type {Force} */
  const force = {};
  let print = false;
  let swapSkipped = false;
  let nodeNextSkipped;
  for (const flag of flags) {
    if (flag === "--print") {
      print = true;
    } else if (
      !FORCE_FLAGS[workflow].some((f) =>
        f.endsWith("=") ? flag.startsWith(f) : flag === f,
      )
    ) {
      return fail(`unknown flag for ${workflow}: ${flag}`);
    } else if (flag.startsWith("--force-removable=")) {
      // An empty value is no force: a scheduled run passes nothing, a dispatch an empty input.
      const id = flag.slice("--force-removable=".length);
      if (id !== "") force.removable = id;
    } else if (flag === "--force-mismatch") {
      force.mismatch = true;
    } else if (flag === "--force-native-failure") {
      force.nativeFailure = true;
    } else if (flag === "--force-swap-ready") {
      force.swapReady = true;
    } else if (flag === "--swap-skipped") {
      swapSkipped = true;
    } else if (flag.startsWith("--node-next-skipped=")) {
      // Only a version is a claim to skip: anything else leaves a missing verdict a finding.
      const version = flag.slice("--node-next-skipped=".length);
      if (isVersion(version)) nodeNextSkipped = version;
    } else if (flag === "--force-leap-difference") {
      force.leapDifference = true;
    } else if (flag === "--force-cldr-miss") {
      force.cldrMiss = true;
    } else {
      force.usClockDifference = true;
    }
  }
  return {
    ok: true,
    workflow,
    force,
    print,
    ...(swapSkipped && { swapSkipped }),
    ...(nodeNextSkipped !== undefined && { nodeNextSkipped }),
  };
}

/**
 * Creates each label in `needed` that the repository lacks. No `--force`: an existing label,
 * `temporal-compat` included, is never edited.
 * @param {Gh} gh
 * @param {string[]} needed
 */
export function ensureLabels(gh, needed) {
  const existing = new Set(
    JSON.parse(gh(["label", "list", "--json", "name", "--limit", "1000"])).map(
      (/** @type {{ name: string }} */ label) => label.name.toLowerCase(),
    ),
  );
  for (const name of needed) {
    // GitHub label names ignore case: `Canary` already exists as `canary`.
    if (existing.has(name.toLowerCase())) continue;
    const spec =
      /** @type {Record<string, { description: string, color: string }>} */ (
        LABEL_SPECS
      )[name];
    const args = ["label", "create", name];
    if (spec)
      args.push("--description", spec.description, "--color", spec.color);
    gh(args);
  }
}

/**
 * @param {Gh} gh
 * @returns {{ number: number, url: string, body: string, labels: { name: string }[] }[]}
 */
export function listOpenCanaryIssues(gh) {
  return JSON.parse(
    gh([
      "issue",
      "list",
      "--label",
      CANARY_LABEL,
      "--state",
      "open",
      "--limit",
      "1000",
      "--json",
      "number,url,body,labels",
    ]),
  );
}

/**
 * Runs every action in order. A failed call is recorded and the next action still runs; an action
 * already run stays done, and the next run plans from what is open then. A folded issue is closed
 * with a pointer to its group's rolling issue, so it waits for that issue's number: the one just
 * opened, or the one just rewritten. If the rolling issue was not filed, the folded issue stays
 * open.
 * @param {Gh} gh
 * @param {Action[]} actions
 * @returns {ActionResult[]}
 */
export function runActions(gh, actions) {
  /** @type {Map<string, number>} */
  const rolling = new Map();
  return actions.map((action) => {
    try {
      if (action.kind === "comment") {
        gh(
          ["issue", "comment", String(action.issue), "--body-file", "-"],
          action.body,
        );
        return { action, ok: true, issue: action.issue };
      }
      if (action.kind === "edit") {
        gh(
          [
            "issue",
            "edit",
            String(action.issue),
            "--title",
            action.title,
            ...action.labels.flatMap((label) => ["--add-label", label]),
            ...action.removeLabels.flatMap((label) => [
              "--remove-label",
              label,
            ]),
            "--body-file",
            "-",
          ],
          action.body,
        );
        rolling.set(action.key, action.issue);
        return { action, ok: true, issue: action.issue };
      }
      if (action.kind === "close") {
        const target = rolling.get(action.key);
        if (action.reason === "folded" && target === undefined) {
          return {
            action,
            ok: false,
            error: `the rolling issue was not filed, so #${action.issue} stays open`,
          };
        }
        gh([
          "issue",
          "close",
          String(action.issue),
          "--reason",
          action.reason === "clean" ? "completed" : "not planned",
          "--comment",
          action.reason === "clean"
            ? action.body
            : foldedComment(/** @type {number} */ (target)),
        ]);
        return { action, ok: true, issue: action.issue };
      }
      const output = gh(
        [
          "issue",
          "create",
          "--title",
          action.title,
          "--type",
          ISSUE_TYPE,
          ...action.labels.flatMap((label) => ["--label", label]),
          "--body-file",
          "-",
        ],
        action.body,
      );
      // `gh issue create` prints the new issue's URL; the number is its last path segment.
      const number = /\/(\d+)\s*$/.exec(output)?.[1];
      if (number === undefined) {
        return {
          action,
          ok: false,
          error: `could not read the new issue number from gh's output: ${output.trim()}`,
        };
      }
      rolling.set(action.key, Number(number));
      return { action, ok: true, issue: Number(number) };
    } catch (error) {
      return { action, ok: false, error: messageOf(error) };
    }
  });
}

/**
 * A failed action in words, for stderr.
 * @param {Action} action
 */
function describeAction(action) {
  switch (action.kind) {
    case "open":
      return `open "${action.title}"`;
    case "edit":
      return `rewrite #${action.issue}`;
    case "comment":
      return `comment on #${action.issue}`;
    default:
      return `close #${action.issue}`;
  }
}

/**
 * The real `gh`: no shell, body on stdin, stderr kept as the error message. `maxBuffer` is 64 MiB
 * because Node's 1 MiB default would fail `gh issue list --limit 1000` (bodies included) once the
 * open issues are large enough, and that failure would stop any issue being filed.
 * @type {Gh}
 */
export function realGh(args, input) {
  return execGh(args, { input, maxBuffer: 64 * 1024 * 1024 });
}

/**
 * The verdict file of each source the workflow reads: a missing file is `null`, an unreadable one
 * a could-not-run verdict.
 * @param {string} root
 * @param {"temporal-oracle" | "leap-seconds" | "us-clock-watch" | "cldr-sweep"} workflow
 * @param {boolean} swapSkipped  the swap legs were skipped on purpose: their files are not read
 * @param {string} [nodeNextSkipped]  likewise for the `node-next` leg: the version it was skipped for
 */
function readVerdicts(root, workflow, swapSkipped, nodeNextSkipped) {
  /** @type {Record<string, any>} */
  const verdicts = {};
  for (const source of expectedSources(
    workflow,
    swapSkipped,
    nodeNextSkipped,
  )) {
    const unreadable = (/** @type {string} */ why) =>
      couldNotRunVerdict(source, `unreadable verdict: ${why}`);
    let text;
    try {
      text = readFileSync(
        join(
          root,
          /** @type {Record<string, string>} */ (VERDICT_FILES)[source],
        ),
        "utf8",
      );
    } catch (error) {
      verdicts[source] =
        /** @type {any} */ (error)?.code === "ENOENT"
          ? null
          : unreadable(messageOf(error));
      continue;
    }
    try {
      const parsed = JSON.parse(text);
      verdicts[source] =
        parsed !== null &&
        typeof parsed === "object" &&
        typeof parsed.status === "string"
          ? parsed
          : unreadable("not a verdict object");
    } catch (error) {
      verdicts[source] = unreadable(messageOf(error));
    }
  }
  return verdicts;
}

/**
 * The version `node-next` was skipped for, once the `node` leg's own verdict has been read: a leg
 * that ran on another version disproves the skip, and `node-next` then could not run.
 * @param {Record<string, any>} verdicts  gains the `node-next` verdict when the skip is dropped
 * @param {string | undefined} claimed
 * @returns {string | undefined}
 */
function checkNodeNextSkip(verdicts, claimed) {
  const node = verdicts["native-suite-node"];
  if (claimed === undefined || node?.status !== "ran") return claimed;
  if (node.runtime.node === claimed) return claimed;
  verdicts["native-suite-node-next"] = couldNotRunVerdict(
    "native-suite-node-next",
    `node-next was skipped for Node ${claimed}, but node ran ${node.runtime.node}`,
  );
  return undefined;
}

/**
 * Runs the reporter; returns the exit code.
 * @param {string[]} argv
 * @param {{ root: string, env: Record<string, string | undefined>, gh: Gh,
 *           stdout: (text: string) => void, stderr: (text: string) => void }} io
 * @returns {number}
 */
export function main(argv, { root, env, gh, stdout, stderr }) {
  const parsed = parseArgs(argv);
  if (!parsed.ok) {
    stderr(`${parsed.error}\n`);
    return 2;
  }
  const { workflow, force, print } = parsed;
  const swapSkipped = parsed.swapSkipped === true;
  const verdicts = readVerdicts(
    root,
    workflow,
    swapSkipped,
    parsed.nodeNextSkipped,
  );
  const nodeNextSkipped = checkNodeNextSkip(verdicts, parsed.nodeNextSkipped);

  /** @param {string} text */
  const emitSummary = (text) => {
    if (!print && env.GITHUB_STEP_SUMMARY) {
      appendFileSync(env.GITHUB_STEP_SUMMARY, text);
    } else {
      stdout(text);
    }
  };

  /** @type {Record<string, any>} */
  let forced;
  /** @type {{ flag: string, reason: string }[]} */
  let skipped;
  try {
    ({ verdicts: forced, skipped } = applyForce(verdicts, force));
  } catch (error) {
    stderr(`canary-report: ${messageOf(error)}\n`);
    emitSummary(
      summaryMarkdown(
        workflow,
        verdicts,
        force,
        null,
        messageOf(error),
        [],
        swapSkipped,
        nodeNextSkipped,
      ),
    );
    return 2;
  }
  for (const { flag, reason } of skipped) {
    stderr(`canary-report: ${flag} not applied: ${reason}\n`);
  }
  // A force with nothing to force against is still a usage problem to see, so it exits 2 once the
  // real findings are filed.
  const skippedCode = skipped.length > 0 ? 2 : 0;

  const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = env;
  const runUrl =
    GITHUB_SERVER_URL && GITHUB_REPOSITORY && GITHUB_RUN_ID
      ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
      : "(local run)";
  const context = { workflow, runUrl, swapSkipped, nodeNextSkipped };

  const branch = env.GITHUB_REF_NAME;
  if (!print && branch !== undefined && branch !== "main") {
    const planned = planIssueActions(forced, [], context);
    const reason =
      planned.length === 0
        ? `this run is on ${branch}; issues are filed only from main, and there was nothing to file.`
        : `this run is on ${branch}; issues are filed only from main. It would have filed: ${planned
            .map((a) => (a.kind === "open" ? a.title : a.key))
            .join("; ")}.`;
    emitSummary(
      summaryMarkdown(
        workflow,
        verdicts,
        force,
        null,
        reason,
        skipped,
        swapSkipped,
        nodeNextSkipped,
      ),
    );
    stdout(`${JSON.stringify(planned, null, 2)}\n`);
    return skippedCode;
  }

  if (print) {
    emitSummary(
      summaryMarkdown(
        workflow,
        verdicts,
        force,
        null,
        undefined,
        skipped,
        swapSkipped,
        nodeNextSkipped,
      ),
    );
    stdout(
      `${JSON.stringify(planIssueActions(forced, [], context), null, 2)}\n`,
    );
    return skippedCode;
  }

  /** @type {ActionResult[] | null} */
  let results = null;
  /** @type {string | undefined} */
  let notFiledReason;
  let code = skippedCode;
  try {
    // With no open issues a run that has findings plans as `open`, so this names every label that
    // could be needed. The open issues are listed on every run: a clean run closes them.
    const labels = new Set([CANARY_LABEL]);
    const planned = planIssueActions(forced, [], context);
    for (const action of planned) {
      if (action.kind === "open") action.labels.forEach((l) => labels.add(l));
    }
    if (planned.length > 0) ensureLabels(gh, [...labels]);
    const openIssues = listOpenCanaryIssues(gh);
    results = runActions(gh, planIssueActions(forced, openIssues, context));
    for (const { action, ok, error } of results) {
      if (ok) continue;
      code = 1;
      stderr(`canary-report: failed to ${describeAction(action)}: ${error}\n`);
    }
  } catch (error) {
    // Labels or the issue list failed: nothing was filed.
    code = 1;
    notFiledReason = `gh failed: ${messageOf(error)}`;
    stderr(`canary-report: ${notFiledReason}\n`);
  } finally {
    emitSummary(
      summaryMarkdown(
        workflow,
        verdicts,
        force,
        results,
        notFiledReason,
        skipped,
        swapSkipped,
        nodeNextSkipped,
      ),
    );
  }
  return code;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = main(process.argv.slice(2), {
    root: ROOT,
    env: process.env,
    gh: realGh,
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  });
}
