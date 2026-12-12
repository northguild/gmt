import { partsText, type KeyBlock } from "./clock-change-text";
import { visualMarkdown, type ImplicationFigure } from "./clock-change-figure";
import {
  generalFigures,
  softwareFigures,
} from "./sunshine-protection-act-figures";
import {
  US_IMPLICATIONS,
  implicationFacts,
  type ImplicationFacts,
} from "./sunshine-protection-act-implications";

const offsetCall = (zone: string, result: string) => ({
  fn: "getTimeZoneOffset",
  args: [zone, "2030-01-15T12:00:00Z"],
  result,
});

const blockTexts = (blocks: readonly KeyBlock[]): string[] =>
  blocks.flatMap((block) =>
    block.kind === "p"
      ? [partsText(block.parts)]
      : block.kind === "ol"
        ? block.items.map((item) => partsText(item))
        : [],
  );

const fixture = (change: Partial<ImplicationFacts> = {}): ImplicationFacts => ({
  config: US_IMPLICATIONS,
  year: 2030,
  tz: "2099z",
  icu: "99.9",
  zones: {
    total: 5,
    dates: ["2030-03-10", "2030-11-03"],
    matching: [
      { zone: "A/One", region: "US" },
      { zone: "A/Two", region: "US" },
      { zone: "B/Solo", region: "CA" },
    ],
  },
  winter: {
    from: "2030-11-03",
    to: "2031-03-09",
    days: 126,
    daysInYear: 365,
    yearEnd: "2031-11-03",
    yearDays: 365,
  },
  names: [
    {
      zone: "A/One",
      long: "Long One",
      offset: "-07:00",
      calls: [offsetCall("A/One", "-07:00")],
    },
    {
      zone: "A/Two",
      long: "Long Two",
      offset: "-08:00",
      calls: [offsetCall("A/Two", "-08:00")],
    },
  ],
  dst: [
    {
      year: 2028,
      hasDaylightSaving: true,
      januaryInDaylight: false,
      januaryOffset: "-08:00",
      julyOffset: "-07:00",
      calls: [offsetCall("A/One", "-07:00")],
    },
    {
      year: 2029,
      hasDaylightSaving: false,
      januaryInDaylight: false,
      januaryOffset: "-07:00",
      julyOffset: "-07:00",
      calls: [offsetCall("A/One", "-07:00")],
    },
    {
      year: 2030,
      hasDaylightSaving: false,
      januaryInDaylight: false,
      januaryOffset: "-07:00",
      julyOffset: "-07:00",
      calls: [offsetCall("A/One", "-07:00")],
    },
  ],
  past: [
    {
      year: 2028,
      daysInYear: 366,
      transitions: [
        {
          instant: "2028-03-12T10:00:00Z",
          offsetBefore: "-08:00",
          offsetAfter: "-07:00",
          date: "2028-03-12",
          day: 71,
        },
      ],
    },
    { year: 2030, daysInYear: 365, transitions: [] },
  ],
  split: {
    minShare: 0.05,
    width: 100,
    height: 60,
    frames: [
      [
        [0, 40],
        [20, 60],
      ],
    ],
    zones: ["A/One", "A/Two", "B/Three"].map((key) => ({ key, d: "M0 0Z" })),
    // A/One covers seven states, and three states span more than one zone: 3 zones today, 11 if
    // each state chooses alone, so 8 new.
    regions: [
      ["Alpha", ["A/One", "A/Two", "B/Three"]],
      ["Beta", ["A/One", "A/Two"]],
      ["Gamma", ["A/One", "B/Three"]],
      ["Delta", ["A/One"]],
      ["Epsilon", ["A/One"]],
      ["Zeta", ["A/One"]],
      ["Eta", ["A/One"]],
    ].map(([name, zones], i) => ({
      key: `K${i}`,
      name: name as string,
      d: "M0 0Z",
      zones: zones as string[],
      at: [i, i] as const,
    })),
  },
  lag: [
    {
      place: "Testland",
      zone: "A/One",
      decided: "2030-03-01",
      release: "2030a",
      released: "2030-03-11",
      clocksDiffer: "2030-11-03",
      tookEffect: "2030-03-31",
      research: { text: "research notes", href: "https://example.org/r#a" },
      decisionToRelease: 10,
      releaseToClocks: 237,
      decisionToClocks: 247,
    },
    {
      place: "Earlyland",
      zone: "A/Two",
      decided: "2030-05-10",
      release: "2030b",
      released: "2030-05-10",
      clocksDiffer: "2030-05-07",
      research: { text: "research notes", href: "https://example.org/r#a" },
      decisionToRelease: 0,
      releaseToClocks: -3,
      decisionToClocks: -3,
    },
  ],
  invite: {
    embeddedLocal: "2030-01-15T09:00",
    runtimeLocal: "2030-01-15T10:00",
    shiftMinutes: 60,
    calls: [],
  },
  ...change,
});

