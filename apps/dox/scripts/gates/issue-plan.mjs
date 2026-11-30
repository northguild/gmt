/**
 * The pure decision behind the weekly gate issue. The summaries the sweep legs wrote and the
 * open `dox-gate` issues go in; a list of `open` / `edit` / `comment` / `close` actions comes out.
 * Nothing here reads a file, the network, the process or the clock, so the whole rule set is
 * tested offline (`issue-plan.test.ts`). It follows `scripts/lib/canary-issues.mjs`; the `gh`
 * shell is `file-issues.mjs`.
 *
 * One scheduled run files one issue. Each group keeps at most one open "rolling" issue, which
 * carries the label `dox-gate` and, as its body's first line, a hidden marker naming the group:
 * `weekly` for real findings, `dry-run` for the one synthetic finding of a forced dry run, so a
 * dry run never touches the real issue. A failing run rewrites that issue (title and body) with
 * every finding of the run, one section each, and adds a comment saying the run still fails and
 * how many findings it held now and before. With no such issue open, the run opens it. A clean
 * run closes the weekly one; the dry-run one is closed by a person. An open issue from the
 * earlier one-issue-per-finding shape (marker `key="..."`: per-finding and flood issues) is
 * closed as folded in, or as clean. Dry-run legacy issues are left alone.
 *
 * A finding is `<gate>:<rule>:<page>:<target>`, the target being the element's identity key
 * (`lib/element-identity.mjs`: scope, role and accessible name); browsers, widths and themes are
 * not in it, so one section lists every place the finding was seen. Only `FAIL` rows count:
 * `FLAKY` is listed in the step summary (`flakyRows`) and never filed. A leg with no readable
 * `summary.json` is sorted by its sweep job (`missingSummary`): one whose `SUMMARY_STEP` passed
 * wrote the file and lost it on the way, and joins the one `not-uploaded` section; any other
 * gets a `could-not-run` section. A leg whose runner stopped at its `--deadline` (rows marked
 * `outOfTime`) gets an `out-of-time` section with every gate's minutes; the structured findings
 * it reached before the deadline still count. Any other `FAIL` row with no structured finding
 * gets an `unstructured` section with its log tail.
 */

/** The one label every gate issue carries, and the one the open-issue query filters on. */
export const GATE_LABEL = "dox-gate";
/** Label of the issue a dry run files, besides `dox-gate`. */
export const DRY_RUN_LABEL = "dox-gate-dry-run";
/** The summary row the WebKit leg adds for the `*.browser.test.ts` files; it has no structured findings. */
export const BROWSER_TESTS_ROW = "browser-tests";

/**
 * Names in `.github/workflows/dox-gates-weekly.yml` that the report reads or points at. A test
 * checks the workflow still has each one.
 */
/** The leg step that passes only when the runner left a readable summary.json. */
export const SUMMARY_STEP = "Check the summary was written";
/** The leg step that uploads the summary. */
export const UPLOAD_STEP = "Upload the findings";
/** The report step that downloads every leg's summary. */
export const DOWNLOAD_STEP = "Download the findings";
/** The key of the one issue for every leg whose summary was written but never reached the report. */
export const NOT_UPLOADED_KEY = "dox-gate:not-uploaded:all:";

/** GitHub rejects an issue body or comment longer than this many characters. */
export const BODY_LIMIT = 65_536;
/** What `fitBody` allows the text after the marker line, leaving room for the marker and the cut note. */
export const BODY_BUDGET = 60_000;
/** Rows a body or comment tables, so a sweep-wide failure cannot push a body past GitHub's limit. */
export const TABLE_ROWS = 40;
/** Example targets a group row names. */
const EXAMPLES = 3;
const EXAMPLE_CHARS = 100;
/** Days the workflow keeps a leg's uploaded findings. */
const ARTIFACT_DAYS = 14;
const MESSAGE_CHARS = 600;
const LOG_LINES = 10;

