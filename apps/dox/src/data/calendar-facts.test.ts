/**
 * The calendar facts hold one row for every calendar, mark the calendars the library has no
 * arithmetic for, and give ranges whose end days the tools can read and whose neighbours they
 * cannot.
 */
import { addDate } from "@northguild/gmt/plain/calculate";
import { describe, expect, it } from "vitest";
import { TEMPORAL_CALENDARS } from "~/lib/calendar-systems";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_OUTSIDE_REGISTRY,
} from "~/lib/calendrical-calendars";
import { loadCalendricalLib } from "~/lib/calendrical-lib";
import { GMT_MODULES } from "~/lib/gmt-modules";
import { CALENDAR_FACTS } from "./calendar-facts";

const RANGED = CALENDRICAL_CALENDARS.flatMap(({ id }) => {
  const { range } = CALENDAR_FACTS[id];
  return range === "all" ? [] : [{ id, ...range }];
});

/** The last day the runtime holds has no day after it. */
const FIRST_DAY = "-271821-04-19";
const LAST_DAY = "+275760-09-13";

describe("calendar facts", () => {
  it("has a row for every calendar and no other", () => {
    const ids = new Set<string>([
      ...TEMPORAL_CALENDARS.map(({ id }) => id),
      ...CALENDRICAL_CALENDARS.map(({ id }) => id),
      ...Object.keys(CALENDRICAL_OUTSIDE_REGISTRY),
    ]);
    expect(Object.keys(CALENDAR_FACTS).sort()).toEqual([...ids].sort());
  });

  it("marks as convert-only the calendars whose module adds nothing", async () => {
    const found = await Promise.all(
      Object.entries(GMT_MODULES)
        .filter(([key]) => key.startsWith("calendrical/"))
        .map(async ([key, load]) => ({
          id: key.slice("calendrical/".length),
          adds: Object.keys(await load()).some((name) =>
            name.startsWith("add"),
          ),
        })),
    );
    const marked = Object.entries(CALENDAR_FACTS)
      .filter(([, fact]) => fact.limit === "convert-only")
      .map(([id]) => id);
    expect(
      found
        .filter(({ adds }) => !adds)
        .map(({ id }) => id)
        .sort(),
    ).toEqual(marked.sort());
  });

  it.each(RANGED)(
    "$id reads both ends of its range and nothing past them",
    async ({ id, first, last }) => {
      const adapter = (await loadCalendricalLib()).adapters[id];
      expect(adapter.read(first).kind).toBe("read");
      expect(adapter.read(last).kind).toBe("read");
      if (first !== FIRST_DAY) {
        const before = addDate(first, { days: -1 });
        expect(before).not.toBe("");
        expect(adapter.read(before).kind).toBe("refused");
      }
      if (last !== LAST_DAY) {
        const after = addDate(last, { days: 1 });
        expect(after).not.toBe("");
        expect(adapter.read(after).kind).toBe("refused");
      }
    },
  );
});
