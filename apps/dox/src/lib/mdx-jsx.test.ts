import { OWNERS, PROJECTS, SUPPORT, WAYS } from "../data/about";
import { alternativesStack } from "../data/date-alternatives";
import { dateFaults } from "../data/date-faults";
import { competitorComparisons } from "../data/library-comparison";
import { comparisonRows, polyfillSets } from "./bundle-size-figures";
import { evidenceEntries, evidenceIds } from "./evidence-note";
import { renderMdxComponents } from "./mdx-jsx";
import { whyGmtFigures } from "./why-gmt-figures";

const rowsOf = (md: string): string[] =>
  md.split("\n").filter((line) => line.startsWith("|"));

describe("the Date-bug table in the text surfaces", () => {
  it("shows the landing's short list as two columns", () => {
    const rows = rowsOf(renderMdxComponents('<WhyDateBug variant="home" />'));
    const shown = dateFaults.filter((f) => f.home);
    expect(rows[0]).toBe("| You write | You get |");
    expect(rows).toHaveLength(2 + shown.length);
    for (const f of shown) expect(rows.join("\n")).toContain(f.output);
  });

  it("shows every fault with its reason on the full variant, leaving the heading to the page", () => {
    const md = renderMdxComponents('<WhyDateBug variant="full" />');
    expect(md).not.toMatch(/^#/m);
    const rows = rowsOf(md);
    expect(rows[0]).toBe("| You write | You get | Why |");
    expect(rows).toHaveLength(2 + dateFaults.length);
    for (const f of dateFaults) expect(md).toContain(f.why);
  });

  it("leaves no component tag behind", () => {
    const md = renderMdxComponents(
      '<WhyDateBug variant="home" /><WhyDateAlternatives variant="full" />',
    );
    expect(md).not.toMatch(/<[A-Z]/);
  });
});

describe("the /why-gmt headline figures in the text surfaces", () => {
  it("lists every figure with its label", () => {
    const md = renderMdxComponents("<WhyGmtFigures />");
    expect(md).not.toMatch(/<[A-Z]/);
    const items = md.split("\n").filter((line) => line.startsWith("- "));
    expect(items).toHaveLength(whyGmtFigures.length);
    for (const f of whyGmtFigures)
      expect(md).toContain(`- **${f.value}** ${f.label}`);
  });
});

describe("the library table in the text surfaces", () => {
  it("shows name and foundation on the landing's variant", () => {
    const rows = rowsOf(
      renderMdxComponents('<WhyDateAlternatives variant="home" />'),
    );
    expect(rows[0]).toBe("| Layer | Built on |");
    expect(rows).toHaveLength(2 + alternativesStack.length);
  });

  it("adds what each library is on the full variant, under its heading", () => {
    const md = renderMdxComponents('<WhyDateAlternatives variant="full" />');
    expect(md).toContain(
      "## The alternatives inherit it, or deviate from the standard",
    );
    expect(rowsOf(md)[0]).toBe("| Layer | Built on | What it is |");
    for (const layer of alternativesStack) expect(md).toContain(layer.detail);
  });
});

describe("the landing hero", () => {
  it("keeps the text of its lead slot", () => {
    const md = renderMdxComponents(
      '<HeroGlobe>\n<Fragment slot="lead">\nCurrent release: **v1**\n</Fragment>\n</HeroGlobe>',
    );
    expect(md).toContain("Current release: **v1**");
    expect(md).not.toMatch(/<[A-Z]/);
  });
});

describe("competitor data the library table leans on", () => {
  it("states every library's time resolution, so the table can say it", () => {
    for (const lib of competitorComparisons)
      expect(lib.timeResolution).toBe("millisecond");
  });
});

describe("the polyfill comparison in the text surfaces", () => {
  const md = renderMdxComponents("<PolyfillCompare />");
  const rows = rowsOf(md);

  it("names both packages in its header", () => {
    const { shipped, previous } = polyfillSets();
    expect(rows[0]).toContain(`\`${shipped.package}\` gzipped`);
    expect(rows[0]).toContain(`\`${previous.package}\` gzipped`);
  });

  it("has a row for the floor and one for every compared entry", () => {
    // header + separator + floor + rows
    expect(rows).toHaveLength(2 + 1 + comparisonRows().length);
  });

  it("leaves no component tag behind", () => {
    expect(md).not.toMatch(/<[A-Z]/);
  });
});

describe("the captions of a chart's views in the text surfaces", () => {
  const body = [
    "<ChartContainer",
    '  title="Sizes"',
    "  views={[",
    '    { id: "a", label: "A", svg: x, caption: `First view, ${one} items.` },',
    '    { id: "b", label: "B", svg: y, caption: "Second view." },',
    "  ]}",
    "/>",
  ].join("\n");

  it("keeps each view's caption as a line of text, with its expressions as {…}", () => {
    const out = renderMdxComponents(body);
    expect(out).toContain("First view, {one} items.");
    expect(out).toContain("Second view.");
    expect(out).not.toContain("<ChartContainer");
  });

  it("leaves a chart with a single caption as it was", () => {
    const out = renderMdxComponents(
      '<ChartContainer title="T" caption="One." svg={x} />',
    );
    expect(out).toContain("**T — One.**");
  });
});

describe("an aside in the text surfaces", () => {
  it("keeps its title as a bold line above its text", () => {
    const out = renderMdxComponents(
      '<Aside type="caution" title="Never throws">\nInvalid input returns a fallback.\n</Aside>',
    );
    expect(out).toContain(
      "**Never throws**\n\nInvalid input returns a fallback.",
    );
    expect(out).not.toContain("<Aside");
  });
});

describe("what a calendar tool was checked against in the text surfaces", () => {
  it("links the page's sources in its .md twin", () => {
    const [page] = Object.values(
      import.meta.glob("../content/docs/tools/calendar-converter.mdx", {
        eager: true,
        query: "?raw",
        import: "default",
      }),
    ) as string[];
    const md = renderMdxComponents(page!);
    const ids = /<EvidenceNote calendars="([^"]+)"/.exec(page!)![1]!;
    const sources = evidenceEntries(evidenceIds(ids)).flatMap((e) => e.sources);
    expect(sources.length).toBeGreaterThan(0);
    expect(md).toContain("Checked against");
    for (const source of sources) {
      expect(md).toContain(source.title);
      if (source.href) expect(md).toContain(`](${source.href})`);
    }
  });
});

describe("the About page in the text surfaces", () => {
  const md = renderMdxComponents(
    "<Owners />\n<Support />\n<WaysToHelp />\n<Projects />",
  );

  it("leaves no component tag behind", () => {
    expect(md).not.toMatch(/<[A-Z]/);
  });

  it("lists each owner with the location and profile link", () => {
    for (const owner of OWNERS) {
      expect(md).toContain(owner.name);
      expect(md).toContain(owner.location);
      expect(md).toContain(`(https://github.com/${owner.login})`);
    }
  });

  it("writes every button as a link, and the share button as its address", () => {
    const actions = [
      SUPPORT.action,
      ...WAYS.star.actions,
      WAYS.discord.action,
      ...PROJECTS.flatMap((p) => p.actions),
    ];
    for (const { label, href } of actions)
      expect(md).toContain(`[${label}](${href})`);
    expect(md).toContain(`[${WAYS.share.url}](${WAYS.share.url})`);
    expect(md).not.toContain(WAYS.share.button);
  });
});