/**
 * @typedef {{
 *   kind?: string, gate: string, rule: string, page: string, target: string, selector?: string,
 *   browser?: string, width?: number, theme?: string | null, message?: string,
 * }} Finding
 * @typedef {{
 *   id: string, status: string, detail?: string, findings?: Finding[], logTail?: string[],
 *   durationMs?: number, outOfTime?: boolean,
 * }} Row
 * @typedef {{ status: string, rows: Row[], deadlineMinutes?: number | null }} Summary
 * @typedef {{ name: string, conclusion: string | null }} Step
 * @typedef {{ conclusion: string | null, steps: Step[] }} Job
 * @typedef {{ leg: string, summary: Summary | null, job?: Job | null }} LegSummary
 *   `summary` null: no readable `summary.json` reached the report. `job` is the leg's sweep job
 *   from the run's job list; absent or null when that list could not be read or lacks the leg.
 * @typedef {{ number: number, title?: string, body: string, labels: { name: string }[] }} OpenIssue
 * @typedef {{ runUrl: string, sha: string, runId?: string, dryRun?: boolean }} Context
 * @typedef {{ kind: "open", group: string, title: string, labels: string[], body: string }
 *   | { kind: "edit", group: string, issue: number, title: string, body: string }
 *   | { kind: "comment", group: string, issue: number, body: string }
 *   | { kind: "close", group: string, issue: number, body: string }} Action
 * @typedef {{ title: string, section: string }} Planned
 */

/** Collapses every run of whitespace to one space and trims. */
export function collapse(text) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The key of a structured finding.
 * @param {Finding} f
 */
export function keyOf(f) {
  return `${f.gate}:${f.rule}:${f.page}:${f.target}`;
}

/** The first line a rolling issue's body starts with; `group` is `weekly` or `dry-run`. */
export function rollingMarker(group) {
  return `<!-- dox-gate rolling="${group}" -->`;
}

/** Start of the first line of an issue from the one-issue-per-finding shape. */
const LEGACY_PREFIX = '<!-- dox-gate key="';

/** GFM table cell: `|` escaped, line breaks turned into a space. */
function cell(value) {
  return String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r\n?|\n/g, " ");
}

/** A table cell as a code span (a backtick cannot appear inside one, so it becomes `'`). */
function codeCell(value) {
  return `\`${cell(value).replace(/`/g, "'")}\``;
}

function table(header, rows) {
  const shown = rows.slice(0, TABLE_ROWS);
  const lines = [
    `| ${header.join(" | ")} |`,
    `| ${header.map(() => "---").join(" | ")} |`,
    ...shown.map((r) => `| ${r.join(" | ")} |`),
  ];
  if (rows.length > shown.length) {
    lines.push("", `(${rows.length - shown.length} more places not listed)`);
  }
  return lines.join("\n");
}

/**
 * `text` within `BODY_BUDGET` characters. Longer text is cut after the last whole line that fits,
 * or mid-line when it has no line break, and a note says how many lines went.
 * @param {string} text
 */
export function fitBody(text) {
  if (text.length <= BODY_BUDGET) return text;
  let kept = text.slice(0, BODY_BUDGET - 100);
  const cut = kept.lastIndexOf("\n");
  if (cut > 0) kept = kept.slice(0, cut);
  let rest = text.slice(kept.length);
  if (rest.startsWith("\n")) rest = rest.slice(1);
  const lines = rest.split("\n").length;
  return `${kept}\n… ${lines} more lines; full list in the run's artifacts.`;
}

const browserOfLeg = (leg) => leg.split("-")[0];

/**
 * Why a leg's summary never reached the report. `SUMMARY_STEP` passing means the runner wrote it,
 * so the upload or the download lost it: that is `not-uploaded`. Anything else is `could-not-run`,
 * described by how the job ended and the first step that did not succeed.
 * @param {string} leg
 * @param {Job | null | undefined} job
 * @returns {{ key: string, rule: string, page: string, message: string }}
 */
export function missingSummary(leg, job) {
  if (
    job?.steps.some(
      (s) => s.name === SUMMARY_STEP && s.conclusion === "success",
    )
  ) {
    return {
      key: NOT_UPLOADED_KEY,
      rule: "not-uploaded",
      page: "all",
      message: `These legs ran and wrote summary.json, but no readable copy reached the report job, so their findings were not filed. The gates did not cause this: look at each leg's \`${UPLOAD_STEP}\` step, the report's \`${DOWNLOAD_STEP}\` step and the run's artifacts.`,
    };
  }
  let message;
  if (!job) {
    message = `No readable summary.json reached the report from the ${leg} leg, and the run's job list did not say how the leg ended. It may have crashed, timed out or been cancelled, or it may have run and lost its upload. Open the leg's log in the run.`;
  } else {
    const first = job.steps.find(
      (s) => s.conclusion !== "success" && s.conclusion !== "skipped",
    );
    const step = first
      ? `; the first step that did not succeed is \`${first.name}\` (\`${first.conclusion ?? "unfinished"}\`)`
      : "";
    message = `The ${leg} leg did not finish: its gates runner wrote no summary.json. Its job ended \`${job.conclusion ?? "unfinished"}\`${step}. Open the leg's log in the run.`;
  }
  return {
    key: `dox-gate:could-not-run:${leg}`,
    rule: "could-not-run",
    page: leg,
    message,
  };
}

