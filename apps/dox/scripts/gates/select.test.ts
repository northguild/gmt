import { fileURLToPath } from "node:url";

import { DECKS } from "../../src/slides/decks";

import { buildPages, importsOf, sitePathOf } from "./graph.mjs";
import {
  CAP,
  CAP_REST,
  emptyRunOutcome,
  isRelevant,
  pickEvenly,
  selectPages,
} from "./select.mjs";

const SAMPLE = ["/", "/why-gmt/", "/tools/dwell-ledger/"];

/** A page that reaches `closure` files and the library modules in `gmt`. */
function page(sitePath: string, closure: string[] = [], gmt: string[] = []) {
  return {
    path: sitePath,
    file: `apps/dox/src/content/docs${sitePath}index.mdx`,
    closure,
    gmt,
  };
}

const WIDGET = "apps/dox/src/lib/tools/dwell-ledger/widget.ts";
const HELPER = "apps/dox/src/lib/format.ts";

const pages = [
  page("/", [HELPER]),
  page("/why-gmt/", [HELPER]),
  page("/tools/dwell-ledger/", [WIDGET, HELPER], ["plain/calculate"]),
  page(
    "/tools/dst-inspector/",
    ["apps/dox/src/lib/tools/dst/widget.ts"],
    ["zoned/get"],
  ),
  page("/guides/other/", []),
];

const select = (changed: string[], extra = {}) =>
  selectPages({ changed, pages, sample: SAMPLE, ...extra });