const sunshineFigures = (facts: ImplicationFacts): ImplicationFigure[] => [
  ...softwareFigures(facts),
  ...generalFigures(facts),
];

const find = (facts: ImplicationFacts, id: string): ImplicationFigure => {
  const figure = sunshineFigures(facts).find((f) => f.id === id);
  if (!figure) throw new Error(`no figure ${id}`);
  return figure;
};

const visual = <K extends ImplicationFigure["visuals"][number]["kind"]>(
  figure: ImplicationFigure,
  kind: K,
) => {
  const found = figure.visuals.find((v) => v.kind === kind);
  if (found?.kind !== kind)
    throw new Error(`no ${kind} visual in ${figure.id}`);
  return found as Extract<ImplicationFigure["visuals"][number], { kind: K }>;
};

const takeaway = (figure: ImplicationFigure): string =>
  partsText(figure.takeaway);
const details = (figure: ImplicationFigure): string =>
  blockTexts(figure.details).join(" ");

describe("sunshineFigures", () => {
  it("builds six figures for software and two for everyone, in order", () => {
    expect(softwareFigures(fixture()).map((figure) => figure.id)).toEqual([
      "sunshine-impl-zones",
      "sunshine-impl-winter",
      "sunshine-impl-names",
      "sunshine-impl-dst-check",
      "sunshine-impl-past",
      "sunshine-impl-invite",
    ]);
    expect(generalFigures(fixture()).map((figure) => figure.id)).toEqual([
      "sunshine-research",
      "sunshine-impl-split",
      "sunshine-impl-lag",
    ]);
  });

  it("names no function or library in the general figures", () => {
    for (const figure of generalFigures(fixture())) {
      const parts = [
        ...figure.caption,
        ...figure.details.flatMap((b) => (b.kind === "p" ? b.parts : [])),
      ];
      expect(
        parts.some(
          (part) =>
            typeof part === "object" && ("fn" in part || "code" in part),
        ),
      ).toBe(false);
      expect(partsText(figure.caption)).not.toMatch(/d3|diffDate/);
    }
  });

  it("closes each tz figure with a caption naming the tz and ICU versions and its data link", () => {
    for (const figure of sunshineFigures(fixture()).filter(
      (f) => f.id !== "sunshine-impl-split" && f.id !== "sunshine-research",
    )) {
      expect(partsText(figure.caption)).toMatch(/^tz 2099z · ICU 99\.9/);
      expect(partsText(figure.sources)).toContain("tz release 2099z");
    }
  });

  it("gives every figure a takeaway and a visual", () => {
    for (const figure of sunshineFigures(fixture())) {
      expect(takeaway(figure).length).toBeGreaterThan(0);
      expect(figure.visuals.length).toBeGreaterThan(0);
    }
  });
});

describe("the zones figure", () => {
  it("counts the home region first and sets the takeaway from the facts", () => {
    const figure = find(fixture(), "sunshine-impl-zones");
    expect(takeaway(figure)).toContain(
      "3 of 5 zones change on both US dates in 2030.",
    );
    expect(takeaway(figure)).toContain("10 March 2030 and 3 November 2030");
    expect(visual(figure, "bars").rows).toEqual([
      { label: "United States", value: 2 },
      { label: "Canada", value: 1 },
    ]);
  });

  it("names the three largest countries and folds the rest into one bar", () => {
    const regions = ["US", "US", "CA", "MX", "GB", "FR", "DE"];
    const facts = fixture({
      zones: {
        total: 20,
        dates: ["2030-03-10"],
        matching: regions.map((region, i) => ({ zone: `Z/${i}`, region })),
      },
    });
    const rows = visual(find(facts, "sunshine-impl-zones"), "bars").rows;
    expect(rows).toHaveLength(4);
    expect(rows.at(-1)).toEqual({ label: "3 other countries", value: 3 });
  });
});