/**
 * The issue for a leg whose runner reached its `--deadline`: which gate it stopped, which it never
 * ran, and the minutes each gate took, so the leg can be split or a slow gate found.
 * @param {string} leg
 * @param {Summary} summary
 * @returns {{ key: string, rule: string, page: string, message: string }}
 */
export function ranOutOfTime(leg, summary) {
  const rows = summary.rows ?? [];
  const minutes = (ms) =>
    ms === undefined ? "-" : String(Math.round(ms / 60_000));
  const deadline = summary.deadlineMinutes
    ? `its ${summary.deadlineMinutes}-minute deadline`
    : "its deadline";
  const gates = table(
    ["Gate", "Status", "Minutes", "Detail"],
    rows.map((r) => [
      cell(r.id),
      cell(r.status),
      minutes(r.durationMs),
      cell(r.detail ?? ""),
    ]),
  );
  return {
    key: `dox-gate:out-of-time:${leg}`,
    rule: "out-of-time",
    page: leg,
    message: `The ${leg} leg reached ${deadline} before every gate finished. The runner stopped the gate in flight and did not run the gates after it, so their pages went unchecked. Split the leg's work (more shards, or a slow gate made faster) so it fits.\n\n${gates}`,
  };
}

/**
 * Every finding the legs reported, one entry per key, with every place it was seen.
 * @param {LegSummary[]} legs
 * @returns {{ key: string, gate: string, rule: string, page: string, target?: string, selector: string,
 *   message: string, tail: string[], places: { leg: string, browser: string, width: string,
 *   theme: string }[] }[]}
 */
export function collect(legs) {
  /** @type {Map<string, any>} */
  const byKey = new Map();
  const add = (key, base, place) => {
    const entry = byKey.get(key) ?? { key, ...base, places: [] };
    if (
      !entry.places.some((p) =>
        Object.keys(place).every((k) => p[k] === place[k]),
      )
    ) {
      entry.places.push(place);
    }
    byKey.set(key, entry);
  };
  for (const { leg, summary, job } of legs) {
    if (!summary) {
      const { key, rule, page, message } = missingSummary(leg, job);
      add(
        key,
        { gate: "dox-gate", rule, page, selector: "", message, tail: [] },
        { leg, browser: browserOfLeg(leg), width: "", theme: "" },
      );
      continue;
    }
    if ((summary.rows ?? []).some((r) => r.outOfTime)) {
      const { key, rule, page, message } = ranOutOfTime(leg, summary);
      add(
        key,
        { gate: "dox-gate", rule, page, selector: "", message, tail: [] },
        { leg, browser: browserOfLeg(leg), width: "", theme: "" },
      );
    }
    for (const row of summary.rows ?? []) {
      if (row.status !== "FAIL") continue;
      const structured = (row.findings ?? []).filter((f) => f.rule && f.page);
      if (structured.length === 0 && row.outOfTime) continue;
      if (structured.length === 0) {
        add(
          `${row.id}:unstructured:all:`,
          {
            gate: row.id,
            rule: "unstructured",
            page: "all",
            selector: "",
            message: `The gate failed with no structured finding (${row.detail ?? "no detail"}).`,
            tail: row.logTail ?? [],
          },
          { leg, browser: browserOfLeg(leg), width: "", theme: "" },
        );
        continue;
      }
      for (const f of structured) {
        add(
          keyOf(f),
          {
            gate: f.gate ?? row.id,
            rule: f.rule,
            page: f.page,
            target: f.target,
            selector: collapse(f.selector),
            message: collapse(f.message).slice(0, MESSAGE_CHARS),
            tail: [],
          },
          {
            leg,
            browser: f.browser ?? browserOfLeg(leg),
            width: f.width === undefined ? "" : String(f.width),
            theme: f.theme ?? "",
          },
        );
      }
    }
  }
  return [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * The `FLAKY` rows (failed, passed on the retry), for the step summary. Never filed.
 * @param {LegSummary[]} legs
 * @returns {{ leg: string, gate: string, detail: string }[]}
 */
export function flakyRows(legs) {
  return legs.flatMap(({ leg, summary }) =>
    (summary?.rows ?? [])
      .filter((r) => r.status === "FLAKY")
      .map((r) => ({ leg, gate: r.id, detail: r.detail ?? "" })),
  );
}

/** The command that reproduces a finding on one machine. */
function reproduce(entry) {
  if (entry.gate === BROWSER_TESTS_ROW) {
    return "DOX_BROWSERS=webkit pnpm --filter dox exec vitest run --config vitest.browser.config.ts";
  }
  const browser = entry.places[0]?.browser ?? "chromium";
  const pages = entry.page === "all" ? "" : ` --pages ${entry.page}`;
  return `pnpm --filter dox gates --only ${entry.gate}${pages} --browsers ${browser}`;
}

function placesTable(entry) {
  return table(
    ["Leg", "Browser", "Width", "Theme"],
    entry.places.map((p) => [
      cell(p.leg),
      cell(p.browser),
      cell(p.width || "-"),
      cell(p.theme || "-"),
    ]),
  );
}

/**
 * @param {ReturnType<typeof collect>[number]} entry
 * @returns {Planned}
 */
function planned(entry) {
  const ofLegs = entry.gate === "dox-gate";
  const title =
    entry.rule === "could-not-run"
      ? `Dox weekly could not run the ${entry.page} leg`
      : entry.rule === "not-uploaded"
        ? "Dox weekly: leg findings did not reach the report"
        : entry.rule === "out-of-time"
          ? `Dox weekly: the ${entry.page} leg ran out of time`
          : entry.gate === BROWSER_TESTS_ROW && entry.rule === "unstructured"
            ? "Browser tests fail in WebKit"
            : `Dox gate: ${entry.rule} on ${entry.page} (${entry.gate})`;
  const tail =
    entry.tail.length > 0
      ? `\n\nLog tail:\n\n\`\`\`text\n${entry.tail
          .slice(-LOG_LINES)
          .join("\n")
          .replace(/```/g, "'''")}\n\`\`\``
      : "";
  const selector = `${entry.target ? `\n\nTarget: ${codeCell(entry.target)}` : ""}${
    entry.selector ? `\n\nSelector: ${codeCell(entry.selector)}` : ""
  }`;
  const repro = ofLegs
    ? ""
    : `\n\nReproduce:\n\n\`\`\`bash\n${reproduce(entry)}\n\`\`\``;
  return {
    title,
    section: `### ${title}\n\n${entry.message}${selector}${tail}\n\n${placesTable(entry)}${repro}`,
  };
}

