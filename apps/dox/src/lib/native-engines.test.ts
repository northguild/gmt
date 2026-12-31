import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { NATIVE_LEGS } from "../../../../scripts/lib/canary-issues.mjs";
import { MIGRATE, START_HERE } from "./section-order";

/**
 * The engine page names exactly the weekly legs the workflow runs, and Install's host line takes
 * its figures from the generated values. The engine page types a version by hand only in a section
 * that opens with a "Measured on" line, which dates it.
 */

const HERE = fileURLToPath(import.meta.url);
const page = readFileSync(
  resolve(HERE, "../../content/docs/native-engines.mdx"),
  "utf8",
);
const install = readFileSync(
  resolve(HERE, "../../content/docs/install.mdx"),
  "utf8",
);
const WORKFLOW =
  "https://github.com/northguild/gmt/actions/workflows/temporal-oracle.yml";

/** The page text without its import lines and frontmatter. */
const text = page.replace(/^---[\s\S]*?---\n/, "").replace(/^import .*$/gm, "");

/** The dated runtime sections: each heading of its own, up to the next heading. */
const MEASURED = /^### (Bun|Deno)\n[\s\S]*?(?=^#{2,} |(?![\s\S]))/gm;
const measured = new Map(
  [...text.matchAll(MEASURED)].map((m) => [m[1] as string, m[0]]),
);
const undated = text.replace(MEASURED, "");

/** The cells of the page's first table, header rows left out. */
const tableRows = text
  .split("\n")
  .filter((line) => line.startsWith("|"))
  .slice(2)
  .map((row) =>
    row
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim()),
  );

/** The code spans in the last column of the page's first table. */
function legColumn(): string[] {
  return tableRows.flatMap((cells) =>
    [...(cells.at(-1) ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1] as string),
  );
}

describe("Temporal in every engine", () => {
  it("lists every native-suite leg in the table's last column, and no other leg", () => {
    const spans = new Set(legColumn());
    expect([...spans].sort()).toEqual([...NATIVE_LEGS].sort());
  });

  it.each`
    label                   | pattern
    ${"an ECMAScript year"} | ${/ES20\d\d/}
    ${"a node range"}       | ${/>=\s*\d/}
  `("has no hand-written figure: $label", ({ pattern }) => {
    expect(text).not.toMatch(pattern);
  });

  it("has no hand-written version outside a measured section", () => {
    expect(undated).not.toMatch(
      /\b(?:Chrome|Chromium|Firefox|Safari|WebKit|Node|Bun|Deno)(?:\.js)? \d/,
    );
  });

  it.each(["Bun", "Deno"])(
    "dates the %s section before it gives any figure",
    (runtime) => {
      const firstLine = measured.get(runtime)?.split("\n").filter(Boolean)[1];
      expect(firstLine).toMatch(
        /^Measured on \d{1,2} [A-Z][a-z]+ 20\d\d with (Bun|Deno) \d+\.\d+\.\d+/,
      );
    },
  );

  it("says no weekly leg runs Deno", () => {
    expect(tableRows.find((cells) => cells[0] === "Deno")?.at(-1)).toBe("none");
  });

  it("tells a GMT user there is nothing to do", () => {
    expect(text).toContain(
      "**If you use GMT, there is nothing on this page for you to do.**",
    );
  });

  it("links the weekly workflow and no dated run", () => {
    expect(text).toContain(WORKFLOW);
    const links =
      text.match(
        /https:\/\/github\.com\/northguild\/gmt\/actions\/[^\s)>"]*/g,
      ) ?? [];
    expect(new Set(links)).toEqual(new Set([WORKFLOW]));
    expect(text).not.toContain("/actions/runs/");
  });
});

describe("Install's host line", () => {
  it("imports and uses syntaxFloor and gmtNodeEngines", () => {
    expect(install).toMatch(
      /import \{ syntaxFloor \} from "~\/generated\/syntax-floor";/,
    );
    expect(install).toMatch(
      /import \{ gmtNodeEngines, gmtVersion \} from "~\/generated\/versions";/,
    );
    expect(install).toContain("ECMAScript {syntaxFloor.edition}");
    expect(install).toContain("<code>{gmtNodeEngines}</code>");
    expect(install).toContain("](/native-engines/)");
  });

  it.each`
    label                   | pattern
    ${"an ECMAScript year"} | ${/ES20\d\d/}
    ${"a node range"}       | ${/>=\s*\d/}
  `("has no hand-written figure: $label", ({ pattern }) => {
    expect(install).not.toMatch(pattern);
  });
});

describe("Install's commands", () => {
  const tabs = [
    ...install.matchAll(/<TabItem label="([^"]+)">([\s\S]*?)<\/TabItem>/g),
  ].map((m) => ({ label: m[1] as string, body: m[2] as string }));

  it("offers one tab per package manager, in order", () => {
    expect(tabs.map((t) => t.label)).toEqual([
      "pnpm",
      "npm",
      "yarn",
      "bun",
      "deno",
    ]);
  });

  it("adds the package from npm in the Deno tab", () => {
    expect(tabs.find((t) => t.label === "deno")?.body).toContain(
      "deno add npm:@northguild/gmt\n",
    );
  });

  it("holds the Deno first-day command in full", () => {
    expect(install).toContain(
      "`deno add --minimum-dependency-age=0 npm:@northguild/gmt`",
    );
  });
});

describe("the sidebar", () => {
  it("keeps the engine page out of Start here", () => {
    expect(START_HERE.map((p) => p.slug)).toEqual([
      "install",
      "core-rules",
      "why-gmt",
      "upstream",
      "pulse",
    ]);
  });

  it("puts the engine page right after the bundle-size page", () => {
    const slugs = MIGRATE.map((p) => p.slug);
    expect(slugs.indexOf("native-engines")).toBe(
      slugs.indexOf("bundle-size") + 1,
    );
  });
});