describe("the winter figure", () => {
  it("gives the span in days and its share of the year, and draws it on a lane", () => {
    const figure = find(fixture(), "sunshine-impl-winter");
    expect(takeaway(figure)).toContain(
      "126 days on standard time, 35% of 2030.",
    );
    const [row] = visual(figure, "lanes").rows;
    expect(row?.marks[0]?.span).toBeCloseTo(126 / 365, 6);
    expect((row?.marks[0]?.span ?? 0) + (row?.marks[1]?.span ?? 0)).toBeCloseTo(
      1,
      6,
    );
  });

  it("says there is no stretch to measure, and draws nothing, when the zone does not change", () => {
    const figure = find(fixture({ winter: null }), "sunshine-impl-winter");
    expect(takeaway(figure)).toContain("no winter stretch to measure");
    expect(figure.visuals).toEqual([]);
  });
});

describe("the names figure", () => {
  it("shows each zone's offset and long name, and the calls behind them", () => {
    const figure = find(fixture(), "sunshine-impl-names");
    expect(
      visual(figure, "plates").plates.map((p) => [
        p.caption,
        p.value,
        p.lines[0],
      ]),
    ).toEqual([
      ["A/One", "-07:00", "Long One"],
      ["A/Two", "-08:00", "Long Two"],
    ]);
    expect(visual(figure, "calls").calls).toHaveLength(2);
  });
});

describe("the daylight-saving figure", () => {
  it("says the summer offset is kept, or that it is not", () => {
    expect(details(find(fixture(), "sunshine-impl-dst-check"))).toContain(
      "keeps its 2028 summer offset, -07:00, all year in 2030",
    );
    const moving = fixture().dst.map((row) =>
      row.year === 2030 ? { ...row, januaryOffset: "-08:00" } : row,
    );
    expect(
      details(find(fixture({ dst: moving }), "sunshine-impl-dst-check")),
    ).toContain("no all-year summer offset to show");
  });

  it("omits the middle-year sentence when that year still counts as daylight saving", () => {
    const middle = fixture().dst.map((row) =>
      row.year === 2029 ? { ...row, hasDaylightSaving: true } : row,
    );
    expect(
      details(find(fixture({ dst: middle }), "sunshine-impl-dst-check")),
    ).not.toContain("never undone");
  });
});

describe("the past figure", () => {
  it("puts each change at its day of the year, and marks an empty year as no changes", () => {
    const rows = visual(find(fixture(), "sunshine-impl-past"), "lanes").rows;
    expect(rows.map((row) => row.label)).toEqual(["2028", "2030"]);
    expect(rows[0]?.marks[0]?.at).toBeCloseTo(71 / 366, 6);
    expect(rows[1]?.marks[0]?.label).toBe("2030: no changes");
  });
});

describe("the invitation figure", () => {
  it("words the shift, and a zero shift as agreement", () => {
    expect(takeaway(find(fixture(), "sunshine-impl-invite"))).toContain(
      "differ by 1 hour",
    );
    const zero = fixture({
      invite: {
        embeddedLocal: "2030-01-15T09:00",
        runtimeLocal: "2030-01-15T09:00",
        shiftMinutes: 0,
        calls: [],
      },
    });
    expect(takeaway(find(zero, "sunshine-impl-invite"))).toContain("agree");
  });
});

describe("the split figure", () => {
  const figure = (): ImplicationFigure =>
    find(fixture(), "sunshine-impl-split");

  it("words the split from the facts", () => {
    expect(takeaway(figure())).toContain("3 states span more than one zone.");
    expect(takeaway(figure())).toContain("at most 8 new zones");
    expect(visual(figure(), "plates").plates[0]?.lines).toEqual(["A/One"]);
  });

  it("titles the two maps with the zones counted from the states' zone lists", () => {
    const map = visual(figure(), "split-map");
    expect(map.today).toBe("Today: 3 zones");
    expect(map.alone).toBe("If each state chooses alone: up to 11 zones");
  });

  it("prints the maps' twin as the counts and a table of the split states", () => {
    expect(visualMarkdown(visual(figure(), "split-map"))).toEqual([
      "Today: 3 zones. If each state chooses alone: up to 11 zones.",
      "",
      "| State | Zones |",
      "| --- | --- |",
      "| Alpha | 3 |",
      "| Beta | 2 |",
      "| Gamma | 2 |",
      "",
    ]);
  });

  it("states the threshold it was given", () => {
    expect(details(figure())).toContain(
      "at least 5% of the state’s sampled area",
    );
  });

  it("credits the two boundary releases instead of a tz release", () => {
    expect(partsText(figure().sources)).toMatch(
      /^Data: timezone-boundary-builder \S+ for the zones and Natural Earth \S+ for the states\.$/,
    );
  });
});