/** The synthetic finding of a dry run. */
function dryRunEntry() {
  return {
    key: "dry-run:synthetic:/:body",
    gate: "dry-run",
    rule: "synthetic",
    page: "/",
    target: "page",
    selector: "body",
    message:
      "**Dry run.** Forced by a manual dispatch (force_finding); nothing here is a real finding. Close this issue once checked.",
    tail: [],
    places: [
      { leg: "dry-run", browser: "chromium", width: "1440", theme: "dark" },
    ],
  };
}

/**
 * The findings grouped by gate, rule and page, largest group first.
 * @param {ReturnType<typeof collect>} entries
 */
function groupsOf(entries) {
  /** @type {Map<string, { key: string, count: number, browsers: Set<string>, widths: Set<string>, targets: string[] }>} */
  const byGroup = new Map();
  for (const e of entries) {
    const key = `${e.gate}:${e.rule}:${e.page}`;
    const g = byGroup.get(key) ?? {
      key,
      count: 0,
      browsers: new Set(),
      widths: new Set(),
      targets: [],
    };
    g.count++;
    for (const p of e.places) {
      if (p.browser) g.browsers.add(p.browser);
      if (p.width) g.widths.add(p.width);
    }
    const target = e.target ?? e.selector;
    if (target && g.targets.length < EXAMPLES) g.targets.push(target);
    byGroup.set(key, g);
  }
  return [...byGroup.values()].sort(
    (a, b) => b.count - a.count || a.key.localeCompare(b.key),
  );
}

const sorted = (set) =>
  [...set].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

/** The groups table: `TABLE_ROWS` groups, then a count of the rest. */
function groupsTable(groups) {
  const rows = groups
    .slice(0, TABLE_ROWS)
    .map(
      (g) =>
        `| ${codeCell(g.key)} | ${g.count} | ${cell(sorted(g.browsers).join(", ") || "-")} | ${cell(sorted(g.widths).join(", ") || "-")} | ${g.targets.map((t) => codeCell(t.slice(0, EXAMPLE_CHARS))).join(" ")} |`,
    );
  const lines = [
    "| Group | Count | Browsers | Widths | Examples |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
  ];
  if (groups.length > TABLE_ROWS) {
    lines.push("", `(${groups.length - TABLE_ROWS} more groups not listed)`);
  }
  return lines.join("\n");
}

/** Where the full list lives: each leg's uploaded findings, kept for `ARTIFACT_DAYS` days. */
function artifactLine(legs, context) {
  const names = legs
    .map(
      (l) =>
        `\`dox-gates-${l.leg}${context.runId ? `-${context.runId}` : ""}\``,
    )
    .join(", ");
  return `Full findings: the run's artifacts ${names} (kept ${ARTIFACT_DAYS} days).`;
}