describe("selectPages", () => {
  it("selects the tool page a widget file belongs to", () => {
    const plan = select([WIDGET]);
    expect(plan.pages).toEqual(["/tools/dwell-ledger/"]);
    expect(plan.reasons["/tools/dwell-ledger/"]).toEqual([WIDGET]);
  });

  it("selects every page that reaches a shared src/lib helper", () => {
    expect(select([HELPER]).pages).toEqual([
      "/",
      "/tools/dwell-ledger/",
      "/why-gmt/",
    ]);
  });

  it("selects nothing for a changed .test.tsx file", () => {
    const plan = select([
      "apps/dox/src/lib/ccsds-time-code-decoder-mount.test.tsx",
    ]);
    expect(plan.pages).toEqual([]);
    expect(plan.reasons).toEqual({});
  });

  it("selects the sample for a customCss file", () => {
    const plan = select(["apps/dox/src/styles/tokens.css"]);
    expect(plan.pages).toEqual([...SAMPLE].sort());
    expect(plan.reasons["/"][0]).toMatch(/^chrome:/);
  });

  it("selects the sample for a component override, astro.config.mjs and package.json", () => {
    for (const file of [
      "apps/dox/src/components/Header.astro",
      "apps/dox/astro.config.mjs",
      "apps/dox/package.json",
    ]) {
      expect(select([file]).pages).toEqual([...SAMPLE].sort());
    }
  });

  it("selects the sample for pnpm-lock.yaml", () => {
    const plan = select(["pnpm-lock.yaml"]);
    expect(plan.pages).toEqual([...SAMPLE].sort());
    expect(plan.reasons["/"]).toEqual(["chrome: pnpm-lock.yaml"]);
  });

  it("selects the pages importing a changed library module, and the sample", () => {
    const file = "packages/gmt/src/zoned/get/getOffset.ts";
    const plan = select([file]);
    expect(plan.pages).toEqual([...SAMPLE, "/tools/dst-inspector/"].sort());
    expect(plan.reasons["/tools/dst-inspector/"]).toEqual([
      "imports @northguild/gmt/zoned/get",
    ]);
    // A page can reach the module through another one, or import the package whole.
    expect(plan.reasons["/"]).toEqual([`library: ${file}`]);
  });

  it("selects the sample for a library change no page imports", () => {
    expect(select(["packages/gmt/src/regex/index.ts"]).pages).toEqual(
      [...SAMPLE].sort(),
    );
    expect(select(["packages/gmt/src/plain/nothing/x.ts"]).pages).toEqual(
      [...SAMPLE].sort(),
    );
  });

  it("runs a changed gate script on the sample and names the gate", () => {
    const plan = select(["apps/dox/scripts/data-credits-check.mjs"], {
      gateScripts: { "data-credits-check.mjs": "data-credits-check" },
    });
    expect(plan.pages).toEqual([]);
    expect(plan.gatesOnSample).toEqual(["data-credits-check"]);
  });

  it("runs the axe gate on the sample when its exclusion list changes", () => {
    const plan = select(["apps/dox/scripts/a11y-axe-exclusions.json"], {
      gateScripts: { "a11y-axe-exclusions.json": "a11y-axe" },
    });
    expect(plan.pages).toEqual([]);
    expect(plan.gatesOnSample).toEqual(["a11y-axe"]);
  });

  it("ignores a json file in scripts/ that no gate reads", () => {
    const plan = select(["apps/dox/scripts/other.json"], {
      gateScripts: { "a11y-axe-exclusions.json": "a11y-axe" },
    });
    expect(plan.gatesOnSample).toEqual([]);
  });

  it("runs every gate on the sample when the runner or a shared gate library changes", () => {
    for (const file of [
      "apps/dox/scripts/gates/select.mjs",
      "apps/dox/scripts/lib/a11y-sweep.mjs",
      "apps/dox/scripts/lib/widget-pages.mjs",
    ]) {
      expect(select([file]).gatesOnSample, file).toEqual(["*"]);
    }
  });

  it("selects the sample for a site file no page's closure holds", () => {
    // A component the chrome imports, a generator of the /reference/ pages, a runtime asset.
    for (const file of [
      "apps/dox/src/components/DoxMark.astro",
      "apps/dox/scripts/build-reference.ts",
      "apps/dox/public/fixed-file-1.json",
      "apps/dox/src/lib/unused.ts",
    ]) {
      const plan = select([file]);
      expect(plan.pages, file).toEqual([...SAMPLE].sort());
      expect(plan.reasons["/"]).toEqual([`no page imports it: ${file}`]);
    }
  });

  it("selects nothing for a test file or a file outside the site and the library", () => {
    const plan = select([
      "apps/dox/src/lib/format.test.ts",
      "context/dox/built/index.md",
    ]);
    expect(plan.pages).toEqual([]);
    expect(plan.relevant).toBe(false);
  });

  it("caps at the sample plus six evenly picked pages", () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      page(`/p/${String(i).padStart(2, "0")}/`, [HELPER]),
    );
    const universe = [...pages.slice(0, 3), ...many];
    const plan = selectPages({
      changed: [HELPER],
      pages: universe,
      sample: SAMPLE,
    });
    expect(plan.capped).toEqual({ from: 33, to: SAMPLE.length + CAP_REST });
    expect(plan.pages).toHaveLength(SAMPLE.length + CAP_REST);
    expect(plan.pages).toEqual(expect.arrayContaining(SAMPLE));
    expect(plan.pages.length).toBeLessThanOrEqual(CAP);
  });

  it("keeps a page for each gate the diff reached, past the cap", () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      page(`/p/${String(i).padStart(2, "0")}/`, [HELPER]),
    );
    const deck = page("/slides/deck/", [HELPER]);
    const universe = [...pages.slice(0, 3), ...many, deck];
    const plan = selectPages({
      changed: [HELPER],
      pages: universe,
      sample: SAMPLE,
      gatePages: { "rendered-links": ["/slides/deck/", "/slides/other/"] },
    });
    expect(plan.capped?.from).toBe(34);
    expect(plan.pages).toContain("/slides/deck/");
    expect(plan.reasons["/slides/deck/"]).toContain(
      "cap: kept for rendered-links",
    );
  });

  it("adds nothing for a gate whose pages the diff did not reach", () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      page(`/p/${String(i).padStart(2, "0")}/`, [HELPER]),
    );
    const plan = selectPages({
      changed: [HELPER],
      pages: [...pages.slice(0, 3), ...many, page("/slides/deck/")],
      sample: SAMPLE,
      gatePages: { "rendered-links": ["/slides/deck/"] },
    });
    expect(plan.pages).not.toContain("/slides/deck/");
    expect(plan.pages).toHaveLength(SAMPLE.length + CAP_REST);
  });

  it("leaves 12 pages or fewer alone", () => {
    const dozen = Array.from({ length: CAP }, (_, i) =>
      page(`/q/${i}/`, [HELPER]),
    );
    const plan = selectPages({
      changed: [HELPER],
      pages: dozen,
      sample: SAMPLE,
    });
    expect(plan.capped).toBeNull();
    expect(plan.pages).toHaveLength(CAP);
  });

  it("lifts the cap with --all and selects every page", () => {
    const many = Array.from({ length: 30 }, (_, i) =>
      page(`/p/${i}/`, [HELPER]),
    );
    const plan = selectPages({
      changed: [],
      pages: many,
      sample: SAMPLE,
      all: true,
    });
    expect(plan.pages).toHaveLength(30);
    expect(plan.capped).toBeNull();
  });
});

describe("pickEvenly", () => {
  it("returns a short list whole and a long one spread across it", () => {
    expect(pickEvenly(["a", "b"], 6)).toEqual(["a", "b"]);
    const picked = pickEvenly(
      Array.from({ length: 24 }, (_, i) => i),
      6,
    );
    expect(picked).toEqual([2, 6, 10, 14, 18, 22]);
  });
});

