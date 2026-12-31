/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { INDIA_NEPAL_PRESETS } from "~/data/india-and-nepal-day-by-day-presets";
import {
  dateField,
  itSetsAndKeepsEachPreset,
  noSignals,
} from "~/test/dated-day";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import type { IndiaNepalArgs } from "./india-and-nepal-day-by-day";

/** The signal each scan of the range was given. */
const scans = vi.hoisted(() => [] as AbortSignal[]);

vi.mock(import("./india-and-nepal-day-by-day"), async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    overviewOf: (...args: Parameters<typeof real.overviewOf>) => {
      scans.push(args[2]);
      return real.overviewOf(...args);
    },
  };
});

installJsdomShims();

const entry = WIDGET_REGISTRY["showIndiaAndNepalDayByDay"] as AnyWidgetEntry;

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
  scans.length = 0;
});

const slider = () =>
  screen.getByRole<HTMLInputElement>("slider", { name: "Day of the month" });
const sentence = () =>
  screen.getByText(/^(\d{4}-\d\d-\d\d[.:] |The text is not a date)/);
const scanned = () =>
  screen.findByText(
    "Read every day from 2025-04-14 to 2028-10-18. 115 of 1284 days differ.",
    {},
    { timeout: 10_000 },
  );
const previous = () => screen.getByRole("button", { name: /^Previous month/ });
const next = () => screen.getByRole("button", { name: /^Next month/ });

async function mount(args: IndiaNepalArgs = {}) {
  live = await renderWidget(entry, { args });
  return live;
}

describe("India and Nepal, Day by Day", () => {
  it("opens on a day the two read differently", async () => {
    const w = await mount();
    expect(dateField()).toHaveValue("2025-12-20");
    expect(sentence()).toHaveTextContent(
      "India: 1947 M09 Margashirsha, dark 15, second.",
    );
    expect(sentence()).toHaveTextContent("Different lunar days.");
    await scanned();
    await expectNoAxeViolations(w.root);
  });

  itSetsAndKeepsEachPreset(INDIA_NEPAL_PRESETS, () => mount());

  it("says the almanac's number of India's leap month beside its code", async () => {
    await mount({ date: "2026-06-01" });
    expect(sentence()).toHaveTextContent(
      "The almanac's leap 3rd month; code M02L.",
    );
  });

  it("moves the day inside the month with the slider", async () => {
    await mount({ date: "2025-12-20" });
    setRange(slider(), 1);
    expect(dateField()).toHaveValue("2025-12-21");
    expect(sentence()).toHaveTextContent("Same lunar day.");
  });

  it("steps a Nepal Sambat month, and stops at both ends of the range", async () => {
    const { user } = await mount({ date: "2025-12-20" });
    await user.click(next());
    expect(dateField()).toHaveValue("2026-01-19");
    await user.clear(dateField());
    await user.type(dateField(), "2028-10-10");
    expect(next()).toHaveAttribute("aria-disabled", "true");
    expect(previous()).toHaveAttribute("aria-disabled", "false");
    await user.clear(dateField());
    await user.type(dateField(), "2025-04-20");
    expect(previous()).toHaveAttribute("aria-disabled", "true");
  });

  it.each(["2025-04-28", "2025-05-05", "2025-05-10"])(
    "steps back from %s into the first month, which the range cuts short",
    async (date) => {
      const { user } = await mount({ date });
      expect(previous()).toHaveAttribute("aria-disabled", "false");
      await user.click(previous());
      expect(dateField()).toHaveValue("2025-04-14");
      expect(previous()).toHaveAttribute("aria-disabled", "true");
    },
  );

  it.each(["2028-09-05", "2028-09-18"])(
    "steps on from %s into the last month",
    async (date) => {
      const { user } = await mount({ date });
      await user.click(next());
      expect(next()).toHaveAttribute("aria-disabled", "true");
    },
  );

  it("draws the predicted days as one span, to the end of the range", async () => {
    await mount({ date: "2027-06-01" });
    await scanned();
    for (const name of [
      "Nepal's days are predictions, 2027-04-14 to 2027-12-31",
      "Nepal's days are predictions, 2028-01-01 to 2028-10-18",
    ]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
  });

  it("lists a year's differing days and reads the one chosen", async () => {
    const { user } = await mount({ date: "2026-06-16" });
    await scanned();
    await user.click(screen.getByRole("button", { name: "2026-06-30" }));
    expect(dateField()).toHaveValue("2026-06-30");
    expect(sentence()).toHaveTextContent("Different lunar days.");
  });

  it("keeps the last month and says the text is no date", async () => {
    const { user } = await mount({ date: "2026-06-16" });
    await user.clear(dateField());
    expect(sentence()).toHaveTextContent("The text is not a date.");
    expect(noSignals()).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: /days differ/ })).toBeVisible();
  });

  it("says where it reads when the date is outside", async () => {
    const { user } = await mount({ date: "2026-06-16" });
    await user.clear(dateField());
    await user.type(dateField(), "2029-01-01");
    expect(sentence()).toHaveTextContent(
      "2029-01-01: no date in this calendar. This calendar has dates from 2025-04-14 to 2028-10-18.",
    );
  });

  it("aborts the scan when it is torn down", async () => {
    await mount();
    expect(scans).toHaveLength(1);
    expect(scans[0]!.aborted).toBe(false);
    live!.destroy();
    expect(scans[0]!.aborted).toBe(true);
  });
});
