import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  blockOffSite,
  emptyRunProblem,
  exclusionMatches,
  exclusionProblems,
  isExcluded,
  locatorCountProblem,
} from "./gate-checks.mjs";

describe("zero checks", () => {
  it("is never a pass", () => {
    expect(emptyRunProblem(0, "drags")).toMatch(/nothing was checked/);
    expect(emptyRunProblem(3, "drags")).toBeNull();
  });
});

describe("blockOffSite", () => {
  /** A stand-in for a Playwright page or context: it records the one route. */
  const fakeTarget = () => {
    const routes: {
      matches: RegExp;
      handler: (route: { fulfill: (answer: unknown) => void }) => void;
    }[] = [];
    return {
      routes,
      route: async (
        matches: RegExp,
        handler: (route: { fulfill: (answer: unknown) => void }) => void,
      ) => {
        routes.push({ matches, handler });
      },
    };
  };

  it("routes off-site requests only, so a same-site request is never intercepted", async () => {
    const target = fakeTarget();
    await blockOffSite(target, "http://127.0.0.1:4381");
    expect(target.routes).toHaveLength(1);
    const [{ matches }] = target.routes;
    // A pattern, not a function, so the browser's driver leaves same-site requests alone.
    expect(matches).toBeInstanceOf(RegExp);
    const routed = (url: string) => matches.test(url);
    expect(routed("https://cloudflareinsights.com/cdn-cgi/rum")).toBe(true);
    expect(routed("http://127.0.0.1:4381/tools/")).toBe(false);
    expect(routed("http://127.0.0.1:4381")).toBe(false);
    expect(routed("http://127.0.0.1:4381/_astro/a.js?v=1#x")).toBe(false);
    // Another port, host or scheme is another origin.
    expect(routed("http://127.0.0.1:43811/")).toBe(true);
    expect(routed("http://127.0.0.1:4382/")).toBe(true);
    expect(routed("http://localhost:4381/")).toBe(true);
    expect(routed("https://127.0.0.1:4381/")).toBe(true);
    // No request, no route.
    expect(routed("data:text/plain,hello")).toBe(false);
    expect(routed("blob:http://127.0.0.1:4381/1f0c")).toBe(false);
  });

  it("answers an off-site request with an empty script, and never lets it leave", async () => {
    const target = fakeTarget();
    await blockOffSite(target, "http://127.0.0.1:4381");
    const answers: unknown[] = [];
    target.routes[0].handler({ fulfill: (answer) => answers.push(answer) });
    expect(answers).toEqual([
      { status: 200, contentType: "text/javascript", body: "" },
    ]);
  });
});

