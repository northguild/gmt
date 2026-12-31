/**
 * @vitest-environment jsdom
 *
 * The Javanese tools against their pages: what each page tool returns is what its page shows. One
 * `describe` for each tool, each with its own widget and loader.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { plateTexts } from "~/test/plate-texts";
import { widgetFixture } from "~/test/render-widget";
import { summary } from "~/test/summary-status";
import { callPageTool, expectCallsShown } from "~/test/webmcp-parity";

installJsdomShims();

describe("find_weton_dates against Weton Wheel", () => {
  const { mount } = widgetFixture(
    WIDGET_REGISTRY["showWetonWheel"] as AnyWidgetEntry,
  );
  const load = async () => (await import("./tools/weton-wheel")).default;

  interface Found {
    text: string;
    from: string;
    onOrBefore: string | null;
    onOrAfter: string | null;
    returns: { date: string }[];
    calls: string[];
  }

  it.each([
    "next-tuesday-kliwon",
    "friday-legi-1945",
    "leap-day",
    "leap-day-after-sunset",
  ])("returns the dates and the calls of %s", async (preset) => {
    const view = await mount({ preset });
    const { result, link } = await callPageTool<Found>(await load(), {
      preset,
    });
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        `${result.text}. On or before ${result.onOrBefore ?? "no date"}, on or after ${result.onOrAfter ?? "no date"}.`,
      ),
    );
    for (const { date } of result.returns) {
      expect(
        screen.getByRole("list", { name: "The next returns" }),
      ).toHaveTextContent(date);
    }
    expect(link).toContain("weton-wheel");
    await expectCallsShown(view, result.calls);
  });

  it("returns no weton for a birth date the library refuses", async () => {
    const out = await callPageTool<Found>(await load(), {
      birth: "2026-02-30",
    });
    expect(out.result).toMatchObject({
      weton: null,
      onOrBefore: null,
      onOrAfter: null,
    });
    expect(out.notes).toContain("The library gives no weton for this.");
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const result = await (await load()).execute({ weekday: 8 }, {});
    expect(result.ok).toBe(false);
  });
});

describe("compare_javanese_counts against One Day, Two Kurup", () => {
  const { mount } = widgetFixture(
    WIDGET_REGISTRY["showOneDayTwoKurup"] as AnyWidgetEntry,
  );
  const load = async () => (await import("./tools/one-day-two-kurup")).default;

  interface Compared {
    kind: string;
    weton: { dayOfWeek: number; pasaran: number } | null;
    counts:
      | { kurup: string; date: { year: number; day: number } | null }[]
      | null;
    calls: string[];
  }

  it.each(["new-year-2026", "asapon-begins", "asapon-ends", "after-asapon"])(
    "returns the dates and the calls of %s",
    async (preset) => {
      const view = await mount({ preset });
      const { result, notes, link } = await callPageTool<Compared>(
        await load(),
        {
          preset,
        },
      );
      const plates = plateTexts();
      result.counts!.forEach(({ date }, i) => {
        expect(plates[i]).toContain(date ? `${date.year}` : "no date");
      });
      const missing = result.counts!.filter((c) => !c.date);
      expect(notes).toHaveLength(missing.length);
      missing.forEach(({ kurup }, i) => {
        expect(notes![i]).toMatch(
          new RegExp(`^No date in ${kurup}\\. Runs .+ to .+\\.$`, "i"),
        );
      });
      expect(link).toContain("one-day-two-kurup");
      await expectCallsShown(view, result.calls);
    },
  );

  it("returns no dates for text the library refuses", async () => {
    const out = await callPageTool<Compared>(await load(), {
      date: "2026-02-30",
    });
    expect(out.result).toMatchObject({
      kind: "refused",
      weton: null,
      counts: null,
    });
    expect(out.notes).toEqual(["The library gives no date for this text."]);
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const result = await (await load()).execute({ date: 17 }, {});
    expect(result.ok).toBe(false);
  });
});

describe("read_javanese_windu against The Eight-Year Windu", () => {
  const { mount } = widgetFixture(
    WIDGET_REGISTRY["showEightYearWindu"] as AnyWidgetEntry,
  );
  const load = async () => (await import("./tools/eight-year-windu")).default;

  interface Windu {
    year: number | null;
    place: number | null;
    years: {
      year: number;
      counts: { kurup: string; firstDay: string | null }[];
    }[];
    calls: string[];
  }

  it.each([
    "this-windu",
    "first-asapon-windu",
    "last-asapon-windu",
    "aboge-goes-on",
  ])("returns the first days and the calls of %s", async (preset) => {
    const view = await mount({ preset });
    const { result, notes, link } = await callPageTool<Windu>(await load(), {
      preset,
    });
    expect(result.years).toHaveLength(8);
    const shown = result.years[result.place! - 1]!;
    expect(shown.year).toBe(result.year);
    expect(shown.counts.map((count) => count.kurup)).toEqual([
      "asapon",
      "aboge",
    ]);
    const plates = plateTexts();
    shown.counts.forEach(({ firstDay }, i) => {
      expect(plates[i]).toContain(firstDay ?? "no date");
    });
    expect(notes).toEqual([]);
    expect(link).toContain("eight-year-windu");
    await expectCallsShown(view, result.calls);
  });

  it("returns no windu for text that is no year", async () => {
    const out = await callPageTool<Windu>(await load(), { year: "soon" });
    expect(out.result).toMatchObject({ year: null, place: null, years: [] });
    expect(out.notes).toEqual(["The library gives no date for this year."]);
  });

  it("resolves invalid-input for arguments the schema refuses", async () => {
    const result = await (await load()).execute({ year: "123456789" }, {});
    expect(result.ok).toBe(false);
  });
});

describe("read_javanese_month_starts against Javanese Month Starts", () => {
  const { mount } = widgetFixture(
    WIDGET_REGISTRY["showJavaneseMonthStarts"] as AnyWidgetEntry,
  );
  const load = async () =>
    (await import("./tools/javanese-month-starts")).default;

  interface Starts {
    months: {
      month: string;
      asapon: string;
      aboge: string;
      islamic: string;
    }[];
    typed: { announced: string; accepted: boolean; reason: string } | null;
    answer: string;
    calls: string[];
  }

  /** Every first day the tool returns is a mark in that month's row of the page. */
  const expectMarks = (months: Starts["months"]): void => {
    const rows = screen
      .getAllByRole("group")
      .filter((row) => row.hasAttribute("aria-label"));
    months.forEach((month) => {
      const marks = within(rows[Number(month.month.slice(1)) - 1]!)
        .getAllByRole("img")
        .map((mark) => mark.getAttribute("aria-label")!.split(" ").at(-1));
      const days = [month.asapon, month.aboge, month.islamic];
      expect(marks).toEqual(days.filter(Boolean));
    });
  };

  it.each([
    "this-year",
    "one-day-together",
    "both-ways",
    "typed-start",
    "last-asapon-year",
  ])("returns the first days and the calls of %s", async (preset) => {
    const view = await mount({ preset });
    const { result, link } = await callPageTool<Starts>(await load(), {
      preset,
    });
    expect(result.months).toHaveLength(12);
    await vi.waitFor(() =>
      expect(
        screen.getByRole("note", { name: "What your start moves" }),
      ).toHaveTextContent(result.answer, { normalizeWhitespace: false }),
    );
    // The page reads the Islamic rule after the two counts, so its marks arrive last.
    await vi.waitFor(() => expectMarks(result.months));
    expect(link).toContain("javanese-month-starts");
    await expectCallsShown(view, result.calls);
  });

  it("returns a year with no Asapon date, with a note", async () => {
    const out = await callPageTool<Starts>(await load(), { year: "1990" });
    expect(out.result!.months[0]!.asapon).toBe("");
    expect(out.notes).toContain("No date: after the Asapon count.");
  });

  it("returns a typed start the library does not take, with its reason", async () => {
    const out = await callPageTool<Starts>(await load(), {
      preset: "typed-start",
      announced: "2026-02-17",
    });
    expect(out.result!.typed).toEqual(
      expect.objectContaining({
        accepted: false,
        reason: "The month before would have 28 days.",
      }),
    );
    expect(out.notes).toContain(
      "The typed start is not accepted. The month before would have 28 days.",
    );
  });
});