/** Where the rolling issues of each group differ. */
const GROUPS = {
  weekly: { labels: [GATE_LABEL], titlePrefix: "" },
  "dry-run": { labels: [DRY_RUN_LABEL, GATE_LABEL], titlePrefix: "[dry run] " },
};

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The failure count a rolling issue's title holds, or null when the title has none. */
function countOf(title) {
  const m = /Dox gates: (\d+) failures?\b/.exec(title ?? "");
  return m ? Number(m[1]) : null;
}

const hasLabel = (issue, name) => issue.labels?.some((l) => l.name === name);
const firstLine = (issue) => (issue.body ?? "").split("\n", 1)[0].trim();

/**
 * The open rolling issues of `group`, lowest number first: they carry the `dox-gate` label and the
 * group's marker alone on the body's first line. A marker on line 2 does not count.
 * @param {OpenIssue[]} openIssues
 * @param {string} group
 */
function rollingIssues(openIssues, group) {
  return openIssues
    .filter(
      (i) => hasLabel(i, GATE_LABEL) && firstLine(i) === rollingMarker(group),
    )
    .sort((a, b) => a.number - b.number);
}

/** Open issues of the one-issue-per-finding shape; dry-run ones are left to a person. */
function legacyIssues(openIssues) {
  return openIssues
    .filter(
      (i) =>
        hasLabel(i, GATE_LABEL) &&
        !hasLabel(i, DRY_RUN_LABEL) &&
        firstLine(i).startsWith(LEGACY_PREFIX),
    )
    .sort((a, b) => a.number - b.number);
}

/**
 * The rolling issue's title and body for one run's findings. The table comes before the sections,
 * so `fitBody` cuts sections first.
 * @param {string} group
 * @param {ReturnType<typeof collect>} entries
 * @param {LegSummary[]} legs
 * @param {Context} context
 */
function rollingText(group, entries, legs, context) {
  const groups = groupsOf(entries);
  const title = `${GROUPS[group].titlePrefix}Dox gates: ${plural(entries.length, "failure")} in ${plural(groups.length, "group")}`;
  const text = [
    "One issue holds every finding of the latest failing run. A failing run rewrites it and a clean run closes it.",
    "",
    `Commit: ${context.sha}`,
    `Run: ${context.runUrl}`,
    artifactLine(legs, context),
    "",
    "Findings by gate, rule and page:",
    "",
    groupsTable(groups),
    ...entries.flatMap((e) => ["", planned(e).section]),
  ].join("\n");
  return { title, body: `${rollingMarker(group)}\n${fitBody(text)}` };
}

/**
 * @param {LegSummary[]} legs
 * @param {OpenIssue[]} openIssues
 * @param {Context} context
 * @returns {Action[]}
 */
export function planIssueActions(legs, openIssues, context) {
  /** @type {Action[]} */
  const actions = [];
  const clean = `Clean at ${context.sha}: ${context.runUrl}`;
  /**
   * Opens the group's rolling issue, or edits the lowest-numbered open one and comments.
   * Returns that issue's number, or null when it opened one.
   */
  const fail = (group, entries) => {
    const { title, body } = rollingText(group, entries, legs, context);
    const [found] = rollingIssues(openIssues, group);
    if (!found) {
      actions.push({
        kind: "open",
        group,
        title,
        labels: GROUPS[group].labels,
        body,
      });
      return null;
    }
    const before = countOf(found.title);
    actions.push(
      { kind: "edit", group, issue: found.number, title, body },
      {
        kind: "comment",
        group,
        issue: found.number,
        body: `Still failing at ${context.sha}: ${context.runUrl} (${plural(entries.length, "failure")} now${before === null ? "" : `, ${before} before`})`,
      },
    );
    return found.number;
  };

  const entries = collect(legs);
  let folded = null;
  if (entries.length > 0) {
    const n = fail("weekly", entries);
    folded = n === null ? "the rolling weekly issue" : `#${n}`;
  } else {
    for (const found of rollingIssues(openIssues, "weekly")) {
      actions.push({
        kind: "close",
        group: "weekly",
        issue: found.number,
        body: clean,
      });
    }
  }
  if (context.dryRun) fail("dry-run", [dryRunEntry()]);
  for (const old of legacyIssues(openIssues)) {
    actions.push({
      kind: "close",
      group: "legacy",
      issue: old.number,
      body: folded === null ? clean : `Folded into ${folded}`,
    });
  }
  return actions;
}