describe("every browser gate", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const familyFiles = (dir: string): string[] =>
    existsSync(dir)
      ? readdirSync(dir)
          .filter((file) => file.endsWith(".mjs"))
          .map((file) => path.join(dir, file))
      : [];
  const gates = readdirSync(here)
    .filter((file) => file.endsWith(".mjs"))
    .map((file) => ({
      file,
      // A gate split into check families keeps them in `lib/<gate>/`; they open its pages.
      source: [
        readFileSync(path.join(here, file), "utf8"),
        ...familyFiles(path.join(here, "lib", file.replace(/\.mjs$/, ""))).map(
          (family) => readFileSync(family, "utf8"),
        ),
      ].join("\n"),
    }))
    // A gate loads pages of the built site. A script that draws its own markup
    // in a browser (the favicon build) loads none.
    // The Firefox route's own check opens the home page once to prove the tunnel; it measures nothing.
    .filter(({ file }) => file !== "firefox-server.mjs")
    // `sky-at.mjs` opens a window for a person at a chosen instant; it asserts nothing and is no gate.
    .filter(({ file }) => file !== "sky-at.mjs")
    .filter(
      ({ source }) =>
        (source.includes('from "@playwright/test"') ||
          source.includes("lib/browser-launch.mjs")) &&
        source.includes(".goto("),
    );

  it("finds the gates that load a page of the site", () => {
    expect(gates.map(({ file }) => file).sort()).toEqual([
      "data-credits-check.mjs",
    ]);
  });

  // A context covers the pages opened from it. A page opened straight from the
  // browser has a context of its own, so it needs its own call.
  it("each keeps every context and page it opens on the site under test", () => {
    const count = (source: string, pattern: RegExp) =>
      [...source.matchAll(pattern)].length;
    const uncovered = gates
      .map(({ file, source }) => ({
        file,
        opened: count(source, /\bbrowser\.new(?:Context|Page)\(/g),
        blocked: count(source, /\bblockOffSite\(/g),
      }))
      .filter(({ opened, blocked }) => opened === 0 || blocked !== opened);
    expect(uncovered).toEqual([]);
  });
});

describe("axe exclusions", () => {
  const entry = {
    rule: "color-contrast",
    selector: ".a",
    pages: ["/tools/x/"],
    reason: "measured 7.1:1 on the real pixels, axe read the gradient as white",
  };
  const hit = { rule: "color-contrast", selector: ".a", page: "/tools/x/" };
  it("matches only when rule, selector and page all match", () => {
    expect(exclusionMatches(entry, hit)).toBe(true);
    expect(exclusionMatches(entry, { ...hit, rule: "label" })).toBe(false);
    expect(exclusionMatches(entry, { ...hit, selector: ".b" })).toBe(false);
    expect(exclusionMatches(entry, { ...hit, page: "/tools/y/" })).toBe(false);
  });
  it('treats "*" as every page', () => {
    expect(
      exclusionMatches(
        { ...entry, pages: ["*"] },
        { ...hit, page: "/anything/" },
      ),
    ).toBe(true);
  });
  it("isExcluded asks every entry", () => {
    expect(isExcluded([], hit)).toBe(false);
    expect(isExcluded([{ ...entry, selector: ".z" }, entry], hit)).toBe(true);
  });
  it("accepts an empty file and a complete entry, and rejects a missing reason", () => {
    expect(exclusionProblems([])).toEqual([]);
    expect(exclusionProblems([entry])).toEqual([]);
    expect(exclusionProblems([{ ...entry, reason: "" }])[0]).toMatch(/reason/);
    expect(exclusionProblems([{ ...entry, pages: [] }])[0]).toMatch(/pages/);
    expect(exclusionProblems({})[0]).toMatch(/array/);
  });
});

describe("locatorCountProblem", () => {
  it("accepts exactly one by default", () => {
    expect(locatorCountProblem("root", 1)).toBeNull();
    expect(locatorCountProblem("root", 0)).toBe(
      "root matched 0 element(s), expected 1",
    );
    expect(locatorCountProblem("root", 2)).toContain("matched 2");
  });

  it("takes a range for an optional control or a list", () => {
    expect(locatorCountProblem("c", 0, { min: 0, max: 1 })).toBeNull();
    expect(locatorCountProblem("c", 3, { min: 1, max: 99 })).toBeNull();
    expect(locatorCountProblem("c", 2, { min: 0, max: 1 })).toBe(
      "c matched 2 element(s), expected 0 to 1",
    );
  });
});

describe("the Firefox launch route", () => {
  it("imports firefox from @playwright/test only in lib/browser-launch.mjs", () => {
    const root = path.dirname(fileURLToPath(import.meta.url));
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? entry.name === "node_modules"
            ? []
            : walk(path.join(dir, entry.name))
          : /\.(mjs|ts|mts)$/.test(entry.name)
            ? [path.join(dir, entry.name)]
            : [],
      );
    const importsFirefox = walk(root)
      .filter((file) => !file.endsWith(".test.ts"))
      .filter((file) =>
        /import\s*\{[^}]*\bfirefox\b[^}]*\}\s*from\s*["']@playwright\/test["']/.test(
          readFileSync(file, "utf8"),
        ),
      )
      .map((file) => path.relative(root, file));
    expect(importsFirefox).toEqual(["lib/browser-launch.mjs"]);
  });
});
