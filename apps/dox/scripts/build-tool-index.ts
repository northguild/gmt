#!/usr/bin/env tsx
/**
 * Generate the tools index page.
 *
 * Scans src/content/docs/tools/ and src/content/docs/check/ for .mdx files (excluding index.mdx), reads
 * each page's title, description, industries and topic from its frontmatter, and
 * writes a generated index.mdx that lists every tool under its industry, Core's
 * under its topics (`src/data/core-topics.ts`), through the grouping the menu uses
 * (`build-utils/industry-sidebar.ts`).
 *
 * The page is plain Markdown on purpose: headings, a line of text and a list of
 * links. That puts the groups in the table of contents, and exports to the
 * `.md` routes as it stands, with no component for the Markdown exporter to
 * learn.
 *
 * Run as: tsx apps/dox/scripts/build-tool-index.ts
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { CORE_TOPICS } from "../src/data/core-topics";
import { lastUpdatedLine, newestCommit } from "./build-utils/commit-dates.mjs";
import {
  pageSections,
  readSectionPage,
  type PageSection,
  type SectionPage,
} from "./build-utils/industry-sidebar";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(appRoot, "..", "..");
const toolsDir = resolve(appRoot, "src", "content", "docs", "tools");
const checkDir = resolve(appRoot, "src", "content", "docs", "check");
const indexPath = resolve(toolsDir, "index.mdx");

interface Tool extends SectionPage {
  /** The docs directory the page lives in: `tools`, or `check` for a checker. */
  directory: string;
  /** The page's file, repo-relative: the index is dated from the files it lists. */
  path: string;
}

function readTool(directory: string, dir: string, file: string): Tool {
  const page = readSectionPage(
    file.replace(/\.mdx$/, ""),
    readFileSync(resolve(dir, file), "utf8"),
  );
  return {
    ...page,
    // The index names a page by its full title, never its shorter sidebar label.
    title: page.pageTitle ?? page.title,
    directory,
    path: relative(repoRoot, resolve(dir, file)).split("\\").join("/"),
  };
}

const tools = [
  { directory: "tools", dir: toolsDir },
  { directory: "check", dir: checkDir },
].flatMap(({ directory, dir }) =>
  readdirSync(dir)
    .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
    .map((file) => readTool(directory, dir, file)),
);

/** A heading's Markdown at `depth`, then its pages and its subheadings. */
function renderSection(section: PageSection<Tool>, depth: number): string {
  const guide = section.guide ? ` [Read the guide](${section.guide}).` : "";
  const list = section.pages
    .map(
      (tool) =>
        `- [${tool.title}](/${tool.directory}/${tool.slug}/): ${tool.description}`,
    )
    .join("\n");
  return [
    `${"#".repeat(depth)} ${section.label}\n`,
    ...(section.definition ? [`${section.definition}${guide}\n`] : []),
    ...(list ? [`${list}\n`] : []),
    ...section.subsections.map((sub) => renderSection(sub, depth + 1)),
  ].join("\n");
}

const sections = pageSections(tools, CORE_TOPICS);

const lastUpdated = lastUpdatedLine(
  newestCommit(tools.map((tool) => tool.path)),
);

const source = `---
title: Tools
description: Every interactive tool on the site, grouped by the industry it belongs to.
${lastUpdated}
sidebar:
  order: 0
  label: All tools
---

Each tool runs the real library on values you set. The first ${CORE_TOPICS.length} sections use core
functions only, so their tools suit any industry. Each section after them is an industry layer,
and holds the tools that run its functions.

${sections.map((section) => renderSection(section, 2)).join("\n")}`;

let previous = "";
try {
  previous = readFileSync(indexPath, "utf8");
} catch {
  previous = "";
}

if (previous === source) {
  console.log("[tools] up to date");
} else {
  writeFileSync(indexPath, source);
  console.log(`[tools] wrote index.mdx with ${tools.length} tools`);
}