describe("isRelevant", () => {
  it("counts the site, the library source and the lockfile, never a test", () => {
    expect(isRelevant("apps/dox/src/lib/a.ts")).toBe(true);
    expect(isRelevant("packages/gmt/src/plain/x.ts")).toBe(true);
    expect(isRelevant("pnpm-lock.yaml")).toBe(true);
    expect(isRelevant("apps/dox/src/lib/a.test.ts")).toBe(false);
    expect(isRelevant("apps/dox/src/lib/a.test.tsx")).toBe(false);
    expect(isRelevant("apps/dox/scripts/x.browser.test.ts")).toBe(false);
    expect(isRelevant("apps/dox/src/test/ccsds-lib.ts")).toBe(false);
    expect(isRelevant("README.md")).toBe(false);
  });

  it("is safe: no page's closure holds a file it rejects", () => {
    const root = fileURLToPath(new URL("../../../../", import.meta.url));
    const pages = buildPages(root);
    expect(pages.length).toBeGreaterThan(0);
    const rejected = pages.flatMap((p) =>
      p.closure
        .filter((f) => f.startsWith("apps/dox/") && !isRelevant(f))
        .map((f) => `${p.path} imports ${f}`),
    );
    expect(rejected).toEqual([]);
  });
});

describe("the deck routes in the graph", () => {
  // The first registered deck stands for them all: a shared test never spells a deck's slug.
  const slug = DECKS[0]!.slug;

  it("are pages, each reaching its own deck's files", () => {
    const root = fileURLToPath(new URL("../../../../", import.meta.url));
    const pages = buildPages(root, {
      "apps/dox/src/pages/slides/[slug]/index.astro": [`/slides/${slug}/`],
    });
    const deck = pages.find((p) => p.path === `/slides/${slug}/`);
    expect(deck?.file).toBe("apps/dox/src/pages/slides/[slug]/index.astro");
    expect(deck?.closure).toContain(`apps/dox/src/slides/${slug}/content.ts`);
    expect(deck?.closure).toContain(
      "apps/dox/src/components/slides/slides.css",
    );
  });

  it("are left out without their paths, as any dynamic route is", () => {
    const root = fileURLToPath(new URL("../../../../", import.meta.url));
    expect(
      buildPages(root).some((p) => p.path.startsWith(`/slides/${slug}/`)),
    ).toBe(false);
  });
});

describe("graph helpers", () => {
  it("maps page files to site paths", () => {
    expect(sitePathOf("apps/dox/src/content/docs/index.mdx")).toBe("/");
    expect(sitePathOf("apps/dox/src/content/docs/tools/dwell-ledger.mdx")).toBe(
      "/tools/dwell-ledger/",
    );
    expect(sitePathOf("apps/dox/src/content/docs/guides/a/index.mdx")).toBe(
      "/guides/a/",
    );
    expect(sitePathOf("apps/dox/src/content/docs/guides/concepts/b.md")).toBe(
      "/guides/concepts/b/",
    );
    expect(sitePathOf("apps/dox/src/pages/dox.astro")).toBe("/dox/");
    expect(sitePathOf("apps/dox/src/pages/[...slug].astro")).toBeNull();
    expect(sitePathOf("apps/dox/src/lib/a.ts")).toBeNull();
  });

  it("reads static, dynamic and css imports", () => {
    const source = `
      import A from "~/components/A.astro";
      import { b } from "../lib/b";
      const c = await import("./c.ts");
      export { d } from "@northguild/gmt/plain/calculate";
      @import "./x.css";
    `;
    expect(importsOf(source).sort()).toEqual(
      [
        "./c.ts",
        "./x.css",
        "../lib/b",
        "@northguild/gmt/plain/calculate",
        "~/components/A.astro",
      ].sort(),
    );
  });
});

describe("emptyRunOutcome", () => {
  const entry = (id: string, reason?: string) => ({
    gate: { id, browsers: ["chromium"] },
    groups: [],
    reason,
  });

  it("passes with nothing to check when no gate had a page to run", () => {
    expect(emptyRunOutcome([entry("a"), entry("b")], ["chromium"])).toEqual({
      code: 0,
      line: "gates: PASS  nothing to check (no Dox page changed)",
    });
  });

  it("fails and names the gate when the browsers asked for run none of the gates", () => {
    const outcome = emptyRunOutcome(
      [entry("rendered-links", "browser")],
      ["firefox"],
    );
    expect(outcome.code).toBe(2);
    expect(outcome.line).toBe(
      "gates: nothing was run: none of firefox runs rendered-links (it runs in chromium)",
    );
  });

  it("fails when a browser-dropped gate sits among gates with no page", () => {
    expect(
      emptyRunOutcome(
        [entry("a"), entry("rendered-links", "browser")],
        ["webkit"],
      ).code,
    ).toBe(2);
  });
});