describe("the update-lag figure", () => {
  const figure = (): ImplicationFigure => find(fixture(), "sunshine-impl-lag");

  it("lines every lane up on the decision day, so the later release sits further along", () => {
    const [testland, earlyland] = visual(figure(), "lanes").rows;
    const end = (row: typeof testland) => {
      const last = row?.marks.at(-1);
      return (last?.at ?? 0) + (last?.span ?? 0);
    };
    expect(end(testland)).toBeCloseTo(1, 6);
    expect(testland?.marks[0]?.at).toBe(earlyland?.marks[0]?.at);
    expect(testland?.marks[0]?.span).toBeGreaterThan(
      earlyland?.marks[0]?.span ?? 0,
    );
  });

  it("draws a release that came after the clocks changed crossed, and says it came late", () => {
    const [, earlyland] = visual(figure(), "lanes").rows;
    const late = earlyland?.marks[1];
    expect(late?.pattern).toBe("cross");
    expect(late?.label).toContain("3 days before the release");
  });

  it("gives each place a page of its three signed counts and its three dated events", () => {
    const [first] = visual(figure(), "pages").pages;
    const plates = first?.visuals[0];
    expect(
      plates?.kind === "plates" ? plates.plates.map((p) => p.value) : [],
    ).toEqual(["+10 days", "+237 days", "+247 days"]);
    expect(
      plates?.kind === "plates" ? plates.plates.map((p) => p.series) : [],
    ).toEqual([1, 2, "none"]);
    const [events, source] = first?.blocks ?? [];
    expect(events?.kind === "ol" ? events.items : []).toHaveLength(3);
    expect(
      events?.kind === "ol" ? partsText(events.items[0] ?? []) : "",
    ).toContain("1 March 2030");
    expect(source?.kind === "p" ? partsText(source.parts) : "").toContain(
      "research notes",
    );
  });

  it("marks each lane with the row its page names, and keys the three series", () => {
    const lanes = visual(figure(), "lanes");
    const pages = visual(figure(), "pages");
    expect(pages.drives).toBe(lanes.id);
    expect(pages.pages.map((page) => page.row)).toEqual(
      lanes.rows.map((row) => row.row),
    );
    expect(lanes.key?.map((entry) => entry.series)).toEqual([1, 2, 3]);
  });

  it("keeps the full table, with one row for each place, for the twin", () => {
    const rows = visual(figure(), "pages").twin.rows;
    expect(
      rows.map((cells) => cells.map((cell) => partsText(cell)))[0],
    ).toEqual([
      "Testland (took effect 31 March 2030)",
      "1 March 2030",
      "2030a, 11 March 2030",
      "3 November 2030",
      "+10",
      "+237",
      "+247",
      "research notes",
    ]);
  });

  it("names every copy, and links each primary page", () => {
    const copies = details(figure());
    for (const copy of ["ICU", "Java", "Windows", "operating-system packages"])
      expect(copies).toContain(copy);
    const links = figure().details.flatMap((block) =>
      block.kind === "p"
        ? block.parts.flatMap((part) =>
            typeof part === "object" && "href" in part ? [part.href] : [],
          )
        : [],
    );
    expect(links).toEqual(
      expect.arrayContaining([
        "https://unicode-org.github.io/icu/userguide/datetime/timezone/",
        "https://www.oracle.com/java/technologies/javase/tzupdater-readme.html",
        "https://tracker.debian.org/pkg/tzdata",
      ]),
    );
  });
});

describe("implicationFacts", () => {
  it("computes once per config and year", () => {
    expect(implicationFacts(US_IMPLICATIONS, 2026)).toBe(
      implicationFacts(US_IMPLICATIONS, 2026),
    );
  });

  it("names the runtime's data versions and builds every figure", () => {
    const facts = implicationFacts(US_IMPLICATIONS, 2026);
    expect(facts.tz).toMatch(/^\d{4}[a-z]$/);
    expect(sunshineFigures(facts)).toHaveLength(9);
    expect(facts.split.regions.some((r) => r.zones.length > 1)).toBe(true);
  });
});
